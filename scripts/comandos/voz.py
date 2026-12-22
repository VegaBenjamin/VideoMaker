"""voz <video>: audio por escena, audio/voz.wav, tiempos.json y tiempos.js (contratos §4)."""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

from vmlib import (CACHE, ahora_iso, aviso, con_formato, config, env, escribir_json, info, leer_json, ruta_video)
from vmlib.tts import ErrorProveedor, PROVEEDORES, obtener
from vmlib.tts.palabras import mapear, tokenizar

AYUDA = "Genera la voz por escena, audio/voz.wav y los tiempos (tiempos.json / tiempos.js)"

SR = 48000
CACHE_VOZ = CACHE / "voz"
UMBRAL_SILENCIO_DB = -48.0   # por debajo de este nivel (RMS en ventanas de 10 ms) se considera silencio
RELLENO_INICIO_S = 0.03      # aire que se deja antes de la primera palabra
RELLENO_FIN_S = 0.10         # y después de la última (cola natural de la voz)


# ----------------------------------------------------------------------------- opciones
def resolver_opciones(datos: dict, args) -> tuple[str, dict]:
    """Proveedor y opciones de voz: CLI > instrucciones.json > config/videomaker.json."""
    cfg = config()["voz"]
    ins = datos.get("voz", {})
    ins_prov = ins.get("proveedor") or cfg["proveedor"]
    prov = args.proveedor or ins_prov
    pc = cfg["proveedores"].get(prov, {})
    mismo = prov == ins_prov  # las opciones de instrucciones solo valen para su propio proveedor

    def elegir(clave):
        return (ins.get(clave) if mismo else None) or pc.get(clave)

    opciones = {"voz": args.voz or elegir("voz"), "velocidad": elegir("velocidad"),
                "tono": elegir("tono"), "modelo": elegir("modelo")}
    for clave in ("estabilidad", "similitud", "estilo"):  # ajustes de voz de ElevenLabs (0–1)
        valor = ins.get(clave) if mismo and ins.get(clave) is not None else pc.get(clave)
        if valor is not None:
            opciones[clave] = valor
    if elegir("instruccion"):  # tono por instrucción escrita (qwen3-tts); no altera la caché de otros
        opciones["instruccion"] = elegir("instruccion")
    idioma = idioma_voz(datos)
    if idioma != "es":  # el español no se anota: las claves de la caché de voz existente siguen valiendo
        opciones["idioma"] = idioma
        if not (args.voz or (mismo and ins.get("voz"))):  # la voz por defecto del proveedor es española
            opciones["voz"] = (pc.get("voces_por_idioma") or {}).get(idioma)
            if prov == "edge-tts" and not opciones["voz"]:  # cualquier idioma: la primera voz de Edge de ese idioma
                from vmlib.tts.edge import voz_de_idioma
                opciones["voz"] = voz_de_idioma(idioma)
    if prov == "elevenlabs" and not opciones["voz"]:
        opciones["voz"] = env("ELEVENLABS_VOICE_ID")
    return prov, opciones


def idioma_voz(datos: dict) -> str:
    """Idioma de la narración (ISO 639-1).

    instrucciones.voz.idioma (ese video) > VM_IDIOMA de .env (preferencia de quien usa el proyecto) >
    voz.idioma de config/videomaker.json > es.
    """
    from vmlib import env
    return str(datos.get("voz", {}).get("idioma") or env("VM_IDIOMA") or config()["voz"].get("idioma") or "es").lower()[:2]


AJUSTES_PERSONAJE = ("voz", "velocidad", "tono", "modelo", "estabilidad", "similitud", "estilo", "instruccion")


def opciones_personaje(datos: dict, opciones: dict, personaje: str | None) -> dict:
    """Opciones de voz de un personaje (`voz.personajes.<nombre>`) sobre las del narrador.

    Sirve para videos con más de una voz (narrador y un personaje que habla): la escena con
    `"personaje": "<nombre>"` se sintetiza entera con esa voz, del mismo proveedor.
    """
    if not personaje:
        return opciones
    p = datos.get("voz", {}).get("personajes", {}).get(personaje)
    if p is None:
        raise SystemExit(f"[vm] El personaje «{personaje}» no está en voz.personajes de instrucciones.json")
    return {**opciones, **{k: p[k] for k in AJUSTES_PERSONAJE if p.get(k) is not None}}


