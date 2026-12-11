/* BIBLIOTECA · lampara — lámparas con luz real: escritorio (articulada), pie, techo (colgante), mesa (con pantalla), aplique, tubo.
 * Origen en el apoyo: la base sobre el suelo o la mesa (escritorio, pie, mesa); techo y tubo: el punto del SUELO bajo el
 * anclaje (cuelgan desde y = techo); aplique: pie de la pared (la pared es el plano z = 0 y la lámpara sale hacia +z).
 * Frente +z (hacia donde alumbra la de escritorio). Solo usa V (vm-3d.js).
 *
 * const l = VMBiblioteca.crear("lampara", {en: V, tipo: "escritorio", calidez: 0.8}).api;
 * VM.tl.to(l, {encendido: 1, duration: 0.15}, 2);           // enciende; l.parpadeo = 0.6 la hace titilar
 * Parámetros: tipo (escritorio|pie|techo|mesa|aplique|tubo) · color (cuerpo: nombre de paleta o "#hex") · pantalla (tela
 *   o metal de la pantalla) · luz (true: luz real; false: solo emisivos) · calidez (0 fría 6500 K … 1 cálida 2700 K) ·
 *   colorLuz ("#hex": manda sobre calidez) · intensidad (multiplica la potencia) · encendido (0…1 al empezar) ·
 *   parpadeo (0…1) · halo (0…1 resplandor) · cono (0…1 cono de luz visible) · sombra (la luz proyecta sombras; por
 *   defecto en escritorio y techo) · techo (m, altura del techo para techo/tubo: 2,6) · montaje (m, aplique: 1,8) ·
 *   cable (m, techo: 0,9) · semilla (parpadeo).
 * Presets: arquitecto, banquero, velador, salon, comedor, oficina, pasillo.
 * api (ANIMABLES con GSAP): encendido (0…1) · intensidad · parpadeo (0…1, determinista por semilla) · giro (°, base)
 *   · brazo, codo, cabezal (°, escritorio: brazo inferior desde la vertical, + adelante; codo relativo; cabezal relativo)
 *   · apuntar([x,y,z] local) → ajusta cabezal para alumbrar ese punto · luz (THREE.Light) · luces [] · punto() → [x,y,z]
 *   mundo de la bombilla · valor(t) → potencia aplicada (0…) · medidas {alto, bombilla: [x,y,z] local}
 *   · partes {cabeza, pantalla, bombilla, cono, halo}
 */
