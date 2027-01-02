import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  Bike,
  Building2,
  CheckCheck,
  ChevronDown,
  FileCheck2,
  Handshake,
  LogOut,
  Moon,
  PackagePlus,
  PhoneCall,
  Plus,
  RotateCcw,
  ShieldCheck,
  Siren,
  Store,
  Sun,
  Truck,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { useThemeStore } from '../../store/useThemeStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { formatTimeAgo } from '../../utils/format';
import type { AppNotification, UserRole } from '../../types/models';

export const ROLE_META: Record<UserRole, { label: string; route: string; Icon: typeof User; tone: string }> = {
  PATIENT: { label: 'Patient', route: '/', Icon: User, tone: 'var(--brand)' },
  HOSPITAL: { label: 'Hospital ER', route: '/hospital', Icon: Building2, tone: 'var(--blue)' },
  PHARMACY: { label: 'Pharmacy', route: '/pharmacy', Icon: Store, tone: 'var(--ok)' },
  RIDER: { label: 'Rider', route: '/rider', Icon: Bike, tone: 'var(--orange)' },
  ADMIN: { label: 'Admin', route: '/admin', Icon: ShieldCheck, tone: 'var(--violet)' },
};

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 shrink-0">
      <span
        className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm ml-cta-gradient"
      >
        <Plus className="w-5 h-5" strokeWidth={3} />
      </span>
      {!compact && (
        <span className="leading-tight text-left">
          <span className="block text-[15px] font-extrabold font-display tracking-tight">MediLink</span>
          <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--ok)' }}>
            <span className="ml-live-dot" style={{ color: 'var(--ok)' }} /> Emergency v5.0
          </span>
        </span>
      )}
    </span>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useThemeStore();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle theme"
      title={theme === 'night' ? 'Switch to Light mode' : 'Switch to Dark mode'}
      className="h-9 w-9 rounded-full border flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
      style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
    >
      {theme === 'night' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />}
    </button>
  );
}

export function ResetDemoBtn() {
  const reset = useMediLinkStore((s) => s.resetDemoData);
  return (
    <button
      type="button"
      onClick={() => {
        reset();
        toast.success('Demo data reset to MediLink v5.0 defaults');
      }}
      title="Reset Demo Data"
      className="h-9 px-2.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
      style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)', color: 'var(--text-secondary)' }}
    >
      <RotateCcw className="w-3.5 h-3.5" />
    </button>
  );
}

export function SosToggle() {
  const { sosMode, toggleSosMode } = useMediLinkStore();
  return (
    <button
      type="button"
      onClick={() => {
        const next = !sosMode;
        toggleSosMode();
        if (next) toast.error('SOS Mode ON — showing 24×7 Cold-Chain ICU stock');
        else toast.info('SOS Mode turned off');
      }}
      aria-pressed={sosMode}
      title="Toggle SOS / ICU Urgent filter"
      className="h-9 px-3 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all shrink-0"
      style={{
        background: sosMode ? 'var(--urgent)' : 'var(--urgent-bg)',
        borderColor: sosMode ? 'var(--urgent)' : 'var(--urgent-border)',
        color: sosMode ? '#FFFFFF' : 'var(--urgent)',
        boxShadow: sosMode ? '0 0 0 3px color-mix(in srgb, var(--urgent) 20%, transparent)' : 'none',
      }}
    >
      <Siren className="w-3.5 h-3.5 shrink-0" />
      <span>SOS</span>
    </button>
  );
}

const notifIcon = (cat: AppNotification['category']) => {
  if (cat === 'RIDER') return { Icon: Truck, color: 'var(--orange)', bg: 'var(--orange-bg)' };
  if (cat === 'RX') return { Icon: FileCheck2, color: 'var(--violet)', bg: 'var(--violet-bg)' };
  if (cat === 'STOCK') return { Icon: AlertTriangle, color: 'var(--urgent)', bg: 'var(--urgent-bg)' };
  if (cat === 'CATALOG') return { Icon: PackagePlus, color: 'var(--ok)', bg: 'var(--ok-bg)' };
  return { Icon: Bell, color: 'var(--blue)', bg: 'var(--blue-bg)' };
};

