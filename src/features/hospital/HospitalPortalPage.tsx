import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Plus, Siren, Trash2, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { AVG_DISPATCH_MIN } from '../../data/seed';
import type { IndentUrgency } from '../../types/models';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useAuthStore } from '../../store/useAuthStore';
import { formatINR } from '../../utils/format';
import { Badge, Button, Card, Drawer } from '../../components/ui';

export default function HospitalPortalPage() {
  const { user } = useAuthStore();
  const { hospitals, medicines, indents, orders, createIndent } = useMediLinkStore();
  const [indentOpen, setIndentOpen] = useState(false);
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
      ward, bedNo,
      doctorName: user?.name ?? activeHospital?.medicalDirector ?? 'Dr. Ananya Rao',
      urgency, items,
      userId: user?.id ?? 'usr-hospital',
      hospitalId: activeHospital?.id,
    });
    setIndentOpen(false);
    toast.success(ind.linkedOrderId ? `STAT Indent #${ind.id} dispatched as #${ind.linkedOrderId}` : `Indent #${ind.id} queued`);
  };

  return (
    <div className="space-y-6 ml-animate-in">
      {/* Hospital Header Card */}
      {activeHospital && (
        <Card className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: 'var(--blue-bg)', color: 'var(--blue)' }}>
              <Building2 className="w-5 h-5" />
            </span>
            <div>
              <div className="text-base font-extrabold flex flex-wrap items-center gap-2">
                {activeHospital.name}
                <Badge tone="blue">{activeHospital.type}</Badge>
                <Badge tone="ok">{activeHospital.icuBeds} ICU Beds</Badge>
              </div>
              <div className="text-xs font-mono mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {activeHospital.regNo} · {activeHospital.pincode} · {activeHospital.address}
              </div>
            </div>
          </div>
          <Button size="lg" variant="urgent" onClick={() => setIndentOpen(true)}>
            <Siren className="w-4 h-4" /> New STAT Ward Indent
          </Button>
        </Card>
      )}

      {/* Clean KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ['STAT Indents', indents.filter((i) => i.urgency === 'STAT').length, 'var(--urgent)'],
          ['Active Deliveries', orders.filter((o) => o.status !== 'DELIVERED').length, 'var(--ok)'],
          ['Credit Utilized', formatINR(creditUsed), 'var(--blue)'],
          ['Avg Dispatch Time', `${AVG_DISPATCH_MIN} min`, 'var(--orange)'],
        ].map(([l, v, c]) => (
          <Card key={l as string} className="p-5">
            <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{l}</div>
            <div className="text-2xl sm:text-3xl font-extrabold font-display tabular-nums mt-1" style={{ color: c as string }}>{v}</div>
          </Card>
        ))}
      </div>

      {/* Credit Usage Bar */}
      <Card className="p-5 space-y-2 text-xs">
        <div className="flex justify-between font-bold">
          <span>ER Credit Ledger · {activeHospital?.name}</span>
          <span className="tabular-nums">{formatINR(creditUsed)} / {formatINR(creditLimit)} ({pct}%)</span>
        </div>
        <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
          <div className="h-full rounded-full transition-all ml-cta-gradient" style={{ width: `${pct}%` }} />
        </div>
      </Card>

      {/* Active Ward Indents Table */}
      <Card className="p-6 space-y-4">
        <h2 className="text-base font-extrabold">Active Ward Indents</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--border-default)', color: 'var(--text-muted)' }}>
                <th className="py-2.5 pr-3">Indent ID</th>
                <th className="py-2.5 px-3">Ward / Bed</th>
                <th className="py-2.5 px-3">Medicines</th>
                <th className="py-2.5 px-3">Urgency</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {indents.map((ind) => (
                <tr key={ind.id} className="border-b" style={{ borderColor: 'var(--border-default)' }}>
                  <td className="py-3 pr-3 font-mono font-bold">{ind.id}</td>
                  <td className="py-3 px-3">{ind.ward} · Bed {ind.bedNo}</td>
                  <td className="py-3 px-3 font-semibold">{ind.items.map((x) => `${medicines.find((m) => m.id === x.medicineId)?.brand ?? x.medicineId} × ${x.qty}`).join(', ')}</td>
                  <td className="py-3 px-3"><Badge tone={ind.urgency === 'STAT' ? 'urgent' : ind.urgency === 'URGENT' ? 'warn' : 'neutral'}>{ind.urgency}</Badge></td>
                  <td className="py-3 px-3"><Badge tone={ind.status === 'FULFILLED' ? 'ok' : 'blue'}>{ind.status}</Badge></td>
                  <td className="py-3 pl-3 text-right">
                    {ind.linkedOrderId ? (
                      <Link to={`/delivery/${ind.linkedOrderId}`}><Button size="sm"><Truck className="w-3.5 h-3.5" /> Track Live</Button></Link>
                    ) : (
                      <span style={{ color: 'var(--text-muted)' }}>Queued</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Slide-Over New STAT Ward Indent Drawer */}
      <Drawer
        open={indentOpen}
        onClose={() => setIndentOpen(false)}
        title="New STAT Ward Indent"
        subtitle="Auto-matches nearest pharmacy stock & dispatches on hospital credit"
      >
        <form onSubmit={submit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Ward</label>
              <select value={ward} onChange={(e) => setWard(e.target.value)} className="w-full h-10 px-3 rounded-xl ml-input">
                {['ICU Ward 3', 'Trauma Bay 1', 'NICU', 'ER Bay 2'].map((w) => <option key={w}>{w}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Bed No.</label>
              <input value={bedNo} onChange={(e) => setBedNo(e.target.value)} className="w-full h-10 px-3 rounded-xl ml-input" />
            </div>
          </div>
          <div>
            <label className="font-semibold block mb-1">Urgency</label>
            <select value={urgency} onChange={(e) => setUrgency(e.target.value as IndentUrgency)} className="w-full h-10 px-3 rounded-xl ml-input">
              <option value="STAT">STAT (Emergency)</option>
              <option value="URGENT">URGENT</option>
              <option value="ROUTINE">ROUTINE</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="font-semibold block">Medicines</label>
            {items.map((it, idx) => (
              <div key={idx} className="flex gap-2">
                <select value={it.medicineId} onChange={(e) => { const n = [...items]; n[idx].medicineId = e.target.value; setItems(n); }} className="flex-1 h-10 px-2 rounded-xl ml-input">
                  {medicines.map((m) => <option key={m.id} value={m.id}>{m.brand}</option>)}
                </select>
                <input type="number" min={1} value={it.qty} onChange={(e) => { const n = [...items]; n[idx].qty = Math.max(1, Number(e.target.value) || 1); setItems(n); }} className="w-16 h-10 px-2 rounded-xl ml-input tabular-nums" />
                {items.length > 1 && <Button variant="ghost" size="sm" onClick={() => setItems(items.filter((_, i) => i !== idx))}><Trash2 className="w-3.5 h-3.5" /></Button>}
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => setItems([...items, { medicineId: medicines[0].id, qty: 1 }])}>
              <Plus className="w-3.5 h-3.5" /> Add Medicine
            </Button>
          </div>
          <Button type="submit" size="lg" variant="urgent" className="w-full">
            Auto-Match &amp; Dispatch Credit Order
          </Button>
        </form>
      </Drawer>
    </div>
  );
}
