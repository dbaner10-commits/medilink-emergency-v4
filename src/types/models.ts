export type UserRole = 'PATIENT' | 'HOSPITAL' | 'PHARMACY' | 'RIDER' | 'ADMIN';
export type DosageForm = 'Injection' | 'Tablet' | 'Inhaler' | 'Syrup' | 'Vial';
export type MedicineSchedule = 'OTC' | 'Schedule H' | 'Schedule H1';
export type HoldStatus = 'ACTIVE' | 'CONVERTED' | 'EXPIRED' | 'CANCELLED';
export type PaymentMode = 'UPI' | 'CARD' | 'COD' | 'HOSPITAL_CREDIT';
export type RxStatus = 'NOT_REQUIRED' | 'PENDING_VERIFY' | 'VERIFIED';
export type OrderStatus =
  | 'ORDER_PLACED'
  | 'PHARMACY_ACCEPTED'
  | 'PACKED_COLD_CHAIN'
  | 'RIDER_DISPATCHED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED';
export type IndentUrgency = 'STAT' | 'URGENT' | 'ROUTINE';
export type LicenseStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Address {
  id: string;
  label: string;
  line: string;
  pincode: string;
  lat: number;
  lng: number;
}

export interface User {
  id: string;
  name: string;
  mobile: string; // +91XXXXXXXXXX
  role: UserRole;
  orgName: string;
  storeId?: string;
  hospitalId?: string;
  verified: boolean;
  addresses: Address[];
  savedPrescriptions: string[];
}

export interface Medicine {
  id: string;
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
  addedByStoreId?: string;
}

export interface StoreInventoryItem {
  medicineId: string;
  batchNo: string;
  expiryDate: string; // YYYY-MM
  qty: number;
  reorderLevel: number;
}

export interface PharmacyStore {
  id: string;
  name: string;
  licenseNo: string;
  pincode: string;
  distMeters: number;
  etaMin: number;
  is24x7: boolean;
  isOpen: boolean;
  address: string;
  phone: string;
  lat: number;
  lng: number;
  rating: number;
  lastBillNo: string;
  inventory: StoreInventoryItem[];
}

export interface CartItem {
  medicineId: string;
  storeId: string;
  qty: number;
  isSubstitute: boolean;
}

export interface StockHold {
  id: string;
  storeId: string;
  medicineId: string;
  qty: number;
  createdAt: string;
  expiresAt: string;
  status: HoldStatus;
}

export interface OrderItem {
  medicineId: string;
  brand: string;
  salt: string;
  qty: number;
  unitPrice: number;
  mrp: number;
  schedule: MedicineSchedule;
  coldChain: boolean;
  isSubstitute?: boolean;
}

export interface OrderTimelineEvent {
  stage: OrderStatus;
  label: string;
  note: string;
  timestamp: string;
}

export interface OrderStatusHistoryItem {
  status: OrderStatus;
  timestamp: string;
  actor: string;
}

export interface Order {
  id: string;
  userId: string;
  storeId: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  gst: number;
  deliveryFee: number;
  total: number;
  paymentMode: PaymentMode;
  prescriptionFile?: string;
  rxStatus: RxStatus;
  deliveryAddress: string;
  deliverySpeed: 'EXPRESS' | 'STANDARD';
  status: OrderStatus;
  otp: string;
  riderId?: string;
  riderName: string;
  vehicleNo: string;
  riderPhone: string;
  etaMin: number;
  coldBoxTempC: number;
  tempHistory?: { time: string; tempC: number }[];
  billNo: string;
  couponCode?: string;
  timeline: OrderTimelineEvent[];
  statusHistory: OrderStatusHistoryItem[];
  createdAt: string;
}

export interface PaybillItem {
  medicineId: string;
  brand: string;
  qty: number;
  unitPrice: number;
  prevQty: number;
  nextQty: number;
}

export interface Paybill {
  billNo: string;
  storeId: string;
  type: 'SALE' | 'PURCHASE';
  items: PaybillItem[];
  partyName: string;
  partyMobile: string;
  paymentMode: PaymentMode | 'CASH';
  subtotal: number;
  gst: number;
  total: number;
  createdAt: string;
}

export interface WardIndentItem {
  medicineId: string;
  qty: number;
}

export interface WardIndent {
  id: string;
  ward: string;
  bedNo: string;
  doctorName: string;
  urgency: IndentUrgency;
  items: WardIndentItem[];
  status: 'PENDING' | 'DISPATCHED' | 'FULFILLED';
  linkedOrderId?: string;
  createdAt: string;
}

export type HospitalType = 'Multispecialty' | 'Trauma Center' | 'Clinic';

export interface HospitalOrg {
  id: string;
  name: string;
  regNo: string; // Clinical Establishment / NABH No.
  type: HospitalType;
  pincode: string;
  address: string;
  lat: number;
  lng: number;
  icuBeds: number;
  erPhone: string;
  medicalDirector: string;
  adminMobile: string;
  creditLimit: number;
  creditUsed: number;
  is24x7: boolean;
  verified: boolean;
}

export interface PartnerApplication {
  id: string; // APP-2027-XXXX
  entityType: 'PHARMACY' | 'HOSPITAL';
  orgName: string;
  ownerOrDirectorName: string;
  mobile: string; // +91XXXXXXXXXX
  email: string;
  pincode: string;
  address: string;
  is24x7: boolean;
  docFileName: string;
  docPreviewUrl?: string;
  status: LicenseStatus;
  reviewNote?: string;
  submittedAt: string;
  reviewedAt?: string;
  // Pharmacy-only
  drugLicenseNo?: string;
  form20No?: string;
  form21No?: string;
  gstin?: string;
  coldChainAvailable?: boolean;
  // Hospital-only
  clinicalRegNo?: string;
  nabhAccredited?: boolean;
  hospitalType?: HospitalType;
  icuBeds?: number;
  requestedCreditLimit?: number;
}

export type LicenseApp = PartnerApplication;

export interface AuditLog {
  id: string;
  actor: string;
  role: UserRole;
  action: string;
  target: string;
  timestamp: string;
}

export interface CorridorPincode {
  pincode: string;
  label: string;
  hospitalName: string;
  lat: number;
  lng: number;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  category: 'ORDER' | 'RX' | 'RIDER' | 'STOCK' | 'CATALOG';
  read: boolean;
  timestamp: string;
  link?: string;
}
