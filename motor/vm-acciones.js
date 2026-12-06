/* VideoMaker: acciones con la física ya resuelta (window.VMAcciones). Se carga DESPUÉS de vm-utileria.js.
 *
 * Cada acción se registra una vez al construir la escena (t0 en segundos de la escena) y devuelve {t1, ...}.
 * Todo es función pura de t: el render puede saltar a cualquier instante y la pose es la misma que
 * llegando en secuencia (no hay estado que dependa del orden de los cuadros). Las acciones sobre una
 * misma figura se encadenan EN ORDEN CRONOLÓGICO de llamada: cada una arranca donde terminó la anterior.
 * La figura (U.figura) pasa a ser controlada por VMAcciones desde su primera acción: no mezcles
 * f.caminar/f.pose a mano sobre la misma figura. Unidades: metros, segundos, grados.
 *
 * API: saltar, caminar, correr, sentarse, levantarse, tomar, soltar, dejar, lanzar, caer, mirar,
 *      construir, anticipar; evaluar(t) (se engancha solo a VM.onFrame).
 * Límites documentados en motor/API.md.
 */
(function () {
  "use strict";
  const W = window, THREE = W.THREE, VM = W.VM;
  if (!THREE) { console.error("[VMAcciones] Carga antes three.global.js"); return; }
  const G = Math.PI / 180, GR = 9.81;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mez = (a, b, u) => a + (b - a) * u;
  const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const smm = (u) => { u = clamp(u, 0, 1); return u * u * u * (u * (6 * u - 15) + 10); };
  const wrap180 = (a) => { a = (a + 180) % 360; if (a < 0) a += 360; return a - 180; };
  const lerpAng = (a, b, u) => a + wrap180(b - a) * u;
  const PESOS = { liviano: 0.8, normal: 1, pesado: 1.4 };
  const pf = (p) => (typeof p === "number" ? clamp(p, 0.5, 2.5) : PESOS[p] || 1);
  const REBOTES = { goma: 0.78, pelota: 0.72, plastico: 0.45, madera: 0.36, metal: 0.28, vidrio: 0.12, ceramica: 0.12, piedra: 0.1, tela: 0, papel: 0 };
  const rebote = (r) => (typeof r === "number" ? clamp(r, 0, 0.95) : r in REBOTES ? REBOTES[r] : 0.3);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ------------------------------------------------------------------ registro y motor por cuadro
  const REG = { figs: [], objs: [], enganchado: false };
  function enganchar() {
    if (REG.enganchado) return; REG.enganchado = true;
    if (VM && VM.onFrame) VM.onFrame((t) => evaluar(t));
  }
  function evaluar(t) {
    for (const f of REG.figs) evalFigura(f, t);
    for (const o of REG.objs) evalObjeto(o, t);
  }

  // ------------------------------------------------------------------ medidas y poses base
  function med(f) {
    if (f._m) return f._m;
    f._m = { Lth: Math.abs(f.piernas.I.rodilla.position.y), Lsh: Math.abs(f.piernas.I.tobillo.position.y), Lpie: 0.075, hipY: f.hipY, esc: f.escala,
      Lbr: Math.abs(f.brazos.I.codo.position.y), Lan: Math.abs(f.brazos.I.muneca.position.y) };
    f._m.Lmax = f._m.Lth + f._m.Lsh;
    return f._m;
  }
  const copia = (p) => { const r = {}; for (const k in p) r[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; return r; };
  const POSE0 = { y: 0, cadera: [0, 0, 0], torso: [0, 0, 0], cuello: [0, 0, 0], cabeza: [0, 0, 0], hombroI: [0, 0, 6], hombroD: [0, 0, 6], codoI: 10, codoD: 10,
    munecaI: [0, 0, 0], munecaD: [0, 0, 0], dedosI: 20, dedosD: 20, piernaI: [0, 0, 2], piernaD: [0, 0, 2], rodillaI: 2, rodillaD: 2, tobilloI: 0, tobilloD: 0 };
  function dePie(t) {
    const p = copia(POSE0), r = Math.sin((t || 0) * 1.7);
    p.torso[0] = 1 + r * 0.8; p.cabeza[0] = -1 - r * 0.6; p.hombroI[2] = p.hombroD[2] = 6 + r * 0.6;
    return p;
  }
  // de pie y quieto con las piernas resueltas por la misma IK que usan las acciones (sin saltos al encadenar)
  function quieto(m, t) { const p = dePie(t); ponerPiernas(m, p, m.hipY - 0.001, 0, 0); return p; }
  // altura del tobillo sobre el suelo con el pie girado phi (grados, + = puntera abajo, apoyado en la puntera; − = en el talón)
  const alturaTobillo = (phi) => (phi >= 0 ? 0.075 * Math.cos(phi * G) + 0.14 * Math.sin(phi * G) : 0.075 * Math.cos(-phi * G) + 0.07 * Math.sin(-phi * G));

  // IK analítica de pierna (unidades naturales del esqueleto): cadera a hipH sobre el suelo, tobillo dx por delante de la cadera.
  function piernaIK(m, hipH, dx, alza, phi) {
    const L1 = m.Lth, L2 = m.Lsh;
    const vy = hipH - alturaTobillo(phi || 0) - (alza || 0);
    const phiL = Math.atan2(dx, vy);
    const D = clamp(Math.hypot(dx, vy), Math.abs(L1 - L2) + 1e-3, (L1 + L2) * 0.9995);
    const beta = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
    const gam = Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1));
    const q = phiL + beta, r = Math.PI - gam;
    return { q: q / G, r: r / G, tob: r / G - q / G - (phi || 0) };
  }
  function ponerPierna(pose, lado, ik) { pose["pierna" + lado] = [ik.q, 0, 2]; pose["rodilla" + lado] = ik.r; pose["tobillo" + lado] = ik.tob; }
  function ponerPiernas(m, pose, hipH, dxI, dxD, o) {
    o = o || {};
    ponerPierna(pose, "I", piernaIK(m, hipH, dxI, o.alzaI, o.phiI));
    ponerPierna(pose, "D", piernaIK(m, hipH, dxD, o.alzaD, o.phiD));
    pose.y = (hipH - m.hipY) * m.esc;
  }
  // Agachado en reposo (pies planos y fijos): depth 0 = de pie, 1 = sentadilla profunda; el torso se inclina para equilibrar.
  // La cadera retrocede sobre los pies (que no se mueven): se desplaza la raíz dx hacia atrás.
  // d = flexión de piernas (0…1); incl = inclinación extra del tronco sin flexionar piernas (0…1).
  function agachar(m, cs, d, incl) {
    incl = incl || 0;
    if (d < 1e-3 && incl < 1e-3) return;
    const pose = cs.pose, lean = clamp(52 * Math.min(d, 1) + 55 * incl, 0, 80);
    if (d > 1e-3) {
      const hipH = m.hipY - d * 0.5 * m.hipY, dx = 0.08 + 0.22 * d;
      ponerPiernas(m, pose, hipH, dx, dx);
      cs.x -= Math.sin(cs.giro * G) * dx * m.esc; cs.z -= Math.cos(cs.giro * G) * dx * m.esc;
    }
    pose.torso[0] += lean;
    pose.cabeza[0] -= 0.55 * lean;
    pose.hombroI[0] += 0.85 * lean; pose.hombroD[0] += 0.85 * lean;      // los brazos siguen colgando en vertical
  }

  // ------------------------------------------------------------------ pistas por figura / objeto
  function pista(f) {
    if (f._acc) return f._acc;
    const r = f.raiz, e = { x: r.position.x, y: r.position.y, z: r.position.z, giro: r.rotation.y / G, postura: "pie" };
    f._acc = { ini: e, fin: Object.assign({}, e), cuerpo: [], mods: [], mirada: [], brazos: { I: [], D: [] }, sost: { I: null, D: null }, avisos: {} };
    med(f); REG.figs.push(f); enganchar();
    return f._acc;
  }
  function aviso(A, clave, msg) { if (!A.avisos[clave]) { A.avisos[clave] = 1; console.warn("[VMAcciones] " + msg); } }

  function pistaObj(o) {
    if (o._acc) return o._acc;
    o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o), c = box.getCenter(V3()), sz = box.getSize(V3());
    o._acc = { ini: { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }, segs: [], vis0: null,
      cOff: c.clone().sub(o.position), ofsBase: o.position.y - box.min.y, size: sz, radio: clamp(Math.min(sz.x, sz.y, sz.z) / 2, 0.015, 0.12), tipoVis: null };
    REG.objs.push(o); enganchar();
    return o._acc;
  }
  // posición del pivote del objeto en t sin tocar la escena (null si va en una mano)
  function posLibre(o, t) {
    const A = pistaObj(o); let seg = null;
    for (const s of A.segs) { if (s.t0 <= t) seg = s; else break; }
    if (!seg) return A.ini.p.clone();
    if (seg.tipo === "llev") return null;
    return seg.fn(t);
  }
  const centroLibre = (o, t) => { const p = posLibre(o, t); return p ? p.add(pistaObj(o).cOff) : null; };
  function aMundo(x) {
    if (!x) return null;
    if (x.isVector3) return x.clone();
    if (Array.isArray(x)) return V3(x[0], x[1], x[2]);
    if (x.isObject3D) return x.getWorldPosition(V3());
    return V3(x.x, x.y, x.z);
  }
  const xz = (p) => (p && p.isObject3D ? [p.position.x, p.position.z] : p.length >= 3 ? [p[0], p[2]] : [p[0], p[1]]);

  // ------------------------------------------------------------------ evaluación del cuerpo
  function reposo(f, e, t) {
    const m = med(f);
    let pose;
    if (e.postura === "sentado") pose = poseSentado(f, e.asiento, 1, 0, t);
    else pose = quieto(m, t);
    return { x: e.x, y: e.y, z: e.z, giro: e.giro, pose, reposo: true, postura: e.postura, est: e, m };
  }
  function evalCuerpo(f, t) {
    const A = f._acc; let seg = null;
    for (const s of A.cuerpo) { if (s.t0 <= t) seg = s; else break; }
    if (!seg) return reposo(f, A.ini, t);
    if (t <= seg.t1) return seg.eval(t);
    return reposo(f, seg.fin, t);
  }
  function aplicarMods(f, A, t, cs) {
    if (!A.mods.length) return;
    let d = 0, tx = 0, ty = 0, inc = 0;
    for (const md of A.mods) { const r = md.fn(t); if (r) { d += r.depth || 0; inc += r.incl || 0; tx += r.tx || 0; ty += r.ty || 0; } }
    if (d > 1e-3 || inc > 1e-3) { if (cs.reposo && cs.postura === "pie") agachar(med(f), cs, d, inc); else aviso(A, "agachar", "agacharse solo funciona con la figura quieta y de pie"); }
    cs.pose.torso[0] += tx; cs.pose.torso[1] += ty; cs.pose.cabeza[0] -= 0.4 * tx; cs.pose.cabeza[1] -= 0.4 * ty;
  }

  // mirada: cabeza primero, torso después, con tope de giro del cuello
  function aplicarMirada(f, A, t, pose, cs) {
    const act = A.mirada.filter((s) => s.t0 <= t);
    if (!act.length) return;
    const head = f.cabeza.getWorldPosition(V3()), hl = f.raiz.worldToLocal(head.clone());
    let yaw = 0, pit = 0, wT = 0;
    const bodyYaw = (pose.cadera[1] + pose.torso[1]);
    for (const s of act) {
      const tt = Math.min(t, s.t0 + 5);
      const wH = sm((t - s.t0) / s.dH), w = s.desde ? 1 : sm((t - s.t0 - 0.1) / s.dT);
      let ny = 0, np = 0;
      const P = s.objetivo ? s.objetivo(tt) : null;
      if (P) {
        const d = f.raiz.worldToLocal(P.clone()).sub(hl);
        ny = Math.atan2(d.x, d.z) / G - bodyYaw; np = Math.atan2(-d.y, Math.hypot(d.x, d.z)) / G;
        if (Math.hypot(d.x, d.z) < 0.03) { ny = 0; }
      }
      yaw = mez(yaw, ny, s.desde ? Math.max(wH, 0) : wH); pit = mez(pit, np, wH); wT = w;
    }
    yaw = clamp(wrap180(yaw), -140, 140);
    const tgtT = clamp(0.3 * yaw + Math.max(0, Math.abs(yaw) - 55) * Math.sign(yaw), -38, 38);
    const tor = tgtT * wT, cab = clamp(yaw - tor, -62, 62);
    const p = clamp(pit, -35, 45);
    pose.torso[1] += tor; pose.cuello[1] += 0.4 * cab; pose.cabeza[1] += 0.6 * cab;
    pose.cuello[0] += 0.4 * p; pose.cabeza[0] += 0.6 * p;
  }

  // ------------------------------------------------------------------ IK de brazo (con el esqueleto real)
  const AGARRE = V3(0, -0.105, 0.04);
  function ikBrazo(f, lado, P, mw, rObj) {
    const br = f.brazos[lado], s = lado === "I" ? 1 : -1;
    const ag = AGARRE.clone(); ag.z = 0.03 + (rObj || 0) / f.escala * 0.9;
    const loc = f.torso.worldToLocal(P.clone()), hp = br.hombro.position;
    const vx = loc.x - hp.x, vy = loc.y - hp.y, vz = loc.z - hp.z, D = Math.hypot(vx, vy, vz) || 1e-4, m = med(f);
    let x;
    {
      const cz = Math.sqrt(Math.max(0, 1 - Math.pow(clamp(s * vx / D, -1, 1), 2)));
      x = [Math.atan2(vz, -vy) / G, Math.asin(clamp(s * vx / D, -1, 1)) / G, 40 + 0 * cz];
      const Dn = clamp(D, Math.abs(m.Lbr - m.Lan) + 0.01, (m.Lbr + m.Lan) * 0.98);
      x[2] = (Math.PI - Math.acos(clamp((m.Lbr * m.Lbr + m.Lan * m.Lan - Dn * Dn) / (2 * m.Lbr * m.Lan), -1, 1))) / G;
    }
    const lo = [-100, -40, 3], hi = [175, 100, 150], WZ = 0.0007;
    const fk = (a) => {
      br.hombro.rotation.set(-a[0] * G, 0, s * a[1] * G); br.codo.rotation.set(-a[2] * G, 0, 0);
      br.muneca.rotation.set(-mw[0] * G, s * mw[1] * G, s * mw[2] * G);
      br.hombro.updateMatrixWorld(true);
      return br.muneca.localToWorld(ag.clone());
    };
    let err = 0;
    for (let it = 0; it < 24; it++) {
      const p0 = fk(x), r = [p0.x - P.x, p0.y - P.y, p0.z - P.z, WZ * (x[1] - 8)];   // la 4.ª fila prefiere el brazo cerca del cuerpo
      err = Math.hypot(r[0], r[1], r[2]); if (err < 0.002 && it > 1) break;
      const J = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, WZ, 0]];
      for (let j = 0; j < 3; j++) {
        const y = x.slice(); y[j] += 0.6; const p1 = fk(y);
        J[0][j] = (p1.x - p0.x) / 0.6; J[1][j] = (p1.y - p0.y) / 0.6; J[2][j] = (p1.z - p0.z) / 0.6;
      }
      const A3 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
      for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) { for (let k = 0; k < 4; k++) A3[i][j] += J[k][i] * J[k][j]; } A3[i][i] += 6e-6; for (let k = 0; k < 4; k++) b[i] -= J[k][i] * r[k]; }
      const d = resolver3(A3, b); if (!d) break;
      for (let j = 0; j < 3; j++) x[j] = clamp(x[j] + clamp(d[j], -25, 25), lo[j], hi[j]);
    }
    { const p0 = fk(x); err = Math.hypot(p0.x - P.x, p0.y - P.y, p0.z - P.z); }
    fk(x);
    return { h: [x[0], 0, x[1]], c: x[2], x, err };
  }
  function resolver3(A, b) {
    const M = [A[0].concat(b[0]), A[1].concat(b[1]), A[2].concat(b[2])];
    for (let i = 0; i < 3; i++) {
      let p = i; for (let k = i + 1; k < 3; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
      if (Math.abs(M[p][i]) < 1e-14) return null;
      [M[i], M[p]] = [M[p], M[i]];
      for (let k = i + 1; k < 3; k++) { const q = M[k][i] / M[i][i]; for (let j = i; j < 4; j++) M[k][j] -= q * M[i][j]; }
    }
    const x = [0, 0, 0];
    for (let i = 2; i >= 0; i--) { let s = M[i][3]; for (let j = i + 1; j < 3; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
    return x;
  }
  function aplicarBrazos(f, A, t, pose) {
    for (const lado of ["I", "D"]) {
      const segs = A.brazos[lado];
      if (!segs.length) continue;
      const act = [];
      for (const s of segs) { if (s.t0 <= t) act.push({ s, e: s.estado(Math.min(t, s.t1), t) }); else break; }
      if (!act.length) continue;
      let ini = 0; for (let i = act.length - 1; i >= 0; i--) { if (act[i].e.w >= 0.999) { ini = i; break; } }
      let cur = { h: pose["hombro" + lado].slice(), c: pose["codo" + lado], m: pose["muneca" + lado].slice(), d: pose["dedos" + lado] };
      for (let i = ini; i < act.length; i++) {
        const e = act[i].e, st = act[i].s;
        if (e.w <= 1e-4) continue;
        const ik = ikBrazo(f, lado, e.P, e.m, st.r);
        f._ikErr = ik.err;
        if (ik.err > 0.035 && st.aviso) st.aviso(ik.err);
        const w = e.w;
        cur = { h: cur.h.map((v, k) => mez(v, ik.h[k], w)), c: mez(cur.c, ik.c, w), m: cur.m.map((v, k) => mez(v, e.m[k], w)), d: mez(cur.d, e.d, w) };
      }
      pose["hombro" + lado] = cur.h; pose["codo" + lado] = cur.c; pose["muneca" + lado] = cur.m; pose["dedos" + lado] = cur.d;
    }
  }

  function sueloMin(f) { // altura (m) del punto más bajo de las suelas respecto a la raíz
    f.raiz.updateMatrixWorld(true);
    let mn = 1e9;
    for (const l of ["I", "D"]) for (const z of [-0.07, 0.17]) {
      const p = f.piernas[l].tobillo.localToWorld(V3(0, -0.075, z));
      mn = Math.min(mn, f.raiz.worldToLocal(p).y);
    }
    return mn;
  }

  function evalFigura(f, t) {
    const A = f._acc, cs = evalCuerpo(f, t), pose = cs.pose;
    aplicarMods(f, A, t, cs);
    f.raiz.position.set(cs.x, cs.y, cs.z); f.raiz.rotation.y = cs.giro * G;
    if (A.mirada.length) { f.pose(pose); f.raiz.updateMatrixWorld(true); aplicarMirada(f, A, t, pose, cs); }
    if (A.brazos.I.length || A.brazos.D.length) { f.pose(pose); f.raiz.updateMatrixWorld(true); aplicarBrazos(f, A, t, pose); }
    f.pose(pose);
    if (cs.vuelo) { const mn = sueloMin(f); if (mn < 0) { pose.y -= mn; f.pose(pose); } }
    f.raiz.updateMatrixWorld(true);
    return cs;
  }

  // ------------------------------------------------------------------ evaluación de objetos
  const _M = new THREE.Matrix4(), _S = V3();
  function evalObjeto(o, t) {
    const A = o._acc; let seg = null;
    for (const s of A.segs) { if (s.t0 <= t) seg = s; else break; }
    if (A.vis0 !== null) o.visible = t >= A.vis0;
    if (!seg) { o.position.copy(A.ini.p); o.quaternion.copy(A.ini.q); o.scale.copy(A.ini.s); return; }
    if (seg.tipo === "llev") {
      _M.multiplyMatrices(seg.f.brazos[seg.lado].muneca.matrixWorld, seg.Mrel);
      if (o.parent) { o.parent.updateMatrixWorld(); _M.premultiply(_S2.copy(o.parent.matrixWorld).invert()); }
      _M.decompose(o.position, o.quaternion, o.scale);
      if (seg.qFin && t > seg.tq0) o.quaternion.slerp(seg.qFin, sm((t - seg.tq0) / (seg.tq1 - seg.tq0)));   // se endereza al apoyarse
      return;
    }
    o.position.copy(seg.fn(t));
    if (seg.qfn) o.quaternion.copy(seg.qfn(t)); else if (seg.q) o.quaternion.copy(seg.q);
    if (seg.sfn) o.scale.copy(seg.sfn(t));
  }
  const _S2 = new THREE.Matrix4();

  // trayectoria balística con rebotes: devuelve {fn(t), tReposo, tImpacto}
  function balistica(t0, p0, v0, suelo, e, g, fr) {
    g = g || GR; fr = fr === undefined ? 0.7 : fr;
    const tr = []; let t = t0, x = p0.x, y = p0.y, z = p0.z, vx = v0.x, vy = v0.y, vz = v0.z, tImp = null;
    for (let k = 0; k < 9; k++) {
      const disc = vy * vy + 2 * g * (y - suelo), tau = disc < 0 ? 0 : (vy + Math.sqrt(disc)) / g;
      tr.push({ t, x, y, z, vx, vy, vz, tau });
      const vimp = vy - g * tau;
      x += vx * tau; z += vz * tau; t += tau; y = suelo;
      if (tImp === null) tImp = t;
      const vn = -vimp * e;
      if (vn < 0.22 || tau <= 0) break;
      vy = vn; vx *= fr; vz *= fr;
    }
    const fin = V3(x, suelo, z), tRep = t;
    return { tReposo: tRep, tImpacto: tImp, fn: (tt) => {
      if (tt >= tRep) return fin.clone();
      let s = tr[0]; for (const q of tr) { if (q.t <= tt) s = q; else break; }
      const u = Math.max(0, tt - s.t);
      return V3(s.x + s.vx * u, Math.max(suelo, s.y + s.vy * u - 0.5 * g * u * u), s.z + s.vz * u);
    } };
  }

  // ------------------------------------------------------------------ marcha (caminar / correr)
  function rutaDe(pts) {
    const P = pts.map((p) => new THREE.Vector2(p[0], p[1])), cum = [0], H = [];
    for (let i = 1; i < P.length; i++) { cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1])); H.push(Math.atan2(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y) / G); }
    const total = cum[cum.length - 1];
    return { total, en(d) {
      d = clamp(d, 0, total); let i = 0; while (i < P.length - 2 && cum[i + 1] < d) i++;
      const u = (cum[i + 1] - cum[i]) > 0 ? (d - cum[i]) / (cum[i + 1] - cum[i]) : 1;
      return [mez(P[i].x, P[i + 1].x, u), mez(P[i].y, P[i + 1].y, u)];
    }, rumbo(d) {
      d = clamp(d, 0, total); let i = 0; while (i < H.length - 1 && cum[i + 1] < d) i++;
      let h = H[i];
      for (let v = 1; v < H.length; v++) { const w = Math.min(0.4, (cum[v] - cum[v - 1]) / 2, (cum[v + 1] - cum[v]) / 2); if (Math.abs(d - cum[v]) < w) h = lerpAng(H[v - 1], H[v], sm((d - (cum[v] - w)) / (2 * w))); }
      return h;
    } };
  }

  function marcha(f, o, tipo) {
    const A = pista(f), m = med(f), e0 = A.fin, t0 = o.t0 || 0, esc = m.esc, alt = f.altura;
    const run = tipo === "correr";
    let pts;
    if (o.recorrido) pts = o.recorrido.map(xz);
    else if (o.hasta) pts = [o.desde ? xz(o.desde) : [e0.x, e0.z], xz(o.hasta)];
    else { console.warn("[VMAcciones] " + tipo + ": falta hasta o recorrido"); return { t1: t0 }; }
    if (o.desde && o.recorrido) pts.unshift(xz(o.desde));
    const ini = pts[0];
    if (Math.hypot(ini[0] - e0.x, ini[1] - e0.z) > 0.05) { console.warn("[VMAcciones] " + tipo + ": la figura no está en 'desde' (salta " + Math.hypot(ini[0] - e0.x, ini[1] - e0.z).toFixed(2) + " m); termina la acción anterior ahí"); }
    pts = pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-3);
    const ruta = rutaDe(pts), T = ruta.total;
    if (T < 0.05) return { t1: t0 };
    const S0 = (run ? 0.6 : 0.355) * alt, v0 = (run ? 3.4 : 1.3) * Math.sqrt(alt / 1.75);
    const a = run ? 0.4 : 0.45;
    let dur;
    if (o.t1 !== undefined) dur = Math.max(o.t1 - t0, 0.6); else dur = T / (o.velocidad || v0) + a;
    const aa = Math.min(a, dur / 2.4), vmax = T / (dur - aa);
    if (!run && vmax > 2.3) aviso(A, "veloz", "caminar a " + vmax.toFixed(1) + " m/s es demasiado rápido: usa correr");
    if (run && vmax < 2.2) aviso(A, "lento", "correr a " + vmax.toFixed(1) + " m/s es muy lento: usa caminar");
    const nP = Math.max(1, Math.round(T / S0)), S = T / nP, c = (run ? 0.3 : 0.55) * S;
    // pisadas: pie I = 'A' (sale primero), pie D = 'B'
    const pl = { I: [{ g: 0, a: -1e9, b: 0 }], D: [{ g: 0, a: -1e9, b: c }] };
    for (let k = 1; k <= nP; k++) { const pie = k % 2 ? "I" : "D"; pl[pie].push({ g: k * S, a: k * S - c, b: k === nP ? 1e9 : k * S + c }); }
    { const k = nP + 1, pie = k % 2 ? "I" : "D"; pl[pie].push({ g: nP * S, a: T, b: 1e9 }); }
    const piePos = (lista, d) => {
      for (let i = 0; i < lista.length; i++) {
        const p = lista[i];
        if (d < p.a) { const q = lista[i - 1], u = clamp((d - q.b) / (p.a - q.b), 0, 1); return { x: mez(q.g, p.g, sm(u)), u }; }
        if (d <= p.b) return { x: p.g, u: -1 };
      }
      return { x: lista[lista.length - 1].g, u: -1 };
    };
    const sc = alt / 1.75;
    const alzaMax = (run ? 0.17 : 0.065) * sc / esc, brazoA = run ? 42 : 24, leanB = run ? 13 : 3, leanA = run ? 7 : 4.5;
    const Leff = (run ? 0.97 : 0.93) * m.Lmax;
    const Hm = m.Lpie + Math.sqrt(Leff * Leff - Math.pow(0.25 * S / esc, 2));
    const Hbase = m.Lpie + Math.sqrt(Math.pow(0.97 * m.Lmax, 2) - Math.pow(c / esc, 2));
    const giro0 = e0.giro, TOFF = run ? 30 : 24;
    const perfil = (tau) => {
      if (tau <= 0) return { d: 0, v: 0, ac: 0 };
      if (tau >= dur) return { d: T, v: 0, ac: 0 };
      if (tau < aa) { const u = tau / aa; return { d: vmax * aa * (u * u * u - u * u * u * u / 2), v: vmax * sm(u), ac: vmax / aa * 6 * u * (1 - u) }; }
      if (tau < dur - aa) return { d: vmax * aa * 0.5 + vmax * (tau - aa), v: vmax, ac: 0 };
      const u = (dur - tau) / aa; return { d: T - vmax * aa * (u * u * u - u * u * u * u / 2), v: vmax * sm(u), ac: -vmax / aa * 6 * u * (1 - u) };
    };
    const evalM = (t) => {
      const tau = t - t0, { d, v, ac } = perfil(tau), pose = quieto(m, t);
      const wd = sm(Math.min(d, T - d) / (0.4 * S)), wv = clamp(v / vmax, 0, 1);
      let hipH;
      const ph = d / S;
      if (run) {
        const u = ph - Math.round(ph), au = Math.abs(u), cs_ = c / S;
        const y = au < cs_ ? -0.05 * Math.cos(Math.PI * u / (2 * cs_)) : 0.055 * Math.sin(Math.PI / 2 * (au - cs_) / (0.5 - cs_));
        hipH = Hbase + y * sc * wv * wv + 0 * y;
        hipH = mez(m.hipY - 0.001, hipH, wd);
      } else {
        const dxn = clamp((ph - Math.round(ph)) * S / esc, -Leff * 0.9, Leff * 0.9);
        const pend = m.Lpie + Math.sqrt(Leff * Leff - dxn * dxn);
        hipH = mez(m.hipY - 0.001, Hm + 0.55 * (pend - Hm), wd);
      }
      const piernas = {};
      for (const l of ["I", "D"]) {
        const pp = piePos(pl[l], d), dxw = pp.x - d;
        let alza = 0, phi = 0, phiT = 0;
        if (pp.u >= 0) {
          const u = pp.u;
          alza = alzaMax * Math.sin(Math.PI * Math.pow(u, run ? 0.8 : 1));
          phiT = TOFF * (1 - sm(u / 0.3));                  // despegue de la puntera: sigue como al salir del apoyo
          phi = (run ? 28 : 22) * Math.pow(Math.sin(Math.PI * u), 1.2) - 12 * Math.sin(Math.PI * clamp((u - 0.6) / 0.4, 0, 1)) + phiT;
        } else if (dxw < -0.25 * S) { phiT = TOFF * sm((-dxw / S - 0.25) / 0.3) * wd; phi = phiT; }
        // con el talón levantado la puntera es el pivote: el tobillo se adelanta/atrasa para que la puntera quede fija
        const dx = dxw / esc + 0.14 * (1 - Math.cos(phiT * G)) + 0.075 * Math.sin(phiT * G);
        piernas[l] = { dx, alza, phi, dxw };
      }
      ponerPierna(pose, "I", piernaIK(m, hipH, piernas.I.dx, piernas.I.alza, piernas.I.phi));
      ponerPierna(pose, "D", piernaIK(m, hipH, piernas.D.dx, piernas.D.alza, piernas.D.phi));
      pose.y = (hipH - m.hipY) * esc;
      const sig = clamp((piernas.I.dxw - piernas.D.dxw) / S, -1.2, 1.2) * wd;
      pose.hombroI = [-brazoA * sig, 0, 7]; pose.hombroD = [brazoA * sig, 0, 7];
      pose.codoI = (run ? 80 : 14) + (run ? 18 : 14) * Math.max(0, -sig); pose.codoD = (run ? 80 : 14) + (run ? 18 : 14) * Math.max(0, sig);
      if (run) { pose.dedosI = pose.dedosD = 60; pose.munecaI = [0, -50, 0]; pose.munecaD = [0, -50, 0]; }
      const lean = leanB * wv + leanA * (ac / (1.5 * vmax / aa)) * (ac >= 0 ? 1 : 0.6);
      pose.torso = [lean + pose.torso[0] * (1 - wd), (run ? 12 : 7) * sig, 0]; pose.cabeza[0] = -0.6 * lean + pose.cabeza[0] * (1 - wd);
      const pos = ruta.en(d), turn = lerpAng(giro0, ruta.rumbo(d), sm(tau / Math.max(0.3, aa)));
      return { x: pos[0], y: e0.y, z: pos[1], giro: turn, pose, reposo: false, postura: "pie" };
    };
    const fp = ruta.en(T), fin = Object.assign({}, e0, { x: fp[0], z: fp[1], giro: ruta.rumbo(T), postura: "pie" });
    A.cuerpo.push({ t0, t1: t0 + dur, eval: evalM, fin });
    A.fin = fin;
    return { t1: t0 + dur, distancia: T, pasos: nP };
  }

  // ------------------------------------------------------------------ saltar
  function saltar(f, o) {
    o = o || {};
    const A = pista(f), m = med(f), e0 = A.fin, t0 = o.t0 || 0, P = pf(o.peso), esc = m.esc, g = o.gravedad || GR;
    const h = o.altura === undefined ? 0.45 : o.altura, dist = o.distancia || 0, dir = (e0.giro + (o.direccion || 0)) * G;
    const dv = [Math.sin(dir), Math.cos(dir)], hv = [Math.sin(e0.giro * G), Math.cos(e0.giro * G)];
    const ta = 0.34 * P, tp = 0.17 * P, Tf = 2 * Math.sqrt(2 * h / g), vland = g * Tf / 2;
    const dmax = clamp(0.4 + 0.55 * h, 0.4, 0.95) * (P > 1 ? 1.05 : 1);
    const dl = clamp(0.2 + 0.55 * vland / 4, 0.25, 0.9);
    const tAbs = 0.16 * P, tRec = 0.4 * P;
    const corr = (ph) => 0.14 * (1 - Math.cos(ph * G)) + 0.075 * Math.sin(ph * G);   // con el talón en el aire la puntera es el pivote
    const phiTO = 38, phiL = 12, dxL0 = 0.09, dxL = dxL0 + corr(12), dxTO = corr(38);
    const Hc = m.hipY * (1 - 0.5 * dmax), dxC = 0.1 + 0.28 * dmax;
    const Hto = m.Lmax * 0.9995 + alturaTobillo(phiTO);
    const Hl = Math.sqrt(Math.pow(m.Lmax * 0.9995, 2) - dxL * dxL) + alturaTobillo(phiL);
    const HcL = m.hipY * (1 - 0.5 * dl), dxCL = 0.1 + 0.28 * dl;
    const legTO = piernaIK(m, Hto, dxTO, 0, phiTO), legL = piernaIK(m, Hl, dxL, 0, phiL);
    const tuck = clamp(h / 0.5, 0.35, 1.25), hh = h / esc;
    const t1 = t0 + ta + tp + Tf + tAbs + tRec;
    const tTO = t0 + ta + tp, tL = tTO + Tf;
    const Fland = [e0.x + dv[0] * dist, e0.z + dv[1] * dist];                    // donde quedan los pies al final
    const hipL = [Fland[0] - hv[0] * dxL0 * esc, Fland[1] - hv[1] * dxL0 * esc];    // cadera al tocar el suelo
    const rootDx = (dx, F) => [F[0] - hv[0] * dx * esc, F[1] - hv[1] * dx * esc];
    const armPose = (pose, hx, hz, c, lean) => { pose.hombroI = [hx, 0, hz]; pose.hombroD = [hx, 0, hz]; pose.codoI = pose.codoD = c; pose.torso[0] = lean; pose.cabeza[0] = -0.5 * lean; };
    const evalM = (t) => {
      const pose = quieto(m, t); let x = e0.x, z = e0.z, vuelo = false;
      const tau = t - t0;
      if (tau <= 0) return { x, y: e0.y, z, giro: e0.giro, pose, reposo: true, postura: "pie" };
      if (tau < ta) {                                    // anticipación: flexión, centro de masa abajo, brazos atrás
        const u = sm(tau / ta), dd = dmax * u;
        const H = mez(m.hipY, Hc, u), dx = mez(0.0, dxC, u);
        ponerPiernas(m, pose, H, dx, dx); [x, z] = rootDx(dx, [e0.x, e0.z]);
        armPose(pose, -45 * u, 8, 8 + 20 * u, 8 + 24 * dmax * u + 0 * dd);
      } else if (tau < ta + tp) {                        // despegue: extensión explosiva y brazos arriba
        const u = (tau - ta) / tp, ue = Math.pow(u, 1.6), ph = phiTO * sm((u - 0.45) / 0.55);
        const dx0 = mez(dxC, 0, ue), dxe = dx0 + corr(ph);
        ponerPiernas(m, pose, mez(Hc, Hto, ue), dxe, dxe, { phiI: ph, phiD: ph }); [x, z] = rootDx(dx0, [e0.x, e0.z]);
        const au = sm(u * 1.15);
        armPose(pose, mez(-45, 150, au), 8 + 10 * au, mez(28, 12, au), mez(8 + 24 * dmax, 4, sm(u)));
      } else if (tau < ta + tp + Tf) {                   // vuelo: parábola (sube frenando, cae acelerando) y piernas recogidas
        vuelo = true;
        const u = (tau - ta - tp) / Tf, w = Math.pow(Math.sin(Math.PI * u), 0.9);
        const H = mez(Hto, Hl, u) + 4 * hh * u * (1 - u);
        const q = mez(legTO.q, legL.q, u) + 42 * tuck * w, r = mez(legTO.r, legL.r, u) + 78 * tuck * w, phi = mez(phiTO, phiL, u);
        for (const l of ["I", "D"]) { const sg = l === "I" ? 1 : -1; pose["pierna" + l] = [q + sg * 5 * w, 0, 2 + 3 * w]; pose["rodilla" + l] = r; pose["tobillo" + l] = r - q - phi * (1 - 0.4 * w); }
        pose.y = (H - m.hipY) * esc;
        armPose(pose, mez(150, 55, sm(u)), 14 - 6 * u, mez(12, 18, u), mez(4, 10, u) + 8 * Math.sin(Math.PI * u));
        const hipT = rootDx(0, [e0.x, e0.z]); x = mez(hipT[0], hipL[0], u); z = mez(hipT[1], hipL[1], u);
      } else {                                           // aterrizaje: absorbe flexionando y se recupera
        const ts = tau - ta - tp - Tf;
        const ua = sm(ts / tAbs), ur = ts < tAbs ? 0 : smm((ts - tAbs) / tRec);
        const ph = phiL * (1 - sm(ts / 0.07));
        let H = mez(Hl, HcL, ua), dx = mez(dxL0, dxCL, ua);
        H = mez(H, m.hipY, ur); dx = mez(dx, 0, ur);
        ponerPiernas(m, pose, H, dx + corr(ph), dx + corr(ph), { phiI: ph, phiD: ph }); [x, z] = rootDx(dx, Fland);
        const hx = ts < tAbs ? mez(55, 25, ua) : mez(25, 0, ur);
        armPose(pose, hx, mez(8, 6, ur), mez(20, 10, ur), mez(10, 8 + 22 * dl, ua) * (1 - ur) + 1 * ur);
      }
      return { x, y: e0.y, z, giro: e0.giro, pose, reposo: false, postura: "pie", vuelo };
    };
    const fin = Object.assign({}, e0, { x: Fland[0], z: Fland[1], postura: "pie" });
    A.cuerpo.push({ t0, t1, eval: evalM, fin }); A.fin = fin;
    return { t1, tDespegue: tTO, tAterrizaje: tL, duracionVuelo: Tf };
  }

  // ------------------------------------------------------------------ sentarse / levantarse
  function poseSentado(f, as, p, lean, t) {
    const m = med(f), pose = quieto(m, t);
    const ep = sm(clamp(p * 1.25, 0, 1));
    ponerPiernas(m, pose, mez(m.hipY, as.hipH, sm(p)), as.dxf * ep, as.dxf * ep);
    pose.torso[0] = 6 * p + lean; pose.cabeza[0] = -0.5 * (6 * p + lean);
    pose.hombroI = [20 * p, 0, 6 + 2 * p]; pose.hombroD = [20 * p, 0, 6 + 2 * p]; pose.codoI = pose.codoD = mez(10, 42, p);
    return pose;
  }
  function asientoDe(x) {
    if (x && x.isObject3D) { const b = new THREE.Box3().setFromObject(x), c = b.getCenter(V3()); return V3(c.x, b.max.y, c.z); }
    return aMundo(x && x.pos ? x.pos : x);
  }
  function sentarse(f, o) {
    o = o || {};
    const A = pista(f), m = med(f), e0 = A.fin, t0 = o.t0 || 0, P = pf(o.peso), esc = m.esc;
    if (e0.postura === "sentado") { console.warn("[VMAcciones] sentarse: la figura ya está sentada"); return { t1: t0 }; }
    const S = asientoDe(o.asiento), g = e0.giro * G, dir = [Math.sin(g), Math.cos(g)];
    const F = [e0.x, e0.z], hipH = (S.y - e0.y) / esc + 0.085;
    let dxf = ((F[0] - S.x) * dir[0] + (F[1] - S.z) * dir[1]) / esc;
    if (dxf < 0.2 || dxf > 0.6) { aviso(A, "dxs", "sentarse: la figura está a " + (dxf * esc).toFixed(2) + " m del asiento; debe estar de espaldas a él a ~0,35–0,45 m"); dxf = clamp(dxf, 0.2, 0.6); }
    const lat = [S.x - (F[0] - dir[0] * dxf * esc), S.z - (F[1] - dir[1] * dxf * esc)];
    const dur = 0.95 * P, as = { hipH, dxf };
    const info = { F, lat, dir, dxf, as };
    const evalM = (t) => {
      const tau = clamp((t - t0) / dur, 0, 1), p = sm(clamp((tau - 0.2) / 0.8, 0, 1));
      const lean = 24 * Math.sin(Math.PI * clamp(tau * 1.05, 0, 1)) * (1 - 0.3 * p);
      const pose = poseSentado(f, as, p, lean, t);
      const dxp = dxf * sm(clamp(p * 1.25, 0, 1));
      pose.hombroI[0] += 20 * Math.sin(Math.PI * tau); pose.hombroD[0] += 20 * Math.sin(Math.PI * tau);
      return { x: F[0] - dir[0] * dxp * esc + lat[0] * p, y: e0.y, z: F[1] - dir[1] * dxp * esc + lat[1] * p, giro: e0.giro, pose, reposo: false, postura: "pie" };
    };
    const fin = { x: S.x, y: e0.y, z: S.z, giro: e0.giro, postura: "sentado", asiento: as, info };
    A.cuerpo.push({ t0, t1: t0 + dur, eval: evalM, fin }); A.fin = fin;
    return { t1: t0 + dur };
  }
  function levantarse(f, o) {
    o = o || {};
    const A = pista(f), m = med(f), e0 = A.fin, t0 = o.t0 || 0, P = pf(o.peso), esc = m.esc;
    if (e0.postura !== "sentado") { console.warn("[VMAcciones] levantarse: la figura no está sentada (usa sentarse antes)"); return { t1: t0 }; }
    const { F, lat, dir, dxf, as } = e0.info, dur = 1.0 * P;
    const evalM = (t) => {
      const tau = clamp((t - t0) / dur, 0, 1), pr = 1 - sm(clamp((tau - 0.3) / 0.7, 0, 1));
      const lean = 26 * Math.sin(Math.PI * clamp(tau * 1.3, 0, 1)) * (tau < 0.8 ? 1 : (1 - sm((tau - 0.8) / 0.2)));
      const pose = poseSentado(f, as, pr, lean, t), dxp = dxf * sm(clamp(pr * 1.25, 0, 1));
      pose.hombroI[0] += 18 * Math.sin(Math.PI * tau); pose.hombroD[0] += 18 * Math.sin(Math.PI * tau);
      return { x: F[0] - dir[0] * dxp * esc + lat[0] * pr, y: e0.y, z: F[1] - dir[1] * dxp * esc + lat[1] * pr, giro: e0.giro, pose, reposo: false, postura: "pie" };
    };
    const fin = { x: F[0], y: e0.y, z: F[1], giro: e0.giro, postura: "pie" };
    A.cuerpo.push({ t0, t1: t0 + dur, eval: evalM, fin }); A.fin = fin;
    return { t1: t0 + dur };
  }

  // ------------------------------------------------------------------ mirar
  function objetivoMirada(x) {
    if (x === null || x === undefined) return null;
    if (typeof x === "function") return (t) => aMundo(x(t));
    if (x.isObject3D && x._acc) { const A = x._acc; return (t) => { const c = centroLibre(x, t); return c || x.getWorldPosition(V3()); }; }
    if (x.isObject3D && x.cabeza && false) return null;
    if (x.raiz && x.cabeza) return () => x.cabeza.getWorldPosition(V3());
    if (x.isObject3D) return () => x.getWorldPosition(V3());
    const p = aMundo(x); return () => p.clone();
  }
  function mirar(f, punto, o) {
    o = o || {};
    const A = pista(f), t0 = o.t0 || 0, P = pf(o.peso);
    const dH = (o.duracion || 0.24) * P, dT = 0.55 * P;
    A.mirada.push({ t0, dH, dT, desde: A.mirada.length > 0 && A.mirada[A.mirada.length - 1].objetivo !== null, objetivo: objetivoMirada(punto) });
    return { t1: t0 + dT };
  }

  // ------------------------------------------------------------------ brazo: tomar / dejar / soltar / lanzar
  const carryLocal = (f, lado) => V3((lado === "I" ? 1 : -1) * 0.1, 0.27, 0.3);
  const manoDe = (f, o, obj, t0) => {
    evalFigura(f, t0);
    if (o.mano) return o.mano === "izq" || o.mano === "I" ? "I" : "D";
    const c = centroLibre(obj, t0);
    return c && f.raiz.worldToLocal(c).x > 0 ? "I" : "D";
  };
  const MUNECA = [8, -80, 0];
  function tomar(f, obj, o) {
    o = o || {};
    const A = pista(f), O = pistaObj(obj), m = med(f), t0 = o.t0 || 0, P = pf(o.peso), Po = pf(o.pesoObjeto || o.peso);
    const lado = manoDe(f, o, obj, t0), s = lado === "I" ? 1 : -1;
    const tR0 = t0 + 0.2 * P, durR = 0.55 * P * (0.85 + 0.15 * Po), tArr = tR0 + durR, tGrip = tArr + 0.14, durC = 0.5 * P * Po, tC0 = tGrip + 0.12, t1 = tC0 + durC;
    const Pg = centroLibre(obj, tGrip);
    if (!Pg) { console.warn("[VMAcciones] tomar: el objeto ya está en una mano"); return { t1: t0 }; }
    const rr = O.radio, dC = clamp(78 - 300 * rr, 28, 66);
    // ¿hace falta agacharse? (busca la mínima flexión con la que el hombro llega)
    const ag = buscarAgachado(f, lado, Pg, tArr), depth = ag.depth;
    if (ag.depth > 0 || ag.incl > 0) {
      const tUp = tGrip + 0.1;
      A.mods.push({ fn: (t) => { const u = t < tR0 ? sm((t - t0) / (tR0 - t0 + durR * 0.9)) : t < tUp ? 1 : 1 - sm((t - tUp) / (t1 - tUp)); return { depth: ag.depth * u, incl: ag.incl * u }; } });
      if (ag.depth > 0.85) aviso(A, "profundo", "tomar: el objeto está muy bajo o lejos de los pies; flexión máxima (acerca la figura con caminar)");
    }
    mirar(f, () => Pg, { t0, peso: P });
    const tMir = tC0 + 0.1;
    A.mirada.push({ t0: tMir, dH: 0.35 * P, dT: 0.5 * P, desde: true, objetivo: null });
    const pC = () => f.torso.localToWorld(carryLocal(f, lado));
    const seg = { t0: tR0, t1, r: rr,
      aviso: (e) => aviso(A, "alc" + lado + t0, "tomar: el objeto queda fuera del alcance del brazo (error " + (e * 100).toFixed(0) + " cm); acerca la figura"),
      estado: (t) => {
        const e = sm((t - tR0) / durR), u2 = sm((t - tC0) / durC);
        const P_ = t < tC0 ? Pg.clone() : Pg.clone().lerp(pC(), u2);
        const d = t < tArr ? mez(18, 14, e) : mez(14, dC, sm((t - tArr) / 0.2));
        return { w: e, P: P_, m: MUNECA, d };
      } };
    A.brazos[lado].push(seg); A.sost[lado] = { obj, r: rr, dC };
    // el objeto sigue a la mano desde el cierre
    const hasta = evalFigura(f, tGrip);
    void hasta;
    const Mh = f.brazos[lado].muneca.matrixWorld.clone();
    const p0 = posLibre(obj, tGrip);
    const Mo = new THREE.Matrix4().compose(p0, O.ini.q, O.ini.s);
    O.segs.push({ t0: tGrip, tipo: "llev", f, lado, Mrel: Mh.clone().invert().multiply(Mo), q0: O.ini.q.clone() });
    return { t1, mano: lado, tAgarre: tGrip, agachado: ag.depth };
  }
  // Mínima flexión de piernas con la que el hombro llega al punto; si no llega con ninguna, la que más acerca (0 = de pie).
  function buscarAgachado(f, lado, P, t) {
    const m = med(f), alc = (m.Lbr + m.Lan + 0.06) * m.esc * 0.9; let mejor = { depth: 0, incl: 0 }, dm = 1e9, ok = null, costeOk = 1e9;
    for (let d = 0; d <= 1.2001; d += 0.1) for (let l = 0; l <= 1.0001; l += 0.1) {
      const cs = evalCuerpo(f, t), ps = cs.pose; if (cs.postura === "pie" && cs.reposo) agachar(m, cs, d, l);
      f.raiz.position.set(cs.x, cs.y, cs.z); f.raiz.rotation.y = cs.giro * G; f.pose(ps); f.raiz.updateMatrixWorld(true);
      const dist = f.brazos[lado].hombro.getWorldPosition(V3()).distanceTo(P), coste = 0.6 * d + 1.2 * l;
      if (dist <= alc && coste < costeOk) { costeOk = coste; ok = { depth: d, incl: l }; }
      if (dist < dm - 1e-4) { dm = dist; mejor = { depth: d, incl: l }; }
    }
    return ok || mejor;
  }
  function liberar(f, lado, A) { A.sost[lado] = null; }
  function dejar(f, obj, o) {
    o = o || {};
    const A = pista(f), O = pistaObj(obj), m = med(f), t0 = o.t0 || 0, P = pf(o.peso), esc = m.esc;
    const lado = (() => { for (const l of ["I", "D"]) if (A.sost[l] && A.sost[l].obj === obj) return l; return null; })();
    if (!lado) { console.warn("[VMAcciones] dejar: la figura no sostiene ese objeto (usa tomar antes)"); return { t1: t0 }; }
    const { r: rr, dC } = A.sost[lado];
    const en = aMundo(o.en);           // centro del objeto una vez apoyado
    const dur = 0.6 * P, tArr = t0 + dur, tOpen = tArr + 0.08, tOut = tOpen + 0.15, t1 = tOut + 0.55;
    const pC = () => f.torso.localToWorld(carryLocal(f, lado));
    const ag = buscarAgachado(f, lado, en, tArr);
    if (ag.depth > 0 || ag.incl > 0) A.mods.push({ fn: (t) => { const u = t < tArr ? sm((t - t0) / dur) : 1 - sm((t - tOpen) / (t1 - tOpen)); return { depth: ag.depth * u, incl: ag.incl * u }; } });
    const seg = { t0, t1, r: rr, aviso: (e) => aviso(A, "alcD" + t0, "dejar: el punto queda fuera del alcance (error " + (e * 100).toFixed(0) + " cm)"),
      estado: (t) => {
        const u = sm((t - t0) / dur);
        const w = t < tOut ? 1 : 1 - sm((t - tOut) / (t1 - tOut));
        const d = t < tOpen ? dC : mez(dC, 16, sm((t - tOpen) / 0.15));
        return { w, P: (t < tArr ? pC().lerp(en, u) : en.clone()), m: MUNECA, d };
      } };
    A.brazos[lado].push(seg); liberar(f, lado, A);
    mirar(f, en, { t0, peso: P });
    A.mirada.push({ t0: tOpen + 0.2, dH: 0.35 * P, dT: 0.5 * P, desde: true, objetivo: null });
    // el objeto queda apoyado donde se soltó: enderezado hacia su orientación original
    const llev = O.segs[O.segs.length - 1];
    const qLlev = (t) => llev.q0;
    void qLlev;
    const pivote = en.clone().sub(O.cOff);
    // al llegar, el objeto se endereza (misma orientación inicial) y queda fijo
    const qIni = O.ini.q.clone();
    const seg2 = { t0: tArr, tipo: "quieto", fn: () => pivote.clone(), q: qIni };
    // tramo de transición: durante [tArr-.3, tArr] mezcla la orientación sostenida con la original (ver evalObjeto 'llev')
    llev.qFin = qIni; llev.tq0 = tArr - 0.3; llev.tq1 = tArr;
    O.segs.push(seg2);
    return { t1, tApoyo: tArr, mano: lado };
  }
  function soltar(f, obj, o) {
    o = o || {};
    const A = pista(f), O = pistaObj(obj), t0 = o.t0 || 0, P = pf(o.peso);
    const lado = (() => { for (const l of ["I", "D"]) if (A.sost[l] && A.sost[l].obj === obj) return l; return null; })();
    if (!lado) { console.warn("[VMAcciones] soltar: la figura no sostiene ese objeto (usa tomar antes)"); return { t1: t0 }; }
    const { r: rr, dC } = A.sost[lado], tOut = t0 + 0.22, t1 = tOut + 0.5;
    const pC = () => f.torso.localToWorld(carryLocal(f, lado));
    A.brazos[lado].push({ t0, t1, r: rr, estado: (t) => ({ w: t < tOut ? 1 : 1 - sm((t - tOut) / (t1 - tOut)), P: pC(), m: MUNECA, d: mez(dC, 16, sm((t - t0) / 0.15)) }) });
    liberar(f, lado, A);
    // sale de la mano en el cuadro en que los dedos se abren: cae con la gravedad
    evalFigura(f, t0 + 0.06);
    const M = new THREE.Matrix4().multiplyMatrices(f.brazos[lado].muneca.matrixWorld, O.segs[O.segs.length - 1].Mrel);
    const p = V3(), q = new THREE.Quaternion(), sc = V3(); M.decompose(p, q, sc);
    const r = caer(obj, { desde: p, suelo: o.suelo, t0: t0 + 0.06, rebote: o.rebote, _q: q });
    return { t1: Math.max(t1, r.t1), tImpacto: r.tImpacto };
  }
  function caer(obj, o) {
    o = o || {};
    const O = pistaObj(obj), t0 = o.t0 || 0, g = o.gravedad || GR;
    const p0 = o.desde ? aMundo(o.desde) : posLibre(obj, t0);
    if (!p0) { console.warn("[VMAcciones] caer: el objeto está en una mano (usa soltar)"); return { t1: t0 }; }
    const suelo = (o.suelo === undefined ? 0 : o.suelo) + O.ofsBase;
    const v0 = o.velocidad ? aMundo(o.velocidad) : V3(0, 0, 0);
    const b = balistica(t0, p0, v0, suelo, rebote(o.rebote === undefined ? "madera" : o.rebote), g);
    const q = o._q || (function () { const A = O.segs.filter((s) => s.t0 <= t0).pop(); return A && A.q ? A.q : O.ini.q; })();
    O.segs.push({ t0, tipo: "bal", fn: b.fn, q });
    return { t1: b.tReposo, tImpacto: b.tImpacto };
  }

  function lanzar(f, obj, o) {
    o = o || {};
    const A = pista(f), O = pistaObj(obj), m = med(f), t0 = o.t0 || 0, P = pf(o.peso), esc = m.esc, sc = f.altura / 1.75;
    const lado = (() => { for (const l of ["I", "D"]) if (A.sost[l] && A.sost[l].obj === obj) return l; return null; })();
    if (!lado) { console.warn("[VMAcciones] lanzar: la figura no sostiene ese objeto (usa tomar antes)"); return { t1: t0 }; }
    const s = lado === "I" ? 1 : -1, { r: rr, dC } = A.sost[lado];
    const tWind = 0.4 * P, tHold = 0.06, tWh = t0 + tWind + tHold;
    // posición de salida y velocidad (balística hacia el objetivo)
    const objetivo = aMundo(o.hacia);
    // estado del cuerpo en el instante de suelta (solo hace falta la raíz)
    const cs0 = evalCuerpo(f, tWh);
    f.raiz.position.set(cs0.x, cs0.y, cs0.z); f.raiz.rotation.y = cs0.giro * G;
    const shL = (() => { evalFigura(f, t0); return f.raiz.worldToLocal(f.brazos[lado].hombro.getWorldPosition(V3())); })();
    f.raiz.position.set(cs0.x, cs0.y, cs0.z); f.raiz.rotation.y = cs0.giro * G; f.raiz.updateMatrixWorld(true);
    const solve = (Prel_) => {
      const p0_ = f.raiz.localToWorld(Prel_.clone());
      const Dh = Math.hypot(objetivo.x - p0_.x, objetivo.z - p0_.z), dy = objetivo.y - p0_.y, headW = Math.atan2(objetivo.x - p0_.x, objetivo.z - p0_.z);
      let th = 40 * G, vv = 6;
      for (const tt of [35, 45, 55, 65, 75]) {
        th = tt * G; const den = 2 * Math.pow(Math.cos(th), 2) * (Dh * Math.tan(th) - dy);
        if (den <= 0) continue; vv = Math.sqrt(GR * Dh * Dh / den); if (vv <= 11) break;
      }
      return { th, vv: clamp(vv, 2.5, 13), yawL: wrap180(headW / G - cs0.giro) };
    };
    const off = V3(0, 0.17 * sc, 0.36 * sc);
    let sol = solve(shL.clone().add(off));
    const Prel = shL.clone().add(off.clone().applyAxisAngle(V3(0, 1, 0), sol.yawL * G * 0.6));
    sol = solve(Prel);
    const { th, vv, yawL } = sol;
    const dirL = V3(Math.sin(yawL * G) * Math.cos(th), Math.sin(th), Math.cos(yawL * G) * Math.cos(th));
    // el codo solo flexiona hacia delante: la mano se arma detrás del hombro y barre en línea hasta la suelta
    const Pback = shL.clone().add(V3(0, -0.33 * sc, -0.32 * sc).applyAxisAngle(V3(0, 1, 0), sol.yawL * G * 0.6));
    const dirH = Prel.clone().sub(Pback), dist = dirH.length(); dirH.normalize();
    const tw = 2 * dist / vv, tRel = tWh + tw;
    const Pc0 = (() => { evalFigura(f, t0); return f.raiz.worldToLocal(f.torso.localToWorld(carryLocal(f, lado))); })();
    const tFol = 0.14, tOut = tRel + 0.12, t1 = tOut + 0.6;
    const yawT = clamp(yawL, -55, 55);
    A.mods.push({ fn: (t) => {
      const u1 = sm((t - t0) / tWind), u2 = sm((t - tWh) / tw), u3 = sm((t - tRel - 0.1) / 0.5);
      const ty = s * 26 * u1 * (1 - u2) - s * 14 * u2 * (1 - u3) + yawT * 0.5 * u1 * (1 - u3);
      const tx = -9 * u1 * (1 - u2) + 14 * u2 * (1 - u3);
      return { depth: 0.18 * u1 * (1 - u2) + 0.0, tx, ty };
    } });
    mirar(f, objetivo, { t0, peso: P });
    A.mirada.push({ t0: tOut, dH: 0.35, dT: 0.5, desde: true, objetivo: null });
    const aRaiz = (v) => f.raiz.localToWorld(v.clone());
    A.brazos[lado].push({ t0, t1, r: rr, aviso: (e) => aviso(A, "alcL" + t0, "lanzar: la mano no alcanza la pose de lanzamiento (error " + (e * 100).toFixed(0) + " cm)"),
      estado: (t) => {
        let Pl;
        if (t < tWh) { const u = sm((t - t0) / tWind); Pl = Pc0.clone().lerp(Pback, u); }
        else if (t < tRel) { const tau = t - tWh, ss = 0.5 * (vv / tw) * tau * tau; Pl = Pback.clone().addScaledVector(dirH, ss); }
        else { const u = clamp((t - tRel) / tFol, 0, 1); Pl = Prel.clone().addScaledVector(dirH, 0.25 * (1 - (1 - u) * (1 - u))); }
        const w = t < tOut ? 1 : 1 - sm((t - tOut) / (t1 - tOut));
        const d = t < tRel ? dC : mez(dC, 14, sm((t - tRel) / 0.1));
        return { w, P: aRaiz(Pl), m: t < tWh ? MUNECA : [mez(8, -20, sm((t - tWh) / tw)), -80, 0], d };
      } });
    liberar(f, lado, A);
    // el objeto sale con la velocidad de la mano en el instante de suelta
    evalFigura(f, tRel);
    const llevSeg = O.segs[O.segs.length - 1], pRel = V3();                       // parte de donde está la mano de verdad
    _M.multiplyMatrices(f.brazos[lado].muneca.matrixWorld, llevSeg.Mrel); _M.decompose(pRel, new THREE.Quaternion(), V3());
    const vW = dirL.clone().multiplyScalar(vv).applyQuaternion(f.raiz.quaternion);
    const suelo = o.suelo !== undefined ? o.suelo : objetivo.y - O.cOff.y - O.ofsBase;
    const b = balistica(tRel, pRel, vW, suelo + O.ofsBase, rebote(o.rebote === undefined ? "madera" : o.rebote), GR);
    O.segs.push({ t0: tRel, tipo: "bal", fn: b.fn, q: O.ini.q });
    return { t1: Math.max(t1, b.tReposo), tSuelta: tRel, tImpacto: b.tImpacto, velocidad: vv };
  }

  // ------------------------------------------------------------------ construir
  function construir(piezas, o) {
    o = o || {};
    const t0 = o.t0 || 0, n = piezas.length;
    if (!n) return { t1: t0 };
    const es3D = !!piezas[0].isObject3D;
    const info = piezas.map((p, i) => {
      if (es3D) { p.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(p); return { p, i, base: b.min.y, top: b.max.y, b }; }
      const r = p.getBoundingClientRect(); return { p, i, base: -r.bottom, top: -r.top, r };
    });
    let orden;
    if (o.orden) {
      orden = o.orden.map((x) => (typeof x === "number" ? info[x] : info.find((q) => q.p === x)));
      const pos = new Map(orden.map((q, k) => [q, k]));
      for (const a of info) for (const b of info) {
        if (a === b) continue;
        const apoyaEn = es3D ? Math.abs(a.base - b.top) < 0.03 && a.b.min.x < b.b.max.x && a.b.max.x > b.b.min.x && a.b.min.z < b.b.max.z && a.b.max.z > b.b.min.z
          : Math.abs(a.base - b.top) < 4 && a.r.left < b.r.right && a.r.right > b.r.left;
        if (apoyaEn && pos.get(a) < pos.get(b)) console.warn("[VMAcciones] construir: la pieza " + a.i + " se coloca antes que la pieza " + b.i + " que la sostiene");
      }
    } else orden = info.slice().sort((a, b) => a.base - b.base || a.i - b.i);
    const t1 = o.t1 === undefined ? t0 + Math.max(1.2, n * 0.45) : o.t1;
    const dur = Math.min(o.duracionPieza || 0.5, Math.max(0.2, (t1 - t0) / Math.max(1, n) * 1.6));
    const paso = n > 1 ? Math.max(0, (t1 - t0 - dur) / (n - 1)) : 0;
    const modo = o.modo || "caer", caida = o.caida || 1.2;
    orden.forEach((q, k) => {
      const ti = t0 + k * paso;
      if (es3D) {
        const O = pistaObj(q.p), ini = O.ini;
        O.vis0 = ti;
        if (modo === "crecer") {
          O.segs.push({ t0: ti, tipo: "crec", fn: (t) => V3(ini.p.x, ini.p.y - O.ofsBase * (1 - Math.max(0.001, easeBack((t - ti) / dur))) * ini.s.y, ini.p.z),
            sfn: (t) => V3(ini.s.x, ini.s.y * Math.max(0.001, easeBack((t - ti) / dur)), ini.s.z), q: ini.q });
          O.segs.push({ t0: ti + dur, tipo: "quieto", fn: () => ini.p.clone(), q: ini.q, sfn: () => ini.s.clone() });
        } else if (modo === "deslizar") {
          const d = o.desde || [3, 0];
          O.segs.push({ t0: ti, tipo: "desl", fn: (t) => { const u = clamp((t - ti) / dur, 0, 1), e = 1 - Math.pow(1 - u, 3); return V3(ini.p.x + d[0] * (1 - e), ini.p.y, ini.p.z + d[1] * (1 - e)); }, q: ini.q });
          O.segs.push({ t0: ti + dur, tipo: "quieto", fn: () => ini.p.clone(), q: ini.q });
        } else {
          const b = balistica(ti, ini.p.clone().add(V3(0, caida, 0)), V3(0, 0, 0), ini.p.y, o.rebote === undefined ? 0.14 : rebote(o.rebote), GR);
          O.segs.push({ t0: ti, tipo: "bal", fn: b.fn, q: ini.q });
        }
      } else {
        const el = q.p;
        VM.tl.fromTo(el, { y: -caida * 120, opacity: 0 }, { y: 0, opacity: 1, duration: Math.min(dur, 0.4), ease: "power2.in", immediateRender: true }, ti);
        VM.tl.to(el, { y: 4, duration: 0.06, ease: "power1.out" }, ti + Math.min(dur, 0.4));
        VM.tl.to(el, { y: 0, duration: 0.14, ease: "power2.out" }, ti + Math.min(dur, 0.4) + 0.06);
      }
    });
    return { t1: t1 + 0.4, orden: orden.map((q) => q.i) };
  }
  function easeBack(u) { u = clamp(u, 0, 1); const c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); }

  // ------------------------------------------------------------------ anticipar (2D DOM/GSAP y 3D)
  function resolver(objetivo, prop) {
    if (objetivo && objetivo.isObject3D) {
      const partes = String(prop).split("."); let t = objetivo;
      while (partes.length > 1) t = t[partes.shift()];
      return { target: t, key: partes[0], valor: t[partes[0]], rad: /rotation/.test(prop) };
    }
    const el = typeof objetivo === "string" ? document.querySelector(objetivo) : objetivo;
    return { target: el, key: prop, valor: W.gsap ? W.gsap.getProperty(el, prop) : 0 };
  }
  function anticipar(objetivo, o) {
    o = o || {};
    if (!VM || !VM.tl) { console.warn("[VMAcciones] anticipar necesita GSAP/VM.tl"); return { t1: o.t0 || 0 }; }
    const t0 = o.t0 || 0, P = pf(o.peso);
    const props = Array.isArray(o.propiedad) ? o.propiedad : [o.propiedad], dest = Array.isArray(o.hacia) ? o.hacia : [o.hacia];
    const dMain = (o.duracion || 0.45) * (0.85 + 0.15 * P), dAnt = 0.2 * P, dSet = 0.3 * P;
    const k = clamp((o.antici === undefined ? 0.16 : o.antici) * (P > 1 ? 1.15 : P < 1 ? 0.85 : 1), 0, 0.5), kO = (P > 1 ? 0.04 : 0.09) * (o.rebote === undefined ? 1 : o.rebote);
    props.forEach((prop, i) => {
      const r = resolver(objetivo, prop), v0 = o.desde !== undefined ? (Array.isArray(o.desde) ? o.desde[i] : o.desde) : r.valor, v1 = dest[i], d = v1 - v0;
      const T = r.target, K = r.key;
      VM.tl.to(T, { [K]: v0 - k * d, duration: dAnt, ease: "power2.out" }, t0);
      VM.tl.to(T, { [K]: v1 + kO * d, duration: dMain, ease: P > 1 ? "power3.in" : "power2.in" }, t0 + dAnt);
      VM.tl.to(T, { [K]: v1, duration: dSet, ease: "power2.out" }, t0 + dAnt + dMain);
    });
    return { t1: t0 + dAnt + dMain + dSet };
  }

  W.VMAcciones = {
    saltar, caminar: (f, o) => marcha(f, o || {}, "caminar"), correr: (f, o) => marcha(f, o || {}, "correr"),
    sentarse, levantarse, tomar, soltar, dejar, lanzar, caer, mirar, construir, anticipar, evaluar,
    // utilidades para pruebas y escenas avanzadas
    ikBrazo, piernaIK, sueloMin, balistica,
  };
})();
