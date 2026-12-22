"""Chequeos técnicos automáticos del video final (etapa 6) -> revision/chequeos.json."""
from __future__ import annotations

import argparse
import re
import subprocess
from datetime import datetime
from pathlib import Path

from PIL import Image

import vmlib
from vmlib import aviso, config, escribir_json, info, leer_json, ruta_video
from vmlib.formato import es_vertical, lienzo

AYUDA = "Chequeos técnicos automáticos del video final -> revision/chequeos.json"

TOL_LUFS = 1.5          # LU respecto del objetivo
PICO_MAX_DBTP = -1.0    # pico real máximo
CONGELADO_MIN_S = 1.2   # tramo sin cambio visual que se avisa
SILENCIO_MIN_S = 1.0    # silencio que se avisa


class Registro:
    def __init__(self, tiempos: dict | None):
        self.items: list[dict] = []
        self.escenas = (tiempos or {}).get("escenas", [])

    def escena_en(self, t: float) -> str | None:
        for e in self.escenas:
            if e["inicio"] - 1e-6 <= t < e["fin"] - 1e-6:
                return e["id"]
        return self.escenas[-1]["id"] if self.escenas and t >= self.escenas[-1]["fin"] - 1e-6 else None

    def add(self, chequeo: str, estado: str, detalle: str, escena: str | None = None,
            segundo: float | None = None) -> None:
        it: dict = {"chequeo": chequeo, "estado": estado, "detalle": detalle}
        if escena:
            it["escena"] = escena
        if segundo is not None:
            it["segundo"] = round(float(segundo), 2)
        self.items.append(it)


def _ffmpeg_texto(args: list[str]) -> str:
    res = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-xerror", "-y", *args], capture_output=True)
    if res.returncode:
        raise RuntimeError(res.stderr.decode("utf-8", "replace")[-500:])
    return res.stderr.decode("utf-8", "replace")


def _fps(txt: str) -> float:
    try:
        a, b = txt.split("/")
        return float(a) / float(b)
    except Exception:
        return 0.0


# ----------------------------------------------------------------------------- entregables
def chequear_entregables(video: Path, r: Registro, ins: dict | None) -> None:
    obligatorios = ["instrucciones.json", "tiempos.json", "tiempos.js", "audio/voz.wav",
                    "audio/mezcla_final.wav", "subtitulos.ass", "subtitulos.srt",
                    vmlib.video_final(video).name, "portada.png"]
    opcionales = ["guion.md", "audio/musica.wav"]
    if ins and ins.get("musica", {}).get("tipo") == "ninguna":
        opcionales.remove("audio/musica.wav")
    faltan = [p for p in obligatorios if not (video / p).is_file()]
    avisos = [p for p in opcionales if not (video / p).is_file()]
    ids = [e["id"] for e in (ins or {}).get("escenas", [])]
    for i in ids:
        for ext in ("mp4", "html"):
            # una escena Manim se entrega como .py (en lugar del .html)
            if ext == "html" and (video / "escenas" / f"{i}.py").is_file():
                continue
            if not (video / "escenas" / f"{i}.{ext}").is_file():
                faltan.append(f"escenas/{i}.{ext}")
    if faltan:
        r.add("entregables", "error", "Faltan: " + ", ".join(faltan))
    else:
        r.add("entregables", "ok", f"{len(obligatorios) + 2 * len(ids)} entregables obligatorios presentes")
    if avisos:
        r.add("entregables_opcionales", "aviso", "No están (conviene tenerlos): " + ", ".join(avisos))


