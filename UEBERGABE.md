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
- **Offen:** Der User legt AdMob an (2 Apps, je Anzeigenblock „App-Start“ und „Prämie“, DSGVO-Mitteilung +
  IDFA-Erklärung) und schickt die 6 IDs. Android-App-ID schon bekannt: `ca-app-pub-8860791993288062~2192940991`
  (Plattform laut Screenshot nicht sicher – beim Eintragen prüfen). Dann: `mobil/werbung.json` (`test: false`, IDs, Publisher-ID), `app-ads.txt` im Repo-Root
  (`google.com, pub-…, DIRECT, f08c47fec0942fa0`) in `werkzeug/app-in-worker.js` aufnehmen und deployen, Android-`.aab`
  neu bauen/signieren, iPhone-Bau anstoßen. **Bis dahin sind Googles Test-IDs drin – so nicht einreichen.**
- Datenschutzerklärung, Store-Texte, fastlane-Texte und Anleitungsseite sind auf Werbung umgestellt.
- Geprüft: iPhone-Probebau mit AdMob auf GitHub grün; Android-`.aab` baut und ist signiert. Echte Werbung auf
  echten Handys ist **nicht** geprüft.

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
