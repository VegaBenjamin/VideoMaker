"""Superpone una cuadrícula rotulada a una imagen (para marcar puntos a mano).
uso: grid.py entrada salida paso [x0 y0 x1 y1 (recorte)] [escala]
"""
import sys
from PIL import Image, ImageDraw

im = Image.open(sys.argv[1]).convert("RGB")
paso = int(sys.argv[3])
if len(sys.argv) >= 8:
    x0, y0, x1, y1 = map(int, sys.argv[4:8])
else:
    x0, y0, x1, y1 = 0, 0, im.width, im.height
esc = float(sys.argv[8]) if len(sys.argv) >= 9 else 1.0
im = im.crop((x0, y0, x1, y1))
im = im.resize((int(im.width * esc), int(im.height * esc)), Image.LANCZOS)
d = ImageDraw.Draw(im)
for gx in range((x0 // paso) * paso, x1 + 1, paso):
    X = (gx - x0) * esc
    if X < 0:
        continue
    fuerte = gx % (paso * 5) == 0
    d.line([(X, 0), (X, im.height)], fill=(255, 0, 0) if fuerte else (255, 150, 150), width=2 if fuerte else 1)
    if fuerte: d.text((X + 2, 2), str(gx), fill=(255, 255, 0))
for gy in range((y0 // paso) * paso, y1 + 1, paso):
    Y = (gy - y0) * esc
    if Y < 0:
        continue
    fuerte = gy % (paso * 5) == 0
    d.line([(0, Y), (im.width, Y)], fill=(0, 0, 255) if fuerte else (120, 120, 255), width=1)
    if fuerte: d.text((2, Y + 2), str(gy), fill=(0, 255, 255))
im.save(sys.argv[2], quality=92)

