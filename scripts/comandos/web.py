"""web: toma la web de un producto como fuente para un video de lanzamiento o presentación.

Abre la página con Chrome (escritorio 1440×900 y móvil 390×844), oculta los avisos de cookies sin
aceptarlos, recorre la página para cargar lo diferido y guarda en `videos/<video>/fuente_web/`:

  escritorio_hero.jpg, escritorio_completa.jpg, movil_hero.jpg, movil_completa.jpg
  seccion_NN.jpg      una captura por bloque con título (hasta --secciones)
  logo.png            el logo del encabezado, si se encuentra (fondo transparente cuando se puede)
  marca.json          nombre, descripción, colores, fuentes, textos clave, CTA, precios y capturas
  textos.md           resumen legible para escribir el guion

Imprime solo un resumen. Las capturas se usan en escenas con motor/vm-mockup.js.
"""
from __future__ import annotations

import argparse
import json
import re
from collections import Counter
from pathlib import Path
from urllib.parse import urljoin, urlparse

from vmlib import aviso, escribir_json, info, ruta_video

AYUDA = "Captura la web de un producto (capturas escritorio/móvil, secciones, logo, colores, textos) en fuente_web/"

ESCRITORIO = {"width": 1440, "height": 900}
MOVIL = {"width": 390, "height": 844}
ALTO_MAX = 14000  # px de página completa (evita capturas gigantes en páginas infinitas)

OCULTAR_COOKIES = """
(() => {
  const re = /(cookie|consent|gdpr|onetrust|didomi|cmp|usercentrics|cookiebot|privacy-banner)/i;
  for (const el of document.querySelectorAll('body *')) {
    const s = (el.id || '') + ' ' + (typeof el.className === 'string' ? el.className : '');
    if (re.test(s)) {
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed' || cs.position === 'sticky' || el.getAttribute('role') === 'dialog')
        el.style.setProperty('display', 'none', 'important');
    }
  }
  document.documentElement.style.overflow = 'auto';
  document.body.style.overflow = 'auto';
})();
"""

