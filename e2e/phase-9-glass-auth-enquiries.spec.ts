import { expect, test } from "@playwright/test";
import { seedDealerSession } from "./helpers/auth";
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

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem("hari-ram-startup-glow-seen-v1", "1");
  });
});

// The app is exported beneath the repository basePath on GitHub Pages.
test("mobile floating glass capsule has exactly four customer tabs and no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("./");

  const nav = page.getByTestId("floating-glass-nav");
  await expect(nav).toBeVisible();
  await expect(nav.getByRole("link")).toHaveCount(4);
  await expect(page.getByTestId("glass-nav-home")).toHaveAttribute("href", /\/hari-ram-awpl-store\/$/);
  await expect(page.getByTestId("glass-nav-products")).toHaveAttribute("href", /\/hari-ram-awpl-store\/products\/?$/);
  await expect(page.getByTestId("glass-nav-orders")).toHaveAttribute("href", /\/hari-ram-awpl-store\/orders\/?$/);
  await expect(page.getByTestId("glass-nav-cart")).toHaveAttribute("href", /\/hari-ram-awpl-store\/cart\/?$/);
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
  await expect(drawer.getByTestId("drawer-account-header").getByText("Your account", { exact: true }).first()).toBeVisible();
  await expect(drawer.getByTestId("drawer-account-header")).toContainText("Sign in / Sign up");
  await expect(drawer.getByTestId("drawer-orders-link")).toHaveAttribute("href", /\/hari-ram-awpl-store\/orders\/?$/);
  await expect(drawer.getByTestId("drawer-orders-link")).toContainText("My Orders (AWPL-)");
  await expect(drawer.getByTestId("drawer-enquiries-link")).toHaveAttribute("href", /\/hari-ram-awpl-store\/orders\/\?tab=enquiries$/);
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
  const files = collectTextFiles(root, excluded);
  const internalStoreName = ["Kamla", "Wellness", "Center", "Sikar"].join(" ");


  for (const file of files) {
    const source = readFileSync(file, "utf8");
    for (const phone of phoneRepresentations()) {
      expect(source, "Unexpected seller phone in " + relative(root, file)).not.toContain(phone);
    }
    expect(source, "Internal sourcing-store identity leaked in " + relative(root, file)).not.toContain(internalStoreName);
  }

  await page.goto("./");
  const rendered = await page.content();
  const visibleText = await page.locator("body").innerText();
  for (const phone of phoneRepresentations()) {
    expect(rendered).not.toContain(phone);
    expect(visibleText).not.toContain(phone);
  }
  expect(rendered).not.toContain(internalStoreName);
  expect(visibleText).not.toContain(internalStoreName);
});

test("dealer Orders and Enquiries dashboard modes switch independently", async ({ page }) => {
  await seedDealerSession(page, {
    orders: [],
    enquiries: [{
      id: "bbbbbbbb-cccc-4ddd-8eee-ffffffffffff",
      enquiry_code: "ENQ-A1B2C3",
      customer_name: "Phase 9 Test Customer",
      customer_phone: "9000000000",
      product_id: "phase9-test-product",
      topic: "Product information",
      message: "Test enquiry inbox item.",
      language: "en",
      status: "new",
      created_at: new Date().toISOString(),
    }],
  });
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
