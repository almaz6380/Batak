// Prüft den Online-Server: Tisch-Vermittlung, Profile, Freunde, Einladung, Schnelles Spiel, Blockieren, Namen-Filter, Löschen.
// Aufruf: lokal  (cd server && npx wrangler dev --port 8787)  dann  node server/test.js http://localhost:8787
//         echt   node server/test.js https://kahvebatak.<konto>.workers.dev
"use strict";
const BASIS = (process.argv[2] || "http://localhost:8787").replace(/^http/, "ws") + "/api/v3";
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "OK  " : "FAIL"} ${msg}`); if (!ok) failed++; };
const warte = ms => new Promise(r => setTimeout(r, ms));

function verbinde(pfad) {
  const ws = new WebSocket(BASIS + pfad), post = [], warter = [];
  let r = 0;
  ws.onmessage = e => {
    if (e.data === "pong") return;
    const m = JSON.parse(e.data);
    const i = warter.findIndex(w => w.f(m));
    if (i >= 0) warter.splice(i, 1)[0].res(m); else post.push(m);
  };
  const auf = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const wartAuf = (f, ms = 15000) => {
    const i = post.findIndex(f);
    if (i >= 0) return Promise.resolve(post.splice(i, 1)[0]);
    return new Promise((res, rej) => { const w = { f, res }; warter.push(w); setTimeout(() => { const k = warter.indexOf(w); if (k >= 0) { warter.splice(k, 1); rej(new Error("Zeit um")); } }, ms); });
  };
  const frag = async m => { const id = ++r; ws.send(JSON.stringify({ ...m, r: id })); return wartAuf(x => x.r === id); };
  return { ws, auf, post, wartAuf, frag, send: m => ws.send(JSON.stringify(m)), zu: () => ws.close() };
}

(async () => {
  // Tisch
  const code = String(1000 + Math.floor(Math.random() * 8999));
  const h = verbinde(`/tisch/${code}?rolle=host`); await h.auf;
  check((await h.wartAuf(m => m.sys)).sys === "bereit", "Tisch: Gastgeber bereit");
  const h2 = verbinde(`/tisch/${code}?rolle=host`); await h2.auf;
  check((await h2.wartAuf(m => m.sys)).sys === "vergeben", "Tisch: zweiter Gastgeber mit gleichem Code abgelehnt");
  const leer = verbinde(`/tisch/X${code}?rolle=gast`); await leer.auf;
  check((await leer.wartAuf(m => m.sys)).sys === "keinHost", "Tisch: Gast ohne Gastgeber bekommt „kein Spiel“");
  const g = [];
  for (let i = 0; i < 3; i++) { const x = verbinde(`/tisch/${code}?rolle=gast`); await x.auf; await x.wartAuf(m => m.sys === "offen"); g.push(x); }
  const ids = []; for (let i = 0; i < 3; i++) ids.push((await h.wartAuf(m => m.sys === "dazu")).id);
  check(ids.length === 3 && new Set(ids).size === 3, "Tisch: drei Gäste kommen an");
  const g4 = verbinde(`/tisch/${code}?rolle=gast`); await g4.auf;
  check((await g4.wartAuf(m => m.sys)).sys === "voll", "Tisch: vierter Gast abgelehnt (voll)");
  g[0].send({ m: { k: "hallo", name: "A" } });
  const n = await h.wartAuf(m => m.sys === "n");
  check(n.id === ids[0] && n.m.name === "A", "Tisch: Gast → Gastgeber");
  h.send({ an: ids[1], m: { k: "stand", x: 1 } });
  check((await g[1].wartAuf(m => m.sys === "n")).m.x === 1, "Tisch: Gastgeber → bestimmter Gast");
  g[2].zu();
  check((await h.wartAuf(m => m.sys === "weg")).id === ids[2], "Tisch: Gast geht, Gastgeber erfährt es");
  const spaet = verbinde(`/tisch/W${code}?rolle=gast&warte=1`); await spaet.auf; await warte(300);
  const spaetHost = verbinde(`/tisch/W${code}?rolle=host`); await spaetHost.auf;
  check(!!(await spaetHost.wartAuf(m => m.sys === "dazu")) && !!(await spaet.wartAuf(m => m.sys === "offen")), "Tisch: wartender Gast wird verbunden, sobald der Gastgeber kommt");
  h.zu();
  check(!!(await g[0].wartAuf(m => m.sys === "zu")), "Tisch: Gastgeber geht, Gäste erfahren es");
  for (const x of [h2, leer, g4, spaet, spaetHost, ...g]) try { x.zu(); } catch {}

  // Zentrale
  const a = verbinde("/zentrale"), b = verbinde("/zentrale"), c = verbinde("/zentrale");
  await Promise.all([a.auf, b.auf, c.auf]);
  check((await a.frag({ k: "neu", name: "Arschloch" })).f === "name", "Namen-Filter lehnt Beleidigung ab");
  check((await a.frag({ k: "neu", name: "f.u.c.k" })).f === "name", "Namen-Filter erkennt getrennte Buchstaben");
  check((await a.frag({ k: "neu", name: "Hasan Kassandra" })).k === "profil", "Namen-Filter lässt normale Namen durch") ;
  const pa = (await a.frag({ k: "anmelden", id: "x", geheim: "y" }));
  check(pa.f === "unbekannt", "Falsche Anmeldung abgelehnt");
  const pb = await b.frag({ k: "neu", name: "Berk" }), pc = await c.frag({ k: "neu", name: "Cem" });
  check(pb.geheim && /^[A-Z2-9]{6}$/.test(pb.code), `Profil mit Freundescode ${pb.code}`);
  // a hat sich oben schon angelegt; Profil aus der Antwort holen
  a.zu(); const a2 = verbinde("/zentrale"); await a2.auf;
  check((await a2.frag({ k: "neu", name: "Ayla" })).k === "profil", "Zweites Profil");
  const pa2 = await a2.frag({ k: "name", name: "Ayla K" });
  check(pa2.name === "Ayla K", "Name ändern");
  check((await a2.frag({ k: "freundDazu", code: pb.code.toLowerCase() })).k === "ok", "Freund per Code hinzufügen (klein geschrieben geht auch)");
  const fl = await b.wartAuf(m => m.k === "freunde" && m.liste.length === 1);
  check(fl.liste[0].name === "Ayla K" && fl.liste[0].zustand === "online", "Freund sieht mich in seiner Liste als online");
  check((await a2.frag({ k: "freundDazu", code: "ZZZZZZ" })).f === "code", "Falscher Code wird gemeldet");
  b.send({ k: "status", spielt: true });
  check(!!(await a2.wartAuf(m => m.k === "freunde" && m.liste[0] && m.liste[0].zustand === "spielt")), "Freund „spielt gerade“");
  const aId = fl.liste[0].id;
  const ein = await b.frag({ k: "einladen", id: aId, tisch: "4711", modus: "esli" });
  const e = await a2.wartAuf(m => m.k === "einladung");
  check(ein.online && e.von.name === "Berk" && e.tisch === "4711" && e.modus === "esli", "Einladung kommt beim Freund an");
  check((await c.frag({ k: "einladen", id: aId, tisch: "4711" })).f === "code", "Nur Freunde dürfen einladen");
  // Wiederanmelden mit Geheimnis
  b.zu(); await warte(300);
  check(!!(await a2.wartAuf(m => m.k === "freunde" && m.liste[0] && m.liste[0].zustand === "aus")), "Freund geht offline");
  const b2 = verbinde("/zentrale"); await b2.auf;
  const wieder = await b2.frag({ k: "anmelden", id: pb.id, geheim: pb.geheim });
  check(wieder.k === "profil" && wieder.code === pb.code && !wieder.geheim, "Wieder anmelden mit gespeichertem Profil");
  // Schnelles Spiel
  const t0 = Date.now();
  await Promise.all([a2.frag({ k: "suche", modus: "kozmaca" }), b2.frag({ k: "suche", modus: "kozmaca" })]);
  const [ga, gb] = await Promise.all([a2.wartAuf(m => m.k === "gefunden", 30000), b2.wartAuf(m => m.k === "gefunden", 30000)]);
  check(ga.tisch === gb.tisch && [ga.rolle, gb.rolle].sort().join() === "gast,host" && ga.modus === "kozmaca",
    `Schnelles Spiel: zwei Fremde am selben Tisch nach ${Math.round((Date.now() - t0) / 1000)} s`);
  // Blockieren: danach nicht mehr zusammen
  check((await a2.frag({ k: "blockieren", id: pc.id })).k === "ok", "Spieler blockieren");
  check((await a2.frag({ k: "melden", id: pc.id, grund: "name" })).k === "ok", "Spieler melden");
  let mehr; for (let i = 1; i < 20; i++) mehr = await a2.frag({ k: "melden", id: pc.id, grund: "name" });
  check(mehr.k === "ok" && (await a2.frag({ k: "melden", id: pc.id, grund: "name" })).f === "zuviel", "Höchstens 20 Meldungen pro Tag und Profil");
  await Promise.all([a2.frag({ k: "suche", modus: "ihaleli" }), c.frag({ k: "suche", modus: "ihaleli" })]);
  let zusammen = false; a2.wartAuf(m => m.k === "gefunden", 20000).then(() => { zusammen = true; }).catch(() => {});
  await warte(17000);
  check(!zusammen, "Blockierte Spieler kommen nicht an einen Tisch");
  await a2.frag({ k: "sucheAbbrechen" }); await c.frag({ k: "sucheAbbrechen" });
  // Tages-Rangliste
  const heute = new Date().toISOString().slice(0, 10);
  check((await a2.frag({ k: "tagErgebnis", datum: heute, punkte: 7, stiche: 7 })).k === "ok", "Tages-Blatt: Ergebnis eintragen");
  check((await b2.frag({ k: "tagErgebnis", datum: heute, punkte: -5, stiche: 2 })).k === "ok", "Tages-Blatt: zweites Ergebnis");
  await a2.frag({ k: "tagErgebnis", datum: heute, punkte: 13, stiche: 13 });
  check((await a2.frag({ k: "tagErgebnis", datum: heute, punkte: 40, stiche: 7 })).f === "daten", "Tages-Blatt: unmögliche Punkte abgelehnt");
  check((await a2.frag({ k: "tagErgebnis", datum: "2020-01-01", punkte: 1, stiche: 1 })).f === "daten", "Tages-Blatt: altes Datum abgelehnt");
  const rl = await b2.frag({ k: "tagListe", datum: heute });
  const aZeile = rl.liste.find(x => x.name === "Ayla K");
  check(aZeile && aZeile.punkte === 7 && rl.liste.indexOf(aZeile) < rl.liste.findIndex(x => x.ich) && rl.ich && rl.ich.punkte === -5,
    "Tages-Blatt: Rangliste sortiert, nur der erste Versuch zählt, eigener Platz");
  check(!(await c.frag({ k: "tagListe", datum: heute })).liste.some(x => x.name === "Ayla K"), "Tages-Blatt: Blockierte sehen sich nicht");
  // Meldungen bearbeiten (nur Verwalter; lokal mit --var ADMIN_TEST:1)
  check((await b2.frag({ k: "admMeldungen" })).f === "recht", "Meldungen: nur für Verwalter");
  const adm = await b2.frag({ k: "testAdmin" });
  if (adm.admin) {
    const ml = await b2.frag({ k: "admMeldungen" });
    const eintrag = ml.liste.find(x => x.id === pc.id);
    check(eintrag && eintrag.n === 20 && eintrag.melder === 1 && eintrag.name === "Cem", "Meldungen: Liste mit Anzahl und Name");
    check((await b2.frag({ k: "admName", id: pc.id })).k === "ok", "Meldungen: Namen zurücksetzen");
    const neuName = await c.wartAuf(m => m.k === "profil");
    check(/^Batak [A-Z2-9]{4}$/.test(neuName.name), `Meldungen: Spieler heißt jetzt ${neuName.name}`);
    check(!(await b2.frag({ k: "admMeldungen" })).liste.some(x => x.id === pc.id), "Meldungen: erledigt verschwindet aus der Liste");
    await a2.frag({ k: "melden", id: pc.id, grund: "name" }).catch(() => {});
    check((await b2.frag({ k: "admSperren", id: pc.id })).k === "ok", "Meldungen: Spieler sperren");
    check(!!(await c.wartAuf(m => m.k === "gesperrt")), "Gesperrter wird abgemeldet");
    const c2 = verbinde("/zentrale"); await c2.auf;
    check((await c2.frag({ k: "anmelden", id: pc.id, geheim: pc.geheim })).f === "gesperrt", "Gesperrter kann sich nicht mehr anmelden");
    c2.zu();
  } else console.log("INFO Verwalter-Prüfung übersprungen (Server ohne ADMIN_TEST)");
  // Löschen
  const weg = await b2.frag({ k: "loeschen" });
  check(weg.k === "geloescht", "Profil löschen");
  const b3 = verbinde("/zentrale"); await b3.auf;
  check((await b3.frag({ k: "anmelden", id: pb.id, geheim: pb.geheim })).f === "unbekannt", "Gelöschtes Profil ist weg");
  check(!!(await a2.wartAuf(m => m.k === "freunde" && m.liste.length === 0)), "Gelöschter verschwindet aus der Freundesliste");
  for (const x of [a2, b3, c]) try { x.zu(); } catch {}
  console.log(failed ? `\n${failed} Fehler` : "\nAlle Prüfungen bestanden");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log("FAIL Abbruch:", e.message); process.exit(1); });
