"""Utilidades compartidas por todos los comandos de VideoMaker.

Regla: ningún comando escribe fuera de la carpeta del proyecto, salvo temporales y cachés
en VIDEOMAKER_HOME (por defecto ~/.videomaker), que vive fuera de OneDrive.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

RAIZ = Path(__file__).resolve().parents[2]
CONFIG_DIR = RAIZ / "config"
VIDEOS_DIR = RAIZ / "videos"
ESTILOS_DIR = RAIZ / "estilos"
ASSETS_DIR = RAIZ / "assets"
FUENTES_DIR = ASSETS_DIR / "fonts"
MOTOR_DIR = RAIZ / "motor"
BIBLIOTECA_DIR = RAIZ / "biblioteca_ganchos"


# ----------------------------------------------------------------------------- entorno
def cargar_env() -> None:
    """Carga .env del proyecto (si existe) sin pisar variables ya definidas."""
    ruta = RAIZ / ".env"
    if not ruta.exists():
        return
    for linea in ruta.read_text(encoding="utf-8").splitlines():
        linea = linea.strip()
        if not linea or linea.startswith("#") or "=" not in linea:
            continue
        clave, valor = linea.split("=", 1)
        os.environ.setdefault(clave.strip(), valor.strip().strip('"').strip("'"))


cargar_env()

HOME = Path(os.environ.get("VIDEOMAKER_HOME") or (Path.home() / ".videomaker"))
TMP = HOME / "tmp"
CACHE = HOME / "cache"
for _d in (TMP, CACHE):
    _d.mkdir(parents=True, exist_ok=True)
# Los modelos (Whisper, etc.) se guardan en la caché externa, no en el proyecto.
os.environ.setdefault("HF_HOME", str(CACHE / "hf"))


def env(clave: str) -> str | None:
    valor = os.environ.get(clave, "").strip()
    return valor or None


# ----------------------------------------------------------------------------- json / config
def leer_json(ruta: Path | str) -> Any:
    return json.loads(Path(ruta).read_text(encoding="utf-8"))


def escribir_json(ruta: Path | str, datos: Any) -> None:
    ruta = Path(ruta)
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


_config_cache: dict[str, Any] = {}


def fusionar(base: dict, encima: dict) -> dict:
    """Copia de `base` con los valores de `encima`; los objetos anidados se combinan clave a clave."""
    salida = dict(base)
    for k, v in encima.items():
        salida[k] = fusionar(salida[k], v) if isinstance(v, dict) and isinstance(salida.get(k), dict) else v
    return salida


def config(nombre: str = "videomaker") -> dict[str, Any]:
    """config/<nombre>.json con las preferencias de este equipo (config/local.json, no versionado) encima."""
    if nombre not in _config_cache:
        datos = leer_json(CONFIG_DIR / f"{nombre}.json")
        local = CONFIG_DIR / "local.json"
        if nombre == "videomaker" and local.is_file() and not env("VM_SIN_CONFIG_LOCAL"):
            datos = fusionar(datos, leer_json(local))
        _config_cache[nombre] = datos
    return _config_cache[nombre]


def con_formato(ins: dict[str, Any]) -> dict[str, Any]:
    """Plan con los ajustes de su formato (config → formatos.<tipo_video>) como valores por defecto."""
    ajustes = config().get("formatos", {}).get(ins.get("tipo_video") or "", {})
    return fusionar({k: v for k, v in ajustes.items() if isinstance(v, dict)}, ins) if ajustes else ins


# ----------------------------------------------------------------------------- rutas de video
def slug(texto: str, largo: int = 48) -> str:
    plano = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode("ascii")
    plano = re.sub(r"[^a-zA-Z0-9]+", "-", plano).strip("-").lower()
    return plano[:largo].strip("-") or "video"


def ruta_video(arg: str) -> Path:
    """Acepta una ruta (absoluta o relativa) o el nombre de la subcarpeta dentro de videos/."""
    candidatos = [Path(arg), RAIZ / arg, VIDEOS_DIR / arg]
    for c in candidatos:
        if c.is_dir():
            return c.resolve()
    coincidencias = [p for p in VIDEOS_DIR.glob(f"*{arg}*") if p.is_dir()] if VIDEOS_DIR.exists() else []
    if len(coincidencias) == 1:
        return coincidencias[0].resolve()
    raise SystemExit(f"[vm] No encuentro la carpeta del video: {arg}")


def instrucciones(video: Path) -> dict[str, Any]:
    return con_formato(leer_json(video / "instrucciones.json"))


def tiempos(video: Path) -> dict[str, Any]:
    return leer_json(video / "tiempos.json")


def video_final(video: Path) -> Path:
    """Si el reproductor bloqueó el nombre habitual, usar la entrega recién verificada."""
    registro = video / "registro/salida.json"
    nombre = leer_json(registro).get("archivo", "") if registro.exists() else ""
    if re.fullmatch(r"video_final_v[0-9]+\.mp4", nombre):
        return video / nombre
    return video / "video_final.mp4"


def tmp_video(video: Path, nombre: str = "") -> Path:
    """Carpeta temporal externa (fuera de OneDrive) asociada a un video."""
    d = TMP / video.name / nombre if nombre else TMP / video.name
    d.mkdir(parents=True, exist_ok=True)
    return d


def ahora_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


# ----------------------------------------------------------------------------- procesos
def ejecutar(cmd: list[str], *, cwd: Path | None = None, entrada: bytes | None = None,
             comprobar: bool = True, silencio: bool = True) -> subprocess.CompletedProcess:
    """Ejecuta un proceso; con error muestra el final de stderr y aborta."""
    res = subprocess.run([str(c) for c in cmd], cwd=str(cwd) if cwd else None, input=entrada,
                         capture_output=silencio)
    if comprobar and res.returncode != 0:
        cola = (res.stderr or b"").decode("utf-8", "replace")[-3000:]
        raise SystemExit(f"[vm] Falló: {' '.join(str(c) for c in cmd[:6])} ...\n{cola}")
    return res


def ffmpeg(args: list[str], **kw) -> subprocess.CompletedProcess:
    return ejecutar(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args], **kw)


def ffprobe_json(ruta: Path | str) -> dict[str, Any]:
    res = ejecutar(["ffprobe", "-v", "error", "-print_format", "json", "-show_format",
                    "-show_streams", str(ruta)])
    return json.loads(res.stdout.decode("utf-8", "replace"))


def duracion(ruta: Path | str) -> float:
    return float(ffprobe_json(ruta)["format"]["duration"])


_nvenc: bool | None = None


def hay_nvenc() -> bool:
    """True si FFmpeg puede codificar con la GPU NVIDIA (se prueba una vez)."""
    global _nvenc
    if _nvenc is None:
        if not config()["video"].get("usar_gpu", True) or not shutil.which("nvidia-smi"):
            _nvenc = False
        else:
            prueba = subprocess.run(
                ["ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i",
                 "color=black:s=256x256:d=0.2", "-c:v", config()["video"]["codec_gpu"],
                 "-f", "null", "-"], capture_output=True)
            _nvenc = prueba.returncode == 0
    return _nvenc


def args_codec_video(calidad: int = 18) -> list[str]:
    """Argumentos de codificación H.264: GPU (NVENC) si está disponible, si no CPU."""
    if hay_nvenc():
        return ["-c:v", config()["video"]["codec_gpu"], "-preset", "p6", "-rc", "vbr",
                "-cq", str(calidad), "-b:v", "0", "-pix_fmt", "yuv420p"]
    return ["-c:v", config()["video"]["codec_cpu"], "-preset", "medium", "-crf", str(calidad),
            "-pix_fmt", "yuv420p"]


def info(msg: str) -> None:
    print(f"[vm] {msg}", flush=True)


def aviso(msg: str) -> None:
    print(f"[vm][aviso] {msg}", file=sys.stderr, flush=True)
