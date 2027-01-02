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
  const coldCompliant = orders.filter((o) => o.coldBoxTempC >= 2 && o.coldBoxTempC <= 8).length;
  const compliancePct = orders.length ? Math.round((coldCompliant / orders.length) * 100) : 100;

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
    toast.success(`Picked up #${orderId} — route started (OUT FOR DELIVERY)!`);
  };

  const handleVerify = (orderId: string, expectedOtp: string) => {
    const val = (otpInputs[orderId] ?? '').trim();
    if (!confirmOtpDelivery(orderId, val, user?.name ?? 'Vikram Singh')) {
      toast.error(`Wrong OTP. Expected demo OTP: ${expectedOtp}`);
      return;
    }
    toast.success(`Order #${orderId} delivered & OTP verified! Tracker updated live.`);
    setOtpInputs((prev) => ({ ...prev, [orderId]: '' }));
  };

  return (
    <div className="space-y-5">
      {/* Shift Header */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
            style={{ background: online ? 'var(--ok-bg)' : 'var(--bg-subtle)', color: online ? 'var(--ok)' : 'var(--text-muted)' }}
          >
            <Bike className="w-5 h-5" />
          </span>
          <div>
            <div className="text-sm font-extrabold flex items-center gap-2">
              {user?.name ?? 'Vikram Singh'}
              <Badge tone={online ? 'ok' : 'neutral'}>{online ? 'On Shift · Active' : 'Offline'}</Badge>
            </div>
            <div className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
              MH-01-EM-4092 · Cold-Chain Express Fleet
            </div>
          </div>
        </div>
        <Button variant={online ? 'outline' : 'ok'} size="sm" onClick={() => { setOnline((v) => !v); toast.info(online ? 'Shift paused (Offline)' : 'Back online for dispatches!'); }}>
          {online ? 'Go Offline' : 'Go Online'}
        </Button>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Active Dispatches', value: queue.length, color: 'var(--warn)' },
          { label: 'Delivered Today', value: deliveredCount, color: 'var(--ok)' },
          { label: 'Cold-Chain Compliance', value: `${compliancePct}%`, color: 'var(--brand)' },
          { label: 'Target SLA', value: `${AVG_DISPATCH_MIN} min`, color: 'var(--text-primary)' },
        ].map((k) => (
          <Card key={k.label} className="p-4">
            <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>{k.label}</div>
            <div className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1" style={{ color: k.color }}>{k.value}</div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Assigned Dispatches Queue */}
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-base font-extrabold">Assigned Cold-Chain Dispatches ({queue.length})</h2>
          {queue.length === 0 ? (
            <Card className="p-8 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 mx-auto" style={{ color: 'var(--ok)' }} />
              <div className="text-sm font-bold">All dispatches delivered!</div>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>New packed orders from pharmacies will appear here instantly.</p>
            </Card>
          ) : (
            queue.map((o) => {
              const store = stores.find((s) => s.id === o.storeId);
              const selected = activeOrder?.id === o.id;
              const tempOk = o.coldBoxTempC >= 2 && o.coldBoxTempC <= 8;
              return (
                <Card
                  key={o.id}
                  onClick={() => setSelectedOrderId(o.id)}
                  className="p-4 space-y-3 cursor-pointer"
                  style={selected ? { borderColor: 'var(--brand)' } : undefined}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold" style={{ color: 'var(--brand)' }}>#{o.id}</span>
                      <Badge tone={o.status === 'OUT_FOR_DELIVERY' ? 'ok' : 'warn'}>{o.status.replace(/_/g, ' ')}</Badge>
                    </div>
                    <Badge tone={tempOk ? 'brand' : 'urgent'}>
                      <ThermometerSnowflake className="w-3 h-3" /> {o.coldBoxTempC.toFixed(1)}°C {tempOk ? 'OK' : 'ALERT'}
                    </Badge>
                  </div>

                  <div className="text-xs space-y-1">
                    <div className="text-sm font-bold">{o.items.map((i) => `${i.brand} × ${i.qty}`).join(', ')}</div>
                    <div style={{ color: 'var(--text-secondary)' }}><strong>Pickup:</strong> {store?.name} ({store?.address})</div>
                    <div style={{ color: 'var(--text-secondary)' }}><strong>Drop:</strong> {o.deliveryAddress}</div>
                  </div>

                  {/* Cold-Box Temperature Slider */}
                  <div className="rounded-xl p-3 border space-y-1.5" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }} onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-between text-[11px] font-bold">
                      <span className="inline-flex items-center gap-1"><ThermometerSnowflake className="w-3.5 h-3.5" style={{ color: tempOk ? 'var(--brand)' : 'var(--urgent)' }} /> Live Cold-Box Temp Check (Target: 2–8°C)</span>
                      <span className="font-mono tabular-nums" style={{ color: tempOk ? 'var(--ok)' : 'var(--urgent)' }}>{o.coldBoxTempC.toFixed(1)}°C</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      step={0.1}
                      value={o.coldBoxTempC}
                      onChange={(e) => updateColdBoxTemp(o.id, Number(e.target.value))}
                      className="w-full accent-[var(--brand)] cursor-pointer"
                      aria-label={`Cold-box temperature for ${o.id}`}
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                    {o.status !== 'OUT_FOR_DELIVERY' ? (
                      <Button variant="ok" size="sm" onClick={() => handlePickup(o.id)}>
                        <Navigation className="w-3.5 h-3.5" /> Pick Up &amp; Start Route
                      </Button>
                    ) : (
                      <form
                        onSubmit={(e) => { e.preventDefault(); handleVerify(o.id, o.otp); }}
                        className="flex flex-wrap items-center gap-2 flex-1"
                      >
                        <div className="relative flex-1 min-w-[140px]">
                          <KeyRound className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--brand)' }} />
                          <input
                            value={otpInputs[o.id] ?? ''}
                            onChange={(e) => setOtpInputs((prev) => ({ ...prev, [o.id]: e.target.value }))}
                            maxLength={4}
                            placeholder={`Enter OTP (${o.otp})`}
                            className="w-full h-9 pl-8 pr-2 rounded-lg font-mono text-xs ml-input tabular-nums"
                          />
                        </div>
                        <Button type="submit" variant="ok" size="sm">
                          <ShieldCheck className="w-3.5 h-3.5" /> Verify OTP &amp; Deliver
                        </Button>
                      </form>
                    )}
                    <Link to={`/delivery/${o.id}`}><Button variant="outline" size="sm">Open Tracker</Button></Link>
                  </div>
                </Card>
              );
            })
          )}
        </div>

        {/* Route Map */}
        <div className="lg:col-span-5 space-y-3">
          <Card className="overflow-hidden lg:sticky lg:top-20">
            <div className="px-4 py-3 border-b flex items-center justify-between text-xs" style={{ borderColor: 'var(--border-default)' }}>
              <span className="font-bold">{activeOrder ? `Route: #${activeOrder.id}` : 'Fleet Route Map'}</span>
              {activeOrder && (
                <a href={`tel:${activeOrder.riderPhone}`} className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--brand)' }}>
                  <Phone className="w-3 h-3" /> Call Drop
                </a>
              )}
            </div>
            <div className="relative h-[380px] w-full">
              {!mapReady && (
                <div className="absolute inset-0 z-10 ml-skeleton flex items-center justify-center pointer-events-none">
                  <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: 'var(--bg-surface)', color: 'var(--brand)' }}>
                    Loading Fleet Map…
                  </span>
                </div>
              )}
              <MapContainer center={[(sLat + dLat) / 2, (sLng + dLng) / 2]} zoom={15} className="h-full w-full" scrollWheelZoom={false}>
                <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" eventHandlers={{ load: () => setMapReady(true) }} />
                {activeOrder && (
                  <>
                    <Polyline positions={[[sLat, sLng], [dLat, dLng]]} pathOptions={{ color: '#0A4F62', weight: 4, dashArray: '8 6' }} />
                    <Marker position={[sLat, sLng]} icon={pin('Rx', '#0A4F62')} />
                    <Marker position={[dLat, dLng]} icon={pin('H', '#0E7A3B')} />
                    <Marker position={[rLat, rLng]} icon={pin('Go', '#A65107')} />
                  </>
                )}
              </MapContainer>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
