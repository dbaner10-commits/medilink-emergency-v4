import { Component, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { err: string }> {
  state = { err: '' };
  static getDerivedStateFromError(e: Error) { return { err: e.message || 'Render error' }; }
  reset = () => {
    try { localStorage.clear(); } catch { /* noop */ }
    window.location.href = import.meta.env.BASE_URL || '/';
  };
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--bg-canvas)' }}>
        <div className="ml-card rounded-2xl p-6 max-w-sm w-full text-center space-y-3">
          <AlertTriangle className="w-8 h-8 mx-auto" style={{ color: 'var(--urgent)' }} />
          <h1 className="text-lg font-extrabold">Something went wrong</h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{this.state.err}</p>
          <button onClick={this.reset} className="h-10 px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer" style={{ background: 'var(--brand)', color: 'var(--brand-fg)' }}>
            <RotateCcw className="w-3.5 h-3.5" /> Reset &amp; Reload
          </button>
        </div>
      </div>
    );
  }
}
