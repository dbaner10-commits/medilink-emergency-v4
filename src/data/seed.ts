import type {
  AppNotification,
  AuditLog,
  CorridorPincode,
  HospitalOrg,
  Medicine,
  Order,
  OrderStatus,
  PartnerApplication,
  Paybill,
  PharmacyStore,
  StockHold,
  StoreInventoryItem,
  User,
  WardIndent,
} from '../types/models';

export const AVG_DISPATCH_MIN = 14;

export const ORDER_STAGES: { key: OrderStatus; title: string; desc: string; progress: number }[] = [
  { key: 'ORDER_PLACED', title: 'Order Placed', desc: 'Invoice generated & stock reserved', progress: 0.08 },
  { key: 'PHARMACY_ACCEPTED', title: 'Pharmacy Accepted', desc: 'Prescription checked by pharmacist', progress: 0.25 },
  { key: 'PACKED_COLD_CHAIN', title: 'Packed Cold-Chain', desc: 'Sealed tamper-evident pack', progress: 0.44 },
  { key: 'RIDER_DISPATCHED', title: 'Rider Dispatched', desc: 'Runner left pharmacy counter', progress: 0.65 },
  { key: 'OUT_FOR_DELIVERY', title: 'Out for Delivery', desc: 'Approaching drop gate / ward', progress: 0.84 },
  { key: 'DELIVERED', title: 'Delivered', desc: '4-digit handover OTP verified', progress: 1 },
];

export const CATEGORIES = [
  'ICU & Critical',
  'Antibiotics',
  'Cardiac',
  'Diabetes',
  'Respiratory',
  'Cold-Chain',
  'Fever & OTC',
] as const;

export const SEED_HOSPITALS: HospitalOrg[] = [
  {
    id: 'hosp-city-general',
    name: 'City General Hospital',
    regNo: 'MH-CEA-400012-104',
    type: 'Multispecialty',
    pincode: '400012',
    address: 'Dr. Ernest Borges Rd, Parel, Mumbai',
    lat: 19.0068,
    lng: 72.8415,
    icuBeds: 48,
    erPhone: '+91 22 2410 7000',
    medicalDirector: 'Dr. Ananya Rao',
    adminMobile: '+919820022330',
    creditLimit: 300000,
    creditUsed: 42500,
    is24x7: true,
    verified: true,
  },
  {
    id: 'hosp-apex-trauma',
    name: 'Apex Trauma Center',
    regNo: 'NABH-H-2026-0812',
    type: 'Trauma Center',
    pincode: '400014',
    address: 'Tilak Bridge Road, Dadar East, Mumbai',
    lat: 19.0165,
    lng: 72.8442,
    icuBeds: 32,
    erPhone: '+91 22 2418 9900',
    medicalDirector: 'Dr. Vivek Deshmukh',
    adminMobile: '+919820055440',
    creditLimit: 250000,
    creditUsed: 18400,
    is24x7: true,
    verified: true,
  },
];

export const CORRIDORS: CorridorPincode[] = SEED_HOSPITALS.map((h) => ({
  pincode: h.pincode,
  label: `${h.pincode} · ${h.name}`,
  hospitalName: h.name,
  lat: h.lat,
  lng: h.lng,
}));

