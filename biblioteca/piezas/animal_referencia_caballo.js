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
 *     cuartilla, casco; grupa, muslo, babilla, pierna, corvejón; carrillada, cráneo, hocico, ollares, orejas).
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
    cuello: [[[975, 268], [1140, 545], 0.2], [[1035, 245], [1152, 462], 0.17], [[1095, 210], [1176, 392], 0.145], [[1150, 172], [1203, 343], 0.125], [[1200, 140], [1230, 307], 0.11], [[1250, 113], [1263, 288], 0.1], [[1292, 97], [1283, 270], 0.095]],
    cabeza: {
      craneo: [1328, 132, 0.095, 42, 50], carrillo: [1318, 222, 0.112, 54, 52], frente: [1352, 150, 44],
      cara: [[1352, 150, 46, 0.085], [1405, 205, 38, 0.075], [1450, 255, 31, 0.068]], hocico: [1452, 284, 0.072, 37, 32],
      mandibula: [[1318, 250, 27, 0.1], [1385, 285, 19, 0.06], [1428, 304, 16, 0.05]], ojo: [1373, 167], ollar: [1469, 270],
      oreja: [[1332, 103], [1344, 44]], labio: [1456, 312],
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
  // ---- cabeza
  const cab = [];
  {
    const H = R0.cabeza, addC = (p) => { cab.push(p); return add(p); };
    const ez = V3(1452, 284).sub(V3(1328, 140)).normalize(), ey = new THREE.Vector3(0, ez.z, -ez.y);
    addC(F.elipsoide(xyz(H.craneo[0], H.craneo[1]), [H.craneo[2], px(H.craneo[3]), px(H.craneo[4])], { k: 0.03, zona: "cabeza", hueso: "cabeza", eje: ez.toArray(), arriba: ey.toArray() }));
    addC(F.elipsoide(xyz(H.carrillo[0], H.carrillo[1]), [H.carrillo[2], px(H.carrillo[3]), px(H.carrillo[4])], { k: 0.035, zona: "cabeza", hueso: [["cabeza", 0.8], ["mandibula", 0.2]], eje: [0, -0.2, 1] }));
    for (let i = 0; i < H.cara.length - 1; i++) {
      const a = H.cara[i], b = H.cara[i + 1];
      addC(F.cono(xyz(a[0], a[1]), xyz(b[0], b[1]), px(a[2]), px(b[2]), { esc: [(a[3] + b[3]) / px(a[2] + b[2]), 1], arriba: ey.toArray(), k: 0.025, zona: "cabeza", hueso: "cabeza" }));
    }
    addC(F.elipsoide(xyz(H.hocico[0], H.hocico[1]), [H.hocico[2], px(H.hocico[3]), px(H.hocico[4])], { k: 0.025, zona: "hocico", hueso: "cabeza", eje: ez.toArray(), arriba: ey.toArray() }));
    for (let i = 0; i < H.mandibula.length - 1; i++) {
      const a = H.mandibula[i], b = H.mandibula[i + 1];
      addC(F.cono(xyz(a[0], a[1]), xyz(b[0], b[1]), px(a[2]), px(b[2]), { esc: [(a[3] + b[3]) / px(a[2] + b[2]), 1], arriba: ey.toArray(), k: 0.03, zona: i ? "hocico" : "cabeza", hueso: [["mandibula", 0.6], ["cabeza", 0.4]] }));
    }
    // maxilar: rellena la cara entre la línea nasal y la mandíbula (sin hueco bajo la cresta facial)
    addC(F.cono(xyz(1330, 238), xyz(1440, 278), px(44), px(27), { esc: [0.18 / px(71), 1], arriba: ey.toArray(), k: 0.035, zona: "cabeza", hueso: "cabeza" }));
    // labio inferior y belfo
    addC(F.elipsoide(xyz(H.labio[0], H.labio[1]), [0.05, px(11), px(20)], { k: 0.015, zona: "hocico", hueso: "mandibula" }));
    // ollares (hendidura) y comisura de la boca
    for (const l of [1, -1]) {
      add(F.elipsoide(xyz(H.ollar[0], H.ollar[1], l * 0.045), [0.012, 0.016, 0.03], { op: "s", k: 0.012, zona: "ollar", eje: [l * 0.5, 0.2, 1] }));
      add(F.elipsoide(xyz(1438, 301, l * 0.05), [0.03, 0.005, 0.035], { op: "s", k: 0.006, zona: "boca", eje: [0, -0.3, 1] }));
    }
    // orejas: cono aplanado con la concha abierta hacia delante y afuera
    const [ob, ot] = H.oreja;
    for (const l of [1, -1]) {
      const b = xyz(ob[0], ob[1], l * 0.06), t = xyz(ot[0], ot[1], l * 0.085);
      add(F.cono(b, t, px(19), px(3), { esc: [0.8, 0.62], arriba: [0, 0, 1], k: 0.025, zona: "oreja", hueso: "cabeza", sigma: 0.03 }));
      add(F.elipsoide(xyz(ob[0] + 13, ob[1] - 26, l * 0.068), [0.009, px(24), 0.014], { op: "s", k: 0.008, zona: "oreja_int", eje: [0, 0, 1], arriba: [0, 1, 0] }));
    }
    add(F.elipsoide(xyz(1325, 102), [0.07, px(16), px(24)], { k: 0.03, zona: "crin", hueso: "cabeza" }));  // tupé y nuca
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

  // ---- ojos: se asientan en la superficie de la cabeza y abren su cuenca
  const ojosDef = [];
  {
    const [ox, oy] = R0.cabeza.ojo;
    for (const l of [1, -1]) {
      const dir = new THREE.Vector3(l * 0.9, 0.12, 0.42).normalize();
      const sup = F.superficie(cab, V3(ox, oy, 0).toArray(), dir.toArray(), 0.3);
      const r = 0.021, centro = sup.clone().addScaledVector(dir, -r * 0.55);
      ojosDef.push({ l, dir, centro, r });
      add(F.esfera(centro.toArray(), r * 1.05, { op: "s", k: r * 0.45, zona: "parpado" }));
      add(F.elipsoide(sup.clone().addScaledVector(dir, -0.004).add(new THREE.Vector3(0, 0.022, -0.005)).toArray(), [0.012, 0.01, 0.03], { k: 0.012, zona: "cabeza", hueso: "cabeza" }));   // arco de la ceja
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
    if (i.zona === "ollar" || i.zona === "boca") c = rgb(cOll);
    if (i.zona === "oreja_int") c = rgb(cInt);
    if (i.zona === "casco" || (i.zona === "pata" && i.y < 0.05)) c = rgb(cCasco);
    return { c, m: 0, s: i.z };
  };
  const nomH = new Map(lista.map((b, i) => [b.name, i]));
  const det = (op.detalle === "bajo" ? 2 : 1) / Math.max(0.5, K.tema.detalle || 1);
  const h = 0.0105 * det;
  const clave = "caballo_ref|" + h + "|" + (op.capa || "") + "|" + (op.color || "") + "|" + (K.tema.nombre || "");
  let geo = F._cacheGeo.get(clave);
  if (!geo) { geo = F.mallar(prims, h, { huesos: nomH, pintar }); F._cacheGeo.set(clave, geo); }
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
