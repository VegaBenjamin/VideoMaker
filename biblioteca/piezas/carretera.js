/* BIBLIOTECA · carretera — carreteras de campo a escala real que siguen el relieve y se CONECTAN con ciudades y
 * pueblos: rural (1+1 carriles con berma), secundaria (angosta, sin berma), camino (ripio), autopista (2–3 carriles
 * por sentido, mediana con barrera, bermas, defensas) y avenida_acceso (transición hacia la avenida urbana, con
 * mediana ajardinada y luminarias). Puentes automáticos donde cruza agua o un valle hondo (tablero, pilas, estribos,
 * parapetos). Trazado por puntos convertido en rectas + arcos con radio mínimo de la variante, peralte leve y
 * rasante suavizada con pendiente máxima; terraplén y cuneta con taludes que se funden con el color del suelo.
 * Origen: coordenadas del mundo (el grupo queda en 0,0,0; no lo muevas). 1 u = 1 m. Solo usa V (vm-3d.js); el
 * tráfico usa la pieza `auto` si está cargada.
 *
 * const c = VMBiblioteca.crear("carretera", {en: V, variante: "rural", puntos: [[0,-400],[60,0],[0,400]], suelo: bioma}).api;
 * c.conectar(ciudad.salidas[0], {hasta: "horizonte", rumbo: Math.PI / 2}, {variante: "autopista"});
 * c.red({ciudad, pueblos: [p1], suelo: bioma});     // autopista de paso + ramales rurales
 * Parámetros: variante (rural | secundaria | camino | autopista | avenida_acceso) · puntos ([[x,z],…]; null = tramo
 *   de muestra de `largo` m, con `curva`; false = ninguno, para armar con conectar/red) · largo · curva · carriles (por sentido; autopista 2–3) · suelo (api de
 *   bioma | terreno | entorno; null = el que haya en la escena: bioma > terreno > entorno > plano y = 0) · trafico
 *   (0…1, autos de la pieza `auto` en detalle bajo, deterministas) · maxAutos (30) · luces (0…1 luminarias
 *   encendidas; null = 1 de noche) · luminarias (null = las de la variante | true | false) · defensas ("auto" |
 *   true | false) · senales (true) · velocidad (km/h de la señal; null = la de la variante) · texto (texto del
 *   panel verde; "" = barras sin texto) · puentes ([{desde, hasta, alto}] en m del trazado: viaducto forzado) ·
 *   colorEje ("claro" | "acento" | "#hex") · despejar (true: quita la vegetación instanciada del suelo que cae sobre
 *   la carretera) · semilla.
 * Conexión (contrato común con ciudad y pueblo): una SALIDA es {pos: [x, z] (mundo), rumbo (rad hacia fuera; 0 = +z,
 *   π/2 = +x, como el rumbo de los autos), ancho (m de calzada), carriles, tipo ("avenida"|"calle"|"camino"), y?}.
 *   conectar(a, b, opciones) — a y b: una salida, {pieza, i} (usa pieza.salidas[i]), [x, z] libre o
 *   {hasta: "horizonte", rumbo} (se pierde en la niebla del entorno). Sale perpendicular a la salida, iguala ancho,
 *   carriles y cota en la boca (cuña de transición de 90 m: la calzada y los carriles se abren o cierran sin escalón)
 *   y, si es autopista que llega a una avenida, los últimos 700 m son avenida_acceso con luminarias. Opciones: las
 *   de la pieza (variante, carriles, trafico…) + pasaPor ([[x,z],…]) + sinuosidad (0,08) + acceso (m) → tramo.
 *   red({ciudad, pueblos, suelo}) — autopista desde el horizonte a la salida más ancha de la ciudad, ruta rural desde
 *   la opuesta al horizonte y cada pueblo a la salida libre más cercana (o al horizonte); opciones trafico,
 *   autopista ({carriles…}). salidasDe(pieza) → pieza.salidas si existe; si no, las deduce de pieza.calles
 *   (pueblo); sin ninguna → []. Crea la ciudad con `empalmes: true` (sus avenidas terminan limpias en la boca).
 *   Orden: entorno/bioma → ciudad/pueblo → carretera (despeja los árboles instanciados del bioma bajo la vía).
 * api: ANIMABLES luces (0…1) · tramos [{variante, largo, puntos 3D, puentes [[s0,s1]], …}] · tramo(opciones) → tramo
 *   · conectar · red · salidasDe · carril(i, sentido = 1, {tramo = 0, paso = 8}) → [[x,z],…] para auto.recorrer
 *   (i = 0 el carril de la derecha; sentido 1 = en el sentido del trazado) · carril3D(…) → [[x,y,z],…] ·
 *   conducir(autoApi, {carril, sentido, velocidad (m/s), t0, desde (m), tramo}) (sigue el relieve con cabeceo) ·
 *   alturaEn(x, z) (de la carretera, null fuera) · despejar(objeto3D) · conteo {mallas, triangulos, autos} ·
 *   partes {tramos: [{grupo, trozos}]}. LOD: trozos de 400 m; postes, hitos y ojos de gato se ocultan a > 450 m de
 *   la cámara, defensas, luminarias y señales a > 2 km.
 */