export const DEMO_USERS: User[] = [
  {
    id: 'usr-patient',
    name: 'Rahul Sharma',
    mobile: '+919820011220',
    role: 'PATIENT',
    orgName: 'Personal Account',
    verified: true,
    addresses: [
      { id: 'addr-1', label: 'City General Gate 2', line: 'Dr. Ernest Borges Rd, Parel, Mumbai', pincode: '400012', lat: 19.0068, lng: 72.8415 },
      { id: 'addr-2', label: 'Home (Dadar East)', line: '402 Lotus Residency, Tilak Rd, Dadar East', pincode: '400014', lat: 19.0158, lng: 72.8448 },
    ],
    savedPrescriptions: ['Dr_Rao_ICU_Rx_2026.pdf'],
  },
  {
    id: 'usr-hospital',
    name: 'Dr. Ananya Rao',
    mobile: '+919820022330',
    role: 'HOSPITAL',
    orgName: 'City General Hospital',
    hospitalId: 'hosp-city-general',
    verified: true,
    addresses: [
      { id: 'addr-h1', label: 'ICU Ward 3 Pharmacy Desk', line: 'City General Hospital, Block A, Parel', pincode: '400012', lat: 19.0068, lng: 72.8415 },
    ],
    savedPrescriptions: ['ER_Standing_Indent_2026.pdf'],
  },
  {
    id: 'usr-pharmacy',
    name: 'Dr. S. Nair',
    mobile: '+919820144120',
    role: 'PHARMACY',
    orgName: 'Apollo Care Pharmacy',
    storeId: 'apollo',
    verified: true,
    addresses: [
      { id: 'addr-p1', label: 'Apollo Care Gate 2', line: 'Ground Floor, Medical Enclave, Parel', pincode: '400012', lat: 19.0085, lng: 72.8432 },
    ],
    savedPrescriptions: [],
  },
  {
    id: 'usr-rider',
    name: 'Vikram Singh',
    mobile: '+919820411223',
    role: 'RIDER',
    orgName: 'MediLink Cold-Chain Fleet',
    verified: true,
    addresses: [],
    savedPrescriptions: [],
  },
  {
    id: 'usr-admin',
    name: 'Dr. A. Verma',
    mobile: '+919820900101',
    role: 'ADMIN',
    orgName: 'MediLink Compliance Desk',
    verified: true,
    addresses: [],
    savedPrescriptions: [],
  },
];

