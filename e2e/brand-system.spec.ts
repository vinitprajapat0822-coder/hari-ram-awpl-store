import { expect, test } from "@playwright/test";
test("HARIRAM header emblem and favicon fallbacks are available",async({page,request})=>{
 await page.goto("./");
 await expect(page.getByRole("link",{name:"HARIRAM home"})).toBeVisible();
 await expect(page.getByTestId("hariram-brand-mark")).toHaveCount(2);
 const base=new URL(page.url());
 for(const asset of ["favicon.svg","favicon-16x16.png","favicon-32x32.png","apple-touch-icon.png","icon-192x192.png","icon-512x512.png","site.webmanifest"]){
  const response=await request.get(new URL(asset,base).toString());
  expect(response.status(),asset+" HTTP status").toBe(200);
 }
});
test("product route shows HARIRAM loader for its minimum hold",async({page})=>{
 await page.goto("./");
 const link=page.locator('a[href*="/product/"]').first();await expect(link).toBeVisible();
 const started=Date.now();await link.click();
 const loader=page.getByTestId("pubg-brand-loader");
 await expect(loader).toBeVisible();await expect(page).toHaveURL(/\\/product\\/[^/]+\\/?$/);
 await expect(page.getByRole("heading",{level:1}).first()).toBeVisible();
 await expect(loader).toBeHidden({timeout:3000});
 expect(Date.now()-started).toBeGreaterThanOrEqual(500);
});
test("HARIRAM loader disables morph and spin for reduced motion",async({page})=>{
 await page.emulateMedia({reducedMotion:"reduce"});await page.goto("./");
 await page.locator('a[href*="/product/"]').first().click();
 await expect(page.getByTestId("pubg-brand-loader")).toBeVisible();
 await expect(page.getByTestId("pubg-brand-loader-ring")).toHaveCSS("animation-name","none");
 await expect(page.getByTestId("pubg-brand-loader-halo")).toHaveCSS("animation-name","none");
});
