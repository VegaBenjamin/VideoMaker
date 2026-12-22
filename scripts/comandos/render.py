"""render: renderiza cada escenas/escena_NN.html a escenas/escena_NN.mp4 (mudo, cuadro a cuadro)."""
from __future__ import annotations

import argparse
import json
import os
import uuid
import shutil
import subprocess
import time
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path

from vmlib import (TMP, ahora_iso, args_codec_video, aviso, cache_render, config, escribir_json, ffmpeg, info, leer_json,
                   manim_escena, motor_fijo, ruta_video)
from vmlib.formato import lienzo
from vmlib.navegador import ErrorEscena, Navegador, html_escenas, id_escena

AYUDA = "Renderiza las escenas HTML a escenas/escena_NN.mp4 (mudo, cuadro a cuadro, en paralelo; --borrador es más rápido)"

# Modo borrador: captura a media resolución (se reescala al lienzo) y un cuadro distinto de cada dos.
BORRADOR_ESCALA = 0.5
BORRADOR_PASO = 2
BORRADOR_CALIDAD_JPEG = 80
BORRADOR_CALIDAD_VIDEO = 27


def tramos(cuadros: int, largo: int, paso: int = 1) -> list[tuple[int, int]]:
    """Reparte una escena en tramos parecidos de unos `largo` cuadros: [(inicio, fin)). largo = 0 no divide.

    Sin esto, una sola escena pesada marca la duración de todo el render mientras los demás procesos esperan."""
    n = max(1, round(cuadros / largo)) if largo > 0 else 1
    cortes = sorted({min(cuadros, round(cuadros * k / n / paso) * paso) for k in range(n)} | {cuadros})
    return list(zip(cortes, cortes[1:]))


def publicar(tmp: Path, salida: Path) -> None:
    """Deja el MP4 terminado en su lugar sin escribir encima del anterior a medias."""
    salida.parent.mkdir(parents=True, exist_ok=True)
    parcial = salida.with_name(f".{salida.stem}.{uuid.uuid4().hex[:8]}.tmp.mp4")
    try:
        shutil.move(str(tmp), str(parcial))
        os.replace(parcial, salida)
    finally:
        parcial.unlink(missing_ok=True)


def unir(partes: list[Path], salida: Path) -> None:
    """Une los tramos de una escena sin recodificar."""
    lista = partes[0].with_suffix(".txt")
    lista.write_text("".join(f"file '{p.resolve().as_posix()}'\n" for p in partes), encoding="utf-8")
    tmp = partes[0].with_name(f"{salida.stem}_{uuid.uuid4().hex}.mp4")
    try:
        ffmpeg(["-f", "concat", "-safe", "0", "-i", lista, "-c", "copy", "-movflags", "+faststart", tmp])
        publicar(tmp, salida)
    finally:
        for p in [lista, tmp, *partes]:
            p.unlink(missing_ok=True)


def _argumentos_ffmpeg(fps: int, cuadros: int, formato: str, borrador: bool, salida: Path,
                       ancho: int = 1080, alto: int = 1920, muestras: int = 1) -> list[str]:
    entrada = "mjpeg" if formato == "jpeg" else "png"
    filtro = ""
    if muestras > 1:
        # Desenfoque de movimiento: llegan `muestras` capturas por cuadro (a fps·muestras); ffmpeg las promedia
        # (tmix, pesos iguales), se queda con una mezcla completa de cada grupo y vuelve a fps. Así la
        # decodificación y la mezcla corren en ffmpeg, en paralelo a la captura, sin recodificar un JPEG intermedio.
        pesos = " ".join(["1"] * muestras)
        filtro = (f"tmix=frames={muestras}:weights={pesos},select='eq(mod(n\\,{muestras})\\,{muestras - 1})',"
                  f"setpts=N/({fps}*TB),")
    # Conversión explícita a BT.709 de rango limitado (lo que asumen los reproductores en HD).
    filtro += f"scale={ancho}:{alto}:flags=accurate_rnd+full_chroma_int+bicubic:out_color_matrix=bt709:out_range=tv,format=yuv420p"
    return ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
            "-f", "image2pipe", "-framerate", str(fps * max(1, muestras)), "-c:v", entrada, "-i", "-",
            "-vf", filtro, *args_codec_video(BORRADOR_CALIDAD_VIDEO if borrador else 18),
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
            "-r", str(fps), "-frames:v", str(cuadros), "-an", "-movflags", "+faststart", str(salida)]


