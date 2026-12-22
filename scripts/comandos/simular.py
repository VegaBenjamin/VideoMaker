"""simular <video>: qué se rehará y cuánto tarda, sin ejecutar nada."""
from __future__ import annotations

import argparse
import contextlib
import io
from types import SimpleNamespace

from vmlib import cache_render, config, info, instrucciones, leer_json, ruta_video
from vmlib.navegador import id_escena

AYUDA = "Anticipa qué voz, escenas y efectos rehará la próxima producción y cuánto tarda (--escena o --pieza: si se cambiaran)"
RITMO = 6.0   # cuadros/s por proceso cuando la escena nunca se ha medido


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm simular", description=AYUDA)
    ap.add_argument("video", help="carpeta del video (o su nombre dentro de videos/)")
    ap.add_argument("--escena", help="supone que cambian estas escenas (número o lista)")
    ap.add_argument("--pieza", help="supone que cambia esta pieza del mundo o de la biblioteca")
    a = ap.parse_args(argv)
    video = ruta_video(a.video)
    ins = instrucciones(video)
    from comandos import voz
    prov, opciones = voz.resolver_opciones(ins, SimpleNamespace(proveedor=None, voz=None))
    caracteres = voz.caracteres_por_sintetizar(ins, prov, opciones)
    print(f"  voz: {f'{caracteres} caracteres nuevos ({prov})' if caracteres else 'sin cambios'}")

    t = leer_json(video / "tiempos.json") if (video / "tiempos.json").is_file() else {"escenas": []}
    entradas = {e["id"]: e for e in t["escenas"]}
    pendientes = set(cache_render.vencidas(video))
    pendientes |= {e["id"] for e in ins["escenas"]
                   if entradas.get(e["id"], {}).get("texto", "").strip() != e["narracion"].strip()}
    if a.escena:
        pendientes |= {id_escena(x) for x in a.escena.split(",") if x.strip()}
    if a.pieza:
        from comandos import piezas
        with contextlib.redirect_stdout(io.StringIO()) as salida:
            rc = piezas.main([str(video), "--pieza", a.pieza])
        texto = salida.getvalue().strip()
        if rc:
            print(texto)
            return 1
        pendientes |= {id_escena(x) for x in texto.split(",") if x.strip().isdigit()}
    ritmos = cache_render.leer(video).get("_ritmo", {})
    segundos = sum(entradas.get(i, {}).get("cuadros", 0) / (ritmos.get(i) or RITMO) for i in pendientes)
    segundos /= max(1, config()["render"].get("procesos", 4))
    print(f"  render: {', '.join(sorted(pendientes)) or 'nada'}" + (f" (≈ {segundos:.0f} s)" if pendientes else ""))
    if any(i not in ritmos for i in pendientes):
        print("    tiempo aproximado: hay escenas cuyo ritmo aún no se ha medido")

    from comandos.sfx_ia import firma
    archivo = video / "audio" / "sfx" / ".firmas.json"
    firmas = leer_json(archivo) if archivo.is_file() else {}
    nuevos = sorted({fx["nombre"] for e in ins["escenas"] for fx in e.get("sfx") or [] if fx.get("prompt")
                     and (not (video / "audio/sfx" / f"{fx['nombre']}.wav").is_file()
                          or (fx["nombre"] in firmas and firmas[fx["nombre"]] != firma(fx)))})
    print(f"  efectos: {', '.join(nuevos) or 'sin cambios'}")
    info("Simulación: no se ejecutó nada.")
    return 0
