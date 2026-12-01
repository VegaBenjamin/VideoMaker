"""Síntesis procedural de audio con numpy (sin dependencias extra).

Contiene:
  * primitivas reutilizables (filtros por FFT, envolventes, fundidos, limitador, escritura WAV);
  * el catálogo de efectos de sonido (`EFECTOS`) que genera el comando `sfx`.

Todo es determinista: cada efecto usa una semilla derivada de su nombre, así que regenerar el set
produce siempre los mismos archivos. Formato de los efectos: 48 kHz, mono, 16 bit, pico -3 dBFS.
El set tiene dos familias: efectos de interfaz (divulgación) y efectos de relato (terror y misterio).

Uso:
    from vmlib import sintesis
    sintesis.generar_set(destino)            # escribe assets/sfx/*.wav
    x = sintesis.EFECTOS["pop"](sintesis.generador(1))
"""
from __future__ import annotations

import zlib
from pathlib import Path
from typing import Callable

import numpy as np
import soundfile as sf

SR = 48000
PICO_SFX_DB = -3.0
DURACION_MAX_SFX = 2.5          # tope general de un efecto (s)
AMBIENTALES = {"viento", "estatica", "trueno", "campana_lejana",   # pueden llegar a 3 s
               "retumbo_cosmico", "resonancia_grave"}
DURACION_MAX_AMBIENTAL = 3.0


# ----------------------------------------------------------------------------- utilidades
def semilla_de(texto: str) -> int:
    """Semilla estable (no depende del hash de Python) a partir de un texto."""
    return zlib.crc32(texto.encode("utf-8")) & 0xFFFFFFFF


def generador(semilla: int) -> np.random.Generator:
    return np.random.default_rng(semilla)


def tiempo(dur: float) -> np.ndarray:
    """Vector de tiempos en segundos para `dur` segundos."""
    return np.arange(int(round(dur * SR))) / SR


def db_a_lineal(db: float) -> float:
    return 10.0 ** (db / 20.0)


def lineal_a_db(x: float) -> float:
    return 20.0 * np.log10(max(float(x), 1e-12))


def midi_a_hz(m: float) -> float:
    return 440.0 * 2.0 ** ((m - 69.0) / 12.0)


# ----------------------------------------------------------------------------- filtros (FFT, fase cero)
def _respuesta(f: np.ndarray, tipo: str, fc, orden: int) -> np.ndarray:
    """Magnitud tipo Butterworth. tipo: 'pb' (pasa bajos), 'pa' (pasa altos), 'banda' (fc=(f1, f2))."""
    if tipo == "pb":
        return 1.0 / np.sqrt(1.0 + (f / fc) ** (2 * orden))
    if tipo == "pa":
        r = (f / fc) ** (2 * orden)
        return np.sqrt(r / (1.0 + r))
    if tipo == "banda":
        return _respuesta(f, "pa", fc[0], orden) * _respuesta(f, "pb", fc[1], orden)
    raise ValueError(f"tipo de filtro desconocido: {tipo}")


def _tam_fft(n: int) -> int:
    return 1 << max(int(n + SR // 4 - 1), 1).bit_length()


def filtrar(x: np.ndarray, tipo: str, fc, orden: int = 2) -> np.ndarray:
    """Filtra `x` (1-D o (n, canales)) en el dominio de la frecuencia, sin desfase."""
    x = np.asarray(x, dtype=np.float64)
    n = x.shape[0]
    N = _tam_fft(n)
    f = np.fft.rfftfreq(N, 1.0 / SR)
    H = _respuesta(f, tipo, fc, orden)
    if x.ndim == 2:
        H = H[:, None]
    return np.fft.irfft(np.fft.rfft(x, N, axis=0) * H, N, axis=0)[:n]


def barrido_ruido(rng: np.random.Generator, fc_t: np.ndarray, ancho_oct: float = 1.0,
                  f_min: float = 80.0, f_max: float = 14000.0, bandas: int = 26) -> np.ndarray:
    """Ruido filtrado cuya frecuencia central sigue la curva `fc_t` (Hz por muestra)."""
    n = len(fc_t)
    N = _tam_fft(n)
    f = np.fft.rfftfreq(N, 1.0 / SR)
    espectro = np.fft.rfft(rng.standard_normal(n), N)
    centros = np.geomspace(f_min, f_max, bandas)
    lfc = np.log2(np.clip(fc_t, f_min, f_max))
    sigma = ancho_oct / 2.0
    sal = np.zeros(n)
    for c in centros:
        h = _respuesta(f, "banda", (c / 2 ** 0.3, c * 2 ** 0.3), 2)
        banda = np.fft.irfft(espectro * h, N)[:n]
        sal += banda * np.exp(-0.5 * ((lfc - np.log2(c)) / sigma) ** 2)
    return sal


# ----------------------------------------------------------------------------- envolventes y tonos
def ataque(t: np.ndarray, a: float) -> np.ndarray:
    return np.minimum(1.0, t / max(a, 1e-6))


def exp_caida(t: np.ndarray, tau: float) -> np.ndarray:
    return np.exp(-t / tau)


def fase(f_t: np.ndarray) -> np.ndarray:
    """Fase acumulada (radianes) de una frecuencia instantánea f_t (Hz por muestra)."""
    return 2.0 * np.pi * np.cumsum(f_t) / SR


def fundido(x: np.ndarray, entrada: float = 0.0, salida: float = 0.0) -> np.ndarray:
    """Fundido de coseno elevado al inicio y/o al final (segundos). Admite mono o estéreo."""
    x = np.array(x, dtype=np.float64)
    n = x.shape[0]
    ne, ns = min(int(entrada * SR), n), min(int(salida * SR), n)
    if ne > 0:
        c = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, ne))
        x[:ne] *= c if x.ndim == 1 else c[:, None]
    if ns > 0:
        c = 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, ns))
        x[n - ns:] *= c if x.ndim == 1 else c[:, None]
    return x


