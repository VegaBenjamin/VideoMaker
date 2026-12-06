"""estilo-comparar: compara la medición de un video candidato con la de una referencia.

Puntúa 0-100 por dimensión (80 = justo dentro de la tolerancia), nombra la peor y arma una hoja
lado a lado (referencia arriba, candidato abajo, mismos instantes relativos) para un juez con visión.
"""
from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from comandos.estilo_medir import a_lab, cargar, medir
from vmlib import escribir_json

AYUDA = "Compara un video candidato con una referencia (tabla de diferencias, puntaje por dimensión, hoja lado a lado)"

# Tolerancia = diferencia a la que el puntaje es 80. Puntaje = 100 - 20·dif/tol (0 desde 5·tol).
TOL = {
    "paleta": ("ΔE medio entre paletas", 12.0),
    "luminancia": ("|ΔL*| de la luminancia media", 8.0),
    "contraste": ("|Δ| del contraste p95-p5 (L*)", 10.0),
    "saturacion": ("|Δ| de la saturación media", 0.08),
    "cortes": ("|log2| del cociente de duración mediana de plano", 0.5),
    "movimiento": ("media de |log2| del cociente de mediana y p90", 0.7),
    "detalle": ("|log2| del cociente de densidad de bordes", 0.4),
    "texto": ("|Δ| del centro de la franja de texto (fracción del alto)", 0.08),
}
CONSEJO = {
    "paleta": "colores: acerca los tonos dominantes y su proporción a la paleta de la referencia",
    "luminancia": "luz: sube o baja el brillo medio de la escena",
    "contraste": "contraste: abre o cierra la distancia entre sombras y luces",
    "saturacion": "saturación: más o menos color vivo en el conjunto",
    "cortes": "ritmo: cambia la duración de los planos",
    "movimiento": "movimiento: más o menos desplazamiento por cuadro (cámara, entradas, partículas)",
    "detalle": "detalle: más o menos líneas, texturas y elementos pequeños",
    "texto": "texto: coloca el texto/subtítulo en la franja vertical de la referencia",
}


def puntaje(dif: float, tol: float) -> float:
    return round(max(0.0, 100.0 - 20.0 * dif / tol), 1)


def _lr(a: float, b: float, eps: float) -> float:
    return abs(math.log2((a + eps) / (b + eps)))


def delta_paleta(a: list[dict], b: list[dict]) -> float:
    def una(x, y):
        ly = np.array([p["lab"] for p in y])
        tot = sum(p["pct"] for p in x)
        return sum(p["pct"] * float(np.sqrt(((ly - np.array(p["lab"])) ** 2).sum(1)).min()) for p in x) / tot
    return (una(a, b) + una(b, a)) / 2


def comparar_medidas(r: dict, c: dict) -> dict:
    dif = {
        "paleta": delta_paleta(r["paleta"], c["paleta"]),
        "luminancia": abs(r["luminancia"]["media"] - c["luminancia"]["media"]),
        "contraste": abs(r["luminancia"]["contraste"] - c["luminancia"]["contraste"]),
        "saturacion": abs(r["saturacion_media"] - c["saturacion_media"]),
        "cortes": _lr(r["cortes"]["dur_plano"]["mediana"], c["cortes"]["dur_plano"]["mediana"], 0.05),
        "movimiento": (_lr(r["movimiento"]["mediana"], c["movimiento"]["mediana"], 0.05)
                       + _lr(r["movimiento"]["p90"], c["movimiento"]["p90"], 0.05)) / 2,
        "detalle": _lr(r["detalle"]["densidad_bordes"], c["detalle"]["densidad_bordes"], 0.003),
    }
    tr, tc = r["texto"], c["texto"]
    if tr.get("hay") and tc.get("hay"):
        dif["texto"] = abs(tr["centro"] - tc["centro"])
    filas = []
    for k, d in dif.items():
        desc, tol = TOL[k]
        filas.append({"dimension": k, "medida": desc, "diferencia": round(d, 3), "tolerancia": tol,
                      "puntaje": puntaje(d, tol), "dentro": d <= tol})
    peor = min(filas, key=lambda f: f["puntaje"])
    valores = {
        "paleta": (", ".join(p["hex"] for p in r["paleta"][:4]), ", ".join(p["hex"] for p in c["paleta"][:4])),
        "luminancia": (r["luminancia"]["media"], c["luminancia"]["media"]),
        "contraste": (r["luminancia"]["contraste"], c["luminancia"]["contraste"]),
        "saturacion": (r["saturacion_media"], c["saturacion_media"]),
        "cortes": (r["cortes"]["dur_plano"]["mediana"], c["cortes"]["dur_plano"]["mediana"]),
        "movimiento": (r["movimiento"]["mediana"], c["movimiento"]["mediana"]),
        "detalle": (r["detalle"]["densidad_bordes"], c["detalle"]["densidad_bordes"]),
        "texto": (tr.get("centro"), tc.get("centro")),
    }
    for f in filas:
        f["referencia"], f["candidato"] = valores[f["dimension"]]
    return {"filas": filas, "global": round(float(np.mean([f["puntaje"] for f in filas])), 1),
            "peor": peor["dimension"], "corregir_primero": CONSEJO[peor["dimension"]],
            "todas_dentro": all(f["dentro"] for f in filas)}


