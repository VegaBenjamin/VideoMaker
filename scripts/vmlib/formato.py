"""Formato del lienzo de un video: vertical 9:16 (1080×1920, por defecto) u horizontal 16:9 (1920×1080).

Se elige con el campo opcional `formato` de instrucciones.json ("9:16" o "16:9"). Sin el campo, o sin
instrucciones.json, todo es 1080×1920 como siempre. Las zonas seguras y la franja de subtítulos de
las apps verticales solo aplican a 9:16.
"""
from __future__ import annotations

import json
from pathlib import Path

FORMATOS: dict[str, tuple[int, int]] = {"9:16": (1080, 1920), "16:9": (1920, 1080)}
POR_DEFECTO = "9:16"


def formato(video: Path | None) -> str:
    """"9:16" o "16:9" según instrucciones.json del video (por defecto "9:16")."""
    if video is None:
        return POR_DEFECTO
    ruta = Path(video) / "instrucciones.json"
    try:
        valor = json.loads(ruta.read_text(encoding="utf-8")).get("formato", POR_DEFECTO)
    except (OSError, ValueError, AttributeError):
        return POR_DEFECTO
    return valor if valor in FORMATOS else POR_DEFECTO


def lienzo(video: Path | None) -> tuple[int, int]:
    """(ancho, alto) del lienzo del video."""
    return FORMATOS[formato(video)]


def es_vertical(video: Path | None) -> bool:
    return formato(video) == "9:16"


def video_de_html(html: Path | str) -> Path | None:
    """Carpeta del video de una escena (…/<video>/escenas/escena_NN.html o storyboard/), si la hay."""
    p = Path(html).resolve()
    for carpeta in (p.parent.parent, p.parent):
        if (carpeta / "instrucciones.json").is_file():
            return carpeta
    return None


def lienzo_de_html(html: Path | str) -> tuple[int, int]:
    return lienzo(video_de_html(html))
