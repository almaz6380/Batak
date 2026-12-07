// Prüft die Texte aller Sprachen (ohne Browser): gleiche Schlüssel wie Deutsch, gleiche Platzhalter und HTML-Marken,
// jede Figur hat zu jedem Anlass Sprüche, jeder im Code benutzte Schlüssel existiert.
// Aufruf: im Ordner batak  node tests/sprachen.test.js
"use strict";
const fs = require("fs");
const path = require("path");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "OK  " : "FAIL"} ${msg}`); if (!ok) failed++; };

const a = html.indexOf("/* SPRACHEN-START"), b = html.indexOf("/* SPRACHEN-END */");
check(a > 0 && b > a, "Sprachblock gefunden");
const { SPRACHEN, TEXTE } = new Function(html.slice(a, b) + "\nreturn { SPRACHEN, TEXTE };")();

const de = TEXTE.de;
const platzhalter = s => (s.match(/\{\w+\}/g) || []).sort().join(" ");
const marken = s => (s.match(/<\/?\w+>/g) || []).sort().join(" ");
const ANLAESSE = Object.keys(de.figuren.husnu).filter(k => k !== "titel");

check(SPRACHEN.length === 12 && SPRACHEN.every(s => TEXTE[s.k]), `12 Sprachen mit Texten: ${SPRACHEN.map(s => s.k).join(" ")}`);
check(SPRACHEN.filter(s => s.rtl).map(s => s.k).sort().join() === "ar,fa", "Arabisch und Persisch laufen von rechts nach links");

for (const { k } of SPRACHEN) {
  const x = TEXTE[k], fehler = [];
  for (const key of Object.keys(de)) {
    if (key === "figuren") continue;
    const s = x[key];
    if (typeof s !== "string" || !s.trim()) { fehler.push(`fehlt ${key}`); continue; }
    if (platzhalter(s) !== platzhalter(de[key])) fehler.push(`Platzhalter ${key}`);
    if (marken(s) !== marken(de[key])) fehler.push(`HTML ${key}`);
  }
  for (const key of Object.keys(x)) if (!(key in de)) fehler.push(`überzählig ${key}`);
  for (const id of Object.keys(de.figuren)) {
    const f = x.figuren && x.figuren[id];
    if (!f || !f.titel) { fehler.push(`Figur ${id}`); continue; }
    for (const art of ANLAESSE) {
      const l = f[art];
      if (!Array.isArray(l) || !l.length || l.some(s => typeof s !== "string" || !s.trim())) fehler.push(`${id}.${art} leer`);
      else if (art === "biete" ? l.some(s => !s.includes("{g}")) : l.some(s => /\{\w+\}/.test(s))) fehler.push(`${id}.${art} Platzhalter`);
    }
  }
  check(!fehler.length, `${k}: alle ${Object.keys(de).length - 1} Texte und 6 Figuren vollständig ${fehler.slice(0, 6).join(", ")}`);
}

// Jeder Schlüssel, den der Code oder das HTML benutzt, muss es in Deutsch geben
const code = html.slice(b);
const benutzt = new Set();
for (const m of code.matchAll(/\bt\("(\w+)"[,)]/g)) benutzt.add(m[1]);
for (const m of html.matchAll(/data-t[hpa]?="(\w+)"/g)) benutzt.add(m[1]);
for (const m of code.matchAll(/t\(\w+ \? "(\w+)" : "(\w+)"/g)) { benutzt.add(m[1]); benutzt.add(m[2]); }
const unbekannt = [...benutzt].filter(k => !(k in de));
check(benutzt.size > 120 && !unbekannt.length, `Alle ${benutzt.size} im Code benutzten Schlüssel gibt es ${unbekannt.join(", ")}`);
// Zusammengesetzte Schlüssel (geschafft/batar + Du/Ihr/Name, farbe0–3, stufe1–5, grund…)
const zusammen = ["geschafftDu", "geschafftIhr", "geschafftName", "batarDu", "batarIhr", "batarName", "farbe0", "farbe3", "stufe5", "grundEgal"];
check(zusammen.every(k => k in de), "Zusammengesetzte Schlüssel vorhanden");

// Keine deutschen Texte mehr außerhalb des Sprachblocks im Code (Kommentare ausgenommen)
const ohneKommentare = code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
const deutsch = ohneKommentare.match(/["`][^"`\n]*\b(Stich|Gebot|Runde|Karte|nicht|Gastgeber|Spieler)\b[^"`\n]*["`]/g) || [];
check(!deutsch.length, `Keine fest eingebauten deutschen Texte ${deutsch.slice(0, 3).join(" | ")}`);

console.log(failed ? `\n${failed} Fehler` : "\nAlle Prüfungen bestanden");
process.exit(failed ? 1 : 0);
