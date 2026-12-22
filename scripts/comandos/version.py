"""version listar|guardar|volver <video> [n]: versiones recuperables de un video."""
from __future__ import annotations

import argparse

from vmlib import info, ruta_video, versiones

AYUDA = "Versiones de un video: listar, guardar y volver a una anterior (cada entrega se guarda sola)"


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm version", description=AYUDA)
    ap.add_argument("accion", choices=["listar", "guardar", "volver"])
    ap.add_argument("video", help="carpeta del video (o su nombre dentro de videos/)")
    ap.add_argument("n", nargs="?", type=int, help="con volver: número de la versión")
    ap.add_argument("--nota", default="", help="con guardar: descripción breve")
    a = ap.parse_args(argv)
    video = ruta_video(a.video)
    if a.accion == "guardar":
        v, nueva = versiones.guardar(video, a.nota)
        info(f"Versión {v['n']} guardada" if nueva else f"Sin cambios respecto de la versión {v['n']}")
        return 0
    if a.accion == "volver":
        if a.n is None:
            ap.error("falta el número de la versión")
        v, resguardo = versiones.volver(video, a.n)
        info(f"{video.name} quedó como en la versión {v['n']}; lo que había quedó en la versión {resguardo['n']}")
        return 0
    lista = versiones.listar(video)
    if not lista:
        info("Sin versiones guardadas.")
    previa: dict = {}
    for v in lista:
        cambios = [k for k, c in v["archivos"].items() if previa.get(k) != c] if previa else []
        escenas = sorted({k.split("/")[1].split(".")[0] for k in cambios if k.startswith("escenas/escena_")})
        print(f"  v{v['n']}  {v['fecha'][:16]}  {v['nota']}" + (f"  · cambian {', '.join(escenas)}" if escenas else ""))
        previa = v["archivos"]
    return 0
