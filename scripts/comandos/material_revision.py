"""Prepara en revision/ el material que leen los tres revisores independientes (etapa 6)."""
from __future__ import annotations

import argparse
import io
import random
import re
import shutil
import statistics
import subprocess
import sys
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFont

import vmlib
from vmlib import FUENTES_DIR, RAIZ, aviso, escribir_json, info, leer_json, ruta_video
from vmlib.zonas import superponer_zonas

AYUDA = "Prepara fotogramas y datos en revision/ para los revisores de zonas, sincronía y ritmo"

MARGEN_ESCENA_S = 0.15       # no se eligen instantes en los primeros/últimos 0,15 s de cada escena
POR_ESCENA = 2
MAX_INSTANTES = 8
VENTANA_FRASE_S = 1.5
UMBRAL_CAMBIO = 0.4          # índice (0-100) por debajo del cual dos muestras seguidas son «casi iguales»
TRAMO_SIN_CAMBIO_S = 1.5
CALIDAD_JPEG = 82
ZONAS_TAM = (720, 1280)
GENERAL_TAM = (540, 960)


# ----------------------------------------------------------------------------- utilidades de imagen
def cuadro(video: Path, t: float, tam: tuple[int, int]) -> Image.Image:
    """Cuadro del video en el segundo t, reducido a tam (ancho, alto)."""
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-ss", f"{max(t, 0):.3f}", "-i", str(video),
         "-frames:v", "1", "-vf", f"scale={tam[0]}:{tam[1]}", "-f", "image2pipe", "-c:v", "png", "-"],
        capture_output=True)
    if res.returncode != 0 or not res.stdout:
        raise SystemExit(f"[vm] No pude extraer el cuadro en t={t:.2f} s: {res.stderr.decode('utf-8', 'replace')[-400:]}")
    return Image.open(io.BytesIO(res.stdout)).convert("RGB")


def guardar_jpeg(img: Image.Image, ruta: Path) -> None:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    img.save(ruta, "JPEG", quality=CALIDAD_JPEG, optimize=True)


def fuente(tam: int) -> ImageFont.ImageFont:
    try:
        return ImageFont.truetype(str(FUENTES_DIR / "Poppins-Bold.ttf"), tam)
    except OSError:
        return ImageFont.load_default()


def rotular(img: Image.Image, texto: str, tam: int = 26) -> Image.Image:
    img = img.copy()
    d = ImageDraw.Draw(img)
    f = fuente(tam)
    caja = d.textbbox((0, 0), texto, font=f)
    d.rectangle([0, 0, caja[2] + 16, caja[3] + 14], fill=(0, 0, 0))
    d.text((8, 4), texto, font=f, fill=(255, 255, 0))
    return img


def decodificar(video: Path, fps: float, ancho: int, alto: int, formato: str,
                fps_video: float = 30) -> np.ndarray:
    """Decodifica en bruto una muestra cada 1/fps segundos. formato: gray o rgb24.

    Se eligen cuadros exactos (el cuadro k-ésimo corresponde a t = k/fps); el filtro `fps` de
    FFmpeg redondea al cuadro más cercano y desplazaba cada muestra ~0,5 s.
    """
    canales = 1 if formato == "gray" else 3
    paso = max(1, round(fps_video / fps))
    res = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(video), "-an",
         "-vf", f"select='not(mod(n\\,{paso}))',scale={ancho}:{alto}", "-fps_mode", "vfr",
         "-pix_fmt", formato, "-f", "rawvideo", "-"],
        capture_output=True)
    datos = np.frombuffer(res.stdout, dtype=np.uint8)
    n = datos.size // (ancho * alto * canales)
    forma = (n, alto, ancho) if canales == 1 else (n, alto, ancho, 3)
    return datos[: n * ancho * alto * canales].reshape(forma)


# ----------------------------------------------------------------------------- subtítulos
def _seg_ass(txt: str) -> float:
    h, m, s = txt.strip().split(":")
    return int(h) * 3600 + int(m) * 60 + float(s)


def leer_eventos_ass(ruta: Path) -> list[dict[str, Any]]:
    """Eventos Dialogue de un .ass: [{inicio, fin, texto}] con el texto sin etiquetas de formato."""
    if not ruta.is_file():
        return []
    eventos = []
    for linea in ruta.read_text(encoding="utf-8-sig", errors="replace").splitlines():
        if not linea.startswith("Dialogue:"):
            continue
        campos = linea[len("Dialogue:"):].split(",", 9)
        if len(campos) < 10:
            continue
        texto = re.sub(r"\{[^}]*\}", "", campos[9])
        texto = re.sub(r"\\[Nnh]", " ", texto)
        texto = re.sub(r"\s+", " ", texto).strip()
        try:
            eventos.append({"inicio": _seg_ass(campos[1]), "fin": _seg_ass(campos[2]), "texto": texto})
        except ValueError:
            continue
    return eventos


