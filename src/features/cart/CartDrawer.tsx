import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Minus, Plus, Sparkles, Tag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useCartStore } from '../../store/useCartStore';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { formatINR } from '../../utils/format';
import { Badge, Button, Drawer } from '../../components/ui';

export default function CartDrawer() {
  const navigate = useNavigate();
  const { items, drawerOpen, couponCode, closeDrawer, updateQty, removeItem, swapSubstitute, applyCoupon } = useCartStore();
  const { medicines, stores } = useMediLinkStore();
  const [codeInput, setCodeInput] = useState(couponCode);

  const enriched = items
    .map((ci) => {
      const med = medicines.find((m) => m.id === ci.medicineId);
      const store = stores.find((s) => s.id === ci.storeId);
      if (!med || !store) return null;
      const cheaperSub = medicines
        .filter((m) => m.salt.toLowerCase() === med.salt.toLowerCase() && m.id !== med.id && m.price < med.price)
        .sort((a, b) => a.price - b.price)[0];
      return { ci, med, store, cheaperSub };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const subtotal = enriched.reduce((sum, e) => sum + e.med.price * e.ci.qty, 0);
  const discRate = couponCode === 'HOSP20' ? 0.2 : couponCode === 'ER10' ? 0.1 : 0;
  const discount = Math.round(subtotal * discRate);
  const freeTarget = 999;
  const freePct = Math.min(100, Math.round((subtotal / freeTarget) * 100));

  const handleCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (applyCoupon(codeInput)) toast.success(codeInput.trim() ? `Coupon ${codeInput.trim().toUpperCase()} applied!` : 'Coupon cleared');
    else toast.error('Try coupon ER10 (10% off) or HOSP20 (20% off)');
  };

  return (
    <Drawer open={drawerOpen} onClose={closeDrawer} title={`Your Cart (${items.reduce((s, i) => s + i.qty, 0)})`} subtitle="Express 15-min cold-chain checkout">
      {enriched.length === 0 ? (
        <div className="text-center py-12 space-y-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
          <p>Your cart is empty.</p>
          <Button onClick={() => { closeDrawer(); navigate('/search'); }}>Browse Medicines</Button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Free Delivery Bar */}
          <div className="rounded-xl p-3 border space-y-1.5 text-xs" style={{ background: 'var(--ok-bg)', borderColor: 'var(--ok-border)' }}>
            <div className="font-bold" style={{ color: 'var(--ok)' }}>
              {subtotal >= freeTarget ? 'FREE Express Delivery unlocked!' : `Add ${formatINR(freeTarget - subtotal)} more for FREE Express Delivery`}
            </div>
            <div className="h-1.5 rounded-full overflow-hidden bg-white/70"><div className="h-full rounded-full" style={{ width: `${freePct}%`, background: 'var(--ok)' }} /></div>
          </div>

          <div className="space-y-3">
            {enriched.map(({ ci, med, store, cheaperSub }) => (
              <div key={`${ci.medicineId}-${ci.storeId}`} className="rounded-xl p-3 border space-y-2" style={{ borderColor: 'var(--border-default)' }}>
                <div className="flex justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{med.brand} {ci.isSubstitute && <Badge tone="warn">Sub</Badge>}</div>
                    <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>{store.name} · {formatINR(med.price)}</div>
                  </div>
                  <button type="button" onClick={() => removeItem(ci.medicineId, ci.storeId)} className="p-1 cursor-pointer" style={{ color: 'var(--urgent)' }} aria-label="Remove"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center border rounded-lg overflow-hidden" style={{ borderColor: 'var(--border-default)' }}>
                    <button type="button" onClick={() => updateQty(ci.medicineId, ci.storeId, ci.qty - 1)} className="w-7 h-7 flex items-center justify-center cursor-pointer"><Minus className="w-3 h-3" /></button>
                    <span className="w-7 text-center text-xs font-bold tabular-nums">{ci.qty}</span>
                    <button type="button" onClick={() => updateQty(ci.medicineId, ci.storeId, ci.qty + 1)} className="w-7 h-7 flex items-center justify-center cursor-pointer"><Plus className="w-3 h-3" /></button>
                  </div>
                  <strong className="text-xs tabular-nums">{formatINR(med.price * ci.qty)}</strong>
                </div>
                {cheaperSub && (
                  <button type="button" onClick={() => { swapSubstitute(ci.medicineId, ci.storeId, cheaperSub.id); toast.success(`Swapped to ${cheaperSub.brand}`); }} className="w-full px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center justify-between cursor-pointer" style={{ background: 'var(--warn-bg)', borderColor: 'var(--warn-border)', color: 'var(--warn)' }}>
                    <span className="inline-flex items-center gap-1"><Sparkles className="w-3 h-3" /> Swap to {cheaperSub.brand}</span>
                    <span>Save {formatINR((med.price - cheaperSub.price) * ci.qty)}</span>
                  </button>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleCoupon} className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
              <input value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="Coupon: ER10 or HOSP20" className="w-full h-9 pl-8 pr-2 rounded-lg text-xs ml-input uppercase" />
            </div>
            <Button type="submit" variant="outline" size="sm">Apply</Button>
          </form>

          <div className="pt-3 border-t space-y-1.5 text-xs tabular-nums" style={{ borderColor: 'var(--border-default)' }}>
            <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(subtotal)}</span></div>
            {discount > 0 && <div className="flex justify-between font-bold" style={{ color: 'var(--ok)' }}><span>Coupon ({couponCode})</span><span>-{formatINR(discount)}</span></div>}
            <Button size="lg" className="w-full mt-2" onClick={() => { closeDrawer(); navigate('/checkout'); }}>Proceed to Checkout</Button>
          </div>
        </div>
      )}
    </Drawer>
  );
}
