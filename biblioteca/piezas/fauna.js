/* BIBLIOTECA · fauna — base común de los animales (window.VMFauna) y fila de comparación de tamaños.
 * Cargar ANTES de perro.js, gato.js, felino_grande.js, elefante.js, animal_granja.js, animal_salvaje.js, ave.js y
 * animal_marino.js (lo declaran en "requiere"). Solo usa V (vm-3d.js).
 *
 * Como pieza: una fila de animales ya cargados, a escala real y de costado (frente a +x), para comparar tamaños;
 * con `persona` cargada se puede intercalar una persona. Origen = suelo, en el centro de la fila.
 * const f = VMBiblioteca.crear("fauna", {en: V, animales: [{pieza: "gato"}, {pieza: "perro"}, "persona",
 *   {pieza: "felino_grande", variante: "leon"}, {pieza: "elefante"}], separacion: 0.6}).api;
 * f.rotular({desde: 0.4});       // rótulos «león · 1,2 m» anclados sobre cada animal (V.rotulo)
 * Parámetros: animales (lista de {pieza, variante, preset, …opciones} o "persona") · separacion (m libres entre
 *   animales; null = 0,25 × el largo mayor) · orientacion ("perfil": frentes a +x | "frente": a +z) · semilla.
 * api: animales [api] · anclas [Vector3 sobre cada uno] · rotular({desde, hasta, formato: (api) => texto, clase}) ·
 *   medidas {largo, alto}.
 *
 * window.VMFauna (lo usan las piezas de animales; documentado para quien escriba una especie nueva):
 *   Volúmenes con distancia firmada (SDF): esfera(c, r, o) · elipsoide(c, radios, o) · cono(a, b, r1, r2, o)
 *     (cono redondeado; o.esc = [ancho, alto] de la sección, o.arriba) — o: {k (mezcla suave, m), op ("u" unión |
 *     "s" resta), zona (para pintar), hueso (nombre | [[nombre, peso], …]), sigma (caída del peso), ruido [amp,
 *     frec]} · mallar(prims, h, {huesos, pintar}) → geometría ÚNICA de malla continua (surface nets + proyección a
 *     la superficie + normales del gradiente: uniones soldadas, sin costuras) con pesos de piel por proximidad.
 *   material(K, {patron}) — pelaje con color por vértice y patrón procedural en el fragmento, en coordenadas de
 *     reposo (rayas, manchas, rosetas, parches de jirafa, manchas grandes): bordes nítidos a cualquier distancia.
 *   ojo(K, {r, iris, pupila: redonda|vertical|horizontal, parpado}) — globo con iris pintado, párpados que
 *     parpadean, mirada orientable.
 *   cuadrupedo(K, especie, op) → api completa (ver más abajo); la especie da medidas reales, plantilla de pata
 *     (digitigrado | ungulado | plantigrado | columna), cabeza, orejas, cola, pelaje y extras (melena, trompa…).
 *   animal(K, rig, op) — motor común: estado → huesos (cinemática directa en columna, cuello, cola y cabeza;
 *     inversa de 4 segmentos en cada pata con talón que se levanta si no alcanza), andares por fase, ruta con
 *     pisadas fijas en el mundo, acciones encadenadas, capas (ladrar, olfatear, jadear, menear la cola…).
 *   api.manada({n, andar, velocidad (0 = quietos), rumbo°, ancho, fondo, centro [x, z], semilla}) — copias baratas de
 *     cualquier cuadrúpedo: se hornea en 8 fases del ciclo (cuerpo + mandíbula, ojos y orejas) y cada fase es un
 *     InstancedMesh (≈ 8 llamadas de dibujo para todo el grupo, + 8 de sombra); el ejemplar molde se oculta.
 *     Aves y peces tienen su versión (`ave` {bandada}, `animal_marino` {cardumen}).
 * Convenciones: 1 u = 1 m; origen en el suelo bajo el centro del cuerpo (entre las cuatro patas); frente +z; su
 *   izquierda +x. Ángulos en grados; cabeza y cuello: pitch + = baja la nariz. Determinista (tiempo de escena).
 */
