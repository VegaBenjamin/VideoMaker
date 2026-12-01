"""storyboard: renderiza storyboard/escena_NN.html a PNG y arma la hoja de contacto storyboard/hoja.png."""
from __future__ import annotations

import argparse
import io
import textwrap
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from vmlib import FUENTES_DIR, info, leer_json, ruta_video
from vmlib.navegador import ErrorEscena, Navegador, html_escenas

AYUDA = "Renderiza el storyboard (storyboard/escena_NN.html -> PNG) y arma la hoja de contacto hoja.png"

MINIATURA = (270, 480)
COLUMNAS = 5
MARGEN = 20
ALTO_TEXTO = 150


def _fuente(nombre: str, tam: int):
    try:
        return ImageFont.truetype(str(FUENTES_DIR / nombre), tam)
    except OSError:
        return ImageFont.load_default()


def armar_hoja(items: list[dict], salida: Path) -> None:
    """items: [{id, png, proposito, narracion}] -> hoja de contacto con miniaturas rotuladas."""
    cols = min(COLUMNAS, max(1, len(items)))
    filas = -(-len(items) // cols)
    ancho_celda, alto_celda = MINIATURA[0] + MARGEN, MINIATURA[1] + ALTO_TEXTO + MARGEN
    hoja = Image.new("RGB", (cols * ancho_celda + MARGEN, filas * alto_celda + MARGEN), (24, 24, 28))
    d = ImageDraw.Draw(hoja)
    f_id, f_txt = _fuente("Poppins-Bold.ttf", 22), _fuente("Poppins-Regular.ttf", 17)
    for k, it in enumerate(items):
        x = MARGEN + (k % cols) * ancho_celda
        y = MARGEN + (k // cols) * alto_celda
        miniatura = Image.open(it["png"]).convert("RGB").resize(MINIATURA, Image.LANCZOS)
        hoja.paste(miniatura, (x, y))
        d.rectangle([x - 1, y - 1, x + MINIATURA[0], y + MINIATURA[1]], outline=(90, 90, 100))
        ty = y + MINIATURA[1] + 8
        d.text((x, ty), f"{it['id']}  ·  {it.get('proposito') or ''}", font=f_id, fill=(255, 230, 0))
        palabras = (it.get("narracion") or "").split()
        resumen = " ".join(palabras[:12]) + ("…" if len(palabras) > 12 else "")
        for linea in textwrap.wrap(resumen, 30)[:4]:
            ty += 24
            d.text((x, ty), linea, font=f_txt, fill=(220, 220, 225))
    hoja.save(salida)


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm storyboard", description=AYUDA)
    ap.add_argument("video", help="carpeta del video (o su nombre dentro de videos/)")
    ap.add_argument("--escena", help="solo esta escena (número); la hoja se arma con todas las que tengan PNG")
    a = ap.parse_args(argv)

    video = ruta_video(a.video)
    escenas = html_escenas(video, a.escena, "storyboard")
    instr = {}
    if (video / "instrucciones.json").exists():
        instr = {e["id"]: e for e in leer_json(video / "instrucciones.json").get("escenas", [])}

    errores = 0
    try:
        with Navegador() as nav:
            for ide, html in escenas:
                try:
                    pag = nav.abrir(html)
                    t = float(pag.medir("document.documentElement.getAttribute('data-t') || '1.0'"))
                    pag.seek(t)
                    png = pag.capturar("png")
                    pag.comprobar()
                    (video / "storyboard" / f"{ide}.png").write_bytes(png)
                    pag.page.close()
                    info(f"{ide}: t={t:g} s -> storyboard/{ide}.png")
                except ErrorEscena as exc:
                    errores += 1
                    print(f"[vm][error] {exc}")
    except ErrorEscena as exc:
        print(f"[vm][error] {exc}")
        return 1

    items = []
    for ide, _ in html_escenas(video, None, "storyboard"):
        png = video / "storyboard" / f"{ide}.png"
        if png.exists():
            e = instr.get(ide, {})
            items.append({"id": ide, "png": png, "proposito": e.get("proposito"), "narracion": e.get("narracion")})
    if items:
        armar_hoja(items, video / "storyboard" / "hoja.png")
        info(f"Hoja de contacto: storyboard/hoja.png ({len(items)} escenas)")
    return 1 if errores else 0
