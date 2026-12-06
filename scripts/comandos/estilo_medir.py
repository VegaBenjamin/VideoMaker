"""estilo-medir: mide un video (o carpeta de cuadros) sin LLM para describir su estilo con números.

Entrega ritmo de cortes, paleta (k-means en Lab), luminancia, contraste, saturación, energía de
movimiento, densidad de bordes y una estimación de la franja de texto/subtítulos, más una hoja de
contacto (1 cuadro por plano). Solo usa numpy, PIL y ffmpeg.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from vmlib import escribir_json, ffprobe_json

AYUDA = "Mide un video o carpeta de cuadros (cortes, paleta, luz, movimiento, detalle, franja de texto) y hace hoja de contacto"

ANCHO = 270          # ancho de análisis (px)
MAX_CUADROS = 420    # tope de cuadros analizados (baja el fps en videos largos)
FPS_MAX = 12.0
EXT = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}


# ---------------------------------------------------------------- carga
def _sonda(ruta: Path) -> dict:
    d = ffprobe_json(ruta)
    v = next(s for s in d["streams"] if s.get("codec_type") == "video")
    num, den = (v.get("avg_frame_rate") or "0/1").split("/")
    fps = float(num) / float(den) if float(den) else 0.0
    dur = float(d.get("format", {}).get("duration") or v.get("duration") or 0)
    return {"ancho": int(v["width"]), "alto": int(v["height"]), "fps": round(fps, 3), "duracion_s": round(dur, 3)}


def cargar(origen: str | Path, fps_carpeta: float = 2.0) -> tuple[np.ndarray, float, dict]:
    """Devuelve (cuadros uint8 N×H×W×3 a ANCHO px, fps de muestreo, info del origen)."""
    ruta = Path(origen)
    if ruta.is_dir():
        archivos = sorted(p for p in ruta.iterdir() if p.suffix.lower() in EXT)
        if not archivos:
            raise SystemExit(f"[estilo-medir] Sin imágenes en {ruta}")
        w0, h0 = Image.open(archivos[0]).size
        h = round(ANCHO * h0 / w0 / 2) * 2
        cuadros = np.stack([np.asarray(Image.open(p).convert("RGB").resize((ANCHO, h), Image.BILINEAR)) for p in archivos])
        info = {"ancho": w0, "alto": h0, "fps": fps_carpeta, "duracion_s": round(len(archivos) / fps_carpeta, 3)}
        return cuadros, fps_carpeta, info
    if not ruta.exists():
        raise SystemExit(f"[estilo-medir] No existe: {ruta}")
    info = _sonda(ruta)
    fps = min(FPS_MAX, info["fps"] or FPS_MAX, MAX_CUADROS / max(info["duracion_s"], 1.0))
    h = round(ANCHO * info["alto"] / info["ancho"] / 2) * 2
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(ruta), "-vf",
           f"fps={fps:.4f},scale={ANCHO}:{h}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    crudo = subprocess.run(cmd, capture_output=True, check=True).stdout
    n = len(crudo) // (ANCHO * h * 3)
    if n < 2:
        raise SystemExit("[estilo-medir] Menos de 2 cuadros decodificados")
    cuadros = np.frombuffer(crudo[: n * ANCHO * h * 3], np.uint8).reshape(n, h, ANCHO, 3)
    return cuadros, fps, info


# ---------------------------------------------------------------- color
def a_lab(rgb: np.ndarray) -> np.ndarray:
    c = rgb.astype(np.float64) / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    m = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    xyz = c @ m.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 216 / 24389, np.cbrt(xyz), (24389 / 27 * xyz + 16) / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def lab_a_hex(lab: np.ndarray) -> str:
    fy = (lab[0] + 16) / 116
    fx, fz = fy + lab[1] / 500, fy - lab[2] / 200
    inv = lambda t: t ** 3 if t ** 3 > 216 / 24389 else (116 * t - 16) / (24389 / 27)  # noqa: E731
    xyz = np.array([inv(fx) * 0.95047, inv(fy), inv(fz) * 1.08883])
    m = np.array([[3.2404542, -1.5371385, -0.4985314], [-0.9692660, 1.8760108, 0.0415560], [0.0556434, -0.2040259, 1.0572252]])
    c = np.clip(m @ xyz, 0, 1)
    c = np.where(c > 0.0031308, 1.055 * c ** (1 / 2.4) - 0.055, 12.92 * c)
    return "#%02x%02x%02x" % tuple(int(round(v * 255)) for v in c)


def kmeans(x: np.ndarray, k: int, iters: int = 25) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(7)
    cent = [x[rng.integers(len(x))]]
    for _ in range(k - 1):                       # k-means++
        d = np.min(((x[:, None, :] - np.array(cent)[None]) ** 2).sum(-1), axis=1)
        cent.append(x[rng.choice(len(x), p=d / d.sum())] if d.sum() > 0 else x[rng.integers(len(x))])
    cent = np.array(cent)
    for _ in range(iters):
        et = ((x[:, None, :] - cent[None]) ** 2).sum(-1).argmin(1)
        nuevo = np.array([x[et == i].mean(0) if (et == i).any() else cent[i] for i in range(k)])
        if np.allclose(nuevo, cent, atol=0.05):
            break
        cent = nuevo
    return cent, np.bincount(et, minlength=k)


def paleta(cuadros: np.ndarray, k: int = 8) -> list[dict]:
    rng = np.random.default_rng(3)
    pix = cuadros[:: max(1, len(cuadros) // 60)].reshape(-1, 3)
    pix = pix[rng.choice(len(pix), min(len(pix), 12000), replace=False)]
    cent, cont = kmeans(a_lab(pix), k)
    orden = np.argsort(-cont)
    return [{"hex": lab_a_hex(cent[i]), "lab": [round(float(v), 1) for v in cent[i]],
             "pct": round(100 * float(cont[i]) / cont.sum(), 1)} for i in orden]


def fondo_dominante(cuadros: np.ndarray, pal: list[dict]) -> dict:
    n, h, w, _ = cuadros.shape
    m = max(2, h // 20)
    borde = np.concatenate([cuadros[:, :m].reshape(-1, 3), cuadros[:, -m:].reshape(-1, 3),
                            cuadros[:, :, :m].reshape(-1, 3), cuadros[:, :, -m:].reshape(-1, 3)])
    borde = borde[:: max(1, len(borde) // 20000)]
    lab = a_lab(borde)
    cent = np.array([p["lab"] for p in pal])
    idx = ((lab[:, None, :] - cent[None]) ** 2).sum(-1).argmin(1)
    cont = np.bincount(idx, minlength=len(pal))
    i = int(cont.argmax())
    return {"hex": pal[i]["hex"], "pct_borde": round(100 * float(cont[i]) / cont.sum(), 1)}


# ---------------------------------------------------------------- señales
def gris(c: np.ndarray) -> np.ndarray:
    return (c[..., 0] * 0.299 + c[..., 1] * 0.587 + c[..., 2] * 0.114).astype(np.float32)


def cortes(g: np.ndarray, fps: float) -> list[int]:
    """Índices de cuadro donde empieza un plano nuevo (cambio brusco frente al entorno)."""
    peq = g[:, ::6, ::6]
    d = np.abs(np.diff(peq, axis=0)).mean(axis=(1, 2))
    hist = np.stack([np.histogram(f, bins=32, range=(0, 255))[0] for f in g[:, ::3, ::3]]).astype(np.float32)
    hist /= hist.sum(1, keepdims=True)
    dh = 0.5 * np.abs(np.diff(hist, axis=0)).sum(1)
    res: list[int] = []
    for i in range(len(d)):
        vec = [d[j] for j in range(max(0, i - 3), min(len(d), i + 4)) if j != i]
        ref = max(float(np.mean(vec)) if vec else 0.0, 1.0)
        if (d[i] > 18 and d[i] > 3.5 * ref) or (d[i] > 10 and dh[i] > 0.35 and d[i] > 3.0 * ref):
            if not res or i + 1 - res[-1] >= max(2, int(0.25 * fps)):
                res.append(i + 1)
    return res


def energia(g: np.ndarray, inicios: list[int]) -> tuple[np.ndarray, np.ndarray]:
    """Diferencia media absoluta (en % de 255) entre cuadros consecutivos, sin los saltos de corte."""
    n, h, w = g.shape
    peq = g[:, : h // 4 * 4, : w // 4 * 4].reshape(n, h // 4, 4, w // 4, 4).mean(axis=(2, 4))
    d = np.abs(np.diff(peq, axis=0)).mean(axis=(1, 2)) / 2.55
    saltos = {i - 1 for i in inicios}
    keep = np.array([i not in saltos for i in range(len(d))])
    return d, keep


def banda_texto(g: np.ndarray) -> dict:
    """Estima la franja vertical con bordes finos de alto contraste que cambian a menudo (texto)."""
    n, h, w = g.shape
    gx = np.abs(np.diff(g, axis=2)) > 70
    dens = gx.mean(axis=2)                       # n × h : densidad de bordes fuertes por fila
    ks = np.ones(5) / 5
    dens = np.apply_along_axis(lambda r: np.convolve(r, ks, "same"), 1, dens)
    puntaje = dens.mean(0) * (dens.std(0) + 1e-4)
    puntaje = np.convolve(puntaje, np.ones(9) / 9, "same")
    if puntaje.max() <= 0:
        return {"hay": False}
    pico = int(puntaje.argmax())
    umbral = 0.4 * puntaje[pico]
    a = b = pico
    while a > 0 and puntaje[a - 1] > umbral:
        a -= 1
    while b < h - 1 and puntaje[b + 1] > umbral:
        b += 1
    densidad_pico = float(dens[:, a:b + 1].mean())
    variab = float(dens[:, a:b + 1].mean(1).std() / (densidad_pico + 1e-6))
    ok = densidad_pico > 0.02 and variab > 0.15
    return {"hay": bool(ok), "estimacion": True, "y0": round(a / h, 3), "y1": round((b + 1) / h, 3),
            "centro": round((a + b) / 2 / h, 3), "confianza": "media" if ok and variab > 0.4 else "baja"}


def pct(a: np.ndarray, q: float) -> float:
    return float(np.percentile(a, q)) if len(a) else 0.0


def medir_cuadros(cuadros: np.ndarray, fps: float, info: dict) -> tuple[dict, list[int]]:
    n = len(cuadros)
    g = gris(cuadros)
    ini = [0] + cortes(g, fps)
    fin = ini[1:] + [n]
    tiempos_corte = [round(i / fps, 2) for i in ini[1:]]
    dur = [(f - i) / fps for i, f in zip(ini, fin)]
    total = n / fps
    pal = paleta(cuadros)
    hsv_s = (cuadros.max(-1).astype(np.float32) - cuadros.min(-1)) / np.maximum(cuadros.max(-1), 1)
    lum = a_lab(cuadros[:, ::4, ::4])[..., 0]    # L* 0-100
    por_plano = []
    for i, f in zip(ini, fin):
        l = lum[i:f]
        por_plano.append({"t": round(i / fps, 2), "dur": round((f - i) / fps, 2), "lum_media": round(float(l.mean()), 1),
                          "contraste": round(pct(l, 95) - pct(l, 5), 1), "saturacion": round(float(hsv_s[i:f, ::4, ::4].mean()), 3)})
    d, keep = energia(g, ini)
    dm = d[keep] if keep.any() else d
    gx = np.abs(np.diff(g, axis=2))[:, :-1, :] + np.abs(np.diff(g, axis=1))[:, :, :-1]
    med = {
        "origen": info.get("origen"), "resolucion": f"{info['ancho']}x{info['alto']}", "fps": info["fps"],
        "duracion_s": info["duracion_s"], "muestreo": {"fps": round(fps, 2), "cuadros": n, "ancho": cuadros.shape[2]},
        "cortes": {"n": len(tiempos_corte), "tiempos": tiempos_corte, "por_s": round(len(tiempos_corte) / total, 3),
                   "dur_plano": {"media": round(float(np.mean(dur)), 2), "mediana": round(float(np.median(dur)), 2),
                                 "p10": round(pct(np.array(dur), 10), 2), "p90": round(pct(np.array(dur), 90), 2)}},
        "paleta": pal, "fondo": fondo_dominante(cuadros, pal),
        "luminancia": {"media": round(float(lum.mean()), 1), "p5": round(pct(lum, 5), 1), "p95": round(pct(lum, 95), 1),
                       "contraste": round(pct(lum, 95) - pct(lum, 5), 1)},
        "saturacion_media": round(float(hsv_s.mean()), 3),
        "por_plano": por_plano,
        "movimiento": {"mediana": round(float(np.median(dm)), 3), "p90": round(pct(dm, 90), 3),
                       "quieto_pct": round(100 * float((dm < 0.25).mean()), 1), "unidad": "% de 255 por cuadro muestreado"},
        "detalle": {"densidad_bordes": round(float((gx > 40).mean()), 4)},
        "texto": banda_texto(g),
    }
    return med, ini


def hoja_contacto(cuadros: np.ndarray, ini: list[int], fps: float, salida: Path, maximo: int = 24) -> None:
    fin = ini[1:] + [len(cuadros)]
    pasos = ini if len(ini) <= maximo else [ini[int(i)] for i in np.linspace(0, len(ini) - 1, maximo)]
    idx = []
    for i in pasos:
        j = ini.index(i)
        idx.append((i + fin[j]) // 2 if fin[j] - i > 1 else i)
    h, w = cuadros.shape[1:3]
    cols = 6
    filas = -(-len(idx) // cols)
    hoja = Image.new("RGB", (cols * w, filas * h), (20, 20, 20))
    dib = ImageDraw.Draw(hoja)
    for k, i in enumerate(idx):
        x, y = (k % cols) * w, (k // cols) * h
        hoja.paste(Image.fromarray(cuadros[i]), (x, y))
        dib.rectangle([x, y, x + 52, y + 12], fill=(0, 0, 0))
        dib.text((x + 3, y + 1), f"{i / fps:.1f}s", fill=(255, 255, 255))
    salida.parent.mkdir(parents=True, exist_ok=True)
    hoja.save(salida, quality=85)


def medir(origen: str | Path, hoja: Path | None = None, fps_carpeta: float = 2.0) -> dict:
    cuadros, fps, info = cargar(origen, fps_carpeta)
    info["origen"] = str(Path(origen).resolve())
    med, ini = medir_cuadros(cuadros, fps, info)
    if hoja:
        hoja_contacto(cuadros, ini, fps, hoja)
        med["hoja_contacto"] = str(hoja)
    return med


def resumen(m: dict) -> str:
    c, l, mv, t = m["cortes"], m["luminancia"], m["movimiento"], m["texto"]
    pl = m["por_plano"]
    lineas = [
        f"{Path(m['origen'] or '?').name}: {m['resolucion']} · {m['fps']} fps · {m['duracion_s']} s",
        f"Cortes: {c['n']} ({c['por_s']}/s) · plano media {c['dur_plano']['media']} s, mediana {c['dur_plano']['mediana']} s, "
        f"p10 {c['dur_plano']['p10']} s, p90 {c['dur_plano']['p90']} s",
        "Paleta: " + ", ".join(f"{p['hex']} {p['pct']:.0f}%" for p in m["paleta"]),
        f"Fondo dominante: {m['fondo']['hex']} ({m['fondo']['pct_borde']}% del borde)",
        f"Luminancia (L* 0-100): media {l['media']}, p5 {l['p5']}, p95 {l['p95']}, contraste {l['contraste']}",
        f"Por plano: media {min(p['lum_media'] for p in pl)}–{max(p['lum_media'] for p in pl)}, "
        f"contraste {min(p['contraste'] for p in pl)}–{max(p['contraste'] for p in pl)}",
        f"Saturación media: {m['saturacion_media']}",
        f"Movimiento (% por cuadro): mediana {mv['mediana']}, p90 {mv['p90']}, quieto {mv['quieto_pct']}%",
        f"Detalle (densidad de bordes): {m['detalle']['densidad_bordes']}",
    ]
    if t.get("hay"):
        lineas.append(f"Franja de texto (estimación, {t['confianza']}): y {t['y0']:.2f}–{t['y1']:.2f} del alto (centro {t['centro']:.2f})")
    else:
        lineas.append("Franja de texto: no detectada (estimación)")
    if m.get("hoja_contacto"):
        lineas.append(f"Hoja de contacto: {m['hoja_contacto']}")
    return "\n".join(lineas)


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm estilo-medir", description=AYUDA)
    ap.add_argument("origen", help="video .mp4 o carpeta de cuadros")
    ap.add_argument("--salida", help="ruta del JSON (por defecto solo se imprime el resumen)")
    ap.add_argument("--hoja", help="ruta del .jpg de la hoja de contacto")
    ap.add_argument("--fps-carpeta", type=float, default=2.0, help="cuadros por segundo de una carpeta de cuadros")
    a = ap.parse_args(argv)
    m = medir(a.origen, Path(a.hoja) if a.hoja else None, a.fps_carpeta)
    if a.salida:
        escribir_json(a.salida, m)
    print(resumen(m))
    if a.salida:
        print(f"JSON: {a.salida}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
