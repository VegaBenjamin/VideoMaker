"""nuevo "<tema>" [--fecha AAAA-MM-DD]: crea la carpeta de un video nuevo."""
from __future__ import annotations

import argparse
import re
import sys
from datetime import date

from vmlib import VIDEOS_DIR, ahora_iso, escribir_json, info, slug

AYUDA = "Crea videos/AAAA-MM-DD_slug/ con subcarpetas y estado.json; imprime la ruta"

SUBCARPETAS = ("storyboard", "audio", "escenas", "revision")


def main(argv: list[str]) -> int:
    p = argparse.ArgumentParser(prog="vm nuevo", description=AYUDA)
    p.add_argument("tema", help="tema del video (se convierte en el slug de la carpeta)")
    p.add_argument("--fecha", help="AAAA-MM-DD (por defecto hoy)")
    a = p.parse_args(argv)

    fecha = a.fecha or date.today().isoformat()
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", fecha):
        print(f"[vm] --fecha debe tener el formato AAAA-MM-DD (recibí '{fecha}')", file=sys.stderr)
        return 1
    try:
        date.fromisoformat(fecha)
    except ValueError:
        print(f"[vm] La fecha '{fecha}' no existe en el calendario", file=sys.stderr)
        return 1
    if not a.tema.strip():
        print("[vm] El tema no puede estar vacío", file=sys.stderr)
        return 1

    carpeta = VIDEOS_DIR / f"{fecha}_{slug(a.tema)}"
    if carpeta.exists():
        print(f"[vm] Ya existe {carpeta}. Usa otro tema o --fecha.", file=sys.stderr)
        return 1
    for s in SUBCARPETAS:
        (carpeta / s).mkdir(parents=True)
    escribir_json(carpeta / "estado.json",
                  {"creado": ahora_iso(), "tema": a.tema.strip(), "etapas": [], "externos": []})
    info(f"Video creado ({', '.join(SUBCARPETAS)} y estado.json)")
    print(carpeta)  # última línea: solo la ruta
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
