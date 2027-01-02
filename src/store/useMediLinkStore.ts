import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  AppNotification,
  AuditLog,
  CartItem,
  DosageForm,
  IndentUrgency,
  LicenseApp,
  Medicine,
  MedicineSchedule,
  Order,
  OrderStatus,
  Paybill,
  PaymentMode,
  PharmacyStore,
  StockHold,
  UserRole,
  WardIndent,
  WardIndentItem,
} from '../types/models';
import {
  CORRIDORS,
  ORDER_STAGES,
  SEED_AUDIT,
  SEED_HOLDS,
  SEED_INDENTS,
  SEED_LICENSES,
  SEED_MEDICINES,
  SEED_NOTIFICATIONS,
  SEED_ORDERS,
  SEED_PAYBILLS,
  SEED_STORES,
} from '../data/seed';
import { safeStorage } from './safeStorage';

export interface AddMedicineInput {
  brand: string;
  salt: string;
  manufacturer: string;
  dosageForm: DosageForm;
  packSize: string;
  mrp: number;
  price: number;
  category: string;
  schedule: MedicineSchedule;
  coldChain: boolean;
  icuCritical: boolean;
  storageNote: string;
  storeId: string;
  batchNo: string;
  expiryDate: string;
  openingQty: number;
  reorderLevel: number;
  actor: string;
}

interface MediLinkState {
  medicines: Medicine[];
  stores: PharmacyStore[];
  holds: StockHold[];
  orders: Order[];
  paybills: Paybill[];
  indents: WardIndent[];
  licenses: LicenseApp[];
  auditLogs: AuditLog[];
  notifications: AppNotification[];
  sosMode: boolean;
  rxScannerOpen: boolean;
  pincode: string;
  creditUsed: number;
  creditLimit: number;

