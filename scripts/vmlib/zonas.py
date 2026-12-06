"""Zonas seguras: rectángulo seguro y superposición visual de las zonas que tapa cada app."""
from __future__ import annotations

from typing import Any

from PIL import Image, ImageDraw, ImageFont

from . import FUENTES_DIR, config

COLORES = {"tiktok": (255, 0, 80), "reels": (255, 140, 0), "shorts": (255, 0, 0)}


def zonas() -> dict[str, Any]:
    return config("zonas_seguras")


def rect_seguro() -> dict[str, int]:
    """Rectángulo seguro para todas las plataformas: {x_min, x_max, y_min, y_max} en px de 1080x1920."""
    return dict(zonas()["union"])


def fuera_de_zona(x: float, y: float, w: float, h: float, margen: float = 0) -> list[str]:
    """Lados por los que la caja (px de lienzo) se sale del rectángulo seguro."""
    r = rect_seguro()
    lados = []
    if x < r["x_min"] - margen:
        lados.append("izquierda")
    if x + w > r["x_max"] + margen:
        lados.append("derecha")
    if y < r["y_min"] - margen:
        lados.append("superior")
    if y + h > r["y_max"] + margen:
        lados.append("inferior")
    return lados


def superponer_zonas(imagen: Image.Image, plataformas: list[str] | None = None) -> Image.Image:
    """Devuelve una copia con las zonas NO seguras sombreadas y el rectángulo seguro en verde.

    Funciona a cualquier escala: las coordenadas se ajustan al tamaño de la imagen. Una imagen
    horizontal (formato 16:9) vuelve sin cambios: las zonas de las apps verticales no aplican.
    """
    if imagen.width > imagen.height:
        return imagen.convert("RGB")
    z = zonas()
    ancho, alto = z["lienzo"]["ancho"], z["lienzo"]["alto"]
    fx, fy = imagen.width / ancho, imagen.height / alto
    base = imagen.convert("RGBA")
    capa = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    try:
        fuente = ImageFont.truetype(str(FUENTES_DIR / "Poppins-Bold.ttf"), max(12, int(26 * fy)))
    except OSError:
        fuente = ImageFont.load_default()
    u = z["union"]
    # Todo lo que queda fuera del rectángulo seguro se sombrea una sola vez.
    sombra = (160, 0, 30, 110)
    d.rectangle([0, 0, base.width, u["y_min"] * fy], fill=sombra)
    d.rectangle([0, u["y_max"] * fy, base.width, base.height], fill=sombra)
    d.rectangle([0, u["y_min"] * fy, u["x_min"] * fx, u["y_max"] * fy], fill=sombra)
    d.rectangle([u["x_max"] * fx, u["y_min"] * fy, base.width, u["y_max"] * fy], fill=sombra)
    # Límites de la interfaz de cada app, como líneas rotuladas (sin apilar rótulos).
    for i, (nombre, m) in enumerate(z["plataformas"].items()):
        if plataformas and nombre not in plataformas:
            continue
        color = (*COLORES.get(nombre, (255, 0, 0)), 255)
        x_rotulo = (20 + i * 330) * fx
        for y in (m["superior"], alto - m["inferior"]):
            d.line([0, y * fy, base.width, y * fy], fill=color, width=max(1, int(3 * fy)))
        x_der = (ancho - m["derecha"]) * fx
        d.line([x_der, 0, x_der, base.height], fill=color, width=max(1, int(3 * fx)))
        d.text((x_rotulo, (m["superior"] - 36) * fy), nombre, font=fuente, fill=color)
        d.text((x_rotulo, (alto - m["inferior"] + 6) * fy), nombre, font=fuente, fill=color)
    d.rectangle([u["x_min"] * fx, u["y_min"] * fy, u["x_max"] * fx, u["y_max"] * fy],
                outline=(0, 255, 120, 255), width=max(2, int(4 * fx)))
    d.text((u["x_min"] * fx + 8, u["y_min"] * fy + 6), "zona segura", font=fuente, fill=(0, 255, 120, 255))
    return Image.alpha_composite(base, capa).convert("RGB")
