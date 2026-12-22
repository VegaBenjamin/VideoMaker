"""Caché de render por escena: una clave sha1 de todo lo que puede cambiar el mp4 de una escena.

Los archivos compartidos (motor/, biblioteca/, assets/) cuentan en la versión fijada por el video (motor.lock),
no en la vigente: mejorar el motor no vence los videos ya hechos.

La clave cubre el HTML, cada archivo local que referencia (src/href y rutas relativas entre comillas),
la entrada de la escena en tiempos.json (no `tiempos.js`, que cambia entero con cualquier escena), el
`inicio` absoluto solo si la escena carga el mundo (`mundo.js` o `mundo/…`) y los parámetros de render.
Las claves viven en escenas/.render_cache.json.
"""
from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path

from . import config, escribir_json, instrucciones, leer_json
from . import manim_escena, motor_fijo
from .formato import formato as formato_video

ARCHIVO = ".render_cache.json"
_EXT = r"(?:js|mjs|css|png|jpe?g|webp|gif|svg|json|woff2?|ttf|otf|wav|mp3|mp4|glb|gltf|hdr)"
_RE_ATTR = re.compile(r"""(?:src|href)\s*=\s*["']([^"'#?]+)""", re.I)
_RE_RUTA = re.compile(r"""["'`]([^"'`\s<>()]+\.""" + _EXT + r""")(?:[?#][^"'`]*)?["'`]""", re.I)
_RAIZ = Path(__file__).resolve().parents[2]
# Recursos 3D bajo assets/ (V.materialPBR(carpeta o prefijo), entornoHDR, cargarModelo) y piezas de biblioteca/piezas/:
# rutas desde la raíz del proyecto. Las piezas de biblioteca se revisan también por dentro (texturas que cargan).
_RE_ASSETS = re.compile(r"""["'`]((?:assets/(?:texturas|hdri|modelos)|biblioteca/piezas)/[^"'`\s<>()]*)["'`]""")
_BIBLIOTECA = _RAIZ / "biblioteca"
_memo: dict[tuple[str, int, int], str] = {}


def _hash_archivo(p: Path) -> str:
    # Dos ediciones rápidas pueden compartir tamaño y fecha. Solo memorizar recursos estables del motor y catálogo.
    if not p.is_relative_to(_RAIZ / "motor") and not p.is_relative_to(_RAIZ / "assets"):
        return hashlib.sha1(p.read_bytes()).hexdigest()
    st = p.stat()
    k = (str(p), st.st_mtime_ns, st.st_size)
    if k not in _memo:
        _memo[k] = hashlib.sha1(p.read_bytes()).hexdigest()
    return _memo[k]


def archivos_referenciados(html: Path) -> list[Path]:
    """Archivos locales existentes que referencia el HTML (sin tiempos.js), ordenados y sin repetir."""
    video = motor_fijo.video_de(html)
    fijos = motor_fijo.leer(video)
    texto = html.read_text(encoding="utf-8", errors="replace")
    vistos: dict[str, Path] = {}
    for ref in _RE_ATTR.findall(texto) + _RE_RUTA.findall(texto):
        if re.match(r"^[a-z]+:", ref, re.I) or ref.startswith(("//", "data:")):
            continue
        try:
            p = (html.parent / ref).resolve()
        except OSError:
            continue
        if (p.is_file() or motor_fijo.relativa(p) in fijos) and p.name.lower() != "tiempos.js":
            vistos[str(p)] = p
    # Incluir texturas de recursos compartidos sin expandir todo el catálogo de fuentes.
    refs = _RE_ASSETS.findall(texto)
    for f in [v for v in vistos.values() if (_BIBLIOTECA in v.parents or v.parent.name == "mundo" or v.name == "mundo.js") and v.suffix == ".js"]:
        refs += _RE_ASSETS.findall(motor_fijo.bytes_de(video, f).decode("utf-8", "replace"))
    for ref in refs:
        p = _RAIZ / ref
        if ref.endswith("/") and p.is_dir():
            hallados = [f for f in p.rglob("*") if f.is_file() and f.suffix.lower() != ".md"]
        elif p.is_file():
            hallados = [p]
        else:   # prefijo de V.materialPBR("assets/texturas/ladrillo")
            hallados = [f for f in p.parent.glob(p.name + "*") if f.is_file()] if p.parent.is_dir() else []
        for f in hallados:
            vistos[str(f.resolve())] = f.resolve()
    return [vistos[k] for k in sorted(vistos)]