  setPincode: (pin: string) => void;
  toggleSosMode: () => void;
  setSosMode: (on: boolean) => void;
  openRxScanner: () => void;
  closeRxScanner: () => void;
  pushNotification: (n: Omit<AppNotification, 'id' | 'read' | 'timestamp'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  toggleStoreOpen: (storeId: string) => void;
  addAudit: (actor: string, role: UserRole, action: string, target: string) => void;

  addMedicineToCatalog: (input: AddMedicineInput) => Medicine;
  updateInventoryItem: (storeId: string, medicineId: string, patch: { qty?: number; price?: number; batchNo?: string; expiryDate?: string }, actor?: string) => void;
  deleteInventoryItem: (storeId: string, medicineId: string, actor?: string) => void;

  createHold: (storeId: string, medicineId: string, qty: number, actor?: string) => StockHold | null;
  cancelHold: (holdId: string) => void;
  expireHold: (holdId: string) => void;
  convertHold: (holdId: string) => void;

  placeOrder: (p: {
    userId: string;
    storeId: string;
    cartItems: CartItem[];
    paymentMode: PaymentMode;
    deliveryAddress: string;
    deliverySpeed: 'EXPRESS' | 'STANDARD';
    prescriptionFile?: string;
    couponCode?: string;
    actor: string;
    role: UserRole;
  }) => Order | null;
  verifyOrderRx: (orderId: string, actor: string) => void;
  advanceOrder: (orderId: string, target?: OrderStatus, actor?: string, role?: UserRole) => Order | null;
  updateColdBoxTemp: (orderId: string, tempC: number) => void;
  confirmOtpDelivery: (orderId: string, otp: string, actor?: string) => boolean;

  recordPaybill: (p: {
    storeId: string;
    type: 'SALE' | 'PURCHASE';
    lines: { medicineId: string; qty: number }[];
    partyName: string;
    partyMobile: string;
    paymentMode: PaymentMode | 'CASH';
    actor: string;
  }) => Paybill | null;

  createIndent: (p: {
    ward: string;
    bedNo: string;
    doctorName: string;
    urgency: IndentUrgency;
    items: WardIndentItem[];
    userId: string;
  }) => WardIndent;

  reviewLicense: (id: string, decision: 'APPROVED' | 'REJECTED', note: string, actor: string) => void;

  resetDemoData: () => void;
}

const seedSnapshot = () => ({
  medicines: JSON.parse(JSON.stringify(SEED_MEDICINES)) as Medicine[],
  stores: JSON.parse(JSON.stringify(SEED_STORES)) as PharmacyStore[],
  holds: JSON.parse(JSON.stringify(SEED_HOLDS)) as StockHold[],
  orders: JSON.parse(JSON.stringify(SEED_ORDERS)) as Order[],
  paybills: JSON.parse(JSON.stringify(SEED_PAYBILLS)) as Paybill[],
  indents: JSON.parse(JSON.stringify(SEED_INDENTS)) as WardIndent[],
  licenses: JSON.parse(JSON.stringify(SEED_LICENSES)) as LicenseApp[],
  auditLogs: JSON.parse(JSON.stringify(SEED_AUDIT)) as AuditLog[],
  notifications: JSON.parse(JSON.stringify(SEED_NOTIFICATIONS)) as AppNotification[],
  sosMode: false,
  rxScannerOpen: false,
  pincode: CORRIDORS[0].pincode,
  creditUsed: 42500,
  creditLimit: 300000,
});

const makeNotif = (n: Omit<AppNotification, 'id' | 'read' | 'timestamp'>): AppNotification => ({
  ...n,
  id: `notif-${Date.now()}-${Math.floor(Math.random() * 999)}`,
  read: false,
  timestamp: new Date().toISOString(),
});

export const useMediLinkStore = create<MediLinkState>()(
  persist(
    (set, get) => ({
      ...seedSnapshot(),

      setPincode: (pincode) => set({ pincode }),
      toggleSosMode: () => set((s) => ({ sosMode: !s.sosMode })),
      setSosMode: (sosMode) => set({ sosMode }),
      openRxScanner: () => set({ rxScannerOpen: true }),
      closeRxScanner: () => set({ rxScannerOpen: false }),

      pushNotification: (n) =>
        set((s) => ({ notifications: [makeNotif(n), ...s.notifications].slice(0, 30) })),

      markNotificationRead: (id) =>
        set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),

      markAllNotificationsRead: () =>
        set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),

      toggleStoreOpen: (storeId) =>
        set((s) => ({ stores: s.stores.map((st) => (st.id === storeId ? { ...st, isOpen: !st.isOpen } : st)) })),

      addAudit: (actor, role, action, target) =>
        set((s) => ({
          auditLogs: [
            { id: `aud-${Date.now()}-${Math.floor(Math.random() * 999)}`, actor, role, action, target, timestamp: new Date().toISOString() },
            ...s.auditLogs,
          ],
        })),

      addMedicineToCatalog: (input) => {
        const med: Medicine = {
          id: `m-${Date.now().toString(36)}`,
          brand: input.brand.trim(),
          salt: input.salt.trim(),
          manufacturer: input.manufacturer.trim(),
          dosageForm: input.dosageForm,
          packSize: input.packSize.trim(),
          mrp: input.mrp,
          price: input.price,
          category: input.category,
          schedule: input.schedule,
          coldChain: input.coldChain,
          icuCritical: input.icuCritical,
          storageNote: input.storageNote.trim() || (input.coldChain ? 'Store at 2–8°C' : 'Store below 25°C'),
          addedByStoreId: input.storeId,
        };
        set((s) => ({
          medicines: [med, ...s.medicines],
          stores: s.stores.map((st) =>
            st.id === input.storeId
              ? {
                  ...st,
                  inventory: [
                    { medicineId: med.id, batchNo: input.batchNo, expiryDate: input.expiryDate, qty: input.openingQty, reorderLevel: input.reorderLevel },
                    ...st.inventory,
                  ],
                }
              : st
          ),
          auditLogs: [
            { id: `aud-${Date.now()}`, actor: input.actor, role: 'PHARMACY', action: 'ADDED_MEDICINE', target: `${med.brand} (${med.salt})`, timestamp: new Date().toISOString() },
            ...s.auditLogs,
          ],
          notifications: [
            makeNotif({
              title: 'New Medicine Published',
              body: `${med.brand} (${med.salt}) is now live in Search & AI Salt-Match.`,
              category: 'CATALOG',
              link: `/medicine/${med.id}`,
            }),
            ...s.notifications,
          ].slice(0, 30),
        }));
        return med;
      },

      updateInventoryItem: (storeId, medicineId, patch, actor = 'Pharmacy Desk') =>
        set((s) => {
          const med = s.medicines.find((m) => m.id === medicineId);
          const targetStore = s.stores.find((st) => st.id === storeId);
          const prevInv = targetStore?.inventory.find((i) => i.medicineId === medicineId);
          const nextQty = patch.qty !== undefined ? Math.max(0, patch.qty) : prevInv?.qty;
          const reorder = prevInv?.reorderLevel ?? 3;
          const lowTriggered = med && targetStore && patch.qty !== undefined && nextQty !== undefined && nextQty <= reorder;

          return {
            medicines: patch.price !== undefined
              ? s.medicines.map((m) => (m.id === medicineId ? { ...m, price: Math.max(1, patch.price!) } : m))
              : s.medicines,
            stores: s.stores.map((st) => {
              if (st.id !== storeId) return st;
              const exists = st.inventory.some((i) => i.medicineId === medicineId);
              const inventory = exists
                ? st.inventory.map((i) =>
                    i.medicineId === medicineId
                      ? {
                          ...i,
                          qty: patch.qty !== undefined ? Math.max(0, patch.qty) : i.qty,
                          batchNo: patch.batchNo ?? i.batchNo,
                          expiryDate: patch.expiryDate ?? i.expiryDate,
                        }
                      : i
                  )
                : [{ medicineId, batchNo: patch.batchNo ?? 'BT-NEW', expiryDate: patch.expiryDate ?? '2028-06', qty: Math.max(0, patch.qty ?? 0), reorderLevel: 3 }, ...st.inventory];
              return { ...st, inventory };
            }),
            auditLogs: [
              { id: `aud-${Date.now()}`, actor, role: 'PHARMACY', action: 'UPDATED_STOCK', target: medicineId, timestamp: new Date().toISOString() },
              ...s.auditLogs,
            ],
            notifications: lowTriggered
              ? [
                  makeNotif({
                    title: 'Low-Stock Alert',
                    body: `${med.brand} at ${targetStore.name} is at ${nextQty} unit(s).`,
                    category: 'STOCK',
                    link: '/pharmacy',
                  }),
                  ...s.notifications,
                ].slice(0, 30)
              : s.notifications,
          };
        }),

      deleteInventoryItem: (storeId, medicineId, actor = 'Pharmacy Desk') =>
        set((s) => ({
          stores: s.stores.map((st) =>
            st.id === storeId ? { ...st, inventory: st.inventory.filter((i) => i.medicineId !== medicineId) } : st
          ),
          auditLogs: [
            { id: `aud-${Date.now()}`, actor, role: 'PHARMACY', action: 'REMOVED_INVENTORY_ITEM', target: medicineId, timestamp: new Date().toISOString() },
            ...s.auditLogs,
          ],
        })),

      createHold: (storeId, medicineId, qty, actor = 'Customer') => {
        const s = get();
        const store = s.stores.find((x) => x.id === storeId);
        const inv = store?.inventory.find((i) => i.medicineId === medicineId);
        if (!store || !inv || inv.qty < qty || qty <= 0) return null;
        const hold: StockHold = {
          id: `HLD-${4100 + s.holds.length * 7 + Math.floor(Math.random() * 5)}`,
          storeId, medicineId, qty,
          createdAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 15 * 60000).toISOString(),
          status: 'ACTIVE',
        };
        set((prev) => ({
          holds: [hold, ...prev.holds],
          stores: prev.stores.map((st) =>
            st.id === storeId
              ? { ...st, inventory: st.inventory.map((i) => (i.medicineId === medicineId ? { ...i, qty: Math.max(0, i.qty - qty) } : i)) }
              : st
          ),
          auditLogs: [
            { id: `aud-${Date.now()}`, actor, role: 'PATIENT', action: 'CREATED_HOLD', target: hold.id, timestamp: new Date().toISOString() },
            ...prev.auditLogs,
          ],
        }));
        return hold;
      },

      cancelHold: (holdId) =>
        set((s) => {
          const h = s.holds.find((x) => x.id === holdId);
          if (!h || h.status !== 'ACTIVE') return s;
          return {
            holds: s.holds.map((x) => (x.id === holdId ? { ...x, status: 'CANCELLED' } : x)),
            stores: s.stores.map((st) =>
              st.id === h.storeId
                ? { ...st, inventory: st.inventory.map((i) => (i.medicineId === h.medicineId ? { ...i, qty: i.qty + h.qty } : i)) }
                : st
            ),
          };
        }),

      expireHold: (holdId) =>
        set((s) => {
          const h = s.holds.find((x) => x.id === holdId);
          if (!h || h.status !== 'ACTIVE') return s;
          return {
            holds: s.holds.map((x) => (x.id === holdId ? { ...x, status: 'EXPIRED' } : x)),
            stores: s.stores.map((st) =>
              st.id === h.storeId
                ? { ...st, inventory: st.inventory.map((i) => (i.medicineId === h.medicineId ? { ...i, qty: i.qty + h.qty } : i)) }
                : st
            ),
          };
        }),

      convertHold: (holdId) =>
        set((s) => ({ holds: s.holds.map((x) => (x.id === holdId ? { ...x, status: 'CONVERTED' } : x)) })),

      placeOrder: ({ userId, storeId, cartItems, paymentMode, deliveryAddress, deliverySpeed, prescriptionFile, couponCode, actor, role }) => {
        const s = get();
        const store = s.stores.find((x) => x.id === storeId) ?? s.stores[0];
        if (!store || cartItems.length === 0) return null;

        const orderItems = cartItems
          .map((ci) => {
            const med = s.medicines.find((m) => m.id === ci.medicineId);
            if (!med) return null;
            return {
              medicineId: med.id, brand: med.brand, salt: med.salt, qty: ci.qty,
              unitPrice: med.price, mrp: med.mrp, schedule: med.schedule, coldChain: med.coldChain, isSubstitute: ci.isSubstitute,
            };
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x));

        const subtotal = orderItems.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
        const discRate = couponCode === 'HOSP20' ? 0.2 : couponCode === 'ER10' ? 0.1 : 0;
        const discount = Math.round(subtotal * discRate);
        const taxable = Math.max(0, subtotal - discount);
        const gst = Math.round(taxable * 0.12);
        const deliveryFee = role === 'HOSPITAL' || taxable >= 999 ? 0 : deliverySpeed === 'EXPRESS' ? 49 : 25;
        const total = taxable + gst + deliveryFee;
        const requiresRx = orderItems.some((i) => i.schedule !== 'OTC');
        const billNo = `INV-2027-${1045 + s.paybills.length}`;
        const orderId = `ORD-2027-${8810 + s.orders.length}`;
        const otp = String(1000 + Math.floor(Math.random() * 8999));
        const hasCold = orderItems.some((i) => i.coldChain);
        const nowIso = new Date().toISOString();
        const startTemp = hasCold ? 4.0 : 23.0;
        const tStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });

