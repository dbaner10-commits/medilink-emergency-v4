import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, ShoppingCart, Truck, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useCartStore } from '../../store/useCartStore';
import { formatINR } from '../../utils/format';
import { Badge, Button, Card } from '../../components/ui';

export default function OrdersPage() {
  const { holds, orders, medicines, stores, cancelHold, expireHold, convertHold } = useMediLinkStore();
  const { addItem } = useCartStore();
  const [tab, setTab] = useState<'ORDERS' | 'HOLDS'>('ORDERS');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      useMediLinkStore.getState().holds.forEach((h) => {
        if (h.status === 'ACTIVE' && new Date(h.expiresAt).getTime() <= t) {
          expireHold(h.id);
          toast.info(`Hold #${h.id} expired — stock restored`);
        }
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [expireHold]);

  const activeHolds = holds.filter((h) => h.status === 'ACTIVE');

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">Orders &amp; 15-Min Holds</h1>
        <div className="inline-flex p-1 rounded-xl border text-xs font-bold" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
          <button type="button" onClick={() => setTab('ORDERS')} className="px-3.5 py-1.5 rounded-lg cursor-pointer" style={{ background: tab === 'ORDERS' ? 'var(--bg-surface)' : 'transparent', color: tab === 'ORDERS' ? 'var(--brand)' : 'var(--text-secondary)' }}>Orders ({orders.length})</button>
          <button type="button" onClick={() => setTab('HOLDS')} className="px-3.5 py-1.5 rounded-lg cursor-pointer" style={{ background: tab === 'HOLDS' ? 'var(--bg-surface)' : 'transparent', color: tab === 'HOLDS' ? 'var(--brand)' : 'var(--text-secondary)' }}>Holds ({activeHolds.length})</button>
        </div>
      </div>

      {tab === 'HOLDS' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {holds.length === 0 ? <Card className="p-8 text-center text-xs col-span-2">No holds yet.</Card> : holds.map((h) => {
            const med = medicines.find((m) => m.id === h.medicineId);
            const store = stores.find((s) => s.id === h.storeId);
            const sec = Math.max(0, Math.floor((new Date(h.expiresAt).getTime() - now) / 1000));
            const mmss = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
            return (
              <Card key={h.id} className="p-4 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <div className="font-mono text-xs font-bold" style={{ color: 'var(--brand)' }}>#{h.id}</div>
                    <div className="text-sm font-bold">{med?.brand ?? h.medicineId} × {h.qty}</div>
                    <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>{store?.name ?? h.storeId}</div>
                  </div>
                  {h.status === 'ACTIVE' ? (
                    <Badge tone={sec < 180 ? 'urgent' : 'warn'} className="font-mono tabular-nums"><Clock className="w-3 h-3" /> {mmss}</Badge>
                  ) : <Badge tone="neutral">{h.status}</Badge>}
                </div>
                {h.status === 'ACTIVE' && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="ok" className="flex-1" onClick={() => { convertHold(h.id); addItem({ medicineId: h.medicineId, storeId: h.storeId, qty: h.qty, isSubstitute: false }); toast.success('Moved hold into cart'); }}>
                      <ShoppingCart className="w-3.5 h-3.5" /> Move to Cart
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => { cancelHold(h.id); toast.info('Hold cancelled & stock restored'); }}>
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orders.map((o) => {
            const st = stores.find((s) => s.id === o.storeId);
            return (
              <Card key={o.id} hover className="p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold" style={{ color: 'var(--brand)' }}>#{o.id}</span>
                  <Badge tone={o.status === 'DELIVERED' ? 'ok' : 'brand'}>{o.status.replace(/_/g, ' ')}</Badge>
                </div>
                <div className="text-sm font-bold">{o.items[0]?.brand}{o.items.length > 1 ? ` +${o.items.length - 1} items` : ''}</div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>{st?.name} → {o.deliveryAddress}</div>
                <div className="flex items-center justify-between pt-1 text-xs tabular-nums">
                  <span>OTP <strong>{o.otp}</strong> · <strong>{formatINR(o.total)}</strong></span>
                  <Link to={`/delivery/${o.id}`}><Button size="sm"><Truck className="w-3.5 h-3.5" /> Track <ArrowRight className="w-3.5 h-3.5" /></Button></Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