# ----------------------------------------------------------------------------- zonas
def preparar_zonas(video: Path, ins: dict, tiempos: dict, notas: list[str]) -> int:
    carpeta = video / "revision" / "fotogramas" / "zonas"
    shutil.rmtree(carpeta, ignore_errors=True)
    plataformas = ins.get("plataformas") or None
    fin_video = tiempos["duracion_total"] - 1.5 / tiempos["fps"]
    n = 0
    for e in tiempos["escenas"]:
        for pct in (15, 50, 85):
            t = min(e["inicio"] + e["duracion"] * pct / 100.0, fin_video)
            img = superponer_zonas(cuadro(video / "video_final.mp4", t, ZONAS_TAM), plataformas)
            guardar_jpeg(img, carpeta / f"{e['id']}_p{pct:02d}_t{t:06.2f}.jpg")
            n += 1
    zdom = video / "revision" / "zonas_dom.json"
    script = RAIZ / "scripts" / "comandos" / "zonas.py"
    if zdom.is_file():
        notas.append("zonas_dom.json ya existía; no se volvió a medir.")
    elif not script.is_file():
        notas.append("zonas_dom.json NO se generó: el comando `zonas` (scripts/comandos/zonas.py) aún no existe.")
        aviso(notas[-1])
    else:
        res = subprocess.run([sys.executable, str(RAIZ / "scripts" / "vm.py"), "zonas", str(video)],
                             capture_output=True, text=True, encoding="utf-8", errors="replace")
        if res.returncode == 0 and zdom.is_file():
            notas.append("zonas_dom.json generado con el comando `zonas`.")
        else:
            cola = (res.stderr or res.stdout or "").strip()[-300:]
            notas.append(f"zonas_dom.json NO se generó: el comando `zonas` falló (código {res.returncode}): {cola}")
            aviso(notas[-1])
    return n


# ----------------------------------------------------------------------------- sincronía
def elegir_instantes(tiempos: dict, rng: random.Random) -> list[dict[str, Any]]:
    def azar(e: dict, previos: list[float]) -> float | None:
        lo, hi = e["inicio"] + MARGEN_ESCENA_S, e["fin"] - MARGEN_ESCENA_S
        if e.get("palabras"):  # mejor donde hay voz, para que la comprobación sea útil
            a, b = max(lo, e["palabras"][0]["inicio"]), min(hi, e["palabras"][-1]["fin"])
            if b - a >= 0.3:
                lo, hi = a, b
        if hi <= lo:
            return None
        for _ in range(20):
            t = round(rng.uniform(lo, hi), 2)
            if all(abs(t - p) >= 0.5 for p in previos):
                return t
        return None

    escenas = list(tiempos["escenas"])
    orden = escenas[:]
    rng.shuffle(orden)
    elegidos: dict[str, list[float]] = {e["id"]: [] for e in escenas}
    total = 0
    for ronda in range(POR_ESCENA):  # primero 1 por escena (al azar de orden), luego el 2.º
        for e in orden:
            if total >= MAX_INSTANTES:
                break
            t = azar(e, elegidos[e["id"]])
            if t is not None:
                elegidos[e["id"]].append(t)
                total += 1
    salida = []
    for e in escenas:
        for t in sorted(elegidos[e["id"]]):
            salida.append((e, t))
    return [{"escena": e, "t": t} for e, t in salida]


def palabra_en(e: dict, t: float) -> tuple[str | None, bool]:
    """(palabra, entre_palabras): la que suena en t, o la última dicha si cae en una pausa."""
    previa = None
    for p in e.get("palabras", []):
        if p["inicio"] <= t <= p["fin"]:
            return p["texto"], False
        if p["fin"] < t:
            previa = p["texto"]
    return previa, True


