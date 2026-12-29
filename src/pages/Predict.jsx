import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ScanSearch,
  Upload,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Info,
  Printer,
  RotateCcw,
  FileSpreadsheet,
  Loader2,
  Cpu,
  Layers,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import RiskGauge from '../components/RiskGauge';

const SAMPLES = [
  {
    label: 'Miracle Cure (Rumor)',
    text: 'BREAKING!! Drinking hot lemon water with garlic kills COVID-19 instantly! Hospitals are hiding this cheap cure!! #CovidCure #WakeUp',
  },
  {
    label: '5G Conspiracy (Rumor)',
    text: 'URGENT: 5G towers are spreading coronavirus everywhere! Everyone is terrified and nobody talks about it!! Share before deleted!!',
  },
  {
    label: 'Vaccine DNA (Rumor)',
    text: 'Is it true that the vaccine alters human DNA permanently?! Sounds terrifying and nobody can deny it!! #VaccineDanger',
  },
  {
    label: 'WHO Update (Non-Rumor)',
    text: 'The World Health Organization confirmed that COVID-19 vaccines passed rigorous Phase 3 clinical trials for safety and efficacy. https://www.who.int',
  },
  {
    label: 'CDC Guidance (Non-Rumor)',
    text: 'CDC updated guidance recommends washing hands regularly with soap and water for at least 20 seconds to reduce transmission. https://www.cdc.gov',
  },
];

const MODEL_OPTIONS = [
  { id: 'xgb_proposed', label: 'XGBoost Proposed (TF-IDF + Psycho + SMOTE) — 84.66%' },
  { id: 'ensemble', label: 'All 13 Models Consensus Ensemble' },
  { id: 'rf_b', label: 'Random Forest (B: Content + Context) — 74.4%' },
  { id: 'rf_c', label: 'Random Forest (C: Content + Psycho) — 71.8%' },
  { id: 'lr_c', label: 'Logistic Regression (C: Content + Psycho) — 71.5%' },
  { id: 'lr_b', label: 'Logistic Regression (B: Content + Context) — 70.9%' },
  { id: 'dt_c', label: 'Decision Tree (C: Content + Psycho) — 66.8%' },
  { id: 'lr_a', label: 'Logistic Regression (A: Psycho Only) — 65.8%' },
  { id: 'rf_a', label: 'Random Forest (A: Psycho Only) — 65.5%' },
  { id: 'dt_a', label: 'Decision Tree (A: Psycho Only) — 65.5%' },
  { id: 'dt_b', label: 'Decision Tree (B: Content + Context) — 64.2%' },
  { id: 'nb_b', label: 'Naive Bayes (B: Content + Context) — 49.4%' },
  { id: 'nb_c', label: 'Naive Bayes (C: Content + Psycho) — 45.3%' },
  { id: 'nb_a', label: 'Naive Bayes (A: Psycho Only) — 38.3%' },
];

const CATEGORY_LABELS = {
  fear_words: 'Fear',
  hedges: 'Hedge',
  negations: 'Negation',
  superlatives: 'Superlative',
  adverbs: 'Adverb',
  pronouns: 'Pronoun',
  trust_words: 'Trust',
};

