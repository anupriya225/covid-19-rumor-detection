import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Send, ShieldCheck, Info, CheckCircle2, Clock, Lock } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Contact() {
  const { addToast } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    organization: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.contact(form);
      addToast(res.message || 'Message received!');
      setSubmitted(true);
      setForm({ name: '', email: '', organization: '', subject: '', message: '' });
    } catch (err) {
      addToast(err.message || 'Submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container fade-in">
      <section className="portal-hero">
        <div className="portal-hero-grid">
          <div>
            <div className="hero-pill">
              <Mail size={14} />
              Contact &amp; Rumor Tip Submission
            </div>
            <h1>
              Get in Touch With <span className="gradient-text">Rumor Detection Team</span>
            </h1>
            <p className="hero-subtitle">
              Submit suspicious COVID-19 claims for research evaluation, request dataset collaboration,
              or share feedback on our feature-driven ML detection models.
            </p>
            <div className="hero-cta-row">
              <Link to="/predict" className="btn btn-teal">Open Rumor Detector</Link>
              <Link to="/about" className="btn btn-outline-white">About the Research</Link>
            </div>
          </div>

          <aside className="portal-hero-panel">
            <div className="panel-header">
              <div className="panel-header-title">
                <ShieldCheck size={17} color="#2dd4bf" />
                Portal Support Details
              </div>
              <span className="panel-header-meta">Academic Research</span>
            </div>
            <div className="portal-panel-list" style={{ marginBottom: 0 }}>
              <div className="portal-panel-item">
                <Mail size={16} color="#2dd4bf" />
                <span>pemmaanupriya225@gmail.com</span>
              </div>
              <div className="portal-panel-item">
                <Clock size={16} color="#60a5fa" />
                <span>24/7 Online Rumor Screening Portal Access</span>
              </div>
              <div className="portal-panel-item">
                <Lock size={16} color="#34d399" />
                <span>Submissions stored locally in project SQLite DB</span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <div className="contact-grid">
        <div className="card card-accent-blue">
          <h3 style={{ fontSize: '1.25rem', marginBottom: 6 }}>Send a Message or Rumor Tip</h3>
          <p style={{ marginBottom: 18 }}>
            Have a viral claim or feedback on our Colab-integrated models? Reach out below.
          </p>

          {submitted && (
            <div className="callout-teal" style={{ marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle2 size={18} color="#0d9488" />
              <span>Thank you! Your message has been saved successfully.</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Your Name *</label>
                <input
                  className="form-input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter your full name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input
                  className="form-input"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@institution.edu"
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Organization / University</label>
                <input
                  className="form-input"
                  value={form.organization}
                  onChange={(e) => setForm({ ...form, organization: e.target.value })}
                  placeholder="Optional"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Subject *</label>
                <input
                  className="form-input"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Model question, rumor tip, feedback..."
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Message *</label>
              <textarea
                className="form-textarea"
                required
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Paste the claim or share your detailed question..."
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              <Send size={16} />
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card card-accent-teal">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Info size={18} color="#0d9488" /> Quick Fact-Check Guidance
            </h3>
            <p>
              Want instant help understanding a rumor score or model feature? Click the floating{' '}
              <strong>Rumor AI</strong> widget at the bottom-right corner of any page!
            </p>
            <div className="callout-info">
              <strong>Try in Rumor AI:</strong> Type <code>verify: &lt;tweet text&gt;</code> for an
              immediate XGBoost prediction inside the chat window.
            </div>
          </div>

          <div className="card card-accent-blue">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Lock size={18} color="#2563eb" /> Privacy &amp; Academic Attribution
            </h3>
            <p>
              Rumor Detection runs 100% locally against your FastAPI backend and SQLite database. No submitted
              tweets or contact messages are forwarded to external third-party advertising services.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
