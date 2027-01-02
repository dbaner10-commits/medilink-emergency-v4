import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bike,
  Building2,
  Clock,
  FileUp,
  Handshake,
  Minus,
  Plus,
  ShieldCheck,
  Store,
  ThermometerSnowflake,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { AVG_DISPATCH_MIN, CATEGORIES } from '../../data/seed';
import { CATEGORY_IMAGES, getMedicineImage, HERO_IMAGE } from '../../utils/media';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useCartStore } from '../../store/useCartStore';
import { useAuthStore } from '../../store/useAuthStore';
import { discountPercent, formatINR } from '../../utils/format';
import { Badge, Button, Card, SmartImage } from '../../components/ui';

export default function HomePage() {
  const navigate = useNavigate();
  const { medicines, stores, sosMode, setSosMode, openRxScanner } = useMediLinkStore();
  const { items: cartItems, addItem, updateQty } = useCartStore();
  const { switchRole } = useAuthStore();

  const featuredMeds = (sosMode ? medicines.filter((m) => m.coldChain && m.icuCritical) : medicines).slice(0, 8);

  const getStoreForMed = (medId: string) =>
    stores.find((x) => x.isOpen && (x.inventory.find((i) => i.medicineId === medId)?.qty ?? 0) > 0) ?? stores[0];

  const addQuick = (medId: string, brand: string) => {
    const st = getStoreForMed(medId);
    addItem({ medicineId: medId, storeId: st.id, qty: 1, isSubstitute: false });
    toast.success(`Added ${brand}`);
  };

  return (
    <div className="space-y-10 ml-animate-in">
      {/* 1. Hero Split (Clean 12-Col Bento) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="flex flex-wrap gap-2">
            <Badge tone="ok">
              <span className="ml-live-dot" style={{ color: 'var(--ok)' }} /> Live Parel Network
            </Badge>
            <Badge tone="violet">AI Salt-Match Active</Badge>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold leading-[1.06] tracking-tight">
            Emergency medicines, verified &amp; dispatched in{' '}
            <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 bg-clip-text text-transparent">
              {AVG_DISPATCH_MIN} min.
            </span>
          </h1>
          <p className="text-base leading-relaxed max-w-lg" style={{ color: 'var(--text-secondary)' }}>
            Real-time pharmacy stock, exact chemical salt substitutes, and 2–8°C cold-chain couriers for patients &amp; ER desks.
          </p>
          <div className="flex flex-wrap gap-2">
            {['Meronem 1g', 'Augmentin 625 Duo', 'Adrenor 1mg IV', 'Lantus SoloStar', 'Dolo 650'].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => navigate(`/search?q=${encodeURIComponent(q)}`)}
                className="px-3.5 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition-all hover:border-[var(--brand)] hover:text-[var(--brand)]"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
              >
                {q}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link to="/search">
              <Button size="lg">
                Find Emergency Stock <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Button variant="outline" size="lg" onClick={openRxScanner}>
              <FileUp className="w-4 h-4" style={{ color: 'var(--brand)' }} /> Upload Prescription
            </Button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative rounded-3xl overflow-hidden border shadow-xl" style={{ borderColor: 'var(--border-default)' }}>
            <SmartImage src={HERO_IMAGE} alt="Cold-chain emergency medical transport case" aspect="aspect-[16/10]" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent pointer-events-none" />
            <div
              className="absolute top-4 right-4 rounded-2xl px-4 py-2.5 backdrop-blur-md border shadow-lg flex items-center gap-2.5"
              style={{ background: 'color-mix(in srgb, var(--bg-surface) 88%, transparent)', borderColor: 'var(--border-default)' }}
            >
              <span className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'var(--orange-bg)', color: 'var(--orange)' }}>
                <Clock className="w-4 h-4" />
              </span>
              <div className="leading-tight">
                <div className="text-sm font-extrabold tabular-nums">{AVG_DISPATCH_MIN} min</div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Avg Dispatch</div>
              </div>
            </div>
            <div
              className="absolute bottom-4 left-4 rounded-2xl px-4 py-2.5 backdrop-blur-md border shadow-lg flex items-center gap-2.5"
              style={{ background: 'color-mix(in srgb, var(--bg-surface) 88%, transparent)', borderColor: 'var(--border-default)' }}
            >
              <span className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'var(--blue-bg)', color: 'var(--blue)' }}>
                <ThermometerSnowflake className="w-4 h-4" />
              </span>
              <div className="leading-tight">
                <div className="text-sm font-extrabold tabular-nums">2–8°C Verified</div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Cold-Chain Ready</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Visual Category Strip */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold">Shop by Category</h2>
            <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Verified hospital &amp; retail stock across 7 essential categories.
            </p>
          </div>
          <Link to="/search" className="text-xs font-semibold hover:underline shrink-0" style={{ color: 'var(--brand)' }}>
            Browse all →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => navigate(`/search?q=${encodeURIComponent(cat)}`)}
              className="group ml-card-hover rounded-2xl overflow-hidden text-left cursor-pointer flex flex-col"
            >
              <SmartImage
                src={CATEGORY_IMAGES[cat] ?? HERO_IMAGE}
                alt={cat}
                aspect="aspect-[4/3]"
                imgClassName="group-hover:scale-105"
              />
              <div className="px-3 py-2.5 text-xs font-bold truncate">{cat}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Trending / Essential Medicines Grid (Strict 3-Layer Uniform Cards) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold">
              {sosMode ? 'SOS · Critical Cold-Chain Stock' : 'Essential ICU & Rx Medicines'}
            </h2>
            <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {sosMode ? 'Filtered to 24×7 cold-chain ICU essentials.' : 'Live pharmacy pricing with exact chemical salt lookup.'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            {sosMode && (
              <button type="button" onClick={() => setSosMode(false)} className="text-xs font-bold underline cursor-pointer" style={{ color: 'var(--urgent)' }}>
                Show all
              </button>
            )}
            <Link to="/search" className="text-xs font-semibold hover:underline" style={{ color: 'var(--brand)' }}>
              View all →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredMeds.map((m) => {
            const off = discountPercent(m.mrp, m.price);
            const inCart = cartItems.find((ci) => ci.medicineId === m.id);
            const img = getMedicineImage(m.category, m.coldChain);
            return (
              <Card key={m.id} hover className="h-full flex flex-col justify-between overflow-hidden">
                {/* Layer 1: Media + max 2 compact pills */}
                <Link to={`/medicine/${m.id}`} className="block group">
                  <div className="relative">
                    <SmartImage src={img} alt={m.brand} aspect="aspect-[16/10]" imgClassName="group-hover:scale-105" />
                    <div className="absolute top-2.5 left-2.5 flex gap-1.5">
                      <Badge tone={m.schedule === 'OTC' ? 'ok' : m.schedule === 'Schedule H1' ? 'urgent' : 'warn'}>
                        {m.schedule === 'Schedule H1' ? 'H1 Rx' : m.schedule === 'Schedule H' ? 'Rx' : 'OTC'}
                      </Badge>
                      {m.coldChain && <Badge tone="blue">2–8°C</Badge>}
                    </div>
                  </div>
                  {/* Layer 2: Title + Chemical Salt (1 line truncated) */}
                  <div className="p-5 pb-3 space-y-1">
                    <h3 className="text-sm font-bold leading-snug line-clamp-1">{m.brand}</h3>
                    <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>{m.salt}</p>
                  </div>
                </Link>

                {/* Layer 3: Price + MRP + % OFF + 1 primary button / stepper */}
                <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-2">
                  <div className="tabular-nums min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-base font-extrabold font-display">{formatINR(m.price)}</span>
                      {m.mrp > m.price && (
                        <span className="text-[11px] line-through" style={{ color: 'var(--text-muted)' }}>
                          {formatINR(m.mrp)}
                        </span>
                      )}
                    </div>
                    {off > 0 && (
                      <div className="text-[11px] font-semibold" style={{ color: 'var(--ok)' }}>
                        {off}% OFF
                      </div>
                    )}
                  </div>
                  {inCart ? (
                    <div className="inline-flex items-center rounded-xl border h-9 overflow-hidden shrink-0" style={{ borderColor: 'var(--brand)', background: 'var(--brand-soft)' }}>
                      <button type="button" onClick={() => updateQty(inCart.medicineId, inCart.storeId, inCart.qty - 1)} className="w-8 h-full flex items-center justify-center cursor-pointer" style={{ color: 'var(--brand)' }} aria-label="Decrease quantity">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-extrabold tabular-nums" style={{ color: 'var(--brand)' }}>{inCart.qty}</span>
                      <button type="button" onClick={() => updateQty(inCart.medicineId, inCart.storeId, inCart.qty + 1)} className="w-8 h-full flex items-center justify-center cursor-pointer" style={{ color: 'var(--brand)' }} aria-label="Increase quantity">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <Button size="sm" onClick={() => addQuick(m.id, m.brand)} className="shrink-0">
                      <Plus className="w-3.5 h-3.5" /> Add
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 4. Partner & Workspace Strip (Sleek 2-Card Bottom Banner) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <Badge tone="ok"><Handshake className="w-3.5 h-3.5" /> Partner Onboarding</Badge>
            <h2 className="text-xl font-extrabold">Partner With Us</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Connect your Form 20/21 Pharmacy or Hospital / Clinic ER desk. Once verified by Admin, your live stock and credit ledger activate automatically.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/register-partner">
              <Button>Register Pharmacy / Hospital <ArrowRight className="w-4 h-4" /></Button>
            </Link>
            <Link to="/register-partner?tab=track">
              <Button variant="outline">Track Application</Button>
            </Link>
          </div>
        </Card>

        <Card className="p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <Badge tone="violet">Demo Switcher</Badge>
            <h2 className="text-xl font-extrabold">Explore Role Portals</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Jump straight into any dedicated 240px sidebar workspace to test POS billing, ER indents, rider OTP handovers, or admin approvals.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { role: 'PATIENT' as const, label: 'Patient', route: '/search', Icon: User },
              { role: 'HOSPITAL' as const, label: 'Hospital ER', route: '/hospital', Icon: Building2 },
              { role: 'PHARMACY' as const, label: 'Pharmacy', route: '/pharmacy', Icon: Store },
              { role: 'RIDER' as const, label: 'Rider', route: '/rider', Icon: Bike },
              { role: 'ADMIN' as const, label: 'Admin', route: '/admin', Icon: ShieldCheck },
            ].map(({ role, label, route, Icon }) => (
              <button
                key={role}
                type="button"
                onClick={() => { switchRole(role, route); navigate(route); }}
                className="px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors hover:border-[var(--brand)] hover:text-[var(--brand)]"
                style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </div>
        </Card>
      </section>
    </div>
  );
}
