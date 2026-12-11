"""piezas <video>: tabla pieza del mundo -> archivo -> escenas que la usan (y piezas de biblioteca/ que cargan).

Con --pieza X imprime solo las escenas afectadas («3,7,12»), listas para `vm render --escena`.
"""
from __future__ import annotations

import argparse

from vmlib import RAIZ, ruta_video
from vmlib.cache_render import archivos_referenciados
from vmlib.mundo import mapa_piezas, piezas_de_escena
from vmlib.navegador import html_escenas

AYUDA = "Piezas del mundo compartido y de la biblioteca: archivo que las define y escenas que las usan (--pieza X: lista para render --escena)"
_BIB = RAIZ / "biblioteca" / "piezas"


def _biblioteca(htmls) -> dict[str, list[str]]:
    """{id de pieza de biblioteca: [escenas que cargan biblioteca/piezas/<id>.js]}."""
    uso: dict[str, list[str]] = {}
    for ide, html in htmls:
        for f in archivos_referenciados(html):
            if f.parent == _BIB.resolve() and f.suffix == ".js":
                uso.setdefault(f.stem, []).append(ide)
    return uso


def _numeros(ids: list[str]) -> str:
    return ",".join(str(int(i.split("_")[-1])) for i in ids)


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm piezas", description=AYUDA)
    ap.add_argument("video", help="carpeta del video (o su nombre dentro de videos/)")
    ap.add_argument("--pieza", help="id de una pieza (o nombre de un archivo de mundo, p. ej. base): solo sus escenas")
    a = ap.parse_args(argv)
    video = ruta_video(a.video)
    mapa = mapa_piezas(video)
    htmls = html_escenas(video)
    bib = _biblioteca(htmls)
    if not mapa and not bib:
        print(f"[vm] {video.name} no tiene mundo (escenas/mundo.js o escenas/mundo/*.js) ni piezas de biblioteca")
        return 0
    uso = {ide: piezas_de_escena(html, mapa) for ide, html in htmls} if mapa else {}
    if a.pieza:
        x = a.pieza
        if x not in mapa and x in bib:
            print(_numeros(bib[x]))
            return 0
        if x in mapa:
            ids = [i for i, u in uso.items() if x in u["monta"]]
        else:  # archivo de mundo: todas las escenas que lo cargan (base.js, mundo.js…)
            ids = [i for i, u in uso.items() if any(c.rsplit("/", 1)[-1].removesuffix(".js") == x or c == x for c in u["cargados"])]
            if not ids:
                print(f"[vm][error] «{x}» no es una pieza ni un archivo de mundo. Piezas: {', '.join(sorted(mapa) + sorted(bib))}")
                return 1
        print(_numeros(ids))
        return 0
    filas = [(pid, mapa[pid]["archivo"], _numeros([i for i, u in uso.items() if pid in u["monta"]]) or "—") for pid in sorted(mapa)]
    filas += [(f"{pid} (biblioteca)", f"../../../biblioteca/piezas/{pid}.js", _numeros(ids)) for pid, ids in sorted(bib.items())]
    ancho = max(len(f[0]) for f in filas)
    ancho_a = max(len(f[1]) for f in filas)
    print(f"{'pieza':<{ancho}}  {'archivo':<{ancho_a}}  escenas")
    for pid, arch, esc in filas:
        print(f"{pid:<{ancho}}  {arch:<{ancho_a}}  {esc}")
    for ide, u in uso.items():
        if u["sin_cargar"]:
            print(f"[vm][aviso] {ide}: monta piezas cuyo archivo no carga: {', '.join(u['sin_cargar'])}")
    return 0
