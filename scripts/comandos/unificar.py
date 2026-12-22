"""Unifica el video: subtítulos, música, mezcla de audio, video_final.mp4 y portada.png."""
from __future__ import annotations

import argparse
import json
import math
import re
import shutil
import subprocess
from pathlib import Path
from typing import Any

import soundfile as sf

import vmlib

from vmlib.sfx_ia import ruta_efecto
from vmlib import (ASSETS_DIR, FUENTES_DIR, aviso, args_codec_video, config, duracion, ejecutar, ffmpeg,
                   ffprobe_json, info, instrucciones, ruta_video, tiempos as leer_tiempos, tmp_video)
from vmlib import subtitulos, capas, cache_render, versiones
from vmlib.formato import es_vertical, lienzo

AYUDA = "Subtítulos, música, mezcla de audio, video_final.mp4 y portada.png a partir de escenas y voz"

SR = 48000
VOZ_LUFS = -16.0           # nivel al que se lleva la voz antes de mezclar (referencia para música y sfx)
SFX_VOLUMEN_DEFECTO_DB = -10.0


# ----------------------------------------------------------------------------- validación
def validar_entradas(video: Path, t: dict[str, Any]) -> list[str]:
    """Devuelve la lista de problemas que impiden unificar (vacía si todo está en orden)."""
    errores = []
    fps = t.get("fps", 30)
    for esc in t["escenas"]:
        mp4 = video / "escenas" / f"{esc['id']}.mp4"
        if not mp4.exists():
            errores.append(f"falta escenas/{esc['id']}.mp4 (ejecuta: .\\vm.cmd render {video.name})")
            continue
        try:
            d = duracion(mp4)
            if abs(d - esc["duracion"]) > 1.5 / fps:
                errores.append(f"{esc['id']}: el MP4 dura {d:.3f} s y tiempos.json dice {esc['duracion']:.3f} s")
        except SystemExit:
            errores.append(f"escenas/{esc['id']}.mp4 no se puede leer")
    if not (video / "audio" / "voz.wav").exists():
        errores.append(f"falta audio/voz.wav (ejecuta: .\\vm.cmd voz {video.name})")
    return errores


# ----------------------------------------------------------------------------- efectos de sonido
def _resolver_instante(en: Any, esc: dict[str, Any], total: float, dur_sfx: float) -> float | None:
    """Instante absoluto (s) de un sfx: 'inicio', 'fin', 'palabra:<texto>[#n]' o segundos relativos."""
    if isinstance(en, (int, float)) or (isinstance(en, str) and re.fullmatch(r"-?\d+([.,]\d+)?", en.strip())):
        return esc["inicio"] + float(str(en).replace(",", "."))
    en = str(en or "inicio").strip()
    if en == "inicio":
        return esc["inicio"]
    if en == "fin":
        # arranca en el corte; en la última escena se adelanta para que el efecto entre completo
        return min(esc["fin"], max(total - dur_sfx, 0.0))
    if en.startswith("palabra:"):
        consulta, n = en[len("palabra:"):], 1
        m = re.fullmatch(r"(.*)#(\d+)", consulta)
        if m:
            consulta, n = m.group(1), int(m.group(2))
        toks = [subtitulos.normalizar(x) for x in consulta.split() if subtitulos.normalizar(x)]
        pals = esc.get("palabras", [])
        norm = [subtitulos.normalizar(p["texto"]) for p in pals]
        hallados = [i for i in range(len(pals) - len(toks) + 1) if toks and norm[i:i + len(toks)] == toks]
        if len(hallados) >= n:
            p = pals[hallados[n - 1]]
            return float(p.get("inicio", esc["inicio"] + p.get("rel_inicio", 0.0)))
        return None
    return None


