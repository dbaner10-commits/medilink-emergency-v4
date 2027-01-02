import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Plus, Siren, Trash2, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { AVG_DISPATCH_MIN } from '../../data/seed';
import type { IndentUrgency } from '../../types/models';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useAuthStore } from '../../store/useAuthStore';
import { formatINR } from '../../utils/format';
import { Badge, Button, Card } from '../../components/ui';

export default function HospitalPortalPage() {
  const { user } = useAuthStore();
  const { hospitals, medicines, indents, orders, createIndent } = useMediLinkStore();
  const [ward, setWard] = useState('ICU Ward 3');
  const [bedNo, setBedNo] = useState('ICU-07');
  const [urgency, setUrgency] = useState<IndentUrgency>('STAT');
  const [items, setItems] = useState<{ medicineId: string; qty: number }[]>([{ medicineId: medicines[0]?.id ?? 'm01', qty: 2 }]);

  const activeHospital = hospitals.find((h) => h.id === user?.hospitalId) ?? hospitals[0];
  const creditUsed = activeHospital?.creditUsed ?? 0;
  const creditLimit = activeHospital?.creditLimit ?? 300000;
  const pct = Math.min(100, Math.round((creditUsed / Math.max(1, creditLimit)) * 100));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const ind = createIndent({
      ward,
      bedNo,
      doctorName: user?.name ?? activeHospital?.medicalDirector ?? 'Dr. Ananya Rao',
      urgency,
      items,
      userId: user?.id ?? 'usr-hospital',
      hospitalId: activeHospital?.id,
    });
    toast.success(ind.linkedOrderId ? `STAT Indent #${ind.id} dispatched as #${ind.linkedOrderId}` : `Indent #${ind.id} queued`);
  };

  return (
    <div className="space-y-5">
      {activeHospital && (
        <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0" style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}>
              <Building2 className="w-5 h-5" />
            </span>
            <div>
              <div className="text-sm font-extrabold flex flex-wrap items-center gap-2">
                {activeHospital.name}
                <Badge tone="ok">{activeHospital.type}</Badge>
                <Badge tone="brand">{activeHospital.icuBeds} ICU Beds</Badge>
              </div>
              <div className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
                {activeHospital.regNo} · {activeHospital.pincode} · {activeHospital.address}
              </div>
            </div>
          </div>
          <Badge tone={activeHospital.is24x7 ? 'ok' : 'neutral'}>{activeHospital.is24x7 ? '24×7 ER Active' : 'Day Clinic'}</Badge>
        </Card>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          ['STAT Indents', indents.filter((i) => i.urgency === 'STAT').length, 'var(--urgent)'],
          ['Active Deliveries', orders.filter((o) => o.status !== 'DELIVERED').length, 'var(--ok)'],
          ['Credit Utilized', formatINR(creditUsed), 'var(--brand)'],
          ['Avg Dispatch Time', `${AVG_DISPATCH_MIN} min`, 'var(--warn)'],
        ].map(([l, v, c]) => (
          <Card key={l as string} className="p-4">
            <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{l}</div>
            <div className="text-2xl font-extrabold font-display tabular-nums mt-1" style={{ color: c as string }}>{v}</div>
          </Card>
        ))}
      </div>

      <Card className="p-4 space-y-1.5 text-xs">
        <div className="flex justify-between font-bold">
          <span>Hospital Credit Ledger ({activeHospital?.name})</span>
          <span className="tabular-nums">{formatINR(creditUsed)} / {formatINR(creditLimit)} ({pct}%)</span>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: 'var(--brand)' }} />
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <Card className="lg:col-span-5 p-5 space-y-3">
          <h2 className="text-base font-extrabold inline-flex items-center gap-1.5">
            <Siren className="w-4 h-4" style={{ color: 'var(--urgent)' }} /> Multi-Item Ward Indent
          </h2>
          <form onSubmit={submit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <select value={ward} onChange={(e) => setWard(e.target.value)} className="h-9 px-2 rounded-lg ml-input">
                {['ICU Ward 3', 'Trauma Bay 1', 'NICU', 'ER Bay 2'].map((w) => <option key={w}>{w}</option>)}
              </select>
              <input value={bedNo} onChange={(e) => setBedNo(e.target.value)} placeholder="Bed No." className="h-9 px-2 rounded-lg ml-input" />
            </div>
            <select value={urgency} onChange={(e) => setUrgency(e.target.value as IndentUrgency)} className="w-full h-9 px-2 rounded-lg ml-input">
              <option value="STAT">STAT (Emergency)</option>
              <option value="URGENT">URGENT</option>
              <option value="ROUTINE">ROUTINE</option>
            </select>
            {items.map((it, idx) => (
              <div key={idx} className="flex gap-2">
                <select value={it.medicineId} onChange={(e) => { const n = [...items]; n[idx].medicineId = e.target.value; setItems(n); }} className="flex-1 h-9 px-2 rounded-lg ml-input">
                  {medicines.map((m) => <option key={m.id} value={m.id}>{m.brand}</option>)}
                </select>
                <input type="number" min={1} value={it.qty} onChange={(e) => { const n = [...items]; n[idx].qty = Math.max(1, Number(e.target.value) || 1); setItems(n); }} className="w-16 h-9 px-2 rounded-lg ml-input tabular-nums" />
                {items.length > 1 && <Button variant="ghost" size="sm" onClick={() => setItems(items.filter((_, i) => i !== idx))}><Trash2 className="w-3.5 h-3.5" /></Button>}
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => setItems([...items, { medicineId: medicines[0].id, qty: 1 }])}>
              <Plus className="w-3.5 h-3.5" /> Add Medicine
            </Button>
            <Button type="submit" className="w-full">Auto-Match &amp; Dispatch Credit Order</Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-5 space-y-3">
          <h2 className="text-base font-extrabold">Active Ward Indents</h2>
          {indents.map((ind) => (
            <div key={ind.id} className="rounded-xl p-3.5 border flex flex-wrap items-center justify-between gap-2 text-xs" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
              <div>
                <div className="flex gap-2 items-center">
                  <strong className="font-mono">{ind.id}</strong>
                  <Badge tone={ind.urgency === 'STAT' ? 'urgent' : ind.urgency === 'URGENT' ? 'warn' : 'neutral'}>{ind.urgency}</Badge>
                  <Badge tone="ok">{ind.status}</Badge>
                </div>
                <div className="font-bold mt-0.5">{ind.items.map((x) => `${medicines.find((m) => m.id === x.medicineId)?.brand ?? x.medicineId}×${x.qty}`).join(', ')}</div>
                <div style={{ color: 'var(--text-secondary)' }}>{ind.ward} · Bed {ind.bedNo} · {ind.doctorName}</div>
              </div>
              {ind.linkedOrderId && <Link to={`/delivery/${ind.linkedOrderId}`}><Button size="sm"><Truck className="w-3.5 h-3.5" /> Track</Button></Link>}
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
