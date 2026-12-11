/* BIBLIOTECA · perro — perro articulado a escala real: siete tipos (mestizo mediano, pastor, labrador, terrier pequeño,
 * galgo, bulldog, cachorro), color y manchas, orejas caídas, semierguidas o erguidas, cola. Piel continua por
 * SECCIONES TRANSVERSALES (fauna_cuadrupedo.js): perfiles dorsal, ventral y de patas medidos sobre fotos de referencia
 * de labrador y pastor alemán (el resto se deriva deformando esos perfiles), mandíbula articulada, trufa con narinas,
 * ojos con párpados en su cuenca; pisa sin patinar.
 * Origen en el suelo bajo el centro del cuerpo; frente +z; su izquierda +x. Requiere fauna.js y fauna_cuadrupedo.js.
 *
 * const p = VMBiblioteca.crear("perro", {en: V, raza: "labrador", color: "#2a2420"}).api;
 * p.recorrer({puntos: [[0, -4], [1, 0], [0, 4]], andar: "trotar"});   // pisadas fijas, giro con la columna
 * p.sentarse({t0: 3}); p.ladrar({t0: 4, veces: 3}); p.menearCola({desde: 4}); p.mirar(persona.partes.cabeza);
 * Parámetros: raza (mestizo | pastor | labrador | terrier | galgo | bulldog | cachorro) · color (pelaje base; null
 *   = el de la raza) · color2 (manto, silla o manchas; null = el de la raza) · manchas ("raza" | "ninguna" |
 *   "parches" | "dalmata" | "silla" | "babero") · orejas (null = las de la raza | "caidas" | "erguidas" | "semi") ·
 *   cola (null | "larga" | "corta" | "enroscada") · collar (color o false) · detalle ("alto" | "bajo") · semilla.
 * Presets: los tipos y negro, chocolate, dalmata, beagle.
 * api (común de VMFauna) — ANIMABLES: cola (meneo 0…1), boca (0…1), lengua (0…1), orejas (-1 atrás … 1 alerta),
 *   ojos (0…1), ladeo (°) · acciones encadenadas (t0 en s de escena; devuelven {t1}): recorrer({puntos, andar:
 *   caminar|trotar|correr|acechar, velocidad, t0}) · ciclo({andar, t0, t1}) (en el sitio) · sentarse · echarse ·
 *   levantarse · estirarse · saltar({altura, distancia}) · capas: ladrar({t0, veces}) · olfatear({t0, dur}) ·
 *   ladear({t0, dur, angulo}) · jadear({desde, hasta}) · menearCola({desde, hasta, intensidad}) · mirar(punto |
 *   Object3D | fn | null, {t0}) · posar(nombre, …) para fotos (pie, sentado, echado, estirarse, caminar, trotar,
 *   correr, acechar con su fase) · colocar([x, y, z], giro°) · suelo(terreno | fn) · correa(persona, {mano, largo,
 *   color}) · manada({n, andar, velocidad, rumbo, ancho, fondo}) (copias instanciadas baratas) · puestos {collar, cabeza (para acariciar), lomo, hocico} · medidas {alzada, alto, largo, ojos, peso} · costo {vertices, ms}.
 */
