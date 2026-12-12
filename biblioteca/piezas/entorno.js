/* BIBLIOTECA · entorno — el LUGAR donde se monta todo lo demás: suelo que llega al horizonte, cielo, atmósfera y luz
 * coherentes y un fondo lejano (colinas, montañas, bosque, silueta de ciudad, mar, dunas). El borde del suelo
 * NUNCA entra en cuadro, y no se esconde con niebla: en exteriores, bajo todo lo demás se dibuja un «suelo lejano»
 * de 2000 km de radio (mismo material que el suelo, o los colores del borde del terreno/bioma montado encima, y
 * mar donde el terreno o la costa tienen agua) y anillos de relieve lejano (colinas, montañas con nieve y bosque en
 * la base, dunas) a escala real, con profundidad propia y sin recorte por el plano lejano de la cámara. La
 * atmósfera es perspectiva aérea física (dispersión que crece con la distancia y decae con la altura, del color
 * del cielo en el horizonte): por defecto visibilidad de decenas de km, una ciudad a 5 km se ve nítida.
 * Origen = centro de la zona de rodaje, en el suelo (y = 0). No rotes ni escales el grupo: usa `rumbo`.
 * Solo usa V (vm-3d.js). Crea el entorno ANTES que el resto: con reemplazar (def.) oculta suelos grandes y luces
 * de plató creados antes (p. ej. VMBiblioteca.escenario) y fija la niebla, el cielo, el lejano de la cámara y
 * los reflejos (scene.environment) mientras el grupo esté visible.
 *
 * const e = VMBiblioteca.crear("entorno", {en: V, lugar: "campo", hora: "atardecer"}).api;
 * Lugares (= presets): estudio (ciclorama infinito: piso con charco de luz que se funde con el fondo, sin
 *   horizonte; luces de estudio) · campo (pradera + colinas) · ciudad_fondo (piso urbano + silueta de ciudad) ·
 *   costa (arena + mar hasta el horizonte, colinas tierra adentro; el mar queda hacia -z) · desierto (arena +
 *   dunas) · nieve (nieve + montañas nevadas) · espacio_suelo (regolito con curvatura de planeta, cielo negro
 *   con estrellas).
 * Parámetros: lugar · hora ("dia" | "amanecer" | "manana" | "tarde" | "atardecer" | "anochecer" | "noche" |
 *   "nublado" | número 0…24; null = la del lugar, y "noche" con el tema nocturno) · nubosidad (0…1; null = la
 *   del lugar o de la hora) · nubes (true: nubes en el cielo) · viento (deriva de nubes, 1) · suelo (cesped |
 *   tierra | arena | nieve | asfalto | baldosa | adoquin | regolito | liso; false = sin piso) · mar (true; false = sin mar en la
 *   costa) · colorSuelo (paleta, "#hex") ·
 *   bruma ("claro" 90 km | "calima" 18 km | "neblina" 5 km | "niebla" 0,9 km; null = la del lugar: claro, o
 *   calima leve en desierto y ciudad) · visibilidad (km a ras de suelo; manda sobre bruma) · niebla (factor que
 *   divide la visibilidad: 2 = el doble de densa) · lejano (true: suelo y fondo lejanos hasta el horizonte) ·
 *   alcance (m: escala de la zona de rodaje: suelo cercano, terreno de 1,8 × alcance y fondo más allá de 2,1 ×;
 *   def. del lugar: 60 en estudio, 450–750 fuera; para una ciudad enorme súbelo) · fondo ("auto" | "ninguno" | "colinas"
 *   | "montanas" | "bosque" | "ciudad" | "mar" | "dunas" o lista, p. ej. ["colinas", "bosque"]) · rumbo (° que
 *   giran sol, luna y fondo) · orilla (costa: z de la orilla, -22) · luces (true; false = la escena pone las
 *   suyas: la niebla y el cielo siguen) · sombras (true) · alcanceSombra (m de semilado del mapa de sombras
 *   alrededor del origen: 14 fuera, 8 en estudio; dentro, sombras nítidas) · reflejos (true: el cielo se usa
 *   como mapa de entorno) · tinte (color que tiñe cielo y niebla, p. ej. de la paleta) · tinteFuerza (0.25) ·
 *   colorFondo (estudio: color del fondo) · reemplazar (true) · diagnostico (false: en exteriores pinta en magenta
 *   el cielo que asome bajo el horizonte —un hueco— y el borde del suelo lejano si la bruma no lo tapa, y tiñe de
 *   cian el suelo lejano para ver dónde termina el terreno; en estudio, la franja del borde no velada) · semilla.
 * api: ANIMABLES hora (número 0…24, interpola cielo, sol/luna, niebla, luces y ventanas; VM.tl.to(e, {hora: 20,
 *   duration: 6}, 0)), nubosidad, viento, niebla (factor), visibilidad (km) · radioSeguro (m: pon cámara y
 *   objetos dentro) · alturaMaxCamara (m: más arriba asoma el borde del suelo lejano; ~20 km en exteriores) ·
 *   alcance · bordeVisible(camara = V.camara) → {visible, puntos, nieblaMin} (prueba numérica en el cuadro
 *   actual) · diagnostico (true/false) · atmosfera(p) → 0…1 (bruma entre la cámara y el punto [x, y, z]) ·
 *   colorHorizonte() → THREE.Color · coloresSuelo → {a, b, c} (THREE.Color del suelo; getter) · nivelMar (y del mar de la costa; null
 *   sin mar) · tipoSuelo (texto) · focoSombras([x, z]) (centra el mapa de sombras ahí en vez del origen) · alturaSuelo(x, z) → y del suelo (orilla y curvatura; 0 en la zona segura) ·
 *   luces {sol (DirectionalLight con sombra; en estudio la clave), ambiente, relleno?, contra?} · partes {cielo,
 *   suelo, mar, lejano, fondo[]}.
 * Atmósfera: la niebla de la escena queda como THREE.Fog con near = -altura de escala (m) y far = visibilidad
 *   (m): near < 0 activa en todos los materiales la bruma física (los fragmentos de niebla de three se amplían al
 *   crear el entorno; con near ≥ 0 se comportan como siempre). Con un terreno/bioma encima, el suelo lejano toma
 *   solo los colores y el agua del borde del terreno (colorEn, alturaEn, nivelAgua).
 * Uso para piezas de lugar (ciudad, pueblo, calle…): móntalas SOBRE el entorno (terreno: false en ciudad) con
 *   el mismo `alcance` que su escala; si una pieza trae su propio suelo, que no pase de radioSeguro.
 */
