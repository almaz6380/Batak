# Übergabe – Kahvehane Batak

## Wunsch des Users (7.12.2026)
„Kannst du eine Batak-App bauen und wie kannst du sie besonders machen?“ Gewählt hat der User:
- **Alle drei Spielarten**, im Menü wählbar: İhaleli, Eşli, Koz Maça.
- **Computer und gleich auch online** mit Freunden, freie Plätze füllt der Computer.
- **Besonders:** Kaffeehaus-Gegner mit Charakter, Trainer-Modus, Tages-Blatt für alle, Rückblick nach jeder Runde.

## Umzug (7.12.2026)
Vom Repo `almaz6380/brainstorm` (Ordner `batak/`) in dieses Repo verschoben, damit GitHub Pages es unter
https://almaz6380.github.io/Batak/ ausliefert. Weiter wird hier auf `main` gearbeitet.

## 12 Sprachen (7.12.2026)
Wunsch: „in allen Sprachen“, gewählt: Türkisch, Englisch, Arabisch & Persisch, weitere europäische. Eingebaut:
Deutsch, Türkisch, Englisch, Arabisch, Persisch, Kurdisch (Kurmancî), Französisch, Spanisch, Italienisch,
Niederländisch, Polnisch, Russisch. Automatisch die Handy-Sprache (sonst Englisch), umschaltbar oben rechts im Menü,
gemerkt in `bt_einst.sprache`. Arabisch/Persisch von rechts nach links (Tisch und Karten bleiben gleich).
Deutsch und Englisch habe ich selbst geschrieben, die übrigen zehn haben Hilfs-Agenten übersetzt; Türkisch habe ich
gegengelesen. **Kein Muttersprachler hat die Übersetzungen geprüft** – besonders Kurdisch, Persisch und Arabisch
(Kartenwörter regional unterschiedlich) sollten echte Spieler ansehen. Online-Protokoll auf `kahvebatak-v2-`
hochgezählt: alte und neue App können nicht zusammen spielen.
Nebenbei behoben: Bei Eşli stand nach einem Team-Sieg „Unentschieden“.

## Grafik (7.12.2026)
Wunsch: bessere Grafik für Startbildschirm, Karten, Knöpfe, Tisch und Figuren. Der User erstellt Bilder selbst mit
Gemini; die Aufträge (14 + 2 freiwillige, Stil „warm gemalt, Kaffeehaus am Abend“) stehen auf der privaten Seite
https://claude.ai/artifact/1ib8eCE72tAzR2CFWzRX7M. Er lädt sie über github.com („Add file → Upload files“) ins Repo,
Dateinamen egal. Danach: zuschneiden, grünen Grund freistellen, Gemini-Zeichen unten rechts wegschneiden, als WebP
nach `bilder/`, einbauen (Plan: Startbildschirm, App-Symbol, Symbole statt Emojis, Filz/Holz/Messing, Porträts
statt SVG-Gesichter mit Rückfall), Rohbilder wieder entfernen.
**Erledigt:** Karten sind jetzt ein klassisches Pokerblatt („ganz normale Pokerkarten“) mit großen Ecken.
**Erledigt:** Die 14 Gemini-Bilder hat der User direkt im Chat geschickt (nicht über GitHub); eingebaut: Startbild
(nur beim Öffnen ohne Parameter, Antippen oder 2,6 s), Emblem im Menü und als App-Symbol (auch „maskable“),
12 Symbole statt Emojis, Holz/Filz/Messing, Teeglas/Zucker/Gebetskette am Tisch, 7 Porträts. Neuer Text `antippen`
in allen 12 Sprachen. Rohbilder sind nicht im Repo. Offen/freiwillig: Gesichtsausdrücke (freut sich/ärgert sich).

## Stores, Online-Server, Freunde (7.12.2026)
Wunsch: „mach du alles fertig“ für Google Play und App Store, mit Online-Spiel und Freunden. Der User hat beide
Entwicklerkonten, bei Google keine Testphase nötig.
- **Eigener Server** `server/` (Cloudflare-Worker `kahvebatak`) ersetzt PeerJS: Tische mit 4-stelligem Code,
  Profil ohne Anmeldung (Name + 6-stelliger Freundescode), Freunde (Code oder Link `?freund=`), online/spielt,
  Einladen/Annehmen, Schnelles Spiel mit Fremden (bis 4 Menschen, ab 2 nach 12 s, Rest Bots), Blockieren und
  Melden über die Punktetafel, Namen-Filter (12 Sprachen), Profil löschen. Meldungen liegen nur in der Tabelle
  `meldung` der Zentrale – ansehen nur per Cloudflare (noch keine Oberfläche).
