import { useEffect, useState } from 'react';
import { CheckCircle2, FileScan, FileUp, ShoppingCart, Sparkles, ThermometerSnowflake } from 'lucide-react';
import { toast } from 'sonner';
import { useMediLinkStore } from '../../store/useMediLinkStore';
import { useCartStore } from '../../store/useCartStore';
import { useAuthStore } from '../../store/useAuthStore';
import { formatINR } from '../../utils/format';
import { Badge, Button, Modal } from '../../components/ui';

const MATCHED_IDS = ['m01', 'm09', 'm20'];

export default function RxScannerModal({
  onFileSelected,
}: {
  onFileSelected?: (fileName: string) => void;
}) {
  const { rxScannerOpen, closeRxScanner, medicines, stores, pushNotification } = useMediLinkStore();
  const { addItem, openDrawer } = useCartStore();
  const { savePrescription } = useAuthStore();

  const [phase, setPhase] = useState<'IDLE' | 'SCANNING' | 'DONE'>('IDLE');
  const [fileName, setFileName] = useState('');

  useEffect(() => {
    if (!rxScannerOpen) {
      setPhase('IDLE');
      setFileName('');
    }
  }, [rxScannerOpen]);

  const startScan = (name: string) => {
    setFileName(name);
    setPhase('SCANNING');
    savePrescription(name);
    onFileSelected?.(name);
    window.setTimeout(() => {
      setPhase('DONE');
      pushNotification({
        title: 'Smart Rx Scan Complete',
        body: `Extracted 3 medicines from ${name} ready to add to cart.`,
        category: 'RX',
      });
    }, 1200);
  };

  const matched = MATCHED_IDS.map((id) => {
    const med = medicines.find((m) => m.id === id);
    const store = stores.find((st) => st.isOpen && (st.inventory.find((i) => i.medicineId === id)?.qty ?? 0) > 0) ?? stores[0];
    return med && store ? { med, store, qty: store.inventory.find((i) => i.medicineId === id)?.qty ?? 0 } : null;
  }).filter((x): x is NonNullable<typeof x> => Boolean(x));

  const addAll = () => {
    matched.forEach(({ med, store }) => {
      addItem({ medicineId: med.id, storeId: store.id, qty: 1, isSubstitute: false });
    });
    toast.success(`Added all ${matched.length} scanned medicines to cart!`);
    closeRxScanner();
    openDrawer();
  };

  return (
    <Modal
      open={rxScannerOpen}
      onClose={closeRxScanner}
      title="Smart Prescription Scanner"
      subtitle="OCR Demo · Upload any Rx slip or scan a sample ICU prescription"
      maxWidth="max-w-lg"
    >
      {phase === 'IDLE' && (
        <div className="space-y-4">
          <label
            className="rounded-2xl border-2 border-dashed p-8 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors hover:border-[var(--brand)]"
            style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-strong)' }}
          >
            <span className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}>
              <FileUp className="w-6 h-6" />
            </span>
            <span className="text-sm font-bold">Drop Rx image / PDF or click to browse</span>
            <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              Supports handwritten &amp; printed prescriptions (PNG, JPG, PDF)
            </span>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0]?.name || 'Uploaded_Rx_2027.jpg';
                startScan(f);
              }}
            />
          </label>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>No file handy? Try instant demo scan:</span>
            <Button variant="outline" size="sm" onClick={() => startScan('Dr_Rao_ICU_Emergency_Rx.pdf')}>
              <FileScan className="w-3.5 h-3.5" /> Scan Sample ICU Rx
            </Button>
          </div>
        </div>
      )}

      {phase === 'SCANNING' && (
        <div className="space-y-4">
          <div
            className="relative rounded-2xl border overflow-hidden h-52 flex flex-col items-center justify-center p-6 text-center"
            style={{ background: 'linear-gradient(145deg, #07222C, #0C3A48)', borderColor: 'var(--brand)' }}
          >
            <div className="ml-scan-beam" />
            <FileScan className="w-10 h-10 text-cyan-300 mb-3 animate-pulse" />
            <div className="text-sm font-extrabold text-white font-display">Scanning {fileName}…</div>
            <div className="text-xs text-cyan-200/80 mt-1">Matching salts &amp; live Parel pharmacy stock</div>
          </div>
          <div className="space-y-2">
            <div className="h-3 w-3/4 rounded-full ml-skeleton" />
            <div className="h-3 w-1/2 rounded-full ml-skeleton" />
          </div>
        </div>
      )}

      {phase === 'DONE' && (
        <div className="space-y-4">
          <div
            className="rounded-2xl p-3 border flex items-center justify-between gap-2 text-xs"
            style={{ background: 'var(--ok-bg)', borderColor: 'var(--ok-border)', color: 'var(--ok)' }}
          >
            <span className="inline-flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> Extracted {matched.length} medicines from {fileName}
            </span>
            <Badge tone="ok"><Sparkles className="w-3 h-3" /> OCR Match</Badge>
          </div>

          <div className="space-y-2.5">
            {matched.map(({ med, store, qty }) => (
              <div
                key={med.id}
                className="rounded-2xl p-3.5 border flex items-center justify-between gap-3"
                style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border-default)' }}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-extrabold">{med.brand}</span>
                    <Badge tone={med.schedule === 'OTC' ? 'ok' : 'warn'}>{med.schedule}</Badge>
                    {med.coldChain && (
                      <Badge tone="brand">
                        <ThermometerSnowflake className="w-3 h-3" /> 2–8°C
                      </Badge>
                    )}
                  </div>
                  <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {med.salt} · {store.name} ({qty > 0 ? `${qty} left` : 'Nearby Alt'})
                  </div>
                </div>
                <strong className="text-xs font-extrabold tabular-nums shrink-0" style={{ color: 'var(--brand)' }}>
                  {formatINR(med.price)}
                </strong>
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-1">
            <Button variant="ok" size="lg" className="flex-1" onClick={addAll}>
              <ShoppingCart className="w-4 h-4" /> Add All to Cart
            </Button>
            <Button variant="outline" size="lg" onClick={() => setPhase('IDLE')}>
              Re-scan
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
