"""Capas opcionales por intervalo. El MP4 base nunca se vuelve a capturar por un rótulo."""
from __future__ import annotations

import re
import subprocess
from pathlib import Path

from . import cache_render, info, tmp_video
from .navegador import Navegador


def intervalos(video: Path, tiempos: dict):
    """capas/escena_01.0-45.html usa cuadros locales [0, 45)."""
    escenas = {e["id"]: e for e in tiempos["escenas"]}
    for html in sorted((video / "capas").glob("escena_*.html")):
        m = re.fullmatch(r"(escena_\d+)\.(\d+)-(\d+)\.html", html.name)
        if not m or m[1] not in escenas:
            raise SystemExit(f"[vm][error] Capa desconocida: {html.name}. Usa escena_NN.inicio-fin.html")
        esc = escenas[m[1]]
        i, fin = int(m[2]), int(m[3])
        if not 0 <= i < fin <= esc["cuadros"]:
            raise SystemExit(f"[vm][error] Intervalo fuera de {m[1]}: {html.name}")
        yield html, esc, i, fin


def preparar(video: Path, tiempos: dict):
    fps = tiempos["fps"]
    capas = []
    nav = None
    try:
        for html, esc, i, fin in intervalos(video, tiempos):
            clave = cache_render.clave(html, esc, fps, {"capa": 1, "inicio": esc["inicio"],
                                                     **cache_render.parametros_render(video)})
            archivo = tmp_video(video, "capas") / (html.stem + "-" + clave + ".mov")
            if not archivo.is_file():
                if nav is None:
                    nav = Navegador()
                    nav.lanzar()
                info(f"{html.name}: {fin-i} cuadros de capa")
                capturar(nav, html, archivo, i, fin, fps)
            capas.append((archivo, esc["cuadro_inicio"] + i, fin - i))
    finally:
        if nav:
            nav.cerrar()
    return capas


def capturar(nav, html, archivo, i, fin, fps):
    pag = nav.abrir(html)
    pag.cdp.send("Emulation.setDefaultBackgroundColorOverride", {"color": {"r":0,"g":0,"b":0,"a":0}})
    temporal = archivo.with_suffix(".tmp.mov")
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-framerate", str(fps),
           "-c:v", "png", "-i", "-", "-c:v", "qtrle", "-pix_fmt", "argb", str(temporal)]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as ff:
        try:
            for n in range(i, fin):
                pag.seek(n / fps)
                ff.stdin.write(pag.capturar())
                pag.comprobar()
        finally:
            ff.stdin.close()
            pag.page.close()
    if ff.returncode:
        raise SystemExit(f"[vm][error] No se pudo codificar {html.name}")
    temporal.replace(archivo)