        const order: Order = {
          id: orderId, userId, storeId: store.id, items: orderItems,
          subtotal, discount, gst, deliveryFee, total, paymentMode,
          prescriptionFile, rxStatus: requiresRx ? 'PENDING_VERIFY' : 'NOT_REQUIRED',
          deliveryAddress, deliverySpeed, status: 'ORDER_PLACED', otp,
          riderId: 'usr-rider', riderName: 'Vikram Singh', vehicleNo: 'MH-01-EM-4092', riderPhone: '+91 98204 11223',
          etaMin: deliverySpeed === 'EXPRESS' ? store.etaMin + 6 : store.etaMin + 24,
          coldBoxTempC: startTemp,
          tempHistory: [{ time: tStr, tempC: startTemp }],
          billNo, couponCode, createdAt: nowIso,
          timeline: [{ stage: 'ORDER_PLACED', label: 'Order Placed', note: `Bill #${billNo} generated (${paymentMode})`, timestamp: nowIso }],
          statusHistory: [{ status: 'ORDER_PLACED', timestamp: nowIso, actor }],
        };

        const billItems = orderItems.map((oi) => {
          const prevQty = store.inventory.find((x) => x.medicineId === oi.medicineId)?.qty ?? 0;
          return { medicineId: oi.medicineId, brand: oi.brand, qty: oi.qty, unitPrice: oi.unitPrice, prevQty, nextQty: Math.max(0, prevQty - oi.qty) };
        });
        const paybill: Paybill = {
          billNo, storeId: store.id, type: 'SALE', items: billItems,
          partyName: actor, partyMobile: '+919820011220', paymentMode, subtotal: taxable, gst, total, createdAt: nowIso,
        };

