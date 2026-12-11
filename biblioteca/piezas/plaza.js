/* BIBLIOTECA · plaza — plaza central de pueblo: explanada pavimentada elevada (a la altura de la acera) con paseos en
 * cruz y en diagonal, ocho canteros de césped con árboles y flores, bancos, faroles clásicos, jardineras, un centro
 * (fuente con agua animada, quiosco de música o monumento genérico) y, alrededor, la calle de anillo con su acera
 * exterior y bocas que encajan con la pieza `calle` (mismos carriles, anchoCarril y acera).
 * Origen en el centro de la plaza, en la superficie de la calzada del anillo (y = 0); explanada y aceras a 0,15.
 * Lados: "+z" (frente), "-z", "+x" (izquierda), "-x". Requiere arbol, vegetacion y farola (V basta).
 *
 * const p = VMBiblioteca.crear("plaza", {en: V, centro: "fuente", bocas: ["+x", "-x", "+z"], semilla: 2}).api;
 * Parámetros: ancho, fondo (m de la explanada; 34 × 34) · centro ("fuente" | "quiosco" | "monumento" | "ninguno") ·
 *   calles (true: anillo de calzada + acera exterior) · bocas (lados con calle que sale; null = los cuatro) ·
 *   carriles (2), anchoCarril (3), acera (2,2): los de la calle que encaja en cada boca · calzada ("adoquin" |
 *   "asfalto") · pavimento ("losas" | "adoquin" | "maicillo") · diagonales (true: paseos en diagonal) · arboles
 *   (true) · especie (de `arbol`: frondoso, palmera, conifera…) · estacion · flores · bancos · faroles · jardineras
 *   · pasos (cebras en el anillo) · agua (0…1 al empezar) · nivel (faroles, 0…1) · luz (quiosco: guirnalda) ·
 *   viento (0,3) · detalle ("alto" | "bajo": sin flores ni jardineras, árboles simples) · semilla.
 * Medidas reales: banco de 1,8 m (asiento a 0,45), faroles de 3,6 m, fuente de ~7 m de diámetro y 2,4 m de alto,
 *   quiosco octogonal de 8,4 m con piso a 1 m, monumento de ~11 m.
 * api: ANIMABLES agua (0…1: caudal de la fuente), farolas (0…1: nivel de los faroles), viento (árboles y flores),
 *   luz (0…1: guirnalda del quiosco) · medidas {ancho, fondo, exterior: [ancho, fondo] (hasta la línea de
 *   fachadas), calzada, acera, alturaAcera, bocas: [{lado, pos: [x,z], dir: [dx,dz], ancho}] (borde exterior de la
 *   acera: ahí empieza la calle), frentes: [{lado, a: [x,z], b: [x,z], mira: [dx,dz]}] (tramos de la línea de
 *   fachadas que miran a la plaza, para casas e iglesia), centro: {tipo, radio}} · bancos [{api, pos: [x,y,z],
 *   giro, asiento}] (para VMAcciones.sentarse) · paseo() → [[x,z], …] vuelta a la plaza por el paseo perimetral
 *   (cerrada; para caminar) · lugar(nombre) → {pos: [x,y,z], giro} ("centro", "banco_n", "entrada_+z"…) ·
 *   arboles [api] · farolas [api] · aMundo([x,z]) · partes {suelo, canteros, centro, agua}.
 */
