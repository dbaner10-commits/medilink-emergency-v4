import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft, Bike, Building2, ChevronRight, Home, Menu, Search, ShieldCheck, Store, Truck, X } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { BrandLogo, HelplineFooter, NotificationBell, SosToggle, UserMenu } from '../../components/common';
import { AuthModal } from '../../features/auth/AuthModal';
import RxScannerModal from '../../features/rx/RxScannerModal';

export default function PortalLayout({ title }: { title: string }) {
  const { pathname } = useLocation();
  const { user } = useAuthStore();
  const [open, setOpen] = useState(false);

  const consumerLinks = [
    { to: '/search', label: 'Find Medicine', Icon: Search },
    { to: '/orders', label: 'Orders & Holds', Icon: Truck },
  ];

  const workspaceLinks = [
    { to: '/hospital', label: 'Hospital ER', Icon: Building2, show: user?.role === 'HOSPITAL' || user?.role === 'ADMIN' },
    { to: '/pharmacy', label: 'Pharmacy Portal', Icon: Store, show: user?.role === 'PHARMACY' || user?.role === 'ADMIN' },
    { to: '/rider', label: 'Rider Dispatch', Icon: Bike, show: user?.role === 'RIDER' || user?.role === 'ADMIN' },
    { to: '/admin', label: 'Admin Console', Icon: ShieldCheck, show: user?.role === 'ADMIN' },
  ].filter((l) => l.show);

  const Sidebar = (
    <div className="h-full flex flex-col justify-between p-5">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/" onClick={() => setOpen(false)}><BrandLogo /></Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="lg:hidden w-8 h-8 rounded-xl border flex items-center justify-center"
            style={{ borderColor: 'var(--border-default)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <Link
          to="/"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors hover:bg-[var(--bg-subtle)]"
          style={{ borderColor: 'var(--border-default)', color: 'var(--text-primary)' }}
        >
          <ArrowLeft className="w-3.5 h-3.5" style={{ color: 'var(--brand)' }} /> Back to Storefront
        </Link>

        <div className="space-y-5">
          <nav className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Workspace
            </div>
            {workspaceLinks.map(({ to, label, Icon }) => {
              const act = pathname.startsWith(to);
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

          <nav className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Quick Access
            </div>
            {consumerLinks.map(({ to, label, Icon }) => (
              <Link
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors hover:bg-[var(--bg-subtle)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Icon className="w-4 h-4" /> {label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      <div className="rounded-2xl p-3.5 border text-xs space-y-0.5" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
        <div className="font-bold truncate">{user?.name}</div>
        <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>{user?.orgName}</div>
        <div className="font-mono text-[10px] pt-0.5" style={{ color: 'var(--brand)' }}>{user?.mobile}</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)' }}>
      <div className="ml-aurora-bar sticky top-0 z-40 no-print" />
      <div className="flex-1 flex">
        <aside
          className="hidden lg:block w-60 shrink-0 border-r sticky top-[2px] h-[calc(100vh-2px)] no-print"
          style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
        >
          {Sidebar}
        </aside>
        {open && (
          <div className="lg:hidden fixed inset-0 z-50 flex bg-slate-950/45 backdrop-blur-[2px]" onClick={() => setOpen(false)}>
            <aside
              className="w-60 h-full border-r shadow-2xl"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
              onClick={(e) => e.stopPropagation()}
            >
              {Sidebar}
            </aside>
          </div>
        )}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-[2px] z-30 h-[68px] px-4 sm:px-6 lg:px-8 ml-glass-header flex items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="lg:hidden w-9 h-9 rounded-full border flex items-center justify-center"
                style={{ borderColor: 'var(--border-default)' }}
              >
                <Menu className="w-4 h-4" />
              </button>
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
                <Link to="/" className="hidden sm:inline-flex items-center gap-1 hover:underline" style={{ color: 'var(--text-muted)' }}>
                  <Home className="w-3.5 h-3.5" /> Storefront
                </Link>
                <ChevronRight className="w-3.5 h-3.5 hidden sm:inline shrink-0" style={{ color: 'var(--text-muted)' }} />
                <span className="font-extrabold font-display text-sm sm:text-base truncate">{title}</span>
              </nav>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <SosToggle />
              <NotificationBell />
              <UserMenu />
            </div>
          </header>
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            <Outlet />
          </main>
          <HelplineFooter />
        </div>
      </div>
      <AuthModal />
      <RxScannerModal />
    </div>
  );
}
