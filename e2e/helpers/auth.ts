import type { Page, Route } from "@playwright/test";

export const TEST_STORE_ID = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

export type SeedSessionOptions = {
  storeId?: string;
  orders?: Record<string, unknown>[];
  enquiries?: Record<string, unknown>[];
};

const defaultDemoOrders: Record<string, unknown>[] = [
  {
    id: "demo-order-1",
    order_code: "AWPL-DEMO01",
    customer_id: null,
    customer_name: "Sample Customer",
    customer_phone: "0000000000",
    delivery_address: "DEMO ADDRESS — not a real customer",
    store_id: TEST_STORE_ID,
    store_name: "Demo Store A",
    stores: { name: "Phase 9 Demo Dealer Store" },
    mrp_total: 540,
    status: "pending",
    language: "en",
    notes: "Fictional dashboard sample.",
    delivery_provider: "manual",
    created_at: "2026-12-22T09:00:00.000Z",
    updated_at: "2026-12-22T09:00:00.000Z",
    order_items: [{ product_id: "sample-product", product_name: "Sample Herbal Product", pack_size: "Demo pack", qty: 2, unit_mrp: 270 }],
    order_status_history: [{ status: "pending", note: "Demo request created", changed_by: null, created_at: "2026-12-22T09:00:00.000Z" }],
    mode: "demo",
  },
  {
    id: "demo-order-2",
    order_code: "AWPL-DEMO02",
    customer_id: null,
    customer_name: "Example Buyer",
    customer_phone: "0000000000",
    delivery_address: "SAMPLE LOCATION — no real address",
    store_id: TEST_STORE_ID,
    store_name: "Demo Store B",
    stores: { name: "Phase 9 Demo Dealer Store" },
    mrp_total: 320,
    status: "pending",
    language: "hi",
    notes: "Fictional dashboard sample.",
    delivery_provider: "manual",
    created_at: "2026-12-22T08:30:00.000Z",
    updated_at: "2026-12-22T08:35:00.000Z",
    order_items: [{ product_id: "sample-product-2", product_name: "Demo Daily Care Product", pack_size: "Demo pack", qty: 1, unit_mrp: 320 }],
    order_status_history: [{ status: "pending", note: "Demo request created", changed_by: null, created_at: "2026-12-22T08:30:00.000Z" }],
    mode: "demo",
  },
];

function makeFakeSession(storeId?: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) throw new Error("Phase 9 Playwright Supabase URL is missing.");
  const projectRef = new URL(supabaseUrl).hostname.split(".")[0];
  const userId = "11111111-2222-4333-8444-555555555555";
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const appMetadata: Record<string, unknown> = { provider: "email", providers: ["email"] };
  if (storeId) appMetadata.store_id = storeId;

  // Treat this as user-provided profile data, not copy that should be translated by the locale matrix.
  const user = {
    id: userId,
    aud: "authenticated",
    role: "authenticated",
    email: storeId ? "phase9-dealer@example.test" : "phase9-customer@example.test",
    email_confirmed_at: new Date().toISOString(),
    phone: "",
    app_metadata: appMetadata,
    user_metadata: { full_name: storeId ? "Phase 9 Test Dealer" : "Phase 9 Test Member" },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  const encode = (value: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(value))))
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const accessToken = encode({ alg: "none", typ: "JWT" }) + "." + encode({
    sub: userId,
    aud: "authenticated",
    role: "authenticated",
    email: user.email,
    app_metadata: user.app_metadata,
    user_metadata: user.user_metadata,
    exp: expiresAt,
    iat: expiresAt - 3600,
    iss: supabaseUrl + "/auth/v1",
  }) + ".phase9-test-signature";

  return {
    storageKey: "sb-" + projectRef + "-auth-token",
    session: {
      access_token: accessToken,
      refresh_token: "phase9-playwright-refresh-token",
      token_type: "bearer",
      expires_in: 3600,
      expires_at: expiresAt,
      user,
    },
    userId,
  };
}

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,PATCH,OPTIONS",
  "access-control-allow-headers": "apikey,authorization,content-type,prefer,range,x-client-info",
  "access-control-expose-headers": "content-range,content-location",
};

