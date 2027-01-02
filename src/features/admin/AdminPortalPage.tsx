import { useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, Building2, CheckCircle2, Database, FileText, History, Search, ShieldCheck, Store, ThermometerSnowflake, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { TREND_DATA } from '../../data/seed';
import type { PartnerApplication } from '../../types/models';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useAuthStore } from '../../store/useAuthStore';
import { formatINR, formatTimeAgo } from '../../utils/format';
import { Badge, Button, Card, Drawer } from '../../components/ui';

type AdminTab = 'OVERVIEW' | 'REQUESTS' | 'CATALOG' | 'AUDIT';

export default function AdminPortalPage() {
  const { user } = useAuthStore();
  const { stores, hospitals, medicines, orders, applications, auditLogs, reviewPartnerApplication } = useMediLinkStore();
  const [tab, setTab] = useState<AdminTab>('OVERVIEW');
  const [filterTab, setFilterTab] = useState<'ALL' | 'PHARMACY' | 'HOSPITAL'>('ALL');
  const [inspect, setInspect] = useState<PartnerApplication | null>(null);
  const [note, setNote] = useState('');
  const [creditInput, setCreditInput] = useState('200000');
  const [auditQ, setAuditQ] = useState('');

  const stockData = useMemo(
    () => stores.map((s) => ({
      name: s.name.split(' ')[0],
      healthy: s.inventory.filter((i) => i.qty > i.reorderLevel).length,
      lowOrOut: s.inventory.filter((i) => i.qty <= i.reorderLevel).length,
    })),
    [stores]
  );

  const filteredApps = useMemo(
    () => applications.filter((a) => filterTab === 'ALL' || a.entityType === filterTab),
    [applications, filterTab]
  );

  const pendingAll = applications.filter((a) => a.status === 'PENDING').length;
  const pendingPharm = applications.filter((a) => a.status === 'PENDING' && a.entityType === 'PHARMACY').length;
  const pendingHosp = applications.filter((a) => a.status === 'PENDING' && a.entityType === 'HOSPITAL').length;

  const filteredAudit = useMemo(() => {
    const q = auditQ.trim().toLowerCase();
    return q ? auditLogs.filter((a) => `${a.actor} ${a.action} ${a.target}`.toLowerCase().includes(q)) : auditLogs;
  }, [auditLogs, auditQ]);

  const openInspect = (app: PartnerApplication) => {
    setInspect(app);
    setNote(app.reviewNote ?? '');
    setCreditInput(String(app.requestedCreditLimit ?? 200000));
  };

  const decide = (decision: 'APPROVED' | 'REJECTED') => {
    if (!inspect) return;
    const creditOverride = inspect.entityType === 'HOSPITAL' ? Math.max(10000, Number(creditInput) || 200000) : undefined;
    const res = reviewPartnerApplication(inspect.id, decision, note, user?.name ?? 'Admin', creditOverride);
    if (!res) return;
    if (decision === 'APPROVED') toast.success(`${inspect.orgName} approved & live! Mobile ${inspect.mobile} enabled for OTP login.`);
    else toast.info(`${inspect.orgName} rejected.`);
    setInspect(null);
    setNote('');
  };

  return (
    <div className="space-y-6 ml-animate-in">
      {/* Focused Admin Tabs */}
      <div className="inline-flex p-1 rounded-2xl border overflow-x-auto max-w-full no-scrollbar" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
        {([
          ['OVERVIEW', 'Overview Analytics', BarChart3, 0],
          ['REQUESTS', 'Partner Requests', ShieldCheck, pendingAll],
          ['CATALOG', 'Global Salt Catalog', Database, 0],
          ['AUDIT', 'Audit Trail', History, 0],
        ] as const).map(([k, lbl, Icon, count]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            style={{
              background: tab === k ? 'var(--bg-surface)' : 'transparent',
              color: tab === k ? 'var(--violet)' : 'var(--text-secondary)',
              boxShadow: tab === k ? 'var(--shadow-card)' : undefined,
            }}
          >
            <Icon className="w-3.5 h-3.5" /> {lbl}
            {count > 0 && <span className="px-1.5 rounded-full text-[10px] font-extrabold text-white tabular-nums" style={{ background: 'var(--warn)' }}>{count}</span>}
          </button>
        ))}
      </div>

      {tab === 'OVERVIEW' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['Live Pharmacies', stores.length, 'var(--ok)'],
              ['Verified Hospitals', hospitals.length, 'var(--blue)'],
              ['Pending Requests', pendingAll, 'var(--warn)'],
              ['Orders Tracked', orders.length, 'var(--violet)'],
            ].map(([l, v, c]) => (
              <Card key={l as string} className="p-5">
                <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{l}</div>
                <div className="text-3xl font-extrabold font-display tabular-nums mt-1" style={{ color: c as string }}>{v}</div>
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="p-6 space-y-3">
              <h2 className="text-sm font-extrabold">Emergency Orders &amp; Salt Substitutes</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={TREND_DATA}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '12px', fontSize: '12px' }} />
                    <Area type="monotone" dataKey="orders" name="Emergency Orders" stroke="#4F46E5" fill="rgba(79,70,229,0.14)" strokeWidth={2.5} isAnimationActive={false} />
                    <Area type="monotone" dataKey="saltSubs" name="Salt Substitutes" stroke="#7C3AED" fill="rgba(124,58,237,0.14)" strokeWidth={2.5} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="p-6 space-y-3">
              <h2 className="text-sm font-extrabold">Stock Health by Pharmacy</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stockData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '12px', fontSize: '12px' }} />
                    <Bar dataKey="healthy" name="Healthy Stock" fill="#059669" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey="lowOrOut" name="Low / Out of Stock" fill="#DC2626" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'REQUESTS' && (
        <Card className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold">Partner Onboarding Requests</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Review Form 20/21 or Clinical Est. / NABH applications.</p>
            </div>
            <div className="inline-flex p-1 rounded-2xl border" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
              {[['ALL', 'All', pendingAll], ['PHARMACY', 'Pharmacies', pendingPharm], ['HOSPITAL', 'Hospitals', pendingHosp]].map(([k, lbl, pend]) => (
                <button key={k as string} type="button" onClick={() => setFilterTab(k as 'ALL' | 'PHARMACY' | 'HOSPITAL')} className="px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer" style={{ background: filterTab === k ? 'var(--bg-surface)' : 'transparent', color: filterTab === k ? 'var(--brand)' : 'var(--text-secondary)' }}>
                  {lbl as string}
                  {(pend as number) > 0 && <span className="px-1.5 rounded-full text-[10px] text-white tabular-nums" style={{ background: 'var(--warn)' }}>{pend as number}</span>}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredApps.map((app) => (
              <div key={app.id} className="rounded-2xl p-5 border space-y-3 text-xs flex flex-col justify-between" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <Badge tone={app.entityType === 'HOSPITAL' ? 'blue' : 'brand'}>
                      {app.entityType === 'HOSPITAL' ? <Building2 className="w-3 h-3" /> : <Store className="w-3 h-3" />}
                      {app.entityType === 'HOSPITAL' ? 'Hospital' : 'Pharmacy'}
                    </Badge>
                    <Badge tone={app.status === 'APPROVED' ? 'ok' : app.status === 'REJECTED' ? 'urgent' : 'warn'}>{app.status}</Badge>
                  </div>
                  <div className="text-sm font-extrabold">{app.orgName}</div>
                  <div className="font-mono text-[11px]" style={{ color: 'var(--brand)' }}>{app.id}</div>
                  <div style={{ color: 'var(--text-secondary)' }}>{app.ownerOrDirectorName} · <span className="font-mono">{app.mobile}</span></div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{formatTimeAgo(app.submittedAt)}</span>
                  <Button variant="outline" size="sm" onClick={() => openInspect(app)}><FileText className="w-3.5 h-3.5" /> Review</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'CATALOG' && (
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-extrabold">Global Salt Catalog ({medicines.length})</h2>
          <div className="divide-y text-xs" style={{ borderColor: 'var(--border-default)' }}>
            {medicines.map((m) => (
              <div key={m.id} className="flex justify-between items-center py-3">
                <div>
                  <strong className="text-sm">{m.brand}</strong> {m.addedByStoreId && <Badge tone="violet">Pharmacy-Added</Badge>}
                  <div style={{ color: 'var(--text-secondary)' }}>{m.salt} · {m.manufacturer}</div>
                </div>
                <span className="font-bold tabular-nums">{formatINR(m.price)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'AUDIT' && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold">Audit Trail ({filteredAudit.length})</h2>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
              <input value={auditQ} onChange={(e) => setAuditQ(e.target.value)} placeholder="Filter logs…" className="h-9 pl-9 pr-3 rounded-xl text-xs ml-input w-52" />
            </div>
          </div>
          <div className="space-y-2 text-xs">
            {filteredAudit.map((a) => (
              <div key={a.id} className="rounded-xl p-3.5 border" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
                <div className="flex justify-between"><strong>{a.action}</strong><span style={{ color: 'var(--text-muted)' }}>{formatTimeAgo(a.timestamp)}</span></div>
                <div style={{ color: 'var(--text-secondary)' }}>{a.actor} ({a.role}) · {a.target}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Slide-Over Review Drawer */}
      <Drawer
        open={Boolean(inspect)}
        onClose={() => setInspect(null)}
        title={`Review ${inspect?.entityType === 'HOSPITAL' ? 'Hospital' : 'Pharmacy'}`}
        subtitle={inspect ? `${inspect.orgName} · ${inspect.id}` : undefined}
        widthClass="max-w-lg"
      >
        {inspect && (
          <div className="space-y-4 text-xs">
            <div className="rounded-2xl p-4 border space-y-2" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
              <div><strong>Applicant:</strong> {inspect.ownerOrDirectorName}</div>
              <div><strong>Mobile:</strong> <span className="font-mono">{inspect.mobile}</span></div>
              <div><strong>Email:</strong> {inspect.email}</div>
              <div><strong>Address:</strong> {inspect.address} ({inspect.pincode})</div>
              {inspect.entityType === 'PHARMACY' ? (
                <>
                  <div><strong>Drug License:</strong> <span className="font-mono">{inspect.drugLicenseNo}</span></div>
                  <div><strong>Form 20 / 21:</strong> <span className="font-mono">{inspect.form20No} / {inspect.form21No}</span></div>
                  <div><strong>GSTIN:</strong> <span className="font-mono">{inspect.gstin}</span></div>
                  <div className="flex gap-1.5 pt-1">
                    {inspect.is24x7 && <Badge tone="ok">24×7</Badge>}
                    {inspect.coldChainAvailable && <Badge tone="blue"><ThermometerSnowflake className="w-3 h-3" /> 2–8°C</Badge>}
                  </div>
                </>
              ) : (
                <>
                  <div><strong>Clinical Reg / NABH:</strong> <span className="font-mono">{inspect.clinicalRegNo}</span></div>
                  <div><strong>Type:</strong> {inspect.hospitalType} · {inspect.icuBeds} ICU Beds</div>
                  <div><strong>Requested Credit:</strong> {formatINR(inspect.requestedCreditLimit ?? 200000)}</div>
                </>
              )}
            </div>

            <div className="rounded-2xl border p-3.5 flex items-center gap-3" style={{ borderColor: 'var(--border-default)' }}>
              {inspect.docPreviewUrl ? (
                <img src={inspect.docPreviewUrl} alt={inspect.docFileName} className="w-20 h-14 object-cover rounded-lg border shrink-0" />
              ) : (
                <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}>
                  <FileText className="w-5 h-5" />
                </span>
              )}
              <div className="min-w-0 font-bold truncate">{inspect.docFileName}</div>
            </div>

            {inspect.entityType === 'HOSPITAL' && (
              <div>
                <label htmlFor="admin-credit-limit" className="font-bold block mb-1">Approved ER Credit Limit (₹)</label>
                <input id="admin-credit-limit" type="number" step={10000} value={creditInput} onChange={(e) => setCreditInput(e.target.value)} className="w-full h-10 px-3 rounded-xl ml-input font-mono tabular-nums" />
              </div>
            )}

            <div>
              <label htmlFor="admin-review-note" className="font-bold block mb-1">Review Note</label>
              <textarea id="admin-review-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Shown in the applicant's Status Tracker…" className="w-full p-3 rounded-xl ml-input" />
            </div>

            <div className="flex gap-2.5 pt-2">
              <Button variant="urgent" size="lg" className="flex-1" onClick={() => decide('REJECTED')}>
                <XCircle className="w-4 h-4" /> Reject
              </Button>
              <Button variant="ok" size="lg" className="flex-1" onClick={() => decide('APPROVED')}>
                <CheckCircle2 className="w-4 h-4" /> Approve &amp; Activate
              </Button>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
