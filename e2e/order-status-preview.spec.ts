import { expect, test } from "@playwright/test";

test("customer status preview clearly identifies synthetic-only tracking and noindex", async ({ page }) => {
  await page.goto("order-status-preview/");

  await expect(page.getByRole("heading", { name: "Request status timeline" })).toBeVisible();
  await expect(page.getByText("DEMO DATA ONLY — NO LIVE TRACKING")).toBeVisible();
  await expect(page.getByText(/no sign-in, backend, database or shipment connection/)).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.getByRole("option")).toHaveCount(7);
});

test("received requests are explicitly not represented as accepted orders", async ({ page }) => {
  await page.goto("order-status-preview/");
  await page.getByLabel("Choose a synthetic tracking example").selectOption("DEMO-TRACK-002");

  await expect(page.getByTestId("demo-current-status")).toHaveText("Received");
  await expect(page.getByTestId("not-accepted-note")).toContainText("not the same as seller acceptance");
  await expect(page.getByTestId("demo-status-history").getByText("Submitted")).toBeVisible();
  await expect(page.getByTestId("demo-status-history").getByText("Received")).toBeVisible();
});

test("under-review sample shows the three recorded pre-acceptance milestones", async ({ page }) => {
  await page.goto("order-status-preview/");
  await page.getByLabel("Choose a synthetic tracking example").selectOption("DEMO-TRACK-003");

  const history = page.getByTestId("demo-status-history");
  await expect(history.getByText("Submitted")).toBeVisible();
  await expect(history.getByText("Received")).toBeVisible();
  await expect(history.getByText("Under review")).toBeVisible();
  await expect(page.getByTestId("not-accepted-note")).toBeVisible();
});

test("rejected sample stops at the rejection event", async ({ page }) => {
  await page.goto("order-status-preview/");
  await page.getByLabel("Choose a synthetic tracking example").selectOption("DEMO-TRACK-005");

  const history = page.getByTestId("demo-status-history");
  await expect(page.getByTestId("demo-current-status")).toHaveText("Rejected");
  await expect(history.getByText("Rejected")).toBeVisible();
  await expect(history.getByText("Dispatched")).toHaveCount(0);
  await expect(history.getByText("Delivered")).toHaveCount(0);
});

test("delivered sample displays the full accepted-to-delivered history", async ({ page }) => {
  await page.goto("order-status-preview/");
  await page.getByLabel("Choose a synthetic tracking example").selectOption("DEMO-TRACK-007");

  const history = page.getByTestId("demo-status-history");
  for (const status of ["Submitted", "Received", "Under review", "Accepted", "Dispatched", "Delivered"]) {
    await expect(history.getByText(status)).toBeVisible();
  }
});

test("customer preview contains no personal-data fields or order mutation controls", async ({ page }) => {
  await page.goto("order-status-preview/");

  await expect(page.locator("input")).toHaveCount(0);
  await expect(page.locator("textarea")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /submit order|accept order|cancel order|update status/i })).toHaveCount(0);
  await expect(page.getByText(/phone number|delivery address|customer name/i)).toHaveCount(0);
});

test("customer status preview stays within phone, tablet and desktop widths", async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("order-status-preview/");
    await expect(page.getByRole("heading", { name: "Request status timeline" })).toBeVisible();

    const dimensions = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
    }));

    expect(
      Math.max(dimensions.document, dimensions.body),
      "Horizontal overflow at viewport width " + width + "px"
    ).toBeLessThanOrEqual(dimensions.viewport + 1);
  }
});
