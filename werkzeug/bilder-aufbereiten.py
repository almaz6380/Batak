# Bereitet die Gemini-Bilder für die App auf:  python3 -I bilder.py <rohordner> <batakordner>
import sys, os
from PIL import Image, ImageChops, ImageDraw, ImageFilter
import numpy as np
roh, ziel = sys.argv[1], sys.argv[2]
B = lambda *p: os.path.join(ziel, "bilder", *p)
for d in ("figuren", "ui", "tisch"): os.makedirs(B(d), exist_ok=True)
lade = lambda i: Image.open(os.path.join(roh, f"{i}.jpg")).convert("RGB")

def freistellen(im):
    a = np.asarray(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gruen = g - np.maximum(r, b)              # wie stark grün
    alpha = np.clip(1 - (gruen - 40) / 60, 0, 1)  # <40 voll sichtbar, >100 weg
    g2 = np.minimum(g, np.maximum(r, b) + 12)  # grünen Saum entfernen
    out = np.dstack([r, np.where(alpha < 1, g2, g), b, alpha * 255]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")

def zuschnitt(im, rand=4):
    x0, y0, x1, y1 = im.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
    return im.crop((max(0, x0 - rand), max(0, y0 - rand), min(im.width, x1 + rand), min(im.height, y1 + rand)))

def quadrat(im):
    s = max(im.size); q = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    q.paste(im, ((s - im.width) // 2, (s - im.height) // 2)); return q

def webp(im, pfad, q=80, groesse=None):
    if groesse: im = im.resize(groesse, Image.LANCZOS)
    im.save(pfad, "WEBP", quality=q, method=6)
    print(os.path.relpath(pfad, ziel), im.size, os.path.getsize(pfad) // 1024, "KB")

# Figuren: Kopf mittig ausschneiden
FIG = {"ich": (1, (170, 40, 870, 740)), "kemal": (2, (162, 40, 862, 740)), "selin": (3, (162, 60, 862, 760)),
       "emre": (4, (162, 60, 862, 760)), "riza": (5, (162, 20, 862, 720)), "nermin": (6, (150, 60, 850, 760)),
       "husnu": (7, (152, 60, 852, 760))}
for name, (i, box) in FIG.items():
    webp(lade(i).crop(box), B("figuren", name + ".webp"), 78, (200, 200))

# Deko: Teeglas, Zucker, Gebetskette
deko = freistellen(lade(8))
for name, (x0, x1), w in (("cay", (40, 420), 160), ("seker", (440, 640), 90), ("tesbih", (640, 1000), 160)):
    t = zuschnitt(deko.crop((x0, 0, x1, 1024)))
    webp(t, B("tisch", name + ".webp"), 82, (w, round(t.height * w / t.width)))

# Holz, Filz, Messing
webp(lade(9), B("tisch", "holz.webp"), 68, (768, 768))
webp(lade(10), B("tisch", "filz.webp"), 68, (768, 768))
webp(lade(11), B("tisch", "messing.webp"), 70, (512, 512))

# Symbole 4 × 3
NAMEN = ["menu", "tafel", "trainer", "regeln", "tag", "freunde", "spielen", "rueckblick", "teilen", "sprache", "zurueck", "weiter"]
sym = freistellen(lade(12))
cw, ch = sym.width / 4, sym.height / 3
for k, name in enumerate(NAMEN):
    c, r = k % 4, k // 4
    t = quadrat(zuschnitt(sym.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))), 2))
    webp(t, B("ui", name + ".webp"), 85, (96, 96))

# Logo/Emblem
emb = quadrat(zuschnitt(freistellen(lade(13)), 2))
webp(emb, B("ui", "emblem.webp"), 85, (360, 360))

# App-Symbol: Emblem auf dunklem Holzgrund (auch „maskable“: Emblem in der sicheren Mitte)
def appsymbol(n, anteil):
    bg = Image.new("RGBA", (n, n)); d = ImageDraw.Draw(bg)
    for y in range(n):  # warmer Verlauf
        f = y / n; d.line([(0, y), (n, y)], fill=(int(74 - 40 * f), int(42 - 24 * f), int(23 - 14 * f), 255))
    s = round(n * anteil); e = emb.resize((s, s), Image.LANCZOS)
    bg.alpha_composite(e, ((n - s) // 2, (n - s) // 2)); return bg.convert("RGB")
os.makedirs(os.path.join(ziel, "icons"), exist_ok=True)
for n, anteil in ((180, .86), (192, .86), (512, .86)):
    p = os.path.join(ziel, "icons", f"icon-{n}.png"); appsymbol(n, anteil).save(p, optimize=True); print(p, os.path.getsize(p) // 1024, "KB")
p = os.path.join(ziel, "icons", "icon-maskable-512.png"); appsymbol(512, .72).save(p, optimize=True); print(p)

# Startbild
webp(lade(14), B("start.webp"), 72)