async function fulfilRows(route: Route, rows: Record<string, unknown>[]) {
  await route.fulfill({
    status: 200,
    headers: { ...corsHeaders, "content-type": "application/json", "content-range": `0-${Math.max(0, rows.length - 1)}/${rows.length}` },
    body: JSON.stringify(rows),
  });
}

export async function seedAuthenticatedSession(page: Page, options: SeedSessionOptions = {}) {
  const { storageKey, session, userId } = makeFakeSession(options.storeId);
  await page.addInitScript(({ key, savedSession }) => {
    window.localStorage.setItem("hr-auth-remember", "true");
    window.localStorage.setItem(key, JSON.stringify(savedSession));
    window.sessionStorage.setItem("hari-ram-startup-glow-seen-v1", "1");
  }, { key: storageKey, savedSession: session });

  // Keep the existing order-service demo fallback deterministic; no real order or
  // external Supabase write is made by the UI tests.
  await page.route("**/functions/v1/create-order**", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders, body: "" });
      return;
    }
    await route.fulfill({ status: 503, headers: { ...corsHeaders, "content-type": "application/json" }, body: JSON.stringify({ message: "Phase 9 mocked order service" }) });
  });

  await page.route("**/rest/v1/orders**", async (route) => {
    const method = route.request().method();
    if (method === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders, body: "" });
      return;
    }
    if (method === "PATCH") {
      const body = route.request().postDataJSON() as Record<string, unknown>;
      const id = route.request().url().match(/[?&]id=eq\.([^&]+)/)?.[1] ?? "phase9-mock-order";
      await route.fulfill({
        status: 200,
        headers: { "content-type": "application/vnd.pgrst.object+json" },
        body: JSON.stringify({ id: decodeURIComponent(id), ...body }),
      });
      return;
    }
    if (method === "POST") {
      await route.fulfill({ status: 201, headers: { ...corsHeaders, "content-type": "application/json" }, body: JSON.stringify({ id: "phase9-created-order" }) });
      return;
    }
    const stored = await page.evaluate(() => {
      try {
        const raw = window.localStorage.getItem("hari-ram-store-dashboard-demo-v1");
        return raw ? JSON.parse(raw) : null;
      } catch { return null; }
    });
    const rows = options.orders ?? (Array.isArray(stored) ? stored as Record<string, unknown>[] : defaultDemoOrders);
    await fulfilRows(route, rows.map((row) => ({
      ...row,
      store_id: options.storeId ? options.storeId : (row.store_id ?? null),
      stores: row.stores ?? (options.storeId ? { name: "Phase 9 Demo Dealer Store" } : undefined),
      order_items: row.order_items ?? [],
      order_status_history: row.order_status_history ?? [],
    })));
  });

  await page.route("**/rest/v1/enquiries**", async (route) => {
    const method = route.request().method();
    if (method === "OPTIONS") {
      await route.fulfill({ status: 204, headers: corsHeaders, body: "" });
      return;
    }
    if (method === "PATCH") {
      await route.fulfill({ status: 204, headers: corsHeaders, body: "" });
      return;
    }
    if (method === "POST") {
      const payload = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 201,
        headers: { ...corsHeaders, "content-type": "application/json" },
        body: JSON.stringify({ id: "phase9-created-enquiry", enquiry_code: "ENQ-A1B2C3", ...payload }),
      });
      return;
    }
    const saved = options.enquiries ?? [];
    await fulfilRows(route, saved.map((row) => ({ customer_id: userId, ...row })));
  });

  return { userId, storeId: options.storeId ?? null };
}

export async function seedCustomerSession(page: Page) {
  return seedAuthenticatedSession(page);
}

export async function seedDealerSession(page: Page, options: Omit<SeedSessionOptions, "storeId"> = {}) {
  return seedAuthenticatedSession(page, { ...options, storeId: TEST_STORE_ID });
}
