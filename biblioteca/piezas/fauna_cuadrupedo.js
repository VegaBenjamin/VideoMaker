/* BIBLIOTECA · fauna_cuadrupedo — base de cuadrúpedos por SECCIONES TRANSVERSALES (window.VMCuadrupedo).
 * La cargan perro, gato, felino_grande y elefante (fauna.js la carga sola si falta). Requiere fauna.js (VMFauna:
 * ojos, orejas, material de pelaje con patrones y motor de movimiento F.animal: andares, pisadas fijas, acciones).
 *
 * Método. La piel no se arma con volúmenes sumados: es un LOFT de anillos guiado por siluetas de referencia.
 *  1. Perfil lateral (datos de la especie, en unidades de la alzada A, frente +z, suelo y = 0): línea dorsal y
 *     ventral del tronco, el cuello y la cabeza, y el eje (línea media) desde la nuca hasta la punta de la cola.
 *     La cabeza se describe en su propio marco (x de la nuca 0 a la trufa 1, y arriba, en largos de cabeza H) y se
 *     coloca con su origen O (nuca) y su ángulo (nariz abajo +).
 *  2. Cuerpo: en cada estación del eje un anillo perpendicular al eje; su alto sale de cortar la normal con las
 *     líneas dorsal y ventral, su ancho de la tabla de anchos y su forma de una superelipse con parámetros
 *     anatómicos (nArriba: lomo redondo 2 … plano 3; nAbajo; quilla: pecho estrecho abajo; lomo: estrecha arriba).
 *  3. Patas: loft propio con secciones ovaladas por articulación ([t, delante, detrás, semiancho], t = 0 hombro o
 *     cadera, 1 codo o rodilla, 2 carpo o corvejón, 3 menudillo) y un pie en rebanadas horizontales (almohadilla con
 *     dedos, pezuña o pie de elefante). Cada pata se COSE al tronco: se quita un rectángulo de la malla del tronco
 *     (estaciones × ángulos, `hueco`) y su borde es el primer anillo de la pata; un relajado local funde la unión.
 *     Resultado: UNA malla continua (cabeza, cuello, tronco, cola y patas) con normales suaves, sin cortes.
 *  4. Mandíbula articulada (loft propio, hueso `mandibula`), orejas de lámina (VMFauna.oreja), ojos con párpados
 *     (VMFauna.ojo) asentados en una cuenca, relieves locales (cejas, pómulos, hombro…) y melena por mechones.
 *  5. Piel con pesos a un esqueleto compatible con VMFauna.animal (pelvis, lomo, tórax, cruz, cuello0…, cabeza,
 *     mandíbula, cola0…, escápula, húmero, radio, metacarpo, dedos; fémur, tibia, metatarso, pie) por distancia a lo
 *     largo de cada eje, con mezcla suave en las articulaciones.
 *
 * Especie nueva: VMCuadrupedo.construir(K, E, op) → api de VMFauna.animal (recorrer, sentarse, echarse, manada…).
 * E (todo en alzadas salvo A y lo que se indica):
 *   A (m) · peso · nombre
 *   cabeza: {O: [z, y] nuca, ang (° nariz abajo), H (largo), dorso: [[x, y] de la trufa a la nuca], vientre: [[x, y] de
 *     la trufa a la garganta: labio superior, comisura, ángulo de la mandíbula], eje: [[x, y] de la trufa a la nuca],
 *     ancho: [[x, semiancho]], nArriba / nAbajo / quilla: [[x, v]] o número, mand: {art: [x, y], secc: [[x, arriba,
 *     abajo, semiancho]] de atrás hacia el mentón}, trufa: x donde empieza, ojo: {x, y, l (lateral), r, lado°, arriba°,
 *     hundir}, relieves: [{p: [x, y, l], r, a}] (a > 0 abulta, < 0 hunde; simétricos), boca: {x0 comisura, y labio}}
 *   cuerpo: {dorso: [[z, y]] de la nuca a la raíz de la cola, vientre: [[z, y]] de la garganta a bajo la raíz de la cola,
 *     eje: [[z, y]] de la nuca a la raíz de la cola, ancho / nArriba / nAbajo / quilla / lomo: [[z, v]], relieves:
 *     [{p: [z, y, x], r, a}]}
 *   cola: {eje: [[z, y]] desde la raíz, radio: [[f, r]] (f 0 raíz … 1 punta), aplanar (alto/ancho)}
 *   trompa (opcional): {eje: [[z, y]] de la punta a la base (antes de la cabeza), radio: [[f, r]], arrugas}
 *   patas: {del, tras}: {J: [[z, y] × 4], x: [x0, x1, x2, x3], secc: [[t, delante, detras, semiancho]], tIni,
 *     hueco: {th: [°arriba, °abajo], margen}, pie: {tipo: "almohadilla" | "pezuna" | "columna", alto, delante, atras,
 *     ancho, centro, dedos}, n (superelipse)}
 *   huesos: {pelvis, lomo, torax, cruz: z en el eje; cuello: n; cola: n}
 *   orejas: parámetros de VMFauna.oreja + {p: [x, y, l] base en la cabeza, rot: [°, °, °], alerta, atras, abanico}
 *   pintar(i) → {c: [r, g, b], m (máscara de patrón), s (coordenada de rayas)}; i = {parte: cabeza | cuello | tronco |
 *     cola | trompa | pata | pie | mandibula | melena, x, y, z, nx, ny, nz (reposo, m), s (arco del eje en A desde la
 *     trufa), xc (x de cabeza), zc (z de cuerpo, A), fc (fracción de cola), th (ángulo del anillo), del, t, phi, h (A)}
 *   melena (opcional): {region: fn(i) → largo (A) o 0, n, ancho, colores, …}; extras(ctx) para piezas propias.
 * Costo: ~8–14 k vértices (alto), ~3–5 k (detalle "bajo"); se construye en 15–40 ms; una sola malla con piel.
 */
