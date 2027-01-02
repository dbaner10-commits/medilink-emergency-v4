import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Pill, X } from 'lucide-react';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  style,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'outline' | 'ok' | 'urgent' | 'warn' | 'orange' | 'violet' | 'blue' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}) {
  const sz =
    size === 'sm'
      ? 'h-8 px-3 text-xs rounded-xl'
      : size === 'lg'
        ? 'h-11 px-5 text-sm rounded-xl'
        : 'h-9 px-3.5 text-xs rounded-xl';
  const isGrad = variant === 'primary';
  const st: Record<string, React.CSSProperties> = {
    outline: { background: 'var(--bg-surface)', color: 'var(--text-primary)', border: '1px solid var(--border-strong)' },
    ok: { background: 'var(--ok)', color: '#fff' },
    urgent: { background: 'var(--urgent)', color: '#fff' },
    warn: { background: 'var(--warn)', color: '#fff' },
    orange: { background: 'var(--orange)', color: '#fff' },
    violet: { background: 'var(--violet)', color: '#fff' },
    blue: { background: 'var(--blue)', color: '#fff' },
    ghost: { background: 'transparent', color: 'var(--text-secondary)' },
  };
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 font-semibold whitespace-nowrap cursor-pointer transition-all hover:opacity-92 disabled:opacity-45 disabled:cursor-not-allowed ${isGrad ? 'ml-cta-gradient shadow-sm' : ''} ${sz} ${className}`}
      style={isGrad ? style : { ...st[variant], ...style }}
      {...props}
    />
  );
}

export type BadgeTone = 'brand' | 'violet' | 'blue' | 'ok' | 'urgent' | 'warn' | 'orange' | 'neutral';

export function Badge({
  tone = 'neutral',
  children,
  className = '',
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  const map: Record<BadgeTone, React.CSSProperties> = {
    brand: { background: 'var(--brand-soft)', color: 'var(--brand)', border: '1px solid color-mix(in srgb, var(--brand) 22%, transparent)' },
    violet: { background: 'var(--violet-bg)', color: 'var(--violet)', border: '1px solid var(--violet-border)' },
    blue: { background: 'var(--blue-bg)', color: 'var(--blue)', border: '1px solid var(--blue-border)' },
    ok: { background: 'var(--ok-bg)', color: 'var(--ok)', border: '1px solid var(--ok-border)' },
    urgent: { background: 'var(--urgent-bg)', color: 'var(--urgent)', border: '1px solid var(--urgent-border)' },
    warn: { background: 'var(--warn-bg)', color: 'var(--warn)', border: '1px solid var(--warn-border)' },
    orange: { background: 'var(--orange-bg)', color: 'var(--orange)', border: '1px solid var(--orange-border)' },
    neutral: { background: 'var(--bg-subtle)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)' },
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${className}`} style={map[tone]}>
      {children}
    </span>
  );
}

export function Card({
  children,
  className = '',
  hover = false,
  style,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  style?: React.CSSProperties;
  onClick?: () => void;
}) {
  return (
    <div onClick={onClick} className={`${hover ? 'ml-card-hover' : 'ml-card'} rounded-2xl ${className}`} style={style}>
      {children}
    </div>
  );
}

export function SmartImage({
  src,
  alt,
  aspect = 'aspect-[16/10]',
  className = '',
  imgClassName = '',
}: {
  src: string;
  alt: string;
  aspect?: string;
  className?: string;
  imgClassName?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden ${aspect} ${className}`} style={{ background: 'var(--bg-subtle)' }}>
      {!loaded && !failed && <div className="absolute inset-0 ml-skeleton" aria-hidden="true" />}
      {failed ? (
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, var(--brand-soft), var(--blue-bg))', color: 'var(--brand)' }}
        >
          <Pill className="w-8 h-8 opacity-60" />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-all duration-300 ${loaded ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
        />
      )}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[3px]" role="dialog" aria-modal="true" onClick={onClose}>
      <div className={`ml-card ml-animate-in print-card rounded-2xl w-full ${maxWidth} max-h-[90vh] overflow-y-auto`} onClick={(e) => e.stopPropagation()}>
        <div className="no-print flex items-start justify-between gap-2 px-6 py-4 border-b" style={{ borderColor: 'var(--border-default)' }}>
          <div>
            <h2 className="text-base font-extrabold">{title}</h2>
            {subtitle && <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]" style={{ borderColor: 'var(--border-default)' }} aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  widthClass = 'max-w-md',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  widthClass?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[2px]" role="dialog" aria-modal="true" onClick={onClose}>
      <aside className={`w-full ${widthClass} h-full flex flex-col border-l shadow-2xl ml-slide-in`} style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-2 px-6 py-4 border-b" style={{ borderColor: 'var(--border-default)' }}>
          <div>
            <h2 className="text-base font-extrabold">{title}</h2>
            {subtitle && <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]" style={{ borderColor: 'var(--border-default)' }} aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </aside>
    </div>
  );
}
