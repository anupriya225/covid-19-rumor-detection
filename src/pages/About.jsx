import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Layers,
  ScanSearch,
  Award,
} from 'lucide-react';
import { api } from '../api';

export default function About() {
  const [research, setResearch] = useState(null);

  useEffect(() => {
    api.research()
      .then((r) => setResearch(r))
      .catch(() => {});
  }, []);

  return (
    <div className="container fade-in" style={{ paddingBottom: 52 }}>
      <section className="portal-hero">
        <div className="portal-hero-grid">
          <div>
            <div className="hero-pill">
              <BookOpen size={14} />
              Research Paper &amp; Methodology
            </div>
            <h1>
              {research?.title || 'COVID-19 Rumor Detection on Twitter Using Feature-Driven ML'}
            </h1>
            <p className="hero-subtitle">
              A reproducible, lightweight machine-learning framework uniting psycho-linguistic,
              content-context, and TF-IDF n-gram features — implemented end-to-end from Google Colab
              into a full-stack React + FastAPI web portal.
            </p>
            <div className="hero-cta-row">
              <Link to="/predict" className="btn btn-teal">
                <ScanSearch size={17} /> Open Rumor Detector
              </Link>
              <Link to="/dashboard" className="btn btn-outline-white">
                View Benchmark Charts
              </Link>
            </div>
          </div>

          <aside className="portal-hero-panel">
            <div className="panel-header">
              <div className="panel-header-title">
                <Award size={17} color="#2dd4bf" />
                Core Proposed Results
              </div>
              <span className="panel-header-meta">Table VI (n=1,473)</span>
            </div>
            <div className="portal-panel-list" style={{ marginBottom: 0 }}>
              <div className="portal-panel-item" style={{ justifyContent: 'space-between' }}>
                <span>Overall Accuracy</span>
                <strong style={{ color: '#2dd4bf', fontSize: '1.08rem' }}>84.66%</strong>
              </div>
              <div className="portal-panel-item" style={{ justifyContent: 'space-between' }}>
                <span>Macro Precision</span>
                <strong style={{ color: '#7dd3fc', fontSize: '1.08rem' }}>85.00%</strong>
              </div>
              <div className="portal-panel-item" style={{ justifyContent: 'space-between' }}>
                <span>Macro Recall</span>
                <strong style={{ color: '#7dd3fc', fontSize: '1.08rem' }}>85.00%</strong>
              </div>
              <div className="portal-panel-item" style={{ justifyContent: 'space-between' }}>
                <span>Macro F1-Score</span>
                <strong style={{ color: '#34d399', fontSize: '1.08rem' }}>85.00%</strong>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Pipeline Architecture */}
      <section className="portal-section-surface">
        <div className="section-header" style={{ marginBottom: 20 }}>
          <span className="section-tag">System Architecture</span>
          <h2>End-to-End Leakage-Free ML Pipeline</h2>
          <p>Directly mapped from Figure 1 of the paper and Cells 1–15 of <code>covid2.ipynb</code>.</p>
        </div>
        <div className="pipeline-flow">
          {[
            { step: 'Stage 1', title: 'Data Cleaning', desc: 'Remove Unverified (U), map F→1 (rumor) & T→0 (non-rumor), lowercase, strip URLs, @mentions, # and symbols.' },
            { step: 'Stage 2', title: 'Feature Extraction', desc: 'Set A: 8 psycho-linguistic features + TextBlob sentiment. Set B: 6 content-context counts. TF-IDF: 5,000 (1–3 n-grams).' },
            { step: 'Stage 3', title: 'Feature Fusion', desc: 'Evaluate A, B, and C (B+A) separately, plus FUSED = hstack([TF-IDF, Psycho]) sparse matrix.' },
            { step: 'Stage 4', title: 'SMOTE Balancing', desc: '80:20 stratified split before TF-IDF fitting; SMOTE oversampling applied strictly on training split.' },
            { step: 'Stage 5', title: 'Classification', desc: 'Train Decision Tree, Logistic Regression, Naive Bayes, Random Forest, and Proposed XGBoost (350 trees).' },
          ].map((s) => (
            <div key={s.step} className="pipeline-step">
              <div className="pipeline-step-num">{s.step}</div>
              <h4>{s.title}</h4>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Benchmark Table V */}
      <section className="section-gap card card-accent-teal">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Layers size={19} color="#0d9488" /> Table V &amp; VI — Experimental Results Across Feature Sets
        </h3>
        <p style={{ marginBottom: 14 }}>
          Side-by-side comparison of published accuracies from the paper alongside live runtime model scores.
        </p>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Model</th>
                <th>Set A (Psycho)</th>
                <th>Set B (Content + Context)</th>
                <th>Set C (All Features)</th>
                <th>Fused (TF-IDF + Psycho + SMOTE)</th>
              </tr>
            </thead>
            <tbody>
              {(research?.table_v || []).map((row) => (
                <tr key={row.model}>
                  <td><strong>{row.model}</strong></td>
                  <td>{(row.A * 100).toFixed(1)}%</td>
                  <td><strong>{(row.B * 100).toFixed(1)}%</strong></td>
                  <td>{(row.C * 100).toFixed(1)}%</td>
                  <td style={{ color: 'var(--text-light)' }}>—</td>
                </tr>
              ))}
              <tr className="row-highlight">
                <td>
                  <strong>XGBoost (Proposed)</strong>{' '}
                  <span className="badge badge-teal">Best</span>
                </td>
                <td>—</td>
                <td>—</td>
                <td>—</td>
                <td><strong style={{ color: 'var(--teal-700)', fontSize: '0.96rem' }}>84.66% (F1: 85%)</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Related Work Table I */}
      <section className="section-gap card card-accent-blue">
        <h3 style={{ marginBottom: 12 }}>Table I — Comparison of Related Work</h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ref</th>
                <th>Author (Year)</th>
                <th>Dataset</th>
                <th>Features / Approach</th>
                <th>Findings / Limitations</th>
              </tr>
            </thead>
            <tbody>
              {(research?.related_work || []).map((r) => (
                <tr key={r.ref} className={r.ref === 'Proposed' ? 'row-highlight' : ''}>
                  <td><strong>{r.ref}</strong></td>
                  <td>{r.author}</td>
                  <td>{r.dataset}</td>
                  <td>{r.approach}</td>
                  <td>{r.limitation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