def preparar_sincronia(video: Path, ins: dict, tiempos: dict, semilla: int) -> int:
    carpeta = video / "revision" / "fotogramas" / "sincronia"
    shutil.rmtree(carpeta, ignore_errors=True)
    rng = random.Random(semilla)
    eventos = leer_eventos_ass(video / "subtitulos.ass")
    por_id = {e["id"]: e for e in ins.get("escenas", [])}
    items = []
    for k, sel in enumerate(elegir_instantes(tiempos, rng), 1):
        e, t = sel["escena"], sel["t"]
        palabra, entre = palabra_en(e, t)
        frase = " ".join(p["texto"] for p in e.get("palabras", [])
                         if p["fin"] >= t - VENTANA_FRASE_S and p["inicio"] <= t + VENTANA_FRASE_S)
        activos = [ev["texto"] for ev in eventos if ev["inicio"] <= t < ev["fin"]]
        ie = por_id.get(e["id"], {})
        archivo = f"sinc_{k:02d}_{e['id']}_t{t:06.2f}.jpg"
        guardar_jpeg(cuadro(video / "video_final.mp4", t, GENERAL_TAM), carpeta / archivo)
        # Segundo cuadro 0,3 s después (dentro de la misma escena) para distinguir movimiento.
        t2 = round(min(t + 0.3, e["fin"] - 2.0 / tiempos["fps"]), 2)
        archivo2 = f"sinc_{k:02d}_{e['id']}_t{t2:06.2f}_despues.jpg"
        guardar_jpeg(cuadro(video / "video_final.mp4", t2, GENERAL_TAM), carpeta / archivo2)
        items.append({
            "n": k, "escena": e["id"], "t": t, "t_en_escena": round(t - e["inicio"], 2),
            "fotograma": f"fotogramas/sincronia/{archivo}",
            "fotograma_despues": {"t": t2, "archivo": f"fotogramas/sincronia/{archivo2}"},
            "palabra_dicha": palabra,
            "entre_palabras": entre,
            "frase_alrededor": frase,
            "subtitulo_esperado": activos,
            "narracion_escena": ie.get("narracion", e.get("texto", "")),
            "texto_pantalla": ie.get("texto_pantalla", []),
            "visual_descripcion": ie.get("visual", {}).get("descripcion", ""),
        })
    escribir_json(video / "revision" / "sincronia.json", {"version": 1, "semilla": semilla, "instantes": items})
    return len(items)