export const SEED_MEDICINES: Medicine[] = [
  { id: 'm01', brand: 'Meropenem 1g Injection', salt: 'Meropenem IP 1000mg', manufacturer: 'Cipla', dosageForm: 'Injection', packSize: '1 Vial', mrp: 2990, price: 2450, category: 'ICU & Critical', schedule: 'Schedule H1', coldChain: true, icuCritical: true, storageNote: 'Store at 2–8°C; protect from light' },
  { id: 'm02', brand: 'Meronem 1g', salt: 'Meropenem IP 1000mg', manufacturer: 'AstraZeneca', dosageForm: 'Injection', packSize: '1 Vial', mrp: 3250, price: 2832, category: 'ICU & Critical', schedule: 'Schedule H1', coldChain: true, icuCritical: true, storageNote: 'Store at 2–8°C; IV infusion only' },
  { id: 'm03', brand: 'Meromac 1g', salt: 'Meropenem IP 1000mg', manufacturer: 'Macleods', dosageForm: 'Injection', packSize: '1 Vial', mrp: 2420, price: 1980, category: 'Antibiotics', schedule: 'Schedule H1', coldChain: true, icuCritical: true, storageNote: 'Store below 25°C / chilled transit' },
  { id: 'm04', brand: 'Mero-1g Generic', salt: 'Meropenem IP 1000mg', manufacturer: 'Alkem', dosageForm: 'Vial', packSize: '1 Vial', mrp: 2290, price: 1861, category: 'Antibiotics', schedule: 'Schedule H1', coldChain: true, icuCritical: true, storageNote: 'Keep sealed in cold-chain pouch' },
  { id: 'm05', brand: 'Tazact 4.5g', salt: 'Piperacillin 4g + Tazobactam 0.5g', manufacturer: 'Cipla', dosageForm: 'Injection', packSize: '1 Vial', mrp: 445, price: 365, category: 'ICU & Critical', schedule: 'Schedule H1', coldChain: false, icuCritical: true, storageNote: 'Store below 25°C in dry place' },
  { id: 'm06', brand: 'Zosyn 4.5g', salt: 'Piperacillin 4g + Tazobactam 0.5g', manufacturer: 'Pfizer', dosageForm: 'Injection', packSize: '1 Vial', mrp: 520, price: 428, category: 'Antibiotics', schedule: 'Schedule H1', coldChain: false, icuCritical: true, storageNote: 'Store at room temperature' },
  { id: 'm07', brand: 'Augmentin 625 Duo', salt: 'Amoxycillin 500mg + Clavulanic Acid 125mg', manufacturer: 'GSK', dosageForm: 'Tablet', packSize: 'Strip of 10', mrp: 256, price: 223, category: 'Antibiotics', schedule: 'Schedule H', coldChain: false, icuCritical: false, storageNote: 'Store below 25°C away from moisture' },
  { id: 'm08', brand: 'Clavam 625', salt: 'Amoxycillin 500mg + Clavulanic Acid 125mg', manufacturer: 'Alkem', dosageForm: 'Tablet', packSize: 'Strip of 10', mrp: 220, price: 169, category: 'Antibiotics', schedule: 'Schedule H', coldChain: false, icuCritical: false, storageNote: 'Store below 25°C away from moisture' },
  { id: 'm09', brand: 'Adrenor 1mg IV', salt: 'Noradrenaline Bitartrate 2mg/2ml', manufacturer: 'Samarth', dosageForm: 'Injection', packSize: 'Ampoule 2ml', mrp: 78, price: 64, category: 'ICU & Critical', schedule: 'Schedule H', coldChain: true, icuCritical: true, storageNote: 'Keep refrigerated 2–8°C; ICU monitoring' },
  { id: 'm10', brand: 'Norad 2mg', salt: 'Noradrenaline Bitartrate 2mg/2ml', manufacturer: 'Neon', dosageForm: 'Injection', packSize: 'Ampoule 2ml', mrp: 66, price: 52, category: 'ICU & Critical', schedule: 'Schedule H', coldChain: true, icuCritical: true, storageNote: 'Keep refrigerated 2–8°C' },
  { id: 'm11', brand: 'Clexane 40mg', salt: 'Enoxaparin Sodium 40mg', manufacturer: 'Sanofi', dosageForm: 'Injection', packSize: 'Pre-filled Syringe', mrp: 580, price: 490, category: 'Cardiac', schedule: 'Schedule H', coldChain: true, icuCritical: true, storageNote: 'Do not freeze; keep below 25°C / chilled' },
  { id: 'm12', brand: 'Lomoh 40', salt: 'Enoxaparin Sodium 40mg', manufacturer: 'Emcure', dosageForm: 'Injection', packSize: 'Pre-filled Syringe', mrp: 455, price: 375, category: 'Cardiac', schedule: 'Schedule H', coldChain: true, icuCritical: true, storageNote: 'Protect from heat; chilled transit' },
  { id: 'm13', brand: 'Lantus SoloStar', salt: 'Insulin Glargine 100 IU/ml', manufacturer: 'Sanofi', dosageForm: 'Injection', packSize: '3ml Pen', mrp: 790, price: 685, category: 'Diabetes', schedule: 'Schedule H', coldChain: true, icuCritical: false, storageNote: 'Store unopened at 2–8°C; do not freeze' },
  { id: 'm14', brand: 'Basalog One', salt: 'Insulin Glargine 100 IU/ml', manufacturer: 'Biocon', dosageForm: 'Injection', packSize: '3ml Pen', mrp: 660, price: 560, category: 'Diabetes', schedule: 'Schedule H', coldChain: true, icuCritical: false, storageNote: 'Store unopened at 2–8°C' },
  { id: 'm15', brand: 'Human Actrapid', salt: 'Insulin Regular 40 IU/ml', manufacturer: 'Novo Nordisk', dosageForm: 'Vial', packSize: '10ml Vial', mrp: 215, price: 178, category: 'Cold-Chain', schedule: 'Schedule H', coldChain: true, icuCritical: true, storageNote: 'Keep strictly between 2–8°C' },
  { id: 'm16', brand: 'Dolo 650', salt: 'Paracetamol IP 650mg', manufacturer: 'Micro Labs', dosageForm: 'Tablet', packSize: 'Strip of 15', mrp: 39, price: 34, category: 'Fever & OTC', schedule: 'OTC', coldChain: false, icuCritical: false, storageNote: 'Store in a cool dry place' },
  { id: 'm17', brand: 'Calpol 650', salt: 'Paracetamol IP 650mg', manufacturer: 'GSK', dosageForm: 'Tablet', packSize: 'Strip of 15', mrp: 36, price: 31, category: 'Fever & OTC', schedule: 'OTC', coldChain: false, icuCritical: false, storageNote: 'Store in a cool dry place' },
  { id: 'm18', brand: 'Azithral 500', salt: 'Azithromycin IP 500mg', manufacturer: 'Alembic', dosageForm: 'Tablet', packSize: 'Strip of 5', mrp: 152, price: 132, category: 'Antibiotics', schedule: 'Schedule H', coldChain: false, icuCritical: false, storageNote: 'Store below 30°C' },
  { id: 'm19', brand: 'Azee 500', salt: 'Azithromycin IP 500mg', manufacturer: 'Cipla', dosageForm: 'Tablet', packSize: 'Strip of 5', mrp: 139, price: 118, category: 'Antibiotics', schedule: 'Schedule H', coldChain: false, icuCritical: false, storageNote: 'Store below 30°C' },
  { id: 'm20', brand: 'Pan 40', salt: 'Pantoprazole IP 40mg', manufacturer: 'Alkem', dosageForm: 'Tablet', packSize: 'Strip of 15', mrp: 175, price: 155, category: 'Fever & OTC', schedule: 'Schedule H', coldChain: false, icuCritical: false, storageNote: 'Store below 25°C' },
  { id: 'm21', brand: 'Pantocid 40', salt: 'Pantoprazole IP 40mg', manufacturer: 'Sun Pharma', dosageForm: 'Tablet', packSize: 'Strip of 15', mrp: 162, price: 138, category: 'Fever & OTC', schedule: 'Schedule H', coldChain: false, icuCritical: false, storageNote: 'Store below 25°C' },
  { id: 'm22', brand: 'Asthalin Inhaler', salt: 'Salbutamol 100mcg', manufacturer: 'Cipla', dosageForm: 'Inhaler', packSize: '200 MDI', mrp: 185, price: 162, category: 'Respiratory', schedule: 'Schedule H', coldChain: false, icuCritical: false, storageNote: 'Pressurized canister; avoid heat' },
  { id: 'm23', brand: 'Budecort 0.5mg Respule', salt: 'Budesonide 0.5mg/2ml', manufacturer: 'Cipla', dosageForm: 'Vial', packSize: 'Pack of 5', mrp: 145, price: 124, category: 'Respiratory', schedule: 'Schedule H', coldChain: false, icuCritical: true, storageNote: 'Protect from light in foil pouch' },
  { id: 'm24', brand: 'Lasix 40 IV', salt: 'Furosemide 20mg/2ml', manufacturer: 'Sanofi', dosageForm: 'Injection', packSize: 'Ampoule 2ml', mrp: 35, price: 28, category: 'Cardiac', schedule: 'Schedule H', coldChain: false, icuCritical: true, storageNote: 'Store below 25°C; protect from light' },
  { id: 'm25', brand: 'Atorva 20', salt: 'Atorvastatin IP 20mg', manufacturer: 'Zydus', dosageForm: 'Tablet', packSize: 'Strip of 15', mrp: 215, price: 182, category: 'Cardiac', schedule: 'Schedule H', coldChain: false, icuCritical: false, storageNote: 'Store below 25°C' },
  { id: 'm26', brand: 'Ecosprin AV 75', salt: 'Aspirin 75mg + Atorvastatin 10mg', manufacturer: 'USV', dosageForm: 'Tablet', packSize: 'Strip of 15', mrp: 68, price: 58, category: 'Cardiac', schedule: 'Schedule H', coldChain: false, icuCritical: false, storageNote: 'Keep away from humidity' },
  { id: 'm27', brand: 'Zofer 4mg IV', salt: 'Ondansetron IP 2mg/ml', manufacturer: 'Sun Pharma', dosageForm: 'Injection', packSize: 'Ampoule 2ml', mrp: 45, price: 36, category: 'ICU & Critical', schedule: 'Schedule H', coldChain: false, icuCritical: true, storageNote: 'Store below 25°C' },
  { id: 'm28', brand: 'Deriphyllin IV', salt: 'Etofylline + Theophylline', manufacturer: 'Zydus', dosageForm: 'Injection', packSize: 'Ampoule 2ml', mrp: 52, price: 42, category: 'Respiratory', schedule: 'Schedule H', coldChain: false, icuCritical: true, storageNote: 'Protect from direct sunlight' },
  { id: 'm29', brand: 'Benadryl Cough Syrup', salt: 'Diphenhydramine + Ammonium Chloride', manufacturer: 'J&J', dosageForm: 'Syrup', packSize: '150ml Bottle', mrp: 158, price: 138, category: 'Fever & OTC', schedule: 'OTC', coldChain: false, icuCritical: false, storageNote: 'Keep bottle tightly closed' },
  { id: 'm30', brand: 'Glycomet GP 1', salt: 'Glimepiride 1mg + Metformin 500mg', manufacturer: 'USV', dosageForm: 'Tablet', packSize: 'Strip of 15', mrp: 162, price: 141, category: 'Diabetes', schedule: 'Schedule H', coldChain: false, icuCritical: false, storageNote: 'Store below 25°C' },
];