EXTRAER = r"""
() => {
  const txt = (e) => (e?.innerText || e?.textContent || '').replace(/\s+/g, ' ').trim();
  const meta = (n) => document.querySelector(`meta[name="${n}"], meta[property="${n}"]`)?.content || null;
  const visibles = (sel, conPie = false) => [...document.querySelectorAll(sel)].filter(e => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && (conPie || !e.closest('footer, [role=contentinfo]'));
  });
  const unicos = (l) => [...new Set(l)];
  const rgb = (c) => { const m = c && c.match(/rgba?\(([^)]+)\)/); if (!m) return null;
    const p = m[1].split(',').map(x => parseFloat(x)); if (p.length > 3 && p[3] < 0.5) return null;
    return '#' + p.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); };
  const colores = [];
  const muestra = (e, peso) => { const cs = getComputedStyle(e);
    for (const c of [cs.backgroundColor, cs.color]) { const h = rgb(c); if (h) colores.push([h, peso]); } };
  muestra(document.body, 3);
  visibles('header, nav').slice(0, 2).forEach(e => muestra(e, 2));
  visibles('h1, h2').slice(0, 6).forEach(e => muestra(e, 2));
  const botones = visibles('a[class*=btn], a[class*=button], button, [role=button], a[class*=cta]')
    .filter(e => txt(e).length > 1 && txt(e).length < 40);
  botones.slice(0, 12).forEach(e => muestra(e, 3));
  const fuente = (sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).fontFamily : null; };
  const secciones = visibles('section, main > div, [class*=section]')
    .map(e => { const h = e.querySelector('h2, h3'); const r = e.getBoundingClientRect();
      return { titulo: txt(h), y: r.top + scrollY, alto: r.height }; })
    .filter(s => s.titulo && s.alto > 200 && s.alto < 2600);
  const vistos = new Set(); const sec = [];
  for (const s of secciones) { if (!vistos.has(s.titulo)) { vistos.add(s.titulo); sec.push(s); } }
  const cuerpo = txt(document.body);
  const precios = [...new Set((cuerpo.match(/(US\$|\$|€|£)\s?\d[\d.,]*(\s?\/\s?(mes|month|mo|año|year|yr))?/gi) || []))].slice(0, 8);
  const logo = (() => {
    const c = [...document.querySelectorAll('header img, nav img, header svg, nav svg, a[class*=logo] img, [class*=logo] svg, img[alt*=logo i]')]
      .filter(e => { const r = e.getBoundingClientRect(); return r.width >= 24 && r.height >= 12 && r.top < 200; });
    if (!c.length) return null; const r = c[0].getBoundingClientRect();
    return { x: r.left, y: r.top + scrollY, ancho: r.width, alto: r.height };
  })();
  const icono = document.querySelector('link[rel*=apple-touch-icon]')?.href || document.querySelector('link[rel*=icon]')?.href || null;
  return {
    titulo: document.title, descripcion: meta('description') || meta('og:description'),
    sitio: meta('og:site_name'), og_imagen: meta('og:image'), idioma: document.documentElement.lang || null,
    h1: unicos(visibles('h1').map(txt).filter(Boolean)).slice(0, 3),
    h2: unicos(visibles('h2').map(txt).filter(Boolean)).slice(0, 14),
    h3: unicos(visibles('h3').map(txt).filter(Boolean)).slice(0, 20),
    parrafos: unicos(visibles('main p, section p, header p').map(txt)).filter(t => t.length > 40 && t.length < 320).slice(0, 14),
    ctas: [...new Set(botones.map(txt))].slice(0, 10),
    navegacion: [...new Set(visibles('nav a').map(txt).filter(t => t && t.length < 25))].slice(0, 12),
    precios, colores, icono, logo, secciones: sec,
    fuentes: { titulos: fuente('h1') || fuente('h2'), texto: fuente('p') || getComputedStyle(document.body).fontFamily },
  };
}
"""


def _recorrer(page) -> None:
    """Baja hasta el final por tramos para que cargue lo diferido y vuelve arriba."""
    alto = page.evaluate("document.documentElement.scrollHeight")
    y = 0
    while y < min(alto, ALTO_MAX):
        y += 700
        page.evaluate(f"window.scrollTo(0, {y})")
        page.wait_for_timeout(120)
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(600)


def _abrir(browser, url: str, viewport: dict, movil: bool):
    ctx = browser.new_context(viewport=viewport, device_scale_factor=2 if not movil else 3, is_mobile=movil,
                              has_touch=movil, locale="es-ES", reduced_motion="reduce",
                              user_agent=None if not movil else
                              "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 "
                              "(KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")
    page = ctx.new_page()
    try:
        page.goto(url, wait_until="networkidle", timeout=45000)
    except Exception:  # webs con conexiones abiertas: basta con que haya cargado el documento
        page.wait_for_timeout(3000)
    page.evaluate(OCULTAR_COOKIES)
    _cerrar_avisos(page)
    _recorrer(page)
    page.evaluate(OCULTAR_COOKIES)
    _cerrar_avisos(page)
    return ctx, page


CERRAR_AVISOS = r"""
(() => {
  const re = /^(×|✕|x|cerrar|close|entendido|¡entendido!|ok|aceptar|got it|dismiss|continuar|ahora no|no, gracias)$/i;
  const dialogos = [...document.querySelectorAll('[role=dialog], [role=alertdialog], [aria-modal=true], dialog[open]')];
  let n = 0;
  for (const d of dialogos) {
    const b = [...d.querySelectorAll('button, [role=button], a')].find(e =>
      re.test((e.innerText || '').trim()) || /cerrar|close/i.test(e.getAttribute('aria-label') || ''));
    if (b) { b.click(); n++; }
  }
  return n;
})();
"""