# ----------------------------------------------------------------------------- formato
def chequear_formato(video: Path, r: Registro, tiempos: dict | None) -> bool:
    ruta = vmlib.video_final(video)
    if not ruta.is_file():
        return False
    cfg = config()["video"]
    try:
        datos = vmlib.ffprobe_json(ruta)
    except SystemExit as exc:
        r.add("formato", "error", f"ffprobe no pudo leer video_final.mp4: {exc}")
        return False
    vs = next((s for s in datos["streams"] if s["codec_type"] == "video"), None)
    au = next((s for s in datos["streams"] if s["codec_type"] == "audio"), None)
    if not vs:
        r.add("formato", "error", "video_final.mp4 no tiene pista de video")
        return False
    problemas = []
    ancho, alto = lienzo(video)  # 1080×1920 salvo "formato": "16:9" en instrucciones.json
    if (vs["width"], vs["height"]) != (ancho, alto):
        problemas.append(f"resolución {vs['width']}x{vs['height']} (se espera {ancho}x{alto})")
    fps = _fps(vs.get("r_frame_rate", "0/1"))
    if abs(fps - cfg["fps"]) > 0.01:
        problemas.append(f"{fps:.3f} fps (se espera {cfg['fps']})")
    if vs.get("codec_name") != "h264":
        problemas.append(f"códec de video {vs.get('codec_name')} (se espera h264)")
    if not au:
        problemas.append("sin pista de audio")
    elif au.get("codec_name") != "aac":
        problemas.append(f"códec de audio {au.get('codec_name')} (se espera aac)")
    if problemas:
        r.add("formato", "error", "; ".join(problemas))
    else:
        r.add("formato", "ok", f"{vs['width']}x{vs['height']}, {fps:.0f} fps, h264 + aac"
                               f"{' ' + au.get('sample_rate', '') + ' Hz' if au else ''}")
    # duración
    dur = float(datos["format"]["duration"])
    if tiempos:
        esperada = float(tiempos["duracion_total"])
        tol = 1.0 / cfg["fps"] + 0.002
        dif = dur - esperada
        if abs(dif) > tol:
            r.add("duracion", "error", f"dura {dur:.3f} s; tiempos.json dice {esperada:.3f} s "
                                       f"(diferencia {dif:+.3f} s, tolerancia ±{tol:.3f} s)")
        else:
            r.add("duracion", "ok", f"{dur:.3f} s (esperado {esperada:.3f} s, diferencia {dif:+.3f} s)")
    else:
        r.add("duracion", "aviso", f"dura {dur:.3f} s; sin tiempos.json no se pudo comparar")
    return True


