"""pruebas [--todo]: pruebas del proyecto, sin servicios externos ni videos reales."""
from __future__ import annotations

import argparse
import subprocess
import sys

from vmlib import RAIZ

AYUDA = "Pruebas del proyecto: unitarias (segundos) y, con --todo, un montaje completo sintético (alrededor de un minuto)"


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm pruebas", description=AYUDA)
    ap.add_argument("--todo", action="store_true", help="añade la prueba de integración (Chrome y FFmpeg)")
    a = ap.parse_args(argv)
    rc = subprocess.run([sys.executable, "-B", "-m", "unittest", "discover", "-s", "tests", "-t", "."], cwd=RAIZ).returncode
    if not rc and a.todo:
        rc = subprocess.run([sys.executable, "-B", "tests/integracion_produccion.py"], cwd=RAIZ).returncode
    return rc