def instantes(i: int, fps: int, muestras: int, obturador: float, duracion: float) -> list[float]:
    """Instantes de las muestras del cuadro i: repartidas en la apertura del obturador, centradas en t."""
    t = i / fps
    if muestras <= 1 or obturador <= 0:
        return [t]
    abierto = obturador / 360.0 / fps
    return [min(max(t - abierto / 2 + abierto * (k + 0.5) / muestras, 0.0), duracion)
            for k in range(muestras)]


# ----------------------------------------------------------------------------- navegador por proceso
# Cada proceso del render mantiene vivo su Chrome entre escenas y abre cada una en un contexto nuevo (sin
# estado compartido): se ahorra el arranque y la compilación de shaders. Se recicla cada
# render.reciclar_navegador escenas (memoria de ANGLE; 1 = un Chrome nuevo por escena) y se descarta si una
# escena falla. Al salir el proceso, un finalizador de multiprocessing lo cierra; si se interrumpe el render,
# main() termina el árbol de procesos.
_NAV: Navegador | None = None
_NAV_USOS = 0


class _UsoNavegador:
    def __enter__(self) -> Navegador:
        global _NAV, _NAV_USOS
        cada = int(config()["render"].get("reciclar_navegador", 8))
        if _NAV is not None and (not _NAV.vivo or (cada > 0 and _NAV_USOS >= cada)):
            _cerrar_navegador()
        if _NAV is None:
            _NAV = Navegador()
            _NAV.lanzar()
            _NAV_USOS = 0
            from multiprocessing import util
            util.Finalize(_NAV, _NAV.cerrar, exitpriority=10)
        elif _NAV_USOS > 0:
            _NAV.reiniciar_contexto()
        _NAV_USOS += 1
        return _NAV

    def __exit__(self, tipo, exc, tb) -> None:
        if tipo is not None:
            _cerrar_navegador()   # tras un fallo no se sabe en qué estado quedó: el siguiente parte de cero


def _navegador_del_worker() -> _UsoNavegador:
    return _UsoNavegador()


def _cerrar_navegador() -> None:
    global _NAV
    if _NAV is not None:
        _NAV.cerrar()
    _NAV = None


def _terminar_arbol(pid: int) -> None:
    """Termina un proceso y sus descendientes (worker → driver de Playwright → Chrome)."""
    import os
    import signal
    if os.name == "nt":
        subprocess.run(["taskkill", "/PID", str(pid), "/T", "/F"], capture_output=True)
    else:
        try:
            os.killpg(os.getpgid(pid), signal.SIGKILL)
        except Exception:  # noqa: BLE001
            pass


