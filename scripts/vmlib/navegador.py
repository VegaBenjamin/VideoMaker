"""Ayudante de Playwright (API síncrona) para renderizar escenas HTML cuadro a cuadro.

Uso típico:
    with Navegador() as nav:
        pag = nav.abrir(Path("escenas/escena_01.html"))   # espera fuentes + VM.listo()
        pag.seek(1.5)
        png = pag.capturar()                              # bytes
        pag.comprobar()                                   # lanza ErrorEscena si hubo errores JS

Usa el Chrome ya instalado (config → render.navegador; alternativa render.navegador_alternativo).
No instala ni descarga nada.
"""
from __future__ import annotations

import base64
import json
from pathlib import Path
from typing import Any

from . import config
from . import motor_fijo
from .formato import lienzo_de_html
from .zonas import rect_seguro

ANCHO, ALTO = 1080, 1920   # lienzo por defecto (9:16); un video con "formato": "16:9" usa 1920×1080

# Flags que ayudan en render por lotes: sin estrangulamiento de procesos en segundo plano,
# color estable y rasterizado por GPU cuando existe.
ARGS_CHROME = [
    "--allow-file-access-from-files",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
    "--disable-features=CalculateNativeWinOcclusion",
    "--force-color-profile=srgb",
    "--hide-scrollbars",
    "--mute-audio",
    "--enable-gpu-rasterization",
    "--ignore-gpu-blocklist",
    "--disable-lcd-text",
    # En equipos con dos GPU (integrada + dedicada), Chrome headless elige la integrada por defecto;
    # esto lleva WebGL (escenas Three.js, motor/vm-3d.js) a la dedicada. Sin GPU dedicada no cambia nada.
    "--force_high_performance_gpu",
]


class ErrorEscena(RuntimeError):
    """La escena no cargó, no avisó VM.listo() a tiempo o lanzó excepciones."""


class Pagina:
    def __init__(self, page, cdp, ruta: Path, ancho: int = ANCHO, alto: int = ALTO):
        self.page = page
        self.cdp = cdp
        self.ruta = ruta
        self.ancho, self.alto = ancho, alto
        self.errores: list[str] = []
        self.avisos: list[str] = []
        self.duracion = 3.0
        self.fps = 30
        self.id = ""
        page.on("pageerror", lambda e: self.errores.append(f"excepción: {e}"))
        page.on("console", self._consola)
        page.on("requestfailed", self._fallo_peticion)

    def _consola(self, msg) -> None:
        if msg.type == "error":
            self.errores.append(f"console.error: {msg.text}")
        elif msg.type == "warning":
            self.avisos.append(msg.text)

    def _fallo_peticion(self, req) -> None:
        fallo = req.failure or ""
        self.errores.append(f"recurso no disponible: {req.url} ({fallo})")

    # ------------------------------------------------------------------ control
    def esperar_listo(self, limite_s: float = 30.0) -> None:
        try:
            self.page.wait_for_function("window.__vm !== undefined", timeout=limite_s * 1000)
        except Exception:
            self.comprobar()
            raise ErrorEscena(f"{self.ruta.name}: no cargó el runtime (¿falta <script src=\"…/motor/vm-runtime.js\">?)")
        try:
            self.page.wait_for_function("window.__vm.listo.then(() => true)", timeout=limite_s * 1000)
        except Exception:
            self.comprobar()
            raise ErrorEscena(
                f"{self.ruta.name}: la escena no llamó a VM.listo() en {limite_s:.0f} s "
                "(error de construcción o falta la llamada).")
        datos = self.page.evaluate("({d: window.__vm.duracion, f: window.__vm.fps, i: window.__vm.id})")
        self.duracion, self.fps, self.id = float(datos["d"]), int(datos["f"]), datos["i"]

    def seek(self, t: float) -> None:
        self.page.evaluate("t => window.__vm.seek(t)", t)

    def acumula(self) -> bool:
        """True si la página promedia sola las submuestras del desenfoque de movimiento (__vm.seekMuestras)."""
        return bool(self.page.evaluate(
            "() => !!(window.__vm.seekMuestras && window.__vm.acumulacion && window.__vm.acumulacion())"))

    def seek_muestras(self, ts: list[float], tc: float) -> None:
        """Deja en pantalla el promedio de las submuestras `ts` (3D en la GPU) con el DOM en `tc`."""
        self.page.evaluate("([ts, tc]) => window.__vm.seekMuestras(ts, tc)", [ts, tc])

    def comprobar(self) -> None:
        """Lanza ErrorEscena si la página registró excepciones o errores de consola/recursos."""
        if self.errores:
            vistos = list(dict.fromkeys(self.errores))
            raise ErrorEscena(f"{self.ruta.name}: la escena tiene errores:\n  - " + "\n  - ".join(vistos[:10]))

    # ------------------------------------------------------------------ captura
    def capturar(self, formato: str = "png", calidad: int = 95, escala: float = 1.0) -> bytes:
        """Captura el lienzo (1080×1920, o 1920×1080 en 16:9; escala < 1: imagen más pequeña) vía CDP."""
        params: dict[str, Any] = {"format": formato, "fromSurface": True, "captureBeyondViewport": False,
                                  "optimizeForSpeed": True}
        if formato == "jpeg":
            params["quality"] = calidad
        if escala != 1.0:
            params["clip"] = {"x": 0, "y": 0, "width": self.ancho, "height": self.alto, "scale": escala}
        return base64.b64decode(self.cdp.send("Page.captureScreenshot", params)["data"])

    def medir(self, js: str, arg: Any = None) -> Any:
        return self.page.evaluate(js, arg)