def efectos_con_eventos(video, ins, esc):
    """VM.eventos guarda tiempos locales en segundos, opcionalmente repetidos."""
    eventos = None
    for fx in ins.get("sfx") or []:
        en = fx.get("en")
        if not str(en).startswith("evento:"):
            yield fx
            continue
        if eventos is None:
            archivo = video / "escenas" / f"{esc['id']}.eventos.json" if video else None
            eventos = json.loads(archivo.read_text(encoding="utf-8")) if archivo and archivo.exists() else {}
        marcas = eventos.get(en[7:])
        if marcas == []:
            raise SystemExit(f"[vm][error] {esc['id']}: {en} no tiene ningún instante")
        for t in marcas if isinstance(marcas, list) else [marcas]:
            if type(t) not in (int, float) or not math.isfinite(t) or not 0 <= t <= esc["duracion"]:
                raise SystemExit(f"[vm][error] {esc['id']}: falta {en} o está fuera de la escena")
            yield {**fx, "en": t}


def resolver_sfx(ins: dict[str, Any], t: dict[str, Any], video: Path | None = None) -> list[dict[str, Any]]:
    """Lista de efectos a mezclar: {archivo, inicio, db, nombre, escena}."""
    por_id = {e["id"]: e for e in t["escenas"]}
    total = float(t["duracion_total"])
    lista = []
    for esc_ins in ins.get("escenas", []):
        esc = por_id.get(esc_ins["id"])
        if not esc:
            continue
        for fx in efectos_con_eventos(video, esc_ins, esc):
            ruta = ruta_efecto(fx["nombre"], video)
            if ruta is None:
                pista = "sfx-ia <video>" if fx.get("prompt") else "sfx"
                aviso(f"{esc['id']}: no existe el efecto '{fx['nombre']}' (¿ejecutaste .\\vm.cmd {pista}?); se omite")
                continue
            dur_sfx = sf.info(str(ruta)).duration
            ini = _resolver_instante(fx.get("en", "inicio"), esc, total, dur_sfx)
            if ini is None:
                aviso(f"{esc['id']}: sfx '{fx['nombre']}' con en={fx.get('en')!r} no se pudo resolver; "
                      f"se coloca al inicio de la escena")
                ini = esc["inicio"]
            if ini >= total:
                aviso(f"{esc['id']}: sfx '{fx['nombre']}' cae fuera del video; se omite")
                continue
            lista.append({"archivo": ruta, "inicio": max(ini, 0.0), "db": float(fx.get("volumen_db", SFX_VOLUMEN_DEFECTO_DB)),
                          "nombre": fx["nombre"], "escena": esc["id"]})
    return lista


# ----------------------------------------------------------------------------- audio
def _stderr(cmd: list) -> str:
    res = ejecutar(cmd)
    return (res.stderr or b"").decode("utf-8", "replace")


def medir_ebur128(ruta: Path) -> dict[str, float]:
    """Sonoridad integrada (LUFS) y pico real (dBTP) de un archivo."""
    txt = _stderr(["ffmpeg", "-hide_banner", "-nostats", "-i", ruta, "-af", "ebur128=peak=true", "-f", "null", "-"])
    resumen = txt[txt.rfind("Summary:"):]
    i = re.search(r"I:\s+(-?[\d.]+|-inf)\s+LUFS", resumen)
    p = re.search(r"Peak:\s+(-?[\d.]+|-inf)\s+dBFS", resumen)
    f = lambda m: float(m.group(1)) if m else float("-inf")  # noqa: E731
    return {"lufs": f(i), "pico_real_db": f(p)}


def _loudnorm_medir(ruta: Path, objetivo: float, tp: float) -> dict[str, Any]:
    txt = _stderr(["ffmpeg", "-hide_banner", "-nostats", "-i", ruta, "-af",
                   f"loudnorm=I={objetivo}:TP={tp}:LRA=11:print_format=json", "-f", "null", "-"])
    return json.loads(txt[txt.rfind("{"): txt.rfind("}") + 1])


