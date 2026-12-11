/* BIBLIOTECA · arbol — árbol de exterior: frondoso, conífera, palmera, arbolito de vereda y arbusto.
 * Origen en la base del tronco, en el suelo; frente +z (da igual salvo en la palmera, que se inclina hacia su
 * semilla). Solo usa V (vm-3d.js). Barato: 2–3 mallas por ejemplar (madera, follaje y, en «joven», alcorque),
 * con color por vértice; `detalle: "bajo"` para decenas de árboles de fondo.
 *
 * const a = VMBiblioteca.crear("arbol", {en: V, especie: "frondoso", estacion: "otono", semilla: 4}).api;
 * Parámetros: especie (frondoso|conifera|palmera|joven|arbusto) · altura (m; null = típica de la especie:
 *   6,5 / 8 / 7,5 / 3,6 / 1,3) · copa (ancho de copa en m; null = según especie y altura) · densidad (0…1,
 *   cuántas masas de follaje) · estacion (primavera|verano|otono|invierno: en invierno frondoso y joven quedan
 *   sin hojas; conífera, palmera y arbusto son perennes) · flores (null = sí en primavera) · nieve (null = sí en
 *   invierno: copos sobre conífera y arbusto) · follaje (color: índice de la lista de la estación, nombre de
 *   paleta o "#hex") · tronco (color) · semilla (cada ejemplar distinto) · detalle ("alto"|"bajo") · viento
 *   (0…1 al empezar; 0,3 = brisa) · direccionViento (° hacia donde sopla; 0 = +z) · tutor y alcorque (joven:
 *   estacas y cuadro de tierra; null = sí) · sombra (sombra de contacto, 0.35).
 * Colores: listas `follaje` ({primavera, verano, otono, invierno}), `conifera`, `tronco`, `flores` y `tierra`
 *   de la paleta del tema si existen; si no, unas por defecto (oscurecidas en temas planos/nocturnos).
 * api (ANIMABLE con GSAP; se aplica en cada cuadro, función de t: VM.tl.to(a, {viento: 1, duration: 2}, t)):
 *   viento (0 = quieto, 0,3 brisa, 1 ventarrón; balanceo determinista con ráfagas que viajan en la dirección
 *   del viento: árboles vecinos se mueven con desfase) · direccionViento (°) · hojas (0…1: escala del follaje;
 *   0 = sin hojas, sirve para «crecer» o deshojar; las ramas solo se ven completas en invierno)
 *   medidas {altura, copa: {y, radio, alto}, tronco (radio en la base)} · partes {madera, follaje, copa (pivote
 *   de la copa en lo alto del tronco), inclinacion (pivote en la base), alcorque} · prototipo() → {partes: [{rol,
 *   geo, mat}], alto, radio, copa, viento: {ampT, ampC, frec}}: geometrías en reposo para instanciar cientos de
 *   ejemplares (InstancedMesh) con el mismo viento en el shader (lo usa bioma).
 */