- **Neue Adresse** https://kahvehane-batak.pages.dev (Pages → Worker, `werkzeug/pages-deploy.sh`), dort auch
  `/.well-known/assetlinks.json`. GitHub Pages bleibt parallel und nutzt denselben Server.
- **Android:** `.aab` mit Bubblewrap gebaut (Paket `com.kahvehanebatak.app`, Version 1.0.0 / 1). Upload-Schlüssel
  und Passwort hat der User bekommen (nicht im Repo). **Offen:** Nach dem ersten Upload den SHA-256 des
  „App-Signaturschlüssels“ aus der Play Console in `pages/assetlinks.json` ergänzen – **erledigt sich**, die TWA
  ist durch die Capacitor-App ersetzt (siehe Werbung).
- **Store-Unterlagen:** Texte, Antworten (Datensicherheit, Altersfreigabe, App-Datenschutz), Bildschirmfotos und
  Werbebild auf einer privaten Anleitungsseite (claude.ai-Artefakt, Link in der Sitzung). Fotos: `werkzeug/store-fotos.js`.
- **iPhone:** Capacitor-Hülle in `ios/` (Spieldateien im Paket, `ios/www-kopieren.js`), Xcode-Projekt in
  `ios/native/App`. Gebaut wird von `.github/workflows/ios.yml` auf einem Mac von GitHub (Push auf `main` mit
  Änderung unter `ios/` oder „Run workflow“). Protokoll im Zweig `ios-protokoll` (`git fetch` – die Actions-API ist
  aus der Sitzung gesperrt). Ohne Secrets nur Probebau. Mit Secrets (`ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`,
  `APPLE_TEAM_ID`): `ios/asc.js` legt die Bundle-ID an, dann Archiv, Upload und `fastlane deliver` (Texte/Bilder aus
  `ios/fastlane/`). App-Datenschutz, Altersfreigabe, Preis und Prüfungs-Kontakt füllt der User selbst aus.
  Die iPhone-App enthält eine Kopie der Spieldateien: Nach Änderungen an `index.html` neu bauen (Build-Nummer = Laufnummer).
- **Handkarten in zwei Reihen** (Wunsch „ganze Karten anzeigen“): ab 8 Karten oben die erste Hälfte, jede Karte ganz sichtbar.
- Zweig `test-workflow` war ein Test, ob Workflows gepusht werden können – kann gelöscht werden (aus der Sitzung nicht möglich).
- Geprüft: alle Tests grün, Freunde/Einladung/Schnelles Spiel/Löschen auch gegen den echten Server (Chromium).
  **Nicht geprüft:** echte Handys, die fertige Android-App auf einem Gerät.

## Werbung in den Store-Apps (8.12.2026)
Auf Nachfrage („Was ist mit Werbung?“) gewählt: jetzt mit Werbung, vor dem Einreichen.
- Google AdMob. Zuerst war Vollbild-Werbung nach der Partie gebaut; der User wollte dann stattdessen (8.12.):
  **App-Start-Werbung** (nur wenn man nach ≥ 4 Std. zurückkommt; nie beim ersten Start, nie direkt nach Einwilligung/
  Tracking-Frage, nie während eines Online-Spiels, höchstens alle 4 Std.) und **Belohnung**: 3 Trainer-Tipps je Partie
  gratis, danach „Kurzes Video ansehen“ → Trainer bis Partie-Ende (kein Video verfügbar → geschenkt; online ohne
  Grenze; Bieten-Tipps und Rückblick bleiben frei). Keine Werbung nach der Partie, kein Banner. Start: Einwilligung
  (Google UMP) → iPhone: Tracking-Frage (ATT) → Start → Video vorladen. Menü-Link „Werbe-Einstellungen“ (12 Sprachen).
  Die Browser-Version zeigt keine Werbung. Test: `tests/werbung.test.js`.
