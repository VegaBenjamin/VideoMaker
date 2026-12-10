"""edge-tts: voces neuronales de Edge, gratis, con marcas por palabra (WordBoundary)."""
from __future__ import annotations

import asyncio
import tempfile
from pathlib import Path

from .. import TMP
from . import ErrorProveedor, Proveedor, a_wav


def voz_de_idioma(idioma: str) -> str:
    """Primera voz de Edge del idioma pedido (ISO 639-1), prefiriendo las multilingües; sirve para cualquier idioma."""
    try:
        import edge_tts
        voces = asyncio.run(edge_tts.list_voices())
    except Exception as exc:  # sin red o sin el paquete
        raise ErrorProveedor(f"No se pudo consultar las voces de edge-tts para el idioma '{idioma}': {exc}. "
                             "Indica voz.voz en instrucciones.json.") from exc
    del_idioma = sorted((v["ShortName"] for v in voces if v.get("Locale", "").lower().startswith(idioma.lower() + "-")),
                        key=lambda n: ("Multilingual" not in n, n))
    if not del_idioma:
        raise ErrorProveedor(f"edge-tts no tiene voces para el idioma '{idioma}'. Indica voz.voz en instrucciones.json.")
    return del_idioma[0]


class EdgeTTS(Proveedor):
    nombre = "edge-tts"

    def verificar(self) -> None:
        try:
            import edge_tts  # noqa: F401
        except ImportError as exc:
            raise ErrorProveedor("edge-tts no está instalado en el entorno virtual.") from exc

    async def _pedir(self, texto: str, voz: str, velocidad: str, tono: str, mp3: Path) -> list[dict]:
        import edge_tts
        # Por defecto edge-tts solo entrega marcas por frase; hay que pedir WordBoundary.
        com = edge_tts.Communicate(texto, voz, rate=velocidad, pitch=tono, boundary="WordBoundary")
        palabras: list[dict] = []
        hay_audio = False
        with open(mp3, "wb") as f:
            async for trozo in com.stream():
                if trozo["type"] == "audio":
                    f.write(trozo["data"])
                    hay_audio = True
                elif trozo["type"] == "WordBoundary":
                    ini = trozo["offset"] / 1e7  # unidades de 100 ns
                    palabras.append({"texto": trozo["text"], "inicio": ini,
                                     "fin": ini + trozo["duration"] / 1e7})
        if not hay_audio:
            raise ErrorProveedor("edge-tts no devolvió audio (¿voz inexistente o sin conexión?).")
        return palabras

    def sintetizar(self, texto: str, opciones: dict, destino: Path) -> list[dict] | None:
        voz = opciones.get("voz") or "es-CL-CatalinaNeural"
        velocidad = opciones.get("velocidad") or "+0%"
        tono = opciones.get("tono") or "+0Hz"
        TMP.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=TMP) as d:
            mp3 = Path(d) / "voz.mp3"
            try:
                palabras = asyncio.run(self._pedir(texto, voz, velocidad, tono, mp3))
            except ErrorProveedor:
                raise
            except Exception as exc:
                raise ErrorProveedor(f"edge-tts falló ({type(exc).__name__}: {exc}). "
                                     "Revisa la conexión a Internet y el nombre de la voz.") from exc
            a_wav(mp3, destino)
        return palabras