function makeInventory(storeIdx: number): StoreInventoryItem[] {
  return SEED_MEDICINES.map((m, i) => {
    let qty = ((i * 5 + storeIdx * 7 + 4) % 16) + (storeIdx === 0 ? 3 : 0);
    let expiryDate = i % 7 === 0 ? '2027-02' : i % 3 === 0 ? '2027-11' : '2028-06'; // near-expiry seed
    if (storeIdx === 3 && m.salt.includes('Meropenem')) qty = 0;
    if (storeIdx === 0 && m.id === 'm02') qty = 0; // Meronem 1g OOS at Apollo
    if (storeIdx === 1 && m.id === 'm01') qty = 0; // Meropenem 1g OOS at MedPlus
    if (storeIdx === 2 && m.id === 'm07') qty = 0; // Augmentin OOS at CityMed
    if (storeIdx === 0 && m.id === 'm01') { qty = 4; expiryDate = '2028-03'; }
    if (storeIdx === 0 && m.id === 'm11') { qty = 2; expiryDate = '2027-02'; } // Low + near-expiry
    if (storeIdx === 1 && m.id === 'm04') qty = 9;
    return {
      medicineId: m.id,
      batchNo: `BT${260 + storeIdx * 10 + i}`,
      expiryDate,
      qty,
      reorderLevel: m.icuCritical ? 4 : 3,
    };
  });
}

