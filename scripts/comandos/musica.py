"""Genera o prepara la música de fondo: audio/musica.wav (48 kHz estéreo, duración = duracion_total)."""
from __future__ import annotations

import argparse
import math
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

from vmlib import ASSETS_DIR, RAIZ, TMP, aviso, config, escribir_json, leer_json, ejecutar, info, instrucciones, ruta_video, tiempos
from vmlib import sintesis as sn
from vmlib.sintesis import SR, db_a_lineal, filtrar, fundido, generador, lineal_a_db, midi_a_hz, reverberar

AYUDA = "Genera (procedural) o prepara (archivo) audio/musica.wav con la duración total del video"

# Nivel de referencia de audio/musica.wav: RMS en dBFS. `musica.volumen_db` se aplica sobre este
# nivel en la mezcla (unificar), así que procedural y archivo se comportan igual.
RMS_REFERENCIA_DB = -13.0
PICO_MAX_DB = -1.0

M, m = [0, 4, 7], [0, 3, 7]
M7, m7, D7 = [0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 10]

# Cada ánimo: tonalidad base, progresiones (lista de (semitonos desde la tónica, intervalos)) y
# parámetros de mezcla. `compases` = compases por acorde.
ANIMOS: dict[str, dict] = {
    "energica": dict(
        bpm=124, compases=1, corte=8500, tonicas=[0, 2, 3, 5, 7],
        progs=[[(0, M), (7, M), (9, m), (5, M)], [(9, m), (5, M), (0, M), (7, M)],
               [(0, M), (9, m), (5, M), (7, M)]],
        pad=dict(g=0.30, ataque=0.12, armonicos=5), bajo=dict(g=0.30, patron="corcheas"),
        arp=dict(g=0.26, tau=0.14, paso=0.5, prob=1.0, eco=False, oct=0),
        bateria=dict(bombo=[0, 1, 2, 3], palmas=[1, 3], hat=[0.5, 1.5, 2.5, 3.5], g=0.7, entra=0),
    ),
    "calma": dict(
        bpm=72, compases=2, corte=6000, tonicas=[0, 2, 5, 7],
        progs=[[(0, M7), (9, m7), (5, M7), (7, M)], [(5, M7), (0, M7), (7, M), (9, m7)]],
        pad=dict(g=0.34, ataque=1.0, armonicos=4), bajo=dict(g=0.26, patron="largas"),
        arp=dict(g=0.13, tau=0.7, paso=1.0, prob=0.75, eco=True, oct=0),
        bateria=None,
    ),
    "misteriosa": dict(
        bpm=84, compases=2, corte=5000, tonicas=[0, 2, 5, 7, 9],
        progs=[[(0, m), (8, M), (3, M), (10, M)], [(0, m), (5, m), (8, M), (7, m)]],
        pad=dict(g=0.32, ataque=1.4, armonicos=4), bajo=dict(g=0.28, patron="largas"),
        arp=dict(g=0.14, tau=0.9, paso=0.5, prob=0.3, eco=True, oct=1),
        bateria=dict(bombo=[0, 2], palmas=[], hat=[], g=0.55, entra=1),
    ),
    "epica": dict(
        bpm=96, compases=1, corte=7000, tonicas=[0, 2, 3, 5, 7],
        progs=[[(0, m), (8, M), (3, M), (10, M)], [(0, m), (10, M), (8, M), (7, M)]],
        pad=dict(g=0.34, ataque=0.5, armonicos=5, octava_baja=True),
        bajo=dict(g=0.30, patron="octavas"),
        arp=dict(g=0.12, tau=0.2, paso=0.5, prob=1.0, eco=False, oct=0),
        bateria=dict(bombo=[0, 2], palmas=[1, 3], hat=[], g=0.7, entra=2, timbal=True),
        crescendo=0.25,
    ),
    "lofi": dict(
        bpm=76, compases=1, corte=3800, tonicas=[0, 2, 3, 5, 7],
        progs=[[(2, m7), (7, D7), (0, M7), (9, m7)], [(0, M7), (9, m7), (2, m7), (7, D7)]],
        pad=dict(g=0.0, ataque=0.1, armonicos=3), bajo=dict(g=0.34, patron="lofi"),
        arp=dict(g=0.0, tau=0.5, paso=1.0, prob=0.0, eco=False, oct=0),
        bateria=dict(bombo=[0, 1.75, 2.5], palmas=[1, 3], hat=[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], g=0.65,
                     entra=0, swing=0.12),
        rhodes=dict(g=0.30), crujido=0.012,
    ),
}


# Ánimos para relato (terror y misterio). No tienen compás ni tonalidad fija: `bpm` se ignora. Se arman en
# `_sintetizar_oscuro` y dependen de la curva de intensidad (`musica.intensidad`).
# g_*: ganancias relativas de cada capa; corte: pasa-bajos final (deja libre la banda de la voz, 1-4 kHz).
ANIMOS_OSCUROS: dict[str, dict] = {
    "tension": dict(
        parciales=[1.0, 0.5, 0.3, 0.12], g_dron=0.50, g_dis=0.30, g_aire=0.05, g_pulso=0.55, g_nota=0.45,
        g_crecida=0.0, g_golpe=0.35, hueco=0.55, corte=1100.0, pasa_altos=40.0, rms_db=-14.0,
        reverb=dict(g=0.7, t60=3.2, fc=1800.0),
    ),
    "terror": dict(
        parciales=[1.0, 0.55, 0.35, 0.2, 0.1], g_dron=0.40, g_dis=0.30, g_sub=0.55, g_aire=0.06, g_racimo=0.40,
        g_latido=0.9, g_crecida=0.55, g_golpe=1.1, lat_bpm=(42.0, 112.0), hueco=0.18, corte=1000.0,
        pasa_altos=32.0, rms_db=-14.0, reverb=dict(g=0.55, t60=2.6, fc=1500.0),
    ),
}
TODOS_ANIMOS = [*ANIMOS, *ANIMOS_OSCUROS]

# Preajustes de `musica.intensidad` (puntos t en fracción de la duración, v entre 0 y 1).
PRESETS_INTENSIDAD: dict[str, list[tuple[float, float]]] = {
    "creciente": [(0.0, 0.15), (0.25, 0.30), (0.70, 0.70), (0.88, 1.00), (1.0, 0.55)],
    "plana": [(0.0, 0.5), (1.0, 0.5)],
    "pico_medio": [(0.0, 0.2), (0.5, 1.0), (1.0, 0.3)],
}


# ----------------------------------------------------------------------------- instrumentos
def _nota_cercana(clase: int, centro: float, lo: int, hi: int) -> int:
    cand = [clase % 12 + 12 * k for k in range(0, 10) if lo <= clase % 12 + 12 * k <= hi]
    return min(cand, key=lambda x: abs(x - centro))


