/* BIBLIOTECA · puerto — terminal portuaria de bajo detalle para planos generales: muelle de hormigón con defensas y
 * bitas, grúas pórtico (pluma y carro ANIMABLES), patio de pilas de contenedores, torres de luz y un espigón de
 * escollera. Escala real (1 u = 1 m).
 * Origen = nivel del agua en el centro del canto del muelle; el agua queda hacia −z y la tierra hacia +z. El
 * perímetro se funde con la costa: el fondo del patio baja en talud hasta 3 m bajo el suelo y los extremos del
 * muelle acaban en escollera que entra al agua (móntalo sobre el entorno «costa» con el canto unos 30 m mar adentro
 * de la orilla: pu.grupo.position.set(0, e.partes.mar.position.y, orilla − 30)). Requiere flota.js.
 *
 * const pu = VMBiblioteca.crear("puerto", {en: V, gruas: 4}).api;
 * const b = VMBiblioteca.crear("barco_carga", {en: V, variante: "portacontenedores", agua: e}).api;
 * pu.atraque(0, b);                        // lo amarra en el atraque 0 (babor al muelle, flotación quieta)
 * VM.tl.to(pu.gruas[1], {pluma: 1, duration: 4}, 1);   // levanta la pluma (0 = tendida sobre el agua)
 * Parámetros: largo (m de muelle, 640) · fondo (m de patio, 240) · alto (m del muelle sobre el agua, 3) · gruas (4)
 *   · atraques (3) · espigon (m mar adentro; 0 = sin espigón) · pilas (0…1 densidad del patio) · colorGruas,
 *   colorSuelo · colores (contenedores) · luces (null = 1 de noche) · detalle ("alto" | "bajo") · semilla.
 * api: gruas [{pluma, carro (0…1, ANIMABLES), grupo}] · luces (ANIMABLE) · atraque(i, barco?) → {pos: [x, y, z] en
 *   el padre del puerto, rumbo (°), largo} (con barco: lo coloca, lo deja con flotar 0,25 y velocidad 0) ·
 *   atraques [{x, largo}] · medidas {largo, fondo, alto} · partes.
 */