VMBiblioteca.definir("carretera", /*META*/{
  "id": "carretera",
  "nombre": "Carretera (rural, autopista, acceso a ciudad, puente)",
  "categoria": "ciudad",
  "plato": "lugar",
  "etiquetas": ["carretera", "ruta", "autopista", "autovia", "camino", "ripio", "puente", "viaducto", "acceso", "avenida", "trafico", "paisaje", "campo", "berma", "defensa", "luminaria"],
  "descripcion": "Carretera a escala real que sigue el relieve (terraplén, cuneta y taludes del color del suelo), con puentes automáticos sobre el agua, y que se conecta con las salidas de ciudades y pueblos o se pierde en el horizonte.",
  "dimensiones": {"ancho": 30, "largo": 500, "alto": 12, "nota": "rural 7 m + bermas de 1,5; autopista 2×(2×3,6) + bermas 2,5/1 + mediana 2; carriles de 3,5 m; trazados de varios km"},
  "apoyo": "coordenadas del mundo: la rasante sale del suelo (alturaEn) + 0,3–0,5 m de terraplén",
  "requiere": [],
  "hojaCarga": ["auto"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "rural", "tipo": "texto", "opciones": ["rural", "secundaria", "camino", "autopista", "avenida_acceso"]},
    "puntos": {"defecto": null, "tipo": "lista|null"},
    "largo": {"defecto": 500, "tipo": "numero"},
    "curva": {"defecto": true, "tipo": "booleano"},
    "carriles": {"defecto": null, "tipo": "numero|null"},
    "suelo": {"defecto": null, "tipo": "api|null"},
    "trafico": {"defecto": 0, "tipo": "numero 0-1"},
    "maxAutos": {"defecto": 30, "tipo": "numero"},
    "luces": {"defecto": null, "tipo": "numero|null"},
    "luminarias": {"defecto": null, "tipo": "booleano|null"},
    "defensas": {"defecto": "auto", "tipo": "texto|booleano"},
    "senales": {"defecto": true, "tipo": "booleano"},
    "velocidad": {"defecto": null, "tipo": "numero|null"},
    "texto": {"defecto": "", "tipo": "texto"},
    "puentes": {"defecto": null, "tipo": "lista|null"},
    "colorEje": {"defecto": "claro", "tipo": "color"},
    "despejar": {"defecto": true, "tipo": "booleano"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["rural", "secundaria", "camino", "autopista", "avenida_acceso"],
  "presets": {
    "ruta": {"variante": "rural"},
    "autovia": {"variante": "autopista", "carriles": 3},
    "acceso": {"variante": "avenida_acceso", "luces": 1},
    "ripio": {"variante": "camino"},
    "viaducto": {"variante": "rural", "curva": false, "puentes": [{"desde": 170, "hasta": 330, "alto": 9}]}
  },
  "animaciones": ["luces"],
  "muestras": [
    {"titulo": "rural", "opciones": {"variante": "rural"}, "vista": {"az": 210, "el": 14, "dist": 70}},
    {"titulo": "secundaria", "opciones": {"variante": "secundaria"}, "vista": {"az": 210, "el": 14, "dist": 55}},
    {"titulo": "camino de ripio", "opciones": {"variante": "camino"}, "vista": {"az": 210, "el": 16, "dist": 40}},
    {"titulo": "autopista", "opciones": {"variante": "autopista", "trafico": 0.6}, "vista": {"az": 200, "el": 16, "dist": 110}},
    {"titulo": "avenida de acceso", "opciones": {"variante": "avenida_acceso", "luces": 1}, "vista": {"az": 200, "el": 14, "dist": 90}},
    {"titulo": "viaducto", "opciones": {"preset": "viaducto"}, "vista": {"az": 115, "el": 9, "dist": 150}},
    {"titulo": "rural · a ras", "opciones": {"variante": "rural", "curva": false}, "vista": {"az": 175, "el": 2, "dist": 22}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema;
  const clamp = K.clamp, lerp = (a, b, u) => a + (b - a) * u;
  const ss = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const sem = op.semilla | 0, H = (n, s) => K.hash(n, sem * 7919 + (s || 0));
  const noche = !!T.plano;
  const g = new THREE.Group(); g.name = "carretera";
  const DS = 2, CH = 400, TRANS = 90;

  // ---------------------------------------------------------------- suelo del lugar
  function buscarEnEscena(id) {
    const o = V.escena.children.find((c) => c.userData && c.userData.biblioteca && c.userData.biblioteca.id === id && c.api);
    return o ? o.api : null;
  }
  function resolverSuelo(s) {
    if (!s) s = buscarEnEscena("bioma") || buscarEnEscena("terreno") || buscarEnEscena("entorno");
    const ter = s && (s.terreno || (s.profundidadEn ? s : null));
    const ent = (s && s.entorno) || (s && s.alturaSuelo && s.bordeVisible ? s : null) || buscarEnEscena("entorno");
    const alt = s && s.alturaEn ? (x, z) => s.alturaEn(x, z) : s && s.alturaSuelo ? (x, z) => s.alturaSuelo(x, z) : () => 0;
    let fijo = null;
    if (!(s && s.colorEn)) fijo = ent && ent.coloresSuelo ? K.color(ent.coloresSuelo.a) : K.color(T.paleta.verde || "#6d9158");
    const col = s && s.colorEn ? (x, z) => s.colorEn(x, z) : () => fijo.clone();
    const nivel = ter && ter.nivelAgua != null ? ter.nivelAgua : s && s.nivelAgua != null ? s.nivelAgua : null;
    return { api: s, alt, col, nivel, ent, grupo: s && s.grupo && s.grupo !== ent?.grupo ? s.grupo : null };
  }
  let SUELO = resolverSuelo(op.suelo);

  // ---------------------------------------------------------------- secciones tipo (medidas tomadas de fotos de referencia)
  const SECC = {
    rural: { nI: 1, nD: 1, W: 3.5, bI: 0, bE: 1.5, med: 0, tipoMed: "ninguna", sup: "asfalto", lineas: true, anchoL: 0.15, eje: true, hitos: true, luces: false, def: "auto", clr: 0.4, radio: 180, pend: 0.08, suav: 70, vel: 100, rapidez: 22 },
    secundaria: { nI: 1, nD: 1, W: 3.0, bI: 0, bE: 0.3, med: 0, tipoMed: "ninguna", sup: "asfalto", lineas: true, anchoL: 0.12, eje: true, hitos: true, luces: false, def: "auto", clr: 0.3, radio: 70, pend: 0.11, suav: 40, vel: 60, rapidez: 15 },
    camino: { nI: 1, nD: 1, W: 2.2, bI: 0, bE: 0.25, med: 0, tipoMed: "ninguna", sup: "ripio", lineas: false, anchoL: 0, eje: false, hitos: false, luces: false, def: false, clr: 0.15, radio: 25, pend: 0.14, suav: 18, vel: 40, rapidez: 9 },
    autopista: { nI: 2, nD: 2, W: 3.6, bI: 1.0, bE: 2.5, med: 1.0, tipoMed: "barrera", sup: "asfalto", lineas: true, anchoL: 0.2, eje: false, hitos: true, luces: false, def: true, clr: 0.5, radio: 450, pend: 0.05, suav: 150, vel: 120, rapidez: 30 },
    avenida_acceso: { nI: 2, nD: 2, W: 3.5, bI: 0.3, bE: 0.6, med: 2.0, tipoMed: "bordillo", sup: "asfalto", lineas: true, anchoL: 0.15, eje: false, hitos: false, luces: true, def: false, clr: 0.35, radio: 120, pend: 0.06, suav: 80, vel: 60, rapidez: 16 },
  };
  function seccion(variante, o) {
    const b = Object.assign({}, SECC[variante] || SECC.rural);
    if (!SECC[variante]) console.warn(`[carretera] variante «${variante}» desconocida; se usa rural`);
    b.variante = SECC[variante] ? variante : "rural";
    if (o && o.carriles && b.variante !== "camino") { const n = clamp(Math.round(o.carriles), 1, 4); b.nI = b.nD = n; }
    if (o && o.luminarias != null) b.luces = !!o.luminarias;
    if (o && o.defensas != null && o.defensas !== "auto") b.def = !!o.defensas;
    return b;
  }
  // sección de la boca de una salida (avenida o calle urbana): misma calzada y carriles, sin bermas
  function seccionSalida(sal, base) {
    const n = Math.max(2, Math.round(sal.carriles || (sal.ancho > 20 ? 4 : 2)));
    const ancho = sal.ancho || n * 3.5, W = clamp(ancho / n, 2.4, 4.2), med = Math.max(0, (ancho - n * W) / 2);
    return Object.assign({}, base, { nI: n / 2, nD: n / 2, W, bI: 0, bE: 0, med, tipoMed: med > 0.5 ? "bordillo" : "ninguna", eje: base.eje && n <= 2 });
  }
  const NUM = ["nI", "nD", "W", "bI", "bE", "med", "clr", "anchoL"];
  function mezclarSecc(a, b, u) {
    const r = Object.assign({}, u < 0.5 ? a : b);
    for (const k of NUM) r[k] = lerp(a[k], b[k], u);
    return r;
  }
  const bordeLado = (sc, lado) => sc.med + sc.bI + (lado > 0 ? sc.nI : sc.nD) * sc.W + sc.bE;

  // ---------------------------------------------------------------- texturas y materiales (cacheados por tema)
  const cache = T.__cache, tex = (k, f) => cache.get(k) || cache.set(k, f()).get(k);
  const txAsf = tex("carretera:asf", () => V.textura(512, 512, (c, w, h) => {
    const r = K.aleatorio(9137);
    c.fillStyle = "rgb(205,205,205)"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = r() * w, y = r() * h, rr = 30 + r() * 110, v = 180 + r() * 60;
      const gr = c.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${v},${v},${v},0.32)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
      c.fillStyle = gr; c.fillRect(x - rr, y - rr, 2 * rr, 2 * rr);
    }
    for (let i = 0; i < 12000; i++) { const v = 140 + r() * 115; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5); }
    for (let i = 0; i < 3; i++) { const v = 150 + r() * 25; c.fillStyle = `rgba(${v},${v},${v},0.55)`; c.fillRect(r() * w, r() * h, 40 + r() * 90, 30 + r() * 70); }   // parches
    c.strokeStyle = "rgba(95,95,95,0.4)"; c.lineWidth = 1.3;
    for (let i = 0; i < 7; i++) { let x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 38; y += (r() - 0.5) * 38; c.lineTo(x, y); } c.stroke(); }
    c.strokeStyle = "rgba(110,110,110,0.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, h * 0.62); c.lineTo(w, h * 0.62); c.stroke();   // junta transversal sellada
  }, { repetir: [1, 1] }));
  const txRip = tex("carretera:ripio", () => V.textura(512, 512, (c, w, h) => {
    const r = K.aleatorio(5521);
    c.fillStyle = "rgb(200,190,170)"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16000; i++) { const v = 120 + r() * 120; c.fillStyle = `rgb(${v},${v * 0.95},${v * 0.86})`; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
  }, { repetir: [1, 1] }));
  const txTal = tex("carretera:talud", () => V.textura(256, 256, (c, w, h) => {
    const r = K.aleatorio(3311);
    c.fillStyle = "rgb(220,220,220)"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 7000; i++) { const v = 170 + r() * 85; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(r() * w, r() * h, 1, 1 + r() * 3); }
  }, { repetir: [1, 1] }));
  const txCharco = tex("carretera:charco", () => V.textura(128, 128, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  }));
  const velSenal = op.velocidad || (SECC[op.variante] || SECC.rural).vel;
  const txSen = tex("carretera:senal:" + (op.texto || "") + ":" + (velSenal || ""), () => V.textura(1024, 512, (c) => {
    c.clearRect(0, 0, 1024, 512);
    // celda 0 (0..340): triángulo de curva peligrosa
    c.fillStyle = "#c8281e"; c.beginPath(); c.moveTo(170, 60); c.lineTo(320, 320); c.lineTo(20, 320); c.closePath(); c.fill();
    c.fillStyle = "#f4f4f0"; c.beginPath(); c.moveTo(170, 108); c.lineTo(282, 298); c.lineTo(58, 298); c.closePath(); c.fill();
    c.strokeStyle = "#151515"; c.lineWidth = 18; c.lineCap = "round"; c.beginPath(); c.moveTo(150, 285); c.quadraticCurveTo(150, 210, 190, 190); c.lineTo(190, 150); c.stroke();
    c.fillStyle = "#151515"; c.beginPath(); c.moveTo(190, 125); c.lineTo(215, 165); c.lineTo(165, 165); c.closePath(); c.fill();
    // celda 1 (340..680): límite de velocidad (número de la variante, se reescribe abajo)
    c.fillStyle = "#c8281e"; c.beginPath(); c.arc(510, 190, 150, 0, 6.2832); c.fill();
    c.fillStyle = "#f4f4f0"; c.beginPath(); c.arc(510, 190, 118, 0, 6.2832); c.fill();
    c.fillStyle = "#151515"; c.font = "bold 120px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(String(velSenal || 100), 510, 198);
    // celda 2 (680..1024): panel verde
    c.fillStyle = "#1d6b45"; c.fillRect(690, 100, 324, 170); c.strokeStyle = "#f4f4f0"; c.lineWidth = 7; c.strokeRect(700, 110, 304, 150);
    c.fillStyle = "#f4f4f0";
    if (op.texto) { c.font = "bold 46px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(op.texto, 852, 185, 280); }
    else { c.fillRect(730, 150, 200, 18); c.fillRect(730, 200, 150, 18); c.beginPath(); c.moveTo(975, 140); c.lineTo(995, 175); c.lineTo(955, 175); c.fill(); }
  }));
  const asfCol = K.mezcla("oscuro", "neutro", 0.33);
  const mk = (clave, f) => tex("carretera:m:" + T.nombre + ":" + clave, f);
  const po = (f) => ({ polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f });
  const MAT = {
    asf: mk("asf", () => K.mat("mate", asfCol, Object.assign({ map: txAsf, vertexColors: true, roughness: 0.9, unico: true }, po(-1)))),
    ripio: mk("ripio", () => K.mat("mate", K.mezcla((T.paleta.tierra || ["#5b4331"])[1] || "#5b4331", "claro", 0.45), Object.assign({ map: txRip, vertexColors: true, roughness: 0.97, unico: true }, po(-1)))),
    talud: mk("talud", () => K.mat("mate", "#ffffff", Object.assign({ map: txTal, vertexColors: true, roughness: 0.97, unico: true }, po(1)))),
    blanca: mk("blanca", () => K.mat("mate", K.mezcla("claro", "neutro", 0.12), Object.assign({ vertexColors: true, roughness: 0.75, unico: true }, po(-4)))),
    eje: mk("eje:" + op.colorEje, () => K.mat("mate", op.colorEje === "acento" ? K.mezcla("acento", "neutro", 0.15) : K.color(op.colorEje || "claro").lerp(K.color("neutro"), 0.12), Object.assign({ vertexColors: true, roughness: 0.75, unico: true }, po(-4)))),
    hormigon: mk("horm", () => K.mat("mate", K.mezcla("claro", "neutro", 0.42), { vertexColors: true, roughness: 0.86, unico: true })),
    metal: mk("metal", () => K.mat("metal", K.mezcla("metal", "neutro", 0.3), { vertexColors: true, roughness: 0.45, side: THREE.DoubleSide, unico: true })),
    blanco: mk("blanco", () => K.mat("plastico", K.mezcla("claro", "neutro", 0.05), { vertexColors: true, unico: true })),
    negro: mk("negro", () => K.mat("plastico", "oscuro", { vertexColors: true, unico: true })),
    cesped: mk("cesped", () => K.mat("mate", "#ffffff", Object.assign({ map: txTal, vertexColors: true, roughness: 0.95, unico: true }, po(-2)))),
    ojo: mk("ojo", () => K.mat("mate", K.mezcla("claro", "acento", 0.25), { vertexColors: true, emissive: K.mezcla("acento", "claro", 0.5), emissiveIntensity: noche ? 0.7 : 0.05, unico: true })),
    senal: mk("senal", () => { const m = K.mat("mate", "#ffffff", { map: txSen, alphaTest: 0.5, vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, unico: true }); return m; }),
    luz: new THREE.MeshStandardMaterial({ color: 0x222222, emissive: K.color("faro"), emissiveIntensity: 0, vertexColors: true, roughness: 0.4 }),
    charco: new THREE.MeshBasicMaterial({ map: txCharco, color: K.color("faro").lerp(K.color("acento"), 0.35), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }),
  };
  if (op.senales !== false && velSenal == null) {/* la textura de la señal usa 100 si la variante no pide otra (ver abajo) */}
  const SOMBRA = { hormigon: true, metal: false };

  // ---------------------------------------------------------------- acumuladores por trozo, clase y material
  function nuevoAcc() { return { p: [], c: [], uv: [], idx: [], n: 0 }; }
  function acc(tr, s, clase, mat) {
    const ch = clamp(Math.floor(s / CH), 0, tr.nTrozos - 1), k = ch + "|" + clase + "|" + mat;
    let a = tr.accs.get(k); if (!a) { a = nuevoAcc(); a.ch = ch; a.clase = clase; a.mat = mat; tr.accs.set(k, a); } return a;
  }
  // filas de vértices conectadas (cada fila: lista de [x,y,z,r,g,b,u,v] ordenada por desvío creciente → normal hacia arriba)
  function tira(a, filas) {
    if (filas.length < 2) return;
    const m = filas[0].length; let base = a.n;
    for (const f of filas) { for (const v of f) { a.p.push(v[0], v[1], v[2]); a.c.push(v[3], v[4], v[5]); a.uv.push(v[6], v[7]); } a.n += m; }
    for (let r = 0; r < filas.length - 1; r++) {
      const b0 = base + r * m, b1 = b0 + m;
      for (let j = 0; j < m - 1; j++) a.idx.push(b0 + j, b1 + j, b0 + j + 1, b0 + j + 1, b1 + j, b1 + j + 1);
    }
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, "YXZ"), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  function pieza(a, geo, pos, giro, esc, col, inclin) {
    _e.set(inclin || 0, giro || 0, 0, "YXZ"); _q.setFromEuler(_e); _s.set(esc ? esc[0] : 1, esc ? esc[1] : 1, esc ? esc[2] : 1);
    _m.compose(_v.set(pos[0], pos[1], pos[2]), _q, _s);
    const P = geo.attributes.position, UV = geo.attributes.uv, base = a.n, cc = col || [1, 1, 1];
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(_m); a.p.push(_v.x, _v.y, _v.z); a.c.push(cc[0], cc[1], cc[2]);
      a.uv.push(UV ? UV.getX(i) : 0, UV ? UV.getY(i) : 0);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) a.idx.push(base + geo.index.getX(i));
    else for (let i = 0; i < P.count; i++) a.idx.push(base + i);
    a.n += P.count;
  }
  const GEO = {
    caja: new THREE.BoxGeometry(1, 1, 1),
    cajaBase: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    cil: new THREE.CylinderGeometry(1, 1, 1, K.segmentos(10)).translate(0, 0.5, 0),
    cilFino: new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0),
  };
  function planoUV(u0, v0, u1, v1) {
    const p = new THREE.PlaneGeometry(1, 1), uv = p.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, lerp(u0, u1, uv.getX(i)), lerp(v0, v1, uv.getY(i)));
    return p;
  }
  GEO.triangulo = planoUV(0, 0.3, 0.332, 0.92); GEO.circulo = planoUV(0.332, 0.32, 0.664, 0.95); GEO.panel = planoUV(0.664, 0.45, 1, 0.82);

  // ---------------------------------------------------------------- trazado: rectas + arcos con radio mínimo
  function trazar(puntos, radio) {
    const P = puntos.map((p) => [p[0], p[1]]).filter((p, i, A) => i === 0 || Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) > 0.5);
    const prim = []; let ini = P[0];
    const arcos = [];
    for (let i = 1; i < P.length - 1; i++) {
      const A = P[i - 1], B = P[i], C = P[i + 1];
      const la = Math.hypot(B[0] - A[0], B[1] - A[1]), lb = Math.hypot(C[0] - B[0], C[1] - B[1]);
      const a = [(B[0] - A[0]) / la, (B[1] - A[1]) / la], b = [(C[0] - B[0]) / lb, (C[1] - B[1]) / lb];
      const th = Math.acos(clamp(a[0] * b[0] + a[1] * b[1], -1, 1));
      if (th < 1e-3) continue;
      const disp = Math.min(i === 1 ? la : la / 2, i === P.length - 2 ? lb : lb / 2);
      let tl = radio * Math.tan(th / 2); if (tl > disp) tl = disp;
      const R = tl / Math.tan(th / 2);
      const T1 = [B[0] - a[0] * tl, B[1] - a[1] * tl], T2 = [B[0] + b[0] * tl, B[1] + b[1] * tl];
      const pa = [-a[1], a[0]], sg = pa[0] * b[0] + pa[1] * b[1] > 0 ? 1 : -1;
      const Cc = [T1[0] + pa[0] * sg * R, T1[1] + pa[1] * sg * R];
      prim.push({ t: "l", a: ini, b: T1 });
      const f1 = Math.atan2(T1[1] - Cc[1], T1[0] - Cc[0]);
      // giro con signo: la tangente rota th en el sentido de pa·sg
      const cr = a[0] * b[1] - a[1] * b[0];
      prim.push({ t: "a", c: Cc, R, f1, df: th * (cr >= 0 ? 1 : -1), giro: cr >= 0 ? 1 : -1 });
      arcos.push({ R });
      ini = T2;
    }
    prim.push({ t: "l", a: ini, b: P[P.length - 1] });
    // muestreo denso y remuestreo uniforme
    const dx = [], dz = [], dk = [];
    for (const q of prim) {
      if (q.t === "l") {
        const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), n = Math.max(1, Math.ceil(L / 0.5));
        for (let k = 0; k < n; k++) { dx.push(lerp(q.a[0], q.b[0], k / n)); dz.push(lerp(q.a[1], q.b[1], k / n)); dk.push(0); }
      } else {
        const L = Math.abs(q.df) * q.R, n = Math.max(1, Math.ceil(L / 0.5));
        for (let k = 0; k < n; k++) { const f = q.f1 + q.df * k / n; dx.push(q.c[0] + q.R * Math.cos(f)); dz.push(q.c[1] + q.R * Math.sin(f)); dk.push(q.giro / q.R); }
      }
    }
    const fin = P[P.length - 1]; dx.push(fin[0]); dz.push(fin[1]); dk.push(0);
    const cum = [0]; for (let i = 1; i < dx.length; i++) cum.push(cum[i - 1] + Math.hypot(dx[i] - dx[i - 1], dz[i] - dz[i - 1]));
    const L = cum[cum.length - 1], n = Math.max(2, Math.round(L / DS) + 1), ds = L / (n - 1);
    const x = new Float64Array(n), z = new Float64Array(n), kk = new Float64Array(n);
    let j = 0;
    for (let i = 0; i < n; i++) {
      const s = i * ds; while (j < cum.length - 2 && cum[j + 1] < s) j++;
      const u = clamp((s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]), 0, 1);
      x[i] = lerp(dx[j], dx[j + 1], u); z[i] = lerp(dz[j], dz[j + 1], u); kk[i] = dk[j];
    }
    return { x, z, k: kk, n, ds, L, arcos, prim };
  }
  function media(arr, w) {
    const n = arr.length, r = new Float64Array(n); if (w < 1) { r.set(arr); return r; }
    const pre = new Float64Array(n + 1); for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + arr[i];
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - w), b = Math.min(n - 1, i + w); r[i] = (pre[b + 1] - pre[a]) / (b - a + 1); }
    return r;
  }

  // ---------------------------------------------------------------- tramo: trazado + rasante + geometría
  const tramos = [];
  function construirTramo(o) {
    const base = seccion(o.variante || op.variante, o);
    const S0 = o.inicio && o.inicio.salida ? seccionSalida(o.inicio.salida, base) : null;
    const S1 = o.fin && o.fin.salida ? seccionSalida(o.fin.salida, base) : null;
    const tz = trazar(o.puntos, base.radio);
    const { x, z, n, ds, L } = tz;
    const tr = { variante: base.variante, largo: L, base, accs: new Map(), nTrozos: Math.max(1, Math.ceil(L / CH)), n, ds, x, z, puentes: [] };
    // secciones a lo largo (llaves interpoladas): boca de salida → variante → (acceso) → boca
    const acceso = o.acceso ? seccion("avenida_acceso", { carriles: base.nD }) : null;
    const llaves = [];
    if (S0) llaves.push([0, S0], [Math.min(TRANS, L * 0.3), base]); else llaves.push([0, base]);
    if (acceso) { const a = clamp(L - o.acceso, TRANS * 1.5, L - TRANS); llaves.push([a - TRANS, base], [a, acceso]); }
    const finSec = acceso || base;
    if (S1) llaves.push([Math.max(L - TRANS, L * 0.7), finSec], [L, S1]); else llaves.push([L, finSec]);
    llaves.sort((a, b) => a[0] - b[0]);
    const secEn = (s) => {
      if (s <= llaves[0][0]) return llaves[0][1];
      for (let i = 0; i < llaves.length - 1; i++) if (s <= llaves[i + 1][0]) { const u = (s - llaves[i][0]) / Math.max(1e-6, llaves[i + 1][0] - llaves[i][0]); return mezclarSecc(llaves[i][1], llaves[i + 1][1], ss(0, 1, u)); }
      return llaves[llaves.length - 1][1];
    };
    tr.secEn = secEn;
    const SEC = []; for (let i = 0; i < n; i++) SEC.push(secEn(i * ds));
    const maxI = Math.ceil(Math.max(...llaves.map((q) => q[1].nI))), maxD = Math.ceil(Math.max(...llaves.map((q) => q[1].nD)));
    // tangentes, izquierda y peralte
    const tx = new Float64Array(n), tzz = new Float64Array(n), lx = new Float64Array(n), lz = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dxx = x[b] - x[a], dzz = z[b] - z[a], l = Math.hypot(dxx, dzz) || 1;
      tx[i] = dxx / l; tzz[i] = dzz / l; lx[i] = tzz[i]; lz[i] = -tx[i];
    }
    const kS = media(tz.k, Math.round(25 / ds));
    const eS = new Float64Array(n); for (let i = 0; i < n; i++) eS[i] = base.variante === "camino" ? 0 : -clamp(kS[i] * 22, -0.035, 0.035);   // k > 0 = giro a la derecha: sube el lado izquierdo (exterior)
    // rasante
    const alt = SUELO.alt, NIV = SUELO.nivel;
    const hc = new Float64Array(n), req = new Float64Array(n), agua = new Uint8Array(n);
    const fijo0 = o.inicio && o.inicio.y != null ? o.inicio.y : null, fijo1 = o.fin && o.fin.y != null ? o.fin.y : null;
    for (let i = 0; i < n; i++) {
      const sc = SEC[i], EL = bordeLado(sc, 1) + 1, ER = bordeLado(sc, -1) + 1, s = i * ds;
      let clr = sc.clr;
      if (fijo0 != null) clr = lerp(0.03, clr, ss(0, TRANS * 0.9, s));
      if (fijo1 != null) clr = Math.min(clr, lerp(0.03, sc.clr, ss(0, TRANS * 0.9, L - s)));
      hc[i] = alt(x[i], z[i]);
      let m = -1e9, mn = 1e9;
      const pasos = Math.max(2, Math.ceil((EL + ER) / 3));
      for (let k = 0; k <= pasos; k++) {
        const of = -ER + (EL + ER) * k / pasos, h = alt(x[i] + lx[i] * of, z[i] + lz[i] * of);
        m = Math.max(m, h + eS[i] * of); mn = Math.min(mn, h);
      }
      req[i] = m + clr;
      if (NIV != null && mn < NIV + 0.25) agua[i] = 1;
    }
    // agua: dilata y exige gálibo
    const reqA = new Float64Array(n).fill(-1e9);
    const dil = Math.round(22 / ds);
    for (let i = 0; i < n; i++) if (agua[i]) for (let k = Math.max(0, i - dil); k <= Math.min(n - 1, i + dil); k++) reqA[k] = Math.max(reqA[k], NIV + 6.5);
    // viaductos forzados
    const forz = [];
    for (const p of o.puentes || []) {
      const a = Math.round((p.desde != null ? p.desde : p[0]) / ds), b = Math.round((p.hasta != null ? p.hasta : p[1]) / ds), alto = p.alto || 7;
      for (let k = clamp(a, 0, n - 1); k <= clamp(b, 0, n - 1); k++) { reqA[k] = Math.max(reqA[k], hc[k] + alto); forz.push(k); }
    }
    let y = media(hc, Math.round(base.suav / ds / 2));
    for (let i = 0; i < n; i++) y[i] = Math.max(y[i], req[i], reqA[i]);
    const envolver = () => {
      const g1 = base.pend * ds;
      for (let i = 1; i < n; i++) y[i] = Math.max(y[i], y[i - 1] - g1);
      for (let i = n - 2; i >= 0; i--) y[i] = Math.max(y[i], y[i + 1] - g1);
    };
    envolver();
    for (let r = 0; r < 2; r++) { y = media(y, Math.round(14 / ds)); for (let i = 0; i < n; i++) y[i] = Math.max(y[i], req[i], reqA[i]); }
    envolver();
    if (fijo0 != null) { const d = fijo0 - y[0]; for (let i = 0; i < n; i++) y[i] += d * (1 - ss(0, TRANS, i * ds)); }
    if (fijo1 != null) { const d = fijo1 - y[n - 1]; for (let i = 0; i < n; i++) y[i] += d * (1 - ss(0, TRANS, L - i * ds)); }
    // puentes: agua, forzados o rasante muy sobre el suelo
    const pu = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (agua[i] || y[i] - hc[i] > 12) pu[i] = 1;
    for (const k of forz) if (y[k] - hc[k] > 3) pu[k] = 1;
    { // dilata 6 m y cierra huecos de < 30 m
      const d = Math.round(6 / ds), q = pu.slice();
      for (let i = 0; i < n; i++) if (q[i]) for (let k = Math.max(0, i - d); k <= Math.min(n - 1, i + d); k++) pu[k] = 1;
      let ult = -1e9;
      for (let i = 0; i < n; i++) if (pu[i]) { if (i - ult > 1 && i - ult < 30 / ds) for (let k = ult; k < i; k++) pu[k] = 1; ult = i; }
      pu[0] = pu[n - 1] = 0;
    }
    for (let i = 0; i < n;) { if (!pu[i]) { i++; continue; } let j = i; while (j < n && pu[j]) j++; tr.puentes.push([i * ds, (j - 1) * ds]); i = j; }
    Object.assign(tr, { y, hc, pu, tx, tz: tzz, lx, lz, eS, SEC, maxI, maxD, kS });
    const P = (i, of, dy) => [x[i] + lx[i] * of, y[i] - eS[i] * of + (dy || 0), z[i] + lz[i] * of];
    tr.P = P;
    // marco interpolado en s cualquiera
    tr.marco = (s) => {
      const f = clamp(s / ds, 0, n - 1.0001), i = Math.floor(f), u = f - i;
      return { i, u, x: lerp(x[i], x[i + 1], u), z: lerp(z[i], z[i + 1], u), y: lerp(y[i], y[i + 1], u), lx: lerp(lx[i], lx[i + 1], u), lz: lerp(lz[i], lz[i + 1], u),
        eS: lerp(eS[i], eS[i + 1], u), tx: lerp(tx[i], tx[i + 1], u), tz: lerp(tzz[i], tzz[i + 1], u), pend: (y[Math.min(n - 1, i + 1)] - y[i]) / ds };
    };
    const Pm = (m, of, dy) => [m.x + m.lx * of, m.y - m.eS * of + (dy || 0), m.z + m.lz * of];

    // ---------------- calzada (asfalto o ripio) con desgaste en las huellas
    const desgaste = [0.84, 0.97, 0.84];
    function filaCalzada(i) {
      const sc = SEC[i], s = i * ds, fila = [], ruido = 0.95 + 0.08 * H(Math.floor(s / 9), 3);
      const lado = (sg, nMax) => {
        const nn = sg > 0 ? sc.nI : sc.nD, r = [];
        let of = sc.med; r.push([of, 1.05]); of += sc.bI; r.push([of, 1.05]);
        for (let j = 0; j < nMax; j++) { const lw = sc.W * clamp(nn - j, 0, 1); for (let q = 0; q < 3; q++) r.push([of + lw * (q + 1) / 4, desgaste[q]]); of += lw; r.push([of, 1]); }
        of += sc.bE; r.push([of, 1.07]);
        return r;
      };
      const R = lado(-1, maxD).reverse().map((q) => [-q[0], q[1]]), Lf = lado(1, maxI);
      for (const [of, w] of R.concat(Lf)) {
        const p = P(i, of), c = w * ruido;
        fila.push([p[0], p[1], p[2], c, c, c, of / 7, s / 7]);
      }
      return fila;
    }
    const matSup = base.sup === "ripio" ? "ripio" : "asf";
    corrida(tr, 0, n - 1, "base", matSup, filaCalzada);

    // ---------------- taludes (terraplén y cuneta) fuera de los puentes
    const grava = K.mezcla((T.paleta.tierra || ["#5b4331"])[1] || "#5b4331", "neutro", 0.5);
    tr.toe = [new Float64Array(n), new Float64Array(n)];
    function filaTalud(i, sg) {
      const sc = SEC[i], E = bordeLado(sc, sg), s = i * ds, yE = y[i] - eS[i] * sg * E;
      const oD = (d) => sg * (E + d), h = (d) => alt(x[i] + lx[i] * oD(d), z[i] + lz[i] * oD(d));
      const yC = yE - Math.min(0.3, sc.clr * 0.7);
      let d = 1.6; while (d < 70 && yE - 0.5 * d > h(d)) d += d < 6 ? 0.5 : d < 20 ? 1 : 2;
      tr.toe[sg > 0 ? 0 : 1][i] = E + d;
      const yT = h(d) - 0.12, dM = (0.7 + d) / 2, yM = (yC + yT) / 2;
      const cT = SUELO.col(x[i] + lx[i] * oD(d), z[i] + lz[i] * oD(d)), cM = SUELO.col(x[i] + lx[i] * oD(dM), z[i] + lz[i] * oD(dM)).lerp(grava, 0.25);
      const v = (dd, yy, c) => { const of = oD(dd); return [x[i] + lx[i] * of, yy, z[i] + lz[i] * of, c.r, c.g, c.b, dd / 4, s / 4]; };
      const f = [v(0, yE - 0.01, grava), v(0.7, yC, grava.clone().multiplyScalar(0.85)), v(dM, yM, cM), v(d, yT, cT)];
      return sg > 0 ? f : f.reverse();
    }
    for (const sg of [1, -1]) corridas(tr, (i) => !pu[i], "base", "talud", (i) => filaTalud(i, sg));

    // ---------------- líneas, ojos de gato
    const W0 = base.anchoL;
    function linea(fo, w, mat, patron, activo, s0, s1, colB) {
      s0 = s0 || 0; s1 = s1 == null ? L : s1;
      const fila = (s) => { const m = tr.marco(s), sc = secEn(s), of = fo(sc, m); const a = Pm(m, of - w / 2, 0.012), b = Pm(m, of + w / 2, 0.012); const c = colB || 1; return [[a[0], a[1], a[2], c, c, c, 0, 0], [b[0], b[1], b[2], c, c, c, 1, 0]]; };
      const tramoL = (a, b) => { if (b - a < 0.3) return; const fs = []; for (let s = a; s < b; s += ds) fs.push(fila(s)); fs.push(fila(b)); tira(acc(tr, a, "base", mat), fs); };
      // segmenta por «activo»
      let a = null;
      for (let s = s0; s <= s1 + 1e-6; s += ds) {
        const on = activo(s);
        if (on && a == null) a = s;
        if ((!on || s + ds > s1 + 1e-6) && a != null) {
          const b = on ? s1 : s;
          if (!patron) tramoL(a, b);
          else for (let q = a + patron[1] * 0.5; q + patron[0] <= b; q += patron[0] + patron[1]) tramoL(q, q + patron[0]);
          a = null;
        }
      }
    }
    if (base.lineas) {
      const pat = base.variante === "autopista" ? [4.5, 7.5] : [3, 9];
      linea((sc) => -(sc.med + sc.bI + sc.nD * sc.W) + W0 / 2 + 0.05, W0, "blanca", null, () => true);
      linea((sc) => (sc.med + sc.bI + sc.nI * sc.W) - W0 / 2 - 0.05, W0, "blanca", null, () => true);
      linea((sc) => sc.med + sc.bI + W0 / 2 + 0.05, W0, "blanca", null, (s) => secEn(s).med > 0.4);
      linea((sc) => -(sc.med + sc.bI + W0 / 2 + 0.05), W0, "blanca", null, (s) => secEn(s).med > 0.4);
      for (let j = 1; j < Math.max(maxI, maxD); j++) {
        linea((sc) => -(sc.med + sc.bI + j * sc.W), W0 * 0.8, "blanca", pat, (s) => secEn(s).nD > j + 0.15);
        linea((sc) => sc.med + sc.bI + j * sc.W, W0 * 0.8, "blanca", pat, (s) => secEn(s).nI > j + 0.15);
      }
      // eje: segmentado; continuo (no adelantar) en curvas cerradas y junto a los puentes
      const cerca = (s) => tr.puentes.some((q) => s > q[0] - 60 && s < q[1] + 60);
      const ejeOn = (s) => { const sc = secEn(s); return sc.eje && sc.med < 0.2; };
      const fuerte = (s) => Math.abs(kS[Math.min(n - 1, Math.round(s / ds))]) > 1 / 320 || cerca(s);
      linea(() => 0, W0, "eje", [3, 9], (s) => ejeOn(s) && !fuerte(s));
      linea(() => 0, W0, "eje", null, (s) => ejeOn(s) && fuerte(s));
      // ojos de gato (detalle): sobre el eje y las líneas de carril, cada 12 m
      const aOjo = acc.bind(null, tr);
      for (let s = 6; s < L - 6; s += 12) {
        const m = tr.marco(s), sc = secEn(s), ofs = [];
        if (sc.eje && sc.med < 0.2) ofs.push(0);
        for (let j = 1; j < Math.floor(sc.nD + 0.01); j++) ofs.push(-(sc.med + sc.bI + j * sc.W));
        for (let j = 1; j < Math.floor(sc.nI + 0.01); j++) ofs.push(sc.med + sc.bI + j * sc.W);
        const h = Math.atan2(m.tx, m.tz);
        for (const of of ofs) pieza(aOjo(s, "detalle", "ojo"), GEO.cajaBase, Pm(m, of + 0.25, 0), h, [0.1, 0.025, 0.12]);
      }
    }

    // ---------------- mediana: barrera New Jersey o bordillo con césped
    const NJ = [[-0.3, 0], [-0.2, 0.08], [-0.08, 0.33], [-0.075, 0.81], [0.075, 0.81], [0.08, 0.33], [0.2, 0.08], [0.3, 0]];
    // aristas vivas: cada vértice interior se duplica (las caras no comparten normal)
    const duro = (pts) => pts.flatMap((q, k) => (k === 0 || k === pts.length - 1 ? [q] : [q, q]));
    function perfil(i, centro, pts, s, alto) {
      return duro(pts).map((q) => { const p = P(i, centro + q[0], q[1] * (alto || 1)); return [p[0], p[1], p[2], 1, 1, 1, q[0], s / 3]; });
    }
    corridas(tr, (i) => SEC[i].tipoMed === "barrera" && SEC[i].med > 0.35, "medio", "hormigon", (i) => perfil(i, 0, NJ, i * ds));
    corridas(tr, (i) => SEC[i].tipoMed === "bordillo" && SEC[i].med > 0.3, "base", "hormigon", (i) => {
      const md = SEC[i].med - 0.05; return perfil(i, 0, [[-md, 0], [-md, 0.16], [-md + 0.18, 0.16]], i * ds);
    });
    corridas(tr, (i) => SEC[i].tipoMed === "bordillo" && SEC[i].med > 0.3, "base", "hormigon", (i) => {
      const md = SEC[i].med - 0.05; return perfil(i, 0, [[md - 0.18, 0.16], [md, 0.16], [md, 0]], i * ds);
    });
    corridas(tr, (i) => SEC[i].tipoMed === "bordillo" && SEC[i].med > 0.4, "base", "cesped", (i) => {
      const md = SEC[i].med - 0.23, c = K.color(T.paleta.verde || "#6d9158").multiplyScalar(0.95), s = i * ds;
      return [-md, 0, md].map((of) => { const p = P(i, of, 0.15); return [p[0], p[1], p[2], c.r, c.g, c.b, of / 3, s / 3]; });
    });

    // ---------------- puentes: tablero, parapetos, pilas y estribos
    for (const [s0, s1] of tr.puentes) {
      const i0 = Math.round(s0 / ds), i1 = Math.round(s1 / ds);
      const filaTab = (i) => {
        const sc = SEC[i], EL = bordeLado(sc, 1) + 0.6, ER = bordeLado(sc, -1) + 0.6, s = i * ds;
        const q = [[EL, 0.02], [EL, -0.6], [EL - 1.4, -1.7], [-ER + 1.4, -1.7], [-ER, -0.6], [-ER, 0.02]];
        return duro(q).map((v) => { const p = P(i, v[0], v[1]); return [p[0], p[1], p[2], 1, 1, 1, v[0] / 3, s / 3]; });
      };
      corrida(tr, i0, i1, "base", "hormigon", filaTab);
      for (const sg of [1, -1]) corrida(tr, Math.max(0, i0 - 4), Math.min(n - 1, i1 + 4), "medio", "hormigon", (i) => perfil(i, sg * (bordeLado(SEC[i], sg) + 0.3), NJ, i * ds));
      // pilas
      const Lb = s1 - s0, vanos = Math.max(1, Math.ceil(Lb / 34));
      for (let k = 1; k < vanos; k++) {
        const s = s0 + Lb * k / vanos, m = tr.marco(s), sc = secEn(s), EL = bordeLado(sc, 1), ER = bordeLado(sc, -1), h = Math.atan2(m.tx, m.tz);
        const cols = Math.max(1, Math.round((EL + ER) / 8)), top = m.y - 1.7;
        const a = acc(tr, s, "base", "hormigon");
        const cm = Pm(m, (EL - ER) / 2, 0);
        pieza(a, GEO.cajaBase, [cm[0], top - 1.0, cm[2]], h, [EL + ER - 1.5, 1.0, 1.6]);
        for (let c = 0; c < cols; c++) {
          const of = cols === 1 ? (EL - ER) / 2 : lerp(-ER + 2.2, EL - 2.2, c / (cols - 1)), p = Pm(m, of, 0);
          const fondo = alt(p[0], p[2]) - 2.5, alto = top - 1.0 - fondo;
          if (alto > 0.3) pieza(a, GEO.cil, [p[0], fondo, p[2]], 0, [0.7, alto, 0.7]);
        }
      }
      // estribos (cubren la cara del terraplén)
      for (const [s, dir] of [[s0, -1], [s1, 1]]) {
        const i = clamp(Math.round(s / ds) + dir * 1, 0, n - 1), m = tr.marco(i * ds), h = Math.atan2(m.tx, m.tz);
        const ext = Math.min(bordeLado(SEC[i], 1) + bordeLado(SEC[i], -1) + 7, Math.max(tr.toe[0][i] || 0, bordeLado(SEC[i], 1)) + Math.max(tr.toe[1][i] || 0, bordeLado(SEC[i], -1)));
        const of = ((tr.toe[0][i] || bordeLado(SEC[i], 1)) - (tr.toe[1][i] || bordeLado(SEC[i], -1))) / 2;
        const p = Pm(m, of, 0);
        let fondo = 1e9; for (let k = -3; k <= 3; k++) { const q = Pm(m, of + ext * k / 6, 0); fondo = Math.min(fondo, alt(q[0], q[2])); }
        pieza(acc(tr, s, "base", "hormigon"), GEO.cajaBase, [p[0], fondo - 1, p[2]], h, [ext + 1, m.y - 0.25 - fondo + 1, 1.6]);
      }
    }

    // ---------------- defensas metálicas (doble onda) en terraplenes altos, curvas y accesos a puentes
    const defOn = (i, sg) => {
      if (pu[i]) return false; const sc = SEC[i];
      if (sc.def === false || op.defensas === false) return false;
      if (sc.def === true || op.defensas === true) return sc.bE > 0.8;
      const E = bordeLado(sc, sg), yE = y[i] - eS[i] * sg * E;
      const h3 = alt(x[i] + lx[i] * sg * (E + 3), z[i] + lz[i] * sg * (E + 3));
      return yE - h3 > 1.8 || (kS[i] * sg > 1 / 260) || tr.puentes.some((q) => Math.abs(i * ds - q[0]) < 40 || Math.abs(i * ds - q[1]) < 40);
    };
    for (const sg of [1, -1]) {
      const on = new Uint8Array(n); for (let i = 0; i < n; i++) on[i] = defOn(i, sg) ? 1 : 0;
      // une huecos cortos y quita tramos cortos
      for (let i = 0; i < n;) { if (on[i]) { i++; continue; } let j = i; while (j < n && !on[j]) j++; if (i > 0 && j < n && (j - i) * ds < 40) for (let k = i; k < j; k++) on[k] = 1; i = j; }
      for (let i = 0; i < n;) {
        if (!on[i]) { i++; continue; } let j = i; while (j < n && on[j]) j++;
        if ((j - i) * ds >= 24) {
          const a0 = i, a1 = j - 1;
          const fila = (k) => {
            const sc = SEC[k], of = sg * (bordeLado(sc, sg) + 0.25), s = k * ds, baja = ss(0, 8, Math.min(s - a0 * ds, a1 * ds - s));
            const yy = [0.58, 0.66, 0.72, 0.8].map((v) => lerp(0.05, v, baja));
            return yy.map((v, q) => { const p = P(k, of + sg * (q === 1 || q === 2 ? 0.05 : 0), v); return [p[0], p[1], p[2], 1, 1, 1, q, s]; });
          };
          corrida(tr, a0, a1, "medio", "metal", fila);
          for (let s = a0 * ds + 1; s < a1 * ds; s += 2) {
            const m = tr.marco(s), sc = secEn(s), of = sg * (bordeLado(sc, sg) + 0.37);
            pieza(acc(tr, s, "detalle", "metal"), GEO.cajaBase, Pm(m, of, -0.35), Math.atan2(m.tx, m.tz), [0.1, 1.15, 0.14]);
          }
        }
        i = j;
      }
    }

    // ---------------- hitos de arista (cada 50 m) y postes kilométricos
    if (base.hitos) for (let s = 25; s < L - 10; s += 50) {
      const m = tr.marco(s); if (pu[m.i]) continue;
      const sc = secEn(s), h = Math.atan2(m.tx, m.tz);
      for (const sg of [1, -1]) {
        const p = Pm(m, sg * (bordeLado(sc, sg) + 0.75), -0.15);
        pieza(acc(tr, s, "detalle", "blanco"), GEO.cajaBase, p, h, [0.12, 1.15, 0.12]);
        pieza(acc(tr, s, "detalle", "negro"), GEO.cajaBase, [p[0], p[1] + 0.82, p[2]], h, [0.13, 0.2, 0.13]);
      }
    }
    if (base.hitos) for (let s = 1000; s < L - 20; s += 1000) {
      const m = tr.marco(s); const sc = secEn(s), p = Pm(m, -(bordeLado(sc, -1) + 1.1), -0.2), h = Math.atan2(m.tx, m.tz);
      pieza(acc(tr, s, "detalle", "blanco"), GEO.cajaBase, p, h, [0.3, 1.05, 0.14]);
      pieza(acc(tr, s, "detalle", "eje"), GEO.cajaBase, [p[0], p[1] + 1.05, p[2]], h, [0.31, 0.14, 0.15]);
    }

    // ---------------- señales verticales (sin texto real; el panel acepta texto)
    if (op.senales !== false && base.variante !== "camino") {
      const senal = (s, tipo, sg) => {
        if (s < 5 || s > L - 5) return; const m = tr.marco(s); if (pu[m.i]) return;
        const sc = secEn(s), of = sg * (bordeLado(sc, sg) + (tipo === "panel" ? 2.2 : 1.2)), p = Pm(m, of, -0.2), h = Math.atan2(m.tx, m.tz) + (sg < 0 ? Math.PI : 0);
        const geo = tipo === "curva" ? GEO.triangulo : tipo === "vel" ? GEO.circulo : GEO.panel;
        const tam = tipo === "panel" ? [3.2, 1.7] : [0.95, 0.95], alto = tipo === "panel" ? 2.4 : 1.9;
        const fx = Math.cos(h), fz = -Math.sin(h);   // eje x local del giro h
        const postes = tipo === "panel" ? [-1.1, 1.1] : [0];
        for (const dx of postes) pieza(acc(tr, s, "medio", "metal"), GEO.cilFino, [p[0] + fx * dx, p[1], p[2] + fz * dx], 0, [0.045, alto + tam[1] * 0.5, 0.045]);
        // cara hacia el tráfico que llega: la normal del plano (+z local) apunta a -tangente
        pieza(acc(tr, s, "medio", "senal"), geo, [p[0] - Math.sin(h) * 0.06, p[1] + alto, p[2] - Math.cos(h) * 0.06], h + Math.PI, [tam[0], tam[1], 1]);
      };
      // curva peligrosa antes de los arcos cerrados (en ambos sentidos)
      let sAcum = 0;
      for (const q of tz.prim) {
        const Lq = q.t === "l" ? Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) : Math.abs(q.df) * q.R;
        if (q.t === "a" && q.R < 420 && Math.abs(q.df) > 0.25) { senal(sAcum - 140, "curva", -1); senal(sAcum + Lq + 140, "curva", 1); }
        sAcum += Lq;
      }
      for (let s = 180; s < L - 100; s += 2600) senal(s, "vel", -1);
      if (S1 || acceso) senal(L - 520, "panel", -1);
      if (S0) senal(520, "panel", 1);
    }

    // ---------------- luminarias (acceso) con charcos de luz sobre la calzada
    const luzOn = (s) => secEn(s).luces;
    for (let s = 20; s < L - 5; s += 34) {
      if (!luzOn(s)) continue;
      const m = tr.marco(s), sc = secEn(s), h = Math.atan2(m.tx, m.tz);
      const enMed = sc.med > 0.8, cabezas = [];
      const pie = enMed ? Pm(m, 0, 0.15) : Pm(m, -(bordeLado(sc, -1) + 0.9), -0.1);
      const a = acc(tr, s, "medio", "metal");
      pieza(a, GEO.cil, pie, 0, [0.12, 10.2, 0.12]);
      const brazos = enMed ? [1, -1] : [1];
      for (const b of brazos) {
        const largo = 2.6, cx = Math.cos(h) * b, cz = -Math.sin(h) * b;   // hacia +o (b=1) o -o
        pieza(a, GEO.caja, [pie[0] + cx * largo / 2, pie[1] + 10.1, pie[2] + cz * largo / 2], h, [largo, 0.09, 0.09]);
        const hp = [pie[0] + cx * largo, pie[1] + 10.0, pie[2] + cz * largo];
        pieza(acc(tr, s, "medio", "luz"), GEO.caja, hp, h, [0.75, 0.14, 0.32]);
        cabezas.push(b * (largo + (enMed ? 0 : -(bordeLado(sc, -1) + 0.9))));
      }
      if (!enMed) cabezas[0] = -(bordeLado(sc, -1) + 0.9) + 2.6;
      for (const oh of cabezas) {     // charco: tira que sigue la calzada (peralte y rasante)
        const fs = [], R0 = 9;
        for (let q = -R0; q <= R0 + 1e-6; q += 3) {
          const mm = tr.marco(clamp(s + q, 0, L)), sc2 = secEn(clamp(s + q, 0, L)), lo = -bordeLado(sc2, -1), hi = bordeLado(sc2, 1);
          fs.push([-1, -0.5, 0, 0.5, 1].map((u) => { const of = clamp(oh + u * R0, lo, hi), p = Pm(mm, of, 0.03); return [p[0], p[1], p[2], 1, 1, 1, (of - oh) / (2 * R0) + 0.5, q / (2 * R0) + 0.5]; }));
        }
        tira(acc(tr, s, "medio", "charco"), fs);
      }
    }

    // ---------------- mallas
    const grupoT = new THREE.Group(); grupoT.name = "carretera-" + base.variante; g.add(grupoT);
    const trozos = [];
    for (let c = 0; c < tr.nTrozos; c++) { const gr = { base: new THREE.Group(), medio: new THREE.Group(), detalle: new THREE.Group(), centro: null, radio: 0 }; for (const k of ["base", "medio", "detalle"]) grupoT.add(gr[k]); trozos.push(gr); }
    let tri = 0, mallas = 0;
    for (const a of tr.accs.values()) {
      if (!a.n) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(a.p, 3));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(a.c, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(a.uv, 2));
      geo.setIndex(a.idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
      const ms = new THREE.Mesh(geo, MAT[a.mat]); ms.receiveShadow = a.mat !== "charco"; ms.castShadow = !!SOMBRA[a.mat] && a.clase !== "detalle";
      if (a.mat === "charco") ms.renderOrder = 2;
      trozos[a.ch][a.clase].add(ms); tri += a.idx.length / 3; mallas++;
      const bs = geo.boundingSphere, t2 = trozos[a.ch];
      if (!t2.centro || bs.radius > t2.radio) { t2.centro = bs.center.clone(); t2.radio = bs.radius; }
    }
    tr.accs = null;
    tr.grupo = grupoT; tr.trozos = trozos; tr.triangulos = tri; tr.mallas = mallas;
    tr.puntos = Array.from({ length: Math.ceil(n / 5) }, (_, k) => { const i = Math.min(n - 1, k * 5); return [x[i], y[i], z[i]]; });
    tramos.push(tr);
    if (op.despejar !== false && SUELO.grupo) despejar(SUELO.grupo, [tr]);
    if ((o.trafico != null ? o.trafico : op.trafico) > 0) trafico(tr, o.trafico != null ? o.trafico : op.trafico);
    return tr;
  }
  // corrida continua de filas [i0..i1], repartida por trozos (cada trozo repite la fila del borde)
  function corrida(tr, i0, i1, clase, mat, fila) {
    if (i1 <= i0) return;
    const porTrozo = Math.round(CH / tr.ds);
    let a = i0;
    while (a < i1) {
      const b = Math.min(i1, (Math.floor(a * tr.ds / CH) + 1) * porTrozo);
      const fs = []; for (let i = a; i <= Math.max(b, a + 1) && i <= i1; i++) fs.push(fila(i));
      tira(acc(tr, a * tr.ds, clase, mat), fs);
      a = Math.max(b, a + 1);
    }
  }
  function corridas(tr, cond, clase, mat, fila) {
    for (let i = 0; i < tr.n;) { if (!cond(i)) { i++; continue; } let j = i; while (j < tr.n && cond(j)) j++; corrida(tr, i, j - 1, clase, mat, fila); i = j; }
  }

  // ---------------------------------------------------------------- despejar vegetación instanciada del suelo
  function despejar(obj, lista) {
    lista = lista || tramos; if (!obj) return 0;
    const CEL = 30, grid = new Map();
    for (const tr of lista) for (let i = 0; i < tr.n; i += 2) {
      const r = Math.max(tr.toe[0][i] || 0, tr.toe[1][i] || 0, bordeLado(tr.SEC[i], 1), bordeLado(tr.SEC[i], -1)) + 2.5;
      const k = Math.floor(tr.x[i] / CEL) + "," + Math.floor(tr.z[i] / CEL); (grid.get(k) || grid.set(k, []).get(k)).push([tr.x[i], tr.z[i], r]);
    }
    let quitadas = 0; const M = new THREE.Matrix4(), cero = new THREE.Matrix4().makeScale(0, 0, 0), p = new THREE.Vector3();
    obj.updateMatrixWorld(true);
    obj.traverse((o) => {
      if (!o.isInstancedMesh) return;
      let cambio = false;
      for (let k = 0; k < o.count; k++) {
        o.getMatrixAt(k, M); p.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld);
        const cx = Math.floor(p.x / CEL), cz = Math.floor(p.z / CEL); let fuera = true;
        for (let a = -2; a <= 2 && fuera; a++) for (let b = -2; b <= 2 && fuera; b++) for (const q of grid.get((cx + a) + "," + (cz + b)) || []) if (Math.hypot(p.x - q[0], p.z - q[1]) < q[2]) { fuera = false; break; }
        if (!fuera) { o.setMatrixAt(k, cero); cambio = true; quitadas++; }
      }
      if (cambio) { o.instanceMatrix.needsUpdate = true; if (o.computeBoundingSphere) o.computeBoundingSphere(); }
    });
    return quitadas;
  }

  // ---------------------------------------------------------------- carriles y conducción
  function offCarril(tr, s, i, sentido) {
    const sc = tr.secEn(s), nn = sentido > 0 ? sc.nD : sc.nI, j = clamp(i | 0, 0, Math.max(0, Math.floor(nn + 0.01) - 1));
    const of = sc.med + sc.bI + (nn - j - 0.5) * sc.W;
    return sentido > 0 ? -of : of;
  }
  function carril3D(i, sentido, o) {
    o = o || {}; sentido = sentido === -1 ? -1 : 1;
    const tr = tramos[o.tramo | 0]; if (!tr) return [];
    const r = [], paso = o.paso || 8;
    for (let s = 0; s <= tr.largo + 1e-6; s += paso) { const m = tr.marco(Math.min(s, tr.largo)), of = offCarril(tr, s, i, sentido); r.push([m.x + m.lx * of, m.y - m.eS * of, m.z + m.lz * of]); }
    return sentido > 0 ? r : r.reverse();
  }
  const conducidos = [];
  function conducir(aApi, o) {
    o = Object.assign({ carril: 0, sentido: 1, velocidad: 20, t0: 0, desde: 0, tramo: 0, bucle: false }, o || {});
    const tr = tramos[o.tramo | 0]; if (!tr || !aApi || !aApi.grupo) return null;
    conducidos.push({ a: aApi, tr, o }); return aApi;
  }
  function poseAuto(c, t) {
    const { a, tr, o } = c, L = tr.largo;
    let d = o.desde + o.velocidad * Math.max(0, t - o.t0);
    if (o.bucle) d = ((d % L) + L) % L; else d = clamp(d, 0, L);
    const s = o.sentido > 0 ? d : L - d, m = tr.marco(s), of = offCarril(tr, s, o.carril, o.sentido);
    const gr = a.grupo; gr.rotation.order = "YXZ";
    gr.position.set(m.x + m.lx * of, m.y - m.eS * of, m.z + m.lz * of);
    gr.rotation.y = Math.atan2(m.tx, m.tz) + (o.sentido > 0 ? 0 : Math.PI);
    gr.rotation.x = -Math.atan(m.pend * o.sentido);
    gr.rotation.z = m.eS * o.sentido;
    a.distancia = o.velocidad * Math.max(0, t - o.t0);
  }
  const VARIANTES_AUTO = ["sedan", "hatchback", "suv", "sedan", "furgoneta", "camioneta", "hatchback", "camion", "bus", "suv"];
  function trafico(tr, f) {
    if (!VMBiblioteca.meta("auto")) { console.warn("[carretera] tráfico: carga biblioteca/piezas/auto.js"); return; }
    const sc = tr.base, lanes = [];
    for (let j = 0; j < Math.floor(sc.nD); j++) lanes.push([j, 1]);
    for (let j = 0; j < Math.floor(sc.nI); j++) lanes.push([j, -1]);
    const porCarril = Math.max(1, Math.round(clamp(f, 0, 1) * tr.largo / 1000 * 4));
    let k = 0; const total = Math.min(op.maxAutos || 30, porCarril * lanes.length);
    for (let q = 0; q < total; q++) {
      const [j, sen] = lanes[q % lanes.length], h1 = H(q * 13 + tramos.length * 101, 41);
      const v = VARIANTES_AUTO[Math.floor(H(q, 42) * VARIANTES_AUTO.length)];
      const pesado = v === "camion" || v === "bus";
      const g2 = VMBiblioteca.crear("auto", { en: V, tema: T, variante: v, color: Math.floor(H(q, 43) * 8), detalle: "bajo", puertas: false, faros: noche ? 1 : 0, traseras: noche ? 1 : 0, sombra: 0.35, agregar: false });
      g.add(g2);
      const vel = sc.rapidez * (pesado ? 0.78 : 0.9 + 0.2 * H(q, 44)) * (j === 0 ? 0.92 : 1.08);
      conducir(g2.api, { carril: pesado ? 0 : j, sentido: sen, velocidad: vel, desde: h1 * tr.largo, tramo: tramos.indexOf(tr), bucle: true });
      k++;
    }
    tr.autos = k;
  }

  // ---------------------------------------------------------------- conexión
  const dirDe = (r) => [Math.sin(r), Math.cos(r)];
  function salidasDe(p) {
    const a = p && (p.api || p);
    if (!a) return [];
    if (Array.isArray(a.salidas)) return a.salidas;
    if (typeof a.salidas === "function") return a.salidas();
    if (Array.isArray(a.calles)) {           // pueblo sin `salidas`: extremos de calle lejos del centro
      const R = (a.medidas && a.medidas.radio) || 150, r = [];
      for (const c of a.calles) {
        const pts = c.puntos || []; if (pts.length < 2) continue;
        for (const [p0, p1] of [[pts[pts.length - 1], pts[pts.length - 2]], [pts[0], pts[1]]]) {
          if (Math.hypot(p0[0], p0[1]) < R * 0.6) continue;
          const dx = p0[0] - p1[0], dz = p0[1] - p1[1];
          r.push({ pos: [p0[0], p0[1]], rumbo: Math.atan2(dx, dz), ancho: c.ancho || 6, carriles: 2, tipo: c.clase === "camino" ? "camino" : "calle", y: a.altura ? a.altura(p0[0], p0[1]) : undefined });
        }
      }
      return r;
    }
    return [];
  }
  function extremo(e, otro) {
    if (!e) return null;
    if (e.pieza) { const l = salidasDe(e.pieza); e = l[e.i | 0]; if (!e) { console.warn("[carretera] la pieza no tiene esa salida"); return null; } }
    if (Array.isArray(e)) return { pos: [e[0], e[1]], dir: null };
    if (e.hasta === "horizonte") {
      const d = dirDe(e.rumbo || 0), D = ((SUELO.ent && SUELO.ent.alcance) || 2500) * 1.3, o0 = e.desde || (otro && otro.pos) || [0, 0];
      return { pos: [o0[0] + d[0] * D, o0[1] + d[1] * D], dir: [-d[0], -d[1]], horizonte: true };
    }
    if (e.pos) {
      const d = e.dir || dirDe(e.rumbo || 0);
      return { pos: [e.pos[0], e.pos[1]], dir: d, salida: e, y: e.y != null ? e.y : SUELO.alt(e.pos[0], e.pos[1]) + 0.03 };
    }
    return null;
  }
  function conectar(a, b, o) {
    o = Object.assign({}, o || {});
    const esH = (e) => e && e.hasta === "horizonte", pp = o.pasaPor;
    let A = esH(a) ? null : extremo(a), B = esH(b) ? null : extremo(b);
    if (!A) A = extremo(a, { pos: pp ? pp[0] : B ? B.pos : [0, 0] });
    if (!B) B = extremo(b, { pos: pp ? pp[pp.length - 1] : A ? A.pos : [0, 0] });
    if (!A || !B) { console.warn("[carretera] conectar: extremos inválidos"); return null; }
    const variante = o.variante || op.variante, sc = seccion(variante, o);
    const lead = Math.max(TRANS + 40, 120);
    const pts = [A.pos];
    if (A.dir) pts.push([A.pos[0] + A.dir[0] * lead, A.pos[1] + A.dir[1] * lead]);
    const P1 = B.dir ? [B.pos[0] + B.dir[0] * lead, B.pos[1] + B.dir[1] * lead] : B.pos;
    const ini = pts[pts.length - 1];
    if (o.pasaPor) for (const p of o.pasaPor) pts.push(p);
    else {
      const dx = P1[0] - ini[0], dz = P1[1] - ini[1], D = Math.hypot(dx, dz), sin = o.sinuosidad == null ? 0.08 : o.sinuosidad;
      if (D > 4 * sc.radio * sin + 200) for (const u of [0.35, 0.68]) {
        const off = (H(Math.round(u * 100) + tramos.length * 7, 55) - 0.5) * 2 * sin * D;
        pts.push([ini[0] + dx * u - dz / D * off, ini[1] + dz * u + dx / D * off]);
      }
    }
    if (B.dir) pts.push(P1);
    pts.push(B.pos);
    let acceso = o.acceso;
    if (acceso == null && sc.variante === "autopista" && ((B.salida && B.salida.tipo === "avenida") || (A.salida && A.salida.tipo === "avenida"))) acceso = 700;
    // el acceso va hacia el extremo que es salida: si es el inicio, se invierte el trazado
    let rev = false;
    if (acceso && A.salida && !(B.salida && B.salida.tipo === "avenida")) rev = true;
    const lista = rev ? pts.slice().reverse() : pts, EA = rev ? B : A, EB = rev ? A : B;
    return construirTramo(Object.assign({}, o, { variante, puntos: lista, acceso,
      inicio: EA.salida ? { salida: EA.salida, y: EA.y } : null, fin: EB.salida ? { salida: EB.salida, y: EB.y } : null }));
  }
  function red(o) {
    o = o || {};
    if (o.suelo) SUELO = resolverSuelo(o.suelo);
    const res = [], usadas = new Set();
    const sc = salidasDe(o.ciudad).slice();
    if (sc.length) {
      const orden = sc.map((s, i) => [s, i]).sort((a, b) => (b[0].ancho || 0) - (a[0].ancho || 0));
      const [m, im] = orden[0]; usadas.add(im);
      res.push(conectar({ hasta: "horizonte", rumbo: m.rumbo }, m, Object.assign({ variante: "autopista", trafico: o.trafico || 0 }, o.autopista || {})));
      let op2 = null, mejor = 1;
      sc.forEach((s, i) => { if (i === im) return; const c = Math.cos(s.rumbo - m.rumbo); if (c < mejor) { mejor = c; op2 = i; } });
      if (op2 != null) { usadas.add(op2); res.push(conectar(sc[op2], { hasta: "horizonte", rumbo: sc[op2].rumbo }, { variante: "rural", trafico: (o.trafico || 0) * 0.5 })); }
    }
    for (const p of o.pueblos || []) {
      const sp = salidasDe(p); if (!sp.length) continue;
      let best = null;
      sp.forEach((s, i) => sc.forEach((c, j) => { if (usadas.has(j)) return; const d = Math.hypot(s.pos[0] - c.pos[0], s.pos[1] - c.pos[1]); if (!best || d < best.d) best = { d, i, j }; }));
      if (best) { usadas.add(best.j); res.push(conectar(sp[best.i], sc[best.j], { variante: "rural" })); }
      else res.push(conectar(sp[0], { hasta: "horizonte", rumbo: sp[0].rumbo }, { variante: "rural" }));
      const otra = sp.findIndex((s, i) => !best || i !== best.i);
      if (otra >= 0 && best) res.push(conectar(sp[otra], { hasta: "horizonte", rumbo: sp[otra].rumbo }, { variante: "secundaria" }));
    }
    return res.filter(Boolean);
  }

  // ---------------------------------------------------------------- api y cuadro (LOD + luces + tráfico); se registra
  // antes de crear autos para que su posición se fije antes que sus ruedas en cada cuadro
  const api = { luces: op.luces != null ? op.luces : noche ? 1 : 0 };
  const camP = new THREE.Vector3();
  K.alCuadro((t) => {
    for (const c of conducidos) poseAuto(c, t);
    V.camara.getWorldPosition(camP);
    for (const tr of tramos) for (const q of tr.trozos) {
      if (!q.centro) continue;
      const d = Math.max(0, camP.distanceTo(q.centro) - q.radio);
      q.detalle.visible = d < 450; q.medio.visible = d < 2000;
    }
    for (const c of conducidos) c.a.grupo.visible = camP.distanceTo(c.a.grupo.position) < 1800;
    const l = clamp(api.luces, 0, 1);
    MAT.luz.emissiveIntensity = l * T.brillo * 1.6; MAT.charco.opacity = l * (noche ? 0.55 : 0.25); MAT.charco.visible = l > 0.01;
  });
  // ---------------------------------------------------------------- tramo inicial
  if (op.puntos !== false) {
    let pts = op.puntos;
    if (!pts) {
      const L = op.largo || 500;
      pts = op.curva === false ? [[0, -L / 2], [0, L / 2]] : [[-L * 0.12, -L / 2], [L * 0.06, -L / 6], [-L * 0.04, L / 6], [L * 0.1, L / 2]];
    }
    construirTramo({ puntos: pts, variante: op.variante, carriles: op.carriles, puentes: op.puentes, trafico: op.trafico });
  }
  api.tramos = tramos;
  api.tramo = (o) => construirTramo(Object.assign({ variante: op.variante }, o));
  api.conectar = conectar; api.red = red; api.salidasDe = salidasDe;
  api.carril = (i, sentido, o) => carril3D(i, sentido, o).map((p) => [p[0], p[2]]);
  api.carril3D = carril3D; api.conducir = conducir;
  api.despejar = (obj) => despejar(obj);
  api.alturaEn = (px, pz) => {
    for (const tr of tramos) for (let i = 0; i < tr.n; i++) {
      const dx = px - tr.x[i], dz = pz - tr.z[i]; if (Math.abs(dx) > 40 || Math.abs(dz) > 40) continue;
      const of = dx * tr.lx[i] + dz * tr.lz[i], al = dx * tr.tx[i] + dz * tr.tz[i];
      if (Math.abs(al) <= tr.ds * 0.6 && of <= bordeLado(tr.SEC[i], 1) && of >= -bordeLado(tr.SEC[i], -1)) return tr.y[i] - tr.eS[i] * of;
    }
    return null;
  };
  Object.defineProperty(api, "conteo", { get: () => ({ mallas: tramos.reduce((s, t) => s + t.mallas, 0), triangulos: tramos.reduce((s, t) => s + t.triangulos, 0), autos: conducidos.length }) });
  api.partes = { get tramos() { return tramos.map((t) => ({ grupo: t.grupo, trozos: t.trozos })); } };
  api.grupo = g;
  return api;
});
