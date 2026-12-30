const fs = require("node:fs");
const path = require("node:path");

const target = process.argv[2] || path.join(process.cwd(), "out");
const stats = fs.existsSync(target) ? fs.statSync(target) : null;
const indexPath = stats?.isDirectory() ? path.join(target, "index.html") : target;

if (!fs.existsSync(indexPath) || !fs.statSync(indexPath).isFile()) {
  throw new Error("GitHub Pages export is missing the root index.html; refusing to upload a README.md fallback.");
}

const html = fs.readFileSync(indexPath, "utf8");
const normalized = html.trimStart().toLowerCase();
if (!normalized.startsWith("<!doctype html") && !normalized.startsWith("<html")) {
  throw new Error("GitHub Pages root index.html is not a Next.js HTML document; a README/Markdown fallback may be deployed.");
}
if (!html.includes("home-hero-carousel")) {
  throw new Error("GitHub Pages root index.html is missing the home-hero-carousel storefront marker.");
}
if (!html.includes("/hari-ram-awpl-store/_next/static/")) {
  throw new Error("GitHub Pages root index.html is missing the expected Next.js basePath asset references.");
}
if (/^\s*#{1,6}\s/m.test(html)) {
  throw new Error("GitHub Pages root index.html contains a Markdown heading; refusing a README.md fallback.");
}

console.log("Pages export verified: root index.html is Next.js HTML with home-hero-carousel and basePath assets.");