- **Android ist jetzt ebenfalls Capacitor** (`mobil/android`, ersetzt die TWA in `android/`; der Fingerabdruck für
  `assetlinks.json` ist nicht mehr nötig). `ios/` wurde zu `mobil/` (Xcode-Projekt jetzt `mobil/ios/App`).
- **AdMob eingerichtet (8.12.):** echte IDs in `mobil/werbung.json` (`test: false`, Publisher `pub-8860791993288062`),
  `app-ads.txt` im Repo-Root, ausgeliefert über den Worker (`https://kahvehane-batak.pages.dev/app-ads.txt`).
  Android-`.aab` mit echten IDs gebaut (versionCode 3, signiert mit dem Upload-Schlüssel) und dem User geschickt.
  Ob der User die DSGVO-Mitteilung und die IDFA-Erklärung in AdMob veröffentlicht hat, ist nicht bestätigt.
- Datenschutzerklärung, Store-Texte und Anleitungsseite sind auf Werbung umgestellt.
- Geprüft: iPhone-Probebau mit AdMob auf GitHub grün; Android-`.aab` baut und ist signiert. Echte Werbung auf
  echten Handys ist **nicht** geprüft.

## Stores über die APIs, wie bei planeten (8.12.2026 abends)
User: „Wieso richtest du sie nicht selbst ein wie bei meiner Planetenapp?“ – jetzt gleich aufgebaut:
- **Schlüssel:** dieselben wie bei planeten (Google-Dienstkonto `play-upload@wellbooked-501311.iam.gserviceaccount.com`,
  App-Store-Connect-API-Schlüssel, Distributionszertifikat, Team `JU8STVD4SJ`). In der Cloud-Umgebung dieser Sitzung
  stehen `PLAY_SERVICE_ACCOUNT_JSON`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (base64) als Umgebungsvariablen –
  die Skripte laufen also auch direkt aus der Sitzung. Für GitHub kopiert sie der Workflow **„Schluessel nach Batak“**
  in `almaz6380/anigosha` (braucht dort das Secret `BATAK_TOKEN` = feingranulares Token nur für Batak,
  „Secrets: Read and write“). Nicht kopiert: der Android-Keystore (Batak hat seinen eigenen Upload-Schlüssel).
- **Skripte** (aus planeten, dort am echten Endpunkt erprobt): `werkzeug/play-upload.py` (Texte, Bilder, Symbol,
  Vorstellungsgrafik, Kontakt, AAB, Produktion), `werkzeug/asc.py` (Texte, Bilder 6,9″, Build zuweisen – gleicht
  „1.0“ an „1.0.0“ an –, Exportfrage, Inhaberrechte, Alter, Copyright, Kategorie, Prüf-Kontakt aus einer anderen
  App des Kontos, Prüfnotiz, Preis, Länder, Einreichen), `werkzeug/profil-holen.py` (Profil „Batak AppStore“).
- **Quelle der Store-Inhalte:** `store/texte/{de,en,tr}.json`, `store/play/<code>/`, `store/ios/<code>/`,
  `store/play/feature.png`, `store/icon/icon-512.png`. `mobil/fastlane/` ist entfernt.
- **Workflow „Store“** (`.github/workflows/store.yml`): startet bei Push von `store/auftrag.txt`, Befehle in
  `werkzeug/store-auftrag.sh`, Protokoll im Zweig `store-protokoll`. **iPhone-Workflow** signiert jetzt wie planeten
  (Zertifikat + Profil, manuelle Signatur in der Release-Konfiguration) und lädt mit `altool` hoch, sobald die App in
  App Store Connect existiert. Ohne Secrets weiter nur Probebau.
- Bundle-ID `com.kahvehanebatak.app` ist bei Apple registriert (8.12., über die API).
- **Nicht über die API möglich (User):** App in App Store Connect anlegen; App-Datenschutz (Apple); App in der Play
  Console anlegen (vorher kennt Google das Paket nicht: 404); App-Inhalte (Play);
  der erste Roll-out (Google nimmt für eine nie veröffentlichte App nur Entwürfe an).

