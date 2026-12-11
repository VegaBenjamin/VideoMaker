/* BIBLIOTECA · ciudad — ciudad entera a escala real y bajo detalle, para COMPARAR TAMAÑOS (un asteroide, una nave,
 * una ola o una criatura junto a una ciudad): de un barrio de 500 m a una metrópolis de 10 km de lado. Centro de
 * rascacielos con retranqueos, anillos de altura decreciente, trama de calles con avenidas, parques con árboles,
 * río y costa opcionales, luces de calle como puntos. Determinista por semilla.
 * Origen en el centro de la ciudad, a nivel de calle (y = 0); norte = -z; izquierda = +x. Solo usa V (vm-3d.js).
 * Barato: TODOS los edificios son una sola InstancedMesh (cajas); las ventanas son una rejilla procedural en el
 *   sombreador (pisos de 3,5 m, vanos de 3 m), con encendido animable sin texturas. Para vistas lejanas crea V con
 *   `cerca` de 2–10 m (la precisión de profundidad depende de él) y niebla a la escala (V.niebla(color, E*.4, E*2)).
 *   Para un plano a pie de calle usa `manzana` (piezas con detalle).
 *
 * const c = VMBiblioteca.crear("ciudad", {en: V, extension: 3000, alturaMax: 300, rio: true}).api;
 * Parámetros: extension (m de lado, 500…10000) · manzana (m de lado de la manzana, 90) · calle (m, 16) · avenida
 *   (m, 34) · avenidaCada (cada cuántas calles hay una avenida, 5) · alturaMax (m del más alto, 260) · alturaMedia
 *   (m en el anillo medio, 40) · alturaMin (m en las afueras, 7) · radioCentro (fracción del radio con
 *   rascacielos, 0,2) · densidad (0…1, lotes con edificio) · parques (0…1 de manzanas que son parque) · rio (false
 *   | true | {ancho = 140, z = 0, ondas = 1}) · costa (false | true | z de la orilla) · ventanas (0…1 encendidas) ·
 *   luz (intensidad de ventanas) · farolas (0…1, puntos de luz de calle) · puntosLuz (crea esos puntos) · regla
 *   (false | true | {pos: [x,z], alto, paso = 50}: regla vertical de alturas) · referencia (null | "max" | m:
 *   edificio resaltado en color acento; con un número, se levanta uno de esa altura cerca del centro) ·
 *   objetoEscala (null | {forma: "esfera"|"caja", tamano = 1000 (m), pos: [x,z], flotando = false}) · rotulos
 *   (false; true pone rótulos DOM con la altura de la referencia y de la regla) · terreno (true: disco de terreno
 *   de 6·extension de radio que se pierde en la niebla; false si la montas sobre la pieza `entorno`) · hueco
 *   ([ancho, fondo] en m: deja vacío el centro, p. ej. para rodear una `manzana` detallada) · huecoRecortar (false;
 *   true: las manzanas que invaden el hueco se recortan a su parte exterior y llegan hasta su borde, sin franja de suelo desnudo) ·
 *   colorSuelo (null | color del suelo del lugar: asfalto, losas y terreno lo toman, p. ej. el de un bioma de arena) · elevacion (null =
 *   auto 1 cm + 1,2 cm/km: m que sube la calzada sobre el suelo; las losas, a 20 cm) · horizonte (false | true | color: iguala
 *   fondo y niebla a ese color —por defecto el horizonte del tema— para que en tomas aéreas altas no se vea la línea del horizonte;
 *   niebla:false deja la niebla como esté) · semilla.
 * Sin bordes: el contorno es irregular (densidad y altura decaen en suburbios dispersos) y la calzada solo existe
 *   alrededor de las manzanas; pon niebla del color del horizonte para que el terreno se funda con el cielo.
 * api: ANIMABLES ventanas, luz, farolas (VM.tl.to(c, {ventanas: .8, duration: 3}, t))
 *   extension {ancho, fondo} · alturaMax · alturaMedia · edificios (cuántos) · puntoCentro() → [x,y,z] del mundo
 *   (centro a nivel de calle) · alturaEn(x, z) → m de altura del techo en ese punto del mundo (0 si es calle) ·
 *   masAlto {pos: [x,y,z] (punta, mundo), altura, ancho} · referencia {pos, altura, ancho} · regla {pos, alto,
 *   paso} · objetoEscala {pos, tamano} · aMundo([x,y,z]) · partes {edificios, manzanas, suelo, agua, arboles,
 *   luces, regla, objetoEscala}.
 */
