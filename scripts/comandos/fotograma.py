"""fotograma: captura un cuadro de una escena HTML en el segundo indicado."""
from __future__ import annotations

import argparse
import io
import re
from pathlib import Path

from PIL import Image

from vmlib import TMP, info, ruta_video
from vmlib.navegador import ErrorEscena, Navegador, html_escenas
from vmlib.zonas import superponer_zonas

AYUDA = "Captura un cuadro de una escena (o componente/storyboard) en el segundo S; --zonas superpone las zonas no seguras"


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm fotograma", description=AYUDA)
    ap.add_argument("html", nargs="?", help="ruta del HTML de la escena, componente o storyboard")
    ap.add_argument("--video", help="carpeta del video (alternativa a <html>; usa --escena)")
    ap.add_argument("--escena", help="número de escena cuando se usa --video (p. ej. 2)")
    ap.add_argument("--storyboard", action="store_true", help="con --video, usa storyboard/ en vez de escenas/")
    ap.add_argument("--t", type=float, default=0.0, help="segundo de la escena (por defecto 0)")
    ap.add_argument("-o", "--salida", help="PNG de salida (por defecto en ~/.videomaker/tmp/fotogramas/)")
    ap.add_argument("--consulta", default="", help='parámetros de la URL, p. ej. "tema=nocturno;dur=7": separa con «;» (cmd interpreta «&» antes de que llegue a vm.cmd, '
                    'incluso entre comillas desde PowerShell); «&» también vale si llega intacto (también valen en <html> como ruta?tema=nocturno;dur=7)')
    ap.add_argument("--formato", choices=("9:16", "16:9"), help="fuerza el lienzo (1080×1920 o 1920×1080) para un HTML suelto, incluido motor/vm-3d.js; sin él, el del video")
    ap.add_argument("--zonas", action="store_true", help="superpone las zonas que tapan las apps")
    a = ap.parse_args(argv)

    if a.video:
        if not a.escena:
            ap.error("con --video indica --escena N")
        carpeta = "storyboard" if a.storyboard else "escenas"
        html = html_escenas(ruta_video(a.video), a.escena, carpeta)[0][1]
    elif a.html:
        html, _, q = a.html.partition("?")      # «escena.html?tema=nocturno»: la consulta no es parte del archivo
        html = Path(html)
        a.consulta = a.consulta or q
    else:
        ap.error("indica un <html> o --video <video> --escena N")

    a.consulta = a.consulta.replace(";", "&")      # «;» = separador alternativo de parámetros (el «&» lo rompe cmd)
    try:
        with Navegador() as nav:
            if a.formato:
                nav.lienzo_forzado(*(1920, 1080) if a.formato == "16:9" else (1080, 1920))
            pag = nav.abrir(html, consulta="?" + a.consulta.lstrip("?") if a.consulta else "")
            pag.seek(a.t)
            png = pag.capturar("png")
            pag.comprobar()
            for aviso_pagina in dict.fromkeys(pag.avisos):
                print(f"[vm][aviso] {html.name}: {aviso_pagina}")
    except ErrorEscena as exc:
        print(f"[vm][error] {exc}")
        return 1

    img = Image.open(io.BytesIO(png)).convert("RGB")
    if a.zonas:
        img = superponer_zonas(img)
    if a.salida:
        salida = Path(a.salida)
    else:
        # El nombre incluye las dos carpetas superiores para que escenas homónimas no se pisen.
        ruta = Path(html).resolve()
        prefijo = "_".join(p for p in ruta.parts[-3:-1])
        salida = TMP / "fotogramas" / f"{prefijo}_{ruta.stem}_t{a.t:g}{'_' + re.sub(r'[^A-Za-z0-9=.-]+', '_', a.consulta) if a.consulta else ''}{'_zonas' if a.zonas else ''}.png"
    salida.parent.mkdir(parents=True, exist_ok=True)
    img.save(salida)
    info(f"Fotograma ({pag.id or html.stem}, t={a.t:g} s, duración {pag.duracion:g} s) -> {salida}")
    return 0
