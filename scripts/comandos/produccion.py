"""produccion: encadena las etapas automáticas de un video con salida breve.

voz → render → efectos → unificar → chequeos → zonas → costos, en una sola llamada. Cada etapa escribe su
salida completa en `registro/<etapa>.log` dentro de la carpeta del video; en pantalla queda una línea
por etapa (resultado y tiempo) más los errores y avisos. Marca también las etapas de costos
(`audio` alrededor de la voz; `unificacion` alrededor de render, unificar y chequeos), así que no
hace falta llamar a `costos marcar` por separado para ellas.
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from vmlib import RAIZ, info, ruta_video

AYUDA = "Encadena voz, render, efectos (Stable Audio), unificar, chequeos, zonas y costos con salida breve (registro completo en registro/)"

ETAPAS = ["voz", "render", "efectos", "unificar", "chequeos", "zonas", "costos"]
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
    a = ap.parse_args(argv)

    video = ruta_video(a.video)
    elegidas = ETAPAS[ETAPAS.index(a.desde): ETAPAS.index(a.hasta) + 1]
    registro = video / "registro"
    registro.mkdir(exist_ok=True)
    abiertas: set[str] = set()

    def marcar(etapa_costos: str, momento: str) -> None:
        if not a.sin_marcas:
            _vm(["costos", "marcar", str(video), etapa_costos, momento])

    def argumentos(etapa: str) -> list[str]:
        args = [etapa, str(video)]
        if etapa == "costos":
            args = ["costos", "calcular", str(video)]
        if etapa == "efectos":
            args = ["sfx-ia", str(video)]
        if etapa == "render":
            if a.escena:
                args += ["--escena", a.escena]
            if a.borrador:
                args.append("--borrador")
            if a.forzar:
                args.append("--forzar")
        return args

    def correr(etapa: str) -> tuple[int, str, float]:
        t0 = time.perf_counter()
        codigo, salida = _vm(argumentos(etapa), registro / f"{etapa}.log")
        return codigo, salida, time.perf_counter() - t0

    # El render (Chrome/CPU) y los efectos de sonido (GPU) no dependen entre sí: corren a la vez.
    resultados: dict[str, tuple[int, str, float]] = {}
    if "render" in elegidas and "efectos" in elegidas:
        for e in ("render", "efectos"):
            ec = COSTOS_ETAPA[e]
            if ec not in abiertas:
                marcar(ec, "inicio")
                abiertas.add(ec)
        with ThreadPoolExecutor(max_workers=2) as pool:
            futuros = {e: pool.submit(correr, e) for e in ("render", "efectos")}
            resultados = {e: f.result() for e, f in futuros.items()}

    fallo = False
    for i, etapa in enumerate(elegidas):
        ec = COSTOS_ETAPA.get(etapa)
        if ec and ec not in abiertas:
            marcar(ec, "inicio")
            abiertas.add(ec)
        codigo, salida, dt = resultados.get(etapa) or correr(etapa)
        estado = "ok" if codigo == 0 else "FALLÓ"
        resumen = _ultima_info(salida)
        print(f"[{estado}] {etapa:<9} {dt:6.1f} s  {resumen[:150]}")
        for l in _destacar(salida):
            print(f"           {l[:220]}")
        if codigo != 0:
            for l in [x.strip() for x in salida.splitlines() if x.strip()][-3:]:
                print(f"           > {l[:220]}")
        siguiente = elegidas[i + 1] if i + 1 < len(elegidas) else None
        if ec and (siguiente is None or COSTOS_ETAPA.get(siguiente) != ec or codigo != 0):
            marcar(ec, "fin")
            abiertas.discard(ec)
        # Los chequeos y las zonas informan hallazgos con código distinto de cero: no cortan la cadena.
        if codigo != 0 and etapa not in ("chequeos", "zonas"):
            fallo = True
            print(f"           registro completo: {registro / (etapa + '.log')}")
            break
    if not fallo:
        info(f"Producción lista hasta «{elegidas[-1]}». Registros en {registro}")
    return 1 if fallo else 0
