"""manim: escenas de fórmulas y animación matemática con Manim Community (entorno aparte venv-manim)."""
from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

from vmlib import HOME, MOTOR_DIR, TMP, info, leer_json, ruta_video
from vmlib import manim_escena
from vmlib.navegador import id_escena

AYUDA = "Escenas Manim (fórmulas, animación matemática): doctor, escena <video> N (esqueleto), render <video> [--escena N]"

PRUEBA = '''from manim import *
from vm_manim import EscenaVM


class Prueba(EscenaVM):
    def construct(self):
        f = MathTex(r"e^{i\\pi} + 1 = 0", color=self.paleta.a)
        t = Text("Prueba de texto", font=self.fuente, font_size=36, color=self.paleta.texto).next_to(f, DOWN)
        self.add(f, t)
        self.wait(0.1)
'''

ESQUELETO = '''"""Escena {n} ({ide}) hecha con Manim. Contrato: docs/contratos.md (Escenas Manim); skill matematica-manim.

Lienzo vertical: 4,5 × 8 unidades. Todo lo importante dentro de self.zona.libre_* (ancho_libre ≈ 2,9).
La voz se sincroniza con self.cue("palabra"); la escena termina en self.dur (self.cerrar()).
"""
from manim import *
from vm_manim import EscenaVM   # EscenaVMCamara: cámara móvil; EscenaVM3D: escenas 3D


class Escena{n:02d}(EscenaVM):
    def construct(self):
        formula = MathTex(r"a^2 + b^2 = c^2", color=self.paleta.a)
        self.ajustar(formula)
        formula.move_to(self.zona.centro_libre)

        self.play(Write(formula), run_time=1.2)
        self.wait(0.4)
        # self.esperar_hasta(self.cue("palabra"))      # sincronía con la voz
        # self.play(formula.animate.set_color(self.paleta.b))
        self.cerrar()
'''


def _py_manim() -> Path | None:
    p = manim_escena.python_manim()
    return p if p.exists() else None


def _correr(cmd: list[str], **kw) -> tuple[int, str]:
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)
    return r.returncode, ((r.stdout or "") + (r.stderr or "")).strip()


def doctor(_a) -> int:
    print("Manim")
    problemas = 0

    def marca(ok: bool, texto: str) -> bool:
        nonlocal problemas
        print(f"  {'✔' if ok else '✖'} {texto}")
        problemas += 0 if ok else 1
        return ok

    py = _py_manim()
    if not marca(py is not None, f"Entorno {manim_escena.VENV} " + ("" if py else
                 "(falta: python -m venv ~/.videomaker/venv-manim y pip install manim)")):
        return 1
    codigo, salida = _correr([str(py), "-c", "import manim, sys; print(manim.__version__, sys.version.split()[0])"])
    if not marca(codigo == 0, f"manim {salida.split()[0] if codigo == 0 else '(no se puede importar)'}"
                 + (f" · Python {salida.split()[1]}" if codigo == 0 else f": {salida[-200:]}")):
        return 1
    marca(shutil.which("ffmpeg") is not None, "ffmpeg en el PATH")
    latex, dvisvgm = shutil.which("latex"), shutil.which("dvisvgm")
    marca(latex is not None, f"latex ({latex or 'falta MiKTeX o TeX Live en el PATH'})")
    marca(dvisvgm is not None, f"dvisvgm ({dvisvgm or 'falta'})")
    if shutil.which("initexmf"):
        _, auto = _correr(["initexmf", "--show-config-value=[MPM]AutoInstall"])
        marca(auto.strip() == "1", "MiKTeX instala paquetes sin preguntar "
              + ("" if auto.strip() == "1" else "(initexmf --set-config-value [MPM]AutoInstall=1)"))
    marca(manim_escena.BASE.exists(), f"base de escenas {manim_escena.BASE.relative_to(MOTOR_DIR.parent).as_posix()}")

    trabajo = TMP / "manim" / "doctor"
    shutil.rmtree(trabajo, ignore_errors=True)
    trabajo.mkdir(parents=True)
    prueba = trabajo / "prueba.py"
    prueba.write_text(PRUEBA, encoding="utf-8")
    env = dict(os.environ, PYTHONUTF8="1", PYTHONPATH=str(manim_escena.BASE.parent), VM_ESCENA="escena_01")
    env.pop("VM_VIDEO", None)
    t0 = time.perf_counter()
    codigo, salida = _correr([str(py), "-m", "manim", "render", "-v", "WARNING", "-s", "--resolution", "540,960",
                              "--media_dir", str(trabajo), str(prueba), "Prueba"], env=env, cwd=trabajo)
    png = next(trabajo.glob("images/**/*.png"), None)
    ok = codigo == 0 and png is not None
    marca(ok, f"fórmula de prueba (MathTex + Text con fuente del proyecto) en {time.perf_counter() - t0:.1f} s"
          + ("" if ok else "\n" + "\n".join("      " + l for l in salida.splitlines()[-12:])))
    if ok:
        info(f"Cuadro de prueba: {png}")
    print("Todo listo para escenas Manim." if not problemas else f"{problemas} problema(s): corrígelos antes de usar Manim.")
    return 1 if problemas else 0


def escena(a) -> int:
    video = ruta_video(a.video)
    ide = id_escena(a.escena)
    n = int(ide.split("_")[-1])
    destino = video / "escenas" / f"{ide}.py"
    if destino.exists() and not a.forzar:
        print(f"[vm][error] Ya existe {destino} (usa --forzar para reemplazarlo)")
        return 1
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(ESQUELETO.format(n=n, ide=ide), encoding="utf-8")
    info(f"Esqueleto creado: {destino}")
    if ide not in manim_escena.declaradas(video):
        info(f'Declárala en instrucciones.json: escenas[{n - 1}].visual.tipo = "manim" (sin eso, render la ignora).')
    return 0


def render(a) -> int:
    from comandos import render as r
    video = ruta_video(a.video)
    vigentes = manim_escena.escenas(video)
    if a.escena:
        ids = [id_escena(x) for x in a.escena.split(",") if x.strip()]
        faltan = [i for i in ids if i not in vigentes]
        if faltan:
            print(f"[vm][error] {', '.join(faltan)}: no es una escena Manim vigente (visual.tipo \"manim\" en el plan "
                  "y escenas/escena_NN.py)")
            return 1
    else:
        ids = list(vigentes)
        if not ids:
            print("[vm][error] El video no tiene escenas Manim (visual.tipo \"manim\" + escenas/escena_NN.py)")
            return 1
    argv = [str(video), "--escena", ",".join(str(int(i.split("_")[-1])) for i in ids)]
    if a.forzar:
        argv.append("--forzar")
    return r.main(argv)


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm manim", description=AYUDA)
    sub = ap.add_subparsers(dest="orden", required=True)
    sub.add_parser("doctor", help="comprueba venv-manim, manim, latex, ffmpeg y renderiza una fórmula de prueba")
    e = sub.add_parser("escena", help="crea escenas/escena_NN.py desde un esqueleto")
    e.add_argument("video")
    e.add_argument("escena", help="número de escena")
    e.add_argument("--forzar", action="store_true", help="reemplaza el .py si ya existe")
    r_ = sub.add_parser("render", help="renderiza solo las escenas Manim (con caché) a escenas/escena_NN.mp4")
    r_.add_argument("video")
    r_.add_argument("--escena", help="número o lista (p. ej. 2 o 2,5)")
    r_.add_argument("--forzar", action="store_true", help="ignora la caché")
    a = ap.parse_args(argv)
    return {"doctor": doctor, "escena": escena, "render": render}[a.orden](a)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
