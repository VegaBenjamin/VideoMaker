"""Subtítulos palabra por palabra (ASS, para quemar) y por frases (SRT) a partir de tiempos.json.

Uso:
    from vmlib import subtitulos
    op = subtitulos.opciones(instrucciones)              # instrucciones.subtitulos + config
    subtitulos.escribir(video_dir, op)                   # subtitulos.ass + subtitulos.srt
    subtitulos.bloque_en(tiempos, op, 2.3)               # texto visible en t = 2,3 s o None

Reglas de agrupación: bloques de hasta `max_palabras` palabras y ~22 caracteres; se corta en
puntuación fuerte (. ! ? ; : …), en comas cuando el bloque ya tiene 2 palabras, en pausas largas y
en los límites de escena. Un bloque queda visible hasta que empieza el siguiente o hasta 0,3 s
después de su última palabra.
"""
from __future__ import annotations

import re
import unicodedata
from pathlib import Path
from typing import Any

from . import FUENTES_DIR, config, info

ANCHO, ALTO = 1080, 1920
MAX_CARACTERES = 22
COLA_BLOQUE_S = 0.3          # cuánto sigue visible el bloque tras su última palabra
PAUSA_CORTE_S = 0.5          # pausa entre palabras que obliga a cortar el bloque
ESCALA_ACTIVA = 108          # % de tamaño de la palabra resaltada
ANCHO_MAX_BLOQUE = 700       # contratos §5.4: texto centrado en x = 540, de 190 a 890 (zona segura)
MARGEN_LATERAL = (ANCHO - ANCHO_MAX_BLOQUE) // 2
PUNTUACION_FUERTE = ".!?;:…"

_PALABRAS_SRT_MAX = 6
_SRT_LINEA_MAX = 42


# ----------------------------------------------------------------------------- opciones
def opciones(instr: dict[str, Any] | None = None) -> dict[str, Any]:
    """`config/videomaker.json` -> subtitulos, pisado por `instrucciones.subtitulos` (ignora nulos)."""
    op = dict(config().get("subtitulos", {}))
    for k, v in ((instr or {}).get("subtitulos") or {}).items():
        if v is not None:
            op[k] = v
    return op


