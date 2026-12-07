// Online mit Freunden: Gastgeber und zwei Gäste in drei Fenstern, freier Platz = Computer.
// Aufruf: im Ordner batak  python3 -m http.server 8766 &   dann  node tests/online.test.js local
//   local  = Test-Verbindung zwischen Fenstern ohne Internet
//   server = über den eigenen Online-Server, lokal gestartet:  cd server && npx wrangler dev --port 8787
"use strict";
const { chromium, devices } = require("playwright");
const art = process.argv[2] === "server" ? "&api=ws://localhost:8787/api/v3" : "&net=local";
const URL = `http://localhost:8766/?runden=1&modus=ihaleli&stufe=2&tempo=6&auto${art}`;

let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "OK  " : "FAIL"} ${msg}`); if (!ok) failed++; };

(async () => {
  const browser = await chromium.launch();
  // local: alle Fenster im selben Browser (BroadcastChannel). server: jedes Fenster ein eigenes Handy mit eigenem Online-Profil
  const geteilt = await browser.newContext({ ...devices["Pixel 7"] });
  const fenster = async (sprache) => {
    const ctx = art.includes("api") ? await browser.newContext({ ...devices["Pixel 7"] }) : geteilt;
    const p = await ctx.newPage(); p.fehler = [];
    p.on("pageerror", e => p.fehler.push(e.message));
    p.on("console", m => { if (m.type() === "error") p.fehler.push(m.text()); });
    await p.goto(URL + "&sprache=" + sprache); return p;
  };
  // Gastgeber und Gast 1 auf Deutsch, Gast 2 auf Türkisch
  const host = await fenster("de"), g1 = await fenster("de"), g2 = await fenster("tr");

  await host.click("#onlineKnopf");
  await host.fill("#nameFeld", "Ayşe");
  await host.click("#hostKnopf");
  await host.waitForSelector("#lobbyPanel .code", { timeout: 20000 });
  const code = (await host.textContent("#lobbyPanel .code")).trim();
  check(/^\d{4}$/.test(code), `Gastgeber bekommt Code ${code}`);

  for (const [g, name] of [[g1, "Mehmet"], [g2, "Lena"]]) {
    await g.click("#onlineKnopf");
    await g.fill("#nameFeld", name);
    await g.fill("#codeFeld", code);
    await g.click("#joinKnopf");
    await g.waitForSelector("#lobbyPanel:not(.hidden)", { timeout: 20000 });
  }
  await host.waitForFunction(() => document.querySelector("#lobbyPanel").textContent.includes("Lena"), null, { timeout: 10000 }).catch(() => {});
  const lobby = await host.textContent("#lobbyPanel");
  check(lobby.includes("Mehmet") && lobby.includes("Lena") && lobby.includes("Computer"), "Lobby zeigt beide Freunde und einen Computer-Platz");
  await g1.waitForFunction(() => document.querySelector("#lobbyPanel").textContent.includes("Ayşe"), null, { timeout: 5000 }).catch(() => {});
  check((await g1.textContent("#lobbyPanel")).includes("Ayşe (Gastgeber)"), "Gast sieht den Gastgeber in der Lobby");
  await host.screenshot({ path: `${__dirname}/screenshots/online-lobby.png` });

  await host.click("#lobbyPanel button[data-a=start]");
  // Während der Runde prüfen: Gäste sehen nur ihre eigenen Karten
  let verdeckt = true, proben = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 90000) {
    for (const g of [g1, g2]) {
      const r = await g.evaluate(() => {
        const m = BT.app.letzteNachricht; if (!m) return null;
        const v = m.v, txt = JSON.stringify(m);
        return { ende: v.phase === "ende", haende: txt.includes('"haende"') || txt.includes('"seed"'), rueck: !!v.rueck, passt: v.hand.length === v.anzahl[v.s] };
      });
      if (!r) continue;
      proben++;
      if (r.haende || (!r.ende && r.rueck) || !r.passt) verdeckt = false;
    }
    if ((await host.evaluate(() => BT.info())).rundePanel) break;
    await host.waitForTimeout(250);
  }
  const hi = await host.evaluate(() => BT.info());
  check(hi.vorbei, `Runde mit 3 Menschen und 1 Computer zu Ende gespielt (Punkte ${hi.summe})`);
  check(verdeckt && proben > 10, `Gäste bekommen nie fremde Karten (${proben} Stichproben)`);
  await g1.waitForSelector("#rundePanel:not(.hidden)", { timeout: 8000 }).catch(() => {});
  const gi = await g1.evaluate(() => BT.info());
  check(JSON.stringify(gi.summe) === JSON.stringify(hi.summe) && gi.ich !== hi.ich, "Gast sieht dasselbe Ergebnis von seinem Platz aus");
  const sitze = await host.evaluate(() => BT.spiel.sitze.map(x => x.typ + ":" + x.name));
  check(sitze.filter(x => x.startsWith("gast")).length === 2 && sitze.filter(x => x.startsWith("bot")).length === 1, `Sitzordnung ${sitze.join(", ")}`);
  // Sprüche gehen als Verweis übers Netz: jeder liest sie in seiner Sprache
  await g2.waitForSelector("#rundePanel:not(.hidden)", { timeout: 8000 }).catch(() => {});
  const spr = await g2.evaluate(() => {
    const v = BT.app.letzteNachricht.v, alle = [];
    for (const f of Object.values(BT.TEXTE.tr.figuren)) for (const [art, l] of Object.entries(f)) if (Array.isArray(l)) alle.push(...l);
    const texte = v.sprueche.map(sp => BT.spruchText(v, sp));
    return { texte, tuerkisch: texte.length > 0 && texte.every(x => alle.some(l => l.replace("{g}", "") === x.replace(/\d+/, ""))),
      knopf: document.querySelector("#rundePanel button[data-a=rueck]").textContent };
  });
  check(spr.tuerkisch && spr.knopf.trim() === await g2.evaluate(() => BT.TEXTE.tr.rueckblickRunde.replace("🔍", "").trim()), `Gast 2 sieht Sprüche und Knöpfe auf Türkisch („${spr.texte.slice(-1)}“, „${spr.knopf}“)`);
  await g2.screenshot({ path: `${__dirname}/screenshots/online-gast-tr.png` });
  await g1.click("#rundePanel button[data-a=rueck]");
  check((await g1.textContent("#rueckPanel")).includes("Rückblick"), "Gast kann den Rückblick öffnen");
  await g1.screenshot({ path: `${__dirname}/screenshots/online-gast.png` });
  await g1.click("#rueckPanel button[data-a=zu]");

  // Neue Partie, dann verlässt ein Gast den Tisch: ein Computer übernimmt
  await host.click("#rundePanel button[data-a=nochmal]");
  await g2.waitForFunction(() => BT.app.v && BT.app.v.hand.length > 0 && BT.app.v.phase !== "ende", null, { timeout: 10000 }).catch(() => {});
  await g2.waitForTimeout(400);
  await g2.evaluate(() => BT.zumMenu());
  await host.waitForFunction(() => BT.spiel.sitze.filter(x => x.typ === "gast").length === 1, null, { timeout: 5000 }).catch(() => {});
  const nach = await host.evaluate(() => BT.spiel.sitze.map(x => x.typ));
  check(nach.filter(x => x === "gast").length === 1 && nach.filter(x => x === "bot").length === 2, "Gast geht ⇒ Computer übernimmt seinen Platz");
  await host.waitForFunction(() => BT.info().rundePanel, null, { timeout: 60000 }).catch(() => {});
  check((await host.evaluate(() => BT.info())).vorbei, "Partie läuft danach bis zum Ende weiter");

  for (const [p, n] of [[host, "Gastgeber"], [g1, "Gast 1"], [g2, "Gast 2"]]) check(p.fehler.length === 0, `${n}: keine Fehler ${p.fehler.join(" | ")}`);
  await browser.close();
  console.log(failed ? `\n${failed} Fehler` : "\nAlle Prüfungen bestanden");
  process.exit(failed ? 1 : 0);
})();