# ----------------------------------------------------------------------------- filtros de análisis
def analizar_video(video: Path, r: Registro) -> None:
    ruta = vmlib.video_final(video)
    objetivo = float(config()["video"].get("lufs_objetivo", -14))
    txt = _ffmpeg_texto([
        "-i", str(ruta),
        "-vf", f"blackdetect=d=0.1:pix_th=0.10,freezedetect=n=-60dB:d={CONGELADO_MIN_S}",
        "-af", f"silencedetect=n=-45dB:d={SILENCIO_MIN_S},ebur128=peak=true",
        "-f", "null", "-"])

    # volumen
    resumen = txt.split("Summary:")[-1] if "Summary:" in txt else ""
    m_i = re.search(r"I:\s+(-?[\d.]+)\s+LUFS", resumen)
    m_p = re.search(r"True peak:\s*\n\s*Peak:\s+(-?[\d.]+|-inf)\s+dBFS", resumen)
    if not m_i:
        r.add("volumen", "aviso", "No se pudo medir el volumen integrado (¿sin audio?)")
    else:
        lufs = float(m_i.group(1))
        pico = float(m_p.group(1)) if m_p and m_p.group(1) != "-inf" else None
        det = f"{lufs:.1f} LUFS (objetivo {objetivo:g} ±{TOL_LUFS} LU)"
        if lufs <= -60:  # video mudo a propósito (sin voz, música ni efectos): no hay nada que normalizar
            r.add("volumen", "aviso", f"Video sin sonido ({lufs:.0f} LUFS)")
        elif abs(lufs - objetivo) > TOL_LUFS:
            r.add("volumen", "error", f"Volumen integrado {det}; diferencia {lufs - objetivo:+.1f} LU")
        else:
            r.add("volumen", "ok", f"Volumen integrado {det}")
        if pico is None:
            r.add("pico_real", "aviso", "No se pudo medir el pico real")
        elif pico > PICO_MAX_DBTP:
            r.add("pico_real", "error", f"Pico real {pico:.1f} dBTP (máximo {PICO_MAX_DBTP:g} dBTP)")
        else:
            r.add("pico_real", "ok", f"Pico real {pico:.1f} dBTP (máximo {PICO_MAX_DBTP:g} dBTP)")

    # cuadros negros
    negros = re.findall(r"black_start:([\d.]+)\s+black_end:([\d.]+)\s+black_duration:([\d.]+)", txt)
    if not negros:
        r.add("cuadros_negros", "ok", "Sin cuadros negros")
    for ini, fin, d in negros:
        ini, d = float(ini), float(d)
        r.add("cuadros_negros", "aviso", f"Cuadros negros de {ini:.2f} s a {float(fin):.2f} s ({d:.2f} s)",
              r.escena_en(ini), ini)

    # tramos congelados
    inicios = [float(x) for x in re.findall(r"freeze_start:\s*([\d.]+)", txt)]
    finales = [float(x) for x in re.findall(r"freeze_end:\s*([\d.]+)", txt)]
    duracion_total = vmlib.duracion(ruta)
    if not inicios:
        r.add("tramos_congelados", "ok", f"Sin tramos sin cambio visual > {CONGELADO_MIN_S} s")
    for k, ini in enumerate(inicios):
        fin = finales[k] if k < len(finales) else duracion_total
        r.add("tramos_congelados", "aviso",
              f"Sin cambio visual de {ini:.2f} s a {fin:.2f} s ({fin - ini:.2f} s)", r.escena_en(ini), ini)

    # silencios
    sil = re.findall(r"silence_start:\s*(-?[\d.]+)", txt)
    sil_fin = re.findall(r"silence_end:\s*(-?[\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)", txt)
    if not sil:
        r.add("silencios", "ok", f"Sin silencios > {SILENCIO_MIN_S:g} s")
    for k, ini in enumerate(sil):
        ini = max(0.0, float(ini))
        d = float(sil_fin[k][1]) if k < len(sil_fin) else duracion_total - ini
        r.add("silencios", "aviso", f"Silencio de {ini:.2f} s a {ini + d:.2f} s ({d:.2f} s)",
              r.escena_en(ini), ini)


# ----------------------------------------------------------------------------- escenas, subtítulos, portada
# ----------------------------------------------------------------------------- movimiento
QUIETO_MAX = 0.20       # fracción de cuadros sin ningún cambio que se avisa (sin contar el cierre)
POP_CELDAS = 3          # celdas que deben parpadear a la vez para contar un destello de un cuadro


def chequear_movimiento(video: Path, r: Registro, fps: float = 30.0) -> None:
    """Mide el movimiento del video final en una rejilla de 8×14 celdas (gris, 1 muestra por celda).

    Avisa de dos defectos que no se ven en una hoja de contacto: un elemento que aparece un solo cuadro y vuelve
    al estado anterior (destello, casi siempre un error de tiempos), y un video con demasiados cuadros idénticos
    al anterior (se lee como diapositivas).
    """
    import subprocess
    import numpy as np
    W, H = 8, 14
    try:
        crudo = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(vmlib.video_final(video)),
                                "-vf", f"scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"],
                               capture_output=True, check=True).stdout
    except (OSError, subprocess.CalledProcessError) as exc:
        r.add("movimiento", "aviso", f"No se pudo medir el movimiento: {exc}")
        return
    f = np.frombuffer(crudo, dtype=np.uint8).astype(np.float32)
    n = len(f) // (W * H)
    if n < 10:
        return
    f = f[:n * W * H].reshape(n, W * H)
    d = np.abs(np.diff(f, axis=0))                     # d[i] = cambio del cuadro i al i+1
    corte = (d.mean(axis=1) > 16) & ((d > 12).sum(axis=1) >= 0.4 * W * H)
    # destello: en celdas que estaban en calma, el cuadro i+1 difiere de i, el i+2 vuelve a ser como i y sigue en calma
    # (un temblor, un parpadeo buscado o un barrido rápido mueven esas celdas antes o después: no cuentan)
    vuelta = np.abs(f[3:-1] - f[1:-3])
    salto = d[1:-2]
    calma = (d[:-3] < 1.5) & (d[3:] < 1.5)
    celdas = ((salto > 14) & (vuelta < 0.15 * salto) & calma).sum(axis=1)
    pops = [i + 2 for i in np.where((celdas >= POP_CELDAS) & ~corte[1:-2] & ~corte[2:-1])[0]]
    for i in pops[:4]:
        t = i / fps
        r.add("destellos", "aviso", f"Posible destello: algo cambia un solo cuadro y vuelve atrás en t = {t:.2f} s (cuadro {i})",
              r.escena_en(t), t)
    if not pops:
        r.add("destellos", "ok", "Sin destellos de un solo cuadro")
    cuerpo = d[:max(1, n - 1 - int(1.5 * fps))]        # el cierre puede quedar quieto
    quietos = float((cuerpo.max(axis=1) < 0.6).mean())
    estado = "aviso" if quietos > QUIETO_MAX else "ok"
    r.add("cuadros_quietos", estado, f"{quietos:.0%} de los cuadros no cambia respecto del anterior"
          + (f" (más de {QUIETO_MAX:.0%}: se lee como diapositivas)" if estado == "aviso" else ""))


