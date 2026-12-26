export const ORDER_STATUSES = [
  "pending", "confirmed", "packed", "ready_for_pickup", "out_for_delivery", "delivered", "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type OrderLanguage = "en" | "hi";

export interface CreateOrderItemInput {
  productId: string; productName: string; packSize: string; qty: number; unitMrp: number; unitOfferPrice: number;
}
export interface CreateOrderRequestInput {
  customerName: string; customerPhone: string; deliveryAddress: string; language: OrderLanguage;
  items: CreateOrderItemInput[]; demoStoreReference?: string | null;
  deliveryLandmark?: string | null;
  deliveryAddressLabel?: "home" | "shop" | "office" | null;
  customerLat?: number | null;
  customerLng?: number | null;
  customerCity?: string | null;
  customerPinCode?: string | null;
  customerLocality?: string | null;
  customerLandmark?: string | null;
}
export interface OrderItemRecord {
  id?: string; order_id?: string; product_id: string; product_name: string;
  pack_size: string; qty: number; unit_mrp: number; unit_offer_price?: number | null;
}
export interface OrderStatusHistoryRecord {
  id?: string; order_id?: string; status: OrderStatus; note: string | null;
  changed_by?: string | null; created_at: string;
}
export interface OrderRecord {
  id: string; order_code: string; customer_id: string | null; customer_name: string;
  customer_phone: string; delivery_address: string; store_id: string | null;
  customer_lat?: number | null; customer_lng?: number | null; maps_url?: string | null;
  /** Legacy alias retained when reading older locally cached order records. */
  customer_maps_url?: string | null;
  customer_city?: string | null; customer_pin_code?: string | null; customer_locality?: string | null;
  customer_landmark?: string | null;
  store_name?: string | null; store_address?: string | null; mrp_total: number; offer_total?: number | null;
  status: OrderStatus; language: OrderLanguage; notes: string | null;
  delivery_provider?: string | null; rider_name?: string | null; rider_phone?: string | null;
  vehicle_details?: string | null; delivery_otp?: string | null; delivery_note?: string | null;
  rider_assigned_at?: string | null; out_for_delivery_at?: string | null; delivered_at?: string | null;
  /** Optional route coordinates. They are display-only unless verified by the server. */
  pickup_latitude?: number | null;
  pickup_longitude?: number | null;
  dropoff_latitude?: number | null;
  dropoff_longitude?: number | null;
  coordinates_verified?: boolean | null;
  coordinates_are_demo?: boolean | null;
  created_at: string; updated_at: string; order_items: OrderItemRecord[];
  order_status_history: OrderStatusHistoryRecord[]; mode?: "demo" | "persisted";
}
export type DeliveryOrderPatch = Partial<Pick<OrderRecord,
  "status" | "updated_at" | "delivery_provider" | "rider_name" | "rider_phone"
  | "vehicle_details" | "delivery_otp" | "delivery_note" | "rider_assigned_at"
  | "out_for_delivery_at" | "delivered_at"
>>;
export interface CreateOrderRequestResult {
  mode: "demo" | "persisted"; order: OrderRecord; notice?: string;
}
