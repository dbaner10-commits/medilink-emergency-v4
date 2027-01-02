import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bike,
  Building2,
  CheckCircle2,
  FileScan,
  KeyRound,
  Pill,
  Plus,
  ReceiptText,
  ShieldCheck,
  Store,
  ThermometerSnowflake,
  Truck,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { AVG_DISPATCH_MIN, ORDER_STAGES } from '../../data/seed';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useCartStore } from '../../store/useCartStore';
import { useAuthStore } from '../../store/useAuthStore';
import { discountPercent, formatINR } from '../../utils/format';
import { Badge, Button, Card } from '../../components/ui';

const CATEGORY_TINT: Record<string, string> = {
  'ICU & Critical': 'linear-gradient(135deg, rgba(180,35,24,0.12), rgba(10,79,98,0.06))',
  Antibiotics: 'linear-gradient(135deg, rgba(10,79,98,0.12), rgba(25,161,181,0.06))',
  Cardiac: 'linear-gradient(135deg, rgba(166,81,7,0.12), rgba(180,35,24,0.05))',
  Diabetes: 'linear-gradient(135deg, rgba(14,122,59,0.12), rgba(25,161,181,0.06))',
  Respiratory: 'linear-gradient(135deg, rgba(25,161,181,0.14), rgba(10,79,98,0.06))',
  'Cold-Chain': 'linear-gradient(135deg, rgba(14,116,144,0.16), rgba(14,122,59,0.06))',
  'Fever & OTC': 'linear-gradient(135deg, rgba(14,122,59,0.11), rgba(166,81,7,0.05))',
};

