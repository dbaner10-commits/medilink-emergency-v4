import { useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Building2, CheckCircle2, FileText, Search, Store, ThermometerSnowflake, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { TREND_DATA } from '../../data/seed';
import type { PartnerApplication } from '../../types/models';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useAuthStore } from '../../store/useAuthStore';
import { formatINR, formatTimeAgo } from '../../utils/format';
import { Badge, Button, Card, Modal } from '../../components/ui';

export default function AdminPortalPage() {
  const { user } = useAuthStore();
  const { stores, hospitals, medicines, orders, applications, auditLogs, reviewPartnerApplication } = useMediLinkStore();
  const [filterTab, setFilterTab] = useState<'ALL' | 'PHARMACY' | 'HOSPITAL'>('ALL');
  const [inspect, setInspect] = useState<PartnerApplication | null>(null);
  const [note, setNote] = useState('');
  const [creditInput, setCreditInput] = useState('200000');
  const [auditQ, setAuditQ] = useState('');

  const stockData = useMemo(
    () =>
      stores.map((s) => ({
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
    if (decision === 'APPROVED') {
      toast.success(
        `${inspect.orgName} approved & live! Owner/ER mobile ${inspect.mobile} can now sign in via OTP.`
      );
    } else {
      toast.info(`${inspect.orgName} rejected. Reason saved to Status Tracker.`);
    }
    setInspect(null);
    setNote('');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          ['Live Pharmacies', stores.length, 'var(--ok)'],
          ['Verified Hospitals', hospitals.length, 'var(--brand)'],
          ['Pending Requests', pendingAll, 'var(--warn)'],
          ['Orders Tracked', orders.length, 'var(--urgent)'],
        ].map(([l, v, c]) => (
          <Card key={l as string} className="p-4">
            <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{l}</div>
            <div className="text-3xl font-extrabold font-display tabular-nums mt-1" style={{ color: c as string }}>{v}</div>
          </Card>
        ))}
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

      {/* Partner Onboarding Requests Queue */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold">Partner Onboarding Requests</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Approving a Pharmacy or Hospital activates it live across Search, Corridor Map, and Mobile+OTP login.
            </p>
          </div>
          <div
            className="inline-flex p-1 rounded-2xl border"
            style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}
          >
            {[
              ['ALL', 'All', pendingAll],
              ['PHARMACY', 'Pharmacies', pendingPharm],
              ['HOSPITAL', 'Hospitals', pendingHosp],
            ].map(([k, lbl, pend]) => (
              <button
                key={k as string}
                type="button"
                onClick={() => setFilterTab(k as 'ALL' | 'PHARMACY' | 'HOSPITAL')}
                className="px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                style={{
                  background: filterTab === k ? 'var(--bg-surface)' : 'transparent',
                  color: filterTab === k ? 'var(--brand)' : 'var(--text-secondary)',
                }}
              >
                {lbl as string}
                {(pend as number) > 0 && (
                  <span
                    className="px-1.5 rounded-full text-[10px] font-extrabold text-white tabular-nums"
                    style={{ background: 'var(--warn)' }}
                  >
                    {pend as number}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredApps.map((app) => (
            <div
              key={app.id}
              className="rounded-2xl p-4 border space-y-2.5 text-xs flex flex-col justify-between"
              style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone={app.entityType === 'HOSPITAL' ? 'brand' : 'neutral'}>
                    {app.entityType === 'HOSPITAL' ? <Building2 className="w-3 h-3" /> : <Store className="w-3 h-3" />}
                    {app.entityType === 'HOSPITAL' ? 'Hospital' : 'Pharmacy'}
                  </Badge>
                  <Badge tone={app.status === 'APPROVED' ? 'ok' : app.status === 'REJECTED' ? 'urgent' : 'warn'}>
                    {app.status}
                  </Badge>
                </div>
                <div className="text-sm font-extrabold">{app.orgName}</div>
                <div className="font-mono text-[11px]" style={{ color: 'var(--brand)' }}>{app.id}</div>
                <div style={{ color: 'var(--text-secondary)' }}>
                  {app.ownerOrDirectorName} · <span className="font-mono">{app.mobile}</span>
                </div>
                {app.entityType === 'PHARMACY' ? (
                  <div className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {app.form20No} / {app.form21No}
                  </div>
                ) : (
                  <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    <span className="font-mono">{app.clinicalRegNo}</span> · {app.icuBeds} ICU Beds
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {formatTimeAgo(app.submittedAt)}
                </span>
                <Button variant="outline" size="sm" onClick={() => openInspect(app)}>
                  <FileText className="w-3.5 h-3.5" /> Inspect
                </Button>
              </div>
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
                <div>
                  <strong>{m.brand}</strong> {m.addedByStoreId && <Badge tone="brand">Pharmacy-Added</Badge>}
                  <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{m.salt}</div>
                </div>
                <span className="font-bold tabular-nums">{formatINR(m.price)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold">Audit Log ({filteredAudit.length})</h2>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
              <input
                value={auditQ}
                onChange={(e) => setAuditQ(e.target.value)}
                placeholder="Filter logs…"
                className="h-8 pl-8 pr-2 rounded-lg text-xs ml-input w-40"
              />
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto space-y-1.5 text-xs">
            {filteredAudit.map((a) => (
              <div key={a.id} className="rounded-lg p-2 border" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
                <div className="flex justify-between">
                  <strong>{a.action}</strong>
                  <span style={{ color: 'var(--text-muted)' }}>{formatTimeAgo(a.timestamp)}</span>
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>{a.actor} ({a.role}) · {a.target}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Detailed Inspect Modal */}
      <Modal
        open={Boolean(inspect)}
        onClose={() => setInspect(null)}
        title={`Inspect ${inspect?.entityType === 'HOSPITAL' ? 'Hospital' : 'Pharmacy'} Application`}
        subtitle={inspect ? `${inspect.orgName} · ${inspect.id}` : undefined}
        maxWidth="max-w-xl"
      >
        {inspect && (
          <div className="space-y-4 text-xs">
            <div className="rounded-2xl p-4 border grid grid-cols-1 sm:grid-cols-2 gap-2.5" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
              <div><strong>Applicant:</strong> {inspect.ownerOrDirectorName}</div>
              <div><strong>Mobile:</strong> <span className="font-mono">{inspect.mobile}</span></div>
              <div><strong>Email:</strong> {inspect.email}</div>
              <div><strong>Pincode:</strong> <span className="font-mono">{inspect.pincode}</span></div>
              <div className="sm:col-span-2"><strong>Address:</strong> {inspect.address}</div>
              {inspect.entityType === 'PHARMACY' ? (
                <>
                  <div><strong>Drug License:</strong> <span className="font-mono">{inspect.drugLicenseNo}</span></div>
                  <div><strong>GSTIN:</strong> <span className="font-mono">{inspect.gstin}</span></div>
                  <div><strong>Form 20:</strong> <span className="font-mono">{inspect.form20No}</span></div>
                  <div><strong>Form 21:</strong> <span className="font-mono">{inspect.form21No}</span></div>
                  <div className="sm:col-span-2 flex flex-wrap gap-1.5 pt-1">
                    {inspect.is24x7 && <Badge tone="ok">24×7 Counter</Badge>}
                    {inspect.coldChainAvailable && (
                      <Badge tone="brand">
                        <ThermometerSnowflake className="w-3 h-3" /> Cold-Chain 2–8°C
                      </Badge>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div><strong>Clinical Reg / NABH:</strong> <span className="font-mono">{inspect.clinicalRegNo}</span></div>
                  <div><strong>Type:</strong> {inspect.hospitalType}</div>
                  <div><strong>ICU Beds:</strong> {inspect.icuBeds}</div>
                  <div><strong>Requested Credit:</strong> {formatINR(inspect.requestedCreditLimit ?? 200000)}</div>
                  <div className="sm:col-span-2 flex flex-wrap gap-1.5 pt-1">
                    {inspect.is24x7 && <Badge tone="ok">24×7 Trauma / ER</Badge>}
                    {inspect.nabhAccredited && <Badge tone="brand">NABH Accredited</Badge>}
                  </div>
                </>
              )}
            </div>

            {/* Uploaded Document Preview */}
            <div className="rounded-2xl border p-3.5 flex items-center gap-3" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}>
              {inspect.docPreviewUrl ? (
                <img src={inspect.docPreviewUrl} alt={inspect.docFileName} className="w-24 h-16 object-cover rounded-lg border shrink-0" />
              ) : (
                <span className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}>
                  <FileText className="w-5 h-5" />
                </span>
              )}
              <div className="min-w-0">
                <div className="font-bold truncate">{inspect.docFileName}</div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Uploaded compliance certificate for verification
                </div>
              </div>
            </div>

            {inspect.entityType === 'HOSPITAL' && (
              <div>
                <label htmlFor="admin-credit-limit" className="font-bold block mb-1">
                  Approved ER Credit Limit (₹)
                </label>
                <input
                  id="admin-credit-limit"
                  type="number"
                  step={10000}
                  value={creditInput}
                  onChange={(e) => setCreditInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl ml-input font-mono tabular-nums"
                />
              </div>
            )}

            <div>
              <label htmlFor="admin-review-note" className="font-bold block mb-1">
                Review Note (shown to applicant in Status Tracker)
              </label>
              <textarea
                id="admin-review-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="e.g., FDA Maharashtra Form 20/21 verified & approved."
                className="w-full p-3 rounded-xl ml-input"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="urgent" onClick={() => decide('REJECTED')}>
                <XCircle className="w-3.5 h-3.5" /> Reject
              </Button>
              <Button variant="ok" onClick={() => decide('APPROVED')}>
                <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Activate
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
