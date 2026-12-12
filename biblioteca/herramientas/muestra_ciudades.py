"""muestra_ciudades: las ocho ciudades-en-bioma en 1920×1080 con el marco 9:16, y su mosaico.

  python biblioteca/herramientas/muestra_ciudades.py <carpeta_salida> [--vista 0|1|2] [--tema T] [--ext M]
                                                     [--biomas desierto,bosque,…] [--velo [F]]
  .\\vm.cmd biblioteca muestra ciudades <carpeta_salida>        (atajo: mismo script)

Deja ciudad_<bioma>.png (vista 0 = aérea tres cuartos baja; 1 = a nivel de suelo; 2 = aérea media) y
mosaico_ciudades.png. Usa motor/pruebas/demo_metropolis.html. Si existe biblioteca/piezas/carretera.js, el demo
conecta carreteras a las salidas de la ciudad (cuando ciudad.js las ofrezca).
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import muestra as M  # noqa: E402

RAIZ = M.RAIZ
BIOMAS = ["desierto", "bosque", "selva", "pradera", "montana", "costa", "sabana", "bosque_otono"]


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="muestra_ciudades", description=__doc__.split("\n\n")[0])
    ap.add_argument("salida", help="carpeta de salida")
    ap.add_argument("--vista", default="0")
    ap.add_argument("--tema", default="")
    ap.add_argument("--ext", default="")
    ap.add_argument("--biomas", default=",".join(BIOMAS))
    ap.add_argument("--velo", type=float, nargs="?", const=0.12, default=0.0)
    a = ap.parse_args(argv)

    from vmlib.navegador import Navegador

    demo = RAIZ / "motor" / "pruebas" / "demo_metropolis.html"
    carretera = (RAIZ / "biblioteca" / "piezas" / "carretera.js").is_file()
    out = Path(a.salida)
    hechas, fallos = [], []
    with Navegador() as nav:
        for b in [x.strip() for x in a.biomas.split(",") if x.strip()]:
            q = f"bioma={b};vista={a.vista}" + (";carretera=1" if carretera else "") + (f";tema={a.tema}" if a.tema else "") + (f";ext={a.ext}" if a.ext else "")
            destino = out / f"ciudad_{b}.png"
            for intento in (1, 2):               # la GPU es compartida: un fallo raro se repite una vez
                try:
                    M.muestra(demo, q, 0.0, destino, titulo=f"ciudad · {b}", velo=a.velo, nav=nav)
                    hechas.append(destino)
                    print(f"[ciudades] {b} -> {destino}")
                    break
                except Exception as exc:
                    print(f"[ciudades] {b} intento {intento}: {str(exc).splitlines()[0][:200]}")
            else:
                fallos.append(b)
    if hechas:
        M.mosaico(hechas, out / "mosaico_ciudades.png", cols=2, ancho=800)
        print(f"[ciudades] mosaico -> {out / 'mosaico_ciudades.png'}")
    return 1 if fallos else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
