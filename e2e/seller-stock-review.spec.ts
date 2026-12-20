import { expect, test } from "@playwright/test";
import {
  evaluateSellerStockReview,
  SellerStockReviewError,
} from "@/lib/seller-stock-review";
import type { SellerStockReviewInput } from "@/lib/seller-stock-review";

function makeReview(overrides: Partial<SellerStockReviewInput> = {}) {
  return {
    currentStatus: "UNDER_REVIEW" as const,
    items: [
      {
        productId: "demo-product-a",
        requestedQuantity: 2,
        availability: "AVAILABLE" as const,
      },
      {
        productId: "demo-product-b",
        requestedQuantity: 1,
        availability: "AVAILABLE" as const,
      },
    ],
    packLabelAndMrpVerified: true,
    ...overrides,
  };
}

test("stock policy permits acceptance only when every line and pack-label MRP are verified", () => {
  const result = evaluateSellerStockReview({
    ...makeReview(),
    actor: "customer",
    sellerId: "client-controlled-role",
    pricePaise: 1,
    approved: true,
  });

  expect(result).toEqual({
    decision: "ACCEPT",
    nextStatus: "ACCEPTED",
    reason: "ALL_ITEMS_AVAILABLE",
    totalLines: 2,
    checkedLines: 2,
    unavailableLines: 0,
    packLabelAndMrpVerified: true,
  });
  expect(JSON.stringify(result)).not.toContain("sellerId");
  expect(JSON.stringify(result)).not.toContain("pricePaise");
});

test("one unavailable line rejects the complete request without partial acceptance", () => {
  const result = evaluateSellerStockReview(makeReview({
    items: [
      { productId: "demo-product-a", requestedQuantity: 2, availability: "AVAILABLE" },
      { productId: "demo-product-b", requestedQuantity: 1, availability: "UNAVAILABLE" },
    ],
    packLabelAndMrpVerified: false,
  }));

  expect(result.decision).toBe("REJECT");
  expect(result.nextStatus).toBe("REJECTED");
  expect(result.reason).toBe("STOCK_UNAVAILABLE");
  expect(result.unavailableLines).toBe(1);
});

test("unchecked lines block every seller decision", () => {
  const result = evaluateSellerStockReview(makeReview({
    items: [
      { productId: "demo-product-a", requestedQuantity: 2, availability: "AVAILABLE" },
      { productId: "demo-product-b", requestedQuantity: 1, availability: "UNCHECKED" },
    ],
  }));

  expect(result.decision).toBe("BLOCKED");
  expect(result.nextStatus).toBeNull();
  expect(result.reason).toBe("STOCK_CHECK_INCOMPLETE");
  expect(result.checkedLines).toBe(1);
});

test("current pack-label and MRP verification is mandatory before acceptance", () => {
  const result = evaluateSellerStockReview(makeReview({
    packLabelAndMrpVerified: false,
  }));

  expect(result.decision).toBe("BLOCKED");
  expect(result.nextStatus).toBeNull();
  expect(result.reason).toBe("PACK_LABEL_MRP_UNCONFIRMED");
});

test("only orders already in UNDER_REVIEW may be evaluated for a seller decision", () => {
  for (const currentStatus of ["SUBMITTED", "RECEIVED", "ACCEPTED", "REJECTED", "DISPATCHED", "DELIVERED"] as const) {
    const result = evaluateSellerStockReview(makeReview({ currentStatus }));
    expect(result.decision).toBe("BLOCKED");
    expect(result.nextStatus).toBeNull();
    expect(result.reason).toBe("ORDER_NOT_UNDER_REVIEW");
  }
});

