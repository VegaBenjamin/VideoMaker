"""estado: en pocas líneas, dónde está un video y qué toca hacer ahora.

Reemplaza listar carpetas y abrir archivos para orientarse: etapas marcadas, escenas
animadas y renderizadas, resultado de chequeos y zonas, costo y el siguiente comando sugerido.
Sin argumento, lista los videos con su etapa.
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

from vmlib import RAIZ, cache_render, leer_json, manim_escena, motor_fijo, ruta_video, versiones, video_final

AYUDA = "Estado de un video en pocas líneas (etapas, escenas, caché de render, chequeos, costo, siguiente paso)"


def _leer(p: Path) -> dict:
    try:
        return leer_json(p)
    except Exception:  # noqa: BLE001
        return {}


def resumen(video: Path) -> dict:
    est = _leer(video / "estado.json")
    etapas = {e["etapa"]: e for e in est.get("etapas", [])}
    ins = _leer(video / "instrucciones.json")
    n = len(ins.get("escenas", []))
    esc = video / "escenas"
    html = sorted(p.stem for p in esc.glob("escena_*.html")) if esc.exists() else []
    html = sorted({*html, *manim_escena.escenas(video)})  # las escenas Manim (.py) cuentan como animadas
    mp4 = sorted(p.stem for p in esc.glob("escena_*.mp4")) if esc.exists() else []
    final = video_final(video)
    informe = video / "revision/chequeos.json"
    datos = _leer(informe)
    cheq = datos.get("resumen") if final.exists() and datos.get("archivo", "video_final.mp4") == final.name and (
        datos and informe.stat().st_mtime_ns >= final.stat().st_mtime_ns) else None
    zon = _leer(video / "revision" / "zonas_dom.json").get("resumen")
    costo = _leer(video / "costos.json").get("total_usd")
    r = {
        "video": video.name, "escenas": n, "html": len(html), "mp4": len(mp4),
        "guion": (video / "guion.md").exists(), "instrucciones": bool(ins),
        "tiempos": (video / "tiempos.json").exists(), "final": final.exists(), "archivo": final.name,
        "etapas": [f"{k}{'' if v.get('fin') else ' (abierta)'}" for k, v in etapas.items()],
        "chequeos": cheq, "zonas": zon, "costo_usd": costo,
        "feedback": (video / "revision" / "feedback_usuario.md").exists(),
    }
    faltan = [f"escena_{i:02d}" for i in range(1, n + 1) if f"escena_{i:02d}" not in html]
    r["faltan_html"] = faltan
    r["vencidas"] = cache_render.vencidas(video) if r["tiempos"] and not faltan else []
    if not r["guion"]:
        r["siguiente"] = "escribir guion.md (skill guion)"
    elif not r["instrucciones"]:
        r["siguiente"] = "plan: instrucciones.json + .\\vm.cmd validar"
    elif not r["tiempos"]:
        r["siguiente"] = f".\\vm.cmd produccion {video.name} --hasta voz"
    elif any("visual" not in e for e in ins["escenas"]):
        r["siguiente"] = "plan visual con los tiempos reales + .\\vm.cmd validar"
    elif faltan:
        r["siguiente"] = f"animar: {', '.join(faltan[:6])}{'…' if len(faltan) > 6 else ''}"
    elif not r["final"] or r["vencidas"]:
        n = len(r["vencidas"])
        r["siguiente"] = (f".\\vm.cmd produccion {video.name} --desde render "
                          f"(se renderizarán {n} escena(s): {','.join(str(int(i.split('_')[-1])) for i in r['vencidas'][:12])}"
                          f"{'…' if n > 12 else ''}; el resto se reutiliza)")
    elif not cheq or cheq.get("error"):
        r["siguiente"] = "revisar chequeos técnicos antes de entregar"
    else:
        r["siguiente"] = "entregado; cambios con la skill cambios"
    r["motor_distinto"] = len(motor_fijo.cambiados(video))
    r["versiones"] = [v["n"] for v in versiones.listar(video)]
    r["progreso"] = progreso(video)
    r["renders"] = _renders(video)
    return r


def _renders(video: Path) -> int:
    ruta = video / "registro" / "renders.jsonl"
    return sum(len(json.loads(l)["escenas"]) for l in ruta.read_text(encoding="utf-8").splitlines() if l) if ruta.exists() else 0


def _minutos(desde: str) -> str:
    s = max(0, int((datetime.now(timezone.utc) - datetime.fromisoformat(desde)).total_seconds()))
    return f"{s // 60} min {s % 60:02d} s" if s < 7200 else f"{s // 3600} h"


def progreso(video: Path) -> str | None:
    """Qué está corriendo ahora mismo, desde cuándo y cuánto falta del render."""
    p = _leer(video / "registro" / "progreso.json")
    partes = []
    for etapa, desde in (p.get("en_curso") or {}).items():
        txt = f"{etapa} hace {_minutos(desde)}"
        if etapa == "render":
            r = _leer(video / "registro" / "progreso_render.json")
            if r.get("total") and r.get("fecha", "") >= desde:
                txt += f", {r['cuadros']}/{r['total']} cuadros"
                if r.get("faltan_s") is not None:
                    txt += f", faltan ≈ {r['faltan_s']} s"
        partes.append(txt)
    if not partes:
        abierta = next((e for e in reversed(_leer(video / "estado.json").get("etapas", []))
                        if not e.get("fin") and not (e["etapa"] == "cambios" and e.get("automatica"))), None)
        if abierta:
            partes.append(f"{abierta['etapa']} hace {_minutos(abierta['inicio'])}")
    return " · ".join(partes) or None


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
    print(f"  guion {si[r['guion']]} · instrucciones {si[r['instrucciones']]} · "
          f"tiempos {si[r['tiempos']]} · final {si[r['final']]}")
    if r["final"]:
        print(f"  archivo: {r['archivo']}")
    print(f"  escenas {r['escenas']}: html {r['html']}, mp4 {r['mp4']}"
          + (f" · faltan {', '.join(r['faltan_html'][:8])}" if r["faltan_html"] else ""))
    if r["tiempos"] and not r["faltan_html"]:
        print(f"  render: {r['escenas'] - len(r['vencidas'])} al día, {len(r['vencidas'])} por renderizar")
    if r["progreso"]:
        print(f"  en curso: {r['progreso']}")
    if r["motor_distinto"]:
        print(f"  motor: usa su versión fijada; {r['motor_distinto']} archivo(s) del proyecto son más nuevos")
    if r["versiones"]:
        print(f"  versiones guardadas: {', '.join(map(str, r['versiones']))}")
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
