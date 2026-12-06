"""Base de las escenas Manim de VideoMaker (docs/contratos.md, «Escenas Manim»; skill matematica-manim).

Uso en `escenas/escena_NN.py`:

    from manim import *
    from vm_manim import EscenaVM

    class MiEscena(EscenaVM):
        def construct(self):
            f = MathTex("a^2 + b^2 = c^2", color=self.paleta.a)
            self.ajustar(f)                       # nunca más ancho que la zona libre
            self.play(Write(f), run_time=1.2)
            self.esperar_hasta(self.cue("cuadrado"))   # la voz dice «cuadrado» en este instante
            self.play(Indicate(f))
            self.cerrar()                         # espera hasta el final de la escena (self.dur)

`vm render` ejecuta la escena con el tamaño y los fps del video y deja `escenas/escena_NN.mp4` con los
cuadros exactos de tiempos.json (si Manim produce menos, se congela el último; si más, se recorta).
Las variables de entorno VM_VIDEO (carpeta del video) y VM_ESCENA (escena_NN) las pone `vm render`;
para probar a mano: `.\\vm.cmd manim render <video> --escena N`.

API (todo en unidades de Manim; el lienzo vertical 1080×1920 mide 4,5 × 8 unidades, 240 px por unidad):
  self.dur, self.fps, self.cuadros    duración (s), fps y cuadros de la escena según tiempos.json
  self.cue("palabra", n=1)            segundo (desde el inicio de la escena) en que la voz empieza esa palabra
  self.fin("palabra", n=1)            segundo en que termina; ambos aceptan frases ("la suma de")
  self.esperar_hasta(t)               espera hasta el segundo t de la escena (no hace nada si ya pasó)
  self.esperar_cue("palabra")         atajo: esperar_hasta(cue(...))
  self.cerrar()                       espera hasta self.dur
  self.zona                           Zona: .seguro_* (rect. seguro de las apps), .libre_* (sobre los subtítulos,
                                      simétrica en x: usa esto), .ancho_libre, .alto_libre, .centro_libre
  self.ajustar(mob)                   reduce el objeto para que quepa en la zona libre y lo devuelve
  self.paleta                         .fondo .texto .tenue .a .b .c .d (acentos del plan o los de 3b1b) y .acentos
  self.fuente                         familia para Text(font=...) (fuentes de assets/fonts/ registradas)
  self.texto("hola", ...)             Text ya con fuente y color del proyecto
Variantes: EscenaVMCamara (cámara móvil: self.camera.frame.animate…) y EscenaVM3D (ThreeDScene).
"""
from __future__ import annotations

import json
import os
import re
import sys
import unicodedata
from pathlib import Path
from types import SimpleNamespace

from manim import (Rectangle, Scene, ThreeDScene, MovingCameraScene, Text, TexTemplate, ManimColor, config)

RAIZ = Path(__file__).resolve().parents[2]
FUENTES_DIR = RAIZ / "assets" / "fonts"

# Colores por defecto (estilo 3Blue1Brown: fondo azul noche, azul, amarillo, verde y rojo suaves).
FONDO_DEFECTO = "#1C2331"   # no más oscuro: bajo ese brillo `chequeos` lo toma por cuadros negros
ACENTOS_DEFECTO = ["#58C4DD", "#F7D96F", "#83C167", "#FC6255"]
ANCHO_LIBRE_PX = 700          # mismo límite que los bloques de texto de las escenas HTML
SUBTITULOS_MARGEN_PX = 110    # franja de subtítulos: posicion_y ± 110 px (comandos/zonas.py)


