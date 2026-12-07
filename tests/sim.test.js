// Prüft die Spiellogik ohne Browser: Regeln, Wertung, Bieten, Wiederholbarkeit, Wissen der Bots, Bot-Stufen.
// Aufruf: node tests/sim.test.js   (Node 18+, keine Abhängigkeiten). Mit "schnell" als Argument weniger Partien.
"use strict";
const fs = require("fs");
const path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const a = html.indexOf("/* SIM-START"), b = html.indexOf("/* SIM-END */");
if (a < 0 || b < 0) throw new Error("SIM-Marker in index.html nicht gefunden");
const code = html.slice(a, b);
const M = new Function(code + ";return { Runde, Partie, sicht, botZug, erlaubt, stichSieger, wertung, wissen, verteilen, bewerten, schaetzen, REGELN, mulberry32, FARBE, WERT };")();
const SCHNELL = process.argv.includes("schnell");

let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "OK  " : "FAIL"} ${msg}`); if (!ok) failed++; };
const K = (f, w) => f * 13 + "23456789TJQKA".indexOf(w); // Karte aus Farbe (0 ♠, 1 ♥, 2 ♦, 3 ♣) und Wert
const gleich = (x, y) => JSON.stringify(x.slice().sort((p, q) => p - q)) === JSON.stringify(y.slice().sort((p, q) => p - q));

// 0) SIM-Block ist rein
const ohneKommentare = code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
check(!/Math\.random|\bDate\b|document\.|window\./.test(ohneKommentare), "SIM-Block ohne Math.random, Date und DOM");

// 1) Erlaubte Karten
const hand = [K(1, "2"), K(1, "9"), K(1, "K"), K(0, "5"), K(0, "A"), K(3, "4")];
check(gleich(M.erlaubt(hand, [], 0, false), [K(1, "2"), K(1, "9"), K(1, "K"), K(3, "4")]), "Ausspielen: Koz erst nach dem Brechen");
check(gleich(M.erlaubt(hand, [], 0, true), hand), "Ausspielen: nach dem Brechen alles");
check(gleich(M.erlaubt([K(0, "5"), K(0, "A")], [], 0, false), [K(0, "5"), K(0, "A")]), "Ausspielen: nur Koz auf der Hand ⇒ Koz erlaubt");
check(gleich(M.erlaubt(hand, [{ s: 1, c: K(1, "T") }], 0, false), [K(1, "K")]), "Bedienen und höher gehen (♥10 liegt ⇒ nur ♥K)");
check(gleich(M.erlaubt(hand, [{ s: 1, c: K(1, "A") }], 0, false), [K(1, "2"), K(1, "9"), K(1, "K")]), "Bedienen ohne höhere Karte ⇒ jede ♥");
check(gleich(M.erlaubt(hand, [{ s: 1, c: K(1, "5") }, { s: 2, c: K(0, "3") }], 0, true), [K(1, "2"), K(1, "9"), K(1, "K")]),
  "Koz liegt schon im Stich ⇒ keine Pflicht, die Farbe zu überbieten");
check(gleich(M.erlaubt(hand, [{ s: 1, c: K(2, "5") }], 0, false), [K(0, "5"), K(0, "A")]), "Farbe fehlt ⇒ Koz-Pflicht");
check(gleich(M.erlaubt(hand, [{ s: 1, c: K(2, "5") }, { s: 2, c: K(0, "9") }], 0, true), [K(0, "A")]), "Koz liegt ⇒ höher stechen, wenn möglich");
check(gleich(M.erlaubt(hand, [{ s: 1, c: K(2, "5") }, { s: 2, c: K(0, "K") }], 0, true), [K(0, "A")]), "Koz-König liegt ⇒ nur ♠A");
check(gleich(M.erlaubt([K(0, "5"), K(0, "7"), K(1, "2")], [{ s: 1, c: K(2, "5") }, { s: 2, c: K(0, "K") }], 0, true), [K(0, "5"), K(0, "7")]), "Koz liegt, kein höherer Koz ⇒ trotzdem Koz legen");
check(gleich(M.erlaubt([K(1, "3"), K(3, "4")], [{ s: 1, c: K(2, "5") }], 0, false), [K(1, "3"), K(3, "4")]), "Weder Farbe noch Koz ⇒ frei");

// 2) Stichsieger
check(M.stichSieger([{ s: 0, c: K(1, "5") }, { s: 1, c: K(1, "A") }, { s: 2, c: K(2, "A") }, { s: 3, c: K(1, "9") }], 0) === 1, "Höchste Karte der Farbe gewinnt");
check(M.stichSieger([{ s: 0, c: K(1, "5") }, { s: 1, c: K(1, "A") }, { s: 2, c: K(0, "2") }, { s: 3, c: K(0, "3") }], 0) === 3, "Höchster Koz gewinnt");

// 3) Wertung
const R0 = Object.assign({}, M.REGELN);
check(JSON.stringify(M.wertung(R0, 0, 7, [8, 3, 2, 0])) === JSON.stringify([8, 3, 2, -7]), "İhaleli: Gebot erfüllt, 0 Stiche kostet das Gebot");
check(JSON.stringify(M.wertung(R0, 0, 7, [6, 3, 2, 2])) === JSON.stringify([-7, 3, 2, 2]), "İhaleli: batar ⇒ − Gebot");
check(JSON.stringify(M.wertung({ ...R0, nullStrafe: 0 }, 0, 7, [8, 5, 0, 0])) === JSON.stringify([8, 5, 0, 0]), "Hausregel: 0 Stiche ohne Strafe");
check(JSON.stringify(M.wertung({ ...R0, modus: "esli" }, 1, 8, [3, 5, 2, 3])) === JSON.stringify([5, 8, 5, 8]), "Eşli: Team-Stiche zählen zusammen");
check(JSON.stringify(M.wertung({ ...R0, modus: "esli" }, 1, 9, [3, 5, 2, 3])) === JSON.stringify([5, -9, 5, -9]), "Eşli: Team batar");
check(JSON.stringify(M.wertung({ ...R0, modus: "kozmaca" }, -1, 0, [6, 4, 3, 0])) === JSON.stringify([6, 4, 3, -5]), "Koz Maça: 0 Stiche = − 5");

// 4) Bieten
{
  const R = new M.Runde(R0, 1, 3);
  R.bieten(0, 0); R.bieten(1, 0); R.bieten(2, 0); R.bieten(3, 0);
  check(R.phase === "koz" && R.bieter === 3 && R.gebot === 4 && R.zwang, "Alle passen ⇒ Geber muss 4 spielen");
  const R2 = new M.Runde(R0, 2, 3);
  R2.bieten(0, 5); R2.bieten(1, 6); R2.bieten(2, 0); R2.bieten(3, 0); R2.bieten(0, 7); R2.bieten(1, 0);
  check(R2.phase === "koz" && R2.bieter === 0 && R2.gebot === 7, "Bieten läuft, bis nur einer übrig ist");
  let fehler = false; try { R2.kozWaehlen(1, 2); } catch { fehler = true; }
  check(fehler, "Nur der Höchstbieter wählt den Koz");
  const R3 = new M.Runde(R0, 3, 3);
  let f2 = false; try { R3.bieten(0, 4); } catch { f2 = true; }
  check(f2, "Gebot unter dem Mindestgebot wird abgelehnt");
  const R4 = new M.Runde({ ...R0, modus: "kozmaca" }, 4, 3);
  check(R4.phase === "spiel" && R4.koz === 0 && R4.am === 0, "Koz Maça: kein Bieten, ♠ ist Koz");
}

// 5) Ganze Partien mit Bots: keine Regelverstöße, wiederholbar, fremde Karten bleiben verborgen, Wissen stimmt
function spielePartie(modus, stufen, seed, runden, pruefen) {
  const P = new M.Partie({ modus, runden }, seed);
  const zuege = [];
  while (!P.vorbei) {
    const R = P.runde;
    let schutz = 0;
    while (R.phase !== "ende" && schutz++ < 400) {
      const s = R.am, v = M.sicht(R, s);
      if (pruefen) pruefen(R, v);
      const a = M.botZug(v, stufen[s], { mut: 1 }, R.seed + s * 1013);
      zuege.push(a.k + (a.g ?? a.f ?? a.c));
      if (a.k === "gebot") R.bieten(s, a.g); else if (a.k === "koz") R.kozWaehlen(s, a.f); else R.spielen(s, a.c);
    }
    if (R.phase !== "ende") throw new Error("Runde endet nicht");
    P.abschliessen(); P.weiter();
  }
  return { P, zuege };
}
let verdeckt = true, wissenOk = true, verteilOk = true, summeOk = true;
const pruefe = (R, v) => {
  if (JSON.stringify(v).includes('"haende"') || JSON.stringify(v).includes('"start"')) verdeckt = false;
  for (let p = 0; p < 4; p++) if (p !== v.s && v.hand.some(c => R.haende[p].includes(c))) verdeckt = false;
  if (v.phase !== "spiel") return;
  const w = M.wissen(v);
  for (let p = 0; p < 4; p++) for (const c of R.haende[p]) {
    if (w.leer[p][M.FARBE(c)] || M.WERT(c) > w.maxWert[p][M.FARBE(c)]) wissenOk = false;
  }
  if (v.zuege.length % 7 === 3) {
    const d = M.verteilen(v, w, M.mulberry32(v.zuege.length));
    if (!d || d.some((h, p) => h.length !== R.haende[p].length) || new Set(d.flat()).size !== d.flat().length) verteilOk = false;
  }
};
for (const modus of ["ihaleli", "esli", "kozmaca"]) {
  let ok = true;
  try {
    for (let i = 0; i < (SCHNELL ? 3 : 10); i++) {
      const { P } = spielePartie(modus, [1, 2, 3, 2], 500 + i, 3, pruefe);
      const s = P.verlauf.reduce((x, r) => x.map((y, k) => y + r.punkte[k]), [0, 0, 0, 0]);
      if (JSON.stringify(s) !== JSON.stringify(P.summe)) summeOk = false;
      for (const r of P.verlauf) if (r.stiche.reduce((x, y) => x + y, 0) !== 13) summeOk = false;
    }
  } catch (e) { ok = false; console.log(e); }
  check(ok, `${modus}: ${SCHNELL ? 3 : 10} Partien à 3 Runden ohne Regelverstoß`);
  const x = spielePartie(modus, [4, 3, 2, 5], 4242, 2), y = spielePartie(modus, [4, 3, 2, 5], 4242, 2);
  check(x.zuege.join() === y.zuege.join() && JSON.stringify(x.P.summe) === JSON.stringify(y.P.summe), `${modus}: gleicher Seed ⇒ gleiche Partie (${x.P.summe})`);
}
check(verdeckt, "Die Sicht eines Platzes enthält nie fremde Karten");
check(wissenOk, "Was ein Bot aus den Zügen schließt, stimmt immer mit den echten Karten überein");
check(verteilOk, "Erratene Verteilungen haben die richtigen Kartenzahlen und keine doppelten Karten");
check(summeOk, "Punktesummen und 13 Stiche je Runde stimmen");

// 6) Partie-Ablauf
{
  const P = new M.Partie({ modus: "ihaleli", runden: 2, geber: 1 }, 77);
  check(P.runde.geber === 1 && P.runde.am === 2, "Geber 1 ⇒ Platz 2 beginnt (gegen den Uhrzeigersinn)");
}

// 7) Bot-Stufen: Platz 0 mit Stufe X gegen drei Bots der Stufe 2. Vorteil = Punkte je Runde minus Gegner-Schnitt.
function messen(modus, stufe, n) {
  let vorteil = 0, geboten = 0, erfuellt = 0;
  for (let i = 0; i < n; i++) {
    const R = new M.Runde({ ...M.REGELN, modus }, 1000 + i * 7919, i % 4);
    while (R.phase !== "ende") {
      const s = R.am, a = M.botZug(M.sicht(R, s), s === 0 || (modus === "esli" && s === 2) ? stufe : 2, { mut: 1 }, R.seed + s);
      if (a.k === "gebot") R.bieten(s, a.g); else if (a.k === "koz") R.kozWaehlen(s, a.f); else R.spielen(s, a.c);
    }
    const p = R.punkte;
    vorteil += modus === "esli" ? p[0] - p[1] : p[0] - (p[1] + p[2] + p[3]) / 3;
    if (R.bieter >= 0) { geboten++; const t = modus === "esli" ? R.stiche[R.bieter] + R.stiche[(R.bieter + 2) % 4] : R.stiche[R.bieter]; if (t >= R.gebot) erfuellt++; }
  }
  return { vorteil: vorteil / n, quote: geboten ? erfuellt / geboten : 1 };
}
const N = SCHNELL ? 60 : 200;
const t0 = Date.now();
const m1 = messen("ihaleli", 1, N), m3 = messen("ihaleli", 3, N), m5 = messen("ihaleli", 5, N);
console.log(`     İhaleli, ${N} Runden gegen Stufe 2: Stufe 1 ${m1.vorteil.toFixed(2)}, Stufe 3 ${m3.vorteil.toFixed(2)}, Stufe 5 ${m5.vorteil.toFixed(2)} Punkte Vorteil je Runde`);
console.log(`     Gebote erfüllt: Stufe 1 ${(m1.quote * 100).toFixed(0)} %, Stufe 3 ${(m3.quote * 100).toFixed(0)} %, Stufe 5 ${(m5.quote * 100).toFixed(0)} %`);
check(m1.vorteil < m3.vorteil && m3.vorteil < m5.vorteil + 0.3 && m5.vorteil > 0.3, "Höhere Stufe spielt besser (İhaleli)");
const e5 = messen("esli", 5, N);
console.log(`     Eşli, Team Stufe 5 gegen Team Stufe 2: ${e5.vorteil.toFixed(2)} Punkte Vorteil je Runde, Gebote erfüllt ${(e5.quote * 100).toFixed(0)} %`);
check(e5.vorteil > 0.3, "Stufe 5 ist auch bei Eşli stärker");
check(m5.quote > 0.55 && e5.quote > 0.55, "Bots bieten vernünftig (über 55 % der Gebote erfüllt)");
console.log(`     Messung: ${((Date.now() - t0) / 1000).toFixed(1)} s`);

console.log(failed ? `\n${failed} Fehler` : "\nAlle Prüfungen bestanden");
process.exit(failed ? 1 : 0);
