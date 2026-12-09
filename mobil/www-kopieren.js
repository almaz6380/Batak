// Kopiert die Spieldateien aus dem Repo-Root nach mobil/www (landen im App-Paket, offline spielbar),
// hängt Capacitor und die Werbe-IDs an und trägt die AdMob-App-ID in Android-Manifest und iOS-Info.plist ein.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), ZIEL = path.join(__dirname, "www");
const W = JSON.parse(fs.readFileSync(path.join(__dirname, "werbung.json"), "utf8"));
fs.rmSync(ZIEL, { recursive: true, force: true });
for (const d of ["index.html", "manifest.webmanifest", "datenschutz.html", "impressum.html", "icons", "bilder"])
  fs.cpSync(path.join(ROOT, d), path.join(ZIEL, d), { recursive: true });
fs.copyFileSync(require.resolve("@capacitor/core/dist/capacitor.js"), path.join(ZIEL, "capacitor.js"));
fs.writeFileSync(path.join(ZIEL, "werbung.js"), "window.WERBUNG = " + JSON.stringify({ test: !!W.test, android: { appStart: W.android.appStart, praemie: W.android.praemie }, ios: { appStart: W.ios.appStart, praemie: W.ios.praemie } }) + ";\n");
const html = path.join(ZIEL, "index.html"), h = fs.readFileSync(html, "utf8");
if (!h.includes("</head>")) throw new Error("index.html ohne </head>");
// Android: Capacitor meldet die Ränder (Statusleiste, Gestenleiste) als --safe-area-inset-*; iOS nutzt weiter env()
const mitRand = h.replace(/env\(safe-area-inset-(top|bottom|left|right)\s*,\s*0(?:px)?\)/g, "var(--safe-area-inset-$1, env(safe-area-inset-$1, 0px))");
fs.writeFileSync(html, mitRand.replace("</head>", '<script src="capacitor.js"></script><script src="werbung.js"></script>\n</head>'));
// AdMob-App-ID in die nativen Projekte
const ersetze = (datei, re, neu) => {
  if (!fs.existsSync(datei)) return;
  const alt = fs.readFileSync(datei, "utf8"); if (!re.test(alt)) throw new Error("Platzhalter fehlt in " + datei);
  fs.writeFileSync(datei, alt.replace(re, neu));
};
ersetze(path.join(__dirname, "android/app/src/main/AndroidManifest.xml"),
  /(android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"\s+android:value=")[^"]*(")/, `$1${W.android.app}$2`);
ersetze(path.join(__dirname, "ios/App/App/Info.plist"),
  /(<key>GADApplicationIdentifier<\/key>\s*<string>)[^<]*(<\/string>)/, `$1${W.ios.app}$2`);
console.log("www bereit" + (W.test ? " (Test-Werbung)" : ""));
