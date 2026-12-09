#!/usr/bin/env python3
"""Google-Play-Datensicherheit als CSV erzeugen und per API setzen (09.12.2026).

Vorlage store/play/datensicherheit-vorlage.csv = Googles CSV-Format (783 Zeilen, aus dem Fastlane-Plugin
google_data_safety 0.3.0). Antworten wie auf der Anleitungsseite:
  Gruppe A (Online-Spiel): Name, Nutzer-IDs, nutzergenerierte Inhalte – nur erhoben, optional, App-Funktionen.
  Gruppe B (Werbung, Google AdMob): ungefährer Standort, App-Interaktionen, Absturzprotokolle, Diagnose,
  Geräte-IDs – erhoben und geteilt, erforderlich, Werbung/Analysen/Betrugsprävention.
Kein Konto im engeren Sinn (nur Spielername, keine Anmeldung), Löschen über die Datenschutzseite.

    python3 werkzeug/datensicherheit.py            # CSV schreiben (store/play/datensicherheit.csv) und zeigen
    python3 werkzeug/datensicherheit.py --setzen   # zusätzlich an Google schicken (Dienstkonto wie play-upload.py)
"""
import csv, importlib.util, io, os, sys

WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VORLAGE = os.path.join(WURZEL, 'store', 'play', 'datensicherheit-vorlage.csv')
ZIEL = os.path.join(WURZEL, 'store', 'play', 'datensicherheit.csv')
LOESCHEN = 'https://kahvehane-batak.pages.dev/datenschutz.html#loeschen'

ONLINE = ['PSL_NAME', 'PSL_USER_ACCOUNT', 'PSL_USER_GENERATED_CONTENT']
WERBUNG = ['PSL_APPROX_LOCATION', 'PSL_USER_INTERACTION', 'PSL_CRASH_LOGS', 'PSL_PERFORMANCE_DIAGNOSTICS', 'PSL_DEVICE_ID']
WERBE_ZWECK = ['PSL_ADVERTISING', 'PSL_ANALYTICS', 'PSL_FRAUD_PREVENTION_SECURITY']

ANTWORT = {
    ('PSL_DATA_COLLECTION_COLLECTS_PERSONAL_DATA', ''): 'TRUE',
    ('PSL_DATA_COLLECTION_ENCRYPTED_IN_TRANSIT', ''): 'TRUE',
    ('PSL_SUPPORTED_ACCOUNT_CREATION_METHODS', 'PSL_ACM_NONE'): 'TRUE',
    ('PSL_SUPPORT_DATA_DELETION_BY_USER', 'DATA_DELETION_YES'): 'TRUE',
    ('PSL_DATA_DELETION_URL', ''): LOESCHEN,
    ('PSL_HAS_OUTSIDE_APP_ACCOUNTS', ''): 'FALSE',
}
for typ, gruppe in [(t, 'PSL_DATA_TYPES_PERSONAL') for t in ONLINE[:2]] + [('PSL_USER_GENERATED_CONTENT', 'PSL_DATA_TYPES_APP_ACTIVITY'),
        ('PSL_APPROX_LOCATION', 'PSL_DATA_TYPES_LOCATION'), ('PSL_USER_INTERACTION', 'PSL_DATA_TYPES_APP_ACTIVITY'),
        ('PSL_CRASH_LOGS', 'PSL_DATA_TYPES_APP_PERFORMANCE'), ('PSL_PERFORMANCE_DIAGNOSTICS', 'PSL_DATA_TYPES_APP_PERFORMANCE'),
        ('PSL_DEVICE_ID', 'PSL_DATA_TYPES_IDENTIFIERS')]:
    ANTWORT[(gruppe, typ)] = 'TRUE'
    p = f'PSL_DATA_USAGE_RESPONSES:{typ}:'
    ANTWORT[(p + 'PSL_DATA_USAGE_COLLECTION_AND_SHARING', 'PSL_DATA_USAGE_ONLY_COLLECTED')] = 'TRUE'
    ANTWORT[(p + 'PSL_DATA_USAGE_EPHEMERAL', '')] = 'FALSE'
    if typ in ONLINE:
        ANTWORT[(p + 'DATA_USAGE_USER_CONTROL', 'PSL_DATA_USAGE_USER_CONTROL_OPTIONAL')] = 'TRUE'
        ANTWORT[(p + 'DATA_USAGE_COLLECTION_PURPOSE', 'PSL_APP_FUNCTIONALITY')] = 'TRUE'
    else:
        ANTWORT[(p + 'PSL_DATA_USAGE_COLLECTION_AND_SHARING', 'PSL_DATA_USAGE_ONLY_SHARED')] = 'TRUE'
        ANTWORT[(p + 'DATA_USAGE_USER_CONTROL', 'PSL_DATA_USAGE_USER_CONTROL_REQUIRED')] = 'TRUE'
        for z in WERBE_ZWECK:
            ANTWORT[(p + 'DATA_USAGE_COLLECTION_PURPOSE', z)] = 'TRUE'
            ANTWORT[(p + 'DATA_USAGE_SHARING_PURPOSE', z)] = 'TRUE'


def erzeugen():
    zeilen = list(csv.reader(open(VORLAGE, encoding='utf-8')))
    gesetzt = set()
    for z in zeilen[1:]:
        k = (z[0], z[1])
        if k in ANTWORT:
            z[2] = ANTWORT[k]
            gesetzt.add(k)
    fehlt = set(ANTWORT) - gesetzt
    if fehlt:
        sys.exit(f'Nicht in der Vorlage gefunden: {sorted(fehlt)}')
    puffer = io.StringIO()
    csv.writer(puffer, lineterminator='\n').writerows(zeilen)
    return puffer.getvalue(), len(gesetzt)


def main():
    text, n = erzeugen()
    with open(ZIEL, 'w', encoding='utf-8') as f:
        f.write(text)
    print(f'{n} Antworten gesetzt → {os.path.relpath(ZIEL, WURZEL)}')
    if '--setzen' not in sys.argv:
        return
    spec = importlib.util.spec_from_file_location('p', os.path.join(WURZEL, 'werkzeug', 'play-upload.py'))
    p = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(p)
    tok = p.token()
    res = p.call(tok, 'POST', f'{p.API}/applications/{p.PKG}/dataSafety', data={'safetyLabels': text})
    print('Datensicherheit bei Google gesetzt', res or '')


if __name__ == '__main__':
    main()
