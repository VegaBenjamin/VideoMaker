"""Efectos de sonido con Stable Audio 3 (local): un proceso aparte con su propio entorno virtual.

El modelo (`small-sfx` por defecto) se carga una vez por llamada al comando y genera un efecto por
pedido. La salida se lleva al formato del set de VideoMaker: WAV 48 kHz, mono, 16 bit, pico −3 dBFS,
con el silencio final recortado.
"""
from __future__ import annotations

import atexit
import json
import os
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

from . import ASSETS_DIR, HOME, TMP, config, ffmpeg

WORKER = Path(__file__).with_name("sfx_ia_worker.py")
PICO_DB = -3.0


class ErrorSfxIA(RuntimeError):
    """Stable Audio no se puede usar o falló (mensaje listo para mostrar)."""


def cfg() -> dict:
    return config().get("sfx_ia", {})


def python_entorno() -> Path:
    p = Path(os.path.expandvars(cfg().get("python") or "audio/stableaudio/venv/Scripts/python.exe"))
    return p if p.is_absolute() else HOME / p


def ruta_efecto(nombre: str, video: Path | None = None) -> Path | None:
    """Dónde está un efecto: primero el del video, luego la biblioteca local de IA, luego el set procedural."""
    candidatos = []
    if video is not None:
        candidatos.append(video / "audio" / "sfx" / f"{nombre}.wav")
    candidatos += [ASSETS_DIR / "sfx" / "ia" / f"{nombre}.wav", ASSETS_DIR / "sfx" / f"{nombre}.wav"]
    return next((c for c in candidatos if c.exists()), None)


class Generador:
    def __init__(self) -> None:
        self._proc: subprocess.Popen | None = None

    def verificar(self) -> None:
        if not python_entorno().exists():
            raise ErrorSfxIA(f"Stable Audio 3 no está instalado (falta {python_entorno()}). "
                             "Instalación: docs/contratos.md §6, «Efectos con Stable Audio 3».")

    def _leer(self) -> dict:
        linea = self._proc.stdout.readline() if self._proc else ""
        if not linea:
            raise ErrorSfxIA("El proceso de Stable Audio terminó sin responder "
                             "(¿licencia aceptada y sesión de Hugging Face iniciada?).")
        return json.loads(linea)

    def _arrancar(self) -> None:
        if self._proc and self._proc.poll() is None:
            return
        self.verificar()
        entorno = {**os.environ, "HF_HOME": str(HOME / "hf"), "PYTHONIOENCODING": "utf-8",
                   "HF_HUB_DISABLE_SYMLINKS_WARNING": "1"}
        TMP.mkdir(parents=True, exist_ok=True)
        log = open(TMP / "sfx_ia.log", "w", encoding="utf-8")
        self._proc = subprocess.Popen(
            [str(python_entorno()), str(WORKER), cfg().get("modelo", "small-sfx")], stdin=subprocess.PIPE,
            stdout=subprocess.PIPE, stderr=log, text=True, encoding="utf-8", env=entorno)
        atexit.register(self.cerrar)
        r = self._leer()
        if not r.get("ok"):
            raise ErrorSfxIA(f"Stable Audio no pudo cargar el modelo: {r.get('error')} "
                             f"(detalle en {TMP / 'sfx_ia.log'})")

    def cerrar(self) -> None:
        if self._proc and self._proc.poll() is None:
            try:
                self._proc.stdin.close()
                self._proc.wait(timeout=20)
            except Exception:  # noqa: BLE001
                self._proc.kill()
        self._proc = None

    def generar(self, prompt: str, duracion: float, destino: Path, semilla: int = -1) -> dict:
        self._arrancar()
        c = cfg()
        TMP.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=TMP) as d:
            crudo = Path(d) / "crudo.wav"
            pedido = {"prompt": prompt, "duracion": duracion, "salida": str(crudo), "semilla": semilla,
                      "negativo": c.get("negativo"), "pasos": c.get("pasos", 8)}
            self._proc.stdin.write(json.dumps(pedido, ensure_ascii=False) + "\n")
            self._proc.stdin.flush()
            r = self._leer()
            if not r.get("ok"):
                raise ErrorSfxIA(f"Stable Audio falló: {r.get('error')}")
            mono = Path(d) / "mono.wav"
            ffmpeg(["-i", str(crudo), "-ar", "48000", "-ac", "1", "-c:a", "pcm_f32le", str(mono)])
            datos, sr = sf.read(str(mono), dtype="float32")
        return _normalizar(datos, sr, destino, duracion)


def _normalizar(datos: np.ndarray, sr: int, destino: Path, duracion: float) -> dict:
    datos = datos[: int(duracion * sr)]
    # Recorta el silencio final (deja 60 ms) y aplica un desvanecimiento corto para no cortar en seco.
    umbral = 10 ** (-60 / 20)
    activos = np.nonzero(np.abs(datos) > umbral)[0]
    if len(activos):
        datos = datos[: min(len(datos), activos[-1] + int(0.06 * sr))]
    n = min(len(datos), int(0.02 * sr))
    if n:
        datos[-n:] *= np.linspace(1, 0, n, dtype=np.float32)
    pico = float(np.max(np.abs(datos))) if len(datos) else 0.0
    if pico > 0:
        datos = datos * (10 ** (PICO_DB / 20) / pico)
    destino.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(destino), datos, sr, subtype="PCM_16")
    rms = float(np.sqrt(np.mean(datos ** 2))) if len(datos) else 0.0
    return {"dur": len(datos) / sr, "rms_db": 20 * np.log10(rms) if rms > 0 else -120.0}