# ----------------------------------------------------------------------------- ritmo y gancho
def preparar_ritmo(video: Path, ins: dict, tiempos: dict) -> dict[str, Any]:
    carpeta = video / "revision" / "fotogramas" / "ritmo"
    shutil.rmtree(carpeta, ignore_errors=True)
    ruta = video / "video_final.mp4"
    dur = float(tiempos["duracion_total"])
    fps = tiempos["fps"]
    ultimo = dur - 1.5 / fps  # el ultimo cuadro entero

    # 1) cuadros del gancho (cada 0,5 s hasta 3 s) y del cierre (cada 1 s en los últimos 3 s)
    puntos: list[tuple[str, float]] = []
    t = 0.0
    while t <= min(3.0, ultimo) + 1e-9:
        puntos.append(("inicio", round(t, 2)))
        t += 0.5
    for d in (3.0, 2.0, 1.0):
        if dur - d > 3.0:
            puntos.append(("final", round(dur - d, 2)))
    puntos.append(("final", round(ultimo, 2)))
    archivos = []
    for zona, t in puntos:
        a = f"ritmo_{zona}_t{t:06.2f}.jpg"
        guardar_jpeg(rotular(cuadro(ruta, t, GENERAL_TAM), f"{t:.2f} s"), carpeta / a)
        archivos.append({"zona": zona, "t": t, "archivo": f"fotogramas/ritmo/{a}"})

    # 2) hoja de contacto: 1 cuadro/s de todo el video, rotulado con el segundo y la escena
    ancho, alto, cols = 180, 320, 8
    rgb = decodificar(ruta, 1, ancho, alto, "rgb24", fps)
    filas = (len(rgb) + cols - 1) // cols
    hoja = Image.new("RGB", (cols * ancho, filas * alto), (20, 20, 20))
    def escena_de(seg: float) -> str:
        for e in tiempos["escenas"]:
            if e["inicio"] <= seg < e["fin"]:
                return e["id"][-2:]
        return tiempos["escenas"][-1]["id"][-2:]
    for i, cuad in enumerate(rgb):
        tile = rotular(Image.fromarray(cuad), f"{i} s · e{escena_de(i)}", 20)
        hoja.paste(tile, ((i % cols) * ancho, (i // cols) * alto))
    guardar_jpeg(hoja, video / "revision" / "hoja_ritmo.jpg")

    # 3) cambio visual a 2 cuadros/s
    gris = decodificar(ruta, 2, 108, 192, "gray", fps).astype(np.int16)
    serie = []
    for i in range(1, len(gris)):
        dif = float(np.abs(gris[i] - gris[i - 1]).mean()) / 255.0 * 100.0
        serie.append({"t": round(i * 0.5, 2), "cambio": round(dif, 3)})
    quietos = []
    i = 0
    while i < len(serie):
        if serie[i]["cambio"] < UMBRAL_CAMBIO:
            j = i
            while j + 1 < len(serie) and serie[j + 1]["cambio"] < UMBRAL_CAMBIO:
                j += 1
            desde, hasta = round(serie[i]["t"] - 0.5, 2), serie[j]["t"]
            if hasta - desde > TRAMO_SIN_CAMBIO_S + 1e-9:
                quietos.append({"desde": desde, "hasta": hasta, "duracion": round(hasta - desde, 2),
                                "escena": escena_id(tiempos, desde)})
            i = j + 1
        else:
            i += 1

    # 4) escenas, cortes y palabras por segundo
    props = {e["id"]: e for e in ins.get("escenas", [])}
    escenas = []
    for e in tiempos["escenas"]:
        n = len(e.get("palabras", []))
        escenas.append({
            "id": e["id"], "proposito": props.get(e["id"], {}).get("proposito"),
            "inicio": e["inicio"], "fin": e["fin"], "duracion": e["duracion"],
            "palabras": n, "palabras_por_segundo": round(n / e["duracion"], 2) if e["duracion"] else 0,
            "texto_pantalla": props.get(e["id"], {}).get("texto_pantalla", []),
            "visual_tipo": props.get(e["id"], {}).get("visual", {}).get("tipo"),
        })
    cortes = [e["inicio"] for e in tiempos["escenas"][1:]]
    ventanas = []
    d0 = 0.0
    while d0 < dur - 1e-9:
        d1 = min(d0 + 10.0, dur)
        c = sum(1 for x in cortes if d0 <= x < d1)
        ventanas.append({"desde": d0, "hasta": round(d1, 2), "cortes": c,
                         "cortes_por_10s": round(c * 10.0 / (d1 - d0), 2)})
        d0 += 10.0
    total_pal = sum(e["palabras"] for e in escenas)
    datos = {
        "version": 1, "duracion_total": dur, "fps": fps,
        "hoja_contacto": "hoja_ritmo.jpg",
        "fotogramas": archivos,
        "escenas": escenas,
        "cortes": {"instantes": cortes, "total": len(cortes),
                   "por_10s": round(len(cortes) * 10.0 / dur, 2) if dur else 0, "ventanas_10s": ventanas},
        "palabras": {"total": total_pal, "por_segundo_global": round(total_pal / dur, 2) if dur else 0},
        "cambio_visual": {
            "muestreo_cuadros_por_s": 2, "escala": "diferencia media absoluta entre muestras seguidas, 0-100",
            "umbral_casi_sin_cambio": UMBRAL_CAMBIO,
            "media": round(statistics.mean(s["cambio"] for s in serie), 3) if serie else 0,
            "mediana": round(statistics.median(s["cambio"] for s in serie), 3) if serie else 0,
            "serie": serie,
            "tramos_sin_cambio_mayores_a_1_5s": quietos,
        },
    }
    escribir_json(video / "revision" / "ritmo.json", datos)
    return datos


def escena_id(tiempos: dict, t: float) -> str | None:
    for e in tiempos["escenas"]:
        if e["inicio"] <= t < e["fin"]:
            return e["id"]
    return None


# ----------------------------------------------------------------------------- README
def escribir_readme(video: Path, semilla: int, n_zonas: int, n_sinc: int, ritmo: dict, notas: list[str]) -> None:
    texto = f"""# Material para los revisores

Generado por `.\\vm.cmd material-revision` (semilla de sincronía: {semilla}). Cada revisor lee SOLO su
material y no ve el informe de los otros. Rutas relativas a `revision/`.

## Revisor de zonas seguras (Haiku)
- `fotogramas/zonas/` — {n_zonas} JPEG de 720×1280: por escena, cuadros del video final al 15, 50 y 85 % de
  la escena (`<escena>_p15_t<seg>.jpg`). Todo lo que queda fuera del rectángulo seguro (borde verde) está
  sombreado; las líneas de color marcan hasta dónde llega la interfaz de cada app (con su nombre).
- `zonas_dom.json` — medición en el navegador, en 5 instantes por escena, de las cajas de textos y elementos
  `data-importante`. Lista SOLO los que incumplen (con su caja en px de 1080×1920); lo que no aparece está
  dentro de la zona segura. Trae `rect_seguro` y `franja_subtitulos` (si existe; ver notas). Además trae
  `solapes` (textos o cifras que se cruzan con otro texto o elemento importante, `tipo: "cajas"`, o que quedan
  sobre un fondo con trazos, `tipo: "fondo_recargado"`; `cifra: true` marca los que implican números) y
  `centrado` / `avisos_centrado` / `bloques_anchos` (contenido corrido respecto de x = 540 y bloques de texto
  de más de 700 px). Confirma cada solape y cada aviso de centrado mirando el fotograma de esa escena.
- `../instrucciones.json`: plataformas, `texto_pantalla` y `subtitulos.posicion_y`.
- `borde_minimo` de `config/zonas_seguras.json` se mide desde el borde del lienzo, no desde la zona segura.

## Revisor de sincronía (Haiku)
- `sincronia.json` — {n_sinc} instantes al azar (semilla {semilla}): escena, segundo, palabra que se dice,
  frase alrededor (±1,5 s), subtítulo esperado en ese instante, narración, `texto_pantalla` y descripción visual.
  `subtitulo_esperado` es el bloque quemado en el video (de `subtitulos.ass`); el `.srt` agrupa por frases
  y no sirve para comparar.
- `fotogramas/sincronia/` — por instante, dos JPEG de 540×960 del `video_final.mp4` con los subtítulos
  quemados: el del instante y otro 0,3 s después (`…_despues.jpg`), para distinguir qué se está moviendo.
- `../tiempos.json` si necesitas el instante exacto de otras palabras.
- Pregunta: lo que se ve (y el subtítulo quemado) ¿coincide con lo que se está diciendo en ese segundo?

## Revisor de ritmo y gancho (Sonnet)
- `ritmo.json` — límites y duración de cada escena, cortes por cada 10 s, palabras por segundo, índice de
  cambio visual a 2 cuadros/s y tramos de más de 1,5 s casi sin cambio ({len(ritmo['cambio_visual']['tramos_sin_cambio_mayores_a_1_5s'])} detectados).
- `fotogramas/ritmo/` — cuadros rotulados con el segundo: cada 0,5 s de los primeros 3 s y cada 1 s de los últimos 3 s.
- `hoja_ritmo.jpg` — hoja de contacto con 1 cuadro por segundo de todo el video (rótulo `<seg> s · e<escena>`).
- `../guion.md` (gancho elegido) para contrastar con lo que realmente se ve y oye al inicio.

## Notas de esta corrida
""" + "\n".join(f"- {n}" for n in (notas or ["Sin novedades."])) + "\n"
    (video / "revision" / "README.md").write_text(texto, encoding="utf-8")


# ----------------------------------------------------------------------------- principal
def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="material-revision", description=AYUDA)
    ap.add_argument("video", help="ruta de la carpeta del video o su nombre dentro de videos/")
    ap.add_argument("--semilla", type=int, default=None, help="semilla de los instantes al azar (si no, se sortea y se guarda)")
    args = ap.parse_args(argv)

    video = ruta_video(args.video)
    for req in ("video_final.mp4", "tiempos.json", "instrucciones.json"):
        if not (video / req).is_file():
            raise SystemExit(f"[vm] Falta {req} en {video.name}: genera primero las etapas anteriores.")
    ins, tiempos = leer_json(video / "instrucciones.json"), leer_json(video / "tiempos.json")
    semilla = args.semilla if args.semilla is not None else random.SystemRandom().randrange(1, 1_000_000)
    notas: list[str] = []
    (video / "revision").mkdir(exist_ok=True)

    info("Zonas seguras...")
    n_zonas = preparar_zonas(video, ins, tiempos, notas)
    info("Sincronía...")
    n_sinc = preparar_sincronia(video, ins, tiempos, semilla)
    info("Ritmo y gancho...")
    ritmo = preparar_ritmo(video, ins, tiempos)
    if not (video / "subtitulos.ass").is_file():
        notas.append("No hay subtitulos.ass: `subtitulo_esperado` queda vacío en sincronia.json.")
    escribir_readme(video, semilla, n_zonas, n_sinc, ritmo, notas)
    info(f"Material listo en {video / 'revision'}: {n_zonas} cuadros de zonas, {n_sinc} instantes de sincronía "
         f"(semilla {semilla}), {len(ritmo['fotogramas'])} cuadros de ritmo + hoja de contacto.")
    return 0
