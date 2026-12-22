"""limpiar [<video>]: espacio recuperable. Solo muestra; borra con --aplicar."""
from __future__ import annotations

import argparse
import re
from pathlib import Path

from vmlib import VIDEOS_DIR, info, leer_json, motor_fijo, ruta_video, versiones

AYUDA = "Espacio recuperable de los videos (versiones viejas, borradores, copias del motor sin uso); borra solo con --aplicar"


def _mb(rutas: list[Path]) -> float:
    return sum(p.stat().st_size for p in rutas) / 1e6


def _motor_sin_uso(videos: list[Path]) -> list[Path]:
    """Copias del motor que ningún video necesita, ni en su estado actual ni en una versión guardada."""
    usados: set[str] = set()
    for v in videos:
        usados |= set(motor_fijo.leer(v).values())
        for version in versiones.listar(v):
            clave = version["archivos"].get(motor_fijo.ARCHIVO)
            objeto = v / versiones.CARPETA / "objetos" / str(clave)
            if clave and objeto.is_file():
                usados |= set(leer_json(objeto).get("archivos", {}).values())
    return [p for p in motor_fijo.almacen().glob("*") if p.is_file() and p.name not in usados]


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm limpiar", description=AYUDA)
    ap.add_argument("video", nargs="?", help="un video; sin él, todos")
    ap.add_argument("--conservar", type=int, default=3, metavar="K", help="versiones que se conservan (por defecto 3)")
    ap.add_argument("--entregas", action="store_true", help="incluye las entregas anteriores sueltas (video_final_vN.mp4)")
    ap.add_argument("--aplicar", action="store_true", help="borra de forma permanente lo que se muestra")
    a = ap.parse_args(argv)
    if a.conservar < 1:
        ap.error("--conservar debe ser al menos 1")
    todos = [c for c in sorted(VIDEOS_DIR.iterdir()) if (c / "instrucciones.json").is_file()] if VIDEOS_DIR.is_dir() else []
    videos = [ruta_video(a.video)] if a.video else todos
    total = 0.0
    for v in videos:
        lista = versiones.listar(v)
        viejas = lista[:-a.conservar]
        grupos = {
            f"{len(viejas)} versión(es) antiguas": [v / versiones.CARPETA / f"v{x['n']}.json" for x in viejas]
            + versiones.sin_uso(v, lista[-a.conservar:]),
            "borradores": [p for p in (v / "borradores").glob("*") if p.is_file()],
        }
        if a.entregas:
            grupos["entregas anteriores sueltas"] = [p for p in v.glob("video_final_v*.mp4")
                                                     if re.fullmatch(r"video_final_v\d+\.mp4", p.name)]
        for nombre, rutas in grupos.items():
            if rutas:
                total += _mb(rutas)
                print(f"  {v.name}: {nombre}, {_mb(rutas):.0f} MB")
                if a.aplicar:
                    for p in rutas:
                        p.unlink(missing_ok=True)
    if not a.video:   # el almacén del motor es común: solo se puede juzgar mirando todos los videos
        rutas = _motor_sin_uso(todos)
        if rutas:
            total += _mb(rutas)
            print(f"  copias del motor sin uso: {len(rutas)}, {_mb(rutas):.0f} MB")
            if a.aplicar:
                for p in rutas:
                    p.unlink(missing_ok=True)
    info(f"{'Liberados' if a.aplicar else 'Recuperables'} {total:.0f} MB" + ("" if a.aplicar or not total else " (borra con --aplicar)"))
    return 0