class Navegador:
    """Un navegador Chrome headless; abre una página a la vez (usa varios Navegador para paralelizar)."""

    def __init__(self, escala_dispositivo: float = 1.0):
        self.escala = escala_dispositivo
        self._pw = None
        self._browser = None
        self._ctx = None
        self._paginas: list[Pagina] = []
        self._pid: int | None = None

    def __enter__(self) -> "Navegador":
        self.lanzar()
        return self

    def __exit__(self, *exc) -> None:
        self.cerrar()

    def lanzar(self) -> None:
        from playwright.sync_api import sync_playwright
        cfg = config()["render"]
        canales = [cfg.get("navegador", "chrome"), cfg.get("navegador_alternativo", "msedge")]
        self._pw = sync_playwright().start()
        ultimo = None
        for canal in dict.fromkeys(c for c in canales if c):
            try:
                self._browser = self._pw.chromium.launch(channel=canal, headless=True, args=ARGS_CHROME)
                break
            except Exception as exc:  # canal no instalado
                ultimo = exc
        if self._browser is None:
            self._pw.stop()
            raise ErrorEscena(f"No pude lanzar Chrome ni Edge ({canales}). Último error: {ultimo}")
        try:  # PID del proceso principal, para cerrarlo sin la espera de ~15 s de Chrome (ver cerrar())
            info = self._browser.new_browser_cdp_session().send("SystemInfo.getProcessInfo")
            self._pid = next((int(p["id"]) for p in info.get("processInfo", []) if p.get("type") == "browser"), None)
        except Exception:
            self._pid = None
        self._nuevo_contexto()

    @property
    def vivo(self) -> bool:
        return self._browser is not None and self._browser.is_connected()

    def reiniciar_contexto(self) -> None:
        """Cierra las páginas y el contexto actuales y crea uno limpio (sin estado de la escena anterior).

        El proceso de Chrome (y su GPU, con los shaders ya compilados) sigue vivo: abrir la escena siguiente
        no paga el arranque. Lo usa el render para reutilizar un navegador entre escenas."""
        if self._ctx is not None:
            try:
                self._ctx.close()
            except Exception:
                pass
        self._paginas = []
        self._nuevo_contexto()

    def _nuevo_contexto(self) -> None:
        self._ctx = self._browser.new_context(
            viewport={"width": ANCHO, "height": ALTO}, device_scale_factor=self.escala,
            service_workers="block")
        z = rect_seguro()
        self._ctx.add_init_script(
            "window.__VM_RENDER__ = true; window.VM_ZONA = " + json.dumps(z) + ";")
        # La escena no puede usar red: cualquier petición http(s) se bloquea y cuenta como error.
        self._ctx.route("**/*", lambda ruta: ruta.abort() if ruta.request.url.startswith(("http:", "https:"))
                        else ruta.continue_())

    def lienzo_forzado(self, ancho: int, alto: int) -> None:
        """Opt-in: fuerza un lienzo ancho×alto para HTML sueltos (demos, `fotograma --formato`) y adapta al vuelo
        motor/base.css y motor/vm-3d.js, que fijan 1080×1920 (el HTML en disco no cambia). Llamar antes de abrir()."""
        self._lienzo_forzado = (ancho, alto)

        def _reescribir(ruta):
            url = ruta.request.url.split("?")[0]
            if not url.endswith(("/motor/vm-3d.js", "/motor/base.css")):
                return ruta.continue_()
            from urllib.parse import unquote, urlparse
            cuerpo = Path(unquote(urlparse(url).path.lstrip("/"))).read_text(encoding="utf-8")
            if url.endswith(".css"):
                cuerpo = cuerpo.replace("width: 1080px;", f"width: {ancho}px;").replace("height: 1920px;", f"height: {alto}px;")
            else:
                cuerpo = cuerpo.replace("const ANCHO = 1080, ALTO = 1920;", f"const ANCHO = {ancho}, ALTO = {alto};")
                cuerpo = cuerpo.replace("width: 1080px; height: 1920px;", "width: ${ANCHO}px; height: ${ALTO}px;")
            ruta.fulfill(status=200, body=cuerpo,
                         headers={"content-type": "text/css" if url.endswith(".css") else "application/javascript"})
        self._ctx.route("**/motor/*", _reescribir)

    def abrir(self, html: Path | str, limite_s: float = 30.0, consulta: str = "") -> Pagina:
        """Carga el HTML (file://), espera fuentes y VM.listo() y devuelve la página lista."""
        ruta = Path(html).resolve()
        if not ruta.exists():
            raise ErrorEscena(f"No existe el HTML: {ruta}")
        page = self._ctx.new_page()
        # El lienzo lo fija el video de la escena (instrucciones.json → formato); sin él, 1080×1920.
        ancho, alto = getattr(self, "_lienzo_forzado", None) or lienzo_de_html(ruta)
        if (ancho, alto) != (ANCHO, ALTO):
            page.set_viewport_size({"width": ancho, "height": alto})
            page.add_init_script(f"window.VM_LIENZO = {{ancho: {ancho}, alto: {alto}}};")
        pag = Pagina(page, self._ctx.new_cdp_session(page), ruta, ancho, alto)
        self._paginas.append(pag)
        if getattr(self, "_lienzo_forzado", None) is None:
            motor_fijo.interceptar(page, ruta)   # versión del motor con la que se hizo el video (motor.lock)
        try:
            page.goto(ruta.as_uri() + consulta, wait_until="load", timeout=limite_s * 1000)
        except Exception as exc:
            raise ErrorEscena(f"{ruta.name}: no cargó ({exc})") from exc
        pag.esperar_listo(limite_s)
        pag.comprobar()
        return pag

    def cerrar(self) -> None:
        # Tras una captura larga, Chrome tarda ~15 s en salir por su cuenta (browser.close() y pw.stop() lo
        # esperan), con escenas 2D o 3D. Todo ya está capturado: se termina el árbol de procesos y listo.
        for fn in (lambda: self._ctx and self._ctx.close(), self._terminar_proceso,
                   lambda: self._browser and self._browser.close(), lambda: self._pw and self._pw.stop()):
            try:
                fn()
            except Exception:
                pass
        self._ctx = self._browser = self._pw = None

    def _terminar_proceso(self) -> None:
        if not self._pid:
            return
        import os
        import subprocess
        if os.name == "nt":
            subprocess.run(["taskkill", "/PID", str(self._pid), "/T", "/F"], capture_output=True)
        else:
            import signal
            os.kill(self._pid, signal.SIGKILL)
        self._pid = None


