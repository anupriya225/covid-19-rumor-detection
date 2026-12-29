"""SQLite database layer for users, screening history, and contact submissions."""

import base64
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "data" / "veroscope.db"
SECRET_KEY = os.environ.get("VEROSCOPE_SECRET", "veroscope-local-dev-secret-change-in-prod")


def get_conn() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def hash_password(password: str, salt: Optional[str] = None) -> str:
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000)
    return f"{salt}${digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, _ = stored_hash.split("$", 1)
    except ValueError:
        return False
    return hmac.compare_digest(hash_password(password, salt), stored_hash)


def create_token(user_id: int, email: str, name: str) -> str:
    payload = {
        "uid": user_id,
        "email": email,
        "name": name,
        "exp": int(time.time()) + 60 * 60 * 24 * 7,
    }
    raw = base64.urlsafe_b64encode(json.dumps(payload).encode("utf-8")).decode("ascii").rstrip("=")
    sig = hmac.new(SECRET_KEY.encode("utf-8"), raw.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{raw}.{sig}"


def decode_token(token: str) -> Optional[Dict[str, Any]]:
    try:
        raw, sig = token.split(".", 1)
        expected = hmac.new(SECRET_KEY.encode("utf-8"), raw.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        padded = raw + "=" * ((4 - len(raw) % 4) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8"))
        if payload.get("exp", 0) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


def init_db() -> None:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT DEFAULT 'researcher',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS predictions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            text TEXT NOT NULL,
            clean_text TEXT,
            model_id TEXT NOT NULL,
            model_name TEXT NOT NULL,
            verdict TEXT NOT NULL,
            prediction INTEGER NOT NULL,
            rumor_probability REAL NOT NULL,
            confidence REAL NOT NULL,
            tier INTEGER NOT NULL,
            tier_label TEXT NOT NULL,
            rumor_votes INTEGER,
            total_models INTEGER,
            psycho_json TEXT,
            content_json TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
        """
    )
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS contacts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            organization TEXT,
            subject TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    # Seed a friendly demo account if none exists
    cur.execute("SELECT id FROM users WHERE email = ?", ("demo@veroscope.ai",))
    if not cur.fetchone():
        cur.execute(
            "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
            ("Demo Researcher", "demo@veroscope.ai", hash_password("veroscope123"), "researcher"),
        )

    conn.commit()
    conn.close()


def save_prediction(result: Dict[str, Any], user_id: Optional[int] = None) -> int:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO predictions (
            user_id, text, clean_text, model_id, model_name, verdict, prediction,
            rumor_probability, confidence, tier, tier_label, rumor_votes, total_models,
            psycho_json, content_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            result["text"],
            result["clean_text"],
            result["selected_model"],
            result["model_name"],
            result["verdict"],
            result["prediction"],
            result["rumor_probability"],
            result["confidence"],
            result["risk_tier"]["tier"],
            result["risk_tier"]["short_label"],
            result["ensemble"]["rumor_votes"],
            result["ensemble"]["total_models"],
            json.dumps(result["features"]["psycho"]),
            json.dumps(result["features"]["content"]),
        ),
    )
    new_id = cur.lastrowid
    conn.commit()
    conn.close()
    return int(new_id)


def list_predictions(user_id: Optional[int] = None, limit: int = 100) -> List[Dict[str, Any]]:
    conn = get_conn()
    cur = conn.cursor()
    if user_id is not None:
        cur.execute(
            "SELECT * FROM predictions WHERE user_id = ? OR user_id IS NULL ORDER BY id DESC LIMIT ?",
            (user_id, limit),
        )
    else:
        cur.execute("SELECT * FROM predictions ORDER BY id DESC LIMIT ?", (limit,))
    rows = cur.fetchall()
    conn.close()
    items = []
    for r in rows:
        items.append({
            "id": r["id"],
            "user_id": r["user_id"],
            "text": r["text"],
            "clean_text": r["clean_text"],
            "model_id": r["model_id"],
            "model_name": r["model_name"],
            "verdict": r["verdict"],
            "prediction": r["prediction"],
            "rumor_probability": r["rumor_probability"],
            "confidence": r["confidence"],
            "tier": r["tier"],
            "tier_label": r["tier_label"],
            "rumor_votes": r["rumor_votes"],
            "total_models": r["total_models"],
            "psycho": json.loads(r["psycho_json"]) if r["psycho_json"] else {},
            "content": json.loads(r["content_json"]) if r["content_json"] else {},
            "created_at": r["created_at"],
        })
    return items


def delete_prediction(record_id: int) -> bool:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("DELETE FROM predictions WHERE id = ?", (record_id,))
    deleted = cur.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


def get_analytics_summary(user_id: Optional[int] = None) -> Dict[str, Any]:
    items = list_predictions(user_id=user_id, limit=500)
    total = len(items)
    rumors = sum(1 for i in items if i["prediction"] == 1)
    non_rumors = total - rumors
    avg_conf = round(sum(i["confidence"] for i in items) / total * 100, 1) if total else 0.0
    tier_counts = {t: 0 for t in range(1, 6)}
    for i in items:
        tier_counts[i["tier"]] = tier_counts.get(i["tier"], 0) + 1
    return {
        "total_analyses": total,
        "rumors_flagged": rumors,
        "non_rumors_verified": non_rumors,
        "avg_confidence_pct": avg_conf,
        "tier_distribution": [
            {"tier": f"Tier {t}", "count": tier_counts[t]} for t in range(1, 6)
        ],
    }
