export type MenuItem = {
  _id: string;
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  description: string;
  price: number;
  offerActive?: boolean;
  offerPercent?: number;
  image: string;
  isAvailable: boolean;
  isPopular: boolean;
  isSignature?: boolean;
  featured?: boolean;
  preparationTime?: number;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
};

export type TableInfo = {
  _id: string;
  number: string;
  name?: string;
  active: boolean;
};

export type OrderStatus =
  | "pending_approval"
  | "confirmed"
  | "preparing"
  | "ready"
  | "served"
  | "completed"
  | "rejected"
  | "cancelled";

export type PaymentMethod = "cash" | "online";
export type PaymentStatus = "unpaid" | "paid" | "failed" | "refunded";

export type OrderItem = {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  note?: string;
  lineTotal: number;
};

export type Order = {
  _id: string;
  tableId: string;
  tableNumber: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  serviceCharge: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  confirmationCode: string;
  createdAt: string;
  updatedAt: string;
};

export type CartEntry = {
  menuItem: MenuItem;
  quantity: number;
  note: string;
};

export type WifiSettings = {
  visible: boolean;
  ssid: string;
  password: string;
};

export type RestaurantSettings = {
  wifi: WifiSettings;
  charges: { taxRate: number; serviceChargeRate: number; discountRate: number };
  currency: string;
};
