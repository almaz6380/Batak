// Kopiert die Spieldateien aus dem Repo-Root nach ios/www (landen im iPhone-Paket, offline spielbar).
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), ZIEL = path.join(__dirname, "www");
fs.rmSync(ZIEL, { recursive: true, force: true });
for (const d of ["index.html", "manifest.webmanifest", "datenschutz.html", "icons", "bilder"])
  fs.cpSync(path.join(ROOT, d), path.join(ZIEL, d), { recursive: true });
console.log("www bereit");
