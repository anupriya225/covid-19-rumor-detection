"""Train all 13 models from covid2.ipynb (Sets A, B, C + Proposed TF-IDF/Psycho/SMOTE XGBoost).

Usage:
    python backend/ml/train.py
    python backend/ml/train.py --data path/to/en_dup.csv
"""

import argparse
import os
from pathlib import Path
from typing import Dict, Any

import joblib
import numpy as np
import pandas as pd
from imblearn.over_sampling import SMOTE
from scipy.sparse import csr_matrix, hstack
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.tree import DecisionTreeClassifier
from xgboost import XGBClassifier

import sys
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from ml.features import CONTENT_COLS, PSY_COLS, extract_features

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DATA_PATH = BASE_DIR / "data" / "covid_bootstrap_dataset.csv"
ARTIFACT_PATH = BASE_DIR / "models" / "veroscope_bundle.joblib"


def build_feature_matrices(df: pd.DataFrame) -> Dict[str, Any]:
    """Replicate covid2.ipynb Cells 3-8 exactly."""
    df = df.copy()
    if "content" not in df.columns:
        for candidate in ["text", "comment", "tweet", "message"]:
            if candidate in df.columns:
                df["content"] = df[candidate]
                break
    if "label" not in df.columns:
        raise ValueError(f"Expected 'label' column. Found: {list(df.columns)}")

    # Remove unverified 'U' rows and normalize labels (F -> 1 rumor, T -> 0 non-rumor)
    df = df[df["label"].astype(str).str.upper() != "U"].copy()
    label_map = {"F": 1, "T": 0, "1": 1, "0": 0, "RUMOR": 1, "NON-RUMOR": 0}
    df["label"] = df["label"].astype(str).str.strip().str.upper().map(label_map)
    df = df.dropna(subset=["content", "label"]).copy()
    df["label"] = df["label"].astype(int)

    feats = [extract_features(t) for t in df["content"].astype(str)]
    df["clean"] = [f["clean_text"] for f in feats]

    X_psy = np.array([f["psy_vector"] for f in feats], dtype=np.float64)
    X_content = np.array([f["content_vector"] for f in feats], dtype=np.float64)
    X_combined = np.hstack([X_content, X_psy])
    y = df["label"].values

    return {
        "df": df,
        "X_psy": X_psy,
        "X_content": X_content,
        "X_combined": X_combined,
        "y": y,
    }


def eval_metrics(y_true, y_pred) -> Dict[str, float]:
    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, average="macro", zero_division=0)), 4),
        "f1": round(float(f1_score(y_true, y_pred, average="macro", zero_division=0)), 4),
    }


