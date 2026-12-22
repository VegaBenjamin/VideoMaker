"""Versiones recuperables de un video: versiones/vN.json (índice) + versiones/objetos/<sha1> (contenido).

Cada archivo distinto se guarda una sola vez: una versión nueva solo ocupa lo que cambió. `unificar` guarda
una al terminar cada montaje, así que la entrega anterior siempre se puede recuperar.
"""
from __future__ import annotations

import hashlib
import os
import shutil
from pathlib import Path

from . import ahora_iso, escribir_json, leer_json, video_final

CARPETA = "versiones"
# Lo que define un video y lo que cuesta regenerar. Los temporales y registros no se guardan.
PATRONES = ("guion.md", "guion.lock", "instrucciones.json", "tiempos.json", "tiempos.js", "pulsos.js", "motor.lock",
            "portada.png", "subtitulos.ass", "subtitulos.srt",
            "escenas/*.html", "escenas/*.py", "escenas/*.js", "escenas/*.mp4", "escenas/*.eventos.json",
            "escenas/.render_cache.json", "escenas/mundo/**/*", "capas/*",
            "audio/voz.wav", "audio/musica.wav", "audio/.musica*.json", "audio/pulsos.json", "audio/escena_*.wav", "audio/mezcla_final.wav",
            "audio/sfx/*.wav", "audio/sfx/.firmas.json")


def _hash(p: Path) -> str:
    h = hashlib.sha1()
    with p.open("rb") as f:
        while bloque := f.read(1 << 20):
            h.update(bloque)
    return h.hexdigest()


def archivos(video: Path) -> dict[str, Path]:
    salida = {}
    for patron in PATRONES:
        for p in video.glob(patron):
            if p.is_file() and "__pycache__" not in p.parts:
                salida[p.relative_to(video).as_posix()] = p
    return salida


def listar(video: Path) -> list[dict]:
    indices = [leer_json(p) for p in (video / CARPETA).glob("v*.json")]
    return sorted(indices, key=lambda v: v["n"])


def _estado(video: Path) -> dict[str, str]:
    estado = {rel: _hash(p) for rel, p in archivos(video).items()}
    final = video_final(video)
    if final.is_file():
        estado["video_final.mp4"] = _hash(final)
    return estado


def guardar(video: Path, nota: str = "") -> tuple[dict, bool]:
    """Guarda el estado actual. Devuelve (versión, nueva); si nada cambió, la que ya lo contiene."""
    estado = _estado(video)
    previas = listar(video)
    for v in reversed(previas):
        if v["archivos"] == estado:
            return v, False
    objetos = video / CARPETA / "objetos"
    objetos.mkdir(parents=True, exist_ok=True)
    for rel, clave in estado.items():
        destino = objetos / clave
        if not destino.is_file():
            origen = video_final(video) if rel == "video_final.mp4" else video / rel
            tmp = destino.with_suffix(".tmp")
            shutil.copyfile(origen, tmp)
            os.replace(tmp, destino)
    v = {"n": (previas[-1]["n"] if previas else 0) + 1, "fecha": ahora_iso(), "nota": nota, "archivos": estado}
    escribir_json(video / CARPETA / f"v{v['n']}.json", v)
    return v, True


def contiene(video: Path, archivo: Path) -> bool:
    """True si alguna versión guardada conserva exactamente ese archivo."""
    return (video / CARPETA / "objetos" / _hash(archivo)).is_file()


def volver(video: Path, n: int) -> tuple[dict, dict]:
    """Deja el video como en la versión n. Antes guarda lo actual. Devuelve (restaurada, resguardo)."""
    v = next((x for x in listar(video) if x["n"] == n), None)
    if v is None:
        raise SystemExit(f"[vm][error] No existe la versión {n}. Usa `vm version listar`.")
    objetos = video / CARPETA / "objetos"
    faltan = [rel for rel, clave in v["archivos"].items() if not (objetos / clave).is_file()]
    if faltan:
        raise SystemExit(f"[vm][error] La versión {n} está incompleta: faltan {', '.join(faltan[:5])}")
    final = video / "video_final.mp4"
    if final.is_file():
        try:
            with open(final, "r+b"):
                pass
        except PermissionError:
            raise SystemExit("[vm][error] video_final.mp4 está abierto en otro programa. Ciérralo y repite.") from None
    resguardo, _ = guardar(video, f"antes de volver a la v{n}")
    actual = resguardo["archivos"]
    for rel, clave in v["archivos"].items():
        destino = video / rel
        if destino.is_file() and (_hash(destino) if rel == "video_final.mp4" else actual.get(rel)) == clave:
            continue   # la entrega vigente puede tener otro nombre si el archivo estaba abierto al montar
        destino.parent.mkdir(parents=True, exist_ok=True)
        tmp = destino.with_name(destino.name + ".tmp")
        shutil.copyfile(objetos / clave, tmp)
        os.replace(tmp, destino)
    for rel in actual.keys() - v["archivos"].keys():  # ya está en el resguardo
        (video / rel).unlink(missing_ok=True)
    escribir_json(video / "registro" / "salida.json", {"archivo": "video_final.mp4"})
    return v, resguardo


def sin_uso(video: Path, conservar: list[dict] | None = None) -> list[Path]:
    """Objetos que ninguna de las versiones indicadas (por defecto todas) necesita."""
    usados = {c for v in (listar(video) if conservar is None else conservar) for c in v["archivos"].values()}
    return [p for p in (video / CARPETA / "objetos").glob("*") if p.name not in usados]