def normalizar_pico(x: np.ndarray, db: float = PICO_SFX_DB) -> np.ndarray:
    p = float(np.max(np.abs(x))) if len(x) else 0.0
    return x if p < 1e-9 else x * (db_a_lineal(db) / p)


def limitador(x: np.ndarray, techo: float, ventana_ms: float = 8.0) -> np.ndarray:
    """Limitador con anticipación (mono o estéreo): ningún pico supera `techo` (lineal)."""
    x = np.asarray(x, dtype=np.float64)
    n = x.shape[0]
    blk = max(int(SR * 0.001), 1)
    nb = -(-n // blk)
    a = np.abs(x if x.ndim == 1 else x.max(axis=1))
    a = np.pad(a, (0, nb * blk - n)).reshape(nb, blk).max(axis=1)
    g = np.minimum(1.0, techo / np.maximum(a, 1e-9))
    w = max(int(ventana_ms), 1)
    gp = np.pad(g, (w, w), mode="edge")
    gmin = np.lib.stride_tricks.sliding_window_view(gp, 2 * w + 1).min(axis=1)
    gmp = np.pad(gmin, (w, w), mode="edge")
    gs = np.lib.stride_tricks.sliding_window_view(gmp, 2 * w + 1).mean(axis=1)
    gm = np.interp(np.arange(n), (np.arange(nb) + 0.5) * blk, gs)
    y = x * (gm if x.ndim == 1 else gm[:, None])
    return np.clip(y, -techo, techo)


def reverberar(x: np.ndarray, rng: np.random.Generator, t60: float = 2.5, fc: float = 2500.0,
               predelay: float = 0.02) -> np.ndarray:
    """Solo la señal húmeda de una reverberación por convolución con ruido decreciente.

    Devuelve un vector de la misma longitud que `x` (la cola se corta: añade silencio al final de `x`
    si quieres conservarla). Cada llamada con otro `rng` da una respuesta distinta, útil para estéreo.
    """
    x = np.asarray(x, dtype=np.float64)
    n = len(x)
    nir = int((t60 * 1.1 + predelay) * SR)
    t = np.arange(nir) / SR
    ir = rng.standard_normal(nir) * np.exp(-6.9078 * t / t60)       # -60 dB a los t60 segundos
    ir[: int(predelay * SR)] = 0.0
    ir = filtrar(ir, "pb", fc, 2)
    ir /= np.sqrt(np.sum(ir ** 2)) + 1e-12
    N = 1 << int(n + nir - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:n]


def escribir_wav(ruta: Path | str, x: np.ndarray) -> None:
    ruta = Path(ruta)
    ruta.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(ruta), np.clip(x, -1.0, 1.0).astype(np.float32), SR, subtype="PCM_16")


def _acabar(x: np.ndarray, salida: float | None = None) -> np.ndarray:
    """Cierre común de cada efecto: sin continua, fundidos cortos y pico a -3 dBFS."""
    x = filtrar(x, "pa", 25.0, 2)
    salida = salida if salida is not None else min(0.02, len(x) / SR * 0.1)
    x = fundido(x, 0.0005, salida)
    return normalizar_pico(x)


# ----------------------------------------------------------------------------- efectos
def _whoosh(rng):
    n = int(0.9 * SR)
    u = np.arange(n) / n
    # la frecuencia central sube hasta la mitad y vuelve a bajar
    fc = 350.0 * (3200.0 / 350.0) ** np.sin(np.pi * u ** 0.85)
    x = barrido_ruido(rng, fc, ancho_oct=1.4)
    env = np.sin(np.pi * u ** 0.8) ** 2
    return _acabar(x * env, 0.08)


def _swish(rng):
    n = int(0.32 * SR)
    u = np.arange(n) / n
    fc = 1400.0 * (7000.0 / 1400.0) ** (u ** 1.3)
    x = barrido_ruido(rng, fc, ancho_oct=1.0, f_min=500)
    env = (u ** 0.35) * (1 - u) ** 1.8
    return _acabar(x * env, 0.03)


def _pop(rng):
    t = tiempo(0.16)
    f = 150.0 + 650.0 * exp_caida(t, 0.022)
    x = np.sin(fase(f)) * exp_caida(t, 0.045) * ataque(t, 0.001)
    x += 0.15 * rng.standard_normal(len(t)) * exp_caida(t, 0.003)
    return _acabar(x, 0.02)


def _click(rng):
    t = tiempo(0.05)
    ruido = filtrar(rng.standard_normal(len(t)), "banda", (1500.0, 6000.0), 2) * exp_caida(t, 0.004)
    tono = 0.6 * np.sin(2 * np.pi * 1600 * t) * exp_caida(t, 0.006)
    return _acabar(ruido + tono, 0.01)


def _tic(rng):
    t = tiempo(0.09)
    x = np.sin(2 * np.pi * 2400 * t) + 0.3 * np.sin(2 * np.pi * 4800 * t)
    return _acabar(x * exp_caida(t, 0.014) * ataque(t, 0.0008), 0.015)


