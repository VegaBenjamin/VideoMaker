/* BIBLIOTECA · pista — pista de aterrizaje a escala real con umbrales (barras de umbral), números de cabecera,
 * eje discontinuo, zona de toma de contacto, punto de visada, bordes, huellas de neumático y luces de borde,
 * umbral y extremo encendibles; calle de rodaje paralela con conectores y plataforma opcionales.
 * Origen: centro de la pista en el suelo; eje largo en +z local (cabecera 0 en -z mirando a +z); rumbo gira el grupo.
 * Móntala sobre `entorno` (suelo infinito): el asfalto queda a 6 cm sobre el suelo con desplazamiento de
 * profundidad; en planos aéreos lejanos usa cerca ≥ 0.5 en VM3D.crear para que no parpadee.
 *
 * const p = VMBiblioteca.crear("pista", {en: V, largo: 3000, ancho: 45, rumbo: 30, luces: 1}).api;
 * Parámetros: largo (m, 3000) · ancho (m, 45) · rumbo (° del eje, 0 = +z) · numeros (true: designadores
 *   según el rumbo) · rodaje (true: calle de rodaje paralela) · separacion (m entre ejes de pista y rodaje,
 *   180) · plataforma (false: losa junto a la calle de rodaje) · luces (0…1) · huellas (true) · detalle.
 * api: luces (ANIMABLE 0…1) · cabecera(i = 0 | 1) → {umbral: [x,z], desde: [x,z] (inicio de carrera), toque:
 *   [x,z] (punto de visada), rumbo (°), salida: [x,z] (fin de pista)} en coordenadas del mundo, listo para
 *   avion.despegar({pista: p}) / aterrizar({pista: p, lado: 1}) · aMundo([x,z]) · medidas {largo, ancho,
 *   separacion, rodaje: {ancho}} · rodaje (lista [x,z] local del eje de la calle de rodaje).
 */
