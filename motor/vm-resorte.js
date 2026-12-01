/* Resortes con la misma física que spring() de Remotion (masa, amortiguación, rigidez; parte en reposo),
   convertidos en curvas de GSAP. Cada resorte trae su propia duración: la que tarda en asentarse.

   const r = resorte({ rigidez: 260, amortiguacion: 22 });       // masa 1 por defecto
   VM.tl.to(el, { x: 0, duration: r.duracion, ease: r.ease }, t);  // sobrepaso y asentamiento reales
   r.valor(s)  → posición (0 → 1, puede pasar de 1) a los s segundos de empezar

   tras(r, t) devuelve el instante en que el resorte ya se asentó (para encadenar).
*/
(function () {
  function resorte({ rigidez = 100, amortiguacion = 10, masa = 1, tolerancia = 0.002 } = {}) {
    const w0 = Math.sqrt(rigidez / masa);
    const z = amortiguacion / (2 * Math.sqrt(rigidez * masa));
    let valor, duracion;
    if (z < 1) {
      const wd = w0 * Math.sqrt(1 - z * z);
      const a = z * w0;
      valor = (s) => 1 - Math.exp(-a * s) * (Math.cos(wd * s) + (a / wd) * Math.sin(wd * s));
      const amp = Math.sqrt(1 + (a / wd) * (a / wd));
      duracion = Math.log(amp / tolerancia) / a;
    } else if (z === 1) {
      valor = (s) => 1 - Math.exp(-w0 * s) * (1 + w0 * s);
      duracion = 9.3 / w0;
    } else {
      const r1 = -w0 * (z - Math.sqrt(z * z - 1));
      const r2 = -w0 * (z + Math.sqrt(z * z - 1));
      const c2 = r1 / (r2 - r1), c1 = -1 - c2;
      valor = (s) => 1 + c1 * Math.exp(r1 * s) + c2 * Math.exp(r2 * s);
      duracion = Math.log(tolerancia) / r1;
    }
    duracion = Math.max(0.05, duracion);
    const ease = (p) => (p >= 1 ? 1 : valor(p * duracion));
    return { ease, duracion, valor, rigidez, amortiguacion, masa };
  }
  // Repertorio de resortes con nombre.
  const R = {
    titular: { rigidez: 260, amortiguacion: 22, masa: 0.9 },
    tarjeta: { rigidez: 220, amortiguacion: 19, masa: 0.85 },
    interruptor: { rigidez: 340, amortiguacion: 20, masa: 0.7 },
    latigazo: { rigidez: 310, amortiguacion: 26, masa: 0.85 },
    dolly: { rigidez: 180, amortiguacion: 24 },
    extrusion: { rigidez: 250, amortiguacion: 23 },
    rebote: { rigidez: 280, amortiguacion: 16 },
    caida: { rigidez: 260, amortiguacion: 14, masa: 0.9 },
    cinta: { rigidez: 260, amortiguacion: 24 },
    punto: { rigidez: 280, amortiguacion: 24 },
    rodillo: { rigidez: 280, amortiguacion: 24 },
    estallido: { rigidez: 220, amortiguacion: 18 },
    morfismo: { rigidez: 240, amortiguacion: 22 },
    cierre: { rigidez: 230, amortiguacion: 22 },
  };
  const cache = {};
  window.resorte = resorte;
  window.R = (nombre) => {
    if (!R[nombre]) console.warn("R(): resorte desconocido '" + nombre + "'. Válidos: " + Object.keys(R).join(", "));
    return cache[nombre] || (cache[nombre] = resorte(R[nombre]));
  };
  window.tras = (r, t) => t + r.duracion;
  // Curva cúbica de Bézier como ease de GSAP (sin CustomEase).
  function bezier(x1, y1, x2, y2) {
    const c = (a, b, t) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    return (x) => {
      let lo = 0, hi = 1, t = x;
      for (let i = 0; i < 30; i++) { t = (lo + hi) / 2; if (c(x1, x2, t) < x) lo = t; else hi = t; }
      return c(y1, y2, t);
    };
  }
  window.bezier = bezier;
  // «Zambullirse» en un objeto: acelera hasta cortar en el pico de velocidad (Easing.bezier(0.7, 0, 0.84, 0)).
  window.ZAMBULLIDA = bezier(0.7, 0, 0.84, 0);
})();
