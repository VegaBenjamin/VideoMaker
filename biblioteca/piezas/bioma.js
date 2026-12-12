/* BIBLIOTECA · bioma — un paisaje natural completo listo para rodar: relieve (pieza `terreno`) + cobertura
 * instanciada (árboles de la pieza `arbol`, rocas y bloques de hielo aquí; pasto, flores, helechos, cactus, juncos,
 * nenúfares, cultivos silvestres, algas… con la siembra de la pieza `vegetacion`, variante campo) + atmósfera propia (lugar, niebla, tinte, nubes y bruma baja de la pieza `entorno`). Diez biomas: desierto,
 * bosque, selva, pradera (sabana), montana (nevada), tundra, costa, oceano, volcanico, pantano.
 * Delega: cielo, sol/luna, hora, niebla y horizonte → entorno (lo crea, o usa el que le pases); suelo, agua,
 *   oleaje, zonas planas y alturas → terreno; árboles → arbol (api.prototipo(), instanciados, mismo viento que arbol);
 *   vegetación baja → vegetacion (campo sobre el terreno: se desvanece hacia el color del suelo, sin línea de corte).
 * Origen = centro de la zona de rodaje; la cobertura es más fina cerca de `foco` y se aclara con la distancia
 * (LOD: árbol completo < 70 m, detalle bajo < 260 m, silueta barata hasta ~0,8 × alcance; los árboles ralos —sabana,
 * pradera, costa, pantano— llegan con su silueta casi hasta la niebla total). Más allá, el TERRENO pinta copas y
 * matas con la misma distribución y color que la vegetación 3D (api.cobertura del terreno) y, en bosque, selva,
 * montaña y pantano, levanta un dosel en relieve: masa arbolada continua hasta el horizonte, sin línea de corte.
 * Bajo cada árbol y arbusto cercano hay una mancha de tierra y hojarasca y su sombra de contacto (fuera del mapa de
 * sombras del sol). El suelo cambia por bioma: humedad por drenaje, orientación al sol, cursos secos, senderos,
 * afloramientos, derivas de flores (pradera en primavera, montaña), pasto que ondula con el viento.
 * El borde nunca entra en cuadro: el terreno llega hasta la niebla total del entorno y su relieve se desvanece antes del borde.
 * Requiere entorno.js, terreno.js, arbol.js y vegetacion.js cargados; solo usa V (vm-3d.js).
 * Vegetación por bioma: pradera (pasto alto, margaritas, amapolas, dientes de león, trébol; en verano = sabana:
 *   pastizal dorado, matas, arbustos secos; en otoño pasto seco), bosque (helechos, hojarasca, musgo, hongos, ramas,
 *   troncos caídos, tocones), selva (helechos densos, monstera, bananos, lianas colgadas de los árboles cercanos),
 *   desierto (saguaros, chumberas, biznagas, agaves, suculentas, matas secas, plantas rodadoras), costa (pasto de duna
 *   tras la playa, palmeras), pantano (juncos en la orilla, totoras y nenúfares en el agua, mangles), tundra (pasto
 *   ralo, brezo, musgo), montaña (pradera alpina con flores y brezo bajo la nieve; solo roca arriba), volcánico (alguna
 *   mata pionera), costa y océano (algas y coral en el fondo, para cámaras bajo el agua).
 *
 * const b = VMBiblioteca.crear("bioma", {en: V, bioma: "desierto", hora: "tarde", semilla: 2}).api;
 * b.aplanar({centro: [0, 0], radio: 600, nivel: -0.3, borde: 300});   // asentar una ciudad, un pueblo, una casa
 * b.posar(persona.grupo);                                             // y del suelo bajo su origen
 * Parámetros: bioma · hora y nubosidad (→ entorno; null = las del bioma) · estacion (primavera | verano | otono |
 *   invierno; null = la del bioma: bosque, pradera y montaña cambian de color, hojas y nieve) · densidad (factor
 *   de toda la cobertura, 1) · cobertura ({arboles, arbustos, pasto, flores, rocas, cactus}: factores por clase;
 *   pasto incluye helechos, juncos y demás plantas bajas) · viento
 *   (0…1+, 0,35) · direccionViento (°; también orienta dunas y olas) · alcance (m de niebla total; null = del
 *   lugar; súbelo para piezas de km: ciudad) · niebla (factor; null = del bioma) · tinte (color de cielo y niebla;
 *   null = del bioma) · tipo (relieve del terreno; null = del bioma) · relieve (factor de altura, 1) · oleaje
 *   (costa/océano) · nieblaBaja (0…1; null = del bioma: selva y pantano) · aplanar (lista de zonas, ver api) ·
 *   claros (lista de {centro: [x, z], radio}: sin vegetación, sin aplanar) · foco ([x, z]: centro del detalle) ·
 *   detalle ("alto" | "medio" | "bajo": radios del LOD) · entorno (api de un entorno ya creado; null = lo crea) ·
 *   terreno (opciones extra para la pieza terreno: orilla, rio, colores, nieve…) · cactus (desierto: true) ·
 *   sombras (true: la cobertura cercana proyecta sombra) · encuadre ([x, y, z]: centro al que mira `biblioteca hoja`) ·
 *   semilla. Detalle: el pasto llega a 110 / 80 / 55 m (alto / medio / bajo) y se desvanece en su última mitad.
 * Presets: los diez biomas y sabana, bosque_otono, bosque_invierno, playa_tropical, desierto_canon, glaciar.
 * api: ANIMABLES viento, direccionViento (pasto, árboles y olas), hora (entorno: VM.tl.to(b, {hora: 20})),
 *   oleaje, nieblaBaja · entorno · terreno (apis) · alturaEn(x, z) · normalEn · pendienteEn · posar(obj, {huella,
 *   hundir, inclinar}) · aplanar({centro, radio | rect, rumbo, nivel, borde}) → {nivel} (quita la cobertura de la
 *   zona) · claro({centro, radio}) · colorSuelo() → THREE.Color del suelo base (para el suelo de otras piezas) ·
 *   colorEn(x, z) → THREE.Color del suelo en ese punto · colores (capas del terreno) · radioSeguro · conteo {clase o
 *   especie: instancias} · vegetacion (api del campo de vegetación; se rehace tras aplanar o claro) · pisar([x, z],
 *   radio, {fuerza}) → pisada (tumba el pasto: huellas, objetos apoyados; la fuerza es ANIMABLE; se pierde si luego
 *   se aplana) · partes {terreno, entorno, clases} · PARA EL ENTORNO: colorLejano() → THREE.Color medio del suelo lejano
 *   (con la vegetación pintada) · alturaMax (m) · alturaMaxEn(r0, r1) → m · extension (m, radio del terreno).
 */