export const SEED_STORES: PharmacyStore[] = [
  {
    id: 'apollo', name: 'Apollo Care Pharmacy', licenseNo: 'DL-4821', pincode: '400012',
    distMeters: 420, etaMin: 7, is24x7: true, isOpen: true, rating: 4.9,
    address: 'Ground Floor, Medical Enclave, Gate 2, Parel', phone: '+91 98201 44120',
    lat: 19.0085, lng: 72.8432, lastBillNo: 'INV-2027-1042', inventory: makeInventory(0),
  },
  {
    id: 'medplus', name: 'MedPlus Hospital Gate', licenseNo: 'DL-5190', pincode: '400012',
    distMeters: 680, etaMin: 9, is24x7: true, isOpen: true, rating: 4.8,
    address: 'Shop 4, Opposite Trauma Gate, Parel East', phone: '+91 98202 33190',
    lat: 19.0046, lng: 72.8404, lastBillNo: 'INV-2027-1039', inventory: makeInventory(1),
  },
  {
    id: 'citymed', name: 'City Medico Store', licenseNo: 'DL-3912', pincode: '400014',
    distMeters: 940, etaMin: 11, is24x7: false, isOpen: true, rating: 4.6,
    address: '12 Dr. Ambedkar Rd, Dadar East, Mumbai', phone: '+91 98203 77812',
    lat: 19.0138, lng: 72.8468, lastBillNo: 'INV-2027-1033', inventory: makeInventory(2),
  },
  {
    id: 'lifecare', name: 'Lifecare Medical Hall', licenseNo: 'DL-6044', pincode: '400014',
    distMeters: 1250, etaMin: 14, is24x7: true, isOpen: true, rating: 4.7,
    address: '88 Main Market Cross Lane, Lower Parel', phone: '+91 98205 19022',
    lat: 19.0028, lng: 72.8452, lastBillNo: 'INV-2027-1028', inventory: makeInventory(3),
  },
];

