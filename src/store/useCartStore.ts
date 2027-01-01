import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CartItem } from '../types/models';
import { safeStorage } from './safeStorage';

interface CartState {
  items: CartItem[];
  drawerOpen: boolean;
  couponCode: string;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: CartItem) => void;
  updateQty: (medicineId: string, storeId: string, qty: number) => void;
  swapSubstitute: (oldMedId: string, storeId: string, newMedId: string) => void;
  removeItem: (medicineId: string, storeId: string) => void;
  applyCoupon: (code: string) => boolean;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      drawerOpen: false,
      couponCode: '',
      openDrawer: () => set({ drawerOpen: true }),
      closeDrawer: () => set({ drawerOpen: false }),
      addItem: (incoming) =>
        set((s) => {
          const idx = s.items.findIndex((i) => i.medicineId === incoming.medicineId && i.storeId === incoming.storeId);
          if (idx >= 0) {
            const items = [...s.items];
            items[idx] = { ...items[idx], qty: items[idx].qty + incoming.qty };
            return { items, drawerOpen: true };
          }
          return { items: [...s.items, incoming], drawerOpen: true };
        }),
      updateQty: (medicineId, storeId, qty) =>
        set((s) => ({
          items: qty <= 0
            ? s.items.filter((i) => !(i.medicineId === medicineId && i.storeId === storeId))
            : s.items.map((i) => (i.medicineId === medicineId && i.storeId === storeId ? { ...i, qty } : i)),
        })),
      swapSubstitute: (oldMedId, storeId, newMedId) =>
        set((s) => ({
          items: s.items.map((i) =>
            i.medicineId === oldMedId && i.storeId === storeId ? { ...i, medicineId: newMedId, isSubstitute: true } : i
          ),
        })),
      removeItem: (medicineId, storeId) =>
        set((s) => ({ items: s.items.filter((i) => !(i.medicineId === medicineId && i.storeId === storeId)) })),
      applyCoupon: (code) => {
        const up = code.trim().toUpperCase();
        if (up === 'ER10' || up === 'HOSP20' || up === '') {
          set({ couponCode: up });
          return true;
        }
        return false;
      },
      clearCart: () => set({ items: [], couponCode: '' }),
    }),
    { name: 'medilink-v4-cart', storage: createJSONStorage(() => safeStorage), partialize: (s) => ({ items: s.items, couponCode: s.couponCode }) }
  )
);
