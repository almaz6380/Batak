// Store-Bildschirmfotos: Google Play (1080×1920), iPhone 6,9″ (1320×2868), iPhone 6,5″ (1242×2688)
// Sprachen: 3. Argument, z. B. "fr,es" (Standard de,en,tr); Größen: 4. Argument, z. B. "play,ios69" (Standard alle)
const { chromium } = require("playwright");
const ZIEL = (process.argv[2] || "store-bilder") + "/"; // Aufruf: node werkzeug/store-fotos.js <zielordner>  (App auf localhost:8766)
const ALLE_GROESSEN = { play: [360, 640], ios69: [440, 956], ios65: [414, 896] };
const GROESSEN = Object.fromEntries(Object.entries(ALLE_GROESSEN).filter(([g]) => !process.argv[4] || process.argv[4].split(",").includes(g)));
const SPR = (process.argv[3] || "de,en,tr").split(",");
const FREUNDE = { de: ["Mehmet", "Lena", "Hüseyin"], en: ["Mehmet", "Lena", "Sam"], tr: ["Mehmet", "Elif", "Hüseyin"],
  ar: ["كريم", "ليلى", "عمر"], fa: ["رضا", "مریم", "علی"], ku: ["Azad", "Jîn", "Rojhat"], fr: ["Mehmet", "Camille", "Hugo"],
  es: ["Mehmet", "Lucía", "Pablo"], it: ["Mehmet", "Giulia", "Marco"], nl: ["Mehmet", "Sanne", "Daan"], pl: ["Mehmet", "Zosia", "Kuba"],
  ru: ["Мехмет", "Аня", "Дима"] };
(async () => {
  const b = await chromium.launch();
  for (const [g, [w, h]] of Object.entries(GROESSEN)) for (const l of SPR) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(); const U = "http://localhost:8766/?sprache=" + l;
    const foto = async n => { await p.waitForTimeout(400); await p.screenshot({ path: `${ZIEL}${g}-${l}-${n}.png` }); };
    // 1 Startbild
    await p.goto(U); await p.evaluate(() => { const s = document.getElementById("startPanel"); s.classList.remove("hidden", "weg"); });
    await p.waitForTimeout(900); await foto(1);
    // 2 Menü
    await p.evaluate(() => document.getElementById("startPanel").classList.add("hidden")); await foto(2);
    // 3 Bieten mit Trainer-Tipp
    await p.goto(U + "&runden=1&modus=ihaleli&stufe=3&tempo=2&seed=20261207&start");
    await p.waitForSelector("#bietPanel:not(.hidden)", { timeout: 30000 }); await p.waitForTimeout(1200); await foto(3);
    // 4 Spielen: Trainer zeigt eine gute Karte
    await p.click("#bietPanel button.pass");
    await p.waitForSelector("#hand .karte.tipp", { timeout: 60000 }).catch(() => {});
    await p.waitForFunction(() => document.querySelectorAll("#mitte .karte").length >= 2, null, { timeout: 20000 }).catch(() => {});
    await p.waitForSelector("#hand .karte.tipp", { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(600); await foto(4);
    // 5 Rückblick nach der Runde
    await p.goto(U + "&runden=1&modus=esli&stufe=3&tempo=10&seed=777&auto&start");
    await p.waitForSelector("#rundePanel:not(.hidden)", { timeout: 90000 });
    await p.click("#rundePanel button[data-a=rueck]"); await p.click("#rueckPanel .rkNav button:last-child"); await p.click("#rueckPanel .rkNav button:last-child");
    await p.click("#rueckPanel .rkNav button:last-child"); await foto(5);
    // 6 Mit Freunden (Freundesliste, wie sie mit dem Server aussieht)
    await p.goto(U + "&api=ws://127.0.0.1:9"); await p.waitForTimeout(300); await p.evaluate(f => {
      const Z = BT.Z; Z.ws = { readyState: 1, send() {}, close() {} }; Z.bereit = true; Z.versucht = true; Z.profil = { id: "x", name: "Ayla", code: "K7M2QX" };
      Z.freunde = [{ id: "a", name: f[0], zustand: "online" }, { id: "b", name: f[1], zustand: "spielt" }, { id: "c", name: f[2], zustand: "aus" }];
      document.getElementById("startPanel").classList.add("hidden"); BT.einst.name = "Ayla";
    }, FREUNDE[l]);
    await p.click("#onlineKnopf"); await p.evaluate(() => { BT.Z.bereit = true; document.getElementById("nameFeld").value = "Ayla"; });
    await p.evaluate(() => document.getElementById("onlineZurueck").click()); await p.click("#onlineKnopf");
    await foto(6);
    await ctx.close(); console.log(g, l);
  }
  await b.close();
})();