VMBiblioteca.definir("bioma", /*META*/{
  "id": "bioma",
  "nombre": "Bioma (paisaje natural completo)",
  "categoria": "lugares",
  "etiquetas": ["bioma", "paisaje", "naturaleza", "desierto", "dunas", "cactus", "bosque", "selva", "jungla", "pradera", "sabana", "pasto", "montana", "nieve", "tundra", "polar", "hielo", "costa", "playa", "palmeras", "oceano", "mar", "olas", "volcan", "volcanico", "lava", "pantano", "cienaga", "juncos", "rocas", "exterior"],
  "descripcion": "Paisaje natural completo sin bordes: relieve con texturas por pendiente y altura, cobertura instanciada con nivel de detalle (árboles, arbustos, pasto con viento, rocas, cactus, juncos, hielo) y atmósfera propia sobre la pieza entorno; diez biomas combinables con ciudad, casa, calle, auto o persona mediante zonas aplanadas.",
  "dimensiones": {"radioSeguro": "≈ 0,25 × alcance (130–175 m)", "radio": "1,8 × alcance (≈ 1 km)", "nota": "cobertura detallada en ~70 m alrededor de foco; relieve hasta 13 m (dunas), 320 m (montaña), 260 m (volcán)"},
  "apoyo": "origen en el centro de la zona de rodaje; la altura del suelo en cada punto la da api.alturaEn(x, z)",
  "requiere": ["entorno", "terreno", "arbol", "vegetacion"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "bioma": {"defecto": "pradera", "tipo": "texto", "opciones": ["desierto", "bosque", "selva", "pradera", "montana", "tundra", "costa", "oceano", "volcanico", "pantano"]},
    "hora": {"defecto": null, "tipo": "texto|numero", "opciones": ["dia", "amanecer", "manana", "tarde", "atardecer", "anochecer", "noche", "nublado"]},
    "nubosidad": {"defecto": null, "tipo": "numero 0-1"},
    "estacion": {"defecto": null, "tipo": "texto", "opciones": ["primavera", "verano", "otono", "invierno"]},
    "densidad": {"defecto": 1, "tipo": "numero"},
    "cobertura": {"defecto": null, "tipo": "objeto"},
    "viento": {"defecto": 0.35, "tipo": "numero 0-1"},
    "direccionViento": {"defecto": 30, "tipo": "numero (grados)"},
    "alcance": {"defecto": null, "tipo": "numero (m)"},
    "niebla": {"defecto": null, "tipo": "numero"},
    "tinte": {"defecto": null, "tipo": "color"},
    "tipo": {"defecto": null, "tipo": "texto", "opciones": ["llano", "lomas", "dunas", "montanoso", "canon", "costa", "valle", "volcan", "pantano", "oceano"]},
    "relieve": {"defecto": 1, "tipo": "numero"},
    "oleaje": {"defecto": null, "tipo": "numero 0-1.5"},
    "nieblaBaja": {"defecto": null, "tipo": "numero 0-1"},
    "aplanar": {"defecto": [], "tipo": "lista"},
    "claros": {"defecto": [], "tipo": "lista"},
    "foco": {"defecto": [0, 0], "tipo": "[x, z]"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "medio", "bajo"]},
    "entorno": {"defecto": null, "tipo": "api de entorno"},
    "terreno": {"defecto": null, "tipo": "objeto"},
    "cactus": {"defecto": true, "tipo": "booleano"},
    "sombras": {"defecto": true, "tipo": "booleano"},
    "encuadre": {"defecto": null, "tipo": "[x, y, z]", "doc": "centro al que mira `biblioteca hoja` (cumbres, conos); null = el suelo del centro"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["desierto", "bosque", "selva", "pradera", "montana", "tundra", "costa", "oceano", "volcanico", "pantano"],
  "presets": {
    "desierto": {"bioma": "desierto"}, "bosque": {"bioma": "bosque"}, "selva": {"bioma": "selva"}, "pradera": {"bioma": "pradera"},
    "montana": {"bioma": "montana"}, "tundra": {"bioma": "tundra"}, "costa": {"bioma": "costa"}, "oceano": {"bioma": "oceano"},
    "volcanico": {"bioma": "volcanico"}, "pantano": {"bioma": "pantano"},
    "sabana": {"bioma": "pradera", "estacion": "verano", "hora": "tarde"},
    "bosque_otono": {"bioma": "bosque", "estacion": "otono"},
    "bosque_invierno": {"bioma": "bosque", "estacion": "invierno"},
    "playa_tropical": {"bioma": "costa", "hora": "manana", "oleaje": 0.5},
    "desierto_canon": {"bioma": "desierto", "tipo": "canon", "cactus": false},
    "glaciar": {"bioma": "tundra", "tipo": "montanoso", "relieve": 0.6}
  },
  "animaciones": ["viento", "direccionViento", "hora (entorno)", "oleaje", "nieblaBaja"],
  "muestras": [
    {"titulo": "desierto", "opciones": {"bioma": "desierto", "detalle": "medio", "encuadre": [0, 4.8, 0]}, "vista": {"az": 120, "el": 5, "dist": 18}},
    {"titulo": "bosque", "opciones": {"bioma": "bosque", "detalle": "medio", "claros": [{"centro": [0, 0], "radio": 22}]}, "vista": {"az": 30, "el": 9, "dist": 17}},
    {"titulo": "selva", "opciones": {"bioma": "selva", "detalle": "medio", "claros": [{"centro": [0, 0], "radio": 12}]}, "vista": {"az": 30, "el": 7, "dist": 17}},
    {"titulo": "pradera", "opciones": {"bioma": "pradera", "detalle": "medio"}, "vista": {"az": 40, "el": 6, "dist": 14}},
    {"titulo": "montaña", "opciones": {"bioma": "montana", "detalle": "medio", "encuadre": [0, 60, 0]}, "vista": {"az": 160, "el": 3, "dist": 260}},
    {"titulo": "tundra", "opciones": {"bioma": "tundra", "detalle": "medio"}, "vista": {"az": 30, "el": 7, "dist": 16}},
    {"titulo": "costa", "opciones": {"bioma": "costa", "detalle": "medio"}, "vista": {"az": 170, "el": 7, "dist": 44}},
    {"titulo": "océano", "opciones": {"bioma": "oceano", "detalle": "medio"}, "vista": {"az": 30, "el": 6, "dist": 30}},
    {"titulo": "volcánico", "opciones": {"bioma": "volcanico", "detalle": "medio", "niebla": 0.5, "alcance": 1100, "encuadre": [150, 115, -260]}, "vista": {"az": 0, "el": 3, "dist": 600}},
    {"titulo": "pantano", "opciones": {"bioma": "pantano", "detalle": "medio", "claros": [{"centro": [0, 0], "radio": 7}]}, "vista": {"az": 30, "el": 6, "dist": 16}},
    {"titulo": "sabana", "opciones": {"preset": "sabana", "detalle": "medio"}, "vista": {"az": 40, "el": 5, "dist": 16}},
    {"titulo": "bosque · otoño", "opciones": {"preset": "bosque_otono", "detalle": "medio", "claros": [{"centro": [0, 0], "radio": 22}]}, "vista": {"az": 30, "el": 9, "dist": 17}}
]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema, G = K.G;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const suave = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const nocturno = /^nocturno/.test(T.nombre || "");
  const semilla = op.semilla | 0;
  const H = (n, s) => K.hash(n, semilla * 7919 + s);

  // ------------------------------------------------------------------ definición de los biomas
  const B = {
    desierto: { lugar: "desierto", tipo: "dunas", aspecto: "arena", niebla: 1.15, tinte: "#efd2a6", tinteF: 0.18, estacion: "verano" },
    bosque: { lugar: "campo", tipo: "lomas", relieve: 0.55, aspecto: "bosque", estacion: "verano", nubosidad: 0.35 },
    selva: { lugar: "campo", tipo: "lomas", relieve: 1.1, aspecto: "selva", estacion: "verano", niebla: 1.6, tinte: "#cfe3c8", tinteF: 0.3, nubosidad: 0.55, nieblaBaja: 0.5 },
    pradera: { lugar: "campo", tipo: "lomas", relieve: 0.45, aspecto: "pradera", estacion: "primavera", nubosidad: 0.25 },
    montana: { lugar: "nieve", tipo: "montanoso", aspecto: "montana", estacion: "primavera", hora: 11.5, nubosidad: 0.25, niebla: 0.75 },
    tundra: { lugar: "nieve", tipo: "lomas", relieve: 0.3, aspecto: "tundra", estacion: "invierno", hora: 10.2, tinte: "#cfe0f2", tinteF: 0.3, niebla: 1.2, nubosidad: 0.45 },
    costa: { lugar: "costa", tipo: "costa", aspecto: "costa", estacion: "verano", oleaje: 0.6, nubosidad: 0.15 },
    oceano: { lugar: "costa", tipo: "oceano", aspecto: "costa", estacion: "verano", oleaje: 1.1, nubosidad: 0.3 },
    volcanico: { lugar: "desierto", tipo: "volcan", aspecto: "volcanico", estacion: "verano", tinte: "#a08f86", tinteF: 0.3, niebla: 1.2, nubosidad: 0.55 },
    pantano: { lugar: "campo", tipo: "pantano", aspecto: "pantano", estacion: "verano", tinte: "#a9b59c", tinteF: 0.35, niebla: 1.5, nubosidad: 0.7, nieblaBaja: 0.6 },
  };
  const nombre = B[op.bioma] ? op.bioma : "pradera";
  if (!B[op.bioma]) console.warn(`[bioma] bioma «${op.bioma}» desconocido; se usa pradera`);
  const D = B[nombre];
  const est = op.estacion || D.estacion;
  const DET = { alto: [70, 260, 0.8], medio: [50, 200, 0.62], bajo: [30, 140, 0.45] }[op.detalle] || [70, 260, 0.8];
  const FOCO = op.foco || [0, 0];
  const DENS = op.densidad == null ? 1 : op.densidad, COB = op.cobertura || {};
  const DIRV = op.direccionViento == null ? 30 : op.direccionViento;

  // ------------------------------------------------------------------ entorno y terreno
  const g = new THREE.Group(); g.name = "bioma-" + nombre;
  let ent = op.entorno || null;
  if (!ent) {
    // relieve lejano del entorno, más allá del terreno, coherente con el bioma (el entorno esconde el horizonte)
    const FONDO = { pradera: ["colinas"], bosque: ["colinas", "bosque"], selva: ["bosque"], pantano: ["bosque"], desierto: ["dunas", "montanas"],
      montana: ["colinas", "montanas"], tundra: ["montanas"], costa: ["colinas"], oceano: "ninguno", volcanico: ["montanas"] };
    const oe = { en: V, tema: T, lugar: D.lugar, fondo: op.fondo || FONDO[nombre] || "ninguno", agregar: false, semilla };
    if (op.bruma) oe.bruma = op.bruma;
    if (op.visibilidad) oe.visibilidad = op.visibilidad;
    if (op.hora != null) oe.hora = op.hora; else if (D.hora != null && !nocturno) oe.hora = D.hora;
    oe.nubosidad = op.nubosidad != null ? op.nubosidad : D.nubosidad != null ? D.nubosidad : null;
    if (op.alcance) oe.alcance = op.alcance;
    if (op.alcanceSombra) oe.alcanceSombra = op.alcanceSombra;   // escenas de kilómetros (una ciudad): sombras en toda la zona
    oe.niebla = op.niebla || D.niebla || 1;
    const tinte = op.tinte || D.tinte;
    // el tinte del bioma (calima, humedad, ceniza) es de día; de noche apenas se nota
    const deNoche = (oe.hora == null && nocturno) || oe.hora === "noche" || oe.hora === "anochecer" || (typeof oe.hora === "number" && (oe.hora > 20.3 || oe.hora < 5.8));
    if (tinte) { oe.tinte = tinte; oe.tinteFuerza = (op.tinte ? 0.25 : D.tinteF || 0.25) * (deNoche ? 0.25 : 1); }
    ent = VMBiblioteca.crear("entorno", oe).api;
    g.add(ent.grupo);
  }
  const ALC = ent.alcance;
  const tipoT = op.tipo || D.tipo;
  const ot = Object.assign({ en: V, tema: T, entorno: ent, tipo: tipoT, aspecto: D.aspecto, relieve: (op.relieve == null ? 1 : op.relieve) * (D.relieve || 1),
    direccion: DIRV, semilla, agregar: false, nieblaBaja: op.nieblaBaja != null ? op.nieblaBaja : D.nieblaBaja || 0, focos: [FOCO] },
  op.oleaje != null || D.oleaje != null ? { oleaje: op.oleaje != null ? op.oleaje : D.oleaje } : {}, op.terreno || {});
  // línea de nieve de la montaña por estación (invierno: todo nevado salvo la roca empinada)
  if (nombre === "montana" && !(op.terreno && op.terreno.nieve != null)) ot.nieve = { invierno: -40, primavera: 150, verano: 215, otono: 175 }[est] || 150;
  if (nombre === "pradera" && est === "verano") ot.colores = Object.assign({ base: "#a4a052", base2: "#c3ad5e", mancha: "#9a7b4f" }, ot.colores || {});
  if (nombre === "pradera" && est === "otono") ot.colores = Object.assign({ base: "#8d8a48", base2: "#a99852" }, ot.colores || {});
  if ((nombre === "bosque" || nombre === "pradera") && est === "invierno") ot.colores = Object.assign({ base: "#e4ebf2", base2: "#d4dde7", mancha: "#6e6a52" }, ot.colores || {});
  if (nombre === "bosque" && est === "otono") ot.colores = Object.assign({ base: "#6d6a36", base2: "#8a6a35", mancha: "#7a4e2a" }, ot.colores || {});
  if (op.aplanar && [].concat(op.aplanar).length) ot.aplanar = [].concat(ot.aplanar || [], op.aplanar);
  const ter = VMBiblioteca.crear("terreno", ot).api;
  g.add(ter.grupo);
  const claros = [].concat(op.claros || []).map((c) => ({ centro: c.centro || [0, 0], radio: c.radio || 10 }));

  // ------------------------------------------------------------------ viento compartido (función de t)
  const UV = { uT: { value: 0 }, uViento: { value: 0.35 }, uDir: { value: new THREE.Vector2(Math.sin(DIRV * G), Math.cos(DIRV * G)) }, uNB: { value: new THREE.Vector4(0, 55, 0.2, 2.6) } };
  const GLSL_V = `
    uniform float uT, uViento, uAlto, uAmpT, uAmpC, uFrec; uniform vec2 uDir; varying vec3 vMundo;`;
  const GLSL_V_MAIN = `
    { vec3 ip = vec3(0.0); vec3 c0 = vec3(1.0, 0.0, 0.0), c1 = vec3(0.0, 1.0, 0.0), c2 = vec3(0.0, 0.0, 1.0);
      #ifdef USE_INSTANCING
      ip = instanceMatrix[3].xyz; c0 = instanceMatrix[0].xyz; c1 = instanceMatrix[1].xyz; c2 = instanceMatrix[2].xyz;
      #endif
      ip = (modelMatrix * vec4(ip, 1.0)).xyz;
      float ph = fract(sin(dot(ip.xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832;
      float tt = uT - dot(ip.xz, uDir) / 6.0, w = 6.2832 * uFrec;
      float osc = 0.55 * sin(w * tt + ph) + 0.3 * sin(2.13 * w * tt + ph * 1.3) + 0.15 * sin(4.7 * w * tt + ph * 2.1);
      float osc2 = 0.6 * sin(w * tt - 0.6 + ph) + 0.4 * sin(2.9 * w * tt + ph * 0.7);
      float raf = 0.5 + 0.5 * sin(6.2832 * 0.11 * tt + ph * 0.5);
      float amp = uViento * (0.5 + 0.5 * raf);
      float ang = radians(uAmpT * amp * (0.55 + 0.6 * osc) + uAmpC * amp * (0.45 + 0.8 * osc2) * 0.6);
      float hy = clamp(transformed.y / uAlto, 0.0, 1.6), b = hy * hy;
      vec3 wd = vec3(uDir.x, 0.0, uDir.y), ld = vec3(dot(c0, wd), dot(c1, wd), dot(c2, wd)) / max(length(c0), 1e-4);
      transformed += ld * (b * uAlto * sin(ang));
      transformed.y -= b * uAlto * (1.0 - cos(ang));
      #ifdef USE_INSTANCING
      vMundo = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
      #else
      vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;
      #endif
    }`;
  const NB = `
    #ifdef USE_FOG
    { float dd = length(vMundo - cameraPosition);
      float hf = uNB.x * (1.0 - exp(-dd / uNB.y)) * exp(-max(vMundo.y - uNB.z, 0.0) / uNB.w) * (1.0 - smoothstep(250.0, 700.0, dd)) * exp(-max(cameraPosition.y - uNB.z - 4.0, 0.0) / 45.0);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, clamp(hf, 0.0, 0.92)); }
    #endif`;
  // clona el material y le añade viento (alto = altura del prototipo, ampT/ampC en grados como arbol) y bruma baja
  function conViento(mat, o) {
    const m = mat.clone();
    const u = { uAlto: { value: o.alto || 1 }, uAmpT: { value: o.ampT || 0 }, uAmpC: { value: o.ampC || 0 }, uFrec: { value: o.frec || 0.3 } };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, UV, u);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + GLSL_V)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + GLSL_V_MAIN);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vMundo; uniform vec4 uNB;")
        .replace("#include <fog_fragment>", "#include <fog_fragment>\n" + NB);
      if (o.shader) o.shader(sh, UV);          // vaivén de ramas y racimos del árbol (arbol.prototipo().shader)
    };
    m.customProgramCacheKey = () => "bioma-viento" + (o.shader ? "-ramas" : "");
    return m;
  }

  // ------------------------------------------------------------------ prototipos
  // Cada prototipo: {partes: [{geo, mat}], alto, radio (tronco), clase}
  // caja de la «zona de rodaje» (la usa `biblioteca hoja` para encuadrar): ±20 m en el suelo, o centrada en `encuadre`
  const ENC = op.encuadre;
  const CAJA = ENC ? new THREE.Box3(new THREE.Vector3(ENC[0] - 20, -1, ENC[2] - 20), new THREE.Vector3(ENC[0] + 20, 2 * ENC[1] + 1, ENC[2] + 20))
    : new THREE.Box3(new THREE.Vector3(-20, 0, -20), new THREE.Vector3(20, 6, 20));
  function protoArbol(o, viento) {
    const a = VMBiblioteca.crear("arbol", Object.assign({ en: V, tema: T, agregar: false, sombra: 0, viento: 0 }, o)).api;
    const pr = a.prototipo(), w = pr.viento;
    const partes = pr.partes.filter((x) => x.rol !== "suelo").map((x) => ({ geo: x.geo, mat: viento !== false ? conViento(x.mat, { alto: pr.alto, ampT: w.ampT, ampC: w.ampC, frec: w.frec, shader: typeof pr.shader === "function" ? pr.shader : null }) : x.mat }));
    a.grupo.traverse((x) => { if (x.isMesh && x.geometry) x.geometry.dispose(); });
    return { partes, alto: pr.alto, radio: pr.radio || 0.15, copa: pr.copa || 1 };
  }
  // silueta lejana barata: copa (icosaedro o cono) + tronco, color por vértice
  function protoLejano(tipo, cFol, cTr, alto) {
    const ht = tipo === "acacia" ? 0.82 : 0.45;
    const tr = new THREE.CylinderGeometry(alto * 0.03, alto * 0.045, alto * ht, 5, 1).translate(0, alto * ht / 2, 0);
    let copa;
    if (tipo === "conifera") copa = new THREE.ConeGeometry(alto * 0.2, alto * 0.82, 7, 1).translate(0, alto * 0.18 + alto * 0.41, 0);
    else if (tipo === "acacia") copa = new THREE.IcosahedronGeometry(alto * 0.42, 1).scale(1.55, 0.3, 1.55).translate(0, alto * 0.86, 0);
    else copa = new THREE.IcosahedronGeometry(alto * 0.34, 1).scale(1.1, 0.85, 1.1).translate(0, alto * 0.66, 0);
    K.pintar(tr, cTr); K.pintar(copa, (p) => cFol.clone().multiplyScalar(0.8 + 0.35 * clamp((p.y - alto * 0.4) / (alto * 0.6), 0, 1)));
    const geo = K.fusionar([tr, copa]); geo.computeVertexNormals();
    const mat = conViento(K.mat("mate", "#ffffff", { vertexColors: true, roughness: 0.9, flatShading: true }), { alto, ampT: 1.2, ampC: 1, frec: 0.25 });
    return { partes: [{ geo, mat }], alto, radio: alto * 0.04 };
  }
  function protoRoca(s, o) {
    const geo = new THREE.IcosahedronGeometry(1, 3), p = geo.attributes.position, v = new THREE.Vector3();
    const r1 = K.aleatorio(semilla * 31 + s * 7 + 3), f = [0.6 + r1() * 0.5, 0.45 + r1() * 0.35, 0.6 + r1() * 0.45], ph = [r1() * 9, r1() * 9, r1() * 9];
    const plano = new THREE.Vector3(r1() - 0.5, 1, r1() - 0.5).normalize();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      let d = 1 + 0.22 * Math.sin(v.x * 2.1 + ph[0]) * Math.sin(v.y * 2.7 + ph[1]) + 0.12 * Math.sin(v.z * 4.3 + ph[2] + v.x * 2.0) + 0.05 * Math.sin(v.x * 9 + v.y * 7 + ph[1]);
      v.multiplyScalar(d);
      const k = v.dot(plano); if (k > 0.55) v.addScaledVector(plano, (0.55 - k) * 0.7);       // cara de fractura
      v.set(v.x * f[0], v.y * f[1], v.z * f[2]);
      if (v.y < -0.25 * f[1]) v.y = -0.25 * f[1] - (v.y + 0.25 * f[1]) * 0.15;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.translate(0, 0.25 * f[1], 0);
    geo.computeVertexNormals(); K.soldar(geo, 1e3);
    const base = o.color.clone(), musgo = o.musgo ? K.color(o.musgo) : null;
    K.pintar(geo, (q, n) => {
      const c = base.clone().multiplyScalar(0.78 + 0.32 * (0.5 + 0.5 * Math.sin(q.x * 5.1 + q.z * 3.3 + q.y * 7.0)) + 0.12 * q.y);
      if (musgo && n.y > 0.45) c.lerp(musgo, suave(0.45, 0.85, n.y) * 0.75);
      if (o.polvo) c.lerp(K.color(o.polvo), suave(0.55, 0.95, n.y) * 0.45);
      return c;
    });
    const mat = conViento(K.mat("mate", "#ffffff", Object.assign({ vertexColors: true, roughness: o.rug || 0.88 }, o.extra || {})), { alto: 1, ampT: 0, ampC: 0 });
    return { partes: [{ geo, mat }], alto: f[1] * 1.25, radio: 0 };
  }
  // ------------------------------------------------------------------ colores de la cobertura
  const C = (x) => K.color(x);
  const rocaCol = ter.colores.roca.clone().lerp(ter.colores.base, nombre === "desierto" ? 0.25 : 0.1);

  // ------------------------------------------------------------------ clases instanciadas aquí: árboles, arbustos de arbol, rocas, hielo
  // densidad = instancias por 100 m²; r = radio máximo (m); filtro(x, z, i) → probabilidad 0…1 (i: {h, pend, prof, d})
  const NV = ter.nivelAgua;
  const parche = (x, z, esc, s, umbral) => suave(umbral - 0.12, umbral + 0.12, 0.5 + 0.5 * fbmL(x / esc, z / esc, s));
  function fbmL(x, z, s) { let a = 0.5, sum = 0, f = 1; for (let i = 0; i < 3; i++) { sum += a * (vnL(x * f + i * 7, z * f - i * 3, s + i) * 2 - 1); a *= 0.5; f *= 2.1; } return sum / 0.875; }
  function vnL(x, z, s) {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    const hh = (a, b) => K.hash(a * 73856093 ^ b * 19349663, semilla + s);
    const a = hh(ix, iz), b = hh(ix + 1, iz), c = hh(ix, iz + 1), d = hh(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }
  const seco = (i) => i.prof <= 0.01;
  const orillaD = (x, z) => (op.terreno && op.terreno.orilla != null ? op.terreno.orilla : -40);
  const CL = [];        // clases
  const arboles = (especies, dens, filtro, extra) => CL.push(Object.assign({ id: "arboles", tipo: "arbol", especies, dens: dens * (COB.arboles == null ? 1 : COB.arboles), r: Math.min(ALC * DET[2], 900), filtro, lod: true }, extra || {}));
  const clase = (o) => CL.push(o);
  const COBF = (k) => (COB[k] == null ? 1 : COB[k]);
  // cobertura baja y plantas de cada bioma → pieza vegetacion (variante campo): capas {especie, densidad (por m²),
  // parche [escala m, umbral], mascara(x, z), alcance, agua, cobertura (clase de `cobertura` que la escala)}
  const VG = [];
  const capa = (especie, densidad, o) => VG.push(Object.assign({ especie, densidad, cob: "pasto" }, o || {}));
  const ALCP = { alto: 110, medio: 80, bajo: 55 }[op.detalle] || 110;      // alcance del pasto (se desvanece antes)
  const alturaY = (x, z) => ter.alturaEn(x, z);

  if (nombre === "desierto") {
    clase({ id: "rocas", tipo: "roca", dens: 0.22 * COBF("rocas"), r: 380, esc: [0.35, 2.4], filtro: (x, z, i) => (i.pend < 26 ? 0.3 + 0.7 * parche(x, z, 60, 3, 0.55) : 0), color: rocaCol, polvo: ter.colores.base });
    if (op.cactus !== false) {
      capa("cactus_columnar", 0.0012, { cob: "cactus", alcance: 330, parche: [80, 0.5] });
      capa("cactus_barril", 0.004, { cob: "cactus", alcance: 160, parche: [40, 0.5] });
      capa("cactus_paletas", 0.003, { cob: "cactus", alcance: 200, parche: [55, 0.5] });
    }
    capa("agave", 0.003, { cob: "arbustos", alcance: 160, parche: [45, 0.52] });
    capa("arbusto_seco", 0.012, { cob: "arbustos", alcance: 240, parche: [45, 0.45] });
    capa("pasto_seco", 0.5, { parche: [22, 0.56], escala: [0.5, 0.9], alcance: ALCP * 0.75 });
    capa("pasto_mata", 0.06, { parche: [30, 0.5], alcance: ALCP });
    capa("rodadora", 0.0012, { cob: "arbustos", alcance: 120 });
    capa("suculenta", 0.01, { parche: [20, 0.55], alcance: 35 });
  } else if (nombre === "bosque" || nombre === "selva") {
    const selva = nombre === "selva", inv = est === "invierno", oto = est === "otono";
    const esp = selva ? [{ especie: "frondoso", peso: 0.85, altura: [15, 26], copa: [9, 14] }, { especie: "palmera", peso: 0.15, altura: [9, 14] }]
      : inv ? [{ especie: "conifera", peso: 0.6, altura: [10, 17] }, { especie: "frondoso", peso: 0.4, altura: [8, 13] }]
        : [{ especie: "frondoso", peso: 0.6, altura: [8, 14] }, { especie: "conifera", peso: 0.4, altura: [10, 17] }];
    arboles(esp, (selva ? 3.4 : 2.2) * DENS, (x, z, i) => {
      if (!seco(i) || i.pend > 34) return 0;
      return selva ? 0.92 : 0.25 + 0.75 * parche(x, z, 70, 11, 0.38);       // claros naturales en el bosque
    });
    clase({ id: "arbustos", tipo: "arbol", especies: [{ especie: "arbusto", peso: 1, altura: selva ? [1.6, 3] : [0.9, 1.8] }], dens: (selva ? 3 : 1.2) * COBF("arbustos"), r: 140, lod: false, filtro: (x, z, i) => (seco(i) && i.pend < 30 ? 0.4 + 0.6 * parche(x, z, 30, 12, 0.5) : 0) });
    clase({ id: "rocas", tipo: "roca", dens: 0.18 * COBF("rocas"), r: 280, esc: [0.4, 1.8], filtro: (x, z, i) => (seco(i) ? 0.3 + 0.7 * parche(x, z, 50, 14, 0.6) : 0), color: rocaCol, musgo: selva ? "#3f6a2a" : "#5a7a3a" });
    if (selva) {
      capa("helecho", 0.9, { parche: [14, 0.35], alcance: ALCP * 0.8 });
      capa("monstera", 0.1, { cob: "arbustos", parche: [20, 0.45], alcance: 90 });
      capa("banano", 0.012, { cob: "arbustos", parche: [40, 0.5], alcance: 170 });
      capa("pasto_medio", 2.5, { parche: [18, 0.55], alcance: ALCP * 0.7 });
      capa("hojarasca", 0.12, { parche: [12, 0.5], alcance: 45 });
      capa("hongo", 0.02, { alcance: 30 });
    } else {
      capa("helecho", inv ? 0.06 : 0.3, { parche: [22, 0.45], alcance: ALCP * 0.8 });
      capa("hojarasca", oto ? 0.55 : inv ? 0.1 : 0.22, { parche: [15, 0.4], alcance: 55 });
      capa("pasto_medio", inv ? 1 : 4, { parche: [26, 0.58], alcance: ALCP * 0.8 });
      capa("musgo", 0.05, { parche: [20, 0.5], alcance: 45 });
      capa("hongo", oto ? 0.05 : 0.02, { alcance: 30 });
      capa("ramas", 0.015, { alcance: 50 });
      capa("tronco_caido", 0.0018, { cob: "arbustos", alcance: 150 });
      capa("tocon", 0.0022, { cob: "arbustos", alcance: 130 });
      capa("trebol", 0.08, { parche: [9, 0.55], alcance: 35 });
    }
  } else if (nombre === "pradera") {
    const verano = est === "verano", inv = est === "invierno";
    arboles([verano ? { especie: "acacia", peso: 1, altura: [6, 9], copa: [9, 12] } : { especie: "frondoso", peso: 1, altura: [6, 9], copa: [7, 10], densidad: 0.55 }], 0.035 * DENS, (x, z, i) => (seco(i) && i.pend < 18 ? parche(x, z, 160, 21, 0.55) : 0), { r: Math.min(ALC * DET[2], 900) });
    clase({ id: "arbustos", tipo: "arbol", especies: [{ especie: "arbusto", peso: 1, altura: [0.9, 1.6] }], dens: 0.1 * COBF("arbustos"), r: 220, lod: false, filtro: (x, z, i) => (seco(i) ? parche(x, z, 60, 22, 0.55) : 0) });
    clase({ id: "rocas", tipo: "roca", dens: 0.05 * COBF("rocas"), r: 260, esc: [0.4, 1.6], filtro: (x, z, i) => (seco(i) ? parche(x, z, 90, 24, 0.6) : 0), color: rocaCol, musgo: "#6f8a4a" });
    if (inv) { capa("pasto_tundra", 2.5, { parche: [16, 0.5] }); }
    else if (verano) {                         // sabana: pastizal dorado, matas y arbustos secos
      capa("pasto_seco", 5, { escala: [0.8, 1.25] });
      capa("pasto_mata", 0.25, { parche: [25, 0.5] });
      capa("arbusto_seco", 0.006, { cob: "arbustos", alcance: 200, parche: [50, 0.5] });
    } else {                                   // pradera: pasto alto con flores silvestres
      capa(est === "otono" ? "pasto_seco" : "pasto_alto", 6);
      capa("pasto_medio", 5, { parche: [18, 0.6], alcance: ALCP * 0.7 });
      if (est === "primavera") {
        capa("margarita", 0.35, { escala: [1.3, 1.8], parche: [7, 0.5], cob: "flores", alcance: 60 });
        capa("amapola", 0.2, { escala: [1.3, 1.8], parche: [9, 0.55], cob: "flores", alcance: 60 });
        capa("diente_leon", 0.1, { escala: [1.3, 1.8], parche: [6, 0.5], cob: "flores", alcance: 45 });
      }
      capa("trebol", 0.15, { parche: [6, 0.55], alcance: 40 });
    }
  } else if (nombre === "montana") {
    const nieveL = ot.nieve != null ? ot.nieve : 95, linea = est === "invierno" ? 95 : nieveL;     // línea de árboles
    arboles([{ especie: "conifera", peso: 1, altura: [9, 17] }], 1.5 * DENS, (x, z, i) => (seco(i) && i.pend < 33 && i.h < linea + 45 ? (0.35 + 0.65 * parche(x, z, 80, 31, 0.42)) * suave(linea + 45, linea - 10, i.h) : 0),
      { nieve: (x, z, i) => i.h > nieveL - 50 || est === "invierno" });
    clase({ id: "rocas", tipo: "roca", dens: 0.5 * COBF("rocas"), r: 380, esc: [0.4, 2.6], filtro: (x, z, i) => (seco(i) && i.pend < 38 ? 0.4 + 0.6 * parche(x, z, 50, 32, 0.5) : 0), color: rocaCol, polvo: est === "invierno" ? "#f1f5fa" : null, musgo: est === "invierno" ? null : "#8a8a5a" });
    // pradera alpina bajo la nieve: pasto y flores abajo, solo roca arriba
    const bajoNieve = (dh) => (x, z) => suave(nieveL - dh, nieveL - dh - 25, alturaY(x, z));
    capa("pasto_medio", 6, { parche: [16, 0.42], mascara: bajoNieve(20), pendiente: 30 });
    capa("pasto_corto", 14, { parche: [10, 0.5], mascara: bajoNieve(10), alcance: ALCP * 0.6, pendiente: 34 });
    capa("margarita", 0.06, { parche: [8, 0.55], mascara: bajoNieve(30), cob: "flores", alcance: 50 });
    capa("diente_leon", 0.03, { parche: [7, 0.55], mascara: bajoNieve(30), cob: "flores", alcance: 40 });
    capa("brezo", 0.08, { parche: [20, 0.5], mascara: bajoNieve(0), cob: "arbustos", alcance: 90 });
  } else if (nombre === "tundra") {
    clase({ id: "rocas", tipo: "roca", dens: 0.4 * COBF("rocas"), r: 360, esc: [0.35, 2.0], filtro: (x, z, i) => (0.35 + 0.65 * parche(x, z, 55, 41, 0.5)), color: rocaCol, polvo: "#f3f6fa", musgo: "#a9a77e" });
    clase({ id: "hielo", tipo: "roca", dens: 0.05, r: 300, esc: [0.8, 2.6], filtro: (x, z, i) => (i.pend < 12 ? parche(x, z, 120, 42, 0.6) : 0), color: C("#cfe6f5"), rug: 0.2, extra: { envMapIntensity: 1.6 } });
    capa("pasto_tundra", 3, { parche: [14, 0.45] });
    capa("brezo", 0.12, { parche: [20, 0.5], cob: "arbustos", alcance: 90 });
    capa("arbusto_seco", 0.01, { cob: "arbustos", escala: [0.4, 0.7], alcance: 140, parche: [40, 0.5] });
    capa("musgo", 0.04, { parche: [18, 0.55], alcance: 40 });
  } else if (nombre === "costa" || nombre === "oceano") {
    const tierra = (x, z) => z - orillaD(x, z);
    if (nombre === "costa") {
      arboles([{ especie: "palmera", peso: 1, altura: [6.5, 11] }], 0.32 * DENS, (x, z, i) => { const d = tierra(x, z); return seco(i) && i.h > (NV || 0) + 0.9 && d > 8 && d < 110 ? 0.3 + 0.7 * parche(x, z, 50, 51, 0.45) : 0; }, { r: Math.min(ALC * DET[2], 700) });
      clase({ id: "arbustos", tipo: "arbol", especies: [{ especie: "arbusto", peso: 1, altura: [0.9, 1.7] }], dens: 0.5 * COBF("arbustos"), r: 220, lod: false, filtro: (x, z, i) => (tierra(x, z) > 45 ? parche(x, z, 40, 52, 0.45) : 0) });
      clase({ id: "rocas", tipo: "roca", dens: 0.35 * COBF("rocas"), r: 260, esc: [0.4, 2.2], agua: 1.4, filtro: (x, z, i) => { const d = tierra(x, z); return d > -25 && d < 14 ? parche(x, z, 45, 54, 0.55) : 0; }, color: rocaCol, musgo: "#2f4a2e" });
      capa("pasto_duna", 1.4, { parche: [14, 0.42], mascara: (x, z) => { const d = tierra(x, z); return suave(3, 9, d) * suave(80, 50, d); } });
      capa("pasto_medio", 6, { parche: [16, 0.45], mascara: (x, z) => suave(35, 55, tierra(x, z)) });
      capa("arbusto_seco", 0.01, { cob: "arbustos", escala: [0.5, 0.8], mascara: (x, z) => suave(6, 14, tierra(x, z)), alcance: 150 });
    }
    // fondo marino (se ve con la cámara bajo el agua): algas y coral
    capa("alga", 0.06, { parche: [20, 0.45], alcance: 70, agua: [1.5, 60] });
    capa("coral", 0.05, { parche: [16, 0.5], alcance: 60, agua: [1.2, 60] });
  } else if (nombre === "volcanico") {
    clase({ id: "rocas", tipo: "roca", dens: 0.9 * COBF("rocas"), r: 380, esc: [0.3, 2.6], filtro: (x, z, i) => (i.pend < 40 ? 0.35 + 0.65 * parche(x, z, 45, 61, 0.45) : 0), color: ter.colores.roca.clone().multiplyScalar(1.2), rug: 0.95 });
    // casi sin vida: alguna mata pionera y helechos en grietas
    capa("pasto_mata", 0.03, { parche: [40, 0.62], escala: [0.5, 0.9], alcance: ALCP });
    capa("pasto_tundra", 0.25, { parche: [30, 0.66], alcance: ALCP * 0.7 });
    capa("helecho", 0.006, { parche: [30, 0.6], escala: [0.4, 0.7], alcance: 40 });
  } else if (nombre === "pantano") {
    arboles([{ especie: "frondoso", peso: 0.55, altura: [7, 12], estacion: "invierno" }, { especie: "frondoso", peso: 0.45, altura: [7, 11], follaje: "#556b34", densidad: 0.5 }], 0.45 * DENS,
      (x, z, i) => (seco(i) && i.h > (NV || 0) + 0.12 ? 0.3 + 0.7 * parche(x, z, 50, 71, 0.45) : 0), { r: Math.min(ALC * DET[2], 600) });
    clase({ id: "arbustos", tipo: "arbol", especies: [{ especie: "arbusto", peso: 1, altura: [0.9, 1.6], follaje: "#5d6b38" }], dens: 0.4 * COBF("arbustos"), r: 160, lod: false, filtro: (x, z, i) => (seco(i) ? parche(x, z, 30, 73, 0.5) : 0) });
    clase({ id: "rocas", tipo: "roca", dens: 0.06 * COBF("rocas"), r: 200, esc: [0.4, 1.2], agua: 0.3, filtro: () => 1, color: rocaCol, musgo: "#4a5a2a" });
    const orilla = (x, z) => { const h = alturaY(x, z) - (NV || 0); return suave(0.45, 0.1, h); };
    capa("junco", 1.4, { parche: [10, 0.35], mascara: orilla, agua: [-1, 0.35] });
    capa("totora", 0.35, { parche: [14, 0.45], agua: [0.02, 0.6], alcance: ALCP * 0.9 });
    capa("nenufar", 0.3, { parche: [12, 0.5], agua: [0.18, 3], alcance: 70 });
    capa("mangle", 0.008, { cob: "arboles", agua: [-0.2, 0.6], alcance: 220, parche: [40, 0.45] });
    capa("pasto_medio", 4, { parche: [14, 0.5] });
    capa("musgo", 0.06, { parche: [16, 0.5], alcance: 40 });
    capa("helecho", 0.08, { parche: [20, 0.55], alcance: 60 });
  }

  // ------------------------------------------------------------------ construir prototipos por clase
  let nProto = 0;
  for (const cl of CL) {
    cl.protos = [];          // por anillo: [cerca[], medio[], lejos[]]
    if (cl.tipo === "arbol") {
      const anillos = cl.lod ? [[], [], []] : [[], []];
      cl.especies.forEach((e, ei) => {
        const base = { especie: e.especie, estacion: e.estacion || est, densidad: e.densidad == null ? 0.75 : e.densidad };
        if (e.follaje) base.follaje = e.follaje;
        const alt0 = (e.altura[0] + e.altura[1]) / 2;
        const nieve = cl.nieve ? [false, true] : [null];
        for (const nv of nieve) {
          for (let k = 0; k < 3; k++) {
            const o = Object.assign({}, base, { semilla: semilla * 13 + ei * 5 + k + 1, altura: alt0 * (0.9 + 0.1 * k) }, e.copa ? { copa: (e.copa[0] + e.copa[1]) / 2 } : {});
            if (nv !== null) o.nieve = nv;
            anillos[0].push(Object.assign(protoArbol(o), { peso: e.peso, esp: e, nieve: nv }));
            if (k < 2) anillos[1].push(Object.assign(protoArbol(Object.assign({}, o, { detalle: "bajo" })), { peso: e.peso, esp: e, nieve: nv }));
          }
          if (cl.lod) {
            const lista = (T.paleta[e.especie === "conifera" ? "conifera" : "follaje"] || []);
            const cf = e.follaje ? C(e.follaje) : C((Array.isArray(lista) ? lista : (lista[est] || ["#4a8a40"]))[0] || "#4a8a40");
            if (nv) cf.lerp(C("#eef3f8"), 0.5);
            if (base.estacion === "invierno" && e.especie === "frondoso") cf.copy(C("#6b5a4a"));
            anillos[2].push(Object.assign(protoLejano(e.especie === "conifera" ? "conifera" : e.especie === "acacia" ? "acacia" : "frondoso", cf.multiplyScalar(0.8), C("#5a4232"), alt0), { peso: e.peso, esp: e, nieve: nv }));
          }
        }
      });
      cl.protos = anillos;
    } else {
      const lst = [];
      for (let s = 0; s < 5; s++) lst.push(protoRoca(s, { color: cl.color || rocaCol, musgo: cl.musgo, polvo: cl.polvo, rug: cl.rug, extra: cl.extra }));
      lst.forEach((p) => { p.peso = 1; });
      cl.protos = [lst];
    }
    for (const an of cl.protos) nProto += an.length;
  }

  // ------------------------------------------------------------------ esparcir (determinista) e instanciar
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
  const conteo = {}, mallas = [];
  const enClaro = (x, z) => { for (const c of claros) { const d = Math.hypot(x - c.centro[0], z - c.centro[1]); if (d < c.radio + 3 * fbmL(x / 6, z / 6, 91)) return true; } return false; };
  function esparcir(cl, ci) {
    const listas = cl.protos.map((an) => an.map(() => []));
    const celda = Math.sqrt(100 / Math.max(1e-4, cl.dens * (cl.tipo === "arbol" && cl.id === "arboles" ? 1 : DENS)));
    const R0 = cl.r, n = Math.ceil(R0 / celda);
    const rCerca = DET[0], rMedio = DET[1];
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const k = (j + 4096) * 8192 + (i + 4096);
      const x = FOCO[0] + (i + H(k, ci * 10 + 1)) * celda, z = FOCO[1] + (j + H(k, ci * 10 + 2)) * celda;
      const r = Math.hypot(x - FOCO[0], z - FOCO[1]);
      if (r > R0) continue;
      let anillo = 0;
      if (cl.tipo === "arbol" && cl.protos.length > 1) anillo = r < rCerca ? 0 : (r < rMedio || cl.protos.length < 3) ? 1 : 2;
      if (anillo === 2 && !cl.ralo && H(k, ci * 10 + 8) > 0.55) continue;                                 // siluetas lejanas: menos y más grandes
      // zona aplanada: libre en su núcleo; en la transición crecen pasto y rocas, y los árboles solo en el borde exterior
      if (ter.zonaPlana(x, z) > (cl.tipo === "arbol" ? 0.2 : 0.6) || enClaro(x, z)) continue;
      const h = ter.alturaEn(x, z), nrm = ter.normalEn(x, z), pend = Math.acos(clamp(nrm.y, -1, 1)) / G;
      const prof = NV == null ? 0 : Math.max(0, NV - h);
      if (prof > (cl.agua || 0)) continue;
      const pr = cl.filtro(x, z, { h, pend, prof });
      if (H(k, ci * 10 + 3) > pr) continue;
      // prototipo por peso (y variante con nieve si toca)
      const an = cl.protos[anillo];
      let cand = an;
      if (cl.nieve) { const quiere = !!cl.nieve(x, z, { h, pend, prof }); cand = an.filter((p) => !!p.nieve === quiere); if (!cand.length) cand = an; }
      const tot = cand.reduce((s, p) => s + p.peso, 0);
      let u = H(k, ci * 10 + 4) * tot, pi = 0;
      while (pi < cand.length - 1 && (u -= cand[pi].peso) > 0) pi++;
      const proto = cand[pi], idx = an.indexOf(proto);
      let esc;
      if (cl.tipo === "arbol") { const e = proto.esp, objetivo = e.altura[0] + (e.altura[1] - e.altura[0]) * H(k, ci * 10 + 5); esc = objetivo / proto.alto * (anillo === 2 ? 1.15 : 1); }
      else esc = cl.esc[0] + (cl.esc[1] - cl.esc[0]) * Math.pow(H(k, ci * 10 + 5), cl.tipo === "roca" ? 2.2 : 1);
      // contacto: el tronco entra en la ladera lo que pide la pendiente (nada flota)
      const tanP = Math.tan(Math.min(pend, 60) * G);
      const hundir = cl.tipo === "roca" ? 0.18 * proto.alto * esc + tanP * 0.35 * esc : (proto.radio * esc + 0.02) * tanP + 0.03;
      _p.set(x, h - hundir, z);
      _q.setFromAxisAngle(UP, H(k, ci * 10 + 6) * 6.2832);
      if (cl.tipo === "roca") _q.premultiply(new THREE.Quaternion().setFromUnitVectors(UP, nrm));
      _s.set(esc, esc, esc);
      _m.compose(_p, _q, _s);
      const br = 0.86 + 0.24 * H(k, ci * 10 + 7);
      listas[anillo][idx].push({ m: _m.clone(), b: br, r, x, z, alto: cl.tipo === "arbol" ? proto.alto * esc : 0, copa: cl.tipo === "arbol" ? (proto.copa || 1) * esc : 0 });
    }
    return listas;
  }
  // cobertura baja (pieza vegetacion, variante campo): misma siembra determinista, sigue el relieve, respeta zonas
  // aplanadas, claros y agua; el pasto se desvanece con la distancia hacia el color del suelo (sin línea de corte)
  let campo = null;
  // borde de los claros: la cobertura baja ralea en ~3 m (sin muro de pasto)
  const claroSuave = (x, z) => { let p = 1; for (const c of claros) { const d = Math.hypot(x - c.centro[0], z - c.centro[1]) - c.radio - 3 * fbmL(x / 6, z / 6, 91); p = Math.min(p, suave(0, 3.5, d)); } return p; };
  const FUENTE = { get viento() { return api.viento; }, get direccionViento() { return api.direccionViento; }, get nieblaBaja() { return ter.nieblaBaja; } };
  function sembrarCampo(cercanos) {
    if (campo) { g.remove(campo.grupo); campo.grupo.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); campo = null; }
    const capas = VG.map((c) => Object.assign({}, c, { densidad: c.densidad * COBF(c.cob) })).filter((c) => c.densidad > 0);
    if (nombre === "selva" && cercanos && COBF("arbustos") > 0) {        // lianas que cuelgan de las ramas de los árboles cercanos
      const pts = [];
      cercanos.forEach((q, i) => { if (q.r < 70 && H(i, 991) < 0.4) { const a = H(i, 992) * 6.2832, d = q.copa * (0.22 + 0.15 * H(i, 993)); pts.push([q.x + Math.cos(a) * d, q.z + Math.sin(a) * d, q.alto * 0.6 / 10, H(i, 994) * 360]); } });
      if (pts.length) capas.push({ especie: "liana", puntos: pts, extra: { alto: 10 } });
    }
    if (!capas.length) return;
    campo = VMBiblioteca.crear("vegetacion", { en: V, tema: T, agregar: false, variante: "campo", suelo: ter, foco: FOCO, alcance: ALCP, densidad: 0.7 * DENS, semilla, estacion: est,
      fuente: FUENTE, mascara: claroSuave, especies: capas, sombras: op.sombras }).api;
    campo.grupo.traverse((o) => { if (o.isInstancedMesh) o.boundingBox = CAJA.clone(); });
    g.add(campo.grupo);
    for (const k in campo.conteo) conteo[k] = campo.conteo[k];
  }
  // ------------------------------------------------------------------ vegetación lejana y conexión con el suelo
  // · árboles ralos (sabana, pradera, costa, pantano): siluetas hasta casi la niebla total, sin raleo;
  // · el terreno pinta copas y matas con la MISMA distribución (filtros de las clases) donde ya no hay 3D y, en los
  //   bosques, levanta un dosel en relieve (masa arbolada continua hasta el horizonte);
  // · bajo cada árbol y arbusto cercano, una mancha de tierra y hojarasca y su sombra de contacto (calco en el suelo).
  const clArb = CL.find((c) => c.id === "arboles"), clMat = CL.find((c) => c.id === "arbustos");
  const celdaDe = (cl) => Math.sqrt(100 / Math.max(1e-4, cl.dens * (cl.id === "arboles" ? 1 : DENS)));
  function radioCopa(cl) {
    let s = 0, n = 0;
    for (const p of cl.protos[0] || []) { const e = p.esp, alt = e ? (e.altura[0] + e.altura[1]) / 2 : p.alto; s += Math.max(0.3, (p.copa || p.alto * 0.3) * alt / p.alto); n++; }     // copa = radio de la copa del prototipo
    return n ? s / n : 3;
  }
  if (clArb && clArb.dens < 0.5) { clArb.ralo = true; clArb.r = Math.max(clArb.r, Math.min(ALC * 0.97, ter.radio * 0.85, 230 * celdaDe(clArb))); }
  const RA = clArb ? clArb.r : 0, RC = clArb ? radioCopa(clArb) : 3, CA = clArb ? celdaDe(clArb) : 8;
  const RM = clMat ? radioCopa(clMat) : 0.8, CM = clMat ? celdaDe(clMat) : 6;
  // matorral pintado de los biomas sin clase de arbustos: [cobertura, celda m, radio m, escala del parche, semilla]
  const MATORRAL = clMat ? null : ({ desierto: [0.55, 9, 0.75, 45, 81], pradera: est === "verano" ? [0.5, 10, 0.85, 50, 82] : null, tundra: [0.4, 7, 0.6, 30, 83], volcanico: [0.2, 9, 0.5, 40, 84], montana: [0.25, 8, 0.6, 30, 85] })[nombre] || null;
  const DOSEL = ({ bosque: est === "invierno" ? 10 : 15, selva: 24, montana: 13, pantano: 7 })[nombre] || 0;
  const ONDAS = ({ pradera: 1, costa: 0.5, montana: 0.6, tundra: 0.3, bosque: 0.25, pantano: 0.3 })[nombre] || 0;
  const FLORES = nombre === "pradera" && est === "primavera" ? 1 : nombre === "montana" && est !== "invierno" ? 0.45 : 0;
  function colorEsp(e, k) {
    const ee = e.estacion || est;
    if (e.follaje) return C(e.follaje);
    if (ee === "invierno" && e.especie !== "conifera" && e.especie !== "palmera") return C("#6b5a4a");
    const lista = T.paleta[e.especie === "conifera" ? "conifera" : "follaje"] || [];
    const l = Array.isArray(lista) ? lista : (lista[ee] || ["#4a8a40"]);
    return C(l[Math.min(k || 0, l.length - 1)] || "#4a8a40");
  }
  const espA = clArb ? clArb.especies : [];
  const cA0 = espA[0] ? colorEsp(espA[0], 0) : C("#4a6a30");
  const cA1 = espA[1] ? colorEsp(espA[1], 0) : espA[0] ? colorEsp(espA[0], 1) : cA0.clone();
  const cMat = clMat ? colorEsp(clMat.especies[0], 1).multiplyScalar(0.85)
    : C(({ desierto: "#7f7150", pradera: "#6c6834", tundra: "#6a5a4a", volcanico: "#55553a", montana: "#6a6a40" })[nombre] || "#5a6a3a");
  const coberturaEn = (x, z, i) => {
    if (i.prof > 0.01 || ter.zonaPlana(x, z) > 0.2 || enClaro(x, z)) return [0, 0];
    let a = 0, b = 0;
    if (clArb) a = clArb.filtro(x, z, i) * Math.min(1, Math.PI * RC * RC / (CA * CA));
    if (clMat) b = clMat.filtro(x, z, i) * Math.min(1, Math.PI * RM * RM / (CM * CM));
    else if (MATORRAL) b = MATORRAL[0] * parche(x, z, MATORRAL[3], MATORRAL[4], 0.45) * (i.pend < 30 ? 1 : 0);
    return [a, b];
  };
  const OPC_COB = {
    fn: coberturaEn, desde: FOCO,
    pintar: clArb ? [RA * (clArb.ralo ? 0.88 : 0.66), RA * (clArb.ralo ? 1 : 0.96)] : [260, 420],
    celda: [CA, RC], celdaMata: MATORRAL ? [MATORRAL[1], MATORRAL[2]] : [CM, RM],
    colores: { copa: cA0.clone().multiplyScalar(0.5), copa2: cA1.clone().multiplyScalar(0.58), mata: cMat },
    dosel: DOSEL, ondas: ONDAS, flores: FLORES,
  };
  ter.cobertura(OPC_COB);
  // calcos de contacto: tierra/hojarasca bajo la copa y sombra hacia el lado opuesto al sol (fuera del mapa de sombras)
  const texCalco = (() => {
    const n = 64, d = new Uint8Array(n * n * 4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1, r = Math.hypot(u, v), o = (j * n + i) * 4;
      const a = r >= 1 ? 0 : Math.pow(1 - r * r, 1.5) * (0.85 + 0.15 * K.hash(j * n + i, 77));
      d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = Math.round(a * 255);
    }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
  })();
  let calcos = null;
  function calcosContacto(pts) {
    if (calcos) { g.remove(calcos); calcos.dispose(); calcos = null; }
    if (!pts.length) return;
    let sx = 0.5, sz = 0.7, tanE = 1;
    const sol = ent.luces && ent.luces.sol;
    if (sol) { const dx = sol.position.x - sol.target.position.x, dy = sol.position.y - sol.target.position.y, dz = sol.position.z - sol.target.position.z, l = Math.hypot(dx, dz) || 1; sx = dx / l; sz = dz / l; tanE = Math.max(0.35, dy / l); }
    const geoC = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, map: texCalco, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const lista = [];
    const cTierra = ter.colores.mancha.clone().multiplyScalar(0.55), cSombra = new THREE.Color(0.04, 0.045, 0.05);
    for (const q of pts) {
      const d = Math.max(0.6, q.copa * 0.55);
      lista.push({ x: q.x, z: q.z, ex: d, ez: d, giro: 0, c: cTierra });
      if (Math.hypot(q.x, q.z) > 18) {
        const largo = Math.min(q.alto * 0.55 / tanE, q.alto * 1.6);
        lista.push({ x: q.x - sx * largo * 0.6, z: q.z - sz * largo * 0.6, ex: q.copa * 0.85, ez: q.copa * 0.85 + largo * 0.5, giro: Math.atan2(sx, sz), c: cSombra });
      }
    }
    calcos = new THREE.InstancedMesh(geoC, mat, lista.length);
    const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), qy = new THREE.Quaternion(), pp = new THREE.Vector3(), ss = new THREE.Vector3();
    lista.forEach((o, i) => {
      qy.setFromAxisAngle(UP, o.giro); qq.setFromUnitVectors(UP, ter.normalEn(o.x, o.z)).multiply(qy);
      pp.set(o.x, ter.alturaEn(o.x, o.z) + 0.05, o.z); ss.set(o.ex, 1, o.ez);
      calcos.setMatrixAt(i, m4.compose(pp, qq, ss)); calcos.setColorAt(i, o.c);
    });
    calcos.instanceMatrix.needsUpdate = true; calcos.instanceColor.needsUpdate = true;
    calcos.computeBoundingSphere(); calcos.boundingBox = CAJA.clone();
    calcos.name = "bioma-calcos"; calcos.renderOrder = -1; calcos.castShadow = false; calcos.receiveShadow = false;
    g.add(calcos);
  }
  function instanciar() {
    for (const m of mallas) { g.remove(m); m.dispose(); }
    mallas.length = 0;
    let cercanos = [];
    const contacto = [];
    CL.forEach((cl, ci) => {
      const listas = esparcir(cl, ci);
      if (cl.id === "arboles") cercanos = [].concat(...listas[0]);
      if (cl.tipo === "arbol") for (let ai = 0; ai < Math.min(2, listas.length); ai++) for (const l of listas[ai]) for (const q of l) if (q.r < 160) contacto.push(q);
      let total = 0;
      cl.protos.forEach((an, ai) => an.forEach((proto, pi) => {
        const lst = listas[ai][pi];
        if (!lst.length) return;
        total += lst.length;
        for (const parte of proto.partes) {
          const im = new THREE.InstancedMesh(parte.geo, parte.mat, lst.length);
          lst.forEach((q, i) => { im.setMatrixAt(i, q.m); im.setColorAt(i, _c.setScalar(q.b)); });
          im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
          im.computeBoundingSphere(); im.boundingBox = CAJA.clone();
          im.castShadow = op.sombras !== false && ai === 0; im.receiveShadow = true;
          im.name = `bioma-${cl.id}-${ai}-${pi}`;
          g.add(im); mallas.push(im);
        }
      }));
      conteo[cl.id] = (conteo[cl.id] || 0) + total;
      cl.n = total;
    });
    sembrarCampo(cercanos);
    calcosContacto(contacto);
  }
  for (const k in conteo) delete conteo[k];
  instanciar();
  ter.alCambiar(() => { for (const k in conteo) delete conteo[k]; instanciar(); });

  // ------------------------------------------------------------------ api
  const api = {
    viento: op.viento == null ? 0.35 : op.viento, direccionViento: DIRV,
    bioma: nombre, estacion: est, entorno: ent, terreno: ter, conteo, radioSeguro: ent.radioSeguro,
    colores: ter.colores, partes: { terreno: ter, entorno: ent, clases: CL.map((c) => c.id), mallas },
  };
  Object.defineProperty(api, "hora", { get: () => ent.hora, set: (v) => { ent.hora = v; }, enumerable: true });
  Object.defineProperty(api, "oleaje", { get: () => ter.oleaje, set: (v) => { ter.oleaje = v; }, enumerable: true });
  Object.defineProperty(api, "nieblaBaja", { get: () => ter.nieblaBaja, set: (v) => { ter.nieblaBaja = v; }, enumerable: true });
  api.alturaEn = ter.alturaEn; api.normalEn = ter.normalEn; api.pendienteEn = ter.pendienteEn; api.posar = ter.posar;
  api.aplanar = (o) => ter.aplanar(o);
  api.claro = (c) => { claros.push({ centro: c.centro || [0, 0], radio: c.radio || 10 }); for (const k in conteo) delete conteo[k]; ter.cobertura(OPC_COB); instanciar(); };
  api.colorSuelo = () => ter.colores.base.clone();
  api.colorEn = ter.colorEn;
  // para el entorno (niebla, horizonte, fondo): color medio del suelo lejano y alturas del relieve
  api.colorLejano = ter.colorLejano; api.alturaMaxEn = ter.alturaMaxEn; api.extension = ter.radio;
  Object.defineProperty(api, "alturaMax", { get: () => ter.alturaMax, enumerable: true });
  Object.defineProperty(api, "vegetacion", { get: () => campo, enumerable: true });
  api.pisar = (p, radio, o) => (campo ? campo.pisar(p, radio, o) : null);
  K.alCuadro((t) => {
    UV.uT.value = t; UV.uViento.value = Math.max(0, api.viento); ter.vientoPasto = Math.max(0, api.viento);
    const a = api.direccionViento * G; UV.uDir.value.set(Math.sin(a), Math.cos(a));
    UV.uNB.value.set(clamp(ter.nieblaBaja, 0, 1), 55, (NV == null ? 0 : NV) + 0.2, 2.6);
  });
  g.userData.protos = nProto;
  api.grupo = g;
  return api;
});
