"""entorno: diagnóstico del equipo (herramientas, GPU, fuentes, claves, conexión)."""
from __future__ import annotations

import argparse
import importlib.metadata as md
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

from vmlib import FUENTES_DIR, HOME, MOTOR_DIR, RAIZ, config, hay_nvenc

AYUDA = "Verifica herramientas, GPU, fuentes y claves configuradas; lista lo que falta"

PAQUETES = ["edge-tts", "faster-whisper", "playwright", "numpy", "pillow", "soundfile",
            "jsonschema", "requests", "python-dotenv"]

_resultados: list[tuple[bool, str, bool]] = []  # (ok, texto, obligatorio)


def marca(ok: bool, texto: str, obligatorio: bool = True) -> bool:
    _resultados.append((ok, texto, obligatorio))
    print(f"  {'✔' if ok else '✖'} {texto}")
    return ok


def _salida(cmd: list[str], tiempo: int = 20) -> str:
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=tiempo, encoding="utf-8", errors="replace")
        return (r.stdout or r.stderr or "").strip()
    except Exception:
        return ""


def _buscar_navegador(nombres: list[str], rutas: list[str]) -> str | None:
    for n in nombres:
        if shutil.which(n):
            return shutil.which(n)
    for r in rutas:
        if Path(r).exists():
            return r
    return None


def comprobar_python_y_herramientas() -> None:
    print("Herramientas")
    v = sys.version.split()[0]
    marca(sys.version_info >= (3, 10), f"Python {v} ({'venv de VideoMaker' if HOME.as_posix() in Path(sys.prefix).as_posix() else sys.prefix})")
    if shutil.which("ffmpeg"):
        linea = _salida(["ffmpeg", "-version"]).splitlines()[0]
        marca(True, linea[:70])
        cods = _salida(["ffmpeg", "-hide_banner", "-encoders"])
        marca("libass" in _salida(["ffmpeg", "-hide_banner", "-filters"]) or "subtitles" in _salida(["ffmpeg", "-hide_banner", "-filters"]),
              "FFmpeg con filtro de subtítulos (libass)")
        marca("h264_nvenc" in cods, "FFmpeg con encoder h264_nvenc")
    else:
        marca(False, "FFmpeg no está en el PATH")
    marca(shutil.which("ffprobe") is not None, "ffprobe en el PATH")
    node = shutil.which("node")
    marca(bool(node), f"Node {_salida(['node', '--version'])}" if node else "Node.js no está en el PATH", obligatorio=False)
    pf = [os.environ.get("ProgramFiles", r"C:\Program Files"), os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)"),
          os.environ.get("LOCALAPPDATA", "")]
    chrome = _buscar_navegador(["chrome"], [f"{b}\\Google\\Chrome\\Application\\chrome.exe" for b in pf if b])
    edge = _buscar_navegador(["msedge"], [f"{b}\\Microsoft\\Edge\\Application\\msedge.exe" for b in pf if b])
    marca(bool(chrome or edge), "Navegador para el render: " + (f"Chrome ({chrome})" if chrome else f"Edge ({edge})" if edge else "ni Chrome ni Edge encontrados"))


def comprobar_gpu() -> None:
    print("GPU")
    if shutil.which("nvidia-smi"):
        g = _salida(["nvidia-smi", "--query-gpu=name,driver_version,memory.total", "--format=csv,noheader"])
        marca(bool(g), f"nvidia-smi: {g}" if g else "nvidia-smi no devolvió GPU")
    else:
        marca(False, "nvidia-smi no está en el PATH (sin GPU NVIDIA el render y Whisper usarán CPU)", obligatorio=False)
    if hay_nvenc():
        marca(True, "NVENC funciona (codificación H.264 por GPU)", obligatorio=False)
    else:
        motivo = _salida(["ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i",
                          "color=black:s=256x256:d=0.2", "-c:v", "h264_nvenc", "-f", "null", "-"])
        causa = next((l.split("] ", 1)[-1] for l in motivo.splitlines() if "driver" in l.lower()), "")
        marca(False, "NVENC no funciona; se codificará por CPU (libx264)" + (f": {causa}" if causa else ""),
              obligatorio=False)
    try:
        from vmlib.whisper import _registrar_dll_cuda
        _registrar_dll_cuda()
        import ctranslate2
        n = ctranslate2.get_cuda_device_count()
        marca(n > 0, f"CUDA para Whisper (CTranslate2 ve {n} GPU)", obligatorio=False)
    except Exception as exc:
        marca(False, f"CUDA para Whisper no disponible ({type(exc).__name__}); se usará CPU", obligatorio=False)