def _bombo(rng) -> np.ndarray:
    t = sn.tiempo(0.4)
    f = 45.0 + 85.0 * np.exp(-t / 0.028)
    x = np.sin(sn.fase(f)) * np.exp(-t / 0.13) * sn.ataque(t, 0.001)
    x += 0.2 * filtrar(rng.standard_normal(len(t)), "pb", 1500, 2) * np.exp(-t / 0.004)
    return x


def _timbal(rng) -> np.ndarray:
    t = sn.tiempo(0.9)
    f = 62.0 + 30.0 * np.exp(-t / 0.05)
    x = np.sin(sn.fase(f)) * np.exp(-t / 0.35) * sn.ataque(t, 0.002)
    x += 0.35 * filtrar(rng.standard_normal(len(t)), "pb", 400, 2) * np.exp(-t / 0.05)
    return x


def _palma(rng) -> np.ndarray:
    t = sn.tiempo(0.25)
    ruido = filtrar(rng.standard_normal(len(t)), "banda", (900, 4500), 2)
    x = ruido * np.exp(-t / 0.07) + 0.4 * np.sin(2 * np.pi * 185 * t) * np.exp(-t / 0.05)
    return x * sn.ataque(t, 0.001)


def _hat(rng) -> np.ndarray:
    t = sn.tiempo(0.08)
    return filtrar(rng.standard_normal(len(t)), "banda", (5000, 9000), 2) * np.exp(-t / 0.018)


def _pluck(f: float, dur: float, tau: float, brillo: float = 1.0) -> np.ndarray:
    t = sn.tiempo(dur)
    x = (np.sin(2 * np.pi * f * t) + 0.35 * brillo * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / (tau * 0.5))
         + 0.12 * brillo * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t / (tau * 0.3)))
    return x * np.exp(-t / tau) * sn.ataque(t, 0.004)


def _campana(f: float, dur: float, tau: float) -> np.ndarray:
    t = sn.tiempo(dur)
    x = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2.0 * f * t) * np.exp(-t / (tau * 0.5))
         + 0.1 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t / (tau * 0.3)))
    return x * np.exp(-t / tau) * sn.ataque(t, 0.006)


def _bajo(f: float, dur: float, patron: str) -> np.ndarray:
    t = sn.tiempo(dur)
    ph = 2 * np.pi * f * t
    x = np.sin(ph) + 0.28 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    if patron == "corcheas":
        env = np.exp(-t / (dur * 0.9)) * sn.ataque(t, 0.006) * np.clip((dur - t) / 0.02, 0, 1)
    elif patron == "lofi":
        env = np.exp(-t / 0.35) * sn.ataque(t, 0.01) * np.clip((dur - t) / 0.04, 0, 1)
    else:
        env = sn.ataque(t, 0.05) * np.clip((dur - t) / 0.25, 0, 1)
    return np.tanh(1.3 * x) * env


def _rhodes(f: float, dur: float) -> np.ndarray:
    t = sn.tiempo(dur)
    x = (np.sin(2 * np.pi * f * t) + 0.45 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.5)
         + 0.2 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t / 0.25)
         + 0.08 * np.sin(2 * np.pi * 4.01 * f * t) * np.exp(-t / 0.12))
    trem = 1.0 + 0.12 * np.sin(2 * np.pi * 4.5 * t)
    return x * trem * np.exp(-t / 0.9) * sn.ataque(t, 0.008) * np.clip((dur - t) / 0.15, 0, 1)


def _pad_acorde(midis: list[int], dur: float, ataque: float, armonicos: int,
                octava_baja: bool = False) -> tuple[np.ndarray, np.ndarray]:
    """Pad con voces ligeramente desafinadas; devuelve (izquierdo, derecho)."""
    rel = 0.7
    n = int((dur + rel) * SR)
    t = np.arange(n) / SR
    env = np.minimum(1.0, t / ataque)
    env = np.sin(0.5 * np.pi * env) ** 2 * np.clip((dur + rel - t) / rel, 0, 1) ** 1.5
    notas = list(midis) + ([midis[0] - 12] if octava_baja else [])
    izq, der = np.zeros(n), np.zeros(n)
    for i, mi in enumerate(notas):
        f0 = midi_a_hz(mi)
        for signo, lado in ((-1, izq), (1, der)):
            f = f0 * 2 ** (signo * 4.5 / 1200)
            ph = 2 * np.pi * f * t + i * 0.7
            s = np.zeros(n)
            for k in range(1, armonicos + 1):
                if k * f < 3500:
                    s += np.sin(k * ph) / k ** 1.5
            lado += s * 0.55 * (1.0 if i < len(midis) else 0.7)
    # movimiento lento y suave entre canales
    lfo = 0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t)
    izq, der = izq * (0.75 + 0.25 * lfo), der * (1.0 - 0.25 * lfo)
    return izq * env, der * env


# ----------------------------------------------------------------------------- composición
def _poner(L: np.ndarray, R: np.ndarray, x: np.ndarray, pos: int, g: float = 1.0, pan: float = 0.0) -> None:
    if pos < 0:
        x, pos = x[-pos:], 0
    if pos >= len(L) or len(x) == 0:
        return
    fin = min(len(L), pos + len(x))
    seg = x[: fin - pos]
    ang = (pan + 1.0) * np.pi / 4
    L[pos:fin] += seg * g * np.cos(ang)
    R[pos:fin] += seg * g * np.sin(ang)


def _sumar(buf: np.ndarray, x: np.ndarray, pos: int) -> None:
    fin = min(len(buf), pos + len(x))
    if fin > pos:
        buf[pos:fin] += x[: fin - pos]


