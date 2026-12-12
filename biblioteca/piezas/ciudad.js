/* BIBLIOTECA · ciudad — ciudad entera a escala real y bajo detalle, para COMPARAR TAMAÑOS (un asteroide, una nave,
 * una ola o una criatura junto a una ciudad): de un barrio de 500 m a una metrópolis de 10 km de lado. Centro de
 * rascacielos con carácter (13 familias: art déco con retranqueos y aguja, cónica, con torsión, cilíndrica, elíptica
 * de techo inclinado, triangular con corona en cuña, en Y escalonada, cuña, corona calada, torres gemelas con puente,
 * pórtico con vacío central, piramidal, bloques apilados desfasados; antenas y mástiles; 2–3 «emblemas» por semilla),
 * edificios medios con retranqueos, alas a distinta altura y equipos en la azotea, trama de calles con avenidas,
 * parques, río y costa con riberas de parque (césped, arbolado, paseo, playa, muelles, puentes), y un borde que se
 * disuelve: suburbio de casas con techo a dos aguas, luego galpones, silos, casas sueltas y gasolineras cada vez más
 * lejos, con las calles prolongándose como caminos que se adelgazan y se funden con el suelo. Determinista por semilla.
 * Origen en el centro de la ciudad, a nivel de calle (y = 0, o la altura del suelo con `suelo`); norte = -z; izquierda = +x.
 * Solo usa V (vm-3d.js).
 * Barato: edificios medios y casas = UNA InstancedMesh de cajas; rascacielos = UNA malla fusionada; techos, silos,
 *   árboles, calles, riberas y agua, pocas mallas más (≈ 20 llamadas de dibujo en total). Ventanas = rejilla procedural en
 *   el sombreador (pisos de 3,5 m; fachadas de vanos, muro cortina de vidrio, bandas horizontales, verticales y retícula),
 *   con encendido animable. Para vistas lejanas crea V con `cerca` de 2–10 m y niebla a la escala. Para un plano a pie
 *   de calle usa `manzana` (piezas con detalle).
 *
 * const c = VMBiblioteca.crear("ciudad", {en: V, extension: 3000, alturaMax: 300, rio: true}).api;
 * Sobre un bioma: const b = VMBiblioteca.crear("bioma", {bioma: "pradera", alcance: 6000, aplanar: [{centro: [0, 0],
 *   radio: 1.12 * extension / 2, nivel: -0.15, borde: 0.45 * extension / 2}]}).api;
 *   VMBiblioteca.crear("ciudad", {extension: 4000, suelo: b, terreno: false})   (la ciudad queda en el origen del bioma)
 * Parámetros: extension (m de lado del casco, 500…10000; la periferia dispersa llega ~30 % más lejos) · manzana (m, 90) ·
 *   calle (m, 16) · avenida (m, 34) · avenidaCada (5) · alturaMax (m del más alto, 260) · alturaMedia (40) · alturaMin
 *   (7) · radioCentro (fracción del radio con rascacielos, 0,2) · densidad (0…1) · parques (0…1) · rio (false | true |
 *   {ancho = 140, z = 0, ondas = 1}) · costa (false | true | z de la orilla; el mar queda hacia +z) · ribera (m de
 *   parque junto al agua, 0,85 × manzana) · ventanas (0…1) · luz · farolas (0…1) · puntosLuz · regla (false | true |
 *   {pos, alto, paso}) · referencia (null | "max" | m) · objetoEscala (null | {forma, tamano, pos, flotando}) · rotulos ·
 *   terreno (true: disco de terreno propio; false sobre `entorno`/`bioma`; o la api de un terreno = suelo) · suelo
 *   (null | api de `bioma` o `terreno`: altura con alturaEn(x, z) y color con colorEn(x, z) en cada punto; la periferia
 *   sigue el relieve fuera de la zona aplanada y asfalto, losas y caminos toman el tono del lugar) · empalmes (false |
 *   true | n: las n primeras salidas terminan limpias en su punto, sin prolongarse, para empalmar la pieza
 *   `carretera`; false = todas se prolongan como camino que se desvanece) · estilos (true: rascacielos con familias;
 *   false: cajas con retranqueos como antes) · hueco ([ancho, fondo]) · huecoRecortar · colorSuelo (null | color del
 *   lugar; con `suelo` se toma de él) · elevacion · horizonte (false | true | color) · colorParque · colorAgua · semilla.
 * api: ANIMABLES ventanas, luz, farolas (VM.tl.to(c, {ventanas: .8, duration: 3}, t))
 *   extension {ancho, fondo, radio} · alturaMax · alturaMedia · edificios (cuántos) · rascacielos (cuántos) · emblemas
 *   [{pos, altura, familia}] · puntoCentro() → [x,y,z] · alturaEn(x, z) → y del techo en ese punto (0 si es calle) ·
 *   masAlto {pos, altura, ancho} · referencia · regla · objetoEscala · aMundo([x,y,z]) ·
 *   salidas → [{pos: [x, z] (mundo), rumbo (rad hacia fuera; 0 = +z, π/2 = +x), ancho (m de calzada), carriles,
 *   tipo: "avenida"}] ordenadas por importancia (avenidas más céntricas primero), deterministas; en pos la calzada está
 *   a ancho completo y a nivel del suelo · agua {rioZ(x), costaZ(x)} (coordenadas de la ciudad; null si no hay) ·
 *   partes {edificios, torres, techos, silos, manzanas, parques, calles, ribera, agua, mar, arboles, obras, luces, …}.
 */
