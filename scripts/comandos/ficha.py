"""ficha <video> N: todo lo que necesita quien va a retocar una escena, en ≤ 40 líneas.

Narración, duración real, palabras con su tiempo, visual, texto en pantalla, sfx, archivos de mundo que
carga y piezas que monta, tamaño del HTML, si su mp4 está al día y la `direccion` del video.
"""
from __future__ import annotations

import argparse
import json
import textwrap

from vmlib import cache_render, leer_json, ruta_video
from vmlib.mundo import mapa_piezas, piezas_de_escena
from vmlib.navegador import id_escena

AYUDA = "Ficha de una escena (narración, tiempos, visual, sfx, mundo, estado de la caché) en ≤ 40 líneas"

MAX_LINEAS = 40
ANCHO = 110


def _recorte(txt: str, n: int) -> str:
    txt = " ".join(str(txt).split())
    return txt if len(txt) <= n else txt[: n - 1].rstrip() + "…"


def _bloque(rotulo: str, txt: str, n: int, max_lineas: int | None = None) -> list[str]:
    lineas = textwrap.wrap(_recorte(txt, n), ANCHO - len(rotulo) - 2) or [""]
    if max_lineas and len(lineas) > max_lineas:
        lineas = lineas[:max_lineas]
        lineas[-1] = lineas[-1].rstrip(" …") + "…"
    sangria = " " * (len(rotulo) + 2)
    return [f"{rotulo}: {lineas[0]}"] + [sangria + l for l in lineas[1:]]


def datos(video, ide: str) -> dict:
    ins = leer_json(video / "instrucciones.json") if (video / "instrucciones.json").exists() else {}
    esc = next((e for e in ins.get("escenas", []) if e["id"] == ide), {})
    tiempos = leer_json(video / "tiempos.json") if (video / "tiempos.json").exists() else {}
    tie = next((e for e in tiempos.get("escenas", []) if e["id"] == ide), {})
    fps = int(tiempos.get("fps", 30))
    html = video / "escenas" / f"{ide}.html"
    mapa = mapa_piezas(video)
    mundo = piezas_de_escena(html, mapa) if html.exists() else {"cargados": [], "monta": [], "todas": False, "sin_cargar": []}
    es_manim = not html.exists() and (video / "escenas" / f"{ide}.py").exists()
    if not html.exists() and not es_manim:
        cache = "sin HTML"
    elif not tie:
        cache = "sin tiempos"
    elif not (video / "escenas" / f"{ide}.mp4").exists():
        cache = "sin mp4 (se renderizará)"
    elif cache_render.al_dia(video, ide, tie, fps, cache_render.parametros_render(video)):
        cache = "al día"
    else:
        cache = "vencida (se renderizará)"
    return {
        "escena": ide, "narracion": esc.get("narracion", ""), "personaje": esc.get("personaje"),
        "duracion_s": tie.get("duracion"), "cuadros": tie.get("cuadros"), "inicio_s": tie.get("inicio"),
        "palabras": [[w["texto"], w.get("rel_inicio")] for w in tie.get("palabras", [])],
        "visual": esc.get("visual", {}), "camara": esc.get("camara"), "texto_pantalla": esc.get("texto_pantalla", []),
        "sfx": [{k: fx.get(k) for k in ("nombre", "en", "prompt") if fx.get(k)} for fx in esc.get("sfx", [])],
        "notas": esc.get("notas"), "fisica": esc.get("fisica"),
        "mundo_archivos": mundo["cargados"], "piezas": mundo["monta"], "piezas_sin_cargar": mundo["sin_cargar"],
        "html_bytes": html.stat().st_size if html.exists() else None, "mp4": cache, "manim": es_manim,
        "direccion": ins.get("direccion"),
    }


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm ficha", description=AYUDA)
    ap.add_argument("video", help="carpeta del video (o su nombre dentro de videos/)")
    ap.add_argument("escena", nargs="?", help="número de escena (p. ej. 3)")
    ap.add_argument("--t", type=float, help="en vez del número: segundo del video final; muestra la escena que está ahí")
    ap.add_argument("--json", action="store_true", help="salida en JSON")
    a = ap.parse_args(argv)
    video = ruta_video(a.video)
    if a.t is not None:
        tiempos = leer_json(video / "tiempos.json")
        esc = tiempos["escenas"]
        hit = next((e for e in esc if e["inicio"] <= a.t < e["fin"]), esc[-1] if a.t <= esc[-1]["fin"] + 0.05 else None)
        if hit is None:
            ap.error(f"el segundo {a.t:g} no cae en ninguna escena (el video dura {tiempos['duracion_total']:g} s)")
        ide = hit["id"]
        print(f"# t = {a.t:g} s del video final -> {ide} (t local {a.t - hit['inicio']:.2f} s)")
    elif a.escena:
        ide = id_escena(a.escena)
    else:
        ap.error("falta el número de escena (o --t SEGUNDO)")
    d = datos(video, ide)
    if a.json:
        print(json.dumps(d, ensure_ascii=False, indent=1))
        return 0
    dur = f"{d['duracion_s']:g} s ({d['cuadros']} cuadros, inicia en {d['inicio_s']:g} s)" if d["duracion_s"] else "sin tiempos"
    L = [f"{d['escena']} · {dur}" + (f" · voz: {d['personaje']}" if d["personaje"] else "")]
    L += _bloque("Narración", d["narracion"] or "(sin narración)", 420, 4)
    if d["palabras"]:
        L += _bloque("Palabras", " ".join(f"{t}@{r:g}" for t, r in d["palabras"] if r is not None), 600, 5)
    v = d["visual"]
    L += _bloque("Visual", f"[{v.get('tipo', '')}] {v.get('descripcion', '')}", 700, 7)
    if d["camara"]:
        L += _bloque("Cámara", d["camara"], 200, 2)
    if d["fisica"]:
        L += _bloque("Física", d["fisica"], 250, 2)
    if d["texto_pantalla"]:
        L += _bloque("Pantalla", " | ".join(map(str, d["texto_pantalla"])), 250, 2)
    if d["sfx"]:
        L += _bloque("Sfx", "; ".join(f"{s['nombre']}@{s.get('en', 'inicio')}" for s in d["sfx"]), 250, 2)
    if d["notas"]:
        L += _bloque("Notas", d["notas"], 250, 2)
    L += _bloque("Mundo", (", ".join(d["mundo_archivos"]) or "no carga mundo")
                 + (f" · piezas: {', '.join(d['piezas'])}" if d["piezas"] else ""), 400, 3)
    if d["piezas_sin_cargar"]:
        L.append(f"  ⚠ monta piezas cuyo archivo no carga: {', '.join(d['piezas_sin_cargar'])}")
    kb = f"{d['html_bytes'] / 1024:.0f} KB" if d["html_bytes"] is not None else "—"
    L.append(f"HTML: {kb} · mp4: {d['mp4']}")
    if d["direccion"]:
        L += _bloque("Dirección", json.dumps(d["direccion"], ensure_ascii=False), 800, 9)
    if len(L) > MAX_LINEAS:
        L = L[: MAX_LINEAS - 1] + ["…"]
    print("\n".join(L))
    return 0
