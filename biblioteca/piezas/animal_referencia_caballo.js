/* BIBLIOTECA · animal_referencia_caballo — caballo de silla (castaño oscuro) modelado CONTRA UNA REFERENCIA: prueba de
 * concepto del método para el lote de animales. Formas, proporciones y uniones tomadas de las siluetas de un modelo de
 * referencia (perfil exacto, frente, trasera y tres cuartos de su giro de 360°); no copia mallas ni texturas.
 * Origen en el suelo entre las cuatro patas; frente +z; su izquierda +x. Alzada a la cruz 1,60 m. Requiere fauna.js.
 *
 * const c = VMBiblioteca.crear("animal_referencia_caballo", {en: V}).api;
 * c.recorrer({puntos: [[0, -6], [0, 6]], andar: "caminar"});   // motor común de VMFauna (pisadas fijas)
 * c.posar("pie"); c.posar("caminar", 0.3);
 * Parámetros: capa ("castano" | "alazan" | "negro" | "tordo") · color (pelaje; null = el de la capa) · detalle
 *   ("alto" | "bajo") · semilla.
 * api (común de VMFauna.animal): recorrer, ciclo, posar(nombre, fase), colocar, mirar, cola, orejas, ojos… ·
 *   medidas {alzada, alto, largo, ancho} · costo {vertices, triangulos, ms} · REF (datos medidos).
 *
 * Método (datos en REF, en PÍXELES de la vista de perfil de referencia, 1920 × 1080, cabeza a la derecha):
 *  1. La silueta de perfil se segmentó y se leyeron, columna por columna, la línea dorsal y la ventral del tronco, el
 *     borde superior (crin) e inferior (garganta) del cuello y los contornos de cabeza y patas; las articulaciones
 *     (encuentro, codo, rodilla, menudillo, cadera, babilla, corvejón) se marcaron sobre la misma imagen.
 *  2. px → m: escala S = 427 px/m (alzada 1,60 m = 684 px), suelo en y = 960 px, centro entre cascos en x = 785 px.
 *  3. Anchos de las vistas frontal y trasera (corregidos por perspectiva).
 *  4. Piel = volúmenes con distancia firmada fundidos con mezcla suave (VMFauna.mallar: una sola malla continua,
 *     normales del gradiente): tronco y cuello como SECCIONES elípticas por estación (conos redondeados entre los
 *     pares dorsal/ventral medidos), y masas anatómicas (escápula, brazo, antebrazo, rodilla, caña, menudillo,
 *     cuartilla, casco; grupa, muslo, babilla, pierna, corvejón).
 *  5. Cabeza POR SECCIONES a lo largo del eje nuca-hocico (volumen propio): bordes del perfil medidos por estación,
 *     contorno anatómico por altura (frente plana, ganachas, surco mandibular) y huesos como deformación de la sección
 *     (órbita, fosa supraorbitaria, cresta facial, masetero, ala del ollar); orejas en hoja enrollada con la concha
 *     hacia delante; ollares en coma y comisura. Se malla con una copia de VMFauna.mallar que acepta esos volúmenes.
 */
