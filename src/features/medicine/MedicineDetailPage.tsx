import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, ShieldAlert, Sparkles, ThermometerSnowflake } from 'lucide-react';
import { toast } from 'sonner';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useCartStore } from '../../store/useCartStore';
import { discountPercent, formatDistance, formatINR } from '../../utils/format';
import { Badge, Button, Card } from '../../components/ui';

export default function MedicineDetailPage() {
  const { id } = useParams();
  const { medicines, stores } = useMediLinkStore();
  const { addItem } = useCartStore();
  const med = medicines.find((m) => m.id === id);

  if (!med) {
    return (
      <Card className="p-8 text-center max-w-md mx-auto space-y-3">
        <h1 className="text-lg font-bold">Medicine not found</h1>
        <Link to="/search"><Button>Back to Search</Button></Link>
      </Card>
    );
  }

  const substitutes = medicines.filter((m) => m.salt.toLowerCase() === med.salt.toLowerCase() && m.id !== med.id);
  const off = discountPercent(med.mrp, med.price);
  const availability = stores.map((st) => ({ store: st, inv: st.inventory.find((i) => i.medicineId === med.id) ?? null }));

  const addFrom = (medicineId: string, storeId: string, label: string, isSub = false) => {
    addItem({ medicineId, storeId, qty: 1, isSubstitute: isSub });
    toast.success(`Added ${label}`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <Link to="/search"><Button variant="outline" size="sm"><ArrowLeft className="w-3.5 h-3.5" /> Back to Search</Button></Link>

      <Card className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5">
        <div className="md:col-span-8 space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <Badge tone={med.schedule === 'OTC' ? 'ok' : 'warn'}>{med.schedule}</Badge>
            <Badge tone="neutral">{med.category}</Badge>
            {med.coldChain && <Badge tone="brand"><ThermometerSnowflake className="w-3 h-3" /> 2–8°C Cold-Chain</Badge>}
            {med.icuCritical && <Badge tone="urgent">ICU Critical</Badge>}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">{med.brand}</h1>
          <p className="text-sm font-semibold" style={{ color: 'var(--brand)' }}>{med.salt}</p>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{med.manufacturer} · {med.dosageForm} · {med.packSize}</p>
          <div className="rounded-xl p-3 text-xs border flex items-start gap-2" style={{ background: 'var(--warn-bg)', borderColor: 'var(--warn-border)', color: 'var(--warn)' }}>
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{med.storageNote}. {med.schedule !== 'OTC' ? 'Valid doctor prescription required at checkout.' : 'Available OTC without prescription.'}</span>
          </div>
        </div>
        <div className="md:col-span-4 rounded-2xl p-4 border flex flex-col justify-between gap-3" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
          <div className="tabular-nums">
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Best Price</div>
            <div className="text-3xl font-extrabold">{formatINR(med.price)}</div>
            <div className="text-xs flex items-center gap-2 mt-1">
              <span className="line-through" style={{ color: 'var(--text-muted)' }}>MRP {formatINR(med.mrp)}</span>
              {off > 0 && <Badge tone="ok">Save {off}%</Badge>}
            </div>
          </div>
          <Button size="lg" onClick={() => {
            const first = availability.find((a) => (a.inv?.qty ?? 0) > 0) ?? availability[0];
            addFrom(med.id, first.store.id, med.brand);
          }}><Plus className="w-4 h-4" /> Add to Cart</Button>
        </div>
      </Card>

      {/* Exact Salt Substitutes Table */}
      <Card className="p-5 space-y-3">
        <h2 className="text-base font-extrabold inline-flex items-center gap-1.5"><Sparkles className="w-4 h-4" style={{ color: 'var(--warn)' }} /> Exact Salt Substitutes ({substitutes.length})</h2>
        {substitutes.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>No other brands registered for this salt yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead><tr className="border-b" style={{ borderColor: 'var(--border-default)', color: 'var(--text-muted)' }}><th className="py-2 pr-3">Brand</th><th className="py-2 px-3">Manufacturer</th><th className="py-2 px-3">Price</th><th className="py-2 px-3">Diff</th><th className="py-2 pl-3 text-right">Action</th></tr></thead>
              <tbody>
                {substitutes.map((sub) => {
                  const diff = med.price - sub.price;
                  const best = stores.find((st) => (st.inventory.find((i) => i.medicineId === sub.id)?.qty ?? 0) > 0) ?? stores[0];
                  return (
                    <tr key={sub.id} className="border-b" style={{ borderColor: 'var(--border-default)' }}>
                      <td className="py-2.5 pr-3 font-bold"><Link to={`/medicine/${sub.id}`} className="hover:underline">{sub.brand}</Link></td>
                      <td className="py-2.5 px-3" style={{ color: 'var(--text-secondary)' }}>{sub.manufacturer}</td>
                      <td className="py-2.5 px-3 font-bold tabular-nums">{formatINR(sub.price)}</td>
                      <td className="py-2.5 px-3 tabular-nums" style={{ color: diff > 0 ? 'var(--ok)' : 'var(--text-muted)' }}>{diff > 0 ? `Save ${formatINR(diff)}` : `+${formatINR(-diff)}`}</td>
                      <td className="py-2.5 pl-3 text-right"><Button size="sm" variant="warn" onClick={() => addFrom(sub.id, best.id, sub.brand, true)}>Switch &amp; Add</Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Store Availability Matrix */}
      <Card className="p-5 space-y-3">
        <h2 className="text-base font-extrabold">Nearby Pharmacy Availability Matrix</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {availability.map(({ store, inv }) => {
            const qty = inv?.qty ?? 0;
            return (
              <div key={store.id} className="rounded-xl p-3.5 border flex items-center justify-between gap-2 text-xs" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
                <div>
                  <div className="font-bold">{store.name}</div>
                  <div className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>{formatDistance(store.distMeters)} · {store.etaMin}m · Batch {inv?.batchNo ?? '—'} · Exp {inv?.expiryDate ?? '—'}</div>
                </div>
                {qty > 0 ? <Button size="sm" onClick={() => addFrom(med.id, store.id, med.brand)}>Add ({qty})</Button> : <Badge tone="urgent">OOS</Badge>}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
