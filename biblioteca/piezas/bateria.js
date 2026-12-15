/* BIBLIOTECA · bateria — batería de litio a escala real para explicar por dentro cómo funciona y por qué se hincha.
 * Por defecto una celda de polímero de litio tipo BOLSA de celular (75 × 60 × 4,5 mm): bolsa de laminado de aluminio
 * satinado, sello superior con pestañas (aluminio +, cobre niquelado −) dobladas sobre la plaquita de protección
 * (PCB con componentes y flex con conector), sellos laterales doblados contra los costados y cara superior plateada con el
 * texto impreso típico de una celda de litio (textura de canvas que sigue al inflado; `texto: false` la deja lisa).
 * Variante `tipo: "cilindrica"`: celda 18650 (lata de acero, funda termorretráctil, polo + con tapa y anillo aislante).
 * Origen: centro de la huella, apoyado en y = 0 (hinchada, la panza se apoya en el suelo y los bordes se levantan).
 * Bolsa: largo en x (pestañas y placa hacia −x, flex que sale por −x), ancho en z, frente +z. Cilíndrica: de pie (+ arriba)
 * o `postura: "acostada"` (eje en x, + hacia +x). Solo usa V (vm-3d.js). Activa renderer.localClippingEnabled (corte).
 *
 * const b = VMBiblioteca.crear("bateria", {en: V}).api;
 * VM.tl.to(b, {inflado: 1, burbujas: 1, duration: 3}, 2);            // se hincha mientras el gas se junta bajo la bolsa
 * VM.tl.to(b, {corte: 1, duration: .8}, 6); VM.tl.to(b, {despiece: 1, duration: 1.2}, 9);
 * V.rotulo({texto: "Separador", ancla: b.anclas.separador, desde: 10});   // las anclas siguen al estado
 * Parámetros: tipo "bolsa" | "cilindrica" · placa "verde" | "negra" (PCB) · etiqueta (color de fondo de la cara o false
 *   para quitarla; def. plateado) · texto true|false (def. true: tinta impresa) · capas (cátodos de la pila, 5; la pila mide siempre lo mismo) · sentido "carga" | "descarga" (iones)
 *   · color (funda de la cilíndrica; def. "#2f6fd0") · postura "de_pie" | "acostada" (cilíndrica) · semilla · y el
 *   valor inicial de cualquier animable (inflado, corte, despiece, burbujas, calor, iones, vidrio).
 * api (ANIMABLE con GSAP, todo 0…1, función de t, nada acumulado):
 *   inflado — la bolsa se hincha como almohada: centro hasta ~3,5× el grosor, sellos planos, borde que tira hacia dentro y
 *     se arruga, costados que se abomban; el laminado estirado brilla más (solo bolsa).
 *   corte — tajo limpio que entra por la esquina delantera derecha (+x, +z) y deja ver la pila en sus dos caras: cátodo
 *     (aluminio con recubrimiento gris oscuro), separador blanco, ánodo (cobre con grafito negro), repetidos, con
 *     película húmeda de electrolito. En la cilíndrica abre una cuña de 90° del rollo.
 *   despiece — la tapa de la bolsa y las 4 láminas de arriba (ánodo, separador, cátodo, separador) suben escalonadas
 *     hacia atrás, con sus lengüetas de colector a la vista (solo bolsa).
 *   burbujas — gas que nace entre las capas (en las caras del corte) y sobre la pila, sube y se junta bajo la tapa; el
 *     espacio lo da `inflado` (sin inflar quedan lentes aplastadas). Se ven con `corte` o `vidrio` (solo bolsa).
 *   calor — brillo emisivo naranja-rojo que sube desde la pila hacia la bolsa.
 *   iones — puntos de luz que cruzan el separador de cátodo a ánodo (carga) o al revés: en las caras del corte y entre
 *     las láminas del despiece (solo bolsa).
 *   vidrio — la bolsa se vuelve translúcida para ver la pila y el gas sin cortarla.
 * api.anclas (Object3D que siguen al estado; para V.rotulo/V.anillo): positivo, negativo, placa, flex, sello, bolsa,
 *   gas, catodo, anodo, separador, electrolito (en la cara del corte, o en el borde de su lámina con despiece) · cilíndrica:
 *   positivo, negativo, funda, aislante, catodo, anodo, separador. api.ancla(nombre) → Vector3 del mundo.
 * api.medidas {largo, ancho, grosor, grosorInflada, pila: {desde, hasta}, pestanas: {positivo, negativo}} (bolsa, m) ·
 *   {diametro, alto} (cilíndrica) · api.capas [{tipo: "anodo"|"separador"|"catodo", y0, y1}] · api.aMundo([x,y,z]).
 */
