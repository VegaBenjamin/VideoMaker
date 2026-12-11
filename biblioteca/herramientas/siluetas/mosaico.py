"""Mosaico de imágenes con rótulo. uso: mosaico.py salida columnas ancho_celda img1 [img2 …] (img:recorte x0,y0,x1,y1 en fracciones opcional con @)"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

sal, cols, W = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
ims = []
for a in sys.argv[4:]:
    ruta, _, rec = a.partition("@")
    im = Image.open(ruta).convert("RGB")
    if rec:
        x0, y0, x1, y1 = map(float, rec.split(","))
        im = im.crop((int(x0 * im.width), int(y0 * im.height), int(x1 * im.width), int(y1 * im.height)))
    im = im.resize((W, int(im.height * W / im.width)))
    ims.append((Path(ruta).stem, im))
filas = [ims[i:i + cols] for i in range(0, len(ims), cols)]
H = sum(max(im.height for _, im in f) + 16 for f in filas)
out = Image.new("RGB", (W * cols, H), (20, 20, 20))
y = 0
d = ImageDraw.Draw(out)
for f in filas:
    h = max(im.height for _, im in f)
    for k, (n, im) in enumerate(f):
        out.paste(im, (k * W, y + 16))
        d.text((k * W + 4, y + 2), n, fill=(230, 230, 230))
    y += h + 16
out.save(sal, quality=88)
