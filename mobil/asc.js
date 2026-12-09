// App Store Connect: Bundle-ID anlegen (falls nötig) und prüfen, ob die App schon angelegt ist.
// Aufruf (in GitHub Actions): node ios/asc.js <schlüsseldatei.p8> <key-id> <issuer-id>
// Schreibt app=ja|nein nach $GITHUB_OUTPUT.
"use strict";
const fs = require("fs"), crypto = require("crypto");
const [datei, kid, iss] = process.argv.slice(2);
const BUNDLE = "com.kahvehanebatak.app", NAME = "Batak – Das Spiel";
const b64 = x => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");
function token() {
  const jetzt = Math.floor(Date.now() / 1000);
  const kopf = b64({ alg: "ES256", kid, typ: "JWT" }), inhalt = b64({ iss, iat: jetzt, exp: jetzt + 1100, aud: "appstoreconnect-v1" });
  const sig = crypto.sign("sha256", Buffer.from(`${kopf}.${inhalt}`), { key: fs.readFileSync(datei, "utf8"), dsaEncoding: "ieee-p1363" });
  return `${kopf}.${inhalt}.${sig.toString("base64url")}`;
}
async function api(pfad, opt = {}) {
  const r = await fetch("https://api.appstoreconnect.apple.com" + pfad, { ...opt, headers: { Authorization: "Bearer " + token(), "Content-Type": "application/json" } });
  const text = await r.text();
  if (!r.ok) throw new Error(`${opt.method || "GET"} ${pfad}: ${r.status} ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : {};
}
(async () => {
  const ids = await api(`/v1/bundleIds?filter[identifier]=${BUNDLE}`);
  if (!ids.data.some(d => d.attributes.identifier === BUNDLE)) {
    await api("/v1/bundleIds", { method: "POST", body: JSON.stringify({ data: { type: "bundleIds", attributes: { identifier: BUNDLE, name: NAME, platform: "IOS" } } }) });
    console.log("Bundle-ID angelegt:", BUNDLE);
  } else console.log("Bundle-ID vorhanden:", BUNDLE);
  const apps = await api(`/v1/apps?filter[bundleId]=${BUNDLE}`);
  const da = apps.data.length > 0;
  console.log(da ? `App in App Store Connect gefunden: ${apps.data[0].attributes.name}` : "APP FEHLT: In App Store Connect die App anlegen (Bundle-ID " + BUNDLE + ").");
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `app=${da ? "ja" : "nein"}\n`);
})().catch(e => { console.log("FEHLER App Store Connect:", e.message); process.exit(1); });
