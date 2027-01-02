import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { awplProducts } from "../src/data/awpl-products.ts";
import { catalogueCategories, catalogueCollectionCoverage } from "../src/data/catalogue.ts";
import { getOfferPrice } from "../supabase/functions/_shared/offer-pricing.ts";

const expectedHeldCategoryCounts = [
  { slug: "wellness", selectorEntries: 48 },
  { slug: "wellroot", selectorEntries: 47 },
  { slug: "agriculture", selectorEntries: 4 },
  { slug: "veterinary", selectorEntries: 2 },
];
const heldCategorySlugs = new Set(expectedHeldCategoryCounts.map((item) => item.slug));
const heldCategories = catalogueCollectionCoverage
  .filter((item) => item.coverage === "HELD_FOR_REVIEW")
  .map((item) => {
    const category = catalogueCategories.find((entry) => entry.slug === item.slug);
    if (!category) throw new Error("Missing official label for held category " + item.slug);
    return {
      slug: item.slug,
      name: category.name,
      selectorEntries: item.selectorEntries,
      capturedRows: item.capturedRows,
      coverage: "HELD_FOR_REVIEW" as const,
      orderable: false as const,
    };
  })
  .sort((a, b) => a.slug.localeCompare(b.slug));
const expectedHeld = [...expectedHeldCategoryCounts].sort((a, b) => a.slug.localeCompare(b.slug));
const actualHeld = heldCategories.map(({ slug, selectorEntries }) => ({ slug, selectorEntries }));
if (JSON.stringify(actualHeld) !== JSON.stringify(expectedHeld) || heldCategories.some((item) => item.capturedRows !== 0 || item.orderable)) {
  throw new Error("The four protected HELD_FOR_REVIEW categories changed.");
}
const nrUnverified = new Set([
  "awpl-cosmetic-diamond-bomb-highlighter-champagne",
  "awpl-elite-lavender-sunscreen-stick",
  "awpl-herbal-hairdoc-oil-200ml",
]);
const expectedReviewFlags = [
  "awpl-jeeveda-mutton-masala",
  "awpl-jeeveda-rice-bran-oil-2l",
].sort();

async function main(): Promise<void> {
const outputIndex = process.argv.indexOf("--output");
const outputPath = outputIndex >= 0 ? process.argv[outputIndex + 1] : undefined;
if (!outputPath) {
  throw new Error("Pass --output <path> to write the bundled offline catalogue.");
}
if (awplProducts.length !== 147 || new Set(awplProducts.map((item) => item.id)).size !== 147) {
  throw new Error("The offline snapshot requires exactly 147 unique master SKUs.");
}

const actualReviewFlags = awplProducts
  .filter((item) => item.status === "PRICE_REVIEW_REQUIRED")
  .map((item) => item.id)
  .sort();
if (JSON.stringify(actualReviewFlags) !== JSON.stringify(expectedReviewFlags)) {
  throw new Error("The protected PRICE_REVIEW_REQUIRED records changed.");
}

const products = awplProducts.map((record) => {
  const mrp = record.mrp;
  if (mrp === null || !Number.isSafeInteger(mrp) || mrp <= 0) {
    throw new Error("Missing or invalid official MRP for offline SKU " + record.id);
  }
  const offerPrice = getOfferPrice(mrp);
  if (offerPrice > mrp || (mrp > 1 && offerPrice % 10 !== 9 && offerPrice % 10 !== 1)) {
    throw new Error("Invalid deterministic offer price for offline SKU " + record.id);
  }
  return {
    id: record.id,
    name: record.name,
    nameHi: record.nameHi ?? "",
    category: record.category,
    packSize: record.packSize ?? "",
    mrp,
    offerPrice,
    status: record.status,
    availability: record.availability,
    priceReviewRequired: record.status === "PRICE_REVIEW_REQUIRED",
    heldCategory: heldCategorySlugs.has(record.category),
    sourceStatus: nrUnverified.has(record.id) ? "NR_UNVERIFIED" : "CATALOGUE_SNAPSHOT",
  };
});

const snapshot = {
  schemaVersion: 1,
  sourceRecordCount: 147,
  heldCategories,
  products,
};
const destination = path.resolve(outputPath);
await mkdir(path.dirname(destination), { recursive: true });
await writeFile(destination, JSON.stringify(snapshot), "utf8");
console.log("Offline catalogue generated: " + products.length + " unique SKUs.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Offline catalogue generation failed.");
  process.exitCode = 1;
});