OCULTAR_AVISOS = r"""
(() => {
  for (const d of document.querySelectorAll('[role=dialog], [role=alertdialog], [aria-modal=true], dialog[open]')) {
    const r = d.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) d.style.setProperty('display', 'none', 'important');
  }
  // fondos oscurecidos que cubren toda la pantalla
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (cs.position === 'fixed' && r.width >= innerWidth * 0.95 && r.height >= innerHeight * 0.95 &&
        !el.querySelector('main, h1') && (parseFloat(cs.opacity) < 1 || /rgba|blur/.test(cs.backgroundColor + cs.backdropFilter)))
      el.style.setProperty('display', 'none', 'important');
  }
  document.documentElement.style.overflow = 'auto';
  document.body.style.overflow = 'auto';
})();
"""


def _cerrar_avisos(page) -> None:
    """Cierra modales de novedades o bienvenida que taparían las capturas."""
    try:
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)
        if page.evaluate(CERRAR_AVISOS):
            page.wait_for_timeout(700)
        page.evaluate(OCULTAR_AVISOS)
    except Exception:
        pass


def _captura(page, destino: Path, completa: bool) -> dict:
    if completa:
        alto = min(page.evaluate("document.documentElement.scrollHeight"), ALTO_MAX)
        ancho = page.viewport_size["width"]
        page.screenshot(path=str(destino), type="jpeg", quality=88, clip={"x": 0, "y": 0, "width": ancho, "height": alto},
                        full_page=True)
    else:
        page.screenshot(path=str(destino), type="jpeg", quality=90)
    from PIL import Image
    with Image.open(destino) as im:
        return {"archivo": destino.name, "ancho": im.width, "alto": im.height}


def _paleta(colores: list) -> list[str]:
    c = Counter()
    for h, peso in colores:
        c[h.lower()] += peso
    return [h for h, _ in c.most_common(8)]


