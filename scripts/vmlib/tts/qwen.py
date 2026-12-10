"""Qwen3-TTS (local, gratis, Apache-2.0): voz con tono controlado por una instrucción escrita.

Corre en su propio entorno virtual (PyTorch con CUDA) para no mezclar dependencias con el de
VideoMaker: este módulo lanza `qwen_worker.py` con ese Python, carga el modelo una sola vez y le
pide una escena por línea. No entrega marcas por palabra: `voz` alinea con Whisper.
"""
from __future__ import annotations

import atexit
import json
import os
import subprocess
import tempfile
from pathlib import Path

from .. import HOME, TMP, config
from . import ErrorProveedor, Proveedor, a_wav

IDIOMAS = {"es": "Spanish", "en": "English", "pt": "Portuguese", "fr": "French", "de": "German", "it": "Italian",
           "ja": "Japanese", "ko": "Korean", "zh": "Chinese", "ru": "Russian"}
WORKER = Path(__file__).with_name("qwen_worker.py")


class Qwen3TTS(Proveedor):
    nombre = "qwen3-tts"

    def __init__(self) -> None:
        self.cfg = config()["voz"]["proveedores"].get(self.nombre, {})
        self._proc: subprocess.Popen | None = None

    def _python(self) -> Path:
        ruta = self.cfg.get("python") or "audio/qwen/venv/Scripts/python.exe"
        p = Path(os.path.expandvars(ruta))
        return p if p.is_absolute() else HOME / p

    def verificar(self) -> None:
        py = self._python()
        if not py.exists():
            raise ErrorProveedor(
                f"Qwen3-TTS no está instalado (falta {py}). Instalación: ver docs/contratos.md §6, "
                "«Proveedores de voz».")

    def _arrancar(self) -> subprocess.Popen:
        if self._proc and self._proc.poll() is None:
            return self._proc
        entorno = {**os.environ, "HF_HOME": str(HOME / "hf"), "PYTHONIOENCODING": "utf-8",
                   "HF_HUB_DISABLE_SYMLINKS_WARNING": "1"}
        modelo = self.cfg.get("modelo") or "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice"
        self._proc = subprocess.Popen(
            [str(self._python()), str(WORKER), modelo], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL, text=True, encoding="utf-8", env=entorno)
        atexit.register(self.cerrar)
        listo = self._leer()
        if not listo.get("ok"):
            raise ErrorProveedor(f"Qwen3-TTS no pudo cargar el modelo: {listo.get('error')}")
        return self._proc

    def _leer(self) -> dict:
        linea = self._proc.stdout.readline() if self._proc else ""
        if not linea:
            raise ErrorProveedor("El proceso de Qwen3-TTS terminó sin responder.")
        return json.loads(linea)

    def cerrar(self) -> None:
        if self._proc and self._proc.poll() is None:
            try:
                self._proc.stdin.close()
                self._proc.wait(timeout=20)
            except Exception:  # noqa: BLE001
                self._proc.kill()
        self._proc = None

    def sintetizar(self, texto: str, opciones: dict, destino: Path) -> list[dict] | None:
        proc = self._arrancar()
        hablante = opciones.get("voz") or self.cfg.get("voz") or "Serena"
        voces = self.cfg.get("voces") or {}
        hablante = voces.get(hablante, hablante)  # admite "femenina" / "masculina"
        TMP.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=TMP) as d:
            crudo = Path(d) / "qwen.wav"
            pedido = {"texto": texto, "hablante": hablante, "salida": str(crudo),
                      "instruccion": opciones.get("instruccion") or self.cfg.get("instruccion"),
                      "idioma": IDIOMAS.get(opciones.get("idioma")) or self.cfg.get("idioma") or "Spanish"}
            proc.stdin.write(json.dumps(pedido, ensure_ascii=False) + "\n")
            proc.stdin.flush()
            r = self._leer()
            if not r.get("ok"):
                raise ErrorProveedor(f"Qwen3-TTS falló: {r.get('error')}")
            a_wav(crudo, destino)
        return None