def _ding(rng):
    t = tiempo(1.3)
    f0 = 1174.66  # re6
    x = (np.sin(2 * np.pi * f0 * t) * exp_caida(t, 0.42)
         + 0.28 * np.sin(2 * np.pi * f0 * 2.01 * t) * exp_caida(t, 0.22)
         + 0.1 * np.sin(2 * np.pi * f0 * 3.98 * t) * exp_caida(t, 0.1))
    return _acabar(x * ataque(t, 0.002), 0.2)


def _campanilla(rng):
    t = tiempo(1.4)
    ratios = [1.0, 2.76, 5.40, 8.93]
    amps = [1.0, 0.55, 0.3, 0.14]
    taus = [0.55, 0.35, 0.22, 0.12]
    x = np.zeros_like(t)
    for inicio, g, f0 in ((0.0, 1.0, 1568.0), (0.16, 0.7, 2093.0)):
        tt = np.clip(t - inicio, 0, None)
        mascara = (t >= inicio).astype(float)
        for r, a, tau in zip(ratios, amps, taus):
            x += g * a * np.sin(2 * np.pi * f0 * r * tt) * exp_caida(tt, tau) * mascara * ataque(tt, 0.002)
    return _acabar(x, 0.25)


def _exito(rng):
    t = tiempo(1.2)
    x = np.zeros_like(t)
    notas = [(0.00, 523.25), (0.09, 659.25), (0.18, 783.99), (0.27, 1046.5)]
    for i, (inicio, f) in enumerate(notas):
        tt = np.clip(t - inicio, 0, None)
        tau = 0.55 if i == len(notas) - 1 else 0.18
        s = np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * 2 * f * tt) + 0.12 * np.sin(2 * np.pi * 3 * f * tt)
        x += s * exp_caida(tt, tau) * ataque(tt, 0.004) * (t >= inicio)
    return _acabar(x, 0.15)


def _error(rng):
    t = tiempo(0.55)
    x = np.zeros_like(t)
    for inicio, f in ((0.0, 196.0), (0.24, 147.0)):
        tt = np.clip(t - inicio, 0, None)
        dur = 0.24
        ph = 2 * np.pi * f * tt
        s = sum(np.sin(k * ph) / k for k in range(1, 8, 2))  # cuadrada suave
        s = s * (0.55 + 0.45 * np.sin(2 * np.pi * 26 * tt))  # zumbido
        env = ataque(tt, 0.008) * np.clip((inicio + dur - t) / 0.04, 0, 1) * (t >= inicio)
        x += s * env
    x = filtrar(x, "pb", 1100.0, 3)
    return _acabar(x, 0.05)


def _impacto(rng):
    t = tiempo(1.2)
    f = 36.0 + 80.0 * exp_caida(t, 0.06)
    cuerpo = np.sin(fase(f)) * exp_caida(t, 0.32) * ataque(t, 0.002)
    golpe = filtrar(rng.standard_normal(len(t)), "pb", 900.0, 2) * exp_caida(t, 0.1)
    chasquido = filtrar(rng.standard_normal(len(t)), "pa", 1500.0, 2) * exp_caida(t, 0.01) * 0.4
    x = np.tanh(1.8 * (cuerpo + 0.5 * golpe + chasquido))
    return _acabar(x, 0.25)


def _riser(rng):
    n = int(1.5 * SR)
    u = np.arange(n) / n
    fc = 200.0 * (9000.0 / 200.0) ** u
    ruido = barrido_ruido(rng, fc, ancho_oct=1.6)
    tono = np.sin(fase(200.0 * (8.0 ** u))) * 0.5
    env = u ** 2.0
    return _acabar((ruido + tono) * env, 0.012)


def _caida(rng):
    t = tiempo(0.9)
    u = t / 0.9
    f = 1500.0 * np.exp(-3.4 * u) + 90.0
    f = f * (1 + 0.012 * np.sin(2 * np.pi * 7 * t))
    ph = fase(f)
    x = np.sin(ph) + 0.25 * np.sin(2 * ph)
    return _acabar(x * ataque(t, 0.01) * (1 - u) ** 1.2, 0.1)


def _burbuja(rng):
    t = tiempo(0.55)
    x = np.zeros_like(t)
    for inicio, f0 in ((0.0, 520.0), (0.15, 740.0), (0.31, 610.0)):
        tt = np.clip(t - inicio, 0, None)
        f = f0 * (1 + 1.4 * np.minimum(tt / 0.07, 1.0) ** 0.8 * np.exp(-tt / 0.2))
        x += np.sin(fase(f)) * exp_caida(tt, 0.045) * ataque(tt, 0.004) * (t >= inicio)
    return _acabar(x, 0.08)


def _teclado(rng):
    n = int(0.9 * SR)
    x = np.zeros(n)
    pos = 0.02
    while pos < 0.78:
        i = int(pos * SR)
        ln = int(0.06 * SR)
        tt = np.arange(ln) / SR
        brillo = rng.uniform(1800, 3600)
        chasquido = filtrar(rng.standard_normal(ln), "banda", (brillo * 0.5, brillo * 1.6), 2) * exp_caida(tt, 0.006)
        thunk = np.sin(2 * np.pi * rng.uniform(150, 230) * tt) * exp_caida(tt, 0.014) * 0.6
        x[i:i + ln] += (chasquido + thunk) * rng.uniform(0.7, 1.0)
        pos += rng.uniform(0.07, 0.16)
    return _acabar(x, 0.05)


