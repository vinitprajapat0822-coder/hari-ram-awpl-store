import { expect, test } from "@playwright/test";
import { seedCustomerSession } from "./helpers/auth";

const APP = "/hari-ram-awpl-store";

test.beforeEach(async ({ page }) => { await seedCustomerSession(page); });

async function saveJaipurLocation(page: import("@playwright/test").Page) {
  await page.locator("#location-city").fill("Jaipur");
  await page.locator("#location-pincode").fill("302001");
  await page.locator("#location-address").fill("Demo locality");
  await page.getByRole("button", { name: "Save location", exact: true }).click();
  await expect(page.getByTestId("saved-location")).toContainText("Jaipur");
}

test("manual city entry ranks nearby demo stores and visibly marks mock data", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(APP + "/cart/");
  await saveJaipurLocation(page);

  const storeCard = page.getByTestId("store-availability-card");
  await expect(storeCard.getByRole("heading", { name: "Nearest demo stores" })).toBeVisible();
  const stores = storeCard.getByTestId("nearest-store");
  await expect(stores).toHaveCount(3);
  await expect(stores.first()).toContainText("km (approx.)");
  await expect(stores.first().getByText("DEMO / MOCK", { exact: true })).toBeVisible();
  await expect(storeCard).toContainText("not verified outlets");
  await expect(stores.first().getByRole("button", { name: "Select for this enquiry" })).toBeVisible();
});

test("a selected demo store is shown in Cart and survives reload", async ({ page }) => {
  await page.goto(APP + "/cart/");
  await saveJaipurLocation(page);
  const firstStore = page.getByTestId("nearest-store").first();
  await firstStore.getByTestId("select-demo-store").click();
  await expect(firstStore.getByRole("button", { name: "Selected for enquiry" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("store-availability-card")).toContainText("Selected for enquiry");

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("hari-ram-location-v1") || "{}"));
  expect(saved.location.city).toBe("Jaipur");
  expect(saved.selectedStoreId).toBeTruthy();

  await page.reload();
  await expect(page.getByTestId("saved-location")).toContainText("Jaipur");
  await expect(page.getByTestId("store-availability-card")).toContainText("Selected for enquiry");
});

test("nearest-store card switches all new labels between English and Hindi", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(APP + "/cart/");
  await saveJaipurLocation(page);
  const storeCard = page.getByTestId("store-availability-card");
  await expect(storeCard.getByText("DEMO / MOCK", { exact: true }).first()).toBeVisible();

  const switcher = page.locator("header .language-switcher button");
  await switcher.nth(1).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(storeCard.getByRole("heading", { name: "नज़दीकी डेमो स्टोर" })).toBeVisible();
  await expect(storeCard.getByText("डेमो / मॉक", { exact: true }).first()).toBeVisible();
  await expect(storeCard).toContainText("सत्यापित आउटलेट");
  await expect(storeCard.getByTestId("nearest-store").first()).toContainText("डेमो स्टोर");
  await switcher.nth(0).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(storeCard.getByRole("heading", { name: "Nearest demo stores" })).toBeVisible();
});

test("permission denial leaves manual fallback available", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 0, longitude: 0 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (_success: PositionCallback, error: PositionErrorCallback) => {
          error({ code: 1, message: "denied", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
        },
      },
    });
  });
  await page.goto(APP + "/cart/");
  await page.getByRole("button", { name: "Use my current location", exact: true }).click();
  const alert = page.locator('[data-testid="location-picker"] [role="alert"]');
  await expect(alert).toContainText("Location permission was denied");
  await expect(alert).toContainText("to retry");
  await expect(alert).toContainText("Settings > Apps > Hari Ram AWPL Store > Permissions > Location");
  await expect(page.locator("#location-city")).toBeVisible();

  // GPS denial must not block manual Sikar/332xxx entry.
  await page.locator("#location-city").fill("Sikar");
  await page.locator("#location-pincode").fill("332001");
  await page.getByRole("button", { name: "Save location", exact: true }).click();
  await expect(page.getByTestId("saved-location")).toContainText("Sikar");
  await expect(page.getByTestId("saved-location")).toContainText("332001");

  const switcher = page.locator("header .language-switcher button");
  await switcher.nth(1).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await page.getByRole("button", { name: "मेरी वर्तमान लोकेशन उपयोग करें", exact: true }).click();
  await expect(alert).toContainText("लोकेशन अनुमति नहीं मिली");
  await expect(alert).toContainText("दोबारा कोशिश");
  await expect(alert).toContainText("Settings > Apps > Hari Ram AWPL Store > Permissions > Location");
  await expect(page.getByTestId("saved-location")).toContainText("332001");
});


test("selected demo store is included in WhatsApp enquiry as a mock reference", async ({ page }) => {
  await page.addInitScript(() => {
    const exposedWindow = window as Window & { __openedEnquiryUrl?: string | null };
    exposedWindow.__openedEnquiryUrl = null;
    window.open = ((url?: string | URL) => {
      exposedWindow.__openedEnquiryUrl = String(url ?? "");
      return null;
    }) as typeof window.open;
  });

  const productId = "awpl-apparels-asclepius-women-saree-crape";
  await page.goto(APP + "/product/" + productId + "/");
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();

  await page.goto(APP + "/profile/");
  await page.locator("#profile-name").fill("Test Customer");
  await page.locator("#profile-phone").fill("9876543210");
  // Nearest-store ranking remains based on the explicit Jaipur location; COD stays in the Sikar pilot.
  await page.locator("#profile-address").fill("Sikar, Rajasthan 332001");
  await page.getByRole("button", { name: "Save details", exact: true }).click();

  await page.goto(APP + "/cart/");
  await saveJaipurLocation(page);
  await page.getByTestId("nearest-store").first().getByTestId("select-demo-store").click();
  await page.getByTestId("send-order-whatsapp").click();

  const message = await page.evaluate(() => {
    const raw = (window as Window & { __openedEnquiryUrl?: string | null }).__openedEnquiryUrl;
    return raw ? new URL(raw).searchParams.get("text") : null;
  });
  expect(message).toContain("Selected demo store reference");
  expect(message).toContain("Demo Store");
  expect(message).toContain("mock reference only");
});
