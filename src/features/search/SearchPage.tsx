import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Clock, MapPin, Plus, Radio, RotateCcw, Search, SearchX, Sparkles, ThermometerSnowflake } from 'lucide-react';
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

  // Sync URL ?q changes coming from Header search / category pills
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
    return () => {
      alive = false;
    };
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
    if (!h) {
      toast.error('Insufficient stock');
      return;
    }
    toast.success(`15-min Hold #${h.id} locked at ${r.store.name}`);
    navigate('/orders');
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--brand)' }} />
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
            className="h-10 px-3.5 rounded-full text-xs font-bold ml-input max-w-[230px]"
            aria-label="Hospital Corridor Anchor"
          >
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>
                Anchor: {h.name} ({h.pincode})
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'NEAREST' | 'PRICE' | 'STOCK')}
            className="h-10 px-3.5 rounded-full text-xs font-bold ml-input"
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
            ['Same Salt Substitutes', includeSubs, () => setIncludeSubs((v) => !v)],
            ['ICU Critical', effIcu, () => { if (sosMode) setSosMode(false); setIcuOnly((v) => !v); }],
            ['Cold-Chain', effCold, () => { if (sosMode) setSosMode(false); setColdOnly((v) => !v); }],
          ].map(([label, on, fn]) => (
            <button
              key={label as string}
              type="button"
              onClick={fn as () => void}
              className="px-3.5 py-1.5 rounded-full border font-semibold cursor-pointer transition-colors"
              style={{
                background: on ? 'var(--brand)' : 'var(--bg-surface)',
                color: on ? 'var(--brand-fg)' : 'var(--text-secondary)',
                borderColor: on ? 'var(--brand)' : 'var(--border-default)',
              }}
            >
              {label as string}
            </button>
          ))}
        </div>
      </Card>

      {out?.cheapestSub && (
        <section
          className="ml-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{ background: 'var(--warn-bg)', borderColor: 'var(--warn-border)', borderLeft: '4px solid var(--warn)' }}
        >
          <div className="space-y-1">
            <Badge tone="warn">
              <Sparkles className="w-3.5 h-3.5" /> AI Salt-Match · 100% Same Salt
            </Badge>
            <div className="text-sm font-bold">
              Substitute for <strong>{out.exactMedicine.brand}</strong>: &ldquo;{out.cheapestSub.medicine.brand}&rdquo; at{' '}
              <strong>{out.cheapestSub.store.name}</strong>
            </div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {out.exactMedicine.salt} · <strong>{formatINR(out.cheapestSub.medicine.price)}</strong>
              {out.cheapestSub.savings > 0 && (
                <span className="ml-2 font-bold" style={{ color: 'var(--ok)' }}>
                  Save {formatINR(out.cheapestSub.savings)}
                </span>
              )}
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button
              variant="warn"
              onClick={() => {
                addItem({
                  medicineId: out.cheapestSub!.medicine.id,
                  storeId: out.cheapestSub!.store.id,
                  qty: 1,
                  isSubstitute: true,
                });
                toast.success(`Added substitute ${out.cheapestSub!.medicine.brand} from ${out.cheapestSub!.store.name}`);
              }}
            >
              Add Substitute
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const h = createHold(out.cheapestSub!.store.id, out.cheapestSub!.medicine.id, 1);
                if (h) {
                  toast.success(`Hold #${h.id} locked at ${out.cheapestSub!.store.name}`);
                  navigate('/orders');
                }
              }}
            >
              Hold 15m
            </Button>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 space-y-3">
          {loading && !out ? (
            [1, 2, 3].map((k) => <div key={k} className="h-32 rounded-2xl ml-skeleton" />)
          ) : out && out.rows.length === 0 ? (
            <Card className="p-10 text-center space-y-3">
              <span
                className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center"
                style={{ background: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
              >
                <SearchX className="w-6 h-6" />
              </span>
              <h2 className="text-base font-extrabold">No matching pharmacies for current filters</h2>
              <p className="text-xs max-w-sm mx-auto" style={{ color: 'var(--text-secondary)' }}>
                {sosMode
                  ? 'SOS / ICU Mode only shows 24×7 cold-chain ICU stock. Turn off extra filters or reset to see all nearby pharmacies.'
                  : 'Try broadening your search or disabling strict Cold-Chain / 24×7 / ICU filters.'}
              </p>
              <Button onClick={resetFilters}>
                <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
              </Button>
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
                  className={`p-4 cursor-pointer ${oos ? 'opacity-85' : ''}`}
                  style={{
                    ...(oos ? { borderStyle: 'dashed', background: 'var(--bg-subtle)' } : {}),
                    ...(selId === r.store.id ? { borderColor: 'var(--brand)' } : {}),
                  }}
                >
                  <div className="flex flex-col sm:flex-row justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold">{r.store.name}</h2>
                        <Badge tone={oos ? 'neutral' : !r.isExact ? 'warn' : 'ok'}>
                          {oos ? 'Out of Stock' : !r.isExact ? `Salt Alt · ${r.qty}` : `In Stock · ${r.qty}`}
                        </Badge>
                        <Badge tone={r.medicine.schedule === 'OTC' ? 'ok' : 'neutral'}>{r.medicine.schedule}</Badge>
                        {r.medicine.coldChain && !oos && (
                          <Badge tone="brand">
                            <ThermometerSnowflake className="w-3 h-3" /> 2–8°C
                          </Badge>
                        )}
                        {nearExp && !oos && <Badge tone="urgent">Exp {r.inv?.expiryDate}</Badge>}
                      </div>
                      <div className="text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>{formatDistance(r.distanceMeters)}</strong> · {r.etaMin} min ETA ·{' '}
                        <strong style={{ color: 'var(--brand)' }}>{formatINR(r.medicine.price)}</strong> · Batch{' '}
                        <span className="font-mono">{r.inv?.batchNo ?? '—'}</span>
                      </div>
                      <Link
                        to={`/medicine/${r.medicine.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-xs font-bold hover:underline inline-block"
                      >
                        {r.medicine.brand}{' '}
                        <span className="font-normal" style={{ color: 'var(--text-secondary)' }}>
                          ({r.medicine.salt})
                        </span>
                      </Link>
                      <div className="text-[11px] flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                        <MapPin className="w-3 h-3" /> {r.store.address}
                      </div>
                    </div>
                    <div className="flex sm:flex-col gap-2 shrink-0 sm:w-36">
                      {oos ? (
                        <Button
                          variant="urgent"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPingOpen(true);
                          }}
                        >
                          <Radio className="w-3.5 h-3.5" /> Quick-Ping
                        </Button>
                      ) : (
                        <>
                          <Button onClick={(e) => { e.stopPropagation(); handleAdd(r); }}>
                            <Plus className="w-3.5 h-3.5" /> Add to Cart
                          </Button>
                          <Button variant="outline" onClick={(e) => { e.stopPropagation(); handleHold(r); }}>
                            <Clock className="w-3.5 h-3.5" /> Hold 15m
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
            <div className="px-4 py-2.5 border-b text-xs font-bold flex justify-between" style={{ borderColor: 'var(--border-default)' }}>
              <span>Corridor Map · {corridor.hospitalName}</span>
              <span style={{ color: 'var(--text-secondary)' }}>Green · Amber · Out</span>
            </div>
            <SearchMap corridor={corridor} rows={out?.rows ?? []} selectedId={selId} onSelect={setSelId} />
          </Card>
        </div>
      </div>

      <Modal open={pingOpen} onClose={() => setPingOpen(false)} title="Quick-Ping 5 Nearby Stores" subtitle={`Urgent stock alert for ${query}`}>
        <div className="space-y-3 text-xs">
          <p style={{ color: 'var(--text-secondary)' }}>
            Simulates broadcasting an urgent restock inquiry to all licensed pharmacies around {corridor.hospitalName}.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPingOpen(false)}>Cancel</Button>
            <Button
              variant="urgent"
              onClick={() => {
                setPingOpen(false);
                toast.success('Quick-Ping sent to nearby pharmacies!');
              }}
            >
              Send Ping
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