def _glitch(rng):
    n = int(0.45 * SR)
    x = np.zeros(n)
    pos = 0
    while pos < n:
        seg = min(int(rng.uniform(0.012, 0.05) * SR), n - pos)
        tipo = int(rng.integers(0, 3))
        tt = np.arange(seg) / SR
        if tipo == 0:
            f = float(rng.choice([220, 330, 440, 660, 880, 1320]))
            s = np.sign(np.sin(2 * np.pi * f * tt)) * 0.6
        elif tipo == 1:
            s = rng.uniform(-1, 1, seg)
        else:
            s = np.zeros(seg)
        mantener = int(rng.integers(2, 12))
        s = np.repeat(s[::mantener], mantener)[:seg]
        s = np.round(s * 4) / 4
        x[pos:pos + seg] = s
        pos += seg
    x = filtrar(x, "pb", 8000.0, 2)
    return _acabar(x, 0.03)


def _latido(rng):
    t = tiempo(0.75)
    x = np.zeros_like(t)
    for inicio, g in ((0.0, 1.0), (0.24, 0.7)):
        tt = np.clip(t - inicio, 0, None)
        f = 48.0 + 40.0 * exp_caida(tt, 0.03)
        s = np.sin(fase(f)) * exp_caida(tt, 0.075) * ataque(tt, 0.008) * (t >= inicio)
        x += g * s
    x += 0.12 * filtrar(rng.standard_normal(len(t)), "pb", 200.0, 2) * exp_caida(np.clip(t, 0, None), 0.05)
    x = np.tanh(1.5 * x)
    return _acabar(x, 0.15)


# ----------------------------------------------------------------------------- efectos de relato
# Pensados para historias de terror y misterio narradas. Los más graves (golpe_grave, sub_caida,
# trueno) llevan además armónicos audibles en parlantes de teléfono, que no reproducen < 80 Hz.
def _serrucho(ph: np.ndarray) -> np.ndarray:
    """Onda diente de sierra a partir de una fase en radianes."""
    return 2.0 * ((ph / (2.0 * np.pi)) % 1.0) - 1.0


def _golpe_grave(rng):
    t = tiempo(1.6)
    f = 38.0 + 62.0 * exp_caida(t, 0.05)
    cuerpo = np.sin(fase(f)) * exp_caida(t, 0.42) * ataque(t, 0.003)
    armonico = 0.35 * np.sin(fase(2.0 * f)) * exp_caida(t, 0.12)
    golpe = 0.7 * filtrar(rng.standard_normal(len(t)), "pb", 260.0, 2) * exp_caida(t, 0.07) * ataque(t, 0.001)
    ronroneo = 0.25 * filtrar(rng.standard_normal(len(t)), "pb", 110.0, 2) * exp_caida(t, 0.5)
    x = np.tanh(1.6 * (cuerpo + armonico + golpe + ronroneo))
    return _acabar(x, 0.3)


def _sub_caida(rng):
    t = tiempo(1.8)
    u = t / 1.8
    f = 30.0 + 90.0 * np.exp(-3.0 * u)
    ph = fase(f)
    x = np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)
    x = np.tanh(1.4 * x * ataque(t, 0.03) * (1 - u) ** 1.3)
    return _acabar(x, 0.3)


def _susurro(rng):
    """Sílabas de ruido con formantes de vocal (sin palabras reconocibles)."""
    n = int(1.6 * SR)
    x = np.zeros(n)
    vocales = [(420, 1900, 2700), (700, 1200, 2500), (300, 2200, 3100), (550, 1500, 2600)]
    pos = 0.06
    for f1, f2, f3 in vocales:
        ln = int(rng.uniform(0.2, 0.3) * SR)
        i0 = int(pos * SR)
        if i0 + ln > n:
            break
        ruido = rng.standard_normal(ln)
        s = sum(g * filtrar(ruido, "banda", (f * 0.88, f * 1.14), 2) for f, g in ((f1, 1.0), (f2, 0.6), (f3, 0.3)))
        u = np.arange(ln) / ln
        siseo = 0.5 * filtrar(rng.standard_normal(ln), "banda", (4500.0, 8000.0), 2) * np.exp(-u / 0.12)
        x[i0:i0 + ln] += (s * 3.0 + siseo) * np.sin(np.pi * u) ** 1.5 * rng.uniform(0.75, 1.0)
        pos += ln / SR + rng.uniform(0.03, 0.08)
    return _acabar(x, 0.15)


def _respiracion(rng):
    """Inhalación creciente y exhalación más larga y suave."""
    n = int(2.4 * SR)
    t = np.arange(n) / SR
    fc = np.full(n, 700.0)
    env = np.zeros(n)
    i1 = (t >= 0.05) & (t < 0.95)
    v = (t[i1] - 0.05) / 0.9
    fc[i1] = 700.0 * (1500.0 / 700.0) ** v
    env[i1] = np.sin(np.pi * v ** 0.8) ** 1.5 * 0.8
    i2 = (t >= 1.15) & (t < 2.3)
    v = (t[i2] - 1.15) / 1.15
    fc[i2] = 1300.0 * (550.0 / 1300.0) ** v
    env[i2] = np.sin(np.pi * v ** 0.55) ** 1.5
    x = barrido_ruido(rng, fc, ancho_oct=1.3, f_min=200.0, f_max=4000.0) * env
    return _acabar(x, 0.12)