VMBiblioteca.definir("plaza", /*META*/{
  "id": "plaza",
  "nombre": "Plaza de pueblo",
  "categoria": "ciudad",
  "etiquetas": ["plaza", "plaza de armas", "plaza mayor", "pueblo", "fuente", "pileta", "quiosco", "glorieta", "monumento", "obelisco", "parque", "bancos", "faroles", "jardin", "centro"],
  "descripcion": "Plaza central de pueblo con paseos en cruz y diagonal, canteros con árboles y flores, bancos, faroles, jardineras y fuente, quiosco o monumento al centro, rodeada por la calle de anillo con bocas que encajan con la pieza calle.",
  "dimensiones": {"ancho": 50.4, "fondo": 50.4, "alto": 9, "nota": "explanada de 34 × 34 m + anillo de 6 m + acera de 2,2 m (línea de fachadas a 25,2 m del centro); quiosco 8,4 m, monumento 11 m de alto"},
  "apoyo": "centro de la plaza, en la calzada del anillo (y = 0); explanada y aceras a 0,15",
  "encaje": {"boca": "ancho = carriles·anchoCarril + 2·acera; el tramo de calle empieza en bocas[i].pos y sigue en bocas[i].dir", "alturaAcera": 0.15},
  "requiere": ["arbol", "vegetacion", "farola"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "ancho": {"defecto": 34, "tipo": "numero (m)"},
    "fondo": {"defecto": null, "tipo": "numero|null"},
    "centro": {"defecto": "fuente", "tipo": "texto", "opciones": ["fuente", "quiosco", "monumento", "ninguno"]},
    "calles": {"defecto": true, "tipo": "booleano"},
    "bocas": {"defecto": null, "tipo": "lista de lados|null", "opciones": ["+z", "-z", "+x", "-x"]},
    "carriles": {"defecto": 2, "tipo": "numero"},
    "anchoCarril": {"defecto": 3, "tipo": "numero"},
    "acera": {"defecto": 2.2, "tipo": "numero"},
    "calzada": {"defecto": "adoquin", "tipo": "texto", "opciones": ["adoquin", "asfalto"]},
    "pavimento": {"defecto": "losas", "tipo": "texto", "opciones": ["losas", "adoquin", "maicillo"]},
    "diagonales": {"defecto": true, "tipo": "booleano"},
    "arboles": {"defecto": true, "tipo": "booleano"},
    "especie": {"defecto": "frondoso", "tipo": "texto"},
    "estacion": {"defecto": "verano", "tipo": "texto", "opciones": ["primavera", "verano", "otono", "invierno"]},
    "flores": {"defecto": true, "tipo": "booleano"},
    "bancos": {"defecto": true, "tipo": "booleano"},
    "faroles": {"defecto": true, "tipo": "booleano"},
    "jardineras": {"defecto": true, "tipo": "booleano"},
    "pasos": {"defecto": true, "tipo": "booleano"},
    "agua": {"defecto": 1, "tipo": "numero 0-1"},
    "nivel": {"defecto": 0, "tipo": "numero 0-1"},
    "luz": {"defecto": 0, "tipo": "numero 0-1"},
    "viento": {"defecto": 0.3, "tipo": "numero"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["fuente", "quiosco", "monumento", "ninguno"],
  "presets": {
    "colonial": {"centro": "fuente", "pavimento": "losas", "calzada": "adoquin"},
    "provincia": {"centro": "quiosco", "pavimento": "maicillo", "calzada": "asfalto"},
    "civica": {"centro": "monumento", "pavimento": "losas", "diagonales": false},
    "tropical": {"centro": "fuente", "especie": "palmera"},
    "noche": {"nivel": 1, "luz": 1}
  },
  "animaciones": ["agua", "farolas", "viento", "luz"],
  "muestras": [
    {"titulo": "fuente · oblicua", "opciones": {"semilla": 2}, "vista": {"az": 30, "el": 32, "dist": 95}},
    {"titulo": "quiosco · maicillo", "opciones": {"preset": "provincia", "semilla": 3, "bocas": ["+x", "-x", "+z"]}, "vista": {"az": -35, "el": 26, "dist": 80}},
    {"titulo": "monumento · cívica", "opciones": {"preset": "civica", "semilla": 4}, "vista": {"az": 20, "el": 18, "dist": 70}},
    {"titulo": "fuente · cerca", "opciones": {"semilla": 2}, "vista": {"az": 4, "el": 12, "dist": 17}},
    {"titulo": "quiosco · noche", "opciones": {"preset": "provincia", "nivel": 1, "luz": 1, "semilla": 3}, "vista": {"az": 2, "el": 10, "dist": 21}},
    {"titulo": "paseo · bancos", "opciones": {"semilla": 5}, "vista": {"az": 92, "el": 6, "dist": 26}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema, G = K.G, B = VMBiblioteca;
  const clamp = K.clamp, mz = K.mezcla, sem = op.semilla | 0, h = (n, s) => K.hash(n, sem * 7919 + (s || 0));
  const g = new THREE.Group(); g.name = "plaza";
  const ctx = { en: V, tema: T, agregar: false };
  const AA = 0.15, YC = 0.012;                       // acera y calzada (la calzada flota 12 mm: no pelea con el suelo)
  const W = op.ancho || 34, D = op.fondo || W, bajo = op.detalle === "bajo";
  const Wc = (op.carriles || 2) * (op.anchoCarril || 3), ac = op.acera === undefined ? 2.2 : op.acera, Wt = Wc + 2 * ac;
  const conCalles = op.calles !== false;
  const Ex = W / 2 + (conCalles ? Wc + ac : 0), Ez = D / 2 + (conCalles ? Wc + ac : 0);
  const LADOS = ["+z", "-z", "+x", "-x"], bocas = new Set(conCalles ? (op.bocas || LADOS) : []);

  // ---------------------------------------------------------------- kit geométrico local
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function Acum(tile) {
    const P = [], N = [], UV = [], tl = tile || 1, e1 = V3(0, 0, 0), e2 = V3(0, 0, 0), n = V3(0, 0, 0);
    const uv = (p, q) => { const ax = Math.abs(q.x), ay = Math.abs(q.y), az = Math.abs(q.z);
      if (ay >= ax && ay >= az) return [p.x / tl, -p.z / tl];
      if (ax >= az) return [(q.x > 0 ? -p.z : p.z) / tl, p.y / tl];
      return [(q.z > 0 ? p.x : -p.x) / tl, p.y / tl]; };
    const A = {
      tri(a, b, c, nd) {
        e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2);
        if (n.lengthSq() < 1e-14) return A;
        if (nd && n.dot(nd) < 0) { const t = b; b = c; c = t; n.negate(); }
        n.normalize();
        for (const p of [a, b, c]) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); const u = uv(p, n); UV.push(u[0], u[1]); }
        return A;
      },
      quad(a, b, c, d, nd) { A.tri(a, b, c, nd); A.tri(a, c, d, nd); return A; },
      vacio: () => !P.length,
      geo() { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); q.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); q.computeBoundingSphere(); return q; },
    };
    return A;
  }
  const areaXZ = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
  function tapa(A, pts, y, huecos) {
    const c = pts.map((p) => new THREE.Vector2(p[0], p[1])), hs = (huecos || []).map((x) => x.map((p) => new THREE.Vector2(p[0], p[1])));
    const todos = c.concat(...hs), up = V3(0, 1, 0);
    for (const t of THREE.ShapeUtils.triangulateShape(c, hs)) A.tri(...t.map((i) => V3(todos[i].x, y, todos[i].y)), up);
  }
  function lados(A, pts, y0, y1, abierto) {
    const s = areaXZ(pts) > 0 ? 1 : -1, n = pts.length;
    for (let i = 0; i < (abierto ? n - 1 : n); i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      A.quad(V3(p[0], y0, p[1]), V3(q[0], y0, q[1]), V3(q[0], y1, q[1]), V3(p[0], y1, p[1]), V3(s * (q[1] - p[1]), 0, -s * (q[0] - p[0])));
    }
  }
  function caja(A, x0, x1, y0, y1, z0, z1, m) {
    const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]].map((p) => { const v = V3(p[0], p[1], p[2]); return m ? v.applyMatrix4(m) : v; });
    const cen = V3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); if (m) cen.applyMatrix4(m);
    const f = (a, b, cc, d) => { const n = V3(0, 0, 0).add(c[a]).add(c[b]).add(c[cc]).add(c[d]).multiplyScalar(0.25).sub(cen); A.quad(c[a], c[b], c[cc], c[d], n); };
    f(0, 1, 2, 3); f(4, 5, 6, 7); f(0, 4, 7, 3); f(1, 5, 6, 2); f(3, 2, 6, 7); f(0, 1, 5, 4);
  }
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const arco = (cx, cz, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(t), cz + r * Math.sin(t)]; });
  function recorte(poly, nx, nz, c) {               // Sutherland–Hodgman: deja nx·x + nz·z ≥ c
    const r = [], d = (p) => nx * p[0] + nz * p[1] - c;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], dp = d(p), dq = d(q);
      if (dp >= 0) r.push(p);
      if ((dp >= 0) !== (dq >= 0)) { const u = dp / (dp - dq); r.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]); }
    }
    return r;
  }
  const geoMat = (geo, m) => (m ? geo.applyMatrix4(m) : geo);

  // ---------------------------------------------------------------- texturas (por tema, compartidas con pueblo)
  const cache = T.__cache, tex = (k, f) => cache.get(k) || cache.set(k, f()).get(k);
  const txLosas = tex("pueblo:losas", () => V.textura(512, 512, (c, w, hh) => {
    const r = K.aleatorio(611); c.fillStyle = "rgb(150,146,140)"; c.fillRect(0, 0, w, hh);
    const filas = 4, fh = hh / filas;
    for (let j = 0; j < filas; j++) {
      let x = -r() * 80;
      while (x < w) { const lw = 90 + r() * 90, v = 205 + r() * 35;
        c.fillStyle = `rgb(${v},${v - 3},${v - 8})`; c.fillRect(x + 3, j * fh + 3, lw - 6, fh - 6);
        for (let i = 0; i < 70; i++) { const q = v - 10 - r() * 22; c.fillStyle = `rgba(${q},${q},${q},0.7)`; c.fillRect(x + 4 + r() * (lw - 10), j * fh + 4 + r() * (fh - 10), 2, 2); }
        if (x + lw > w) { c.fillStyle = `rgb(${v},${v - 3},${v - 8})`; c.fillRect(x + 3 - w, j * fh + 3, lw - 6, fh - 6); }
        x += lw; }
    }
  }, { repetir: [1, 1] }));
  const txAdoquin = tex("pueblo:adoquin", () => V.textura(512, 512, (c, w, hh) => {
    const r = K.aleatorio(733); c.fillStyle = "rgb(96,92,88)"; c.fillRect(0, 0, w, hh);
    const filas = 10, fh = hh / filas;
    for (let j = 0; j < filas; j++) {
      const off = (j % 2) * 0.5, n = 7;
      for (let i = -1; i <= n; i++) {
        const x = (i + off) * (w / n) + (r() - 0.5) * 5, y = j * fh + (r() - 0.5) * 3, ww = w / n - 5 - r() * 4, hh2 = fh - 5 - r() * 3, v = 160 + r() * 70;
        const gr = c.createRadialGradient(x + ww * 0.42, y + hh2 * 0.4, 2, x + ww / 2, y + hh2 / 2, ww * 0.62);
        gr.addColorStop(0, `rgb(${v + 20},${v + 18},${v + 14})`); gr.addColorStop(1, `rgb(${v - 40},${v - 42},${v - 44})`);
        c.fillStyle = gr; c.beginPath();
        if (c.roundRect) c.roundRect(x + 2.5, y + 2.5, ww, hh2, 9); else c.rect(x + 2.5, y + 2.5, ww, hh2);
        c.fill();
      }
    }
  }, { repetir: [1, 1] }));
  const txBaldosa = tex("pueblo:baldosa", () => V.textura(512, 512, (c, w, hh) => {
    const r = K.aleatorio(777), n = 4, s = w / n;
    c.fillStyle = "rgb(178,178,178)"; c.fillRect(0, 0, w, hh);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = 218 + r() * 22; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
      for (let i = 0; i < 60; i++) { const q = v - 12 - r() * 18; c.fillStyle = `rgb(${q},${q},${q})`; c.fillRect(x * s + 4 + r() * (s - 10), y * s + 4 + r() * (s - 10), 2, 2); }
    }
  }, { repetir: [1, 1] }));
  const txAsf = tex("pueblo:asfalto", () => V.textura(512, 512, (c, w, hh) => {
    const r = K.aleatorio(4242); c.fillStyle = "rgb(214,214,214)"; c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * hh, rr = 30 + r() * 90, v = 190 + r() * 50;
      const gr = c.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${v},${v},${v},0.35)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = gr; c.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
    for (let i = 0; i < 9000; i++) { const v = 150 + r() * 105; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(r() * w, r() * hh, 1 + r() * 1.6, 1 + r() * 1.6); }
  }, { repetir: [1, 1] }));
  const txGrano = tex("pueblo:maicillo", () => V.textura(512, 512, (c, w, hh) => {
    const r = K.aleatorio(919); c.fillStyle = "rgb(220,220,220)"; c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 16000; i++) { const v = 160 + r() * 95; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(r() * w, r() * hh, 1 + r() * 2, 1 + r() * 2); }
  }, { repetir: [1, 1] }));
  const txCesped = tex("pueblo:cesped", () => V.textura(512, 512, (c, w, hh) => {
    const r = K.aleatorio(313); c.fillStyle = "rgb(200,200,200)"; c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * hh, rr = 40 + r() * 90, v = 170 + r() * 80;
      const gr = c.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${v},${v},${v},0.5)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = gr; c.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
    for (let i = 0; i < 14000; i++) { const v = 140 + r() * 115, x = r() * w, y = r() * hh; c.strokeStyle = `rgba(${v},${v},${v},0.8)`; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 3, y - 2 - r() * 5); c.stroke(); }
  }, { repetir: [1, 1] }));
  const txAgua = tex("pueblo:agua", () => V.textura(256, 256, (c, w, hh) => {
    const r = K.aleatorio(51); c.fillStyle = "rgb(200,200,200)"; c.fillRect(0, 0, w, hh);
    c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 2;
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * hh, rr = 6 + r() * 26; c.beginPath(); c.ellipse(x, y, rr, rr * 0.6, r() * 3, 0, 6.283); c.stroke(); }
  }, { repetir: [1, 1] }));
  const txChorro = tex("pueblo:chorro", () => V.textura(128, 256, (c, w, hh) => {
    const r = K.aleatorio(77); c.clearRect(0, 0, w, hh);
    for (let i = 0; i < 90; i++) { const x = r() * w, a = 0.25 + r() * 0.6; c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(x, r() * hh, 1 + r() * 2.5, 20 + r() * 90); }
  }, { repetir: [6, 1] }));

  // ---------------------------------------------------------------- materiales
  const estacion = op.estacion || "verano";
  const verdes = (T.paleta.cesped && T.paleta.cesped[estacion]) || ["#5aa84c", "#4c9a46"];
  const cLosas = mz("claro", "neutro", 0.3).lerp(K.color("acento"), 0.06);
  const cAdoq = mz("neutro", "oscuro", 0.22).lerp(K.color("secundario"), 0.05);
  const cGrano = mz("claro", "acento", 0.32).lerp(K.color("secundario"), 0.1).multiplyScalar(0.92);
  const cPiedra = mz("claro", "neutro", 0.42).lerp(K.color("acento"), 0.05);
  const pav = op.pavimento || "losas";
  const mat = {
    pav: K.mat("mate", pav === "adoquin" ? cAdoq : pav === "maicillo" ? cGrano : cLosas, { map: pav === "adoquin" ? txAdoquin : pav === "maicillo" ? txGrano : txLosas, roughness: 0.88 }),
    ruedo: K.mat("mate", (pav === "losas" ? cLosas : cPiedra).clone().multiplyScalar(0.86), { map: txLosas, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    calz: op.calzada === "asfalto" ? K.mat("mate", mz("oscuro", "neutro", 0.22), { map: txAsf, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
      : K.mat("mate", cAdoq, { map: txAdoquin, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    acera: K.mat("mate", mz("claro", "neutro", 0.55), { map: txBaldosa, roughness: 0.85 }),
    bord: K.mat("plastico", mz("claro", "neutro", 0.2), { roughness: 0.7 }),
    cesped: K.mat("mate", K.color(verdes[0]), { map: txCesped, roughness: 0.95 }),
    piedra: K.mat("mate", cPiedra, { map: txLosas, roughness: 0.72 }),
    blanca: K.mat("mate", mz("claro", "neutro", 0.25), { roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    hierro: K.mat("metal", mz("oscuro", "primario", 0.18), { roughness: 0.5, metalness: 0.7 }),
    madera: K.mat("madera", K.color((T.paleta.madera || ["#9a6a44"])[0])),
    bronce: K.mat("metal", mz("acento", "oscuro", 0.55), { roughness: 0.4, metalness: 0.85 }),
  };
  const capas = {};
  const capa = (k, tile) => capas[k] || (capas[k] = { A: Acum(tile || 2), m: mat[k] });
  const extras = [];                                     // [geo, material, sombra]
  const extra = (geo, m, s) => { extras.push([geo, m, s !== false]); return geo; };

  // ---------------------------------------------------------------- explanada con esquinas redondeadas
  const rq = 2.2;
  const contorno = [].concat(arco(W / 2 - rq, D / 2 - rq, rq, 0, Math.PI / 2, 6), arco(-W / 2 + rq, D / 2 - rq, rq, Math.PI / 2, Math.PI, 6),
    arco(-W / 2 + rq, -D / 2 + rq, rq, Math.PI, 1.5 * Math.PI, 6), arco(W / 2 - rq, -D / 2 + rq, rq, 1.5 * Math.PI, 2 * Math.PI, 6));
  const Rc = Math.min(W, D) * 0.2, a = Math.max(1.6, Math.min(W, D) * 0.06), m = 3;
  const ruedo = arco(0, 0, Rc, 0, Math.PI * 2, 48).slice(0, 48);
  tapa(capa("pav", pav === "adoquin" ? 1.6 : 2).A, contorno, AA, [ruedo]);
  tapa(capa("ruedo", 2).A, ruedo, AA);
  lados(capa("bord", 1).A, contorno, 0, AA);

  // ---------------------------------------------------------------- canteros (8 con diagonales, 4 sin ellas)
  const canteros = [], AH = 0.13;
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const u1 = W / 2 - m, v1 = D / 2 - m, rr = Rc + 0.9;
    const a0 = Math.asin(Math.min(1, a / rr));
    let base = [].concat(arco(0, 0, rr, Math.PI / 2 - a0, a0, 10), [[u1 - 1, a], [u1, a + 1], [u1, v1 - 1], [u1 - 1, v1], [a + 1, v1], [a, v1 - 1]]);
    base = base.filter((p, i) => i === 0 || Math.hypot(p[0] - base[i - 1][0], p[1] - base[i - 1][1]) > 1e-3);
    const piezas = [];
    if (op.diagonales !== false) {
      const L = Math.hypot(u1, v1), nx = -v1 / L, nz = u1 / L, b = 1.1;       // normal a la diagonal
      piezas.push(recorte(base, -nx, -nz, b), recorte(base, nx, nz, b));
    } else piezas.push(base);
    for (const pz of piezas) {
      if (pz.length < 3) continue;
      const pts = pz.map((p) => [sx * p[0], sz * p[1]]);
      canteros.push(pts);
      tapa(capa("cesped", 3).A, pts, AA + AH);
      lados(capa("bord", 1).A, pts, AA, AA + AH);
    }
  }

  // ---------------------------------------------------------------- anillo de calzada, acera exterior y bocas
  const bocasMed = [], frentes = [];
  if (conCalles) {
    const xi = W / 2 + Wc, zi = D / 2 + Wc;           // borde interior de la acera exterior
    const cz = capa("calz", op.calzada === "asfalto" ? 8 : 1.6).A;
    tapa(cz, rect(-xi, -zi, xi, zi), YC, [contorno.slice().reverse()]);
    const ace = capa("acera", 2).A, bor = capa("bord", 1).A;
    const tramo = (pts) => { tapa(ace, pts, AA); lados(bor, pts, 0, AA); };
    // lados ±z (incluyen las esquinas) y ±x; la boca corta la acera en el ancho de la calzada
    for (const s of [1, -1]) {
      const lz = s > 0 ? "+z" : "-z", lx = s > 0 ? "+x" : "-x";
      const z0 = s > 0 ? zi : -Ez, z1 = s > 0 ? Ez : -zi;
      if (bocas.has(lz)) { tramo(rect(-Ex, z0, -Wc / 2, z1)); tramo(rect(Wc / 2, z0, Ex, z1)); tapa(cz, rect(-Wc / 2, z0, Wc / 2, z1), YC); }
      else tramo(rect(-Ex, z0, Ex, z1));
      const x0 = s > 0 ? xi : -Ex, x1 = s > 0 ? Ex : -xi;
      if (bocas.has(lx)) { tramo(rect(x0, -zi, x1, -Wc / 2)); tramo(rect(x0, Wc / 2, x1, zi)); tapa(cz, rect(x0, -Wc / 2, x1, Wc / 2), YC); }
      else tramo(rect(x0, -zi, x1, zi));
    }
    for (const l of LADOS) {
      const eje = l[1], s = l[0] === "+" ? 1 : -1, E = eje === "z" ? Ez : Ex, Eo = eje === "z" ? Ex : Ez;
      const P = (u, v) => (eje === "z" ? [u, s * v] : [s * v, u]), dir = eje === "z" ? [0, s] : [s, 0], mira = [-dir[0], -dir[1]];
      if (bocas.has(l)) {
        bocasMed.push({ lado: l, pos: P(0, E), dir, ancho: Wt, calzada: Wc, acera: ac });
        frentes.push({ lado: l, a: P(-Eo, E), b: P(-Wt / 2, E), mira }, { lado: l, a: P(Wt / 2, E), b: P(Eo, E), mira });
      } else frentes.push({ lado: l, a: P(-Eo, E), b: P(Eo, E), mira });
    }
    // cebras: cruzan el anillo frente a cada paseo en cruz (franjas a lo largo del anillo)
    if (op.pasos !== false) {
      const wl = capa("blanca", 1).A;
      for (const l of LADOS) {
        const eje = l[1], s = l[0] === "+" ? 1 : -1, r0 = (eje === "z" ? D : W) / 2;
        for (let k = 0; k < Math.floor(Wc / 0.9); k++) {
          const v = r0 + 0.45 + k * 0.9 + 0.2;
          if (v + 0.5 > r0 + Wc - 0.2) break;
          const pts = eje === "z" ? rect(-1.6, s * v, 1.6, s * (v + 0.5)) : rect(s * v, -1.6, s * (v + 0.5), 1.6);
          tapa(wl, pts, YC + 0.004);
        }
      }
    }
  } else {
    for (const l of LADOS) {
      const eje = l[1], s = l[0] === "+" ? 1 : -1, E = eje === "z" ? Ez : Ex, Eo = eje === "z" ? Ex : Ez;
      const P = (u, v) => (eje === "z" ? [u, s * v] : [s * v, u]);
      frentes.push({ lado: l, a: P(-Eo, E), b: P(Eo, E), mira: eje === "z" ? [0, -s] : [-s, 0] });
    }
  }

  // ---------------------------------------------------------------- centro: fuente, quiosco o monumento
  const tipoC = op.centro || "fuente", partesCentro = {};
  let radioC = 0;
  const torno = (perfil, seg) => new THREE.LatheGeometry(perfil.map((p) => new THREE.Vector2(p[0], p[1])), seg || K.segmentos(48));
  const api = { agua: op.agua === undefined ? 1 : op.agua, viento: op.viento === undefined ? 0.3 : op.viento, luz: op.luz || 0 };
  const animar = [];
  if (tipoC === "fuente") {
    const Rf = Math.min(Rc - 1.2, 3.4); radioC = Rf + 0.15;
    const y = AA;
    extra(torno([[Rf - 0.34, y + 0.04], [Rf - 0.34, y + 0.5], [Rf - 0.3, y + 0.6], [Rf + 0.06, y + 0.6], [Rf + 0.12, y + 0.54], [Rf + 0.02, y + 0.48], [Rf, y + 0.14], [Rf + 0.1, y + 0.08], [Rf + 0.1, y]].reverse()), mat.piedra);
    extra(new THREE.CircleGeometry(Rf - 0.3, K.segmentos(40)).rotateX(-Math.PI / 2).translate(0, y + 0.05, 0), mat.piedra, false);
    extra(torno([[0.58, y + 0.05], [0.58, y + 0.18], [0.44, y + 0.28], [0.3, y + 0.55], [0.22, y + 1.05], [0.3, y + 1.3], [0.24, y + 1.42], [0.2, y + 1.5], [0, y + 1.5]], K.segmentos(28)), mat.piedra);
    extra(torno([[0.05, y + 1.44], [0.32, y + 1.47], [0.92, y + 1.6], [1.16, y + 1.78], [1.22, y + 1.86], [1.14, y + 1.88], [0.9, y + 1.74], [0.34, y + 1.66], [0, y + 1.66]], K.segmentos(40)), mat.piedra);
    extra(torno([[0.2, y + 1.66], [0.16, y + 1.9], [0.12, y + 2.1], [0.16, y + 2.18], [0.08, y + 2.32], [0, y + 2.4]], K.segmentos(20)), mat.piedra);
    const cAgua = mz("vidrio", "primario", 0.45).lerp(K.color("claro"), 0.25);
    const mAgua = K.mat("vidrio", cAgua, { map: txAgua, transparent: true, opacity: 0.82, roughness: 0.06, unico: true, depthWrite: false });
    const espejo = K.malla(new THREE.CircleGeometry(Rf - 0.33, K.segmentos(40)).rotateX(-Math.PI / 2).translate(0, y + 0.44, 0), mAgua, false); espejo.renderOrder = 2; g.add(espejo);
    const espejo2 = K.malla(new THREE.CircleGeometry(1.06, K.segmentos(28)).rotateX(-Math.PI / 2).translate(0, y + 1.8, 0), mAgua, false); espejo2.renderOrder = 2; g.add(espejo2);
    const mCh = K.mat("vidrio", K.color("claro").lerp(cAgua, 0.3), { map: txChorro, alphaMap: txChorro, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, unico: true, roughness: 0.1 });
    const cortina = K.malla(torno([[1.23, y + 1.85], [1.34, y + 1.66], [1.43, y + 1.3], [1.49, y + 0.9], [1.52, y + 0.44]], K.segmentos(40)), mCh, false); cortina.renderOrder = 3; g.add(cortina);
    const surtidor = K.malla(new THREE.CylinderGeometry(0.03, 0.05, 0.5, 8, 1, true).translate(0, y + 2.62, 0), mCh, false); surtidor.renderOrder = 3; g.add(surtidor);
    const mEsp = K.mat("mate", "#ffffff", { map: txAgua, transparent: true, opacity: 0.5, depthWrite: false, unico: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const espuma = K.malla(new THREE.RingGeometry(1.32, 1.85, K.segmentos(40)).rotateX(-Math.PI / 2).translate(0, y + 0.445, 0), mEsp, false); espuma.renderOrder = 3; g.add(espuma);
    Object.assign(partesCentro, { espejo, cortina, surtidor, espuma });
    animar.push((t) => {
      const q = clamp(api.agua, 0, 1.5);
      txChorro.offset.y = (t * 1.6) % 1; txAgua.offset.set((t * 0.03) % 1, (t * 0.05) % 1);
      mCh.opacity = 0.62 * Math.min(1, q); cortina.visible = surtidor.visible = q > 0.01;
      surtidor.scale.set(1, 0.4 + 0.6 * q + 0.05 * Math.sin(t * 9), 1);
      mEsp.opacity = 0.45 * Math.min(1, q) * (0.8 + 0.2 * Math.sin(t * 5.3));
      espuma.scale.setScalar(1 + 0.04 * Math.sin(t * 3.1));
    });
  } else if (tipoC === "quiosco") {
    const R = Math.min(Rc - 1.0, 4.2), Rp = R * Math.cos(Math.PI / 8), y1 = AA + 1, Hc = 2.9; radioC = R + 0.3;
    const oct = (r, rot) => Array.from({ length: 8 }, (_, i) => { const t = Math.PI / 8 + i * Math.PI / 4 + (rot || 0); return [r * Math.cos(t), r * Math.sin(t)]; });
    const base = oct(R), suelo = oct(R + 0.12);
    lados(capa("piedra", 1).A, base, AA, y1 - 0.08); tapa(capa("piedra", 1).A, suelo, y1 - 0.08); lados(capa("piedra", 1).A, suelo, y1 - 0.08, y1 - 0.02);
    const tabla = Acum(1); tapa(tabla, oct(R + 0.05), y1 - 0.02); extra(tabla.geo(), mat.madera);
    for (let k = 1; k <= 3; k++) caja(capa("piedra", 1).A, -1.3, 1.3, AA, AA + 0.25 * k, Rp - 0.05, Rp + 0.34 * (4 - k));
    const hi = Acum(1), colP = oct(R - 0.22);
    colP.forEach((p) => {
      extra(new THREE.CylinderGeometry(0.07, 0.085, Hc, K.segmentos(12)).translate(p[0], y1 + Hc / 2, p[1]), mat.hierro);
      caja(hi, p[0] - 0.13, p[0] + 0.13, y1, y1 + 0.14, p[1] - 0.13, p[1] + 0.13);
      caja(hi, p[0] - 0.12, p[0] + 0.12, y1 + Hc - 0.14, y1 + Hc, p[1] - 0.12, p[1] + 0.12);
    });
    for (let i = 0; i < 8; i++) {                       // baranda (menos la cara de la escalera, +z)
      const p = colP[i], q = colP[(i + 1) % 8], mx = (p[0] + q[0]) / 2, mzz = (p[1] + q[1]) / 2;
      if (mzz > Rp * 0.8 && Math.abs(mx) < 0.5) continue;
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
      const M = new THREE.Matrix4().makeRotationY(-ang).setPosition(mx, 0, mzz);
      caja(hi, -L / 2, L / 2, y1 + 0.92, y1 + 0.98, -0.03, 0.03, M); caja(hi, -L / 2, L / 2, y1 + 0.12, y1 + 0.16, -0.025, 0.025, M);
      for (let u = -L / 2 + 0.16; u < L / 2 - 0.1; u += 0.16) caja(hi, u - 0.012, u + 0.012, y1 + 0.16, y1 + 0.92, -0.012, 0.012, M);
    }
    extra(hi.geo(), mat.hierro);
    const techos = T.paleta.techo || ["#5f7660"], yT = y1 + Hc, mTecho = K.mat("pintura", K.color(techos[4 % techos.length]).lerp(K.color("oscuro"), 0.12), { roughness: 0.55, clearcoat: 0.2 });
    extra(new THREE.CylinderGeometry(R + 0.55, R + 0.55, 0.32, 8, 1, true).rotateY(Math.PI / 8).translate(0, yT + 0.12, 0), K.mat("pintura", mz("claro", "neutro", 0.15)));
    extra(new THREE.ConeGeometry(R + 0.75, 1.9, 8, 1, true).rotateY(Math.PI / 8).translate(0, yT + 0.28 + 0.95, 0), mTecho);
    extra(new THREE.CircleGeometry(R + 0.55, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 8).translate(0, yT + 0.27, 0), K.mat("madera", K.color((T.paleta.madera || ["#9a6a44"])[1 % (T.paleta.madera || [1]).length])));
    extra(torno([[0.32, yT + 2.1], [0.32, yT + 2.5], [0.4, yT + 2.55], [0.05, yT + 2.95], [0.03, yT + 3.3], [0, yT + 3.32]], K.segmentos(16)), mTecho);
    const mBombillas = K.mat("emisivo", K.color("faro"), { brillo: 0, unico: true });
    const bols = [], esf = new THREE.SphereGeometry(0.055, 8, 6);
    oct(R + 0.5).forEach((p, i, arr) => { const q = arr[(i + 1) % 8]; for (let k = 0; k < 6; k++) { const u = (k + 0.5) / 6; bols.push({ geo: esf, m: new THREE.Matrix4().makeTranslation(p[0] + (q[0] - p[0]) * u, yT - 0.1 - 0.12 * Math.sin(Math.PI * u), p[1] + (q[1] - p[1]) * u) }); } });
    const guirnalda = K.malla(K.fusionar(bols), mBombillas, false); g.add(guirnalda);
    partesCentro.guirnalda = guirnalda;
    animar.push(() => { mBombillas.emissiveIntensity = clamp(api.luz, 0, 1.5) * T.brillo * 1.2; });
  } else if (tipoC === "monumento") {
    radioC = 3.4;
    const pi = capa("piedra", 1).A;
    [[5.2, 0.3], [4.2, 0.3], [3.2, 0.3]].forEach((s, i) => caja(pi, -s[0] / 2, s[0] / 2, AA + 0.3 * i, AA + 0.3 * (i + 1), -s[0] / 2, s[0] / 2));
    const y0 = AA + 0.9;
    caja(pi, -1.15, 1.15, y0, y0 + 0.35, -1.15, 1.15); caja(pi, -0.95, 0.95, y0 + 0.35, y0 + 2.3, -0.95, 0.95);
    caja(pi, -1.1, 1.1, y0 + 2.3, y0 + 2.6, -1.1, 1.1);
    const ob = Acum(1), yb = y0 + 2.6, H = 7, b0 = 0.68, b1 = 0.4, cima = yb + H;
    const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) {
      const p = cs[i], q = cs[(i + 1) % 4];
      ob.quad(V3(p[0] * b0, yb, p[1] * b0), V3(q[0] * b0, yb, q[1] * b0), V3(q[0] * b1, cima, q[1] * b1), V3(p[0] * b1, cima, p[1] * b1), V3((p[0] + q[0]), 0.05, (p[1] + q[1])));
      ob.tri(V3(p[0] * b1, cima, p[1] * b1), V3(q[0] * b1, cima, q[1] * b1), V3(0, cima + 0.75, 0), V3((p[0] + q[0]), 0.6, (p[1] + q[1])));
    }
    extra(ob.geo(), K.mat("mate", cPiedra.clone().lerp(K.color("claro"), 0.25), { map: txLosas, roughness: 0.6 }));
    const pl = Acum(1); caja(pl, -0.5, 0.5, y0 + 1.0, y0 + 1.7, 0.95, 0.99); extra(pl.geo(), mat.bronce);
    const cad = Acum(1), Rk = 3.0;
    const postes = Array.from({ length: 8 }, (_, i) => [Rk * Math.cos(i * Math.PI / 4 + Math.PI / 8), Rk * Math.sin(i * Math.PI / 4 + Math.PI / 8)]);
    postes.forEach((p, i) => {
      caja(cad, p[0] - 0.07, p[0] + 0.07, AA, AA + 0.75, p[1] - 0.07, p[1] + 0.07);
      const q = postes[(i + 1) % 8];
      if (i === 1 || i === 2) return;                  // abertura de entrada hacia +z
      for (let k = 0; k < 10; k++) {
        const u0 = k / 10, u1 = (k + 1) / 10, s0 = 0.18 * Math.sin(Math.PI * u0), s1 = 0.18 * Math.sin(Math.PI * u1);
        const A0 = V3(p[0] + (q[0] - p[0]) * u0, AA + 0.68 - s0, p[1] + (q[1] - p[1]) * u0), A1 = V3(p[0] + (q[0] - p[0]) * u1, AA + 0.68 - s1, p[1] + (q[1] - p[1]) * u1);
        const off = V3(0, 0.018, 0);
        cad.quad(A0.clone().sub(off), A1.clone().sub(off), A1.clone().add(off), A0.clone().add(off), V3(-(q[1] - p[1]), 0, q[0] - p[0]));
        cad.quad(A0.clone().sub(off), A1.clone().sub(off), A1.clone().add(off), A0.clone().add(off), V3(q[1] - p[1], 0, -(q[0] - p[0])));
      }
    });
    extra(cad.geo(), mat.hierro);
  }

  // ---------------------------------------------------------------- vegetación, bancos, faroles, jardineras
  const centroide = (pts) => { let x = 0, z = 0; for (const p of pts) { x += p[0]; z += p[1]; } return [x / pts.length, z / pts.length]; };
  const arboles = [], plantas = [], bancos = [], farolas = [];
  if (op.arboles !== false && B.meta("arbol")) canteros.forEach((pts, i) => {
    const c = centroide(pts), d = Math.hypot(c[0], c[1]), k = 1 + 1.2 / Math.max(1, d);
    const a2 = B.crear("arbol", Object.assign({}, ctx, { especie: op.especie || "frondoso", estacion, semilla: sem * 31 + i, detalle: bajo ? "bajo" : "alto",
      altura: (op.especie === "palmera" ? 7.5 : 6.4) + h(i, 3) * 1.6, viento: api.viento, alcorque: false, tutor: false }));
    a2.position.set(c[0] * k, AA + AH, c[1] * k); a2.rotation.y = h(i, 4) * 6.28; g.add(a2); arboles.push(a2.api);
  });
  if (op.flores !== false && !bajo && B.meta("vegetacion")) canteros.forEach((pts, i) => {
    if (i % 2) return;
    const c = centroide(pts), ang = Math.atan2(c[1], c[0]);
    const f = B.crear("vegetacion", Object.assign({}, ctx, { variante: "flores", ancho: 2.2, fondo: 0.8, semilla: sem * 17 + i, estacion, borde: false, viento: api.viento }));
    f.position.set(c[0] * 0.72, AA + AH, c[1] * 0.72); f.rotation.y = -ang + Math.PI / 2; g.add(f); plantas.push(f.api);
  });
  if (op.bancos !== false && B.meta("vegetacion")) {
    let k = 0;
    for (const sx of [1, -1]) for (const sz of [1, -1]) for (const eje of ["x", "z"]) {
      const L = eje === "x" ? W / 2 - m : D / 2 - m, u = Rc + 1 + (L - Rc - 1) * 0.42;
      const pos = eje === "x" ? [sx * u, AA, sz * (a - 0.42)] : [sx * (a - 0.42), AA, sz * u];
      const giro = eje === "x" ? (sz > 0 ? Math.PI : 0) : (sx > 0 ? -Math.PI / 2 : Math.PI / 2);
      const b = B.crear("vegetacion", Object.assign({}, ctx, { variante: "banco", semilla: sem + k }));
      b.position.set(pos[0], pos[1], pos[2]); b.rotation.y = giro; g.add(b);
      bancos.push({ api: b.api, pos, giro: giro / G, asiento: b.api.asiento }); k++;
    }
  }
  if (op.faroles !== false && B.meta("farola")) {
    const lug = [];
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const L = Math.hypot(W / 2 - m, D / 2 - m), dx = (W / 2 - m) / L, dz = (D / 2 - m) / L;
      lug.push([sx * dx * (Rc - 0.7), sz * dz * (Rc - 0.7)], [sx * (W / 2 - m / 2 - 0.2), sz * (D / 2 - m / 2 - 0.2)]);
    }
    lug.forEach((p, i) => {
      const f = B.crear("farola", Object.assign({}, ctx, { tipo: "clasica", altura: 3.6, nivel: op.nivel || 0, halo: true, charco: true, detalle: bajo ? "bajo" : "alto", semilla: sem + i }));
      f.position.set(p[0], AA, p[1]); f.rotation.y = Math.atan2(-p[0], -p[1]); g.add(f); farolas.push(f.api);
    });
  }
  if (op.jardineras !== false && !bajo && B.meta("vegetacion")) {
    let k = 0;
    for (const l of LADOS) for (const s2 of [1, -1]) {
      const eje = l[1], s = l[0] === "+" ? 1 : -1, r0 = (eje === "z" ? D : W) / 2 - 0.9;
      const p = eje === "z" ? [s2 * (a + 0.7), s * r0] : [s * r0, s2 * (a + 0.7)];
      const j = B.crear("vegetacion", Object.assign({}, ctx, { preset: "jardinera", semilla: sem * 5 + k++, estacion, viento: api.viento }));
      j.position.set(p[0], AA, p[1]); j.rotation.y = eje === "z" ? Math.PI / 2 : 0; g.add(j); plantas.push(j.api);
    }
  }

  // ---------------------------------------------------------------- mallas
  const partes = { canteros: null, centro: partesCentro };
  for (const k in capas) if (!capas[k].A.vacio()) { const ms = K.malla(capas[k].A.geo(), capas[k].m, k === "piedra"); ms.receiveShadow = true; ms.name = "plaza-" + k; g.add(ms); partes[k] = ms; }
  partes.suelo = partes.pav; partes.canteros = partes.cesped;
  for (const [geo, mm, s] of extras) { const ms = K.malla(geo, mm, s); g.add(ms); }
  K.soldarCosturas(g);

  // ---------------------------------------------------------------- api
  Object.defineProperty(api, "farolas", { get: () => (farolas[0] ? farolas[0].nivel : 0), set: (x) => { for (const f of farolas) f.nivel = x; }, enumerable: true });
  K.alCuadro((t) => {
    for (const fn of animar) fn(t);
    for (const x of arboles.concat(plantas)) if ("viento" in x) x.viento = api.viento;
  });
  api.medidas = { ancho: W, fondo: D, exterior: [2 * Ex, 2 * Ez], calzada: conCalles ? Wc : 0, acera: ac, alturaAcera: AA,
    bocas: bocasMed, frentes, centro: { tipo: tipoC, radio: radioC }, ruedo: Rc, paseo: a };
  api.bancos = bancos; api.arboles = arboles; api.farolas = farolas; api.plantas = plantas;
  const aM = (p) => { g.updateMatrixWorld(true); const v = V3(p[0], 0, p[1]).applyMatrix4(g.matrixWorld); return [v.x, v.z]; };
  api.aMundo = aM;
  api.paseo = () => {
    const u = W / 2 - m / 2, v = D / 2 - m / 2, r = 1.2;
    return [].concat(arco(u - r, v - r, r, 0, Math.PI / 2, 3), arco(-u + r, v - r, r, Math.PI / 2, Math.PI, 3), arco(-u + r, -v + r, r, Math.PI, 1.5 * Math.PI, 3), arco(u - r, -v + r, r, 1.5 * Math.PI, 2 * Math.PI, 3), [[u, v - r]]).map(aM);
  };
  api.lugar = (nombre) => {
    const giroG = () => g.rotation.y / G;
    if (nombre === "centro") { const p = aM([0, radioC + 1.2]); return { pos: [p[0], AA, p[1]], giro: 180 + giroG() }; }
    const b = /^banco_(\d+)$/.exec(nombre || "");
    if (b && bancos[+b[1]]) { const q = bancos[+b[1]], p = aM([q.pos[0], q.pos[2]]); return { pos: [p[0], AA, p[1]], giro: q.giro + giroG() }; }
    const e = /^entrada_([+-][xz])$/.exec(nombre || "");
    if (e) { const l = e[1], s = l[0] === "+" ? 1 : -1, r0 = (l[1] === "z" ? D : W) / 2 - 1; const p = aM(l[1] === "z" ? [0, s * r0] : [s * r0, 0]); return { pos: [p[0], AA, p[1]], giro: (l[1] === "z" ? (s > 0 ? 180 : 0) : (s > 0 ? -90 : 90)) + giroG() }; }
    throw new Error(`[plaza] lugar «${nombre}» desconocido: centro, banco_0…${bancos.length - 1}, entrada_+z|-z|+x|-x`);
  };
  api.partes = partes;
  api.grupo = g;
  return api;
});
