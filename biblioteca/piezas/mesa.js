/* BIBLIOTECA · mesa — mesas y muebles de superficie: escritorio, comedor, centro, noche (mesita), mostrador, pupitre.
 * Origen en el suelo, en el centro de la huella; frente +z = lado de quien se sienta o atiende (los cajones miran a +z).
 * Solo usa V (vm-3d.js).
 *
 * const m = VMBiblioteca.crear("mesa", {en: V, tipo: "escritorio", cajones: 3}).api;
 * m.poner(VMBiblioteca.crear("computadora", {en: V}), [0, -0.1]);   // apoya un objeto encima (hijo de la mesa)
 * Parámetros: tipo (escritorio|comedor|centro|noche|mostrador|pupitre) · ancho, fondo, alto (m; null = medida
 *   real del tipo: escritorio 1,4 × 0,7 × 0,75 · comedor 1,6 × 0,9 × 0,75 · centro 1,1 × 0,6 × 0,42 · noche
 *   0,45 × 0,4 × 0,55 · mostrador 1,8 × 0,6 × 1,05 · pupitre 0,65 × 0,5 × 0,74) · superficie (madera | laminado |
 *   vidrio | metal) · estructura (metal | madera | laminado | negro: patas y cuerpo) · madera (color de la madera,
 *   "#hex"; el tema la apaga de noche) · laminado (color del laminado: nombre de paleta o "#hex") · cajones (null =
 *   los del tipo; número) · ladoCajones ("der" | "izq", visto por quien se sienta) · semilla (veta) · sombra (0.45).
 * Presets: oficina, nordico, cristal, comedor_familiar, barra, escolar, velador.
 * api:
 *   superficie {altura, ancho, fondo, centro: [x,y,z], rect: [x0, z0, x1, z1] (útil, en coords. de la mesa),
 *     punto(u, v) → [x,y,z] (u, v 0…1 de izquierda a derecha y de atrás adelante), mundo([x,y,z]) → [x,y,z] mundo}
 *   poner(obj | api, [x, z] | {u, v}, giro° = 0) → obj apoyado en la superficie (queda como hijo de la mesa)
 *   cajon1, cajon2, … (ANIMABLES 0…1: abierto; el 1 es el de arriba) · abrir(i, u = 1)
 *   medidas {ancho, fondo, alto, cajones} · partes {tablero, patas[], cajones[]}
 */