def _viento(rng):
    n = int(3.0 * SR)
    t = np.arange(n) / SR
    p = rng.uniform(0, 2 * np.pi, 4)
    lfo = (0.5 * np.sin(2 * np.pi * 0.31 * t + p[0]) + 0.3 * np.sin(2 * np.pi * 0.73 * t + p[1])
           + 0.2 * np.sin(2 * np.pi * 1.3 * t + p[2]))
    fc = 450.0 * 2.0 ** (0.9 * lfo)
    racha = 0.55 + 0.45 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.4 * t + p[3]))
    x = barrido_ruido(rng, fc, ancho_oct=1.2, f_min=120.0, f_max=3000.0) * racha
    x = x / (np.max(np.abs(x)) + 1e-9) + 0.06 * np.sin(fase(700.0 * 2.0 ** (0.4 * lfo))) * racha ** 2
    return _acabar(fundido(x, 0.6, 0.0), 0.8)


def _paso(rng, f0: float) -> np.ndarray:
    t = tiempo(0.25)
    golpe = np.sin(fase(f0 * (0.7 + 0.5 * exp_caida(t, 0.03)))) * exp_caida(t, 0.035) * ataque(t, 0.002)
    cuero = filtrar(rng.standard_normal(len(t)), "banda", (250.0, 1600.0), 2) * exp_caida(t, 0.02) * ataque(t, 0.001)
    roce = 0.15 * filtrar(rng.standard_normal(len(t)), "banda", (1500.0, 5000.0), 2) * exp_caida(t, 0.06) * (t > 0.03)
    return 0.9 * golpe + 0.9 * cuero + roce


def _pasos(rng):
    n = int(2.0 * SR)
    x = np.zeros(n)
    for inicio, g, f0 in ((0.10, 0.6, 95.0), (0.72, 0.8, 88.0), (1.30, 1.0, 82.0)):
        s = _paso(rng, f0) * g
        i = int((inicio + rng.uniform(-0.02, 0.02)) * SR)
        x[i:i + len(s)] += s
    return _acabar(x, 0.15)


def _puerta(rng):
    """Chirrido de bisagra (fricción con saltos) y cierre con golpe de madera y pestillo."""
    t = tiempo(2.2)
    u = np.clip((t - 0.05) / 1.2, 0, 1)
    activo = ((t >= 0.05) & (t < 1.25)).astype(float)
    f = 170.0 * (1 + 0.9 * u ** 1.3) * (1 + 0.04 * np.sin(2 * np.pi * 5.3 * t))
    chirrido = filtrar(_serrucho(fase(f)), "banda", (300.0, 2200.0), 2)
    chirrido += 0.15 * filtrar(rng.standard_normal(len(t)), "banda", (500.0, 2500.0), 2)
    adherencia = 0.35 + 0.65 * np.abs(np.sin(np.pi * (34.0 + 20.0 * u) * t))
    chirrido = chirrido * np.sin(np.pi * u) ** 0.8 * activo * adherencia
    dt = np.clip(t - 1.45, 0, None)
    cierre = (t >= 1.45).astype(float)
    golpe = np.sin(fase(70.0 + 80.0 * exp_caida(dt, 0.025))) * exp_caida(dt, 0.12) * ataque(dt, 0.002) * cierre
    madera = 0.8 * filtrar(rng.standard_normal(len(t)), "pb", 900.0, 2) * exp_caida(dt, 0.05) * cierre
    dp = np.clip(t - 1.56, 0, None)
    pestillo = 0.4 * filtrar(rng.standard_normal(len(t)), "banda", (1500.0, 5500.0), 2) * exp_caida(dp, 0.004) * (t >= 1.56)
    return _acabar(0.55 * chirrido + 1.2 * (golpe + madera) + pestillo, 0.3)


def _chirrido(rng):
    t = tiempo(1.0)
    u = t / 1.0
    f = (650.0 + 900.0 * u ** 0.8) * (1 + 0.06 * np.sin(2 * np.pi * 43 * t) + 0.03 * np.sin(2 * np.pi * 97 * t))
    x = filtrar(_serrucho(fase(f)), "banda", (500.0, 3500.0), 2)
    x += 0.1 * filtrar(rng.standard_normal(len(t)), "banda", (800.0, 4000.0), 2)
    x *= ataque(t, 0.05) * np.sin(np.pi * u ** 0.7) * (0.6 + 0.4 * np.abs(np.sin(np.pi * 28 * t)))
    return _acabar(x, 0.08)


def _estatica(rng):
    """Ruido de radio mal sintonizada: ráfagas irregulares y chasquidos."""
    n = int(2.5 * SR)
    t = np.arange(n) / SR
    ruido = filtrar(rng.standard_normal(n), "banda", (300.0, 5500.0), 2)
    paso = SR // 200
    g = np.repeat(rng.random(n // paso + 2), paso)[:n]
    ventana = int(0.003 * SR)
    puerta = np.convolve((g > 0.55).astype(float), np.ones(ventana) / ventana, mode="same")
    env = (0.25 + 0.75 * puerta) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.8 * t))
    chasquidos = (rng.random(n) > 0.9985) * rng.uniform(-1.0, 1.0, n)
    chasquidos = filtrar(np.convolve(chasquidos, np.exp(-np.arange(96) / 20.0), mode="same"), "pa", 1000.0, 2)
    x = ruido * env + 3.0 * chasquidos
    return _acabar(fundido(x, 0.3, 0.0), 0.4)


