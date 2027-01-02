import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, Clock, Home, Plus, ShieldAlert, Sparkles, ThermometerSnowflake } from 'lucide-react';
import { toast } from 'sonner';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useCartStore } from '../../store/useCartStore';
import { getMedicineImage } from '../../utils/media';
import { discountPercent, formatDistance, formatINR } from '../../utils/format';
import { Badge, Button, Card, SmartImage } from '../../components/ui';

export default function MedicineDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { medicines, stores, createHold } = useMediLinkStore();
  const { addItem } = useCartStore();
  const med = medicines.find((m) => m.id === id);

  if (!med) {
    return (
      <Card className="p-10 text-center max-w-md mx-auto space-y-3">
        <h1 className="text-lg font-bold">Medicine not found</h1>
        <Link to="/search"><Button>Back to Search</Button></Link>
      </Card>
    );
  }

  const substitutes = medicines.filter((m) => m.salt.toLowerCase() === med.salt.toLowerCase() && m.id !== med.id);
  const off = discountPercent(med.mrp, med.price);
  const availability = stores.map((st) => ({ store: st, inv: st.inventory.find((i) => i.medicineId === med.id) ?? null }));
  const firstAvail = availability.find((a) => (a.inv?.qty ?? 0) > 0) ?? availability[0];

  const addFrom = (medicineId: string, storeId: string, label: string, isSub = false) => {
    addItem({ medicineId, storeId, qty: 1, isSubstitute: isSub });
    toast.success(`Added ${label}`);
  };

  return (
    <div className="space-y-8 ml-animate-in">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
        <Link to="/" className="inline-flex items-center gap-1 hover:underline"><Home className="w-3.5 h-3.5" /> Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link to={`/search?q=${encodeURIComponent(med.category)}`} className="hover:underline">{med.category}</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{med.brand}</span>
      </nav>

      {/* 2-Column Hero */}
      <Card className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5">
          <div className="rounded-2xl overflow-hidden border" style={{ borderColor: 'var(--border-default)' }}>
            <SmartImage src={getMedicineImage(med.category, med.coldChain)} alt={med.brand} aspect="aspect-[4/3]" />
          </div>
        </div>
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Badge tone={med.schedule === 'OTC' ? 'ok' : med.schedule === 'Schedule H1' ? 'urgent' : 'warn'}>{med.schedule}</Badge>
              {med.coldChain && <Badge tone="blue"><ThermometerSnowflake className="w-3 h-3" /> 2–8°C Cold-Chain</Badge>}
              {med.icuCritical && <Badge tone="urgent">ICU Critical</Badge>}
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{med.brand}</h1>
            <p className="text-sm font-semibold" style={{ color: 'var(--violet)' }}>{med.salt}</p>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {med.manufacturer} · {med.dosageForm} · {med.packSize}
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3 tabular-nums">
            <span className="text-3xl sm:text-4xl font-extrabold font-display">{formatINR(med.price)}</span>
            {med.mrp > med.price && (
              <>
                <span className="text-sm line-through pb-1" style={{ color: 'var(--text-muted)' }}>MRP {formatINR(med.mrp)}</span>
                <Badge tone="ok" className="mb-1">Save {off}%</Badge>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button size="lg" onClick={() => addFrom(med.id, firstAvail.store.id, med.brand)}>
              <Plus className="w-4 h-4" /> Add to Cart
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => {
                const h = createHold(firstAvail.store.id, med.id, 1);
                if (!h) { toast.error('Out of stock at nearest store'); return; }
                toast.success(`15-min Hold #${h.id} locked at ${firstAvail.store.name}`);
                navigate('/orders');
              }}
            >
              <Clock className="w-4 h-4" style={{ color: 'var(--warn)' }} /> Hold 15 Min
            </Button>
          </div>

          <div className="rounded-xl p-3.5 text-xs border flex items-start gap-2" style={{ background: 'var(--warn-bg)', borderColor: 'var(--warn-border)', color: 'var(--warn)' }}>
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{med.storageNote}. {med.schedule !== 'OTC' ? 'Valid prescription required at checkout.' : 'Available OTC without prescription.'}</span>
          </div>
        </div>
      </Card>

      {/* Exact Salt Substitutes Cards */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4" style={{ color: 'var(--violet)' }} />
          <h2 className="text-xl font-extrabold">Exact Salt Substitutes ({substitutes.length})</h2>
        </div>
        {substitutes.length === 0 ? (
          <Card className="p-6 text-xs" style={{ color: 'var(--text-secondary)' }}>
            No other brands registered for this chemical salt yet.
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {substitutes.map((sub) => {
              const diff = med.price - sub.price;
              const best = stores.find((st) => (st.inventory.find((i) => i.medicineId === sub.id)?.qty ?? 0) > 0) ?? stores[0];
              return (
                <Card key={sub.id} hover className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="violet">Same Salt</Badge>
                      {diff > 0 && <Badge tone="ok">Save {formatINR(diff)}</Badge>}
                    </div>
                    <Link to={`/medicine/${sub.id}`} className="text-sm font-bold hover:underline block pt-1">{sub.brand}</Link>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{sub.manufacturer} · {sub.packSize}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-lg font-extrabold font-display tabular-nums">{formatINR(sub.price)}</span>
                    <Button size="sm" variant="violet" onClick={() => addFrom(sub.id, best.id, sub.brand, true)}>
                      Switch &amp; Add
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Nearby Pharmacy Stock Rows */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold">Nearby Pharmacy Stock</h2>
        <div className="space-y-2.5">
          {availability.map(({ store, inv }) => {
            const qty = inv?.qty ?? 0;
            return (
              <Card key={store.id} className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5">
                  <div className="text-sm font-bold">{store.name}</div>
                  <div className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    {formatDistance(store.distMeters)} · {store.etaMin} min ETA · Batch <span className="font-mono">{inv?.batchNo ?? '—'}</span> · Exp {inv?.expiryDate ?? '—'}
                  </div>
                </div>
                {qty > 0 ? (
                  <Button size="sm" onClick={() => addFrom(med.id, store.id, med.brand)}>Add ({qty} left)</Button>
                ) : (
                  <Badge tone="urgent">Out of Stock</Badge>
                )}
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