VMBiblioteca.definir("ciudad", /*META*/{
  "id": "ciudad",
  "nombre": "Ciudad (gran escala)",
  "categoria": "ciudad",
  "etiquetas": ["ciudad", "metropoli", "skyline", "rascacielos", "barrio", "urbano", "escala", "comparar tamano", "vista aerea", "mapa", "rio", "costa", "parque", "noche", "luces"],
  "descripcion": "Ciudad entera a escala real (0,5–10 km) con rascacielos en el centro, anillos de altura, calles, avenidas, parques, río o costa y ventanas que se encienden; miles de edificios en una sola malla instanciada, con regla de alturas y objeto de escala opcionales.",
  "dimensiones": {"ancho": 3000, "fondo": 3000, "alto": 260, "nota": "por defecto: 3 km de lado, edificio más alto 260 m, manzanas de 90 m, calles de 16 m, avenidas de 34 m, pisos de 3,5 m"},
  "apoyo": "centro de la ciudad a nivel de calle (y = 0); las manzanas suben 0,2 m",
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
    "ventanas": {"defecto": 0.15, "tipo": "numero 0-1"},
    "luz": {"defecto": 1, "tipo": "numero"},
    "farolas": {"defecto": 0, "tipo": "numero 0-1"},
    "puntosLuz": {"defecto": true, "tipo": "booleano"},
    "regla": {"defecto": false, "tipo": "booleano|objeto"},
    "referencia": {"defecto": null, "tipo": "null|max|numero"},
    "objetoEscala": {"defecto": null, "tipo": "null|objeto"},
    "rotulos": {"defecto": false, "tipo": "booleano"},
    "terreno": {"defecto": true, "tipo": "booleano"},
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
    {"titulo": "esfera de 1 km", "opciones": {"objetoEscala": {"forma": "esfera", "tamano": 1000, "pos": [900, -300]}, "regla": true}, "vista": {"az": 35, "el": 16, "dist": 5200}},
    {"titulo": "metropoli · rio", "opciones": {"preset": "metropoli"}, "vista": {"az": 25, "el": 40, "dist": 8500}},
    {"titulo": "costera · noche", "opciones": {"costa": true, "ventanas": 0.6, "farolas": 1}, "vista": {"az": 200, "el": 22, "dist": 4000}},
    {"titulo": "barrio 600 m", "opciones": {"preset": "barrio", "semilla": 4}, "vista": {"az": 40, "el": 30, "dist": 950}},
    {"titulo": "cenital", "opciones": {"extension": 2000, "rio": {"ancho": 110, "z": 250}}, "vista": {"az": 0, "el": 85, "dist": 3800}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const sem = op.semilla | 0, h = (n, s) => K.hash(n, sem * 1009 + (s || 0));
  const E = clamp(op.extension || 3000, 200, 20000), B = op.manzana || 90, wC = op.calle || 16, wA = op.avenida || 34;
  const hMax = op.alturaMax || 260, hMed = op.alturaMedia || 40, hMin = op.alturaMin || 7, rC = op.radioCentro || 0.2;
  const R = E / 2;
  // Calzada y losas suben sobre el suelo del lugar lo bastante para no parpadear a distancia (la precisión de profundidad
  // cae con la lejanía): calzada = 1 cm + 1,2 cm por km de extensión (≈ 5 cm a 3 km, 13 cm a 10 km); losas a 20 cm (o 15 cm sobre la calzada).
  const yCalle = op.elevacion === undefined || op.elevacion === null ? 0.01 + E * 1.2e-5 : op.elevacion, BASE = Math.max(0.2, yCalle + 0.15);
  const cSuelo = op.colorSuelo ? K.color(op.colorSuelo) : null;      // color del suelo del lugar (bioma): asfalto, losas y terreno lo toman
  if (op.horizonte) {          // fondo liso y niebla del mismo color: el terreno se funde con el cielo sin línea de horizonte
    const hz = op.horizonte === true ? K.tema.escenario.fondo.centro : op.horizonte;
    if (V.fondo) V.fondo({ centro: hz, borde: hz });
    if (V.niebla && op.niebla !== false) V.niebla(hz, E * 0.9, E * 4.5);
  }
  const mezcla = (a, b, u) => K.color(a).lerp(K.color(b), u);
  const g = new THREE.Group(); g.name = "ciudad";
  const partes = {};
  const _o = new THREE.Object3D();
  const caja1 = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);           // base en y = 0

  // ---------------------------------------------------------------- agua: río y costa
  const rio = op.rio ? Object.assign({ ancho: 140, z: 0, ondas: 1 }, op.rio === true ? {} : op.rio) : null;
  const costaZ = op.costa === true ? R * 0.42 : typeof op.costa === "number" ? op.costa : null;
  const rioZ = (x) => rio.z + Math.sin(x / E * Math.PI * 2 * rio.ondas + h(1, 7) * 6) * E * 0.06;
  const costa = (x) => costaZ + Math.sin(x / E * Math.PI * 3 + h(2, 7) * 6) * E * 0.04;
  const enAgua = (x, z, m) => (rio && Math.abs(z - rioZ(x)) < rio.ancho / 2 + (m || 0)) || (costaZ !== null && z > costa(x) - (m || 0));

  // ---------------------------------------------------------------- trama: líneas de calle (x y z) con anchos
  function trama() {
    const lin = []; let x = -R, k = 0;
    while (x < R) {
      const w = k % (op.avenidaCada || 5) === 0 ? wA : wC;
      lin.push({ c: x + w / 2, w }); x += w + B; k++;
    }
    const fin = lin[lin.length - 1], sobra = R - (fin.c + fin.w / 2);
    for (const l of lin) l.c += sobra / 2;                                 // centra la trama
    return lin;
  }
  const LX = trama(), LZ = trama();
  // contorno irregular: radio que varía con el ángulo; más allá del 75 % los bloques se dispersan (suburbios)
  const arm = [1, 2, 3, 5].map((k) => [k, h(40 + k, 1) * 6.283, (0.5 + h(50 + k, 1)) / k]);
  const contorno = (x, z) => { const a = Math.atan2(z, x); return R * (0.86 + 0.12 * arm.reduce((s2, q) => s2 + Math.sin(q[0] * a + q[1]) * q[2], 0) / 1.6); };
  const bloques = [];
  for (let i = 0; i < LX.length - 1; i++) for (let j = 0; j < LZ.length - 1; j++) {
    const x0 = LX[i].c + LX[i].w / 2, x1 = LX[i + 1].c - LX[i + 1].w / 2, z0 = LZ[j].c + LZ[j].w / 2, z1 = LZ[j + 1].c - LZ[j + 1].w / 2;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (enAgua(cx, cz, B * 0.55) || enAgua(x0, z0, 8) || enAgua(x1, z1, 8) || enAgua(x0, z1, 8) || enAgua(x1, z0, 8)) continue;
    const rc = contorno(cx, cz), d = Math.hypot(cx, cz);
    let bx0 = x0, bx1 = x1, bz0 = z0, bz1 = z1, wl = LX[i].w / 2, wr = LX[i + 1].w / 2, wb = LZ[j].w / 2, wf = LZ[j + 1].w / 2;
    if (op.hueco && x1 > -op.hueco[0] / 2 && x0 < op.hueco[0] / 2 && z1 > -op.hueco[1] / 2 && z0 < op.hueco[1] / 2) {
      if (!op.huecoRecortar) continue;
      // recorte: la manzana que invade el hueco se queda con su mayor parte exterior (el borde pegado al hueco no lleva calle)
      const hx = op.hueco[0] / 2, hz = op.hueco[1] / 2;
      const cand = [[x0, Math.min(x1, -hx), z0, z1, "l"], [Math.max(x0, hx), x1, z0, z1, "r"], [x0, x1, z0, Math.min(z1, -hz), "b"], [x0, x1, Math.max(z0, hz), z1, "f"]]
        .filter((q) => q[1] - q[0] > 12 && q[3] - q[2] > 12).sort((a, b) => (b[1] - b[0]) * (b[3] - b[2]) - (a[1] - a[0]) * (a[3] - a[2]));
      if (!cand.length) continue;
      [bx0, bx1, bz0, bz1] = cand[0];
      if (cand[0][4] === "l") wr = 0; else if (cand[0][4] === "r") wl = 0; else if (cand[0][4] === "b") wf = 0; else wb = 0;
    }
    if (d > rc || h(i * 1013 + j, 2) > clamp((rc - d) / (0.28 * rc), 0, 1) * 1.6) continue;
    bloques.push({ i, j, x0: bx0, x1: bx1, z0: bz0, z1: bz1, cx: (bx0 + bx1) / 2, cz: (bz0 + bz1) / 2, r: d / R, borde: clamp(1 - (rc - d) / (0.3 * rc), 0, 1), wl, wr, wb, wf });
  }

  // ---------------------------------------------------------------- edificios (lotes por manzana según el anillo)
  const FACH = [mezcla("claro", "neutro", 0.15), mezcla("claro", "secundario", 0.3), mezcla("claro", "acento", 0.28), mezcla("neutro", "primario", 0.2),
    mezcla("claro", "oscuro", 0.4), mezcla("claro", "primario", 0.25), mezcla("secundario", "oscuro", 0.3), mezcla("claro", "neutro", 0.5)];
  const VIDRIO = [mezcla("vidrio", "primario", 0.35).lerp(K.color("claro"), 0.18), mezcla("vidrio", "neutro", 0.45), mezcla("vidrio", "primario", 0.2).lerp(K.color("claro"), 0.32)];
  const insts = [], torres = [], parquesL = [];      // insts: [x, z, w, d, y0, alto, color]
  const celdas = new Map(), CEL = 60;                 // índice espacial para alturaEn
  const registrar = (x, z, w, d, top) => {
    for (let a = Math.floor((x - w / 2) / CEL); a <= Math.floor((x + w / 2) / CEL); a++)
      for (let b = Math.floor((z - d / 2) / CEL); b <= Math.floor((z + d / 2) / CEL); b++) {
        const k = a + "," + b; (celdas.get(k) || celdas.set(k, []).get(k)).push([x, z, w, d, top]);
      }
  };
  let nEdif = 0, masAlto = null, sumaH = 0;
  function edificio(x, z, w, d, alto, color, idx) {
    // retranqueos: los altos se escalonan en 2–3 cuerpos; el más alto lleva aguja
    const tiers = alto > 150 ? [[0.5, 1], [0.8, 0.78], [1, 0.56]] : alto > 70 ? [[0.62, 1], [1, 0.74]] : [[1, 1]];
    let y = BASE;
    for (const [hasta, esc] of tiers) {
      const top = BASE + alto * hasta;
      insts.push([x, z, w * esc, d * esc, y, top - y, color]);
      y = top;
    }
    if (alto > 180 && h(idx, 33) < 0.6) insts.push([x, z, Math.max(1.2, w * 0.05), Math.max(1.2, w * 0.05), y, alto * 0.12, color]);
    registrar(x, z, w, d, BASE + alto);
    nEdif++; sumaH += alto;
    if (!masAlto || alto > masAlto.altura) masAlto = { x, z, altura: alto, ancho: Math.max(w, d), color, ini: insts.length - tiers.length };
  }
  bloques.forEach((b, bi) => {
    if (h(bi, 3) < (op.parques === undefined ? 0.05 : op.parques) && b.r > 0.12) { parquesL.push(b); return; }
    const anillo = b.r < rC ? 0 : b.r < 0.55 ? 1 : 2;
    const n = anillo === 0 ? 2 : anillo === 1 ? 3 : 4;
    const lw = (b.x1 - b.x0) / n, ld = (b.z1 - b.z0) / n;
    for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) {
      const id = bi * 37 + a * 7 + c;
      if (h(id, 5) > (op.densidad === undefined ? 0.9 : op.densidad) * (1 - 0.6 * b.borde)) continue;
      if (n > 2 && a > 0 && a < n - 1 && c > 0 && c < n - 1 && h(id, 6) < 0.7) continue;      // patio interior
      const lx = b.x0 + lw * (a + 0.5), lz = b.z0 + ld * (c + 0.5);
      // altura: base por anillo + rascacielos en el centro (gaussiana)
      const r = Math.hypot(lx, lz) / R;
      const base = hMin + (hMed - hMin) * Math.pow(clamp(1 - r / 0.9, 0, 1), 1.4);
      const cielo = (hMax - hMed) * Math.exp(-Math.pow(r / rC, 2) * 1.6);
      let alto = base * (0.55 + 0.9 * h(id, 8)) + cielo * Math.pow(h(id, 9), 2.2);
      alto = clamp(Math.round(alto / 3.5) * 3.5, 3.5, hMax);
      const llenar = anillo === 2 ? 0.5 + 0.25 * h(id, 10) : 0.68 + 0.22 * h(id, 10);
      const w = lw * llenar, d = ld * (anillo === 2 ? 0.5 + 0.25 * h(id, 11) : 0.68 + 0.22 * h(id, 11));
      const torre = alto > 70;
      const color = torre && h(id, 12) < 0.7 ? VIDRIO[Math.floor(h(id, 13) * VIDRIO.length)] : FACH[Math.floor(h(id, 14) * FACH.length)];
      const ox = (h(id, 15) - 0.5) * (lw - w) * 0.6, oz = (h(id, 16) - 0.5) * (ld - d) * 0.6;
      edificio(lx + ox, lz + oz, w, d, alto, color, id);
      if (torre) torres.push(insts.length - 1);
    }
  });
  // el más alto mide exactamente alturaMax: el lote más céntrico se sube
  if (masAlto && masAlto.altura < hMax && insts.length) {
    let mejor = -1, dm = Infinity;
    insts.forEach((q, i) => { const dd = Math.hypot(q[0], q[1]); if (q[4] === BASE && dd < dm) { dm = dd; mejor = i; } });
    if (mejor >= 0) {
      const q = insts[mejor]; insts.splice(mejor, 1);
      edificio(q[0], q[1], Math.max(q[2], 34), Math.max(q[3], 34), hMax, VIDRIO[0], 999);
    }
  }
  let referencia = null;
  if (op.referencia === "max" || op.referencia === true) referencia = masAlto;
  else if (typeof op.referencia === "number") {
    const pos = op.referenciaPos || [R * 0.3, R * 0.05];
    edificio(pos[0], pos[1], 32, 32, op.referencia, K.color("acento"), 777);
    referencia = { x: pos[0], z: pos[1], altura: op.referencia, ancho: 32, ini: insts.length - (op.referencia > 150 ? 3 : op.referencia > 70 ? 2 : 1) };
  }
  if (referencia) for (let i = referencia.ini; i < insts.length && insts[i][0] === referencia.x && insts[i][1] === referencia.z; i++) insts[i][6] = K.color("acento");

  // ---------------------------------------------------------------- malla instanciada con ventanas en el sombreador
  const U = {
    uEnc: { value: 0 }, uLuz: { value: 1 }, uPiso: { value: 3.5 }, uCol: { value: 3 }, uBase: { value: BASE },
    uCalido: { value: K.color("faro").lerp(K.color("acento"), 0.35) }, uFrio: { value: K.color("claro").lerp(K.color("primario"), 0.35) },
    uVidrio: { value: mezcla("vidrio", "primario", 0.18) },
  };
  const mEdif = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.05, flatShading: false });
  mEdif.envMapIntensity = T.reflejo;
  mEdif.customProgramCacheKey = () => "vm-ciudad-ventanas-1";
  mEdif.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = "varying vec3 vmPos;\nvarying vec3 vmNor;\nvarying float vmSem;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vec4 vmP = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        vmP = instanceMatrix * vmP;
      #endif
      vmPos = vmP.xyz; vmNor = normal; vmSem = float(gl_InstanceID);`);
    s.fragmentShader = `varying vec3 vmPos;\nvarying vec3 vmNor;\nvarying float vmSem;
      uniform float uEnc, uLuz, uPiso, uCol, uBase; uniform vec3 uCalido, uFrio, uVidrio;
      float vmHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      ` + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec3 vmEmis = vec3(0.0); float vmVid = 0.0;
        {
          vec3 an = abs(vmNor);
          if (an.y < 0.5) {
            float u = an.x > 0.5 ? vmPos.z : vmPos.x;
            vec2 cel = vec2(u / uCol, (vmPos.y - uBase) / uPiso);
            vec2 fw = fwidth(cel), f = fract(cel), id = floor(cel);
            float win = step(0.18, f.x) * step(f.x, 0.82) * step(0.26, f.y) * step(f.y, 0.86);
            float hh = vmHash(id + vec2(vmSem * 3.17, vmSem * 1.71 + (an.x > 0.5 ? 57.0 : 0.0)));
            float lit = win * step(hh, uEnc);
            float aa = clamp(max(fw.x, fw.y) * 1.6 - 0.4, 0.0, 1.0);
            win = mix(win, 0.36, aa); lit = mix(lit, 0.36 * uEnc, aa);
            diffuseColor.rgb = mix(diffuseColor.rgb, uVidrio, win * 0.78);
            vmVid = win;
            vec3 cw = mix(uCalido, uFrio, step(0.86, fract(hh * 7.31)));
            vmEmis = cw * lit * uLuz * (0.55 + 0.45 * fract(hh * 13.7));
          } else { diffuseColor.rgb *= 0.74; }
        }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.18, vmVid * 0.85);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += vmEmis;");
  };
  const im = new THREE.InstancedMesh(caja1, mEdif, Math.max(1, insts.length));
  insts.forEach((q, i) => {
    _o.position.set(q[0], q[4], q[1]); _o.rotation.set(0, 0, 0); _o.scale.set(q[2], q[5], q[3]); _o.updateMatrix();
    im.setMatrixAt(i, _o.matrix); im.setColorAt(i, q[6]);
  });
  im.count = insts.length; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); partes.edificios = im;

  // ---------------------------------------------------------------- suelo, manzanas, parques y árboles
  const po = (f) => ({ polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f });
  let xmin = Infinity, xmax = -Infinity, zmin = Infinity, zmax = -Infinity;
  for (const b of bloques) { xmin = Math.min(xmin, b.x0 - b.wl); xmax = Math.max(xmax, b.x1 + b.wr); zmin = Math.min(zmin, b.z0 - b.wb); zmax = Math.max(zmax, b.z1 + b.wf); }
  const ancho = xmax - xmin, fondo = zmax - zmin;
  // calzada: una celda por manzana (la manzana más media calle alrededor): la trama termina donde termina la ciudad
  const mAsf = K.mat("mate", cSuelo ? cSuelo.clone().lerp(K.color("oscuro"), 0.62) : mezcla("oscuro", "neutro", 0.24), po(0));
  const suelo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mAsf, Math.max(1, bloques.length));
  bloques.forEach((b, i) => { _o.position.set((b.x0 - b.wl + b.x1 + b.wr) / 2, yCalle, (b.z0 - b.wb + b.z1 + b.wf) / 2); _o.rotation.set(0, 0, 0); _o.scale.set(b.x1 - b.x0 + b.wl + b.wr, 1, b.z1 - b.z0 + b.wb + b.wf); _o.updateMatrix(); suelo.setMatrixAt(i, _o.matrix); });
  suelo.instanceMatrix.needsUpdate = true; suelo.receiveShadow = true; suelo.computeBoundingSphere(); g.add(suelo); partes.suelo = suelo;
  if (op.terreno !== false) {           // disco de terreno muy amplio: su borde queda en la niebla de distancia
    const t = K.malla(new THREE.CircleGeometry(E * 6, 96).rotateX(-Math.PI / 2), K.mat("mate", cSuelo ? cSuelo.clone() : mezcla("neutro", "oscuro", 0.5), po(4)), false);
    t.position.y = -0.02; g.add(t); partes.terreno = t;
  }
  const mMz = K.mat("mate", cSuelo ? cSuelo.clone().lerp(K.color("claro"), 0.38) : mezcla("neutro", "claro", 0.22), po(-2));
  const mPq = K.mat("mate", K.color(op.colorParque || "#6d9158"), po(-2));
  const losas = (lista, m) => {
    if (!lista.length) return null;
    const x = new THREE.InstancedMesh(caja1, m, lista.length);
    lista.forEach((b, i) => { _o.position.set(b.cx, 0, b.cz); _o.rotation.set(0, 0, 0); _o.scale.set(b.x1 - b.x0, BASE, b.z1 - b.z0); _o.updateMatrix(); x.setMatrixAt(i, _o.matrix); });
    x.instanceMatrix.needsUpdate = true; x.receiveShadow = true; x.computeBoundingSphere(); g.add(x); return x;
  };
  partes.manzanas = losas(bloques.filter((b) => !parquesL.includes(b)), mMz);
  partes.parques = losas(parquesL, mPq);
  if (parquesL.length) {
    const arb = [];
    parquesL.forEach((b, pi) => {
      const n = Math.round((b.x1 - b.x0) * (b.z1 - b.z0) / 130);
      for (let k = 0; k < n; k++) {
        const x = b.x0 + 4 + h(pi * 997 + k, 21) * (b.x1 - b.x0 - 8), z = b.z0 + 4 + h(pi * 997 + k, 22) * (b.z1 - b.z0 - 8);
        arb.push([x, z, 3 + 2.5 * h(pi * 997 + k, 23)]);
      }
    });
    const copa = new THREE.IcosahedronGeometry(1, 1).translate(0, 1, 0), tronco = new THREE.CylinderGeometry(0.12, 0.16, 1, 6).translate(0, 0.5, 0);
    const mC = K.mat("mate", K.color(op.colorParque || "#6d9158").lerp(K.color("oscuro"), 0.35)), mT = K.mat("mate", mezcla("secundario", "oscuro", 0.55));
    const ic = new THREE.InstancedMesh(copa, mC, arb.length), it = new THREE.InstancedMesh(tronco, mT, arb.length);
    arb.forEach((a, i) => {
      _o.position.set(a[0], BASE + a[2] * 0.9, a[1]); _o.scale.set(a[2], a[2] * 1.1, a[2]); _o.updateMatrix(); ic.setMatrixAt(i, _o.matrix);
      _o.position.set(a[0], BASE, a[1]); _o.scale.set(a[2] * 1.4, a[2] * 1.2, a[2] * 1.4); _o.updateMatrix(); it.setMatrixAt(i, _o.matrix);
    });
    for (const x of [ic, it]) { x.instanceMatrix.needsUpdate = true; x.castShadow = true; x.receiveShadow = true; x.computeBoundingSphere(); g.add(x); }
    partes.arboles = ic;
  }

  // ---------------------------------------------------------------- agua (cinta del río, mar) y puentes
  const mAgua = K.mat("vidrio", op.colorAgua ? K.color(op.colorAgua) : mezcla("primario", "oscuro", 0.72), Object.assign({ roughness: 0.12, metalness: 0.1 }, po(-3)));
  if (rio) {
    const n = 160, pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const x = -E * 5 + 10 * E * i / n, z = rioZ(x);
      pos.push(x, 0.03, z - rio.ancho / 2, x, 0.03, z + rio.ancho / 2);
      if (i < n) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const agua = K.malla(geo, mAgua, false); g.add(agua); partes.agua = agua;
    const mP = K.mat("plastico", mezcla("claro", "neutro", 0.35), { roughness: 0.6 }), pts = [];
    LX.forEach((l, k) => { if (l.w === wA || k % 3 === 0) pts.push(l); });
    for (const l of pts) {
      const zc = rioZ(l.c), cerca = (z) => bloques.some((q) => Math.abs(q.cx - l.c) < B && Math.abs(q.cz - z) < B * 1.2);
      if (!cerca(zc - rio.ancho / 2 - B / 2) || !cerca(zc + rio.ancho / 2 + B / 2)) continue;
      const b = K.malla(new THREE.BoxGeometry(l.w - 2, 2.2, rio.ancho + 30), mP); b.position.set(l.c, -0.9, zc); g.add(b);
    }
  }
  if (costaZ !== null) {
    const n = 160, pos = [], idx = [];
    for (let i = 0; i <= n; i++) { const x = -E * 6 + 12 * E * i / n; pos.push(x, 0.03, costa(x), x, 0.03, E * 6); if (i < n) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mar = K.malla(geo, mAgua, false); g.add(mar); partes.mar = mar;
  }

  // ---------------------------------------------------------------- luces de calle (puntos)
  let mPuntos = null;
  if (op.puntosLuz !== false) {
    const p = [], paso = 38;
    for (const b of bloques) {                 // a lo largo de los cuatro lados de cada manzana, en la acera
      for (let x = b.x0 + 6; x < b.x1; x += paso) { p.push(x, 9, b.z0 - 1.5, x, 9, b.z1 + 1.5); }
      for (let z = b.z0 + 6; z < b.z1; z += paso) { p.push(b.x0 - 1.5, 9, z, b.x1 + 1.5, 9, z); }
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
    const rg = new THREE.Group(); rg.position.set(pos[0], 0, pos[1]); g.add(rg);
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
    const x = K.malla(geo, m); x.position.set(o.pos[0], o.tamano / 2 + (o.flotando ? o.tamano * 0.25 : 0), o.pos[1]); g.add(x);
    objEsc = { pos: [o.pos[0], x.position.y, o.pos[1]], tamano: o.tamano, malla: x }; partes.objetoEscala = x;
  }
  if (op.rotulos && V.rotulo) {
    const anc = (p) => { const a = new THREE.Object3D(); a.position.set(...p); g.add(a); return a; };
    if (referencia) V.rotulo({ texto: `${Math.round(referencia.altura)} m`, ancla: anc([referencia.x, BASE + referencia.altura, referencia.z]), desplazamiento: [140, -110] });
    if (regla) V.rotulo({ texto: `${regla.alto} m`, ancla: anc([regla.pos[0], regla.alto, regla.pos[1]]), desplazamiento: [-140, -90] });
    if (objEsc) V.rotulo({ texto: objEsc.tamano >= 1000 ? `${objEsc.tamano / 1000} km` : `${objEsc.tamano} m`, ancla: objEsc.malla, desplazamientoAncla: [0, objEsc.tamano / 2, 0], desplazamiento: [150, -100] });
  }

  // ---------------------------------------------------------------- api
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
  api.puntoCentro = () => aM([0, 0, 0]);
  api.alturaEn = (x, z) => {
    g.updateMatrixWorld(true);
    const v = new THREE.Vector3(x, 0, z).applyMatrix4(new THREE.Matrix4().copy(g.matrixWorld).invert());
    const l = celdas.get(Math.floor(v.x / CEL) + "," + Math.floor(v.z / CEL)) || [];
    let top = 0;
    for (const q of l) if (Math.abs(v.x - q[0]) <= q[2] / 2 && Math.abs(v.z - q[1]) <= q[3] / 2) top = Math.max(top, q[4]);
    return top;
  };
  api.masAlto = masAlto ? { pos: aM([masAlto.x, BASE + masAlto.altura, masAlto.z]), altura: masAlto.altura, ancho: masAlto.ancho } : null;
  api.referencia = referencia ? { pos: aM([referencia.x, BASE + referencia.altura, referencia.z]), altura: referencia.altura, ancho: referencia.ancho } : null;
  api.regla = regla ? { pos: regla.pos, alto: regla.alto, paso: regla.paso } : null;
  api.objetoEscala = objEsc ? { pos: objEsc.pos, tamano: objEsc.tamano } : null;
  api.partes = partes;
  api.grupo = g;
  return api;
});