def comprobar_narracion(ins: dict, tiempos: dict) -> None:
    """Evitar montar o renderizar con marcas de una narración anterior."""
    guion = [(e["id"], e["narracion"].strip()) for e in ins["escenas"]]
    voz = [(e["id"], e.get("texto", "").strip()) for e in tiempos["escenas"]]
    if guion != voz:
        raise SystemExit("[vm][error] Cambió la narración o el orden de escenas. Ejecuta produccion desde voz.")


def firmas_zonas(video: Path) -> dict:
    """Solo geometría y tiempo. Cambiar volumen o efectos no requiere abrir el navegador."""
    from .zonas import rect_seguro
    t = leer_json(video / "tiempos.json") if (video / "tiempos.json").exists() else {}
    ins = instrucciones(video) if (video / "instrucciones.json").exists() else {}
    sub = {**config()["subtitulos"], **(ins.get("subtitulos") or {})}
    parametros = {"version": 1, "zona": rect_seguro(), "franja": sub.get("posicion_y") if sub.get("activo") else None}
    entradas = {e["id"]: e for e in t.get("escenas", [])}
    return {p.stem: clave(p, entradas.get(p.stem, {}), t.get("fps", 30), parametros)
            for p in (video / "escenas").glob("escena_*.html")}


def archivos_mundo(html: Path) -> list[Path]:
    """Archivos de mundo que carga la escena: mundo.js o cualquier archivo bajo una carpeta `mundo/`."""
    return [p for p in archivos_referenciados(html) if p.name.lower() == "mundo.js" or "mundo" in p.parent.parts[-1:]]


def clave(html: Path, entrada_tiempos: dict, fps: int, parametros: dict) -> str:
    h = hashlib.sha1()
    h.update(html.read_bytes())
    archivos = archivos_referenciados(html)
    fijos = motor_fijo.leer(motor_fijo.video_de(html))
    for p in archivos:
        h.update(f"\n{p.name}:{fijos.get(motor_fijo.relativa(p) or '') or _hash_archivo(p)}".encode())
    if "desenfoque_modo" in parametros and not any(p.name == "vm-3d.js" for p in archivos):
        # Sin vista VM3D la página no acumula: el mp4 es el mismo que en modo capturas y la caché sigue valiendo.
        parametros = {k: v for k, v in parametros.items() if k != "desenfoque_modo"}
    e = entrada_tiempos
    datos = {"id": e.get("id"), "duracion": e.get("duracion"), "cuadros": e.get("cuadros"), "fps": fps,
             "texto": e.get("texto"),
             "palabras": [[w.get("texto"), w.get("rel_inicio"), w.get("rel_fin")] for w in e.get("palabras", [])],
             "parametros": parametros}
    if any(p.name in ("mundo.js", "pulsos.js") or p.parent.name == "mundo" for p in archivos):
        datos["inicio"] = e.get("inicio")
    h.update(json.dumps(datos, sort_keys=True, ensure_ascii=False).encode("utf-8"))
    return h.hexdigest()


def carpeta(video: Path, borrador=False) -> Path:
    return video / ("borradores" if borrador else "escenas")


def leer(video: Path, borrador=False) -> dict:
    try:
        return leer_json(carpeta(video, borrador) / ARCHIVO)
    except Exception:  # noqa: BLE001
        return {}


def guardar(video: Path, claves: dict, borrador=False) -> None:
    escribir_json(carpeta(video, borrador) / ARCHIVO, claves)


def al_dia(video: Path, ide: str, entrada: dict, fps: int, parametros: dict, claves: dict | None = None) -> bool:
    """True si el mp4 existe y su clave guardada coincide con la actual."""
    html = video / "escenas" / f"{ide}.html"
    borrador = parametros.get("borrador", False)
    archivo = carpeta(video, borrador) / f"{ide}.mp4"
    py = manim_escena.escenas(video).get(ide)
    if py is not None and not html.exists():  # escena de Manim (docs/contratos.md, escenas Manim)
        claves = leer(video, borrador) if claves is None else claves
        return archivo.is_file() and claves.get(ide) == manim_escena.clave(video, py, entrada, fps)
    if not html.exists() or not archivo.is_file():
        return False
    claves = leer(video, borrador) if claves is None else claves
    return claves.get(ide) == clave(html, entrada, fps, parametros)


