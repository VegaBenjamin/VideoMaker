/* BIBLIOTECA · calle — tramo modular de calle: recto, cruce, T y curva de 90°, con calzada de asfalto (textura
 * procedural con UV en metros), líneas, bordillo, acera de baldosas, paso de peatones y tapas de alcantarilla.
 * Origen en la superficie de la calzada (y = 0), en el centro del tramo; el eje de la calle es z (+z = frente);
 * izquierda = +x. La acera queda a y = alturaAcera (0,15): ahí se apoyan personas, farolas y edificios.
 * Solo usa V (vm-3d.js).
 *
 * const c = VMBiblioteca.crear("calle", {en: V, tipo: "recto", carriles: 2, largo: 30, paso: true}).api;
 * Parámetros: tipo (recto|cruce|t|curva) · carriles (total) · anchoCarril (3,2) · acera (ancho, m) · largo (recto)
 *   · sentido ("doble" | "unico": todos hacia +z) · paso (recto: false | true = en z 0 | número = z del paso;
 *   cruce/t/curva: true pinta pasos en las bocas) · lineas · asfalto, colorAcera, colorBordillo (color; null =
 *   del tema) · mojado (0…1, asfalto más brillante) · semilla · detalle ("alto" con alcantarillas y sumideros;
 *   "bajo").
 * Encaje (medidas en api.medidas y en los metadatos): todos los tramos con iguales carriles, anchoCarril y acera
 *   miden ancho = carriles·anchoCarril + 2·acera. Recto: ancho × largo, bocas en ±z. Cruce: cuadrado ancho × ancho,
 *   bocas en ±x y ±z. T: bocas en -z, +z y +x (lado cerrado -x). Curva: bocas en -z y +x (gira a la izquierda
 *   para quien entra por -z). Se colocan con el centro de cada tramo separado por (largo_a + largo_b) / 2 y se
 *   giran en múltiplos de 90° (grupo.rotation.y).
 * api: medidas {ancho, largo, calzada, acera, carril, alturaAcera, bocas: [{pos: [x,z], dir: [dx,dz]}],
 *   carriles: [{x, sentido}] (centro de cada carril en el eje x del tramo; sentido +1 = hacia +z; tráfico por la
 *   derecha)} · puntosCarril(k, {invertir}) → [[x,z], …] del mundo siguiendo el carril k por el tramo (sirve para
 *   auto.recorrer) · aMundo([x,z]) → [x,z] del mundo · partes {asfalto, aceras, bordillos, lineas, pasos}.
 *   Nada animable (la calle no se mueve).
 */
