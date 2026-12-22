"""Lee el montaje real, incluidas las uniones que no se ven en las hojas por escena."""
from __future__ import annotations

import argparse
import math
from pathlib import Path

import av
import numpy as np

from comandos.hoja import armar
from vmlib import RAIZ, escribir_json, info, leer_json, ruta_video, video_final

AYUDA = "Ritmo, tramos de poco cambio y ráfagas de las uniones de un lanzamiento o MP4 de referencia"
PASO = 1 / 30
DESFASES = (-6, -3, -1, 0, 2, 5)


def analizar(mp4: Path, salida: Path, instantes=()) -> dict:
    """Diferencia absoluta de luma en una rejilla temporal común. Memoria acotada a miniaturas."""
    with av.open(str(mp4)) as cont:
        if not cont.streams.video:
            raise ValueError("El archivo no contiene video")
        v = cont.streams.video[0]
        v.thread_type = "AUTO"
        fps = float(v.average_rate or 30)
        tamano = [v.width, v.height]
        escala = 320 / max(v.width, v.height)
        w, h = round(v.width * escala), round(v.height * escala)
        dur = float(v.duration * v.time_base) if v.duration else (cont.duration or 0) / av.time_base
        # El último cuadro se añade al cerrar. En un corte recoger A[-1] y B[0] sin interpolar.
        marcas = [i * dur / 23 for i in range(23)] if dur else [0]
        cortes = [round(t * fps) for t in instantes]
        pedidos = {max(0, n + d) for n in cortes for d in DESFASES}
        muestras, rafaga, cambios = [], {}, []
        previo = origen = None
        reloj = 0
        n = 0
        for i, f in enumerate(cont.decode(v)):
            n += 1
            if origen is None:
                origen = f.time or 0
            t = f.time - origen if f.time is not None else i / fps
            if marcas and t + 0.5 / fps >= marcas[0]:
                muestras.append((round(t, 2), f.to_image(width=w, height=h)))
                marcas.pop(0)
            if i in pedidos:
                rafaga[i] = f.to_image(width=w, height=h)
            # Una muestra por intervalo a 30 Hz. Para tasas bajas se repite la muestra previa.
            objetivo = math.floor(t / PASO + 1e-6)
            if objetivo < reloj:
                continue
            gris = f.to_ndarray(width=w, height=h, format="gray").astype(np.int16)
            if previo is not None:
                cambios.extend([0.] * (objetivo - reloj))
                cambios.append(float(np.abs(gris - previo).mean()))
            previo, reloj = gris, objetivo + 1
        if n < 2 or not cambios:
            raise ValueError("Video demasiado corto para medir movimiento")
        ultima = f.to_image(width=w, height=h)
        if not muestras or muestras[-1][0] != round(t, 2):
            muestras.append((round(t, 2), ultima))
    if any(c >= n for c in cortes):
        raise ValueError(f"Instante fuera del video de {t + 1/fps:.2f} s")

    salida.mkdir(parents=True, exist_ok=True)
    armar(muestras, 4 if w > h else 6, 152).save(salida / "ritmo.jpg", quality=90)
    if cortes:
        indices = [min(n - 1, max(0, c + d)) for c in cortes for d in DESFASES]
        cuadros = [(f"{i/fps:.3f} s", rafaga.get(i, ultima)) for i in indices]
        armar(cuadros, len(DESFASES), 135).save(salida / "uniones.jpg", quality=90)

    def resumen(x):
        med, alto = np.percentile(x, [50, 90])
        return {"mediana": round(float(med), 2), "p90": round(float(alto), 2)}

    segundos = [{"s": i // 30, **resumen(cambios[i:i+30])} for i in range(0, len(cambios), 30)]
    # Una pausa de lectura y un cierre estable pueden ser deliberados. Solo señalar dónde mirar.
    pausas = []
    inicio = 0
    for j, valor in enumerate([*cambios, math.inf]):
        if valor >= 0.65:
            if j - inicio >= 30:
                pausas.append([round(inicio * PASO, 2), round(j * PASO, 2)])
            inicio = j + 1
    datos = {"archivo": mp4.name, "fps": round(fps, 3), "cuadros": n, "tamano": tamano,
             "metodo": "Diferencia absoluta media de gris 0-255, lado mayor 320 px, 30 Hz",
             **resumen(cambios), "poco_cambio_s": pausas, "por_segundo": segundos,
             "uniones_s": list(instantes)}
    escribir_json(salida / "ritmo.json", datos)
    return datos


def informe(video: Path, tiempos: dict | None, instantes=()) -> dict:
    cortes = [e["cuadro_inicio"] / tiempos["fps"] for e in (tiempos or {}).get("escenas", [])[1:]]
    return analizar(video_final(video), video / "revision" / "motion", sorted(set(cortes + list(instantes))))


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm motion", description=AYUDA)
    ap.add_argument("origen", help="video del proyecto, MP4 o carpeta de MP4 de referencia")
    ap.add_argument("--t", help="ráfagas extra en segundos del montaje, separados por coma (fuentes CFR)")
    a = ap.parse_args(argv)
    try:
        marcas = [float(x) for x in a.t.split(",")] if a.t else []
        if any(t < 0 or not math.isfinite(t) for t in marcas):
            ap.error("usa segundos no negativos y finitos")
        p = Path(a.origen)
        if p.is_file():
            archivos = [p]
        else:
            p = ruta_video(a.origen)
            archivos = [video_final(p)] if (p / "instrucciones.json").exists() else sorted(p.glob("*.mp4"))
        if not archivos:
            ap.error("no hay MP4 en la carpeta")
        for mp4 in archivos:
            if (mp4.parent / "tiempos.json").exists() and mp4 == video_final(mp4.parent):
                destino = mp4.parent / "revision" / "motion"
                m = informe(mp4.parent, leer_json(mp4.parent / "tiempos.json"), marcas)
            else:
                destino = RAIZ / "tmp" / "motion" / mp4.stem
                m = analizar(mp4, destino, marcas)
            info(f"{mp4.name} · mediana {m['mediana']} · p90 {m['p90']} · poco cambio {m['poco_cambio_s']} s "
                 f"· ritmo.jpg + ritmo.json{' + uniones.jpg' if m['uniones_s'] else ''} -> {destino}")
    except (OSError, ValueError, av.error.FFmpegError) as error:
        ap.error(str(error))
    return 0
