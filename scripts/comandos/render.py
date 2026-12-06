"""render: renderiza cada escenas/escena_NN.html a escenas/escena_NN.mp4 (mudo, cuadro a cuadro)."""
from __future__ import annotations

import argparse
import shutil
import subprocess
import time
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path

from vmlib import TMP, args_codec_video, aviso, cache_render, config, info, leer_json, manim_escena, ruta_video
from vmlib.formato import lienzo
from vmlib.navegador import ErrorEscena, Navegador, html_escenas, id_escena

AYUDA = "Renderiza las escenas HTML a escenas/escena_NN.mp4 (mudo, cuadro a cuadro, en paralelo; --borrador es más rápido)"

# Modo borrador: captura a media resolución (se reescala al lienzo) y un cuadro distinto de cada dos.
BORRADOR_ESCALA = 0.5
BORRADOR_PASO = 2
BORRADOR_CALIDAD_JPEG = 80
BORRADOR_CALIDAD_VIDEO = 27


def _argumentos_ffmpeg(fps: int, cuadros: int, formato: str, borrador: bool, salida: Path,
                       ancho: int = 1080, alto: int = 1920) -> list[str]:
    entrada = "mjpeg" if formato == "jpeg" else "png"
    # Conversión explícita a BT.709 de rango limitado (lo que asumen los reproductores en HD).
    filtro = f"scale={ancho}:{alto}:flags=accurate_rnd+full_chroma_int+bicubic:out_color_matrix=bt709:out_range=tv,format=yuv420p"
    return ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
            "-f", "image2pipe", "-framerate", str(fps), "-c:v", entrada, "-i", "-",
            "-vf", filtro, *args_codec_video(BORRADOR_CALIDAD_VIDEO if borrador else 18),
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
            "-r", str(fps), "-frames:v", str(cuadros), "-an", "-movflags", "+faststart", str(salida)]


def _mezclar(capturas: list[bytes], calidad: int) -> bytes:
    """Promedia varias capturas (desenfoque de movimiento) y devuelve un JPEG."""
    import io

    import numpy as np
    from PIL import Image
    suma = None
    for b in capturas:
        a = np.asarray(Image.open(io.BytesIO(b)).convert("RGB"), dtype=np.float32)
        suma = a if suma is None else suma + a
    img = Image.fromarray(np.clip(suma / len(capturas) + 0.5, 0, 255).astype(np.uint8))
    out = io.BytesIO()
    img.save(out, "JPEG", quality=calidad)
    return out.getvalue()


def instantes(i: int, fps: int, muestras: int, obturador: float, duracion: float) -> list[float]:
    """Instantes de las muestras del cuadro i: repartidas en la apertura del obturador, centradas en t."""
    t = i / fps
    if muestras <= 1 or obturador <= 0:
        return [t]
    abierto = obturador / 360.0 / fps
    return [min(max(t - abierto / 2 + abierto * (k + 0.5) / muestras, 0.0), duracion)
            for k in range(muestras)]


def renderizar_escena(ide: str, html: str, salida: str, cuadros: int, fps: int, borrador: bool,
                      muestras: int = 1, obturador: float = 180.0) -> dict:
    """Se ejecuta en un proceso aparte. Devuelve estadísticas o {'error': ...}."""
    html, salida = Path(html), Path(salida)
    cfg = config()["render"]
    formato = cfg.get("formato_fotograma", "jpeg")
    calidad = cfg.get("calidad_fotograma", 95)
    escala, paso = 1.0, 1
    if borrador:
        escala, paso, calidad = BORRADOR_ESCALA, BORRADOR_PASO, min(calidad, BORRADOR_CALIDAD_JPEG)
        muestras = 1
    if muestras > 1:
        formato = "jpeg"
    tmp = TMP / "render" / f"{salida.parent.parent.name}_{ide}.mp4"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    ff = None
    t0 = time.perf_counter()
    try:
        with Navegador() as nav:
            pag = nav.abrir(html)
            avisos = list(pag.avisos)
            if abs(pag.duracion - cuadros / fps) > 1.5 / fps:
                avisos.append(f"VM.duracion ({pag.duracion:g} s) no coincide con tiempos.json ({cuadros / fps:g} s)")
            ff = subprocess.Popen(_argumentos_ffmpeg(fps, cuadros, formato, borrador, tmp, pag.ancho, pag.alto),
                                  stdin=subprocess.PIPE, stderr=subprocess.PIPE)
            t_captura = time.perf_counter()
            for i in range(0, cuadros, paso):
                ts = instantes(i, fps, muestras, obturador, cuadros / fps)
                capturas = []
                for t in ts:
                    pag.seek(t)
                    capturas.append(pag.capturar(formato, 100 if len(ts) > 1 else calidad, escala))
                pag.comprobar()
                datos = capturas[0] if len(capturas) == 1 else _mezclar(capturas, calidad)
                for j in range(paso):
                    if i + j < cuadros:
                        ff.stdin.write(datos)
            ff.stdin.close()
            err = ff.stderr.read().decode("utf-8", "replace")
            if ff.wait() != 0:
                raise ErrorEscena(f"FFmpeg falló en {ide}:\n{err[-1500:]}")
            avisos += pag.avisos[len(avisos):]
        t_total = time.perf_counter() - t0
        t_cap = time.perf_counter() - t_captura
        salida.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(tmp), str(salida))
        return {"id": ide, "cuadros": cuadros, "segundos": t_total, "cuadros_s": cuadros / t_cap, "muestras": muestras,
                "avisos": list(dict.fromkeys(avisos))}
    except BaseException as exc:  # incluye errores de la escena: se informan, no se pierden
        if ff is not None and ff.poll() is None:
            ff.kill()
        tmp.unlink(missing_ok=True)
        return {"id": ide, "error": str(exc) or repr(exc)}


