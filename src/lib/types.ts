export type Role = 'admin' | 'staff' | 'kitchen';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  position?: string;
  salary?: number;
  active: boolean;
}

export interface MenuItem {
  _id: string;
  name: string;
  description?: string;
  category: string;
  price: number;
  cost: number;
  image?: string;
  available: boolean;
  preparationTime: number;
}

export interface Table {
  _id: string;
  number: number;
  name?: string;
  capacity: number;
  location?: string;
  status: 'available' | 'occupied' | 'reserved';
}

export type OrderStatus = 'pending' | 'accepted' | 'preparing' | 'ready' | 'served' | 'completed' | 'rejected' | 'cancelled';

export interface OrderItem {
  menuItem: string;
  name: string;
  price: number;
  cost: number;
  quantity: number;
  notes?: string;
}

export interface Order {
  _id: string;
  orderNumber: number;
  type: 'dine-in' | 'takeaway';
  table?: string;
  tableNumber?: number;
  customerName?: string;
  customerPhone?: string;
  items: OrderItem[];
  notes?: string;
  status: OrderStatus;
  rejectReason?: string;
  subtotal: number;
  discount: number;
  tax: number;
  serviceCharge: number;
  total: number;
  totalCost: number;
  paymentStatus: 'unpaid' | 'paid';
  paymentMethod?: 'cash' | 'card' | 'mobile';
  amountReceived?: number;
  changeReturned?: number;
  createdBy?: { _id: string; name: string };
  acceptedBy?: { _id: string; name: string };
  paidBy?: { _id: string; name: string };
  createdAt: string;
  acceptedAt?: string;
  readyAt?: string;
  servedAt?: string;
  paidAt?: string;
}

export interface RestaurantEvent {
  _id: string;
  title: string;
  type: 'bbq' | 'party' | 'buffet' | 'live-music' | 'other';
  description?: string;
  date: string;
  startTime?: string;
  endTime?: string;
  pricePerPerson: number;
  capacity: number;
  active: boolean;
}

export interface Booking {
  _id: string;
  type: 'table' | 'party' | 'event';
  customerName: string;
  phone: string;
  email?: string;
  date: string;
  time?: string;
  guests: number;
  table?: Table | null;
  event?: RestaurantEvent | null;
  occasion?: string;
  notes?: string;
  totalAmount: number;
  advancePaid: number;
  status: 'pending' | 'confirmed' | 'seated' | 'completed' | 'cancelled';
}

export interface Expense {
  _id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  note?: string;
}

export interface Settings {
  restaurantName: string;
  address: string;
  phone: string;
  currency: string;
  taxRate: number;
  serviceChargeRate: number;
  receiptFooter: string;
}
