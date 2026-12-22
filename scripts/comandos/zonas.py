"""zonas: mide en el navegador textos y elementos [data-importante]: zona segura, solapes y centrado."""
from __future__ import annotations

import argparse
from concurrent.futures import ProcessPoolExecutor
import io
import re
import statistics
import time
import unicodedata

import numpy as np
from PIL import Image

from vmlib import aviso, cache_render, leer_json, config, escribir_json, info, instrucciones, ruta_video, tiempos
from vmlib.formato import es_vertical
from vmlib.navegador import ANCHO, ALTO, ErrorEscena, Navegador, html_escenas
from vmlib.zonas import fuera_de_zona, rect_seguro

AYUDA = ("Mide textos y elementos data-importante de cada escena: zona segura, solapes (cajas y fondo recargado) "
         "y centrado -> revision/zonas_dom.json")

PORCENTAJES = (0.10, 0.30, 0.50, 0.70, 0.90)
MARGEN_SUBTITULOS = 110
OPACIDAD_MINIMA = 0.05

# ---- umbrales (calibrados con el video «un día en Venus», ver informe de la herramienta)
CENTRO_X = ANCHO / 2            # 540: centro del lienzo (contratos §5.4)
DESPLAZAMIENTO_MAX = 50         # px de desvío sistemático del centro del contenido que se avisa
ANCHO_MAX_TEXTO = 700           # px: ancho máximo de un bloque de texto (x de 190 a 890)
TOLERANCIA_ANCHO = 2            # px de tolerancia sobre 700 (redondeos de subpíxel)
SOLAPE_MIN = 0.12               # área de intersección / área de la caja menor (cajas de tinta)
SOLAPE_LADO_MIN = 6             # px: la intersección debe medir al menos esto en x y en y
TINTA_ALTO = 0.78               # la caja de tinta de una línea mide ~0,78 em de alto (centrada)
ESCALA_FONDO = 0.5              # los fotogramas de comparación se capturan a media resolución
BORDE_MIN = 24                  # variación de luminancia entre píxeles vecinos (0-255) que cuenta como borde
RADIO_DILATAR = 4               # px (a media resolución) alrededor de cada glifo donde se mide el fondo
FONDO_BORDES_MIN = 0.010        # fracción de píxeles-borde bajo/alrededor del texto que marca «fondo recargado»
MAX_TEXTOS_FONDO = 40           # textos evaluados por instante (importantes y más grandes primero)
MAX_ITEMS_PARES = 80            # elementos por instante que se comparan entre sí

# Corre en la página: devuelve [{tipo, id, cadena, selector, texto, importante, fs, bloque, x, y, w, h}].
# Un texto genera un elemento por línea visual (getClientRects). `cadena` = ids del elemento y sus ancestros.
JS_MEDIR = r"""
(minOp) => {
  const lienzo = document.getElementById('lienzo') || document.body;
  const origen = lienzo.getBoundingClientRect();
  const Z = (window.__vmz = window.__vmz || { ids: new WeakMap(), n: 0 });
  const idDe = (el) => { if (!Z.ids.has(el)) Z.ids.set(el, ++Z.n); return Z.ids.get(el); };
  const sel = (el) => {
    const partes = [];
    for (let n = el, k = 0; n && n !== lienzo && n.nodeType === 1 && k < 3; n = n.parentElement, k++) {
      let s = n.tagName.toLowerCase();
      if (n.id) s += '#' + n.id;
      else if (n.classList && n.classList.length) s += '.' + n.classList[0];
      partes.unshift(s);
    }
    return partes.join(' > ');
  };
  const cadena = (el) => {
    const c = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) c.push(idDe(n));
    return c;
  };
  const opacidad = (el) => {
    let o = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
      o *= parseFloat(cs.opacity);
    }
    return o;
  };
  const bloqueDe = (el) => {
    for (let n = el; n && n !== lienzo; n = n.parentElement) {
      if (n.nodeType === 1 && !getComputedStyle(n).display.startsWith('inline')) return n;
    }
    return lienzo;
  };
  const dentro = (r) => r.width > 0 && r.height > 0 && r.right > origen.left && r.left < origen.right &&
                        r.bottom > origen.top && r.top < origen.bottom;
  const salida = [];
  const agregar = (tipo, el, texto, r, extra) => {
    if (!dentro(r) || opacidad(el) <= minOp) return;
    const rol = el.closest('[data-importante],[data-vm-subtitulos],[data-sin-lectura],[data-decorativo]');
    if (rol && !rol.matches('[data-importante],[data-vm-subtitulos]')) return;
    const cs = getComputedStyle(el);
    salida.push(Object.assign({ tipo, id: idDe(el), cadena: cadena(el), selector: sel(el),
                  texto: texto.replace(/\s+/g, ' ').trim(), importante: !!el.closest('[data-importante],[data-vm-subtitulos]'),
                  fs: parseFloat(cs.fontSize) || 0,
                  x: r.left - origen.left, y: r.top - origen.top, w: r.width, h: r.height }, extra || {}));
  };
  const rec = document.createTreeWalker(lienzo, NodeFilter.SHOW_TEXT);
  for (let nodo; (nodo = rec.nextNode());) {
    const el = nodo.parentElement;
    if (!el || !nodo.textContent.trim() || el.closest('script,style,[data-vm-overlay]')) continue;
    // Marca el elemento para poder ocultar su texto al medir el fondo (ver JS_OCULTAR).
    const cs = getComputedStyle(el);
    el.setAttribute('data-vm-texto', (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text') ? 'clip' : '1');
    const rango = document.createRange();
    rango.selectNodeContents(nodo);
    const bloque = idDe(bloqueDe(el));
    for (const r of rango.getClientRects()) {
      if (r.width < 0.5 || r.height < 0.5) continue;
      agregar('texto', el, nodo.textContent, r, { bloque });
    }
  }
  for (const el of lienzo.querySelectorAll('[data-importante]')) {
    if (el.textContent.trim()) continue; // El texto ya tiene su propia caja de tinta.
    agregar('importante', el, el.textContent || el.getAttribute('aria-label') || '', el.getBoundingClientRect());
  }
  return salida;
}
"""

