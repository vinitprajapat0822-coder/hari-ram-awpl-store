/* eslint-disable import/no-unresolved */
// @ts-ignore -- Supabase Edge Runtime resolves npm: package imports.
import { withSupabase } from "npm:@supabase/server@1";

declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (request: Request) => Response | Promise<Response>): void;
};

type JwtClaims = {
  sub?: string;
  app_metadata?: { store_id?: unknown };
};
type DbResult<T> = { data: T | null; error: { message?: string } | null };
type StoreOrder = { id: string; store_id: string | null };
type OrderLookup = {
  eq(column: string, value: string): {
    maybeSingle(): Promise<DbResult<StoreOrder>>;
  };
};
type AdminClient = {
  from(table: "orders"): {
    select(columns: string): OrderLookup;
  };
};
type SupabaseContext = {
  jwtClaims?: JwtClaims;
  supabaseAdmin: unknown;
};

const PARTNERS = ["porter_enterprise", "shiprocket_quick", "borzo"] as const;
type Partner = (typeof PARTNERS)[number];

function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

function manualFallback(reason: string, provider?: string) {
  return json({
    provider_id: "manual",
    fallback_to_manual: true,
    requires_manual_assignment: true,
    reason,
    requested_provider: provider ?? null,
  });
}

function parsePositiveNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

Deno.serve(withSupabase(
  { auth: "user" },
  async (request: Request, ctx: SupabaseContext) => {
    if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

    // withSupabase validates the bearer JWT; app_metadata is trusted server-issued
    // authorization metadata, never user-editable user_metadata.
    const claims = ctx.jwtClaims;
    if (!claims?.sub) return json({ error: "A verified user session is required." }, 401);
    const storeId = claims.app_metadata?.store_id;
    if (typeof storeId !== "string" || !/^[0-9a-f-]{36}$/i.test(storeId)) {
      return json({ error: "A trusted store assignment is required." }, 403);
    }

    let body: { orderId?: unknown; distanceKm?: unknown; weightKg?: unknown };
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid JSON body." }, 400);
    }
    if (typeof body.orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.orderId)) {
      return json({ error: "A valid order id is required." }, 400);
    }

    const admin = ctx.supabaseAdmin as AdminClient;
    const { data: order, error } = await admin.from("orders")
      .select("id, store_id")
      .eq("id", body.orderId)
      .maybeSingle();
    if (error) return json({ error: "Order ownership could not be verified." }, 500);
    if (!order) return json({ error: "Order not found." }, 404);
    if (order.store_id !== storeId) return json({ error: "This order is outside your assigned store." }, 403);

    const providerValue = Deno.env.get("DELIVERY_PROVIDER") ?? "";
    if (!PARTNERS.includes(providerValue as Partner)) {
      return manualFallback("provider_not_configured", providerValue || undefined);
    }
    const provider = providerValue as Partner;
    const apiKey = Deno.env.get("DELIVERY_PROVIDER_API_KEY");
    const apiBaseUrl = Deno.env.get("DELIVERY_PROVIDER_BASE_URL");
    if (!apiKey?.trim() || !apiBaseUrl?.trim()) {
      return manualFallback("credentials_missing", provider);
    }

    let endpoint: URL;
    try {
      endpoint = new URL(apiBaseUrl);
    } catch {
      return manualFallback("invalid_provider_configuration", provider);
    }
    if (endpoint.protocol !== "https:") {
      return manualFallback("invalid_provider_configuration", provider);
    }

    const distanceKm = parsePositiveNumber(body.distanceKm);
    const weightKg = parsePositiveNumber(body.weightKg);
    const minDistance = Number(Deno.env.get("DELIVERY_MIN_DISTANCE_KM"));
    const maxDistance = Number(Deno.env.get("DELIVERY_MAX_DISTANCE_KM"));
    const maxWeight = Number(Deno.env.get("DELIVERY_MAX_WEIGHT_KG"));
    if (!distanceKm || !weightKg
      || (Number.isFinite(minDistance) && distanceKm < minDistance)
      || (Number.isFinite(maxDistance) && distanceKm > maxDistance)
      || (Number.isFinite(maxWeight) && weightKg > maxWeight)) {
      return manualFallback("service_rules_not_matched", provider);
    }

    // Credentials alone do not prove a provider API contract or account access.
    // Add an official provider-specific transport only after the owner supplies
    // its current docs, enabled account and credentials. No partner call is made here.
    return manualFallback("provider_adapter_not_configured", provider);
  },
));
