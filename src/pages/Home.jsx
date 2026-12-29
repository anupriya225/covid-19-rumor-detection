import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ScanSearch,
  AlertTriangle,
  Brain,
  FileText,
  Layers,
  ShieldCheck,
  Zap,
  Sparkles,
  CheckCircle2,
  Link2,
  Hash,
  MessageSquareWarning,
  Share2,
  TrendingUp,
  SearchCheck,
  BookOpen,
  UserCheck,
  Globe,
  Clock,
  Eye,
  ArrowRight,
  Cpu,
} from 'lucide-react';

const SAMPLE_TWEETS = [
  {
    label: 'False Cure Rumor',
    text: 'BREAKING!! Drinking hot lemon water with garlic kills COVID-19 instantly! Hospitals are hiding this cheap cure!! #CovidCure #WakeUp',
  },
  {
    label: 'Fear / Conspiracy',
    text: 'URGENT: 5G towers are spreading coronavirus everywhere! Everyone is terrified and nobody talks about it!! Share before deleted!!',
  },
  {
    label: 'WHO Official Update',
    text: 'The World Health Organization confirmed that COVID-19 vaccines passed rigorous Phase 3 clinical trials for safety and efficacy. https://www.who.int',
  },
];

export default function Home() {
  const navigate = useNavigate();
  const [quickText, setQuickText] = useState(SAMPLE_TWEETS[0].text);

  const handleQuickAnalyze = (e) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    navigate(`/predict?text=${encodeURIComponent(quickText.trim())}`);
  };

  return (
    <div className="container fade-in">
      {/* 1. UNIFIED DARK PORTAL HERO (mirrors KidneyCare layout) */}
      <section className="portal-hero">
        <div className="portal-hero-grid">
          <div>
            <div className="hero-pill">
              <ShieldCheck size={14} />
              COVID-19 Misinformation &amp; Rumor Intelligence
            </div>
            <h1>
              Detect COVID-19 Rumors:{' '}
              <span className="gradient-text">Analyze, Verify &amp; Protect</span> Public Trust
            </h1>
            <p className="hero-subtitle">
              Health misinformation spreads rapidly during global crises. Rumor Detection unites
              psycho-linguistic cues, content-context signals, TF-IDF n-grams, and SMOTE-balanced
              XGBoost across 13 ML pipelines to screen Twitter claims in real time.
            </p>
            <div className="hero-cta-row">
              <Link to="/predict" className="btn btn-teal">
                <ScanSearch size={18} />
                Analyze a Tweet Online
              </Link>
              <a href="#red-flags" className="btn btn-outline-white">
                <AlertTriangle size={18} />
                View Rumor Red Flags
              </a>
            </div>
            <div className="hero-stats">
              <div>
                <div className="hero-stat-value">84.66%</div>
                <div className="hero-stat-label">Proposed XGBoost Accuracy</div>
              </div>
              <div>
                <div className="hero-stat-value teal">13</div>
                <div className="hero-stat-label">Integrated ML Classifiers</div>
              </div>
              <div>
                <div className="hero-stat-value">Instant</div>
                <div className="hero-stat-label">Feature &amp; Consensus Report</div>
              </div>
            </div>
          </div>

          <aside className="portal-hero-panel">
            <div className="panel-header">
              <div className="panel-header-title">
                <Cpu size={17} color="#2dd4bf" />
                How Feature Fusion Works
              </div>
              <span className="panel-header-meta">Leakage-Free Pipeline</span>
            </div>
            <div className="portal-panel-list">
              <div className="portal-panel-item">
                <div className="panel-item-icon" style={{ background: 'rgba(20,184,166,0.2)', color: '#2dd4bf' }}>
                  <FileText size={16} />
                </div>
                <span>Preprocess tweets by removing URLs, @mentions, and noisy symbols</span>
              </div>
              <div className="portal-panel-item">
                <div className="panel-item-icon" style={{ background: 'rgba(59,130,246,0.2)', color: '#60a5fa' }}>
                  <Brain size={16} />
                </div>
                <span>Extract 8 psycho-linguistic signals: fear, hedges, trust &amp; sentiment</span>
              </div>
              <div className="portal-panel-item">
                <div className="panel-item-icon" style={{ background: 'rgba(245,158,11,0.2)', color: '#fbbf24' }}>
                  <Layers size={16} />
                </div>
                <span>Fuse 5,000 TF-IDF (1–3 n-grams) vectors with psychological cues</span>
              </div>
              <div className="portal-panel-item">
                <div className="panel-item-icon" style={{ background: 'rgba(16,185,129,0.2)', color: '#34d399' }}>
                  <Zap size={16} />
                </div>
                <span>Balance via SMOTE &amp; classify across XGBoost, RF, LR, DT &amp; NB</span>
              </div>
            </div>
            <Link to="/predict" className="btn btn-teal btn-full">
              <Sparkles size={17} />
              Launch Rumor Detector
            </Link>
          </aside>
        </div>
      </section>

      {/* 2. QUICK LIVE ANALYZER STRIP */}
      <section className="portal-section-surface" style={{ padding: '28px 34px' }}>
        <form onSubmit={handleQuickAnalyze}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
            <div>
              <span className="section-tag blue" style={{ marginBottom: 6 }}>Quick Screening</span>
              <h3 style={{ fontSize: '1.18rem', color: 'var(--text-main)' }}>
                Test a COVID-19 Claim Instantly
              </h3>
            </div>
            <div className="sample-chips" style={{ margin: 0 }}>
              {SAMPLE_TWEETS.map((s) => (
                <button
                  type="button"
                  key={s.label}
                  className="chip-btn"
                  onClick={() => setQuickText(s.text)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="form-input"
              style={{ flex: 1, minWidth: 260 }}
              placeholder="Paste any COVID-19 tweet or headline to inspect..."
              value={quickText}
              onChange={(e) => setQuickText(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              Run Full Analysis <ArrowRight size={16} />
            </button>
          </div>
        </form>
      </section>

      {/* 3. RESEARCH OVERVIEW + 5-TIER VERDICT SCALE (mirrors CKD Medical Overview + 5 Stages) */}
      <section className="portal-section-surface">
        <div className="section-header">
          <span className="section-tag">Research Overview</span>
          <h2>What is Feature-Driven Rumor Detection?</h2>
          <p>
            Combining interpretable psychological language analysis with statistical n-gram modeling
            for scalable health misinformation screening.
          </p>
        </div>

        <div className="two-col-grid">
          <div>
            <p style={{ marginBottom: 14, color: 'var(--text-body)' }}>
              During the COVID-19 infodemic, social media platforms like Twitter enabled both rapid
              public health updates and dangerous false claims about cures, vaccines, and transmission.
              Traditional detectors rely heavily on platform metadata or expensive deep neural networks
              that lack clear explanations.
            </p>
            <p style={{ color: 'var(--text-body)' }}>
              Our research demonstrates that lightweight, reproducible classifiers powered by
              <strong> psycho-linguistic</strong>, <strong>content-context</strong>, and
              <strong> TF-IDF feature fusion</strong> achieve strong <strong>84.66% accuracy</strong>
              and <strong>85% macro F1-score</strong> without requiring private user metadata.
            </p>
            <div className="callout-info">
              <strong>Why Leakage-Free Fusion Matters:</strong> In our proposed XGBoost pipeline,
              the 80:20 train-test split is executed <em>before</em> fitting the TF-IDF vectorizer and
              applying SMOTE oversampling solely to the training split — ensuring fair, real-world
              generalization on unseen tweets.
            </div>
          </div>

          <div className="card card-accent-teal">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={18} color="#0d9488" />
              The 5-Tier Rumor Risk Scale
            </h3>
            <p style={{ fontSize: '0.84rem', marginBottom: 6 }}>
              Every prediction maps the model&apos;s rumor probability onto an interpretable screening tier:
            </p>
            <div className="stage-list">
              <div className="stage-item stage-1">
                <div><strong>Tier 1: Likely Verified / Non-Rumor</strong><span style={{ fontSize: '0.79rem' }}>Objective phrasing &amp; credible cues</span></div>
                <span className="stage-badge">0% – 19%</span>
              </div>
              <div className="stage-item stage-2">
                <div><strong>Tier 2: Low Rumor Indicators</strong><span style={{ fontSize: '0.79rem' }}>Neutral tone, minimal speculation</span></div>
                <span className="stage-badge">20% – 39%</span>
              </div>
              <div className="stage-item stage-3">
                <div><strong>Tier 3: Speculative / Verify Further</strong><span style={{ fontSize: '0.79rem' }}>Mixed signals — check WHO / CDC</span></div>
                <span className="stage-badge">40% – 59%</span>
              </div>
              <div className="stage-item stage-4">
                <div><strong>Tier 4: Likely Rumor / Misleading</strong><span style={{ fontSize: '0.79rem' }}>Sensational, fearful, or hedged cues</span></div>
                <span className="stage-badge">60% – 79%</span>
              </div>
              <div className="stage-item stage-5">
                <div><strong>Tier 5: High-Risk Misinformation</strong><span style={{ fontSize: '0.79rem' }}>Strong rumor signature across models</span></div>
                <span className="stage-badge">80% – 100%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 6 RUMOR RED FLAGS (mirrors Warning Signs on open backdrop) */}
      <section id="red-flags" className="section-pad">
        <div className="section-header">
          <span className="section-tag">Warning Signs</span>
          <h2>Common Red Flags in COVID-19 Rumors</h2>
          <p>
            Linguistic patterns extracted directly by our psycho-linguistic and content-context
            feature modules from the Colab pipeline.
          </p>
        </div>
        <div className="grid-cards-sm">
          {[
            { icon: AlertTriangle, cls: 'icon-red', title: 'Fear & Panic Framing', desc: 'Heavy use of anxiety triggers like "terrified", "panic", "scared", or urgent warnings designed to drive emotional resharing.' },
            { icon: MessageSquareWarning, cls: 'icon-amber', title: 'Speculative Hedging', desc: 'Uncertain qualifiers such as "maybe", "might", "possibly", or "seems" that mask unverified speculation as breaking news.' },
            { icon: Zap, cls: 'icon-sky', title: 'Sensational Punctuation', desc: 'Clusters of exclamation marks (!!), rhetorical question marks (?!), and ALL-CAPS alerts rarely seen in clinical bulletins.' },
            { icon: Sparkles, cls: 'icon-purple', title: 'Extreme Superlatives', desc: 'Overstated promises like "best secret cure", "worst coverup", or "100% immunity overnight" without peer-reviewed proof.' },
            { icon: Link2, cls: 'icon-teal', title: 'Missing Authoritative Links', desc: 'Claims urging readers to "forward before deleted" while omitting references to WHO, CDC, or verified medical journals.' },
            { icon: Brain, cls: 'icon-green', title: 'Negative Polarity Spikes', desc: 'Sharp negative TextBlob sentiment polarity coupled with sweeping negations ("nobody", "never", "nothing is real").' },
          ].map(({ icon: Icon, cls, title, desc }) => (
            <div key={title} className="card card-hover">
              <div className={`icon-badge ${cls}`}>
                <Icon size={22} />
              </div>
              <h3>{title}</h3>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. 6 DRIVERS & RISK FACTORS (mirrors Causes & Risks surface) */}
      <section className="portal-section-surface">
        <div className="section-header">
          <span className="section-tag blue">Infodemic Drivers</span>
          <h2>Primary Drivers of Misinformation Spread</h2>
          <p>Why health rumors propagate faster than verified scientific guidance on social networks.</p>
        </div>
        <div className="grid-cards-sm">
          {[
            { icon: Share2, title: 'Rapid Resharing Loops', desc: 'Emotional tweets trigger impulsive forwarding across family chats and feeds before users pause to verify.' },
            { icon: Hash, title: 'Hashtag Hijacking', desc: 'Misleading claims co-opt trending public health hashtags to reach vulnerable audiences searching for guidance.' },
            { icon: TrendingUp, title: 'Engagement Amplification', desc: 'Outrage and alarmist phrasing earn higher clicks, inadvertently accelerating speculative content.' },
            { icon: Clock, title: 'Information Vacuums', desc: 'During fast-moving variants or policy updates, rumors fill gaps while peer-reviewed studies are still underway.' },
            { icon: Globe, title: 'Cross-Platform Spillover', desc: 'Fabricated screenshots circulate across messaging apps, Twitter, and forums stripped of original source context.' },
            { icon: Eye, title: 'Confirmation Bias', desc: 'Readers naturally trust simple remedies or familiar narratives that align with preexisting anxieties.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="risk-tile">
              <div className="risk-tile-head">
                <Icon size={18} color="#0d9488" />
                {title}
              </div>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. 4 DETECTION PILLARS (mirrors Clinical Testing accent cards) */}
      <section className="section-pad">
        <div className="section-header">
          <span className="section-tag">Detection Pipeline</span>
          <h2>How Our ML Framework Identifies Rumors</h2>
          <p>Four complementary analytical layers benchmarked in our published research study.</p>
        </div>
        <div className="grid-cards-4">
          <div className="card card-accent-blue card-hover">
            <h3>TF-IDF N-Gram Vectors</h3>
            <p>Captures unigrams, bigrams, and trigrams (up to 5,000 terms) with English stop-word removal to surface deceptive phrasing.</p>
          </div>
          <div className="card card-accent-teal card-hover">
            <h3>Psycho-Linguistic Set (A)</h3>
            <p>8 cognitive &amp; emotional indicators: hedges, negations, pronouns, adverbs, superlatives, fear words, trust words &amp; sentiment.</p>
          </div>
          <div className="card card-accent-amber card-hover">
            <h3>Content &amp; Context Set (B)</h3>
            <p>6 structural tweet metrics: word count, question marks, exclamation marks, hashtags, @mentions, and external URL counts.</p>
          </div>
          <div className="card card-accent-red card-hover">
            <h3>SMOTE + XGBoost Fusion</h3>
            <p>Balances minority classes inside training folds and trains gradient-boosted trees reaching 84.66% accuracy &amp; 85% F1.</p>
          </div>
        </div>
        <div style={{ textAlign: 'center', marginTop: 26 }}>
          <Link to="/predict" className="btn btn-primary">
            <ScanSearch size={17} />
            Analyze a Tweet with All 13 Models
          </Link>
        </div>
      </section>

      {/* 7. 6 VERIFICATION HABITS (mirrors Prevention & Habits) */}
      <section className="portal-section-surface">
        <div className="section-header">
          <span className="section-tag blue">Digital Hygiene</span>
          <h2>How to Protect Against Health Misinformation</h2>
          <p>Practical steps before amplifying breaking COVID-19 or public health claims online.</p>
        </div>
        <div className="grid-cards-sm">
          {[
            { icon: SearchCheck, title: 'Check Primary Sources', desc: 'Confirm claims on official WHO, CDC, or national Ministry of Health bulletins.' },
            { icon: BookOpen, title: 'Look for Peer Review', desc: 'Favor randomized clinical trials and published journals over forwarded anecdotes.' },
            { icon: UserCheck, title: 'Verify Speaker Credentials', desc: 'Confirm medical advice comes from qualified, named public health specialists.' },
            { icon: Clock, title: 'Inspect Publication Date', desc: 'Ensure old pandemic clips or guidelines are not recycled out of context.' },
            { icon: Brain, title: 'Pause on High Emotion', desc: 'Be skeptical of posts demanding immediate sharing or inducing intense fear.' },
            { icon: ShieldCheck, title: 'Screen Before Sharing', desc: 'Use automated ML consensus tools alongside human critical evaluation.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="habit-card">
              <div className="habit-icon">
                <Icon size={20} />
              </div>
              <div>
                <h4>{title}</h4>
                <p>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8. DARK BOTTOM CTA FRAME (mirrors Clinical Guidance Frame) */}
      <section className="portal-cta-frame">
        <div>
          <span className="hero-pill" style={{ marginBottom: 4 }}>Fact-Check Guidance</span>
          <h2>When Should You Verify Before Sharing?</h2>
          <p>
            Run any suspicious headline, forwarded message, or viral tweet through our
            13-model Rumor Detection consensus engine to inspect its psychological triggers and confidence score.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <Link to="/predict" className="btn btn-teal">
              Start Rumor Analysis Now
            </Link>
            <Link to="/about" className="btn btn-outline-white">
              Read Research Summary
            </Link>
          </div>
        </div>
        <div className="doctor-panel">
          <ul className="doctor-checklist">
            {[
              'Promises an instant, secret, or miracle cure ignored by hospitals.',
              'Uses urgent pressure like "Share immediately before this gets deleted!"',
              'Contains extreme fear words, conspiracy framing, or unverified screenshots.',
              'Claims vaccines, masks, or tests cause bizarre unverified physical effects.',
              'Cites "a doctor friend" or anonymous leaks with zero linkable evidence.',
            ].map((item) => (
              <li key={item}>
                <AlertTriangle size={17} color="#f87171" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