def normalizar(texto: str) -> str:
    """Minúsculas, sin tildes ni puntuación (para comparar palabras)."""
    s = unicodedata.normalize("NFD", texto.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return "".join(c for c in s if c.isalnum())  # letras y cifras de cualquier alfabeto


# ----------------------------------------------------------------------------- bloques
def _palabras_de_escena(esc: dict[str, Any]) -> list[dict[str, Any]]:
    """Palabras de la escena con tiempos absolutos; los signos sueltos se pegan a la palabra previa."""
    out: list[dict[str, Any]] = []
    for p in esc.get("palabras", []):
        ini = p.get("inicio", esc["inicio"] + p.get("rel_inicio", 0.0))
        fin = p.get("fin", esc["inicio"] + p.get("rel_fin", ini))
        texto = str(p["texto"]).strip()
        if not texto:
            continue
        if not re.search(r"\w", texto) and out:
            out[-1]["texto"] += texto
            continue
        out.append({"texto": texto, "inicio": float(ini), "fin": float(max(fin, ini))})
    return out


def _termina_en(texto: str, signos: str) -> bool:
    return texto.rstrip("\"'»”)]").endswith(tuple(signos))


def bloques(tiempos: dict[str, Any], op: dict[str, Any] | None = None) -> list[dict[str, Any]]:
    """Lista de bloques: {inicio, fin, escena, palabras:[{texto, inicio, fin}]} con `fin` = fin visible."""
    op = op or opciones()
    max_pal = max(int(op.get("max_palabras", 3)), 1)
    res: list[dict[str, Any]] = []
    for e_i, esc in enumerate(tiempos["escenas"]):
        cur: list[dict[str, Any]] = []

        def cerrar() -> None:
            if cur:
                res.append({"escena": e_i, "escena_fin": float(esc["fin"]), "palabras": list(cur)})
                cur.clear()

        for w in _palabras_de_escena(esc):
            if cur:
                largo = sum(len(x["texto"]) for x in cur) + len(cur) + len(w["texto"])
                prev = cur[-1]
                if (len(cur) >= max_pal or largo > MAX_CARACTERES
                        or w["inicio"] - prev["fin"] > PAUSA_CORTE_S
                        or _termina_en(prev["texto"], PUNTUACION_FUERTE)
                        or (_termina_en(prev["texto"], ",") and len(cur) >= 2)):
                    cerrar()
            cur.append(w)
        cerrar()
    for i, b in enumerate(res):
        b["inicio"] = b["palabras"][0]["inicio"]
        ultimo = b["palabras"][-1]["fin"]
        fin = ultimo + COLA_BLOQUE_S
        if i + 1 < len(res):
            fin = min(fin, res[i + 1]["palabras"][0]["inicio"])
        fin = min(fin, b["escena_fin"])
        b["fin"] = max(fin, b["inicio"] + 0.05)
    return res


def _mostrar(texto: str, op: dict[str, Any]) -> str:
    return texto.upper() if op.get("mayusculas", True) else texto


def bloque_en(tiempos: dict[str, Any], op: dict[str, Any] | None, t: float) -> str | None:
    """Texto del bloque de subtítulos visible en el instante `t` (s), o None si no hay ninguno."""
    op = op or opciones()
    for b in bloques(tiempos, op):
        if b["inicio"] <= t < b["fin"]:
            return " ".join(_mostrar(w["texto"], op) for w in b["palabras"])
    return None


# ----------------------------------------------------------------------------- medición de texto
_cache_fuentes: dict[tuple, Any] = {}


def _archivo_fuente(nombre: str) -> Path | None:
    clave = re.sub(r"[^a-z0-9]", "", nombre.lower())
    for f in FUENTES_DIR.glob("*.ttf"):
        if re.sub(r"[^a-z0-9]", "", f.stem.lower()) == clave:
            return f
    return None


def _medidor(nombre: str, tamano: int):
    """Devuelve (ancho(texto) en px con la fuente real, factor ASS).

    `tamano` se interpreta como tamaño del em en píxeles (como en CSS). ASS usa la altura de celda
    (ascenso + descenso), por eso el tamaño que se escribe en el .ass es `tamano * factor`.
    """
    clave = (nombre, tamano)
    if clave in _cache_fuentes:
        return _cache_fuentes[clave]
    ruta = _archivo_fuente(nombre)
    res = (lambda s: 0.62 * tamano * len(s)), 1.0  # estimación si no hay fuente
    if ruta:
        try:
            from PIL import ImageFont
            fuente = ImageFont.truetype(str(ruta), tamano)
            asc, desc = fuente.getmetrics()
            res = (lambda s: fuente.getlength(s)), (asc + desc) / tamano
        except Exception:
            pass
    _cache_fuentes[clave] = res
    return res


def _distribuir_lineas(palabras: list[str], medir, ancho_max: float) -> tuple[list[list[str]], float]:
    """Una línea si cabe; si no, parte en dos por el punto que equilibra mejor. Devuelve (líneas, ancho)."""
    esp = medir(" ")
    ancho = lambda ws: sum(medir(w) for w in ws) + esp * (len(ws) - 1)  # noqa: E731
    una = ancho(palabras)
    if una * ESCALA_ACTIVA / 100 <= ancho_max or len(palabras) < 2:
        return [palabras], una
    mejor = min(range(1, len(palabras)), key=lambda i: max(ancho(palabras[:i]), ancho(palabras[i:])))
    lineas = [palabras[:mejor], palabras[mejor:]]
    return lineas, max(ancho(l) for l in lineas)


# ----------------------------------------------------------------------------- ASS
def _color_estilo(hex_: str, alfa: int = 0) -> str:
    h = hex_.lstrip("#")
    r, g, b = h[0:2], h[2:4], h[4:6]
    return f"&H{alfa:02X}{b}{g}{r}".upper()


def _color_tag(hex_: str) -> str:
    h = hex_.lstrip("#")
    return f"&H{h[4:6]}{h[2:4]}{h[0:2]}&".upper()


def _escapar(t: str) -> str:
    return t.replace("\\", "").replace("{", "(").replace("}", ")")


def _t_ass(s: float) -> str:
    cs = int(round(max(s, 0.0) * 100))
    return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"


def generar_ass(tiempos: dict[str, Any], op: dict[str, Any] | None = None) -> str:
    op = op or opciones()
    fuente = op.get("fuente", "Poppins ExtraBold")
    tam = int(op.get("tamano", 84))
    c_base, c_res = op.get("color", "#FFFFFF"), op.get("color_resaltado", "#FFE600")
    c_cont = op.get("contorno", "#000000")
    grosor = op.get("grosor_contorno", 6)
    y = int(op.get("posicion_y", 1300))
    medir, k_ass = _medidor(fuente, tam)
    # El contorno se dibuja hacia afuera del trazo: el texto en sí debe dejar ese grosor a cada lado
    # para que el bloque completo (con contorno y palabra resaltada) no pase de 700 px (x 190 a 890).
    ancho_max = ANCHO_MAX_BLOQUE - 2 * grosor

    cab = [
        "[Script Info]", "; Generado por VideoMaker (vmlib.subtitulos)", "ScriptType: v4.00+",
        f"PlayResX: {ANCHO}", f"PlayResY: {ALTO}", "WrapStyle: 2", "ScaledBorderAndShadow: yes",
        "YCbCr Matrix: None", "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, "
        "Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
        "Alignment, MarginL, MarginR, MarginV, Encoding",
        f"Style: Default,{fuente},{round(tam * k_ass)},{_color_estilo(c_base)},{_color_estilo(c_base)},"
        f"{_color_estilo(c_cont)},{_color_estilo('#000000', 0x70)},0,0,0,0,100,100,0,0,1,{grosor},"
        f"{max(int(grosor * 0.6), 2)},5,{MARGEN_LATERAL},{MARGEN_LATERAL},0,1",
        "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]
    eventos = []
    for b in bloques(tiempos, op):
        palabras = b["palabras"]
        textos = [_escapar(_mostrar(w["texto"], op)) for w in palabras]
        lineas, ancho_linea = _distribuir_lineas(textos, medir, ancho_max)
        tam_bloque = tam
        if ancho_linea * ESCALA_ACTIVA / 100 > ancho_max:  # palabra suelta demasiado ancha
            tam_bloque = max(int(tam * ancho_max / (ancho_linea * ESCALA_ACTIVA / 100)), 24)
        corte = len(lineas[0])
        for i, w in enumerate(palabras):
            ini = w["inicio"] if i > 0 else b["inicio"]
            fin = palabras[i + 1]["inicio"] if i + 1 < len(palabras) else b["fin"]
            if fin - ini < 0.02:
                continue
            partes = []
            for j, tx in enumerate(textos):
                if j == i:
                    partes.append(f"{{\\1c{_color_tag(c_res)}\\fscx{ESCALA_ACTIVA}\\fscy{ESCALA_ACTIVA}}}{tx}"
                                  f"{{\\1c{_color_tag(c_base)}\\fscx100\\fscy100}}")
                else:
                    partes.append(tx)
                if j + 1 < len(textos):
                    partes.append("\\N" if j + 1 == corte and len(lineas) > 1 else " ")
            cab_tags = f"{{\\an5\\pos({ANCHO // 2},{y})" + (f"\\fs{tam_bloque}" if tam_bloque != tam else "") + "}"
            eventos.append(f"Dialogue: 0,{_t_ass(ini)},{_t_ass(fin)},Default,,0,0,0,,{cab_tags}{''.join(partes)}")
    return "\n".join(cab + eventos) + "\n"


# ----------------------------------------------------------------------------- SRT
def _t_srt(s: float) -> str:
    ms = int(round(max(s, 0.0) * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def generar_srt(tiempos: dict[str, Any]) -> str:
    """Subtítulos por frase (hasta ~6 palabras u oración), sin etiquetas y con el texto original."""
    cues: list[dict[str, Any]] = []
    for esc in tiempos["escenas"]:
        cur: list[dict[str, Any]] = []
        for w in _palabras_de_escena(esc):
            if cur and (len(cur) >= _PALABRAS_SRT_MAX or _termina_en(cur[-1]["texto"], PUNTUACION_FUERTE)
                        or (_termina_en(cur[-1]["texto"], ",") and len(cur) >= 3)
                        or w["inicio"] - cur[-1]["fin"] > 0.8):
                cues.append({"p": list(cur), "fin_escena": esc["fin"]})
                cur.clear()
            cur.append(w)
        if cur:
            cues.append({"p": list(cur), "fin_escena": esc["fin"]})
    salida = []
    for i, c in enumerate(cues):
        ini, ult = c["p"][0]["inicio"], c["p"][-1]["fin"]
        fin = ult + 0.25
        if i + 1 < len(cues):
            fin = min(fin, cues[i + 1]["p"][0]["inicio"])
        fin = max(min(fin, c["fin_escena"]), ult, ini + 0.1)
        texto = " ".join(w["texto"] for w in c["p"])
        if len(texto) > _SRT_LINEA_MAX and len(c["p"]) > 1:
            mitad = min(range(1, len(c["p"])), key=lambda k: abs(
                len(" ".join(w["texto"] for w in c["p"][:k])) - len(" ".join(w["texto"] for w in c["p"][k:]))))
            texto = (" ".join(w["texto"] for w in c["p"][:mitad]) + "\n"
                     + " ".join(w["texto"] for w in c["p"][mitad:]))
        salida.append(f"{i + 1}\n{_t_srt(ini)} --> {_t_srt(fin)}\n{texto}\n")
    return "\n".join(salida)


# ----------------------------------------------------------------------------- escritura
def escribir(video: Path, op: dict[str, Any] | None = None) -> tuple[Path, Path]:
    """Escribe subtitulos.ass y subtitulos.srt en la carpeta del video."""
    from . import instrucciones, tiempos as leer_tiempos
    if op is None:
        op = opciones(instrucciones(video))
    t = leer_tiempos(video)
    ass, srt = video / "subtitulos.ass", video / "subtitulos.srt"
    ass.write_text(generar_ass(t, op), encoding="utf-8")
    srt.write_text(generar_srt(t), encoding="utf-8")
    n_bloques = len(bloques(t, op))
    info(f"Subtítulos: {n_bloques} bloques -> {ass.name}, {srt.name}")
    return ass, srt
