/* BIBLIOTECA · silla — asientos: oficina (ruedas, gira y sube), comedor, taburete, sillon, banco, escolar, sofa (2–3 plazas).
 * Origen en el suelo, en el centro de la huella; frente +z (quien se sienta mira a +z). Solo usa V (vm-3d.js).
 *
 * const s = VMBiblioteca.crear("silla", {en: V, tipo: "oficina"}).api;
 * s.sentar(persona, {brazos: "teclear"});                    // la deja sentada (sigue a la silla en cada cuadro)
 * VMAcciones.sentarse(persona, {asiento: s.asiento, t0: 1});  // o con la acción: s.asiento.pos da el punto en el mundo
 * Parámetros: tipo (oficina|comedor|taburete|sillon|banco|escolar|sofa) · plazas (banco/sofa: 2–3) · alturaAsiento
 *   (m; null = la real del tipo: oficina 0,47 · comedor 0,46 · taburete 0,66 · sillon 0,42 · banco 0,45 · escolar
 *   0,44 · sofa 0,43) · tapiz (tela: índice de paleta.ropa, nombre de paleta o "#hex") · madera ("#hex") · estructura
 *   (metal | negro | madera) · brazos (oficina: true) · cojin (comedor: cojín de tela) · semilla · sombra (0.4).
 * Presets: ejecutiva, cocina, bar, lectura, plaza, aula, living.
 * api:
 *   asiento {local: [x,y,z] (centro de la superficie, coords. de la silla), altura, ancho, fondo, pos (getter: [x,y,z]
 *     del mundo, lo que pide VMAcciones.sentarse), pie(d = 0.4) → [x,z] mundo donde pararse de espaldas al asiento,
 *     giro() → ° hacia donde mira quien se sienta (mundo)} · asientos [] (uno por plaza; asiento = el central/primero)
 *   giro (° ANIMABLE, oficina: el asiento gira sobre la base) · altura (m ANIMABLE, oficina: el pistón sube/baja)
 *   reclinar (° ANIMABLE, oficina y sillon: el respaldo se va atrás) · hundir (0…1 ANIMABLE: el cojín cede)
 *   sentar(persona, {plaza = 0, brazos: "regazo" | "teclear" | "reposabrazos" | pose parcial | (t) => pose parcial,
 *     inclinar (° del tronco, def. según brazos), pies (m que adelanta los pies, def. 0)}) → persona: pose de sentado
 *     con piernas resueltas (pies en el suelo, cadera sobre el cojín) en cada cuadro; sigue giro y altura.
 *   medidas {ancho, fondo, alto} · partes {asiento, respaldo, base}
 */
