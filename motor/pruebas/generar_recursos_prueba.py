"""Genera los recursos sintéticos de prueba de las texturas, el HDRI y los modelos (motor/pruebas/recursos/).

No son assets reales (esos viven en assets/ con su licencia): sirven para probar vm-3d.js sin descargar nada.
Uso:  .\\vm.cmd python motor/pruebas/generar_recursos_prueba.py     (o el python del entorno virtual)
Crea: ladrillos_color.png, ladrillos_normal.png, ladrillos_rugosidad.png (512×512), cielo.hdr (RGBE con RLE,
256×128) y cubo_prueba.glb (cubo con textura embebida y un clip «giro» de 2 s).
"""
from __future__ import annotations

import io
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image

SALIDA = Path(__file__).resolve().parent / "recursos"


def ladrillos(n: int = 512):
    """Muro de ladrillos: color, normal (OpenGL, +Y arriba) y rugosidad. Determinista (semilla fija)."""
    rng = np.random.default_rng(7)
    alto_l, ancho_l, junta = n // 8, n // 4, 6
    y, x = np.mgrid[0:n, 0:n]
    fila = y // alto_l
    xd = (x + (fila % 2) * (ancho_l // 2)) % ancho_l
    yd = y % alto_l
    dentro = (xd >= junta) & (yd >= junta)
    ruido = rng.random((8, 4))
    tono = ruido[fila % 8, ((x + (fila % 2) * (ancho_l // 2)) // ancho_l) % 4]
    color = np.zeros((n, n, 3), np.float32)
    color[...] = [0.55, 0.52, 0.48]                                       # mortero
    ladrillo = np.stack([0.62 + 0.18 * tono, 0.22 + 0.08 * tono, 0.14 + 0.05 * tono], -1)
    color[dentro] = ladrillo[dentro]
    grano = rng.random((n, n, 1)).astype(np.float32) * 0.08
    color = np.clip(color + grano - 0.04, 0, 1)
    altura = np.where(dentro, 1.0, 0.0).astype(np.float32)
    # Suaviza los bordes de la altura para que la normal tenga bisel.
    for _ in range(3):
        altura = (altura + np.roll(altura, 1, 0) + np.roll(altura, -1, 0) + np.roll(altura, 1, 1) + np.roll(altura, -1, 1)) / 5
    gy, gx = np.gradient(altura)
    nx, ny, nz = -gx * 12, gy * 12, np.ones_like(altura)                   # y de la imagen crece hacia abajo
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    normal = np.stack([nx / ln, ny / ln, nz / ln], -1) * 0.5 + 0.5
    rug = np.where(dentro, 0.78, 0.95)[..., None] + 0 * color
    g = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
    return g(color), g(normal), g(rug)


def rgbe(imagen: np.ndarray) -> bytes:
    """float32 (h, w, 3) lineal → .hdr Radiance con RLE nuevo por canal."""
    h, w, _ = imagen.shape
    m = imagen.max(-1)
    e = np.where(m > 1e-32, np.floor(np.log2(np.maximum(m, 1e-32))) + 1, 0)
    k = np.where(m > 1e-32, 256.0 / 2.0 ** e, 0)
    b = np.clip(imagen * k[..., None], 0, 255).astype(np.uint8)
    out = bytearray(b"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n" + f"-Y {h} +X {w}\n".encode())
    for fila in range(h):
        out += bytes([2, 2, w >> 8, w & 255])
        canales = [b[fila, :, 0], b[fila, :, 1], b[fila, :, 2], (e[fila] + 128).astype(np.uint8)]
        for ch in canales:
            i = 0
            while i < w:
                j = i
                while j < w and j - i < 127 and ch[j] == ch[i]:
                    j += 1
                if j - i >= 3:
                    out += bytes([128 + (j - i), int(ch[i])]); i = j
                else:
                    j = i
                    while j < w and j - i < 128 and not (j + 2 < w and ch[j] == ch[j + 1] == ch[j + 2]):
                        j += 1
                    j = max(j, i + 1)
                    out += bytes([j - i]) + bytes(ch[i:j].tolist()); i = j
    return bytes(out)


def cielo(w: int = 256, h: int = 128) -> np.ndarray:
    """Cielo equirectangular: horizonte cálido, cenit azul, suelo oscuro, y un sol muy brillante (valores > 1)."""
    v = (np.arange(h) + 0.5) / h
    u = (np.arange(w) + 0.5) / w
    lat = (0.5 - v)[:, None] * np.pi                                      # +π/2 arriba
    lon = (u[None, :] - 0.5) * 2 * np.pi
    lat = np.broadcast_to(lat, (h, w)); lon = np.broadcast_to(lon, (h, w))
    t = np.clip(np.sin(lat), -1, 1)
    tp = np.clip(t, 0, 1)
    cen = np.array([0.10, 0.28, 0.75]); hor = np.array([1.1, 0.7, 0.45]); sue = np.array([0.05, 0.045, 0.04])
    arriba = hor * (1 - tp[..., None] ** 0.6) + cen * tp[..., None] ** 0.6
    abajo = hor * (1 + t[..., None] * 6).clip(0, 1) * 0.3 + sue * (-t[..., None]).clip(0, 1)
    img = np.where(t[..., None] >= 0, arriba, abajo + sue * 0.5).astype(np.float32)
    # Sol hacia lon = +40°, lat = +25°.
    d = np.arccos(np.clip(np.sin(lat) * np.sin(0.436) + np.cos(lat) * np.cos(0.436) * np.cos(lon - 0.7), -1, 1))
    img += (np.exp(-(d / 0.06) ** 2) * 60)[..., None] * np.array([1.0, 0.85, 0.6])
    return img


def glb_cubo(png: bytes) -> bytes:
    """Cubo unidad con textura embebida (baseColor) y animación de giro sobre Y de 2 s."""
    caras = [  # normal, tangente u, tangente v
        ((0, 0, 1), (1, 0, 0), (0, 1, 0)), ((0, 0, -1), (-1, 0, 0), (0, 1, 0)),
        ((1, 0, 0), (0, 0, -1), (0, 1, 0)), ((-1, 0, 0), (0, 0, 1), (0, 1, 0)),
        ((0, 1, 0), (1, 0, 0), (0, 0, -1)), ((0, -1, 0), (1, 0, 0), (0, 0, 1)),
    ]
    pos, nor, uv, idx = [], [], [], []
    for n, a, b in caras:
        base = len(pos)
        for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            pos.append([0.5 * (n[i] + su * a[i] + sv * b[i]) for i in range(3)])
            nor.append(list(n)); uv.append([(su + 1) / 2, 1 - (sv + 1) / 2])
        idx += [base, base + 1, base + 2, base, base + 2, base + 3]
    P = np.array(pos, np.float32); N = np.array(nor, np.float32); U = np.array(uv, np.float32)
    I = np.array(idx, np.uint16)
    tiempos = np.array([0, 1, 2], np.float32)
    q = lambda ang: [0, np.sin(ang / 2), 0, np.cos(ang / 2)]
    rot = np.array([q(0), q(np.pi), q(2 * np.pi - 1e-4)], np.float32)
    trozos = [P.tobytes(), N.tobytes(), U.tobytes(), I.tobytes(), tiempos.tobytes(), rot.tobytes(), png]
    vistas, bin_, off = [], bytearray(), 0
    for t in trozos:
        vistas.append({"buffer": 0, "byteOffset": len(bin_), "byteLength": len(t)})
        bin_ += t + b"\0" * (-len(t) % 4)
    js = {
        "asset": {"version": "2.0", "generator": "VideoMaker prueba"},
        "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0, "name": "Cubo"}],
        "meshes": [{"primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}, "indices": 3, "material": 0}]}],
        "materials": [{"pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0.0, "roughnessFactor": 0.55}}],
        "textures": [{"source": 0, "sampler": 0}], "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}],
        "images": [{"bufferView": 6, "mimeType": "image/png"}],
        "animations": [{"name": "giro", "samplers": [{"input": 4, "output": 5, "interpolation": "LINEAR"}],
                        "channels": [{"sampler": 0, "target": {"node": 0, "path": "rotation"}}]}],
        "accessors": [
            {"bufferView": 0, "componentType": 5126, "count": 24, "type": "VEC3", "min": [-0.5] * 3, "max": [0.5] * 3},
            {"bufferView": 1, "componentType": 5126, "count": 24, "type": "VEC3"},
            {"bufferView": 2, "componentType": 5126, "count": 24, "type": "VEC2"},
            {"bufferView": 3, "componentType": 5123, "count": 36, "type": "SCALAR"},
            {"bufferView": 4, "componentType": 5126, "count": 3, "type": "SCALAR", "min": [0], "max": [2]},
            {"bufferView": 5, "componentType": 5126, "count": 3, "type": "VEC4"},
        ],
        "bufferViews": vistas, "buffers": [{"byteLength": len(bin_)}],
    }
    j = json.dumps(js, separators=(",", ":")).encode()
    j += b" " * (-len(j) % 4)
    total = 12 + 8 + len(j) + 8 + len(bin_)
    return (struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<II", len(j), 0x4E4F534A) + j
            + struct.pack("<II", len(bin_), 0x004E4942) + bytes(bin_))


def main() -> None:
    SALIDA.mkdir(exist_ok=True)
    c, n, r = ladrillos()
    c.save(SALIDA / "ladrillos_color.png"); n.save(SALIDA / "ladrillos_normal.png"); r.save(SALIDA / "ladrillos_rugosidad.png")
    (SALIDA / "cielo.hdr").write_bytes(rgbe(cielo()))
    buf = io.BytesIO(); c.resize((128, 128)).save(buf, "PNG")
    (SALIDA / "cubo_prueba.glb").write_bytes(glb_cubo(buf.getvalue()))
    for f in sorted(SALIDA.iterdir()):
        print(f"{f.name}: {f.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
