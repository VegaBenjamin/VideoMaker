/* BIBLIOTECA · animal_marino — animales marinos a escala real: delfín, orca, ballena azul (≈ 27 m), ballena jorobada,
 * tiburón blanco, pez genérico (caballa) y cardumen instanciado, tortuga marina y foca. Proporciones medidas sobre
 * perfiles de referencia (lomo, vientre y ancho en 12–14 estaciones). Cuerpo, aletas, aleta caudal, hocico y
 * caparazón son UNA malla continua (volúmenes fundidos con filete en cada unión: nada flota ni se separa); columna de 8
 * vértebras que ondula (vertical en cetáceos, lateral en peces, tiburón y foca), aletas de tortuga con hueso propio que
 * reman; ojos que parpadean.
 * Origen en el CENTRO del cuerpo (apoyo configurable); frente +z; su izquierda +x. Requiere fauna.js; solo V.
 *
 * const b = VMBiblioteca.crear("animal_marino", {en: V, especie: "ballena_azul"}).api;
 * b.nadar({puntos: [[0, -6, -60], [0, -3, 0], [20, -5, 60]], velocidad: 5});   // ruta 3D, ondulación según velocidad
 * const d = VMBiblioteca.crear("animal_marino", {en: V, especie: "delfin"}).api;
 * d.saltar({t0: 2, desde: [0, -1, 0], distancia: 6, altura: 2.5});           // salto fuera del agua con giro de cabeceo
 * VMBiblioteca.crear("animal_marino", {en: V, especie: "pez", cardumen: 200, centro: [0, -4, 0], radio: 6});
 * Parámetros: especie (delfin | orca | ballena_azul | jorobada | tiburon | pez | tortuga | foca) · apoyo ("centro" |
 *   "vientre": origen bajo el cuerpo, para apoyarlo en el fondo o en la playa | "superficie": origen en el lomo, para
 *   que flote a ras del agua) · color · cardumen (n > 0: n peces horneados e instanciados, ≈ 8 draw calls) · centro,
 *   radio, velocidad (cardumen) · detalle · semilla.
 * api: ANIMABLES nado (0…1 amplitud de la ondulación en el sitio), boca (0…1), ojos (0…1), giro (°, curva del
 *   cuerpo) · nadar({puntos [x,y,z], velocidad, t0}) → {t1} · saltar({t0, desde [x,y,z], distancia, altura, rumbo°}) →
 *   {t1, tSale, tEntra} · colocar([x,y,z], rumbo°) · medidas {largo, alto, ancho, peso} · puestos {lomo, cabeza} ·
 *   partes {malla, ojos, aletas (huesos de las aletas que reman: tortuga)}.
 */
