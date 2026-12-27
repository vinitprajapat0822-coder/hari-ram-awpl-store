const fs = require("node:fs");

const file = process.argv[2];
if (!file || !fs.existsSync(file)) throw new Error("Pass an existing offline catalogue JSON path.");
const snapshot = JSON.parse(fs.readFileSync(file, "utf8"));
const products = snapshot.products;
const expectedReview = [
  "awpl-jeeveda-mutton-masala",
  "awpl-jeeveda-rice-bran-oil-2l",
].sort();
const expectedNr = [
  "awpl-cosmetic-diamond-bomb-highlighter-champagne",
  "awpl-elite-lavender-sunscreen-stick",
  "awpl-herbal-hairdoc-oil-200ml",
].sort();

if (snapshot.schemaVersion !== 1 || snapshot.sourceRecordCount !== 147 || !Array.isArray(products) || products.length !== 147) {
  throw new Error("Offline catalogue must contain exactly 147 version-1 records.");
}
const ids = products.map((item) => item.id);
if (new Set(ids).size !== 147) throw new Error("Offline catalogue contains duplicate SKU IDs.");

for (const item of products) {
  if (!Number.isSafeInteger(item.mrp) || item.mrp <= 0) throw new Error("Invalid official MRP: " + item.id);
  if (!Number.isSafeInteger(item.offerPrice) || item.offerPrice > item.mrp) throw new Error("Invalid offer price: " + item.id);
  if (item.mrp > 1 && item.offerPrice % 10 !== 9 && item.offerPrice % 10 !== 1) {
    throw new Error("Offer price ending invariant failed: " + item.id);
  }
  if (["wellness", "wellroot", "agriculture", "veterinary"].includes(item.category) && !item.heldCategory) {
    throw new Error("Held category was not marked as held: " + item.id);
  }
}

const review = products.filter((item) => item.priceReviewRequired).map((item) => item.id).sort();
if (JSON.stringify(review) !== JSON.stringify(expectedReview)) throw new Error("Protected review flags changed.");
const nr = products.filter((item) => item.sourceStatus === "NR_UNVERIFIED").map((item) => item.id).sort();
if (JSON.stringify(nr) !== JSON.stringify(expectedNr)) throw new Error("The three NR records are not explicit.");

const serialized = JSON.stringify(snapshot);
for (const privateToken of ["NEXT_PUBLIC_SELLER_WHATSAPP_NUMBER", "sourceStore", "sourcingStore", "internalStore"]) {
  if (serialized.includes(privateToken)) throw new Error("Private configuration metadata found in offline catalogue.");
}
console.log("Offline catalogue verified: 147 SKUs; MRP, offers, review flags, held categories and NR states preserved.");