VMBiblioteca.definir("bateria", /*META*/{
  "id": "bateria",
  "nombre": "Batería de litio",
  "categoria": "objetos",
  "etiquetas": ["bateria", "pila", "litio", "polimero", "celda", "bolsa", "18650", "cilindrica", "hinchada", "inflada", "electrolito", "catodo", "anodo", "separador", "iones", "celular", "energia", "carga"],
  "descripcion": "Celda de polímero de litio tipo bolsa de celular (con pestañas, placa de protección y flex) o celda 18650, a escala real, que se hincha, se corta en sección mostrando cátodo, separador y ánodo, se despieza en láminas, genera gas, se calienta y muestra iones viajando.",
  "dimensiones": {"ancho": 0.075, "alto": 0.0045, "fondo": 0.06, "nota": "bolsa sin el flex (llega a x = -0,054); hinchada ~15 mm de grosor; 18650: 18,3 mm × 65 mm"},
  "apoyo": "centro de la huella en y = 0; bolsa: pestañas y placa hacia -x, frente +z; cilíndrica de pie con el + arriba",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "tipo": {"defecto": "bolsa", "tipo": "texto", "opciones": ["bolsa", "cilindrica"]},
    "placa": {"defecto": "verde", "tipo": "texto", "opciones": ["verde", "negra"]},
    "etiqueta": {"defecto": "#c4c8cf", "tipo": "color|booleano"},
    "texto": {"defecto": true, "tipo": "booleano", "doc": "tinta impresa en la cara superior (bolsa)"},
    "capas": {"defecto": 5, "tipo": "numero"},
    "sentido": {"defecto": "carga", "tipo": "texto", "opciones": ["carga", "descarga"]},
    "color": {"defecto": "#2f6fd0", "tipo": "color", "doc": "funda de la cilíndrica"},
    "postura": {"defecto": "de_pie", "tipo": "texto", "opciones": ["de_pie", "acostada"], "doc": "cilíndrica"},
    "inflado": {"defecto": 0, "tipo": "numero 0-1"},
    "corte": {"defecto": 0, "tipo": "numero 0-1"},
    "despiece": {"defecto": 0, "tipo": "numero 0-1"},
    "burbujas": {"defecto": 0, "tipo": "numero 0-1"},
    "calor": {"defecto": 0, "tipo": "numero 0-1"},
    "iones": {"defecto": 0, "tipo": "numero 0-1"},
    "vidrio": {"defecto": 0, "tipo": "numero 0-1"},
    "semilla": {"defecto": 7, "tipo": "numero"}
  },
  "variantes": ["bolsa", "cilindrica"],
  "presets": {
    "hinchada": {"inflado": 1},
    "seccion": {"corte": 1},
    "despiece": {"despiece": 1},
    "18650": {"tipo": "cilindrica"}
  },
  "animaciones": ["inflado", "corte", "despiece", "burbujas", "calor", "iones", "vidrio"],
  "muestras": [
    {"titulo": "bolsa nueva", "opciones": {}, "vista": {"az": 32, "el": 30}},
    {"titulo": "hinchada · inflado 1", "opciones": {"inflado": 1}, "vista": {"az": 24, "el": 13}},
    {"titulo": "corte · capas", "opciones": {"corte": 1}, "vista": {"az": 38, "el": 26}},
    {"titulo": "despiece · iones", "opciones": {"despiece": 1, "iones": 1}, "vista": {"az": 28, "el": 22}},
    {"titulo": "burbujas · inflado 0,5 · corte", "opciones": {"inflado": 0.5, "burbujas": 1, "corte": 1}, "vista": {"az": 36, "el": 22}},
    {"titulo": "calor · inflado 0,3 · vidrio", "opciones": {"calor": 1, "inflado": 0.3, "vidrio": 0.35, "placa": "negra"}, "vista": {"az": 30, "el": 26}},
    {"titulo": "18650 · corte", "opciones": {"tipo": "cilindrica", "corte": 1}, "vista": {"az": 40, "el": 22}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, PI = Math.PI;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sat = (x) => clamp(x, 0, 1), lerp = (a, b, u) => a + (b - a) * u;
  const suave = (u) => { u = sat(u); return u * u * (3 - 2 * u); };
  const semilla = op.semilla | 0;
  const H_ = (n, s) => K.hash(n, semilla * 977 + (s | 0));
  if (V.renderer && !V.renderer.localClippingEnabled) V.renderer.localClippingEnabled = true;

  const raiz = new THREE.Group(); raiz.name = "bateria";
  const api = { grupo: raiz };
  for (const k of ["inflado", "corte", "despiece", "burbujas", "calor", "iones", "vidrio"]) api[k] = +op[k] || 0;
  const anclas = {}; api.anclas = anclas;
  const ancla = (nombre, padre) => { const o = new THREE.Object3D(); o.name = "ancla_" + nombre; padre.add(o); anclas[nombre] = o; return o; };
  api.ancla = (n) => { raiz.updateMatrixWorld(true); return anclas[n] ? anclas[n].getWorldPosition(new THREE.Vector3()) : null; };
  api.aMundo = (p) => { raiz.updateMatrixWorld(true); return new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(raiz.matrixWorld); };

  // ------------------------------------------------------------------ materiales comunes (por tema)
  const CALOR_BAJO = new THREE.Color("#a3180a"), CALOR_ALTO = new THREE.Color("#ff7a1c");
  const mGrafito = K.mat("mate", "#151618", { roughness: 0.55, clearcoat: 0.7, clearcoatRoughness: 0.12, unico: true });
  const mCobre = K.mat("metal", "#c8754a", { roughness: 0.24, metalness: 1, unico: true });
  const mCatodo = K.mat("mate", "#3d4047", { roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.12, unico: true });
  const mAluminio = K.mat("metal", "#d5d8dd", { roughness: 0.2, metalness: 1, unico: true });
  const mSeparador = K.mat("plastico", "#eceff2", { roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.1, unico: true });
  const internos = [mGrafito, mCobre, mCatodo, mAluminio, mSeparador];
  const mIon = K.mat("emisivo", "#5fd6ff", { brillo: 3.2 });
  const texCalor = V.textura(256, 256, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.56);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.45, "#9a9a9a"); g.addColorStop(1, "#141414");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
  const calorColor = (u) => CALOR_BAJO.clone().lerp(CALOR_ALTO, sat(u));

  // Cinta (lámina con grosor) a lo largo de un camino en el plano XY; ancho en z centrado en z0.
  function cinta(pts, ancho, grosor, z0) {
    const n = pts.length, pos = [], idx = [];
    const N = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      const tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1;
      return [-ty / L, tx / L];
    });
    const hw = ancho / 2, hg = grosor / 2;
    const v = (i, sn, sz) => [pts[i][0] + N[i][0] * hg * sn, pts[i][1] + N[i][1] * hg * sn, z0 + hw * sz];
    const tira = (A, B) => {
      const base = pos.length / 3;
      for (let i = 0; i < n; i++) pos.push(...A(i), ...B(i));
      for (let i = 0; i < n - 1; i++) { const a = base + 2 * i; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    };
    tira((i) => v(i, 1, 1), (i) => v(i, 1, -1));
    tira((i) => v(i, -1, -1), (i) => v(i, -1, 1));
    tira((i) => v(i, -1, 1), (i) => v(i, 1, 1));
    tira((i) => v(i, 1, -1), (i) => v(i, -1, -1));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const cajaU = new THREE.BoxGeometry(1, 1, 1);
  const caja = (w, h, d, m, x, y, z, padre) => {
    const o = K.malla(cajaU, m); o.scale.set(w, h, d); o.position.set(x, y, z); if (padre) padre.add(o); return o;
  };

  if (op.tipo === "cilindrica") return cilindrica();

  // ================================================================== BOLSA
  const LX = 0.0695, LZ = 0.0595, H0 = 0.0045, R = 0.0016;
  const X0 = -0.0320, X1 = X0 + LX, BX = (X0 + X1) / 2;            // cuerpo: x ∈ [-0.032, 0.0375]; sello superior en −x
  const MID = H0 / 2, BT = 0.0083, BB = 0.0029;                     // abombado arriba / abajo con inflado 1 (centro ≈ 15,7 mm)
  const cuerpo = new THREE.Group(); raiz.add(cuerpo);
  const tapa = new THREE.Group(); cuerpo.add(tapa);
  const bandeja = new THREE.Group(); cuerpo.add(bandeja);
  const pilaG = new THREE.Group(); cuerpo.add(pilaG);

  // laminado: textura leve (relieve fino) para el satinado
  const texLam = V.textura(512, 512, (c, w, h) => {
    c.fillStyle = "#808080"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const x = H_(i, 11) * w, y = H_(i, 12) * h, r = 1.5 + H_(i, 13) * 5, l = 100 + H_(i, 14) * 56;
      c.fillStyle = `rgba(${l | 0},${l | 0},${l | 0},0.35)`; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill();
    }
    c.globalAlpha = 0.18;
    for (let i = 0; i < 90; i++) { c.fillStyle = H_(i, 15) < 0.5 ? "#606060" : "#a0a0a0"; c.fillRect(0, H_(i, 16) * h, w, 1 + H_(i, 17) * 2); }
    c.globalAlpha = 1;
  }, { repetir: [3, 3], datos: true });
  const mLam = K.mat("metal", "#b8bcc3", { roughness: 0.34, metalness: 0.82, side: THREE.DoubleSide, unico: true });
  if (K.tema.tipo === "fisico") { mLam.clearcoat = 0.35; mLam.clearcoatRoughness = 0.3; }
  mLam.bumpMap = texLam; mLam.bumpScale = 0.6; mLam.emissiveMap = texCalor;
  const mSello = K.mat("metal", "#a9adb4", { roughness: 0.4, metalness: 0.8, side: THREE.DoubleSide, unico: true });
  mSello.bumpMap = texLam; mSello.bumpScale = 0.4;
  // cara superior: laminado plateado con la tinta del texto de la celda impresa (textura de canvas, sigue al inflado)
  const conTexto = op.texto !== false;
  const fondoEtiq = typeof op.etiqueta === "string" ? op.etiqueta : "#c4c8cf";
  const texEtiq = !conTexto ? null : V.textura(2048, 1590, (c, w, h) => {
    c.fillStyle = fondoEtiq; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { c.globalAlpha = 0.07; c.fillStyle = H_(i, 21) < 0.5 ? "#ffffff" : "#808890"; c.fillRect(0, H_(i, 22) * h, w, 1 + H_(i, 23) * 3); }
    c.globalAlpha = 1;
    c.save(); c.translate(0, h); c.scale(1, -1);                       // la textura se lee desde arriba (+y), z hacia abajo
    const tinta = "#16181c", F = (px, w_ = "bold") => `${w_} ${px}px "Arial Narrow", "Roboto Condensed", "Helvetica Neue", Arial, sans-serif`;
    const m = 120;
    c.fillStyle = tinta; c.strokeStyle = tinta; c.textBaseline = "alphabetic";
    c.font = F(150); c.textAlign = "left"; c.fillText("Li-ion BATTERY PACK", m + 130, 250);
    c.fillRect(m, 290, w - 2 * m, 7);
    c.font = F(118); c.fillText("3.85V   4000mAh   15.4Wh", m + 130, 430);
    c.font = F(82, "normal"); c.fillText("Rechargeable Li-ion Polymer Battery", m + 130, 540);
    c.fillRect(m, 585, w - 2 * m, 4);
    c.font = F(92); c.fillText("CAUTION:", m + 130, 715);
    c.font = F(74, "normal");
    ["Do not puncture, crush or disassemble.", "Do not dispose of in fire.", "Use specified charger only.", "Do not short circuit."].forEach((t, k) => {
      const y = 815 + k * 105; c.beginPath(); c.arc(m + 160, y - 24, 11, 0, PI * 2); c.fill(); c.fillText(t, m + 200, y);
    });
    c.font = F(70); c.fillText("LOT 2412A07", m + 130, h - 150);
    c.font = F(110); c.fillText("+", m + 10, 250); c.fillText("−", m + 10, h - 140);
    // papelera tachada
    c.lineWidth = 9; c.lineJoin = "round";
    const px = w - 560, py = 1010;
    c.strokeRect(px + 10, py + 30, 90, 110); c.beginPath(); c.moveTo(px - 5, py + 30); c.lineTo(px + 115, py + 30); c.moveTo(px + 35, py + 30); c.lineTo(px + 35, py + 10); c.lineTo(px + 85, py + 10); c.lineTo(px + 85, py + 30);
    for (const dx of [35, 60, 85]) { c.moveTo(px + dx, py + 55); c.lineTo(px + dx, py + 120); }
    c.moveTo(px - 30, py - 20); c.lineTo(px + 145, py + 175); c.moveTo(px + 145, py - 20); c.lineTo(px - 30, py + 175); c.stroke();
    // flechas de reciclaje (tres flechas en triángulo)
    const rx = w - 280, ry = 1080;
    for (let k = 0; k < 3; k++) {
      const a0 = k * 2 * PI / 3 - PI / 2 + 0.25, a1 = a0 + 2 * PI / 3 - 0.6, r = 80;
      c.beginPath(); c.arc(rx, ry, r, a0, a1); c.stroke();
      const ex = rx + r * Math.cos(a1), ey = ry + r * Math.sin(a1), tx = -Math.sin(a1), ty = Math.cos(a1), nx = Math.cos(a1), ny = Math.sin(a1);
      c.beginPath(); c.moveTo(ex + tx * 30, ey + ty * 30); c.lineTo(ex + nx * 24, ey + ny * 24); c.lineTo(ex - nx * 24, ey - ny * 24); c.closePath(); c.fill();
    }
    c.font = F(54, "normal"); c.textAlign = "right"; c.fillText("Li-ion  •  Recycle", w - m, h - 150);
    c.restore();
  });
  const mEtiq = op.etiqueta === false ? null : K.mat("metal", conTexto ? "#ffffff" : fondoEtiq, { roughness: 0.34, metalness: 0.82, side: THREE.DoubleSide, unico: true });
  if (mEtiq) { if (texEtiq) mEtiq.map = texEtiq; mEtiq.bumpMap = texLam; mEtiq.bumpScale = 0.5; mEtiq.emissiveMap = texCalor; }
  const clip = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1), new THREE.Plane(new THREE.Vector3(0, 0, -1), 1)];
  const clipL = clip.map((p) => p.clone());
  for (const m of [mLam, mSello, mEtiq]) if (m) { m.clippingPlanes = clip; m.clipIntersection = true; }

  // deformación de la bolsa (función pura de la posición en reposo y del inflado)
  const PH = [0, 1, 2, 3, 4, 5].map((i) => H_(i, 3) * PI * 2);
  const perfil = (u, v) => Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(u)), 3)) * Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(v)), 3));
  const banda = (a) => Math.exp(-Math.pow((a - 0.89) / 0.075, 2));
  function def(x, y, z, inf, out) {
    if (inf <= 0) return out.set(x, y, z);
    const u = (x - BX) / (LX / 2), v = z / (LZ / 2), au = Math.abs(u), av = Math.abs(v), f = perfil(u, v);
    let dx = 0, dy = 0, dz = 0;
    if (y >= MID) {
      const h = (y - MID) / (H0 / 2);
      dy = inf * BT * f * h;
      const tir = inf * 0.0009 * h;                                   // el laminado tira del borde hacia dentro
      dx -= tir * Math.sign(u) * suave((au - 0.6) / 0.4) * (1 - Math.pow(av, 4));
      dz -= tir * Math.sign(v) * suave((av - 0.6) / 0.4) * (1 - Math.pow(au, 4));
      const arr = banda(au) * (Math.sin(v * 37 + PH[0]) + 0.55 * Math.sin(v * 83 + PH[1])) * (0.6 + 0.4 * Math.sin(v * 9 + PH[2]))
        + banda(av) * (Math.sin(u * 44 + PH[3]) + 0.55 * Math.sin(u * 97 + PH[4])) * (0.6 + 0.4 * Math.sin(u * 11 + PH[5]));
      dy += inf * 0.00042 * h * arr;                                  // arrugas en el hombro de la almohada
    } else dy = -inf * BB * f * ((MID - y) / (H0 / 2));
    const s = Math.sin(PI * clamp(y / H0, 0, 1)), ab = inf * 0.0007 * s;   // costados que se abomban
    dx += ab * Math.sign(u) * suave((au - 0.9) / 0.1) * (1 - Math.pow(av, 6));
    dz += ab * Math.sign(v) * suave((av - 0.9) / 0.1) * (1 - Math.pow(au, 6));
    return out.set(x + dx, y + dy, z + dz);
  }

  // cuerpo: caja redondeada densa en los bordes, partida en dos mitades (tapa / bandeja) y soldada
  function mitades() {
    const nx = K.segmentos(84), ny = 8, nz = K.segmentos(70);
    const g = new THREE.BoxGeometry(LX, H0, LZ, nx, ny, nz), p = g.attributes.position;
    const hx = LX / 2, hy = H0 / 2, hz = LZ / 2, ix = hx - R, iy = hy - R, iz = hz - R;
    const rem = (s, h) => { const a = Math.min(1, Math.abs(s) / h); return Math.sign(s) * h * (0.35 * a + 0.65 * (1 - (1 - a) * (1 - a))); };
    for (let i = 0; i < p.count; i++) {
      const x = rem(p.getX(i), hx), y = p.getY(i), z = rem(p.getZ(i), hz);
      const qx = clamp(x, -ix, ix), qy = clamp(y, -iy, iy), qz = clamp(z, -iz, iz);
      let dx = x - qx, dy = y - qy, dz = z - qz; const L = Math.hypot(dx, dy, dz);
      if (L > 1e-12) { dx *= R / L; dy *= R / L; dz *= R / L; }
      p.setXYZ(i, BX + qx + dx, MID + qy + dy, qz + dz);
    }
    const canon = new Int32Array(p.count), mapa = new Map();
    for (let i = 0; i < p.count; i++) {
      const k = `${Math.round(p.getX(i) * 1e7)},${Math.round(p.getY(i) * 1e7)},${Math.round(p.getZ(i) * 1e7)}`;
      if (!mapa.has(k)) mapa.set(k, i);
      canon[i] = mapa.get(k);
    }
    const ix0 = g.index.array, arriba = [], abajo = [];
    for (let t = 0; t < ix0.length; t += 3) {
      const a = canon[ix0[t]], b = canon[ix0[t + 1]], c = canon[ix0[t + 2]];
      const ys = [p.getY(a), p.getY(b), p.getY(c)];
      if (Math.min(...ys) >= MID - 1e-7) arriba.push(a, b, c); else abajo.push(a, b, c);
    }
    const hacer = (lista) => {
      const q = new THREE.BufferGeometry();
      q.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p.array), 3));
      q.setAttribute("uv", g.attributes.uv.clone());
      q.setIndex(lista); q.computeVertexNormals();
      q.userData.base = new Float32Array(p.array);
      return q;
    };
    return [hacer(arriba), hacer(abajo)];
  }
  const [geoTapa, geoBandeja] = mitades();
  const mTapa = K.malla(geoTapa, mLam); tapa.add(mTapa);
  const mBand = K.malla(geoBandeja, mLam); bandeja.add(mBand);

  // rejilla genérica que sigue a la deformación: f(i, j) → punto en reposo; ajuste(out) opcional
  function rejilla(nu, nv, punto, mat, padre) {
    const n = (nu + 1) * (nv + 1), g = new THREE.BufferGeometry(), idx = [];
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const uv = new Float32Array(n * 2);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const k = j * (nu + 1) + i; uv[2 * k] = i / nu; uv[2 * k + 1] = j / nv; }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    g.setIndex(idx);
    const m = K.malla(g, mat); padre.add(m);
    return { g, nu, nv, punto, m };
  }
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  const rejillas = [];
  // etiqueta lisa sobre la cara superior
  if (mEtiq) rejillas.push(rejilla(48, 36, (i, j, inf, o) => {
    const x = lerp(X0 + 0.0075, X1 - 0.0045, i), z = lerp(-LZ / 2 + 0.0055, LZ / 2 - 0.0055, j);
    def(x, H0, z, inf, o); o.y += 0.00004; return o;
  }, mEtiq, tapa));
  // sellos laterales doblados (verticales contra los costados ±z) y sello del fondo (+x)
  const sello = (lado) => rejillas.push(rejilla(lado === "x" ? 30 : 56, 3, (i, j, inf, o) => {
    const y = lerp(0.00022, H0 - 0.0007, j), yc = clamp(y, R, H0 - R);
    if (lado === "x") {
      const z = lerp(-LZ / 2 + R + 0.0003, LZ / 2 - R - 0.0003, i);
      def(X1, yc, z, inf, tmp2); return o.set(tmp2.x + 0.00018, y, tmp2.z);
    }
    const sz = lado === "+z" ? 1 : -1, x = lerp(X0 + R + 0.0003, X1 - R - 0.0003, i);
    def(x, yc, sz * LZ / 2, inf, tmp2); return o.set(tmp2.x, y, tmp2.z + sz * 0.00018);
  }, mSello, tapa));
  sello("+z"); sello("-z"); sello("x");

  function deformar(inf) {
    for (const g of [geoTapa, geoBandeja]) {
      const b = g.userData.base, p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { def(b[3 * i], b[3 * i + 1], b[3 * i + 2], inf, tmp); p.setXYZ(i, tmp.x, tmp.y, tmp.z); }
      p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    }
    for (const r of rejillas) {
      const p = r.g.attributes.position;
      for (let j = 0; j <= r.nv; j++) for (let i = 0; i <= r.nu; i++) {
        r.punto(i / r.nu, j / r.nv, inf, tmp); p.setXYZ(j * (r.nu + 1) + i, tmp.x, tmp.y, tmp.z);
      }
      p.needsUpdate = true; r.g.computeVertexNormals(); r.g.computeBoundingBox(); r.g.computeBoundingSphere();
    }
  }

  // ---- sello superior, pestañas, placa de protección, flex y conector (en la bandeja)
  const SX0 = -0.0375;                                                 // borde exterior del sello superior
  caja(X0 + R - SX0, 0.00026, LZ + 0.0003, mSello, (SX0 + X0 + R) / 2, 0.00013, 0, bandeja);
  const mFilm = K.mat("plastico", "#d8ad35", { roughness: 0.3, clearcoat: 0.8 });             // film sellante de las pestañas
  const mPestAl = K.mat("metal", "#d9dce1", { roughness: 0.22, metalness: 1, side: THREE.DoubleSide });
  const mPestNi = K.mat("metal", "#b9b3a6", { roughness: 0.3, metalness: 1, side: THREE.DoubleSide });   // cobre niquelado
  const verde = op.placa !== "negra";
  const mPCB = K.mat("plastico", verde ? "#1c5a33" : "#141619", { roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const mOro = K.mat("metal", "#d4a64a", { roughness: 0.25, metalness: 1 });
  const mEpoxi = K.mat("plastico", "#121214", { roughness: 0.6, clearcoat: 0.2 });
  const mCeram = K.mat("ceramica", "#b49a6c", { roughness: 0.55 });
  const mPata = K.mat("metal", "#c7cacf", { roughness: 0.3 });
  const mSoldadura = K.mat("metal", "#7b7e84", { roughness: 0.55 });
  const PZ = { positivo: 0.0125, negativo: -0.0125 };
  const PCBx = -0.0355, PCBy0 = 0.00040, PCBh = 0.0008, PCBtop = PCBy0 + PCBh, PCBw = 0.004, PCBl = 0.046;
  caja(PCBw, PCBh, PCBl, mPCB, PCBx, PCBy0 + PCBh / 2, 0, bandeja);
  for (const k in PZ) {
    const z = PZ[k], m = k === "positivo" ? mPestAl : mPestNi;
    caja(0.0016, 0.0002, 0.0068, mFilm, X0 - 0.0006, 0.00036, z, bandeja);
    const c = [-0.0372, 0.00085], rr = 0.00049, pts = [[X0 + 0.0012, 0.00033], [-0.0372, 0.00033]];
    for (let a = 1; a <= 10; a++) { const th = -PI / 2 - PI * a / 10; pts.push([c[0] + rr * Math.cos(th), c[1] + rr * Math.sin(th)]); }
    pts.push([-0.0348, c[1] + rr]);
    bandeja.add(K.malla(cinta(pts, 0.004, 0.0001, z), m));
    caja(0.0027, 0.00002, 0.0046, mOro, -0.0359, PCBtop + 0.00001, z, bandeja);
    for (const dz of [-0.0011, 0.0011]) { const w = K.malla(new THREE.CylinderGeometry(0.00032, 0.00032, 0.00003, 16), mSoldadura); w.position.set(-0.0358, c[1] + rr + 0.00006, z + dz); bandeja.add(w); }
    ancla(k, bandeja).position.set(-0.0362, c[1] + rr + 0.0001, z);
  }
  // componentes de la placa (CI de protección, MOSFET doble, pasivos, termistor)
  const yT = PCBtop;
  const chip = (w, h, d, x, z, patas) => {
    caja(w, h, d, mEpoxi, x, yT + h / 2, z, bandeja);
    for (let i = 0; i < patas; i++) for (const s of [-1, 1]) caja(0.00035, 0.00018, 0.00022, mPata, x + s * (w / 2 + 0.00012), yT + 0.00009, z + (i - (patas - 1) / 2) * (d / patas), bandeja);
  };
  chip(0.0016, 0.0006, 0.0029, PCBx + 0.0002, 0.0042, 3);
  chip(0.0022, 0.00075, 0.0030, PCBx + 0.0001, -0.0040, 2);
  const pasivo = (x, z, oscuro) => {
    caja(0.001, 0.0005, 0.0005, oscuro ? mEpoxi : mCeram, x, yT + 0.00025, z, bandeja);
    for (const s of [-1, 1]) caja(0.00022, 0.00052, 0.00052, mPata, x + s * 0.0004, yT + 0.00026, z, bandeja);
  };
  [[0.0082, 0], [0.0094, 1], [-0.0082, 1], [-0.0094, 0], [0.0182, 0], [-0.0180, 1], [0.0005, 0], [0.0197, 1]].forEach(([z, o], i) => pasivo(PCBx + (i % 2 ? 0.0009 : -0.0008), z, o));
  caja(0.0011, 0.0006, 0.0006, mEpoxi, PCBx - 0.0009, yT + 0.0003, -0.0193, bandeja);           // termistor
  ancla("placa", bandeja).position.set(PCBx, yT + 0.0006, 0);
  ancla("sello", bandeja).position.set(X0 - 0.0008, 0.0003, -0.021);
  // flex (se reconstruye para que el conector quede siempre apoyado en el suelo) y conector
  const mFlex = K.mat("plastico", "#c98a22", { roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.1, side: THREE.DoubleSide });
  const flex = K.malla(new THREE.BufferGeometry(), mFlex); bandeja.add(flex);
  const conector = new THREE.Group(); bandeja.add(conector);
  caja(0.0036, 0.0009, 0.0062, mEpoxi, 0, 0.00045, 0, conector);
  caja(0.0032, 0.0001, 0.0056, mPata, 0, 0.00095, 0, conector);
  const aFlex = ancla("flex", bandeja);
  let liftFlex = null;
  function hacerFlex(lift) {
    if (liftFlex !== null && Math.abs(lift - liftFlex) < 1e-6) return;
    liftFlex = lift;
    const xa = -0.0362, xb = -0.0505, ya = yT + 0.00008, yb = -lift + 0.00007, pts = [];
    for (let i = 0; i <= 24; i++) {
      const s = i / 24, x = lerp(xa, xb, s), k = suave(clamp((s - 0.1) / 0.55, 0, 1));
      pts.push([x, lerp(ya, yb, k) + (1 - k) * Math.sin(s * PI) * 0.0006]);
    }
    flex.geometry.dispose(); flex.geometry = cinta(pts, 0.0045, 0.00012, 0);
    conector.position.set(-0.0525, -lift, 0);
    aFlex.position.set(-0.044, lerp(ya, yb, 0.5), 0);
  }

  // ---- pila de electrodos (cada capa = grupo de láminas; cada lámina = 2 cajas que dejan el hueco del corte)
  const PX0 = X0 + 0.0008, PX1 = X1 - 0.0008, PZ0 = -LZ / 2 + 0.0008, PZ1 = LZ / 2 - 0.0008, ZC = 0.004, XCmin = 0.004;
  const nC = clamp(Math.round(op.capas || 5), 2, 8), seq = [];
  for (let c = 0; c < nC; c++) seq.push("A", "S", "C", "S");
  seq.push("A");
  const RECETA = {
    A: [[mGrafito, 0.00011], [mCobre, 0.000035], [mGrafito, 0.00011]],
    C: [[mCatodo, 0.000095], [mAluminio, 0.00003], [mCatodo, 0.000095]],
    S: [[mSeparador, 0.00009]],
  };
  const tot = seq.reduce((s, t) => s + RECETA[t].reduce((a, b) => a + b[1], 0), 0), ESC = 0.00353 / tot;
  const Y0 = 0.0004, capas = [], laminas = [];
  let y = Y0;
  for (const t of seq) {
    const g = new THREE.Group(); pilaG.add(g);
    const c = { tipo: t === "A" ? "anodo" : t === "C" ? "catodo" : "separador", y0: y, g };
    for (const [m, th0] of RECETA[t]) {
      const th = th0 * ESC, a = K.malla(cajaU, m), b = K.malla(cajaU, m);
      g.add(a, b); laminas.push({ a, b, y: y + th / 2, th });
      y += th;
    }
    c.y1 = y; capas.push(c);
  }
  const YTOP = y;
  api.capas = capas.map((c) => ({ tipo: c.tipo, y0: c.y0, y1: c.y1 }));
  // lengüetas de colector (aluminio en cátodos, cobre en ánodos) de las láminas que suben en el despiece
  const NL = capas.length, SUBEN = [NL - 1, NL - 2, NL - 3, NL - 4];   // ánodo, separador, cátodo, separador (de arriba abajo)
  const lenguetas = [];
  for (const i of SUBEN) {
    const c = capas[i]; if (c.tipo === "separador") continue;
    const yc = (c.y0 + c.y1) / 2, l = caja(0.0045, 0.00004, 0.0045, c.tipo === "catodo" ? mAluminio : mCobre, PX0 - 0.002, yc, c.tipo === "catodo" ? PZ.positivo : PZ.negativo, c.g);
    lenguetas.push(l);
  }
  let xcPrev = null;
  function cortar(xc) {
    if (xcPrev !== null && Math.abs(xc - xcPrev) < 1e-7) return;
    xcPrev = xc;
    for (const L of laminas) {
      L.a.scale.set(PX1 - PX0, L.th, ZC - PZ0); L.a.position.set((PX0 + PX1) / 2, L.y, (PZ0 + ZC) / 2);
      L.b.scale.set(Math.max(1e-6, xc - PX0), L.th, PZ1 - ZC); L.b.position.set((PX0 + xc) / 2, L.y, (ZC + PZ1) / 2);
    }
  }
  // película de electrolito sobre las caras del corte
  const mGel = K.mat("vidrio", "#d6ecff", { transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, unico: true });
  const gelX = K.malla(new THREE.PlaneGeometry(1, 1), mGel, false), gelZ = K.malla(new THREE.PlaneGeometry(1, 1), mGel, false);
  gelX.rotation.y = PI / 2; pilaG.add(gelX, gelZ);

  // ---- burbujas e iones (instancias; función de t)
  const geoEsf = new THREE.SphereGeometry(1, K.segmentos(18), K.segmentos(12));
  const mBurb = K.mat("vidrio", "#eef7ff", { transparent: true, opacity: 0.5, roughness: 0.03, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, unico: true });
  const instancias = (n, m) => { const o = new THREE.InstancedMesh(geoEsf, m, n); o.frustumCulled = false; o.castShadow = false; cuerpo.add(o); return o; };
  const NB = 70, NA = 50, NI = 64, ND = 44;
  const burb = instancias(NB, mBurb), burbCara = instancias(NA, mBurb), ionC = instancias(NI, mIon), ionD = instancias(ND, mIon);
  const M4 = new THREE.Matrix4(), CERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const poner = (im, i, x, y, z, sx, sy, sz) => { if (sx <= 1e-7) im.setMatrixAt(i, CERO); else im.setMatrixAt(i, M4.makeScale(sx, sy, sz).setPosition(x, y, z)); };
  const sepIdx = capas.map((c, i) => (c.tipo === "separador" ? i : -1)).filter((i) => i >= 0);
  const yCentro = (i) => (capas[i].y0 + capas[i].y1) / 2;
  const idxTipo = (tipo) => { let best = 0, d = 1e9; capas.forEach((c, i) => { if (c.tipo === tipo && Math.abs(i - capas.length / 2) < d) { d = Math.abs(i - capas.length / 2); best = i; } }); return best; };
  const IC = idxTipo("catodo"), IA = idxTipo("anodo"), IS = idxTipo("separador");

  ancla("bolsa", tapa); ancla("gas", cuerpo);
  const aCat = ancla("catodo", cuerpo), aAno = ancla("anodo", cuerpo), aSep = ancla("separador", cuerpo), aEle = ancla("electrolito", cuerpo);

  // ---- estado
  let infPrev = null, vidPrev = null;
  const nivel = {};                                                    // índice de capa → nivel del despiece (1…4); tapa = 5
  SUBEN.forEach((i, k) => { nivel[i] = 4 - k; });
  const subida = (lv, d) => { const del = 0.11 * (5 - lv); return suave((d - del) / (1 - del)); };
  const ALTO = { 5: 0.031, 4: 0.0245, 3: 0.018, 2: 0.0115, 1: 0.005 };
  function aplicar(t) {
    const inf = sat(api.inflado), cor = sat(api.corte), des = sat(api.despiece), bur = sat(api.burbujas), cal = sat(api.calor), ion = sat(api.iones), vid = sat(api.vidrio);
    const lift = inf * BB;
    cuerpo.position.y = lift;
    if (infPrev === null || Math.abs(inf - infPrev) > 1e-6) {
      infPrev = inf; deformar(inf);
      mLam.roughness = lerp(0.34, 0.17, inf); mLam.bumpScale = lerp(0.6, 0.12, inf);
    }
    hacerFlex(lift);
    // corte
    const xc = cor > 0 ? lerp(PX1 + 0.0004, XCmin, suave(cor)) : PX1 + 0.01;
    cortar(Math.min(xc, PX1));
    for (const L of laminas) L.b.visible = xc - PX0 > 1e-5;
    raiz.updateMatrixWorld(true);
    clipL[0].set(tmp.set(-1, 0, 0), cor > 0 ? xc : 10); clipL[1].set(tmp.set(0, 0, -1), ZC);
    for (let i = 0; i < 2; i++) clip[i].copy(clipL[i]).applyMatrix4(cuerpo.matrixWorld);
    const verCorte = cor > 0.001 && xc < PX1;
    gelX.visible = gelZ.visible = verCorte;
    if (verCorte) {
      gelX.scale.set(PZ1 - ZC, YTOP - Y0, 1); gelX.position.set(xc + 0.00003, (Y0 + YTOP) / 2, (ZC + PZ1) / 2);
      gelZ.scale.set(PX1 - xc, YTOP - Y0, 1); gelZ.position.set((xc + PX1) / 2, (Y0 + YTOP) / 2, ZC + 0.00003);
    } else for (const o of [gelX, gelZ]) { o.scale.setScalar(1e-6); o.position.set(BX, YTOP / 2, 0); }   // invisibles también cuentan en Box3
    // despiece
    const sT = subida(5, des);
    tapa.position.set(0, sT * ALTO[5], -sT * 5 * 0.0022);
    capas.forEach((c, i) => { const lv = nivel[i]; if (!lv) return; const s = subida(lv, des); c.g.position.set(0, s * ALTO[lv], -s * lv * 0.0022); });
    for (const l of lenguetas) l.visible = des > 0.02;
    // vidrio (bolsa translúcida)
    const transp = vid > 0.001;
    for (const m of [mLam, mSello, mEtiq]) {
      if (!m) continue;
      if (vidPrev === null || (vidPrev > 0.001) !== transp) { m.transparent = transp; m.depthWrite = !transp; m.needsUpdate = true; }
      m.opacity = 1 - 0.82 * vid;
    }
    vidPrev = vid;
    // calor: primero la pila, luego la bolsa
    const cP = sat(cal * 1.6), cB = sat((cal - 0.2) / 0.8), col = calorColor(cal);
    for (const m of internos) { m.emissive.copy(col); m.emissiveIntensity = cP * (m === mSeparador ? 0.55 : m === mCobre || m === mAluminio ? 0.8 : 1.6); }
    for (const m of [mLam, mEtiq]) if (m) { m.emissive.copy(col); m.emissiveIntensity = cB * (m === mLam ? 1.5 : 1.1); }
    // burbujas: bolsas de gas que suben de la pila y se juntan bajo la tapa
    const verB = bur * (1 - des);
    for (let i = 0; i < NB; i++) {
      const di = H_(i, 21) * 0.55, s = sat((bur - di) / (1 - di));
      if (s <= 0 || verB <= 0) { burb.setMatrixAt(i, CERO); continue; }
      const xi = lerp(PX0 + 0.004, PX1 - 0.004, H_(i, 22)), zi = lerp(PZ0 + 0.004, PZ1 - 0.004, H_(i, 23)), ri = 0.0003 + H_(i, 24) * 0.0009;
      const crece = suave(s / 0.35), sube = suave((s - 0.3) / 0.7);
      const gx = lerp(xi, BX + (xi - BX) * 0.5, sube) + 0.00025 * Math.sin(t * 0.9 + H_(i, 25) * 6.28) * sube;
      const gz = lerp(zi, zi * 0.5, sube) + 0.00025 * Math.cos(t * 0.7 + H_(i, 26) * 6.28) * sube;
      if (gx > xc && gz > ZC) { burb.setMatrixAt(i, CERO); continue; }
      const r = ri * (0.35 + 0.65 * sube) * crece;
      const techo = def(gx, H0, gz, inf, tmp).y - 0.00012, hueco = Math.max(0.0001, techo - YTOP);
      const ry = Math.min(r, hueco * 0.48), yb = lerp(YTOP + ry, techo - ry, sube);
      poner(burb, i, gx, yb, gz, r, ry, r);
    }
    burb.instanceMatrix.needsUpdate = true;
    // burbujas que nacen entre las capas, en las caras del corte
    for (let i = 0; i < NA; i++) {
      const di = H_(i, 31) * 0.6, s = suave((bur - di) / 0.4) * (1 - des), enX = H_(i, 32) < 0.55, fr = H_(i, 33);
      const k = sepIdx[Math.floor(H_(i, 34) * sepIdx.length)], r = (0.00007 + H_(i, 35) * 0.00013) * s;
      if (!verCorte || r <= 1e-6) { burbCara.setMatrixAt(i, CERO); continue; }
      const yy = yCentro(k);
      if (enX) poner(burbCara, i, xc, yy, lerp(ZC + 0.0005, PZ1 - 0.0005, fr), r * 0.7, r * 0.8, r);
      else poner(burbCara, i, lerp(xc + 0.0005, PX1 - 0.0005, fr), yy, ZC, r, r * 0.8, r * 0.7);
    }
    burbCara.instanceMatrix.needsUpdate = true;
    // iones: cruzan el separador (carga: cátodo → ánodo)
    const carga = op.sentido !== "descarga", vel = 0.55;
    for (let i = 0; i < NI; i++) {
      const c = Math.floor(H_(i, 41) * nC), cat = 4 * c + 2, ano = H_(i, 42) < 0.5 ? 4 * c : 4 * c + 4;
      const p = (t * vel + H_(i, 43)) % 1, e = suave(p), ya = yCentro(cat), yb = yCentro(ano);
      const yy = carga ? lerp(ya, yb, e) : lerp(yb, ya, e), sc = 0.00009 * Math.sin(PI * p) * ion * (1 - des);
      if (!verCorte || sc <= 1e-7) { ionC.setMatrixAt(i, CERO); continue; }
      const fr = H_(i, 44);
      if (H_(i, 45) < 0.55) poner(ionC, i, xc + 0.00006, yy, lerp(ZC + 0.0004, PZ1 - 0.0004, fr), sc, sc, sc);
      else poner(ionC, i, lerp(xc + 0.0004, PX1 - 0.0004, fr), yy, ZC + 0.00006, sc, sc, sc);
    }
    ionC.instanceMatrix.needsUpdate = true;
    const iCat = SUBEN[2], iAno = SUBEN[0], gC = capas[iCat].g, gA = capas[iAno].g;
    for (let i = 0; i < ND; i++) {
      const p = (t * vel * 0.8 + H_(i, 51)) % 1, e = suave(p), sc = 0.00028 * Math.sin(PI * p) * ion * suave((des - 0.5) / 0.5);
      if (sc <= 1e-7) { ionD.setMatrixAt(i, CERO); continue; }
      const ya = capas[iCat].y1 + gC.position.y, yb = capas[iAno].y0 + gA.position.y;
      const x = lerp(PX0 + 0.003, PX1 - 0.003, H_(i, 52)), z0 = lerp(PZ0 + 0.003, PZ1 - 0.003, H_(i, 53));
      const yy = carga ? lerp(ya, yb, e) : lerp(yb, ya, e), zz = z0 + (carga ? lerp(gC.position.z, gA.position.z, e) : lerp(gA.position.z, gC.position.z, e));
      poner(ionD, i, x, yy, zz, sc, sc, sc);
    }
    ionD.instanceMatrix.needsUpdate = true;
    // anclas
    anclas.bolsa.position.copy(def(BX, H0, 0, inf, tmp)); anclas.bolsa.position.y += 0.0001;
    anclas.gas.position.set(BX, (YTOP + def(BX, H0, 0, inf, tmp).y) / 2, 0);
    const enCapa = (a, i) => {
      if (des > 0.5 && nivel[i]) { const g = capas[i].g; a.position.set(PX1 - 0.006, (capas[i].y0 + capas[i].y1) / 2 + g.position.y, PZ1 + g.position.z); }
      else a.position.set(Math.min(xc, PX1), (capas[i].y0 + capas[i].y1) / 2, (ZC + PZ1) / 2);
    };
    enCapa(aCat, des > 0.5 ? SUBEN[2] : IC); enCapa(aAno, des > 0.5 ? SUBEN[0] : IA); enCapa(aSep, des > 0.5 ? SUBEN[1] : IS);
    aEle.position.set(Math.min(xc, PX1) + 0.0001, (Y0 + YTOP) / 2, ZC + (PZ1 - ZC) * 0.25);
  }
  aplicar(0);
  K.alCuadro(aplicar);
  api.medidas = { largo: X1 - SX0, ancho: LZ + 0.0004, grosor: H0, grosorInflada: H0 + BT + BB, pila: { desde: Y0, hasta: YTOP },
    pestanas: { positivo: [-0.0362, 0.00134, PZ.positivo], negativo: [-0.0362, 0.00134, PZ.negativo] } };
  return api;

  // ================================================================== CILÍNDRICA 18650
  function cilindrica() {
    const Rc = 0.00915, Hc = 0.0645, HB = 0.065, seg = K.segmentos(96), tq = new THREE.Vector3();
    const g = new THREE.Group(); raiz.add(g);
    const acostada = op.postura === "acostada";
    if (acostada) { g.rotation.z = -PI / 2; g.position.set(-HB / 2, Rc + 0.00012, 0); }
    const v2 = (l) => l.map(([r, yy]) => new THREE.Vector2(r, yy));
    const mAcero = K.mat("metal", "#c9ccd1", { roughness: 0.27, metalness: 1, side: THREE.DoubleSide, unico: true });
    const mFunda = K.mat("plastico", op.color || "#2f6fd0", { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide, unico: true });
    const mAisl = K.mat("mate", "#ebe5d4", { roughness: 0.75, side: THREE.DoubleSide, unico: true });
    const mHueco = K.mat("mate", "#060607");
    const clipC = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)], clipCL = clipC.map((p) => p.clone());
    for (const m of [mAcero, mFunda, mAisl]) { m.clippingPlanes = clipC; m.clipIntersection = true; }
    const torno = (pts, m) => { const o = K.malla(new THREE.LatheGeometry(v2(pts), seg), m); g.add(o); return o; };
    torno([[0, 0.0001], [Rc - 0.0009, 0.0001], [Rc - 0.0003, 0.00028], [Rc, 0.0009], [Rc, Hc - 0.0043], [Rc - 0.0007, Hc - 0.0037],
      [Rc - 0.0007, Hc - 0.0031], [Rc - 0.00005, Hc - 0.0024], [Rc - 0.0001, Hc - 0.0011], [Rc - 0.0007, Hc - 0.0002],
      [Rc - 0.0015, Hc], [0.0074, Hc - 0.0001], [0.0071, Hc - 0.0004], [0.0046, Hc - 0.0004]], mAcero);
    const e = 0.00012;
    torno([[Rc - 0.0015, 0.00002], [Rc - 0.0005, 0.00006], [Rc + e, 0.0007], [Rc + e, Hc - 0.0043], [Rc - 0.0007 + e, Hc - 0.0036],
      [Rc - 0.0007 + e, Hc - 0.0032], [Rc + e * 0.6, Hc - 0.0024], [Rc + e * 0.5, Hc - 0.0011], [Rc - 0.0006, Hc + 0.00008], [Rc - 0.0013, Hc + 0.00014]], mFunda);
    torno([[0.0045, Hc - 0.00036], [0.0076, Hc - 0.00036], [0.0076, Hc + 0.00004], [0.0045, Hc + 0.00004], [0.0045, Hc - 0.00036]], mAisl);
    torno([[0, HB], [0.0038, HB], [0.0042, HB - 0.00025], [0.0042, Hc - 0.0006], [0.0044, Hc - 0.0005], [0.0044, Hc - 0.0007]], mAcero);
    for (let i = 0; i < 4; i++) {                                     // respiraderos del casquete
      const a = i * PI / 2 + PI / 4, o = caja(0.0011, 0.00035, 0.00008, mHueco, Math.cos(a) * 0.00423, HB - 0.00075, Math.sin(a) * 0.00423, g);
      o.rotation.y = -a + PI / 2;
    }
    K.soldarCosturas(g);
    // rollo de electrodos para el corte: sectores anulares sólidos (con sus caras de corte)
    const rollo = new THREE.Group(); g.add(rollo);
    const capasR = [[mGrafito, 0.00018], [mCobre, 0.00006], [mGrafito, 0.00018], [mSeparador, 0.0001], [mCatodo, 0.00016], [mAluminio, 0.00005], [mCatodo, 0.00016], [mSeparador, 0.0001]];
    const ri0 = 0.0011, ri1 = Rc - 0.00028, yR0 = 0.0012, yR1 = Hc - 0.0052;
    const mallasR = new Map();
    for (const [m] of capasR) if (!mallasR.has(m)) { const o = K.malla(new THREE.BufferGeometry(), m); rollo.add(o); mallasR.set(m, o); }
    function sector(arr, r1, r2, a0, a1, n) {
      const P = (r, a, yy) => [r * Math.cos(a), yy, r * Math.sin(a)], quad = (A, B, C, D) => { arr.push(...A, ...B, ...C, ...A, ...C, ...D); };
      for (let i = 0; i < n; i++) {
        const u0 = lerp(a0, a1, i / n), u1 = lerp(a0, a1, (i + 1) / n);
        quad(P(r2, u0, yR0), P(r2, u0, yR1), P(r2, u1, yR1), P(r2, u1, yR0));
        quad(P(r1, u1, yR0), P(r1, u1, yR1), P(r1, u0, yR1), P(r1, u0, yR0));
        quad(P(r1, u0, yR1), P(r2, u0, yR1), P(r2, u1, yR1), P(r1, u1, yR1));
        quad(P(r1, u1, yR0), P(r2, u1, yR0), P(r2, u0, yR0), P(r1, u0, yR0));
      }
      quad(P(r1, a0, yR0), P(r1, a0, yR1), P(r2, a0, yR1), P(r2, a0, yR0));
      quad(P(r2, a1, yR0), P(r2, a1, yR1), P(r1, a1, yR1), P(r1, a1, yR0));
    }
    let angPrev = null;
    function rehacerRollo(ang) {
      if (angPrev !== null && Math.abs(ang - angPrev) < 1e-5) return;
      angPrev = ang;
      const listas = new Map();
      for (const m of mallasR.keys()) listas.set(m, []);
      let r = ri0, k = 0;
      while (r < ri1 - 1e-6) {
        const [m, th] = capasR[k % capasR.length], r2 = Math.min(ri1, r + th);
        sector(listas.get(m), r, r2, ang, 2 * PI, Math.max(8, Math.round(K.segmentos(72) * (2 * PI - ang) / (2 * PI))));
        r = r2; k++;
      }
      for (const [m, arr] of listas) {
        const o = mallasR.get(m), q = new THREE.BufferGeometry();
        q.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)); q.computeVertexNormals();
        o.geometry.dispose(); o.geometry = q;
      }
    }
    ancla("positivo", g).position.set(0, HB + 0.0002, 0);
    ancla("negativo", g).position.set(0, 0, 0);
    ancla("funda", g).position.set(0, Hc * 0.5, Rc + 0.0002);
    ancla("aislante", g).position.set(0, Hc + 0.0001, 0.006);
    const aC = ancla("catodo", g), aA = ancla("anodo", g), aS = ancla("separador", g);
    const capasC = []; { let r = ri0, k = 0; while (r < ri1 - 1e-6) { const th = capasR[k % 8][1]; capasC.push({ k: k % 8, r: r + th / 2 }); r += th; k++; } }
    const radioDe = (ks) => { const c = capasC.filter((c) => ks.includes(c.k)); return c[Math.floor(c.length * 0.6)].r; };
    const rCat = radioDe([4, 6]), rAno = radioDe([0, 2]), rSep = radioDe([3, 7]);
    function aplicarC() {
      const cor = sat(api.corte), cal = sat(api.calor), ang = suave(cor) * PI / 2;
      rollo.visible = cor > 0.001;
      if (rollo.visible) rehacerRollo(ang);
      raiz.updateMatrixWorld(true);
      if (cor > 0.001) { clipCL[0].set(tq.set(0, 0, -1), 0); clipCL[1].set(tq.set(-Math.sin(ang), 0, Math.cos(ang)), 0); }
      else { clipCL[0].set(tq.set(0, 0, -1), 1); clipCL[1].set(tq.set(0, 0, 1), 1); }
      for (let i = 0; i < 2; i++) clipC[i].copy(clipCL[i]).applyMatrix4(g.matrixWorld);
      const col = calorColor(cal), cP = sat(cal * 1.6), cB = sat((cal - 0.2) / 0.8);
      for (const m of internos) { m.emissive.copy(col); m.emissiveIntensity = cP * (m === mSeparador ? 0.55 : 1.4); }
      mFunda.emissive.copy(col); mFunda.emissiveIntensity = cB * 0.6;
      const yA = (yR0 + yR1) * 0.55, a = ang > 0.01 ? ang : 0.6;
      for (const [o, r] of [[aC, rCat], [aA, rAno], [aS, rSep]]) o.position.set(r * Math.cos(a), yA, r * Math.sin(a) + 0.0001);
    }
    aplicarC();
    K.alCuadro(aplicarC);
    api.medidas = { diametro: 2 * Rc, alto: HB };
    api.capas = [];
    return api;
  }
});
