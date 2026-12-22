/* VideoMaker: kit de motion graphics (window.VMMotion). Ensamblar, no inventar.
 *
 * Carga (después de gsap.min.js y vm-runtime.js; vm-mockup.js es opcional):
 *   <script src="../../../motor/vm-motion.js"></script>
 * Todo es función de t (contrato §5): un solo VM.onFrame interno evalúa cámara, fondo, pistas, textos y
 * piezas en cada cuadro; nada acumula estado entre cuadros (el render puede pedirlos en cualquier orden).
 * Curvas: nombres de GSAP («expo.out», «power4.in»…) o nombres del kit (entrada, salida, enfasis, camara,
 * latigo, llegada, partida, deriva). Tiempos en segundos de la escena; «cuadros» = 1/30 s.
 *
 *   const K = VMMotion.tokens({fondo, tinta, acento, acento2, fuente}).aplicar();   // sistema de diseño
 *   const F = VMMotion.fondo({tipo: "luz" | "formas" | "acanalado" | "campo", camara: E});
 *   const E = VMMotion.escenario();                     // mundo continuo + cámara virtual
 *   E.colocar(el, x, y);                                // centro del elemento en coordenadas del mundo
 *   E.camara([{en: 0, x: 540, y: 960, zoom: 1}, {en: 1.2, dur: .5, a: el, zoom: 3, curva: "camara"}]);
 *   E.entrada({tipo: "barrido", dir: "izquierda"}); E.salida({tipo: "zoom", hacia: el});   // costuras
 *   VMMotion.texto(el, {en: .2, por: "palabra"}).salida({en: 2.4});
 *   VMMotion.entrar(el, {en, desde: "derecha"}); VMMotion.salir(el, {en, hacia: "izquierda"});
 *   E.plano("picado", {en: 0, a: el}).plano("orbita", {en: 2, a: el, vuelve: 3.2});   // planos de cámara con nombre
 *   VMMotion.pista(el, [{t, x, y, z, s, r, rx, ry, o, blur, curva, salto}]);   // primitiva general
 *   VMMotion.contador(el, {a: 12480, en}); VMMotion.tambor(el, items, {en, paso});
 *   VMMotion.resaltar(span, {en}); VMMotion.ui.{tarjeta, interruptor, campo, grafico, onda, notificacion,
 *     cursor, captura}
 * Referencia completa: motor/API.md §VMMotion; uso: estilos/motion/SKILL.md.
 */
