"""Análisis estático del mundo compartido de un video (escenas/mundo.js o escenas/mundo/*.js).

Sirve a `vm piezas` y `vm ficha`: qué pieza define cada archivo y qué escenas la montan.
"""
from __future__ import annotations

import re
from pathlib import Path

from . import cache_render

# Campos de M que no son piezas.
_NO_PIEZAS = {"U", "V", "THREE", "plano", "inicio", "nombre", "tv", "usar", "estado", "estadoFinal"}
_RE_STR = re.compile(r"""(//[^\n]*|/\*.*?\*/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)""", re.S)


def _limpio(txt: str) -> str:
    """Mismo largo que txt, con comentarios y cadenas reemplazados por espacios (para leer la estructura)."""
    return _RE_STR.sub(lambda m: re.sub(r"[^\n]", " ", m.group(0)), txt)


def _claves_nivel1(limpio: str, ini: int) -> list[tuple[str, int]]:
    """Claves de un objeto JS cuyo '{' está en limpio[ini]: [(clave, posición)] a profundidad 1."""
    claves, prof, i = [], 0, ini
    while i < len(limpio):
        c = limpio[i]
        if c in "{[(":
            prof += 1
        elif c in "}])":
            prof -= 1
            if prof == 0:
                break
        elif prof == 1:
            m = re.compile(r"[A-Za-z_$][\w$]*(?=\s*(?::|\())").match(limpio, i)
            if m and (i == 0 or not (limpio[i - 1].isalnum() or limpio[i - 1] in "_$.")):
                prev = limpio[:i].rstrip()[-1:]
                if prev in ("{", ","):
                    claves.append((m.group(0), i))
                i = m.end()
                continue
        i += 1
    return claves


def definiciones(archivo: Path) -> dict[str, str]:
    """{id_pieza: texto de su definición} en un archivo de mundo."""
    txt = archivo.read_text(encoding="utf-8", errors="replace")
    limpio = _limpio(txt)
    salida: dict[str, str] = {}
    # VMMundo.pieza("id", …) y VMBiblioteca.mundo("id", "pieza_de_biblioteca", …)
    marcas = [m.start() for m in re.finditer(r"(?:\.pieza|VMBiblioteca\.mundo)\s*\(", limpio)]
    for k, ini in enumerate(marcas):
        fin = marcas[k + 1] if k + 1 < len(marcas) else len(txt)
        m = re.match(r"""(?:\.pieza|VMBiblioteca\.mundo)\s*\(\s*["'`]([\w$-]+)["'`]""", txt[ini:])
        if m:
            salida[m.group(1)] = txt[ini:fin]
    for m in re.finditer(r"\bpiezas\s*:\s*\{", limpio):
        ini = m.end() - 1
        claves = _claves_nivel1(limpio, ini)
        # fin del objeto
        prof, fin_obj = 0, len(txt)
        for j in range(ini, len(limpio)):
            prof += (limpio[j] == "{") - (limpio[j] == "}")
            if prof == 0:
                fin_obj = j
                break
        for k, (nombre, pos) in enumerate(claves):
            fin = claves[k + 1][1] if k + 1 < len(claves) else fin_obj
            salida[nombre] = txt[pos:fin]
    return salida


def archivos_de_mundo(video: Path) -> list[Path]:
    esc = video / "escenas"
    base = [esc / "mundo.js"] if (esc / "mundo.js").exists() else []
    return base + sorted((esc / "mundo").glob("*.js")) if (esc / "mundo").is_dir() else base


def mapa_piezas(video: Path) -> dict[str, dict]:
    """{id: {"archivo": ruta relativa a escenas/, "texto": definición}} (si hay duplicados, vale el último)."""
    esc = video / "escenas"
    mapa: dict[str, dict] = {}
    for f in archivos_de_mundo(video):
        for pid, texto in definiciones(f).items():
            mapa[pid] = {"archivo": f.relative_to(esc).as_posix(), "texto": texto}
    return mapa


def _dependencias(pid: str, mapa: dict[str, dict]) -> set[str]:
    texto = mapa[pid]["texto"]
    ids = set(re.findall(r"""\.usar\(\s*["'`]([\w$-]+)["'`]""", texto))
    ids |= {m for m in re.findall(r"\bM\.([A-Za-z_$][\w$]*)", texto) if m in mapa and m not in _NO_PIEZAS}
    ids.discard(pid)
    return {i for i in ids if i in mapa}


def piezas_de_escena(html: Path, mapa: dict[str, dict]) -> dict:
    """Qué carga y monta una escena: {"cargados": [archivos de mundo], "monta": [ids], "todas": bool,
    "sin_cargar": [ids montados cuyo archivo no carga la escena]}."""
    txt = html.read_text(encoding="utf-8", errors="replace")
    esc = html.parent
    cargados = [p.relative_to(esc.resolve()).as_posix() if esc.resolve() in p.parents else p.name
                for p in cache_render.archivos_mundo(html)]
    solicitadas: set[str] = set()
    todas = False
    montar = re.search(r"VMMundo\s*\.\s*montar\s*\(", txt)
    if montar:
        resto = txt[montar.end():montar.end() + 1500].split(";")[0]
        m = re.search(r"\bpiezas\s*:\s*\[([^\]]*)\]", resto, re.S)
        if m:
            solicitadas |= set(re.findall(r"""["'`]([\w$-]+)["'`]""", m.group(1)))
        else:
            todas = True
    solicitadas |= set(re.findall(r"""\.usar\(\s*["'`]([\w$-]+)["'`]""", txt))
    solicitadas |= {m for m in re.findall(r"\bM\.([A-Za-z_$][\w$]*)", txt) if m in mapa and m not in _NO_PIEZAS}
    monta = set(solicitadas)
    if todas:
        monta |= {p for p, d in mapa.items() if d["archivo"] in cargados}
    # dependencias transitivas
    pendientes = list(monta)
    while pendientes:
        p = pendientes.pop()
        if p in mapa:
            for d in _dependencias(p, mapa):
                if d not in monta:
                    monta.add(d)
                    pendientes.append(d)
    sin_cargar = sorted(p for p in monta if p not in mapa or mapa[p]["archivo"] not in cargados)
    return {"cargados": cargados, "monta": sorted(monta), "todas": todas, "sin_cargar": sin_cargar}
