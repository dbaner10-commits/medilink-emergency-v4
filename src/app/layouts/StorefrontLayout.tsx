import { useMemo, useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { FileUp, MapPin, Plus, Search, ShoppingCart, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { CATEGORIES, CORRIDORS } from '../../data/seed';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useCartStore } from '../../store/useCartStore';
import { formatINR } from '../../utils/format';
import { BrandLogo, HelplineFooter, ResetDemoBtn, ThemeToggle, UserMenu } from '../../components/common';
import { Badge } from '../../components/ui';
import CartDrawer from '../../features/cart/CartDrawer';
import { AuthModal } from '../../features/auth/AuthModal';

export default function StorefrontLayout() {
  const navigate = useNavigate();
  const { pincode, setPincode, medicines, stores, orders } = useMediLinkStore();
  const { items, openDrawer, addItem } = useCartStore();
  const [megaQ, setMegaQ] = useState('');
  const [showDrop, setShowDrop] = useState(false);

  const cartCount = items.reduce((s, i) => s + i.qty, 0);
  const activeOrders = orders.filter((o) => o.status !== 'DELIVERED').length;

  const suggestions = useMemo(() => {
    const q = megaQ.trim().toLowerCase();
    const list = q ? medicines.filter((m) => m.brand.toLowerCase().includes(q) || m.salt.toLowerCase().includes(q)) : medicines;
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
      <header className="sticky top-0 z-40 border-b backdrop-blur-lg no-print" style={{ background: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)', borderColor: 'var(--border-default)' }}>
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-16 flex items-center gap-2 sm:gap-3">
          <Link to="/" className="shrink-0">
            <span className="hidden sm:inline-flex"><BrandLogo /></span>
            <span className="inline-flex sm:hidden"><BrandLogo compact /></span>
          </Link>

          {/* Pincode / Corridor selector */}
          <div className="hidden lg:flex items-center gap-1 px-2.5 h-9 rounded-xl border shrink-0" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
            <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--brand)' }} />
            <select value={pincode} onChange={(e) => setPincode(e.target.value)} className="bg-transparent outline-none text-xs font-bold cursor-pointer" aria-label="Select corridor pincode">
              {CORRIDORS.map((c) => <option key={c.pincode} value={c.pincode}>{c.label}</option>)}
            </select>
          </div>

          {/* Global Mega-Search */}
          <div className="relative flex-1 max-w-xl">
            <form onSubmit={(e) => { e.preventDefault(); setShowDrop(false); navigate(`/search?q=${encodeURIComponent(megaQ.trim() || 'Meropenem 1g Injection')}`); }}>
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--brand)' }} />
              <input
                value={megaQ}
                onFocus={() => setShowDrop(true)}
                onBlur={() => setTimeout(() => setShowDrop(false), 180)}
                onChange={(e) => { setMegaQ(e.target.value); setShowDrop(true); }}
                placeholder="Search medicines, salts (e.g. Meronem, Augmentin, Insulin)…"
                className="w-full h-10 pl-9 pr-3 rounded-xl text-xs sm:text-sm ml-input"
              />
            </form>
            {showDrop && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-2xl border p-1.5 shadow-2xl z-50" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
                {suggestions.map((m) => {
                  const st = stores.find((x) => (x.inventory.find((i) => i.medicineId === m.id)?.qty ?? 0) > 0);
                  return (
                    <div key={m.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-[var(--bg-subtle)]">
                      <button type="button" onMouseDown={() => { setShowDrop(false); navigate(`/medicine/${m.id}`); }} className="text-left min-w-0 flex-1 cursor-pointer">
                        <div className="text-xs font-bold truncate">{m.brand}</div>
                        <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>{m.salt} · {formatINR(m.price)}</div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge tone={st ? 'ok' : 'urgent'}>{st ? 'In Stock' : 'OOS'}</Badge>
                        {st && (
                          <button type="button" onMouseDown={() => handleQuickAdd(m.id, m.brand)} className="h-7 px-2 rounded-lg text-[11px] font-bold inline-flex items-center gap-0.5 cursor-pointer" style={{ background: 'var(--brand)', color: 'var(--brand-fg)' }}>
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

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link to="/checkout" title="Upload Prescription" className="hidden md:inline-flex h-9 px-2.5 rounded-xl border text-xs font-semibold items-center gap-1" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)', color: 'var(--brand)' }}>
              <FileUp className="w-3.5 h-3.5" /> Rx
            </Link>
            <Link to="/orders" className="h-9 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
              <Truck className="w-3.5 h-3.5" style={{ color: 'var(--ok)' }} />
              <span className="hidden lg:inline">Orders</span>
              {activeOrders > 0 && <span className="px-1.5 rounded-full text-[10px] font-bold text-white tabular-nums" style={{ background: 'var(--ok)' }}>{activeOrders}</span>}
            </Link>
            <button type="button" onClick={openDrawer} className="h-9 px-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer" style={{ background: 'var(--brand)', color: 'var(--brand-fg)' }} aria-label="Open Cart">
              <ShoppingCart className="w-3.5 h-3.5" />
              <span className="tabular-nums">{cartCount}</span>
            </button>
            <ResetDemoBtn />
            <UserMenu />
            <ThemeToggle />
          </div>
        </div>

        {/* Therapeutic Category Bar */}
        <div className="border-t" style={{ borderColor: 'var(--border-default)', background: 'var(--bg-subtle)' }}>
          <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-9 flex items-center gap-2 overflow-x-auto no-scrollbar text-xs">
            {CATEGORIES.map((cat) => (
              <button key={cat} type="button" onClick={() => navigate(`/search?q=${encodeURIComponent(cat)}`)} className="px-2.5 py-1 rounded-full font-semibold whitespace-nowrap cursor-pointer hover:bg-[var(--bg-surface)]" style={{ color: 'var(--text-secondary)' }}>
                {cat}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-5 py-5">
        <Outlet />
      </main>

      <HelplineFooter />
      <CartDrawer />
      <AuthModal />
    </div>
  );
}