def ajuste_personaje(datos: dict, personaje: str | None, clave: str, base: float) -> float:
    """acelerar o tono_semitonos propios del personaje (si los tiene); si no, los del narrador."""
    if not personaje:
        return base
    valor = datos.get("voz", {}).get("personajes", {}).get(personaje, {}).get(clave)
    return base if valor is None else float(valor)


# ----------------------------------------------------------------------------- caché
def _clave(prov: str, opciones: dict, texto: str) -> str:
    base = json.dumps([prov, opciones, texto], sort_keys=True, ensure_ascii=False)
    return hashlib.sha1(base.encode("utf-8")).hexdigest()[:24]


def caracteres_por_sintetizar(datos: dict, prov: str, opciones: dict, forzar: bool = False) -> int:
    """Caracteres que habría que pagar: solo las escenas cuya voz no está en la caché."""
    total = 0
    for e in datos["escenas"]:
        texto = e["narracion"].strip()
        if texto:
            clave = _clave(prov, opciones_personaje(datos, opciones, e.get("personaje")), texto)
            if forzar or not (CACHE_VOZ / f"{clave}.wav").exists() or not (CACHE_VOZ / f"{clave}.json").exists():
                total += len(texto)
    return total


def _compatibilidad_av() -> None:
    """faster-whisper 1.2.1 llama av.open(metadata_errors=...), que PyAV 19 ya no acepta.

    No se puede cambiar la versión instalada; se descarta ese argumento (solo ignora errores de metadatos).
    """
    import av
    if getattr(av.open, "_vm", False):
        return
    original = av.open

    def abrir(*a, **k):
        k.pop("metadata_errors", None)
        return original(*a, **k)
    abrir._vm = True
    av.open = abrir


def alinear_whisper(wav: Path, texto: str, idioma: str = "es") -> list[dict]:
    _compatibilidad_av()
    from vmlib.whisper import transcribir
    return transcribir(wav, idioma=idioma, pista=texto)["palabras"]


FIDELIDAD_MIN = 0.8   # parecido mínimo entre lo que se oye y el guion antes de avisar


def fidelidad(texto: str, oido: str) -> float:
    """Parecido (0–1) entre las palabras del guion y las que Whisper oye en el audio.

    Las cifras se dejan fuera: el guion puede traer «8» y la voz decir «ocho».
    """
    from difflib import SequenceMatcher
    from vmlib.tts.palabras import normalizar

    def limpias(t: str) -> list[str]:
        return [w for w in (normalizar(x) for x in t.split()) if w and not any(c.isdigit() for c in w)]
    a, b = limpias(texto), limpias(oido)
    return SequenceMatcher(None, a, b, autojunk=False).ratio() if a and b else (1.0 if not a else 0.0)


def oir(wav: Path, meta: Path, idioma: str = "es") -> str:
    """Transcripción libre (sin el guion como pista) del audio de una escena; se guarda en la caché."""
    meta_d = leer_json(meta)
    if "oido" not in meta_d:
        _compatibilidad_av()
        from vmlib.whisper import transcribir
        meta_d["oido"] = transcribir(wav, idioma=idioma)["texto"]
        escribir_json(meta, meta_d)
    return meta_d["oido"]


def palabras_escena(prov, nombre: str, opciones: dict, texto: str, *, alinear: bool, forzar: bool,
                    verificar: bool = False):
    """Voz cruda de una escena (con caché) y sus palabras ya mapeadas a los tokens del guion.

    Devuelve (wav_crudo, palabras, origen, sintetizada: bool). Con `verificar`, además compara lo
    que se oye con el guion y avisa si se parecen poco (palabra comida, inventada o mal leída).
    """
    res = _palabras_escena(prov, nombre, opciones, texto, alinear=alinear, forzar=forzar)
    if verificar:
        clave = _clave(nombre, opciones, texto)
        oido = oir(res[0], CACHE_VOZ / f"{clave}.json", opciones.get("idioma", "es"))
        f = fidelidad(texto, oido)
        if f < FIDELIDAD_MIN:
            aviso(f"La voz se parece {f:.0%} al guion. Guion: «{texto}» · Se oye: «{oido}»")
    return res