def _sin_repeticion(t: str) -> str:
    """Algunas webs duplican el titular (texto visible + texto para lectores de pantalla)."""
    p = t.split()
    n = len(p) // 2
    return " ".join(p[:n]) if len(p) % 2 == 0 and n and p[:n] == p[n:] else t


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm web", description=AYUDA)
    ap.add_argument("url", help="dirección de la web del producto")
    ap.add_argument("video", help="carpeta del video (créala antes con `vm nuevo`)")
    ap.add_argument("--secciones", type=int, default=8, help="máximo de capturas de sección (por defecto 8)")
    a = ap.parse_args(argv)

    url = a.url if re.match(r"^https?://", a.url) else "https://" + a.url
    video = ruta_video(a.video)
    out = video / "fuente_web"
    out.mkdir(parents=True, exist_ok=True)
    from playwright.sync_api import sync_playwright
    from vmlib import config

    capturas = []
    with sync_playwright() as pw:
        canal = config()["render"].get("navegador", "chrome")
        browser = pw.chromium.launch(channel=canal, headless=True)
        try:
            ctx, page = _abrir(browser, url, ESCRITORIO, movil=False)
            datos = page.evaluate(EXTRAER)
            capturas.append(_captura(page, out / "escritorio_hero.jpg", False))
            capturas.append(_captura(page, out / "escritorio_completa.jpg", True))
            if datos.get("logo"):
                l = datos["logo"]
                try:
                    pad = 6
                    page.screenshot(path=str(out / "logo.png"), omit_background=True, clip={
                        "x": max(l["x"] - pad, 0), "y": max(l["y"] - pad, 0),
                        "width": l["ancho"] + 2 * pad, "height": l["alto"] + 2 * pad}, full_page=True)
                    capturas.append({"archivo": "logo.png", "ancho": None, "alto": None})
                except Exception as exc:  # noqa: BLE001
                    aviso(f"No pude recortar el logo: {exc}")
            n = 0
            for s in datos.get("secciones", []):
                if n >= a.secciones:
                    break
                n += 1
                nombre = f"seccion_{n:02d}.jpg"
                try:
                    page.screenshot(path=str(out / nombre), type="jpeg", quality=88, full_page=True, clip={
                        "x": 0, "y": s["y"], "width": ESCRITORIO["width"], "height": min(s["alto"], 1800)})
                    from PIL import Image
                    with Image.open(out / nombre) as im:
                        capturas.append({"archivo": nombre, "ancho": im.width, "alto": im.height, "titulo": s["titulo"]})
                except Exception as exc:  # noqa: BLE001
                    aviso(f"Sección «{s['titulo'][:40]}»: {exc}")
            if datos.get("icono"):
                try:
                    r = page.request.get(datos["icono"], timeout=15000)
                    ext = Path(urlparse(datos["icono"]).path).suffix.lower() or ".png"
                    if r.ok and ext in (".png", ".svg", ".ico", ".jpg", ".webp"):
                        (out / f"icono{ext}").write_bytes(r.body())
                        datos["icono_archivo"] = f"icono{ext}"
                except Exception:  # noqa: BLE001
                    pass
            ctx.close()
            ctx, page = _abrir(browser, url, MOVIL, movil=True)
            capturas.append(_captura(page, out / "movil_hero.jpg", False))
            capturas.append(_captura(page, out / "movil_completa.jpg", True))
            ctx.close()
        finally:
            browser.close()

    marca = {
        "url": url, "dominio": urlparse(url).netloc.replace("www.", ""),
        "nombre": datos.get("sitio") or (datos.get("titulo") or "").split("|")[0].split("–")[0].split(" - ")[0].strip(),
        "titulo": datos.get("titulo"), "descripcion": datos.get("descripcion"), "idioma": datos.get("idioma"),
        "paleta": _paleta(datos.get("colores", [])), "fuentes_web": datos.get("fuentes"),
        "titular": [_sin_repeticion(t) for t in datos.get("h1") or []], "subtitulos": datos.get("h2"), "destacados": datos.get("h3"),
        "parrafos": datos.get("parrafos"), "ctas": datos.get("ctas"), "precios": datos.get("precios"),
        "navegacion": datos.get("navegacion"), "og_imagen": urljoin(url, datos["og_imagen"]) if datos.get("og_imagen") else None,
        "logo": "logo.png" if (out / "logo.png").exists() else None, "icono": datos.get("icono_archivo"),
        "capturas": capturas,
    }
    escribir_json(out / "marca.json", marca)
    lineas = [f"# {marca['nombre']} ({marca['dominio']})", "", f"**Descripción:** {marca['descripcion'] or '—'}", "",
              "**Titular:** " + " / ".join(marca["titular"] or ["—"]), "",
              "## Secciones (h2)", *[f"- {t}" for t in marca["subtitulos"] or []], "",
              "## Destacados (h3)", *[f"- {t}" for t in marca["destacados"] or []], "",
              "## Párrafos clave", *[f"- {t}" for t in marca["parrafos"] or []], "",
              "## Llamados a la acción", *[f"- {t}" for t in marca["ctas"] or []], "",
              f"**Precios vistos:** {', '.join(marca['precios']) or '—'}", "",
              f"**Paleta:** {', '.join(marca['paleta'])} · **Fuentes de la web:** {marca['fuentes_web']}", "",
              "## Capturas", *[f"- `{c['archivo']}`" + (f" — {c['titulo']}" if c.get("titulo") else "")
                                for c in capturas]]
    (out / "textos.md").write_text("\n".join(lineas) + "\n", encoding="utf-8")
    info(f"{marca['nombre']}: {len(capturas)} capturas, {len(marca['subtitulos'] or [])} secciones, "
         f"paleta {', '.join(marca['paleta'][:5])}, logo {'sí' if marca['logo'] else 'no'} -> {out}")
    info("Lee fuente_web/textos.md para el guion; las capturas se muestran con motor/vm-mockup.js.")
    return 0
