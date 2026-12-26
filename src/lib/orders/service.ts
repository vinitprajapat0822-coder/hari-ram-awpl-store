"use client";

import { getSupabaseBrowserClient } from "@/lib/supabase";
import type {
  CreateOrderRequestInput,
  CreateOrderRequestResult,
  OrderItemRecord,
  OrderRecord,
  OrderStatusHistoryRecord,
} from "@/types/order";

const DEMO_ORDERS_KEY = "hari-ram-orders-v1";
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeOrderCode(): string {
  const bytes = new Uint8Array(6);
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  }
  return "AWPL-" + Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
}

function readDemoOrders(): OrderRecord[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(DEMO_ORDERS_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed as OrderRecord[] : [];
  } catch {
    return [];
  }
}

function persistDemoOrder(order: OrderRecord): void {
  try {
    const orders = readDemoOrders().filter((candidate) => candidate.order_code !== order.order_code);
    window.localStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify([order, ...orders].slice(0, 25)));
  } catch {
    // The order remains available in component state for this browsing session.
  }
}

function createDemoOrder(input: CreateOrderRequestInput, notice: string): CreateOrderRequestResult {
  const now = new Date().toISOString();
  const items: OrderItemRecord[] = input.items.map((item) => ({
    product_id: item.productId,
    product_name: item.productName,
    pack_size: item.packSize,
    qty: item.qty,
    unit_mrp: item.unitMrp,
    unit_offer_price: item.unitOfferPrice,
  }));
  const history: OrderStatusHistoryRecord[] = [{
    status: "pending",
    note: "Demo request created locally; not persisted to Supabase.",
    created_at: now,
    changed_by: null,
  }];
  const order: OrderRecord = {
    id: "demo-" + makeOrderCode().toLowerCase(),
    order_code: makeOrderCode(),
    customer_id: null,
    customer_name: input.customerName.trim(),
    customer_phone: input.customerPhone.trim(),
    delivery_address: input.deliveryAddress.trim(),
    customer_lat: input.customerLat ?? null,
    customer_lng: input.customerLng ?? null,
    maps_url: typeof input.customerLat === "number" && typeof input.customerLng === "number"
      ? `https://www.google.com/maps?q=${input.customerLat},${input.customerLng}` : null,
    customer_landmark: input.customerLandmark?.trim() || input.deliveryLandmark?.trim() || null,
    customer_city: input.customerCity?.trim() || null,
    customer_pin_code: input.customerPinCode?.trim() || null,
    customer_locality: input.customerLocality?.trim() || null,
    store_id: null,
    store_name: input.demoStoreReference ?? null,
    mrp_total: items.reduce((sum, item) => sum + item.qty * item.unit_mrp, 0),
    offer_total: items.reduce((sum, item) => sum + item.qty * (item.unit_offer_price ?? item.unit_mrp), 0),
    status: "pending",
    language: input.language,
    notes: [
      "DEMO ONLY — not saved to a database, not accepted by a store, and not an inventory reservation.",
      input.deliveryAddressLabel ? "Address type: " + input.deliveryAddressLabel : "",
      input.deliveryLandmark?.trim() ? "Landmark: " + input.deliveryLandmark.trim().replace(/[\r\n]+/g, " ").slice(0, 120) : "",
    ].filter(Boolean).join("\n"),
    created_at: now,
    updated_at: now,
    order_items: items,
    order_status_history: history,
    mode: "demo",
  };
  persistDemoOrder(order);
  return { mode: "demo", order, notice };
}

/**
 * Persist through the authenticated create-order Edge Function when available.
 * The browser uses only the public/anon key; secret credentials stay server-side.
 * Without a valid signed-in session or deployed function, save an explicitly
 * labeled local demo record so that the enquiry flow remains usable.
 */
export async function createOrderRequest(
  input: CreateOrderRequestInput,
): Promise<CreateOrderRequestResult> {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL
    && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  );

  if (configured) {
    try {
      const supabase = getSupabaseBrowserClient();
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        return createDemoOrder(input, "Supabase session could not be checked; this request is demo-only.");
      }
      if (!sessionData.session) {
        return createDemoOrder(input, "Sign in is required for database persistence; this request is demo-only.");
      }

      const { data, error } = await supabase.functions.invoke("create-order", { body: input });
      if (error || !data?.order) {
        return createDemoOrder(input, "Order persistence is unavailable; this request is demo-only and was not saved to Supabase.");
      }

      return {
        mode: "persisted",
        order: { ...data.order, order_items: data.order.order_items ?? [], order_status_history: data.order.order_status_history ?? [], mode: "persisted" } as OrderRecord,
      };
    } catch {
      return createDemoOrder(input, "The database service is not reachable; this request is demo-only.");
    }
  }

  return createDemoOrder(input, "Supabase is not configured; this request is demo-only and was not persisted.");
}

export function getDemoOrderByCode(orderCode: string): OrderRecord | null {
  return readDemoOrders().find((order) => order.order_code === orderCode) ?? null;
}
