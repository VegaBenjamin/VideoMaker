"""estado: en pocas líneas, dónde está un video y qué toca hacer ahora.

Reemplaza listar carpetas y abrir archivos para orientarse: etapas marcadas, aprobaciones, escenas
animadas y renderizadas, resultado de chequeos y zonas, costo y el siguiente comando sugerido.
Sin argumento, lista los videos con su etapa.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

from vmlib import RAIZ, leer_json, ruta_video

AYUDA = "Estado de un video en pocas líneas (etapas, aprobaciones, escenas, chequeos, costo, siguiente paso)"


def _leer(p: Path) -> dict:
    try:
        return leer_json(p)
    except Exception:  # noqa: BLE001
        return {}


def _aprobado(guion: Path) -> bool | None:
    if not guion.exists():
        return None
    txt = guion.read_text(encoding="utf-8", errors="replace")
    return bool(re.search(r"- \[x\]|aprobación automática|aprobado por el usuario:?\s*sí", txt, re.I))


def resumen(video: Path) -> dict:
    est = _leer(video / "estado.json")
    etapas = {e["etapa"]: e for e in est.get("etapas", [])}
    ins = _leer(video / "instrucciones.json")
    n = len(ins.get("escenas", []))
    esc = video / "escenas"
    html = sorted(p.stem for p in esc.glob("escena_*.html")) if esc.exists() else []
    mp4 = sorted(p.stem for p in esc.glob("escena_*.mp4")) if esc.exists() else []
    cheq = _leer(video / "revision" / "chequeos.json").get("resumen")
    zon = _leer(video / "revision" / "zonas_dom.json").get("resumen")
    costo = _leer(video / "costos.json").get("total_usd")
    r = {
        "video": video.name, "escenas": n, "html": len(html), "mp4": len(mp4),
        "guion": (video / "guion.md").exists(), "aprobado": _aprobado(video / "guion.md"),
        "instrucciones": bool(ins), "storyboard": (video / "storyboard" / "hoja.png").exists(),
        "tiempos": (video / "tiempos.json").exists(), "final": (video / "video_final.mp4").exists(),
        "etapas": [f"{k}{'' if v.get('fin') else ' (abierta)'}" for k, v in etapas.items()],
        "chequeos": cheq, "zonas": zon, "costo_usd": costo,
        "feedback": (video / "revision" / "feedback_usuario.md").exists(),
    }
    faltan = [f"escena_{i:02d}" for i in range(1, n + 1) if f"escena_{i:02d}" not in html]
    r["faltan_html"] = faltan
    if not r["guion"]:
        r["siguiente"] = "escribir guion.md (skill guion)"
    elif r["aprobado"] is False and not r["instrucciones"]:
        r["siguiente"] = "esperar la aprobación del usuario (gancho y guion; no consta en guion.md)"
    elif not r["instrucciones"]:
        r["siguiente"] = "instrucciones.json + .\\vm.cmd validar + storyboard (skill instrucciones-generacion)"
    elif not r["storyboard"]:
        r["siguiente"] = f".\\vm.cmd storyboard {video.name}"
    elif not r["tiempos"] and "audio" not in etapas:
        r["siguiente"] = (f"esperar la aprobación del usuario del storyboard (storyboard/hoja.png); si ya la dio: "
                          f".\\vm.cmd produccion {video.name} --hasta voz")
    elif not r["tiempos"]:
        r["siguiente"] = f".\\vm.cmd produccion {video.name} --hasta voz"
    elif faltan:
        r["siguiente"] = f"animador: {', '.join(faltan[:6])}{'…' if len(faltan) > 6 else ''}"
    elif not r["final"]:
        r["siguiente"] = f".\\vm.cmd produccion {video.name} --desde render"
    else:
        r["siguiente"] = "entregar al usuario (o aplicar su feedback con la skill revision)"
    return r


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm estado", description=AYUDA)
    ap.add_argument("video", nargs="?", help="carpeta del video; sin él, lista los videos")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    if not a.video:
        for v in sorted((RAIZ / "videos").iterdir()):
            if v.is_dir() and not v.name.startswith("_") and (v / "estado.json").exists():
                r = resumen(v)
                print(f"{v.name:<60} {r['siguiente'][:70]}")
        return 0
    r = resumen(ruta_video(a.video))
    if a.json:
        print(json.dumps(r, ensure_ascii=False, indent=1))
        return 0
    si = {True: "sí", False: "no", None: "—"}
    print(f"{r['video']}")
    print(f"  guion {si[r['guion']]} (aprobado {si[r['aprobado']]}) · instrucciones {si[r['instrucciones']]} · "
          f"storyboard {si[r['storyboard']]} · tiempos {si[r['tiempos']]} · final {si[r['final']]}")
    print(f"  escenas {r['escenas']}: html {r['html']}, mp4 {r['mp4']}"
          + (f" · faltan {', '.join(r['faltan_html'][:8])}" if r["faltan_html"] else ""))
    print(f"  etapas: {', '.join(r['etapas']) or '—'}")
    if r["chequeos"]:
        c = r["chequeos"]
        print(f"  chequeos: {c.get('error', 0)} error(es), {c.get('aviso', 0)} aviso(s)")
    if r["zonas"]:
        z = r["zonas"]
        claves = ("hallazgos", "fuera_de_zona", "invaden_subtitulos", "solapes_con_cifras", "bloques_anchos")
        print("  zonas: " + ", ".join(f"{k.replace('_', ' ')} {z.get(k, 0)}" for k in claves))
    if r["costo_usd"] is not None:
        print(f"  costo: US${r['costo_usd']:.2f}")
    print(f"  siguiente: {r['siguiente']}")
    return 0
