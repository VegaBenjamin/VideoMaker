"""Lanzador único de VideoMaker.

Uso:  .\\vm.cmd <comando> [argumentos]

Cada comando vive en scripts/comandos/<comando>.py (guiones -> guiones bajos) y expone
`main(argv: list[str]) -> int | None` más una constante `AYUDA` de una línea.
"""
from __future__ import annotations

import importlib
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))


def _comandos() -> dict[str, Path]:
    return {
        p.stem.replace("_", "-"): p
        for p in sorted((AQUI / "comandos").glob("*.py"))
        if not p.stem.startswith("_")
    }


def _ayuda() -> int:
    print("VideoMaker — comandos disponibles (.\\vm.cmd <comando> --help para el detalle):\n")
    for nombre, ruta in _comandos().items():
        try:
            mod = importlib.import_module(f"comandos.{ruta.stem}")
            desc = getattr(mod, "AYUDA", "")
        except Exception as exc:  # un comando roto no debe ocultar a los demás
            desc = f"(no se pudo cargar: {exc})"
        print(f"  {nombre:<20} {desc}")
    return 0


def main() -> int:
    for flujo in (sys.stdout, sys.stderr):
        try:
            flujo.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
    if len(sys.argv) < 2 or sys.argv[1] in ("ayuda", "help", "-h", "--help"):
        return _ayuda()
    nombre = sys.argv[1]
    comandos = _comandos()
    if nombre not in comandos:
        print(f"[vm] Comando desconocido: {nombre}\n")
        _ayuda()
        return 2
    mod = importlib.import_module(f"comandos.{comandos[nombre].stem}")
    resultado = mod.main(sys.argv[2:])
    return int(resultado or 0)


if __name__ == "__main__":
    sys.exit(main())