def _trueno(rng):
    n = int(3.0 * SR)
    t = np.arange(n) / SR
    dt = np.clip(t - 0.04, 0, None)
    crujido = filtrar(rng.standard_normal(n), "banda", (300.0, 3500.0), 2) * exp_caida(dt, 0.05) * ataque(dt, 0.002) * (t >= 0.04)
    base = 1.2 * filtrar(rng.standard_normal(n), "pb", 90.0, 2) * exp_caida(t, 0.9) * ataque(t, 0.08)
    retumbo = np.zeros(n)
    t0 = 0.1
    for k in range(6):
        t0 += rng.uniform(0.18, 0.4)
        tt = np.clip(t - t0, 0, None)
        r = filtrar(rng.standard_normal(n), "pb", 520.0 / (1 + 0.5 * k), 2)
        retumbo += r * exp_caida(tt, rng.uniform(0.35, 0.7)) * ataque(tt, 0.05) * (t >= t0) * rng.uniform(0.5, 1.0)
    x = np.tanh(1.2 * (0.9 * crujido + base + 0.7 * retumbo / 3.0))
    return _acabar(x, 0.8)


def _gota(rng):
    t = tiempo(0.9)

    def plink(inicio, f0):
        tt = np.clip(t - inicio, 0, None)
        f = f0 * (1 + 0.9 * (1 - exp_caida(tt, 0.012)))
        return np.sin(fase(f)) * exp_caida(tt, 0.04) * ataque(tt, 0.001) * (t >= inicio)

    eco = filtrar(0.3 * plink(0.23, 640.0) + 0.12 * plink(0.46, 640.0), "pb", 1500.0, 2)
    return _acabar(plink(0.0, 640.0) + eco, 0.15)


def _campana_lejana(rng):
    t = tiempo(3.0)
    ratios = [0.5, 1.0, 1.183, 1.506, 2.0, 2.514, 3.0]
    amps = [0.3, 1.0, 0.55, 0.4, 0.5, 0.2, 0.12]
    taus = [2.2, 1.8, 1.4, 1.0, 0.9, 0.5, 0.35]
    f0 = 261.6
    x = np.zeros_like(t)
    for r, a, tau in zip(ratios, amps, taus):
        x += a * np.sin(2 * np.pi * f0 * r * t) * exp_caida(t, tau)
    x += 0.5 * np.sin(2 * np.pi * f0 * 1.002 * t) * exp_caida(t, 1.8)          # batido lento
    x += 0.3 * filtrar(rng.standard_normal(len(t)), "pb", 1200.0, 2) * exp_caida(t, 0.01)
    x = filtrar(x * ataque(t, 0.004), "pb", 2500.0, 2)
    x = x * 0.7 + 0.6 * reverberar(x, rng, 1.8, 2000.0)
    return _acabar(x, 0.6)


def _cristal(rng):
    t = tiempo(1.4)
    f0 = 2093.0
    x = np.zeros_like(t)
    for r, a, tau in zip([1.0, 2.32, 4.25, 6.63], [1.0, 0.6, 0.35, 0.2], [0.5, 0.3, 0.15, 0.08]):
        x += a * np.sin(2 * np.pi * f0 * r * t) * exp_caida(t, tau)
    x *= 0.5 * ataque(t, 0.001)
    x += 0.8 * filtrar(rng.standard_normal(len(t)), "banda", (2500.0, 9000.0), 2) * exp_caida(t, 0.05) * ataque(t, 0.0005)
    pos = 0.03
    for _ in range(9):
        tt = np.clip(t - pos, 0, None)
        x += 0.35 * rng.uniform(0.5, 1.0) * np.sin(2 * np.pi * rng.uniform(2200.0, 5200.0) * tt) \
            * exp_caida(tt, 0.03) * (t >= pos)
        pos += rng.uniform(0.05, 0.12)
    return _acabar(x, 0.2)


def _tension_cuerda(rng):
    """Crecida corta de cuerda frotada: dos notas a un semitono (G3 y G#3) que se abren y se cortan."""
    t = tiempo(2.5)
    u = t / 2.5
    vib = 1 + 0.004 * u * np.sin(2 * np.pi * 5.4 * t)
    voz = np.zeros_like(t)
    for i, (f, g) in enumerate(((196.0 * (1 + 0.02 * u), 1.0), (207.65 * (1 + 0.015 * u), 0.8))):
        for j, cents in enumerate((-6, 0, 7)):
            voz += g * _serrucho(fase(f * vib * 2 ** (cents / 1200)) + 1.3 * (3 * i + j))
    x = filtrar(voz, "pb", 700.0, 2) * (1 - u) + filtrar(voz, "pb", 3000.0, 2) * u
    x += 0.04 * u * filtrar(rng.standard_normal(len(t)), "banda", (1500.0, 4000.0), 2) * np.max(np.abs(x))
    return _acabar(x * u ** 1.8 * ataque(t, 0.1), 0.15)


def _tictac(rng):
    n = int(1.9 * SR)
    x = np.zeros(n)
    for k, inicio in enumerate((0.05, 0.55, 1.05, 1.55)):
        f, g = (1900.0, 1.0) if k % 2 == 0 else (1500.0, 0.8)
        tt = tiempo(0.1)
        s = (filtrar(rng.standard_normal(len(tt)), "banda", (1200.0, 4500.0), 2) * exp_caida(tt, 0.006)
             + 0.7 * np.sin(2 * np.pi * f * tt) * exp_caida(tt, 0.02)
             + 0.4 * np.sin(2 * np.pi * 180.0 * tt) * exp_caida(tt, 0.015)) * ataque(tt, 0.0005) * g
        i = int(inicio * SR)
        x[i:i + len(s)] += s
    return _acabar(x, 0.2)


