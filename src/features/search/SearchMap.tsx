import { useEffect, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import type { CorridorPincode } from '../../types/models';
import type { AvailabilityRow } from '../../services/mockApi';
import { formatDistance, formatINR } from '../../utils/format';

const pin = (txt: string, bg: string, sz = 32) =>
  L.divIcon({
    className: '',
    html: `<div style="width:${sz}px;height:${sz}px;border-radius:9999px;background:${bg};color:#fff;border:3px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px;box-shadow:0 4px 12px rgba(0,0,0,0.3);">${txt}</div>`,
    iconSize: [sz, sz],
    iconAnchor: [sz / 2, sz / 2],
  });

function Pan({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [map, center]);
  return null;
}

export default function SearchMap({
  corridor,
  rows,
  selectedId,
  onSelect,
}: {
  corridor: CorridorPincode;
  rows: AvailabilityRow[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const [ready, setReady] = useState(false);
  const sel = rows.find((r) => r.store.id === selectedId);
  const center: [number, number] = sel ? [sel.store.lat, sel.store.lng] : [corridor.lat, corridor.lng];

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 1200);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="relative h-[440px] w-full">
      {!ready && (
        <div className="absolute inset-0 z-10 ml-skeleton flex flex-col items-center justify-center gap-2 pointer-events-none">
          <div className="px-3 py-1.5 rounded-full text-xs font-bold shadow-sm" style={{ background: 'var(--bg-surface)', color: 'var(--brand)' }}>
            Loading Parel Corridor Map…
          </div>
        </div>
      )}
      <MapContainer center={center} zoom={14} className="h-full w-full" scrollWheelZoom={false}>
        <TileLayer
          attribution="&copy; OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{ load: () => setReady(true) }}
        />
        <Pan center={center} />
        <Marker position={[corridor.lat, corridor.lng]} icon={pin('H', '#0A4F62', 34)}>
          <Popup><strong>{corridor.hospitalName}</strong> ({corridor.pincode})</Popup>
        </Marker>
        {rows.map((r) => {
          const bg = r.qty === 0 ? '#64748B' : !r.isExact ? '#D97706' : '#0E7A3B';
          const lbl = r.qty === 0 ? '0' : !r.isExact ? 'Alt' : String(r.qty);
          return (
            <Marker
              key={r.store.id}
              position={[r.store.lat, r.store.lng]}
              icon={pin(lbl, bg, r.store.id === selectedId ? 38 : 30)}
              eventHandlers={{ click: () => onSelect(r.store.id) }}
            >
              <Popup>
                <strong>{r.store.name}</strong><br />
                {r.medicine.brand}: {r.qty} left<br />
                {formatDistance(r.distanceMeters)} · {formatINR(r.medicine.price)}
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
