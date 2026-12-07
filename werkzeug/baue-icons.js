// Zeichnet das App-Symbol (eigene Grafik) und speichert es als PNG in icons/.
// Aufruf: node werkzeug/baue-icons.js
"use strict";
const { chromium } = require("playwright");
const path = require("path");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs><radialGradient id="h" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="#7a4726"/><stop offset=".6" stop-color="#3a200f"/><stop offset="1" stop-color="#1c0e06"/></radialGradient>
  <radialGradient id="f" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#2a8a5a"/><stop offset="1" stop-color="#0f4a2e"/></radialGradient></defs>
  <rect width="512" height="512" fill="url(#h)"/>
  <ellipse cx="256" cy="300" rx="215" ry="160" fill="url(#f)" stroke="#5b331b" stroke-width="18"/>
  <g transform="translate(256 318)">
    <g transform="rotate(-24) translate(-62 -190)"><rect width="124" height="176" rx="14" fill="#fffdf7" stroke="#cdbb97" stroke-width="3"/><text x="16" y="52" font-family="Arial" font-weight="900" font-size="46" fill="#1d1d24">A</text><text x="62" y="140" text-anchor="middle" font-family="Arial" font-size="84" fill="#1d1d24">♠</text></g>
    <g transform="rotate(0) translate(-62 -200)"><rect width="124" height="176" rx="14" fill="#fffdf7" stroke="#cdbb97" stroke-width="3"/><text x="16" y="52" font-family="Arial" font-weight="900" font-size="46" fill="#c8263a">K</text><text x="62" y="140" text-anchor="middle" font-family="Arial" font-size="84" fill="#c8263a">♥</text></g>
    <g transform="rotate(24) translate(-62 -190)"><rect width="124" height="176" rx="14" fill="#fffdf7" stroke="#cdbb97" stroke-width="3"/><text x="16" y="52" font-family="Arial" font-weight="900" font-size="46" fill="#1d1d24">Q</text><text x="62" y="140" text-anchor="middle" font-family="Arial" font-size="84" fill="#1d1d24">♣</text></g>
  </g>
  <g transform="translate(372 318) scale(2.6)"><path d="M5 2 h16 l-2 6 q-3 4 0 8 l2 14 q0 4 -4 4 h-8 q-4 0 -4 -4 l2 -14 q3 -4 0 -8z" fill="rgba(255,255,255,.55)"/><path d="M7 16 h12 l1.6 12 q0 3 -3 3 h-9 q-3 0 -3 -3z" fill="#b3341c"/><ellipse cx="13" cy="35" rx="11" ry="1.6" fill="#e8b04a"/></g>
  <text x="256" y="430" text-anchor="middle" font-family="Arial" font-weight="900" font-size="64" fill="#e8b04a" stroke="#1c0e06" stroke-width="4" paint-order="stroke">BATAK</text>
</svg>`;
(async () => {
  const b = await chromium.launch();
  for (const n of [180, 192, 512]) {
    const p = await b.newPage({ viewport: { width: n, height: n } });
    await p.setContent(`<body style="margin:0">${svg.replace("<svg ", `<svg width="${n}" height="${n}" `)}</body>`);
    await p.screenshot({ path: path.join(__dirname, "..", "icons", `icon-${n}.png`) });
  }
  await b.close();
})();
