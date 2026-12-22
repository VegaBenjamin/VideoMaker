"""Producción por etapas. La voz fija los tiempos antes de iniciar el render y los efectos."""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Lock

from vmlib import RAIZ, ahora_iso, aviso, escribir_json, info, ruta_video

AYUDA = "Encadena voz, render, efectos (Stable Audio), unificar, zonas, chequeos y costos con salida breve (registro completo en registro/)"

ETAPAS = ["voz", "render", "efectos", "unificar", "zonas", "chequeos", "costos"]
COSTOS_ETAPA = {"voz": "audio", "render": "unificacion", "efectos": "unificacion", "unificar": "unificacion",
                "chequeos": "unificacion", "zonas": "unificacion"}
MAX_LINEAS = 6


def _vm(args: list[str], log: Path | None = None) -> tuple[int, str]:
    r = subprocess.run([sys.executable, str(RAIZ / "scripts" / "vm.py"), *args], capture_output=True,
                       text=True, encoding="utf-8", errors="replace", cwd=RAIZ)
    salida = (r.stdout or "") + (r.stderr or "")
    if log:
        log.write_text(salida, encoding="utf-8")
    return r.returncode, salida


def _destacar(salida: str) -> list[str]:
    lineas = [l.strip() for l in salida.splitlines() if re.search(r"\[vm\]\[(error|aviso)\]|Traceback|Error:|✖|FALLÓ|\[vm\] (Falta|No )", l)]
    vistas = list(dict.fromkeys(lineas))
    if len(vistas) > MAX_LINEAS:
        vistas = vistas[:MAX_LINEAS] + [f"… y {len(vistas) - MAX_LINEAS} más (ver el registro)"]
    return vistas


def _ultima_info(salida: str) -> str:
    for l in reversed(salida.splitlines()):
        l = l.strip()
        if l.startswith("[vm]") and "[error]" not in l and "[aviso]" not in l:
            return l[5:].strip()
    return ""


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm produccion", description=AYUDA)
    ap.add_argument("video", help="carpeta del video (o su nombre dentro de videos/)")
    ap.add_argument("--desde", choices=ETAPAS, default="voz")
    ap.add_argument("--hasta", choices=ETAPAS, default="costos")
    ap.add_argument("--escena", help="solo estas escenas (número o lista, p. ej. 3,7,12); aplica al render")
    ap.add_argument("--forzar", action="store_true", help="el render ignora su caché")
    ap.add_argument("--borrador", action="store_true", help="render en modo borrador (sin desenfoque de movimiento)")
    ap.add_argument("--sin-marcas", action="store_true", help="no marca etapas de costos")
    ap.add_argument("--procesos", type=int, help="máximo de procesos de render")
    a = ap.parse_args(argv)
    if a.borrador:
        if "--hasta" not in [v.split("=")[0] for v in argv]:
            a.hasta = "render"
        if ETAPAS.index(a.hasta) > ETAPAS.index("render"):
            ap.error("el borrador queda en borradores/ y no se mezcla con una entrega")
    if ETAPAS.index(a.desde) > ETAPAS.index(a.hasta):
        ap.error("--desde debe preceder a --hasta")

    video = ruta_video(a.video)
    elegidas = ETAPAS[ETAPAS.index(a.desde): ETAPAS.index(a.hasta) + 1]
    registro = video / "registro"
    registro.mkdir(exist_ok=True)
    if a.desde in ("efectos", "unificar") and "unificar" in elegidas:
        # Cambiar la banda sonora puede desplazar la animación sincronizada.
        if any("pulsos.js" in p.read_text(encoding="utf-8") for p in video.glob("escenas/escena_*.html")):
            elegidas.insert(0, "render")
    inicio = ahora_iso()
    pasos = []
    en_curso: dict[str, str] = {}
    candado = Lock()

    def progreso(etapa: str, desde: str | None) -> None:
        with candado:   # render y efectos corren a la vez
            en_curso.pop(etapa, None)
            if desde:
                en_curso[etapa] = desde
            escribir_json(registro / "progreso.json", {"en_curso": en_curso, "elegidas": elegidas})

    def marcar(etapa_costos: str, momento: str) -> None:
        if not a.sin_marcas:
            args = ["costos", "marcar", str(video), etapa_costos, momento]
            if etapa_costos == "audio" and momento == "fin" and a.hasta == "voz" and not fallo:
                args.append("--animar")
            rc, mensaje = _vm(args)
            if rc:
                aviso(mensaje.strip())

    def argumentos(etapa: str) -> list[str]:
        args = [etapa, str(video)]
        if etapa == "costos":
            args = ["costos", "calcular", str(video)]
        if etapa == "efectos":
            args = ["sfx-ia", str(video)]
        if etapa == "zonas":
            args.append("--rapido")
        if etapa == "render":
            if a.procesos is not None:
                args += ["--procesos", str(a.procesos)]
            if a.escena:
                args += ["--escena", a.escena]
            if a.borrador:
                args.append("--borrador")
            if a.forzar:
                args.append("--forzar")
        return args

    def correr(etapa: str) -> tuple[int, str, float]:
        t0 = time.perf_counter()
        progreso(etapa, ahora_iso())
        codigo, salida = _vm(argumentos(etapa), registro / f"{etapa}.log")
        progreso(etapa, None)
        return codigo, salida, time.perf_counter() - t0

    def informar(etapa, resultado):
        codigo, salida, dt = resultado
        pasos.append({"etapa": etapa, "s": round(dt, 3), "codigo": codigo})
        opcional = etapa == "efectos" and codigo == 1   # 2 = error del plan
        print(f"[{'ok' if not codigo else 'aviso' if opcional else 'FALLÓ'}] {etapa:<9} {dt:6.1f} s  {_ultima_info(salida)[:150]}")
        for linea in _destacar(salida):
            print(f"           {linea[:220]}")
        if codigo:
            linea = next((l for l in salida.splitlines() if l.strip().startswith("ERROR")), salida[-200:])
            print(f"           {linea[:220]}\n           registro: {registro / (etapa + '.log')}")
        if opcional:
            print("           El video sigue sin los efectos que falten.")
        return bool(codigo) and not opcional

    fallo = False
    pendientes = list(elegidas)
    while pendientes:
        marca = COSTOS_ETAPA.get(pendientes[0])
        if marca:
            marcar(marca, "inicio")
        try:
            while pendientes and COSTOS_ETAPA.get(pendientes[0]) == marca:
                if pendientes[:2] == ["render", "efectos"]:
                    with ThreadPoolExecutor(max_workers=2) as pool:
                        tareas = [(e, pool.submit(correr, e)) for e in pendientes[:2]]
                        for e, tarea in tareas:
                            fallo |= informar(e, tarea.result())
                    del pendientes[:2]
                else:
                    etapa = pendientes.pop(0)
                    fallo |= informar(etapa, correr(etapa))
                if fallo:
                    break
        finally:
            if marca:
                marcar(marca, "fin")
        if fallo:
            if "costos" in pendientes:
                informar("costos", correr("costos"))
            break

    if not a.sin_marcas:
        with (registro / "ejecuciones.jsonl").open("a", encoding="utf-8") as f:
            f.write(json.dumps({"inicio": inicio, "fin": ahora_iso(), "escenas": a.escena,
                                "borrador": a.borrador, "pasos": pasos}) + "\n")
    if not fallo:
        info(f"Producción lista hasta «{elegidas[-1]}». Registros en {registro}")
    return int(fallo)
