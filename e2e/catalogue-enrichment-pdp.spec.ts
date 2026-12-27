import { expect, test } from "@playwright/test";
import { awplProducts } from "../src/data/awpl-products";
import { getOfferPrice } from "../src/lib/offer-pricing";
import { products } from "../src/data/products";
import { productEnrichmentGenerated } from "../src/data/product-enrichment.generated";

const APP="/hari-ram-awpl-store";
const LAVENDER="awpl-elite-lavender-sunscreen-stick";
const OIL_2L="awpl-jeeveda-rice-bran-oil-2l";

test("all 147 master MRP records and review flags remain intact with valid offer endings",()=>{
 expect(awplProducts).toHaveLength(147);
 expect(new Set(awplProducts.map(item=>item.id)).size).toBe(147);
 for(const record of awplProducts){
  expect(record.mrp, "official MRP for "+record.id).not.toBeNull();
  const mrp=record.mrp as number;
  const offer=getOfferPrice(mrp);
  if(mrp>1){
   expect(offer).toBeGreaterThanOrEqual(1);
   expect(offer).toBeLessThan(mrp);
   expect([1,9]).toContain(offer%10);
  }
  const held = ["wellness","wellroot","agriculture","veterinary"].includes(record.category);
  const excluded = held || record.id === "awpl-baby-protein";
  const storefront = products.find(item => item.id === record.id);
  if (excluded) {
   expect(storefront, "held/excluded SKU " + record.id).toBeUndefined();
  } else {
   expect(storefront, "published SKU " + record.id).toBeTruthy();
   expect(storefront!.mrp, "unchanged official MRP " + record.id).toBe(record.mrp);
   expect(storefront!.offerPrice, "deterministic offer " + record.id).toBe(offer);
   expect(storefront!.status, "order/review guard " + record.id).toBe(record.status);
  }
 }
 const reviews=awplProducts.filter(item=>item.status==="PRICE_REVIEW_REQUIRED").map(item=>item.id).sort();
 expect(reviews).toEqual(["awpl-jeeveda-mutton-masala","awpl-jeeveda-rice-bran-oil-2l"].sort());
});

test("typed enrichment pipeline emits verified local WebP data for all 147 master SKUs",()=>{
 const masterIds=awplProducts.map(item=>item.id).sort();
 const enrichedIds=Object.keys(productEnrichmentGenerated).sort();
 expect(enrichedIds).toHaveLength(147);
 expect(enrichedIds).toEqual(masterIds);
 awplProducts.forEach(record=>{
  const data=productEnrichmentGenerated[record.id];
  expect(data, "enrichment record "+record.id).toBeTruthy();
  expect(Array.isArray(data.images)).toBe(true);
  expect(data.images.length, "local gallery images "+record.id).toBeGreaterThan(0);
  expect(data.images.every(src=>src.startsWith("/products/")&&src.endsWith(".webp"))).toBe(true);
  expect(data.imageSrcSets).toHaveLength(data.images.length);
  expect(data.imageSrcSets.every(srcSet=>srcSet.includes(".webp ")&&/\d+w/.test(srcSet))).toBe(true);
  expect(Array.isArray(data.highlights)).toBe(true);
  expect(Array.isArray(data.specifications)).toBe(true);
  expect(Array.isArray(data.ingredients)).toBe(true);
  expect(Array.isArray(data.directions)).toBe(true);
  expect(["VERIFIED","PARTIAL","UNVERIFIED","NR_UNVERIFIED"]).toContain(data.sourceStatus);
 });
});

test("three NR SKUs retain exact master MRPs and explicit unverified source status",()=>{
 const expected=[
  ["awpl-cosmetic-diamond-bomb-highlighter-champagne",419],
  ["awpl-elite-lavender-sunscreen-stick",769],
  ["awpl-herbal-hairdoc-oil-200ml",431]
 ] as const;
 expected.forEach(([id,mrp])=>{
  const master=awplProducts.find(item=>item.id===id);
  const storefront=products.find(item=>item.id===id);
  expect(master?.mrp).toBe(mrp);
  expect(storefront?.mrp).toBe(mrp);
  expect(storefront?.sourceStatus).toBe("NR_UNVERIFIED");
 });
});

test("held categories remain excluded from storefront catalogue",()=>{
 const held=new Set(["wellness","wellroot","agriculture","veterinary"]);
 for(const record of awplProducts){
  if(held.has(record.category)){
   expect(products.some(item=>item.id===record.id)).toBe(false);
  }
 }
 expect(products.some(item=>held.has(item.category))).toBe(false);
});

