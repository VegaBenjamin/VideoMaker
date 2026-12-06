"""piezas <video>: tabla pieza del mundo -> archivo -> escenas que la usan.

Con --pieza X imprime solo las escenas afectadas («3,7,12»), listas para `vm render --escena`.
"""
from __future__ import annotations

import argparse

from vmlib import ruta_video
from vmlib.mundo import mapa_piezas, piezas_de_escena
from vmlib.navegador import html_escenas

AYUDA = "Piezas del mundo compartido: archivo que las define y escenas que las usan (--pieza X: lista para render --escena)"


def _numeros(ids: list[str]) -> str:
    return ",".join(str(int(i.split("_")[-1])) for i in ids)


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm piezas", description=AYUDA)
    ap.add_argument("video", help="carpeta del video (o su nombre dentro de videos/)")
    ap.add_argument("--pieza", help="id de una pieza (o nombre de un archivo de mundo, p. ej. base): solo sus escenas")
    a = ap.parse_args(argv)
    video = ruta_video(a.video)
    mapa = mapa_piezas(video)
    if not mapa:
        print(f"[vm] {video.name} no tiene mundo (escenas/mundo.js o escenas/mundo/*.js)")
        return 0
    uso = {ide: piezas_de_escena(html, mapa) for ide, html in html_escenas(video)}
    if a.pieza:
        x = a.pieza
        if x in mapa:
            ids = [i for i, u in uso.items() if x in u["monta"]]
        else:  # archivo de mundo: todas las escenas que lo cargan (base.js, mundo.js…)
            ids = [i for i, u in uso.items() if any(c.rsplit("/", 1)[-1].removesuffix(".js") == x or c == x for c in u["cargados"])]
            if not ids:
                print(f"[vm][error] «{x}» no es una pieza ni un archivo de mundo. Piezas: {', '.join(sorted(mapa))}")
                return 1
        print(_numeros(ids))
        return 0
    ancho = max(len(p) for p in mapa)
    ancho_a = max(len(d["archivo"]) for d in mapa.values())
    print(f"{'pieza':<{ancho}}  {'archivo':<{ancho_a}}  escenas")
    for pid in sorted(mapa):
        ids = [i for i, u in uso.items() if pid in u["monta"]]
        print(f"{pid:<{ancho}}  {mapa[pid]['archivo']:<{ancho_a}}  {_numeros(ids) or '—'}")
    for ide, u in uso.items():
        if u["sin_cargar"]:
            print(f"[vm][aviso] {ide}: monta piezas cuyo archivo no carga: {', '.join(u['sin_cargar'])}")
    return 0