def _cuadros_en(origen: str, relativos: list[float], ancho: int) -> list[Image.Image]:
    cu, fps, _ = cargar(origen)
    out = []
    for t in relativos:
        i = min(len(cu) - 1, int(t * len(cu)))
        im = Image.fromarray(cu[i])
        im.thumbnail((ancho, round(ancho * 16 / 9)))      # cabe en una celda 9:16, sin deformar
        celda = Image.new("RGB", (ancho, round(ancho * 16 / 9)), (15, 15, 15))
        celda.paste(im, ((ancho - im.width) // 2, (celda.height - im.height) // 2))
        out.append(celda)
    return out


def hoja_lado_a_lado(ref: dict, cand: dict, salida: Path, n: int = 8) -> None:
    rel = [(i + 0.5) / n for i in range(n)]
    a = _cuadros_en(ref["origen"], rel, 180)
    b = _cuadros_en(cand["origen"], rel, 180)
    h = max(max(i.height for i in a), max(i.height for i in b))
    hoja = Image.new("RGB", (180 * n, 2 * h + 28), (15, 15, 15))
    d = ImageDraw.Draw(hoja)
    for k in range(n):
        hoja.paste(a[k], (180 * k, 14))
        hoja.paste(b[k], (180 * k, h + 28))
    d.text((4, 1), "REFERENCIA (arriba)", fill=(255, 220, 80))
    d.text((4, h + 15), "CANDIDATO (abajo)", fill=(120, 220, 255))
    salida.parent.mkdir(parents=True, exist_ok=True)
    hoja.save(salida, quality=85)


def _medida(x: str) -> dict:
    p = Path(x)
    if p.suffix.lower() == ".json" and p.is_file():
        return json.loads(p.read_text(encoding="utf-8"))
    return medir(p)


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm estilo-comparar", description=AYUDA)
    ap.add_argument("referencia", help="video, carpeta de cuadros o JSON de estilo-medir")
    ap.add_argument("candidato", help="video, carpeta de cuadros o JSON de estilo-medir")
    ap.add_argument("--hoja", help="ruta del .jpg de la hoja lado a lado")
    ap.add_argument("--salida", help="ruta del JSON con el resultado")
    a = ap.parse_args(argv)
    r, c = _medida(a.referencia), _medida(a.candidato)
    res = comparar_medidas(r, c)
    print(f"{'dimensión':<11} {'referencia':>22} {'candidato':>22} {'dif':>7} {'tol':>6} {'pts':>5}")
    for f in res["filas"]:
        print(f"{f['dimension']:<11} {str(f['referencia']):>22} {str(f['candidato']):>22} "
              f"{f['diferencia']:>7} {f['tolerancia']:>6} {f['puntaje']:>5}" + ("" if f["dentro"] else "  *"))
    print(f"Global {res['global']}/100 · {'todo dentro de tolerancia' if res['todas_dentro'] else '* = fuera de tolerancia'}")
    print(f"Corrige primero: {res['corregir_primero']} (peor: {res['peor']})")
    if a.hoja:
        if r.get("origen") and c.get("origen") and Path(r["origen"]).exists() and Path(c["origen"]).exists():
            hoja_lado_a_lado(r, c, Path(a.hoja))
            res["hoja"] = a.hoja
            print(f"Hoja lado a lado: {a.hoja}")
        else:
            print("[estilo-comparar] No se hizo la hoja: faltan los videos de origen (el JSON no basta).")
    if a.salida:
        escribir_json(a.salida, {"referencia": r.get("origen"), "candidato": c.get("origen"), **res})
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