def comprobar_paquetes() -> None:
    print("Paquetes del entorno virtual")
    for p in PAQUETES:
        try:
            marca(True, f"{p} {md.version(p)}")
        except md.PackageNotFoundError:
            marca(False, f"{p} no está instalado")


def comprobar_recursos() -> None:
    print("Recursos del proyecto")
    css = FUENTES_DIR / "fuentes.css"
    if css.exists():
        archivos = sorted(set(re.findall(r"url\(['\"]?([^)'\"]+\.(?:ttf|otf|woff2?))", css.read_text(encoding="utf-8"))))
        faltan = [a for a in archivos if not (FUENTES_DIR / a.split("/")[-1]).exists() and not (css.parent / a).exists()]
        marca(not faltan and bool(archivos), f"Fuentes en assets/fonts: {len(archivos) - len(faltan)}/{len(archivos)} de fuentes.css"
              + (f" (faltan: {', '.join(faltan)})" if faltan else ""))
    else:
        n = len(list(FUENTES_DIR.glob("*.ttf")))
        marca(False, f"assets/fonts/fuentes.css no existe ({n} archivos .ttf)")
    gsap = MOTOR_DIR / "vendor" / "gsap.min.js"
    marca(gsap.exists(), "motor/vendor/gsap.min.js" + ("" if gsap.exists() else " (falta)"))
    marca((RAIZ / "config" / "instrucciones.schema.json").exists(), "config/instrucciones.schema.json")


def comprobar_env() -> None:
    print("Variables de .env (solo si están definidas, sin mostrar valores)")
    ejemplo = RAIZ / ".env.example"
    claves = []
    if ejemplo.exists():
        claves = [l.split("=", 1)[0].strip() for l in ejemplo.read_text(encoding="utf-8").splitlines()
                  if "=" in l and not l.lstrip().startswith("#")]
    if not (RAIZ / ".env").exists():
        marca(False, ".env no existe (cópialo desde .env.example solo si usas servicios de pago)", obligatorio=False)
    for c in claves:
        marca(bool(os.environ.get(c, "").strip()), f"{c}", obligatorio=False)


def comprobar_conexion() -> None:
    print("Conexión")
    try:
        import asyncio
        import edge_tts

        async def voces():
            return await asyncio.wait_for(edge_tts.list_voices(), timeout=15)
        lista = asyncio.run(voces())
        es = [v for v in lista if v["Locale"].startswith("es-")]
        marca(True, f"edge-tts: conexión correcta ({len(es)} voces en español)")
    except Exception as exc:
        marca(False, f"edge-tts sin conexión ({type(exc).__name__}: {exc})")
    # ElevenLabs (proveedor por defecto): clave válida y cuota, sin gastar caracteres
    from vmlib import env
    if not env("ELEVENLABS_API_KEY"):
        marca(False, "ElevenLabs sin clave: la voz caerá al respaldo edge-tts (ver .env.example)", False)
        return
    try:
        import requests
        r = requests.get("https://api.elevenlabs.io/v1/user/subscription",
                         headers={"xi-api-key": env("ELEVENLABS_API_KEY")}, timeout=15)
        if r.status_code != 200:
            raise RuntimeError(f"HTTP {r.status_code}")
        d = r.json()
        libres = d.get("character_limit", 0) - d.get("character_count", 0)
        marca(libres > 1000, f"ElevenLabs: clave válida, plan {d.get('tier')}, {libres:,} caracteres disponibles"
              + ("" if libres > 1000 else " (poca cuota: la voz puede caer al respaldo edge-tts)"), False)
    except Exception as exc:
        marca(False, f"ElevenLabs sin conexión o clave inválida ({type(exc).__name__}: {exc})", False)


def main(argv: list[str]) -> int:
    p = argparse.ArgumentParser(prog="vm entorno", description=AYUDA)
    p.add_argument("--sin-red", action="store_true", help="omite las pruebas de conexión (ElevenLabs y edge-tts)")
    a = p.parse_args(argv)
    print(f"VideoMaker — diagnóstico del entorno ({RAIZ})\n")
    comprobar_python_y_herramientas()
    comprobar_gpu()
    comprobar_paquetes()
    comprobar_recursos()
    comprobar_env()
    if not a.sin_red:
        comprobar_conexion()
    faltan_ob = [t for ok, t, ob in _resultados if not ok and ob]
    faltan_op = [t for ok, t, ob in _resultados if not ok and not ob]
    print()
    if faltan_ob:
        print("Falta (necesario):")
        for t in faltan_ob:
            print(f"  ✖ {t}")
    if faltan_op:
        print("No disponible (opcional o según tu uso):")
        for t in faltan_op:
            print(f"  ✖ {t}")
    if not faltan_ob:
        print("✔ Todo lo necesario está listo.")
    return 1 if faltan_ob else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
