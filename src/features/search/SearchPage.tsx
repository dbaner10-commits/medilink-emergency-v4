import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Clock, MapPin, Plus, Radio, RotateCcw, Search, SearchX, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useCartStore } from '../../store/useCartStore';
import { mockApi, type AvailabilityRow, type SearchOutput } from '../../services/mockApi';
import { formatDistance, formatINR, isNearExpiry } from '../../utils/format';
import { Badge, Button, Card, Modal } from '../../components/ui';
import SearchMap from './SearchMap';

export default function SearchPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { hospitals, selectedHospitalId, setSelectedHospitalId, stores, createHold, sosMode, setSosMode } = useMediLinkStore();
  const { addItem } = useCartStore();

  const [query, setQuery] = useState(params.get('q') ?? 'Meropenem 1g Injection');
  const [debounced, setDebounced] = useState(query);
  const [openNow, setOpenNow] = useState(true);
  const [only24x7, setOnly24x7] = useState(false);
  const [includeSubs, setIncludeSubs] = useState(true);
  const [icuOnly, setIcuOnly] = useState(false);
  const [coldOnly, setColdOnly] = useState(false);
  const [sort, setSort] = useState<'NEAREST' | 'PRICE' | 'STOCK'>('NEAREST');
  const [out, setOut] = useState<SearchOutput | null>(null);
  const [loading, setLoading] = useState(true);
  const [selId, setSelId] = useState('apollo');
  const [pingOpen, setPingOpen] = useState(false);

  const activeHospital = hospitals.find((h) => h.id === selectedHospitalId) ?? hospitals[0];
  const corridor = {
    pincode: activeHospital.pincode,
    label: `${activeHospital.pincode} · ${activeHospital.name}`,
    hospitalName: activeHospital.name,
    lat: activeHospital.lat,
    lng: activeHospital.lng,
  };

  useEffect(() => {
    const qParam = params.get('q');
    if (qParam && qParam !== query) {
      setQuery(qParam);
      setDebounced(qParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebounced(query);
      const n = new URLSearchParams(params);
      if (query.trim()) n.set('q', query.trim());
      else n.delete('q');
      setParams(n, { replace: true });
    }, 180);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const eff24x7 = sosMode || only24x7;
  const effIcu = sosMode || icuOnly;
  const effCold = sosMode || coldOnly;

  useEffect(() => {
    let alive = true;
    setLoading(true);
    mockApi
      .search(debounced, selectedHospitalId, {
        openNow,
        only24x7: eff24x7,
        includeSubs,
        icuOnly: effIcu,
        coldOnly: effCold,
        sort,
      })
      .then((res) => {
        if (!alive) return;
        setOut(res);
        setLoading(false);
        if (res.rows.length > 0 && !res.rows.some((r) => r.store.id === selId)) {
          setSelId(res.rows[0].store.id);
        }
      });
    return () => { alive = false; };
  }, [debounced, selectedHospitalId, openNow, eff24x7, includeSubs, effIcu, effCold, sort, stores, selId]);

  const resetFilters = () => {
    setOpenNow(true);
    setOnly24x7(false);
    setIncludeSubs(true);
    setIcuOnly(false);
    setColdOnly(false);
    setSosMode(false);
    setSort('NEAREST');
    setQuery('Meropenem 1g Injection');
    toast.info('Filters reset to default');
  };

  const handleAdd = (r: AvailabilityRow, isSub = !r.isExact) => {
    addItem({ medicineId: r.medicine.id, storeId: r.store.id, qty: 1, isSubstitute: isSub });
    toast.success(`Added ${r.medicine.brand} (${r.store.name})`);
  };

  const handleHold = (r: AvailabilityRow) => {
    const h = createHold(r.store.id, r.medicine.id, 1);
    if (!h) { toast.error('Insufficient stock'); return; }
    toast.success(`15-min Hold #${h.id} locked at ${r.store.name}`);
    navigate('/orders');
  };

  return (
    <div className="space-y-6 ml-animate-in">
      {/* Clean Filter Bar */}
      <Card className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search brand, salt, or category…"
              className="w-full h-10 pl-10 pr-3 rounded-full text-sm ml-input"
            />
          </div>
          <select
            value={selectedHospitalId}
            onChange={(e) => setSelectedHospitalId(e.target.value)}
            className="h-10 px-3.5 rounded-full text-xs font-semibold ml-input max-w-[230px]"
            aria-label="Hospital Corridor Anchor"
          >
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>Anchor: {h.name} ({h.pincode})</option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'NEAREST' | 'PRICE' | 'STOCK')}
            className="h-10 px-3.5 rounded-full text-xs font-semibold ml-input"
          >
            <option value="NEAREST">Sort: Nearest</option>
            <option value="PRICE">Sort: Lowest Price</option>
            <option value="STOCK">Sort: Highest Stock</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {[
            ['Open Now', openNow, () => setOpenNow((v) => !v)],
            ['24×7 Only', eff24x7, () => { if (sosMode) setSosMode(false); setOnly24x7((v) => !v); }],
            ['Same Salt OK', includeSubs, () => setIncludeSubs((v) => !v)],
            ['ICU Critical', effIcu, () => { if (sosMode) setSosMode(false); setIcuOnly((v) => !v); }],
            ['Cold-Chain', effCold, () => { if (sosMode) setSosMode(false); setColdOnly((v) => !v); }],
          ].map(([label, on, fn]) => (
            <button
              key={label as string}
              type="button"
              onClick={fn as () => void}
              className="px-3.5 py-1.5 rounded-full border font-semibold cursor-pointer transition-colors"
              style={{
                background: on ? 'var(--brand-soft)' : 'var(--bg-surface)',
                color: on ? 'var(--brand)' : 'var(--text-secondary)',
                borderColor: on ? 'var(--brand)' : 'var(--border-default)',
              }}
            >
              {label as string}
            </button>
          ))}
        </div>
      </Card>

      {/* AI Salt-Match Smart Banner (Violet accent) */}
      {out?.cheapestSub && (
        <section
          className="ml-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ background: 'var(--violet-bg)', borderColor: 'var(--violet-border)', borderLeft: '4px solid var(--violet)' }}
        >
          <div className="space-y-1">
            <Badge tone="violet"><Sparkles className="w-3.5 h-3.5" /> AI Salt-Match · 100% Identical</Badge>
            <div className="text-sm font-bold">
              Cheaper match for {out.exactMedicine.brand}: <span style={{ color: 'var(--violet)' }}>{out.cheapestSub.medicine.brand}</span> at <strong>{out.cheapestSub.store.name}</strong>
            </div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {out.exactMedicine.salt} · <strong>{formatINR(out.cheapestSub.medicine.price)}</strong>
              {out.cheapestSub.savings > 0 && (
                <span className="ml-2 font-bold" style={{ color: 'var(--ok)' }}>Save {formatINR(out.cheapestSub.savings)}</span>
              )}
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button
              variant="violet"
              onClick={() => {
                addItem({ medicineId: out.cheapestSub!.medicine.id, storeId: out.cheapestSub!.store.id, qty: 1, isSubstitute: true });
                toast.success(`Added ${out.cheapestSub!.medicine.brand} from ${out.cheapestSub!.store.name}`);
              }}
            >
              Add Substitute
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const h = createHold(out.cheapestSub!.store.id, out.cheapestSub!.medicine.id, 1);
                if (h) { toast.success(`Hold #${h.id} locked`); navigate('/orders'); }
              }}
            >
              Hold 15m
            </Button>
          </div>
        </section>
      )}

      {/* Balanced 7:5 Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          {loading && !out ? (
            [1, 2, 3].map((k) => <div key={k} className="h-32 rounded-2xl ml-skeleton" />)
          ) : out && out.rows.length === 0 ? (
            <Card className="p-10 text-center space-y-3">
              <span className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center" style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)' }}>
                <SearchX className="w-6 h-6" />
              </span>
              <h2 className="text-base font-extrabold">No matching pharmacies for current filters</h2>
              <p className="text-xs max-w-sm mx-auto" style={{ color: 'var(--text-secondary)' }}>
                Broaden your search or reset active Cold-Chain / 24×7 / ICU filters to see nearby stores.
              </p>
              <Button onClick={resetFilters}><RotateCcw className="w-3.5 h-3.5" /> Reset Filters</Button>
            </Card>
          ) : (
            out?.rows.map((r) => {
              const oos = r.qty === 0;
              const nearExp = r.inv ? isNearExpiry(r.inv.expiryDate) : false;
              return (
                <Card
                  key={r.store.id}
                  hover={!oos}
                  onClick={() => setSelId(r.store.id)}
                  className={`p-5 cursor-pointer ${oos ? 'opacity-80' : ''}`}
                  style={{
                    ...(oos ? { borderStyle: 'dashed', background: 'var(--bg-subtle)' } : {}),
                    ...(selId === r.store.id ? { borderColor: 'var(--brand)', boxShadow: '0 0 0 2px color-mix(in srgb, var(--brand) 16%, transparent)' } : {}),
                  }}
                >
                  <div className="flex flex-col sm:flex-row justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold">{r.store.name}</h2>
                        <Badge tone={oos ? 'neutral' : !r.isExact ? 'violet' : 'ok'}>
                          {oos ? 'Out of Stock' : !r.isExact ? `Salt Alt · ${r.qty}` : `In Stock · ${r.qty}`}
                        </Badge>
                        {nearExp && !oos && <Badge tone="warn">Exp {r.inv?.expiryDate}</Badge>}
                      </div>
                      <Link
                        to={`/medicine/${r.medicine.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-xs font-semibold hover:underline block truncate"
                        style={{ color: 'var(--brand)' }}
                      >
                        {r.medicine.brand} · {r.medicine.salt}
                      </Link>
                      <div className="text-xs tabular-nums flex flex-wrap items-center gap-x-2" style={{ color: 'var(--text-secondary)' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>{formatDistance(r.distanceMeters)}</strong>
                        <span>· {r.etaMin} min ETA</span>
                        <span>· <strong style={{ color: 'var(--text-primary)' }}>{formatINR(r.medicine.price)}</strong></span>
                        <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          <MapPin className="w-3 h-3" /> {r.store.address}
                        </span>
                      </div>
                    </div>
                    <div className="flex sm:flex-col gap-2 shrink-0 sm:w-36 justify-center">
                      {oos ? (
                        <Button variant="urgent" onClick={(e) => { e.stopPropagation(); setPingOpen(true); }}>
                          <Radio className="w-3.5 h-3.5" /> Quick-Ping
                        </Button>
                      ) : (
                        <>
                          <Button onClick={(e) => { e.stopPropagation(); handleAdd(r); }}>
                            <Plus className="w-3.5 h-3.5" /> Add to Cart
                          </Button>
                          <Button variant="outline" onClick={(e) => { e.stopPropagation(); handleHold(r); }}>
                            <Clock className="w-3.5 h-3.5" style={{ color: 'var(--warn)' }} /> Hold 15m
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>

        <div className="lg:col-span-5">
          <Card className="overflow-hidden lg:sticky lg:top-32">
            <div className="px-5 py-3 border-b text-xs font-bold flex justify-between" style={{ borderColor: 'var(--border-default)' }}>
              <span>{corridor.hospitalName} Corridor</span>
              <span style={{ color: 'var(--text-muted)' }}>Live Map</span>
            </div>
            <SearchMap corridor={corridor} rows={out?.rows ?? []} selectedId={selId} onSelect={setSelId} />
          </Card>
        </div>
      </div>

      <Modal open={pingOpen} onClose={() => setPingOpen(false)} title="Quick-Ping 5 Nearby Stores" subtitle={`Urgent stock alert for ${query}`}>
        <div className="space-y-4 text-xs">
          <p style={{ color: 'var(--text-secondary)' }}>
            Broadcasts an urgent restock inquiry to all licensed pharmacies around {corridor.hospitalName}.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPingOpen(false)}>Cancel</Button>
            <Button variant="urgent" onClick={() => { setPingOpen(false); toast.success('Quick-Ping sent to nearby pharmacies!'); }}>
              Send Ping
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