(function () {
  "use strict";
  if (window.VMCuadrupedo) return;
  const THREE = window.THREE, F = window.VMFauna;
  if (!F) throw new Error("[fauna_cuadrupedo] carga fauna.js antes");
  const C = (window.VMCuadrupedo = {});
  const G = Math.PI / 180;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mix = (a, b, u) => a + (b - a) * u;
  const suave = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const spow = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), e);
  C.clamp = clamp; C.mix = mix; C.suave = suave;

  // ------------------------------------------------------------------ curvas 2D (z, y) y tablas
  function crPunto(p0, p1, p2, p3, t) {
    const d = (a, b) => Math.max(1e-5, Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.5));
    const t0 = 0, t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3);
    const tt = t1 + (t2 - t1) * t;
    const L = (a, b, ta, tb) => { const w = (tt - ta) / (tb - ta); return [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]; };
    const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3);
    return L(L(A1, A2, t0, t2), L(A2, A3, t1, t3), t1, t2);
  }
  // polilínea densa (Catmull-Rom centrípeta) por los puntos de control
  function curva(P, n) {
    n = n || 16;
    const out = [], ext = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
    if (P.length < 2) return P.map((p) => [p[0], p[1]]);
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = i > 0 ? P[i - 1] : ext(P[0], P[1]), p3 = i < P.length - 2 ? P[i + 2] : ext(P[P.length - 1], P[P.length - 2]);
      for (let k = 0; k < n; k++) out.push(crPunto(p0, P[i], P[i + 1], p3, k / n));
    }
    out.push([P[P.length - 1][0], P[P.length - 1][1]]);
    return out;
  }
  C.curva = curva;
  function arcos(poly) { const s = [0]; for (let i = 1; i < poly.length; i++) s.push(s[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1])); return s; }
  function enArco(poly, S, s) {
    s = clamp(s, 0, S[S.length - 1]);
    let lo = 0, hi = S.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const w = (s - S[lo]) / Math.max(1e-9, S[hi] - S[lo]);
    return [mix(poly[lo][0], poly[hi][0], w), mix(poly[lo][1], poly[hi][1], w), lo + w];
  }
  // tabla [[x, v], …] → v(x): Hermite con tangentes de Catmull-Rom, sin rebasar en los extremos locales
  function tabla(arr, def) {
    if (arr === undefined || arr === null) return () => def;
    if (typeof arr === "number") return () => arr;
    const a = arr.slice().sort((p, q) => p[0] - q[0]), n = a.length;
    if (n === 1) return () => a[0][1];
    const m = a.map((p, k) => {
      if (k === 0 || k === n - 1) return 0;
      const d0 = a[k][1] - a[k - 1][1], d1 = a[k + 1][1] - a[k][1];
      if (d0 * d1 <= 0) return 0;
      return (a[k + 1][1] - a[k - 1][1]) / (a[k + 1][0] - a[k - 1][0]);
    });
    return (x) => {
      if (x <= a[0][0]) return a[0][1];
      if (x >= a[n - 1][0]) return a[n - 1][1];
      let i = 0; while (i < n - 2 && x > a[i + 1][0]) i++;
      const h = a[i + 1][0] - a[i][0], t = (x - a[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * a[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * a[i + 1][1] + (t3 - t2) * h * m[i + 1];
    };
  }
  C.tabla = tabla;
  // rayo p + t·d contra una polilínea → menor t > 0 (o Infinity)
  function rayo(poly, p, d) {
    let best = Infinity;
    for (let i = 0; i < poly.length - 1; i++) {
      const a = poly[i], b = poly[i + 1], ex = b[0] - a[0], ey = b[1] - a[1];
      const den = d[0] * ey - d[1] * ex; if (Math.abs(den) < 1e-12) continue;
      const qx = a[0] - p[0], qy = a[1] - p[1];
      const t = (qx * ey - qy * ex) / den, s = (qx * d[1] - qy * d[0]) / den;
      if (t > 1e-7 && s >= -1e-6 && s <= 1 + 1e-6 && t < best) best = t;
    }
    return best;
  }

  // ------------------------------------------------------------------ geometría: normales y relajado
  function normales(pos, idx, nv) {
    const n = new Float32Array(nv * 3);
    for (let f = 0; f < idx.length; f += 3) {
      const a = idx[f] * 3, b = idx[f + 1] * 3, c = idx[f + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
      const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; }
    }
    for (let i = 0; i < nv; i++) { const l = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) || 1; n[i * 3] /= l; n[i * 3 + 1] /= l; n[i * 3 + 2] /= l; }
    return n;
  }
  // Taubin (λ/μ) sobre los vértices marcados: funde uniones sin encoger
  function relajar(pos, idx, nv, peso, iters) {
    const vec = Array.from({ length: nv }, () => null);
    for (let f = 0; f < idx.length; f += 3) for (let e = 0; e < 3; e++) {
      const a = idx[f + e], b = idx[f + (e + 1) % 3];
      if (peso[a] > 0) (vec[a] || (vec[a] = new Set())).add(b);
      if (peso[b] > 0) (vec[b] || (vec[b] = new Set())).add(a);
    }
    const lista = []; for (let i = 0; i < nv; i++) if (peso[i] > 0 && vec[i]) lista.push([i, [...vec[i]]]);
    const tmp = new Float32Array(lista.length * 3);
    for (let it = 0; it < iters * 2; it++) {
      const lam = it % 2 === 0 ? 0.55 : -0.58;
      lista.forEach(([i, nb], k) => {
        let x = 0, y = 0, z = 0; for (const j of nb) { x += pos[j * 3]; y += pos[j * 3 + 1]; z += pos[j * 3 + 2]; }
        const w = lam * peso[i];
        tmp[k * 3] = pos[i * 3] + (x / nb.length - pos[i * 3]) * w; tmp[k * 3 + 1] = pos[i * 3 + 1] + (y / nb.length - pos[i * 3 + 1]) * w; tmp[k * 3 + 2] = pos[i * 3 + 2] + (z / nb.length - pos[i * 3 + 2]) * w;
      });
      lista.forEach(([i], k) => { pos[i * 3] = tmp[k * 3]; pos[i * 3 + 1] = tmp[k * 3 + 1]; pos[i * 3 + 2] = tmp[k * 3 + 2]; });
    }
  }

  // ------------------------------------------------------------------ malla en construcción (vértices con info)
  function Malla() {
    this.p = []; this.info = []; this.idx = []; this.w = [];
  }
  Malla.prototype.v = function (x, y, z, info, w) { this.p.push(x, y, z); this.info.push(info); this.w.push(w || null); return this.p.length / 3 - 1; };
  Malla.prototype.tri = function (a, b, c) { this.idx.push(a, b, c); };
  Malla.prototype.quad = function (a, b, c, d) { this.idx.push(a, b, c, a, c, d); };

  // ------------------------------------------------------------------ especie → perfiles en alzadas (marco del cuerpo)
  function preparar(E) {
    const cb = E.cabeza, H = cb.H, a = (cb.ang || 0) * G, O = cb.O;
    const hx = [Math.cos(a), -Math.sin(a)], hy = [Math.sin(a), Math.cos(a)];
    const deCab = (p) => [O[0] + H * (p[0] * hx[0] + p[1] * hy[0]), O[1] + H * (p[0] * hx[1] + p[1] * hy[1])];
    const D = { E, H, O, hx, hy, deCab };
    // contornos completos (de la trufa — o la punta de la trompa — a la raíz de la cola)
    const tr = E.trompa;
    D.dorso = curva((tr ? [] : []).concat(cb.dorso.map(deCab), E.cuerpo.dorso), 10);
    D.vientre = curva(cb.vientre.map(deCab).concat(E.cuerpo.vientre), 10);
    // eje: [trompa] + cabeza + cuerpo + cola, con los tramos marcados
    const ejeCab = cb.eje.map(deCab), ejeCue = E.cuerpo.eje, ejeCola = E.cola.eje;
    const tramos = [];
    let pts = [];
    const pegar = (lista, nombre) => {
      const ini = pts.length;
      for (const p of lista) { const q = pts[pts.length - 1]; if (q && Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-4) continue; pts.push(p); }
      tramos.push({ nombre, ini: Math.max(0, ini - 1), fin: pts.length - 1 });
    };
    if (tr) pegar(tr.eje, "trompa");
    pegar(ejeCab, "cabeza"); pegar(ejeCue, "cuerpo"); pegar(ejeCola, "cola");
    D.ejeCtrl = pts; D.tramos = tramos;
    return D;
  }
  C.preparar = preparar;

  // ------------------------------------------------------------------ construcción
  C.construir = function (K, E, op) {
    op = op || {};
    const t0Build = performance.now();
    const bajo = op.detalle === "bajo";
    const A = E.A;
    const D = preparar(E);
    const cb = E.cabeza, H = cb.H;
    const M = Math.max(16, 2 * Math.round(K.segmentos(bajo ? 30 : 64) / 2));            // vértices por anillo del cuerpo
    const den = (bajo ? 1.9 : 1) / Math.max(0.5, Math.min(1, K.tema.detalle || 1));
    // ---------- eje denso y estaciones
    const eje = curva(D.ejeCtrl, 24), S = arcos(eje), Ltot = S[S.length - 1];
    // índice de control → arco
    const arcoDeU = (u) => { let k = 0; while (k < eje.length - 1 && k / 24 < u) k++; return S[Math.min(k, S.length - 1)]; };
    const tramoS = D.tramos.map((t) => ({ nombre: t.nombre, s0: arcoDeU(t.ini), s1: arcoDeU(t.fin) }));
    const tramoDe = (s) => { for (let k = tramoS.length - 1; k >= 0; k--) if (s >= tramoS[k].s0 - 1e-9) return tramoS[k]; return tramoS[0]; };
    const sCab0 = tramoS.find((t) => t.nombre === "cabeza").s0, sCue = tramoS.find((t) => t.nombre === "cuerpo").s0, sCola = tramoS.find((t) => t.nombre === "cola").s0;
    const paso = (s) => {
      const t = tramoDe(s).nombre;
      return (t === "cabeza" ? 0.011 : t === "trompa" ? (E.trompa.paso || 0.016) : t === "cola" ? (E.cola.paso || 0.028) : (E.cuerpo.paso || 0.02)) * den;
    };
    const est = [];
    for (let s = 0; s < Ltot - 1e-6;) { est.push({ s }); s += paso(s); }
    if (Ltot - est[est.length - 1].s < paso(Ltot) * 0.4) est.pop();
    est.push({ s: Ltot });
    // posición y marco de cada estación
    const dS = 0.012;
    const P2 = (s) => enArco(eje, S, s);
    for (const st of est) {
      const p = P2(st.s), a = P2(st.s - dS), b = P2(st.s + dS);
      let tz = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tz, ty) || 1; tz /= l; ty /= l;
      st.z = p[0]; st.y = p[1]; st.tz = tz; st.ty = ty;
      st.nz = ty; st.ny = -tz;                       // normal dorsal (T girada −90°)
      const tm = tramoDe(st.s); st.tramo = tm.nombre;
      st.f = (st.s - tm.s0) / Math.max(1e-9, tm.s1 - tm.s0);
    }
    // ---------- parámetros de anillo por tramo
    const cuerpoT = E.cuerpo, colaT = E.cola, tromT = E.trompa;
    const tabC = { ancho: tabla(cuerpoT.ancho, 0.15), nA: tabla(cuerpoT.nArriba, 2.2), nB: tabla(cuerpoT.nAbajo, 2.1), qu: tabla(cuerpoT.quilla, 0), lo: tabla(cuerpoT.lomo, 0) };
    const tabH = { ancho: tabla(cb.ancho, 0.15), nA: tabla(cb.nArriba, 2.2), nB: tabla(cb.nAbajo, 2.2), qu: tabla(cb.quilla, 0), lo: tabla(cb.lomo, 0) };
    const radCola = tabla(colaT.radio, 0.03);
    const radTr = tromT ? tabla(tromT.radio, 0.05) : null;
    // x de cabeza (proyección sobre su eje) de un punto del cuerpo
    const xCab = (z, y) => ((z - D.O[0]) * D.hx[0] + (y - D.O[1]) * D.hx[1]) / H;
    for (const st of est) {
      const p = [st.z, st.y];
      let up = rayo(D.dorso, p, [st.nz, st.ny]), dn = rayo(D.vientre, p, [-st.nz, -st.ny]);
      if (st.tramo === "cabeza") {
        const x = xCab(st.z, st.y); st.xc = x;
        st.w = tabH.ancho(x) * H; st.nA = tabH.nA(x); st.nB = tabH.nB(x); st.qu = tabH.qu(x); st.lo = tabH.lo(x);
      } else if (st.tramo === "cuerpo") {
        st.w = tabC.ancho(st.z); st.nA = tabC.nA(st.z); st.nB = tabC.nB(st.z); st.qu = tabC.qu(st.z); st.lo = tabC.lo(st.z);
        st.xc = xCab(st.z, st.y);
      } else if (st.tramo === "cola") {
        const r = radCola(st.f) * (colaT.escala || 1); up = r * (colaT.aplanar || 1); dn = up; st.w = r; st.nA = 2; st.nB = 2; st.qu = 0; st.lo = 0;
        // fundido de la raíz: los primeros tramos heredan el cuerpo
      } else {          // trompa
        const r = radTr(st.f); up = r * (tromT.alto || 1); dn = up * (tromT.bajo || 1); st.w = r; st.nA = 2; st.nB = 2.2; st.qu = 0; st.lo = 0;
      }
      if (!isFinite(up)) up = st.w || 0.02; if (!isFinite(dn)) dn = st.w || 0.02;
      st.up = up; st.dn = dn;
    }
    // transiciones suaves entre tramos: los primeros anillos de la cola (o de la cabeza tras la trompa) parten de
    // las medidas del último anillo del tramo anterior
    const mezclarBorde = (sB, largo) => {
      const antes = est.filter((s) => s.s < sB - 1e-9).pop();
      if (!antes) return;
      for (const st of est) {
        const d = st.s - sB; if (d < -1e-9 || d > largo) continue;
        const k = 1 - suave(0, largo, d);
        for (const c of ["up", "dn", "w"]) st[c] = mix(st[c], antes[c], k);
        for (const c of ["nA", "nB"]) st[c] = mix(st[c], antes[c], k);
      }
    };
    mezclarBorde(sCola, (E.cola.fundido || 0.06));
    if (tromT) mezclarBorde(sCab0, tromT.fundido || 0.08);
    // redondeo de los extremos (trufa / punta de trompa y punta de cola): perfil circular
    const rRedNariz = Math.max(0.012, (E.cabeza.redondeo || 0.05) * H), rRedCola = Math.max(0.006, radCola(1) * 1.2);
    for (const st of est) {
      const dIni = st.s, dFin = Ltot - st.s;
      let k = 1;
      if (dIni < rRedNariz) k = Math.sqrt(Math.max(0, 1 - Math.pow(1 - dIni / rRedNariz, 2)));
      if (dFin < rRedCola) k = Math.min(k, Math.sqrt(Math.max(0, 1 - Math.pow(1 - dFin / rRedCola, 2))));
      st.k = k;
    }
    // relieves (en alzadas, marco del cuerpo; los de la cabeza en su marco): radiales en 3D tras el loft
    const rel = [];
    for (const r of cb.relieves || []) { const q = D.deCab([r.p[0], r.p[1]]); rel.push({ c: [r.p[2] * H, q[1], q[0]], r: r.r * H, a: r.a * H, dir: r.dir, sim: r.sim !== false }); }
    for (const r of cuerpoT.relieves || []) rel.push({ c: [r.p[2], r.p[1], r.p[0]], r: r.r, a: r.a, rz: r.rz, ry: r.ry, sim: r.sim !== false });
    // ---------- anillo del cuerpo
    const anillo = (st, th) => {
      const c = Math.cos(th), sn = Math.sin(th);
      const n = c >= 0 ? st.nA : st.nB, rad = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(sn), n), -1 / n);     // superelipse en polar: vértices parejos en ángulo
      let yv = c >= 0 ? st.up * c * rad : st.dn * c * rad;
      const hN = yv >= 0 ? yv / Math.max(1e-6, st.up) : yv / Math.max(1e-6, st.dn);
      let kx = 1;
      if (hN < 0 && st.qu) kx *= 1 - st.qu * Math.pow(-hN, 1.7);
      if (hN > 0 && st.lo) kx *= 1 - st.lo * Math.pow(hN, 2.2);
      let xv = st.w * kx * sn * rad;
      yv *= st.k; xv *= st.k;
      return [xv, st.ny * yv + st.y, st.nz * yv + st.z];        // [x, y, z] en alzadas
    };
    // ---------- malla
    const Mm = new Malla();
    const NS = est.length;
    const id = new Int32Array(NS * M).fill(-1);
    const polo0 = 0, poloN = NS - 1;
    const zCruzH = (E.huesos || {}).cruz === undefined ? 0 : E.huesos.cruz;
    const infoCuerpo = (st, th) => ({ parte: st.tramo === "cuerpo" ? (st.z > zCruzH + 0.04 ? "cuello" : "tronco") : st.tramo, s: st.s, f: st.f, xc: st.xc, zc: st.z, th, lado: Math.sin(th) > 1e-6 ? 1 : Math.sin(th) < -1e-6 ? -1 : 0 });
    // ---------- prueba "dentro del tronco" (sección interpolada por z) para coser las patas
    const tronco = []; est.forEach((st, i) => { if (st.tramo === "cuerpo" && Math.abs(st.tz) > 0.55) tronco.push([st, i]); });
    const secEn = (z) => {
      for (let q = 0; q < tronco.length - 1; q++) {
        const a = tronco[q], b = tronco[q + 1];
        if (a[0].z >= z && b[0].z <= z) {
          const u = (a[0].z - z) / Math.max(1e-9, a[0].z - b[0].z), r = { i: a[1] + u * (b[1] - a[1]), s: mix(a[0].s, b[0].s, u) };
          for (const c of ["y", "z", "ny", "nz", "up", "dn", "w", "nA", "nB", "qu", "lo", "k"]) r[c] = mix(a[0][c], b[0][c], u);
          return r;
        }
      }
      const e = z > tronco[0][0].z ? tronco[0] : tronco[tronco.length - 1];
      return Object.assign({}, e[0], { i: e[1] });
    };
    const radioRel = (p) => {          // < 1 dentro del tronco
      const st = secEn(p[2]);
      const yv = ((p[1] - st.y) * st.ny + (p[2] - st.z) * st.nz) / Math.max(1e-6, st.k);
      const x = Math.abs(p[0]) / Math.max(1e-6, st.k);
      const n = yv >= 0 ? st.nA : st.nB, hN = yv >= 0 ? yv / st.up : -yv / st.dn;
      if (hN >= 1) return { r: hN, st, yv: yv * st.k };
      let kx = 1;
      if (yv < 0 && st.qu) kx *= 1 - st.qu * Math.pow(hN, 1.7);
      if (yv > 0 && st.lo) kx *= 1 - st.lo * Math.pow(hN, 2.2);
      const c = Math.pow(hN, n / 2), sn = Math.sqrt(Math.max(0, 1 - c * c));
      const xmax = st.w * kx * Math.pow(sn, 2 / n);
      return { r: Math.max(hN, x / Math.max(1e-6, xmax)), st, yv: yv * st.k };
    };
    // ---------- anillos de pata (alzadas): t a lo largo de la cadena (0 hombro/cadera … 3 menudillo)
    const anilloPata = (Pd, lado) => {
      const J = Pd.J, X = Pd.x;
      const sc = tabla(Pd.secc.map((r) => [r[0], r[1]])), sb = tabla(Pd.secc.map((r) => [r[0], r[2]])), sw = tabla(Pd.secc.map((r) => [r[0], r[3]]));
      const swI = Pd.secc[0].length > 4 ? tabla(Pd.secc.map((r) => [r[0], r[4] === undefined ? r[3] : r[4]])) : sw;
      const dirs = [0, 1, 2].map((k) => { const dz = J[k + 1][0] - J[k][0], dy = J[k + 1][1] - J[k][1], l = Math.hypot(dz, dy); return [dz / l, dy / l]; });
      const n = Pd.n || 2.3;
      // por encima del hombro / la cadera (t < 0) la cadena sigue hacia Jarriba (escápula o ilion), dentro del tronco
      const Ja = Pd.Jarriba || [J[0][0] - (J[1][0] - J[0][0]), J[0][1] - (J[1][1] - J[0][1])];
      const dA = (() => { const dz = J[0][0] - Ja[0], dy = J[0][1] - Ja[1], l = Math.hypot(dz, dy); return [dz / l, dy / l]; })();
      return (t, phi) => {
        const k = Math.min(2, Math.max(0, Math.floor(t))), w = clamp(t - k, 0, 1);
        let cz = mix(J[k][0], J[k + 1][0], w), cy = mix(J[k][1], J[k + 1][1], w), cx = mix(X[k], X[k + 1], w);
        let d = dirs[k].slice();
        if (t < 0) { cz = mix(J[0][0], Ja[0], -t); cy = mix(J[0][1], Ja[1], -t); cx = X[0] * (1 + 0.15 * t); const b = suave(-0.35, 0, t); d = [mix(dA[0], dirs[0][0], b), mix(dA[1], dirs[0][1], b)]; }
        for (let jn = 1; jn <= 2; jn++) { const b = suave(jn - 0.28, jn + 0.28, t); if (b > 0 && b < 1) d = [mix(dirs[jn - 1][0], dirs[jn][0], b), mix(dirs[jn - 1][1], dirs[jn][1], b)]; }
        const bv = suave(2.55, 3.0, t); d = [mix(d[0], 0, bv), mix(d[1], -1, bv)];
        const l = Math.hypot(d[0], d[1]); d = [d[0] / l, d[1] / l];
        const fz = -d[1], fy = d[0];
        const a = Math.cos(phi), b = Math.sin(phi), rr = Math.pow(Math.pow(Math.abs(a), n) + Math.pow(Math.abs(b), n), -1 / n);
        const af = a * rr, bl = b * rr;
        const of = af >= 0 ? af * sc(t) : af * sb(t), ol = bl >= 0 ? bl * sw(t) : bl * swI(t);
        return [lado * (cx + ol), cy + fy * of, cz + fz * of];
      };
    };
    const paw = (Pd, lado) => {
      const p = Pd.pie, J3 = Pd.J[3], x3 = Pd.x[3];
      const sc = tabla(Pd.secc.map((r) => [r[0], r[1]])), sb = tabla(Pd.secc.map((r) => [r[0], r[2]])), sw = tabla(Pd.secc.map((r) => [r[0], r[3]]));
      const f3 = sc(3), b3 = sb(3), w3 = sw(3);
      const yc = p.alto * 0.5, zc = J3[0] + (p.centro || 0);
      const n = p.n || 2.4;
      return (h, phi) => {          // h en alzadas (0 suelo … J3.y)
        const dyN = (h - yc) / yc;
        const e = dyN < 0 ? 1 - Math.pow(Math.min(1, -dyN), p.plano || 3.2) : 1 - Math.pow(Math.min(1, dyN), 2);
        const se = Math.sqrt(Math.max(0, e));
        const sup = suave(yc * 0.6, J3[1], h);
        let fr = Math.max(f3, (zc - J3[0]) + p.delante * se);
        let bk = Math.max(b3, (J3[0] - zc) + p.atras * se);
        let wd = Math.max(w3, p.ancho * se);
        fr = mix(fr, f3, sup * sup); bk = mix(bk, b3, sup * sup); wd = mix(wd, w3, sup * sup);
        const a = Math.cos(phi), b = Math.sin(phi), rr = Math.pow(Math.pow(Math.abs(a), n) + Math.pow(Math.abs(b), n), -1 / n);
        const af = a * rr, bl = b * rr;
        let of = af >= 0 ? af * fr : af * bk;
        if (af > 0 && p.dedos && h < yc * 1.5) {        // dedos insinuados en el frente
          const nd = p.dedos, ang = Math.atan2(b, a), ancho = 1.15 / nd;
          let lob = 0; for (let k = 0; k < nd; k++) { const c = (k - (nd - 1) / 2) * ancho * 0.92; lob += Math.exp(-Math.pow((ang - c) / (ancho * 0.36), 2)); }
          of *= 1 + (p.lobulo || 0.06) * (lob - 0.55) * suave(yc * 1.5, yc * 0.6, h) * af;
        }
        return [lado * (x3 + bl * wd), h, J3[0] + of];
      };
    };
    // ---------- cada pata: curva de intersección con el tronco (anillo 0) y rectángulo de malla a reemplazar
    const legs = [["DI", E.patas.del, true, 1], ["DD", E.patas.del, true, -1], ["TI", E.patas.tras, false, 1], ["TD", E.patas.tras, false, -1]];
    const patasDef = legs.map(([nom, Pd, del, lado]) => {
      const anil = anilloPata(Pd, lado), m = bajo ? 16 : 34;
      const tTop = Pd.tTop !== undefined ? Pd.tTop : -0.8;
      const tInt = [];
      for (let k = 0; k < m; k++) {
        const ph = k / m * 2 * Math.PI;
        let found = null, prev = tTop;
        if (radioRel(anil(tTop, ph)).r >= 1) found = tTop;
        else for (let t = tTop + 0.02; t <= 2.4; t += 0.02) {
          if (radioRel(anil(t, ph)).r >= 1) {
            let lo = prev, hi = t;
            for (let it = 0; it < 12; it++) { const md = (lo + hi) / 2; if (radioRel(anil(md, ph)).r >= 1) hi = md; else lo = md; }
            found = hi; break;
          }
          prev = t;
        }
        tInt.push(found === null ? 2.4 : found);
      }
      const pts0 = tInt.map((t, k) => anil(t, k / m * 2 * Math.PI));
      const ij0 = pts0.map((p) => { const rr = radioRel(p); return [rr.st.i, Math.atan2(Math.abs(p[0]), rr.yv) / (2 * Math.PI) * M, rr.st.s]; });
      let i0 = Infinity, i1 = -Infinity, j0 = Infinity, j1 = -Infinity;
      for (const q of ij0) { i0 = Math.min(i0, q[0]); i1 = Math.max(i1, q[0]); j0 = Math.min(j0, q[1]); j1 = Math.max(j1, q[1]); }
      const h = { i0: Math.max(2, Math.floor(i0) - 1), i1: Math.min(NS - 3, Math.ceil(i1) + 1), j0: Math.max(1, Math.floor(j0) - 1), j1: Math.min(M / 2 - 1, Math.ceil(j1) + 1) };
      return { nom, Pd, del, lado, anil, pie: paw(Pd, lado), m, tInt, pts0, ij0, h };
    });
    const enHueco = (i, j) => {
      for (const pd of patasDef) {
        const h = pd.h; if (i < h.i0 || i >= h.i1) continue;
        const jl = pd.lado > 0 ? j : (M - j - 1);
        if (jl >= h.j0 && jl < h.j1) return true;
      }
      return false;
    };
    // vértices del cuerpo
    for (let i = 0; i < NS; i++) {
      const st = est[i];
      if (i === polo0 || i === poloN) {
        const v = Mm.v(0, st.y * A, st.z * A, infoCuerpo(st, 0));
        for (let j = 0; j < M; j++) id[i * M + j] = v;
        continue;
      }
      for (let j = 0; j < M; j++) {
        const th = j / M * Math.PI * 2, q = anillo(st, th);
        id[i * M + j] = Mm.v(q[0] * A, q[1] * A, q[2] * A, infoCuerpo(st, th));
      }
    }
    // caras del cuerpo (se omiten las de los huecos)
    for (let i = 0; i < NS - 1; i++) for (let j = 0; j < M; j++) {
      if (enHueco(i, j)) continue;
      const j2 = (j + 1) % M, a = id[i * M + j], b = id[(i + 1) * M + j], c = id[(i + 1) * M + j2], d = id[i * M + j2];
      if (i === 0) Mm.tri(a, c, b);
      else if (i + 1 === NS - 1) Mm.tri(a, d, b);
      else Mm.quad(a, b, c, d);
    }
    // orientación: un quad del costado izquierdo (+x) debe mirar a +x
    const PV = (v) => new THREE.Vector3(Mm.p[v * 3], Mm.p[v * 3 + 1], Mm.p[v * 3 + 2]);
    {
      const i = Math.floor(NS / 2), j = Math.round(M / 4);
      const a = PV(id[i * M + j]), b = PV(id[(i + 1) * M + j]), c = PV(id[(i + 1) * M + (j + 1) % M]);
      if (b.clone().sub(a).cross(c.clone().sub(a)).x < 0) for (let f = 0; f < Mm.idx.length; f += 3) { const t = Mm.idx[f + 1]; Mm.idx[f + 1] = Mm.idx[f + 2]; Mm.idx[f + 2] = t; }
    }
    const nCuerpoV = Mm.p.length / 3;
    // ---------- patas: anillo 0 sobre la intersección, anillos de transición, anillos anatómicos y pie en rebanadas
    const Rw = bajo ? 2 : 4;
    for (const pd of patasDef) {
      const { Pd, lado, del, m, tInt, pts0, ij0, h, anil, pie } = pd;
      const infoP = (t, ph, parte, extra) => Object.assign({ parte, del, nom: pd.nom, lado, t, phi: ph }, extra || {});
      const filas = [];
      filas.push(pts0.map((q, k) => Mm.v(q[0] * A, q[1] * A, q[2] * A, infoP(tInt[k], k / m * 2 * Math.PI, "pata", { s: ij0[k][2], fila: 0 }))));
      const tW = Math.min(2.6, Math.max(...tInt) + 0.06);
      for (let r = 1; r <= Rw; r++) {
        const u = r / Rw;
        filas.push(tInt.map((t0, k) => { const ph = k / m * 2 * Math.PI, t = mix(t0, tW, u), q = anil(t, ph); return Mm.v(q[0] * A, q[1] * A, q[2] * A, infoP(t, ph, "pata", { fila: r })); }));
      }
      const N1 = bajo ? 5 : 9;
      for (let t = tW + 1 / N1; t < 3 - 1e-6; t += 1 / N1) filas.push(tInt.map((_, k) => { const ph = k / m * 2 * Math.PI, q = anil(t, ph); return Mm.v(q[0] * A, q[1] * A, q[2] * A, infoP(t, ph, "pata")); }));
      filas.push(tInt.map((_, k) => { const ph = k / m * 2 * Math.PI, q = anil(3, ph); return Mm.v(q[0] * A, q[1] * A, q[2] * A, infoP(3, ph, "pata")); }));
      const J3y = Pd.J[3][1], np = bajo ? 5 : 11;
      const hs = []; for (let k = 1; k <= np; k++) hs.push(J3y * Math.pow(1 - k / (np + 0.6), 1.5));
      hs[hs.length - 1] = Math.max(0.002, Pd.pie.alto * 0.03);
      for (const hh of hs) filas.push(tInt.map((_, k) => { const ph = k / m * 2 * Math.PI, q = pie(hh, ph); return Mm.v(q[0] * A, q[1] * A, q[2] * A, infoP(3 + (J3y - hh) / Math.max(1e-6, J3y), ph, "pie", { h: hh })); }));
      const ult = filas[filas.length - 1];
      let cx = 0, cz = 0; for (const v of ult) { cx += Mm.p[v * 3]; cz += Mm.p[v * 3 + 2]; }
      const tapa = Mm.v(cx / m, 0, cz / m, infoP(4, 0, "pie", { h: 0 }));
      // caras de la pata (orientación por prueba: normal hacia afuera del eje de la pata)
      const caras = [];
      for (let r = 0; r < filas.length - 1; r++) for (let k = 0; k < m; k++) { const k2 = (k + 1) % m; caras.push([filas[r][k], filas[r + 1][k], filas[r + 1][k2], filas[r][k2]]); }
      const rt = Math.min(filas.length - 2, Rw + 3), f0 = caras[rt * m];
      const a = PV(f0[0]), b = PV(f0[1]), c = PV(f0[2]);
      const cen = new THREE.Vector3(); for (const v of filas[rt]) cen.add(PV(v)); cen.multiplyScalar(1 / m);
      const bien = b.clone().sub(a).cross(c.clone().sub(a)).dot(a.clone().sub(cen)) > 0;
      for (const f of caras) { if (bien) Mm.quad(f[0], f[1], f[2], f[3]); else Mm.quad(f[0], f[3], f[2], f[1]); }
      for (let k = 0; k < m; k++) { const k2 = (k + 1) % m; if (bien) Mm.tri(ult[k], tapa, ult[k2]); else Mm.tri(ult[k], ult[k2], tapa); }
      // puente: borde del rectángulo de la malla del tronco ↔ anillo 0 (ambos sobre la piel del tronco)
      const J = (jl) => (lado > 0 ? jl : M - jl);
      const rect = [];
      for (let i = h.i0; i < h.i1; i++) rect.push([i, h.j0]);
      for (let j = h.j0; j < h.j1; j++) rect.push([h.i1, j]);
      for (let i = h.i1; i > h.i0; i--) rect.push([i, h.j1]);
      for (let j = h.j1; j > h.j0; j--) rect.push([h.i0, j]);
      let ci = 0, cj = 0; for (const q of ij0) { ci += q[0] / m; cj += q[1] / m; }
      const escJ = 0.6;           // los pasos de anillo son más cortos que los de estación: escala para el ángulo
      const psi = (i, j) => Math.atan2((j - cj) * escJ, i - ci);
      const ordenar = (ids, ps) => {
        const n = ids.length; let k0 = 0; for (let k = 1; k < n; k++) if (ps[k] < ps[k0]) k0 = k;
        let sube = 0; for (let k = 0; k < n; k++) { let d = ps[(k + 1) % n] - ps[k]; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; sube += d; }
        const out = [], pp = [];
        for (let k = 0; k < n; k++) { const q = sube > 0 ? (k0 + k) % n : (k0 - k + n) % n; out.push(ids[q]); pp.push(ps[q]); }
        for (let k = 1; k < n; k++) while (pp[k] < pp[k - 1]) pp[k] += 2 * Math.PI;
        return [out, pp];
      };
      const [Ra, Rp] = ordenar(rect.map(([i, j]) => id[i * M + ((J(j) % M) + M) % M]), rect.map(([i, j]) => psi(i, j)));
      const [Ba, Bp] = ordenar(filas[0], ij0.map((q) => psi(q[0], q[1])));
      const nA = Ra.length, nB = Ba.length, tris = [];
      const PA = (k) => (k < nA ? Rp[k] : Rp[k - nA] + 2 * Math.PI), PB = (k) => (k < nB ? Bp[k] : Bp[k - nB] + 2 * Math.PI);
      let ia = 0, ib = 0;
      while (ia < nA || ib < nB) {
        if (ib >= nB || (ia < nA && PA(ia + 1) <= PB(ib + 1))) { tris.push([Ra[ia % nA], Ba[ib % nB], Ra[(ia + 1) % nA]]); ia++; }
        else { tris.push([Ra[ia % nA], Ba[ib % nB], Ba[(ib + 1) % nB]]); ib++; }
      }
      // orientación del puente: como la piel del tronco (normal hacia afuera del centro de la sección)
      let vot = 0;
      for (const [p, q, r] of tris.slice(0, 8)) {
        const a2 = PV(p), b2 = PV(q), c2 = PV(r), n2 = b2.clone().sub(a2).cross(c2.clone().sub(a2));
        const st = secEn(a2.z / A), out = new THREE.Vector3(a2.x, a2.y - st.y * A, 0);
        vot += Math.sign(n2.dot(out));
      }
      for (const [p, q, r] of tris) { if (vot >= 0) Mm.tri(p, q, r); else Mm.tri(p, r, q); }
      Object.assign(pd, { filas, tapa, rect: Ra });
    }
    // ---------- relieves 3D (cuerpo y cabeza) — se aplican a los vértices del cuerpo y de las patas altas
    const pos = Mm.p;
    const estDeS = (s) => { let lo = 0, hi = NS - 1; while (hi - lo > 1) { const mm = (lo + hi) >> 1; if (est[mm].s <= s) lo = mm; else hi = mm; } return est[lo]; };
    const aplicarRelieve = (r) => {
      for (const sg of r.sim ? [1, -1] : [1]) {
        const cx = r.c[0] * A * sg, cy = r.c[1] * A, cz = r.c[2] * A, R = r.r * A, rz = (r.rz || 1), ry = (r.ry || 1);
        for (let v = 0; v < Mm.p.length / 3; v++) {
          const dx = pos[v * 3] - cx, dy = (pos[v * 3 + 1] - cy) / ry, dz2 = (pos[v * 3 + 2] - cz) / rz;
          const d2 = (dx * dx + dy * dy + dz2 * dz2) / (R * R);
          if (d2 >= 1) continue;
          const g = Math.pow(1 - d2, 2) * r.a * A;
          let ox = pos[v * 3], oy = 0, oz = 0;
          const inf = Mm.info[v];
          if (r.dir) { ox = r.dir[0] * sg; oy = r.dir[1]; oz = r.dir[2]; }
          else if (inf && inf.s !== undefined && inf.parte !== "pata" && inf.parte !== "pie") { const st = estDeS(inf.s); oy = pos[v * 3 + 1] - st.y * A; oz = pos[v * 3 + 2] - st.z * A; }
          const l = Math.hypot(ox, oy, oz) || 1;
          pos[v * 3] += ox / l * g; pos[v * 3 + 1] += oy / l * g; pos[v * 3 + 2] += oz / l * g;
        }
      }
    };
    for (const r of rel) aplicarRelieve(r);
    // ---------- relajado de las uniones de las patas (filete)
    {
      const nv0 = Mm.p.length / 3, peso = new Float32Array(nv0);
      for (const pd of patasDef) {
        const h = pd.h;
        for (let i = Math.max(1, h.i0 - 2); i <= Math.min(NS - 2, h.i1 + 2); i++) for (let jj = h.j0 - 2; jj <= h.j1 + 2; jj++) {
          const j = ((pd.lado > 0 ? jj : M - jj) % M + M) % M;
          const d = Math.max(i < h.i0 ? h.i0 - i : i > h.i1 ? i - h.i1 : 0, jj < h.j0 ? h.j0 - jj : jj > h.j1 ? jj - h.j1 : 0);
          const w = d === 0 ? 0.9 : d === 1 ? 0.55 : 0.25;
          const v = id[i * M + j]; if (v >= 0) peso[v] = Math.max(peso[v], w);
        }
        for (const v of pd.rect) peso[v] = 1;
        pd.filas.forEach((f, r) => { const w = r <= 1 ? 1 : r === 2 ? 0.8 : r === 3 ? 0.55 : r === 4 ? 0.3 : r === 5 ? 0.12 : 0; if (w) for (const v of f) peso[v] = Math.max(peso[v], w); });
      }
      relajar(Mm.p, Mm.idx, nv0, peso, op.relajado || 8);
    }
    // ---------- mandíbula (loft propio)
    const md = cb.mand;
    const mandIni = Mm.p.length / 3, mandIdx0 = Mm.idx.length;
    if (md) {
      const Mj = Math.max(12, Math.round(M * 0.5 / 2) * 2);
      const secc = md.secc, nS = secc.length;
      const fT = tabla(secc.map((r) => [r[0], r[1]])), fB = tabla(secc.map((r) => [r[0], r[2]])), fW = tabla(secc.map((r) => [r[0], r[3]]));
      const x0 = secc[0][0], x1 = secc[nS - 1][0], nR = bajo ? 8 : 16;
      const filas = [];
      for (let r = 0; r <= nR; r++) {
        const x = mix(x0, x1, r / nR);
        let kE = 1; const dd = Math.min(x - x0, x1 - x) / Math.max(1e-6, (x1 - x0) * 0.12); if (dd < 1) kE = Math.sqrt(Math.max(0, 1 - Math.pow(1 - dd, 2)));
        const top = fT(x), bot = fB(x), w = fW(x) * kE, yc = (top + bot) / 2, hh = (top - bot) / 2 * kE;
        const fila = [];
        if (r === 0 || r === nR) { const q = D.deCab([x, yc]); const v = Mm.v(0, q[1] * A, q[0] * A, { parte: "mandibula", xc: x, th: 0 }); for (let j = 0; j < Mj; j++) fila.push(v); filas.push(fila); continue; }
        for (let j = 0; j < Mj; j++) {
          const th = j / Mj * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
          const nn = c >= 0 ? (md.nArriba || 5) : (md.nAbajo || 2.2), rr = Math.pow(Math.pow(Math.abs(c), nn) + Math.pow(Math.abs(sn), nn), -1 / nn);
          const yl = yc + hh * c * rr, xl = w * sn * rr * H;
          const q = D.deCab([x, yl]);
          fila.push(Mm.v(xl * A, q[1] * A, q[0] * A, { parte: "mandibula", xc: x, th, arriba: c }));
        }
        filas.push(fila);
      }
      for (let r = 0; r < nR; r++) for (let j = 0; j < Mj; j++) {
        const j2 = (j + 1) % Mj, a = filas[r][j], b = filas[r + 1][j], c = filas[r + 1][j2], d = filas[r][j2];
        if (r === 0) Mm.tri(a, c, b); else if (r === nR - 1) Mm.tri(a, d, b); else Mm.quad(a, b, c, d);
      }
    }
    const mandFin = Mm.p.length / 3, mandIdx1 = Mm.idx.length;
    // ---------- extras de la especie (melena, colmillos de piel…) — ctx de construcción
    const ctxB = { K, E, D, A, H, est, Mm, id, M, NS, deCab: D.deCab, anillo, estDeS, patasDef, mix, clamp, suave, tabla, curva };
    if (E.extrasMalla) E.extrasMalla(ctxB);
    // ---------- orientación global del cuerpo y de la mandíbula: comprobar con el volumen firmado
    const nv = Mm.p.length / 3;
    const idxArr = Mm.idx;
    // invierte un bloque de caras si su volumen firmado es negativo (normales hacia adentro)
    const volumen = (i0, i1) => {
      let V = 0; for (let f = i0; f < i1; f += 3) {
        const a = idxArr[f] * 3, b = idxArr[f + 1] * 3, c = idxArr[f + 2] * 3;
        V += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]);
      }
      return V;
    };
    const invertir = (i0, i1) => { for (let f = i0; f < i1; f += 3) { const t = idxArr[f + 1]; idxArr[f + 1] = idxArr[f + 2]; idxArr[f + 2] = t; } };
    if (md && volumen(mandIdx0, mandIdx1) < 0) invertir(mandIdx0, mandIdx1);
    C._volumenCuerpo = volumen(0, mandIdx0);
    // ---------- normales
    let nor = normales(pos, idxArr, nv);
    // ---------- esqueleto
    const huesos = {}, lista = [];
    const hueso = (nom, p, padre) => {
      const b = new THREE.Bone(); b.name = nom; b.userData.rest = p.clone();
      if (padre) { b.position.copy(p).sub(huesos[padre].userData.rest); huesos[padre].add(b); } else b.position.copy(p);
      huesos[nom] = b; lista.push(b); return b;
    };
    const HB = E.huesos || {};
    const enEje = (s) => { const q = P2(s); return new THREE.Vector3(0, q[1] * A, q[0] * A); };
    const sDeZ = (z) => { let best = 0, d = Infinity; for (const st of est) if (st.tramo === "cuerpo" && Math.abs(st.z - z) < d) { d = Math.abs(st.z - z); best = st.s; } return best; };
    const sPelvis = sDeZ(HB.pelvis), sLomo = sDeZ(HB.lomo), sTorax = sDeZ(HB.torax), sCruz = sDeZ(HB.cruz);
    const nCue = HB.cuello || 3, nCola = HB.cola || 6;
    // nuca = comienzo del tramo cuerpo (fin de la cabeza)
    const sNuca = sCue;
    const sCuello = []; for (let k = 0; k < nCue; k++) sCuello.push(mix(sCruz, sNuca, 0.2 + 0.8 * k / nCue));
    const sColaJ = []; for (let k = 0; k < nCola; k++) sColaJ.push(mix(sCola, Ltot, k / nCola));
    hueso("pelvis", enEje(sPelvis), null);
    hueso("lomo", enEje(sLomo), "pelvis"); hueso("torax", enEje(sTorax), "lomo"); hueso("cruz", enEje(sCruz), "torax");
    for (let k = 0; k < nCue; k++) hueso("cuello" + k, enEje(sCuello[k]), k ? "cuello" + (k - 1) : "cruz");
    const Hj = new THREE.Vector3(0, D.O[1] * A, D.O[0] * A);
    hueso("cabeza", Hj, "cuello" + (nCue - 1));
    const art = md ? D.deCab(md.art) : D.deCab([0.2, -0.1]);
    const mJ = new THREE.Vector3(0, art[1] * A, art[0] * A);
    hueso("mandibula", mJ, "cabeza");
    for (let k = 0; k < nCola; k++) hueso("cola" + k, enEje(sColaJ[k]), k ? "cola" + (k - 1) : "pelvis");
    if (E.huesosExtra) E.huesosExtra(hueso, { A, D, enEje, est, huesos, P2, tramoS });
    // patas
    const NOMP = { del: ["humero", "radio", "metacarpo", "dedos"], tras: ["femur", "tibia", "metatarso", "pie"] };
    const Jm = {};
    for (const pd of patasDef) {
      const Pd = pd.Pd, l = pd.lado;
      const J = Pd.J.map((p, k) => new THREE.Vector3(l * Pd.x[k] * A, p[1] * A, p[0] * A));
      const rPie = Pd.pie.alto * 0.5 * A;
      J.push(new THREE.Vector3(l * Pd.x[3] * A, rPie, (Pd.J[3][0] + (Pd.pie.centro || 0) + (Pd.pie.delante - Pd.pie.atras) * 0.25) * A));
      Jm[pd.nom] = { J, rPie };
      const n = pd.del ? NOMP.del : NOMP.tras;
      if (pd.del) {
        const esc = new THREE.Vector3(l * Pd.x[0] * A * 0.85, J[0].y + (E.escapula || 0.22) * A, J[0].z - (E.escapulaAtras || 0.12) * A);
        hueso("escapula" + pd.nom, esc, "cruz");
        J.slice(0, 4).forEach((j, i) => hueso(n[i] + pd.nom, j, i ? n[i - 1] + pd.nom : "escapula" + pd.nom));
      } else J.slice(0, 4).forEach((j, i) => hueso(n[i] + pd.nom, j, i ? n[i - 1] + pd.nom : "pelvis"));
    }
    // orejas (huesos-pivote no; son Object3D hijos de la cabeza, como en VMFauna)
    const nomH = new Map(lista.map((b, i) => [b.name, i]));
    // ---------- pesos de piel
    // a lo largo del eje: regiones [desde, hasta] por hueso y mezcla en los límites
    const cortes = [];   // {s, antes (hueso hacia la trufa), despues (hacia la cola)}
    cortes.push({ s: sNuca, a: "cabeza", b: "cuello" + (nCue - 1) });
    for (let k = nCue - 1; k > 0; k--) cortes.push({ s: sCuello[k], a: "cuello" + k, b: "cuello" + (k - 1) });
    cortes.push({ s: sCuello[0], a: "cuello0", b: "cruz" });
    cortes.push({ s: sCruz, a: "cruz", b: "torax" });
    cortes.push({ s: sTorax, a: "torax", b: "lomo" });
    cortes.push({ s: sLomo, a: "lomo", b: "pelvis" });
    cortes.push({ s: sColaJ[0], a: "pelvis", b: "cola0" });
    for (let k = 1; k < nCola; k++) cortes.push({ s: sColaJ[k], a: "cola" + (k - 1), b: "cola" + k });
    if (E.cortesExtra) E.cortesExtra(cortes, { sCab0, sNuca, est, tramoS });
    cortes.sort((p, q) => p.s - q.s);
    const pesoEje = (s) => {
      // región
      let k = 0; while (k < cortes.length && s > cortes[k].s) k++;
      const dueno = k === 0 ? cortes[0].a : cortes[k - 1].b;
      const out = new Map([[dueno, 1]]);
      for (const c of [cortes[k - 1], cortes[k]]) {
        if (!c) continue;
        const kk = cortes.indexOf(c), sA = kk > 0 ? cortes[kk - 1].s : 0, sB = kk < cortes.length - 1 ? cortes[kk + 1].s : Ltot;
        const hw = Math.min(0.5 * (c.s - sA), 0.5 * (sB - c.s), (c.a === "cabeza" ? 0.16 : (E.mezclaEje || 0.12)));
        const d = s - c.s; if (Math.abs(d) >= hw) continue;
        const u = suave(-hw, hw, d);      // 0 → lado a, 1 → lado b
        out.clear(); out.set(c.a, 1 - u); out.set(c.b, (out.get(c.b) || 0) + u);
      }
      return out;
    };
    const pesoPata = (pd, t) => {
      const n = pd.del ? NOMP.del : NOMP.tras, raiz = pd.del ? "escapula" + pd.nom : "pelvis";
      const bones = [raiz].concat(n.map((x) => x + pd.nom));      // regiones: t<0 raíz, [0,1] n0, [1,2] n1, [2,3] n2, ≥3 n3
      const reg = (x) => (x < 0 ? 0 : Math.min(4, Math.floor(x) + 1));
      const out = new Map();
      const r = reg(t), hw = r <= 1 ? 0.22 : 0.16;
      out.set(bones[r], 1);
      for (const jn of [0, 1, 2, 3]) {
        const d = t - jn; if (Math.abs(d) >= hw) continue;
        const u = suave(-hw, hw, d);
        out.clear(); out.set(bones[reg(jn - 0.01)], 1 - u); out.set(bones[reg(jn + 0.01)], u);
      }
      return out;
    };
    const SW = new Float32Array(nv * 4), SI = new Uint16Array(nv * 4);
    const escribir = (v, mp) => {
      const l = [...mp.entries()].filter((e) => e[1] > 1e-4).sort((p, q) => q[1] - p[1]).slice(0, 4);
      const tot = l.reduce((s, e) => s + e[1], 0) || 1;
      for (let c = 0; c < 4; c++) { if (c < l.length) { SI[v * 4 + c] = nomH.get(l[c][0]) || 0; SW[v * 4 + c] = l[c][1] / tot; } else { SI[v * 4 + c] = 0; SW[v * 4 + c] = 0; } }
    };
    const pesos = new Array(nv);
    for (let v = 0; v < nCuerpoV; v++) pesos[v] = pesoEje(Mm.info[v].s);
    // piel del tronco alrededor de las uniones: algo del primer hueso de la pata (sigue al hombro y al muslo)
    for (const pd of patasDef) {
      const h = pd.h, hb = (pd.del ? NOMP.del : NOMP.tras)[0] + pd.nom, kMax = pd.del ? 0.4 : 0.5;
      for (let i = Math.max(1, h.i0 - 3); i <= Math.min(NS - 2, h.i1 + 3); i++) for (let jj = h.j0 - 3; jj <= h.j1 + 3; jj++) {
        const j = ((pd.lado > 0 ? jj : M - jj) % M + M) % M;
        const d = Math.max(i < h.i0 ? h.i0 - i : i > h.i1 ? i - h.i1 : 0, jj < h.j0 ? h.j0 - jj : jj > h.j1 ? jj - h.j1 : 0);
        const w = kMax * Math.max(0, 1 - d / 3.5);
        const v = id[i * M + j]; if (v < 0 || !w) continue;
        const mp = new Map(pesos[v]); for (const [k, x] of mp) mp.set(k, x * (1 - w)); mp.set(hb, (mp.get(hb) || 0) + w); pesos[v] = mp;
      }
    }
    for (const pd of patasDef) {
      const hb = (pd.del ? NOMP.del : NOMP.tras)[0] + pd.nom, kMax = pd.del ? 0.4 : 0.5;
      pd.filas.forEach((f, r) => {
        const g = suave(0, Rw + 1.5, r);
        f.forEach((v, k) => {
          const inf = Mm.info[v], mp = pesoPata(pd, inf.t);
          if (g >= 1) { pesos[v] = mp; return; }
          const b = pesoEje(pd.ij0[k][2]); for (const [kk, x] of b) b.set(kk, x * (1 - kMax)); b.set(hb, (b.get(hb) || 0) + kMax);
          const out = new Map(); for (const [kk, x] of b) out.set(kk, x * (1 - g)); for (const [kk, x] of mp) out.set(kk, (out.get(kk) || 0) + x * g);
          pesos[v] = out;
        });
      });
      pesos[pd.tapa] = pesoPata(pd, 4);
    }
    for (let v = mandIni; v < mandFin; v++) pesos[v] = new Map([["mandibula", 1]]);
    for (let v = 0; v < nv; v++) {
      if (!pesos[v]) {
        const inf = Mm.info[v];
        pesos[v] = inf && inf.hueso ? new Map([[inf.hueso, 1]]) : inf && inf.s !== undefined ? pesoEje(inf.s) : new Map([["cabeza", 1]]);
      }
      escribir(v, pesos[v]);
    }
    // ---------- pintura
    const col = new Float32Array(nv * 3), pat = new Float32Array(nv * 2);
    const pintar = E.pintar ? E.pintar(ctxB) : null;
    for (let v = 0; v < nv; v++) {
      const i = Object.assign({}, Mm.info[v] || {});
      i.x = pos[v * 3]; i.y = pos[v * 3 + 1]; i.z = pos[v * 3 + 2]; i.nx = nor[v * 3]; i.ny = nor[v * 3 + 1]; i.nz = nor[v * 3 + 2];
      i.xA = i.x / A; i.yA = i.y / A; i.zA = i.z / A;
      if (i.parte !== "pata" && i.parte !== "pie" && i.parte !== "mandibula" && i.parte !== "melena" && i.xc === undefined) i.xc = xCab(i.zA, i.yA);
      const r = pintar ? pintar(i) : { c: [0.6, 0.55, 0.5] };
      col[v * 3] = r.c[0]; col[v * 3 + 1] = r.c[1]; col[v * 3 + 2] = r.c[2];
      pat[v * 2] = r.m || 0; pat[v * 2 + 1] = r.s !== undefined ? r.s : i.s || 0;
    }
    // ---------- geometría
    const geo = new THREE.BufferGeometry();
    const pf = new Float32Array(pos);
    geo.setAttribute("position", new THREE.BufferAttribute(pf, 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aRest", new THREE.BufferAttribute(pf.slice(), 3));
    geo.setAttribute("aPat", new THREE.BufferAttribute(pat, 2));
    geo.setAttribute("skinIndex", new THREE.BufferAttribute(SI, 4));
    geo.setAttribute("skinWeight", new THREE.BufferAttribute(SW, 4));
    geo.setIndex(nv > 65000 ? new THREE.Uint32BufferAttribute(idxArr, 1) : new THREE.Uint16BufferAttribute(idxArr, 1));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    const mat = E.material ? E.material(K) : F.material(K, { patron: E.patron, rol: E.rol || "pelo", sheen: E.sheen });
    const malla = new THREE.SkinnedMesh(geo, mat);
    malla.castShadow = true; malla.receiveShadow = op.__sombra === undefined ? true : op.__sombra; malla.frustumCulled = false;
    const arm = new THREE.Group(); arm.name = "esqueleto";
    arm.add(huesos.pelvis); arm.add(malla);
    arm.updateMatrixWorld(true);
    const esq = new THREE.Skeleton(lista);
    malla.bind(esq);
    // ---------- superficie (para asentar ojos y orejas): malla temporal en reposo
    const tmpMesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pf, 3)).setIndex(geo.index), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const ray = new THREE.Raycaster();
    const superficie = (p, dir) => {           // desde afuera hacia p (en m)
      const o = p.clone().addScaledVector(dir, H * A * 0.8);
      ray.set(o, dir.clone().negate()); ray.far = H * A * 1.6;
      const h = ray.intersectObject(tmpMesh, false);
      return h.length ? h[0].point : p.clone();
    };
    const hX = new THREE.Vector3(0, D.hx[1], D.hx[0]), hY = new THREE.Vector3(0, D.hy[1], D.hy[0]);
    const enCab = (x, y, z) => new THREE.Vector3(x * H * A, 0, 0).addScaledVector(hY, y * H * A).addScaledVector(hX, z * H * A).add(Hj);
    const enCabL = (x, y, l) => { const q = D.deCab([x, y]); return new THREE.Vector3(l * H * A, q[1] * A, q[0] * A); };
    // ---------- ojos
    const ojos = [];
    if (cb.ojo) {
      const O = cb.ojo;
      for (const l of [1, -1]) {
        const dir = new THREE.Vector3(l * Math.sin((O.lado || 25) * G), 0, Math.cos((O.lado || 25) * G));
        // dir en el marco de la cabeza (z = adelante de la cabeza, y = arriba de la cabeza)
        const dW = new THREE.Vector3(dir.x, 0, 0).addScaledVector(hX, dir.z).addScaledVector(hY, Math.sin((O.arriba || 0) * G)).normalize();
        const p0 = enCabL(O.x, O.y, l * O.l);
        const sup = superficie(p0, dW);
        const r = O.r * H * A;
        const cen = sup.clone().addScaledVector(dW, -r * (O.hundir === undefined ? 0.55 : O.hundir));
        // cuenca: hunde la piel alrededor (en la geometría final, en reposo)
        const R = r * (O.cuenca || 1.7), prof = r * (O.prof || 0.32);
        for (let v = 0; v < nCuerpoV; v++) {
          const dx = pf[v * 3] - sup.x, dy = pf[v * 3 + 1] - sup.y, dz = pf[v * 3 + 2] - sup.z, d2 = (dx * dx + dy * dy + dz * dz) / (R * R);
          if (d2 >= 1) continue;
          const g = Math.pow(1 - d2, 2) * prof;
          pf[v * 3] -= dW.x * g; pf[v * 3 + 1] -= dW.y * g; pf[v * 3 + 2] -= dW.z * g;
        }
        const o = F.ojo(K, { r, iris: O.iris || "#5a3418", pupila: O.pupila || "redonda", tamIris: O.tamIris || 0.36, tamPupila: O.tamPupila || 0.13, esclera: O.esclera, parpado: O.parpado || "#6a4a30",
          borde: O.borde || "#1a120c", abre: O.abre || 50, baja: O.baja || 24, bajo });
        o.grupo.position.copy(cen).sub(Hj);
        o.grupo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dW);
        huesos.cabeza.add(o.grupo);
        ojos.push(o);
      }
      geo.attributes.position.needsUpdate = true;
      geo.setAttribute("aRest", new THREE.BufferAttribute(pf.slice(), 3));
      const n2 = normales(pf, idxArr, nv); geo.attributes.normal.array.set(n2); nor = n2;
    }
    // ---------- oreja caída (perro): lámina con grosor que se apoya sobre el costado de la cabeza y cuelga
    // Or: {base: [[x, y], [x, y]] línea de inserción (marco de cabeza), largo, ancho: [[u, semiancho]] (H), adelante (inclinación),
    //      separa: [[u, separación de la mejilla]] (H), grosor (H), color, interior}
    const orejaCaida = (Or, l) => {
      const b0 = Or.base[0], b1 = Or.base[1], bc = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2];
      const L = Or.largo, wT = tabla(Or.ancho), gT = tabla(Or.separa || [[0, 0.01], [1, 0.05]]), T = (Or.grosor || 0.03) / 2;
      const ad = Or.adelante || 0.1, dl = Math.hypot(ad, 1), dir = [ad / dl, -1 / dl];
      const nu = bajo ? 7 : 13, nv = bajo ? 5 : 9;
      const pts = [];         // [u][v] → [x_h, y_h]
      for (let iu = 0; iu <= nu; iu++) {
        const u = iu / nu, fila = [];
        for (let iv = 0; iv <= nv; iv++) {
          const v = -1 + 2 * iv / nv, w = wT(u);
          // la base sigue la línea de inserción; luego cuelga
          const bx = mix(b0[0], b1[0], (v + 1) / 2), by = mix(b0[1], b1[1], (v + 1) / 2);
          const cx = mix(bx, bc[0] + v * w, suave(0, 0.25, u)) + dir[0] * u * L, cy = mix(by, bc[1], suave(0, 0.25, u)) + dir[1] * u * L;
          fila.push([cx, cy, u, v]);
        }
        pts.push(fila);
      }
      // costado de la cabeza bajo cada punto (rayo desde afuera hacia el plano medio)
      let ultimo = null;
      const lat = pts.map((fila) => fila.map(([x, y, u]) => {
        const p = enCabL(x, y, 0), o = p.clone().add(new THREE.Vector3(l * H * A * 0.9, 0, 0));
        ray.set(o, new THREE.Vector3(-l, 0, 0)); ray.far = H * A * 0.95;
        const hh = ray.intersectObject(tmpMesh, false);
        let x0 = hh.length ? Math.abs(hh[0].point.x) : (ultimo === null ? 0.2 * H * A : ultimo);
        ultimo = x0;
        return x0 + gT(u) * H * A;
      }));
      // suavizado de la separación a lo largo y a lo ancho (el borde de la cabeza no es liso bajo la oreja)
      for (let it = 0; it < 3; it++) for (let i = 1; i < nu; i++) for (let j = 0; j <= nv; j++) lat[i][j] = (lat[i - 1][j] + 2 * lat[i][j] + lat[i + 1][j]) / 4;
      const piv = new THREE.Object3D(); const pB = enCabL(bc[0], bc[1], 0); pB.x = l * lat[0][Math.floor(nv / 2)];
      piv.position.copy(pB).sub(Hj); huesos.cabeza.add(piv);
      const ori = new THREE.Object3D(); piv.add(ori);
      const P = [], Cc = [], I = [];
      const cE = F.tono(K, Or.color || "#8a6a4a"), cI = F.tono(K, Or.interior || Or.color || "#8a6a4a");
      for (const lado of [1, -1]) {           // 1 = cara externa, −1 = interna
        const o0 = P.length / 3;
        for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
          const [x, y, u, v] = pts[i][j];
          const q = enCabL(x, y, 0), th = T * H * A * Math.sqrt(Math.max(0.08, 1 - v * v)) * (1 - 0.4 * u);
          q.x = l * (lat[i][j] + (lado > 0 ? th : -th * 0.4) + 0.6 * T * H * A);
          q.sub(pB);
          P.push(q.x, q.y, q.z); const c = lado > 0 ? cE : cI; Cc.push(c.r, c.g, c.b);
        }
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
          const a = o0 + i * (nv + 1) + j, b = a + nv + 1;
          if ((lado > 0) === (l > 0)) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
      const n1 = (nu + 1) * (nv + 1);
      for (const j of [0, nv]) for (let i = 0; i < nu; i++) { const a = i * (nv + 1) + j, b = a + nv + 1; if ((j === 0) === (l > 0)) I.push(a, b, a + n1, b, b + n1, a + n1); else I.push(a, a + n1, b, b, a + n1, b + n1); }
      for (let j = 0; j < nv; j++) { const a = nu * (nv + 1) + j; if (l > 0) I.push(a, a + n1, a + 1, a + 1, a + n1, a + 1 + n1); else I.push(a, a + 1, a + n1, a + 1, a + 1 + n1, a + n1); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(Cc, 3));
      g.setIndex(I); g.computeVertexNormals();
      const ex = { vertexColors: true, side: THREE.DoubleSide };
      if (!K.tema.plano) Object.assign(ex, { sheen: 0.3, sheenRoughness: 0.6, sheenColor: "#8a8580" });
      const mm = new THREE.Mesh(g, K.mat("pelo", "#ffffff", ex)); mm.castShadow = true; mm.receiveShadow = true;
      ori.add(mm);
      return { piv, ori, lado: l, rest: ori.quaternion.clone(), malla: mm };
    };
    // ---------- orejas (lámina de VMFauna; pivote hijo de la cabeza)
    const orejas = [];
    if (E.orejas && E.orejas.forma !== "ninguna") {
      const Or = E.orejas;
      for (const l of [1, -1]) {
        if (Or.forma === "caida") { orejas.push(orejaCaida(Or, l)); continue; }
        const p0 = enCabL(Or.p[0], Or.p[1], l * Or.p[2]);
        const cc = enCabL(Or.p[0], Or.p[1] * 0.3, 0), d = p0.clone().sub(cc).normalize();
        const sup = superficie(p0, d);
        const base = sup.clone().addScaledVector(d, -(Or.hundir === undefined ? 0.25 : Or.hundir) * Or.ancho * A);
        const piv = new THREE.Object3D(); piv.position.copy(base).sub(Hj); huesos.cabeza.add(piv);
        const m = F.oreja(K, Object.assign({}, Or, { largo: Or.largo * A, ancho: Or.ancho * A, grosor: Or.grosor * A, lado: l, detalle: den }));
        const ori = new THREE.Object3D();
        ori.rotation.set((Or.rot[0] || 0) * G, l * (Or.rot[1] || 0) * G, -l * (Or.rot[2] || 0) * G, "YXZ");
        if (Or.desplazar) m.position.set(-l * Or.desplazar[0] * A, (Or.desplazar[1] || 0) * A, (Or.desplazar[2] || 0) * A);
        ori.add(m); piv.add(ori);
        orejas.push({ piv, ori, lado: l, rest: ori.quaternion.clone(), malla: m });
      }
    }
    // ---------- trufa: superelipsoide con narinas y surco (hija de la cabeza, material húmedo)
    if (cb.trufa) {
      const Tr = cb.trufa, a = Tr.a * H * A, b = Tr.b * H * A, c = Tr.c * H * A, e = 2 / (Tr.e || 2.6);
      const nu = bajo ? 10 : 20, nw = bajo ? 14 : 28, P = [], Cc = [], I = [];
      const ang = (Tr.inclina || 0) * G, fw = hX.clone().multiplyScalar(Math.cos(ang)).addScaledVector(hY, -Math.sin(ang)), up = hY.clone().multiplyScalar(Math.cos(ang)).addScaledVector(hX, Math.sin(ang));
      const cen = enCabL(Tr.p[0], Tr.p[1], 0);
      const cT = F.tono(K, Tr.color || "#231c1a"), cN = cT.clone().multiplyScalar(0.35);
      for (let i = 0; i <= nu; i++) {
        const th = i / nu * Math.PI;
        for (let j = 0; j < nw; j++) {
          const ph = j / nw * 2 * Math.PI, dx = Math.sin(th) * Math.cos(ph), dy = Math.cos(th), dz = Math.sin(th) * Math.sin(ph);
          let x = a * spow(dx, e), y = b * spow(dy, e), z = c * spow(dz, e);
          if (Tr.triangular) x *= 1 - Tr.triangular * suave(0.2, -1, dy);
          let hund = 0;
          if (dz > 0) for (const s of [1, -1]) {            // narinas: hendidura hacia afuera y abajo
            const nx = (dx - s * (Tr.narX || 0.42)) / 0.2, ny = (dy + (Tr.narY || 0.12) + 0.25 * Math.abs(dx)) / 0.13;
            hund = Math.max(hund, Math.exp(-(nx * nx + ny * ny)) * (Tr.narinas === undefined ? 0.32 : Tr.narinas));
          }
          if (dz > 0 && dy < 0.15) hund = Math.max(hund, Math.exp(-Math.pow(dx / 0.08, 2)) * 0.18 * suave(0.15, -0.5, dy));   // surco
          z -= hund * c; x *= 1 - hund * 0.15;
          const q = cen.clone().addScaledVector(new THREE.Vector3(1, 0, 0), x).addScaledVector(up, y).addScaledVector(fw, z);
          P.push(q.x - Hj.x, q.y - Hj.y, q.z - Hj.z);
          const cc = cT.clone().lerp(cN, clamp(hund * 3, 0, 1)); Cc.push(cc.r, cc.g, cc.b);
        }
      }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) { const j2 = (j + 1) % nw, p = i * nw + j, q = (i + 1) * nw + j; I.push(p, q, i * nw + j2, i * nw + j2, q, (i + 1) * nw + j2); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals();
      // orientación: normales hacia afuera
      { const nA2 = g.attributes.normal, pA = g.attributes.position; const k = Math.floor(nu / 2) * nw + Math.floor(nw / 4); const v = new THREE.Vector3().fromBufferAttribute(pA, k).sub(cen.clone().sub(Hj)); if (v.dot(new THREE.Vector3().fromBufferAttribute(nA2, k)) < 0) { for (let f = 0; f < I.length; f += 3) { const t = I[f + 1]; I[f + 1] = I[f + 2]; I[f + 2] = t; } g.setIndex(I); g.computeVertexNormals(); } }
      const mT = new THREE.Mesh(g, K.mat("piel", "#ffffff", { vertexColors: true, roughness: K.tema.plano ? 0.8 : 0.3 })); mT.castShadow = true; mT.receiveShadow = true;
      huesos.cabeza.add(mT); mT.position.copy(Hj).multiplyScalar(0).add(new THREE.Vector3());   // geometría ya en el marco del hueso
      void mT;
    }
    // ---------- lengua y colmillos
    let lengua = null; const dientes = [];
    if (cb.boca && E.lengua !== false && md) {
      const b = cb.boca;
      const piv = new THREE.Object3D(); piv.position.copy(enCabL(b.x0 + 0.06, b.lengua === undefined ? b.y - 0.035 : b.lengua, 0)).sub(mJ); huesos.mandibula.add(piv);
      const Lg = (b.x1 - b.x0) * H * A * 0.8, Wg = b.ancho * H * A * 0.5;
      const g = new THREE.SphereGeometry(1, 16, 10); g.scale(Wg, Wg * 0.32, Lg * 0.5); g.translate(0, 0, Lg * 0.5);
      const m = new THREE.Mesh(g, K.mat("piel", F.tono(K, E.colorLengua || "#d4707a"), { roughness: 0.38 }));
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), hX);
      piv.add(m); lengua = { piv, m, L: Lg };
    }
    if (cb.boca && E.dientes && md) {
      const b = cb.boca, rD0 = H * A * (E.dientes.r || 0.022), Ld = H * A * (E.dientes.largo || 0.09);
      const mD = K.mat("ceramica", F.tono(K, E.dientes.color || "#efe6d2"));
      for (const [hb, sg] of [["cabeza", -1], ["mandibula", 1]]) for (const l of [1, -1]) {
        const g = new THREE.ConeGeometry(rD0, Ld, 8); g.translate(0, Ld / 2, 0);
        const m = new THREE.Mesh(g, mD);
        const p = enCabL(b.colmillo + (hb === "cabeza" ? 0.01 : -0.02), b.y - sg * 0.012, l * b.ancho * 0.6);
        m.position.copy(p).sub(hb === "cabeza" ? Hj : mJ);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), hY.clone().multiplyScalar(sg).addScaledVector(hX, 0.12).normalize());
        huesos[hb].add(m); dientes.push(m);
      }
    }
    const grupo = new THREE.Group(); grupo.name = E.nombre || "cuadrupedo";
    grupo.add(arm);
    // ---------- rig para el motor común (VMFauna.animal)
    const pD = E.patas.del, pT = E.patas.tras;
    const angDe = (J) => [0, 1, 2, 3].map((k) => Math.atan2(J[k + 1].z - J[k].z, J[k].y - J[k + 1].y) / G);
    const largos = (J) => [0, 1, 2, 3].map((k) => J[k + 1].distanceTo(J[k]));
    const pata = (nom, del) => { const j = Jm[nom]; return { nom, del, huesos: (del ? NOMP.del : NOMP.tras).map((n) => n + nom), J: j.J, largos: largos(j.J), rPie: j.rPie, flex: del ? -1 : 1, ang: angDe(j.J) }; };
    const zS = Jm.DI.J[0].z, zH = Jm.TI.J[0].z, yS = Jm.DI.J[0].y, yH = Jm.TI.J[0].y;
    const dorsoEn = (z) => { const r = rayo(D.dorso, [z / A, 0], [0, 1]); return isFinite(r) ? r * A : A; };
    const ventreEn = (z) => { const r = rayo(D.vientre, [z / A, 0], [0, 1]); return isFinite(r) ? r * A : A * 0.5; };
    const grupaY = dorsoEn(zH);
    const isq = E.isquion ? [E.isquion[0] * A, E.isquion[1] * A] : [zH - 0.18 * A, grupaY - 0.3 * A];
    const T = { pecho: { prof: A - ventreEn(mix(zS, zH, 0.15)) - 0.01 * A }, cadera: { prof: (grupaY - isq[1]) / 0.92, largo: Math.max(0.05 * A, (zH - isq[0]) / 0.32) }, cruz: 0.01 * A };
    const colaJ = sColaJ.map((s) => enEje(s)).concat([enEje(Ltot)]);
    const Sp = Object.assign({ nombre: E.nombre, alzada: A, peso: E.peso, cabeza: { pitch: cb.ang || 0 }, cuello: { r0: (E.collar || 0.09) * A }, orejas: E.orejas || {}, bocaMax: E.bocaMax || 30, meneo: E.meneo || 20 }, E.mov || {});
    const ctx = { A, T, grupaY, zH, zS, yS, yH, colaJ, Hj, ey: hY, ez: hX, HL: H * A, espina: null, cuelloJ: sCuello.map((s) => enEje(s)) };
    const rig = {
      tipo: "cuadrupedo", S: Sp, A, grupo, arm, huesos, malla, esqueleto: esq, ojos, orejas, prims: [], ctx, cab: {}, lengua, dientes,
      columna: ["pelvis", "lomo", "torax", "cruz"], cuello: sCuello.map((_, k) => "cuello" + k), cola: sColaJ.map((_, k) => "cola" + k),
      patas: [pata("TI", false), pata("DI", true), pata("TD", false), pata("DD", true)],
      altoCadera: yH, altoHombro: yS, Hj, ez: hX, ey: hY, enCab, HL: H * A,
      aplicarExtra: E.aplicarExtra ? (e, t) => E.aplicarExtra(e, t, huesos) : null, extraReposo: E.extraReposo || null,
      pivote: new THREE.Vector3(0, mix(yH, yS, 0.5), (zS + zH) / 2), medidas: null,
    };
    // recentrar: el origen queda en el suelo entre las cuatro patas
    // (los datos ya vienen centrados por la especie; se informa el desvío)
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    rig.medidas = { alzada: A, alto: +bb.max.y.toFixed(3), largo: +(bb.max.z - bb.min.z).toFixed(3), ancho: +(bb.max.x - bb.min.x).toFixed(3), cruz: A, cadera: yH,
      ojos: ojos.length ? +ojos[0].grupo.getWorldPosition(new THREE.Vector3()).y.toFixed(3) : null, peso: E.peso || null, frente: +bb.max.z.toFixed(3), cola: +bb.min.z.toFixed(3) };
    rig.costo = { vertices: nv, triangulos: idxArr.length / 3, ms: +(performance.now() - t0Build).toFixed(1) };
    rig.construccion = ctxB;
    if (E.despues) E.despues(rig, ctxB, { enCab, enCabL, superficie, hX, hY, Hj, mJ });
    tmpMesh.geometry.dispose();
    const api = F.animal(K, rig, op);
    api.costo = rig.costo;
    return api;
  };

  // ------------------------------------------------------------------ utilidades para las especies
  // color natural → color del tema (atenuado de noche) como [r, g, b]
  C.rgb = (K, c) => { const x = F.tono(K, c); return [x.r, x.g, x.b]; };
  C.mezclar = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];
  // ruido de valor suave determinista en [-1, 1]
  C.ruido = (x, y, z, s) => F.ruido3 ? F.ruido3(x, y, z, s) : 0;
  // copia profunda de una especie (las funciones se comparten)
  C.copiar = (E) => {
    const f = (o) => (Array.isArray(o) ? o.map(f) : o && typeof o === "object" && !(o instanceof Function) ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "function" ? v : f(v)])) : o);
    return f(E);
  };
  // Deriva variantes deformando los PERFILES (no la malla): f([z, y]) → [z, y] sobre todo lo que está en el marco del
  // cuerpo (contornos, eje, cola, articulaciones, nuca, relieves, huesos y tablas por z). Devuelve una copia.
  C.transformar = (E0, f) => {
    const E = C.copiar(E0), P = (p) => { const q = f([p[0], p[1]]); p[0] = q[0]; p[1] = q[1]; };
    const zR = (z) => f([z, 0.8])[0];
    const cu = E.cuerpo;
    for (const k of ["dorso", "vientre", "eje"]) (cu[k] || []).forEach(P);
    (E.cola.eje || []).forEach(P);
    for (const pd of [E.patas.del, E.patas.tras]) { pd.J.forEach(P); if (pd.Jarriba) P(pd.Jarriba); }
    P(E.cabeza.O); if (E.isquion) P(E.isquion);
    if (E.trompa) (E.trompa.eje || []).forEach(P);
    for (const r of cu.relieves || []) { const q = f([r.p[0], r.p[1]]); r.p[0] = q[0]; r.p[1] = q[1]; }
    for (const k of ["ancho", "nArriba", "nAbajo", "quilla", "lomo"]) if (Array.isArray(cu[k])) cu[k] = cu[k].map(([z, v]) => [zR(z), v]);
    if (E.huesos) for (const k of ["pelvis", "lomo", "torax", "cruz"]) if (typeof E.huesos[k] === "number") E.huesos[k] = zR(E.huesos[k]);
    return E;
  };
  // lo mismo para la cabeza (marco propio: x de la nuca 0 a la trufa 1, y arriba): g([x, y]) → [x, y]
  C.transformarCabeza = (E0, g) => {
    const E = C.copiar(E0), cb = E.cabeza, P = (p) => { const q = g([p[0], p[1]]); p[0] = q[0]; p[1] = q[1]; };
    const xR = (x) => g([x, 0])[0];
    for (const k of ["dorso", "vientre", "eje"]) (cb[k] || []).forEach(P);
    if (cb.mand) { P(cb.mand.art); cb.mand.secc = cb.mand.secc.map(([x, t, b, w]) => { const q1 = g([x, t]), q2 = g([x, b]); return [q1[0], q1[1], q2[1], w]; }); }
    if (cb.ojo) { const q = g([cb.ojo.x, cb.ojo.y]); cb.ojo.x = q[0]; cb.ojo.y = q[1]; }
    if (cb.trufa) P(cb.trufa.p);
    if (cb.boca) { cb.boca.x0 = xR(cb.boca.x0); cb.boca.x1 = xR(cb.boca.x1); if (cb.boca.colmillo) cb.boca.colmillo = xR(cb.boca.colmillo); cb.boca.y = g([cb.boca.x0, cb.boca.y])[1]; }
    for (const r of cb.relieves || []) { const q = g([r.p[0], r.p[1]]); r.p[0] = q[0]; r.p[1] = q[1]; }
    if (E.orejas && E.orejas.base) E.orejas.base.forEach(P);
    if (E.orejas && E.orejas.p) { const q = g([E.orejas.p[0], E.orejas.p[1]]); E.orejas.p[0] = q[0]; E.orejas.p[1] = q[1]; }
    for (const k of ["ancho", "nArriba", "nAbajo", "quilla", "lomo"]) if (Array.isArray(cb[k])) cb[k] = cb[k].map(([x, v]) => [xR(x), v]);
    return E;
  };
  // escala una tabla [[clave, valor]] por un factor (o una función de la clave)
  C.escalarTabla = (arr, k) => arr.map(([x, v]) => [x, v * (typeof k === "function" ? k(x) : k)]);
  // Especie de ejemplo (y base del perro): LABRADOR. Tronco y patas marcados sobre «Labrador on Quantock» (perfil,
  // Wikimedia Commons) y cabeza sobre «Labrador Retriever yellow profile»; perro.js estira el tronco un 8 %.
  C.EJEMPLO = {
    nombre: "perro", A: 0.57, peso: 30,
    cabeza: {
      O: [0.3, 1.1], ang: 12, H: 0.44, redondeo: 0.03,
      dorso: [[1.0, 0.0], [0.995, 0.04], [0.982, 0.08], [0.955, 0.1], [0.9, 0.09], [0.835, 0.075], [0.68, 0.083], [0.6, 0.095], [0.545, 0.135], [0.5, 0.18], [0.4, 0.22], [0.26, 0.245], [0.13, 0.238], [0.05, 0.2], [-0.02, 0.13]],
      vientre: [[1.0, 0.0], [0.997, -0.04], [0.99, -0.07], [0.965, -0.135], [0.93, -0.19], [0.86, -0.245], [0.77, -0.275], [0.7, -0.29], [0.64, -0.295], [0.58, -0.305], [0.48, -0.33], [0.38, -0.35], [0.27, -0.355], [0.16, -0.33], [0.07, -0.285], [0.0, -0.24]],
      eje: [[1.0, 0.0], [0.92, -0.05], [0.78, -0.08], [0.6, -0.08], [0.4, -0.07], [0.2, -0.05], [0.0, 0.0]],
      ancho: [[1.0, 0.1], [0.97, 0.12], [0.9, 0.14], [0.8, 0.15], [0.68, 0.16], [0.58, 0.19], [0.5, 0.22], [0.42, 0.25], [0.32, 0.26], [0.22, 0.25], [0.12, 0.22], [0.0, 0.18]],
      nArriba: [[1, 2.6], [0.8, 3.0], [0.6, 2.6], [0.45, 2.2], [0.2, 2.1], [0, 2.2]], nAbajo: [[1, 2.6], [0.8, 3.0], [0.6, 2.8], [0.4, 2.4], [0.2, 2.2], [0, 2.2]],
      quilla: [[0.9, 0.05], [0.6, 0.15], [0.4, 0.3], [0.2, 0.35], [0, 0.3]], lomo: [[0.8, 0.1], [0.5, 0.15], [0.3, 0.25], [0, 0.2]],
      mand: { art: [0.22, -0.12], secc: [[0.3, -0.2, -0.345, 0.15], [0.45, -0.21, -0.33, 0.13], [0.6, -0.22, -0.31, 0.11], [0.74, -0.225, -0.295, 0.092], [0.86, -0.225, -0.28, 0.075], [0.94, -0.225, -0.255, 0.055]] },
      boca: { x0: 0.62, x1: 0.95, y: -0.22, ancho: 0.12, colmillo: 0.86 },
      ojo: { x: 0.535, y: 0.09, l: 0.16, r: 0.05, lado: 24, arriba: 6, hundir: 0.66, abre: 38, baja: 18, iris: "#6b3d1c" },
      trufa: { p: [0.94, 0.035], a: 0.105, b: 0.062, c: 0.055, e: 2.4, inclina: 16, color: "#2a2220" },
      relieves: [{ p: [0.52, 0.18, 0.13], r: 0.1, a: 0.015 }, { p: [0.4, 0.02, 0.24], r: 0.12, a: 0.01 }, { p: [0.85, -0.12, 0.13], r: 0.12, a: 0.015 }],
    },
    cuerpo: {
      dorso: [[0.27, 1.14], [0.2, 1.11], [0.12, 1.075], [0.05, 1.035], [0.0, 1.01], [-0.05, 1.0], [-0.15, 0.99], [-0.3, 0.98], [-0.45, 0.975], [-0.6, 0.965], [-0.72, 0.955], [-0.8, 0.94], [-0.86, 0.915], [-0.89, 0.895]],
      vientre: [[0.295, 0.93], [0.31, 0.85], [0.318, 0.77], [0.318, 0.7], [0.305, 0.63], [0.27, 0.565], [0.2, 0.52], [0.08, 0.495], [-0.1, 0.49], [-0.25, 0.5], [-0.38, 0.53], [-0.5, 0.57], [-0.58, 0.6], [-0.66, 0.63], [-0.74, 0.66], [-0.82, 0.71], [-0.87, 0.77], [-0.89, 0.825]],
      eje: [[0.26, 1.05], [0.21, 0.98], [0.15, 0.915], [0.08, 0.855], [0.0, 0.8], [-0.1, 0.765], [-0.18, 0.75], [-0.35, 0.745], [-0.5, 0.755], [-0.65, 0.77], [-0.76, 0.8], [-0.84, 0.83], [-0.89, 0.86]],
      ancho: [[0.3, 0.1], [0.2, 0.11], [0.1, 0.125], [0.03, 0.14], [-0.05, 0.155], [-0.2, 0.17], [-0.35, 0.165], [-0.5, 0.14], [-0.62, 0.14], [-0.72, 0.14], [-0.8, 0.12], [-0.86, 0.08], [-0.89, 0.045]],
      nArriba: [[0.25, 2.2], [0, 2.3], [-0.3, 2.5], [-0.6, 2.4], [-0.85, 2.2]], nAbajo: [[0.25, 2.0], [0.0, 2.0], [-0.3, 2.1], [-0.6, 2.2], [-0.85, 2.0]],
      quilla: [[0.25, 0.15], [0.1, 0.28], [-0.2, 0.38], [-0.45, 0.25], [-0.65, 0.2], [-0.85, 0.3]], lomo: [[0.25, 0.25], [0, 0.15], [-0.6, 0.05]],
    },
    cola: { eje: [[-0.89, 0.86], [-0.98, 0.86], [-1.08, 0.84], [-1.18, 0.8], [-1.27, 0.75], [-1.35, 0.69], [-1.41, 0.63]], radio: [[0, 0.042], [0.25, 0.038], [0.7, 0.026], [1, 0.012]], fundido: 0.12 },
    patas: {
      del: { J: [[0.17, 0.62], [0.01, 0.46], [0.04, 0.17], [0.07, 0.065]], Jarriba: [0.0, 0.9], x: [0.1, 0.11, 0.095, 0.09],
        secc: [[-0.5, 0.06, 0.07, 0.05], [0.0, 0.075, 0.085, 0.055], [0.6, 0.075, 0.085, 0.055], [0.85, 0.068, 0.078, 0.055], [1.0, 0.065, 0.075, 0.055], [1.2, 0.06, 0.055, 0.05], [1.5, 0.052, 0.045, 0.043], [1.85, 0.04, 0.036, 0.036], [2.0, 0.038, 0.045, 0.037], [2.25, 0.032, 0.034, 0.034], [2.7, 0.032, 0.032, 0.035], [3.0, 0.036, 0.032, 0.038]],
        pie: { alto: 0.072, delante: 0.062, atras: 0.032, ancho: 0.046, centro: 0.012, dedos: 4 } },
      tras: { J: [[-0.7, 0.7], [-0.57, 0.43], [-0.8, 0.22], [-0.78, 0.065]], Jarriba: [-0.6, 0.88], x: [0.085, 0.1, 0.085, 0.08],
        secc: [[-0.5, 0.1, 0.1, 0.06], [0.1, 0.16, 0.18, 0.085], [0.4, 0.14, 0.17, 0.085], [0.7, 0.105, 0.135, 0.07], [0.9, 0.07, 0.1, 0.05], [1.0, 0.062, 0.09, 0.045], [1.3, 0.048, 0.072, 0.04], [1.65, 0.036, 0.045, 0.034], [2.0, 0.034, 0.048, 0.033], [2.2, 0.03, 0.032, 0.031], [2.7, 0.03, 0.03, 0.032], [3.0, 0.034, 0.03, 0.036]],
        pie: { alto: 0.068, delante: 0.058, atras: 0.03, ancho: 0.043, centro: 0.012, dedos: 4 } },
    },
    huesos: { pelvis: -0.68, lomo: -0.45, torax: -0.22, cruz: 0.0, cuello: 3, cola: 6 },
    isquion: [-0.84, 0.62],
    collar: 0.1, bocaMax: 34, meneo: 26, dientes: { r: 0.02, largo: 0.08 },
  };
  C.EJEMPLO.pintar = (ctx) => { const b = C.rgb(ctx.K, "#d8ad74"), cl = C.rgb(ctx.K, "#efdcbc"), d = C.rgb(ctx.K, "#2c2421");
    return (i) => ({ c: i.parte === "pie" && i.yA < 0.012 ? d : C.mezclar(b, cl, suave(0.15, -0.75, i.ny) * suave(0.85, 0.45, i.yA) * 0.4), m: 0, s: i.s || 0 }); };
})();