FPS_IMAGEN = 5
QUEMADO_MIN = 0.15      # fracción del cuadro casi blanca que se avisa si no es el fondo habitual de la escena
QUEMADO_S = 0.4         # y que dura al menos esto (un destello breve puede ser buscado)
SALTO_TONO = 0.5        # cambio de cálido a frío del fondo entre dos escenas contiguas
SALTOS_MAX = 2          # cambios así que se admiten en una explicación


def tono(rgb) -> float | None:
    """De −1 (frío) a 1 (cálido); None si es tan oscuro que el tono no se percibe."""
    m = float(max(rgb))
    return None if m < 15 else float(rgb[0] - rgb[2]) / m


def medir_imagen(cuadros, escenas: list[dict], fps: float) -> tuple[list[dict], list[str]]:
    """(tramos quemados, escenas cuyo fondo cambia de tono). `cuadros`: n × alto × ancho × 3."""
    import numpy as np
    quemados, saltos, previo = [], [], None
    for e in escenas:
        a = int(np.ceil(e["inicio"] * fps))
        s = cuadros[a:max(a + 1, int(e["fin"] * fps))].astype(np.float32)
        if not len(s):
            continue
        blanco = (s.min(-1) >= 240).mean((1, 2))
        malos = np.where(blanco >= QUEMADO_MIN)[0]
        if len(malos) >= QUEMADO_S * fps + 1 and np.median(blanco) < 0.10:   # con mediana alta, el diseño es claro
            quemados.append({"escena": e["id"], "t": (a + int(malos[0])) / fps, "area": float(blanco.max())})
        borde = np.concatenate([s[:, :, :5].reshape(len(s), -1, 3), s[:, :, -5:].reshape(len(s), -1, 3)], 1)
        entra, sale = tono(np.median(borde[0], 0)), tono(np.median(borde[-1], 0))
        if previo is not None and entra is not None and abs(entra - previo) > SALTO_TONO:
            saltos.append(e["id"])
        previo = sale
    return quemados, saltos


