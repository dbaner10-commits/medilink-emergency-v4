import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, FileScan, FileUp, Plus, ShieldAlert, Truck } from 'lucide-react';
import { toast } from 'sonner';
import type { Order, PaymentMode } from '../../types/models';
import { useCartStore } from '../../store/useCartStore';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useAuthStore } from '../../store/useAuthStore';
import { formatINR } from '../../utils/format';
import { Badge, Button, Card, Modal } from '../../components/ui';

const STEPS = [
  { num: 1, title: 'Delivery Address' },
  { num: 2, title: 'Rx Verification' },
  { num: 3, title: 'Payment & Confirm' },
];

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, couponCode, clearCart } = useCartStore();
  const { medicines, stores, placeOrder, openRxScanner } = useMediLinkStore();
  const { user, openAuthModal, addAddress, savePrescription } = useAuthStore();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [addrId, setAddrId] = useState(user?.addresses[0]?.id ?? '');
  const [speed, setSpeed] = useState<'EXPRESS' | 'STANDARD'>('EXPRESS');
  const [payment, setPayment] = useState<PaymentMode>(user?.role === 'HOSPITAL' ? 'HOSPITAL_CREDIT' : 'UPI');
  const [rxFile, setRxFile] = useState(user?.savedPrescriptions[0] ?? '');
  const [addrModal, setAddrModal] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newLine, setNewLine] = useState('');
  const [newPin, setNewPin] = useState('400012');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const lines = items
    .map((ci) => {
      const med = medicines.find((m) => m.id === ci.medicineId);
      const store = stores.find((s) => s.id === ci.storeId);
      return med && store ? { ci, med, store } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  if (confirmedOrder) {
    return (
      <Card className="p-10 max-w-lg mx-auto text-center space-y-5 ml-animate-in">
        <span className="w-16 h-16 rounded-full mx-auto flex items-center justify-center" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}>
          <CheckCircle2 className="w-9 h-9" />
        </span>
        <div className="space-y-1.5">
          <Badge tone="ok">Order Confirmed</Badge>
          <h1 className="text-2xl font-extrabold pt-1">Dispatching #{confirmedOrder.id}</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Handover OTP: <strong className="font-mono text-base" style={{ color: 'var(--brand)' }}>{confirmedOrder.otp}</strong> · ETA {confirmedOrder.etaMin} min
          </p>
        </div>
        <Button size="lg" onClick={() => navigate(`/delivery/${confirmedOrder.id}`)}>
          Open Live Tracker <ArrowRight className="w-4 h-4" />
        </Button>
      </Card>
    );
  }

  if (lines.length === 0) {
    return (
      <Card className="p-10 max-w-md mx-auto text-center space-y-3 ml-animate-in">
        <Truck className="w-8 h-8 mx-auto" style={{ color: 'var(--brand)' }} />
        <h1 className="text-lg font-bold">Your cart is empty</h1>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Add medicines from Search or Home to place an express order.</p>
        <Link to="/search"><Button>Find Medicines</Button></Link>
      </Card>
    );
  }

  const requiresRx = lines.some((l) => l.med.schedule !== 'OTC');
  const subtotal = lines.reduce((s, l) => s + l.med.price * l.ci.qty, 0);
  const discRate = couponCode === 'HOSP20' ? 0.2 : couponCode === 'ER10' ? 0.1 : 0;
  const discount = Math.round(subtotal * discRate);
  const taxable = Math.max(0, subtotal - discount);
  const gst = Math.round(taxable * 0.12);
  const deliveryFee = user?.role === 'HOSPITAL' || taxable >= 999 ? 0 : speed === 'EXPRESS' ? 49 : 25;
  const total = taxable + gst + deliveryFee;
  const selectedAddr = user?.addresses.find((a) => a.id === addrId) ?? user?.addresses[0];

  const handlePlace = () => {
    if (!user) {
      toast.info('Please verify your mobile number via OTP to complete checkout.');
      openAuthModal('PATIENT');
      return;
    }
    if (requiresRx && !rxFile) {
      setStep(2);
      toast.error('Please upload a prescription for Schedule H / H1 medicines.');
      return;
    }
    const order = placeOrder({
      userId: user.id,
      storeId: lines[0].store.id,
      cartItems: items,
      paymentMode: payment,
      deliveryAddress: selectedAddr ? `${selectedAddr.label}, ${selectedAddr.line} (${selectedAddr.pincode})` : 'City General Hospital Gate 2',
      deliverySpeed: speed,
      prescriptionFile: rxFile || undefined,
      couponCode: couponCode || undefined,
      actor: user.name,
      role: user.role,
    });
    if (!order) { toast.error('Could not place order'); return; }
    clearCart();
    setConfirmedOrder(order);
    toast.success(`Order #${order.id} confirmed! OTP: ${order.otp}`);
    window.setTimeout(() => navigate(`/delivery/${order.id}`), 1600);
  };

  return (
    <div className="space-y-6 ml-animate-in">
      {/* Guided 3-Step Visual Progress Stepper */}
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-2">
          {STEPS.map((s, idx) => {
            const done = step > s.num;
            const active = step === s.num;
            return (
              <div key={s.num} className="flex items-center flex-1 last:flex-none gap-2">
                <button
                  type="button"
                  onClick={() => setStep(s.num as 1 | 2 | 3)}
                  className="inline-flex items-center gap-2 cursor-pointer shrink-0"
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold transition-all ${active ? 'ml-cta-gradient shadow-sm' : ''}`}
                    style={
                      active
                        ? undefined
                        : done
                          ? { background: 'var(--ok)', color: '#fff' }
                          : { background: 'var(--bg-subtle)', color: 'var(--text-muted)', border: '1px solid var(--border-default)' }
                    }
                  >
                    {done ? <CheckCircle2 className="w-4 h-4" /> : s.num}
                  </span>
                  <span
                    className="text-xs sm:text-sm font-bold hidden sm:inline"
                    style={{ color: active || done ? 'var(--text-primary)' : 'var(--text-muted)' }}
                  >
                    {s.title}
                  </span>
                </button>
                {idx < STEPS.length - 1 && (
                  <div className="flex-1 h-0.5 rounded-full mx-1" style={{ background: done ? 'var(--ok)' : 'var(--border-default)' }} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          {step === 1 && (
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold">1. Select Delivery Address</h2>
                <Button variant="outline" size="sm" onClick={() => setAddrModal(true)}><Plus className="w-3.5 h-3.5" /> Add Address</Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(user?.addresses ?? []).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setAddrId(a.id)}
                    className="text-left rounded-2xl p-4 border text-xs cursor-pointer transition-all"
                    style={{
                      background: selectedAddr?.id === a.id ? 'var(--brand-soft)' : 'var(--bg-surface)',
                      borderColor: selectedAddr?.id === a.id ? 'var(--brand)' : 'var(--border-default)',
                    }}
                  >
                    <div className="font-bold">{a.label} ({a.pincode})</div>
                    <div className="mt-1" style={{ color: 'var(--text-secondary)' }}>{a.line}</div>
                  </button>
                ))}
              </div>
              <div className="flex justify-end pt-2">
                <Button size="lg" onClick={() => setStep(2)}>Continue to Rx Verification <ArrowRight className="w-4 h-4" /></Button>
              </div>
            </Card>
          )}

          {step === 2 && (
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold">2. Prescription Verification</h2>
                <Badge tone={requiresRx ? 'warn' : 'ok'}>{requiresRx ? 'Required (H / H1)' : 'Optional (OTC)'}</Badge>
              </div>
              <label
                className="rounded-2xl border-2 border-dashed p-6 flex flex-col items-center gap-2 cursor-pointer text-center"
                style={{ background: rxFile ? 'var(--ok-bg)' : 'var(--bg-subtle)', borderColor: rxFile ? 'var(--ok-border)' : 'var(--border-strong)' }}
              >
                <FileUp className="w-6 h-6" style={{ color: rxFile ? 'var(--ok)' : 'var(--brand)' }} />
                <span className="text-xs font-bold">{rxFile || 'Click to upload Rx PDF / Image'}</span>
                <input type="file" accept=".pdf,.png,.jpg,.jpeg" className="sr-only" onChange={(e) => { const n = e.target.files?.[0]?.name || 'Uploaded_Rx.pdf'; setRxFile(n); savePrescription(n); }} />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2">
                {!rxFile ? (
                  <button type="button" onClick={() => { setRxFile('Dr_Rao_Rx_2027.pdf'); savePrescription('Dr_Rao_Rx_2027.pdf'); }} className="text-xs font-bold underline cursor-pointer" style={{ color: 'var(--brand)' }}>
                    Use sample verified Rx slip
                  </button>
                ) : (
                  <span className="text-xs font-semibold" style={{ color: 'var(--ok)' }}>Prescription attached &amp; ready</span>
                )}
                <Button variant="outline" size="sm" onClick={openRxScanner}><FileScan className="w-3.5 h-3.5" /> Scan Rx with OCR</Button>
              </div>
              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(1)}><ArrowLeft className="w-4 h-4" /> Back</Button>
                <Button size="lg" onClick={() => setStep(3)}>Continue to Payment <ArrowRight className="w-4 h-4" /></Button>
              </div>
            </Card>
          )}

          {step === 3 && (
            <Card className="p-6 space-y-5">
              <h2 className="text-lg font-extrabold">3. Delivery Speed &amp; Payment</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setSpeed('EXPRESS')}
                  className="p-4 rounded-2xl border text-left cursor-pointer"
                  style={{ background: speed === 'EXPRESS' ? 'var(--brand-soft)' : 'var(--bg-surface)', borderColor: speed === 'EXPRESS' ? 'var(--brand)' : 'var(--border-default)' }}
                >
                  <div className="font-bold">Express 14-Min Cold-Chain</div>
                  <div className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>Priority courier · Free ≥ ₹999</div>
                </button>
                <button
                  type="button"
                  onClick={() => setSpeed('STANDARD')}
                  className="p-4 rounded-2xl border text-left cursor-pointer"
                  style={{ background: speed === 'STANDARD' ? 'var(--brand-soft)' : 'var(--bg-surface)', borderColor: speed === 'STANDARD' ? 'var(--brand)' : 'var(--border-default)' }}
                >
                  <div className="font-bold">Standard (35–45 min)</div>
                  <div className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>Scheduled batch · ₹25</div>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {(['UPI', 'CARD', 'COD', 'HOSPITAL_CREDIT'] as PaymentMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPayment(m)}
                    className={`h-10 rounded-xl border font-bold cursor-pointer ${payment === m ? 'ml-cta-gradient border-transparent' : ''}`}
                    style={payment === m ? undefined : { background: 'var(--bg-surface)', color: 'var(--text-secondary)', borderColor: 'var(--border-default)' }}
                  >
                    {m.replace('_', ' ')}
                  </button>
                ))}
              </div>
              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(2)}><ArrowLeft className="w-4 h-4" /> Back</Button>
                <Button size="lg" variant="ok" onClick={handlePlace}>Place Order · {formatINR(total)}</Button>
              </div>
            </Card>
          )}
        </div>

        {/* Sticky Order Summary */}
        <Card className="lg:col-span-5 p-6 space-y-4 lg:sticky lg:top-24">
          <h2 className="text-base font-extrabold">Order Summary ({items.reduce((s, i) => s + i.qty, 0)})</h2>
          <div className="space-y-2 text-xs border-b pb-3" style={{ borderColor: 'var(--border-default)' }}>
            {lines.map((l) => (
              <div key={`${l.ci.medicineId}-${l.ci.storeId}`} className="flex justify-between gap-2 tabular-nums">
                <span className="truncate">{l.med.brand} × {l.ci.qty}</span>
                <strong>{formatINR(l.med.price * l.ci.qty)}</strong>
              </div>
            ))}
          </div>
          <div className="space-y-1.5 text-xs tabular-nums">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(subtotal)}</span></div>
            {discount > 0 && <div className="flex justify-between font-bold" style={{ color: 'var(--ok)' }}><span>Discount ({couponCode})</span><span>-{formatINR(discount)}</span></div>}
            <div className="flex justify-between"><span>GST (12%)</span><span>{formatINR(gst)}</span></div>
            <div className="flex justify-between"><span>Delivery</span><span>{deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}</span></div>
            <div className="border-t border-dashed pt-3 flex justify-between text-base font-extrabold" style={{ borderColor: 'var(--border-strong)' }}>
              <span>Total</span><span style={{ color: 'var(--brand)' }}>{formatINR(total)}</span>
            </div>
          </div>
          {requiresRx && (
            <div className="text-[11px] flex items-start gap-2 p-3 rounded-xl" style={{ background: 'var(--warn-bg)', color: 'var(--warn)' }}>
              <ShieldAlert className="w-4 h-4 shrink-0" /> Rx slip verified by pharmacist before rider dispatch.
            </div>
          )}
        </Card>
      </div>

      <Modal open={addrModal} onClose={() => setAddrModal(false)} title="Add Delivery Address">
        <form onSubmit={(e) => { e.preventDefault(); if (!newLabel.trim() || !newLine.trim()) return; addAddress({ label: newLabel.trim(), line: newLine.trim(), pincode: newPin, lat: 19.0075, lng: 72.8425 }); setAddrModal(false); setNewLabel(''); setNewLine(''); toast.success('Address saved'); }} className="space-y-3 text-xs">
          <input required value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Label (e.g., ICU Gate / Home)" className="w-full h-10 px-3 rounded-xl ml-input" />
          <input required value={newLine} onChange={(e) => setNewLine(e.target.value)} placeholder="Full address" className="w-full h-10 px-3 rounded-xl ml-input" />
          <input required value={newPin} onChange={(e) => setNewPin(e.target.value)} placeholder="Pincode" className="w-full h-10 px-3 rounded-xl ml-input" />
          <Button type="submit" className="w-full">Save Address</Button>
        </form>
      </Modal>
    </div>
  );
}
