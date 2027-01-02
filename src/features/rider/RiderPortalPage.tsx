import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer } from 'react-leaflet';
import { Bike, CheckCircle2, KeyRound, Navigation, Phone, ShieldCheck, ThermometerSnowflake } from 'lucide-react';
import { toast } from 'sonner';
import { AVG_DISPATCH_MIN, CORRIDORS, ORDER_STAGES } from '../../data/seed';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useAuthStore } from '../../store/useAuthStore';
import { Badge, Button, Card } from '../../components/ui';

const pin = (t: string, bg: string) =>
  L.divIcon({
    className: '',
    html: `<div style="width:32px;height:32px;border-radius:9999px;background:${bg};color:#fff;border:3px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:10px;box-shadow:0 4px 10px rgba(0,0,0,0.3);">${t}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });

export default function RiderPortalPage() {
  const { user } = useAuthStore();
  const { orders, stores, advanceOrder, updateColdBoxTemp, confirmOtpDelivery } = useMediLinkStore();
  const [online, setOnline] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setMapReady(true), 1200);
    return () => window.clearTimeout(t);
  }, []);

  const queue = orders.filter((o) =>
    ['PACKED_COLD_CHAIN', 'RIDER_DISPATCHED', 'OUT_FOR_DELIVERY'].includes(o.status)
  );
  const deliveredCount = orders.filter((o) => o.status === 'DELIVERED').length;
  const activeOrder = queue.find((o) => o.id === selectedOrderId) ?? queue[0];
  const activeStore = stores.find((s) => s.id === activeOrder?.storeId);
  const sLat = activeStore?.lat ?? 19.0085;
  const sLng = activeStore?.lng ?? 72.8432;
  const dLat = CORRIDORS[0].lat;
  const dLng = CORRIDORS[0].lng;
  const rawProg = activeOrder ? (ORDER_STAGES.find((s) => s.key === activeOrder.status)?.progress ?? 0.5) : 0.5;
  const eta = activeOrder?.etaMin ?? 0;
  const prog = eta > 0 ? Math.min(0.76, rawProg) : rawProg;
  const rLat = sLat + (dLat - sLat) * prog + (eta > 0 ? 0.00032 : 0);
  const rLng = sLng + (dLng - sLng) * prog + (eta > 0 ? 0.00038 : 0);

  const handlePickup = (orderId: string) => {
    advanceOrder(orderId, 'OUT_FOR_DELIVERY', user?.name ?? 'Vikram Singh', 'RIDER');
    toast.success(`Picked up #${orderId} — route started!`);
  };

  const handleVerify = (orderId: string, expectedOtp: string) => {
    const val = (otpInputs[orderId] ?? '').trim();
    if (!confirmOtpDelivery(orderId, val, user?.name ?? 'Vikram Singh')) {
      toast.error(`Wrong OTP. Expected demo OTP: ${expectedOtp}`);
      return;
    }
    toast.success(`Order #${orderId} delivered & OTP verified!`);
    setOtpInputs((prev) => ({ ...prev, [orderId]: '' }));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 ml-animate-in">
      {/* Compact Shift Header */}
      <Card className="p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0" style={{ background: online ? 'var(--orange-bg)' : 'var(--bg-subtle)', color: online ? 'var(--orange)' : 'var(--text-muted)' }}>
            <Bike className="w-5 h-5" />
          </span>
          <div>
            <div className="text-sm font-extrabold flex items-center gap-2">
              {user?.name ?? 'Vikram Singh'}
              <Badge tone={online ? 'ok' : 'neutral'}>{online ? 'On Shift' : 'Offline'}</Badge>
            </div>
            <div className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
              MH-01-EM-4092 · SLA {AVG_DISPATCH_MIN}m · {deliveredCount} delivered
            </div>
          </div>
        </div>
        <Button variant={online ? 'outline' : 'ok'} size="sm" onClick={() => setOnline((v) => !v)}>
          {online ? 'Go Offline' : 'Go Online'}
        </Button>
      </Card>

      {/* Route Map */}
      {activeOrder && (
        <Card className="overflow-hidden">
          <div className="px-5 py-3 border-b flex items-center justify-between text-xs" style={{ borderColor: 'var(--border-default)' }}>
            <span className="font-bold">Active Route · #{activeOrder.id}</span>
            <a href={`tel:${activeOrder.riderPhone}`} className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--brand)' }}>
              <Phone className="w-3.5 h-3.5" /> Call Drop
            </a>
          </div>
          <div className="relative h-64 w-full">
            {!mapReady && (
              <div className="absolute inset-0 z-10 ml-skeleton flex items-center justify-center pointer-events-none">
                <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: 'var(--bg-surface)', color: 'var(--brand)' }}>
                  Loading Route Map…
                </span>
              </div>
            )}
            <MapContainer center={[(sLat + dLat) / 2, (sLng + dLng) / 2]} zoom={15} className="h-full w-full" scrollWheelZoom={false}>
              <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" eventHandlers={{ load: () => setMapReady(true) }} />
              <Polyline positions={[[sLat, sLng], [dLat, dLng]]} pathOptions={{ color: '#4F46E5', weight: 4, dashArray: '8 6' }} />
              <Marker position={[sLat, sLng]} icon={pin('Rx', '#4F46E5')} />
              <Marker position={[dLat, dLng]} icon={pin('H', '#059669')} />
              <Marker position={[rLat, rLng]} icon={pin('Go', '#EA580C')} />
            </MapContainer>
          </div>
        </Card>
      )}

      {/* Centered Dispatch Cards */}
      <div className="space-y-4">
        <h2 className="text-base font-extrabold">Assigned Dispatches ({queue.length})</h2>
        {queue.length === 0 ? (
          <Card className="p-10 text-center space-y-2">
            <CheckCircle2 className="w-9 h-9 mx-auto" style={{ color: 'var(--ok)' }} />
            <div className="text-sm font-bold">All dispatches delivered!</div>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>New packed orders appear here automatically.</p>
          </Card>
        ) : queue.map((o) => {
          const store = stores.find((s) => s.id === o.storeId);
          const tempOk = o.coldBoxTempC >= 2 && o.coldBoxTempC <= 8;
          return (
            <Card
              key={o.id}
              onClick={() => setSelectedOrderId(o.id)}
              className="p-5 sm:p-6 space-y-4 cursor-pointer"
              style={activeOrder?.id === o.id ? { borderColor: 'var(--orange)' } : undefined}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-extrabold">#{o.id}</span>
                  <Badge tone={o.status === 'OUT_FOR_DELIVERY' ? 'orange' : 'blue'}>{o.status.replace(/_/g, ' ')}</Badge>
                </div>
                <Badge tone={tempOk ? 'blue' : 'urgent'}>
                  <ThermometerSnowflake className="w-3.5 h-3.5" /> {o.coldBoxTempC.toFixed(1)}°C
                </Badge>
              </div>
              <div className="text-xs space-y-1">
                <div className="text-sm font-bold">{o.items.map((i) => `${i.brand} × ${i.qty}`).join(', ')}</div>
                <div style={{ color: 'var(--text-secondary)' }}><strong>Pickup:</strong> {store?.name}</div>
                <div style={{ color: 'var(--text-secondary)' }}><strong>Drop:</strong> {o.deliveryAddress}</div>
              </div>
              <div className="rounded-xl p-3 border space-y-1" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }} onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between text-[11px] font-bold">
                  <span>Cold-Box Temp (2–8°C Safe)</span>
                  <span className="font-mono tabular-nums" style={{ color: tempOk ? 'var(--ok)' : 'var(--urgent)' }}>{o.coldBoxTempC.toFixed(1)}°C</span>
                </div>
                <input type="range" min={1} max={10} step={0.1} value={o.coldBoxTempC} onChange={(e) => updateColdBoxTemp(o.id, Number(e.target.value))} className="w-full accent-indigo-600 cursor-pointer" />
              </div>
              <div className="flex flex-wrap gap-2.5" onClick={(e) => e.stopPropagation()}>
                {o.status !== 'OUT_FOR_DELIVERY' ? (
                  <Button size="lg" variant="orange" className="flex-1 sm:flex-none" onClick={() => handlePickup(o.id)}>
                    <Navigation className="w-4 h-4" /> Pick Up &amp; Start Route
                  </Button>
                ) : (
                  <form onSubmit={(e) => { e.preventDefault(); handleVerify(o.id, o.otp); }} className="flex flex-wrap gap-2 flex-1">
                    <div className="relative flex-1 min-w-[160px]">
                      <KeyRound className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--brand)' }} />
                      <input value={otpInputs[o.id] ?? ''} onChange={(e) => setOtpInputs((prev) => ({ ...prev, [o.id]: e.target.value }))} maxLength={4} placeholder={`4-Digit OTP (${o.otp})`} className="w-full h-11 pl-10 pr-3 rounded-xl font-mono text-sm ml-input tabular-nums" />
                    </div>
                    <Button type="submit" size="lg" variant="ok"><ShieldCheck className="w-4 h-4" /> Verify OTP</Button>
                  </form>
                )}
                <Link to={`/delivery/${o.id}`}><Button variant="outline" size="lg">Tracker</Button></Link>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
