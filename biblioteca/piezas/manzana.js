/* BIBLIOTECA · manzana — barrio a pie de calle: nx × nz manzanas con calles modulares (cruces, T y curvas en el
 * borde), edificios de la biblioteca en todo el perímetro, farolas, semáforos y, si están cargados, árboles.
 * Para planos cercanos y medios (personas, autos). Para comparar tamaños a gran escala usa `ciudad`.
 * Origen en el centro del barrio, en la superficie de la calzada (y = 0); las aceras y manzanas están a 0,15.
 * Requiere edificio, calle y farola (semaforo, arbol y ciudad son opcionales: se usan si están cargados).
 *
 * const b = VMBiblioteca.crear("manzana", {en: V, manzanas: [2, 2], altura: 6, semilla: 3, foco: [0, 30]}).api;
 * Parámetros: manzanas (n o [nx, nz]) · tamano (m de lado de cada manzana sin aceras, 40) · carriles, anchoCarril,
 *   acera (los de `calle`) · densidad (0…1 de lotes con edificio) · altura (pisos medios, 6) · centro (true: más
 *   altos en el centro) · comercio, industrial (0…1, proporción de esas variantes) · detalle ("bajo" | "alto") ·
 *   foco ([x,z] del barrio: los edificios a menos de radioFoco m van en detalle alto) · radioFoco (35) · farolas
 *   (true) · cadaFarola (m, 18) · semaforos (true, si `semaforo` está cargado) · arboles (true: usa `arbol` si está
 *   cargado; si no, deja el hueco) · arbol (opciones para la pieza arbol) · fondo (false | {extension = 1500, …
 *   opciones de ciudad}: rodea el barrio con una `ciudad` de bajo detalle que deja hueco en el centro, para que
 *   no se vea el borde) · semilla.
 * Rendimiento: la geometría estática se funde por material (decenas de llamadas de dibujo para todo el barrio);
 *   todas las ventanas encendidas son UNA InstancedMesh ordenada por semilla; farolas y semáforos se instancian
 *   desde una plantilla (comparten encendido y ciclo).
 * api: ANIMABLES ventanas (0…1 encendidas en todo el barrio), luz (intensidad), farolas (0…1 nivel de todas)
 *   medidas {ancho, fondo, manzana, calle (ancho total), periodo, alturaAcera} · nodos [[x,z], …] (centros de los
 *   cruces, mundo) · ruta({semilla, tramos = 4, carril = 0}) → [[x,z], …] del mundo por los carriles (tráfico por
 *   la derecha; para auto.recorrer) · puntoAcera(i) → [x, 0.15, z] de un punto de acera libre (para personas) ·
 *   edificios [{api, pos: [x,z], giro, variante, pisos}] · plantillas {farola, semaforoA, semaforoB} · aMundo([x,z])
 *   · partes {estatico[], luces, farolas[], halos, semaforos[]}.
 */
