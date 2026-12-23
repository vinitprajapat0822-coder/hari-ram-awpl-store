import { expect, test, type Page } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, extname } from "node:path";

const PROTECTED_PHONE_FRAGMENTS = [
  ["9799", "133838"],
  ["9197", "99133838"],
];

function phoneRepresentations() {
  return PROTECTED_PHONE_FRAGMENTS.map((parts) => parts.join(""));
}

function collectTextFiles(root: string, excluded: Set<string>, output: string[] = []) {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!excluded.has(entry.name)) collectTextFiles(join(root, entry.name), excluded, output);
      continue;
    }
    const extension = extname(entry.name).toLowerCase();
    if ([".md", ".mdx", ".txt", ".ts", ".tsx", ".js", ".jsx", ".cjs", ".mjs", ".json", ".sql", ".css", ".yml", ".yaml", ".html", ".svg", ".sh"].includes(extension)) {
      output.push(join(root, entry.name));
    }
  }
  return output;
}

async function seedDealerSession(page: Page) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) throw new Error("Phase 9 Playwright Supabase URL is missing.");
  const projectRef = new URL(supabaseUrl).hostname.split(".")[0];
  const userId = "11111111-2222-4333-8444-555555555555";
  const storeId = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const mockUser = {
    id: userId,
    aud: "authenticated",
    role: "authenticated",
    email: "phase9-dealer@example.test",
    email_confirmed_at: new Date().toISOString(),
    phone: "",
    app_metadata: { provider: "email", providers: ["email"], store_id: storeId },
    user_metadata: { full_name: "Phase 9 Test Dealer" },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  const encode = (value: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(value))))
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const accessToken = encode({ alg: "none", typ: "JWT" }) + "." + encode({
    sub: userId,
    aud: "authenticated",
    role: "authenticated",
    email: mockUser.email,
    app_metadata: mockUser.app_metadata,
    user_metadata: mockUser.user_metadata,
    exp: expiresAt,
    iat: expiresAt - 3600,
    iss: supabaseUrl + "/auth/v1",
  }) + ".phase9-test-signature";

  await page.route("**/rest/v1/orders**", async (route) => {
    await route.fulfill({
      status: 200,
      headers: { "content-type": "application/json", "content-range": "0-0/0" },
      body: "[]",
    });
  });
  await page.route("**/rest/v1/enquiries**", async (route) => {
    await route.fulfill({
      status: 200,
      headers: { "content-type": "application/json", "content-range": "0-0/1" },
      body: JSON.stringify([{
        id: "bbbbbbbb-cccc-4ddd-8eee-ffffffffffff",
        enquiry_code: "ENQ-A1B2C3",
        customer_id: userId,
        customer_name: "Phase 9 Test Customer",
        customer_phone: "9000000000",
        product_id: "phase9-test-product",
        topic: "Product information",
        message: "Test enquiry inbox item.",
        language: "en",
        status: "new",
        created_at: new Date().toISOString(),
      }]),
    });
  });
  await page.addInitScript(({ storageKey, session }) => {
    window.localStorage.setItem("hr-auth-remember", "true");
    window.localStorage.setItem(storageKey, JSON.stringify(session));
    window.sessionStorage.setItem("hari-ram-startup-glow-seen-v1", "1");
  }, {
    storageKey: "sb-" + projectRef + "-auth-token",
    session: {
      access_token: accessToken,
      refresh_token: "phase9-playwright-refresh-token",
      token_type: "bearer",
      expires_in: 3600,
      expires_at: expiresAt,
      user: mockUser,
    },
  });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem("hari-ram-startup-glow-seen-v1", "1");
  });
});

test("mobile floating glass capsule has exactly four customer tabs and no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("./");

  const nav = page.getByTestId("floating-glass-nav");
  await expect(nav).toBeVisible();
  await expect(nav.getByRole("link")).toHaveCount(4);
  await expect(page.getByTestId("glass-nav-home")).toHaveAttribute("href", "/");
  await expect(page.getByTestId("glass-nav-products")).toHaveAttribute("href", "/products");
  await expect(page.getByTestId("glass-nav-orders")).toHaveAttribute("href", "/orders");
  await expect(page.getByTestId("glass-nav-cart")).toHaveAttribute("href", "/cart");
  await expect(nav.getByRole("link", { name: /store dashboard/i })).toHaveCount(0);

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport);
});

