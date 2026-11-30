export type ManagerOrderStatus = "confirmed" | "preparing" | "ready" | "served";

export type ManagerOrderItem = {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  note: string;
  lineTotal: number;
  image?: string;
};

export type ManagerOrder = {
  _id: string;
  tableNumber: string;
  status: ManagerOrderStatus;
  createdAt: string;
  confirmedAt?: string;
  updatedAt: string;
  printedAt?: string;
  items: ManagerOrderItem[];
  subtotal: number;
  tax: number;
  serviceCharge: number;
  discount: number;
  total: number;
};
