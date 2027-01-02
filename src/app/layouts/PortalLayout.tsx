import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Bike, Building2, Home, Menu, Search, ShieldCheck, Store, Truck, X } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { BrandLogo, HelplineFooter, NotificationBell, ResetDemoBtn, SosToggle, ThemeToggle, UserMenu } from '../../components/common';
import { AuthModal } from '../../features/auth/AuthModal';
import RxScannerModal from '../../features/rx/RxScannerModal';

export default function PortalLayout({ title }: { title: string }) {
  const { pathname } = useLocation();
  const { user } = useAuthStore();
  const [open, setOpen] = useState(false);

  const links = [
    { to: '/', label: 'Storefront', Icon: Home, show: true },
    { to: '/search', label: 'Find Medicine', Icon: Search, show: true },
    { to: '/orders', label: 'Orders & Holds', Icon: Truck, show: true },
    { to: '/hospital', label: 'Hospital ER', Icon: Building2, show: user?.role === 'HOSPITAL' || user?.role === 'ADMIN' },
    { to: '/pharmacy', label: 'Pharmacy Portal', Icon: Store, show: user?.role === 'PHARMACY' || user?.role === 'ADMIN' },
    { to: '/rider', label: 'Rider Portal', Icon: Bike, show: user?.role === 'RIDER' || user?.role === 'ADMIN' },
    { to: '/admin', label: 'Admin Console', Icon: ShieldCheck, show: user?.role === 'ADMIN' },
  ].filter((l) => l.show);

  const Sidebar = (
    <div className="h-full flex flex-col justify-between p-4">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <Link to="/" onClick={() => setOpen(false)}><BrandLogo /></Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="lg:hidden w-8 h-8 rounded-lg border flex items-center justify-center"
            style={{ borderColor: 'var(--border-default)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <nav className="space-y-1">
          {links.map(({ to, label, Icon }) => {
            const act = to === '/' ? pathname === '/' : pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors"
                style={{
                  background: act ? 'var(--brand-soft)' : 'transparent',
                  color: act ? 'var(--brand)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-4 h-4" /> {label}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="rounded-2xl p-3.5 border text-xs" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
        <div className="font-bold">{user?.name}</div>
        <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{user?.orgName}</div>
        <div className="font-mono text-[10px] mt-1" style={{ color: 'var(--brand)' }}>{user?.mobile}</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)' }}>
      <aside
        className="hidden lg:block w-60 shrink-0 border-r sticky top-0 h-screen no-print"
        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
      >
        {Sidebar}
      </aside>
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex bg-black/45" onClick={() => setOpen(false)}>
          <aside
            className="w-60 h-full border-r"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
            onClick={(e) => e.stopPropagation()}
          >
            {Sidebar}
          </aside>
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 ml-glass-header flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="lg:hidden w-9 h-9 rounded-full border flex items-center justify-center"
              style={{ borderColor: 'var(--border-default)' }}
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="font-extrabold font-display text-sm sm:text-base truncate">{title}</div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <SosToggle />
            <NotificationBell />
            <ResetDemoBtn />
            <UserMenu />
            <ThemeToggle />
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 max-w-[1380px] w-full mx-auto">
          <Outlet />
        </main>
        <HelplineFooter />
      </div>
      <AuthModal />
      <RxScannerModal />
    </div>
  );
}