VMBiblioteca.definir("mesa", /*META*/{
  "id": "mesa",
  "nombre": "Mesa",
  "categoria": "interior",
  "etiquetas": ["mesa", "escritorio", "comedor", "mesa de centro", "mesita de noche", "velador", "mostrador", "barra", "pupitre", "oficina", "cajones", "mueble", "interior"],
  "descripcion": "Mesa de medidas reales con tablero de madera con veta, laminado, vidrio o metal; seis tipos con patas, cuerpo y cajones animables; declara su superficie útil para apoyar objetos.",
  "dimensiones": {"ancho": 1.4, "fondo": 0.7, "alto": 0.75, "nota": "escritorio; comedor 1,6 × 0,9 × 0,75; centro 1,1 × 0,6 × 0,42; noche 0,45 × 0,4 × 0,55; mostrador 1,8 × 0,6 × 1,05; pupitre 0,65 × 0,5 × 0,74"},
  "apoyo": "suelo, centro de la huella; frente +z (lado de quien se sienta)",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "tipo": {"defecto": "escritorio", "tipo": "texto", "opciones": ["escritorio", "comedor", "centro", "noche", "mostrador", "pupitre"]},
    "ancho": {"defecto": null, "tipo": "numero"},
    "fondo": {"defecto": null, "tipo": "numero"},
    "alto": {"defecto": null, "tipo": "numero"},
    "superficie": {"defecto": null, "tipo": "texto", "opciones": ["madera", "laminado", "vidrio", "metal"]},
    "estructura": {"defecto": null, "tipo": "texto", "opciones": ["metal", "madera", "laminado", "negro"]},
    "madera": {"defecto": "#a8764a", "tipo": "color"},
    "laminado": {"defecto": "claro", "tipo": "color"},
    "cajones": {"defecto": null, "tipo": "numero"},
    "ladoCajones": {"defecto": "der", "tipo": "texto", "opciones": ["der", "izq"]},
    "semilla": {"defecto": 3, "tipo": "numero"},
    "sombra": {"defecto": 0.45, "tipo": "numero"}
  },
  "variantes": ["escritorio", "comedor", "centro", "noche", "mostrador", "pupitre"],
  "presets": {
    "oficina": {"tipo": "escritorio", "superficie": "laminado", "laminado": "claro", "estructura": "metal", "cajones": 3},
    "nordico": {"tipo": "escritorio", "superficie": "madera", "madera": "#c79a6b", "estructura": "madera", "cajones": 0, "ancho": 1.2, "fondo": 0.6},
    "cristal": {"tipo": "escritorio", "superficie": "vidrio", "estructura": "negro", "cajones": 0},
    "comedor_familiar": {"tipo": "comedor", "madera": "#8a5a36"},
    "barra": {"tipo": "mostrador", "superficie": "madera", "madera": "#6e4529", "estructura": "laminado", "laminado": "oscuro"},
    "escolar": {"tipo": "pupitre"},
    "velador": {"tipo": "noche", "madera": "#7a5034"}
  },
  "animaciones": ["cajon1", "cajon2", "cajon3", "abrir"],
  "muestras": [
    {"titulo": "escritorio · cajón abierto", "opciones": {"tipo": "escritorio"}, "llamar": ["abrir", 2, 0.8], "vista": {"az": 28, "el": 20}},
    {"titulo": "oficina (laminado)", "opciones": {"preset": "oficina"}, "vista": {"az": -30, "el": 18}},
    {"titulo": "cristal", "opciones": {"preset": "cristal"}, "vista": {"az": 30, "el": 24}},
    {"titulo": "comedor", "opciones": {"tipo": "comedor"}, "vista": {"az": 25, "el": 22}},
    {"titulo": "centro", "opciones": {"tipo": "centro", "estructura": "metal"}, "vista": {"az": 35, "el": 26}},
    {"titulo": "noche · cajón", "opciones": {"preset": "velador"}, "llamar": ["abrir", 1, 0.7], "vista": {"az": 30, "el": 22}},
    {"titulo": "barra", "opciones": {"preset": "barra"}, "vista": {"az": 35, "el": 14}},
    {"titulo": "pupitre", "opciones": {"tipo": "pupitre"}, "vista": {"az": 35, "el": 22}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const TIPOS = {
    escritorio: { ancho: 1.4, fondo: 0.7, alto: 0.75, sup: "madera", est: "metal", cajones: 3, grosor: 0.03 },
    comedor: { ancho: 1.6, fondo: 0.9, alto: 0.75, sup: "madera", est: "madera", cajones: 0, grosor: 0.035 },
    centro: { ancho: 1.1, fondo: 0.6, alto: 0.42, sup: "madera", est: "madera", cajones: 0, grosor: 0.04 },
    noche: { ancho: 0.45, fondo: 0.4, alto: 0.55, sup: "madera", est: "madera", cajones: 2, grosor: 0.025 },
    mostrador: { ancho: 1.8, fondo: 0.6, alto: 1.05, sup: "laminado", est: "laminado", cajones: 0, grosor: 0.04 },
    pupitre: { ancho: 0.65, fondo: 0.5, alto: 0.74, sup: "madera", est: "metal", cajones: 0, grosor: 0.022 },
  };
  const tipo = TIPOS[op.tipo] ? op.tipo : "escritorio";
  if (!TIPOS[op.tipo]) console.warn(`[mesa] tipo «${op.tipo}» desconocido; se usa escritorio`);
  const P = TIPOS[tipo];
  const W = op.ancho || P.ancho, D = op.fondo || P.fondo, H = op.alto || P.alto, tg = P.grosor;
  const nCaj = op.cajones === null || op.cajones === undefined ? P.cajones : Math.max(0, Math.round(op.cajones));
  const sup = op.superficie || P.sup, est = op.estructura || P.est;

  // ---------------------------------------------------------------- color y materiales (del tema)
  const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const fTema = clamp(lum(K.color("claro")) / lum(new THREE.Color(VMBiblioteca.temas.estudio.paleta.claro)), 0.4, 1.15);
  const tono = (x, lista) => {               // "#hex" fijo de quien la usa: el tema lo apaga (nocturno)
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
        for (let i = 0; i < 14; i++) {            // bandas anchas de tono
          const y = r() * h, hh = 20 + r() * 70;
          x.fillStyle = r() < 0.5 ? `rgba(40,20,8,${0.04 + r() * 0.06})` : `rgba(255,225,180,${0.03 + r() * 0.05})`;
          x.fillRect(0, y, w, hh);
        }
        for (let i = 0; i < 150; i++) {           // veta fina
          const y = r() * h, a = 0.05 + r() * 0.14, amp = 2 + r() * 9, f = 0.003 + r() * 0.008, ph = r() * 6;
          x.strokeStyle = r() < 0.62 ? `rgba(55,28,10,${a})` : `rgba(255,228,190,${a * 0.55})`;
          x.lineWidth = 0.6 + r() * 2.2;
          x.beginPath();
          for (let k = 0; k <= w; k += 8) x.lineTo(k, y + Math.sin(k * f + ph) * amp + Math.sin(k * f * 3.1 + ph * 2) * amp * 0.2);
          x.stroke();
        }
        for (let i = 0; i < 3; i++) {             // catedrales (arcos de veta)
          const cx = r() * w, cy = r() * h, n = 5 + Math.floor(r() * 5);
          for (let j = 0; j < n; j++) {
            x.strokeStyle = `rgba(60,30,10,${0.08 + r() * 0.08})`; x.lineWidth = 1 + r() * 1.5;
            x.beginPath(); x.ellipse(cx, cy, 60 + j * 22, 8 + j * 5, 0, Math.PI * 0.08, Math.PI * 0.92); x.stroke();
          }
        }
      });
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; tx.needsUpdate = true;
      cache.set(clave, tx); return tx;
    };
  })();
  const matMadera = (color, semilla) => {
    const m = K.mat("madera", "#ffffff", { unico: true });
    m.map = texMadera(color, semilla); m.needsUpdate = true; return m;
  };
  const mLam = K.mat("plastico", tono(op.laminado), { roughness: 0.38, clearcoat: 0.3 });
  const mMetal = K.mat("metal", "metal", { roughness: 0.32 });
  const mNegro = K.mat("metal", K.color("oscuro"), { roughness: 0.45, metalness: 0.6 });
  const mVidrio = K.mat("vidrio", K.color("claro").lerp(K.color("primario"), 0.08), { transparent: true, opacity: 0.32, roughness: 0.04, metalness: 0.1, depthWrite: false });
  const mHueco = K.mat("mate", K.color("oscuro").multiplyScalar(0.5));
  const madera = op.madera || "#a8764a";
  const mSup = sup === "madera" ? matMadera(madera, op.semilla) : sup === "vidrio" ? mVidrio : sup === "metal" ? mMetal : mLam;
  const mEst = est === "madera" ? matMadera(madera, op.semilla + 11) : est === "laminado" ? mLam : est === "negro" ? mNegro : mMetal;
  const mCuerpo = est === "metal" || est === "negro" ? (sup === "madera" ? matMadera(madera, op.semilla + 23) : mLam) : mEst;   // cajonera

  const g = new THREE.Group(); g.name = "mesa";
  const caja = (w, h, d, m, r, padre) => {
    const x = K.malla(V.caja(w, h, d, { radio: r === undefined ? Math.min(w, h, d) * 0.18 : r }).geometry, m);
    if (m && m.map) V.uvCaja(x, 0.9);
    (padre || g).add(x); return x;
  };
  const cil = (r0, r1, h, m, seg, padre) => { const x = K.malla(new THREE.CylinderGeometry(r0, r1, h, K.segmentos(seg || 16)), m); (padre || g).add(x); return x; };
  const patas = [];

  // ---------------------------------------------------------------- tablero
  const yTop = H - tg / 2;
  const tablero = caja(W, tg, D, mSup, sup === "vidrio" ? 0.006 : Math.min(0.012, tg * 0.4));
  tablero.position.y = yTop;
  if (sup === "vidrio") { tablero.castShadow = false; tablero.renderOrder = 2; }
  let supZ = 0;                 // centro z de la superficie útil (la barra vuela hacia +z)

  // ---------------------------------------------------------------- cajonera: carcasa de tableros + cajones que deslizan hacia +z
  const cajones = [];
  function cajonera(x0, x1, y0, y1, z0, z1, n, mC, mF) {
    const e = 0.016, w = x1 - x0, d = z1 - z0, hgt = y1 - y0, xc = (x0 + x1) / 2;
    const lado = (x) => { const p = caja(e, hgt, d, mC, 0.003); p.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2); };
    lado(x0 + e / 2); lado(x1 - e / 2);
    const fondo = caja(w - 2 * e, hgt, e, mC, 0.002); fondo.position.set(xc, (y0 + y1) / 2, z0 + e / 2);
    const piso = caja(w - 2 * e, e, d - e, mC, 0.002); piso.position.set(xc, y0 + e / 2, (z0 + z1) / 2 + e / 2);
    const techo = caja(w - 2 * e, e, d - e, mC, 0.002); techo.position.set(xc, y1 - e / 2, (z0 + z1) / 2 + e / 2);
    const hi = (hgt - 2 * e - (n - 1) * e) / n, gap = 0.003;
    for (let i = 0; i < n; i++) {
      const yt = y1 - e - i * (hi + e), yb = yt - hi;
      if (i > 0) { const s = caja(w - 2 * e, e, d - e, mC, 0.002); s.position.set(xc, yt + e / 2, (z0 + z1) / 2 + e / 2); }
      const cj = new THREE.Group(); cj.position.set(xc, 0, 0); g.add(cj);
      const wi = w - 2 * e - 2 * gap, hh = hi - 2 * gap, di = d - e - 0.03;
      const frente = caja(wi + 2 * e - 0.006, hi + e - 0.006, 0.018, mF, 0.004, cj); frente.position.set(0, (yt + yb) / 2, z1 + 0.009);
      const t = 0.01, hc = hh * 0.8, yc = yb + gap + hc / 2;
      for (const s of [-1, 1]) { const p = caja(t, hc, di, mC, 0.002, cj); p.position.set(s * (wi / 2 - t / 2 - 0.006), yc, z1 - di / 2); }
      const tras = caja(wi - 0.012, hc, t, mC, 0.002, cj); tras.position.set(0, yc, z1 - di + t / 2);
      const base = caja(wi - 0.012, t, di, mHueco, 0.002, cj); base.position.set(0, yb + gap + t / 2, z1 - di / 2);
      const tir = caja(Math.min(0.16, wi * 0.45), 0.012, 0.012, mMetal, 0.005, cj); tir.position.set(0, (yt + yb) / 2 + hi * 0.18, z1 + 0.034);
      for (const s of [-1, 1]) { const pie = cil(0.004, 0.004, 0.018, mMetal, 8, cj); pie.rotation.x = Math.PI / 2; pie.position.set(s * Math.min(0.06, wi * 0.2), tir.position.y, z1 + 0.022); }
      cajones.push({ grupo: cj, recorrido: di * 0.78 });
    }
  }

  // ---------------------------------------------------------------- por tipo
  const ladoS = op.ladoCajones === "izq" ? -1 : 1;
  if (tipo === "escritorio") {
    const anchoCaj = nCaj ? Math.min(0.42, W * 0.32) : 0;
    const xCaj0 = ladoS > 0 ? W / 2 - 0.03 - anchoCaj : -W / 2 + 0.03, xCaj1 = xCaj0 + anchoCaj;
    const ins = 0.05, hp = H - tg;
    const esquinas = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [sx, sz] of esquinas) {
      if (nCaj && sx === ladoS) continue;
      let p;
      if (est === "madera") { p = caja(0.05, hp, 0.05, mEst, 0.008); }
      else { p = caja(0.045, hp, 0.045, mEst, 0.01); }
      p.position.set(sx * (W / 2 - ins), hp / 2, sz * (D / 2 - ins)); patas.push(p);
    }
    // travesaños y faldón trasero (pudor)
    const xa = nCaj ? (ladoS > 0 ? -W / 2 + ins : xCaj1) : -W / 2 + ins, xb = nCaj ? (ladoS > 0 ? xCaj0 : W / 2 - ins) : W / 2 - ins;
    const panel = caja(xb - xa + 0.02, 0.3, 0.014, est === "madera" || sup === "vidrio" ? mEst : mCuerpo, 0.004); panel.position.set((xa + xb) / 2, H - tg - 0.17, -D / 2 + ins);
    if (!nCaj || ladoS > 0) { const tr = caja(0.03, 0.03, D - 2 * ins, mEst, 0.006); tr.position.set(-W / 2 + ins, 0.12, 0); }
    if (!nCaj || ladoS < 0) { const tr = caja(0.03, 0.03, D - 2 * ins, mEst, 0.006); tr.position.set(W / 2 - ins, 0.12, 0); }
    if (nCaj) {
      cajonera(xCaj0, xCaj1, 0.05, H - tg, -D / 2 + 0.03, D / 2 - 0.05, nCaj, mCuerpo, mCuerpo);
      const zocalo = caja(anchoCaj - 0.03, 0.05, D - 0.12, mHueco, 0.004); zocalo.position.set((xCaj0 + xCaj1) / 2, 0.025, -0.02);
    }
  } else if (tipo === "comedor") {
    const ins = 0.08, hp = H - tg;
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const p = est === "madera" ? cil(0.032, 0.022, hp, mEst, 18) : caja(0.045, hp, 0.045, mEst, 0.01);
      p.position.set(sx * (W / 2 - ins), hp / 2, sz * (D / 2 - ins)); patas.push(p);
    }
    for (const s of [-1, 1]) {
      const a = caja(W - 2 * ins, 0.08, 0.022, mEst, 0.005); a.position.set(0, H - tg - 0.045, s * (D / 2 - ins));
      const b = caja(0.022, 0.08, D - 2 * ins, mEst, 0.005); b.position.set(s * (W / 2 - ins), H - tg - 0.045, 0);
    }
  } else if (tipo === "centro") {
    const ins = 0.06, hp = H - tg;
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const p = est === "madera" ? caja(0.05, hp, 0.05, mEst, 0.01) : cil(0.014, 0.014, hp, mEst, 12);
      p.position.set(sx * (W / 2 - ins), hp / 2, sz * (D / 2 - ins)); patas.push(p);
    }
    const bal = caja(W - 2 * ins + 0.03, 0.022, D - 2 * ins + 0.03, mSup === mVidrio ? mEst : mSup, 0.006); bal.position.y = 0.13;
  } else if (tipo === "noche") {
    const hl = 0.1, e = 0.016;
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const p = cil(0.016, 0.011, hl, est === "metal" || est === "negro" ? mEst : mEst, 12); p.position.set(sx * (W / 2 - 0.04), hl / 2, sz * (D / 2 - 0.04)); patas.push(p);
    }
    const n = Math.max(1, nCaj || 1);
    cajonera(-W / 2 + 0.01, W / 2 - 0.01, hl, H - tg, -D / 2 + 0.01, D / 2 - 0.02, n, mCuerpo, mCuerpo);
    void e;
  } else if (tipo === "mostrador") {
    const vuelo = 0.22, Dc = D - vuelo, zc = -vuelo / 2;          // cuerpo atrás; la tapa vuela hacia +z
    const cuerpo = caja(W - 0.04, H - tg - 0.08, Dc, mEst, 0.01); cuerpo.position.set(0, 0.08 + (H - tg - 0.08) / 2, zc);
    const zoc = caja(W - 0.1, 0.08, Dc - 0.08, mHueco, 0.004); zoc.position.set(0, 0.04, zc - 0.02);
    const n = 6;                                                   // listones verticales en el frente
    for (let i = 0; i < n; i++) { const l = caja(0.012, H - tg - 0.16, 0.01, mMetal, 0.004); l.position.set(-W / 2 + 0.1 + i * (W - 0.2) / (n - 1), 0.12 + (H - tg - 0.16) / 2, zc + Dc / 2 + 0.004); }
    const barraPies = cil(0.012, 0.012, W - 0.1, mMetal, 12); barraPies.rotation.z = Math.PI / 2; barraPies.position.set(0, 0.22, zc + Dc / 2 + 0.09);
    for (const s of [-1, 1]) { const so = cil(0.008, 0.008, 0.08, mMetal, 8); so.rotation.x = Math.PI / 2; so.position.set(s * (W / 2 - 0.15), 0.22, zc + Dc / 2 + 0.05); }
    supZ = 0;
  } else if (tipo === "pupitre") {
    const r = 0.013, hp = H - tg;
    for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const p = cil(r, r, hp, mEst, 12); p.position.set(sx * (W / 2 - 0.04), hp / 2, sz * (D / 2 - 0.04)); patas.push(p);
      const tope = cil(r * 1.15, r * 1.15, 0.02, K.mat("goma", K.color("oscuro")), 12); tope.position.set(sx * (W / 2 - 0.04), 0.01, sz * (D / 2 - 0.04));
    }
    for (const s of [-1, 1]) { const tr = cil(0.01, 0.01, D - 0.08, mEst, 10); tr.rotation.x = Math.PI / 2; tr.position.set(s * (W / 2 - 0.04), 0.16, 0); }
    const bandeja = caja(W - 0.1, 0.012, D - 0.14, mEst, 0.003); bandeja.position.set(0, H - tg - 0.13, -0.05);
    const borde = caja(W - 0.1, 0.1, 0.012, mEst, 0.003); borde.position.set(0, H - tg - 0.08, -D / 2 + 0.06);
    const marco = caja(W - 0.06, 0.03, D - 0.06, mEst, 0.006); marco.position.set(0, H - tg - 0.015, 0);
  }

  if (op.sombra) {
    const sc = V.sombraContacto({ ancho: W * 1.25, fondo: D * 1.35, opacidad: op.sombra });
    sc.parent.remove(sc); sc.position.set(0, 0.003, 0); g.add(sc);
  }

  // ---------------------------------------------------------------- api
  const api = { medidas: { ancho: W, fondo: D, alto: H, cajones: cajones.length } };
  cajones.forEach((c, i) => { api["cajon" + (i + 1)] = 0; });
  api.abrir = (i, u) => { api["cajon" + (i || 1)] = u === undefined ? 1 : u; return api; };
  const yS = H, m = 0.03;
  const rect = tipo === "mostrador" ? [-W / 2 + m, -D / 2 + m, W / 2 - m, D / 2 - m] : [-W / 2 + m, -D / 2 + m, W / 2 - m, D / 2 - m];
  api.superficie = {
    altura: yS, ancho: rect[2] - rect[0], fondo: rect[3] - rect[1], centro: [0, yS, supZ], rect,
    punto: (u, v) => [rect[0] + (rect[2] - rect[0]) * u, yS, rect[1] + (rect[3] - rect[1]) * v],
    mundo: (p) => { g.updateMatrixWorld(true); const v = new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(g.matrixWorld); return [v.x, v.y, v.z]; },
  };
  api.poner = (obj, donde, giro) => {
    const o = obj && obj.isObject3D ? obj : obj && obj.grupo;
    if (!o) throw new Error("[mesa] poner(obj): obj debe ser un Object3D o la api de una pieza");
    const p = Array.isArray(donde) ? [donde[0], yS, donde[1]] : donde ? api.superficie.punto(donde.u === undefined ? 0.5 : donde.u, donde.v === undefined ? 0.5 : donde.v) : [0, yS, supZ];
    if (Math.abs(p[0]) > W / 2 || Math.abs(p[2]) > D / 2) console.warn("[mesa] poner: el punto queda fuera del tablero");
    if (o.parent) o.parent.remove(o);
    g.add(o); o.position.set(p[0], yS, p[2]); o.rotation.y = (giro || 0) * K.G;
    return obj;
  };
  K.alCuadro(() => {
    cajones.forEach((c, i) => { c.grupo.position.z = clamp(api["cajon" + (i + 1)] || 0, 0, 1) * c.recorrido; });
  });
  api.partes = { tablero, patas, cajones: cajones.map((c) => c.grupo) };
  api.grupo = g;
  return api;
});
