import { expect, test } from "@playwright/test";
import { getOfferPrice, getOfferPriceTierFactor } from "../src/lib/offer-pricing";
const APP = "/hari-ram-awpl-store";
test("offer price follows requested examples and tier constraints", () => {
  expect(getOfferPrice(60)).toBe(59);
  expect(getOfferPrice(125)).toBe(121);
  expect(getOfferPrice(229)).toBe(221);
  expect(getOfferPrice(1)).toBe(1);
  expect(getOfferPriceTierFactor(99)).toBe(1);
  expect(getOfferPriceTierFactor(100)).toBe(0.98);
  expect(getOfferPriceTierFactor(199)).toBe(0.98);
  expect(getOfferPriceTierFactor(200)).toBe(0.97);
  for(let mrp=2;mrp<=20000;mrp++){
    const price=getOfferPrice(mrp);
    expect(price, `MRP ₹${mrp}`).toBeGreaterThanOrEqual(1);
    expect(price, `MRP ₹${mrp}`).toBeLessThan(mrp);
    expect([1,9]).toContain(price%10);
    expect(price).toBeLessThanOrEqual(Math.floor(mrp*getOfferPriceTierFactor(mrp)));
  }
});
test("home card, carousel and product detail show struck MRP and bold offer", async ({page})=>{
  await page.goto(APP+"/");
  const card=page.getByTestId("product-card-pricing").first();
  await expect(card).toBeVisible(); await expect(card.locator("del")).toBeVisible(); await expect(card.locator("strong")).toBeVisible();
  const carousel=page.getByTestId("carousel-product-pricing");
  await expect(carousel).toBeVisible(); await expect(carousel.locator("del")).toBeVisible(); await expect(carousel.locator("strong")).toBeVisible();
  await page.goto(APP+"/product/awpl-apparels-asclepius-women-saree-crape/");
  const detail=page.getByTestId("product-detail-pricing");
  await expect(detail.locator("del")).toBeVisible(); await expect(detail.locator("strong")).toBeVisible();
});
