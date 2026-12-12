/* BIBLIOTECA · vegetacion — relleno de exteriores: parche de césped, macizo de flores, seto recortado, roca y
 * elementos de plaza: banco y macetero; y la vegetación baja de cualquier paisaje: pasto de 8 tipos, ~40 especies de
 * plantas (variante «planta») y la SIEMBRA instanciada de cualquier mezcla sobre un área o un relieve («campo»).
 * Origen en el suelo, en el centro de la huella; frente +z; el largo va en x (ancho), la profundidad en z (fondo).
 * Solo usa V (vm-3d.js). Pasto, hojas y flores son InstancedMesh: cientos de matas cuestan 2–4 llamadas de dibujo.
 *
 * const v = VMBiblioteca.crear("vegetacion", {en: V, variante: "flores", ancho: 3, semilla: 2}).api;
 * Parámetros: variante (cesped|flores|seto|roca|banco|macetero; banco 1,8 × 0,65 × 0,85 con asiento a 0,45 m
 *   mirando a +z; macetero 0,8 de diámetro, maceta 0,55 m) · forma (macetero: redondo|cuadrado) · maceta (color) · ancho, fondo, alto (m; null = típicos: césped 4 × 3 con
 *   pasto de 0,1; macizo 2,4 × 0,9 con flores a 0,4; seto 3 × 0,7 × 1,1; roca 0,9 × 0,7 × 0,55) · densidad
 *   (0…1) · estacion (primavera|verano|otono|invierno: tono del verde; en invierno el macizo queda sin flores) ·
 *   color (verde: índice de la lista follaje de la estación, nombre de paleta o "#hex"; en la roca, su color) ·
 *   flores (lista de colores de las flores; null = secundario, acento, claro y primario del tema) · borde
 *   (macizo: bordillo; true) · musgo (roca: verde encima; false) · piedras (roca: cuántas, 1…5) · semilla ·
 *   detalle ("alto"|"bajo": sin briznas ni flores sueltas, para fondos) · viento (0…1; 0,3) · direccionViento (°)
 *   · sombra (0.3).
 * api: viento, direccionViento (ANIMABLES: el pasto y las flores se mecen, función de t) · crecer (0…1,
 *   ANIMABLE: altura del pasto, de las plantas y del seto; 0 = recién cortado/plantado) · medidas {ancho,
 *   fondo, alto, asiento: [x,y,z] (banco, en coordenadas de la pieza)} · asiento (banco: Object3D en el centro
 *   del asiento, para VMAcciones.sentarse(f, {asiento: v.asiento}); la figura de espaldas al banco, frente +z) ·
 *   partes {base, pasto, hojas, tallos, flores}.
 *
 * PASTO, PLANTA Y CAMPO (variantes nuevas; un shader común: viento en ondas que viajan, crecer, pisadas, y
 * desvanecido continuo por distancia hacia el color del suelo, sin línea de corte):
 * VMBiblioteca.crear("vegetacion", {variante: "pasto", tipo: "alto", ancho: 6, fondo: 4, silvestres: 0.3})
 * VMBiblioteca.crear("vegetacion", {variante: "planta", especie: "helecho", semilla: 3})      // un ejemplar
 * VMBiblioteca.crear("vegetacion", {variante: "campo", suelo: terreno, foco: [0, 0], alcance: 110,
 *     especies: ["pasto_alto", {especie: "amapola", densidad: 0.2, parche: [9, 0.5]}], evitar: [{centro: [0, 0], rect: [12, 9]}]})
 * · tipo (pasto): corto (césped de jardín) | medio | alto (pradera, con espigas) | seco (pastizal dorado) | espigas |
 *   matas | duna | tundra · silvestres (0…1: flores silvestres y trébol entre el pasto; null = 0,08 en «alto») ·
 *   base (pasto sin suelo: losa verde bajo el área; true).
 * · especie (planta y capas del campo): pasto_corto, pasto_medio, pasto_alto, pasto_seco, pasto_espigas, pasto_mata,
 *   pasto_duna, pasto_tundra · amapola, margarita, lavanda, diente_leon, trebol · helecho, junco, totora, nenufar
 *   (flota en el agua), musgo, hojarasca, hongo, hiedra (trepa por el plano z = 0 con ancho × alto; la pared va en -z),
 *   bambu, cana · maiz, trigo, girasol, vid (cepa en espaldera a lo largo de x), lechuga · arbusto, arbusto_seco,
 *   brezo, cactus_columnar, cactus_paletas, cactus_barril, agave, suculenta, yuca, rodadora · banano, monstera,
 *   liana (cuelga desde «alto»), mangle (con raíces zancudas) · alga, coral (fondo marino) · piedra (musgo, liquen:
 *   true), tronco_caido, tocon, ramas. color: tinte principal (planta). detalle "bajo": menos caras.
 * · SIEMBRA (campo; pasto la usa igual): especies (lista de ids o capas {especie, densidad (por m²; null = la típica),
 *   escala [a, b], parche [escala m, umbral 0…1] (manchas de ruido), mascara(x, z) → 0…1, hileras {separacion,
 *   paso, rumbo (°), fallas} (cultivos), puntos [[x, z, escala, giro°], …] (ejemplares exactos), agua [min, max]
 *   (profundidad permitida), alcance, cerca, pendiente (° máx.), altura [min, max], extra {ancho, alto}}) · area
 *   ({radio, centro} | {ancho, fondo, centro} | {poligono: [[x, z], …]}; null con suelo = círculo de alcance en
 *   torno a foco) · suelo (api de terreno o bioma, o {alturaEn, normalEn, zonaPlana, nivelAgua, colorEn}: las
 *   plantas nacen de la superficie, siguen su normal y respetan agua y zonas aplanadas) · alturaEn(x, z) (atajo) ·
 *   mascara(x, z) · evitar (huellas sin plantas: [{centro, radio} | {centro, rect: [ancho, fondo], rumbo}]: casas,
 *   calles, caminos) · planos (umbral de zonaPlana que se deja libre; 0,6; false = ignorar) · foco ([x, z]: el
 *   detalle y la densidad completa van cerca; luego decaen con ruido) · alcance (m: hasta dónde llega; el pasto se
 *   achica, ralea y toma el color del suelo en la última mitad) · colorSuelo (color o f(x, z); null = suelo.colorEn)
 *   · densidad (factor; 0,7 = normal) · sinDesvanecer (true en áreas pequeñas sin suelo) · fuente (objeto cuyo
 *   viento/direccionViento/nieblaBaja se leen cada cuadro: bioma) · sombras · semilla.
 *   Con suelo, el campo está en coordenadas del mundo: deja su grupo en el origen. Sin suelo el área es local.
 * api (pasto/planta/campo): viento, direccionViento, crecer (0…1,5; ANIMABLES) · pisar([x, z] del mundo, radio,
 *   {fuerza}) → pisada {x, z, radio, fuerza (ANIMABLE)}: tumba el pasto hacia fuera (huellas, un objeto apoyado;
 *   hasta 12) · soltar(pisada) · sembrar(capa) (añade una capa) · conteo {especie: ejemplares} · medidas (planta:
 *   {alto, ancho, fondo}) · alcance · especies (lista) · partes {mallas, planta, base}.
 */