def renderizar_escena(ide: str, html: str, salida: str, cuadros: int, fps: int, borrador: bool,
                      muestras: int = 1, obturador: float = 180.0, modo: str | None = None,
                      ini: int = 0, fin: int | None = None) -> dict:
    """Se ejecuta en un proceso aparte. Devuelve estadísticas o {'error': ...}. Con ini/fin captura solo ese tramo.

    Desenfoque de movimiento (muestras > 1), según `modo` (por defecto config render.desenfoque_modo):
    - "pagina": si la escena lo admite (vista VM3D con post, __vm.acumulacion()), la GPU promedia las submuestras
      del 3D y se hace una sola captura por cuadro, con el DOM en el instante central.
    - "capturas" (o escena sin acumulación): una captura por submuestra; ffmpeg las promedia (tmix).
    """
    html, salida = Path(html), Path(salida)
    fin = cuadros if fin is None else fin
    cfg = config()["render"]
    modo = modo or cfg.get("desenfoque_modo", "pagina")
    formato = cfg.get("formato_fotograma", "jpeg")
    calidad = cfg.get("calidad_fotograma", 95)
    escala, paso = 1.0, 1
    if borrador:
        escala, paso, calidad = BORRADOR_ESCALA, BORRADOR_PASO, min(calidad, BORRADOR_CALIDAD_JPEG)
        muestras = 1
    tmp = TMP / "render" / f"{ide}_{uuid.uuid4().hex}.mp4"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    ff = None
    t0 = time.perf_counter()
    try:
        with _navegador_del_worker() as nav:
            pag = nav.abrir(html)
            avisos = list(pag.avisos)
            eventos, reposos = pag.medir("() => [window.VM?.eventos || {}, window.VM?.reposos || []]")
            if not isinstance(eventos, dict):
                raise ErrorEscena("VM.eventos debe ser un objeto")
            if abs(pag.duracion - cuadros / fps) > 1.5 / fps:
                avisos.append(f"VM.duracion ({pag.duracion:g} s) no coincide con tiempos.json ({cuadros / fps:g} s)")
            en_pagina = muestras > 1 and modo == "pagina" and pag.acumula()
            capturas = muestras > 1 and not en_pagina
            if capturas:
                # Cada submuestra va tal cual a ffmpeg, que las promedia: con 95 la mezcla queda algo más fiel que la
                # mezcla anterior en Python (capturas a 100 + JPEG intermedio a 95) y cada captura cuesta ~30 % menos.
                formato, calidad = "jpeg", int(cfg.get("calidad_submuestra", 95))
            ff = subprocess.Popen(_argumentos_ffmpeg(fps, fin - ini, formato, borrador, tmp, pag.ancho, pag.alto,
                                                     muestras if capturas else 1),
                                  stdin=subprocess.PIPE, stderr=subprocess.PIPE)
            t_captura = time.perf_counter()
            fijos = {}
            for i in range(ini, fin, paso):
                # Solo omitir capturas si toda la exposición cae dentro de un reposo declarado.
                margen = obturador / 720 if muestras > 1 else 0
                fijo = next((k for k, (a, b) in enumerate(reposos)
                             if a * fps <= i - margen and i + margen < b * fps), None)
                if fijo is not None:
                    if fijo not in fijos:
                        pag.seek(i / fps)
                        fijos[fijo] = pag.capturar(formato, calidad, escala)
                        pag.comprobar()
                    repeticiones = muestras if capturas else min(paso, fin - i)
                    for _ in range(repeticiones):
                        ff.stdin.write(fijos[fijo])
                    continue
                if capturas:  # las submuestras van directo a ffmpeg, que las mezcla (ver _argumentos_ffmpeg)
                    for t in instantes(i, fps, muestras, obturador, cuadros / fps):
                        pag.seek(t)
                        ff.stdin.write(pag.capturar(formato, calidad, escala))
                    pag.comprobar()
                    continue
                if en_pagina:
                    pag.seek_muestras(instantes(i, fps, muestras, obturador, cuadros / fps), i / fps)
                else:
                    pag.seek(i / fps)
                datos = pag.capturar(formato, calidad, escala)
                pag.comprobar()
                for j in range(paso):
                    if i + j < fin:
                        ff.stdin.write(datos)
            ff.stdin.close()
            err = ff.stderr.read().decode("utf-8", "replace")
            if ff.wait() != 0:
                raise ErrorEscena(f"FFmpeg falló en {ide}:\n{err[-1500:]}")
            avisos += pag.avisos[len(avisos):]
        t_total = time.perf_counter() - t0
        t_cap = time.perf_counter() - t_captura
        publicar(tmp, salida)
        return {"id": ide, "eventos": eventos, "cuadros": fin - ini, "segundos": t_total, "cuadros_s": (fin - ini) / t_cap, "muestras": muestras,
                "desenfoque": "pagina" if en_pagina else ("capturas" if capturas else None),
                "avisos": list(dict.fromkeys(avisos))}
    except BaseException as exc:  # incluye errores de la escena: se informan, no se pierden
        if ff is not None and ff.poll() is None:
            ff.kill()
        if ff is not None:
            try:
                ff.wait(timeout=10)   # en Windows el mp4 sigue abierto hasta que ffmpeg termina
            except Exception:  # noqa: BLE001
                pass
        try:
            tmp.unlink(missing_ok=True)
        except OSError:
            pass
        return {"id": ide, "error": str(exc) or repr(exc)}


def verificar(salida: Path, cuadros: int, fps: int, ancho: int = 1080, alto: int = 1920) -> str | None:
    """Comprueba con ffprobe el conteo exacto de cuadros, la resolución y los fps. None si todo bien.

    Cuenta paquetes (en H.264/MP4 sin entrelazado, un paquete = un cuadro): da el mismo número que
    -count_frames sin decodificar el video (0,3 s por escena en vez de 5–30 s)."""
    res = subprocess.run(
        ["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-print_format", "json",
         "-show_entries", "stream=nb_read_packets,width,height,avg_frame_rate", str(salida)],
        capture_output=True)
    if res.returncode != 0:
        return f"ffprobe no pudo leer {salida.name}"
    import json
    s = json.loads(res.stdout)["streams"][0]
    n = int(s["nb_read_packets"])
    num, den = (int(x) for x in s["avg_frame_rate"].split("/"))
    problemas = []
    if n != cuadros:
        problemas.append(f"tiene {n} cuadros y debía tener {cuadros}")
    if (s["width"], s["height"]) != (ancho, alto):
        problemas.append(f"resolución {s['width']}x{s['height']}")
    if den and abs(num / den - fps) > 0.01:
        problemas.append(f"{num / den:g} fps en vez de {fps}")
    return "; ".join(problemas) or None


