/* BIBLIOTECA · aeropuerto — aeropuerto genérico que se lee en planos amplios y aéreos: una o dos pistas (pieza
 * pista), calles de rodaje con eje y luces, plataforma con puestos marcados, terminal (cuerpo principal con techo
 * curvo y espigones con mangas), torre de control acristalada, hangares, estacionamiento de autos, acceso vial, vallado, luces de pista y de plataforma encendibles y aviones estacionados opcionales (avion_comercial
 * en detalle bajo, por semilla). No trae suelo propio: el perímetro es el suelo de `entorno` (pasto), así que no hay
 * borde rectangular. Créalo DESPUÉS de entorno con alcance ≥ api.alcanceEntorno (aerodromo 3000, regional 8000,
 * internacional 16000 m) y mantén la cámara dentro de radioSeguro.
 * Origen: centro de la pista principal; pista principal en el eje z local; terminal hacia +x; `rumbo` gira todo.
 * Requiere pista.js y avion_comercial.js (cárgalos antes). Solo usa V.
 *
 * const ap = VMBiblioteca.crear("aeropuerto", {en: V, tamano: "regional", aviones: 4, luces: 1}).api;
 * Parámetros: tamano (aerodromo | regional | internacional) · rumbo (°) · aviones (n estacionados) · luces (0…1)
 *   · ventanas (0…1, terminal y torre encendidas) · semilla · detalle.
 * api: luces, ventanas (ANIMABLES) · pista(i) → {api (de la pieza pista: cabecera(0|1) → umbral, desde, toque,
 *   rumbo), umbrales: [[x,z], [x,z]], rumbo, largo, ancho} · puesto(i) → {parada: [x,z] (rueda de morro), rumbo
 *   (° del avión estacionado, morro a la terminal), manga} · puestos (n) · estacionar(avionApi, i) coloca el avión
 *   en el puesto y le acopla la manga · ruta(nombre, {puesto, pista, cabecera}) → [[x,z], …] en el mundo:
 *   "retroceso" (empuje desde el puesto hasta la calle; usa recorrer({suelo: true, reversa: true})),
 *   "rodaje_a_pista" (de la calle frente al puesto hasta el inicio de carrera), "pista_a_puesto" (de la salida
 *   rápida al puesto) · aviones (apis estacionados) · alcanceEntorno · radio (m del recinto) · aMundo([x,z]).
 */
