"""nuevo "<tema>" [--fecha AAAA-MM-DD]: crea la carpeta de un video nuevo."""
from __future__ import annotations

import argparse
import re
import sys
from datetime import date

from vmlib import VIDEOS_DIR, ahora_iso, aviso, config, env, escribir_json, info, slug

AYUDA = "Crea videos/AAAA-MM-DD_slug/ con subcarpetas y estado.json; imprime la ruta"

SUBCARPETAS = ("storyboard", "audio", "escenas", "revision")


CARACTERES_VIDEO = 900   # narración típica de 60 a 70 s


def _avisar_voz() -> None:
    """Dice desde el principio si la voz por defecto alcanza para un video (consulta la cuota; no gasta)."""
    if config()["voz"]["proveedor"] != "elevenlabs" or not env("ELEVENLABS_API_KEY"):
        return
    from vmlib.tts.elevenlabs import ElevenLabs
    quedan = ElevenLabs().disponibles()
    if quedan is not None and quedan < CARACTERES_VIDEO:
        aviso(f"ElevenLabs: quedan {quedan} caracteres y un video usa unos {CARACTERES_VIDEO}. "
              f"Si no alcanzan, la voz saldrá con {config()['voz'].get('respaldo')}.")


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
    _avisar_voz()
    info(f"Video creado ({', '.join(SUBCARPETAS)} y estado.json)")
    print(carpeta)  # última línea: solo la ruta
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
