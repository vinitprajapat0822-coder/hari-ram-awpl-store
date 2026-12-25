import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

async function openSupportHelper(page: import("@playwright/test").Page) {
  await page.goto("./");
  const openDrawer = page.getByTestId("open-account-sidebar");
  await expect(openDrawer).toBeVisible();
  // Wait for the drawer's mount effect to register the global open event.
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await openDrawer.click();
  const drawer = page.getByTestId("account-sidebar-drawer");
  await expect(drawer).toBeVisible();
  const support = drawer.getByTestId("support-helper-bot");
  await expect(support).toBeVisible();
  return support;
}

test.describe("account drawer support helper", () => {
  test("opens the drawer and expands the product enquiry FAQ", async ({ page }) => {
    const support = await openSupportHelper(page);
    await expect(support).toBeVisible();
    const faqButtons = support.getByRole("button");
    await expect(faqButtons).toHaveCount(4);
    await expect(faqButtons.nth(0)).toHaveAttribute("aria-expanded", "true");
    await faqButtons.nth(1).click();
    await expect(faqButtons.nth(1)).toHaveAttribute("aria-expanded", "true");
    await expect(support.getByText("Open a product and submit a separate ENQ enquiry. Enquiries are accepted across India and are not orders.")).toBeVisible();
  });

  test("FAQ interactions stay local and do not call external APIs", async ({ page }) => {
    const support = await openSupportHelper(page);
    const requests: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "fetch" || request.resourceType() === "xhr") requests.push(request.url());
    });
    await support.getByRole("button").nth(2).click();
    await support.getByRole("button").nth(0).click();
    expect(requests).toEqual([]);
  });

  test("support helper passes the scoped accessibility scan", async ({ page }) => {
    await openSupportHelper(page);
    const results = await new AxeBuilder({ page }).include('[data-testid="support-helper-bot"]').analyze();
    expect(results.violations).toEqual([]);
  });

  test("WhatsApp handoff asks unauthenticated visitors to sign in", async ({ page }) => {
    const support = await openSupportHelper(page);
    await support.getByRole("button").last().click();
    await expect(page.getByTestId("auth-gate-modal")).toBeVisible();
  });
});
