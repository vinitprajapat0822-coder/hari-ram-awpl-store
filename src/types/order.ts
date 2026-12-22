export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "packed",
  "ready_for_pickup",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type OrderLanguage = "en" | "hi";

export interface CreateOrderItemInput {
  productId: string;
  productName: string;
  packSize: string;
  qty: number;
  unitMrp: number;
}

export interface CreateOrderRequestInput {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  language: OrderLanguage;
  items: CreateOrderItemInput[];
  demoStoreReference?: string | null;
}

export interface OrderItemRecord {
  id?: string;
  order_id?: string;
  product_id: string;
  product_name: string;
  pack_size: string;
  qty: number;
  unit_mrp: number;
}

export interface OrderStatusHistoryRecord {
  id?: string;
  order_id?: string;
  status: OrderStatus;
  note: string | null;
  changed_by?: string | null;
  created_at: string;
}

export interface OrderRecord {
  id: string;
  order_code: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  store_id: string | null;
  store_name?: string | null;
  store_address?: string | null;
  mrp_total: number;
  status: OrderStatus;
  language: OrderLanguage;
  notes: string | null;
  created_at: string;
  updated_at: string;
  order_items: OrderItemRecord[];
  order_status_history: OrderStatusHistoryRecord[];
  mode?: "demo" | "persisted";
}

export interface CreateOrderRequestResult {
  mode: "demo" | "persisted";
  order: OrderRecord;
  notice?: string;
}
