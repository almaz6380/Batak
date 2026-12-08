# ☕ Kahvehane Batak

**Jetzt spielen:** https://almaz6380.github.io/Batak/

Batak fürs Handy – am Tisch im türkischen Kaffeehaus. **Eine einzige HTML-Datei**, ohne Anmeldung, ohne Kosten,
im Browser ohne Werbung (die Store-Apps zeigen gelegentlich nach einer Partie eine Werbung). Als Web-App installierbar und gegen den Computer auch offline spielbar.

## Spielarten
- **İhaleli Batak:** Bieten (İhale), Höchstbieter wählt den Koz. Jeder spielt für sich.
- **Eşli Batak:** wie İhaleli, aber 2 gegen 2 – dein Partner sitzt gegenüber.
- **Koz Maça:** Pik (♠) ist immer Koz, kein Bieten.

## Was diese App besonders macht
- **Kaffeehaus-Gegner mit Charakter:** Hüsnü Amca (der Angeber), Nermin Hoca (die Vorsichtige), Rıza Dede (der alte
  Fuchs), Emre (der Heißsporn), Selin (die Rechnerin), Kemal Usta (der Wirt). Jede Figur bietet auf ihre Art und
  kommentiert das Spiel in Sprechblasen.
- **💡 Trainer:** Schätzt beim Bieten, wie viele Stiche dein Blatt bringt und mit welchem Koz. Beim Ausspielen
  leuchtet eine gute Karte auf, mit Begründung. Legst du eine Karte, die nicht erlaubt ist, erklärt die App,
  welche Pflicht gilt (bedienen, höher gehen, Koz legen).
- **🔍 Rückblick:** Nach jeder Runde alle Blätter offen, Stich für Stich. Deine Gebote und Züge werden bewertet,
  schwächere Züge sind direkt anspringbar.
- **📅 Tages-Blatt:** Jeden Tag bekommen alle Spieler dieselben Karten und dieselben Gegner. Nur der erste Versuch
  zählt; das Ergebnis lässt sich per WhatsApp & Co. teilen und mit Freunden vergleichen.
- **👥 Mit Freunden:** Bis zu 4 Handys an einem Tisch, per 4-stelligem Code oder Einladungslink. Freie Plätze
  übernimmt der Computer, und geht jemand, springt eine Figur ein.

## 12 Sprachen
Deutsch, Türkçe, English, العربية, فارسی, Kurdî (Kurmancî), Français, Español, Italiano, Nederlands, Polski, Русский.
Die App nimmt automatisch die Sprache des Handys (sonst Englisch); umschalten oben rechts im Menü (🌐). Arabisch und
Persisch laufen von rechts nach links. Die Spielwörter **Koz, İhale, Pas, batar** bleiben in allen Sprachen türkisch
und werden in den Regeln erklärt. Auch die Figuren reden in der gewählten Sprache – online sieht jeder Spieler die
Sprüche in seiner eigenen Sprache. Die Übersetzungen sind maschinell erstellt und **nicht von Muttersprachlern
geprüft**.

## Regeln in Kürze
- 52 Karten, 4 Spieler, je 13. Gespielt wird gegen den Uhrzeigersinn.
- Farbe bedienen; wenn möglich **höher** als die höchste Karte dieser Farbe im Stich.
- Farbe fehlt ⇒ **Koz** legen (liegt schon Koz: wenn möglich höher). Weder Farbe noch Koz ⇒ frei.
- Koz darf erst ausgespielt werden, wenn er gebrochen ist (oder man nur noch Koz hat).
- İhaleli/Eşli: Gebot erfüllt ⇒ + Stiche, sonst **batar** ⇒ − Gebot. Wer keinen Stich holt, verliert ebenfalls
  (Hausregel: − Gebot, − 5 oder 0). Passen alle, muss der Geber 4 spielen.
- Hausregeln im Menü: Runden pro Partie (3/5/7/11), Mindestgebot (4/5/6), Strafe für 0 Stiche.

## Spielen
- Lokal: Ordner mit `python3 -m http.server` ausliefern und `http://localhost:8000/` öffnen
  (direkt als Datei geht auch, dann ohne Installation und Offline-Betrieb).
- Online: **https://kahvehane-batak.pages.dev** oder **https://almaz6380.github.io/Batak/**. Online-Spiel und
  Installation brauchen HTTPS.
- Als App: Android/Chrome *⋮ → App installieren*, iPhone/Safari *Teilen → Zum Home-Bildschirm*.

## Technik
- Bilder: Startbild, Figuren, Symbole und Tisch sind mit Gemini gemalt (vom Entwickler erstellt).
- Karten: klassisches Pokerblatt mit großen Ecken. Bube, Dame und König stammen aus dem gemeinfreien Kartenbild von
  Adrian Kennard (https://www.me.uk/cards/, CC0), alles andere ist selbst gezeichnet.
- Alles in `index.html`, ohne fremde Bibliotheken.
- Online (Mit Freunden, Schnelles Spiel, Freundesliste): eigener Cloudflare-Worker in `server/` (Durable Objects).
  Profile ohne Anmeldung, nur Spielername und Freundescode. Datenschutz: `datenschutz.html`.
- Computer-Spieler: spielen jeden möglichen Zug mit vielen erratenen Kartenverteilungen durch, die zu allem passen,
  was bisher auf dem Tisch lag (wer welche Farbe nicht mehr hat, wer nicht höher gehen konnte).
- Wiederholbar: gleicher Seed ⇒ gleiche Partie (Grundlage für das Tages-Blatt).
- Tests: `tests/sim.test.js` (Regeln, Bots), `tests/sprachen.test.js` (alle Texte aller Sprachen), `tests/ui.test.js`
  (simuliertes iPhone, auch jede Sprache), `tests/online.test.js` (drei Fenster, ein Gast auf Türkisch), `tests/freunde.test.js` (Freunde, Einladung,
  Schnelles Spiel), `server/test.js` (Server).
