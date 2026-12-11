/* BIBLIOTECA · elefante — elefante articulado a escala real: africano (orejas enormes con punta, lomo cóncavo,
 * colmillos grandes), asiático (orejas pequeñas y redondas, lomo convexo, cabeza de dos cúpulas) y cría. Trompa de
 * 10 segmentos que se levanta, se enrosca, toma objetos y rocía agua; orejas que abanican; paso pesado sin rebote.
 * Origen en el suelo bajo el centro del cuerpo; frente +z; su izquierda +x. Requiere fauna.js (VMFauna); solo V.
 *
 * const e = VMBiblioteca.crear("elefante", {en: V, variante: "africano"}).api;
 * e.recorrer({puntos: [[0, -10], [0, 10]]});              // paso pesado (andar "caminar" = paso_pesado)
 * e.tomar(rama, {t0: 4});                                  // la punta de la trompa busca el objeto y lo levanta
 * e.barritar({t0: 7}); e.rociar({t0: 9, dur: 2});         // trompa arriba con orejas abiertas · chorro de agua
 * VM.tl.to(e, {trompa: 1, duration: 1}, 3);               // ANIMABLE: 0 colgando … 1 levantada y enroscada
 * Parámetros: variante (africano | asiatico | cria) · colmillos (null = los de la variante | true | false) ·
 *   color (piel) · detalle ("alto" | "bajo") · semilla.
 * api (común de VMFauna) — ANIMABLES: trompa (0…1, levantar), trompaLado (°), orejas (abanico 0…1 con
 *   api.abanico), boca, ojos, cola · acciones: recorrer({puntos, andar: caminar | trotar}) · echarse · levantarse ·
 *   capas: barritar({t0}) · tomar(objeto | [x,y,z], {t0, alzar: true}) → {t1} · rociar({t0, dur}) · abanicar({desde,
 *   hasta, intensidad}) · mirar · posar · colocar · suelo · manada({n, andar, velocidad, rumbo, ancho, fondo}) (copias instanciadas baratas) · puestos {collar (cuello, para un jinete o un cartel),
 *   cabeza, lomo, trompa (punta)} · medidas.
 */
