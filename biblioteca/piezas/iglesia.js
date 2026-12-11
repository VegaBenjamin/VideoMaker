/* BIBLIOTECA · iglesia — iglesia o capilla de pueblo: nave con techo a dos aguas, fachada con puerta de dos hojas en
 * arco, vitrales que brillan con la luz interior, atrio con escalones y torre con campanario y campana que se
 * mece. Variantes: colonial (encalada, arcos de medio punto, torre a un lado con cúpula), piedra (sillería,
 * arcos apuntados, rosetón, contrafuertes, ábside y torre con aguja) y madera (tejuela pintada, pórtico de
 * arcos y torre central de tres cuerpos sobre la fachada).
 * Origen en el suelo, en el centro de la planta de la nave; la fachada mira a +z; su izquierda es +x (la torre
 * de colonial y piedra va a ese lado). Solo usa V (vm-3d.js).
 *
 * const ig = VMBiblioteca.crear("iglesia", {en: V, variante: "colonial", semilla: 2}).api;
 * VM.tl.to(ig, {puertas: 80, luz: 1, duration: 1.2}, 2);  ig.repicar({desde: 3, hasta: 9});
 * Parámetros: variante (colonial|piedra|madera) · ancho, largo, altura (m de la nave y del muro; null = de la
 *   variante: 11 × 24 × 7,5 · 12 × 26 × 9 · 10 × 21 × 6) · torre (true) · altoTorre (factor, 1) · remate ("cruz" |
 *   "veleta" | "esfera") · muros, techo, molduras, puerta (colores: nombre de paleta, índice de lista o "#hex") ·
 *   atrio (true: plataforma con escalones al frente) · luz, puertas, campana (valores al empezar) · semilla.
 * api (ANIMABLE con GSAP, función de t): luz (0…1: vitrales, interior y faroles de la puerta) · puertas (° de
 *   apertura de las dos hojas, hacia adentro, 0…100) · campana (° de amplitud del vaivén, 0…70; la campana y su
 *   badajo se mecen a ~0,55 Hz) · repicar({desde = 0, hasta = desde + 6, amplitud = 45}) (sube y baja la amplitud
 *   suave entre esos segundos) · medidas {ancho, largo, alto (punta de la torre), muros, nivel (y del piso
 *   interior), frente (z del borde delantero del atrio o pórtico), puerta: {x, ancho, alto, suelo: [x,z] (al pie
 *   de los escalones), umbral: [x,y,z]}, acceso {punto: [x,z], ancho}, campana: [x,y,z], huella {xMin, xMax,
 *   zMin, zMax}} · aMundo([x,z]) · partes {muros, techo, vitrales, puertas: {I, D}, campana, interior}.
 */