(function () {
  "use strict";
  const W = window;
  const VMr = W.VM || { fps: 30, duracion: 3, escena: { palabras: [] }, onFrame() {}, aleatorio: null, cue: () => 0 };
  const FPS = VMr.fps || 30, CUADRO = 1 / FPS, DUR = VMr.duracion || 3;
  const INICIO = (VMr.escena && +VMr.escena.inicio) || 0;     // segundo de la escena dentro del video
  const ANCHO = W.VM_LIENZO?.ancho || Number(document.documentElement.dataset.ancho) || 1080;
  const ALTO = W.VM_LIENZO?.alto || Number(document.documentElement.dataset.alto) || 1920;
  const CX = ANCHO / 2, CY = ALTO / 2;
  const NS = "http://www.w3.org/2000/svg";
  const lienzo = () => document.getElementById("lienzo") || document.body;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;

  // ------------------------------------------------------------------ curvas
  const NOMBRES = {
    entrada: "expo.out", texto: "power3.out", salida: "power4.in", enfasis: "back.out(1.5)",
    camara: "power3.inOut", latigo: "power4.inOut", llegada: "power4.out", partida: "power4.in",
    deriva: "sine.inOut", lineal: "none", movimiento: "power2.inOut",
  };
  const cacheCurva = {};
  function respaldo(c) {
    const m = /^(power(\d)|expo|sine|none|back)(?:\.(in|out|inOut))?/.exec(c) || [];
    if (m[1] === "none") return (p) => p;
    let base;
    if (m[1] === "expo") base = (p) => (p <= 0 ? 0 : Math.pow(2, 10 * (p - 1)));
    else if (m[1] === "sine") base = (p) => 1 - Math.cos((p * Math.PI) / 2);
    else if (m[1] === "back") base = (p) => p * p * (2.7 * p - 1.7);
    else { const n = (+m[2] || 2) + 1; base = (p) => Math.pow(p, n); }
    const tipo = m[3] || "out";
    if (tipo === "in") return base;
    if (tipo === "out") return (p) => 1 - base(1 - p);
    return (p) => (p < 0.5 ? base(2 * p) / 2 : 1 - base(2 * (1 - p)) / 2);
  }
  // Curvas del kit que GSAP no trae. colchon: parte de velocidad 0, recorre el 82 % en el primer 55 % del tiempo y
  // frena con cola larga (picados, inclinaciones). asentar: amortiguado crítico, sin rebasar. salidaSuave: salida que
  // acelera sin latigazo (texto y piezas pequeñas). cola(k): exponencial con cola; k 3,4 = aterrizaje suave, 6 = seco.
  const PROPIAS = {
    // Velocidad y aceleración nulas en ambos extremos. "impulso" alcanza el pico al primer tercio.
    suave: (p) => p ** 3 * (10 + p * (-15 + 6 * p)),
    impulso: (p) => p ** 3 * (35 + p * (-105 + p * (126 + p * (-70 + 15 * p)))),
    colchon: (p) => (1 - Math.exp(-6 * p * p)) / (1 - Math.exp(-6)),
    asentar: (p) => { const x = p * 7.6; return (1 - (1 + x) * Math.exp(-x)) / (1 - 8.6 * Math.exp(-7.6)); },
    salidaSuave: (p) => Math.pow(p, 2.6),
  };
  function curva(c) {
    if (typeof c === "function") return c;
    if (c && typeof c === "object" && c.ease) return c.ease;      // resorte de vm-resorte.js
    const n = NOMBRES[c] || c || "expo.out";
    if (cacheCurva[n]) return cacheCurva[n];
    if (PROPIAS[n]) return (cacheCurva[n] = PROPIAS[n]);
    const mc = /^cola\(([\d.]+)\)$/.exec(n);
    if (mc) { const k = +mc[1] || 6, d = 1 - Math.exp(-k); return (cacheCurva[n] = (p) => (1 - Math.exp(-k * p)) / d); }
    let f = null;
    try { if (W.gsap && gsap.parseEase) f = gsap.parseEase(n); } catch (e) { f = null; }
    return (cacheCurva[n] = f || respaldo(n));
  }
  const avance = (t, en, dur, c) => (t <= en ? 0 : t >= en + dur ? 1 : curva(c)((t - en) / dur));

  // ------------------------------------------------------------------ color
  function rgb(h) {
    if (Array.isArray(h)) return h;
    h = String(h).trim();
    let m = /^rgba?\(([^)]+)\)/.exec(h);
    if (m) return m[1].split(",").slice(0, 3).map((v) => parseFloat(v));
    h = h.replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const n = parseInt(h.slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const hex = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
  const mezclar = (a, b, k) => { const A = rgb(a), B = rgb(b); return hex([0, 1, 2].map((i) => lerp(A[i], B[i], k))); };
  const rgba = (c, a) => { const A = rgb(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; };
  const luminancia = (c) => { const [r, g, b] = rgb(c).map((v) => v / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  function girar(c, grados) {
    let [r, g, b] = rgb(c).map((v) => v / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    h = (h + grados + 360) % 360;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (tt) => { tt = (tt + 1) % 1; return tt < 1 / 6 ? p + (q - p) * 6 * tt : tt < 0.5 ? q : tt < 2 / 3 ? p + (q - p) * (2 / 3 - tt) * 6 : p; };
    return hex([f(h / 360 + 1 / 3), f(h / 360), f(h / 360 - 1 / 3)].map((v) => v * 255));
  }

  // ------------------------------------------------------------------ bucle único por cuadro
  const tareas = [];           // [orden, fn(t)]
  function cadaCuadro(fn, orden = 50) { tareas.push([orden, fn]); tareas.sort((a, b) => a[0] - b[0]); }
  VMr.onFrame((t) => { for (const [, fn] of tareas) fn(t); });

  // ------------------------------------------------------------------ desenfoque direccional (SVG, barato)
  let defs = null, nFiltro = 0;
  function filtroDireccional(el) {
    if (!defs) {
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("width", "0"); svg.setAttribute("height", "0"); svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("data-vm-overlay", "");
      svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
      defs = document.createElementNS(NS, "defs"); svg.appendChild(defs); document.body.appendChild(svg);
    }
    const id = "m-dir-" + ++nFiltro;
    const lista = typeof el === "function" ? el : () => [el];      // varios elementos pueden compartir un filtro
    const f = document.createElementNS(NS, "filter");
    f.setAttribute("id", id); f.setAttribute("x", "-80%"); f.setAttribute("y", "-80%");
    f.setAttribute("width", "260%"); f.setAttribute("height", "260%"); f.setAttribute("color-interpolation-filters", "sRGB");
    const g = document.createElementNS(NS, "feGaussianBlur"); g.setAttribute("stdDeviation", "0 0");
    f.appendChild(g); defs.appendChild(f);
    let previo = "";
    return {
      id,
      get activo() { return !!previo; },
      fijar(sx, sy) {   // desvío en px por eje; < 0,35 px = sin filtro
        sx = Math.min(sx, 80); sy = Math.min(sy, 80);
        if (sx < 0.35 && sy < 0.35) { if (previo) { for (const e of lista()) e.style.filter = ""; previo = ""; } return; }
        g.setAttribute("stdDeviation", sx.toFixed(2) + " " + sy.toFixed(2));
        if (!previo) { for (const e of lista()) e.style.filter = `url(#${id})`; previo = id; }
      },
    };
  }

  // ------------------------------------------------------------------ tokens: sistema de diseño
  function tokens(m = {}) {
    const fondo = m.fondo || "#F2F3EF", tinta = m.tinta || "#0E1116", acento = m.acento || "#3355FF";
    const oscuro = luminancia(fondo) < 0.35;
    const acento2 = m.acento2 || girar(acento, -62);
    const K = {
      oscuro,
      color: {
        fondo, tinta, acento, acento2, ok: m.ok || "#22C55E",
        superficie: m.superficie || (oscuro ? mezclar(fondo, "#FFFFFF", 0.07) : "#FFFFFF"),
        tenue: mezclar(tinta, fondo, 0.58),
        linea: oscuro ? rgba("#FFFFFF", 0.1) : rgba(tinta, 0.08),
        sobreAcento: luminancia(acento) > 0.62 ? tinta : "#FFFFFF",
      },
      tipo: {
        familia: m.fuente || "Inter", mono: m.mono || "Geist Mono",
        heroe: 190, titulo: 132, apoyo: 54, micro: 30,                 // 190 : 54 ≈ 3,5 : 1
        peso: { heroe: 800, titulo: 760, apoyo: 600, micro: 400 },
        tracking: { heroe: "-0.05em", titulo: "-0.04em", apoyo: "-0.02em", micro: "0.02em" },
        interlineado: { heroe: 0.9, apoyo: 1.12 },
      },
      reticula: ANCHO > ALTO ? {
        centro: CX, x0: 160, x1: ANCHO - 160, ancho: ANCHO - 320, y0: 90, y1: ALTO - 90, medio: CY,
        margen: 160, filas: [220, 440, 660, 880], heroeMax: ANCHO - 320, protagonista: [1060, 1540],
      } : {
        centro: 540, x0: 190, x1: 890, ancho: 700, y0: 290, y1: 1440, medio: 865,
        margen: 110, filas: [430, 700, 960, 1220],                      // líneas base útiles para texto
        heroeMax: 700,                                                   // ancho máximo de texto héroe
        protagonista: [600, 860],                                        // ancho de la pieza héroe (55–80 %)
      },
      radio: { tarjeta: 44, panel: 60, chip: 22, pildora: 999 },
      sombra: {
        suave: `0 46px 100px ${rgba(oscuro ? "#000" : tinta, oscuro ? 0.45 : 0.12)}, 0 10px 28px ${rgba(oscuro ? "#000" : tinta, oscuro ? 0.3 : 0.06)}`,
        alta: `0 80px 160px ${rgba(oscuro ? "#000" : tinta, oscuro ? 0.5 : 0.16)}, 0 18px 40px ${rgba(oscuro ? "#000" : tinta, 0.08)}`,
        contacto: `0 2px 6px ${rgba(oscuro ? "#000" : tinta, 0.1)}`,
        // Sombra por altura (1–8): cinco capas que doblan desplazamiento y difusión, del tono del fondo oscurecido
        // (no gris), más una de contacto. Sube de nivel al levantar una pieza: la sombra se alarga y se aclara.
        nivel(n = 3) {
          const c = oscuro ? "#000000" : mezclar(fondo, "#000000", 0.78), a = (oscuro ? 0.2 : 0.085) * (1 - 0.035 * (n - 1));
          const capas = [0, 1, 2, 3, 4].map((i) => `0 ${(n * 0.6 * 2 ** i).toFixed(1)}px ${(n * 1.2 * 2 ** i).toFixed(1)}px ${rgba(c, a)}`);
          return capas.concat(`0 1px 3px ${rgba(c, oscuro ? 0.3 : 0.12)}`).join(", ");
        },
      },
      borde: oscuro ? `1px solid ${rgba("#FFFFFF", 0.12)}` : `1px solid ${rgba("#FFFFFF", 0.95)}`,
      dur: { cuadro: CUADRO, micro: 0.16, entrada: 0.42, salida: 0.24, enfasis: 0.3, latigo: 0.34, camara: 0.7,
             zambullida: 0.5, escalonado: 3 * CUADRO, pausa: 0.45, cierre: 2.8 },
      curva: { entrada: "expo.out", texto: "power3.out", salida: "power4.in", enfasis: "back.out(1.5)",
               camara: "power3.inOut", latigo: "power4.inOut", llegada: "power4.out", partida: "power4.in", deriva: "sine.inOut" },
    };
    K.aplicar = function () {
      const r = document.documentElement.style, c = K.color, ti = K.tipo;
      for (const k of Object.keys(c)) r.setProperty("--m-" + k, c[k]);
      r.setProperty("--m-familia", `"${ti.familia}", sans-serif`); r.setProperty("--m-mono", `"${ti.mono}", monospace`);
      for (const k of ["heroe", "titulo", "apoyo", "micro"]) r.setProperty("--m-" + k, ti[k] + "px");
      r.setProperty("--m-radio", K.radio.tarjeta + "px"); r.setProperty("--m-sombra", K.sombra.suave);
      r.setProperty("--m-sombra-alta", K.sombra.alta); r.setProperty("--m-borde", K.borde);
      estilosBase();
      return K;
    };
    VMMotion.K = K;
    return K;
  }
  let hayEstilos = false;
  function estilosBase() {
    if (hayEstilos) return; hayEstilos = true;
    const st = document.createElement("style");
    st.textContent = `
      #lienzo{background:var(--m-fondo,#F2F3EF);font-family:var(--m-familia,"Inter",sans-serif);color:var(--m-tinta,#0E1116)}
      .m-heroe{font:800 var(--m-heroe)/0.9 var(--m-familia);letter-spacing:-0.05em;color:var(--m-tinta);margin:0}
      .m-titulo{font:760 var(--m-titulo)/0.94 var(--m-familia);letter-spacing:-0.04em;color:var(--m-tinta);margin:0}
      .m-apoyo{font:600 var(--m-apoyo)/1.12 var(--m-familia);letter-spacing:-0.02em;color:var(--m-tinta);margin:0}
      .m-micro{font:400 var(--m-micro)/1.2 var(--m-mono);letter-spacing:0.02em;color:var(--m-tenue);margin:0}
      .m-tenue{color:var(--m-tenue)} .m-clave,#lienzo em{font-style:normal;color:var(--m-acento)}
      .m-texto{position:absolute;left:${CX - 320}px;width:640px;text-align:center}
      .m-centro{position:absolute;transform-origin:0 0;transform:translate(-50%,-50%)}
      .m-tarjeta{background:var(--m-superficie);border-radius:var(--m-radio);box-shadow:var(--m-sombra);border:var(--m-borde);overflow:hidden}
      .m-pildora{border-radius:999px;background:var(--m-superficie);box-shadow:var(--m-sombra);border:var(--m-borde)}
      .m-u{display:inline-block;overflow:hidden;vertical-align:top;padding:0.12em 0.03em 0.16em;margin:-0.12em -0.03em -0.16em}
      .m-u.m-linea{display:block}
      .m-i{display:inline-block;white-space:pre}
      .m-mundo{position:absolute;left:0;top:0;width:0;height:0;transform-origin:0 0}
      .m-camara{position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;z-index:2}
      .m-fondo{position:absolute;left:0;top:0;width:100%;height:100%;z-index:0;overflow:hidden}
      .m-capa{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
    `;
    document.head.appendChild(st);
  }

  // ------------------------------------------------------------------ pistas: la primitiva general
  // Hermite cúbico por canal. Dos tramos consecutivos comparten la velocidad (unidades/s)
  // de la clave intermedia. La media armónica evita rebasar un extremo o cruzar una pausa.
  function enlazar(tramos) {
    function pendiente(a, b, q) {
      if (!a || !b || a.parar || Math.abs(a.fin - b.inicio) > 1e-7) return 0;
      const va = (a.b[q] - a.a[q]) / a.d, vb = (b.b[q] - b.a[q]) / b.d;
      if (va * vb <= 0) return 0;
      const w1 = a.d + 2 * b.d, w2 = 2 * a.d + b.d;
      return (w1 + w2) / (w1 / va + w2 / vb);
    }
    for (const [i, tramo] of tramos.entries()) {
      if (!tramo) continue;
      const { a, b, d, clave } = tramo;
      const canales = Object.keys(a).map(q => {
        const m = d * pendiente(tramos[i - 1], tramo, q);
        const n = d * pendiente(tramo, tramos[i + 1], q);
        const delta = b[q] - a[q];
        return [q, a[q], m, 3 * delta - 2 * m - n, m + n - 2 * delta];
      });
      clave.evaluar = u => {
        const estado = {};
        for (const [q, v, m, c, k] of canales) {
          const valor = v + u * (m + u * (c + u * k));
          estado[q] = q === "zoom" ? Math.exp(valor) : valor;
        }
        return estado;
      };
    }
  }

  function tramoContinuo(clave, inicio, fin, a, b) {
    if (fin <= inicio || clave.salto || clave.curva || clave.costura) return null;
    return { clave, inicio, fin, d: fin - inicio, a, b, parar: clave.parar };
  }

  const BASE = { x: 0, y: 0, z: 0, s: 1, sx: 1, sy: 1, r: 0, rx: 0, ry: 0, o: 1, blur: 0 };
  const pistas = [];
  function pista(el, claves, op = {}) {
    el = typeof el === "string" ? document.querySelector(el) : el;
    let p = el.__mP;
    if (!p) {
      p = el.__mP = { el, claves: [], estados: null, desenfoque: op.desenfoque ?? 1, filtro: null };
      pistas.push(p);
    }
    if (op.desenfoque != null) p.desenfoque = op.desenfoque;
    if (op.continua != null) p.continua = op.continua;
    p.usaO = null;
    for (const c of claves) p.claves.push(Object.assign({}, c));
    // z (altura sobre el plano del mundo, px): solo se nota con la cámara inclinada; el mundo pasa a 3D real
    if (claves.some((c) => c.z) && el.parentNode && el.parentNode.classList.contains("m-mundo")) el.parentNode.style.transformStyle = "preserve-3d";
    p.claves.sort((a, b) => a.t - b.t);
    p.estados = null;
    return el;
  }
  function prepararPista(p) {
    let s = Object.assign({}, BASE);
    p.estados = p.claves.map((c) => {
      delete c.evaluar;
      s = Object.assign({}, s);
      for (const k in BASE) if (c[k] != null) s[k] = c[k];
      return s;
    });
    if (p.continua) enlazar(p.claves.map((c, i) => i === 0 ? null :
      tramoContinuo(c, p.claves[i - 1].t, c.t, p.estados[i - 1], p.estados[i])));
  }
  function estadoPista(p, t) {
    if (!p.estados) prepararPista(p);
    const C = p.claves, S = p.estados;
    if (!C.length || t <= C[0].t) return S[0] || BASE;
    for (let i = 1; i < C.length; i++) {
      if (t < C[i].t) {
        if (C[i].salto) return S[i - 1];
        const u = (t - C[i - 1].t) / (C[i].t - C[i - 1].t);
        if (C[i].evaluar) return C[i].evaluar(u);
        const k = curva(C[i].curva || "expo.out")(u);
        const a = S[i - 1], b = S[i], o = {};
        for (const q in BASE) o[q] = lerp(a[q], b[q], k);
        return o;
      }
    }
    return S[S.length - 1];
  }
  function transformar(el, s, extra) {
    const p3 = s.rx || s.ry ? `perspective(1800px) rotateX(${s.rx}deg) rotateY(${s.ry}deg) ` : "";
    el.style.transform = `translate3d(${s.x.toFixed(2)}px,${s.y.toFixed(2)}px,${(s.z || 0).toFixed(2)}px) ${p3}rotate(${s.r.toFixed(3)}deg) ` +
      `scale(${(s.s * s.sx).toFixed(4)},${(s.s * s.sy).toFixed(4)})` + (el.classList.contains("m-centro") ? " translate(-50%,-50%)" : "") + (extra || "");
  }
  cadaCuadro((t) => {
    for (const p of pistas) {
      const s = estadoPista(p, t), a = estadoPista(p, t - CUADRO);
      transformar(p.el, s);
      if (p.usaO ?? (p.usaO = p.claves.some((c) => c.o != null))) p.el.style.opacity = s.o >= 0.999 ? "1" : clamp(s.o).toFixed(3);
      let vx = Math.abs(s.x - a.x) * p.desenfoque * 0.42, vy = Math.abs(s.y - a.y) * p.desenfoque * 0.42;
      if (vx > 210 || vy > 210) vx = vy = 0;                           // salto: sin estela
      if (!p.filtro && (vx > 0.35 || vy > 0.35 || s.blur > 0.35)) p.filtro = filtroDireccional(p.el);
      if (p.filtro) p.filtro.fijar(vx + s.blur, vy + s.blur);
    }
  }, 30);

  const DESDE = {
    abajo: (d) => ({ y: d ?? 260 }), arriba: (d) => ({ y: -(d ?? 260) }),
    derecha: (d) => ({ x: d ?? 1000 }), izquierda: (d) => ({ x: -(d ?? 1000) }),
    lejos: (d) => ({ s: d ?? 0.5, blur: 16 }), cerca: (d) => ({ s: d ?? 1.7, blur: 16 }),
  };
  function entrar(el, op = {}) {
    const en = op.en ?? 0, dur = op.dur ?? 0.42, desde = op.desde || "abajo";
    const off = (DESDE[desde] || DESDE.abajo)(op.dist);
    const fundido = op.fundido ?? (desde === "lejos" || desde === "cerca" || Math.abs(op.dist ?? (off.x || off.y || 0)) < 500);
    return pista(el, [
      Object.assign({ t: en, salto: true, x: 0, y: 0, s: 1, r: op.r ?? 0, o: fundido ? 0 : 1 }, off),
      { t: en + dur, x: 0, y: 0, s: 1, r: 0, blur: 0, o: 1, curva: op.curva || "expo.out" },
    ], op);
  }
  function salir(el, op = {}) {
    const en = op.en ?? DUR - (op.dur ?? 0.24), dur = op.dur ?? 0.24, hacia = op.hacia || "izquierda";
    const off = (DESDE[hacia] || DESDE.izquierda)(op.dist);
    if (hacia === "lejos") off.s = op.dist ?? 0.6; if (hacia === "cerca") off.s = op.dist ?? 2.2;
    const fundido = op.fundido ?? (hacia === "lejos" || hacia === "cerca");
    return pista(el, [{ t: en }, Object.assign({ t: en + dur, o: fundido ? 0 : 1, curva: op.curva || "power4.in" }, off)], op);
  }

  // ------------------------------------------------------------------ escenario continuo y cámara virtual
  function escenario(op = {}) {
    estilosBase();
    const raiz = op.padre || lienzo();
    const camara = document.createElement("div"); camara.className = "m-camara";
    const mundo = document.createElement("div"); mundo.className = "m-mundo";
    camara.appendChild(mundo); raiz.appendChild(camara);
    const deriva = op.deriva === false ? null : Object.assign({ zoom: 0.035, x: 4, y: -10 }, op.deriva || {});
    const REPOSO = { x: CX, y: CY, zoom: 1, r: 0, rx: 0, ry: 0, persp: 2200 };
    const foco = Object.assign({ apertura: 1.4, tope: 14, margen: 110 }, op.foco === false ? { apertura: 0 } : op.foco || {});
    let claves = [Object.assign({ en: 0, dur: 0 }, REPOSO)];
    let entrada = null, salida = null, prep = null, prepSin = null, continua = false;
    // El desenfoque de cámara se aplica a cada pieza del mundo salvo las marcadas .m-portador (cruzan el corte nítidas).
    const filtro = op.desenfoque === 0 ? null : filtroDireccional(() => [...mundo.children].filter((c) => !c.classList.contains("m-portador")));
    const fuerza = op.desenfoque ?? 1;
    const capas = [];

    const E = { el: camara, mundo, capas };
    E.colocar = function (el, x, y) {
      el = typeof el === "string" ? document.querySelector(el) : el;
      if (el.parentNode !== mundo) mundo.appendChild(el);
      el.classList.add("m-centro"); el.style.left = x + "px"; el.style.top = y + "px";
      if (!el.__mP) el.style.transform = "translate(-50%,-50%)";
      return el;
    };
    // Punto de un elemento del mundo (fx, fy = fracciones de su caja), en coordenadas del mundo (sin transformaciones).
    E.punto = function (el, fx = 0.5, fy = 0.5) {
      el = typeof el === "string" ? document.querySelector(el) : el;
      let x = 0, y = 0, n = el;
      const w = el.offsetWidth, h = el.offsetHeight;
      while (n && n !== mundo) {
        x += n.offsetLeft; y += n.offsetTop;
        if (n.classList && n.classList.contains("m-centro")) { x -= n.offsetWidth / 2; y -= n.offsetHeight / 2; }
        n = n.offsetParent;
      }
      return { x: x + w * fx, y: y + h * fy };
    };
    E.camara = function (lista, o = {}) {
      continua = !!o.continua;
      claves = lista.map((c) => Object.assign({}, c));
      if (claves[0].en == null) claves[0].en = 0;
      claves[0] = Object.assign({}, REPOSO, claves[0]);
      prep = prepSin = null;
      return E;
    };
    E.entrada = function (o = {}) { entrada = Object.assign({ tipo: "barrido", dir: "izquierda", dur: 0.34, dist: 1.25 }, o); prep = null; return E; };
    E.salida = function (o = {}) { salida = Object.assign({ tipo: "barrido", dir: "izquierda", dur: 0.3, dist: 1.25 }, o); prep = null; return E; };

    // Planos con nombre: movimientos de cámara ya afinados (curva, duración, perspectiva) que se suman a las claves.
    // `a` = elemento o {x, y} que se mira; `en` = segundo en que empieza. Devuelven E (encadenables).
    const PLANOS = {
      // empuje seco al detalle con asentamiento corto (el golpe de énfasis del video: una o dos veces)
      empuje: (o) => [{ en: o.en, dur: o.dur ?? 0.2, a: o.a, zmul: (o.factor ?? 2.4) * 1.035, curva: "power4.in" },
                      { en: o.en + (o.dur ?? 0.2), dur: 0.32, zmul: 1 / 1.035, curva: "expo.out" }],
      // corte seco de escala sobre el pulso (no es un zoom animado): salta y se asienta en 4 cuadros
      punetazo: (o) => [{ en: o.en, dur: 0, a: o.a, zmul: (o.factor ?? 1.32) * 0.975 }, { en: o.en, dur: 0.14, zmul: 1 / 0.975, curva: "expo.out" }],
      // retroceso que deja ver el conjunto y devuelve la cámara a su horizonte
      retroceso: (o) => [Object.assign({ en: o.en, dur: o.dur ?? 0.75, zoom: o.zoom ?? 1, rx: 0, ry: 0, r: 0, persp: 2200, curva: "expo.inOut" },
                                       o.a ? { a: o.a } : { x: o.x ?? CX, y: o.y ?? CY })],
      // picado: llega desde una vista alta y lejana, cae rápido y frena en colchón sobre lo que importa
      picado: (o) => [{ en: o.en, dur: 0, a: o.a, rx: o.angulo ?? 62, zoom: (o.zoom ?? 1.3) * (o.lejos ?? 0.36), persp: 1400 },
                      { en: o.en, dur: o.dur ?? 1.1, rx: 0, zoom: o.zoom ?? 1.3, persp: 2200, curva: "colchon" }],
      // inclinación: el plano nace acostado (casi de canto) y se endereza hasta quedar de frente
      inclinacion: (o) => [{ en: o.en, dur: 0, a: o.a, rx: o.angulo ?? 58, zoom: (o.zoom ?? 1) * 1.22, persp: 1100 },
                           { en: o.en, dur: o.dur ?? 0.95, rx: 0, zoom: o.zoom ?? 1, persp: 2200, curva: "colchon" }],
      // órbita: la cámara rodea el objeto mientras el contenido queda en pausa; `vuelve` = segundo en que regresa
      orbita: (o) => [{ en: o.en, dur: o.dur ?? 0.9, a: o.a, ry: o.angulo ?? -30, rx: o.rx ?? 5, zmul: o.factor ?? 1.12, persp: 1700, curva: "power3.inOut" }]
        .concat(o.vuelve == null ? [] : [{ en: o.vuelve, dur: 0.7, ry: 0, rx: 0, zmul: 1 / (o.factor ?? 1.12), persp: 2200, curva: "expo.inOut" }]),
      // rasante: vuelo bajo y pegado a la superficie, de `desde` hasta `hasta`
      rasante: (o) => [{ en: o.en, dur: 0, a: o.desde, rx: o.angulo ?? 54, r: o.r ?? 0, zoom: o.zoom ?? 1.7, persp: 1300 },
                       { en: o.en, dur: o.dur ?? 1.6, a: o.hasta, curva: o.curva || "power2.inOut" }],
      // holandés: horizonte ladeado con un empuje corto (tensión, algo no cuadra)
      holandes: (o) => [{ en: o.en, dur: o.dur ?? 0.6, a: o.a, r: o.angulo ?? -7, zmul: o.factor ?? 1.15, curva: "camara" }],
      // despiece: vista isométrica para separar capas en altura (las piezas suben con la clave z de su pista)
      despiece: (o) => [{ en: o.en, dur: o.dur ?? 0.8, a: o.a, rx: o.rx ?? 52, r: o.r ?? -28, zmul: o.factor ?? 0.8, persp: 2400, curva: "expo.inOut" }],
      // latigazo dentro del plano hacia otra región del mundo
      latigo: (o) => [Object.assign({ en: o.en, dur: o.dur ?? 0.38, a: o.a, curva: "latigo" }, o.zoom ? { zoom: o.zoom } : {})],
      // nivelar: vuelve al horizonte sin cambiar lo que se mira
      nivelar: (o) => [{ en: o.en, dur: o.dur ?? 0.7, rx: 0, ry: 0, r: 0, persp: 2200, curva: "expo.inOut" }],
    };
    E.plano = function (nombre, o = {}) {
      const f = PLANOS[nombre];
      if (!f) throw new Error(`[VMMotion] plano desconocido: ${nombre} (${Object.keys(PLANOS).join(", ")})`);
      claves = claves.concat(f(Object.assign({ en: 0 }, o)));
      prep = prepSin = null;
      return E;
    };
    E.planos = Object.keys(PLANOS);

    function resolver(c, s0) {
      const r = Object.assign({}, s0);
      if (c.a) {
        const q = c.__q || (c.__q = typeof c.a === "object" && "x" in c.a && !(c.a instanceof Element) ? c.a : E.punto(c.a, c.fx ?? 0.5, c.fy ?? 0.5));
        r.x = q.x + (c.ox || 0); r.y = q.y + (c.oy || 0);
      }
      for (const k of c.a ? ["zoom", "r", "rx", "ry", "persp"] : ["x", "y", "zoom", "r", "rx", "ry", "persp"]) if (c[k] != null) r[k] = c[k];
      if (c.zmul) r.zoom = s0.zoom * c.zmul;
      if (c.dxp) r.x = s0.x + c.dxp / r.zoom;
      if (c.dyp) r.y = s0.y + c.dyp / r.zoom;
      return r;
    }
    const VECTOR = { izquierda: [-1, 0], derecha: [1, 0], arriba: [0, -1], abajo: [0, 1] };
    function preparar(conCosturas) {
      const L = claves.map((c) => Object.assign({ dur: c === claves[0] ? 0 : 0.6 }, c));
      if (conCosturas && entrada && entrada.tipo !== "corte") {
        // Un destino "a" se resuelve antes del desplazamiento, o pisa x/y al evaluar la entrada.
        const d = entrada.dur, k0 = resolver(L[0], REPOSO);
        const ini = Object.assign({}, k0, { en: 0, dur: 0, costura: true });
        const fin = Object.assign({}, k0, { en: 0, dur: d, curva: entrada.curva || "power4.out", costura: true });
        if (entrada.tipo === "barrido") {
          const v = VECTOR[entrada.dir] || VECTOR.izquierda;   // dir = hacia dónde viaja el contenido
          ini.x = k0.x + (v[0] * entrada.dist * ANCHO) / k0.zoom; ini.y = k0.y + (v[1] * entrada.dist * ALTO * 0.6) / k0.zoom;
        } else if (entrada.tipo === "zoom" || entrada.tipo === "color") {
          ini.zoom = k0.zoom / (entrada.factor || (entrada.tipo === "color" ? 1.1 : 3));
        }
        L.splice(0, 1, ini, fin);
      }
      if (conCosturas && salida && salida.tipo !== "corte" && salida.tipo !== "portador") {
        const d = salida.dur, c = { en: DUR - d, dur: d, curva: salida.curva || "power4.in", costura: true };
        if (salida.tipo === "barrido") {
          const v = VECTOR[salida.dir] || VECTOR.izquierda;
          c.dxp = -v[0] * salida.dist * ANCHO; c.dyp = -v[1] * salida.dist * ALTO * 0.6;
        } else {
          c.zmul = salida.factor || (salida.tipo === "color" ? 1.1 : 3.2);
          if (salida.hacia) c.a = salida.hacia;
        }
        L.push(c);
      }
      L.sort((a, b) => a.en - b.en);
      if (continua) {
        let estado = resolver(L[0], REPOSO);
        const logZoom = s => ({ ...s, zoom: Math.log(s.zoom) });
        enlazar(L.map((c, i) => {
          if (!i) return null;
          const anterior = L[i - 1];
          const inicio = conDeriva(estado, c.en - anterior.en - anterior.dur);
          estado = resolver(c, inicio);
          return tramoContinuo(c, c.en, c.en + c.dur, logZoom(inicio), logZoom(estado));
        }));
      }
      return L;
    }
    function conDeriva(s, dt) {
      if (!deriva || dt <= 0) return s;
      const e = dt < 0.4 ? (dt * dt) / 0.8 : dt - 0.2;       // arranque suave (C1)
      return Object.assign({}, s, { zoom: s.zoom * (1 + deriva.zoom * e), x: s.x + (deriva.x * e) / s.zoom, y: s.y + (deriva.y * e) / s.zoom });
    }
    function estadoCon(L, t) {
      let s = resolver(L[0], REPOSO);
      let fin = L[0].en + (L[0].dur || 0);
      for (let i = 1; i < L.length; i++) {
        const c = L[i];
        if (t < c.en) return conDeriva(s, t - fin);
        const s0 = conDeriva(s, c.en - fin), s1 = resolver(c, s0);
        if (t < c.en + c.dur) {
          const u = (t - c.en) / c.dur;
          if (c.evaluar) return c.evaluar(u);
          const k = curva(c.curva || "camara")(u), o = {};
          for (const q of ["x", "y", "r", "rx", "ry", "persp"]) o[q] = lerp(s0[q], s1[q], k);
          o.zoom = s0.zoom * Math.pow(s1.zoom / s0.zoom, k);
          return o;
        }
        s = s1; fin = c.en + c.dur;
      }
      return conDeriva(s, t - fin);
    }
    // Primer plano con profundidad: pieza desenfocada que se mueve más rápido que el mundo (prof > 1) al pasar la
    // cámara. (x, y) en coordenadas del mundo; vive en una capa sobre la cámara.
    E.primerPlano = function (el, o = {}) {
      el = typeof el === "string" ? document.querySelector(el) : el;
      const prof = o.prof ?? 1.7, x = o.x ?? CX, y = o.y ?? CY;
      el.style.position = "absolute"; el.style.left = "0"; el.style.top = "0"; el.style.zIndex = o.z ?? 4;
      el.style.pointerEvents = "none"; el.style.filter = `blur(${o.desenfoque ?? 22}px)`;
      raiz.appendChild(el);
      capas.push((t, s) => {
        const k = s.zoom * prof, sx = CX + (x - s.x) * k, sy = CY + (y - s.y) * k;
        el.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%) scale(${Math.pow(s.zoom, prof).toFixed(4)})`;
      });
      return el;
    };
    E.estado = (t) => estadoCon(prep || (prep = preparar(true)), t);
    E.estadoBase = (t) => estadoCon(prepSin || (prepSin = preparar(false)), t);   // sin costuras (paralaje del fondo)
    // Mundo → pantalla en el instante t.
    E.aPantalla = function (p, t) {
      const s = E.estado(t), a = (s.r * Math.PI) / 180;
      const dx = (p.x - s.x) * s.zoom, dy = (p.y - s.y) * s.zoom;
      return { x: CX + dx * Math.cos(a) - dy * Math.sin(a), y: CY + dx * Math.sin(a) + dy * Math.cos(a) };
    };
    cadaCuadro((t) => {
      const s = E.estado(t), a = E.estado(t - CUADRO);
      const p3 = s.rx || s.ry ? `perspective(${(s.persp || 2200).toFixed(0)}px) rotateX(${s.rx.toFixed(3)}deg) rotateY(${s.ry.toFixed(3)}deg) ` : "";
      mundo.style.transform = `translate(${CX}px,${CY}px) ${p3}rotate(${s.r}deg) scale(${s.zoom.toFixed(5)}) translate(${(-s.x).toFixed(2)}px,${(-s.y).toFixed(2)}px)`;
      if (filtro) {
        let dx = Math.abs(a.x - s.x) * a.zoom, dy = Math.abs(a.y - s.y) * a.zoom;
        let iso = Math.abs(Math.log(s.zoom / a.zoom)) * 45;
        const L = prep || [];
        const corte = L.some((c) => c.dur === 0 && c.en > 1e-6 && c.en > t - CUADRO - 1e-6 && c.en <= t + 1e-6);
        if (dx > 520 || dy > 520 || iso > 60 || corte) dx = dy = iso = 0;      // salto (corte dentro del plano): sin estela
        filtro.fijar((dx * 0.4 + iso) * fuerza, (dy * 0.4 + iso) * fuerza);
      }
      // Profundidad de campo: con la cámara inclinada, lo que queda lejos del punto que se mira se desenfoca según su
      // distancia en profundidad (sin esto, un plano inclinado se lee como una imagen torcida).
      const inclinada = foco.apertura > 0 && (Math.abs(s.rx) > 1 || Math.abs(s.ry) > 1);
      if (inclinada || E.__dof) {
        const sx = Math.sin((s.rx * Math.PI) / 180), sy = Math.sin((s.ry * Math.PI) / 180);
        const base = filtro && filtro.activo ? `url(#${filtro.id}) ` : "";
        for (const el of mundo.children) {
          if (el.classList.contains("m-portador") || el.hasAttribute("data-sin-foco") || (el.__mP && el.__mP.filtro)) continue;
          const q = el.__mC || (el.__mC = el.classList.contains("m-centro") ? { x: parseFloat(el.style.left) || 0, y: parseFloat(el.style.top) || 0 } : E.punto(el));
          const prof = Math.abs((q.y - s.y) * sx - (q.x - s.x) * sy) * s.zoom;
          const b = inclinada ? Math.min(foco.tope, (Math.max(0, prof - foco.margen) / 100) * foco.apertura) : 0;
          el.style.filter = base + (b > 0.4 ? `blur(${b.toFixed(1)}px)` : "");
        }
        E.__dof = inclinada;
      }
      for (const c of capas) c(t, s);
      // piezas fijas del mundo que quedan fuera del cuadro: ocultas (render más barato; el chequeo de zonas no las mide)
      for (const el of mundo.children) {
        if (!el.classList.contains("m-centro") || el.__mP || el.classList.contains("m-portador")) continue;   // solo lo puesto con E.colocar y sin pista
        if (!el.__mCaja) {
          const p0 = E.punto(el, 0, 0), w = el.offsetWidth, h = el.offsetHeight, m = 160 + 0.3 * Math.max(w, h);
          el.__mCaja = [p0.x - m, p0.y - m, p0.x + w + m, p0.y + h + m];
        }
        const [x0, y0, x1, y1] = el.__mCaja, z = s.zoom;
        const fuera = CX + (x1 - s.x) * z < 0 || CX + (x0 - s.x) * z > ANCHO || CY + (y1 - s.y) * z < 0 || CY + (y0 - s.y) * z > ALTO;
        el.style.visibility = fuera && !s.r && !s.rx && !s.ry ? "hidden" : "";
      }
    }, 10);

    // Portador (costura de color): disco que crece hasta cubrir el cuadro al salir / agujero que se abre al entrar.
    cadaCuadro((t) => {
      if (salida && salida.tipo === "portador") {
        const ov = salida.__el || (salida.__el = capaColor(salida.color || (VMMotion.K && VMMotion.K.color.acento) || "#3355FF", 40));
        const d = salida.dur ?? 0.36, en = DUR - d, c = salida.desde || [CX, CY];
        const q = Array.isArray(c) ? { x: c[0], y: c[1] } : E.aPantalla(E.punto(c), Math.max(en, 0));
        const r0 = salida.radio0 ?? 0, k = avance(t, en, d, "power4.in");
        ov.style.display = t < en ? "none" : "";
        ov.style.clipPath = `circle(${lerp(r0, 2300, k).toFixed(1)}px at ${q.x}px ${q.y}px)`;
      }
      if (entrada && entrada.tipo === "portador") {
        const ov = entrada.__el || (entrada.__el = capaColor(entrada.color || (VMMotion.K && VMMotion.K.color.acento) || "#3355FF", 40));
        const d = entrada.dur ?? 0.42, c = entrada.hacia || [CX, CY];
        const r = lerp(0, 2300, avance(t, 0, d, "power4.out"));
        ov.style.display = t >= d ? "none" : "";
        const m = `radial-gradient(circle at ${c[0]}px ${c[1]}px, transparent ${r.toFixed(1)}px, #000 ${(r + 1.5).toFixed(1)}px)`;
        ov.style.webkitMaskImage = m; ov.style.maskImage = m;
      }
    }, 12);
    return E;
  }
  function capaColor(color, z) {
    const d = document.createElement("div"); d.className = "m-capa"; d.style.background = color; d.style.zIndex = z;
    lienzo().appendChild(d); return d;
  }

  // ------------------------------------------------------------------ fondos vivos
  function fondo(op = {}) {
    estilosBase();
    const K = VMMotion.K;
    const base0 = op.base || (K ? K.color.fondo : "#F2F3EF");
    const cols0 = op.colores || (K ? [K.color.acento, K.color.acento2] : ["#3355FF", "#19C7A0"]);
    const tipo = op.tipo || "luz";
    const cont = document.createElement("div"); cont.className = "m-fondo";
    const raiz = op.padre || lienzo(); raiz.insertBefore(cont, raiz.firstChild);
    const cv = document.createElement("canvas"); cv.width = CX; cv.height = CY;
    cv.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%";
    cont.appendChild(cv);
    const ctx = cv.getContext("2d");
    const off = document.createElement("canvas"); off.width = ANCHO / 8; off.height = ALTO / 8;
    const octx = off.getContext("2d");
    const rnd = (VMr.aleatorio ? VMr.aleatorio(op.semilla || 7) : Math.random);
    // grano fijo (semilla) que se desplaza por cuadro
    const grano = document.createElement("canvas"); grano.width = grano.height = 128;
    { const g = grano.getContext("2d"), im = g.createImageData(128, 128);
      for (let i = 0; i < im.data.length; i += 4) { const v = rnd() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0); }
    const patron = ctx.createPattern(grano, "repeat");
    const nGrano = op.grano ?? (tipo === "luz" || tipo === "formas" ? 0.025 : 0.04);
    // Solo giran los fondos de fábrica. Las coordenadas del autor son absolutas.
    const orientar = (p) => ANCHO > ALTO ? { ...p, x: p.y, y: p.x } : p;
    const manchas = op.manchas || [
      { x: 250, y: 1480, r: 760, c: 0, f: 0.07, fase: 0.0 },
      { x: 900, y: 420, r: 640, c: 1, f: 0.09, fase: 2.1 },
      { x: 760, y: 1120, r: 430, c: 0.5, f: 0.12, fase: 4.0 },
    ].map(orientar);
    const estrias = op.estrias || 13, paralaje = op.paralaje ?? 0.16, intensidad = op.intensidad ?? 1, velocidad = op.velocidad ?? 2.2;
    let actos = [{ en: -1e9, dur: 0, base: base0, colores: cols0 }];
    const F = { el: cont, tipo };
    F.tono = function (lista) { actos = actos.concat(lista.map((a) => Object.assign({ dur: 0.35 }, a))).sort((a, b) => a.en - b.en); return F; };
    function paleta(t) {
      let b = actos[0].base, c = actos[0].colores.slice();
      for (let i = 1; i < actos.length; i++) {
        const a = actos[i]; if (t < a.en) break;
        const k = a.dur > 0 ? avance(t, a.en, a.dur, "power2.inOut") : 1;
        b = mezclar(b, a.base || b, k);
        c = c.map((x, j) => mezclar(x, (a.colores || c)[j] || x, k));
      }
      return { b, c };
    }
    const colorMancha = (c, idx) => (idx === 0.5 ? mezclar(c[0], c[1] || c[0], 0.5) : c[idx] || c[0]);

    // formas: paralaje de piezas planas en tintes del acento (fondo limpio, sin manchas de degradado)
    const formas = [];
    if (tipo === "formas") {
      const defs = op.formas || [
        { x: 120, y: 360, w: 420, h: 420, radio: 999, c: 0, prof: 0.35, giro: 6 },
        { x: 980, y: 820, w: 560, h: 200, radio: 999, c: 1, prof: 0.55, giro: -8 },
        { x: 160, y: 1600, w: 640, h: 640, radio: 999, c: 1, prof: 0.25, giro: 4 },
        { x: 920, y: 1720, w: 300, h: 300, radio: 80, c: 0, prof: 0.6, giro: 14 },
      ].map(orientar);
      for (const d of defs) {
        const e = document.createElement("div");
        e.style.cssText = `position:absolute;left:${d.x - d.w / 2}px;top:${d.y - d.h / 2}px;width:${d.w}px;height:${d.h}px;border-radius:${d.radio}px`;
        cont.appendChild(e); formas.push({ d, e });
      }
    }
    cadaCuadro((t) => {
      const tv = INICIO + t, pal = paleta(t), cam = op.camara ? op.camara.estadoBase(t) : { x: CX, y: CY, zoom: 1 };
      const px = -(cam.x - CX) * paralaje * cam.zoom, py = -(cam.y - CY) * paralaje * cam.zoom;
      const zz = 1 + (cam.zoom - 1) * 0.06;
      cont.style.background = pal.b;
      if (tipo === "formas") {
        ctx.clearRect(0, 0, CX, CY);
        for (const { d, e } of formas) {
          const dx = px * d.prof * 4 + Math.sin(tv * 0.31 + d.x) * 18, dy = py * d.prof * 4 + Math.cos(tv * 0.27 + d.y) * 22;
          e.style.background = `linear-gradient(160deg, ${mezclar(colorMancha(pal.c, d.c), pal.b, 0.78)}, ${mezclar(colorMancha(pal.c, d.c), pal.b, 0.88)})`;
          e.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${(d.giro + Math.sin(tv * 0.2 + d.y) * 3).toFixed(2)}deg) scale(${zz})`;
        }
      } else {
        // manchas en baja resolución (el reescalado las suaviza: no hace falta filter blur)
        const o = octx; o.globalCompositeOperation = "source-over"; o.fillStyle = pal.b; o.fillRect(0, 0, off.width, off.height);
        if (tipo === "luz") {
          const claro = mezclar(pal.b, "#FFFFFF", luminancia(pal.b) > 0.8 ? 0.85 : 0.18), sombra = mezclar(pal.b, pal.c[0], 0.07);
          for (const [u, v, r, col] of [[200 + Math.sin(tv * 0.5 * velocidad / 2.2) * 160, 380 + Math.cos(tv * 0.42 * velocidad / 2.2) * 140, 900, claro],
            [860 + Math.cos(tv * 0.38 * velocidad / 2.2) * 150, 1500 + Math.sin(tv * 0.46 * velocidad / 2.2) * 170, 1000, sombra]]) {
            const { x, y } = orientar({ x: u, y: v });
            const g = o.createRadialGradient((x + px) / 8, (y + py) / 8, 0, (x + px) / 8, (y + py) / 8, (r * zz) / 8);
            g.addColorStop(0, col); g.addColorStop(1, rgba(col, 0)); o.fillStyle = g; o.fillRect(0, 0, off.width, off.height);
          }
        } else {
          for (const m of manchas) {
            // deriva visible (≈ 4–6 px por cuadro): el fondo nunca está quieto, pero no compite con el protagonista
            const w = m.f * 2 * Math.PI * velocidad;
            const x = m.x + Math.sin(tv * w * 1.1 + m.fase) * 170 + px, y = m.y + Math.cos(tv * w * 0.8 + m.fase) * 210 + py;
            const col = colorMancha(pal.c, m.c), r = m.r * zz * (1 + 0.1 * Math.sin(tv * w * 1.6 + m.fase));
            const g = o.createRadialGradient(x / 8, y / 8, 0, x / 8, y / 8, r / 8);
            g.addColorStop(0, rgba(col, 0.95 * intensidad)); g.addColorStop(0.45, rgba(col, 0.55 * intensidad)); g.addColorStop(1, rgba(col, 0));
            o.fillStyle = g; o.fillRect(0, 0, off.width, off.height);
          }
        }
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
        if (tipo === "acanalado") {
          // vidrio estriado: cada estría muestra su franja ampliada y corrida (refracción) + brillo de canto
          const sw = CX / estrias, fase = ((tv * 6 + px * 0.05) % sw + sw) % sw;
          for (let i = -1; i <= estrias; i++) {
            const dx = i * sw + fase, cx = dx + sw / 2;
            const src = (cx + sw * 0.12) / 4, ancho = (sw * 1.25) / 4;
            ctx.drawImage(off, clamp(src - ancho / 2, 0, off.width - ancho), 0, ancho, off.height, dx, 0, sw + 0.6, CY);
          }
          for (let i = -1; i <= estrias; i++) {
            const dx = i * sw + fase;
            const g = ctx.createLinearGradient(dx, 0, dx + sw, 0);
            const a = K && K.oscuro ? 0.5 : 1;
            g.addColorStop(0, `rgba(255,255,255,${0.14 * a})`); g.addColorStop(0.5, `rgba(255,255,255,${0.015 * a})`);
            g.addColorStop(1, `rgba(0,0,0,${0.035 * a})`);
            ctx.fillStyle = g; ctx.fillRect(dx, 0, sw, CY);
          }
        } else {
          ctx.drawImage(off, 0, 0, off.width, off.height, 0, 0, CX, CY);
        }
      }
      if (nGrano > 0) {
        const r2 = VMr.aleatorio ? VMr.aleatorio(Math.floor(tv * FPS) + 1) : Math.random;
        ctx.save(); ctx.globalAlpha = nGrano; ctx.globalCompositeOperation = "overlay";
        ctx.translate(-Math.floor(r2() * 128), -Math.floor(r2() * 128));
        ctx.fillStyle = patron; ctx.fillRect(0, 0, CX + 128, CY + 128); ctx.restore();
      }
    }, 20);
    return F;
  }

  // ------------------------------------------------------------------ texto: línea, palabra o carácter, con máscara
  function partir(el, por) {
    const unidades = [];
    const crear = (contenido, envoltorio, linea) => {
      const u = document.createElement("span"); u.className = "m-u" + (linea ? " m-linea" : "");
      const i = document.createElement("span"); i.className = "m-i";
      if (linea) i.style.whiteSpace = "normal";
      if (envoltorio) { const w = envoltorio.cloneNode(false); w.append(...[].concat(contenido)); i.appendChild(w); }
      else i.append(...[].concat(contenido));
      u.appendChild(i); unidades.push({ u, i, clave: !!(envoltorio && (envoltorio.tagName === "EM" || envoltorio.classList.contains("m-clave"))) });
      return u;
    };
    if (por === "linea") {
      const lineas = [[]];
      for (const n of [...el.childNodes]) { if (n.nodeName === "BR") lineas.push([]); else lineas[lineas.length - 1].push(n); }
      el.textContent = "";
      for (const l of lineas) {
        const clave = l.some((n) => n.nodeType === 1 && (n.tagName === "EM" || n.classList.contains("m-clave")));
        const u = crear(l, null, true); unidades[unidades.length - 1].clave = clave; el.appendChild(u);
      }
      return unidades;
    }
    const recorrer = (nodo, envoltorio, destino) => {
      for (const n of [...nodo.childNodes]) {
        if (n.nodeType === 1 && n.nodeName !== "BR" && !n.textContent.trim()) {
          // pieza sin texto (un punto, un ícono): viaja dentro de la palabra anterior si va pegada a ella
          const u = unidades[unidades.length - 1];
          if (u && destino.lastChild && destino.lastChild.nodeType === 1) u.i.appendChild(n); else destino.appendChild(n);
          continue;
        }
        if (n.nodeType === 3) {
          const partes = n.textContent.split(/(\s+)/);
          for (const p of partes) {
            if (!p) continue;
            if (/^\s+$/.test(p)) { destino.appendChild(document.createTextNode(" ")); continue; }
            if (por === "caracter") {
              const g = document.createElement("span"); g.style.cssText = "display:inline-block;white-space:nowrap";
              for (const ch of p) g.appendChild(crear(document.createTextNode(ch), envoltorio));
              destino.appendChild(g);
            } else destino.appendChild(crear(document.createTextNode(p), envoltorio));
          }
        } else if (n.nodeName === "BR") destino.appendChild(document.createElement("br"));
        else if (n.nodeType === 1) recorrer(n, n, destino);
      }
    };
    const frag = document.createDocumentFragment();
    recorrer(el, null, frag);
    el.textContent = ""; el.appendChild(frag);
    return unidades;
  }
  function texto(el, op = {}) {
    el = typeof el === "string" ? document.querySelector(el) : el;
    const por = op.por || "palabra", en = op.en ?? 0, dur = op.dur ?? (por === "caracter" ? 0.36 : 0.46);
    const esc = (op.escalonado ?? (por === "caracter" ? 1.5 : por === "linea" ? 4 : 3)) * CUADRO;
    const desde = op.desde || "abajo", desen = op.desenfoque ?? 12, resolver = (op.resolver ?? 5) * CUADRO;
    const mascara = op.mascara ?? (desde === "abajo" || desde === "arriba");
    const retrasoClave = (op.claveRetraso ?? 3) * CUADRO;
    const U = partir(el, por);
    if (!mascara) for (const u of U) u.u.style.overflow = "visible";
    const T = { el, unidades: U, en, fin: en + (U.length - 1) * esc + dur, sale: null };
    let tinta = null;
    T.salida = function (o = {}) { T.sale = Object.assign({ en: DUR - 0.3, dur: 0.24, hacia: "arriba", escalonado: 1.5, curva: "power4.in" }, o); return T; };
    cadaCuadro((t) => {
      if (!tinta) tinta = getComputedStyle(el).color;
      const n = U.length;
      U.forEach((x, idx) => {
        const s = en + idx * esc, p = clamp((t - s) / dur), e = curva(op.curva || "expo.out")(p);
        let ty = 0, tx = 0, sc = 1, b = 0, o = 1;
        if (t < s) { x.i.style.visibility = "hidden"; return; }
        x.i.style.visibility = "";
        b = desen * (1 - clamp((t - s) / resolver));
        if (desde === "abajo") ty = (1 - e) * 108; else if (desde === "arriba") ty = -(1 - e) * 108;
        else if (desde === "derecha") tx = (1 - e) * 60; else if (desde === "izquierda") tx = -(1 - e) * 60;
        else if (desde === "escala") sc = lerp(0.55, 1, e);
        o = clamp((t - s) / (mascara ? 2 : 3) / CUADRO);   // nada asoma antes de entrar (ni el halo del desenfoque)
        if (T.sale) {
          const S = T.sale, j = S.orden === "inverso" ? n - 1 - idx : idx, s2 = S.en + j * S.escalonado * CUADRO;
          const e2 = avance(t, s2, S.dur, S.curva);
          if (e2 > 0) {
            if (S.hacia === "arriba") ty -= e2 * 108; else if (S.hacia === "abajo") ty += e2 * 108;
            else if (S.hacia === "izquierda") tx -= e2 * 70; else if (S.hacia === "derecha") tx += e2 * 70;
            else if (S.hacia === "lejos") sc *= lerp(1, 0.7, e2);
            b += e2 * e2 * 14;
            if (!mascara || S.hacia === "lejos" || S.hacia === "izquierda" || S.hacia === "derecha") o *= 1 - e2;
            else o *= 1 - clamp((e2 - 0.55) / 0.35);                        // el halo del desenfoque no queda asomando tras la máscara
            if (e2 >= 0.999) { x.i.style.visibility = "hidden"; return; }
          }
        }
        x.i.style.transform = `translate(${tx.toFixed(2)}%,${ty.toFixed(2)}%) scale(${sc.toFixed(4)})`;
        x.i.style.filter = b > 0.3 ? `blur(${b.toFixed(2)}px)` : "";
        x.i.style.opacity = o >= 0.999 ? "1" : o.toFixed(3);
        if (x.clave) x.i.style.color = t < s + retrasoClave ? tinta : "";   // el acento llega 2–4 cuadros después
      });
    }, 40);
    return T;
  }

  // Ajusta el tamaño de letra para que la línea más ancha mida `ancho` px (héroe al 55–80 % del cuadro).
  // Llamar después de document.fonts.ready y antes de partir el texto.
  function ajustar(el, op = {}) {
    el = typeof el === "string" ? document.querySelector(el) : el;
    const ancho = op.ancho ?? 680, max = op.max ?? 300, min = op.min ?? 96;
    const prueba = el.cloneNode(true);
    // El clon pierde el id: se le copia la tipografía calculada para que mida igual que el original.
    const ce = getComputedStyle(el);
    for (const k of ["fontFamily", "fontSize", "fontWeight", "fontStyle", "fontStretch", "letterSpacing", "wordSpacing", "textTransform", "fontVariationSettings", "fontFeatureSettings"]) prueba.style[k] = ce[k];
    prueba.removeAttribute("id");
    prueba.style.cssText += ";position:absolute;display:inline-block;visibility:hidden;width:auto;white-space:nowrap;left:0;top:0;transform:none;padding:0";
    (el.parentNode || document.body).appendChild(prueba);
    const base = parseFloat(getComputedStyle(el).fontSize) || 100;
    const lineas = prueba.innerHTML.split(/<br\s*\/?>/i);
    let mayor = 0;
    for (const l of lineas) { prueba.innerHTML = l; mayor = Math.max(mayor, prueba.offsetWidth); }
    prueba.remove();
    const tam = clamp((base * ancho) / Math.max(mayor, 1), min, max);
    el.style.fontSize = tam.toFixed(1) + "px";
    return tam;
  }

  // ------------------------------------------------------------------ contador (odómetro)
  function contador(el, op = {}) {
    el = typeof el === "string" ? document.querySelector(el) : el;
    const de = op.de ?? 0, a = op.a ?? 100, en = op.en ?? 0, dur = op.dur ?? 1.1, sep = op.separador ?? ".";
    const esc = (op.escalonado ?? 2) * CUADRO, prefijo = op.prefijo || "", sufijo = op.sufijo || "";
    const cifras = String(Math.round(Math.max(Math.abs(a), Math.abs(de)))).length;
    el.textContent = ""; el.style.whiteSpace = "nowrap"; el.style.fontVariantNumeric = "tabular-nums";
    const cols = [];
    const span = (txt, css) => { const s = document.createElement("span"); s.textContent = txt; if (css) s.style.cssText = css; return s; };
    if (prefijo) el.appendChild(span(prefijo));
    for (let k = cifras - 1; k >= 0; k--) {
      const ventana = span("", "display:inline-block;height:1em;line-height:1;overflow:hidden;vertical-align:top;position:relative");
      const tira = span("", "display:inline-block;line-height:1;will-change:transform");
      tira.innerHTML = "0123456789 0".split(" ").join("").split("").join("<br>") ;
      ventana.appendChild(tira); el.appendChild(ventana); cols.push({ k, ventana, tira });
      if (k > 0 && k % 3 === 0 && sep) { const s = span(sep); s.dataset.k = k; el.appendChild(s); cols.push({ sepEl: s, k }); }
    }
    if (sufijo) el.appendChild(span(sufijo));
    // las columnas que aún valen cero a la izquierda no ocupan ancho: la cifra crece desde el centro
    const ancho = (c, v) => {
      if (c.w == null) c.w = (c.sepEl || c.ventana).offsetWidth;
      const vis = clamp((Math.abs(v) - Math.pow(10, c.k) * 0.6) / (Math.pow(10, c.k) * 0.4));
      (c.sepEl || c.ventana).style.width = c.k === 0 && !c.sepEl ? "" : (c.w * curva("power2.out")(vis)).toFixed(2) + "px";
      return vis;
    };
    cadaCuadro((t) => {
      for (const c of cols) {
        const v = lerp(de, a, avance(t, en + c.k * esc, dur, op.curva || "expo.out"));
        const v0 = lerp(de, a, avance(t - CUADRO, en + c.k * esc, dur, op.curva || "expo.out"));
        if (c.sepEl) { c.sepEl.style.display = "inline-block"; c.sepEl.style.overflow = "hidden"; c.sepEl.style.opacity = ancho(c, v).toFixed(3); continue; }
        if (c.k > 0) c.ventana.style.opacity = ancho(c, v).toFixed(3);
        const pos = (x) => {
          const p = Math.pow(10, c.k), n = Math.floor(Math.abs(x) / p), resto = Math.abs(x) % p;
          return c.k === 0 ? Math.abs(x) % 10 : (n % 10) + clamp(resto - (p - 1));
        };
        const q = pos(v), vel = Math.abs(q - pos(v0));
        c.tira.style.transform = `translateY(${(-q).toFixed(4)}em)`;
        c.tira.style.filter = vel > 0.08 ? `blur(${Math.min(8, vel * 9).toFixed(2)}px)` : "";
      }
    }, 40);
    return { el };
  }

  // ------------------------------------------------------------------ tambor (lista tipo selector)
  function tambor(el, items, op = {}) {
    el = typeof el === "string" ? document.querySelector(el) : el;
    const en = op.en ?? 0, paso = op.paso ?? 0.5, dur = op.dur ?? 0.34, alto = op.alto ?? 1.22;
    const K = VMMotion.K, cAct = op.color || "var(--m-tinta)", cOtro = op.colorOtro || (K ? K.color.tenue : "#9AA0A8");
    el.style.position = el.style.position || "relative"; el.style.height = el.style.height || `${alto * 5}em`;
    const filas = items.map((txt, i) => {
      const d = document.createElement("div");
      d.style.cssText = `position:absolute;left:0;right:0;top:50%;height:${alto}em;line-height:${alto}em;margin-top:${-alto / 2}em;white-space:nowrap;transform-origin:${op.origen || "50% 50%"}`;
      d.innerHTML = txt; el.appendChild(d); return d;
    });
    let marca = null;
    if (op.marcador !== false && op.origen && op.origen.startsWith("0")) {
      marca = document.createElement("div");
      marca.style.cssText = `position:absolute;left:-0.62em;top:50%;width:0.3em;height:0.3em;margin-top:-0.15em;border-radius:50%;background:${K ? K.color.acento : "#35f"}`;
      el.appendChild(marca);
    }
    cadaCuadro((t) => {
      let idx = 0;
      for (let j = 1; j < items.length; j++) idx += avance(t, en + j * paso, dur, op.curva || "expo.out");
      filas.forEach((d, k) => {
        const dist = k - idx, ad = Math.abs(dist);
        d.style.transform = `translateY(${(dist * alto).toFixed(4)}em) scale(${(1 - Math.min(ad, 3) * 0.07).toFixed(4)})`;
        d.style.opacity = (ad < 1 ? lerp(1, 0.42, ad) : ad < 2 ? lerp(0.42, 0.14, ad - 1) : Math.max(0, lerp(0.14, 0, ad - 2))).toFixed(3);
        d.style.color = ad < 0.5 ? cAct : cOtro;
        d.style.filter = ad > 0.6 ? `blur(${Math.min(6, (ad - 0.6) * 3.2).toFixed(2)}px)` : "";
      });
    }, 40);
    return { el, filas };
  }

  // ------------------------------------------------------------------ resaltado de palabra clave
  function resaltar(span, op = {}) {
    span = typeof span === "string" ? document.querySelector(span) : span;
    const K = VMMotion.K, en = op.en ?? 0, dur = op.dur ?? 0.32, modo = op.modo || "barra";
    const color = op.color || (K ? K.color.acento : "#35f"), sobre = op.sobre || (K ? K.color.sobreAcento : "#fff");
    span.style.position = "relative"; span.style.display = "inline-block"; span.style.zIndex = "0";
    let barra = null;
    if (modo === "barra") {
      barra = document.createElement("span");
      barra.style.cssText = `position:absolute;left:-0.08em;right:-0.08em;top:0.1em;bottom:0.02em;border-radius:0.14em;background:${color};z-index:-1;transform-origin:0 50%;transform:scaleX(0)`;
      span.appendChild(barra);
    }
    const original = null;
    cadaCuadro((t) => {
      const e = avance(t, en, dur, "expo.out");
      if (barra) { barra.style.transform = `scaleX(${e.toFixed(4)})`; span.style.color = e > 0.45 ? sobre : ""; }
      else span.style.color = e > 0.5 ? color : original || "";
    }, 45);
    return { el: span };
  }

  // ------------------------------------------------------------------ piezas de interfaz con vida interior
  const ui = {};
  function nodo(html, css, padre) {
    const d = document.createElement("div"); if (css) d.style.cssText = css; if (html != null) d.innerHTML = html;
    if (padre) padre.appendChild(d); return d;
  }
  ui.tarjeta = function (op = {}) {
    const d = nodo(op.html || "", `width:${op.ancho || 760}px;${op.alto ? "height:" + op.alto + "px;" : ""}padding:${op.relleno ?? 44}px;box-sizing:border-box`, op.padre);
    d.className = "m-tarjeta" + (op.clase ? " " + op.clase : ""); if (op.importante) d.setAttribute("data-importante", "");
    return { el: d };
  };
  ui.interruptor = function (op = {}) {
    const K = VMMotion.K, w = op.ancho || 200, h = w * 0.56, en = op.en ?? 0.6, color = op.color || (K ? K.color.ok : "#22C55E");
    const pista0 = nodo("", `position:relative;width:${w}px;height:${h}px;border-radius:${h}px;background:${K ? mezclar(K.color.tenue, K.color.superficie, 0.55) : "#D5D8DD"};overflow:hidden`, op.padre);
    const relleno = nodo("", `position:absolute;inset:0;border-radius:${h}px;background:${color};transform-origin:0 50%;opacity:0`, pista0);
    const bola = nodo("", `position:absolute;left:${h * 0.09}px;top:${h * 0.09}px;width:${h * 0.82}px;height:${h * 0.82}px;border-radius:50%;background:#fff;box-shadow:0 ${h * 0.08}px ${h * 0.22}px rgba(0,0,0,.18)`, pista0);
    const recorrido = w - h;
    cadaCuadro((t) => {
      const e = avance(t, en, op.dur ?? 0.32, op.curva || "back.out(1.4)"), e1 = avance(t, en, 0.22, "power2.out");
      const vel = Math.abs(e - avance(t - CUADRO, en, op.dur ?? 0.32, op.curva || "back.out(1.4)"));
      bola.style.transform = `translateX(${(e * recorrido).toFixed(2)}px) scaleX(${(1 + Math.min(vel * 1.6, 0.25)).toFixed(3)})`;
      relleno.style.transform = `scaleX(${lerp(h / w, 1, e1).toFixed(4)})`;
      relleno.style.opacity = e1 > 0 ? "1" : "0";
    }, 45);
    return { el: pista0 };
  };
  ui.campo = function (op = {}) {
    const K = VMMotion.K, txt = op.texto || "", en = op.en ?? 0, cps = op.cps ?? 22, w = op.ancho || 860, h = op.alto || 132;
    const d = nodo("", `position:relative;width:${w}px;height:${h}px;display:flex;align-items:center;padding:0 ${h * 0.22}px 0 ${h * 0.36}px;gap:${h * 0.18}px;box-sizing:border-box`, op.padre);
    d.className = "m-pildora";
    const icono = nodo("", `flex:none;width:${h * 0.34}px;height:${h * 0.34}px;border-radius:50%;background:radial-gradient(circle at 32% 30%, #fff 0%, ${K ? K.color.acento2 : "#2ED"} 40%, ${K ? K.color.acento : "#35f"} 100%)`, d);
    const caja = nodo("", `flex:1;min-width:0;white-space:nowrap;overflow:hidden;font:600 ${Math.round(h * 0.3)}px/1 var(--m-familia);letter-spacing:-0.02em;color:var(--m-tinta)`, d);
    const escrito = document.createElement("span"), cursor = document.createElement("span");
    cursor.style.cssText = `display:inline-block;width:3px;height:1.05em;margin-left:3px;vertical-align:-0.15em;background:${K ? K.color.acento : "#35f"}`;
    const marcador = document.createElement("span"); marcador.style.color = "var(--m-tenue)"; marcador.textContent = op.placeholder || "";
    caja.append(escrito, cursor, marcador);
    const boton = op.boton === false ? null : nodo("↑", `flex:none;width:${h * 0.62}px;height:${h * 0.62}px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 ${h * 0.3}px/1 var(--m-familia);background:${K ? K.color.acento : "#35f"};color:${K ? K.color.sobreAcento : "#fff"}`, d);
    // tiempos por carácter con ritmo humano (semilla), pausa antes de la última palabra
    const rnd = VMr.aleatorio ? VMr.aleatorio(op.semilla || 3) : Math.random, tiempos = [];
    let acc = en; const ultimo = txt.lastIndexOf(" ");
    for (let i = 0; i < txt.length; i++) { acc += (1 / cps) * (0.6 + rnd() * 0.8) + (i === ultimo ? 0.18 : 0); tiempos.push(acc); }
    const T = { el: d, fin: acc, boton };
    const enviar = op.enviar ?? null;
    cadaCuadro((t) => {
      let n = 0; while (n < tiempos.length && tiempos[n] <= t) n++;
      escrito.textContent = txt.slice(0, n);
      marcador.style.display = n === 0 && t < en ? "" : "none";
      cursor.style.opacity = (t < en || n < tiempos.length || Math.floor((t - acc) / 0.53) % 2 === 0) ? "1" : "0";
      // la vista sigue al cursor cuando el texto desborda
      const sobra = escrito.offsetWidth + 12 - caja.clientWidth;
      escrito.style.marginLeft = sobra > 0 ? -sobra + "px" : "0";
      if (boton && enviar != null) {
        const k = t < enviar ? 0 : t - enviar, s = k <= 0 ? 1 : k < 0.08 ? lerp(1, 0.86, k / 0.08) : lerp(0.86, 1, avance(k, 0.08, 0.3, "back.out(2)"));
        boton.style.transform = `scale(${s.toFixed(3)})`;
      }
    }, 45);
    return T;
  };
  ui.grafico = function (op = {}) {
    const K = VMMotion.K, w = op.ancho || 700, h = op.alto || 360, en = op.en ?? 0, dur = op.dur ?? 0.7;
    const vals = op.valores || [0.32, 0.45, 0.4, 0.62, 0.58, 0.8, 1], max = Math.max(...vals);
    const color = op.color || (K ? K.color.acento : "#35f"), tipo = op.tipo || "barras";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", w); svg.setAttribute("height", h); svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.style.overflow = "visible";
    const el = nodo(null, `width:${w}px;height:${h}px`, op.padre); el.appendChild(svg);
    const partes = [];
    if (tipo === "barras") {
      const n = vals.length, gap = w * 0.035, bw = (w - gap * (n - 1)) / n;
      vals.forEach((v, i) => {
        const r = document.createElementNS(NS, "rect"), bh = (v / max) * h;
        r.setAttribute("x", i * (bw + gap)); r.setAttribute("y", h - bh); r.setAttribute("width", bw); r.setAttribute("height", bh);
        r.setAttribute("rx", Math.min(bw / 2, 16));
        r.setAttribute("fill", i === n - 1 ? color : (K ? mezclar(color, K.color.superficie, 0.72) : "#C8D2FF"));
        svg.appendChild(r); partes.push(r);
      });
      partes.forEach((r) => { r.style.transformBox = "fill-box"; r.style.transformOrigin = "50% 100%"; });
      cadaCuadro((t) => partes.forEach((r, i) => {
        r.style.transform = `scaleY(${Math.max(0.001, avance(t, en + i * 2 * CUADRO, dur, "expo.out")).toFixed(4)})`;
      }), 45);
    } else {
      const pts = vals.map((v, i) => [(i / (vals.length - 1)) * w, h - (v / max) * h * 0.92]);
      const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
      const area = document.createElementNS(NS, "path"); area.setAttribute("d", d + ` L ${w} ${h} L 0 ${h} Z`); area.setAttribute("fill", rgba(color, 0.12));
      const linea = document.createElementNS(NS, "path"); linea.setAttribute("d", d);
      linea.setAttribute("fill", "none"); linea.setAttribute("stroke", color); linea.setAttribute("stroke-width", 9);
      linea.setAttribute("stroke-linecap", "round"); linea.setAttribute("stroke-linejoin", "round");
      const punto = document.createElementNS(NS, "circle"); punto.setAttribute("r", 14); punto.setAttribute("fill", color);
      punto.setAttribute("stroke", K ? K.color.superficie : "#fff"); punto.setAttribute("stroke-width", 6);
      svg.append(area, linea, punto);
      let largo = 0;
      cadaCuadro((t) => {
        if (!largo) { largo = linea.getTotalLength(); linea.style.strokeDasharray = largo; }
        const e = avance(t, en, dur * 1.4, "power3.inOut");
        linea.style.strokeDashoffset = largo * (1 - e);
        const p = linea.getPointAtLength(largo * e); punto.setAttribute("cx", p.x); punto.setAttribute("cy", p.y);
        punto.style.opacity = e > 0.01 ? "1" : "0";
        area.style.clipPath = `inset(0 ${(100 * (1 - e)).toFixed(2)}% 0 0)`;
      }, 45);
    }
    return { el, svg };
  };
  ui.onda = function (op = {}) {
    const K = VMMotion.K, n = op.barras || 34, w = op.ancho || 720, h = op.alto || 170, en = op.en ?? 0;
    const color = op.color || (K ? K.color.acento : "#35f"), apagado = op.apagado || (K ? mezclar(K.color.tenue, K.color.superficie, 0.45) : "#ccd");
    const el = nodo("", `position:relative;width:${w}px;height:${h}px;display:flex;align-items:center;justify-content:space-between`, op.padre);
    const rnd = VMr.aleatorio ? VMr.aleatorio(op.semilla || 11) : Math.random;
    const bs = [];
    for (let i = 0; i < n; i++) {
      const b = nodo("", `width:${(w / n) * 0.52}px;height:${h}px;border-radius:99px;transform-origin:50% 50%`, el);
      bs.push({ b, f: 1.3 + rnd() * 2.6, fase: rnd() * 6.28, base: 0.25 + 0.75 * Math.pow(Math.sin((i / (n - 1)) * Math.PI), 0.6) * (0.55 + rnd() * 0.45) });
    }
    const prog = op.progreso || [en, en + 4];
    cadaCuadro((t) => {
      const tv = INICIO + t, amp = avance(t, en, 0.5, "expo.out"), pr = clamp((t - prog[0]) / (prog[1] - prog[0]));
      bs.forEach((x, i) => {
        const v = x.base * (0.35 + 0.65 * Math.abs(Math.sin(tv * x.f * 2.2 + x.fase)));
        x.b.style.transform = `scaleY(${Math.max(0.04, v * amp).toFixed(4)})`;
        x.b.style.background = i / n <= pr ? color : apagado;
      });
    }, 45);
    return { el };
  };
  ui.notificacion = function (op = {}) {
    const K = VMMotion.K, en = op.en ?? 0.5;
    const t0 = ui.tarjeta({ ancho: op.ancho || 860, relleno: 30, padre: op.padre, importante: op.importante,
      html: `<div style="display:flex;gap:26px;align-items:center">
        <div style="flex:none;width:92px;height:92px;border-radius:26px;background:${op.colorIcono || (K ? K.color.acento : "#35f")};display:flex;align-items:center;justify-content:center;color:#fff;font:800 46px/1 var(--m-familia)">${op.icono || "✓"}</div>
        <div style="min-width:0"><div style="font:760 42px/1.1 var(--m-familia);letter-spacing:-0.02em;color:var(--m-tinta)">${op.titulo || ""}</div>
        <div style="font:500 32px/1.25 var(--m-familia);color:var(--m-tenue);margin-top:6px">${op.texto || ""}</div></div></div>` });
    t0.el.style.borderRadius = "36px";
    entrar(t0.el, { en, desde: "arriba", dist: 180, dur: 0.5, fundido: true });
    if (op.sale != null) salir(t0.el, { en: op.sale, hacia: "arriba", dist: 220, dur: 0.24, fundido: true });
    return t0;
  };
  ui.cursor = function (op = {}) {
    const el = nodo(`<svg width="44" height="60" viewBox="0 0 22 30"><path d="M2 2 L2 24 L8 18.5 L12 27.5 L15.6 26 L11.7 17.2 L19.5 17.2 Z" fill="#0E1116" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
      `position:absolute;left:0;top:0;width:44px;height:60px;z-index:60;transform-origin:4px 4px;filter:drop-shadow(0 8px 14px rgba(0,0,0,.22))`, op.padre || lienzo());
    const onda = nodo("", `position:absolute;left:0;top:0;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;border:5px solid ${(VMMotion.K && VMMotion.K.color.acento) || "#35f"};z-index:59;opacity:0`, op.padre || lienzo());
    const claves = (op.claves || [{ t: 0, x: 700, y: 1300 }]).slice().sort((a, b) => a.t - b.t), clics = op.clics || [], esc = op.escala || 1.3;
    function pos(t) {
      if (t <= claves[0].t) return claves[0];
      for (let i = 1; i < claves.length; i++) {
        const a = claves[i - 1], b = claves[i];
        const d = Math.min(b.t - a.t, b.dur ?? clamp(Math.hypot(b.x - a.x, b.y - a.y) / 1100, 0.45, 0.85));
        if (t < b.t - d) return a;
        if (t < b.t) {
          const k = curva(b.curva || "suave")((t - (b.t - d)) / d), arco = Math.sin(k * Math.PI) * (b.arco ?? 0.14);
          return { x: lerp(a.x, b.x, k) - (b.y - a.y) * arco, y: lerp(a.y, b.y, k) + (b.x - a.x) * arco };
        }
      }
      return claves[claves.length - 1];
    }
    cadaCuadro((t) => {
      const p = pos(t); let s = esc, ro = 0, rs = 1;
      for (const c of clics) {
        if (t >= c - 0.06 && t < c + 0.22) s *= t < c ? lerp(1, 0.82, (t - c + 0.06) / 0.06) : lerp(0.82, 1, avance(t, c, 0.22, "back.out(2)"));
        if (t >= c && t < c + 0.42) { const e = avance(t, c, 0.42, "expo.out"); ro = 1 - e; rs = lerp(0.2, 1, e); }
      }
      el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${s.toFixed(3)})`;
      onda.style.opacity = ro.toFixed(3); onda.style.transform = `translate(${p.x}px,${p.y}px) scale(${rs.toFixed(3)})`;
    }, 46);
    return { el, pos };
  };
  // Captura real (o marcador dibujado) dentro de una tarjeta: el detalle se encuadra con la cámara (E.camara({a, fx, fy, zoom})).
  ui.captura = function (op = {}) {
    const w = op.ancho || 760, h = op.alto || 1300;
    const t0 = ui.tarjeta({ ancho: w, alto: h, relleno: 0, padre: op.padre, importante: op.importante });
    t0.el.style.borderRadius = (op.radio ?? 48) + "px";
    let media;
    if (op.imagen) {
      media = document.createElement("img"); media.src = op.imagen; media.decoding = "sync";
      media.style.cssText = `position:absolute;left:0;top:0;width:100%;${op.cubrir === false ? "" : "height:100%;object-fit:cover;"}object-position:${op.foco || "50% 0%"}`;
    } else {
      media = document.createElement("canvas"); media.width = w; media.height = h;
      media.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%";
      if (op.dibujar) op.dibujar(media.getContext("2d"), w, h);
    }
    t0.el.style.position = "relative"; t0.el.appendChild(media);
    t0.media = media;
    t0.listo = () => (media.decode ? media.decode().catch(() => {}) : Promise.resolve());
    return t0;
  };

  // ------------------------------------------------------------------ efectos de lente (con medida: uno o dos por video)
  const fx = {};
  // Golpe cromático: los canales rojo y azul se separan `px` y vuelven en `cuadros`. Sobre el objeto del golpe, no sobre
  // todo el cuadro. El elemento no debe tener pista propia (envuélvelo si la tiene).
  fx.cromatica = function (el, op = {}) {
    el = typeof el === "string" ? document.querySelector(el) : el;
    filtroDireccional(() => []);                                    // asegura <defs>
    const id = "m-crom-" + ++nFiltro, en = op.en ?? 0, px = op.px ?? 10, n = op.cuadros ?? 3;
    const f = document.createElementNS(NS, "filter");
    f.setAttribute("id", id); f.setAttribute("x", "-10%"); f.setAttribute("y", "-10%"); f.setAttribute("width", "120%"); f.setAttribute("height", "120%");
    f.setAttribute("color-interpolation-filters", "sRGB");
    f.innerHTML = `<feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>
      <feOffset in="r" dx="0" dy="0" result="ro"/>
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>
      <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>
      <feOffset in="b" dx="0" dy="0" result="bo"/>
      <feBlend in="ro" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="bo" mode="screen"/>`;
    defs.appendChild(f);
    const [oR, oB] = f.querySelectorAll("feOffset"), a = ((op.angulo ?? 0) * Math.PI) / 180;
    let activo = false;
    cadaCuadro((t) => {
      const k = (t - en) / (n * CUADRO), d = k >= 0 && k < 1 ? px * (1 - k) * (1 - k) : 0;
      if (d < 0.3) { if (activo) { el.style.filter = ""; activo = false; } return; }
      oR.setAttribute("dx", (-d * Math.cos(a)).toFixed(2)); oR.setAttribute("dy", (-d * Math.sin(a)).toFixed(2));
      oB.setAttribute("dx", (d * Math.cos(a)).toFixed(2)); oB.setAttribute("dy", (d * Math.sin(a)).toFixed(2));
      if (!activo) { el.style.filter = `url(#${id})`; activo = true; }
    }, 60);
    return el;
  };
  // Barrido de luz: una banda clara cruza la superficie una vez (el brillo de un material, no un destello de pantalla).
  fx.barridoLuz = function (el, op = {}) {
    el = typeof el === "string" ? document.querySelector(el) : el;
    const en = op.en ?? 0, dur = op.dur ?? 0.42, ang = op.angulo ?? 18, fuerza = op.intensidad ?? 0.5;
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    const caja = document.createElement("div");
    caja.style.cssText = "position:absolute;inset:0;border-radius:inherit;overflow:hidden;pointer-events:none;z-index:5";
    const banda = document.createElement("div");
    banda.style.cssText = `position:absolute;top:-20%;left:0;width:50%;height:140%;mix-blend-mode:screen;visibility:hidden;` +
      `background:linear-gradient(90deg,transparent,${rgba(op.color || "#FFFFFF", fuerza)} 50%,transparent)`;
    caja.appendChild(banda); el.appendChild(caja);
    cadaCuadro((t) => {
      const k = (t - en) / dur;
      if (k <= 0 || k >= 1) { banda.style.visibility = "hidden"; return; }
      banda.style.visibility = "";
      banda.style.transform = `translateX(${lerp(-120, 320, curva("power2.inOut")(k)).toFixed(2)}%) skewX(${-ang}deg)`;
    }, 60);
    return el;
  };

  // ------------------------------------------------------------------ utilidades
  const hayVoz = () => !!(VMr.escena && VMr.escena.palabras && VMr.escena.palabras.length);
  const VMMotion = {
    K: null, tokens, escenario, fondo, pista, entrar, salir, texto, ajustar, contador, tambor, resaltar, ui, fx,
    curva, color: { mezclar, rgba, girar, luminancia }, avance, cadaCuadro, filtroDireccional,
    cue: (p, def, n) => (hayVoz() ? VMr.cue(p, n) : def), CUADRO, DUR, INICIO,
  };
  W.VMMotion = VMMotion;
})();
