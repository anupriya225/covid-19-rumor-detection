import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  ShieldAlert,
  ShieldCheck,
  Activity,
  Trash2,
  Download,
  Search,
  Cpu,
  Database,
  CheckCircle2,
  ScanSearch,
  FileCode2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { addToast } = useAuth();
  const [historyData, setHistoryData] = useState({ items: [], summary: null });
  const [statusData, setStatusData] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [h, s] = await Promise.all([api.history(150), api.modelsStatus()]);
      setHistoryData(h);
      setStatusData(s);
    } catch (err) {
      addToast(err.message || 'Failed to load dashboard data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (id) => {
    try {
      await api.deleteHistory(id);
      setHistoryData((prev) => ({
        ...prev,
        items: prev.items.filter((i) => i.id !== id),
      }));
      addToast('Record removed from screening history.');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const exportCsv = () => {
    const rows = filteredItems;
    if (!rows.length) {
      addToast('No records to export.', 'error');
      return;
    }
    const header = ['ID', 'Timestamp', 'Model', 'Verdict', 'RumorProb', 'Tier', 'Text'];
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.id,
          `"${r.created_at}"`,
          `"${r.model_name}"`,
          r.verdict,
          (r.rumor_probability * 100).toFixed(1) + '%',
          `"${r.tier_label}"`,
          `"${String(r.text).replace(/"/g, '""')}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rumor-detection-screening-history.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredItems = (historyData.items || []).filter((item) => {
    if (filter === 'rumor' && item.prediction !== 1) return false;
    if (filter === 'nonrumor' && item.prediction !== 0) return false;
    if (search.trim() && !item.text.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const summary = historyData.summary || {
    total_analyses: 0,
    rumors_flagged: 0,
    non_rumors_verified: 0,
    avg_confidence_pct: 0,
  };

  const pieData = [
    { name: 'Rumors Flagged', value: summary.rumors_flagged || 0, color: '#ef4444' },
    { name: 'Verified Non-Rumor', value: summary.non_rumors_verified || 0, color: '#10b981' },
  ].filter((d) => d.value > 0);

  const paperCompare = statusData?.paper_benchmarks?.table_v
    ? [
        ...statusData.paper_benchmarks.table_v.map((r) => ({
          model: r.model.replace('Logistic Regression', 'Log. Reg.'),
          'Set A (Psycho)': +(r.A * 100).toFixed(1),
          'Set B (Content)': +(r.B * 100).toFixed(1),
          'Set C (All)': +(r.C * 100).toFixed(1),
        })),
        {
          model: 'XGBoost*',
          'Proposed Fused': 84.66,
        },
      ]
    : [];

  const cm = statusData?.paper_benchmarks?.confusion_matrix_fig2 || { tn: 202, fp: 174, fn: 87, tp: 649 };
  const pkl = statusData?.uploaded_pkl;

  return (
    <div className="container fade-in" style={{ paddingBottom: 52 }}>
      <section className="portal-hero">
        <div className="portal-hero-grid">
          <div>
            <div className="hero-pill">
              <LayoutDashboard size={14} />
              Analytics &amp; Model Monitoring
            </div>
            <h1>
              Screening <span className="gradient-text">Dashboard</span>
            </h1>
            <p className="hero-subtitle">
              Track your live COVID-19 tweet verifications, compare published paper benchmarks,
              inspect your uploaded <code>covid_rumor_model.pkl</code> estimator, and export logs.
            </p>
            <div className="hero-cta-row">
              <Link to="/predict" className="btn btn-teal">
                <ScanSearch size={17} /> New Rumor Scan
              </Link>
              <button className="btn btn-outline-white" onClick={exportCsv}>
                <Download size={17} /> Export History CSV
              </button>
            </div>
          </div>

          <aside className="portal-hero-panel">
            <div className="panel-header">
              <div className="panel-header-title">
                <Database size={17} color="#2dd4bf" />
                Active Runtime Environment
              </div>
              <span className="panel-header-meta">
                {statusData?.dataset_info?.mode === 'full_kaggle' ? 'Full Kaggle' : 'Bootstrap Ready'}
              </span>
            </div>
            <div className="portal-panel-list" style={{ marginBottom: 0 }}>
              <div className="portal-panel-item">
                <div className="panel-item-icon" style={{ background: 'rgba(16,185,129,0.22)', color: '#34d399' }}>
                  <CheckCircle2 size={15} />
                </div>
                <span>
                  13 live classifiers trained ({statusData?.dataset_info?.total_samples || 0} samples,
                  TF-IDF vocab: {statusData?.dataset_info?.tfidf_vocab_size || 0})
                </span>
              </div>
              <div className="portal-panel-item">
                <div className="panel-item-icon" style={{ background: 'rgba(59,130,246,0.22)', color: '#60a5fa' }}>
                  <FileCode2 size={15} />
                </div>
                <span>
                  Uploaded PKL: {pkl?.loaded ? `LogisticRegression (${pkl.n_features_in} features)` : 'Not loaded'}
                </span>
              </div>
              <div className="portal-panel-item">
                <div className="panel-item-icon" style={{ background: 'rgba(20,184,166,0.22)', color: '#2dd4bf' }}>
                  <Cpu size={15} />
                </div>
                <span>
                  SMOTE balancing: {statusData?.dataset_info?.smote_applied ? 'Active on train split' : 'Balanced dataset'}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* KPI Strip */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon icon-blue"><Activity size={22} /></div>
          <div>
            <div className="kpi-value">{summary.total_analyses}</div>
            <div className="kpi-label">Total Analyses</div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon icon-red"><ShieldAlert size={22} /></div>
          <div>
            <div className="kpi-value">{summary.rumors_flagged}</div>
            <div className="kpi-label">Rumors Flagged</div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon icon-green"><ShieldCheck size={22} /></div>
          <div>
            <div className="kpi-value">{summary.non_rumors_verified}</div>
            <div className="kpi-label">Verified Non-Rumors</div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon icon-teal"><Cpu size={22} /></div>
          <div>
            <div className="kpi-value">{summary.avg_confidence_pct}%</div>
            <div className="kpi-label">Avg. Confidence</div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <section className="section-gap two-col-grid" style={{ gridTemplateColumns: '1.35fr 0.85fr' }}>
        <div className="card card-accent-blue">
          <h3>Published Paper Benchmark Comparison (Accuracy %)</h3>
          <p style={{ marginBottom: 14 }}>
            Table V (Sets A, B, C) alongside Table VI Proposed XGBoost* (TF-IDF + Psycho + SMOTE = 84.66%).
          </p>
          <div style={{ width: '100%', height: 290 }}>
            <ResponsiveContainer>
              <BarChart data={paperCompare} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="model" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip formatter={(val) => `${val}%`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Set A (Psycho)" fill="#60a5fa" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Set B (Content)" fill="#0d9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Set C (All)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Proposed Fused" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card card-accent-teal">
          <h3>Paper Confusion Matrix (Fig. 2 — XGBoost)</h3>
          <p style={{ marginBottom: 18 }}>
            Exact values read from Fig. 2 in the uploaded research paper.
          </p>
          <div className="cm-grid">
            <div />
            <div className="cm-axis">Pred: Non-Rumor</div>
            <div className="cm-axis">Pred: Rumor</div>

            <div className="cm-axis" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
              True: Non-Rumor
            </div>
            <div className="cm-cell" style={{ background: '#0f766e', color: '#fff' }}>
              <div className="cm-num">{cm.tn}</div>
              <div className="cm-sub">True Negative</div>
            </div>
            <div className="cm-cell" style={{ background: '#fef3c7', color: '#92400e' }}>
              <div className="cm-num">{cm.fp}</div>
              <div className="cm-sub">False Positive</div>
            </div>

            <div className="cm-axis" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
              True: Rumor
            </div>
            <div className="cm-cell" style={{ background: '#fee2e2', color: '#991b1b' }}>
              <div className="cm-num">{cm.fn}</div>
              <div className="cm-sub">False Negative</div>
            </div>
            <div className="cm-cell" style={{ background: '#1e3a8a', color: '#fff' }}>
              <div className="cm-num">{cm.tp}</div>
              <div className="cm-sub">True Positive</div>
            </div>
          </div>
        </div>
      </section>

      {/* Distribution + Uploaded PKL Inspector */}
      <section className="section-gap two-col-grid" style={{ gridTemplateColumns: '0.85fr 1.35fr' }}>
        <div className="card">
          <h3>Your Screening Verdict Mix</h3>
          <p style={{ marginBottom: 12 }}>Distribution across saved analyses in SQLite.</p>
          {pieData.length ? (
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={4}
                  >
                    {pieData.map((d, i) => (
                      <Cell key={i} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{ padding: '44px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              No screenings recorded yet. <Link to="/predict" style={{ color: 'var(--blue-600)', fontWeight: 700 }}>Analyze a tweet</Link> to populate charts.
            </div>
          )}
        </div>

        <div className="card card-accent-amber">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <h3>Uploaded Model Artifact Inspector</h3>
            <span className={`badge ${pkl?.loaded ? 'badge-teal' : 'badge-amber'}`}>
              {pkl?.loaded ? 'Loaded Successfully' : 'Pending'}
            </span>
          </div>
          {pkl?.loaded ? (
            <>
              <div className="grid-cards-sm" style={{ gap: 10, marginTop: 12, marginBottom: 14 }}>
                <div className="risk-tile" style={{ padding: 12 }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>MODEL CLASS</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--text-main)' }}>LogisticRegression</div>
                </div>
                <div className="risk-tile" style={{ padding: 12 }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>EXPECTED FEATURES</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--blue-600)' }}>{pkl.n_features_in}</div>
                </div>
                <div className="risk-tile" style={{ padding: 12 }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>SCIKIT-LEARN</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--teal-700)' }}>v{pkl.sklearn_version}</div>
                </div>
              </div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-body)' }}>{pkl.note}</p>
              {pkl.coef_stats && (
                <div style={{ marginTop: 10, fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  coef_ shape: [{pkl.coef_stats.shape.join(', ')}] • min: {pkl.coef_stats.min} • max: {pkl.coef_stats.max} • intercept: {pkl.coef_stats.intercept}
                </div>
              )}
            </>
          ) : (
            <p>Upload or place <code>covid_rumor_model.pkl</code> inside <code>backend/models/</code>.</p>
          )}
        </div>
      </section>

      {/* Screening History Table */}
      <section className="portal-section-surface" style={{ padding: '28px 32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
          <div>
            <span className="section-tag blue" style={{ marginBottom: 4 }}>Saved Logs</span>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--text-main)' }}>Recent Screening History</h3>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <Search size={15} color="#64748b" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                className="form-input"
                style={{ paddingLeft: 32, width: 220, paddingTop: 8, paddingBottom: 8 }}
                placeholder="Search claims..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-select"
              style={{ width: 150, paddingTop: 8, paddingBottom: 8 }}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All Verdicts</option>
              <option value="rumor">Rumors Only</option>
              <option value="nonrumor">Non-Rumors Only</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>Loading screening history...</p>
        ) : filteredItems.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '36px 16px', color: 'var(--text-muted)' }}>
            No matching analyses found.{' '}
            <Link to="/predict" style={{ color: 'var(--teal-600)', fontWeight: 700 }}>
              Run your first check!
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Claim</th>
                  <th>Model</th>
                  <th>Verdict</th>
                  <th>Rumor Prob.</th>
                  <th>Tier</th>
                  <th>Consensus</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={item.id}>
                    <td style={{ maxWidth: 380 }}>
                      <div style={{ fontWeight: 500, color: 'var(--text-main)' }}>
                        {item.text.length > 105 ? `${item.text.slice(0, 105)}...` : item.text}
                      </div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-light)' }}>{item.created_at}</div>
                    </td>
                    <td>{item.model_name}</td>
                    <td>
                      <span className={`badge ${item.prediction === 1 ? 'badge-rumor' : 'badge-nonrumor'}`}>
                        {item.verdict}
                      </span>
                    </td>
                    <td><strong>{(item.rumor_probability * 100).toFixed(1)}%</strong></td>
                    <td><span className="badge badge-slate">{item.tier_label}</span></td>
                    <td>{item.rumor_votes}/{item.total_models}</td>
                    <td>
                      <button
                        className="btn btn-danger-ghost btn-sm"
                        title="Delete record"
                        onClick={() => handleDelete(item.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
