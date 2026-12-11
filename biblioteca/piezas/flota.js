/* BIBLIOTECA · flota — base común de las embarcaciones (window.VMNaval) y fila de comparación de tamaños.
 * Cargar ANTES de barco_pasajeros.js, barco_carga.js, barco_guerra.js, embarcacion_menor.js y puerto.js (lo
 * declaran en "requiere"). Solo usa V (vm-3d.js).
 *
 * Como pieza: una fila de barcos ya cargados, a escala real y de costado (proas a +z, en fila sobre x), para
 * comparar esloras. Origen = nivel del agua, en el centro de la fila.
 * const f = VMBiblioteca.crear("flota", {en: V, barcos: ["lancha", "velero", "ferry", "crucero",
 *   "portacontenedores", "portaaviones"], alinear: "popa"}).api;
 * f.rotular({desde: 0.5});          // rótulos «crucero · 330 m» anclados a cada casco (V.rotulo)
 * Parámetros: barcos (lista de variantes, o de {pieza, variante, preset, …opciones}; los de piezas no cargadas
 *   se saltan con aviso) · separacion (m libres entre cascos; null = 0,35 × la manga mayor) · alinear ("popa" |
 *   "centro" | "proa") · opciones (opciones comunes a todos: agua, mar, detalle, luces…) · semilla.
 * api: barcos [api de cada barco] · anclas [Vector3 locales sobre cada casco] · rotular({desde, hasta, formato:
 *   (api) => texto, clase}) · medidas {ancho, largo} · cada barco conserva su api completa (recorrer, luces…).
 *
 * window.VMNaval (lo usan las piezas de embarcaciones; documentado para quien escriba una nueva):
 *   casco(K, P) → {geo, hw(z, y), cubierta(z), quilla(z), punta(y)} casco paramétrico (1 malla, colores por vértice:
 *     obra viva bajo y = 0, bota, franja de librea, casco, borda interior y cubierta) · taller(K, op) acumulador de
 *     partes por canal (pintura, mate, metal, vidrio, luzNav, luzCub, fachada:<estilo>) que fusiona cada canal en
 *     una malla · barco(K, op, def) monta el barco completo con flotación, recorrer, estela, luces y api común ·
 *     fuenteOlas(agua, op) · texFachada(K, estilo) · geoBote(L) · ruta(o).
 * Convención de todas las embarcaciones: 1 u = 1 m; origen = punto del casco a nivel del agua en el centro de la
 *   eslora (la línea de flotación queda en y = 0); proa +z; babor (su izquierda) = +x, estribor = −x.
 */
