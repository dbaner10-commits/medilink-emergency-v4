import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, Download, Package, Plus, Printer, ReceiptText, Search, Trash2, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { CATEGORIES } from '../../data/seed';
import type { DosageForm, MedicineSchedule, Paybill, PaymentMode } from '../../types/models';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useAuthStore } from '../../store/useAuthStore';
import { csvEscape, formatINR, isNearExpiry } from '../../utils/format';
import { Badge, Button, Card, Drawer, Modal } from '../../components/ui';

const medSchema = z.object({
  brand: z.string().min(2, 'Brand required'),
  salt: z.string().min(3, 'Chemical salt required'),
  manufacturer: z.string().min(2, 'Manufacturer required'),
  dosageForm: z.enum(['Injection', 'Tablet', 'Inhaler', 'Syrup', 'Vial']),
  packSize: z.string().min(1, 'Pack size required'),
  mrp: z.coerce.number().min(1),
  price: z.coerce.number().min(1),
  category: z.string().min(2),
  schedule: z.enum(['OTC', 'Schedule H', 'Schedule H1']),
  coldChain: z.boolean(),
  icuCritical: z.boolean(),
  storageNote: z.string().optional(),
  batchNo: z.string().min(2, 'Batch No. required'),
  expiryDate: z.string().regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM'),
  openingQty: z.coerce.number().min(0),
  reorderLevel: z.coerce.number().min(1),
});

type MedForm = z.infer<typeof medSchema>;
type PharmTab = 'QUEUE' | 'POS' | 'INV' | 'PROFILE';