def procesos_disponibles(limite: int, usa_3d: bool = False) -> int:
    # Conservar CPU para el montaje y el resto del equipo. En Windows comprobar también RAM libre.
    n = min(limite, max(1, (os.cpu_count() or 2) // 2))
    if os.name == "nt":
        import ctypes
        memoria = (ctypes.c_uint64 * 8)()
        memoria[0] = ctypes.sizeof(memoria)
        if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(memoria)):
            n = min(n, max(1, (memoria[2] // 1024**3 - 1) // 2))
    if n > 1 and usa_3d and config()["video"].get("usar_gpu", True) and shutil.which("nvidia-smi"):
        # Margen para Chrome y las texturas. Una consulta por lote, nunca por escena o cuadro.
        try:
            consulta = subprocess.check_output(
                ["nvidia-smi", "--query-gpu=memory.free", "--format=csv,noheader,nounits"],
                stderr=subprocess.DEVNULL, timeout=0.6)
            libres = max(int(linea) for linea in consulta.splitlines())
            n = min(n, (libres - 512) // 1024)
        except (OSError, ValueError, subprocess.SubprocessError):
            pass  # CPU y RAM bastan cuando el controlador no expone memoria libre.
    return max(1, n)


RITMO_LENTO = 2.5   # cuadros/s de un proceso por debajo de los que se avisa


def _progreso(video: Path, hechos: int, total: int, t0: float) -> None:
    """registro/progreso_render.json: lo lee `vm estado` para decir cuánto falta."""
    dt = time.perf_counter() - t0
    escribir_json(video / "registro" / "progreso_render.json", {
        "fecha": ahora_iso(), "cuadros": hechos, "total": total,
        "faltan_s": round(dt / hechos * (total - hechos)) if hechos else None})


def _reunir(ide: str, partes: list[dict], lote: Path, salida: Path) -> dict:
    """Resultado de una escena a partir de los de sus tramos; une los MP4 si hay más de uno."""
    if len(partes) == 1:
        return partes[0]
    error = next((p["error"] for p in partes if "error" in p), None)
    if error is None:
        try:
            unir(sorted(lote.glob(f"{ide}_*.mp4")), salida)
        except (SystemExit, OSError) as exc:
            error = f"no se pudieron unir los tramos: {exc}"
    if error is not None:
        return {"id": ide, "error": error}
    segundos = sum(p["segundos"] for p in partes)
    cuadros = sum(p["cuadros"] for p in partes)
    return {**partes[0], "cuadros": cuadros, "segundos": segundos,
            "cuadros_s": cuadros / sum(p["cuadros"] / p["cuadros_s"] for p in partes),
            "avisos": list(dict.fromkeys(a for p in partes for a in p["avisos"]))}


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
    ap.add_argument("--desenfoque-modo", choices=["pagina", "capturas"],
                    help="cómo se promedian las muestras: en la GPU con una captura por cuadro (pagina, si la escena"
                         " tiene vista VM3D con post) o una captura por muestra (capturas). Por defecto config"
                         " render.desenfoque_modo")
    a = ap.parse_args(argv)

    video = ruta_video(a.video)
    destino = cache_render.carpeta(video, a.borrador)
    ruta_t = video / "tiempos.json"
    if not ruta_t.exists():
        print(f"[vm][error] Falta {ruta_t}. Genera los tiempos primero con: .\\vm.cmd voz {video.name}")
        return 1
    tiempos = leer_json(ruta_t)
    if (video / "instrucciones.json").exists():
        cache_render.comprobar_narracion(leer_json(video / "instrucciones.json"), tiempos)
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
        tareas.append((ide, html, destino / f"{ide}.mp4", int(por_id[ide]["cuadros"])))
    for ide in pedidas_manim:
        if ide not in por_id:
            print(f"[vm][error] {ide} no está en tiempos.json")
            return 1
    if a.escena is None:
        sin_html = [i for i in por_id if i not in {t[0] for t in tareas} and i not in manim]
        if sin_html:
            print(f"[vm][error] Faltan los HTML de: {', '.join(sin_html)} (en {video / 'escenas'})")
            return 1

    if any("pulsos.js" in html.read_text(encoding="utf-8") for _, html, _, _ in tareas):
        from comandos.musica import asegurar
        asegurar(video)
    dm = dict(config()["render"].get("desenfoque_movimiento") or {})
    ins = video / "instrucciones.json"
    if ins.exists():
        dm.update((leer_json(ins).get("render") or {}).get("desenfoque_movimiento") or {})
    muestras = int(a.desenfoque if a.desenfoque is not None else dm.get("muestras", 1))
    obturador = float(dm.get("obturador", 180))
    desenfoque_modo = a.desenfoque_modo or config()["render"].get("desenfoque_modo", "pagina")
    if obturador <= 0 or a.borrador:
        muestras = 1
    if muestras < 1:
        ap.error("se necesita al menos una muestra")
    modo = "borrador" if a.borrador else "calidad final"
    if muestras > 1 and not a.borrador:
        modo += f", desenfoque de movimiento {muestras} muestras/{obturador:g}° ({desenfoque_modo})"
    # Caché: las escenas cuyo HTML, archivos, tiempos y parámetros no cambiaron reutilizan su mp4.
    ajustes = {"desenfoque": a.desenfoque, "modo": a.desenfoque_modo}
    if not a.borrador:
        conservadas = cache_render.adoptar(video)
        if conservadas:
            aviso(f"Video anterior a motor.lock: se conservan sin verificar {', '.join(conservadas)} (solo cambió el motor)."
                  " Una escena que se rehaga usará el motor actual y puede verse algo distinta.")
        usados = [p for _, html, _, _ in tareas for p in cache_render.archivos_referenciados(html)]
        motor_fijo.fijar(video, usados)
        compartidos = {motor_fijo.relativa(p) for p in usados}
        distintos = sorted(compartidos & motor_fijo.cambiados(video).keys())
        if distintos:
            aviso(f"El video usa su versión fijada de {', '.join(distintos[:4])}{'…' if len(distintos) > 4 else ''}, distinta "
                  f"de la actual. Para adoptarla: vm motor actualizar {video.name}")
    parametros = cache_render.parametros_render(video, a.borrador, **ajustes)
    claves = cache_render.leer(video, a.borrador)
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
        salida_m = destino / f"{ide}.mp4"
        if not a.forzar and salida_m.exists() and claves.get(ide) == claves_nuevas[ide]:
            info(f"{ide}: sin cambios (caché, Manim)")
        else:
            tareas_manim.append((ide, manim[ide], salida_m, int(por_id[ide]["cuadros"])))
    reutilizadas = len(todas) + len(pedidas_manim) - len(tareas) - len(tareas_manim)
    if not tareas and not tareas_manim:
        info(f"Listo: 0 escenas renderizadas, {reutilizadas} reutilizadas (caché).")
        return 0
    largo = int(config()["render"].get("cuadros_por_tramo", 0))
    maximo = config()["render"].get("procesos", 4) if a.procesos is None else max(1, a.procesos)
    if maximo == 1:
        largo = 0
    # Partes de cada escena: (id, html, mp4 final, cuadros, inicio, fin). La mayoría queda en una sola.
    partes = [(*t_, i, f) for t_ in tareas for i, f in tramos(t_[3], largo, BORRADOR_PASO if a.borrador else 1)]
    limite = min(len(partes), maximo)
    if a.procesos is None:
        usa_3d = limite > 1 and any("vm-3d.js" in html.read_text(encoding="utf-8") for _, html, _, _ in tareas)
        procesos = procesos_disponibles(limite, usa_3d)
    else:
        procesos = max(1, limite)
    t0 = time.perf_counter()
    resultados = {}
    if tareas:
        info(f"Renderizando {len(tareas)} escena(s){f' en {len(partes)} tramos' if len(partes) > len(tareas) else ''} a {fps} fps, {procesos} proceso(s), modo {modo}…")
    pool = ProcessPoolExecutor(max_workers=procesos)
    try:
        # Las más largas primero: así ningún proceso se queda al final con varias escenas largas.
        lote = TMP / "render" / uuid.uuid4().hex
        por_escena = {t_[0]: [x for x in partes if x[0] == t_[0]] for t_ in tareas}
        futuros = {}
        for ide, html, salida, cuadros, i, f in sorted(partes, key=lambda x: x[4] - x[5]):
            destino_p = salida if len(por_escena[ide]) == 1 else lote / f"{ide}_{i:06d}.mp4"
            futuros[pool.submit(renderizar_escena, ide, str(html), str(destino_p), cuadros, fps, a.borrador,
                                muestras, obturador, desenfoque_modo, i, f)] = (ide, i)
        hechas = {ide: {} for ide in por_escena}
        cuadros_hechos, cuadros_total = 0, sum(x[5] - x[4] for x in partes)
        for fut in as_completed(futuros):
            r = fut.result()
            ide, i = futuros[fut]
            hechas[ide][i] = r
            cuadros_hechos += r.get("cuadros", 0)
            _progreso(video, cuadros_hechos, cuadros_total, t0)
            if len(hechas[ide]) < len(por_escena[ide]):
                continue
            r = _reunir(ide, [hechas[ide][k] for k in sorted(hechas[ide])], lote, dict((t_[0], t_[2]) for t_ in tareas)[ide])
            resultados[ide] = r
            if "error" in r:
                print(f"[vm][error] {r['id']}: {r['error']}", flush=True)
            else:
                info(f"{r['id']}: {r['cuadros']} cuadros en {r['segundos']:.1f} s ({r['cuadros_s']:.1f} cuadros/s)")
                for av in r["avisos"]:
                    aviso(f"{r['id']}: {av}")
        pool.shutdown(wait=True)   # cada proceso cierra su Chrome al salir (finalizador)
        shutil.rmtree(lote, ignore_errors=True)
    except BaseException:
        # Ctrl+C u otro corte: se terminan los procesos del render con todo lo que lanzaron (driver y Chrome).
        for proc in list((getattr(pool, "_processes", None) or {}).values()):
            _terminar_arbol(proc.pid)
        pool.shutdown(wait=False, cancel_futures=True)
        raise

    for ide, py, _, _ in tareas_manim:  # Manim es pesado: una escena a la vez, después de las HTML
        info(f"{ide}: renderizando con Manim…")
        r = manim_escena.renderizar(video, ide, py, por_id[ide], fps, destino)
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
        guardadas.get("_ajustes", {}).pop(ide, None)
        if ide in fallos:
            guardadas[ide] = None
        else:
            guardadas[ide] = claves_nuevas[ide]
            if "eventos" in resultados[ide]:
                if any(ajustes.values()):
                    guardadas.setdefault("_ajustes", {})[ide] = ajustes
                ruta = destino / f"{ide}.eventos.json"
                eventos = resultados[ide]["eventos"]
                if eventos or ruta.exists():
                    escribir_json(ruta, eventos)
    ritmos = {i: round(r["cuadros_s"], 2) for i, r in resultados.items() if "error" not in r and "cuadros_s" in r}
    guardadas["_ritmo"] = {**guardadas.get("_ritmo", {}), **ritmos}
    cache_render.guardar(video, guardadas, a.borrador)
    if not a.borrador:
        registro = video / "registro" / "renders.jsonl"
        registro.parent.mkdir(exist_ok=True)
        with registro.open("a", encoding="utf-8") as f:
            f.write(json.dumps({"fecha": ahora_iso(), "escenas": sorted(set(resultados) - set(fallos)),
                                "segundos": round(time.perf_counter() - t0, 1)}) + "\n")
    lentas = sorted((v, i) for i, v in ritmos.items() if v < RITMO_LENTO)
    if lentas:
        aviso("Escenas pesadas (cuadros/s por proceso): " + ", ".join(f"{i} {v:g}" for v, i in lentas[:4])
              + ". Suele ser por muchos objetos translúcidos o aparatos completos montados a la vez.")
    total = sum(r["cuadros"] for r in resultados.values() if "error" not in r)
    dt = time.perf_counter() - t0
    if fallos:
        print(f"[vm][error] Fallaron {len(fallos)} escena(s): {', '.join(sorted(fallos))}")
        return 1
    info(f"Listo: {len(tareas) + len(tareas_manim)} escena(s) renderizadas, {reutilizadas} reutilizadas (caché); {total} cuadros en {dt:.1f} s "
         f"({total / dt:.1f} cuadros/s en total). Conteo verificado con ffprobe.")
    return 0
