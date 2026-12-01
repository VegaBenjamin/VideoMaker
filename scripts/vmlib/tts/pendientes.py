"""Proveedores declarados pero aún sin instalar."""
from __future__ import annotations

from pathlib import Path

from . import ErrorProveedor, Proveedor


class _NoInstalado(Proveedor):
    def verificar(self) -> None:
        raise ErrorProveedor(f"El proveedor '{self.nombre}' no está instalado, ver PENDIENTES.md. "
                             "Usa --proveedor edge-tts.")

    def sintetizar(self, texto: str, opciones: dict, destino: Path) -> list[dict] | None:
        self.verificar()


class Kokoro(_NoInstalado):
    nombre = "kokoro"


class Chatterbox(_NoInstalado):
    nombre = "chatterbox"
