import { expect, test } from "@playwright/test";

test("seller workspace preview is explicitly synthetic and has no live seller actions", async ({ page }) => {
  await page.goto("seller-preview/");

  await expect(page.getByRole("heading", { name: "Order review workspace" })).toBeVisible();
  await expect(page.getByText("DEMO DATA ONLY — NOT A LIVE ORDER SYSTEM")).toBeVisible();
  await expect(page.getByText(/There is no seller sign-in, backend connection, customer information or order processing/)).toBeVisible();
  await expect(page.getByTestId("seller-demo-order")).toHaveCount(7);
  await expect(page.getByRole("button", { name: /Accept order|Reject order|Dispatch order|Mark delivered/i })).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("seller workspace preview filters synthetic requests by status and reference", async ({ page }) => {
  await page.goto("seller-preview/");

  await page.getByRole("button", { name: "Received", exact: true }).click();
  await expect(page.getByTestId("seller-demo-order")).toHaveCount(1);
  await expect(page.getByText("DEMO-2026-001")).toBeVisible();

  await page.getByRole("button", { name: "All requests", exact: true }).click();
  await page.getByRole("searchbox", { name: "Search synthetic request references" })
    .fill("DEMO-2026-005");
  await expect(page.getByTestId("seller-demo-order")).toHaveCount(1);
  await expect(page.getByText("DEMO-2026-005")).toBeVisible();
  await expect(page.getByText("DEMO-2026-001")).toHaveCount(0);
});

test("seller workspace preview opens a redacted synthetic detail panel", async ({ page }) => {
  await page.goto("seller-preview/");
  await page.getByRole("button", { name: "View demo request DEMO-2026-002" }).click();

  const details = page.getByTestId("seller-demo-order-detail");
  await expect(details).toBeVisible();
  await expect(details.getByText("Synthetic personal-care product C")).toBeVisible();
  await expect(details.getByText(/Contact details and delivery address are intentionally absent/)).toBeVisible();
  await expect(details.getByRole("button", { name: /accept|reject|dispatch|deliver/i })).toHaveCount(0);

  await details.getByRole("button", { name: "Close details" }).click();
  await expect(details).toHaveCount(0);
});

test("seller workspace preview has no horizontal overflow on phone, tablet and desktop", async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("seller-preview/");
    await expect(page.getByRole("heading", { name: "Order review workspace" })).toBeVisible();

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

test("seller workspace preview can filter the submitted pre-review state", async ({ page }) => {
  await page.goto("seller-preview/");
  await page.getByRole("button", { name: "Submitted", exact: true }).click();

  await expect(page.getByTestId("seller-demo-order")).toHaveCount(1);
  await expect(page.getByText("DEMO-2026-007")).toBeVisible();
});
