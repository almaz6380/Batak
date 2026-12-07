# App-Symbol (1024, ohne Transparenz) und Startbild (2732) für die iPhone-App:
#   python3 -I werkzeug/ios-bilder.py <rohordner> ios/native/App/App/Assets.xcassets
# Nutzt Emblem und Holzverlauf aus bilder-aufbereiten.py (Rohbild 13.jpg von Gemini).
import os, sys, tempfile
roh, ziel = sys.argv[1], sys.argv[2]
quelle = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "bilder-aufbereiten.py"), encoding="utf-8").read()
ns = {"__name__": "ios"}
sys.argv = [sys.argv[0], roh, tempfile.mkdtemp()]  # Zwischendateien landen im Temp-Ordner
exec(quelle[:quelle.index("webp(emb")], ns)
emb, Image = ns["emb"], ns["Image"]
quelle2 = quelle[quelle.index("def appsymbol"):quelle.index("os.makedirs(os.path.join(ziel, \"icons\")")]
exec(quelle2, ns)
ns["appsymbol"](1024, .86).save(os.path.join(ziel, "AppIcon.appiconset", "AppIcon-512@2x.png"), optimize=True)
start = Image.new("RGB", (2732, 2732), (26, 14, 7))
e = emb.resize((560, 560), Image.LANCZOS); start.paste(e, ((2732 - 560) // 2, (2732 - 560) // 2), e)
for n in ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]:
    start.save(os.path.join(ziel, "Splash.imageset", n), optimize=True)
print("iOS-Bilder fertig")
