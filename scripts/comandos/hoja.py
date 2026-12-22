"""hoja: una sola imagen con varios instantes de una escena (autocontrol barato en tokens).

En vez de abrir 5–10 PNG de 1080×1920, el animador mira una hoja de contacto reducida con los
instantes clave de la escena (inicio, cada `VM.cue` o instantes pedidos, final), con las zonas no
seguras superpuestas y el segundo de cada cuadro rotulado. Imprime solo la ruta y los avisos.
"""
from __future__ import annotations

import argparse
import io
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from vmlib import aviso, info, leer_json, manim_escena, ruta_video
from vmlib.navegador import ErrorEscena, Navegador, html_escenas
from vmlib.zonas import superponer_zonas

AYUDA = "Hoja de contacto de una escena: N instantes en una imagen reducida, con zonas (autocontrol barato)"

ANCHO_CUADRO = 270  # 1/4 de 1080: legible para revisar composición sin gastar tokens


def instantes_por_defecto(duracion: float, n: int) -> list[float]:
    if n <= 1:
        return [0.0]
    fin = max(duracion - 1 / 30, 0.0)
    return [round(fin * k / (n - 1), 2) for k in range(n)]


def armar(cuadros: list[tuple[float | str, Image.Image]], columnas: int, ancho: int = ANCHO_CUADRO) -> Image.Image:
    """Une los cuadros en una hoja; el rótulo es un instante (s) o un texto.

    `ancho` es el de un cuadro vertical; con cuadros horizontales (16:9) se usa el alto equivalente."""
    w0, h0 = cuadros[0][1].size if cuadros else (1080, 1920)
    if w0 > h0:
        ancho = int(ancho * 1920 / 1080)
    alto = int(ancho * h0 / w0)
    filas = math.ceil(len(cuadros) / columnas)
    hoja = Image.new("RGB", (columnas * ancho + (columnas - 1) * 6, filas * (alto + 22)), (20, 20, 20))
    d = ImageDraw.Draw(hoja)
    try:
        fuente = ImageFont.truetype("arial.ttf", 16)
    except OSError:
        fuente = ImageFont.load_default()
    for k, (t, img) in enumerate(cuadros):
        x, y = (k % columnas) * (ancho + 6), (k // columnas) * (alto + 22)
        hoja.paste(img.resize((ancho, alto), Image.LANCZOS), (x, y + 22))
        d.text((x + 4, y + 3), t if isinstance(t, str) else f"t = {t:g} s", fill=(235, 235, 235), font=fuente)
    return hoja


def _duracion_mp4(video: Path, ide: str) -> float:
    try:
        return float(next(e for e in leer_json(video / "tiempos.json")["escenas"] if e["id"] == ide)["duracion"])
    except Exception:  # noqa: BLE001
        return 1.0


def _cuadro_manim(video: Path, ide: str, t: float, ancho: float) -> Image.Image:
    """Cuadro de una escena Manim, extraído de su mp4 ya renderizado (no tiene DOM que abrir)."""
    mp4 = video / "escenas" / f"{ide}.mp4"
    if not mp4.exists():
        raise ErrorEscena(f"{ide} es una escena Manim sin renderizar: .\vm.cmd manim render {video.name} --escena "
                          f"{int(ide.split('_')[-1])}")
    return Image.open(io.BytesIO(manim_escena.cuadro_mp4(mp4, t, int(ancho)))).convert("RGB")


def rotular(img: Image.Image, frase: str, idea: str) -> Image.Image:
    """Cuadro con la frase de la voz y lo que debe entenderse debajo, para compararlos de un vistazo."""
    w, h = img.size
    try:
        fuente = ImageFont.truetype("arial.ttf", max(12, round(w / 20)))
    except OSError:
        fuente = ImageFont.load_default()
    d = ImageDraw.Draw(img)

    def lineas(txt: str, maximo: int) -> list[str]:
        salida, actual = [], ""
        for palabra in txt.split():
            prueba = f"{actual} {palabra}".strip()
            if actual and d.textlength(prueba, font=fuente) > w - 12:
                salida.append(actual)
                actual = palabra
            else:
                actual = prueba
        salida.append(actual)
        return salida if len(salida) <= maximo else [*salida[:maximo - 1], salida[maximo - 1] + "…"]

    alto = round(w / 20 * 1.25)
    hoja = Image.new("RGB", (w, h + alto * 9), (20, 20, 20))
    hoja.paste(img, (0, 0))
    d = ImageDraw.Draw(hoja)
    y = h + 4
    for txt, color, n in ((frase or "(sin voz)", (235, 235, 235), 5), (idea, (255, 205, 110), 3)):
        for linea in lineas(txt, n) if txt else []:
            d.text((6, y), linea, fill=color, font=fuente)
            y += alto
    return hoja


def hoja_video(video: Path, escenas: str | None, sin_zonas: bool, poses: bool = False) -> int:
    """Una sola hoja con un cuadro a mitad de cada escena (o de las indicadas), rotulada con su número.

    `poses`: el instante es el que representa a la escena (pose_t o 60 %) y lleva debajo la voz y `se_entiende`."""
    plan = {e["id"]: e for e in leer_json(video / "instrucciones.json")["escenas"]} if poses else {}

    def instante(ide: str, dur: float) -> float:
        return min(plan.get(ide, {}).get("pose_t", dur * 0.6), dur) if poses else dur / 2

    def terminar(ide: str, img: Image.Image) -> Image.Image:
        img = img if sin_zonas else superponer_zonas(img)
        e = plan.get(ide, {})
        return rotular(img, e.get("narracion", ""), e.get("se_entiende", "")) if poses else img

    cuadros = []
    manim = manim_escena.escenas(video)
    try:
        with Navegador() as nav:
            if escenas is None:
                ids = sorted({*(r.stem for r in (video / "escenas").glob("escena_*.html")), *manim})
            else:
                ids = [f"escena_{int(x):02d}" for x in escenas.split(",") if x.strip()]
            if not ids:
                html_escenas(video)  # termina con el mensaje habitual
            for ide in ids:
                if (video / "escenas" / f"{ide}.html").exists():
                    pag = nav.abrir(video / "escenas" / f"{ide}.html")
                    pag.seek(instante(ide, pag.duracion))
                    img = Image.open(io.BytesIO(pag.capturar("jpeg", 80, 0.35))).convert("RGB")
                    pag.comprobar()
                    dur = pag.duracion
                    pag.page.close()
                elif ide in manim:
                    dur = _duracion_mp4(video, ide)
                    img = _cuadro_manim(video, ide, instante(ide, dur), 1080)
                else:
                    raise ErrorEscena(f"No existe escenas/{ide}.html ni escenas/{ide}.py")
                cuadros.append((f"escena {int(ide.split('_')[-1])} · {instante(ide, dur):.1f} s", terminar(ide, img)))
    except ErrorEscena as exc:
        print(f"[vm][error] {exc}")
        return 1
    salida = video / "revision" / "hojas" / ("poses.jpg" if poses else "video.jpg")
    salida.parent.mkdir(parents=True, exist_ok=True)
    armar(cuadros, columnas=min(len(cuadros), 6 if poses else 8), ancho=250 if poses else 170).save(salida, quality=80)
    info(f"Hoja del video ({len(cuadros)} escenas) -> {salida}")
    return 0


def hoja_manim(video: Path, ide: str, a) -> int:
    """Hoja de contacto de una escena Manim: cuadros del mp4 renderizado, con las zonas superpuestas."""
    dur = _duracion_mp4(video, ide)
    ts = [float(x) for x in a.t.split(",")] if a.t else instantes_por_defecto(dur, a.n)
    try:
        cuadros = []
        for t in ts:
            img = _cuadro_manim(video, ide, min(max(t, 0.0), max(dur - 0.05, 0.0)), 540)
            cuadros.append((t, img if a.sin_zonas else superponer_zonas(img)))
    except (ErrorEscena, RuntimeError) as exc:
        print(f"[vm][error] {exc}")
        return 1
    salida = video / "revision" / "hojas" / f"{ide}.jpg"
    salida.parent.mkdir(parents=True, exist_ok=True)
    armar(cuadros, columnas=min(len(cuadros), 4)).save(salida, quality=82)
    info(f"Hoja ({len(cuadros)} instantes de {dur:g} s, escena Manim) -> {salida}")
    return 0


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm hoja", description=AYUDA)
    ap.add_argument("video", help="carpeta del video (o su nombre dentro de videos/)")
    ap.add_argument("escena", nargs="?", help="número de escena (p. ej. 3)")
    ap.add_argument("--video", dest="video_hoja", action="store_true",
                    help="una sola hoja con un cuadro a mitad de cada escena (revision/hojas/video.jpg)")
    ap.add_argument("--poses", action="store_true",
                    help="una sola hoja con la imagen que representa a cada escena, su frase y lo que debe entenderse (revision/hojas/poses.jpg)")
    ap.add_argument("--escenas", help="con --video o --poses: solo estas escenas (p. ej. 3,7)")
    muestra = ap.add_mutually_exclusive_group()
    muestra.add_argument("--t", help="instantes separados por coma (p. ej. 0,1.2,3.5); por defecto, repartidos")
    muestra.add_argument("--rafaga", type=float, help="hasta 9 cuadros consecutivos alrededor del segundo local indicado (HTML)")
    ap.add_argument("--seguir", help="con --rafaga: selector CSS de la pieza cuyo centro se mide en pantalla")
    ap.add_argument("-n", type=int, default=6, help="cuántos instantes si no se dan con --t (por defecto 6)")
    ap.add_argument("--storyboard", action="store_true", help="usa storyboard/ en vez de escenas/")
    ap.add_argument("--sin-zonas", action="store_true", help="no superpone las zonas no seguras")
    a = ap.parse_args(argv)
    if a.seguir and a.rafaga is None:
        ap.error("--seguir requiere --rafaga")
    if a.rafaga is not None and (a.video_hoja or a.poses or not math.isfinite(a.rafaga) or a.rafaga < 0):
        ap.error("--rafaga requiere una escena HTML y un segundo local no negativo")

    video = ruta_video(a.video)
    if a.video_hoja or a.poses:
        return hoja_video(video, a.escenas, a.sin_zonas, a.poses)
    if not a.escena:
        ap.error("falta el número de escena (o usa --video)")
    carpeta = "storyboard" if a.storyboard else "escenas"
    ide_m = f"escena_{int(a.escena):02d}" if str(a.escena).isdigit() else str(a.escena)
    if carpeta == "escenas" and ide_m in manim_escena.escenas(video) and not (video / "escenas" / f"{ide_m}.html").exists():
        if a.rafaga is not None:
            ap.error("--rafaga solo está disponible para escenas HTML")
        return hoja_manim(video, ide_m, a)
    html = html_escenas(video, a.escena, carpeta)[0][1]
    cuadros = []
    try:
        with Navegador() as nav:
            pag = nav.abrir(html)
            ts = [float(x) for x in a.t.split(",")] if a.t else instantes_por_defecto(pag.duracion, a.n)
            if a.rafaga is not None:
                if a.rafaga > pag.duracion:
                    raise ErrorEscena(f"Segundo fuera de la escena de {pag.duracion:g} s")
                n = pag.medir("() => VM.escena.cuadros") or max(1, round(pag.duracion * pag.fps))
                centro = min(n - 1, round(a.rafaga * pag.fps))
                ts = [i / pag.fps for i in range(max(0, centro - 4), min(n, centro + 5))]
            anterior = None
            for t in ts:
                pag.seek(min(max(t, 0.0), pag.duracion))
                if a.seguir:
                    punto = pag.medir("""selector => {
                      let el;
                      try { el = document.querySelector(selector); } catch { return null; }
                      if (!el || !el.getClientRects().length) return null;
                      const r = el.getBoundingClientRect();
                      return [r.x + r.width / 2, r.y + r.height / 2];
                    }""", a.seguir)
                    if punto is None:
                        raise ErrorEscena(f"No se pudo medir {a.seguir} en {t:.3f} s. Comprueba el selector y la caja.")
                    paso = f" · paso {math.dist(punto, anterior):.2f} px" if anterior else ""
                    info(f"f{round(t * pag.fps)} · centro ({punto[0]:.1f}, {punto[1]:.1f}){paso}")
                    anterior = punto
                img = Image.open(io.BytesIO(pag.capturar("jpeg", 85, 0.5))).convert("RGB")
                etiqueta = f"f{round(t * pag.fps)} · {t:.3f} s" if a.rafaga is not None else t
                cuadros.append((etiqueta, img if a.sin_zonas else superponer_zonas(img)))
            pag.comprobar()
            for av in dict.fromkeys(pag.avisos):
                aviso(f"{html.name}: {av}")
    except ErrorEscena as exc:
        print(f"[vm][error] {exc}")
        return 1
    sufijo = "_rafaga" if a.rafaga is not None else ""
    salida = video / "revision" / "hojas" / f"{html.stem}{'_storyboard' if a.storyboard else ''}{sufijo}.jpg"
    salida.parent.mkdir(parents=True, exist_ok=True)
    armar(cuadros, columnas=min(len(cuadros), 3 if sufijo else 4)).save(salida, quality=82)
    info(f"Hoja ({len(cuadros)} instantes de {pag.duracion:g} s) -> {salida}")
    return 0