def _palabras_escena(prov, nombre: str, opciones: dict, texto: str, *, alinear: bool, forzar: bool):
    CACHE_VOZ.mkdir(parents=True, exist_ok=True)
    clave = _clave(nombre, opciones, texto)
    wav, meta = CACHE_VOZ / f"{clave}.wav", CACHE_VOZ / f"{clave}.json"
    sintetizada = False
    if forzar or not (wav.exists() and meta.exists()):
        crudas = prov.sintetizar(texto, opciones, wav)
        meta_d = {"proveedor": crudas}  # marcas del TTS sin mapear (None si no las entrega)
        escribir_json(meta, meta_d)
        sintetizada = True
    else:
        meta_d = leer_json(meta)
    dur = sf.info(str(wav)).duration
    tokens = tokenizar(texto)
    if not alinear and meta_d.get("proveedor"):
        return wav, mapear(tokens, meta_d["proveedor"], dur), "proveedor", sintetizada
    if "alineacion" not in meta_d:  # Whisper se ejecuta una vez por audio y se guarda
        meta_d["alineacion"] = alinear_whisper(wav, texto, opciones.get("idioma", "es"))
        escribir_json(meta, meta_d)
    return wav, mapear(tokens, meta_d["alineacion"], dur), "alineacion", sintetizada


