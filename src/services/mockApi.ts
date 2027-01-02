import type { Medicine, PharmacyStore, StoreInventoryItem } from '../types/models';
import { CORRIDORS } from '../data/seed';
import { useMediLinkStore } from '../store/useMediLinkStore';
import { estimateEtaMin, haversineMeters } from '../utils/format';

export const delay = (ms = 180) => new Promise((r) => setTimeout(r, ms));

export interface AvailabilityRow {
  store: PharmacyStore;
  medicine: Medicine;
  inv: StoreInventoryItem | null;
  qty: number;
  distanceMeters: number;
  etaMin: number;
  isExact: boolean;
}

export interface SearchOutput {
  exactMedicine: Medicine;
  substitutes: Medicine[];
  cheapestSub: { medicine: Medicine; store: PharmacyStore; qty: number; savings: number } | null;
  rows: AvailabilityRow[];
}

export const mockApi = {
  async search(
    query: string,
    hospitalIdOrPincode: string,
    opts: { openNow: boolean; only24x7: boolean; includeSubs: boolean; icuOnly: boolean; coldOnly: boolean; sort: 'NEAREST' | 'PRICE' | 'STOCK' }
  ): Promise<SearchOutput> {
    await delay(140);
    const { medicines, stores, hospitals } = useMediLinkStore.getState();
    const hosp =
      hospitals.find((h) => h.id === hospitalIdOrPincode) ??
      hospitals.find((h) => h.pincode === hospitalIdOrPincode) ??
      hospitals[0];
    const corridor = hosp
      ? { pincode: hosp.pincode, label: `${hosp.pincode} · ${hosp.name}`, hospitalName: hosp.name, lat: hosp.lat, lng: hosp.lng }
      : CORRIDORS[0];
    const q = query.trim().toLowerCase();

    const exactMedicine =
      medicines.find((m) => m.brand.toLowerCase() === q) ??
      medicines.find((m) => q && (m.brand.toLowerCase().includes(q) || m.salt.toLowerCase().includes(q) || m.category.toLowerCase().includes(q))) ??
      medicines[0];

    const substitutes = medicines
      .filter((m) => m.salt.toLowerCase() === exactMedicine.salt.toLowerCase() && m.id !== exactMedicine.id)
      .sort((a, b) => a.price - b.price);

    let cheapestSub: SearchOutput['cheapestSub'] = null;
    for (const sub of substitutes) {
      const store = stores.find((st) => st.isOpen && (st.inventory.find((i) => i.medicineId === sub.id)?.qty ?? 0) > 0);
      if (store) {
        const qty = store.inventory.find((i) => i.medicineId === sub.id)?.qty ?? 0;
        const savings = Math.max(0, exactMedicine.price - sub.price);
        cheapestSub = { medicine: sub, store, qty, savings };
        break;
      }
    }

    const rows: AvailabilityRow[] = stores
      .filter((st) => (!opts.openNow || st.isOpen) && (!opts.only24x7 || st.is24x7))
      .map((store) => {
        const distanceMeters = haversineMeters(corridor.lat, corridor.lng, store.lat, store.lng);
        const etaMin = estimateEtaMin(distanceMeters);
        const exactInv = store.inventory.find((i) => i.medicineId === exactMedicine.id) ?? null;
        if (exactInv && exactInv.qty > 0) {
          return { store, medicine: exactMedicine, inv: exactInv, qty: exactInv.qty, distanceMeters, etaMin, isExact: true };
        }
        if (opts.includeSubs) {
          for (const sub of substitutes) {
            const subInv = store.inventory.find((i) => i.medicineId === sub.id);
            if (subInv && subInv.qty > 0) {
              return { store, medicine: sub, inv: subInv, qty: subInv.qty, distanceMeters, etaMin, isExact: false };
            }
          }
        }
        return { store, medicine: exactMedicine, inv: exactInv, qty: 0, distanceMeters, etaMin, isExact: true };
      })
      .filter((r) => (!opts.icuOnly || r.medicine.icuCritical) && (!opts.coldOnly || r.medicine.coldChain))
      .sort((a, b) => {
        if ((a.qty > 0) !== (b.qty > 0)) return a.qty > 0 ? -1 : 1;
        if (opts.sort === 'PRICE') return a.medicine.price - b.medicine.price;
        if (opts.sort === 'STOCK') return b.qty - a.qty;
        if (a.isExact !== b.isExact) return a.isExact ? -1 : 1;
        return a.distanceMeters - b.distanceMeters;
      });

    return { exactMedicine, substitutes, cheapestSub, rows };
  },
};
