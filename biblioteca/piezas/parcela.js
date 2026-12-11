/* BIBLIOTECA · parcela — lote residencial completo: casa con su terreno (césped, cerca con portillo, sendero de
 * baldosas, entrada de autos al garaje, 1–3 árboles, arbustos, macizo de flores y buzón), armado de forma
 * determinista por semilla para repetirlo a lo largo de una calle.
 * Origen en el CENTRO DE LA LÍNEA DE FRENTE del lote (donde termina la vereda), en el suelo; el lote se extiende
 * hacia −z (fondo) y la casa mira a +z (la calle). Requiere las piezas casa, arbol y vegetacion (V basta).
 *
 * const p = VMBiblioteca.crear("parcela", {en: V, semilla: 3}).api;      p.grupo.position.x = 16;   // la siguiente
 * Parámetros: ancho (frente, 16 m) · fondo (30 m) · retiro (de la línea de frente a la fachada, 6 m) · casa
 *   (opciones de la pieza casa que mandan sobre las sorteadas: {variante, garaje, muros, …}; null = todo por
 *   semilla) · cerca ("madera" | "baja" | "seto" | false) · cercaLados (true: también a los lados y al fondo) ·
 *   sendero (true) · entrada (true: losas hasta el garaje si lo hay) · arboles (0…3; null = por semilla) ·
 *   jardin (true: arbustos y macizo de flores) · buzon (true) · cesped (null: verde del tema, o el color del suelo si el `entorno` es
 *   de arena, nieve, tierra…; "auto": siempre el del suelo del `entorno`; "#hex"; false: sin césped) · estacion · semilla · detalle ("alto"|"bajo":
 *   sin briznas sueltas y árboles simplificados, para fondos) · viento (0,3) · direccionViento (°) · nivel (m que
 *   el terreno baja bajo y = 0: con la pieza calle pon nivel = alturaAcera (0,15) y grupo.position.y = 0,15).
 * Hilera a los dos lados de una calle (eje en z): lote a la derecha con grupo.rotation.y = −90° y la línea de
 *   frente en x = ancho_calle/2; a la izquierda +90° y x = −ancho_calle/2; un lote cada `ancho` m.
 * api (ANIMABLE con GSAP, función de t): viento, direccionViento (los propaga a árboles, pasto y flores) ·
 *   portillo (° de apertura del portillo de la cerca, hacia adentro) · bandera (0…1: bandera del buzón) ·
 *   luces, puerta, porton (atajos a la casa) · casa (api de la casa) · arboles [api] · plantas [api]
 *   medidas {ancho, fondo, puerta: [x,z] (al pie de los escalones), portillo: {dentro: [x,z], fuera: [x,z]},
 *     buzon: [x,z] (donde se para quien lo abre), garaje: null | {centro, rumbo, entrada (en la calle, z>0), …},
 *     casa: {x, z} (posición de la casa en el lote), frente (= ancho), acceso: {peatonal: {x, ancho} (portillo
 *     y sendero), vehicular: null | {x, ancho} (entrada de autos)} (x sobre la línea de frente, z = 0)} — todo
 *     en coordenadas del lote · aMundo([x,z]) → [x,z].
 */
