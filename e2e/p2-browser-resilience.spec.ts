import { expect, test } from "@playwright/test";
import { seedCustomerSession } from "./helpers/auth";

const PRODUCT_ROUTE = "product/awpl-apparels-asclepius-women-saree-crape/";
const PRODUCT_NAME = "ASCLEPIUS WOMEN SAREE CRAPE";
const STORE_KEY = "hari-ram-awpl-store";

test("malformed persisted JSON is recovered without breaking profile editing", async ({ page }) => {
  await seedCustomerSession(page);
  await page.goto("profile/");
  await page.evaluate((key) => {
    window.localStorage.setItem(key, "{this-is-not-valid-json");
  }, STORE_KEY);

  await page.reload();

  await expect(page.getByRole("heading", { name: "Your Details" })).toBeVisible();
  await expect(page.getByLabel("Full name *")).toHaveValue("");
  await expect(page.getByLabel("Mobile Number *")).toBeVisible();

  await page.getByLabel("Full name *").fill("Storage Recovery QA");
  await page.getByLabel("Mobile Number *").fill("9876543210");
  await page.getByLabel("Delivery Address *").fill("12 QA Road");
  await page.getByRole("button", { name: "Save details", exact: true }).click();

  await expect.poll(async () => page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed?.state?.user?.name ?? null;
    } catch {
      return null;
    }
  }, STORE_KEY)).toBe("Storage Recovery QA");

  const persisted = await page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) ?? "null"), STORE_KEY);
  expect(persisted.version).toBe(4);
  expect(persisted.state.user).toEqual({
    name: "Storage Recovery QA",
    phone: "9876543210",
    address: "12 QA Road",
  });
});

test("cart changes in one tab appear in another already-open tab", async ({ page, context }) => {
  await seedCustomerSession(page);
  await page.goto(PRODUCT_ROUTE);

  const secondTab = await context.newPage();
  await seedCustomerSession(secondTab);
  await secondTab.goto("cart/");
  await expect(secondTab.getByText("Your cart is waiting", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Add to cart", exact: true }).click();

  await expect(secondTab.getByText(PRODUCT_NAME, { exact: true })).toBeVisible({ timeout: 10000 });
  await expect(secondTab.getByText("Your cart is waiting", { exact: true })).toHaveCount(0);
});

test("keyboard navigation exposes a visible focus indicator on the profile page", async ({ page }) => {
  await seedCustomerSession(page);
  await page.goto("profile/");
  await page.keyboard.press("Tab");

  const focusedControl = await page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element) return null;
    const style = getComputedStyle(element);
    return {
      tagName: element.tagName,
      focusVisible: element.matches(":focus-visible"),
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
    };
  });

  expect(focusedControl).not.toBeNull();
  expect(["A", "BUTTON"].includes(focusedControl!.tagName)).toBe(true);
  expect(focusedControl!.focusVisible).toBe(true);
  expect(focusedControl!.outlineStyle).toBe("solid");
  expect(focusedControl!.outlineWidth).toBe("2px");
});