VMBiblioteca.definir("animal_referencia_caballo", /*META*/{
  "id": "animal_referencia_caballo",
  "nombre": "Caballo (contra referencia)",
  "categoria": "animales",
  "etiquetas": ["caballo", "equino", "yegua", "potro", "animal", "granja", "campo", "referencia"],
  "descripcion": "Caballo de silla a escala real modelado contra las siluetas de una referencia de perfil, frente y trasera: tronco y cuello por secciones medidas, masas anatómicas fundidas en una sola malla continua, cascos, ollares, ojos y orejas; camina con el motor común de los animales.",
  "dimensiones": {"alto": 2.2, "largo": 2.45, "ancho": 0.65, "nota": "alzada a la cruz 1,60 m"},
  "apoyo": "suelo entre las cuatro patas; frente +z",
  "requiere": ["fauna"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "capa": {"defecto": "castano", "tipo": "texto", "opciones": ["castano", "alazan", "negro", "tordo"]},
    "color": {"defecto": null, "tipo": "color"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "semilla": {"defecto": 5, "tipo": "numero"}
  },
  "variantes": ["castano", "alazan", "negro", "tordo"],
  "presets": {"alazan": {"capa": "alazan"}, "negro": {"capa": "negro"}, "tordo": {"capa": "tordo"}},
  "animaciones": ["recorrer", "ciclo", "posar"],
  "muestras": [
    {"titulo": "perfil", "opciones": {}, "vista": {"az": -90, "el": 4}},
    {"titulo": "tres cuartos", "opciones": {}, "vista": {"az": -40, "el": 8}},
    {"titulo": "frente", "opciones": {}, "vista": {"az": 0, "el": 5}},
    {"titulo": "trasera", "opciones": {}, "vista": {"az": 180, "el": 5}},
    {"titulo": "cabeza", "opciones": {}, "vista": {"az": -70, "el": 4, "cerca": true}},
    {"titulo": "camina", "opciones": {"capa": "alazan"}, "llamar": ["posar", "caminar", 0.3], "vista": {"az": -60, "el": 6}}
  ]
}/*FIN_META*/, function (K, op) {
  const F = window.VMFauna, THREE = window.THREE;
  if (!F) throw new Error("[animal_referencia_caballo] carga fauna.js antes");
  const { mix, suave, clamp } = F;
  const G = Math.PI / 180;
  op = op || {};
  const t0 = performance.now();

  // ================================================================ datos medidos (px de la vista de perfil)
  const REF = {
    S: 427, suelo: 960, xc: 785, alzada: 1.6,
    // línea dorsal del tronco (de la grupa a la cruz) y ventral (vientre); bajo la grupa y el pecho, el contorno lo dan
    // muslo y antebrazo
    dorso: [[380, 432], [407, 387], [427, 367], [447, 342], [467, 324], [487, 311], [507, 299], [527, 290], [547, 283], [567, 278], [587, 274], [607, 273], [627, 273], [647, 276], [667, 280], [687, 286], [707, 290], [727, 295], [747, 299], [767, 303], [787, 306], [807, 309], [827, 311], [847, 313], [867, 314], [887, 313], [907, 308], [927, 300], [947, 289], [967, 280], [990, 280], [1015, 290], [1040, 312], [1062, 345]],
    vientre: [[380, 500], [407, 548], [427, 568], [447, 574], [467, 572], [487, 565], [507, 553], [527, 542], [547, 534], [567, 528], [587, 524], [607, 521], [627, 523], [647, 530], [667, 535], [687, 543], [707, 556], [727, 567], [747, 575], [767, 581], [787, 587], [807, 589], [827, 592], [847, 594], [867, 595], [887, 594], [907, 593], [927, 592], [947, 590], [967, 588], [990, 592], [1015, 592], [1040, 580], [1062, 560]],
    // semiancho del tronco (m) por x
    ancho: [[380, 0.12], [410, 0.2], [450, 0.25], [500, 0.28], [560, 0.29], [650, 0.29], [760, 0.31], [860, 0.31], [940, 0.28], [1000, 0.25], [1062, 0.2]],
    // cuello: pares crin / garganta (de la cruz a la nuca) y semiancho (m)
    cuello: [[[975, 268], [1140, 545], 0.2], [[1035, 245], [1152, 462], 0.17], [[1095, 210], [1176, 392], 0.145], [[1150, 172], [1203, 343], 0.125], [[1200, 140], [1230, 307], 0.11], [[1250, 113], [1263, 288], 0.1], [[1285, 100], [1272, 262], 0.085]],
    // cabeza en su marco (eje de la nuca 1312,112 a la punta 1479,279 px): u a lo largo del eje y v perpendicular hacia
    // arriba, en px; bordes medidos en la máscara de perfil (la ganacha bajo la nuca, tapada por el cuello en la foto,
    // sale de su círculo: centro (82, −73), radio 52 px)
    cabeza: {
      eje: [[1312, 112], [1479, 279]],
      arriba: [[-6, 40], [0, 42], [10, 39], [20, 36], [30, 35], [40, 33], [50, 32], [60, 28], [70, 26], [90, 26], [100, 23], [120, 21], [140, 20], [160, 18], [180, 16], [200, 11], [212, 9], [224, 7], [232, 2], [240, -8], [248, -20], [254, -31]],
      abajo: [[-6, -28], [0, -32], [15, -48], [30, -75], [40, -102], [50, -114], [60, -121], [82, -125], [100, -121], [110, -117], [120, -112], [130, -104], [140, -96], [150, -89], [160, -86], [170, -82], [180, -77], [190, -73], [200, -70], [212, -68], [224, -70], [232, -68], [240, -60], [248, -48], [254, -31]],
      pArriba: [[0, 4], [150, 5], [195, 4.5], [225, 3], [254, 2.4]], pAbajo: [[0, 2.4], [60, 2.8], [150, 2.6], [254, 2.2]],
      // semiancho (m) a las alturas h = −1, −0,6, −0,2, 0,2, 0,6, 1 (de la vista frontal)
      anchos: [[-6, [0.03, 0.06, 0.075, 0.08, 0.075, 0.05]], [25, [0.04, 0.085, 0.1, 0.098, 0.092, 0.075]], [55, [0.045, 0.112, 0.118, 0.105, 0.098, 0.085]], [85, [0.045, 0.11, 0.115, 0.104, 0.1, 0.088]], [110, [0.04, 0.092, 0.1, 0.097, 0.085, 0.07]], [140, [0.035, 0.062, 0.078, 0.083, 0.07, 0.056]], [170, [0.034, 0.052, 0.066, 0.068, 0.06, 0.05]], [195, [0.036, 0.053, 0.062, 0.063, 0.059, 0.05]], [220, [0.045, 0.063, 0.071, 0.075, 0.073, 0.057]], [240, [0.045, 0.063, 0.07, 0.075, 0.07, 0.054]], [254, [0.035, 0.046, 0.052, 0.052, 0.046, 0.034]]],
      // huesos como deformación del semiancho (m): órbita, fosa supraorbitaria, cresta facial (lineal), surco bajo ella, masetero, ala del ollar
      relieves: [{ u: 78, h: 0.8, su: 13, sh: 0.13, a: 0.02 }, { u: 50, h: 0.93, su: 12, sh: 0.1, a: -0.012 }, { u: 95, h: 0.45, hasta: [145, 0.2], su: 10, sh: 0.1, a: 0.007 },
        { u: 105, h: 0.2, hasta: [145, 0.0], su: 12, sh: 0.1, a: -0.003 }, { u: 70, h: -0.55, su: 30, sh: 0.3, a: 0.016 }, { u: 236, h: 0.35, su: 8, sh: 0.25, a: 0.008 }],
      oreja: { base: [12, 22, 0.055], punta: [-28, 72, 0.07], ancho: 0.037, fondo: 0.034, abre: 25 },
      ojo: [1373, 167], ollar: [232, -16], comisura: [223, -44], labios: [250, -38],
    },
    // patas (articulaciones: hombro|cadera, codo|babilla, rodilla|corvejón, menudillo, centro del casco en el suelo)
    del: { J: [[1120, 470], [1025, 597], [1030, 778], [1022, 893], [1046, 966]], x: [0.17, 0.17, 0.155, 0.155, 0.16] },
    tras: { J: [[545, 425], [616, 575], [494, 768], [495, 893], [521, 966]], x: [0.2, 0.23, 0.18, 0.175, 0.175] },
  };
  const R0 = REF, S = R0.S;
  const P = (x, y) => [(x - R0.xc) / S, (R0.suelo - y) / S];        // px → [z, y] (m)
  const V3 = (x, y, l) => { const q = P(x, y); return new THREE.Vector3(l || 0, q[1], q[0]); };
  const px = (n) => n / S;
  const tabla = (arr) => { const a = arr.slice().sort((p, q) => p[0] - q[0]); return (x) => { if (x <= a[0][0]) return a[0][1]; for (let i = 0; i < a.length - 1; i++) if (x <= a[i + 1][0]) { const u = (x - a[i][0]) / (a[i + 1][0] - a[i][0]), w = u * u * (3 - 2 * u); return mix(a[i][1], a[i + 1][1], w); } return a[a.length - 1][1]; }; };
  const dorso = tabla(R0.dorso), vientre = tabla(R0.vientre), ancho = tabla(R0.ancho);
  const A = R0.alzada;

  // ================================================================ esqueleto
  const huesos = {}, lista = [];
  const hueso = (nom, p, padre) => {
    const b = new THREE.Bone(); b.name = nom; b.userData.rest = p.clone();
    if (padre) { b.position.copy(p).sub(huesos[padre].userData.rest); huesos[padre].add(b); } else b.position.copy(p);
    huesos[nom] = b; lista.push(b); return b;
  };
  hueso("pelvis", V3(545, 372), null);
  hueso("lomo", V3(700, 345), "pelvis"); hueso("torax", V3(860, 360), "lomo"); hueso("cruz", V3(985, 345), "torax");
  const cuelloJ = [V3(1065, 355), V3(1140, 290), V3(1215, 215)];
  cuelloJ.forEach((p, i) => hueso("cuello" + i, p, i ? "cuello" + (i - 1) : "cruz"));
  const Hj = V3(1292, 150);
  hueso("cabeza", Hj, "cuello2");
  const mJ = V3(1310, 230); hueso("mandibula", mJ, "cabeza");
  const colaJ = [V3(425, 368), V3(410, 420), V3(400, 490), V3(393, 560), V3(388, 630), V3(385, 705), V3(383, 772)];
  for (let i = 0; i < 6; i++) hueso("cola" + i, colaJ[i], i ? "cola" + (i - 1) : "pelvis");
  const NOMP = { del: ["humero", "radio", "metacarpo", "dedos"], tras: ["femur", "tibia", "metatarso", "pie"] };
  const Jm = {};
  for (const [nom, def, del, l] of [["DI", R0.del, true, 1], ["DD", R0.del, true, -1], ["TI", R0.tras, false, 1], ["TD", R0.tras, false, -1]]) {
    const J = def.J.map((p, k) => V3(p[0], p[1], l * def.x[k]));
    Jm[nom] = J;
    if (del) {
      hueso("escapula" + nom, V3(1000, 320, l * 0.13), "cruz");
      J.slice(0, 4).forEach((j, i) => hueso(NOMP.del[i] + nom, j, i ? NOMP.del[i - 1] + nom : "escapula" + nom));
    } else J.slice(0, 4).forEach((j, i) => hueso(NOMP.tras[i] + nom, j, i ? NOMP.tras[i - 1] + nom : "pelvis"));
  }

  // ================================================================ volúmenes
  const prims = [];
  const add = (p) => { prims.push(p); return p; };
  const xyz = (x, y, l) => V3(x, y, l).toArray();
  // reparto de la columna por z (px) → pesos de hueso
  const columna = (x) => {
    const tramos = [[545, "pelvis"], [700, "lomo"], [860, "torax"], [985, "cruz"]];
    if (x <= tramos[0][0]) return [["pelvis", 1]];
    for (let i = 0; i < 3; i++) if (x <= tramos[i + 1][0]) { const u = (x - tramos[i][0]) / (tramos[i + 1][0] - tramos[i][0]); return [[tramos[i][1], 1 - u], [tramos[i + 1][1], u]]; }
    return [["cruz", 1]];
  };
  // ---- tronco: secciones elípticas cada 18 px entre las líneas dorsal y ventral medidas
  {
    const xs = []; for (let x = 380; x <= 1062; x += 18) xs.push(x); if (xs[xs.length - 1] !== 1062) xs.push(1062);
    const sec = xs.map((x) => { const t = dorso(x), b = vientre(x), c = (t + b) / 2, h = (b - t) / 2; return { x, c, h, w: ancho(x) }; });
    for (let i = 0; i < sec.length - 1; i++) {
      const a = sec[i], b = sec[i + 1], r1 = px(a.h), r2 = px(b.h);
      add(F.cono(xyz(a.x, a.c), xyz(b.x, b.c), r1, r2, { esc: [(a.w + b.w) / (r1 + r2), 1], arriba: [0, 1, 0], k: 0.02, zona: "tronco", hueso: columna((a.x + b.x) / 2), sigma: 0.12 }));
    }
    // nalga redonda (punta del isquion) y frente del pecho (encuentro / pectorales)
    add(F.elipsoide(xyz(405, 470), [0.15, px(80), px(40)], { k: 0.06, zona: "tronco", hueso: "pelvis" }));
    for (const l of [1, -1]) add(F.elipsoide(xyz(1105, 515, l * 0.1), [0.11, px(72), px(55)], { k: 0.05, zona: "pecho", hueso: [["cruz", 0.6], ["humero" + (l > 0 ? "DI" : "DD"), 0.4]], eje: [0, -0.35, 1] }));
    // cruz (apófisis) y lomo: continuidad de la línea dorsal sobre los hombros
    add(F.elipsoide(xyz(980, 300), [0.08, px(30), px(70)], { k: 0.05, zona: "tronco", hueso: "cruz" }));
  }
  // ---- cuello: secciones entre crin y garganta
  {
    const C = R0.cuello.map(([d, v, w]) => ({ c: [(d[0] + v[0]) / 2, (d[1] + v[1]) / 2], r: Math.hypot(d[0] - v[0], d[1] - v[1]) / 2, up: [d[0] - v[0], d[1] - v[1]], w }));
    const hc = ["cruz", "cuello0", "cuello0", "cuello1", "cuello1", "cuello2", "cabeza"];
    for (let i = 0; i < C.length - 1; i++) {
      const a = C[i], b = C[i + 1], r1 = px(a.r), r2 = px(b.r), up = [0, -(a.up[1] + b.up[1]), a.up[0] + b.up[0]];
      add(F.cono(xyz(a.c[0], a.c[1]), xyz(b.c[0], b.c[1]), r1, r2, { esc: [(a.w + b.w) / (r1 + r2), 1], arriba: up, k: i === 0 ? 0.08 : 0.03, zona: "cuello", hueso: [[hc[i], 0.5], [hc[i + 1], 0.5]], sigma: 0.1 }));
    }
    // borde de la crin: el cuello del caballo es más estrecho arriba
    for (let i = 1; i < C.length - 1; i++) {
      const d = R0.cuello[i][0];
      add(F.elipsoide(xyz(d[0] + 4, d[1] + 22), [0.05, px(26), px(40)], { k: 0.04, zona: "crin", hueso: hc[i] }));
    }
  }
  // ---- cabeza POR SECCIONES a lo largo del eje cráneo-hocico (volumen propio t = 10) y orejas en hoja enrollada (t = 11).
  // Cada estación: borde superior e inferior medidos en el perfil (REF.cabeza.arriba / abajo, px perpendiculares al eje
  // desde la nuca) y semiancho a seis alturas (REF.cabeza.anchos, de la vista frontal); la sección es un contorno
  // anatómico (frente plana arriba, ganachas anchas abajo, surco entre las ramas de la mandíbula) y los huesos son
  // deformaciones de la sección (REF.cabeza.relieves: órbita, fosa supraorbitaria, cresta facial, masetero, ollares).
  const HC = R0.cabeza;
  const HA0 = V3(HC.eje[0][0], HC.eje[0][1]), HB0 = V3(HC.eje[1][0], HC.eje[1][1]);
  const He = HB0.clone().sub(HA0).normalize(), Hn = new THREE.Vector3(0, He.z, -He.y);
  if (Hn.y < 0) Hn.negate();
  const Hpt = (u, v, x) => HA0.clone().addScaledVector(He, u / S).addScaledVector(Hn, v / S).add(new THREE.Vector3(x || 0, 0, 0));
  const tablaH = (arr) => {          // Hermite con tangentes de Catmull-Rom sin rebasar (perfiles suaves)
    const a = arr.slice().sort((p, q) => p[0] - q[0]), n = a.length;
    const m = a.map((p, k) => { if (k === 0 || k === n - 1) return 0; const d0 = a[k][1] - a[k - 1][1], d1 = a[k + 1][1] - a[k][1]; return d0 * d1 <= 0 ? 0 : (a[k + 1][1] - a[k - 1][1]) / (a[k + 1][0] - a[k - 1][0]); });
    return (x) => {
      if (x <= a[0][0]) return a[0][1]; if (x >= a[n - 1][0]) return a[n - 1][1];
      let i = 0; while (i < n - 2 && x > a[i + 1][0]) i++;
      const hh = a[i + 1][0] - a[i][0], t = (x - a[i][0]) / hh, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * a[i][1] + (t3 - 2 * t2 + t) * hh * m[i] + (-2 * t3 + 3 * t2) * a[i + 1][1] + (t3 - t2) * hh * m[i + 1];
    };
  };
  const loftCabeza = (() => {
    const fTop = tablaH(HC.arriba), fBot = tablaH(HC.abajo), pTop = tablaH(HC.pArriba), pBot = tablaH(HC.pAbajo);
    const HS = [-1, -0.6, -0.2, 0.2, 0.6, 1];
    const fW = HS.map((_, k) => tablaH(HC.anchos.map((r) => [r[0], r[1][k]])));
    const anchoEn = (u, h) => {          // semiancho (m) a la altura normalizada h, con los relieves óseos
      let i = 0; while (i < HS.length - 2 && h > HS[i + 1]) i++;
      const w0 = fW[i](u), w1 = fW[i + 1](u), t = clamp((h - HS[i]) / (HS[i + 1] - HS[i]), 0, 1);
      let w = mix(w0, w1, t * t * (3 - 2 * t));
      for (const r of HC.relieves) {
        let du, dh;
        if (r.hasta) {            // relieve lineal (cresta): distancia al segmento en (u, h) normalizados
          const ax = r.u / r.su, ay = r.h / r.sh, bx = r.hasta[0] / r.su, by = r.hasta[1] / r.sh, qx = u / r.su, qy = h / r.sh;
          const L2 = (bx - ax) ** 2 + (by - ay) ** 2, tt = clamp(((qx - ax) * (bx - ax) + (qy - ay) * (by - ay)) / L2, 0, 1);
          du = qx - (ax + tt * (bx - ax)); dh = qy - (ay + tt * (by - ay));
        } else { du = (u - r.u) / r.su; dh = (h - r.h) / r.sh; }
        w += r.a * Math.exp(-(du * du + dh * dh));
      }
      return Math.max(0.004, w);
    };
    const U0 = HC.arriba[0][0], U1 = HC.arriba[HC.arriba.length - 1][0], DU = 2, NF = 48, NH = 56;
    const est = [];
    for (let u = U0; u <= U1 + 1e-6; u += DU) {
      const top = fTop(u), bot = fBot(u), c = (top + bot) / 2 / S, hh = Math.max(0.5, (top - bot) / 2) / S;
      const kE = u > U1 - 26 ? Math.sqrt(clamp(hh * S / 24, 0, 1)) : 1;      // la punta del hocico se cierra redonda
      const pt = pTop(u), pb = pBot(u);
      const cont = [];             // contorno derecho de abajo (h = −1) a arriba (h = 1): [x, w relativo al centro]
      for (let k = 0; k <= NH; k++) {
        const h = -1 + 2 * k / NH, f = h > 0 ? Math.pow(1 - Math.pow(h, pt), 1 / pt) : Math.pow(1 - Math.pow(-h, pb), 1 / pb);
        cont.push([anchoEn(u, h) * f * kE, h * hh]);
      }
      const R = new Float32Array(NF + 1);
      for (let j = 0; j <= NF; j++) {       // φ = 0 arriba … π abajo
        const ph = j / NF * Math.PI, dx = Math.sin(ph), dy = Math.cos(ph);
        let best = 0;
        for (let k = 0; k < NH; k++) {
          const a = cont[k], b = cont[k + 1], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex;
          if (Math.abs(den) < 1e-12) continue;
          const t = (a[0] * ey - a[1] * ex) / den, s = (a[0] * dy - a[1] * dx) / den;
          if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) best = Math.max(best, t);
        }
        R[j] = best;
      }
      est.push({ u, c, R, hh });
    }
    const p = { op: "u", k: 0.035, zona: "cabeza", huesos: [["cabeza", 1]], sigma: 0.03, ruido: null, t: 10, est, U0, U1, DU, NF };
    // caja
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const st of est) {
      let rm = 0; for (const r of st.R) rm = Math.max(rm, r);
      for (const sv of [-1, 1]) for (const sx of [-1, 1]) {
        const q = Hpt(st.u, st.c * S + sv * rm * S, sx * rm);
        mn[0] = Math.min(mn[0], q.x); mn[1] = Math.min(mn[1], q.y); mn[2] = Math.min(mn[2], q.z);
        mx[0] = Math.max(mx[0], q.x); mx[1] = Math.max(mx[1], q.y); mx[2] = Math.max(mx[2], q.z);
      }
    }
    const mg = p.k + 0.02;
    p.b = [mn[0] - mg, mn[1] - mg, mn[2] - mg, mx[0] + mg, mx[1] + mg, mx[2] + mg];
    return p;
  })();
  const distCabeza = (p, x, y, z) => {
    const rx = x - HA0.x, ry = y - HA0.y, rz = z - HA0.z;
    const uM = ry * He.y + rz * He.z, wM = ry * Hn.y + rz * Hn.z, up = uM * S;
    const uc = clamp(up, p.U0, p.U1), fi = (uc - p.U0) / p.DU, i0 = Math.min(p.est.length - 2, Math.floor(fi)), ft = fi - i0;
    const A_ = p.est[i0], B_ = p.est[i0 + 1];
    const c = mix(A_.c, B_.c, ft), dw = wM - c, q = Math.hypot(rx, dw);
    const ph = Math.atan2(Math.abs(rx), dw), fj = ph / Math.PI * p.NF, j0 = Math.min(p.NF - 1, Math.floor(fj)), fk = fj - j0;
    const R = mix(mix(A_.R[j0], A_.R[j0 + 1], fk), mix(B_.R[j0], B_.R[j0 + 1], fk), ft);
    const d = q - R, fuera = Math.max(p.U0 - up, up - p.U1, 0) / S;
    return fuera > 0 ? Math.hypot(Math.max(d, 0), fuera) : d;
  };
  // oreja: lámina en hoja (ancha en la base, punta fina) enrollada en concha abierta hacia delante y afuera
  const oreja = (l) => {
    const O = HC.oreja, b = Hpt(O.base[0], O.base[1], l * O.base[2]), t = Hpt(O.punta[0], O.punta[1], l * O.punta[2]);
    const ax = t.clone().sub(b), Le = ax.length(); ax.normalize();
    const f = new THREE.Vector3(l * Math.sin(O.abre * G), 0, Math.cos(O.abre * G)); f.addScaledVector(ax, -f.dot(ax)).normalize();
    const s = new THREE.Vector3().crossVectors(ax, f);
    const p = { op: "u", k: 0.022, zona: "oreja", huesos: [["cabeza", 1]], sigma: 0.02, ruido: null, t: 11, b0: b, ax, f, s, Le, W: O.ancho, T: O.fondo };
    const m = Math.max(O.ancho, O.fondo) + p.k + 0.01;
    p.b = [Math.min(b.x, t.x) - m, Math.min(b.y, t.y) - m, Math.min(b.z, t.z) - m, Math.max(b.x, t.x) + m, Math.max(b.y, t.y) + m, Math.max(b.z, t.z) + m];
    return p;
  };
  const distOreja = (p, x, y, z) => {
    const dx = x - p.b0.x, dy = y - p.b0.y, dz = z - p.b0.z;
    const a = dx * p.ax.x + dy * p.ax.y + dz * p.ax.z, sx = dx * p.s.x + dy * p.s.y + dz * p.s.z, fy = dx * p.f.x + dy * p.f.y + dz * p.f.z;
    const s01 = clamp(a / p.Le, 0, 1);
    const prof = s01 < 0.3 ? 0.82 + 0.18 * Math.sin(s01 / 0.3 * Math.PI / 2) : Math.pow(Math.cos((s01 - 0.3) / 0.7 * Math.PI / 2), 0.8);
    const w = Math.max(0.0015, p.W * prof), t = Math.max(0.0015, p.T * prof);
    const dO = (Math.hypot(sx / w, fy / t) - 1) * Math.min(w, t);
    const kc = suave(0.04, 0.16, s01) * suave(0.98, 0.85, s01);            // concha: abierta en casi todo el largo
    const wi = w * 0.64 * kc + 1e-4, ti = t * 0.6 * kc + 1e-4;
    const dI = (Math.hypot(sx / wi, (fy - t * 0.55) / ti) - 1) * Math.min(wi, ti);
    const d = kc > 0.02 ? Math.max(dO, -dI) : dO;
    return Math.max(d, -a, a - p.Le);
  };
  const D2 = (p, x, y, z) => (p.t === 10 ? distCabeza(p, x, y, z) : p.t === 11 ? distOreja(p, x, y, z) : F.dist(p, x, y, z));
  const smin2 = (a, b, k) => { if (k <= 0) return Math.min(a, b); const hh = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - hh * hh * k * 0.25; };
  const campo2 = (ps, x, y, z) => {
    let a = 1e3;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (x < p.b[0] || x > p.b[3] || y < p.b[1] || y > p.b[4] || z < p.b[2] || z > p.b[5]) continue;
      const d = D2(p, x, y, z);
      a = p.op === "u" ? smin2(a, d, p.k) : -smin2(-a, d, p.k);
    }
    return a;
  };
  const superficie2 = (ps, desde, dir, maxL) => {
    const d = dir.clone().normalize(), p = desde.clone(), paso = maxL / 300;
    let prev = campo2(ps, p.x, p.y, p.z);
    for (let i = 0; i < 300; i++) {
      const q = p.clone().addScaledVector(d, paso), v = campo2(ps, q.x, q.y, q.z);
      if (prev < 0 && v >= 0) return p.addScaledVector(d, paso * prev / (prev - v));
      p.copy(q); prev = v;
    }
    return p;
  };
  add(loftCabeza);
  const cab = [loftCabeza];
  for (const l of [1, -1]) add(oreja(l));
  // tupé y nacimiento de la crin en la nuca
  add(F.elipsoide(Hpt(22, 36, 0).toArray(), [0.03, 0.01, 0.04], { k: 0.02, zona: "crin", hueso: "cabeza", eje: He.toArray(), arriba: Hn.toArray() }));
  // ollares en coma (hendidura abierta hacia delante y afuera, cola que sube hacia atrás) y boca
  for (const l of [1, -1]) {
    const [ou, ov] = HC.ollar;
    const dir = new THREE.Vector3(l, 0, 0).addScaledVector(He, 0.55).normalize();
    const sup = superficie2(cab, Hpt(ou, ov, 0), dir, 0.2);
    const cola = He.clone().multiplyScalar(-0.55).addScaledVector(Hn, 0.83).normalize();
    add(F.elipsoide(sup.clone().addScaledVector(dir, -0.006).toArray(), [0.012, 0.013, 0.024], { op: "s", k: 0.01, zona: "ollar", eje: cola.toArray(), arriba: dir.toArray() }));
    add(F.elipsoide(sup.clone().addScaledVector(dir, -0.007).addScaledVector(cola, 0.026).toArray(), [0.006, 0.008, 0.014], { op: "s", k: 0.008, zona: "ollar", eje: cola.toArray(), arriba: dir.toArray() }));
    // borde del ollar (ala): realce alrededor
    add(F.elipsoide(sup.clone().addScaledVector(dir, -0.002).addScaledVector(He, -0.012).toArray(), [0.008, 0.007, 0.028], { k: 0.012, zona: "cabeza", hueso: "cabeza", eje: cola.toArray(), arriba: dir.toArray() }));
  }
  {
    const [u0, v0] = HC.comisura, [u1, v1] = HC.labios;
    const c = Hpt((u0 + u1) / 2 + 10, (v0 + v1) / 2, 0), dirB = Hpt(u1, v1).sub(Hpt(u0, v0)).normalize();
    add(F.elipsoide(c.toArray(), [0.07, 0.0035, px(u1 - u0) / 2 + 0.03], { op: "s", k: 0.006, zona: "boca", eje: dirB.toArray(), arriba: Hn.toArray() }));
  }
  // ---- patas
  const pata = (nom, del) => {
    const J = Jm[nom], l = nom[1] === "I" ? 1 : -1, n = del ? NOMP.del : NOMP.tras, h = (i) => n[i] + nom;
    const at = (j, dx, dy, dl) => { const p = J[j].clone(); p.z += px(dx); p.y -= px(dy); p.x += l * (dl || 0); return p.toArray(); };
    if (del) {
      // escápula (plana, inclinada) y brazo
      add(F.cono(xyz(1005, 330, l * 0.15), xyz(1100, 455, l * 0.18), px(52), px(42), { esc: [0.42, 1], arriba: [0, 0, 1], k: 0.07, zona: "hombro", hueso: [["escapula" + nom, 0.8], ["cruz", 0.2]] }));
      add(F.cono(at(0, -5, 0), at(1, 8, -8), px(44), px(36), { esc: [0.62, 1], arriba: [0, 0, 1], k: 0.06, zona: "brazo", hueso: h(0) }));
      add(F.elipsoide(at(1, -12, 30, -0.01), [0.07, px(48), px(40)], { k: 0.05, zona: "brazo", hueso: [[h(0), 0.6], ["escapula" + nom, 0.4]] }));   // tríceps
      add(F.esfera(at(1, -22, 2), px(20), { k: 0.03, zona: "brazo", hueso: h(1) }));        // codo
      // antebrazo (musculoso arriba, se afina hacia la rodilla)
      add(F.cono(at(1, 0, 0), at(2, 0, -14), px(44), px(23), { esc: [0.74, 1], arriba: [0, 0, 1], k: 0.03, zona: "antebrazo", hueso: h(1) }));
      add(F.elipsoide(at(1, 6, 55), [0.05, px(55), px(30)], { k: 0.03, zona: "antebrazo", hueso: h(1) }));
      add(F.elipsoide(at(2, 3, 0), [0.045, px(24), px(23)], { k: 0.025, zona: "pata", hueso: [[h(1), 0.5], [h(2), 0.5]] }));     // rodilla (carpo)
    } else {
      // muslo (bíceps femoral y semitendinoso) y babilla
      add(F.cono(xyz(455, 445, l * 0.2), xyz(500, 690, l * 0.16), px(78), px(36), { esc: [0.7, 1], arriba: [0, 0, 1], k: 0.07, zona: "muslo", hueso: [[h(0), 0.6], ["pelvis", 0.4]] }));
      add(F.cono(xyz(555, 430, l * 0.21), at(1, -8, 0), px(68), px(32), { esc: [0.75, 1], arriba: [0, 0, 1], k: 0.07, zona: "muslo", hueso: [[h(0), 0.7], ["pelvis", 0.3]] }));
      add(F.esfera(at(1, 0, 0, 0.01), px(22), { k: 0.04, zona: "muslo", hueso: [[h(0), 0.5], [h(1), 0.5]] }));     // rótula
      // pierna (gaskin) hacia el corvejón
      add(F.cono(at(1, -45, 20), at(2, 4, -8), px(50), px(28), { esc: [0.72, 1], arriba: [0, 0, 1], k: 0.04, zona: "pierna", hueso: h(1) }));
      add(F.cono(xyz(500, 690, l * 0.16), at(2, -26, -4), px(30), px(12), { esc: [0.7, 1], arriba: [0, 0, 1], k: 0.04, zona: "pierna", hueso: h(1) }));  // tendón de Aquiles
      add(F.elipsoide(at(2, 0, 4), [0.048, px(27), px(27)], { k: 0.025, zona: "pata", hueso: [[h(1), 0.5], [h(2), 0.5]] }));     // corvejón
      add(F.esfera(at(2, -30, -10), px(12), { k: 0.025, zona: "pata", hueso: h(1) }));        // punta del corvejón
    }
    // caña (plana de lado, profunda de frente a atrás), menudillo, cuartilla y casco
    add(F.cono(at(2, 0, 18), at(3, 0, -6), px(21), px(19), { esc: [0.6, 1], arriba: [0, 0, 1], k: 0.02, zona: "pata", hueso: h(2) }));
    add(F.cono(at(2, -10, 25), at(3, -10, -2), px(7), px(9), { k: 0.025, zona: "pata", hueso: h(2) }));       // tendones
    add(F.elipsoide(at(3, -3, 2), [0.046, px(24), px(25)], { k: 0.025, zona: "pata", hueso: [[h(2), 0.5], [h(3), 0.5]] }));   // menudillo
    const casco = J[4].clone(), cb = [casco.x, 0, casco.z];
    const cTop = [J[3].x + (casco.x - J[3].x) * 0.82, px(40), J[3].z + (casco.z - J[3].z) * 0.82];
    add(F.cono(at(3, 2, 6), cTop, px(19), px(20), { esc: [0.85, 1], k: 0.015, zona: "pata", hueso: h(3) }));     // cuartilla
    add(F.cono(cTop, [cb[0], px(6), cb[2] + px(6)], px(20), px(30), { esc: [0.92, 1], arriba: [0, 0, 1], k: 0.012, zona: "casco", hueso: h(3) }));
    add(F.elipsoide([cb[0], -0.06, cb[2]], [0.25, 0.06, 0.25], { op: "s", k: 0.006, zona: "casco" }));     // suela plana
    void at;
  };
  pata("DI", true); pata("DD", true); pata("TI", false); pata("TD", false);
  // ---- cola: maslo y cerdas (volumen aplanado de lado)
  add(F.cono(colaJ[0].toArray(), colaJ[1].toArray(), px(22), px(20), { k: 0.04, zona: "cola", hueso: "cola0" }));
  for (let i = 1; i < 6; i++) {
    const RC = [22, 34, 42, 42, 36, 20], r = RC[i];
    add(F.cono(colaJ[i].toArray(), colaJ[i + 1].toArray(), px(RC[i - 1]), px(r), { esc: [0.55, 1], arriba: [0, 0, 1], k: 0.02, zona: "cola", hueso: "cola" + i }));
  }

  // ---- ojos: grandes y laterales, asentados en la superficie de la cabeza, con su cuenca bajo la órbita
  const ojosDef = [];
  {
    const [ox, oy] = R0.cabeza.ojo;
    for (const l of [1, -1]) {
      const dir = new THREE.Vector3(l * 0.92, 0.1, 0.38).normalize();
      const sup = superficie2(cab, V3(ox, oy, 0), dir, 0.3);
      const r = 0.023, centro = sup.clone().addScaledVector(dir, -r * 0.8);
      ojosDef.push({ l, dir, centro, r });
      add(F.esfera(centro.toArray(), r * 1.06, { op: "s", k: r * 0.4, zona: "parpado" }));
    }
  }

  // ================================================================ malla, color y material
  const CAPAS = {
    castano: { cuerpo: "#2c180e", claro: "#6a3a1e", cabos: "#141010" },
    alazan: { cuerpo: "#8a4a22", claro: "#b06a35", cabos: "#6a3418" },
    negro: { cuerpo: "#1a1513", claro: "#2c2420", cabos: "#0f0c0b" },
    tordo: { cuerpo: "#8e8e8c", claro: "#c9c8c4", cabos: "#3a3a3a" },
  };
  const capa = CAPAS[op.capa] || CAPAS.castano;
  const cCu = F.tono(K, op.color || capa.cuerpo), cCl = F.tono(K, capa.claro), cCa = F.tono(K, capa.cabos);
  const cCasco = F.tono(K, "#2a2522"), cHoc = F.tono(K, "#2a1d18"), cOll = F.tono(K, "#120d0c"), cInt = F.tono(K, "#3a2a24");
  const rgb = (c) => [c.r, c.g, c.b];
  const lerp3 = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];
  const pintar = (i) => {
    let c = rgb(cCu);
    // flancos y vientre algo más claros (bayo), dorso más oscuro
    const yh = i.y / A;
    c = lerp3(c, rgb(cCl), 0.55 * suave(0.35, -0.6, i.ny) * suave(0.25, 0.42, yh) * suave(0.85, 0.6, yh) * (i.zona === "tronco" || i.zona === "muslo" ? 1 : 0.4));
    // cabos negros: patas por debajo del antebrazo / pierna, crin, cola, orejas
    const cabo = suave(0.62, 0.5, yh) * (i.zona === "tronco" || i.zona === "pecho" ? 0 : 1);
    c = lerp3(c, rgb(cCa), Math.max(cabo, i.zona === "cola" || i.zona === "crin" ? 1 : 0, i.zona === "oreja" ? 0.6 : 0));
    if (i.zona === "cuello" && i.ny > 0.55) c = lerp3(c, rgb(cCa), suave(0.55, 0.8, i.ny));
    if (i.zona === "hocico") c = lerp3(c, rgb(cHoc), 0.7);
    if (i.zona === "cabeza") { const uh = ((i.y - HA0.y) * He.y + (i.z - HA0.z) * He.z) * S; c = lerp3(c, rgb(cHoc), 0.75 * suave(185, 225, uh)); }
    if (i.zona === "ollar" || i.zona === "boca") c = rgb(cOll);
    if (i.zona === "oreja_int") c = rgb(cInt);
    if (i.zona === "casco" || (i.zona === "pata" && i.y < 0.05)) c = rgb(cCasco);
    return { c, m: 0, s: i.z };
  };
  // mallado de VMFauna.mallar con los volúmenes propios de la cabeza y las orejas (D2)
    const BIG = 1e3, smin = smin2, smax = (a, b, k) => -smin2(-a, -b, k);
  const dentro = (p, x, y, z) => x >= p.b[0] && x <= p.b[3] && y >= p.b[1] && y <= p.b[4] && z >= p.b[2] && z <= p.b[5];
  const mallar2 = function (prims, h, opc) {
    opc = opc || {};
    const U = prims.filter((p) => p.op === "u");
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const p of U) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], p.b[a]); mx[a] = Math.max(mx[a], p.b[a + 3]); }
    let nx, ny, nz;
    for (let it = 0; it < 6; it++) {
      nx = Math.ceil((mx[0] - mn[0]) / h) + 4; ny = Math.ceil((mx[1] - mn[1]) / h) + 4; nz = Math.ceil((mx[2] - mn[2]) / h) + 4;
      if (nx * ny * nz <= 9.5e6) break;
      h *= Math.cbrt(nx * ny * nz / 9.0e6);
    }
    const o0 = mn[0] - 2 * h, o1 = mn[1] - 2 * h, o2 = mn[2] - 2 * h;
    const N = nx * ny * nz, sz = nx * ny, g = new Float32Array(N).fill(BIG);
    for (const p of prims) {
      const i0 = Math.max(0, Math.floor((p.b[0] - o0) / h)), i1 = Math.min(nx - 1, Math.ceil((p.b[3] - o0) / h));
      const j0 = Math.max(0, Math.floor((p.b[1] - o1) / h)), j1 = Math.min(ny - 1, Math.ceil((p.b[4] - o1) / h));
      const k0 = Math.max(0, Math.floor((p.b[2] - o2) / h)), k1 = Math.min(nz - 1, Math.ceil((p.b[5] - o2) / h));
      const u = p.op === "u";
      for (let k = k0; k <= k1; k++) {
        const z = o2 + k * h;
        for (let j = j0; j <= j1; j++) {
          const y = o1 + j * h; let b = j * nx + k * sz + i0;
          for (let i = i0; i <= i1; i++, b++) {
            const d = D2(p, o0 + i * h, y, z), a = g[b];
            g[b] = u ? smin(a, d, p.k) : smax(a, -d, p.k);
          }
        }
      }
    }
    // vértices: uno por celda que cruza la superficie
    const celda = new Int32Array(N).fill(-1), P = [];
    const off = [0, 1, nx, nx + 1, sz, sz + 1, sz + nx, sz + nx + 1];
    const co = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
    const ar = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const v = new Float64Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const b = i + j * nx + k * sz; let m = 0;
      for (let c = 0; c < 8; c++) { v[c] = g[b + off[c]]; if (v[c] < 0) m |= 1 << c; }
      if (m === 0 || m === 255) continue;
      let ax = 0, ay = 0, az = 0, n = 0;
      for (let e = 0; e < 12; e++) {
        const a = ar[e][0], c = ar[e][1];
        if ((v[a] < 0) !== (v[c] < 0)) {
          const t = v[a] / (v[a] - v[c]);
          ax += co[a][0] + t * (co[c][0] - co[a][0]); ay += co[a][1] + t * (co[c][1] - co[a][1]); az += co[a][2] + t * (co[c][2] - co[a][2]); n++;
        }
      }
      celda[b] = P.length / 3;
      P.push(o0 + (i + ax / n) * h, o1 + (j + ay / n) * h, o2 + (k + az / n) * h);
    }
    const I = [];
    // orden fijo por eje: (c0, c1, c2, c3) tiene la normal hacia +eje; si lo de adentro está del lado bajo, va así
    const quad = (c0, c1, c2, c3, eje, adentroBajo) => {
      if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) return;
      if (adentroBajo) I.push(c0, c1, c2, c0, c2, c3); else I.push(c0, c2, c1, c0, c3, c2);
    };
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const b = i + j * nx + k * sz, a0 = g[b] < 0;
      if (i < nx - 1 && j > 0 && k > 0 && a0 !== (g[b + 1] < 0)) quad(celda[b - nx - sz], celda[b - sz], celda[b], celda[b - nx], 0, a0);
      if (j < ny - 1 && i > 0 && k > 0 && a0 !== (g[b + nx] < 0)) quad(celda[b - 1 - sz], celda[b - 1], celda[b], celda[b - sz], 1, a0);
      if (k < nz - 1 && i > 0 && j > 0 && a0 !== (g[b + sz] < 0)) quad(celda[b - 1 - nx], celda[b - nx], celda[b], celda[b - 1], 2, a0);
    }
    // proyección a la superficie exacta y normales del gradiente
    const nv = P.length / 3, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3);
    const e = h * 0.3;
    const grad = (x, y, z, out) => {
      const a = campo2(prims, x + e, y - e, z - e), b = campo2(prims, x - e, y - e, z + e), c = campo2(prims, x - e, y + e, z - e), d = campo2(prims, x + e, y + e, z + e);
      out[0] = a - b - c + d; out[1] = -a - b + c + d; out[2] = -a + b - c + d;
      const l = Math.hypot(out[0], out[1], out[2]) || 1; out[0] /= l; out[1] /= l; out[2] /= l;
    };
    const gr = [0, 0, 0];
    for (let q = 0; q < nv; q++) {
      let x = P[q * 3], y = P[q * 3 + 1], z = P[q * 3 + 2];
      for (let it = 0; it < 2; it++) {
        const f = clamp(campo2(prims, x, y, z), -h, h);
        grad(x, y, z, gr);
        x -= gr[0] * f; y -= gr[1] * f; z -= gr[2] * f;
      }
      grad(x, y, z, gr);
      pos[q * 3] = x; pos[q * 3 + 1] = y; pos[q * 3 + 2] = z;
      nor[q * 3] = gr[0]; nor[q * 3 + 1] = gr[1]; nor[q * 3 + 2] = gr[2];
    }
    // zonas, pesos de piel y color
    const zonas = [...new Set(prims.filter((p) => p.zona).map((p) => p.zona))];
    const dz = {}, col = new Float32Array(nv * 3), pat = new Float32Array(nv * 2);
    const hb = opc.huesos;
    const sI = hb ? new Uint16Array(nv * 4) : null, sW = hb ? new Float32Array(nv * 4) : null;
    const dp = new Float64Array(prims.length);
    const acc = new Map();
    const info = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, zona: null, d: (zn) => (dz[zn] === undefined ? Infinity : dz[zn]) };
    for (let q = 0; q < nv; q++) {
      const x = pos[q * 3], y = pos[q * 3 + 1], z = pos[q * 3 + 2];
      for (const zn of zonas) dz[zn] = Infinity;
      let dmin = Infinity, zona = null;
      for (let i = 0; i < prims.length; i++) {
        const p = prims[i];
        if (!dentro(p, x, y, z)) { dp[i] = Infinity; continue; }
        const d = D2(p, x, y, z); dp[i] = d;
        if (p.op === "u") {
          if (p.zona && d < dz[p.zona]) dz[p.zona] = d;
          if (d < dmin) { dmin = d; zona = p.zona; }
        } else if (p.zona) { const dd = Math.abs(d); if (dd < dz[p.zona]) dz[p.zona] = dd; }
      }
      for (let i = 0; i < prims.length; i++) {      // superficie de una resta: manda su zona (interior de la boca)
        const p = prims[i];
        if (p.op === "s" && p.zona && dp[i] < h * 0.9 + p.k * 0.3) { zona = p.zona; break; }
      }
      if (hb) {
        acc.clear();
        let dm = Infinity;
        for (let i = 0; i < prims.length; i++) if (prims[i].op === "u" && prims[i].huesos && dp[i] < dm) dm = dp[i];
        for (let i = 0; i < prims.length; i++) {
          const p = prims[i];
          if (p.op !== "u" || !p.huesos || dp[i] === Infinity) continue;
          const sg = p.sigma || Math.max(p.k * 0.5, h * 1.2);
          const w = Math.exp(-(dp[i] - dm) / sg);
          if (w < 1e-3) continue;
          for (const [nb, f] of p.huesos) acc.set(nb, (acc.get(nb) || 0) + w * f);
        }
        const lista = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
        const tot = lista.reduce((s, a) => s + a[1], 0) || 1;
        for (let c = 0; c < 4; c++) {
          if (c < lista.length) { sI[q * 4 + c] = hb.get(lista[c][0]) || 0; sW[q * 4 + c] = lista[c][1] / tot; }
          else { sI[q * 4 + c] = 0; sW[q * 4 + c] = 0; }
        }
      }
      info.x = x; info.y = y; info.z = z; info.nx = nor[q * 3]; info.ny = nor[q * 3 + 1]; info.nz = nor[q * 3 + 2]; info.zona = zona;
      const r = opc.pintar ? opc.pintar(info) : null;
      const c = r ? r.c : [0.8, 0.8, 0.8];
      col[q * 3] = c[0]; col[q * 3 + 1] = c[1]; col[q * 3 + 2] = c[2];
      pat[q * 2] = r && r.m !== undefined ? r.m : 0; pat[q * 2 + 1] = r && r.s !== undefined ? r.s : z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aRest", new THREE.BufferAttribute(pos.slice(), 3));
    geo.setAttribute("aPat", new THREE.BufferAttribute(pat, 2));
    if (hb) { geo.setAttribute("skinIndex", new THREE.BufferAttribute(sI, 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(sW, 4)); }
    geo.setIndex(nv > 65000 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    geo.userData.fauna = { vertices: nv, triangulos: I.length / 3, h };
    return geo;
  };
  const nomH = new Map(lista.map((b, i) => [b.name, i]));
  const det = (op.detalle === "bajo" ? 2 : 1) / Math.max(0.5, K.tema.detalle || 1);
  const h = 0.0088 * det;
  const clave = "caballo_ref|" + h + "|" + (op.capa || "") + "|" + (op.color || "") + "|" + (K.tema.nombre || "");
  let geo = F._cacheGeo.get(clave);
  if (!geo) { geo = mallar2(prims, h, { huesos: nomH, pintar }); F._cacheGeo.set(clave, geo); }
  const mat = F.material(K, { rol: "pelo", sheen: 0.25 });
  const malla = new THREE.SkinnedMesh(geo, mat);
  malla.castShadow = true; malla.receiveShadow = true; malla.frustumCulled = false;
  const arm = new THREE.Group(); arm.name = "esqueleto";
  arm.add(huesos.pelvis); arm.add(malla);
  arm.updateMatrixWorld(true);
  const esq = new THREE.Skeleton(lista);
  malla.bind(esq);
  const ojos = ojosDef.map((d) => {
    const o = F.ojo(K, { r: d.r, iris: "#2a160c", pupila: "horizontal", tamIris: 0.46, tamPupila: 0.16, esclera: "#2a1a12", parpado: "#1e1410", borde: "#0e0a08", abre: 56, baja: 26, bajo: op.detalle === "bajo" });
    o.grupo.position.copy(d.centro).sub(Hj);
    o.grupo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.dir);
    huesos.cabeza.add(o.grupo);
    return o;
  });
  const grupo = new THREE.Group(); grupo.name = "caballo_referencia";
  grupo.add(arm);

  // ================================================================ rig para el motor común (VMFauna.animal)
  const ez = V3(1452, 284).sub(V3(1328, 140)).normalize(), ey = new THREE.Vector3(0, ez.z, -ez.y).multiplyScalar(-1);
  if (ey.y < 0) ey.negate();
  const HL = 0.6;
  const enCab = (x, y, z) => new THREE.Vector3(x * HL, 0, 0).addScaledVector(ey, y * HL).addScaledVector(ez, z * HL).add(Hj);
  const angDe = (J) => [0, 1, 2, 3].map((k) => Math.atan2(J[k + 1].z - J[k].z, J[k].y - J[k + 1].y) / G);
  const largos = (J) => [0, 1, 2, 3].map((k) => J[k + 1].distanceTo(J[k]));
  const rPie = px(14);
  const pataRig = (nom, del) => { const J = Jm[nom].map((p) => p.clone()); J[4].y = rPie; return { nom, del, huesos: (del ? NOMP.del : NOMP.tras).map((n) => n + nom), J, largos: largos(J), rPie, flex: del ? -1 : 1, ang: angDe(J) }; };
  const zS = Jm.DI[0].z, zH = Jm.TI[0].z, yS = Jm.DI[0].y, yH = Jm.TI[0].y;
  const grupaY = P(0, dorso(545))[1];
  const T = { pecho: { prof: A - P(0, vientre(900))[1] }, cadera: { prof: (grupaY - P(0, 470)[1]) / 0.92, largo: Math.max(0.05 * A, (zH - P(400, 0)[0]) / 0.32) }, cruz: 0.01 * A };
  const Sp = { nombre: "caballo", alzada: A, peso: 520, cabeza: { pitch: 50 }, cuello: { r0: 0.2 }, orejas: {}, bocaMax: 12, meneo: 8, pesoMov: 1.4 };
  const rig = {
    tipo: "cuadrupedo", S: Sp, A, grupo, arm, huesos, malla, esqueleto: esq, ojos, orejas: [], prims, cab: {}, lengua: null, dientes: [],
    ctx: { A, T, grupaY, zH, zS, yS, yH, colaJ, Hj, ey, ez, HL, espina: null, cuelloJ },
    columna: ["pelvis", "lomo", "torax", "cruz"], cuello: ["cuello0", "cuello1", "cuello2"], cola: [0, 1, 2, 3, 4, 5].map((i) => "cola" + i),
    patas: [pataRig("TI", false), pataRig("DI", true), pataRig("TD", false), pataRig("DD", true)],
    altoCadera: yH, altoHombro: yS, Hj, ez, ey, enCab, HL, aplicarExtra: null, extraReposo: null,
    pivote: new THREE.Vector3(0, mix(yH, yS, 0.5), (zS + zH) / 2), medidas: null,
  };
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  rig.medidas = { alzada: A, alto: +bb.max.y.toFixed(3), largo: +(bb.max.z - bb.min.z).toFixed(3), ancho: +(bb.max.x - bb.min.x).toFixed(3), cruz: A, cadera: yH, peso: 520, frente: +bb.max.z.toFixed(3), cola: +bb.min.z.toFixed(3) };
  const api = F.animal(K, rig, op);
  api.costo = { vertices: geo.attributes.position.count, triangulos: geo.index.count / 3, ms: +(performance.now() - t0).toFixed(1) };
  api.REF = REF;
  void clamp;
  return api;
});