VMBiblioteca.definir("ciudad", /*META*/{
  "id": "ciudad",
  "nombre": "Ciudad (gran escala)",
  "categoria": "ciudad",
  "etiquetas": ["ciudad", "metropoli", "skyline", "rascacielos", "barrio", "urbano", "escala", "comparar tamano", "vista aerea", "mapa", "rio", "costa", "parque", "noche", "luces", "suburbio", "periferia", "costanera", "puente"],
  "descripcion": "Ciudad entera a escala real (0,5–10 km): skyline de rascacielos de 13 familias arquitectónicas con emblemas por semilla, edificios medios variados, calles y avenidas, riberas de río y costa como parques con paseo, playa, muelles y puentes, y un borde que se disuelve en suburbios, construcciones sueltas y caminos; se asienta sobre un bioma (altura y color del suelo) y expone salidas para carreteras; pocas mallas instanciadas o fusionadas.",
  "dimensiones": {"ancho": 3000, "fondo": 3000, "alto": 260, "nota": "por defecto: 3 km de casco (periferia hasta ~1,3 × radio), edificio más alto 260 m, manzanas de 90 m, calles de 16 m, avenidas de 34 m, pisos de 3,5 m"},
  "apoyo": "centro de la ciudad a nivel de calle (y = 0, o el suelo con `suelo`); las manzanas del casco suben 0,2 m",
  "escala": {"piso": 3.5, "vano": 3, "manzana": 90, "calle": 16, "avenida": 34, "alturaAcera": 0.2},
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "extension": {"defecto": 3000, "tipo": "numero (m)"},
    "manzana": {"defecto": 90, "tipo": "numero (m)"},
    "calle": {"defecto": 16, "tipo": "numero (m)"},
    "avenida": {"defecto": 34, "tipo": "numero (m)"},
    "avenidaCada": {"defecto": 5, "tipo": "numero"},
    "alturaMax": {"defecto": 260, "tipo": "numero (m)"},
    "alturaMedia": {"defecto": 40, "tipo": "numero (m)"},
    "alturaMin": {"defecto": 7, "tipo": "numero (m)"},
    "radioCentro": {"defecto": 0.2, "tipo": "numero 0-1"},
    "densidad": {"defecto": 0.9, "tipo": "numero 0-1"},
    "parques": {"defecto": 0.05, "tipo": "numero 0-1"},
    "rio": {"defecto": false, "tipo": "booleano|objeto"},
    "costa": {"defecto": false, "tipo": "booleano|numero"},
    "ribera": {"defecto": null, "tipo": "numero (m)"},
    "ventanas": {"defecto": 0.15, "tipo": "numero 0-1"},
    "luz": {"defecto": 1, "tipo": "numero"},
    "farolas": {"defecto": 0, "tipo": "numero 0-1"},
    "puntosLuz": {"defecto": true, "tipo": "booleano"},
    "regla": {"defecto": false, "tipo": "booleano|objeto"},
    "referencia": {"defecto": null, "tipo": "null|max|numero"},
    "objetoEscala": {"defecto": null, "tipo": "null|objeto"},
    "rotulos": {"defecto": false, "tipo": "booleano"},
    "terreno": {"defecto": true, "tipo": "booleano|api"},
    "suelo": {"defecto": null, "tipo": "null|api de bioma o terreno"},
    "empalmes": {"defecto": false, "tipo": "booleano|numero"},
    "estilos": {"defecto": true, "tipo": "booleano"},
    "hueco": {"defecto": null, "tipo": "null|[ancho, fondo]"},
    "huecoRecortar": {"defecto": false, "tipo": "booleano"},
    "colorSuelo": {"defecto": null, "tipo": "color"},
    "elevacion": {"defecto": null, "tipo": "numero (m)"},
    "horizonte": {"defecto": false, "tipo": "booleano|color"},
    "colorParque": {"defecto": "#6d9158", "tipo": "color"},
    "colorAgua": {"defecto": null, "tipo": "color|null"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": [],
  "presets": {
    "barrio": {"extension": 600, "alturaMax": 45, "alturaMedia": 18, "radioCentro": 0.35, "avenidaCada": 3},
    "metropoli": {"extension": 6000, "alturaMax": 420, "alturaMedia": 55, "rio": true},
    "costera": {"extension": 3000, "costa": true, "alturaMax": 220},
    "noche": {"ventanas": 0.55, "farolas": 1},
    "escala_km": {"regla": true, "referencia": "max", "objetoEscala": {"forma": "esfera", "tamano": 1000}}
  },
  "animaciones": ["ventanas", "luz", "farolas"],
  "muestras": [
    {"titulo": "3 km · oblicua", "opciones": {}, "vista": {"az": 30, "el": 28, "dist": 4200}},
    {"titulo": "centro · rascacielos", "opciones": {"regla": true, "referencia": "max"}, "vista": {"az": 20, "el": 9, "dist": 2300}},
    {"titulo": "skyline · a ras", "opciones": {"semilla": 5, "alturaMax": 340}, "vista": {"az": 200, "el": 2, "dist": 2900}},
    {"titulo": "esfera de 1 km", "opciones": {"objetoEscala": {"forma": "esfera", "tamano": 1000, "pos": [900, -300]}, "regla": true}, "vista": {"az": 35, "el": 16, "dist": 5200}},
    {"titulo": "metropoli · rio", "opciones": {"preset": "metropoli"}, "vista": {"az": 25, "el": 40, "dist": 8500}},
    {"titulo": "costera · noche", "opciones": {"costa": true, "ventanas": 0.6, "farolas": 1}, "vista": {"az": 200, "el": 22, "dist": 4000}},
    {"titulo": "barrio 600 m", "opciones": {"preset": "barrio", "semilla": 4}, "vista": {"az": 40, "el": 30, "dist": 950}},
    {"titulo": "cenital", "opciones": {"extension": 2000, "rio": {"ancho": 110, "z": 250}}, "vista": {"az": 0, "el": 85, "dist": 3800}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const suave = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const sem = op.semilla | 0, h = (n, s) => K.hash(n, sem * 1009 + (s || 0));
  const E = clamp(op.extension || 3000, 200, 20000), B = op.manzana || 90, wC = op.calle || 16, wA = op.avenida || 34;
  const hMax = op.alturaMax || 260, hMed = op.alturaMedia || 40, hMin = op.alturaMin || 7, rC = op.radioCentro || 0.2;
  const R = E / 2, PI = Math.PI;
  // ---------------------------------------------------------------- suelo del lugar (bioma o terreno) y su color
  const SUELO = op.suelo && op.suelo.alturaEn ? op.suelo : op.terreno && op.terreno.alturaEn ? op.terreno : null;
  const Y = SUELO ? (x, z) => SUELO.alturaEn(x, z) : () => 0;
  const yc = Y(0, 0);
  const yCalle = op.elevacion === undefined || op.elevacion === null ? 0.01 + E * 1.2e-5 : op.elevacion, BASE = Math.max(0.2, yCalle + 0.15);
  let cSuelo = op.colorSuelo ? K.color(op.colorSuelo) : null;
  if (!cSuelo && SUELO && SUELO.colorEn) {          // tono medio del lugar alrededor del casco
    cSuelo = new THREE.Color(0, 0, 0);
    for (let k = 0; k < 8; k++) cSuelo.add(SUELO.colorEn(Math.cos(k * PI / 4) * R * 1.3, Math.sin(k * PI / 4) * R * 1.3));
    cSuelo.multiplyScalar(1 / 8);
  }
  const cTerr = cSuelo ? cSuelo.clone() : K.color(T.paleta.verde || "#6d9158").lerp(K.color("neutro"), 0.45);
  const colorEn = SUELO && SUELO.colorEn ? (x, z) => SUELO.colorEn(x, z) : () => cTerr;
  if (op.horizonte) {
    const hz = op.horizonte === true ? K.tema.escenario.fondo.centro : op.horizonte;
    if (V.fondo) V.fondo({ centro: hz, borde: hz });
    if (V.niebla && op.niebla !== false) V.niebla(hz, E * 0.9, E * 4.5);
  }
  const mezcla = (a, b, u) => K.color(a).lerp(K.color(b), u);
  const g = new THREE.Group(); g.name = "ciudad";
  const partes = {};
  const _o = new THREE.Object3D();
  const caja1 = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const po = (f) => ({ polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f });

  // ---------------------------------------------------------------- agua: río y costa
  const rio = op.rio ? Object.assign({ ancho: 140, z: 0, ondas: 1 }, op.rio === true ? {} : op.rio) : null;
  const costaZ = op.costa === true ? R * 0.42 : typeof op.costa === "number" ? op.costa : null;
  const rioZ = (x) => rio.z + Math.sin(x / E * PI * 2 * rio.ondas + h(1, 7) * 6) * E * 0.06;
  const costa = (x) => costaZ + Math.sin(x / E * PI * 3 + h(2, 7) * 6) * E * 0.04;
  const enAgua = (x, z, m) => (rio && Math.abs(z - rioZ(x)) < rio.ancho / 2 + (m || 0)) || (costaZ !== null && z > costa(x) - (m || 0));
  const dAgua = (x, z) => Math.min(rio ? Math.abs(z - rioZ(x)) - rio.ancho / 2 : Infinity, costaZ !== null ? costa(x) - z : Infinity);
  const WP = op.ribera || B * 0.85;

  // ---------------------------------------------------------------- trama y urbanización (casco → suburbio → disperso)
  const R2 = R * 1.38;
  function trama() {
    const lin = []; let x = -R2, k = 0;
    while (x < R2) { const w = k % (op.avenidaCada || 5) === 0 ? wA : wC; lin.push({ c: x + w / 2, w, k }); x += w + B; k++; }
    const fin = lin[lin.length - 1], sobra = R2 - (fin.c + fin.w / 2);
    let k0 = 0, dm = Infinity;
    for (const l of lin) { l.c += sobra / 2; if (l.w === wA && Math.abs(l.c) < dm) { dm = Math.abs(l.c); k0 = l.k; } }
    return lin;
  }
  const LX = trama(), LZ = trama();
  const arm = [1, 2, 3, 5].map((k) => [k, h(40 + k, 1) * 6.283, (0.5 + h(50 + k, 1)) / k]);
  const contorno = (x, z) => { const a = Math.atan2(z, x); return R * (0.86 + 0.12 * arm.reduce((s2, q) => s2 + Math.sin(q[0] * a + q[1]) * q[2], 0) / 1.6); };
  const ruido = (x, z) => 0.5 * Math.sin(x / 410 + h(60, 1) * 6) * Math.sin(z / 370 + h(61, 1) * 6) + 0.5 * Math.sin((x + z) / 230 + h(62, 1) * 6);
  const sRel = (x, z) => Math.hypot(x, z) / contorno(x, z) + 0.05 * ruido(x, z);      // 1 ≈ borde del casco antiguo
  const bloques = [], mapa = new Map();
  for (let i = 0; i < LX.length - 1; i++) for (let j = 0; j < LZ.length - 1; j++) {
    const x0 = LX[i].c + LX[i].w / 2, x1 = LX[i + 1].c - LX[i + 1].w / 2, z0 = LZ[j].c + LZ[j].w / 2, z1 = LZ[j + 1].c - LZ[j + 1].w / 2;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, id = i * 4099 + j;
    if (enAgua(cx, cz, 6) || enAgua(x0, z0, 4) || enAgua(x1, z1, 4) || enAgua(x0, z1, 4) || enAgua(x1, z0, 4)) continue;
    const s = sRel(cx, cz), d = Math.hypot(cx, cz);
    let clase = s < 0.93 + 0.1 * h(id, 71) ? "urbano" : s < 1.12 + 0.08 * h(id, 72) ? "suburbio" : s < 1.32 + 0.05 * h(id, 73) ? "disperso" : null;
    if (!clase) continue;
    let bx0 = x0, bx1 = x1, bz0 = z0, bz1 = z1, wl = LX[i].w / 2, wr = LX[i + 1].w / 2, wb = LZ[j].w / 2, wf = LZ[j + 1].w / 2;
    if (op.hueco && x1 > -op.hueco[0] / 2 && x0 < op.hueco[0] / 2 && z1 > -op.hueco[1] / 2 && z0 < op.hueco[1] / 2) {
      if (!op.huecoRecortar) continue;
      const hx = op.hueco[0] / 2, hz = op.hueco[1] / 2;
      const cand = [[x0, Math.min(x1, -hx), z0, z1, "l"], [Math.max(x0, hx), x1, z0, z1, "r"], [x0, x1, z0, Math.min(z1, -hz), "b"], [x0, x1, Math.max(z0, hz), z1, "f"]]
        .filter((q) => q[1] - q[0] > 12 && q[3] - q[2] > 12).sort((a, b) => (b[1] - b[0]) * (b[3] - b[2]) - (a[1] - a[0]) * (a[3] - a[2]));
      if (!cand.length) continue;
      [bx0, bx1, bz0, bz1] = cand[0];
      if (cand[0][4] === "l") wr = 0; else if (cand[0][4] === "r") wl = 0; else if (cand[0][4] === "b") wf = 0; else wb = 0;
      clase = "urbano";
    }
    // franja junto al agua: parque de ribera (en el casco y el suburbio)
    const da = Math.min(dAgua(bx0, bz0), dAgua(bx1, bz0), dAgua(bx0, bz1), dAgua(bx1, bz1), dAgua(cx, cz));
    if (da < WP && clase !== "disperso") clase = "ribera";
    else if (clase === "urbano" && h(id, 3) < (op.parques === undefined ? 0.05 : op.parques) && d / R > 0.12) clase = "parque";
    const b = { i, j, id, x0: bx0, x1: bx1, z0: bz0, z1: bz1, cx: (bx0 + bx1) / 2, cz: (bz0 + bz1) / 2, r: d / R, s, clase,
      borde: clamp((s - 0.6) / 0.38, 0, 1), wl, wr, wb, wf };
    b.y = clase === "urbano" || clase === "parque" ? Y(b.cx, b.cz) : 0;
    bloques.push(b); mapa.set(i * 4099 + j, b);
  }
  const conCalle = (i, j) => { const b = mapa.get(i * 4099 + j); return !b || b.clase === "disperso" ? 0 : b.clase === "urbano" || b.clase === "parque" ? 2 : 1; };

  // ---------------------------------------------------------------- colores
  const FACH = [mezcla("claro", "neutro", 0.15), mezcla("claro", "secundario", 0.3), mezcla("claro", "acento", 0.28), mezcla("neutro", "primario", 0.2),
    mezcla("claro", "oscuro", 0.4), mezcla("claro", "primario", 0.25), mezcla("secundario", "oscuro", 0.3), mezcla("claro", "neutro", 0.5)];
  const PIEDRA = [mezcla("claro", "secundario", 0.18), mezcla("claro", "neutro", 0.3), mezcla("claro", "acento", 0.12), mezcla("neutro", "oscuro", 0.25)];
  const VIDRIO = [mezcla("vidrio", "primario", 0.35).lerp(K.color("claro"), 0.18), mezcla("vidrio", "neutro", 0.45), mezcla("vidrio", "primario", 0.2).lerp(K.color("claro"), 0.32),
    mezcla("vidrio", "oscuro", 0.35), mezcla("vidrio", "secundario", 0.25).lerp(K.color("claro"), 0.2)];
  const lista = (n, def) => (T.paleta[n] && T.paleta[n].length ? T.paleta[n] : def).map((c) => K.color(c));
  const MURO = lista("muro", ["#efe6d6", "#e5d2b0", "#f3f2ee", "#c8d4bf"]), TECHO = lista("techo", ["#b4553e", "#4a4f58", "#5b6b80", "#7a5442"]);
  const GRIS = mezcla("neutro", "claro", 0.35), METAL = mezcla("metal", "neutro", 0.3);

  // ---------------------------------------------------------------- registro de alturas
  const celdas = new Map(), CEL = 60;
  const registrar = (x, z, w, d, top) => {
    for (let a = Math.floor((x - w / 2) / CEL); a <= Math.floor((x + w / 2) / CEL); a++)
      for (let b = Math.floor((z - d / 2) / CEL); b <= Math.floor((z + d / 2) / CEL); b++) {
        const k = a + "," + b; (celdas.get(k) || celdas.set(k, []).get(k)).push([x, z, w, d, top]);
      }
  };
  // insts: cajas instanciadas [x, z, w, d, y0, alto, color, estilo, rot]; estilo: 0 vanos · 2 bandas · 4 retícula · 9 sin ventanas
  const insts = [], techos = [], silos = [];
  let nEdif = 0, sumaH = 0, masAlto = null;
  const caja = (x, z, w, d, y0, alto, color, est, rot) => insts.push([x, z, w, d, y0, alto, color, est || 0, rot || 0]);

  // ---------------------------------------------------------------- rascacielos: malla fusionada por familias
  const TP = [], TN = [], TC = [], TF = [];          // posición, normal, color, fachada (estilo, semilla, sin ventanas)
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
  let cCol = null, cF = [0, 0, 0];
  function tri(a, b, c, ref, modo) {
    _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); _n.crossVectors(_a, _b);
    if (_n.lengthSq() < 1e-10) return;
    _n.normalize();
    let flip = false;
    if (modo === "arriba") flip = _n.y < 0; else if (modo === "abajo") flip = _n.y > 0;
    else flip = _n.x * ((a[0] + b[0] + c[0]) / 3 - ref[0]) + _n.z * ((a[2] + b[2] + c[2]) / 3 - ref[2]) < 0;
    if (flip) { _n.negate(); const t = b; b = c; c = t; }
    for (const p of [a, b, c]) { TP.push(p[0], p[1], p[2]); TN.push(_n.x, _n.y, _n.z); TC.push(cCol.r, cCol.g, cCol.b); TF.push(cF[0], cF[1], cF[2]); }
  }
  // prisma de planta poly ([x, z] locales) entre y0 e y1; s1 = escala arriba, r1 = giro arriba (rad), seg = anillos,
  // incl = [ax, az] pendiente del techo (m por m), base = tapa inferior
  function prisma(poly, o) {
    const seg = o.seg || 1, x = o.x || 0, z = o.z || 0, s1 = o.s1 === undefined ? 1 : o.s1, r0 = o.r0 || 0, r1 = o.r1 === undefined ? r0 : o.r1, inc = o.incl || [0, 0];
    const anillos = [];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, s = 1 + (s1 - 1) * t, r = r0 + (r1 - r0) * t, cr = Math.cos(r), sr = Math.sin(r);
      anillos.push(poly.map((p) => { const lx = (p[0] * cr - p[1] * sr) * s, lz = (p[0] * sr + p[1] * cr) * s; return [x + lx, o.y0 + (o.y1 - o.y0) * t + t * (inc[0] * lx + inc[1] * lz), z + lz]; }));
    }
    const ref = [x, 0, z], n = poly.length;
    for (let k = 0; k < seg; k++) for (let i = 0; i < n; i++) {
      const a = anillos[k][i], b = anillos[k][(i + 1) % n], c = anillos[k + 1][(i + 1) % n], d = anillos[k + 1][i];
      tri(a, b, c, ref); tri(a, c, d, ref);
    }
    const idx = THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(p[0], p[1])), []);
    const top = anillos[seg], bot = anillos[0];
    for (const f of idx) {
      tri(top[f[0]], top[f[1]], top[f[2]], ref, "arriba");
      if (o.base) tri(bot[f[0]], bot[f[1]], bot[f[2]], ref, "abajo");
    }
  }
  const PL = {
    rect: (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]],
    chaf: (w, d, c) => [[-w / 2 + c, -d / 2], [w / 2 - c, -d / 2], [w / 2, -d / 2 + c], [w / 2, d / 2 - c], [w / 2 - c, d / 2], [-w / 2 + c, d / 2], [-w / 2, d / 2 - c], [-w / 2, -d / 2 + c]],
    elipse: (a, b, n) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 2 * PI) * a, Math.sin(i / n * 2 * PI) * b]),
    tri: (r, c) => { const p = []; for (let k = 0; k < 3; k++) { const a = k * 2 * PI / 3 - PI / 2; p.push([Math.cos(a - c) * r, Math.sin(a - c) * r], [Math.cos(a + c) * r, Math.sin(a + c) * r]); } return p; },
  };
  const bloqueT = (x, z, w, d, y0, y1, o) => prisma(PL.rect(w, d), Object.assign({ x, z, y0, y1 }, o || {}));
  function mastil(x, z, y0, alto, ancho) {
    const f = cF; cF = [9, f[1], 1]; const c0 = cCol; cCol = METAL;
    bloqueT(x, z, ancho * 3, ancho * 3, y0, y0 + alto * 0.08);
    bloqueT(x, z, ancho, ancho, y0 + alto * 0.08, y0 + alto, { s1: 0.4 });
    cF = f; cCol = c0;
  }
  const FAMILIAS = ["artdeco", "conica", "torsion", "cilindro", "eliptica", "triangular", "y", "cuna", "calada", "gemelas", "portico", "piramidal", "apilada", "clasica"];
  const PESOS = [1.1, 1.2, 0.8, 1, 0.8, 0.7, 0.7, 1, 0.6, 0.35, 0.3, 0.35, 0.6, 2.2];
  function torre(fam, x, z, y0, W, D, H, col, seed, emblema) {
    const r = K.aleatorio(seed * 7 + 13), S = Math.min(W, D);
    cCol = col;
    const est = (e) => { cF = [e, seed % 997, 0]; };
    const y1 = y0 + H;
    switch (fam) {
      case "artdeco": {          // retranqueos sucesivos con esquinas achaflanadas y aguja
        est(r() < 0.5 ? 4 : 3);
        const n = 3 + Math.floor(r() * 3); let y = y0, w = W, d = D;
        const cortes = [0.45, 0.68, 0.82, 0.92, 1].slice(5 - n);
        for (const c of cortes) { const yy = y0 + H * c; prisma(PL.chaf(w, d, Math.min(w, d) * 0.12), { x, z, y0: y, y1: yy }); y = yy; w *= 0.8; d *= 0.8; }
        cF = [9, seed % 997, 1]; prisma(PL.rect(w * 0.7, d * 0.7), { x, z, y0: y1, y1: y1 + H * (emblema ? 0.22 : 0.14), s1: 0.03, seg: 1 });
        break;
      }
      case "conica": {           // se afina hacia arriba
        est(r() < 0.6 ? 1 : 2);
        prisma(r() < 0.5 ? PL.rect(W, D) : PL.chaf(W, D, S * 0.18), { x, z, y0, y1, s1: 0.55 + r() * 0.15, seg: 2 });
        if (r() < 0.6) mastil(x, z, y1, H * 0.18, 1.4);
        break;
      }
      case "torsion": {          // planta que gira con la altura
        est(r() < 0.6 ? 1 : 2);
        const giro = (0.6 + r() * 0.9) * (r() < 0.5 ? -1 : 1);
        prisma(PL.chaf(S, S, S * 0.22), { x, z, y0, y1, s1: 0.78, r0: r() * PI, r1: r() * PI + giro, seg: 14 });
        break;
      }
      case "cilindro": {
        est(2);
        const rr = S / 2;
        prisma(PL.elipse(rr, rr, 22), { x, z, y0, y1: y0 + H * 0.94 });
        prisma(PL.elipse(rr * 0.82, rr * 0.82, 22), { x, z, y0: y0 + H * 0.94, y1 });
        mastil(x, z, y1, H * 0.16, 1.2);
        break;
      }
      case "eliptica": {         // planta elíptica con techo inclinado
        est(1);
        const ang = r() * PI;
        prisma(PL.elipse(W / 2, D * 0.32, 24), { x, z, y0, y1: y0 + H * 0.88, r0: ang });
        prisma(PL.elipse(W / 2, D * 0.32, 24), { x, z, y0: y0 + H * 0.88, y1: y0 + H * 0.88 + 0.01, r0: ang, incl: [H * 0.12 / (W / 2), 0] });
        break;
      }
      case "triangular": {       // planta triangular de esquinas romas, corona en cuña
        est(1);
        const rr = S * 0.62, ang = r() * PI;
        prisma(PL.tri(rr, 0.22), { x, z, y0, y1: y0 + H * 0.9, r0: ang });
        prisma(PL.tri(rr, 0.22), { x, z, y0: y0 + H * 0.9, y1: y0 + H * 0.9 + 0.01, r0: ang, incl: [0, H * 0.2 / rr] });
        break;
      }
      case "y": {                // tres alas a 120° que se escalonan en espiral
        est(2);
        const ang = r() * PI, lw = S * 0.3;
        for (let k = 0; k < 3; k++) {
          const a = ang + k * 2 * PI / 3, hk = H * (0.72 + 0.14 * k);
          prisma(PL.rect(S * 0.5, lw).map((p) => [p[0] + S * 0.25, p[1]]), { x, z, y0, y1: y0 + hk, r0: a });
        }
        prisma(PL.elipse(lw * 0.75, lw * 0.75, 6), { x, z, y0, y1 });
        mastil(x, z, y1, H * 0.12, 1.2);
        break;
      }
      case "cuna": {             // remate en cuña
        est(3);
        const ang = r() < 0.5 ? 0 : PI / 2, sl = (0.5 + r() * 0.5) * H * 0.16 / (S / 2);
        bloqueT(x, z, W, D, y0, y0 + H * 0.86);
        prisma(PL.rect(W, D), { x, z, y0: y0 + H * 0.86, y1: y0 + H * 0.86 + 0.01, incl: ang ? [0, sl] : [sl, 0] });
        break;
      }
      case "calada": {           // corona calada: marco abierto sobre la azotea
        est(4);
        const yc0 = y0 + H * 0.9;
        bloqueT(x, z, W, D, y0, yc0);
        const t = Math.max(1.5, S * 0.07);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) bloqueT(x + sx * (W / 2 - t / 2), z + sz * (D / 2 - t / 2), t, t, yc0, y1);
        bloqueT(x, z - D / 2 + t / 2, W, t, y1 - t * 1.4, y1); bloqueT(x, z + D / 2 - t / 2, W, t, y1 - t * 1.4, y1);
        bloqueT(x - W / 2 + t / 2, z, t, D, y1 - t * 1.4, y1); bloqueT(x + W / 2 - t / 2, z, t, D, y1 - t * 1.4, y1);
        break;
      }
      case "gemelas": {          // dos torres unidas por un puente aéreo
        est(r() < 0.5 ? 1 : 3);
        const ejeX = W >= D, a = (ejeX ? W : D) * 0.36, b = ejeX ? D : W, sep = (ejeX ? W : D) * 0.32;
        for (const sg of [-1, 1]) {
          const tx = x + (ejeX ? sg * sep : 0), tz = z + (ejeX ? 0 : sg * sep), hh = sg < 0 ? H : H * 0.94;
          prisma(PL.chaf(ejeX ? a : b, ejeX ? b : a, a * 0.15), { x: tx, z: tz, y0, y1: y0 + hh });
          mastil(tx, tz, y0 + hh, H * 0.12, 1.2);
        }
        cF = [2, seed % 997, 0];
        bloqueT(x, z, ejeX ? sep * 2 - a : b * 0.35, ejeX ? b * 0.35 : sep * 2 - a, y0 + H * 0.5, y0 + H * 0.5 + 9, { base: true });
        break;
      }
      case "portico": {          // vacío central: dos patas y un cuerpo superior
        est(2);
        const ejeX = W >= D, L = ejeX ? W : D, A = ejeX ? D : W, pata = L * 0.32;
        for (const sg of [-1, 1]) bloqueT(x + (ejeX ? sg * (L / 2 - pata / 2) : 0), z + (ejeX ? 0 : sg * (L / 2 - pata / 2)), ejeX ? pata : A, ejeX ? A : pata, y0, y0 + H * 0.72);
        bloqueT(x, z, W, D, y0 + H * 0.72, y1, { base: true });
        break;
      }
      case "piramidal": {
        est(1);
        bloqueT(x, z, S, S, y0, y0 + H * 0.45);
        prisma(PL.rect(S, S), { x, z, y0: y0 + H * 0.45, y1: y1 + H * 0.1, s1: 0.06 });
        break;
      }
      case "apilada": {          // bloques apilados y desfasados
        est(4);
        const n = 4 + Math.floor(r() * 3); let y = y0;
        for (let k = 0; k < n; k++) {
          const hk = H / n, w = W * (0.7 + 0.3 * r()), d = D * (0.7 + 0.3 * r());
          prisma(PL.rect(w, d), { x: x + (r() - 0.5) * W * 0.25, z: z + (r() - 0.5) * D * 0.25, y0: y, y1: y + hk, r0: (r() - 0.5) * 0.7 });
          y += hk;
        }
        break;
      }
      default: {                 // clásica: dos o tres cuerpos con retranqueo
        est([0, 1, 2, 4][Math.floor(r() * 4)]);
        const tiers = H > 150 ? [[0.5, 1], [0.8, 0.78], [1, 0.56]] : [[0.62, 1], [1, 0.74]];
        let y = y0;
        for (const [hasta, e] of tiers) { bloqueT(x, z, W * e, D * e, y, y0 + H * hasta); y = y0 + H * hasta; }
        if (r() < 0.5) mastil(x, z, y1, H * 0.15, 1.3);
      }
    }
  }

  // ---------------------------------------------------------------- lotes del casco
  const lotesTorre = [];
  const dens = op.densidad === undefined ? 0.9 : op.densidad;
  bloques.forEach((b) => {
    if (b.clase !== "urbano") return;
    const anillo = b.r < rC ? 0 : b.r < 0.55 ? 1 : 2;
    const n = anillo === 0 ? 2 : anillo === 1 ? 3 : 4;
    const lw = (b.x1 - b.x0) / n, ld = (b.z1 - b.z0) / n, y0 = b.y + BASE;
    for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) {
      const id = b.id * 37 + a * 7 + c;
      if (h(id, 5) > dens * (1 - 0.55 * b.borde)) continue;
      if (n > 2 && a > 0 && a < n - 1 && c > 0 && c < n - 1 && h(id, 6) < 0.7) continue;
      const lx = b.x0 + lw * (a + 0.5), lz = b.z0 + ld * (c + 0.5);
      const r = Math.hypot(lx, lz) / R;
      const base = hMin + (hMed - hMin) * Math.pow(clamp(1 - r / 0.9, 0, 1), 1.4);
      const cielo = (hMax - hMed) * Math.exp(-Math.pow(r / rC, 2) * 1.6);
      let alto = base * (0.55 + 0.9 * h(id, 8)) * (1 - 0.35 * b.borde) + cielo * Math.pow(h(id, 9), 2.2);
      alto = clamp(Math.round(alto / 3.5) * 3.5, 3.5, hMax);
      const llenar = anillo === 2 ? 0.5 + 0.25 * h(id, 10) : 0.68 + 0.22 * h(id, 10);
      const w = lw * llenar, d = ld * (anillo === 2 ? 0.5 + 0.25 * h(id, 11) : 0.68 + 0.22 * h(id, 11));
      const ox = (h(id, 15) - 0.5) * (lw - w) * 0.6, oz = (h(id, 16) - 0.5) * (ld - d) * 0.6;
      const x = lx + ox, z = lz + oz;
      if (alto > 70) { lotesTorre.push({ x, z, w, d, y0, alto, id, lw, ld }); continue; }
      // edificio medio o bajo: retranqueo, alas a distinta altura, equipos en la azotea
      const color = FACH[Math.floor(h(id, 14) * FACH.length)], est = [0, 0, 2, 4, 2, 0][Math.floor(h(id, 17) * 6)];
      let top = alto; const iMain = insts.length;
      if (alto > 16 && w > 22 && h(id, 18) < 0.3) {          // dos alas de distinta altura
        const f = 0.5 + 0.15 * h(id, 19), a2 = clamp(Math.round(alto * (0.45 + 0.3 * h(id, 20)) / 3.5) * 3.5, 3.5, alto);
        caja(x - w * (1 - f) / 2, z, w * f, d, y0, alto, color, est); caja(x + w * f / 2, z, w * (1 - f), d * 0.9, y0, a2, FACH[(Math.floor(h(id, 14) * 8) + 3) % 8], est);
      } else if (alto > 20 && h(id, 21) < 0.45) {            // retranqueo superior
        const a1 = Math.round(alto * (0.6 + 0.2 * h(id, 22)) / 3.5) * 3.5;
        caja(x, z, w, d, y0, a1, color, est); caja(x, z, w * 0.72, d * 0.72, y0 + a1, alto - a1, color, est);
      } else caja(x, z, w, d, y0, alto, color, est);
      if (alto > 9 && h(id, 23) < 0.65) {                    // equipos de azotea
        const ne = 1 + Math.floor(h(id, 24) * 2.5);
        for (let k = 0; k < ne; k++) caja(x + (h(id, 25 + k) - 0.5) * w * 0.45, z + (h(id, 28 + k) - 0.5) * d * 0.45, 3 + 4 * h(id, 31 + k), 3 + 4 * h(id, 34 + k), y0 + top, 2 + 2.5 * h(id, 37 + k), GRIS, 9);
      }
      registrar(x, z, w, d, y0 + alto); nEdif++; sumaH += alto;
      if (!masAlto || alto > masAlto.altura) masAlto = { x, z, altura: alto, ancho: Math.max(w, d), y0, torre: false, inst: iMain };
    }
  });
  // rascacielos: el más céntrico mide alturaMax y es emblema; 1–2 emblemas más por semilla
  const emblemas = [];
  const usarEstilos = op.estilos !== false;
  if (lotesTorre.length) {
    lotesTorre.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
    const t0 = lotesTorre[0]; t0.alto = hMax; t0.emblema = true; t0.w = Math.max(t0.w, Math.min(t0.lw * 0.95, 46)); t0.d = Math.max(t0.d, Math.min(t0.ld * 0.95, 46));
    const nE = 1 + Math.floor(h(5, 90) * 2);
    for (let k = 0; k < nE; k++) {
      const c = lotesTorre[1 + Math.floor(h(k, 91) * Math.min(10, lotesTorre.length - 1))];
      if (c && !c.emblema) { c.emblema = true; c.alto = Math.max(c.alto, Math.round(hMax * (0.68 + 0.16 * h(k, 92)) / 3.5) * 3.5); c.w = Math.max(c.w, c.lw * 0.85); c.d = Math.max(c.d, c.ld * 0.85); }
    }
    const EXPRESIVAS = ["torsion", "artdeco", "gemelas", "eliptica", "calada", "y", "triangular", "portico"];
    let ke = Math.floor(h(3, 93) * EXPRESIVAS.length);
    const sumaP = PESOS.reduce((a, b) => a + b, 0);
    for (const t of lotesTorre) {
      if (!t.emblema) t.alto = Math.min(t.alto, hMax * 0.9);
      let fam;
      if (!usarEstilos) fam = "clasica";
      else if (t.emblema) fam = EXPRESIVAS[ke++ % EXPRESIVAS.length];
      else { let u = h(t.id, 94) * sumaP; fam = FAMILIAS[FAMILIAS.length - 1]; for (let k = 0; k < PESOS.length; k++) { u -= PESOS[k]; if (u <= 0) { fam = FAMILIAS[k]; break; } } }
      if ((fam === "gemelas" || fam === "portico") && !t.emblema && Math.max(t.w, t.d) < 40) fam = "conica";
      const vidrio = ["artdeco", "calada", "apilada"].includes(fam) ? h(t.id, 12) < 0.25 : h(t.id, 12) < 0.75;
      const col = vidrio ? VIDRIO[Math.floor(h(t.id, 13) * VIDRIO.length)] : PIEDRA[Math.floor(h(t.id, 14) * PIEDRA.length)];
      t.fam = fam; t.v0 = TP.length / 3;
      torre(fam, t.x, t.z, t.y0, t.w, t.d, t.alto, col, t.id, !!t.emblema);
      t.v1 = TP.length / 3;
      registrar(t.x, t.z, t.w, t.d, t.y0 + t.alto); nEdif++; sumaH += t.alto;
      if (!masAlto || t.alto > masAlto.altura) masAlto = { x: t.x, z: t.z, altura: t.alto, ancho: Math.max(t.w, t.d), y0: t.y0, torre: t };
      if (t.emblema) emblemas.push({ x: t.x, z: t.z, y0: t.y0, altura: t.alto, familia: fam });
    }
  } else if (masAlto && masAlto.altura < hMax) {           // ciudad baja: el lote más céntrico sube a alturaMax
    let mejor = -1, dm = Infinity;
    insts.forEach((q, i) => { const dd = Math.hypot(q[0], q[1]); if (q[7] !== 9 && dd < dm) { dm = dd; mejor = i; } });
    if (mejor >= 0) { const q = insts[mejor]; q[5] = hMax; q[2] = Math.max(q[2], 24); q[3] = Math.max(q[3], 24); registrar(q[0], q[1], q[2], q[3], q[4] + q[5]); masAlto = { x: q[0], z: q[1], altura: hMax, ancho: Math.max(q[2], q[3]), y0: q[4], torre: false, inst: mejor }; }
  }
  let referencia = null;
  if (op.referencia === "max" || op.referencia === true) referencia = masAlto;
  else if (typeof op.referencia === "number") {
    const pos = op.referenciaPos || [R * 0.3, R * 0.05], y0 = Y(pos[0], pos[1]) + BASE;
    const t = { x: pos[0], z: pos[1], y0, altura: op.referencia, ancho: 32, torre: { v0: TP.length / 3 } };
    torre("clasica", pos[0], pos[1], y0, 32, 32, op.referencia, K.color("acento"), 777, false); t.torre.v1 = TP.length / 3;
    registrar(pos[0], pos[1], 32, 32, y0 + op.referencia);
    referencia = t;
  }

  // ---------------------------------------------------------------- suburbio y construcciones dispersas
  const arb = [];                       // árboles: [x, z, alto, tono]
  const yMin = (x, z, w, d) => Math.min(Y(x - w / 2, z - d / 2), Y(x + w / 2, z - d / 2), Y(x - w / 2, z + d / 2), Y(x + w / 2, z + d / 2), Y(x, z));
  function casa(x, z, w, d, alto, id, rot) {
    const y0 = yMin(x, z, w, d) - 0.4, y1 = Math.max(Y(x, z), y0 + 0.4) + alto;
    caja(x, z, w, d, y0, y1 - y0, MURO[Math.floor(h(id, 41) * MURO.length)], 0, rot);
    techos.push([x, z, w + 0.8, d + 0.8, y1, Math.min(w, d) * (0.25 + 0.15 * h(id, 42)), TECHO[Math.floor(h(id, 43) * TECHO.length)], rot || 0]);
    registrar(x, z, w, d, y1);
  }
  function galpon(x, z, w, d, id, rot) {
    const y0 = yMin(x, z, w, d) - 0.5, alto = 6 + 4 * h(id, 51), y1 = Math.max(Y(x, z), y0 + 0.5) + alto;
    caja(x, z, w, d, y0, y1 - y0, h(id, 52) < 0.5 ? GRIS : MURO[Math.floor(h(id, 53) * MURO.length)], 9, rot);
    techos.push([x, z, w + 1, d + 1, y1, Math.min(w, d) * 0.12, h(id, 54) < 0.5 ? METAL : TECHO[Math.floor(h(id, 55) * TECHO.length)], rot || 0]);
    registrar(x, z, w, d, y1);
  }
  function silo(x, z, r, alto) { const y0 = Y(x, z) - 0.5; silos.push([x, z, r, y0, alto + 0.5]); registrar(x, z, r * 2, r * 2, y0 + alto); }
  bloques.forEach((b) => {
    const W = b.x1 - b.x0, D = b.z1 - b.z0, id = b.id;
    if (b.clase === "suburbio") {
      const p = clamp(0.9 - (b.s - 0.95) * 2.6, 0.12, 0.9);
      if (h(id, 44) < 0.08 && b.s < 1.05) {                // escuela, supermercado o bloque bajo
        const w = W * 0.55, d = D * 0.45, x = b.cx + (h(id, 45) - 0.5) * W * 0.3, z = b.cz + (h(id, 46) - 0.5) * D * 0.3, y0 = yMin(x, z, w, d) - 0.4;
        caja(x, z, w, d, y0, 7 + 8 * h(id, 47) + (Y(x, z) - y0), FACH[Math.floor(h(id, 48) * 8)], 2); registrar(x, z, w, d, y0 + 10);
      } else {
        const nf = Math.max(2, Math.floor(W / 14)), lado = W / nf;
        for (const fila of [0, 1]) for (let k = 0; k < nf; k++) {
          const q = id * 101 + fila * 31 + k;
          if (h(q, 56) > p) { if (h(q, 57) < 0.35) arb.push([b.x0 + lado * (k + 0.5), fila ? b.z1 - 14 : b.z0 + 14, 5 + 5 * h(q, 58), h(q, 59)]); continue; }
          const w = lado * (0.6 + 0.2 * h(q, 60)), d = 8 + 4 * h(q, 61), x = b.x0 + lado * (k + 0.5) + (h(q, 62) - 0.5) * 2;
          const z = fila ? b.z1 - 6 - d / 2 - 3 * h(q, 63) : b.z0 + 6 + d / 2 + 3 * h(q, 63);
          casa(x, z, w, d, 3 + (h(q, 64) < 0.3 ? 3 : 0) + 1.2 * h(q, 65), q);
          if (h(q, 66) < 0.6) arb.push([x + (h(q, 67) - 0.5) * w, fila ? z - d / 2 - 6 : z + d / 2 + 6, 4 + 5 * h(q, 68), h(q, 69)]);
        }
      }
      if (h(id, 70) < 0.5) for (let k = 0; k < 4; k++) arb.push([b.x0 + 6 + h(id * 3 + k, 74) * (W - 12), b.cz + (h(id * 3 + k, 75) - 0.5) * 12, 6 + 5 * h(id * 3 + k, 76), h(id * 3 + k, 77)]);
    } else if (b.clase === "disperso") {
      const p = clamp(0.42 * (1.34 - b.s) / 0.22, 0, 0.42);
      if (h(id, 80) < p) {
        const t = h(id, 81), x = b.x0 + 18 + h(id, 82) * (W - 36), z = b.z0 + 18 + h(id, 83) * (D - 36), rot = (h(id, 84) - 0.5) * 0.3;
        if (t < 0.4) { casa(x, z, 10 + 4 * h(id, 85), 9 + 3 * h(id, 86), 3.2 + 2 * h(id, 87), id, rot); arb.push([x + 12, z + 6, 7 + 4 * h(id, 88), h(id, 89)], [x - 9, z + 11, 6 + 4 * h(id, 90), h(id, 91)]); }
        else if (t < 0.62) galpon(x, z, 26 + 20 * h(id, 85), 16 + 10 * h(id, 86), id, rot);
        else if (t < 0.8) {                                 // granja: galpón y silos
          galpon(x, z, 22 + 10 * h(id, 85), 14 + 6 * h(id, 86), id, 0);
          const ns = 2 + Math.floor(h(id, 87) * 2);
          for (let k = 0; k < ns; k++) silo(x + 18 + k * 9, z - 4, 3.4, 14 + 6 * h(id, 88));
        } else { for (let k = 0; k < 3; k++) casa(x + k * 16, z + (h(id * 5 + k, 89) - 0.5) * 8, 10, 9, 3.4, id * 5 + k, rot); }
      }
      // arbolado disperso de la transición: hileras junto a los caminos y grupos sueltos
      if (h(id, 95) < 0.35) { const n = 4 + Math.floor(h(id, 96) * 8), z = h(id, 97) < 0.5 ? b.z0 + 4 : b.z1 - 4; for (let k = 0; k < n; k++) arb.push([b.x0 + 6 + k * (W - 12) / n, z, 7 + 5 * h(id * 9 + k, 98), h(id * 9 + k, 99)]); }
      else if (h(id, 95) < 0.6) { const gx = b.x0 + 15 + h(id, 100) * (W - 30), gz = b.z0 + 15 + h(id, 101) * (D - 30); for (let k = 0; k < 6; k++) arb.push([gx + (h(id * 7 + k, 102) - 0.5) * 30, gz + (h(id * 7 + k, 103) - 0.5) * 30, 6 + 6 * h(id * 7 + k, 104), h(id * 7 + k, 105)]); }
    } else if (b.clase === "parque" || b.clase === "ribera") {
      const n = Math.round(W * D / (b.clase === "parque" ? 130 : 220));
      for (let k = 0; k < n; k++) { const q = id * 997 + k; arb.push([b.x0 + 4 + h(q, 21) * (W - 8), b.z0 + 4 + h(q, 22) * (D - 8), 5 + 4 * h(q, 23), h(q, 24), b.clase === "parque"]); }
    }
  });

  // ---------------------------------------------------------------- calles: tiras sobre el suelo que se prolongan y se desvanecen
  const cAsf = cSuelo ? cSuelo.clone().lerp(K.color("neutro"), 0.3).lerp(K.color("oscuro"), 0.55) : mezcla("oscuro", "neutro", 0.24);
  const salidasL = [];
  const nEmp = op.empalmes === true ? Infinity : typeof op.empalmes === "number" ? op.empalmes : 0;
  const lineas = [];
  for (const eje of ["x", "z"]) {
    const LA = eje === "x" ? LX : LZ, LB = eje === "x" ? LZ : LX;
    LA.forEach((l, i) => {
      const pts = [];
      for (let j = 0; j < LB.length - 1; j++) {
        const a = LB[j].c, b = LB[j + 1].c, ns = Math.max(3, Math.round((b - a) / 18));
        const adj = eje === "x" ? Math.max(conCalle(i - 1, j), conCalle(i, j)) : Math.max(conCalle(j, i - 1), conCalle(j, i));
        for (let k = 0; k < ns; k++) pts.push({ t: a + (b - a) * k / ns, adj });
      }
      pts.push({ t: LB[LB.length - 1].c, adj: false });
      const P = (t) => (eje === "x" ? [l.c, t] : [t, l.c]);
      for (const p of pts) { const q = P(p.t); p.agua = enAgua(q[0], q[1], l.w * 0.3); }
      let i0 = -1, i1 = -1;
      pts.forEach((p, k) => { if (p.adj) { if (i0 < 0) i0 = k; i1 = k; } });
      if (i0 < 0) return;
      for (let k = 0; k < pts.length; k++) { const p = pts[k]; p.w = 0; p.f = 0; if (k >= i0 && k <= i1 && !p.agua) { p.w = p.adj === 2 ? l.w : l.w * 0.62; p.f = p.adj === 2 ? 0 : 0.22; } }
      // prolongación hacia fuera: avenidas (con salida) y una de cada dos calles (camino corto)
      const esAv = l.w === wA, larga = esAv ? R * (0.18 + 0.08 * h(i, eje === "x" ? 110 : 111)) : l.k % 4 === 2 ? R * (0.03 + 0.05 * h(i, eje === "x" ? 112 : 113)) : 0;
      for (const dir of [-1, 1]) {
        const kIni = dir > 0 ? i1 : i0;
        if (!larga) continue;
        const tIni = pts[kIni].t;
        let tSal = tIni;
        // puntos de la prolongación (más allá de la trama si hace falta)
        for (let k = kIni + dir; ; k += dir) {
          let p = pts[k];
          if (!p) { const tt = pts[k - dir].t + dir * 18; if (Math.abs(tt - tIni) > larga + B) break; p = { t: tt, adj: false, w: 0, f: 0, agua: (() => { const q = P(tt); return enAgua(q[0], q[1], l.w * 0.3); })() }; if (dir > 0) pts.push(p); else pts.unshift(p); if (dir < 0) { k = 0; i0++; i1++; } }
          const dd = Math.abs(p.t - tIni);
          if (dd > larga + B * 0.6 || p.agua) break;
          p.ext = true;
          const lim = esAv ? B * 0.6 : 0, u = clamp((dd - lim) / larga, 0, 1);
          const wCam = esAv ? 7 : 4.5;
          const w0 = esAv ? l.w : l.w * 0.62;
          p.w = Math.max(p.w, u < 0.15 ? w0 + (wCam - w0) * suave(0, 0.15, u) : u < 0.6 ? wCam : wCam * (1 - suave(0.6, 1, u)));
          p.f = u < 0.0001 ? p.f : Math.max(p.f, 0.22 + 0.33 * suave(0.05, 1, u));
          p.dirExt = dir; p.u = u;
          if (u === 0 && p.w > 0) tSal = p.t;
        }
        if (esAv) salidasL.push({ pos: P(tSal), rumbo: eje === "x" ? (dir > 0 ? 0 : PI) : (dir > 0 ? PI / 2 : -PI / 2), ancho: l.w, carriles: l.w >= 30 ? 6 : 4, tipo: "avenida", imp: Math.abs(l.c), eje, linea: lineas.length, dir });
      }
      lineas.push({ eje, l, pts, P, i });
    });
  }
  // importancia de las salidas: avenidas más céntricas primero; las n primeras (empalmes) terminan limpias
  salidasL.sort((a, b) => a.imp - b.imp || a.eje.localeCompare(b.eje) || a.dir - b.dir);
  salidasL.forEach((s, k) => {
    if (k >= nEmp) return;
    const L = lineas[s.linea];
    for (const p of L.pts) if (p.ext && p.dirExt === s.dir && p.u > 0.0001) { p.w = 0; p.corte = true; }
  });
  const yRoad = (x, z) => { const y = Y(x, z); return y + yCalle + (SUELO ? 0.06 + clamp(Math.abs(y - yc) * 0.04, 0, 0.5) : 0); };
  function tiras(eje) {
    const P = [], C = [], I = [];
    for (const L of lineas) {
      if (L.eje !== eje) continue;
      const pts = L.pts;
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1];
        if (!(a.w > 0.05 || b.w > 0.05) || a.w <= 0 && !a.ext || b.w <= 0 && !b.ext) continue;
        if (a.agua || b.agua || a.corte || b.corte) continue;
        const n = P.length / 3;
        for (const p of [a, b]) {
          const q = L.P(p.t), y = yRoad(q[0], q[1]), w = p.w / 2;
          const col = p.f > 0 ? cAsf.clone().lerp(colorEn(q[0], q[1]), p.f) : cAsf;
          if (eje === "x") P.push(q[0] - w, y, q[1], q[0] + w, y, q[1]); else P.push(q[0], y, q[1] - w, q[0], y, q[1] + w);
          C.push(col.r, col.g, col.b, col.r, col.g, col.b);
        }
        I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
      }
    }
    if (!I.length) return null;
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I);
    geo.computeVertexNormals();
    const nn = geo.attributes.normal; for (let i = 0; i < nn.count; i++) if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
    const m = K.mat("mate", "#ffffff", Object.assign({ vertexColors: true, side: THREE.DoubleSide }, po(eje === "x" ? -3 : -4)));
    const x = K.malla(geo, m, false); x.receiveShadow = true; g.add(x); return x;
  }
  partes.calles = [tiras("x"), tiras("z")].filter(Boolean);
  partes.suelo = partes.calles[0] || null;

  // ---------------------------------------------------------------- losas del casco y parques (solo el casco lleva losa)
  if (op.terreno !== false && !SUELO) {
    const t = K.malla(new THREE.CircleGeometry(E * 6, 96).rotateX(-PI / 2), K.mat("mate", cTerr.clone(), po(4)), false);
    t.position.y = -0.02; t.receiveShadow = true; g.add(t); partes.terreno = t;
  }
  const mMz = K.mat("mate", cSuelo ? cSuelo.clone().lerp(K.color("neutro"), 0.35).lerp(K.color("claro"), 0.2) : mezcla("neutro", "claro", 0.22), po(-2));
  const mPq = K.mat("mate", K.color(op.colorParque || "#6d9158"), po(-2));
  const losas = (lista, m) => {
    if (!lista.length) return null;
    const x = new THREE.InstancedMesh(caja1, m, lista.length);
    lista.forEach((b, i) => {
      const y0 = Math.min(b.y, yMin(b.cx, b.cz, b.x1 - b.x0, b.z1 - b.z0)) - 1;
      _o.position.set(b.cx, y0, b.cz); _o.rotation.set(0, 0, 0); _o.scale.set(b.x1 - b.x0, b.y + BASE - y0, b.z1 - b.z0); _o.updateMatrix(); x.setMatrixAt(i, _o.matrix);
    });
    x.instanceMatrix.needsUpdate = true; x.receiveShadow = true; x.computeBoundingSphere(); g.add(x); return x;
  };
  partes.manzanas = losas(bloques.filter((b) => b.clase === "urbano"), mMz);
  partes.parques = losas(bloques.filter((b) => b.clase === "parque"), mPq);

  // ---------------------------------------------------------------- agua, riberas de parque, puentes y muelles
  const mAgua = K.mat("vidrio", op.colorAgua ? K.color(op.colorAgua) : mezcla("primario", "oscuro", 0.72), Object.assign({ roughness: 0.12, metalness: 0.1 }, po(-6)));
  const cPasto = K.color(op.colorParque || "#6d9158"), cPaseo = mezcla("claro", "neutro", 0.25), cArena = K.color("#dccb9c").lerp(K.color("claro"), 0.15);
  if (cSuelo) cArena.lerp(cSuelo, 0.25);
  const RP = [], RC = [], RI = [];
  // franja de ribera: perfil transversal desde el agua hacia tierra (d = m desde la orilla); dirZ = sentido hacia tierra
  function ribera(xs, orilla, dirZ, playa) {
    let prev = null;
    for (const x of xs) {
      const z0 = orilla(x), s = sRel(x, z0 + dirZ * WP), q = clamp((1.18 - s) / 0.16, 0, 1);
      if (q <= 0 && (!prev || prev.q <= 0)) { prev = { q }; continue; }
      const pl = playa ? playa(x) * q : 0, ancho = (WP + B * 1.1) * (0.35 + 0.65 * q);
      const cols = [[-4, playa ? cArena : cPasto], [pl, playa ? cArena : cPasto]];
      const cp = q > 0.3 ? cPaseo : cPasto; cols.push([pl + 0.6, cp], [pl + 9, cp], [pl + 9.6, cPasto]);
      cols.push([ancho * 0.7, cPasto], [ancho, null]);
      const n = RP.length / 3;
      for (const [d, c] of cols) {
        const z = z0 + dirZ * d, y = Y(x, z) + yCalle * 0.6 + (SUELO ? 0.04 : 0);
        const ct = c ? c.clone().lerp(colorEn(x, z), 1 - q) : colorEn(x, z);
        RP.push(x, y, z); RC.push(ct.r, ct.g, ct.b);
      }
      if (prev && prev.n !== undefined && prev.m === cols.length) for (let k = 0; k < cols.length - 1; k++) { const a = prev.n + k, b = n + k; RI.push(a, b, a + 1, b, b + 1, a + 1); }
      prev = { q, n, m: cols.length };
      // arbolado del paseo
      if (q > 0.3 && h(Math.round(x), 120 + dirZ) < 0.75) arb.push([x + (h(Math.round(x), 121) - 0.5) * 6, z0 + dirZ * (pl + 15 + 5 * h(Math.round(x), 122)), 6 + 4 * h(Math.round(x), 123), h(Math.round(x), 124)]);
      if (q > 0.2 && h(Math.round(x), 125 + dirZ) < 0.5) arb.push([x, z0 + dirZ * (pl + 30 + h(Math.round(x), 126) * (ancho * 0.6 - 30)), 6 + 5 * h(Math.round(x), 127), h(Math.round(x), 128)]);
    }
  }
  const xs = []; for (let x = -R2 * 1.05; x <= R2 * 1.05; x += 14) xs.push(x);
  const obras = [];                                  // puentes y muelles: [x, z, w, d, y0, y1, rot]
  if (rio) {
    const n = 200, pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const x = -E * 5 + 10 * E * i / n, z = rioZ(x);
      const y = SUELO ? Math.min(Y(x, z), Y(x, z - rio.ancho / 2), Y(x, z + rio.ancho / 2)) + 0.05 : 0.03;
      pos.push(x, y, z - rio.ancho / 2 - 3, x, y, z + rio.ancho / 2 + 3);
      if (i < n) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const agua = K.malla(geo, mAgua, false); agua.receiveShadow = true; g.add(agua); partes.agua = agua;
    ribera(xs, (x) => rioZ(x) + rio.ancho / 2, 1, null); ribera(xs, (x) => rioZ(x) - rio.ancho / 2, -1, null);
    // puentes donde cruzan las avenidas (y una de cada tres calles) con calle a ambos lados
    for (const L of lineas) {
      if (L.eje !== "x" || !(L.l.w === wA || L.l.k % 3 === 0)) continue;
      const zc = rioZ(L.l.c), lado = (zz) => L.pts.some((p) => p.w > 0 && Math.abs(p.t - zz) < 20);
      if (!lado(zc - rio.ancho / 2 - 25) || !lado(zc + rio.ancho / 2 + 25)) continue;
      const yb = Math.max(Y(L.l.c, zc - rio.ancho / 2 - 20), Y(L.l.c, zc + rio.ancho / 2 + 20)) + yCalle;
      obras.push([L.l.c, zc, L.l.w - 2, rio.ancho + 40, yb - 1.6, yb + 0.35, 0, true]);
      for (const f of [-0.3, 0, 0.3]) obras.push([L.l.c, zc + f * rio.ancho, L.l.w * 0.5, 4, yb - 8, yb - 1.4, 0, false]);
    }
    for (let k = 0; k < 3; k++) {                    // embarcaderos
      const x = (h(k, 130) - 0.5) * R * 1.1, lado = k % 2 ? 1 : -1, zb = rioZ(x) + lado * rio.ancho / 2;
      if (sRel(x, zb) < 1) obras.push([x, zb - lado * 14, 6, 34, Y(x, zb + lado * 10) - 1.2, Y(x, zb + lado * 10) + 0.9, 0, false]);
    }
  }
  if (costaZ !== null) {
    const n = 200, pos = [], idx = [], yM = yc + 0.03;
    for (let i = 0; i <= n; i++) { const x = -E * 6 + 12 * E * i / n; pos.push(x, yM, costa(x) - 3, x, yM, E * 6); if (i < n) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mar = K.malla(geo, mAgua, false); mar.receiveShadow = true; g.add(mar); partes.mar = mar;
    ribera(xs, costa, -1, (x) => Math.max(0, 22 + 40 * Math.sin(x / 520 + h(3, 131) * 6)));
    for (let k = 0; k < 5; k++) {                    // muelles y espigones
      const x = (h(k, 132) - 0.5) * R * 1.3, zc = costa(x);
      if (sRel(x, zc) > 1.05) continue;
      const L = 70 + 130 * h(k, 133);
      obras.push([x, zc + L / 2 - 20, 9, L, yc - 2, yc + 1.6, 0, false]);
      if (h(k, 134) < 0.5) obras.push([x + 20, zc + L - 25, 40, 8, yc - 2, yc + 1.6, 0, false]);
    }
  }
  if (RI.length) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(RP, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(RC, 3)); geo.setIndex(RI);
    geo.computeVertexNormals();
    const nn = geo.attributes.normal; for (let i = 0; i < nn.count; i++) if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
    const rb = K.malla(geo, K.mat("mate", "#ffffff", Object.assign({ vertexColors: true, side: THREE.DoubleSide }, po(-1))), false); rb.receiveShadow = true; g.add(rb); partes.ribera = rb;
  }
  if (obras.length) {
    const piezas = obras.map((o) => { const b = new THREE.BoxGeometry(o[2], o[5] - o[4], o[3]).translate(o[0], (o[4] + o[5]) / 2, o[1]); K.pintar(b, o[7] ? mezcla("claro", "neutro", 0.35) : mezcla("neutro", "oscuro", 0.2)); return b; });
    const ob = K.malla(K.fusionar(piezas), K.mat("plastico", "#ffffff", { vertexColors: true, roughness: 0.7 }));
    ob.castShadow = true; ob.receiveShadow = true; g.add(ob); partes.obras = ob;
  }
  // árboles fuera del agua y de las calles anchas
  const arbOk = arb.filter((a) => !enAgua(a[0], a[1], 3));

  // ---------------------------------------------------------------- material de fachadas (ventanas en el sombreador)
  const U = {
    uEnc: { value: 0 }, uLuz: { value: 1 }, uPiso: { value: 3.5 }, uCol: { value: 3 },
    uCalido: { value: K.color("faro").lerp(K.color("acento"), 0.35) }, uFrio: { value: K.color("claro").lerp(K.color("primario"), 0.35) },
    uVidrio: { value: mezcla("vidrio", "primario", 0.18) }, uCielo: { value: mezcla("claro", "primario", 0.25) },
  };
  function matFachada(vertexColors) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.05, vertexColors });
    m.envMapIntensity = T.reflejo;
    m.customProgramCacheKey = () => "vm-ciudad-fachadas-2" + (vertexColors ? "v" : "i");
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = "attribute vec3 aFach;\nvarying vec3 vmPos;\nvarying vec3 vmNor;\nvarying vec3 vmF;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        vec4 vmP = vec4(transformed, 1.0); vec3 vmN = normal;
        #ifdef USE_INSTANCING
          vmP = instanceMatrix * vmP; vmN = mat3(instanceMatrix) * normal;
        #endif
        vmPos = vmP.xyz; vmNor = normalize(vmN); vmF = aFach;`);
      s.fragmentShader = `varying vec3 vmPos;\nvarying vec3 vmNor;\nvarying vec3 vmF;
        uniform float uEnc, uLuz, uPiso, uCol; uniform vec3 uCalido, uFrio, uVidrio, uCielo;
        float vmHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        ` + s.fragmentShader
        .replace("#include <color_fragment>", `#include <color_fragment>
          vec3 vmEmis = vec3(0.0); float vmVid = 0.0;
          {
            vec3 n = normalize(vmNor); float est = floor(vmF.x + 0.5);
            if (abs(n.y) < 0.5 && vmF.z < 0.5 && est < 8.5) {
              vec2 tg = normalize(vec2(-n.z, n.x) + 1e-5);
              float u = dot(vmPos.xz, tg);
              vec2 cel = vec2(u / uCol, vmPos.y / uPiso);
              if (est > 2.5 && est < 3.5) cel.x = u / (uCol * 1.6);
              vec2 fw = fwidth(cel), f = fract(cel), id = floor(cel);
              float win;
              if (est < 0.5) win = step(0.18, f.x) * step(f.x, 0.82) * step(0.26, f.y) * step(f.y, 0.86);           // vanos
              else if (est < 1.5) win = step(0.05, f.x) * step(f.x, 0.95) * step(0.08, f.y) * step(f.y, 0.96);      // muro cortina
              else if (est < 2.5) win = step(0.3, f.y) * step(f.y, 0.88) * (0.85 + 0.15 * step(0.04, f.x));       // bandas horizontales
              else if (est < 3.5) win = step(0.34, f.x) * step(f.x, 0.66) * step(0.06, f.y);                       // verticales
              else win = step(0.24, f.x) * step(f.x, 0.76) * step(0.3, f.y) * step(f.y, 0.8);                      // retícula
              float hh = vmHash(id + vec2(vmF.y * 3.17, vmF.y * 1.71 + floor(dot(tg, vec2(7.0, 13.0)))));
              float lit = win * step(hh, uEnc);
              float aa = clamp(max(fw.x, fw.y) * 1.6 - 0.4, 0.0, 1.0);
              float media = est < 0.5 ? 0.36 : est < 1.5 ? 0.85 : est < 2.5 ? 0.5 : est < 3.5 ? 0.3 : 0.25;
              win = mix(win, media, aa); lit = mix(lit, media * uEnc, aa);
              vec3 vid = est > 0.5 && est < 1.5 ? mix(diffuseColor.rgb, uCielo, 0.25 + 0.2 * fract(vmPos.y / 97.0 + vmF.y * 0.13)) : uVidrio;
              diffuseColor.rgb = mix(diffuseColor.rgb, vid, win * (est > 0.5 && est < 1.5 ? 0.9 : 0.78));
              vmVid = win;
              vec3 cw = mix(uCalido, uFrio, step(0.86, fract(hh * 7.31)));
              vmEmis = cw * lit * uLuz * (0.55 + 0.45 * fract(hh * 13.7));
            } else if (abs(n.y) >= 0.5) { diffuseColor.rgb *= 0.74; }
          }`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.14, vmVid * 0.85);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += vmEmis;");
    };
    return m;
  }
  // cajas instanciadas
  const im = new THREE.InstancedMesh(caja1.clone(), matFachada(false), Math.max(1, insts.length));
  const aF = new Float32Array(Math.max(1, insts.length) * 3);
  insts.forEach((q, i) => {
    _o.position.set(q[0], q[4], q[1]); _o.rotation.set(0, q[8], 0); _o.scale.set(q[2], q[5], q[3]); _o.updateMatrix();
    im.setMatrixAt(i, _o.matrix); im.setColorAt(i, referencia && !referencia.torre && referencia.inst === i ? K.color("acento") : q[6]);
    aF[i * 3] = q[7]; aF[i * 3 + 1] = i % 997; aF[i * 3 + 2] = q[7] === 9 ? 1 : 0;
  });
  im.geometry.setAttribute("aFach", new THREE.InstancedBufferAttribute(aF, 3));
  im.count = insts.length; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); partes.edificios = im;
  // rascacielos fusionados
  if (TP.length) {
    if (referencia && referencia.torre && referencia.torre.v1) { const a = K.color("acento"); for (let v = referencia.torre.v0; v < referencia.torre.v1; v++) { TC[v * 3] = a.r; TC[v * 3 + 1] = a.g; TC[v * 3 + 2] = a.b; } }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(TP, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(TN, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(TC, 3)); geo.setAttribute("aFach", new THREE.Float32BufferAttribute(TF, 3));
    const tm = new THREE.Mesh(geo, matFachada(true)); tm.castShadow = true; tm.receiveShadow = true; g.add(tm); partes.torres = tm;
  }
  // techos a dos aguas (prisma triangular) y silos
  if (techos.length) {
    const s = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
    const it = new THREE.InstancedMesh(geo, K.mat("mate", "#ffffff", { flatShading: true }), techos.length);
    techos.forEach((q, i) => { _o.position.set(q[0], q[4], q[1]); _o.rotation.set(0, q[7], 0); _o.scale.set(q[2], q[5], q[3]); _o.updateMatrix(); it.setMatrixAt(i, _o.matrix); it.setColorAt(i, q[6]); });
    it.instanceMatrix.needsUpdate = true; it.instanceColor.needsUpdate = true; it.castShadow = true; it.receiveShadow = true; it.computeBoundingSphere(); g.add(it); partes.techos = it;
  }
  if (silos.length) {
    const geo = K.fusionar([new THREE.CylinderGeometry(1, 1, 1, K.segmentos(14)).translate(0, 0.5, 0), new THREE.SphereGeometry(1, K.segmentos(14), 6, 0, PI * 2, 0, PI / 2).scale(1, 0.5, 1).translate(0, 1, 0)]);
    const is = new THREE.InstancedMesh(geo, K.mat("metal", mezcla("metal", "claro", 0.3), { roughness: 0.5 }), silos.length);
    silos.forEach((q, i) => { _o.position.set(q[0], q[3], q[1]); _o.rotation.set(0, 0, 0); _o.scale.set(q[2], q[4], q[2]); _o.updateMatrix(); is.setMatrixAt(i, _o.matrix); });
    is.instanceMatrix.needsUpdate = true; is.castShadow = true; is.computeBoundingSphere(); g.add(is); partes.silos = is;
  }
  // árboles baratos instanciados (copa + tronco), apoyados en el suelo de su punto
  if (arbOk.length) {
    const copa = new THREE.IcosahedronGeometry(1, 1).translate(0, 1, 0), tronco = new THREE.CylinderGeometry(0.12, 0.16, 1, 6).translate(0, 0.5, 0);
    const fol = (T.paleta.follaje && T.paleta.follaje.verano) || ["#4f7a3a", "#5d8a45", "#3f6b33"];
    const tonos = fol.map((c) => K.color(c).lerp(cPasto, 0.3).lerp(K.color("oscuro"), 0.2));
    const ic = new THREE.InstancedMesh(copa, K.mat("mate", "#ffffff"), arbOk.length), itr = new THREE.InstancedMesh(tronco, K.mat("mate", mezcla("secundario", "oscuro", 0.55)), arbOk.length);
    arbOk.forEach((a, i) => {
      const y = (a[4] ? Y(a[0], a[1]) + BASE : Y(a[0], a[1])) - 0.2, r = a[2] * 0.5;
      _o.position.set(a[0], y + a[2] * 0.42, a[1]); _o.rotation.set(0, 0, 0); _o.scale.set(r, r * 1.15, r); _o.updateMatrix(); ic.setMatrixAt(i, _o.matrix);
      ic.setColorAt(i, tonos[Math.floor(a[3] * tonos.length) % tonos.length]);
      _o.position.set(a[0], y, a[1]); _o.scale.set(a[2] * 0.25, a[2] * 0.6, a[2] * 0.25); _o.updateMatrix(); itr.setMatrixAt(i, _o.matrix);
    });
    for (const x of [ic, itr]) { x.instanceMatrix.needsUpdate = true; x.castShadow = true; x.receiveShadow = true; x.computeBoundingSphere(); g.add(x); }
    ic.instanceColor.needsUpdate = true;
    partes.arboles = ic;
  }

  // ---------------------------------------------------------------- luces de calle (puntos)
  let mPuntos = null;
  if (op.puntosLuz !== false) {
    const p = [];
    for (const L of lineas) {
      let acum = 0;
      for (let k = 0; k < L.pts.length - 1; k++) {
        const a = L.pts[k];
        if (!(a.w > 3) || a.agua) continue;
        acum += 18; if (acum < 38) continue; acum = 0;
        const q = L.P(a.t), y = Y(q[0], q[1]) + 9, o = a.w / 2 + 1.5;
        if (L.eje === "x") p.push(q[0] - o, y, q[1], q[0] + o, y, q[1]); else p.push(q[0], y, q[1] - o, q[0], y, q[1] + o);
      }
    }
    const tx = T.__cache.get("farola:charco") || T.__cache.set("farola:charco", V.textura(256, 256, (c, w, hh) => {
      const gr = c.createRadialGradient(w / 2, hh / 2, 0, w / 2, hh / 2, w / 2);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.55)"); gr.addColorStop(0.7, "rgba(255,255,255,0.15)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = gr; c.fillRect(0, 0, w, hh);
    })).get("farola:charco");
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    mPuntos = new THREE.PointsMaterial({ map: tx, size: 9, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: K.color("faro") });
    const pt = new THREE.Points(geo, mPuntos); pt.frustumCulled = false; g.add(pt); partes.luces = pt;
  }

  // ---------------------------------------------------------------- ayudas de escala
  const mAc = K.mat("plastico", "acento", { roughness: 0.5 }), mCl = K.mat("plastico", "claro", { roughness: 0.5 });
  let regla = null, objEsc = null;
  if (op.regla) {
    const o = Object.assign({ paso: 50 }, op.regla === true ? {} : op.regla);
    const alto = o.alto || Math.max(100, Math.ceil(hMax / 100) * 100), pos = o.pos || [-R - 40, R + 40], a = Math.max(3, alto / 35);
    const rg = new THREE.Group(); rg.position.set(pos[0], Y(pos[0], pos[1]), pos[1]); g.add(rg);
    for (let y = 0, k = 0; y < alto - 1e-6; y += o.paso, k++) {
      const s = K.malla(new THREE.BoxGeometry(a, Math.min(o.paso, alto - y), a), k % 2 ? mCl : mAc); s.position.y = y + Math.min(o.paso, alto - y) / 2; rg.add(s);
      if (y > 0 && Math.round(y) % 100 === 0) { const t = K.malla(new THREE.BoxGeometry(a * 3, a * 0.35, a * 0.6), mCl); t.position.set(a * 1.3, y, 0); rg.add(t); }
    }
    const t = K.malla(new THREE.BoxGeometry(a * 4, a * 0.5, a * 0.8), mAc); t.position.set(a * 1.6, alto, 0); rg.add(t);
    regla = { pos: pos.slice(), alto, paso: o.paso, grupo: rg }; partes.regla = rg;
  }
  if (op.objetoEscala) {
    const o = Object.assign({ forma: "esfera", tamano: 1000, pos: [R + 700, 0], flotando: false }, op.objetoEscala);
    const geo = o.forma === "caja" ? new THREE.BoxGeometry(o.tamano, o.tamano, o.tamano) : new THREE.SphereGeometry(o.tamano / 2, K.segmentos(64), K.segmentos(40));
    const m = K.mat("plastico", o.color || "secundario", { roughness: 0.55 });
    const x = K.malla(geo, m); x.position.set(o.pos[0], Y(o.pos[0], o.pos[1]) + o.tamano / 2 + (o.flotando ? o.tamano * 0.25 : 0), o.pos[1]); g.add(x);
    objEsc = { pos: [o.pos[0], x.position.y, o.pos[1]], tamano: o.tamano, malla: x }; partes.objetoEscala = x;
  }
  if (op.rotulos && V.rotulo) {
    const anc = (p) => { const a = new THREE.Object3D(); a.position.set(...p); g.add(a); return a; };
    if (referencia) V.rotulo({ texto: `${Math.round(referencia.altura)} m`, ancla: anc([referencia.x, referencia.y0 + referencia.altura, referencia.z]), desplazamiento: [140, -110] });
    if (regla) V.rotulo({ texto: `${regla.alto} m`, ancla: anc([regla.pos[0], regla.alto, regla.pos[1]]), desplazamiento: [-140, -90] });
    if (objEsc) V.rotulo({ texto: objEsc.tamano >= 1000 ? `${objEsc.tamano / 1000} km` : `${objEsc.tamano} m`, ancla: objEsc.malla, desplazamientoAncla: [0, objEsc.tamano / 2, 0], desplazamiento: [150, -100] });
  }

  // ---------------------------------------------------------------- api
  let xmin = Infinity, xmax = -Infinity, zmin = Infinity, zmax = -Infinity;
  for (const b of bloques) if (b.clase !== "disperso") { xmin = Math.min(xmin, b.x0 - b.wl); xmax = Math.max(xmax, b.x1 + b.wr); zmin = Math.min(zmin, b.z0 - b.wb); zmax = Math.max(zmax, b.z1 + b.wf); }
  const ancho = xmax - xmin, fondo = zmax - zmin;
  const api = { ventanas: op.ventanas === undefined ? 0.15 : op.ventanas, luz: op.luz === undefined ? 1 : op.luz, farolas: op.farolas || 0 };
  K.alCuadro(() => {
    U.uEnc.value = clamp(api.ventanas, 0, 1); U.uLuz.value = Math.max(0, api.luz) * T.brillo * 0.55;
    if (mPuntos) { mPuntos.color.copy(K.color("faro")).multiplyScalar(clamp(api.farolas, 0, 2) * 0.6); mPuntos.visible = api.farolas > 0.002; }
  });
  const aM = (p) => { g.updateMatrixWorld(true); const v = new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(g.matrixWorld); return [v.x, v.y, v.z]; };
  api.aMundo = aM;
  api.extension = { ancho, fondo, radio: Math.max(ancho, fondo) / 2 };
  api.alturaMax = masAlto ? masAlto.altura : 0;
  api.alturaMedia = nEdif ? sumaH / nEdif : 0;
  api.edificios = nEdif;
  api.rascacielos = lotesTorre.length;
  api.puntoCentro = () => aM([0, yc, 0]);
  api.alturaEn = (x, z) => {
    g.updateMatrixWorld(true);
    const v = new THREE.Vector3(x, 0, z).applyMatrix4(new THREE.Matrix4().copy(g.matrixWorld).invert());
    const l = celdas.get(Math.floor(v.x / CEL) + "," + Math.floor(v.z / CEL)) || [];
    let top = 0;
    for (const q of l) if (Math.abs(v.x - q[0]) <= q[2] / 2 && Math.abs(v.z - q[1]) <= q[3] / 2) top = Math.max(top, q[4]);
    return top;
  };
  const y0De = (r) => (r.y0 !== undefined ? r.y0 : BASE);
  api.masAlto = masAlto ? { pos: aM([masAlto.x, y0De(masAlto) + masAlto.altura, masAlto.z]), altura: masAlto.altura, ancho: masAlto.ancho } : null;
  api.referencia = referencia ? { pos: aM([referencia.x, y0De(referencia) + referencia.altura, referencia.z]), altura: referencia.altura, ancho: referencia.ancho } : null;
  api.emblemas = emblemas.map((e) => ({ pos: aM([e.x, e.y0 + e.altura, e.z]), altura: e.altura, familia: e.familia }));
  api.regla = regla ? { pos: regla.pos, alto: regla.alto, paso: regla.paso } : null;
  api.objetoEscala = objEsc ? { pos: objEsc.pos, tamano: objEsc.tamano } : null;
  Object.defineProperty(api, "salidas", {
    enumerable: true,
    get: () => {
      g.updateMatrixWorld(true);
      const giro = new THREE.Euler().setFromRotationMatrix(g.matrixWorld, "YXZ").y;
      return salidasL.map((s) => { const p = aM([s.pos[0], Y(s.pos[0], s.pos[1]), s.pos[1]]); return { pos: [p[0], p[2]], y: p[1], rumbo: s.rumbo + giro, ancho: s.ancho, carriles: s.carriles, tipo: s.tipo }; });
    },
  });
  api.agua = { rioZ: rio ? rioZ : null, costaZ: costaZ !== null ? costa : null };
  api.partes = partes;
  api.grupo = g;
  return api;
});
