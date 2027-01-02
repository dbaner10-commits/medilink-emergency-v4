import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Camera, MapPin, Plus, Search, ShoppingCart, Siren, Truck, X } from 'lucide-react';
import { toast } from 'sonner';
import { CATEGORIES } from '../../data/seed';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useCartStore } from '../../store/useCartStore';
import { formatINR } from '../../utils/format';
import {
  BrandLogo,
  HelplineFooter,
  NotificationBell,
  SosToggle,
  UserMenu,
} from '../../components/common';
import { Badge } from '../../components/ui';
import CartDrawer from '../../features/cart/CartDrawer';
import { AuthModal } from '../../features/auth/AuthModal';
import RxScannerModal from '../../features/rx/RxScannerModal';

export default function StorefrontLayout() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const {
    hospitals,
    selectedHospitalId,
    setSelectedHospitalId,
    medicines,
    stores,
    orders,
    sosMode,
    setSosMode,
    openRxScanner,
  } = useMediLinkStore();
  const { items, openDrawer, addItem } = useCartStore();
  const [megaQ, setMegaQ] = useState('');
  const [showDrop, setShowDrop] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
        setShowDrop(true);
      }
      if (e.key === 'Escape') setShowDrop(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const cartCount = items.reduce((s, i) => s + i.qty, 0);
  const activeOrder = orders.find((o) => o.status !== 'DELIVERED');
  const showSubBar = pathname === '/' || pathname === '/search';
  const showMiniTracker = Boolean(activeOrder && !pathname.startsWith('/delivery/'));
  const currentQ = new URLSearchParams(search).get('q') ?? '';

  const suggestions = useMemo(() => {
    const q = megaQ.trim().toLowerCase();
    const list = q
      ? medicines.filter((m) => m.brand.toLowerCase().includes(q) || m.salt.toLowerCase().includes(q))
      : medicines;
    return list.slice(0, 6);
  }, [megaQ, medicines]);

  const firstStoreWithMed = (medId: string) =>
    stores.find((st) => st.isOpen && (st.inventory.find((i) => i.medicineId === medId)?.qty ?? 0) > 0) ?? stores[0];

  const handleQuickAdd = (medId: string, brand: string) => {
    const st = firstStoreWithMed(medId);
    addItem({ medicineId: medId, storeId: st.id, qty: 1, isSubstitute: false });
    toast.success(`Added ${brand} from ${st.name}`);
    setShowDrop(false);
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-canvas)', color: 'var(--text-primary)' }}>
      {/* Sleek 2px VIBGYOR aurora hairline */}
      <div className="ml-aurora-bar sticky top-0 z-40 no-print" />

      {/* Single-Row 68px Uncluttered Storefront Header (z-30) */}
      <header className="sticky top-[2px] z-30 ml-glass-header no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center gap-3">
          {/* Left: Logo + compact Location Pill */}
          <div className="flex items-center gap-3 shrink-0">
            <Link to="/" className="shrink-0">
              <span className="hidden sm:inline-flex"><BrandLogo /></span>
              <span className="inline-flex sm:hidden"><BrandLogo compact /></span>
            </Link>
            <div
              className="hidden lg:flex items-center gap-1.5 pl-3 pr-2 h-9 rounded-full border shrink-0"
              style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--brand)' }} />
              <select
                value={selectedHospitalId}
                onChange={(e) => setSelectedHospitalId(e.target.value)}
                className="bg-transparent outline-none text-xs font-semibold cursor-pointer max-w-[148px] truncate"
                aria-label="Select hospital corridor"
              >
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name.split(' ').slice(0, 2).join(' ')} · {h.pincode}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Center: Wide Pill Mega-Search with inline Rx / Camera icon */}
          <div className="relative flex-1 max-w-2xl mx-auto min-w-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setShowDrop(false);
                navigate(`/search?q=${encodeURIComponent(megaQ.trim() || 'Meropenem 1g Injection')}`);
              }}
            >
              <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                ref={searchRef}
                value={megaQ}
                onFocus={() => setShowDrop(true)}
                onBlur={() => setTimeout(() => setShowDrop(false), 180)}
                onChange={(e) => { setMegaQ(e.target.value); setShowDrop(true); }}
                placeholder="Search medicine, salt, or upload Rx..."
                className="w-full h-11 pl-11 pr-12 rounded-full text-xs sm:text-sm ml-input"
              />
              <button
                type="button"
                onClick={openRxScanner}
                title="Scan or Upload Prescription (OCR)"
                aria-label="Scan or Upload Prescription"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--brand-soft)]"
                style={{ color: 'var(--brand)' }}
              >
                <Camera className="w-4 h-4" />
              </button>
            </form>

            {showDrop && suggestions.length > 0 && (
              <div
                className="absolute left-0 right-0 mt-2 rounded-2xl border p-2 shadow-2xl z-50 ml-animate-in"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
              >
                {suggestions.map((m) => {
                  const st = stores.find((x) => (x.inventory.find((i) => i.medicineId === m.id)?.qty ?? 0) > 0);
                  return (
                    <div key={m.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-[var(--bg-subtle)]">
                      <button
                        type="button"
                        onMouseDown={() => { setShowDrop(false); navigate(`/medicine/${m.id}`); }}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="text-xs font-semibold truncate">{m.brand}</div>
                        <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                          {m.salt} · {formatINR(m.price)}
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge tone={st ? 'ok' : 'urgent'}>{st ? 'In Stock' : 'OOS'}</Badge>
                        {st && (
                          <button
                            type="button"
                            onMouseDown={() => handleQuickAdd(m.id, m.brand)}
                            className="h-7 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-0.5 cursor-pointer ml-cta-gradient"
                          >
                            <Plus className="w-3 h-3" /> Add
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Minimal 4 controls — SOS, Bell, Cart, Account */}
          <div className="flex items-center gap-2 shrink-0">
            <SosToggle />
            <NotificationBell />
            <button
              type="button"
              onClick={openDrawer}
              className="h-9 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ml-cta-gradient shadow-sm"
              aria-label="Open Cart"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span className="tabular-nums">{cartCount}</span>
            </button>
            <UserMenu />
          </div>
        </div>

        {/* Sub-Bar: Storefront Home & Search only */}
        {showSubBar && (
          <div className="border-t" style={{ borderColor: 'var(--border-default)', background: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)' }}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
              <button
                type="button"
                onClick={() => navigate('/search')}
                className="px-3.5 py-1.5 rounded-full font-semibold whitespace-nowrap cursor-pointer transition-colors"
                style={{
                  background: pathname === '/' && !currentQ ? 'var(--brand-soft)' : 'transparent',
                  color: pathname === '/' && !currentQ ? 'var(--brand)' : 'var(--text-secondary)',
                }}
              >
                All
              </button>
              {CATEGORIES.map((cat) => {
                const active = pathname === '/search' && currentQ.toLowerCase() === cat.toLowerCase();
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => navigate(`/search?q=${encodeURIComponent(cat)}`)}
                    className="px-3.5 py-1.5 rounded-full font-semibold whitespace-nowrap cursor-pointer transition-colors hover:bg-[var(--bg-subtle)]"
                    style={{
                      background: active ? 'var(--brand-soft)' : undefined,
                      color: active ? 'var(--brand)' : 'var(--text-secondary)',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Urgent SOS / ICU Banner */}
        {sosMode && (
          <div
            className="border-t px-4 py-1.5 flex items-center justify-center gap-3 text-xs font-semibold text-white"
            style={{ background: 'var(--urgent)', borderColor: 'rgba(255,255,255,0.16)' }}
          >
            <Siren className="w-3.5 h-3.5 animate-pulse shrink-0" />
            <span>SOS Mode Active — Showing 24×7 Cold-Chain ICU Critical Stock</span>
            <button
              type="button"
              onClick={() => setSosMode(false)}
              className="px-2.5 py-0.5 rounded-full bg-white/20 hover:bg-white/30 text-[11px] inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3" /> Off
            </button>
          </div>
        )}
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      {/* Persistent Floating Mini-Tracker Pill (bottom-left) */}
      {showMiniTracker && activeOrder && (
        <Link
          to={`/delivery/${activeOrder.id}`}
          className="fixed bottom-5 left-4 sm:left-6 z-30 no-print flex items-center gap-3 px-4 py-2.5 rounded-full border shadow-xl transition-transform hover:-translate-y-0.5 ml-animate-in"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
          }}
        >
          <span className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ background: 'var(--orange-bg)', color: 'var(--orange)' }}>
            <Truck className="w-3.5 h-3.5" />
          </span>
          <span className="text-xs leading-tight">
            <span className="font-bold font-mono">#{activeOrder.id}</span>
            <span className="mx-1.5" style={{ color: 'var(--text-muted)' }}>·</span>
            <span className="hidden sm:inline" style={{ color: 'var(--text-secondary)' }}>
              {activeOrder.status.replace(/_/g, ' ')}
            </span>
            <span className="hidden sm:inline mx-1.5" style={{ color: 'var(--text-muted)' }}>·</span>
            <span className="font-semibold tabular-nums" style={{ color: 'var(--ok)' }}>
              {activeOrder.etaMin} min
            </span>
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-bold" style={{ color: 'var(--brand)' }}>
            Track <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      )}

      <HelplineFooter />
      <CartDrawer />
      <AuthModal />
      <RxScannerModal />
    </div>
  );
}