def verificar(salida: Path, cuadros: int, fps: int, ancho: int = 1080, alto: int = 1920) -> str | None:
    """Comprueba con ffprobe el conteo exacto de cuadros, la resolución y los fps. None si todo bien."""
    res = subprocess.run(
        ["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-print_format", "json",
         "-show_entries", "stream=nb_read_frames,width,height,avg_frame_rate", str(salida)],
        capture_output=True)
    if res.returncode != 0:
        return f"ffprobe no pudo leer {salida.name}"
    import json
    s = json.loads(res.stdout)["streams"][0]
    n = int(s["nb_read_frames"])
    num, den = (int(x) for x in s["avg_frame_rate"].split("/"))
    problemas = []
    if n != cuadros:
        problemas.append(f"tiene {n} cuadros y debía tener {cuadros}")
    if (s["width"], s["height"]) != (ancho, alto):
        problemas.append(f"resolución {s['width']}x{s['height']}")
    if den and abs(num / den - fps) > 0.01:
        problemas.append(f"{num / den:g} fps en vez de {fps}")
    return "; ".join(problemas) or None


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm render", description=AYUDA)
    ap.add_argument("video", help="carpeta del video (o su nombre dentro de videos/)")
    ap.add_argument("--escena", help="renderiza solo estas escenas (número o lista, p. ej. 2 o 3,7,12)")
    ap.add_argument("--forzar", action="store_true", help="ignora la caché y renderiza todo lo pedido")
    ap.add_argument("--borrador", action="store_true",
                    help="más rápido: media resolución reescalada y un cuadro distinto de cada dos (misma duración y tamaño)")
    ap.add_argument("--procesos", type=int, help="procesos en paralelo (por defecto config render.procesos)")
    ap.add_argument("--desenfoque", type=int, metavar="MUESTRAS",
                    help="desenfoque de movimiento: muestras por cuadro (1 = apagado). Por defecto, instrucciones.json"
                         " render.desenfoque_movimiento o la config")
    a = ap.parse_args(argv)

    video = ruta_video(a.video)
    ruta_t = video / "tiempos.json"
    if not ruta_t.exists():
        print(f"[vm][error] Falta {ruta_t}. Genera los tiempos primero con: .\\vm.cmd voz {video.name}")
        return 1
    tiempos = leer_json(ruta_t)
    fps = int(tiempos["fps"])
    por_id = {e["id"]: e for e in tiempos["escenas"]}
    # Escenas Manim (plan: visual.tipo "manim" + escenas/escena_NN.py): van aparte, tras las HTML.
    manim = manim_escena.escenas(video)
    if a.escena is None:
        pedidas_html = None
        pedidas_manim = list(manim)
        escenas = [(r.stem, r) for r in sorted((video / "escenas").glob("escena_*.html"))]
        if not escenas and not manim:
            html_escenas(video)  # termina con el mensaje habitual (no hay escenas)
    else:
        pedidas = [id_escena(x) for x in a.escena.split(",") if x.strip()]
        pedidas_manim = [i for i in pedidas if i in manim and not (video / "escenas" / f"{i}.html").exists()]
        pedidas_html = [i for i in pedidas if i not in pedidas_manim]
        escenas = html_escenas(video, ",".join(pedidas_html)) if pedidas_html else []

    tareas = []
    for ide, html in escenas:
        if ide not in por_id:
            print(f"[vm][error] {ide} no está en tiempos.json")
            return 1
        tareas.append((ide, html, video / "escenas" / f"{ide}.mp4", int(por_id[ide]["cuadros"])))
    for ide in pedidas_manim:
        if ide not in por_id:
            print(f"[vm][error] {ide} no está en tiempos.json")
            return 1
    if a.escena is None:
        sin_html = [i for i in por_id if i not in {t[0] for t in tareas} and i not in manim]
        if sin_html:
            print(f"[vm][error] Faltan los HTML de: {', '.join(sin_html)} (en {video / 'escenas'})")
            return 1

    procesos = max(1, min(a.procesos or config()["render"].get("procesos", 4), max(len(tareas), 1)))
    dm = dict(config()["render"].get("desenfoque_movimiento") or {})
    ins = video / "instrucciones.json"
    if ins.exists():
        dm.update((leer_json(ins).get("render") or {}).get("desenfoque_movimiento") or {})
    muestras = int(a.desenfoque if a.desenfoque is not None else dm.get("muestras", 1))
    obturador = float(dm.get("obturador", 180))
    modo = "borrador" if a.borrador else "calidad final"
    if muestras > 1 and not a.borrador:
        modo += f", desenfoque de movimiento {muestras} muestras/{obturador:g}°"
    # Caché: las escenas cuyo HTML, archivos, tiempos y parámetros no cambiaron reutilizan su mp4.
    parametros = cache_render.parametros_render(video, a.borrador, a.desenfoque)
    claves = cache_render.leer(video)
    claves_nuevas = {}
    todas = tareas
    tareas = []
    for t_ in todas:
        ide, html = t_[0], t_[1]
        claves_nuevas[ide] = cache_render.clave(html, por_id[ide], fps, parametros)
        if not a.forzar and t_[2].exists() and claves.get(ide) == claves_nuevas[ide]:
            info(f"{ide}: sin cambios (caché)")
        else:
            tareas.append(t_)
    # Caché de las escenas Manim (su clave cubre el .py, vm_manim.py, tiempos, fps, lienzo y paleta).
    tareas_manim = []
    for ide in pedidas_manim:
        claves_nuevas[ide] = manim_escena.clave(video, manim[ide], por_id[ide], fps)
        salida_m = video / "escenas" / f"{ide}.mp4"
        if not a.forzar and salida_m.exists() and claves.get(ide) == claves_nuevas[ide]:
            info(f"{ide}: sin cambios (caché, Manim)")
        else:
            tareas_manim.append((ide, manim[ide], salida_m, int(por_id[ide]["cuadros"])))
    reutilizadas = len(todas) + len(pedidas_manim) - len(tareas) - len(tareas_manim)
    if not tareas and not tareas_manim:
        info(f"Listo: 0 escenas renderizadas, {reutilizadas} reutilizadas (caché).")
        return 0
    procesos = max(1, min(procesos, max(len(tareas), 1)))
    t0 = time.perf_counter()
    resultados = {}
    if tareas:
        info(f"Renderizando {len(tareas)} escena(s) a {fps} fps, {procesos} proceso(s), modo {modo}…")
    with ProcessPoolExecutor(max_workers=procesos) as pool:
        futuros = {pool.submit(renderizar_escena, ide, str(html), str(salida), cuadros, fps, a.borrador,
                               muestras, obturador): ide
                   for ide, html, salida, cuadros in tareas}
        for fut in as_completed(futuros):
            r = fut.result()
            resultados[r["id"]] = r
            if "error" in r:
                print(f"[vm][error] {r['id']}: {r['error']}", flush=True)
            else:
                info(f"{r['id']}: {r['cuadros']} cuadros en {r['segundos']:.1f} s ({r['cuadros_s']:.1f} cuadros/s)")
                for av in r["avisos"]:
                    aviso(f"{r['id']}: {av}")

    for ide, py, _, _ in tareas_manim:  # Manim es pesado: una escena a la vez, después de las HTML
        info(f"{ide}: renderizando con Manim…")
        r = manim_escena.renderizar(video, ide, py, por_id[ide], fps)
        resultados[ide] = r
        if "error" in r:
            print(f"[vm][error] {ide}: {r['error']}", flush=True)
        else:
            info(f"{ide}: {r['cuadros']} cuadros en {r['segundos']:.1f} s (Manim {r['manim_s']:.1f} s + normalizado)")
            for av in r["avisos"]:
                aviso(f"{ide}: {av}")

    fallos = [i for i, r in resultados.items() if "error" in r]
    for ide, _, salida, cuadros in [*tareas, *tareas_manim]:
        if ide in fallos:
            continue
        problema = verificar(salida, cuadros, fps, *lienzo(video))
        if problema:
            print(f"[vm][error] {ide}: {problema}")
            fallos.append(ide)
    # Se guardan las claves de lo que quedó bien; lo fallido pierde la suya para no reutilizar un mp4 dudoso.
    guardadas = dict(claves)
    for ide, _, _, _ in [*tareas, *tareas_manim]:
        if ide in fallos:
            guardadas.pop(ide, None)
        else:
            guardadas[ide] = claves_nuevas[ide]
    cache_render.guardar(video, guardadas)
    total = sum(r["cuadros"] for r in resultados.values() if "error" not in r)
    dt = time.perf_counter() - t0
    if fallos:
        print(f"[vm][error] Fallaron {len(fallos)} escena(s): {', '.join(sorted(fallos))}")
        return 1
    info(f"Listo: {len(tareas) + len(tareas_manim)} escena(s) renderizadas, {reutilizadas} reutilizadas (caché); {total} cuadros en {dt:.1f} s "
         f"({total / dt:.1f} cuadros/s en total). Conteo verificado con ffprobe.")
    return 0