export function NotificationBell() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useMediLinkStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const unread = notifications.filter((n) => !n.read).length;

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications (${unread} unread)`}
        className="relative h-9 w-9 rounded-full border flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-extrabold text-white flex items-center justify-center tabular-nums"
            style={{ background: 'var(--urgent)', boxShadow: '0 0 0 2px var(--bg-surface)' }}
          >
            {unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border p-2 z-50 shadow-2xl ml-animate-in"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
            role="menu"
          >
            <div className="px-3 py-2 border-b flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-default)' }}>
              <span className="text-xs font-extrabold font-display">Activity ({unread} unread)</span>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    markAllNotificationsRead();
                    toast.success('All notifications marked as read');
                  }}
                  className="text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:underline"
                  style={{ color: 'var(--brand)' }}
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Mark all read
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto divide-y" style={{ borderColor: 'var(--border-default)' }}>
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>No recent events.</div>
              ) : (
                notifications.map((n) => {
                  const { Icon, color, bg } = notifIcon(n.category);
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setOpen(false);
                        if (n.link) navigate(n.link);
                      }}
                      className="w-full text-left px-3 py-2.5 flex items-start gap-2.5 cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                      style={{ background: n.read ? 'transparent' : 'color-mix(in srgb, var(--brand-soft) 50%, transparent)' }}
                    >
                      <span className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5" style={{ background: bg, color }}>
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold truncate flex items-center gap-1.5">
                            {!n.read && <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: 'var(--brand)' }} />}
                            {n.title}
                          </span>
                          <span className="text-[10px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                            {formatTimeAgo(n.timestamp)}
                          </span>
                        </span>
                        <span className="block text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--text-secondary)' }}>
                          {n.body}
                        </span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function UserMenu() {
  const { user, openAuthModal, switchRole, signOut } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const reset = useMediLinkStore((s) => s.resetDemoData);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!user) {
    return (
      <button
        type="button"
        onClick={() => openAuthModal('PATIENT')}
        className="h-9 px-3.5 rounded-full text-xs font-semibold cursor-pointer ml-cta-gradient shadow-sm"
      >
        Sign In
      </button>
    );
  }

  const Icon = ROLE_META[user.role].Icon;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="h-9 pl-2 pr-2.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
        style={{ background: 'var(--bg-surface)', borderColor: open ? 'var(--brand)' : 'var(--border-default)' }}
      >
        <span className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ background: 'var(--brand-soft)', color: ROLE_META[user.role].tone }}>
          <Icon className="w-3.5 h-3.5" />
        </span>
        <span className="hidden md:inline max-w-[90px] truncate">{ROLE_META[user.role].label}</span>
        <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            className="absolute right-0 mt-2 w-64 rounded-2xl border p-2 z-50 shadow-2xl ml-animate-in"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
            role="menu"
          >
            <div className="px-3 py-2.5 border-b mb-1.5" style={{ borderColor: 'var(--border-default)' }}>
              <div className="text-xs font-bold truncate">{user.name}</div>
              <div className="text-[11px] font-mono" style={{ color: 'var(--text-secondary)' }}>{user.mobile}</div>
            </div>

            <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Switch Demo Role
            </div>
            {(['PATIENT', 'HOSPITAL', 'PHARMACY', 'RIDER', 'ADMIN'] as UserRole[]).map((r) => {
              const m = ROLE_META[r];
              const RIcon = m.Icon;
              const active = user.role === r;
              return (
                <button
                  key={r}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    switchRole(r, m.route);
                    setOpen(false);
                    toast.success(`Switched to ${m.label}`);
                    navigate(m.route);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                  style={{
                    background: active ? 'var(--brand-soft)' : undefined,
                    color: active ? 'var(--brand)' : 'var(--text-primary)',
                  }}
                >
                  <span className="inline-flex items-center gap-2"><RIcon className="w-3.5 h-3.5" style={{ color: m.tone }} /> {m.label}</span>
                  {active && <span className="text-[10px] font-bold">Active</span>}
                </button>
              );
            })}

            <div className="mt-1.5 pt-1.5 border-t space-y-0.5" style={{ borderColor: 'var(--border-default)' }}>
              <button
                type="button"
                role="menuitem"
                onClick={() => { setOpen(false); navigate('/orders'); }}
                className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
              >
                <Truck className="w-3.5 h-3.5" style={{ color: 'var(--orange)' }} /> My Orders &amp; Holds
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => { setOpen(false); navigate('/register-partner'); }}
                className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
              >
                <Handshake className="w-3.5 h-3.5" style={{ color: 'var(--ok)' }} /> Partner With Us
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={toggleTheme}
                className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
              >
                <span className="inline-flex items-center gap-2">
                  {theme === 'night' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
                  Appearance
                </span>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {theme === 'night' ? 'Dark' : 'Light'}
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => { reset(); setOpen(false); toast.success('Demo data reset'); }}
                className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  signOut();
                  toast.info('Signed out successfully');
                  navigate('/login', { replace: true });
                }}
                className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors hover:bg-[var(--urgent-bg)]"
                style={{ color: 'var(--urgent)' }}
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function HelplineFooter() {
  return (
    <footer className="border-t mt-12 no-print" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-bold inline-flex items-center gap-1.5" style={{ color: 'var(--urgent)' }}>
            <PhoneCall className="w-3.5 h-3.5" /> 24×7 Helplines
          </span>
          <a href="tel:108" className="font-mono font-bold hover:underline" style={{ color: 'var(--urgent)' }}>108 Ambulance</a>
          <a href="tel:102" className="font-mono font-bold hover:underline" style={{ color: 'var(--blue)' }}>102 Medical</a>
          <a href="tel:112" className="font-mono font-bold hover:underline" style={{ color: 'var(--warn)' }}>112 Unified</a>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link to="/register-partner" className="font-semibold hover:underline" style={{ color: 'var(--brand)' }}>
            Partner With Us
          </Link>
          <Link to="/register-partner?tab=track" className="hover:underline" style={{ color: 'var(--text-secondary)' }}>
            Track Application
          </Link>
          <span style={{ color: 'var(--text-muted)' }}>MediLink Emergency v5.0</span>
        </div>
      </div>
    </footer>
  );
}
