"""Manages runtime ML bundle, uploaded covid_rumor_model.pkl inspection, and live predictions."""

import os
from pathlib import Path
from typing import Any, Dict, List, Optional

import joblib
import numpy as np
from scipy.sparse import csr_matrix, hstack

from ml.features import (
    MODEL_CATALOG,
    PAPER_METADATA,
    classify_risk_tier,
    extract_features,
)
from ml.train import ARTIFACT_PATH, DEFAULT_DATA_PATH, train_all

BASE_DIR = Path(__file__).resolve().parent.parent
UPLOADED_PKL_PATH = BASE_DIR / "models" / "covid_rumor_model.pkl"
DROPIN_XGB_PATH = BASE_DIR / "models" / "xgboost_proposed.pkl"
DROPIN_TFIDF_PATH = BASE_DIR / "models" / "tfidf_vectorizer.pkl"


class ModelManager:
    def __init__(self) -> None:
        self.bundle: Optional[Dict[str, Any]] = None
        self.uploaded_model: Any = None
        self.uploaded_status: Dict[str, Any] = {"loaded": False}
        self.dropin_xgb: Any = None
        self.dropin_tfidf: Any = None
        self.load_all()

    def load_all(self) -> None:
        # 1. Load or train the 13-model notebook bundle
        if not ARTIFACT_PATH.exists():
            print("[ModelManager] Bundle not found. Training all 13 notebook models on bootstrap dataset...")
            self.bundle = train_all(DEFAULT_DATA_PATH, ARTIFACT_PATH)
        else:
            self.bundle = joblib.load(ARTIFACT_PATH)
            print(f"[ModelManager] Loaded bundle from {ARTIFACT_PATH}")

        # 2. Load the user's uploaded covid_rumor_model.pkl and inspect it
        if UPLOADED_PKL_PATH.exists():
            try:
                model = joblib.load(UPLOADED_PKL_PATH)
                self.uploaded_model = model
                import sklearn
                info: Dict[str, Any] = {
                    "loaded": True,
                    "filename": "covid_rumor_model.pkl",
                    "size_bytes": os.path.getsize(UPLOADED_PKL_PATH),
                    "model_class": f"{model.__class__.__module__}.{model.__class__.__name__}",
                    "sklearn_version": sklearn.__version__,
                    "n_features_in": int(getattr(model, "n_features_in_", 0)),
                    "classes": [int(c) for c in getattr(model, "classes_", [])],
                    "params": {
                        k: (v if isinstance(v, (int, float, str, bool, type(None))) else str(v))
                        for k, v in model.get_params().items()
                        if k in ("C", "penalty", "solver", "max_iter", "class_weight", "random_state")
                    } if hasattr(model, "get_params") else {},
                    "has_companion_vectorizer": DROPIN_TFIDF_PATH.exists(),
                    "note": (
                        "This uploaded file is a trained scikit-learn LogisticRegression estimator expecting "
                        "a 5,017-feature vector (fitted separately from its TfidfVectorizer). "
                        "Place its matching tfidf_vectorizer.pkl in backend/models/ to run direct raw-text "
                        "inference on it, or pass a 5,017-element vector to POST /api/predict/uploaded-pkl."
                    ),
                }
                if hasattr(model, "coef_"):
                    coef = np.asarray(model.coef_).ravel()
                    top_pos = np.argsort(coef)[-6:][::-1]
                    top_neg = np.argsort(coef)[:6]
                    info["coef_stats"] = {
                        "shape": list(np.asarray(model.coef_).shape),
                        "min": round(float(coef.min()), 4),
                        "max": round(float(coef.max()), 4),
                        "mean": round(float(coef.mean()), 6),
                        "nonzero": int(np.count_nonzero(coef)),
                        "intercept": round(float(np.asarray(model.intercept_).ravel()[0]), 4)
                        if hasattr(model, "intercept_") else None,
                        "top_rumor_feature_indices": [
                            {"index": int(i), "weight": round(float(coef[i]), 4)} for i in top_pos
                        ],
                        "top_nonrumor_feature_indices": [
                            {"index": int(i), "weight": round(float(coef[i]), 4)} for i in top_neg
                        ],
                    }
                self.uploaded_status = info
                print(f"[ModelManager] Loaded uploaded model: {info['model_class']} ({info['n_features_in']} features)")
            except Exception as e:
                self.uploaded_status = {
                    "loaded": False,
                    "filename": "covid_rumor_model.pkl",
                    "error": str(e),
                }
                print(f"[ModelManager] Failed to load uploaded pkl: {e}")

        # 3. Optional drop-in Colab XGBoost + Vectorizer
        if DROPIN_XGB_PATH.exists() and DROPIN_TFIDF_PATH.exists():
            try:
                self.dropin_xgb = joblib.load(DROPIN_XGB_PATH)
                self.dropin_tfidf = joblib.load(DROPIN_TFIDF_PATH)
                print("[ModelManager] Loaded drop-in xgboost_proposed.pkl + tfidf_vectorizer.pkl")
            except Exception as e:
                print(f"[ModelManager] Drop-in XGBoost load skipped: {e}")

    def _predict_single(self, model_id: str, feat: Dict[str, Any]) -> Dict[str, Any]:
        assert self.bundle is not None
        models = self.bundle["models"]
        tfidf = self.bundle["tfidf"]
        meta = next((m for m in MODEL_CATALOG if m["id"] == model_id), None)
        if not meta:
            raise ValueError(f"Unknown model_id: {model_id}")

        set_code = meta["set_code"]
        if set_code == "FUSED":
            if self.dropin_xgb is not None and self.dropin_tfidf is not None:
                vec = self.dropin_tfidf.transform([feat["raw_text"]])
                X = hstack([vec, csr_matrix([feat["psy_vector"]])])
                clf = self.dropin_xgb
            else:
                vec = tfidf.transform([feat["raw_text"]])
                X = hstack([vec, csr_matrix([feat["psy_vector"]])])
                clf = models[model_id]
        elif set_code == "A":
            X = np.array([feat["psy_vector"]], dtype=np.float64)
            clf = models[model_id]
        elif set_code == "B":
            X = np.array([feat["content_vector"]], dtype=np.float64)
            clf = models[model_id]
        else:  # C
            X = np.array([feat["combined_vector"]], dtype=np.float64)
            clf = models[model_id]

        pred_label = int(clf.predict(X)[0])
        if hasattr(clf, "predict_proba"):
            probs = clf.predict_proba(X)[0]
            rumor_prob = float(probs[1]) if len(probs) > 1 else float(pred_label)
        else:
            rumor_prob = float(pred_label)

        runtime_metrics = self.bundle["metrics"].get(model_id, {})
        return {
            "id": model_id,
            "name": meta["name"],
            "family": meta["family"],
            "feature_set": meta["feature_set"],
            "set_code": set_code,
            "prediction": pred_label,
            "verdict": "Rumor" if pred_label == 1 else "Non-Rumor",
            "rumor_probability": round(rumor_prob, 4),
            "confidence": round(rumor_prob if pred_label == 1 else 1.0 - rumor_prob, 4),
            "paper_accuracy": meta["paper_accuracy"],
            "runtime_accuracy": runtime_metrics.get("accuracy"),
            "is_proposed": meta["is_proposed"],
        }

    def predict(self, text: str, selected_model: str = "xgb_proposed") -> Dict[str, Any]:
        feat = extract_features(text)
        all_results: List[Dict[str, Any]] = []
        for meta in MODEL_CATALOG:
            all_results.append(self._predict_single(meta["id"], feat))

        rumor_votes = sum(1 for r in all_results if r["prediction"] == 1)
        non_rumor_votes = len(all_results) - rumor_votes
        ensemble_prob = float(np.mean([r["rumor_probability"] for r in all_results]))

        if selected_model == "ensemble":
            primary_prob = ensemble_prob
            primary_pred = 1 if primary_prob >= 0.5 else 0
            primary_name = "All 13 Models Consensus"
            primary_feature_set = "TF-IDF + Psycho + Content/Context"
        else:
            chosen = next((r for r in all_results if r["id"] == selected_model), all_results[0])
            primary_prob = chosen["rumor_probability"]
            primary_pred = chosen["prediction"]
            primary_name = chosen["name"]
            primary_feature_set = chosen["feature_set"]

        risk_tier = classify_risk_tier(primary_prob)

        # Compute top TF-IDF terms present in this input for explainability
        assert self.bundle is not None
        tfidf = self.bundle["tfidf"]
        vec = tfidf.transform([feat["raw_text"]]).toarray().ravel()
        feature_names = tfidf.get_feature_names_out()
        top_idx = np.argsort(vec)[::-1][:10]
        top_terms = [
            {"term": str(feature_names[i]), "weight": round(float(vec[i]), 4)}
            for i in top_idx if vec[i] > 0
        ]

        # Build human-readable signal explanation
        signals = []
        psy = feat["psycho"]
        cnt = feat["content"]
        if psy["fear_words"] > 0:
            signals.append({"type": "warning", "label": f"Fear cues ({psy['fear_words']})", "detail": ", ".join(feat["matched_tokens"]["fear_words"])})
        if psy["hedges"] > 0:
            signals.append({"type": "warning", "label": f"Hedging language ({psy['hedges']})", "detail": ", ".join(feat["matched_tokens"]["hedges"])})
        if psy["superlatives"] > 0:
            signals.append({"type": "warning", "label": f"Superlatives ({psy['superlatives']})", "detail": ", ".join(feat["matched_tokens"]["superlatives"])})
        if cnt["exclaim_marks"] >= 2:
            signals.append({"type": "warning", "label": f"High exclamation density ({cnt['exclaim_marks']})", "detail": "Sensational punctuation pattern"})
        if psy["negations"] >= 2:
            signals.append({"type": "caution", "label": f"Strong negations ({psy['negations']})", "detail": ", ".join(feat["matched_tokens"]["negations"])})
        if psy["trust_words"] > 0:
            signals.append({"type": "positive", "label": f"Trust / verification cues ({psy['trust_words']})", "detail": ", ".join(feat["matched_tokens"]["trust_words"])})
        if cnt["urls"] > 0:
            signals.append({"type": "positive", "label": f"External reference link ({cnt['urls']})", "detail": "Verify the linked domain is authoritative (e.g., who.int, cdc.gov)"})
        if psy["sentiment"] <= -0.2:
            signals.append({"type": "warning", "label": f"Negative sentiment ({psy['sentiment']})", "detail": "Alarmist emotional polarity detected"})
        elif psy["sentiment"] >= 0.15:
            signals.append({"type": "positive", "label": f"Positive/composed tone ({psy['sentiment']})", "detail": "Measured sentiment polarity"})
        if not signals:
            signals.append({"type": "neutral", "label": "Neutral phrasing", "detail": "No strong lexicon triggers; classification relies primarily on TF-IDF n-grams."})

        return {
            "text": feat["raw_text"],
            "clean_text": feat["clean_text"],
            "selected_model": selected_model,
            "model_name": primary_name,
            "feature_set": primary_feature_set,
            "prediction": primary_pred,
            "verdict": "Rumor" if primary_pred == 1 else "Non-Rumor",
            "rumor_probability": round(primary_prob, 4),
            "non_rumor_probability": round(1.0 - primary_prob, 4),
            "confidence": round(primary_prob if primary_pred == 1 else 1.0 - primary_prob, 4),
            "risk_tier": risk_tier,
            "ensemble": {
                "rumor_votes": rumor_votes,
                "non_rumor_votes": non_rumor_votes,
                "total_models": len(all_results),
                "mean_rumor_probability": round(ensemble_prob, 4),
                "agreement_pct": round(max(rumor_votes, non_rumor_votes) / len(all_results) * 100, 1),
            },
            "features": {
                "psycho": feat["psycho"],
                "content": feat["content"],
                "matched_tokens": feat["matched_tokens"],
            },
            "top_tfidf_terms": top_terms,
            "signals": signals,
            "model_breakdown": all_results,
            "runtime_mode": self.bundle["dataset_info"]["mode"],
        }

    def predict_uploaded_pkl_vector(self, features: List[float]) -> Dict[str, Any]:
        if not self.uploaded_model:
            raise ValueError("Uploaded covid_rumor_model.pkl is not loaded.")
        expected = int(getattr(self.uploaded_model, "n_features_in_", 0))
        if len(features) != expected:
            raise ValueError(f"Expected exactly {expected} numeric features, got {len(features)}.")
        X = np.array([features], dtype=np.float64)
        pred = int(self.uploaded_model.predict(X)[0])
        probs = self.uploaded_model.predict_proba(X)[0]
        return {
            "filename": "covid_rumor_model.pkl",
            "model_class": self.uploaded_status.get("model_class"),
            "prediction": pred,
            "verdict": "Rumor" if pred == 1 else "Non-Rumor",
            "rumor_probability": round(float(probs[1]), 4),
            "non_rumor_probability": round(float(probs[0]), 4),
        }

    def get_status(self) -> Dict[str, Any]:
        assert self.bundle is not None
        return {
            "status": "ready",
            "dataset_info": self.bundle["dataset_info"],
            "runtime_metrics": self.bundle["metrics"],
            "models": MODEL_CATALOG,
            "uploaded_pkl": self.uploaded_status,
            "dropin_xgboost_active": self.dropin_xgb is not None,
            "paper_benchmarks": PAPER_METADATA,
        }
