// Werbung in den Apps: mit nachgebautem Capacitor + AdMob im Browser.
// Prüft: Einwilligung → (iPhone: Tracking-Frage) → Start → Belohnungs-Video vorladen; App-Start-Werbung nur nach
// mindestens 4 Stunden Pause (nie beim ersten Start, nie nach dem Einwilligungs-Fenster, nie online);
// 3 Trainer-Tipps je Partie gratis, dann Video → Trainer bis Partie-Ende (ohne Video geschenkt); keine Werbung nach
// der Partie; Werbe-Einstellungen; Android-Zurück-Taste; Browser-Version ohne alles.
// Aufruf: im Ordner batak  python3 -m http.server 8766 &   dann  node tests/werbung.test.js
"use strict";
const { chromium, devices } = require("playwright");
const URL = "http://localhost:8766/?sprache=de&start&auto&tempo=8&runden=1&stufe=1";
const STD = 3600000;
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "OK  " : "FAIL"} ${msg}`); if (!ok) failed++; };

const ATRAPPE = () => {
  const log = window.__werbung = [];
  const h = window.__hoerer = {};
  const consent = () => localStorage.getItem("__consent") || "REQUIRED";
  const info = s => ({ status: s, isConsentFormAvailable: true, canRequestAds: s !== "REQUIRED", privacyOptionsRequirementStatus: "REQUIRED" });
  const AdMob = {
    requestConsentInfo: async () => { log.push("consentInfo"); return info(consent() === "REQUIRED" ? "REQUIRED" : "OBTAINED"); },
    showConsentForm: async () => { log.push("consentForm"); return info("OBTAINED"); },
    trackingAuthorizationStatus: async () => { log.push("attStatus"); return { status: localStorage.getItem("__att") || "notDetermined" }; },
    requestTrackingAuthorization: async () => { log.push("att"); },
    initialize: async o => { log.push("init:" + o.initializeForTesting); },
    addListener: async (n, f) => { h[n] = f; },
    prepareRewardVideoAd: async o => { log.push("prepareReward:" + o.adId); if (window.__keinVideo) throw new Error("no fill"); return {}; },
    showRewardVideoAd: async () => { log.push("showReward"); setTimeout(() => { h.onRewardedVideoAdReward({}); h.onRewardedVideoAdDismissed(); }, 20); return {}; },
    loadAppOpen: async o => { log.push("loadAppOpen:" + o.adId); return {}; },
    showAppOpen: async () => { log.push("showAppOpen"); },
    prepareInterstitial: async () => { log.push("interstitial"); }, showInterstitial: async () => { log.push("interstitial"); },
    showPrivacyOptionsForm: async () => { log.push("privacyForm"); },
  };
  const App = { addListener: async (n, f) => { (window.__app ||= {})[n] = f; }, exitApp: async () => { log.push("exit"); } };
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => window.__plattform || "android", registerPlugin: n => ({ AdMob, App })[n] };
  window.WERBUNG = { test: true, android: { appStart: "AND-AS", praemie: "AND-PR" }, ios: { appStart: "IOS-AS", praemie: "IOS-PR" } };
};

(async () => {
  const browser = await chromium.launch();
  const seite = async ({ atrappe = true, plattform, speicher = {} } = {}) => {
    const ctx = await browser.newContext({ ...devices["Pixel 7"] });
    const p = await ctx.newPage(); p.fehler = [];
    p.on("pageerror", e => p.fehler.push(e.message));
    p.on("console", m => { if (m.type() === "error") p.fehler.push(m.text()); });
    await ctx.addInitScript(([pl, sp]) => {
      if (pl) window.__plattform = pl;
      if (!sessionStorage.getItem("__gesetzt")) { for (const k in sp) localStorage.setItem(k, typeof sp[k] === "number" ? String(Date.now() + sp[k]) : sp[k]); sessionStorage.setItem("__gesetzt", "1"); }
    }, [plattform, speicher]);
    if (atrappe) await ctx.addInitScript(ATRAPPE);
    return p;
  };
  const log = p => p.evaluate(() => window.__werbung.slice());
  const fertig = p => p.waitForFunction(() => window.__werbung.some(x => x.startsWith("prepareReward")), null, { timeout: 10000 }).catch(() => {});
  const ruhe = p => p.waitForTimeout(300);

  // 1) Android, allererster Start: Einwilligung, keine App-Start-Werbung
  const p = await seite();
  await p.goto(URL); await fertig(p); await ruhe(p);
  const l1 = await log(p);
  check(l1.join() === "consentInfo,consentForm,init:true,prepareReward:AND-PR", `Erster Start: Einwilligung → Start → Video vorladen, keine App-Start-Werbung (${l1.join(" ")})`);
  check(!(await p.evaluate(() => document.querySelector("#werbeLinks").classList.contains("hidden"))), "Link „Werbe-Einstellungen“ im Menü");

  // Trainer: 3 Tipps gratis, dann Video-Angebot
  await p.waitForFunction(() => BT.W.tipps >= 3, null, { timeout: 60000 });
  // Gesperrt: kein Band von selbst, nur ▶ an der Glühbirne und einmal ein kurzer Hinweis
  const dezent = await p.waitForFunction(() => BT.trainerGesperrt() && BT.W.gemeldet, null, { timeout: 60000, polling: 5 }).then(() => true, () => false);
  check(dezent && await p.evaluate(() => document.querySelector("#trainerKnopf").classList.contains("video") && !document.querySelector("#tipp.zeigen #trainerVideo")),
    "Nach 3 Tipps: kein Video-Band von selbst, nur ▶ an der Glühbirne und ein kurzer Hinweis");
  const knopf = await p.evaluate(() => { document.querySelector("#trainerKnopf").click(); const k = document.querySelector("#tipp.zeigen #trainerVideo");
    if (!k || !document.querySelector("#tipp.zeigen #trainerAusKnopf")) return false;
    window.__warGesperrt = BT.W.tipps === 3 && BT.trainerGesperrt() && BT.einst.trainer; k.click(); return true; });
  check(knopf && await p.evaluate(() => window.__warGesperrt), "Glühbirne antippen: kleines Angebot „Video“ / „Trainer aus“, Trainer bleibt an");
  await p.waitForFunction(() => BT.W.frei, null, { timeout: 5000 }).catch(() => {});
  const l2 = await log(p);
  check(l2.includes("showReward") && await p.evaluate(() => BT.W.frei && !BT.trainerGesperrt()), "Video angesehen → Trainer bis Partie-Ende frei");
  check(l2.filter(x => x.startsWith("prepareReward")).length === 2, "Nächstes Video wird vorgeladen");
  const alt = await p.evaluate(() => BT.app.tipp && BT.app.tipp.key);
  const neuerTipp = await p.waitForFunction(a => BT.app.tipp && BT.app.tipp.key !== a, alt, { timeout: 30000 }).then(() => true, () => false);
  check(neuerTipp && await p.evaluate(() => BT.W.tipps === 3), "Trainer gibt danach wieder Tipps (ohne zu zählen)");
  // Partie-Ende: keine Werbung, neue Partie: wieder 3 gratis
  await p.waitForFunction(() => { const i = BT.info(); return i.vorbei && i.rundePanel; }, null, { timeout: 120000 });
  await p.click("#rundePanel button[data-a=nochmal]");
  await p.waitForFunction(() => BT.spiel && BT.W.partie === BT.spiel && BT.W.tipps >= 1, null, { timeout: 30000 }).catch(() => {});
  check(await p.evaluate(() => !BT.W.frei && BT.W.tipps <= 3), "Neue Partie: wieder 3 Tipps gratis, Trainer nicht mehr frei");
  check(!(await log(p)).some(x => x === "interstitial" || x === "showAppOpen"), "Keine Vollbild-Werbung nach der Partie");
  // Online: Trainer nicht gezählt, keine App-Start-Werbung
  check(await p.evaluate(() => { BT.app.net = {}; const g = BT.trainerGesperrt(); BT.app.net = null; return !g; }), "Online-Spiel: Trainer ohne Grenze");
  // Zurückkommen nach > 4 Std. → App-Start-Werbung, gleich danach nicht nochmal
  await p.evaluate(() => window.__app.appStateChange({ isActive: false }));
  await p.evaluate(h => localStorage.setItem("batakAktiv", String(Date.now() - 5 * h)), STD);
  await p.evaluate(() => window.__app.appStateChange({ isActive: true }));
  await ruhe(p);
  check((await log(p)).filter(x => x === "showAppOpen").length === 1, "Zurück nach 5 Std.: eine App-Start-Werbung");
  await p.evaluate(h => localStorage.setItem("batakAktiv", String(Date.now() - 5 * h)), STD);
  await p.evaluate(() => window.__app.appStateChange({ isActive: true }));
  await ruhe(p);
  check((await log(p)).filter(x => x === "showAppOpen").length === 1, "Höchstens eine App-Start-Werbung je 4 Std.");
  await p.evaluate(h => { localStorage.setItem("batakAktiv", String(Date.now() - 5 * h)); localStorage.setItem("batakAppStart", "0"); BT.app.net = {}; }, STD);
  await p.evaluate(() => window.__app.appStateChange({ isActive: true }));
  await ruhe(p); await p.evaluate(() => { BT.app.net = null; });
  check((await log(p)).filter(x => x === "showAppOpen").length === 1, "Während eines Online-Spiels keine App-Start-Werbung");
  await p.evaluate(h => localStorage.setItem("batakAktiv", String(Date.now() - 1 * h)), STD);
  await p.evaluate(() => window.__app.appStateChange({ isActive: true }));
  await ruhe(p);
  check((await log(p)).filter(x => x === "showAppOpen").length === 1, "Zurück nach 1 Std.: keine App-Start-Werbung");
  // Werbe-Einstellungen, Zurück-Taste
  await p.evaluate(() => BT.zumMenu()); await p.click("#werbeEinst");
  check((await log(p)).includes("privacyForm"), "Werbe-Einstellungen öffnen Googles Formular");
  await p.evaluate(() => BT.starteLokal());
  await p.waitForFunction(() => BT.app.v, null, { timeout: 10000 });
  await p.evaluate(() => window.__app.backButton());
  check(await p.isVisible("#menuPanel"), "Zurück im Spiel öffnet das Menü");
  await p.evaluate(() => window.__app.backButton());
  check(!(await p.isVisible("#menuPanel")) && !!(await p.evaluate(() => BT.app.v)), "Nochmal Zurück: weiter im Spiel");
  await p.evaluate(() => { BT.zumMenu(); window.__app.backButton(); });
  check((await log(p)).includes("exit"), "Zurück im Menü beendet die App");
  check(!p.fehler.length, `Android: keine Fehler ${p.fehler.join(" | ")}`);

  // 2) Kaltstart nach 5 Std., Einwilligung schon erteilt → App-Start-Werbung
  const k = await seite({ speicher: { __consent: "OBTAINED", batakAktiv: -5 * STD } });
  await k.goto(URL.replace("&start", "")); await fertig(k); await ruhe(k);
  const lk = await log(k);
  check(lk.includes("loadAppOpen:AND-AS") && lk.includes("showAppOpen"), `Kaltstart nach 5 Std.: App-Start-Werbung (${lk.join(" ")})`);
  const k2 = await seite({ speicher: { __consent: "OBTAINED", batakAktiv: -1 * STD } });
  await k2.goto(URL.replace("&start", "")); await fertig(k2); await ruhe(k2);
  check(!(await log(k2)).includes("showAppOpen"), "Kaltstart nach 1 Std.: keine App-Start-Werbung");
  const k3 = await seite({ speicher: { batakAktiv: -5 * STD } });
  await k3.goto(URL.replace("&start", "")); await fertig(k3); await ruhe(k3);
  check(!(await log(k3)).includes("showAppOpen"), "Nach dem Einwilligungs-Fenster keine App-Start-Werbung");

  // 3) Kein Video verfügbar → Trainer geschenkt
  const g = await seite({ speicher: { __consent: "OBTAINED" } });
  await g.addInitScript(() => { window.__keinVideo = true; });
  await g.goto(URL); await fertig(g);
  await g.waitForFunction(() => { if (!BT.trainerGesperrt()) return false; document.querySelector("#trainerKnopf").click();
    const k = document.querySelector("#tipp.zeigen #trainerVideo"); if (k) k.click(); return !!k; }, null, { timeout: 60000, polling: 5 }).catch(() => {});
  check(await g.evaluate(() => BT.W.frei) && !(await log(g)).includes("showReward"), "Kein Video verfügbar: Trainer geschenkt, nichts angezeigt");

  // 4) iPhone: Einwilligung → Tracking-Frage → Start; danach keine App-Start-Werbung
  const i = await seite({ plattform: "ios", speicher: { batakAktiv: -5 * STD } });
  await i.goto(URL.replace("&start", "")); await fertig(i); await ruhe(i);
  const li = await log(i);
  check(li.join() === "consentInfo,consentForm,attStatus,att,init:true,prepareReward:IOS-PR", `iPhone: Einwilligung → Tracking-Frage → Start, keine App-Start-Werbung (${li.join(" ")})`);
  check(!(await i.evaluate(() => typeof (window.__app || {}).backButton === "function")), "iPhone: keine Zurück-Taste angemeldet");

  // 5) Browser: nichts
  const b = await seite({ atrappe: false });
  await b.goto(URL);
  await b.waitForFunction(() => BT.app.v && BT.app.v.phase === "spiel", null, { timeout: 30000 });
  await b.waitForTimeout(1500);
  check(await b.evaluate(() => !BT.W.an && !BT.trainerGesperrt() && document.querySelector("#werbeLinks").classList.contains("hidden")), "Browser-Version: keine Werbung, Trainer ohne Grenze, kein Link");
  const alle = [k, k2, k3, g, i, b].flatMap(x => x.fehler);
  check(!alle.length, `Übrige Seiten: keine Fehler ${alle.join(" | ")}`);

  await browser.close();
  console.log(failed ? `\n${failed} Fehler` : "\nAlle Prüfungen bestanden");
  process.exit(failed ? 1 : 0);
})();