(function () {
  "use strict";
  if (window.VMFauna) return;
  const THREE = window.THREE;
  const F = (window.VMFauna = {});
  const G = Math.PI / 180;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mix = (a, b, u) => a + (b - a) * u;
  const suave = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const fract = (x) => x - Math.floor(x);
  const BIG = 1e3;
  F.hex = (c) => "#" + new THREE.Color(c).getHexString();
  F.clamp = clamp; F.mix = mix; F.suave = suave; F.G = G; F.fract = fract;

  // ------------------------------------------------------------------ ruido determinista
  function hash3(i, j, k, s) {
    let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(k | 0, 1274126177) + Math.imul(s | 0, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function ruido3(x, y, z, s) {          // ruido de valor suave en [-1, 1]
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    let fx = x - i, fy = y - j, fz = z - k;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    const a = mix(hash3(i, j, k, s), hash3(i + 1, j, k, s), fx), b = mix(hash3(i, j + 1, k, s), hash3(i + 1, j + 1, k, s), fx);
    const c = mix(hash3(i, j, k + 1, s), hash3(i + 1, j, k + 1, s), fx), d = mix(hash3(i, j + 1, k + 1, s), hash3(i + 1, j + 1, k + 1, s), fx);
    return mix(mix(a, b, fy), mix(c, d, fy), fz) * 2 - 1;
  }
  F.hash3 = hash3; F.ruido3 = ruido3;

  // ------------------------------------------------------------------ volúmenes (SDF)
  function base(o) {
    o = o || {};
    let hs = null;
    if (o.hueso !== undefined && o.hueso !== null) hs = typeof o.hueso === "string" ? [[o.hueso, 1]] : o.hueso;
    return { k: o.k === undefined ? 0.01 : o.k, op: o.op || "u", zona: o.zona === undefined ? null : o.zona, huesos: hs,
      sigma: o.sigma, ruido: o.ruido || null };
  }
  function caja(p, c0, c1, r) {
    const m = r + p.k + (p.ruido ? Math.abs(p.ruido[0]) : 0) + 1e-4;
    p.b = [Math.min(c0[0], c1[0]) - m, Math.min(c0[1], c1[1]) - m, Math.min(c0[2], c1[2]) - m,
      Math.max(c0[0], c1[0]) + m, Math.max(c0[1], c1[1]) + m, Math.max(c0[2], c1[2]) + m];
    return p;
  }
  const arr = (v) => (v && v.isVector3 ? [v.x, v.y, v.z] : v);
  // base ortonormal: z' = eje, y' ≈ arriba; devuelve filas (mundo → local)
  function marco(eje, arriba) {
    const u = new THREE.Vector3().fromArray(arr(eje)).normalize();
    let w = new THREE.Vector3().fromArray(arr(arriba || [0, 1, 0]));
    w.addScaledVector(u, -w.dot(u));
    if (w.lengthSq() < 1e-8) { w.set(0, 0, 1).addScaledVector(u, -u.z); if (w.lengthSq() < 1e-8) w.set(1, 0, 0); }
    w.normalize();
    const v = new THREE.Vector3().crossVectors(w, u);
    return { u, v, w };
  }
  F.esfera = function (c, r, o) { c = arr(c); const p = base(o); p.t = 0; p.cx = c[0]; p.cy = c[1]; p.cz = c[2]; p.r = r; return caja(p, c, c, r); };
  // elipsoide: radios [x, y, z] en su marco local; o.eje = dirección de su z local (largo) y o.arriba (su y)
  F.elipsoide = function (c, rad, o) {
    c = arr(c); const p = base(o); o = o || {};
    p.t = 1; p.cx = c[0]; p.cy = c[1]; p.cz = c[2]; p.rx = rad[0]; p.ry = rad[1]; p.rz = rad[2];
    const f = marco(o.eje || [0, 0, 1], o.arriba || [0, 1, 0]);    // u = z local, w = y local, v = x local
    p.m = [f.v.x, f.v.y, f.v.z, f.w.x, f.w.y, f.w.z, f.u.x, f.u.y, f.u.z];
    return caja(p, c, c, Math.max(rad[0], rad[1], rad[2]));
  };
  // cono redondeado de a (radio r1) a b (radio r2); o.esc = [factor lateral, factor vertical] de la sección
  F.cono = function (a, b, r1, r2, o) {
    a = arr(a); b = arr(b); o = o || {};
    const p = base(o); p.t = 2;
    const L = Math.max(1e-5, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
    if (Math.abs(r1 - r2) > L * 0.98) { if (r1 > r2) r2 = r1 - L * 0.98; else r1 = r2 - L * 0.98; }
    const f = marco([b[0] - a[0], b[1] - a[1], b[2] - a[2]], o.arriba || [0, 1, 0]);
    const esc = o.esc || [1, 1];
    p.ax = a[0]; p.ay = a[1]; p.az = a[2]; p.L = L; p.r1 = r1; p.r2 = r2; p.sv = esc[0]; p.sw = esc[1];
    p.ms = Math.min(esc[0], esc[1]);
    p.m = [f.u.x, f.u.y, f.u.z, f.v.x, f.v.y, f.v.z, f.w.x, f.w.y, f.w.z];
    return caja(p, a, b, Math.max(r1, r2) * Math.max(esc[0], esc[1]));
  };
  function dist(p, x, y, z) {
    let d;
    if (p.t === 0) {
      const dx = x - p.cx, dy = y - p.cy, dz = z - p.cz; d = Math.sqrt(dx * dx + dy * dy + dz * dz) - p.r;
    } else if (p.t === 1) {
      const dx = x - p.cx, dy = y - p.cy, dz = z - p.cz, m = p.m;
      const lx = (m[0] * dx + m[1] * dy + m[2] * dz) / p.rx, ly = (m[3] * dx + m[4] * dy + m[5] * dz) / p.ry, lz = (m[6] * dx + m[7] * dy + m[8] * dz) / p.rz;
      const k0 = Math.sqrt(lx * lx + ly * ly + lz * lz);
      const ax = lx / p.rx, ay = ly / p.ry, az = lz / p.rz, k1 = Math.sqrt(ax * ax + ay * ay + az * az);
      d = k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -Math.min(p.rx, p.ry, p.rz);
    } else {
      const dx = x - p.ax, dy = y - p.ay, dz = z - p.az, m = p.m;
      const lu = m[0] * dx + m[1] * dy + m[2] * dz, lv = (m[3] * dx + m[4] * dy + m[5] * dz) / p.sv, lw = (m[6] * dx + m[7] * dy + m[8] * dz) / p.sw;
      const L = p.L, l2 = L * L, rr = p.r1 - p.r2, a2 = l2 - rr * rr, il2 = 1 / l2;
      const yy = lu * L, zz = yy - l2, q2 = lv * lv + lw * lw;
      const x2 = l2 * l2 * q2, y2 = yy * yy * l2, z2 = zz * zz * l2, kk = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(zz) * a2 * z2 > kk) d = Math.sqrt(x2 + z2) * il2 - p.r2;
      else if (Math.sign(yy) * a2 * y2 < kk) d = Math.sqrt(x2 + y2) * il2 - p.r1;
      else d = (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - p.r1;
      d *= p.ms;
    }
    if (p.ruido) d -= p.ruido[0] * ruido3(x * p.ruido[1], y * p.ruido[1], z * p.ruido[1], p.ruido[2] || 7);
    return d;
  }
  const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const smax = (a, b, k) => -smin(-a, -b, k);
  const dentro = (p, x, y, z) => x >= p.b[0] && x <= p.b[3] && y >= p.b[1] && y <= p.b[4] && z >= p.b[2] && z <= p.b[5];
  function campo(prims, x, y, z) {
    let a = BIG;
    for (let i = 0; i < prims.length; i++) {
      const p = prims[i];
      if (!dentro(p, x, y, z)) continue;
      const d = dist(p, x, y, z);
      a = p.op === "u" ? smin(a, d, p.k) : smax(a, -d, p.k);
    }
    return a;
  }
  F.campo = campo; F.dist = dist;
  // punto de la superficie de `prims` saliendo de `desde` en la dirección `dir` (para asentar ojos y orejas)
  F.superficie = function (prims, desde, dir, maxL) {
    const d = new THREE.Vector3().fromArray(arr(dir)).normalize(), p = new THREE.Vector3().fromArray(arr(desde));
    let paso = (maxL || 1) / 200, prev = campo(prims, p.x, p.y, p.z);
    for (let i = 0; i < 400; i++) {
      const q = p.clone().addScaledVector(d, paso);
      const v = campo(prims, q.x, q.y, q.z);
      if (prev < 0 && v >= 0) { const u = prev / (prev - v); return p.addScaledVector(d, paso * u); }
      p.copy(q); prev = v;
    }
    return p;
  };

  // ------------------------------------------------------------------ mallado: surface nets + proyección
  // Devuelve una BufferGeometry indexada con position, normal (gradiente exacto), color, aRest, aPat y, con
  // opc.huesos (Map nombre → índice), skinIndex/skinWeight. opc.pintar(info) → {c: [r,g,b], m (máscara de
  // patrón 0…1), s (coordenada de rayas)}; info = {x,y,z,nx,ny,nz, zona, d(zona) (distancia a esa zona)}.
  F.mallar = function (prims, h, opc) {
    opc = opc || {};
    const U = prims.filter((p) => p.op === "u");
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const p of U) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], p.b[a]); mx[a] = Math.max(mx[a], p.b[a + 3]); }
    let nx, ny, nz;
    for (let it = 0; it < 6; it++) {
      nx = Math.ceil((mx[0] - mn[0]) / h) + 4; ny = Math.ceil((mx[1] - mn[1]) / h) + 4; nz = Math.ceil((mx[2] - mn[2]) / h) + 4;
      if (nx * ny * nz <= 5.5e6) break;
      h *= Math.cbrt(nx * ny * nz / 5.0e6);
    }
    const o0 = mn[0] - 2 * h, o1 = mn[1] - 2 * h, o2 = mn[2] - 2 * h;
    const N = nx * ny * nz, sz = nx * ny, g = new Float32Array(N).fill(BIG);
    for (const p of prims) {
      const i0 = Math.max(0, Math.floor((p.b[0] - o0) / h)), i1 = Math.min(nx - 1, Math.ceil((p.b[3] - o0) / h));
      const j0 = Math.max(0, Math.floor((p.b[1] - o1) / h)), j1 = Math.min(ny - 1, Math.ceil((p.b[4] - o1) / h));
      const k0 = Math.max(0, Math.floor((p.b[2] - o2) / h)), k1 = Math.min(nz - 1, Math.ceil((p.b[5] - o2) / h));
      const u = p.op === "u";
      for (let k = k0; k <= k1; k++) {
        const z = o2 + k * h;
        for (let j = j0; j <= j1; j++) {
          const y = o1 + j * h; let b = j * nx + k * sz + i0;
          for (let i = i0; i <= i1; i++, b++) {
            const d = dist(p, o0 + i * h, y, z), a = g[b];
            g[b] = u ? smin(a, d, p.k) : smax(a, -d, p.k);
          }
        }
      }
    }
    // vértices: uno por celda que cruza la superficie
    const celda = new Int32Array(N).fill(-1), P = [];
    const off = [0, 1, nx, nx + 1, sz, sz + 1, sz + nx, sz + nx + 1];
    const co = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
    const ar = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const v = new Float64Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const b = i + j * nx + k * sz; let m = 0;
      for (let c = 0; c < 8; c++) { v[c] = g[b + off[c]]; if (v[c] < 0) m |= 1 << c; }
      if (m === 0 || m === 255) continue;
      let ax = 0, ay = 0, az = 0, n = 0;
      for (let e = 0; e < 12; e++) {
        const a = ar[e][0], c = ar[e][1];
        if ((v[a] < 0) !== (v[c] < 0)) {
          const t = v[a] / (v[a] - v[c]);
          ax += co[a][0] + t * (co[c][0] - co[a][0]); ay += co[a][1] + t * (co[c][1] - co[a][1]); az += co[a][2] + t * (co[c][2] - co[a][2]); n++;
        }
      }
      celda[b] = P.length / 3;
      P.push(o0 + (i + ax / n) * h, o1 + (j + ay / n) * h, o2 + (k + az / n) * h);
    }
    const I = [];
    // orden fijo por eje: (c0, c1, c2, c3) tiene la normal hacia +eje; si lo de adentro está del lado bajo, va así
    const quad = (c0, c1, c2, c3, eje, adentroBajo) => {
      if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) return;
      if (adentroBajo) I.push(c0, c1, c2, c0, c2, c3); else I.push(c0, c2, c1, c0, c3, c2);
    };
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const b = i + j * nx + k * sz, a0 = g[b] < 0;
      if (i < nx - 1 && j > 0 && k > 0 && a0 !== (g[b + 1] < 0)) quad(celda[b - nx - sz], celda[b - sz], celda[b], celda[b - nx], 0, a0);
      if (j < ny - 1 && i > 0 && k > 0 && a0 !== (g[b + nx] < 0)) quad(celda[b - 1 - sz], celda[b - 1], celda[b], celda[b - sz], 1, a0);
      if (k < nz - 1 && i > 0 && j > 0 && a0 !== (g[b + sz] < 0)) quad(celda[b - 1 - nx], celda[b - nx], celda[b], celda[b - 1], 2, a0);
    }
    // proyección a la superficie exacta y normales del gradiente
    const nv = P.length / 3, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3);
    const e = h * 0.3;
    const grad = (x, y, z, out) => {
      const a = campo(prims, x + e, y - e, z - e), b = campo(prims, x - e, y - e, z + e), c = campo(prims, x - e, y + e, z - e), d = campo(prims, x + e, y + e, z + e);
      out[0] = a - b - c + d; out[1] = -a - b + c + d; out[2] = -a + b - c + d;
      const l = Math.hypot(out[0], out[1], out[2]) || 1; out[0] /= l; out[1] /= l; out[2] /= l;
    };
    const gr = [0, 0, 0];
    for (let q = 0; q < nv; q++) {
      let x = P[q * 3], y = P[q * 3 + 1], z = P[q * 3 + 2];
      for (let it = 0; it < 2; it++) {
        const f = clamp(campo(prims, x, y, z), -h, h);
        grad(x, y, z, gr);
        x -= gr[0] * f; y -= gr[1] * f; z -= gr[2] * f;
      }
      grad(x, y, z, gr);
      pos[q * 3] = x; pos[q * 3 + 1] = y; pos[q * 3 + 2] = z;
      nor[q * 3] = gr[0]; nor[q * 3 + 1] = gr[1]; nor[q * 3 + 2] = gr[2];
    }
    // zonas, pesos de piel y color
    const zonas = [...new Set(prims.filter((p) => p.zona).map((p) => p.zona))];
    const dz = {}, col = new Float32Array(nv * 3), pat = new Float32Array(nv * 2);
    const hb = opc.huesos;
    const sI = hb ? new Uint16Array(nv * 4) : null, sW = hb ? new Float32Array(nv * 4) : null;
    const dp = new Float64Array(prims.length);
    const acc = new Map();
    const info = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, zona: null, d: (zn) => (dz[zn] === undefined ? Infinity : dz[zn]) };
    for (let q = 0; q < nv; q++) {
      const x = pos[q * 3], y = pos[q * 3 + 1], z = pos[q * 3 + 2];
      for (const zn of zonas) dz[zn] = Infinity;
      let dmin = Infinity, zona = null;
      for (let i = 0; i < prims.length; i++) {
        const p = prims[i];
        if (!dentro(p, x, y, z)) { dp[i] = Infinity; continue; }
        const d = dist(p, x, y, z); dp[i] = d;
        if (p.op === "u") {
          if (p.zona && d < dz[p.zona]) dz[p.zona] = d;
          if (d < dmin) { dmin = d; zona = p.zona; }
        } else if (p.zona) { const dd = Math.abs(d); if (dd < dz[p.zona]) dz[p.zona] = dd; }
      }
      for (let i = 0; i < prims.length; i++) {      // superficie de una resta: manda su zona (interior de la boca)
        const p = prims[i];
        if (p.op === "s" && p.zona && dp[i] < h * 0.9 + p.k * 0.3) { zona = p.zona; break; }
      }
      if (hb) {
        acc.clear();
        let dm = Infinity;
        for (let i = 0; i < prims.length; i++) if (prims[i].op === "u" && prims[i].huesos && dp[i] < dm) dm = dp[i];
        for (let i = 0; i < prims.length; i++) {
          const p = prims[i];
          if (p.op !== "u" || !p.huesos || dp[i] === Infinity) continue;
          const sg = p.sigma || Math.max(p.k * 0.5, h * 1.2);
          const w = Math.exp(-(dp[i] - dm) / sg);
          if (w < 1e-3) continue;
          for (const [nb, f] of p.huesos) acc.set(nb, (acc.get(nb) || 0) + w * f);
        }
        const lista = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
        const tot = lista.reduce((s, a) => s + a[1], 0) || 1;
        for (let c = 0; c < 4; c++) {
          if (c < lista.length) { sI[q * 4 + c] = hb.get(lista[c][0]) || 0; sW[q * 4 + c] = lista[c][1] / tot; }
          else { sI[q * 4 + c] = 0; sW[q * 4 + c] = 0; }
        }
      }
      info.x = x; info.y = y; info.z = z; info.nx = nor[q * 3]; info.ny = nor[q * 3 + 1]; info.nz = nor[q * 3 + 2]; info.zona = zona;
      const r = opc.pintar ? opc.pintar(info) : null;
      const c = r ? r.c : [0.8, 0.8, 0.8];
      col[q * 3] = c[0]; col[q * 3 + 1] = c[1]; col[q * 3 + 2] = c[2];
      pat[q * 2] = r && r.m !== undefined ? r.m : 0; pat[q * 2 + 1] = r && r.s !== undefined ? r.s : z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aRest", new THREE.BufferAttribute(pos.slice(), 3));
    geo.setAttribute("aPat", new THREE.BufferAttribute(pat, 2));
    if (hb) { geo.setAttribute("skinIndex", new THREE.BufferAttribute(sI, 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(sW, 4)); }
    geo.setIndex(nv > 65000 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    geo.userData.fauna = { vertices: nv, triangulos: I.length / 3, h };
    return geo;
  };

  // ------------------------------------------------------------------ color y material
  const NOCT_OSC = new THREE.Color("#101216");
  // color natural del animal → color del tema (el nocturno lo atenúa igual que a sus paletas)
  F.tono = function (K, c) {
    const x = K.color(c);
    if (!K.tema || !K.tema.plano) return x;
    const h = {}; x.getHSL(h); x.setHSL(h.h, h.s * 0.62, h.l * 0.72); return x.lerp(NOCT_OSC, 0.18);
  };
  const GLSL_PATRON = `
uniform int uPat; uniform vec3 uPC1; uniform vec3 uPC2; uniform float uPEsc; uniform float uPSem; uniform vec4 uPPar;
varying vec3 vRest; varying vec2 vPat;
float fh(vec3 p){ p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(fh(i), fh(i + vec3(1,0,0)), f.x), mix(fh(i + vec3(0,1,0)), fh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(fh(i + vec3(0,0,1)), fh(i + vec3(1,0,1)), f.x), mix(fh(i + vec3(0,1,1)), fh(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return 0.5 * vn(p) + 0.25 * vn(p * 2.03 + 3.1) + 0.125 * vn(p * 4.07 + 7.7) + 0.0625 * vn(p * 8.1 + 1.3); }
vec3 wor(vec3 p){ vec3 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0, id = 0.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 b = vec3(float(x), float(y), float(z)); vec3 c = i + b + uPSem;
    vec3 r = b - f + vec3(fh(c), fh(c + 17.1), fh(c + 31.7)) * 0.8 + 0.1; float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = fh(c + 5.3); } else if (d < d2) d2 = d; }
  return vec3(sqrt(d1), sqrt(d2), id); }
float aaStep(float e, float x){ float w = max(fwidth(x), 1e-4) * 0.75; return smoothstep(e - w, e + w, x); }
float patron(vec3 p, float s, out float sec){
  sec = 0.0; float r = 0.0;
  if (uPat == 1) {            // rayas: s = coordenada de rayas (cuerpo: z; patas: y), quebradas con ruido
    float n = fbm(p * uPPar.x + uPSem);
    float q = s * uPEsc + (n - 0.47) * uPPar.y;
    float v = abs(fract(q) - 0.5) * 2.0;
    float w = uPPar.z * (0.55 + 0.9 * fbm(p * uPPar.x * 2.3 + 9.0));
    float corte = aaStep(uPPar.w, vn(p * uPPar.x * 1.7 + 4.0));
    r = (1.0 - aaStep(w, v)) * corte;
  }
  if (uPat == 2) {            // manchas sólidas (guepardo, dálmata): uPPar.x radio, uPPar.y variación
    vec3 q = p * uPEsc + (vec3(fbm(p * 7.0), fbm(p * 7.0 + 3.3), fbm(p * 7.0 + 6.6)) - 0.45) * uPPar.z;
    vec3 w = wor(q);
    float rr = uPPar.x * (1.0 - uPPar.y + 2.0 * uPPar.y * w.z);
    r = 1.0 - aaStep(rr, w.x);
  }
  if (uPat == 3) {            // rosetas (leopardo, jaguar): anillo quebrado + centro más oscuro; uPPar.w = punto central
    vec3 q = p * uPEsc + (vec3(fbm(p * 5.0), fbm(p * 5.0 + 3.3), fbm(p * 5.0 + 6.6)) - 0.45) * uPPar.z;
    vec3 w = wor(q);
    float a = atan(q.y - floor(q.y), q.x - floor(q.x));
    float an = aaStep(uPPar.x, w.x) * (1.0 - aaStep(uPPar.y, w.x));
    float roto = aaStep(0.38, vn(q * 3.1 + w.z * 10.0));
    sec = 1.0 - aaStep(uPPar.x, w.x);
    float punto = (1.0 - aaStep(uPPar.w, w.x + 0.02)) * step(0.55, w.z);
    r = max(an * roto, punto);
  }
  if (uPat == 4) {            // parches de jirafa: polígonos oscuros separados por líneas claras
    vec3 q = p * uPEsc + (vec3(fbm(p * 4.0), fbm(p * 4.0 + 3.3), fbm(p * 4.0 + 6.6)) - 0.45) * uPPar.y;
    vec3 w = wor(q);
    r = aaStep(uPPar.x, w.y - w.x);
  }
  if (uPat == 5) {            // manchas grandes (vaca, pinto, panda no): umbral de ruido
    float n = fbm(p * uPEsc + uPSem);
    r = aaStep(uPPar.x, n);
  }
  return r;
}`;
  // Material del pelaje/piel: color por vértice (contrasombreado, puntas, hocico…) y patrón procedural.
  // pat: {tipo: "rayas"|"manchas"|"rosetas"|"jirafa"|"grandes", color, color2, escala, par: [4], semilla}
  F.material = function (K, o) {
    o = o || {};
    const rol = o.rol || "pelo";
    const extra = { vertexColors: true, unico: true };
    if (rol === "pelo" && !K.tema.plano) Object.assign(extra, { sheen: o.sheen === undefined ? 0.35 : o.sheen, sheenRoughness: 0.55, sheenColor: "#8a8580", roughness: 0.6, clearcoat: 0 });
    if (o.rugosidad !== undefined) extra.roughness = o.rugosidad;
    if (o.lado) extra.side = o.lado;
    const m = K.mat(rol, "#ffffff", extra);
    const pt = o.patron;
    const TIPOS = { rayas: 1, manchas: 2, rosetas: 3, jirafa: 4, grandes: 5 };
    const tipo = pt && TIPOS[pt.tipo] ? TIPOS[pt.tipo] : 0;
    const u = {
      uPat: { value: tipo }, uPC1: { value: F.tono(K, (pt && pt.color) || "#1a1410") }, uPC2: { value: F.tono(K, (pt && pt.color2) || "#6a4a2a") },
      uPEsc: { value: (pt && pt.escala) || 1 }, uPSem: { value: (pt && pt.semilla) || 0 }, uPPar: { value: new THREE.Vector4().fromArray((pt && pt.par) || [1, 1, 0.3, 0.3]) },
    };
    m.userData.fauna = u;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 aRest; attribute vec2 aPat; varying vec3 vRest; varying vec2 vPat;")
        .replace("#include <color_vertex>", "#include <color_vertex>\nvRest = aRest; vPat = aPat;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\n" + GLSL_PATRON)
        .replace("#include <color_fragment>", "#include <color_fragment>\nif (uPat > 0 && vPat.x > 0.002) { float sec; float pm = patron(vRest, vPat.y, sec) * vPat.x;\n  diffuseColor.rgb = mix(diffuseColor.rgb, uPC2, sec * vPat.x * 0.8); diffuseColor.rgb = mix(diffuseColor.rgb, uPC1, pm); }");
    };
    m.customProgramCacheKey = () => "fauna-pelaje-" + tipo;
    m.needsUpdate = true;
    return m;
  };

  // ------------------------------------------------------------------ ojos con párpados
  const TEX_OJO = new Map();
  function texturaOjo(K, o) {
    const clave = [o.iris, o.pupila, o.tamIris, o.esclera, o.anillo].join("|") + (K.tema.plano ? "n" : "e");
    if (TEX_OJO.has(clave)) return TEX_OJO.get(clave);
    const iris = F.tono(K, o.iris), esc = F.tono(K, o.esclera || "#2a1d14"), anillo = F.tono(K, o.anillo || "#0c0806");
    const css = (c, k) => `rgb(${Math.round(clamp(c.r * k, 0, 1) * 255)},${Math.round(clamp(c.g * k, 0, 1) * 255)},${Math.round(clamp(c.b * k, 0, 1) * 255)})`;
    const tI = o.tamIris * Math.PI, tP = o.tamPupila * Math.PI;
    const tex = K.V.textura(512, 256, (ctx, w, hh) => {
      ctx.fillStyle = css(esc, 1); ctx.fillRect(0, 0, w, hh);
      const hI = tI / Math.PI * hh;
      const gr = ctx.createLinearGradient(0, 0, 0, hI);
      gr.addColorStop(0, css(iris, 1.25)); gr.addColorStop(0.55, css(iris, 1)); gr.addColorStop(0.85, css(iris, 0.7)); gr.addColorStop(1, css(anillo, 1));
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, hI);
      for (let x = 0; x < w; x += 2) {                     // fibras radiales del iris
        const k = 0.82 + 0.36 * hash3(x, 3, 7, 11);
        ctx.fillStyle = css(iris, k); ctx.globalAlpha = 0.35; ctx.fillRect(x, hI * 0.12, 2, hI * 0.78); ctx.globalAlpha = 1;
      }
      ctx.fillStyle = "#050404";
      for (let x = 0; x < w; x++) {
        const ph = (x + 0.5) / w * Math.PI * 2, c = Math.cos(ph), s = Math.sin(ph);
        let r = tP;
        if (o.pupila === "vertical") { const a = tP * 0.16, b = tP * 1.25; r = a * b / Math.sqrt((b * c) ** 2 + (a * s) ** 2); }
        if (o.pupila === "horizontal") { const a = tP * 1.5, b = tP * 0.42; r = a * b / Math.sqrt((b * c) ** 2 + (a * s) ** 2); }
        ctx.fillRect(x, 0, 1, Math.min(hI * 0.98, r / Math.PI * hh));
      }
    });
    TEX_OJO.set(clave, tex);
    return tex;
  }
  // o: {r, iris, pupila, tamIris (fracción de π del ángulo del iris: 0.3 ≈ 54°), tamPupila, esclera, parpado (color),
  //     borde (color del borde del párpado), apertura (0…1 en reposo, 1), detalle}
  F.ojo = function (K, o) {
    o = Object.assign({ r: 0.01, iris: "#4a2c16", pupila: "redonda", tamIris: 0.32, tamPupila: 0.12, parpado: "#8a6a4a", borde: "#1a1410", apertura: 1, abre: 58, baja: 30 }, o || {});
    const seg = K.segmentos(o.bajo ? 16 : 32);
    const g = new THREE.Group();
    const gb = new THREE.SphereGeometry(o.r, seg, Math.round(seg * 0.75)); gb.rotateX(Math.PI / 2);
    const mg = K.mat("ojo", "#ffffff", { map: texturaOjo(K, o), unico: false });
    const globo = new THREE.Mesh(gb, mg); g.add(globo);
    const cP = F.tono(K, o.parpado), cB = F.tono(K, o.borde);
    const parpado = (arriba) => {
      const geo = new THREE.SphereGeometry(o.r * 1.09, seg, Math.round(seg / 2), 0, Math.PI * 2, arriba ? 0 : Math.PI / 2 - 0.04, Math.PI / 2 + 0.04);
      const p = geo.attributes.position, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) / (o.r * 1.09), u = suave(0.22, 0.02, Math.abs(y));
        const col = cP.clone().lerp(cB, u);
        c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b;
      }
      geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
      const m = new THREE.Mesh(geo, K.mat("piel", "#ffffff", { vertexColors: true, side: THREE.DoubleSide })); g.add(m);
      return m;
    };
    const ps = parpado(true), pi = parpado(false);
    const api = { grupo: g, globo, parpados: [ps, pi], r: o.r };
    // u = apertura 0 (cerrado) … 1 (abierto)
    api.abrir = (u) => {
      u = clamp(u, 0, 1) * o.apertura;
      ps.rotation.x = -(o.abre * u - 6 * (1 - u)) * G;
      pi.rotation.x = (o.baja * u + 2) * G;
    };
    api.mirar = (yaw, pitch) => { globo.rotation.set(-clamp(pitch, -25, 25) * G, clamp(yaw, -30, 30) * G, 0); };
    api.abrir(1);
    return api;
  };
  // parpadeo determinista (≈ cada 4 s, 0,16 s) → apertura 0…1
  F.parpadeo = function (t, semilla, periodo) {
    const per = periodo || 4.2, n = Math.floor(t / per);
    for (const k of [n, n - 1]) {
      const t0 = k * per + hash3(k, semilla | 0, 3, 5) * (per - 0.5);
      const u = (t - t0) / 0.16;
      if (u >= 0 && u <= 1) return Math.abs(1 - 2 * u);
    }
    return 1;
  };

  // ------------------------------------------------------------------ orejas (lámina paramétrica con grosor)
  // forma: erguida | semi (punta doblada) | caida | rosa (plegada hacia atrás) | redonda | ancha (vaca) | elefante |
  // conejo. Marco local: origen en la base, +y hacia la punta (−y si cuelga), +z = cara interior (cóncava).
  F.oreja = function (K, o) {
    o = Object.assign({ forma: "erguida", largo: 0.08, ancho: 0.05, grosor: 0.006, color: "#8a6a4a", interior: "#d8a59a", copa: 0.35, puntaOscura: null, detalle: 1 }, o || {});
    const L = o.largo, W = o.ancho, T = o.grosor, f = o.forma;
    const nu = Math.max(8, Math.round(22 / Math.sqrt(o.detalle || 1))), nv = Math.max(6, Math.round(14 / Math.sqrt(o.detalle || 1)));
    // ancho (semiancho) a lo largo, línea media y "arriba" de la lámina
    const semi = (u) => {
      if (f === "caida") return W / 2 * (0.78 + 0.32 * Math.sin(Math.PI * Math.min(1, u * 1.1))) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 6)));
      if (f === "elefante") {    // borde superior redondeado (pliegue), lóbulo ancho y punta inferior (africano)
        const arriba = Math.pow(Math.sin(Math.PI / 2 * Math.min(1, u / 0.22)), 0.6);
        if (o.asiatico) return W / 2 * arriba * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, u - 0.15) / 0.85, 2.2)));
        return W / 2 * arriba * (u < 0.45 ? 1 : Math.pow(Math.max(0, Math.cos(Math.PI / 2 * (u - 0.45) / 0.55)), 0.7) * (1 - 0.3 * F.suave(0.75, 1, u)));
      }
      if (f === "redonda") return W / 2 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 2)));
      if (f === "ancha") return W / 2 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1.1) / 1.1, 2.4)));
      if (f === "conejo") return W / 2 * Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.85)) ;
      return W / 2 * Math.pow(Math.max(0, 1 - u), 0.85) * (1 + 0.25 * Math.sin(Math.PI * u));
    };
    // línea media: ángulo θ(u) desde +y hacia +z (interior), integrado a lo largo
    const theta = (u) => {
      if (f === "caida") return 180 - 14 * Math.sin(Math.PI * u);
      if (f === "elefante") return 180 + 6 * u;
      if (f === "semi") return -6 * u + 150 * suave(0.42, 0.72, u);
      if (f === "rosa") return -25 * u - 140 * suave(0.18, 0.6, u);
      if (f === "conejo") return -12 * u;
      return -14 * u * u;
    };
    const NT = 96, tabY = [0], tabZ = [0];
    for (let i = 1; i <= NT; i++) { const a = theta((i - 0.5) / NT) * G; tabY.push(tabY[i - 1] + Math.cos(a) * L / NT); tabZ.push(tabZ[i - 1] + Math.sin(a) * L / NT); }
    const ctr = (u) => { const x = clamp(u, 0, 1) * NT, i = Math.min(NT - 1, Math.floor(x)), t = x - i; return [mix(tabY[i], tabY[i + 1], t), mix(tabZ[i], tabZ[i + 1], t)]; };
    const pos = [], col = [], idx = [];
    const ce = F.tono(K, o.color), ci = F.tono(K, o.interior), cb = o.puntaOscura ? F.tono(K, o.puntaOscura) : null;
    const P = (u, v, lado) => {
      const [y, z] = ctr(u), e = 1e-3, [y2, z2] = ctr(Math.min(1, u + e)), [y1, z1] = ctr(Math.max(0, u - e));
      let ty = y2 - y1, tz = z2 - z1; const tl = Math.hypot(ty, tz) || 1; ty /= tl; tz /= tl;
      const ny = -tz, nz = ty;                     // normal de la lámina (hacia el interior)
      const w = semi(u), x = v * w;
      const copa = -o.copa * w * (1 - v * v) * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (f === "caida" ? -0.3 : 1);
      const g = T * 0.5 * (1 - 0.6 * u) * Math.sqrt(Math.max(0.05, 1 - v * v)) * lado;
      return [x, y + ny * (copa + g), z + nz * (copa + g)];
    };
    const color = (u, v, lado) => {
      let c = lado > 0 && f !== "caida" ? ci.clone().lerp(ce, 0.25 + 0.75 * Math.max(Math.abs(v) > 0.82 ? 1 : 0, suave(0.8, 1, u))) : ce.clone();
      if (cb) c.lerp(cb, suave(0.6, 0.9, u));
      return c;
    };
    for (const lado of [1, -1]) {
      const o0 = pos.length / 3;
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
        const u = i / nu, v = -1 + 2 * j / nv;
        pos.push(...P(u, v, lado)); const c = color(u, v, lado); col.push(c.r, c.g, c.b);
      }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a = o0 + i * (nv + 1) + j, b2 = a + nv + 1;
        if (lado > 0) idx.push(a, b2, a + 1, a + 1, b2, b2 + 1); else idx.push(a, a + 1, b2, a + 1, b2 + 1, b2);
      }
    }
    // borde: une las dos caras (j = 0 y j = nv)
    const n1 = (nu + 1) * (nv + 1);
    for (const j of [0, nv]) for (let i = 0; i < nu; i++) {
      const a = i * (nv + 1) + j, b2 = a + nv + 1, c = a + n1, d = b2 + n1;
      if (j === 0) idx.push(a, c, b2, b2, c, d); else idx.push(a, b2, c, b2, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const ex = { vertexColors: true, side: THREE.DoubleSide };
    if (!K.tema.plano) Object.assign(ex, { sheen: 0.3, sheenRoughness: 0.6, sheenColor: "#8a8580" });
    const m = new THREE.Mesh(geo, K.mat("pelo", "#ffffff", ex));
    m.castShadow = true; m.receiveShadow = true;
    return m;
  };

  // ------------------------------------------------------------------ utilidades de cuaterniones y rutas
  const _m4 = new THREE.Matrix4();
  // rotación que lleva la base (dRest, xRest) a (dNuevo, xNuevo): columnas [x⊥, d×x, d]
  function base3(d, x, out) {
    const ed = d.clone().normalize(), ex = x.clone().addScaledVector(ed, -x.dot(ed));
    if (ex.lengthSq() < 1e-10) ex.set(1, 0, 0).addScaledVector(ed, -ed.x);
    ex.normalize();
    const ey = new THREE.Vector3().crossVectors(ed, ex);
    return (out || new THREE.Matrix4()).makeBasis(ex, ey, ed);
  }
  F.alinear = function (dRest, xRest, dNuevo, xNuevo) {
    const A = base3(dNuevo, xNuevo), B = base3(dRest, xRest);
    return new THREE.Quaternion().setFromRotationMatrix(A.multiply(B.transpose()));
  };
  // Ruta suave por puntos [x, z] (Catmull-Rom centrípeta) con tabla de largo de arco.
  F.ruta = function (puntos) {
    const pts = puntos.map((p) => new THREE.Vector3(p[0], 0, p.length > 2 ? p[2] : p[1]));
    let curva;
    if (pts.length === 2) curva = new THREE.LineCurve3(pts[0], pts[1]);
    else curva = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
    const n = Math.max(64, pts.length * 48), tab = [0], P = [curva.getPoint(0)];
    for (let i = 1; i <= n; i++) { const q = curva.getPoint(i / n); tab.push(tab[i - 1] + q.distanceTo(P[i - 1])); P.push(q); }
    const L = tab[n];
    const en = (s) => {
      s = clamp(s, 0, L);
      let lo = 0, hi = n;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tab[m] <= s) lo = m; else hi = m; }
      const u = (s - tab[lo]) / Math.max(1e-9, tab[hi] - tab[lo]);
      const p = P[lo].clone().lerp(P[hi], u);
      const a = P[Math.max(0, lo - 1)], b = P[Math.min(n, hi + 1)];
      return { x: p.x, z: p.z, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
    };
    return { largo: L, en };
  };
  const envolver = (a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
  F.envolver = envolver;

  // ------------------------------------------------------------------ estado (pose) y mezcla
  // Estado: {cx, cy, cz (desplazamiento del cuerpo, m), cp, cyw, cr (pitch, yaw, roll del cuerpo, °), col: [flex por
  // vértebra], lat: [lateral por vértebra], cue: [pitch, yaw, roll], cab: [pitch, yaw, roll], boca, lengua, orejas
  // [alerta, atrás, sacudida], cola: [alza, curva, lado, meneo], patas: [[x, y, z, al, af] por pata (local)], ojos,
  // extra: {…} (trompa, alas…)}
  function clonar(e) { return JSON.parse(JSON.stringify(e)); }
  function mezclar(a, b, u) {
    if (u <= 0) return a; if (u >= 1) return b;
    if (typeof a === "number" && typeof b === "number") return a + (b - a) * u;
    if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => (i < b.length ? mezclar(x, b[i], u) : x));
    if (a && b && typeof a === "object") { const r = {}; for (const k in a) r[k] = k in b ? mezclar(a[k], b[k], u) : a[k]; for (const k in b) if (!(k in a)) r[k] = b[k]; return r; }
    return u < 0.5 ? a : b;
  }
  F.mezclar = mezclar; F.clonar = clonar;

  // ------------------------------------------------------------------ cuadrúpedo: plantillas de pata
  // fr = fracción del largo de la pata por segmento [húmero|fémur, radio|tibia, metacarpo|metatarso, dedos/casco];
  // ang = grados desde la vertical (+ = baja hacia adelante); r = radios en fracción de la alzada.
  F.PLANTILLAS = {
    digitigrado: { del: { fr: [0.37, 0.37, 0.16, 0.10], ang: [-34, 3, 14, 72], r: [0.1, 0.056, 0.039, 0.04, 0.042] },
      tras: { fr: [0.35, 0.36, 0.21, 0.08], ang: [36, -44, 6, 70], r: [0.13, 0.064, 0.037, 0.039, 0.041] } },
    ungulado: { del: { fr: [0.30, 0.37, 0.22, 0.11], ang: [-30, 2, 0, 42], r: [0.08, 0.05, 0.03, 0.033, 0.036] },
      tras: { fr: [0.33, 0.35, 0.25, 0.07], ang: [38, -38, -2, 44], r: [0.1, 0.052, 0.032, 0.033, 0.036] } },
    plantigrado: { del: { fr: [0.41, 0.40, 0.12, 0.07], ang: [-16, 4, 38, 84], r: [0.11, 0.07, 0.055, 0.06, 0.055] },
      tras: { fr: [0.41, 0.38, 0.17, 0.04], ang: [20, -22, 84, 86], r: [0.13, 0.075, 0.06, 0.058, 0.055] } },
    columna: { del: { fr: [0.44, 0.40, 0.10, 0.06], ang: [-5, 1, 14, 58], r: [0.13, 0.1, 0.085, 0.09, 0.095] },
      tras: { fr: [0.46, 0.38, 0.10, 0.06], ang: [7, -9, 18, 58], r: [0.14, 0.1, 0.085, 0.09, 0.095] } },
  };
  // andares: duty (fracción de apoyo), fases [TI, DI, TD, DD], zancada (S / alto de cadera), Fr (número de Froude
  // para la velocidad por defecto), bote (m / alto de cadera), cabeceo (°), alzar (altura del pie en vuelo / L)
  F.ANDARES = {
    caminar: { duty: 0.66, fases: [0, 0.25, 0.5, 0.75], zancada: 1.5, Fr: 0.22, bote: 0.012, cabeceo: 1.2, alzar: 0.1, flex: 0 },
    acechar: { duty: 0.74, fases: [0, 0.25, 0.5, 0.75], zancada: 1.1, Fr: 0.08, bote: 0.006, cabeceo: 0.6, alzar: 0.08, flex: 0, agachar: 0.16 },
    trotar: { duty: 0.44, fases: [0, 0.5, 0.5, 0], zancada: 2.2, Fr: 0.9, bote: 0.028, cabeceo: 1.5, alzar: 0.16, flex: 2 },
    correr: { duty: 0.3, fases: [0, 0.58, 0.1, 0.48], zancada: 3.6, Fr: 4.5, bote: 0.045, cabeceo: 6, alzar: 0.22, flex: 10, galope: true },
    paso_pesado: { duty: 0.72, fases: [0, 0.27, 0.5, 0.77], zancada: 1.25, Fr: 0.16, bote: 0.006, cabeceo: 0.8, alzar: 0.07, flex: 0 },
  };

  // Construye un cuadrúpedo. S = especie (medidas en m): ver cabecera de perro.js para un ejemplo completo.
  F.cuadrupedo = function (K, S, op) {
    op = op || {};
    const A = S.alzada, Lb = S.largo;
    const tpl = F.PLANTILLAS[S.pata || "digitigrado"];
    const pd = Object.assign({}, tpl.del, S.del || {}), pt = Object.assign({}, tpl.tras, S.tras || {});
    const rD = pd.r.map((x) => x * A * (S.grosor || 1) * (S.grosorDel || 1)), rT = pt.r.map((x) => x * A * (S.grosor || 1) * (S.grosorTras || 1));
    const T = S.torso;
    // ---------- articulaciones en reposo
    const yS = A * (1 - (S.escapula === undefined ? 0.3 : S.escapula));
    const yH = A * ((S.grupa === undefined ? 0.98 : S.grupa) - (S.caderaBaja === undefined ? 0.24 : S.caderaBaja));
    const cadena = (y0, p, rPie) => {
      const v = p.fr.reduce((s, f, i) => s + f * Math.cos(p.ang[i] * G), 0);
      const L = (y0 - rPie) / v, J = [[0, y0, 0]];
      for (let i = 0; i < 4; i++) { const a = p.ang[i] * G, q = J[i]; J.push([0, q[1] - L * p.fr[i] * Math.cos(a), q[2] + L * p.fr[i] * Math.sin(a)]); }
      return { L, J, largos: p.fr.map((f) => f * L) };
    };
    const cD = cadena(yS, pd, rD[4]), cT = cadena(yH, pt, rT[4]);
    let zS = Lb / 2 - (S.hombro === undefined ? 0.07 : S.hombro) * Lb, zH = -Lb / 2 + (S.isquion === undefined ? 0.13 : S.isquion) * Lb;
    const zc = ((zS + cD.J[4][2]) + (zH + cT.J[4][2])) / 2;
    zS -= zc; zH -= zc;
    const xS = S.anchoHombros !== undefined ? S.anchoHombros : T.pecho.ancho * 0.36, xH = S.anchoCadera !== undefined ? S.anchoCadera : T.cadera.ancho * 0.34;
    const xPd = S.anchoPies !== undefined ? S.anchoPies * xS : xS * 0.9, xPt = S.anchoPies !== undefined ? S.anchoPies * xH : xH * 0.9;
    const patasJ = {};
    for (const [nom, c, x0, z0, xp] of [["DI", cD, xS, zS, xPd], ["DD", cD, -xS, zS, -xPd], ["TI", cT, xH, zH, xPt], ["TD", cT, -xH, zH, -xPt]])
      patasJ[nom] = c.J.map((j, i) => new THREE.Vector3(mix(x0, xp, i / 4), j[1], j[2] + z0));
    const grupaY = A * (S.grupa === undefined ? 0.98 : S.grupa);
    const top = (z) => { const u = clamp((z - zH) / (zS - zH), 0, 1); return mix(grupaY, A, u) - (T.lomo || 0) * Math.sin(Math.PI * u); };
    const zAt = (u) => mix(zH, zS, u);
    const espina = {
      pelvis: new THREE.Vector3(0, grupaY - T.cadera.prof * 0.32, zH),
      lomo: new THREE.Vector3(0, top(zAt(0.36)) - T.vientre.prof * 0.32, zAt(0.36)),
      torax: new THREE.Vector3(0, top(zAt(0.7)) - T.pecho.prof * 0.3, zAt(0.7)),
      cruz: new THREE.Vector3(0, A - T.pecho.prof * 0.28, zS - 0.03 * Lb),
    };
    // cuello
    const C = S.cuello, nc = C.segs || 3;
    const N0 = new THREE.Vector3(0, mix(yS, A, C.base === undefined ? 0.55 : C.base), zS + (C.adelante === undefined ? 0.02 : C.adelante) * Lb);
    const cuelloJ = [N0];
    for (let i = 0; i < nc; i++) {
      const a = (C.ang + (C.curva || 0) * (1 - 2 * (i + 0.5) / nc)) * G;
      cuelloJ.push(cuelloJ[i].clone().add(new THREE.Vector3(0, Math.sin(a), Math.cos(a)).multiplyScalar(C.largo / nc)));
    }
    const Hj = cuelloJ[nc];
    // cabeza: marco local (z hacia el hocico, inclinado `pitch` hacia abajo)
    const Hc = S.cabeza, HL = Hc.largo, hp = (Hc.pitch || 0) * G;
    const ez = new THREE.Vector3(0, -Math.sin(hp), Math.cos(hp)), ey = new THREE.Vector3(0, Math.cos(hp), Math.sin(hp));
    const enCab = (x, y, z) => new THREE.Vector3(x * HL, 0, 0).addScaledVector(ey, y * HL).addScaledVector(ez, z * HL).add(Hj);
    // cola
    const Co = S.cola, ncola = Co.segs || 6;
    const colaJ = [new THREE.Vector3(0, grupaY - T.cadera.prof * (Co.alto === undefined ? 0.2 : Co.alto), zH - T.cadera.largo * 0.46)];
    for (let i = 0; i < ncola; i++) {
      const a = (Co.ang + (Co.curva || 0) * i) * G;
      colaJ.push(colaJ[i].clone().add(new THREE.Vector3(0, Math.sin(a), -Math.cos(a)).multiplyScalar(Co.largo / ncola)));
    }
    // ---------- huesos
    const huesos = {}, lista = [];
    const hueso = (nom, pos, padre) => {
      const b = new THREE.Bone(); b.name = nom; b.userData.rest = pos.clone();
      if (padre) { b.position.copy(pos).sub(huesos[padre].userData.rest); huesos[padre].add(b); } else b.position.copy(pos);
      huesos[nom] = b; lista.push(b); return b;
    };
    hueso("pelvis", espina.pelvis, null);
    hueso("lomo", espina.lomo, "pelvis"); hueso("torax", espina.torax, "lomo"); hueso("cruz", espina.cruz, "torax");
    for (let i = 0; i < nc; i++) hueso("cuello" + i, cuelloJ[i], i ? "cuello" + (i - 1) : "cruz");
    hueso("cabeza", Hj, "cuello" + (nc - 1));
    const mJ = enCab(0, ...(Hc.mandibula ? Hc.mandibula.eje : [-0.1, 0.32]));
    hueso("mandibula", mJ, "cabeza");
    for (let i = 0; i < ncola; i++) hueso("cola" + i, colaJ[i], i ? "cola" + (i - 1) : "pelvis");
    const esTop = (l) => new THREE.Vector3(l * xS * 0.72, A - T.pecho.prof * 0.12, zS - 0.13 * Lb);
    const NOMP = { del: ["humero", "radio", "metacarpo", "dedos"], tras: ["femur", "tibia", "metatarso", "pie"] };
    for (const [nom, l] of [["DI", 1], ["DD", -1]]) {
      hueso("escapula" + nom, esTop(l), "cruz");
      patasJ[nom].slice(0, 4).forEach((j, i) => hueso(NOMP.del[i] + nom, j, i ? NOMP.del[i - 1] + nom : "escapula" + nom));
    }
    for (const nom of ["TI", "TD"]) patasJ[nom].slice(0, 4).forEach((j, i) => hueso(NOMP.tras[i] + nom, j, i ? NOMP.tras[i - 1] + nom : "pelvis"));
    const orejaPos = [];
    if (S.huesosExtra) S.huesosExtra(hueso, { enCab, Hj, ez, ey, HL, A, huesos });
    // ---------- volúmenes
    const P = [];
    const kT = A * (T.mezcla || 0.07);
    const add = (p) => { P.push(p); return p; };
    const ctx = { A, Lb, T, S, zS, zH, yS, yH, xS, xH, espina, cuelloJ, colaJ, Hj, enCab, ez, ey, patasJ, huesos, rD, rT, top, grupaY, prims: P, add, HL };
    // torso
    const Pe = T.pecho, Ve = T.vientre, Ca = T.cadera;
    const pechoC = new THREE.Vector3(0, A - (T.cruz || 0.03 * A) - Pe.prof / 2, zS - Pe.largo * (Pe.atras === undefined ? 0.44 : Pe.atras));
    add(F.elipsoide(pechoC, [Pe.ancho / 2, Pe.prof / 2, Pe.largo / 2], { k: kT, sigma: A * 0.12, zona: "pecho", hueso: [["torax", 0.6], ["cruz", 0.4]], eje: [0, -(Pe.inclina || 0.08), 1] }));
    add(F.elipsoide([0, yS - Pe.prof * 0.05, zS + Lb * 0.015], [Pe.ancho * 0.3, Pe.prof * 0.26, Pe.largo * 0.14], { k: kT * 1.1, sigma: A * 0.1, zona: "pecho", hueso: "cruz" }));
    const zV = zAt(Ve.z === undefined ? 0.42 : Ve.z);
    add(F.elipsoide([0, top(zV) - Ve.prof / 2 - (Ve.baja || 0), zV], [Ve.ancho / 2, Ve.prof / 2, (zS - zH) * (Ve.largo || 0.36)], { k: kT * 1.1, sigma: A * 0.12, zona: "vientre", hueso: [["lomo", 0.7], ["pelvis", 0.15], ["torax", 0.15]] }));
    add(F.elipsoide([0, grupaY - Ca.prof / 2, zH - Ca.largo * 0.08], [Ca.ancho / 2, Ca.prof / 2, Ca.largo / 2], { k: kT, sigma: A * 0.12, zona: "cadera", hueso: "pelvis", eje: [0, Ca.inclina === undefined ? 0.25 : Ca.inclina, 1] }));
    // línea del lomo (continuidad de la espalda)
    const rL = T.lomoR || A * 0.085;
    const lp = [new THREE.Vector3(0, grupaY - rL, zH - Ca.largo * 0.25), new THREE.Vector3(0, top(zAt(0.36)) - rL, zAt(0.36)), new THREE.Vector3(0, top(zAt(0.7)) - rL, zAt(0.7)), new THREE.Vector3(0, A - (T.cruz || 0.03 * A) * 0.3 - rL, zS - 0.06 * Lb)];
    const hl = ["pelvis", "lomo", "torax", "cruz"];
    for (let i = 0; i < 3; i++) add(F.cono(lp[i], lp[i + 1], rL, rL, { k: kT * 0.9, sigma: A * 0.14, esc: [T.lomoAncho || 1.5, 1], zona: "lomo", hueso: [[hl[i], 0.55], [hl[i + 1], 0.45]] }));
    // cuello
    const rc0 = C.r0, rc1 = C.r1;
    for (let i = 0; i < nc; i++) {
      const u0 = i / nc, u1 = (i + 1) / nc;
      add(F.cono(cuelloJ[i], cuelloJ[i + 1], mix(rc0, rc1, Math.pow(u0, 0.8)), mix(rc0, rc1, Math.pow(u1, 0.8)), { k: i === 0 ? kT : A * 0.03, esc: [C.esc || 0.85, 1], arriba: [0, 1, -0.3], zona: "cuello", hueso: "cuello" + i }));
    }
    if (C.papada) add(F.cono(cuelloJ[0].clone().add(new THREE.Vector3(0, -rc0 * 0.6, 0.02)), Hj.clone().add(new THREE.Vector3(0, -rc1 * 0.9, -0.02)), rc0 * C.papada, rc1 * 0.6, { k: A * 0.04, esc: [0.7, 1], zona: "cuello", hueso: "cuello" + Math.floor(nc / 2) }));
    // cola
    for (let i = 0; i < ncola; i++) {
      const u0 = i / ncola, u1 = (i + 1) / ncola;
      add(F.cono(colaJ[i], colaJ[i + 1], mix(Co.r0, Co.r1, u0), mix(Co.r0, Co.r1, u1), { k: i === 0 ? A * 0.05 : A * 0.008, zona: "cola", hueso: "cola" + i, ruido: Co.ruido }));
    }
    // patas
    const pata = (nom, del, r, J) => {
      const l = nom[1] === "I" ? 1 : -1, n = del ? NOMP.del : NOMP.tras;
      if (del) {
        const et = esTop(l);
        add(F.cono(et, J[0], rD[0] * 0.95, rD[0] * 0.9, { k: kT * 0.7, esc: [0.55, 1], arriba: [0, 0, 1], zona: "hombro", hueso: [["escapula" + nom, 0.8], ["cruz", 0.2]] }));
        add(F.cono(J[0], J[1], r[0], r[1], { k: kT * 0.6, esc: [0.8, 1], arriba: [0, 0, 1], zona: "brazo", hueso: n[0] + nom }));
        if (S.triceps) add(F.elipsoide(J[0].clone().lerp(J[1], 0.55).add(new THREE.Vector3(0, 0, -r[0] * 0.45)), [r[0] * 0.6, r[0] * 0.95, r[0] * 0.8], { k: A * 0.03, zona: "brazo", hueso: n[0] + nom }));
      } else {
        add(F.cono(J[0].clone().add(new THREE.Vector3(0, rT[0] * 0.3, -rT[0] * 0.2)), J[1], r[0] * 1.08, r[1], { k: kT * 0.8, esc: [0.72, 1], arriba: [0, 0, 1], zona: "muslo", hueso: [[n[0] + nom, 0.75], ["pelvis", 0.25]] }));
        add(F.esfera(J[2].clone().add(new THREE.Vector3(0, r[2] * 0.25, -r[2] * 0.65)), r[2] * 0.55, { k: A * 0.012, zona: "pata", hueso: n[1] + nom }));
        const mid = J[0].clone().lerp(J[1], 0.42), eA = J[1].clone().sub(J[0]);
        add(F.elipsoide([mid.x * (S.ancaFuera || 1.05), mid.y + A * 0.01, mid.z - r[0] * (S.ancaAtras || 0.3)], [r[0] * (S.ancaAncho || 0.78), r[0] * 1.05, r[0] * (S.ancaLargo || 1.5)], { k: kT * 0.7, zona: "muslo", hueso: [[n[0] + nom, 0.55], ["pelvis", 0.45]], eje: eA.toArray(), arriba: [0, 0, -1] }));
      }
      add(F.cono(J[1], J[2], r[1] * (del ? 0.92 : 0.95), r[2], { k: A * 0.02, esc: [0.85, 1], arriba: [0, 0, 1], zona: del ? "antebrazo" : "pierna", hueso: n[1] + nom }));
      if (!del && S.pantorrilla !== false) add(F.elipsoide(J[1].clone().lerp(J[2], 0.3).add(new THREE.Vector3(0, 0, -r[1] * 0.35)), [r[1] * 0.62, r[1] * 1.3, r[1] * 0.75], { k: A * 0.02, zona: "pierna", hueso: n[1] + nom }));
      add(F.cono(J[2], J[3], r[2], r[3], { k: A * 0.012, zona: "pata", hueso: n[2] + nom }));
      if (S.articulaciones !== false) {
        if (del) {
          add(F.esfera(J[1].clone().add(new THREE.Vector3(0, r[1] * 0.2, -r[1] * 0.55)), r[1] * 0.5, { k: A * 0.03, zona: "brazo", hueso: n[1] + nom }));      // codo (olécranon)
          add(F.esfera(J[2].clone().add(new THREE.Vector3(0, r[2] * 0.15, r[2] * 0.2)), r[2] * 0.88, { k: A * 0.016, zona: "pata", hueso: n[2] + nom }));        // carpo
          add(F.elipsoide(J[1].clone().lerp(J[2], 0.28), [r[1] * 0.92, r[1] * 1.35, r[1] * 0.95], { k: A * 0.02, zona: "antebrazo", hueso: n[1] + nom, eje: J[2].clone().sub(J[1]).toArray(), arriba: [0, 0, 1] }));
        } else add(F.esfera(J[1].clone().add(new THREE.Vector3(0, 0, r[1] * 0.4)), r[1] * 0.55, { k: A * 0.03, zona: "pierna", hueso: [[n[0] + nom, 0.5], [n[1] + nom, 0.5]] }));   // rótula
        add(F.esfera(J[3], r[3] * 1.0, { k: A * 0.014, zona: "pata", hueso: [[n[2] + nom, 0.5], [n[3] + nom, 0.5]] }));                                           // menudillo
      }
      const pie = S.pie || "almohadilla", rp = r[4];
      if (pie === "casco" || pie === "pezuna2") {
        const d = J[4].clone().sub(J[3]);
        add(F.cono(J[3], J[4].clone().addScaledVector(d, -0.25), r[3], rp * 0.95, { k: A * 0.01, zona: "cuartilla", hueso: n[3] + nom }));
        const base = new THREE.Vector3(J[4].x, rp * 0.62, J[4].z - rp * 0.05);
        const pz = add(F.cono(J[3].clone().lerp(J[4], 0.55), base, rp * 0.85, rp * 1.08, { k: A * 0.006, esc: [1, 0.9], zona: "casco", hueso: n[3] + nom }));
        if (pie === "pezuna2") add(F.elipsoide([base.x, base.y - rp * 0.05, base.z + rp * 0.95], [rp * 0.1, rp * 0.9, rp * 0.6], { op: "s", k: rp * 0.15, zona: "casco" }));
        void pz;
      } else if (pie === "elefante") {
        add(F.cono(J[3], [J[4].x, rp * 0.9, J[4].z - rp * 0.25], r[3], rp * 1.05, { k: A * 0.02, zona: "pie", hueso: n[3] + nom }));
        for (let u = -1; u <= 1; u++) add(F.elipsoide([J[4].x + u * rp * 0.45, rp * 0.28, J[4].z + rp * 0.62 - Math.abs(u) * rp * 0.12], [rp * 0.22, rp * 0.18, rp * 0.16], { k: rp * 0.12, zona: "una", hueso: n[3] + nom }));
      } else {
        // pata de almohadilla (perro, gato, oso): metacarpo → dedos ovalados apoyados en el suelo
        add(F.cono(J[3], J[4], r[3], rp * 0.9, { k: A * 0.012, zona: "pata", hueso: n[3] + nom }));
        const largoP = S.pieLargo || 1;
        add(F.elipsoide([J[4].x, rp * 0.68, J[4].z + rp * 0.3 * largoP], [rp * 1.05, rp * 0.68, rp * 1.25 * largoP], { k: rp * 0.5, zona: "pata", hueso: n[3] + nom }));
        if (S.dedos !== false) for (let u = -1.5; u <= 1.5; u += 1) add(F.esfera([J[4].x + u * rp * 0.48, rp * 0.36, J[4].z + rp * (1.12 - Math.abs(u) * 0.18) * largoP], rp * 0.34, { k: rp * 0.28, zona: "dedo", hueso: n[3] + nom }));
      }
    };
    pata("DI", true, rD, patasJ.DI); pata("DD", true, rD, patasJ.DD); pata("TI", false, rT, patasJ.TI); pata("TD", false, rT, patasJ.TD);
    // cabeza (la especie la arma: F.cabeza o propia); la mandíbula va aparte (ctx.mandibula) como malla rígida
    ctx.mandibula = [];
    const cab = (typeof Hc.construir === "function" ? Hc.construir : F.cabeza)(ctx, Hc) || {};
    if (S.extras) S.extras(ctx);
    const det = (op.detalle === "bajo" ? 1.9 : 1) / Math.max(0.5, K.tema.detalle || 1);
    const cab0 = P.filter((p) => p.huesos && p.huesos[0][0] === "cabeza" && p.op === "u");
    // ---------- ojos: se asientan en la superficie de la cabeza y abren su cuenca antes de mallar
    const ojos = [], ojosDef = [];
    if (Hc.ojos) {
      const O = Hc.ojos;
      for (const l of [1, -1]) {
        const c0 = enCab(l * O.c[0] * 0.85, O.c[1], O.c[2] - 0.12);
        const dir = new THREE.Vector3(l * Math.sin((O.lado || 20) * G), Math.sin((O.arriba || 0) * G), Math.cos((O.lado || 20) * G));
        dir.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), ez));
        const sup = F.superficie(cab0, c0, dir, HL);
        const r = O.r * HL;
        const centro = sup.clone().addScaledVector(dir, -r * (O.hundir === undefined ? 0.62 : O.hundir));
        ojosDef.push({ l, dir, centro, r });
        P.push(F.esfera(centro, r * 1.04, { op: "s", k: r * 0.35, zona: "parpado" }));
      }
    }
    // ---------- orejas: la base se apoya en la superficie del cráneo
    const orejasDef = [];
    if (S.orejas && S.orejas.forma !== "ninguna") {
      const Or = S.orejas, cc = enCab(0, Or.pos[1] * 0.4, Or.pos[2]);
      for (const l of [1, -1]) {
        const obj = enCab(l * Or.pos[0], Or.pos[1], Or.pos[2]), d = obj.clone().sub(cc);
        const sup = F.superficie(cab0, cc, d, HL * 2);
        const base = sup.clone().addScaledVector(d.clone().normalize(), -(Or.hundir === undefined ? 0.3 : Or.hundir) * Or.ancho);
        if (Or.forma === "caida" && Or.fundida !== false) {
          // oreja caída fundida con la piel de la cabeza: nace sin hueco y cuelga pegada a la mejilla
          const lat = new THREE.Vector3(l, 0, 0), baja = ctx.ey.clone().multiplyScalar(-1).addScaledVector(ez, 0.12).normalize();
          const c = sup.clone().addScaledVector(baja, Or.largo * 0.42).addScaledVector(lat, Or.grosor * 0.9);
          P.push(F.elipsoide(c, [Or.grosor * 1.25, Or.largo * 0.52, Or.ancho * 0.5], { k: Or.grosor * 2.2, zona: "oreja", hueso: "cabeza", eje: ez.toArray(), arriba: baja.clone().negate().toArray(), sigma: HL * 0.02 }));
          P.push(F.elipsoide(sup.clone().addScaledVector(lat, Or.grosor * 0.4), [Or.grosor * 1.6, Or.ancho * 0.22, Or.ancho * 0.42], { k: Or.grosor * 2, zona: "oreja", hueso: "cabeza", eje: ez.toArray(), sigma: HL * 0.02 }));
          continue;
        }
        orejasDef.push({ l, base });
        if (Or.raiz !== false) P.push(F.elipsoide(sup.clone().addScaledVector(d.clone().normalize(), -Or.ancho * 0.08), [Or.ancho * 0.36, Or.ancho * 0.26, Or.ancho * 0.3], { k: Or.ancho * 0.3, zona: "craneo", hueso: "cabeza", sigma: HL * 0.02 }));
      }
    }
    // ---------- malla del cuerpo
    const nomH = new Map(lista.map((b, i) => [b.name, i]));
    const h = (S.celda || A / 70) * det;
    const pint0 = S.pintar ? S.pintar(ctx, K) : null;
    // paladar y labios: la cara inferior del hocico (solo visible con la boca abierta) toma el color de la boca
    const cBoca = F.tono(K, S.colorBoca || "#4a2226"), cLabio = F.tono(K, S.colorLabio || "#231b19");
    const cOr = S.orejas && S.orejas.color ? F.tono(K, S.orejas.color) : null;
    const pint = pint0 ? (i) => {
      const o = pint0(i);
      if (i.zona === "oreja" && cOr) o.c = [cOr.r, cOr.g, cOr.b];
      if (Hc.boca && (i.zona === "hocico" || i.zona === "labio" || i.zona === "mejilla")) {
        const v = new THREE.Vector3(i.x, i.y, i.z).sub(Hj), yh = v.dot(ctx.ey) / HL, zh = v.dot(ez) / HL;
        const n = new THREE.Vector3(i.nx, i.ny, i.nz), ny = n.dot(ctx.ey);
        const b = Hc.boca;
        if (zh > b.z0 - 0.04 && yh < b.y + 0.05) {
          const u = suave(-0.2, -0.75, ny) * suave(b.z0 - 0.04, b.z0 + 0.06, zh);
          const lab = suave(b.y + 0.02, b.y + 0.006, yh) * (1 - u) * suave(b.z1 - 0.05, b.z0 + 0.08, zh) * (S.labioOscuro === false ? 0 : 1);
          o.c = [mix(mix(o.c[0], cLabio.r, lab), cBoca.r, u), mix(mix(o.c[1], cLabio.g, lab), cBoca.g, u), mix(mix(o.c[2], cLabio.b, lab), cBoca.b, u)];
        }
      }
      return o;
    } : null;
    const claveGeo = op.claveGeo ? op.claveGeo + "|" + h + "|" + (K.tema.nombre || "") : null;
    let geo = claveGeo && F._cacheGeo.get(claveGeo);
    if (!geo) { geo = F.mallar(P, h, { huesos: nomH, pintar: pint }); if (claveGeo) F._cacheGeo.set(claveGeo, geo); }
    const mat = F.material(K, { patron: S.patron, rol: S.rol || "pelo", sheen: S.sheen });
    const malla = new THREE.SkinnedMesh(geo, mat);
    malla.castShadow = true; malla.receiveShadow = true; malla.frustumCulled = false;
    const arm = new THREE.Group(); arm.name = "esqueleto";
    arm.add(huesos.pelvis); arm.add(malla);
    arm.updateMatrixWorld(true);
    const esq = new THREE.Skeleton(lista);
    malla.bind(esq);
    // ---------- mandíbula (malla rígida fina hija del hueso: la boca abre sin estirar la piel)
    let mandMalla = null;
    if (ctx.mandibula.length) {
      const claveM = claveGeo ? claveGeo + "|mand" : null;
      let gm = claveM && F._cacheGeo.get(claveM);
      if (!gm) {
        gm = F.mallar(ctx.mandibula, Math.min(h * 0.6, HL / 55), { pintar: (i) => {
          const o = pint0 ? pint0(i) : { c: [0.6, 0.5, 0.4] };
          const ny = new THREE.Vector3(i.nx, i.ny, i.nz).dot(ctx.ey);
          if (i.zona === "boca") o.c = [cBoca.r, cBoca.g, cBoca.b];
          else if (ny > 0.35) { const u = suave(0.35, 0.7, ny); o.c = [mix(o.c[0], cLabio.r, u), mix(o.c[1], cLabio.g, u), mix(o.c[2], cLabio.b, u)]; }
          return o;
        } });
        gm.translate(-mJ.x, -mJ.y, -mJ.z);
        if (claveM) F._cacheGeo.set(claveM, gm);
      }
      mandMalla = new THREE.Mesh(gm, mat); mandMalla.castShadow = true; mandMalla.receiveShadow = true;
      huesos.mandibula.add(mandMalla);
    }
    // ---------- ojos (mallas)
    for (const d of ojosDef) {
      const O = Hc.ojos;
      const o = F.ojo(K, { r: d.r, iris: O.iris || "#5a3418", pupila: O.pupila || "redonda", tamIris: O.tamIris || 0.34, tamPupila: O.tamPupila || 0.13,
        esclera: O.esclera, parpado: O.parpado || (S.colorParpado || "#6a4a30"), borde: O.borde || "#1a120c", abre: O.abre || 58, baja: O.baja || 30, bajo: op.detalle === "bajo" });
      o.grupo.position.copy(d.centro).sub(Hj);
      o.grupo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.dir);
      huesos.cabeza.add(o.grupo);
      ojos.push(o);
    }
    // ---------- orejas (mallas)
    const orejas = [];
    for (const d of orejasDef) {
      const Or = S.orejas, l = d.l;
      const piv = new THREE.Object3D(); piv.position.copy(d.base).sub(Hj); huesos.cabeza.add(piv);
      const m = F.oreja(K, Object.assign({}, Or, { lado: l, color: Or.color || S.colorOreja, detalle: det }));
      const ori = new THREE.Object3D();
      ori.rotation.set((Or.rot[0] || 0) * G, l * (Or.rot[1] || 0) * G, -l * (Or.rot[2] || 0) * G, "YXZ");
      if (Or.desplazar) m.position.set(-l * Or.desplazar[0], Or.desplazar[1] || 0, Or.desplazar[2] || 0);
      ori.add(m); piv.add(ori);
      orejas.push({ piv, ori, lado: l, rest: ori.quaternion.clone(), malla: m });
    }
    // ---------- lengua y colmillos (dentro de la boca; asoman al abrirla)
    let lengua = null; const dientes = [];
    if (Hc.boca && S.lengua !== false) {
      const b = Hc.boca, y0 = b.y - 0.03;
      const piv = new THREE.Object3D(); piv.position.copy(enCab(0, y0, b.z0 + 0.06)).sub(mJ); huesos.mandibula.add(piv);
      const Lg = (Math.min(b.z1, 0.94) - b.z0) * HL * 0.78, Wg = b.ancho * HL * 0.42;
      const geo = F.mallar([F.cono([0, 0, 0], [0, -Lg * 0.05, Lg], Wg, Wg * 0.85, { esc: [1, 0.32], k: 0, zona: "l" }),
        F.elipsoide([0, Wg * 0.28, Lg * 0.5], [Wg * 0.06, Wg * 0.1, Lg * 0.42], { op: "s", k: Wg * 0.08 })], Wg / 7, { pintar: () => { const c = F.tono(K, S.lengua || "#d4707a"); return { c: [c.r, c.g, c.b] }; } });
      geo.deleteAttribute("aPat");
      const m = new THREE.Mesh(geo, K.mat("piel", "#ffffff", { vertexColors: true, roughness: 0.35 }));
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ez);
      piv.add(m); lengua = { piv, m, L: Lg };
    }
    if (Hc.boca && S.dientes) {
      const b = Hc.boca, rD0 = HL * (S.dientes.r || 0.022), Ld = HL * (S.dientes.largo || 0.09);
      const mD = K.mat("ceramica", F.tono(K, S.dientes.color || "#efe6d2"));
      for (const [hueso, sg, dz] of [["cabeza", -1, 0.86], ["mandibula", 1, 0.8]]) for (const l of [1, -1]) {
        const g = new THREE.ConeGeometry(rD0, Ld, 8); g.translate(0, Ld / 2, 0);
        const m = new THREE.Mesh(g, mD);
        const p = enCab(l * b.ancho * 0.62, b.y - sg * (b.alto * 1.5 + 0.012), dz * (b.z1 - b.z0) + b.z0 - 0.02);
        m.position.copy(p).sub(hueso === "cabeza" ? Hj : mJ);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ey.clone().multiplyScalar(sg).addScaledVector(ez, 0.12).normalize());
        huesos[hueso].add(m); dientes.push(m);
      }
    }
    const grupo = new THREE.Group(); grupo.name = S.nombre || "animal";
    grupo.add(arm);
    // ---------- rig para el motor común
    const rig = {
      tipo: "cuadrupedo", S, A, grupo, arm, huesos, malla, esqueleto: esq, ojos, orejas, prims: P, ctx, cab, lengua, dientes,
      columna: ["pelvis", "lomo", "torax", "cruz"], cuello: cuelloJ.slice(0, nc).map((_, i) => "cuello" + i), cola: colaJ.slice(0, ncola).map((_, i) => "cola" + i),
      patas: [
        { nom: "TI", del: false, huesos: NOMP.tras.map((n) => n + "TI"), J: patasJ.TI, largos: cT.largos, rPie: rT[4], flex: 1, ang: pt.ang },
        { nom: "DI", del: true, huesos: NOMP.del.map((n) => n + "DI"), J: patasJ.DI, largos: cD.largos, rPie: rD[4], flex: -1, ang: pd.ang },
        { nom: "TD", del: false, huesos: NOMP.tras.map((n) => n + "TD"), J: patasJ.TD, largos: cT.largos, rPie: rT[4], flex: 1, ang: pt.ang },
        { nom: "DD", del: true, huesos: NOMP.del.map((n) => n + "DD"), J: patasJ.DD, largos: cD.largos, rPie: rD[4], flex: -1, ang: pd.ang },
      ],
      altoCadera: yH, altoHombro: yS, Hj, ez, ey, enCab, HL,
      aplicarExtra: S.aplicarExtra ? (e, t) => S.aplicarExtra(e, t, huesos) : null, extraReposo: S.extraReposo || null,
      pivote: new THREE.Vector3(0, mix(yH, yS, 0.5), (zS + zH) / 2),
      medidas: null,
    };
    // medidas reales (caja en reposo)
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    rig.medidas = { alzada: A, alto: +bb.max.y.toFixed(3), largo: +(bb.max.z - bb.min.z).toFixed(3), ancho: +(bb.max.x - bb.min.x).toFixed(3),
      cruz: A, cadera: yH, ojos: ojos.length ? +(ojos[0].grupo.getWorldPosition(new THREE.Vector3()).y).toFixed(3) : null,
      peso: S.peso || null, frente: +bb.max.z.toFixed(3), cola: +bb.min.z.toFixed(3) };
    void orejaPos; void cab;
    return F.animal(K, rig, op);
  };
  F._cacheGeo = new Map();

  // ------------------------------------------------------------------ cabeza genérica (hocico, cráneo, mandíbula)
  // Hc (fracciones del largo de cabeza HL, marco de la cabeza: z al hocico, y arriba): craneo {c, r}, frente {c, r}
  // (stop), hocico {a, b, ra, rb, esc}, mandibula {eje: [y, z] de la articulación, a, b, ra, rb, esc}, mejillas
  // {c, r}, nariz {c, r}, boca {y, z0, z1, ancho, alto} (hendidura), cejas {c, r}, extras(ctx, enCab).
  F.cabeza = function (ctx, Hc) {
    const { add, enCab, ez, A } = ctx, HL = ctx.HL;
    const V = (a) => enCab(a[0], a[1], a[2]);
    const R = (r) => r.map((x) => x * HL);
    const kh = HL * (Hc.mezcla || 0.12);
    const ejeC = ez.toArray(), arr0 = ctx.ey.toArray();
    const c = Hc.craneo;
    add(F.elipsoide(V(c.c), R(c.r), { k: kh, zona: "craneo", hueso: "cabeza", eje: ejeC, arriba: arr0 }));
    if (Hc.frente) add(F.elipsoide(V(Hc.frente.c), R(Hc.frente.r), { k: kh, zona: "frente", hueso: "cabeza", eje: ejeC, arriba: arr0 }));
    const ho = Hc.hocico;
    add(F.cono(V(ho.a), V(ho.b), ho.ra * HL, ho.rb * HL, { k: kh * 0.8, esc: ho.esc || [1, 1], arriba: arr0, zona: "hocico", hueso: "cabeza" }));
    if (Hc.mejillas) for (const l of [1, -1]) { const m = Hc.mejillas; add(F.elipsoide(V([l * m.c[0], m.c[1], m.c[2]]), R(m.r), { k: kh * 0.8, zona: "mejilla", hueso: "cabeza", eje: ejeC, arriba: arr0 })); }
    if (Hc.cejas) for (const l of [1, -1]) { const m = Hc.cejas; add(F.elipsoide(V([l * m.c[0], m.c[1], m.c[2]]), R(m.r), { k: kh * 0.6, zona: "frente", hueso: "cabeza", eje: ejeC, arriba: arr0 })); }
    const md = Hc.mandibula;
    if (md) {
      const J = ctx.mandibula;
      J.push(F.cono(V(md.a), V(md.b), md.ra * HL, md.rb * HL, { k: 0, esc: md.esc || [1, 0.7], arriba: arr0, zona: "mandibula" }));
      J.push(F.elipsoide(V([0, md.b[1] - md.rb * 0.15, md.b[2] - md.rb * 0.4]), [md.rb * HL * 1.05 * (md.esc ? md.esc[0] : 1), md.rb * HL * 0.85, md.rb * HL * 1.1], { k: HL * 0.03, zona: "mandibula", eje: ejeC, arriba: arr0 }));
      if (Hc.boca) {   // canal de la boca sobre la mandíbula (lengua y encías al abrir)
        const b = Hc.boca;
        J.push(F.cono(V([0, md.a[1] + md.ra * (md.esc ? md.esc[1] : 0.7) * 1.05, md.a[2] + 0.08]), V([0, md.b[1] + md.rb * (md.esc ? md.esc[1] : 0.7) * 1.1, md.b[2] - md.rb * 0.6]), md.ra * HL * 0.55, md.rb * HL * 0.5, { op: "s", k: HL * 0.02, esc: [1, 0.55], arriba: arr0, zona: "boca" }));
        void b;
      }
    }
    if (Hc.labios) for (const l of [1, -1]) { const m = Hc.labios; add(F.elipsoide(V([l * m.c[0], m.c[1], m.c[2]]), R(m.r), { k: kh * 0.5, zona: "labio", hueso: "cabeza", eje: ejeC, arriba: arr0 })); }
    if (Hc.nariz) add(F.elipsoide(V(Hc.nariz.c), R(Hc.nariz.r), { k: HL * 0.03, zona: "nariz", hueso: "cabeza", eje: ejeC, arriba: arr0 }));
    if (Hc.extras) Hc.extras(ctx, enCab);
    void A;
    return {};
  };

  // ------------------------------------------------------------------ pelaje genérico por zonas (pinta vértices)
  // def: {base, vientre, vientreFuerza (0…1), dorso (manto/silla), dorsoBajo (fracción de alzada donde empieza),
  //   patas (color de la pata baja), patasAlto (fracción de alzada), calcetines (blanco), calcetinesAlto, pecho
  //   (babero), hocico, cara (máscara), orejas, puntaCola, nariz, boca, casco/unas, almohadilla, ruido (0…0.15),
  //   manchas: {color, escala, umbral} (parches grandes pintados por vértice), mascara: fn(info) → 0…1 donde va el
  //   patrón del material, raya: fn(info) → coordenada de rayas, extra: fn(info, c) (retoque final)}
  F.pelaje = function (ctx, K, def) {
    const A = ctx.A, T = (c) => (c ? F.tono(K, c) : null);
    const c = {};
    for (const k of ["base", "vientre", "dorso", "patas", "calcetines", "pecho", "hocico", "cara", "orejas", "puntaCola", "nariz", "boca", "casco", "almohadilla", "cuello", "cabeza", "lomoClaro"]) c[k] = T(def[k]);
    c.nariz = c.nariz || T("#1c1715"); c.boca = c.boca || T("#5a2a2a"); c.casco = c.casco || T("#2a2420"); c.almohadilla = c.almohadilla || T("#2a2220");
    const man = def.manchas ? Object.assign({ escala: 6, umbral: 0.55, color: "#1a1714", semilla: 3 }, def.manchas) : null;
    const cMan = man ? T(man.color) : null;
    const ruido = def.ruido === undefined ? 0.05 : def.ruido;
    const zP = ctx.zS, zT = ctx.zH;
    const PATA = new Set(["brazo", "antebrazo", "pata", "dedo", "pierna", "muslo", "cuartilla", "pie", "una", "casco"]);
    const CAB = new Set(["craneo", "frente", "hocico", "mejilla", "mandibula", "nariz", "boca"]);
    const out = new THREE.Color();
    return (i) => {
      const z = i.zona;
      out.copy(c.base);
      const yN = i.y / A;
      if (c.cuello && (z === "cuello")) out.copy(c.cuello);
      if (c.cabeza && CAB.has(z)) out.copy(c.cabeza);
      // contrasombreado: vientre, garganta y cara interna de las patas más claros (solo posición y normal: sin saltos)
      const bajoPecho = suave(ctx.yS * 0.95, ctx.yS * 0.55, i.y);
      if (c.vientre) {
        const fv = def.vientreFuerza === undefined ? 1 : def.vientreFuerza;
        let u = suave(0.05, -0.75, i.ny) * suave(ctx.yS / A * 1.05 * A, ctx.yS * 0.55, i.y);
        const cuelloG = suave(0.1, -0.7, i.ny) * suave(ctx.zS - 0.05 * A, ctx.zS + 0.25 * A, i.z) * suave(ctx.yS * 0.9, ctx.yS * 1.1, i.y);
        const interior = bajoPecho * suave(0.3, 0.85, -Math.sign(i.x) * i.nx) * 0.6;
        u = Math.max(u, cuelloG * 0.85, interior);
        out.lerp(c.vientre, clamp(u * fv, 0, 1));
      }
      if (c.dorso) {
        const lim = (def.dorsoBajo === undefined ? 0.72 : def.dorsoBajo) * A;
        const u = suave(lim - 0.04 * A, lim + 0.05 * A, i.y) * (z === "cola" ? 1 : suave(zT - 0.15 * A, zT + 0.05 * A, i.z) * suave(zP + 0.2 * A, zP - 0.05 * A, i.z));
        out.lerp(c.dorso, clamp(u, 0, 1));
      }
      if (c.patas) out.lerp(c.patas, suave((def.patasAlto || 0.45) * A + 0.04 * A, (def.patasAlto || 0.45) * A - 0.04 * A, i.y));
      if (c.calcetines) out.lerp(c.calcetines, suave((def.calcetinesAlto || 0.12) * A + 0.02 * A, (def.calcetinesAlto || 0.12) * A - 0.02 * A, i.y));
      if (c.pecho) out.lerp(c.pecho, suave(0.15, 0.65, i.nz) * suave(ctx.yS * 1.3, ctx.yS * 1.0, i.y) * suave(ctx.zS - 0.12 * A, ctx.zS + 0.02 * A, i.z) * suave(0.22 * A, 0.1 * A, Math.abs(i.x)));
      if (c.hocico && (z === "hocico" || z === "mandibula" || z === "nariz" || z === "boca")) out.lerp(c.hocico, 0.9);
      if (c.cara && CAB.has(z)) out.lerp(c.cara, def.caraFuerza === undefined ? 0.85 : def.caraFuerza);
      if (man) {
        const n = 0.5 + 0.5 * (0.6 * ruido3(i.x * man.escala, i.y * man.escala, i.z * man.escala, man.semilla) + 0.4 * ruido3(i.x * man.escala * 2.3, i.y * man.escala * 2.3, i.z * man.escala * 2.3, man.semilla + 1));
        if (!man.zonas || man.zonas.includes(z)) out.lerp(cMan, suave(man.umbral - 0.02, man.umbral + 0.02, n));
      }
      if (c.puntaCola && z === "cola") out.lerp(c.puntaCola, suave(0.55, 0.85, (ctx.colaJ[0].z - i.z) / Math.max(1e-3, ctx.colaJ[0].z - ctx.colaJ[ctx.colaJ.length - 1].z)));
      if (z === "nariz") out.copy(c.nariz);
      if (z === "boca") out.copy(c.boca);
      if (z === "casco" || z === "una") out.copy(c.casco);
      if (z === "dedo" && i.y < A * 0.012) out.lerp(c.almohadilla, 0.8);
      if (ruido) { const r = 1 + ruido * ruido3(i.x * 40, i.y * 40, i.z * 40, 5); out.multiplyScalar(r); }
      if (def.extra) def.extra(i, out);
      const m = def.mascara ? def.mascara(i) : 0;
      return { c: [out.r, out.g, out.b], m, s: def.raya ? def.raya(i) : i.z };
    };
  };

  // ------------------------------------------------------------------ cabeza felina (gato, león, tigre, leopardo…)
  // o: {hocico (largo relativo, 1), ancho (1), ojo (radio), iris, pupila, color, grande (felino grande: hocico más
  // largo, nariz ancha, ojos más pequeños)}
  F.cabezaFelina = function (HL, o) {
    o = Object.assign({ hocico: 1, ancho: 1, ojo: 0.1, iris: "#a7b13c", pupila: "vertical", color: "#c98a46", grande: false, fluffy: 1 }, o || {});
    const an = o.ancho, gr = o.grande ? 1 : 0;
    if (gr) {
      // felino grande (medido sobre fotos de león y tigre): puente nasal largo y ancho de la frente a una trufa
      // ancha; hocico profundo con almohadillas de bigotes marcadas; ojos almendrados bajo cejas gruesas
      return {
        largo: HL, pitch: 12,
        craneo: { c: [0, 0.16, 0.36], r: [0.34 * an, 0.3, 0.38] },
        frente: { c: [0, 0.2, 0.62], r: [0.17 * an, 0.12, 0.3] },
        hocico: { a: [0, 0.07, 0.56], b: [0, 0.02, 0.92], ra: 0.19 * an, rb: 0.16 * an, esc: [1.08, 1.0] },
        labios: { c: [0.095 * an, -0.06, 0.84], r: [0.11 * an, 0.1, 0.13] },
        mejillas: { c: [0.25 * an, -0.02, 0.48], r: [0.15 * an * o.fluffy, 0.16 * o.fluffy, 0.2] },
        mandibula: { eje: [-0.1, 0.36], a: [0, -0.1, 0.5], b: [0, -0.15, 0.8], ra: 0.12, rb: 0.075, esc: [1, 0.62] },
        nariz: { c: [0, 0.08, 1.07], r: [0.1 * an, 0.065, 0.06] },
        boca: { y: -0.12, z0: 0.62, z1: 1.0, ancho: 0.11, alto: 0.01 },
        cejas: { c: [0.15 * an, 0.25, 0.6], r: [0.1, 0.055, 0.1] },
        ojos: { c: [0.17 * an, 0.17, 0.64], r: o.ojo, lado: 18, arriba: 2, iris: o.iris, pupila: o.pupila, tamIris: 0.4, tamPupila: 0.12,
          esclera: "#3a3424", parpado: o.color, borde: "#1a1514", hundir: 0.7, abre: 30, baja: 14 },
      };
    }
    const zm = 0.64;
    return {
      largo: HL, pitch: 6,
      craneo: { c: [0, 0.15, 0.4], r: [0.37 * an, 0.33, 0.42] },
      frente: { c: [0, 0.22, 0.64], r: [0.2 * an, 0.13, 0.15] },
      hocico: { a: [0, 0.03, zm], b: [0, 0.0, 0.86], ra: 0.15 * an, rb: 0.1 * an, esc: [1.12, 0.9] },
      labios: { c: [0.075 * an, -0.06, 0.82], r: [0.08 * an, 0.07, 0.075] },
      mejillas: { c: [0.24 * an, -0.04, 0.5], r: [0.16 * an * o.fluffy, 0.15 * o.fluffy, 0.18] },
      mandibula: { eje: [-0.1, 0.36], a: [0, -0.1, 0.5], b: [0, -0.13, 0.78], ra: 0.1, rb: 0.055, esc: [1, 0.6] },
      nariz: { c: [0, 0.04, 0.91], r: [0.05, 0.035, 0.035] },
      boca: { y: -0.11, z0: zm + 0.04, z1: 1.0, ancho: 0.09, alto: 0.01 },
      cejas: { c: [0.13 * an, 0.25, 0.66], r: [0.08, 0.04, 0.07] },
      ojos: { c: [0.18 * an, 0.17, 0.68], r: o.ojo, lado: 16, arriba: 4, iris: o.iris, pupila: o.pupila, tamIris: 0.42, tamPupila: 0.15,
        esclera: "#3a3424", parpado: o.color, borde: "#1a1514", hundir: 0.68, abre: 38, baja: 18 },
    };
  };

  // ------------------------------------------------------------------ cabeza canina (lobo, zorro…; perro.js usa la suya)
  F.cabezaCanina = function (HL, o) {
    o = Object.assign({ hoc: 0.5, an: 1, pr: 1, color: "#8a8580", ojo: 0.05, iris: "#b88a2a", pitch: 10 }, o || {});
    const hoc = o.hoc, an = o.an, pr = o.pr, c1 = 1 - hoc;
    return {
      largo: HL, pitch: o.pitch,
      craneo: { c: [0, 0.11, c1 * 0.52], r: [0.25 * an, 0.22, c1 * 0.56 + 0.02] },
      frente: { c: [0, 0.1, c1 * 0.93], r: [0.16 * an, 0.12, 0.1] },
      hocico: { a: [0, 0.03, c1 - 0.03], b: [0, 0.0, 0.955], ra: 0.15 * pr, rb: 0.09 * pr, esc: [an * 0.92, 1.06] },
      mejillas: { c: [0.15 * an, -0.02, c1 * 0.78], r: [0.11 * an, 0.11, 0.12] },
      mandibula: { eje: [-0.06, c1 * 0.5], a: [0, -0.08, c1 * 0.55], b: [0, -0.12, 0.9], ra: 0.1 * pr, rb: 0.062 * pr, esc: [an * 0.95, 0.66] },
      nariz: { c: [0, 0.045 * pr, 0.975], r: [0.07 * pr, 0.055 * pr, 0.05] },
      boca: { y: -0.075 * pr, z0: c1 + 0.02, z1: 1.06, ancho: 0.16 * an * pr, alto: 0.011 },
      cejas: { c: [0.1 * an, 0.17, c1 * 0.95], r: [0.07, 0.045, 0.06] },
      labios: { c: [0.08 * an * pr, -0.05 * pr, 0.8], r: [0.05 * pr, 0.05 * pr, 0.13] },
      ojos: { c: [0.14 * an, 0.13, c1 - 0.04], r: o.ojo, lado: 30, arriba: 4, iris: o.iris, tamIris: 0.36, tamPupila: 0.12, parpado: o.color, hundir: 0.6, abre: 42, baja: 20 },
    };
  };

  // ------------------------------------------------------------------ cabeza de herbívoro (caballo, vaca, oveja, cabra,
  // ciervo, jirafa, cebra…): cara larga, mejillas (carrillos) marcadas, morro blando con ollares, ojos laterales.
  // o: {craneo (ancho relativo), hocico (alto relativo), morro (tamaño del morro), carrillo, ojo, lado (°), iris,
  //     pupila, color, pitch (° la cabeza cuelga), anchoMorro}
  F.cabezaHerbivora = function (HL, o) {
    o = Object.assign({ craneo: 1, hocico: 1, morro: 1, carrillo: 1, ojo: 0.045, lado: 60, iris: "#2a1a10", pupila: "horizontal", color: "#7a5a3a", pitch: 50, anchoMorro: 1, frente: 1 }, o || {});
    const c = o.craneo, h = o.hocico, m = o.morro, k = o.carrillo, am = o.anchoMorro;
    return {
      largo: HL, pitch: o.pitch, mezcla: 0.1,
      craneo: { c: [0, 0.06, 0.2], r: [0.2 * c, 0.19 * c, 0.24] },
      frente: { c: [0, 0.12, 0.36], r: [0.17 * c * o.frente, 0.1, 0.16] },
      mejillas: { c: [0.11 * c, -0.1, 0.25], r: [0.08 * k, 0.16 * k, 0.15 * k] },
      hocico: { a: [0, 0.04, 0.36], b: [0, 0.0, 0.86], ra: 0.15 * h, rb: 0.1 * h * am, esc: [0.82 * am, 1.12] },
      labios: { c: [0.035 * am, -0.07 * m, 0.87], r: [0.075 * m * am, 0.085 * m, 0.1 * m] },
      nariz: { c: [0, -0.01, 0.93], r: [0.09 * m * am, 0.08 * m, 0.06 * m] },
      mandibula: { eje: [-0.06, 0.3], a: [0, -0.15, 0.42], b: [0, -0.14 * m, 0.86], ra: 0.075, rb: 0.06 * m, esc: [1, 0.8] },
      boca: { y: -0.11 * m, z0: 0.7, z1: 1.0, ancho: 0.07 * am, alto: 0.01 },
      ojos: { c: [0.16 * c, 0.12, 0.34], r: o.ojo, lado: o.lado, arriba: 8, iris: o.iris, pupila: o.pupila, tamIris: 0.4, tamPupila: 0.14, esclera: "#2a1d14", parpado: o.color, borde: "#1a1410", hundir: 0.5, abre: 48, baja: 22 },
      extras: (ctx, enCab) => {     // ollares (fosas nasales)
        for (const l of [1, -1]) ctx.add(F.elipsoide(enCab(l * 0.055 * m * am, 0.0, 0.98), [0.022 * m * HL, 0.032 * m * HL, 0.03 * HL], { op: "s", k: HL * 0.012, zona: "ollar" }));
        if (o.extras) o.extras(ctx, enCab);
      },
    };
  };

  // ------------------------------------------------------------------ motor común: estado → huesos
  F.animal = function (K, R, op) {
    op = op || {};
    const H = R.huesos, grupo = R.grupo;
    const S = R.S || {};
    const semilla = op.semilla === undefined ? 7 : op.semilla;
    const peso = S.pesoMov || 1;                 // 1 = normal; > 1 más pesado (menos bote, transiciones lentas)
    const Lh = R.altoCadera;
    const nCol = R.columna.length, nCue = R.cuello.length, nCola = R.cola.length;
    // pies en reposo (locales)
    const pieRest = R.patas.map((p) => { const j = p.J[4]; return [j.x, p.rPie, j.z]; });
    const reposo = () => ({
      cx: 0, cy: 0, cz: 0, cp: 0, cyw: 0, cr: 0,
      col: new Array(nCol).fill(0), lat: new Array(nCol).fill(0),
      cue: [0, 0, 0], cab: [0, 0, 0], boca: 0, lengua: 0,
      orejas: [0, 0, 0], cola: [0, 0, 0, 0], esc: [0, 0], ojos: 1,
      patas: R.patas.map((p, i) => [pieRest[i][0], pieRest[i][1], pieRest[i][2], p.ang[2], p.ang[3]]),
      extra: R.extraReposo ? R.extraReposo() : {},
    });
    const api = { grupo, rig: R, huesos: H, medidas: R.medidas, partes: { malla: R.malla, ojos: R.ojos, orejas: R.orejas, esqueleto: R.esqueleto } };
    // ANIMABLES (capas sobre la acción en curso)
    Object.assign(api, { cola: null, orejas: null, boca: null, ojos: null, lengua: null, ladeo: 0, respiracion: 1 });
    // ---------- poses estáticas (funciones del rig)
    const poses = {};
    api.poses = poses;
    poses.boca_abierta = (t) => { const e = poses.pie(t); e.boca = 1; e.cab[0] -= 10; e.cue[0] += 8; e.orejas = [0, 0.6, 0]; e.ojos = 0.7; return e; };
    poses.pie = (t) => { const e = reposo(); t = t || 0; e.cy = -0.004 * Lh * (0.5 + 0.5 * Math.sin(t * 1.6)); e.cue[0] = 1.5 * Math.sin(t * 0.7); e.cola[2] = 4 * Math.sin(t * 0.9); return e; };
    // rotación del cuerpo (pitch con signo + = nariz abajo) alrededor de un punto
    const rotarAlrededor = (e, piv, pitchDeg) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitchDeg * G, 0, 0));
      const p0 = H.pelvis.userData.rest.clone(), d = p0.clone().sub(piv).applyQuaternion(q).add(piv).sub(p0);
      e.cx += d.x; e.cy += d.y; e.cz += d.z; e.cp += pitchDeg;
    };
    const posRest = (nom) => H[nom].userData.rest.clone();
    const transf = (e, punto) => {       // punto en reposo → posición tras desplazar/rotar el cuerpo (sin columna)
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(e.cp * G, e.cyw * G, e.cr * G, "YXZ"));
      const p0 = H.pelvis.userData.rest;
      return punto.clone().sub(p0).applyQuaternion(q).add(p0).add(new THREE.Vector3(e.cx, e.cy, e.cz));
    };
    api.transf = transf;
    const largoPata = (p) => p.largos[0] + p.largos[1];
    if (R.tipo === "cuadrupedo") {
      const pD = R.patas[1], pT = R.patas[0];
      const altoDel = pD.J[0].y;
      poses.sentado = (t) => {
        const e = reposo(); t = t || 0;
        // gira el cuerpo nariz arriba sobre el isquion (apoyo de las nalgas) hasta que el hombro quede a la altura
        // de la pata delantera estirada; el isquion queda apoyado en el suelo
        const Ca = R.ctx.T.cadera;
        const isq = new THREE.Vector3(0, R.ctx.grupaY - Ca.prof * 0.92, R.ctx.zH - Ca.largo * 0.32);
        const apoyo = R.A * 0.03;
        let lo = 5, hi = 80, beta = 40;
        const prueba = (b) => { const x = reposo(); rotarAlrededor(x, isq, -b); x.cy += apoyo - isq.y; return x; };
        for (let it = 0; it < 18; it++) {
          beta = (lo + hi) / 2;
          const hom = transf(prueba(beta), posRest("humeroDI"));
          if (hom.y > altoDel * (S.sentadoAlto || 0.97)) hi = beta; else lo = beta;
        }
        Object.assign(e, prueba(beta));
        const cad = posRest("femurTI").setX(0);
        const hom = transf(e, posRest("humeroDI")), cadW = transf(e, cad);
        e.patas[1] = [pieRest[1][0], pD.rPie, hom.z + R.A * 0.03, pD.ang[2], pD.ang[3]];
        e.patas[3] = [pieRest[3][0], pD.rPie, hom.z + R.A * 0.03, pD.ang[2], pD.ang[3]];
        const Lm = pT.largos[2] + pT.largos[3];
        for (const i of [0, 2]) e.patas[i] = [pieRest[i][0] * 1.2, pT.rPie, cadW.z + largoPata(pT) * 0.08 + Lm, 88, 88];
        e.cue[0] = beta * -0.35 - 4; e.cab[0] = beta * 0.9;
        e.cola = [-35, 6, 25, 0];
        e.cy -= 0; e.cue[1] = 3 * Math.sin(t * 0.5);
        return e;
      };
      poses.echado = (t) => {
        const e = reposo(); t = t || 0;
        const fondo = R.ctx.T.pecho.prof, pecho = R.A - (R.ctx.T.cruz || 0.03 * R.A) - fondo;
        e.cy = -(pecho - R.A * 0.025) - 0.004 * Lh * Math.sin(t * 1.3);
        e.cr = 4; e.cp = -1;
        const hom = transf(e, posRest("humeroDI"));
        const Lm = pD.largos[2] + pD.largos[3];
        for (const i of [1, 3]) e.patas[i] = [pieRest[i][0] * 1.05, pD.rPie * 0.9, hom.z + pD.largos[1] * 0.82 + Lm, 90, 90];
        const cad = transf(e, posRest("femurTI"));
        const LmT = pT.largos[2] + pT.largos[3];
        for (const i of [0, 2]) e.patas[i] = [pieRest[i][0] * 1.6 + Math.sign(pieRest[i][0]) * R.ctx.T.cadera.ancho * 0.3, pT.rPie * 0.9, cad.z + largoPata(pT) * 0.1 + LmT * 0.9, 90, 90];
        e.cue[0] = -12; e.cab[0] = 14; e.cola = [-30, 4, 40, 0];
        return e;
      };
      poses.estirarse = () => {
        const e = reposo();
        const hom0 = posRest("humeroDI");
        e.cp = 16; e.cy = -R.A * 0.06; e.cz = -R.A * 0.06;
        const hom = transf(e, hom0);
        const Lm = pD.largos[2] + pD.largos[3];
        for (const i of [1, 3]) e.patas[i] = [pieRest[i][0], pD.rPie, hom.z + pD.largos[1] * 0.9 + Lm * 0.9, 88, 88];
        e.cue[0] = -14; e.cab[0] = -4; e.cola = [40, -6, 0, 0]; e.col = e.col.map((_, i) => (i < 2 ? -4 : 6));
        return e;
      };
      poses.arquear = () => {
        const e = reposo();
        e.cy = R.A * 0.08; e.col = [-18, 16, 14, -10].slice(0, nCol);
        for (const i of [0, 2]) e.patas[i][2] += R.A * 0.1;
        for (const i of [1, 3]) e.patas[i][2] -= R.A * 0.1;
        e.cue[0] = 18; e.cab[0] = -12; e.cola = [80, -10, 0, 0]; e.orejas = [-1, 1, 0];
        return e;
      };
      poses.ovillado = (t) => {
        const e = poses.echado(t);
        e.lat = [18, 22, 22, 14].slice(0, nCol); e.cr = 14;
        e.cue = [22, 40, 10]; e.cab = [10, 35, 20];
        e.cola = [-40, 2, 110, 0]; e.ojos = 0.02;
        return e;
      };
      poses.lamerse = (t) => {
        const e = poses.sentado(t); t = t || 0;
        const hom = transf(e, posRest("humeroDI"));
        e.patas[1] = [pieRest[1][0] * 0.4, hom.y - pD.largos[0] * 0.2, hom.z + pD.largos[1] * 0.7, 40, 70];
        e.cue[0] = 18; e.cab = [24, -18, -14]; e.boca = 0.18 + 0.1 * Math.max(0, Math.sin(t * 9)); e.lengua = 0.35;
        return e;
      };
    }
    // ---------- andar en el sitio (cinta)
    const andarDe = (nombre) => Object.assign({}, F.ANDARES[nombre] || F.ANDARES.caminar, (S.andares || {})[nombre] || {});
    api.andarDe = andarDe;
    const velocidadDe = (nombre) => { const a = andarDe(nombre); return a.v || Math.sqrt(a.Fr * 9.81 * Lh); };
    api.velocidadDe = velocidadDe;
    // ángulos de pata en vuelo (s = 0…1 de la fase de vuelo)
    const angVuelo = (p, al0, af0, s, a) => {
      const b = Math.sin(Math.PI * s);
      if (p.del) return [al0 - (a.galope ? 80 : 70) * b * (S.plegarDel || 1), af0 - 35 * b];
      return [al0 - (a.galope ? 50 : 30) * b * (S.plegarTras || 1), af0 - 30 * b];
    };
    const cicloCuerpo = (e, fase, a, k) => {
      // bote vertical, cabeceo, balanceo y flexión de columna (k = 0…1 intensidad por velocidad)
      const A0 = a.bote * Lh * k / Math.sqrt(peso);
      if (a.galope) {
        e.cy += A0 * Math.cos(2 * Math.PI * (fase - 0.15));
        e.cp += a.cabeceo * k * Math.sin(2 * Math.PI * (fase - 0.05));
        const fl = (a.flex || 0) * k * (S.flexColumna || 1) * Math.cos(2 * Math.PI * (fase + 0.05));
        e.col = e.col.map((x, i) => x + (i === 1 || i === 2 ? -fl * 0.6 : fl * 0.5));
        e.cue[0] += -a.cabeceo * 0.9 * k * Math.sin(2 * Math.PI * (fase - 0.05));
      } else {
        e.cy += -A0 * Math.cos(4 * Math.PI * (fase - 0.06));
        e.cp += a.cabeceo * 0.5 * k * Math.sin(4 * Math.PI * fase);
        e.cr += 1.4 * k * Math.sin(2 * Math.PI * fase) / peso;
        e.cue[0] += (S.cabeceoCuello || 1.5) * a.cabeceo * k * Math.sin(4 * Math.PI * fase + 1.2);
        e.lat = e.lat.map((x, i) => x + 1.2 * k * Math.sin(2 * Math.PI * fase + i * 0.5));
      }
      e.cola[2] += (a.galope ? 6 : 10) * k * Math.sin(2 * Math.PI * fase + 0.8);
      e.cola[0] += a.galope ? 18 * k : 0;
      if (a.agachar) { e.cy -= a.agachar * Lh * k; e.cue[0] += 18 * k; e.cab[0] -= 14 * k; e.cola[0] -= 12 * k; }
    };
    poses.ciclo = (nombre, fase, k) => {
      const a = andarDe(nombre), e = reposo(); k = k === undefined ? 1 : k;
      const Sz = a.zancada * Lh * k;
      R.patas.forEach((p, i) => {
        const u = fract(fase + a.fases[i]);
        let z, y = 0, al = p.ang[2], af = p.ang[3];
        if (u < a.duty) { const s = u / a.duty; z = Sz * a.duty * (0.5 - s); }
        else {
          const s = (u - a.duty) / (1 - a.duty), es = s * s * (3 - 2 * s);
          z = Sz * a.duty * (-0.5 + es); y = a.alzar * Lh * k * Math.pow(Math.sin(Math.PI * s), 0.85);
          [al, af] = angVuelo(p, al, af, s, a);
        }
        e.patas[i] = [pieRest[i][0], pieRest[i][1] + y, pieRest[i][2] + z, al, af];
      });
      cicloCuerpo(e, fase, a, k);
      return e;
    };
    for (const n of Object.keys(F.ANDARES)) poses[n] = (fase) => poses.ciclo(n, fase || 0, 1);
    // ---------- línea de tiempo de acciones (encadenadas en orden cronológico)
    const acciones = [];
    let fijo = null;            // pose fija de posar()
    let estado0 = { x: null, z: null, yaw: null };
    const grupoEn = (t) => {
      for (let i = acciones.length - 1; i >= 0; i--) {
        const a = acciones[i];
        if (a.grupo && t >= a.t0) return a.grupo(t);
        if (a.grupo && i === 0 && t < a.t0) return a.grupo(a.t0);
      }
      const r = acciones.find((a) => a.grupo);
      if (r) return r.grupo(r.t0);
      return null;
    };
    const base = (t) => {
      if (!acciones.length) return fijo ? fijo(t) : poses.pie(t);
      let k = -1;
      for (let i = 0; i < acciones.length; i++) if (acciones[i].t0 <= t) k = i;
      if (k < 0) return acciones[0].previo ? acciones[0].previo(t) : (fijo ? fijo(t) : poses.pie(t));
      const a = acciones[k];
      let e = a.eval(t);
      const tr = a.trans === undefined ? 0.35 : a.trans;
      if (tr > 0 && t < a.t0 + tr) {
        if (!a._ini) a._ini = k > 0 ? evalSin(k - 1, a.t0) : (fijo ? fijo(a.t0) : poses.pie(a.t0));
        const u = suave(0, 1, (t - a.t0) / tr);
        e = mezclar(a._ini, e, u);
      }
      return e;
    };
    const evalSin = (k, t) => {   // estado de la acción k en t (con su propia transición)
      const a = acciones[k];
      let e = a.eval(t);
      const tr = a.trans === undefined ? 0.35 : a.trans;
      if (tr > 0 && t < a.t0 + tr) {
        if (!a._ini) a._ini = k > 0 ? evalSin(k - 1, a.t0) : (fijo ? fijo(a.t0) : poses.pie(a.t0));
        e = mezclar(a._ini, e, suave(0, 1, (t - a.t0) / tr));
      }
      return e;
    };
    const ultimoFin = () => (acciones.length ? acciones[acciones.length - 1].t1 : 0);
    const registrar = (a) => {
      if (acciones.length && a.t0 < acciones[acciones.length - 1].t0) console.warn(`[fauna] ${S.nombre}: acción «${a.tipo}» en t0=${a.t0} antes que la anterior; encadénalas en orden`);
      acciones.push(a); return a;
    };
    // pose sostenida desde t0 (sentarse, echarse, levantarse…): la transición dura `dur`
    const accionPose = (tipo, fn, o) => {
      o = o || {};
      const t0 = o.t0 === undefined ? ultimoFin() : o.t0, dur = (o.dur === undefined ? 0.8 : o.dur) * Math.sqrt(peso);
      const a = registrar({ tipo, t0, t1: t0 + dur, trans: dur, eval: (t) => fn(t - t0, t) });
      return { t1: a.t1 };
    };
    api.posar = function (nombre) {
      const args = Array.prototype.slice.call(arguments, 1);
      const fn = poses[nombre];
      if (!fn) throw new Error(`[fauna] pose «${nombre}» desconocida: ${Object.keys(poses).join(", ")}`);
      if (F.ANDARES[nombre]) { const fase = args[0] || 0; fijo = () => poses.ciclo(nombre, fase, 1); }
      else fijo = (t) => fn.apply(null, args.length ? args : [t]);
      return api;
    };
    api.sentarse = (o) => accionPose("sentarse", (dt) => poses.sentado(dt), Object.assign({ dur: 0.9 }, o));
    api.echarse = (o) => accionPose("echarse", (dt) => poses.echado(dt), Object.assign({ dur: 1.3 }, o));
    api.levantarse = (o) => accionPose("levantarse", (dt) => poses.pie(dt), Object.assign({ dur: 0.8 }, o));
    api.quieto = api.levantarse;
    api.estirarse = (o) => accionPose("estirarse", () => poses.estirarse(), Object.assign({ dur: 0.9 }, o));
    api.arquear = (o) => accionPose("arquear", () => poses.arquear(), Object.assign({ dur: 0.45 }, o));
    api.ovillarse = (o) => accionPose("ovillarse", (dt) => poses.ovillado(dt), Object.assign({ dur: 1.4 }, o));
    api.lamerse = (o) => accionPose("lamerse", (dt) => poses.lamerse(dt), Object.assign({ dur: 0.8 }, o));
    api.pose = (nombre, o) => accionPose(nombre, (dt) => poses[nombre](dt), o);
    // ciclo de andar en el sitio entre t0 y t1 (para planos con cámara que acompaña)
    api.ciclo = function (o) {
      o = o || {};
      const nombre = o.andar || "caminar", a = andarDe(nombre), v = o.velocidad || velocidadDe(nombre);
      const f = v / (a.zancada * Lh);
      const t0 = o.t0 === undefined ? ultimoFin() : o.t0, t1 = o.t1 === undefined ? Infinity : o.t1;
      const ac = registrar({ tipo: "ciclo", t0, t1, trans: 0.3, eval: (t) => poses.ciclo(nombre, Math.min(t, t1) * f, t > t1 ? 0 : 1) });
      return { t1: ac.t1, frecuencia: f };
    };
    // ---------- recorrer: ruta con pisadas fijas en el mundo
    api.recorrer = function (o) {
      o = o || {};
      const nombre = o.andar || "caminar", a = andarDe(nombre);
      const v0 = Math.min(o.velocidad || velocidadDe(nombre), velocidadDe(nombre) * 1.6);
      const ruta = F.ruta(o.puntos);
      const L = ruta.largo;
      const t0 = o.t0 === undefined ? ultimoFin() : o.t0;
      let ta = (o.arranque === undefined ? (a.galope ? 1.4 : a.duty > 0.6 ? 0.7 : 1.0) : o.arranque) * Math.sqrt(peso);
      let v = v0;
      if (L < v * ta) { v = L / ta; }
      const Tm = L / v + ta;
      const sDe = (t) => {           // perfil de velocidad: arranque y frenada en coseno
        if (t <= 0) return 0; if (t >= Tm) return L;
        if (t < ta) return v / 2 * (t - ta / Math.PI * Math.sin(Math.PI * t / ta));
        if (t > Tm - ta) { const r = Tm - t; return L - v / 2 * (r - ta / Math.PI * Math.sin(Math.PI * r / ta)); }
        return v * (t - ta / 2);
      };
      const vDe = (t) => (t <= 0 || t >= Tm ? 0 : t < ta ? v * (1 - Math.cos(Math.PI * t / ta)) / 2 : t > Tm - ta ? v * (1 - Math.cos(Math.PI * (Tm - t) / ta)) / 2 : v);
      const Sz0 = a.zancada * Lh, vNom = velocidadDe(nombre);
      const zancada = (vv) => Sz0 * clamp(0.6 + 0.4 * vv / vNom, 0.6, 1.25);
      // tabla a 120 Hz: fase y pose del grupo; luego asentamiento (las patas en el aire terminan su paso)
      const dt = 1 / 120, n = Math.ceil(Tm / dt) + 1;
      const tT = [], fT = [], xT = [], zT = [], yT = [];
      let fase = 0;
      for (let i = 0; i <= n; i++) {
        const t = Math.min(Tm, i * dt), q = ruta.en(sDe(t));
        if (i > 0) { const vm = (vDe(t) + vDe(tT[i - 1])) / 2; fase += vm / zancada(vm) * dt; }
        tT.push(t); fT.push(fase); xT.push(q.x); zT.push(q.z); yT.push(q.yaw);
      }
      const ffin = fT[fT.length - 1], fRate = vNom / Sz0 * 0.9;
      const tExt = 1.2 / fRate;           // hasta 1,2 ciclos de asentamiento
      const tFin = Tm + tExt;
      const faseEn = (t) => {
        if (t <= 0) return 0;
        if (t >= Tm) return ffin + (t - Tm) * fRate;
        const i = Math.min(n - 1, Math.floor(t / dt)), u = (t - tT[i]) / dt;
        return mix(fT[i], fT[i + 1], u);
      };
      const tDeFase = (f) => {
        if (f <= 0) return 0;
        if (f >= ffin) return Tm + (f - ffin) / fRate;
        let lo = 0, hi = n;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (fT[m] <= f) lo = m; else hi = m; }
        return tT[lo] + (f - fT[lo]) / Math.max(1e-9, fT[hi] - fT[lo]) * dt;
      };
      const poseG = (t) => {
        if (t <= 0) t = 0; if (t >= Tm) t = Tm;
        const i = Math.min(n - 1, Math.floor(t / dt)), u = (t - tT[i]) / dt;
        let dy = envolver(yT[i + 1] - yT[i]);
        return { x: mix(xT[i], xT[i + 1], u), z: mix(zT[i], zT[i + 1], u), yaw: yT[i] + dy * u };
      };
      const aMundo = (g, lx, lz) => { const c = Math.cos(g.yaw), s = Math.sin(g.yaw); return [g.x + lx * c + lz * s, g.z - lx * s + lz * c]; };
      // pisadas por pata
      const finG = poseG(Tm);
      const pisadas = R.patas.map((p, i) => {
        const off = a.fases[i], lst = [];
        const ini = aMundo(poseG(0), pieRest[i][0], pieRest[i][2]), fin = aMundo(finG, pieRest[i][0], pieRest[i][2]);
        // apoyo n: fase de la pata en [n, n + duty)
        const psi0 = off, nMax = Math.ceil(ffin + tExt * fRate + off) + 1;
        let enApoyo0 = fract(psi0) < a.duty;
        let n0 = Math.floor(psi0);
        lst.push({ ta: -Infinity, tb: enApoyo0 ? tDeFase(n0 + a.duty - off) : 0, p: ini });
        let terminado = false;
        for (let m = n0 + 1; m <= nMax && !terminado; m++) {
          const tA = tDeFase(m - off), tB = tDeFase(m + a.duty - off);
          let pos;
          if (tA >= Tm) { pos = fin; terminado = true; }
          else { const tm = tDeFase(m + a.duty / 2 - off); pos = tm >= Tm ? fin : aMundo(poseG(tm), pieRest[i][0], pieRest[i][2]); }
          if (!terminado && tB >= Tm) {
            const d = Math.hypot(pos[0] - fin[0], pos[1] - fin[1]);
            if (d < Sz0 * 0.22) { pos = fin; terminado = true; }
          }
          lst.push({ ta: tA, tb: terminado ? Infinity : tB, p: pos });
        }
        if (!terminado) lst.push({ ta: tFin, tb: Infinity, p: fin });
        return lst;
      });
      const tFinReal = Math.max(Tm, ...pisadas.map((l) => (l.length > 1 ? l[l.length - 1].ta : 0)));
      const ac = registrar({
        tipo: "recorrer", t0, t1: t0 + tFinReal + 0.2, trans: 0.25,
        grupo: (t) => { const g = poseG(t - t0); return g; },
        eval: (t) => {
          const lt = t - t0, g = poseG(lt), e = reposo();
          const vv = lt < Tm ? vDe(lt) : 0, k = clamp(vv / vNom, 0, 1.2);
          const kc = lt < Tm ? clamp(Math.max(k, 0.25 * suave(0, 0.3, lt)), 0, 1.2) : clamp(1 - (lt - Tm) / (tExt * 0.6), 0, 1) * 0.4;
          const fase = faseEn(lt);
          const c = Math.cos(g.yaw), s = Math.sin(g.yaw);
          const aLocal = (w) => { const dx = w[0] - g.x, dz = w[1] - g.z; return [dx * c - dz * s, dx * s + dz * c]; };
          R.patas.forEach((p, i) => {
            const L2 = pisadas[i];
            let j = 0; while (j < L2.length - 1 && L2[j + 1].ta <= lt) j++;
            const ap = L2[j];
            let w, y = 0, al = p.ang[2], af = p.ang[3];
            if (lt <= ap.tb) w = ap.p;
            else {
              const sg = L2[j + 1], u = clamp((lt - ap.tb) / Math.max(1e-6, sg.ta - ap.tb), 0, 1), es = u * u * (3 - 2 * u);
              w = [mix(ap.p[0], sg.p[0], es), mix(ap.p[1], sg.p[1], es)];
              const paso = Math.hypot(sg.p[0] - ap.p[0], sg.p[1] - ap.p[1]);
              y = Math.min(a.alzar * Lh, paso * 0.4 + 0.02 * Lh) * Math.pow(Math.sin(Math.PI * u), 0.85);
              [al, af] = angVuelo(p, al, af, u, a);
            }
            const l = aLocal(w);
            e.patas[i] = [l[0], pieRest[i][1] + y, l[1], al, af];
          });
          cicloCuerpo(e, fase, a, kc);
          // anticipación antes de arrancar y giro de la cabeza hacia la curva
          if (lt < 0.25) { const b = Math.sin(Math.PI * clamp(lt / 0.25, 0, 1)); e.cy -= 0.03 * Lh * b * peso; e.cz -= 0.02 * Lh * b; }
          const g2 = poseG(lt + 0.25), giro = envolver(g2.yaw - g.yaw) / G;
          e.cue[1] += clamp(giro * 0.8, -35, 35); e.cab[1] += clamp(giro * 0.5, -25, 25);
          e.cr += clamp(-giro * 0.12 * k, -8, 8);
          e.lat = e.lat.map((x) => x + clamp(giro * 0.25, -10, 10));
          return e;
        },
      });
      return { t1: ac.t1, largo: L, velocidad: v, tLlegada: t0 + Tm };
    };
    // ---------- saltar: agacharse (anticipación) → impulso → parábola → aterrizaje que absorbe
    api.saltar = function (o) {
      o = o || {};
      const t0 = o.t0 === undefined ? ultimoFin() : o.t0;
      const hS = o.altura === undefined ? Lh * 0.6 : o.altura, dist = o.distancia === undefined ? Lh * 1.6 : o.distancia;
      const tAg = 0.35 * Math.sqrt(peso), Tv = 2 * Math.sqrt(2 * hS / 9.81), tAt = 0.4;
      const g0 = { x: grupo.position.x, z: grupo.position.z, yaw: grupo.rotation.y };
      const prev = grupoEn(t0) || g0;
      const ac = registrar({
        tipo: "saltar", t0, t1: t0 + tAg + Tv + tAt, trans: 0.15,
        grupo: (t) => {
          const lt = t - t0, u = clamp((lt - tAg) / Tv, 0, 1);
          return { x: prev.x + Math.sin(prev.yaw) * dist * u, z: prev.z + Math.cos(prev.yaw) * dist * u, yaw: prev.yaw };
        },
        eval: (t) => {
          const lt = t - t0, e = reposo();
          if (lt < tAg) {
            const b = Math.sin(Math.PI / 2 * lt / tAg);
            e.cy = -0.22 * Lh * b; e.cp = -6 * b; e.cola[0] = -10 * b; e.cue[0] = -8 * b; e.orejas = [1, 0, 0];
          } else if (lt < tAg + Tv) {
            const u = (lt - tAg) / Tv, y = 4 * hS * u * (1 - u);
            e.cy = y; e.cp = -18 * Math.cos(Math.PI * u);
            R.patas.forEach((p, i) => {
              const q = pieRest[i];
              const ext = u < 0.25 ? 1 - u / 0.25 : u > 0.75 ? (u - 0.75) / 0.25 : 0;
              const recogido = 1 - ext;
              const dz = p.del ? mix(-0.1, 0.35, u) * Lh : mix(-0.4, 0.05, u) * Lh;
              e.patas[i] = [q[0], q[1] + y + recogido * Lh * 0.35, q[2] + dz, p.ang[2] - recogido * (p.del ? 80 : 40), p.ang[3] - recogido * 30];
            });
            e.cola[0] = 20; e.cue[0] = -10;
          } else {
            const u = clamp((lt - tAg - Tv) / tAt, 0, 1), b = Math.sin(Math.PI * u) * (1 - u * 0.3);
            e.cy = -0.18 * Lh * b; e.cp = 5 * b;
          }
          return e;
        },
      });
      return { t1: ac.t1, tDespegue: t0 + tAg, tAterrizaje: t0 + tAg + Tv };
    };
    // ---------- capas (se suman a la acción en curso)
    const capas = [];
    const ventana = (t, d, h, ent, sal) => (t < d || t > h ? 0 : Math.min(1, (t - d) / (ent || 0.15), (h - t) / (sal || 0.2)));
    api.capa = (fn) => { capas.push(fn); return api; };
    // sonido con la boca: veces aperturas de `dur` s cada una (ladrar, rugir, maullar, barritar, relinchar, mugir)
    const vocal = (o, def) => {
      o = Object.assign({ t0: 0, veces: 1, dur: 0.3, pausa: 0.25, abre: 1, cabeza: 1 }, def, o || {});
      const per = o.dur + o.pausa, t1 = o.t0 + o.veces * per;
      capas.push((e, t) => {
        if (t < o.t0 - 0.2 || t > t1 + 0.2) return;
        const lt = t - o.t0, n = Math.floor(lt / per), u = (lt - n * per) / o.dur;
        let b = 0;
        if (lt >= 0 && n < o.veces && u <= 1) b = Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.6));
        const ant = lt < 0 ? Math.sin(Math.PI * clamp((lt + 0.2) / 0.2, 0, 1)) : 0;
        e.boca = Math.max(e.boca, b * o.abre);
        e.cab[0] += (-o.alzaCabeza || -14) * b * o.cabeza + 6 * ant;
        e.cue[0] += (o.empuje || 6) * b * o.cabeza - 4 * ant;
        e.cy += -0.02 * Lh * b;
        e.orejas[0] = Math.max(e.orejas[0], o.orejas === undefined ? 0.6 * b : o.orejas * b);
        if (o.extra) o.extra(e, b, t);
      });
      return { t1 };
    };
    api.vocal = vocal;
    api.olfatear = (o) => {
      o = Object.assign({ t0: 0, dur: 2 }, o || {});
      capas.push((e, t) => {
        const w = ventana(t, o.t0, o.t0 + o.dur, 0.4, 0.4); if (!w) return;
        e.cue[0] += 38 * w; e.cab[0] += 22 * w + 4 * w * Math.sin(t * 18); e.cue[1] += 8 * w * Math.sin(t * 1.3);
        e.cy -= 0.03 * Lh * w; e.orejas[0] += 0.4 * w;
      });
      return { t1: o.t0 + o.dur };
    };
    api.ladear = (o) => {
      o = Object.assign({ t0: 0, dur: 1.2, angulo: 24 }, o || {});
      capas.push((e, t) => { const w = ventana(t, o.t0, o.t0 + o.dur, 0.25, 0.3); if (w) { e.cab[2] += o.angulo * w; e.orejas[0] += 0.7 * w; } });
      return { t1: o.t0 + o.dur };
    };
    api.jadear = (o) => {
      o = Object.assign({ desde: 0, hasta: Infinity, intensidad: 1 }, o || {});
      capas.push((e, t) => {
        const w = ventana(t, o.desde, o.hasta, 0.3, 0.3) * o.intensidad; if (!w) return;
        const r = Math.sin(t * 2 * Math.PI * 2.8);
        e.boca = Math.max(e.boca, w * (0.55 + 0.12 * r)); e.lengua = Math.max(e.lengua, w);
        e.cy += 0.004 * Lh * r * w; e.cab[0] += -3 * w;
      });
      return api;
    };
    api.menearCola = (o) => {
      o = Object.assign({ desde: 0, hasta: Infinity, intensidad: 1, frecuencia: 3 }, o || {});
      capas.push((e, t) => { const w = ventana(t, o.desde, o.hasta, 0.2, 0.3) * o.intensidad; if (w) { e.cola[3] += w; e.cola[0] += 15 * w; } });
      api._frecCola = o.frecuencia;
      return api;
    };
    // mirar: punto [x,y,z] del mundo, Object3D, función de t, o null (vuelve al frente)
    const miradas = [];
    api.mirar = (obj, o) => { o = o || {}; miradas.push({ obj, t0: o.t0 === undefined ? -Infinity : o.t0, dur: o.dur || 0.45 }); return api; };
    // ---------- colocar y suelo
    api.colocar = (p, giro) => { grupo.position.set(p[0], p.length > 2 ? p[1] : 0, p.length > 2 ? p[2] : p[1]); if (giro !== undefined) grupo.rotation.y = giro * G; return api; };
    let suelo = null;
    // suelo: función (x, z) → y, o una pieza con alturaEn (terreno, bioma) o alturaSuelo (entorno)
    api.suelo = (s) => {
      if (!s) suelo = null;
      else if (typeof s === "function") suelo = s;
      else if (s.alturaEn) suelo = (x, z) => s.alturaEn(x, z);
      else if (s.api && s.api.alturaEn) suelo = (x, z) => s.api.alturaEn(x, z);
      else if (s.alturaSuelo) suelo = (x, z) => s.alturaSuelo(x, z);
      return api;
    };
    api.posarEn = (s) => { api.suelo(s); return api; };
    // ---------- aplicar estado a los huesos
    const vT = new THREE.Vector3(), qT = new THREE.Quaternion(), qP = new THREE.Quaternion(), eul = new THREE.Euler();
    const X1 = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0);
    const rotLocal = (b, px, py, pz) => { b.quaternion.setFromEuler(eul.set(px * G, py * G, pz * G, "YXZ")); };
    const wq = (b) => b.getWorldQuaternion(new THREE.Quaternion());
    const wp = (b) => b.getWorldPosition(new THREE.Vector3());
    const restDirs = R.patas.map((p) => [0, 1, 2, 3].map((i) => p.J[i + 1].clone().sub(p.J[i])));
    function ik(p, i, Aw, Tw, al, af, lat) {
      const Ls = p.largos;
      const Yw = UP.clone().addScaledVector(lat, -UP.dot(lat)).normalize();
      const Zw = new THREE.Vector3().crossVectors(lat, Yw);
      const dir = (a) => Yw.clone().multiplyScalar(-Math.cos(a * G)).addScaledVector(Zw, Math.sin(a * G));
      let J3 = Tw.clone().addScaledVector(dir(af), -Ls[3]);
      let J2 = J3.clone().addScaledVector(dir(al), -Ls[2]);
      const Lmax = (Ls[0] + Ls[1]) * 0.995, Lmin = Math.abs(Ls[0] - Ls[1]) * 1.05 + 1e-4;
      let d = J2.distanceTo(Aw);
      if (d > Lmax) {     // talón que se levanta: gira el pie sobre la punta hasta alcanzar
        const q = new THREE.Quaternion();
        let mejor = null;
        for (let s = 1; s <= 24 && !mejor; s++) for (const sg of [1, -1]) {
          q.setFromAxisAngle(lat, sg * s * 3.5 * G);
          const j2 = J2.clone().sub(Tw).applyQuaternion(q).add(Tw);
          if (j2.distanceTo(Aw) <= Lmax && j2.y > Tw.y - 0.02) { mejor = q.clone(); break; }
        }
        if (mejor) { J2.sub(Tw).applyQuaternion(mejor).add(Tw); J3.sub(Tw).applyQuaternion(mejor).add(Tw); }
        d = J2.distanceTo(Aw);
      }
      const D = J2.clone().sub(Aw);
      d = clamp(D.length(), Lmin, Lmax);
      const u = D.normalize();
      const bend = Zw.clone().multiplyScalar(p.flex);
      const v = bend.addScaledVector(u, -bend.dot(u)); if (v.lengthSq() < 1e-8) v.copy(Yw); v.normalize();
      const ca = clamp((Ls[0] * Ls[0] + d * d - Ls[1] * Ls[1]) / (2 * Ls[0] * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
      const Kp = Aw.clone().addScaledVector(u, Ls[0] * ca).addScaledVector(v, Ls[0] * sa);
      const J2r = Aw.clone().addScaledVector(u, d);
      const corr = J2r.clone().sub(J2); J3.add(corr);
      const pts = [Aw, Kp, J2r, J3, Tw.clone().add(corr)];
      let qPadre = wq(H[p.huesos[0]].parent);
      for (let s = 0; s < 4; s++) {
        const b = H[p.huesos[s]];
        const nd = pts[s + 1].clone().sub(pts[s]);
        // el marco del hueso en reposo coincide con el del grupo: (dirección de reposo, +x) → (nueva, lateral)
        const Qb = F.alinear(restDirs[i][s], X1, nd, lat);
        b.quaternion.copy(qPadre.clone().invert().multiply(Qb));
        qPadre = Qb;
      }
    }
    const cabeceoCab = new THREE.Vector3();
    function aplicar(e, t) {
      grupo.updateWorldMatrix(true, false);
      // cuerpo (raíz = pelvis)
      const p0 = H.pelvis.userData.rest;
      H.pelvis.position.set(p0.x + e.cx, p0.y + e.cy, p0.z + e.cz);
      H.pelvis.quaternion.setFromEuler(eul.set(e.cp * G, e.cyw * G, e.cr * G, "YXZ"));
      const cn = R.columna;
      for (let i = 1; i < cn.length; i++) rotLocal(H[cn[i]], e.col[i] || 0, e.lat[i] || 0, 0);
      // la pelvis lleva su propia flexión además del pitch del cuerpo
      if (e.col[0] || e.lat[0]) H.pelvis.quaternion.multiply(qP.setFromEuler(eul.set((e.col[0] || 0) * G, (e.lat[0] || 0) * G, 0, "YXZ")));
      for (let i = 0; i < nCue; i++) rotLocal(H[R.cuello[i]], e.cue[0] / nCue, e.cue[1] / nCue, e.cue[2] / nCue);
      rotLocal(H.cabeza, e.cab[0], e.cab[1], e.cab[2]);
      if (H.mandibula) rotLocal(H.mandibula, (S.bocaMax || 32) * clamp(e.boca, 0, 1), 0, 0);
      const col = e.cola, fC = api._frecCola || 3;
      for (let i = 0; i < nCola; i++) {
        const w = col[3] ? col[3] * (S.meneo || 22) * Math.sin(t * fC * 2 * Math.PI - i * 0.55) * (0.5 + i / nCola) : 0;
        rotLocal(H[R.cola[i]], (i === 0 ? col[0] : col[0] * 0.15) + col[1], (col[2] + w) / nCola * (i < 2 ? 0.6 : 1.3), 0);
      }
      if (R.aplicarExtra) R.aplicarExtra(e, t);
      H.pelvis.updateMatrixWorld(true);
      // patas
      const qG = grupo.getWorldQuaternion(new THREE.Quaternion());
      R.patas.forEach((p, i) => {
        const b0 = H[p.huesos[0]];
        const Aw = wp(b0);
        const pl = e.patas[i];
        const Tw = new THREE.Vector3(pl[0], pl[1], pl[2]).applyMatrix4(grupo.matrixWorld);
        const raiz = p.del ? H.cruz || H.torax : H.pelvis;
        const lat = X1.clone().applyQuaternion(wq(raiz));
        lat.y *= 0.3; lat.normalize();
        ik(p, i, Aw, Tw, pl[3], pl[4], lat);
      });
      void qG; void cabeceoCab;
    }
    // ---------- cuadro
    const restOreja = R.orejas.map((o) => o.ori.quaternion.clone());
    K.alCuadro((t) => {
      // grupo desde la acción con desplazamiento
      const g = grupoEn(t);
      if (g) { grupo.position.x = g.x; grupo.position.z = g.z; grupo.rotation.y = g.yaw; }
      if (suelo) grupo.position.y = suelo(grupo.position.x, grupo.position.z);   // antes de la mirada: todo con la y de este cuadro
      let e = clonar(base(t));
      for (const c of capas) c(e, t);
      // animables directos
      if (api.cola !== null && api.cola !== undefined) e.cola[3] = Math.max(e.cola[3], api.cola);
      if (api.boca !== null && api.boca !== undefined) e.boca = api.boca;
      if (api.lengua !== null && api.lengua !== undefined) e.lengua = api.lengua;
      if (api.ladeo) e.cab[2] += api.ladeo;
      if (api.orejas !== null && api.orejas !== undefined) e.orejas[0] = api.orejas;
      // mirada
      let mir = null, wM = 0;
      for (const m of miradas) if (t >= m.t0) { mir = m; }
      if (mir && mir.obj) {
        const idx = miradas.indexOf(mir);
        wM = suave(mir.t0, mir.t0 + mir.dur, t);
        const prevM = idx > 0 ? miradas[idx - 1] : null;
        const objetivo = (m) => { const o = typeof m.obj === "function" ? m.obj(t) : m.obj; if (!o) return null; return o.isObject3D ? o.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3().fromArray(o); };
        const dirA = (w) => {
          if (!w) return [0, 0];
          grupo.updateWorldMatrix(true, false);
          const loc = w.clone().applyMatrix4(grupo.matrixWorld.clone().invert());
          const hj = transf(e, R.Hj.clone());
          const d = loc.sub(hj);
          const yaw = Math.atan2(d.x, d.z) / G - e.cyw, pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z)) / G;
          return [clamp(yaw, -75, 75), clamp(pitch - (S.cabeza.pitch || 0) - e.cp, -45, 45)];
        };
        const nuevo = dirA(objetivo(mir)), viejo = prevM && prevM.obj && t < mir.t0 + mir.dur ? dirA(objetivo(prevM)) : [0, 0];
        const yy = mix(viejo[0], nuevo[0], wM), pp = mix(viejo[1], nuevo[1], wM);
        e.cue[1] += yy * 0.45; e.cab[1] += yy * 0.55; e.cue[0] += pp * 0.4; e.cab[0] += pp * 0.6 - e.cue[0] * 0 ;
        for (const o of R.ojos) o.mirar(yy * 0.25, -pp * 0.2);
      } else for (const o of R.ojos) o.mirar(0, 0);
      // terreno: alturas bajo cada pie y bajo el grupo
      if (suelo) {
        grupo.updateWorldMatrix(true, false);
        const y0 = suelo(grupo.position.x, grupo.position.z);
        grupo.position.y = y0;
        grupo.updateWorldMatrix(true, false);
        const hs = e.patas.map((pl) => { const w = new THREE.Vector3(pl[0], 0, pl[2]).applyMatrix4(grupo.matrixWorld); return suelo(w.x, w.z) - y0; });
        e.patas.forEach((pl, i) => { pl[1] += hs[i]; });
        const hD = (hs[1] + hs[3]) / 2, hT = (hs[0] + hs[2]) / 2;
        const dz = R.patas[1].J[4].z - R.patas[0].J[4].z;
        e.cy += (hD + hT) / 2; e.cp += -Math.atan2(hD - hT, dz) / G * 0.85;
      }
      aplicar(e, t);
      // ojos y orejas
      const ab = api.ojos !== null && api.ojos !== undefined ? api.ojos : Math.min(e.ojos, F.parpadeo(t, semilla));
      for (const o of R.ojos) o.abrir(ab);
      R.orejas.forEach((o, i) => {
        let al = e.orejas[0], at = e.orejas[1]; const sac = e.orejas[2];
        if (al < 0) { at = Math.max(at, -al); al = 0; }
        const fl = Math.sin(t * 23) * Math.max(0, Math.sin(t * 0.9 + i * 2.1 + semilla) - 0.93) * 6;
        const q = restOreja[i].clone();
        const Or = S.orejas || {};
        q.premultiply(qP.setFromEuler(eul.set((al * (Or.alerta || 12) - at * (Or.atras || 35)) * G, o.lado * (-al * 10 + at * 25 + fl * 3 + (Or.abanico ? sac * Or.abanico : 0)) * G, -o.lado * ((Or.abanico ? 0 : sac * 20) + at * 18) * G, "YXZ")));
        o.ori.quaternion.copy(q);
      });
      if (R.lengua) {
        const u = clamp(e.lengua, 0, 1), L = R.lengua;
        L.piv.visible = u > 0.01;
        L.piv.rotation.x = (32 * u) * G; L.piv.position.copy(L.p0 || (L.p0 = L.piv.position.clone())).addScaledVector(R.ez, L.L * 0.5 * u);
      }
      if (R.dientes) { const u = suave(0.12, 0.4, e.boca); for (const d of R.dientes) { d.scale.setScalar(Math.max(1e-3, u)); d.visible = u > 0.01; } }
      if (R.alCuadro) R.alCuadro(e, t);
    });
    // ---------- puestos de interacción y medidas
    const ancla = (nom, pos) => { const o = new THREE.Object3D(); o.name = nom; o.position.copy(pos).sub(H[nom.split(":")[0]].userData.rest); H[nom.split(":")[0]].add(o); return o; };
    api.puestos = {};
    if (R.tipo === "cuadrupedo") {
      const Cn = R.cuello;
      const pc = H[Cn[Math.min(1, Cn.length - 1)]].userData.rest.clone().lerp(H[Cn[Math.min(2, Cn.length - 1)] || Cn[0]].userData.rest, 0.5);
      api.puestos.collar = ancla(Cn[Math.min(1, Cn.length - 1)] + ":collar", pc);
      api.puestos.cabeza = ancla("cabeza:cabeza", R.enCab(0, 0.32, 0.25));
      api.puestos.lomo = ancla("torax:lomo", new THREE.Vector3(0, R.A + 0.005, H.torax.userData.rest.z + (S.montura ? S.montura.z || 0 : 0)));
      api.puestos.hocico = ancla("cabeza:hocico", R.enCab(0, 0, 1.0));
    }
    api.aMundo = (obj) => (obj.isObject3D ? obj.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3().fromArray(obj).applyMatrix4(grupo.matrixWorld));
    // ---------- correa hasta la mano de una persona (tubo con comba)
    api.correa = function (persona, o) {
      o = Object.assign({ mano: "D", largo: null, color: "#b0302a", grosor: 0.007, collar: true }, o || {});
      const pe = persona.api || persona;
      const mano = pe.brazos ? pe.brazos[o.mano].muneca : null;
      const nSeg = 28, nLad = 6;
      const pos = new Float32Array((nSeg + 1) * nLad * 3), idx = [];
      for (let i = 0; i < nSeg; i++) for (let j = 0; j < nLad; j++) { const a = i * nLad + j, b = i * nLad + (j + 1) % nLad, c = a + nLad, d = b + nLad; idx.push(a, c, b, b, c, d); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
      const m = new THREE.Mesh(geo, K.mat("cuero", o.color)); m.castShadow = true; m.frustumCulled = false;
      K.V.escena.add(m);
      if (o.collar && api.puestos.collar) {
        const rC = R.S.cuello.r0 * 0.78;
        const c = new THREE.Mesh(new THREE.TorusGeometry(rC, o.grosor * 2.2, 8, 28), K.mat("cuero", o.color));
        c.rotation.x = Math.PI / 2 + 0.6; c.scale.set(0.95, 1.12, 1); api.puestos.collar.add(c);
      }
      const A3 = new THREE.Vector3(), B3 = new THREE.Vector3(), Pm = new THREE.Vector3();
      K.alCuadro(() => {
        if (mano) mano.getWorldPosition(A3).add(new THREE.Vector3(0, -0.06, 0)); else pe.grupo.getWorldPosition(A3).add(new THREE.Vector3(0, 0.95, 0));
        api.puestos.collar.getWorldPosition(B3);
        const d = A3.distanceTo(B3), Ll = o.largo || d * 1.12;
        const comba = Math.sqrt(Math.max(0, Ll * Ll - d * d)) * 0.55;
        Pm.copy(A3).lerp(B3, 0.5); Pm.y -= comba;
        const pts = [];
        for (let i = 0; i <= nSeg; i++) { const u = i / nSeg; pts.push(new THREE.Vector3().copy(A3).multiplyScalar((1 - u) * (1 - u)).addScaledVector(Pm, 2 * u * (1 - u)).addScaledVector(B3, u * u)); }
        for (let i = 0; i <= nSeg; i++) {
          const tg = pts[Math.min(nSeg, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
          const n1 = new THREE.Vector3(0, 1, 0).cross(tg).normalize(); if (n1.lengthSq() < 1e-6) n1.set(1, 0, 0);
          const n2 = tg.clone().cross(n1);
          for (let j = 0; j < nLad; j++) {
            const a = j / nLad * Math.PI * 2, k = (i * nLad + j) * 3;
            pos[k] = pts[i].x + (n1.x * Math.cos(a) + n2.x * Math.sin(a)) * o.grosor;
            pos[k + 1] = pts[i].y + (n1.y * Math.cos(a) + n2.y * Math.sin(a)) * o.grosor;
            pos[k + 2] = pts[i].z + (n1.z * Math.cos(a) + n2.z * Math.sin(a)) * o.grosor;
          }
        }
        geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
      });
      return { malla: m };
    };
    api.estadoEn = (t) => base(t);
    api._aplicar = (e, t) => aplicar(e, t || 0);
    // manada: el animal se hornea en 8 fases del ciclo `andar` (cuerpo con piel + mandíbula, ojos y orejas) y n copias
    // se reparten en InstancedMesh por fase: ≈ 8 llamadas de dibujo (+ sombra) para todo el grupo.
    // o: {n, andar, velocidad (0 = pastan/quietos en el sitio), rumbo (°), ancho, fondo (m del área), centro [x, z], semilla}
    api.manada = function (o) {
      o = Object.assign({ n: 12, andar: "caminar", velocidad: null, rumbo: 0, ancho: 20, fondo: 12, centro: [0, 0], semilla: 5, fases: 8 }, o || {});
      const a = andarDe(o.andar), v = o.velocidad === null ? velocidadDe(o.andar) : o.velocidad, Sz = a.zancada * Lh, frec = v > 0 ? v / Sz : 0.4;
      const nF = o.fases, geos = [];
      grupo.updateMatrixWorld(true);
      const inv = grupo.matrixWorld.clone().invert(), m4 = new THREE.Matrix4(), vv = new THREE.Vector3();
      for (let f = 0; f < nF; f++) {
        const e = v > 0 ? poses.ciclo(o.andar, f / nF, 1) : poses.pie(f / nF * 2);
        aplicar(e, f / nF); grupo.updateMatrixWorld(true); R.malla.skeleton.update();
        const partes = [];
        const add = (geo, mat) => {
          const g = geo.index ? geo.toNonIndexed() : geo.clone();
          if (mat) g.applyMatrix4(mat);
          const n = g.attributes.position.count;
          if (!g.attributes.color) g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.15), 3));
          if (!g.attributes.aRest) g.setAttribute("aRest", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
          if (!g.attributes.aPat) g.setAttribute("aPat", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
          partes.push(g);
        };
        const gb = R.malla.geometry, n = gb.attributes.position.count, pos = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { vv.fromBufferAttribute(gb.attributes.position, i); R.malla.applyBoneTransform(i, vv); vv.applyMatrix4(R.malla.matrixWorld).applyMatrix4(inv); pos[i * 3] = vv.x; pos[i * 3 + 1] = vv.y; pos[i * 3 + 2] = vv.z; }
        const g0 = new THREE.BufferGeometry(); g0.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        for (const k of ["color", "aRest", "aPat"]) g0.setAttribute(k, gb.attributes[k]);
        g0.setIndex(gb.index); g0.computeVertexNormals(); add(g0, null);
        grupo.traverse((m) => { if (m.isMesh && !m.isSkinnedMesh && m.visible && m.geometry.attributes.position.count < 60000) { m.updateMatrixWorld(true); add(m.geometry, m4.copy(inv).multiply(m.matrixWorld)); } });
        const tot = partes.reduce((s2, g) => s2 + g.attributes.position.count, 0), G2 = new THREE.BufferGeometry();
        for (const [nm, it] of [["position", 3], ["normal", 3], ["color", 3], ["aRest", 3], ["aPat", 2]]) {
          const A2 = new Float32Array(tot * it); let off = 0;
          for (const g of partes) { if (!g.attributes.normal) g.computeVertexNormals(); A2.set(g.attributes[nm].array, off * it); off += g.attributes.position.count; }
          G2.setAttribute(nm, new THREE.BufferAttribute(A2, it));
        }
        geos.push(G2);
      }
      const mat = R.malla.material, gr = new THREE.Group(); gr.name = "manada";
      const inst = geos.map((g) => { const m = new THREE.InstancedMesh(g, mat, o.n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; gr.add(m); return m; });
      K.V.escena.add(gr);
      const anim = [], dir = new THREE.Vector3(Math.sin(o.rumbo * G), 0, Math.cos(o.rumbo * G));
      for (let i = 0; i < o.n; i++) { const hs = (k) => hash3(i, k, 11, o.semilla); anim.push({ x: o.centro[0] + (hs(1) - 0.5) * o.ancho, z: o.centro[1] + (hs(2) - 0.5) * o.fondo, giro: (hs(3) - 0.5) * (v > 0 ? 0.25 : 2.5), fase: hs(4), esc: 0.92 + 0.16 * hs(5) }); }
      const M = new THREE.Matrix4(), Qa = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
      K.alCuadro((t) => {
        inst.forEach((m) => { m.count = 0; });
        for (const b of anim) {
          const yaw = o.rumbo * G + b.giro, d2 = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
          P3.set(b.x, 0, b.z).addScaledVector(d2, v * b.esc * t);
          if (suelo) P3.y = suelo(P3.x, P3.z);
          Qa.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw); S3.setScalar(b.esc);
          const k = Math.floor(fract(t * frec + b.fase) * nF) % nF;
          M.compose(P3, Qa, S3); const m = inst[k]; m.setMatrixAt(m.count++, M);
        }
        inst.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
      });
      void dir;
      if (!o.mantener) grupo.visible = false;       // el ejemplar original solo sirvió de molde
      return { grupo: gr, drawCalls: nF, instancias: inst };
    };
    api.acciones = acciones;
    void estado0;
    return api;
  };

  // ------------------------------------------------------------------ manadas: malla horneada por fase e instanciada
  // Hornea `fases` poses del ciclo `andar` (o una pose fija) a geometrías estáticas y reparte n ejemplares en
  // InstancedMesh por fase. o: {n, andar, fases=8, posiciones: [[x, z, giro°], …] | fn(i)→…, velocidad (m/s a lo
  // largo de su rumbo; 0 = en el sitio), ruta: fn(i, t) → {x, z, yaw} opcional, semilla, quieto (pose en vez de ciclo)}
  F.hornear = function (K, api, e, t) {
    const R = api.rig;
    api._aplicar && api._aplicar(e, t);
    const malla = R.malla, geo = malla.geometry, n = geo.attributes.position.count;
    R.grupo.updateMatrixWorld(true);
    malla.skeleton.update();
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), v = new THREE.Vector3();
    const gInv = R.grupo.matrixWorld.clone().invert();
    const nm = new THREE.Matrix3();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(geo.attributes.position, i); malla.applyBoneTransform(i, v); v.applyMatrix4(malla.matrixWorld).applyMatrix4(gInv);
      pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    for (const a of ["color", "aRest", "aPat"]) if (geo.attributes[a]) g.setAttribute(a, geo.attributes[a]);
    g.setIndex(geo.index); g.computeVertexNormals();
    void nor; void nm;
    return g;
  };
})();

