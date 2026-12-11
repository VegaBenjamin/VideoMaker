/* BIBLIOTECA · computadora — portátil (tapa animable), escritorio (monitor + teclado + ratón, torre opcional), todo en uno.
 * Origen sobre la mesa: portátil = centro de la base; escritorio y todo en uno = centro del pie del monitor. Frente +z
 * (quien la usa está en +z y mira a −z); el teclado queda delante (+z) y el ratón a la derecha de quien teclea (+x).
 * Solo usa V (vm-3d.js). Pantalla viva por canvas (nítida en plano cercano) que además ilumina con su color medio.
 *
 * const c = VMBiblioteca.crear("computadora", {en: V, preset: "portatil_trabajo"}).api;
 * VM.tl.to(c, {tapa: 105, duration: 0.8}, 0.5); VM.tl.set(c, {modo: "codigo"}, 2); VM.tl.to(c, {tecleo: 1}, 2);
 * c.dibujar((ctx, w, h, t) => { … });                  // contenido propio (modo "propio")
 * Parámetros: variante (portatil|escritorio|todo_en_uno) · modo (escritorio | codigo | hoja | grafico | navegador |
 *   videollamada | carga | error | terminal | apagado) · color (carcasa: "metal" | nombre de paleta | "#hex") · ui ("oscura"
 *   | "clara": tema de las ventanas) · pulgadas (portátil 14, monitor 24) · torre (escritorio: false | true) · rgb (luces
 *   de color en teclado y torre) · teclado, raton (escritorio y todo en uno: true) · luz (la pantalla ilumina: true) ·
 *   brillo (1) · encendido (0…1) · tapa (° de apertura del portátil, 0 cerrada … 135; 108) · velocidad (caracteres por
 *   segundo del código y la terminal: 22) · t0 (s en que empieza a escribir / cargar) · texto (líneas reales para codigo
 *   y terminal; null = texto simulado ilegible) · resolucion (px de ancho del lienzo; 1600) · semilla.
 * Presets: portatil_trabajo, oficina, gamer, estudiante, diseno.
 * api (ANIMABLES con GSAP): encendido (0…1: la pantalla se enciende) · brillo · tapa (°) · tecleo (0…1: teclas que bajan)
 *   · progreso (null = por tiempo desde t0 · 0…1 fijo: código escrito, carga, gráfico) · modo (texto; VM.tl.set) ·
 *   desplazamiento (px extra de scroll del navegador) · dibujar(fn(ctx, w, h, t, api)) → modo "propio" · luz (SpotLight)
 *   · colorMedio (THREE.Color, último color medio de la pantalla) · medidas {ancho, fondo, alto, pantalla: {centro [x,y,z],
 *   ancho, alto} (centro local con la tapa abierta según api.tapa), teclado: {centro, ancho, fondo}, raton: [x,y,z]}
 *   · partes {pantalla, tapa, teclas, raton, torre, monitor}
 */
