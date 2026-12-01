"""Regenera el set de efectos de sonido procedurales en assets/sfx/."""
from __future__ import annotations

import argparse

from vmlib import ASSETS_DIR, info, sintesis

AYUDA = "Regenera el set de efectos de sonido procedurales en assets/sfx/"


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm sfx", description=AYUDA)
    ap.add_argument("--solo", nargs="+", metavar="NOMBRE", help="regenera solo estos efectos")
    ap.add_argument("--listar", action="store_true", help="lista los efectos disponibles y sale")
    args = ap.parse_args(argv)

    if args.listar:
        for n, d in sintesis.DESCRIPCIONES.items():
            print(f"{n:<15} {d}")
        return 0
    if args.solo:
        for n in args.solo:
            if n not in sintesis.EFECTOS:
                raise SystemExit(f"[vm] Efecto desconocido: {n}. Disponibles: {', '.join(sintesis.EFECTOS)}")
    destino = ASSETS_DIR / "sfx"
    filas = sintesis.generar_set(destino, args.solo)
    for f in filas:
        info(f"{f['nombre']:<15} {f['dur']:.2f} s  pico {f['pico_db']:.1f} dBFS  rms {f['rms_db']:.1f} dBFS")
    info(f"{len(filas)} efectos escritos en {destino}")
    return 0