def chequear_imagen(video: Path, r: Registro, tiempos: dict | None, ins: dict | None) -> None:
    """Dos defectos medibles sin mirar el video: zonas quemadas y un fondo que cambia de color sin motivo."""
    if not tiempos:
        return
    import numpy as np
    ancho, alto = (54, 96) if es_vertical(video) else (96, 54)
    res = subprocess.run(["ffmpeg", "-v", "error", "-i", str(vmlib.video_final(video)), "-vf",
                          f"fps={FPS_IMAGEN},scale={ancho}:{alto}:flags=area,format=rgb24", "-f", "rawvideo", "-"],
                         capture_output=True)
    if res.returncode or not res.stdout:
        r.add("imagen", "aviso", "No se pudo medir la imagen")
        return
    cuadros = np.frombuffer(res.stdout, np.uint8).reshape(-1, alto, ancho, 3)
    quemados, saltos = medir_imagen(cuadros, tiempos["escenas"], FPS_IMAGEN)
    for q in quemados:
        r.add("zona_quemada", "aviso", f"Hasta {q['area']:.0%} del cuadro queda casi blanco (¿luz demasiado fuerte?)", q["escena"], q["t"])
    if not quemados:
        r.add("zona_quemada", "ok", "Sin zonas quemadas prolongadas")
    if (ins or {}).get("tipo_video") in ("explicacion", "divulgativo") and len(saltos) > SALTOS_MAX:
        r.add("fondo_cambiante", "aviso", "El fondo pasa de cálido a frío (o al revés) al entrar a " + ", ".join(saltos)
              + ": en una explicación el lugar debería reconocerse")


def chequear_motion(video: Path, r: Registro, tiempos: dict | None) -> None:
    """El montaje se evalúa visualmente. Un cambio de luminancia no prueba calidad."""
    try:
        from comandos.motion import informe
        m = informe(video, tiempos)
    except (ImportError, OSError, ValueError, KeyError, ZeroDivisionError) as exc:
        r.add("motion", "aviso", f"No se pudo generar la revisión de motion: {exc}")
        return
    r.add("motion", "ok", f"revision/motion/ · mediana {m['mediana']} · p90 {m['p90']} · "
          f"poco cambio en {m['poco_cambio_s']} s · {len(m['uniones_s'])} uniones")


def contar_cuadros(ruta: Path) -> int | None:
    res = subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0",
                          "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", str(ruta)],
                         capture_output=True)
    try:
        return int(res.stdout.decode().strip().split(",")[0])
    except ValueError:
        return None


def chequear_escenas(video: Path, r: Registro, tiempos: dict | None) -> None:
    if not tiempos:
        r.add("cuadros_escenas", "aviso", "Sin tiempos.json: no se pueden comparar los cuadros por escena")
        return
    for e in tiempos["escenas"]:
        ruta = video / "escenas" / f"{e['id']}.mp4"
        if not ruta.is_file():
            continue  # ya lo informa «entregables»
        n = contar_cuadros(ruta)
        if n is None:
            r.add("cuadros_escenas", "error", f"No se pudieron contar los cuadros de {ruta.name}", e["id"])
        elif n != e["cuadros"]:
            r.add("cuadros_escenas", "error",
                  f"{ruta.name} tiene {n} cuadros; tiempos.json dice {e['cuadros']} ({n - e['cuadros']:+d})",
                  e["id"])
        else:
            r.add("cuadros_escenas", "ok", f"{ruta.name}: {n} cuadros", e["id"])


def chequear_subtitulos(video: Path, r: Registro, tiempos: dict | None = None) -> None:
    sin_voz = bool(tiempos) and not any(e.get("palabras") for e in tiempos.get("escenas", []))
    ass, srt = video / "subtitulos.ass", video / "subtitulos.srt"
    if ass.is_file():
        n = len(re.findall(r"^Dialogue:", ass.read_text(encoding="utf-8-sig", errors="replace"), re.M))
        r.add("subtitulos_ass", "ok" if n or sin_voz else "error",
              f"{n} eventos Dialogue" if n else ("video sin narración: sin subtítulos" if sin_voz
                                                 else "subtitulos.ass no tiene eventos Dialogue"))
    if srt.is_file():
        n = len(re.findall(r"-->", srt.read_text(encoding="utf-8-sig", errors="replace")))
        r.add("subtitulos_srt", "ok" if n or sin_voz else "error",
              f"{n} bloques" if n else ("video sin narración: sin subtítulos" if sin_voz
                                         else "subtitulos.srt vacío o sin tiempos"))


