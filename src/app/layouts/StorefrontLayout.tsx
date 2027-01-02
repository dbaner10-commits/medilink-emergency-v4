import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { FileUp, MapPin, Plus, Search, ShoppingCart, Siren, Truck, X } from 'lucide-react';
import { toast } from 'sonner';
import { CATEGORIES } from '../../data/seed';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useCartStore } from '../../store/useCartStore';
import { formatINR } from '../../utils/format';
import {
  BrandLogo,
  HelplineFooter,
  NotificationBell,
  ResetDemoBtn,
  SosToggle,
  ThemeToggle,
  UserMenu,
} from '../../components/common';
import { Badge } from '../../components/ui';
import CartDrawer from '../../features/cart/CartDrawer';
import { AuthModal } from '../../features/auth/AuthModal';
import RxScannerModal from '../../features/rx/RxScannerModal';

export default function StorefrontLayout() {
  const navigate = useNavigate();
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

  // Wire Cmd/Ctrl+K shortcut to focus mega-search bar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
        setShowDrop(true);
      }
      if (e.key === 'Escape') {
        setShowDrop(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const cartCount = items.reduce((s, i) => s + i.qty, 0);
  const activeOrders = orders.filter((o) => o.status !== 'DELIVERED').length;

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
      <header className="sticky top-0 z-40 ml-glass-header no-print">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-16 flex items-center gap-2 sm:gap-2.5">
          <Link to="/" className="shrink-0">
            <span className="hidden sm:inline-flex"><BrandLogo /></span>
            <span className="inline-flex sm:hidden"><BrandLogo compact /></span>
          </Link>

          {/* Dynamic Hospital Corridor selector */}
          <div
            className="hidden lg:flex items-center gap-1 px-2.5 h-9 rounded-full border shrink-0"
            style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--brand)' }} />
            <select
              value={selectedHospitalId}
              onChange={(e) => setSelectedHospitalId(e.target.value)}
              className="bg-transparent outline-none text-xs font-bold cursor-pointer max-w-[162px] truncate"
              aria-label="Select hospital corridor"
            >
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.pincode} · {h.name}
                </option>
              ))}
            </select>
          </div>

          {/* Pill-Shaped Mega-Search with ⌘K hint */}
          <div className="relative flex-1 max-w-md xl:max-w-lg min-w-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setShowDrop(false);
                navigate(`/search?q=${encodeURIComponent(megaQ.trim() || 'Meropenem 1g Injection')}`);
              }}
            >
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--brand)' }} />
              <input
                ref={searchRef}
                value={megaQ}
                onFocus={() => setShowDrop(true)}
                onBlur={() => setTimeout(() => setShowDrop(false), 180)}
                onChange={(e) => {
                  setMegaQ(e.target.value);
                  setShowDrop(true);
                }}
                placeholder="Search medicines or salts…"
                className="w-full h-10 pl-10 pr-14 rounded-full text-xs sm:text-sm ml-input"
              />
              <kbd
                className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md border text-[10px] font-mono font-bold absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)', color: 'var(--text-muted)' }}
              >
                ⌘K
              </kbd>
            </form>
            {showDrop && suggestions.length > 0 && (
              <div
                className="absolute left-0 right-0 mt-2 rounded-2xl border p-1.5 shadow-2xl z-50"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
              >
                {suggestions.map((m) => {
                  const st = stores.find((x) => (x.inventory.find((i) => i.medicineId === m.id)?.qty ?? 0) > 0);
                  return (
                    <div key={m.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-[var(--bg-subtle)]">
                      <button
                        type="button"
                        onMouseDown={() => {
                          setShowDrop(false);
                          navigate(`/medicine/${m.id}`);
                        }}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="text-xs font-bold truncate">{m.brand}</div>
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
                            className="h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                            style={{ background: 'var(--brand)', color: 'var(--brand-fg)' }}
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

          <div className="flex items-center gap-1.5 shrink-0">
            <SosToggle />
            <button
              type="button"
              onClick={openRxScanner}
              title="Scan or Upload Prescription (OCR Demo)"
              className="hidden md:inline-flex h-9 px-3 rounded-full border text-xs font-bold items-center gap-1.5 cursor-pointer transition-colors hover:border-[var(--brand)]"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)', color: 'var(--brand)' }}
            >
              <FileUp className="w-3.5 h-3.5" /> Upload Rx
            </button>
            <Link
              to="/orders"
              className="h-9 px-2.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1 transition-colors hover:border-[var(--border-strong)]"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
            >
              <Truck className="w-3.5 h-3.5" style={{ color: 'var(--ok)' }} />
              <span className="hidden xl:inline">Orders</span>
              {activeOrders > 0 && (
                <span className="px-1.5 rounded-full text-[10px] font-bold text-white tabular-nums" style={{ background: 'var(--ok)' }}>
                  {activeOrders}
                </span>
              )}
            </Link>
            <NotificationBell />
            <button
              type="button"
              onClick={openDrawer}
              className="h-9 px-3 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90"
              style={{ background: 'var(--brand)', color: 'var(--brand-fg)' }}
              aria-label="Open Cart"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span className="tabular-nums">{cartCount}</span>
            </button>
            <ResetDemoBtn />
            <UserMenu />
            <ThemeToggle />
          </div>
        </div>

        {/* Therapeutic Category Bar */}
        <div className="border-t" style={{ borderColor: 'var(--border-default)', background: 'color-mix(in srgb, var(--bg-subtle) 85%, transparent)' }}>
          <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-9 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => navigate(`/search?q=${encodeURIComponent(cat)}`)}
                  className="px-3 py-1 rounded-full font-semibold whitespace-nowrap cursor-pointer transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--brand)]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {cat}
                </button>
              ))}
            </div>
            <Link
              to="/register-partner"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold whitespace-nowrap transition-colors hover:opacity-90 shrink-0"
              style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}
            >
              Partner With Us →
            </Link>
          </div>
        </div>

        {/* Urgent SOS / ICU Banner */}
        {sosMode && (
          <div
            className="border-t px-4 py-1.5 flex items-center justify-center gap-3 text-xs font-bold text-white"
            style={{ background: 'linear-gradient(90deg, #912018 0%, #B42318 50%, #912018 100%)', borderColor: 'rgba(255,255,255,0.16)' }}
          >
            <Siren className="w-3.5 h-3.5 animate-pulse shrink-0" />
            <span>SOS / ICU Mode Active — Filtering to 24×7 + Cold-Chain + ICU Critical stock</span>
            <button
              type="button"
              onClick={() => setSosMode(false)}
              className="px-2 py-0.5 rounded-full bg-white/20 hover:bg-white/30 text-[11px] inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3" /> Turn Off
            </button>
          </div>
        )}
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-5 py-6">
        <Outlet />
      </main>

      <HelplineFooter />
      <CartDrawer />
      <AuthModal />
      <RxScannerModal />
    </div>
  );
}