def train_all(data_path: Path = DEFAULT_DATA_PATH, output_path: Path = ARTIFACT_PATH) -> Dict[str, Any]:
    print(f"Loading dataset: {data_path}")
    df_raw = pd.read_csv(data_path)
    data = build_feature_matrices(df_raw)
    df = data["df"]
    X_psy = data["X_psy"]
    X_content = data["X_content"]
    X_combined = data["X_combined"]
    y = data["y"]

    n_samples = len(y)
    class_counts = {int(k): int(v) for k, v in zip(*np.unique(y, return_counts=True))}
    print(f"Samples after cleaning: {n_samples} | Class counts (0=Non-Rumor, 1=Rumor): {class_counts}")

    indices = np.arange(n_samples)
    idx_train, idx_test, y_train, y_test = train_test_split(
        indices, y, test_size=0.2, random_state=42, stratify=y
    )

    # Feature splits A (Psycho), B (Content+Context), C (Content+Psycho)
    splits = {
        "A": (X_psy[idx_train], X_psy[idx_test]),
        "B": (X_content[idx_train], X_content[idx_test]),
        "C": (X_combined[idx_train], X_combined[idx_test]),
    }

    models = {}
    metrics = {}

    model_specs = [
        ("dt_a", "A", lambda: DecisionTreeClassifier(random_state=42)),
        ("rf_a", "A", lambda: RandomForestClassifier(n_estimators=200, random_state=42)),
        ("lr_a", "A", lambda: LogisticRegression(max_iter=1000, random_state=42)),
        ("nb_a", "A", lambda: GaussianNB()),
        ("dt_b", "B", lambda: DecisionTreeClassifier(random_state=42)),
        ("rf_b", "B", lambda: RandomForestClassifier(n_estimators=200, random_state=42)),
        ("lr_b", "B", lambda: LogisticRegression(max_iter=1000, random_state=42)),
        ("nb_b", "B", lambda: GaussianNB()),
        ("dt_c", "C", lambda: DecisionTreeClassifier(random_state=42)),
        ("rf_c", "C", lambda: RandomForestClassifier(n_estimators=250, random_state=42)),
        ("lr_c", "C", lambda: LogisticRegression(max_iter=1000, random_state=42)),
        ("nb_c", "C", lambda: GaussianNB()),
    ]

    for model_id, set_code, builder in model_specs:
        Xtr, Xte = splits[set_code]
        clf = builder()
        clf.fit(Xtr, y_train)
        preds = clf.predict(Xte)
        models[model_id] = clf
        metrics[model_id] = eval_metrics(y_test, preds)
        print(f"  [{model_id}] acc={metrics[model_id]['accuracy']:.4f} f1={metrics[model_id]['f1']:.4f}")

    # Leakage-free TF-IDF (1-3 n-grams, max 5000, stop_words='english') + Psycho fusion + SMOTE (Cells 13-15)
    raw_texts = df["content"].astype(str).values
    tfidf = TfidfVectorizer(max_features=5000, ngram_range=(1, 3), stop_words="english")
    X_tfidf_train = tfidf.fit_transform(raw_texts[idx_train])
    X_tfidf_test = tfidf.transform(raw_texts[idx_test])

    X_fused_train = hstack([X_tfidf_train, csr_matrix(X_psy[idx_train])]).tocsr()
    X_fused_test = hstack([X_tfidf_test, csr_matrix(X_psy[idx_test])]).tocsr()

    # Apply SMOTE only on training split to avoid leakage (paper contribution #4)
    min_class = min(int((y_train == 0).sum()), int((y_train == 1).sum()))
    if min_class >= 2 and (y_train == 0).sum() != (y_train == 1).sum():
        k_neighbors = min(5, min_class - 1)
        sm = SMOTE(random_state=42, k_neighbors=k_neighbors)
        X_res, y_res = sm.fit_resample(X_fused_train, y_train)
        smote_applied = True
    else:
        X_res, y_res = X_fused_train, y_train
        smote_applied = False

    xgb = XGBClassifier(
        learning_rate=0.05,
        n_estimators=350,
        max_depth=6,
        subsample=0.8,
        colsample_bytree=0.8,
        eval_metric="logloss",
        random_state=42,
        n_jobs=2,
    )
    xgb.fit(X_res, y_res)
    xgb_preds = xgb.predict(X_fused_test)
    models["xgb_proposed"] = xgb
    metrics["xgb_proposed"] = eval_metrics(y_test, xgb_preds)
    print(f"  [xgb_proposed] acc={metrics['xgb_proposed']['accuracy']:.4f} f1={metrics['xgb_proposed']['f1']:.4f}")

    # Also build a leakage-free TF-IDF feature importance snapshot
    is_bootstrap = Path(data_path).resolve() == DEFAULT_DATA_PATH.resolve()
    bundle = {
        "models": models,
        "tfidf": tfidf,
        "metrics": metrics,
        "dataset_info": {
            "source_file": str(Path(data_path).name),
            "mode": "bootstrap" if is_bootstrap else "full_kaggle",
            "total_samples": n_samples,
            "train_samples": int(len(idx_train)),
            "test_samples": int(len(idx_test)),
            "class_counts": class_counts,
            "tfidf_vocab_size": int(len(tfidf.vocabulary_)),
            "fused_feature_count": int(X_fused_train.shape[1]),
            "smote_applied": smote_applied,
            "psy_cols": PSY_COLS,
            "content_cols": CONTENT_COLS,
        },
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, output_path)
    print(f"Saved trained bundle to {output_path}")
    return bundle


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train VeroScope COVID-19 rumor detection models.")
    parser.add_argument("--data", type=str, default=str(DEFAULT_DATA_PATH), help="Path to CSV with content,label columns (e.g. en_dup.csv).")
    parser.add_argument("--out", type=str, default=str(ARTIFACT_PATH), help="Output path for trained joblib bundle.")
    args = parser.parse_args()
    train_all(Path(args.data), Path(args.out))
