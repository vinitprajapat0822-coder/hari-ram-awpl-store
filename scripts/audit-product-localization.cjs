const fs = require("node:fs");
const path = require("node:path");

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), "utf8");
const master = read("src/data/awpl-products.ts");
const names = read("src/i18n/productHindiNames.ts");
const descriptions = read("src/i18n/productHindiDescriptions.ts");
const products = read("src/data/products.ts");
const formatter = read("src/lib/utils.ts");
const search = read("src/lib/product-search.ts");
const store = read("src/store/useStore.ts");
const tests = read("e2e/catalogue.spec.ts");

const fail = (message) => {
  console.error("PRODUCT LOCALIZATION AUDIT FAILED: " + message);
  process.exitCode = 1;
};

const ids = [...master.matchAll(/\bid:\s*"(awpl-[^"]+)"/g)].map((match) => match[1]);
const mappedEntries = [...names.matchAll(/^\s*"(awpl-[^"]+)":\s*"([^"]+)",?$/gm)];
const mappedIds = mappedEntries.map((match) => match[1]);
const sourceDescriptions = [...master.matchAll(/\bdescription:\s*"([^"]*)"/g)].map((match) => match[1]);
const unique = (values) => new Set(values).size === values.length;

if (!ids.length) fail("No product IDs were found in the master catalogue.");
if (!unique(ids)) fail("Duplicate product IDs exist in the master catalogue.");
if (!unique(mappedIds)) fail("Duplicate Hindi product-name mapping keys exist.");
const idSet = new Set(ids);
const mapSet = new Set(mappedIds);
const missingNames = ids.filter((id) => !mapSet.has(id));
const extraNames = mappedIds.filter((id) => !idSet.has(id));
if (missingNames.length) fail("Missing Hindi product names: " + missingNames.join(", "));
if (extraNames.length) fail("Hindi mappings without a product: " + extraNames.join(", "));

const latinNames = mappedEntries.filter((entry) => /[A-Za-z]/.test(entry[2])).map((entry) => entry[1] + " = " + entry[2]);
const nonDevanagari = mappedEntries.filter((entry) => !/[\u0900-\u097F]/.test(entry[2]));
if (latinNames.length) fail("Latin-script text remains in Hindi product names: " + latinNames.join(" | "));
if (nonDevanagari.length) fail("Names without Devanagari text: " + nonDevanagari.map((entry) => entry[1]).join(", "));

const nameMap = new Map(mappedEntries.map((entry) => [entry[1], entry[2]]));
if (nameMap.get("awpl-herbal-hairdoc") !== "हेयर डॉक ऑयल") fail("Hair Doc Oil must be exactly 'हेयर डॉक ऑयल'.");
if (nameMap.get("awpl-herbal-hairdoc-oil-200ml") !== "हेयर डॉक ऑयल") fail("The 200 ml Hair Doc Oil variant must retain the exact product name.");
if (nameMap.get("awpl-oral-dentodoc") !== "डेंटोडॉक क्रीम") fail("DentoDoc Cream name is incorrect.");

const brandPrefixes = [...names.matchAll(/prefix:\s*"([^"]+)"/g)].map((match) => match[1]);
const unbrandedSection = names.match(/explicitlyUnbrandedProductIds\s*=\s*new Set\(\[([^\]]*)\]\)/);
const explicitlyUnbranded = unbrandedSection ? [...unbrandedSection[1].matchAll(/"(awpl-[^"]+)"/g)].map((match) => match[1]) : [];
const unclassified = ids.filter((id) => !brandPrefixes.some((prefix) => id.startsWith(prefix)) && !explicitlyUnbranded.includes(id));
if (unclassified.length) fail("Missing brand mapping or explicit unbranded declaration: " + unclassified.join(", "));

if (sourceDescriptions.length !== ids.length || sourceDescriptions.some((value) => !value.trim())) {
  fail("Every catalogue record must have a non-empty English source description; got " + sourceDescriptions.length + "/" + ids.length + ".");
}
const translatedInstructions = [...descriptions.matchAll(/^\s*"([^"]+)":\s*"([^"]+)",?$/gm)].map((match) => match[1]);
const untranslated = sourceDescriptions.filter((value) => /(?:refer to|check the|follow the|fabric composition)/i.test(value) && !translatedInstructions.some((suffix) => value.endsWith(suffix)));
if (untranslated.length) fail("Source-description instructions lack Hindi translation: " + untranslated.join(" | "));

if (!products.includes("getProductHindiName(record.id)") ||
    !products.includes("getProductBrand(record.id)") ||
    !products.includes("translateProductDescriptionToHindi(nameHi, brandHi, record.description")) {
  fail("Runtime is not wired to the product-ID name, brand and source-description translators.");
}
if (!formatter.includes("unitNames") || !formatter.includes("NUMBER") || !formatter.includes("PACK")) {
  fail("Hindi pack-size formatter must support units, unit counts and pack counts.");
}
if (!search.includes("product.brandHi") || !store.includes("item.product.descriptionHi") || !store.includes("version: 5")) {
  fail("Localized brand search or WhatsApp product-description output is missing.");
}
if (!tests.includes("Hindi product localization preserves product brand, source description and pack size") || !tests.includes("saved cart from the previous store version rehydrates current Hindi product brand data")) {
  fail("Hindi-and-English browser regression test is missing.");
}

if (process.exitCode) process.exit(process.exitCode);
console.log("PASS: " + ids.length + " unique product IDs; full Hindi product-name coverage; all records have brand classification; " + sourceDescriptions.length + " source descriptions and all unique instructions localized; Hair Doc Oil/DentoDoc exact-name checks passed.");