# ---- tiempo de lectura: cada texto debe quedar quieto y visible lo que tarda en leerse
PASO_LECTURA = 0.2              # s entre muestras
FS_LECTURA_MIN = 64             # px: por debajo de esto el texto es textura (interfaz, rótulos de fondo) y no se mide
OPACIDAD_LECTURA = 0.5          # un texto cuenta como legible desde esta opacidad
LECTURA_BASE_S = 0.3            # tiempo para fijar la vista en el texto
LECTURA_POR_PALABRA_S = 0.3     # lectura en móvil con la atención repartida con la imagen
LECTURA_MIN_S = 0.6
PRESUPUESTO_LECTURA_S = 20     # s por escena; una escena 3D pesada que lo supere se deja sin medir

# Corre en la página: textos legibles en este instante -> [{selector, texto}]. Un elemento = sus nodos
# de texto directos. Se omiten los marcados con data-sin-lectura (texto que no se pretende leer entero).
JS_LECTURA = r"""
([minOp, minFs]) => {
  const lienzo = document.getElementById('lienzo') || document.body;
  const origen = lienzo.getBoundingClientRect();
  const sel = (el) => {
    const partes = [];
    for (let n = el, k = 0; n && n !== lienzo && n.nodeType === 1 && k < 3; n = n.parentElement, k++) {
      let s = n.tagName.toLowerCase();
      if (n.id) s += '#' + n.id;
      else if (n.classList && n.classList.length) s += '.' + n.classList[0];
      partes.unshift(s);
    }
    return partes.join(' > ');
  };
  const opacidad = (el) => {
    let o = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
      o *= parseFloat(cs.opacity);
    }
    return o;
  };
  const porEl = new Map();
  const rec = document.createTreeWalker(lienzo, NodeFilter.SHOW_TEXT);
  for (let nodo; (nodo = rec.nextNode());) {
    const el = nodo.parentElement;
    if (!el || !nodo.textContent.trim() || el.closest('script,style,[data-vm-overlay]') || el.closest('[data-sin-lectura],[data-decorativo],[data-importante]')?.matches('[data-sin-lectura],[data-decorativo]')) continue;
    porEl.set(el, (porEl.get(el) || '') + ' ' + nodo.textContent);
  }
  const salida = [];
  for (const [el, texto] of porEl) {
    const fs = parseFloat(getComputedStyle(el).fontSize) || 0;
    if (fs < minFs && !el.closest('[data-importante]')) continue;
    const rango = document.createRange();
    rango.selectNodeContents(el);
    const r = rango.getBoundingClientRect();
    if (minOp < 0) { salida.push({ selector: sel(el), texto: texto.replace(/\s+/g, ' ').trim() }); continue; }
    if (r.width < 1 || r.height < 1) continue;
    const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
    if (cx < origen.left || cx > origen.right || cy < origen.top || cy > origen.bottom) continue;
    if (opacidad(el) < minOp) continue;
    salida.push({ selector: sel(el), texto: texto.replace(/\s+/g, ' ').trim() });
  }
  return salida;
}
"""

# Activa o desactiva una hoja de estilo que deja el texto transparente (sin alterar el diseño).
JS_OCULTAR = r"""
(oculto) => {
  let st = document.getElementById('vm-oculta-texto');
  if (!st) {
    st = document.createElement('style');
    st.id = 'vm-oculta-texto';
    st.textContent = '[data-vm-texto]{-webkit-text-fill-color:transparent !important;-webkit-text-stroke-color:transparent !important;' +
      'text-shadow:none !important;text-decoration-color:transparent !important;caret-color:transparent !important}' +
      '[data-vm-texto=clip]{background:none !important}' +
      'svg text,svg tspan{fill:transparent !important;stroke:none !important}';
    document.head.appendChild(st);
  }
  st.media = oculto ? 'all' : 'not all';
}
"""