def sintetizar(animo: str, bpm: float | None, duracion_s: float, semilla: int, intensidad=None) -> np.ndarray:
    """Devuelve la música (n, 2) float64 normalizada al nivel de referencia, con fundidos.

    `intensidad` (opcional): curva de intensidad, ver `curva_intensidad`. En `tension` y `terror` gobierna
    todo el arreglo; en los demás ánimos solo modula el volumen de forma moderada (±3 dB) y, si no se da,
    el sonido no cambia.
    """
    if animo in ANIMOS_OSCUROS:
        return _sintetizar_oscuro(animo, duracion_s, semilla, intensidad)
    if animo not in ANIMOS:
        raise SystemExit(f"[vm] Ánimo de música desconocido: {animo}. Disponibles: {', '.join(TODOS_ANIMOS)}")
    P = ANIMOS[animo]
    rng = generador(semilla)
    bpm = float(bpm or P["bpm"])
    bpm = min(max(bpm, 50.0), 200.0)
    beat = 60.0 / bpm
    compas = 4 * beat
    n = int(round(duracion_s * SR))
    L, R = np.zeros(n + 4 * SR), np.zeros(n + 4 * SR)
    tonica = 48 + int(rng.choice(P["tonicas"]))
    prog = P["progs"][int(rng.integers(0, len(P["progs"])))]
    n_compases = int(math.ceil(duracion_s / compas)) + 1
    seg = lambda b: int(round(b * beat * SR))  # beats -> muestras

    # percusión precalculada
    kick, timb, palma, hat = _bombo(rng), _timbal(rng), _palma(rng), _hat(rng)
    crescendo = P.get("crescendo", 0.0) if intensidad is None else 0.0  # con curva propia manda la curva

    for c in range(0, n_compases, P["compases"]):
        acorde_i = (c // P["compases"]) % len(prog)
        raiz, interv = prog[acorde_i]
        clases = [(tonica + raiz + i) % 12 for i in interv]
        inicio = int(round(c * compas * SR))
        dur_ac = P["compases"] * compas

        # pad
        pd = P["pad"]
        if pd["g"] > 0:
            midis = [_nota_cercana(cl, 62, 52, 71) for cl in clases]
            pi_, pd_ = _pad_acorde(midis, dur_ac, pd["ataque"], pd["armonicos"], pd.get("octava_baja", False))
            _sumar(L, pi_ * pd["g"], inicio)
            _sumar(R, pd_ * pd["g"], inicio)
        # arpegio / campanas
        ar = P["arp"]
        if ar["g"] > 0 and ar["prob"] > 0:
            lo = 60 + 12 * ar["oct"]
            esc = sorted(_nota_cercana(cl, lo + 6, lo, lo + 11) for cl in clases)
            esc = esc + [x + 12 for x in esc]
            subida_bajada = esc + esc[-2:0:-1]
            pasos = int(P["compases"] * 4 / ar["paso"])
            for s_i in range(pasos):
                if rng.random() > ar["prob"]:
                    continue
                if animo == "energica" or animo == "epica":
                    idx = subida_bajada[s_i % len(subida_bajada)]
                else:
                    idx = esc[int(rng.integers(0, len(esc)))]
                f = midi_a_hz(idx)
                dur_n = ar["tau"] * 5
                if animo in ("misteriosa",):
                    nota = _campana(f, dur_n, ar["tau"])
                else:
                    nota = _pluck(f, dur_n, ar["tau"])
                pos = inicio + seg(s_i * ar["paso"]) + int(rng.integers(-150, 150))
                vel = ar["g"] * rng.uniform(0.75, 1.0)
                pan = rng.uniform(-0.6, 0.6)
                _poner(L, R, nota, pos, vel, pan)
                if ar["eco"]:
                    _poner(L, R, nota, pos + seg(0.75), vel * 0.4, -pan)
                    _poner(L, R, nota, pos + seg(1.5), vel * 0.18, pan)
        # bajo
        bj = P["bajo"]
        raiz_b = _nota_cercana((tonica + raiz) % 12, 41, 36, 48)
        fb = midi_a_hz(raiz_b)
        if bj["patron"] == "corcheas":
            for s_i in range(8 * P["compases"]):
                f = fb * (2 if s_i % 4 == 3 else 1)
                _poner(L, R, _bajo(f, beat * 0.5, "corcheas"), inicio + seg(s_i * 0.5), bj["g"] * (1.0 if s_i % 2 == 0 else 0.7))
        elif bj["patron"] == "octavas":
            for s_i in range(4 * P["compases"]):
                _poner(L, R, _bajo(fb * (2 if s_i % 2 else 1), beat * 0.95, "largas"), inicio + seg(s_i), bj["g"] * 0.9)
        elif bj["patron"] == "lofi":
            for off, d in ((0, 1.5), (2.5, 1.0)):
                _poner(L, R, _bajo(fb, d * beat, "lofi"), inicio + seg(off), bj["g"])
        else:
            _poner(L, R, _bajo(fb, dur_ac - 0.05, "largas"), inicio, bj["g"])
        # rhodes (lofi)
        if "rhodes" in P:
            midis_r = [_nota_cercana(cl, 63, 55, 74) for cl in clases]
            for off, d, gv in ((0.0, 2.2, 1.0), (2.5, 1.5, 0.8)):
                for k, mi in enumerate(sorted(midis_r)):
                    punteo = k * int(0.012 * SR)
                    _poner(L, R, _rhodes(midi_a_hz(mi), d * beat), inicio + seg(off) + punteo,
                           P["rhodes"]["g"] * gv * rng.uniform(0.85, 1.0), pan=-0.3 + 0.2 * k)
        # batería
        bt = P["bateria"]
        if bt:
            for cc in range(P["compases"]):
                comp_i = c + cc
                if comp_i < bt["entra"]:
                    continue
                base = int(round(comp_i * compas * SR))
                sw = bt.get("swing", 0.0)

                def pos_de(b):
                    frac = b % 1
                    b2 = b + (sw if abs(frac - 0.5) < 1e-6 else 0)
                    return base + seg(b2) + int(rng.integers(-80, 80))

                for b in bt["bombo"]:
                    _poner(L, R, timb if bt.get("timbal") else kick, pos_de(b), 0.55 * bt["g"] * (1.0 if b % 2 == 0 else 0.8))
                for b in bt["palmas"]:
                    _poner(L, R, palma, pos_de(b), 0.20 * bt["g"], pan=0.1)
                for b in bt["hat"]:
                    _poner(L, R, hat, pos_de(b), 0.08 * bt["g"] * (1.0 if b % 1 == 0 else 0.7), pan=0.25)

    # crujido de vinilo (lofi)
    if P.get("crujido"):
        ruido = filtrar(rng.standard_normal(n + 4 * SR), "banda", (1500, 6000), 2) * P["crujido"] * 0.25
        chasquidos = (rng.random(n + 4 * SR) > 0.9996) * rng.uniform(-1, 1, n + 4 * SR) * P["crujido"] * 6
        L += ruido + chasquidos
        R += np.roll(ruido, 97) + np.roll(chasquidos, 311)

    x = np.stack([L[:n], R[:n]], axis=1)
    if crescendo:
        # crece suavemente durante el primer tramo
        rampa = np.clip(np.arange(n) / max(crescendo * n, 1), 0, 1)
        x *= (0.55 + 0.45 * rampa)[:, None]
    if intensidad is not None:
        # modulación moderada: de 0,7 (-3 dB) con intensidad 0 a 1,0 con intensidad 1
        x *= (0.7 + 0.3 * curva_intensidad(intensidad, n))[:, None]
    return acabar(x, P.get("corte", 8000), duracion_s)


def acabar(x: np.ndarray, corte: float, duracion_s: float, orden_corte: int = 3, pasa_altos: float = 55.0,
           rms_db: float = RMS_REFERENCIA_DB) -> np.ndarray:
    """Filtra, limita, fija el nivel de referencia y aplica los fundidos de entrada y salida."""
    x = filtrar(x, "pa", pasa_altos, 2)
    x = filtrar(x, "pb", corte, orden_corte)
    x = fundido(x, 0.7, min(2.0, 0.3 * duracion_s))
    rms = float(np.sqrt(np.mean(x ** 2)))
    x = x * (db_a_lineal(rms_db) / max(rms, 1e-9))
    x = sn.limitador(x, db_a_lineal(PICO_MAX_DB))
    return x


# ----------------------------------------------------------------------------- curva de intensidad
def _puntos_intensidad(spec) -> list[tuple[float, float]]:
    """Normaliza `musica.intensidad` a una lista ordenada de (t, v), ambos en 0..1."""
    if spec is None:
        spec = "creciente"
    if isinstance(spec, str):
        if spec not in PRESETS_INTENSIDAD:
            raise SystemExit(f"[vm] musica.intensidad desconocida: {spec}. Usa una lista de puntos "
                             f"{{t, v}} o uno de: {', '.join(PRESETS_INTENSIDAD)}")
        return PRESETS_INTENSIDAD[spec]
    pts = sorted((min(max(float(p["t"]), 0.0), 1.0), min(max(float(p["v"]), 0.0), 1.0)) for p in spec)
    return pts or PRESETS_INTENSIDAD["creciente"]


def curva_intensidad(spec, n: int, duracion_s: float | None = None) -> np.ndarray:
    """Curva de intensidad 0..1 con `n` muestras (a 48 kHz) a partir de `musica.intensidad`.

    `spec`: None (curva `creciente`), nombre de un preajuste (`PRESETS_INTENSIDAD`) o lista de puntos
    `[{"t": 0, "v": 0.2}, ...]` con `t` como fracción de la duración total y `v` entre 0 y 1. Se interpola
    linealmente (constante antes del primer punto y después del último) y se suaviza para que no haya saltos.
    """
    pts = _puntos_intensidad(spec)
    dur = duracion_s if duracion_s else n / SR
    ctrl = 50                                           # puntos de control por segundo
    nc = max(int(dur * ctrl) + 2, 4)
    tc = np.linspace(0.0, 1.0, nc)
    c = np.interp(tc, [p[0] for p in pts], [p[1] for p in pts])
    k = int(min(max(0.03 * dur, 0.4), 2.5) * ctrl) | 1   # ventana de suavizado ~3 % de la duración
    w = np.hanning(k + 2)[1:-1]
    w /= w.sum()
    c = np.convolve(np.pad(c, (k, k), mode="edge"), w, mode="same")[k:-k]
    return np.interp(np.arange(n) / max(n - 1, 1), tc, c)


def _secciones(I: np.ndarray, dur: float) -> dict[str, float]:
    """Instantes clave derivados de la curva: fin de la calma inicial y clímax (máximo de la curva).

    Secciones: calma inicial [0, t_calma], crecimiento [t_calma, t_climax_ini], clímax [t_climax_ini,
    t_cola] y cola [t_cola, dur]. Con una curva plana el clímax se coloca al 85 % de la duración.
    """
    mx, mn = float(I.max()), float(I.min())
    if mx - mn < 0.1:
        t_c = 0.85 * dur
        t_a = 0.2 * dur
    else:
        t_c = float(np.argmax(I >= 0.97 * mx)) / SR
        t_a = float(np.argmax(I >= mn + 0.3 * (mx - mn))) / SR
    t_c = min(max(t_c, min(2.0, 0.5 * dur)), dur - min(1.5, 0.1 * dur))
    t_a = min(max(t_a, 0.1 * dur), max(0.12 * dur, 0.6 * t_c))
    t_cl0 = max(t_c - 0.06 * dur, 0.5 * (t_a + t_c))
    t_cola = min(t_c + 0.08 * dur, dur - 0.5)
    return dict(t_calma=t_a, t_climax_ini=t_cl0, t_climax=t_c, t_cola=max(t_cola, t_c))


# ----------------------------------------------------------------------------- ánimos oscuros: instrumentos
def _al_idx(s: float, n: int) -> int:
    return min(max(int(s * SR), 0), n - 1)


def _plan_raices(rng, sec: dict[str, float], dur: float, raiz: int, terror: bool) -> list[tuple[float, int]]:
    """Cambios de nota del dron a lo largo del relato: [(inicio_s, midi)]. Se mueve en cada sección."""
    cortes = sorted({0.0, sec["t_calma"], 0.5 * (sec["t_calma"] + sec["t_climax_ini"]), sec["t_climax_ini"],
                     sec["t_cola"]})
    cortes = [c for c in cortes if c < dur - 1.0]
    plan_t = []
    for a, b in zip(cortes, cortes[1:] + [dur]):          # trocea los tramos largos (> 24 s)
        k = max(int(math.ceil((b - a) / 24.0)), 1)
        plan_t += [a + (b - a) * j / k for j in range(k)]
    plan = []
    for i, s in enumerate(plan_t):
        if i == 0 or s < sec["t_calma"]:
            off = 0
        elif s < sec["t_climax_ini"]:
            off = int(rng.choice([0, -2, -1, 3, -5]))
        elif s < sec["t_cola"]:
            off = int(rng.choice([1, -1, 6] if terror else [1, -2]))
        else:
            off = int(rng.choice([0, -2]))
        plan.append((s, raiz + off))
    return plan


def _dron(rng, plan: list[tuple[float, int]], n: int, parciales: list[float], desplazar: int = 0,
          vib_cents: float = 3.0) -> tuple[np.ndarray, np.ndarray]:
    """Dron continuo (izq, der): una voz por nota del plan, con fundido cruzado de potencia constante."""
    L, R = np.zeros(n), np.zeros(n)
    dur = n / SR
    ini = [p[0] for p in plan]
    fin = ini[1:] + [dur]
    xf = [0.0] + [min(3.5, 0.45 * min(ini[i] - ini[i - 1], fin[i] - ini[i])) for i in range(1, len(plan))] + [0.0]
    for i, ((s, midi), e) in enumerate(zip(plan, fin)):
        a, b = max(int((s - xf[i] / 2) * SR), 0), min(int((e + xf[i + 1] / 2) * SR), n)
        t = np.arange(a, b) / SR
        env = np.ones(b - a)
        m = int(xf[i] * SR)
        if i > 0 and m > 1:
            env[:m] = np.sin(0.5 * np.pi * np.linspace(0, 1, m)) ** 2
        m = int(xf[i + 1] * SR)
        if i < len(plan) - 1 and m > 1:
            env[-m:] = np.cos(0.5 * np.pi * np.linspace(0, 1, m)) ** 2
        f0 = midi_a_hz(midi + desplazar)
        osc = []
        for cents in (-5.0, 5.0):
            vib = 2.0 ** ((cents + vib_cents * np.sin(2 * np.pi * 0.07 * t + rng.uniform(0, 6.28))) / 1200.0)
            ph = sn.fase(f0 * vib) + rng.uniform(0, 6.28)
            osc.append(sum(g * np.sin((k + 1) * ph) for k, g in enumerate(parciales) if (k + 1) * f0 < 2500))
        lado_i = (0.7 * osc[0] + 0.3 * osc[1]) * env
        lado_d = (0.7 * osc[1] + 0.3 * osc[0]) * env
        _sumar(L, lado_i, a)
        _sumar(R, lado_d, a)
    respira = 1.0 + 0.12 * np.sin(2 * np.pi * 0.06 * np.arange(n) / SR + rng.uniform(0, 6.28))
    return L * respira, R * respira


def _piano_oscuro(f: float, dur: float = 6.0) -> np.ndarray:
    """Nota de piano sintetizada, opaca y con cola larga (parciales ligeramente inarmónicos)."""
    t = sn.tiempo(dur)
    x = np.zeros_like(t)
    for k in range(1, 7):
        fk = k * f * math.sqrt(1.0 + 0.0005 * k * k)
        x += np.sin(2 * np.pi * fk * t) / k ** 1.2 * np.exp(-t / (2.6 / (1.0 + 0.7 * (k - 1))))
    x *= sn.ataque(t, 0.004)
    return fundido(x, 0.0, 0.3)


def _campana_oscura(f: float, dur: float = 6.5) -> np.ndarray:
    """Campana lejana: parciales inarmónicos con cola larga."""
    t = sn.tiempo(dur)
    x = np.zeros_like(t)
    for r, a, tau in zip([1.0, 2.0, 2.4, 3.0, 4.2], [1.0, 0.5, 0.35, 0.2, 0.1], [3.0, 2.0, 1.3, 0.8, 0.4]):
        x += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / tau)
    return fundido(x * sn.ataque(t, 0.006), 0.0, 0.3)


