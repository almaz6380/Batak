# CLAUDE.md – „Kahvehane Batak“ (Repo `almaz6380/Batak`)

Veröffentlicht über GitHub Pages aus `main`, Ordner `/`: **https://almaz6380.github.io/Batak/** und (für die
Store-Apps) über Cloudflare: **https://kahvehane-batak.pages.dev** (`werkzeug/pages-deploy.sh`).
Herkunft: Repo `almaz6380/brainstorm`, Ordner `batak/`. Hier im Repo-Root weiterbauen, nicht neu schreiben.

**Lies zu Beginn einer neuen Sitzung zuerst [`UEBERGABE.md`](UEBERGABE.md):** Stand, Entscheidungen, nächste Schritte.

Der User ist kein Programmierer, schreibt kurz auf Deutsch und arbeitet **am Handy**. Antworten auf Deutsch, ohne
Fachbegriffe. Immer ehrlich sagen, was nur simuliert geprüft ist und was auf echten Handys.

## Feste Regeln
- **Eine Datei:** Das ganze Spiel bleibt in `index.html`. Kein Build-Tool, keine Frameworks, keine fremde Bibliothek.
- **Keine Kosten, kein Echtgeld. Werbung nur in den Store-Apps** (AdMob): App-Start-Werbung nur nach ≥ 4 Std. Pause
  (nie beim ersten Start, nie nach dem Einwilligungs-Fenster, nie online, höchstens alle 4 Std.) und freiwilliges
  Belohnungs-Video: 3 Trainer-Tipps je Partie gratis, danach Video → Trainer bis Partie-Ende (ohne Video geschenkt,
  online ohne Grenze). Keine Werbung nach der Partie, kein Banner. Die Web-Version bleibt werbefrei.
  Einziger Server: eigener Cloudflare-Worker `kahvebatak`
  (`server/`, Gratisstufe). Fremde Cloudflare-Projekte des Users (Worker `plattform-production`, vorhandene D1/KV)
  **nicht anfassen**. Schlüssel (Android-Upload-Key) nie ins Repo und nie in Cloudflare.
- **Wiederholbar:** Zwischen `/* SIM-START` und `/* SIM-END */` kein `Math.random()`, kein `Date`, kein DOM.
  Nur `mulberry32`. `tests/sim.test.js` liest genau diesen Block und prüft das. Marker stehen lassen.
- **Ehrlich verdeckt:** Bots und Gäste bekommen nur `sicht(runde, platz)` – nie fremde Karten. Ein Gast bekommt
  die ganze Runde (`rueck`) erst, wenn sie vorbei ist. `online.test.js` prüft das.