# ----------------------------------------------------------------------------- efectos de escala
# Pensados para temas de inmensidad (espacio, astronomía, escalas enormes): graves, lentos y con
# reverberación larga, en vez de los sonidos de interfaz cortos y brillantes. Llevan armónicos
# sobre 80 Hz para que se oigan en el parlante de un teléfono.
def _retumbo_cosmico(rng):
    """Golpe subgrave enorme con cola larga: revelación de algo gigantesco."""
    t = tiempo(3.0)
    f = 32.0 + 48.0 * exp_caida(t, 0.12)
    ph = fase(f)
    cuerpo = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.22 * np.sin(3 * ph)) * exp_caida(t, 0.9) * ataque(t, 0.012)
    aire = 0.5 * filtrar(rng.standard_normal(len(t)), "pb", 180.0, 2) * exp_caida(t, 0.6) * ataque(t, 0.02)
    x = np.tanh(1.3 * (cuerpo + aire))
    x = x * 0.8 + 0.7 * reverberar(x, rng, 3.0, 900.0, 0.04)
    return _acabar(x, 0.9)


def _barrido_profundo(rng):
    """Barrido de aire grave y ancho, lento: la cámara se aleja a gran escala."""
    n = int(1.8 * SR)
    u = np.arange(n) / n
    fc = 90.0 * (1100.0 / 90.0) ** np.sin(np.pi * u ** 0.7)
    x = barrido_ruido(rng, fc, ancho_oct=1.8)
    sub = 0.5 * np.sin(fase(45.0 + 25.0 * np.sin(np.pi * u))) * np.sin(np.pi * u)
    env = np.sin(np.pi * u ** 0.75) ** 1.5
    x = (x + sub) * env
    x = x * 0.8 + 0.5 * reverberar(x, rng, 2.0, 1200.0)
    return _acabar(x, 0.25)


def _crecida_cosmica(rng):
    """Dron grave en quinta que crece y se corta: tensión antes de una revelación de escala."""
    t = tiempo(2.5)
    u = t / 2.5
    x = np.zeros_like(t)
    for f0, g in ((55.0, 1.0), (82.4, 0.7), (110.0, 0.5), (164.8, 0.3)):
        for cents in (-7, 0, 6):
            x += g * np.sin(fase(f0 * (1 + 0.03 * u) * 2 ** (cents / 1200)) + rng.uniform(0, 6.28))
    x = filtrar(x, "pb", 300.0, 2) * (1 - u ** 2) + filtrar(x, "pb", 1800.0, 2) * u ** 2
    aire = 0.6 * barrido_ruido(rng, 200.0 * (3000.0 / 200.0) ** u, ancho_oct=1.6) * np.max(np.abs(x))
    x = (x + aire) * u ** 2.2 * ataque(t, 0.2)
    return _acabar(np.tanh(1.2 * x / (np.max(np.abs(x)) + 1e-9)), 0.03)


def _resonancia_grave(rng):
    """Gong grave inarmónico con cola larga: cifra o dato de escala que se asienta."""
    t = tiempo(3.0)
    f0 = 73.4
    x = np.zeros_like(t)
    for r, a, tau in zip([1.0, 1.52, 2.07, 2.76, 3.41, 4.9], [1.0, 0.7, 0.5, 0.35, 0.22, 0.12],
                         [1.6, 1.3, 1.0, 0.8, 0.6, 0.4]):
        x += a * np.sin(2 * np.pi * f0 * r * t * (1 + 0.002 * np.sin(2 * np.pi * 0.7 * t))) * exp_caida(t, tau)
    x += 0.4 * filtrar(rng.standard_normal(len(t)), "pb", 600.0, 2) * exp_caida(t, 0.03)
    x = filtrar(x * ataque(t, 0.006), "pb", 1800.0, 2)
    x = x * 0.75 + 0.6 * reverberar(x, rng, 2.8, 1500.0, 0.03)
    return _acabar(x, 0.8)


def _pulso_estelar(rng):
    """Pulso grave suave con brillo de aire: aparece un rótulo o una estrella pequeña."""
    t = tiempo(1.4)
    f = 60.0 + 40.0 * exp_caida(t, 0.05)
    golpe = np.sin(fase(f)) * exp_caida(t, 0.22) * ataque(t, 0.01)
    brillo = 0.25 * filtrar(rng.standard_normal(len(t)), "banda", (2500.0, 7000.0), 2) * exp_caida(t, 0.35) * ataque(t, 0.05)
    x = golpe + brillo
    x = x * 0.8 + 0.5 * reverberar(x, rng, 1.6, 2500.0)
    return _acabar(x, 0.3)


def _brillo_estelar(rng):
    """Racimo de armónicos agudos lentos y difusos: luz, destello lejano, magnitud serena."""
    t = tiempo(2.5)
    u = t / 2.5
    x = np.zeros_like(t)
    for f in (1046.5, 1318.5, 1568.0, 2093.0, 2637.0):
        trem = 0.6 + 0.4 * np.sin(2 * np.pi * rng.uniform(0.8, 2.2) * t + rng.uniform(0, 6.28))
        x += np.sin(2 * np.pi * f * t + rng.uniform(0, 6.28)) * trem * rng.uniform(0.4, 1.0)
    env = np.sin(np.pi * u ** 0.6) ** 2
    x = x * env * 0.5
    x = x * 0.5 + 0.8 * reverberar(x, rng, 2.5, 6000.0)
    return _acabar(x, 0.5)


