"""sfx-ia: efectos de sonido generados con Stable Audio 3 (local).

Dos usos:
  .\\vm.cmd sfx-ia "<prompt en inglés>" --nombre puerta_vieja --duracion 2.5   → assets/sfx/ia/ (biblioteca local)
  .\\vm.cmd sfx-ia <video>                                                      → genera los sfx de instrucciones.json
      que traen "prompt" y aún no existen, en videos/<video>/audio/sfx/<nombre>.wav
Los efectos se usan en instrucciones.json por su nombre, igual que los procedurales.
"""
from __future__ import annotations

import argparse
import re
from pathlib import Path

from vmlib import ASSETS_DIR, RAIZ, aviso, config, escribir_json, info, leer_json, ruta_video
from vmlib.sfx_ia import ErrorSfxIA, Generador

AYUDA = "Efectos de sonido con Stable Audio 3 local: por prompt a la biblioteca, o los de un video con 'prompt'"


def _es_video(arg: str) -> bool:
    p = Path(arg)
    return (p / "instrucciones.json").exists() or (RAIZ / "videos" / arg / "instrucciones.json").exists()


def firma(fx):
    cfg = config()["sfx_ia"]
    return [fx["prompt"], float(fx.get("duracion") or 3), int(fx.get("semilla", -1)),
            cfg.get("modelo"), cfg.get("pasos"), cfg.get("negativo")]


def _con_reintento(gen: Generador, fx: dict, destino: Path) -> dict:
    """El proceso del modelo a veces muere a mitad: se reinicia y se prueba una vez más."""
    for intento in (1, 2):
        try:
            return gen.generar(fx["prompt"], float(fx.get("duracion") or 3.0), destino, int(fx.get("semilla", -1)))
        except (ErrorSfxIA, OSError, ValueError) as exc:
            gen.cerrar()
            if intento == 2:
                raise ErrorSfxIA(str(exc)) from exc


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm sfx-ia", description=AYUDA)
    ap.add_argument("objetivo", help="un prompt (entre comillas) o la carpeta de un video")
    ap.add_argument("--nombre", help="nombre del efecto (sin .wav), con prompt")
    ap.add_argument("--duracion", type=float, default=3.0, help="segundos (con prompt; por defecto 3)")
    ap.add_argument("--semilla", type=int, default=-1, help="semilla para repetir un resultado")
    ap.add_argument("--variantes", type=int, default=1, help="cuántas versiones generar (nombre_1, nombre_2…)")
    ap.add_argument("--forzar", action="store_true", help="con video: regenera aunque ya existan")
    a = ap.parse_args(argv)

    gen = Generador()
    try:
        if _es_video(a.objetivo):
            video = ruta_video(a.objetivo)
            ins = leer_json(video / "instrucciones.json")
            pedidos = {}
            for esc in ins.get("escenas", []):
                for fx in esc.get("sfx") or []:
                    if fx.get("prompt"):
                        previo = pedidos.setdefault(fx["nombre"], fx)
                        if firma(previo) != firma(fx):
                            print(f"[vm][error] El efecto {fx['nombre']} tiene dos definiciones distintas.")
                            return 2   # error del plan: producción se detiene
            if not pedidos:
                info("Ningún sfx de instrucciones.json trae 'prompt': nada que generar.")
                return 0
            hechos, fallidos = 0, []
            archivo = video / "audio" / "sfx" / ".firmas.json"
            firmas = leer_json(archivo) if archivo.exists() else {}
            for nombre, fx in pedidos.items():
                destino = video / "audio" / "sfx" / f"{nombre}.wav"
                if destino.exists() and not a.forzar:
                    if nombre not in firmas:
                        # Respetar mezclas anteriores sin historial y posibles retoques manuales.
                        aviso(f"{nombre}: WAV anterior sin firma, se conserva. Usa --forzar si cambió el diseño.")
                        firmas[nombre] = firma(fx)
                    if firmas.get(nombre) == firma(fx):
                        continue
                if not hechos:
                    gen.verificar()
                try:
                    r = _con_reintento(gen, fx, destino)
                except ErrorSfxIA as exc:
                    aviso(f"{nombre}: no se pudo generar tras dos intentos ({exc}). "
                          + ("Se conserva la versión anterior." if destino.exists() else "El video sigue sin este efecto."))
                    fallidos.append(nombre)
                    continue
                info(f"{nombre:<20} {r['dur']:.2f} s  rms {r['rms_db']:.1f} dBFS  dinámica {r['dinamica_db']:.0f} dB"
                     f"  semilla {r['semilla']}" + ("  [DUDOSO: suena a ruido constante, cambia el prompt]" if r["dudoso"] else ""))
                firmas[nombre] = firma(fx)
                escribir_json(archivo, firmas)
                hechos += 1
            if not archivo.exists() or leer_json(archivo) != firmas:
                escribir_json(archivo, firmas)
            info(f"{hechos} efecto(s) generado(s) en {video / 'audio' / 'sfx'} "
                 f"({len(pedidos) - hechos - len(fallidos)} ya existían{f', {len(fallidos)} sin generar' if fallidos else ''})")
            return 0
        if not a.nombre:
            a.nombre = re.sub(r"[^a-z0-9]+", "_", a.objetivo.lower())[:40].strip("_")
        gen.verificar()
        for k in range(a.variantes):
            nombre = a.nombre if a.variantes == 1 else f"{a.nombre}_{k + 1}"
            semilla = a.semilla if a.semilla < 0 else a.semilla + k
            destino = ASSETS_DIR / "sfx" / "ia" / f"{nombre}.wav"
            r = gen.generar(a.objetivo, a.duracion, destino, semilla)
            info(f"{nombre:<20} {r['dur']:.2f} s  rms {r['rms_db']:.1f} dBFS -> {destino}")
        return 0
    except ErrorSfxIA as exc:
        print(f"[vm][error] {exc}")
        return 1
    finally:
        gen.cerrar()