# ----------------------------------------------------------------------------- zona segura (sin cambios)
def clasificar(caja: dict, franja: tuple[float, float] | None) -> dict:
    """Devuelve las claves de problema de una caja ({} si no hay ninguno)."""
    x, y, w, h = caja["x"], caja["y"], caja["w"], caja["h"]
    res = {}
    lados = fuera_de_zona(x, y, w, h, margen=1)
    if lados:
        res["fuera_de"] = lados
    cortes = [n for n, c in (("izquierda", x < -1), ("derecha", x + w > ANCHO + 1),
                             ("superior", y < -1), ("inferior", y + h > ALTO + 1)) if c]
    if cortes:
        res["cortado_por"] = cortes
    if franja is not None and y < franja[1] and y + h > franja[0]:
        res["invade_subtitulos"] = True
    return res


# ----------------------------------------------------------------------------- solapes entre cajas
def _recortar(texto: str, n: int = 60) -> str:
    return texto if len(texto) <= n else texto[:n - 1] + "…"


def _es_cifra(texto: str) -> bool:
    return bool(re.search(r"\d", texto))


def tiempo_lectura(texto: str) -> float:
    """Segundos que un texto debe quedar visible para alcanzar a leerlo (0 si no tiene palabras)."""
    palabras = len(re.findall(r"\w+", texto))
    return max(LECTURA_MIN_S, LECTURA_BASE_S + LECTURA_POR_PALABRA_S * palabras) if palabras else 0.0


def _normalizar(texto: str) -> list[str]:
    plano = unicodedata.normalize("NFD", texto.lower())
    return re.findall(r"[a-z0-9]+", "".join(c for c in plano if unicodedata.category(c) != "Mn"))


def _lo_dice_la_voz(texto: str, narracion: list[str]) -> bool:
    """True si el texto repite, palabra por palabra y seguidas, algo que la voz dice en la escena."""
    w = _normalizar(texto)
    return bool(w) and any(narracion[i:i + len(w)] == w for i in range(len(narracion) - len(w) + 1))


def textos_breves(pag, ide: str, dur: float, narracion: list[str] | None = None) -> list[dict]:
    """Recorre la escena cada PASO_LECTURA y devuelve los textos que no duran lo que tarda leerlos.

    Lo que la voz dice a la vez (subtítulos dibujados en la escena, palabras de refuerzo) se oye
    además de leerse y no se mide: el tiempo de lectura importa en el texto que la voz no pronuncia.

    Un contador (texto con cifras) se sigue por su elemento aunque el número cambie; el resto, por
    elemento y texto. Cuenta el tramo continuo más largo en que el texto está legible.
    """
    narracion = narracion or []
    pag.seek(0.0)
    inventario = pag.medir(JS_LECTURA, [-1, FS_LECTURA_MIN])
    if not any(tiempo_lectura(it["texto"]) and not _lo_dice_la_voz(it["texto"], narracion) for it in inventario):
        if inventario or dur < 1:
            return []  # sin texto propio que medir (o todo lo dice la voz)
        # Escena sin texto en t = 0: puede crearlo después; se mira también a media escena.
        pag.seek(round(dur / 2, 3))
        if not pag.medir(JS_LECTURA, [-1, FS_LECTURA_MIN]):
            return []
    tramos: dict[tuple, dict] = {}
    n = max(int(dur / PASO_LECTURA) + 1, 1)
    t0 = time.perf_counter()
    for k in range(n):
        if time.perf_counter() - t0 > PRESUPUESTO_LECTURA_S:
            aviso(f"{ide}: la escena es lenta de recorrer; no se midió el tiempo de lectura de sus textos")
            return []
        t = round(min(k * PASO_LECTURA, max(dur - 1e-3, 0.0)), 3)
        pag.seek(t)
        vistos = set()
        for it in pag.medir(JS_LECTURA, [OPACIDAD_LECTURA, FS_LECTURA_MIN]):
            clave = (it["selector"], "#" if _es_cifra(it["texto"]) else it["texto"])
            if clave in vistos:
                continue
            vistos.add(clave)
            d = tramos.setdefault(clave, {"texto": it["texto"], "ini": None, "ult": None, "mejor": 0.0, "t": t})
            if len(it["texto"]) > len(d["texto"]):
                d["texto"] = it["texto"]
            if d["ult"] is None or k - d["ult"] > 1:
                d["ini"] = k
            d["ult"] = k
            largo = (k - d["ini"] + 1) * PASO_LECTURA
            if largo > d["mejor"]:
                d["mejor"], d["t"] = largo, round(d["ini"] * PASO_LECTURA, 2)
    breves = []
    for (selector, _), d in tramos.items():
        necesario = tiempo_lectura(d["texto"])
        visible = min(d["mejor"], dur)
        if necesario and visible < necesario - PASO_LECTURA / 2 and not _lo_dice_la_voz(d["texto"], narracion):
            breves.append({"escena": ide, "t": d["t"], "texto": _recortar(d["texto"]), "selector": selector,
                           "visible_s": round(visible, 2), "necesario_s": round(necesario, 2)})
    return breves


