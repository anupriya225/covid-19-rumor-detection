"""Exact feature extraction, lexicons, and benchmark constants from covid2.ipynb and research paper."""

import re
from typing import Any, Dict, List, Tuple

# Exact lexicons from covid2.ipynb CELL 6
HEDGES = ["maybe", "might", "possibly", "seems", "likely", "perhaps"]
NEGATIONS = ["no", "not", "never", "none", "nobody", "nothing", "n't"]
PRONOUNS = ["i", "we", "you", "they", "he", "she"]
ADVERBS = ["very", "extremely", "highly", "really", "too"]
SUPERLATIVES = ["best", "worst", "most", "least"]
FEAR_WORDS = ["fear", "panic", "scared", "terrified", "afraid"]
TRUST_WORDS = ["trust", "confirmed", "evidence", "verified"]

PSY_LEXICONS = {
    "hedges": HEDGES,
    "negations": NEGATIONS,
    "pronouns": PRONOUNS,
    "adverbs": ADVERBS,
    "superlatives": SUPERLATIVES,
    "fear_words": FEAR_WORDS,
    "trust_words": TRUST_WORDS,
}

PSY_COLS = [
    "hedges",
    "negations",
    "pronouns",
    "adverbs",
    "superlatives",
    "fear_words",
    "trust_words",
    "sentiment",
]

CONTENT_COLS = [
    "len_words",
    "question_marks",
    "exclaim_marks",
    "hashtags",
    "mentions",
    "urls",
]

# Lightweight offline sentiment fallback (used only if TextBlob corpora/import unavailable)
_POS_WORDS = {
    "verified", "confirmed", "safe", "safety", "effective", "efficacy", "evidence",
    "approved", "official", "reduces", "improved", "healthy", "support", "protection",
    "recovery", "trust", "strong", "clear", "transparent", "best", "good", "great",
    "help", "helping", "steady", "free", "accessible", "protect", "prevents", "benefit",
}
_NEG_WORDS = {
    "panic", "fear", "scared", "terrified", "afraid", "hoax", "fake", "scam", "lie",
    "deadly", "danger", "dangerous", "poisoning", "death", "toxic", "worst", "harmful",
    "warning", "urgent", "shutdown", "coverup", "bioweapon", "doomed", "horrifying",
    "bleach", "damage", "censor", "censored", "conspiracy", "secretly", "fraud",
}


def compute_sentiment(clean_text_str: str) -> float:
    """Compute polarity in [-1, 1] using TextBlob (exact notebook CELL 7), with fallback."""
    try:
        from textblob import TextBlob
        return round(float(TextBlob(clean_text_str).sentiment.polarity), 4)
    except Exception:
        tokens = clean_text_str.split()
        if not tokens:
            return 0.0
        pos = sum(1 for t in tokens if t in _POS_WORDS)
        neg = sum(1 for t in tokens if t in _NEG_WORDS)
        score = (pos - neg) / max(len(tokens) * 0.35, 1.0)
        return round(max(-1.0, min(1.0, score)), 4)


