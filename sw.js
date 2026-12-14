// Kahvehane Batak Service-Worker: macht das Spiel installierbar und (gegen den Computer) offline spielbar.
// Online-Spiel läuft über den eigenen Server (server/), nicht über diesen Speicher.
const VERSION = "kahvebatak-v11";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./datenschutz.html", "./impressum.html", "./icons/icon-180.png", "./icons/icon-192.png", "./icons/icon-512.png",
  "./icons/icon-maskable-512.png", "./bilder/start.webp",
  ...["J", "Q", "K"].flatMap(b => ["S", "H", "D", "C"].map(f => `./bilder/karten/${b}${f}.svg`)),
  ...["husnu", "nermin", "riza", "emre", "selin", "kemal", "ich"].map(n => `./bilder/figuren/${n}.webp`),
  ...["cay", "seker", "tesbih", "holz", "filz", "messing"].map(n => `./bilder/tisch/${n}.webp`),
  ...["menu", "tafel", "trainer", "regeln", "tag", "freunde", "spielen", "rueckblick", "teilen", "sprache", "zurueck", "weiter", "emblem"].map(n => `./bilder/ui/${n}.webp`),
  ...["wellapps", "mahjong", "fixthemix", "anigosha", "swaply", "weltgeschichte", "watten", "fullrep", "schach", "wormattack", "loonpop", "calcumeter", "tagebuch"]
    .map(n => `./bilder/wellapps/${n}.webp`)];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await cache.addAll(SHELL);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  // Seite selbst: erst Netz (damit Updates ankommen), sonst gespeicherte Version
  if (req.mode === "navigate") {
    event.respondWith((async () => {
      try { const res = await fetch(req); (await caches.open(VERSION)).put("./index.html", res.clone()); return res; }
      catch { return (await caches.match("./index.html")) || Response.error(); }
    })());
    return;
  }
  if (url.origin === self.location.origin && !url.pathname.includes("/api/")) {
    event.respondWith((async () => {
      const hit = await caches.match(req, { ignoreSearch: url.origin === self.location.origin });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) (await caches.open(VERSION)).put(req, res.clone());
      return res;
    })());
  }
});