VMBiblioteca.definir("entorno", /*META*/{
  "id": "entorno",
  "nombre": "Entorno (lugar completo)",
  "categoria": "lugares",
  "etiquetas": ["entorno", "lugar", "escenario", "suelo", "cielo", "horizonte", "niebla", "fondo", "paisaje", "campo", "pradera", "colinas", "montanas", "bosque", "ciudad", "skyline", "costa", "playa", "mar", "desierto", "dunas", "nieve", "espacio", "luna", "estudio", "ciclorama", "dia", "noche", "atardecer", "nublado"],
  "descripcion": "Lugar completo sin bordes: suelo hasta el horizonte (2000 km) con textura sin repetición visible, cielo con sol, luna, nubes y estrellas, atmósfera física clara (perspectiva aérea por distancia y altura, bruma ajustable), luz coherente con la hora y relieve lejano real (colinas, montañas nevadas, bosque, dunas, mar); o un ciclorama de estudio infinito.",
  "dimensiones": {"radioSeguro": "0,25 × alcance (130 m en campo; 15 m en estudio)", "alcance": "60 m en estudio; 450–750 m en exteriores", "nota": "el suelo sigue a la cámara; el fondo lejano empieza a 2,1 × alcance (mín. 1,5 km) y llega a decenas de km"},
  "apoyo": "origen en el suelo, centro de la zona de rodaje; no se rota (usar rumbo)",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "lugar": {"defecto": "campo", "tipo": "texto", "opciones": ["estudio", "campo", "ciudad_fondo", "costa", "desierto", "nieve", "espacio_suelo"]},
    "hora": {"defecto": null, "tipo": "texto|numero", "opciones": ["dia", "amanecer", "manana", "tarde", "atardecer", "anochecer", "noche", "nublado"]},
    "nubosidad": {"defecto": null, "tipo": "numero 0-1"},
    "nubes": {"defecto": true, "tipo": "booleano"},
    "viento": {"defecto": 1, "tipo": "numero"},
    "suelo": {"defecto": null, "tipo": "texto", "opciones": ["cesped", "tierra", "arena", "nieve", "asfalto", "baldosa", "adoquin", "regolito", "liso"]},
    "colorSuelo": {"defecto": null, "tipo": "color"},
    "mar": {"defecto": true, "tipo": "booleano"},
    "niebla": {"defecto": 1, "tipo": "numero"},
    "bruma": {"defecto": null, "tipo": "texto", "opciones": ["claro", "calima", "neblina", "niebla"]},
    "visibilidad": {"defecto": null, "tipo": "numero (km)"},
    "lejano": {"defecto": true, "tipo": "booleano"},
    "alcance": {"defecto": null, "tipo": "numero (m)"},
    "fondo": {"defecto": "auto", "tipo": "texto|lista", "opciones": ["auto", "ninguno", "colinas", "montanas", "bosque", "ciudad", "mar", "dunas"]},
    "rumbo": {"defecto": 0, "tipo": "numero (grados)"},
    "orilla": {"defecto": -22, "tipo": "numero (m)"},
    "luces": {"defecto": true, "tipo": "booleano"},
    "sombras": {"defecto": true, "tipo": "booleano"},
    "alcanceSombra": {"defecto": null, "tipo": "numero (m)"},
    "reflejos": {"defecto": true, "tipo": "booleano"},
    "tinte": {"defecto": null, "tipo": "color"},
    "tinteFuerza": {"defecto": 0.25, "tipo": "numero"},
    "colorFondo": {"defecto": null, "tipo": "color"},
    "reemplazar": {"defecto": true, "tipo": "booleano"},
    "diagnostico": {"defecto": false, "tipo": "booleano"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["estudio", "campo", "ciudad_fondo", "costa", "desierto", "nieve", "espacio_suelo"],
  "presets": {
    "estudio": {"lugar": "estudio"},
    "campo": {"lugar": "campo"},
    "ciudad_fondo": {"lugar": "ciudad_fondo"},
    "costa": {"lugar": "costa"},
    "desierto": {"lugar": "desierto"},
    "nieve": {"lugar": "nieve"},
    "espacio_suelo": {"lugar": "espacio_suelo"},
    "bosque": {"lugar": "campo", "fondo": ["colinas", "bosque"], "suelo": "cesped"},
    "montana": {"lugar": "campo", "fondo": ["colinas", "montanas"]},
    "plaza_noche": {"lugar": "ciudad_fondo", "hora": "noche"},
    "calima": {"lugar": "desierto", "bruma": "calima"},
    "neblina": {"lugar": "campo", "bruma": "neblina", "hora": "manana"}
  },
  "animaciones": ["hora (cielo, sol/luna, niebla, luces y ventanas)", "nubosidad", "viento (deriva de nubes)", "niebla"],
  "muestras": [
    {"titulo": "estudio", "opciones": {"lugar": "estudio"}, "vista": {"az": 30, "el": 8, "dist": 14}},
    {"titulo": "campo", "opciones": {"lugar": "campo"}, "vista": {"az": 20, "el": 5, "dist": 16}},
    {"titulo": "bosque · atardecer", "opciones": {"preset": "bosque", "hora": "atardecer"}, "vista": {"az": 200, "el": 5, "dist": 16}},
    {"titulo": "ciudad_fondo", "opciones": {"lugar": "ciudad_fondo"}, "vista": {"az": 15, "el": 6, "dist": 16}},
    {"titulo": "costa", "opciones": {"lugar": "costa"}, "vista": {"az": 10, "el": 6, "dist": 16}},
    {"titulo": "desierto", "opciones": {"lugar": "desierto"}, "vista": {"az": 35, "el": 5, "dist": 16}},
    {"titulo": "nieve · nublado", "opciones": {"lugar": "nieve", "hora": "nublado"}, "vista": {"az": 25, "el": 7, "dist": 16}},
    {"titulo": "espacio_suelo", "opciones": {"lugar": "espacio_suelo"}, "vista": {"az": 30, "el": 7, "dist": 14}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema, G = K.G;
  const escena = V.escena, camara = V.camara, renderer = V.renderer;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const suave = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const col = (x) => (x && x.isColor ? x.clone() : K.color(x));
  const nocturno = /^nocturno/.test(T.nombre || "");
  const conPaleta = /\+paleta/.test(T.nombre || "");

  // Bruma física en TODOS los materiales con niebla: se amplían una vez los fragmentos de niebla de three. Con
  // fog.near >= 0 el resultado es el de siempre (lineal); con near < 0: altura de escala H = -near y visibilidad
  // V = far (m): transmitancia exp(-3,912/V · d · densidad media del rayo), densidad exp(-altura/H).
  function parchearNiebla(TH) {
    const SC = TH.ShaderChunk;
    if (SC.__vmAtmos) return;
    SC.__vmAtmos = true;
    SC.fog_pars_vertex = "#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying vec3 vFogMundo;\n#endif";
    SC.fog_vertex = "#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tvFogMundo = transpose( mat3( viewMatrix ) ) * ( mvPosition.xyz - viewMatrix[ 3 ].xyz );\n#endif";
    SC.fog_pars_fragment = `#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	varying vec3 vFogMundo;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
		float vmAtmos( vec3 pw, float H, float vis ) {
			float h0 = max( cameraPosition.y, 0.0 ), h1 = max( pw.y, 0.0 ), dh = h1 - h0;
			float e0 = exp( - h0 / H );
			float f = abs( dh ) < 0.5 ? e0 : H * ( e0 - exp( - h1 / H ) ) / dh;
			return 1.0 - exp( - 3.912 / vis * length( pw - cameraPosition ) * f );
		}
	#endif
#endif`;
    SC.fog_fragment = `#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = fogNear < 0.0 ? vmAtmos( vFogMundo, - fogNear, fogFar ) : smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;
  }
  // la misma bruma en JS (pruebas: bordeVisible, atmosfera)
  function atmosJS(c, p, H, vis) {
    const h0 = Math.max(c.y, 0), h1 = Math.max(p.y, 0), dh = h1 - h0, e0 = Math.exp(-h0 / H);
    const f = Math.abs(dh) < 0.5 ? e0 : H * (e0 - Math.exp(-h1 / H)) / dh;
    return 1 - Math.exp(-3.912 / vis * Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) * f);
  }
  // profundidad propia del fondo lejano (logarítmica, escrita por fragmento): no lo recorta el plano lejano de la
  // cámara; tras dibujarlo se borra la profundidad y el resto de la escena se pinta encima con la suya.
  const LOG_F = Math.log2(1 + 1e7).toFixed(4);
  const GLSL_LEJ_V = `vProfL = - mvPosition.z; gl_Position.z = 0.0;`;
  const GLSL_LEJ_F = `gl_FragDepth = log2( 1.0 + max( vProfL, 0.0 ) ) / ${LOG_F};`;

  // ------------------------------------------------------------------ lugar
  const LUGARES = {
    estudio: { suelo: "liso", fondo: [], alcance: 60, cerca: 0.22, hora: null, sombra: 8 },
    campo: { suelo: "cesped", fondo: ["colinas"], alcance: 520, cerca: 0.08, hora: 13, sombra: 14, vis: 90 },
    ciudad_fondo: { suelo: "baldosa", fondo: ["ciudad"], alcance: 750, cerca: 0.08, hora: 13, sombra: 14, vis: 45 },
    costa: { suelo: "arena", fondo: ["mar", "colinas"], alcance: 700, cerca: 0.1, hora: 13, sombra: 14, nubosidad: 0.15, vis: 70 },
    desierto: { suelo: "arena", fondo: ["dunas"], alcance: 640, cerca: 0.1, hora: 15.5, sombra: 14, nubosidad: 0, haze: "#e9d3ae", vis: 45 },
    nieve: { suelo: "nieve", fondo: ["montanas"], alcance: 600, cerca: 0.08, hora: 13, sombra: 14, nubosidad: 0.3, haze: "#eef3f8", vis: 120 },
    espacio_suelo: { suelo: "regolito", fondo: [], alcance: 190, cerca: 0.05, hora: null, sombra: 14, espacio: true },
  };
  const lugar = LUGARES[op.lugar] ? op.lugar : "campo";
  if (!LUGARES[op.lugar]) console.warn(`[entorno] lugar «${op.lugar}» desconocido; se usa campo`);
  const L0 = LUGARES[lugar];
  const esEstudio = lugar === "estudio", esEspacio = !!L0.espacio, esCosta = lugar === "costa";
  const tipoSuelo = op.suelo || L0.suelo;
  let fondos = op.fondo === "auto" || op.fondo == null ? L0.fondo : op.fondo === "ninguno" ? [] : [].concat(op.fondo);
  if (fondos.indexOf("mar") >= 0 && !esCosta) { console.warn("[entorno] el fondo «mar» solo existe en lugar costa"); fondos = fondos.filter((f) => f !== "mar"); }
  const ALC = op.alcance || L0.alcance;                 // alcance base (niebla total) sin factor
  const RUMBO = (op.rumbo || 0) * G;
  const semilla = op.semilla | 0;
  // atmósfera física (exteriores): visibilidad a ras de suelo (km) y altura de escala de la bruma (m)
  const FISICO = !esEstudio && !esEspacio;
  const BRUMAS = { claro: [90, 1500], calima: [18, 1200], neblina: [5, 350], niebla: [0.9, 120] };
  const BR = BRUMAS[op.bruma] || [L0.vis || 90, 1500];
  if (op.bruma && !BRUMAS[op.bruma]) console.warn(`[entorno] bruma «${op.bruma}» desconocida; se usa la del lugar`);
  const VIS0 = op.visibilidad > 0 ? op.visibilidad : BR[0], H_BRUMA = BR[1];
  const LEJANO = FISICO && op.lejano !== false, R_OUT = 2e6;
  if (FISICO) parchearNiebla(THREE);

  // hora: nombre → número
  const NOMBRES_HORA = { amanecer: 6.9, manana: 9.5, dia: 13, mediodia: 13, tarde: 16.5, atardecer: 18.9, anochecer: 20.1, noche: 23, nublado: 13 };
  let horaIni = op.hora == null ? (nocturno ? 23 : L0.hora == null ? 13 : L0.hora) : typeof op.hora === "number" ? op.hora : NOMBRES_HORA[op.hora];
  if (horaIni === undefined) { console.warn(`[entorno] hora «${op.hora}» desconocida; se usa dia`); horaIni = 13; }
  const nubIni = op.nubosidad != null ? op.nubosidad : op.hora === "nublado" ? 0.85 : L0.nubosidad != null ? L0.nubosidad : 0.2;

  const g = new THREE.Group(); g.name = "entorno"; g.userData.entorno = true;
  const R_SEG = esEstudio ? 15 : ALC * 0.25;
  // caja de la pieza = zona de rodaje (lo que encuadra quien la mide); las mallas enormes no la agrandan
  const CAJA = new THREE.Box3(new THREE.Vector3(-4, 0, -4), new THREE.Vector3(4, 1.5, 4));
  const marcar = (m) => {
    m.userData.entorno = true;
    if (m.geometry) { m.geometry.computeBoundingSphere(); m.geometry.boundingBox = CAJA.clone(); }
    if (m.isInstancedMesh) { m.computeBoundingSphere(); m.boundingBox = CAJA.clone(); }
    return m;
  };

  // ------------------------------------------------------------------ cielo por hora (tabla cíclica)
  const N = (h, cenit, horiz, luz, int, cielo, sueloAmb, amb, env, est, noche) => ({ h, cenit, horiz, luz, int, cielo, sueloAmb, amb, env, est, noche });
  const HORAS = [
    N(0, "#03060f", "#1b2640", "#9db4ea", 1.05, "#3a4f7c", "#0c0b0c", 0.6, 0.2, 1, 1),
    N(5.2, "#040917", "#1e2540", "#9db4ea", 0.95, "#3a4f7c", "#0c0b0c", 0.58, 0.2, 0.9, 1),
    N(6.2, "#24305a", "#c08070", "#ff9a68", 0.7, "#6a7598", "#2a2018", 0.38, 0.3, 0.15, 0.15),
    N(7.3, "#3d6ab2", "#f2c098", "#ffc890", 2.0, "#8fa5c8", "#3a3020", 0.45, 0.6, 0, 0),
    N(9.5, "#3876cc", "#c8dbee", "#fff1de", 2.8, "#a9c2e2", "#4a4436", 0.55, 0.85, 0, 0),
    N(13, "#2c69cf", "#cddff1", "#fff7ec", 3.1, "#b0c8e6", "#4c4638", 0.6, 1, 0, 0),
    N(16.5, "#3670c6", "#dcdccf", "#ffe8c4", 2.8, "#adc0dc", "#4c4436", 0.55, 0.9, 0, 0),
    N(18.9, "#2c4689", "#f2a466", "#ffa65c", 2.1, "#8a90b0", "#3a2a1c", 0.45, 0.6, 0, 0),
    N(19.8, "#1c2858", "#b8705e", "#ff7a50", 0.9, "#5a6088", "#2a1c14", 0.38, 0.35, 0.1, 0.2),
    N(20.8, "#0a1130", "#2c3150", "#8f98d0", 0.75, "#3e4a78", "#0f0c0c", 0.5, 0.2, 0.6, 0.8),
    N(22, "#03060f", "#1b2640", "#9db4ea", 1.05, "#3a4f7c", "#0c0b0c", 0.6, 0.2, 1, 1),
    N(24, "#03060f", "#1b2640", "#9db4ea", 1.05, "#3a4f7c", "#0c0b0c", 0.6, 0.2, 1, 1),
  ].map((e) => Object.assign({}, e, { cenit: col(e.cenit), horiz: col(e.horiz), luz: col(e.luz), cielo: col(e.cielo), sueloAmb: col(e.sueloAmb) }));
  const TINTE = op.tinte ? col(op.tinte) : null;
  const HAZE = L0.haze ? col(L0.haze) : null;
  const gris = (c, k) => { const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; return new THREE.Color(l * k, l * k, l * k * 1.02); };
  const dirDe = (az, el) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const LUNA_DIR = dirDe(210 * G + RUMBO, 36 * G);

  // Estudio: colores del tema (o colorFondo / paleta)
  const E = T.escenario || {};
  let estudioHoriz, estudioCenit, estudioPiso;
  if (esEstudio) {
    const base = op.colorFondo ? col(op.colorFondo) : conPaleta ? col("oscuro").lerp(new THREE.Color(1, 1, 1), 0.1) : col((E.fondo && E.fondo.centro) || "#2c2e33");
    estudioHoriz = base.clone();
    estudioCenit = op.colorFondo || conPaleta ? base.clone().multiplyScalar(0.25) : col((E.fondo && E.fondo.borde) || "#08090b");
    estudioPiso = op.colorSuelo ? col(op.colorSuelo) : conPaleta ? base.clone().multiplyScalar(1.15) : col(E.suelo || "#2b2d32");
  }

  function estado(hora, nub) {
    const s = {};
    if (esEstudio) {
      Object.assign(s, { cenit: estudioCenit.clone(), horiz: estudioHoriz.clone(), luz: new THREE.Color(1, 1, 1), int: 1, est: 0, noche: nocturno ? 1 : 0,
        env: 1, solVis: 0, lunaVis: 0, solDir: new THREE.Vector3(0, 1, 0), nub: 0, glow: 0 });
      return s;
    }
    if (esEspacio) {
      Object.assign(s, { cenit: col("#000000"), horiz: col("#2c2d33"), luz: col("#ffffff"), int: 3.3, cielo: col("#30343e"), sueloAmb: col("#060606"),
        amb: 0.25, env: 0.25, est: 1.3, noche: 0, solDir: dirDe(60 * G + RUMBO, 24 * G), solVis: 1, lunaVis: 0, nub: 0, glow: 0.25 });
      s.luzDir = s.solDir.clone();
      return s;
    }
    let h = ((hora % 24) + 24) % 24, i = 0;
    while (i < HORAS.length - 2 && h >= HORAS[i + 1].h) i++;
    const a = HORAS[i], b = HORAS[i + 1], u = suave(0, 1, (h - a.h) / Math.max(b.h - a.h, 1e-6));
    for (const k of ["cenit", "horiz", "luz", "cielo", "sueloAmb"]) s[k] = a[k].clone().lerp(b[k], u);
    for (const k of ["int", "amb", "env", "est", "noche"]) s[k] = a[k] + (b[k] - a[k]) * u;
    // sol: arco de 6,2 h a 19,8 h; la luz es el sol de día y la luna de noche
    const fs = (h - 6.2) / 13.6;
    const elSol = 64 * Math.sin(Math.PI * fs) * (fs > 0 && fs < 1 ? 1 : 0) + (fs <= 0 || fs >= 1 ? -8 : 0);
    const azSol = (40 + 120 * (h - 13) / 6.8) * G + RUMBO;
    s.solDir = dirDe(azSol, elSol * G);
    s.solVis = suave(-3, 1, elSol) * (1 - s.noche);
    s.lunaVis = suave(0.4, 0.9, s.noche);
    const luzSol = dirDe(azSol, Math.max(elSol, 3) * G);
    s.luzDir = luzSol.lerp(LUNA_DIR, suave(0.2, 0.8, s.noche)).normalize();
    s.glow = 1;
    // nubosidad: cielo gris, sol débil, ambiente fuerte
    const n = clamp(nub, 0, 1);
    s.nub = n;
    s.cenit.lerp(gris(s.horiz, 0.8 - 0.4 * s.noche), 0.8 * n);
    s.horiz.lerp(gris(s.horiz, 0.95), 0.65 * n);
    s.int *= 1 - 0.72 * n; s.amb *= 1 + 0.9 * n; s.est *= 1 - n; s.glow = 1 - 0.8 * n; s.solVis *= 1 - 0.85 * n;
    if (HAZE) s.horiz.lerp(HAZE.clone().multiplyScalar(0.35 + 0.65 * (1 - s.noche)), 0.35 * (1 - s.noche));
    return s;
  }
  function tenir(s) {
    if (TINTE) { const f = op.tinteFuerza; s.horiz.lerp(TINTE, f); s.cenit.lerp(TINTE.clone().multiplyScalar(0.6), f * 0.7); }
    return s;
  }

  // Sin post (render directo): la niebla de three se mezcla DESPUÉS del mapeo de tonos y del paso a sRGB; para que
  // el suelo velado y el cielo den el mismo color, la niebla se lleva a ese espacio aquí.
  const sinPost = !!(renderer.getContextAttributes && renderer.getContextAttributes().antialias);
  function aSalida(c) {
    const e = renderer.toneMappingExposure || 1, tm = renderer.toneMapping;
    let r = c.r * e, gg = c.g * e, b = c.b * e;
    if (tm === THREE.ACESFilmicToneMapping) {
      r /= 0.6; gg /= 0.6; b /= 0.6;
      const i0 = 0.59719 * r + 0.35458 * gg + 0.04823 * b, i1 = 0.076 * r + 0.90834 * gg + 0.01566 * b, i2 = 0.0284 * r + 0.13383 * gg + 0.83777 * b;
      const f = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
      const a0 = f(i0), a1 = f(i1), a2 = f(i2);
      r = 1.60475 * a0 - 0.53108 * a1 - 0.07367 * a2; gg = -0.10208 * a0 + 1.10813 * a1 - 0.00605 * a2; b = -0.00327 * a0 - 0.07276 * a1 + 1.07602 * a2;
    } else if (tm !== THREE.NoToneMapping) {      // neutral (AgX se aproxima con neutral)
      const x = Math.min(r, gg, b), off = x < 0.08 ? x - 6.25 * x * x : 0.04;
      r -= off; gg -= off; b -= off;
      const pk = Math.max(r, gg, b);
      if (pk >= 0.76) {
        const d = 0.24, np = 1 - d * d / (pk + d - 0.76), k = np / pk; r *= k; gg *= k; b *= k;
        const w = 1 - 1 / (0.15 * (pk - np) + 1); r += (np - r) * w; gg += (np - gg) * w; b += (np - b) * w;
      }
    }
    const s = (v) => { v = clamp(v, 0, 1); return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; };
    return new THREE.Color(s(r), s(gg), s(b));
  }

  // ------------------------------------------------------------------ cúpula de cielo
  const BANDA = esEstudio ? 0.32 : esEspacio ? 0.05 : 0.085;
  const uniCielo = () => ({
    uCenit: { value: new THREE.Color() }, uHoriz: { value: new THREE.Color() }, uFog: { value: new THREE.Color() },
    uSolDir: { value: new THREE.Vector3(0, 1, 0) }, uSolCol: { value: new THREE.Color() }, uSolVis: { value: 0 }, uGlow: { value: 1 },
    uLunaDir: { value: LUNA_DIR.clone() }, uLunaVis: { value: 0 }, uEst: { value: 0 }, uNubes: { value: 0 }, uNubCol: { value: new THREE.Color() },
    uNubSom: { value: new THREE.Color() }, uT: { value: 0 }, uViento: { value: new THREE.Vector2(0.012, 0.004) }, uBanda: { value: BANDA },
    uEnv: { value: 0 }, uSueloEnv: { value: new THREE.Color() }, uSemilla: { value: (semilla % 97) * 1.37 },
    uDiagC: { value: new THREE.Vector2(0, 1) },
  });
  const VERT_CIELO = `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const FRAG_CIELO = `
    uniform vec3 uCenit, uHoriz, uFog, uSolDir, uSolCol, uLunaDir, uNubCol, uNubSom, uSueloEnv;
    uniform float uSolVis, uGlow, uLunaVis, uEst, uNubes, uT, uBanda, uEnv, uSemilla; uniform vec2 uViento, uDiagC;
    varying vec3 vD;
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float h31(vec3 p){ p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
    float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * ruido(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
    void main(){
      vec3 d = normalize(vD); float y = d.y, yy = max(y, 0.0);
      vec3 c = mix(uHoriz, uCenit, 1.0 - pow(1.0 - yy, 2.6));
      float ms = max(dot(d, uSolDir), 0.0);
      c += uSolCol * uSolVis * uGlow * (pow(ms, 5.0) * 0.22 + pow(ms, 48.0) * 0.5);
      float cob = 0.0;
      if (uNubes > 0.0 && y > 0.0) {
        vec2 q = d.xz / (y + 0.1) * 1.3 + uViento * uT + uSemilla;
        float n = fbm(q), n2 = fbm(q * 2.1 + 3.0);
        cob = smoothstep(1.02 - uNubes, 1.3 - uNubes * 0.75, n + 0.12 * n2) * smoothstep(0.0, 0.22, y);
        float luz = clamp(0.55 + (n - fbm(q + uSolDir.xz * 0.12)) * 3.0, 0.0, 1.0);
        vec3 nc = mix(uNubSom, uNubCol, luz) + uSolCol * uSolVis * pow(ms, 6.0) * 0.35;
        c = mix(c, nc, cob * 0.94);
      }
      if (uEst > 0.0 && y > 0.02) {
        vec3 qq = d * 190.0 + uSemilla, q = floor(qq), f = fract(qq) - 0.5 - (vec3(h31(q + 1.3), h31(q + 2.7), h31(q + 4.1)) - 0.5) * 0.5;
        float s = h31(q), px = fwidth(qq.x) + fwidth(qq.y);
        float b = step(0.9968, s) * (0.3 + 0.7 * h31(q + 3.1)) * smoothstep(0.02, 0.3, y) * (1.0 - smoothstep(0.0, max(px * 1.2, 0.06), length(f)));
        c += vec3(0.85, 0.9, 1.0) * b * uEst * 0.9 * (1.0 - cob);
      }
      c += uSolCol * 14.0 * uSolVis * smoothstep(0.99986, 0.99992, ms) * (1.0 - cob * 0.9);
      float ml = max(dot(d, uLunaDir), 0.0);
      float disco = smoothstep(0.99975, 0.99982, ml);
      c = mix(c, vec3(1.6, 1.62, 1.7) * (0.85 + 0.15 * h21(floor(d.xy * 900.0))), disco * uLunaVis * (1.0 - cob));
      c += vec3(0.5, 0.6, 0.8) * pow(ml, 300.0) * 0.12 * uLunaVis;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      float w = 1.0 - smoothstep(0.0, uBanda, y);
      vec3 bajo = uFog;
      if (uEnv > 0.5) bajo = mix(uFog, uSueloEnv, smoothstep(0.0, -0.25, y));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, bajo, w);
      gl_FragColor.rgb += (h21(gl_FragCoord.xy + fract(uT) * 37.0) - 0.5) / 255.0;
      if (uDiagC.x > 0.5 && y < -uDiagC.y) gl_FragColor.rgb = vec3(1.0, 0.0, 1.0);   // diagnóstico: cielo bajo el horizonte = hueco
    }`;
  const UC = uniCielo();
  const matCielo = new THREE.ShaderMaterial({ uniforms: UC, vertexShader: VERT_CIELO, fragmentShader: FRAG_CIELO,
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false });
  const cielo = marcar(new THREE.Mesh(new THREE.SphereGeometry(50, 64, 32), matCielo));
  cielo.renderOrder = -1000; cielo.frustumCulled = false; cielo.name = "entorno-cielo";
  g.add(cielo);

  // ------------------------------------------------------------------ suelo: texturas de detalle (sin costura)
  const SUELOS = {
    cesped: { tile: 3, a: "#62843f", b: "#8d9a52", c: "#476c32", var: 38, rug: 0.95 },
    tierra: { tile: 4, a: "#8a6a48", b: "#a1825c", c: "#6a4f36", var: 30, rug: 0.95 },
    arena: { tile: 6, a: "#d8bd8e", b: "#e3cda4", c: "#c3a275", var: 60, rug: 0.92 },
    nieve: { tile: 8, a: "#e2e9f2", b: "#f2f5fa", c: "#c9d6e6", var: 50, rug: 0.75 },
    asfalto: { tile: 4, a: "#4a4c50", b: "#55575b", c: "#3b3d41", var: 30, rug: 0.88 },
    baldosa: { tile: 3, a: "#a3a098", b: "#b2afa6", c: "#8b887f", var: 26, rug: 0.85 },
    adoquin: { tile: 2.4, a: "#8f8a82", b: "#a09a90", c: "#77726a", var: 24, rug: 0.88 },
    regolito: { tile: 6, a: "#8f8d8a", b: "#a3a19d", c: "#6f6d6a", var: 45, rug: 0.97 },
    liso: { tile: 4, a: "#2b2d32", b: "#2b2d32", c: "#2b2d32", var: 40, rug: 0.82 },
  };
  const S = SUELOS[tipoSuelo] || SUELOS.cesped;
  function pintar(c, w, h) {
    const r = K.aleatorio(semilla * 7 + 3), gr = (v) => { v = Math.round(clamp(v, 0, 255)); return `rgb(${v},${v},${v})`; };
    const ws = (fn) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) fn(dx, dy); };     // envoltura
    const mancha = (x, y, rad, color, alfa) => {
      c.globalAlpha = alfa; c.fillStyle = color;
      ws((dx, dy) => { if (x + dx + rad < 0 || x + dx - rad > w || y + dy + rad < 0 || y + dy - rad > h) return; c.beginPath(); c.arc(x + dx, y + dy, rad, 0, 6.2832); c.fill(); });
    };
    c.globalAlpha = 1; c.fillStyle = gr(222); c.fillRect(0, 0, w, h);
    if (tipoSuelo === "cesped" || tipoSuelo === "tierra") {
      for (let i = 0; i < 260; i++) mancha(r() * w, r() * h, 8 + r() * 30, gr(195 + r() * 50), 0.25);
      c.lineCap = "round";
      const n = tipoSuelo === "cesped" ? 9000 : 2500;
      for (let i = 0; i < n; i++) {
        const x = r() * w, y = r() * h, l = tipoSuelo === "cesped" ? 5 + r() * 9 : 1 + r() * 3, a = -1.57 + (r() - 0.5) * 1.1, v = 165 + r() * 90;
        c.globalAlpha = 0.55; c.strokeStyle = `rgb(${Math.round(v * (0.92 + r() * 0.1))},${Math.round(v)},${Math.round(v * 0.86)})`; c.lineWidth = 1 + r() * 1.4;
        ws((dx, dy) => { if (x + dx < -20 || x + dx > w + 20 || y + dy < -20 || y + dy > h + 20) return; c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); c.stroke(); });
      }
    } else if (tipoSuelo === "arena") {
      for (let i = 0; i < 200; i++) mancha(r() * w, r() * h, 10 + r() * 40, gr(200 + r() * 50), 0.2);
      c.lineCap = "round";
      for (let k = 0; k < 900; k++) {           // ondulitas de viento: trazos cortos y curvos, casi paralelos
        const x0 = r() * w, y0 = r() * h, l = 12 + r() * 30, amp = 1 + r() * 2.5, v = r() < 0.5 ? 165 : 245;
        c.globalAlpha = 0.07 + r() * 0.06; c.strokeStyle = gr(v); c.lineWidth = 1.2 + r() * 1.5;
        ws((dx, dy) => { if (x0 + dx < -50 || x0 + dx > w + 50 || y0 + dy < -10 || y0 + dy > h + 10) return; c.beginPath();
          for (let u = 0; u <= 1.001; u += 0.2) { const x = x0 + dx + u * l, y = y0 + dy + Math.sin(u * 3.1416) * amp; u ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); });
      }
      for (let i = 0; i < 5000; i++) mancha(r() * w, r() * h, 0.6 + r() * 1.2, gr(140 + r() * 110), 0.5);
    } else if (tipoSuelo === "nieve") {
      for (let i = 0; i < 160; i++) mancha(r() * w, r() * h, 12 + r() * 40, gr(225 + r() * 30), 0.25);
      for (let i = 0; i < 2500; i++) mancha(r() * w, r() * h, 0.6 + r() * 1.3, r() < 0.15 ? gr(255) : gr(205 + r() * 30), 0.6);
    } else if (tipoSuelo === "asfalto" || tipoSuelo === "regolito") {
      for (let i = 0; i < 220; i++) mancha(r() * w, r() * h, 10 + r() * 36, gr(195 + r() * 55), 0.22);
      for (let i = 0; i < 9000; i++) mancha(r() * w, r() * h, 0.5 + r() * 1.5, gr(110 + r() * 145), 0.55);
      if (tipoSuelo === "regolito") for (let i = 0; i < 14; i++) {
        const x = r() * w, y = r() * h, rad = 6 + r() * 26;
        mancha(x, y, rad, gr(165), 0.35); mancha(x + rad * 0.12, y + rad * 0.12, rad * 0.8, gr(205), 0.3);
      }
    } else if (tipoSuelo === "baldosa" || tipoSuelo === "adoquin") {
      const nx = tipoSuelo === "baldosa" ? 2 : 6, ny = tipoSuelo === "baldosa" ? 2 : 12, cw = w / nx, ch = h / ny;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const off = tipoSuelo === "adoquin" && j % 2 ? cw / 2 : 0;
        c.globalAlpha = 1; c.fillStyle = gr(200 + r() * 40);
        ws((dx, dy) => c.fillRect(i * cw + off + dx, j * ch + dy, cw, ch));
      }
      for (let i = 0; i < 7000; i++) mancha(r() * w, r() * h, 0.5 + r() * 1.3, gr(150 + r() * 100), 0.4);
      c.globalAlpha = 0.75; c.fillStyle = gr(120);
      const j0 = tipoSuelo === "baldosa" ? 3 : 4;
      for (let j = 0; j < ny; j++) {
        ws((dx, dy) => c.fillRect(dx, j * ch + dy - j0 / 2, w, j0));
        for (let i = 0; i < nx; i++) { const off = tipoSuelo === "adoquin" && j % 2 ? cw / 2 : 0; ws((dx, dy) => c.fillRect(i * cw + off + dx - j0 / 2, j * ch + dy, j0, ch)); }
      }
    } else {   // liso
      for (let i = 0; i < 4000; i++) mancha(r() * w, r() * h, 0.7 + r() * 1.5, gr(212 + r() * 22), 0.5);
    }
    c.globalAlpha = 1;
  }
  const texSuelo = V.textura(1024, 1024, pintar, { repetir: [1, 1] });
  texSuelo.wrapS = texSuelo.wrapT = THREE.RepeatWrapping;
  texSuelo.anisotropy = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 8;
  texSuelo.needsUpdate = true;

  // colores del suelo (tema: el nocturno los apaga; colorSuelo manda)
  let cA = col(S.a), cB = col(S.b), cC = col(S.c);
  if (esEstudio) { cA = estudioPiso.clone(); cB = estudioPiso.clone().multiplyScalar(1.05); cC = estudioPiso.clone().multiplyScalar(0.92); }
  else if (op.colorSuelo) { const b = col(op.colorSuelo); cA = b; cB = b.clone().lerp(new THREE.Color(1, 1, 1), 0.12); cC = b.clone().multiplyScalar(0.75); }
  if (nocturno && !esEstudio) for (const cc of [cA, cB, cC]) { cc.lerp(gris(cc, 1), 0.3).multiplyScalar(0.8); }

  // geometría polar densa cerca y abierta lejos (sigue a la cámara)
  // (exteriores: disco cercano de 1,6 × alcance con sombras; más allá sigue el suelo lejano, igual de color y luz)
  const FMAX = 2.2 * 1.6;
  const R_SUELO = FISICO ? Math.max(ALC * 1.6, 400) : ALC * FMAX / Math.min(1, op.niebla || 1) * 1.05;
  function discoPolar(R, anillos, sectores, r0) {
    const pos = [], uv = [], idx = [];
    pos.push(0, 0, 0); uv.push(0, 0);
    for (let j = 1; j <= anillos; j++) {
      const r = r0 ? r0 * Math.pow(R / r0, (j - 1) / (anillos - 1)) : R * Math.pow(j / anillos, 2.2);
      for (let i = 0; i < sectores; i++) {
        const a = i / sectores * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r;
        pos.push(x, 0, z); uv.push(x / S.tile, -z / S.tile);
      }
    }
    for (let i = 0; i < sectores; i++) idx.push(0, 1 + (i + 1) % sectores, 1 + i);
    for (let j = 1; j < anillos; j++) for (let i = 0; i < sectores; i++) {
      const a = 1 + (j - 1) * sectores + i, b = 1 + (j - 1) * sectores + (i + 1) % sectores, c = a + sectores, d = b + sectores;
      idx.push(a, b, c, b, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const n = new Float32Array(pos.length); for (let i = 1; i < n.length; i += 3) n[i] = 1;
    geo.setAttribute("normal", new THREE.BufferAttribute(n, 3));
    geo.setIndex(idx);
    return geo;
  }

  // GLSL común: ruido de valor en coordenadas de mundo (sin repetición)
  const GLSL_RUIDO = `
    float eh21(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
    float eru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(eh21(i), eh21(i + vec2(1.0, 0.0)), f.x), mix(eh21(i + vec2(0.0, 1.0)), eh21(i + vec2(1.0, 1.0)), f.x), f.y); }
    float efbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * eru(p); p = p * 2.07 + vec2(5.1, 1.3); a *= 0.5; } return s; }`;

  const ORILLA = op.orilla, NIVEL_MAR = -0.22, HUNDE = 2.2;
  // altura de la arena en la costa: baja de y = 0 a -HUNDE entre orilla + 3 y orilla - 14
  const bajadaCosta = (z) => (esCosta ? -HUNDE * suave(ORILLA + 3, ORILLA - 14, z) : 0);
  let zLinea = ORILLA;
  if (esCosta) { let a = ORILLA + 3, b = ORILLA - 14; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (bajadaCosta(m) > NIVEL_MAR) a = m; else b = m; } zLinea = (a + b) / 2; }
  const PLANO = esEspacio ? 45 : 1e9, CURVA = esEspacio ? 1 / (2 * 1600) : 0;

  // tabla del borde del terreno montado encima (color por ángulo alrededor del origen, raíz cuadrada; a = agua)
  const TABLA_N = 256, tablaDatos = new Uint8Array(TABLA_N * 4);
  const texTabla = new THREE.DataTexture(tablaDatos, TABLA_N, 1, THREE.RGBAFormat);
  texTabla.wrapS = THREE.RepeatWrapping; texTabla.magFilter = texTabla.minFilter = THREE.LinearFilter; texTabla.needsUpdate = true;
  const US = {
    uColA: { value: cA }, uColB: { value: cB }, uColC: { value: cC }, uEscala: { value: S.var },
    uCentro: { value: new THREE.Vector2(0, 0) }, uPlano: { value: PLANO }, uCurva: { value: CURVA },
    uCosta: { value: new THREE.Vector4(ORILLA, esCosta ? 1 : 0, HUNDE, zLinea) },
    uPozo: { value: esEstudio ? 0.55 : 0 }, uRadioPozo: { value: 9 },
    uDisco: { value: new THREE.Vector3(0, 0, R_SUELO) }, uDiag: { value: op.diagnostico ? 1 : 0 },
    uTabla: { value: texTabla }, uTablaModo: { value: 0 }, uMarCol: { value: col(nocturno ? "#0f2f3c" : "#14506a") },
    uMacro: { value: FISICO ? 1 : 0 },
  };
  const VERT_MUNDO = (extra, lejano) => (s) => s
    .replace("#include <common>", "#include <common>\nvarying vec3 vMundo; varying float vProfL; uniform vec2 uCentro; uniform float uPlano, uCurva; uniform vec4 uCosta;")
    .replace("#include <begin_vertex>", `#include <begin_vertex>
      { vec4 wp0 = modelMatrix * vec4(transformed, 1.0);
        float rr = length(wp0.xz - uCentro), dr = max(rr - uPlano, 0.0);
        ${extra ? "transformed.y -= dr * dr * uCurva; transformed.y -= uCosta.y * uCosta.z * smoothstep(uCosta.x + 3.0, uCosta.x - 14.0, wp0.z);" : ""}
        vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz; }`)
    .replace("#include <project_vertex>", "#include <project_vertex>\n" + (lejano ? GLSL_LEJ_V : "vProfL = 0.0;"));
  // color del suelo (mismo código cerca y lejos: no hay costura); las escalas finas se apagan cuando el píxel las cubre
  const FRAG_SUELO = (lejano) => (s) => s
    .replace("#include <common>", `#include <common>
      varying vec3 vMundo; varying float vProfL; uniform vec3 uColA, uColB, uColC, uDisco, uMarCol; uniform float uEscala, uPozo, uRadioPozo, uDiag, uTablaModo, uMacro;
      uniform vec2 uCentro; uniform vec4 uCosta; uniform sampler2D uTabla; float aguaL = 0.0;
      ${GLSL_RUIDO}`)
    .replace("#include <map_fragment>", `#include <map_fragment>
      { vec2 p = vMundo.xz;
        float fw = length(fwidth(p));
        float m1 = mix(0.5, efbm(p / uEscala), 1.0 - smoothstep(uEscala * 0.25, uEscala, fw));
        float m2 = efbm(p / (uEscala * 4.3) + 17.0);
        float m3 = mix(0.5, efbm(p / (uEscala * 0.31) + 41.0), 1.0 - smoothstep(uEscala * 0.08, uEscala * 0.31, fw));
        vec3 base;
        ${lejano ? `if (uTablaModo > 0.5) {
          vec4 tb = texture2D(uTabla, vec2(atan(p.y, p.x) / 6.2831853 + 0.5, 0.5));
          base = tb.rgb * tb.rgb * (0.9 + 0.2 * m1) * (0.92 + 0.16 * m2); aguaL = smoothstep(0.35, 0.65, tb.a);
        } else` : ""} {
          base = mix(uColA, uColB, smoothstep(0.38, 0.68, m1));
          base = mix(base, uColC, smoothstep(0.52, 0.78, m3) * 0.55);
          base *= (0.86 + 0.28 * m2) * 1.18;
          float rc = length(p - uCentro);
          base *= 1.0 + uPozo * exp(-pow(rc / uRadioPozo, 2.0));
          if (uCosta.y > 0.5) base *= 1.0 - 0.38 * smoothstep(uCosta.w + 6.0, uCosta.w + 0.3, p.y);
          ${lejano ? "if (uCosta.y > 0.5) aguaL = smoothstep(uCosta.w - 4.0, uCosta.w - 30.0, p.y);" : ""}
        }
        if (uMacro > 0.5) {      // macrotextura: campos y manchas de cientos de metros a kilómetros
          float m4 = efbm(p / 650.0 + 3.0), m5 = efbm(p / 4100.0 + 9.0);
          base *= (0.9 + 0.2 * m4) * (0.94 + 0.12 * m5);
        }
        diffuseColor.rgb *= base;
        diffuseColor.rgb = mix(diffuseColor.rgb, uMarCol, aguaL); }`)
    .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.12, aguaL);")
    .replace("#include <fog_fragment>", `#include <fog_fragment>
      #ifdef USE_FOG
      ${lejano ? `if (uDiag > 0.5) { gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.0, 0.9, 1.0), 0.35 * step(0.5, fract(length(vMundo.xz) / 400.0)));
        if (length(vMundo.xz - uDisco.xy) > ${(R_OUT * 0.9).toFixed(1)} && fogFactor < 0.995) gl_FragColor.rgb = vec3(1.0, 0.0, 1.0); }`
    : `if (uDiag > 0.5 && fogNear >= 0.0) { float rd = length(vMundo.xz - uDisco.xy); if (rd > uDisco.z * 0.5 && fogFactor < 0.995) gl_FragColor.rgb = vec3(1.0, 0.0, 1.0); }`}
      #endif`)
    .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n" + (lejano ? GLSL_LEJ_F : ""));
  function matTierra(lejano) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texSuelo, roughness: S.rug, metalness: 0, dithering: true });
    m.envMapIntensity = esEstudio ? 0.6 : 0.35;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, US);
      sh.vertexShader = VERT_MUNDO(!lejano, lejano)(sh.vertexShader);
      sh.fragmentShader = FRAG_SUELO(lejano)(sh.fragmentShader);
    };
    m.customProgramCacheKey = () => "entorno-suelo" + (lejano ? "-lejano" : "");
    return m;
  }
  const matSuelo = matTierra(false);
  const suelo = marcar(new THREE.Mesh(discoPolar(R_SUELO, 64, 160), matSuelo));
  suelo.receiveShadow = true; suelo.castShadow = false; suelo.frustumCulled = false; suelo.name = "entorno-suelo";
  suelo.renderOrder = -10;
  g.add(suelo);
  // suelo lejano: disco de 2000 km que sigue a la cámara, dibujado antes que todo con su propia profundidad
  let lejano = null;
  if (LEJANO) {
    lejano = marcar(new THREE.Mesh(discoPolar(R_OUT, 110, 256, 4), matTierra(true)));
    lejano.receiveShadow = false; lejano.castShadow = false; lejano.frustumCulled = false; lejano.name = "entorno-lejano";
    lejano.renderOrder = -995;
    g.add(lejano);
    // tras el fondo lejano: se borra la profundidad (la escena se dibuja encima con la suya)
    const gl0 = new THREE.BufferGeometry(); gl0.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
    const limpiar = new THREE.Mesh(gl0, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, depthTest: false, fog: false }));
    limpiar.renderOrder = -990; limpiar.frustumCulled = false; limpiar.name = "entorno-limpiar-profundidad";
    limpiar.onAfterRender = (r) => { r.clearDepth(); };
    g.add(limpiar);
  }

  // ------------------------------------------------------------------ mar (costa)
  let mar = null, texOlas = null;
  const MAR_TILE = 24;
  if (esCosta) {
    texOlas = V.textura(512, 512, (c, w, h) => {
      const img = c.createImageData(w, h), d = img.data, rr = K.aleatorio(semilla + 91), ondas = [];
      for (let k = 0; k < 14; k++) ondas.push({ fx: Math.round((rr() - 0.5) * 12), fy: Math.round(1 + rr() * 9), a: 0.6 / (1 + k * 0.35), p: rr() * 6.28 });
      const H = (x, y) => { let s = 0; for (const o of ondas) s += o.a * Math.sin(6.2832 * (o.fx * x + o.fy * y) + o.p); return s; };
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const x = i / w, y = j / h, e = 1 / w;
        const dx = (H(x + e, y) - H(x - e, y)) / (2 * e) * 0.012, dy = (H(x, y + e) - H(x, y - e)) / (2 * e) * 0.012;
        const nz = 1 / Math.sqrt(1 + dx * dx + dy * dy), o = (j * w + i) * 4;
        d[o] = (-dx * nz * 0.5 + 0.5) * 255; d[o + 1] = (-dy * nz * 0.5 + 0.5) * 255; d[o + 2] = (nz * 0.5 + 0.5) * 255; d[o + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    }, { datos: true });
    texOlas.wrapS = texOlas.wrapT = THREE.RepeatWrapping; texOlas.anisotropy = texSuelo.anisotropy; texOlas.needsUpdate = true;
    const LARGO = R_SUELO * 1.4, ANCHO_MAR = R_SUELO * 2;
    const geo = new THREE.PlaneGeometry(ANCHO_MAR, LARGO, 1, 1); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -LARGO / 2);
    const uv = geo.attributes.uv, p = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / MAR_TILE, -p.getZ(i) / MAR_TILE);
    const fis = T.tipo === "fisico";
    const mm = new (fis ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)(Object.assign({ color: nocturno ? 0x123848 : 0x14506a,
      roughness: 0.14, metalness: 0, normalMap: texOlas, normalScale: new THREE.Vector2(0.55, 0.55), dithering: true }, fis ? { clearcoat: 0.6, clearcoatRoughness: 0.08 } : {}));
    mm.envMapIntensity = 1;
    const UM = { uT: { value: 0 }, uLinea: { value: zLinea }, uDisco: { value: new THREE.Vector3(0, 0, R_SUELO) }, uDiag: US.uDiag, uCentro: US.uCentro, uPlano: US.uPlano, uCurva: US.uCurva, uCosta: US.uCosta,
      uBajo: { value: col(nocturno ? "#1d5560" : "#2f8f98") } };
    mm.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, UM);
      sh.vertexShader = VERT_MUNDO(false)(sh.vertexShader);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vMundo; uniform float uT, uLinea, uDiag; uniform vec3 uDisco, uBajo; ${GLSL_RUIDO}`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          float dm = uLinea - vMundo.z;
          float ola = sin(vMundo.x * 0.21 + uT * 1.1) * 0.7 + sin(vMundo.x * 0.067 - uT * 0.6) * 1.1 + (efbm(vMundo.xz * 0.35 + uT * 0.2) - 0.5) * 2.0;
          float espuma = (1.0 - smoothstep(0.2, 2.6, dm + ola * 0.35)) * step(-0.3, dm);
          espuma *= 0.55 + 0.45 * smoothstep(0.35, 0.65, efbm(vMundo.xz * 1.7 + vec2(uT * 0.3, 0.0)));
          diffuseColor.rgb = mix(uBajo, diffuseColor.rgb, smoothstep(1.0, 18.0, dm));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.95, 0.96), espuma * 0.85);`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.8, espuma);")
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          normal = normalize(mix(normal, nonPerturbedNormal, smoothstep(10.0, 70.0, length(vViewPosition))));   // sin rayas de aliasing a lo lejos`)
        .replace("#include <fog_fragment>", `#include <fog_fragment>
          #ifdef USE_FOG
          if (uDiag > 0.5 && fogNear >= 0.0) { vec2 q = vMundo.xz - uDisco.xy; if ((abs(q.x) > uDisco.z * 0.5 || -q.y > uDisco.z * 0.7) && fogFactor < 0.995) gl_FragColor.rgb = vec3(1.0, 0.0, 1.0); }
          #endif`);
    };
    mm.customProgramCacheKey = () => "entorno-mar";
    mar = marcar(new THREE.Mesh(geo, mm));
    mar.position.set(0, NIVEL_MAR, ORILLA + 4); mar.receiveShadow = true; mar.frustumCulled = false; mar.name = "entorno-mar";
    mar.userData.uni = UM;
    g.add(mar);
  }

  if (op.suelo === false) suelo.visible = false;      // sin piso propio (lo pone otra pieza: terreno, bioma, un suelo propio)
  if (op.mar === false && mar) mar.visible = false;   // sin mar (costa) propio

  // ------------------------------------------------------------------ fondo lejano (anillos de relieve a escala real)
  // Bandas de relieve alrededor del origen, más allá del terreno (2,1 × alcance) y a la distancia que la bruma deja
  // ver: colinas, montañas (crestas por ruido de crestas con deformación, bosque en la base, roca, nieve), dunas;
  // el relieve se calcula en la GPU (silueta fina: 2048 muestras por vuelta) y se apaga donde hay agua.
  const partesFondo = [];
  const tierra = (x, z) => (esCosta ? suave(ORILLA + 40, ORILLA + 160, z) : 1);
  function perfilAng(sem, rugoso) {
    const rr = K.aleatorio(sem), fr = [2, 3, 5, 7, 11, 17, 29, 41], q = fr.map((f) => ({ f, a: 1 / Math.pow(f, rugoso ? 0.8 : 1.05), p: rr() * 6.2832 }));
    const sa = q.reduce((s, o) => s + o.a, 0);
    return (th) => { let s = 0; for (const o of q) s += o.a * Math.sin(o.f * th + o.p); return s / sa * 1.8; };   // ≈ -1…1
  }
  const quiere = (x) => fondos.indexOf(x) >= 0;
  const UF = {      // colores del fondo (se ajustan al terreno cuando lo hay)
    uBaseC: { value: col(lugar === "nieve" ? "#e6edf5" : lugar === "desierto" ? "#cda575" : lugar === "costa" ? "#7c8a4a" : "#5a7a3c") },
    uBosqueC: { value: col(lugar === "nieve" ? "#344a36" : "#2c4a27") }, uRocaC: { value: col(lugar === "desierto" ? "#a7795a" : "#77767a") },
    uNieveC: { value: col("#f1f5fa") },
  };
  if (nocturno) for (const k in UF) UF[k].value.multiplyScalar(0.75);
  const GLSL_ANILLO = `
    uniform vec4 uAn, uAn2; uniform sampler2D uTabla; uniform float uTablaModo; uniform vec4 uCosta;
    varying vec3 vPA; varying float vNY;
    float tierraA(vec2 p){
      float t = 1.0;
      if (uTablaModo > 0.5) t = 1.0 - smoothstep(0.35, 0.65, texture2D(uTabla, vec2(atan(p.y, p.x) / 6.2831853 + 0.5, 0.5)).a);
      else if (uCosta.y > 0.5) t = smoothstep(uCosta.x + 40.0, uCosta.x + 160.0, p.y);
      return t; }
    float crestas(vec2 p){ float a = 0.5, s = 0.0, w = 1.0;
      for (int i = 0; i < 7; i++){ float n = 1.0 - abs(eru(p) * 2.0 - 1.0); n *= n; s += a * n * w; w = clamp(n * 1.8, 0.0, 1.0);
        p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.03 + vec2(3.1, 7.7); a *= 0.5; } return s; }
    float alturaA(vec2 p){
      float r = length(p), s = (r - uAn.x) / (uAn.y - uAn.x);
      float env = smoothstep(0.0, 0.28, s) * smoothstep(1.0, 0.6, s);
      vec2 q = p / uAn2.w + uAn2.x;
      float h;
      if (uAn.w < 0.5) h = 0.25 + 0.95 * efbm(q) * efbm(q * 0.37 + 4.0) * 2.2;
      else if (uAn.w < 1.5) { vec2 w = vec2(efbm(q * 0.45 + 5.0), efbm(q * 0.45 + 11.0)) - 0.5; h = pow(crestas(q + w * 1.4) * 1.25, 1.6) * (0.55 + 0.6 * efbm(q * 0.21 + 2.0)); }
      else { float d = abs(sin(dot(q, vec2(0.8, 0.6)) * 2.6 + efbm(q * 0.8) * 5.0)); h = pow(1.0 - d, 1.5) * 0.7 + 0.35 * efbm(q * 0.6); }
      h *= uAn.z * env;
      if (uAn2.z > 0.0) h += uAn2.z * env * smoothstep(0.38, 0.6, efbm(p / 1300.0 + 7.0)) * (0.55 + 0.45 * eru(fract(p / 14000.0) * 1000.0));
      return mix(-60.0, h, tierraA(p)) - max(2.0, r * 0.00015);
    }`;
  function anillo(o) {
    const n = 2048, m = o.m || 16, pos = [], idx = [];
    for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) {
      const th = i / n * Math.PI * 2, r = o.r0 + (o.r1 - o.r0) * j / m;
      pos.push(Math.sin(th) * r, 0, Math.cos(th) * r);
    }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
    geo.setIndex(idx);
    const ua = { uAn: { value: new THREE.Vector4(o.r0, o.r1, o.alto, o.tipo) }, uAn2: { value: new THREE.Vector4((semilla + o.sem) * 7.31 % 50, o.nieve || 1e6, o.copa || 0, o.esc) } };
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0, dithering: true });
    mat.envMapIntensity = 0.3;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, ua, UF, { uTabla: US.uTabla, uTablaModo: US.uTablaModo, uCosta: US.uCosta, uDiag: US.uDiag });
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\n varying float vProfL; " + GLSL_RUIDO + GLSL_ANILLO)
        .replace("#include <beginnormal_vertex>", `float hA = alturaA(position.xz), eA = max(uAn2.w * 0.004, 6.0);
          vec3 objectNormal = normalize(vec3(alturaA(position.xz - vec2(eA, 0.0)) - alturaA(position.xz + vec2(eA, 0.0)), 2.0 * eA,
            alturaA(position.xz - vec2(0.0, eA)) - alturaA(position.xz + vec2(0.0, eA))));
          vPA = vec3(position.x, hA, position.z); vNY = objectNormal.y;`)
        .replace("#include <begin_vertex>", "vec3 transformed = vec3(position.x, hA, position.z);")
        .replace("#include <project_vertex>", "#include <project_vertex>\n" + GLSL_LEJ_V);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          uniform vec4 uAn, uAn2; uniform vec3 uBaseC, uBosqueC, uRocaC, uNieveC; uniform float uDiag; varying vec3 vPA; varying float vNY, vProfL; ${GLSL_RUIDO}`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          { vec2 p = vPA.xz; float h = vPA.y, pend = 1.0 - vNY, n1 = efbm(p / 900.0), n2 = efbm(p / 260.0 + 3.0);
            vec3 c = uBaseC * (0.82 + 0.36 * n1);
            float bosque = uAn2.z > 0.0 ? smoothstep(0.38, 0.6, efbm(p / 1300.0 + 7.0)) : 0.0;
            if (uAn.w > 0.5 && uAn.w < 1.5) {          // montaña: bosque abajo, pasto, roca y nieve
              bosque = max(bosque, (1.0 - smoothstep(uAn.z * 0.12, uAn.z * 0.3, h + (n1 - 0.5) * uAn.z * 0.15)) * (1.0 - smoothstep(0.35, 0.6, pend)) * step(0.5, 1.0 - step(1e5, uAn2.y)));
              c = mix(c, uRocaC * (0.75 + 0.5 * n2), max(smoothstep(0.3, 0.55, pend), smoothstep(uAn.z * 0.3, uAn.z * 0.5, h + (n2 - 0.5) * uAn.z * 0.2)));
              c = mix(c, uNieveC * (0.9 + 0.1 * n2), smoothstep(uAn2.y - uAn.z * 0.06, uAn2.y + uAn.z * 0.06, h + (n1 - 0.5) * uAn.z * 0.25) * (1.0 - smoothstep(0.5, 0.75, pend)));
            }
            c = mix(c, uBosqueC * (0.75 + 0.5 * n2), bosque);
            diffuseColor.rgb = c; }`)
        .replace("#include <fog_fragment>", `#include <fog_fragment>
          if (uDiag > 0.5) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.85, 0.0), 0.25);`)
        .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n" + GLSL_LEJ_F);
    };
    mat.customProgramCacheKey = () => "entorno-anillo";
    const malla = marcar(new THREE.Mesh(geo, mat));
    malla.castShadow = false; malla.receiveShadow = false; malla.frustumCulled = false; malla.name = "entorno-" + o.nombre;
    malla.renderOrder = -994;
    g.add(malla); partesFondo.push(malla);
    return malla;
  }
  const D0 = Math.max(2.1 * ALC / (op.niebla || 1), 1500), VKM = VIS0 * 1000 / (op.niebla || 1);
  if (fondos.length && !FISICO) console.warn("[entorno] el fondo lejano solo existe en exteriores");
  if (FISICO) {
    let cur = D0;
    const colinas = quiere("colinas") || quiere("bosque"), copa = quiere("bosque") ? 22 : 0;
    const mid = (a, b) => (a + b) / 2, lim = (x, a, b) => clamp(x, a, b);
    if (colinas) {
      const r1 = cur * 1.7, alto = lim(0.012 * mid(cur, r1), 30, 350) * (quiere("colinas") ? 1 : 0.6);
      anillo({ nombre: "colinas", tipo: 0, r0: cur, r1, alto, esc: alto * 14, copa, sem: 11, m: 16 }); cur = r1;
    }
    if (quiere("dunas")) {
      const r1 = cur * 1.8, alto = lim(0.008 * mid(cur, r1), 12, 200);
      anillo({ nombre: "dunas", tipo: 2, r0: cur, r1, alto, esc: alto * 11, sem: 31, m: 16 }); cur = r1;
    }
    if (quiere("montanas")) {
      const r0 = Math.max(cur, 0.3 * VKM), r1 = Math.max(r0 * 2.2, 0.8 * VKM), alto = lim(0.06 * mid(r0, r1), 350, 4000);
      anillo({ nombre: "montanas", tipo: 1, r0, r1, alto, esc: alto * 3.6, nieve: alto * (lugar === "nieve" ? 0.45 : 0.68), copa: 0, sem: 21, m: 28 });
    } else if (colinas || quiere("dunas")) {
      const r1 = Math.max(cur * 2.1, 0.6 * VKM), du = !colinas, alto = lim((du ? 0.012 : 0.02) * mid(cur, r1), 40, 900);
      anillo({ nombre: du ? "dunas-lejos" : "colinas-lejos", tipo: du ? 2 : 0, r0: cur, r1, alto, esc: alto * (du ? 11 : 12), copa: copa ? copa * 1.5 : 0, sem: 12, m: 16 });
    }
  }
  const L1 = ALC;
  let matCiudad = null;
  if (quiere("ciudad")) {
    const rr = K.aleatorio(semilla + 51);
    const ventanas = (encendidas) => V.textura(128, 256, (c, w, h) => {
      c.fillStyle = encendidas ? "#000" : "#bdbdbd"; c.fillRect(0, 0, w, h);
      const r2 = K.aleatorio(semilla + (encendidas ? 61 : 62));
      for (let j = 0; j < 24; j++) for (let i = 0; i < 8; i++) {
        const on = r2() < 0.3;
        c.fillStyle = encendidas ? (on ? `rgb(255,${200 + Math.round(r2() * 40)},${130 + Math.round(r2() * 60)})` : "#000") : (r2() < 0.5 ? "#4a525e" : "#5d6672");
        c.fillRect(i * 16 + 5, j * 10.6 + 3.5, 6, 4.5);
      }
    }, { repetir: [1, 1] });
    const mapa = ventanas(false), emis = ventanas(true);
    matCiudad = new THREE.MeshStandardMaterial({ map: mapa, emissiveMap: emis, emissive: col("#ffc58a"), emissiveIntensity: 0, roughness: 0.8, metalness: 0.1, dithering: true });
    matCiudad.envMapIntensity = 0.5;
    matCiudad.onBeforeCompile = (sh) => {       // ventanas a escala real: 8 columnas = 24 m, 24 pisos = 84 m
      sh.vertexShader = sh.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>
        vec2 escV = vec2(length(instanceMatrix[0].xyz) / 24.0, length(instanceMatrix[1].xyz) / 84.0);
        vMapUv *= escV; vEmissiveMapUv *= escV;`);
    };
    matCiudad.customProgramCacheKey = () => "entorno-ciudad";
    const n = 900, geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const im = new THREE.InstancedMesh(geo, matCiudad, n), per = perfilAng(semilla + 53, false);
    const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), cc = new THREE.Color();
    const grises = ["#8f96a0", "#b8b0a2", "#7a828e", "#c9ccd2", "#69717d", "#a8998a", "#9fb0bf"].map(col);
    for (let k = 0; k < n; k++) {
      // exteriores: la silueta de ciudad queda más allá de la zona de rodaje (D0…1,6 D0) y a su escala
      const th = rr() * Math.PI * 2 + RUMBO, s = rr(), r = FISICO ? D0 * (1.1 + 1.1 * s) : L1 * 0.4 + L1 * 0.32 * s, kc = 1;
      const centro = Math.max(0, per(th)), hgt = kc * ((10 + rr() * 22) * (1 + 3 * centro * centro * centro) * (1 - 0.25 * s) + (rr() < 0.03 ? 35 : 0));
      const w = kc * (14 + rr() * 26), d = kc * (14 + rr() * 26);
      ps.set(Math.sin(th) * r, -1, Math.cos(th) * r); sc.set(w, hgt, d); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), th + (rr() - 0.5) * 0.3);
      im.setMatrixAt(k, M4.compose(ps, q, sc));
      im.setColorAt(k, cc.copy(grises[k % grises.length]).multiplyScalar(nocturno ? 0.55 : 0.9 + rr() * 0.2));
    }
    im.castShadow = false; im.receiveShadow = false; im.name = "entorno-ciudad";
    marcar(im); im.frustumCulled = false; g.add(im); partesFondo.push(im);
  }

  // ------------------------------------------------------------------ luces
  const luces = {};
  if (op.luces) {
    const sol = new THREE.DirectionalLight(0xffffff, 1);
    sol.name = "entorno-sol";
    const alc = op.alcanceSombra || L0.sombra;
    if (op.sombras) {
      sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096);
      const sc = sol.shadow.camera; sc.left = sc.bottom = -alc; sc.right = sc.top = alc; sc.near = 1; sc.far = 260;
      sol.shadow.bias = -0.0003; sol.shadow.normalBias = 0.02; sol.shadow.radius = 2.5; sol.shadow.blurSamples = 16;
    }
    g.add(sol, sol.target);
    const amb = new THREE.HemisphereLight(0xffffff, 0x222222, 0.4); g.add(amb);
    luces.sol = sol; luces.ambiente = amb;
    if (esEstudio) {
      const rel = new THREE.DirectionalLight(0xcfdcff, 0.7), con = new THREE.DirectionalLight(0xffffff, 2.2);
      rel.position.set(5, 2, 4); con.position.set(2, 4, -6); g.add(rel, con, rel.target, con.target);
      luces.relleno = rel; luces.contra = con;
      if (nocturno) { sol.color.set(0xa9bde6); sol.intensity = 0.7 * 2.6; amb.color.set(0x6a7fa8); amb.groundColor.set(0x141820); amb.intensity = 0.35 * 0.7; rel.intensity = 0.7 * 0.7; con.intensity = 2.2 * 0.7; }
      else { sol.color.set(0xfff4e6); sol.intensity = 2.6; amb.color.set(0xdfe6f2); amb.groundColor.set(0x16130f); amb.intensity = 0.35; }
      sol.position.set(-4, 7, 5).multiplyScalar(3);
    }
  }

  // ------------------------------------------------------------------ reflejos: el cielo como mapa de entorno
  const envOriginal = escena.environment, envIntOriginal = escena.environmentIntensity;
  let pmrem = null; const cacheEnv = new Map();
  const UE = uniCielo(); UE.uEnv.value = 1;
  const envEscena = new THREE.Scene();
  envEscena.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), new THREE.ShaderMaterial({ uniforms: UE, vertexShader: VERT_CIELO, fragmentShader: FRAG_CIELO, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false })));
  function envPara(hq, nq) {
    const clave = hq.toFixed(2) + "|" + nq.toFixed(2);
    if (cacheEnv.has(clave)) { const v = cacheEnv.get(clave); cacheEnv.delete(clave); cacheEnv.set(clave, v); return v.texture; }
    const s = tenir(estado(hq, nq));
    aplicarCielo(UE, s, true);
    UE.uT.value = 0;
    UE.uSueloEnv.value.copy(cA).multiplyScalar(0.12 + 0.35 * (s.int / 3.1) + 0.2 * s.amb);
    pmrem = pmrem || new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromScene(envEscena, 0, 0.1, 100);
    cacheEnv.set(clave, rt);
    if (cacheEnv.size > 6) { const k0 = cacheEnv.keys().next().value; cacheEnv.get(k0).dispose(); cacheEnv.delete(k0); }
    return rt.texture;
  }

  // ------------------------------------------------------------------ estado por cuadro
  const api = {
    hora: horaIni, nubosidad: nubIni, viento: op.viento, niebla: op.niebla || 1,
    diagnostico: !!op.diagnostico,
    radioSeguro: R_SEG, alcance: ALC / (op.niebla || 1), visibilidad: VIS0,
    alturaMaxCamara: esEstudio ? 18 : esEspacio ? 120 : Math.round(ALC * 0.3),
    luces, partes: { cielo, suelo, mar, lejano, fondo: partesFondo },
  };
  if (FISICO) {     // altura a la que el borde del suelo lejano (2000 km) dejaría de quedar velado del todo
    const vm = VIS0 * 1000 / (op.niebla || 1) * 0.65, borde = { x: R_OUT, y: 0, z: 0 };
    let a = 10, b = 2e5;
    for (let k = 0; k < 50; k++) { const m = (a + b) / 2; if (atmosJS({ x: 0, y: m, z: 0 }, borde, H_BRUMA, vm) > 0.995) a = m; else b = m; }
    api.alturaMaxCamara = Math.round(a / 100) * 100;
  }
  let fogColor = new THREE.Color(), fogLinear = new THREE.Color(), cerca = 1, lejos = 100, cercaCam = 1, lejosCam = 100, estadoAct = null;

  function aplicarCielo(U, s, paraEnv) {
    U.uCenit.value.copy(s.cenit); U.uHoriz.value.copy(s.horiz);
    U.uFog.value.copy(paraEnv || !sinPost ? s.horiz : aSalida(s.horiz));
    U.uSolDir.value.copy(s.solDir); U.uSolCol.value.copy(s.luz || new THREE.Color(1, 1, 1)).multiplyScalar(1.2);
    U.uSolVis.value = s.solVis; U.uGlow.value = s.glow; U.uLunaVis.value = s.lunaVis; U.uEst.value = s.est;
    U.uNubes.value = op.nubes && !esEstudio && !esEspacio ? 0.32 + 0.6 * s.nub : 0;
    const dia = 1 - (s.noche || 0);
    U.uNubCol.value.copy(s.horiz).lerp(new THREE.Color(1, 1, 1), 0.55 * dia).multiplyScalar(0.25 + 0.95 * dia * (1 - 0.45 * s.nub));
    if (s.luz && !esEstudio) U.uNubCol.value.lerp(s.luz, 0.18 * dia);
    U.uNubSom.value.copy(U.uNubCol.value).multiplyScalar(0.55 + 0.1 * s.nub).lerp(s.cenit, 0.15);
  }

  K.alCuadro((t) => {
    const nf = FISICO ? Math.max(api.niebla, 0.05) : Math.max(Math.min(1, op.niebla || 1), api.niebla);   // estudio/espacio: nunca más rala que al crear
    const s = tenir(estado(api.hora, api.nubosidad));
    estadoAct = s;
    aplicarCielo(UC, s, false);
    UC.uT.value = t; UC.uViento.value.set(0.012, 0.004).multiplyScalar(api.viento);
    US.uDiag.value = api.diagnostico ? 1 : 0;
    // niebla: alcance efectivo (más densa con nubes); cerca proporcional
    lejos = ALC / nf * (1 - 0.3 * s.nub);
    cerca = lejos * L0.cerca;
    if (FISICO) { lejos = Math.max(api.visibilidad, 0.05) * 1000 / nf * (1 - 0.35 * s.nub); cerca = -H_BRUMA; }   // bruma física: near = -H, far = V
    fogLinear.copy(s.horiz);
    fogColor.copy(sinPost ? aSalida(s.horiz) : s.horiz);
    if (luces.sol && !esEstudio) {
      luces.sol.color.copy(s.luz); luces.sol.intensity = s.int;
      luces.sol.position.copy(s.luzDir).multiplyScalar(120).add(focoSombra);
      luces.ambiente.color.copy(s.cielo); luces.ambiente.groundColor.copy(s.sueloAmb).lerp(cA, 0.25); luces.ambiente.intensity = s.amb * 1.6;
      if (luces.sol.castShadow) luces.sol.shadow.radius = 2.5 + 7 * s.nub;
    }
    if (matCiudad) matCiudad.emissiveIntensity = 1.1 * suave(0.15, 0.7, s.noche);
    if (mar) { mar.userData.uni.uT.value = t; texOlas.offset.set((t * 0.011) % 1, (t * 0.018) % 1); }
  });

  const focoSombra = new THREE.Vector3(); let focoUsado = false;
  const _v = new THREE.Vector3();
  function visibleDeVerdad() { let o = g; while (o) { if (!o.visible) return false; o = o.parent; } return true; }
  V.previo(() => {
    if (!visibleDeVerdad()) return;
    const cp = camara.position;
    cielo.position.copy(cp); cielo.updateMatrixWorld();
    const sx = Math.round(cp.x / S.tile) * S.tile, sz = Math.round(cp.z / S.tile) * S.tile;
    suelo.position.set(sx, 0, sz); suelo.updateMatrixWorld();
    US.uDisco.value.set(sx, sz, R_SUELO);
    if (mar) { mar.position.x = Math.round(cp.x / MAR_TILE) * MAR_TILE; mar.updateMatrixWorld(); mar.userData.uni.uDisco.value.set(mar.position.x, mar.position.z, R_SUELO); }
    // niebla de la escena (la de este entorno) y lejano de la cámara (la niebla total debe caer antes del recorte)
    if (!escena.fog || !escena.fog.isFog || escena.fog.isFogExp2) escena.fog = new THREE.Fog(0xffffff, 1, 2);
    if (FISICO) {
      cercaCam = cerca; lejosCam = lejos;
      escena.fog.color.copy(fogColor); escena.fog.near = cerca; escena.fog.far = lejos;
      // el plano lejano solo necesita cubrir la zona de rodaje y el terreno (el fondo lejano no se recorta)
      const lej = (Math.max(2.0 * api.alcance, matCiudad ? D0 * 2.3 : 0) + Math.hypot(cp.x, cp.z) + Math.max(cp.y, 0)) * 1.05;
      if (camara.far < lej) { camara.far = lej; camara.updateProjectionMatrix(); }
      if (lejano) { lejano.position.set(sx, 0, sz); lejano.updateMatrixWorld(); }
      UC.uDiagC.value.set(api.diagnostico ? 1 : 0, Math.max(0.003, 3 * Math.max(cp.y, 1) / R_OUT));
      construirTabla();
    } else {
      const alto = esEstudio ? 0 : clamp((cp.y - 8) / (ALC * 0.3), 0, 1);     // 0 a ras de suelo … 1 en la altura máxima
      lejosCam = lejos * (1 + 0.6 * alto); cercaCam = Math.max(cerca, lejos * (0.08 + 0.3 * alto));
      escena.fog.color.copy(fogColor); escena.fog.near = cercaCam; escena.fog.far = lejosCam;
      if (camara.far < lejosCam * 1.05) { camara.far = lejosCam * 1.05; camara.updateProjectionMatrix(); }
    }
    if (luces.sol) {
      luces.sol.target.position.copy(focoSombra);
      if (!esEstudio) luces.sol.position.copy(estadoAct.luzDir).multiplyScalar(120).add(focoSombra);
      else if (focoUsado) luces.sol.position.set(-12, 21, 15).add(focoSombra);
      luces.sol.updateMatrixWorld(); luces.sol.target.updateMatrixWorld();
    }
    if (op.reflejos && !esEstudio) {
      const hq = Math.round(api.hora * 4) / 4, nq = Math.round(clamp(api.nubosidad, 0, 1) * 10) / 10;
      escena.environment = envPara(hq, nq);
      escena.environmentIntensity = estadoAct.env;
    } else if (esEstudio) { escena.environment = envOriginal; escena.environmentIntensity = envIntOriginal; }
  });

  // ------------------------------------------------------------------ reemplazar el plató previo
  if (op.reemplazar) {
    for (const o of escena.children.slice()) {
      if (o.userData && o.userData.entorno) continue;
      if (o.isLight || (o.isGroup && /^luces-/.test(o.name || ""))) { o.visible = false; continue; }
      if (o.isMesh && o.geometry && o.geometry.type === "PlaneGeometry" && Math.abs(Math.abs(o.rotation.x) - Math.PI / 2) < 0.01 &&
        Math.abs(o.position.y) < 0.05 && (o.geometry.parameters.width >= 20 || o.geometry.parameters.height >= 20)) o.visible = false;
    }
  }
  if (!FISICO && camara.far < ALC * 1.6 / Math.min(1, op.niebla || 1) * 1.05) { camara.far = ALC * 1.6 / Math.min(1, op.niebla || 1) * 1.05; camara.updateProjectionMatrix(); }

  // ------------------------------------------------------------------ ayudas
  api.colorHorizonte = () => fogLinear.clone();
  // colores del suelo del lugar (THREE.Color nuevos): a (base), b (claro) y c (oscuro); para fundir con él piezas que traen su propio suelo
  Object.defineProperty(api, "coloresSuelo", { get: () => ({ a: cA.clone(), b: cB.clone(), c: cC.clone() }), enumerable: true });
  // nivel del agua del mar de la costa (y); null si este lugar no tiene mar
  api.nivelMar = esCosta ? NIVEL_MAR : null;
  api.tipoSuelo = tipoSuelo;      // "cesped" | "arena" | "nieve" | … (el del lugar o el pedido)
  // centra el mapa de sombras (de ±alcanceSombra m) en un punto [x, z] ([x, y, z] o {x, z}) en vez del origen: sombras nítidas donde ocurre la acción
  api.focoSombras = (p) => {
    const x = Array.isArray(p) ? p[0] : p.x, z = Array.isArray(p) ? p[p.length - 1] : p.z;
    focoSombra.set(x || 0, 0, z || 0); focoUsado = true; return api;
  };
  api.alturaSuelo = (x, z) => {
    const r = Math.hypot(x, z), dr = Math.max(r - PLANO, 0);
    return -dr * dr * CURVA + bajadaCosta(z);
  };
  // bruma (0…1) entre la cámara y un punto [x, y, z] (exteriores; en estudio/espacio, la niebla lineal)
  api.atmosfera = (p, cam) => {
    const c = (cam || camara).position, q = Array.isArray(p) ? { x: p[0], y: p[1], z: p[2] } : p;
    if (FISICO) return atmosJS(c, q, H_BRUMA, lejosCam);
    return suave(cercaCam, lejosCam, Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z));
  };
  // ¿Entra en cuadro algún punto del borde del suelo (o del mar) que la niebla no tape del todo?
  api.bordeVisible = function (cam) {
    cam = cam || camara;
    cam.updateMatrixWorld(); if (cam.updateProjectionMatrix) cam.updateProjectionMatrix();
    if (FISICO) {       // el único borde es el del suelo lejano (2000 km); sin él, el del suelo cercano
      const cp = cam.position, R = LEJANO ? R_OUT * 0.97 : R_SUELO * 0.9, vm = cam.matrixWorldInverse;
      let vis = 0, nmin = 1;
      for (let i = 0; i < 512; i++) {
        const a = i / 512 * Math.PI * 2; _v.set(cp.x + Math.cos(a) * R, 0, cp.z + Math.sin(a) * R);
        const prof = -_v.clone().applyMatrix4(vm).z, nd = _v.clone().project(cam);
        if (prof <= 0 || Math.abs(nd.x) > 1 || Math.abs(nd.y) > 1) continue;
        const f = atmosJS(cp, _v, H_BRUMA, lejosCam);
        nmin = Math.min(nmin, f); if (f < 0.995) vis++;
      }
      return { visible: vis > 0, puntos: vis, nieblaMin: +nmin.toFixed(4) };
    }
    const cp = cam.position, sx = Math.round(cp.x / S.tile) * S.tile, sz = Math.round(cp.z / S.tile) * S.tile;
    const pts = [], R = R_SUELO * 0.9;
    for (let i = 0; i < 256; i++) { const a = i / 256 * Math.PI * 2, x = sx + Math.cos(a) * R, z = sz + Math.sin(a) * R; pts.push([x, api.alturaSuelo(x, z), z]); }
    if (mar) {
      const mx = Math.round(cp.x / MAR_TILE) * MAR_TILE, z0 = mar.position.z, z1 = z0 - R_SUELO * 1.4 * 0.9, xw = R_SUELO * 0.9;
      for (let i = 0; i <= 64; i++) { const u = i / 64; pts.push([mx - xw, NIVEL_MAR, z0 + (z1 - z0) * u], [mx + xw, NIVEL_MAR, z0 + (z1 - z0) * u], [mx - xw + 2 * xw * u, NIVEL_MAR, z1]); }
    }
    const vm = cam.matrixWorldInverse;
    let vis = 0, nmin = 1;
    for (const p of pts) {
      _v.set(p[0], p[1], p[2]);
      if (CURVA > 0) {        // tapado por el horizonte del planeta (esfera aproximada bajo el centro)
        const Rp = 1 / (2 * CURVA), c = new THREE.Vector3(0, -Rp, 0), d = _v.clone().sub(cp), L = d.length(); d.divideScalar(L);
        const oc = cp.clone().sub(c), b = oc.dot(d), cc = oc.lengthSq() - Rp * Rp, disc = b * b - cc;
        if (disc > 0 && -b - Math.sqrt(disc) > 0 && -b - Math.sqrt(disc) < L - 1) continue;
      }
      const prof = -_v.clone().applyMatrix4(vm).z;
      const nd = _v.clone().project(cam);
      if (prof <= 0 || Math.abs(nd.x) > 1 || Math.abs(nd.y) > 1) continue;
      const f = suave(cercaCam, lejosCam, prof);
      nmin = Math.min(nmin, f);
      if (f < 0.995) vis++;
    }
    return { visible: vis > 0, puntos: vis, nieblaMin: +nmin.toFixed(4) };
  };
  // suelo lejano con un terreno encima (bioma, terreno…): toma el color y el agua del borde de ese terreno
  let tablaHecha = false;
  function construirTabla() {
    if (tablaHecha || !LEJANO || suelo.visible) return;
    tablaHecha = true;
    let ter = null;
    escena.traverse((o) => { if (!ter && o.api && o.api !== api && o.api.entorno === api && typeof o.api.colorEn === "function" && typeof o.api.alturaEn === "function") ter = o.api; });
    if (!ter) return;
    const R = ter.radio || api.alcance * 1.8, NA = ter.nivelAgua, prom = new THREE.Color(0, 0, 0), cm = col(nocturno ? "#0f2f3c" : "#14506a");
    let nt = 0;
    for (let i = 0; i < TABLA_N; i++) {
      const c = new THREE.Color(0, 0, 0); let agua = 0, k = 0;
      for (const fr of [0.8, 0.87, 0.94]) for (const da of [-0.4, 0, 0.4]) {
        const a = ((i + 0.5 + da) / TABLA_N - 0.5) * Math.PI * 2, x = Math.cos(a) * R * fr, z = Math.sin(a) * R * fr;
        if (NA != null && ter.alturaEn(x, z) < NA) agua++; else { c.add(ter.colorEn(x, z)); k++; }
      }
      const w = agua / 9;
      if (k) { c.multiplyScalar(1 / k); prom.add(c); nt++; } else c.copy(cm);
      tablaDatos[i * 4] = Math.round(Math.sqrt(clamp(c.r, 0, 1)) * 255); tablaDatos[i * 4 + 1] = Math.round(Math.sqrt(clamp(c.g, 0, 1)) * 255);
      tablaDatos[i * 4 + 2] = Math.round(Math.sqrt(clamp(c.b, 0, 1)) * 255); tablaDatos[i * 4 + 3] = Math.round(w * 255);
    }
    texTabla.needsUpdate = true; US.uTablaModo.value = 1;
    if (nt) UF.uBaseC.value.copy(prom.multiplyScalar(1 / nt));
  }
  return Object.assign(api, { grupo: g });
});
