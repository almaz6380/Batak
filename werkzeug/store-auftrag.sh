#!/usr/bin/env bash
# Führt die Aufträge aus store/auftrag.txt aus (Workflow „Store“, .github/workflows/store.yml).
# Eine Zeile = ein Auftrag, „trocken“ am Ende = nur anzeigen, nichts ändern. # = Kommentar.
#
#   play status                 Produktions-Track lesen
#   play details [trocken]      Kontakt-E-Mail, Website, Standardsprache
#   play texte [trocken]        Titel, Kurz- und Langtext je Sprache (store/texte/*.json)
#   play bilder [trocken]       Screenshots (store/play/<code>), Symbol, Vorstellungsgrafik
#   play datensicherheit        Formular „Datensicherheit“ (werkzeug/datensicherheit.py)
#   play aab [trocken]          app-release.aab aus dem Zweig play-aab als Entwurf in „Produktion“
#   play produktion <VC>        versionCode <VC> an alle ausrollen (erst nach der 1. Veröffentlichung)
#   ios status | profil
#   ios texte|bilder|pflicht|einreichen|aufraeumen [trocken]
#   ios build <NR> [trocken]    Build <NR> der offenen Version zuweisen
#
# Schlüssel kommen aus den Repo-Secrets (kopiert von anigosha, Workflow „Schluessel nach Batak“).
set -uo pipefail
DATEI="${1:-store/auftrag.txt}"
TMP="${RUNNER_TEMP:-/tmp}"
FEHLER=0

play_vorbereiten() {
  [ -n "${PLAY_KEY:-}" ] && return 0
  if [ -z "${PLAY_KEY_JSON:-}" ]; then echo "FEHLER: Secret PLAY_SERVICE_ACCOUNT_JSON fehlt (anigosha-Workflow „Schluessel nach Batak“ starten)."; return 1; fi
  printf '%s' "$PLAY_KEY_JSON" > "$TMP/play.json"; export PLAY_KEY="$TMP/play.json"
}
asc_vorbereiten() {
  [ -n "${ASC_KEY_P8:-}" ] && return 0
  if [ -z "${ASC_KEY_P8_BASE64:-}" ] || [ -z "${ASC_KEY_ID:-}" ] || [ -z "${ASC_ISSUER_ID:-}" ]; then
    echo "FEHLER: Secrets ASC_KEY_ID / ASC_ISSUER_ID / ASC_KEY_P8_BASE64 fehlen."; return 1; fi
  ASC_KEY_P8="$(printf '%s' "$ASC_KEY_P8_BASE64" | tr -cd 'A-Za-z0-9+/=' | base64 -d)"; export ASC_KEY_P8
}
# Paare „Play-Code Sprachdatei“, z. B. „de-DE de“
paare() { python3 -c "
import glob, json, os
for p in sorted(glob.glob('store/texte/*.json')):
    for lc in json.load(open(p))['storeCodes']['play']: print(lc, os.path.basename(p)[:-5])"; }

play() {
  local was="$1" arg="${2:-}" T=()
  [ "${!#}" = "trocken" ] && T=(--dry-run)
  play_vorbereiten || return 1
  case "$was" in
    status)  python3 werkzeug/play-upload.py --status ;;
    details) python3 werkzeug/play-upload.py --details "${T[@]}" ;;
    texte)   while read -r LC CODE; do echo "── $LC"; python3 werkzeug/play-upload.py --listing "store/texte/$CODE.json" --lang "$LC" "${T[@]}" || return 1; done < <(paare) ;;
    bilder)  while read -r LC CODE; do echo "── $LC"
               python3 werkzeug/play-upload.py --screenshots "store/play/$CODE" --lang "$LC" "${T[@]}" || return 1
               python3 werkzeug/play-upload.py --icon store/icon/icon-512.png --lang "$LC" "${T[@]}" || return 1
               python3 werkzeug/play-upload.py --feature store/play/feature.png --lang "$LC" "${T[@]}" || return 1
             done < <(paare) ;;
    datensicherheit) if [ ${#T[@]} -gt 0 ]; then python3 werkzeug/datensicherheit.py; else python3 werkzeug/datensicherheit.py --setzen; fi ;;
    aab)     git fetch -q --depth 1 origin play-aab || { echo "FEHLER: Zweig play-aab fehlt."; return 1; }
             git show FETCH_HEAD:app-release.aab > "$TMP/app-release.aab" || return 1
             git show FETCH_HEAD:info.txt 2>/dev/null || true
             if [ ${#T[@]} -gt 0 ]; then ls -l "$TMP/app-release.aab"; python3 werkzeug/play-upload.py --status --track production; return; fi
             # Solange die App nie veröffentlicht war, nimmt Google nur einen Entwurf an.
             python3 werkzeug/play-upload.py --aab "$TMP/app-release.aab" --track production --complete --entwurf \
               --notes "$(python3 -c "import json;print(json.load(open('store/texte/de.json'))['appstore']['whatsNew'])")" ;;
    produktion) [ -n "$arg" ] && [ "$arg" != "trocken" ] || { echo "FEHLER: versionCode fehlt"; return 1; }
             if [ ${#T[@]} -gt 0 ]; then python3 werkzeug/play-upload.py --status --track production; return; fi
             python3 werkzeug/play-upload.py --promote "$arg" --track production --complete ;;
    *) echo "FEHLER: unbekannt: play $was"; return 1 ;;
  esac
}

ios() {
  local was="$1" arg="${2:-}" T=()
  [ "${!#}" = "trocken" ] && T=(--dry-run)
  asc_vorbereiten || return 1
  case "$was" in
    status)  python3 werkzeug/asc.py --status ;;
    texte)   python3 werkzeug/asc.py --texte "${T[@]}" ;;
    bilder)  python3 werkzeug/asc.py --screenshots "${T[@]}" ;;
    pflicht) python3 werkzeug/asc.py --exportfrage --inhaberrechte --alter-setzen --vervollstaendigen "${T[@]}" ;;
    einreichen) python3 werkzeug/asc.py --einreichen "${T[@]}" ;;
    aufraeumen) python3 werkzeug/asc.py --aufraeumen "${T[@]}" ;;
    build)   python3 werkzeug/asc.py --build "$arg" "${T[@]}" ;;
    profil)  python3 werkzeug/profil-holen.py "Batak AppStore" "$TMP/p.mobileprovision"; rm -f "$TMP/p.mobileprovision"* ;;
    *) echo "FEHLER: unbekannt: ios $was"; return 1 ;;
  esac
}

while IFS= read -r zeile || [ -n "$zeile" ]; do
  zeile="${zeile%%#*}"; read -r -a teile <<< "$zeile"
  [ ${#teile[@]} -eq 0 ] && continue
  echo; echo "════ ${teile[*]}"
  case "${teile[0]}" in
    play|ios) "${teile[@]}" ;;
    *) echo "FEHLER: Zeile muss mit play oder ios beginnen"; false ;;
  esac
  rc=$?
  if [ $rc -ne 0 ]; then echo "→ FEHLGESCHLAGEN ($rc)"; FEHLER=1; else echo "→ ok"; fi
done < "$DATEI"
rm -f "$TMP/play.json"
exit $FEHLER
