// @ts-ignore -- Supabase Edge Runtime resolves npm: package imports.
import { withSupabase } from "npm:@supabase/server@1";
import { getOfferPrice } from "../_shared/offer-pricing.ts";

declare const Deno: {
  serve(handler: (request: Request) => Response | Promise<Response>): void;
};

type DbError = { code?: string; message?: string } | null;
type DbResult<T> = { data: T | null; error: DbError };

type PersistedOrderRow = {
  id: string;
  order_code: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  customer_lat: number | null;
  customer_lng: number | null;
  maps_url: string | null;
  customer_landmark: string | null;
  customer_city: string | null;
  customer_pin_code: string | null;
  customer_locality: string | null;
  store_id: string | null;
  mrp_total: number;
  offer_total: number;
  status: "pending";
  language: "en" | "hi";
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type HistoryRow = {
  id: string;
  order_id: string;
  status: "pending";
  note: string | null;
  changed_by: string | null;
  created_at: string;
};

type InsertSingleQuery<T> = {
  select(columns: string): {
    single(): Promise<DbResult<T>>;
  };
};

type DeleteQuery = {
  eq(column: string, value: string): Promise<DbResult<unknown>>;
};

type HistoryQuery = {
  eq(column: string, value: string): {
    order(column: string, options: { ascending: boolean }): Promise<DbResult<HistoryRow[]>>;
  };
};

type AdminClient = {
  from(table: "orders"): {
    insert(values: Record<string, unknown>): InsertSingleQuery<PersistedOrderRow>;
    delete(): DeleteQuery;
  };
  from(table: "order_items"): {
    insert(values: Record<string, unknown>[]): Promise<DbResult<unknown>>;
  };
  from(table: "order_status_history"): {
    select(columns: string): HistoryQuery;
  };
};

type SupabaseUserContext = {
  jwtClaims?: { sub?: string };
  supabaseAdmin: unknown;
};

type ItemInput = {
  productId: string;
  productName: string;
  packSize: string;
  qty: number;
  unitMrp: number;
  unitOfferPrice: number;
};

function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

function makeOrderCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return "AWPL-" + Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

function validText(value: unknown, max: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;
}

// The wrapper validates the caller's user JWT, handles CORS/preflight, and
// supplies a user-scoped client plus a server-only admin client. The platform
// verify_jwt check is disabled in config.toml so this SDK performs validation.
Deno.serve(withSupabase(
  { auth: "user" },
  async (request: Request, ctx: SupabaseUserContext) => {
    if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

    const customerId = ctx.jwtClaims?.sub;
    if (!customerId) return json({ error: "A verified customer session is required." }, 401);

    const admin = ctx.supabaseAdmin as AdminClient;

    let body: {
      customerName?: unknown;
      customerPhone?: unknown;
      deliveryAddress?: unknown;
      language?: unknown;
      items?: unknown;
      demoStoreReference?: unknown;
      deliveryLandmark?: unknown;
      deliveryAddressLabel?: unknown;
      customerLat?: unknown;
      customerLng?: unknown;
      customerCity?: unknown;
      customerPinCode?: unknown;
      customerLocality?: unknown;
      customerLandmark?: unknown;
    };
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid JSON body." }, 400);
    }

    if (!validText(body.customerName, 120)
      || !validText(body.customerPhone, 32)
      || !validText(body.deliveryAddress, 500)
      || (body.language !== "en" && body.language !== "hi")
      || !Array.isArray(body.items)
      || body.items.length < 1
      || body.items.length > 40) {
      return json({ error: "Customer details or cart items are invalid." }, 400);
    }

    const hasLatitude = typeof body.customerLat === "number";
    const hasLongitude = typeof body.customerLng === "number";
    if (hasLatitude !== hasLongitude
      || (hasLatitude && (!Number.isFinite(body.customerLat) || (body.customerLat as number) < -90 || (body.customerLat as number) > 90
        || !Number.isFinite(body.customerLng) || (body.customerLng as number) < -180 || (body.customerLng as number) > 180))) {
      return json({ error: "Customer GPS coordinates are invalid." }, 400);
    }
    if ((body.customerCity != null && !validText(body.customerCity, 100))
      || (body.customerPinCode != null && (typeof body.customerPinCode !== "string" || !/^\d{6}$/.test(body.customerPinCode)))
      || (body.customerLocality != null && (typeof body.customerLocality !== "string" || body.customerLocality.length > 120))
      || (body.customerLandmark != null && (typeof body.customerLandmark !== "string" || body.customerLandmark.length > 120))) {
      return json({ error: "Customer location details are invalid." }, 400);
    }

    const items: ItemInput[] = [];
    for (const candidate of body.items) {
      const item = candidate as Partial<ItemInput>;
      if (!validText(item.productId, 120)
        || !validText(item.productName, 180)
        || typeof item.packSize !== "string"
        || item.packSize.length > 100
        || !Number.isInteger(item.qty)
        || (item.qty as number) < 1
        || (item.qty as number) > 99
        || typeof item.unitMrp !== "number"
        || !Number.isSafeInteger(item.unitMrp)
        || item.unitMrp < 1
        || item.unitMrp > 10000000
        || typeof item.unitOfferPrice !== "number"
        || !Number.isSafeInteger(item.unitOfferPrice)
        || item.unitOfferPrice !== getOfferPrice(item.unitMrp)) {
        return json({ error: "One or more order items are invalid." }, 400);
      }

      items.push({
        productId: item.productId,
        productName: item.productName.trim(),
        packSize: item.packSize,
        qty: item.qty as number,
        unitMrp: item.unitMrp,
        unitOfferPrice: item.unitOfferPrice,
      });
    }

    const customerCity = typeof body.customerCity === "string" ? body.customerCity.trim() : "";
    const customerPinCode = typeof body.customerPinCode === "string" ? body.customerPinCode.trim() : "";
    const customerLocality = typeof body.customerLocality === "string" ? body.customerLocality.trim().slice(0, 120) : "";
    const customerLandmark = typeof body.customerLandmark === "string"
      ? body.customerLandmark.trim().replace(/[\r\n]+/g, " ").slice(0, 120)
      : typeof body.deliveryLandmark === "string"
        ? body.deliveryLandmark.trim().replace(/[\r\n]+/g, " ").slice(0, 120)
        : "";
    const normalizedAddress = [body.deliveryAddress, customerCity, customerPinCode].filter(Boolean).join(" ").toLocaleLowerCase("en-IN");
    const hasSikarName = /(^|[^a-z])sikar([^a-z]|$)/i.test(normalizedAddress)
      || normalizedAddress.includes("सीकर");
    const hasSikarPinPrefix = /(?:^|[^0-9])332(?:[0-9]{3})?(?=$|[^0-9])/.test(normalizedAddress);
    if (!hasSikarName && !hasSikarPinPrefix) {
      return json({
        error: "AWPL COD order requests are currently limited to Sikar, Rajasthan (PIN codes beginning 332). Product enquiries are available across India.",
        code: "OUTSIDE_SIKAR_COD_PILOT",
      }, 422);
    }

    const mrpTotal = items.reduce((sum, item) => sum + item.qty * item.unitMrp, 0);
    const offerTotal = items.reduce((sum, item) => sum + item.qty * item.unitOfferPrice, 0);
    if (!Number.isFinite(mrpTotal) || mrpTotal > 100000000 || !Number.isFinite(offerTotal) || offerTotal > mrpTotal) {
      return json({ error: "Order total is invalid." }, 400);
    }

    const demoStoreReference = typeof body.demoStoreReference === "string"
      ? body.demoStoreReference.slice(0, 180)
      : "";
    const deliveryAddressLabel = body.deliveryAddressLabel === "home" || body.deliveryAddressLabel === "shop" || body.deliveryAddressLabel === "office"
      ? body.deliveryAddressLabel
      : "";
    const noteLines = [
      demoStoreReference ? "Demo store reference only (not a verified outlet or assignment): " + demoStoreReference : "",
      deliveryAddressLabel ? "Address type: " + deliveryAddressLabel : "",
      customerLandmark ? "Landmark: " + customerLandmark : "",
    ].filter(Boolean);
    const notes = noteLines.length ? noteLines.join("\n") : null;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const orderCode = makeOrderCode();
      const { data: order, error: orderError } = await admin.from("orders").insert({
        order_code: orderCode,
        customer_id: customerId,
        customer_name: body.customerName.trim(),
        customer_phone: body.customerPhone.trim(),
        delivery_address: body.deliveryAddress.trim(),
        customer_lat: hasLatitude ? body.customerLat as number : null,
        customer_lng: hasLongitude ? body.customerLng as number : null,
        maps_url: hasLatitude && hasLongitude ? `https://www.google.com/maps?q=${body.customerLat},${body.customerLng}` : null,
        customer_landmark: customerLandmark || null,
        customer_city: customerCity || null,
        customer_pin_code: customerPinCode || null,
        customer_locality: customerLocality || null,
        store_id: null,
        mrp_total: mrpTotal,
        offer_total: offerTotal,
        status: "pending",
        language: body.language,
        notes,
      }).select("id, order_code, customer_id, customer_name, customer_phone, delivery_address, customer_lat, customer_lng, maps_url, customer_landmark, customer_city, customer_pin_code, customer_locality, store_id, mrp_total, offer_total, status, language, notes, created_at, updated_at").single();

      if (orderError?.code === "23505") continue;
      if (orderError || !order) {
        return json({ error: "The order request could not be saved." }, 500);
      }

      const rows = items.map((item) => ({
        order_id: order.id,
        product_id: item.productId,
        product_name: item.productName,
        pack_size: item.packSize,
        qty: item.qty,
        unit_mrp: item.unitMrp,
        unit_offer_price: item.unitOfferPrice,
      }));
      const { error: itemsError } = await admin.from("order_items").insert(rows);
      if (itemsError) {
        await admin.from("orders").delete().eq("id", order.id);
        return json({ error: "The order items could not be saved; no order was retained." }, 500);
      }

      const { data: history } = await admin.from("order_status_history")
        .select("id, order_id, status, note, changed_by, created_at")
        .eq("order_id", order.id)
        .order("created_at", { ascending: true });

      return json({
        order: {
          ...order,
          order_items: rows,
          order_status_history: history ?? [],
          mode: "persisted",
        },
      }, 201);
    }

    return json({ error: "A unique order code could not be allocated. Please retry." }, 503);
  },
));
