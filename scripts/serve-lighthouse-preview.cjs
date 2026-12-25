"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const root = path.resolve(process.argv[2] || ".lh-preview");
const port = Number(process.argv[3] || 4173);
const productionEncoding = String(process.argv[4] || "").trim().toLowerCase();

const MIME_TYPES = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".mjs", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".xml", "application/xml; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".txt", "text/plain; charset=utf-8"],
  [".webmanifest", "application/manifest+json; charset=utf-8"],
  [".woff", "font/woff"],
  [".woff2", "font/woff2"],
  [".webp", "image/webp"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".gif", "image/gif"],
  [".ico", "image/x-icon"],
]);

const compressedCache = new Map();
const TEXT_TYPES = /^(text\/|application\/(javascript|json|xml|manifest\+json))/i;

function resolveRequestPath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }

  const relative = decoded.replace(/^\/+/, "");
  const absolute = path.resolve(root, relative);
  if (absolute !== root && !absolute.startsWith(root + path.sep)) return null;

  let filePath = absolute;
  try {
    if (fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, "index.html");
  } catch {
    // The caller returns a normal 404 for a missing path.
  }
  return filePath;
}

function encodedBody(filePath, body, encoding) {
  const cacheKey = filePath + ":" + encoding;
  const cached = compressedCache.get(cacheKey);
  if (cached) return cached;

  const result = encoding === "br"
    ? zlib.brotliCompressSync(body, {
        params: {
          [zlib.constants.BROTLI_PARAM_QUALITY]: 5,
        },
      })
    : zlib.gzipSync(body, { level: 6 });

  compressedCache.set(cacheKey, result);
  return result;
}

const server = http.createServer((request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end();
    return;
  }

  const filePath = resolveRequestPath(new URL(request.url || "/", "http://localhost").pathname);
  if (!filePath) {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }

  let body;
  try {
    body = fs.readFileSync(filePath);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }

  const contentType = MIME_TYPES.get(path.extname(filePath).toLowerCase()) || "application/octet-stream";
  const headers = {
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=0, must-revalidate",
  };

  if (TEXT_TYPES.test(contentType) && productionEncoding) {
    const accepted = String(request.headers["accept-encoding"] || "").toLowerCase();
    const selected = accepted.split(",").map((entry) => entry.trim().split(";")[0]);
    if (selected.includes(productionEncoding)) {
      body = encodedBody(filePath, body, productionEncoding);
      headers["Content-Encoding"] = productionEncoding;
      headers.Vary = "Accept-Encoding";
    }
  }

  headers["Content-Length"] = String(body.length);
  response.writeHead(200, headers);
  response.end(request.method === "HEAD" ? undefined : body);
});

server.listen(port, "127.0.0.1", () => {
  console.log("Lighthouse preview server listening on 127.0.0.1:" + port);
  console.log("Static preview root: " + root);
  console.log("Production static-text compression mode: " + (productionEncoding || "identity"));
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 3000).unref();
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
