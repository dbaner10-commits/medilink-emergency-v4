import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Pill, Plus, ShieldCheck, Store, ThermometerSnowflake, Truck, User } from 'lucide-react';
import { toast } from 'sonner';
import { ORDER_STAGES } from '../../data/seed';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useCartStore } from '../../store/useCartStore';
import { useAuthStore } from '../../store/useAuthStore';
import { discountPercent, formatINR } from '../../utils/format';
import { Badge, Button, Card } from '../../components/ui';

export default function HomePage() {
  const navigate = useNavigate();
  const { medicines, stores, orders } = useMediLinkStore();
  const { addItem } = useCartStore();
  const { switchRole } = useAuthStore();

  const activeOrders = orders.filter((o) => o.status !== 'DELIVERED');
  const featuredOrder = activeOrders[0];
  const progress = featuredOrder ? Math.round((ORDER_STAGES.find((s) => s.key === featuredOrder.status)?.progress ?? 0.5) * 100) : 0;
  const featuredMeds = medicines.slice(0, 8);

  const addQuick = (medId: string, brand: string) => {
    const st = stores.find((x) => x.isOpen && (x.inventory.find((i) => i.medicineId === medId)?.qty ?? 0) > 0) ?? stores[0];
    addItem({ medicineId: medId, storeId: st.id, qty: 1, isSubstitute: false });
    toast.success(`Added ${brand} to cart`);
  };

  return (
    <div className="space-y-6">
      {/* Emergency Hero Banner */}
      <section className="ml-card rounded-3xl p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center" style={{ backgroundImage: 'radial-gradient(700px 320px at 90% 10%, rgba(10,79,98,0.1), transparent 65%)' }}>
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <Badge tone="ok"><span className="ml-live-dot" style={{ color: 'var(--ok)' }} /> Auto GPS Active</Badge>
            <Badge tone="warn">AI Salt-Match 100% Same Composition</Badge>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.06] tracking-tight">
            Emergency &amp; everyday medicines, delivered in 14 min.
          </h1>
          <p className="text-sm leading-relaxed max-w-xl" style={{ color: 'var(--text-secondary)' }}>
            Apollo/PharmEasy-grade storefront connected directly to 24×7 pharmacy batch inventory, Hospital ER indents, and OTP-verified cold-chain couriers.
          </p>
          <div className="flex flex-wrap gap-2">
            {['Meronem 1g', 'Augmentin 625 Duo', 'Adrenor 1mg IV', 'Lantus SoloStar', 'Dolo 650'].map((q) => (
              <button key={q} type="button" onClick={() => navigate(`/search?q=${encodeURIComponent(q)}`)} className="px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer hover:border-[var(--brand)]" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
                {q}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link to="/search"><Button size="lg">Search Live Stock <ArrowRight className="w-4 h-4" /></Button></Link>
            <Link to="/checkout"><Button variant="outline" size="lg">Upload Prescription</Button></Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative rounded-2xl overflow-hidden border aspect-[4/3]" style={{ borderColor: 'var(--border-default)' }}>
            <img src={`${import.meta.env.BASE_URL}images/medilink-hero.jpg`} alt="Cold-chain dispatch kit" className="w-full h-full object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
            <div className="absolute top-3 right-3 rounded-xl px-3 py-1.5 shadow-lg border" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
              <div className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Avg. Dispatch</div>
              <div className="text-sm font-extrabold tabular-nums" style={{ color: 'var(--ok)' }}>14 min</div>
            </div>
            <div className="absolute bottom-3 left-3 rounded-xl px-3 py-1.5 shadow-lg border flex items-center gap-2" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
              <ThermometerSnowflake className="w-4 h-4" style={{ color: 'var(--brand)' }} />
              <div className="text-xs font-bold">2–8°C Cold-Chain Ready</div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Delivery Strip */}
      {featuredOrder && (
        <Card className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone="ok"><span className="ml-live-dot" style={{ color: 'var(--ok)' }} /> Active Delivery</Badge>
              <strong className="font-mono" style={{ color: 'var(--brand)' }}>#{featuredOrder.id}</strong>
              <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>ETA <strong>{featuredOrder.etaMin} min</strong></span>
            </div>
            <div className="text-sm font-bold">{featuredOrder.items[0]?.brand} {featuredOrder.items.length > 1 ? `+${featuredOrder.items.length - 1} more` : ''} · OTP <span className="font-mono" style={{ color: 'var(--brand)' }}>{featuredOrder.otp}</span></div>
            <div className="h-2 rounded-full overflow-hidden max-w-md" style={{ background: 'var(--bg-subtle)' }}><div className="h-full rounded-full" style={{ width: `${progress}%`, background: 'var(--ok)' }} /></div>
          </div>
          <Link to={`/delivery/${featuredOrder.id}`}><Button>Track Live <ArrowRight className="w-4 h-4" /></Button></Link>
        </Card>
      )}

      {/* 4 Live KPIs */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Verified Pharmacies', value: stores.length, Icon: Store, color: 'var(--ok)' },
          { label: 'Live Medicines', value: medicines.length, Icon: Pill, color: 'var(--brand)' },
          { label: 'Active Deliveries', value: activeOrders.length, Icon: Truck, color: 'var(--warn)' },
          { label: 'ICU Critical SKUs', value: medicines.filter((m) => m.icuCritical).length, Icon: ShieldCheck, color: 'var(--urgent)' },
        ].map(({ label, value, Icon, color }) => (
          <Card key={label} className="p-4 flex items-center justify-between">
            <div><div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{label}</div><div className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-0.5">{value}</div></div>
            <Icon className="w-7 h-7 opacity-80" style={{ color }} />
          </Card>
        ))}
      </section>

      {/* Featured / Frequently Ordered Medicines */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold">Frequently Ordered ICU &amp; Rx Medicines</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Live pricing, MRP savings, and exact salt comparison.</p>
          </div>
          <Link to="/search" className="text-xs font-bold hover:underline" style={{ color: 'var(--brand)' }}>View all →</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {featuredMeds.map((m) => {
            const off = discountPercent(m.mrp, m.price);
            return (
              <Card key={m.id} hover className="p-4 flex flex-col justify-between gap-3">
                <Link to={`/medicine/${m.id}`} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={m.schedule === 'OTC' ? 'ok' : 'warn'}>{m.schedule}</Badge>
                    {off > 0 && <Badge tone="ok">{off}% OFF</Badge>}
                  </div>
                  <h3 className="text-sm font-bold leading-snug">{m.brand}</h3>
                  <p className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>{m.salt}</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{m.manufacturer} · {m.packSize}</p>
                </Link>
                <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'var(--border-default)' }}>
                  <div className="tabular-nums">
                    <span className="text-sm font-extrabold">{formatINR(m.price)}</span>
                    {m.mrp > m.price && <span className="text-[11px] line-through ml-1.5" style={{ color: 'var(--text-muted)' }}>{formatINR(m.mrp)}</span>}
                  </div>
                  <Button size="sm" onClick={() => addQuick(m.id, m.brand)}><Plus className="w-3.5 h-3.5" /> Add</Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 5 Role Quick Portals */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { role: 'PATIENT' as const, label: 'Patient Storefront', route: '/search', Icon: User },
          { role: 'HOSPITAL' as const, label: 'Hospital ER Portal', route: '/hospital', Icon: Building2 },
          { role: 'PHARMACY' as const, label: 'Pharmacy Owner POS', route: '/pharmacy', Icon: Store },
          { role: 'RIDER' as const, label: 'Delivery Rider', route: '/rider', Icon: Truck },
          { role: 'ADMIN' as const, label: 'System Admin', route: '/admin', Icon: ShieldCheck },
        ].map(({ role, label, route, Icon }) => (
          <button key={role} type="button" onClick={() => { switchRole(role, route); navigate(route); }} className="ml-card-hover rounded-2xl p-4 text-left flex items-center gap-3 cursor-pointer">
            <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}><Icon className="w-5 h-5" /></span>
            <div className="min-w-0">
              <div className="text-xs font-extrabold truncate">{label}</div>
              <div className="text-[11px]" style={{ color: 'var(--brand)' }}>Open workspace →</div>
            </div>
          </button>
        ))}
      </section>
    </div>
  );
}
