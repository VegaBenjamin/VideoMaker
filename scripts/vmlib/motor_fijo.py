"""Versión congelada de los archivos compartidos (motor/, biblioteca/, assets/) para cada video.

Sin esto, cualquier mejora del motor vence todas las escenas de los videos anteriores y un cambio de una
frase obliga a renderizarlo todo, con otro aspecto. `motor.lock` guarda el sha1 de cada archivo compartido
que usa el video; el contenido vive una sola vez en `videos/.motor/<sha1>`. El render, los fotogramas, las
hojas y la caché usan esa versión aunque el archivo del proyecto cambie.

Se fija solo en el primer render final. `vm motor actualizar <video>` adopta la versión vigente.
"""
from __future__ import annotations

import hashlib
import mimetypes
import os
import re
from pathlib import Path
from urllib.parse import unquote, urlparse

from . import RAIZ, VIDEOS_DIR, ahora_iso, escribir_json, leer_json

ARCHIVO = "motor.lock"
COMPARTIDAS = ("motor", "biblioteca", "assets")
_locks: dict[str, tuple[int, dict]] = {}


def almacen() -> Path:
    return Path(os.environ.get("VM_ALMACEN_MOTOR") or VIDEOS_DIR / ".motor")


def sha1(datos: bytes) -> str:
    return hashlib.sha1(datos).hexdigest()


def relativa(p: Path) -> str | None:
    """Ruta desde la raíz si el archivo es compartido entre videos; si no, None."""
    try:
        rel = p.relative_to(RAIZ)
    except ValueError:
        return None
    return rel.as_posix() if rel.parts and rel.parts[0] in COMPARTIDAS else None


def video_de(html: Path) -> Path | None:
    """Carpeta del video al que pertenece un HTML (escenas/, capas/ o storyboard/)."""
    for carpeta in list(html.parents)[:3]:
        if (carpeta / ARCHIVO).is_file() or (carpeta / "instrucciones.json").is_file():
            return carpeta
    return None


def leer(video: Path | None) -> dict[str, str]:
    """{ruta relativa: sha1} de lo fijado; vacío si el video no tiene motor.lock."""
    if video is None:
        return {}
    ruta = video / ARCHIVO
    try:
        fecha = ruta.stat().st_mtime_ns
    except OSError:
        return {}
    previo = _locks.get(str(ruta))
    if previo is None or previo[0] != fecha:
        previo = (fecha, leer_json(ruta).get("archivos", {}))
        _locks[str(ruta)] = previo
    return previo[1]


def _guardar(video: Path, archivos: dict[str, str]) -> None:
    ruta = video / ARCHIVO
    datos = leer_json(ruta) if ruta.is_file() else {"version": 1, "creado": ahora_iso()}
    datos.update(actualizado=ahora_iso(), archivos=dict(sorted(archivos.items())))
    escribir_json(ruta, datos)
    _locks.pop(str(ruta), None)


def _almacenar(p: Path) -> str:
    datos = p.read_bytes()
    clave = sha1(datos)
    destino = almacen() / clave
    if not destino.is_file():
        destino.parent.mkdir(parents=True, exist_ok=True)
        tmp = destino.with_name(f"{clave}.{os.getpid()}.tmp")
        tmp.write_bytes(datos)
        os.replace(tmp, destino)
    return clave


def _base() -> list[Path]:
    """El motor se fija entero la primera vez: mezclar versiones de sus módulos puede romper una escena."""
    motor = RAIZ / "motor"
    return [p for p in [*motor.glob("*.js"), *motor.glob("*.css"), *motor.glob("manim/*.py")] if p.is_file()]


def fijar(video: Path, archivos: list[Path]) -> int:
    """Congela los archivos compartidos que aún no lo están. Devuelve cuántos agregó."""
    actual = dict(leer(video))
    n = 0
    for p in ([] if actual else _base()) + list(archivos):
        rel = relativa(p)
        if rel and rel not in actual and p.is_file():
            actual[rel] = _almacenar(p)
            n += 1
    if n:
        _guardar(video, actual)
    return n


def cambiados(video: Path | None) -> dict[str, str]:
    """{ruta: sha1 fijado} de lo que en el proyecto ya es distinto (o no existe) respecto del video."""
    salida = {}
    for rel, clave in leer(video).items():
        p = RAIZ / rel
        if not p.is_file() or sha1(p.read_bytes()) != clave:
            salida[rel] = clave
    return salida


def actualizar(video: Path, filtro: str | None = None) -> list[str]:
    """Adopta la versión vigente de lo que cambió. `filtro`: parte de la ruta (p. ej. «bateria» o «motor/»)."""
    nuevos, hechos = dict(leer(video)), []
    for rel in cambiados(video):
        if filtro and filtro not in rel:
            continue
        p = RAIZ / rel
        if p.is_file():
            nuevos[rel] = _almacenar(p)
        else:
            nuevos.pop(rel)
        hechos.append(rel)
    if hechos:
        _guardar(video, nuevos)
    return hechos


def objeto(clave: str) -> Path:
    p = almacen() / clave
    if not p.is_file():
        raise SystemExit(f"[vm][error] Falta la copia fijada {clave[:10]} en {almacen()}. "
                         "Usa `vm motor actualizar <video>` para adoptar la versión vigente.")
    return p


def bytes_de(video: Path | None, p: Path) -> bytes:
    """Contenido que ve el video: el fijado si lo hay, o el del disco."""
    clave = leer(video).get(relativa(p) or "")
    if clave and (not p.is_file() or sha1(p.read_bytes()) != clave):
        return objeto(clave).read_bytes()
    return p.read_bytes()


def interceptar(page, html: Path) -> None:
    """La página recibe la versión fijada de los archivos compartidos que cambiaron en el proyecto."""
    distintos = cambiados(video_de(html))
    if not distintos:
        return

    def atender(ruta):
        camino = unquote(urlparse(ruta.request.url).path)
        p = Path(camino.lstrip("/") if os.name == "nt" else camino)
        clave = distintos.get(relativa(p) or "")
        if clave is None:
            return ruta.fallback()
        tipo = mimetypes.guess_type(p.name)[0] or "application/octet-stream"
        if p.suffix in (".js", ".mjs"):  # el registro de Windows a veces lo declara text/plain
            tipo = "text/javascript"
        return ruta.fulfill(status=200, body=objeto(clave).read_bytes(), content_type=tipo)

    page.route(re.compile(r"^file:.*/(?:" + "|".join(COMPARTIDAS) + r")/"), atender)
