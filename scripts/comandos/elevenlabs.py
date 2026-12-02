"""elevenlabs: escuchar y elegir voces de ElevenLabs antes de usarlas en un video.

Subcomandos:
  cuota                         plan, caracteres usados y disponibles (no gasta)
  modelos                       modelos de la cuenta y si sirven para español (no gasta)
  voces [--buscar X]            voces de tu cuenta (Mis voces), con su voice_id (no gasta)
  biblioteca [--buscar X] [--idioma es] [--genero male|female] [--acento X]
                                busca en la Voice Library pública (no gasta; para usar una hay que
                                agregarla a «Mis voces» en la web)
  muestra <voice_id> [--texto T] [--modelo M] [--velocidad +8%] [--estabilidad 0.4]
          [--similitud 0.8] [--estilo 0.2] [--nombre N]
                                genera un MP3 de prueba en muestras_voz/ (gasta caracteres de la
                                cuota: lo dice antes y después)

Requiere ELEVENLABS_API_KEY en .env. La voz elegida se fija con ELEVENLABS_VOICE_ID en .env (por
defecto) o con "voz": {"proveedor": "elevenlabs", "voz": "<voice_id>"} en instrucciones.json.
"""
from __future__ import annotations

import argparse
import re
import sys

from vmlib import RAIZ, config, env, info

AYUDA = "ElevenLabs: cuota, modelos, voces de la cuenta, búsqueda en la biblioteca y muestras de prueba"
API = "https://api.elevenlabs.io"
SALIDA = RAIZ / "muestras_voz"
TEXTO_MUESTRA = ("Nadie en el pueblo sabía por qué la luz del faro se encendía a las tres y diecisiete. "
                 "Hasta que una noche, alguien decidió subir a mirar.")


def _clave() -> str | None:
    clave = env("ELEVENLABS_API_KEY")
    if not clave:
        print("Falta ELEVENLABS_API_KEY en .env (copia .env.example a .env y complétala). "
              "Ver PENDIENTES.md → Voz.", file=sys.stderr)
    return clave


def _get(ruta: str, **params):
    import requests
    r = requests.get(API + ruta, headers={"xi-api-key": _clave() or ""}, params=params or None, timeout=60)
    if r.status_code != 200:
        raise SystemExit(f"ElevenLabs respondió {r.status_code}: {r.text[:300]}")
    return r.json()


def cmd_cuota(_args) -> int:
    if not _clave():
        return 1
    s = _get("/v1/user/subscription")
    usados, limite = s.get("character_count", 0), s.get("character_limit", 0)
    print(f"Plan: {s.get('tier')} · caracteres usados {usados:,} de {limite:,} · disponibles {limite - usados:,}")
    if s.get("next_character_count_reset_unix"):
        import datetime as dt
        print("Se renueva:", dt.datetime.fromtimestamp(s["next_character_count_reset_unix"]).strftime("%Y-%m-%d"))
    print(f"Clonación instantánea: {'sí' if s.get('can_use_instant_voice_cloning') else 'no'} · "
          f"profesional: {'sí' if s.get('can_use_professional_voice_cloning') else 'no'}")
    return 0


def cmd_modelos(_args) -> int:
    if not _clave():
        return 1
    actual = config()["voz"]["proveedores"]["elevenlabs"].get("modelo")
    for m in _get("/v1/models"):
        if not m.get("can_do_text_to_speech"):
            continue
        idiomas = {l.get("language_id") for l in m.get("languages", [])}
        es = "es" if "es" in idiomas else "  "
        marca = " ← config" if m.get("model_id") == actual else ""
        print(f"{m['model_id']:<28} {es}  {m.get('name', '')}{marca}")
    print("\n«es» = admite español. El modelo por defecto está en config/videomaker.json → voz.proveedores.elevenlabs.modelo.")
    return 0


def _fila(v: dict) -> str:
    et = v.get("labels") or {}
    rasgos = ", ".join(x for x in (et.get("gender"), et.get("age"), et.get("accent"), et.get("use_case") or et.get("use case"),
                                   et.get("description") or v.get("descriptive")) if x)
    return f"{v.get('voice_id')}  {v.get('name', '')[:28]:<28} {rasgos[:70]}"


def cmd_voces(args) -> int:
    if not _clave():
        return 1
    voces = _get("/v1/voices").get("voices", [])
    if args.buscar:
        q = args.buscar.lower()
        voces = [v for v in voces if q in (v.get("name", "") + " " + " ".join(str(x) for x in (v.get("labels") or {}).values())).lower()]
    for v in voces:
        print(_fila(v))
    print(f"\n{len(voces)} voces. Escucha una con: .\\vm.cmd elevenlabs muestra <voice_id>")
    return 0


def cmd_biblioteca(args) -> int:
    if not _clave():
        return 1
    params = {"page_size": args.n, "search": args.buscar, "language": args.idioma,
              "gender": args.genero, "accent": args.acento}
    datos = _get("/v1/shared-voices", **{k: v for k, v in params.items() if v})
    voces = datos.get("voices", [])
    for v in voces:
        rasgos = ", ".join(str(x) for x in (v.get("gender"), v.get("age"), v.get("accent"), v.get("language"),
                                             v.get("use_case"), v.get("descriptive")) if x)
        print(f"{v.get('voice_id')}  {v.get('name', '')[:28]:<28} {rasgos[:70]}")
        if v.get("preview_url"):
            print(f"{'':22}vista previa: {v['preview_url']}")
    print(f"\n{len(voces)} voces. Las vistas previas se escuchan en el navegador sin gastar. Para usar una en "
          "un video, agrégala a «Mis voces» en elevenlabs.io (Voice Library → Add) y aparecerá en `voces`.")
    return 0


