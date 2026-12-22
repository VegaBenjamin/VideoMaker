"""Escenas hechas con Manim Community (fórmulas y animación matemática al estilo 3Blue1Brown).

Una escena es de Manim cuando el plan la declara (`escenas[i].visual.tipo == "manim"`) y existe
`escenas/escena_NN.py`. `render` la ejecuta en el entorno aparte `~/.videomaker/venv-manim` (Manim no
corre en el venv del proyecto) y normaliza el resultado con ffmpeg al mismo códec, pixel format, tamaño
y número exacto de cuadros que las escenas HTML, de modo que `unificar` no distingue unas de otras.

Clave de caché: hash del `.py`, de `motor/manim/vm_manim.py`, de la entrada de la escena en tiempos.json,
fps, lienzo y paleta del plan. Las claves viven en `escenas/.render_cache.json`, junto a las de las HTML.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import subprocess
import time
from pathlib import Path

from . import HOME, MOTOR_DIR, TMP, args_codec_video, leer_json
from . import motor_fijo
from .formato import lienzo

TIPO = "manim"
BASE = MOTOR_DIR / "manim" / "vm_manim.py"
VENV = HOME / "venv-manim"
_RE_CLASE = re.compile(r"^class\s+(\w+)\s*\(\s*(?:\w+\.)?(EscenaVM\w*|\w*Escena\w*)\s*\)", re.M)


def python_manim() -> Path:
    """Python del entorno de Manim (puede no existir: ver `.\\vm.cmd manim doctor`)."""
    return VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def declaradas(video: Path) -> list[str]:
    """Ids de las escenas que el plan marca como Manim (`visual.tipo == "manim"`)."""
    ruta = video / "instrucciones.json"
    if not ruta.exists():
        return []
    try:
        datos = leer_json(ruta)
        return [e["id"] for e in datos.get("escenas", [])
                if str((e.get("visual") or {}).get("tipo", "")).strip().lower() == TIPO]
    except Exception:  # noqa: BLE001
        return []


def escenas(video: Path) -> dict[str, Path]:
    """{id: ruta del .py} de las escenas Manim vigentes: declaradas en el plan y con su .py."""
    esc = video / "escenas"
    return {i: esc / f"{i}.py" for i in declaradas(video) if (esc / f"{i}.py").is_file()}


def _paleta(video: Path) -> list:
    try:
        return (leer_json(video / "instrucciones.json").get("estilo") or {}).get("paleta") or []
    except Exception:  # noqa: BLE001
        return []


def base_de(video: Path) -> Path:
    """vm_manim.py que usa el video: el del proyecto o la versión fijada en motor.lock."""
    clave_fija = motor_fijo.leer(video).get("motor/manim/vm_manim.py")
    if not clave_fija or (BASE.exists() and motor_fijo.sha1(BASE.read_bytes()) == clave_fija):
        return BASE
    copia = TMP / "manim_base" / clave_fija / BASE.name
    if not copia.is_file():
        copia.parent.mkdir(parents=True, exist_ok=True)
        copia.write_bytes(motor_fijo.objeto(clave_fija).read_bytes())
    return copia


def clave(video: Path, py: Path, entrada: dict, fps: int) -> str:
    h = hashlib.sha1()
    h.update(py.read_bytes())
    base = base_de(video)
    h.update(b"\n--base--\n" + (base.read_bytes() if base.exists() else b""))
    e = entrada
    datos = {"id": e.get("id"), "duracion": e.get("duracion"), "cuadros": e.get("cuadros"), "fps": fps,
             "texto": e.get("texto"),
             "palabras": [[w.get("texto"), w.get("rel_inicio"), w.get("rel_fin")] for w in e.get("palabras", [])],
             "lienzo": list(lienzo(video)), "paleta": _paleta(video), "motor": TIPO}
    h.update(json.dumps(datos, sort_keys=True, ensure_ascii=False).encode("utf-8"))
    return h.hexdigest()


def nombre_clase(py: Path) -> str | None:
    m = _RE_CLASE.search(py.read_text(encoding="utf-8", errors="replace"))
    return m.group(1) if m else None


def _normalizar(crudo: Path, salida: Path, fps: int, cuadros: int, ancho: int, alto: int) -> str | None:
    """Pasa el mp4 de Manim al códec/tamaño/cuadros del proyecto (congela el último cuadro o recorta)."""
    filtro = (f"fps={fps},scale={ancho}:{alto}:flags=accurate_rnd+full_chroma_int+bicubic:"
              "out_color_matrix=bt709:out_range=tv,tpad=stop_mode=clone:stop=-1,format=yuv420p")
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(crudo), "-vf", filtro,
           *args_codec_video(18), "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
           "-color_range", "tv", "-r", str(fps), "-frames:v", str(cuadros), "-an", "-movflags", "+faststart", str(salida)]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    return None if r.returncode == 0 else (r.stderr or "ffmpeg falló")[-1500:]


def renderizar(video: Path, ide: str, py: Path, entrada: dict, fps: int, carpeta: Path | None = None) -> dict:
    """Renderiza una escena Manim a escenas/<ide>.mp4. Devuelve estadísticas o {'error': ...}."""
    t0 = time.perf_counter()
    cuadros = int(entrada["cuadros"])
    ancho, alto = lienzo(video)
    py_manim = python_manim()
    if not py_manim.exists():
        return {"id": ide, "error": f"no existe el entorno de Manim ({VENV}); instálalo (ver `.\\vm.cmd manim doctor`)"}
    clase = nombre_clase(py)
    if not clase:
        return {"id": ide, "error": f"{py.name}: no encuentro una clase que herede de EscenaVM (motor/manim/vm_manim.py)"}
    trabajo = TMP / "manim" / f"{video.name}_{ide}"
    trabajo.mkdir(parents=True, exist_ok=True)
    for viejo in (trabajo / "videos").glob("**/*.mp4") if (trabajo / "videos").exists() else []:
        viejo.unlink(missing_ok=True)
    env = dict(os.environ, VM_VIDEO=str(video), VM_ESCENA=ide, PYTHONUTF8="1", PYTHONIOENCODING="utf-8")
    env["PYTHONPATH"] = str(base_de(video).parent) + os.pathsep + env.get("PYTHONPATH", "")
    cmd = [str(py_manim), "-m", "manim", "render", "-v", "WARNING", "--progress_bar", "none", "--format", "mp4", "--fps", str(fps),
           "--resolution", f"{ancho},{alto}", "--media_dir", str(trabajo), "--disable_caching",
           "-o", ide, str(py), clase]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", env=env, cwd=trabajo)
    crudos = sorted((trabajo / "videos").glob(f"**/{ide}.mp4"), key=lambda p: p.stat().st_mtime) \
        if (trabajo / "videos").exists() else []
    if r.returncode != 0 or not crudos:
        cola = "\n".join(((r.stderr or "") + (r.stdout or "")).strip().splitlines()[-18:])
        return {"id": ide, "error": f"Manim falló en {py.name}:\n{cola}"}
    t_manim = time.perf_counter() - t0
    tmp = TMP / "render" / f"{video.name}_{ide}.mp4"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    problema = _normalizar(crudos[-1], tmp, fps, cuadros, ancho, alto)
    if problema:
        tmp.unlink(missing_ok=True)
        return {"id": ide, "error": f"FFmpeg falló normalizando {ide}:\n{problema}"}
    destino = (carpeta or video / "escenas") / f"{ide}.mp4"
    destino.parent.mkdir(exist_ok=True)
    destino.unlink(missing_ok=True)
    shutil.move(str(tmp), str(destino))
    crudos[-1].unlink(missing_ok=True)
    avisos = [l.strip() for l in (r.stderr or "").splitlines() if l.strip() and "[VM]" in l]
    return {"id": ide, "cuadros": cuadros, "segundos": time.perf_counter() - t0, "manim_s": t_manim,
            "avisos": list(dict.fromkeys(avisos))}


def html_sin_manim(video: Path, solo: str | int | None = None) -> list[tuple[str, Path]]:
    """Como `html_escenas`, pero omite las escenas Manim (no tienen DOM). Sin escenas HTML devuelve []."""
    from .navegador import html_escenas, id_escena
    manim = set(escenas(video))
    esc = video / "escenas"
    if solo is not None:
        ids = [id_escena(x) for x in str(solo).split(",") if x.strip()]
        ids = [i for i in ids if not (i in manim and not (esc / f"{i}.html").exists())]
        return html_escenas(video, ",".join(ids)) if ids else []
    return [(r.stem, r) for r in sorted(esc.glob("escena_*.html"))] if esc.exists() else []


def cuadro_mp4(mp4: Path, t: float, ancho: int | None = None) -> bytes:
    """JPEG del cuadro en el segundo `t` de un mp4 (para hojas de contacto de escenas Manim)."""
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-ss", f"{max(t, 0):.3f}", "-i", str(mp4),
           "-frames:v", "1"]
    filtro = (f"scale={ancho}:-2," if ancho else "") + "scale=in_range=tv:out_range=pc,format=yuvj420p"
    cmd += ["-vf", filtro, "-q:v", "3", "-f", "image2pipe", "-vcodec", "mjpeg", "-"]
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode != 0 or not r.stdout:
        raise RuntimeError(f"no pude extraer un cuadro de {mp4.name}: {r.stderr.decode('utf-8', 'replace')[-300:]}")
    return r.stdout