def chequear_portada(video: Path, r: Registro) -> None:
    ruta = video / "portada.png"
    if not ruta.is_file():
        return
    try:
        with Image.open(ruta) as im:
            tam = im.size
    except Exception as exc:
        r.add("portada", "error", f"portada.png ilegible: {exc}")
        return
    ancho, alto = lienzo(video)
    if tam != (ancho, alto):
        r.add("portada", "error", f"portada.png mide {tam[0]}x{tam[1]} (se espera {ancho}x{alto})")
    else:
        r.add("portada", "ok", f"portada.png {tam[0]}x{tam[1]}")


# ----------------------------------------------------------------------------- zonas (resumen de zonas_dom.json)
def _agrupar(items: list[dict], clave) -> dict:
    """Agrupa hallazgos repetidos en varios instantes: {clave: [t, ...]}."""
    out: dict = {}
    for it in items:
        out.setdefault(clave(it), []).append(it["t"])
    return out


def _ts(ts: list[float]) -> str:
    return ", ".join(f"{t:g}" for t in dict.fromkeys(ts))


def chequear_zonas(video: Path, r: Registro) -> None:
    """Resume revision/zonas_dom.json (comando `zonas`): zona segura, subtítulos, solapes y centrado."""
    if not es_vertical(video):
        r.add("zonas", "ok", "Formato 16:9: las zonas seguras de las apps verticales no aplican")
        return
    if not any((video / "escenas").glob("escena_*.html")):
        return
    ruta = video / "revision" / "zonas_dom.json"
    if not ruta.is_file():
        r.add("zonas", "aviso", "Falta revision/zonas_dom.json: ejecuta `.\\vm.cmd zonas <video>` para medir zona "
                                "segura, solapes de textos/cifras y centrado")
        return
    z = leer_json(ruta)
    if "solapes" not in z or "centrado" not in z:
        r.add("zonas", "aviso", "revision/zonas_dom.json es de una versión anterior (sin solapes ni centrado): "
                                "vuelve a ejecutar `.\\vm.cmd zonas <video>`")
    from vmlib.cache_render import firmas_zonas
    actuales = firmas_zonas(video)
    if not actuales:
        return
    if z.get("firmas") != actuales:
        r.add("zonas", "aviso", "Medición parcial o anterior a los cambios. Se omite hasta ejecutar zonas.")
        return

    hall = z.get("hallazgos", [])
    fuera = [h for h in hall if h.get("fuera_de") or h.get("cortado_por")]
    for (esc, texto, lados), ts in _agrupar(
            fuera, lambda h: (h["escena"], h["texto"], tuple([*h.get("fuera_de", []), *h.get("cortado_por", [])]))).items():
        r.add("zonas_fuera_de_zona", "aviso",
              f"«{texto}» sale de la zona segura por {', '.join(dict.fromkeys(lados))} (t = {_ts(ts)} s)", esc, ts[0])
    sub = [h for h in hall if h.get("invade_subtitulos")]
    for (esc, texto), ts in _agrupar(sub, lambda h: (h["escena"], h["texto"])).items():
        r.add("zonas_subtitulos", "aviso", f"«{texto}» invade la franja de subtítulos (t = {_ts(ts)} s)", esc, ts[0])
    if not fuera and not sub:
        r.add("zonas_fuera_de_zona", "ok", f"{z.get('resumen', {}).get('cajas_medidas', 0)} cajas dentro de la zona "
                                           "segura y fuera de la franja de subtítulos")

    solapes = z.get("solapes", [])
    for (esc, tipo, textos), lst in _agrupar(
            solapes, lambda s: (s["escena"], s["tipo"], tuple(s["textos"]))).items():
        # `_agrupar` devuelve solo los t; recupero el hallazgo para saber si implica una cifra.
        ejemplos = [s for s in solapes if (s["escena"], s["tipo"], tuple(s["textos"])) == (esc, tipo, textos)]
        cifra = any(s.get("cifra") for s in ejemplos)
        sev = max(s["severidad"] for s in ejemplos)
        que = ("se cruza con otro texto o elemento importante" if tipo == "cajas"
               else "queda sobre un fondo recargado (trazos, bordes u otro dibujo detrás)")
        # En escenas 3D el texto siempre va sobre imagen: un fondo con algo de detalle (< 0,05) no se
        # informa, para que los chequeos no empujen a corregir lo que se lee bien.
        if tipo != "cajas" and sev < 0.05:
            continue
        r.add("solapes", "aviso",
              f"{'Cifra ' if cifra else 'Texto '}{' + '.join('«' + t + '»' for t in textos)} {que} "
              f"(severidad {sev:.2f}, t = {_ts(lst)} s)", esc, lst[0])
    if "solapes" in z and not solapes and not z.get("rapido"):
        r.add("solapes", "ok", "Sin solapes entre textos, cifras y elementos importantes ni fondos recargados")

    for av in z.get("avisos_centrado", []):
        r.add("centrado" if av["tipo"] == "desplazado" else "ancho_texto", "aviso", av["mensaje"], av["escena"])
    if not z.get("rapido") and "centrado" in z and not z.get("avisos_centrado"):
        r.add("centrado", "ok", "Contenido centrado en x = 540 y bloques de texto de hasta 700 px")

    for b in z.get("lectura", []):
        r.add("lectura", "aviso", f"«{b['texto']}» se ve {b['visible_s']:g} s y leerlo toma unos "
                                  f"{b['necesario_s']:g} s (t = {b['t']:g} s)", b["escena"], b["t"])
    if "lectura" in z and not z["lectura"]:
        r.add("lectura", "ok", "Cada texto en pantalla dura lo que tarda en leerse")


