// Spielt im simulierten iPhone: Menü, Bieten, Koz, Karten antippen, Trainer, Rückblick, alle Spielarten, Tages-Blatt.
// Aufruf: im Ordner batak  python3 -m http.server 8766 &   dann  node tests/ui.test.js
"use strict";
const { chromium, devices } = require("playwright");
const path = require("path");
const URL = "http://localhost:8766/";
const BILDER = path.join(__dirname, "screenshots");
require("fs").mkdirSync(BILDER, { recursive: true });

let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "OK  " : "FAIL"} ${msg}`); if (!ok) failed++; };

(async () => {
  const browser = await chromium.launch();
  const neueSeite = async () => {
    const ctx = await browser.newContext({ ...devices["iPhone 13"] });
    const page = await ctx.newPage();
    page.fehler = [];
    page.on("pageerror", e => page.fehler.push(e.message));
    page.on("console", m => { if (m.type() === "error") page.fehler.push(m.text()); });
    return page;
  };
  const info = p => p.evaluate(() => BT.info());

  // 1) Menü
  let p = await neueSeite();
  await p.goto(URL + "?sprache=de");
  check(await p.isVisible("#menuPanel"), "Menü erscheint");
  check((await p.$$("#gegnerWahl .gegner")).length === 3, "Drei Gegner mit Gesicht am Tisch");
  await p.screenshot({ path: `${BILDER}/1-menue.png` });
  // Kartenbild: alle 52 Karten mit richtiger Ecke, Bildkarten mit Figur, alle Figuren ladbar
  const blatt = await p.evaluate(async () => {
    const W = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"], falsch = [], bilder = [];
    for (let c = 0; c < 52; c++) {
      const d = document.createElement("div"); d.innerHTML = karteHTML(c); const k = d.firstChild;
      if (+k.dataset.c !== c || k.querySelector("text.r").textContent !== W[c % 13] || k.querySelector("use").getAttribute("href") !== "#f" + Math.floor(c / 13)) falsch.push(c);
      const img = k.querySelector("image"); if (img) bilder.push(img.getAttribute("href"));
    }
    const ok = await Promise.all(bilder.map(u => fetch(u).then(r => r.ok && r.headers.get("content-type").includes("svg")).catch(() => false)));
    return { falsch, bilder: bilder.length, geladen: ok.filter(Boolean).length };
  });
  check(!blatt.falsch.length && blatt.bilder === 12 && blatt.geladen === 12, `Pokerblatt: 52 Karten richtig beschriftet, 12 Bildkarten mit Figur geladen (${blatt.geladen}) ${blatt.falsch}`);
  // Gemalte Bilder: Porträts, Symbole, Tisch, Startbild – alle laden, Gesichter zeigen das Foto
  const grafik = await p.evaluate(async () => {
    const urls = [...new Set([...document.querySelectorAll("img")].map(i => i.getAttribute("src")).filter(Boolean)
      .concat(["start", "tisch/holz", "tisch/filz", "tisch/messing"].map(n => `bilder/${n}.webp`)))];
    const ok = await Promise.all(urls.map(u => fetch(u).then(r => r.ok).catch(() => false)));
    await new Promise(r => setTimeout(r, 300));
    const fotos = [...document.querySelectorAll("#gegnerWahl .foto")].filter(i => i.complete && i.naturalWidth > 0).length;
    return { urls: urls.length, kaputt: urls.filter((u, i) => !ok[i]), fotos, ikonen: document.querySelectorAll("#menuPanel img.ik").length };
  });
  check(grafik.urls >= 15 && !grafik.kaputt.length && grafik.fotos === 3 && grafik.ikonen >= 4,
    `Bilder: ${grafik.urls} Dateien laden, 3 Porträts, ${grafik.ikonen} Symbole im Menü ${grafik.kaputt}`);
  await p.click("#regelKnopf");
  check(await p.isVisible("#regelPanel"), "Regeln öffnen");
  await p.click("#regelZurueck");

  // 2) Eine Runde selbst spielen: Trainer an, mit Antippen
  await p.goto(URL + "?sprache=de&runden=1&modus=ihaleli&stufe=2&tempo=3&seed=12345");
  await p.click("#spielenKnopf");
  let gesehenBieten = false, gesehenTipp = false, gesehenHinweis = false, bildSpiel = false;
  const gespielt = new Set();
  const t0 = Date.now();
  while (Date.now() - t0 < 90000) {
    const i = await info(p);
    if (i.rundePanel) break;
    const v = await p.evaluate(() => { const v = BT.app.v; return { phase: v.phase, am: v.am, s: v.s, stich: v.stich.length, legal: v.phase === "spiel" && v.am === v.s ? BT.erlaubt(v.hand, v.stich, v.koz, v.gebrochen) : [], hand: v.hand }; });
    if (v.am === v.s && v.phase === "bieten" && await p.isVisible("#bietPanel")) {
      await p.waitForSelector("#bietPanel .trainerZeile", { timeout: 3000 }).catch(() => {});
      await p.waitForFunction(() => !document.querySelector("#bietPanel .trainerZeile").textContent.includes("rechnet"), null, { timeout: 4000 }).catch(() => {});
      if (!gesehenBieten) { await p.screenshot({ path: `${BILDER}/2-bieten.png` }); gesehenBieten = (await p.textContent("#bietPanel")).includes("Stiche"); }
      const rat = await p.$("#bietPanel button.rat");
      await (rat || await p.$("#bietPanel button[data-g='0']")).click();
    } else if (v.am === v.s && v.phase === "koz" && await p.isVisible("#kozPanel")) {
      await p.screenshot({ path: `${BILDER}/3-koz.png` });
      await p.click("#kozPanel button.rat, #kozPanel button[data-f='1']");
    } else if (v.am === v.s && v.phase === "spiel") {
      await p.waitForSelector("#hand .karte.tipp", { timeout: 4000 }).catch(() => {});
      if (await p.isVisible("#tipp")) gesehenTipp = true;
      const verboten = v.hand.find(c => !v.legal.includes(c));
      if (verboten !== undefined && !gesehenHinweis && v.stich > 0) {
        await p.click(`#hand .karte[data-c='${verboten}']`, { force: true });
        await p.waitForTimeout(150);
        const h = await p.textContent("#hinweis");
        gesehenHinweis = /musst|nicht erlaubt|gebrochen/.test(h);
        if (gesehenHinweis) console.log(`     Hinweis: „${h}“`);
      }
      if (!bildSpiel && v.hand.length <= 10) { await p.screenshot({ path: `${BILDER}/4-spiel.png` }); bildSpiel = true; }
      const tipp = await p.$("#hand .karte.tipp");
      const c = tipp ? +(await tipp.getAttribute("data-c")) : v.legal[0];
      await p.click(`#hand .karte[data-c='${c}']`, { force: true });
      await p.click(`#hand .karte[data-c='${c}']`, { force: true });
      gespielt.add(c);
      await p.waitForTimeout(120);
    }
    await p.waitForTimeout(80);
  }
  check(gesehenBieten, "Bieten mit Trainer-Schätzung");
  check(gesehenTipp, "Trainer zeigt beim Ausspielen eine Karte und den Grund");
  check(gesehenHinweis, "Unerlaubte Karte ⇒ Erklärung, welche Pflicht gilt");
  check(gespielt.size === 13 && (await info(p)).hand === 0, `13 Karten selbst gespielt (${gespielt.size})`);
  await p.waitForSelector("#rundePanel:not(.hidden)", { timeout: 5000 }).catch(() => {});
  check(await p.isVisible("#rundePanel"), "Rundenende mit Punktetafel");
  await p.screenshot({ path: `${BILDER}/5-rundenende.png` });
  await p.click("#rundePanel button[data-a=rueck]");
  check(await p.isVisible("#rueckPanel"), "Rückblick öffnet");
  await p.screenshot({ path: `${BILDER}/6-rueckblick-gebote.png` });
  for (let k = 0; k < 3; k++) await p.click("#rueckPanel .rkNav button:last-child");
  check(!/["<>]/.test(await p.textContent("#rueckPanel .rkNav")), "Rückblick: Pfeil-Knöpfe sauber gezeichnet (kein kaputtes HTML)");
  const rk = await p.textContent("#rueckPanel");
  check(rk.includes("Stich 3 von 13") && /Starker Zug|Gut\.|Besser wäre/.test(rk), "Rückblick zeigt Stich 3 mit Bewertung deines Zugs");
  await p.screenshot({ path: `${BILDER}/7-rueckblick-stich.png` });
  await p.click("#rueckPanel button[data-a=zu]");
  check(!(await p.isVisible("#rueckPanel")), "Rückblick schließt");
  check(p.fehler.length === 0, `Keine Fehler in der Konsole ${p.fehler.join(" | ")}`);

  // 3) Alle Spielarten ganz durchspielen lassen
  for (const modus of ["ihaleli", "esli", "kozmaca"]) {
    const q = await neueSeite();
    await q.goto(`${URL}?sprache=de&runden=2&modus=${modus}&stufe=3&auto&tempo=10&start`);
    const t1 = Date.now();
    let fertig = false;
    while (Date.now() - t1 < 90000) {
      const i = await info(q);
      if (i.rundePanel) {
        if (i.vorbei) { fertig = true; break; }
        await q.click("#rundePanel button[data-a=weiter]");
      }
      await q.waitForTimeout(120);
    }
    const i = await info(q);
    check(fertig, `${modus}: Partie über 2 Runden zu Ende gespielt (Punkte ${i.summe})`);
    if (modus === "esli") await q.screenshot({ path: `${BILDER}/8-esli-ende.png` });
    check(q.fehler.length === 0, `${modus}: keine Fehler ${q.fehler.join(" | ")}`);
    await q.context().close();
  }

  // 4) Tages-Blatt: gleicher Tag ⇒ gleiche Karten; Ergebnis wird gespeichert
  const hand1 = await (async () => { const q = await neueSeite(); await q.goto(URL + "?tag=2026-12-07"); await q.waitForTimeout(300); const h = await q.evaluate(() => BT.app.v.hand); await q.context().close(); return h; })();
  const q = await neueSeite();
  await q.goto(URL + "?tag=2026-12-07&auto&tempo=10");
  await q.waitForTimeout(300);
  const hand2 = await q.evaluate(() => BT.app.v.hand);
  check(JSON.stringify(hand1) === JSON.stringify(hand2), "Tages-Blatt: auf zwei Handys dieselben Karten");
  await q.waitForSelector("#rundePanel:not(.hidden)", { timeout: 60000 }).catch(() => {});
  const gespeichert = await q.evaluate(() => localStorage.getItem("bt_tag_2026-12-07"));
  check(!!gespeichert && (await q.isVisible("#rundePanel button[data-a=teilen]")), `Tages-Ergebnis gespeichert und teilbar (${gespeichert})`);
  await q.screenshot({ path: `${BILDER}/9-tagesblatt.png` });
  check(q.fehler.length === 0, `Tages-Blatt: keine Fehler ${q.fehler.join(" | ")}`);

  // 5) Web-App: installierbar und offline gegen den Computer spielbar
  {
    const ctx = await browser.newContext({ ...devices["Pixel 7"] });
    const w = await ctx.newPage();
    await w.goto(URL);
    await w.evaluate(() => navigator.serviceWorker.ready);
    await w.reload();
    check(await w.evaluate(() => !!navigator.serviceWorker.controller), "Service-Worker steuert die Seite");
    check(await w.isVisible("#startPanel"), "Startbild erscheint beim Öffnen der App");
    await w.click("#startPanel"); await w.waitForTimeout(700);
    check(!(await w.isVisible("#startPanel")) && await w.isVisible("#menuPanel"), "Antippen führt vom Startbild ins Menü");
    const cdp = await ctx.newCDPSession(w);
    const inst = await cdp.send("Page.getInstallabilityErrors");
    check(inst.installabilityErrors.length === 0, `Installierbar laut Chrome ${JSON.stringify(inst.installabilityErrors)}`);
    await ctx.setOffline(true);
    await w.goto(URL + "?auto&tempo=10&runden=1&start");
    await w.waitForFunction(() => BT.info().rundePanel, null, { timeout: 60000 }).catch(() => {});
    check((await w.evaluate(() => BT.info())).vorbei, "Offline: ganze Runde gegen den Computer gespielt");
    check(await w.evaluate(() => fetch("bilder/karten/KS.svg").then(r => r.ok).catch(() => false)), "Offline: Bildkarten-Figuren kommen aus dem Speicher");
    check(await w.evaluate(() => Promise.all(["bilder/start.webp", "bilder/figuren/husnu.webp", "bilder/ui/trainer.webp", "bilder/tisch/filz.webp"]
      .map(u => fetch(u).then(r => r.ok).catch(() => false))).then(l => l.every(Boolean))), "Offline: gemalte Bilder kommen aus dem Speicher");
    await ctx.close();
  }

  // 6) Sprachen: jede Sprache im Menü ohne fehlende Texte, nichts breiter als der Bildschirm, ar/fa von rechts nach links
  const SPR = await (async () => { const q = await neueSeite(); await q.goto(URL); const l = await q.evaluate(() => BT.SPRACHEN.map(x => x.k)); await q.context().close(); return l; })();
  check(SPR.length === 12, `12 Sprachen eingebaut (${SPR.join(" ")})`);
  for (const l of SPR) {
    const q = await neueSeite();
    await q.goto(`${URL}?sprache=${l}`);
    await q.click("#regelKnopf"); await q.click("#regelZurueck");
    const r = await q.evaluate(() => {
      const leer = [...document.querySelectorAll("[data-t],[data-th]")].filter(e => !e.textContent.trim()).map(e => e.dataset.t || e.dataset.th);
      const breit = [...document.querySelectorAll("#menuPanel *")].filter(e => e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1).map(e => e.id || e.className || e.tagName);
      return { leer, breit, dir: document.documentElement.dir, lang: document.documentElement.lang, fehlt: [...BT.fehlendeTexte], sw: document.getElementById("menuPanel").scrollWidth, cw: document.getElementById("menuPanel").clientWidth };
    });
    const rtl = l === "ar" || l === "fa";
    check(!r.leer.length && !r.fehlt.length && r.lang === l && (r.dir === "rtl") === rtl && !r.breit.length && r.sw <= r.cw + 1,
      `${l}: Menü vollständig${rtl ? ", von rechts nach links" : ""}${r.leer.length ? " leer:" + r.leer : ""}${r.fehlt.length ? " fehlt:" + r.fehlt : ""}${r.breit.length ? " zu breit:" + r.breit.slice(0, 3) : ""}`);
    if (["tr", "ar", "ru", "fa"].includes(l)) await q.screenshot({ path: `${BILDER}/s-menue-${l}.png` });
    await q.context().close();
  }
  // Ganze Runde auf Türkisch, Arabisch und Russisch (längste Texte), mit Rückblick
  for (const l of ["tr", "ar", "ru"]) {
    const q = await neueSeite();
    await q.goto(`${URL}?sprache=${l}&runden=1&modus=esli&stufe=3&auto&tempo=10&start`);
    await q.waitForFunction(() => BT.info().rundePanel, null, { timeout: 60000 }).catch(() => {});
    await q.screenshot({ path: `${BILDER}/s-ende-${l}.png` });
    await q.click("#rundePanel button[data-a=rueck]");
    await q.click("#rueckPanel .rkNav button:last-child");
    await q.screenshot({ path: `${BILDER}/s-rueckblick-${l}.png` });
    const r = await q.evaluate(() => ({ fehlt: [...BT.fehlendeTexte], breit: document.getElementById("rundePanel").scrollWidth > document.getElementById("rundePanel").clientWidth + 1, rk: document.getElementById("rueckPanel").textContent }));
    check((await q.evaluate(() => BT.info())).vorbei && !r.fehlt.length && !r.breit && r.rk.includes("13"), `${l}: Eşli-Runde mit Rückblick, keine fehlenden Texte ${r.fehlt}`);
    check(q.fehler.length === 0, `${l}: keine Fehler ${q.fehler.join(" | ")}`);
    await q.context().close();
  }
  // Handy auf Türkisch ⇒ App startet auf Türkisch; Wahl im Menü wird gemerkt
  {
    const ctx = await browser.newContext({ ...devices["iPhone 13"], locale: "tr-TR" });
    const q = await ctx.newPage();
    await q.goto(URL);
    check(await q.evaluate(() => BT.sprache === "tr" && document.getElementById("spielenKnopf").textContent.includes("Oyna")), `Handy-Sprache Türkisch ⇒ App auf Türkisch („${await q.textContent("#spielenKnopf")}“)`);
    await q.click("#sprachKnopf"); await q.click("#sprachListe button[data-l=fa]");
    await q.reload();
    check(await q.evaluate(() => BT.sprache === "fa" && document.documentElement.dir === "rtl"), "Sprache im Menü gewählt (Persisch) und nach Neuladen gemerkt");
    await ctx.close();
  }
  {
    const ctx = await browser.newContext({ ...devices["iPhone 13"], locale: "ja-JP" });
    const q = await ctx.newPage(); await q.goto(URL);
    check(await q.evaluate(() => BT.sprache === "en"), "Unbekannte Handy-Sprache (Japanisch) ⇒ Englisch");
    await ctx.close();
  }

  await browser.close();
  console.log(failed ? `\n${failed} Fehler` : "\nAlle Prüfungen bestanden");
  process.exit(failed ? 1 : 0);
})();