VMBiblioteca.definir("lampara", /*META*/{
  "id": "lampara",
  "nombre": "Lámpara",
  "categoria": "interior",
  "etiquetas": ["lampara", "luz", "iluminacion", "flexo", "escritorio", "lampara de pie", "colgante", "techo", "velador", "aplique", "tubo", "fluorescente", "interior", "noche"],
  "descripcion": "Lámparas con luz real (foco o puntual) de color y calidez regulables: articulada de escritorio, de pie, colgante, de mesa con pantalla, aplique y tubo; encendido, parpadeo determinista, halo y cono visibles.",
  "dimensiones": {"alto": 0.55, "ancho": 0.2, "fondo": 0.5, "nota": "escritorio; pie 1,7 m; mesa 0,5 m; techo y tubo cuelgan de 2,6 m; aplique a 1,8 m"},
  "apoyo": "base sobre el suelo o la mesa; techo/tubo: suelo bajo el anclaje; aplique: pie de la pared (z = 0); frente +z",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "tipo": {"defecto": "escritorio", "tipo": "texto", "opciones": ["escritorio", "pie", "techo", "mesa", "aplique", "tubo"]},
    "color": {"defecto": null, "tipo": "color"},
    "pantalla": {"defecto": null, "tipo": "color"},
    "luz": {"defecto": true, "tipo": "booleano"},
    "calidez": {"defecto": 0.75, "tipo": "numero 0-1"},
    "colorLuz": {"defecto": null, "tipo": "color"},
    "intensidad": {"defecto": 1, "tipo": "numero"},
    "encendido": {"defecto": 1, "tipo": "numero 0-1"},
    "parpadeo": {"defecto": 0, "tipo": "numero 0-1"},
    "halo": {"defecto": 0.6, "tipo": "numero 0-1"},
    "cono": {"defecto": 0, "tipo": "numero 0-1"},
    "sombra": {"defecto": null, "tipo": "booleano"},
    "techo": {"defecto": 2.6, "tipo": "numero"},
    "montaje": {"defecto": 1.8, "tipo": "numero"},
    "cable": {"defecto": 0.9, "tipo": "numero"},
    "semilla": {"defecto": 4, "tipo": "numero"}
  },
  "variantes": ["escritorio", "pie", "techo", "mesa", "aplique", "tubo"],
  "presets": {
    "arquitecto": {"tipo": "escritorio", "color": "claro", "calidez": 0.6},
    "banquero": {"tipo": "escritorio", "color": "oscuro", "pantalla": "primario", "calidez": 0.95},
    "velador": {"tipo": "mesa", "pantalla": "#e8dcc6", "calidez": 0.9},
    "salon": {"tipo": "pie", "pantalla": "#e9e1d2", "calidez": 0.85},
    "comedor": {"tipo": "techo", "pantalla": "oscuro", "calidez": 0.8, "cono": 0.25},
    "oficina": {"tipo": "tubo", "calidez": 0.1},
    "pasillo": {"tipo": "aplique", "calidez": 0.8}
  },
  "animaciones": ["encendido", "intensidad", "parpadeo", "giro", "brazo", "codo", "cabezal", "apuntar"],
  "muestras": [
    {"titulo": "escritorio · encendida", "opciones": {"tipo": "escritorio", "cono": 0.25}, "vista": {"az": 50, "el": 14}},
    {"titulo": "arquitecto · otra pose", "opciones": {"preset": "arquitecto"}, "llamar": ["posar", 10, 95, -70], "vista": {"az": 70, "el": 10}},
    {"titulo": "escritorio · apagada", "opciones": {"tipo": "escritorio", "encendido": 0, "color": "primario"}, "vista": {"az": 40, "el": 14}},
    {"titulo": "de pie", "opciones": {"preset": "salon"}, "vista": {"az": 30, "el": 8}},
    {"titulo": "mesa (velador)", "opciones": {"preset": "velador"}, "vista": {"az": 30, "el": 12}},
    {"titulo": "techo · cono", "opciones": {"preset": "comedor"}, "vista": {"az": 30, "el": 4}},
    {"titulo": "aplique", "opciones": {"preset": "pasillo", "cono": 0.12}, "vista": {"az": 40, "el": 6}},
    {"titulo": "tubo fluorescente", "opciones": {"preset": "oficina"}, "vista": {"az": 30, "el": -12}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const tipo = ["escritorio", "pie", "techo", "mesa", "aplique", "tubo"].includes(op.tipo) ? op.tipo : "escritorio";
  if (tipo !== op.tipo) console.warn(`[lampara] tipo «${op.tipo}» desconocido; se usa escritorio`);

  // ---------------------------------------------------------------- color de la luz (temperatura de color)
  function kelvin(k) {
    const t = k / 100; let r, g, b;
    if (t <= 66) { r = 255; g = 99.4708 * Math.log(t) - 161.1196; b = t <= 19 ? 0 : 138.5177 * Math.log(t - 10) - 305.0448; }
    else { r = 329.6987 * Math.pow(t - 60, -0.1332); g = 288.1222 * Math.pow(t - 60, -0.0755); b = 255; }
    return new THREE.Color().setRGB(clamp(r, 0, 255) / 255, clamp(g, 0, 255) / 255, clamp(b, 0, 255) / 255, THREE.SRGBColorSpace);
  }
  const cLuz = op.colorLuz ? K.color(op.colorLuz) : kelvin(6500 - clamp(op.calidez, 0, 1) * 3800);
  const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const fTema = clamp(lum(K.color("claro")) / lum(new THREE.Color(VMBiblioteca.temas.estudio.paleta.claro)), 0.4, 1.15);
  const tono = (x, lista) => { const c = K.color(x, lista); if (typeof x === "string" && x[0] === "#" && fTema < 0.97) c.multiplyScalar(fTema); return c; };

  const colCuerpo = op.color || (tipo === "pie" || tipo === "techo" ? "oscuro" : tipo === "mesa" ? "#c9b49a" : tipo === "tubo" ? "claro" : "metal");
  const mCuerpo = colCuerpo === "metal" ? K.mat("metal", "metal", { roughness: 0.3 }) : tipo === "mesa" ? K.mat("ceramica", tono(colCuerpo)) : K.mat("pintura", tono(colCuerpo), { roughness: 0.35 });
  const mMetal = K.mat("metal", "metal", { roughness: 0.25 });
  const mOscuro = K.mat("plastico", K.color("oscuro"), { roughness: 0.5 });
  const telaShade = tipo === "pie" || tipo === "mesa";
  const colPant = op.pantalla || (telaShade || tipo === "aplique" ? "claro" : colCuerpo);
  const mPant = telaShade
    ? K.mat("tela", tono(colPant), { unico: true, side: THREE.DoubleSide, emissive: cLuz, emissiveIntensity: 0 })
    : colPant === "metal" ? K.mat("metal", "metal", { unico: true, side: THREE.DoubleSide, roughness: 0.3 }) : K.mat("pintura", tono(colPant), { unico: true, side: THREE.DoubleSide, roughness: 0.35 });
  const mInterior = new THREE.MeshBasicMaterial({ color: cLuz.clone(), side: THREE.BackSide });
  const mBomb = K.mat("emisivo", cLuz, { unico: true, brillo: 0 });
  mBomb.color.copy(K.color("claro")).multiplyScalar(0.5);

  const g = new THREE.Group(); g.name = "lampara";
  const giroG = new THREE.Group(); g.add(giroG);
  const cil = (r0, r1, h, m, seg, padre) => { const x = K.malla(new THREE.CylinderGeometry(r0, r1, h, K.segmentos(seg || 24)), m); (padre || giroG).add(x); return x; };
  const caja = (w, h, d, m, r, padre) => { const x = K.malla(V.caja(w, h, d, { radio: r === undefined ? Math.min(w, h, d) * 0.2 : r }).geometry, m); (padre || giroG).add(x); return x; };
  const torno = (perfil, m, seg, padre) => { const x = K.malla(new THREE.LatheGeometry(perfil.map((p) => new THREE.Vector2(p[0], p[1])), K.segmentos(seg || 32)), m); (padre || giroG).add(x); return x; };
  const bombilla = (r, padre, pos) => { const b = K.malla(new THREE.SphereGeometry(r, K.segmentos(20), K.segmentos(14)), mBomb, false); b.position.set(...pos); padre.add(b); return b; };
  const resorte = (largo, radio, vueltas, padre) => {
    const pts = []; for (let i = 0; i <= vueltas * 12; i++) { const a = i / 12 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * radio, (i / (vueltas * 12)) * largo, Math.sin(a) * radio)); }
    const x = K.malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), vueltas * 12, 0.0016, 5, false), mMetal, false); padre.add(x); return x;
  };
  // cono de luz visible (aditivo, se desvanece hacia la punta)
  const texCono = V.__vmTexCono || (V.__vmTexCono = V.textura(16, 256, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.6, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,1)");
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  }, { datos: true }));
  const crearCono = (largo, r0, r1, padre) => {
    const geo = new THREE.CylinderGeometry(r0, r1, largo, K.segmentos(32), 1, true); geo.translate(0, -largo / 2, 0);
    const m = new THREE.MeshBasicMaterial({ color: cLuz.clone(), alphaMap: texCono, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const x = new THREE.Mesh(geo, m); x.renderOrder = 3; padre.add(x); return x;
  };

  const sombra = op.sombra === null || op.sombra === undefined ? tipo === "escritorio" || tipo === "techo" : !!op.sombra;
  const luces = [];
  const spot = (padre, pos, dir, ang, alcance, base) => {
    const L = new THREE.SpotLight(cLuz, 0, alcance, ang * G, 0.65, 2); L.position.set(...pos);
    const tgt = new THREE.Object3D(); tgt.position.set(pos[0] + dir[0], pos[1] + dir[1], pos[2] + dir[2]); padre.add(L, tgt); L.target = tgt;
    if (sombra) { L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -0.0006; L.shadow.normalBias = 0.02; L.shadow.radius = 3; L.shadow.camera.near = 0.03; L.shadow.camera.far = alcance; }
    L.userData.base = base; luces.push(L); return L;
  };
  const punto = (padre, pos, alcance, base) => { const L = new THREE.PointLight(cLuz, 0, alcance, 2); L.position.set(...pos); padre.add(L); L.userData.base = base; luces.push(L); return L; };

  let cabeza = null, pant = null, bomb = null, cono = null, haloPos = null, haloPadre = null, alto = 0.5, bombLocal = [0, 0.5, 0];
  const art = {};          // escritorio: grupos articulados

  if (tipo === "escritorio") {
    const base = K.malla(V.cilindro(0.085, 0.028, { bisel: 0.008, segmentos: K.segmentos(40) }).geometry, mCuerpo); base.position.y = 0.014; giroG.add(base);
    const peso = cil(0.03, 0.035, 0.03, mCuerpo, 20); peso.position.y = 0.04;
    const nudo0 = cil(0.014, 0.014, 0.05, mOscuro, 16); nudo0.rotation.z = Math.PI / 2; nudo0.position.y = 0.06;
    const hombro = new THREE.Group(); hombro.position.y = 0.06; giroG.add(hombro);
    const L1 = 0.36, L2 = 0.34;
    for (const s of [-1, 1]) { const v = cil(0.0045, 0.0045, L1, mCuerpo, 10, hombro); v.position.set(s * 0.016, L1 / 2, 0); }
    const r1 = resorte(L1 * 0.6, 0.007, 16, hombro); r1.position.set(0, L1 * 0.18, -0.02);
    const codoG = new THREE.Group(); codoG.position.y = L1; hombro.add(codoG);
    const nudo1 = cil(0.013, 0.013, 0.05, mOscuro, 16, codoG); nudo1.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) { const v = cil(0.0045, 0.0045, L2, mCuerpo, 10, codoG); v.position.set(s * 0.016, L2 / 2, 0); }
    const r2 = resorte(L2 * 0.55, 0.0065, 14, codoG); r2.position.set(0, L2 * 0.2, -0.018);
    const mun = new THREE.Group(); mun.position.y = L2; codoG.add(mun);
    const nudo2 = cil(0.011, 0.011, 0.045, mOscuro, 16, mun); nudo2.rotation.z = Math.PI / 2;
    cabeza = new THREE.Group(); mun.add(cabeza);
    // pantalla cónica: eje −y de la cabeza (abre hacia abajo); cuello hacia +y
    const cuello = cil(0.016, 0.02, 0.05, mCuerpo, 20, cabeza); cuello.position.y = -0.005;
    pant = torno([[0.022, -0.03], [0.03, -0.05], [0.055, -0.1], [0.078, -0.155], [0.08, -0.16]], mPant, 40, cabeza);
    const inter = K.malla(new THREE.LatheGeometry([[0.021, -0.031], [0.029, -0.051], [0.054, -0.101], [0.077, -0.156]].map((p) => new THREE.Vector2(p[0], p[1])), K.segmentos(32)), mInterior, false); cabeza.add(inter);
    bomb = bombilla(0.024, cabeza, [0, -0.085, 0]);
    if (op.luz !== false) spot(cabeza, [0, -0.08, 0], [0, -1, 0], 48, 4, 2.6);
    if (op.luz !== false) punto(cabeza, [0, -0.14, 0], 1.2, 0.05);
    cono = crearCono(0.65, 0.07, 0.62, cabeza); cono.position.y = -0.15;
    haloPadre = cabeza; haloPos = [0, -0.13, 0];
    Object.assign(art, { hombro, codoG, mun, L1, L2 });
    alto = 0.62;
  } else if (tipo === "pie") {
    const base = K.malla(V.cilindro(0.16, 0.025, { bisel: 0.008, segmentos: K.segmentos(48) }).geometry, mCuerpo); base.position.y = 0.0125; giroG.add(base);
    const vara = cil(0.011, 0.011, 1.44, mCuerpo, 16); vara.position.y = 0.025 + 0.72;
    const anillo = cil(0.02, 0.02, 0.02, mMetal, 16); anillo.position.y = 0.8;
    const port = cil(0.018, 0.022, 0.06, mMetal, 16); port.position.y = 1.47;
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; const r = cil(0.003, 0.003, 0.2, mMetal, 6); r.rotation.z = Math.PI / 2; r.rotation.y = a; r.position.set(Math.cos(a) * 0.1, 1.52, -Math.sin(a) * 0.1); }
    pant = torno([[0.22, 1.4], [0.205, 1.72]], mPant, 48);
    bomb = bombilla(0.035, giroG, [0, 1.53, 0]);
    if (op.luz !== false) { punto(giroG, [0, 1.5, 0], 7, 5.5); }
    haloPadre = giroG; haloPos = [0, 1.56, 0]; alto = 1.72;
  } else if (tipo === "mesa") {
    const cuerpo = torno([[0, 0], [0.07, 0], [0.078, 0.01], [0.09, 0.07], [0.095, 0.14], [0.075, 0.22], [0.035, 0.27], [0.025, 0.29], [0, 0.29]], mCuerpo, 48);
    const port = cil(0.012, 0.012, 0.08, mMetal, 12); port.position.y = 0.32;
    pant = torno([[0.17, 0.3], [0.11, 0.5]], mPant, 48);
    const aro = K.malla(new THREE.TorusGeometry(0.11, 0.003, 6, K.segmentos(40)), mMetal, false); aro.rotation.x = Math.PI / 2; aro.position.y = 0.5; giroG.add(aro);
    bomb = bombilla(0.03, giroG, [0, 0.39, 0]);
    if (op.luz !== false) punto(giroG, [0, 0.38, 0], 4, 1.8);
    haloPadre = giroG; haloPos = [0, 0.4, 0]; alto = 0.5;
  } else if (tipo === "techo") {
    const H = op.techo, Lc = clamp(op.cable, 0.1, H - 0.6);
    const roseta = K.malla(V.cilindro(0.06, 0.025, { bisel: 0.006, segmentos: K.segmentos(32) }).geometry, mCuerpo); roseta.position.y = H - 0.0125; giroG.add(roseta);
    const cab = cil(0.003, 0.003, Lc, mOscuro, 6); cab.position.y = H - 0.025 - Lc / 2;
    const y0 = H - 0.025 - Lc;
    const port = cil(0.02, 0.02, 0.06, mCuerpo, 16); port.position.y = y0 - 0.03;
    pant = torno([[0.022, y0 - 0.05], [0.06, y0 - 0.065], [0.15, y0 - 0.14], [0.2, y0 - 0.24], [0.205, y0 - 0.25]], mPant, 48);
    const inter = K.malla(new THREE.LatheGeometry([[0.021, y0 - 0.051], [0.059, y0 - 0.066], [0.149, y0 - 0.141], [0.199, y0 - 0.241]].map((p) => new THREE.Vector2(p[0], p[1])), K.segmentos(40)), mInterior, false); giroG.add(inter);
    bomb = bombilla(0.04, giroG, [0, y0 - 0.15, 0]);
    if (op.luz !== false) { spot(giroG, [0, y0 - 0.12, 0], [0, -1, 0], 55, 6, 7); punto(giroG, [0, y0 - 0.3, 0], 4, 0.8); }
    cono = crearCono(Math.min(1.6, y0 - 0.3), 0.19, Math.min(1.6, y0 - 0.3) * Math.tan(55 * G) * 0.9, giroG); cono.position.y = y0 - 0.25;
    haloPadre = giroG; haloPos = [0, y0 - 0.2, 0]; alto = H;
  } else if (tipo === "aplique") {
    const Hm = op.montaje;
    const placa = K.malla(V.cilindro(0.06, 0.02, { bisel: 0.005, segmentos: K.segmentos(32) }).geometry, mCuerpo); placa.rotation.x = Math.PI / 2; placa.position.set(0, Hm, 0.01); giroG.add(placa);
    const brazo = cil(0.008, 0.008, 0.12, mCuerpo, 10); brazo.rotation.x = Math.PI / 2; brazo.position.set(0, Hm, 0.08);
    pant = torno([[0.06, -0.09], [0.065, 0.09]], mPant, 40); pant.position.set(0, Hm, 0.16);
    const inter = K.malla(new THREE.CylinderGeometry(0.058, 0.063, 0.178, K.segmentos(32), 1, true), mInterior, false); inter.position.set(0, Hm, 0.16); giroG.add(inter);
    bomb = bombilla(0.025, giroG, [0, Hm, 0.16]);
    if (op.luz !== false) { spot(giroG, [0, Hm + 0.07, 0.16], [0, 1, 0], 32, 3, 2); spot(giroG, [0, Hm - 0.07, 0.16], [0, -1, 0], 32, 4, 2.4); punto(giroG, [0, Hm, 0.3], 3, 0.25); }
    cono = new THREE.Group(); giroG.add(cono);
    const c1 = crearCono(0.8, 0.058, 0.4, cono); c1.position.set(0, Hm - 0.09, 0.16);
    const c2 = crearCono(0.6, 0.058, 0.3, cono); c2.rotation.x = Math.PI; c2.position.set(0, Hm + 0.09, 0.16);
    cono.material = c1.material; c2.material = c1.material;
    haloPadre = giroG; haloPos = [0, Hm, 0.2]; alto = Hm + 0.1;
  } else if (tipo === "tubo") {
    const H = op.techo, Lt = 1.22;
    for (const x of [-0.45, 0.45]) { const c = cil(0.0015, 0.0015, 0.3, mMetal, 4); c.position.set(x, H - 0.15, 0); }
    const carc = caja(Lt + 0.06, 0.06, 0.16, mCuerpo, 0.01); carc.position.y = H - 0.33;
    const difu = caja(Lt, 0.012, 0.13, mBomb, 0.004); difu.position.y = H - 0.366; bomb = difu;
    for (const x of [-1, 1]) { const tapa = caja(0.03, 0.05, 0.16, mOscuro, 0.006); tapa.position.set(x * (Lt / 2 + 0.03), H - 0.34, 0); }
    if (op.luz !== false) { punto(giroG, [-0.35, H - 0.45, 0], 7, 3.2); punto(giroG, [0.35, H - 0.45, 0], 7, 3.2); }
    haloPadre = giroG; haloPos = [0, H - 0.38, 0]; alto = H;
  }

  let halo = null;
  if (op.halo > 0 && haloPadre) {
    halo = V.halo({ pos: [0, 0, 0], color: cLuz, tam: tipo === "escritorio" ? 0.35 : tipo === "tubo" ? 1.6 : tipo === "techo" ? 0.6 : 0.5, intensidad: 1 });
    halo.parent.remove(halo); halo.position.set(...haloPos); haloPadre.add(halo);
    if (tipo === "tubo") halo.scale.set(1.9, 0.5, 1);
  }
  K.soldarCosturas(g);

  // ---------------------------------------------------------------- api
  const api = { encendido: op.encendido, intensidad: op.intensidad, parpadeo: op.parpadeo, giro: 0, brazo: -18, codo: 118, cabezal: -128 };
  api.luces = luces; api.luz = luces[0] || null;
  api.posar = (b, c, h) => { api.brazo = b; api.codo = c; if (h !== undefined) api.cabezal = h; return api; };
  api.apuntar = (p) => {               // ajusta el cabezal para alumbrar el punto p (coords. de la lámpara)
    if (tipo !== "escritorio") return api;
    const a1 = api.brazo * G, a2 = (api.brazo + api.codo) * G;
    const y = 0.06 + art.L1 * Math.cos(a1) + art.L2 * Math.cos(a2), z = art.L1 * Math.sin(a1) + art.L2 * Math.sin(a2);
    const dz = p[2] - z, dy = p[1] - y;          // dirección deseada del eje −y de la cabeza: (0, −cos r, −sin r)
    const r = Math.atan2(-dz, -dy);
    api.cabezal = r / G - api.brazo - api.codo; return api;
  };
  const valor = (t) => {
    let k = clamp(api.encendido, 0, 1.5) * Math.max(0, api.intensidad);
    const pa = clamp(api.parpadeo || 0, 0, 1);
    if (pa > 0) {
      const n = Math.floor(t * 24), h = K.hash(n, op.semilla), h2 = K.hash(n >> 2, op.semilla + 9);
      let f = 1 - pa * 0.25 * h;
      if (h2 < 0.22 * pa) f *= h < 0.5 ? 0.08 : 0.45;
      k *= f;
    }
    return k;
  };
  api.valor = valor;
  api.punto = () => { const v = new THREE.Vector3(); (bomb || g).getWorldPosition(v); return [v.x, v.y, v.z]; };
  g.updateMatrixWorld(true);
  if (bomb) { const v = new THREE.Vector3(); bomb.getWorldPosition(v); bombLocal = [v.x, v.y, v.z]; }
  api.medidas = { alto, bombilla: bombLocal };
  const cBomb = cLuz.clone(), baseHalo = halo ? halo.material.color.clone() : null, cIntBase = cLuz.clone();
  K.alCuadro((t) => {
    giroG.rotation.y = api.giro * G;
    if (tipo === "escritorio") {
      art.hombro.rotation.x = api.brazo * G; art.codoG.rotation.x = api.codo * G; art.mun.rotation.x = api.cabezal * G;
    }
    const k = valor(t), on = k > 0.002;
    for (const L of luces) { L.intensity = L.userData.base * k; L.visible = on; }
    mBomb.emissive.copy(cBomb); mBomb.emissiveIntensity = (tipo === "tubo" ? 1.6 : 3) * K.tema.brillo / 2.2 * Math.min(k, 1.6);
    mInterior.color.copy(cIntBase).multiplyScalar(0.06 + 1.6 * Math.min(k, 1.5));
    if (telaShade) mPant.emissiveIntensity = 0.55 * Math.min(k, 1.5);
    if (halo) { halo.material.color.copy(baseHalo).multiplyScalar(op.halo * Math.min(k, 1.5)); halo.visible = on; }
    if (cono) { const m = cono.material; if (m) m.opacity = clamp(op.cono, 0, 1) * 0.22 * Math.min(k, 1.5); cono.visible = on && op.cono > 0; }
  });
  api.partes = { cabeza, pantalla: pant, bombilla: bomb, cono, halo };
  api.grupo = g;
  return api;
});
