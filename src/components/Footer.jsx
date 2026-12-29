import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Activity, CheckCircle2 } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div className="brand-icon" style={{ width: 34, height: 34, borderRadius: 9 }}>
                <ShieldCheck size={18} />
              </div>
              <h4 style={{ margin: 0, fontSize: '1.05rem' }}>Rumor Detection Portal</h4>
            </div>
            <p style={{ fontSize: '0.85rem', lineHeight: 1.65, maxWidth: 360 }}>
              An academic machine-learning verification platform implementing feature-driven
              COVID-19 rumor detection using psycho-linguistic, content, context, and TF-IDF
              n-gram fusion with SMOTE and XGBoost.
            </p>
            <p style={{ fontSize: '0.77rem', color: 'rgba(148,163,184,0.75)', marginTop: 10 }}>
              Research support tool — always verify critical health advice with WHO, CDC, or licensed clinicians.
            </p>
          </div>

          <div>
            <h4>Navigation</h4>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/dashboard">Analytics Dashboard</Link></li>
              <li><Link to="/predict">Rumor Detector</Link></li>
              <li><Link to="/about">Research &amp; Models</Link></li>
              <li><Link to="/contact">Contact &amp; Tips</Link></li>
            </ul>
          </div>

          <div>
            <h4>Model Resources</h4>
            <ul className="footer-links">
              <li><Link to="/#red-flags">Rumor Red Flags</Link></li>
              <li><Link to="/predict">Live 13-Model Analysis</Link></li>
              <li><Link to="/about">Paper Benchmarks</Link></li>
              <li><Link to="/dashboard">Screening History</Link></li>
            </ul>
          </div>

          <div>
            <h4>Researcher Portal</h4>
            <p style={{ fontSize: '0.84rem', marginBottom: 14 }}>
              Sign in to save verification logs, export batch rumor analyses, and inspect your
              personal screening history across sessions.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <Link to="/login" className="btn btn-outline-white btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn btn-teal btn-sm">
                Sign Up
              </Link>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 Rumor Detection — COVID-19 Verification Portal. All rights reserved.</span>
          <div style={{ display: 'flex', gap: 18 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Activity size={13} color="#2dd4bf" /> 13 ML Pipelines
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <CheckCircle2 size={13} color="#60a5fa" /> 84.66% XGBoost Accuracy
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
