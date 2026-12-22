"""Lectura de la sección `## Texto` de guion.md y su bloqueo (guion.lock).

En la sección, cada línea de narración es una cita de Markdown (`> texto`, opcionalmente
`> [PERSONAJE] texto`) y el texto en pantalla va en líneas `Pantalla: …`; el resto del guion es prosa libre.
"""
from __future__ import annotations

import hashlib
import re
from pathlib import Path

from . import ahora_iso, escribir_json, leer_json
from .tts.palabras import normalizar, tokenizar

_RE_SECCION = re.compile(r"^##\s+Texto\s*$", re.I | re.M)
_RE_PERSONAJE = re.compile(r"^\[([^\]\n]{1,40})\]\s*")


def leer_texto(guion: Path) -> dict | None:
    """{"narracion": [(personaje|None, texto)], "pantalla": [str]} o None si no hay sección `## Texto` con citas."""
    if not guion.exists():
        return None
    txt = guion.read_text(encoding="utf-8", errors="replace")
    m = _RE_SECCION.search(txt)
    if not m:
        return None
    resto = txt[m.end():]
    fin = re.search(r"^##\s", resto, re.M)
    cuerpo = resto[: fin.start()] if fin else resto
    narracion, pantalla = [], []
    for linea in cuerpo.splitlines():
        l = linea.strip()
        if l.startswith(">"):
            t = l.lstrip(">").strip()
            pm = _RE_PERSONAJE.match(t)
            if pm:
                t = t[pm.end():]
            if t:
                narracion.append((pm.group(1) if pm else None, t))
        elif re.match(r"^Pantalla\s*:", l, re.I):
            pantalla.append(l.split(":", 1)[1].strip())
    if not narracion and not pantalla:
        return None
    return {"narracion": narracion, "pantalla": pantalla}


def palabras(textos: list[str]) -> list[tuple[str, str]]:
    """[(normalizada, original)] de una lista de narraciones, en orden y sin marcas `[PERSONAJE]`."""
    salida = []
    for t in textos:
        t = _RE_PERSONAJE.sub("", t.strip())
        for tok in tokenizar(t):
            n = normalizar(tok)
            if n:
                salida.append((n, tok))
    return salida


def huella(pares: list[tuple[str, str]]) -> str:
    return hashlib.sha1(" ".join(n for n, _ in pares).encode("utf-8")).hexdigest()


def primera_diferencia(a: list[tuple[str, str]], b: list[tuple[str, str]], contexto: int = 4) -> str | None:
    """Describe la primera palabra distinta entre dos secuencias (a = guion, b = instrucciones)."""
    for i in range(max(len(a), len(b))):
        if i >= len(a) or i >= len(b) or a[i][0] != b[i][0]:
            def cerca(s):
                ini = max(0, i - contexto)
                trozo = [x[1] for x in s[ini:i]] + ["[" + (s[i][1] if i < len(s) else "(fin)") + "]"] + [x[1] for x in s[i + 1:i + 1 + contexto]]
                return ("… " if ini else "") + " ".join(trozo)
            return f"palabra {i + 1}: guion «{cerca(a)}» frente a instrucciones «{cerca(b)}»"
    return None


def fijar(video: Path) -> dict:
    t = leer_texto(video / "guion.md")
    if not t:
        raise SystemExit("[vm][error] guion.md no tiene sección `## Texto` con líneas de narración (`> texto`).")
    pares = palabras([x for _, x in t["narracion"]])
    datos = {"sha1": huella(pares), "palabras": len(pares), "fecha": ahora_iso()}
    if not t["narracion"]:
        datos["pantalla"] = t["pantalla"]
    escribir_json(video / "guion.lock", datos)
    return datos


def comprobar_lock(video: Path) -> str | None:
    """Mensaje de error si guion.lock existe y la narración del guion ya no coincide; None si todo bien."""
    ruta = video / "guion.lock"
    if not ruta.exists():
        return None
    try:
        lock = leer_json(ruta)
    except Exception:  # noqa: BLE001
        return "guion.lock no es JSON válido"
    t = leer_texto(video / "guion.md")
    pares = palabras([x for _, x in t["narracion"]]) if t else []
    if "pantalla" in lock and (not t or t["pantalla"] != lock["pantalla"]):
        return "el texto en pantalla entregado por el usuario cambió respecto a guion.lock"
    if huella(pares) != lock.get("sha1"):
        return ("el guion lo entregó el usuario y está bloqueado: no se cambia sin que él lo pida "
                f"(guion.lock del {str(lock.get('fecha', ''))[:10]}, {lock.get('palabras')} palabras; "
                f"ahora hay {len(pares)}). Si él pidió el cambio, vuelve a fijarlo con `vm guion fijar`")
    return None