EFECTOS: dict[str, Callable[[np.random.Generator], np.ndarray]] = {
    "whoosh": _whoosh, "swish": _swish, "pop": _pop, "click": _click, "tic": _tic, "ding": _ding,
    "campanilla": _campanilla, "exito": _exito, "error": _error, "impacto": _impacto,
    "riser": _riser, "caida": _caida, "burbuja": _burbuja, "teclado": _teclado, "glitch": _glitch,
    "latido": _latido,
    # relato (terror y misterio)
    "golpe_grave": _golpe_grave, "sub_caida": _sub_caida, "susurro": _susurro, "respiracion": _respiracion,
    "viento": _viento, "pasos": _pasos, "puerta": _puerta, "chirrido": _chirrido, "estatica": _estatica,
    "trueno": _trueno, "gota": _gota, "campana_lejana": _campana_lejana, "cristal": _cristal,
    "tension_cuerda": _tension_cuerda, "tictac": _tictac,
    # escala (espacio, inmensidad)
    "retumbo_cosmico": _retumbo_cosmico, "barrido_profundo": _barrido_profundo,
    "crecida_cosmica": _crecida_cosmica, "resonancia_grave": _resonancia_grave,
    "pulso_estelar": _pulso_estelar, "brillo_estelar": _brillo_estelar,
}

DESCRIPCIONES = {
    "whoosh": "barrido de aire que sube y baja (transición entre escenas, aparición de elementos grandes)",
    "swish": "barrido corto y agudo (entrada rápida de texto o iconos)",
    "pop": "burbuja seca que estalla (aparece un elemento, número o ícono)",
    "click": "clic seco de interfaz",
    "tic": "tic metálico muy breve (cuenta regresiva, ítems de lista)",
    "ding": "campana limpia aguda (acierto, dato clave)",
    "campanilla": "campanilla doble brillante (revelación, detalle agradable)",
    "exito": "arpegio ascendente de cuatro notas (logro, resolución)",
    "error": "dos zumbidos graves descendentes (error, mito falso)",
    "impacto": "golpe grave con cola (frase de impacto, corte dramático)",
    "riser": "ruido ascendente de tensión (antes de una revelación)",
    "caida": "tono que se desploma (fracaso, caída, descenso)",
    "burbuja": "tres burbujas (agua, ideas flotando)",
    "teclado": "ráfaga de teclas (escritura, código)",
    "glitch": "fallo digital con ruido y cuantización",
    "latido": "latido grave de dos tiempos (suspenso, emoción)",
    "golpe_grave": "golpe sordo y profundo con cola (susto, revelación, portazo lejano)",
    "sub_caida": "subgrave que se hunde (el suelo se abre, caída de ánimo, final de un tramo)",
    "susurro": "ruido con formantes de vocal, sin palabras (algo murmura, presencia)",
    "respiracion": "inhalación y exhalación (alguien cerca, miedo, esconderse)",
    "viento": "ráfaga de viento con silbido tenue (exterior, noche, casa vieja)",
    "pasos": "tres pasos que se acercan (alguien se aproxima, pasillo)",
    "puerta": "chirrido de bisagra y cierre con pestillo (entrar o salir, encierro)",
    "chirrido": "arrastre metálico agudo (mueble, rasguño, algo que se mueve)",
    "estatica": "estática de radio o televisión con chasquidos (señal, interferencia)",
    "trueno": "trueno con crujido inicial y retumbo (tormenta, golpe de realidad)",
    "gota": "gota con eco (cueva, sótano, silencio tenso)",
    "campana_lejana": "campana grave lejana con reverberación (iglesia, presagio, cierre)",
    "cristal": "vidrio que se rompe con esquirlas (golpe, vaso, ventana)",
    "tension_cuerda": "crecida corta de cuerda frotada con semitono (justo antes de un susto)",
    "tictac": "cuatro tic-tac de reloj (espera, cuenta atrás, hora fatal)",
    "retumbo_cosmico": "golpe subgrave enorme con cola larga (revelación de algo gigantesco)",
    "barrido_profundo": "barrido de aire grave, ancho y lento (la cámara se aleja a gran escala)",
    "crecida_cosmica": "dron grave en quinta que crece y se corta (antes de una revelación de escala)",
    "resonancia_grave": "gong grave inarmónico con cola larga (una cifra enorme se asienta)",
    "pulso_estelar": "pulso grave suave con brillo de aire (aparece un rótulo o una estrella pequeña)",
    "brillo_estelar": "racimo de armónicos agudos lentos y difusos (luz, destello lejano, calma inmensa)",
}


def generar_efecto(nombre: str) -> np.ndarray:
    x = EFECTOS[nombre](generador(semilla_de("sfx:" + nombre)))
    tope = DURACION_MAX_AMBIENTAL if nombre in AMBIENTALES else DURACION_MAX_SFX
    assert len(x) <= tope * SR, f"{nombre} dura más de {tope} s"
    return x


def generar_set(destino: Path | str, solo: list[str] | None = None) -> list[dict]:
    """Escribe los efectos en `destino` y devuelve [{nombre, dur, pico_db, rms_db}]."""
    destino = Path(destino)
    filas = []
    for nombre in EFECTOS:
        if solo and nombre not in solo:
            continue
        x = generar_efecto(nombre)
        escribir_wav(destino / f"{nombre}.wav", x)
        filas.append({"nombre": nombre, "dur": len(x) / SR, "pico_db": lineal_a_db(np.max(np.abs(x))),
                      "rms_db": lineal_a_db(np.sqrt(np.mean(x ** 2)))})
    return filas
