import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, Layers, FileSpreadsheet, Sparkles, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register, addToast } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      addToast('Passwords do not match.', 'error');
      return;
    }
    setLoading(true);
    try {
      await register(name, email, password);
      navigate('/dashboard');
    } catch (err) {
      addToast(err.message || 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container auth-wrapper fade-in">
      <div className="auth-portal-card">
        <div className="auth-brand-panel">
          <div className="hero-pill" style={{ width: 'fit-content' }}>
            <ShieldCheck size={14} /> New Portal Account
          </div>
          <h2>Create Your Rumor Detection Account</h2>
          <p>
            Join the research portal to maintain personal screening logs, upload CSV batches,
            and evaluate all 13 integrated machine-learning models.
          </p>
          <div className="portal-panel-list" style={{ marginBottom: 0 }}>
            <div className="portal-panel-item">
              <Layers size={16} color="#2dd4bf" />
              <span>Access Set A, B, C &amp; Proposed XGBoost models</span>
            </div>
            <div className="portal-panel-item">
              <FileSpreadsheet size={16} color="#60a5fa" />
              <span>Batch CSV rumor screening &amp; CSV report exports</span>
            </div>
            <div className="portal-panel-item">
              <Sparkles size={16} color="#34d399" />
              <span>Interactive psycho-linguistic token highlighting</span>
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <h3>Sign Up</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: 20 }}>
            Create a local researcher account in seconds.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                className="form-input"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pemma Anu Priya"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                className="form-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@institution.edu"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="password-wrap">
                <input
                  className="form-input"
                  type={showPwd ? 'text' : 'password'}
                  minLength={6}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPwd((s) => !s)}
                >
                  {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input
                className="form-input"
                type={showPwd ? 'text' : 'password'}
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter password"
              />
            </div>

            <button type="submit" className="btn btn-teal btn-full" disabled={loading}>
              {loading && <Loader2 size={16} className="spin" />}
              Sign Up
            </button>
          </form>

          <p style={{ marginTop: 20, fontSize: '0.87rem', color: 'var(--text-muted)', textAlign: 'center' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--blue-600)', fontWeight: 700 }}>
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
