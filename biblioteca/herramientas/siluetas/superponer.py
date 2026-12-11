"""Superpone la silueta del modelo (render en modo silueta, vista lateral az 90) a la foto de referencia.
uso: superponer.py sil.png cam.json ref.jpg ref.json salida.jpg [mascara_ref.png]
cam.json: {"mira": [x, y, z], "dist": d, "fov": f, "ancho": 540, "alto": 960}
ref.json: {"suelo": y_px, "cruz": [x_px, y_px] (punto más alto de la cruz), "A": alzada_m, "zCruz": z_m del modelo en la cruz,
           "espejo": false (true si el animal de la foto mira a la derecha)}
Imprime IoU (si hay máscara) y el error medio de contorno (px a la escala de la foto y en % de la alzada).
"""
import json
import math
import sys
import numpy as np
from PIL import Image, ImageFilter

sil = Image.open(sys.argv[1]).convert("L")
cam = json.load(open(sys.argv[2], encoding="utf8"))
ref = Image.open(sys.argv[3]).convert("RGB")
rj = json.load(open(sys.argv[4], encoding="utf8"))
if rj.get("espejo"):
    ref = ref.transpose(Image.FLIP_LEFT_RIGHT)
W, H = sil.size
mpp = 2 * cam["dist"] * math.tan(math.radians(cam["fov"]) / 2) / H        # m por px del render
# píxel del render ↔ (z, y): vista desde +x: +z a la izquierda
mz, my = cam["mira"][2], cam["mira"][1]
hw = rj["suelo"] - rj["cruz"][1]
s_ref = hw / rj["A"]                       # px de la foto por m
k = s_ref * mpp                            # escala render → foto
# punto de la cruz del modelo en el render: z = zCruz, y = A
Xc = W / 2 - (rj["zCruz"] - mz) / mpp
Ysu = H / 2 + (my - 0) / mpp               # y = 0 (suelo) en el render
ms = sil.resize((max(1, int(W * k)), max(1, int(H * k))), Image.BILINEAR)
m = np.asarray(ms) < 128
# desplazamiento: (Xc, Ysu)·k → (cruz_x, suelo)
dx = int(round(rj["cruz"][0] - Xc * k)); dy = int(round(rj["suelo"] - Ysu * k))
RW, RH = ref.size
mod = np.zeros((RH, RW), bool)
y0, x0 = max(0, dy), max(0, dx)
y1, x1 = min(RH, dy + m.shape[0]), min(RW, dx + m.shape[1])
if y1 > y0 and x1 > x0:
    mod[y0:y1, x0:x1] = m[y0 - dy:y1 - dy, x0 - dx:x1 - dx]
a = np.asarray(ref).astype(np.float32) / 255
borde = np.asarray(Image.fromarray((mod * 255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES)) > 0
out = a * 0.75
out[mod] = out[mod] * 0.6 + np.array([0.15, 0.35, 0.9]) * 0.4
if len(sys.argv) > 6:
    rm = np.asarray(Image.open(sys.argv[6]).convert("L"))
    if rj.get("espejo"):
        rm = rm[:, ::-1]
    rm = rm > 127
    inter, union = (rm & mod).sum(), (rm | mod).sum()
    rb = np.asarray(Image.fromarray((rm * 255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES)) > 0
    out[rb] = [1, 0.9, 0]
    # error de contorno: distancia media del borde del modelo al borde de la referencia (y al revés)
    def media_min(A_, B_):
        pa = np.argwhere(A_)[:: max(1, int(A_.sum() // 1500) or 1)].astype(np.float32)
        pb = np.argwhere(B_)[:: max(1, int(B_.sum() // 4000) or 1)].astype(np.float32)
        if not len(pa) or not len(pb):
            return 0.0
        d = [np.sqrt(((pb[None, :, :] - pa[i:i + 200, None, :]) ** 2).sum(-1)).min(1) for i in range(0, len(pa), 200)]
        return float(np.concatenate(d).mean())
    e = (media_min(borde, rb) + media_min(rb, borde)) / 2
    print(f"IoU {inter / max(1, union):.3f} · error de contorno {e:.1f} px = {100 * e / hw:.1f} % de la alzada")
out[borde] = [1, 0.15, 0.1]
Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(sys.argv[5], quality=90)
