// Werbung in den Apps: mit nachgebautem Capacitor + AdMob im Browser.
// Prüft Einwilligung → Start → Vorladen, keine Werbung nach der ersten Partie, Werbung danach, 3-Minuten-Abstand,
// Werbe-Einstellungen, Android-Zurück-Taste, und dass die Browser-Version nichts davon tut.
// Aufruf: im Ordner batak  python3 -m http.server 8766 &   dann  node tests/werbung.test.js
"use strict";
const { chromium, devices } = require("playwright");
const URL = "http://localhost:8766/?sprache=de&start&auto&tempo=8&runden=1&stufe=1";
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "OK  " : "FAIL"} ${msg}`); if (!ok) failed++; };

const ATRAPPE = () => {
  const log = window.__werbung = [];
  const info = s => ({ status: s, isConsentFormAvailable: true, canRequestAds: s !== "REQUIRED", privacyOptionsRequirementStatus: "REQUIRED" });
  const AdMob = {
    requestConsentInfo: async () => { log.push("consentInfo"); return info("REQUIRED"); },
    showConsentForm: async () => { log.push("consentForm"); return info("OBTAINED"); },
    trackingAuthorizationStatus: async () => { log.push("attStatus"); return { status: "notDetermined" }; },
    requestTrackingAuthorization: async () => { log.push("att"); },
    initialize: async o => { log.push("init:" + o.initializeForTesting); },
    addListener: async (n, f) => { log.push("listen:" + n); (window.__hoerer ||= {})[n] = f; },
    prepareInterstitial: async o => { log.push("prepare:" + o.adId); return {}; },
    showInterstitial: async () => { log.push("show"); },
    showPrivacyOptionsForm: async () => { log.push("privacyForm"); },
  };
  const App = { addListener: async (n, f) => { window.__zurueck = f; }, exitApp: async () => { log.push("exit"); } };
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => window.__plattform || "android", registerPlugin: n => ({ AdMob, App })[n] };
  window.WERBUNG = { test: true, android: { interstitial: "AND-1" }, ios: { interstitial: "IOS-1" } };
};

(async () => {
  const browser = await chromium.launch();
  const seite = async (atrappe, plattform) => {
    const ctx = await browser.newContext({ ...devices["Pixel 7"] });
    const p = await ctx.newPage(); p.fehler = [];
    p.on("pageerror", e => p.fehler.push(e.message));
    p.on("console", m => { if (m.type() === "error") p.fehler.push(m.text()); });
    if (plattform) await ctx.addInitScript(pl => { window.__plattform = pl; }, plattform);
    if (atrappe) await ctx.addInitScript(ATRAPPE);
    return p;
  };
  const log = p => p.evaluate(() => window.__werbung.slice());
  const partieEnde = p => p.waitForFunction(() => { const i = BT.info(); return i.vorbei && i.rundePanel; }, null, { timeout: 90000 });

  // Android
  const p = await seite(true);
  await p.goto(URL);
  await p.waitForFunction(() => window.__werbung.some(x => x.startsWith("prepare")), null, { timeout: 10000 }).catch(() => {});
  const l1 = await log(p);
  check(l1.join() === "consentInfo,consentForm,init:true,listen:interstitialAdDismissed,listen:interstitialAdFailedToShow,prepare:AND-1",
    `Start: Einwilligung → Start → Vorladen (${l1.join(" ")})`);
  check(!l1.includes("att"), "Android fragt nicht nach Tracking (nur iPhone)");
  check(!(await p.evaluate(() => document.querySelector("#werbeLinks").classList.contains("hidden"))), "Link „Werbe-Einstellungen“ im Menü");
  await partieEnde(p);
  await p.click("#rundePanel button[data-a=nochmal]");
  check(!(await log(p)).includes("show"), "Nach der ersten Partie keine Werbung");
  await partieEnde(p);
  await p.click("#rundePanel button[data-a=menu]");
  check(!(await log(p)).includes("show"), "Noch keine 3 Minuten seit Start ⇒ keine Werbung");
  await p.evaluate(() => { BT.W.zuletzt = 0; BT.starteLokal(); });
  await partieEnde(p);
  await p.click("#rundePanel button[data-a=menu]");
  check((await log(p)).filter(x => x === "show").length === 1, "Nach der Partie (Menü) kommt eine Werbung");
  await p.evaluate(() => window.__hoerer.interstitialAdDismissed());
  check((await log(p)).filter(x => x.startsWith("prepare")).length === 2, "Nach dem Schließen wird die nächste Werbung vorgeladen");
  await p.waitForTimeout(100);
  await p.evaluate(() => BT.starteLokal());
  await partieEnde(p);
  await p.click("#rundePanel button[data-a=nochmal]");
  check((await log(p)).filter(x => x === "show").length === 1, "Höchstens eine Werbung je 3 Minuten");
  // Mitten im Spiel nie: Werbung nur über die Knöpfe am Partie-Ende
  check(await p.evaluate(() => BT.info().phase !== undefined && !BT.info().vorbei), "Neue Partie läuft ohne Werbung");
  await p.click("#werbeEinst").catch(() => {});
  await p.evaluate(() => BT.zumMenu()); await p.click("#werbeEinst");
  check((await log(p)).includes("privacyForm"), "Werbe-Einstellungen öffnen Googles Formular");
  // Zurück-Taste
  await p.evaluate(() => BT.starteLokal());
  await p.waitForFunction(() => BT.app.v, null, { timeout: 10000 });
  await p.evaluate(() => window.__zurueck());
  check(await p.isVisible("#menuPanel"), "Zurück im Spiel öffnet das Menü");
  await p.evaluate(() => window.__zurueck());
  check(!(await p.isVisible("#menuPanel")) && !!(await p.evaluate(() => BT.app.v)), "Nochmal Zurück: weiter im Spiel");
  await p.evaluate(() => { BT.zumMenu(); window.__zurueck(); });
  check((await log(p)).includes("exit"), "Zurück im Menü beendet die App");
  check(!p.fehler.length, `Android: keine Fehler ${p.fehler.join(" | ")}`);

  // iPhone: Tracking-Frage
  const i = await seite(true, "ios");
  await i.goto(URL.replace("&start", ""));
  await i.waitForFunction(() => window.__werbung.some(x => x.startsWith("prepare")), null, { timeout: 10000 }).catch(() => {});
  const li = await log(i);
  check(li.indexOf("att") > li.indexOf("consentForm") && li.indexOf("att") < li.findIndex(x => x.startsWith("init")) && li.includes("prepare:IOS-1"),
    `iPhone: Einwilligung → Tracking-Frage → Start (${li.join(" ")})`);
  check(!(await i.evaluate(() => typeof window.__zurueck === "function")), "iPhone: keine Zurück-Taste angemeldet");

  // Browser: nichts
  const b = await seite(false);
  await b.goto(URL);
  await partieEnde(b);
  await b.click("#rundePanel button[data-a=menu]");
  check(await b.evaluate(() => !BT.W.an && document.querySelector("#werbeLinks").classList.contains("hidden")), "Browser-Version: keine Werbung, kein Link");
  check(!b.fehler.length && !i.fehler.length, `Browser/iPhone: keine Fehler ${[...b.fehler, ...i.fehler].join(" | ")}`);

  await browser.close();
  console.log(failed ? `\n${failed} Fehler` : "\nAlle Prüfungen bestanden");
  process.exit(failed ? 1 : 0);
})();
