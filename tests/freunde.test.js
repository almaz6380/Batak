// Freunde, Einladung, Schnelles Spiel mit Fremden, Blockieren, Namen-Filter, Profil löschen – über den eigenen Server.
// Aufruf: im Ordner batak  python3 -m http.server 8766 &   (cd server && npx wrangler dev --port 8787) &   dann  node tests/freunde.test.js
"use strict";
const { chromium, devices } = require("playwright");
const URL = "http://localhost:8766/?api=ws://localhost:8787/api/v3&tempo=6&stufe=2&runden=1";
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "OK  " : "FAIL"} ${msg}`); if (!ok) failed++; };

(async () => {
  const browser = await chromium.launch();
  const handy = async (sprache, extra = "") => {
    const ctx = await browser.newContext({ ...devices["Pixel 7"] });
    const p = await ctx.newPage(); p.fehler = [];
    p.on("pageerror", e => p.fehler.push(e.message));
    p.on("console", m => { if (m.type() === "error") p.fehler.push(m.text()); });
    p.on("dialog", d => d.accept());
    await p.goto(`${URL}&sprache=${sprache}${extra}`); return p;
  };
  const online = async (p, name) => {
    await p.click("#onlineKnopf");
    await p.fill("#nameFeld", name); await p.press("#nameFeld", "Tab");
    await p.waitForFunction(() => BT.Z.bereit && BT.Z.profil, null, { timeout: 15000 });
    await p.waitForFunction(n => BT.Z.profil.name === n, name, { timeout: 5000 }).catch(() => {});
  };
  const a = await handy("de"), b = await handy("tr");
  await online(a, "Ayla"); await online(b, "Berk");
  const codeA = await a.evaluate(() => BT.Z.profil.code);
  check(/^[A-Z2-9]{6}$/.test(codeA) && (await a.textContent("#freundeBereich")).includes(codeA), `Eigener Freundescode wird gezeigt (${codeA})`);
  check((await a.textContent("#freundeBereich")).includes("Noch keine Freunde"), "Leere Freundesliste mit Hinweis");
  await a.screenshot({ path: `${__dirname}/screenshots/online-freunde-leer.png` });

  // Freund per Code
  await b.fill("#freundFeld", codeA.toLowerCase()); await b.click("#freundDazuKnopf");
  await a.waitForSelector("#freundeBereich .freund", { timeout: 8000 }).catch(() => {});
  await b.waitForSelector("#freundeBereich .freund", { timeout: 8000 }).catch(() => {});
  check((await a.textContent("#freundeBereich")).includes("Berk") && (await b.textContent("#freundeBereich")).includes("Ayla"), "Freund hinzugefügt: beide sehen sich in der Liste");
  check(await a.isVisible("#freundeBereich .punkt.online"), "Freund wird als online angezeigt");
  await a.screenshot({ path: `${__dirname}/screenshots/online-freunde.png` });

  // Einladen und annehmen
  await b.click("#freundeBereich button[data-a=einladen]");
  await b.waitForSelector("#lobbyPanel:not(.hidden)", { timeout: 10000 });
  await a.waitForSelector("#einladung:not(.hidden)", { timeout: 10000 }).catch(() => {});
  check((await a.textContent("#einladung")).includes("Berk"), "Einladung erscheint beim Freund");
  await a.screenshot({ path: `${__dirname}/screenshots/online-einladung.png` });
  await a.click("#einladung button[data-a=ja]");
  await a.waitForSelector("#lobbyPanel:not(.hidden)", { timeout: 15000 }).catch(() => {});
  await b.waitForFunction(() => document.querySelector("#lobbyPanel").textContent.includes("Ayla"), null, { timeout: 8000 }).catch(() => {});
  check((await b.textContent("#lobbyPanel")).includes("Ayla"), "Eingeladene Freundin sitzt am Tisch");
  await b.waitForFunction(() => BT.Z.freunde[0] && BT.Z.freunde[0].zustand === "online", null, { timeout: 3000 }).catch(() => {});
  await b.click("#lobbyPanel button[data-a=start]");
  await a.waitForFunction(() => BT.app.v && BT.app.v.hand.length, null, { timeout: 10000 }).catch(() => {});
  await b.waitForFunction(() => BT.Z.freunde[0] && BT.Z.freunde[0].zustand === "spielt", null, { timeout: 8000 }).catch(() => {});
  check(await b.evaluate(() => BT.Z.freunde[0].zustand === "spielt"), "Freund „spielt gerade“, sobald das Spiel läuft");
  await b.evaluate(() => BT.zumMenu());
  await a.waitForSelector("#menuPanel:not(.hidden)", { timeout: 10000 }).catch(() => {});
  check(await a.isVisible("#menuPanel"), "Gastgeber geht ⇒ Gast landet im Menü");

  // Namen-Filter
  await a.evaluate(() => BT.zumMenu()); await a.click("#onlineKnopf");
  await a.fill("#nameFeld", "Arschloch"); await a.press("#nameFeld", "Tab");
  await a.waitForFunction(() => document.querySelector("#nameStatus").textContent.length > 0, null, { timeout: 5000 }).catch(() => {});
  check((await a.textContent("#nameStatus")).includes("nicht erlaubt") && (await a.inputValue("#nameFeld")) === "Ayla", "Beleidigender Name wird abgelehnt, alter Name bleibt");

  // Schnelles Spiel mit Fremden (Ayla + neue Spielerin Cora, beide Koz Maça)
  const c = await handy("en");
  await online(c, "Cora");
  for (const p of [a, c]) await p.evaluate(() => { BT.einst.modus = "kozmaca"; });
  await a.click("#schnellBereich button[data-a=schnell]"); await c.click("#schnellBereich button[data-a=schnell]");
  check((await a.textContent("#schnellBereich")).includes("Suche"), "Suche läuft wird angezeigt");
  await a.screenshot({ path: `${__dirname}/screenshots/online-suche.png` });
  await Promise.all([a, c].map(p => p.waitForFunction(() => BT.app.v && BT.app.v.hand.length > 0, null, { timeout: 40000 }).catch(() => {})));
  const ia = await a.evaluate(() => BT.info()), ic = await c.evaluate(() => BT.info());
  check([ia.modus, ic.modus].sort().join() === "gast,host", `Fremde finden sich und das Spiel startet von selbst (${ia.modus}/${ic.modus})`);
  const host = ia.modus === "host" ? a : c, gast = host === a ? c : a;
  const namen = await host.evaluate(() => BT.spiel.sitze.map(x => x.name));
  check(namen.includes("Ayla") && namen.includes("Cora"), `Am Tisch: ${namen.join(", ")}`);
  // Blockieren über die Punktetafel
  await gast.click("#tafelKnopf");
  check(await gast.isVisible("#tafelPanel button[data-a=blockieren]"), "Punktetafel zeigt Mitspieler mit Blockieren/Melden");
  await gast.screenshot({ path: `${__dirname}/screenshots/online-tafel-melden.png` });
  await gast.click("#tafelPanel button[data-a=melden]");
  await gast.click("#tafelPanel button[data-a=blockieren]");
  await gast.waitForFunction(() => document.querySelector("#hinweis").textContent.includes("blockiert") || document.querySelector("#hinweis").textContent.includes("blocked"), null, { timeout: 5000 }).catch(() => {});
  check(/blockiert|blocked/.test(await gast.textContent("#hinweis")), "Mitspieler blockiert");
  for (const p of [a, c]) await p.evaluate(() => BT.zumMenu());

  // Link mit Freundescode (?freund=)
  const codeC = await c.evaluate(() => BT.Z.profil.code);
  const d = await handy("de", `&freund=${codeC}`);
  await d.waitForFunction(() => BT.Z.freunde.length === 1, null, { timeout: 15000 }).catch(() => {});
  check(await d.evaluate(() => BT.Z.freunde.length === 1 && BT.Z.freunde[0].name === "Cora"), "Link mit Freundescode fügt den Freund hinzu");

  // Profil löschen
  await b.click("#onlineKnopf").catch(() => {});
  await b.evaluate(() => BT.zumMenu()); await b.click("#onlineKnopf");
  await b.click("#profilLoeschen");
  await b.waitForSelector("#freundeBereich button[data-a=anlegen]", { timeout: 8000 }).catch(() => {});
  check(await b.isVisible("#freundeBereich button[data-a=anlegen]") && await b.evaluate(() => !localStorage.getItem("bt_profil") || localStorage.getItem("bt_profil") === "null"), "Profil löschen: weg vom Handy, neu anlegen möglich");
  await a.waitForFunction(() => !BT.Z.freunde.some(f => f.name === "Berk"), null, { timeout: 8000 }).catch(() => {});
  check(await a.evaluate(() => !BT.Z.freunde.some(f => f.name === "Berk")), "Gelöschtes Profil verschwindet bei den Freunden");

  for (const [p, n] of [[a, "Ayla"], [b, "Berk"], [c, "Cora"], [d, "Dora"]]) check(!p.fehler.length, `${n}: keine Fehler ${p.fehler.join(" | ")}`);
  await browser.close();
  console.log(failed ? `\n${failed} Fehler` : "\nAlle Prüfungen bestanden");
  process.exit(failed ? 1 : 0);
})();