VMBiblioteca.definir("perro", /*META*/{
  "id": "perro",
  "nombre": "Perro",
  "categoria": "animales",
  "etiquetas": ["perro", "mascota", "can", "cachorro", "pastor", "labrador", "terrier", "galgo", "bulldog", "mestizo", "animal", "correa", "paseo"],
  "descripcion": "Perro articulado de piel continua por secciones transversales medidas sobre referencias, en siete tipos (mestizo, pastor, labrador, terrier, galgo, bulldog, cachorro) con color y manchas; camina, trota y corre con pisadas fijas, se sienta, se echa, ladra, jadea, olfatea, ladea la cabeza y mueve la cola; correa hasta una persona.",
  "dimensiones": {"alto": 0.7, "largo": 1.2, "ancho": 0.24, "nota": "alzada a la cruz: mestizo 0,55 · pastor 0,62 · labrador 0,57 · terrier 0,36 · galgo 0,72 · bulldog 0,38 · cachorro 0,30 m"},
  "apoyo": "suelo bajo el centro del cuerpo; frente +z",
  "requiere": ["fauna", "fauna_cuadrupedo"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "raza": {"defecto": "mestizo", "tipo": "texto", "opciones": ["mestizo", "pastor", "labrador", "terrier", "galgo", "bulldog", "cachorro"]},
    "color": {"defecto": null, "tipo": "color"},
    "color2": {"defecto": null, "tipo": "color"},
    "manchas": {"defecto": "raza", "tipo": "texto", "opciones": ["raza", "ninguna", "parches", "dalmata", "silla", "babero"]},
    "orejas": {"defecto": null, "tipo": "texto", "opciones": ["caidas", "erguidas", "semi"]},
    "cola": {"defecto": null, "tipo": "texto", "opciones": ["larga", "corta", "enroscada"]},
    "collar": {"defecto": false, "tipo": "color|booleano"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "semilla": {"defecto": 7, "tipo": "numero"}
  },
  "variantes": ["mestizo", "pastor", "labrador", "terrier", "galgo", "bulldog", "cachorro"],
  "presets": {
    "mestizo": {"raza": "mestizo"}, "pastor": {"raza": "pastor"}, "labrador": {"raza": "labrador"}, "terrier": {"raza": "terrier"},
    "galgo": {"raza": "galgo"}, "bulldog": {"raza": "bulldog"}, "cachorro": {"raza": "cachorro"},
    "negro": {"raza": "labrador", "color": "#1e1b19"}, "chocolate": {"raza": "labrador", "color": "#5a3a24"},
    "dalmata": {"raza": "galgo", "color": "#efeae2", "manchas": "dalmata", "orejas": "caidas"},
    "beagle": {"raza": "terrier", "color": "#c98a45", "color2": "#211a14", "manchas": "parches", "orejas": "caidas"}
  },
  "animaciones": ["recorrer (caminar, trotar, correr, acechar)", "ciclo", "sentarse", "echarse", "levantarse", "estirarse", "saltar", "ladrar", "olfatear", "ladear", "jadear", "menearCola", "mirar", "parpadeo", "correa"],
  "muestras": [
    {"titulo": "mestizo", "opciones": {"raza": "mestizo"}, "vista": {"az": 35, "el": 10}},
    {"titulo": "pastor · trota", "opciones": {"raza": "pastor"}, "llamar": ["posar", "trotar", 0.15], "vista": {"az": 90, "el": 4}},
    {"titulo": "labrador · sentado", "opciones": {"raza": "labrador"}, "llamar": ["posar", "sentado"], "vista": {"az": 40, "el": 8}},
    {"titulo": "terrier", "opciones": {"raza": "terrier"}, "vista": {"az": 140, "el": 10}},
    {"titulo": "galgo · corre", "opciones": {"raza": "galgo"}, "llamar": ["posar", "correr", 0.35], "vista": {"az": 90, "el": 3}},
    {"titulo": "bulldog", "opciones": {"raza": "bulldog"}, "vista": {"az": 30, "el": 8}},
    {"titulo": "cachorro · echado", "opciones": {"raza": "cachorro"}, "llamar": ["posar", "echado"], "vista": {"az": 30, "el": 14}},
    {"titulo": "labrador · jadea", "opciones": {"raza": "labrador", "color": "#1e1b19"}, "llamar": ["jadear", {"desde": 0}], "vista": {"az": 25, "el": 6}}
  ]
}/*FIN_META*/, function (K, op) {
  const C = window.VMCuadrupedo, F = window.VMFauna, T3 = window.THREE;
  const mix = C.mix, suave = C.suave, clamp = C.clamp;
  // ================================================================ perfiles base (en alzadas; frente +z; suelo y = 0)
  // Labrador: tronco y patas sobre «Labrador on Quantock» (perfil, Wikimedia Commons) y cabeza sobre «Labrador Retriever
  // yellow profile» (perfil de cabeza); medidas relativas: largo del tronco 1,2 A, pecho 0,51 A, cabeza 0,44 A.
  const BASE = C.copiar(C.EJEMPLO);          // perfiles del labrador (especie de ejemplo de fauna_cuadrupedo.js)
  // el tronco del labrador mide 1,2 alzadas (los perfiles anteriores se marcaron 8 % cortos frente a la foto)
  const estirar = (E, z0, k) => C.transformar(E, ([z, y]) => [z < z0 ? z0 + (z - z0) * k : z, y]);
  const LAB = estirar(BASE, -0.25, 1.08);
  // ---------------------------------------------------------------- orejas por tipo
  const OREJA = {
    caidas: (k) => ({ forma: "caida", base: [[0.12, 0.19], [0.3, 0.17]], largo: 0.48 * k, ancho: [[0, 0.09], [0.35, 0.155 * k], [0.75, 0.14 * k], [1.0, 0.05]], adelante: 0.22, separa: [[0, -0.012], [0.3, 0.0], [0.7, 0.012], [1, 0.03]], grosor: 0.035, alerta: 6, atras: 10 }),
    erguidas: (k) => ({ forma: "erguida", largo: 0.19 * k, ancho: 0.125 * k, grosor: 0.012, p: [0.17, 0.2, 0.15], rot: [-8, 14, 12], copa: 0.45, alerta: 10, atras: 40, hundir: 0.3 }),
    semi: (k) => ({ forma: "semi", largo: 0.13 * k, ancho: 0.1 * k, grosor: 0.011, p: [0.15, 0.17, 0.16], rot: [-6, 20, 22], copa: 0.35, alerta: 14, atras: 30, hundir: 0.45 }),
    rosa: (k) => ({ forma: "rosa", largo: 0.13 * k, ancho: 0.1 * k, grosor: 0.01, p: [0.12, 0.19, 0.18], rot: [-20, 40, 40], copa: 0.3, alerta: 22, atras: 22, hundir: 0.3 }),
  };
  // ================================================================ razas (deformaciones de los perfiles base)
  const R = {};
  R.labrador = () => Object.assign(LAB, { A: 0.57, peso: 30, color: "#dcb27a", manchas: "ninguna", orejas: "caidas", kOreja: 1 });
  // Pastor alemán: sobre «German Shepherd DSC_0346» (perfil, Commons): lomo inclinado (grupa a 0,82 A), tronco 1,25 A,
  // corvejón más atrás, cabeza en cuña sin labios colgantes, orejas erguidas, cola tupida baja
  R.pastor = () => {
    let E = C.transformar(LAB, ([z, y]) => [z < -0.2 ? -0.2 + (z + 0.2) * 1.04 : z, y - 0.13 * suave(0, -0.95, z) * suave(0.55, 0.95, y) + 0.03 * suave(-0.4, -0.6, z) * suave(0.7, 0.5, y) * (y < 0.8 ? 1 : 0)]);
    E.patas.tras.J[2] = [E.patas.tras.J[2][0] - 0.07, 0.24]; E.patas.tras.J[3] = [E.patas.tras.J[3][0] - 0.06, 0.065]; E.patas.tras.J[1] = [E.patas.tras.J[1][0] - 0.01, 0.41];
    E.cabeza = Object.assign(E.cabeza, {
      H: 0.42, ang: 14,
      dorso: [[1.0, 0.0], [0.995, 0.04], [0.98, 0.07], [0.95, 0.085], [0.85, 0.09], [0.7, 0.11], [0.58, 0.135], [0.52, 0.165], [0.42, 0.215], [0.28, 0.245], [0.14, 0.24], [0.04, 0.2], [-0.02, 0.13]],
      vientre: [[1.0, 0.0], [0.996, -0.035], [0.98, -0.075], [0.94, -0.11], [0.86, -0.14], [0.76, -0.165], [0.67, -0.18], [0.58, -0.205], [0.47, -0.245], [0.36, -0.28], [0.25, -0.29], [0.15, -0.275], [0.06, -0.25], [0.0, -0.22]],
      ancho: [[1.0, 0.08], [0.95, 0.095], [0.85, 0.105], [0.7, 0.12], [0.58, 0.155], [0.48, 0.2], [0.38, 0.235], [0.28, 0.245], [0.15, 0.22], [0.0, 0.18]],
      mand: { art: [0.22, -0.11], secc: [[0.3, -0.17, -0.29, 0.14], [0.45, -0.175, -0.26, 0.12], [0.6, -0.175, -0.225, 0.1], [0.75, -0.17, -0.205, 0.08], [0.88, -0.16, -0.19, 0.062], [0.95, -0.15, -0.172, 0.045]] },
      boca: { x0: 0.66, x1: 0.96, y: -0.17, ancho: 0.1, colmillo: 0.88 },
      trufa: { p: [0.945, 0.035], a: 0.09, b: 0.055, c: 0.05, e: 2.4, inclina: 14, color: "#1e1918" },
      ojo: { x: 0.53, y: 0.1, l: 0.155, r: 0.048, lado: 26, arriba: 6, hundir: 0.66, abre: 34, baja: 16, iris: "#5a3415" },
      relieves: [{ p: [0.51, 0.18, 0.12], r: 0.09, a: 0.012 }, { p: [0.4, 0.02, 0.22], r: 0.12, a: 0.01 }],
    });
    E.cola = { eje: [[-0.95, 0.76], [-1.02, 0.67], [-1.06, 0.56], [-1.07, 0.45], [-1.05, 0.36], [-1.01, 0.29]], radio: [[0, 0.045], [0.3, 0.05], [0.7, 0.048], [1, 0.02]], fundido: 0.12 };
    return Object.assign(E, { A: 0.62, peso: 32, color: "#b4763a", color2: "#1c1713", manchas: "silla", orejas: "erguidas", kOreja: 1 });
  };
  // Mestizo mediano: labrador más magro (pecho más estrecho, vientre recogido), hocico más largo, orejas semierguidas
  R.mestizo = () => {
    let E = C.transformar(LAB, ([z, y]) => [z, y + 0.035 * suave(-0.35, -0.6, z) * suave(0.68, 0.5, y) * (z > -0.85 ? 1 : 0)]);
    E.cuerpo.ancho = C.escalarTabla(E.cuerpo.ancho, 0.9);
    E = C.transformarCabeza(E, ([x, y]) => [x <= 0.55 ? x : 0.55 + (x - 0.55) * 1.08, x > 0.6 ? y * 0.92 : y]);
    E.cabeza.H = 0.42;
    E.cola = { eje: [[-0.95, 0.86], [-1.03, 0.9], [-1.1, 0.97], [-1.14, 1.05], [-1.13, 1.12]], radio: [[0, 0.04], [0.3, 0.032], [0.7, 0.024], [1, 0.01]], fundido: 0.12 };
    return Object.assign(E, { A: 0.55, peso: 20, color: "#b9874f", color2: "#f0e4d0", manchas: "babero", orejas: "semi", kOreja: 1 });
  };
  // Terrier pequeño: cuerpo cuadrado (largo 1,05 A), hocico más corto, patas rectas, cola alta y corta
  R.terrier = () => {
    let E = estirar(LAB, -0.2, 0.84);
    E = C.transformar(E, ([z, y]) => [z, y + 0.02 * suave(-0.3, -0.55, z) * suave(0.6, 0.48, y)]);
    E = C.transformarCabeza(E, ([x, y]) => [x <= 0.55 ? x : 0.55 + (x - 0.55) * 0.85, x > 0.55 ? y * 0.85 : y * 0.97]);
    E.cabeza.H = 0.46; E.cabeza.ojo.r = 0.056;
    E.cola = { eje: [[-0.83, 0.88], [-0.87, 0.97], [-0.9, 1.06], [-0.91, 1.13]], radio: [[0, 0.05], [0.5, 0.04], [1, 0.022]], fundido: 0.1 };
    return Object.assign(E, { A: 0.36, peso: 8, color: "#ece4d6", color2: "#a8703e", manchas: "parches", orejas: "semi", kOreja: 0.9 });
  };
  // Galgo: pecho profundo y estrecho, cintura muy recogida, lomo arqueado, patas largas y finas, cabeza larga sin stop
  R.galgo = () => {
    let E = C.transformar(LAB, ([z, y]) => [z < -0.25 ? -0.25 + (z + 0.25) * 1.02 : z,
      y + 0.17 * suave(-0.25, -0.55, z) * suave(0.62, 0.5, y) * (z > -0.86 ? 1 : 0.5) + 0.035 * Math.sin(Math.PI * clamp((-0.15 - z) / 0.7, 0, 1)) * suave(0.8, 0.95, y)]);
    E.cuerpo.ancho = C.escalarTabla(E.cuerpo.ancho, (z) => (z < -0.35 ? 0.72 : 0.82));
    for (const pd of [E.patas.del, E.patas.tras]) pd.secc = pd.secc.map(([t, a, b, w]) => [t, a * (t < 1 ? 0.85 : 0.75), b * (t < 1 ? 0.85 : 0.75), w * (t < 1 ? 0.85 : 0.75)]);
    E.patas.tras.J[2] = [E.patas.tras.J[2][0] - 0.06, 0.25];
    E = C.transformarCabeza(E, ([x, y]) => [x <= 0.5 ? x : 0.5 + (x - 0.5) * 1.15, (x > 0.5 ? y * 0.78 : y * 0.92) - (x > 0.45 && y > 0.05 ? 0.035 * suave(0.45, 0.55, x) : 0)]);
    E.cabeza.H = 0.4; E.cabeza.ancho = C.escalarTabla(E.cabeza.ancho, 0.78);
    E.cola = { eje: [[-0.92, 0.84], [-0.99, 0.74], [-1.03, 0.62], [-1.04, 0.5], [-1.02, 0.38], [-0.97, 0.3], [-0.9, 0.27]], radio: [[0, 0.028], [0.5, 0.02], [1, 0.008]], fundido: 0.1 };
    E.mov = { flexColumna: 1.45, andares: { correr: { Fr: 9 } } };
    return Object.assign(E, { A: 0.72, peso: 30, color: "#8c8782", color2: "#efe9e0", manchas: "babero", orejas: "rosa", kOreja: 1 });
  };
  // Bulldog: ancho, patas cortas, pecho en tonel, cabeza enorme braquicéfala (hocico corto, mandíbula prognata), cola en tirabuzón
  R.bulldog = () => {
    let E = estirar(LAB, -0.2, 0.92);
    E = C.transformar(E, ([z, y]) => [z, y >= 0.5 ? y : y * 0.62 + 0.5 * 0.38]);      // patas cortas: baja el pecho
    E = C.transformar(E, ([z, y]) => [z, y * (1 / 1.0)]);
    E.cuerpo.ancho = C.escalarTabla(E.cuerpo.ancho, (z) => (z > -0.4 ? 1.65 : 1.3));
    for (const pd of [E.patas.del, E.patas.tras]) { pd.secc = pd.secc.map(([t, a, b, w]) => [t, a * 1.35, b * 1.35, w * 1.4]); pd.x = pd.x.map((x, k) => x * (pd === E.patas.del ? [1.55, 1.75, 1.6, 1.6][k] : [1.35, 1.4, 1.35, 1.35][k])); }
    E = C.transformarCabeza(E, ([x, y]) => [x <= 0.55 ? x * 1.05 : 0.5775 + (x - 0.55) * 0.3, x > 0.55 ? y * 1.05 : y]);
    E.cabeza.H = 0.62; E.cabeza.ang = 4; E.cabeza.O = [0.32, 0.98];
    E.cabeza.ancho = C.escalarTabla(E.cabeza.ancho, 1.28);
    E.cabeza.mand.secc = E.cabeza.mand.secc.map(([x, t, b, w]) => [x + 0.06 * suave(0.4, 0.72, x), t, b, w * 1.2]);
    E.cabeza.ojo = Object.assign({}, E.cabeza.ojo, { lado: 22, r: 0.055 });
    E.cola = { eje: [[-0.85, 0.74], [-0.89, 0.76], [-0.91, 0.72], [-0.9, 0.68]], radio: [[0, 0.05], [1, 0.03]], fundido: 0.08 };
    E.mov = { sentadoAlto: 0.95 };
    return Object.assign(E, { A: 0.38, peso: 24, color: "#efe7da", color2: "#b06f3a", manchas: "parches", orejas: "rosa", kOreja: 0.9 });
  };
  // Cachorro (labrador de 3 meses): cabeza grande, cuerpo corto y redondo, hocico corto, patas gruesas, pies grandes
  R.cachorro = () => {
    let E = estirar(LAB, -0.2, 0.82);
    E = C.transformar(E, ([z, y]) => [z, y - 0.04 * suave(-0.05, -0.4, z) * suave(0.6, 0.45, y) * (z > -0.75 ? 1 : 0)]);
    E.cuerpo.ancho = C.escalarTabla(E.cuerpo.ancho, 1.15);
    for (const pd of [E.patas.del, E.patas.tras]) { pd.secc = pd.secc.map(([t, a, b, w]) => [t, a * 1.25, b * 1.25, w * 1.25]); pd.pie = Object.assign({}, pd.pie, { delante: pd.pie.delante * 1.3, ancho: pd.pie.ancho * 1.3, alto: pd.pie.alto * 1.2 }); }
    E = C.transformarCabeza(E, ([x, y]) => [x <= 0.55 ? x : 0.55 + (x - 0.55) * 0.78, x > 0.55 ? y * 0.9 : y * 1.05]);
    E.cabeza.H = 0.55; E.cabeza.O = [0.27, 1.12]; E.cabeza.ojo = Object.assign({}, E.cabeza.ojo, { r: 0.062, abre: 44, baja: 22 });
    E.cola = { eje: [[-0.78, 0.86], [-0.85, 0.85], [-0.91, 0.82], [-0.96, 0.78]], radio: [[0, 0.045], [1, 0.02]], fundido: 0.1 };
    return Object.assign(E, { A: 0.3, peso: 4, color: "#c7955c", color2: "#f2e7d6", manchas: "babero", orejas: "caidas", kOreja: 1.1 });
  };
  const E = (R[op.raza] || R.mestizo)();
  const color = op.color || E.color, color2 = op.color2 || E.color2 || "#f0e6d6";
  const manchas = op.manchas && op.manchas !== "raza" ? op.manchas : E.manchas;
  const tOreja = op.orejas || E.orejas;
  const cOr = manchas === "silla" ? color2 : manchas === "parches" ? color2 : color;
  E.orejas = Object.assign((OREJA[tOreja] || OREJA.semi)(E.kOreja || 1), { color: cOr, interior: tOreja === "caidas" ? "#" + new T3.Color(cOr).multiplyScalar(0.85).getHexString() : "#c9968a" });
  if (tOreja === "caidas" && op.raza === "galgo") E.orejas.largo *= 0.9;
  if (op.cola) {
    const c0 = E.cola.eje[0];
    if (op.cola === "corta") E.cola = { eje: [c0, [c0[0] - 0.05, c0[1] + 0.06], [c0[0] - 0.08, c0[1] + 0.14], [c0[0] - 0.09, c0[1] + 0.2]], radio: [[0, 0.045], [1, 0.022]], fundido: 0.1 };
    if (op.cola === "enroscada") E.cola = { eje: [c0, [c0[0] - 0.06, c0[1] + 0.1], [c0[0] - 0.02, c0[1] + 0.2], [c0[0] + 0.06, c0[1] + 0.17], [c0[0] + 0.05, c0[1] + 0.1]], radio: [[0, 0.045], [1, 0.025]], fundido: 0.1 };
    if (op.cola === "larga" && op.raza !== "labrador") E.cola = R.labrador().cola;
  }
  // ---------------------------------------------------------------- pelaje
  E.pintar = (ctx) => {
    const K2 = ctx.K, D = ctx.D, Hc = D.H, rgb = (c) => C.rgb(K2, c), m3 = C.mezclar;
    const cB = rgb(color), c2 = rgb(color2), cClaro = rgb("#" + new T3.Color(color).lerp(new T3.Color("#f4ead8"), 0.45).getHexString());
    const cLabio = rgb("#2a211f"), cAlm = rgb("#2c2421"), cUna = rgb("#2a2420"), cOsc = rgb("#1c1713");
    const parchesN = (x, y, z) => 0.5 + 0.5 * (0.6 * C.ruido(x * 7, y * 7, z * 7, op.semilla) + 0.4 * C.ruido(x * 15, y * 15, z * 15, op.semilla + 1));
    return (i) => {
      const yh = ((i.zA - D.O[0]) * D.hy[0] + (i.yA - D.O[1]) * D.hy[1]) / Hc, xh = ((i.zA - D.O[0]) * D.hx[0] + (i.yA - D.O[1]) * D.hx[1]) / Hc;
      const cab = i.parte === "cabeza" || i.parte === "mandibula";
      let c = cB;
      // contrasombreado: vientre, garganta y cara interna de las patas
      const vientre = suave(0.15, -0.75, i.ny) * suave(0.85, 0.45, i.yA);
      c = m3(c, cClaro, vientre * (manchas === "silla" ? 0.5 : op.raza === "labrador" ? 0.25 : 0.6));
      if (manchas === "silla") {          // manto negro del pastor: lomo, flancos altos y parte de la cola; máscara del hocico
        const u = suave(0.66, 0.74, i.yA + 0.08 * suave(-0.2, -0.8, i.zA)) * suave(0.25, 0.08, i.zA) * (i.parte === "cola" ? 0 : 1);
        c = m3(c, c2, u);
        if (i.parte === "cola") c = m3(c, c2, 0.55 * suave(0.1, 0.8, i.ny + 0.3));
        if (cab) c = m3(c, c2, suave(0.62, 0.75, xh) * 0.92 + suave(0.25, 0.1, Math.abs(yh - 0.1) * 1.5) * suave(0.35, 0.5, xh) * 0.5);
      }
      if (manchas === "babero") {       // pecho, vientre, calcetines y hocico claros
        const pecho = suave(0.15, 0.7, i.nz) * suave(0.95, 0.7, i.yA) * suave(0.45, 0.55, i.yA) * (i.parte === "cuello" || i.parte === "tronco" ? 1 : 0);
        c = m3(c, c2, Math.max(pecho, vientre * 0.9, (i.parte === "pata" || i.parte === "pie") && i.yA < 0.1 ? suave(0.1, 0.07, i.yA) : 0));
        if (cab && xh > 0.7) c = m3(c, c2, suave(-0.05, -0.2, yh) * 0.7);
      }
      if (manchas === "parches") {
        const n = parchesN(i.xA, i.yA, i.zA);
        let u = suave(0.53, 0.57, n);
        if (cab) u = Math.max(u * 0.5, suave(0.3, 0.6, Math.abs(i.xA) / 0.15) * suave(0.65, 0.5, xh));     // parches de los ojos y orejas
        if (i.parte === "pata" || i.parte === "pie") u *= suave(0.15, 0.3, i.yA);
        c = m3(c, c2, u);
      }
      if (cab && xh > 0.6 && yh < -0.22) c = m3(c, cLabio, suave(-0.235, -0.27, yh));      // borde del labio
      if (i.parte === "mandibula") { if (i.arriba > 0.8 && Math.abs(Math.sin(i.th)) < 0.5) c = rgb("#7a3a3e"); else if (i.arriba > 0.45) c = cLabio; }
      if (i.parte === "pie") { if (i.yA < 0.012) c = cAlm; else if (Math.cos(i.phi) > 0.75 && i.yA < 0.03) c = m3(c, cUna, 0.6); }
      if (i.parte === "cola" && manchas === "babero") c = m3(c, c2, suave(0.8, 0.95, i.f));
      const ru = 1 + 0.045 * C.ruido(i.xA * 40, i.yA * 40, i.zA * 40, 5);
      c = [c[0] * ru, c[1] * ru, c[2] * ru];
      void cOsc;
      return { c, m: manchas === "dalmata" && !(cab && xh > 0.85) ? 1 : 0, s: i.s || 0 };
    };
  };
  if (manchas === "dalmata") E.patron = { tipo: "manchas", color: color2 === "#f0e6d6" ? "#16110e" : color2, escala: 16 / (E.A / 0.55), par: [0.22, 0.35, 0.6, 0], semilla: op.semilla };
  E.cabeza.ojo.parpado = manchas === "silla" ? color2 : color;
  E.colorLengua = "#d8707e";
  const api = C.construir(K, E, op);
  api.nombre = { mestizo: "perro", pastor: "pastor", labrador: "labrador", terrier: "terrier", galgo: "galgo", bulldog: "bulldog", cachorro: "cachorro" }[op.raza] || "perro";
  api.ladrar = (o) => api.vocal(o, { dur: 0.15, pausa: 0.24, abre: 0.72, alzaCabeza: 12, empuje: 8 });
  api.grunir = (o) => api.vocal(o, { dur: 0.9, pausa: 0.3, abre: 0.22, alzaCabeza: -6, orejas: -1 });
  if (api.correa) { const correa0 = api.correa; api.correa = (persona, o) => { const r = correa0(persona, o), pe = persona && (persona.api || persona); if (pe && pe.posar && pe.poses && pe.poses.pasear_perro) pe.posar("pasear_perro", (o && o.mano) || "D"); return r; }; }   // persona: la mano cierra la correa
  if (op.collar && api.puestos.collar) {
    const rC = (E.collar || 0.1) * E.A * 0.95;
    const c = new T3.Mesh(new T3.TorusGeometry(rC, E.A * 0.012, 8, 28), K.mat("cuero", op.collar === true ? "#b0302a" : op.collar));
    c.rotation.x = Math.PI / 2 + 0.6; c.scale.set(0.95, 1.12, 1); api.puestos.collar.add(c);
  }
  return api;
});
