import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, ScanSearch, BarChart3, Lock, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, addToast } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('demo@veroscope.ai');
  const [password, setPassword] = useState('veroscope123');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      addToast(err.message || 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container auth-wrapper fade-in">
      <div className="auth-portal-card">
        <div className="auth-brand-panel">
          <div className="hero-pill" style={{ width: 'fit-content' }}>
            <ShieldCheck size={14} /> Researcher &amp; Reviewer Portal
          </div>
          <h2>Welcome Back to Rumor Detection</h2>
          <p>
            Sign in to sync your COVID-19 rumor verification history, compare 13 live models,
            and export printable screening reports.
          </p>
          <div className="portal-panel-list" style={{ marginBottom: 0 }}>
            <div className="portal-panel-item">
              <ScanSearch size={16} color="#2dd4bf" />
              <span>Run TF-IDF + Psycho-Linguistic XGBoost analysis</span>
            </div>
            <div className="portal-panel-item">
              <BarChart3 size={16} color="#60a5fa" />
              <span>Track verdict distributions &amp; screening history</span>
            </div>
            <div className="portal-panel-item">
              <Lock size={16} color="#34d399" />
              <span>Private PBKDF2-hashed local SQLite authentication</span>
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <h3>Sign In</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: 22 }}>
            Demo account prefilled: <code>demo@veroscope.ai</code> / <code>veroscope123</code>
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                className="form-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="password-wrap">
                <input
                  className="form-input"
                  type={showPwd ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPwd((s) => !s)}
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
              {loading && <Loader2 size={16} className="spin" />}
              Login
            </button>
          </form>

          <p style={{ marginTop: 20, fontSize: '0.87rem', color: 'var(--text-muted)', textAlign: 'center' }}>
            Don&apos;t have an account?{' '}
            <Link to="/register" style={{ color: 'var(--teal-700)', fontWeight: 700 }}>
              Sign Up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