def _json(ruta: Path) -> dict:
    try:
        return json.loads(Path(ruta).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _luminancia(hex_: str) -> float:
    c = ManimColor(hex_).to_rgb()
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def _color_valido(valor) -> str | None:
    try:
        return ManimColor(valor).to_hex()
    except Exception:  # noqa: BLE001
        return None


def construir_paleta(lista) -> SimpleNamespace:
    """estilo.paleta del plan → fondo, texto, tenue y hasta cuatro acentos (a, b, c, d).

    Convención: el primer color es el fondo; el resto son acentos (se descartan los casi iguales al fondo
    o al texto). Sin paleta, o sin acentos suficientes, se completa con los de 3Blue1Brown."""
    colores = [c for c in (_color_valido(x) for x in (lista or [])) if c]
    fondo = colores[0] if colores else FONDO_DEFECTO
    oscuro = _luminancia(fondo) < 0.5
    texto = "#F2F2F2" if oscuro else "#1A1A1A"
    tenue = "#9AA0A6" if oscuro else "#5F6368"
    acentos = [c for c in colores[1:] if abs(_luminancia(c) - _luminancia(fondo)) > 0.18 and c.lower() != texto.lower()]
    for c in ACENTOS_DEFECTO:
        if len(acentos) >= 4:
            break
        if c not in acentos:
            acentos.append(c)
    a, b, c, d = acentos[:4]
    return SimpleNamespace(fondo=fondo, texto=texto, tenue=tenue, a=a, b=b, c=c, d=d, acentos=acentos[:4])


def normalizar(s: str) -> str:
    """Misma normalización que `norm` de motor/vm-runtime.js: minúsculas, sin tildes ni signos."""
    s = unicodedata.normalize("NFD", str(s).lower())
    s = re.sub("[̀-ͯ]", "", s)
    s = re.sub(r"[^a-z0-9ñ\s]", "", s)
    return re.sub(r"\s+", " ", s).strip()


class Zona(SimpleNamespace):
    """Zonas del lienzo en unidades de Manim (x hacia la derecha, y hacia arriba, centro del cuadro = 0,0)."""


def construir_zona(ancho_px: int, alto_px: int, sub: dict) -> Zona:
    # Las zonas están medidas en el lienzo de referencia (1080×1920 o 1920×1080), sea cual sea la resolución
    # con la que se renderice (una prueba a 540×960 da las mismas zonas en unidades de Manim).
    ancho_px, alto_px = (1080, 1920) if ancho_px < alto_px else (1920, 1080)
    u = config.frame_height / alto_px          # unidades por píxel

    def X(px):
        return (px - ancho_px / 2) * u

    def Y(py):
        return (alto_px / 2 - py) * u

    if ancho_px < alto_px:                       # 9:16: zonas de las apps verticales
        z = _json(RAIZ / "config" / "zonas_seguras.json").get("union", {"x_min": 60, "x_max": 890, "y_min": 290, "y_max": 1440})
        sx0, sx1, sy0, sy1 = z["x_min"], z["x_max"], z["y_min"], z["y_max"]
        activos = sub.get("activo", True) is not False
        pos_y = sub.get("posicion_y", 1300)
        fondo_libre = (pos_y - SUBTITULOS_MARGEN_PX) if activos else sy1
        mitad = ANCHO_LIBRE_PX / 2
        lx0, lx1 = ancho_px / 2 - mitad, ancho_px / 2 + mitad
        ly0, ly1 = sy0, min(fondo_libre, sy1)
        franja = (pos_y - SUBTITULOS_MARGEN_PX, pos_y + SUBTITULOS_MARGEN_PX) if activos else None
    else:                                        # 16:9: sin zonas de app; margen y franja inferior para subtítulos
        m = 60
        sx0, sx1, sy0, sy1 = m, ancho_px - m, m, alto_px - m
        lx0, lx1, ly0, ly1 = m, ancho_px - m, m, alto_px - 220
        franja = (alto_px - 220, alto_px - 60)
    return Zona(
        seguro_izq=X(sx0), seguro_der=X(sx1), seguro_arriba=Y(sy0), seguro_abajo=Y(sy1),
        libre_izq=X(lx0), libre_der=X(lx1), libre_arriba=Y(ly0), libre_abajo=Y(ly1),
        ancho_libre=(lx1 - lx0) * u, alto_libre=(ly1 - ly0) * u,
        centro_libre=((X(lx0) + X(lx1)) / 2, (Y(ly0) + Y(ly1)) / 2, 0.0),
        franja_subtitulos=(Y(franja[0]), Y(franja[1])) if franja else None,   # (borde superior, borde inferior)
        px_por_unidad=1 / u)


_fuentes_registradas = False


def registrar_fuentes() -> None:
    """Registra assets/fonts/*.ttf en Pango (Windows/macOS) para usarlas con Text(font="Poppins")."""
    global _fuentes_registradas
    if _fuentes_registradas:
        return
    _fuentes_registradas = True
    try:
        from manimpango import register_font
    except Exception:  # noqa: BLE001
        return
    for ttf in sorted(FUENTES_DIR.glob("*.ttf")):
        try:
            register_font(str(ttf))
        except Exception:  # noqa: BLE001  (una fuente que no registra no impide el render)
            pass


_plantilla_tex = None


def plantilla_tex() -> TexTemplate:
    """Plantilla de LaTeX con Latin Modern para las fórmulas (MiKTeX baja lo que falte)."""
    t = TexTemplate()
    t.add_to_preamble(r"\usepackage{lmodern}")
    return t


class _BaseVM:
    """Comportamiento común de las escenas VM (se mezcla con Scene, MovingCameraScene o ThreeDScene)."""

    def setup(self):  # noqa: D401
        super().setup()
        video = os.environ.get("VM_VIDEO")
        ide = os.environ.get("VM_ESCENA", "escena_01")
        self.video = Path(video) if video else None
        instr = _json(self.video / "instrucciones.json") if self.video else {}
        estilo = instr.get("estilo") or {}
        sub_cfg = dict(_json(RAIZ / "config" / "videomaker.json").get("subtitulos") or {})
        sub_cfg.update(instr.get("subtitulos") or {})
        entrada = {}
        if self.video:
            tiempos = _json(self.video / "tiempos.json")
            self.fps = int(tiempos.get("fps", config.frame_rate))
            entrada = next((e for e in tiempos.get("escenas", []) if e.get("id") == ide), {})
        else:
            self.fps = int(config.frame_rate)
        self.id_escena = ide
        self.dur = float(entrada.get("duracion", 5.0))
        self.cuadros = int(entrada.get("cuadros", round(self.dur * self.fps)))
        self._palabras = [(normalizar(p.get("texto", "")).replace(" ", ""), float(p.get("rel_inicio", 0)),
                           float(p.get("rel_fin", 0))) for p in entrada.get("palabras", [])]
        self.paleta = construir_paleta(estilo.get("paleta"))
        fuentes = estilo.get("fuentes") or {}
        registrar_fuentes()
        self.fuente = fuentes.get("texto") or "Poppins"
        self.zona = construir_zona(int(config.pixel_width), int(config.pixel_height), sub_cfg)
        self.camera.background_color = ManimColor(self.paleta.fondo)
        self.camera.init_background()

    # ---------------------------------------------------------------- tiempo y voz
    def _buscar(self, texto: str, n: int) -> int:
        objetivo = [t for t in normalizar(texto).split(" ") if t]
        pal = [p[0] for p in self._palabras]
        if not objetivo or not pal:
            return -1
        hallazgos = 0
        for i in range(len(pal) - len(objetivo) + 1):
            if pal[i:i + len(objetivo)] == objetivo:
                hallazgos += 1
                if hallazgos == (n or 1):
                    return i
        return -1

    def cue(self, texto: str, n: int = 1) -> float:
        """Segundo (desde el inicio de la escena) en que la voz empieza `texto`. 0 si no hay voz o no aparece."""
        if not self._palabras:
            return 0.0
        i = self._buscar(texto, n)
        if i < 0:
            print(f'[VM] cue("{texto}", {n}): palabra no encontrada; se usa 0.', file=sys.stderr)
            return 0.0
        return self._palabras[i][1]

    def fin(self, texto: str, n: int = 1) -> float:
        """Segundo en que la voz termina `texto`."""
        if not self._palabras:
            return 0.0
        i = self._buscar(texto, n)
        if i < 0:
            print(f'[VM] fin("{texto}", {n}): palabra no encontrada; se usa 0.', file=sys.stderr)
            return 0.0
        largo = len([t for t in normalizar(texto).split(" ") if t])
        return self._palabras[i + largo - 1][2]

    def esperar_hasta(self, t: float) -> None:
        """Espera hasta el segundo `t` de la escena (acotado a self.dur). Si ya pasó, no hace nada."""
        falta = min(float(t), self.dur) - self.time
        if falta > 0.5 / self.fps:
            self.wait(falta)

    def esperar_cue(self, texto: str, n: int = 1) -> None:
        self.esperar_hasta(self.cue(texto, n))

    def cerrar(self) -> None:
        """Espera hasta el final de la escena (self.dur); el render rellena o recorta el resto."""
        self.esperar_hasta(self.dur)

    # ---------------------------------------------------------------- ayudas de composición
    def ajustar(self, mob, ancho: float | None = None, alto: float | None = None):
        """Reduce `mob` (nunca lo agranda) para que quepa en `ancho`×`alto` (por defecto, la zona libre)."""
        ancho = self.zona.ancho_libre if ancho is None else ancho
        alto = self.zona.alto_libre if alto is None else alto
        if mob.width > ancho:
            mob.scale_to_fit_width(ancho)
        if mob.height > alto:
            mob.scale_to_fit_height(alto)
        return mob

    def caja_libre(self) -> Rectangle:
        """Rectángulo invisible de la zona libre, para `mob.move_to(self.caja_libre())` o `.align_to(...)`."""
        z = self.zona
        r = Rectangle(width=z.ancho_libre, height=z.alto_libre, stroke_opacity=0, fill_opacity=0)
        return r.move_to(z.centro_libre)

    def texto(self, s: str, **kw):
        """Text con la fuente y el color del proyecto (font_size por defecto 40)."""
        kw.setdefault("font", self.fuente)
        kw.setdefault("color", self.paleta.texto)
        kw.setdefault("font_size", 40)
        return Text(s, **kw)


class EscenaVM(_BaseVM, Scene):
    """Escena Manim 2D de VideoMaker."""


class EscenaVMCamara(_BaseVM, MovingCameraScene):
    """Con cámara móvil: `self.play(self.camera.frame.animate.scale(0.5).move_to(obj))`."""


class EscenaVM3D(_BaseVM, ThreeDScene):
    """Con cámara 3D: `self.set_camera_orientation(phi=..., theta=...)`."""


# Las fórmulas usan Latin Modern; el resto, la plantilla estándar de Manim.
config.tex_template = plantilla_tex()

# Manim conserva el ancho de marco de 16:9 (14,22) al cambiar la resolución y deduce el alto; aquí se fija
# el alto en 8 unidades y se deduce el ancho (vertical 1080×1920: 4,5 × 8; 16:9: 14,22 × 8), como dice la API.
config.frame_height = 8.0
config.frame_width = 8.0 * config.pixel_width / config.pixel_height
