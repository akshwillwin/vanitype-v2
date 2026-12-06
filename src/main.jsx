import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

class Boundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div style={{ padding: 32, fontFamily: 'monospace', color: '#2E2822' }}>
        <p style={{ color: '#B0601A' }}>Something went wrong.</p>
        <p>{String(this.state.err?.message || this.state.err)}</p>
        <button onClick={() => location.reload()} style={{ marginTop: 16, padding: '10px 16px', background: '#1A1511', color: '#ECE7DF', borderRadius: 0, border: 0 }}>Reload</button>
      </div>
    );
  }
}

createRoot(document.getElementById('root')).render(<Boundary><App /></Boundary>);

// Installable and usable offline when served over https (GitHub Pages, any
// static host). Skipped in development, in frames and when opened as a file.
try {
  if (import.meta.env.PROD && window.isSecureContext && window.self === window.top && 'serviceWorker' in navigator) {
    const link = (rel, href) => { const l = document.createElement('link'); l.rel = rel; l.href = href; document.head.appendChild(l); };
    link('manifest', './manifest.webmanifest');
    link('apple-touch-icon', './icon-192.png');
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }
} catch { /* storage or service workers blocked: the app still works online */ }