## Store-Name (9.12.2026)
Auf Wunsch des Users: **„Batak – Das Spiel“** (de), **„Batak – The Game“** (en), **„Batak – Kahvehane“** (tr).
Im App Store geprüft: frei („Batak Royale“, „Batak: Kart Oyunu“, „Batak - Kartenspiel“ sind fremde Apps). Auf dem
Handy-Bildschirm bleibt „Batak“, das Logo in App und Bildern bleibt „Kahvehane Batak“.
- **Play-Standardsprache: Englisch (en-US)** (Wunsch des Users, wie bei planeten). `play-upload.py --details` setzt
  `defaultLanguage` en-US; `--notes-texte` setzt die Versionshinweise in de-DE/en-US/tr-TR. Apple: Primärsprache Deutsch.

## Stores: alles selbst, ohne Token (9.12.2026)
User: „Mach du das! Bei meiner Planetenapp hast du das auch alles gemacht!!“
- **iPhone baut jetzt in anigosha:** Workflow `anigosha/.github/workflows/batak-ios.yml` („Batak iPhone“), Start per
  Push von `anigosha/batak-bau.txt`. Checkt Batak (öffentlich) aus, signiert mit dem Zertifikat aus den anigosha-Secrets
  (bleibt dort), Profil „Batak AppStore“ (angelegt 9.12., gültig bis 6/2027), Build-Nummer 100 + Laufnummer, lädt mit
  `altool` hoch, sobald die App in App Store Connect existiert. Protokoll: anigosha-Zweig `batak-ios-protokoll`.
  Lauf 1 (9.12.): ARCHIVE + EXPORT SUCCEEDED, kein Upload (App fehlt noch). `schluessel-nach-batak.yml` ist damit unnötig.
- **APIs direkt aus der Sitzung** (Umgebungsvariablen `ASC_KEY_*`, `PLAY_SERVICE_ACCOUNT_JSON`): `werkzeug/asc.py`,
  `werkzeug/play-upload.py` (Play-Schlüssel als Datei über `PLAY_KEY=…`; `ASC_KEY_P8` ist base64 → vorher dekodieren).
- **Datensicherheit (Play) per API:** `werkzeug/datensicherheit.py` füllt Googles CSV-Vorlage
  (`store/play/datensicherheit-vorlage.csv`, aus dem Fastlane-Plugin google_data_safety 0.3.0) und schickt sie an
  `applications/{pkg}/dataSafety`. Noch nicht gegen Google gelaufen (Paket existiert noch nicht).
- Geprüft: `POST /v1/apps` → 403 „does not allow CREATE“ – die App bei Apple legt der User an.
- **Bleibt beim User:** Apple: App anlegen, App-Datenschutz. Google: App anlegen, App-Inhalte (Anzeigen, Werbe-ID,
  Zielgruppe, Einstufung, Kategorie, Länder), am Ende „Zur Überprüfung senden“.
- **Google wie bei planeten (geprüft im planeten-Zweig `claude/app`):** Dort hat Claude das **erste** AAB per API als
  Entwurf hochgeladen (`--entwurf`), Sprachen per PUT angelegt, Texte und Bilder gesetzt. Das Dienstkonto ist
  **Kontoadministrator** – keine Freischaltung je App nötig. Darum lädt bei Batak ebenfalls Claude das AAB hoch
  (`play-upload.py --aab … --track production --complete --entwurf`), sobald der User „Play angelegt“ meldet.
  **Erledigt 9.12. (per API):** Details (Kontakt, Website, Standardsprache en-US), Texte en-US/de-DE/tr-TR,
  je Sprache 6 Bildschirmfotos + Symbol + Vorstellungsgrafik, AAB versionCode 3 als **Entwurf** in Produktion
  (Hinweise in 3 Sprachen), Datensicherheit per `datensicherheit.py --setzen` (Google hat sie angenommen).
  Offen beim User: App-Inhalte (Anzeigen, Werbe-ID, Zielgruppe, Einstufung, Kategorie, Länder), dann senden.
  Achtung: `--dry-run` wirkte bei `--aab`/`--promote` nicht (behoben 9.12.); der Entwurf blieb dabei unverändert.