def mezclar_audio(video: Path, t: dict[str, Any], ins: dict[str, Any], con_musica: bool = True) -> Path:
    """Voz + música (con sidechain) + efectos -> audio/mezcla_final.wav normalizado a lufs_objetivo."""
    total = float(t["duracion_total"])
    n_total = int(round(total * SR))
    cfg_v, cfg_m = config()["video"], {**config().get("musica", {}), **(ins.get("musica") or {})}
    objetivo = float(cfg_v.get("lufs_objetivo", -14))
    tp = -1.7  # margen sobre el máximo de -1,5 dBTP
    tmp = tmp_video(video, "mezcla")

    voz = video / "audio" / "voz.wav"
    musica = video / "audio" / "musica.wav"
    usar_musica = con_musica and cfg_m.get("tipo", "procedural") != "ninguna" and musica.exists()
    fx = resolver_sfx(ins, t, video)

    destino = video / "audio" / "mezcla_final.wav"
    if not usar_musica and not fx and not any(e.get("audio") or e.get("texto") for e in t["escenas"]):
        # loudnorm con nivel integrado infinito puede introducir un transitorio en silencio digital.
        ffmpeg(["-i", voz, "-ac", "2", "-ar", str(SR), "-c:a", "pcm_s16le", destino])
        return destino
    lufs_voz = medir_ebur128(voz)["lufs"]
    g_voz = min(max(VOZ_LUFS - lufs_voz, -20.0), 20.0) if lufs_voz > -70 else 0.0
    info(f"Voz: {lufs_voz:.1f} LUFS -> ganancia {g_voz:+.1f} dB (referencia {VOZ_LUFS} LUFS)")

    entradas: list[Path] = [voz]
    f = [f"[0:a]aformat=sample_fmts=fltp:channel_layouts=mono,volume={g_voz}dB,"
         f"pan=stereo|c0=c0|c1=c0[vv]"]
    mezcla = ["[vv]"]
    if usar_musica:
        entradas.append(musica)
        k = len(entradas) - 1
        atenuar = abs(float(cfg_m.get("atenuar_bajo_voz_db", -6)))
        # umbral tal que una voz típica (~-17 dBFS RMS a -16 LUFS) baje la música `atenuar` dB (ratio 2,5)
        umbral_db = -17.0 - atenuar / 0.6
        umbral = 10 ** (umbral_db / 20)
        f.append("[vv]asplit=2[vm][vs]")
        mezcla = ["[vm]"]
        f.append(f"[{k}:a]aformat=sample_fmts=fltp:channel_layouts=stereo,"
                 f"volume={float(cfg_m.get('volumen_db', -20))}dB[mu]")
        f.append(f"[mu][vs]sidechaincompress=threshold={umbral:.5f}:ratio=2.5:attack=15:release=400:"
                 f"makeup=1:detection=rms[md]")
        mezcla.append("[md]")
        info(f"Música: {cfg_m.get('volumen_db', -20)} dB, atenuada {atenuar} dB bajo la voz")
    for fxi in fx:
        entradas.append(fxi["archivo"])
        k = len(entradas) - 1
        ms = int(round(fxi["inicio"] * 1000))
        f.append(f"[{k}:a]aformat=sample_fmts=fltp:channel_layouts=mono,volume={fxi['db']}dB,"
                 f"pan=stereo|c0=c0|c1=c0,adelay={ms}:all=1[x{k}]")
        mezcla.append(f"[x{k}]")
        info(f"sfx {fxi['nombre']:<11} en {fxi['inicio']:7.3f} s ({fxi['escena']}, {fxi['db']:+.0f} dB)")
    f.append(f"{''.join(mezcla)}amix=inputs={len(mezcla)}:normalize=0:duration=longest,"
             f"apad=whole_len={n_total},atrim=end_sample={n_total}[mix]")

    previo = tmp / "mezcla_previa.wav"
    cmd = []
    for e in entradas:
        cmd += ["-i", e]
    ffmpeg([*cmd, "-filter_complex", ";".join(f), "-map", "[mix]", "-ar", str(SR), "-c:a", "pcm_f32le", previo])

    # normalización en dos pasadas (lineal) a la sonoridad objetivo
    m = _loudnorm_medir(previo, objetivo, tp)
    silencio = any("inf" in str(m.get(k, "")) for k in ("input_i", "input_tp", "input_thresh", "target_offset"))
    if silencio:  # video sin voz, música ni efectos: no hay nada que normalizar
        m = {"input_i": -70.0, "input_tp": -70.0, "input_lra": 0.0, "input_thresh": -70.0, "target_offset": 0.0}
    ln = ("" if not silencio else "volume=0,") + (f"loudnorm=I={objetivo}:TP={tp}:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
          f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,"
          # loudnorm lineal no limita: un limitador a la tasa alta que entrega loudnorm (≈ sobremuestreo)
          # mantiene el pico real bajo -1,5 dBTP aunque la ganancia lineal lo empuje arriba; el margen
          # extra cubre el sobrepico de la codificación AAC (≈ 1 dB con transitorios fuertes)
          f"alimiter=limit={10 ** ((tp - 1.3) / 20):.4f}:attack=3:release=60:level=0,"
          f"aresample={SR},apad=whole_len={n_total},atrim=end_sample={n_total}")
    ffmpeg(["-i", previo, "-af", ln, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", destino])
    r = medir_ebur128(destino)
    info(f"audio/mezcla_final.wav: {duracion(destino):.3f} s, {r['lufs']:.1f} LUFS, pico real {r['pico_real_db']:.1f} dBTP")
    return destino


# ----------------------------------------------------------------------------- video
def _escapar_ruta_filtro(p: Path) -> str:
    """Ruta absoluta de Windows para una opción de filtro: barras normales y ':' escapado, entre comillas."""
    return "'" + str(p.resolve()).replace("\\", "/").replace(":", "\\:").replace("'", "\\'") + "'"


SALIDA = "video_final.mp4"   # cambia si el archivo está abierto en otro programa (ver main)


def montar_video(video: Path, t: dict[str, Any], con_subtitulos: bool) -> Path:
    """Concatena las escenas, quema el ASS (opcional) y une la mezcla final."""
    tmp = tmp_video(video, "mezcla")
    lista = tmp / "concat.txt"
    lista.write_text("".join(f"file '{(video / 'escenas' / (e['id'] + '.mp4')).resolve().as_posix()}'\n"
                             for e in t["escenas"]), encoding="utf-8")
    fps = t.get("fps", 30)
    total = float(t["duracion_total"])
    cmd = ["-f", "concat", "-safe", "0", "-i", lista, "-i", "audio/mezcla_final.wav"]
    superpuestas = capas.preparar(video, t)
    ass = f"ass=subtitulos.ass:fontsdir={_escapar_ruta_filtro(FUENTES_DIR)}"
    if superpuestas:
        filtros, base = [], "0:v"
        for k, (archivo, inicio, n) in enumerate(superpuestas, 2):
            cmd += ["-i", archivo]
            filtros += [f"[{k}:v]setpts=PTS+{inicio}/({fps}*TB)[c{k}]",
                        f"[{base}][c{k}]overlay=eof_action=pass:repeatlast=0:"
                        f"enable='between(n,{inicio},{inicio+n-1})'[v{k}]"]
            base = f"v{k}"
        if con_subtitulos:
            filtros.append(f"[{base}]{ass}[sub]")
            base = "sub"
        cmd += ["-filter_complex", ";".join(filtros), "-map", f"[{base}]", "-map", "1:a:0"]
    else:
        cmd += ["-map", "0:v:0", "-map", "1:a:0"]
        if con_subtitulos:
            cmd += ["-vf", ass]
    if con_subtitulos or superpuestas:
        cmd += ["-r", str(fps), *args_codec_video()]
    else:
        # Escenas H.264 normalizadas. Reutilizar los paquetes evita otra generación con pérdidas.
        cmd += ["-c:v", "copy"]
    cmd += ["-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-ac", "2",
            "-movflags", "+faststart", "-t", f"{total:.4f}", SALIDA]
    ffmpeg(cmd, cwd=video)  # cwd en la carpeta del video: rutas relativas, sin escapes de unidad
    return video / SALIDA


def crear_portada(video: Path, t: dict[str, Any], ins: dict[str, Any]) -> Path:
    """Cuadro de la escena y segundo indicados, tomado de los MP4 sin subtítulos."""
    p = ins.get("portada") or {}
    por_id = {e["id"]: e for e in t["escenas"]}
    esc = por_id.get(p.get("escena", ""), t["escenas"][0])
    fps = t.get("fps", 30)
    seg = float(p["t"]) if p.get("t") is not None else 0.4 * esc["duracion"]
    seg = min(max(seg, 0.0), max(esc["duracion"] - 1.0 / fps, 0.0))
    ruta = video / "portada.png"
    ffmpeg(["-ss", f"{seg:.3f}", "-i", video / "escenas" / f"{esc['id']}.mp4", "-frames:v", "1",
            "-vf", "scale={}:{}:flags=lanczos".format(*lienzo(video)), ruta])
    info(f"portada.png: {esc['id']} a {seg:.2f} s")
    return ruta


def verificar(video: Path, t: dict[str, Any]) -> list[str]:
    """Revisa video_final.mp4 con ffprobe, imprime el resumen y devuelve los problemas hallados."""
    fin = video / SALIDA
    datos = ffprobe_json(fin)
    v = next((s for s in datos["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in datos["streams"] if s["codec_type"] == "audio"), None)
    fps = t.get("fps", 30)
    total = float(t["duracion_total"])
    cuadros = sum(e["cuadros"] for e in t["escenas"])
    problemas = []
    if not v:
        return ["no hay pista de video"]
    num, den = (int(x) for x in v["r_frame_rate"].split("/"))
    fps_real = num / den
    dur = float(datos["format"]["duration"])
    ancho, alto = lienzo(video)
    if (v["width"], v["height"]) != (ancho, alto):
        problemas.append(f"resolución {v['width']}x{v['height']} (se esperaba {ancho}x{alto})")
    if abs(fps_real - fps) > 0.01:
        problemas.append(f"fps {fps_real:.3f} (se esperaban {fps})")
    if abs(dur - total) > 1.0 / fps:
        problemas.append(f"duración {dur:.3f} s (se esperaban {total:.3f} s ±1 cuadro)")
    if not a:
        problemas.append("no hay pista de audio")
    elif int(a["sample_rate"]) != SR:
        problemas.append(f"audio a {a['sample_rate']} Hz (se esperaban {SR})")
    nb = v.get("nb_frames")
    if nb and abs(int(nb) - cuadros) > 1:
        problemas.append(f"{nb} cuadros (se esperaban {cuadros})")
    mb = fin.stat().st_size / 1e6
    info(f"Resumen de {SALIDA}")
    info(f"  video : {v['codec_name']} {v.get('profile', '')} {v['width']}x{v['height']} {v['pix_fmt']} "
         f"{fps_real:g} fps, {nb or '?'} cuadros (esperados {cuadros})")
    if a:
        info(f"  audio : {a['codec_name']} {a['sample_rate']} Hz {a['channels']} canales "
             f"{int(a.get('bit_rate', 0)) // 1000} kb/s")
    info(f"  dura  : {dur:.3f} s (esperado {total:.3f} s), {mb:.2f} MB")
    r = medir_ebur128(fin)
    info(f"  nivel : {r['lufs']:.1f} LUFS, pico real {r['pico_real_db']:.1f} dBTP")
    if r["pico_real_db"] > -1.4:
        problemas.append(f"pico real {r['pico_real_db']:.1f} dBTP supera el límite de -1,5")
    return problemas


# ----------------------------------------------------------------------------- comando
def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm unificar", description=AYUDA)
    ap.add_argument("video", help="carpeta del video o su nombre dentro de videos/")
    ap.add_argument("--sin-subtitulos", action="store_true", help="no quema los subtítulos en el video")
    ap.add_argument("--sin-musica", action="store_true", help="no mezcla música de fondo")
    ap.add_argument("--sin-version", action="store_true",
                    help="no conserva el video_final.mp4 anterior como video_final_vN.mp4")
    ap.add_argument("--musica-nueva", action="store_true", help="regenera audio/musica.wav aunque exista")
    args = ap.parse_args(argv)

    video = ruta_video(args.video)
    t = leer_tiempos(video)
    ins = instrucciones(video)
    cache_render.comprobar_narracion(ins, t)
    errores = validar_entradas(video, t)
    if errores:
        raise SystemExit("[vm] No se puede unificar:\n  - " + "\n  - ".join(errores))

    op = subtitulos.opciones(ins)
    activos = op.get("activo", True) and not args.sin_subtitulos
    if activos and not es_vertical(video):
        aviso("formato 16:9: los subtítulos quemados solo existen para 9:16; se escriben .srt/.ass sin quemarlos")
        activos = False
    # subtítulos: siempre se escriben (el .srt sirve para publicar); solo el quemado es opcional
    subtitulos.escribir(video, op)

    if not args.sin_musica:
        from comandos.musica import asegurar
        asegurar(video, args.musica_nueva)
    cache_render.adoptar(video)
    vencidas = cache_render.vencidas(video, montaje=True)
    if vencidas:
        raise SystemExit("[vm][error] Render pendiente tras cambios en " + ", ".join(vencidas)
                         + ". Usa produccion --desde render.")
    mezclar_audio(video, t, ins, con_musica=not args.sin_musica)
    anterior = video / "video_final.mp4"
    n = max([int(m.group(1)) for p in video.glob("video_final_v*.mp4")
             if (m := re.fullmatch(r"video_final_v(\d+)\.mp4", p.name))] or [0]) + 1
    en_uso = False
    if anterior.exists():
        try:
            with open(anterior, "r+b"):
                pass
        except PermissionError:
            en_uso = True
    global SALIDA
    SALIDA = "video_final.mp4"
    if en_uso:
        # Un reproductor (o la sincronización) tiene abierto video_final.mp4: no se puede reemplazar.
        SALIDA = f"video_final_v{n}.mp4"
        aviso(f"video_final.mp4 está abierto en otro programa: el video nuevo queda en {SALIDA}. "
              "Ciérralo y repite `unificar` para dejarlo como video_final.mp4.")
    entrega = SALIDA
    SALIDA = ".montaje.tmp.mp4"
    try:
        montar_video(video, t, con_subtitulos=bool(activos))
        problemas = verificar(video, t)
        if problemas:
            for p in problemas:
                aviso(p)
            return 1
        crear_portada(video, t, ins)
        if anterior.exists() and not en_uso and not args.sin_version and not versiones.contiene(video, anterior):
            shutil.copy2(anterior, video / f"video_final_v{n}.mp4")
            info(f"Versión anterior conservada: video_final_v{n}.mp4")
        (video / SALIDA).replace(video / entrega)
    finally:
        SALIDA = entrega
    vmlib.escribir_json(video / "registro/salida.json", {"archivo": SALIDA})
    if not args.sin_version:
        v, nueva = versiones.guardar(video, "entrega")
        if nueva:
            ruta_e = video / "estado.json"
            estado = vmlib.leer_json(ruta_e) if ruta_e.exists() else {"creado": vmlib.ahora_iso(), "etapas": [], "externos": []}
            estado.setdefault("versiones", []).append({"n": v["n"], "fecha": v["fecha"]})
            vmlib.escribir_json(ruta_e, estado)
            info(f"Versión {v['n']} guardada (vm version volver {video.name} {v['n']} la recupera)")
    info(f"Unificación terminada sin problemas: {SALIDA}, portada.png, audio/mezcla_final.wav")
    return 0
