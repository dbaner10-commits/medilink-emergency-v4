import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bike, Building2, ChevronDown, LogOut, Moon, PhoneCall, Plus, RotateCcw, ShieldCheck, Store, Sun, User } from 'lucide-react';
import { toast } from 'sonner';
import { useThemeStore } from '../../store/useThemeStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import type { UserRole } from '../../types/models';

export const ROLE_META: Record<UserRole, { label: string; route: string; Icon: typeof User }> = {
  PATIENT: { label: 'Patient', route: '/', Icon: User },
  HOSPITAL: { label: 'Hospital ER', route: '/hospital', Icon: Building2 },
  PHARMACY: { label: 'Pharmacy', route: '/pharmacy', Icon: Store },
  RIDER: { label: 'Rider', route: '/rider', Icon: Bike },
  ADMIN: { label: 'Admin', route: '/admin', Icon: ShieldCheck },
};

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 shrink-0">
      <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--brand)', color: 'var(--brand-fg)' }}>
        <Plus className="w-5 h-5" strokeWidth={3} />
      </span>
      {!compact && (
        <span className="leading-tight text-left">
          <span className="block text-[15px] font-extrabold tracking-tight">MediLink</span>
          <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--ok)' }}>
            <span className="ml-live-dot" style={{ color: 'var(--ok)' }} /> Emergency v4
          </span>
        </span>
      )}
    </span>
  );
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useThemeStore();
  return (
    <button type="button" onClick={toggleTheme} aria-label="Toggle theme" className="h-9 w-9 rounded-xl border flex items-center justify-center cursor-pointer" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
      {theme === 'night' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}

export function ResetDemoBtn() {
  const reset = useMediLinkStore((s) => s.resetDemoData);
  return (
    <button type="button" onClick={() => { reset(); toast.success('Demo data reset to defaults'); }} title="Reset Demo Data" className="h-9 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)', color: 'var(--text-secondary)' }}>
      <RotateCcw className="w-3.5 h-3.5" /><span className="hidden xl:inline">Reset</span>
    </button>
  );
}

export function UserMenu() {
  const { user, openAuthModal, switchRole, signOut } = useAuthStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (!user) {
    return (
      <button type="button" onClick={() => openAuthModal('PATIENT')} className="h-9 px-3 rounded-xl text-xs font-bold cursor-pointer" style={{ background: 'var(--brand)', color: 'var(--brand-fg)' }}>
        OTP Login
      </button>
    );
  }
  const Icon = ROLE_META[user.role].Icon;
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className="h-9 px-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
        <Icon className="w-3.5 h-3.5" style={{ color: 'var(--brand)' }} />
        <span className="hidden sm:inline">{ROLE_META[user.role].label}</span>
        <ChevronDown className="w-3.5 h-3.5 opacity-60" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-60 rounded-2xl border p-2 z-50 shadow-xl" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
            <div className="px-2.5 py-2 border-b mb-1" style={{ borderColor: 'var(--border-default)' }}>
              <div className="text-xs font-bold">{user.name}</div>
              <div className="text-[11px] font-mono" style={{ color: 'var(--text-secondary)' }}>{user.mobile}</div>
            </div>
            {(['PATIENT', 'HOSPITAL', 'PHARMACY', 'RIDER', 'ADMIN'] as UserRole[]).map((r) => {
              const m = ROLE_META[r];
              const RIcon = m.Icon;
              return (
                <button key={r} type="button" onClick={() => { switchRole(r, m.route); setOpen(false); toast.success(`Switched to ${m.label}`); navigate(m.route); }} className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer" style={{ background: user.role === r ? 'var(--brand-soft)' : 'transparent', color: user.role === r ? 'var(--brand)' : 'var(--text-primary)' }}>
                  <span className="inline-flex items-center gap-2"><RIcon className="w-3.5 h-3.5" /> {m.label}</span>
                  {user.role === r && <span className="text-[10px] font-bold">ON</span>}
                </button>
              );
            })}
            <button type="button" onClick={() => { signOut(); setOpen(false); navigate('/login'); }} className="w-full mt-1 pt-2 border-t px-2.5 py-1.5 text-xs font-semibold flex items-center gap-2 cursor-pointer" style={{ borderColor: 'var(--border-default)', color: 'var(--urgent)' }}>
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function HelplineFooter() {
  return (
    <footer className="border-t mt-8 no-print" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
      <div className="max-w-[1440px] mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-bold inline-flex items-center gap-1" style={{ color: 'var(--urgent)' }}><PhoneCall className="w-3.5 h-3.5" /> 24×7 Helplines:</span>
          <a href="tel:108" className="font-mono font-extrabold" style={{ color: 'var(--urgent)' }}>108 Ambulance</a>
          <a href="tel:102" className="font-mono font-extrabold" style={{ color: 'var(--brand)' }}>102 Medical</a>
          <a href="tel:112" className="font-mono font-extrabold" style={{ color: 'var(--warn)' }}>112 Unified</a>
        </div>
        <span style={{ color: 'var(--text-muted)' }}>MediLink Emergency v4.0 · Form 20/21 Verified · Local Persistence</span>
      </div>
    </footer>
  );
}