VMBiblioteca.definir("silla", /*META*/{
  "id": "silla",
  "nombre": "Silla",
  "categoria": "interior",
  "etiquetas": ["silla", "asiento", "oficina", "escritorio", "comedor", "taburete", "sillon", "butaca", "banco", "sofa", "escolar", "mueble", "interior", "sentarse"],
  "descripcion": "Asientos de medidas reales: silla de oficina con ruedas que gira y sube, de comedor, taburete, sillón, banco, escolar y sofá; declara el punto del asiento y sienta a la persona sin atravesar ni flotar.",
  "dimensiones": {"alto": 1.0, "ancho": 0.64, "fondo": 0.64, "nota": "oficina; asiento 0,47 m (comedor 0,46, taburete 0,66, sillón 0,42, sofá 0,43)"},
  "apoyo": "suelo, centro de la huella; frente +z (quien se sienta mira a +z)",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "tipo": {"defecto": "oficina", "tipo": "texto", "opciones": ["oficina", "comedor", "taburete", "sillon", "banco", "escolar", "sofa"]},
    "plazas": {"defecto": 3, "tipo": "numero"},
    "alturaAsiento": {"defecto": null, "tipo": "numero"},
    "tapiz": {"defecto": null, "tipo": "indice|color", "doc": "paleta.ropa o color"},
    "madera": {"defecto": "#9a6a42", "tipo": "color"},
    "estructura": {"defecto": null, "tipo": "texto", "opciones": ["metal", "negro", "madera"]},
    "brazos": {"defecto": true, "tipo": "booleano"},
    "cojin": {"defecto": false, "tipo": "booleano"},
    "semilla": {"defecto": 5, "tipo": "numero"},
    "sombra": {"defecto": 0.4, "tipo": "numero"}
  },
  "variantes": ["oficina", "comedor", "taburete", "sillon", "banco", "escolar", "sofa"],
  "presets": {
    "ejecutiva": {"tipo": "oficina", "tapiz": "#2a2b30", "estructura": "metal"},
    "cocina": {"tipo": "comedor", "madera": "#b8875a", "cojin": true, "tapiz": 7},
    "bar": {"tipo": "taburete", "alturaAsiento": 0.76, "estructura": "negro"},
    "lectura": {"tipo": "sillon", "tapiz": 3},
    "plaza": {"tipo": "banco", "plazas": 3, "madera": "#8a5c38", "estructura": "negro"},
    "aula": {"tipo": "escolar"},
    "living": {"tipo": "sofa", "plazas": 3, "tapiz": 5}
  },
  "animaciones": ["giro", "altura", "reclinar", "hundir", "sentar"],
  "muestras": [
    {"titulo": "oficina", "opciones": {"tipo": "oficina"}, "vista": {"az": 35, "el": 14}},
    {"titulo": "oficina · gira 140°", "opciones": {"preset": "ejecutiva"}, "llamar": ["girar", 140], "vista": {"az": 20, "el": 16}},
    {"titulo": "comedor · cojín", "opciones": {"preset": "cocina"}, "vista": {"az": 35, "el": 16}},
    {"titulo": "taburete de bar", "opciones": {"preset": "bar"}, "vista": {"az": 30, "el": 14}},
    {"titulo": "sillón", "opciones": {"preset": "lectura"}, "vista": {"az": 35, "el": 14}},
    {"titulo": "banco", "opciones": {"preset": "plaza"}, "vista": {"az": 30, "el": 18}},
    {"titulo": "escolar", "opciones": {"tipo": "escolar"}, "vista": {"az": 40, "el": 14}},
    {"titulo": "sofá 3 plazas", "opciones": {"preset": "living"}, "vista": {"az": 25, "el": 16}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const T0 = {
    oficina: { hs: 0.47, ws: 0.5, ds: 0.48, tapiz: "oscuro", est: "metal" },
    comedor: { hs: 0.46, ws: 0.44, ds: 0.42, tapiz: 7, est: "madera" },
    taburete: { hs: 0.66, ws: 0.36, ds: 0.36, tapiz: "oscuro", est: "madera" },
    sillon: { hs: 0.42, ws: 0.56, ds: 0.52, tapiz: 0, est: "madera" },
    banco: { hs: 0.45, ws: 0.5, ds: 0.38, tapiz: 0, est: "metal" },
    escolar: { hs: 0.44, ws: 0.4, ds: 0.4, tapiz: 0, est: "metal" },
    sofa: { hs: 0.43, ws: 0.6, ds: 0.55, tapiz: 0, est: "madera" },
  };
  const tipo = T0[op.tipo] ? op.tipo : "oficina";
  if (!T0[op.tipo]) console.warn(`[silla] tipo «${op.tipo}» desconocido; se usa oficina`);
  const P = T0[tipo], hs0 = op.alturaAsiento || P.hs, est = op.estructura || P.est;
  const plazas = tipo === "sofa" || tipo === "banco" ? clamp(Math.round(op.plazas || 3), 1, 4) : 1;

  // ---------------------------------------------------------------- materiales
  const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const fTema = clamp(lum(K.color("claro")) / lum(new THREE.Color(VMBiblioteca.temas.estudio.paleta.claro)), 0.4, 1.15);
  const tono = (x, lista) => {
    const c = K.color(x, lista);
    if (typeof x === "string" && x[0] === "#" && fTema < 0.97) { const g = lum(c); c.lerp(new THREE.Color(g, g, g), 0.3 * (1 - fTema)).multiplyScalar(fTema); }
    return c;
  };
  const texMadera = (() => {
    const cache = V.__vmTexMadera || (V.__vmTexMadera = new Map());
    return (color, semilla) => {
      const c = tono(color), clave = c.getHexString() + ":" + semilla;
      if (cache.has(clave)) return cache.get(clave);
      const base = "#" + c.getHexString();
      const tx = V.textura(1024, 512, (x, w, h) => {
        const r = K.aleatorio(semilla * 7 + 1);
        x.fillStyle = base; x.fillRect(0, 0, w, h);
        for (let i = 0; i < 14; i++) { const y = r() * h, hh = 20 + r() * 70; x.fillStyle = r() < 0.5 ? `rgba(40,20,8,${0.04 + r() * 0.06})` : `rgba(255,225,180,${0.03 + r() * 0.05})`; x.fillRect(0, y, w, hh); }
        for (let i = 0; i < 150; i++) {
          const y = r() * h, a = 0.05 + r() * 0.14, amp = 2 + r() * 9, f = 0.003 + r() * 0.008, ph = r() * 6;
          x.strokeStyle = r() < 0.62 ? `rgba(55,28,10,${a})` : `rgba(255,228,190,${a * 0.55})`; x.lineWidth = 0.6 + r() * 2.2;
          x.beginPath(); for (let k = 0; k <= w; k += 8) x.lineTo(k, y + Math.sin(k * f + ph) * amp + Math.sin(k * f * 3.1 + ph * 2) * amp * 0.2); x.stroke();
        }
      });
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; tx.needsUpdate = true;
      cache.set(clave, tx); return tx;
    };
  })();
  const matMadera = (semilla) => { const m = K.mat("madera", "#ffffff", { unico: true }); m.map = texMadera(op.madera, semilla); m.needsUpdate = true; return m; };
  const tapiz = op.tapiz === null || op.tapiz === undefined ? P.tapiz : op.tapiz;
  const mTela = K.mat("tela", tono(tapiz, "ropa"));
  const mTelaOsc = K.mat("tela", tono(tapiz, "ropa").multiplyScalar(0.78));
  const mMadera = matMadera(op.semilla);
  const mMetal = K.mat("metal", "metal", { roughness: 0.3 });
  const mNegro = K.mat("metal", K.color("oscuro"), { roughness: 0.45, metalness: 0.55 });
  const mPlast = K.mat("plastico", K.color("oscuro").multiplyScalar(0.9), { roughness: 0.45 });
  const mGoma = K.mat("goma", K.color("oscuro").multiplyScalar(0.6));
  const mEst = est === "madera" ? mMadera : est === "negro" ? mNegro : mMetal;

  const g = new THREE.Group(); g.name = "silla";
  const caja = (w, h, d, m, r, padre, uv) => {
    const x = K.malla(V.caja(w, h, d, { radio: r === undefined ? Math.min(w, h, d) * 0.2 : r }).geometry, m);
    if (m && m.map && uv !== false) V.uvCaja(x, 0.8);
    (padre || g).add(x); return x;
  };
  const cil = (r0, r1, h, m, seg, padre) => { const x = K.malla(new THREE.CylinderGeometry(r0, r1, h, K.segmentos(seg || 16)), m); (padre || g).add(x); return x; };
  const tubo = (a, b, r, m, padre) => {           // cilindro de a a b ([x,y,z])
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const x = cil(r, r, d.length(), m, 12, padre); x.position.copy(A).add(B).multiplyScalar(0.5);
    x.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return x;
  };
  const curvar = (mesh, k) => {                   // curva la pieza en x (respaldos): z -= k·x²
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + k * p.getX(i) * p.getX(i));
    mesh.geometry.computeVertexNormals();
  };
  const cojin = (w, h, d, m, padre) => {          // cojín mullido: caja muy redondeada con la cara de arriba abombada
    const x = caja(w, h, d, m, Math.min(h * 0.45, 0.05), padre);
    const p = x.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i); if (y <= 0) continue;
      const u = p.getX(i) / (w / 2), v = p.getZ(i) / (d / 2);
      p.setY(i, y + h * 0.18 * Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v));
    }
    x.geometry.computeVertexNormals(); return x;
  };

  // grupos animables: giratorio (oficina), elevador del asiento, respaldo
  const giratorio = new THREE.Group(); g.add(giratorio);
  const elev = new THREE.Group(); giratorio.add(elev);
  const respaldo = new THREE.Group(); elev.add(respaldo);
  let cojinAsiento = null, alto = 0.9, anchoT = P.ws, fondoT = P.ds, piston = null, pistonL0 = 0, zAsiento = 0, reclina0 = 0;
  const asientos = [];

  if (tipo === "oficina") {
    // base de 5 brazos con ruedas
    const base = new THREE.Group(); g.add(base);
    const hub = cil(0.05, 0.055, 0.07, mEst, 24, base); hub.position.y = 0.105;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.31, b = new THREE.Group(); b.rotation.y = a; base.add(b);
      const brazo = caja(0.3, 0.04, 0.052, mEst, 0.015, b); brazo.position.set(0.17, 0.095, 0); brazo.rotation.z = -0.06;
      const horq = caja(0.035, 0.045, 0.03, mPlast, 0.008, b); horq.position.set(0.31, 0.06, 0);
      for (const s of [-1, 1]) { const rd = cil(0.028, 0.028, 0.018, mGoma, 20, b); rd.rotation.x = Math.PI / 2; rd.position.set(0.322, 0.028, s * 0.012); }
    }
    const funda = cil(0.033, 0.036, 0.16, mPlast, 20, giratorio); funda.position.y = 0.2;
    piston = cil(0.017, 0.017, 1, mMetal, 16, giratorio); pistonL0 = hs0 - 0.1 - 0.27;
    const mec = caja(0.22, 0.045, 0.24, mPlast, 0.01, elev); mec.position.set(0, hs0 - 0.115, 0);
    const casco = caja(0.48, 0.025, 0.46, mPlast, 0.012, elev); casco.position.set(0, hs0 - 0.083, 0.01);
    cojinAsiento = cojin(0.5, 0.07, 0.48, mTela, elev); cojinAsiento.position.set(0, hs0 - 0.035, 0.01);
    const espina = caja(0.06, 0.32, 0.025, mPlast, 0.01, respaldo); espina.position.set(0, 0.12, -0.02); espina.rotation.x = -0.12;
    const brazoR = caja(0.08, 0.03, 0.2, mPlast, 0.01, elev); brazoR.position.set(0, hs0 - 0.1, -0.15);
    respaldo.position.set(0, hs0 - 0.05, -0.24); reclina0 = 8;
    const resp = cojin(0.46, 0.06, 0.52, mTela, respaldo); resp.rotation.x = Math.PI / 2; resp.position.set(0, 0.38, -0.035);
    const p = resp.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 0.35 * p.getX(i) * p.getX(i) + 0.05 * Math.sin((p.getZ(i) / 0.26) * 1.4) * 0.5);
    resp.geometry.computeVertexNormals();
    const trasera = caja(0.44, 0.5, 0.02, mPlast, 0.01, respaldo); trasera.position.set(0, 0.38, -0.07); curvar(trasera, 0.35);
    if (op.brazos !== false) for (const s of [-1, 1]) {
      const poste = caja(0.03, 0.22, 0.05, mPlast, 0.01, elev); poste.position.set(s * 0.27, hs0 + 0.06, -0.04);
      const apoyo = caja(0.075, 0.028, 0.25, mPlast, 0.012, elev); apoyo.position.set(s * 0.275, hs0 + 0.18, -0.01);
      const ala = caja(0.03, 0.025, 0.18, mPlast, 0.008, elev); ala.position.set(s * 0.2, hs0 - 0.07, -0.04); ala.rotation.z = s * 0.4;
    }
    alto = hs0 + 0.52 + 0.38; anchoT = 0.64; fondoT = 0.64; zAsiento = 0.02;
    asientos.push([0, hs0, zAsiento]);
  } else if (tipo === "comedor") {
    const lx = 0.19, lz = 0.18, hp = hs0 - 0.03;
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const pa = caja(0.04, hp, 0.04, mEst, 0.006); pa.position.set(sx * lx, hp / 2, sz * lz);
    }
    for (const s of [-1, 1]) { const tr = caja(0.022, 0.05, 2 * lz, mEst, 0.004); tr.position.set(s * lx, hp - 0.05, 0); const tf = caja(2 * lx, 0.05, 0.022, mEst, 0.004); tf.position.set(0, hp - 0.05, s * lz); }
    const tab = caja(0.44, 0.03, 0.42, mMadera, 0.008); tab.position.set(0, hs0 - 0.015 - (op.cojin ? 0.04 : 0), 0);
    if (op.cojin) { cojinAsiento = cojin(0.41, 0.04, 0.39, mTela); cojinAsiento.position.set(0, hs0 - 0.02, 0.005); }
    else cojinAsiento = tab;
    if (op.cojin) tab.position.y = hs0 - 0.04 - 0.015;
    const yb = hs0 - 0.03, hb = 0.46;                // respaldo: postes inclinados y travesaños
    respaldo.position.set(0, yb, -lz); g.add(respaldo); reclina0 = 7;
    for (const s of [-1, 1]) { const pt = caja(0.038, hb, 0.034, mEst, 0.006, respaldo); pt.position.set(s * lx, hb / 2, 0); }
    const sup = caja(2 * lx + 0.03, 0.08, 0.03, mMadera, 0.01, respaldo); sup.position.set(0, hb - 0.06, 0); curvar(sup, 0.5);
    const med = caja(2 * lx, 0.04, 0.025, mMadera, 0.008, respaldo); med.position.set(0, hb * 0.42, 0); curvar(med, 0.5);
    for (const x of [-0.08, 0, 0.08]) { const l = caja(0.03, hb * 0.42 - 0.06, 0.018, mMadera, 0.005, respaldo); l.position.set(x, (hb * 0.42 + hb - 0.1) / 2, 0.004 + 0.5 * x * x); l.scale.y = 1; }
    alto = yb + hb; anchoT = 0.46; fondoT = 0.44;
    asientos.push([0, hs0, 0.01]);
  } else if (tipo === "taburete") {
    const ra = 0.17;
    cojinAsiento = K.malla(V.cilindro(ra, 0.045, { bisel: 0.012, segmentos: K.segmentos(40) }).geometry, est === "madera" ? mMadera : mTela);
    cojinAsiento.position.y = hs0 - 0.0225; g.add(cojinAsiento);
    const abre = 0.07;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
      tubo([c * 0.11, hs0 - 0.045, s * 0.11], [c * (0.11 + abre * 2.2), 0, s * (0.11 + abre * 2.2)], 0.016, mEst);
    }
    const yAro = hs0 * 0.38, rAro = 0.11 + abre * 2.2 * (1 - yAro / (hs0 - 0.045)) + 0.005;
    const aro = K.malla(new THREE.TorusGeometry(rAro, 0.01, K.segmentos(10), K.segmentos(40)), est === "madera" ? mMetal : mEst); aro.rotation.x = Math.PI / 2; aro.position.y = yAro; g.add(aro);
    alto = hs0 + 0.01; anchoT = 0.5; fondoT = 0.5;
    asientos.push([0, hs0, 0]);
  } else if (tipo === "sillon" || tipo === "sofa") {
    const n = plazas, wp = tipo === "sofa" ? 0.6 : 0.56, wa = tipo === "sofa" ? 0.18 : 0.16, W = n * wp + 2 * wa, D = tipo === "sofa" ? 0.9 : 0.82;
    const hl = 0.1, hb = 0.22;                        // patas y base
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const pa = cil(0.022, 0.016, hl, mMadera, 12); pa.position.set(sx * (W / 2 - 0.06), hl / 2, sz * (D / 2 - 0.06)); }
    const base = caja(W, hb, D, mTelaOsc, 0.03); base.position.set(0, hl + hb / 2, 0);
    const hc = hs0 - hl - hb;
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + wa + wp * (i + 0.5);
      const c = cojin(wp - 0.01, hc, D - 0.22, mTela); c.position.set(x, hl + hb + hc / 2, 0.08);
      if (i === Math.floor((n - 1) / 2)) cojinAsiento = c;
      asientos.push([x, hs0, 0.04]);
    }
    const hR = 0.82 - hl - hb;                        // respaldo
    respaldo.position.set(0, hl + hb, -D / 2 + 0.1); g.add(respaldo); reclina0 = 0;
    const tras = caja(W - 2 * wa + 0.02, hR, 0.16, mTelaOsc, 0.04, respaldo); tras.position.set(0, hR / 2, -0.02);
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + wa + wp * (i + 0.5);
      const c = cojin(wp - 0.02, 0.15, hR - 0.12, mTela, respaldo); c.rotation.x = Math.PI / 2 - 0.16; c.position.set(x, hR / 2 + 0.06, 0.1);
    }
    for (const s of [-1, 1]) { const b = caja(wa, 0.62 - hl, D, mTelaOsc, 0.05); b.position.set(s * (W / 2 - wa / 2), hl + (0.62 - hl) / 2, 0); }
    alto = 0.82; anchoT = W; fondoT = D;
  } else if (tipo === "banco") {
    const n = plazas, W = n * 0.55 + 0.1, D = 0.4, nl = 4;
    for (let i = 0; i < nl; i++) {
      const z = -D / 2 + 0.05 + i * (D - 0.1) / (nl - 1);
      const l = caja(W, 0.035, 0.085, mMadera, 0.008); l.position.set(0, hs0 - 0.0175, z);
      if (i === 1) cojinAsiento = l;
    }
    for (const s of [-1, 1]) {
      const x = s * (W / 2 - 0.15);
      for (const sz of [-1, 1]) { const pa = caja(0.05, hs0 - 0.035, 0.05, mEst, 0.008); pa.position.set(x, (hs0 - 0.035) / 2, sz * (D / 2 - 0.06)); }
      const tr = caja(0.05, 0.05, D - 0.04, mEst, 0.008); tr.position.set(x, hs0 - 0.06, 0);
      const tb = caja(0.04, 0.04, D - 0.12, mEst, 0.008); tb.position.set(x, 0.1, 0);
    }
    for (let i = 0; i < n; i++) asientos.push([-W / 2 + 0.05 + 0.55 * (i + 0.5), hs0, 0]);
    alto = hs0; anchoT = W; fondoT = D;
  } else if (tipo === "escolar") {
    const lx = 0.18, lz = 0.17, r = 0.011;
    for (const s of [-1, 1]) {
      tubo([s * lx, 0, lz], [s * lx, hs0 - 0.02, lz], r, mEst);
      tubo([s * lx, 0, -lz], [s * lx, hs0 + 0.36, -lz - 0.05], r, mEst);
      tubo([s * lx, hs0 - 0.025, lz], [s * lx, hs0 - 0.025, -lz - 0.005], r, mEst);
      const tope = cil(r * 1.2, r * 1.2, 0.015, mGoma, 10); tope.position.set(s * lx, 0.0075, lz);
      const tope2 = cil(r * 1.2, r * 1.2, 0.015, mGoma, 10); tope2.position.set(s * lx, 0.0075, -lz);
    }
    tubo([-lx, 0.14, lz], [lx, 0.14, lz], r * 0.8, mEst); tubo([-lx, 0.14, -lz], [lx, 0.14, -lz], r * 0.8, mEst);
    cojinAsiento = caja(0.4, 0.016, 0.4, mMadera, 0.006); cojinAsiento.position.set(0, hs0 - 0.008, 0);
    const resp = caja(0.4, 0.2, 0.014, mMadera, 0.006); resp.position.set(0, hs0 + 0.26, -lz - 0.04); resp.rotation.x = -0.14; curvar(resp, 0.45);
    alto = hs0 + 0.38; anchoT = 0.42; fondoT = 0.46;
    asientos.push([0, hs0, 0.01]);
  }

  if (op.sombra) {
    const sc = V.sombraContacto({ ancho: anchoT * 1.3, fondo: fondoT * 1.3, opacidad: op.sombra });
    sc.parent.remove(sc); sc.position.set(0, 0.003, 0); g.add(sc);
  }

  // ---------------------------------------------------------------- api
  const api = { giro: 0, altura: hs0, reclinar: 0, hundir: 0 };
  const mid = asientos.length > 1 && tipo === "sofa" ? Math.floor((asientos.length - 1) / 2) : 0;
  const Q = new THREE.Quaternion(), E = new THREE.Euler();
  const yawMundo = () => { g.updateMatrixWorld(true); g.getWorldQuaternion(Q); E.setFromQuaternion(Q, "YXZ"); return E.y / G + (tipo === "oficina" ? api.giro : 0); };
  const localAhora = (i) => {                    // centro de la superficie del asiento i, con giro, altura y hundido
    const a = asientos[i] || asientos[0];
    const dy = (tipo === "oficina" ? api.altura - hs0 : 0) - clamp(api.hundir, 0, 1) * 0.03;
    const v = new THREE.Vector3(a[0], a[1] + dy, a[2]);
    if (tipo === "oficina") v.applyAxisAngle(new THREE.Vector3(0, 1, 0), api.giro * G);
    return v;
  };
  const mundoDe = (v) => { g.updateMatrixWorld(true); return v.clone().applyMatrix4(g.matrixWorld); };
  const hacerAsiento = (i) => ({
    local: asientos[i].slice(), altura: asientos[i][1], ancho: tipo === "banco" ? 0.5 : P.ws, fondo: P.ds,
    get pos() { const v = mundoDe(localAhora(i)); return [v.x, v.y, v.z]; },
    pie(d) { const v = mundoDe(localAhora(i)), a = yawMundo() * G, k = d === undefined ? 0.4 : d; return [v.x + Math.sin(a) * k, v.z + Math.cos(a) * k]; },
    giro: yawMundo,
  });
  api.asientos = asientos.map((_, i) => hacerAsiento(i));
  api.asiento = api.asientos[mid];
  api.girar = (gr) => { api.giro = gr; return api; };
  api.medidas = { ancho: anchoT, fondo: fondoT, alto };

  // sentar: pose de sentado resuelta con IK de dos huesos (muslo, pierna) para que los pies queden en el suelo
  const sentados = [];
  const BRAZOS = {
    regazo: { hombro: [26, 0, 8], codo: 58, torso: 6 },
    teclear: { hombro: [33, 0, 9], codo: 62, torso: 11, muneca: [-6, 0, 0], dedos: 14 },
    reposabrazos: { hombro: [14, 0, 18], codo: 62, torso: 3 },
  };
  api.sentar = (persona, o) => {
    o = o || {};
    if (!persona || !persona.pose || !persona.piernas) throw new Error("[silla] sentar(persona): pasa la api de la pieza persona (o una U.figura)");
    const raiz = persona.raiz || persona.grupo;
    const esc = persona.escala || 1, Lth = Math.abs(persona.piernas.I.rodilla.position.y), Lsh = Math.abs(persona.piernas.I.tobillo.position.y), hipY = persona.hipY;
    const Lpie = hipY - Lth - Lsh;
    const base = persona.poses && persona.poses.sentado ? persona.poses.sentado : null;
    const sn = { persona, raiz, o, esc, Lth, Lsh, Lpie, hipY, base };
    if (persona.medidas && persona.medidas.espalda) {   // con espalda medida: la cadera y el tronco se apoyan en el respaldo
      const ms = []; g.traverse((m) => { if (m.isMesh) ms.push(m); }); respaldo.rotation.x = -(reclina0 + clamp(api.reclinar, -5, 30)) * G; g.updateMatrixWorld(true);
      const L = asientos[o.plaza === undefined ? mid : clamp(o.plaza, 0, asientos.length - 1)], rc = new THREE.Raycaster();
      const zR = (dy) => { rc.set(mundoDe(new THREE.Vector3(L[0], L[1] + dy, L[2] + 0.4)), new THREE.Vector3(0, 0, -1).transformDirection(g.matrixWorld)); const h = ms.length ? rc.intersectObjects(ms)[0] : null; return h ? g.worldToLocal(h.point).z : null; };
      const hs = [0.12, 0.2, 0.28, 0.36, 0.42].map((h) => [h, zR(h)]).filter((x) => x[1] !== null);
      if (hs.length) { const [h1, z1] = hs[0], [h2, z2] = hs[hs.length - 1];
        sn.inclR = h2 - h1 > 0.15 ? Math.asin(clamp((z2 - z1) / (h2 - h1), -0.5, 0.3)) / G : 0;
        sn.atras = clamp(L[2] - z1 - persona.medidas.espalda + Math.sin(sn.inclR * G) * h1, 0.02, 0.2); }
    }
    sentados.push(sn);
    return persona;
  };
  function poseSentada(s, t) {
    const { persona, raiz, o, esc, Lth, Lsh, Lpie, hipY } = s;
    const i = o.plaza === undefined ? mid : clamp(o.plaza, 0, asientos.length - 1);
    const L = localAhora(i);
    const yaw = (tipo === "oficina" ? api.giro : 0) * G;
    const atras = s.atras === undefined ? 0.1 : s.atras;   // cadera 10 cm detrás del centro del cojín (o contra el respaldo)
    const hipLocal = L.clone().add(new THREE.Vector3(-Math.sin(yaw) * atras, 0.085, -Math.cos(yaw) * atras));
    const hipW = mundoDe(hipLocal);
    const yawW = yawMundo();
    raiz.position.set(hipW.x, 0, hipW.z);
    if (g.parent) { const pw = new THREE.Vector3(); g.getWorldPosition(pw); raiz.position.y = pw.y; }
    raiz.rotation.set(0, yawW * G, 0);
    // IK en el plano sagital (unidades de la figura)
    const Hh = (hipW.y - raiz.position.y) / esc, h0 = Lpie;
    const dz = (Lth * 0.93 + (o.pies || 0) / esc);
    const dy = Hh - h0, Dd = clamp(Math.hypot(dz, dy), Math.abs(Lth - Lsh) + 1e-3, Lth + Lsh - 1e-4);
    const phi = Math.atan2(dz, dy);
    const alfa = Math.acos(clamp((Lth * Lth + Dd * Dd - Lsh * Lsh) / (2 * Lth * Dd), -1, 1));
    const rod = Math.PI - Math.acos(clamp((Lth * Lth + Lsh * Lsh - Dd * Dd) / (2 * Lth * Lsh), -1, 1));
    const th1 = phi + alfa, sh = th1 - rod;
    const br = typeof o.brazos === "function" ? o.brazos(t) : typeof o.brazos === "object" && o.brazos ? o.brazos : BRAZOS[o.brazos || "regazo"] || BRAZOS.regazo;
    const p = s.base ? s.base() : {};
    p.piernaI = [th1 / G, 0, 5]; p.piernaD = [th1 / G, 0, 5];
    p.rodillaI = p.rodillaD = rod / G; p.tobilloI = p.tobilloD = -sh / G;
    p.y = (Hh - hipY) * esc;
    const incl = o.inclinar === undefined ? (br.torso === undefined ? 6 : (s.inclR !== undefined && (o.brazos || "regazo") !== "teclear" ? s.inclR : br.torso)) : o.inclinar;
    p.torso = [incl, 0, 0]; p.cabeza = [-incl * 0.5 + (br.cabeza || 0), 0, 0];
    if (br.hombro) { p.hombroI = br.hombro.slice(); p.hombroD = br.hombro.slice(); }
    if (br.codo !== undefined) p.codoI = p.codoD = br.codo;
    if (br.muneca) { p.munecaI = br.muneca.slice(); p.munecaD = br.muneca.slice(); }
    if (br.dedos !== undefined) p.dedosI = p.dedosD = br.dedos;
    for (const k of ["hombroI", "hombroD", "codoI", "codoD", "munecaI", "munecaD", "dedosI", "dedosD"]) if (br[k] !== undefined) p[k] = Array.isArray(br[k]) ? br[k].slice() : br[k];
    if ((o.brazos || "regazo") === "teclear" && typeof o.brazos === "string") {   // tecleo: dedos y muñecas alternan
      const f = 9, a = Math.sin(t * f), b = Math.sin(t * f * 1.37 + 1.7);
      p.dedosI = 14 + 14 * Math.max(0, a); p.dedosD = 14 + 14 * Math.max(0, b);
      p.munecaI = [-8 + 4 * a, 0, 0]; p.munecaD = [-8 + 4 * b, 0, 0];
      p.manoI = p.manoD = "teclear";
    }
    persona.pose(p);
  }

  K.alCuadro((t) => {
    giratorio.rotation.y = tipo === "oficina" ? api.giro * G : 0;
    if (tipo === "oficina") {
      const dy = clamp(api.altura, hs0 - 0.08, hs0 + 0.1) - hs0;
      elev.position.y = dy;
      const y0 = 0.27, y1 = hs0 - 0.1 + dy; piston.scale.y = Math.max(0.01, y1 - y0); piston.position.y = (y0 + y1) / 2;
    }
    respaldo.rotation.x = -(reclina0 + clamp(api.reclinar, -5, 30)) * G;
    if (cojinAsiento && cojinAsiento.geometry) cojinAsiento.scale.y = 1 - 0.35 * clamp(api.hundir, 0, 1);
    for (const s of sentados) poseSentada(s, t);
  });
  void pistonL0; void zAsiento;
  api.partes = { asiento: cojinAsiento, respaldo, base: giratorio };
  api.grupo = g;
  return api;
});