def cmd_muestra(args) -> int:
    clave = _clave()
    if not clave:
        return 1
    import requests
    from vmlib.tts.elevenlabs import ajustes_voz
    texto = args.texto or TEXTO_MUESTRA
    modelo = args.modelo or config()["voz"]["proveedores"]["elevenlabs"].get("modelo")
    cuerpo: dict = {"text": texto}
    if modelo:
        cuerpo["model_id"] = modelo
    pc = config()["voz"]["proveedores"]["elevenlabs"]  # sin argumento, los ajustes por defecto del proyecto
    ajustes = ajustes_voz({k: (getattr(args, k) if getattr(args, k) is not None else pc.get(k))
                           for k in ("velocidad", "estabilidad", "similitud", "estilo")})
    if ajustes:
        cuerpo["voice_settings"] = ajustes
    info(f"Muestra de {len(texto)} caracteres con la voz {args.voice_id} (modelo {modelo or 'por defecto'}); "
         "se descuentan de tu cuota.")
    r = requests.post(f"{API}/v1/text-to-speech/{args.voice_id}", params={"output_format": "mp3_44100_128"},
                      headers={"xi-api-key": clave}, json=cuerpo, timeout=120)
    if r.status_code != 200:
        print(f"ElevenLabs respondió {r.status_code}: {r.text[:300]}", file=sys.stderr)
        return 1
    SALIDA.mkdir(exist_ok=True)
    nombre = re.sub(r"[^\w.-]+", "_", args.nombre or f"{args.voice_id}_{modelo or 'def'}")
    ajuste = "_".join(f"{k[:3]}{v}" for k, v in ajustes.items())
    destino = SALIDA / f"{nombre}{'_' + ajuste if ajuste else ''}.mp3"
    destino.write_bytes(r.content)
    gastados = r.headers.get("character-cost") or r.headers.get("x-character-count")
    info(f"Listo: {destino.relative_to(RAIZ)}" + (f" · caracteres cobrados: {gastados}" if gastados else ""))
    if args.acelerar and args.acelerar != 1:  # efecto ardilla limpio (no gasta caracteres)
        import shutil
        import subprocess
        sr = 44100
        rapido = destino.with_name(f"{destino.stem}_acelerar{args.acelerar:g}.mp3")
        subprocess.run([shutil.which("ffmpeg") or "ffmpeg", "-v", "error", "-y", "-i", str(destino), "-af",
                        f"asetrate={round(sr * args.acelerar)},aresample={sr}", str(rapido)], check=True)
        info(f"Acelerada ×{args.acelerar:g} (efecto ardilla): {rapido.relative_to(RAIZ)}")
    if args.tono_semitonos:  # versión con el tono cambiado, misma duración (no gasta caracteres)
        import shutil
        import subprocess
        alto = destino.with_name(f"{destino.stem}_tono{args.tono_semitonos:+g}.mp3")
        factor = 2 ** (args.tono_semitonos / 12)
        subprocess.run([shutil.which("ffmpeg") or "ffmpeg", "-v", "error", "-y", "-i", str(destino),
                        "-af", f"rubberband=pitch={factor:.6f}", str(alto)], check=True)
        info(f"Con tono {args.tono_semitonos:+g} semitonos: {alto.relative_to(RAIZ)}")
    return 0


def main(argv: list[str]) -> int:
    p = argparse.ArgumentParser(prog="vm elevenlabs", description=AYUDA,
                                formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__)
    sub = p.add_subparsers(dest="sub", required=True)
    sub.add_parser("cuota", help="plan y caracteres disponibles").set_defaults(fn=cmd_cuota)
    sub.add_parser("modelos", help="modelos de texto a voz y si admiten español").set_defaults(fn=cmd_modelos)
    v = sub.add_parser("voces", help="voces de tu cuenta con su voice_id")
    v.add_argument("--buscar", help="filtra por nombre o etiqueta")
    v.set_defaults(fn=cmd_voces)
    b = sub.add_parser("biblioteca", help="busca en la Voice Library pública")
    b.add_argument("--buscar", help="texto libre (p. ej. 'narrator', 'documentary', 'storyteller')")
    b.add_argument("--idioma", default="es", help="código de idioma (por defecto es; vacío = todos)")
    b.add_argument("--genero", choices=["male", "female", "neutral"])
    b.add_argument("--acento", help="p. ej. latin american, mexican, chilean, peninsular, american")
    b.add_argument("-n", type=int, default=15, help="cuántas mostrar (por defecto 15)")
    b.set_defaults(fn=cmd_biblioteca)
    m = sub.add_parser("muestra", help="genera un MP3 de prueba en muestras_voz/ (gasta cuota)")
    m.add_argument("voice_id")
    m.add_argument("--texto", help="texto a leer (por defecto, dos frases de narración de misterio)")
    m.add_argument("--modelo", help="model_id (por defecto el de config/videomaker.json)")
    m.add_argument("--velocidad", help="porcentaje con signo, p. ej. +8%% o -5%%")
    m.add_argument("--estabilidad", type=float, help="0–1 (bajo = más expresiva)")
    m.add_argument("--similitud", type=float, help="0–1")
    m.add_argument("--estilo", type=float, help="0–1")
    m.add_argument("--nombre", help="nombre del archivo (sin extensión)")
    m.add_argument("--acelerar", type=float,
                   help="además, una copia reproducida más rápido (efecto ardilla limpio), p. ej. 1.6")
    m.add_argument("--tono-semitonos", type=float, dest="tono_semitonos",
                   help="además, una copia con el tono subido (+) o bajado (-) sin cambiar la duración")
    m.set_defaults(fn=cmd_muestra)
    args = p.parse_args(argv)
    return args.fn(args)