def _caja_tinta(c: dict) -> tuple[float, float, float, float]:
    """(x0, y0, x1, y1) de la tinta: la caja de una línea de texto incluye aire arriba y abajo."""
    if c["tipo"] != "texto" or not c["fs"]:
        return c["x"], c["y"], c["x"] + c["w"], c["y"] + c["h"]
    h = min(c["h"], TINTA_ALTO * c["fs"])
    y0 = c["y"] + (c["h"] - h) / 2
    return c["x"], y0, c["x"] + c["w"], y0 + h


def _relacionados(a: dict, b: dict) -> bool:
    """Mismo elemento, o uno contiene al otro (tarjeta con su rótulo, botón con su texto)."""
    return a["id"] in b["cadena"] or b["id"] in a["cadena"]


def solapes_de_cajas(cajas: list[dict]) -> list[dict]:
    """Pares de textos (o texto + importante sin texto) cuyas cajas de tinta se cruzan de forma significativa."""
    ids_con_texto = {i for c in cajas if c["tipo"] == "texto" for i in c["cadena"]}
    items = [c for c in cajas if c["tipo"] == "texto" or c["id"] not in ids_con_texto]
    items.sort(key=lambda c: -c["w"] * c["h"])
    items = items[:MAX_ITEMS_PARES]
    res = []
    for i, a in enumerate(items):
        ax0, ay0, ax1, ay1 = _caja_tinta(a)
        for b in items[i + 1:]:
            if a["tipo"] == "importante" and b["tipo"] == "importante":
                continue
            if _relacionados(a, b):
                continue
            bx0, by0, bx1, by1 = _caja_tinta(b)
            ix, iy = min(ax1, bx1) - max(ax0, bx0), min(ay1, by1) - max(ay0, by0)
            if ix < SOLAPE_LADO_MIN or iy < SOLAPE_LADO_MIN:
                continue
            menor = min((ax1 - ax0) * (ay1 - ay0), (bx1 - bx0) * (by1 - by0))
            frac = ix * iy / menor if menor > 0 else 0
            if frac >= SOLAPE_MIN:
                res.append({"a": a, "b": b, "severidad": frac})
    return res


# ----------------------------------------------------------------------------- texto sobre fondo recargado
def _a_matriz(png: bytes) -> np.ndarray:
    return np.asarray(Image.open(io.BytesIO(png)).convert("RGB"), dtype=np.float32)


def _dilatar(m: np.ndarray, r: int) -> np.ndarray:
    """Dilatación cuadrada de una máscara booleana (sin scipy)."""
    out = m.copy()
    for eje in (0, 1):
        base = out.copy()
        for d in range(1, r + 1):
            for s in (d, -d):
                desp = np.roll(base, s, axis=eje)
                if eje == 0:
                    if s > 0:
                        desp[:s] = False
                    else:
                        desp[s:] = False
                else:
                    if s > 0:
                        desp[:, :s] = False
                    else:
                        desp[:, s:] = False
                out |= desp
    return out


def medir_fondo(con: np.ndarray, sin: np.ndarray, caja: dict) -> dict | None:
    """Estructura que hay detrás de un texto.

    `con` y `sin` son el fotograma normal y el mismo con TODO el texto transparente. La zona evaluada es la
    de los glifos (diferencia entre ambos) dilatada unos píxeles, dentro de la caja del texto. Devuelve
    {bordes, contraste, area}: `bordes` = fracción de píxeles de esa zona que están sobre un borde del fondo
    (cambio brusco de luminancia entre vecinos); un degradado suave o un patrón tenue no los produce.
    """
    f = ESCALA_FONDO
    pad = RADIO_DILATAR + 1
    x0, y0 = max(int(caja["x"] * f) - pad, 0), max(int(caja["y"] * f) - pad, 0)
    x1, y1 = min(int((caja["x"] + caja["w"]) * f) + pad + 1, con.shape[1]), \
        min(int((caja["y"] + caja["h"]) * f) + pad + 1, con.shape[0])
    if x1 - x0 < 3 or y1 - y0 < 3:
        return None
    c, s = con[y0:y1, x0:x1], sin[y0:y1, x0:x1]
    glifos = np.abs(c - s).max(axis=2) > 10
    # Solo los glifos que caen dentro de la caja de ESTE texto (no los de otro texto que la cruce).
    zona = _dilatar(glifos, RADIO_DILATAR)
    area = int(zona.sum())
    if area < 30:
        return None
    lum = s @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    gx = np.abs(np.diff(lum, axis=1, prepend=lum[:, :1]))
    gy = np.abs(np.diff(lum, axis=0, prepend=lum[:1, :]))
    borde = np.maximum(gx, gy) > BORDE_MIN
    mediana = float(np.median(lum[zona]))
    contraste = float((np.abs(lum[zona] - mediana) > 60).mean())
    return {"bordes": float(borde[zona].mean()), "contraste": contraste, "area": area}