# ----------------------------------------------------------------------------- audio
def recortar_silencio(datos: np.ndarray) -> tuple[np.ndarray, float]:
    """Quita el silencio inicial y final. Devuelve (audio, segundos recortados al inicio)."""
    ventana = SR // 100
    n = len(datos) // ventana
    if n == 0:
        return datos, 0.0
    rms = np.sqrt(np.mean(datos[: n * ventana].reshape(n, ventana) ** 2, axis=1) + 1e-12)
    activos = np.nonzero(20 * np.log10(rms) > UMBRAL_SILENCIO_DB)[0]
    if len(activos) == 0:
        return datos, 0.0
    ini = max(0, int(activos[0] * ventana - RELLENO_INICIO_S * SR))
    fin = min(len(datos), int((activos[-1] + 1) * ventana + RELLENO_FIN_S * SR))
    recorte = datos[ini:fin].copy()
    f = min(len(recorte) // 2, int(0.004 * SR))  # fundido de 4 ms contra chasquidos
    if f > 0:
        rampa = np.linspace(0, 1, f, dtype=np.float32)
        recorte[:f] *= rampa
        recorte[-f:] *= rampa[::-1]
    return recorte, ini / SR


def tono_semitonos(datos: dict, args) -> float:
    """Subida o bajada de tono en semitonos: CLI > instrucciones.json (voz.tono_semitonos) > config."""
    if getattr(args, "tono_semitonos", None) is not None:
        return float(args.tono_semitonos)
    valor = datos.get("voz", {}).get("tono_semitonos", config()["voz"].get("tono_semitonos", 0))
    return float(valor or 0)


def cambiar_tono(audio: np.ndarray, semitonos: float) -> np.ndarray:
    """Sube (o baja) el tono sin cambiar la duración (filtro rubberband de ffmpeg).

    Se aplica después de la caché: cambiar el tono no vuelve a sintetizar (no gasta créditos), y como la
    duración no cambia, las marcas por palabra siguen valiendo.
    """
    import shutil
    import subprocess
    if not semitonos:
        return audio
    exe = shutil.which("ffmpeg")
    if not exe:
        raise SystemExit("[vm] tono_semitonos necesita ffmpeg en el PATH")
    factor = 2 ** (semitonos / 12)
    r = subprocess.run([exe, "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0",
                        "-af", f"rubberband=pitch={factor:.6f}", "-f", "f32le", "-ar", str(SR), "-ac", "1",
                        "pipe:1"], input=audio.astype(np.float32).tobytes(), capture_output=True)
    if r.returncode != 0:
        raise SystemExit(f"[vm] No se pudo cambiar el tono (¿ffmpeg sin rubberband?): {r.stderr.decode()[:300]}")
    salida = np.frombuffer(r.stdout, dtype=np.float32)
    if len(salida) >= len(audio):  # misma duración exacta que el original
        return salida[: len(audio)].copy()
    return np.concatenate([salida, np.zeros(len(audio) - len(salida), dtype=np.float32)])


def factor_acelerar(datos: dict, args) -> float:
    """Factor de «efecto ardilla»: CLI > instrucciones.json (voz.acelerar) > config. 1 = sin cambio."""
    if getattr(args, "acelerar", None) is not None:
        return float(args.acelerar)
    valor = datos.get("voz", {}).get("acelerar", config()["voz"].get("acelerar", 1))
    return float(valor or 1)


def acelerar(audio: np.ndarray, factor: float) -> np.ndarray:
    """Reproduce la voz más rápido, como un disco a más velocidad: la duración se divide por `factor` y
    el tono sube 12·log2(factor) semitonos a la vez. No procesa la onda (solo la remuestrea), por eso
    suena limpio, a diferencia de `cambiar_tono`. Las marcas por palabra se dividen por el mismo factor.
    """
    import shutil
    import subprocess
    if not factor or abs(factor - 1) < 1e-6:
        return audio
    exe = shutil.which("ffmpeg")
    if not exe:
        raise SystemExit("[vm] acelerar necesita ffmpeg en el PATH")
    r = subprocess.run([exe, "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0",
                        "-af", f"asetrate={round(SR * factor)},aresample={SR}", "-f", "f32le", "-ar", str(SR),
                        "-ac", "1", "pipe:1"], input=audio.astype(np.float32).tobytes(), capture_output=True)
    if r.returncode != 0:
        raise SystemExit(f"[vm] No se pudo acelerar la voz: {r.stderr.decode()[:300]}")
    return np.frombuffer(r.stdout, dtype=np.float32).copy()


def factor_tempo(datos: dict, args) -> float:
    """Factor de tempo sin cambiar el tono: CLI > instrucciones.json (voz.tempo) > config. 1 = sin cambio."""
    if getattr(args, "tempo", None) is not None:
        return float(args.tempo)
    valor = datos.get("voz", {}).get("tempo", config()["voz"].get("tempo", 1))
    return float(valor or 1)


def cambiar_tempo(audio: np.ndarray, factor: float) -> np.ndarray:
    """Habla más rápida (o más lenta) sin cambiar el tono (filtro atempo de ffmpeg, 0,5–2).

    Se aplica después de la caché: no vuelve a sintetizar. La duración se divide por `factor` y las marcas
    por palabra también. Útil para ajustar el largo total de un video sin gastar caracteres; por encima de
    ≈ 1,2 empieza a notarse.
    """
    import shutil
    import subprocess
    if not factor or abs(factor - 1) < 1e-6:
        return audio
    exe = shutil.which("ffmpeg")
    if not exe:
        raise SystemExit("[vm] tempo necesita ffmpeg en el PATH")
    r = subprocess.run([exe, "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "pipe:0",
                        "-af", f"atempo={factor:.4f}", "-f", "f32le", "-ar", str(SR), "-ac", "1", "pipe:1"],
                       input=audio.astype(np.float32).tobytes(), capture_output=True)
    if r.returncode != 0:
        raise SystemExit(f"[vm] No se pudo cambiar el tempo de la voz: {r.stderr.decode()[:300]}")
    return np.frombuffer(r.stdout, dtype=np.float32).copy()


def _mono48(wav: Path) -> np.ndarray:
    datos, sr = sf.read(str(wav), dtype="float32", always_2d=True)
    if sr != SR:
        raise SystemExit(f"[vm] {wav} no está a {SR} Hz")
    return datos.mean(axis=1)


# ----------------------------------------------------------------------------- principal
def construir(video: Path, datos: dict, args) -> int:
    cfg = config()["voz"]
    prov_nombre, opciones = resolver_opciones(datos, args)
    prov = obtener(prov_nombre)
    escenas = datos["escenas"]
    hay_voz = any(e["narracion"].strip() for e in escenas)
    if hay_voz:
        try:
            prov.verificar()
            if hasattr(prov, "disponibles"):   # avisar antes de gastar, no a mitad del guion
                faltan = caracteres_por_sintetizar(datos, prov_nombre, opciones, args.forzar)
                quedan = prov.disponibles() if faltan else None
                if quedan is not None and quedan < faltan:
                    raise ErrorProveedor(f"{prov_nombre}: quedan {quedan} caracteres y esta voz necesita {faltan}.")
        except ErrorProveedor as exc:
            respaldo = cfg.get("respaldo")
            if args.proveedor or not respaldo or respaldo == prov_nombre:
                print(f"[vm] {exc}", file=sys.stderr)
                return 1
            aviso(f"{exc} Se usa el proveedor de respaldo: {respaldo}.")
            args.proveedor = respaldo
            prov_nombre, opciones = resolver_opciones(datos, args)
            prov = obtener(prov_nombre)
            prov.verificar()
    fps = config()["video"]["fps"]
    pausa = datos.get("voz", {}).get("pausa_entre_escenas_s", cfg["pausa_entre_escenas_s"])
    silencio_final = cfg["silencio_final_s"]
    (video / "audio").mkdir(exist_ok=True)

    semitonos = tono_semitonos(datos, args)
    factor = factor_acelerar(datos, args)
    tempo = factor_tempo(datos, args)
    info(f"Proveedor: {prov_nombre} · voz: {opciones['voz'] or '(por defecto)'}"
         + (f" · idioma {opciones['idioma']}" if opciones.get("idioma") else "")
         + (f" · acelerada ×{factor:g}" if factor != 1 else "")
         + (f" · tempo ×{tempo:g}" if tempo != 1 else "")
         + (f" · tono {semitonos:+g} semitonos" if semitonos else "")
         + (" · alineación con Whisper" if args.alinear else ""))
    resultados, pos, seg_nuevos, nuevas = [], 0, 0.0, 0
    for i, esc in enumerate(escenas):
        texto = esc["narracion"].strip()
        ultima = i == len(escenas) - 1
        audio, palabras, origen, voz_n, lectura = None, [], None, 0, 0.0
        if texto:
            try:
                personaje = esc.get("personaje")
                op_esc = opciones_personaje(datos, opciones, personaje)
                if esc.get("voz_instruccion") and prov_nombre == "qwen3-tts":
                    op_esc = {**op_esc, "instruccion": esc["voz_instruccion"]}
                wav, mapeadas, origen, nueva = palabras_escena(
                    prov, prov_nombre, op_esc, texto, alinear=args.alinear, forzar=args.forzar,
                    verificar=getattr(args, "verificar", False))
            except ErrorProveedor as exc:
                registrar_costo(video, prov, prov_nombre, nuevas, seg_nuevos)
                respaldo = cfg.get("respaldo")
                if (not args.proveedor and respaldo and respaldo != prov_nombre
                        and getattr(exc, "sin_cuota", False) and not datos.get("voz", {}).get("personajes")):
                    aviso(f"Cuota agotada. Se rehace toda la voz con {respaldo} para mantener el timbre.")
                    args.proveedor, args.voz = respaldo, None
                    return construir(video, datos, args)
                raise SystemExit(f"[vm] {esc['id']}: {exc}")
            f_esc = ajuste_personaje(datos, personaje, "acelerar", factor)
            st_esc = ajuste_personaje(datos, personaje, "tono_semitonos", semitonos)
            t_esc = ajuste_personaje(datos, personaje, "tempo", tempo)
            crudo = cambiar_tempo(acelerar(cambiar_tono(_mono48(wav), st_esc), f_esc), t_esc)
            if f_esc * t_esc != 1:  # las marcas vienen del audio sin acelerar
                k = f_esc * t_esc
                mapeadas = [{**w, "inicio": w["inicio"] / k, "fin": w["fin"] / k} for w in mapeadas]
            recortado, desfase = recortar_silencio(crudo)
            voz_n = len(recortado)
            audio = recortado
            lectura = voz_n / SR
            for w in mapeadas:  # los tiempos pasan a ser relativos al audio recortado
                a = min(max(w["inicio"] - desfase, 0.0), lectura)
                b = min(max(w["fin"] - desfase, a), lectura)
                palabras.append({"texto": w["texto"], "rel_inicio": round(a, 3), "rel_fin": round(b, 3)})
            if nueva:
                nuevas += 1
                seg_nuevos += len(crudo) / SR * f_esc * t_esc  # segundos sintetizados, antes de acelerar
        dur = max(lectura + (pausa if texto else 0.0), esc.get("duracion_min_s", 0.0))
        if ultima:
            dur += silencio_final
        n = max(int(round(dur * SR)), voz_n)
        resultados.append({"esc": esc, "audio": audio, "palabras": palabras, "origen": origen,
                           "voz_n": voz_n, "n": n, "ini_n": pos})
        pos += n
    total_n = pos
    duracion_total = round(total_n / SR, 4)

    # voz completa: cada escena en su instante; el resto es silencio
    voz_total = np.zeros(total_n, dtype=np.float32)
    for r in resultados:
        if r["audio"] is not None:
            voz_total[r["ini_n"]: r["ini_n"] + r["voz_n"]] = r["audio"]
    sf.write(str(video / "audio" / "voz.wav"), voz_total, SR, subtype="PCM_16")

    escenas_json, cuadro = [], 0
    for i, r in enumerate(resultados):
        id_ = r["esc"]["id"]
        inicio = round(r["ini_n"] / SR, 4)
        fin = duracion_total if i == len(resultados) - 1 else round((r["ini_n"] + r["n"]) / SR, 4)
        cuadro_fin = int(round(fin * fps))
        archivo = video / "audio" / f"{id_}.wav"
        if r["audio"] is not None:
            sf.write(str(archivo), r["audio"], SR, subtype="PCM_16")
        elif archivo.exists():
            archivo.unlink()  # la escena quedó sin voz: no dejar un audio viejo
        escenas_json.append({
            "id": id_, "inicio": inicio, "fin": fin, "duracion": round(fin - inicio, 4),
            "cuadro_inicio": cuadro, "cuadros": cuadro_fin - cuadro,
            "voz_inicio": inicio, "voz_fin": round(inicio + r["voz_n"] / SR, 4),
            "audio": f"audio/{id_}.wav" if r["audio"] is not None else None,
            "texto": r["esc"]["narracion"].strip(),
            "personaje": r["esc"].get("personaje"),
            "palabras": [{"texto": w["texto"], "inicio": round(inicio + w["rel_inicio"], 3),
                          "fin": round(inicio + w["rel_fin"], 3), "rel_inicio": w["rel_inicio"],
                          "rel_fin": w["rel_fin"]} for w in r["palabras"]],
        })
        cuadro = cuadro_fin
    origenes = {r["origen"] for r in resultados if r["origen"]}
    tiempos = {
        "version": 1, "fps": fps, "duracion_total": duracion_total, "proveedor": prov_nombre,
        "voz": opciones["voz"], "idioma": idioma_voz(datos), "origen_palabras": "alineacion" if "alineacion" in origenes else "proveedor",
        "escenas": escenas_json,
    }
    escribir_json(video / "tiempos.json", tiempos)
    (video / "tiempos.js").write_text(
        "window.VM_TIEMPOS = " + json.dumps(tiempos, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")

    registrar_costo(video, prov, prov_nombre, nuevas, seg_nuevos)
    resumen(escenas_json, duracion_total, cuadro)
    return 0


def registrar_costo(video: Path, prov, nombre: str, escenas_nuevas: int, segundos: float) -> None:
    tarifa = prov.costo_usd_por_minuto()
    if not escenas_nuevas or tarifa <= 0:
        return
    ruta = video / "estado.json"
    estado = leer_json(ruta) if ruta.exists() else {"creado": ahora_iso(), "etapas": [], "externos": []}
    usd = round(segundos / 60 * tarifa, 4)
    estado.setdefault("externos", []).append({
        "fecha": ahora_iso(), "servicio": nombre, "usd": usd, "etapa": "audio",
        "detalle": f"{escenas_nuevas} escena(s), {segundos:.1f} s de voz sintetizada"})
    escribir_json(ruta, estado)
    info(f"Costo externo registrado: {usd} USD ({nombre})")


def resumen(escenas: list[dict], total: float, cuadros: int) -> None:
    print(f"\n{'escena':<10} {'inicio':>7} {'duración':>9} {'voz':>6} {'cuadros':>8} {'palabras':>9}")
    for e in escenas:
        voz = e["voz_fin"] - e["voz_inicio"]
        print(f"{e['id']:<10} {e['inicio']:>7.2f} {e['duracion']:>8.2f}s {voz:>5.2f}s {e['cuadros']:>8} {len(e['palabras']):>9}")
    print(f"{'TOTAL':<10} {'':>7} {total:>8.2f}s {'':>6} {cuadros:>8} {sum(len(e['palabras']) for e in escenas):>9}")
    info(f"Listo: audio/voz.wav, tiempos.json y tiempos.js ({total:.2f} s, {cuadros} cuadros)")


def main(argv: list[str]) -> int:
    p = argparse.ArgumentParser(prog="vm voz", description=AYUDA)
    p.add_argument("video", help="carpeta del video o su nombre dentro de videos/")
    p.add_argument("--proveedor", choices=PROVEEDORES, help="por defecto el de instrucciones.json o la config (kokoro y chatterbox: declarados, no instalados)")
    p.add_argument("--voz", help="nombre de la voz del proveedor")
    p.add_argument("--alinear", action="store_true",
                   help="ignora las marcas del proveedor y alinea las palabras con Whisper")
    p.add_argument("--verificar", action="store_true",
                   help="transcribe cada escena con Whisper y avisa si lo que se oye se parece poco al guion "
                        "(útil con voces locales, que a veces se comen o inventan palabras)")
    p.add_argument("--forzar", action="store_true", help="resintetiza aunque haya caché")
    p.add_argument("--tono-semitonos", type=float, dest="tono_semitonos",
                   help="sube (+) o baja (-) el tono sin cambiar la duración; por defecto voz.tono_semitonos "
                        "de instrucciones.json o 0. No vuelve a sintetizar (usa la caché)")
    p.add_argument("--acelerar", type=float,
                   help="efecto ardilla limpio: reproduce la voz más rápido (sube velocidad y tono a la vez), "
                        "p. ej. 1.6; por defecto voz.acelerar de instrucciones.json o 1. Usa la caché")
    p.add_argument("--tempo", type=float,
                   help="habla más rápida sin cambiar el tono (atempo), p. ej. 1.1; por defecto voz.tempo de "
                        "instrucciones.json o 1. Usa la caché")
    a = p.parse_args(argv)

    video = ruta_video(a.video)
    ruta = video / "instrucciones.json"
    if not ruta.exists():
        print(f"[vm] Falta {ruta}", file=sys.stderr)
        return 1
    datos = leer_json(ruta)
    from comandos.validar import validar_datos
    errores, avisos = validar_datos(datos, video, solo_voz=True)
    datos = con_formato(datos)
    for m in avisos:
        aviso(m)
    if errores:
        print("[vm] instrucciones.json no es válido (corre `vm validar`):", file=sys.stderr)
        for m in errores:
            print(f"  - {m}", file=sys.stderr)
        return 1
    return construir(video, datos, a)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