test("stock policy rejects malformed request lines and quantities", () => {
  expect(() => evaluateSellerStockReview(null)).toThrow(SellerStockReviewError);
  expect(() => evaluateSellerStockReview(makeReview({ items: [] }))).toThrow(SellerStockReviewError);
  expect(() => evaluateSellerStockReview(makeReview({
    items: [{ productId: "bad id", requestedQuantity: 1, availability: "AVAILABLE" }],
  }))).toThrow(SellerStockReviewError);
  expect(() => evaluateSellerStockReview(makeReview({
    items: [
      { productId: "demo-product-a", requestedQuantity: 1, availability: "AVAILABLE" },
      { productId: "demo-product-a", requestedQuantity: 2, availability: "AVAILABLE" },
    ],
  }))).toThrow(SellerStockReviewError);
  expect(() => evaluateSellerStockReview(makeReview({
    items: [{ productId: "demo-product-a", requestedQuantity: 1.5, availability: "AVAILABLE" }],
  }))).toThrow(SellerStockReviewError);
  expect(() => evaluateSellerStockReview(makeReview({
    items: [{ productId: "demo-product-a", requestedQuantity: 1, availability: "SOME" as never }],
  }))).toThrow(SellerStockReviewError);
});

test("pack-label verification must be an explicit boolean", () => {
  expect(() => evaluateSellerStockReview({
    ...makeReview(),
    packLabelAndMrpVerified: "yes",
  })).toThrow(SellerStockReviewError);
});

test("seller stock review preview is explicitly synthetic and non-operational", async ({ page }) => {
  await page.goto("seller-stock-review-preview/");

  await expect(page.getByRole("heading", { name: "Stock confirmation & order decision" })).toBeVisible();
  await expect(page.getByText("SIMULATED WORKFLOW — NOT A LIVE ORDER OR INVENTORY SYSTEM")).toBeVisible();
  await expect(page.getByText(/no seller authentication, stock feed, customer data, database, payment or delivery connection/i)).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.getByTestId("simulated-stock-decision")).toHaveCount(0);
});

test("preview blocks acceptance until all lines and pack-label MRP are checked", async ({ page }) => {
  await page.goto("seller-stock-review-preview/");

  const decisionButton = page.getByRole("button", { name: "Decision blocked — complete checks" });
  await expect(decisionButton).toBeDisabled();

  await page.getByRole("button", { name: "Mark Synthetic home-care product A available" }).click();
  await expect(decisionButton).toBeDisabled();

  await page.getByRole("button", { name: "Mark Synthetic wellness product B available" }).click();
  await expect(decisionButton).toBeDisabled();

  await page.getByRole("checkbox", { name: /Current sealed pack label and MRP verified/ }).check();
  const acceptButton = page.getByRole("button", { name: "Simulate eligible acceptance" });
  await expect(acceptButton).toBeEnabled();
  await acceptButton.click();

  await expect(page.getByTestId("simulated-stock-decision")).toContainText("ACCEPTED");
  await expect(page.getByTestId("simulated-stock-decision")).toContainText("No real request state, stock quantity or customer record changed.");
});

test("preview rejects the whole request when any requested line is unavailable", async ({ page }) => {
  await page.goto("seller-stock-review-preview/");

  await page.getByRole("button", { name: "Mark Synthetic home-care product A available" }).click();
  await page.getByRole("button", { name: "Mark Synthetic wellness product B unavailable" }).click();

  const rejectButton = page.getByRole("button", { name: "Simulate full-request rejection" });
  await expect(rejectButton).toBeEnabled();
  await rejectButton.click();

  await expect(page.getByTestId("simulated-stock-decision")).toContainText("REJECTED");
  await expect(page.getByText(/partial acceptance is not supported/i)).toBeVisible();
});

test("switching synthetic requests resets the pack-label/MRP confirmation", async ({ page }) => {
  await page.goto("seller-stock-review-preview/");
  await page.getByRole("checkbox", { name: /Current sealed pack label and MRP verified/ }).check();
  await page.getByRole("button", { name: /DEMO-STOCK-002/ }).click();

  await expect(page.getByRole("checkbox", { name: /Current sealed pack label and MRP verified/ })).not.toBeChecked();
  await expect(page.getByRole("button", { name: "Decision blocked — complete checks" })).toBeDisabled();
});

test("seller stock review preview has no horizontal overflow on phone, tablet and desktop", async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("seller-stock-review-preview/");
    await expect(page.getByRole("heading", { name: "Stock confirmation & order decision" })).toBeVisible();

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
