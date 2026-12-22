"""ElevenLabs por API REST (endpoint with-timestamps: tiempos por carácter → palabras).

Proveedor por defecto. Requiere ELEVENLABS_API_KEY y ELEVENLABS_VOICE_ID en .env (probado con clave real el 2026-12-02).
Para escuchar voces antes de usarlas en un video: `.\vm.cmd elevenlabs --help`.
"""
from __future__ import annotations

import base64
import re
import tempfile
from pathlib import Path

from .. import TMP, config, env
from . import ErrorProveedor, Proveedor, a_wav

URL = "https://api.elevenlabs.io/v1/text-to-speech/{voz}/with-timestamps"


def _velocidad(texto: str | None) -> float | None:
    """'+8%' → 1.08 (ElevenLabs acepta 0.7–1.2)."""
    m = re.fullmatch(r"([+-]\d+)%", (texto or "").strip())
    if not m:
        return None
    return min(1.2, max(0.7, 1 + int(m.group(1)) / 100))


def ajustes_voz(opciones: dict) -> dict:
    """voice_settings de ElevenLabs a partir de las opciones de VideoMaker (solo las presentes)."""
    ajustes: dict = {}
    vel = _velocidad(opciones.get("velocidad"))
    if vel:
        ajustes["speed"] = vel
    for nuestra, suya in (("estabilidad", "stability"), ("similitud", "similarity_boost"), ("estilo", "style")):
        if opciones.get(nuestra) is not None:
            ajustes[suya] = min(1.0, max(0.0, float(opciones[nuestra])))
    return ajustes


def caracteres_a_palabras(alineacion: dict) -> list[dict]:
    """Agrupa los tiempos por carácter en palabras separadas por espacios."""
    chars = alineacion["characters"]
    ini = alineacion["character_start_times_seconds"]
    fin = alineacion["character_end_times_seconds"]
    palabras, actual = [], None
    for c, a, b in zip(chars, ini, fin):
        if c.isspace():
            actual = None
            continue
        if actual is None:
            actual = {"texto": "", "inicio": a, "fin": b}
            palabras.append(actual)
        actual["texto"] += c
        actual["fin"] = b
    return palabras


class ElevenLabs(Proveedor):
    nombre = "elevenlabs"

    def verificar(self) -> None:
        faltan = [v for v in ("ELEVENLABS_API_KEY", "ELEVENLABS_VOICE_ID") if not env(v)]
        if faltan:
            raise ErrorProveedor(f"ElevenLabs necesita {' y '.join(faltan)} en .env "
                                 "(ver .env.example). Sin clave usa --proveedor edge-tts.")

    def disponibles(self) -> int | None:
        """Caracteres que quedan en la cuenta; None si no se pudo consultar (no gasta)."""
        import requests
        try:
            r = requests.get("https://api.elevenlabs.io/v1/user/subscription",
                             headers={"xi-api-key": env("ELEVENLABS_API_KEY") or ""}, timeout=8)
            if r.status_code != 200:
                return None
            s = r.json()
            return max(0, int(s["character_limit"]) - int(s["character_count"]))
        except (requests.RequestException, KeyError, TypeError, ValueError):
            return None

    def sintetizar(self, texto: str, opciones: dict, destino: Path) -> list[dict] | None:
        import requests
        self.verificar()
        voz = opciones.get("voz") or env("ELEVENLABS_VOICE_ID")
        modelo = opciones.get("modelo") or config()["voz"]["proveedores"]["elevenlabs"].get("modelo")
        cuerpo: dict = {"text": texto, "language_code": opciones.get("idioma") or "es"}
        if modelo:
            cuerpo["model_id"] = modelo
        ajustes = ajustes_voz(opciones)
        if ajustes:
            cuerpo["voice_settings"] = ajustes
        try:
            r = requests.post(URL.format(voz=voz), params={"output_format": "mp3_44100_128"},
                              headers={"xi-api-key": env("ELEVENLABS_API_KEY")}, json=cuerpo, timeout=120)
        except requests.RequestException as exc:
            raise ErrorProveedor(f"No se pudo contactar a ElevenLabs: {exc}") from exc
        if r.status_code != 200:
            error = ErrorProveedor(f"ElevenLabs respondió {r.status_code}: {r.text[:300]}")
            error.sin_cuota = "quota_exceeded" in r.text.lower()
            raise error
        datos = r.json()
        TMP.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=TMP) as d:
            mp3 = Path(d) / "voz.mp3"
            mp3.write_bytes(base64.b64decode(datos["audio_base64"]))
            a_wav(mp3, destino)
        al = datos.get("alignment") or datos.get("normalized_alignment")
        return caracteres_a_palabras(al) if al else None
