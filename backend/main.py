"""FastAPI backend for VeroScope — COVID-19 Rumor Detection & Verification Portal."""

import csv
import io
from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional

from fastapi import Depends, FastAPI, File, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from pathlib import Path
from fastapi.responses import FileResponse

from db import (
    create_token,
    decode_token,
    delete_prediction,
    get_analytics_summary,
    get_conn,
    hash_password,
    init_db,
    list_predictions,
    save_prediction,
    verify_password,
)
from ml.features import PAPER_METADATA
from ml.model_manager import ModelManager

model_manager: Optional[ModelManager] = None


def get_manager() -> ModelManager:
    global model_manager
    if model_manager is None:
        model_manager = ModelManager()
    return model_manager


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    get_manager()
    yield


app = FastAPI(
    title="COVID-19 Rumor Detection API",
    version="1.0.0",
    description="Backend serving all 13 feature-driven ML pipelines from covid2.ipynb plus uploaded PKL inspection.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_optional_user(authorization: Optional[str] = Header(default=None)) -> Optional[Dict[str, Any]]:
    if not authorization:
        return None
    parts = authorization.split(" ", 1)
    token = parts[1] if len(parts) == 2 and parts[0].lower() == "bearer" else parts[0]
    return decode_token(token)


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=120)
    password: str = Field(min_length=6, max_length=120)


class LoginRequest(BaseModel):
    email: str
    password: str


class PredictRequest(BaseModel):
    text: str = Field(min_length=3, max_length=2000)
    model_id: str = "xgb_proposed"
    save_to_history: bool = True


class VectorPredictRequest(BaseModel):
    features: List[float]


class BatchPredictRequest(BaseModel):
    texts: List[str] = Field(min_length=1, max_length=50)
    model_id: str = "xgb_proposed"


class ContactRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=120)
    organization: Optional[str] = ""
    subject: str = Field(min_length=2, max_length=160)
    message: str = Field(min_length=5, max_length=3000)


class AssistantRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1500)


@app.get("/api/health")
def health():
    mgr = get_manager()
    return {
        "status": "ok",
        "service": "veroscope-api",
        "runtime_mode": mgr.bundle["dataset_info"]["mode"] if mgr.bundle else "initializing",
        "uploaded_pkl_loaded": mgr.uploaded_status.get("loaded", False),
    }


@app.get("/api/models/status")
def models_status():
    return get_manager().get_status()


@app.get("/api/research")
def research_summary():
    return PAPER_METADATA


# ---------- Auth ----------
@app.post("/api/auth/register")
def register(req: RegisterRequest):
    email = req.email.strip().lower()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("SELECT id FROM users WHERE email = ?", (email,))
    if cur.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail="An account with this email already exists.")
    cur.execute(
        "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
        (req.name.strip(), email, hash_password(req.password)),
    )
    user_id = int(cur.lastrowid)
    conn.commit()
    conn.close()
    token = create_token(user_id, email, req.name.strip())
    return {
        "token": token,
        "user": {"id": user_id, "name": req.name.strip(), "email": email, "role": "researcher"},
    }


