/* ============================================================
   Domain models. Field names mirror the planned FastAPI schemas
   so mock services can be swapped for HTTP calls later.
   ============================================================ */

export type Lang = 'en' | 'te';

export interface Shop {
  id: string;            // e.g. ABC001 – used in the QR URL /shop/:id
  name: string;
  nameTe?: string;
  tagline?: string;
  logoEmoji: string;
  logoUrl?: string;
}

export interface ShopSettings {
  shopId: string;
  name: string;
  nameTe?: string;
  address: string;
  phone: string;
  gstin: string;
  openingHours: string;
  currency: 'INR';
  defaultLanguage: Lang;
  logoUrl?: string;
  receiptHeader: string;
  receiptFooter: string;
  showGstOnReceipt: boolean;
}

export interface Category {
  id: string;
  shopId: string;
  name: string;
  nameTe?: string;
  emoji: string;
  imageUrl?: string;
  active: boolean;
}

export type Unit = 'piece' | 'kg' | 'g' | 'litre' | 'ml' | 'packet' | 'box' | 'scoop';
export const UNITS: Unit[] = ['piece', 'kg', 'g', 'litre', 'ml', 'packet', 'box', 'scoop'];

export interface Product {
  id: string;
  shopId: string;
  name: string;
  nameTe?: string;
  sku: string;
  categoryId: string;
  subcategory?: string;
  description: string;
  purchasePrice: number;
  sellingPrice: number;   // before discount, excluding GST
  discountPct: number;    // 0–100
  gstPct: number;         // 0, 5, 12, 18, 28
  stock: number;
  minStock: number;
  unit: Unit;
  active: boolean;
  emoji: string;
  imageUrl?: string;
  soldCount: number;      // popularity
  featured?: boolean;
  createdAt: string;      // ISO
}

export type OrderStatus = 'New' | 'Accepted' | 'Preparing' | 'Ready' | 'Completed' | 'Cancelled';
export const ORDER_STATUSES: OrderStatus[] = ['New', 'Accepted', 'Preparing', 'Ready', 'Completed', 'Cancelled'];

export type PaymentMethod = 'Cash' | 'UPI' | 'Online';
export const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Online'];

export type PaymentStatus = 'Pending' | 'Paid' | 'Refunded';
export type OrderType = 'Takeaway' | 'Dine-in' | 'Delivery';
export const ORDER_TYPES: OrderType[] = ['Takeaway', 'Dine-in', 'Delivery'];
export type OrderChannel = 'qr' | 'pos';

export interface OrderItem {
  productId: string;
  name: string;
  nameTe?: string;
  emoji: string;
  unit: Unit;
  unitPrice: number;
  discountPct: number;
  gstPct: number;
  qty: number;
}

export interface Totals {
  subtotal: number;
  discount: number;
  tax: number;
  grandTotal: number;
}

export interface Order extends Totals {
  id: string;
  number: string;          // human readable, e.g. ORD-1024
  shopId: string;
  channel: OrderChannel;
  customerName: string;
  mobile: string;
  orderType: OrderType;
  items: OrderItem[];
  extraDiscount: number;   // bill-level discount (POS)
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef?: string;
  cashReceived?: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CartLine {
  productId: string;
  qty: number;
}

export type StockMovementType = 'IN' | 'OUT' | 'ADJUST' | 'SALE' | 'RETURN';

export interface StockMovement {
  id: string;
  shopId: string;
  productId: string;
  type: StockMovementType;
  qty: number;           // signed change
  balance: number;       // stock after movement
  note: string;
  createdAt: string;
}

export interface CustomerSummary {
  mobile: string;
  name: string;
  totalOrders: number;
  totalAmount: number;
  lastPurchase: string;
  orders: Order[];
}

export interface OwnerUser {
  email: string;
  name: string;
  shopId: string;
  role: 'owner';
}