export default function PharmacyPortalPage() {
  const { user } = useAuthStore();
  const {
    stores, medicines, holds, orders, paybills,
    toggleStoreOpen, addMedicineToCatalog, updateInventoryItem, deleteInventoryItem,
    recordPaybill, verifyOrderRx, advanceOrder,
  } = useMediLinkStore();

  const [storeId, setStoreId] = useState(user?.storeId ?? stores[0]?.id ?? 'apollo');
  useEffect(() => {
    if (user?.storeId && stores.some((s) => s.id === user.storeId)) setStoreId(user.storeId);
  }, [user?.storeId, stores]);

  const [tab, setTab] = useState<PharmTab>('QUEUE');
  const [addDrawerOpen, setAddDrawerOpen] = useState(false);
  const [invQ, setInvQ] = useState('');
  const [invFilter, setInvFilter] = useState<'ALL' | 'LOW' | 'EXPIRY'>('ALL');

  // POS Billing state
  const [billType, setBillType] = useState<'SALE' | 'PURCHASE'>('SALE');
  const [posSearch, setPosSearch] = useState('');
  const [lines, setLines] = useState<{ medicineId: string; qty: number }[]>([{ medicineId: medicines[0]?.id ?? 'm01', qty: 1 }]);
  const [partyName, setPartyName] = useState('Walk-in Customer');
  const [partyMobile, setPartyMobile] = useState('+919820011220');
  const [billMode, setBillMode] = useState<PaymentMode | 'CASH'>('UPI');
  const [receipt, setReceipt] = useState<Paybill | null>(null);

  const store = stores.find((s) => s.id === storeId) ?? stores[0];
  const uniqueSalts = useMemo(() => Array.from(new Set(medicines.map((m) => m.salt))), [medicines]);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<MedForm>({
    resolver: zodResolver(medSchema),
    defaultValues: {
      dosageForm: 'Injection', packSize: '1 Vial', mrp: 500, price: 420,
      category: 'ICU & Critical', schedule: 'Schedule H1', coldChain: true, icuCritical: true,
      batchNo: 'BT2701', expiryDate: '2028-06', openingQty: 12, reorderLevel: 4, storageNote: 'Store at 2–8°C',
    },
  });

  const onAddMed = (v: MedForm) => {
    const med = addMedicineToCatalog({
      brand: v.brand, salt: v.salt, manufacturer: v.manufacturer,
      dosageForm: v.dosageForm as DosageForm, packSize: v.packSize,
      mrp: v.mrp, price: v.price, category: v.category, schedule: v.schedule as MedicineSchedule,
      coldChain: v.coldChain, icuCritical: v.icuCritical, storageNote: v.storageNote ?? '',
      storeId: store.id, batchNo: v.batchNo, expiryDate: v.expiryDate,
      openingQty: v.openingQty, reorderLevel: v.reorderLevel, actor: user?.name ?? 'Pharmacy Owner',
    });
    toast.success(`Added "${med.brand}" globally & live in AI Salt-Match!`);
    reset();
    setAddDrawerOpen(false);
    setTab('INV');
  };

  const inventoryRows = useMemo(() => {
    const q = invQ.trim().toLowerCase();
    return store.inventory
      .map((inv) => ({ inv, med: medicines.find((m) => m.id === inv.medicineId) }))
      .filter((x): x is { inv: typeof x.inv; med: NonNullable<typeof x.med> } => Boolean(x.med))
      .filter((x) => {
        if (invFilter === 'LOW' && x.inv.qty > x.inv.reorderLevel) return false;
        if (invFilter === 'EXPIRY' && !isNearExpiry(x.inv.expiryDate)) return false;
        return !q || x.med.brand.toLowerCase().includes(q) || x.med.salt.toLowerCase().includes(q) || x.inv.batchNo.toLowerCase().includes(q);
      });
  }, [store.inventory, medicines, invQ, invFilter]);

  const posCatalog = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    return (q ? medicines.filter((m) => m.brand.toLowerCase().includes(q) || m.salt.toLowerCase().includes(q)) : medicines).slice(0, 8);
  }, [medicines, posSearch]);

  const exportCsv = () => {
    const header = 'Brand,Salt,Batch,Expiry,Qty,ReorderLevel,Price\n';
    const body = inventoryRows.map((r) => [r.med.brand, r.med.salt, r.inv.batchNo, r.inv.expiryDate, r.inv.qty, r.inv.reorderLevel, r.med.price].map(csvEscape).join(',')).join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${store.id}-inventory.csv`;
    a.click();
    toast.success('Exported inventory CSV');
  };

  const posSub = lines.reduce((sum, l) => sum + (medicines.find((m) => m.id === l.medicineId)?.price ?? 0) * l.qty, 0);
  const posGst = Math.round(posSub * 0.12);

  const handlePosSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const bill = recordPaybill({ storeId: store.id, type: billType, lines, partyName, partyMobile, paymentMode: billMode, actor: user?.name ?? 'Pharmacy Desk' });
    if (!bill) { toast.error('Add at least one medicine'); return; }
    setReceipt(bill);
    toast.success(`Invoice #${bill.billNo} synced & stock updated!`);
  };

  const storeOrders = orders.filter((o) => o.storeId === store.id);
  const storeHolds = holds.filter((h) => h.storeId === store.id && h.status === 'ACTIVE');
  const stockChart = [
    { name: 'Healthy', count: store.inventory.filter((i) => i.qty > i.reorderLevel).length },
    { name: 'Low', count: store.inventory.filter((i) => i.qty > 0 && i.qty <= i.reorderLevel).length },
    { name: 'OOS', count: store.inventory.filter((i) => i.qty === 0).length },
    { name: 'Near Exp', count: store.inventory.filter((i) => isNearExpiry(i.expiryDate)).length },
  ];

  return (
    <div className="space-y-6 ml-animate-in">
      {/* Focused Tab Bar + Store Context */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-2xl border overflow-x-auto max-w-full no-scrollbar" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
          {([
            ['QUEUE', `Orders & Holds (${storeOrders.length + storeHolds.length})`, Truck],
            ['POS', 'POS Billing', ReceiptText],
            ['INV', 'Inventory Manager', Package],
            ['PROFILE', 'Store & Analytics', BarChart3],
          ] as const).map(([k, lbl, Icon]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className="px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              style={{
                background: tab === k ? 'var(--bg-surface)' : 'transparent',
                color: tab === k ? 'var(--brand)' : 'var(--text-secondary)',
                boxShadow: tab === k ? 'var(--shadow-card)' : undefined,
              }}
            >
              <Icon className="w-3.5 h-3.5" /> {lbl}
            </button>
          ))}
        </div>
        <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className="h-10 px-3.5 rounded-xl text-xs font-bold ml-input">
          {stores.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.licenseNo})</option>)}
        </select>
      </div>

      {/* TAB 1: ORDERS & HOLDS QUEUE */}
      {tab === 'QUEUE' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-8 p-6 space-y-4">
            <h2 className="text-base font-extrabold">Incoming Orders &amp; Rx Verification</h2>
            {storeOrders.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>No incoming orders for this pharmacy yet.</p>
            ) : storeOrders.map((o) => (
              <div key={o.id} className="rounded-2xl p-4 border space-y-3 text-xs" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold" style={{ color: 'var(--brand)' }}>#{o.id}</span>
                  <div className="flex gap-1.5">
                    <Badge tone={o.rxStatus === 'VERIFIED' ? 'ok' : 'warn'}>Rx: {o.rxStatus.replace('_', ' ')}</Badge>
                    <Badge tone="blue">{o.status.replace(/_/g, ' ')}</Badge>
                  </div>
                </div>
                <div className="text-sm font-bold">{o.items.map((i) => `${i.brand} × ${i.qty}`).join(', ')}</div>
                <div className="flex flex-wrap gap-2">
                  {o.rxStatus === 'PENDING_VERIFY' && <Button size="sm" variant="violet" onClick={() => { verifyOrderRx(o.id, user?.name ?? 'Pharmacist'); toast.success(`Rx verified for #${o.id}`); }}>Verify Rx</Button>}
                  {o.status === 'ORDER_PLACED' && <Button size="sm" onClick={() => advanceOrder(o.id, 'PHARMACY_ACCEPTED', user?.name)}>Accept Order</Button>}
                  {o.status === 'PHARMACY_ACCEPTED' && <Button size="sm" variant="blue" onClick={() => advanceOrder(o.id, 'PACKED_COLD_CHAIN', user?.name)}>Pack Cold-Chain</Button>}
                  {o.status === 'PACKED_COLD_CHAIN' && <Button size="sm" variant="orange" onClick={() => advanceOrder(o.id, 'RIDER_DISPATCHED', user?.name)}>Dispatch Rider</Button>}
                </div>
              </div>
            ))}
          </Card>

          <Card className="lg:col-span-4 p-6 space-y-4">
            <h2 className="text-base font-extrabold">Active 15-Min Holds</h2>
            {storeHolds.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>No active counter holds.</p>
            ) : storeHolds.map((h) => (
              <div key={h.id} className="rounded-2xl p-4 border flex items-center justify-between gap-2 text-xs" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
                <div>
                  <div className="font-mono font-bold">#{h.id}</div>
                  <div className="font-semibold mt-0.5">{medicines.find((m) => m.id === h.medicineId)?.brand} × {h.qty}</div>
                </div>
                <Badge tone="warn">Reserved</Badge>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* TAB 2: FAST 2-COLUMN POS BILLING */}
      {tab === 'POS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Card className="lg:col-span-7 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold">Search &amp; Add Medicines</h2>
              <div className="inline-flex rounded-xl border p-0.5 text-xs" style={{ borderColor: 'var(--border-default)' }}>
                {(['SALE', 'PURCHASE'] as const).map((t) => (
                  <button key={t} type="button" onClick={() => setBillType(t)} className="px-3 py-1 rounded-lg font-bold cursor-pointer" style={{ background: billType === t ? 'var(--brand-soft)' : 'transparent', color: billType === t ? 'var(--brand)' : 'var(--text-secondary)' }}>
                    {t === 'SALE' ? 'SALE (-)' : 'PURCHASE (+)'}
                  </button>
                ))}
              </div>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
              <input value={posSearch} onChange={(e) => setPosSearch(e.target.value)} placeholder="Quick search medicine to add to bill…" className="w-full h-10 pl-10 pr-3 rounded-xl text-xs ml-input" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {posCatalog.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    const existing = lines.find((l) => l.medicineId === m.id);
                    if (existing) setLines(lines.map((l) => (l.medicineId === m.id ? { ...l, qty: l.qty + 1 } : l)));
                    else setLines([...lines, { medicineId: m.id, qty: 1 }]);
                  }}
                  className="text-left p-3 rounded-xl border cursor-pointer transition-colors hover:border-[var(--brand)] flex items-center justify-between gap-2 text-xs"
                  style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">{m.brand}</div>
                    <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>{m.salt}</div>
                  </div>
                  <strong className="tabular-nums shrink-0">{formatINR(m.price)}</strong>
                </button>
              ))}
            </div>
            <div className="pt-3 border-t space-y-2" style={{ borderColor: 'var(--border-default)' }}>
              <div className="text-xs font-bold">Recent Invoices</div>
              {paybills.filter((b) => b.storeId === store.id).slice(0, 3).map((b) => (
                <div key={b.billNo} className="rounded-xl p-3 border flex items-center justify-between text-xs" style={{ borderColor: 'var(--border-default)' }}>
                  <span><strong className="font-mono">#{b.billNo}</strong> · {b.partyName}</span>
                  <div className="flex items-center gap-2"><strong className="tabular-nums">{formatINR(b.total)}</strong><Button variant="outline" size="sm" onClick={() => setReceipt(b)}><Printer className="w-3.5 h-3.5" /></Button></div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="lg:col-span-5 p-6 space-y-4 lg:sticky lg:top-24">
            <h2 className="text-base font-extrabold">Live GST Bill Preview</h2>
            <form onSubmit={handlePosSubmit} className="space-y-3 text-xs">
              <div className="space-y-2">
                {lines.map((ln, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select value={ln.medicineId} onChange={(e) => { const n = [...lines]; n[idx].medicineId = e.target.value; setLines(n); }} className="flex-1 h-9 px-2 rounded-lg ml-input">
                      {medicines.map((m) => <option key={m.id} value={m.id}>{m.brand}</option>)}
                    </select>
                    <input type="number" min={1} value={ln.qty} onChange={(e) => { const n = [...lines]; n[idx].qty = Math.max(1, Number(e.target.value) || 1); setLines(n); }} className="w-16 h-9 px-2 rounded-lg ml-input tabular-nums" />
                    {lines.length > 1 && <Button variant="ghost" size="sm" onClick={() => setLines(lines.filter((_, i) => i !== idx))}><Trash2 className="w-3.5 h-3.5" /></Button>}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input value={partyName} onChange={(e) => setPartyName(e.target.value)} placeholder="Customer / Supplier" className="h-9 px-3 rounded-lg ml-input" />
                <input value={partyMobile} onChange={(e) => setPartyMobile(e.target.value)} placeholder="Mobile" className="h-9 px-3 rounded-lg ml-input font-mono" />
              </div>
              <select value={billMode} onChange={(e) => setBillMode(e.target.value as PaymentMode | 'CASH')} className="w-full h-9 px-3 rounded-lg ml-input">
                {['UPI', 'CARD', 'CASH', 'HOSPITAL_CREDIT'].map((m) => <option key={m}>{m}</option>)}
              </select>
              <div className="rounded-xl p-4 border tabular-nums space-y-1.5" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
                <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(posSub)}</span></div>
                <div className="flex justify-between"><span>GST (12%)</span><span>{formatINR(posGst)}</span></div>
                <div className="flex justify-between text-sm font-extrabold pt-1 border-t" style={{ borderColor: 'var(--border-strong)', color: 'var(--brand)' }}>
                  <span>Total</span><span>{formatINR(posSub + posGst)}</span>
                </div>
              </div>
              <Button type="submit" size="lg" className="w-full"><Printer className="w-4 h-4" /> Generate &amp; Print Invoice</Button>
            </form>
          </Card>
        </div>
      )}

      {/* TAB 3: INVENTORY MANAGER + SLIDE-OVER ADD MEDICINE DRAWER */}
      {tab === 'INV' && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input value={invQ} onChange={(e) => setInvQ(e.target.value)} placeholder="Search brand, salt, batch…" className="w-full h-9 pl-9 pr-3 rounded-xl text-xs ml-input" />
              </div>
              <div className="inline-flex gap-1 text-xs">
                {([['ALL', 'All'], ['LOW', 'Low Stock'], ['EXPIRY', 'Near Expiry']] as const).map(([k, lbl]) => (
                  <button key={k} type="button" onClick={() => setInvFilter(k)} className="px-3 py-1.5 rounded-full border font-semibold cursor-pointer" style={{ background: invFilter === k ? 'var(--brand-soft)' : 'var(--bg-surface)', color: invFilter === k ? 'var(--brand)' : 'var(--text-secondary)', borderColor: invFilter === k ? 'var(--brand)' : 'var(--border-default)' }}>
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={exportCsv}><Download className="w-3.5 h-3.5" /> CSV</Button>
              <Button size="sm" onClick={() => setAddDrawerOpen(true)}><Plus className="w-3.5 h-3.5" /> Add Medicine &amp; Salt</Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--border-default)', color: 'var(--text-muted)' }}>
                  <th className="py-2.5 pr-3">Medicine / Salt</th>
                  <th className="py-2.5 px-3">Batch / Exp</th>
                  <th className="py-2.5 px-3">Price</th>
                  <th className="py-2.5 px-3">Stock</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {inventoryRows.map(({ inv, med }) => {
                  const low = inv.qty <= inv.reorderLevel;
                  const nearExp = isNearExpiry(inv.expiryDate);
                  return (
                    <tr key={med.id} className="border-b" style={{ borderColor: 'var(--border-default)' }}>
                      <td className="py-3 pr-3">
                        <div className="font-bold flex items-center gap-1.5">{med.brand} {med.addedByStoreId && <Badge tone="violet">New</Badge>}</div>
                        <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{med.salt}</div>
                      </td>
                      <td className="py-3 px-3 font-mono">{inv.batchNo}<div className="flex items-center gap-1 mt-0.5"><span>{inv.expiryDate}</span>{nearExp && <Badge tone="urgent">Near Exp</Badge>}</div></td>
                      <td className="py-3 px-3 tabular-nums font-bold">{formatINR(med.price)}</td>
                      <td className="py-3 px-3"><Badge tone={inv.qty === 0 ? 'urgent' : low ? 'warn' : 'ok'}>{inv.qty === 0 ? 'OOS' : low ? `Low · ${inv.qty}` : inv.qty}</Badge></td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1">
                          <Button size="sm" variant="outline" onClick={() => { updateInventoryItem(store.id, med.id, { qty: inv.qty + 5 }, user?.name); toast.success(`+5 ${med.brand}`); }}>+5</Button>
                          <Button size="sm" variant="outline" onClick={() => { const np = window.prompt(`New price for ${med.brand} (₹)`, String(med.price)); if (np && Number(np) > 0) updateInventoryItem(store.id, med.id, { price: Number(np) }, user?.name); }}>Edit ₹</Button>
                          <Button size="sm" variant="ghost" onClick={() => { deleteInventoryItem(store.id, med.id, user?.name); toast.info('Removed item'); }} aria-label="Delete"><Trash2 className="w-3.5 h-3.5" style={{ color: 'var(--urgent)' }} /></Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 4: STORE PROFILE & ANALYTICS */}
      {tab === 'PROFILE' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-5 p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold">{store.name}</h2>
                <p className="text-xs font-mono" style={{ color: 'var(--brand)' }}>{store.licenseNo}</p>
              </div>
              <Badge tone={store.isOpen ? 'ok' : 'urgent'}>{store.isOpen ? 'Online' : 'Offline'}</Badge>
            </div>
            <div className="text-xs space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
              <div><strong>Address:</strong> {store.address}</div>
              <div><strong>Phone:</strong> <span className="font-mono">{store.phone}</span></div>
              <div><strong>Hours:</strong> {store.is24x7 ? '24×7 Emergency Counter' : 'Day Operations'}</div>
            </div>
            <Button variant="outline" onClick={() => toggleStoreOpen(store.id)}>
              {store.isOpen ? 'Set Store Offline' : 'Go Online Now'}
            </Button>
          </Card>

          <Card className="lg:col-span-7 p-6 space-y-3">
            <h2 className="text-base font-extrabold">Inventory Health Breakdown</h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stockChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '12px', fontSize: '12px' }} />
                  <Bar dataKey="count" name="SKUs" fill="#4F46E5" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Slide-Over Drawer: Add Medicine & Salt */}
      <Drawer
        open={addDrawerOpen}
        onClose={() => setAddDrawerOpen(false)}
        title="Add Medicine & Salt"
        subtitle="Publishes globally & powers AI Salt-Match immediately"
        widthClass="max-w-lg"
      >
        <form onSubmit={handleSubmit(onAddMed)} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <div className="sm:col-span-2"><label className="font-semibold block mb-1">Brand Name *</label><input className="w-full h-9 px-3 rounded-lg ml-input" placeholder="e.g., Merocept 1g" {...register('brand')} />{errors.brand && <span style={{ color: 'var(--urgent)' }}>{errors.brand.message}</span>}</div>
          <div className="sm:col-span-2"><label className="font-semibold block mb-1">Chemical Salt *</label><input list="salt-list" className="w-full h-9 px-3 rounded-lg ml-input" placeholder="e.g., Meropenem IP 1000mg" {...register('salt')} /><datalist id="salt-list">{uniqueSalts.map((s) => <option key={s} value={s} />)}</datalist>{errors.salt && <span style={{ color: 'var(--urgent)' }}>{errors.salt.message}</span>}</div>
          <div><label className="font-semibold block mb-1">Manufacturer *</label><input className="w-full h-9 px-3 rounded-lg ml-input" placeholder="e.g., Lupin" {...register('manufacturer')} /></div>
          <div><label className="font-semibold block mb-1">Dosage Form</label><select className="w-full h-9 px-3 rounded-lg ml-input" {...register('dosageForm')}>{['Injection', 'Tablet', 'Inhaler', 'Syrup', 'Vial'].map((d) => <option key={d}>{d}</option>)}</select></div>
          <div><label className="font-semibold block mb-1">Pack Size *</label><input className="w-full h-9 px-3 rounded-lg ml-input" {...register('packSize')} /></div>
          <div><label className="font-semibold block mb-1">Category</label><select className="w-full h-9 px-3 rounded-lg ml-input" {...register('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="font-semibold block mb-1">MRP (₹)</label><input type="number" className="w-full h-9 px-3 rounded-lg ml-input tabular-nums" {...register('mrp')} /></div>
          <div><label className="font-semibold block mb-1">Selling Price (₹)</label><input type="number" className="w-full h-9 px-3 rounded-lg ml-input tabular-nums" {...register('price')} /></div>
          <div><label className="font-semibold block mb-1">Schedule</label><select className="w-full h-9 px-3 rounded-lg ml-input" {...register('schedule')}>{['OTC', 'Schedule H', 'Schedule H1'].map((s) => <option key={s}>{s}</option>)}</select></div>
          <div><label className="font-semibold block mb-1">Batch No. *</label><input className="w-full h-9 px-3 rounded-lg ml-input font-mono" {...register('batchNo')} /></div>
          <div><label className="font-semibold block mb-1">Expiry (YYYY-MM) *</label><input className="w-full h-9 px-3 rounded-lg ml-input font-mono" placeholder="2028-06" {...register('expiryDate')} />{errors.expiryDate && <span style={{ color: 'var(--urgent)' }}>{errors.expiryDate.message}</span>}</div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="font-semibold block mb-1">Opening Qty</label><input type="number" className="w-full h-9 px-3 rounded-lg ml-input tabular-nums" {...register('openingQty')} /></div>
            <div><label className="font-semibold block mb-1">Reorder Lvl</label><input type="number" className="w-full h-9 px-3 rounded-lg ml-input tabular-nums" {...register('reorderLevel')} /></div>
          </div>
          <div className="sm:col-span-2"><label htmlFor="drawer-storage-note" className="font-semibold block mb-1">Storage Note</label><input id="drawer-storage-note" className="w-full h-9 px-3 rounded-lg ml-input" placeholder="e.g., Store at 2–8°C" {...register('storageNote')} /></div>
          <div className="sm:col-span-2 flex gap-5">
            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer"><input type="checkbox" {...register('coldChain')} /> Cold-Chain (2–8°C)</label>
            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer"><input type="checkbox" {...register('icuCritical')} /> ICU Critical</label>
          </div>
          <div className="sm:col-span-2 pt-2">
            <Button type="submit" size="lg" className="w-full"><Plus className="w-4 h-4" /> Save &amp; Publish Medicine</Button>
          </div>
        </form>
      </Drawer>

      <Modal open={Boolean(receipt)} onClose={() => setReceipt(null)} title="Tax Paybill Receipt" subtitle={receipt ? `#${receipt.billNo} · ${store.name}` : undefined} maxWidth="max-w-sm">
        {receipt && (
          <div className="space-y-3 text-xs tabular-nums">
            <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{receipt.partyName} ({receipt.partyMobile}) · {receipt.type}</div>
            {receipt.items.map((it) => <div key={it.medicineId} className="flex justify-between"><span>{it.brand} × {it.qty} ({it.prevQty}→{it.nextQty})</span><strong>{formatINR(it.unitPrice * it.qty)}</strong></div>)}
            <div className="border-t pt-2 space-y-1" style={{ borderColor: 'var(--border-default)' }}>
              <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(receipt.subtotal)}</span></div>
              <div className="flex justify-between"><span>GST (12%)</span><span>{formatINR(receipt.gst)}</span></div>
              <div className="flex justify-between text-sm font-extrabold" style={{ color: 'var(--brand)' }}><span>Total ({receipt.paymentMode})</span><span>{formatINR(receipt.total)}</span></div>
            </div>
            <div className="flex gap-2 no-print"><Button className="flex-1" onClick={() => window.print()}><Printer className="w-3.5 h-3.5" /> Print</Button><Button variant="outline" className="flex-1" onClick={() => setReceipt(null)}>Close</Button></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