test("left account drawer exposes account, AWPL orders, ENQ enquiries and bilingual support bot", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("./");
  await page.getByTestId("open-account-sidebar").click();

  const drawer = page.getByTestId("account-sidebar-drawer");
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText("Your account", { exact: true })).toBeVisible();
  await expect(drawer.getByTestId("drawer-account-header")).toContainText("Sign in / Sign up");
  await expect(drawer.getByTestId("drawer-orders-link")).toHaveAttribute("href", "/orders/");
  await expect(drawer.getByTestId("drawer-orders-link")).toContainText("My Orders (AWPL-)");
  await expect(drawer.getByTestId("drawer-enquiries-link")).toHaveAttribute("href", "/orders/?tab=enquiries");
  await expect(drawer.getByTestId("drawer-enquiries-link")).toContainText("My Enquiries (ENQ-)");
  await expect(drawer.getByTestId("support-helper-bot")).toBeVisible();
  await expect(drawer.getByTestId("support-helper-bot")).toContainText("Support & Order Helper");
  await expect(drawer.getByTestId("support-helper-bot").getByRole("button")).toHaveCount(4);
  await expect(drawer.getByTestId("drawer-dealer-dashboard-link")).toHaveCount(0);
});

test("unauthenticated cart checkout action opens AuthGateModal", async ({ page }) => {
  await page.goto("./");
  const addButton = page.getByRole("button", { name: /Add to cart/ }).first();
  await expect(addButton).toBeVisible();
  await addButton.click();
  await expect(page.getByTestId("auth-gate-modal")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sign in to continue" })).toBeVisible();
});

test("unauthenticated product ENQ action opens AuthGateModal instead of submitting", async ({ page }) => {
  await page.goto("./");
  const productHref = await page.locator("a.product-card__details").first().getAttribute("href");
  expect(productHref).toBeTruthy();
  await page.goto(productHref!);
  await page.getByTestId("open-product-enquiry").click();
  await expect(page.getByTestId("auth-gate-modal")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("Sign in is required before submitting an ENQ enquiry.");
});

test("unauthenticated /orders route opens AuthGateModal", async ({ page }) => {
  await page.goto("orders/");
  await expect(page.getByTestId("auth-gate-modal")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("Sign in is required to view order and enquiry history.");
});

test("seller WhatsApp destination is absent from source, docs and public DOM", async ({ page }) => {
  const root = process.cwd();
  const excluded = new Set([".git", "node_modules", ".next", "out", "coverage", "test-results", "playwright-report"]);
  const roots = ["src", "supabase", "e2e", "scripts", "docs", "public", ".github"]
    .map((path) => join(root, path))
    .filter((path) => {
      try { return readdirSync(path).length >= 0; } catch { return false; }
    });
  const files = roots.flatMap((path) => collectTextFiles(path, excluded));
  const readme = join(root, "README.md");
  try { readFileSync(readme, "utf8"); files.push(readme); } catch { /* README may be absent in a minimal checkout. */ }

  for (const file of files) {
    const source = readFileSync(file, "utf8");
    for (const phone of phoneRepresentations()) {
      expect(source, "Unexpected seller phone in " + relative(root, file)).not.toContain(phone);
    }
  }

  await page.goto("./");
  const rendered = await page.content();
  const visibleText = await page.locator("body").innerText();
  for (const phone of phoneRepresentations()) {
    expect(rendered).not.toContain(phone);
    expect(visibleText).not.toContain(phone);
  }
});

test("dealer Orders and Enquiries dashboard modes switch independently", async ({ page }) => {
  await seedDealerSession(page);
  await page.goto("store-dashboard/");
  const switcher = page.getByTestId("dealer-dashboard-mode-switch");
  await expect(switcher).toBeVisible();
  await expect(page.getByTestId("dealer-orders-tab")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("dealer-stat-expected")).toBeVisible();

  await page.getByTestId("dealer-enquiries-tab").click();
  await expect(page.getByTestId("dealer-enquiries-tab")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("dealer-enquiry-inbox")).toBeVisible();
  await expect(page.getByText("ENQ-A1B2C3")).toBeVisible();
  await expect(page.getByTestId("dealer-enquiry-pending-count")).toHaveText("1");

  await page.getByTestId("dealer-orders-tab").click();
  await expect(page.getByTestId("dealer-orders-tab")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("dealer-stats-strip")).toBeVisible();
  await expect(page.getByTestId("dealer-enquiry-inbox")).toHaveCount(0);
});
