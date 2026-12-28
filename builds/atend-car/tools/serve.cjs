#!/usr/bin/env node
/*
 * Static server for local development. No dependencies.
 *   node tools/serve.cjs            -> http://localhost:4500
 *   PORT=5000 node tools/serve.cjs
 * The page uses ES modules and an import map, so it must be served over HTTP;
 * opening index.html straight from disk (file://) will not load the 3D.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT) || 4500;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8",
};

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  if (!path.extname(p)) p += ".html"; // cleanUrls, as on Vercel
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || /[\\/](node_modules|lab|tools)[\\/]/.test(file)) { res.writeHead(403).end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { "content-type": "text/plain" }).end("404"); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(data);
  });
}).listen(PORT, "127.0.0.1", () => console.log(`Atend-Car em http://localhost:${PORT}`));
