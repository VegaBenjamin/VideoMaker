"""muestra: renderiza un demo en 1920×1080 REAL y dibuja encima el marco 9:16 de celular, centrado.

  muestra <demo.html> [--consulta "a=1;b=2"] [--t S] -o salida.png [--titulo "texto"] [--sin-marco] [--velo [F]]
  muestra --mosaico a.png b.png … -o hoja.png [--cols 2] [--ancho 640]      (hoja de contacto reducida)

Desde la raíz del proyecto:  .\\vm.cmd biblioteca muestra …   (o  python biblioteca/herramientas/muestra.py …)

El lienzo 16:9 sale de Navegador.lienzo_forzado (scripts/vmlib/navegador.py): viewport 1920×1080, VM_LIENZO y
motor/vm-3d.js + base.css adaptados al vuelo (el motor sigue siendo 1080×1920 en disco). Nada se recorta ni se estira.
El marco 9:16 ocupa toda la altura: 608 px de ancho (607,5 exactos), de x = 656 a x = 1264.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
if str(RAIZ / "scripts") not in sys.path:
    sys.path.insert(0, str(RAIZ / "scripts"))

from PIL import Image, ImageDraw, ImageFont  # noqa: E402

W, H = 1920, 1080
MW = 608                      # 9:16 a toda la altura: 1080 × 9/16 = 607,5
MX0 = (W - MW) // 2           # 656
MX1 = MX0 + MW                # 1264


def _fuente(px: int):
    for nombre in ("arialbd.ttf", "segoeuib.ttf", "DejaVuSans-Bold.ttf", "Arial Bold.ttf"):
        try:
            return ImageFont.truetype(nombre, px)
        except OSError:
            continue
    return ImageFont.load_default()


def _etiqueta(dib: ImageDraw.ImageDraw, xy: tuple[int, int], texto: str, px: int = 26, ancla: str = "la") -> None:
    f = _fuente(px)
    dib.text(xy, texto, font=f, fill=(255, 255, 255, 255), anchor=ancla,
             stroke_width=3, stroke_fill=(0, 0, 0, 215))


def dibujar_marco(img: Image.Image, titulo: str = "", velo: float = 0.0, marco: bool = True) -> Image.Image:
    """Dibuja sobre img (1920×1080) el marco 9:16 centrado, el velo, las etiquetas y el título."""
    img = img.convert("RGBA")
    if img.size != (W, H):
        raise SystemExit(f"[muestra] la imagen es {img.size[0]}×{img.size[1]}, no 1920×1080")
    capa = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    if marco:
        if velo > 0:                                         # velo leve solo FUERA del marco
            a = int(255 * velo)
            d.rectangle([0, 0, MX0 - 1, H], fill=(0, 0, 0, a))
            d.rectangle([MX1, 0, W, H], fill=(0, 0, 0, a))
        d.rectangle([MX0 - 3, 0, MX1 + 2, H - 1], outline=(0, 0, 0, 150), width=3)       # contorno oscuro exterior
        d.rectangle([MX0 + 4, 4, MX1 - 5, H - 5], outline=(0, 0, 0, 90), width=2)        # sombra interior
        d.rectangle([MX0, 0, MX1 - 1, H - 1], outline=(255, 255, 255, 255), width=4)     # marco blanco
        _etiqueta(d, (MX0 + 14, 12), "9:16", 24)
    _etiqueta(d, (16, 12), "16:9", 24)
    if titulo:
        _etiqueta(d, (16, H - 14), titulo, 28, ancla="ld")
    return Image.alpha_composite(img, capa).convert("RGB")


def renderizar(nav, demo: Path, consulta: str = "", t: float = 0.0) -> Image.Image:
    """Fotograma 1920×1080 real del demo con un Navegador ya abierto."""
    import io

    nav.lienzo_forzado(W, H)
    q = consulta.replace(";", "&").lstrip("?")
    pag = nav.abrir(demo, consulta="?" + q if q else "")
    try:
        pag.seek(t)
        png = pag.capturar("png")
        pag.comprobar()
    finally:
        try:
            pag.page.close()
        except Exception:
            pass
    img = Image.open(io.BytesIO(png)).convert("RGB")
    if img.size != (W, H):
        raise SystemExit(f"[muestra] el render salió {img.size[0]}×{img.size[1]}, esperaba 1920×1080")
    return img


def muestra(demo: Path, consulta: str, t: float, salida: Path, titulo: str = "", marco: bool = True,
            velo: float = 0.0, nav=None) -> Path:
    from vmlib.navegador import Navegador

    propio = nav is None
    nav = nav or Navegador().__enter__()
    try:
        if not propio:
            nav.reiniciar_contexto()
        img = renderizar(nav, demo, consulta, t)
    finally:
        if propio:
            nav.__exit__(None, None, None)
    salida.parent.mkdir(parents=True, exist_ok=True)
    dibujar_marco(img, titulo, velo, marco).save(salida)
    return salida


def mosaico(imagenes: list[Path], salida: Path, cols: int = 2, ancho: int = 640) -> Path:
    """Hoja de contacto: miniaturas de `ancho` px (16:9) en `cols` columnas, con el nombre del archivo debajo."""
    alto = round(ancho * 9 / 16)
    pie = 26
    filas = -(-len(imagenes) // cols)
    hoja = Image.new("RGB", (cols * ancho + (cols + 1) * 6, filas * (alto + pie) + (filas + 1) * 6), (24, 24, 28))
    d = ImageDraw.Draw(hoja)
    f = _fuente(16)
    for k, ruta in enumerate(imagenes):
        x, y = 6 + (k % cols) * (ancho + 6), 6 + (k // cols) * (alto + pie + 6)
        hoja.paste(Image.open(ruta).convert("RGB").resize((ancho, alto), Image.LANCZOS), (x, y))
        d.text((x + 2, y + alto + 4), Path(ruta).stem, font=f, fill=(230, 230, 230))
    salida.parent.mkdir(parents=True, exist_ok=True)
    hoja.save(salida)
    return salida


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm biblioteca muestra", description=__doc__.split("\n\n")[0])
    ap.add_argument("entradas", nargs="*", help="<demo.html> (o, con --mosaico, las imágenes)")
    ap.add_argument("--consulta", default="", help='parámetros de la URL: "a=1;b=2"')
    ap.add_argument("--t", type=float, default=0.0, help="segundo del demo (cada segundo puede ser una cámara)")
    ap.add_argument("-o", "--salida", required=True, help="PNG de salida")
    ap.add_argument("--titulo", default="", help="texto abajo a la izquierda")
    ap.add_argument("--sin-marco", action="store_true", help="solo el 16:9, sin marco 9:16")
    ap.add_argument("--velo", type=float, nargs="?", const=0.12, default=0.0,
                    help="velo oscuro fuera del marco (0–0,3; sin valor: 0,12)")
    ap.add_argument("--mosaico", action="store_true", help="arma una hoja de contacto con las imágenes dadas")
    ap.add_argument("--cols", type=int, default=2)
    ap.add_argument("--ancho", type=int, default=640, help="ancho de cada miniatura del mosaico")
    a = ap.parse_args(argv)
    if a.mosaico:
        if not a.entradas:
            ap.error("--mosaico necesita imágenes")
        print(f"[muestra] mosaico -> {mosaico([Path(p) for p in a.entradas], Path(a.salida), a.cols, a.ancho)}")
        return 0
    if len(a.entradas) != 1:
        ap.error("indica un <demo.html>")
    demo, _, q = a.entradas[0].partition("?")
    try:
        out = muestra(Path(demo), a.consulta or q, a.t, Path(a.salida), a.titulo, not a.sin_marco, a.velo)
    except Exception as exc:
        print(f"[muestra][error] {exc}")
        return 1
    print(f"[muestra] 1920x1080 -> {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