(function () {
  if (window.VMNaval) return;
  const THREE = window.THREE;
  const N = (window.VMNaval = {});
  const G = Math.PI / 180;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const suave = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const mix = (a, b, u) => a + (b - a) * u;
  const envolver = (x) => { x = (x + Math.PI) % (2 * Math.PI); if (x < 0) x += 2 * Math.PI; return x - Math.PI; };
  N.clamp = clamp; N.suave = suave; N.mix = mix; N.G = G;

  // ------------------------------------------------------------------ normales con ángulo de corte
  // Promedia las normales de los vértices que coinciden en posición solo entre caras de menos de `umbral` grados:
  // aristas vivas (cubierta/costado, espejo) quedan nítidas y el pantoque, suave. Geometría no indexada.
  N.normales = function (geo, umbral) {
    const p = geo.attributes.position, n = p.count, cos = Math.cos((umbral || 40) * G);
    const fn = new Float32Array(n * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
      c.sub(b); a.sub(b); c.cross(a);                 // área × normal
      for (let k = 0; k < 3; k++) { fn[(i + k) * 3] = c.x; fn[(i + k) * 3 + 1] = c.y; fn[(i + k) * 3 + 2] = c.z; }
    }
    const mapa = new Map(), clave = (i) => `${Math.round(p.getX(i) * 1e3)},${Math.round(p.getY(i) * 1e3)},${Math.round(p.getZ(i) * 1e3)}`;
    for (let i = 0; i < n; i++) { const k = clave(i); (mapa.get(k) || mapa.set(k, []).get(k)).push(i); }
    const out = new Float32Array(n * 3), u = new THREE.Vector3(), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (const idx of mapa.values()) for (const i of idx) {
      u.set(fn[i * 3], fn[i * 3 + 1], fn[i * 3 + 2]).normalize(); s.set(0, 0, 0);
      for (const j of idx) { v.set(fn[j * 3], fn[j * 3 + 1], fn[j * 3 + 2]); const l = v.length(); if (l < 1e-12) continue; if (v.x * u.x / l + v.y * u.y / l + v.z * u.z / l >= cos) s.add(v); }
      if (s.lengthSq() < 1e-20) s.copy(u.lengthSq() > 0 ? u : v.set(0, 1, 0));
      s.normalize(); out[i * 3] = s.x; out[i * 3 + 1] = s.y; out[i * 3 + 2] = s.z;
    }
    geo.setAttribute("normal", new THREE.BufferAttribute(out, 3));
    return geo;
  };

  // ------------------------------------------------------------------ casco paramétrico
  // P: L (eslora total), B (manga en la flotación), T (calado), F (francobordo en el centro: altura de la cubierta
  // sobre el agua), arrufo [proa, popa] (m que sube la cubierta en los extremos), borda (m de amurada sobre la
  // cubierta) y bordaProa, abanico (ensanche del costado hacia la cubierta, fracción), proa {largo (fracción de L
  // que afina), kAgua, kCub (finura en la flotación y en la cubierta: más alto = más llena), lanz (m que la roda
  // avanza de la flotación a la cubierta), pie (redondeo del pie de roda en calados), m}, bulbo {largo, radio} ,
  // popa {largo, espejoAgua, espejoCub (semimanga del espejo / B/2), fondo (y del canto bajo del espejo)},
  // pantoque {p (exponente de la sección: 1 = V, 2 = redonda, 5+ = cuadrada), pProa, alto (fracción del calado
  // en que el fondo sube hasta el costado recto)}, bota (m de la franja de bota sobre la flotación), franja [y0, y1]
  // (librea, y absolutas), colores {obra, bota, casco, franja, cubierta, interior}, estaciones, filas.
  N.casco = function (K, P) {
    const L = P.L, B = P.B, T = P.T, F = P.F, seg = K.segmentos;
    const arr = P.arrufo || [0, 0];
    const pr = Object.assign({ largo: 0.22, kAgua: 1.8, kCub: 2.4, lanz: 0.03 * L, pie: 0.6, m: 0.8 }, P.proa);
    const po = Object.assign({ largo: 0.18, espejoAgua: 0.5, espejoCub: 0.8, fondo: -0.15 * T, run: 0.3 }, P.popa);
    const pa = Object.assign({ p: 5, pProa: 1.6, alto: 0.35 }, P.pantoque);
    const ab = P.abanico || 0;
    const cubierta = (z) => F + (z > 0 ? arr[0] * Math.pow(z / (L / 2), 2) : arr[1] * Math.pow(-z / (L / 2), 2));
    const quilla = (z) => {
      const zs = -L / 2 + po.run * L;
      if (z >= zs) return -T;
      return mix(-T, po.fondo, Math.pow((zs - z) / (zs + L / 2), 1.7));
    };
    const Fp = cubierta(L / 2);
    const punta = (y) => {             // z de la roda a la altura y
      const zt0 = L / 2 - pr.lanz;
      if (y >= 0) return zt0 + pr.lanz * clamp(y / Fp, 0, 1);
      const u = clamp(-y / T, 0, 1);
      return zt0 - pr.pie * T * (1 - Math.sqrt(1 - u * u));
    };
    const plan = (z, y) => {
      let f = 1;
      const zb0 = L / 2 - pr.largo * L;
      if (z > zb0) {
        const zt = punta(y);
        if (z >= zt) return 0;
        const q = (z - zb0) / Math.max(zt - zb0, 1e-3);
        const k = y >= 0 ? mix(pr.kAgua, pr.kCub, clamp(y / F, 0, 1)) : pr.kAgua;
        f = Math.pow(Math.max(0, 1 - Math.pow(q, k)), pr.m);
      }
      const ls = po.largo * L, zs0 = -L / 2 + ls;
      if (z < zs0) {
        const q = clamp((z + L / 2) / ls, 0, 1);
        const e = y >= 0 ? mix(po.espejoAgua, po.espejoCub, clamp(y / F, 0, 1)) : po.espejoAgua * clamp(1 + (y / T) * 0.6, 0.25, 1);
        f *= e + (1 - e) * Math.pow(1 - Math.pow(1 - q, 2), 0.6);
      }
      return f;
    };
    const pExp = (z) => { const u = clamp((z - (L / 2 - pr.largo * L)) / (pr.largo * L), 0, 1); return mix(pa.p, pa.pProa, u * u); };
    const seccion = (z, y) => {
      const yk = quilla(z), yb = yk + pa.alto * -yk;
      if (y >= yb) return 1;
      const d = clamp((yb - y) / Math.max(yb - yk, 1e-4), 0, 1), p = pExp(z);
      return Math.pow(Math.max(0, 1 - Math.pow(d, p)), 1 / p);
    };
    const hw = (z, y) => (B / 2) * plan(z, y) * seccion(z, y) * (1 + ab * clamp(y / F, 0, 1));

    // ---- filas de la sección (mismo número en cada estación)
    const bota = P.bota === undefined ? Math.min(0.06 * F, 1.2) : P.bota;
    const fr = P.franja && P.franja[1] < F - 0.05 ? P.franja : null;
    const nFill = Math.max(2, Math.round(seg(P.filas || 7) * 0.8));
    const nPared = 2, nBil = Math.max(3, seg(P.filasPantoque || 7));
    const hBorda = (z) => { const b0 = P.borda || 0, b1 = P.bordaProa === undefined ? b0 : P.bordaProa; return b0 + (b1 - b0) * suave(0.2 * L, 0.42 * L, z); };
    const esp = clamp(B * 0.012, 0.04, 0.45);
    function anillo(z) {              // [[x, y, rol]] del lado de babor: borda interior → cubierta → … → quilla
      const yd = cubierta(z), h = hBorda(z), r = [];
      const xd = hw(z, yd);
      r.push([Math.max(0, xd - esp), yd, 0], [Math.max(0, xd - esp), yd + h, 0], [xd, yd + h, 1]);
      const fijos = [0, bota].concat(fr ? [fr[0], fr[1]] : []).filter((y) => y < yd - 0.02).sort((a, b) => b - a);
      const tope = fijos[0];
      for (let k = 0; k <= nFill; k++) { const y = yd - (yd - tope) * (k / (nFill + 1)); r.push([hw(z, y), y, 2]); }
      for (const y of fijos) r.push([hw(z, y), y, 2]);
      const yk = quilla(z), yb = Math.min(yk + pa.alto * -yk, -0.001);
      for (let k = 1; k <= nPared; k++) { const y = (yb * k) / nPared; r.push([hw(z, y), y, 2]); }
      for (let k = 1; k <= nBil; k++) { const d = 1 - Math.pow(1 - k / nBil, 2); const y = yb - d * (yb - yk); r.push([k === nBil ? 0 : hw(z, y), y, 2]); }
      return r;
    }
    const col = P.colores;
    const cObra = K.color(col.obra), cBota = K.color(col.bota || col.obra), cCasco = K.color(col.casco), cFr = fr ? K.color(col.franja) : cCasco;
    const cCub = K.color(col.cubierta), cInt = K.color(col.interior || col.casco);
    const colorY = (y) => (y < 0 ? cObra : y < bota ? cBota : fr && y >= fr[0] && y < fr[1] ? cFr : cCasco);

    const NE = Math.max(16, seg(P.estaciones || 64));
    const zs = [];
    for (let i = 0; i <= NE; i++) { const u = i / NE; zs.push(-L / 2 + L * (u - (0.72 * Math.sin(2 * Math.PI * u)) / (2 * Math.PI))); }
    const anillos = zs.map(anillo);
    const pos = [], cols = [];
    const tri = (a, b, c, color) => { pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let k = 0; k < 3; k++) cols.push(color.r, color.g, color.b); };
    const quad = (a, b, c, d, color) => { tri(a, b, c, color); tri(a, c, d, color); };
    const R0 = anillos[0].length;
    for (let i = 0; i < NE; i++) {
      const A = anillos[i], Bn = anillos[i + 1], za = zs[i], zb = zs[i + 1];
      for (let j = 0; j < R0 - 1; j++) {
        const rol = A[j + 1][2] === 2 && A[j][2] === 2 ? 2 : j === 0 ? 0 : 1;
        const yc = (A[j][1] + A[j + 1][1] + Bn[j][1] + Bn[j + 1][1]) / 4;
        const color = rol === 0 ? cInt : rol === 1 ? cCasco : colorY(yc);
        for (const s of [1, -1]) {
          const p1 = [s * A[j][0], A[j][1], za], p2 = [s * A[j + 1][0], A[j + 1][1], za], p3 = [s * Bn[j + 1][0], Bn[j + 1][1], zb], p4 = [s * Bn[j][0], Bn[j][1], zb];
          if (s > 0) quad(p1, p4, p3, p2, color); else quad(p1, p2, p3, p4, color);
        }
      }
      // cubierta (entre los puntos interiores de la borda), con brusca
      const nc = 6, xa = A[0][0], xb = Bn[0][0], ya = A[0][1], yb = Bn[0][1], br = B * 0.008;
      for (let k = 0; k < nc; k++) {
        const c0 = -1 + (2 * k) / nc, c1 = -1 + (2 * (k + 1)) / nc;
        const P1 = [xa * c0, ya + br * (1 - c0 * c0), za], P2 = [xa * c1, ya + br * (1 - c1 * c1), za];
        const P3 = [xb * c1, yb + br * (1 - c1 * c1), zb], P4 = [xb * c0, yb + br * (1 - c0 * c0), zb];
        quad(P1, P4, P3, P2, cCub);
      }
    }
    // espejo de popa: franjas horizontales entre filas (colores exactos por banda)
    const A0 = anillos[0], z0 = zs[0];
    for (let j = 0; j < R0 - 1; j++) {
      const a = A0[j], b = A0[j + 1];
      if (Math.abs(a[1] - b[1]) < 1e-5) continue;
      const color = j === 0 ? cInt : colorY((a[1] + b[1]) / 2);
      quad([-a[0], a[1], z0], [a[0], a[1], z0], [b[0], b[1], z0], [-b[0], b[1], z0], color);
    }
    // tapa de la cubierta en el espejo (borde de la brusca)
    let geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    N.normales(geo, P.angulo || 38);
    const partes = [geo];
    if (P.bulbo) {      // bulbo de proa: elipsoide bajo la flotación que asoma por delante de la roda
      const bl = P.bulbo.largo, br = P.bulbo.radio, yc = -T * (P.bulbo.y || 0.58);
      const sg = new THREE.SphereGeometry(1, seg(24), seg(14));
      sg.scale(br, br * 1.25, bl); sg.translate(0, yc, punta(yc) + bl * 0.15);
      K.pintar(sg, cObra); partes.push(sg);
    }
    if (partes.length > 1) geo = K.fusionar(partes);
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    return { geo, hw, cubierta, quilla, punta, L, B, T, F, bota };
  };

  // ------------------------------------------------------------------ texturas de fachada (ventanas por cubierta)
  // Un tile = 8 cubiertas × 16 vanos; v = 0 en la base de una cubierta. Cada estilo: mapa (pared blanca que se tiñe
  // con el color por vértice, vidrio oscuro) y emisión (ventanas encendidas al azar determinista).
  const CACHE_TEX = new Map();
  N.ESTILOS = {
    balcon: { vano: 3.6, cubierta: 2.95 }, ventana: { vano: 3.2, cubierta: 2.9 }, ojo: { vano: 2.6, cubierta: 2.8 },
    puente: { vano: 2.2, cubierta: 3.2 }, corrida: { vano: 2.6, cubierta: 2.6 }, oficina: { vano: 2.4, cubierta: 2.8 },
  };
  N.texFachada = function (K, estilo, semilla) {
    const clave = estilo + "|" + (semilla || 0) + "|" + K.tema.nombre;
    if (CACHE_TEX.has(clave)) return CACHE_TEX.get(clave);
    const E = N.ESTILOS[estilo] || N.ESTILOS.ventana, W = 512, H = 512, nv = 16, nd = 8, vw = W / nv, dh = H / nd;
    const h = (i, j, s) => K.hash(i * 131 + j * 977 + (s || 0), (semilla || 3) * 7 + estilo.length);
    const pintar = (emision) => (c, w, hh) => {
      c.fillStyle = emision ? "#000" : "#f3f3f1"; c.fillRect(0, 0, w, hh);
      for (let d = 0; d < nd; d++) {
        const y0 = hh - (d + 1) * dh;                // la cubierta d empieza abajo (v = 0)
        if (!emision) { c.fillStyle = "#d9dbdc"; c.fillRect(0, y0 + dh - 3, w, 3); }   // canto del forjado
        for (let v = 0; v < nv; v++) {
          const x0 = v * vw, on = h(v, d) < 0.58, k = 0.55 + 0.45 * h(v, d, 5);
          const lit = (a) => `rgba(255,${Math.round(196 + 40 * h(v, d, 9))},${Math.round(120 + 70 * h(v, d, 11))},${(a * k).toFixed(3)})`;
          if (estilo === "balcon") {
            if (!emision) {
              c.fillStyle = "#1b2531"; c.fillRect(x0 + 2, y0 + dh * 0.1, vw - 4, dh * 0.52);
              c.fillStyle = "#8fa4b3"; c.fillRect(x0 + 1, y0 + dh * 0.6, vw - 2, dh * 0.3);
              c.fillStyle = "#f3f3f1"; c.fillRect(x0, y0, 2, dh);
            } else if (on) { c.fillStyle = lit(1); c.fillRect(x0 + 3, y0 + dh * 0.12, vw - 6, dh * 0.48); c.fillStyle = lit(0.25); c.fillRect(x0 + 2, y0 + dh * 0.6, vw - 4, dh * 0.28); }
          } else if (estilo === "ventana" || estilo === "oficina") {
            const ww = estilo === "oficina" ? vw * 0.78 : vw * 0.56, xa = x0 + (vw - ww) / 2;
            if (!emision) { c.fillStyle = "#1c2632"; c.fillRect(xa, y0 + dh * 0.3, ww, dh * 0.4); }
            else if (on) { c.fillStyle = lit(1); c.fillRect(xa + 1, y0 + dh * 0.31, ww - 2, dh * 0.38); }
          } else if (estilo === "ojo") {
            for (const f of [0.3, 0.7]) {
              c.beginPath(); c.arc(x0 + vw * f, y0 + dh * 0.5, dh * 0.13, 0, Math.PI * 2);
              if (!emision) { c.fillStyle = "#18212b"; c.fill(); } else if (h(v * 2 + (f > 0.5), d, 3) < 0.6) { c.fillStyle = lit(1); c.fill(); }
            }
          } else if (estilo === "puente") {
            if (!emision) { c.fillStyle = "#121a23"; c.fillRect(x0, y0 + dh * 0.32, vw, dh * 0.5); c.fillStyle = "#dfe2e4"; c.fillRect(x0, y0 + dh * 0.32, 2, dh * 0.5); }
            else { c.fillStyle = "rgba(150,190,255,0.35)"; c.fillRect(x0 + 2, y0 + dh * 0.34, vw - 3, dh * 0.46); }
          } else if (estilo === "corrida") {
            if (!emision) { c.fillStyle = "#16202b"; c.fillRect(x0, y0 + dh * 0.34, vw, dh * 0.42); c.fillStyle = "#3b4a58"; c.fillRect(x0, y0 + dh * 0.34, 1, dh * 0.42); }
            else if (on) { c.fillStyle = lit(0.9); c.fillRect(x0, y0 + dh * 0.36, vw, dh * 0.38); }
          }
        }
      }
    };
    const mapa = K.V.textura(W, H, pintar(false), {}), emision = K.V.textura(W, H, pintar(true), {});
    for (const t of [mapa, emision]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; }
    const r = { mapa, emision, ancho: E.vano * nv, alto: E.cubierta * nd, cubierta: E.cubierta, vano: E.vano };
    CACHE_TEX.set(clave, r);
    return r;
  };
  // UV de fachada: caras verticales → (horizontal / ancho, (y − y0) / alto); techos → franja lisa de la pared.
  N.uvFachada = function (geo, ancho, alto, y0) {
    const p = geo.attributes.position, n = p.count, uv = new Float32Array(n * 2);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
      const nn = c.clone().sub(b).cross(a.clone().sub(b)).normalize();
      for (let k = 0; k < 3; k++) {
        const q = k === 0 ? a : k === 1 ? b : c;
        if (Math.abs(nn.y) > 0.72) { uv[(i + k) * 2] = q.x / ancho; uv[(i + k) * 2 + 1] = 0.004; }
        else { uv[(i + k) * 2] = (Math.abs(nn.x) >= Math.abs(nn.z) ? q.z : q.x) / ancho; uv[(i + k) * 2 + 1] = (q.y - y0) / alto; }
      }
    }
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return geo;
  };

  // textura radial (halos) y de espuma (estela)
  let TEX_HALO = null;
  N.texHalo = function (K) {
    if (TEX_HALO) return TEX_HALO;
    TEX_HALO = K.V.textura(64, 64, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.18, "rgba(255,255,255,0.55)"); g.addColorStop(0.5, "rgba(255,255,255,0.12)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    return TEX_HALO;
  };
  let TEX_ESPUMA = null;
  N.texEspuma = function (K) {
    if (TEX_ESPUMA) return TEX_ESPUMA;
    TEX_ESPUMA = K.V.textura(256, 256, (c, w, h) => {
      // ruido de valor suave y periódico (se repite sin costura), estirado a lo largo (v): vetas de espuma
      const img = c.createImageData(w, h), d = img.data;
      const ruido = (x, y, n, s) => {
        const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
        const H2 = (a, b) => K.hash((((a % n) + n) % n) * 131 + (((b % n) + n) % n) * 977, s);
        return mix(mix(H2(xi, yi), H2(xi + 1, yi), sx), mix(H2(xi, yi + 1), H2(xi + 1, yi + 1), sx), sy);
      };
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const u = i / w, v = j / h;
        let f = 0, a = 0.5, n = 6;
        for (let k = 0; k < 4; k++) { f += a * ruido(u * n, v * n * 0.5, n, 11 + k); n *= 2; a *= 0.5; }
        const vet = 0.5 + 0.5 * Math.sin(6.2832 * (u * 9 + ruido(u * 4, v * 2, 4, 7) * 1.6));
        const al = clamp((f - 0.36) * 2.6, 0, 1) * (0.55 + 0.45 * vet), o = (j * w + i) * 4;
        d[o] = 246; d[o + 1] = 250; d[o + 2] = 251; d[o + 3] = Math.round(al * 255);
      }
      c.putImageData(img, 0, 0);
    });
    TEX_ESPUMA.wrapS = TEX_ESPUMA.wrapT = THREE.RepeatWrapping; TEX_ESPUMA.needsUpdate = true;
    return TEX_ESPUMA;
  };

  // ------------------------------------------------------------------ taller: partes por canal → una malla por canal
  N.taller = function (K, o) {
    o = o || {};
    const canales = {}, V = K.V, e = new THREE.Euler(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
    const bajo = o.detalle === "bajo";
    const remap = (c) => (bajo && (c === "mate" || c === "metal" || c === "vidrio") ? "pintura" : c);
    const t = {
      bajo, canales,
      add(canal, geo, op) {
        op = op || {};
        canal = remap(canal);
        let g = geo.index ? geo.toNonIndexed() : geo.clone();
        if (!g.attributes.normal) g.computeVertexNormals();
        P.set(...(op.pos || [0, 0, 0])); const r = op.rot || [0, 0, 0];
        e.set(r[0] * G, r[1] * G, r[2] * G, op.orden || "YXZ"); q.setFromEuler(e); S.set(...(op.esc || [1, 1, 1]));
        g.applyMatrix4(new THREE.Matrix4().compose(P, q, S));
        if (op.color !== undefined && op.color !== null) K.pintar(g, op.color.isColor ? op.color : K.color(op.color));
        else if (!g.attributes.color) K.pintar(g, new THREE.Color(1, 1, 1));
        (canales[canal] || (canales[canal] = [])).push(g);
        return g;
      },
      // caja por esquinas (coordenadas del barco)
      caja(canal, x, y, z, op) {
        op = op || {};
        const w = Math.abs(x[1] - x[0]), h = Math.abs(y[1] - y[0]), d = Math.abs(z[1] - z[0]);
        const r = op.r === undefined ? Math.min(w, h, d) * 0.06 : op.r;
        const geo = r > 0.001 ? V.caja(w, h, d, { radio: Math.min(r, Math.min(w, h, d) * 0.49), segmentos: bajo ? 1 : op.seg || 2 }).geometry : new THREE.BoxGeometry(w, h, d);
        const o2 = op.pos || [0, 0, 0];      // con pos, la caja se desplaza (y gira con rot alrededor de su centro)
        return t.add(canal, geo, Object.assign({}, op, { pos: [(x[0] + x[1]) / 2 + o2[0], (y[0] + y[1]) / 2 + o2[1], (z[0] + z[1]) / 2 + o2[2]] }));
      },
      cil(canal, r, h, pos, op) {
        op = op || {};
        const geo = new THREE.CylinderGeometry(op.r2 === undefined ? r : op.r2, r, h, op.seg || K.segmentos(bajo ? 8 : 18), 1, !!op.abierto);
        return t.add(canal, geo, Object.assign({}, op, { pos }));
      },
      esfera(canal, r, pos, op) {
        op = op || {};
        return t.add(canal, new THREE.SphereGeometry(r, K.segmentos(bajo ? 8 : 14), K.segmentos(bajo ? 6 : 10)), Object.assign({}, op, { pos }));
      },
      // perfil lateral (z, y) extruido a lo ancho (x de −ancho/2 a ancho/2), con bisel
      perfil(canal, pts, ancho, op) {
        op = op || {};
        const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
        const b = op.bisel === undefined ? Math.min(0.15, ancho * 0.05) : op.bisel;
        const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, ancho - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: bajo ? 1 : 2, curveSegments: 8 });
        geo.translate(0, 0, -(ancho - 2 * b) / 2);
        geo.rotateY(-Math.PI / 2);          // (z_perfil → z, ancho → x)
        return t.add(canal, geo, op);
      },
      // planta (x, z) extruida en altura de y0 a y1
      planta(canal, pts, y0, y1, op) {
        op = op || {};
        const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1])));
        const b = op.bisel === undefined ? Math.min(0.12, (y1 - y0) * 0.08) : op.bisel;
        const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, y1 - y0 - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: bajo ? 1 : 2, curveSegments: 10 });
        geo.rotateX(-Math.PI / 2); geo.translate(0, y0 + b, 0);
        return t.add(canal, geo, op);
      },
      // barra recta de a a b (prisma cuadrado de grosor g)
      barra(canal, a, b, g, op) {
        const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), l = d.length();
        if (l < 1e-4) return null;
        const geo = new THREE.BoxGeometry(g, l, g);
        const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        geo.applyQuaternion(qq); geo.translate((A.x + Bv.x) / 2, (A.y + Bv.y) / 2, (A.z + Bv.z) / 2);
        return t.add(canal, geo, op || {});
      },
      // baranda sobre una polilínea [[x,y,z]]: pasamanos, listón medio y candeleros cada `paso`
      baranda(pts, op) {
        if (bajo) return;
        op = Object.assign({ alto: 1.05, paso: 1.6, g: 0.05, canal: "metal", color: "claro" }, op);
        for (let i = 0; i + 1 < pts.length; i++) {
          const a = pts[i], b = pts[i + 1], up = (p, h) => [p[0], p[1] + h, p[2]];
          t.barra(op.canal, up(a, op.alto), up(b, op.alto), op.g, { color: op.color });
          t.barra(op.canal, up(a, op.alto * 0.5), up(b, op.alto * 0.5), op.g * 0.7, { color: op.color });
          const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / op.paso));
          for (let k = 0; k < n; k++) { const u = k / n, p = [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]; t.barra(op.canal, p, up(p, op.alto), op.g * 0.8, { color: op.color }); }
        }
      },
      // farol: bombilla (luzNav o luzCub) + halo
      halos: { nav: [], cub: [] },
      farol(pos, color, op) {
        op = op || {};
        const grupo = op.grupo || "nav", c = K.color(color);
        t.esfera(grupo === "nav" ? "luzNav" : "luzCub", op.r || 0.18, pos, { color: c });
        t.halos[grupo].push({ pos, color: c, tam: op.tam || 1 });
      },
    };
    return t;
  };

  // huella en planta [[x, z]] de una superestructura: semiancho a, de zA (popa) a zF (frente); frente redondo
  // (fracción `curva` del semiancho que ocupa la curva del frente; 0 = recto) y esquinas de popa de radio rp.
  N.huella = function (a, zA, zF, o) {
    o = o || {};
    const cf = (o.curva === undefined ? 0.6 : o.curva) * a, rp = Math.min(o.rp === undefined ? a * 0.15 : o.rp, a * 0.9), n = 10, pts = [];
    const ap = o.estrecha ? a * o.estrecha : a;    // semiancho en la popa (trapecio)
    pts.push([ap - rp, zA]);
    for (let k = 0; k <= n; k++) { const q = (k / n) * Math.PI / 2; pts.push([ap - rp + rp * Math.sin(q), zA + rp - rp * Math.cos(q)]); }
    if (cf > 0.01) {
      pts.push([a, zF - cf]);
      for (let k = 1; k <= n * 2; k++) { const q = (k / (n * 2)) * Math.PI; pts.push([a * Math.cos(q), zF - cf + cf * Math.sin(q)]); }
    } else { pts.push([a, zF], [-a, zF]); }
    for (let k = 0; k <= n; k++) { const q = (k / n) * Math.PI / 2; pts.push([-(ap - rp + rp * Math.cos(q)), zA + rp - rp * Math.sin(q)]); }
    return pts;
  };
  // ojos de buey en una fila sobre el costado del casco (discos con emisión: canal "ojos")
  N.ojos = function (t, casco, y, z0, z1, paso, r) {
    if (t.bajo) return;
    for (let z = z0; z <= z1; z += paso) for (const s of [1, -1]) {
      const x = casco.hw(z, y) + 0.01, x2 = casco.hw(z + 0.5, y), ang = Math.atan2(x2 - x, 0.5);
      t.cil("ojos", r, 0.06, [s * x, y, z], { rot: [0, s * -ang / G, s * 90], seg: 10 });
    }
  };
  // rótulo pintado (nombre o numeral inventado) como calcomanía plana: pos, rumbo (°), alto (m)
  N.rotulo = function (K, padre, texto, pos, rumbo, alto, color, op) {
    if (!texto) return null;
    op = op || {};
    const s = String(texto), wpx = Math.max(64, s.length * 70 + 40), tx = K.V.textura(wpx, 128, (c, w, h) => {
      c.clearRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = `${op.peso || 700} 104px ${op.fuente || "Arial, sans-serif"}`;
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, w / 2, h / 2 + 4);
    });
    const m = new THREE.MeshStandardMaterial({ map: tx, color: K.color(color), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
    const geo = new THREE.PlaneGeometry(alto * (wpx / 128), alto);
    if (op.suelo) geo.rotateX(-Math.PI / 2);
    const me = new THREE.Mesh(geo, m); me.position.set(pos[0], pos[1], pos[2]); me.rotation.y = (rumbo || 0) * G; me.renderOrder = 1;
    me.name = "flota-rotulo"; padre.add(me);
    return me;
  };

  // habilitación de un mercante: bloque de pisos con ventanas, puente con alerones (de banda a banda) y mástil.
  // o: {z (centro), largo, a (semiancho), y0, pisos, alto (por piso), alerones (semiancho), color, mastil (m)}
  N.habilitacion = function (t, o) {
    const pisos = o.pisos, h = o.alto || 2.8, y1 = o.y0 + pisos * h, zA = o.z - o.largo / 2, zF = o.z + o.largo / 2;
    t.planta("fachada:ventana", N.huella(o.a, zA, zF, { curva: 0, rp: 0.6 }), o.y0, y1, { color: o.color });
    const yp = y1 + 3.2;
    t.planta("fachada:puente", N.huella(o.a * 0.92, zF - Math.min(9, o.largo * 0.6), zF + 0.4, { curva: 0, rp: 0.4 }), y1, yp, { color: o.color });
    t.caja("pintura", [-o.alerones, o.alerones], [y1 - 0.2, y1 + 0.4], [zF - 4.2, zF + 0.2], { color: o.color });
    t.caja("fachada:puente", [o.a * 0.92, o.alerones], [y1 + 0.4, yp - 0.4], [zF - 3.4, zF + 0.1], { color: o.color, r: 0.1 });
    t.caja("fachada:puente", [-o.alerones, -o.a * 0.92], [y1 + 0.4, yp - 0.4], [zF - 3.4, zF + 0.1], { color: o.color, r: 0.1 });
    t.caja("pintura", [-o.a * 0.95, o.a * 0.95], [yp, yp + 0.5], [zF - Math.min(9, o.largo * 0.6) - 0.3, zF + 0.7], { color: o.color });
    const tope = [0, yp + (o.mastil || 8), zF - 4];
    t.barra("metal", [0, yp + 0.5, zF - 4], tope, 0.4, { color: o.color });
    t.barra("metal", [-2.6, yp + (o.mastil || 8) * 0.7, zF - 4], [2.6, yp + (o.mastil || 8) * 0.7, zF - 4], 0.25, { color: o.color });
    return { y1, yp, zF, tope, babor: [o.alerones, yp - 0.6, zF - 1.5], estribor: [-o.alerones, yp - 0.6, zF - 1.5] };
  };
  // radar giratorio (grupo propio para que gire): barra con pedestal; pos en coordenadas del barco
  N.radar = function (K, padre, pos, largo, rpm) {
    const r = new THREE.Group(); r.position.set(pos[0], pos[1], pos[2]); r.userData.rpm = rpm || 22;
    r.add(K.malla(new THREE.BoxGeometry(largo, largo * 0.07, largo * 0.09), K.mat("plastico", "claro")));
    const pie = K.malla(new THREE.CylinderGeometry(largo * 0.05, largo * 0.06, largo * 0.12, 10), K.mat("metal", "oscuro")); pie.position.y = -largo * 0.08; r.add(pie);
    padre.add(r);
    return r;
  };
  // hélice (grupo que gira en z): n palas, radio r; pos en coordenadas del barco
  N.helice = function (K, padre, pos, r, n, op) {
    op = op || {};
    const h = new THREE.Group(); h.position.set(pos[0], pos[1], pos[2]); h.userData.paso = op.paso || r * 2.2; h.userData.sentido = op.sentido || 1;
    const m = K.mat("metal", op.color || "#b98a4a", { roughness: 0.3 });
    const cubo = K.malla(new THREE.SphereGeometry(r * 0.22, 12, 8), m, false); cubo.scale.z = 1.6; h.add(cubo);
    for (let k = 0; k < (n || 4); k++) {
      const pala = K.malla(new THREE.SphereGeometry(1, 10, 6), m, false); pala.scale.set(r * 0.42, r * 0.5, r * 0.06);
      const brazo = new THREE.Group(); brazo.rotation.z = (k / (n || 4)) * Math.PI * 2; pala.position.y = r * 0.52; pala.rotation.y = 0.45; brazo.add(pala); h.add(brazo);
    }
    padre.add(h);
    return h;
  };
  // timón (grupo que gira en y alrededor de su mecha), pala de alto × largo
  N.timon = function (K, padre, pos, alto, largo, color) {
    const r = new THREE.Group(); r.position.set(pos[0], pos[1], pos[2]);
    const pala = K.malla(new THREE.BoxGeometry(largo * 0.12, alto, largo), K.mat("pintura", color || "#7a2a22")); pala.position.z = -largo * 0.45; r.add(pala);
    padre.add(r);
    return r;
  };

  // ------------------------------------------------------------------ geometrías reutilizables
  // bote salvavidas cerrado (casco + techo redondeado), origen en su quilla, proa +z
  N.bote = function (t, L, pos, op) {
    op = op || {};
    const B = L * 0.34, H = L * 0.36, c = op.color || "secundario", rot = op.rot || [0, 0, 0];
    const bajo = t.bajo;
    const casco = new THREE.SphereGeometry(1, bajo ? 8 : 16, bajo ? 5 : 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    casco.scale(B / 2, H * 0.45, L / 2); casco.translate(0, H * 0.45, 0);
    t.add("pintura", casco, { pos, rot, color: op.colorCasco || "claro" });
    const techo = new THREE.SphereGeometry(1, bajo ? 8 : 16, bajo ? 4 : 7, 0, Math.PI * 2, 0, Math.PI / 2);
    techo.scale(B * 0.47, H * 0.55, L * 0.46); techo.translate(0, H * 0.45, 0);
    t.add("pintura", techo, { pos, rot, color: c });
  };

  // ------------------------------------------------------------------ olas: de dónde sale la altura del agua
  // agua: null (mar propio determinista) | número (nivel) | api de entorno (mar plano en y = −0,22) | api de
  // terreno o bioma (réplica exacta de su oleaje Gerstner) | objeto con olaEn(x, z, t) → y del agua (extensión
  // para una pieza `oceano`: si expone olaEn, se usa tal cual).
  N.fuenteOlas = function (agua, op) {
    op = op || {};
    const dirO = (op.direccionOlas || 0) * G;
    const propio = (amp) => {
      const comp = [[72, 0.42, 0], [41, 0.26, 0.5], [24, 0.15, -0.6], [13.5, 0.08, 1.1], [7.5, 0.04, -1.3]];
      const W = comp.map(([lam, a, da], i) => { const k = (2 * Math.PI) / lam, d = dirO + da; return { k, a, w: Math.sqrt(9.8 * k), dx: Math.sin(d), dz: Math.cos(d), f: i * 1.9 + 0.7 }; });
      return (x, z, t, mar) => { let y = 0; for (const c of W) y += c.a * Math.sin(c.k * (c.dx * x + c.dz * z) - c.w * t + c.f); return y * mar * amp; };
    };
    const fuente = agua && typeof agua.olaEn === "function" ? agua : agua && agua.terreno && typeof agua.terreno.olaEn === "function" && agua.terreno.nivelAgua != null ? agua.terreno : null;
    if (fuente) {      // `oceano`, o `terreno`/`bioma` con agua (api.olaEn: el mismo oleaje que se ve)
      const nivel = typeof fuente.nivelAgua === "number" ? fuente.nivelAgua : 0;
      return { nivel, plano: false, ola: (x, z, t) => { const y = fuente.olaEn(x, z, t); return y == null ? 0 : y - nivel; }, tipo: "externa" };
    }
    const ter = agua && (agua.terreno && agua.terreno.nivelAgua != null ? agua.terreno : agua.nivelAgua != null ? agua : null);
    if (ter) {
      const dir = (op.direccionOlas != null ? op.direccionOlas : agua.direccionViento != null ? agua.direccionViento : ter.direccion != null ? ter.direccion : 0) * G;
      const uDx = Math.sin(dir), uDz = Math.cos(dir), lejos = Math.min((ter.radio || 1000) * 0.5, 650);
      const comp = [];
      for (let i = 0; i < 5; i++) {
        const ang = (i - 2) * 0.38 + Math.sin(i * 2.3) * 0.2;
        let dx = uDx * Math.cos(ang) - uDz * Math.sin(ang), dz = uDx * Math.sin(ang) + uDz * Math.cos(ang);
        const l = Math.hypot(dx, dz); dx /= l; dz /= l;
        const lam = 34 / (1 + i * 0.62), k = (2 * Math.PI) / lam;
        comp.push({ dx, dz, k, c: Math.sqrt(9.8 / k), a: 0.55 / (1 + i * 0.9), f: i * 1.7 });
      }
      const cam = op.V && op.V.camara;
      return {
        nivel: ter.nivelAgua, plano: false, tipo: "terreno",
        ola(x, z, t) {
          const ole = Math.max(0, ter.oleaje), tt = t * (ter.viento == null ? 1 : ter.viento);
          let at = 1;
          if (ter.profundidadEn) at *= suave(0, 0.35, clamp(ter.profundidadEn(x, z) / 8, 0, 1));
          if (cam) at *= 1 - suave(lejos * 0.45, lejos, Math.hypot(x - cam.position.x, z - cam.position.z));
          let y = 0; for (const c of comp) y += c.a * ole * Math.sin(c.k * (c.dx * x + c.dz * z - c.c * tt) + c.f);
          return y * at;
        },
      };
    }
    if (agua && agua.partes && "mar" in agua.partes) {
      // entorno: su mar es un plano en y = −0,22 (constante interna NIVEL_MAR de entorno.js) con olas solo de normal
      return { nivel: agua.partes.mar ? agua.partes.mar.position.y : 0, plano: true, ola: propio(0.6), tipo: "entorno" };
    }
    return { nivel: typeof agua === "number" ? agua : op.nivel || 0, plano: !op.parche, ola: propio(1), tipo: "propio" };
  };

  // ------------------------------------------------------------------ ruta (recorrer): trapecio de velocidad
  N.ruta = function (o, defs) {
    o = Object.assign({ t0: 0, velocidad: defs.vRef, arranque: defs.arranque, curva: true }, o || {});
    const pts = o.puntos.map((p) => new THREE.Vector3(p[0], 0, p[1]));
    const c = o.curva && pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5) : new THREE.CurvePath();
    if (!(o.curva && pts.length > 2)) for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
    const largo = c.getLength(), a = Math.min(o.arranque, (largo / o.velocidad) * 0.9);
    const dur = largo / o.velocidad + a, vmax = largo / Math.max(dur - a, 1e-6);
    const dist = (t) => {
      const tau = clamp(t - o.t0, 0, dur);
      let d;
      if (tau < a) d = (0.5 * vmax * tau * tau) / a;
      else if (tau < dur - a) d = 0.5 * vmax * a + vmax * (tau - a);
      else { const qq = dur - tau; d = largo - (0.5 * vmax * qq * qq) / Math.max(a, 1e-6); }
      return clamp(d, 0, largo);
    };
    const vel = (t) => { const tau = t - o.t0; if (tau <= 0 || tau >= dur) return 0; if (tau < a) return (vmax * tau) / a; if (tau > dur - a) return (vmax * (dur - tau)) / a; return vmax; };
    const P = new THREE.Vector3(), Tg = new THREE.Vector3();
    const en = (t) => {
      const d = dist(t), u = clamp(d / largo, 0, 1);
      c.getPointAt(u, P); c.getTangentAt(clamp(u, 1e-4, 1 - 1e-4), Tg);
      return { x: P.x, z: P.z, h: Math.atan2(Tg.x, Tg.z), v: vel(t), d };
    };
    return { en, dist, vel, largo, dur, t0: o.t0, t1: o.t0 + dur, o };
  };

  // ------------------------------------------------------------------ el barco completo
  // def: {L, B, T, F, alturaMax, casco (P de N.casco), vRef (m/s de crucero), arranque (s), inercia (s de retraso
  //   del balanceo al virar), escora: {k (° por m/s² de aceleración lateral), max, haciaDentro}, planeo {vHump,
  //   trim, tope, sube}, bigote {z, largo, ancho}, estela {ancho, largo}, construir(t, ctx) → {radares, helices,
  //   timones, chimeneas, puestos, actualizar(t, api, estado)}, cb (coef. de bloque), sub (submarino)}
  N.barco = function (K, op, def) {
    const V = K.V, L = def.L, B = def.B, T = def.T;
    const g = new THREE.Group(); g.name = op.variante || def.nombre || "barco";
    const mov = new THREE.Group(); mov.name = "flota-mov"; g.add(mov);
    const bajo = op.detalle === "bajo";
    const noche = /nocturno/.test(K.tema.nombre);
    const nivelLuz = (x) => (x === null || x === undefined ? (noche ? 1 : 0) : x);

    // materiales del barco
    const conVC = (rol, extra) => K.mat(rol, "#ffffff", Object.assign({ vertexColors: true }, extra || {}));
    const M = {
      pintura: conVC("pintura", { clearcoat: 0.25, clearcoatRoughness: 0.35, roughness: 0.48 }),
      mate: conVC("mate"),
      metal: conVC("metal", { roughness: 0.38 }),
      vidrio: K.mat("vidrio", "vidrio", { vertexColors: false }),
      luzNav: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      luzCub: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    };
    M.casco = bajo ? M.pintura : conVC("pintura", { clearcoat: 0.3, clearcoatRoughness: 0.3, roughness: 0.42 });
    M.ojos = K.mat("pintura", "#ffffff", { vertexColors: true, color: K.mezcla("claro", "neutro", 0.25), emissive: "#ffc27a", emissiveIntensity: 0, roughness: 0.2, unico: true });
    const fachadas = {};
    const t = N.taller(K, { detalle: op.detalle });
    const ctx = { K, op, t, M, def, bajo, noche, g, mov, fachada: (estilo) => "fachada:" + estilo };

    // casco
    let casco = null;
    if (def.casco) {
      casco = N.casco(K, Object.assign({ L, B, T, F: def.F }, def.casco, { estaciones: (def.casco.estaciones || 64) * (bajo ? 0.45 : 1), filas: (def.casco.filas || 7) * (bajo ? 0.6 : 1), filasPantoque: bajo ? 3 : def.casco.filasPantoque }));
      ctx.casco = casco;
      const mc = K.malla(casco.geo, M.casco); mc.name = "casco"; mov.add(mc);
    }
    const extra = def.construir ? def.construir(t, ctx) || {} : {};

    // fusionar canales
    const mallas = {};
    for (const nombre in t.canales) {
      const lista = t.canales[nombre];
      if (!lista.length) continue;
      let geo = K.fusionar(lista);
      let mat = M[nombre];
      if (nombre.indexOf("fachada:") === 0) {
        const estilo = nombre.slice(8), tx = N.texFachada(K, estilo, op.semilla);
        N.uvFachada(geo, tx.ancho, tx.alto, def.yFachada || 0);
        mat = fachadas[estilo] = K.mat("pintura", "#ffffff", { vertexColors: true, map: tx.mapa, emissiveMap: tx.emision, emissive: "#ffffff", emissiveIntensity: 0, roughness: 0.5, clearcoat: 0.15, unico: true });
      }
      const m = K.malla(geo, mat || M.pintura, !/^luz/.test(nombre));
      m.name = "flota-" + nombre;
      if (/^luz/.test(nombre)) { m.castShadow = false; m.receiveShadow = false; }
      mov.add(m); mallas[nombre] = m;
    }
    // halos de las luces (Points, uno por grupo)
    const halos = {};
    const tamHalo = def.tamHalo || clamp(L * 0.012, 0.35, 5);
    for (const gr of ["nav", "cub"]) {
      const lista = t.halos[gr];
      if (!lista.length) continue;
      const pg = new THREE.BufferGeometry(), pp = [], pc = [];
      for (const h of lista) { pp.push(...h.pos); pc.push(h.color.r, h.color.g, h.color.b); }
      pg.setAttribute("position", new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute("color", new THREE.Float32BufferAttribute(pc, 3));
      const pm = new THREE.PointsMaterial({ size: tamHalo * (gr === "cub" ? 1.4 : 1), map: N.texHalo(K), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, opacity: 0 });
      const pts = new THREE.Points(pg, pm); pts.name = "flota-halos-" + gr; pts.frustumCulled = false; pts.renderOrder = 5;
      mov.add(pts); halos[gr] = pts;
    }

    // parche de agua (estudio y hojas): disco de mar que se desvanece en el borde
    const fuente = N.fuenteOlas(op.agua, Object.assign({}, op, { V, parche: !!op.parche }));
    if (op.parche) {
      const R = op.parche === true ? Math.max(L * 0.62 + B, 2.5) : op.parche, n = 64, m = 10, fx = Math.min(1, (B * 2.4 + L * 0.12) / R);
      const pg = new THREE.BufferGeometry(), pp = [], pc = [], idx = [];
      const cA = K.mezcla("#1c6585", "oscuro", noche ? 0.55 : 0.2);
      for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) {
        const r = (R * j) / m, a = (i / n) * Math.PI * 2;
        pp.push(Math.cos(a) * r * fx, 0, Math.sin(a) * r);
        pc.push(cA.r, cA.g, cA.b, 1 - suave(0.45, 1, j / m));
      }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
      pg.setAttribute("position", new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute("color", new THREE.Float32BufferAttribute(pc, 4)); pg.setIndex(idx); pg.computeVertexNormals();
      const pm = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.32, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      pm.envMapIntensity = 0.45;
      const parche = new THREE.Mesh(pg, pm); parche.name = "flota-parche"; parche.renderOrder = -1; parche.receiveShadow = true;
      g.add(parche);
    }

    // estela (mundo → local del grupo, sin seguir el cabeceo) y bigote de proa
    const est = def.estela === false || op.estela === false ? null : N.estela(K, g, Object.assign({ L, B, vRef: def.vRef, bajo }, def.estela || {}));
    const big = def.bigote === false || op.estela === false ? null : N.bigote(K, g, Object.assign({ L, B, vRef: def.vRef }, def.bigote || {}));
    // humo de chimeneas y rocío de planeo
    const humo = extra.chimeneas && extra.chimeneas.length && !bajo ? N.humo(K, g, extra.chimeneas, { L }) : null;
    const roc = def.rocio && !bajo && op.estela !== false ? N.rocio(K, g, Object.assign({ L, B, vRef: def.vRef }, def.rocio)) : null;

    // ---------------------------------------------------------------- api
    const api = {
      velocidad: 0, giro: 0, escora: 0, trimado: 0, mar: op.mar === undefined ? 1 : op.mar, flotar: 1, estela: 1,
      luces: nivelLuz(op.luces), ventanas: nivelLuz(op.ventanas), focos: nivelLuz(op.focos), humo: op.humo ? 1 : 0, radar: 1,
      viento: op.viento === undefined || op.viento === null ? 4 : op.viento, direccionViento: op.direccionViento || 0,
      nivel: fuente.nivel, fuente,
    };
    api.medidas = Object.assign({ eslora: L, manga: B, calado: T, francobordo: def.F, puntal: T + def.F, alturaMax: def.alturaMax,
      toneladas: Math.round((def.cb || 0.65) * L * B * T * 1.025) }, def.medidas || {}, extra.medidas || {});
    let ruta = null;
    api.recorrer = function (o) { ruta = N.ruta(o, { vRef: def.vRef, arranque: def.arranque }); return { t1: ruta.t1, largo: ruta.largo }; };
    api.puestos = extra.puestos || {};
    api.montar = function (obj, puesto, o) {
      const P = typeof puesto === "string" ? api.puestos[puesto] : puesto;
      const g0 = obj && obj.isObject3D ? obj : obj.grupo;
      if (!P || !g0) { console.warn("[flota] puesto desconocido: " + puesto); return api; }
      mov.add(g0); g0.position.set(P.pos[0], P.pos[1], P.pos[2]); g0.rotation.set(0, ((P.rumbo || 0) + ((o && o.giro) || 0)) * G, 0);
      return api;
    };
    api.aMundo = (p) => { mov.updateWorldMatrix(true, false); return new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(mov.matrixWorld); };
    api.estado = { v: 0, omega: 0, heave: 0, cabeceo: 0, balance: 0 };
    api.partes = Object.assign({ mov, casco: mov.getObjectByName("casco"), mallas, halos, estela: est && est.malla, bigote: big && big.malla, fachadas }, extra.partes || {});
    api.grupo = g;
    if (extra.api) Object.assign(api, extra.api);
    if (op.apoyo === "quilla") mov.position.y = T;

    // ---------------------------------------------------------------- cuadro
    const dt = 1 / 30;
    const estadoEn = (tt) => {
      if (ruta) return ruta.en(tt);
      return null;
    };
    const omegaEn = (tt) => {
      if (!ruta) return api.giro * G;
      const a = ruta.en(tt - 0.25), b = ruta.en(tt + 0.25);
      return envolver(b.h - a.h) / 0.5;
    };
    K.alCuadro((tt) => {
      let v, om, acc;
      const inerc = def.inercia || 1;
      if (ruta) {
        const s = ruta.en(tt);
        g.position.x = s.x; g.position.z = s.z; g.rotation.y = s.h;
        v = s.v;
        om = 0; for (let k = 0; k < 4; k++) om += omegaEn(tt - (inerc * k) / 3) / 4;
        acc = (ruta.vel(tt + 0.2) - ruta.vel(tt - 0.2)) / 0.4;
      } else { v = api.velocidad; om = api.giro * G; acc = 0; }
      if (op.apoyo !== "quilla") g.position.y = fuente.nivel;
      const ve = v * api.estela;
      // olas: muestreo en proa, popa, babor, estribor y centro
      let heave = 0, cab = 0, bal = 0;
      if (op.apoyo !== "quilla" && api.flotar > 0) {
        const ch = Math.cos(g.rotation.y), sh = Math.sin(g.rotation.y), gx = g.position.x, gz = g.position.z;
        const W = (lx, lz) => fuente.ola(gx + lx * ch + lz * sh, gz - lx * sh + lz * ch, tt, api.mar);
        const lz = L * 0.4, lx = B * 0.45;
        const hp = W(0, lz), hs = W(0, -lz), hb = W(lx, 0), he = W(-lx, 0), hc = W(0, 0);
        heave = (hp + hs + hb + he + hc) / 5 * (fuente.plano ? 0.3 : 1);
        cab = Math.atan2(hp - hs, 2 * lz) / G;
        bal = Math.atan2(hb - he, 2 * lx) / G;
        const Tr = clamp(2 + 0.42 * B, 2.4, 24), amp = (fuente.tipo === "terreno" ? 0.6 : 1) * api.mar * 2.4 * clamp(4.5 / B, 0.08, 1.6);
        bal += amp * Math.sin((2 * Math.PI * tt) / Tr + (op.semilla || 0)) * (def.sub ? 0.3 : 1);
        heave *= api.flotar; cab *= api.flotar; bal *= api.flotar;
      }
      // escora al virar (buques hacia fuera, lanchas planeando hacia dentro) y asiento por aceleración/planeo
      const es = def.escora || { k: 6, max: 5 };
      const alat = v * om;
      let heel = clamp(es.k * alat, -es.max, es.max) * (es.haciaDentro ? -1 : 1);
      let trim = -(def.squat || 0.2) * clamp(acc, -2, 2), lift = 0;
      if (def.planeo) {
        const pl = def.planeo, vh = pl.vHump;
        const hump = Math.exp(-Math.pow((v - vh) / (vh * 0.45), 2)), plano = suave(vh * 0.6, vh * 1.7, v);
        trim = pl.joroba * hump + pl.trim * plano + 1.2 * clamp(acc, -1, 3) * (1 - plano * 0.5);
        lift = pl.sube * plano;
        api.estado.planeo = plano;
      }
      api.estado.v = v; api.estado.omega = om; api.estado.heave = heave; api.estado.cabeceo = cab; api.estado.balance = bal;
      const inc = extra.inclinar ? extra.inclinar(tt, api, { v, om, acc }) : null;
      if (op.apoyo !== "quilla") mov.position.y = heave + lift + (extra.dy ? extra.dy() : 0);
      mov.rotation.set(-(cab + trim + api.trimado + (inc ? inc.cab : 0)) * G, 0, (bal + heel + api.escora + (inc ? inc.bal : 0)) * G);
      // estela, bigote, rocío y humo
      if (est) est.actualizar(tt, { ruta, v: ve, gpos: g.position, h: g.rotation.y, fuente, mar: api.mar });
      if (big) big.actualizar(ve, tt);
      if (roc) roc.actualizar(tt, v * api.estela, api.estado.planeo || 0);
      if (humo) humo.actualizar(tt, { v, h: g.rotation.y, viento: api.viento, dirViento: api.direccionViento, humo: api.humo });
      // luces
      M.luzNav.color.setScalar(api.luces > 0 ? 0.25 + 2.2 * clamp(api.luces, 0, 1) : 0.06);
      M.luzCub.color.setScalar(api.focos > 0 ? 0.3 + 1.8 * clamp(api.focos, 0, 1) : 0.08);
      if (halos.nav) halos.nav.material.opacity = clamp(api.luces, 0, 1) * 0.9;
      if (halos.cub) halos.cub.material.opacity = clamp(api.focos, 0, 1) * 0.7;
      for (const k in fachadas) fachadas[k].emissiveIntensity = clamp(api.ventanas, 0, 2) * K.tema.brillo * 0.75;
      M.ojos.emissiveIntensity = clamp(api.ventanas, 0, 2) * K.tema.brillo * 0.9;
      // radares, hélices, timones
      if (extra.radares) for (const r of extra.radares) r.rotation.y = tt * (r.userData.rpm || 20) * 6 * G * api.radar;
      api.distancia = ruta ? ruta.dist(tt) : v * tt;
      if (extra.helices) for (const h of extra.helices) h.rotation.z = (api.distancia / (h.userData.paso || 3)) * 2 * Math.PI * (h.userData.sentido || 1);
      if (extra.timones) for (const r of extra.timones) r.rotation.y = clamp(-om / G * 2.5, -35, 35) * G;
      if (extra.actualizar) extra.actualizar(tt, api, { v, om, acc });
    });
    void estadoEn; void dt;
    return api;
  };

  // ------------------------------------------------------------------ estela (Kelvin + rastro turbulento)
  N.estela = function (K, g, o) {
    const M = o.bajo ? 18 : 44, cols = 13, L = o.L, B = o.B;
    const largo = o.largo || clamp(L * 3.2, 45, 1300);
    const Tmax = largo / Math.max(o.vRef, 1);
    const n = (M + 1) * cols;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 4), uv = new Float32Array(n * 2), idx = [];
    for (let i = 0; i < M; i++) for (let j = 0; j < cols - 1; j++) { const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1; idx.push(a, c, b, b, c, d); }
    for (let i = 0; i < n; i++) { col[i * 4] = 1; col[i * 4 + 1] = 1; col[i * 4 + 2] = 1; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 4)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ map: N.texEspuma(K), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, fog: true, side: THREE.DoubleSide });
    mat.color.setScalar(/nocturno/.test(K.tema.nombre) ? 0.55 : 1);
    const malla = new THREE.Mesh(geo, mat); malla.name = "flota-estela"; malla.frustumCulled = false; malla.renderOrder = 2;
    g.add(malla);
    const sem = Math.tan(19.47 * G), tile = Math.max(B * 1.6, 3), alto = o.altura == null ? clamp(L * 0.0006, 0.02, 0.12) : o.altura;
    const perfil = [-1, -0.96, -0.9, -0.55, -1.0001, -0.5, 0, 0.5, 1.0001, 0.55, 0.9, 0.96, 1];   // marcas: ±1.0001 = borde del núcleo
    const aBase = [0, 0.7, 0.12, 0.08, 0.35, 0.8, 0.9, 0.8, 0.35, 0.08, 0.12, 0.7, 0];
    const cosH = (h) => Math.cos(h), sinH = (h) => Math.sin(h);
    return {
      malla,
      actualizar(t, s) {
        const { ruta, gpos, h, fuente } = s;
        const ch = cosH(h), sh = sinH(h);
        const v0 = Math.max(s.v, 0);
        for (let i = 0; i <= M; i++) {
          const tau = Tmax * Math.pow(i / M, 1.5);
          let px, pz, hh, vv, dd;
          if (ruta) { const e = ruta.en(t - tau); px = e.x; pz = e.z; hh = e.h; vv = e.v; dd = e.d; }
          else { px = gpos.x - Math.sin(h) * v0 * tau; pz = gpos.z - Math.cos(h) * v0 * tau; hh = h; vv = v0; dd = v0 * (t - tau); }
          // punto de popa en ese instante
          px -= Math.sin(hh) * L * 0.47; pz -= Math.cos(hh) * L * 0.47;
          const viaje = (ruta ? s.ruta.dist(t) - dd : v0 * tau) + L * 0.2;
          const hwK = B * 0.45 + viaje * sem, core = Math.min(B * 0.42 + viaje * 0.03, hwK * 0.8);
          const fade = Math.pow(1 - i / M, 1.3) * clamp(vv / Math.max(o.vRef * 0.6, 0.5), 0, 1.3);
          const nx = Math.cos(hh), nz = -Math.sin(hh);       // normal lateral (hacia babor)
          for (let j = 0; j < cols; j++) {
            const c = perfil[j], ac = Math.abs(c);
            const lat = ac > 1 ? Math.sign(c) * core : ac <= 0.5 ? c * 2 * core * 0.5 : c * hwK;
            const wx = px + nx * lat, wz = pz + nz * lat;
            const dx = wx - gpos.x, dz = wz - gpos.z;
            const k = (i * cols + j);
            pos[k * 3] = dx * ch - dz * sh;
            pos[k * 3 + 2] = dx * sh + dz * ch;
            pos[k * 3 + 1] = fuente.ola(wx, wz, t, s.mar) * (fuente.plano ? 0 : 1) + alto;
            const arms = j === 1 || j === 11 ? suave(0, 0.15, i / M) : 1;
            col[k * 4 + 3] = aBase[j] * fade * arms * (i === 0 ? 0 : 1);
            uv[k * 2] = lat / tile; uv[k * 2 + 1] = (dd + L * 0.47) / tile;
          }
        }
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.attributes.uv.needsUpdate = true;
        malla.visible = v0 > 0.01 || !!(ruta && t > ruta.t0 && t < ruta.t1 + Tmax);
      },
    };
  };

  // bigote de proa: dos láminas de espuma que abren desde la roda; tamaño y opacidad según la velocidad
  N.bigote = function (K, g, o) {
    const L = o.L, B = o.B, z0 = o.z == null ? L * 0.48 : o.z, largo = o.largo || L * 0.32, ancho = o.ancho || B * 0.75;
    const nI = 10, nJ = 4, pos = [], col = [], uv = [], idx = [];
    for (const s of [1, -1]) {
      const base = pos.length / 3;
      for (let i = 0; i <= nI; i++) for (let j = 0; j <= nJ; j++) {
        const u = i / nI, w = j / nJ;
        const xHull = (B / 2) * Math.pow(Math.min(1, u * 2.4), 0.6);
        const x = s * (xHull * (1 - w) + (xHull + ancho * u * 0.9 + ancho * 0.1 * Math.sin(u * 3)) * w);
        const z = z0 - largo * u;
        pos.push(x, 0, z);
        col.push(1, 1, 1, (1 - u) * (1 - w * 0.75) * (u < 0.06 ? u / 0.06 : 1));
        uv.push(x / (B * 0.6), z / (B * 0.6));
      }
      for (let i = 0; i < nI; i++) for (let j = 0; j < nJ; j++) { const a = base + i * (nJ + 1) + j, b = a + 1, c = a + nJ + 1, d = c + 1; if (s > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 4)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ map: N.texEspuma(K), vertexColors: true, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, side: THREE.DoubleSide });
    mat.color.setScalar(/nocturno/.test(K.tema.nombre) ? 0.6 : 1);
    const malla = new THREE.Mesh(geo, mat); malla.name = "flota-bigote"; malla.renderOrder = 3; malla.position.y = clamp(L * 0.0008, 0.03, 0.15);
    g.add(malla);
    return {
      malla,
      actualizar(v) {
        const r = clamp(v / o.vRef, 0, 1.6);
        mat.opacity = clamp(Math.pow(r, 1.2) * 0.95, 0, 1);
        malla.scale.set(0.5 + 0.6 * r, 1, 0.45 + 0.7 * r);
        malla.position.z = z0 * (1 - (0.45 + 0.7 * r)) ;
        malla.visible = r > 0.02;
      },
    };
  };

  // rocío de planeo: gotas que salen de los pantoques (z = o.z) hacia fuera y atrás y caen; ∝ velocidad × planeo
  N.rocio = function (K, g, o) {
    const n = o.n || 220, pos = new Float32Array(n * 3), col = new Float32Array(n * 4);
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 4));
    const mat = new THREE.PointsMaterial({ size: o.tam || clamp(o.B * 0.12, 0.08, 0.5), map: N.texHalo(K), vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat); pts.name = "flota-rocio"; pts.frustumCulled = false; pts.renderOrder = 4; g.add(pts);
    const vida = o.vida || 0.75, z0 = o.z == null ? o.L * 0.12 : o.z;
    return {
      actualizar(t, v, planeo) {
        const f = clamp(v / o.vRef, 0, 1.4) * (0.25 + 0.75 * planeo);
        pts.visible = f > 0.03;
        if (!pts.visible) return;
        for (let i = 0; i < n; i++) {
          const s = i % 2 ? 1 : -1, ph = K.hash(i, 91), a = ((t / vida + ph) % 1) * vida;
          const r1 = K.hash(i, 93), r2 = K.hash(i, 95), r3 = K.hash(i, 97);
          const vx = s * (1.6 + 3.2 * r1) * f, vy = (1.0 + 2.6 * r2) * f, vz = -(0.6 + 0.5 * r3) * v * 0.35;
          const zz = z0 - (o.L * 0.35) * r3;
          pos[i * 3] = s * o.B * 0.48 + vx * a; pos[i * 3 + 1] = 0.05 + vy * a - 4.9 * a * a; pos[i * 3 + 2] = zz + vz * a;
          if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 0.02;
          col[i * 4] = 1; col[i * 4 + 1] = 1; col[i * 4 + 2] = 1; col[i * 4 + 3] = clamp(f, 0, 1) * (1 - a / vida) * (0.4 + 0.6 * r2);
        }
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      },
    };
  };

  // humo de chimeneas: partículas deterministas que suben y derivan con el viento relativo
  N.humo = function (K, g, chimeneas, o) {
    const nPor = 44, n = nPor * chimeneas.length;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 4);
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 4));
    const c0 = K.mezcla("neutro", "oscuro", 0.35);
    const tam = clamp(o.L * 0.03, 1.2, 9);
    const mat = new THREE.PointsMaterial({ size: tam, map: N.texHalo(K), vertexColors: true, transparent: true, depthWrite: false, opacity: 0, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat); pts.name = "flota-humo"; pts.frustumCulled = false; pts.renderOrder = 4;
    g.add(pts);
    const vida = 9;
    return {
      actualizar(t, s) {
        mat.opacity = clamp(s.humo, 0, 1) * 0.55; pts.visible = s.humo > 0.01;
        if (!pts.visible) return;
        const wv = s.viento, wd = s.dirViento * G - s.h;          // viento en ejes del barco
        const wx = Math.sin(wd) * wv, wz = Math.cos(wd) * wv - s.v;
        chimeneas.forEach((c, ci) => {
          const r = c[3] || 1.5;
          for (let k = 0; k < nPor; k++) {
            const i = ci * nPor + k, fase = K.hash(i, 77), edad = (t / vida + fase) % 1, a = edad * vida;
            const sube = r * 2 + a * (2.2 + r * 0.4), abre = r * (0.3 + a * 0.5);
            pos[i * 3] = c[0] + wx * a * 0.8 + (K.hash(i, 3) - 0.5) * abre;
            pos[i * 3 + 1] = c[1] + sube - a * a * 0.02;
            pos[i * 3 + 2] = c[2] + wz * a * 0.8 + (K.hash(i, 5) - 0.5) * abre;
            const f = (1 - edad) * suave(0, 0.08, edad);
            const cl = 1 + edad * 0.6;
            col[i * 4] = Math.min(1, c0.r * cl); col[i * 4 + 1] = Math.min(1, c0.g * cl); col[i * 4 + 2] = Math.min(1, c0.b * cl); col[i * 4 + 3] = f;
          }
        });
        geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      },
    };
  };
})();

