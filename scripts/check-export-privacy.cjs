const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(process.argv[2] ?? "out");
const nextRoot = path.join(root, "_next");
const destination = String(process.env.SELLER_DESTINATION ?? "").replace(/[^0-9]/g, "");

if (destination && !/^[1-9][0-9]{9,14}$/.test(destination)) {
  throw new Error("Optional SELLER_DESTINATION scan input is invalid.");
}
if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
  throw new Error("Static export directory does not exist.");
}
if (!fs.existsSync(nextRoot) || !fs.statSync(nextRoot).isDirectory()) {
  throw new Error("Compiled Next.js assets are missing from the static export.");
}

function walk(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(fullPath);
    return entry.isFile() ? [fullPath] : [];
  });
}

const files = walk(root);
const nextFiles = files.filter((file) => file.startsWith(nextRoot + path.sep));
if (nextFiles.length === 0) {
  throw new Error("No compiled files were found under out/_next.");
}

// Match protected values and identifiers, not arbitrary phone-shaped data.
// Public catalogue content can legitimately contain unrelated numeric sequences;
// only the configured seller destination is sensitive to this storefront.
const protectedName = ["Kamla", "Wellness", "Center", "Sikar"].join(" ");
const privateMarkers = [
  ...(destination ? [destination] : []),
  protectedName,
  ["NEXT", "PUBLIC", "SELLER", "WHATSAPP", "NUMBER"].join("_"),
  ["source", "Store"].join(""),
  ["sourcing", "Store"].join(""),
  ["internal", "Store"].join(""),
];

const normalizedMarkers = privateMarkers.map((value) =>
  value.toLowerCase().replace(/[^a-z0-9]/g, ""),
);
let failures = 0;

for (const file of files) {
  const contents = fs.readFileSync(file).toString("utf8");
  const normalizedContents = contents.toLowerCase().replace(/[^a-z0-9]/g, "");
  const matchIndex = privateMarkers.findIndex((marker, index) =>
    contents.toLowerCase().includes(marker.toLowerCase())
      || normalizedContents.includes(normalizedMarkers[index]),
  );
  if (matchIndex !== -1) {
    console.error("Privacy scan failed: protected seller/source content found in " + path.relative(root, file) + ".");
    failures += 1;
  }
}

if (failures > 0) {
  process.exit(1);
}

console.log(
  "Privacy scan passed: " + files.length + " exported files; "
  + nextFiles.length + " compiled Next.js assets scanned; no protected seller destination, "
  + "seller environment identifier, or internal sourcing-store marker found.",
);