- **Eigenes Spiel:** Figuren, Sprüche und Symbol sind eigene Zeichnungen. Nichts aus anderen Batak-Apps übernehmen.
  Batak selbst ist ein traditionelles Spiel. **Karten = klassisches Pokerblatt** (Wunsch des Users): Zahlen, Asse,
  Ecken, Rückseite selbst gezeichnet (`kartenSvg`, Symbole `#f0`–`#f3`); Bube/Dame/König aus dem gemeinfreien
  Blatt von Adrian Kennard (CC0, `bilder/karten/`, Herkunft in `LIZENZ.txt`). Die gemalten Bilder (Startbild,
  Emblem/App-Symbol, Symbole, Holz/Filz/Messing, Deko, 7 Porträts) hat der User mit Gemini erstellt (Aufträge:
  https://claude.ai/artifact/1ib8eCE72tAzR2CFWzRX7M); aufbereitet mit `werkzeug/bilder-aufbereiten.py`.
  Porträts liegen über der SVG-Zeichnung `gezeichnet()` (Rückfall, wenn ein Bild fehlt). Emojis in Texten werden
  beim Anzeigen durch `ikonen()` zu Symbolen (`IKONEN`); geteilte Texte behalten die Emojis.
- **Jeder sichtbare Text läuft über `t("schluessel", { platzhalter })`** – nie fest im Code oder HTML. Texte stehen
  im Block `/* SPRACHEN-START */ … /* SPRACHEN-END */` (`SPRACHEN`, `TEXTE`). Deutsch (`TEXTE.de`) ist die Vorlage;
  jeder neue Schlüssel kommt in **alle 12 Sprachen** (`tests/sprachen.test.js` prüft Schlüssel, Platzhalter, HTML).
  Im HTML: `data-t` (Text), `data-th` (mit `<b>`), `data-tp` (Platzhalter), `data-ta` (aria-label);
  `wendeSpracheAn()` füllt sie. Keine Mehrzahl-Formen mit Zahlen bauen (z. B. „Stiche: 3“ statt „3 Stiche“),
  `{name}`-Sätze geschlechtsneutral. Zahlen über `zahl()`, Datum über `datumText()`, Karten im Text über `karteT()`.
- Spielwörter Koz, İhale, Pas, batar und die Namen İhaleli, Eşli, Koz Maça bleiben in allen Sprachen.
  Figuren-Namen bleiben türkisch; Titel und Sprüche stehen je Sprache in `TEXTE.xx.figuren`.
- Deutsch für Kommentare und Commits.
- Handy zuerst, Hochformat. `localStorage` (Präfix `bt_`) immer in try/catch. Netz-Präfix `kahvebatak-v3-`
  (bei unverträglichen Änderungen am Online-Protokoll hochzählen; v3: eigener Server statt PeerJS).
- **Pflicht für die Stores:** Namen-Filter (`server/src/namen.js`), Blockieren, Melden, Profil löschen, kein freier
  Chat, Datenschutz in `datenschutz.html` (Kontakt 63almaz80@gmail.com, vom User so gewünscht).

## Dateien
| Datei | Inhalt |
| --- | --- |
| `index.html` | Das ganze Spiel |
| `manifest.webmanifest`, `sw.js`, `icons/` | Installierbare Web-App, offline gegen den Computer |
| `bilder/karten/` | Bube, Dame, König (SVG, gemeinfrei) – im Service-Worker vorgemerkt |
| `bilder/start.webp`, `bilder/ui/`, `bilder/tisch/`, `bilder/figuren/` | Gemalte Bilder (Gemini, vom User) – alle im Service-Worker |
| `werkzeug/bilder-aufbereiten.py` | Macht aus den Gemini-Rohbildern WebP-Dateien und App-Symbole (`python3 -I … <rohordner> .`) |
| `tests/sprachen.test.js` | Alle Sprachen vollständig, gleiche Platzhalter, jeder benutzte Schlüssel vorhanden, keine festen deutschen Texte |
| `tests/sim.test.js` | Regeln, Wertung, Bieten, Wiederholbarkeit, Bot-Wissen, Bot-Stufen (Argument `schnell` = weniger Partien) |
| `tests/ui.test.js` | Simuliertes iPhone: Menü, Bieten, Koz, Antippen, Trainer, Rückblick, alle Spielarten, Tages-Blatt, Offline, jede Sprache, Handy-Sprache |
| `tests/online.test.js` | Gastgeber + 2 Gäste (einer auf Türkisch) + 1 Computer; `local` (ohne Internet) oder `server` (lokaler Worker auf 8787) |
| `tests/extras.test.js` | Version 1.1: WellApps-Liste (Android/iPhone), Statistik, Teilen-Belohnung, Gesichtsausdrücke, Tages-Rangliste, Meldungen bearbeiten (lokaler Worker mit `--var ADMIN_TEST:1`) |
| `get.html` | Teilen-Link: iPhone → App Store, Android → Google Play, sonst Knöpfe |
| `bilder/wellapps/` | Symbole für „Mehr von WellApps“ (Liste in allen Apps gleich, Quelle `Tagebuch/docs/wellapps-liste.json`) |
| `werkzeug/stimmung-auftraege.md` | Gemini-Aufträge für die Gesichtsausdrücke (12 Bilder) |
| `tests/freunde.test.js` | Freunde per Code, Einladen, „spielt gerade“, Schnelles Spiel mit Fremden, Blockieren/Melden, Namen-Filter, `?freund=`, Profil löschen (lokaler Worker) |
| `datenschutz.html` | Datenschutzerklärung de + en (Link in App und Stores): Verantwortlicher, Drittland (Cloudflare, Google), Fristen, Rechte, Beschwerde bei der DSB |
| `impressum.html` | Impressum nach § 5 ECG de + en (Angaben wie WELLbooked, E-Mail 63almaz80@gmail.com); verlinkt im Regeln-Fenster, unter „Mit Freunden“ und in der Datenschutzerklärung |
| `server/` | Cloudflare-Worker `kahvebatak`: Durable Objects `Tisch` (Vermittler Gastgeber ↔ Gäste) und `Zentrale` (Profile, Freunde, Einladungen, Schnelles Spiel, Blockieren, Melden, Löschen; SQLite; Methode `aufraeumen()` für den Cron). Liefert auch die App aus (`src/app.gen.js`, erzeugt von `werkzeug/app-in-worker.js`). Test: `server/test.js` |
| `pages/` | Cloudflare-Pages-Projekt `kahvehane-batak`: `_worker.js` reicht alles an den Worker weiter (`assetlinks.json` stammt von der alten TWA-App, ungenutzt) |
| `werkzeug/pages-deploy.sh` | Worker + Pages veröffentlichen (Uploads von Dateien scheitern am Proxy, darum steckt die App im Worker) |
| `werkzeug/store-fotos.js` | Store-Bildschirmfotos (Play, iPhone 6,9″/6,5″; Sprachen und Größen als Argumente) |
| `mobil/` | Store-Apps iPhone + Android (Capacitor 8.6.2, Spieldateien im Paket, AdMob 8.4.2, `@capacitor/app` für die Zurück-Taste). `mobil/werbung.json` = AdMob-IDs je Plattform: `app`, `appStart`, `praemie` (`test: true` = Googles Test-IDs); `www-kopieren.js` kopiert die Spieldateien nach `www/`, legt `capacitor.js` + `werbung.js` dazu und schreibt die App-ID ins Android-Manifest und die iOS-Info.plist |
| `.github/workflows/ios.yml` | iPhone-Bau, Signatur (Zertifikat + Profil wie planeten) und Upload auf GitHub-Mac (bei Push unter `mobil/`); Protokoll im Zweig `ios-protokoll` |
| `store/`, `.github/workflows/store.yml`, `werkzeug/store-auftrag.sh` | Store-Inhalte (Texte de/en/tr, Bilder) und Pflege über die Play- und App-Store-Connect-API: `store/auftrag.txt` ändern + pushen, Protokoll im Zweig `store-protokoll`. Skripte `werkzeug/play-upload.py`, `asc.py`, `profil-holen.py` (aus planeten) |
| `werkzeug/app-bilder.py` | App-Symbole und Startbilder für iPhone und Android (`python3 -I werkzeug/app-bilder.py <roh> mobil`) |
| `tests/werbung.test.js` | Nachgebautes Capacitor/AdMob: Einwilligung → (iPhone: Tracking-Frage) → Start → Video vorladen, App-Start-Werbung (4-Std.-Regeln), Trainer-Grenze + Belohnung, Werbe-Einstellungen, Zurück-Taste, Browser ohne Werbung |
| `android/` | Alte TWA-App (Bubblewrap) – ersetzt durch `mobil/android`, ungenutzt |
| `tests/screenshots/` | Bilder aus den Tests – nach Änderungen an der Oberfläche ansehen |

## Datenschutz (seit 09.12.2026)
- **Claude liest keine Profile, Meldungen oder Spielernamen aus der Produktion** (keine Abfragen an die Zentrale,
  keine Auswertung echter Daten). Geprüft wird nur lokal gegen `wrangler dev`.
- **Cron** (`server/wrangler.toml` `[triggers]`, täglich 03:17 UTC) → `scheduled()` → `Zentrale.aufraeumen()`:
  löscht Profile ohne Anmeldung seit 12 Monaten (`gesehen`, gerade verbundene bleiben) samt Freundschaften,
  Blockierungen und Meldungen von und über sie, und alle Meldungen älter als 180 Tage. Fristen stehen als
  `PROFIL_INAKTIV`/`MELDUNG_FRIST` oben in `server/src/index.js` und müssen zu `datenschutz.html` passen.
  Lokal testen: `npx wrangler dev --port 8787 --test-scheduled`, dann `curl "localhost:8787/__scheduled?cron=17+3+*+*+*"`.
- **Profil löschen** entfernt auch Meldungen *über* das Profil, Ranglisten-Einträge und Sperrvermerk (`entferne()`).
- **Meldungen bearbeiten** (seit 1.1): nur Profile, deren Freundescode in der Cloudflare-Variable `ADMIN_CODES` steht
  (Secret, nie im Repo). Tages-Rangliste: Tabelle `tagwertung`, gelöscht nach 30 Tagen (`TAGWERTUNG_FRIST`).
- **Limits**: höchstens 5 neue Profile pro Stunde je IP (nur Prüfsumme der IP an der Verbindung, Zähler im
  Arbeitsspeicher, nie in SQLite; lokal 127.0.0.1 ausgenommen) und 20 Meldungen pro Tag je Profil (aus der
  Tabelle `meldung` gezählt). Antwort `{ k: "fehler", f: "zuviel" }`, Text `zuViel`.
- Werbung: Gerätezugriff nur mit Einwilligung (§ 165 Abs. 3 TKG 2021), ohne Einwilligung nur Googles „Limited Ads“.
- Neue Datenflüsse immer in `datenschutz.html` (de + en) nachtragen, Store-Formulare (Datensicherheit,
  App-Datenschutz) prüfen.

## Aufbau von `index.html`
| Baustein | Aufgabe |
| --- | --- |
| `erlaubt`, `stichSieger`, `wertung`, `geboteMoeglich` | Regeln (SIM-Block). Karte = 0…51, Farbe = c/13 (♠♥♦♣), Wert = c%13 |
| `Runde` | Geben (Seed), `bieten`, `kozWaehlen`, `spielen`; Phasen `bieten → koz → spiel → ende` |
| `Partie` | Mehrere Runden, Geber wandert, `abschliessen`, `weiter`, `sieger` |
| `sicht(R, s)` | Was Platz s wissen darf |
| `faustregel`, `ausspielen` | Schnelle Spielregeln für das Durchspielen |
| `wissen`, `verteilen`, `bewerten`, `schaetzen` | Bot-Denken: Schlüsse aus Zügen, erratene Verteilungen, Züge bewerten, Stiche schätzen |
| `botZug(v, stufe, charakter, seed)` | Entscheidung für Bieten, Koz und Karte |
| `SPRACHEN`, `TEXTE`, `t`, `figurText` | Alle Texte in 12 Sprachen; `sprache` = gewählt, `?sprache=xx` oder Handy-Sprache |
| `CHARAKTERE`, `gesicht` | Figuren (Bietfreude `mut`, `sprung`), SVG-Gesichter; `sage`/`spruchText` = Sprechblasen |
| `neuesSpiel`, `schritt`, `handle`, `aktion` | Ablauf lokal und beim Gastgeber; `aktion` = Eingabe des eigenen Spielers |
| `ansicht(platz)` | Sicht + Namen, Punkte, Sprüche; wird angezeigt und an Gäste geschickt |
| `render`, `zeichne…` | Anzeige (DOM): Tisch, Hand, Stich, Blasen, Bieten, Koz, Rundenende, Tafel, Rückblick |
| `tippErklaeren`, `merkeBewertung`, `trainerRechnen` | Trainer und Bewertung für den Rückblick |
| `starteTag`, `teileTag` | Tages-Blatt (Seed aus Datum, nur erster Versuch zählt, Speicher `bt_tag_JJJJ-MM-TT`) |
| `verbindung`, `host…`, `gast…` | Online: WebSocket zum `Tisch`; Gastgeber rechnet, Nachrichten `hallo`, `aktion`, `lobby`, `stand`, `weiter`, `bye` |
| `Z`, `zVerbinden`, `zFrag`, `zeichneOnline`, `zSuche`, `zEinladen`, `eroeffne`, `beitreten` | Zentrale: Profil (Speicher `bt_profil`), Freunde, Einladungen, Schnelles Spiel |
| `window.BT` | Für Tests: `info()`, `app`, `spiel`, `Partie`, `Runde`, `botZug`, … |

Schalter: `?start`, `?auto` (Computer spielt für dich), `?tempo=8`, `?modus=ihaleli|esli|kozmaca`, `?stufe=1…5`,
`?runden=`, `?seed=`, `?tag` bzw. `?tag=JJJJ-MM-TT`, `?join=CODE`, `?freund=CODE`, `?net=local`, `?api=ws://…/api/v3`, `?sprache=de|tr|en|ar|fa|ku|fr|es|it|nl|pl|ru`.

## Bot-Stufen (`STUFEN`)
| Stufe | Menü | Durchgespielte Verteilungen je Zug | Zufallszüge | Unschärfe beim Bieten |
| --- | --- | --- | --- | --- |
| 1 | Neuling | 0 (nur Faustregeln) | 35 % | ±1,6 Stiche |
| 2 | Locker | 0 | 8 % | ±1,0 |
| 3 | Normal | 10 | – | ±0,6 |
| 4 | Stark | 24 | – | ±0,3 |
| 5 | Meister | 48 | – | – |
Trainer: 50 Verteilungen. **Gemessen** (`sim.test.js`, 200 Runden İhaleli, Platz 0 gegen drei Bots der Stufe 2,
Vorteil = Punkte je Runde minus Gegner-Schnitt): Stufe 1 −0,32, Stufe 3 +0,55, Stufe 5 +0,82. Gebote erfüllt
rund 80 %. Eşli, Team Stufe 5 gegen Team Stufe 2: +1,8. **Ob die Stufen für Menschen passen, ist ungeprüft.**

## Arbeitsweise
- Vor jedem Commit im Repo-Root:
  ```bash
  node tests/sim.test.js
  node tests/sprachen.test.js
  python3 -m http.server 8766 &
  node tests/ui.test.js
  node tests/online.test.js local
  ```
  Nach Änderungen am Netz-Code oder Server zusätzlich (Worker lokal):
  ```bash
  node werkzeug/app-in-worker.js
  (cd server && npm install && npx wrangler dev --port 8787) &
  node server/test.js http://localhost:8787
  curl "localhost:8787/__scheduled?cron=17+3+*+*+*"   # Cron (nur mit wrangler dev --test-scheduled)
  node tests/online.test.js server
  node tests/freunde.test.js
  ```
- Veröffentlichen auf Cloudflare: `werkzeug/pages-deploy.sh` (braucht `CLOUDFLARE_ACCOUNT_ID`; das Token setzt der
  Proxy ein, `CLOUDFLARE_API_TOKEN=dummy`). Nach jeder Änderung an der App beides: push auf `main` **und** deploy.
- **Android auf GitHub:** Workflow „Android“ (Run workflow, `upload` an = Play-Produktion an alle), Schlüssel aus den
  Secrets `BATAK_KEYSTORE_*` (seit 15.12.2026, neuer Upload-Schlüssel). Lokal wie folgt:
- Android-Paket: `cd mobil && npm ci && node www-kopieren.js && npx cap sync android`, dann in `mobil/android`
  `./gradlew bundleRelease` (JDK 21, Android-SDK platform 36). Signiert wird über `mobil/android/keystore.properties`
  (nie ins Repo; Upload-Schlüssel hat der User). `versionCode` in `mobil/android/app/build.gradle` bei jedem Upload hochzählen.
- Nach Änderungen an `index.html` auch die Store-Apps neu bauen (sie enthalten eine Kopie).
- Bei Änderungen an `sw.js` oder an den gespeicherten Dateien `VERSION` in `sw.js` hochzählen.
- Wer an `STUFEN`, `faustregel` oder `botZug` dreht: Messwerte vorher/nachher vergleichen und hier eintragen.
- Nach grünen Tests auf `main` pushen; Pages liefert `main` aus. Danach prüfen, dass beide Links antworten.
- Nach jeder größeren Änderung `UEBERGABE.md` nachführen.
- **Neue Sprache:** Eintrag in `SPRACHEN` (Kürzel, Eigenname, ggf. `rtl: true`), `TEXTE.xx` mit allen Schlüsseln
  von `TEXTE.de` samt `figuren`; in `sprachen.test.js` und `ui.test.js` die erwartete Anzahl (12) anpassen.