# ----------------------------------------------------------------------------- centrado
def _envolvente(cajas: list[dict]) -> tuple[float, float] | None:
    """(x_min, x_max) recortado al lienzo de un conjunto de cajas."""
    if not cajas:
        return None
    x0 = max(min(c["x"] for c in cajas), 0)
    x1 = min(max(c["x"] + c["w"] for c in cajas), ANCHO)
    return (x0, x1) if x1 > x0 else None


def bloques_de_texto(cajas: list[dict]) -> list[dict]:
    """Une las líneas de cada bloque (elemento de bloque que contiene el texto): {texto, x0, x1}."""
    por_bloque: dict[int, list[dict]] = {}
    for c in cajas:
        if c["tipo"] == "texto":
            por_bloque.setdefault(c["bloque"], []).append(c)
    res = []
    for lineas in por_bloque.values():
        x0, x1 = min(c["x"] for c in lineas), max(c["x"] + c["w"] for c in lineas)
        res.append({"texto": " ".join(c["texto"] for c in lineas), "selector": lineas[0]["selector"],
                    "x0": x0, "x1": x1})
    return res


def resumen_centrado(muestras: list[dict]) -> dict:
    """Por grupo («texto», «importante») centro medio, mediana y desvío respecto de 540 sobre los instantes."""
    out: dict = {"instantes": len(muestras)}
    for grupo in ("texto", "importante"):
        centros = [m[grupo]["centro"] for m in muestras if m.get(grupo)]
        if not centros:
            out[grupo] = None
            continue
        med = statistics.median(centros)
        d_med = med - CENTRO_X
        mismos = sum(1 for c in centros if (c - CENTRO_X) * d_med > 0 and abs(c - CENTRO_X) > DESPLAZAMIENTO_MAX)
        out[grupo] = {
            "centro_medio": round(statistics.fmean(centros), 1),
            "centro_mediana": round(med, 1),
            "desviacion_media": round(statistics.fmean(centros) - CENTRO_X, 1),
            "desviacion_mediana": round(d_med, 1),
            "centro_min": round(min(centros), 1), "centro_max": round(max(centros), 1),
            "instantes_desplazados": mismos, "instantes_medidos": len(centros),
            "desplazamiento_sistematico": abs(d_med) > DESPLAZAMIENTO_MAX and mismos >= (len(centros) + 1) // 2,
        }
    return out


# ----------------------------------------------------------------------------- medición por escena
LENTA_S = 20   # s que puede tomar una escena antes de avisar


