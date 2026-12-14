// Packt die App-Dateien in den Online-Server (server/src/app.gen.js), damit der Worker die App selbst ausliefert.
// (Hochladen von Einzeldateien zu Cloudflare geht aus der Arbeitsumgebung nicht – ein Worker-Skript schon.)
// Aufruf im Ordner batak:  node werkzeug/app-in-worker.js
"use strict";
const fs = require("fs"), path = require("path");
const wurzel = path.join(__dirname, "..");
const TYP = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".webmanifest": "application/manifest+json",
  ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".txt": "text/plain; charset=utf-8" };
const dateien = ["index.html", "sw.js", "manifest.webmanifest", "datenschutz.html", "impressum.html", "app-ads.txt", "get.html"];
for (const d of ["icons", "bilder"]) (function lauf(o) {
  for (const f of fs.readdirSync(path.join(wurzel, o))) { const p = o + "/" + f; fs.statSync(path.join(wurzel, p)).isDirectory() ? lauf(p) : dateien.push(p); }
})(d);
const app = {};
for (const d of dateien) {
  const typ = TYP[path.extname(d)]; if (!typ) continue;
  app["/" + d] = { typ, b64: fs.readFileSync(path.join(wurzel, d)).toString("base64") };
}
const al = path.join(wurzel, "pages", "assetlinks.json");
if (fs.existsSync(al)) app["/.well-known/assetlinks.json"] = { typ: "application/json", b64: fs.readFileSync(al).toString("base64") };
app["/"] = app["/index.html"];
fs.writeFileSync(path.join(wurzel, "server", "src", "app.gen.js"), "// Erzeugt von werkzeug/app-in-worker.js – nicht von Hand ändern\nexport const APP = " + JSON.stringify(app) + ";\n");
console.log(Object.keys(app).length, "Dateien,", Math.round(fs.statSync(path.join(wurzel, "server", "src", "app.gen.js")).size / 1024), "KB");
