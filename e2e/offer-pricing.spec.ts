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
    if (price < 1 || price >= mrp || (price % 10 !== 1 && price % 10 !== 9)
      || price > Math.floor(mrp * getOfferPriceTierFactor(mrp))) {
      throw new Error(`Invalid offer price ₹${price} for MRP ₹${mrp}`);
    }
  }
});
test("home card, carousel and product detail show struck MRP and bold offer", async ({page})=>{
  await page.goto(APP+"/");
  const homeTile=page.getByTestId("home-product-tile-pricing").first();
  await expect(homeTile).toBeVisible(); await expect(homeTile.locator("del")).toBeVisible(); await expect(homeTile.locator("strong")).toBeVisible();
  await page.goto(APP+"/products/");
  const productsTile=page.getByTestId("home-product-tile-pricing").first();
  await expect(productsTile).toBeVisible(); await expect(productsTile.locator("del")).toBeVisible(); await expect(productsTile.locator("strong")).toBeVisible();
  const carousel=page.getByTestId("carousel-product-pricing").first();
  await expect(carousel).toBeVisible(); await expect(carousel.locator("del")).toBeVisible(); await expect(carousel.locator("strong")).toBeVisible();
  await page.goto(APP+"/product/awpl-apparels-asclepius-women-saree-crape/");
  const detail=page.getByTestId("product-detail-pricing");
  await expect(detail.locator("del")).toBeVisible(); await expect(detail.locator("strong")).toBeVisible();
});