VMBiblioteca.definir("manzana", /*META*/{
  "id": "manzana",
  "nombre": "Manzana / barrio a pie de calle",
  "categoria": "ciudad",
  "etiquetas": ["manzana", "barrio", "cuadra", "calle", "esquina", "ciudad", "edificios", "farolas", "semaforos", "cruce", "trafico", "noche"],
  "descripcion": "Barrio de nx × nz manzanas con calles modulares, edificios, farolas y semáforos de la biblioteca, determinista por semilla y fundido en pocas llamadas de dibujo; opcionalmente rodeado por una ciudad de bajo detalle.",
  "dimensiones": {"ancho": 117.2, "fondo": 117.2, "alto": 40, "nota": "2 × 2 manzanas de 40 m con calles de 12,4 m (2 carriles de 3,2 + aceras de 3)"},
  "apoyo": "centro del barrio en la calzada (y = 0); aceras y manzanas a 0,15",
  "encaje": {"periodo": "tamano + carriles * anchoCarril + 2 * acera", "alturaAcera": 0.15},
  "requiere": ["edificio", "calle", "farola"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "manzanas": {"defecto": [2, 2], "tipo": "numero|[nx, nz]"},
    "tamano": {"defecto": 40, "tipo": "numero (m)"},
    "carriles": {"defecto": 2, "tipo": "numero"},
    "anchoCarril": {"defecto": 3.2, "tipo": "numero"},
    "acera": {"defecto": 3, "tipo": "numero"},
    "densidad": {"defecto": 0.9, "tipo": "numero 0-1"},
    "altura": {"defecto": 6, "tipo": "numero (pisos)"},
    "centro": {"defecto": true, "tipo": "booleano"},
    "comercio": {"defecto": 0.35, "tipo": "numero 0-1"},
    "industrial": {"defecto": 0.05, "tipo": "numero 0-1"},
    "detalle": {"defecto": "bajo", "tipo": "texto", "opciones": ["bajo", "alto"]},
    "foco": {"defecto": null, "tipo": "[x, z]|null"},
    "radioFoco": {"defecto": 35, "tipo": "numero"},
    "farolas": {"defecto": true, "tipo": "booleano"},
    "cadaFarola": {"defecto": 18, "tipo": "numero"},
    "semaforos": {"defecto": true, "tipo": "booleano"},
    "arboles": {"defecto": true, "tipo": "booleano"},
    "arbol": {"defecto": null, "tipo": "objeto|null"},
    "fondo": {"defecto": false, "tipo": "booleano|objeto"},
    "ventanas": {"defecto": 0.3, "tipo": "numero 0-1"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": [],
  "presets": {
    "centro": {"manzanas": [3, 3], "altura": 10, "comercio": 0.5},
    "residencial": {"manzanas": [3, 2], "altura": 4, "comercio": 0.15, "industrial": 0},
    "noche": {"ventanas": 0.6}
  },
  "animaciones": ["ventanas", "luz", "farolas"],
  "muestras": [
    {"titulo": "2 × 2 · oblicua", "opciones": {"semilla": 2}, "vista": {"az": 35, "el": 30, "dist": 270}},
    {"titulo": "3 × 3 · centro", "opciones": {"preset": "centro", "semilla": 5}, "vista": {"az": 20, "el": 40, "dist": 420}},
    {"titulo": "calle · eje", "opciones": {"semilla": 2, "foco": [0, 30], "radioFoco": 45}, "vista": {"az": 0, "el": -13, "dist": 62}},
    {"titulo": "noche · farolas", "opciones": {"preset": "noche", "semilla": 7}, "llamar": ["encender", 1], "vista": {"az": -30, "el": 24, "dist": 260}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema, B = VMBiblioteca;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const sem = op.semilla | 0, h = (n, s) => K.hash(n, sem * 7919 + (s || 0));
  const [nx, nz] = Array.isArray(op.manzanas) ? op.manzanas : [op.manzanas, op.manzanas];
  const Bm = op.tamano || 40, nC = op.carriles || 2, aC = op.anchoCarril || 3.2, ac = op.acera || 3;
  const Wc = nC * aC, Wt = Wc + 2 * ac, P = Bm + Wt, AA = 0.15;
  const totX = nx * P + Wt, totZ = nz * P + Wt;
  const X = (i) => -totX / 2 + Wt / 2 + i * P, Z = (j) => -totZ / 2 + Wt / 2 + j * P;
  const g = new THREE.Group(); g.name = "manzana";
  const ctx = { en: V, tema: T, agregar: false };
  const piezas = [], vivos = new Set();
  const poner = (obj, x, y, z, rot) => { obj.position.set(x, y, z); obj.rotation.y = rot || 0; g.add(obj); piezas.push(obj); return obj; };
  const mezcla = (a, b, u) => K.color(a).lerp(K.color(b), u);
  const rr = Math.min(ac * 0.7, 2.2);

  // ---------------------------------------------------------------- calles
  const tiles = [], calleOp = { carriles: nC, anchoCarril: aC, acera: ac, detalle: op.detalle === "alto" ? "alto" : "bajo" };
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const bi = i === 0 || i === nx, bj = j === 0 || j === nz;
    let tipo = "cruce", rot = 0;
    if (bi && bj) { tipo = "curva"; rot = i === 0 ? (j === 0 ? -Math.PI / 2 : 0) : (j === 0 ? Math.PI : Math.PI / 2); }
    else if (bi) { tipo = "t"; rot = i === 0 ? 0 : Math.PI; }
    else if (bj) { tipo = "t"; rot = j === 0 ? -Math.PI / 2 : Math.PI / 2; }
    const c = B.crear("calle", Object.assign({}, ctx, calleOp, { tipo, paso: tipo !== "curva", semilla: sem + i * 7 + j }));
    poner(c, X(i), 0, Z(j), rot); tiles.push({ api: c.api, tipo, rot, x: X(i), z: Z(j) });
  }
  for (let i = 0; i <= nx; i++) for (let j = 0; j < nz; j++) {           // tramos a lo largo de z
    const c = B.crear("calle", Object.assign({}, ctx, calleOp, { tipo: "recto", largo: Bm, semilla: sem + 100 + i * 7 + j }));
    poner(c, X(i), 0, Z(j) + P / 2, 0); tiles.push({ api: c.api, tipo: "recto", rot: 0, x: X(i), z: Z(j) + P / 2 });
  }
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) {           // tramos a lo largo de x
    const c = B.crear("calle", Object.assign({}, ctx, calleOp, { tipo: "recto", largo: Bm, semilla: sem + 200 + i * 7 + j }));
    poner(c, X(i) + P / 2, 0, Z(j), Math.PI / 2); tiles.push({ api: c.api, tipo: "recto", rot: Math.PI / 2, x: X(i) + P / 2, z: Z(j) });
  }

  // ---------------------------------------------------------------- manzanas y edificios
  const mInt = K.mat("mate", mezcla("claro", "neutro", 0.62));
  const gLosas = new THREE.Group(); g.add(gLosas); piezas.push(gLosas);
  const edificios = [], cxT = 0, czT = 0, rMax = Math.hypot(totX, totZ) / 2;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x0 = X(i) + Wt / 2, x1 = X(i + 1) - Wt / 2, z0 = Z(j) + Wt / 2, z1 = Z(j + 1) - Wt / 2;
    const losa = K.malla(new THREE.BoxGeometry(Bm, AA, Bm), mInt, false); losa.position.set((x0 + x1) / 2, AA / 2, (z0 + z1) / 2); gLosas.add(losa);
    const dRow = Bm / 2 - 1.5;
    for (const fila of [-1, 1]) {                                       // -1: mira a -z; +1: mira a +z
      let x = x0, k = 0;
      while (x < x1 - 1) {
        const id = (i * 31 + j) * 97 + (fila + 1) * 40 + k;
        let w = 10 + h(id, 1) * 12; if (x1 - (x + w) < 9) w = x1 - x;
        const cx = x + w / 2, r = Math.hypot(cx - cxT, (fila < 0 ? z0 : z1) - czT) / rMax;
        x += w; k++;
        if (h(id, 2) > (op.densidad === undefined ? 0.9 : op.densidad)) continue;
        const f = op.centro === false ? 1 : 1.35 - 0.8 * r;
        let pisos = Math.max(1, Math.round(op.altura * f * (0.6 + 0.8 * h(id, 3))));
        let variante = "residencial";
        const gap = h(id, 4) < 0.5 ? 0.4 : 1.2 + h(id, 5) * 1.5, W = Math.max(6, w - gap);
        if (pisos >= 9 && W >= 14) variante = "oficina";
        else if (r > 0.55 && h(id, 6) < (op.industrial || 0)) { variante = "industrial"; pisos = 1; }
        else if (pisos <= 5 && h(id, 7) < (op.comercio === undefined ? 0.35 : op.comercio)) variante = "comercio";
        const D = Math.min(dRow, variante === "oficina" ? Math.max(14, Math.min(W, 22)) : variante === "industrial" ? dRow : variante === "comercio" ? 12 : 10 + h(id, 8) * 5);
        const zc = fila < 0 ? z0 + D / 2 : z1 - D / 2, giro = fila < 0 ? Math.PI : 0;
        const foco = op.foco ? Math.hypot(cx - op.foco[0], zc - op.foco[1]) < (op.radioFoco || 35) : false;
        const e = B.crear("edificio", Object.assign({}, ctx, { variante, pisos, ancho: W, fondo: D, semilla: sem * 13 + id, color: null,
          detalle: foco || op.detalle === "alto" ? "alto" : "bajo", techo: variante === "residencial" && pisos <= 3 && h(id, 9) < 0.5 ? "dos_aguas" : null }));
        poner(e, cx, AA, zc, giro);
        if (e.api.partes.luces) vivos.add(e.api.partes.luces);
        edificios.push({ api: e.api, pos: [cx, zc], giro, variante, pisos, rango: h(id, 10) });
      }
    }
  }

  // ---------------------------------------------------------------- mobiliario: farolas, semáforos, árboles (instanciados)
  const _o = new THREE.Object3D(), _m = new THREE.Matrix4();
  const lugar = (t, lx, lz, lr) => {                                    // de coordenadas del tramo t al barrio
    const c = Math.cos(t.rot), s = Math.sin(t.rot);
    return [t.x + lx * c + lz * s, t.z - lx * s + lz * c, t.rot + lr];
  };
  function instanciar(plant, lugares, y) {
    plant.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(plant.matrixWorld).invert(), res = [];
    const mats = lugares.map((l) => { _o.position.set(l[0], y, l[1]); _o.rotation.set(0, l[2], 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); return _o.matrix.clone(); });
    plant.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const rel = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      const sub = o.isInstancedMesh ? Array.from({ length: o.count }, (_, k) => { o.getMatrixAt(k, _m); return _m.clone(); }) : [new THREE.Matrix4()];
      const im = new THREE.InstancedMesh(o.geometry, o.material, mats.length * sub.length);
      let k = 0;
      for (const m of mats) for (const s of sub) im.setMatrixAt(k++, new THREE.Matrix4().multiplyMatrices(m, rel).multiply(s));
      im.instanceMatrix.needsUpdate = true; im.castShadow = o.castShadow; im.receiveShadow = true; im.renderOrder = o.renderOrder;
      im.computeBoundingSphere(); g.add(im); res.push(im);
    });
    return res;
  }
  const partes = { farolas: [], semaforos: [] }, plantillas = {};
  const ladoAcera = Wc / 2 + 0.55;
  if (op.farolas !== false) {
    const f = B.crear("farola", Object.assign({}, ctx, { tipo: "moderna", detalle: "bajo", halo: false, desnivel: AA, nivel: 0 }));
    plantillas.farola = f.api;
    const lug = [], puntos = [];
    for (const t of tiles) if (t.tipo === "recto") {
      for (let z = -Bm / 2 + 3; z <= Bm / 2 - 2; z += op.cadaFarola || 18) for (const s of [1, -1]) {
        const zz = z + (s > 0 ? (op.cadaFarola || 18) / 2 : 0); if (zz > Bm / 2 - 2) continue;
        const l = lugar(t, s * ladoAcera, zz, s > 0 ? -Math.PI / 2 : Math.PI / 2); lug.push(l);
        const p = f.api.punto(0), c = Math.cos(l[2]), sn = Math.sin(l[2]);
        puntos.push(l[0] + p[0] * c + p[2] * sn, AA + p[1] - 0.08, l[1] - p[0] * sn + p[2] * c);
      }
    }
    partes.farolas = instanciar(f, lug, AA);
    const tx = T.__cache.get("farola:charco");
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(puntos, 3));
    const mH = new THREE.PointsMaterial({ map: tx, size: 2.6, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: K.color("faro") });
    partes.halos = new THREE.Points(geo, mH); partes.halos.frustumCulled = false; g.add(partes.halos);
    K.alCuadro(() => { mH.color.copy(K.color("faro")).multiplyScalar(clamp(f.api.nivel, 0, 2) * 0.5); mH.visible = f.api.nivel > 0.002; });
  }
  if (op.semaforos !== false && B.meta("semaforo")) {
    const A = B.crear("semaforo", Object.assign({}, ctx, { tipo: "poste", detalle: "bajo", halo: false }));
    const Bs = B.crear("semaforo", Object.assign({}, ctx, { tipo: "poste", detalle: "bajo", halo: false }));
    A.api.ciclo({ inicio: "verde", verde: 6, ambar: 2, rojo: 8 }); Bs.api.ciclo({ inicio: "rojo", verde: 6, ambar: 2, rojo: 8 });
    plantillas.semaforoA = A.api; plantillas.semaforoB = Bs.api;
    const la = [], lb = [];
    for (const t of tiles) if (t.tipo === "cruce" || t.tipo === "t") for (const b of t.api.medidas.bocas) {
      const phi = Math.atan2(b.dir[0], b.dir[1]), px = Wc / 2 + 0.5, pz = Wc / 2 + rr + 0.4;
      const lx = px * Math.cos(phi) + pz * Math.sin(phi), lz = -px * Math.sin(phi) + pz * Math.cos(phi);
      const l = lugar(t, lx, lz, phi);
      (Math.abs(Math.cos(l[2])) > 0.5 ? la : lb).push(l);
    }
    partes.semaforos = instanciar(A, la, AA).concat(instanciar(Bs, lb, AA));
  }
  if (op.arboles !== false && B.meta("arbol")) {
    const a = B.crear("arbol", Object.assign({}, ctx, op.arbol || {}, { semilla: sem }));
    plantillas.arbol = a.api;
    const lug = [];
    for (const t of tiles) if (t.tipo === "recto") for (let z = -Bm / 2 + 7.5; z <= Bm / 2 - 4; z += op.cadaFarola || 18) for (const s of [1, -1])
      lug.push(lugar(t, s * (Wc / 2 + 1.1), z, h(lug.length, 60) * 6.283));
    partes.arboles = instanciar(a.grupo || a, lug, AA);
  }

  // ---------------------------------------------------------------- ventanas encendidas: una sola malla para todo el barrio
  g.updateMatrixWorld(true);
  const invG = new THREE.Matrix4().copy(g.matrixWorld).invert();
  const vent = [], col = new THREE.Color();
  edificios.forEach((e, ei) => {
    const L = e.api.partes.luces; if (!L) return;
    const rel = new THREE.Matrix4().multiplyMatrices(invG, L.matrixWorld), n = L.instanceMatrix.count;
    for (let k = 0; k < n; k++) { L.getMatrixAt(k, _m); L.getColorAt(k, col); vent.push({ m: new THREE.Matrix4().multiplyMatrices(rel, _m), c: col.clone(), k: h(ei * 4099 + k, 70) * 0.7 + e.rango * 0.3 }); }
    L.parent.remove(L);
  });
  vent.sort((a, b) => a.k - b.k);
  const mLuz = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  let imLuz = null;
  if (vent.length) {
    imLuz = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mLuz, vent.length);
    vent.forEach((v, i) => { imLuz.setMatrixAt(i, v.m); imLuz.setColorAt(i, v.c); });
    imLuz.instanceMatrix.needsUpdate = true; imLuz.instanceColor.needsUpdate = true; imLuz.computeBoundingSphere(); g.add(imLuz);
  }
  partes.luces = imLuz;

  // ---------------------------------------------------------------- fundir lo estático por material
  function fundir(raices) {
    const grupos = new Map(), quitar = [], m4 = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), noIdx = new Map();
    const visitar = (o) => {
      if (o.userData.animado) return;
      for (const c of o.children.slice()) {
        if (c.isMesh && !vivos.has(c) && !Array.isArray(c.material) && !c.material.transparent && c.visible && c.geometry.attributes.normal) {
          const base = noIdx.get(c.geometry) || noIdx.set(c.geometry, c.geometry.index ? c.geometry.toNonIndexed() : c.geometry).get(c.geometry);
          const rel = new THREE.Matrix4().multiplyMatrices(invG, c.matrixWorld);
          const key = c.material.uuid + (c.castShadow ? "s" : "");
          let G = grupos.get(key); if (!G) grupos.set(key, G = { mat: c.material, sombra: c.castShadow, lista: [] });
          if (c.isInstancedMesh) for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, m4); G.lista.push([base, new THREE.Matrix4().multiplyMatrices(rel, m4)]); }
          else G.lista.push([base, rel]);
          quitar.push(c);
        } else if (!c.isMesh && c.children.length) visitar(c);
      }
    };
    for (const r of raices) visitar(r);
    for (const c of quitar) c.parent.remove(c);
    const res = [];
    for (const G of grupos.values()) {
      let n = 0; for (const [b] of G.lista) n += b.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      let o = 0;
      for (const [b, m] of G.lista) {
        nm.getNormalMatrix(m);
        const Pp = b.attributes.position, N = b.attributes.normal, Uv = b.attributes.uv;
        for (let i = 0; i < Pp.count; i++) {
          v.fromBufferAttribute(Pp, i).applyMatrix4(m); pos[(o + i) * 3] = v.x; pos[(o + i) * 3 + 1] = v.y; pos[(o + i) * 3 + 2] = v.z;
          v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(o + i) * 3] = v.x; nor[(o + i) * 3 + 1] = v.y; nor[(o + i) * 3 + 2] = v.z;
          if (Uv) { uv[(o + i) * 2] = Uv.getX(i); uv[(o + i) * 2 + 1] = Uv.getY(i); }
        }
        o += Pp.count;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, G.mat); mesh.castShadow = G.sombra; mesh.receiveShadow = true; g.add(mesh); res.push(mesh);
    }
    return res;
  }
  partes.estatico = fundir(piezas);

  // ---------------------------------------------------------------- fondo: ciudad de bajo detalle alrededor
  if (op.fondo && B.meta("ciudad")) {
    const o = Object.assign({ extension: 1500, alturaMax: 120, alturaMedia: 30, radioCentro: 0.15 }, op.fondo === true ? {} : op.fondo, { hueco: [totX, totZ], huecoRecortar: true, semilla: sem });
    const c = B.crear("ciudad", Object.assign({}, ctx, o)); g.add(c); partes.fondo = c.api; c.position.y = -0.05;
  }

  // ---------------------------------------------------------------- api
  const api = { ventanas: op.ventanas === undefined ? 0.3 : op.ventanas, luz: 1 };
  Object.defineProperty(api, "farolas", { get: () => (plantillas.farola ? plantillas.farola.nivel : 0), set: (x) => { if (plantillas.farola) plantillas.farola.nivel = x; }, enumerable: true });
  K.alCuadro(() => {
    if (imLuz) imLuz.count = Math.round(clamp(api.ventanas, 0, 1) * vent.length);
    mLuz.color.setScalar(T.brillo * 0.5 * Math.max(0, api.luz));
    if (partes.fondo) { partes.fondo.ventanas = api.ventanas; partes.fondo.farolas = api.farolas; }
  });
  api.encender = (x) => { api.farolas = x === undefined ? 1 : x; api.ventanas = Math.max(api.ventanas, 0.55 * (x === undefined ? 1 : x)); return api; };
  const aM = (p) => { g.updateMatrixWorld(true); const v = new THREE.Vector3(p[0], 0, p[1]).applyMatrix4(g.matrixWorld); return [v.x, v.z]; };
  api.aMundo = aM;
  api.medidas = { ancho: totX, fondo: totZ, manzana: Bm, calle: Wt, periodo: P, alturaAcera: AA };
  api.nodos = []; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) api.nodos.push(aM([X(i), Z(j)]));
  api.ruta = function (o) {
    o = Object.assign({ semilla: 1, tramos: 4, carril: 0 }, o || {});
    const r = K.aleatorio(o.semilla * 131 + sem);
    let i = Math.floor(r() * (nx + 1)), j = Math.floor(r() * (nz + 1)), d = null;
    const off = aC * (0.5 + Math.min(o.carril, nC / 2 - 1)), pts = [];
    for (let t = 0; t < o.tramos; t++) {
      const opc = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter((q) => i + q[0] >= 0 && i + q[0] <= nx && j + q[1] >= 0 && j + q[1] <= nz && !(d && q[0] === -d[0] && q[1] === -d[1]));
      const q = opc[Math.floor(r() * opc.length)];
      const der = [-q[1], q[0]];                                    // derecha de la marcha (izquierda = +x)
      const ax = X(i), az = Z(j), bx = X(i + q[0]), bz = Z(j + q[1]);
      if (!pts.length) pts.push([ax + der[0] * off + q[0] * Wt * 0.5, az + der[1] * off + q[1] * Wt * 0.5]);
      else pts.push([ax + der[0] * off + q[0] * Wt * 0.45, az + der[1] * off + q[1] * Wt * 0.45]);
      pts.push([bx + der[0] * off - q[0] * Wt * 0.45, bz + der[1] * off - q[1] * Wt * 0.45]);
      i += q[0]; j += q[1]; d = q;
    }
    return pts.map(aM);
  };
  api.puntoAcera = (k) => {
    const rectos = tiles.filter((x) => x.tipo === "recto"), t = rectos[Math.abs(k | 0) % rectos.length];
    const l = lugar(t, (k % 2 ? 1 : -1) * (Wc / 2 + ac * 0.6), ((h(k, 90) - 0.5) * Bm * 0.6), 0), w = aM([l[0], l[1]]);
    return [w[0], AA, w[1]];
  };
  api.edificios = edificios;
  api.plantillas = plantillas;
  api.partes = partes;
  api.grupo = g;
  return api;
});