# ----------------------------------------------------------------------------- principal
def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="chequeos", description=AYUDA)
    ap.add_argument("video", help="ruta de la carpeta del video o su nombre dentro de videos/")
    ap.add_argument("--visual", action="store_true", help="incluye análisis de movimiento y hojas motion a petición")
    args = ap.parse_args(argv)

    video = ruta_video(args.video)
    tiempos = leer_json(video / "tiempos.json") if (video / "tiempos.json").is_file() else None
    ins = leer_json(video / "instrucciones.json") if (video / "instrucciones.json").is_file() else None
    r = Registro(tiempos)

    chequear_entregables(video, r, ins)
    if chequear_formato(video, r, tiempos):
        try:
            analizar_video(video, r)
        except RuntimeError as exc:
            r.add("decodificacion", "error", str(exc))
        chequear_imagen(video, r, tiempos, ins)
        if args.visual:
            chequear_movimiento(video, r, float((tiempos or {}).get("fps", 30)))
        if args.visual and (ins or {}).get("estilo", {}).get("nombre") == "motion":
            chequear_motion(video, r, tiempos)
    chequear_escenas(video, r, tiempos)
    chequear_subtitulos(video, r, tiempos)
    chequear_portada(video, r)
    chequear_zonas(video, r)

    cuenta = {k: sum(1 for i in r.items if i["estado"] == k) for k in ("ok", "aviso", "error")}
    salida = {"version": 1, "video": video.name, "archivo": vmlib.video_final(video).name, "generado": datetime.now().astimezone().isoformat(timespec="seconds"),
              "resumen": cuenta, "chequeos": r.items}
    escribir_json(video / "revision" / "chequeos.json", salida)

    simbolo = {"ok": "OK   ", "aviso": "AVISO", "error": "ERROR"}
    for i in r.items:
        if i["estado"] != "ok":
            donde = f" [{i.get('escena', '')}{' ' + str(i['segundo']) + ' s' if 'segundo' in i else ''}]" \
                if ("escena" in i or "segundo" in i) else ""
            print(f"  {simbolo[i['estado']]} {i['chequeo']}{donde}: {i['detalle']}")
    info(f"Chequeos: {cuenta['ok']} ok, {cuenta['aviso']} avisos, {cuenta['error']} errores "
         f"-> {video / 'revision' / 'chequeos.json'}")
    if cuenta["error"]:
        aviso("Hay errores: corrige antes de entregar.")
        return 1
    return 0
