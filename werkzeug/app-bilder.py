# App-Symbole und Startbilder für die iPhone- und Android-App (Capacitor-Projekt in mobil/):
#   python3 -I werkzeug/app-bilder.py <rohordner> mobil
# Nutzt Emblem und Holzverlauf aus bilder-aufbereiten.py (Rohbild 13.jpg von Gemini).
import os, sys, tempfile, glob
roh, mobil = sys.argv[1], sys.argv[2]
quelle = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "bilder-aufbereiten.py"), encoding="utf-8").read()
ns = {"__name__": "appbilder"}
sys.argv = [sys.argv[0], roh, tempfile.mkdtemp()]  # Zwischendateien landen im Temp-Ordner
exec(quelle[:quelle.index("webp(emb")], ns)
emb, Image = ns["emb"], ns["Image"]
exec(quelle[quelle.index("def appsymbol"):quelle.index("os.makedirs(os.path.join(ziel, \"icons\")")], ns)
appsymbol = ns["appsymbol"]
DUNKEL = (26, 14, 7)

def startbild(b, h, anteil=0.28):
    bild = Image.new("RGB", (b, h), DUNKEL)
    s = round(min(b, h) * anteil); e = emb.resize((s, s), Image.LANCZOS)
    bild.paste(e, ((b - s) // 2, (h - s) // 2), e); return bild

# iPhone
xc = os.path.join(mobil, "ios", "App", "App", "Assets.xcassets")
appsymbol(1024, .86).save(os.path.join(xc, "AppIcon.appiconset", "AppIcon-512@2x.png"), optimize=True)
for n in ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]:
    startbild(2732, 2732, 560 / 2732).save(os.path.join(xc, "Splash.imageset", n), optimize=True)

# Android: klassisches und rundes Symbol, Vordergrund fürs adaptive Symbol (Emblem in der sicheren Mitte), Startbilder
res = os.path.join(mobil, "android", "app", "src", "main", "res")
for dichte, n in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
    d = os.path.join(res, "mipmap-" + dichte)
    appsymbol(n, .86).save(os.path.join(d, "ic_launcher.png"), optimize=True)
    rund = appsymbol(n, .92).convert("RGBA"); maske = Image.new("L", (n * 4, n * 4), 0)
    ns["ImageDraw"].Draw(maske).ellipse((0, 0, n * 4 - 1, n * 4 - 1), fill=255)
    rund.putalpha(maske.resize((n, n), Image.LANCZOS)); rund.save(os.path.join(d, "ic_launcher_round.png"), optimize=True)
    v = round(n * 108 / 48); vg = Image.new("RGBA", (v, v), (0, 0, 0, 0)); s = round(v * 0.62)
    vg.alpha_composite(emb.resize((s, s), Image.LANCZOS), ((v - s) // 2, (v - s) // 2)); vg.save(os.path.join(d, "ic_launcher_foreground.png"), optimize=True)
for datei in glob.glob(os.path.join(res, "drawable*", "splash.png")):
    b, h = Image.open(datei).size; startbild(b, h).save(datei, optimize=True)
farbe = os.path.join(res, "values", "ic_launcher_background.xml")
open(farbe, "w").write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#3A200F</color>\n</resources>\n')
print("App-Bilder fertig")
