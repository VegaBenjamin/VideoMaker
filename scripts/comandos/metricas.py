"""metricas [<video>]: costo, versiones y retrabajo, para saber si el flujo mejora de un video a otro."""
from __future__ import annotations

import argparse
import json
from datetime import datetime
from pathlib import Path

from vmlib import VIDEOS_DIR, info, leer_json, ruta_video

AYUDA = "Costo, versiones, minutos y escenas rehechas por video, para comparar el flujo en el tiempo"


def _lineas(ruta: Path) -> list[dict]:
    return [json.loads(l) for l in ruta.read_text(encoding="utf-8").splitlines() if l.strip()] if ruta.is_file() else []


def medir(video: Path) -> dict:
    leer = lambda n: leer_json(video / n) if (video / n).is_file() else {}  # noqa: E731
    costos, estado, ins = leer("costos.json"), leer("estado.json"), leer("instrucciones.json")
    renders = _lineas(video / "registro" / "renders.jsonl")
    rehechas = sum(len(r["escenas"]) for r in renders)
    distintas = {i for r in renders for i in r["escenas"]}
    minutos = sum((datetime.fromisoformat(e["fin"]) - datetime.fromisoformat(e["inicio"])).total_seconds() / 60
                  for e in estado.get("etapas", []) if e.get("inicio") and e.get("fin") and not e.get("automatica"))
    computo = sum(p["s"] for x in _lineas(video / "registro" / "ejecuciones.jsonl") for p in x["pasos"]) / 60
    return {"video": video.name, "tipo": ins.get("tipo_video"), "usd": costos.get("total_usd"),
            "incompleto": costos.get("incompleto", False), "sin_etapa_usd": costos.get("sin_etapa_usd"),
            "versiones": len(estado.get("versiones", [])), "min_etapas": round(minutos, 1), "min_computo": round(computo, 1),
            "escenas": len(ins.get("escenas", [])), "renders_repetidos": rehechas - len(distintas)}


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm metricas", description=AYUDA)
    ap.add_argument("video", nargs="?", help="un video; sin él, todos")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    videos = [ruta_video(a.video)] if a.video else [c for c in sorted(VIDEOS_DIR.iterdir()) if (c / "instrucciones.json").is_file()]
    filas = [medir(v) for v in videos]
    if a.json:
        print(json.dumps(filas, ensure_ascii=False, indent=2))
        return 0
    print(f"  {'video':<46} {'USD':>8} {'versiones':>9} {'min cómputo':>11} {'escenas':>7} {'repetidas':>9}")
    for f in filas:
        usd = "—" if f["usd"] is None else f"{f['usd']:.2f}{'+' if f['incompleto'] else ''}"
        print(f"  {f['video'][:46]:<46} {usd:>8} {f['versiones']:>9} {f['min_computo']:>11} {f['escenas']:>7} {f['renders_repetidos']:>9}")
    info("«+»: costo incompleto (modelo sin precio). «repetidas»: escenas renderizadas más de una vez desde que se registran.")
    return 0
