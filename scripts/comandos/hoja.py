"""hoja: una sola imagen con varios instantes de una escena (autocontrol barato en tokens).

En vez de abrir 5–10 PNG de 1080×1920, el animador mira una hoja de contacto reducida con los
instantes clave de la escena (inicio, cada `VM.cue` o instantes pedidos, final), con las zonas no
seguras superpuestas y el segundo de cada cuadro rotulado. Imprime solo la ruta y los avisos.
"""
from __future__ import annotations

import argparse
import io
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from vmlib import aviso, info, ruta_video
from vmlib.navegador import ErrorEscena, Navegador, html_escenas
from vmlib.zonas import superponer_zonas

AYUDA = "Hoja de contacto de una escena: N instantes en una imagen reducida, con zonas (autocontrol barato)"

ANCHO_CUADRO = 270  # 1/4 de 1080: legible para revisar composición sin gastar tokens


def instantes_por_defecto(duracion: float, n: int) -> list[float]:
    if n <= 1:
        return [0.0]
    fin = max(duracion - 1 / 30, 0.0)
    return [round(fin * k / (n - 1), 2) for k in range(n)]


def armar(cuadros: list[tuple[float, Image.Image]], columnas: int) -> Image.Image:
    alto = int(ANCHO_CUADRO * 1920 / 1080)
    filas = math.ceil(len(cuadros) / columnas)
    hoja = Image.new("RGB", (columnas * ANCHO_CUADRO + (columnas - 1) * 6, filas * (alto + 22)), (20, 20, 20))
    d = ImageDraw.Draw(hoja)
    try:
        fuente = ImageFont.truetype("arial.ttf", 16)
    except OSError:
        fuente = ImageFont.load_default()
    for k, (t, img) in enumerate(cuadros):
        x, y = (k % columnas) * (ANCHO_CUADRO + 6), (k // columnas) * (alto + 22)
        hoja.paste(img.resize((ANCHO_CUADRO, alto), Image.LANCZOS), (x, y + 22))
        d.text((x + 4, y + 3), f"t = {t:g} s", fill=(235, 235, 235), font=fuente)
    return hoja


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm hoja", description=AYUDA)
    ap.add_argument("video", help="carpeta del video (o su nombre dentro de videos/)")
    ap.add_argument("escena", help="número de escena (p. ej. 3)")
    ap.add_argument("--t", help="instantes separados por coma (p. ej. 0,1.2,3.5); por defecto, repartidos")
    ap.add_argument("-n", type=int, default=6, help="cuántos instantes si no se dan con --t (por defecto 6)")
    ap.add_argument("--storyboard", action="store_true", help="usa storyboard/ en vez de escenas/")
    ap.add_argument("--sin-zonas", action="store_true", help="no superpone las zonas no seguras")
    a = ap.parse_args(argv)

    video = ruta_video(a.video)
    carpeta = "storyboard" if a.storyboard else "escenas"
    html = html_escenas(video, a.escena, carpeta)[0][1]
    cuadros = []
    try:
        with Navegador() as nav:
            pag = nav.abrir(html)
            ts = [float(x) for x in a.t.split(",")] if a.t else instantes_por_defecto(pag.duracion, a.n)
            for t in ts:
                pag.seek(min(max(t, 0.0), pag.duracion))
                img = Image.open(io.BytesIO(pag.capturar("jpeg", 85, 0.5))).convert("RGB")
                cuadros.append((t, img if a.sin_zonas else superponer_zonas(img)))
            pag.comprobar()
            for av in dict.fromkeys(pag.avisos):
                aviso(f"{html.name}: {av}")
    except ErrorEscena as exc:
        print(f"[vm][error] {exc}")
        return 1
    salida = video / "revision" / "hojas" / f"{html.stem}{'_storyboard' if a.storyboard else ''}.jpg"
    salida.parent.mkdir(parents=True, exist_ok=True)
    armar(cuadros, columnas=min(len(cuadros), 4)).save(salida, quality=82)
    info(f"Hoja ({len(cuadros)} instantes de {pag.duracion:g} s) -> {salida}")
    return 0
