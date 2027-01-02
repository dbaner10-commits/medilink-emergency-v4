import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileScan, FileUp, Plus, ShieldAlert, Truck } from 'lucide-react';
import { toast } from 'sonner';
import type { PaymentMode } from '../../types/models';
import { useCartStore } from '../../store/useCartStore';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useAuthStore } from '../../store/useAuthStore';
import { formatINR } from '../../utils/format';
import { Badge, Button, Card, Modal } from '../../components/ui';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, couponCode, clearCart } = useCartStore();
  const { medicines, stores, placeOrder, openRxScanner } = useMediLinkStore();
  const { user, openAuthModal, addAddress, savePrescription } = useAuthStore();

  const [addrId, setAddrId] = useState(user?.addresses[0]?.id ?? '');
  const [speed, setSpeed] = useState<'EXPRESS' | 'STANDARD'>('EXPRESS');
  const [payment, setPayment] = useState<PaymentMode>(user?.role === 'HOSPITAL' ? 'HOSPITAL_CREDIT' : 'UPI');
  const [rxFile, setRxFile] = useState(user?.savedPrescriptions[0] ?? '');
  const [addrModal, setAddrModal] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newLine, setNewLine] = useState('');
  const [newPin, setNewPin] = useState('400012');

  const lines = items
    .map((ci) => {
      const med = medicines.find((m) => m.id === ci.medicineId);
      const store = stores.find((s) => s.id === ci.storeId);
      return med && store ? { ci, med, store } : null;
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  if (lines.length === 0) {
    return (
      <Card className="p-10 max-w-md mx-auto text-center space-y-3">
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
      toast.error('Please upload a doctor prescription for Schedule H / H1 medicines.');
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
    toast.success(`Order #${order.id} placed! Handover OTP: ${order.otp}`);
    navigate(`/delivery/${order.id}`);
  };

  return (
    <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 space-y-4">
        <h1 className="text-2xl font-extrabold">Secure Checkout</h1>

        {/* Saved Addresses */}
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">1. Delivery Address</h2>
            <Button variant="outline" size="sm" onClick={() => setAddrModal(true)}><Plus className="w-3.5 h-3.5" /> Add</Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(user?.addresses ?? []).map((a) => (
              <button key={a.id} type="button" onClick={() => setAddrId(a.id)} className="text-left rounded-xl p-3 border text-xs cursor-pointer" style={{ background: selectedAddr?.id === a.id ? 'var(--brand-soft)' : 'var(--bg-surface)', borderColor: selectedAddr?.id === a.id ? 'var(--brand)' : 'var(--border-default)' }}>
                <div className="font-bold">{a.label} ({a.pincode})</div>
                <div className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>{a.line}</div>
              </button>
            ))}
          </div>
        </Card>

        {/* Prescription Upload */}
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">2. Prescription Upload</h2>
            <Badge tone={requiresRx ? 'warn' : 'ok'}>{requiresRx ? 'Required (H / H1)' : 'Optional (OTC)'}</Badge>
          </div>
          <label className="rounded-xl border-2 border-dashed p-4 flex flex-col items-center gap-1.5 cursor-pointer text-center" style={{ background: rxFile ? 'var(--ok-bg)' : 'var(--bg-subtle)', borderColor: rxFile ? 'var(--ok-border)' : 'var(--border-strong)' }}>
            <FileUp className="w-5 h-5" style={{ color: rxFile ? 'var(--ok)' : 'var(--brand)' }} />
            <span className="text-xs font-bold">{rxFile || 'Click to upload Rx PDF / Image'}</span>
            <input type="file" accept=".pdf,.png,.jpg,.jpeg" className="sr-only" onChange={(e) => { const n = e.target.files?.[0]?.name || 'Uploaded_Rx.pdf'; setRxFile(n); savePrescription(n); }} />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-2">
            {!rxFile ? (
              <button type="button" onClick={() => { setRxFile('Dr_Rao_Rx_2027.pdf'); savePrescription('Dr_Rao_Rx_2027.pdf'); }} className="text-xs font-bold underline cursor-pointer" style={{ color: 'var(--brand)' }}>
                Use sample verified Rx slip
              </button>
            ) : (
              <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Ready for pharmacist review</span>
            )}
            <Button variant="outline" size="sm" onClick={openRxScanner}>
              <FileScan className="w-3.5 h-3.5" /> Scan Rx with OCR
            </Button>
          </div>
        </Card>

        {/* Delivery Speed & Payment */}
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-bold">3. Speed &amp; Payment Method</h2>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <button type="button" onClick={() => setSpeed('EXPRESS')} className="p-3 rounded-xl border text-left cursor-pointer" style={{ background: speed === 'EXPRESS' ? 'var(--brand-soft)' : 'var(--bg-surface)', borderColor: speed === 'EXPRESS' ? 'var(--brand)' : 'var(--border-default)' }}>
              <div className="font-bold">Express 15-Min Cold-Chain</div>
              <div style={{ color: 'var(--text-secondary)' }}>Priority bike · ₹49 (Free ≥ ₹999)</div>
            </button>
            <button type="button" onClick={() => setSpeed('STANDARD')} className="p-3 rounded-xl border text-left cursor-pointer" style={{ background: speed === 'STANDARD' ? 'var(--brand-soft)' : 'var(--bg-surface)', borderColor: speed === 'STANDARD' ? 'var(--brand)' : 'var(--border-default)' }}>
              <div className="font-bold">Standard (35–45 min)</div>
              <div style={{ color: 'var(--text-secondary)' }}>Scheduled batch · ₹25</div>
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {(['UPI', 'CARD', 'COD', 'HOSPITAL_CREDIT'] as PaymentMode[]).map((m) => (
              <button key={m} type="button" onClick={() => setPayment(m)} className="h-10 rounded-xl border font-bold cursor-pointer" style={{ background: payment === m ? 'var(--brand)' : 'var(--bg-surface)', color: payment === m ? 'var(--brand-fg)' : 'var(--text-secondary)', borderColor: payment === m ? 'var(--brand)' : 'var(--border-default)' }}>
                {m.replace('_', ' ')}
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Summary */}
      <Card className="lg:col-span-5 p-5 space-y-3 lg:sticky lg:top-28">
        <h2 className="text-base font-extrabold">Order Summary</h2>
        <div className="space-y-1.5 text-xs border-b pb-3" style={{ borderColor: 'var(--border-default)' }}>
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
          <div className="border-t border-dashed pt-2.5 flex justify-between text-base font-extrabold" style={{ borderColor: 'var(--border-strong)' }}>
            <span>Total</span><span style={{ color: 'var(--brand)' }}>{formatINR(total)}</span>
          </div>
        </div>
        {requiresRx && (
          <div className="text-[11px] flex items-start gap-1.5 p-2.5 rounded-xl" style={{ background: 'var(--warn-bg)', color: 'var(--warn)' }}>
            <ShieldAlert className="w-4 h-4 shrink-0" /> Rx slip verified before rider dispatch.
          </div>
        )}
        <Button size="lg" variant="ok" className="w-full" onClick={handlePlace}>
          Place Order · {formatINR(total)}
        </Button>
      </Card>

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
