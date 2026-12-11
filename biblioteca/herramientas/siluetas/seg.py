"""Segmenta la silueta de un animal por color y guarda la máscara (y una vista de control).
uso: seg.py entrada salida_mascara modo [umbral]
modos: claro (animal claro sobre fondo oscuro/verde), oscuro (animal oscuro sobre fondo claro)
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

im = Image.open(sys.argv[1]).convert("RGB")
a = np.asarray(im).astype(np.float32) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]
lum = 0.3 * r + 0.59 * g + 0.11 * b
mx, mn = a.max(-1), a.min(-1)
sat = (mx - mn) / (mx + 1e-4)
modo = sys.argv[3]
u = float(sys.argv[4]) if len(sys.argv) > 4 else None
if modo == "claro":
    m = (lum > (u or 0.62)) & (sat < 0.45) & (r >= g * 0.98)
elif modo == "oscuro":
    m = lum < (u or 0.45)
elif modo == "gris":            # elefante: gris poco saturado
    m = (sat < (u or 0.16)) & (lum > 0.3) & (lum < 0.85)
else:
    raise SystemExit("modo")
mi = Image.fromarray((m * 255).astype(np.uint8))
mi = mi.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
# componente conexa mayor
mm = np.asarray(mi) > 127
from collections import deque
H, W = mm.shape
lab = np.zeros((H, W), np.int32)
best, bestn, k = 0, 0, 0
for y in range(0, H, 3):
    for x in range(0, W, 3):
        if mm[y, x] and not lab[y, x]:
            k += 1
            q = deque([(y, x)]); lab[y, x] = k; n = 0
            while q:
                cy, cx = q.popleft(); n += 1
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < H and 0 <= nx < W and mm[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = k; q.append((ny, nx))
            if n > bestn:
                best, bestn = k, n
m2 = lab == best
# rellenar huecos: el fondo es lo conectado al borde
fondo = np.zeros((H, W), bool)
q = deque()
for x in range(W):
    for y in (0, H - 1):
        if not m2[y, x]: fondo[y, x] = True; q.append((y, x))
for y in range(H):
    for x in (0, W - 1):
        if not m2[y, x] and not fondo[y, x]: fondo[y, x] = True; q.append((y, x))
while q:
    cy, cx = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = cy + dy, cx + dx
        if 0 <= ny < H and 0 <= nx < W and not m2[ny, nx] and not fondo[ny, nx]:
            fondo[ny, nx] = True; q.append((ny, nx))
m3 = ~fondo
Image.fromarray((m3 * 255).astype(np.uint8)).save(sys.argv[2])
vis = (a * 0.5 + np.stack([m3 * 0.5, m3 * 0.1, m3 * 0.1], -1))
Image.fromarray((np.clip(vis, 0, 1) * 255).astype(np.uint8)).save(sys.argv[2].replace(".png", "_vis.jpg"))
print("px", m3.sum())