def medir_escena(nav: Navegador, ide: str, html, op: dict) -> dict:
    """Mide una escena en los instantes de PORCENTAJES. `op`: opciones serializables (viajan a otros procesos)."""
    t0 = time.perf_counter()
    hallazgos, solapes, anchos, lectura, medidas, textos_fondo, centrado = [], [], [], [], 0, 0, None
    pag = nav.abrir(html)
    dur = op["duraciones"].get(ide, pag.duracion)
    muestras = []
    for pct in PORCENTAJES:
        t = round(dur * pct, 3)
        pag.seek(t)
        cajas = pag.medir(JS_MEDIR, OPACIDAD_MINIMA)
        if op["rapido"]:
            cajas = [c for c in cajas if c["importante"] or c["fs"] >= 48]
        # --- zona segura
        for caja in cajas:
            medidas += 1
            prob = clasificar(caja, op["franja"])
            if not prob:
                continue
            hallazgos.append({
                "escena": ide, "t": t, "tipo": caja["tipo"], "selector": caja["selector"],
                "texto": _recortar(caja["texto"]),
                "caja": {k: round(caja[k], 1) for k in ("x", "y", "w", "h")},
                "fuera_de": prob.get("fuera_de", []),
                "cortado_por": prob.get("cortado_por", []),
                "invade_subtitulos": prob.get("invade_subtitulos", False),
                "importante": caja["importante"],
            })
        # --- solapes entre cajas (solo geometría: también en modo rápido, entre textos)
        for par in solapes_de_cajas([c for c in cajas if c["tipo"] == "texto"] if op["rapido"] else cajas):
            p, q = par["a"], par["b"]
            solapes.append({
                "escena": ide, "t": t, "tipo": "cajas", "severidad": round(par["severidad"], 3),
                "cifra": _es_cifra(p["texto"]) or _es_cifra(q["texto"]),
                "importante": p["importante"] or q["importante"],
                "textos": [_recortar(p["texto"]), _recortar(q["texto"])],
                "selectores": [p["selector"], q["selector"]],
                "cajas": [{k: round(c[k], 1) for k in ("x", "y", "w", "h")} for c in (p, q)],
            })
        if op["rapido"]:
            continue
        # --- texto sobre fondo recargado: fotograma normal vs. el mismo sin texto
        textos = [c for c in cajas if c["tipo"] == "texto" and c["w"] * c["h"] > 100]
        if textos:
            textos.sort(key=lambda c: (not c["importante"], -c["w"] * c["h"]))
            textos = textos[:MAX_TEXTOS_FONDO]
            con = _a_matriz(pag.capturar(escala=ESCALA_FONDO))
            pag.medir(JS_OCULTAR, True)
            sin = _a_matriz(pag.capturar(escala=ESCALA_FONDO))
            pag.medir(JS_OCULTAR, False)
            for c in textos:
                m = medir_fondo(con, sin, c)
                textos_fondo += 1
                if op["diagnostico"] and m:
                    print(f"   [diag] {ide} t={t:g} \"{_recortar(c['texto'], 28)}\" bordes={m['bordes']:.3f} "
                          f"contraste={m['contraste']:.3f} area={m['area']}")
                if m and m["bordes"] >= FONDO_BORDES_MIN:
                    solapes.append({
                        "escena": ide, "t": t, "tipo": "fondo_recargado",
                        "severidad": round(m["bordes"], 3), "cifra": _es_cifra(c["texto"]),
                        "importante": c["importante"], "textos": [_recortar(c["texto"])],
                        "selectores": [c["selector"]],
                        "cajas": [{k: round(c[k], 1) for k in ("x", "y", "w", "h")}],
                        "contraste_fondo": round(m["contraste"], 3),
                    })
        # --- centrado
        imp = [c for c in cajas if c["importante"] and (c["tipo"] == "texto" or c["id"] not in
                                                         {i for k in cajas if k["tipo"] == "texto" for i in k["cadena"]})]
        env_t, env_i = _envolvente([c for c in cajas if c["tipo"] == "texto"]), _envolvente(imp)
        muestras.append({
            "t": t,
            "texto": {"centro": (env_t[0] + env_t[1]) / 2, "x0": env_t[0], "x1": env_t[1]} if env_t else None,
            "importante": {"centro": (env_i[0] + env_i[1]) / 2} if env_i else None})
        for b in bloques_de_texto(cajas):
            if b["x1"] - b["x0"] > ANCHO_MAX_TEXTO + TOLERANCIA_ANCHO:
                anchos.append({"escena": ide, "t": t, "texto": _recortar(b["texto"]),
                               "selector": b["selector"], "ancho": round(b["x1"] - b["x0"], 1),
                               "x_min": round(b["x0"], 1), "x_max": round(b["x1"], 1)})
    if muestras:
        centrado = resumen_centrado(muestras)
    if not op["sin_lectura"]:
        lectura.extend(textos_breves(pag, ide, dur, op["narraciones"].get(ide)))
    pag.comprobar()
    pag.page.close()
    return {"escena": ide, "medidas": medidas, "hallazgos": hallazgos, "solapes": solapes, "anchos": anchos,
            "lectura": lectura, "textos_fondo": textos_fondo, "centrado": centrado,
            "segundos": round(time.perf_counter() - t0, 1)}


def _medir_lote(lote: list, op: dict) -> list[dict]:
    """Un proceso con su propio navegador. El contexto se renueva por escena para liberar la memoria de la GPU."""
    salida = []
    with Navegador() as nav:
        for k, (ide, html) in enumerate(lote):
            if k:
                nav.reiniciar_contexto()
            salida.append(medir_escena(nav, ide, html, op))
    return salida


