"""Proveedores de voz (TTS) con una interfaz común.

    prov = obtener("edge-tts")
    prov.verificar()                                   # ErrorProveedor si no se puede usar
    palabras = prov.sintetizar(texto, opciones, wav)   # escribe `wav` (48 kHz mono)

`opciones`: {"voz", "velocidad", "tono", "modelo", "instruccion"} (cada proveedor usa las que admite). El resultado es una lista de
{"texto", "inicio", "fin"} (segundos sobre el audio entregado, sin recortar) o None si el
proveedor no entrega marcas por palabra; entonces `voz` alinea con Whisper.
"""
from __future__ import annotations

from pathlib import Path

from .. import config, ffmpeg

PROVEEDORES = ("qwen3-tts", "edge-tts", "elevenlabs", "kokoro", "chatterbox")


class ErrorProveedor(RuntimeError):
    """El proveedor no se puede usar o falló (mensaje listo para mostrar al usuario)."""


class Proveedor:
    nombre = ""

    def verificar(self) -> None:
        """Lanza ErrorProveedor si faltan claves o instalación."""

    def sintetizar(self, texto: str, opciones: dict, destino: Path) -> list[dict] | None:
        raise NotImplementedError

    def costo_usd_por_minuto(self) -> float:
        return float(config()["voz"]["proveedores"].get(self.nombre, {}).get("costo_usd_por_minuto", 0))


def a_wav(origen: Path, destino: Path) -> None:
    """Convierte cualquier audio a WAV PCM 16 bits, 48 kHz, mono."""
    destino.parent.mkdir(parents=True, exist_ok=True)
    ffmpeg(["-i", str(origen), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(destino)])


def obtener(nombre: str) -> Proveedor:
    if nombre == "qwen3-tts":
        from .qwen import Qwen3TTS
        return Qwen3TTS()
    if nombre == "edge-tts":
        from .edge import EdgeTTS
        return EdgeTTS()
    if nombre == "elevenlabs":
        from .elevenlabs import ElevenLabs
        return ElevenLabs()
    if nombre == "kokoro":
        from .pendientes import Kokoro
        return Kokoro()
    if nombre == "chatterbox":
        from .pendientes import Chatterbox
        return Chatterbox()
    raise ErrorProveedor(f"Proveedor de voz desconocido: '{nombre}'. Opciones: {', '.join(PROVEEDORES)}")