VMBiblioteca.definir("fauna", /*META*/{
  "id": "fauna",
  "nombre": "Fauna (base común y fila de tamaños)",
  "categoria": "animales",
  "etiquetas": ["animal", "animales", "fauna", "comparacion", "tamano", "escala", "fila", "base"],
  "descripcion": "Base común de los animales (window.VMFauna: cuerpo de malla continua por volúmenes soldados, esqueleto articulado, pisadas fijas, andares, ojos que parpadean, pelajes procedurales y manadas instanciadas) y fila de comparación de tamaños con los animales cargados.",
  "dimensiones": {"largo": 12, "alto": 5.5, "nota": "fila: depende de los animales"},
  "apoyo": "fila en el suelo, centrada en el origen; cada animal mira a +x",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "animales": {"defecto": null, "tipo": "lista", "doc": "[{pieza, variante, …}] o \"persona\"; null = maniquí genérico"},
    "separacion": {"defecto": null, "tipo": "numero"},
    "orientacion": {"defecto": "perfil", "tipo": "texto", "opciones": ["perfil", "frente"]},
    "semilla": {"defecto": 3, "tipo": "numero"}
  },
  "variantes": ["fila"],
  "presets": {},
  "animaciones": ["rotular"],
  "muestras": [
    {"titulo": "maniquí cuadrúpedo", "opciones": {}, "vista": {"az": 30, "el": 10}},
    {"titulo": "maniquí · camina", "opciones": {"pose": ["caminar", 0.3]}, "vista": {"az": 90, "el": 4}},
    {"titulo": "maniquí · sentado", "opciones": {"pose": ["sentado"]}, "vista": {"az": 70, "el": 8}},
    {"titulo": "maniquí · echado", "opciones": {"pose": ["echado"]}, "vista": {"az": 40, "el": 14}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE } = K, F = window.VMFauna;
  const grupo = new THREE.Group();
  const lista = op.animales || null;
  const animales = [];
  if (!lista) {
    // maniquí genérico (sin especie cargada): muestra el cuerpo base de la fauna
    const S = {
      nombre: "maniqui", alzada: 0.6, largo: 0.7, pata: "digitigrado",
      torso: { pecho: { prof: 0.27, ancho: 0.2, largo: 0.42 }, vientre: { prof: 0.17, ancho: 0.16 }, cadera: { prof: 0.2, ancho: 0.18, largo: 0.22 }, lomo: 0.01 },
      cuello: { largo: 0.2, ang: 42, r0: 0.085, r1: 0.055 },
      cabeza: { largo: 0.24, pitch: 12, craneo: { c: [0, 0.08, 0.28], r: [0.24, 0.24, 0.3] }, hocico: { a: [0, -0.02, 0.5], b: [0, -0.05, 0.94], ra: 0.15, rb: 0.085 },
        mandibula: { eje: [-0.1, 0.3], a: [0, -0.12, 0.34], b: [0, -0.14, 0.86], ra: 0.1, rb: 0.055 }, nariz: { c: [0, -0.02, 0.97], r: [0.07, 0.05, 0.05] },
        ojos: { c: [0.3, 0.12, 0.5], r: 0.055, lado: 24 } },
      cola: { largo: 0.36, r0: 0.03, r1: 0.012, ang: -20, curva: 6 },
      orejas: { forma: "erguida", largo: 0.08, ancho: 0.055, grosor: 0.006, pos: [0.13, 0.22, 0.18], rot: [-10, 20, 12] },
      pintar: () => (i) => { const c = new THREE.Color("#b9b2a6"); if (i.zona === "nariz" || i.zona === "boca") c.set("#2a2522"); return { c: [c.r, c.g, c.b] }; },
    };
    const a = F.cuadrupedo(K, S, { claveGeo: "maniqui" });
    if (op.pose) a.posar.apply(null, op.pose);
    grupo.add(a.grupo); animales.push(a);
    return { grupo, animales, anclas: [], rotular: () => null, medidas: { largo: a.medidas.largo, alto: a.medidas.alto } };
  }
  let x = 0;
  const items = lista.map((it) => {
    let g;
    if (it === "persona" || (it && it.pieza === "persona")) g = VMBiblioteca.crear("persona", Object.assign({ en: K.V, tema: K.tema, agregar: false }, typeof it === "object" ? it : {}));
    else g = VMBiblioteca.crear(it.pieza, Object.assign({ en: K.V, tema: K.tema, agregar: false }, it));
    g.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(g);
    return { g, bb };
  });
  const sep = op.separacion !== null && op.separacion !== undefined ? op.separacion : 0.25 * Math.max(...items.map((i) => i.bb.max.z - i.bb.min.z));
  const anclas = [];
  for (const it of items) {
    const largo = op.orientacion === "frente" ? it.bb.max.x - it.bb.min.x : it.bb.max.z - it.bb.min.z;
    if (op.orientacion !== "frente") it.g.rotation.y = Math.PI / 2;
    const cx = op.orientacion === "frente" ? (it.bb.max.x + it.bb.min.x) / 2 : -(it.bb.max.z + it.bb.min.z) / 2;
    it.g.position.x = x + largo / 2 - cx * (op.orientacion === "frente" ? 1 : -1) * 0 - (op.orientacion === "frente" ? cx : (it.bb.max.z + it.bb.min.z) / 2 * -1) * 0;
    it.g.position.x = x + largo / 2 + (op.orientacion === "frente" ? -cx : -((it.bb.max.z + it.bb.min.z) / 2));
    grupo.add(it.g); animales.push(it.g.api);
    anclas.push(new THREE.Vector3(x + largo / 2, it.bb.max.y + 0.15, 0));
    x += largo + sep;
  }
  const total = x - sep;
  for (const it of items) it.g.position.x -= total / 2;
  for (const a of anclas) a.x -= total / 2;
  const api = { grupo, animales, anclas, medidas: { largo: total, alto: Math.max(...items.map((i) => i.bb.max.y)) } };
  api.rotular = function (o) {
    o = o || {};
    return anclas.map((an, i) => {
      const a = animales[i], m = (a && a.medidas) || {};
      const txt = o.formato ? o.formato(a, i) : `${(a && a.nombre) || (a && a.rig && a.rig.S.nombre) || "persona"} · ${(m.alto || m.altura || 1.72).toFixed(1).replace(".", ",")} m`;
      return K.V.rotulo({ texto: txt, ancla: an.clone().applyMatrix4(grupo.matrixWorld), desplazamiento: [0, -70 - 75 * (i % 3)], lado: "arriba", desde: o.desde || 0, hasta: o.hasta, clase: o.clase || "pildora" });
    });
  };
  return api;
});

// Base nueva de cuadrúpedos por secciones (fauna_cuadrupedo.js): si la página no la carga, se carga aquí mismo,
// justo después de fauna.js (las piezas que la requieren, como perro.js, vienen detrás).
(function () {
  if (window.VMCuadrupedo || document.readyState !== "loading") return;
  const s = document.currentScript && document.currentScript.src;
  if (s) document.write('<script src="' + s.replace(/fauna\.js(\?.*)?$/, "fauna_cuadrupedo.js") + '"><\/script>');
})();