test("home product tiles select responsive local WebP variants",async({page})=>{
 await page.goto(APP+"/");
 const image=page.locator(".home-product-tile__image img[srcset]").first();
 await expect(image).toBeAttached();
 await expect(image).toHaveAttribute("srcset",/480w/);
 await expect(image).toHaveAttribute("srcset",/960w/);
 await expect(image).toHaveAttribute("sizes","(max-width: 640px) 42vw, 22vw");
 await expect(image).toHaveAttribute("srcset",/\/hari-ram-awpl-store\/products\//);
});

test("multi-image PDP gallery switches thumbnails and opens/closes zoom lightbox",async({page})=>{
 await page.goto(APP+"/product/"+LAVENDER+"/");
 const gallery=page.getByTestId("pdp-gallery");
 await expect(gallery).toBeVisible();
 await expect(page.getByTestId("pdp-gallery-thumb-0")).toBeVisible();
 await expect(page.getByTestId("pdp-gallery-thumb-1")).toBeVisible();
 await expect(page.getByTestId("pdp-gallery-viewport")).toHaveAttribute("data-active-index","0");
 await page.getByTestId("pdp-gallery-thumb-1").click();
 await expect(page.getByTestId("pdp-gallery-viewport")).toHaveAttribute("data-active-index","1");
 await page.locator(".pdp-gallery__slide").nth(1).click();
 await expect(page.getByTestId("pdp-gallery-lightbox")).toBeVisible();
 await page.getByRole("button",{name:"Close image zoom"}).click();
 await expect(page.getByTestId("pdp-gallery-lightbox")).toHaveCount(0);
});

test("JEEVEDA 1L/2L/5L pack switcher links the three existing SKU records",async({page})=>{
 await page.goto(APP+"/product/"+OIL_2L+"/");
 const switcher=page.getByTestId("pdp-variant-switcher");
 await expect(switcher).toBeVisible();
 await expect(switcher.getByRole("link")).toHaveCount(3);
 await expect(page.getByTestId("pdp-variant-awpl-jeeveda-rice-bran-oil-1l")).toHaveText("1 LTR");
 await expect(page.getByTestId("pdp-variant-awpl-jeeveda-rice-bran-oil-5l")).toHaveText("5 LTR");
 await expect(page.getByTestId("pdp-variant-awpl-jeeveda-rice-bran-oil-1l")).toHaveAttribute("href",/awpl-jeeveda-rice-bran-oil-1l/);
 await expect(page.getByTestId("pdp-variant-awpl-jeeveda-rice-bran-oil-5l")).toHaveAttribute("href",/awpl-jeeveda-rice-bran-oil-5l/);
});

test("PDP information tabs expose highlights, specifications, ingredients and directions panels",async({page})=>{
 await page.goto(APP+"/product/"+LAVENDER+"/");
 const tabs=page.getByTestId("pdp-enrichment-tabs");
 await expect(tabs).toBeVisible();
 for(const tab of ["highlights","specifications","ingredients","directions"]){
  await page.getByTestId("pdp-tab-"+tab).click();
  await expect(page.getByTestId("pdp-tab-"+tab)).toHaveAttribute("aria-selected","true");
  await expect(page.getByTestId("pdp-tab-panel")).toBeVisible();
 }
 await expect(page.getByTestId("pdp-related-products")).toBeVisible();
 await expect(page.getByTestId("pdp-mobile-sticky-cta")).toHaveCount(1);
});

test("public product page retains official MRP and applies only the deterministic offer layer",async({page})=>{
 const cases=[LAVENDER,OIL_2L,"awpl-cosmetic-diamond-bomb-highlighter-champagne","awpl-herbal-hairdoc-oil-200ml"];
 for(const id of cases){
  const source=awplProducts.find(item=>item.id===id);
  expect(source, "master SKU "+id).toBeTruthy();
  await page.goto(APP+"/product/"+id+"/");
  const price=page.getByTestId("product-detail-pricing");
  await expect(price).toBeVisible();
  const masterMrp=source!.mrp;
  if(masterMrp===null)throw new Error("Official MRP is missing for "+id);
  const data=await price.evaluate(node=>({mrp:Number(node.getAttribute("data-official-mrp")),offer:Number(node.getAttribute("data-offer-price"))}));
  expect(data.mrp).toBe(masterMrp);
  expect(data.offer).toBe(getOfferPrice(masterMrp));
  expect(data.offer).toBeLessThan(data.mrp);
  expect([1,9]).toContain(data.offer%10);
  await expect(price.locator("del")).toContainText(data.mrp.toLocaleString("en-IN"));
  await expect(price.locator("strong")).toContainText(data.offer.toLocaleString("en-IN"));
 }
});

test("dedicated product detail page exposes a working share action", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { configurable: true, value: async () => undefined });
  });
  await page.goto(APP + "/product/" + LAVENDER + "/");
  const share = page.getByTestId("pdp-detail-share");
  await expect(share).toBeVisible();
  await share.click();
  await expect(page.getByTestId("pdp-detail-share-status")).toHaveText("Share sheet opened");
});
