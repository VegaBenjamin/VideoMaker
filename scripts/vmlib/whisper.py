"""Transcripción y marcas de tiempo por palabra con faster-whisper (GPU si hay, CPU si no).

Uso:
    from vmlib.whisper import transcribir
    r = transcribir("audio.wav", idioma="es")
    r["texto"], r["palabras"] -> [{"texto", "inicio", "fin"}], r["segmentos"], r["dispositivo"]
"""
from __future__ import annotations

import os
import sys
from pathlib import Path
from typing import Any

from . import aviso, config, info

_modelos: dict[tuple, Any] = {}


def _registrar_dll_cuda() -> None:
    """En Windows, las DLL de cuBLAS/cuDNN instaladas por pip no están en el PATH."""
    if os.name != "nt":
        return
    base = Path(sys.prefix) / "Lib" / "site-packages" / "nvidia"
    if not base.exists():
        return
    for d in base.glob("*/bin"):
        try:
            os.add_dll_directory(str(d))
        except OSError:
            pass
        os.environ["PATH"] = str(d) + os.pathsep + os.environ.get("PATH", "")


def _cargar(dispositivo: str, modelo: str, computo: str):
    clave = (dispositivo, modelo, computo)
    if clave not in _modelos:
        from faster_whisper import WhisperModel
        info(f"Cargando Whisper '{modelo}' en {dispositivo} ({computo})…")
        _modelos[clave] = WhisperModel(modelo, device=dispositivo, compute_type=computo)
    return _modelos[clave]


def _decodificar(audio: str):
    """Decodifica con FFmpeg a float32 mono 16 kHz.

    Se evita el decodificador interno de faster-whisper (PyAV), incompatible con la versión
    de PyAV instalada (`metadata_errors`).
    """
    import subprocess

    import numpy as np
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", audio, "-vn", "-ac", "1",
         "-ar", "16000", "-f", "f32le", "-"], capture_output=True)
    if res.returncode != 0:
        raise RuntimeError("FFmpeg no pudo decodificar el audio: "
                           + res.stderr.decode("utf-8", "replace")[-500:])
    return np.frombuffer(res.stdout, dtype=np.float32)


def _ejecutar(modelo, audio, idioma: str | None, pista: str | None) -> dict[str, Any]:
    segmentos, meta = modelo.transcribe(
        audio, language=idioma, word_timestamps=True, vad_filter=False,
        initial_prompt=pista, condition_on_previous_text=False, beam_size=5)
    palabras, segs = [], []
    for s in segmentos:
        segs.append({"texto": s.text.strip(), "inicio": round(s.start, 3), "fin": round(s.end, 3)})
        for w in s.words or []:
            palabras.append({"texto": w.word.strip(), "inicio": round(w.start, 3),
                             "fin": round(w.end, 3)})
    return {"texto": " ".join(s["texto"] for s in segs).strip(), "segmentos": segs,
            "palabras": palabras, "idioma": meta.language}


def transcribir(audio: str | Path, idioma: str | None = "es", pista: str | None = None) -> dict[str, Any]:
    """Transcribe `audio`. `pista` (texto esperado) mejora nombres propios y cifras."""
    cfg = config()["alineacion"]
    _registrar_dll_cuda()
    muestras = _decodificar(str(audio))
    if cfg.get("dispositivo", "cuda") == "cuda":
        try:
            m = _cargar("cuda", cfg["modelo"], cfg.get("tipo_computo", "float16"))
            r = _ejecutar(m, muestras, idioma, pista)
            r["dispositivo"] = "cuda"
            return r
        except Exception as exc:  # sin GPU, sin DLL o sin memoria: se cae a CPU
            aviso(f"Whisper en GPU falló ({exc}); usando CPU.")
    resp = cfg.get("respaldo_cpu", {"modelo": "small", "tipo_computo": "int8"})
    m = _cargar("cpu", resp["modelo"], resp["tipo_computo"])
    r = _ejecutar(m, muestras, idioma, pista)
    r["dispositivo"] = "cpu"
    return r