- **Apple (9.12.):** User hat die App angelegt (id 6845198319, Name „Batak - The Game“, Primärsprache Englisch, SKU
  kahvehanebatak). Per API gesetzt: Texte en-US/de-DE/tr, je 6 Bilder (6,9″), Altersfreigabe (inkl. neu
  `datingAndRelationships`/`sharedLocation` = False), Copyright, Kategorie Karten, Prüf-Kontakt, kostenlos, 175 Länder.
  iPhone-Bau über anigosha: Build 102 hochgeladen, VALID, der Version 1.0.0 zugewiesen; Exportfrage und
  Inhaberrechte gesetzt. User hat App-Datenschutz ausgefüllt.
- **Eingereicht (9.12. abends):** Google: User hat App-Inhalte ausgefüllt und den Produktions-Entwurf (versionCode 3)
  zur Überprüfung gesendet. Apple: erster `--einreichen` scheiterte an `NEW_APP_SUBMISSION_BLOCK` – seit 11/2026 zwei
  Pflichtformulare für China (KI-Inhalte, Sicherheitsprüfung), nur im Browser. Lösung: `asc.py --ohne-china` (China
  abgewählt; `setze_verfuegbarkeit` lässt CHN künftig weg), danach eingereicht → WAITING_FOR_REVIEW.
- **Apple freigegeben (10.12.):** Version 1.0.0 `READY_FOR_SALE`, live im App Store:
  https://apps.apple.com/de/app/batak-das-spiel/id6845198319. Google: Prüfung läuft noch (Store-Seite 404).
- **Update 1.0.1 (11.12.):** Trainer-Video dezenter (User: Band nach 3 Gratis-Tipps „nervt“): kein Band bei jedem
  Zug mehr, einmal ein kurzer Hinweis (`trainerLeer`), kleines ▶ an der Glühbirne (`.knopfRund.video`); erst Tippen
  auf die Glühbirne zeigt „Video“ / „Trainer aus“. Apple: Version 1.0.1 mit Build 103 (anigosha Lauf 3) eingereicht
  → WAITING_FOR_REVIEW, „Neu in dieser Version“ aus `store/texte/*.json`. Web deployt (sw v10).
  **Android:** AAB versionCode 4 / 1.0.1 gebaut und signiert (Scratchpad `abgabe/app-release-v4.aab`), aber **noch
  nicht hochgeladen** – erst wenn Google versionCode 3 freigegeben hat (sonst beginnt die Erstprüfung neu):
  `play-upload.py --aab … --track production --notes-texte` (erst `--dry-run`). Liegt das Scratchpad nicht mehr vor:
  neu bauen (CLAUDE.md, Android-Paket).
- **Weitere Sprachen (9.12.):** Store-Texte und Fotos zusätzlich für ar, fa, fr, es, it, nl, pl, ru
  (`store/texte/<l>.json`, `store/play/<l>/`, `store/ios/<l>/`; Fotos mit `werkzeug/store-fotos.js <ziel> <sprachen>
  play,ios69`). Play: ar, fa, fr-FR, es-ES, it-IT, nl-NL, pl-PL, ru-RU. Apple: ar-SA, fr-FR, es-ES, it, nl-NL, pl, ru
  (Apple hat kein Persisch). Kurdisch gibt es in keinem der beiden Stores als Eintragssprache.

## Version 1.1 (14./15.12.2026)
**Ausgeliefert 15.12.2026 (Josefs „Ja“):** Worker + Pages deployt (`CLOUDFLARE_ACCOUNT_ID=786a5c47bdc8bbd933efe2763b957d70`
– die Variable der Umgebung zeigt auf ein anderes Konto, damit scheitert `wrangler deploy` mit „Authentication error“),
`main` gepusht (GitHub Pages, sw v11). iPhone 1.1.0 / Build 104 (anigosha „Batak iPhone“ Lauf 4) eingereicht,
WAITING_FOR_REVIEW. **Offen:** Android (Upload-Schlüssel fehlt als Secret), `ADMIN_CODES` (Josefs Freundescode),
Apple „App-Datenschutz“ und Play „Datensicherheit“ um Spielergebnisse ergänzen (von Hand), Gemini-Bilder für die Gesichter.
ASC aus der Sitzung: `ASC_KEY_P8` liegt base64-kodiert in der Umgebung, vor `werkzeug/asc.py` dekodieren.
User-Wahl: Meldungen in der App bearbeiten, „Mehr von WellApps“, Statistik, Rangliste fürs Tages-Blatt,
Gesichtsausdrücke, App teilen (Belohnung: 24 h Trainer frei UND keine App-Start-Werbung). Versionen: 1.1.0,
Android versionCode 5 (4 wurde nie hochgeladen), iOS-Build = Laufnummer + 100 (anigosha „Batak iPhone“).
- **Meldungen:** Server `admMeldungen`/`admName`/`admSperren`/`admErledigt`, nur für Profile, deren Freundescode in der
  Cloudflare-Variable **`ADMIN_CODES`** steht (Komma-Liste, als Secret setzen: `cd server && npx wrangler secret put
  ADMIN_CODES`, nie ins Repo). Knopf „Meldungen bearbeiten“ im Online-Fenster. „Namen zurücksetzen“ = `Batak XXXX`,
  „Sperren“ = Tabelle `gesperrt` (Anmeldung abgelehnt, Freundschaften und Ranglisten-Einträge weg). Lokal testen mit
  `wrangler dev --var ADMIN_TEST:1` (Nachricht `testAdmin`). **Offen:** Josefs Freundescode erfragen und `ADMIN_CODES` setzen.
