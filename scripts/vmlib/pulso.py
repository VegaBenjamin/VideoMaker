"""Pulso de una pista de música: tempo y rejilla de pulsos, solo con numpy.

Mismo método que el seguidor de pulso clásico (Ellis 2007, el que usa librosa.beat.beat_track):
  1. envolvente de ataques = flujo espectral positivo en bandas logarítmicas;
  2. tempo = máximo de la autocorrelación de la envolvente, ponderada hacia 120 bpm;
  3. pulsos = programación dinámica que maximiza ataques con separación regular.

    from vmlib.pulso import analizar
    r = analizar(x, sr)   # x: mono o (n, canales) -> {"bpm", "pulsos": [s...], "confianza": 0–1, "fuerza": [...]}

`confianza` baja (< 0.25) = la pista no tiene un pulso claro (ambiente, drones): no conviene cortar a él.
"""
from __future__ import annotations

import numpy as np

SR_ANALISIS = 22050
SALTO = 256          # 11,6 ms por cuadro de análisis
VENTANA = 1024
BANDAS = 40


def _remuestrear(x: np.ndarray, sr: int) -> np.ndarray:
    if x.ndim > 1:
        x = x.mean(axis=1)
    if sr == SR_ANALISIS:
        return x.astype(np.float64)
    n = int(round(len(x) * SR_ANALISIS / sr))
    paso = max(int(sr // SR_ANALISIS), 1)
    if paso > 1:  # promedio móvil como antialias barato antes de interpolar
        x = np.convolve(x, np.ones(paso) / paso, mode="same")
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x)


def envolvente(x: np.ndarray, sr: int) -> tuple[np.ndarray, float]:
    """Envolvente de ataques (una muestra cada SALTO) y su frecuencia de muestreo."""
    y = _remuestrear(x, sr)
    if len(y) < VENTANA * 2:
        return np.zeros(1), SR_ANALISIS / SALTO
    n = 1 + (len(y) - VENTANA) // SALTO
    idx = np.arange(VENTANA)[None, :] + SALTO * np.arange(n)[:, None]
    mag = np.abs(np.fft.rfft(y[idx] * np.hanning(VENTANA), axis=1))
    frec = np.fft.rfftfreq(VENTANA, 1 / SR_ANALISIS)
    bordes = np.geomspace(40, SR_ANALISIS / 2, BANDAS + 1)
    bandas = np.stack([mag[:, (frec >= a) & (frec < b)].sum(axis=1) if ((frec >= a) & (frec < b)).any()
                       else np.zeros(n) for a, b in zip(bordes[:-1], bordes[1:])], axis=1)
    db = np.log1p(1000 * bandas / (bandas.max() + 1e-12))
    flujo = np.maximum(db[1:] - db[:-1], 0).mean(axis=1)
    flujo = np.concatenate([[0.0], flujo])
    # quita la tendencia lenta (≈ 0,5 s) y normaliza
    k = int(0.5 * SR_ANALISIS / SALTO) | 1
    flujo = flujo - np.convolve(np.pad(flujo, k // 2, mode="edge"), np.ones(k) / k, mode="valid")
    flujo = np.maximum(flujo, 0)
    return flujo / (flujo.std() + 1e-12), SR_ANALISIS / SALTO


def tempo(env: np.ndarray, fs: float, centro: float = 120.0, minimo: float = 55.0, maximo: float = 200.0
          ) -> tuple[float, float]:
    """(bpm, confianza). La confianza es la autocorrelación normalizada en el periodo elegido."""
    n = len(env)
    if n < int(fs * 4):
        return 0.0, 0.0
    e = env - env.mean()
    f = np.fft.rfft(e, 2 * n)
    ac = np.fft.irfft(f * np.conj(f))[:n]
    ac = ac / (ac[0] + 1e-12)
    retrasos = np.arange(n)
    bpm = np.zeros(n)
    bpm[1:] = 60.0 * fs / retrasos[1:]
    valido = (bpm >= minimo) & (bpm <= maximo)
    peso = np.exp(-0.5 * (np.log2(np.maximum(bpm, 1e-6) / centro) / 0.9) ** 2)
    # refuerza con el doble y el triple del periodo: un pulso real se repite
    punt = ac.copy()
    for m in (2, 3):
        ext = np.interp(retrasos * m, retrasos, ac, right=0.0)
        punt = punt + 0.5 * ext
    punt = np.where(valido, punt * peso, -np.inf)
    i = int(np.argmax(punt))
    if not np.isfinite(punt[i]):
        return 0.0, 0.0
    # interpolación parabólica del pico para afinar el periodo
    if 1 <= i < n - 1:
        a, b, c = ac[i - 1], ac[i], ac[i + 1]
        d = a - 2 * b + c
        i_f = i + (0.5 * (a - c) / d if abs(d) > 1e-12 else 0.0)
    else:
        i_f = float(i)
    return 60.0 * fs / i_f, float(max(ac[i], 0.0))


def seguir(env: np.ndarray, fs: float, bpm: float, rigidez: float = 100.0) -> np.ndarray:
    """Índices (en cuadros de análisis) de los pulsos, por programación dinámica."""
    periodo = 60.0 * fs / bpm
    n = len(env)
    # suaviza la envolvente con una ventana del orden de 1/32 del pulso
    s = max(periodo / 32.0, 1.0)
    k = np.arange(-int(3 * s), int(3 * s) + 1)
    g = np.exp(-0.5 * (k / s) ** 2)
    local = np.convolve(env, g / g.sum(), mode="same")
    atras = np.full(n, -1, dtype=np.int64)
    acum = local.copy()
    lo, hi = int(round(periodo / 2)), int(round(periodo * 2))
    desfases = np.arange(lo, hi + 1)
    castigo = -rigidez * np.log(desfases / periodo) ** 2
    for i in range(lo, n):
        ini = max(i - hi, 0)
        ventana = acum[ini:i - lo + 1]
        c = castigo[len(castigo) - len(ventana):][::-1] if len(ventana) < len(castigo) else castigo[::-1]
        cand = ventana + c
        j = int(np.argmax(cand))
        if cand[j] > 0:
            acum[i] = local[i] + cand[j]
            atras[i] = ini + j
    # último pulso: el mejor acumulado dentro del último periodo
    cola = max(n - int(round(periodo)), 0)
    i = cola + int(np.argmax(acum[cola:]))
    pulsos = [i]
    while atras[i] >= 0:
        i = int(atras[i])
        pulsos.append(i)
    return np.array(pulsos[::-1])


def analizar(x: np.ndarray, sr: int, bpm: float | None = None) -> dict:
    """Tempo y rejilla de pulsos de una pista. `bpm` fuerza el tempo (solo se busca la fase)."""
    env, fs = envolvente(x, sr)
    if bpm:
        conf = tempo(env, fs, centro=bpm, minimo=bpm * 0.94, maximo=bpm * 1.06)[1]
    else:
        bpm, conf = tempo(env, fs)
    if not bpm:
        return {"bpm": None, "pulsos": [], "fuerza": [], "confianza": 0.0}
    idx = seguir(env, fs, bpm)
    desfase = (VENTANA / 2) / SR_ANALISIS  # el centro de la ventana de análisis
    t = idx * (SALTO / SR_ANALISIS) + desfase
    if len(t) > 3:  # tempo afinado: pendiente de la recta pulso → tiempo; y la rejilla se extiende hasta el inicio
        paso = float(np.polyfit(np.arange(len(t)), t, 1)[0])
        bpm = 60.0 / paso
        antes = int((t[0] - 0.05) / paso)
        if antes > 0:
            t = np.concatenate([t[0] - paso * np.arange(antes, 0, -1), t])
            idx = np.concatenate([np.clip(np.round((t[:antes] - desfase) * SR_ANALISIS / SALTO).astype(int), 0,
                                          len(env) - 1), idx])
    tope = float(env[idx].max()) or 1.0
    return {"bpm": round(float(bpm), 2), "pulsos": [round(float(v), 3) for v in t],
            "fuerza": [round(float(env[i] / tope), 2) for i in idx], "confianza": round(conf, 3)}


def rejilla(bpm: float, duracion_s: float, inicio_s: float = 0.0) -> dict:
    """Rejilla exacta para música sintetizada con tempo conocido (cada pulso desde su índice)."""
    paso = 60.0 / bpm
    n = int((duracion_s - inicio_s) / paso) + 1
    return {"bpm": round(float(bpm), 2), "pulsos": [round(inicio_s + i * paso, 3) for i in range(n)],
            "fuerza": [1.0 if i % 4 == 0 else 0.6 for i in range(n)], "confianza": 1.0}