const now = Date.now();
const fmtT = (offsetMin: number) =>
  new Date(now + offsetMin * 60000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });

export const SEED_HOLDS: StockHold[] = [
  {
    id: 'HLD-4092', storeId: 'apollo', medicineId: 'm01', qty: 1,
    createdAt: new Date(now - 3 * 60000).toISOString(),
    expiresAt: new Date(now + 12 * 60000).toISOString(),
    status: 'ACTIVE',
  },
];

export const SEED_ORDERS: Order[] = [
  {
    id: 'ORD-2027-8801', userId: 'usr-patient', storeId: 'apollo',
    items: [{ medicineId: 'm01', brand: 'Meropenem 1g Injection', salt: 'Meropenem IP 1000mg', qty: 2, unitPrice: 2450, mrp: 2990, schedule: 'Schedule H1', coldChain: true }],
    subtotal: 4900, discount: 0, gst: 588, deliveryFee: 0, total: 5488,
    paymentMode: 'UPI', prescriptionFile: 'Dr_Rao_ICU_Rx_2026.pdf', rxStatus: 'VERIFIED',
    deliveryAddress: 'City General Gate 2, Dr. Ernest Borges Rd, Parel (400012)',
    deliverySpeed: 'EXPRESS', status: 'OUT_FOR_DELIVERY', otp: '4821',
    riderId: 'usr-rider', riderName: 'Vikram Singh', vehicleNo: 'MH-01-EM-4092', riderPhone: '+91 98204 11223',
    etaMin: 6, coldBoxTempC: 4.2, billNo: 'INV-2027-1042',
    tempHistory: [
      { time: fmtT(-12), tempC: 3.8 },
      { time: fmtT(-9), tempC: 3.9 },
      { time: fmtT(-6), tempC: 4.0 },
      { time: fmtT(-3), tempC: 4.1 },
      { time: fmtT(0), tempC: 4.2 },
    ],
    createdAt: new Date(now - 13 * 60000).toISOString(),
    timeline: [
      { stage: 'ORDER_PLACED', label: 'Order Placed', note: 'Schedule H1 Rx uploaded', timestamp: new Date(now - 13 * 60000).toISOString() },
      { stage: 'PHARMACY_ACCEPTED', label: 'Pharmacy Accepted', note: 'Prescription verified and approved', timestamp: new Date(now - 11 * 60000).toISOString() },
      { stage: 'PACKED_COLD_CHAIN', label: 'Packed Cold-Chain', note: 'Tamper seal · 4.2°C box', timestamp: new Date(now - 8 * 60000).toISOString() },
      { stage: 'RIDER_DISPATCHED', label: 'Rider Dispatched', note: 'Departed Apollo Care Gate 2', timestamp: new Date(now - 5 * 60000).toISOString() },
      { stage: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', note: 'Approaching hospital gate', timestamp: new Date(now - 2 * 60000).toISOString() },
    ],
    statusHistory: [
      { status: 'ORDER_PLACED', timestamp: new Date(now - 13 * 60000).toISOString(), actor: 'Rahul Sharma' },
      { status: 'PHARMACY_ACCEPTED', timestamp: new Date(now - 11 * 60000).toISOString(), actor: 'Dr. S. Nair' },
      { status: 'PACKED_COLD_CHAIN', timestamp: new Date(now - 8 * 60000).toISOString(), actor: 'Dr. S. Nair' },
      { status: 'RIDER_DISPATCHED', timestamp: new Date(now - 5 * 60000).toISOString(), actor: 'Dr. S. Nair' },
      { status: 'OUT_FOR_DELIVERY', timestamp: new Date(now - 2 * 60000).toISOString(), actor: 'Vikram Singh' },
    ],
  },
  {
    id: 'ORD-2027-8802', userId: 'usr-hospital', storeId: 'medplus',
    items: [{ medicineId: 'm09', brand: 'Adrenor 1mg IV', salt: 'Noradrenaline Bitartrate 2mg/2ml', qty: 5, unitPrice: 64, mrp: 78, schedule: 'Schedule H', coldChain: true }],
    subtotal: 320, discount: 0, gst: 38, deliveryFee: 0, total: 358,
    paymentMode: 'HOSPITAL_CREDIT', prescriptionFile: 'ER_Standing_Indent_2026.pdf', rxStatus: 'PENDING_VERIFY',
    deliveryAddress: 'ICU Ward 3 Pharmacy Desk, City General Hospital (400012)',
    deliverySpeed: 'EXPRESS', status: 'PACKED_COLD_CHAIN', otp: '7390',
    riderId: 'usr-rider', riderName: 'Vikram Singh', vehicleNo: 'MH-01-EM-4092', riderPhone: '+91 98204 11223',
    etaMin: 11, coldBoxTempC: 3.9, billNo: 'INV-2027-1039',
    tempHistory: [
      { time: fmtT(-7), tempC: 3.6 },
      { time: fmtT(-5), tempC: 3.7 },
      { time: fmtT(-3), tempC: 3.8 },
      { time: fmtT(-1), tempC: 3.9 },
    ],
    createdAt: new Date(now - 7 * 60000).toISOString(),
    timeline: [
      { stage: 'ORDER_PLACED', label: 'Order Placed', note: 'Hospital credit indent', timestamp: new Date(now - 7 * 60000).toISOString() },
      { stage: 'PHARMACY_ACCEPTED', label: 'Pharmacy Accepted', note: 'Allocated 5 ICU ampoules', timestamp: new Date(now - 5 * 60000).toISOString() },
      { stage: 'PACKED_COLD_CHAIN', label: 'Packed Cold-Chain', note: 'Sealed at 3.9°C', timestamp: new Date(now - 2 * 60000).toISOString() },
    ],
    statusHistory: [
      { status: 'ORDER_PLACED', timestamp: new Date(now - 7 * 60000).toISOString(), actor: 'Dr. Ananya Rao' },
      { status: 'PHARMACY_ACCEPTED', timestamp: new Date(now - 5 * 60000).toISOString(), actor: 'MedPlus Desk' },
      { status: 'PACKED_COLD_CHAIN', timestamp: new Date(now - 2 * 60000).toISOString(), actor: 'MedPlus Desk' },
    ],
  },
];

export const SEED_PAYBILLS: Paybill[] = [
  {
    billNo: 'INV-2027-1042', storeId: 'apollo', type: 'SALE',
    items: [{ medicineId: 'm01', brand: 'Meropenem 1g Injection', qty: 2, unitPrice: 2450, prevQty: 6, nextQty: 4 }],
    partyName: 'Rahul Sharma', partyMobile: '+919820011220', paymentMode: 'UPI',
    subtotal: 4900, gst: 588, total: 5488, createdAt: new Date(now - 13 * 60000).toISOString(),
  },
  {
    billNo: 'INV-2027-1039', storeId: 'medplus', type: 'SALE',
    items: [{ medicineId: 'm09', brand: 'Adrenor 1mg IV', qty: 5, unitPrice: 64, prevQty: 14, nextQty: 9 }],
    partyName: 'City General ER', partyMobile: '+919820022330', paymentMode: 'HOSPITAL_CREDIT',
    subtotal: 320, gst: 38, total: 358, createdAt: new Date(now - 7 * 60000).toISOString(),
  },
];

export const SEED_INDENTS: WardIndent[] = [
  {
    id: 'IND-501', ward: 'ICU Ward 3', bedNo: 'ICU-04', doctorName: 'Dr. Ananya Rao', urgency: 'STAT',
    items: [{ medicineId: 'm09', qty: 5 }], status: 'DISPATCHED', linkedOrderId: 'ORD-2027-8802',
    createdAt: new Date(now - 9 * 60000).toISOString(),
  },
  {
    id: 'IND-502', ward: 'NICU', bedNo: 'NICU-02', doctorName: 'Dr. Meera Kulkarni', urgency: 'URGENT',
    items: [{ medicineId: 'm23', qty: 4 }, { medicineId: 'm15', qty: 2 }], status: 'PENDING',
    createdAt: new Date(now - 4 * 60000).toISOString(),
  },
];

export const SEED_APPLICATIONS: PartnerApplication[] = [
  {
    id: 'APP-2027-4101',
    entityType: 'PHARMACY',
    orgName: 'LifeLine 24×7 Medicos',
    ownerOrDirectorName: 'Rajesh Kumar',
    mobile: '+919876543210',
    email: 'ops@lifelinemedicos.in',
    pincode: '400012',
    address: 'Jerbai Wadia Rd, Parel, Mumbai',
    is24x7: true,
    docFileName: 'LifeLine_Form20_21_License.pdf',
    status: 'PENDING',
    submittedAt: new Date(now - 4 * 3600000).toISOString(),
    drugLicenseNo: 'DL-99301',
    form20No: 'MH-F20-99301',
    form21No: 'MH-F21-99301',
    gstin: '27AABCL9930A1Z5',
    coldChainAvailable: true,
  },
  {
    id: 'APP-2027-4102',
    entityType: 'HOSPITAL',
    orgName: 'Sahyadri Critical Care Clinic',
    ownerOrDirectorName: 'Dr. Rohan Kulkarni',
    mobile: '+919820778899',
    email: 'er@sahyadricritical.in',
    pincode: '400014',
    address: 'Naigaon Cross Rd, Dadar East, Mumbai',
    is24x7: true,
    docFileName: 'Sahyadri_NABH_Certificate.pdf',
    status: 'PENDING',
    submittedAt: new Date(now - 2 * 3600000).toISOString(),
    clinicalRegNo: 'MH-CEA-400014-778',
    nabhAccredited: true,
    hospitalType: 'Trauma Center',
    icuBeds: 22,
    requestedCreditLimit: 200000,
  },
];

export const SEED_AUDIT: AuditLog[] = [
  { id: 'aud-1', actor: 'Dr. S. Nair', role: 'PHARMACY', action: 'VERIFIED_RX', target: 'ORD-2027-8801', timestamp: new Date(now - 11 * 60000).toISOString() },
  { id: 'aud-2', actor: 'Dr. A. Verma', role: 'ADMIN', action: 'APPROVED_HOSPITAL', target: 'Apex Trauma Center (NABH-H-2026-0812)', timestamp: new Date(now - 24 * 3600000).toISOString() },
];

export const SEED_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    title: 'Rider Out for Delivery',
    body: 'Vikram Singh is approaching City General Gate 2 for #ORD-2027-8801 (4.2°C OK).',
    category: 'RIDER',
    read: false,
    timestamp: new Date(now - 2 * 60000).toISOString(),
    link: '/delivery/ORD-2027-8801',
  },
  {
    id: 'notif-2',
    title: 'Low-Stock & Expiry Alert',
    body: 'Clexane 40mg at Apollo Care is down to 2 units (Exp 2027-02).',
    category: 'STOCK',
    read: false,
    timestamp: new Date(now - 6 * 60000).toISOString(),
    link: '/pharmacy',
  },
  {
    id: 'notif-3',
    title: 'Prescription Verified',
    body: 'Dr. S. Nair approved Schedule H1 Rx for Meropenem 1g (#ORD-2027-8801).',
    category: 'RX',
    read: true,
    timestamp: new Date(now - 11 * 60000).toISOString(),
    link: '/delivery/ORD-2027-8801',
  },
  {
    id: 'notif-4',
    title: 'Hospital ER STAT Indent',
    body: 'Adrenor 1mg IV × 5 packed at MedPlus Hospital Gate (#ORD-2027-8802).',
    category: 'ORDER',
    read: true,
    timestamp: new Date(now - 15 * 60000).toISOString(),
    link: '/delivery/ORD-2027-8802',
  },
];

export const TREND_DATA = [
  { day: 'Mon', orders: 22, saltSubs: 7 },
  { day: 'Tue', orders: 28, saltSubs: 11 },
  { day: 'Wed', orders: 25, saltSubs: 9 },
  { day: 'Thu', orders: 36, saltSubs: 14 },
  { day: 'Fri', orders: 34, saltSubs: 13 },
  { day: 'Sat', orders: 42, saltSubs: 17 },
  { day: 'Sun', orders: 48, saltSubs: 19 },
];