- **Rangliste Tages-Blatt:** Tabelle `tagwertung` (erster Versuch je Profil und Datum, Punkte −13…13, Datum höchstens
  ±1,6 Tage um die Serverzeit), `tagListe` (Top 20 + eigener Platz, ohne Blockierte), Löschung nach 30 Tagen im Cron.
  Die App merkt das Ergebnis in `bt_tagOffen` und schickt es, sobald ein Profil verbunden ist. Schummeln mit
  Entwickler-Werkzeugen wäre möglich (die App rechnet selbst).
- **Statistik:** `bt_statistik` (nur auf dem Gerät): Partien/Siege je Spielart, Runden, eigene Gebote, Batar, Online als
  Gastgeber, Tages-Blatt, „am häufigsten besiegt“. Fenster `#statPanel`, Knopf „Statistik“ im Menü.
- **Gesichtsausdrücke:** Sprüche `geschafft/spott/sieg/koz` = froh, `batar/verloren` = sauer; das Gesicht zeigt die
  Stimmung immer (Sprechblase weiter nur mit Wahrscheinlichkeit, Eintrag `still`). Ohne Bilder: Hüpfen/Wackeln und
  grüner/roter Rand. Bilder `bilder/figuren/<id>-froh.webp`/`-sauer.webp` (200×200) erst in `STIMMUNG_BILDER`
  eintragen, wenn sie da sind. Aufträge für Gemini: `werkzeug/stimmung-auftraege.md`.
- **Teilen:** Knopf „App teilen“ im Menü, `@capacitor/share` 8.0.3 (Android-WebView kennt `navigator.share` nicht),
  Link `https://kahvehane-batak.pages.dev/get.html` (iPhone → App Store, Android → Play). Einmal am Tag `bt_freiBis` =
  +24 h: `trainerZaehlt()` und `werbungBeimOeffnen()` greifen dann nicht. Abbruch im Teilen-Menü = keine Belohnung.
- **Mehr von WellApps:** unten im Menü, 13 Einträge (Portal + 12 Apps, ohne Batak), Tagebuch nur auf Android,
  Symbole `bilder/wellapps/`, Texte `wa_*` aus `Tagebuch/docs/wellapps-liste.json` (12 Sprachen).
- Datenschutzerklärung (de+en, Stand 15.12.) um Rangliste, Sperrliste und Teilen ergänzt. „Neu“-Texte in `store/texte/*.json`.
- Geprüft: `sim`, `sprachen`, `ui`, `online local`/`server`, `werbung`, `freunde`, `server/test.js` (mit ADMIN_TEST) und neu
  `tests/extras.test.js` – alles im simulierten Handy und lokalen Worker. **Nicht** auf echten Handys, Server nicht deployt.
