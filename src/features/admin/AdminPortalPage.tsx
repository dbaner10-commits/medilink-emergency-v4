import { useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, FileText, Search, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { TREND_DATA } from '../../data/seed';
import type { LicenseApp } from '../../types/models';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useAuthStore } from '../../store/useAuthStore';
import { formatINR, formatTimeAgo } from '../../utils/format';
import { Badge, Button, Card, Modal } from '../../components/ui';

export default function AdminPortalPage() {
  const { user } = useAuthStore();
  const { stores, medicines, orders, licenses, auditLogs, reviewLicense } = useMediLinkStore();
  const [inspect, setInspect] = useState<LicenseApp | null>(null);
  const [note, setNote] = useState('');
  const [auditQ, setAuditQ] = useState('');

  const stockData = useMemo(() => stores.map((s) => ({
    name: s.name.split(' ')[0],
    healthy: s.inventory.filter((i) => i.qty > i.reorderLevel).length,
    lowOrOut: s.inventory.filter((i) => i.qty <= i.reorderLevel).length,
  })), [stores]);

  const filteredAudit = useMemo(() => {
    const q = auditQ.trim().toLowerCase();
    return q ? auditLogs.filter((a) => `${a.actor} ${a.action} ${a.target}`.toLowerCase().includes(q)) : auditLogs;
  }, [auditLogs, auditQ]);

  const decide = (status: 'APPROVED' | 'REJECTED') => {
    if (!inspect) return;
    reviewLicense(inspect.id, status, note, user?.name ?? 'Admin');
    toast[status === 'APPROVED' ? 'success' : 'info'](`${inspect.pharmacyName} → ${status}`);
    setInspect(null);
    setNote('');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          ['Live Pharmacies', stores.length, 'var(--ok)'],
          ['Pending Licenses', licenses.filter((l) => l.status === 'PENDING').length, 'var(--warn)'],
          ['Global Medicines', medicines.length, 'var(--brand)'],
          ['Orders Tracked', orders.length, 'var(--urgent)'],
        ].map(([l, v, c]) => <Card key={l as string} className="p-4"><div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{l}</div><div className="text-3xl font-extrabold tabular-nums mt-1" style={{ color: c as string }}>{v}</div></Card>)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-2.5">
          <h2 className="text-sm font-extrabold">Emergency Orders &amp; Salt Substitutes</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={TREND_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Area type="monotone" dataKey="orders" name="Emergency Orders" stroke="#0A4F62" fill="rgba(10,79,98,0.16)" strokeWidth={2.5} isAnimationActive={false} />
                <Area type="monotone" dataKey="saltSubs" name="Salt Substitutes" stroke="#A65107" fill="rgba(166,81,7,0.14)" strokeWidth={2.5} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5 space-y-2.5">
          <h2 className="text-sm font-extrabold">Stock Health by Pharmacy</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Bar dataKey="healthy" name="Healthy Stock" fill="#0E7A3B" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="lowOrOut" name="Low / Out of Stock" fill="#B42318" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="p-5 space-y-3">
        <h2 className="text-base font-extrabold">Form 20/21 License Verification Queue</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {licenses.map((l) => (
            <div key={l.id} className="rounded-xl p-4 border space-y-2 text-xs" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
              <div className="flex justify-between gap-2"><strong>{l.pharmacyName}</strong><Badge tone={l.status === 'APPROVED' ? 'ok' : l.status === 'REJECTED' ? 'urgent' : 'warn'}>{l.status}</Badge></div>
              <div className="font-mono" style={{ color: 'var(--text-secondary)' }}>{l.form20No} / {l.form21No}</div>
              <Button variant="outline" size="sm" className="w-full" onClick={() => { setInspect(l); setNote(l.reviewNote ?? ''); }}><FileText className="w-3.5 h-3.5" /> Inspect</Button>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-extrabold">Global Salt Catalog ({medicines.length})</h2>
          <div className="max-h-64 overflow-y-auto space-y-1.5 text-xs">
            {medicines.map((m) => (
              <div key={m.id} className="flex justify-between items-center py-1.5 border-b" style={{ borderColor: 'var(--border-default)' }}>
                <div><strong>{m.brand}</strong> {m.addedByStoreId && <Badge tone="brand">Pharmacy-Added</Badge>}<div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{m.salt}</div></div>
                <span className="font-bold tabular-nums">{formatINR(m.price)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold">Audit Log ({filteredAudit.length})</h2>
            <div className="relative"><Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} /><input value={auditQ} onChange={(e) => setAuditQ(e.target.value)} placeholder="Filter logs…" className="h-8 pl-8 pr-2 rounded-lg text-xs ml-input w-40" /></div>
          </div>
          <div className="max-h-64 overflow-y-auto space-y-1.5 text-xs">
            {filteredAudit.map((a) => (
              <div key={a.id} className="rounded-lg p-2 border" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
                <div className="flex justify-between"><strong>{a.action}</strong><span style={{ color: 'var(--text-muted)' }}>{formatTimeAgo(a.timestamp)}</span></div>
                <div style={{ color: 'var(--text-secondary)' }}>{a.actor} ({a.role}) · {a.target}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Modal open={Boolean(inspect)} onClose={() => setInspect(null)} title="Inspect License Application" subtitle={inspect?.pharmacyName}>
        {inspect && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl p-3 border space-y-1" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
              <div><strong>Owner:</strong> {inspect.ownerName} ({inspect.mobile})</div>
              <div><strong>Form 20:</strong> <span className="font-mono">{inspect.form20No}</span></div>
              <div><strong>Form 21:</strong> <span className="font-mono">{inspect.form21No}</span></div>
              <div><strong>Address:</strong> {inspect.address}</div>
            </div>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Review note…" className="w-full p-2.5 rounded-xl ml-input" />
            <div className="flex justify-end gap-2">
              <Button variant="urgent" onClick={() => decide('REJECTED')}><XCircle className="w-3.5 h-3.5" /> Reject</Button>
              <Button variant="ok" onClick={() => decide('APPROVED')}><CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Activate</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