def adoptar(video: Path) -> list[str]:
    """Videos anteriores a motor.lock: conserva los MP4 que solo vencieron porque cambió el motor.

    Un MP4 se conserva si nada propio del video (HTML, mundo, tiempos) cambió después de darlo por bueno. Con firma
    previa cuenta hasta el último montaje, que ya comprobó todas las firmas. La fecha es la única evidencia que hay.
    Fija el motor vigente y devuelve las escenas conservadas; si el video ya tiene motor.lock, no hace nada.
    """
    if (video / motor_fijo.ARCHIVO).exists() or not (video / "tiempos.json").is_file():
        return []
    htmls = {p.stem: p for p in (video / "escenas").glob("escena_*.html") if p.with_suffix(".mp4").is_file()}
    if not htmls:
        return []
    from . import video_final
    t = leer_json(video / "tiempos.json")
    entradas = {e["id"]: e for e in t["escenas"]}
    claves, final = leer(video), video_final(video)
    params = parametros_render(video)
    usados, conservadas = [], []
    for ide, html in htmls.items():
        refs = archivos_referenciados(html)
        usados += refs
        propios = [html, video / "tiempos.json", *[p for p in refs if motor_fijo.relativa(p) is None]]
        bueno = html.with_suffix(".mp4").stat().st_mtime
        if claves.get(ide) and final.is_file():
            bueno = max(bueno, final.stat().st_mtime)
        if ide in entradas and max(p.stat().st_mtime for p in propios) <= bueno + 2:
            conservadas.append(ide)
    motor_fijo.fijar(video, usados)
    vencidas_antes = [i for i in conservadas if claves.get(i) != clave(htmls[i], entradas[i], int(t["fps"]), params)]
    for ide in vencidas_antes:
        claves[ide] = clave(htmls[ide], entradas[ide], int(t["fps"]), params)
        claves.get("_ajustes", {}).pop(ide, None)
    guardar(video, claves)
    datos = leer_json(video / motor_fijo.ARCHIVO)
    escribir_json(video / motor_fijo.ARCHIVO, {**datos, "conservadas_sin_verificar": vencidas_antes})
    return vencidas_antes


def parametros_render(video: Path, borrador: bool = False, desenfoque: int | None = None,
                      modo: str | None = None) -> dict:
    """Parámetros de render que entran en la clave (los mismos que usa `vm render`)."""
    rcfg = config()["render"]
    dm = dict(rcfg.get("desenfoque_movimiento") or {})
    ins = video / "instrucciones.json"
    if ins.exists():
        dm.update((leer_json(ins).get("render") or {}).get("desenfoque_movimiento") or {})
    muestras = 1 if borrador else int(desenfoque if desenfoque is not None else dm.get("muestras", 1))
    if float(dm.get("obturador", 180)) <= 0:
        muestras = 1
    params = {"borrador": borrador, "muestras": muestras, "obturador": float(dm.get("obturador", 180)) if muestras > 1 else None,
            "formato": "jpeg" if muestras > 1 else rcfg.get("formato_fotograma", "jpeg"),
            "calidad": rcfg.get("calidad_fotograma", 95)}
    if muestras > 1 and int(rcfg.get("calidad_submuestra", 95)) != 95:  # solo si se aparta del valor por defecto
        params["calidad_submuestra"] = int(rcfg.get("calidad_submuestra", 95))
    if muestras > 1 and (modo or rcfg.get("desenfoque_modo", "pagina")) == "pagina":
        params["desenfoque_modo"] = "pagina"   # clave() lo descarta en escenas sin vm-3d.js (no cambia su mp4)
    if formato_video(video) != "9:16":  # solo fuera del formato por defecto: no invalida cachés existentes
        params["lienzo"] = formato_video(video)
    return params


def vencidas(video: Path, borrador: bool = False, *, montaje: bool = False) -> list[str]:
    """Ids de escenas con HTML cuyo mp4 falta o no está al día según la caché."""
    try:
        tiempos = leer_json(video / "tiempos.json")
    except Exception:  # noqa: BLE001
        return []
    fps = int(tiempos["fps"])
    params = parametros_render(video, borrador)
    claves = leer(video, borrador)
    por_id = {e["id"]: e for e in tiempos["escenas"]}
    manim = manim_escena.escenas(video)
    pendientes = []
    for ide, e in por_id.items():
        if not (video / "escenas" / f"{ide}.html").exists() and ide not in manim:
            continue
        opciones = claves.get("_ajustes", {}).get(ide)
        if montaje and ide not in claves and (carpeta(video, borrador) / f"{ide}.mp4").is_file():
            from . import aviso
            aviso(f"{ide}: MP4 sin firma previa. Se conserva para el montaje sin verificar su origen.")
            continue
        # El montaje acepta el desenfoque elegido en la CLI. El siguiente render usa su propia configuración.
        efectivos = parametros_render(video, borrador, **opciones) if montaje and opciones else params
        if not al_dia(video, ide, e, fps, efectivos, claves):
            pendientes.append(ide)
    return pendientes