VMBiblioteca.definir("flota", /*META*/{
  "id": "flota",
  "nombre": "Flota (base común de embarcaciones y comparación de esloras)",
  "categoria": "vehiculos",
  "etiquetas": ["flota", "barcos", "embarcaciones", "comparacion", "escala", "eslora", "tamano", "mar", "naval"],
  "descripcion": "Base común de las embarcaciones (casco paramétrico, flotación, estela, luces, recorrer) y fila de barcos a escala real, de costado, para comparar esloras con rótulos.",
  "dimensiones": {"largo": 400, "ancho": 260, "alto": 75, "nota": "depende de los barcos de la fila"},
  "apoyo": "nivel del agua (y = 0), centro de la fila; proas hacia +z, la fila sobre x",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "barcos": {"defecto": ["lancha", "velero", "ferry", "crucero", "portacontenedores", "portaaviones"], "tipo": "lista"},
    "separacion": {"defecto": null, "tipo": "numero (m)"},
    "alinear": {"defecto": "popa", "tipo": "texto", "opciones": ["popa", "centro", "proa"]},
    "opciones": {"defecto": {}, "tipo": "objeto"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["por lista"],
  "presets": {
    "gigantes": {"barcos": ["crucero", "portacontenedores", "portaaviones", "petrolero"]},
    "pequenos": {"barcos": ["moto_agua", "bote_remos", "lancha", "velero", "yate", "remolcador"]}
  },
  "animaciones": ["las de cada barco (recorrer, luces…)"],
  "muestras": []
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, N = window.VMNaval;
  const PIEZA = {
    crucero: "barco_pasajeros", ferry: "barco_pasajeros", transatlantico: "barco_pasajeros",
    portacontenedores: "barco_carga", petrolero: "barco_carga", granelero: "barco_carga", remolcador: "barco_carga",
    portaaviones: "barco_guerra", destructor: "barco_guerra", fragata: "barco_guerra", submarino: "barco_guerra",
    lancha: "embarcacion_menor", velero: "embarcacion_menor", yate: "embarcacion_menor", bote_remos: "embarcacion_menor",
    bote_pesquero: "embarcacion_menor", moto_agua: "embarcacion_menor", bote_salvavidas: "embarcacion_menor",
  };
  const g = new THREE.Group(); g.name = "flota";
  const barcos = [], anclas = [];
  const hay = (id) => { try { return !!VMBiblioteca.meta(id); } catch (e) { return false; } };
  for (const b of op.barcos || []) {
    const d = typeof b === "string" ? { variante: b } : Object.assign({}, b);
    const pieza = d.pieza || PIEZA[d.variante];
    if (!pieza || !hay(pieza)) { console.warn(`[flota] «${d.variante}» necesita la pieza ${pieza || "?"} cargada; se salta`); continue; }
    delete d.pieza;
    const x = VMBiblioteca.crear(pieza, Object.assign({ en: V, tema: K.tema, agregar: false, semilla: op.semilla }, op.opciones || {}, d));
    g.add(x); barcos.push(x.api);
  }
  const ancho_ = (a) => a.medidas.mangaCubierta || a.medidas.manga;
  const sep = op.separacion == null ? 0.35 * Math.max(10, ...barcos.map(ancho_)) : op.separacion;
  let x = 0;
  const posiciones = [];
  barcos.forEach((a, i) => { const m = ancho_(a); if (i) x -= m / 2; posiciones.push(x); x -= m / 2 + sep; });
  const ancho = -x - sep, Lmax = Math.max(...barcos.map((a) => a.medidas.eslora));
  barcos.forEach((a, i) => {
    const m = a.medidas, z = op.alinear === "proa" ? Lmax / 2 - m.eslora / 2 : op.alinear === "centro" ? 0 : -Lmax / 2 + m.eslora / 2;
    a.grupo.position.set(posiciones[i] + ancho / 2, 0, z);
    anclas.push(new THREE.Vector3(posiciones[i] + ancho / 2, Math.max(1, (m.alturaMax || m.francobordo * 2) * 0.5), z + m.eslora * 0.42));
  });
  const api = { barcos, anclas, medidas: { ancho, largo: Lmax } };
  // rótulos anclados a la proa de cada barco; desplazamientos: lista de [dx, dy] en px (null = escalonados)
  api.rotular = function (o) {
    o = Object.assign({ desde: 0, hasta: Infinity, formato: (b) => `${b.grupo.name.replace(/_/g, " ")} · ${Math.round(b.medidas.eslora)} m` }, o);
    barcos.forEach((b, i) => {
      const p = anclas[i].clone(); g.localToWorld(p);
      const d = (o.desplazamientos && o.desplazamientos[i]) || [0, -90 - (i % 2) * 80];
      const r = { texto: o.formato(b), ancla: p, lado: o.lado || "auto", desde: o.desde + i * 0.15, hasta: o.hasta, clase: o.clase || "pildora" };
      if (o.en && o.en[i]) r.en = o.en[i]; else r.desplazamiento = d;
      V.rotulo(r);
    });
    return api;
  };
  api.grupo = g;
  return api;
});
