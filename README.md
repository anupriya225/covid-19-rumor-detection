# VeroScope — COVID-19 Rumor Detection Portal

A full-stack **React + Vite + FastAPI + scikit-learn + XGBoost** web application inspired by the visual structure and elegance of the KidneyCare Portal, built around your research paper:

> **COVID-19 Rumor Detection on Twitter Using Feature-Driven Machine Learning Models**  
> Meduri Mounika Naga Bhavani, Pemma Anu Priya, Mannem Rohan Prabhu, Gubba Harshitha, R. Soujanya, Dr. Moturi Sireesha, M. Jyothi

---

## Project Structure

```
hackerrank_project/
├── backend/
│   ├── main.py                      # FastAPI REST API (predict, batch, CSV, auth, history, contact, AI chat)
│   ├── db.py                        # SQLite persistence (users, predictions, contacts)
│   ├── requirements.txt             # Pinned scikit-learn==1.6.1 matching uploaded .pkl
│   ├── data/
│   │   └── covid_bootstrap_dataset.csv
│   ├── ml/
│   │   ├── features.py              # Exact clean_text, lexicons, sentiment, paper benchmarks
│   │   ├── train.py                 # Trains all 13 notebook models (Sets A, B, C + XGBoost SMOTE)
│   │   └── model_manager.py         # Loads bundle + inspects uploaded covid_rumor_model.pkl
│   └── models/
│       └── covid_rumor_model.pkl    # Your uploaded scikit-learn 1.6.1 LogisticRegression (5017 features)
├── frontend/
│   ├── src/
│   │   ├── components/              # Backdrop, Navbar, Footer, ChatWidget, RiskGauge
│   │   ├── context/AuthContext.jsx  # Local auth + toast notification system
│   │   ├── pages/                   # Home, Predict, Dashboard, About, Contact, Login, Register
│   │   ├── styles/index.css         # Complete KidneyCare-inspired design system
│   │   ├── api.js                   # Fetch client proxied to FastAPI
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
└── start-dev.ps1                    # Launches both backend & frontend
```

---

## Running Locally

### 1. Start the FastAPI Backend (Port 8000)
```powershell
backend\.venv\Scripts\python -m uvicorn main:app --app-dir backend --reload --port 8000
```
On first boot, it trains and caches all **13 Colab notebook models** into `backend/models/veroscope_bundle.joblib`, initializes `backend/data/veroscope.db`, and loads & inspects your uploaded `backend/models/covid_rumor_model.pkl`.

### 2. Start the React Frontend (Port 5173)
```powershell
npm --prefix frontend run dev
```
Open **http://localhost:5173**.

### Demo Credentials
- **Email:** `demo@veroscope.ai`
- **Password:** `veroscope123`  
*(Guest mode works immediately on all pages, including the Rumor Detector, Dashboard, and Research views.)*

---

## Plugging In Your Full Kaggle Dataset (`en_dup.csv`) or Colab XGBoost

```powershell
# Retrain all 13 models on your full Google Drive en_dup.csv dataset:
backend\.venv\Scripts\python backend\ml\train.py --data path\to\en_dup.csv
```

If you also export `tfidf_vectorizer.pkl` and `xgboost_proposed.pkl` from Google Colab, place them directly in `backend/models/` — the backend automatically detects and uses them for proposed XGBoost inference!

---

## About Your Uploaded `covid_rumor_model.pkl`
- **Estimator:** `sklearn.linear_model._logistic.LogisticRegression`
- **scikit-learn Version:** `1.6.1` (pinned in `backend/requirements.txt`)
- **Expected Feature Count:** `5,017`
- **Classes:** `[0, 1]` (`0 = Non-Rumor`, `1 = Rumor`)
- Because it was saved separately from its `TfidfVectorizer`, raw-text predictions run through the live 13-model pipeline trained directly from `covid2.ipynb`, while the uploaded `.pkl` is loaded, inspected on the Dashboard, and callable directly via `POST /api/predict/uploaded-pkl` with a 5,017-element numeric vector.
