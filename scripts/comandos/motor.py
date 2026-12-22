"""motor fijar|estado|actualizar <video>: versión del motor y de la biblioteca con la que se hizo cada video."""
from __future__ import annotations

import argparse

from vmlib import VIDEOS_DIR, aviso, cache_render, info, motor_fijo, ruta_video

AYUDA = "Versión fijada del motor y la biblioteca por video: estado, fijar (--todos adopta los videos anteriores) y actualizar"


def _fijar(video) -> int:
    if not (video / "tiempos.json").is_file():
        return 0
    conservadas = cache_render.adoptar(video)
    if not (video / motor_fijo.ARCHIVO).is_file():
        htmls = sorted((video / "escenas").glob("escena_*.html"))
        if not htmls:
            return 0
        motor_fijo.fijar(video, [p for h in htmls for p in cache_render.archivos_referenciados(h)])
    if conservadas:
        aviso(f"{video.name}: MP4 conservados sin verificar (solo cambió el motor): {', '.join(conservadas)}")
    info(f"{video.name}: {len(motor_fijo.leer(video))} archivos fijados")
    return 0


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm motor", description=AYUDA)
    ap.add_argument("accion", choices=["estado", "fijar", "actualizar"])
    ap.add_argument("video", nargs="?", help="carpeta del video (o su nombre dentro de videos/)")
    ap.add_argument("--todos", action="store_true", help="con fijar: todos los videos que aún no tienen motor.lock")
    ap.add_argument("--pieza", help="con actualizar: solo los archivos cuya ruta contiene este texto (p. ej. bateria)")
    a = ap.parse_args(argv)
    if a.accion == "fijar" and a.todos:
        for carpeta in sorted(VIDEOS_DIR.iterdir()):
            if (carpeta / "instrucciones.json").is_file() and not (carpeta / motor_fijo.ARCHIVO).is_file():
                try:
                    _fijar(carpeta)
                except (OSError, ValueError, KeyError) as exc:
                    aviso(f"{carpeta.name}: no se pudo fijar ({exc})")
        return 0
    if not a.video:
        ap.error("falta el video")
    video = ruta_video(a.video)
    if a.accion == "fijar":
        return _fijar(video)
    if not motor_fijo.leer(video):
        info(f"{video.name} usa el motor vigente: se fija solo en el primer render final.")
        return 0
    if a.accion == "estado":
        distintos = motor_fijo.cambiados(video)
        info(f"{len(motor_fijo.leer(video))} archivos fijados, {len(distintos)} distintos de los del proyecto")
        for rel in sorted(distintos):
            print(f"  {rel}")
        return 0
    hechos = motor_fijo.actualizar(video, a.pieza)
    vencidas = cache_render.vencidas(video)
    info(f"{len(hechos)} archivo(s) actualizados" + (f"; escenas por renderizar: {', '.join(vencidas)}" if vencidas else ""))
    return 0