export default function HomePage() {
  const navigate = useNavigate();
  const { medicines, stores, orders, sosMode, setSosMode, openRxScanner } = useMediLinkStore();
  const { addItem } = useCartStore();
  const { switchRole } = useAuthStore();

  const activeOrders = orders.filter((o) => o.status !== 'DELIVERED');
  const featuredOrder = activeOrders[0];
  const progress = featuredOrder
    ? Math.round((ORDER_STAGES.find((s) => s.key === featuredOrder.status)?.progress ?? 0.5) * 100)
    : 0;

  const baseFeatured = sosMode
    ? medicines.filter((m) => m.coldChain && m.icuCritical)
    : medicines.slice(0, 8);
  const featuredMeds = baseFeatured.slice(0, 8);

  const addQuick = (medId: string, brand: string) => {
    const st =
      stores.find((x) => x.isOpen && (x.inventory.find((i) => i.medicineId === medId)?.qty ?? 0) > 0) ?? stores[0];
    addItem({ medicineId: medId, storeId: st.id, qty: 1, isSubstitute: false });
    toast.success(`Added ${brand} to cart`);
  };

  return (
    <div className="space-y-7">
      {/* Modern Clinical Bento Hero */}
      <section
        className="ml-bento rounded-3xl p-5 sm:p-8 lg:p-9 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center"
        style={{
          backgroundImage:
            'radial-gradient(640px 300px at 88% 12%, color-mix(in srgb, var(--brand) 12%, transparent), transparent 68%), radial-gradient(480px 260px at 10% 90%, color-mix(in srgb, var(--ok) 9%, transparent), transparent 65%)',
        }}
      >
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <Badge tone="ok">
              <span className="ml-live-dot" style={{ color: 'var(--ok)' }} /> Parel Corridor GPS Live
            </Badge>
            <Badge tone="warn">AI Salt-Match · 100% Same Composition</Badge>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.05] tracking-tight">
            Critical &amp; everyday medicines, verified and delivered in{' '}
            <span style={{ color: 'var(--brand)' }}>{AVG_DISPATCH_MIN} min</span>.
          </h1>
          <p className="text-sm sm:text-[15px] leading-relaxed max-w-xl" style={{ color: 'var(--text-secondary)' }}>
            MediLink connects patients, Hospital ER desks, Form 20/21 pharmacies, and temperature-monitored couriers on one real-time inventory ledger.
          </p>
          <div className="flex flex-wrap gap-2">
            {['Meronem 1g', 'Augmentin 625 Duo', 'Adrenor 1mg IV', 'Lantus SoloStar', 'Dolo 650'].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => navigate(`/search?q=${encodeURIComponent(q)}`)}
                className="px-3.5 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition-all hover:border-[var(--brand)] hover:-translate-y-0.5"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
              >
                {q}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link to="/search">
              <Button size="lg">
                Search Live Stock <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Button variant="outline" size="lg" onClick={openRxScanner}>
              <FileScan className="w-4 h-4" /> Scan Prescription
            </Button>
            <Link to="/register-partner">
              <Button variant="ghost" size="lg" style={{ color: 'var(--brand)' }}>
                <Building2 className="w-4 h-4" /> Partner With Us
              </Button>
            </Link>
          </div>
        </div>

        {/* Instant-Render Interactive Bento Showcase (Zero External Image Lag) */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          {/* Radar Pulse Dispatch Card */}
          <div
            className="col-span-2 rounded-3xl border p-4 sm:p-5 flex items-center justify-between gap-4 overflow-hidden relative"
            style={{
              background: 'linear-gradient(135deg, #062F3B 0%, #0A4F62 60%, #0B6B56 100%)',
              borderColor: 'rgba(255,255,255,0.14)',
              color: '#FFFFFF',
            }}
          >
            <div className="space-y-1.5 z-10 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-cyan-200">
                <span className="ml-live-dot" style={{ color: '#22C55E' }} /> Live Corridor Radar
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold font-display tabular-nums leading-none">
                {AVG_DISPATCH_MIN} min
              </div>
              <div className="text-xs text-white/80">
                Avg. Dispatch · {stores.filter((s) => s.isOpen).length} pharmacies online
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold">400012 Parel</span>
                <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold">400014 Dadar</span>
              </div>
            </div>
            <svg viewBox="0 0 120 120" className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" aria-hidden="true">
              <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(25,161,181,0.32)" strokeWidth="1.5" strokeDasharray="4 4" />
              <circle cx="60" cy="60" r="30" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
              <circle className="ml-radar-ring" cx="60" cy="60" r="48" fill="none" stroke="#22C55E" strokeWidth="2.5" />
              <circle cx="60" cy="60" r="10" fill="#19A1B5" stroke="#fff" strokeWidth="2.5" />
              <text x="60" y="64" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="800">H</text>
              <circle cx="88" cy="36" r="5" fill="#22C55E" stroke="#fff" strokeWidth="1.5" />
              <circle cx="34" cy="78" r="5" fill="#F59E0B" stroke="#fff" strokeWidth="1.5" />
              <circle cx="84" cy="84" r="4" fill="#22C55E" stroke="#fff" strokeWidth="1.5" />
            </svg>
          </div>

          {/* Cold-Chain Telemetry Bento */}
          <div
            className="rounded-2xl border p-4 space-y-2"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
          >
            <div className="flex items-center justify-between">
              <span
                className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}
              >
                <ThermometerSnowflake className="w-4 h-4" />
              </span>
              <Badge tone="ok">Safe</Badge>
            </div>
            <div className="text-2xl font-extrabold font-display tabular-nums" style={{ color: 'var(--brand)' }}>
              4.2°C
            </div>
            <div className="text-[11px] font-semibold leading-tight" style={{ color: 'var(--text-secondary)' }}>
              Cold-Chain Box<br />2–8°C Monitored
            </div>
          </div>

          {/* Verified Trust Badges Bento */}
          <div
            className="rounded-2xl border p-4 space-y-2"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold" style={{ color: 'var(--ok)' }}>
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Form 20/21
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold" style={{ color: 'var(--brand)' }}>
              <KeyRound className="w-3.5 h-3.5 shrink-0" /> OTP Handover
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold" style={{ color: 'var(--warn)' }}>
              <ReceiptText className="w-3.5 h-3.5 shrink-0" /> POS Auto-Sync
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold pt-0.5" style={{ color: 'var(--text-muted)' }}>
              <Activity className="w-3.5 h-3.5 shrink-0" /> 100% Live Ledger
            </div>
          </div>
        </div>
      </section>

      {/* Active Delivery Strip */}
      {featuredOrder && (
        <Card className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone="ok">
                <span className="ml-live-dot" style={{ color: 'var(--ok)' }} /> Active Delivery
              </Badge>
              <strong className="font-mono" style={{ color: 'var(--brand)' }}>#{featuredOrder.id}</strong>
              <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                ETA <strong>{featuredOrder.etaMin} min</strong>
              </span>
              <Badge tone="brand">
                <ThermometerSnowflake className="w-3 h-3" /> {featuredOrder.coldBoxTempC.toFixed(1)}°C
              </Badge>
            </div>
            <div className="text-sm font-bold">
              {featuredOrder.items[0]?.brand}{' '}
              {featuredOrder.items.length > 1 ? `+${featuredOrder.items.length - 1} more` : ''} · OTP{' '}
              <span className="font-mono" style={{ color: 'var(--brand)' }}>{featuredOrder.otp}</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden max-w-md" style={{ background: 'var(--bg-subtle)' }}>
              <div className="h-full rounded-full transition-all" style={{ width: `${progress}%`, background: 'var(--ok)' }} />
            </div>
          </div>
          <Link to={`/delivery/${featuredOrder.id}`}>
            <Button>
              Track Live <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </Card>
      )}

      {/* 4 Live KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Verified Pharmacies', value: stores.length, Icon: Store, color: 'var(--ok)', bg: 'var(--ok-bg)' },
          { label: 'Live Medicines', value: medicines.length, Icon: Pill, color: 'var(--brand)', bg: 'var(--brand-soft)' },
          { label: 'Active Deliveries', value: activeOrders.length, Icon: Truck, color: 'var(--warn)', bg: 'var(--warn-bg)' },
          { label: 'ICU Critical SKUs', value: medicines.filter((m) => m.icuCritical).length, Icon: ShieldCheck, color: 'var(--urgent)', bg: 'var(--urgent-bg)' },
        ].map(({ label, value, Icon, color, bg }) => (
          <Card key={label} className="p-4 sm:p-5 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{label}</div>
              <div className="text-2xl sm:text-3xl font-extrabold font-display tabular-nums mt-1">{value}</div>
            </div>
            <span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: bg, color }}>
              <Icon className="w-5 h-5" />
            </span>
          </Card>
        ))}
      </section>

      {/* Featured Medicines with Soft Category Tint Headers */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              {sosMode ? 'SOS / ICU Cold-Chain Critical Stock' : 'Frequently Ordered ICU & Rx Medicines'}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {sosMode
                ? 'Filtered to 24×7 cold-chain emergency injectables.'
                : 'Live pricing, MRP savings, and exact salt comparison.'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {sosMode && (
              <button
                type="button"
                onClick={() => setSosMode(false)}
                className="text-xs font-bold underline cursor-pointer"
                style={{ color: 'var(--urgent)' }}
              >
                Show All
              </button>
            )}
            <Link to="/search" className="text-xs font-bold hover:underline" style={{ color: 'var(--brand)' }}>
              View all →
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredMeds.map((m) => {
            const off = discountPercent(m.mrp, m.price);
            const tint = CATEGORY_TINT[m.category] ?? CATEGORY_TINT['Antibiotics'];
            return (
              <Card key={m.id} hover className="overflow-hidden flex flex-col justify-between">
                <Link to={`/medicine/${m.id}`} className="block">
                  <div className="px-4 py-3 flex items-center justify-between gap-2" style={{ background: tint }}>
                    <span className="text-[11px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                      {m.category}
                    </span>
                    {off > 0 && <Badge tone="ok">{off}% OFF</Badge>}
                  </div>
                  <div className="p-4 pb-3 space-y-1.5">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={m.schedule === 'OTC' ? 'ok' : m.schedule === 'Schedule H1' ? 'urgent' : 'warn'}>
                        {m.schedule}
                      </Badge>
                      {m.coldChain && (
                        <Badge tone="brand">
                          <ThermometerSnowflake className="w-3 h-3" /> 2–8°C
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-sm font-extrabold leading-snug pt-0.5">{m.brand}</h3>
                    <p className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>{m.salt}</p>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {m.manufacturer} · {m.packSize}
                    </p>
                  </div>
                </Link>
                <div
                  className="px-4 py-3 flex items-center justify-between border-t"
                  style={{ borderColor: 'var(--border-default)' }}
                >
                  <div className="tabular-nums">
                    <span className="text-sm font-extrabold font-display">{formatINR(m.price)}</span>
                    {m.mrp > m.price && (
                      <span className="text-[11px] line-through ml-1.5" style={{ color: 'var(--text-muted)' }}>
                        {formatINR(m.mrp)}
                      </span>
                    )}
                  </div>
                  <Button size="sm" onClick={() => addQuick(m.id, m.brand)}>
                    <Plus className="w-3.5 h-3.5" /> Add
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 5 Role Quick Portals */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold tracking-tight">5-Role Connected Workspaces</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { role: 'PATIENT' as const, label: 'Patient Storefront', route: '/search', Icon: User },
            { role: 'HOSPITAL' as const, label: 'Hospital ER Portal', route: '/hospital', Icon: Building2 },
            { role: 'PHARMACY' as const, label: 'Pharmacy Owner POS', route: '/pharmacy', Icon: Store },
            { role: 'RIDER' as const, label: 'Delivery Rider', route: '/rider', Icon: Bike },
            { role: 'ADMIN' as const, label: 'System Admin', route: '/admin', Icon: ShieldCheck },
          ].map(({ role, label, route, Icon }) => (
            <button
              key={role}
              type="button"
              onClick={() => {
                switchRole(role, route);
                navigate(route);
              }}
              className="ml-card-hover rounded-2xl p-4 text-left flex items-center gap-3 cursor-pointer"
            >
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}
              >
                <Icon className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate">{label}</div>
                <div className="text-[11px] font-semibold" style={{ color: 'var(--brand)' }}>Open workspace →</div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