        set((prev) => ({
          orders: [order, ...prev.orders],
          paybills: [paybill, ...prev.paybills],
          creditUsed: paymentMode === 'HOSPITAL_CREDIT' ? prev.creditUsed + total : prev.creditUsed,
          stores: prev.stores.map((st) =>
            st.id !== store.id
              ? st
              : {
                  ...st,
                  lastBillNo: billNo,
                  inventory: st.inventory.map((inv) => {
                    const bought = orderItems.find((oi) => oi.medicineId === inv.medicineId);
                    return bought ? { ...inv, qty: Math.max(0, inv.qty - bought.qty) } : inv;
                  }),
                }
          ),
          auditLogs: [
            { id: `aud-${Date.now()}`, actor, role, action: 'PLACED_ORDER', target: `${orderId} (₹${total})`, timestamp: nowIso },
            ...prev.auditLogs,
          ],
          notifications: [
            makeNotif({
              title: `New Order #${orderId}`,
              body: `${orderItems[0]?.brand}${orderItems.length > 1 ? ` +${orderItems.length - 1} more` : ''} placed at ${store.name}.`,
              category: 'ORDER',
              link: `/delivery/${orderId}`,
            }),
            ...prev.notifications,
          ].slice(0, 30),
        }));
        return order;
      },

      verifyOrderRx: (orderId, actor) =>
        set((s) => ({
          orders: s.orders.map((o) => (o.id === orderId ? { ...o, rxStatus: 'VERIFIED' } : o)),
          auditLogs: [
            { id: `aud-${Date.now()}`, actor, role: 'PHARMACY', action: 'VERIFIED_RX', target: orderId, timestamp: new Date().toISOString() },
            ...s.auditLogs,
          ],
          notifications: [
            makeNotif({
              title: 'Prescription Verified',
              body: `${actor} approved Rx for #${orderId}.`,
              category: 'RX',
              link: `/delivery/${orderId}`,
            }),
            ...s.notifications,
          ].slice(0, 30),
        })),

      advanceOrder: (orderId, target, actor = 'Pharmacy Desk', role = 'PHARMACY') => {
        const s = get();
        const o = s.orders.find((x) => x.id === orderId);
        if (!o) return null;
        const curIdx = ORDER_STAGES.findIndex((st) => st.key === o.status);
        const nxtIdx = target ? ORDER_STAGES.findIndex((st) => st.key === target) : Math.min(ORDER_STAGES.length - 1, curIdx + 1);
        if (nxtIdx <= curIdx) return o;
        const meta = ORDER_STAGES[nxtIdx];
        const ts = new Date().toISOString();
        const updated: Order = {
          ...o, status: meta.key, etaMin: Math.max(0, (ORDER_STAGES.length - 1 - nxtIdx) * 3),
          timeline: [...o.timeline, { stage: meta.key, label: meta.title, note: meta.desc, timestamp: ts }],
          statusHistory: [...(o.statusHistory ?? []), { status: meta.key, timestamp: ts, actor }],
        };
        set((prev) => ({
          orders: prev.orders.map((x) => (x.id === orderId ? updated : x)),
          indents: meta.key === 'DELIVERED' ? prev.indents.map((ind) => (ind.linkedOrderId === orderId ? { ...ind, status: 'FULFILLED' } : ind)) : prev.indents,
          auditLogs: [
            { id: `aud-${Date.now()}`, actor, role, action: `ORDER_${meta.key}`, target: orderId, timestamp: ts },
            ...prev.auditLogs,
          ],
          notifications: [
            makeNotif({
              title: `${meta.title} · #${orderId}`,
              body: `${meta.desc} (${actor})`,
              category: meta.key === 'DELIVERED' || meta.key === 'OUT_FOR_DELIVERY' || meta.key === 'RIDER_DISPATCHED' ? 'RIDER' : 'ORDER',
              link: `/delivery/${orderId}`,
            }),
            ...prev.notifications,
          ].slice(0, 30),
        }));
        return updated;
      },

      updateColdBoxTemp: (orderId, tempC) =>
        set((prev) => {
          const val = Number(tempC.toFixed(1));
          const tStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
          return {
            orders: prev.orders.map((x) =>
              x.id === orderId
                ? {
                    ...x,
                    coldBoxTempC: val,
                    tempHistory: [...(x.tempHistory ?? [{ time: tStr, tempC: x.coldBoxTempC }]).slice(-9), { time: tStr, tempC: val }],
                  }
                : x
            ),
          };
        }),

      confirmOtpDelivery: (orderId, otp, actor = 'Vikram Singh') => {
        const o = get().orders.find((x) => x.id === orderId);
        if (!o || o.otp !== otp.trim()) return false;
        get().advanceOrder(orderId, 'DELIVERED', actor, 'RIDER');
        return true;
      },

      recordPaybill: ({ storeId, type, lines, partyName, partyMobile, paymentMode, actor }) => {
        const s = get();
        const store = s.stores.find((x) => x.id === storeId);
        if (!store || lines.length === 0) return null;
        const items = lines
          .map((l) => {
            const med = s.medicines.find((m) => m.id === l.medicineId);
            const inv = store.inventory.find((i) => i.medicineId === l.medicineId);
            if (!med) return null;
            const prevQty = inv?.qty ?? 0;
            const nextQty = type === 'SALE' ? Math.max(0, prevQty - l.qty) : prevQty + l.qty;
            return { medicineId: med.id, brand: med.brand, qty: l.qty, unitPrice: med.price, prevQty, nextQty };
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x));

        const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
        const gst = Math.round(subtotal * 0.12);
        const total = subtotal + gst;
        const billNo = `INV-2027-${1045 + s.paybills.length}`;
        const nowIso = new Date().toISOString();
        const bill: Paybill = { billNo, storeId, type, items, partyName, partyMobile, paymentMode, subtotal, gst, total, createdAt: nowIso };

        set((prev) => ({
          paybills: [bill, ...prev.paybills],
          stores: prev.stores.map((st) => {
            if (st.id !== storeId) return st;
            const nextInv = [...st.inventory];
            items.forEach((it) => {
              const idx = nextInv.findIndex((x) => x.medicineId === it.medicineId);
              if (idx >= 0) nextInv[idx] = { ...nextInv[idx], qty: it.nextQty };
              else nextInv.unshift({ medicineId: it.medicineId, batchNo: 'BT-POS', expiryDate: '2028-06', qty: it.nextQty, reorderLevel: 3 });
            });
            return { ...st, lastBillNo: billNo, inventory: nextInv };
          }),
          auditLogs: [
            { id: `aud-${Date.now()}`, actor, role: 'PHARMACY', action: `PAYBILL_${type}`, target: `${billNo} (₹${total})`, timestamp: nowIso },
            ...prev.auditLogs,
          ],
        }));
        return bill;
      },

      createIndent: ({ ward, bedNo, doctorName, urgency, items, userId }) => {
        const s = get();
        const bestStore = s.stores.find((st) =>
          items.every((it) => (st.inventory.find((x) => x.medicineId === it.medicineId)?.qty ?? 0) >= it.qty)
        ) ?? s.stores[0];

        let linkedOrderId: string | undefined;
        if (bestStore) {
          const ord = get().placeOrder({
            userId, storeId: bestStore.id,
            cartItems: items.map((it) => ({ medicineId: it.medicineId, storeId: bestStore.id, qty: it.qty, isSubstitute: false })),
            paymentMode: 'HOSPITAL_CREDIT',
            deliveryAddress: `${ward} (Bed ${bedNo}), City General Hospital`,
            deliverySpeed: 'EXPRESS',
            prescriptionFile: `${ward.replace(/\s+/g, '_')}_Indent.pdf`,
            actor: doctorName,
            role: 'HOSPITAL',
          });
          linkedOrderId = ord?.id;
        }

        const indent: WardIndent = {
          id: `IND-${505 + s.indents.length}`, ward, bedNo, doctorName, urgency, items,
          status: linkedOrderId ? 'DISPATCHED' : 'PENDING', linkedOrderId, createdAt: new Date().toISOString(),
        };
        set((prev) => ({ indents: [indent, ...prev.indents] }));
        return indent;
      },

      reviewLicense: (id, decision, note, actor) =>
        set((s) => {
          const app = s.licenses.find((l) => l.id === id);
          if (!app) return s;
          const exists = s.stores.some((st) => st.licenseNo === app.licenseNo);
          const addedStore: PharmacyStore | null =
            decision === 'APPROVED' && !exists
              ? {
                  id: `store-${app.id}`, name: app.pharmacyName, licenseNo: app.licenseNo, pincode: app.pincode,
                  distMeters: 880, etaMin: 10, is24x7: true, isOpen: true, rating: 4.8,
                  address: app.address, phone: app.mobile, lat: app.lat, lng: app.lng, lastBillNo: 'INV-INIT',
                  inventory: s.medicines.slice(0, 14).map((m, i) => ({
                    medicineId: m.id, batchNo: `BT-NEW-${i}`, expiryDate: '2028-05', qty: 6 + (i % 5), reorderLevel: 3,
                  })),
                }
              : null;
          return {
            licenses: s.licenses.map((l) => (l.id === id ? { ...l, status: decision, reviewNote: note || l.reviewNote } : l)),
            stores: addedStore ? [...s.stores, addedStore] : s.stores,
            auditLogs: [
              { id: `aud-${Date.now()}`, actor, role: 'ADMIN', action: `LICENSE_${decision}`, target: `${app.pharmacyName} (${app.licenseNo})`, timestamp: new Date().toISOString() },
              ...s.auditLogs,
            ],
          };
        }),

      resetDemoData: () => set(seedSnapshot()),
    }),
    {
      name: 'medilink-v4-1-state',
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({
        medicines: s.medicines,
        stores: s.stores,
        holds: s.holds,
        orders: s.orders,
        paybills: s.paybills,
        indents: s.indents,
        licenses: s.licenses,
        auditLogs: s.auditLogs,
        notifications: s.notifications,
        sosMode: s.sosMode,
        pincode: s.pincode,
        creditUsed: s.creditUsed,
        creditLimit: s.creditLimit,
      }),
    }
  )
);
