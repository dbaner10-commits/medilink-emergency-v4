import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, TileLayer } from 'react-leaflet';
import { Area, AreaChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeft, CheckCircle2, Circle, KeyRound, Printer, ThermometerSnowflake } from 'lucide-react';
import { toast } from 'sonner';
import { CORRIDORS, ORDER_STAGES } from '../../data/seed';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { formatINR } from '../../utils/format';
import { Badge, Button, Card } from '../../components/ui';

const pin = (t: string, bg: string) =>
  L.divIcon({
    className: '',
    html: `<div style="width:34px;height:34px;border-radius:9999px;background:${bg};color:#fff;border:3px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px;box-shadow:0 4px 12px rgba(0,0,0,0.3);">${t}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });

export default function DeliveryPage() {
  const { orderId } = useParams();
  const order = useMediLinkStore((s) => s.orders.find((o) => o.id === orderId));
  const store = useMediLinkStore((s) => s.stores.find((st) => st.id === order?.storeId));
  const { advanceOrder, confirmOtpDelivery } = useMediLinkStore();
  const [otpIn, setOtpIn] = useState('');
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setMapReady(true), 1200);
    return () => window.clearTimeout(t);
  }, []);

  if (!order) {
    return (
      <Card className="p-8 max-w-md mx-auto text-center space-y-3">
        <h1 className="font-bold">Order not found</h1>
        <Link to="/orders"><Button>Back to Orders</Button></Link>
      </Card>
    );
  }

  const curIdx = ORDER_STAGES.findIndex((s) => s.key === order.status);
  const rawProgress = ORDER_STAGES[curIdx]?.progress ?? 0.5;
  // Offset Rider marker slightly from H destination marker when ETA > 0 so pins never overlap
  const progress = order.etaMin > 0 ? Math.min(0.76, rawProgress) : rawProgress;
  const sLat = store?.lat ?? 19.0085;
  const sLng = store?.lng ?? 72.8432;
  const dLat = CORRIDORS[0].lat;
  const dLng = CORRIDORS[0].lng;
  const rLat = sLat + (dLat - sLat) * progress + (order.etaMin > 0 ? 0.00032 : 0);
  const rLng = sLng + (dLng - sLng) * progress + (order.etaMin > 0 ? 0.00038 : 0);

  const tempOk = order.coldBoxTempC >= 2 && order.coldBoxTempC <= 8;
  const sparkData =
    order.tempHistory && order.tempHistory.length > 0
      ? order.tempHistory
      : [
          { time: 'T-9', tempC: Number((order.coldBoxTempC - 0.3).toFixed(1)) },
          { time: 'T-6', tempC: Number((order.coldBoxTempC - 0.2).toFixed(1)) },
          { time: 'T-3', tempC: Number((order.coldBoxTempC - 0.1).toFixed(1)) },
          { time: 'Now', tempC: order.coldBoxTempC },
        ];

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <Link to="/orders">
          <Button variant="outline" size="sm"><ArrowLeft className="w-3.5 h-3.5" /> Orders</Button>
        </Link>
        {curIdx < ORDER_STAGES.length - 1 && (
          <Button
            variant="ok"
            size="sm"
            onClick={() => {
              const u = advanceOrder(order.id);
              if (u) toast.success(`Stage → ${u.status.replace(/_/g, ' ')}`);
            }}
          >
            Simulate Next Stage →
          </Button>
        )}
      </div>

      <div className="flex flex-wrap justify-between items-start gap-2">
        <div>
          <h1 className="text-2xl font-extrabold">
            Delivery <span className="font-mono" style={{ color: 'var(--brand)' }}>#{order.id}</span>
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {store?.name} → {order.deliveryAddress}
          </p>
        </div>
        <div className="flex gap-2">
          <Badge tone={order.rxStatus === 'VERIFIED' ? 'ok' : order.rxStatus === 'PENDING_VERIFY' ? 'warn' : 'neutral'}>
            Rx: {order.rxStatus.replace('_', ' ')}
          </Badge>
          <Badge tone={order.status === 'DELIVERED' ? 'ok' : 'brand'}>{order.status.replace(/_/g, ' ')}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 space-y-4">
          <Card className="overflow-hidden no-print">
            <div className="px-4 py-2.5 border-b text-xs font-bold flex justify-between" style={{ borderColor: 'var(--border-default)' }}>
              <span>Live Route Map (Rx → H)</span>
              <span className="inline-flex items-center gap-1 tabular-nums" style={{ color: tempOk ? 'var(--brand)' : 'var(--urgent)' }}>
                <ThermometerSnowflake className="w-3.5 h-3.5" /> {order.coldBoxTempC.toFixed(1)}°C
              </span>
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
                <TileLayer
                  attribution="&copy; OpenStreetMap"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  eventHandlers={{ load: () => setMapReady(true) }}
                />
                <Polyline positions={[[sLat, sLng], [dLat, dLng]]} pathOptions={{ color: '#0A4F62', weight: 4, dashArray: '8 6' }} />
                <Marker position={[sLat, sLng]} icon={pin('Rx', '#0A4F62')} />
                <Marker position={[dLat, dLng]} icon={pin('H', '#0E7A3B')} />
                <Marker position={[rLat, rLng]} icon={pin('Go', '#A65107')} />
              </MapContainer>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-extrabold mb-4">6-Stage Delivery Timeline</h2>
            <ol className="relative">
              {ORDER_STAGES.map((st, i) => {
                const done = i <= curIdx;
                const last = i === ORDER_STAGES.length - 1;
                const ev = order.timeline.find((t) => t.stage === st.key);
                const hist = order.statusHistory?.find((h) => h.status === st.key);
                const noteText = ev?.note ?? st.desc;
                const showActor = hist && !noteText.toLowerCase().includes(hist.actor.toLowerCase());
                return (
                  <li key={st.key} className={`relative flex items-start gap-3 ${last ? '' : 'pb-4'}`}>
                    {!last && (
                      <span
                        className="absolute left-[10px] top-5 bottom-0 w-0.5"
                        style={{ background: i < curIdx ? 'var(--ok)' : 'var(--border-default)' }}
                      />
                    )}
                    <span className="relative z-10 rounded-full" style={{ background: 'var(--bg-surface)' }}>
                      {done ? (
                        <CheckCircle2 className="w-5 h-5" style={{ color: i === curIdx ? 'var(--brand)' : 'var(--ok)' }} />
                      ) : (
                        <Circle className="w-5 h-5" style={{ color: 'var(--border-strong)' }} />
                      )}
                    </span>
                    <div className="text-xs flex-1">
                      <div className="flex justify-between font-bold">
                        <span>{st.title}</span>
                        {hist && (
                          <span className="font-mono font-normal" style={{ color: 'var(--text-muted)' }}>
                            {new Date(hist.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                      <div style={{ color: 'var(--text-secondary)' }}>
                        {noteText}
                        {showActor ? ` · by ${hist.actor}` : ''}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-4">
          {/* Courier + Cold-Chain Temp Sparkline Card */}
          <Card className="p-4 space-y-3 text-xs no-print">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Assigned Cold-Chain Courier
                </div>
                <div className="text-sm font-extrabold mt-0.5">{order.riderName}</div>
                <div className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                  {order.vehicleNo} · {order.riderPhone}
                </div>
              </div>
              <Badge tone={tempOk ? 'brand' : 'urgent'}>
                <ThermometerSnowflake className="w-3 h-3" /> {order.coldBoxTempC.toFixed(1)}°C
              </Badge>
            </div>

            <div className="rounded-xl border p-3 space-y-1.5" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}>
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span style={{ color: 'var(--text-secondary)' }}>Cold-Chain Temp Log</span>
                <span style={{ color: tempOk ? 'var(--ok)' : 'var(--urgent)' }}>2–8°C Safe Zone</span>
              </div>
              <div className="h-24 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sparkData} margin={{ top: 6, right: 6, left: -26, bottom: 0 }}>
                    <ReferenceArea y1={2} y2={8} fill="#22C55E" fillOpacity={0.14} />
                    <XAxis dataKey="time" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-default)',
                        borderRadius: '10px',
                        fontSize: '11px',
                        color: 'var(--text-primary)',
                      }}
                      formatter={(v: number) => [`${v.toFixed(1)}°C`, 'Box Temp']}
                    />
                    <Area
                      type="monotone"
                      dataKey="tempC"
                      stroke={tempOk ? '#0E7A3B' : '#B42318'}
                      strokeWidth={2.5}
                      fill={tempOk ? 'rgba(14,122,59,0.18)' : 'rgba(180,35,24,0.18)'}
                      isAnimationActive={false}
                      dot={{ r: 3 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-3 no-print" style={{ background: 'var(--brand-soft)', borderColor: 'var(--brand)' }}>
            <div className="text-xs font-bold uppercase flex items-center gap-1.5" style={{ color: 'var(--brand)' }}>
              <KeyRound className="w-4 h-4" /> Handover OTP
            </div>
            <div className="flex gap-2">
              {order.otp.split('').map((d, i) => (
                <span
                  key={i}
                  className="flex-1 h-12 rounded-xl border flex items-center justify-center font-mono text-xl font-extrabold"
                  style={{ background: 'var(--bg-surface)', borderColor: 'var(--brand)', color: 'var(--brand)' }}
                >
                  {d}
                </span>
              ))}
            </div>
            {order.status === 'OUT_FOR_DELIVERY' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (confirmOtpDelivery(order.id, otpIn)) {
                    toast.success('OTP Verified — Delivered!');
                    setOtpIn('');
                  } else toast.error(`Wrong OTP (demo: ${order.otp})`);
                }}
                className="flex gap-2 pt-1"
              >
                <input
                  value={otpIn}
                  onChange={(e) => setOtpIn(e.target.value)}
                  maxLength={4}
                  placeholder={`Enter ${order.otp}`}
                  className="flex-1 h-9 px-3 rounded-lg font-mono text-xs ml-input"
                />
                <Button type="submit" variant="ok" size="sm">Verify</Button>
              </form>
            )}
          </Card>

          <Card className="p-5 space-y-2.5 text-xs print-card tabular-nums">
            <div className="flex justify-between font-bold">
              <span>GST Tax Invoice</span>
              <span className="font-mono">#{order.billNo}</span>
            </div>
            {order.items.map((it) => (
              <div key={it.medicineId} className="flex justify-between">
                <span>{it.brand} × {it.qty}</span>
                <span>{formatINR(it.unitPrice * it.qty)}</span>
              </div>
            ))}
            {order.discount > 0 && (
              <div className="flex justify-between" style={{ color: 'var(--ok)' }}>
                <span>Discount</span>
                <span>-{formatINR(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between"><span>GST (12%)</span><span>{formatINR(order.gst)}</span></div>
            <div className="flex justify-between">
              <span>Delivery</span>
              <span>{order.deliveryFee === 0 ? 'FREE' : formatINR(order.deliveryFee)}</span>
            </div>
            <div
              className="border-t border-dashed pt-2 flex justify-between text-sm font-extrabold"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <span>Total ({order.paymentMode})</span>
              <span style={{ color: 'var(--brand)' }}>{formatINR(order.total)}</span>
            </div>
            <Button variant="outline" size="sm" className="w-full no-print" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" /> Print Invoice
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