def clean_text(text: str) -> str:
    """Exact preprocessing function from covid2.ipynb CELL 4."""
    t = str(text).lower()
    t = re.sub(r"http\S+", "", t)
    t = re.sub(r"@\w+", "", t)
    t = re.sub(r"#", "", t)
    t = re.sub(r"[^a-z\s]", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def extract_features(raw_text: str) -> Dict[str, Any]:
    """Extract Content+Context (Set B), Psycho-Linguistic (Set A), and matched tokens."""
    raw = str(raw_text)
    cleaned = clean_text(raw)
    tokens = cleaned.split()

    # Exact content & context features from covid2.ipynb CELL 5
    content = {
        "len_words": int(len(tokens)),
        "question_marks": int(raw.count("?")),
        "exclaim_marks": int(raw.count("!")),
        "hashtags": int(raw.count("#")),
        "mentions": int(raw.count("@")),
        "urls": int(len(re.findall(r"http", raw, flags=re.IGNORECASE))),
    }

    # Exact psycho-linguistic counts from covid2.ipynb CELL 6
    psycho: Dict[str, Any] = {}
    matched_tokens: Dict[str, List[str]] = {}
    for category, lexicon in PSY_LEXICONS.items():
        # Match lowercase raw token variants too (e.g. "n't") for display
        raw_hits = []
        count = 0
        for tok in tokens:
            if tok in lexicon:
                count += 1
                if tok not in raw_hits:
                    raw_hits.append(tok)
        psycho[category] = int(count)
        matched_tokens[category] = raw_hits

    sentiment = compute_sentiment(cleaned)
    psycho["sentiment"] = sentiment

    psy_vector = [float(psycho[c]) for c in PSY_COLS]
    content_vector = [float(content[c]) for c in CONTENT_COLS]

    return {
        "raw_text": raw,
        "clean_text": cleaned,
        "content": content,
        "psycho": psycho,
        "matched_tokens": matched_tokens,
        "psy_vector": psy_vector,
        "content_vector": content_vector,
        "combined_vector": content_vector + psy_vector,
    }


def classify_risk_tier(rumor_prob: float) -> Dict[str, Any]:
    """5-tier rumor risk scale mirroring the portal's 5-stage diagnostic design."""
    pct = rumor_prob * 100
    if pct < 20:
        return {
            "tier": 1,
            "code": "verified_non_rumor",
            "label": "Tier 1: Likely Verified / Non-Rumor",
            "short_label": "Verified Non-Rumor",
            "color": "#10b981",
            "bg": "#f0fdf4",
            "description": "Strong alignment with factual public health language and objective framing.",
        }
    if pct < 40:
        return {
            "tier": 2,
            "code": "low_rumor_risk",
            "label": "Tier 2: Low Rumor Indicators",
            "short_label": "Low Rumor Risk",
            "color": "#0d9488",
            "bg": "#f0fdfa",
            "description": "Mostly neutral or credible language with minimal speculative or emotional cues.",
        }
    if pct < 60:
        return {
            "tier": 3,
            "code": "speculative_uncertain",
            "label": "Tier 3: Speculative / Verify Further",
            "short_label": "Needs Verification",
            "color": "#f59e0b",
            "bg": "#fffbeb",
            "description": "Mixed linguistic signals detected. Cross-check against WHO or CDC guidance.",
        }
    if pct < 80:
        return {
            "tier": 4,
            "code": "likely_rumor",
            "label": "Tier 4: Likely Rumor / Misleading",
            "short_label": "Likely Rumor",
            "color": "#ef4444",
            "bg": "#fef2f2",
            "description": "Multiple rumor markers present (sensational phrasing, hedging, or fear cues).",
        }
    return {
        "tier": 5,
        "code": "high_risk_rumor",
        "label": "Tier 5: High-Risk Misinformation",
        "short_label": "High-Risk Rumor",
        "color": "#991b1b",
        "bg": "#fef2f2",
        "description": "Very strong rumor signature across TF-IDF n-grams and psycho-linguistic features.",
    }


# Exact published benchmarks from the uploaded IEEE-format research paper
PAPER_METADATA = {
    "title": "COVID-19 Rumor Detection on Twitter Using Feature-Driven Machine Learning Models",
    "authors": [
        {"name": "Meduri Mounika Naga Bhavani", "affiliation": "Dept. of CSE, Narasaraopeta Engineering College, AP, India", "email": "medurimounika05@gmail.com"},
        {"name": "Pemma Anu Priya", "affiliation": "Dept. of CSE, Narasaraopeta Engineering College, AP, India", "email": "pemmaanupriya225@gmail.com"},
        {"name": "Mannem Rohan Prabhu", "affiliation": "Dept. of CSE, Narasaraopeta Engineering College, AP, India", "email": "rohanrocky340@gmail.com"},
        {"name": "Gubba Harshitha", "affiliation": "Dept. of CSD, Vardhaman College of Engineering, Hyderabad, India", "email": "gubbaharshitha1520@gmail.com"},
        {"name": "R. Soujanya", "affiliation": "Dept. of CSE, GRIET, Hyderabad, Telangana, India", "email": "soujanyar@griet.ac.in"},
        {"name": "Dr. Moturi Sireesha", "affiliation": "Dept. of CSE, Narasaraopeta Engineering College, AP, India", "email": "sireeshamoturi@gmail.com"},
        {"name": "M. Jyothi", "affiliation": "Dept. of CSE, Narasaraopeta Engineering College, AP, India", "email": "jyothi.jay16@gmail.com"},
    ],
    "dataset": "COVID-19 Rumor Dataset (Kaggle / en_dup.csv — False 'F' -> 1, True 'T' -> 0, Unverified 'U' removed)",
    "split": "80% Training / 20% Testing (stratified, leakage-free TF-IDF & SMOTE on training)",
    "test_samples_xgb": 1473,
    "table_v": [
        {"model": "Decision Tree", "A": 0.655, "B": 0.642, "C": 0.668},
        {"model": "Logistic Regression", "A": 0.658, "B": 0.709, "C": 0.715},
        {"model": "Naive Bayes", "A": 0.383, "B": 0.494, "C": 0.453},
        {"model": "Random Forest", "A": 0.655, "B": 0.744, "C": 0.718},
    ],
    "table_vi_xgb": {
        "model": "XGBoost (Proposed)",
        "features": "TF-IDF (1-3 n-grams, 5000 max) + Psycho-Linguistic (8) + SMOTE",
        "accuracy": 0.8466,
        "macro_precision": 0.85,
        "macro_recall": 0.85,
        "macro_f1": 0.85,
    },
    "confusion_matrix_fig2": {
        "tn": 202,
        "fp": 174,
        "fn": 87,
        "tp": 649,
        "labels": ["Non-Rumor (0)", "Rumor (1)"],
        "note": "Values read directly from Fig. 2 (Confusion Matrix - XGBoost) in the uploaded research paper.",
    },
    "related_work": [
        {"ref": "[1]", "author": "Haouari et al. (2020)", "dataset": "ArCOV19 (Twitter)", "approach": "Textual features", "limitation": "Arabic dataset; language-specific"},
        {"ref": "[3]", "author": "Shi et al. (2020)", "dataset": "COVID-19 OSN", "approach": "Content + propagation", "limitation": "No psycho-linguistic analysis"},
        {"ref": "[4]", "author": "Almars et al. (2022)", "dataset": "Twitter COVID data", "approach": "Text + attention (DL)", "limitation": "Accurate but complex & less interpretable"},
        {"ref": "[7]", "author": "Yang et al. (2020)", "dataset": "COVID-19 Rumor Dataset", "approach": "Textual features", "limitation": "Limited feature diversity"},
        {"ref": "[8]", "author": "Sharma et al. (2020)", "dataset": "Twitter conversations", "approach": "Content + contextual", "limitation": "Focuses on spread analysis"},
        {"ref": "[9]", "author": "Shrivastava et al. (2020)", "dataset": "OSN data", "approach": "Network + text features", "limitation": "High computational cost"},
        {"ref": "[12]", "author": "Hossain et al. (2020)", "dataset": "COVIDLies", "approach": "Text + metadata", "limitation": "Lacks psycho-linguistic cues"},
        {"ref": "[13]", "author": "Chen et al. (2021)", "dataset": "MMCoVaR", "approach": "Multimodal features", "limitation": "Multilingual dataset"},
        {"ref": "[14]", "author": "Krittanawong et al. (2020)", "dataset": "Social media", "approach": "Psychological analysis", "limitation": "Does not integrate content features"},
        {"ref": "Proposed", "author": "This Work", "dataset": "COVID-19 Rumor Dataset", "approach": "Content + Context + Psycho-linguistic + XGBoost", "limitation": "Unified lightweight fusion achieving 84.66%"},
    ],
    "references": [
        "[1] F. Haouari, M. Hasanain, R. Suwaileh, and T. Elsayed, 'ArCOV19-Rumors: Arabic COVID-19 Twitter Dataset for Misinformation Detection,' Proc. ACL Workshop on NLP for COVID-19, 2020.",
        "[2] Q. Li, Q. Zhang, L. Si, and Y. Liu, 'Rumor Detection on Social Media: Datasets, Methods and Opportunities,' IEEE Access, 2019.",
        "[3] A. Shi, Z. Qu, Q. Jia, and C. Lyu, 'Rumor Detection of COVID-19 Pandemic on Online Social Networks,' IEEE/ACM SEC, 2020.",
        "[4] A. M. Almars et al., 'HANN: Hybrid Attention Neural Network for Detecting Covid-19 Related Rumors,' IEEE Access, vol. 10, 2022.",
        "[5] A. F. Al-Qahtani et al., 'The COVID-19 Infodemic: A Survey,' IEEE Access, vol. 13, 2025.",
        "[7] Y. Yang et al., 'A COVID-19 Rumor Dataset,' Frontiers in Psychology, 2020.",
        "[8] K. Sharma et al., 'COVID-19 on Social Media: Analyzing Misinformation in Twitter Conversations,' ACL Workshop, 2020.",
        "[10] A. Zubiaga et al., 'Detection and Resolution of Rumours in Social Media,' ACM Computing Surveys, vol. 51, no. 2, 2018.",
    ],
}

MODEL_CATALOG = [
    {"id": "xgb_proposed", "name": "XGBoost (Proposed)", "family": "XGBoost", "feature_set": "TF-IDF + Psycho + SMOTE", "set_code": "FUSED", "paper_accuracy": 0.8466, "paper_f1": 0.8500, "notebook_cell": "Cell 13–15", "is_proposed": True},
    {"id": "rf_b", "name": "Random Forest (B)", "family": "Random Forest", "feature_set": "Content + Context", "set_code": "B", "paper_accuracy": 0.744, "paper_f1": None, "notebook_cell": "Cell 12", "is_proposed": False},
    {"id": "rf_c", "name": "Random Forest (C)", "family": "Random Forest", "feature_set": "Content + Psycho", "set_code": "C", "paper_accuracy": 0.718, "paper_f1": None, "notebook_cell": "Cell 12", "is_proposed": False},
    {"id": "lr_c", "name": "Logistic Regression (C)", "family": "Logistic Regression", "feature_set": "Content + Psycho", "set_code": "C", "paper_accuracy": 0.715, "paper_f1": None, "notebook_cell": "Paper Table V", "is_proposed": False},
    {"id": "lr_b", "name": "Logistic Regression (B)", "family": "Logistic Regression", "feature_set": "Content + Context", "set_code": "B", "paper_accuracy": 0.709, "paper_f1": None, "notebook_cell": "Paper Table V", "is_proposed": False},
    {"id": "dt_c", "name": "Decision Tree (C)", "family": "Decision Tree", "feature_set": "Content + Psycho", "set_code": "C", "paper_accuracy": 0.668, "paper_f1": None, "notebook_cell": "Cell 12", "is_proposed": False},
    {"id": "lr_a", "name": "Logistic Regression (A)", "family": "Logistic Regression", "feature_set": "Psycho-Linguistic", "set_code": "A", "paper_accuracy": 0.658, "paper_f1": None, "notebook_cell": "Paper Table V", "is_proposed": False},
    {"id": "dt_a", "name": "Decision Tree (A)", "family": "Decision Tree", "feature_set": "Psycho-Linguistic", "set_code": "A", "paper_accuracy": 0.655, "paper_f1": None, "notebook_cell": "Cell 12", "is_proposed": False},
    {"id": "rf_a", "name": "Random Forest (A)", "family": "Random Forest", "feature_set": "Psycho-Linguistic", "set_code": "A", "paper_accuracy": 0.655, "paper_f1": None, "notebook_cell": "Cell 12", "is_proposed": False},
    {"id": "dt_b", "name": "Decision Tree (B)", "family": "Decision Tree", "feature_set": "Content + Context", "set_code": "B", "paper_accuracy": 0.642, "paper_f1": None, "notebook_cell": "Cell 12", "is_proposed": False},
    {"id": "nb_b", "name": "Naive Bayes (B)", "family": "Naive Bayes", "feature_set": "Content + Context", "set_code": "B", "paper_accuracy": 0.494, "paper_f1": None, "notebook_cell": "Paper Table V", "is_proposed": False},
    {"id": "nb_c", "name": "Naive Bayes (C)", "family": "Naive Bayes", "feature_set": "Content + Psycho", "set_code": "C", "paper_accuracy": 0.453, "paper_f1": None, "notebook_cell": "Paper Table V", "is_proposed": False},
    {"id": "nb_a", "name": "Naive Bayes (A)", "family": "Naive Bayes", "feature_set": "Psycho-Linguistic", "set_code": "A", "paper_accuracy": 0.383, "paper_f1": None, "notebook_cell": "Paper Table V", "is_proposed": False},
]
