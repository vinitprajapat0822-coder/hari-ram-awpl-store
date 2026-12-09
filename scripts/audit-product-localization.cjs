const fs = require("node:fs");
const path = require("node:path");

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), "utf8");
const source = read("src/data/awpl-products.ts");
const namesSource = read("src/i18n/productHindiNames.ts");
const productsSource = read("src/data/products.ts");
const packFormatter = read("src/lib/utils.ts");
const productIds = [...source.matchAll(/\\bid:\\s*"(awpl-[^"]+)"/g)].map((match) => match[1]);
const entries = [...namesSource.matchAll(/^\\s*"(awpl-[^"]+)":\\s*"([^"]+)",?$/gm)];
const mappedIds = entries.map((match) => match[1]);
const hindiValues = entries.map((match) => match[2]);

const fail = (message) => {
  console.error("PRODUCT LOCALIZATION AUDIT FAILED: " + message);
  process.exitCode = 1;
};

if (productIds.length !== 147) {
  fail(`Expected the reviewed 147-record catalogue; found ${productIds.length}. Re-audit new or removed product IDs.`);
}
if (new Set(productIds).size !== productIds.length) {
  fail("Duplicate product IDs exist in the AWPL master data.");
}
if (new Set(mappedIds).size !== mappedIds.length) {
  fail("Duplicate Hindi product-name mapping keys exist.");
}

const sourceIdSet = new Set(productIds);
const mappedIdSet = new Set(mappedIds);
const missing = productIds.filter((id) => !mappedIdSet.has(id));
const extra = mappedIds.filter((id) => !sourceIdSet.has(id));
if (missing.length) fail("Missing Hindi names: " + missing.join(", "));
if (extra.length) fail("Hindi mappings with no product record: " + extra.join(", "));

const latin = entries.filter((entry) => /[A-Za-z]/.test(entry[2])).map((entry) => entry[1] + " = " + entry[2]);
if (latin.length) fail("Latin-script text remains in Hindi product names: " + latin.join(" | "));
const empty = entries.filter((entry) => !entry[2].trim() || !/[\\u0900-\\u097F]/.test(entry[2]));
if (empty.length) fail("Empty or non-Devanagari Hindi product names: " + empty.map((entry) => entry[1]).join(", "));

const lookup = new Map(entries.map((entry) => [entry[1], entry[2]]));
if (lookup.get("awpl-herbal-hairdoc") !== "हेयर डॉक ऑयल") {
  fail("Hair Doc Oil must display exactly as 'हेयर डॉक ऑयल'.");
}
if (lookup.get("awpl-herbal-hairdoc-200ml") !== "हेयर डॉक ऑयल (२०० मिलीलीटर)") {
  fail("The 200 ml Hair Doc Oil variant has an incorrect Hindi name.");
}
if (lookup.get("awpl-oral-dentodoc") !== "डेंटोडॉक क्रीम") {
  fail("DentoDoc Cream has an incorrect Hindi name.");
}

if (!source.includes('nameHi: getProductHindiName(seed.id)')) {
  fail("Imported AWPL seed records are not connected to the reviewed ID-based names.");
}
if (!source.includes('nameHi: getProductHindiName("awpl-herbal-hairdoc")') ||
    !source.includes('nameHi: getProductHindiName("awpl-oral-dentodoc")')) {
  fail("Legacy HairDoc/DentoDoc records are not connected to reviewed Hindi names.");
}
if (/nameHi:\\s*"[A-Z]|descriptionHi:\\s*"/.test(source)) {
  fail("Stale hand-written Hindi fields remain in the AWPL source records.");
}
if (!productsSource.includes("getProductHindiName(record.id)") ||
    !productsSource.includes("translateProductDescriptionToHindi(nameHi")) {
  fail("Runtime product data is not using reviewed Hindi names and generated Hindi descriptions.");
}
if (!productsSource.includes("getProductBrandHindi(record.brand)")) {
  fail("Runtime product brand labels are not using the reviewed Hindi brand dictionary.");
}
for (const unit of ["LTR", "ML", "GM", "NUMBER"]) {
  if (!packFormatter.includes(unit)) fail("Hindi pack-size formatter is missing unit " + unit + ".");
}

if (process.exitCode) process.exit(process.exitCode);
console.log(`PASS: ${productIds.length}/${productIds.length} product IDs have unique, reviewed Hindi names; no Latin-script product-name text; Hair Doc Oil and DentoDoc examples match; localized runtime mappings and pack units are wired.`);