- **Android-Bauweg (15.12.2026):** Der alte Upload-Schlüssel lag nur auf dem gelöschten Rechner der Sitzung vom 7.–11.12.
  Neuer Schlüssel vom anigosha-Workflow „Batak Upload-Schluessel neu“ (`batak-schluessel-neu.yml`, braucht dort
  `BATAK_TOKEN`), liegt nur als Batak-Secrets `BATAK_KEYSTORE_BASE64`/`BATAK_KEYSTORE_PASSWORD`, Alias `upload`,
  SHA-256 `86:C7:C2:F2:…:71:A6`. Workflow **„Android“** (`.github/workflows/android.yml`) baut und signiert (Probelauf
  grün, vc5), mit `upload` → Play-Produktion an alle. **Erst hochladen, wenn Google die Zurücksetzung des
  Upload-Schlüssels bestätigt hat** (Josef hat das Zertifikat bekommen).
  **Nachtrag 15.12.:** Der alte Upload-Schlüssel (SHA-256 `48:9F:…:D5:26`, Alias `upload`) existiert doch noch: Er lag
  im Scratchpad der Sitzung vom 7.–11.12. und ist am 15.12. als Datei (`upload-key.jks` + Passwort) an Josef
  gegangen. Falls Googles Zurücksetzung noch nicht durch ist, kann man mit ihm weiter hochladen. Nie ins Repo.
- **Android 1.1.0 / vc5 ausgeliefert (17.12.2026):** in der Play-Produktion an alle, Versionshinweise in 11 Sprachen,
  signiert mit dem neuen Schlüssel (SHA-256 `86:C7:…:71:A6`, von Google seit 17.12. 15:16 angenommen).
  ⚠ Im Batak-Repo fehlt das Secret `PLAY_SERVICE_ACCOUNT_JSON` (Workflow „Android“ mit `upload` brach mit leerem
  Zugang ab). Deshalb legt der Workflow das signierte AAB jetzt als Artefakt `batak-aab` ab; hochgeladen wurde es aus der
  Sitzung mit `werkzeug/play-upload.py` (Zugang dort als Umgebungsvariable). Dauerhaft: anigosha-Workflow
  „Schluessel nach Batak“ einmal laufen lassen (Josef oder mit seiner Freigabe), dann geht `upload=true` direkt.

## Stand
Alles oben Genannte ist gebaut und automatisch getestet (siehe `CLAUDE.md`, Abschnitt Arbeitsweise):
- Regeln, Wertung, Bieten, Wiederholbarkeit, Bot-Wissen: `sim.test.js` grün.
- Simuliertes iPhone: eine Runde selbst angetippt, alle drei Spielarten durchgespielt, Trainer, Rückblick,
  Tages-Blatt, Installierbarkeit und Offline-Spiel: `ui.test.js` grün.
- Online: Gastgeber + 2 Gäste + 1 Computer, Gast geht mitten in der Partie: `online.test.js local` und `server` grün –
  allerdings alles in drei Fenstern auf **einem** Rechner.

**Noch nie geprüft:** echte Handys (Bedienung, Lesbarkeit, Tempo), Online zwischen zwei Handys in verschiedenen
Netzen, ob die Spielstärken für Menschen passen.

## Entscheidungen
- Regel-Standard: Mindestgebot 5, alle passen ⇒ Geber spielt 4, wer 0 Stiche holt verliert das Gebot
  (Koz Maça: − 5). Alles im Menü unter „Hausregeln“ änderbar.
- Gespielt wird gegen den Uhrzeigersinn: Der nächste Spieler sitzt rechts.
- Tages-Blatt ist immer İhaleli, eine Runde, Stufe „Stark“, du beginnst mit dem Bieten. Vergleich nur über Teilen
  (noch keine Rangliste).
- Online: Der Gastgeber rechnet alles, der Server reicht nur weiter (Spielzüge werden nicht gespeichert); theoretisch könnte er mit Entwickler-Werkzeugen schummeln. Für Spiele unter
  Freunden in Ordnung.

## Nächste Schritte (mit dem User klären)
1. Auf dem Handy https://almaz6380.github.io/Batak/ öffnen und echte Rückmeldung holen: Kartengröße,
   Antippen (zweimal tippen zum Legen), Tempo der Computer, Sprechblasen.
2. Online mit zwei echten Handys testen (gleiches WLAN, dann WLAN gegen mobile Daten).
3. Übersetzungen von Muttersprachlern ansehen lassen (Türkisch, Arabisch, Persisch, Kurdisch zuerst).
4. Wünsche des Users, z. B. mehr Figuren, Statistiken, eigene Kartenrückseiten.