VMBiblioteca.definir("vegetacion", /*META*/{
  "id": "vegetacion",
  "nombre": "Vegetación de relleno",
  "categoria": "naturaleza",
  "etiquetas": ["banco", "macetero", "maceta", "jardinera", "plaza", "mobiliario", "cesped", "pasto", "hierba", "jardin", "flores", "macizo", "cantero", "seto", "arbusto", "roca", "piedra", "parque", "exterior", "relleno", "naturaleza"],
  "descripcion": "Relleno de exteriores en piezas de maqueta: parche de césped con briznas, macizo de flores con bordillo, seto recortado, rocas y elementos de plaza (banco de listones con asiento para VMAcciones.sentarse, macetero con flores); con viento y crecimiento animables.",
  "dimensiones": {"ancho": 4, "fondo": 3, "alto": 0.12, "nota": "césped; macizo 2,4 × 0,9 × 0,45; seto 3 × 0,7 × 1,1; roca 0,9 × 0,7 × 0,55"},
  "apoyo": "suelo, centro de la huella; frente +z",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "cesped", "tipo": "texto", "opciones": ["cesped", "flores", "seto", "roca", "banco", "macetero", "pasto", "planta", "campo"]},
    "tipo": {"defecto": "medio", "tipo": "texto", "opciones": ["corto", "medio", "alto", "seco", "espigas", "matas", "duna", "tundra"], "doc": "pasto"},
    "especie": {"defecto": "helecho", "tipo": "texto", "doc": "planta: ver cabecera (pasto_alto, amapola, helecho, junco, maiz, cactus_paletas, banano, …)"},
    "especies": {"defecto": null, "tipo": "lista", "doc": "campo: ids o capas {especie, densidad, escala, parche, mascara, hileras, puntos, agua, alcance}"},
    "silvestres": {"defecto": null, "tipo": "numero 0-1", "doc": "pasto: flores silvestres entre el pasto"},
    "area": {"defecto": null, "tipo": "objeto", "doc": "campo: {radio|ancho,fondo|poligono, centro}"},
    "suelo": {"defecto": null, "tipo": "api de terreno o bioma", "doc": "campo: superficie donde nacen las plantas"},
    "alturaEn": {"defecto": null, "tipo": "funcion"},
    "mascara": {"defecto": null, "tipo": "funcion"},
    "evitar": {"defecto": null, "tipo": "lista", "doc": "huellas sin plantas"},
    "planos": {"defecto": null, "tipo": "numero|false"},
    "foco": {"defecto": null, "tipo": "[x, z]"},
    "alcance": {"defecto": null, "tipo": "numero (m)"},
    "colorSuelo": {"defecto": null, "tipo": "color|funcion"},
    "base": {"defecto": true, "tipo": "booleano", "doc": "pasto sin suelo: losa bajo el área"},
    "liquen": {"defecto": false, "tipo": "booleano", "doc": "planta piedra"},
    "sinDesvanecer": {"defecto": null, "tipo": "booleano"},
    "fuente": {"defecto": null, "tipo": "objeto"},
    "sombras": {"defecto": true, "tipo": "booleano"},
    "ancho": {"defecto": null, "tipo": "numero"},
    "fondo": {"defecto": null, "tipo": "numero"},
    "alto": {"defecto": null, "tipo": "numero"},
    "densidad": {"defecto": 0.7, "tipo": "numero 0-1"},
    "estacion": {"defecto": "verano", "tipo": "texto", "opciones": ["primavera", "verano", "otono", "invierno"]},
    "color": {"defecto": null, "tipo": "indice|color"},
    "flores": {"defecto": null, "tipo": "lista de colores"},
    "borde": {"defecto": true, "tipo": "booleano"},
    "musgo": {"defecto": false, "tipo": "booleano"},
    "piedras": {"defecto": 1, "tipo": "numero"},
    "forma": {"defecto": "redondo", "tipo": "texto", "opciones": ["redondo", "cuadrado"], "doc": "macetero"},
    "maceta": {"defecto": null, "tipo": "color", "doc": "macetero; null = hormigón claro"},
    "semilla": {"defecto": 1, "tipo": "numero"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "viento": {"defecto": 0.3, "tipo": "numero 0-1"},
    "direccionViento": {"defecto": 0, "tipo": "numero"},
    "sombra": {"defecto": 0.3, "tipo": "numero"}
  },
  "variantes": ["cesped", "flores", "seto", "roca", "banco", "macetero", "pasto", "planta", "campo"],
  "presets": {
    "prado": {"variante": "cesped", "ancho": 6, "fondo": 6, "densidad": 0.8},
    "cantero": {"variante": "flores", "ancho": 3, "fondo": 0.8},
    "rosal": {"variante": "flores", "ancho": 1.2, "fondo": 1.2, "flores": ["secundario"], "borde": false},
    "cerco_vivo": {"variante": "seto", "ancho": 6, "alto": 1.4, "fondo": 0.8},
    "piedras": {"variante": "roca", "piedras": 3, "musgo": true},
    "banco_plaza": {"variante": "banco"},
    "maceta_barro": {"variante": "macetero", "maceta": "#b8643f", "ancho": 0.6, "fondo": 0.6, "alto": 0.75},
    "jardinera": {"variante": "macetero", "forma": "cuadrado", "ancho": 1.6, "fondo": 0.6, "alto": 0.8},
    "cesped_jardin": {"variante": "pasto", "tipo": "corto"},
    "prado_silvestre": {"variante": "pasto", "tipo": "alto", "silvestres": 0.35},
    "pastizal": {"variante": "pasto", "tipo": "seco"},
    "duna": {"variante": "pasto", "tipo": "duna"},
    "helechal": {"variante": "campo", "especies": ["helecho", {"especie": "hojarasca", "densidad": 0.4}, {"especie": "musgo", "densidad": 0.2}]},
    "juncal": {"variante": "campo", "especies": ["junco", {"especie": "totora", "densidad": 0.5}]},
    "maizal": {"variante": "campo", "especies": [{"especie": "maiz", "hileras": {"separacion": 0.8, "paso": 0.3}}]},
    "trigal": {"variante": "campo", "especies": [{"especie": "trigo", "densidad": 9}]},
    "girasoles": {"variante": "campo", "especies": [{"especie": "girasol", "hileras": {"separacion": 0.9, "paso": 0.45}}]},
    "vinedo": {"variante": "campo", "especies": [{"especie": "vid", "hileras": {"separacion": 2.2, "paso": 1.25, "rumbo": 90}}]},
    "huerto": {"variante": "campo", "especies": [{"especie": "lechuga", "hileras": {"separacion": 0.45, "paso": 0.35}}]}
  },
  "animaciones": ["viento", "direccionViento", "crecer", "pisar (fuerza)"],
  "muestras": [
    {"titulo": "césped", "opciones": {"variante": "cesped", "semilla": 2}, "vista": {"az": 25, "el": 28}},
    {"titulo": "macizo de flores", "opciones": {"variante": "flores", "semilla": 3}, "vista": {"az": 20, "el": 26}},
    {"titulo": "seto", "opciones": {"variante": "seto", "semilla": 4}, "vista": {"az": 30, "el": 16}},
    {"titulo": "piedras con musgo", "opciones": {"preset": "piedras", "semilla": 5}, "vista": {"az": 30, "el": 20}},
    {"titulo": "banco de plaza", "opciones": {"preset": "banco_plaza", "semilla": 6}, "vista": {"az": 30, "el": 14}},
    {"titulo": "macetero", "opciones": {"variante": "macetero", "semilla": 8}, "vista": {"az": 30, "el": 18}},
    {"titulo": "césped recién cortado", "opciones": {"variante": "cesped", "ancho": 2.5, "fondo": 2.5, "semilla": 7}, "llamar": ["cortar", 0.25], "vista": {"az": 35, "el": 30}},
    {"titulo": "pasto alto · silvestres", "opciones": {"variante": "pasto", "tipo": "alto", "ancho": 2.2, "fondo": 2.2, "silvestres": 0.6, "semilla": 3}, "vista": {"az": 30, "el": 14}},
    {"titulo": "pastizal seco · matas", "opciones": {"variante": "campo", "area": {"ancho": 2.2, "fondo": 2.2}, "especies": ["pasto_seco", {"especie": "pasto_mata", "densidad": 1}], "semilla": 4}, "vista": {"az": 30, "el": 14}},
    {"titulo": "sotobosque", "opciones": {"variante": "campo", "semilla": 5, "especies": [{"especie": "helecho", "puntos": [[0, 0, 1.1], [0.9, -0.5, 0.8]]}, {"especie": "hojarasca", "puntos": [[0.3, 0.6, 1.4], [-0.6, -0.3, 1.2]]}, {"especie": "hongo", "puntos": [[-0.5, 0.55, 1.3], [0.7, 0.4, 1]]}, {"especie": "musgo", "puntos": [[-0.8, -0.6, 1]]}, {"especie": "piedra", "puntos": [[-0.95, 0.1, 0.9]], "extra": {"musgo": true}}]}, "vista": {"az": 25, "el": 18}},
    {"titulo": "juncos y totoras", "opciones": {"variante": "campo", "area": {"radio": 1.1}, "especies": ["junco", {"especie": "totora", "densidad": 1.2}], "semilla": 6}, "vista": {"az": 30, "el": 8}},
    {"titulo": "desierto", "opciones": {"variante": "campo", "semilla": 7, "especies": [{"especie": "cactus_columnar", "puntos": [[0, -0.6, 0.75]]}, {"especie": "cactus_paletas", "puntos": [[1.5, 0.5, 1]]}, {"especie": "cactus_barril", "puntos": [[-1.0, 0.9, 1], [-1.5, 0.3, 0.7]]}, {"especie": "agave", "puntos": [[0.4, 1.3, 1]]}, {"especie": "suculenta", "puntos": [[-0.4, 1.4, 1.5], [1.0, 1.5, 1.2]]}]}, "vista": {"az": 20, "el": 10}},
    {"titulo": "selva", "opciones": {"variante": "campo", "semilla": 8, "especies": [{"especie": "banano", "puntos": [[-0.8, -0.8, 1]]}, {"especie": "monstera", "puntos": [[0.9, 0.4, 1.1]]}, {"especie": "helecho", "puntos": [[-0.6, 1.1, 1.2], [1.6, -0.7, 1]]}]}, "vista": {"az": 25, "el": 9}},
    {"titulo": "cultivo · girasol y maíz", "opciones": {"variante": "campo", "area": {"ancho": 3, "fondo": 2.4}, "especies": [{"especie": "girasol", "hileras": {"separacion": 0.9, "paso": 0.55}, "area": {"centro": [-0.8, 0], "ancho": 1.4, "fondo": 2.4}}, {"especie": "maiz", "hileras": {"separacion": 0.8, "paso": 0.4}, "area": {"centro": [0.8, 0], "ancho": 1.4, "fondo": 2.4}}], "semilla": 9}, "vista": {"az": 30, "el": 10}},
    {"titulo": "tundra · brezo", "opciones": {"variante": "campo", "area": {"radio": 1.3}, "estacion": "otono", "especies": ["pasto_tundra", {"especie": "brezo", "densidad": 1.2}, {"especie": "piedra", "puntos": [[0.5, -0.4, 0.8]], "extra": {"liquen": true}}], "semilla": 10}, "vista": {"az": 30, "el": 16}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G, T = K.tema;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  if (op.variante === "pasto" || op.variante === "planta" || op.variante === "campo") return flora(K, op);
  const VAR = ["cesped", "flores", "seto", "roca", "banco", "macetero"];
  const vari = VAR.includes(op.variante) ? op.variante : "cesped";
  if (vari !== op.variante) console.warn(`[vegetacion] variante «${op.variante}» desconocida; se usa cesped`);
  const est = ["primavera", "verano", "otono", "invierno"].includes(op.estacion) ? op.estacion : "verano";
  const bajo = op.detalle === "bajo";
  const R = K.aleatorio(((op.semilla | 0) || 1) * 6151 + VAR.indexOf(vari) * 97 + 5);
  const dens = clamp(op.densidad === null || op.densidad === undefined ? 0.7 : op.densidad, 0, 1);
  const DEF = { cesped: [4, 3, 0.1], flores: [2.4, 0.9, 0.42], seto: [3, 0.7, 1.1], roca: [0.9, 0.7, 0.55], banco: [1.8, 0.65, 0.85], macetero: [0.8, 0.8, 0.9] }[vari];
  const W = op.ancho || DEF[0], D = op.fondo || DEF[1], A = op.alto || DEF[2];

  // ------------------------------------------------------------------ colores
  const plano = T.plano || /nocturno/.test(T.nombre || "");
  const LOCAL = {
    follaje: { primavera: ["#86c552", "#73b649", "#9bd060"], verano: ["#5aa84c", "#4c9a46", "#68b655"], otono: ["#8f9a45", "#a39342", "#7d8c43"], invierno: ["#6f8a5a", "#61795a"] },
    tierra: ["#4a3628", "#5b4331"], roca: ["#8e8f8c", "#7b7d7c", "#a19e97"], madera: ["#9a6a44", "#b4875a", "#7d5638"],
  };
  const oscuro = K.color("oscuro");
  const local = (hex) => { const c = new THREE.Color(hex); if (plano) { const h = {}; c.getHSL(h); c.setHSL(h.h, h.s * 0.62, h.l * 0.72); c.lerp(oscuro, 0.18); } return c; };
  function lista(nombre, sub) {
    let l = T.paleta[nombre === "follaje" ? "cesped" : nombre];
    if (l && sub && !Array.isArray(l)) l = l[sub];
    if (Array.isArray(l) && l.length) return l.map((x) => new THREE.Color(x));
    return (sub ? LOCAL[nombre][sub] : LOCAL[nombre]).map(local);
  }
  const lVerde = lista("follaje", est);
  const elegir = (param, l, k) => (param === null || param === undefined ? l[k % l.length].clone() : typeof param === "number" && Number.isInteger(param) ? l[param % l.length].clone() : K.color(param));
  const cVerde = elegir(vari === "roca" || vari === "banco" ? null : op.color, lVerde, Math.floor(R() * lVerde.length));
  const cVerde2 = lVerde[(lVerde.findIndex((c) => c.equals(cVerde)) + 1) % lVerde.length].clone();
  const lFlores = (Array.isArray(op.flores) && op.flores.length ? op.flores : ["secundario", "acento", "claro", "primario"]).map((x) => K.color(x));
  const lTierra = lista("tierra");
  const tmp = new THREE.Color();

  // ------------------------------------------------------------------ utilidades de geometría
  const UP = new THREE.Vector3(0, 1, 0);
  const seg = (n) => K.segmentos(bajo ? Math.max(3, Math.round(n * 0.5)) : n);
  function soldar(geo) {
    const p = geo.attributes.position, n = geo.attributes.normal, mapa = new Map();
    for (let i = 0; i < p.count; i++) {
      const k = `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
      (mapa.get(k) || mapa.set(k, []).get(k)).push(i);
    }
    const v = new THREE.Vector3();
    for (const idx of mapa.values()) {
      if (idx.length < 2) continue;
      v.set(0, 0, 0);
      for (const i of idx) v.x += n.getX(i), v.y += n.getY(i), v.z += n.getZ(i);
      v.normalize();
      for (const i of idx) n.setXYZ(i, v.x, v.y, v.z);
    }
    return geo;
  }
  function pintar(geo, f) {
    const p = geo.attributes.position, n = geo.attributes.normal, c = new Float32Array(p.count * 3);
    const P = new THREE.Vector3(), N = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const col = typeof f === "function" ? f(P.fromBufferAttribute(p, i), N.fromBufferAttribute(n, i)) : f;
      c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return geo;
  }
  function fusionar(partes) {
    const gs = partes.map((x) => { const g = x.geo.index ? x.geo.toNonIndexed() : x.geo.clone(); if (x.m) g.applyMatrix4(x.m); return g; });
    const n = gs.reduce((s, g) => s + g.attributes.position.count, 0);
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
    let o = 0;
    for (const g of gs) {
      P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o);
      if (g.attributes.color) C.set(g.attributes.color.array, o); else C.fill(1, o, o + g.attributes.position.count * 3);
      o += g.attributes.position.count * 3; g.dispose();
    }
    const r = new THREE.BufferGeometry();
    r.setAttribute("position", new THREE.BufferAttribute(P, 3));
    r.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    r.setAttribute("color", new THREE.BufferAttribute(C, 3));
    r.computeBoundingSphere(); r.computeBoundingBox();
    return r;
  }
  const fr = [0, 1, 2].map(() => ({ d: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), f: 3 + R() * 4, fase: R() * 6.28 }));
  const ruido = (p, esc) => fr.reduce((s, w) => s + Math.sin(w.d.dot(p) * w.f * (esc || 1) + w.fase), 0) / 3;
  // caja redondeada subdividida (cada ~paso m) para deformarla sin facetas
  function cajaBlanda(w, h, d, r, paso) {
    const geo = new THREE.BoxGeometry(w, h, d, Math.max(2, Math.ceil(w / paso)), Math.max(2, Math.ceil(h / paso)), Math.max(2, Math.ceil(d / paso)));
    const p = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
    const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      c.set(clamp(v.x, -hx, hx), clamp(v.y, -hy, hy), clamp(v.z, -hz, hz));
      const q = v.clone().sub(c);
      if (q.lengthSq() > 1e-10) v.copy(c).addScaledVector(q.normalize(), r);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals(); soldar(geo);
    return geo;
  }
  function deformar(geo, amp, esc) {      // empuja cada vértice por su normal con ruido suave (sin costuras)
    const p = geo.attributes.position, n = geo.attributes.normal, v = new THREE.Vector3(), nn = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); nn.fromBufferAttribute(n, i);
      const d = amp * (ruido(v, esc) + 0.45 * ruido(v, esc * 2.7));
      p.setXYZ(i, v.x + nn.x * d, v.y + nn.y * d, v.z + nn.z * d);
    }
    geo.computeVertexNormals(); soldar(geo);
    return geo;
  }

  const g = new THREE.Group(); g.name = "vegetacion";
  const partes = {};
  const api = { viento: op.viento === null || op.viento === undefined ? 0.3 : op.viento, direccionViento: op.direccionViento || 0, crecer: 1 };
  const instancias = [];    // {malla, base: [{pos, giro, esc, alto, fase}], tipo}
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3();
  let sombra = [W * 1.15, D * 1.15];

  function briznasGeo() {          // una mata: 5 briznas finas inclinadas (unidad de alto 1)
    const partesB = [];
    for (let k = 0; k < 5; k++) {
      const c = new THREE.ConeGeometry(0.012, 1, 3, 1); c.translate(0, 0.5, 0);
      const th = k * 1.257 + 0.3, inc = 0.18 + 0.12 * (k % 2);
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.cos(th) * inc, th, Math.sin(th) * inc));
      m.setPosition(Math.cos(th) * 0.018, 0, Math.sin(th) * 0.018);
      partesB.push({ geo: pintar(c, new THREE.Color(1, 1, 1).multiplyScalar(k % 2 ? 1 : 0.85)), m });
    }
    return fusionar(partesB);
  }
  function florGeo() {               // cinco pétalos y un centro (radio ~0,045)
    const ps = [];
    for (let k = 0; k < 5; k++) {
      const s = new THREE.SphereGeometry(0.024, seg(7), seg(5)); s.scale(1, 0.38, 0.7);
      const a = k * 1.2566;
      ps.push({ geo: pintar(s, new THREE.Color(1, 1, 1)), m: new THREE.Matrix4().makeRotationY(-a).setPosition(Math.cos(a) * 0.024, 0, Math.sin(a) * 0.024) });
    }
    const c = new THREE.SphereGeometry(0.014, seg(7), seg(5)); c.scale(1, 0.7, 1);
    ps.push({ geo: pintar(c, K.color("acento").lerp(new THREE.Color(0.35, 0.22, 0.05), 0.35)), m: new THREE.Matrix4().makeTranslation(0, 0.008, 0) });
    return fusionar(ps);
  }
  function instanciar(geo, mat, lista, tipo) {
    const im = new THREE.InstancedMesh(geo, mat, lista.length);
    im.castShadow = tipo !== "pasto"; im.receiveShadow = true;
    lista.forEach((b, i) => { im.setColorAt(i, b.color); });
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    g.add(im); instancias.push({ malla: im, base: lista, tipo });
    return im;
  }

  // plantas: matas de hojas (esferas aplastadas) con tallos y flores encima; donde() → [x, z] sobre la tierra a y = hT
  function plantar(donde, hT, nP, altoF) {
    const hojas = [], tallos = [], flores = [];
    const conFlores = est !== "invierno" && op.flores !== false;
    for (let i = 0; i < nP; i++) {
      const [x, z] = donde();
      const r = 0.09 + 0.07 * R();
      hojas.push({ pos: new THREE.Vector3(x, hT + r * 0.45, z), giro: R() * 6.28, esc: r, alto: r, fase: R() * 6.28,
        color: cVerde.clone().lerp(cVerde2, R()).multiplyScalar(0.8 + 0.2 * R()) });
      if (!conFlores) continue;
      const cF = lFlores[Math.floor(R() * lFlores.length)];
      const nF = bajo ? 1 : 2 + Math.floor(R() * 3);
      for (let k = 0; k < nF; k++) {
        const fx = x + (R() - 0.5) * r * 1.2, fz = z + (R() - 0.5) * r * 1.2, hh = altoF * (0.55 + 0.45 * R());
        const fase = R() * 6.28;
        tallos.push({ pos: new THREE.Vector3(fx, hT, fz), giro: 0, esc: 1, alto: hh, fase, color: cVerde.clone().multiplyScalar(0.7) });
        flores.push({ pos: new THREE.Vector3(fx, hT, fz), giro: R() * 6.28, esc: 0.8 + 0.5 * R(), alto: hh, fase, color: cF.clone().multiplyScalar(0.9 + 0.15 * R()), flor: true });
      }
    }
    const geoHoja = new THREE.SphereGeometry(1, seg(10), seg(7)); geoHoja.scale(1, 0.75, 1);
    deformar(geoHoja, 0.08, 2.5);
    partes.hojas = instanciar(geoHoja, K.mat("mate", "#ffffff", { roughness: 0.75 }), hojas, "hoja");
    if (tallos.length) {
      const gt = new THREE.CylinderGeometry(0.006, 0.008, 1, 4, 1, true); gt.translate(0, 0.5, 0);
      partes.tallos = instanciar(gt, K.mat("mate", "#ffffff", { roughness: 0.8 }), tallos, "tallo");
      partes.flores = instanciar(florGeo(), K.mat("plastico", "#ffffff", { vertexColors: true, roughness: 0.55, clearcoat: 0 }), flores, "flor");
    }
  }
  const asiento = new THREE.Object3D();

  if (vari === "cesped") {
    // losa de pasto de bordes redondeados (algo sobre el suelo) con manchas de tono
    const h = 0.05;
    const losa = cajaBlanda(W, h, D, Math.min(0.025, h * 0.45), 0.25);
    losa.translate(0, h / 2, 0);
    pintar(losa, (p) => tmp.copy(cVerde).lerp(cVerde2, 0.5 + 0.5 * ruido(p, 0.6)).multiplyScalar(0.82 + 0.1 * ruido(p, 2.2)));
    partes.base = K.malla(losa, K.mat("mate", "#ffffff", { vertexColors: true, roughness: 0.95 }), false); g.add(partes.base);
    if (!bajo) {
      const n = Math.min(2400, Math.round(W * D * 60 * (0.35 + dens)));
      const lst = [];
      for (let i = 0; i < n; i++) {
        const x = (R() - 0.5) * (W - 0.06), z = (R() - 0.5) * (D - 0.06);
        const k = 0.5 + 0.5 * ruido(new THREE.Vector3(x, 0, z), 0.6);
        lst.push({ pos: new THREE.Vector3(x, h - 0.005, z), giro: R() * 6.28, esc: 0.8 + 0.5 * R(), alto: A * (0.7 + 0.6 * R()), fase: R() * 6.28,
          color: cVerde.clone().lerp(cVerde2, k).multiplyScalar(0.95 + 0.2 * R()) });
      }
      partes.pasto = instanciar(briznasGeo(), K.mat("mate", "#ffffff", { roughness: 0.85 }), lst, "pasto");
    }
  } else if (vari === "flores") {
    const conBorde = op.borde !== false, b = conBorde ? 0.09 : 0;
    const hT = 0.1;
    const tierra = cajaBlanda(W - 2 * b + 0.01, hT, D - 2 * b + 0.01, 0.035, 0.2);
    tierra.translate(0, hT / 2, 0);
    pintar(tierra, (p) => tmp.copy(lTierra[0]).lerp(lTierra[1 % lTierra.length], 0.5 + 0.5 * ruido(p, 3)));
    const piezas = [{ geo: tierra }];
    if (conBorde) {
      const cB = K.color("neutro").lerp(K.color("claro"), 0.25), hb = 0.14;
      const lado = (x0, z0, largo, eje) => {       // bordillo en piedras de ~0,3 m con juntas
        const n = Math.max(1, Math.round(largo / 0.32)), l = largo / n;
        for (let i = 0; i < n; i++) {
          const c = V.caja(eje === "x" ? l - 0.012 : b, hb, eje === "x" ? b : l - 0.012, { radio: 0.02 }).geometry.clone();
          pintar(c, cB.clone().multiplyScalar(0.92 + 0.12 * R()));
          const t = -largo / 2 + (i + 0.5) * l;
          piezas.push({ geo: c, m: new THREE.Matrix4().makeTranslation(eje === "x" ? x0 + t : x0, hb / 2, eje === "x" ? z0 : z0 + t) });
        }
      };
      lado(0, D / 2 - b / 2, W, "x"); lado(0, -D / 2 + b / 2, W, "x");
      lado(W / 2 - b / 2, 0, D - 2 * b, "z"); lado(-W / 2 + b / 2, 0, D - 2 * b, "z");
    }
    partes.base = K.malla(fusionar(piezas), K.mat("mate", "#ffffff", { vertexColors: true, roughness: 0.9 })); g.add(partes.base);
    const area = (W - 2 * b) * (D - 2 * b);
    plantar(() => [(R() - 0.5) * (W - 2 * b - 0.16), (R() - 0.5) * (D - 2 * b - 0.16)], hT, Math.max(3, Math.round(area * (bajo ? 6 : 14) * (0.4 + dens))), A - hT);
  } else if (vari === "seto") {
    const r = Math.min(0.16, D * 0.25, A * 0.2);
    const geo = cajaBlanda(W, A, D, r, bajo ? 0.25 : 0.09);
    if (!bajo) deformar(geo, 0.018, 7);
    geo.translate(0, A / 2, 0);
    pintar(geo, (p, n) => tmp.copy(cVerde).lerp(cVerde2, 0.5 + 0.5 * ruido(p, 1.2)).multiplyScalar(0.6 + 0.22 * clamp(p.y / A, 0, 1) + 0.07 * ruido(p, 9)));
    // base un poco más angosta (tallos al pie) para que no parezca una caja
    const pp = geo.attributes.position;
    for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); if (y < 0.18) { const f = 0.9 + 0.1 * y / 0.18; const x = pp.getX(i); pp.setX(i, x - Math.sign(x) * (1 - f) * D * 0.5); pp.setZ(i, pp.getZ(i) * f); } }
    geo.computeVertexNormals(); soldar(geo);
    partes.base = K.malla(geo, K.mat("mate", "#ffffff", { vertexColors: true, roughness: 0.85 })); g.add(partes.base);
    sombra = [W * 1.15, D * 2];
  } else if (vari === "banco") {
    // banco de plaza: costados de fundición, asiento y respaldo de listones; mira a +z, asiento a 0,45 m
    const lMad = lista("madera"), cMad = op.color !== null && op.color !== undefined ? K.color(op.color) : lMad[Math.floor(R() * lMad.length)].clone();
    const mMetal = K.mat("metal", K.color("oscuro").lerp(K.color("neutro"), 0.2), { roughness: 0.5, metalness: 0.7 });
    const hS = 0.45, fierro = [], listones = [];
    const rb = (w, h, d, x, y, z, r) => { const q = V.caja(w, h, d, { radio: r === undefined ? Math.min(w, h, d) * 0.3 : r }).geometry.clone(); q.translate(x, y, z); return q; };
    const barra = (a, b, r) => { const d = b.clone().sub(a), L = d.length(); const q = new THREE.CylinderGeometry(r, r, L, 8); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())); q.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return q; };
    for (const sx of [1, -1]) {
      const x = sx * (W / 2 - 0.12), V3 = (y, z) => new THREE.Vector3(x, y, z);
      fierro.push(barra(V3(0, 0.22), V3(hS - 0.02, 0.2), 0.03), barra(V3(0, -0.2), V3(hS - 0.02, -0.18), 0.03), barra(V3(hS - 0.02, -0.18), V3(A, -0.3), 0.028));
      fierro.push(rb(0.05, 0.05, 0.46, x, hS - 0.03, 0.01), rb(0.06, 0.05, 0.42, x, 0.66, 0.02), barra(V3(0.66, 0.21), V3(hS - 0.02, 0.2), 0.025));
      fierro.push(rb(0.1, 0.03, 0.14, x, 0.015, 0.21, 0.01), rb(0.1, 0.03, 0.14, x, 0.015, -0.19, 0.01));
    }
    for (let k = 0; k < 4; k++) listones.push(rb(W, 0.035, 0.095, 0, hS + 0.012 - k * 0.006, 0.18 - k * 0.115, 0.012));
    for (let k = 0; k < 3; k++) { const y = 0.56 + k * 0.11, z = -0.215 - (y - hS) * 0.36; const q = rb(W, 0.09, 0.03, 0, 0, 0, 0.01); q.rotateX(-0.34); q.translate(0, y, z); listones.push(q); }
    const fus = (gs) => fusionar(gs.map((x) => ({ geo: pintar(x, new THREE.Color(1, 1, 1)) })));
    g.add(K.malla(fus(fierro), mMetal));
    partes.base = K.malla(fus(listones), K.mat("madera", cMad, { roughness: 0.6 })); g.add(partes.base);
    asiento.position.set(0, hS + 0.03, 0.03); g.add(asiento);
    sombra = [W * 1.15, D * 1.4];
  } else if (vari === "macetero") {
    // maceta de hormigón o barro (redonda o cuadrada) con tierra y plantas con flores
    const redondo = op.forma !== "cuadrado";
    const cMac = op.maceta ? K.color(op.maceta) : K.color("neutro").lerp(K.color("claro"), 0.35);
    const hM = Math.max(0.3, A - 0.35), rT = Math.min(W, D) / 2;
    let geo;
    if (redondo) {
      const pr = [[0.001, 0], [rT * 0.78, 0], [rT * 0.8, 0.02], [rT * 0.95, hM - 0.08], [rT, hM - 0.06], [rT, hM], [rT * 0.9, hM], [rT * 0.88, hM - 0.06], [0.001, hM - 0.06]];
      geo = new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(x, y)), seg(32)); geo.computeVertexNormals(); soldar(geo);
    } else { geo = V.caja(W, hM, D, { radio: 0.04 }).geometry.clone(); geo.translate(0, hM / 2, 0); }
    pintar(geo, (p) => tmp.copy(cMac).multiplyScalar(0.92 + 0.06 * ruido(p, 4)));
    const tierra = redondo ? new THREE.CylinderGeometry(rT * 0.88, rT * 0.88, 0.04, seg(24)) : new THREE.BoxGeometry(W - 0.12, 0.04, D - 0.12);
    tierra.translate(0, hM - 0.06, 0); pintar(tierra, lTierra[0]);
    partes.base = K.malla(fusionar([{ geo }, { geo: tierra }]), K.mat("ceramica", "#ffffff", { vertexColors: true, roughness: 0.7, clearcoat: 0.1 })); g.add(partes.base);
    const rr = redondo ? rT * 0.75 : Math.min(W, D) / 2 - 0.15;
    plantar(() => { if (redondo) { const a = R() * 6.28, d = Math.sqrt(R()) * rr; return [Math.cos(a) * d, Math.sin(a) * d]; } return [(R() - 0.5) * (W - 0.3), (R() - 0.5) * (D - 0.3)]; },
      hM - 0.04, Math.max(4, Math.round(W * D * (bajo ? 8 : 18) * (0.5 + dens))), 0.35);
    sombra = [W * 1.3, D * 1.3];
  } else {   // roca(s)
    const n = clamp(Math.round(op.piedras || 1), 1, 5);
    const lRoca = lista("roca");
    const cRoca = op.color !== null && op.color !== undefined ? elegir(op.color, lRoca, 0) : lRoca[Math.floor(R() * lRoca.length)].clone();
    const ps = [];
    for (let i = 0; i < n; i++) {
      const k = i === 0 ? 1 : 0.45 + 0.3 * R();
      const geo = new THREE.IcosahedronGeometry(1, bajo ? 1 : 2);
      const p = geo.attributes.position, v = new THREE.Vector3();
      const ondas = [0, 1, 2, 3].map((j) => ({ d: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), f: 1.8 + j * 1.7 + R(), a: 0.16 / (1 + j * 0.8), fase: R() * 6.28 }));
      for (let j = 0; j < p.count; j++) {
        v.fromBufferAttribute(p, j);
        let d = 1; for (const o of ondas) d += o.a * Math.sin(o.d.dot(v) * o.f + o.fase);
        v.multiplyScalar(d);
        v.set(v.x * W / 2 * k, v.y * A * k, v.z * D / 2 * k);
        if (v.y < -A * k * 0.15) v.y = -A * k * 0.15 + (v.y + A * k * 0.15) * 0.15;      // base plana, enterrada un poco
        p.setXYZ(j, v.x, v.y, v.z);
      }
      geo.computeVertexNormals();
      const cR = cRoca.clone().multiplyScalar(0.9 + 0.2 * R());
      pintar(geo, (pp, nn) => {
        tmp.copy(cR).multiplyScalar(0.85 + 0.15 * ruido(pp, 3));
        if (op.musgo && nn.y > 0.55 && ruido(pp, 1.5) > -0.3) tmp.lerp(cVerde.clone().multiplyScalar(0.8), clamp((nn.y - 0.55) * 2.5, 0, 0.85));
        return tmp;
      });
      const th = i === 0 ? 0 : (i - 1) * 2.4 + R(), dd = i === 0 ? 0 : (W / 2) * (0.75 + 0.3 * R());
      const yb = A * k * 0.15;
      ps.push({ geo, m: new THREE.Matrix4().makeRotationY(R() * 6.28).setPosition(Math.cos(th) * dd, yb, Math.sin(th) * dd * 0.8) });
    }
    partes.base = K.malla(fusionar(ps), K.mat("mate", "#ffffff", { vertexColors: true, roughness: 0.92, flatShading: true })); g.add(partes.base);
    sombra = [W * (n > 1 ? 2.6 : 1.4), D * (n > 1 ? 2.2 : 1.4)];
  }
  if (op.sombra) {
    const sc = V.sombraContacto({ ancho: sombra[0], fondo: sombra[1], opacidad: op.sombra });
    sc.parent.remove(sc); sc.position.set(0, 0.003, 0); g.add(sc);
  }

  // ------------------------------------------------------------------ animación (viento y crecimiento, función de t)
  const eje = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), off = new THREE.Vector3();
  let ultimo = null;
  function aplicar(t) {
    const v = clamp(api.viento, 0, 2), cr = clamp(api.crecer, 0, 1.5);
    const clave = v === 0 ? `q${cr}` : null;
    if (clave && clave === ultimo) return;          // quieto: no rehacer matrices
    ultimo = clave;
    const Aw = api.direccionViento * G - g.rotation.y, dx = Math.sin(Aw), dz = Math.cos(Aw);
    eje.set(dz, 0, -dx);
    const s0 = g.position.x * Math.sin(api.direccionViento * G) + g.position.z * Math.cos(api.direccionViento * G);
    for (const it of instancias) {
      const { malla, base, tipo } = it;
      for (let i = 0; i < base.length; i++) {
        const b = base[i];
        const s = s0 + b.pos.x * dx + b.pos.z * dz, tt = t - s / 5;
        const osc = Math.sin(tt * 4.1 + b.fase) * 0.6 + Math.sin(tt * 9.3 + b.fase * 1.7) * 0.25;
        const raf = 0.55 + 0.45 * Math.sin(tt * 0.9 + 1.3);
        const ang = v * raf * (tipo === "pasto" ? 16 : tipo === "hoja" ? 4 : 13) * (0.5 + osc) * G;
        q.setFromAxisAngle(eje, ang); qy.setFromAxisAngle(up, b.giro); q.multiply(qy);
        if (tipo === "pasto") { const e = b.esc * Math.min(1, 0.35 + 0.65 * cr); s3.set(e, b.alto * Math.max(0.02, cr), e); p3.copy(b.pos); }
        else if (tipo === "hoja") { s3.set(b.esc, b.alto * Math.max(0.05, cr), b.esc); p3.copy(b.pos); p3.y = b.pos.y * Math.max(0.05, cr) + (1 - Math.max(0.05, cr)) * 0.1; }
        else if (tipo === "tallo") { s3.set(1, b.alto * Math.max(0.02, cr), 1); p3.copy(b.pos); }
        else {      // flor: en la punta del tallo, siguiendo su giro
          off.set(0, b.alto * Math.max(0.02, cr), 0).applyAxisAngle(eje, ang);
          p3.copy(b.pos).add(off); const e = b.esc * clamp(cr * 1.3 - 0.3, 0.001, 1); s3.set(e, e, e);
        }
        malla.setMatrixAt(i, m4.compose(p3, q, s3));
      }
      malla.instanceMatrix.needsUpdate = true;
      malla.computeBoundingSphere();
    }
    if (vari === "seto" && partes.base) { partes.base.scale.y = Math.max(0.05, cr); }
  }
  aplicar(0);
  K.alCuadro(aplicar);
  api.cortar = (h) => { api.crecer = h === undefined ? 0.3 : h; aplicar(0); return api; };
  api.medidas = { ancho: W, fondo: D, alto: A, asiento: vari === "banco" ? [0, 0.48, 0.03] : null };
  api.asiento = vari === "banco" ? asiento : null;
  api.partes = partes;
  api.grupo = g;
  return api;
  // ================================================================== flora: pasto, planta y campo (siembra)
  // Variantes nuevas («pasto», «planta», «campo»): geometría de pocas caras por mata, color por vértice, instanciada
  // por parcelas (recorte por cámara) y con un solo shader para viento, crecer, pisadas y desvanecido por distancia.
  function flora(K, op) {
    const { THREE, V } = K, G = K.G, T = K.tema;
    const clamp = K.clamp, suave = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
    const vari = op.variante;
    const est = ["primavera", "verano", "otono", "invierno"].includes(op.estacion) ? op.estacion : "verano";
    const semilla = (op.semilla | 0) || 1;
    const plano = T.plano || /nocturno/.test(T.nombre || "");
    const OSC = K.color("oscuro");
    const LOC = (hex) => { const c = new THREE.Color(hex); if (plano) { const h = {}; c.getHSL(h); c.setHSL(h.h, h.s * 0.62, h.l * 0.72); c.lerp(OSC, 0.18); } return c; };
    const lista = (n, sub, reserva) => {
      let l = T.paleta[n]; if (l && sub && !Array.isArray(l)) l = l[sub];
      return Array.isArray(l) && l.length ? l.map((x) => new THREE.Color(x)) : reserva.map(LOC);
    };
    const CES = lista("cesped", est, ["#5aa84c", "#4c9a46", "#68b655"]);
    const FOL = lista("follaje", est, ["#5aaa4c", "#4a9a45", "#68b655", "#3f8b40"]);
    const FOLV = lista("follaje", "verano", ["#5aaa4c", "#4a9a45", "#68b655", "#3f8b40"]);
    const OTO = lista("follaje", "otono", ["#e2902f", "#d3642b", "#e9b93c", "#bd4a2a", "#c97a2a"]);
    const TRO = lista("tronco", null, ["#6f4e35", "#5a4030", "#a08c74", "#3e3026", "#b39a74"]);
    const FLO = lista("flores", null, ["#f7b9cf", "#f39dbd", "#fbd6e3"]);
    const L = (...h) => h.map(LOC);
    const COLOR = op.color != null && vari !== "campo" ? K.color(op.color) : null;
    const mez = (a, b, u) => a.clone().lerp(b, u);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0);

    // ------------------------------------------------------------------ constructores de geometría
    function geoDe(pos, nor, col, uvs) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      g.userData.mio = true;
      return g;
    }
    // cinta: hoja de pasto o tallo fino con pliegue en V. Se curva desde «inc» (rad desde la vertical) hasta inc + curva.
    function cinta(o) {
      const seg = o.seg || 4, P = [], Tn = [], dx = Math.cos(o.th), dz = Math.sin(o.th), Ls = o.h / seg;
      let x = o.base[0], y = o.base[1], z = o.base[2];
      for (let k = 0; k <= seg; k++) {
        const u = k / seg, ph = o.inc + o.curva * Math.pow(u, 1.6), s = Math.sin(ph), c = Math.cos(ph);
        P.push(V3(x, y, z)); Tn.push(V3(dx * s, c, dz * s));
        x += dx * s * Ls; y += c * Ls; z += dz * s * Ls;
      }
      const lado = V3(-dz, 0, dx), pos = [], nor = [], col = [], uvs = [];
      const filas = P.map((p, k) => {
        const u = k / seg, w = o.w * (o.forma ? o.forma(u) : Math.pow(1 - u, 0.75)) * 0.5;
        const nf = new THREE.Vector3().crossVectors(lado, Tn[k]).normalize();
        const c = o.cB.clone().lerp(o.cP, Math.pow(u, o.gamma || 0.85));
        if (o.cM && u > 0.55) c.lerp(o.cM, (u - 0.55) / 0.45);
        const nUp = UP.clone().multiplyScalar(0.75).addScaledVector(Tn[k], -0.1).addScaledVector(nf, 0.25);
        return {
          v: [p.clone().addScaledVector(lado, -w), p.clone().addScaledVector(nf, w * (o.pliegue == null ? 0.35 : o.pliegue)), p.clone().addScaledVector(lado, w)],
          n: [nUp.clone().addScaledVector(lado, -0.3).normalize(), nUp.clone().normalize(), nUp.clone().addScaledVector(lado, 0.3).normalize()], c, u,
        };
      });
      const put = (f, j) => { const v = f.v[j], n = f.n[j]; pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(f.c.r, f.c.g, f.c.b); uvs.push(0, o.alet || 0); };
      const TRI = o.plana ? [[0, 0], [0, 2], [1, 0], [0, 2], [1, 2], [1, 0]] : [[0, 0], [0, 1], [1, 0], [0, 1], [1, 1], [1, 0], [0, 1], [0, 2], [1, 1], [0, 2], [1, 2], [1, 1]];
      for (let k = 0; k < seg; k++) for (const [f, j] of TRI) put(filas[k + f], j);
      const g = geoDe(pos, nor, col, uvs);
      g.userData.punta = P[seg]; g.userData.tan = Tn[seg].clone(); g.userData.puntos = P; g.userData.tans = Tn;
      return g;
    }
    // hoja ancha: base, th (azimut), elev (rad sobre la horizontal), caida (rad que cae hacia la punta), L, W, forma(u),
    // copa (curvatura transversal: + bordes arriba), huecos(u, columna) → true para dejar un hueco (monstera, banano)
    function hoja(o) {
      const nu = o.seg || 6, dx = Math.cos(o.th), dz = Math.sin(o.th), lado = V3(-dz, 0, dx), Ls = o.L / nu, VC = [-1, -0.5, 0, 0.5, 1];
      let p = V3(o.base[0], o.base[1], o.base[2]);
      const filas = [];
      for (let k = 0; k <= nu; k++) {
        const u = k / nu, e = o.elev - (o.caida || 0) * Math.pow(u, 1.3);
        const t = V3(dx * Math.cos(e), Math.sin(e), dz * Math.cos(e)), n = new THREE.Vector3().crossVectors(lado, t).normalize();
        const w = o.W * 0.5 * (o.forma ? o.forma(u) : Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.05)));
        const c0 = o.cB.clone().lerp(o.cP, u);
        filas.push(VC.map((v) => ({
          p: p.clone().addScaledVector(lado, v * w).addScaledVector(n, (o.copa || 0) * v * v * w * 0.5 - (o.ondas ? o.ondas * w * Math.sin(u * 19 + v * 2) * Math.abs(v) : 0)),
          n: n.clone().addScaledVector(lado, -v * (o.copa || 0) * 0.6).normalize().multiplyScalar(0.7).add(UP.clone().multiplyScalar(0.3)).normalize(),
          c: v === 0 && o.cN ? o.cN : c0.clone().multiplyScalar(1 - 0.12 * Math.abs(v)), u,
        })));
        p = p.clone().addScaledVector(t, Ls);
      }
      const pos = [], nor = [], col = [], uvs = [];
      const put = (q) => { pos.push(q.p.x, q.p.y, q.p.z); nor.push(q.n.x, q.n.y, q.n.z); col.push(q.c.r, q.c.g, q.c.b); uvs.push(0, (o.alet == null ? 1 : o.alet) * q.u); };
      for (let k = 0; k < nu; k++) for (let j = 0; j < 4; j++) {
        if (o.huecos && o.huecos((k + 0.5) / nu, j)) continue;
        const a = filas[k][j], b = filas[k][j + 1], c = filas[k + 1][j], d = filas[k + 1][j + 1];
        put(a); put(b); put(c); put(b); put(d); put(c);
      }
      const g = geoDe(pos, nor, col, uvs);
      g.userData.punta = filas[nu][2].p;
      return g;
    }
    // tubo por una polilínea (tallos, troncos, brazos de cactus); radio(u) y color(u, ang)
    function tubo(pts, radio, lados, color, tapa) {
      const n = pts.length, pos = [], nor = [], col = [], uvs = [];
      const Tt = pts.map((p, i) => pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
      let N0 = Math.abs(Tt[0].y) < 0.9 ? new THREE.Vector3().crossVectors(Tt[0], UP).normalize() : V3(1, 0, 0);
      const anillos = [];
      for (let i = 0; i < n; i++) {
        if (i > 0) { const b = new THREE.Vector3().crossVectors(Tt[i - 1], Tt[i]); if (b.lengthSq() > 1e-10) { b.normalize(); const a = Math.acos(clamp(Tt[i - 1].dot(Tt[i]), -1, 1)); N0 = N0.clone().applyAxisAngle(b, a); } }
        const B = new THREE.Vector3().crossVectors(Tt[i], N0).normalize(), u = i / (n - 1), r = typeof radio === "function" ? radio(u) : radio;
        const fila = [];
        for (let j = 0; j <= lados; j++) {
          const a = j / lados * 6.2832, d = N0.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
          fila.push({ p: pts[i].clone().addScaledVector(d, r), n: d, c: color(u, a) });
        }
        anillos.push(fila);
      }
      const put = (q) => { pos.push(q.p.x, q.p.y, q.p.z); nor.push(q.n.x, q.n.y, q.n.z); col.push(q.c.r, q.c.g, q.c.b); uvs.push(0, 0); };
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < lados; j++) {
        const a = anillos[i][j], b = anillos[i][j + 1], c = anillos[i + 1][j], d = anillos[i + 1][j + 1];
        put(a); put(c); put(b); put(b); put(c); put(d);
      }
      if (tapa) {
        const f = anillos[n - 1], cen = { p: pts[n - 1].clone().addScaledVector(Tt[n - 1], (typeof radio === "function" ? radio(1) : radio) * (tapa === "punta" ? 2.5 : 0.35)), n: Tt[n - 1], c: color(1, 0) };
        for (let j = 0; j < lados; j++) { put(f[j]); put(cen); put(f[j + 1]); }
      }
      return geoDe(pos, nor, col, uvs);
    }
    // bulto: esfera deformada con ondas suaves (masas de follaje, musgo, sombreros, pencas)
    function bulto(r, rng, o) {
      o = o || {};
      const geo = new THREE.IcosahedronGeometry(1, o.det == null ? 2 : o.det), p = geo.attributes.position, v = V3(0, 0, 0);
      const ondas = [0, 1, 2].map((k) => ({ d: V3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize(), f: (2.4 + rng() * 2) * (1 + k), a: (o.rugoso == null ? 0.12 : o.rugoso) / (1 + k * 1.2), fase: rng() * 6.28 }));
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        let d = 1; for (const w of ondas) d += w.a * Math.sin(w.d.dot(v) * w.f + w.fase);
        v.multiplyScalar(d);
        if (o.base != null && v.y < o.base) v.y = o.base + (v.y - o.base) * 0.15;
        p.setXYZ(i, v.x * r * (o.sx || 1), v.y * r * (o.sy || 1), v.z * r * (o.sz || 1));
      }
      geo.computeVertexNormals(); K.soldar(geo, 1e3);
      const cA = o.c, cB = o.c2 || o.c;
      K.pintar(geo, (q, n) => mez(cA, cB, 0.5 + 0.5 * Math.sin(q.x * 9.1 + q.z * 7.3 + q.y * 5.0)).multiplyScalar(0.8 + 0.25 * clamp(n.y * 0.5 + 0.5, 0, 1)));
      return geo;
    }
    function torno(perfil, lados, color) {
      const geo = new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(Math.max(1e-3, x), y)), lados);
      geo.computeVertexNormals(); K.soldar(geo, 1e4);
      return K.pintar(geo, color);
    }
    const mover = (geo, m) => { geo.applyMatrix4(m); return geo; };
    const enPunta = (geo, punta, tan, giro) => { const q = new THREE.Quaternion().setFromUnitVectors(UP, tan.clone().normalize()); if (giro) q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, giro)); return mover(geo, new THREE.Matrix4().compose(punta, q, V3(1, 1, 1))); };
    // flexibilidad (uv.x) según la altura: 0 en la base, 1 arriba; la usa el viento y las pisadas
    function flexAltura(geo, alto, ex, f) {
      const p = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setX(i, f ? f(p.getX(i), p.getY(i), p.getZ(i)) : Math.pow(clamp(p.getY(i) / alto, 0, 1), ex || 1.4));
      return geo;
    }
    // une partes; las geometrías de THREE traen uv propias: se ponen a 0 (uv = flexibilidad y aleteo)
    const unir = (partes) => {
      const ps = partes.filter(Boolean).map((p) => { if (!p.userData.mio) p.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(p.attributes.position.count * 2), 2)); return p; });
      const g = K.fusionar(ps); g.userData.mio = true; return g;
    };

    // ------------------------------------------------------------------ flores (cabezas en el extremo de un tallo)
    function cabeza(tipo, c, cC, r, esc) {
      const partes = [];
      esc = (esc || 1) * (tipo === "girasol" ? 1 : 1.5);
      if (tipo === "copa") {                    // amapola: cuatro pétalos en cuenco
        for (let i = 0; i < 4; i++) partes.push(hoja({ base: [0, 0, 0], th: i * 1.5708 + r() * 0.3, elev: 0.95, caida: 0.75, L: 0.034 * esc, W: 0.05 * esc, copa: 0.8, seg: 3, cB: c.clone().multiplyScalar(0.7), cP: c, alet: 0.3, forma: (u) => Math.sqrt(Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.82))) }));
        partes.push(mover(new THREE.IcosahedronGeometry(0.008 * esc, 1), new THREE.Matrix4().makeTranslation(0, 0.012 * esc, 0)));
        K.pintar(partes[partes.length - 1], cC);
      } else if (tipo === "radial") {           // margarita: lígulas finas y botón
        const n = 13;
        for (let i = 0; i < n; i++) partes.push(hoja({ base: [0, 0.002, 0], th: i / n * 6.2832 + r() * 0.15, elev: 0.25, caida: 0.35, L: 0.026 * esc, W: 0.0075 * esc, copa: 0.3, seg: 2, cB: c.clone().multiplyScalar(0.92), cP: c, alet: 0.2, forma: (u) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.9)), 0.5) }));
        const b = new THREE.SphereGeometry(0.0085 * esc, 8, 5, 0, 6.2832, 0, Math.PI / 2); b.scale(1, 0.6, 1);
        partes.push(K.pintar(b, cC));
      } else if (tipo === "pompon") {           // diente de león en flor
        const b = new THREE.IcosahedronGeometry(0.013 * esc, 1); b.scale(1, 0.62, 1); partes.push(K.pintar(b, c));
        for (let i = 0; i < 10; i++) partes.push(hoja({ base: [0, 0, 0], th: i * 0.628, elev: 0.45, caida: 0.5, L: 0.016 * esc, W: 0.006 * esc, seg: 2, cB: c, cP: c, alet: 0 }));
      } else if (tipo === "vilano") {           // diente de león en semilla
        const b = new THREE.IcosahedronGeometry(0.022 * esc, 1); partes.push(K.pintar(b, c));
      } else if (tipo === "espiga_lavanda") {   // espiga de cuentas violetas
        for (let i = 0; i < 9; i++) { const g = new THREE.IcosahedronGeometry(0.0055 * esc * (1 - i * 0.05), 0); g.scale(1, 1.4, 1); partes.push(K.pintar(mover(g, new THREE.Matrix4().makeTranslation(Math.sin(i * 2.4) * 0.004, i * 0.009 * esc, Math.cos(i * 2.4) * 0.004)), c.clone().multiplyScalar(0.85 + 0.1 * (i % 2)))); }
      } else if (tipo === "girasol") {
        const d = new THREE.CylinderGeometry(0.11 * esc, 0.1 * esc, 0.035 * esc, 16, 1); d.translate(0, 0.012 * esc, 0);
        partes.push(K.pintar(d, (q) => (q.y > 0.02 * esc ? cC.clone().multiplyScalar(0.8 + 0.3 * Math.abs(Math.sin(Math.hypot(q.x, q.z) * 160))) : c.clone().multiplyScalar(0.5))));
        for (let k = 0; k < 2; k++) for (let i = 0; i < 18; i++) { const a = (i + k * 0.5) / 18 * 6.2832; partes.push(hoja({ base: [Math.cos(a) * 0.095 * esc, 0.02 * esc, Math.sin(a) * 0.095 * esc], th: a, elev: 0.1 - k * 0.12, caida: 0.25, L: 0.085 * esc, W: 0.032 * esc, copa: 0.4, seg: 3, cB: c.clone().multiplyScalar(0.85), cP: c, alet: 0.15, forma: (u) => Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)) })); }
      }
      return unir(partes);
    }

    // ------------------------------------------------------------------ especies
    // Cada generador devuelve una geometría (origen en el apoyo, metros) con color por vértice y uv = (flexibilidad, aleteo).
    function mataPasto(r, det, o) {
      const n = Math.max(3, Math.round(o.n * (det ? 1 : 0.42))), seg = det ? (o.seg || 4) : 2, partes = [];
      for (let i = 0; i < n; i++) {
        const th = i / n * 6.2832 + r() * 1.3, rr = Math.sqrt(r()) * o.radio;
        const h = o.h * (0.5 + 0.65 * r()), w = o.w * (0.75 + 0.5 * r()) * (det ? 1 : 1.8);
        const cP = o.cP.clone().lerp(o.cB, r() * 0.35).multiplyScalar(0.9 + 0.2 * r());
        const cM = o.cS && r() < o.seco ? o.cS.clone().multiplyScalar(0.85 + 0.3 * r()) : null;
        partes.push(cinta({ base: [Math.cos(th) * rr, 0, Math.sin(th) * rr], th: th + (r() - 0.5) * 0.9, inc: o.inc * (0.3 + r()), curva: o.curva * (0.4 + 0.9 * r()) * (h / o.h), h, w, seg, cB: o.cB, cP, cM, pliegue: 0.4, plana: !det }));
      }
      const ne0 = (o.espigas || 0) * (det ? 1 : 0.35), ne = Math.floor(ne0) + (r() < ne0 % 1 ? 1 : 0);
      for (let i = 0; i < ne; i++) {
        const th = r() * 6.2832, h = o.h * (o.altoEspiga || 1.15) * (0.85 + 0.3 * r());
        const tallo = cinta({ base: [(r() - 0.5) * o.radio, 0, (r() - 0.5) * o.radio], th, inc: 0.08 + r() * 0.15, curva: 0.25 + r() * 0.3, h, w: 0.0035, seg: det ? 4 : 2, cB: o.cB, cP: o.cE || o.cP, pliegue: 0, plana: 1, forma: () => 1 });
        partes.push(tallo);
        const e = o.espiga || "panicula";
        let cab;
        if (e === "plumero") { cab = []; for (let k = 0; k < 5; k++) cab.push(cinta({ base: [0, -0.02 - k * 0.012, 0], th: k * 1.3, inc: 0.5 + k * 0.08, curva: 0.6, h: 0.05 + 0.01 * k, w: 0.012, seg: 2, cB: o.cE, cP: o.cE.clone().multiplyScalar(1.1), pliegue: 0 })); cab = unir(cab); }
        else { cab = new THREE.IcosahedronGeometry(1, det ? 1 : 0); cab.scale(o.anchoEspiga || 0.008, o.largoEspiga || 0.05, o.anchoEspiga || 0.008); cab.translate(0, (o.largoEspiga || 0.05) * 0.8, 0); K.pintar(cab, (q) => o.cE.clone().multiplyScalar(0.85 + 0.3 * Math.abs(Math.sin(q.y * 300)))); }
        partes.push(enPunta(cab, tallo.userData.punta, tallo.userData.tan));
      }
      return flexAltura(unir(partes), o.h, 1.6);
    }
    function silvestre(r, det, o) {           // flor silvestre: hojas basales + tallos con cabeza
      const partes = [];
      for (let i = 0; i < (det ? o.basales : Math.ceil(o.basales / 2)); i++) {
        const th = i / o.basales * 6.2832 + r();
        if (o.roseta) partes.push(hoja({ base: [0, 0.005, 0], th, elev: 0.25, caida: 0.35, L: o.roseta * (0.7 + 0.5 * r()), W: o.roseta * 0.28, seg: det ? 4 : 2, cB: o.cH.clone().multiplyScalar(0.8), cP: o.cH, copa: 0.3, alet: 0.4, forma: (u) => Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.05)) * (0.7 + 0.3 * Math.abs(Math.sin(u * 22))) }));
        else partes.push(cinta({ base: [0, 0, 0], th, inc: 0.4 + r() * 0.4, curva: 0.6, h: o.hHoja * (0.7 + 0.5 * r()), w: o.wHoja, seg: det ? 3 : 2, cB: o.cH.clone().multiplyScalar(0.75), cP: o.cH, pliegue: 0.5 }));
      }
      const nt = det ? o.tallos[0] + Math.floor(r() * (o.tallos[1] - o.tallos[0] + 1)) : o.tallos[0];
      for (let i = 0; i < nt; i++) {
        const th = r() * 6.2832, h = o.h * (0.65 + 0.4 * r());
        const t = cinta({ base: [(r() - 0.5) * (o.base || 0.03), 0, (r() - 0.5) * (o.base || 0.03)], th, inc: 0.05 + r() * (o.abre || 0.2), curva: o.curvaTallo == null ? 0.3 : o.curvaTallo, h, w: o.wTallo || 0.004, seg: det ? 4 : 2, cB: o.cT.clone().multiplyScalar(0.8), cP: o.cT, pliegue: 0, forma: () => 1 });
        partes.push(t);
        const capullo = o.capullo && r() < o.capullo;
        const cab = capullo ? K.pintar(new THREE.IcosahedronGeometry(0.008, 0).scale(1, 1.6, 1), o.cT) : cabeza(o.cabeza, i === 0 && o.c2 ? o.c2 : o.c, o.cC, r, o.esc);
        partes.push(enPunta(cab, t.userData.punta, t.userData.tan.clone().lerp(UP, o.mirarArriba == null ? 0.5 : o.mirarArriba), r() * 6));
      }
      return flexAltura(unir(partes), o.h, 1.3);
    }
    function arbustoMasas(r, det, o) {          // arbusto de masas redondeadas sobre ramas cortas
      const partes = [], n = det ? o.n : Math.max(2, Math.round(o.n / 2));
      for (let i = 0; i < 3; i++) { const th = i * 2.1 + r(); partes.push(tubo([V3(0, 0, 0), V3(Math.cos(th) * o.r * 0.3, o.h * 0.45, Math.sin(th) * o.r * 0.3)], (u) => 0.03 * (1 - 0.5 * u), 5, () => o.cT)); }
      partes.push(mover(bulto(o.r * 0.62, r, { c: o.c, c2: o.c2, det: det ? 2 : 1, sy: 0.85, base: -0.6 }), new THREE.Matrix4().makeTranslation(0, o.h - o.r * 0.6, 0)));
      for (let i = 0; i < n; i++) {
        const th = i / n * 6.2832 + r() * 0.6, rb = o.r * (0.38 + 0.15 * r()), d = o.r - rb * 0.9;
        partes.push(mover(bulto(rb, r, { c: o.c.clone().multiplyScalar(0.9 + 0.2 * r()), c2: o.c2, det: det ? 2 : 1, sy: 0.85, base: -0.5 }), new THREE.Matrix4().makeTranslation(Math.cos(th) * d, rb * 0.8 + r() * o.h * 0.15, Math.sin(th) * d)));
      }
      if (o.flores) for (let i = 0; i < (det ? 26 : 10); i++) {
        const a = r() * 6.2832, e = r() * 1.2, q = V3(Math.cos(a) * Math.cos(e) * o.r * 0.95, o.h * 0.5 + Math.sin(e) * o.h * 0.5, Math.sin(a) * Math.cos(e) * o.r * 0.95);
        partes.push(K.pintar(mover(new THREE.IcosahedronGeometry(0.025, 0), new THREE.Matrix4().makeTranslation(q.x, q.y, q.z)), o.flores[i % o.flores.length]));
      }
      return flexAltura(unir(partes), o.h, 1.5);
    }
    function ramaje(r, det, o) {                // matorral seco / brezo: ramitas que se abren desde la base
      const partes = [];
      const rama = (p0, dir, Lr, r0, nivel) => {
        const p1 = p0.clone().addScaledVector(dir, Lr);
        partes.push(tubo([p0, p0.clone().lerp(p1, 0.5).add(V3((r() - 0.5) * Lr * 0.15, 0, (r() - 0.5) * Lr * 0.15)), p1], (u) => r0 * (1 - 0.6 * u), 4, () => o.cR.clone().multiplyScalar(0.85 + 0.3 * r())));
        if (nivel < (det ? 2 : 1)) for (let k = 0; k < 2; k++) {
          const d2 = dir.clone().add(V3(r() - 0.5, r() * 0.5, r() - 0.5).multiplyScalar(1.2)).normalize();
          rama(p0.clone().lerp(p1, 0.5 + r() * 0.4), d2, Lr * 0.6, r0 * 0.6, nivel + 1);
        } else if (o.cH) for (let k = 0; k < (o.hojasPunta || 2); k++) {
          const g = new THREE.IcosahedronGeometry(o.tamHoja * (0.7 + 0.6 * r()), 0); g.scale(1, o.alargar || 1, 1);
          partes.push(K.pintar(mover(g, new THREE.Matrix4().makeTranslation(p1.x + (r() - 0.5) * 0.04, p1.y + k * 0.03, p1.z + (r() - 0.5) * 0.04)), (o.cF && r() < 0.5 ? o.cF : o.cH).clone().multiplyScalar(0.85 + 0.3 * r())));
        }
      };
      const n = det ? o.n : Math.ceil(o.n / 2);
      for (let i = 0; i < n; i++) { const th = i / n * 6.2832 + r(), sp = o.abre * (0.6 + 0.6 * r()); rama(V3((r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.06), V3(Math.cos(th) * sp, 1, Math.sin(th) * sp).normalize(), o.h * (0.5 + 0.3 * r()), o.r0 || 0.02, 0); }
      return flexAltura(unir(partes), o.h, 1.4);
    }
    function costillas(geo, n, verde, surco, amp) {   // cactus: surcos verticales y areolas claras
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + (amp || 0.07) * Math.cos(a * n); p.setX(i, x * k); p.setZ(i, z * k); }
      geo.computeVertexNormals(); K.soldar(geo, 1e4);
      return K.pintar(geo, (q) => { const a = Math.atan2(q.z, q.x), cr = 0.5 + 0.5 * Math.cos(a * n); const c = surco.clone().lerp(verde, cr); if (cr > 0.93 && Math.sin(q.y * 38) > 0.85) c.lerp(LOC("#efe2b0"), 0.7); return c; });
    }

    const P = {                                     // colores por especie (hex locales; el nocturno los atenúa)
      seco: L("#8a7442", "#e0c47c", "#c9a85a", "#efdca0"), duna: L("#66704a", "#b7b98e", "#d8d2a8"), tundra: L("#5a5636", "#a89868", "#8a5a3a"),
      amapola: L("#d8352b", "#2a1d1a"), margarita: L("#f6f4ee", "#f0b92a"), lavanda: L("#8b6fc9", "#8a9a7a"), diente: L("#f5cc2a", "#efeee4"),
      trebol: L("#4f8f3a", "#f0ecf0"), junco: L("#4f6e32", "#9aa86a", "#6b4a2a"), totora: L("#5f8040", "#aab272", "#5a3a22"),
      nenufar: L("#3f7a3a", "#6a9a4a", "#f6e9ef", "#e790b4", "#f2c84a"), musgo: L("#4a6a28", "#7a9a38"), liquen: L("#a9a77e", "#c8a04a"),
      hongo: L("#c0402c", "#9a6a42", "#efe8da", "#f6f0e4"), hiedra: L("#2f5a2a", "#4f7a3a"), bambu: L("#7a9a3a", "#a8b85a", "#5a7030", "#5a8a3a"),
      cana: L("#8aa04a", "#6a9a40", "#d8cfb0"), maiz: L("#6a9a3a", "#8ab050", "#d9c87a", "#c8a85a"), trigo: est === "primavera" ? L("#7fa04a", "#a8b85a") : L("#c9a44e", "#e6cc7a"),
      girasol: L("#f2b62a", "#4a2e1a", "#5f8a3a"), vid: L("#5a8a3a", "#7aa04a", "#4a2a5a", "#8a6a4a"), lechuga: L("#9ac85a", "#5f9a3e"),
      seco_r: L("#7a6a58", "#8a8a52"), brezo: L("#5a6038", "#7a7848", "#b86aa8", "#d88ac0"), cactus: L("#5c8a4c", "#3f6a3a"), paletas: L("#6a9a4a", "#4a7a3a", "#c8402a"),
      barril: L("#5a8a48", "#3c6a36", "#f0c040"), agave: L("#7a9e90", "#5a7a6e", "#c9b86a"), suculenta: L("#8ab09a", "#c87a8a"), yuca: L("#6a8a4a", "#7a6a52", "#a89a6a"),
      rodadora: L("#b89a6a", "#9a7a50"), banano: L("#4f9a3a", "#7ab04a", "#7a9a4a", "#a89a5a"), monstera: L("#2f6a2a", "#4f8a3a"), liana: L("#5a4a32", "#3f7a32"),
      mangle: L("#6a5a48", "#3f6a32", "#56783a"), alga: L("#5f6a28", "#9a8a3a"), coral: L("#e8705a", "#f0a04a", "#c85a9a", "#e8d0b0"), roca: L("#8e8f8c", "#7b7d7c", "#a19e97"),
    };
    const verdes = (k) => (COLOR ? [COLOR.clone().multiplyScalar(0.62), COLOR] : [CES[k % CES.length].clone().multiplyScalar(0.55), CES[(k + 1) % CES.length].clone().lerp(LOC("#d8e07a"), 0.18)]);

    // ficha de cada especie: alto (m), dens (por m²), amp/frec del viento, ola (las ondas que viajan por el campo),
    // raiz (se funde con el suelo en la base), doble (caras dobles), sigue (cuánto sigue la normal del suelo), grande
    // (visible más lejos), agua [min, max] de profundidad, sobreAgua (flota), radio (huella para no pisar a otras)
    const ESP = {
      pasto_corto: { alto: 0.09, dens: 42, amp: 7, frec: 1.0, ola: 0.5, raiz: 1, doble: 1, sigue: 0.8, radio: 0.05, var: 3, gen: (r, d) => { const [cB, cP] = verdes(0); return mataPasto(r, d, { n: 20, h: 0.09, w: 0.009, inc: 0.3, curva: 0.4, radio: 0.08, cB, cP, cS: LOC("#c9c27a"), seco: 0.08 }); } },
      pasto_medio: { alto: 0.32, dens: 14, amp: 12, frec: 0.8, ola: 0.8, raiz: 1, doble: 1, sigue: 0.6, radio: 0.07, var: 3, gen: (r, d) => { const [cB, cP] = verdes(1); return mataPasto(r, d, { n: 15, h: 0.32, w: 0.011, inc: 0.3, curva: 0.75, radio: 0.1, cB, cP, cS: LOC("#c9be78"), seco: 0.12 }); } },
      pasto_alto: { alto: 0.85, dens: 6, amp: 15, frec: 0.55, ola: 1, raiz: 1, doble: 1, sigue: 0.45, radio: 0.1, var: 3, gen: (r, d) => { const [cB, cP] = verdes(2); return mataPasto(r, d, { n: 17, h: 0.85, w: 0.015, inc: 0.22, curva: 1.0, radio: 0.14, cB, cP, cS: LOC("#cdbd78"), seco: 0.18, espigas: 0.7, cE: cP.clone().lerp(LOC("#d8cf98"), 0.6), largoEspiga: 0.05, anchoEspiga: 0.006 }); } },
      pasto_seco: { alto: 0.8, dens: 5, amp: 15, frec: 0.5, ola: 1, raiz: 1, doble: 1, sigue: 0.45, radio: 0.1, var: 3, gen: (r, d) => { const c = P.seco; return mataPasto(r, d, { n: 16, h: 0.8, w: 0.009, inc: 0.25, curva: 1.15, radio: 0.13, cB: c[0], cP: c[1], cS: c[3], seco: 0.35, espigas: 2.2, cE: c[2], espiga: "plumero" }); } },
      pasto_espigas: { alto: 0.55, dens: 6, amp: 13, frec: 0.6, ola: 1, raiz: 1, doble: 1, sigue: 0.5, radio: 0.08, var: 3, gen: (r, d) => { const [cB, cP] = verdes(0); return mataPasto(r, d, { n: 10, h: 0.42, w: 0.01, inc: 0.3, curva: 0.8, radio: 0.1, cB, cP, espigas: 3.5, altoEspiga: 1.5, cE: LOC("#c2b26a"), largoEspiga: 0.075, anchoEspiga: 0.011 }); } },
      pasto_mata: { alto: 0.55, dens: 1.2, amp: 9, frec: 0.6, ola: 0.6, raiz: 1, doble: 1, sigue: 0.4, radio: 0.2, var: 3, gen: (r, d) => { const c = est === "verano" || est === "otono" ? [P.seco[0], P.seco[2]] : verdes(1); return mataPasto(r, d, { n: 38, h: 0.55, w: 0.008, inc: 0.35, curva: 1.4, radio: 0.09, cB: c[0], cP: c[1], cS: P.seco[3], seco: 0.4 }); } },
      pasto_duna: { alto: 0.75, dens: 1.2, amp: 13, frec: 0.7, ola: 0.8, raiz: 1, doble: 1, sigue: 0.3, radio: 0.15, var: 3, gen: (r, d) => { const c = P.duna; return mataPasto(r, d, { n: 22, h: 0.75, w: 0.006, inc: 0.2, curva: 0.9, radio: 0.12, cB: c[0], cP: c[1], cS: c[2], seco: 0.3, espigas: 0.6, cE: c[2], largoEspiga: 0.09, anchoEspiga: 0.006 }); } },
      pasto_tundra: { alto: 0.2, dens: 5, amp: 8, frec: 0.9, ola: 0.5, raiz: 1, doble: 1, sigue: 0.7, radio: 0.06, var: 3, gen: (r, d) => { const c = P.tundra; return mataPasto(r, d, { n: 11, h: 0.2, w: 0.007, inc: 0.35, curva: 0.6, radio: 0.08, cB: c[0], cP: c[1], cS: c[2], seco: 0.35 }); } },
      amapola: { alto: 0.5, dens: 0.15, amp: 13, frec: 0.7, ola: 1, raiz: 0.6, doble: 1, sigue: 0.3, radio: 0.06, gen: (r, d) => silvestre(r, d, { basales: 5, hHoja: 0.14, wHoja: 0.016, tallos: [1, 3], h: 0.5, wTallo: 0.0035, cabeza: "copa", c: P.amapola[0], cC: P.amapola[1], cH: CES[0].clone().multiplyScalar(0.85), cT: CES[1 % CES.length].clone().multiplyScalar(0.8), capullo: 0.25, mirarArriba: 0.6 }) },
      margarita: { alto: 0.35, dens: 0.2, amp: 11, frec: 0.8, ola: 1, raiz: 0.6, doble: 1, sigue: 0.3, radio: 0.05, gen: (r, d) => silvestre(r, d, { basales: 6, roseta: 0.06, tallos: [2, 4], h: 0.33, cabeza: "radial", c: P.margarita[0], cC: P.margarita[1], cH: CES[0].clone().multiplyScalar(0.8), cT: CES[0].clone().multiplyScalar(0.75), capullo: 0.15, mirarArriba: 0.75 }) },
      lavanda: { alto: 0.55, dens: 0.1, amp: 9, frec: 0.8, ola: 1, raiz: 0.5, doble: 1, sigue: 0.2, radio: 0.2, gen: (r, d) => { const partes = [silvestre(r, d, { basales: 16, hHoja: 0.2, wHoja: 0.006, tallos: [d ? 26 : 10, d ? 34 : 12], h: 0.55, wTallo: 0.0035, curvaTallo: 0.2, abre: 0.65, base: 0.12, cabeza: "espiga_lavanda", c: P.lavanda[0], cC: P.lavanda[0], cH: P.lavanda[1], cT: P.lavanda[1], mirarArriba: 0.9 })]; return flexAltura(unir(partes), 0.55, 1.3); } },
      diente_leon: { alto: 0.25, dens: 0.12, amp: 9, frec: 0.8, ola: 0.8, raiz: 0.6, doble: 1, sigue: 0.6, radio: 0.08, gen: (r, d) => silvestre(r, d, { basales: 7, roseta: 0.11, tallos: [1, 2], h: 0.24, wTallo: 0.004, curvaTallo: 0.2, cabeza: "pompon", c: P.diente[0], c2: r() < 0.35 ? P.diente[1] : null, cC: P.diente[0], cH: CES[0].clone().multiplyScalar(0.8), cT: LOC("#8aa860"), mirarArriba: 0.8 }) },
      trebol: { alto: 0.08, dens: 0.6, amp: 4, frec: 1.0, ola: 0.4, raiz: 0.6, doble: 1, sigue: 0.9, radio: 0.15, gen: (r, d) => {
        const partes = [], c = P.trebol[0], n = d ? 14 : 6;
        for (let i = 0; i < n; i++) {
          const a = r() * 6.2832, rr = Math.sqrt(r()) * 0.12, h = 0.04 + r() * 0.05;
          const t = cinta({ base: [Math.cos(a) * rr, 0, Math.sin(a) * rr], th: r() * 6.28, inc: 0.2, curva: 0.3, h, w: 0.002, seg: 2, cB: c.clone().multiplyScalar(0.7), cP: c, pliegue: 0, forma: () => 1 });
          partes.push(t);
          const f = []; for (let k = 0; k < 3; k++) f.push(hoja({ base: [0, 0, 0], th: k * 2.094 + r() * 0.2, elev: 0.15, caida: 0.2, L: 0.014, W: 0.016, seg: 2, cB: c.clone().multiplyScalar(0.85), cP: c.clone().lerp(LOC("#bfe08a"), 0.25), copa: 0.4, alet: 0.4, forma: (u) => Math.sqrt(Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.85))) }));
          partes.push(mover(unir(f), new THREE.Matrix4().makeTranslation(t.userData.punta.x, t.userData.punta.y, t.userData.punta.z)));
        }
        if (r() < 0.5) { const t = cinta({ base: [0, 0, 0], th: r() * 6.28, inc: 0.1, curva: 0.2, h: 0.11, w: 0.002, seg: 2, cB: c, cP: c, pliegue: 0, forma: () => 1 }); partes.push(t, K.pintar(mover(new THREE.IcosahedronGeometry(0.01, 1), new THREE.Matrix4().makeTranslation(t.userData.punta.x, t.userData.punta.y + 0.006, t.userData.punta.z)), P.trebol[1])); }
        return flexAltura(unir(partes), 0.1, 1.2);
      } },
      helecho: { alto: 0.7, dens: 0.4, amp: 5, frec: 0.5, ola: 0.5, raiz: 0.5, doble: 1, sigue: 0.4, radio: 0.4, gen: (r, d) => {
        const partes = [], nF = d ? 7 + Math.floor(r() * 3) : 5, cB = FOLV[1 % FOLV.length].clone().multiplyScalar(0.6), cP = FOLV[2 % FOLV.length].clone().multiplyScalar(0.95);
        for (let i = 0; i < nF; i++) {
          const th = i / nF * 6.2832 + r() * 0.5, Lf = 0.7 + r() * 0.4, elev = 1.0 - r() * 0.35, caida = 1.2 + r() * 0.5;
          if (!d) { partes.push(hoja({ base: [0, 0, 0], th, elev, caida, L: Lf, W: 0.26, seg: 5, cB, cP, copa: -0.2, alet: 0.6, forma: (u) => Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.9)) * (0.75 + 0.25 * Math.abs(Math.sin(u * 30))) })); continue; }
          const ra = cinta({ base: [0, 0, 0], th, inc: 1.5708 - elev, curva: caida, h: Lf, w: 0.009, seg: 11, cB, cP: cB, pliegue: 0, forma: (u) => 1 - 0.6 * u });
          partes.push(ra);
          const pts = ra.userData.puntos, tans = ra.userData.tans;
          for (let k = 1; k < pts.length - 1; k++) for (const s of [-1, 1]) {
            const u = k / (pts.length - 1), tn = tans[k], lat = V3(-Math.sin(th), 0, Math.cos(th)).multiplyScalar(s);
            const dir = lat.clone().multiplyScalar(0.85).addScaledVector(tn, 0.5).normalize();
            const thp = Math.atan2(dir.z, dir.x), lp = 0.21 * Math.sin(Math.PI * Math.min(1, 0.12 + u)) * (1.15 - u * 0.45);
            partes.push(hoja({ base: [pts[k].x, pts[k].y, pts[k].z], th: thp, elev: Math.asin(clamp(dir.y, -1, 1)) - 0.15, caida: 0.55, L: lp, W: lp * 0.42, seg: 3, cB: cB.clone().lerp(cP, u), cP: cP.clone().multiplyScalar(0.92 + 0.16 * r()), copa: 0.3, alet: 0.7,
              forma: (v) => Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.9)) * (0.75 + 0.25 * Math.abs(Math.sin(v * 14))) }));
          }
        }
        return flexAltura(unir(partes), 0.7, 1.3);
      } },
      junco: { alto: 1.1, dens: 0.8, amp: 9, frec: 0.5, ola: 0.9, raiz: 0.5, doble: 1, sigue: 0.2, radio: 0.12, agua: [0, 0.35], gen: (r, d) => {
        const partes = [], c = P.junco, n = d ? 26 : 10;
        for (let i = 0; i < n; i++) {
          const a = r() * 6.2832, rr = Math.sqrt(r()) * 0.1, h = 1.1 * (0.6 + 0.5 * r());
          const t = cinta({ base: [Math.cos(a) * rr, 0, Math.sin(a) * rr], th: a, inc: 0.04 + r() * 0.16, curva: 0.15 + r() * 0.3, h, w: 0.009, seg: d ? 4 : 2, cB: c[0], cP: c[1].clone().multiplyScalar(0.9 + 0.2 * r()), pliegue: 0.6, forma: (u) => 1 - 0.85 * u * u });
          partes.push(t);
          if (r() < 0.25) { const q = t.userData.puntos[Math.max(1, t.userData.puntos.length - 2)]; partes.push(K.pintar(mover(new THREE.IcosahedronGeometry(0.018, 0).scale(1, 1.6, 1), new THREE.Matrix4().makeTranslation(q.x + 0.012, q.y, q.z)), c[2])); }
        }
        return flexAltura(unir(partes), 1.1, 1.5);
      } },
      totora: { alto: 1.9, dens: 0.4, amp: 7, frec: 0.4, ola: 0.9, raiz: 0.5, doble: 1, sigue: 0.15, radio: 0.2, agua: [0, 0.6], gen: (r, d) => {
        const partes = [], c = P.totora;
        for (let i = 0; i < (d ? 9 : 5); i++) partes.push(cinta({ base: [(r() - 0.5) * 0.1, 0, (r() - 0.5) * 0.1], th: r() * 6.28, inc: 0.05 + r() * 0.12, curva: 0.25 + r() * 0.5, h: 1.9 * (0.65 + 0.4 * r()), w: 0.024, seg: d ? 6 : 3, cB: c[0], cP: c[1], pliegue: 0.25, forma: (u) => 1 - 0.8 * Math.pow(u, 3) }));
        for (let i = 0; i < 1 + Math.floor(r() * 3); i++) {
          const h = 1.5 + r() * 0.4, t = cinta({ base: [(r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.08], th: r() * 6.28, inc: 0.03, curva: 0.08, h, w: 0.008, seg: 3, cB: c[0], cP: c[1], pliegue: 0, forma: () => 1 });
          partes.push(t);
          const pu = new THREE.CylinderGeometry(0.022, 0.022, 0.2, d ? 8 : 5, 1); pu.translate(0, -0.12, 0);
          const pc = new THREE.CylinderGeometry(0.0035, 0.0035, 0.14, 3, 1); pc.translate(0, 0.05, 0);
          partes.push(enPunta(K.pintar(unir([pu, pc]), (q) => (q.y > -0.015 ? c[1] : c[2].clone().multiplyScalar(0.9 + 0.2 * Math.sin(q.y * 90)))), t.userData.punta, t.userData.tan));
        }
        return flexAltura(unir(partes), 1.9, 1.5);
      } },
      nenufar: { alto: 0.03, dens: 0.3, amp: 0, frec: 0.3, ola: 0, raiz: 0, doble: 1, sigue: 0, radio: 0.35, sobreAgua: true, agua: [0.15, 3], gen: (r, d) => {
        const partes = [], c = P.nenufar;
        for (let i = 0; i < (d ? 3 + Math.floor(r() * 3) : 2); i++) {
          const R = 0.11 + r() * 0.1, a = r() * 6.28, dd = i ? 0.12 + r() * 0.2 : 0, corte = r() * 6.28;
          const g = new THREE.CircleGeometry(R, d ? 20 : 10, corte + 0.25, 6.2832 - 0.5); g.rotateX(-Math.PI / 2); g.translate(Math.cos(a) * dd, 0.006 + i * 0.001, Math.sin(a) * dd);
          const cc = c[0].clone().lerp(c[1], r());
          partes.push(K.pintar(g.toNonIndexed(), (q) => cc.clone().multiplyScalar(0.85 + 0.2 * Math.sin(Math.atan2(q.z, q.x) * 9) * 0.5)));
        }
        if (r() < 0.6) {
          const fl = [];
          for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) fl.push(hoja({ base: [0, 0.01, 0], th: (i + k * 0.5) * 0.785, elev: 0.5 + k * 0.45, caida: 0.2, L: 0.05 - k * 0.012, W: 0.022, seg: 3, copa: 0.6, cB: c[2], cP: c[3].clone().lerp(c[2], k * 0.5), alet: 0 }));
          fl.push(K.pintar(mover(new THREE.IcosahedronGeometry(0.012, 1), new THREE.Matrix4().makeTranslation(0, 0.02, 0)), c[4]));
          partes.push(mover(unir(fl), new THREE.Matrix4().makeTranslation(0.04, 0, 0.03)));
        }
        return flexAltura(unir(partes), 1, 1, () => 0);
      } },
      musgo: { alto: 0.12, dens: 0.3, amp: 0, frec: 0.5, ola: 0, raiz: 0.8, sigue: 1, radio: 0.3, gen: (r, d) => {
        const partes = [], c = plano ? P.musgo : P.musgo;
        for (let i = 0; i < (d ? 4 : 2); i++) { const a = r() * 6.28, dd = i ? 0.12 + r() * 0.15 : 0, R = 0.12 + r() * 0.12; partes.push(mover(bulto(R, r, { c: c[0], c2: c[1], det: d ? 2 : 1, sy: 0.35, base: 0, rugoso: 0.2 }), new THREE.Matrix4().makeTranslation(Math.cos(a) * dd, -0.01, Math.sin(a) * dd))); }
        return flexAltura(unir(partes), 1, 1, () => 0);
      } },
      hojarasca: { alto: 0.03, dens: 0.3, amp: 0, frec: 0.5, ola: 0, raiz: 0.3, doble: 1, sigue: 1, radio: 0.4, gen: (r, d) => {
        const partes = [], cs = (est === "otono" ? OTO : OTO.map((c) => c.clone().lerp(LOC("#7a5a3a"), 0.55))).concat([LOC("#8a6a42"), LOC("#6a5034")]);
        for (let i = 0; i < (d ? 40 : 14); i++) {
          const a = r() * 6.28, rr = Math.sqrt(r()) * 0.55, c = cs[Math.floor(r() * cs.length)].clone().multiplyScalar(0.9 + 0.3 * r());
          partes.push(hoja({ base: [Math.cos(a) * rr, 0.006 + r() * 0.012, Math.sin(a) * rr], th: r() * 6.28, elev: (r() - 0.5) * 0.3, caida: -0.3 + r() * 0.5, L: 0.07 + r() * 0.05, W: 0.05, seg: 2, copa: 0.6 * (r() - 0.3), cB: c.clone().multiplyScalar(0.8), cP: c, alet: 0 }));
        }
        return flexAltura(unir(partes), 1, 1, () => 0);
      } },
      hongo: { alto: 0.1, dens: 0.05, amp: 0, frec: 0.5, ola: 0, raiz: 0.4, sigue: 0.5, radio: 0.08, gen: (r, d) => {
        const partes = [], c = P.hongo, rojo = r() < 0.5, lados = d ? 14 : 8;
        for (let i = 0; i < (d ? 2 + Math.floor(r() * 3) : 2); i++) {
          const a = r() * 6.28, dd = i ? 0.03 + r() * 0.06 : 0, h = 0.05 + r() * 0.07, R = h * (0.45 + r() * 0.25);
          const pie = torno([[0.001, -0.01], [R * 0.3, -0.01], [R * 0.24, h * 0.6], [R * 0.2, h], [0.001, h]], lados, c[2]);
          const cs = rojo ? c[0] : c[1];
          const som = torno([[0.001, h * 0.95], [R * 0.55, h * 0.97], [R, h * 0.9], [R * 0.95, h * 1.05], [R * 0.6, h * 1.32], [0.001, h * 1.42]], lados, (q) => {
            const top = q.y > h * 1.0, pinta = rojo && top && Math.sin(q.x * 160) * Math.sin(q.z * 150) > 0.72;
            return top ? (pinta ? c[3] : cs.clone().multiplyScalar(0.85 + 0.25 * (q.y - h) / (h * 0.42))) : c[2].clone().multiplyScalar(0.85);
          });
          const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25)).setPosition(Math.cos(a) * dd, 0, Math.sin(a) * dd);
          partes.push(mover(pie, m), mover(som, m));
        }
        return flexAltura(unir(partes), 1, 1, () => 0);
      } },
      hiedra: { alto: 2, dens: 0, amp: 1.5, frec: 0.8, ola: 0, raiz: 0, doble: 1, sigue: 0, radio: 0.1, gen: (r, d, o) => {
        // trepa por el plano vertical z = 0 (la pared queda detrás, en -z), de 0 a «alto», ancho «ancho»
        const W = (o && o.ancho) || 1.2, H = (o && o.alto) || 2, partes = [], c = P.hiedra, cT = TRO[1 % TRO.length];
        const tallos = Math.max(3, Math.round(W * 3.2));
        const trepar = (x, y, techo, grosor, nivel) => {
          const pts = [V3(x, y, 0.015)];
          while (y < techo) { y += 0.09; x = clamp(x + (r() - 0.5) * 0.11, -W / 2, W / 2); pts.push(V3(x, y, 0.015)); }
          if (pts.length < 2) return;
          partes.push(tubo(pts, (u) => grosor * (1 - 0.6 * u), 4, () => cT));
          for (let k = 1; k < pts.length; k++) {
            for (let s2 = 0; s2 < (d ? 3 : 1); s2++) {
              const q = pts[k], sz = 0.05 + r() * 0.035, cc = c[0].clone().lerp(c[1], r()).multiplyScalar(0.85 + 0.3 * r());
              const g = hoja({ base: [0, 0, 0], th: Math.PI / 2, elev: 0, caida: 0.25, L: sz, W: sz * 1.15, seg: 3, copa: 0.35, cB: cc.clone().multiplyScalar(0.8), cP: cc, alet: 0.5, forma: (u) => Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)) * (0.8 + 0.2 * Math.cos(u * 12)) });
              g.rotateX(Math.PI / 2 - 0.35); g.rotateZ((r() - 0.5) * 1.6);
              partes.push(mover(g, new THREE.Matrix4().makeTranslation(q.x + (r() - 0.5) * 0.1, q.y + (r() - 0.5) * 0.06, 0.025 + r() * 0.04)));
            }
            if (nivel < 1 && r() < 0.12) trepar(pts[k].x, pts[k].y, Math.min(H, pts[k].y + 0.4 + r() * 0.8), grosor * 0.6, nivel + 1);
          }
        };
        for (let i = 0; i < tallos; i++) trepar((i + 0.5) / tallos * W - W / 2 + (r() - 0.5) * 0.15, 0, H * (0.55 + 0.45 * r()), 0.009, 0);
        return flexAltura(unir(partes), H, 1, () => 0.15);
      } },
      bambu: { alto: 7, dens: 0.08, amp: 3, frec: 0.3, ola: 0.5, raiz: 0, doble: 1, sigue: 0, radio: 0.5, grande: 1, sombra: 1, gen: (r, d) => {
        const partes = [], c = P.bambu, n = d ? 6 + Math.floor(r() * 4) : 4;
        for (let i = 0; i < n; i++) {
          const a = r() * 6.28, dd = Math.sqrt(r()) * 0.35, h = 7 * (0.65 + 0.45 * r()), inc = 0.03 + r() * 0.08, R0 = 0.035 + r() * 0.02;
          const base = V3(Math.cos(a) * dd, 0, Math.sin(a) * dd), dir = V3(Math.cos(a) * Math.sin(inc), Math.cos(inc), Math.sin(a) * Math.sin(inc));
          const pts = []; for (let k = 0; k <= 8; k++) { const u = k / 8; pts.push(base.clone().addScaledVector(dir, h * u).add(V3(Math.cos(a) * u * u * h * 0.06, 0, Math.sin(a) * u * u * h * 0.06))); }
          partes.push(tubo(pts, (u) => R0 * (1 - 0.45 * u), d ? 7 : 5, (u) => { const nudo = Math.abs(Math.sin(u * h * Math.PI / 0.45)) < 0.12; return nudo ? c[2] : c[0].clone().lerp(c[1], u); }, true));
          for (let k = 4; k < 8; k++) for (let s = 0; s < (d ? 3 : 1); s++) {
            const q = pts[k], th = r() * 6.28;
            for (let j = 0; j < (d ? 4 : 2); j++) partes.push(cinta({ base: [q.x, q.y, q.z], th: th + j * 0.4, inc: 1.0 + r() * 0.4, curva: 0.5, h: 0.22 + r() * 0.08, w: 0.028, seg: 2, cB: c[3].clone().multiplyScalar(0.8), cP: c[3], pliegue: 0.3, alet: 1, forma: (u) => Math.sin(Math.PI * Math.min(1, 0.2 + u * 0.8)) }));
          }
        }
        return flexAltura(unir(partes), 7, 2);
      } },
      cana: { alto: 3, dens: 0.3, amp: 6, frec: 0.45, ola: 0.8, raiz: 0, doble: 1, sigue: 0, radio: 0.3, grande: 1, gen: (r, d) => {
        const partes = [], c = P.cana, n = d ? 8 : 4;
        for (let i = 0; i < n; i++) {
          const a = r() * 6.28, dd = Math.sqrt(r()) * 0.2, h = 3 * (0.7 + 0.4 * r());
          const t = cinta({ base: [Math.cos(a) * dd, 0, Math.sin(a) * dd], th: a, inc: 0.04 + r() * 0.06, curva: 0.12, h, w: 0.026, seg: d ? 6 : 3, cB: c[0].clone().multiplyScalar(0.8), cP: c[0], pliegue: 1, forma: () => 1 });
          partes.push(t);
          const pts = t.userData.puntos;
          for (let k = 1; k < pts.length; k++) partes.push(cinta({ base: [pts[k].x, pts[k].y, pts[k].z], th: r() * 6.28, inc: 0.6 + r() * 0.4, curva: 1.4, h: 0.9 + r() * 0.5, w: 0.04, seg: d ? 4 : 2, cB: c[1].clone().multiplyScalar(0.85), cP: c[1].clone().lerp(LOC("#c8c27a"), 0.3), pliegue: 0.3, alet: 1 }));
          if (r() < 0.5) for (let k = 0; k < 6; k++) partes.push(cinta({ base: [pts[pts.length - 1].x, pts[pts.length - 1].y - 0.05, pts[pts.length - 1].z], th: k, inc: 0.15 + k * 0.05, curva: 0.6, h: 0.35, w: 0.03, seg: 2, cB: c[2], cP: c[2], pliegue: 0, alet: 1 }));
        }
        return flexAltura(unir(partes), 3, 1.6);
      } },
      maiz: { alto: 2.2, dens: 3, amp: 5, frec: 0.5, ola: 0.9, raiz: 0, doble: 1, sigue: 0, radio: 0.3, gen: (r, d) => {
        const partes = [], c = P.maiz, h = 2.2 * (0.85 + 0.3 * r());
        const t = cinta({ base: [0, 0, 0], th: r() * 6.28, inc: 0.02, curva: 0.06, h, w: 0.035, seg: d ? 6 : 3, cB: c[0].clone().multiplyScalar(0.85), cP: c[0], pliegue: 1.1, forma: (u) => 1 - 0.5 * u });
        partes.push(t);
        const pts = t.userData.puntos;
        for (let k = 1; k < pts.length - 1; k++) partes.push(hoja({ base: [pts[k].x, pts[k].y, pts[k].z], th: k * 2.6 + r() * 0.5, elev: 0.75, caida: 1.9, L: 0.85 - k * 0.05, W: 0.085, seg: d ? 6 : 3, copa: 0.5, cB: c[0], cP: c[1], alet: 0.8, ondas: 0.04, forma: (u) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.9)), 0.7) }));
        const m = pts[Math.floor(pts.length / 2)];
        const maz = new THREE.IcosahedronGeometry(1, 1); maz.scale(0.04, 0.12, 0.04); maz.rotateZ(0.4); maz.translate(m.x + 0.05, m.y, m.z);
        partes.push(K.pintar(maz, (q) => c[0].clone().lerp(c[2], 0.5 + 0.5 * Math.sin(q.y * 40))));
        for (let k = 0; k < 7; k++) partes.push(cinta({ base: [pts[pts.length - 1].x, pts[pts.length - 1].y, pts[pts.length - 1].z], th: k * 0.9, inc: 0.35 + r() * 0.4, curva: 0.6, h: 0.3, w: 0.008, seg: 2, cB: c[3], cP: c[3], pliegue: 0, forma: () => 1 }));
        return flexAltura(unir(partes), h, 1.6);
      } },
      trigo: { alto: 0.9, dens: 7, amp: 11, frec: 0.55, ola: 1, raiz: 0.3, doble: 1, sigue: 0.2, radio: 0.08, var: 3, gen: (r, d) => {
        const partes = [], c = P.trigo;
        for (let i = 0; i < (d ? 7 : 4); i++) {
          const h = 0.9 * (0.85 + 0.25 * r()), t = cinta({ base: [(r() - 0.5) * 0.06, 0, (r() - 0.5) * 0.06], th: r() * 6.28, inc: 0.03 + r() * 0.1, curva: 0.15 + r() * 0.2, h, w: 0.004, seg: d ? 4 : 2, cB: c[0].clone().multiplyScalar(0.85), cP: c[0], pliegue: 0, forma: () => 1 });
          partes.push(t);
          const e = []; for (let k = 0; k < 8; k++) { const g = new THREE.IcosahedronGeometry(0.0065, 0); g.scale(1, 1.5, 0.75); g.translate((k % 2 ? 1 : -1) * 0.004, k * 0.0095, 0); e.push(K.pintar(g, c[1].clone().multiplyScalar(0.9 + 0.15 * (k % 2)))); }
          if (d) for (let k = 0; k < 6; k++) e.push(cinta({ base: [(k % 2 ? 1 : -1) * 0.004, k * 0.012, 0], th: k % 2 ? 0 : Math.PI, inc: 0.25, curva: 0.1, h: 0.06, w: 0.0015, seg: 1, cB: c[1], cP: c[1], pliegue: 0, forma: () => 1 }));
          partes.push(enPunta(unir(e), t.userData.punta, t.userData.tan));
          if (i < 3) partes.push(cinta({ base: [0, 0.05, 0], th: r() * 6.28, inc: 0.5, curva: 0.9, h: 0.3, w: 0.012, seg: 2, cB: c[0], cP: c[0], pliegue: 0.4, alet: 1 }));
        }
        return flexAltura(unir(partes), 0.9, 1.6);
      } },
      girasol: { alto: 2, dens: 2, alinear: 1, amp: 3, frec: 0.4, ola: 0.6, raiz: 0, doble: 1, sigue: 0, radio: 0.25, gen: (r, d) => {
        const partes = [], c = P.girasol, h = 1.8 * (0.85 + 0.3 * r());
        const pts = []; for (let k = 0; k <= 6; k++) pts.push(V3(0, h * k / 6, Math.pow(k / 6, 3) * 0.12));
        partes.push(tubo(pts, (u) => 0.022 * (1 - 0.4 * u), d ? 7 : 5, () => c[2]));
        for (let k = 1; k < 6; k++) partes.push(hoja({ base: [pts[k].x, pts[k].y, pts[k].z], th: k * 2.4, elev: 0.3, caida: 0.9, L: 0.3 - k * 0.025, W: 0.24 - k * 0.02, seg: d ? 5 : 3, copa: 0.35, cB: c[2], cP: c[2].clone().lerp(LOC("#8ab050"), 0.3), alet: 0.6, forma: (u) => Math.sin(Math.PI * Math.min(1, 0.25 + u * 0.75)) }));
        partes.push(enPunta(cabeza("girasol", c[0], c[1], r, 1.3), pts[6], V3(0, 0.35, 1)));
        return flexAltura(unir(partes), h, 2);
      } },
      vid: { alto: 1.6, dens: 1.2, alinear: 1, amp: 1.5, frec: 0.6, ola: 0.3, raiz: 0, doble: 1, sigue: 0, radio: 0.3, gen: (r, d) => {
        // cepa en espaldera: tronco retorcido, poste, alambre y follaje a lo largo de x (±0,6 m), racimos colgando
        const partes = [], c = P.vid, cT = TRO[0];
        partes.push(tubo([V3(0, 0, 0), V3(0.03, 0.35, 0.01), V3(-0.02, 0.7, -0.01), V3(0, 0.95, 0)], (u) => 0.045 * (1 - 0.35 * u), 6, () => cT));
        partes.push(tubo([V3(-0.6, 0.95, 0), V3(0, 0.98, 0), V3(0.6, 0.95, 0)], 0.018, 5, () => cT));
        if (r() < 0.5) partes.push(K.pintar(mover(new THREE.BoxGeometry(0.06, 1.7, 0.06), new THREE.Matrix4().makeTranslation(0.62, 0.85, 0)).toNonIndexed(), c[3]));
        partes.push(tubo([V3(-0.62, 1.3, 0), V3(0.62, 1.3, 0)], 0.003, 3, () => LOC("#9a9a96")));
        for (let i = 0; i < (d ? 70 : 24); i++) {
          const x = (r() - 0.5) * 1.3, y = 0.95 + r() * 0.65, z = (r() - 0.5) * 0.3, cc = c[0].clone().lerp(c[1], r()).multiplyScalar(0.85 + 0.25 * r()), sz = 0.1 + r() * 0.06;
          const g = hoja({ base: [0, 0, 0], th: r() * 6.28, elev: 0.4 + r() * 0.6, caida: 0.6, L: sz, W: sz * 1.2, seg: 3, copa: 0.3, cB: cc.clone().multiplyScalar(0.8), cP: cc, alet: 0.5, forma: (u) => Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)) * (0.75 + 0.25 * Math.abs(Math.cos(u * 9))) });
          partes.push(mover(g, new THREE.Matrix4().makeTranslation(x, y, z)));
        }
        for (let i = 0; i < (d ? 4 : 2); i++) {
          const x = (r() - 0.5) * 1.0, y = 0.95;
          for (let k = 0; k < (d ? 16 : 6); k++) { const e = k / 16; partes.push(K.pintar(mover(new THREE.IcosahedronGeometry(0.011, d ? 1 : 0), new THREE.Matrix4().makeTranslation(x + (r() - 0.5) * 0.06 * (1 - e), y - e * 0.14, (r() - 0.5) * 0.06 * (1 - e) + 0.08)), c[2].clone().multiplyScalar(0.85 + 0.3 * r()))); }
        }
        return flexAltura(unir(partes), 1.6, 1, (x, y) => (y > 0.98 ? 0.3 : 0));
      } },
      lechuga: { alto: 0.2, dens: 4, amp: 1, frec: 1, ola: 0.2, raiz: 0.4, doble: 1, sigue: 0.6, radio: 0.15, gen: (r, d) => {
        const partes = [], c = P.lechuga;
        for (let k = 0; k < 3; k++) for (let i = 0; i < (d ? 6 : 4); i++) partes.push(hoja({ base: [0, 0.01, 0], th: i / 6 * 6.28 + k * 0.5 + r() * 0.3, elev: 1.25 - k * 0.35, caida: 0.6 + k * 0.4, L: 0.1 + k * 0.035, W: 0.12 + k * 0.03, seg: d ? 4 : 2, copa: 0.9, ondas: 0.12, cB: c[0].clone().lerp(c[1], 0.3), cP: k ? c[1] : c[0], alet: 0.2, forma: (u) => Math.sqrt(Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.85))) }));
        return flexAltura(unir(partes), 0.2, 1.2);
      } },
      arbusto: { alto: 1.2, dens: 0.06, amp: 2.5, frec: 0.7, ola: 0.4, raiz: 0, sigue: 0, radio: 0.7, grande: 1, sombra: 1, gen: (r, d) => arbustoMasas(r, d, { n: 6, h: 1.2, r: 0.75, c: (COLOR || FOL[0]).clone(), c2: FOL[(1) % FOL.length].clone(), cT: TRO[0], flores: est === "primavera" ? FLO : null }) },
      arbusto_seco: { alto: 0.9, dens: 0.08, amp: 3, frec: 0.8, ola: 0.4, raiz: 0, sigue: 0, radio: 0.4, grande: 1, gen: (r, d) => ramaje(r, d, { n: 8, h: 0.9, abre: 0.7, cR: P.seco_r[0], cH: P.seco_r[1], tamHoja: 0.045, r0: 0.022 }) },
      brezo: { alto: 0.35, dens: 0.4, amp: 3, frec: 0.8, ola: 0.4, raiz: 0.3, sigue: 0.4, radio: 0.3, gen: (r, d) => ramaje(r, d, { n: 12, h: 0.35, abre: 1.0, cR: P.brezo[0], cH: P.brezo[1], cF: est === "invierno" ? null : P.brezo[2 + Math.floor(r() * 2)], tamHoja: 0.022, alargar: 2, hojasPunta: 4, r0: 0.008 }) },
      cactus_columnar: { alto: 4.5, dens: 0.008, amp: 0.15, frec: 0.4, ola: 0, raiz: 0, sigue: 0, radio: 0.3, grande: 1, sombra: 1, gen: (r, d) => {
        const c = P.cactus, lados = d ? 28 : 14, partes = [];
        const tallo = (rad, alto) => { const cil = new THREE.CylinderGeometry(rad, rad * 1.06, alto, lados, d ? 6 : 3, true).translate(0, alto / 2, 0); const t = new THREE.SphereGeometry(rad, lados, d ? 8 : 4, 0, 6.2832, 0, Math.PI / 2).translate(0, alto, 0); return unir([costillas(cil.toNonIndexed(), 14, c[0], c[1]), costillas(t.toNonIndexed(), 14, c[0], c[1])]); };
        const R0 = 0.22 + r() * 0.1, alto = 3.2 + r() * 3.2;
        partes.push(tallo(R0, alto));
        const nb = 1 + Math.floor(r() * 3);
        for (let i = 0; i < nb; i++) {
          const th = i * 2.4 + r() * 1.2, ya = alto * (0.35 + r() * 0.3), Lb = 0.45 + r() * 0.3, ra = R0 * 0.7, hb = 0.9 + r() * 1.2, dx = Math.cos(th), dz = Math.sin(th);
          const pts = [V3(dx * R0 * 0.5, ya, dz * R0 * 0.5), V3(dx * (R0 + Lb * 0.6), ya + 0.05, dz * (R0 + Lb * 0.6)), V3(dx * (R0 + Lb), ya + 0.35, dz * (R0 + Lb)), V3(dx * (R0 + Lb), ya + 0.6, dz * (R0 + Lb))];
          partes.push(tubo(pts, ra, d ? 16 : 8, () => c[0].clone().multiplyScalar(0.92)));
          partes.push(mover(tallo(ra, hb), new THREE.Matrix4().makeTranslation(dx * (R0 + Lb), ya + 0.6, dz * (R0 + Lb))));
        }
        return flexAltura(unir(partes), alto, 1);
      } },
      cactus_paletas: { alto: 1.2, dens: 0.015, amp: 0.3, frec: 0.5, ola: 0, raiz: 0, sigue: 0, radio: 0.5, grande: 1, sombra: 1, gen: (r, d) => {
        const c = P.paletas, partes = [];
        const penca = (p, dir, ang, esc, nivel) => {
          const nrm = V3(Math.sin(ang), 0, Math.cos(ang)), eje = new THREE.Vector3().crossVectors(dir, nrm).normalize(), nn = new THREE.Vector3().crossVectors(eje, dir).normalize();
          const g = new THREE.SphereGeometry(1, d ? 16 : 8, d ? 12 : 6); g.scale(0.15 * esc, 0.2 * esc, 0.032 * esc);
          K.pintar(g, (q) => { const ar = Math.sin(q.x * 95) * Math.sin(q.y * 75) > 0.82; return ar ? LOC("#e2dab0") : c[0].clone().lerp(c[1], 0.35 - q.y / (0.6 * esc)).multiplyScalar(0.92 + 0.08 * Math.sin(q.x * 25)); });
          const cen = p.clone().addScaledVector(dir, 0.18 * esc);
          partes.push(mover(g.toNonIndexed(), new THREE.Matrix4().makeBasis(eje, dir, nn).setPosition(cen)));
          const top = p.clone().addScaledVector(dir, 0.36 * esc);
          if (nivel < (d ? 3 : 2)) {
            const nh = nivel === 0 ? 2 : r() < 0.6 ? 1 : 2;
            for (let k = 0; k < nh; k++) {
              const giro = (nh === 1 ? (r() - 0.5) * 1.2 : (k ? 1 : -1) * (0.45 + r() * 0.45));
              const d2 = dir.clone().applyAxisAngle(nn, giro); d2.y = Math.max(d2.y, 0.25); d2.normalize();
              const base = top.clone().addScaledVector(eje, Math.sin(giro) * 0.06 * esc).addScaledVector(dir, -0.05 * esc);
              penca(base, d2, ang + (r() - 0.5) * 1.2, esc * (0.78 + 0.15 * r()), nivel + 1);
            }
          } else if (r() < 0.7) for (let k = 0; k < 3; k++) partes.push(K.pintar(mover(new THREE.IcosahedronGeometry(0.028, 1).scale(1, 1.3, 1), new THREE.Matrix4().makeTranslation(top.x + eje.x * (k - 1) * 0.06, top.y + 0.01, top.z + eje.z * (k - 1) * 0.06)), c[2]));
        };
        penca(V3(0, -0.03, 0), UP.clone(), r() * 6.28, 1.25, 0);
        return flexAltura(unir(partes), 1.2, 1);
      } },
      cactus_barril: { alto: 0.6, dens: 0.02, amp: 0, frec: 0.5, ola: 0, raiz: 0, sigue: 0.2, radio: 0.3, grande: 1, sombra: 1, gen: (r, d) => {
        const c = P.barril, R = 0.25 + r() * 0.1, partes = [];
        const b = new THREE.SphereGeometry(R, d ? 32 : 14, d ? 14 : 7); b.scale(1, 1.2 + r() * 0.4, 1); b.translate(0, R * 0.9, 0);
        partes.push(costillas(b.toNonIndexed(), 18, c[0], c[1], 0.09));
        if (r() < 0.7) for (let i = 0; i < 6; i++) { const a = i * 1.05; partes.push(hoja({ base: [Math.cos(a) * R * 0.25, R * 2.0 + 0.02, Math.sin(a) * R * 0.25], th: a, elev: 0.9, caida: 0.5, L: 0.05, W: 0.035, seg: 2, copa: 0.5, cB: c[2], cP: c[2].clone().lerp(LOC("#f8e0a0"), 0.4), alet: 0 })); }
        return flexAltura(unir(partes), 1, 1, () => 0);
      } },
      agave: { alto: 0.9, dens: 0.02, amp: 0.6, frec: 0.5, ola: 0, raiz: 0.2, doble: 1, sigue: 0.2, radio: 0.6, grande: 1, sombra: 1, gen: (r, d) => {
        const c = P.agave, partes = [], n = d ? 22 : 10;
        for (let i = 0; i < n; i++) {
          const k = i / n, th = i * 2.399, elev = 1.45 - k * 0.85, L = 0.5 + k * 0.5;
          partes.push(hoja({ base: [0, 0.02, 0], th, elev, caida: 0.1 + k * 0.3, L, W: 0.17, seg: d ? 5 : 3, copa: 1.2, cB: c[1], cP: c[0], cN: c[0].clone().multiplyScalar(1.05), alet: 0, forma: (u) => (1 - u) * Math.min(1, u * 6 + 0.35) }));
        }
        return flexAltura(unir(partes), 0.9, 1.5);
      } },
      suculenta: { alto: 0.1, dens: 0.1, amp: 0, frec: 0.5, ola: 0, raiz: 0.3, sigue: 0.5, radio: 0.1, gen: (r, d) => {
        const c = P.suculenta, partes = [];
        for (let k = 0; k < (d ? 4 : 2); k++) for (let i = 0; i < 7; i++) {
          const g = new THREE.SphereGeometry(1, d ? 8 : 5, d ? 6 : 4); g.scale(0.022 - k * 0.003, 0.009, 0.045 - k * 0.008); g.translate(0, 0, 0.04 - k * 0.008);
          K.pintar(g, (q) => c[0].clone().lerp(c[1], clamp((q.z - 0.04) / 0.04, 0, 1)));
          g.rotateX(-0.25 - k * 0.3); g.rotateY(i * 0.898 + k * 0.45); g.translate(0, 0.012 + k * 0.012, 0);
          partes.push(g.toNonIndexed());
        }
        return flexAltura(unir(partes), 1, 1, () => 0);
      } },
      yuca: { alto: 2.5, dens: 0.01, amp: 1.2, frec: 0.5, ola: 0, raiz: 0, doble: 1, sigue: 0, radio: 0.4, grande: 1, sombra: 1, gen: (r, d) => {
        const c = P.yuca, partes = [], h = 1.4 + r() * 0.8;
        const pts = [V3(0, 0, 0), V3(0.05, h * 0.5, 0.02), V3(0.02, h, 0)];
        partes.push(tubo(pts, (u) => 0.12 * (1 - 0.3 * u), d ? 8 : 5, (u, a) => c[1].clone().multiplyScalar(0.85 + 0.15 * Math.sin(u * 40 + a))));
        for (let i = 0; i < (d ? 16 : 8); i++) partes.push(cinta({ base: [0.02, h * (0.55 + 0.4 * r()), 0], th: r() * 6.28, inc: 2.3 + r() * 0.5, curva: 0.2, h: 0.4, w: 0.05, seg: 2, cB: c[2].clone().multiplyScalar(0.8), cP: c[2], pliegue: 0.4 }));
        for (let i = 0; i < (d ? 40 : 16); i++) { const th = r() * 6.28, el = r(); partes.push(cinta({ base: [0.02, h, 0], th, inc: el * 1.7, curva: 0.15, h: 0.55 + r() * 0.2, w: 0.035, seg: 2, cB: c[0].clone().multiplyScalar(0.8), cP: c[0], pliegue: 0.6, forma: (u) => 1 - u })); }
        return flexAltura(unir(partes), h + 0.6, 2);
      } },
      rodadora: { alto: 0.6, dens: 0.005, amp: 0, frec: 0.5, ola: 0, raiz: 0, sigue: 0, radio: 0.35, gen: (r, d) => {
        const c = P.rodadora, partes = [], R = 0.3;
        for (let i = 0; i < (d ? 70 : 25); i++) {
          const a = V3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(R * (0.4 + 0.6 * r())), b = V3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(R * (0.4 + 0.6 * r()));
          partes.push(tubo([a, a.clone().lerp(b, 0.5).multiplyScalar(1.15), b], 0.0045, 3, () => c[r() < 0.5 ? 0 : 1]));
        }
        return flexAltura(unir(partes).translate(0, R * 0.92, 0), 1, 1, () => 0);
      } },
      banano: { alto: 3.5, dens: 0.03, amp: 3, frec: 0.35, ola: 0.4, raiz: 0, doble: 1, sigue: 0, radio: 0.5, grande: 1, sombra: 1, gen: (r, d) => {
        const c = P.banano, partes = [], h = 2.0 + r() * 0.8;
        partes.push(tubo([V3(0, 0, 0), V3(0, h * 0.5, 0), V3(0.03, h, 0)], (u) => 0.17 * (1 - 0.35 * u), d ? 10 : 6, (u, a) => c[2].clone().multiplyScalar(0.85 + 0.15 * Math.sin(a * 3 + u * 9))));
        const n = d ? 8 : 5;
        for (let i = 0; i < n; i++) {
          const th = i * 2.4 + r(), viejo = i === n - 1, L = 1.8 + r() * 0.8;
          partes.push(hoja({ base: [0.03, h - 0.05, 0], th, elev: viejo ? 0.3 : 1.15 - i * 0.07, caida: viejo ? 2.4 : 1.5 + r() * 0.5, L, W: 0.72, seg: d ? 9 : 5, copa: 0.25, cB: viejo ? c[3] : c[0], cP: viejo ? c[3].clone().multiplyScalar(0.9) : c[1], cN: LOC("#c9d88a"), alet: 1,
            huecos: (u, j) => j !== 1 && j !== 2 && u > 0.2 && Math.sin(u * 37 + j * 3 + i) > 0.86, forma: (u) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.94)), 0.45) }));
        }
        return flexAltura(unir(partes), h + 1, 2);
      } },
      monstera: { alto: 1.1, dens: 0.12, amp: 2.5, frec: 0.45, ola: 0.3, raiz: 0.2, doble: 1, sigue: 0.2, radio: 0.6, grande: 1, sombra: 1, gen: (r, d) => {
        const c = P.monstera, partes = [];
        for (let i = 0; i < (d ? 7 : 4); i++) {
          const th = i * 2.4 + r(), lp = 0.5 + r() * 0.5;
          const pec = cinta({ base: [0, 0, 0], th, inc: 0.2 + r() * 0.35, curva: 0.5, h: lp, w: 0.016, seg: 3, cB: c[0], cP: c[1], pliegue: 0.6, forma: () => 1 });
          partes.push(pec);
          const q = pec.userData.punta, s = 0.48 + r() * 0.22;
          partes.push(hoja({ base: [q.x, q.y, q.z], th, elev: -0.1, caida: 0.7, L: s, W: s * 0.9, seg: d ? 8 : 4, copa: 0.25, cB: c[0], cP: c[1], cN: c[1].clone().lerp(LOC("#a8c870"), 0.3), alet: 0.6,
            huecos: (u, j) => (j === 0 || j === 3) && u > 0.25 && u < 0.85 && Math.sin(u * 28 + i) > 0.55,
            forma: (u) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.92)), 0.6) * (u < 0.12 ? 0.6 + u * 3 : 1) }));
        }
        return flexAltura(unir(partes), 1.1, 1.5);
      } },
      liana: { alto: 8, dens: 0, amp: 2, frec: 0.25, ola: 0, raiz: 0, doble: 1, sigue: 0, radio: 0.1, gen: (r, d, o) => {
        // cuelga desde (0, alto, 0), donde se apoya en una rama, hasta casi el suelo
        const H = (o && o.alto) || 8, c = P.liana, partes = [];
        for (let i = 0; i < (d ? 3 : 2); i++) {
          const pts = [], ox = (r() - 0.5) * 0.6, oz = (r() - 0.5) * 0.6, bajo = H * (0.05 + r() * 0.4), sw = 0.3 + r() * 0.6;
          for (let k = 0; k <= 10; k++) { const u = k / 10; pts.push(V3(ox * u + Math.sin(u * 3.1) * sw * 0.3, H - (H - bajo) * u, oz * u + Math.sin(u * 2.3 + 1) * sw * 0.2)); }
          partes.push(tubo(pts, (u) => 0.025 * (1 - 0.5 * u), d ? 5 : 3, () => c[0]));
          for (let k = 1; k < pts.length; k++) if (r() < 0.7) { const q = pts[k], sz = 0.12 + r() * 0.06; partes.push(hoja({ base: [q.x, q.y, q.z], th: r() * 6.28, elev: -0.3, caida: 0.4, L: sz, W: sz * 0.6, seg: 2, copa: 0.3, cB: c[1].clone().multiplyScalar(0.8), cP: c[1], alet: 1 })); }
        }
        return flexAltura(unir(partes), H, 1, (x, y) => clamp((H - y) / H, 0, 1));
      } },
      mangle: { alto: 4.5, dens: 0.03, amp: 1.2, frec: 0.35, ola: 0, raiz: 0, sigue: 0, radio: 1.0, grande: 1, sombra: 1, agua: [0, 0.6], gen: (r, d) => {
        const c = P.mangle, partes = [], yT = 1.1 + r() * 0.4, h = 3.8 + r() * 1.2;
        partes.push(tubo([V3(0, yT - 0.2, 0), V3(0.05, (yT + h) / 2, 0), V3(0, h * 0.85, 0)], (u) => 0.12 * (1 - 0.4 * u), d ? 8 : 5, () => c[0]));
        for (let i = 0; i < (d ? 9 : 5); i++) {
          const a = i / 9 * 6.28 + r() * 0.4, R = 0.9 + r() * 0.6, y0 = yT - 0.1 + r() * 0.4;
          const pts = []; for (let k = 0; k <= 6; k++) { const u = k / 6; pts.push(V3(Math.cos(a) * R * Math.sin(u * 1.5708), y0 * (1 - u * u) + 0.25 * Math.sin(u * Math.PI) - 0.25 * u, Math.sin(a) * R * Math.sin(u * 1.5708))); }
          partes.push(tubo(pts, (u) => 0.045 * (1 - 0.3 * u), 5, () => c[0].clone().multiplyScalar(0.9)));
        }
        for (let i = 0; i < (d ? 7 : 4); i++) { const a = r() * 6.28, dd = r() * 1.0; partes.push(mover(bulto(0.8 + r() * 0.4, r, { c: c[1], c2: c[2], det: d ? 2 : 1, sy: 0.6 }), new THREE.Matrix4().makeTranslation(Math.cos(a) * dd, h * 0.8 + r() * 0.6, Math.sin(a) * dd))); }
        return flexAltura(unir(partes), h + 0.8, 2);
      } },
      alga: { alto: 2.5, dens: 0.2, amp: 10, frec: 0.2, ola: 0.5, raiz: 0, doble: 1, sigue: 0.3, radio: 0.2, agua: [1.2, 60], gen: (r, d) => {
        const c = P.alga, partes = [];
        for (let i = 0; i < (d ? 6 : 3); i++) {
          const h = 2.5 * (0.5 + 0.6 * r()), t = cinta({ base: [(r() - 0.5) * 0.1, 0, (r() - 0.5) * 0.1], th: r() * 6.28, inc: 0.05, curva: 0.4, h, w: 0.012, seg: d ? 8 : 4, cB: c[0], cP: c[0], pliegue: 0, forma: () => 1 });
          partes.push(t);
          t.userData.puntos.forEach((q, k) => { if (k && k % 1 === 0) partes.push(hoja({ base: [q.x, q.y, q.z], th: k * 2.1, elev: 0.6, caida: 0.6, L: 0.25, W: 0.07, seg: 3, copa: 0, ondas: 0.2, cB: c[0], cP: c[1], alet: 1 })); });
        }
        return flexAltura(unir(partes), 2.5, 1.2);
      } },
      coral: { alto: 0.6, dens: 0.15, amp: 0, frec: 0.3, ola: 0, raiz: 0, sigue: 0.4, radio: 0.4, agua: [0.8, 60], gen: (r, d) => {
        const c = P.coral, partes = [], tipo = Math.floor(r() * 3), cc = c[Math.floor(r() * c.length)];
        if (tipo === 0) {                 // ramificado
          const rama = (p, dir, Lr, rad, n) => { const q = p.clone().addScaledVector(dir, Lr); partes.push(tubo([p, p.clone().lerp(q, 0.5).add(V3((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.04)), q], (u) => rad * (1 - 0.3 * u), d ? 6 : 4, () => cc.clone().multiplyScalar(0.85 + 0.2 * r()), true)); if (n < (d ? 3 : 2)) for (let k = 0; k < 2; k++) rama(q, dir.clone().add(V3(r() - 0.5, 0.3, r() - 0.5)).normalize(), Lr * 0.75, rad * 0.75, n + 1); };
          for (let i = 0; i < 3; i++) rama(V3(0, 0, 0), V3(r() - 0.5, 1, r() - 0.5).normalize(), 0.22, 0.035, 0);
        } else if (tipo === 1) {          // cerebro
          const g = bulto(0.3, r, { c: cc, c2: cc.clone().multiplyScalar(0.7), det: d ? 3 : 2, sy: 0.65, base: -0.2, rugoso: 0.06 });
          K.pintar(g, (q) => cc.clone().multiplyScalar(0.7 + 0.35 * Math.abs(Math.sin(q.x * 40 + Math.sin(q.z * 30) * 2))));
          partes.push(g);
        } else {                          // abanico
          const g = hoja({ base: [0, 0, 0], th: r() * 6.28, elev: 1.45, caida: 0.2, L: 0.6, W: 0.7, seg: d ? 6 : 3, copa: 0.1, cB: cc.clone().multiplyScalar(0.7), cP: cc, alet: 0, forma: (u) => Math.sqrt(Math.sin(Math.PI * Math.min(1, 0.05 + u * 0.95))), huecos: (u, j) => Math.sin(u * 40 + j * 2) > 0.7 });
          partes.push(g);
        }
        return flexAltura(unir(partes), 1, 1, () => 0);
      } },
      piedra: { alto: 0.5, dens: 0.05, amp: 0, frec: 0.5, ola: 0, raiz: 0, sigue: 1, radio: 0.4, grande: 1, sombra: 1, gen: (r, d, o) => {
        const c = (COLOR || P.roca[Math.floor(r() * 3)]).clone(), musgo = o && o.musgo, liquen = o && o.liquen;
        const g = bulto(0.5, r, { c, c2: c.clone().multiplyScalar(0.85), det: d ? 3 : 1, sx: 1.1 + r() * 0.4, sy: 0.6 + r() * 0.3, sz: 0.9 + r() * 0.3, base: -0.3, rugoso: 0.18 });
        g.translate(0, 0.15, 0);
        K.pintar(g, (q, n) => {
          const k = c.clone().multiplyScalar(0.78 + 0.3 * (0.5 + 0.5 * Math.sin(q.x * 11 + q.z * 7 + q.y * 13)));
          if (musgo && n.y > 0.35) k.lerp(P.musgo[Math.sin(q.x * 30) > 0 ? 0 : 1], suave(0.35, 0.8, n.y + 0.15 * Math.sin(q.x * 17 + q.z * 9)) * 0.85);
          if (liquen && Math.sin(q.x * 47) * Math.sin(q.z * 41 + q.y * 13) > 0.55) k.lerp(P.liquen[Math.sin(q.y * 31) > 0 ? 0 : 1], 0.8);
          return k;
        });
        return flexAltura(g, 1, 1, () => 0);
      } },
      tronco_caido: { alto: 0.45, dens: 0.003, amp: 0, frec: 0.5, ola: 0, raiz: 0, sigue: 0.8, radio: 1.6, grande: 1, sombra: 1, gen: (r, d) => {
        const cT = TRO[Math.floor(r() * 2)], Lg = 3 + r() * 2.5, R = 0.18 + r() * 0.12, partes = [];
        const pts = []; for (let k = 0; k <= 6; k++) { const u = k / 6; pts.push(V3(-Lg / 2 + Lg * u, R * 0.85 + Math.sin(u * 2.5) * 0.04, Math.sin(u * 3 + 1) * 0.1)); }
        partes.push(tubo(pts, (u) => R * (1 - 0.25 * u) * (1 + 0.06 * Math.sin(u * 23)), d ? 12 : 6, (u, a) => { const k = cT.clone().multiplyScalar(0.7 + 0.25 * Math.abs(Math.sin(a * 7 + u * 13))); if (Math.sin(a) > 0.45) k.lerp(P.musgo[0], 0.55 * suave(0.45, 0.9, Math.sin(a))); return k; }, true));
        const corte = torno([[0.001, 0], [R * 0.98, 0], [R, 0.01]], d ? 12 : 6, (q) => LOC("#c9a87a").multiplyScalar(0.8 + 0.2 * Math.sin(Math.hypot(q.x, q.z) * 120)));
        corte.rotateZ(Math.PI / 2); corte.translate(-Lg / 2 - 0.005, R * 0.85, 0.1 * Math.sin(1)); partes.push(corte);
        for (let i = 0; i < 3; i++) { const u = 0.2 + r() * 0.6, q = pts[Math.round(u * 6)], a = r() * 3 - 0.2; partes.push(tubo([q, q.clone().add(V3((r() - 0.5) * 0.2, Math.cos(a) * 0.5, Math.sin(a) * 0.5))], (v) => 0.04 * (1 - 0.6 * v), 4, () => cT, true)); }
        return flexAltura(unir(partes), 1, 1, () => 0);
      } },
      tocon: { alto: 0.5, dens: 0.004, amp: 0, frec: 0.5, ola: 0, raiz: 0, sigue: 0.3, radio: 0.5, grande: 1, sombra: 1, gen: (r, d) => {
        const cT = TRO[Math.floor(r() * 2)], R = 0.22 + r() * 0.15, h = 0.3 + r() * 0.35, partes = [];
        partes.push(torno([[0.001, -0.05], [R * 1.25, -0.05], [R * 1.1, 0.06], [R, h * 0.4], [R * 0.97, h], [0.001, h]], d ? 14 : 7, (q) => (q.y > h - 0.005 ? LOC("#c9a87a").multiplyScalar(0.75 + 0.25 * Math.sin(Math.hypot(q.x, q.z) * 90)) : cT.clone().multiplyScalar(0.75 + 0.25 * Math.abs(Math.sin(Math.atan2(q.z, q.x) * 9 + q.y * 3))))));
        for (let i = 0; i < 4; i++) { const a = i * 1.57 + r() * 0.5; partes.push(tubo([V3(Math.cos(a) * R * 0.8, 0.1, Math.sin(a) * R * 0.8), V3(Math.cos(a) * R * 1.6, -0.01, Math.sin(a) * R * 1.6), V3(Math.cos(a) * R * 2.2, -0.06, Math.sin(a) * R * 2.2)], (u) => 0.08 * (1 - 0.7 * u), 5, () => cT)); }
        return flexAltura(unir(partes), 1, 1, () => 0);
      } },
      ramas: { alto: 0.08, dens: 0.03, amp: 0, frec: 0.5, ola: 0, raiz: 0.2, sigue: 1, radio: 0.6, gen: (r, d) => {
        const cT = TRO[Math.floor(r() * 3)], partes = [];
        for (let i = 0; i < (d ? 4 : 2); i++) { const a = r() * 6.28, Lr = 0.5 + r() * 0.7, p0 = V3((r() - 0.5) * 0.4, 0.02, (r() - 0.5) * 0.4), p1 = p0.clone().add(V3(Math.cos(a) * Lr, 0.0, Math.sin(a) * Lr)); partes.push(tubo([p0, p0.clone().lerp(p1, 0.5).add(V3(0, 0.02, (r() - 0.5) * 0.08)), p1], (u) => 0.022 * (1 - 0.5 * u), 4, () => cT.clone().multiplyScalar(0.8 + 0.3 * r()), true)); }
        return flexAltura(unir(partes), 1, 1, () => 0);
      } },
    };
    ESP.cesped_jardin = ESP.pasto_corto;
    const TIPOS = { corto: "pasto_corto", medio: "pasto_medio", alto: "pasto_alto", seco: "pasto_seco", espigas: "pasto_espigas", matas: "pasto_mata", duna: "pasto_duna", tundra: "pasto_tundra" };

    // ------------------------------------------------------------------ shader: viento, crecer, pisadas, desvanecido
    const UNI = { uT: { value: 0 }, uViento: { value: 0.3 }, uDir: { value: new THREE.Vector2(0, 1) }, uCrecer: { value: 1 },
      uPis: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uNB: { value: new THREE.Vector4(0, 55, 0.2, 2.6) } };
    const GV_DECL = `
      uniform float uT, uViento, uCrecer, uAmp, uFrec, uOla; uniform vec2 uDir; uniform vec4 uLod; uniform vec4 uPis[12];
      varying float vFade, vRaiz; varying vec3 vSuelo, vMundoF;
      #ifdef CAMPO
      attribute vec3 aSuelo;
      #endif
      vec3 gIP, gLD, gLU, gLP; float gH1, gH2, gHS, gAng, gPW;
      vec3 aLocal(vec3 c0, vec3 c1, vec3 c2, vec3 w){ return normalize(vec3(dot(c0, w) / max(dot(c0, c0), 1e-8), dot(c1, w) / max(dot(c1, c1), 1e-8), dot(c2, w) / max(dot(c2, c2), 1e-8))); }`;
    const GV_PRE = `
      { vec3 ip = vec3(0.0); vec3 c0 = vec3(1.0, 0.0, 0.0), c1 = vec3(0.0, 1.0, 0.0), c2 = vec3(0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
        ip = instanceMatrix[3].xyz; c0 = instanceMatrix[0].xyz; c1 = instanceMatrix[1].xyz; c2 = instanceMatrix[2].xyz;
        #endif
        mat3 mm = mat3(modelMatrix); c0 = mm * c0; c1 = mm * c1; c2 = mm * c2;
        gIP = (modelMatrix * vec4(ip, 1.0)).xyz;
        gH1 = fract(sin(dot(gIP.xz, vec2(12.9898, 78.233))) * 43758.5453);
        gH2 = fract(sin(dot(gIP.xz, vec2(39.3468, 11.1351))) * 24634.6345);
        gLU = aLocal(c0, c1, c2, vec3(0.0, 1.0, 0.0));
        gLD = aLocal(c0, c1, c2, vec3(uDir.x, 0.0, uDir.y));
        gHS = 1.0; vFade = 0.0; vSuelo = vec3(0.0);
        #ifdef CAMPO
        float dc = length(gIP - cameraPosition), span = max(uLod.y - uLod.x, 1e-3);
        float f = 1.0 - smoothstep(uLod.x, uLod.y, dc + (gH2 - 0.5) * span * 0.5);
        gHS = clamp((f - gH1 * 0.8) / 0.2, 0.0, 1.0);
        vFade = 1.0 - f; vSuelo = aSuelo;
        objectNormal = normalize(mix(objectNormal, gLU, smoothstep(0.2, 0.9, vFade)));
        #endif
        // viento: misma ráfaga viajera que arbol (avanza a 6 m/s) + ondas que recorren el campo
        float s = dot(gIP.xz, uDir), tt = uT - s / 6.0, w = 6.2832 * uFrec, ph = gH1 * 6.2832;
        float osc = 0.55 * sin(w * tt + ph) + 0.3 * sin(2.13 * w * tt + ph * 1.3) + 0.15 * sin(4.7 * w * tt + ph * 2.1);
        float raf = 0.5 + 0.5 * sin(6.2832 * 0.11 * tt + gH2 * 0.6);
        float ola = 0.5 + 0.5 * sin(6.2832 * (s / 11.0 - uT * 0.42) + 1.6 * sin(dot(gIP.xz, vec2(-uDir.y, uDir.x)) / 19.0 + uT * 0.1));
        ola *= ola;
        float amp = uViento * mix(0.5 + 0.5 * raf, 0.2 + 0.4 * raf + 0.8 * ola, uOla);
        gAng = radians(uAmp) * amp * (0.7 + 0.5 * osc);
        // pisadas: la más fuerte tumba la mata hacia fuera
        gPW = 0.0; vec2 pd = vec2(1.0, 0.0);
        for (int i = 0; i < 12; i++) { vec4 q = uPis[i];
          if (q.w > 0.0) { vec2 dv = gIP.xz - q.xy; float d = length(dv); float wg = q.w * (1.0 - smoothstep(q.z * 0.55, q.z, d));
            if (wg > gPW) { gPW = wg; pd = d > 1e-3 ? dv / d : vec2(1.0, 0.0); } } }
        gLP = aLocal(c0, c1, c2, vec3(pd.x, 0.0, pd.y)); }`;
    const GV_POS = `
      { float flex = uv.x, cr = clamp(uCrecer, 0.0, 1.5) * gHS;
        transformed.y *= cr; transformed.xz *= mix(0.3, 1.0, clamp(cr, 0.0, 1.0));
        float hg = max(dot(transformed, gLU), 0.0);
        float aP = gPW * 1.3;
        transformed += (gLP * sin(aP) - gLU * (1.0 - cos(aP))) * hg * flex;
        float aW = gAng * (1.0 - 0.8 * gPW);
        transformed += (gLD * sin(aW) - gLU * (1.0 - cos(aW))) * hg * flex;
        transformed += objectNormal * (uv.y * 0.02 * uViento * sin(uT * 7.3 + gH1 * 40.0 + position.y * 9.0));
        vRaiz = flex;
        #ifdef USE_INSTANCING
        vMundoF = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
        vMundoF = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif
      }`;
    const GF = `
      #ifdef CAMPO
      diffuseColor.rgb = mix(diffuseColor.rgb, vSuelo, smoothstep(0.05, 0.85, vFade));
      diffuseColor.rgb = mix(diffuseColor.rgb, vSuelo * 0.85, (1.0 - smoothstep(0.0, 0.35, vRaiz)) * uRaiz);
      #endif`;
    const NB = `
      #ifdef USE_FOG
      { float dd = length(vMundoF - cameraPosition);
        float hf = uNB.x * (1.0 - exp(-dd / uNB.y)) * exp(-max(vMundoF.y - uNB.z, 0.0) / uNB.w) * (1.0 - smoothstep(250.0, 700.0, dd)) * exp(-max(cameraPosition.y - uNB.z - 4.0, 0.0) / 45.0);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, clamp(hf, 0.0, 0.92)); }
      #endif`;
    function material(e, campo, lod) {
      const m = K.mat("mate", "#ffffff", { vertexColors: true, roughness: e.rug || 0.86, side: e.doble ? THREE.DoubleSide : THREE.FrontSide }).clone();
      m.flatShading = false;
      if (campo) m.envMapIntensity = Math.min(m.envMapIntensity, 0.45);
      const U = { uAmp: { value: e.amp }, uFrec: { value: e.frec }, uOla: { value: e.ola || 0 }, uLod: { value: lod || new THREE.Vector4(1e5, 2e5, 0, 0) }, uRaiz: { value: (e.raiz || 0) * 0.9 } };
      if (campo) m.defines = Object.assign({}, m.defines || {}, { CAMPO: "" });
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, UNI, U);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + GV_DECL)
          .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n" + GV_PRE)
          .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + GV_POS);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vFade, vRaiz; varying vec3 vSuelo, vMundoF; uniform float uRaiz; uniform vec4 uNB;")
          .replace("#include <color_fragment>", "#include <color_fragment>\n" + GF)
          .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif")
          .replace("#include <fog_fragment>", "#include <fog_fragment>\n" + NB);
      };
      m.customProgramCacheKey = () => "veg-flora" + (campo ? "-c" : "");
      m.userData.U = U;
      return m;
    }

    // ------------------------------------------------------------------ prototipos (caché por especie y detalle)
    const PROTOS = {};
    function proto(nombre, det, k, extra) {
      const clave = nombre + "|" + det + "|" + k + (extra ? JSON.stringify(extra) : "");
      if (PROTOS[clave]) return PROTOS[clave];
      const e = ESP[nombre];
      const r = K.aleatorio(semilla * 7193 + k * 613 + det * 97 + nombre.length * 31 + nombre.charCodeAt(0) * 7 + nombre.charCodeAt(nombre.length - 1));
      const geo = e.gen(r, det, extra);
      geo.computeBoundingSphere(); geo.computeBoundingBox();
      return (PROTOS[clave] = geo);
    }

    const g = new THREE.Group(); g.name = "vegetacion-" + vari;
    const api = { viento: op.viento == null ? 0.3 : op.viento, direccionViento: op.direccionViento || 0, crecer: 1, conteo: {}, partes: { mallas: [] } };
    const mallas = api.partes.mallas;

    // ------------------------------------------------------------------ planta: un ejemplar
    if (vari === "planta") {
      const nombre = ESP[op.especie] ? op.especie : TIPOS[op.especie] || "helecho";
      if (!ESP[op.especie] && !TIPOS[op.especie]) console.warn(`[vegetacion] especie «${op.especie}» desconocida; se usa helecho`);
      const e = ESP[nombre];
      const geo = proto(nombre, op.detalle === "bajo" ? 0 : 1, semilla, nombre === "hiedra" || nombre === "liana" ? { ancho: op.ancho, alto: op.alto } : nombre === "piedra" ? { musgo: !!op.musgo, liquen: !!op.liquen } : null);
      const m = new THREE.Mesh(geo, material(e, false));
      m.castShadow = !!(e.sombra || e.alto > 0.3) && e.alto < 30; m.receiveShadow = true; m.name = "planta-" + nombre;
      g.add(m); mallas.push(m);
      const bb = geo.boundingBox;
      if (op.sombra) { const sc = V.sombraContacto({ ancho: Math.max(0.2, (bb.max.x - bb.min.x) * 1.2), fondo: Math.max(0.2, (bb.max.z - bb.min.z) * 1.2), opacidad: op.sombra }); sc.parent.remove(sc); sc.position.set((bb.max.x + bb.min.x) / 2, 0.003, (bb.max.z + bb.min.z) / 2); g.add(sc); }
      api.especie = nombre;
      api.medidas = { alto: bb.max.y, ancho: bb.max.x - bb.min.x, fondo: bb.max.z - bb.min.z };
      api.partes.planta = m;
    }

    // ------------------------------------------------------------------ campo / pasto: siembra instanciada
    let SUELO = null, F = [0, 0], DENS = 1, ALC = 60;
    const SUELO_DEF = CES[0].clone().multiplyScalar(0.62);
    const capas = [];
    function prepararSuelo() {
      const s = op.suelo || null, fa = op.alturaEn || (s && s.alturaEn) || null;
      SUELO = {
        alturaEn: fa || (() => 0),
        normalEn: (s && s.normalEn) || (op.normalEn) || (fa ? (x, z) => { const ee = 0.5; return V3(fa(x - ee, z) - fa(x + ee, z), 2 * ee, fa(x, z - ee) - fa(x, z + ee)).normalize(); } : () => UP.clone()),
        zonaPlana: s && s.zonaPlana ? s.zonaPlana : (s && s.terreno && s.terreno.zonaPlana) || null,
        nivelAgua: s ? (s.nivelAgua != null ? s.nivelAgua : s.terreno ? s.terreno.nivelAgua : null) : null,
        colorEn: op.colorSuelo ? (typeof op.colorSuelo === "function" ? op.colorSuelo : () => K.color(op.colorSuelo)) : s && s.colorEn ? s.colorEn : s && s.terreno && s.terreno.colorEn ? s.terreno.colorEn : null,
      };
      if (SUELO.nivelAgua == null && op.nivelAgua != null) SUELO.nivelAgua = op.nivelAgua;
      F = op.foco || [0, 0];
      DENS = (op.densidad == null ? 0.7 : op.densidad) / 0.7;      // 0,7 (el defecto de la pieza) = densidad típica
    }
    function hashP(n, s) { return K.hash(n, semilla * 7919 + s); }
    function vn(x, z, s) {
      const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
      const hh = (a, b) => K.hash(Math.imul(a, 73856093) ^ Math.imul(b, 19349663), semilla * 31 + s);
      const a = hh(ix, iz), b = hh(ix + 1, iz), c = hh(ix, iz + 1), d = hh(ix + 1, iz + 1);
      return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
    }
    const fbm = (x, z, s) => (vn(x, z, s) * 0.57 + vn(x * 2.1 + 7, z * 2.1 - 3, s + 1) * 0.29 + vn(x * 4.3 - 5, z * 4.3 + 9, s + 2) * 0.14) * 2 - 1;
    const parche = (x, z, esc, s, umbral) => suave(umbral - 0.12, umbral + 0.12, 0.5 + 0.5 * fbm(x / esc, z / esc, s));
    // áreas: {radio, centro} | {ancho, fondo, centro} | {poligono: [[x, z], …]}
    function dentro(a, x, z) {
      if (!a) return true;
      const c = a.centro || [0, 0];
      if (a.poligono) { let ins = false; const p = a.poligono; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) ins = !ins; return ins; }
      if (a.radio != null) return Math.hypot(x - c[0], z - c[1]) <= a.radio;
      return Math.abs(x - c[0]) <= (a.ancho || 0) / 2 && Math.abs(z - c[1]) <= (a.fondo || 0) / 2;
    }
    function caja(a) {
      if (!a) return null;
      const c = a.centro || [0, 0];
      if (a.poligono) { const xs = a.poligono.map((p) => p[0]), zs = a.poligono.map((p) => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; }
      if (a.radio != null) return [c[0] - a.radio, c[0] + a.radio, c[1] - a.radio, c[1] + a.radio];
      return [c[0] - (a.ancho || 0) / 2, c[0] + (a.ancho || 0) / 2, c[1] - (a.fondo || 0) / 2, c[1] + (a.fondo || 0) / 2];
    }
    // huellas que nada pisa: {centro, radio} | {centro, rect: [ancho, fondo], rumbo (°)}
    function evitado(lst, x, z, m) {
      for (const h of lst) {
        const c = h.centro || [0, 0], dx = x - c[0], dz = z - c[1];
        if (h.rect) { const a = (h.rumbo || 0) * G, co = Math.cos(a), si = Math.sin(a), lx = dx * co - dz * si, lz = dx * si + dz * co; if (Math.abs(lx) <= h.rect[0] / 2 + m && Math.abs(lz) <= h.rect[1] / 2 + m) return true; }
        else if (Math.hypot(dx, dz) <= (h.radio || 1) + m) return true;
      }
      return false;
    }
    // ocupación de las plantas grandes (entre capas): dos ejemplares grandes no se atraviesan
    const OCUP = new Map(), celdaO = (x, z) => Math.floor(x / 2) + "," + Math.floor(z / 2);
    const libre = (x, z, rad) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = OCUP.get(celdaO(x + i * 2, z + j * 2)); if (l) for (const q of l) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + rad) return false; } return true; };
    const ocupar = (x, z, rad) => { const k = celdaO(x, z); (OCUP.get(k) || OCUP.set(k, []).get(k)).push([x, z, rad]); };
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = V3(1, 1, 1), _p = V3(0, 0, 0), _c = new THREE.Color();
    function sembrarCapa(cp, ci) {
      const nombre = ESP[cp.especie] ? cp.especie : TIPOS[cp.especie];
      const e = ESP[nombre];
      if (!e) { console.warn(`[vegetacion] especie «${cp.especie}» desconocida`); return; }
      const dens = (cp.densidad != null ? cp.densidad : e.dens) * DENS * (cp.factor == null ? 1 : cp.factor);
      const area = cp.area || op.area || null, bxA = caja(area);
      let alc = cp.alcance || (e.grande && !op.sinDesvanecer ? Math.max(ALC * 2.2, 120) : ALC);
      if (bxA && !cp.alcance && !op.alcance) alc = Math.max(alc, Math.hypot(Math.max(Math.abs(bxA[0] - F[0]), Math.abs(bxA[1] - F[0])), Math.max(Math.abs(bxA[2] - F[1]), Math.abs(bxA[3] - F[1]))) + 0.5);
      const cerca = cp.cerca != null ? cp.cerca : op.sinDesvanecer ? alc * 2 : Math.min(alc * 0.42, e.grande ? 70 : 28);
      const rDet = cp.detalleCerca || op.detalleCerca || (e.grande ? cerca : op.sinDesvanecer ? 16 : Math.min(cerca * 0.5, 14));
      const evitar = [].concat(op.evitar || [], cp.evitar || []);
      const nVar = cp.variantes || e.var || 2, lodBajo = !e.grande || e.alto < 3;
      const esc = cp.escala || [0.8, 1.2], sigue = cp.sigue != null ? cp.sigue : e.sigue;
      const lista = [];          // {m, c, s, lod, v}
      const poner = (x, z, k, ex, giro) => {
        if (area && !dentro(area, x, z)) return;
        const rr = Math.hypot(x - F[0], z - F[1]);
        if (!ex && rr > alc) return;
        let p = ex ? 1 : rr <= cerca ? 1 : Math.pow(cerca / rr, cp.caida || (e.raiz && !e.grande ? 2 : 1.4));
        if (cp.mascara) p *= cp.mascara(x, z);
        if (op.mascara) p *= op.mascara(x, z);
        if (cp.parche) p *= parche(x, z, cp.parche[0], ci * 7 + 3, cp.parche[1]);
        if (p <= 0 || (!ex && hashP(k, ci * 16 + 3) > p)) return;
        if (evitar.length && evitado(evitar, x, z, (e.radio || 0.1) * 0.6)) return;
        if (SUELO.zonaPlana && op.planos !== false && SUELO.zonaPlana(x, z) > (op.planos == null ? (e.grande ? 0.25 : 0.6) : op.planos)) return;
        let y = SUELO.alturaEn(x, z);
        const NV = SUELO.nivelAgua, prof = NV == null ? 0 : NV - y;
        const ag = cp.agua || e.agua || [-1e9, 0.02];
        if (NV != null && (prof > ag[1] || prof < ag[0])) return;
        if (NV == null && ag[0] > 0 && !ex) return;
        const nrm = SUELO.normalEn(x, z), pend = Math.acos(clamp(nrm.y, -1, 1)) / G;
        if (pend > (cp.pendiente || e.pendiente || 38)) return;
        if (cp.altura && (y < cp.altura[0] || y > cp.altura[1])) return;
        const sc = (ex && ex[2]) || (esc[0] + (esc[1] - esc[0]) * hashP(k, ci * 16 + 5)) * (rr > cerca && !e.grande ? 1 + 0.35 * (1 - Math.pow(cerca / rr, 0.7)) : 1);
        if (e.grande && !ex) { const rad = (e.radio || 0.3) * sc * 0.8; if (!libre(x, z, rad)) return; ocupar(x, z, rad); }
        if (e.sobreAgua && NV != null) y = NV; else y -= ((e.radio || 0.1) * sc * 0.5 + 0.01) * Math.tan(Math.min(pend, 60) * G) + 0.01;
        _q.setFromAxisAngle(UP, (ex && ex[3] != null) ? ex[3] * G : giro != null ? giro : hashP(k, ci * 16 + 6) * 6.2832);
        if (sigue > 0) { _q2.setFromUnitVectors(UP, nrm); _q2.slerp(new THREE.Quaternion(), 1 - sigue); _q.premultiply(_q2); }
        _p.set(x, y, z); _s.set(sc, sc * (0.85 + 0.3 * hashP(k, ci * 16 + 7)), sc);
        _m.compose(_p, _q, _s);
        const tono = 0.5 + 0.5 * fbm(x / 9, z / 9, ci + 40);
        _c.setRGB(1, 1, 1).lerp(cp.tinte || (e.raiz ? LOC("#f4f0b0") : LOC("#ffffff")), 0.35 * tono).multiplyScalar(0.86 + 0.24 * hashP(k, ci * 16 + 8));
        const suelo = SUELO.colorEn ? SUELO.colorEn(x, z) : SUELO_DEF;
        const dL = rr + (hashP(k, ci * 16 + 9) - 0.5) * rDet * 0.8;
        lista.push({ m: _m.clone(), c: _c.clone(), s: suelo, lod: lodBajo && !ex && dL > rDet ? 0 : 1, v: Math.floor(hashP(k, ci * 16 + 10) * nVar), x, z });
      };
      if (cp.puntos) cp.puntos.forEach((q, i) => poner(q[0], q[1], 9e6 + i, q));
      else if (cp.hileras) {
        const hr = cp.hileras, sep = hr.separacion || 0.8, paso = hr.paso || 1 / Math.sqrt(dens), a = (hr.rumbo || 0) * G, co = Math.cos(a), si = Math.sin(a);
        const bx = caja(area) || [F[0] - alc, F[0] + alc, F[1] - alc, F[1] + alc], R = Math.hypot(bx[1] - bx[0], bx[3] - bx[2]) / 2, cx = (bx[0] + bx[1]) / 2, cz = (bx[2] + bx[3]) / 2;
        for (let j = -Math.ceil(R / sep); j <= Math.ceil(R / sep); j++) for (let i = -Math.ceil(R / paso); i <= Math.ceil(R / paso); i++) {
          const k = (j + 5000) * 10007 + i + 5000, u = i * paso + (hashP(k, ci * 16 + 1) - 0.5) * paso * 0.35, v = j * sep + (hashP(k, ci * 16 + 2) - 0.5) * sep * 0.12;
          if (hashP(k, ci * 16 + 11) < (hr.fallas || 0.04)) continue;
          poner(cx + u * co + v * si, cz - u * si + v * co, k, null, e.alinear ? a + (hashP(k, ci * 16 + 12) - 0.5) * 0.25 : null);
        }
      } else {
        const celda = 1 / Math.sqrt(Math.max(1e-6, dens));
        let bx = caja(area) || [F[0] - alc, F[0] + alc, F[1] - alc, F[1] + alc];
        bx = [Math.max(bx[0], F[0] - alc), Math.min(bx[1], F[0] + alc), Math.max(bx[2], F[1] - alc), Math.min(bx[3], F[1] + alc)];
        const i0 = Math.floor(bx[0] / celda), i1 = Math.ceil(bx[1] / celda), j0 = Math.floor(bx[2] / celda), j1 = Math.ceil(bx[3] / celda);
        if ((i1 - i0) * (j1 - j0) > 4e6) console.warn("[vegetacion] siembra demasiado densa: " + nombre);
        for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
          const k = Math.imul(j + 65536, 131071) + i + 65536;
          poner((i + hashP(k, ci * 16 + 1)) * celda, (j + hashP(k, ci * 16 + 2)) * celda, k);
        }
      }
      // mallas por (detalle, variante, parcela de terreno): la cámara descarta las parcelas fuera de cuadro
      const tam = Math.max(12, alc / 2.2), grupos = new Map();
      for (const it of lista) { const kk = it.lod + "|" + it.v + "|" + Math.floor(it.x / tam) + "|" + Math.floor(it.z / tam); (grupos.get(kk) || grupos.set(kk, []).get(kk)).push(it); }
      const lodV = new THREE.Vector4(cp.desvanecer ? cp.desvanecer[0] : alc * (e.grande ? 0.75 : 0.5), cp.desvanecer ? cp.desvanecer[1] : alc * 0.98, 0, 0);
      if (op.sinDesvanecer) lodV.set(1e5, 2e5, 0, 0);
      const mats = [material(e, true, lodV), material(e, true, lodV)];
      for (const [kk, its] of grupos) {
        const [lod, v] = kk.split("|").map(Number);
        const base = proto(nombre, lod, v, cp.extra || null);
        const geo = new THREE.BufferGeometry();
        for (const nm in base.attributes) geo.setAttribute(nm, base.attributes[nm]);
        geo.boundingSphere = base.boundingSphere; geo.boundingBox = base.boundingBox;
        const aS = new Float32Array(its.length * 3);
        its.forEach((it, i) => { aS[i * 3] = it.s.r; aS[i * 3 + 1] = it.s.g; aS[i * 3 + 2] = it.s.b; });
        geo.setAttribute("aSuelo", new THREE.InstancedBufferAttribute(aS, 3));
        const im = new THREE.InstancedMesh(geo, mats[lod], its.length);
        its.forEach((it, i) => { im.setMatrixAt(i, it.m); im.setColorAt(i, it.c); });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.computeBoundingSphere(); im.boundingSphere.radius += e.alto * 0.5;
        im.castShadow = !!e.sombra && lod === 1 && op.sombras !== false; im.receiveShadow = true;
        im.name = `vegetacion-${nombre}-${lod}-${v}`;
        im.userData.especie = nombre;
        g.add(im); mallas.push(im);
      }
      api.conteo[cp.id || nombre] = (api.conteo[cp.id || nombre] || 0) + lista.length;
      return lista.length;
    }
    if (vari === "campo" || vari === "pasto") {
      prepararSuelo();
      const W = op.ancho || 6, D = op.fondo || 6;
      if (!op.area && !op.suelo && !op.alturaEn) op.area = { ancho: W, fondo: D };
      const bx = caja(op.area);
      if (bx && !op.foco) F = [(bx[0] + bx[1]) / 2, (bx[2] + bx[3]) / 2];
      ALC = op.alcance || (bx ? Math.hypot(bx[1] - bx[0], bx[3] - bx[2]) / 2 + 0.5 : 60);
      if (!op.alcance && !op.suelo) op.sinDesvanecer = op.sinDesvanecer == null ? true : op.sinDesvanecer;
      let lst = op.especies;
      if (vari === "pasto" || !lst) {
        const tipo = TIPOS[op.tipo] ? op.tipo : "medio", sil = op.silvestres == null ? (tipo === "alto" ? 0.08 : 0) : op.silvestres;
        lst = [{ especie: TIPOS[tipo] }];
        if (sil > 0) {
          const fl = est === "invierno" ? [] : ["margarita", "amapola", "diente_leon", "lavanda"].slice(0, tipo === "seco" ? 1 : 4);
          fl.forEach((f, i) => lst.push({ especie: f, densidad: ESP[f].dens * sil * 8 * [1, 0.7, 0.6, 0.35][i], parche: [6 + i * 3, 0.52] }));
          if (tipo !== "seco") lst.push({ especie: "trebol", densidad: 0.5 * sil * 6, parche: [4, 0.55] });
        }
        if (vari === "campo" && op.especies) lst = op.especies;
      }
      lst.map((x) => (typeof x === "string" ? { especie: x } : x)).forEach((cp) => { capas.push(cp); sembrarCapa(cp, capas.length); });
      if (vari === "pasto" && op.base !== false && !op.suelo && !op.alturaEn && op.area && op.area.radio == null && !op.area.poligono) {
        const h = 0.03, losa = new THREE.BoxGeometry(op.area.ancho, h, op.area.fondo, 8, 1, 8); losa.translate(0, h / 2 - 0.012, 0);
        const cb = CES[0].clone().multiplyScalar(0.62);
        K.pintar(losa, (q) => cb.clone().multiplyScalar(0.9 + 0.1 * Math.sin(q.x * 3.1 + q.z * 2.3)));
        const ml = K.malla(losa, K.mat("mate", "#ffffff", { vertexColors: true, roughness: 0.95 }), false); g.add(ml); api.partes.base = ml;
      }
      api.sembrar = (cp) => { cp = typeof cp === "string" ? { especie: cp } : cp; capas.push(cp); return sembrarCapa(cp, capas.length); };
      api.alcance = ALC;
    }

    // ------------------------------------------------------------------ pisadas, viento y crecer (función de t)
    const pisadas = [];
    api.pisar = function (punto, radio, o) {
      o = o || {};
      const p = Array.isArray(punto) ? punto : [punto.x, punto.z];
      const h = { x: p[0], z: p[1], radio: radio || 0.5, fuerza: o.fuerza == null ? 1 : o.fuerza };
      if (pisadas.length >= 12) pisadas.shift();
      pisadas.push(h);
      return h;
    };
    api.soltar = (h) => { const i = pisadas.indexOf(h); if (i >= 0) pisadas.splice(i, 1); };
    api.pisadas = pisadas;
    K.alCuadro((t) => {
      const src = op.fuente || api;
      UNI.uT.value = t;
      UNI.uViento.value = Math.max(0, src.viento == null ? api.viento : src.viento);
      const a = (src.direccionViento == null ? api.direccionViento : src.direccionViento) * G;
      UNI.uDir.value.set(Math.sin(a), Math.cos(a));
      UNI.uCrecer.value = api.crecer;
      for (let i = 0; i < 12; i++) { const h = pisadas[i]; if (h) UNI.uPis.value[i].set(h.x, h.z, h.radio, clamp(h.fuerza, 0, 1)); else UNI.uPis.value[i].w = 0; }
      if (op.fuente && op.fuente.nieblaBaja != null) UNI.uNB.value.set(clamp(op.fuente.nieblaBaja, 0, 1), 55, (SUELO && SUELO.nivelAgua != null ? SUELO.nivelAgua : 0) + 0.2, 2.6);
    });
    api.especies = Object.keys(ESP).filter((k) => k !== "cesped_jardin");
    api.grupo = g;
    return api;
  }
});