VMBiblioteca.definir("calle", /*META*/{
  "id": "calle",
  "nombre": "Calle (tramo modular)",
  "categoria": "ciudad",
  "etiquetas": ["calle", "avenida", "carretera", "via", "cruce", "interseccion", "esquina", "curva", "asfalto", "acera", "vereda", "bordillo", "paso de peatones", "cebra", "ciudad", "trafico"],
  "descripcion": "Tramo de calle modular (recto, cruce, T, curva) con asfalto texturado, líneas, bordillo, acera de baldosas y paso de peatones; los tramos encajan por medidas.",
  "dimensiones": {"ancho": 12.4, "largo": 20, "alto": 0.16, "nota": "2 carriles de 3,2 m + aceras de 3 m; cruce, T y curva miden ancho × ancho"},
  "apoyo": "superficie de la calzada (y = 0), centro del tramo; eje de la calle en z; acera a y = 0,15",
  "encaje": {"ancho": "carriles * anchoCarril + 2 * acera", "recto": "ancho × largo, bocas en ±z", "cruce": "ancho × ancho, bocas ±x ±z", "t": "ancho × ancho, bocas -z +z +x", "curva": "ancho × ancho, bocas -z +x", "alturaAcera": 0.15},
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "tipo": {"defecto": "recto", "tipo": "texto", "opciones": ["recto", "cruce", "t", "curva"]},
    "carriles": {"defecto": 2, "tipo": "numero"},
    "anchoCarril": {"defecto": 3.2, "tipo": "numero"},
    "acera": {"defecto": 3, "tipo": "numero"},
    "largo": {"defecto": 20, "tipo": "numero"},
    "sentido": {"defecto": "doble", "tipo": "texto", "opciones": ["doble", "unico"]},
    "paso": {"defecto": false, "tipo": "booleano|numero"},
    "lineas": {"defecto": true, "tipo": "booleano"},
    "asfalto": {"defecto": null, "tipo": "color|null"},
    "colorAcera": {"defecto": null, "tipo": "color|null"},
    "colorBordillo": {"defecto": null, "tipo": "color|null"},
    "mojado": {"defecto": 0, "tipo": "numero 0-1"},
    "semilla": {"defecto": 1, "tipo": "numero"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]}
  },
  "variantes": ["recto", "cruce", "t", "curva"],
  "presets": {
    "avenida": {"tipo": "recto", "carriles": 4, "acera": 4, "largo": 40},
    "callejon": {"tipo": "recto", "carriles": 1, "sentido": "unico", "acera": 1.5, "anchoCarril": 3.5},
    "esquina": {"tipo": "cruce", "paso": true},
    "lluvia": {"mojado": 1}
  },
  "animaciones": [],
  "muestras": [
    {"titulo": "recto · paso", "opciones": {"tipo": "recto", "paso": true, "largo": 24}, "vista": {"az": 35, "el": 30}},
    {"titulo": "cruce", "opciones": {"tipo": "cruce", "paso": true}, "vista": {"az": 30, "el": 45}},
    {"titulo": "t", "opciones": {"tipo": "t", "paso": true}, "vista": {"az": 20, "el": 50}},
    {"titulo": "curva", "opciones": {"tipo": "curva"}, "vista": {"az": 200, "el": 45}},
    {"titulo": "avenida 4 carriles", "opciones": {"preset": "avenida", "paso": 8}, "vista": {"az": 25, "el": 22}},
    {"titulo": "cruce · cenital", "opciones": {"tipo": "cruce", "paso": true, "carriles": 4}, "vista": {"az": 0, "el": 88}},
    {"titulo": "acera · a ras", "opciones": {"tipo": "recto", "largo": 16, "mojado": 1}, "vista": {"az": 70, "el": 6, "dist": 9}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema;
  const tipo = ["recto", "cruce", "t", "curva"].includes(op.tipo) ? op.tipo : "recto";
  if (tipo !== op.tipo) console.warn(`[calle] tipo «${op.tipo}» desconocido; se usa recto`);
  const alto = op.detalle !== "bajo", sem = op.semilla | 0;
  const nC = Math.max(1, Math.round(op.carriles)), aC = op.anchoCarril || 3.2, a = Math.max(0.8, op.acera);
  const Wc = nC * aC, Wt = Wc + 2 * a, hA = 0.15, hB = 0.16, eB = 0.22;
  const L = tipo === "recto" ? op.largo : Wt;
  const mezcla = (x, y, u) => K.color(x).lerp(K.color(y), u);

  // ---------------------------------------------------------------- texturas (una por tema) y materiales
  const cache = T.__cache;
  const tex = (clave, crear) => cache.get(clave) || cache.set(clave, crear()).get(clave);
  const txAsf = tex("calle:asfalto", () => V.textura(512, 512, (c, w, h) => {
    const r = K.aleatorio(4242);
    c.fillStyle = "rgb(214,214,214)"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {                     // manchas amplias y suaves
      const x = r() * w, y = r() * h, rr = 30 + r() * 90, v = 190 + r() * 50;
      const gr = c.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${v},${v},${v},0.35)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
      c.fillStyle = gr; c.fillRect(x - rr, y - rr, 2 * rr, 2 * rr);
    }
    for (let i = 0; i < 9000; i++) { const v = 150 + r() * 105; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6); }
    c.strokeStyle = "rgba(120,120,120,0.35)"; c.lineWidth = 1.2;   // grietas finas
    for (let i = 0; i < 5; i++) { let x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; c.lineTo(x, y); } c.stroke(); }
  }, { repetir: [1, 1] }));
  const txBal = tex("calle:baldosa", () => V.textura(512, 512, (c, w, h) => {
    const r = K.aleatorio(777), n = 4, s = w / n;
    c.fillStyle = "rgb(178,178,178)"; c.fillRect(0, 0, w, h);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = 218 + r() * 22; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
      for (let i = 0; i < 60; i++) { const q = v - 12 - r() * 18; c.fillStyle = `rgb(${q},${q},${q})`; c.fillRect(x * s + 4 + r() * (s - 10), y * s + 4 + r() * (s - 10), 2, 2); }
    }
  }, { repetir: [1, 1] }));
  const moj = Math.min(1, Math.max(0, op.mojado || 0));
  const cAsf = op.asfalto ? K.color(op.asfalto) : mezcla("oscuro", "neutro", 0.22);
  const cAce = op.colorAcera ? K.color(op.colorAcera) : mezcla("claro", "neutro", 0.55);
  const cBor = op.colorBordillo ? K.color(op.colorBordillo) : mezcla("claro", "neutro", 0.2);
  const matCache = (clave, crear) => tex(clave + ":" + T.nombre, crear);
  const mAsf = matCache(`calle:m:asf:${cAsf.getHexString()}:${moj}`, () => K.mat("mate", cAsf, { map: txAsf, roughness: 0.92 - 0.62 * moj, metalness: 0.0 + 0.15 * moj, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, unico: true }));
  const mAce = matCache(`calle:m:ace:${cAce.getHexString()}`, () => K.mat("mate", cAce, { map: txBal, roughness: 0.85 - 0.4 * moj, unico: true }));
  const mBor = K.mat("plastico", cBor, { roughness: 0.7 });
  const linea = { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, roughness: 0.8 };
  const mBlanca = K.mat("mate", mezcla("claro", "neutro", 0.3), linea);
  const mAmarilla = K.mat("mate", mezcla("acento", "neutro", 0.15), linea);
  const mTapa = K.mat("metal", mezcla("oscuro", "neutro", 0.3), { roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });

  const g = new THREE.Group(); g.name = "calle-" + tipo;
  const partes = { aceras: [], bordillos: [], lineas: [], pasos: [] };
  const uvPlano = (geo, tile) => {                         // UV en metros (x, z) / tile
    const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[2 * i] = p.getX(i) / tile; uv[2 * i + 1] = -p.getZ(i) / tile; }
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return geo;
  };
  // losa extruida desde un polígono en el plano xz del tramo (puntos [[x,z],…]; agujeros opcionales)
  function losa(pts, h, m, tile, agujeros) {
    const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], -p[1])));
    for (const hh of agujeros || []) sh.holes.push(new THREE.Path(hh.map((p) => new THREE.Vector2(p[0], -p[1]))));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2); uvPlano(geo, tile || 2);
    const o = K.malla(geo, m, true); g.add(o); return o;
  }
  const arco = (cx, cz, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(t), cz + r * Math.sin(t)]; });
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const _o = new THREE.Object3D();
  function instancias(geo, m, lista) {
    if (!lista.length) return null;
    const im = new THREE.InstancedMesh(geo, m, lista.length);
    lista.forEach((q, i) => { _o.position.set(q[0], q[1], q[2]); _o.rotation.set(0, q[3] || 0, 0); _o.scale.set(q[4] || 1, 1, q[5] || 1); _o.updateMatrix(); im.setMatrixAt(i, _o.matrix); });
    im.instanceMatrix.needsUpdate = true; im.castShadow = false; im.receiveShadow = true;
    if (im.computeBoundingSphere) im.computeBoundingSphere(); else im.frustumCulled = false;
    g.add(im); return im;
  }
  const planoH = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);    // marca horizontal 1×1 (x, z)

  // ---------------------------------------------------------------- calzada (bajo todo el tramo)
  const gAsf = uvPlano(new THREE.PlaneGeometry(Wt, L).rotateX(-Math.PI / 2), 8);
  const asf = K.malla(gAsf, mAsf, false); g.add(asf); partes.asfalto = asf;

  // ---------------------------------------------------------------- aceras y bordillos
  const borde = (pts, h) => { const o = losa(pts, h, mBor, 1); partes.bordillos.push(o); return o; };
  const acera = (pts, agujeros) => { const o = losa(pts, hA, mAce, 2, agujeros); partes.aceras.push(o); return o; };
  const x1 = Wc / 2, x2 = Wc / 2 + eB, x3 = Wt / 2;
  const rr = Math.min(a * 0.7, 2.2);                    // radio de la esquina del bordillo
  function esquina(sx, sz) {                            // acera de esquina (cuadrante sx, sz) con canto redondeado
    const pt = (u, v) => [sx * u, sz * v];
    const r2 = Math.max(0.05, rr - eB);
    const filo = [pt(x1, x3)].concat(arco(x1 + rr, x1 + rr, rr, Math.PI, 1.5 * Math.PI, 12).map((p) => pt(p[0], p[1]))).concat([pt(x3, x1)]);
    const dentro = [pt(x2, x3)].concat(arco(x2 + r2, x2 + r2, r2, Math.PI, 1.5 * Math.PI, 12).map((p) => pt(p[0], p[1]))).concat([pt(x3, x2)]);
    borde(filo.concat(dentro.slice().reverse()), hB);                 // banda del bordillo
    acera([pt(x3, x3)].concat(dentro));                               // baldosas
  }
  // franja recta de acera junto a la calzada: lado s (+1 = +x), de z0 a z1
  function franja(s, z0, z1) {
    borde(rect(s > 0 ? x1 : -x2, z0, s > 0 ? x2 : -x1, z1), hB);
    acera(rect(s > 0 ? x2 : -x3, z0, s > 0 ? x3 : -x2, z1));
  }
  if (tipo === "recto") { franja(1, -L / 2, L / 2); franja(-1, -L / 2, L / 2); }
  if (tipo === "cruce") for (const sx of [1, -1]) for (const sz of [1, -1]) esquina(sx, sz);
  if (tipo === "t") { franja(-1, -L / 2, L / 2); esquina(1, 1); esquina(1, -1); }
  if (tipo === "curva") {
    const cx = Wt / 2, cz = -Wt / 2, R1 = a, R2 = Wt - a, A0 = Math.PI / 2, A1 = Math.PI;
    // acera interior (cuarto de círculo) y exterior (resto del cuadrado)
    borde(arco(cx, cz, R1, A0, A1, 16).concat(arco(cx, cz, R1 - eB, A1, A0, 16)), hB);
    acera([[cx, cz]].concat(arco(cx, cz, R1 - eB, A0, A1, 16)));
    borde(arco(cx, cz, R2 + eB, A0, A1, 28).concat(arco(cx, cz, R2, A1, A0, 28)), hB);
    acera(arco(cx, cz, R2 + eB, A0, A1, 28).concat([[-x3, -x3], [-x3, x3], [x3, x3]]));
  }

  // ---------------------------------------------------------------- carriles y líneas
  const carriles = [];
  for (let k = 0; k < nC; k++) {
    const x = -Wc / 2 + aC * (k + 0.5);
    carriles.push({ x, sentido: op.sentido === "unico" ? 1 : x < 0 ? 1 : -1 });
  }
  const blancas = [], amarillas = [], pasos = [], tapas = [];
  const dash = 3, hueco = 4.5, per = dash + hueco, anchoL = 0.13;
  // líneas a lo largo de z entre z0 y z1 en x
  function rectas(x, z0, z1, tipoL, lista) {
    if (tipoL === "continua") { lista.push([x, 0.004, (z0 + z1) / 2, 0, anchoL, z1 - z0]); return; }
    for (let z = z0 + hueco / 2; z + dash <= z1 + 1e-6; z += per) lista.push([x, 0.004, z + dash / 2, 0, anchoL, dash]);
  }
  // líneas de un tramo recto (o de un brazo) entre z0 y z1
  function lineasRectas(z0, z1) {
    if (op.lineas === false) return;
    for (let k = 1; k < nC; k++) {
      const x = -Wc / 2 + aC * k, centro = op.sentido !== "unico" && Math.abs(x) < 1e-6;
      if (centro && nC >= 4) { rectas(-0.1, z0, z1, "continua", amarillas); rectas(0.1, z0, z1, "continua", amarillas); }
      else rectas(x, z0, z1, "discontinua", centro ? amarillas : blancas);
    }
  }
  // paso de peatones de franjas paralelas al eje, centrado en (xc, zc) cruzando una calzada de ancho Wc; giro rot
  function paso(xc, zc, rot, largoF) {
    const n = Math.floor((Wc - 0.4) / 1.0), lf = largoF || 3;
    for (let k = 0; k < n; k++) {
      const u = (k - (n - 1) / 2) * 1.0;
      const c = Math.cos(rot), s = Math.sin(rot);
      pasos.push([xc + u * c, 0.005, zc - u * s, rot, 0.5, lf]);
    }
  }
  const lPaso = Math.min(3, a - 0.5);
  if (tipo === "recto") {
    const zp = op.paso === true ? 0 : typeof op.paso === "number" ? op.paso : null;
    if (zp !== null) {
      paso(0, zp, 0, 3);
      lineasRectas(-L / 2, zp - 2.5); lineasRectas(zp + 2.5, L / 2);
      if (op.lineas !== false) {                    // líneas de detención antes del paso (cada sentido)
        for (const c of carriles) blancas.push([c.x, 0.004, zp - c.sentido * 2.2, 0, aC - 0.3, 0.3]);
      }
    } else lineasRectas(-L / 2, L / 2);
  }
  const brazos = { cruce: ["+x", "-x", "+z", "-z"], t: ["+x", "+z", "-z"], curva: ["+x", "-z"], recto: [] }[tipo];
  if (op.paso && tipo !== "recto") for (const b of brazos) {
    const zc = (Wc / 2 + Wt / 2) / 2 * (b[0] === "+" ? 1 : -1);
    if (b[1] === "z") paso(0, zc, 0, lPaso); else paso(zc, 0, Math.PI / 2, lPaso);
  }
  if (tipo === "curva" && op.lineas !== false) {       // líneas en arco
    const cx = Wt / 2, cz = -Wt / 2;
    for (let k = 1; k < nC; k++) {
      const rad = a + aC * k, centro = op.sentido !== "unico" && Math.abs(-Wc / 2 + aC * k) < 1e-6;
      const largoA = rad * Math.PI / 2, lista = centro ? amarillas : blancas;
      const continua = centro && nC >= 4;
      if (continua) {
        for (const d of [-0.1, 0.1]) { const nn = 24, rr2 = rad + d; for (let i = 0; i < nn; i++) { const t = Math.PI / 2 + (i + 0.5) / nn * Math.PI / 2; const seg = rr2 * (Math.PI / 2) / nn + 0.02; lista.push([cx + rr2 * Math.cos(t), 0.004, cz + rr2 * Math.sin(t), -t, anchoL, seg]); } }
      } else for (let s = hueco / 2; s + dash <= largoA; s += per) {
        const t = Math.PI / 2 + (s + dash / 2) / rad;
        lista.push([cx + rad * Math.cos(t), 0.004, cz + rad * Math.sin(t), -t, anchoL, dash]);
      }
    }
  }
  partes.lineas.push(instancias(planoH, mBlanca, blancas), instancias(planoH, mAmarilla, amarillas));
  partes.pasos = instancias(planoH, mBlanca, pasos);
  partes.lineas = partes.lineas.filter(Boolean);

  // ---------------------------------------------------------------- alcantarillas y sumideros
  if (alto) {
    const r = K.aleatorio(sem * 31 + 5), sumideros = [];
    if (tipo === "recto") {
      for (let z = -L / 2 + 6 + r() * 4; z < L / 2 - 3; z += 14 + r() * 8) {
        const c = carriles[Math.floor(r() * carriles.length)];
        tapas.push([c.x + (r() - 0.5) * 0.6, 0.0, z]);
        for (const s of [1, -1]) sumideros.push([s * (Wc / 2 - 0.25), 0.003, z + 3 * s, 0, 0.42, 0.85]);
      }
    } else tapas.push([(r() - 0.5) * Wc * 0.4, 0, (r() - 0.5) * Wc * 0.4]);
    const tapa = new THREE.CylinderGeometry(0.34, 0.34, 0.02, K.segmentos(22));
    partes.tapas = instancias(tapa, mTapa, tapas.map((p) => [p[0], 0.006, p[2]]));
    partes.sumideros = instancias(planoH, K.mat("metal", mezcla("oscuro", "vidrio", 0.5), { roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), sumideros);
  }

  // ---------------------------------------------------------------- api
  const bocas = { "+z": { pos: [0, L / 2], dir: [0, 1] }, "-z": { pos: [0, -L / 2], dir: [0, -1] }, "+x": { pos: [Wt / 2, 0], dir: [1, 0] }, "-x": { pos: [-Wt / 2, 0], dir: [-1, 0] } };
  const lisBocas = (tipo === "recto" ? ["+z", "-z"] : brazos).map((b) => Object.assign({ id: b }, bocas[b]));
  const api = {};
  api.aMundo = (p) => { g.updateMatrixWorld(true); const v = new THREE.Vector3(p[0], 0, p[1]).applyMatrix4(g.matrixWorld); return [v.x, v.z]; };
  api.puntosCarril = function (k, o) {
    o = o || {};
    const c = carriles[Math.max(0, Math.min(carriles.length - 1, k | 0))];
    let pts;
    if (tipo === "curva") {
      // carril a la distancia (a + Wc/2 - x) del centro de giro; recorre de la boca -z a la +x
      const cx = Wt / 2, cz = -Wt / 2, rad = a + Wc / 2 - c.x;
      pts = [[Wt / 2 - rad, -Wt / 2 - 0.01]].concat(arco(cx, cz, rad, Math.PI, Math.PI / 2, 8).slice(1, -1)).concat([[Wt / 2 + 0.01, -Wt / 2 + rad]]);
      if (c.sentido < 0) pts.reverse();
    } else {
      pts = [[c.x, -L / 2], [c.x, L / 2]];
      if (c.sentido < 0) pts.reverse();
    }
    if (o.invertir) pts.reverse();
    return pts.map(api.aMundo);
  };
  api.medidas = { ancho: Wt, largo: L, calzada: Wc, acera: a, carril: aC, alturaAcera: hA, bocas: lisBocas, carriles };
  api.partes = partes;
  api.grupo = g;
  return api;
});