function HighlightedText({ rawText, matchedTokens }) {
  const tokenMap = {};
  Object.entries(matchedTokens || {}).forEach(([cat, words]) => {
    words.forEach((w) => {
      tokenMap[w.toLowerCase()] = cat;
    });
  });

  const parts = rawText.split(/(\s+)/);
  return (
    <div className="token-preview">
      {parts.map((part, idx) => {
        const cleaned = part.toLowerCase().replace(/[^a-z']/g, '');
        const cat = tokenMap[cleaned];
        if (cat) {
          return (
            <span key={idx} className={`tok-pill tok-${cat}`} title={`Lexicon: ${CATEGORY_LABELS[cat]}`}>
              {part}
            </span>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </div>
  );
}

export default function Predict() {
  const [searchParams] = useSearchParams();
  const { addToast } = useAuth();
  const [mode, setMode] = useState('single');
  const [text, setText] = useState(searchParams.get('text') || SAMPLES[0].text);
  const [modelId, setModelId] = useState('xgb_proposed');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [batchText, setBatchText] = useState(
    SAMPLES.map((s) => s.text).join('\n')
  );
  const [batchResult, setBatchResult] = useState(null);

  const runAnalysis = async (textToRun = text, modelToRun = modelId) => {
    if (!textToRun || textToRun.trim().length < 3) {
      addToast('Please enter at least 3 characters to analyze.', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.predict(textToRun.trim(), modelToRun, true);
      setResult(res);
      addToast(`Analysis complete: ${res.verdict} (${(res.rumor_probability * 100).toFixed(1)}% rumor score)`);
    } catch (err) {
      addToast(err.message || 'Analysis failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const incoming = searchParams.get('text');
    if (incoming) {
      setText(incoming);
      runAnalysis(incoming, modelId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runBatch = async () => {
    const lines = batchText.split('\n').map((l) => l.trim()).filter((l) => l.length >= 3);
    if (!lines.length) {
      addToast('Enter at least one tweet per line.', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.predictBatch(lines, modelId);
      setBatchResult(res);
      addToast(`Analyzed ${res.count} tweets (${res.rumors} rumors flagged).`);
    } catch (err) {
      addToast(err.message || 'Batch analysis failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    try {
      const res = await api.predictBatchCsv(file, modelId);
      setBatchResult(res);
      addToast(`Processed ${res.count} rows from ${res.filename}.`);
    } catch (err) {
      addToast(err.message || 'CSV upload failed', 'error');
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const psyChartData = result
    ? [
        { name: 'Hedges', count: result.features.psycho.hedges, color: '#f59e0b' },
        { name: 'Negations', count: result.features.psycho.negations, color: '#f97316' },
        { name: 'Pronouns', count: result.features.psycho.pronouns, color: '#64748b' },
        { name: 'Adverbs', count: result.features.psycho.adverbs, color: '#0284c7' },
        { name: 'Superl.', count: result.features.psycho.superlatives, color: '#7c3aed' },
        { name: 'Fear', count: result.features.psycho.fear_words, color: '#ef4444' },
        { name: 'Trust', count: result.features.psycho.trust_words, color: '#10b981' },
      ]
    : [];

  return (
    <div className="container fade-in" style={{ paddingBottom: 48 }}>
      {/* Portal Hero */}
      <section className="portal-hero no-print">
        <div className="portal-hero-grid">
          <div>
            <div className="hero-pill">
              <ScanSearch size={14} />
              Live ML Screening Console
            </div>
            <h1>
              COVID-19 <span className="gradient-text">Rumor Detector</span>
            </h1>
            <p className="hero-subtitle">
              Evaluate any tweet, headline, or forwarded health claim using all 13 models from
              your Colab notebook — complete with psycho-linguistic token highlighting, sentiment
              analysis, TF-IDF term weights, and cross-model consensus.
            </p>
            <div className="hero-cta-row">
              <Link to="/dashboard" className="btn btn-outline-white btn-sm">
                View Screening History
              </Link>
              <Link to="/about" className="btn btn-outline-white btn-sm">
                Inspect Methodology
              </Link>
            </div>
          </div>
          <aside className="portal-hero-panel">
            <div className="panel-header">
              <div className="panel-header-title">
                <Cpu size={17} color="#2dd4bf" />
                Assessment Workflow
              </div>
              <span className="panel-header-meta">Real-Time Inference</span>
            </div>
            <div className="portal-panel-list" style={{ marginBottom: 0 }}>
              <div className="portal-panel-item">
                <div className="panel-item-icon" style={{ background: 'rgba(37,99,235,0.22)', color: '#60a5fa' }}>
                  <Layers size={15} />
                </div>
                <span>Choose Proposed XGBoost, Consensus, or any Set A / B / C model</span>
              </div>
              <div className="portal-panel-item">
                <div className="panel-item-icon" style={{ background: 'rgba(20,184,166,0.22)', color: '#2dd4bf' }}>
                  <Sparkles size={15} />
                </div>
                <span>Inspect radial rumor score gauge &amp; highlighted lexicon cues</span>
              </div>
              <div className="portal-panel-item">
                <div className="panel-item-icon" style={{ background: 'rgba(16,185,129,0.22)', color: '#34d399' }}>
                  <Printer size={15} />
                </div>
                <span>Auto-saved to your history table with printable report support</span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Input Card */}
      <section className="portal-section-surface no-print" style={{ padding: '30px 32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div className="tab-bar" style={{ marginBottom: 0 }}>
            <button
              className={`tab-btn ${mode === 'single' ? 'active' : ''}`}
              onClick={() => setMode('single')}
            >
              <ScanSearch size={15} /> Single Tweet Analysis
            </button>
            <button
              className={`tab-btn ${mode === 'batch' ? 'active' : ''}`}
              onClick={() => setMode('batch')}
            >
              <FileSpreadsheet size={15} /> Batch / CSV Screening
            </button>
          </div>
          <div style={{ minWidth: 300, flex: '0 1 380px' }}>
            <select
              className="form-select"
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
            >
              {MODEL_OPTIONS.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>
        </div>

        {mode === 'single' ? (
          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
              Try a Sample Claim:
            </div>
            <div className="sample-chips">
              {SAMPLES.map((s) => (
                <button
                  key={s.label}
                  className="chip-btn"
                  onClick={() => setText(s.text)}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="form-group">
              <textarea
                className="form-textarea"
                placeholder="Paste a COVID-19 tweet, news snippet, or WhatsApp forward to analyze..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {text.length} / 2000 characters • Exact regex cleaning &amp; lexicon extraction active
              </span>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline-slate"
                  onClick={() => {
                    setText('');
                    setResult(null);
                  }}
                >
                  <RotateCcw size={16} /> Clear
                </button>
                <button
                  type="button"
                  className="btn btn-teal"
                  disabled={loading}
                  onClick={() => runAnalysis()}
                >
                  {loading ? <Loader2 size={17} className="spin" /> : <ScanSearch size={17} />}
                  {loading ? 'Analyzing...' : 'Analyze Tweet'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ marginTop: 20 }}>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 12 }}>
              Paste multiple tweets (one per line, up to 50) OR upload a CSV file with a{' '}
              <code>content</code> or <code>text</code> column.
            </p>
            <textarea
              className="form-textarea"
              rows={6}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 14 }}>
              <label className="btn btn-outline-slate" style={{ cursor: 'pointer' }}>
                <Upload size={16} /> Upload CSV File
                <input type="file" accept=".csv,.txt" hidden onChange={handleCsvUpload} />
              </label>
              <button className="btn btn-teal" disabled={loading} onClick={runBatch}>
                {loading ? <Loader2 size={16} className="spin" /> : <FileSpreadsheet size={16} />}
                Screen Batch
              </button>
            </div>
          </div>
        )}
      </section>

      {/* SINGLE RESULT */}
      {mode === 'single' && result && (
        <div className="fade-in">
          {/* Primary Verdict Row */}
          <section className="portal-section-surface" style={{ padding: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
              <div>
                <span className="section-tag" style={{ marginBottom: 4 }}>Verification Report</span>
                <h2 style={{ fontSize: '1.5rem', color: 'var(--text-main)' }}>
                  {result.model_name}
                </h2>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Feature Space: <strong>{result.feature_set}</strong> • Runtime Corpus:{' '}
                  <strong>{result.runtime_mode === 'bootstrap' ? 'Curated Bootstrap Dataset' : 'Full Kaggle en_dup.csv'}</strong>
                </p>
              </div>
              <button className="btn btn-outline-slate btn-sm no-print" onClick={() => window.print()}>
                <Printer size={15} /> Print Report
              </button>
            </div>

            <div className="two-col-grid" style={{ gridTemplateColumns: '0.75fr 1.25fr', alignItems: 'center' }}>
              <div
                className="card"
                style={{
                  textAlign: 'center',
                  background: result.risk_tier.bg,
                  borderColor: result.risk_tier.color,
                  borderWidth: 2,
                }}
              >
                <RiskGauge
                  probability={result.rumor_probability}
                  color={result.risk_tier.color}
                  label="Rumor Prob."
                />
                <div
                  style={{
                    marginTop: 10,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 14px',
                    borderRadius: 999,
                    background: '#fff',
                    color: result.risk_tier.color,
                    fontWeight: 800,
                    fontSize: '0.9rem',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  {result.prediction === 1 ? <ShieldAlert size={17} /> : <ShieldCheck size={17} />}
                  {result.verdict.toUpperCase()}
                </div>
                <div style={{ marginTop: 10, fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-main)' }}>
                  {result.risk_tier.label}
                </div>
                <p style={{ fontSize: '0.8rem', marginTop: 4 }}>{result.risk_tier.description}</p>
              </div>

              <div>
                <h3 style={{ fontSize: '1rem', color: 'var(--text-main)', marginBottom: 10 }}>
                  Highlighted Psycho-Linguistic Tokens
                </h3>
                <HighlightedText
                  rawText={result.text}
                  matchedTokens={result.features.matched_tokens}
                />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10, fontSize: '0.72rem' }}>
                  {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
                    <span key={k} className={`tok-pill tok-${k}`}>{lbl}</span>
                  ))}
                </div>

                {/* Signals */}
                <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {result.signals.map((sig, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '9px 13px',
                        borderRadius: 10,
                        background:
                          sig.type === 'warning'
                            ? '#fef2f2'
                            : sig.type === 'positive'
                            ? '#f0fdf4'
                            : '#f8fafc',
                        border: '1px solid var(--border)',
                        fontSize: '0.84rem',
                      }}
                    >
                      {sig.type === 'warning' ? (
                        <AlertTriangle size={15} color="#dc2626" />
                      ) : sig.type === 'positive' ? (
                        <CheckCircle2 size={15} color="#059669" />
                      ) : (
                        <Info size={15} color="#64748b" />
                      )}
                      <div>
                        <strong>{sig.label}</strong>
                        {sig.detail && (
                          <span style={{ color: 'var(--text-muted)', marginLeft: 6 }}>— {sig.detail}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Consensus mini strip */}
                <div className="callout-teal" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <span>
                    <strong>13-Model Consensus:</strong> {result.ensemble.rumor_votes} voted{' '}
                    <strong>Rumor</strong> / {result.ensemble.non_rumor_votes} voted{' '}
                    <strong>Non-Rumor</strong> ({result.ensemble.agreement_pct}% agreement)
                  </span>
                  <span>
                    Sentiment: <strong>{result.features.psycho.sentiment}</strong>
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Feature Charts Row */}
          <section className="section-gap two-col-grid">
            <div className="card card-accent-teal">
              <h3>Psycho-Linguistic Feature Counts (Set A)</h3>
              <p style={{ marginBottom: 14 }}>
                Exact lexicon match counts extracted by <code>extract_psycho()</code> in Cell 6.
              </p>
              <div style={{ width: '100%', height: 250 }}>
                <ResponsiveContainer>
                  <BarChart data={psyChartData} margin={{ top: 6, right: 12, left: -16, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {psyChartData.map((d, i) => (
                        <Cell key={i} fill={d.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card card-accent-blue">
              <h3>Content &amp; Context Features (Set B)</h3>
              <p style={{ marginBottom: 14 }}>
                Structural metadata metrics computed directly from raw tweet text (Cell 5).
              </p>
              <div className="grid-cards-sm" style={{ gap: 12 }}>
                {[
                  { label: 'Word Count', val: result.features.content.len_words },
                  { label: 'Question (?)', val: result.features.content.question_marks },
                  { label: 'Exclaim (!)', val: result.features.content.exclaim_marks },
                  { label: 'Hashtags (#)', val: result.features.content.hashtags },
                  { label: 'Mentions (@)', val: result.features.content.mentions },
                  { label: 'URLs (http)', val: result.features.content.urls },
                ].map((f) => (
                  <div
                    key={f.label}
                    style={{
                      background: '#f8fafc',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: '12px 14px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--navy-800)' }}>{f.val}</div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)' }}>{f.label}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                  Top Active TF-IDF Terms (1–3 n-grams)
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {result.top_tfidf_terms.length ? (
                    result.top_tfidf_terms.map((t) => (
                      <span key={t.term} className="badge badge-blue">
                        {t.term} ({t.weight.toFixed(2)})
                      </span>
                    ))
                  ) : (
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>No high-weight n-grams matched</span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 13-Model Consensus Table */}
          <section className="portal-section-surface" style={{ padding: '28px 32px' }}>
            <div style={{ marginBottom: 16 }}>
              <span className="section-tag blue" style={{ marginBottom: 6 }}>Cross-Model Consensus</span>
              <h3 style={{ fontSize: '1.25rem', color: 'var(--text-main)' }}>
                All 13 Notebook Models — Live Side-by-Side Predictions
              </h3>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>Feature Set</th>
                    <th>Verdict</th>
                    <th>Rumor Probability</th>
                    <th>Paper Accuracy</th>
                  </tr>
                </thead>
                <tbody>
                  {result.model_breakdown.map((m) => (
                    <tr key={m.id} className={m.is_proposed ? 'row-highlight' : ''}>
                      <td>
                        <strong>{m.name}</strong>
                        {m.is_proposed && (
                          <span className="badge badge-teal" style={{ marginLeft: 8 }}>Proposed</span>
                        )}
                      </td>
                      <td>{m.feature_set}</td>
                      <td>
                        <span className={`badge ${m.prediction === 1 ? 'badge-rumor' : 'badge-nonrumor'}`}>
                          {m.verdict}
                        </span>
                      </td>
                      <td>
                        <div className="prob-bar-track">
                          <div
                            className="prob-bar-fill"
                            style={{
                              width: `${Math.round(m.rumor_probability * 100)}%`,
                              background: m.prediction === 1 ? '#ef4444' : '#10b981',
                            }}
                          />
                        </div>
                        <strong>{(m.rumor_probability * 100).toFixed(1)}%</strong>
                      </td>
                      <td>{(m.paper_accuracy * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 18 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                Preprocessed Text Output (<code>clean_text()</code> from Cell 4)
              </div>
              <div className="code-block">{result.clean_text}</div>
            </div>
          </section>
        </div>
      )}

      {/* BATCH RESULTS */}
      {mode === 'batch' && batchResult && (
        <section className="portal-section-surface fade-in" style={{ padding: '28px 32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
            <div>
              <span className="section-tag" style={{ marginBottom: 4 }}>Batch Results</span>
              <h3 style={{ fontSize: '1.3rem', color: 'var(--text-main)' }}>
                Screened {batchResult.count} Claims
              </h3>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <span className="badge badge-rumor">Rumors: {batchResult.rumors}</span>
              <span className="badge badge-nonrumor">Non-Rumors: {batchResult.non_rumors}</span>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Tweet / Claim</th>
                  <th>Verdict</th>
                  <th>Rumor Prob.</th>
                  <th>Tier</th>
                  <th>Consensus</th>
                </tr>
              </thead>
              <tbody>
                {batchResult.results.map((r, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td style={{ maxWidth: 460 }}>{r.text}</td>
                    <td>
                      <span className={`badge ${r.prediction === 1 ? 'badge-rumor' : 'badge-nonrumor'}`}>
                        {r.verdict}
                      </span>
                    </td>
                    <td><strong>{(r.rumor_probability * 100).toFixed(1)}%</strong></td>
                    <td>{r.risk_tier.short_label}</td>
                    <td>{r.ensemble.rumor_votes}/{r.ensemble.total_models}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