VMBiblioteca.definir("parcela", /*META*/{
  "id": "parcela",
  "nombre": "Parcela residencial",
  "categoria": "arquitectura",
  "etiquetas": ["parcela", "lote", "jardin", "casa", "barrio", "suburbio", "residencial", "calle", "cerca", "buzon", "garaje", "patio", "exterior", "vecindario"],
  "descripcion": "Lote residencial armado por semilla: casa de la biblioteca con césped, cerca de madera con portillo, sendero de baldosas, entrada al garaje, árboles, arbustos, flores y buzón; se repite a lo largo de una calle.",
  "dimensiones": {"ancho": 16, "fondo": 30, "alto": 8, "frente": 16, "nota": "lote de ancho × fondo detrás de su línea de frente (z de 0 a −fondo); alto según la casa y los árboles. En hilera: un lote cada `ancho` m en x; con calle: la línea de frente sobre el borde exterior de la acera (a ancho_calle/2 del eje) y y = alturaAcera con nivel igual"},
  "apoyo": "suelo, centro de la línea de frente del lote; la casa mira a +z",
  "requiere": ["casa", "arbol", "vegetacion"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "ancho": {"defecto": 16, "tipo": "numero"},
    "fondo": {"defecto": 30, "tipo": "numero"},
    "retiro": {"defecto": 6, "tipo": "numero"},
    "casa": {"defecto": null, "tipo": "objeto", "doc": "opciones de la pieza casa"},
    "cerca": {"defecto": "madera", "tipo": "texto", "opciones": ["madera", "baja", "seto", "ninguna"]},
    "cercaLados": {"defecto": true, "tipo": "booleano"},
    "sendero": {"defecto": true, "tipo": "booleano"},
    "entrada": {"defecto": true, "tipo": "booleano"},
    "arboles": {"defecto": null, "tipo": "numero 0-3"},
    "jardin": {"defecto": true, "tipo": "booleano"},
    "cesped": {"defecto": null, "tipo": "null|\"auto\"|color|false"},
    "buzon": {"defecto": true, "tipo": "booleano"},
    "estacion": {"defecto": "verano", "tipo": "texto", "opciones": ["primavera", "verano", "otono", "invierno"]},
    "semilla": {"defecto": 1, "tipo": "numero"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "viento": {"defecto": 0.3, "tipo": "numero 0-1"},
    "direccionViento": {"defecto": 0, "tipo": "numero"},
    "nivel": {"defecto": 0, "tipo": "numero", "doc": "m que el terreno baja bajo y = 0 (p. ej. 0,15 = alturaAcera de calle: pon el grupo a y = 0,15)"}
  },
  "variantes": ["por semilla"],
  "presets": {
    "suburbio": {"cerca": "madera", "arboles": 2},
    "moderna": {"casa": {"preset": "moderna"}, "cerca": "baja", "arboles": 1},
    "campo": {"casa": {"variante": "cabana"}, "cerca": "madera", "cercaLados": false, "arboles": 3, "entrada": false},
    "hilera_fondo": {"detalle": "bajo", "cerca": "seto"}
  },
  "animaciones": ["viento", "direccionViento", "portillo", "bandera", "luces", "puerta", "porton"],
  "muestras": [
    {"titulo": "semilla 1", "opciones": {"semilla": 1, "fondo": 22, "retiro": 5}, "vista": {"az": 14, "el": 12, "dist": 30}},
    {"titulo": "semilla 2 · otoño", "opciones": {"semilla": 2, "estacion": "otono", "fondo": 22, "retiro": 5}, "vista": {"az": 14, "el": 12, "dist": 30}},
    {"titulo": "moderna · cerca baja", "opciones": {"fondo": 22, "retiro": 5, "preset": "moderna", "semilla": 3}, "vista": {"az": -14, "el": 12, "dist": 30}},
    {"titulo": "campo · cabaña", "opciones": {"fondo": 22, "retiro": 5, "preset": "campo", "semilla": 4}, "vista": {"az": 12, "el": 12, "dist": 30}},
    {"titulo": "invierno · seto", "opciones": {"fondo": 22, "retiro": 5, "semilla": 5, "estacion": "invierno", "cerca": "seto"}, "vista": {"az": 17, "el": 12, "dist": 30}},
    {"titulo": "noche · luces", "opciones": {"fondo": 22, "retiro": 5, "semilla": 6, "casa": {"luces": 1}}, "llamar": ["abrirPortillo", 70], "vista": {"az": 7, "el": 12, "dist": 30}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G, T = K.tema;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const semilla = (op.semilla | 0) || 1;
  const R = K.aleatorio(semilla * 104729 + 23);
  const W = op.ancho || 16, F = op.fondo || 30, ret = op.retiro === null || op.retiro === undefined ? 6 : op.retiro;
  const bajo = op.detalle === "bajo";
  const est = op.estacion || "verano";
  const comun = { en: K.V, tema: K.tema, agregar: false };
  const g = new THREE.Group(); g.name = "parcela";
  const tmp = new THREE.Color();
  const crear = (id, o) => { const x = VMBiblioteca.crear(id, Object.assign({}, comun, o)); g.add(x); return x.api; };

  // ------------------------------------------------------------------ casa (sorteada por semilla; op.casa manda)
  const vari = op.casa && op.casa.variante ? op.casa.variante : R() < 0.5 ? "unifamiliar" : R() < 0.7 ? "dos_pisos" : "cabana";
  const sorteo = { variante: vari, semilla: semilla * 3 + 1, garaje: vari !== "cabana" && R() < 0.65 ? (R() < 0.5 ? "I" : "D") : false,
    techo: vari === "unifamiliar" ? (R() < 0.5 ? "dos_aguas" : "cuatro_aguas") : null, muros: Math.floor(R() * 7), colorTecho: Math.floor(R() * 5) };
  const opCasa = Object.assign(sorteo, op.casa || {});
  if (opCasa.preset) for (const k of ["variante", "garaje", "techo", "muros"]) if (!(op.casa && k in op.casa)) delete opCasa[k];
  const casa = crear("casa", opCasa);
  const M = casa.medidas, hu = M.huella;
  if (hu.xMax - hu.xMin > W - 2) console.warn(`[parcela] la casa (${(hu.xMax - hu.xMin).toFixed(1)} m) apenas cabe en un frente de ${W} m`);
  const cx = -(hu.xMin + hu.xMax) / 2, cz = -ret - M.fondo / 2;
  casa.grupo.position.set(cx, 0, cz);
  const L = (p) => [p[0] + cx, p[1] + cz];                // casa → lote
  const H = { x0: hu.xMin + cx, x1: hu.xMax + cx, z0: hu.zMin + cz, z1: hu.zMax + cz };
  const puerta = L(M.puerta.suelo);
  const gar = M.garaje ? Object.assign({}, M.garaje, { centro: L(M.garaje.centro), frenteZ: M.garaje.frente + cz,
    int: { x0: M.garaje.interior.x0 + cx, x1: M.garaje.interior.x1 + cx, z0: M.garaje.interior.z0 + cz, z1: M.garaje.interior.z1 + cz }, gx: (M.garaje.x0 + M.garaje.x1) / 2 + cx }) : null;

  // zonas sin pasto ni plantas: [x0, x1, z0, z1]
  const libres = [[H.x0 - 0.3, H.x1 + 0.3, H.z0 - 0.3, H.z1 + 0.15]];
  const fuera = (x, z, m) => libres.some((r) => x > r[0] - (m || 0) && x < r[1] + (m || 0) && z > r[2] - (m || 0) && z < r[3] + (m || 0));

  // ------------------------------------------------------------------ suelos: sendero, entrada, piso del garaje
  const losas = [];
  const cLosa = K.color("claro").lerp(K.color("neutro"), 0.35), cHorm = K.color("claro").lerp(K.color("neutro"), 0.5);
  const rd = (w, h, d, x, y, z, r) => { const geo = V.caja(w, h, d, { radio: r === undefined ? 0.015 : r }).geometry.clone(); geo.translate(x, y, z); return geo; };
  const sueloLosas = [], sueloHorm = [];
  const xSend = puerta[0];
  if (op.sendero !== false) {
    const z0 = 0, z1 = puerta[1] - 0.05, n = Math.max(1, Math.round((z0 - z1) / 0.5));
    for (let i = 0; i < n; i++) {
      const zc = z0 - (i + 0.5) * (z0 - z1) / n, ll = (z0 - z1) / n - 0.06;
      for (const s of [-1, 1]) sueloLosas.push(rd(0.55, 0.04, ll, xSend + s * 0.3 + (i % 2 ? 0.04 : -0.04) * s, 0.02, zc));
    }
    libres.push([xSend - 0.65, xSend + 0.65, z1 - 0.2, 0.2]);
  }
  if (gar && op.entrada !== false) {
    const w = 3.0, z1 = gar.frenteZ, n = Math.max(1, Math.round(-z1 / 3));
    for (let i = 0; i < n; i++) { const ll = -z1 / n; sueloHorm.push(rd(w, 0.045, ll - 0.015, gar.gx, 0.0225, -(i + 0.5) * ll, 0.01)); }
    libres.push([gar.gx - w / 2 - 0.2, gar.gx + w / 2 + 0.2, z1 - 0.2, 0.2]);
  }
  if (gar) sueloHorm.push(rd(gar.int.x1 - gar.int.x0, 0.045, gar.int.z1 - gar.int.z0, (gar.int.x0 + gar.int.x1) / 2, 0.0225, (gar.int.z0 + gar.int.z1) / 2, 0.005));
  const fusion = (gs) => {          // geometrías → una (posición, normal)
    const ls = gs.map((x) => (x.index ? x.toNonIndexed() : x));
    const n = ls.reduce((s, x) => s + x.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3);
    let o = 0; for (const x of ls) { P.set(x.attributes.position.array, o); N.set(x.attributes.normal.array, o); o += x.attributes.position.count * 3; }
    const r = new THREE.BufferGeometry(); r.setAttribute("position", new THREE.BufferAttribute(P, 3)); r.setAttribute("normal", new THREE.BufferAttribute(N, 3)); r.computeBoundingSphere(); return r;
  };
  if (sueloLosas.length) { const m = K.malla(fusion(sueloLosas), K.mat("mate", cLosa, { roughness: 0.8 })); m.castShadow = false; g.add(m); }
  if (sueloHorm.length) { const m = K.malla(fusion(sueloHorm), K.mat("mate", cHorm, { roughness: 0.85 })); m.castShadow = false; g.add(m); }

  // ------------------------------------------------------------------ césped del lote (losa con manchas + briznas)
  const LV = { primavera: ["#86c552", "#73b649"], verano: ["#5aa84c", "#4c9a46"], otono: ["#7f9a48", "#8c9446"], invierno: ["#71885e", "#667c58"] };
  const plano = T.plano || /nocturno/.test(T.nombre || "");
  const oscuro = K.color("oscuro");
  // césped: null (def.: verde del tema; sobre un `entorno` de arena, nieve, tierra o asfalto toma el color de su suelo) | "auto" (siempre el del
  // suelo del `entorno` de la escena, si hay) | color ("#hex", paleta) | false (sin césped ni briznas: el suelo del lugar queda a la vista)
  const cespOp = op.cesped === undefined ? null : op.cesped;
  const suelosEntorno = (() => {
    for (const o of K.V.escena.children) if (o.userData && o.userData.entorno && o.api && o.api.coloresSuelo && o.visible) return o.api;
    return null;
  })();
  const verdes = (() => {
    if (cespOp && cespOp !== "auto") { const c = K.color(cespOp); return [c, c.clone().lerp(new THREE.Color(1, 1, 1), 0.1)]; }
    if (suelosEntorno && (cespOp === "auto" || (cespOp === null && suelosEntorno.tipoSuelo && suelosEntorno.tipoSuelo !== "cesped"))) {
      const cs = suelosEntorno.coloresSuelo; return [cs.a, cs.b];
    }
    let l = T.paleta.cespedLote; if (l && !Array.isArray(l)) l = l[est];
    if (Array.isArray(l) && l.length) return l.map((x) => new THREE.Color(x));
    return (LV[est] || LV.verano).map((h) => { const c = new THREE.Color(h); if (plano) { const s = {}; c.getHSL(s); c.setHSL(s.h, s.s * 0.62, s.l * 0.72); c.lerp(oscuro, 0.18); } return c; });
  })();
  const fr = [0, 1, 2].map(() => ({ a: R() * 6.28, f: 0.25 + R() * 0.3, fase: R() * 6.28 }));
  const ruido = (x, z) => fr.reduce((s, w) => s + Math.sin((Math.cos(w.a) * x + Math.sin(w.a) * z) * w.f * 6.28 + w.fase), 0) / 3;
  const hC = 0.03, nivel = Math.max(0, op.nivel || 0);
  const geoC = new THREE.BoxGeometry(W - 0.02, hC + nivel, F - 0.02, Math.max(2, Math.round(W / 0.8)), 1, Math.max(2, Math.round(F / 0.8)));
  geoC.translate(0, (hC - nivel) / 2, -F / 2);
  {
    const p = geoC.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const k = 0.5 + 0.5 * ruido(p.getX(i), p.getZ(i)); tmp.copy(verdes[0]).lerp(verdes[1 % verdes.length], k).multiplyScalar(0.84 + 0.08 * ruido(p.getZ(i) * 3, p.getX(i) * 3)); c[i * 3] = tmp.r; c[i * 3 + 1] = tmp.g; c[i * 3 + 2] = tmp.b; }
    geoC.setAttribute("color", new THREE.BufferAttribute(c, 3));
  }
  if (cespOp !== false) { const cesped = K.malla(geoC, K.mat("mate", "#ffffff", { vertexColors: true, roughness: 0.95 }), false); g.add(cesped); }

  // ------------------------------------------------------------------ cerca
  const tipoCerca = op.cerca === false || op.cerca === "ninguna" ? null : ["madera", "baja", "seto"].includes(op.cerca) ? op.cerca : "madera";
  const lados = op.cercaLados !== false;
  const ins = 0.15;                                      // la cerca va 15 cm dentro del lote
  const xGate = xSend, wGate = 1.0;
  const huecos = [[xGate - wGate / 2 - 0.06, xGate + wGate / 2 + 0.06]];
  if (gar && op.entrada !== false) huecos.push([gar.gx - 1.7, gar.gx + 1.7]);
  // tramos: [[ax, az], [bx, bz]] sin los huecos del frente
  const tramos = [];
  {
    const xs = [-W / 2 + ins, W / 2 - ins];
    let cur = xs[0];
    for (const h of huecos.slice().sort((a, b) => a[0] - b[0])) { if (h[0] > cur + 0.2) tramos.push([[cur, -ins], [h[0], -ins]]); cur = Math.max(cur, h[1]); }
    if (xs[1] > cur + 0.2) tramos.push([[cur, -ins], [xs[1], -ins]]);
    if (lados) tramos.push([[-W / 2 + ins, -ins], [-W / 2 + ins, -F + ins]], [[W / 2 - ins, -ins], [W / 2 - ins, -F + ins]], [[-W / 2 + ins, -F + ins], [W / 2 - ins, -F + ins]]);
  }
  for (const t of tramos) libres.push([Math.min(t[0][0], t[1][0]) - 0.35, Math.max(t[0][0], t[1][0]) + 0.35, Math.min(t[0][1], t[1][1]) - 0.35, Math.max(t[0][1], t[1][1]) + 0.35]);
  const plantas = [];
  let portillo = null;
  const cCerca = K.color("claro").multiplyScalar(0.96);
  if (tipoCerca === "madera") {
    // tablas con punta (InstancedMesh), dos travesaños y postes cada ~2,4 m
    const hP = 1.0, paso = 0.16;
    const geoT = (() => { const b = new THREE.BoxGeometry(0.085, hP - 0.06, 0.022); b.translate(0, (hP - 0.06) / 2, 0);
      const pta = new THREE.ConeGeometry(0.06, 0.09, 4, 1); pta.rotateY(Math.PI / 4); pta.scale(1, 1, 0.26); pta.translate(0, hP - 0.06 + 0.045, 0);
      return fusion([b, pta]); })();
    const mats = [];
    const fijas = [];
    for (const [a, b] of tramos) {
      const dx = b[0] - a[0], dz = b[1] - a[1], Lt = Math.hypot(dx, dz), ux = dx / Lt, uz = dz / Lt, rot = Math.atan2(-uz, ux);
      const n = Math.max(1, Math.round(Lt / paso));
      for (let i = 0; i < n; i++) { const s = (i + 0.5) * Lt / n; mats.push(new THREE.Matrix4().makeRotationY(rot).setPosition(a[0] + ux * s, 0, a[1] + uz * s)); }
      for (const y of [0.28, 0.75]) { const tv = rd(Lt, 0.07, 0.035, 0, y, 0, 0.012); tv.applyMatrix4(new THREE.Matrix4().makeRotationY(rot)); tv.translate((a[0] + b[0]) / 2 - uz * 0.03, 0, (a[1] + b[1]) / 2 + ux * 0.03); fijas.push(tv); }
      const np = Math.max(1, Math.round(Lt / 2.4));
      for (let i = 0; i <= np; i++) { const s = i * Lt / np; fijas.push(rd(0.1, hP + 0.06, 0.1, a[0] + ux * s - uz * 0.03, (hP + 0.06) / 2, a[1] + uz * s + ux * 0.03, 0.02)); }
    }
    const mC = K.mat("pintura", cCerca, { roughness: 0.6, clearcoat: 0.1 });
    const im = new THREE.InstancedMesh(geoT, mC, mats.length); mats.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.receiveShadow = true; g.add(im);
    // portillo: postes a los lados del hueco y hoja de tablas con bisagra en x0
    const x0 = xGate - wGate / 2, x1 = xGate + wGate / 2;
    fijas.push(rd(0.12, hP + 0.12, 0.12, x0 - 0.06, (hP + 0.12) / 2, -ins, 0.025), rd(0.12, hP + 0.12, 0.12, x1 + 0.06, (hP + 0.12) / 2, -ins, 0.025));
    g.add(K.malla(fusion(fijas), mC));
    const piv = new THREE.Group(); piv.position.set(x0, 0.03, -ins); g.add(piv);
    const hojaG = [];
    const nT = 6;
    for (let i = 0; i < nT; i++) { const t = geoT.clone(); t.scale(1, 0.92, 1); t.translate(0.08 + i * (wGate - 0.16) / (nT - 1), 0, 0); hojaG.push(t); }
    for (const y of [0.25, 0.68]) hojaG.push(rd(wGate - 0.02, 0.07, 0.035, wGate / 2, y, -0.03));
    hojaG.push((() => { const d = rd(Math.hypot(wGate - 0.1, 0.43), 0.06, 0.03, 0, 0, 0); d.rotateZ(Math.atan2(0.43, wGate - 0.1)); d.translate(wGate / 2, 0.465, -0.03); return d; })());
    piv.add(K.malla(fusion(hojaG), mC));
    portillo = piv;
  } else if (tipoCerca === "baja") {
    const fijas = [];
    for (const [a, b] of tramos) {
      const dx = b[0] - a[0], dz = b[1] - a[1], Lt = Math.hypot(dx, dz);
      const geo = rd(Math.abs(dx) > 0.01 ? Lt + 0.2 : 0.2, 0.55, Math.abs(dz) > 0.01 ? Lt + 0.2 : 0.2, (a[0] + b[0]) / 2, 0.275, (a[1] + b[1]) / 2, 0.03);
      const tapa = rd(Math.abs(dx) > 0.01 ? Lt + 0.28 : 0.28, 0.06, Math.abs(dz) > 0.01 ? Lt + 0.28 : 0.28, (a[0] + b[0]) / 2, 0.58, (a[1] + b[1]) / 2, 0.02);
      fijas.push(geo, tapa);
    }
    g.add(K.malla(fusion(fijas), K.mat("mate", cCerca.clone().lerp(K.color("neutro"), 0.25), { roughness: 0.75 })));
  } else if (tipoCerca === "seto") {
    for (const [a, b] of tramos) {
      const dx = b[0] - a[0], dz = b[1] - a[1], Lt = Math.hypot(dx, dz);
      const s = crear("vegetacion", { variante: "seto", ancho: Lt, fondo: 0.6, alto: 1.0, estacion: est, semilla: semilla * 7 + plantas.length, detalle: bajo ? "bajo" : "alto", sombra: 0 });
      s.grupo.position.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2); s.grupo.rotation.y = Math.atan2(-dz, dx);
      plantas.push(s);
    }
  }

  // ------------------------------------------------------------------ buzón (junto al sendero, por dentro de la línea)
  let bandera = null, pBuzon = null;
  if (op.buzon !== false) {
    const bx = xGate + (gar && gar.gx > xGate ? -1.3 : 1.3), bz = -0.55;
    const gb = new THREE.Group(); gb.position.set(bx, 0, bz); g.add(gb);
    const mPoste = K.mat("madera", K.color("oscuro").lerp(K.color("neutro"), 0.3));
    const poste = K.malla(V.caja(0.09, 1.02, 0.09, { radio: 0.015 }).geometry, mPoste); poste.position.y = 0.51; gb.add(poste);
    const cB = K.color("oscuro").lerp(K.color("primario"), 0.35);
    const mB = K.mat("pintura", cB);
    const caja = K.malla(V.caja(0.22, 0.16, 0.48, { radio: 0.02 }).geometry, mB); caja.position.set(0, 1.1, 0.05); gb.add(caja);
    const tapa = K.malla(new THREE.CylinderGeometry(0.11, 0.11, 0.48, K.segmentos(20), 1, false, -Math.PI / 2, Math.PI), mB); tapa.rotation.x = Math.PI / 2; tapa.position.set(0, 1.18, 0.05); gb.add(tapa);
    const frente = K.malla(new THREE.CylinderGeometry(0.115, 0.115, 0.02, K.segmentos(20), 1, false, -Math.PI / 2, Math.PI), mB); frente.rotation.x = Math.PI / 2; frente.position.set(0, 1.18, 0.295); gb.add(frente);
    const fr2 = K.malla(V.caja(0.23, 0.16, 0.02, { radio: 0.01 }).geometry, mB); fr2.position.set(0, 1.1, 0.295); gb.add(fr2);
    const pivB = new THREE.Group(); pivB.position.set(-0.12, 1.12, -0.05); gb.add(pivB);
    const asta = K.malla(V.caja(0.015, 0.03, 0.28, { radio: 0.006 }).geometry, K.mat("pintura", "secundario")); asta.position.set(0, 0, 0.12); pivB.add(asta);
    const paleta = K.malla(V.caja(0.012, 0.1, 0.1, { radio: 0.01 }).geometry, K.mat("pintura", "secundario")); paleta.position.set(0, 0.035, 0.24); pivB.add(paleta);
    bandera = pivB;
    pBuzon = [bx, bz + 0.75];
    libres.push([bx - 0.4, bx + 0.4, bz - 0.4, bz + 0.6]);
  }

  // ------------------------------------------------------------------ árboles y jardín
  const nA = op.arboles === null || op.arboles === undefined ? 1 + Math.floor(R() * 3) : clamp(Math.round(op.arboles), 0, 6);
  const arboles = [];
  const cand = [];
  for (const s of [-1, 1]) cand.push([s * (W / 2 - 2.6), -ret * 0.45], [s * (W / 2 - 2.8), -F + 4], [s * (W / 2 - 1.9), (H.z0 - ret) / 2 - 2]);
  cand.push([0, -F + 3.5], [W * 0.15, -F + 5.5]);
  const ordenados = cand.map((c, i) => ({ c, k: K.hash(i, semilla * 11 + 5) })).sort((a, b) => a.k - b.k);
  // los del frente primero (son los que se ven desde la calle)
  ordenados.sort((a, b) => (b.c[1] > -ret ? 1 : 0) - (a.c[1] > -ret ? 1 : 0));
  for (const { c } of ordenados) {
    if (arboles.length >= nA) break;
    const [x, z] = c;
    if (fuera(x, z, 1.4) || arboles.some((a) => Math.hypot(a.grupo.position.x - x, a.grupo.position.z - z) < 4.5)) continue;
    const r = R();
    const especie = z > -ret ? (r < 0.75 ? "frondoso" : "joven") : (r < 0.55 ? "frondoso" : r < 0.85 ? "conifera" : "frondoso");
    const copaMax = Math.min(Math.abs(Math.abs(x) - W / 2) * 2 + 1, 5.2);
    const a = crear("arbol", { especie, estacion: est, semilla: semilla * 17 + arboles.length * 5 + 1, detalle: bajo ? "bajo" : "alto", altura: especie === "frondoso" ? 5 + R() * 2 : null,
      copa: especie === "frondoso" ? Math.min(copaMax, 3.8 + R()) : null, tutor: false, alcorque: false, viento: op.viento });
    a.grupo.position.set(x, 0, z); a.grupo.rotation.y = R() * 6.28;
    arboles.push(a);
  }
  if (op.jardin !== false) {
    // macizo de flores bajo las ventanas del frente, en el lado de la fachada lejos de la puerta
    const zF = H.z0 + M.fondo;                         // fachada (z del lote)
    const xa = H.x0 + 0.3, xb = H.x1 - 0.3, xp = puerta[0];
    const izq = [xa, xp - 2.1], der = [xp + 2.1, xb];
    const tramosF = [izq, der].filter((t) => t[1] - t[0] > 1.6).filter((t) => !gar || !(gar.gx > t[0] - 1.5 && gar.gx < t[1] + 1.5));
    for (const t of tramosF) {
      const ww = Math.min(3.2, t[1] - t[0]);
      const f = crear("vegetacion", { variante: "flores", ancho: ww, fondo: 0.75, estacion: est, semilla: semilla * 5 + plantas.length, detalle: bajo ? "bajo" : "alto", viento: op.viento, sombra: 0.2 });
      const zc = zF + 0.6;
      f.grupo.position.set((t[0] + t[1]) / 2, 0, zc);
      plantas.push(f); libres.push([t[0] + (t[1] - t[0] - ww) / 2 - 0.1, t[0] + (t[1] - t[0] + ww) / 2 + 0.1, zc - 0.5, zc + 0.5]);
    }
    // arbustos en las esquinas del frente de la casa
    for (const x of [H.x0 - 0.2, H.x1 + 0.2]) {
      const z = zF - 0.3;
      if (gar && Math.abs(x - gar.gx) < 2.6) continue;
      if (Math.abs(x) > W / 2 - 1.2) continue;
      const b = crear("arbol", { especie: "arbusto", estacion: est, semilla: semilla * 23 + plantas.length, detalle: bajo ? "bajo" : "alto", altura: 1.1, copa: 1.4, viento: op.viento });
      b.grupo.position.set(x, 0, z); plantas.push(b); libres.push([x - 0.8, x + 0.8, z - 0.8, z + 0.8]);
    }
    // una roca junto al buzón
    if (pBuzon && !bajo) { const r = crear("vegetacion", { variante: "roca", ancho: 0.6, fondo: 0.5, alto: 0.35, semilla: semilla * 29, sombra: 0.2 }); r.grupo.position.set(pBuzon[0] + (pBuzon[0] > xGate ? 0.6 : -0.6), 0, -0.6); plantas.push(r); }
  }

  // ------------------------------------------------------------------ briznas del césped (fuera de las zonas libres)
  let pasto = null; const basePasto = [];
  if (!bajo && cespOp !== false) {
    const n = Math.min(3200, Math.round(W * F * 6));
    const geoB = (() => {
      const ps = [];
      for (let k = 0; k < 5; k++) {
        const c = new THREE.ConeGeometry(0.014, 1, 3, 1); c.translate(0, 0.5, 0);
        const th = k * 1.257 + 0.3, inc = 0.2 + 0.12 * (k % 2);
        c.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.cos(th) * inc, th, Math.sin(th) * inc)).setPosition(Math.cos(th) * 0.02, 0, Math.sin(th) * 0.02));
        ps.push(c);
      }
      return fusion(ps);
    })();
    for (let i = 0; i < n * 3 && basePasto.length < n; i++) {
      const x = (R() - 0.5) * (W - 0.4), z = -0.2 - R() * (F - 0.4);
      if (fuera(x, z, 0)) continue;
      const k = 0.5 + 0.5 * ruido(x, z);
      basePasto.push({ x, z, giro: R() * 6.28, esc: 0.9 + 0.5 * R(), alto: 0.07 + 0.07 * R(), fase: R() * 6.28, color: verdes[0].clone().lerp(verdes[1 % verdes.length], k).multiplyScalar(0.92 + 0.22 * R()) });
    }
    pasto = new THREE.InstancedMesh(geoB, K.mat("mate", "#ffffff", { roughness: 0.85 }), basePasto.length);
    basePasto.forEach((b, i) => pasto.setColorAt(i, b.color));
    if (pasto.instanceColor) pasto.instanceColor.needsUpdate = true;
    pasto.receiveShadow = true; pasto.castShadow = false; g.add(pasto);
  }

  // ------------------------------------------------------------------ api y animación
  const api = { viento: op.viento === null || op.viento === undefined ? 0.3 : op.viento, direccionViento: op.direccionViento || 0, portillo: 0, bandera: 0 };
  for (const k of ["luces", "puerta", "porton"]) Object.defineProperty(api, k, { get: () => casa[k], set: (v) => { casa[k] = v; }, enumerable: true });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), eje = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let quieto = false;
  function aplicar(t) {
    for (const a of arboles.concat(plantas)) if ("viento" in a) { a.viento = api.viento; a.direccionViento = api.direccionViento; }
    if (portillo) portillo.rotation.y = clamp(api.portillo, 0, 110) * G;
    if (bandera) bandera.rotation.x = -clamp(api.bandera, 0, 1) * 90 * G;
    if (!pasto) return;
    const v = clamp(api.viento, 0, 2);
    if (v === 0 && quieto) return;
    quieto = v === 0;
    const A = api.direccionViento * G - g.rotation.y, dx = Math.sin(A), dz = Math.cos(A);
    eje.set(dz, 0, -dx);
    for (let i = 0; i < basePasto.length; i++) {
      const b = basePasto[i], tt = t - (b.x * dx + b.z * dz) / 5;
      const ang = v * (0.55 + 0.45 * Math.sin(tt * 0.9 + 1.3)) * 16 * (0.5 + Math.sin(tt * 4.1 + b.fase) * 0.6) * G;
      q.setFromAxisAngle(eje, ang); qy.setFromAxisAngle(up, b.giro); q.multiply(qy);
      pasto.setMatrixAt(i, m4.compose(p3.set(b.x, hC - 0.005, b.z), q, s3.set(b.esc, b.alto, b.esc)));
    }
    pasto.instanceMatrix.needsUpdate = true;
  }
  aplicar(0);
  K.alCuadro(aplicar);
  api.abrirPortillo = (grados) => { api.portillo = grados === undefined ? 70 : grados; aplicar(0); return api; };
  api.medidas = { ancho: W, fondo: F, puerta, portillo: { dentro: [xGate, -1.0], fuera: [xGate, 0.8] }, buzon: pBuzon,
    garaje: gar ? { centro: gar.centro, rumbo: 180, entrada: [gar.gx, 6], ancho: gar.ancho, alto: gar.alto, frente: gar.frenteZ } : null,
    casa: { x: cx, z: cz }, frente: W,
    acceso: { peatonal: { x: xGate, ancho: wGate }, vehicular: gar && op.entrada !== false ? { x: gar.gx, ancho: 3.0 } : null } };
  api.aMundo = (p) => { const v = new THREE.Vector3(p[0], 0, p[1]).applyAxisAngle(up, g.rotation.y).add(g.position); return [v.x, v.z]; };
  api.casa = casa; api.arboles = arboles; api.plantas = plantas;
  api.grupo = g;
  return api;
});