VMBiblioteca.definir("iglesia", /*META*/{
  "id": "iglesia",
  "nombre": "Iglesia / capilla de pueblo",
  "categoria": "arquitectura",
  "etiquetas": ["iglesia", "capilla", "parroquia", "templo", "campanario", "campana", "torre", "vitral", "pueblo", "plaza", "colonial", "piedra", "madera", "aguja", "cupula"],
  "descripcion": "Iglesia de pueblo con nave a dos aguas, puerta de dos hojas, vitrales con luz interior, atrio y torre con campana que se mece; colonial encalada, de piedra con aguja o de madera con torre central.",
  "dimensiones": {"ancho": 15.4, "fondo": 27, "alto": 20, "nota": "colonial: nave 11 × 24 × 7,5 m y torre de 4,4 m de lado y ~20 m; piedra 12 × 26 con ábside y aguja de ~30 m; madera 10 × 21 con torre central de ~22 m"},
  "apoyo": "suelo, centro de la planta de la nave; fachada +z",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "colonial", "tipo": "texto", "opciones": ["colonial", "piedra", "madera"]},
    "ancho": {"defecto": null, "tipo": "numero|null"},
    "largo": {"defecto": null, "tipo": "numero|null"},
    "altura": {"defecto": null, "tipo": "numero|null"},
    "torre": {"defecto": true, "tipo": "booleano"},
    "altoTorre": {"defecto": 1, "tipo": "numero"},
    "remate": {"defecto": "cruz", "tipo": "texto", "opciones": ["cruz", "veleta", "esfera"]},
    "muros": {"defecto": null, "tipo": "color|null"},
    "techo": {"defecto": null, "tipo": "color|null"},
    "molduras": {"defecto": null, "tipo": "color|null"},
    "puerta": {"defecto": null, "tipo": "color|null"},
    "atrio": {"defecto": true, "tipo": "booleano"},
    "luz": {"defecto": 0, "tipo": "numero 0-1"},
    "puertas": {"defecto": 0, "tipo": "numero (grados)"},
    "campana": {"defecto": 0, "tipo": "numero (grados)"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["colonial", "piedra", "madera"],
  "presets": {
    "capilla": {"variante": "madera", "ancho": 8, "largo": 15, "altura": 5, "altoTorre": 0.8},
    "parroquia": {"variante": "colonial"},
    "catedral_chica": {"variante": "piedra", "ancho": 14, "largo": 32, "altura": 11, "altoTorre": 1.15},
    "noche": {"luz": 1}
  },
  "animaciones": ["luz", "puertas", "campana", "repicar"],
  "muestras": [
    {"titulo": "colonial", "opciones": {"variante": "colonial"}, "vista": {"az": 28, "el": 8}},
    {"titulo": "piedra", "opciones": {"variante": "piedra"}, "vista": {"az": 32, "el": 8}},
    {"titulo": "madera", "opciones": {"variante": "madera"}, "vista": {"az": -30, "el": 8}},
    {"titulo": "colonial · luz · puertas · campana", "opciones": {"variante": "colonial", "luz": 1, "puertas": 75, "campana": 40}, "vista": {"az": 8, "el": 3}},
    {"titulo": "piedra · vitrales", "opciones": {"variante": "piedra", "luz": 1}, "vista": {"az": 95, "el": 5}},
    {"titulo": "capilla · luz", "opciones": {"preset": "capilla", "luz": 0.8, "puertas": 60}, "vista": {"az": 20, "el": 6}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema, G = K.G;
  const clamp = K.clamp, mz = K.mezcla, sem = op.semilla | 0;
  const g = new THREE.Group(); g.name = "iglesia";
  const VAR = op.variante || "colonial";
  const DEF = { colonial: [11, 24, 7.5, 25], piedra: [12, 26, 9, 42], madera: [10, 21, 6, 36] }[VAR] || [11, 24, 7.5, 25];
  const W = op.ancho || DEF[0], L = op.largo || DEF[1], Hm = op.altura || DEF[2], pend = DEF[3] * G;
  const e = VAR === "madera" ? 0.25 : 0.6, kT = op.altoTorre || 1;
  const Hg = (W / 2 + 0.4) * Math.tan(pend);                 // alto del hastial
  const atrio = op.atrio !== false, y0 = atrio ? 0.45 : 0.15;  // piso interior

  // ---------------------------------------------------------------- kit geométrico local
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function Acum(tile) {
    const P = [], N = [], UV = [], tl = tile || 1, e1 = V3(0, 0, 0), e2 = V3(0, 0, 0), n = V3(0, 0, 0);
    const uvA = (p, q) => { const ax = Math.abs(q.x), ay = Math.abs(q.y), az = Math.abs(q.z);
      if (ay >= ax && ay >= az) return [p.x / tl, -p.z / tl];
      if (ax >= az) return [(q.x > 0 ? -p.z : p.z) / tl, p.y / tl];
      return [(q.z > 0 ? p.x : -p.x) / tl, p.y / tl]; };
    const A = {
      tri(a, b, c, nd, uvs) {
        e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2);
        if (n.lengthSq() < 1e-14) return A;
        let u = uvs;
        if (nd && n.dot(nd) < 0) { const t = b; b = c; c = t; n.negate(); if (u) u = [u[0], u[2], u[1]]; }
        n.normalize();
        [a, b, c].forEach((p, i) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); const q = u ? u[i] : uvA(p, n); UV.push(q[0], q[1]); });
        return A;
      },
      quad(a, b, c, d, nd, uvs) { A.tri(a, b, c, nd, uvs && [uvs[0], uvs[1], uvs[2]]); A.tri(a, c, d, nd, uvs && [uvs[0], uvs[2], uvs[3]]); return A; },
      vacio: () => !P.length,
      geo() { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); q.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); q.computeBoundingSphere(); return q; },
    };
    return A;
  }
  function caja(A, x0, x1, y0_, y1, z0, z1, m) {
    const c = [[x0, y0_, z0], [x1, y0_, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0_, z1], [x1, y0_, z1], [x1, y1, z1], [x0, y1, z1]].map((p) => { const v = V3(p[0], p[1], p[2]); return m ? v.applyMatrix4(m) : v; });
    const cen = V3((x0 + x1) / 2, (y0_ + y1) / 2, (z0 + z1) / 2); if (m) cen.applyMatrix4(m);
    const f = (a, b, cc, d) => { const n = V3(0, 0, 0).add(c[a]).add(c[b]).add(c[cc]).add(c[d]).multiplyScalar(0.25).sub(cen); A.quad(c[a], c[b], c[cc], c[d], n); };
    f(0, 1, 2, 3); f(4, 5, 6, 7); f(0, 4, 7, 3); f(1, 5, 6, 2); f(3, 2, 6, 7); f(0, 1, 5, 4);
  }
  const escalarUV = (geo, k, du, dv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k + (du || 0), uv.getY(i) * k + (dv || 0)); return geo; };

  // ---------------------------------------------------------------- texturas (por tema)
  const cache = T.__cache, tex = (k, f) => cache.get(k) || cache.set(k, f()).get(k);
  const txEncalado = tex("pueblo:encalado", () => V.textura(256, 256, (c, w, h) => {
    const r = K.aleatorio(21); c.fillStyle = "rgb(236,236,236)"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, rr = 10 + r() * 50, v = 205 + r() * 50;
      const gr = c.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${v},${v},${v},0.35)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = gr; c.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
    for (let i = 0; i < 2500; i++) { const v = 200 + r() * 55; c.fillStyle = `rgba(${v},${v},${v},0.6)`; c.fillRect(r() * w, r() * h, 1, 1); }
  }, { repetir: [1, 1] }));
  const txSillar = tex("pueblo:sillar", () => V.textura(512, 512, (c, w, h) => {
    const r = K.aleatorio(97), filas = 8, fh = h / filas; c.fillStyle = "rgb(150,146,138)"; c.fillRect(0, 0, w, h);
    for (let j = 0; j < filas; j++) { let x = -r() * 60;
      while (x < w) { const bw = 70 + r() * 80, v = 190 + r() * 50;
        for (const xx of [x, x - w]) { c.fillStyle = `rgb(${v},${v - 4},${v - 12})`; c.fillRect(xx + 3, j * fh + 3, bw - 6, fh - 6);
          c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(xx + 3, j * fh + 3, bw - 6, 4); }
        for (let i = 0; i < 40; i++) { const q = v - 15 - r() * 30; c.fillStyle = `rgba(${q},${q},${q},0.6)`; c.fillRect(x + 4 + r() * (bw - 10), j * fh + 4 + r() * (fh - 10), 2, 2); }
        x += bw; } }
  }, { repetir: [1, 1] }));
  const txTeja = tex("pueblo:teja", () => V.textura(256, 256, (c, w, h) => {
    const r = K.aleatorio(5), n = 5, cw = w / n, filas = 3, fh = h / filas;
    for (let j = 0; j < filas; j++) for (let i = 0; i < n; i++) {
      const x = i * cw, y = j * fh, v = 0.85 + r() * 0.3;
      const gr = c.createLinearGradient(x, 0, x + cw, 0);
      gr.addColorStop(0, `rgb(${110 * v | 0},${110 * v | 0},${110 * v | 0})`); gr.addColorStop(0.5, `rgb(${235 * v | 0},${235 * v | 0},${235 * v | 0})`); gr.addColorStop(1, `rgb(${110 * v | 0},${110 * v | 0},${110 * v | 0})`);
      c.fillStyle = gr; c.fillRect(x, y, cw, fh);
      const g2 = c.createLinearGradient(0, y, 0, y + fh); g2.addColorStop(0, "rgba(0,0,0,0.35)"); g2.addColorStop(0.25, "rgba(0,0,0,0)"); g2.addColorStop(1, "rgba(0,0,0,0.05)");
      c.fillStyle = g2; c.fillRect(x, y, cw, fh);
    }
  }, { repetir: [1, 1] }));
  const txEscama = tex("pueblo:escama", () => V.textura(256, 256, (c, w, h) => {
    const r = K.aleatorio(8), filas = 8, fh = h / filas, n = 8, cw = w / n; c.fillStyle = "rgb(90,90,90)"; c.fillRect(0, 0, w, h);
    for (let j = filas; j >= 0; j--) for (let i = -1; i <= n; i++) {
      const x = (i + (j % 2) * 0.5) * cw, y = j * fh, v = 175 + r() * 70;
      c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.moveTo(x + 1, y - fh * 0.2); c.lineTo(x + cw - 1, y - fh * 0.2); c.lineTo(x + cw - 1, y + fh * 0.55);
      c.quadraticCurveTo(x + cw / 2, y + fh * 1.05, x + 1, y + fh * 0.55); c.closePath(); c.fill();
      c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 1.5; c.stroke();
    }
  }, { repetir: [1, 1] }));
  const txVitral = tex("pueblo:vitral", () => V.textura(128, 256, (c, w, h) => {
    const r = K.aleatorio(404), cols = ["primario", "secundario", "acento", "claro"].map((k) => K.color(k));
    const css = (col, f) => `rgb(${Math.min(255, col.r * 255 * f) | 0},${Math.min(255, col.g * 255 * f) | 0},${Math.min(255, col.b * 255 * f) | 0})`;
    c.fillStyle = "#1a1a1a"; c.fillRect(0, 0, w, h);
    const nx = 4, ny = 9;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const col = cols[Math.floor(r() * cols.length)]; c.fillStyle = css(col, 0.75 + r() * 0.5); c.fillRect(i * w / nx + 2, j * h / ny + 2, w / nx - 4, h / ny - 4); }
    c.strokeStyle = "#1a1a1a"; c.lineWidth = 5; c.beginPath(); c.arc(w / 2, h * 0.3, w * 0.3, 0, 6.283); c.stroke();
    c.fillStyle = css(cols[2], 1.2); c.beginPath(); c.arc(w / 2, h * 0.3, w * 0.27, 0, 6.283); c.fill();
    c.strokeStyle = "#1a1a1a"; c.lineWidth = 3; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.beginPath(); c.moveTo(w / 2, h * 0.3); c.lineTo(w / 2 + Math.cos(a) * w * 0.27, h * 0.3 + Math.sin(a) * w * 0.27); c.stroke(); }
  }, { repetir: [1, 1] }));

  // ---------------------------------------------------------------- materiales y colores
  const lista = (k, d) => T.paleta[k] || d;
  const cMuro = op.muros ? K.color(op.muros, "muro") : VAR === "colonial" ? mz("claro", "acento", 0.04) : VAR === "piedra" ? mz("claro", "neutro", 0.38).lerp(K.color("acento"), 0.08) : K.color(lista("muro", ["#efe6d6"])[4 % lista("muro", [1]).length]).lerp(K.color("claro"), 0.15);
  const cMold = op.molduras ? K.color(op.molduras) : VAR === "colonial" ? mz("acento", "secundario", 0.35).lerp(K.color("claro"), 0.35) : VAR === "piedra" ? cMuro.clone().lerp(K.color("claro"), 0.3) : mz("claro", "neutro", 0.05);
  const cTecho = op.techo ? K.color(op.techo, "techo") : VAR === "colonial" ? K.color(lista("techo", ["#b4553e"])[0]) : VAR === "piedra" ? mz("oscuro", "neutro", 0.32).lerp(K.color("primario"), 0.08) : K.color(lista("techo", ["#4a4f58"])[1 % lista("techo", [1]).length]).lerp(K.color("neutro"), 0.2);
  const cPuerta = op.puerta ? K.color(op.puerta) : K.color(lista("madera", ["#7d5638"])[2 % lista("madera", [1]).length]).multiplyScalar(0.8);
  const cZoc = mz("neutro", "secundario", 0.15).lerp(K.color("oscuro"), 0.2);
  const txMuro = VAR === "piedra" ? txSillar : VAR === "madera" ? txEscama : txEncalado;
  const tileMuro = VAR === "piedra" ? 4 : VAR === "madera" ? 1.6 : 3;
  const M = {
    muro: K.mat("mate", cMuro, { map: txMuro, roughness: 0.88 }),
    mold: K.mat("mate", cMold, { map: VAR === "piedra" ? txSillar : txEncalado, roughness: 0.75 }),
    zoc: K.mat("mate", cZoc, { map: VAR === "madera" ? txEncalado : txSillar, roughness: 0.85 }),
    techo: K.mat("mate", cTecho, { map: VAR === "colonial" ? txTeja : txEscama, roughness: 0.75 }),
    puerta: K.mat("madera", cPuerta, { roughness: 0.55 }),
    hierro: K.mat("metal", mz("oscuro", "neutro", 0.15), { roughness: 0.45, metalness: 0.7 }),
    bronce: K.mat("metal", mz("acento", "secundario", 0.35).multiplyScalar(0.75), { roughness: 0.32, metalness: 1 }),
    piso: K.mat("mate", mz("claro", "neutro", 0.4), { map: txSillar, roughness: 0.8 }),
    madera: K.mat("madera", K.color(lista("madera", ["#9a6a44"])[0])),
  };
  const cLuz = mz("faro", "acento", 0.35);
  const mVitral = K.mat("vidrio", "#ffffff", { map: txVitral, emissive: "#ffffff", emissiveMap: txVitral, emissiveIntensity: 0, roughness: 0.2, unico: true, side: THREE.DoubleSide });
  const mInterior = K.mat("mate", mz("claro", "acento", 0.25).multiplyScalar(0.6), { side: THREE.BackSide, emissive: cLuz, emissiveIntensity: 0, unico: true });
  const mFarol = K.mat("plastico", "#ffffff", { emissive: cLuz, emissiveIntensity: 0, unico: true });

  const geos = {};                         // material → [geometrías]
  const poner = (k, geo) => { (geos[k] || (geos[k] = [])).push(geo); return geo; };
  const acs = {};
  const ac = (k, tile) => acs[k] || (acs[k] = Acum(tile || tileMuro));

  // ---------------------------------------------------------------- vanos (contornos en el plano del muro)
  function contorno(xc, yb, w, hs, tipo) {
    const r = w / 2, pts = [[xc - r, yb], [xc + r, yb], [xc + r, yb + hs]];
    if (tipo === "medio") for (let i = 1; i < 14; i++) { const a = i / 14 * Math.PI; pts.push([xc + r * Math.cos(a), yb + hs + r * Math.sin(a)]); }
    else if (tipo === "ojival") {
      const R = w * 0.85, th = Math.acos((R - r) / R), n = 8;
      for (let i = 1; i <= n; i++) { const a = th * i / n; pts.push([xc + r - R + R * Math.cos(a), yb + hs + R * Math.sin(a)]); }
      for (let i = n - 1; i >= 1; i--) { const a = th * i / n; pts.push([xc - r + R - R * Math.cos(a), yb + hs + R * Math.sin(a)]); }
    } else if (tipo === "circulo") { const cy = yb + r; return Array.from({ length: 28 }, (_, i) => { const a = -Math.PI / 2 + i / 28 * 2 * Math.PI; return [xc + r * Math.cos(a), cy + r * Math.sin(a)]; }); }
    pts.push([xc - r, yb + hs]);
    return pts;
  }
  const arcoTipo = VAR === "piedra" ? "ojival" : "medio";
  const subida = (w, tipo) => (tipo === "ojival" ? Math.sqrt(Math.pow(w * 0.85, 2) - Math.pow(w * 0.85 - w / 2, 2)) : tipo === "medio" ? w / 2 : 0);
  // Muro extruido con vanos: forma en (u, v) → mundo con la base (eu, ev, ew) y origen o (ew = hacia afuera; espesor e).
  function muro(ancho, alto, hast, vanos, base, o, clave, esp) {
    const s = new THREE.Shape(); s.moveTo(-ancho / 2, 0); s.lineTo(ancho / 2, 0); s.lineTo(ancho / 2, alto);
    if (hast) s.lineTo(0, alto + hast); s.lineTo(-ancho / 2, alto); s.closePath();
    for (const v of vanos) s.holes.push(new THREE.Path(v.map((p) => new THREE.Vector2(p[0], p[1]))));
    const geo = new THREE.ExtrudeGeometry(s, { depth: esp || e, bevelEnabled: false, curveSegments: 4 });
    escalarUV(geo, 1 / tileMuro);
    geo.applyMatrix4(new THREE.Matrix4().makeBasis(base[0], base[1], base[2]).setPosition(o[0], o[1], o[2]));
    return poner(clave || "muro", geo);
  }
  const BASES = {
    "+z": [V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)], "-z": [V3(-1, 0, 0), V3(0, 1, 0), V3(0, 0, -1)],
    "+x": [V3(0, 0, -1), V3(0, 1, 0), V3(1, 0, 0)], "-x": [V3(0, 0, 1), V3(0, 1, 0), V3(-1, 0, 0)],
  };
  const vitrales = [];
  // vitral: lámina con el contorno del vano, a media profundidad del muro
  function vitral(pts, base, o, prof) {
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    const geo = new THREE.ShapeGeometry(s, 6);
    let x0 = Infinity, x1 = -Infinity, ya = Infinity, yb = -Infinity;
    for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
    const P = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) - x0) / (x1 - x0), (P.getY(i) - ya) / (yb - ya));
    geo.translate(0, 0, prof);
    geo.applyMatrix4(new THREE.Matrix4().makeBasis(base[0], base[1], base[2]).setPosition(o[0], o[1], o[2]));
    vitrales.push(geo);
  }

  // ---------------------------------------------------------------- nave
  const zf = L / 2, zb = -L / 2;
  const dw = VAR === "madera" ? 1.8 : 2.2, dhs = VAR === "madera" ? 2.6 : 3.1;     // puerta: ancho y alto de jambas
  const puertaV = contorno(0, y0, dw, dhs, arcoTipo);
  const vanosF = [puertaV];
  let roseton = null;
  if (VAR === "piedra") { roseton = contorno(0, Hm - 0.3, 3.0, 0, "circulo"); vanosF.push(roseton); }
  else if (VAR === "colonial") { roseton = contorno(0, Hm + 0.1, 1.4, 0, "circulo"); vanosF.push(roseton); }
  else { roseton = contorno(0, y0 + dhs + 1.8, 0.9, 1.0, "medio"); vanosF.push(roseton); }
  muro(W, Hm, Hg - 0.3, vanosF, BASES["+z"], [0, 0, zf - e]);
  muro(W, Hm, Hg - 0.3, [], BASES["-z"], [0, 0, zb + e]);
  const nV = Math.max(3, Math.round((L - 4) / (VAR === "piedra" ? 4.2 : 4.6)));
  const wv = VAR === "piedra" ? 1.3 : VAR === "madera" ? 1.0 : 1.2, yv = VAR === "madera" ? 2.0 : 2.8, hv = Math.min(Hm - yv - wv / 2 - 0.9, VAR === "piedra" ? 3.6 : 2.8);
  const posV = Array.from({ length: nV }, (_, i) => -L / 2 + 2.6 + (L - 5.2) * (i + 0.5) / nV);
  for (const lado of ["+x", "-x"]) {
    const s = lado === "+x" ? 1 : -1;
    // u del muro: +x → u = −z ; −x → u = +z
    const vanos = posV.map((z) => contorno(-s * z, yv, wv, hv, arcoTipo));
    muro(L - 2 * e, Hm, 0, vanos, BASES[lado], [s * (W / 2 - e), 0, 0]);
    vanos.forEach((v) => vitral(v, BASES[lado], [s * (W / 2 - e), 0, 0], e * 0.45));
  }
  vitral(roseton, BASES["+z"], [0, 0, zf - e], e * 0.45);
  // arco de la puerta: la luneta (sobre las hojas) es vitral
  const luneta = puertaV.filter((p) => p[1] >= y0 + dhs - 1e-6);
  if (luneta.length > 2) vitral(luneta, BASES["+z"], [0, 0, zf - e], e * 0.5);
  // interior: caja invertida que brilla
  const interior = K.malla(new THREE.BoxGeometry(W - 2 * e - 0.02, Hm - y0 - 0.3, L - 2 * e - 0.02).translate(0, y0 + (Hm - y0 - 0.3) / 2 - 0.001, 0), mInterior, false);
  interior.castShadow = false; g.add(interior);
  // zócalo y cornisa
  const zo = ac("zoc", 2);
  const hz = VAR === "madera" ? 0.5 : 0.8;
  caja(zo, -W / 2 - 0.06, W / 2 + 0.06, 0, hz, zb - 0.06, zb + e);
  caja(zo, -W / 2 - 0.06, -W / 2 + e, 0, hz, zb - 0.06, zf + 0.06); caja(zo, W / 2 - e, W / 2 + 0.06, 0, hz, zb - 0.06, zf + 0.06);
  caja(zo, -W / 2 - 0.06, -dw / 2 - 0.02, 0, hz, zf - e, zf + 0.06); caja(zo, dw / 2 + 0.02, W / 2 + 0.06, 0, hz, zf - e, zf + 0.06);
  const mo = ac("mold", 2);
  for (const s of [1, -1]) caja(mo, s > 0 ? W / 2 - 0.05 : -W / 2 - 0.18, s > 0 ? W / 2 + 0.18 : -W / 2 + 0.05, Hm - 0.35, Hm, zb - 0.18, zf + 0.18);
  // remate del hastial (moldura inclinada) en fachada y fondo
  for (const zz of [zf, zb]) for (const s of [1, -1]) {
    const Lr = Math.hypot(W / 2 + 0.2, Hg), ang = Math.atan2(Hg, W / 2 + 0.2);
    const Mm = new THREE.Matrix4().makeTranslation(s * (W / 4 + 0.1), Hm - 0.05 + Hg / 2, zz).multiply(new THREE.Matrix4().makeRotationZ(-s * ang));
    caja(mo, -Lr / 2 - 0.1, Lr / 2 + 0.1, -0.16, 0.16, zz > 0 ? -0.05 : -0.2, zz > 0 ? 0.2 : 0.05, Mm);
  }
  // marcos de los vanos (jambas y arco de la puerta en relieve)
  const jam = VAR === "piedra" ? 0.7 : 0.4;
  for (const s of [-1, 1]) caja(mo, s > 0 ? dw / 2 : -dw / 2 - jam, s > 0 ? dw / 2 + jam : -dw / 2, 0.1, y0 + dhs + (VAR === "piedra" ? 0.4 : 0), zf - 0.02, zf + (VAR === "piedra" ? 0.25 : 0.12));
  if (VAR === "colonial") for (const s of [-1, 1]) caja(mo, s * (W / 2) - 0.45, s * (W / 2) + 0.12, 0, Hm, zf - 0.1, zf + 0.12);   // pilastras de esquina

  // ---------------------------------------------------------------- techo de la nave (dos aguas, cumbrera en z)
  const te = ac("techo", 1), vuelo = 0.55, Lt = L + (VAR === "madera" ? 0.6 : 0.8), espT = 0.18;
  const anchoFald = (W / 2 + vuelo) / Math.cos(pend);
  const yCum = Hm + (W / 2) * Math.tan(pend) + 0.12;
  for (const s of [1, -1]) {
    const Mr = new THREE.Matrix4().makeTranslation(0, yCum, 0).multiply(new THREE.Matrix4().makeRotationZ(-s * pend));
    const pts = [[0, -Lt / 2], [s * anchoFald, -Lt / 2], [s * anchoFald, Lt / 2], [0, Lt / 2]];
    const arriba = pts.map((p) => V3(p[0], 0, p[1]).applyMatrix4(Mr)), abajo = pts.map((p) => V3(p[0], -espT, p[1]).applyMatrix4(Mr));
    const nUp = V3(0, 1, 0).transformDirection(Mr);
    te.quad(arriba[0], arriba[1], arriba[2], arriba[3], nUp, [[0, 0], [anchoFald, 0], [anchoFald, Lt], [0, Lt]].map((q) => [q[1] / 1.2, q[0] / 1.2]));
    const lad = Acum(1);
    lad.quad(abajo[0], abajo[1], abajo[2], abajo[3], nUp.clone().negate());
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (i === 3) continue; lad.quad(abajo[i], abajo[j], arriba[j], arriba[i], V3(0, 0, 0).add(abajo[i]).add(abajo[j]).multiplyScalar(0.5).sub(V3(0, yCum - 1, 0))); }
    poner("mold", lad.geo());
  }
  poner("techo", new THREE.CylinderGeometry(0.16, 0.16, Lt, 10).rotateX(Math.PI / 2).translate(0, yCum + 0.02, 0));

  // ---------------------------------------------------------------- atrio / pórtico y escalones
  let zFrente = zf, porche = 0;
  if (VAR === "madera") {                                  // pórtico de arcos a todo el ancho de la fachada
    porche = 2.4;
    const pz = zf + porche, alto = 3.3;
    const piso = ac("madera", 1); caja(piso, -W / 2 - 0.1, W / 2 + 0.1, 0, y0, zf, pz + 0.2);
    const nA = 5, wA = (W + 0.2) / nA;
    const vanos = Array.from({ length: nA }, (_, i) => contorno(-W / 2 - 0.1 + wA * (i + 0.5), y0, wA - 0.5, alto - y0 - wA * 0.5 - 0.35, "medio"));
    const s = new THREE.Shape(); s.moveTo(-W / 2 - 0.1, y0); s.lineTo(W / 2 + 0.1, y0); s.lineTo(W / 2 + 0.1, alto); s.lineTo(-W / 2 - 0.1, alto); s.closePath();
    for (const v of vanos) s.holes.push(new THREE.Path(v.map((p) => new THREE.Vector2(p[0], p[1]))));
    const ga = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false, curveSegments: 4 }); escalarUV(ga, 1 / tileMuro); ga.translate(0, 0, pz - 0.22); poner("mold", ga);
    const tp = Acum(1), yA = alto + 0.15, yB = Math.min(Hm - 0.4, alto + 1.2);
    const a0 = V3(-W / 2 - 0.3, yA, pz + 0.35), a1 = V3(W / 2 + 0.3, yA, pz + 0.35), b1 = V3(W / 2 + 0.3, yB, zf), b0 = V3(-W / 2 - 0.3, yB, zf);
    const Lp = a0.distanceTo(b0);
    tp.quad(a0, a1, b1, b0, V3(0, 1, 0.3), [[0, 0], [(W + 0.6) / 1.2, 0], [(W + 0.6) / 1.2, Lp / 1.2], [0, Lp / 1.2]]);
    poner("techo", tp.geo());
    const lp = Acum(1); lp.quad(a0.clone().setY(yA - 0.12), a1.clone().setY(yA - 0.12), b1.clone().setY(yB - 0.12), b0.clone().setY(yB - 0.12), V3(0, -1, 0)); caja(lp, -W / 2 - 0.3, W / 2 + 0.3, alto, yA, pz - 0.25, pz + 0.38); poner("mold", lp.geo());
    for (let k = 1; k <= 2; k++) caja(piso, -1.6, 1.6, 0, y0 * k / 3, pz + 0.2, pz + 0.2 + 0.35 * (3 - k));
    zFrente = pz + 0.2 + 0.7;
  } else if (atrio) {
    const da = 3.2, pa = ac("zoc", 2);
    caja(pa, -W / 2 - 0.6, W / 2 + 0.6, 0, y0, zf, zf + da);
    for (let k = 1; k <= 2; k++) caja(pa, -W / 2 - 0.6, W / 2 + 0.6, 0, y0 * k / 3, zf + da, zf + da + 0.36 * (3 - k));
    zFrente = zf + da + 0.72;
  }

  // ---------------------------------------------------------------- puertas (dos hojas que abren hacia adentro)
  const pivs = {};
  for (const s of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(s * dw / 2, y0, zf - e * 0.55); g.add(piv);
    const hoja = Acum(1), w2 = dw / 2;
    caja(hoja, s > 0 ? -w2 : 0, s > 0 ? 0 : w2, 0, dhs, -0.04, 0.04);
    for (const yy of [0.35, dhs * 0.55]) caja(hoja, s > 0 ? -w2 + 0.12 : 0.12, s > 0 ? -0.12 : w2 - 0.12, yy, yy + dhs * 0.3, 0.035, 0.07);
    const mh = K.malla(hoja.geo(), M.puerta); piv.add(mh);
    const cl = K.malla(new THREE.SphereGeometry(0.05, 8, 6).translate(s > 0 ? -w2 + 0.15 : w2 - 0.15, dhs * 0.48, 0.09), M.hierro); piv.add(cl);
    pivs[s > 0 ? "I" : "D"] = piv;
  }
  // faroles de pared junto a la puerta
  const faroles = [];
  for (const s of [1, -1]) {
    const f = K.malla(new THREE.BoxGeometry(0.22, 0.34, 0.22).translate(s * (dw / 2 + 0.75), y0 + 2.5, zf + 0.25), mFarol); g.add(f); faroles.push(f);
    const so = Acum(1); caja(so, s * (dw / 2 + 0.75) - 0.03, s * (dw / 2 + 0.75) + 0.03, y0 + 2.3, y0 + 2.36, zf, zf + 0.28); caja(so, s * (dw / 2 + 0.75) - 0.14, s * (dw / 2 + 0.75) + 0.14, y0 + 2.67, y0 + 2.71, zf + 0.1, zf + 0.4); poner("hierro", so.geo());
  }

  // ---------------------------------------------------------------- ábside (piedra) y contrafuertes
  if (VAR === "piedra") {
    const rA = W / 2 - 1.2, hA = Hm * 0.82;
    const ab = new THREE.CylinderGeometry(rA, rA, hA, K.segmentos(28), 1, true, Math.PI / 2, Math.PI); ab.translate(0, hA / 2, zb); escalarUV(ab, 1);
    { const uv = ab.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * rA / tileMuro, uv.getY(i) * hA / tileMuro); }
    poner("muro", ab);
    const tA = new THREE.ConeGeometry(rA + 0.5, 3.2, K.segmentos(28), 1, true, Math.PI / 2, Math.PI); tA.translate(0, hA + 1.6, zb); poner("techo", tA);
    for (const s of [1, -1]) for (let i = 0; i <= nV; i++) {
      const z = i === 0 ? zb + 0.5 : i === nV ? zf - 0.5 : (posV[i - 1] + posV[i]) / 2;
      caja(zo, s * (W / 2) - (s > 0 ? 0 : 0.9), s * (W / 2) + (s > 0 ? 0.9 : 0), 0, Hm * 0.55, z - 0.35, z + 0.35);
      caja(mo, s * (W / 2) - (s > 0 ? 0 : 0.55), s * (W / 2) + (s > 0 ? 0.55 : 0), Hm * 0.55, Hm - 0.4, z - 0.3, z + 0.3);
    }
  }

  // ---------------------------------------------------------------- torre y campanario
  let alto = yCum + 0.2, campana = null, posCamp = [0, 0, 0], xMin = -W / 2 - 0.2, xMax = W / 2 + 0.2;
  const yugo = new THREE.Group();
  if (op.torre !== false) {
    let tx, tz, tw, yBase, hCuerpo;
    if (VAR === "colonial") { tw = 4.4; tx = W / 2 + tw / 2 - 0.2; tz = zf - tw / 2 + 0.3; yBase = 0; hCuerpo = 12 * kT; }
    else if (VAR === "piedra") { tw = 5; tx = W / 2 + tw / 2 - 0.3; tz = zf - tw / 2 + 0.6; yBase = 0; hCuerpo = 15 * kT; }
    else { tw = 3.4; tx = 0; tz = zf - e - tw / 2 - 0.03; yBase = Hm - 1.2; hCuerpo = Math.max(yCum + 1.2, Hm + 4 * kT); }
    xMax = Math.max(xMax, tx + tw / 2 + 0.3);
    const tc = ac("muro", tileMuro);
    caja(tc, tx - tw / 2, tx + tw / 2, yBase, hCuerpo, tz - tw / 2, tz + tw / 2);
    // impostas y cornisas
    const cornisa = (y, d, hgt) => caja(mo, tx - tw / 2 - d, tx + tw / 2 + d, y, y + hgt, tz - tw / 2 - d, tz + tw / 2 + d);
    if (VAR !== "madera") { caja(zo, tx - tw / 2 - 0.08, tx + tw / 2 + 0.08, 0, hz, tz - tw / 2 - 0.08, tz + tw / 2 + 0.08); cornisa(Hm - 0.35, 0.12, 0.35); }
    cornisa(hCuerpo - 0.3, 0.2, 0.3);
    // ventanita en la torre (colonial y piedra)
    if (VAR !== "madera") {
      const vT = contorno(0, hCuerpo * 0.55, 0.7, 1.2, arcoTipo);
      const sh = new THREE.ShapeGeometry(new THREE.Shape(vT.map((p) => new THREE.Vector2(p[0], p[1]))), 6); sh.translate(tx, 0, tz + tw / 2 + 0.01); poner("zocOsc", sh);
    }
    // cuerpo de campanas: cuatro muros con un arco cada uno
    const hB = VAR === "madera" ? 3.0 : 4.2 * kT, wB = tw - (VAR === "piedra" ? 0.6 : 0.4), eB = VAR === "madera" ? 0.2 : 0.4, yB = hCuerpo;
    const arcoB = contorno(0, 0.7, wB * 0.5, hB - 0.7 - subida(wB * 0.5, arcoTipo) - 0.4, arcoTipo);
    for (const l of ["+z", "-z", "+x", "-x"]) {
      const s = l[0] === "+" ? 1 : -1, ejeZ = l[1] === "z";
      const anchoM = ejeZ ? wB : wB - 2 * eB;
      const o = ejeZ ? [tx, yB, tz + s * (wB / 2 - eB)] : [tx + s * (wB / 2 - eB), yB, tz];
      muro(anchoM, hB, 0, [arcoB], BASES[l], o, "muro", eB);
      if (VAR === "madera") for (let k = 0; k < 6; k++) {      // persianas de madera en el arco
        const yy = 1.0 + k * 0.32, lw = wB * 0.5 + 0.05;
        const Mm = new THREE.Matrix4().makeBasis(BASES[l][0], BASES[l][1], BASES[l][2]).setPosition(o[0], o[1], o[2]);
        caja(mo, -lw / 2, lw / 2, yy, yy + 0.05, eB * 0.3, eB * 0.7, Mm);
      }
    }
    caja(mo, tx - wB / 2 - 0.05, tx + wB / 2 + 0.05, yB - 0.05, yB + 0.12, tz - wB / 2 - 0.05, tz + wB / 2 + 0.05);
    const yC = yB + hB;
    cornisa(yC, VAR === "madera" ? 0.15 : 0.3, 0.4);
    // campana con yugo y badajo (vaivén en x)
    yugo.position.set(tx, yB + hB - 0.55, tz); g.add(yugo);
    const rC = Math.min(0.55, wB * 0.2), perfil = [[0.02, 0], [rC * 0.42, 0], [rC * 0.5, -0.08], [rC * 0.56, -0.4], [rC * 0.72, -0.78], [rC * 0.98, -1.0], [rC, -1.06], [rC * 0.9, -1.07], [0.02, -0.95]].map((p) => [p[0], p[1] * rC * 1.65]);
    campana = K.malla(new THREE.LatheGeometry(perfil.map((p) => new THREE.Vector2(p[0], p[1])).reverse(), K.segmentos(32)), M.bronce); campana.position.y = -0.18; yugo.add(campana);
    const yg = Acum(1); caja(yg, -wB / 2 + eB, wB / 2 - eB, -0.2, 0.05, -0.14, 0.14); yugo.add(K.malla(yg.geo(), M.madera));
    const badajo = new THREE.Group(); badajo.position.y = -0.3; yugo.add(badajo);
    badajo.add(K.malla(new THREE.CylinderGeometry(0.025, 0.025, rC * 1.2, 6).translate(0, -rC * 0.6, 0), M.hierro));
    badajo.add(K.malla(new THREE.SphereGeometry(0.07, 10, 8).translate(0, -rC * 1.25, 0), M.hierro));
    yugo.userData.badajo = badajo;
    posCamp = [tx, yB + hB - 1.0, tz];
    // remate de la torre
    let yTop = yC + 0.4;
    if (VAR === "colonial") {
      const rD = tw * 0.36;
      const tam = Acum(1); caja(tam, tx - tw / 2 + 0.3, tx + tw / 2 - 0.3, yTop, yTop + 0.9, tz - tw / 2 + 0.3, tz + tw / 2 - 0.3); poner("muro", tam.geo());
      poner("techo", new THREE.SphereGeometry(rD, K.segmentos(24), K.segmentos(10), 0, Math.PI * 2, 0, Math.PI / 2).translate(tx, yTop + 0.9, tz));
      poner("mold", new THREE.CylinderGeometry(0.28, 0.32, 0.9, 12).translate(tx, yTop + 0.9 + rD + 0.3, tz));
      poner("techo", new THREE.SphereGeometry(0.34, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(tx, yTop + 0.9 + rD + 0.75, tz));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {           // pináculos
        const px = tx + sx * (tw / 2 - 0.1), pz = tz + sz * (tw / 2 - 0.1);
        poner("mold", new THREE.CylinderGeometry(0.22, 0.22, 0.5, 8).translate(px, yTop + 0.25, pz));
        poner("mold", new THREE.SphereGeometry(0.2, 10, 8).translate(px, yTop + 0.7, pz));
      }
      yTop = yTop + 0.9 + rD + 1.1;
    } else {
      const hA2 = VAR === "piedra" ? 11 * kT : 6.5 * kT, rB = tw * (VAR === "piedra" ? 0.62 : 0.66);
      const agu = new THREE.ConeGeometry(rB, hA2, 8, 1, true); agu.rotateY(Math.PI / 8);
      { const uv = agu.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rB * 4.5, uv.getY(i) * hA2 / 1.1); }
      agu.translate(tx, yTop + hA2 / 2, tz); poner("techo", agu);
      if (VAR === "piedra") for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const px = tx + sx * (tw / 2 - 0.05), pz = tz + sz * (tw / 2 - 0.05);
        poner("mold", new THREE.CylinderGeometry(0.25, 0.25, 0.9, 6).translate(px, yTop + 0.45, pz));
        poner("mold", new THREE.ConeGeometry(0.3, 1.6, 6).translate(px, yTop + 1.7, pz));
      }
      yTop = yTop + hA2 - 0.1;
    }
    // remate: cruz, veleta o esfera
    const rm = Acum(1), rem = op.remate || "cruz";
    caja(rm, tx - 0.04, tx + 0.04, yTop - 0.2, yTop + 0.6, tz - 0.04, tz + 0.04);
    if (rem === "cruz") { caja(rm, tx - 0.05, tx + 0.05, yTop + 0.6, yTop + 1.9, tz - 0.05, tz + 0.05); caja(rm, tx - 0.45, tx + 0.45, yTop + 1.25, yTop + 1.35, tz - 0.05, tz + 0.05); yTop += 1.9; }
    else if (rem === "veleta") { caja(rm, tx - 0.03, tx + 0.03, yTop + 0.6, yTop + 1.5, tz - 0.03, tz + 0.03); caja(rm, tx - 0.6, tx + 0.6, yTop + 1.2, yTop + 1.26, tz - 0.02, tz + 0.02); caja(rm, tx + 0.35, tx + 0.65, yTop + 1.15, yTop + 1.45, tz - 0.01, tz + 0.01); yTop += 1.5; }
    else { poner("hierro", new THREE.SphereGeometry(0.25, 14, 10).translate(tx, yTop + 0.85, tz)); yTop += 1.1; }
    poner("hierro", rm.geo());
    alto = yTop;
  }

  // ---------------------------------------------------------------- mallas
  const mZocOsc = K.mat("mate", mz("oscuro", "vidrio", 0.5), { roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  for (const k in acs) if (!acs[k].vacio()) poner(k, acs[k].geo());
  const mallas = {};
  for (const k in geos) {
    const mm = k === "zocOsc" ? mZocOsc : M[k];
    const ms = K.malla(K.fusionar(geos[k]), mm, k !== "zocOsc"); ms.name = "iglesia-" + k; g.add(ms); mallas[k] = ms;
  }
  const mVit = K.malla(K.fusionar(vitrales), mVitral, false); g.add(mVit);
  K.soldarCosturas(g);
  if (V.sombraContacto) {
    const sc = V.sombraContacto({ ancho: (xMax - xMin) * 1.1, fondo: (zFrente - zb) * 1.08 + (VAR === "piedra" ? 4 : 0), opacidad: 0.4 });
    sc.parent.remove(sc); sc.position.set((xMin + xMax) / 2, 0.004, (zFrente + zb - (VAR === "piedra" ? 4 : 0)) / 2); g.add(sc);
  }

  // ---------------------------------------------------------------- api
  const api = { luz: op.luz || 0, puertas: op.puertas || 0, campana: op.campana || 0 };
  const repiques = [];
  api.repicar = (o) => { o = Object.assign({ desde: 0, amplitud: 45 }, o || {}); if (o.hasta === undefined) o.hasta = o.desde + 6; repiques.push(o); return api; };
  K.alCuadro((t) => {
    const l = clamp(api.luz, 0, 1.5), b = T.brillo;
    mVitral.emissiveIntensity = l * b * 0.55; mInterior.emissiveIntensity = l * 0.6; mFarol.emissiveIntensity = l * b * 1.1;
    const p = clamp(api.puertas, 0, 100) * G;
    if (pivs.I) pivs.I.rotation.y = -p; if (pivs.D) pivs.D.rotation.y = p;
    if (campana) {
      let A = clamp(api.campana, 0, 80);
      for (const r of repiques) {
        if (t < r.desde || t > r.hasta + 2) continue;
        const sube = clamp((t - r.desde) / 1.5, 0, 1), baja = clamp(1 - (t - r.hasta) / 2, 0, 1);
        A = Math.max(A, r.amplitud * sube * sube * (3 - 2 * sube) * baja * baja * (3 - 2 * baja));
      }
      const w = 2 * Math.PI * 0.55, ang = A * G * Math.sin(w * t);
      yugo.rotation.x = ang;
      yugo.userData.badajo.rotation.x = -A * G * 0.35 * Math.sin(w * t - 0.9);
    }
  });
  const suelo = [0, zFrente + 0.4];
  api.medidas = { ancho: xMax - xMin, largo: L, alto, muros: Hm, nivel: y0, frente: zFrente, voladizo: zFrente - zf,
    puerta: { x: 0, ancho: dw, alto: dhs + dw / 2, suelo, umbral: [0, y0, zf + 0.5] },
    acceso: { punto: suelo, ancho: VAR === "madera" ? 3.2 : W + 1.2 }, campana: posCamp,
    huella: { xMin, xMax, zMin: zb - (VAR === "piedra" ? W / 2 - 0.7 : 0.6), zMax: zFrente } };
  const UP = V3(0, 1, 0);
  api.aMundo = (q) => { const v = V3(q[0], 0, q[1]).applyAxisAngle(UP, g.rotation.y).add(g.position); return [v.x, v.z]; };
  api.partes = { muros: mallas.muro, techo: mallas.techo, vitrales: mVit, puertas: pivs, campana: yugo, interior, faroles };
  api.grupo = g;
  return api;
});