def _campana_inversa(f: float, dur: float = 3.6) -> np.ndarray:
    """Campana al revés: crece hasta cortarse de golpe (se coloca justo antes de un golpe o de un hueco)."""
    x = _campana_oscura(f, dur)[::-1].copy()
    return fundido(x, 0.0, 0.006)


def _racimo(rng, centro: int, dur: float) -> tuple[np.ndarray, np.ndarray]:
    """Racimo de semitonos que respira: 3 o 4 notas contiguas con crecida lenta, tremolo y caída."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    u = t / dur
    base = np.sin(np.pi * u ** 0.7) ** 2
    L, R = np.zeros(n), np.zeros(n)
    notas = [centro + i for i in range(int(rng.integers(3, 5)))]
    for m_ in notas:
        f0 = midi_a_hz(m_) * 2.0 ** (rng.uniform(-6, 6) / 1200)
        ph = 2 * np.pi * f0 * t + rng.uniform(0, 6.28)
        s = sum(np.sin(k * ph) / k for k in range(1, 6) if k * f0 < 1500)
        trem = 1.0 + 0.25 * np.sin(2 * np.pi * rng.uniform(0.15, 0.35) * t + rng.uniform(0, 6.28))
        pan = rng.uniform(-0.8, 0.8)
        ang = (pan + 1.0) * np.pi / 4
        v = s * trem * base
        L += v * np.cos(ang)
        R += v * np.sin(ang)
    return L / len(notas), R / len(notas)


def _crecida_ruido(rng, dur: float, f0: float, f1: float) -> np.ndarray:
    """Barrido de ruido que sube de `f0` a `f1` con crecida exponencial y corte seco (pre-golpe)."""
    n = int(dur * SR)
    u = np.arange(n) / n
    x = sn.barrido_ruido(rng, f0 * (f1 / f0) ** u, ancho_oct=1.5, f_min=80.0, f_max=2500.0)
    x = x / (np.std(x) + 1e-9) * u ** 2.5
    return fundido(x, 0.0, 0.012)


def _barrido_caida(rng, dur: float = 3.5) -> np.ndarray:
    """Barrido de ruido que se hunde de 1,1 kHz a 120 Hz (cola tras el clímax)."""
    n = int(dur * SR)
    u = np.arange(n) / n
    x = sn.barrido_ruido(rng, 1100.0 * (120.0 / 1100.0) ** u, ancho_oct=1.5, f_min=80.0, f_max=2500.0)
    return x / (np.std(x) + 1e-9) * np.exp(-3.0 * u) * sn.ataque(u * dur, 0.03)


def _golpe_terror(rng, dur: float = 2.6) -> np.ndarray:
    """Golpe aislado: cuerpo grave que cae, golpe de ruido opaco y cola larga."""
    t = sn.tiempo(dur)
    f = 34.0 + 75.0 * np.exp(-t / 0.05)
    cuerpo = np.sin(sn.fase(f)) * np.exp(-t / 0.5) * sn.ataque(t, 0.002)
    armonico = 0.4 * np.sin(sn.fase(2 * f)) * np.exp(-t / 0.15)
    golpe = 0.8 * filtrar(rng.standard_normal(len(t)), "pb", 420.0, 2) * np.exp(-t / 0.1) * sn.ataque(t, 0.002)
    chasquido = 0.2 * filtrar(rng.standard_normal(len(t)), "banda", (300.0, 1200.0), 2) * np.exp(-t / 0.02) * sn.ataque(t, 0.002)
    return fundido(np.tanh(1.8 * (cuerpo + armonico + golpe + chasquido)), 0.0, 0.4)


def _latido_nota(rng, gap: float) -> np.ndarray:
    """Un latido de dos tiempos (lub-dub) separados `gap` segundos."""
    t = sn.tiempo(gap + 0.4)
    x = np.zeros_like(t)
    for ini, g in ((0.0, 1.0), (gap, 0.7)):
        tt = np.clip(t - ini, 0, None)
        f = 55.0 + 45.0 * np.exp(-tt / 0.025)
        s = (np.sin(sn.fase(f)) * np.exp(-tt / 0.07) + 0.4 * np.sin(sn.fase(2 * f)) * np.exp(-tt / 0.04)) * sn.ataque(tt, 0.004)
        x += g * s * (t >= ini)
    x += 0.2 * filtrar(rng.standard_normal(len(t)), "pb", 250.0, 2) * np.exp(-t / 0.02) * sn.ataque(t, 0.003)
    return fundido(np.tanh(1.4 * x), 0.0, 0.05)


def _eventos(rng, dur: float, I: np.ndarray, calma: float, tension: float, inicio: float, jitter: float = 0.25):
    """Instantes de eventos esporádicos: el intervalo pasa de `calma` s (intensidad 0) a `tension` s (1)."""
    ts, t = [], inicio
    while t < dur - 0.5:
        ts.append(t)
        i = float(I[_al_idx(t, len(I))])
        t += (calma + (tension - calma) * i) * rng.uniform(1 - jitter, 1 + jitter)
    return ts


def _pesos_escala(i: float) -> list[float]:
    """Probabilidad de cada grado de la escala frigia/locria [0, b2, b3, 4, b5, b6, b7]: más disonancia al subir."""
    p = np.array([3.0, 2.0 * (1 + 2 * i), 2.0, 1.0, 2.0 * (1 + 2 * i), 1.0, 1.0])
    return list(p / p.sum())


# ----------------------------------------------------------------------------- ánimos oscuros: arreglo
def _sintetizar_oscuro(animo: str, dur: float, semilla: int, intensidad) -> np.ndarray:
    """`tension` y `terror`: capas que entran y salen según la curva de intensidad, con eventos esporádicos.

    Secciones (derivadas de la curva): calma inicial, crecimiento, clímax en el máximo de la curva y cola.
    El dron cambia de nota en cada sección; las notas, racimos, latidos y golpes se reparten según la
    intensidad del momento. Todo sale de un único generador con la semilla del video: es determinista.
    """
    P = ANIMOS_OSCUROS[animo]
    terror = animo == "terror"
    rng = generador(semilla)
    n = int(round(dur * SR))
    cola = 6 * SR
    I = curva_intensidad(intensidad, n, dur)
    sec = _secciones(I, dur)
    t_c = sec["t_climax"]
    en = lambda s: float(I[_al_idx(s, n)])  # noqa: E731  intensidad en el instante s

    raiz = (41 if terror else 36) + int(rng.integers(0, 12))
    plan = _plan_raices(rng, sec, dur, raiz, terror)
    raiz_en = lambda s: [m for (ini, m) in plan if ini <= s][-1]  # noqa: E731

    bL, bR = np.zeros(n + cola), np.zeros(n + cola)      # capa de fondo (sufre el "hueco" previo a los golpes)
    fL, fR = np.zeros(n + cola), np.zeros(n + cola)      # golpes y crecidas (no se atenúan)
    env_bed, env_fx = np.zeros(n + cola), np.zeros(n + cola)   # envíos a la reverberación (mono)
    t_ax = np.arange(n + cola) / SR

    # --- dron, disonancia y (terror) subgrave
    dL, dR = _dron(rng, plan, n, P["parciales"])
    g_i = P["g_dron"] * (0.3 + 0.7 * I)
    bL[:n] += dL * g_i
    bR[:n] += dR * g_i
    dis = np.clip((I - 0.4) / 0.6, 0, 1) ** 2
    xL, xR = _dron(rng, plan, n, [1.0, 0.4], desplazar=6 if terror else 1)
    bL[:n] += xL * dis * P["g_dis"]
    bR[:n] += xR * dis * P["g_dis"]
    if terror:
        sub_plan = [(s, m - 12 if m - 12 >= 29 else m) for s, m in plan]
        sL, sR = _dron(rng, sub_plan, n, [1.0, 0.6, 0.25], vib_cents=1.0)
        gsub = P["g_sub"] * (0.3 + 0.7 * I) * (1.0 + 0.2 * np.sin(2 * np.pi * 0.23 * t_ax[:n]))
        bL[:n] += sL * gsub
        bR[:n] += sR * gsub

    # --- aire (ruido grave que respira)
    aire = filtrar(rng.standard_normal(n), "banda", (150.0, 800.0), 2)
    aire *= P["g_aire"] * (0.5 + 0.5 * I) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.09 * t_ax[:n] + rng.uniform(0, 6.28)) ** 2)
    bL[:n] += aire
    bR[:n] += np.roll(aire, 1777)

    # --- tension: pulso lento y notas sueltas (piano oscuro o campana lejana)
    if not terror:
        for ts in _eventos(rng, dur, I, 6.0, 3.6, 1.5):
            f = 46.0 + 4.0 * rng.random()
            t = sn.tiempo(1.0)
            fp = f + 22.0 * np.exp(-t / 0.08)
            pulso = (np.sin(sn.fase(fp)) + 0.35 * np.sin(sn.fase(2 * fp))) * np.exp(-t / 0.28) * sn.ataque(t, 0.01)
            _poner(bL, bR, pulso, int(ts * SR), P["g_pulso"] * (0.35 + 0.65 * en(ts)), 0.0)
        pos_notas = _eventos(rng, dur, I, 9.0, 4.5, 2.5)
        for k, ts in enumerate(pos_notas):
            i = en(ts)
            m = raiz_en(ts) + 12 + int(rng.choice([0, 1, 3, 5, 6, 8, 10], p=_pesos_escala(i)))
            while m > 67:
                m -= 12
            suenan = [(ts, m)]
            if rng.random() < 0.2 + 0.3 * i:
                suenan.append((ts + rng.uniform(0.4, 1.2), m + int(rng.choice([1, 6, 13]))))
            for tn, mn in suenan:
                nota = _campana_oscura(midi_a_hz(mn)) if k % 4 == 3 else _piano_oscuro(midi_a_hz(mn))
                vel = P["g_nota"] * rng.uniform(0.55, 1.0) * (0.4 + 0.6 * i)
                pos = int(tn * SR)
                _poner(bL, bR, nota, pos, vel, rng.uniform(-0.7, 0.7))
                _sumar(env_bed, nota * vel, pos)

    # --- terror: racimos que respiran y latido que se acelera
    if terror:
        for ts in _eventos(rng, dur, I, 10.0, 4.5, 1.0):
            i = en(ts)
            d = rng.uniform(5.0, 9.0)
            centro = raiz_en(ts) + 12 + int(rng.choice([0, 5, 7, -2]))
            while centro > 57:
                centro -= 12
            rL, rR = _racimo(rng, centro, d)
            g = P["g_racimo"] * (0.3 + 0.7 * i)
            _sumar(bL, rL * g, int(ts * SR))
            _sumar(bR, rR * g, int(ts * SR))
            _sumar(env_bed, (rL + rR) * 0.5 * g, int(ts * SR))
        t = 0.8
        while t < dur - 0.3:
            i = en(t)
            per = 60.0 / (P["lat_bpm"][0] + (P["lat_bpm"][1] - P["lat_bpm"][0]) * i ** 1.1)
            lat = _latido_nota(rng, min(0.26, 0.3 * per))
            _poner(bL, bR, lat, int(t * SR), P["g_latido"] * (0.1 + 0.9 * i ** 1.3), 0.0)
            t += per

    # --- golpes, crecidas invertidas y barridos (no se atenúan en el hueco)
    golpes = [(t_c, 1.0 if terror else 0.45, True)]
    lo, hi = sec["t_calma"] + 3.0, t_c - 14.0
    if terror:
        for _ in range(1 if dur < 45 else (2 if dur < 80 else 3)):
            if hi > lo:
                tt = rng.uniform(lo, hi)
                if all(abs(tt - g_[0]) > 10.0 for g_ in golpes):
                    golpes.append((tt, rng.uniform(0.45, 0.65), bool(rng.random() < 0.5)))
    huecos = [g_[0] for g_ in golpes]
    if terror and hi > lo + 8.0 and dur >= 60:
        falsa = rng.uniform(lo, hi)                      # crecida que muere sin golpe: engaña al oyente
        if all(abs(falsa - h) > 10.0 for h in huecos):
            huecos.append(falsa)
            golpes.append((falsa, 0.0, True))
    for k, (tg, gg, con_lead) in enumerate(sorted(golpes)):
        principal = abs(tg - t_c) < 1e-6
        lead = min(4.5 if principal else rng.uniform(2.5, 3.5), tg - 0.2)
        if con_lead and lead > 1.0 and P["g_crecida"] > 0:
            if k % 2 == 0 or principal:
                cre = _crecida_ruido(rng, lead, 120.0, 900.0) * P["g_crecida"] * (0.4 + 0.6 * en(tg))
            else:
                cre = _campana_inversa(midi_a_hz(raiz_en(tg) + 24), lead) * P["g_crecida"] * 1.4
            _poner(fL, fR, cre, int((tg - lead) * SR), 1.0, rng.uniform(-0.3, 0.3))
            _sumar(env_fx, cre * 0.4, int((tg - lead) * SR))
        if gg > 0:
            h = _golpe_terror(rng) * gg * P["g_golpe"]
            _poner(fL, fR, h, int(tg * SR), 1.0, 0.0)
            _sumar(env_fx, h * 0.5, int(tg * SR))
    if terror:
        b = _barrido_caida(rng) * P["g_crecida"] * 0.8
        _poner(fL, fR, b, int((t_c + 0.15) * SR), 1.0, 0.0)
        _sumar(env_fx, b * 0.4, int((t_c + 0.15) * SR))
    else:   # tension: dos campanas disonantes (tritono) al llegar al clímax
        for dm, d_t in ((0, 0.0), (6, 0.35)):
            c = _campana_oscura(midi_a_hz(raiz_en(t_c) + 24 + dm)) * P["g_nota"] * 0.7
            _poner(fL, fR, c, int((t_c + d_t) * SR), 1.0, 0.3 if dm else -0.3)
            _sumar(env_fx, c, int((t_c + d_t) * SR))

    # --- hueco previo a cada golpe: el fondo se retira y vuelve tras el impacto
    duck = np.ones(n + cola)
    for th in huecos:
        puntos = [(th - 1.5, 1.0), (th - 0.1, P["hueco"]), (th, P["hueco"]), (th + 0.9, 1.0)]
        duck = np.minimum(duck, np.interp(t_ax, [p[0] for p in puntos], [p[1] for p in puntos]))

    # --- reverberación (distinta por canal) y mezcla
    rv = P["reverb"]
    hL = rv["g"] * (reverberar(env_bed, generador(semilla ^ 0x1111), rv["t60"], rv["fc"]) * duck
                    + reverberar(env_fx, generador(semilla ^ 0x2222), rv["t60"], rv["fc"]))
    hR = rv["g"] * (reverberar(env_bed, generador(semilla ^ 0x3333), rv["t60"], rv["fc"]) * duck
                    + reverberar(env_fx, generador(semilla ^ 0x4444), rv["t60"], rv["fc"]))
    x = np.stack([(bL * duck + fL + hL)[:n], (bR * duck + fR + hR)[:n]], axis=1)
    # saturación suave: recorta los picos del clímax sin tocar el resto (evita que el limitador "bombee")
    ref = 2.2 * float(np.sqrt(np.mean(x ** 2)))
    x = np.tanh(x / ref) * ref
    return acabar(x, P["corte"], dur, orden_corte=4, pasa_altos=P["pasa_altos"], rms_db=P["rms_db"])


# ----------------------------------------------------------------------------- archivo propio
def _resolver_archivo(nombre: str) -> Path:
    for c in (Path(nombre), ASSETS_DIR / "musica" / nombre, RAIZ / nombre):
        if c.is_file():
            return c
    raise SystemExit(f"[vm] No encuentro la pista de música: {nombre} (busqué en assets/musica/)")


def preparar_archivo(ruta: Path, duracion_s: float) -> np.ndarray:
    """Decodifica a 48 kHz estéreo; recorta o repite en bucle con fundido cruzado."""
    with tempfile.TemporaryDirectory(dir=TMP) as carpeta:
        tmp = Path(carpeta) / "musica.wav"
        ejecutar(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", ruta, "-ar", str(SR), "-ac", "2",
                  "-c:a", "pcm_f32le", tmp])
        x, _ = sf.read(str(tmp), dtype="float64", always_2d=True)
    n = int(round(duracion_s * SR))
    if len(x) < SR:
        raise SystemExit(f"[vm] La pista {ruta.name} es demasiado corta (< 1 s)")
    if len(x) >= n:
        x = x[:n]
    else:
        cf = int(min(1.0, 0.1 * len(x) / SR) * SR)
        salida = np.zeros((n + len(x), 2))
        paso = len(x) - cf
        i, pos = 0, 0
        while pos < n:
            seg = x.copy()
            if i > 0:
                w = np.linspace(0, 1, cf)[:, None]
                seg[:cf] *= np.sin(0.5 * np.pi * w)
            w = np.linspace(1, 0, cf)[:, None]
            seg[-cf:] *= np.sin(0.5 * np.pi * w)
            salida[pos:pos + len(seg)] += seg
            pos += paso
            i += 1
        x = salida[:n]
    return acabar(x, 16000.0, duracion_s, orden_corte=2)


# ----------------------------------------------------------------------------- comando
def firma(video, ins, cfg, dur):
    # Ganancia y sidechain pertenecen a la mezcla, no cambian el audio fuente.
    if cfg.get("tipo") == "archivo":
        if not cfg.get("archivo"):
            raise SystemExit("[vm][error] Falta musica.archivo")
        import hashlib
        fuente = _resolver_archivo(cfg["archivo"])
        return [dur, cfg.get("bpm"), hashlib.sha256(fuente.read_bytes()).hexdigest()]
    return [dur, ins.get("titulo", video.name), cfg.get("animo"), cfg.get("bpm"), cfg.get("intensidad")]


def asegurar(video: Path, forzar=False) -> None:
    ins = instrucciones(video)
    cfg = {**config().get("musica", {}), **(ins.get("musica") or {})}
    wav, pulsos = video / "audio/musica.wav", video / "pulsos.js"
    archivo = video / "audio/.musica.json"
    if cfg.get("tipo") == "ninguna":
        if pulsos.exists() or any("pulsos.js" in p.read_text(encoding="utf-8") for p in video.glob("escenas/escena_*.html")):
            vacio = {"bpm": None, "pulsos": [], "fuerza": [], "confianza": 0}
            escribir_json(video / "audio/pulsos.json", vacio)
            pulsos.write_text("window.VM_PULSOS = {pulsos: []};\n", encoding="utf-8")
            escribir_json(archivo, None)
        return
    if not forzar and wav.exists():
        dur = tiempos(video)["duracion_total"]
        actual = firma(video, ins, cfg, dur)
        if not archivo.exists() and abs(sf.info(wav).duration - dur) <= 1 / SR:
            aviso("Música anterior sin firma. Se conserva el WAV. Si cambiaste la pista, usa vm musica.")
            escribir_json(archivo, actual)
        if archivo.exists() and leer_json(archivo) == actual:
            if not pulsos.exists() and any("pulsos.js" in p.read_text(encoding="utf-8")
                                            for p in video.glob("escenas/escena_*.html")):
                x, sr = sf.read(wav, always_2d=True)
                if sr != SR:
                    raise SystemExit("[vm][error] Regenera la música a 48 kHz con vm musica.")
                escribir_pulsos(video, x, cfg.get("tipo", "procedural"), cfg)
            return
    generar(video)


def generar(video: Path, forzar_animo: str | None = None, forzar_bpm: float | None = None) -> Path | None:
    """Genera audio/musica.wav según instrucciones.musica. Devuelve la ruta o None si tipo=ninguna."""
    ins = instrucciones(video)
    cfg = {**config().get("musica", {}), **(ins.get("musica") or {})}
    tipo = cfg.get("tipo", "procedural")
    if tipo == "ninguna":
        info("musica.tipo = ninguna: no se genera archivo de música")
        return None
    dur = float(tiempos(video)["duracion_total"])
    destino = video / "audio" / "musica.wav"
    destino.parent.mkdir(parents=True, exist_ok=True)
    if tipo == "archivo":
        if not cfg.get("archivo"):
            raise SystemExit("[vm] musica.tipo = \"archivo\" requiere musica.archivo")
        ruta = _resolver_archivo(cfg["archivo"])
        x = preparar_archivo(ruta, dur)
        info(f"Música desde archivo: {ruta.name}")
    elif tipo == "procedural":
        animo = forzar_animo or cfg.get("animo") or "calma"
        bpm = forzar_bpm or cfg.get("bpm")
        semilla = sn.semilla_de(f"musica:{ins.get('titulo', video.name)}:{animo}")
        intensidad = cfg.get("intensidad")
        x = sintetizar(animo, bpm, dur, semilla, intensidad)
        tempo = "tempo propio (ignora bpm)" if animo in ANIMOS_OSCUROS else f"{bpm or ANIMOS[animo]['bpm']} bpm"
        curva = "por defecto (creciente)" if intensidad is None else (intensidad if isinstance(intensidad, str) else "propia")
        info(f"Música procedural: ánimo {animo}, {tempo}, intensidad {curva}, semilla {semilla}")
    else:
        raise SystemExit(f"[vm] musica.tipo desconocido: {tipo}")
    n = int(round(dur * SR))
    x = x[:n] if len(x) >= n else np.pad(x, ((0, n - len(x)), (0, 0)))
    sf.write(str(destino), np.clip(x, -1, 1).astype(np.float32), SR, subtype="PCM_16")
    pico = lineal_a_db(np.max(np.abs(x)))
    rms = lineal_a_db(np.sqrt(np.mean(x ** 2)))
    info(f"audio/musica.wav: {len(x) / SR:.3f} s, pico {pico:.1f} dBFS, rms {rms:.1f} dBFS")
    escribir_pulsos(video, x, tipo, cfg, forzar_animo, forzar_bpm)
    escribir_json(video / "audio/.musica.json", firma(video, ins, cfg, dur))
    return destino


CONFIANZA_MIN = 0.25  # por debajo, la pista no tiene un pulso al que valga la pena cortar


def escribir_pulsos(video: Path, x: np.ndarray, tipo: str, cfg: dict, forzar_animo=None, forzar_bpm=None) -> dict:
    """Tempo y rejilla de pulsos de la música del video: `audio/pulsos.json` y `pulsos.js` (VM.pulsos en las escenas)."""
    import json
    from vmlib import pulso
    animo = forzar_animo or cfg.get("animo") or "calma"
    if tipo == "procedural" and animo in ANIMOS_OSCUROS:
        r = {"bpm": None, "pulsos": [], "fuerza": [], "confianza": 0.0}
    elif tipo == "procedural":
        r = pulso.rejilla(min(max(float(forzar_bpm or cfg.get("bpm") or ANIMOS[animo]["bpm"]), 50.0), 200.0),
                          len(x) / SR)
    else:
        r = pulso.analizar(x, SR, cfg.get("bpm"))
        if r["confianza"] < CONFIANZA_MIN:
            aviso(f"La pista no tiene un pulso claro (confianza {r['confianza']:.2f}): no se publica rejilla de pulsos")
            r = {**r, "pulsos": [], "fuerza": []}
    r["origen"] = "sintetizada" if tipo == "procedural" else "analizada"
    (video / "audio" / "pulsos.json").write_text(json.dumps(r, ensure_ascii=False), encoding="utf-8")
    (video / "pulsos.js").write_text("window.VM_PULSOS = " + json.dumps(r, ensure_ascii=False) + ";\n", encoding="utf-8")
    if r["pulsos"]:
        info(f"Pulso: {r['bpm']} bpm, {len(r['pulsos'])} pulsos ({r['origen']}, confianza {r['confianza']:.2f}) -> pulsos.js")
    return r


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="vm musica", description=AYUDA)
    ap.add_argument("video", help="carpeta del video o su nombre dentro de videos/")
    ap.add_argument("--animo", choices=TODOS_ANIMOS, help="fuerza el ánimo (solo procedural)")
    ap.add_argument("--bpm", type=float, help="fuerza el tempo (solo procedural)")
    args = ap.parse_args(argv)
    generar(ruta_video(args.video), args.animo, args.bpm)
    return 0