VMBiblioteca.definir("computadora", /*META*/{
  "id": "computadora",
  "nombre": "Computadora",
  "categoria": "interior",
  "etiquetas": ["computadora", "computador", "ordenador", "pc", "portatil", "notebook", "laptop", "monitor", "pantalla", "teclado", "raton", "mouse", "torre", "gamer", "todo en uno", "oficina", "trabajo", "programar", "codigo", "videollamada"],
  "descripcion": "Portátil, PC de escritorio (monitor, teclado, ratón y torre opcional) y todo en uno, sin marcas; pantalla viva con contenidos animables (escritorio, código que se escribe, hoja de cálculo, gráfico, navegador, videollamada, carga, error, terminal) que ilumina el entorno; teclas que bajan al teclear.",
  "dimensiones": {"ancho": 0.32, "fondo": 0.22, "alto": 0.22, "nota": "portátil 14\" abierto; monitor 24\": 0,55 × 0,2 × 0,47; teclado 0,44 × 0,14"},
  "apoyo": "sobre la mesa; portátil: centro de la base; escritorio/todo en uno: centro del pie del monitor; frente +z",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "portatil", "tipo": "texto", "opciones": ["portatil", "escritorio", "todo_en_uno"]},
    "modo": {"defecto": "escritorio", "tipo": "texto", "opciones": ["escritorio", "codigo", "hoja", "grafico", "navegador", "videollamada", "carga", "error", "terminal", "apagado"]},
    "color": {"defecto": "metal", "tipo": "color"},
    "ui": {"defecto": "oscura", "tipo": "texto", "opciones": ["oscura", "clara"]},
    "pulgadas": {"defecto": null, "tipo": "numero"},
    "torre": {"defecto": false, "tipo": "booleano"},
    "rgb": {"defecto": false, "tipo": "booleano"},
    "teclado": {"defecto": true, "tipo": "booleano"},
    "raton": {"defecto": true, "tipo": "booleano"},
    "luz": {"defecto": true, "tipo": "booleano"},
    "brillo": {"defecto": 1, "tipo": "numero"},
    "encendido": {"defecto": 1, "tipo": "numero 0-1"},
    "tapa": {"defecto": 108, "tipo": "numero"},
    "velocidad": {"defecto": 22, "tipo": "numero"},
    "t0": {"defecto": 0, "tipo": "numero"},
    "texto": {"defecto": null, "tipo": "lista de líneas"},
    "resolucion": {"defecto": 1600, "tipo": "numero"},
    "semilla": {"defecto": 2, "tipo": "numero"}
  },
  "variantes": ["portatil", "escritorio", "todo_en_uno"],
  "presets": {
    "portatil_trabajo": {"variante": "portatil", "color": "metal", "modo": "hoja", "ui": "clara"},
    "oficina": {"variante": "escritorio", "color": "oscuro", "modo": "navegador", "ui": "clara"},
    "gamer": {"variante": "escritorio", "color": "oscuro", "torre": true, "rgb": true, "modo": "codigo"},
    "estudiante": {"variante": "portatil", "color": "#3a3f47", "modo": "videollamada"},
    "diseno": {"variante": "todo_en_uno", "color": "metal", "modo": "grafico"}
  },
  "animaciones": ["encendido", "brillo", "tapa", "tecleo", "progreso", "modo", "desplazamiento", "dibujar"],
  "muestras": [
    {"titulo": "portátil · escritorio", "opciones": {"variante": "portatil", "modo": "escritorio"}, "vista": {"az": 25, "el": 22}},
    {"titulo": "portátil · código (cerca)", "opciones": {"variante": "portatil", "modo": "codigo", "t0": -30}, "vista": {"az": 8, "el": 14, "dist": 0.9}},
    {"titulo": "portátil · tapa a medio cerrar", "opciones": {"preset": "estudiante", "tapa": 45}, "vista": {"az": 35, "el": 20}},
    {"titulo": "oficina · navegador", "opciones": {"preset": "oficina"}, "vista": {"az": 20, "el": 16}},
    {"titulo": "gamer · torre rgb", "opciones": {"preset": "gamer", "t0": -20}, "vista": {"az": 30, "el": 18}},
    {"titulo": "todo en uno · gráfico", "opciones": {"preset": "diseno", "t0": -10}, "vista": {"az": -20, "el": 12}},
    {"titulo": "portátil · hoja de cálculo", "opciones": {"preset": "portatil_trabajo"}, "vista": {"az": -15, "el": 16, "dist": 1.5}},
    {"titulo": "monitor · terminal", "opciones": {"variante": "escritorio", "modo": "terminal", "t0": -12, "teclado": false, "raton": false}, "vista": {"az": 0, "el": 4, "dist": 2.3}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const VAR = ["portatil", "escritorio", "todo_en_uno"].includes(op.variante) ? op.variante : "portatil";
  if (VAR !== op.variante) console.warn(`[computadora] variante «${op.variante}» desconocida; se usa portatil`);
  const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const fTema = clamp(lum(K.color("claro")) / lum(new THREE.Color(VMBiblioteca.temas.estudio.paleta.claro)), 0.4, 1.15);
  const tono = (x, lista) => { const c = K.color(x, lista); if (typeof x === "string" && x[0] === "#" && fTema < 0.97) c.multiplyScalar(fTema); return c; };

  // ---------------------------------------------------------------- materiales
  const mCarc = op.color === "metal" ? K.mat("metal", "metal", { roughness: 0.38 }) : K.mat("plastico", tono(op.color), { roughness: 0.4, clearcoat: 0.25 });
  const mNegro = K.mat("plastico", K.color("oscuro").multiplyScalar(0.55), { roughness: 0.32 });
  const mTecla = K.mat("plastico", K.color("oscuro").multiplyScalar(0.7), { roughness: 0.55 });
  const mMarco = K.mat("plastico", K.color("oscuro").multiplyScalar(0.35), { roughness: 0.18, clearcoat: 0.6 });
  const mGoma = K.mat("goma", K.color("oscuro").multiplyScalar(0.5));
  const mVidrio = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  mVidrio.envMapIntensity = K.tema.reflejo * 0.8;
  const g = new THREE.Group(); g.name = "computadora";
  const caja = (w, h, d, m, r, padre) => { const x = K.malla(V.caja(w, h, d, { radio: r === undefined ? Math.min(w, h, d) * 0.2 : r }).geometry, m); (padre || g).add(x); return x; };
  const cil = (r0, r1, h, m, seg, padre) => { const x = K.malla(new THREE.CylinderGeometry(r0, r1, h, K.segmentos(seg || 20)), m); (padre || g).add(x); return x; };

  // ---------------------------------------------------------------- colores de interfaz (del tema)
  const hx = (c) => "#" + c.getHexString();
  const mezcla = (a, b, u) => K.color(a).lerp(K.color(b), u);
  const clara = op.ui === "clara";
  const UI = {
    prim: hx(K.color("primario")), sec: hx(K.color("secundario")), acen: hx(K.color("acento")), rojo: hx(K.color("freno")),
    fondo: hx(clara ? mezcla("claro", "primario", 0.03) : mezcla("oscuro", "primario", 0.1)),
    panel: hx(clara ? mezcla("claro", "neutro", 0.12) : mezcla("oscuro", "primario", 0.16).multiplyScalar(1.25)),
    barra: hx(clara ? mezcla("claro", "neutro", 0.28) : mezcla("oscuro", "claro", 0.04)),
    texto: hx(clara ? mezcla("oscuro", "neutro", 0.25) : mezcla("claro", "neutro", 0.25)),
    tenue: hx(clara ? mezcla("neutro", "claro", 0.35) : mezcla("neutro", "oscuro", 0.35)),
    linea: hx(clara ? mezcla("claro", "neutro", 0.4) : mezcla("oscuro", "claro", 0.1)),
    blanco: hx(K.color("claro")), negro: hx(K.color("oscuro")),
    edOsc: hx(mezcla("oscuro", "primario", 0.08)), edPanel: hx(mezcla("oscuro", "primario", 0.13)),
    piel: (K.tema.paleta.piel || ["#c99a7a"]).slice(), ropa: (K.tema.paleta.ropa || ["#556"]).slice(),
    verde: hx(mezcla("claro", (K.tema.paleta.ropa || [])[5] || "primario", 0.7)),
  };
  const rr = (c, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const relleno = (c, col, x, y, w, h, r) => { c.fillStyle = col; rr(c, x, y, w, h, r || 0); c.fill(); };
  const R = K.aleatorio(op.semilla * 31 + 3);

  // código simulado: líneas con sangría y fichas de colores (ilegible a propósito; sin texto real)
  const LINEAS = [];
  { let ind = 0;
    for (let i = 0; i < 90; i++) {
      const q = R();
      if (q < 0.1 && ind > 0) ind--;
      if (q > 0.93) { LINEAS.push({ ind, fichas: [] }); continue; }
      const com = R() < 0.1, fichas = [];
      let n = com ? 1 : 1 + Math.floor(R() * 5);
      for (let k = 0; k < n; k++) { const tipo = com ? "com" : k === 0 && R() < 0.5 ? "clave" : R() < 0.18 ? "cad" : R() < 0.15 ? "num" : "id"; fichas.push({ tipo, largo: com ? 14 + Math.floor(R() * 24) : 2 + Math.floor(R() * 10) }); }
      LINEAS.push({ ind, fichas });
      if (R() < 0.22 && ind < 4) ind++;
    } }
  const totalChars = LINEAS.reduce((s, l) => s + l.ind * 2 + l.fichas.reduce((a, f) => a + f.largo + 1, 0) + 1, 0);
  const colFicha = { clave: UI.prim, id: UI.blanco, cad: UI.acen, num: UI.sec, com: UI.tenue };
  const CELDAS = []; for (let i = 0; i < 400; i++) CELDAS.push(R());

  // ---------------------------------------------------------------- dibujo de cada modo
  function ventana(c, x, y, w, h, s, titulo) {       // ventana genérica con barra de título y contenido de bloques
    c.save(); c.shadowColor = "rgba(0,0,0,0.35)"; c.shadowBlur = 30 * s; c.shadowOffsetY = 8 * s;
    relleno(c, UI.panel, x, y, w, h, 12 * s); c.restore();
    relleno(c, UI.barra, x, y, w, 34 * s, 12 * s); c.fillStyle = UI.barra; c.fillRect(x, y + 20 * s, w, 14 * s);
    [UI.rojo, UI.acen, UI.verde].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(x + 20 * s + i * 20 * s, y + 17 * s, 6 * s, 0, 7); c.fill(); });
    relleno(c, UI.tenue, x + w / 2 - 60 * s, y + 13 * s, 120 * s * (titulo || 1), 8 * s, 4 * s);
  }
  function lineasTexto(c, x, y, w, n, s, col, sem) {
    for (let i = 0; i < n; i++) { const L = w * (0.45 + 0.55 * CELDAS[(sem + i * 7) % 400]); relleno(c, col, x, y + i * 22 * s, L, 9 * s, 4.5 * s); }
  }
  function cursor(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s * 1.3, s * 1.3);
    c.fillStyle = "#ffffff"; c.strokeStyle = "#000000"; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 22); c.lineTo(6, 17); c.lineTo(10, 26); c.lineTo(13, 25); c.lineTo(9, 16); c.lineTo(16, 16); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  function fondoEscritorio(c, w, h, s) {
    const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, UI.prim); gr.addColorStop(0.55, hx(mezcla("primario", "oscuro", 0.55))); gr.addColorStop(1, UI.sec);
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.18; for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? UI.acen : UI.blanco; c.beginPath(); c.arc(w * (0.15 + 0.2 * i), h * (0.3 + 0.35 * CELDAS[i]), h * (0.25 + 0.2 * CELDAS[i + 9]), 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
  function barraTareas(c, w, h, s) {
    relleno(c, "rgba(20,22,28,0.55)", w * 0.3, h - 62 * s, w * 0.4, 50 * s, 16 * s);
    for (let i = 0; i < 7; i++) relleno(c, [UI.prim, UI.acen, UI.sec, UI.blanco, UI.verde, UI.prim, UI.tenue][i], w * 0.3 + 22 * s + i * (w * 0.4 - 44 * s) / 6.5, h - 52 * s, 30 * s, 30 * s, 8 * s);
  }
  const MODOS = {
    apagado(c, w, h) { c.fillStyle = "#000000"; c.fillRect(0, 0, w, h); },
    escritorio(c, w, h, t, s) {
      fondoEscritorio(c, w, h, s);
      ventana(c, w * 0.08, h * 0.1, w * 0.5, h * 0.55, s);
      lineasTexto(c, w * 0.08 + 30 * s, h * 0.1 + 60 * s, w * 0.42, 9, s, UI.tenue, 3);
      ventana(c, w * 0.4, h * 0.28, w * 0.48, h * 0.5, s, 0.7);
      const x0 = w * 0.4 + 24 * s, y0 = h * 0.28 + 54 * s;
      for (let i = 0; i < 6; i++) relleno(c, [UI.prim, UI.sec, UI.acen][i % 3], x0 + (i % 3) * (w * 0.145), y0 + Math.floor(i / 3) * h * 0.19, w * 0.13, h * 0.16, 8 * s);
      barraTareas(c, w, h, s);
      cursor(c, w * (0.55 + 0.18 * Math.sin(t * 0.7)), h * (0.5 + 0.15 * Math.sin(t * 0.53 + 1)), s);
    },
    codigo(c, w, h, t, s, A) {
      c.fillStyle = UI.edOsc; c.fillRect(0, 0, w, h);
      const sb = w * 0.15; c.fillStyle = UI.edPanel; c.fillRect(0, 0, sb, h);
      for (let i = 0; i < 18; i++) relleno(c, i === 4 ? UI.prim : UI.tenue, 20 * s + (i % 4 ? 16 * s : 0), 70 * s + i * 30 * s, sb * (0.35 + 0.4 * CELDAS[i + 40]), 9 * s, 4 * s);
      c.fillStyle = UI.edPanel; c.fillRect(sb, 0, w - sb, 44 * s);
      relleno(c, UI.edOsc, sb, 6 * s, 190 * s, 38 * s, 6 * s); relleno(c, UI.prim, sb, 40 * s, 190 * s, 4 * s, 0);
      relleno(c, UI.tenue, sb + 30 * s, 20 * s, 120 * s, 9 * s, 4 * s); relleno(c, UI.tenue, sb + 230 * s, 20 * s, 100 * s, 9 * s, 4 * s);
      const lh = 27 * s, cw = 11.5 * s, x0 = sb + 74 * s, y0 = 64 * s;
      const prog = A.progreso === null || A.progreso === undefined ? Math.max(0, (t - op.t0) * op.velocidad) / totalChars : clamp(A.progreso, 0, 1);
      let quedan = Math.floor(prog * totalChars), lineaAct = 0, colAct = 0;
      const vis = Math.floor((h - y0 - 40 * s) / lh);
      if (op.texto) {      // texto real (lo da quien usa la pieza)
        c.font = `${Math.round(19 * s)}px monospace`; c.textBaseline = "middle";
        const ls = op.texto; let n = 0; const filas = [];
        for (const L of ls) { if (quedan <= 0) break; const k = Math.min(L.length, quedan); filas.push(L.slice(0, k)); quedan -= k + 1; n++; }
        const off = Math.max(0, filas.length - vis);
        filas.slice(off).forEach((L, i) => { c.fillStyle = UI.tenue; c.fillText(String(off + i + 1), sb + 18 * s, y0 + i * lh); c.fillStyle = UI.blanco; c.fillText(L, x0, y0 + i * lh); });
        lineaAct = filas.length - 1 - off; colAct = (filas[filas.length - 1] || "").length; void n;
      } else {
        const mostrar = [];
        for (let i = 0; i < LINEAS.length && quedan > 0; i++) {
          const L = LINEAS[i]; let col = L.ind * 2; const piezas = [];
          quedan -= L.ind * 2;
          for (const f of L.fichas) { if (quedan <= 0) break; const k = Math.min(f.largo, quedan); piezas.push({ x: col, k, tipo: f.tipo }); col += k + 1; quedan -= f.largo + 1; }
          quedan -= 1; mostrar.push({ piezas, col });
        }
        const off = Math.max(0, mostrar.length - vis);
        mostrar.slice(off).forEach((L, i) => {
          const y = y0 + i * lh;
          relleno(c, UI.tenue, sb + 22 * s, y - 4 * s, 22 * s * (0.5 + 0.5 * (((off + i) % 7) / 7)), 8 * s, 4 * s);
          for (const p of L.piezas) relleno(c, colFicha[p.tipo], x0 + p.x * cw, y - 6 * s, Math.max(2, p.k * cw - 3 * s), 12 * s, 3 * s);
        });
        lineaAct = Math.max(0, mostrar.length - 1 - off); colAct = mostrar.length ? mostrar[mostrar.length - 1].col : 0;
      }
      c.fillStyle = "rgba(255,255,255,0.05)"; c.fillRect(sb, y0 + lineaAct * lh - lh / 2, w - sb, lh);
      if ((t * 1.8) % 1 < 0.55) { c.fillStyle = UI.blanco; c.fillRect(x0 + colAct * cw, y0 + lineaAct * lh - 12 * s, 2.5 * s, 24 * s); }
      // minimapa
      for (let i = 0; i < 60; i++) relleno(c, i % 9 === 0 ? UI.prim : UI.tenue, w - 90 * s, 60 * s + i * 9 * s, 60 * s * (0.2 + 0.8 * CELDAS[(i * 3) % 400]), 3 * s, 1);
      c.fillStyle = UI.prim; c.fillRect(0, h - 26 * s, w, 26 * s);
      relleno(c, UI.blanco, 20 * s, h - 18 * s, 140 * s, 9 * s, 4 * s); relleno(c, UI.blanco, w - 220 * s, h - 18 * s, 180 * s, 9 * s, 4 * s);
    },
    hoja(c, w, h, t, s, A) {
      const claro = hx(mezcla("claro", "claro", 0)), fondoH = hx(K.color("claro").multiplyScalar(0.97));
      c.fillStyle = fondoH; c.fillRect(0, 0, w, h);
      c.fillStyle = hx(mezcla("primario", "oscuro", 0.15)); c.fillRect(0, 0, w, 52 * s);
      for (let i = 0; i < 6; i++) relleno(c, "rgba(255,255,255,0.75)", 20 * s + i * 90 * s, 20 * s, 64 * s, 10 * s, 5 * s);
      c.fillStyle = hx(mezcla("claro", "neutro", 0.12)); c.fillRect(0, 52 * s, w, 56 * s);
      for (let i = 0; i < 16; i++) relleno(c, i % 5 === 0 ? UI.prim : hx(mezcla("neutro", "claro", 0.2)), 20 * s + i * 46 * s, 66 * s, 30 * s, 28 * s, 6 * s);
      c.fillStyle = hx(mezcla("claro", "neutro", 0.06)); c.fillRect(0, 108 * s, w, 34 * s);
      relleno(c, hx(mezcla("neutro", "claro", 0.3)), 70 * s, 120 * s, 300 * s, 9 * s, 4 * s);
      const y0 = 142 * s, rh = 30 * s, cwid = 150 * s, x0 = 52 * s, ncol = Math.ceil((w - x0) / cwid), nfil = Math.ceil((h - y0) / rh);
      c.fillStyle = hx(mezcla("claro", "neutro", 0.18)); c.fillRect(0, y0, w, rh); c.fillRect(0, y0, x0, h);
      const prog = A.progreso === null || A.progreso === undefined ? clamp((t - op.t0) / 6, 0, 1) : clamp(A.progreso, 0, 1);
      for (let j = 1; j < nfil; j++) for (let i = 0; i < ncol; i++) {
        const v = CELDAS[(i * 31 + j * 7) % 400], x = x0 + i * cwid, y = y0 + j * rh;
        if (j === 1) { relleno(c, UI.texto, x + 12 * s, y + 10 * s, cwid * 0.55, 10 * s, 5 * s); continue; }
        if (i === 0) { relleno(c, UI.tenue, x + 12 * s, y + 11 * s, cwid * (0.35 + 0.4 * v), 8 * s, 4 * s); continue; }
        if (i === ncol - 2 && j / nfil > prog) continue;
        if (v > 0.9) { c.fillStyle = hx(mezcla("claro", "primario", 0.22)); c.fillRect(x, y, cwid, rh); }
        relleno(c, i === ncol - 2 ? UI.prim : hx(mezcla("oscuro", "neutro", 0.4)), x + cwid - 14 * s - cwid * (0.2 + 0.4 * v), y + 11 * s, cwid * (0.2 + 0.4 * v), 8 * s, 4 * s);
      }
      c.strokeStyle = hx(mezcla("claro", "neutro", 0.3)); c.lineWidth = 1;
      for (let j = 0; j <= nfil; j++) { c.beginPath(); c.moveTo(0, y0 + j * rh + 0.5); c.lineTo(w, y0 + j * rh + 0.5); c.stroke(); }
      for (let i = 0; i <= ncol; i++) { c.beginPath(); c.moveTo(x0 + i * cwid + 0.5, y0); c.lineTo(x0 + i * cwid + 0.5, h); c.stroke(); }
      for (let i = 0; i < ncol; i++) relleno(c, UI.tenue, x0 + i * cwid + cwid / 2 - 6 * s, y0 + 10 * s, 12 * s, 10 * s, 3 * s);
      const fila = 2 + Math.floor(t * 1.2) % Math.max(1, nfil - 3), col = 1 + Math.floor(t * 0.4) % Math.max(1, ncol - 2);
      c.strokeStyle = UI.prim; c.lineWidth = 3 * s; c.strokeRect(x0 + col * cwid, y0 + fila * rh, cwid, rh);
      c.fillStyle = UI.prim; c.fillRect(x0 + (col + 1) * cwid - 4 * s, y0 + (fila + 1) * rh - 4 * s, 8 * s, 8 * s);
      void claro;
    },
    grafico(c, w, h, t, s, A) {
      c.fillStyle = UI.fondo; c.fillRect(0, 0, w, h);
      const prog = A.progreso === null || A.progreso === undefined ? clamp((t - op.t0) / 3, 0, 1) : clamp(A.progreso, 0, 1);
      const pad = 30 * s, kw = (w - pad * 5) / 4;
      for (let i = 0; i < 4; i++) {
        const x = pad + i * (kw + pad); relleno(c, UI.panel, x, pad, kw, 120 * s, 14 * s);
        relleno(c, UI.tenue, x + 20 * s, pad + 22 * s, kw * 0.4, 9 * s, 4 * s);
        relleno(c, [UI.prim, UI.sec, UI.acen, UI.verde][i], x + 20 * s, pad + 50 * s, kw * (0.3 + 0.3 * CELDAS[i]) * (0.4 + 0.6 * prog), 26 * s, 6 * s);
        c.strokeStyle = [UI.prim, UI.sec, UI.acen, UI.verde][i]; c.lineWidth = 3 * s; c.beginPath();
        for (let k = 0; k <= 12; k++) { const xx = x + kw * 0.55 + k * kw * 0.035, yy = pad + 95 * s - 30 * s * CELDAS[(i * 13 + k) % 400]; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
      }
      const gx = pad, gy = pad * 2 + 120 * s, gw = w * 0.62, gh = h - gy - pad;
      relleno(c, UI.panel, gx, gy, gw, gh, 14 * s);
      c.strokeStyle = UI.linea; c.lineWidth = 1.5;
      for (let k = 1; k < 6; k++) { const y = gy + 50 * s + (gh - 90 * s) * k / 6; c.beginPath(); c.moveTo(gx + 50 * s, y); c.lineTo(gx + gw - 30 * s, y); c.stroke(); }
      const serie = (sem, col, base) => {
        const n = 40, x0 = gx + 50 * s, x1 = gx + gw - 30 * s, yb = gy + gh - 40 * s, alto = gh - 110 * s;
        const pts = []; let v = base;
        for (let k = 0; k <= n; k++) { v = clamp(v + (CELDAS[(sem + k * 5) % 400] - 0.42) * 0.12, 0.05, 0.95); pts.push([x0 + (x1 - x0) * k / n, yb - v * alto]); }
        const m = Math.max(1, Math.floor(prog * n));
        const gr = c.createLinearGradient(0, yb - alto, 0, yb); gr.addColorStop(0, col + "66"); gr.addColorStop(1, col + "00");
        c.fillStyle = gr; c.beginPath(); c.moveTo(pts[0][0], yb); for (let k = 0; k <= m; k++) c.lineTo(pts[k][0], pts[k][1]); c.lineTo(pts[m][0], yb); c.closePath(); c.fill();
        c.strokeStyle = col; c.lineWidth = 4 * s; c.lineJoin = "round"; c.beginPath(); for (let k = 0; k <= m; k++) k ? c.lineTo(pts[k][0], pts[k][1]) : c.moveTo(pts[k][0], pts[k][1]); c.stroke();
        c.fillStyle = col; c.beginPath(); c.arc(pts[m][0], pts[m][1], 7 * s, 0, 7); c.fill();
      };
      serie(11, UI.prim, 0.35); serie(57, UI.sec, 0.55);
      const bx = gx + gw + pad, bw = w - bx - pad;
      relleno(c, UI.panel, bx, gy, bw, gh, 14 * s);
      for (let k = 0; k < 7; k++) { const v = (0.25 + 0.7 * CELDAS[k * 11]) * prog, y = gy + 50 * s + k * (gh - 80 * s) / 7; relleno(c, UI.tenue, bx + 20 * s, y + 6 * s, 50 * s, 8 * s, 4 * s); relleno(c, k === 2 ? UI.acen : UI.prim, bx + 90 * s, y, (bw - 120 * s) * v, 20 * s, 6 * s); }
    },
    navegador(c, w, h, t, s, A) {
      const fondo = hx(K.color("claro").multiplyScalar(0.98));
      c.fillStyle = fondo; c.fillRect(0, 0, w, h);
      const top = 96 * s, scroll = ((t - op.t0) * 26 * s + (A.desplazamiento || 0) * s);
      c.save(); c.beginPath(); c.rect(0, top, w, h - top); c.clip(); c.translate(0, -clamp(scroll, 0, h * 0.9));
      c.fillStyle = fondo; c.fillRect(0, top, w, h * 2);
      relleno(c, UI.prim, 60 * s, top + 26 * s, 40 * s, 40 * s, 10 * s);
      for (let i = 0; i < 5; i++) relleno(c, hx(mezcla("neutro", "oscuro", 0.2)), w * 0.45 + i * 110 * s, top + 40 * s, 76 * s, 10 * s, 5 * s);
      const hy = top + 92 * s, hh = h * 0.48;
      const gr = c.createLinearGradient(0, hy, w, hy + hh); gr.addColorStop(0, UI.prim); gr.addColorStop(1, UI.sec); relleno(c, gr, 40 * s, hy, w - 80 * s, hh, 22 * s);
      relleno(c, "rgba(255,255,255,0.92)", 100 * s, hy + hh * 0.28, w * 0.42, 34 * s, 10 * s);
      relleno(c, "rgba(255,255,255,0.92)", 100 * s, hy + hh * 0.28 + 50 * s, w * 0.3, 34 * s, 10 * s);
      lineasTexto(c, 100 * s, hy + hh * 0.28 + 120 * s, w * 0.35, 3, s, "rgba(255,255,255,0.6)", 21);
      relleno(c, UI.acen, 100 * s, hy + hh * 0.75, 170 * s, 46 * s, 23 * s);
      relleno(c, "rgba(255,255,255,0.22)", w * 0.6, hy + hh * 0.15, w * 0.3, hh * 0.7, 18 * s);
      const cy = hy + hh + 40 * s, cw2 = (w - 80 * s - 2 * 30 * s) / 3;
      for (let i = 0; i < 6; i++) {
        const x = 40 * s + (i % 3) * (cw2 + 30 * s), y = cy + Math.floor(i / 3) * (h * 0.42);
        c.save(); c.shadowColor = "rgba(0,0,0,0.12)"; c.shadowBlur = 18 * s; relleno(c, hx(K.color("claro")), x, y, cw2, h * 0.38, 14 * s); c.restore();
        relleno(c, [UI.acen, UI.prim, UI.sec][i % 3], x, y, cw2, h * 0.19, 14 * s); c.fillStyle = hx(K.color("claro")); c.fillRect(x, y + h * 0.17, cw2, h * 0.02);
        lineasTexto(c, x + 20 * s, y + h * 0.22, cw2 - 40 * s, 3, s, hx(mezcla("neutro", "claro", 0.15)), i * 5);
      }
      c.restore();
      c.fillStyle = hx(mezcla("claro", "neutro", 0.16)); c.fillRect(0, 0, w, top);
      relleno(c, fondo, 90 * s, 10 * s, 260 * s, 38 * s, 10 * s); relleno(c, UI.tenue, 112 * s, 24 * s, 150 * s, 9 * s, 4 * s);
      relleno(c, hx(mezcla("claro", "neutro", 0.3)), 370 * s, 16 * s, 220 * s, 26 * s, 10 * s);
      [UI.rojo, UI.acen, UI.verde].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(24 * s + i * 20 * s, 28 * s, 6 * s, 0, 7); c.fill(); });
      relleno(c, fondo, 140 * s, 56 * s, w - 280 * s, 32 * s, 16 * s);
      c.fillStyle = UI.verde; c.beginPath(); c.arc(162 * s, 72 * s, 7 * s, 0, 7); c.fill();
      relleno(c, UI.tenue, 182 * s, 68 * s, 340 * s, 9 * s, 4 * s);
      for (let i = 0; i < 3; i++) { c.fillStyle = UI.tenue; c.beginPath(); c.arc(30 * s + i * 34 * s, 72 * s, 9 * s, 0, 7); c.fill(); }
    },
    videollamada(c, w, h, t, s) {
      c.fillStyle = hx(mezcla("oscuro", "primario", 0.05).multiplyScalar(0.8)); c.fillRect(0, 0, w, h);
      const pad = 14 * s, bh = 80 * s, tw = (w - pad * 3) / 2, th = (h - bh - pad * 3) / 2;
      const habla = Math.floor((t + 3) / 2.6) % 4;
      for (let i = 0; i < 4; i++) {
        const x = pad + (i % 2) * (tw + pad), y = pad + Math.floor(i / 2) * (th + pad);
        const fondoT = hx(mezcla(["primario", "secundario", "neutro", "acento"][i], "oscuro", 0.55));
        relleno(c, fondoT, x, y, tw, th, 14 * s);
        c.save(); rr(c, x, y, tw, th, 14 * s); c.clip();
        const cx = x + tw / 2 + Math.sin(t * 0.8 + i) * 6 * s, cy = y + th * 0.52 + Math.sin(t * 1.1 + i * 2) * 3 * s, rH = th * 0.17;
        c.fillStyle = UI.ropa[(i * 3 + 1) % UI.ropa.length]; c.beginPath(); c.ellipse(cx, cy + rH * 2.6, rH * 2.1, rH * 1.5, 0, Math.PI, 0); c.fill(); c.fillRect(cx - rH * 2.1, cy + rH * 2.6, rH * 4.2, th);
        c.fillStyle = UI.piel[(i * 2 + 1) % UI.piel.length]; c.fillRect(cx - rH * 0.35, cy + rH * 0.6, rH * 0.7, rH * 0.9);
        c.beginPath(); c.ellipse(cx, cy, rH * 0.85, rH, 0, 0, 7); c.fill();
        c.fillStyle = hx(new THREE.Color(K.tema.paleta.pelo ? K.tema.paleta.pelo[i % K.tema.paleta.pelo.length] : "#333")); c.beginPath(); c.ellipse(cx, cy - rH * 0.35, rH * 0.9, rH * 0.7, 0, Math.PI, 0); c.fill();
        c.restore();
        relleno(c, "rgba(0,0,0,0.45)", x + 14 * s, y + th - 40 * s, 150 * s, 26 * s, 8 * s); relleno(c, "rgba(255,255,255,0.8)", x + 26 * s, y + th - 31 * s, 110 * s, 8 * s, 4 * s);
        if (i === habla) { c.strokeStyle = UI.acen; c.lineWidth = (4 + 2 * Math.abs(Math.sin(t * 9))) * s; rr(c, x + 2 * s, y + 2 * s, tw - 4 * s, th - 4 * s, 13 * s); c.stroke(); }
      }
      const by = h - bh + 8 * s;
      for (let i = 0; i < 5; i++) { const x = w / 2 + (i - 2) * 78 * s; c.fillStyle = i === 4 ? UI.rojo : hx(mezcla("oscuro", "claro", 0.18)); if (i === 4) relleno(c, UI.rojo, x - 36 * s, by + 8 * s, 72 * s, 46 * s, 23 * s); else { c.beginPath(); c.arc(x, by + 31 * s, 26 * s, 0, 7); c.fill(); } }
    },
    carga(c, w, h, t, s, A) {
      c.fillStyle = UI.edOsc; c.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h * 0.44, r = h * 0.09;
      c.lineCap = "round"; c.strokeStyle = "rgba(255,255,255,0.08)"; c.lineWidth = 12 * s; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
      const a = (t - op.t0) * 5.2; c.strokeStyle = UI.prim; c.beginPath(); c.arc(cx, cy, r, a, a + 1.6 + 0.8 * Math.sin(t * 3)); c.stroke();
      const prog = A.progreso === null || A.progreso === undefined ? clamp((t - op.t0) / 5, 0, 1) : clamp(A.progreso, 0, 1);
      relleno(c, "rgba(255,255,255,0.1)", w * 0.3, h * 0.66, w * 0.4, 12 * s, 6 * s); relleno(c, UI.prim, w * 0.3, h * 0.66, w * 0.4 * prog, 12 * s, 6 * s);
      relleno(c, UI.tenue, w * 0.42, h * 0.72, w * 0.16, 10 * s, 5 * s);
    },
    error(c, w, h, t, s) {
      MODOS.escritorio(c, w, h, t, s);
      c.fillStyle = "rgba(0,0,0,0.55)"; c.fillRect(0, 0, w, h);
      const dw = w * 0.42, dh = h * 0.42, x = (w - dw) / 2, y = (h - dh) / 2 - h * 0.03, sac = 1 + 0.015 * Math.max(0, Math.sin((t - op.t0) * 40)) * Math.exp(-Math.max(0, t - op.t0) * 3);
      c.save(); c.translate(w / 2, h / 2); c.scale(sac, sac); c.translate(-w / 2, -h / 2);
      c.shadowColor = "rgba(0,0,0,0.5)"; c.shadowBlur = 40 * s; relleno(c, hx(K.color("claro")), x, y, dw, dh, 16 * s); c.shadowBlur = 0;
      relleno(c, UI.rojo, x, y, dw, 54 * s, 16 * s); c.fillStyle = UI.rojo; c.fillRect(x, y + 30 * s, dw, 24 * s);
      const tx = x + dw * 0.17, ty = y + dh * 0.52, tr = dh * 0.17;
      c.fillStyle = UI.acen; c.beginPath(); c.moveTo(tx, ty - tr); c.lineTo(tx + tr * 1.1, ty + tr * 0.85); c.lineTo(tx - tr * 1.1, ty + tr * 0.85); c.closePath(); c.fill();
      c.fillStyle = UI.negro; c.fillRect(tx - 4 * s, ty - tr * 0.45, 8 * s, tr * 0.8); c.beginPath(); c.arc(tx, ty + tr * 0.55, 5 * s, 0, 7); c.fill();
      lineasTexto(c, x + dw * 0.33, y + dh * 0.36, dw * 0.55, 4, s, hx(mezcla("oscuro", "neutro", 0.3)), 50);
      relleno(c, hx(mezcla("claro", "neutro", 0.3)), x + dw - 290 * s, y + dh - 66 * s, 120 * s, 42 * s, 10 * s);
      relleno(c, UI.rojo, x + dw - 154 * s, y + dh - 66 * s, 120 * s, 42 * s, 10 * s);
      c.restore();
    },
    terminal(c, w, h, t, s, A) {
      c.fillStyle = hx(K.color("oscuro").multiplyScalar(0.45)); c.fillRect(0, 0, w, h);
      c.fillStyle = hx(K.color("oscuro").multiplyScalar(0.9)); c.fillRect(0, 0, w, 40 * s);
      [UI.rojo, UI.acen, UI.verde].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(24 * s + i * 22 * s, 20 * s, 7 * s, 0, 7); c.fill(); });
      const lh = 26 * s, cw = 11.5 * s, x0 = 24 * s, y0 = 70 * s, vis = Math.floor((h - y0 - 20 * s) / lh);
      const prog = A.progreso === null || A.progreso === undefined ? Math.max(0, (t - op.t0) * op.velocidad * 1.6) : clamp(A.progreso, 0, 1) * 4000;
      let quedan = Math.floor(prog);
      const filas = [];
      if (op.texto) {
        for (const L of op.texto) { if (quedan <= 0) break; filas.push({ txt: L.slice(0, Math.min(L.length, quedan)) }); quedan -= L.length + 1; }
        c.font = `${Math.round(19 * s)}px monospace`; c.textBaseline = "middle";
      } else {
        for (let i = 0; i < 300 && quedan > 0; i++) {
          const prompt = i % 6 === 0, n = prompt ? 18 + Math.floor(CELDAS[i % 400] * 30) : 10 + Math.floor(CELDAS[(i * 7) % 400] * 70);
          filas.push({ prompt, k: Math.min(n, quedan), n }); quedan -= n + (prompt ? 12 : 1);
        }
      }
      const off = Math.max(0, filas.length - vis);
      filas.slice(off).forEach((f, i) => {
        const y = y0 + i * lh;
        if (f.txt !== undefined) { c.fillStyle = UI.verde; c.fillText(f.txt, x0, y); return; }
        let x = x0;
        if (f.prompt) { relleno(c, UI.prim, x, y - 6 * s, 8 * cw, 12 * s, 2 * s); x += 9 * cw; relleno(c, UI.acen, x, y - 6 * s, 2 * cw, 12 * s, 2 * s); x += 3 * cw; }
        let k = f.k, j = 0;
        while (k > 0) { const L = Math.min(k, 2 + Math.floor(CELDAS[(i + off + j * 13) % 400] * 9)); relleno(c, f.prompt ? UI.blanco : UI.verde, x, y - 6 * s, L * cw - 3 * s, 12 * s, 2 * s); x += (L + 1) * cw; k -= L + 1; j++; }
      });
      const ult = filas.length ? Math.min(filas.length - off - 1, vis - 1) : 0;
      if ((t * 1.8) % 1 < 0.55) { c.fillStyle = UI.verde; c.fillRect(x0 + 2 * cw + (filas.length ? 0 : 0), y0 + (ult + (filas.length ? 1 : 0)) * lh - 11 * s, cw, 22 * s); }
    },
  };

  // ---------------------------------------------------------------- pantalla (lienzo redibujado en cada cuadro por la pieza)
  function crearPantalla(ancho, alto, padre) {
    const RW = Math.round(clamp(op.resolucion || 1600, 400, 2400)), RH = Math.round(RW * alto / ancho);
    const tx = V.textura(RW, RH, (c, w, h) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); });
    tx.anisotropy = 8;
    const cv = tx.userData && tx.userData.canvas ? tx.userData.canvas : tx.image;
    const mat = new THREE.MeshBasicMaterial({ map: tx, toneMapped: true });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), mat); padre.add(m);
    const vid = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), mVidrio); vid.position.z = 0.0008; vid.renderOrder = 2; padre.add(vid);
    const muestra = document.createElement("canvas"); muestra.width = 8; muestra.height = 5;
    return { malla: m, tx, cv, ctx: cv.getContext("2d"), mat, RW, RH, muestra, mctx: muestra.getContext("2d", { willReadFrequently: true }) };
  }

  // ---------------------------------------------------------------- teclado (teclas instanciadas que bajan)
  function teclado(padre, o) {        // o: {ancho, fondo, x, y, z, filas, numerico, tecla}
    const tk = o.tecla, paso = tk * 1.18, geo = V.caja(tk, o.alto || 0.004, tk, { radio: tk * 0.14, segmentos: 2 }).geometry;
    const pos = [];
    const filas = o.filas || [[14, 1], [14, 1], [13, 1], [12, 1], [12, 1]];
    let z = -o.fondo / 2 + paso * 0.6;
    const anchoUtil = o.anchoTeclas;
    filas.forEach((f, fi) => {
      const n = f[0], esc = f[1];
      const w = (anchoUtil - (n - 1) * (paso - tk)) / n;
      for (let i = 0; i < n; i++) {
        let ww = w;
        if (fi === filas.length - 1 && i === Math.floor(n / 2)) ww = w * 5.2;
        pos.push({ x: -anchoUtil / 2 + i * (w + paso - tk) + w / 2, z: z, sx: w / tk, sz: esc });
      }
      z += paso * (esc === 1 ? 1 : esc);
    });
    // fila inferior: barra espaciadora en el centro (las demás se reparten)
    const ult = filas.length - 1, nU = filas[ult][0];
    const idx0 = pos.length - nU, anchoBarra = anchoUtil * 0.38, resto = (anchoUtil - anchoBarra - (nU - 1) * (paso - tk)) / (nU - 1);
    let x = -anchoUtil / 2;
    for (let i = 0; i < nU; i++) { const ww = i === Math.floor(nU / 2) ? anchoBarra : resto; pos[idx0 + i].x = x + ww / 2; pos[idx0 + i].sx = ww / tk; x += ww + paso - tk; }
    if (o.numerico) { for (let fi = 0; fi < 5; fi++) for (let i = 0; i < 4; i++) pos.push({ x: anchoUtil / 2 + paso * 0.9 + i * paso, z: -o.fondo / 2 + paso * 0.6 + fi * paso, sx: 1, sz: 1 }); }
    const im = new THREE.InstancedMesh(geo, mTecla, pos.length); im.castShadow = true; im.receiveShadow = true;
    im.position.set(o.x || 0, o.y, o.z || 0); padre.add(im);
    const M4 = new THREE.Matrix4(), P3 = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
    const fijar = (i, baja) => { const p = pos[i]; P3.set(p.x, -baja, p.z); S.set(p.sx, 1, p.sz); M4.compose(P3, Q, S); im.setMatrixAt(i, M4); };
    for (let i = 0; i < pos.length; i++) fijar(i, 0);
    im.instanceMatrix.needsUpdate = true;
    let ultimo = -1;
    const actualizar = (t, k) => {
      const n = Math.floor(t * 13), clave = k > 0.001 ? n * 7 + Math.round(k * 20) : -2;
      if (clave === ultimo) return; ultimo = clave;
      for (let i = 0; i < pos.length; i++) { const h = K.hash(n * 131 + i, op.semilla + 17), barra = pos[i].sx > 3; const baja = k > 0.001 && (h < 0.06 || (barra && K.hash(n, op.semilla + 5) < 0.25)) ? (o.recorrido || 0.0014) * clamp(k, 0, 1) : 0; fijar(i, baja); }
      im.instanceMatrix.needsUpdate = true;
    };
    return { im, actualizar, n: pos.length };
  }

  // ---------------------------------------------------------------- construcción por variante
  let pantalla = null, tapaG = null, teclasL = [], raton = null, torre = null, monitor = null, rgbMats = [], pantallaCentro = () => [0, 0, 0];
  let anchoT = 0.32, fondoT = 0.22, altoT = 0.22, tecladoInfo = null, ratonPos = null;
  const pulg = op.pulgadas || (VAR === "portatil" ? 14 : 24);

  if (VAR === "portatil") {
    const diag = pulg * 0.0254, sw = diag * 0.848, sh = diag * 0.53;          // 16:10
    const W = sw + 0.026, D = sh + 0.035, hb = 0.016, tl = 0.0065;
    anchoT = W; fondoT = D;
    const base = caja(W, hb, D, mCarc, 0.006); base.position.y = hb / 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = cil(0.006, 0.006, 0.0025, mGoma, 12); p.position.set(sx * (W / 2 - 0.03), 0.0005, sz * (D / 2 - 0.03)); p.scale.y = 1; }
    base.position.y = hb / 2 + 0.0012;
    const yTop = hb + 0.0012;
    const pozo = caja(W - 0.036, 0.002, D * 0.46, mNegro, 0.003); pozo.position.set(0, yTop - 0.0008, -D * 0.12);
    const tec = teclado(g, { anchoTeclas: W - 0.05, fondo: D * 0.44, tecla: (W - 0.05) / 14 * 0.86, y: yTop + 0.0009, z: -D * 0.12, alto: 0.0022, recorrido: 0.0011,
      filas: [[14, 0.55], [14, 1], [14, 1], [13, 1], [12, 1], [10, 1]] });
    teclasL.push(tec);
    tecladoInfo = { centro: [0, yTop, -D * 0.12], ancho: W - 0.05, fondo: D * 0.44 };
    const tp = caja(W * 0.36, 0.0012, D * 0.27, K.mat("plastico", op.color === "metal" ? K.color("metal").multiplyScalar(0.92) : tono(op.color).multiplyScalar(0.92), { roughness: 0.25 }), 0.006);
    tp.position.set(0, yTop - 0.0003, D * 0.3);
    for (const s of [-1, 1]) { const al = caja(0.05, 0.0008, D * 0.2, mNegro, 0.0006); al.position.set(s * (W / 2 - 0.045), yTop - 0.0002, -D * 0.12); }
    const bis = cil(0.006, 0.006, W * 0.7, mNegro, 16); bis.rotation.z = Math.PI / 2; bis.position.set(0, hb - 0.002, -D / 2 + 0.006);
    tapaG = new THREE.Group(); tapaG.position.set(0, yTop, -D / 2 + 0.004); g.add(tapaG);
    const tapa = caja(W, D - 0.004, tl, mCarc, 0.005, tapaG); tapa.position.set(0, (D - 0.004) / 2, -tl / 2);
    const marco = caja(W - 0.004, D - 0.008, 0.001, mMarco, 0.004, tapaG); marco.position.set(0, (D - 0.004) / 2, 0.0002);
    const sg = new THREE.Group(); sg.position.set(0, (D - 0.004) / 2 + 0.003, 0.0011); tapaG.add(sg);
    pantalla = crearPantalla(sw, sh, sg);
    const cam = cil(0.0018, 0.0018, 0.001, K.mat("vidrio", "vidrio"), 10, tapaG); cam.rotation.x = Math.PI / 2; cam.position.set(0, D - 0.011, 0.0012);
    pantallaCentro = () => { tapaG.updateMatrix(); sg.updateMatrix(); const v = new THREE.Vector3().applyMatrix4(sg.matrix).applyMatrix4(tapaG.matrix); return [v.x, v.y, v.z]; };
    altoT = D;
  } else {
    // monitor (escritorio) o todo en uno
    const aio = VAR === "todo_en_uno", diag = pulg * 0.0254, sw = diag * 0.8716, sh = diag * 0.4903;   // 16:9
    const bez = aio ? 0.01 : 0.007, barb = aio ? 0.05 : 0.016, Wm = sw + 2 * bez, Hm = sh + bez + barb, Dm = aio ? 0.012 : 0.018;
    const yBase = aio ? 0.075 : 0.11;
    monitor = new THREE.Group(); monitor.position.set(0, yBase, 0.0); g.add(monitor);
    const cuerpo = caja(Wm, Hm, Dm, aio ? mCarc : mNegro, 0.006, monitor); cuerpo.position.set(0, Hm / 2, 0);
    const frente = caja(Wm - 0.002, Hm - 0.002, 0.001, mMarco, 0.005, monitor); frente.position.set(0, Hm / 2, Dm / 2);
    if (aio) { const barbilla = caja(Wm - 0.002, barb, 0.0012, mCarc, 0.004, monitor); barbilla.position.set(0, barb / 2 + 0.001, Dm / 2 + 0.0002); }
    if (!aio) { const lomo = caja(Wm * 0.55, Hm * 0.55, 0.035, mNegro, 0.01, monitor); lomo.position.set(0, Hm * 0.5, -Dm / 2 - 0.012); }
    const sg = new THREE.Group(); sg.position.set(0, barb + sh / 2, Dm / 2 + 0.0008); monitor.add(sg);
    pantalla = crearPantalla(sw, sh, sg);
    const mPie = aio ? mCarc : K.mat("metal", K.color("oscuro").multiplyScalar(1.6), { roughness: 0.4, metalness: 0.7 });
    if (aio) {
      const brazo = caja(0.16, 0.24, 0.012, mPie, 0.004); brazo.position.set(0, 0.11, -0.09); brazo.rotation.x = -0.32;
      const pie = caja(0.2, 0.008, 0.19, mPie, 0.004); pie.position.set(0, 0.004, -0.06);
    } else {
      const cuello = caja(0.06, yBase + Hm * 0.45, 0.03, mPie, 0.008); cuello.position.set(0, (yBase + Hm * 0.45) / 2, -Dm / 2 - 0.045);
      const pie = caja(0.25, 0.012, 0.2, mPie, 0.006); pie.position.set(0, 0.006, -0.04);
    }
    pantallaCentro = () => [0, yBase + barb + sh / 2, Dm / 2 + 0.001];
    anchoT = Wm; fondoT = 0.2; altoT = yBase + Hm;
    if (op.teclado !== false) {
      const tw = aio ? 0.42 : 0.44, td = aio ? 0.12 : 0.14, zt = 0.32;
      const tg = new THREE.Group(); tg.position.set(-0.03, 0, zt); g.add(tg);
      const cuerpoT = caja(tw, aio ? 0.009 : 0.022, td, aio ? mCarc : mNegro, aio ? 0.004 : 0.006, tg); cuerpoT.position.y = (aio ? 0.009 : 0.022) / 2;
      if (!aio) cuerpoT.rotation.x = 0.06;
      const yK = aio ? 0.009 : 0.022;
      const ancho = tw * (op.rgb || !aio ? 0.74 : 0.95);
      const tec = teclado(tg, { anchoTeclas: ancho, fondo: td * 0.86, tecla: ancho / 15 * 0.86, y: yK + 0.002, x: !aio ? -tw * 0.1 : 0, alto: aio ? 0.0025 : 0.007, recorrido: aio ? 0.0012 : 0.003,
        filas: [[15, 0.7], [15, 1], [14, 1], [13, 1], [12, 1], [9, 1]], numerico: !aio });
      if (!aio) tec.im.rotation.x = 0.06;
      teclasL.push(tec);
      if (op.rgb) { const mR = K.mat("emisivo", "primario", { unico: true, brillo: 1.2 }); rgbMats.push(mR); const pl = caja(tw - 0.02, 0.001, td - 0.02, mR, 0.003, tg); pl.position.y = yK + 0.0008; if (!aio) pl.rotation.x = 0.06; }
      tecladoInfo = { centro: [-0.03, yK, zt], ancho: tw, fondo: td };
    }
    if (op.raton !== false) {
      const geo = new THREE.SphereGeometry(1, K.segmentos(28), K.segmentos(18)); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.15); p.setZ(i, p.getZ(i) * (p.getZ(i) > 0 ? 1 : 1.1)); }
      geo.computeVertexNormals();
      raton = K.malla(geo, aio ? mCarc : mNegro); raton.scale.set(0.031, 0.019, 0.058); raton.position.set(0.3, 0.003, 0.33); g.add(raton);
      const ranura = caja(0.0015, 0.002, 0.03, mGoma, 0.0005); ranura.position.set(0.3, 0.021, 0.31);
      if (!aio) { const rueda = cil(0.004, 0.004, 0.004, mGoma, 12); rueda.rotation.z = Math.PI / 2; rueda.position.set(0.3, 0.021, 0.31); }
      ratonPos = [0.3, 0.02, 0.33];
    }
    if (op.torre && VAR === "escritorio") {
      const T = new THREE.Group(); T.position.set(-0.46, 0, -0.02); g.add(T); torre = T;
      const tw = 0.2, th = 0.44, td = 0.42;
      const cuerpoT = caja(tw, th, td, mNegro, 0.01, T); cuerpoT.position.y = th / 2 + 0.012;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = cil(0.012, 0.012, 0.012, mGoma, 10, T); p.position.set(sx * (tw / 2 - 0.03), 0.006, sz * (td / 2 - 0.04)); }
      const vidL = new THREE.Mesh(new THREE.PlaneGeometry(td - 0.04, th - 0.04), K.mat("vidrio", "vidrio", { transparent: true, opacity: 0.35, roughness: 0.05 })); vidL.rotation.y = Math.PI / 2; vidL.position.set(tw / 2 + 0.001, th / 2 + 0.012, 0); vidL.renderOrder = 2; T.add(vidL);
      const frenteT = caja(tw - 0.01, th - 0.02, 0.006, mMarco, 0.006, T); frenteT.position.set(0, th / 2 + 0.012, td / 2 + 0.001);
      const mRgbA = K.mat("emisivo", "primario", { unico: true, brillo: op.rgb ? 2 : 0.2 }), mRgbB = K.mat("emisivo", "secundario", { unico: true, brillo: op.rgb ? 2 : 0.2 });
      rgbMats.push(mRgbA, mRgbB);
      const tira = caja(0.006, th - 0.08, 0.002, mRgbA, 0.002, T); tira.position.set(-tw / 2 + 0.03, th / 2 + 0.012, td / 2 + 0.005);
      for (let i = 0; i < 3; i++) {             // ventiladores tras el vidrio lateral
        const aro = K.malla(new THREE.TorusGeometry(0.052, 0.005, 6, K.segmentos(32)), i % 2 ? mRgbB : mRgbA, false); aro.rotation.y = Math.PI / 2; aro.position.set(tw / 2 - 0.03, 0.1 + i * 0.13, td / 2 - 0.08); T.add(aro);
        const asp = cil(0.045, 0.045, 0.006, mNegro, 24, T); asp.rotation.z = Math.PI / 2; asp.position.set(tw / 2 - 0.035, 0.1 + i * 0.13, td / 2 - 0.08);
      }
      const placa = caja(0.006, th * 0.6, td * 0.6, K.mat("plastico", K.color("oscuro").lerp(K.color("primario"), 0.15), { roughness: 0.5 }), 0.002, T); placa.position.set(-tw / 2 + 0.02, th * 0.55, -0.02);
      const gpu = caja(0.09, 0.03, td * 0.62, mNegro, 0.004, T); gpu.position.set(-0.01, th * 0.38, -0.02);
      const gpuL = caja(0.002, 0.008, td * 0.5, mRgbB, 0.001, T); gpuL.position.set(0.036, th * 0.38 + 0.012, -0.02);
      const luzT = new THREE.PointLight(K.color("primario"), 0, 0.6, 2); luzT.position.set(0, th / 2, 0); T.add(luzT); luzT.userData.rgb = true; rgbMats.push(luzT);
    }
  }

  // luz de la pantalla (foco blando hacia +z de la pantalla)
  let luz = null;
  const luzG = new THREE.Group(); (tapaG ? tapaG : monitor || g).add(luzG);
  if (op.luz !== false) {
    luz = new THREE.SpotLight(0xffffff, 0, 3.2, 72 * G, 1, 2);
    const tgt = new THREE.Object3D(); luzG.add(luz, tgt); luz.target = tgt;
  }
  const colorMedio = new THREE.Color(0, 0, 0);

  // ---------------------------------------------------------------- api
  const api = { encendido: op.encendido, brillo: op.brillo, tapa: op.tapa, tecleo: 0, progreso: null, modo: MODOS[op.modo] ? op.modo : "escritorio", desplazamiento: 0 };
  let propio = null;
  api.dibujar = (fn) => { propio = fn; api.modo = "propio"; return api; };
  api.luz = luz; api.colorMedio = colorMedio;
  K.alCuadro((t) => {
    // tapa
    if (tapaG) tapaG.rotation.x = (90 - clamp(api.tapa, 0, 135)) * G;
    // contenido
    const P = pantalla, c = P.ctx, w = P.RW, h = P.RH, s = w / 1600;
    const enc = clamp(api.encendido, 0, 1), cerrada = tapaG && api.tapa < 8;
    c.save();
    if (enc <= 0.001 || api.modo === "apagado" || cerrada) MODOS.apagado(c, w, h);
    else if (api.modo === "propio" && propio) { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); propio(c, w, h, t, api); }
    else (MODOS[api.modo] || MODOS.escritorio)(c, w, h, t, s, api);
    c.restore();
    P.tx.needsUpdate = true;
    const k = enc * Math.max(0, api.brillo) * (cerrada ? 0 : 1);
    P.mat.color.setScalar(1.08 * k * (K.tema.brillo / 2.2) * (enc < 1 ? 0.6 + 0.4 * enc : 1));
    // color medio → luz
    P.mctx.drawImage(P.cv, 0, 0, 8, 5);
    const d = P.mctx.getImageData(0, 0, 8, 5).data; let r = 0, gg = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
    const n = d.length / 4; colorMedio.setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace);
    if (luz) {
      const L = lum(colorMedio);
      luz.color.copy(colorMedio).multiplyScalar(1 / Math.max(0.05, Math.max(colorMedio.r, colorMedio.g, colorMedio.b)));
      luz.intensity = (VAR === "portatil" ? 1.6 : 2) * k * (0.35 + 1.6 * L); luz.visible = luz.intensity > 0.001;
      const pc = pantallaCentro();
      if (tapaG) { luz.position.set(0, (fondoT - 0.004) / 2 + 0.003, 0.03); luz.target.position.set(0, (fondoT - 0.004) / 2, 1); luzG.position.set(0, 0, 0); }
      else { luz.position.set(pc[0], pc[1] - (monitor ? monitor.position.y : 0), pc[2] + 0.03); luz.target.position.set(pc[0], pc[1] - (monitor ? monitor.position.y : 0) - 0.15, pc[2] + 1); }
    }
    // teclado y luces de color
    for (const tk of teclasL) tk.actualizar(t, cerrada ? 0 : api.tecleo);
    rgbMats.forEach((m, i) => {
      const u = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 2.1);
      const col = K.color(i % 2 ? "secundario" : "primario").lerp(K.color("acento"), u * 0.6);
      if (m.isLight) { m.color.copy(col); m.intensity = op.rgb ? 0.25 * enc : 0; }
      else { m.emissive.copy(col); m.emissiveIntensity = (op.rgb ? 1.6 : 0.15) * enc * (K.tema.brillo / 2.2); }
    });
  });
  api.medidas = {
    ancho: anchoT, fondo: fondoT, alto: altoT,
    get pantalla() { return { centro: pantallaCentro(), ancho: pantalla.malla.geometry.parameters.width, alto: pantalla.malla.geometry.parameters.height }; },
    teclado: tecladoInfo, raton: ratonPos,
  };
  api.partes = { pantalla: pantalla.malla, tapa: tapaG, teclas: teclasL.map((x) => x.im), raton, torre, monitor };
  api.grupo = g;
  return api;
});