VMBiblioteca.definir("elefante", /*META*/{
  "id": "elefante",
  "nombre": "Elefante",
  "categoria": "animales",
  "etiquetas": ["elefante", "africano", "asiatico", "cria", "trompa", "colmillos", "paquidermo", "sabana", "animal", "salvaje", "grande", "escala"],
  "descripcion": "Elefante africano, asiático y cría de malla continua con trompa articulada de 10 segmentos (se levanta, se enrosca, toma objetos y rocía agua), orejas que abanican, colmillos y paso pesado con pisadas fijas.",
  "dimensiones": {"alto": 3.2, "largo": 6.5, "ancho": 1.9, "nota": "alzada: africano 3,2 · asiático 2,75 · cría 1,0 m; 6 000 / 4 000 / 120 kg"},
  "apoyo": "suelo bajo el centro del cuerpo; frente +z",
  "requiere": ["fauna"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "africano", "tipo": "texto", "opciones": ["africano", "asiatico", "cria"]},
    "colmillos": {"defecto": null, "tipo": "booleano"},
    "color": {"defecto": null, "tipo": "color"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "semilla": {"defecto": 3, "tipo": "numero"}
  },
  "variantes": ["africano", "asiatico", "cria"],
  "presets": {"africano": {"variante": "africano"}, "asiatico": {"variante": "asiatico"}, "cria": {"variante": "cria"}},
  "animaciones": ["recorrer (paso pesado)", "echarse", "levantarse", "barritar", "tomar", "rociar", "abanicar", "trompa (animable)", "mirar", "parpadeo"],
  "muestras": [
    {"titulo": "africano", "opciones": {"variante": "africano"}, "vista": {"az": 35, "el": 8}},
    {"titulo": "africano · perfil", "opciones": {"variante": "africano"}, "vista": {"az": 90, "el": 3}},
    {"titulo": "asiático", "opciones": {"variante": "asiatico"}, "vista": {"az": 35, "el": 8}},
    {"titulo": "cría", "opciones": {"variante": "cria"}, "vista": {"az": 40, "el": 10}},
    {"titulo": "barrita", "opciones": {"variante": "africano"}, "llamar": ["posar", "barritar"], "vista": {"az": 30, "el": 6}},
    {"titulo": "camina", "opciones": {"variante": "asiatico"}, "llamar": ["posar", "paso_pesado", 0.3], "vista": {"az": 90, "el": 3}},
    {"titulo": "trasera", "opciones": {"variante": "africano"}, "vista": {"az": 150, "el": 10}},
    {"titulo": "cría · camina", "opciones": {"variante": "cria"}, "llamar": ["posar", "caminar", 0.6], "vista": {"az": 60, "el": 6}}
  ]
}/*FIN_META*/, function (K, op) {
  const F = window.VMFauna, T3 = window.THREE, G = Math.PI / 180;
  const VAR = {
    africano: { A: 3.2, L: 3.3, HL: 1.22, peso: 6000, colm: true, as: false, color: "#86817a", oreja: [1.55, 1.15] },
    asiatico: { A: 2.75, L: 2.9, HL: 1.05, peso: 4000, colm: true, as: true, color: "#6f6a66", oreja: [0.95, 0.85] },
    cria: { A: 1.0, L: 1.0, HL: 0.46, peso: 120, colm: false, as: false, color: "#8e8780", oreja: [0.55, 0.45], cria: true },
  };
  const v = Object.assign({}, VAR[op.variante] || VAR.africano);
  const A = v.A, L = v.L, HL = v.HL, as = v.as, cr = !!v.cria;
  const color = op.color || v.color;
  const colm = op.colmillos === null || op.colmillos === undefined ? v.colm : !!op.colmillos;
  const NT = 10, Lt = cr ? A * 0.45 : A * 0.62;                 // trompa
  let tBase = null;
  const cab = {
    largo: HL, pitch: 4,
    construir: (ctx) => {
      const { add, enCab } = ctx, V = (a) => enCab(a[0], a[1], a[2]), R = (r) => r.map((x) => x * HL);
      const ez = ctx.ez.toArray(), ey = ctx.ey.toArray(), k = HL * 0.16;
      add(F.elipsoide(V([0, 0.08, 0.42]), R([0.46, as ? 0.58 : 0.6, 0.48]), { k, zona: "craneo", hueso: "cabeza", eje: ez, arriba: ey }));
      if (as) for (const l of [1, -1]) add(F.elipsoide(V([l * 0.16, 0.42, 0.6]), R([0.2, 0.22, 0.22]), { k, zona: "frente", hueso: "cabeza", eje: ez, arriba: ey }));
      else add(F.elipsoide(V([0, 0.22, 0.68]), R([0.32, 0.4, 0.22]), { k, zona: "frente", hueso: "cabeza", eje: ez, arriba: ey }));
      for (const l of [1, -1]) add(F.elipsoide(V([l * 0.3, -0.14, 0.52]), R([0.2, 0.3, 0.28]), { k, zona: "mejilla", hueso: "cabeza", eje: ez, arriba: ey }));
      add(F.cono(V([0, -0.02, 0.7]), V([0, -0.3, 0.9]), HL * 0.3, HL * 0.22, { k, esc: [1.1, 0.9], arriba: ey, zona: "hocico", hueso: "cabeza" }));
      ctx.mandibula.push(F.cono(V([0, -0.36, 0.44]), V([0, -0.56, 0.74]), HL * 0.16, HL * 0.06, { k: 0, esc: [1, 0.75], arriba: ey, zona: "mandibula" }));
      ctx.mandibula.push(F.elipsoide(V([0, -0.5, 0.66]), R([0.08, 0.06, 0.1]), { k: HL * 0.04, zona: "mandibula", eje: ez, arriba: ey }));
      // trompa (volúmenes atados a sus huesos)
      for (let i = 0; i < NT; i++) {
        const a = tBase[i], b = tBase[i + 1], u0 = i / NT, u1 = (i + 1) / NT;
        const r = (u) => F.mix(Lt * 0.15, Lt * 0.032, Math.pow(u, 0.7));
        add(F.cono(a, b, r(u0), r(u1), { k: i === 0 ? HL * 0.12 : Lt * 0.01, zona: "trompa", hueso: i === 0 ? [["trompa0", 0.6], ["cabeza", 0.4]] : "trompa" + i, esc: [1, 0.92] }));
      }
      add(F.elipsoide(tBase[NT], [Lt * 0.035, Lt * 0.025, Lt * 0.035], { k: Lt * 0.015, zona: "punta", hueso: "trompa" + (NT - 1) }));
      // colmillos: volúmenes aparte (malla propia de marfil)
      if (colm) {
        ctx.colmillos = [];
        for (const l of [1, -1]) {
          const p0 = V([l * 0.2, -0.36, 0.84]), Lc = (as ? 0.5 : 0.8) * HL;
          const pts = [p0];
          for (let j = 1; j <= 4; j++) { const u = j / 4, a = (62 - 60 * u) * G; pts.push(pts[j - 1].clone().add(new T3.Vector3(l * 0.04 * HL, -Math.sin(a), Math.cos(a)).multiplyScalar(Lc / 4))); }
          for (let j = 0; j < 4; j++) ctx.colmillos.push(F.cono(pts[j], pts[j + 1], HL * F.mix(0.075, 0.02, j / 4) * (as ? 0.8 : 1), HL * F.mix(0.075, 0.02, (j + 1) / 4) * (as ? 0.8 : 1), { k: HL * 0.01 }));
        }
      }
      return {};
    },
    ojos: { c: [0.4, 0.02, 0.64], r: cr ? 0.045 : 0.03, lado: 64, arriba: 0, iris: "#3a2414", tamIris: 0.3, tamPupila: 0.12, parpado: color, borde: "#3a3430", hundir: 0.5, abre: 40, baja: 18 },
  };
  const S = {
    nombre: "elefante", alzada: A, largo: L, peso: v.peso, pata: "columna", grosor: 0.78, articulaciones: false, pie: "elefante", grupa: as ? 0.96 : 0.9, escapula: 0.24, caderaBaja: 0.26,
    torso: { pecho: { prof: A * 0.5, ancho: A * 0.42, largo: L * 0.6, atras: 0.4 }, vientre: { prof: A * 0.52, ancho: A * 0.48, baja: A * 0.05, largo: 0.42 },
      cadera: { prof: A * 0.4, ancho: A * 0.37, largo: L * 0.34 }, lomo: as ? -A * 0.04 : A * 0.03, lomoR: A * 0.12, lomoAncho: 1.6, mezcla: 0.1, cruz: A * 0.02 },
    cuello: { largo: A * 0.12, ang: 34, r0: A * 0.2, r1: A * 0.18, segs: 2, base: 0.72 },
    cabeza: cab,
    cola: { largo: A * 0.36, r0: A * 0.022, r1: A * 0.01, ang: -78, curva: 2, segs: 6 },
    orejas: { forma: "elefante", asiatico: as, largo: v.oreja[0], ancho: v.oreja[1], grosor: A * 0.012, pos: [0.44, 0.24, 0.5], rot: [4, -112, 12], color, interior: color,
      copa: 0.12, alerta: 6, atras: 10, abanico: 32, desplazar: [v.oreja[1] * 0.44, 0, 0], hundir: -0.04 },
    lengua: false, bocaMax: 22, meneo: 18, colorBoca: "#7a4a4a", colorLabio: "#4a4440", labioOscuro: false, rol: "piel",
    colorParpado: color, celda: A / 78, pesoMov: 2.2, cabeceoCuello: 0.6,
    andares: { caminar: { duty: 0.72, fases: [0, 0.27, 0.5, 0.77], zancada: 1.3, Fr: 0.14, bote: 0.004, cabeceo: 0.7, alzar: 0.07 }, trotar: { duty: 0.55, Fr: 0.5, bote: 0.008 } },
    extraReposo: () => ({ trompa: [0, 0, 0] }),
    huesosExtra: (hueso, c) => {
      tBase = [c.enCab(0, -0.32, 0.93)];
      for (let i = 0; i < NT; i++) {
        const u = (i + 0.5) / NT, a = (22 - 30 * u + 40 * Math.pow(u, 4)) * G;    // desde la vertical hacia adelante
        tBase.push(tBase[i].clone().add(new T3.Vector3(0, -Math.cos(a), Math.sin(a)).multiplyScalar(Lt / NT)));
      }
      for (let i = 0; i < NT; i++) hueso("trompa" + i, tBase[i], i ? "trompa" + (i - 1) : "cabeza");
    },
  };
  // trompa: e.extra.trompa = [levantar 0…1, enroscar (°), lado (°)] + ondulación en reposo
  S.aplicarExtra = (e, t, H) => {
    const tr = (e.extra && e.extra.trompa) || [0, 0, 0];
    const lev = tr[0], enr = tr[1], lado = tr[2];
    for (let i = 0; i < NT; i++) {
      const u = (i + 0.5) / NT;
      const sway = 2.2 * Math.sin(t * 0.9 - i * 0.45) * (0.4 + u);
      const px = -(lev * 150 / NT) * (1.2 - 0.6 * u) - enr * Math.pow(u, 1.6) * 2.4 / NT * 1.0;
      e.__ = 0;
      H["trompa" + i].quaternion.setFromEuler(new T3.Euler(px * G, (lado / NT + sway * 0.5) * G, sway * 0.4 * G, "YXZ"));
    }
  };
  S.pintar = (ctx, K2) => {
    const base = F.pelaje(ctx, K2, { base: color, vientre: "#" + new T3.Color(color).multiplyScalar(0.92).getHexString(), vientreFuerza: 0.5, ruido: 0.07, casco: "#4a4440" });
    const cP = F.tono(K2, "#a88f86");
    return (i) => { const o = base(i); if (i.zona === "punta") o.c = [o.c[0] * 0.85, o.c[1] * 0.8, o.c[2] * 0.8]; if (i.zona === "trompa" || i.zona === "pata") o.m = 0.7; else o.m = 0.45; o.s = ["trompa", "pata", "antebrazo", "pierna", "pie"].includes(i.zona) ? i.y * 1.0 : i.z * 0.7 + i.y * 0.3; void cP; return o; };
  };
  S.patron = { tipo: "rayas", color: "#" + new T3.Color(color).multiplyScalar(0.72).getHexString(), escala: 7 / (A / 3.2), par: [3, 1.2, 0.1, 0.25], semilla: op.semilla };
  // cola con penacho
  const extras0 = (ctx) => {
    const c = ctx.colaJ[ctx.colaJ.length - 1];
    ctx.add(F.elipsoide(c, [A * 0.018, A * 0.04, A * 0.018], { k: A * 0.012, zona: "penacho", hueso: "cola" + (ctx.colaJ.length - 2), ruido: [A * 0.004, 60 / A, 3] }));
  };
  S.extras = extras0;
  const api = F.cuadrupedo(K, S, Object.assign({}, op, { claveGeo: "elefante|" + JSON.stringify([op.variante, color, colm, op.semilla, op.detalle]) }));
  const R = api.rig, H = R.huesos;
  api.nombre = cr ? "cría de elefante" : as ? "elefante asiático" : "elefante africano";
  // colmillos (marfil)
  if (colm && R.ctx.colmillos) {
    const g = F.mallar(R.ctx.colmillos, HL * 0.012, { pintar: (i) => { const c = F.tono(K, "#efe5cf").lerp(F.tono(K, "#c9b48a"), F.suave(0.3, -0.4, i.y - R.Hj.y + 0.3 * HL)); return { c: [c.r, c.g, c.b] }; } });
    g.deleteAttribute("aPat"); g.translate(-R.Hj.x, -R.Hj.y, -R.Hj.z);
    const m = new T3.Mesh(g, K.mat("ceramica", "#ffffff", { vertexColors: true, roughness: 0.35 })); m.castShadow = true;
    H.cabeza.add(m); api.partes.colmillos = m;
  }
  // punta de la trompa (puesto) y animables
  const punta = new T3.Object3D(); punta.position.copy(R.ctx.colaJ ? new T3.Vector3() : new T3.Vector3());
  H["trompa" + (NT - 1)].add(punta);
  { const a = H["trompa" + (NT - 1)].userData.rest; punta.position.set(0, 0, 0).add(new T3.Vector3().copy(a).sub(a)); punta.position.y = -Lt / NT; }
  api.puestos.trompa = punta;
  api.trompa = null; api.trompaLado = 0; api.abanico = 0;
  const capasT = [];
  api.capa((e, t) => {
    e.extra = e.extra || {}; e.extra.trompa = (e.extra.trompa || [0, 0, 0]).slice();
    for (const c of capasT) c(e, t);
    if (api.trompa !== null && api.trompa !== undefined) { e.extra.trompa[0] = api.trompa; e.extra.trompa[1] = Math.max(e.extra.trompa[1], api.trompa * 60); }
    e.extra.trompa[2] += api.trompaLado || 0;
    // abanico lento de las orejas (siempre un poco: termorregulación)
    e.orejas[2] += (0.18 + (api.abanico || 0)) * Math.sin(t * 2.1 + 0.4) * (1 + 0.6 * (api.abanico || 0));
  });
  const ventana = (t, d, h, a, b) => (t < d || t > h ? 0 : Math.min(1, (t - d) / a, (h - t) / b));
  api.barritar = (o) => {
    o = Object.assign({ t0: 0, dur: 1.6 }, o || {});
    capasT.push((e, t) => {
      const w = ventana(t, o.t0, o.t0 + o.dur, 0.45, 0.5); if (!w) return;
      e.extra.trompa[0] = Math.max(e.extra.trompa[0], w * 0.95); e.extra.trompa[1] += 70 * w; e.boca = Math.max(e.boca, 0.8 * w);
      e.cab[0] -= 14 * w; e.cue[0] -= 6 * w; e.orejas[2] += 1.2 * w * (0.7 + 0.3 * Math.sin(t * 9)); e.cy -= 0.01 * A * w;
    });
    return { t1: o.t0 + o.dur };
  };
  api.abanicar = (o) => { o = Object.assign({ desde: 0, hasta: Infinity, intensidad: 1 }, o || {}); capasT.push((e, t) => { const w = ventana(t, o.desde, o.hasta, 0.4, 0.4) * o.intensidad; if (w) e.orejas[2] += w * 1.1 * Math.sin(t * 3.4); }); return api; };
  // tomar: la punta busca el objeto (búsqueda de levantar/lado en el marco de la cabeza), lo enrosca y lo alza
  api.tomar = (obj, o) => {
    o = Object.assign({ t0: 0, alcance: 1.1, alzar: true }, o || {});
    const pos0 = obj.isObject3D ? obj.position.clone() : new T3.Vector3().fromArray(obj);
    const t1 = o.t0 + o.alcance, t2 = t1 + 0.35, t3 = t2 + 1.0;
    let sol = null;
    const buscar = () => {
      R.grupo.updateMatrixWorld(true);
      const H0 = H.cabeza.getWorldPosition(new T3.Vector3());
      let mejor = null;
      const prev = H.cabeza.quaternion.clone();
      for (let a = 0; a <= 1.2; a += 0.05) for (let s2 = -40; s2 <= 40; s2 += 5) {
        const tr = { extra: { trompa: [a, a * 40, s2] } };
        S.aplicarExtra(tr, 0, H); H.cabeza.updateMatrixWorld(true);
        const d = punta.getWorldPosition(new T3.Vector3()).distanceTo(obj.isObject3D ? obj.getWorldPosition(new T3.Vector3()) : pos0);
        if (!mejor || d < mejor.d) mejor = { d, a, s: s2 };
      }
      H.cabeza.quaternion.copy(prev); void H0;
      return mejor;
    };
    capasT.push((e, t) => {
      if (t < o.t0) return;
      if (!sol) sol = buscar();
      const u = F.suave(o.t0, t1, t), g = F.suave(t1, t2, t), al = o.alzar ? F.suave(t2, t3, t) : 0;
      e.extra.trompa[0] = F.mix(e.extra.trompa[0], sol.a, u) * (1 - al) + al * 0.75;
      e.extra.trompa[1] = F.mix(e.extra.trompa[1], sol.a * 40, u) + 50 * g * (1 - al * 0.3);
      e.extra.trompa[2] = F.mix(e.extra.trompa[2], sol.s, u) * (1 - al);
      e.cue[0] += 10 * u * (1 - al); e.cab[0] += 8 * u * (1 - al);
    });
    if (obj.isObject3D) {
      const off = new T3.Vector3();
      K.alCuadro((t) => {
        if (t < t2) { obj.position.copy(pos0); return; }
        punta.updateWorldMatrix(true, false);
        const w = punta.getWorldPosition(new T3.Vector3());
        obj.position.copy(w).add(off.set(0, -0.05 * A, 0));
      });
    }
    return { t1: t3, tAgarre: t2 };
  };
  // rociar: trompa arriba y hacia atrás, chorro de gotas desde la punta
  api.rociar = (o) => {
    o = Object.assign({ t0: 0, dur: 2, gotas: 160, color: "#cfe6f2" }, o || {});
    capasT.push((e, t) => { const w = ventana(t, o.t0, o.t0 + o.dur + 0.4, 0.5, 0.5); if (w) { e.extra.trompa[0] = Math.max(e.extra.trompa[0], 1.05 * w); e.extra.trompa[1] -= 30 * w; e.cab[0] -= 10 * w; } });
    const geo = new T3.SphereGeometry(A * 0.006, 6, 4);
    const inst = new T3.InstancedMesh(geo, K.mat("vidrio", o.color, { transparent: true, opacity: 0.8 }), o.gotas);
    inst.frustumCulled = false; K.V.escena.add(inst);
    const M = new T3.Matrix4(), Q = new T3.Quaternion(), Sc = new T3.Vector3(), P = new T3.Vector3(), D = new T3.Vector3();
    K.alCuadro((t) => {
      const ini = o.t0 + 0.45, vida = 1.1;
      if (t < ini || t > ini + o.dur + vida) { inst.visible = false; return; }
      inst.visible = true;
      punta.updateWorldMatrix(true, false);
      const tip = punta.getWorldPosition(new T3.Vector3());
      const dirW = new T3.Vector3(0, -1, 0).applyQuaternion(punta.getWorldQuaternion(new T3.Quaternion())).normalize();
      for (let k = 0; k < o.gotas; k++) {
        const te = ini + (k / o.gotas) * o.dur, edad = t - te;
        let vis = edad >= 0 && edad <= vida;
        const r = window.VMBiblioteca ? 0 : 0;
        const j = (n) => F.hash3(k, n, 3, op.semilla) - 0.5;
        D.copy(dirW).add(new T3.Vector3(j(1), j(2), j(3)).multiplyScalar(0.35)).normalize().multiplyScalar(A * 1.6 * (0.8 + 0.4 * (j(4) + 0.5)));
        P.copy(tip).addScaledVector(D, edad); P.y -= 4.9 * edad * edad;
        if (P.y < 0) vis = false;
        Sc.setScalar(vis ? 1 - 0.5 * edad / vida : 0.0001);
        M.compose(P, Q, Sc); inst.setMatrixAt(k, M); void r;
      }
      inst.instanceMatrix.needsUpdate = true;
    });
    return { t1: o.t0 + o.dur + 1.6 };
  };
  api.poses.barritar = (t) => { const e = api.poses.pie(t); e.extra.trompa = [0.95, 70, 0]; e.boca = 0.8; e.cab[0] -= 14; e.orejas[2] = 1.1; return e; };
  return api;
});