if (!window.VMBiblioteca.meta || !(() => { try { return window.VMBiblioteca.meta("fauna_cuadrupedo"); } catch (e) { return null; } })()) VMBiblioteca.definir("fauna_cuadrupedo", /*META*/{
  "id": "fauna_cuadrupedo",
  "nombre": "Cuadrúpedo por secciones (base)",
  "categoria": "animales",
  "etiquetas": ["animal", "animales", "fauna", "cuadrupedo", "base", "secciones", "loft"],
  "descripcion": "Base de los cuadrúpedos (window.VMCuadrupedo): piel continua por loft de anillos guiado por los perfiles dorsal, ventral y de patas de la especie (medidos sobre referencias), patas cosidas al tronco, mandíbula articulada, ojos en su cuenca y pesos de piel suaves; se mueve con el motor de VMFauna.",
  "dimensiones": {"alto": 0.75, "largo": 1.0, "ancho": 0.3, "nota": "muestra: perro mediano de ejemplo (alzada 0,57 m)"},
  "apoyo": "suelo bajo el centro del cuerpo; frente +z",
  "requiere": ["fauna"],
  "motor": ["vm-3d.js"],
  "parametros": {"detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]}, "semilla": {"defecto": 3, "tipo": "numero"}},
  "variantes": ["ejemplo"],
  "presets": {},
  "animaciones": ["las de VMFauna.animal: recorrer, sentarse, echarse, …"],
  "muestras": [
    {"titulo": "ejemplo", "opciones": {}, "vista": {"az": 35, "el": 10}},
    {"titulo": "ejemplo · perfil", "opciones": {}, "vista": {"az": 90, "el": 3}},
    {"titulo": "ejemplo · trota", "opciones": {}, "llamar": ["posar", "trotar", 0.2], "vista": {"az": 90, "el": 4}},
    {"titulo": "ejemplo · sentado", "opciones": {}, "llamar": ["posar", "sentado"], "vista": {"az": 40, "el": 8}}
  ]
}/*FIN_META*/, function (K, op) {
  const C = window.VMCuadrupedo;
  if (!C.EJEMPLO) throw new Error("[fauna_cuadrupedo] sin especie de ejemplo");
  return C.construir(K, C.EJEMPLO, op);
});
