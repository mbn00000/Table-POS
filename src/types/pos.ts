export type NavTab = 'pos' | 'kds' | 'menu' | 'stock' | 'reports';

export type OrderMode = 'dine-in' | 'takeaway' | 'delivery' | 'foodwill';

export type TableStatus = 'available' | 'occupied' | 'billed';

export type MenuCategory = 'all' | 'starters' | 'mains' | 'breads' | 'beverages' | 'desserts';

export type PaymentMethod = 'UPI' | 'Cash' | 'Card' | 'Split';

export type StoreStatus = 'Open' | 'Busy' | 'Closed';

export type KotStatus = 'new' | 'preparing' | 'ready' | 'served';

export interface CustomerInfo {
  name: string;
  phone: string;
  points: number;
  redeemedPoints: number;
}

export interface TicketItem {
  id: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  qty: number;
  variant: string;
  note?: string;
}

export interface DiningTable {
  id: string;
  seats: number;
  status: TableStatus;
  guests: number;
  waiter: string;
  startedAt?: number;
  kotNumber?: number;
  isQrOrder?: boolean;
  customer?: CustomerInfo;
  items: TicketItem[];
  orderNote?: string;
  paymentMethod: PaymentMethod;
}

export interface MenuItem {
  id: string;
  name: string;
  category: Exclude<MenuCategory, 'all'>;
  price: number;
  variant: string;
  subtitle: string;
  isVeg: boolean;
  inStock: boolean;
  foodwillSynced: boolean;
  recipe?: Array<{ stockId: string; qty: number }>;
}

export interface FoodWillOrder {
  id: string;
  orderCode: string;
  channel: 'FoodWill Delivery' | 'FoodWill Pickup';
  customerName: string;
  summary: string;
  items: Array<{ name: string; qty: number; price: number }>;
  total: number;
  paidLabel: string;
  createdAt: number;
  status: 'pending' | 'accepted' | 'rejected' | 'ready';
  kotNumber?: number;
  riderName?: string;
}

export interface TakeawayOrder {
  id: string;
  token: string;
  customerName: string;
  phone: string;
  items: TicketItem[];
  status: 'preparing' | 'ready' | 'picked-up';
  createdAt: number;
  kotNumber?: number;
  paymentMethod: PaymentMethod;
}

export interface DeliveryOrder {
  id: string;
  orderCode: string;
  customerName: string;
  address: string;
  riderName: string;
  items: TicketItem[];
  status: 'preparing' | 'dispatched' | 'delivered';
  createdAt: number;
  kotNumber?: number;
  paymentMethod: PaymentMethod;
}

export interface KotTicket {
  id: string;
  kotNumber: number;
  sourceLabel: string;
  channel: 'Dine-In' | 'Takeaway' | 'Delivery' | 'FoodWill';
  waiterOrRider: string;
  items: Array<{ name: string; qty: number; variant?: string; note?: string }>;
  status: KotStatus;
  createdAt: number;
}

export interface StockItem {
  id: string;
  name: string;
  category: string;
  qty: number;
  unit: string;
  reorderLevel: number;
  lastUpdated: number;
}

export interface StockLog {
  id: string;
  stockName: string;
  delta: number;
  unit: string;
  reason: string;
  timestamp: number;
}

export interface SplitAmounts {
  cash: number;
  upi: number;
  card: number;
}

export interface SettledBill {
  id: string;
  invoiceNo: string;
  sourceLabel: string;
  channel: 'Dine-In' | 'Takeaway' | 'Delivery' | 'FoodWill';
  customerName?: string;
  guests?: number;
  waiter?: string;
  kotNumber?: number;
  items: TicketItem[];
  subtotal: number;
  discount: number;
  cgst: number;
  sgst: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  splitAmounts?: SplitAmounts;
  settledAt: number;
}

export interface PosState {
  tables: DiningTable[];
  menu: MenuItem[];
  foodwillOrders: FoodWillOrder[];
  takeawayOrders: TakeawayOrder[];
  deliveryOrders: DeliveryOrder[];
  kdsTickets: KotTicket[];
  stock: StockItem[];
  stockLogs: StockLog[];
  settledBills: SettledBill[];
  nextKotNumber: number;
  nextInvoiceNumber: number;
  storeStatus: StoreStatus;
}