VMBiblioteca.definir("arbol", /*META*/{
  "id": "arbol",
  "nombre": "Árbol",
  "categoria": "naturaleza",
  "etiquetas": ["arbol", "arboles", "parque", "bosque", "jardin", "vereda", "calle", "pino", "conifera", "abeto", "palmera", "palma", "arbusto", "planta", "otono", "invierno", "primavera", "cerezo", "naturaleza", "exterior", "viento"],
  "descripcion": "Árbol de maqueta con copa de masas redondeadas sostenida por tronco y ramas: frondoso, conífera, palmera, arbolito de vereda con tutor y arbusto; color por estación, ejemplares distintos por semilla y balanceo con viento.",
  "dimensiones": {"alto": 6.5, "ancho": 4.9, "fondo": 4.9, "nota": "frondoso; conífera 8 × 3,4; palmera 7,5 × 5,6; joven 3,6 × 1,8; arbusto 1,3 × 1,75"},
  "apoyo": "base del tronco en el suelo; frente +z",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "especie": {"defecto": "frondoso", "tipo": "texto", "opciones": ["frondoso", "conifera", "palmera", "joven", "arbusto"]},
    "altura": {"defecto": null, "tipo": "numero", "doc": "metros; null = típica de la especie"},
    "copa": {"defecto": null, "tipo": "numero", "doc": "ancho de la copa en metros"},
    "densidad": {"defecto": 0.7, "tipo": "numero 0-1"},
    "estacion": {"defecto": "verano", "tipo": "texto", "opciones": ["primavera", "verano", "otono", "invierno"]},
    "flores": {"defecto": null, "tipo": "booleano", "doc": "null = sí en primavera"},
    "nieve": {"defecto": null, "tipo": "booleano", "doc": "null = sí en invierno (conífera y arbusto)"},
    "follaje": {"defecto": null, "tipo": "indice|color", "doc": "índice de la lista de la estación, nombre de paleta o #hex"},
    "tronco": {"defecto": null, "tipo": "indice|color"},
    "semilla": {"defecto": 1, "tipo": "numero"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "viento": {"defecto": 0.3, "tipo": "numero 0-1"},
    "direccionViento": {"defecto": 0, "tipo": "numero", "doc": "grados hacia donde sopla; 0 = +z"},
    "tutor": {"defecto": null, "tipo": "booleano", "doc": "joven: estacas"},
    "alcorque": {"defecto": null, "tipo": "booleano", "doc": "joven: cuadro de tierra con borde"},
    "sombra": {"defecto": 0.35, "tipo": "numero"}
  },
  "variantes": ["frondoso", "conifera", "palmera", "joven", "arbusto"],
  "presets": {
    "parque": {"especie": "frondoso", "estacion": "verano"},
    "cerezo": {"especie": "frondoso", "estacion": "primavera", "altura": 5, "flores": true},
    "otono": {"especie": "frondoso", "estacion": "otono"},
    "pelado": {"especie": "frondoso", "estacion": "invierno"},
    "pino": {"especie": "conifera"},
    "abeto_nevado": {"especie": "conifera", "estacion": "invierno"},
    "palma": {"especie": "palmera"},
    "vereda": {"especie": "joven"},
    "arbusto": {"especie": "arbusto"},
    "fondo": {"especie": "frondoso", "detalle": "bajo", "sombra": 0}
  },
  "animaciones": ["viento", "direccionViento", "hojas"],
  "muestras": [
    {"titulo": "frondoso · verano", "opciones": {"especie": "frondoso", "semilla": 3}, "vista": {"az": 30, "el": 10, "dist": 17}},
    {"titulo": "frondoso · primavera", "opciones": {"especie": "frondoso", "estacion": "primavera", "semilla": 8, "altura": 5.2}, "vista": {"az": 30, "el": 10, "dist": 17}},
    {"titulo": "frondoso · otoño", "opciones": {"especie": "frondoso", "estacion": "otono", "semilla": 5}, "vista": {"az": 30, "el": 10, "dist": 17}},
    {"titulo": "frondoso · invierno", "opciones": {"especie": "frondoso", "estacion": "invierno", "semilla": 3}, "vista": {"az": 30, "el": 10, "dist": 17}},
    {"titulo": "conífera · invierno", "opciones": {"especie": "conifera", "estacion": "invierno", "semilla": 2}, "vista": {"az": 30, "el": 10, "dist": 19}},
    {"titulo": "palmera · viento", "opciones": {"especie": "palmera", "semilla": 4, "viento": 1}, "vista": {"az": 30, "el": 10, "dist": 17}},
    {"titulo": "joven (vereda)", "opciones": {"especie": "joven", "semilla": 6}, "vista": {"az": 30, "el": 14}},
    {"titulo": "arbusto · primavera", "opciones": {"especie": "arbusto", "estacion": "primavera", "semilla": 9}, "vista": {"az": 30, "el": 18}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G, T = K.tema;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const ESP = ["frondoso", "conifera", "palmera", "joven", "arbusto"];
  const esp = ESP.includes(op.especie) ? op.especie : "frondoso";
  if (esp !== op.especie) console.warn(`[arbol] especie «${op.especie}» desconocida; se usa frondoso`);
  const est = ["primavera", "verano", "otono", "invierno"].includes(op.estacion) ? op.estacion : "verano";
  const bajo = op.detalle === "bajo";
  const semilla = (op.semilla | 0) || 1;
  const R = K.aleatorio(semilla * 7919 + ESP.indexOf(esp) * 131 + 17);
  const entre = (a, b) => a + (b - a) * R();
  const dens = clamp(op.densidad === undefined || op.densidad === null ? 0.7 : op.densidad, 0, 1);
  const H = op.altura || { frondoso: 6.5, conifera: 8, palmera: 7.5, joven: 3.6, arbusto: 1.3 }[esp] * (0.92 + 0.16 * R());
  const Wc = op.copa || { frondoso: H * 0.75, conifera: H * 0.42, palmera: H * 0.85, joven: Math.min(2.2, H * 0.5), arbusto: H * 1.35 }[esp];
  const deshojado = est === "invierno" && (esp === "frondoso" || esp === "joven");
  const flores = op.flores === null || op.flores === undefined ? est === "primavera" && esp !== "conifera" && esp !== "palmera" : !!op.flores;
  const nieve = op.nieve === null || op.nieve === undefined ? est === "invierno" && (esp === "conifera" || esp === "arbusto") : !!op.nieve;

  // ------------------------------------------------------------------ colores (tema → listas; si faltan, locales)
  const plano = T.plano || /nocturno/.test(T.nombre || "");
  const LOCAL = {
    follaje: { primavera: ["#8cc653", "#74b648", "#a3d465", "#69a944"], verano: ["#5aaa4c", "#4a9a45", "#68b655", "#3f8b40"],
      otono: ["#e2902f", "#d3642b", "#e9b93c", "#bd4a2a", "#c97a2a"], invierno: ["#4f7350", "#5a7d55"] },
    conifera: ["#2f6d4b", "#3a7b52", "#2a6143", "#40845a"],
    tronco: ["#6f4e35", "#5a4030", "#a08c74", "#3e3026", "#b39a74"],
    flores: ["#f7b9cf", "#f39dbd", "#fbd6e3"],
    tierra: ["#4a3628", "#5b4331"],
  };
  const oscuro = K.color("oscuro");
  function local(hex) {
    const c = new THREE.Color(hex);
    if (plano) { const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s * 0.62, hsl.l * 0.72); c.lerp(oscuro, 0.18); }
    return c;
  }
  function lista(nombre, sub) {
    let l = T.paleta[nombre];
    if (l && sub && !Array.isArray(l)) l = l[sub];
    if (Array.isArray(l) && l.length) return l.map((x) => new THREE.Color(x));
    l = sub ? LOCAL[nombre][sub] : LOCAL[nombre];
    return l.map(local);
  }
  const elegir = (param, l, def) => (param === null || param === undefined ? l[def % l.length].clone()
    : typeof param === "number" && Number.isInteger(param) ? l[param % l.length].clone() : K.color(param));
  const lFol = esp === "conifera" ? lista("conifera") : lista("follaje", esp === "arbusto" && est === "invierno" ? "invierno" : est);
  const cFol = elegir(op.follaje, lFol, Math.floor(R() * lFol.length));
  const cFol2 = lFol[(lFol.indexOf(lFol.find((c) => c.equals(cFol))) + 1 + Math.floor(R() * (lFol.length - 1))) % lFol.length] || cFol.clone().multiplyScalar(0.85);
  const lTr = lista("tronco");
  const cTronco = elegir(op.tronco, lTr, esp === "palmera" ? 2 : esp === "conifera" ? 1 : 0);
  if (deshojado && (op.tronco === null || op.tronco === undefined)) cTronco.lerp(lTr[2 % lTr.length], 0.35);
  const cFlor = lista("flores")[Math.floor(R() * 3)];
  const cNieve = K.color("claro");
  const lTierra = lista("tierra");

  // ------------------------------------------------------------------ geometría
  const UP = new THREE.Vector3(0, 1, 0), UNO = new THREE.Vector3(1, 1, 1);
  const seg = (n) => K.segmentos(bajo ? Math.max(4, Math.round(n * 0.45)) : n);
  function soldar(geo) {          // normales suaves en vértices repetidos (costuras de esferas y tornos)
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
  function pintar(geo, f) {       // color por vértice: f(p, n) → THREE.Color, o un color fijo
    const p = geo.attributes.position, n = geo.attributes.normal, c = new Float32Array(p.count * 3);
    const P = new THREE.Vector3(), N = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const col = typeof f === "function" ? f(P.fromBufferAttribute(p, i), N.fromBufferAttribute(n, i)) : f;
      c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return geo;
  }
  function fusionar(partes) {     // [{geo, m}] → una geometría (posición, normal, color)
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
  const mat4 = (pos, q, s) => new THREE.Matrix4().compose(pos, q || new THREE.Quaternion(), s || UNO);
  // masa de follaje: esfera deformada con ondas suaves (función de la posición: sin costuras), base algo plana
  function bola(r, semillaB, aplastar) {
    const rr = K.aleatorio(semillaB);
    const geo = new THREE.SphereGeometry(r, seg(18), Math.max(3, seg(13)));
    const ondas = [0, 1, 2].map((k) => ({ d: new THREE.Vector3(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(), f: (2.2 + rr() * 1.6) * (1 + k * 0.9) / r, a: r * 0.11 / (1 + k * 1.3), fase: rr() * 6.2832 }));
    const p = geo.attributes.position, v = new THREE.Vector3(), nn = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); nn.copy(v).normalize();
      let d = 0; for (const w of ondas) d += w.a * Math.sin(w.d.dot(v) * w.f + w.fase);
      v.addScaledVector(nn, d);
      if (v.y < 0) v.y *= aplastar === undefined ? 0.8 : aplastar;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals(); soldar(geo);
    return geo;
  }
  function rama(a, b, ra, rb, lados) {     // tronco cónico de a a b (empieza algo dentro del padre)
    const d = b.clone().sub(a), L = d.length(); d.normalize();
    const a2 = a.clone().addScaledVector(d, -ra * 0.6);
    const geo = new THREE.CylinderGeometry(rb, ra, L + ra * 0.6, lados || seg(8), 1, false);
    return { geo, m: mat4(a2.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d)) };
  }
  // ruido suave para manchas de color (flores, otoño, nieve)
  const fr = [0, 1, 2].map(() => ({ d: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), f: 7 + R() * 5, fase: R() * 6.28 }));
  const ruido = (p, esc) => fr.reduce((s, w) => s + Math.sin(w.d.dot(p) * w.f * (esc || 1) + w.fase), 0) / 3;

  const madera = [], follaje = [], suelo = [];
  const g = new THREE.Group(); g.name = "arbol";
  const inclin = new THREE.Group(); g.add(inclin);
  const copa = new THREE.Group(); inclin.add(copa);
  const tmp = new THREE.Color();
  // color de una masa de follaje: mezcla de dos tonos de la lista, más oscuro abajo, flores o nieve encima
  function colorFollaje(base, alt, centro) {
    return (p, n) => {
      const w = new THREE.Vector3().copy(p).add(centro);
      const k = 0.5 + 0.5 * ruido(w, 0.35);
      tmp.copy(base).lerp(alt, k * (est === "otono" ? 0.9 : 0.45));
      tmp.multiplyScalar(0.78 + 0.27 * clamp(n.y * 0.5 + 0.5, 0, 1));
      if (flores && n.y > -0.4) { const f = 0.5 * ruido(w, 4.2) + 0.5 * Math.sin(w.x * 23.1 + w.y * 17.3 + w.z * 19.7); if (f > 0.42) tmp.lerp(cFlor, clamp((f - 0.42) * 5, 0, 0.95)); }
      if (nieve && n.y > 0.55 && ruido(w, 1.2) > -0.2) tmp.lerp(cNieve, clamp((n.y - 0.55) * 3, 0, 0.9));
      return tmp;
    };
  }
  function masa(c, r, aplastar) {           // añade una masa de follaje en c (coordenadas de la copa)
    const geo = bola(r, Math.floor(R() * 1e6), aplastar);
    const k = R(), base = cFol.clone().lerp(cFol2, k * 0.6).multiplyScalar(0.92 + 0.14 * R());
    pintar(geo, colorFollaje(base, cFol2, c));
    follaje.push({ geo, m: mat4(c) });
  }

  let yCopa = 0, rCopa = 0, altoCopa = 0, r0 = 0.1;
  const pivote = new THREE.Vector3();
  const lenoCol = (k) => cTronco.clone().multiplyScalar(k);

  if (esp === "frondoso" || esp === "joven") {
    const joven = esp === "joven";
    const rx = Wc / 2;
    const ry = joven ? Math.min(rx * 1.15, (H - 1.95) / 2) : (H - H * 0.34) / 2 * 0.98;
    const yc = H - ry, yBase = yc - ry;
    r0 = joven ? 0.05 + H * 0.004 : 0.04 + H * 0.024;
    const yT = joven ? yc + ry * 0.2 : yBase + ry * 0.45;
    // tronco con base ensanchada (torno)
    const prof = [];
    for (let i = 0; i <= 8; i++) {
      const y = yT * i / 8;
      prof.push(new THREE.Vector2(r0 * (1 - 0.42 * y / yT) + r0 * 0.55 * Math.exp(-y / (0.12 + r0 * 1.2)), y));
    }
    prof.push(new THREE.Vector2(0.001, yT + r0 * 0.2));
    const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 0.06, 0, (R() - 0.5) * 0.06));
    const gT = new THREE.LatheGeometry(prof, seg(12)); gT.computeVertexNormals(); soldar(gT);
    pintar(gT, (p) => tmp.copy(cTronco).multiplyScalar(0.86 + 0.2 * (0.5 + 0.5 * Math.sin(p.y * 9 + Math.atan2(p.x, p.z) * 3))));
    madera.push({ geo: gT, m: mat4(new THREE.Vector3(), lean) });
    const top = new THREE.Vector3(0, yT, 0).applyQuaternion(lean);
    pivote.copy(top);
    // ramas: primarias desde lo alto del tronco hacia la copa; secundarias hasta cerca del borde
    const nP = joven ? 3 : 3 + Math.floor(R() * 2) + (bajo ? 0 : 1);
    const puntas = [];
    const rp = r0 * (deshojado ? 0.72 : 0.62), enCopa = (x, y, z) => new THREE.Vector3(x, y, z);
    const a0 = R() * 6.2832;
    for (let i = 0; i < nP; i++) {
      const th = a0 + i * 6.2832 / nP + (R() - 0.5) * 0.7;
      const yo = joven ? yT * (0.82 + 0.15 * R()) : yBase * (0.95 + 0.1 * R()) + (yT - yBase) * R() * 0.8;
      const o = new THREE.Vector3(0, yo, 0).applyQuaternion(lean);
      const fx = joven ? 0.55 : 0.62;
      const e = enCopa(Math.cos(th) * rx * fx, yc + ry * (R() * 0.5 - 0.12), Math.sin(th) * rx * fx);
      madera.push(rama(o, e, rp, rp * 0.5));
      puntas.push({ p: e, peso: 1 });
      const nS = deshojado ? (bajo ? 2 : 4) : bajo || joven ? 1 : 2;
      for (let j = 0; j < nS; j++) {
        const s = o.clone().lerp(e, 0.5 + 0.3 * R());
        const th2 = th + (j - (nS - 1) / 2) * 0.75 + (R() - 0.5) * 0.4;
        const f2 = 0.78 + 0.12 * R();
        const e2 = enCopa(Math.cos(th2) * rx * f2, yc + ry * (R() * 0.8 - 0.25), Math.sin(th2) * rx * f2);
        madera.push(rama(s, e2, rp * 0.5, rp * (deshojado ? 0.16 : 0.22)));
        puntas.push({ p: e2, peso: 0.8 });
        if (deshojado) for (let k = 0; k < (bajo ? 1 : 4); k++) {      // ramitas del invierno
          const b = s.clone().lerp(e2, 0.45 + 0.5 * R());
          const dir = e2.clone().sub(s).normalize();
          dir.x += (R() - 0.5) * 1.2; dir.z += (R() - 0.5) * 1.2; dir.y += 0.5 + R() * 0.6; dir.normalize();
          madera.push(rama(b, b.clone().addScaledVector(dir, rx * (0.25 + 0.25 * R())), rp * 0.16, rp * 0.05, 5));
        }
      }
    }
    // guía central
    const guia = new THREE.Vector3(0, yc + ry * 0.55, 0);
    madera.push(rama(top, guia, r0 * 0.6, r0 * 0.25));
    puntas.push({ p: guia, peso: 0.9 });
    for (const m of madera) pintar(m.geo, (p) => tmp.copy(cTronco).multiplyScalar(0.92 + 0.1 * Math.sin(p.y * 7)));
    if (!deshojado) {
      // núcleo y masas en las puntas de las ramas (la copa se apoya en ellas)
      masa(new THREE.Vector3(0, yc - ry * 0.05, 0).sub(pivote), Math.min(rx, ry) * 0.68);
      for (const q of puntas) {
        const rb = rx * (joven ? 0.5 : 0.36 + 0.12 * R()) * (0.78 + 0.32 * dens) * q.peso;
        const c = q.p.clone();
        // que la masa no se salga del contorno de la copa
        const rel = c.clone().sub(new THREE.Vector3(0, yc, 0)), lim = 1.04 - rb / Math.max(rx, ry);
        const dn = Math.hypot(rel.x / rx, rel.y / ry, rel.z / rx);
        if (dn > lim) rel.multiplyScalar(lim / dn);
        masa(rel.add(new THREE.Vector3(0, yc, 0)).sub(pivote), rb);
      }
      if (!bajo) for (let i = 0; i < Math.round(dens * (joven ? 2 : 5)); i++) {      // relleno
        const th = R() * 6.2832, ph = (R() * 0.9 - 0.2);
        const rb = rx * (0.3 + 0.1 * R());
        const c = new THREE.Vector3(Math.cos(th) * Math.cos(ph) * (rx - rb) * 0.95, yc + Math.sin(ph) * (ry - rb) * 0.95, Math.sin(th) * Math.cos(ph) * (rx - rb) * 0.95);
        masa(c.sub(pivote), rb);
      }
    }
    yCopa = yc; rCopa = rx; altoCopa = 2 * ry;
    if (joven) {
      const tutor = op.tutor === null || op.tutor === undefined ? true : !!op.tutor;
      const alcorque = op.alcorque === null || op.alcorque === undefined ? true : !!op.alcorque;
      if (tutor) {
        const cE = lTr[4 % lTr.length] || cTronco;
        for (const s of [1, -1]) {
          const e = new THREE.CylinderGeometry(0.025, 0.03, 1.75, seg(6)); pintar(e, cE);
          madera.push({ geo: e, m: mat4(new THREE.Vector3(s * 0.3, 0.875, 0)) });
          const at = new THREE.BoxGeometry(0.3 - r0, 0.035, 0.02); at.computeVertexNormals(); pintar(at, cE.clone().multiplyScalar(0.8));
          madera.push({ geo: at, m: mat4(new THREE.Vector3(s * (0.3 + r0) / 2, 1.25, 0)) });
        }
      }
      if (alcorque) {
        const L = 1.2, b = 0.08, h = 0.07, cB = K.color("neutro").lerp(K.color("claro"), 0.15);
        for (const [x, z, w, d] of [[0, L / 2 - b / 2, L, b], [0, -L / 2 + b / 2, L, b], [L / 2 - b / 2, 0, b, L - 2 * b], [-L / 2 + b / 2, 0, b, L - 2 * b]]) {
          const geo = V.caja(w, h, d, { radio: 0.02 }).geometry.clone(); pintar(geo, cB);
          suelo.push({ geo, m: mat4(new THREE.Vector3(x, h / 2, z)) });
        }
        const tierra = V.caja(L - 2 * b + 0.01, 0.035, L - 2 * b + 0.01, { radio: 0.012 }).geometry.clone();
        pintar(tierra, (p) => tmp.copy(lTierra[0]).lerp(lTierra[1 % lTierra.length], 0.5 + 0.5 * ruido(p, 2.5)));
        suelo.push({ geo: tierra, m: mat4(new THREE.Vector3(0, 0.0175, 0)) });
      }
    }
  } else if (esp === "conifera") {
    const rx = Wc / 2;
    r0 = 0.05 + H * 0.017;
    const yb = H * (bajo ? 0.16 : 0.12);
    const gT = new THREE.CylinderGeometry(r0 * 0.35, r0, H * 0.93, seg(9), 1, false); pintar(gT, cTronco);
    madera.push({ geo: gT, m: mat4(new THREE.Vector3(0, H * 0.465, 0)) });
    const fl = new THREE.CylinderGeometry(r0, r0 * 1.7, 0.25, seg(9), 1, true); pintar(fl, cTronco);
    madera.push({ geo: fl, m: mat4(new THREE.Vector3(0, 0.125, 0)) });
    pivote.set(0, yb, 0);
    const n = bajo ? 3 : 5 + Math.round(dens * 2);
    const paso = (H - yb) / (n + 0.6);
    for (let i = 0; i < n; i++) {
      const y = yb + i * paso, h = (H - y) * (i === n - 1 ? 1 : Math.min(1, 2.1 * paso / (H - y)));
      const Rr = rx * (1 - i / n * 0.78) * (0.95 + 0.1 * R());
      const pts = [[0.001, 0.22], [0.38, 0.1], [0.82, 0.0], [1.0, -0.03], [0.97, 0.05], [0.62, 0.36], [0.3, 0.7], [0.001, 1]];
      const geo = new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a * Rr, b * h)), seg(18));
      const p = geo.attributes.position, v = new THREE.Vector3(), k = 6 + Math.floor(R() * 3), fase = R() * 6.28;
      for (let j = 0; j < p.count; j++) {
        v.fromBufferAttribute(p, j);
        const r = Math.hypot(v.x, v.z), th = Math.atan2(v.z, v.x), q = Math.pow(r / Rr, 2);
        const f = 1 + 0.11 * Math.sin(k * th + fase) * q;
        p.setXYZ(j, v.x * f, v.y - 0.05 * h * q * (0.5 + 0.5 * Math.sin(k * th + fase + 1.3)), v.z * f);
      }
      geo.computeVertexNormals(); soldar(geo);
      const c0 = cFol.clone().lerp(cFol2, R() * 0.5);
      const cen = new THREE.Vector3(0, y, 0);
      pintar(geo, (pp, nn) => {
        tmp.copy(c0).multiplyScalar(0.7 + 0.35 * clamp(nn.y * 0.5 + 0.5, 0, 1) + 0.06 * ruido(pp.clone().add(cen), 0.6));
        if (nieve) { const rr = Math.hypot(pp.x, pp.z) / Rr; const q = ruido(pp.clone().add(cen), 1.4); if (nn.y > 0.38 && rr > 0.12 + 0.25 * q && rr < 0.985) tmp.lerp(cNieve, clamp((nn.y - 0.38) * 3.5, 0, 0.9)); }
        return tmp;
      });
      follaje.push({ geo, m: mat4(new THREE.Vector3(0, y - yb, 0)) });
    }
    yCopa = (yb + H) / 2; rCopa = rx; altoCopa = H - yb;
  } else if (esp === "palmera") {
    r0 = 0.13 + H * 0.008;
    const az = R() * 6.2832, lean = H * (0.08 + 0.1 * R());
    const P0 = new THREE.Vector3(0, 0, 0), P1 = new THREE.Vector3(Math.cos(az) * lean * 0.15, H * 0.5, Math.sin(az) * lean * 0.15), P2 = new THREE.Vector3(Math.cos(az) * lean, H * 0.94, Math.sin(az) * lean);
    const curva = new THREE.QuadraticBezierCurve3(P0, P1, P2);
    const n = bajo ? 7 : 13;
    for (let i = 0; i < n; i++) {
      const a = curva.getPoint(i / n), b = curva.getPoint((i + 1) / n);
      const ra = r0 * (1 - 0.3 * i / n), rb = r0 * (1 - 0.3 * (i + 1) / n);
      const r = rama(a, b, ra, rb * 1.12, seg(10));
      pintar(r.geo, (p) => tmp.copy(cTronco).multiplyScalar(0.8 + 0.25 * clamp((p.y + 0.3) * 1.5, 0, 1)));
      madera.push(r);
    }
    const base = new THREE.CylinderGeometry(r0 * 1.05, r0 * 1.6, 0.35, seg(10), 1, true); pintar(base, lenoCol(0.85));
    madera.push({ geo: base, m: mat4(new THREE.Vector3(0, 0.175, 0)) });
    pivote.copy(P2);
    const bulbo = bola(r0 * 1.25, Math.floor(R() * 1e6), 1); pintar(bulbo, cFol.clone().multiplyScalar(0.55));
    follaje.push({ geo: bulbo, m: mat4(new THREE.Vector3(0, r0 * 0.4, 0)) });
    const cCoco = (lTr[3] || cTronco).clone();
    for (let i = 0; i < (bajo ? 2 : 4); i++) {
      const th = i * 1.7 + R();
      const s = new THREE.SphereGeometry(0.1, seg(10), seg(7)); pintar(s, cCoco);
      madera.push({ geo: s, m: mat4(P2.clone().add(new THREE.Vector3(Math.cos(th) * r0 * 1.15, -0.12 - R() * 0.1, Math.sin(th) * r0 * 1.15))) });
    }
    // hojas pinnadas: arco que sube y cae, con pliegue central y borde dentado
    const nh = bajo ? 7 : 10;
    for (let i = 0; i < nh; i++) {
      const th = i * 6.2832 / nh + (R() - 0.5) * 0.4;
      const subir = i % 3 === 0 ? 0.75 : 0.35 + R() * 0.35;
      const Lf = Wc / 2 * (0.85 + 0.25 * R()) * (subir > 0.6 ? 0.8 : 1);
      const N = bajo ? 8 : 16, Wf = Lf * 0.17;
      const dir = new THREE.Vector3(Math.cos(th), 0, Math.sin(th)), lat = new THREE.Vector3(-dir.z, 0, dir.x);
      const pos = [], col = [];
      const spine = [], ancho = [];
      for (let k = 0; k <= N; k++) {
        const s = k / N;
        spine.push(dir.clone().multiplyScalar(Lf * s * (1 - 0.18 * s)).add(new THREE.Vector3(0, Lf * (subir * s - (0.95 + 0.3 * R() * 0) * s * s * 0.9), 0)).add(new THREE.Vector3(0, r0 * 0.5, 0)));
        const dente = bajo ? 1 : (k % 2 ? 1 : 0.62);
        ancho.push(Wf * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.05 + 0.03)), 0.6) * dente);
      }
      const cH = cFol.clone().lerp(cFol2, R() * 0.5);
      const push = (v, c) => { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); };
      for (let k = 0; k < N; k++) {
        const a = spine[k], b = spine[k + 1];
        for (const sgn of [1, -1]) {
          const ea = a.clone().addScaledVector(lat, sgn * ancho[k]).add(new THREE.Vector3(0, -ancho[k] * 0.35, 0));
          const eb = b.clone().addScaledVector(lat, sgn * ancho[k + 1]).add(new THREE.Vector3(0, -ancho[k + 1] * 0.35, 0));
          const cc = cH.clone().multiplyScalar(0.85 + 0.15 * (k / N)), ce = cH.clone().multiplyScalar(0.7);
          if (sgn > 0) { push(a, cc); push(ea, ce); push(eb, ce); push(a, cc); push(eb, ce); push(b, cc); }
          else { push(a, cc); push(eb, ce); push(ea, ce); push(a, cc); push(b, cc); push(eb, ce); }
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      geo.computeVertexNormals();
      follaje.push({ geo });
    }
    yCopa = P2.y; rCopa = Wc / 2; altoCopa = Wc * 0.3;
  } else {   // arbusto
    const rx = Wc / 2;
    r0 = 0.03;
    const nB = bajo ? 4 : 5 + Math.round(dens * 4);
    const rc = Math.min(H * 0.55, rx * 0.7);
    masa(new THREE.Vector3(0, H - rc * 1.0, 0), rc, 0.85);
    for (let i = 0; i < nB; i++) {
      const th = i * 6.2832 / nB + (R() - 0.5) * 0.6;
      const rb = rx * (0.36 + 0.14 * R()) * (0.8 + 0.25 * dens);
      const d = rx - rb * 0.95;
      masa(new THREE.Vector3(Math.cos(th) * d, rb * 0.82 + R() * 0.08 * H, Math.sin(th) * d), rb, 0.82);
    }
    for (let i = 0; i < 3; i++) { const th = i * 2.1; const r = rama(new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(th) * rx * 0.35, H * 0.5, Math.sin(th) * rx * 0.35), 0.03, 0.015, 5); pintar(r.geo, cTronco); madera.push(r); }
    yCopa = H * 0.5; rCopa = rx; altoCopa = H;
  }

  // ------------------------------------------------------------------ mallas
  const mMadera = K.mat("madera", "#ffffff", { vertexColors: true, roughness: 0.85, clearcoat: 0 });
  const mFol = K.mat("mate", "#ffffff", { vertexColors: true, roughness: 0.78, side: esp === "palmera" ? THREE.DoubleSide : THREE.FrontSide });
  let mallaMadera = null, mallaFollaje = null, mallaSuelo = null;
  if (madera.length) { mallaMadera = K.malla(fusionar(madera), mMadera); inclin.add(mallaMadera); }
  copa.position.copy(pivote);
  if (follaje.length) { mallaFollaje = K.malla(fusionar(follaje), mFol); copa.add(mallaFollaje); }
  if (suelo.length) { mallaSuelo = K.malla(fusionar(suelo), K.mat("mate", "#ffffff", { vertexColors: true, roughness: 0.9 }), false); g.add(mallaSuelo); }
  if (op.sombra) {
    const sc = V.sombraContacto({ ancho: rCopa * 2.3, fondo: rCopa * 2.3, opacidad: op.sombra });
    sc.parent.remove(sc); sc.position.set(0, 0.004, 0); g.add(sc);
  }

  // ------------------------------------------------------------------ viento (función de t, sin acumular)
  const api = { viento: op.viento === undefined || op.viento === null ? 0.3 : op.viento, direccionViento: op.direccionViento || 0, hojas: 1 };
  const f0 = { frondoso: 0.32, conifera: 0.28, palmera: 0.24, joven: 0.5, arbusto: 0.7 }[esp] * Math.sqrt(6.5 / Math.max(1, H)) * (0.9 + 0.2 * R());
  const w = 6.2832 * f0, fa = [R() * 6.28, R() * 6.28, R() * 6.28, R() * 6.28];
  const ampT = { frondoso: 1.1, conifera: 1.3, palmera: 1.6, joven: 2.0, arbusto: 2.4 }[esp];
  const ampC = { frondoso: 2.2, conifera: 1.2, palmera: 5.0, joven: 3.2, arbusto: 0 }[esp];
  const eje = new THREE.Vector3();
  K.alCuadro((t) => {
    const v = clamp(api.viento, 0, 2), A = api.direccionViento * G;
    const dirX = Math.sin(A), dirZ = Math.cos(A);
    const s = g.position.x * dirX + g.position.z * dirZ;              // la ráfaga avanza a ~6 m/s viento abajo
    const tt = t - s / 6;
    const osc = 0.55 * Math.sin(w * tt + fa[0]) + 0.3 * Math.sin(2.13 * w * tt + fa[1]) + 0.15 * Math.sin(4.7 * w * tt + fa[2]);
    const osc2 = 0.6 * Math.sin(w * tt - 0.6 + fa[0]) + 0.4 * Math.sin(2.9 * w * tt + fa[3]);
    const rafaga = 0.5 + 0.5 * Math.sin(6.2832 * 0.11 * tt + fa[3]);
    const amp = v * (0.5 + 0.5 * rafaga);
    const a = A - g.rotation.y, dx = Math.sin(a), dz = Math.cos(a);
    eje.set(dz, 0, -dx);
    inclin.quaternion.setFromAxisAngle(eje, ampT * amp * (0.55 + 0.6 * osc) * G);
    copa.quaternion.setFromAxisAngle(eje, ampC * amp * (0.45 + 0.8 * osc2) * G);
    if (esp === "palmera") copa.rotateY(Math.sin(w * 1.7 * tt + fa[2]) * 1.5 * amp * G);
    const h = clamp(api.hojas, 0, 1.2);
    copa.scale.setScalar(Math.max(1e-3, h));
    if (mallaFollaje) mallaFollaje.visible = h > 0.002;
  });
  api.medidas = { altura: H, copa: { y: yCopa, radio: rCopa, alto: altoCopa }, tronco: r0 };
  api.partes = { madera: mallaMadera, follaje: mallaFollaje, copa, inclinacion: inclin, alcorque: mallaSuelo };
  // Forma oficial de instanciar el árbol (bosques, biomas): geometrías en coordenadas del árbol (origen en la base del
  // tronco, en reposo, sin sombra de contacto), su material y los parámetros de su viento (grados y Hz, como arriba).
  api.prototipo = function () {
    const q1 = inclin.quaternion.clone(), q2 = copa.quaternion.clone(), s2 = copa.scale.clone();
    inclin.quaternion.identity(); copa.quaternion.identity(); copa.scale.setScalar(1);
    g.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), partes = [];
    for (const [rol, m] of [["madera", mallaMadera], ["follaje", mallaFollaje], ["suelo", mallaSuelo]]) {
      if (m) partes.push({ rol, geo: m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)), mat: m.material });
    }
    inclin.quaternion.copy(q1); copa.quaternion.copy(q2); copa.scale.copy(s2); g.updateMatrixWorld(true);
    return { partes, alto: H, radio: r0, copa: rCopa, viento: { ampT, ampC, frec: f0 } };
  };
  api.grupo = g;
  return api;
});
