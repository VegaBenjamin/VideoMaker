"""Mapeo entre las palabras que reconoce o entrega un motor de voz y los tokens del guion.

El guion conserva puntuación, mayúsculas y cifras ("3", "¿en", "serio?"); el motor entrega
palabras sin puntuación, a veces fusionadas ("10 personas") o expandidas ("1.500" → "mil
quinientos"). `mapear` devuelve un tiempo para CADA token del guion, siempre ordenado.
"""
from __future__ import annotations

import re
import unicodedata
from difflib import SequenceMatcher


def normalizar(texto: str) -> str:
    plano = unicodedata.normalize("NFKD", texto)
    plano = "".join(c for c in plano if not unicodedata.combining(c)).lower()
    return "".join(c for c in plano if c.isalnum())  # letras y cifras de cualquier alfabeto


def tokenizar(texto: str) -> list[str]:
    """Separa por espacios; los signos sueltos ("—", "¿") se pegan al token vecino."""
    tokens: list[str] = []
    previo = ""  # signos sueltos al inicio, se anteponen al primer token real
    for t in texto.split():
        if normalizar(t):
            tokens.append(previo + t)
            previo = ""
        elif tokens:
            tokens[-1] += " " + t
        else:
            previo += t + " "
    return tokens


def _repartir(tokens: list[str], a: float, b: float) -> list[tuple[float, float]]:
    """Reparte el intervalo [a, b] entre tokens en proporción a su largo."""
    pesos = [max(1, len(normalizar(t))) for t in tokens]
    total = sum(pesos)
    res, x = [], a
    for p in pesos:
        y = x + (b - a) * p / total
        res.append((x, y))
        x = y
    return res


def _dividir_fusionadas(palabras: list[dict]) -> list[dict]:
    """Una marca con varias palabras ("10 personas") se reparte en una por palabra."""
    salida = []
    for w in palabras:
        partes = [p for p in w["texto"].split() if normalizar(p)]
        if len(partes) <= 1:
            if normalizar(w["texto"]):
                salida.append(w)
            continue
        for p, (a, b) in zip(partes, _repartir(partes, w["inicio"], w["fin"])):
            salida.append({"texto": p, "inicio": a, "fin": b})
    return salida


def mapear(tokens: list[str], palabras: list[dict], duracion: float) -> list[dict]:
    """[{"texto": token, "inicio", "fin"}] para cada token, ordenado y dentro de [0, duracion]."""
    n = len(tokens)
    if n == 0:
        return []
    palabras = sorted(_dividir_fusionadas(palabras), key=lambda w: (w["inicio"], w["fin"]))
    tiempos: list[tuple[float, float]] = [(0.0, 0.0)] * n
    if not palabras:
        tiempos = _repartir(tokens, 0.0, duracion)
    else:
        a = [normalizar(t) for t in tokens]
        b = [normalizar(w["texto"]) for w in palabras]
        fin_previo = 0.0
        for etiqueta, i0, i1, j0, j1 in SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
            if etiqueta == "equal":
                for k in range(i1 - i0):
                    w = palabras[j0 + k]
                    tiempos[i0 + k] = (w["inicio"], w["fin"])
                fin_previo = palabras[j1 - 1]["fin"]
            elif etiqueta in ("replace", "delete") and i1 > i0:
                if j1 > j0:  # las palabras del motor cubren estos tokens (cifras, símbolos…)
                    ini, fin = palabras[j0]["inicio"], palabras[j1 - 1]["fin"]
                    fin_previo = fin
                else:        # tokens que el motor no pronunció: se usa el hueco entre vecinos
                    ini = fin_previo
                    sig = palabras[j0]["inicio"] if j0 < len(palabras) else duracion
                    fin = max(sig, ini + 0.04 * (i1 - i0))
                for k, par in enumerate(_repartir(tokens[i0:i1], ini, fin)):
                    tiempos[i0 + k] = par
            elif etiqueta == "insert":
                fin_previo = palabras[j1 - 1]["fin"]
    return _ordenar(tokens, tiempos, duracion)


def _ordenar(tokens: list[str], tiempos: list[tuple[float, float]], duracion: float) -> list[dict]:
    """Garantiza tiempos monótonos, sin solaparse y dentro de [0, duracion]."""
    res: list[dict] = []
    for tok, (a, b) in zip(tokens, tiempos):
        a = min(max(a, 0.0), duracion)
        b = min(max(b, a), duracion)
        if res:
            a = max(a, res[-1]["inicio"])
            if res[-1]["fin"] > a:
                res[-1]["fin"] = a
            b = max(b, a)
        res.append({"texto": tok, "inicio": a, "fin": b})
    for w in res:
        w["inicio"] = round(w["inicio"], 3)
        w["fin"] = round(max(w["fin"], w["inicio"]), 3)
    return res
