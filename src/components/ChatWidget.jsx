import React, { useRef, useState } from 'react';
import { Bot, X, Send, RotateCcw, Sparkles } from 'lucide-react';
import { api } from '../api';

const INITIAL_MSG = {
  role: 'bot',
  text:
    "Hi! I'm Rumor Detection AI. Ask me about the Proposed XGBoost model (84.66%), psycho-linguistic features, your uploaded .pkl file, or paste:\nverify: <tweet text>\nto run a quick live rumor check!",
};

const QUICK_CHIPS = [
  'How does XGBoost work?',
  'Explain psycho-linguistic features',
  'Tell me about my uploaded .pkl',
  'Compare all paper models',
];

function renderFormatted(text) {
  // Simple lightweight markdown bold & code formatter
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) {
      return <strong key={i}>{p.slice(2, -2)}</strong>;
    }
    if (p.startsWith('`') && p.endsWith('`')) {
      return (
        <code
          key={i}
          style={{
            background: '#e2e8f0',
            padding: '1px 5px',
            borderRadius: 4,
            fontSize: '0.8em',
            fontFamily: 'var(--font-mono)',
          }}
        >
          {p.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{p}</span>;
  });
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MSG]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef(null);

  const sendMessage = async (textOverride) => {
    const content = (textOverride ?? input).trim();
    if (!content || busy) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: content }]);
    setBusy(true);
    try {
      const res = await api.assistant(content);
      setMessages((prev) => [...prev, { role: 'bot', text: res.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: 'Could not reach the FastAPI backend. Make sure the server is running on port 8000.',
        },
      ]);
    } finally {
      setBusy(false);
      setTimeout(() => {
        if (bodyRef.current) {
          bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
        }
      }, 60);
    }
  };

  return (
    <div className="chatbot-widget no-print">
      {!open ? (
        <button className="chatbot-launcher" onClick={() => setOpen(true)}>
          <Sparkles size={17} />
          <span>Rumor AI</span>
        </button>
      ) : (
        <div className="chatbot-window">
          <div className="chatbot-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.14)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Bot size={19} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Rumor Detection AI Assistant</div>
                <div style={{ fontSize: '0.72rem', color: 'rgba(226,232,240,0.85)' }}>
                  <span className="chatbot-status-dot" />
                  ML Research &amp; Fact-Check Guide
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                title="Reset chat"
                onClick={() => setMessages([INITIAL_MSG])}
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  border: 'none',
                  color: '#fff',
                  borderRadius: 8,
                  padding: 6,
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <RotateCcw size={15} />
              </button>
              <button
                title="Close"
                onClick={() => setOpen(false)}
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  border: 'none',
                  color: '#fff',
                  borderRadius: 8,
                  padding: 6,
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="chatbot-body" ref={bodyRef}>
            {messages.map((m, idx) => (
              <div key={idx} className={`chat-msg ${m.role}`}>
                {renderFormatted(m.text)}
              </div>
            ))}
            {busy && (
              <div className="chat-msg bot" style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>
                Analyzing with Rumor Detection backend...
              </div>
            )}
          </div>

          <div className="chat-chips">
            {QUICK_CHIPS.map((c) => (
              <button key={c} className="chat-chip" onClick={() => sendMessage(c)}>
                {c}
              </button>
            ))}
          </div>

          <form
            className="chatbot-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              className="form-input"
              style={{ padding: '9px 12px', fontSize: '0.84rem' }}
              placeholder="Ask a question or type verify: ..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              <Send size={15} />
            </button>
          </form>
          <div className="chatbot-footer-note">
            Research guidance only — verify health claims with WHO or CDC.
          </div>
        </div>
      )}
    </div>
  );
}
