import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  style,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'outline' | 'ok' | 'urgent' | 'warn' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}) {
  const sz = size === 'sm' ? 'h-8 px-3 text-xs rounded-lg' : size === 'lg' ? 'h-11 px-5 text-sm rounded-xl' : 'h-9 px-3.5 text-xs rounded-xl';
  const st: Record<string, React.CSSProperties> = {
    primary: { background: 'var(--brand)', color: 'var(--brand-fg)' },
    outline: { background: 'var(--bg-surface)', color: 'var(--brand)', border: '1px solid var(--border-default)' },
    ok: { background: 'var(--ok)', color: '#fff' },
    urgent: { background: 'var(--urgent)', color: '#fff' },
    warn: { background: 'var(--warn)', color: '#fff' },
    ghost: { background: 'transparent', color: 'var(--text-secondary)' },
  };
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 font-bold whitespace-nowrap cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed ${sz} ${className}`}
      style={{ ...st[variant], ...style }}
      {...props}
    />
  );
}

export function Badge({ tone = 'neutral', children, className = '' }: { tone?: 'brand' | 'ok' | 'urgent' | 'warn' | 'neutral'; children: ReactNode; className?: string }) {
  const map: Record<string, React.CSSProperties> = {
    brand: { background: 'var(--brand-soft)', color: 'var(--brand)', border: '1px solid color-mix(in srgb, var(--brand) 24%, transparent)' },
    ok: { background: 'var(--ok-bg)', color: 'var(--ok)', border: '1px solid var(--ok-border)' },
    urgent: { background: 'var(--urgent-bg)', color: 'var(--urgent)', border: '1px solid var(--urgent-border)' },
    warn: { background: 'var(--warn-bg)', color: 'var(--warn)', border: '1px solid var(--warn-border)' },
    neutral: { background: 'var(--bg-subtle)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)' },
  };
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${className}`} style={map[tone]}>{children}</span>;
}

export function Card({ children, className = '', hover = false, style, onClick }: { children: ReactNode; className?: string; hover?: boolean; style?: React.CSSProperties; onClick?: () => void }) {
  return <div onClick={onClick} className={`${hover ? 'ml-card-hover' : 'ml-card'} rounded-2xl ${className}`} style={style}>{children}</div>;
}

export function Modal({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children }: { open: boolean; onClose: () => void; title: string; subtitle?: string; maxWidth?: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]" role="dialog" aria-modal="true" onClick={onClose}>
      <div className={`ml-card print-card rounded-2xl w-full ${maxWidth} max-h-[90vh] overflow-y-auto`} onClick={(e) => e.stopPropagation()}>
        <div className="no-print flex items-start justify-between gap-2 px-5 py-4 border-b" style={{ borderColor: 'var(--border-default)' }}>
          <div><h2 className="text-base font-extrabold">{title}</h2>{subtitle && <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p>}</div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer" style={{ borderColor: 'var(--border-default)' }} aria-label="Close"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, subtitle, children }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45" role="dialog" aria-modal="true" onClick={onClose}>
      <aside className="w-full max-w-md h-full flex flex-col border-l shadow-2xl" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-2 px-5 py-4 border-b" style={{ borderColor: 'var(--border-default)' }}>
          <div><h2 className="text-base font-extrabold">{title}</h2>{subtitle && <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p>}</div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer" style={{ borderColor: 'var(--border-default)' }} aria-label="Close"><X className="w-4 h-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </aside>
    </div>
  );
}