def medir_escenas(pendientes: list, op: dict) -> list[dict]:
    from comandos.render import procesos_disponibles
    n = 1 if op["diagnostico"] else min(procesos_disponibles(4, True), (len(pendientes) + 1) // 2)
    if n <= 1:
        return _medir_lote(pendientes, op) if pendientes else []
    with ProcessPoolExecutor(max_workers=n) as pool:
        futuros = [pool.submit(_medir_lote, pendientes[k::n], op) for k in range(n)]
        return [r for f in futuros for r in f.result()]


# ----------------------------------------------------------------------------- principal
def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm zonas", description=AYUDA)
    ap.add_argument("video", help="carpeta del video (o su nombre dentro de videos/)")
    ap.add_argument("--escena", help="solo esta escena (número)")
    ap.add_argument("--diagnostico", action="store_true",
                    help="imprime las medidas de fondo de cada texto (para calibrar el umbral)")
    ap.add_argument("--sin-lectura", action="store_true", dest="sin_lectura",
                    help="omite la medición del tiempo de lectura de los textos (más rápido)")
    ap.add_argument("--rapido", action="store_true", help="solo geometría de textos y detalles, sin capturas ni juicio visual")
    a = ap.parse_args(argv)
    if a.rapido:
        a.sin_lectura = True

    video = ruta_video(a.video)
    if not es_vertical(video):
        info("Formato 16:9: las zonas seguras de las apps verticales no aplican; no se mide nada.")
        return 0
    from vmlib import manim_escena
    escenas = manim_escena.html_sin_manim(video, a.escena)  # las escenas Manim no tienen DOM: se omiten
    if not escenas:
        info("Sin escenas HTML que medir (las escenas Manim se omiten).")
        return 0
    try:
        sub = instrucciones(video).get("subtitulos", {})
    except FileNotFoundError:
        sub = {}
    pos_y = sub.get("posicion_y", config()["subtitulos"]["posicion_y"])
    # Con subtítulos dibujados en la escena (subtitulos.activo = false) no se quema nada encima:
    # no hay franja que reservar, y esos subtítulos se miden como cualquier otro texto.
    franja_reservada = sub.get("activo", True) is not False
    franja = ((pos_y - MARGEN_SUBTITULOS, pos_y + MARGEN_SUBTITULOS) if franja_reservada
              else None)
    duraciones, narraciones = {}, {}
    try:
        duraciones = {e["id"]: e["duracion"] for e in tiempos(video)["escenas"]}
        narraciones = {e["id"]: _normalizar(" ".join(w["texto"] for w in e.get("palabras", [])))
                       for e in tiempos(video)["escenas"]}
    except FileNotFoundError:
        pass

    inicio = time.perf_counter()
    hallazgos, solapes, anchos, medidas, textos_fondo = [], [], [], 0, 0
    lectura: list[dict] = []
    centrado: dict[str, dict] = {}
    firmas = cache_render.firmas_zonas(video)
    op = {"rapido": a.rapido, "diagnostico": a.diagnostico, "sin_lectura": a.sin_lectura, "franja": franja,
          "duraciones": duraciones, "narraciones": narraciones}
    listas, pendientes = {}, []
    for ide, html in escenas:
        cache = video / "revision" / "zonas" / (ide + ".rapido.json")
        anterior = {}
        if a.rapido and cache.is_file():
            try:
                anterior = leer_json(cache)
            except (OSError, ValueError):
                pass
        if ide in firmas and anterior.get("firma") == firmas[ide] and "solapes" in anterior:
            listas[ide] = anterior
        else:
            pendientes.append((ide, html))
    reutilizadas = len(listas)
    try:
        nuevas = medir_escenas(pendientes, op)
    except ErrorEscena as exc:
        print(f"[vm][error] {exc}")
        return 1
    for r in nuevas:
        ide = r["escena"]
        listas[ide] = r
        if r["segundos"] > LENTA_S:
            aviso(f"{ide}: medirla tomó {r['segundos']:.0f} s (escena pesada de dibujar)")
        if a.rapido and ide in firmas:
            escribir_json(video / "revision" / "zonas" / (ide + ".rapido.json"),
                          {"firma": firmas[ide], **{k: r[k] for k in ("medidas", "hallazgos", "solapes")}})
    for ide, _ in escenas:
        r = listas[ide]
        medidas += r["medidas"]
        hallazgos += r["hallazgos"]
        solapes += r["solapes"]
        anchos += r.get("anchos", [])
        lectura += r.get("lectura", [])
        textos_fondo += r.get("textos_fondo", 0)
        if r.get("centrado"):
            centrado[ide] = r["centrado"]
    segundos = time.perf_counter() - inicio

    # --- avisos de centrado
    avisos_centrado = []
    for ide, c in centrado.items():
        for grupo in ("importante", "texto"):
            g = c.get(grupo)
            if g and g["desplazamiento_sistematico"]:
                lado = "izquierda" if g["desviacion_mediana"] < 0 else "derecha"
                avisos_centrado.append({
                    "escena": ide, "tipo": "desplazado", "grupo": grupo,
                    "mensaje": f"El {'contenido importante' if grupo == 'importante' else 'texto'} queda corrido "
                               f"{abs(g['desviacion_mediana']):.0f} px a la {lado} del centro del lienzo "
                               f"(centro x = {g['centro_mediana']:.0f}, debería ser {CENTRO_X:.0f})"})
                break
    for ide in dict.fromkeys(b["escena"] for b in anchos):
        peor = max((b for b in anchos if b["escena"] == ide), key=lambda b: b["ancho"])
        avisos_centrado.append({"escena": ide, "tipo": "bloque_ancho", "grupo": "texto",
                                "mensaje": f"Un bloque de texto mide {peor['ancho']:.0f} px de ancho "
                                           f"(máximo {ANCHO_MAX_TEXTO}): «{peor['texto']}»"})

    por_escena: dict[str, int] = {}
    for h in hallazgos:
        por_escena[h["escena"]] = por_escena.get(h["escena"], 0) + 1
    resumen = {
        "escenas_revisadas": len(escenas), "reutilizadas": reutilizadas,
        "instantes_por_escena": len(PORCENTAJES),
        "cajas_medidas": medidas,
        "hallazgos": len(hallazgos),
        "fuera_de_zona": sum(1 for h in hallazgos if h["fuera_de"]),
        "cortados_por_el_borde": sum(1 for h in hallazgos if h["cortado_por"]),
        "invaden_subtitulos": sum(1 for h in hallazgos if h["invade_subtitulos"]),
        "importantes_afectados": sum(1 for h in hallazgos if h["importante"]),
        "hallazgos_por_escena": por_escena,
        "solapes": len(solapes),
        "solapes_cajas": sum(1 for s in solapes if s["tipo"] == "cajas"),
        "solapes_fondo_recargado": sum(1 for s in solapes if s["tipo"] == "fondo_recargado"),
        "solapes_con_cifras": sum(1 for s in solapes if s["cifra"]),
        "escenas_con_solapes": sorted({s["escena"] for s in solapes}),
        "escenas_descentradas": sorted({v["escena"] for v in avisos_centrado if v["tipo"] == "desplazado"}),
        "bloques_anchos": len(anchos),
        "textos_evaluados_fondo": textos_fondo,
        "textos_breves": None if a.sin_lectura else len(lectura),
        "segundos": round(segundos, 1),
    }
    salida = video / "revision" / "zonas_dom.json"
    if a.escena:
        salida = salida.parent / "zonas" / (escenas[0][0] + ".json")
    escribir_json(salida, {
        "firmas": {i: firmas.get(i) for i, _ in escenas}, "rapido": a.rapido, "escenas": [ide for ide, _ in escenas],
        "rect_seguro": rect_seguro(),
        "franja_subtitulos": ({"y_min": franja[0], "y_max": franja[1], "posicion_y": pos_y, "reservada": True}
                              if franja_reservada else
                              {"reservada": False, "motivo": "subtitulos.activo = false (se dibujan en la escena)"}),
        "umbrales": {"solape_min": SOLAPE_MIN, "fondo_bordes_min": FONDO_BORDES_MIN, "borde_min_luminancia": BORDE_MIN,
                     "desplazamiento_max_px": DESPLAZAMIENTO_MAX, "ancho_max_texto_px": ANCHO_MAX_TEXTO,
                     "max_textos_fondo_por_instante": MAX_TEXTOS_FONDO},
        "resumen": resumen, "hallazgos": hallazgos,
        "solapes": solapes,
        "centrado": centrado, "avisos_centrado": avisos_centrado, "bloques_anchos": anchos,
        **({} if a.sin_lectura else {"lectura": lectura})})

    if a.rapido:
        info(f"{len(hallazgos)} observaciones de zona, {len(solapes)} solapes, {medidas} cajas, {reutilizadas} escenas en caché. Detalle en {salida}")
        return 0
    vistos: dict[tuple, list] = {}
    for h in hallazgos:
        marcas = [*(f"fuera:{l}" for l in h["fuera_de"]), *(f"cortado:{l}" for l in h["cortado_por"]),
                  *(["subtitulos"] if h["invade_subtitulos"] else [])]
        vistos.setdefault((h["escena"], h["selector"], h["texto"], tuple(marcas)), []).append(h["t"])
    for (esc, selector, texto, marcas), ts in vistos.items():
        print(f"  {esc} {selector} \"{texto}\" -> {', '.join(marcas)}  (t = {', '.join(f'{t:g}' for t in dict.fromkeys(ts))} s)")
    vs: dict[tuple, list] = {}
    for s in solapes:
        vs.setdefault((s["escena"], s["tipo"], tuple(s["textos"])), []).append(s)
    for (esc, tipo, textos), lst in vs.items():
        sev = max(x["severidad"] for x in lst)
        marca = " [CIFRA]" if any(x["cifra"] for x in lst) else ""
        ts = ", ".join(f"{t:g}" for t in dict.fromkeys(x["t"] for x in lst))
        print(f"  {esc} solape {tipo}{marca}: {' + '.join(chr(171) + t + chr(187) for t in textos)} "
              f"severidad {sev:.3f} (t = {ts} s)")
    for v in avisos_centrado:
        print(f"  {v['escena']} centrado: {v['mensaje']}")
    for b in lectura:
        print(f"  {b['escena']} lectura: «{b['texto']}» se ve {b['visible_s']:g} s y leerlo toma "
              f"{b['necesario_s']:g} s (t = {b['t']:g} s)")
    info(f"{resumen['hallazgos']} hallazgo(s): {resumen['fuera_de_zona']} fuera de zona, "
         f"{resumen['cortados_por_el_borde']} cortados, {resumen['invaden_subtitulos']} sobre subtítulos; "
         f"{resumen['solapes']} solape(s) ({resumen['solapes_cajas']} de cajas, {resumen['solapes_fondo_recargado']} "
         f"de fondo, {resumen['solapes_con_cifras']} con cifras); {len(avisos_centrado)} aviso(s) de centrado; "
         f"{len(lectura)} texto(s) breve(s) "
         f"({medidas} cajas, {segundos:.0f} s) -> {salida}")
    return 0