VMBiblioteca.definir("aeropuerto", /*META*/{
  "id": "aeropuerto",
  "nombre": "Aeropuerto",
  "categoria": "lugares",
  "etiquetas": ["aeropuerto", "aerodromo", "terminal", "pista", "torre de control", "hangar", "plataforma", "manga", "avion", "vuelo", "viaje"],
  "descripcion": "Aeropuerto a escala real (aeródromo, regional o internacional) con pistas, rodajes, plataforma con puestos, terminal con mangas, torre, hangares, luces encendibles y aviones estacionados; rutas de rodaje y puestos para animar.",
  "dimensiones": {"largo": 3000, "ancho": 900, "alto": 32, "nota": "regional; aerodromo 1300 × 450; internacional 4200 × 2700 (largo × ancho × torre, m)"},
  "apoyo": "suelo; origen en el centro de la pista principal; pista en el eje z; terminal hacia +x",
  "plato": "lugar",
  "requiere": ["pista", "avion_comercial"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "tamano": {"defecto": "regional", "tipo": "texto", "opciones": ["aerodromo", "regional", "internacional"]},
    "rumbo": {"defecto": 0, "tipo": "numero"},
    "aviones": {"defecto": 3, "tipo": "numero"},
    "luces": {"defecto": 0, "tipo": "numero 0-1"},
    "ventanas": {"defecto": 0, "tipo": "numero 0-1"},
    "semilla": {"defecto": 1, "tipo": "numero"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]}
  },
  "variantes": ["aerodromo", "regional", "internacional"],
  "presets": {
    "aerodromo": {"tamano": "aerodromo", "aviones": 2},
    "regional": {"tamano": "regional", "aviones": 4},
    "internacional": {"tamano": "internacional", "aviones": 8},
    "noche": {"tamano": "regional", "aviones": 4, "luces": 1, "ventanas": 1}
  },
  "animaciones": ["luces", "ventanas", "estacionar", "ruta"],
  "muestras": [
    {"titulo": "aeródromo", "opciones": {"tamano": "aerodromo"}, "vista": {"az": 120, "el": 38, "dist": 1500}},
    {"titulo": "regional", "opciones": {"tamano": "regional", "aviones": 4}, "vista": {"az": 120, "el": 38, "dist": 3200}},
    {"titulo": "internacional", "opciones": {"tamano": "internacional", "aviones": 8}, "vista": {"az": 120, "el": 42, "dist": 6500}},
    {"titulo": "regional · noche", "opciones": {"tamano": "regional", "aviones": 4, "luces": 1, "ventanas": 1}, "vista": {"az": 120, "el": 30, "dist": 2600}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G, A = window.VMAviacion, alto = op.detalle !== "bajo";
  const g = new THREE.Group(); g.name = "aeropuerto"; g.rotation.y = (op.rumbo || 0) * G;
  const crearP = (id, o) => { const x = VMBiblioteca.crear(id, Object.assign({ en: V, tema: K.tema, agregar: false }, o)); return x.api; };
  // ---------------------------------------------------------------- trazado por tamaño
  // pistas: x del eje, largo, ancho, sep (eje de su calle de rodaje respecto del de la pista; sin rodaje: null)
  // plat: plataforma; TL: calle interior de la plataforma (paralela a la pista); term: cuerpo principal (cara a la
  // plataforma en x, fondo D, alto H); esp: espigones hacia la pista (z del eje, largo, ancho, alto, x de los puestos);
  // frente: puestos contra la cara del cuerpo principal; remotos: puestos sin manga.
  const T = {
    aerodromo: { pistas: [{ x: 0, largo: 1200, ancho: 30, sep: null }], plat: { x0: 60, x1: 185, z0: -280, z1: -110 }, TL: 80,
      term: { x: 185, z0: -260, z1: -190, D: 18, H: 7, plano: true }, esp: [],
      frente: [], remotos: [{ x: 150, z: -245 }, { x: 150, z: -200 }, { x: 150, z: -155 }], tipos: ["privado", "regional", "privado"],
      torre: { x: 200, z: -150, h: 16 }, hangares: [{ x: 215, z: -60, w: 36, d: 30, h: 10 }],
      parking: { x0: 212, x1: 262, z0: -270, z1: -185 }, camino: { x: 265, z0: -900, z1: 400, eje: "z" },
      valla: { x0: -70, x1: 300, z0: -720, z1: 720 }, alcance: 3000, radio: 700 },
    regional: { pistas: [{ x: 0, largo: 2500, ancho: 45, sep: 180 }], plat: { x0: 196, x1: 420, z0: -330, z1: 250 }, TL: 226,
      term: { x: 420, z0: -300, z1: 70, D: 42, H: 16 }, esp: [{ z: -125, L: 120, W: 18, H: 9, xs: [332, 378] }],
      frente: [-262, 20], remotos: [{ x: 345, z: 125 }, { x: 345, z: 190 }],
      tipos: ["pasillo_unico", "regional_jet", "pasillo_unico", "regional", "pasillo_unico", "regional_jet", "regional", "regional_jet"],
      torre: { x: 485, z: 150, h: 36 }, hangares: [{ x: 320, z: 430, w: 80, d: 60, h: 20 }],
      parking: { x0: 478, x1: 600, z0: -290, z1: 60 }, camino: { x: 620, z0: -1400, z1: 1400, eje: "z" },
      valla: { x0: -160, x1: 660, z0: -1480, z1: 1480 }, alcance: 8000, radio: 1500 },
    internacional: { pistas: [{ x: 0, largo: 4000, ancho: 60, sep: 220 }, { x: 1700, largo: 3400, ancho: 45, sep: -220 }],
      plat: { x0: 236, x1: 760, z0: -720, z1: 720 }, TL: 268,
      term: { x: 760, z0: -660, z1: 660, D: 80, H: 24 }, esp: [-420, 0, 420].map((z) => ({ z, L: 360, W: 26, H: 11, xs: [452, 530, 608, 686] })),
      frente: [], remotos: [],
      tipos: ["pasillo_unico", "fuselaje_ancho", "pasillo_unico", "jumbo", "pasillo_unico", "fuselaje_ancho", "regional_jet", "pasillo_unico"],
      torre: { x: 850, z: 780, h: 64 }, hangares: [{ x: 420, z: 1180, w: 110, d: 80, h: 28 }, { x: 560, z: 1180, w: 110, d: 80, h: 28 }],
      parking: { x0: 860, x1: 1030, z0: -420, z1: 420 }, camino: { x: 1065, z0: -860, z1: 860, eje: "z" },
      valla: { x0: -260, x1: 1960, z0: -2300, z1: 2300 }, alcance: 16000, radio: 3000 },
  }[op.tamano] || null;
  if (!T) throw new Error(`[aeropuerto] tamano «${op.tamano}» desconocido (aerodromo | regional | internacional)`);
  const y0 = 0.06, lerp = (a, b, u) => a + (b - a) * u;

  // ---------------------------------------------------------------- pistas
  const pistas = T.pistas.map((pp) => {
    const p = crearP("pista", { largo: pp.largo, ancho: pp.ancho, rodaje: pp.sep !== null, separacion: pp.sep || 180, luces: op.luces, detalle: op.detalle });
    p.grupo.position.x = pp.x; g.add(p.grupo); return { api: p, def: pp };
  });
  // ---------------------------------------------------------------- superficies pavimentadas
  const asf = K.color(K.tema.paleta.asfalto || "#3a3d42"), hormigon = K.mezcla("neutro", "claro", 0.12);
  const texH = V.textura(256, 256, (c, w, h) => {
    c.fillStyle = "#" + hormigon.getHexString(); c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(0,0,0,0.12)"; c.lineWidth = 2; for (let k = 0; k <= 4; k++) { c.beginPath(); c.moveTo(k * w / 4, 0); c.lineTo(k * w / 4, h); c.stroke(); c.beginPath(); c.moveTo(0, k * h / 4); c.lineTo(w, k * h / 4); c.stroke(); }
    const r = K.aleatorio(5); for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.05})`; c.fillRect(r() * w, r() * h, 3, 3); }
  }, { repetir: [1, 1] });
  const losa = (x0, x1, z0, z1, conc, col) => {
    const w = Math.abs(x1 - x0), l = Math.abs(z1 - z0), t = texH.clone(); t.repeat.set(w / 20, l / 20); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), K.mat("mate", conc ? "#ffffff" : col || asf, { map: conc ? t : null, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, unico: true }));
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y0, (z0 + z1) / 2); m.receiveShadow = true; g.add(m); return m;
  };
  const Pl = T.plat, p0 = T.pistas[0], rodX = p0.sep !== null ? p0.x + p0.sep : null;
  losa(Pl.x0, Pl.x1, Pl.z0, Pl.z1, true);
  if (rodX === null) losa(p0.ancho / 2, Pl.x0 + 2, (Pl.z0 + Pl.z1) / 2 - 12, (Pl.z0 + Pl.z1) / 2 + 12, false);
  else if (Pl.x0 > rodX + 12) losa(rodX, Pl.x0 + 2, Pl.z0 + 30, Pl.z1 - 30, false);
  if (T.pistas[1]) { const xr = T.pistas[1].x + T.pistas[1].sep; for (const z of [-1650, -920, 920, 1650]) losa(rodX - 8, xr + 8, z - 12, z + 12, false); }
  const amar = [], blancos = [], rojos = [];
  const rect = (l, x, z, w, ll) => l.push([x, z, w, ll]);
  const lineaX = (l, xa, xb, z, gr) => rect(l, (xa + xb) / 2, z, Math.abs(xb - xa), gr || 0.3);
  const lineaZ = (l, x, za, zb, gr) => rect(l, x, (za + zb) / 2, gr || 0.3, Math.abs(zb - za));
  lineaZ(amar, T.TL, Pl.z0 + 15, Pl.z1 - 15);                         // calle interior de la plataforma (continua)
  lineaZ(blancos, Pl.x0 + 1, Pl.z0, Pl.z1, 0.25);                       // borde de plataforma

  // ---------------------------------------------------------------- puestos
  const Tm = T.term, puestos = [];
  const dirDe = (rb) => [Math.sin(rb * G), Math.cos(rb * G)];
  // contra la cara del cuerpo principal (morro a +x)
  for (const z of T.frente) puestos.push({ parada: [Tm.x - 18, z], rumbo: 90, manga: true, rot: [Tm.x - 6, z - 17], calle: [T.TL + 30, z], e: null });
  // espigones: puestos a ambos lados, morro hacia el espigón
  for (const E of T.esp) for (const lado of [1, -1]) for (const x of E.xs) {
    const zP = E.z + lado * (E.W / 2 + 15), rumbo = lado > 0 ? 180 : 0;
    puestos.push({ parada: [x, zP], rumbo, manga: true, rot: [x - lado * 14, E.z + lado * (E.W / 2 + 3.5)], calle: [x, E.z + lado * (E.W / 2 + 95)], e: [-1, 0] });
  }
  for (const R of T.remotos) puestos.push({ parada: [R.x, R.z], rumbo: 90, manga: false, rot: null, calle: [T.TL + 30, R.z], e: null });
  for (const p of puestos) {
    const d = dirDe(p.rumbo), atras = [p.parada[0] - d[0] * 50, p.parada[1] - d[1] * 50];
    // línea de guiado (desde la calle hasta la parada), barra de parada y caja de seguridad
    if (Math.abs(d[0]) > 0.5) lineaX(amar, Math.min(p.calle[0], p.parada[0]), Math.max(p.calle[0], p.parada[0]) + 2, p.parada[1]);
    else lineaZ(amar, p.parada[0], Math.min(p.calle[1], p.parada[1]), Math.max(p.calle[1], p.parada[1]));
    if (Math.abs(d[0]) > 0.5) rect(amar, p.parada[0] + d[0] * 2, p.parada[1], 0.6, 8); else rect(amar, p.parada[0], p.parada[1] + d[1] * 2, 8, 0.6);
    const ex = Math.abs(d[0]) > 0.5;
    for (const s of [1, -1]) {
      if (ex) lineaX(rojos, atras[0], p.parada[0] + 6, p.parada[1] + s * 21, 0.25); else lineaZ(rojos, p.parada[0] + s * 21, Math.min(atras[1], p.parada[1] + d[1] * 6), Math.max(atras[1], p.parada[1] + d[1] * 6), 0.25);
    }
  }
  // calles entre espigones (eje amarillo) hasta la calle interior
  for (const E of T.esp) for (const lado of [1, -1]) lineaX(amar, T.TL, Tm.x - 30, E.z + lado * (E.W / 2 + 95));
  const inst = (lista, color) => {
    if (!lista.length) return;
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), K.mat("mate", color, { roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 }), lista.length);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion();
    lista.forEach(([x, z, w, l], i) => { M.compose(new THREE.Vector3(x, y0 + 0.01, z), q, new THREE.Vector3(w, 1, l)); m.setMatrixAt(i, M); });
    m.receiveShadow = true; g.add(m);
  };

  // ---------------------------------------------------------------- materiales de edificios
  const mTecho = K.mat("pintura", K.mezcla("claro", "neutro", 0.2), { roughness: 0.55, clearcoat: 0, metalness: 0.2 });
  const mMuro = K.mat("pintura", K.mezcla("claro", "neutro", 0.08), { roughness: 0.75, clearcoat: 0 });
  const mMetal = K.mat("metal", "metal");
  // fachada de vidrio: de día vidrio azulado con montantes; de noche franjas de piso encendidas, parejas (sin damero)
  const fachada = (emis) => V.textura(512, 256, (c, W, H) => {
    const pisos = 4, colsF = 24, r = K.aleatorio(17);
    c.fillStyle = emis ? "#000" : "#2a3a4c"; c.fillRect(0, 0, W, H);
    for (let j = 0; j < pisos; j++) {
      const y = (j / pisos) * H, h = H / pisos;
      if (emis) {
        const gr = c.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "rgba(255,226,176,0.55)"); gr.addColorStop(0.8, "rgba(255,236,200,0.95)"); gr.addColorStop(1, "rgba(255,226,176,0.7)");
        c.fillStyle = gr; c.fillRect(0, y + h * 0.1, W, h * 0.82);
        for (let i = 0; i < colsF; i++) { const k = 0.82 + r() * 0.18; c.fillStyle = `rgba(0,0,0,${1 - k})`; c.fillRect((i / colsF) * W, y + h * 0.1, W / colsF, h * 0.82); }
      } else {
        const gr = c.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "#5f7890"); gr.addColorStop(1, "#30435a");
        c.fillStyle = gr; c.fillRect(0, y + h * 0.1, W, h * 0.82);
      }
      c.fillStyle = emis ? "#000" : "#9aa6b2"; c.fillRect(0, y, W, h * 0.1);          // forjado
    }
    c.fillStyle = emis ? "rgba(0,0,0,0.85)" : "#8d99a6";
    for (let i = 0; i <= colsF; i++) c.fillRect((i / colsF) * W - 1.5, 0, 3, H);    // montantes
  }, { repetir: [1, 1] });
  const texF = fachada(false), texFE = fachada(true);
  for (const t of [texF, texFE]) { t.wrapS = THREE.RepeatWrapping; }
  const mVid = (rep) => { const a = texF.clone(), b = texFE.clone(); a.repeat.set(rep, 1); b.repeat.set(rep, 1); a.needsUpdate = b.needsUpdate = true; return K.mat("vidrio", "#ffffff", { map: a, emissive: "#ffffff", emissiveMap: b, emissiveIntensity: 0, unico: true, roughness: 0.1, metalness: 0.3 }); };
  const vidrios = [];
  const caja = (w, h, d, x, y, z, mats) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  // techo curvo: losa subdividida y arqueada a lo ancho
  const techoCurvo = (w, d, x, y, z, flecha) => {
    const geo = new THREE.BoxGeometry(w, 0.8, d, 16, 1, 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5; p.setY(i, p.getY(i) + flecha * Math.sin(Math.PI * u)); }
    geo.computeVertexNormals(); const m = K.malla(geo, mTecho); m.position.set(x, y, z); g.add(m); return m;
  };

  // ---------------------------------------------------------------- terminal: cuerpo principal + espigones
  {
    const L = Tm.z1 - Tm.z0, mv = mVid(L / 40); vidrios.push(mv);
    // BoxGeometry: [+x, -x, +y, -y, +z, -z]; vidrio a la plataforma (-x) y al acceso (+x)
    caja(Tm.D, Tm.H, L, Tm.x + Tm.D / 2, Tm.H / 2, (Tm.z0 + Tm.z1) / 2, [mv, mv, mTecho, mMuro, mMuro, mMuro]);
    if (Tm.plano) caja(Tm.D + 4, 0.8, L + 4, Tm.x + Tm.D / 2, Tm.H + 0.4, (Tm.z0 + Tm.z1) / 2, mTecho);
    else techoCurvo(Tm.D + 14, L + 10, Tm.x + Tm.D / 2, Tm.H + 0.4, (Tm.z0 + Tm.z1) / 2, Tm.D * 0.12);
    for (const E of T.esp) {
      const mE = mVid(E.L / 40); vidrios.push(mE);
      const xm = Tm.x - E.L / 2;
      // espigón: cara larga en ±z (índices 4 y 5) acristalada
      caja(E.L, E.H, E.W, xm, E.H / 2, E.z, [mMuro, mMuro, mTecho, mMuro, mE, mE]);
      const tE = new THREE.BoxGeometry(E.L + 2, 0.7, E.W + 3); const mt = K.malla(tE, mTecho); mt.position.set(xm, E.H + 0.35, E.z); g.add(mt);
    }
    // acceso: calzada frente a la fachada de tierra
    losa(Tm.x + Tm.D + 2, Tm.x + Tm.D + 20, Tm.z0 - 30, Tm.z1 + 30, false);
  }
  // ---------------------------------------------------------------- estacionamiento de autos y camino
  {
    const Pk = T.parking; losa(Pk.x0, Pk.x1, Pk.z0, Pk.z1, false);
    const C = T.camino; if (C.eje === "z") losa(C.x - 6, C.x + 6, C.z0, C.z1, false); else losa(C.x0, C.x1, C.z - 6, C.z + 6, false);
    losa(Pk.x1, C.x, (Pk.z0 + Pk.z1) / 2 - 6, (Pk.z0 + Pk.z1) / 2 + 6, false);
    const filas = Math.floor((Pk.x1 - Pk.x0 - 10) / 16), plazas = Math.floor((Pk.z1 - Pk.z0 - 6) / 2.6), autos = [];
    for (let f = 0; f < filas; f++) for (let k = 0; k < plazas; k++) {
      const x = Pk.x0 + 8 + f * 16 + (f % 2 ? 9 : 2.6), z = Pk.z0 + 3 + k * 2.6;
      rect(blancos, Pk.x0 + 8 + f * 16 + (f % 2 ? 9 : 2.6), z - 1.3, 5, 0.12);
      if (K.hash(f * 977 + k, op.semilla) < 0.72) autos.push([x, z + 0.0, K.hash(f * 31 + k, op.semilla + 2)]);
    }
    if (autos.length) {
      const geoA = V.caja(4.4, 1.45, 1.8, { radio: 0.4 }).geometry; geoA.rotateY(Math.PI / 2); geoA.translate(0, 0.75, 0);
      const im = new THREE.InstancedMesh(geoA, K.mat("pintura", "#ffffff", { clearcoat: 0.6 }), autos.length);
      const lst = K.tema.paleta.carroceria || ["#c83a2e", "#2f5fb3", "#e8e9ec"], M = new THREE.Matrix4(), col = new THREE.Color();
      autos.forEach(([x, z, h], i) => { M.makeTranslation(x, y0, z); im.setMatrixAt(i, M); im.setColorAt(i, col.set(lst[Math.floor(h * lst.length)])); });
      im.castShadow = true; g.add(im);
    }
  }
  inst(amar, "#e0b032"); inst(blancos, K.mezcla("claro", "#ffffff", 0.4)); inst(rojos, "#c0392b");

  // ---------------------------------------------------------------- torre de control
  const To = T.torre, torre = new THREE.Group(); torre.position.set(To.x, 0, To.z); g.add(torre);
  const rT = Math.max(1.4, To.h * 0.045), hc = Math.max(3, To.h * 0.08);
  torre.add(K.malla(new THREE.CylinderGeometry(rT * 0.85, rT * 1.15, To.h, 20).translate(0, To.h / 2, 0), mMuro));
  const base = K.malla(new THREE.BoxGeometry(rT * 7, Math.min(8, To.h * 0.2), rT * 5), mMuro); base.position.y = Math.min(8, To.h * 0.2) / 2; torre.add(base);
  const piso = K.malla(new THREE.CylinderGeometry(rT * 2.0, rT * 1.4, 1.6, 8), mMuro); piso.position.y = To.h - 0.6; torre.add(piso);
  const mCab = K.mat("vidrio", "#2b3c50", { emissive: "#bfe0ff", emissiveIntensity: 0, unico: true, roughness: 0.04, metalness: 0.5, clearcoat: 1 });
  const cabT = K.malla(new THREE.CylinderGeometry(rT * 2.25, rT * 1.85, hc, 8, 1, true), mCab); cabT.position.y = To.h + 0.2 + hc / 2; torre.add(cabT);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8, mu = K.malla(new THREE.BoxGeometry(0.18, hc, 0.18), mMetal); mu.position.set(Math.cos(a) * rT * 2.04, To.h + 0.2 + hc / 2, Math.sin(a) * rT * 2.04); mu.rotation.y = -a; mu.rotation.z = 0.07; torre.add(mu); }
  const tapa = K.malla(new THREE.CylinderGeometry(rT * 2.55, rT * 2.3, 1.0, 8), mTecho); tapa.position.y = To.h + 0.2 + hc + 0.5; torre.add(tapa);
  const faro = A.luz("#ff3020", 3 + To.h * 0.05); faro.position.y = To.h + hc + 4.2; torre.add(faro);
  const ant = K.malla(new THREE.CylinderGeometry(0.08, 0.08, 4, 6), mMetal); ant.position.y = To.h + hc + 2.4; torre.add(ant);

  // ---------------------------------------------------------------- hangares
  const mPorton = K.mat("pintura", K.mezcla("claro", "primario", 0.15), { roughness: 0.55, clearcoat: 0 });
  for (const H of T.hangares) {
    const hg = new THREE.Group(); hg.position.set(H.x, 0, H.z); g.add(hg);
    const cj = K.malla(new THREE.BoxGeometry(H.w, H.h * 0.7, H.d), mMuro); cj.position.y = H.h * 0.35; hg.add(cj);
    const arco = K.malla(new THREE.CylinderGeometry(H.w / 2, H.w / 2, H.d, 24, 1, false, -Math.PI / 2, Math.PI), mTecho); arco.rotation.x = Math.PI / 2; arco.scale.set(1, 1, (H.h * 0.3) / (H.w / 2)); arco.position.y = H.h * 0.7; hg.add(arco);
    const nP = 6;
    for (let k = 0; k < nP; k++) { const pz = K.malla(new THREE.BoxGeometry(0.3, H.h * 0.66, H.d / nP - 0.4), mPorton); pz.position.set(-H.w / 2 - 0.2, H.h * 0.33, -H.d / 2 + (k + 0.5) * (H.d / nP)); hg.add(pz); }
    losa(H.x - H.w / 2 - 60, H.x - H.w / 2, H.z - H.d / 2 - 5, H.z + H.d / 2 + 5, true);
    if (rodX !== null) losa(rodX, H.x - H.w / 2 - 58, H.z - 12, H.z + 12, false);
  }
  // ---------------------------------------------------------------- vallado perimetral (postes + malla translúcida)
  if (alto) {
    const Vl = T.valla, hV = 2.4, paso = 8, lados = [[Vl.x0, Vl.z0, Vl.x1, Vl.z0], [Vl.x1, Vl.z0, Vl.x1, Vl.z1], [Vl.x1, Vl.z1, Vl.x0, Vl.z1], [Vl.x0, Vl.z1, Vl.x0, Vl.z0]];
    const posts = []; let n = 0;
    for (const [xa, za, xb, zb] of lados) { const Ld = Math.hypot(xb - xa, zb - za), k = Math.floor(Ld / paso); for (let i = 0; i < k; i++) posts.push([lerp(xa, xb, i / k), lerp(za, zb, i / k)]); }
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, hV, 5).translate(0, hV / 2, 0), mMetal, posts.length), M = new THREE.Matrix4();
    posts.forEach(([x, z]) => { M.makeTranslation(x, 0, z); im.setMatrixAt(n++, M); }); g.add(im);
    const tx = V.textura(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = "rgba(200,205,210,0.9)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke(); c.fillStyle = "rgba(200,205,210,1)"; c.fillRect(0, 0, w, 3); });
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    for (const [xa, za, xb, zb] of lados) {
      const Ld = Math.hypot(xb - xa, zb - za), t = tx.clone(); t.repeat.set(Ld / 0.8, hV / 0.8); t.needsUpdate = true;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(Ld, hV), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.4 }));
      m.position.set((xa + xb) / 2, hV / 2, (za + zb) / 2); m.rotation.y = Math.atan2(-(zb - za), xb - xa); g.add(m);
    }
  }
  // ---------------------------------------------------------------- postes de iluminación de plataforma + charcos de luz
  const hPoste = op.tamano === "aerodromo" ? 12 : 25, postesP = [];
  for (let z = Pl.z0 + 40; z <= Pl.z1 - 40; z += 140) postesP.push([T.TL + 12, z]);
  for (const E of T.esp) postesP.push([Tm.x - E.L - 15, E.z]);
  const postes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, hPoste, 8).translate(0, hPoste / 2, 0), mMetal, postesP.length);
  const cabezas = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 0.8, 1.6), K.mat("plastico", "#d8dade", { emissive: "#fff2d8", emissiveIntensity: 0, unico: true }), postesP.length);
  const charcoM = new THREE.MeshBasicMaterial({ map: A.texHalo(), color: 0xffe9c4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -20 });
  const charcos = [], M4 = new THREE.Matrix4();
  postesP.forEach(([x, z], k) => {
    M4.makeTranslation(x, 0, z); postes.setMatrixAt(k, M4); M4.makeTranslation(x, hPoste, z); cabezas.setMatrixAt(k, M4);
    const ch = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), charcoM); ch.rotation.x = -Math.PI / 2; ch.position.set(x + 25, y0 + 0.03, z); ch.scale.setScalar(hPoste * 6); ch.renderOrder = 3; g.add(ch); charcos.push(ch);
  });
  g.add(postes, cabezas);

  // ---------------------------------------------------------------- mangas de embarque
  const mManga = K.mat("pintura", K.mezcla("claro", "neutro", 0.3), { roughness: 0.5, clearcoat: 0.2 });
  const mangas = [];
  puestos.forEach((p, i) => {
    if (!p.manga) return;
    const rot = new THREE.Vector3(p.rot[0], 0, p.rot[1]);
    const gm = new THREE.Group(); g.add(gm);
    const rotonda = K.malla(new THREE.CylinderGeometry(2.4, 2.4, 4.2, 12), mManga); rotonda.position.set(rot.x, 4.2, rot.z); gm.add(rotonda);
    const pieR = K.malla(new THREE.CylinderGeometry(0.6, 0.7, 2.1, 8), mMetal); pieR.position.set(rot.x, 1.05, rot.z); gm.add(pieR);
    const tunel = K.malla(new THREE.BoxGeometry(1, 3.0, 3.0), mManga); gm.add(tunel);
    const cab = K.malla(V.caja(4, 3.4, 3.6, { radio: 0.3 }).geometry, mManga); gm.add(cab);
    const pata = K.malla(new THREE.CylinderGeometry(0.25, 0.25, 1, 6), mMetal); gm.add(pata);
    const rueda = K.malla(V.caja(2.2, 0.8, 1.2, { radio: 0.2 }).geometry, K.mat("goma", "#1b1c1f")); gm.add(rueda);
    const m = { gm, rot };
    m.apuntar = (fin) => {
      const a = new THREE.Vector3(rot.x, 4.4, rot.z), b = new THREE.Vector3().fromArray(fin).add(new THREE.Vector3(0, 1.4, 0));
      const d = b.clone().sub(a), Lm = Math.max(2, d.length() - 2.2), u = d.clone().normalize();
      tunel.scale.set(Lm, 1, 1); tunel.position.copy(a).addScaledVector(u, Lm / 2); tunel.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), u);
      cab.position.copy(a).addScaledVector(u, Lm + 1.6); cab.quaternion.copy(tunel.quaternion);
      const pp = a.clone().addScaledVector(u, Lm * 0.72); pata.scale.y = pp.y; pata.position.set(pp.x, pp.y / 2, pp.z); rueda.position.set(pp.x, 0.4, pp.z); rueda.quaternion.copy(tunel.quaternion);
    };
    // en espera: hacia donde queda la puerta delantera de un pasillo único
    const d = dirDe(p.rumbo), izq = [d[1], -d[0]];
    m.apuntar([p.parada[0] + d[0] * 1.3 + izq[0] * 5.5, 3.2, p.parada[1] + d[1] * 1.3 + izq[1] * 5.5]);
    mangas[i] = m;
  });

  // ---------------------------------------------------------------- aviones estacionados
  const aviones = [];
  const api = { luces: op.luces, ventanas: op.ventanas };
  g.updateMatrixWorld(true);
  api.aMundo = (p) => { g.updateMatrixWorld(true); const v = new THREE.Vector3(p[0], 0, p[1]).applyMatrix4(g.matrixWorld); return [v.x, v.z]; };
  api.puesto = (i) => { const p = puestos[i % puestos.length]; return { parada: api.aMundo(p.parada), rumbo: p.rumbo + g.rotation.y / G, manga: !!p.manga }; };
  api.puestos = puestos.length;
  api.estacionar = (av, i, propio) => {
    const p = puestos[i % puestos.length], gr = av.grupo, bat = av.medidas.batalla || 0, d = dirDe(p.rumbo);
    const o = new THREE.Vector3(p.parada[0] - d[0] * bat, 0, p.parada[1] - d[1] * bat);
    if (propio) { g.add(gr); gr.position.set(o.x, 0, o.z); gr.rotation.y = p.rumbo * G; }
    else { const w = o.clone().applyMatrix4(g.matrixWorld); gr.position.set(w.x, 0, w.z); gr.rotation.y = p.rumbo * G + g.rotation.y; }
    if (mangas[i] && av.puntos && av.puntos.puertas && av.puntos.puertas[0]) {
      const pd = av.puntos.puertas[0].pos, v = new THREE.Vector3(pd[0] + 0.4, pd[1], pd[2]).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.rumbo * G).add(o);
      mangas[i].apuntar([v.x, v.y, v.z]);
    }
    return av;
  };
  const n = Math.min(op.aviones | 0, puestos.length);
  const orden = puestos.map((_, i) => i).sort((a, b) => K.hash(a, op.semilla) - K.hash(b, op.semilla));
  for (let k = 0; k < n; k++) {
    const i = orden[k], tipo = T.tipos[i % T.tipos.length];
    const lst = K.tema.paleta.carroceria || ["#2f5fb3"], c1 = lst[Math.floor(K.hash(i, op.semilla + 3) * lst.length)], c2 = lst[Math.floor(K.hash(i, op.semilla + 9) * lst.length)];
    const estilos = ["franja", "cola", "vientre"];
    const av = VMBiblioteca.crear("avion_comercial", { en: V, tema: K.tema, variante: tipo, detalle: "bajo", colorCola: c1, colorFranja: c2, estiloLibrea: estilos[Math.floor(K.hash(i, op.semilla + 5) * 3)], luces: 0, sombra: 0.4 }).api;
    api.estacionar(av, i, true);
    aviones.push(av);
  }
  api.aviones = aviones;

  // ---------------------------------------------------------------- pistas y rutas
  api.pista = (i) => {
    const p = pistas[(i | 0) % pistas.length], c0 = p.api.cabecera(0), c1 = p.api.cabecera(1);
    return { api: p.api, umbrales: [c0.umbral, c1.umbral], rumbo: c0.rumbo, largo: p.def.largo, ancho: p.def.ancho, cabecera: p.api.cabecera };
  };
  // Rutas en puntos [x,z] del centro de masa (para recorrer({suelo: true})). cabecera: 0 = despegue hacia +z desde la
  // cabecera de -z (o aterrizaje en ella); 1 = al revés.
  api.ruta = (nombre, o) => {
    o = Object.assign({ puesto: 0, pista: 0, cabecera: 0 }, o || {});
    const p = puestos[o.puesto % puestos.length], pd = pistas[o.pista % pistas.length].def, L = pd.largo;
    const sg = o.cabecera ? 1 : -1, xr = pd.sep !== null ? pd.x + pd.sep : null, d = dirDe(p.rumbo);
    const zSalPl = sg > 0 ? Pl.z1 - 45 : Pl.z0 + 45;
    const e = p.e || [0, sg];                                            // sentido de marcha al terminar el retroceso
    const finEmpuje = [p.calle[0] - e[0] * 25, p.calle[1] - e[1] * 25];
    const cg = [p.parada[0] - d[0] * 11, p.parada[1] - d[1] * 11];
    const hastaPlataforma = [finEmpuje, p.calle];
    if (p.e) hastaPlataforma.push([T.TL + 20, p.calle[1]], [T.TL, p.calle[1] + sg * 25]);
    hastaPlataforma.push([T.TL, zSalPl]);
    const aPista = [];
    if (xr !== null) {
      const zF = sg * (L / 2 - 20);
      aPista.push([lerp(T.TL, xr, 0.5), zSalPl + sg * 18], [xr, zSalPl + sg * 45], [xr, zF - sg * 70], [lerp(xr, pd.x, 0.55), zF - sg * 8], [pd.x + (xr - pd.x) * 0.08, sg * (L / 2 - 26)], [pd.x, sg * (L / 2 - 45)]);
    } else {
      const zc = (Pl.z0 + Pl.z1) / 2, zF = sg * (L / 2 - 30);
      aPista.push([pd.ancho / 2 + 25, zc], [pd.x + 6, zc + sg * 25], [pd.x, zF - sg * 60], [pd.x, zF], [pd.x + 10, zF + sg * 12], [pd.x, zF + sg * 22], [pd.x - 10, zF + sg * 12], [pd.x - 1, zF - sg * 5], [pd.x, zF - sg * 25]);
    }
    let pts;
    if (nombre === "retroceso") pts = [cg, [lerp(cg[0], p.calle[0], 0.6), lerp(cg[1], p.calle[1], 0.6)], finEmpuje];
    else if (nombre === "rodaje_a_pista") pts = hastaPlataforma.concat(aPista);
    else if (nombre === "pista_a_puesto") {
      // salida rápida a ~65 % de la carrera desde la cabecera de aterrizaje, rodaje de vuelta y entrada de frente al puesto
      const zS = -sg * (L / 2 - L * 0.35), lado = xr !== null ? Math.sign(xr - pd.x) : 1;
      pts = [[pd.x, zS + sg * 120], [pd.x + lado * 12, zS - sg * 15]];
      if (xr !== null) pts.push([xr, zS - sg * 60]);
      const zEnt = zS > (Pl.z0 + Pl.z1) / 2 ? Pl.z1 - 45 : Pl.z0 + 45;
      if (xr !== null) pts.push([xr, zEnt + Math.sign(zS - zEnt) * 45]);
      pts.push([T.TL, zEnt], [T.TL, p.calle[1] + Math.sign(zEnt - p.calle[1]) * 30]);
      if (p.e) pts.push([T.TL + 25, p.calle[1]], [p.calle[0] - 30, p.calle[1]]);
      pts.push(p.calle, [p.parada[0] - d[0] * 30, p.parada[1] - d[1] * 30], cg);
    } else { console.warn(`[aeropuerto] ruta «${nombre}» desconocida (retroceso | rodaje_a_pista | pista_a_puesto)`); pts = [cg]; }
    return pts.map((q) => api.aMundo(q));
  };
  api.alcanceEntorno = T.alcance;
  api.radio = T.radio;
  api.medidas = { radio: T.radio, alcanceEntorno: T.alcance, pistas: T.pistas.map((p) => ({ x: p.x, largo: p.largo, ancho: p.ancho })), puestos: puestos.length };
  api.grupo = g;
  K.alCuadro((t) => {
    const l = K.clamp(api.luces, 0, 1), v = K.clamp(api.ventanas, 0, 1);
    for (const p of pistas) p.api.luces = l;
    charcoM.opacity = 0.35 * l; for (const c of charcos) c.visible = l > 0.01;
    cabezas.material.emissiveIntensity = l * 3;
    for (const m of vidrios) m.emissiveIntensity = v * 1.3;
    mCab.emissiveIntensity = v * 0.6;
    faro.userData.set(l * (0.5 + 0.5 * A.baliza(t, 1.5, 0)) * 1.2);
    for (const av of aviones) av.ventanas = v * 0.8;
  });
  return api;
});
