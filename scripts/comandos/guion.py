"""guion: lee la sección `## Texto` de guion.md y bloquea el guion que entrega el usuario.

  vm guion texto <video>   imprime la narración extraída (una línea por cita, con [PERSONAJE] si lo hay)
  vm guion fijar <video>   escribe guion.lock (sha1 de la narración normalizada); desde entonces
                           `vm validar` falla si la narración del guion cambia
"""
from __future__ import annotations

import argparse

from vmlib import guion as g
from vmlib import ruta_video

AYUDA = "Guion: «texto» imprime la narración de la sección ## Texto; «fijar» la bloquea (guion.lock)"


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm guion", description=AYUDA)
    ap.add_argument("accion", choices=["texto", "fijar"])
    ap.add_argument("video", help="carpeta del video (o su nombre dentro de videos/)")
    a = ap.parse_args(argv)
    video = ruta_video(a.video)
    if a.accion == "texto":
        t = g.leer_texto(video / "guion.md")
        if not t:
            print("[vm][error] guion.md no tiene sección `## Texto` con líneas de narración (`> texto`).")
            return 1
        for personaje, texto in t["narracion"]:
            print(f"[{personaje}] {texto}" if personaje else texto)
        for p in t["pantalla"]:
            print(f"Pantalla: {p}")
        return 0
    datos = g.fijar(video)
    print(f"[vm] guion.lock escrito: {datos['palabras']} palabras (sha1 {datos['sha1'][:10]}…). "
          "El guion queda bloqueado: no se cambia sin que el usuario lo pida.")
    return 0