VMBiblioteca.definir("pista", /*META*/{
  "id": "pista",
  "nombre": "Pista de aterrizaje",
  "categoria": "lugares",
  "etiquetas": ["pista", "aeropuerto", "aerodromo", "despegue", "aterrizaje", "rodaje", "avion", "luces de pista", "umbral"],
  "descripcion": "Tramo de pista con umbrales, números, eje, zona de toque, bordes y luces encendibles; calle de rodaje con conectores y plataforma opcionales. Encaja con las ayudas despegar/aterrizar de los aviones.",
  "dimensiones": {"largo": 3000, "ancho": 45, "alto": 0.1, "nota": "largo y ancho por parámetro; rodaje de 23 m a 180 m del eje"},
  "apoyo": "centro de la pista en el suelo; eje en +z local; rumbo gira el grupo",
  "plato": "lugar",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "largo": {"defecto": 3000, "tipo": "numero"},
    "ancho": {"defecto": 45, "tipo": "numero"},
    "rumbo": {"defecto": 0, "tipo": "numero"},
    "numeros": {"defecto": true, "tipo": "booleano"},
    "rodaje": {"defecto": true, "tipo": "booleano"},
    "separacion": {"defecto": 180, "tipo": "numero"},
    "plataforma": {"defecto": false, "tipo": "booleano"},
    "luces": {"defecto": 0, "tipo": "numero 0-1"},
    "huellas": {"defecto": true, "tipo": "booleano"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]}
  },
  "variantes": ["principal", "corta"],
  "presets": {
    "principal": {"largo": 3200, "ancho": 45},
    "corta": {"largo": 1200, "ancho": 30, "rodaje": false},
    "noche": {"largo": 3000, "luces": 1}
  },
  "animaciones": ["luces"],
  "muestras": [
    {"titulo": "cabecera", "opciones": {"largo": 600, "ancho": 45, "rodaje": false}, "vista": {"az": 200, "el": 28, "dist": 260}},
    {"titulo": "pista con rodaje y plataforma", "opciones": {"largo": 900, "plataforma": true}, "vista": {"az": 140, "el": 40, "dist": 1100}},
    {"titulo": "luces", "opciones": {"largo": 600, "rodaje": false, "luces": 1}, "vista": {"az": 190, "el": 10, "dist": 300}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G, alto = op.detalle !== "bajo";
  const L = op.largo, W = op.ancho, g = new THREE.Group(); g.name = "pista";
  g.rotation.y = (op.rumbo || 0) * G;
  const y0 = 0.06;
  const asf = K.color(K.tema.paleta.asfalto || "#3a3d42"), asfH = "#" + asf.getHexString();
  const texAsf = V.textura(256, 256, (c, w, h) => {
    c.fillStyle = asfH; c.fillRect(0, 0, w, h);
    const r = K.aleatorio(7);
    for (let i = 0; i < 2200; i++) { const v = (r() - 0.5) * 40; c.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 400})`; c.fillRect(r() * w, r() * h, 2, 2); }
  }, { repetir: [W / 12, L / 12] });
  const mAsf = (rep) => { const t = texAsf.clone(); t.repeat.set(rep[0], rep[1]); t.needsUpdate = true; return K.mat("mate", "#ffffff", { map: t, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, unico: true }); };
  const losa = (w, l, x, z, rep) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mAsf(rep || [w / 12, l / 12])); m.rotation.x = -Math.PI / 2; m.position.set(x, y0, z); m.receiveShadow = true; g.add(m); return m; };
  losa(W + 15, L + 120, 0, 0, [(W + 15) / 12, (L + 120) / 12]);   // pista + márgenes

  // marcas: un InstancedMesh de rectángulos (blanco) y otro amarillo
  const blancos = [], amarillos = [];
  const rect = (lista, x, z, w, l) => lista.push([x, z, w, l]);
  // bordes y eje
  for (const s of [1, -1]) rect(blancos, s * (W / 2 - 0.5), 0, 0.9, L);
  for (let z = -L / 2 + 120; z < L / 2 - 120; z += 50) rect(blancos, 0, z + 15, 0.9, 30);
  const barras = W >= 45 ? 8 : W >= 30 ? 6 : 4;
  for (const sz of [-1, 1]) {
    const zU = sz * (L / 2 - 6);
    // umbral: barras longitudinales
    for (let i = 0; i < barras; i++) { const xo = (i - (barras - 1) / 2) * (W - 6) / barras; if (Math.abs(xo) < 2) continue; rect(blancos, xo + (xo > 0 ? 1 : -1) * 0.8, zU - sz * 15, 1.8, 30); }
    rect(blancos, 0, zU, W - 2, 1.2);
    // punto de visada (400 m) y zona de toque
    for (const s of [1, -1]) {
      rect(blancos, s * (W / 2 - 9.5), sz * (L / 2 - 400 - 23), 8, 45);
      for (const [d, n] of [[150, 3], [300, 2], [450, 2], [600, 1], [750, 1]]) {
        if (d + 30 > L / 2) continue;
        for (let k = 0; k < n; k++) rect(blancos, s * (W / 2 - 6.5 - k * 3), sz * (L / 2 - d - 11), 1.8, 22.5);
      }
    }
  }
  // calle de rodaje, conectores y plataforma
  const rodajeEje = [];
  const SEP = op.separacion, WR = 23;
  if (op.rodaje) {
    losa(WR + 7, L, SEP, 0, [(WR + 7) / 12, L / 12]);
    rect(amarillos, SEP, 0, 0.3, L);               // eje continuo de la calle de rodaje
    for (const zc of [-L / 2 + 20, -L / 2 + L * 0.35, L / 2 - L * 0.35, L / 2 - 20]) {
      const sg = Math.sign(SEP) || 1, AS = Math.abs(SEP);
      losa(AS, WR + 6, SEP / 2, zc, [AS / 12, (WR + 6) / 12]);
      rect(amarillos, SEP / 2 + sg * W / 4, zc, AS - W / 2 - 10, 0.3);
      // línea de espera
      for (const k of [0, 1]) rect(amarillos, sg * (W / 2 + 60 + k * 1.2), zc, 0.3, WR);
    }
    for (const z of [-L / 2 + 20, L / 2 - 20]) rodajeEje.push([SEP, z]);
  }
  if (op.plataforma && op.rodaje) {
    const pw = 160, pl = Math.min(L * 0.5, 500);
    losa(pw, pl, SEP + WR / 2 + pw / 2 + 10, 0, [pw / 12, pl / 12]).material.color.setRGB(1.12, 1.12, 1.1);
    for (let k = -2; k <= 2; k++) rect(amarillos, SEP + WR / 2 + 10 + pw * 0.55, k * 70, 0.3, 50);
  }
  const instancias = (lista, color, yy) => {
    if (!lista.length) return;
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), K.mat("mate", color, { roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 }), lista.length);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion();
    lista.forEach(([x, z, w, l], i) => { M.compose(new THREE.Vector3(x, yy, z), q, new THREE.Vector3(w, 1, l)); m.setMatrixAt(i, M); });
    m.receiveShadow = true; g.add(m);
  };
  instancias(blancos, K.mezcla("claro", "#ffffff", 0.5), y0 + 0.01);
  instancias(amarillos, "#e0b032", y0 + 0.01);
  // huellas de neumático (oscuras, translúcidas) en las zonas de toque
  if (op.huellas && alto) {
    const tx = V.textura(64, 512, (c, w, h) => {
      const r = K.aleatorio(11);
      for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(10,10,10,${0.04 + r() * 0.08})`; const x = r() * w; c.fillRect(x, r() * h * 0.3, 2 + r() * 5, h * (0.4 + r() * 0.6)); }
    });
    const mH = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 });
    for (const sz of [-1, 1]) { const h = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.45, 700), mH); h.rotation.x = -Math.PI / 2; h.rotation.z = sz > 0 ? Math.PI : 0; h.position.set(0, y0 + 0.005, sz * (L / 2 - 600)); g.add(h); }
  }
  // números de cabecera (designador por rumbo magnético aproximado)
  if (op.numeros) {
    const rb = (((op.rumbo || 0) % 360) + 360) % 360;
    const des = (deg) => { const n = Math.round(deg / 10) % 36 || 36; return String(n).padStart(2, "0"); };
    for (const [sz, d] of [[-1, des(rb)], [1, des(rb + 180)]]) {
      const tx = V.textura(256, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "#f2f2ee"; c.font = `bold ${h * 0.8}px Arial, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(d, w / 2, h / 2); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(W * 0.4, 18), 36), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = sz < 0 ? Math.PI : 0; m.position.set(0, y0 + 0.012, sz * (L / 2 - 6 - 30 - 12 - 22)); g.add(m);
    }
  }
  // luces: puntos con halo (visibles a cualquier distancia)
  const pts = [], colsL = [];
  const blanco = new THREE.Color(1, 0.95, 0.85), verde = new THREE.Color(0.25, 1, 0.45), rojo = new THREE.Color(1, 0.2, 0.15), azul = new THREE.Color(0.3, 0.45, 1);
  const luz = (x, z, c) => { pts.push(x, y0 + 0.4, z); colsL.push(c.r, c.g, c.b); };
  for (let z = -L / 2; z <= L / 2 + 0.1; z += 60) for (const s of [1, -1]) luz(s * (W / 2 + 1.5), z, Math.abs(z) > L / 2 - 600 ? new THREE.Color(1, 0.85, 0.35) : blanco);
  for (const sz of [-1, 1]) for (let x = -W / 2; x <= W / 2 + 0.1; x += 3) { luz(x, sz * (L / 2 + 1), rojo); luz(x, sz * (L / 2 + 3), verde); }
  for (let z = -L / 2 + 30; z < L / 2 - 30; z += 30) luz(0, z, Math.abs(z) > L / 2 - 300 ? rojo : blanco);
  if (op.rodaje) { for (let z = -L / 2; z <= L / 2; z += 60) for (const s of [1, -1]) luz(SEP + s * (WR / 2 + 1), z, azul); for (let z = -L / 2 + 15; z <= L / 2; z += 30) luz(SEP, z, verde); }
  const gp = new THREE.BufferGeometry(); gp.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); gp.setAttribute("color", new THREE.Float32BufferAttribute(colsL, 3));
  const VMA = window.VMAviacion;
  const texH = VMA ? VMA.texHalo() : null;
  const mL = new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, map: texH, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const puntos = new THREE.Points(gp, mL); puntos.frustumCulled = false; puntos.renderOrder = 4; g.add(puntos);
  // balizas físicas (pequeñas) en el borde
  if (alto) {
    const n = pts.length / 3, im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 0.35, 6), K.mat("metal", "#c9c4b4", { emissive: "#fff1cc", emissiveIntensity: 0, unico: true }), n);
    const M = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { M.makeTranslation(pts[i * 3], y0 + 0.17, pts[i * 3 + 2]); im.setMatrixAt(i, M); }
    g.add(im); g.userData.balizas = im;
  }
  const api = { luces: op.luces };
  K.alCuadro(() => {
    const l = K.clamp(api.luces, 0, 1);
    mL.opacity = l; puntos.visible = l > 0.01; mL.size = 9 + 7 * l;
    if (g.userData.balizas) g.userData.balizas.material.emissiveIntensity = l * 2.5;
  });
  api.aMundo = (p) => { g.updateMatrixWorld(true); const v = new THREE.Vector3(p[0], 0, p[1]).applyMatrix4(g.matrixWorld); return [v.x, v.z]; };
  api.cabecera = (i) => {
    const sz = i ? 1 : -1, rb = (op.rumbo || 0) + (i ? 180 : 0);
    return { umbral: api.aMundo([0, sz * (L / 2 - 6)]), desde: api.aMundo([0, sz * (L / 2 - 30)]), toque: api.aMundo([0, sz * (L / 2 - 400)]),
      salida: api.aMundo([0, -sz * (L / 2)]), rumbo: g.rotation.y / G + (i ? 180 : 0) };
  };
  api.medidas = { largo: L, ancho: W, separacion: SEP, rodaje: { ancho: WR } };
  api.rodaje = rodajeEje;
  api.grupo = g;
  return api;
});