VMBiblioteca.definir("animal_marino", /*META*/{
  "id": "animal_marino",
  "nombre": "Animal marino",
  "categoria": "animales",
  "etiquetas": ["delfin", "orca", "ballena", "ballena azul", "jorobada", "tiburon", "pez", "cardumen", "tortuga", "foca", "mar", "oceano", "marino", "acuatico", "escala", "animal"],
  "descripcion": "Delfín, orca, ballena azul de 27 m, ballena jorobada, tiburón blanco, pez y cardumen instanciado, tortuga marina y foca: malla continua (aletas fundidas al cuerpo) con proporciones medidas sobre referencias, columna que ondula al nadar por una ruta 3D, saltos fuera del agua y ojos que parpadean.",
  "dimensiones": {"largo": 27, "alto": 4.2, "ancho": 4.4, "nota": "ballena azul 27 m · jorobada 14 · orca 7 · tiburón blanco 4,5 · delfín 2,6 · foca 1,7 · tortuga 1,1 · pez 0,3 m"},
  "apoyo": "centro del cuerpo (apoyo: centro | vientre | superficie); frente +z",
  "requiere": ["fauna"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "especie": {"defecto": "delfin", "tipo": "texto", "opciones": ["delfin", "orca", "ballena_azul", "jorobada", "tiburon", "pez", "tortuga", "foca"]},
    "apoyo": {"defecto": "centro", "tipo": "texto", "opciones": ["centro", "vientre", "superficie"]},
    "color": {"defecto": null, "tipo": "color"},
    "cardumen": {"defecto": 0, "tipo": "numero"},
    "centro": {"defecto": [0, -4, 0], "tipo": "lista"},
    "radio": {"defecto": 6, "tipo": "numero"},
    "velocidad": {"defecto": null, "tipo": "numero"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "semilla": {"defecto": 21, "tipo": "numero"}
  },
  "variantes": ["delfin", "orca", "ballena_azul", "jorobada", "tiburon", "pez", "tortuga", "foca"],
  "presets": {"delfin": {"especie": "delfin"}, "orca": {"especie": "orca"}, "ballena_azul": {"especie": "ballena_azul"}, "jorobada": {"especie": "jorobada"}, "tiburon": {"especie": "tiburon"},
    "pez": {"especie": "pez"}, "cardumen": {"especie": "pez", "cardumen": 150}, "tortuga": {"especie": "tortuga"}, "foca": {"especie": "foca", "apoyo": "vientre"}},
  "animaciones": ["nadar (ruta 3D)", "saltar", "nado en el sitio (animable)", "boca", "parpadeo", "cardumen"],
  "plato": "",
  "muestras": [
    {"titulo": "delfín", "opciones": {"especie": "delfin", "apoyo": "vientre"}, "vista": {"az": 55, "el": 24}},
    {"titulo": "orca", "opciones": {"especie": "orca", "apoyo": "vientre"}, "vista": {"az": 60, "el": 20}},
    {"titulo": "ballena azul", "opciones": {"especie": "ballena_azul", "apoyo": "vientre"}, "vista": {"az": 60, "el": 14}},
    {"titulo": "jorobada", "opciones": {"especie": "jorobada", "apoyo": "vientre"}, "vista": {"az": 50, "el": 16}},
    {"titulo": "tiburón", "opciones": {"especie": "tiburon", "apoyo": "vientre"}, "vista": {"az": 55, "el": 12}},
    {"titulo": "pez", "opciones": {"especie": "pez", "apoyo": "vientre"}, "vista": {"az": 70, "el": 8}},
    {"titulo": "tortuga", "opciones": {"especie": "tortuga", "apoyo": "vientre"}, "vista": {"az": 40, "el": 28}},
    {"titulo": "foca", "opciones": {"especie": "foca", "apoyo": "vientre"}, "vista": {"az": 50, "el": 12}}
  ]
}/*FIN_META*/, function (K, op) {
  const F = window.VMFauna, T3 = window.THREE, G = Math.PI / 180;
  const sp = op.especie || "delfin";
  // perfil: [u (0 = raíz de la caudal … 1 = hocico), lomo, vientre, semiancho] en fracción de L (y sobre el eje del
  //   cuerpo), medido sobre perfiles laterales de referencia; dorsal [u, alto, base, barrido]; pect [u, largo, cuerda,
  //   ° abajo, ° atrás, y, forma]; caudal [envergadura, cuerda, barrido]; ojo [u, y, r] (fracción de L)
  const E = {
    delfin: { L: 2.6, peso: 200, cet: true, frec: 1.6,
      perf: [[0, 0.017, -0.017, 0.006], [0.08, 0.03, -0.025, 0.011], [0.2, 0.05, -0.042, 0.025], [0.35, 0.074, -0.062, 0.05], [0.5, 0.089, -0.077, 0.072],
        [0.6, 0.093, -0.082, 0.078], [0.7, 0.09, -0.078, 0.077], [0.8, 0.079, -0.066, 0.067], [0.87, 0.07, -0.054, 0.056], [0.9, 0.063, -0.045, 0.048],
        [0.925, 0.046, -0.034, 0.034], [0.942, 0.026, -0.026, 0.022], [0.97, 0.016, -0.017, 0.014], [1, 0.005, -0.009, 0.005]],
      dorsal: [0.5, 0.085, 0.15, 0.9], pect: [0.72, 0.13, 0.05, 30, 45, -0.045, "punta"], caudal: [0.25, 0.065, 0.55], ojo: [0.89, 0.0, 0.0055],
      col: ["#5d6873", "#e9e8e4", "#8a96a2"], boca: [0.9, 1, -0.012] },
    orca: { L: 7, peso: 5000, cet: true, frec: 1.1, orca: true,
      perf: [[0, 0.020, -0.020, 0.009], [0.08, 0.041, -0.036, 0.018], [0.2, 0.072, -0.063, 0.042], [0.35, 0.104, -0.095, 0.078], [0.5, 0.121, -0.112, 0.1],
        [0.62, 0.122, -0.113, 0.105], [0.74, 0.110, -0.102, 0.098], [0.84, 0.090, -0.081, 0.083], [0.91, 0.069, -0.059, 0.065], [0.96, 0.050, -0.042, 0.045],
        [0.985, 0.030, -0.028, 0.027], [1, 0.006, -0.012, 0.007]],
      dorsal: [0.52, 0.19, 0.15, 0.35], pect: [0.76, 0.14, 0.075, 35, 35, -0.07, "pala"], caudal: [0.23, 0.07, 0.5], ojo: [0.915, 0.012, 0.0028],
      col: ["#121416", "#f2f1ec", "#8c9096"], boca: [0.9, 1, -0.018] },
    ballena_azul: { L: 27, peso: 120000, cet: true, frec: 0.35, moteado: true, pliegues: true,
      perf: [[0, 0.012, -0.012, 0.006], [0.08, 0.024, -0.022, 0.012], [0.2, 0.044, -0.04, 0.03], [0.35, 0.06, -0.06, 0.05], [0.5, 0.067, -0.07, 0.06],
        [0.62, 0.068, -0.073, 0.065], [0.72, 0.062, -0.072, 0.066], [0.8, 0.05, -0.064, 0.063], [0.88, 0.036, -0.05, 0.056], [0.94, 0.024, -0.036, 0.045],
        [0.98, 0.014, -0.022, 0.03], [1, 0.004, -0.01, 0.01]],
      dorsal: [0.25, 0.013, 0.035, 0.6], pect: [0.71, 0.12, 0.028, 35, 40, -0.045, "punta"], caudal: [0.25, 0.05, 0.45], ojo: [0.79, -0.012, 0.0012],
      col: ["#5a7186", "#8fa2b2", "#3e4e5c"], boca: [0.79, 1, -0.012], rostroPlano: true },
    jorobada: { L: 14, peso: 30000, cet: true, frec: 0.5, jorobada: true, pliegues: true,
      perf: [[0, 0.014, -0.014, 0.007], [0.08, 0.03, -0.03, 0.016], [0.2, 0.06, -0.06, 0.04], [0.35, 0.09, -0.09, 0.07], [0.5, 0.11, -0.105, 0.09],
        [0.62, 0.115, -0.112, 0.096], [0.72, 0.105, -0.108, 0.092], [0.82, 0.085, -0.092, 0.078], [0.9, 0.06, -0.072, 0.062], [0.95, 0.04, -0.052, 0.046],
        [0.985, 0.02, -0.03, 0.026], [1, 0.006, -0.014, 0.01]],
      dorsal: [0.35, 0.03, 0.06, 0.2], pect: [0.72, 0.31, 0.05, 40, 50, -0.07, "jorobada"], caudal: [0.3, 0.06, 0.35], ojo: [0.8, -0.03, 0.0018],
      col: ["#1f2328", "#e4e3de", "#5a5e66"], boca: [0.8, 1, -0.03] },
    tiburon: { L: 3.9, peso: 1100, pez: true, frec: 0.9, tiburon: true,
      perf: [[0, 0.022, -0.022, 0.014], [0.08, 0.035, -0.035, 0.024], [0.2, 0.06, -0.058, 0.045], [0.35, 0.094, -0.088, 0.074], [0.5, 0.115, -0.104, 0.09],
        [0.6, 0.12, -0.106, 0.095], [0.7, 0.115, -0.096, 0.09], [0.8, 0.1, -0.076, 0.076], [0.88, 0.08, -0.052, 0.058], [0.94, 0.056, -0.03, 0.038],
        [0.98, 0.03, -0.014, 0.019], [1, 0.008, -0.004, 0.006]],
      dorsal: [0.57, 0.13, 0.14, 0.45], pect: [0.71, 0.2, 0.07, 30, 40, -0.06, "punta"], caudal: [0.4, 0.1, 0.55], ojo: [0.905, 0.028, 0.0045],
      col: ["#5d6873", "#f0efea", "#2e343b"], boca: [0.84, 0.95, -0.045] },
    pez: { L: 0.3, peso: 0.4, pez: true, frec: 4, plateado: true,
      perf: [[0, 0.016, -0.016, 0.007], [0.1, 0.028, -0.027, 0.011], [0.25, 0.052, -0.05, 0.022], [0.42, 0.076, -0.072, 0.035], [0.58, 0.085, -0.08, 0.042],
        [0.72, 0.082, -0.076, 0.042], [0.82, 0.07, -0.064, 0.037], [0.9, 0.052, -0.048, 0.029], [0.96, 0.028, -0.026, 0.017], [1, 0.005, -0.007, 0.004]],
      dorsal: [0.64, 0.06, 0.1, 0.15], pect: [0.76, 0.1, 0.03, 25, 55, -0.02, "punta"], caudal: [0.28, 0.06, 0.5], ojo: [0.915, 0.016, 0.016],
      col: ["#2f5f6e", "#eef1f2", "#152a33"], boca: [0.96, 1, -0.006] },
    tortuga: { L: 1.1, peso: 150, tortuga: true, frec: 0.6,
      col: ["#6a5a3a", "#e0cf9c", "#3e3424"], ojo: [0, 0, 0.012] },
    foca: { L: 1.7, peso: 100, foca: true, frec: 1.2, moteado: true,
      perf: [[0, 0.03, -0.03, 0.03], [0.1, 0.06, -0.06, 0.07], [0.25, 0.1, -0.095, 0.11], [0.42, 0.125, -0.115, 0.13], [0.58, 0.128, -0.116, 0.125],
        [0.7, 0.115, -0.1, 0.105], [0.79, 0.092, -0.074, 0.08], [0.845, 0.084, -0.058, 0.066], [0.895, 0.1, -0.052, 0.08], [0.935, 0.096, -0.048, 0.072],
        [0.962, 0.068, -0.045, 0.05], [0.985, 0.05, -0.04, 0.034], [1, 0.036, -0.034, 0.018]],
      pect: [0.67, 0.12, 0.05, 50, 55, -0.075, "foca"], caudal: [0.2, 0.075, 0.05], ojo: [0.93, 0.055, 0.014],
      col: ["#77746c", "#c2bdb0", "#3a3834"], boca: [0.97, 1, 0.025] },
  };
  const e0 = E[sp] || E.delfin;
  const L = e0.L, T = (c) => F.tono(K, c);
  const cA = T(op.color || e0.col[0]), cB = T(e0.col[1]), cC = T(e0.col[2]);
  const zU = (u) => (u - 0.5) * L;
  const V3 = (x, y, z) => new T3.Vector3(x, y, z);
  // ---------------------------------------------------------------- huesos: 8 vértebras de la cola (0) al hocico (7)
  const NB = 8, huesos = {}, lista = [];
  const uB = (i) => 0.04 + 0.86 * i / (NB - 1);
  const hueso = (n, pos, padre) => { const b = new T3.Bone(); b.name = n; b.userData.rest = pos.clone(); if (padre) { b.position.copy(pos).sub(huesos[padre].userData.rest); huesos[padre].add(b); } else b.position.copy(pos); huesos[n] = b; lista.push(b); return b; };
  const RAIZ = 4;
  const ejeY = (u) => (e0.perf ? (interp(u, 1) + interp(u, 2)) / 2 * L : 0);
  // perfil suave: Catmull-Rom sobre las estaciones medidas
  function interp(u, k) {
    const s = e0.perf;
    let i = 0; while (i < s.length - 2 && u > s[i + 1][0]) i++;
    const p0 = s[Math.max(0, i - 1)][k], p1 = s[i][k], p2 = s[i + 1][k], p3 = s[Math.min(s.length - 1, i + 2)][k];
    const t = F.clamp((u - s[i][0]) / Math.max(1e-6, s[i + 1][0] - s[i][0]), 0, 1), t2 = t * t, t3 = t2 * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }
  const pB = (i) => V3(0, e0.perf ? ejeY(uB(i)) : 0, zU(uB(i)));
  hueso("v" + RAIZ, pB(RAIZ), null);
  for (let i = RAIZ + 1; i < NB; i++) hueso("v" + i, pB(i), "v" + (i - 1));
  for (let i = RAIZ - 1; i >= 0; i--) hueso("v" + i, pB(i), "v" + (i + 1));
  const huesoDe = (z) => { const u = (z / L + 0.5 - 0.04) / 0.86 * (NB - 1); const i = F.clamp(Math.round(u), 0, NB - 1); const j = F.clamp(u < i ? i - 1 : i + 1, 0, NB - 1); const w = 1 - Math.min(1, Math.abs(u - i)); return [["v" + i, 0.5 + 0.5 * w], ["v" + j, 0.5 - 0.5 * w]]; };
  // ---------------------------------------------------------------- volúmenes
  const det = (op.detalle === "bajo" ? 1.8 : 1) / Math.max(0.5, K.tema.detalle || 1);
  const h = L / (e0.tortuga ? 150 : e0.foca ? 160 : 210) * det;
  const P = [];
  // lámina con grosor (aleta): línea media [{p, c (semicuerda), t (semigrosor)}], n = dirección delgada
  const aleta = (pts, n, o) => {
    const nn = n.clone().normalize();
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], ax = b.p.clone().sub(a.p);
      if (ax.lengthSq() < 1e-12) continue;
      const ch = ax.clone().cross(nn).normalize();
      const c1 = Math.max(a.c, h * 0.9), c2 = Math.max(b.c, h * 0.9), tt = Math.max((a.t + b.t) / 2, h * 0.85);
      // el campo de un cono achatado se comprime por su factor (ms): la mezcla k debe caber en su caja, o deja escalones
      const ms = F.clamp(tt / ((c1 + c2) / 2), 0.04, 1), kMax = ms * Math.min(c1, c2) * 0.7;
      P.push(F.cono(a.p.toArray(), b.p.toArray(), c1, c2, { k: Math.min(i === 0 ? o.k0 : (o.k || h * 0.5), kMax), esc: [ms, 1], arriba: ch.toArray(), zona: o.zona, hueso: o.hueso || huesoDe((a.p.z + b.p.z) / 2), sigma: o.sigma }));
    }
  };
  const top = (u) => interp(u, 1) * L, bot = (u) => interp(u, 2) * L, anc = (u) => interp(u, 3) * L;
  if (e0.perf) {
    // cuerpo: 44 tramos de conos elípticos (alto = lomo − vientre, ancho medido) soldados con mezcla corta
    const NS = 44;
    let prev = null;
    for (let j = 0; j <= NS; j++) {
      const u = j / NS, hh = Math.max((top(u) - bot(u)) / 2, h * 0.8), w = Math.max(anc(u), h * 0.8);
      const cur = { p: [0, (top(u) + bot(u)) / 2, zU(u)], r: hh, e: w / hh };
      const e2 = (prev ? prev.e + cur.e : 2) / 2;
      if (prev) P.push(F.cono(prev.p, cur.p, prev.r, cur.r, { k: Math.min(L / NS * 0.6, Math.min(e2, 1) * Math.min(prev.r, cur.r) * 0.6), esc: [e2, 1], zona: "cuerpo", hueso: huesoDe((prev.p[2] + cur.p[2]) / 2) }));
      prev = cur;
    }
    if (e0.rostroPlano) {     // ballena azul: rostro ancho en U, plano por arriba
      P.push(F.elipsoide([0, top(0.9) - 0.012 * L, zU(0.91)], [0.05 * L, 0.014 * L, 0.09 * L], { k: 0.02 * L, zona: "cuerpo", hueso: "v7" }));
    }
    if (e0.jorobada) for (let j = 0; j < 22; j++) {   // tubérculos de la cabeza: filas sobre el rostro y la mandíbula
      const fila = j % 3, u = 0.86 + 0.13 * ((j * 0.618) % 1), x = (fila - 1) * 0.018 * L;
      const y = top(u) - Math.abs(x) * 0.25, rr = 0.0042 * L;
      P.push(F.esfera([x, y, zU(u)], rr, { k: rr * 0.8, zona: "nudo", hueso: "v7" }));
    }
    if (e0.tiburon) {        // quillas del pedúnculo y aletas pequeñas (2.ª dorsal, anal, pélvicas)
      for (const l of [1, -1]) P.push(F.elipsoide([l * 0.012 * L, 0, zU(0.05)], [0.012 * L, 0.006 * L, 0.06 * L], { k: 0.01 * L, zona: "cuerpo", hueso: "v0" }));
      aleta([{ p: V3(0, top(0.15) - 0.01 * L, zU(0.15)), c: 0.022 * L, t: 0.004 * L }, { p: V3(0, top(0.13) + 0.025 * L, zU(0.12)), c: 0.008 * L, t: 0.002 * L }], V3(1, 0, 0), { k0: 0.01 * L, zona: "aleta" });
      aleta([{ p: V3(0, bot(0.14) + 0.01 * L, zU(0.14)), c: 0.02 * L, t: 0.004 * L }, { p: V3(0, bot(0.12) - 0.025 * L, zU(0.11)), c: 0.008 * L, t: 0.002 * L }], V3(1, 0, 0), { k0: 0.01 * L, zona: "aleta" });
      for (const l of [1, -1]) aleta([{ p: V3(l * 0.03 * L, bot(0.4) + 0.012 * L, zU(0.4)), c: 0.025 * L, t: 0.005 * L }, { p: V3(l * 0.06 * L, bot(0.4) - 0.02 * L, zU(0.36)), c: 0.01 * L, t: 0.003 * L }], V3(0, 1, 0.2), { k0: 0.01 * L, zona: "aleta" });
    }
    if (e0.pez && !e0.tiburon) {   // pez: anal, pélvicas y pínulas
      aleta([{ p: V3(0, bot(0.32) + 0.01 * L, zU(0.32)), c: 0.05 * L, t: 0.004 * L }, { p: V3(0, bot(0.3) - 0.05 * L, zU(0.27)), c: 0.012 * L, t: 0.002 * L }], V3(1, 0, 0), { k0: 0.01 * L, zona: "aleta" });
      aleta([{ p: V3(0, top(0.34) - 0.01 * L, zU(0.34)), c: 0.04 * L, t: 0.004 * L }, { p: V3(0, top(0.32) + 0.04 * L, zU(0.29)), c: 0.01 * L, t: 0.002 * L }], V3(1, 0, 0), { k0: 0.01 * L, zona: "aleta" });
      for (const l of [1, -1]) aleta([{ p: V3(l * 0.015 * L, bot(0.62) + 0.01 * L, zU(0.62)), c: 0.022 * L, t: 0.003 * L }, { p: V3(l * 0.03 * L, bot(0.6) - 0.03 * L, zU(0.56)), c: 0.008 * L, t: 0.002 * L }], V3(0, 1, 0.3), { k0: 0.008 * L, zona: "aleta" });
      for (let j = 0; j < 4; j++) for (const s of [1, -1]) { const u = 0.08 + j * 0.045, y = s > 0 ? top(u) : bot(u); P.push(F.cono([0, y, zU(u) + 0.006 * L], [0, y + s * 0.014 * L, zU(u) - 0.008 * L], 0.006 * L, 0.002 * L, { k: 0.004 * L, esc: [0.35, 1], arriba: [0, 0, 1], zona: "aleta", hueso: huesoDe(zU(u)) })); }
    }
    if (e0.foca) {           // hocico de perro y ojos hundidos de la foca
      P.push(F.elipsoide([0, ejeY(0.975) - 0.008 * L, zU(0.975)], [0.03 * L, 0.025 * L, 0.03 * L], { k: 0.015 * L, zona: "hocico", hueso: "v7" }));
      P.push(F.elipsoide([0, ejeY(0.915) + 0.02 * L, zU(0.915)], [0.072 * L, 0.066 * L, 0.07 * L], { k: 0.025 * L, zona: "cuerpo", hueso: "v7" }));
      for (const l of [1, -1]) P.push(F.esfera([l * 0.022 * L, ejeY(0.985) + 0.0 * L, zU(0.985)], 0.016 * L, { k: 0.008 * L, zona: "hocico", hueso: "v7" }));
    }
    // dorsal: línea media que sube y se curva hacia atrás (falcada)
    if (e0.dorsal) {
      const [u, alto, base, barr] = e0.dorsal, H = alto * L, B = base * L, z0 = zU(u), y0 = top(u);
      const pts = [];
      for (let j = 0; j <= 6; j++) {
        const s = j / 6, y = y0 - 0.25 * B * (1 - s) * (j === 0 ? 1 : 0) + H * s;
        const z = z0 - barr * H * Math.pow(s, 1.6) - B * 0.12 * s;
        pts.push({ p: V3(0, j === 0 ? y0 - Math.min(0.3 * B, (top(u) - bot(u)) * 0.25) : y, z), c: B / 2 * (j === 0 ? 1 : Math.pow(1 - 0.88 * s, 0.85)), t: Math.max(0.012 * L * (e0.cet ? 1.6 : 1), H * 0.12) * (1 - 0.6 * s) });
      }
      aleta(pts, V3(1, 0, 0), { k0: Math.min(B * 0.3, 0.03 * L), zona: "dorsal" });
    }
    // pectorales
    if (e0.pect) {
      const [u, largo, cuerda, abj, atr, yr, forma] = e0.pect, Lp = largo * L, Cp = cuerda * L;
      for (const l of [1, -1]) {
        const raiz = V3(l * anc(u) * 0.62, ejeY(u) + yr * L, zU(u));
        const d = V3(l * Math.cos(abj * G) * Math.cos(atr * G), -Math.sin(abj * G), -Math.cos(abj * G) * Math.sin(atr * G)).normalize();
        const n = d.clone().cross(V3(0, 0, 1)).normalize().multiplyScalar(l);    // normal del plano (≈ arriba)
        const atrasD = V3(0, 0, -1);
        const pts = [];
        for (let j = 0; j <= 7; j++) {
          const s = j / 7;
          let c, curvaA;
          if (forma === "pala") { c = Cp / 2 * Math.sqrt(Math.max(0, 1 - Math.pow((s - 0.45) / 0.62, 2))) * (j === 0 ? 0.8 : 1); curvaA = 0.05; }
          else if (forma === "jorobada") { c = Cp / 2 * (0.75 + 0.35 * Math.sin(Math.PI * Math.min(1, s * 1.25))) * (1 - 0.75 * F.suave(0.75, 1, s)); curvaA = 0.12; }
          else if (forma === "foca") { c = Cp / 2 * (0.9 - 0.3 * s); curvaA = 0.1; }
          else { c = Cp / 2 * Math.pow(1 - 0.9 * s, 0.8); curvaA = 0.22; }
          const p = raiz.clone().addScaledVector(d, Lp * s).addScaledVector(atrasD, curvaA * Lp * s * s);
          if (j === 0) p.addScaledVector(d, -Lp * 0.06);
          pts.push({ p, c: Math.max(c, Cp * 0.08), t: Cp * (forma === "foca" ? 0.22 : 0.15) * (1 - 0.6 * s) });
        }
        aleta(pts, n, { k0: Cp * 0.4, zona: "pect" });
        if (forma === "jorobada") for (let j = 1; j <= 9; j++) {      // tubérculos del borde de ataque
          const s = j / 10, q = raiz.clone().addScaledVector(d, Lp * s).addScaledVector(atrasD, 0.12 * Lp * s * s - Cp * 0.45 * (0.75 + 0.35 * Math.sin(Math.PI * Math.min(1, s * 1.25))) * (1 - 0.75 * F.suave(0.75, 1, s)) * -1);
          P.push(F.esfera(q.toArray(), Cp * 0.09, { k: Cp * 0.08, zona: "pect", hueso: huesoDe(q.z) }));
        }
      }
    }
    // caudal: dos lóbulos horizontales (cetáceos) o verticales (peces); la foca, dos aletas traseras en abanico
    if (e0.caudal) {
      const [env, cu, barr] = e0.caudal, S = env * L / 2, C = cu * L, z0 = zU(0.012), y0 = ejeY(0);
      for (const l of [1, -1]) {
        const pts = [];
        const lob = e0.tiburon ? (l > 0 ? 1.25 : 0.8) : 1;
        for (let j = 0; j <= 7; j++) {
          const s = j / 7, sp2 = S * s * lob;
          const dz = -barr * S * lob * Math.pow(s, 1.3) + (e0.foca ? -S * 1.6 * s : 0);
          const c = C / 2 * (e0.foca ? 0.7 + 0.5 * s : Math.pow(1 - 0.85 * s, 0.7) * (1 + 0.25 * Math.sin(Math.PI * s)));
          const p = e0.cet ? V3(l * sp2, y0, z0 + dz) : e0.foca ? V3(l * (0.018 * L + 0.012 * L * s), y0 + 0.004 * L + 0.05 * L * s * l * 0.3, z0 + dz + 0.03 * L) : V3(0, y0 + l * sp2, z0 + dz);
          pts.push({ p, c: Math.max(c, C * 0.06), t: Math.max(0.012 * L, C * 0.16) * (1 - 0.7 * s) });
        }
        aleta(pts, e0.cet ? V3(0, 1, 0) : V3(1, 0, 0), { k0: C * 0.5, zona: "caudal", hueso: "v0" });
      }
    }
  }
  // ---------------------------------------------------------------- tortuga: caparazón, plastrón, cuello, cabeza y aletas con hueso
  const aletasH = [];
  if (e0.tortuga) {
    const zc = -0.03 * L;
    hueso("aI", V3(0.17 * L, -0.03 * L, 0.2 * L), "v5"); hueso("aD", V3(-0.17 * L, -0.03 * L, 0.2 * L), "v5");
    hueso("pI", V3(0.14 * L, -0.04 * L, -0.24 * L), "v2"); hueso("pD", V3(-0.14 * L, -0.04 * L, -0.24 * L), "v2");
    aletasH.push(huesos.aI, huesos.aD, huesos.pI, huesos.pD);
    const vb = [["v3", 0.5], ["v4", 0.5]];
    // espaldar (0,72 L de largo, 0,58 de ancho y 0,17 de alto: cúpula baja, ancho delante y afinado atrás) y plastrón plano
    P.push(F.elipsoide([0, -0.025 * L, zc], [0.28 * L, 0.12 * L, 0.36 * L], { k: 0.02 * L, zona: "caparazon", hueso: vb }));
    P.push(F.elipsoide([0, -0.02 * L, zc + 0.07 * L], [0.27 * L, 0.11 * L, 0.26 * L], { k: 0.06 * L, zona: "caparazon", hueso: vb }));
    P.push(F.elipsoide([0, -0.155 * L, zc], [0.5 * L, 0.11 * L, 0.6 * L], { op: "s", k: 0.025 * L }));                  // corta el fondo
    P.push(F.elipsoide([0, -0.045 * L, zc + 0.01 * L], [0.22 * L, 0.04 * L, 0.3 * L], { k: 0.025 * L, zona: "plastron", hueso: vb }));
    P.push(F.cono([0, -0.03 * L, 0.24 * L], [0, -0.015 * L, 0.37 * L], 0.055 * L, 0.045 * L, { k: 0.03 * L, zona: "piel", hueso: [["v6", 0.6], ["v7", 0.4]] }));
    P.push(F.elipsoide([0, -0.004 * L, 0.405 * L], [0.054 * L, 0.05 * L, 0.066 * L], { k: 0.02 * L, zona: "cabeza", hueso: "v7" }));
    P.push(F.cono([0, -0.006 * L, 0.43 * L], [0, -0.02 * L, 0.475 * L], 0.034 * L, 0.01 * L, { k: 0.01 * L, esc: [0.95, 1], zona: "pico", hueso: "v7" }));
    P.push(F.elipsoide([0, 0.03 * L, 0.42 * L], [0.04 * L, 0.025 * L, 0.05 * L], { k: 0.015 * L, zona: "cabeza", hueso: "v7" }));
    P.push(F.cono([0, -0.045 * L, -0.3 * L], [0, -0.05 * L, -0.4 * L], 0.02 * L, 0.005 * L, { k: 0.01 * L, zona: "piel", hueso: "v1" }));
    // aletas delanteras: largas, curvadas hacia atrás como un ala (≈ 0,55 del caparazón); traseras cortas y redondas
    for (const l of [1, -1]) {
      const r0 = V3(l * 0.2 * L, -0.05 * L, 0.2 * L), pts = [];
      for (let j = 0; j <= 7; j++) {
        const s = j / 7, p = r0.clone().add(V3(l * 0.5 * L * s, -0.03 * L * s, 0.08 * L * s - 0.17 * L * s * s));
        pts.push({ p, c: 0.08 * L * (j === 0 ? 0.9 : Math.pow(1 - 0.8 * s, 0.6) * (1 + 0.3 * Math.sin(Math.PI * s * 0.8))), t: 0.016 * L * (1 - 0.5 * s) });
      }
      aleta(pts, V3(0, 1, 0), { k0: 0.03 * L, zona: "piel", hueso: l > 0 ? "aI" : "aD", sigma: 0.012 * L });
      const r1 = V3(l * 0.15 * L, -0.055 * L, -0.25 * L), qs = [];
      for (let j = 0; j <= 4; j++) { const s = j / 4; qs.push({ p: r1.clone().add(V3(l * 0.12 * L * s, -0.01 * L * s, -0.06 * L * s)), c: 0.045 * L * (j === 0 ? 0.8 : 1 - 0.5 * s * s), t: 0.013 * L }); }
      aleta(qs, V3(0, 1, 0), { k0: 0.025 * L, zona: "piel", hueso: l > 0 ? "pI" : "pD", sigma: 0.01 * L });
    }
  }
  // ---------------------------------------------------------------- malla
  const nomH = new Map(lista.map((b, i) => [b.name, i]));
  const bocaY = (u) => { const b = e0.boca; if (!b) return 1e9; return ejeY(u) + b[2] * L + (u - b[1]) * (e0.cet ? -0.02 : 0) * L; };
  // celdas de Voronoi deterministas (escamas, escudos, manchas): [d1, d2, id]
  const worley = (x, y, z, sem) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let d1 = 9, d2 = 9, id = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const cx = ix + a, cy = iy + b, cz = iz + c;
      const dx = cx + F.hash3(cx, cy, cz, sem) - x, dy = cy + F.hash3(cx, cy, cz, sem + 1) - y, dz = cz + F.hash3(cx, cy, cz, sem + 2) - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < d1) { d2 = d1; d1 = d; id = F.hash3(cx, cy, cz, sem + 3); } else if (d < d2) d2 = d;
    }
    return [d1, d2, id];
  };
  const pintar = (i) => {
    const u = i.z / L + 0.5, yy = i.y / L, ax = Math.abs(i.x) / L, yc = e0.perf ? yy - ejeY(F.clamp(u, 0, 1)) / L : yy;
    const ventral = F.suave(0.05, -0.6, i.ny + (e0.tiburon ? 0.12 : 0));
    let c = cA.clone();
    if (sp === "delfin") {   // capa oscura en el lomo, flanco gris, vientre blanco
      c = cA.clone().lerp(cC, F.suave(0.55, 0.1, i.ny)).lerp(cB, ventral);
      if (i.zona === "pect" || i.zona === "dorsal" || i.zona === "caudal") c = cA.clone().lerp(cC, 0.2);
    } else if (e0.orca) {
      c = cA.clone();
      const ojo = 1 - F.suave(0.85, 1.05, Math.hypot((u - 0.84) / 0.04, (yc - 0.03 - (0.86 - u) * 0.15) / 0.014, (ax - 0.075) / 0.05));
      const vientre = F.suave(-0.02, -0.06, yc + 0.035 * Math.sin((u - 0.3) * 6)) * F.suave(0.2, 0.3, u) * F.suave(0.96, 0.9, u);
      const flanco = F.suave(-0.0, -0.04, yc - 0.03 * F.suave(0.42, 0.3, u)) * F.suave(0.18, 0.26, u) * F.suave(0.45, 0.38, u);
      c.lerp(cB, Math.max(ojo * F.suave(0.02, 0.06, ax), vientre, flanco * 0.97));
      if (i.zona === "pect" || i.zona === "caudal" || i.zona === "dorsal") c = cA.clone();
      if (i.zona === "caudal" && i.ny < -0.3) c.lerp(cB, 0.85);
      c.lerp(cC, F.suave(0.4, 0.8, i.ny) * F.suave(0.39, 0.42, u) * F.suave(0.53, 0.5, u) * 0.7 * (i.zona === "cuerpo" ? 1 : 0));
    } else if (sp === "ballena_azul") {
      c = cA.clone().lerp(cB, ventral * 0.5);
    } else if (e0.jorobada) {
      c = cA.clone().lerp(cB, ventral * F.suave(0.35, 0.55, u) * 0.85);
      if (i.zona === "pect") c = cB.clone().lerp(cA, i.ny > 0.3 ? 0.35 : 0);
      if (i.zona === "caudal" && i.ny < -0.3) c = cB.clone().lerp(cA, 0.25 + 0.4 * (0.5 + 0.5 * F.ruido3(i.x * 3, 0, i.z * 3, 2)));
      if (i.zona === "nudo") c = cA.clone().multiplyScalar(0.85);
    } else if (e0.tiburon) {   // lomo gris con borde irregular neto contra el vientre blanco
      const borde = -0.025 + 0.012 * F.ruido3(i.z / L * 18, 0, 0, 5) - 0.02 * F.suave(0.75, 0.95, u);
      c = cA.clone().lerp(cB, F.suave(borde + 0.007, borde - 0.007, yc) * (i.zona === "cuerpo" ? 1 : 0));
      if (i.zona === "pect") { c = cA.clone(); if (i.ny < -0.2) c.lerp(cB, 0.8); }
      const tipP = i.zona === "pect" && Math.hypot(i.x, i.y - ejeY(0.71)) / L > 0.17;
      if (tipP && i.ny < 0) c.lerp(cC, 0.8);
      const g = ax > 0.035 && u > 0.74 && u < 0.8 && Math.abs(F.fract((u - 0.74) / 0.06 * 5) - 0.5) < 0.1 && yc > -0.05 && yc < 0.04 ? 1 : 0;
      c.lerp(cC, g * 0.7);
    } else if (e0.pez) {       // caballa: lomo verde azulado con bandas onduladas, flanco plateado, vientre blanco
      c = cA.clone();
      const banda = F.suave(0.0, 0.02, yc) * (Math.abs(F.fract(u * 14 + 0.25 * Math.sin(yc * 90)) - 0.5) < 0.16 ? 1 : 0);
      c.lerp(cC, banda * 0.85 * (i.zona === "cuerpo" ? 1 : 0));
      c.lerp(T("#c9d3d8"), F.suave(0.01, -0.02, yc)).lerp(cB, F.suave(-0.03, -0.07, yc));
      if (i.zona === "aleta" || i.zona === "dorsal" || i.zona === "caudal" || i.zona === "pect") c = cA.clone().lerp(T("#8a9aa0"), 0.5);
      const oper = Math.abs(u - 0.83 - 0.02 * Math.cos(yc * 25)) < 0.006 && Math.abs(yc) < 0.06 ? 1 : 0;
      c.lerp(cC, oper * 0.6);
      const ojoP = Math.hypot((u - e0.ojo[0]) * L, (yc - e0.ojo[1]) * L) < e0.ojo[2] * L * 1.25 ? 1 : 0;
      c.lerp(T("#0c0c0c"), ojoP * F.suave(0.02, 0.03, ax));
    } else if (e0.tortuga) {
      if (i.zona === "caparazon") {      // escudos poligonales de borde claro fino, con vetas que irradian de cada centro
        const w = worley(i.x / (0.15 * L), 0.5, i.z / (0.14 * L), 11), n = 0.5 + 0.5 * F.ruido3(i.x * 30 / L, i.y * 30 / L, i.z * 30 / L, 3);
        c = cA.clone().lerp(T("#a87a3e"), w[2] * 0.6).lerp(T("#2e2416"), F.suave(0.15, 0.6, w[0]) * 0.45 * n);
        c.lerp(T("#d8c296"), F.suave(0.07, 0.025, w[1] - w[0]) * 0.75);
        if (i.ny < -0.3) c = cB.clone();
      } else if (i.zona === "plastron") c = cB.clone();
      else {                               // piel: escamas poligonales oscuras de borde amarillo, más grandes en la cabeza
        const tam = i.zona === "cabeza" || i.zona === "pico" ? 0.022 : 0.03;
        const w = worley(i.x / (tam * L), i.y / (tam * L), i.z / (tam * L), 5);
        c = T("#3e2a18").lerp(T("#7a4a22"), w[2] * 0.8).lerp(T("#e0c88e"), F.suave(0.1, 0.035, w[1] - w[0]) * 0.85);
        c.lerp(T("#d6c69a"), F.suave(-0.3, -0.75, i.ny) * 0.7);
        if (i.zona === "pico") c = T("#5a4a34");
      }
    } else if (e0.foca) {
      c = cA.clone().lerp(cB, F.suave(0.0, -0.6, i.ny));
      const w = worley(i.x / (0.022 * L), i.y / (0.022 * L), i.z / (0.022 * L), 7), n2 = F.ruido3(i.x * 14 / L, i.y * 14 / L, i.z * 14 / L, 6);
      c.lerp(cC, F.suave(0.32, 0.22, w[0]) * (w[2] > 0.45 ? 0.75 : 0) * F.suave(-0.7, 0.0, i.ny)).multiplyScalar(1 + 0.08 * n2);
      if (i.zona === "hocico") c.lerp(T("#56524a"), 0.3);
      const nariz = Math.hypot((u - 1) * L, (yc - 0.012) * L) < 0.012 * L && ax < 0.012 ? 1 : 0;
      c.lerp(T("#1a1816"), nariz);
    }
    if (e0.moteado && !e0.foca) { const n = F.ruido3(i.x * 3 / L * 9, i.y * 3 / L * 9, i.z * 3 / L * 9, 4); c.multiplyScalar(1 + 0.14 * Math.sign(n) * F.suave(0.3, 0.5, Math.abs(n))); }
    if (e0.pliegues && i.ny < -0.25 && u > 0.55 && i.zona === "cuerpo") c.lerp(e0.jorobada ? T("#8a8c90") : T("#3e4e5c"), Math.abs(F.fract(i.x / L * (e0.jorobada ? 120 : 170)) - 0.5) < 0.1 ? 0.55 : 0);
    // comisura de la boca (línea fina en los costados) y espiráculo
    if (e0.boca && i.zona !== "pect" && u > e0.boca[0] && ax > 0.004) {
      const d = Math.abs(i.y - bocaY(u)) / L;
      c.lerp(T("#1a1414"), F.suave(0.0035, 0.0012, d) * F.suave(e0.boca[0], e0.boca[0] + 0.01, u) * 0.85);
    }
    if (e0.cet && e0.perf) {
      const ub = sp === "delfin" ? 0.86 : e0.orca ? 0.86 : 0.8;
      const sop = Math.hypot((u - ub) * L * (sp === "delfin" || e0.orca ? 1 : 0.6), i.x) < 0.011 * L && i.ny > 0.6 ? 1 : 0;
      c.lerp(T("#141414"), sop * 0.8);
    }
    return { c: [c.r, c.g, c.b] };
  };
  const clave = "marino2|" + sp + "|" + (op.color || "") + "|" + h + "|" + (K.tema.nombre || "");
  let geo = F._cacheGeo.get(clave);
  if (!geo) { geo = F.mallar(P, h, { huesos: nomH, pintar }); F._cacheGeo.set(clave, geo); }
  const mat = F.material(K, { rol: "piel", rugosidad: e0.pez && !e0.tiburon ? 0.32 : e0.tortuga ? 0.55 : 0.42 });
  const malla = new T3.SkinnedMesh(geo, mat); malla.castShadow = true; malla.receiveShadow = true; malla.frustumCulled = false;
  const arm = new T3.Group(); arm.add(huesos["v" + RAIZ]); arm.add(malla); arm.updateMatrixWorld(true);
  malla.bind(new T3.Skeleton(lista));
  // ---------------------------------------------------------------- ojos (asentados en la superficie)
  const ojos = [];
  {
    let c0, r, dirs;
    if (e0.tortuga) { c0 = V3(0, 0.012 * L, 0.415 * L); r = 0.016 * L; dirs = (l) => V3(l, 0.25, 0.55); }
    else { const [u, y, rr] = e0.ojo; c0 = V3(0, ejeY(u) + y * L, zU(u)); r = rr * L; dirs = (l) => V3(l, e0.foca ? 0.35 : 0.08, e0.foca ? 0.45 : e0.pez ? 0.05 : 0.2); }
    for (const l of [1, -1]) {
      const dir = dirs(l).normalize();
      const sup = F.superficie(P, c0, dir, L * 0.5);
      const o = F.ojo(K, { r, iris: e0.foca ? "#1a1210" : e0.tiburon ? "#08090b" : e0.pez ? "#d9c27a" : e0.tortuga ? "#3a2a1a" : "#2a1a12", pupila: "redonda", tamIris: e0.foca || e0.tiburon ? 0.42 : e0.pez ? 0.34 : 0.3, tamPupila: e0.pez ? 0.2 : 0.2, esclera: "#1a1414", parpado: "#" + (e0.orca ? cA : e0.tortuga ? T("#6e6248") : e0.pez ? T("#c9d3d8") : cA.clone().lerp(cC, 0.4)).getHexString(), borde: "#101010", abre: 50, baja: 30, bajo: op.detalle === "bajo" });
      const hb = e0.tortuga ? "v7" : huesoDe(c0.z)[0][0];
      o.grupo.position.copy(sup.addScaledVector(dir, -r * (e0.foca ? 0.62 : e0.cet ? 0.9 : 0.55))).sub(huesos[hb].userData.rest);
      o.grupo.quaternion.setFromUnitVectors(V3(0, 0, 1), dir);
      huesos[hb].add(o.grupo); ojos.push(o);
    }
  }
  // ---------------------------------------------------------------- grupo, apoyo y medidas
  const grupo = new T3.Group(); grupo.name = sp;
  const cont = new T3.Group(); cont.add(arm); grupo.add(cont);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  if (op.apoyo === "vientre") cont.position.y = -bb.min.y;
  if (op.apoyo === "superficie") cont.position.y = -bb.max.y * 0.85;
  const api = { grupo, huesos, partes: { malla, ojos, aletas: aletasH, pectorales: aletasH }, nombre: { delfin: "delfín", orca: "orca", ballena_azul: "ballena azul", jorobada: "ballena jorobada", tiburon: "tiburón", pez: "pez", tortuga: "tortuga marina", foca: "foca" }[sp] };
  api.medidas = { largo: +(bb.max.z - bb.min.z).toFixed(2), alto: +(bb.max.y - bb.min.y).toFixed(2), ancho: +(bb.max.x - bb.min.x).toFixed(2), peso: e0.peso };
  api.puestos = { lomo: huesos.v4, cabeza: huesos.v7 };
  api.nado = 0.35; api.boca = null; api.ojos = null; api.giro = 0;
  // ---------------------------------------------------------------- nadar (ruta 3D) y saltar
  const tramos = [];
  const lateral = !e0.cet;      // peces, tiburón y foca (fócidos: barrido lateral de las aletas traseras)
  api.colocar = (p, rumbo) => { grupo.position.set(p[0], p[1], p[2]); if (rumbo !== undefined) grupo.rotation.y = rumbo * G; return api; };
  api.nadar = function (o) {
    o = Object.assign({ velocidad: L * 0.9, t0: 0 }, o || {});
    const pts = o.puntos.map((p) => new T3.Vector3(p[0], p[1], p[2]));
    const c3 = pts.length === 2 ? new T3.LineCurve3(pts[0], pts[1]) : new T3.CatmullRomCurve3(pts, false, "centripetal");
    const N = 400, tab = [0], Pp = [c3.getPoint(0)];
    for (let i = 1; i <= N; i++) { const q = c3.getPoint(i / N); tab.push(tab[i - 1] + q.distanceTo(Pp[i - 1])); Pp.push(q); }
    const Lr = tab[N], v = o.velocidad, ta = Math.min(2.5, Lr / v * 0.3), T2 = Lr / v + ta;
    const sDe = (lt) => { if (lt <= 0) return 0; if (lt >= T2) return Lr; if (lt < ta) return v / 2 * (lt - ta / Math.PI * Math.sin(Math.PI * lt / ta)); if (lt > T2 - ta) { const r = T2 - lt; return Lr - v / 2 * (r - ta / Math.PI * Math.sin(Math.PI * r / ta)); } return v * (lt - ta / 2); };
    const enS = (sv) => { sv = F.clamp(sv, 0, Lr); let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tab[m] <= sv) lo = m; else hi = m; } const u = (sv - tab[lo]) / Math.max(1e-9, tab[hi] - tab[lo]); return Pp[lo].clone().lerp(Pp[hi], u); };
    tramos.push({ t0: o.t0, t1: o.t0 + T2, pose: (t) => {
      const lt = t - o.t0, sv = sDe(lt), p = enS(sv), a = enS(sv - L * 0.3), b = enS(sv + L * 0.3), d = b.sub(a);
      const yaw = Math.atan2(d.x, d.z), pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
      const vv = lt < 0 || lt > T2 ? 0 : (sDe(lt + 0.05) - sDe(lt - 0.05)) / 0.1;
      return { p, yaw, pitch, vel: vv };
    } });
    return { t1: o.t0 + T2, largo: Lr };
  };
  api.saltar = function (o) {
    o = Object.assign({ t0: 0, desde: [grupo.position.x, grupo.position.y, grupo.position.z], distancia: L * 2.5, altura: L * 0.8, rumbo: grupo.rotation.y / G }, o || {});
    const v0 = new T3.Vector3().fromArray(o.desde), hA = o.altura, g = 9.81;
    const vy = Math.sqrt(2 * g * (hA - v0.y > 0 ? hA - v0.y : hA)), Tv = (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, v0.y))) / g;
    const tAc = 1.2, dir = new T3.Vector3(Math.sin(o.rumbo * G), 0, Math.cos(o.rumbo * G));
    const vh = o.distancia / Tv;
    tramos.push({ t0: o.t0, t1: o.t0 + tAc + Tv + 1.2, pose: (t) => {
      const lt = t - o.t0;
      if (lt < tAc) {
        const u = lt / tAc, p = v0.clone().addScaledVector(dir, -vh * tAc * (1 - u) * 0.6).add(new T3.Vector3(0, -L * 0.8 * (1 - u) * (1 - u), 0));
        return { p, yaw: o.rumbo * G, pitch: 0.6 * u, vel: vh };
      }
      const tt = Math.min(lt - tAc, Tv + 1.2), p = v0.clone().addScaledVector(dir, vh * tt); p.y = v0.y + vy * tt - 0.5 * g * tt * tt;
      const vyt = vy - g * tt;
      return { p, yaw: o.rumbo * G, pitch: Math.atan2(vyt, vh), vel: vh };
    } });
    return { t1: o.t0 + tAc + Tv + 1.2, tSale: o.t0 + tAc, tEntra: o.t0 + tAc + Tv };
  };
  const sembrado = op.semilla || 0;
  const eu = new T3.Euler();
  // pose de nado en la fase φ (radianes) con amplitud a (0…1): onda de la cabeza a la cola, mayor hacia la cola
  const ondular = (a, fase, giro) => {
    for (let i = 0; i < NB; i++) {
      const u = 1 - i / (NB - 1), amp = e0.tortuga ? 0 : a * (e0.cet ? 8 : e0.foca ? 10 : 12) * Math.pow(u, 1.6) * (i === RAIZ ? 0 : 1);
      const an = amp * Math.sin(fase - i * 0.7) * G + (i < RAIZ ? (giro || 0) * G / RAIZ : 0);
      huesos["v" + i].quaternion.setFromEuler(eu.set(lateral ? 0 : an * (i < RAIZ ? 1 : -0.4), lateral ? an * (i < RAIZ ? 1 : -0.4) : 0, 0));
    }
    if (e0.tortuga) {      // brazada de las delanteras (arriba-abajo con giro de paleta), traseras de timón
      const s = Math.sin(fase * 0.5), c = Math.cos(fase * 0.5);
      for (const [k2, b] of aletasH.entries()) {
        const l = k2 % 2 ? -1 : 1, del = k2 < 2;
        b.quaternion.setFromEuler(eu.set(del ? -a * 28 * c * G : 0, del ? -l * a * 12 * s * G : -l * a * 8 * s * G, del ? l * a * 30 * s * G : 0, "YXZ"));
      }
    }
  };
  K.alCuadro((t) => {
    let tr = null; for (const x of tramos) if (t >= x.t0 - 0.001) tr = x;
    if (!tr && tramos.length) tr = tramos[0];
    let vel = 0;
    if (tr) {
      const q = tr.pose(Math.min(Math.max(t, tr.t0), tr.t1));
      grupo.position.copy(q.p); grupo.rotation.set(0, 0, 0); grupo.rotation.order = "YXZ"; grupo.rotation.y = q.yaw; grupo.rotation.x = -q.pitch; vel = t <= tr.t1 ? q.vel : 0;
    }
    const ampV = Math.max(api.nado, F.clamp(vel / (L * 1.2), 0, 1));
    const fr = e0.frec * (0.5 + 0.8 * ampV);
    ondular(ampV, 2 * Math.PI * fr * t + sembrado, api.giro);
    const ab = api.ojos !== null && api.ojos !== undefined ? api.ojos : F.parpadeo(t, sembrado, 5);
    for (const o of ojos) o.abrir(ab);
  });
  api._ondular = ondular;
  // ---------------------------------------------------------------- cardumen: peces horneados por fase e instanciados
  if (op.cardumen > 0) {
    const nF = 8, geos = [];
    const inv = new T3.Matrix4();
    for (let f = 0; f < nF; f++) {
      ondular(1.15, 2 * Math.PI * f / nF, 0);
      grupo.updateMatrixWorld(true); malla.skeleton.update(); inv.copy(grupo.matrixWorld).invert();
      const n = geo.attributes.position.count, pos = new Float32Array(n * 3), vv = new T3.Vector3();
      for (let i = 0; i < n; i++) { vv.fromBufferAttribute(geo.attributes.position, i); malla.applyBoneTransform(i, vv); vv.applyMatrix4(malla.matrixWorld).applyMatrix4(inv); pos[i * 3] = vv.x; pos[i * 3 + 1] = vv.y; pos[i * 3 + 2] = vv.z; }
      const gb = new T3.BufferGeometry(); gb.setAttribute("position", new T3.BufferAttribute(pos, 3)); gb.setAttribute("color", geo.attributes.color); gb.setIndex(geo.index); gb.computeVertexNormals();
      geos.push(K.fusionar([gb]));
    }
    grupo.remove(cont);
    const n = op.cardumen, cen = new T3.Vector3().fromArray(op.centro || [0, -4, 0]), rad = op.radio || 6, vC = op.velocidad || L * 3;
    const matC = K.mat("piel", "#ffffff", { vertexColors: true, roughness: 0.35, metalness: 0.15 });
    const inst = geos.map((g) => { const m = new T3.InstancedMesh(g, matC, n); m.frustumCulled = false; m.castShadow = false; m.count = 0; grupo.add(m); return m; });
    const peces = [];
    for (let i = 0; i < n; i++) { const hs = (k2) => F.hash3(i, k2, 9, sembrado); peces.push({ r: rad * (0.5 + 0.5 * Math.cbrt(hs(1))), a0: hs(2) * Math.PI * 2, y: (hs(3) - 0.5) * rad * 0.5, w: vC / rad * (0.9 + 0.2 * hs(4)), fa: hs(5), esc: 0.85 + 0.3 * hs(6) }); }
    const M = new T3.Matrix4(), Q = new T3.Quaternion(), Sc = new T3.Vector3();
    K.alCuadro((t) => {
      inst.forEach((m) => { m.count = 0; });
      for (const p of peces) {
        const a = p.a0 + p.w * t, pos = new T3.Vector3(cen.x + Math.cos(a) * p.r, cen.y + p.y + Math.sin(t * 0.6 + p.a0) * rad * 0.06, cen.z + Math.sin(a) * p.r);
        Q.setFromEuler(new T3.Euler(0, -a, 0)); Sc.setScalar(p.esc);
        M.compose(pos, Q, Sc); const k2 = Math.floor(((t * e0.frec * 1.5 + p.fa) % 1) * nF) % nF; const m = inst[k2]; m.setMatrixAt(m.count++, M);
      }
      inst.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    });
    api.peces = peces; api.drawCalls = nF;
  }
  return api;
});