VMBiblioteca.definir("puerto", /*META*/{
  "id": "puerto",
  "nombre": "Puerto de contenedores",
  "categoria": "lugares",
  "etiquetas": ["puerto", "muelle", "terminal", "contenedores", "grua", "grua portico", "espigon", "escollera", "atraque", "costa", "mar", "naval", "comercio"],
  "descripcion": "Terminal de contenedores de bajo detalle: muelle con defensas y bitas, grúas pórtico con pluma y carro animables, patio de contenedores, torres de luz y espigón de escollera; atraques declarados para amarrar barcos.",
  "dimensiones": {"largo": 640, "ancho": 640, "alto": 78, "nota": "muelle de 640 m a 3 m sobre el agua, patio de 240 m, grúas de 78 m con pluma de 65 m sobre el agua, espigón de 320 m"},
  "apoyo": "nivel del agua (y = 0) en el centro del canto del muelle; el agua hacia −z",
  "requiere": ["flota"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "largo": {"defecto": 640, "tipo": "numero (m)"},
    "fondo": {"defecto": 240, "tipo": "numero (m)"},
    "alto": {"defecto": 3, "tipo": "numero (m)"},
    "gruas": {"defecto": 4, "tipo": "numero"},
    "atraques": {"defecto": 3, "tipo": "numero"},
    "espigon": {"defecto": 320, "tipo": "numero (m)"},
    "pilas": {"defecto": 0.8, "tipo": "numero 0-1"},
    "colorGruas": {"defecto": null, "tipo": "color"},
    "colorSuelo": {"defecto": null, "tipo": "color"},
    "colores": {"defecto": null, "tipo": "lista de colores"},
    "luces": {"defecto": null, "tipo": "numero 0-1"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["terminal"],
  "presets": {
    "terminal_noche": {"luces": 1},
    "muelle_corto": {"largo": 380, "gruas": 2, "atraques": 1, "espigon": 0}
  },
  "animaciones": ["gruas[i].pluma", "gruas[i].carro", "luces"],
  "muestras": [
    {"titulo": "terminal", "opciones": {}, "vista": {"az": 210, "el": 24}},
    {"titulo": "grúas y muelle", "opciones": {}, "vista": {"az": 160, "el": 12, "dist": 420}},
    {"titulo": "noche", "opciones": {"luces": 1}, "vista": {"az": 200, "el": 18}}
  ]
}/*FIN_META*/, function (K, op) {
  const N = window.VMNaval, { THREE } = K, G = N.G;
  const g = new THREE.Group(); g.name = "puerto";
  const Lq = op.largo, Fd = op.fondo, H = op.alto, bajo = op.detalle === "bajo";
  const noche = /nocturno/.test(K.tema.nombre);
  const t = N.taller(K, { detalle: op.detalle });
  const cSuelo = K.color(op.colorSuelo || K.mezcla("neutro", "claro", 0.35)), cHorm = K.mezcla(cSuelo, "claro", 0.25);
  const cG = op.colorGruas || "secundario", cRoca = K.mezcla("neutro", "oscuro", 0.3);
  const rnd = K.aleatorio(op.semilla * 13 + 5);

  // ---- muelle y patio: losa con talud al fondo (se hunde bajo el suelo de la costa) y canto vertical al agua
  const forma = [[-Lq / 2, 0], [Lq / 2, 0], [Lq / 2, Fd], [-Lq / 2, Fd]];
  t.planta("pintura", forma, -18, H, { color: cHorm, bisel: 0.3 });
  const talud = new THREE.BufferGeometry(), tp = [];
  const q = (a, b, c, d) => tp.push(...a, ...b, ...c, ...a, ...c, ...d);
  q([-Lq / 2, H, Fd], [-Lq / 2, -4, Fd + 30], [Lq / 2, -4, Fd + 30], [Lq / 2, H, Fd]);
  talud.setAttribute("position", new THREE.Float32BufferAttribute(tp, 3)); talud.computeVertexNormals();
  t.add("mate", talud, { color: K.mezcla(cSuelo, "tierra" in K.tema.paleta ? K.tema.paleta.tierra[1] : "#5b4331", 0.4) });
  // pavimento del patio (más oscuro) y franja del cantil
  t.caja("mate", [-Lq / 2 + 2, Lq / 2 - 2], [H, H + 0.04], [50, Fd - 4], { color: K.mezcla(cSuelo, "oscuro", 0.25), r: 0 });
  t.caja("mate", [-Lq / 2, Lq / 2], [H, H + 0.05], [0, 1.2], { color: "acento", r: 0 });
  // carriles de las grúas
  for (const z of [6, 36]) t.caja("metal", [-Lq / 2 + 4, Lq / 2 - 4], [H, H + 0.12], [z - 0.3, z + 0.3], { color: "oscuro", r: 0 });
  // defensas en el canto y bitas
  const nB = Math.floor(Lq / 24);
  for (let i = 0; i <= nB; i++) {
    const x = -Lq / 2 + 12 + i * 24;
    if (x > Lq / 2 - 6) break;
    t.caja("mate", [x - 1.2, x + 1.2], [H - 3.2, H - 0.4], [-1.1, 0], { color: "#1d1e20", r: 0.3 });
    t.cil("metal", 0.35, 0.8, [x + 6, H + 0.4, 1.5], { color: "oscuro" }); t.cil("metal", 0.5, 0.12, [x + 6, H + 0.86, 1.5], { color: "oscuro" });
  }
  // escollera en los extremos del muelle (talud de piedra hacia el agua)
  const rocas = [];
  for (const s of [1, -1]) for (let k = 0; k < (bajo ? 60 : 160); k++) {
    const z = rnd() * (Fd + 20) - 10, u = rnd();
    rocas.push([s * (Lq / 2 + u * 14), H - u * (H + 6), z, 1.4 + rnd() * 1.6]);
  }
  // espigón: escollera con espaldón de hormigón, desde el extremo −x hacia el mar y luego hacia +x
  if (op.espigon > 0) {
    const via = [[-Lq / 2 - 10, 20], [-Lq / 2 - 10, -op.espigon], [-Lq / 2 + op.espigon * 0.55, -op.espigon - 40]];
    for (let i = 0; i + 1 < via.length; i++) {
      const a = via[i], b = via[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
      const nuc = new THREE.CylinderGeometry(1, 1, l, 4, 1); nuc.rotateX(Math.PI / 2); nuc.scale(16, 6, 1);
      t.add("mate", nuc, { pos: [(a[0] + b[0]) / 2, -2, (a[1] + b[1]) / 2], rot: [0, ang / G, 0], color: cRoca });
      t.caja("pintura", [-2.5, 2.5], [0, 3.6], [-l / 2, l / 2], { color: cHorm, r: 0.4, pos: [(a[0] + b[0]) / 2, 2.2, (a[1] + b[1]) / 2], rot: [0, ang / G, 0] });
      const nr = Math.round(l / (bajo ? 5 : 1.1));
      for (let k = 0; k < nr; k++) {
        const u = (k + rnd() * 0.5) / nr, lado = rnd() < 0.5 ? 1 : -1, d = 3.2 + rnd() * 11.5;
        const px = mixp(a[0], b[0], u) + Math.cos(ang) * lado * d, pz = mixp(a[1], b[1], u) - Math.sin(ang) * lado * d;
        rocas.push([px, 4 - d * 0.375 + 0.4, pz, 2.2 + rnd() * 2.2]);      // escollera apoyada en el talud del núcleo
      }
    }
    // codo y morro: núcleo cónico y espaldón redondo para que los tramos no queden abiertos
    for (const p of via.slice(1)) { const cono = new THREE.ConeGeometry(16, 6, 14); t.add("mate", cono, { pos: [p[0], 1, p[1]], color: cRoca }); t.cil("pintura", 2.5, 3.6, [p[0], 4, p[1]], { color: cHorm }); for (let k = 0; k < 18; k++) { const a2 = rnd() * 6.283, d = 3 + rnd() * 11; rocas.push([p[0] + Math.cos(a2) * d, 4 - d * 0.375 + 0.4, p[1] + Math.sin(a2) * d, 2.2 + rnd() * 2.2]); } }
    t.farol([via[2][0], 9, via[2][1]], "#2aff6a", { r: 0.5, grupo: "nav" });
    t.cil("pintura", 1.1, 6, [via[2][0], 6, via[2][1]], { color: "claro" });
  }
  function mixp(a, b, u) { return a + (b - a) * u; }
  const im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), K.mat("mate", "#ffffff", { flatShading: true }), rocas.length);
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler();
  rocas.forEach((r, i) => { e.set(rnd() * 3, rnd() * 3, rnd() * 3); qq.setFromEuler(e); m4.compose(new THREE.Vector3(r[0], r[1], r[2]), qq, new THREE.Vector3(r[3], r[3] * 0.75, r[3] * 0.9)); im.setMatrixAt(i, m4); im.setColorAt(i, K.mezcla(cRoca, "claro", rnd() * 0.25)); });
  im.castShadow = true; im.receiveShadow = true; im.name = "rocas"; g.add(im);

  // ---- patio de contenedores (pilas instanciadas)
  const cols = op.colores || [].concat(K.tema.paleta.carroceria || [], ["primario", "secundario", "acento", "neutro", "claro"]);
  const pilas = [];
  for (let bx = -Lq / 2 + 40; bx < Lq / 2 - 60; bx += 70) for (let bz = 62; bz < Fd - 24; bz += 34) {
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
      if (K.hash(bx * 7 + bz * 3 + r * 31 + c, op.semilla) > op.pilas) continue;
      const h = 1 + Math.floor(K.hash(bx + bz * 11 + r * 5 + c * 17, op.semilla + 1) * 4.99);
      const ci = Math.floor(K.hash(bx * 3 + r, op.semilla + 2 + c) * cols.length);
      pilas.push([bx + c * 12.9, h, bz + r * 2.7, K.mezcla(cols[ci], "claro", 0.1)]);
    }
  }
  const imC = new THREE.InstancedMesh(new THREE.BoxGeometry(12.19, 1, 2.44), K.mat("pintura", "#ffffff", { map: N.__texCont || null, roughness: 0.6 }), pilas.length);
  pilas.forEach((p, i) => { m4.compose(new THREE.Vector3(p[0], H + (p[1] * 2.59) / 2, p[2]), new THREE.Quaternion(), new THREE.Vector3(1, p[1] * 2.59, 1)); imC.setMatrixAt(i, m4); imC.setColorAt(i, p[3]); });
  imC.castShadow = true; imC.receiveShadow = true; imC.name = "pilas"; g.add(imC);

  // ---- torres de luz
  for (let x = -Lq / 2 + 60; x < Lq / 2 - 30; x += 120) for (const z of [56, Fd - 30]) {
    t.cil("metal", 0.5, 32, [x, H + 16, z], { color: "neutro", r2: 0.35 });
    t.caja("metal", [x - 2.4, x + 2.4], [H + 31.5, H + 33], [z - 0.6, z + 0.6], { color: "oscuro", r: 0.1 });
    t.farol([x, H + 31.2, z - 0.8], "#ffe2b0", { grupo: "cub", r: 0.6 });
  }

  // ---- fusionar lo estático
  const M = {
    pintura: K.mat("pintura", "#ffffff", { vertexColors: true, clearcoat: 0.1, roughness: 0.6 }), mate: K.mat("mate", "#ffffff", { vertexColors: true }),
    metal: K.mat("metal", "#ffffff", { vertexColors: true, roughness: 0.45 }), vidrio: K.mat("vidrio", "vidrio"),
    luzNav: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), luzCub: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  };
  function fundir(tt, padre) {
    for (const k in tt.canales) { const geo = K.fusionar(tt.canales[k]); const m = K.malla(geo, M[k] || M.pintura, !/^luz/.test(k)); m.name = "puerto-" + k; padre.add(m); }
  }
  fundir(t, g);
  const hal = []; for (const gr of ["nav", "cub"]) for (const h of t.halos[gr]) hal.push(h);
  const hg = new THREE.BufferGeometry(); hg.setAttribute("position", new THREE.Float32BufferAttribute(hal.flatMap((h) => h.pos), 3)); hg.setAttribute("color", new THREE.Float32BufferAttribute(hal.flatMap((h) => [h.color.r, h.color.g, h.color.b]), 3));
  const halos = new THREE.Points(hg, new THREE.PointsMaterial({ size: 9, map: N.texHalo(K), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  halos.frustumCulled = false; halos.name = "puerto-halos"; g.add(halos);

  // ---- grúas pórtico (cada una: pórtico fijo + pluma que gira en la bisagra + carro)
  const gruas = [], nG = Math.max(0, Math.round(op.gruas));
  for (let i = 0; i < nG; i++) {
    const x0 = -Lq * 0.36 + (i * Lq * 0.62) / Math.max(1, nG - 1 || 1);
    const tg = N.taller(K, { detalle: op.detalle });
    for (const z of [6, 36]) for (const s of [-1, 1]) { tg.barra("pintura", [x0 + s * 9, H, z], [x0 + s * 8, H + 44, z], 1.6, { color: cG }); tg.caja("metal", [x0 + s * 9 - 2, x0 + s * 9 + 2], [H, H + 2], [z - 1.4, z + 1.4], { color: "oscuro", r: 0.2 }); }
    for (const s of [-1, 1]) tg.barra("pintura", [x0 + s * 8, H + 44, 6], [x0 + s * 8, H + 44, 36], 1.8, { color: cG });
    for (const z of [6, 36]) tg.barra("pintura", [x0 - 8, H + 44, z], [x0 + 8, H + 44, z], 1.6, { color: cG });
    for (const s of [-1, 1]) { tg.barra("pintura", [x0 + s * 8, H + 44, 36], [x0 + s * 3, H + 72, 24], 1.1, { color: cG }); tg.barra("pintura", [x0 + s * 8, H + 44, 6], [x0 + s * 3, H + 72, 24], 1.1, { color: cG }); }
    tg.caja("pintura", [x0 - 4, x0 + 4], [H + 44, H + 48], [36, 58], { color: cG, r: 0.3 });
    tg.caja("pintura", [x0 - 5, x0 + 5], [H + 46, H + 50], [20, 34], { color: "claro", r: 0.3 });
    const grupo = new THREE.Group(); grupo.name = "grua"; g.add(grupo); fundir(tg, grupo);
    // pluma (desde la bisagra en z = 6 hacia el agua) con tirantes al ápice
    const tp2 = N.taller(K, { detalle: op.detalle });
    for (const s of [-1, 1]) tp2.barra("pintura", [s * 3.2, 0, 0], [s * 3.2, 0, -64], 1.4, { color: cG });
    for (let z = -6; z > -64; z -= 8) tp2.barra("pintura", [-3.2, 0, z], [3.2, 0, z], 0.5, { color: cG });
    const pluma = new THREE.Group(); pluma.position.set(x0, H + 47, 6); grupo.add(pluma); fundir(tp2, pluma);
    const tir = new THREE.Group(); grupo.add(tir);
    const carro = K.malla(new THREE.BoxGeometry(6, 2.4, 5), K.mat("pintura", "claro")); pluma.add(carro);
    const cable = K.malla(new THREE.CylinderGeometry(0.08, 0.08, 1, 4), K.mat("metal", "oscuro"), false); carro.add(cable);
    const spreader = K.malla(new THREE.BoxGeometry(2.6, 0.6, 12.5), K.mat("pintura", "acento")); carro.add(spreader);
    const tirantes = K.malla(new THREE.BufferGeometry(), M.metal, false); tirantes.name = "tirantes"; grupo.add(tirantes);
    gruas.push({ pluma: 0, carro: 0.4, grupo, _p: pluma, _c: carro, _cab: cable, _sp: spreader, _x: x0, _tir: tirantes });
  }
  const api = { gruas, luces: op.luces === null || op.luces === undefined ? (noche ? 1 : 0) : op.luces, medidas: { largo: Lq, fondo: Fd, alto: H } };
  const nA = Math.max(1, Math.round(op.atraques));
  api.atraques = []; for (let i = 0; i < nA; i++) api.atraques.push({ x: -Lq / 2 + (Lq * (i + 0.5)) / nA, largo: Lq / nA - 10 });
  api.atraque = function (i, barco) {
    const a = api.atraques[Math.max(0, Math.min(nA - 1, i))];
    const B = barco ? barco.medidas.manga : 40;
    const p = [g.position.x + a.x, g.position.y, g.position.z - B / 2 - 1.5];
    const r = { pos: p, rumbo: 90, largo: a.largo };
    if (barco) {
      barco.grupo.position.set(p[0], barco.grupo.position.y, p[2]); barco.grupo.rotation.y = 90 * G;   // estribor (−x del barco) contra el muelle
      barco.flotar = 0.25; barco.velocidad = 0;
    }
    return r;
  };
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  K.alCuadro(() => {
    M.luzCub.color.setScalar(api.luces > 0 ? 0.3 + 2 * K.clamp(api.luces, 0, 1) : 0.08);
    M.luzNav.color.setScalar(api.luces > 0 ? 0.3 + 2 * K.clamp(api.luces, 0, 1) : 0.08);
    halos.material.opacity = K.clamp(api.luces, 0, 1) * 0.8;
    for (const gr of gruas) {
      gr._p.rotation.x = K.clamp(gr.pluma, 0, 1) * 80 * G;
      const zc = -6 - 54 * K.clamp(gr.carro, 0, 1);
      gr._c.position.set(0, -1.6, zc);
      const caida = (H + 47 - 1.6) - (H + 2) - 18 * (1 - K.clamp(gr.pluma, 0, 1) * 0);
      gr._cab.scale.y = caida * 0.5; gr._cab.position.y = -caida * 0.25; gr._sp.position.y = -caida * 0.5;
      // tirantes: del ápice a la punta de la pluma (se recalculan con la pluma)
      tmpA.set(0, 0, -64).applyEuler(gr._p.rotation).add(gr._p.position);
      tmpB.set(gr._x, H + 72, 24);
      const pts = [tmpB.x - 3, tmpB.y, tmpB.z, tmpA.x - 3, tmpA.y, tmpA.z, tmpB.x + 3, tmpB.y, tmpB.z, tmpA.x + 3, tmpA.y, tmpA.z];
      const geo = gr._tir.geometry;
      if (!geo.userData.hecha) {
        const gg = new THREE.CylinderGeometry(0.25, 0.25, 1, 5); gg.translate(0, 0.5, 0); gr._tir.geometry = K.fusionar([gg, gg.clone()]); gr._tir.geometry.userData.hecha = true; gr._tir.geometry.userData.base = gr._tir.geometry.attributes.position.array.slice();
      }
      const g2 = gr._tir.geometry, base = g2.userData.base, pa = g2.attributes.position, n2 = base.length / 6;
      for (let k = 0; k < 2; k++) {
        const a = new THREE.Vector3(pts[k * 6], pts[k * 6 + 1], pts[k * 6 + 2]), b = new THREE.Vector3(pts[k * 6 + 3], pts[k * 6 + 4], pts[k * 6 + 5]);
        const d = b.clone().sub(a), l = d.length(), qd = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        for (let j = 0; j < n2; j++) { const o = (k * n2 + j) * 3; const v = new THREE.Vector3(base[o], base[o + 1] * l, base[o + 2]).applyQuaternion(qd).add(a); pa.setXYZ(k * n2 + j, v.x, v.y, v.z); }
      }
      pa.needsUpdate = true; g2.computeVertexNormals(); g2.computeBoundingSphere();
    }
  });
  api.partes = { rocas: im, pilas: imC, halos };
  api.grupo = g;
  return api;
});