@app.post("/api/auth/login")
def login(req: LoginRequest):
    email = req.email.strip().lower()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("SELECT id, name, email, password_hash, role FROM users WHERE email = ?", (email,))
    row = cur.fetchone()
    conn.close()
    if not row or not verify_password(req.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_token(row["id"], row["email"], row["name"])
    return {
        "token": token,
        "user": {"id": row["id"], "name": row["name"], "email": row["email"], "role": row["role"]},
    }


@app.get("/api/auth/me")
def me(user: Optional[Dict[str, Any]] = Depends(get_optional_user)):
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated.")
    return {"user": {"id": user["uid"], "name": user["name"], "email": user["email"]}}


# ---------- Predictions ----------
@app.post("/api/predict")
def predict_tweet(req: PredictRequest, user: Optional[Dict[str, Any]] = Depends(get_optional_user)):
    mgr = get_manager()
    try:
        result = mgr.predict(req.text, selected_model=req.model_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    record_id = None
    if req.save_to_history:
        record_id = save_prediction(result, user_id=user["uid"] if user else None)
    result["history_id"] = record_id
    return result


@app.post("/api/predict/batch")
def predict_batch(req: BatchPredictRequest, user: Optional[Dict[str, Any]] = Depends(get_optional_user)):
    mgr = get_manager()
    results = []
    for line in req.texts:
        cleaned = line.strip()
        if len(cleaned) < 3:
            continue
        res = mgr.predict(cleaned, selected_model=req.model_id)
        save_prediction(res, user_id=user["uid"] if user else None)
        results.append(res)
    rumor_count = sum(1 for r in results if r["prediction"] == 1)
    return {
        "count": len(results),
        "rumors": rumor_count,
        "non_rumors": len(results) - rumor_count,
        "results": results,
    }


@app.post("/api/predict/batch-csv")
async def predict_batch_csv(
    file: UploadFile = File(...),
    model_id: str = "xgb_proposed",
    user: Optional[Dict[str, Any]] = Depends(get_optional_user),
):
    content = await file.read()
    text_data = content.decode("utf-8", errors="ignore")
    reader = csv.DictReader(io.StringIO(text_data))
    texts: List[str] = []
    if reader.fieldnames:
        col = next((c for c in reader.fieldnames if c.lower() in ("content", "text", "tweet", "message", "claim")), reader.fieldnames[0])
        for row in reader:
            val = (row.get(col) or "").strip()
            if len(val) >= 3:
                texts.append(val)
            if len(texts) >= 50:
                break
    else:
        texts = [ln.strip() for ln in text_data.splitlines() if len(ln.strip()) >= 3][:50]

    if not texts:
        raise HTTPException(status_code=400, detail="No valid text rows found in uploaded CSV.")

    mgr = get_manager()
    results = [mgr.predict(t, selected_model=model_id) for t in texts]
    for r in results:
        save_prediction(r, user_id=user["uid"] if user else None)
    rumor_count = sum(1 for r in results if r["prediction"] == 1)
    return {
        "filename": file.filename,
        "count": len(results),
        "rumors": rumor_count,
        "non_rumors": len(results) - rumor_count,
        "results": results,
    }


@app.post("/api/predict/uploaded-pkl")
def predict_uploaded_pkl(req: VectorPredictRequest):
    try:
        return get_manager().predict_uploaded_pkl_vector(req.features)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ---------- History & Analytics ----------
@app.get("/api/history")
def get_history(limit: int = 100, user: Optional[Dict[str, Any]] = Depends(get_optional_user)):
    uid = user["uid"] if user else None
    items = list_predictions(user_id=uid, limit=min(limit, 300))
    summary = get_analytics_summary(user_id=uid)
    return {"items": items, "summary": summary}


@app.delete("/api/history/{record_id}")
def remove_history(record_id: int):
    if not delete_prediction(record_id):
        raise HTTPException(status_code=404, detail="Record not found.")
    return {"deleted": True, "id": record_id}


# ---------- Contact ----------
@app.post("/api/contact")
def submit_contact(req: ContactRequest):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO contacts (name, email, organization, subject, message) VALUES (?, ?, ?, ?, ?)",
        (req.name.strip(), req.email.strip(), (req.organization or "").strip(), req.subject.strip(), req.message.strip()),
    )
    cid = int(cur.lastrowid)
    conn.commit()
    conn.close()
    return {"id": cid, "status": "received", "message": "Thank you! Your message and rumor tip have been recorded."}


# ---------- Rumor AI Assistant ----------
@app.post("/api/assistant")
def assistant(req: AssistantRequest):
    q = req.message.strip()
    ql = q.lower()

    # Check if user pasted a tweet/claim asking to analyze it
    if ql.startswith("check:") or ql.startswith("analyze:") or ql.startswith("verify:"):
        claim = q.split(":", 1)[1].strip()
        if len(claim) >= 5:
            res = get_manager().predict(claim, selected_model="xgb_proposed")
            return {
                "reply": (
                    f"**Quick XGBoost Analysis:** `{res['verdict']}` "
                    f"({res['rumor_probability']*100:.1f}% rumor probability — {res['risk_tier']['short_label']}).\n\n"
                    f"Consensus across all 13 models: **{res['ensemble']['rumor_votes']}/{res['ensemble']['total_models']}** voted Rumor. "
                    f"Sentiment polarity: `{res['features']['psycho']['sentiment']}`. "
                    f"Open the **Rumor Detector** page for the full feature breakdown, radar chart, and token highlights."
                ),
                "analysis": res,
            }

    if any(k in ql for k in ["xgboost", "best model", "accuracy", "84.66", "proposed"]):
        return {
            "reply": (
                "The **Proposed XGBoost model** combines **TF-IDF n-grams (1–3, up to 5,000 features)** with "
                "**8 psycho-linguistic features**, balanced using **SMOTE** on the training split only to avoid leakage.\n\n"
                "Published paper results (test set: 1,473 samples):\n"
                "• **Accuracy:** 84.66%\n"
                "• **Macro Precision:** 85.00%\n"
                "• **Macro Recall:** 85.00%\n"
                "• **Macro F1-score:** 85.00%"
            )
        }
    if any(k in ql for k in ["psycho", "feature", "lexicon", "hedges", "sentiment", "fear"]):
        return {
            "reply": (
                "Rumor Detection extracts two complementary feature spaces from `covid2.ipynb`:\n\n"
                "1. **Set A — Psycho-Linguistic (8 features):** `hedges`, `negations`, `pronouns`, `adverbs`, `superlatives`, "
                "`fear_words`, `trust_words`, and TextBlob `sentiment` polarity.\n"
                "2. **Set B — Content & Context (6 features):** `len_words`, `question_marks`, `exclaim_marks`, `hashtags`, `mentions`, `urls`.\n"
                "3. **Set C — Hybrid:** Content + Psycho combined (14 features).\n"
                "4. **Fused (Proposed):** 5,000 TF-IDF (1–3 n-grams) + 8 Psycho-Linguistic features."
            )
        }
    if any(k in ql for k in ["pkl", "pickle", "uploaded", "logistic", "5017"]):
        status = get_manager().uploaded_status
        if status.get("loaded"):
            return {
                "reply": (
                    f"Your uploaded **`covid_rumor_model.pkl`** is loaded and inspected on the backend!\n\n"
                    f"• **Type:** `{status.get('model_class')}` (scikit-learn `{status.get('sklearn_version')}`)\n"
                    f"• **Expected Features:** `{status.get('n_features_in')}`\n"
                    f"• **Classes:** `{status.get('classes')}`\n\n"
                    "Because it was saved without its companion `TfidfVectorizer`, raw-text prediction runs through the "
                    "live 13-model pipeline trained directly from your `covid2.ipynb` code. Drop the original "
                    "`tfidf_vectorizer.pkl` into `backend/models/` anytime to enable direct raw-text inference on it too!"
                )
            }
    if any(k in ql for k in ["table", "compare", "random forest", "naive bayes", "decision tree", "model"]):
        return {
            "reply": (
                "**Published Paper Results (Table V — Accuracy across Feature Sets):**\n"
                "• **Random Forest:** A=65.5%, B=**74.4%**, C=71.8%\n"
                "• **Logistic Regression:** A=65.8%, B=70.9%, C=71.5%\n"
                "• **Decision Tree:** A=65.5%, B=64.2%, C=66.8%\n"
                "• **Naive Bayes:** A=38.3%, B=49.4%, C=45.3%\n"
                "• **Proposed XGBoost (TF-IDF + Psycho + SMOTE):** **84.66%**"
            )
        }
    if any(k in ql for k in ["spot", "red flag", "protect", "verify", "fact check", "tip"]):
        return {
            "reply": (
                "**Quick COVID-19 Rumor Checklist:**\n"
                "1. Watch for extreme **fear words** (*terrified, panic, doomed*) and urgent sharing pressure.\n"
                "2. Check **superlatives & miracle claims** (*best secret cure, 100% immune, overnight*).\n"
                "3. Notice excessive **punctuation** (`!!!`, `?!`) and hedging (*maybe, possibly, supposedly*).\n"
                "4. Cross-check against primary health authorities: **WHO** (`who.int`), **CDC** (`cdc.gov`), and peer-reviewed journals."
            )
        }
    return {
        "reply": (
            "I'm **Rumor Detection AI**! Ask me about:\n"
            "• How the **Proposed XGBoost (84.66%)** pipeline works\n"
            "• **Psycho-linguistic & Content** features from `covid2.ipynb`\n"
            "• Your uploaded **`covid_rumor_model.pkl`** details\n"
            "• **Model comparisons** from the research paper\n\n"
            "💡 *Tip:* Type `verify: <your tweet text>` to run a quick live XGBoost check right here!"
        )
    }
# ---------- React Frontend ----------
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "dist"


@app.get("/", include_in_schema=False)
def serve_frontend():
    index_file = FRONTEND_DIST / "index.html"

    if not index_file.exists():
        raise HTTPException(
            status_code=500,
            detail="Frontend build not found. Please check the dist folder."
        )

    return FileResponse(index_file)


@app.get("/{full_path:path}", include_in_schema=False)
def serve_react_routes(full_path: str):
    # Keep unknown API routes as API 404 responses
    if full_path.startswith(("api/", "docs", "redoc", "openapi.json")):
        raise HTTPException(status_code=404, detail="Not Found")

    requested_file = (FRONTEND_DIST / full_path).resolve()

    # Serve existing frontend assets such as JS, CSS and images
    if requested_file.is_relative_to(FRONTEND_DIST.resolve()) and requested_file.is_file():
        return FileResponse(requested_file)

    # Return React homepage for frontend routes
    index_file = FRONTEND_DIST / "index.html"

    if index_file.exists():
        return FileResponse(index_file)

    raise HTTPException(status_code=404, detail="Frontend not found")
