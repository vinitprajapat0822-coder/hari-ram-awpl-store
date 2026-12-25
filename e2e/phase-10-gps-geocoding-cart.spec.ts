import { expect, test } from "@playwright/test";
import { seedCustomerSession, seedDealerSession, TEST_STORE_ID } from "./helpers/auth";

const APP = "/hari-ram-awpl-store";
const PRODUCT_ID = "awpl-apparels-asclepius-women-saree-crape";

async function addProductAndProfile(page: import("@playwright/test").Page, address: string) {
  await page.goto(APP + "/product/" + PRODUCT_ID + "/");
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.goto(APP + "/profile/");
  await page.locator("#profile-name").fill("Phase Ten Test Customer");
  await page.locator("#profile-phone").fill("9876543210");
  await page.locator("#profile-address").fill(address);
  await page.getByRole("button", { name: "Save details", exact: true }).click();
}

test("mocked GPS reverse-geocodes the Sikar delivery pin and forwards coordinates plus editable landmark", async ({ page }) => {
  await seedCustomerSession(page);
  await page.context().grantPermissions(["geolocation"], { origin: "http://127.0.0.1:3000" });
  await page.context().setGeolocation({ latitude: 27.6094, longitude: 75.1397 });
  await page.route("**/data/reverse-geocode-client**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ city: "Sikar", principalSubdivision: "Rajasthan", postcode: "332001", locality: "Shastri Nagar" }),
    });
  });
  await addProductAndProfile(page, "Sikar, Rajasthan 332001");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(APP + "/cart/");

  await page.getByTestId("use-current-location").click();
  await expect(page.locator("#location-city")).toHaveValue("Sikar");
  await expect(page.locator("#location-pincode")).toHaveValue("332001");
  await expect(page.locator("#location-address")).toHaveValue("Shastri Nagar");
  await expect(page.getByTestId("location-picker")).toContainText("GPS pin saved");

  const landmark = page.getByTestId("address-landmark-input");
  await landmark.fill("Bhatia Circle, House 18");
  await expect(landmark).toHaveValue("Bhatia Circle, House 18");
  await expect(page.getByTestId("checkout-summary-dock")).toBeVisible();
  await expect(page.getByTestId("checkout-eligibility")).toContainText("COD Only");
  await expect(page.getByTestId("checkout-mrp-total")).toContainText("Total (MRP)");

  await page.getByTestId("send-order-whatsapp").click();
  await expect(page).toHaveURL(/\/orders\/\?code=AWPL-/);
  const saved = await page.evaluate(() => JSON.parse(window.localStorage.getItem("hari-ram-orders-v1") ?? "[]") as Array<Record<string, unknown>>);
  expect(saved[0]).toMatchObject({
    customer_lat: 27.6094,
    customer_lng: 75.1397,
    customer_city: "Sikar",
    customer_pin_code: "332001",
    customer_locality: "Shastri Nagar",
    customer_landmark: "Bhatia Circle, House 18",
    maps_url: "https://www.google.com/maps?q=27.6094,75.1397",
  });
});

test("reverse-geocode failure retains editable manual Sikar / 332xxx fallback without sending approximate coordinates", async ({ page }) => {
  await seedCustomerSession(page);
  await page.context().grantPermissions(["geolocation"], { origin: "http://127.0.0.1:3000" });
  await page.context().setGeolocation({ latitude: 26.9124, longitude: 75.7873 });
  await page.route("**/data/reverse-geocode-client**", async (route) => {
    await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "mock unavailable" }) });
  });
  await addProductAndProfile(page, "Jaipur, Rajasthan 302001");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(APP + "/cart/");

  await page.getByTestId("use-current-location").click();
  await expect(page.getByTestId("location-picker")).toContainText("address lookup was unavailable");
  await page.locator("#location-city").fill("Sikar");
  await page.locator("#location-pincode").fill("332001");
  await page.locator("#location-address").fill("Shastri Nagar");
  await page.getByRole("button", { name: "Save location", exact: true }).click();

  await expect(page.getByTestId("saved-location")).toContainText("Sikar");
  await expect(page.getByTestId("saved-location")).toContainText("332001");
  await expect(page.getByTestId("checkout-eligibility")).toContainText("COD Only");
  await page.getByTestId("address-landmark-input").fill("Near Bus Stand");
  await page.getByTestId("send-order-whatsapp").click();
  await expect(page).toHaveURL(/\/orders\/\?code=AWPL-/);

  const saved = await page.evaluate(() => JSON.parse(window.localStorage.getItem("hari-ram-orders-v1") ?? "[]") as Array<Record<string, unknown>>);
  expect(saved[0]).toMatchObject({
    customer_lat: null,
    customer_lng: null,
    customer_city: "Sikar",
    customer_pin_code: "332001",
    customer_locality: "Shastri Nagar",
    customer_landmark: "Near Bus Stand",
    maps_url: null,
  });
});

test("dealer dashboard shows Open Pin in Maps only on AWPL orders with valid coordinates", async ({ page }) => {
  await seedDealerSession(page, {
    orders: [
      {
        id: "phase10-awpl-with-gps",
        order_code: "AWPL-PHASE10",
        customer_id: null,
        customer_name: "GPS Customer",
        customer_phone: "9000000000",
        delivery_address: "Sikar, Rajasthan 332001",
        customer_lat: 27.6094,
        customer_lng: 75.1397,
        customer_landmark: "Bhatia Circle",
        maps_url: "https://www.google.com/maps?q=27.6094,75.1397",
        store_id: TEST_STORE_ID,
        mrp_total: 120,
        status: "pending",
        language: "en",
        notes: null,
        created_at: "2026-12-24T08:00:00.000Z",
        updated_at: "2026-12-24T08:00:00.000Z",
        order_items: [],
        order_status_history: [],
      },
      {
        id: "phase10-awpl-no-gps",
        order_code: "AWPL-NOGPS",
        customer_id: null,
        customer_name: "Manual Customer",
        customer_phone: "9000000001",
        delivery_address: "Sikar, Rajasthan 332001",
        customer_lat: null,
        customer_lng: null,
        store_id: TEST_STORE_ID,
        mrp_total: 150,
        status: "pending",
        language: "en",
        notes: null,
        created_at: "2026-12-24T08:01:00.000Z",
        updated_at: "2026-12-24T08:01:00.000Z",
        order_items: [],
        order_status_history: [],
      },
    ],
  });
  await page.goto(APP + "/store-dashboard/");
  const mapLinks = page.getByTestId("order-open-map");
  await expect(mapLinks).toHaveCount(1);
  await expect(mapLinks).toHaveAttribute("href", "https://www.google.com/maps?q=27.6094,75.1397");
  await expect(mapLinks).toHaveAttribute("target", "_blank");
});