# ----------------------------------------------------------------------------- escenas de un video
def id_escena(arg: str | int) -> str:
    """'2', 2, 'escena_02' o 'escena_2' -> 'escena_02'."""
    texto = str(arg).strip().lower()
    if texto.startswith("escena_"):
        texto = texto[len("escena_"):]
    if not texto.isdigit():
        raise SystemExit(f"[vm] Escena no válida: {arg!r} (usa un número, p. ej. 2 o escena_02)")
    return f"escena_{int(texto):02d}"


def html_escenas(video: Path, solo: str | int | None = None, carpeta: str = "escenas") -> list[tuple[str, Path]]:
    """[(id, ruta_html)] de las escenas de la carpeta de un video; `solo` filtra por escena (admite «3,7,12»)."""
    base = video / carpeta
    if solo is not None:
        salida = []
        for parte in str(solo).split(","):
            if not parte.strip():
                continue
            ide = id_escena(parte)
            ruta = base / f"{ide}.html"
            if not ruta.exists():
                raise SystemExit(f"[vm] No existe {ruta}")
            if (ide, ruta) not in salida:
                salida.append((ide, ruta))
        return salida
    rutas = sorted(base.glob("escena_*.html"))
    if not rutas:
        raise SystemExit(f"[vm] No hay escena_NN.html en {base}")
    return [(r.stem, r) for r in rutas]
