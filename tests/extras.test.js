// Neue Teile aus Version 1.1: Statistik, Teilen mit Belohnung, Gesichtsausdrücke, Rangliste fürs Tages-Blatt,
// Meldungen bearbeiten (Verwalter), Mehr von WellApps.
// Aufruf: im Ordner batak  python3 -m http.server 8766 &   (cd server && npx wrangler dev --port 8787 --var ADMIN_TEST:1) &
//         dann  node tests/extras.test.js
"use strict";
const { chromium, devices } = require("playwright");
const BASIS = "http://localhost:8766/?api=ws://localhost:8787/api/v3&tempo=8&stufe=2";
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "OK  " : "FAIL"} ${msg}`); if (!ok) failed++; };
const bild = (p, n) => p.screenshot({ path: `${__dirname}/screenshots/${n}.png` });

(async () => {
  const browser = await chromium.launch();
  const handy = async (extra = "", geraet = "Pixel 7", init) => {
    const ctx = await browser.newContext({ ...devices[geraet] });
    if (init) await ctx.addInitScript(init);
    const p = await ctx.newPage(); p.fehler = [];
    p.on("pageerror", e => p.fehler.push(e.message));
    p.on("console", m => { if (m.type() === "error" && !/WebSocket|ERR_CONNECTION/.test(m.text())) p.fehler.push(m.text()); });
    p.on("dialog", d => d.accept());
    await p.goto(BASIS + extra); return p;
  };
  const online = async (p, name) => {
    if (!(await p.isVisible("#menuPanel"))) await p.click("#menuKnopf");
    await p.click("#onlineKnopf");
    await p.fill("#nameFeld", name); await p.press("#nameFeld", "Tab");
    await p.waitForFunction(() => BT.Z.bereit && BT.Z.profil, null, { timeout: 15000 });
    await p.waitForFunction(n => BT.Z.profil.name === n, name, { timeout: 5000 }).catch(() => {});
    await p.click("#onlineZurueck");
  };

  // ---- Mehr von WellApps ----
  const a = await handy("&sprache=de");
  const waAndroid = await a.$$eval("#wellappsBereich .waZeile", l => l.map(x => x.href));
  check(waAndroid.length === 13 && waAndroid[0] === "https://wellapps.app/" && waAndroid.some(h => h.includes("io.github.almaz6380.tagebuch"))
    && !waAndroid.some(h => h.includes("kahvehanebatak")), `WellApps auf Android: 13 Einträge mit Portal und Tagebuch, ohne Batak (${waAndroid.length})`);
  const iph = await handy("&sprache=en", "iPhone 13");
  const waIos = await iph.$$eval("#wellappsBereich .waZeile", l => l.map(x => x.href));
  check(waIos.length === 12 && waIos.filter(h => h.includes("apps.apple.com")).length === 11 && !waIos.some(h => h.includes("tagebuch")),
    `WellApps auf dem iPhone: App-Store-Links, Tagebuch ausgeblendet (${waIos.length})`);
  check((await iph.textContent("#wellappsBereich")).includes("Chess University"), "WellApps: Schach-Name je Sprache");
  await iph.close();

  // ---- Tages-Blatt ohne Profil → Rangliste fragt nach Profil ----
  await a.goto(BASIS + "&sprache=de&tag&auto");
  await a.waitForSelector("#rundePanel:not(.hidden)", { timeout: 90000 });
  check(!!(await a.evaluate(() => JSON.parse(localStorage.getItem("bt_tagOffen")))), "Tages-Blatt: Ergebnis wartet aufs Senden");
  check((await a.evaluate(() => BT.statistik().tag)) === 1, "Statistik: Tages-Blatt gezählt");
  await a.click("#rundePanel button[data-a=rangliste]");
  await a.waitForSelector("#ranglistePanel:not(.hidden)");
  check((await a.textContent("#ranglistePanel")).includes("Online-Profil"), "Rangliste ohne Profil: Hinweis und Knopf");
  await a.click("#ranglistePanel button[data-a=profil]");
  await a.fill("#nameFeld", "Ayla"); await a.press("#nameFeld", "Tab");
  await a.waitForFunction(() => BT.Z.bereit && BT.Z.profil && BT.Z.profil.name === "Ayla", null, { timeout: 15000 }).catch(() => {});
  await a.waitForFunction(() => !localStorage.getItem("bt_tagOffen") || localStorage.getItem("bt_tagOffen") === "null", null, { timeout: 8000 }).catch(() => {});
  check(await a.evaluate(() => !JSON.parse(localStorage.getItem("bt_tagOffen"))), "Tages-Blatt: Ergebnis nach dem Anlegen des Profils gesendet");
  await a.click("#onlineZurueck");
  const b = await handy("&sprache=tr&tag&auto");
  await b.waitForSelector("#rundePanel:not(.hidden)", { timeout: 90000 });
  await online(b, "Berk");
  await b.waitForFunction(() => !JSON.parse(localStorage.getItem("bt_tagOffen")), null, { timeout: 8000 }).catch(() => {});
  await b.evaluate(() => { document.querySelector("#rundePanel button[data-a=rangliste]").click(); });
  await b.waitForFunction(() => document.querySelectorAll("#ranglistePanel .rang").length >= 2, null, { timeout: 10000 }).catch(() => {});
  const zeilen = await b.$$eval("#ranglistePanel .rang", l => l.map(x => ({ t: x.textContent, ich: x.classList.contains("ich") })));
  check(zeilen.length >= 2 && zeilen.some(z => z.t.includes("Ayla")) && zeilen.some(z => z.ich && z.t.includes("Berk")), "Rangliste: beide eingetragen, eigene Zeile hervorgehoben");
  check((await b.textContent("#ranglistePanel")).includes("Sıran"), "Rangliste auf Türkisch mit eigenem Platz");
  await bild(b, "rangliste");
  await b.click("#ranglistePanel button[data-a=zu]");

  // ---- Statistik nach einer Partie, Gesichtsausdrücke ----
  await a.goto(BASIS + "&sprache=de&start&auto&runden=3");
  let stimmung = false;
  for (let i = 0; i < 240 && !(await a.isVisible("#rundePanel h2.sieger, #rundePanel .sieger")); i++) {
    if (!stimmung && await a.$(".sitz .bild.froh, .sitz .bild.sauer")) { stimmung = true; await bild(a, "stimmung"); }
    if (await a.isVisible("#rundePanel button[data-a=weiter]")) await a.click("#rundePanel button[data-a=weiter]").catch(() => {});
    await a.waitForTimeout(250);
  }
  check(stimmung, "Gesichter: Gegner freuen oder ärgern sich sichtbar");
  const st = await a.evaluate(() => BT.statistik());
  check(st.modi.ihaleli && st.modi.ihaleli.p === 1 && st.runden === 3, `Statistik: Partie und Runden gezählt (${JSON.stringify(st.modi)}, Runden ${st.runden})`);
  await a.evaluate(() => { BT.zumMenu(); });
  await a.click("#statKnopf");
  check((await a.textContent("#statPanel")).includes("İhaleli") && (await a.textContent("#statPanel")).includes("Tages-Blatt gespielt: 1"), "Statistik-Fenster zeigt Spielarten und Tages-Blatt");
  await bild(a, "statistik");
  await a.click("#statPanel button[data-a=zu]");

  // ---- App teilen: Belohnung ----
  const teilenOk = () => { navigator.share = () => Promise.resolve(); };
  const t1 = await handy("&sprache=de", "Pixel 7", teilenOk);
  await t1.click("#teilenKnopf");
  await t1.waitForFunction(() => BT.freiBis() > Date.now(), null, { timeout: 3000 }).catch(() => {});
  const frei = await t1.evaluate(() => BT.freiBis() - Date.now());
  check(frei > 23.9 * 3600000 && frei <= 24 * 3600000, "Teilen: 24 Stunden Trainer frei und werbefrei");
  check(await t1.isVisible("#freiZeile"), "Teilen: Menü zeigt, bis wann es frei ist");
  await bild(t1, "menu-teilen");
  await t1.click("#teilenKnopf");
  await t1.waitForTimeout(300);
  check((await t1.textContent("#hinweis")).includes("einmal am Tag"), "Teilen: zweites Mal am selben Tag ohne neue Belohnung");
  const t2 = await handy("&sprache=de", "Pixel 7", () => { navigator.share = () => Promise.reject(Object.assign(new Error("x"), { name: "AbortError" })); });
  await t2.click("#teilenKnopf"); await t2.waitForTimeout(400);
  check((await t2.evaluate(() => BT.freiBis())) === 0, "Teilen abgebrochen: keine Belohnung");

  // ---- Meldungen bearbeiten ----
  const c = await handy("&sprache=de");
  await online(c, "Cora");
  const bId = await b.evaluate(() => BT.Z.profil.id);
  check((await a.evaluate(id => BT.zFrag({ k: "melden", id, grund: "name" }), bId)).k === "ok", "Meldung abgeschickt");
  check(!(await c.isVisible("#admKnopf")), "Ohne Verwalter-Recht kein Meldungs-Knopf");
  await c.evaluate(async () => { await BT.zFrag({ k: "testAdmin" }); BT.Z.ws.close(); });
  await c.waitForFunction(() => BT.Z.bereit && BT.Z.profil && BT.Z.profil.admin, null, { timeout: 15000 }).catch(() => {});
  await c.click("#onlineKnopf");
  await c.waitForSelector("#admKnopf:not(.hidden)", { timeout: 5000 }).catch(() => {});
  check(await c.isVisible("#admKnopf"), "Verwalter sieht „Meldungen bearbeiten“");
  await c.click("#admKnopf");
  await c.waitForSelector("#admPanel .admEintrag", { timeout: 8000 }).catch(() => {});
  check((await c.textContent("#admPanel")).includes("Berk"), "Meldungen: gemeldeter Spieler steht in der Liste");
  await bild(c, "meldungen");
  await c.click(`#admPanel button[data-a=admName][data-id="${bId}"]`);
  await b.waitForFunction(() => /^Batak /.test(BT.Z.profil.name), null, { timeout: 8000 }).catch(() => {});
  check(/^Batak [A-Z2-9]{4}$/.test(await b.evaluate(() => BT.Z.profil.name)), "Namen zurückgesetzt, beim Gemeldeten angekommen");
  await c.waitForFunction(id => !document.querySelector(`#admPanel button[data-id="${id}"]`), bId, { timeout: 8000 }).catch(() => {});
  check(!(await c.$(`#admPanel button[data-id="${bId}"]`)), "Meldung danach erledigt");

  for (const p of [a, b, c, t1, t2]) check(!p.fehler.length, `keine Fehler ${p.fehler.slice(0, 2).join(" | ")}`);
  await browser.close();
  console.log(failed ? `\n${failed} Fehler` : "\nAlle Prüfungen bestanden");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log("FAIL Abbruch:", e.message); process.exit(1); });
