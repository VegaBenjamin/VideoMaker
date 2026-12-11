/* BIBLIOTECA · ave — aves articuladas a escala real: paloma, gorrión, águila, búho, loro (guacamayo), pingüino,
 * flamenco, gaviota, gallina, gallo y pato (azulón). Proporciones tomadas de fotos de referencia (perfil posado y
 * vuelo). Cuerpo, cuello, cabeza, pico, muslos, coberteras del ala (brazo, antebrazo y mano) y coberteras de la cola
 * son UNA malla continua con piel suave: el ala nace del hombro sin huecos, plegada o abierta. Sobre ella, plumas
 * de vuelo reales (primarias, secundarias y terciarias) y rectrices, ancladas bajo las coberteras, que se abren en
 * abanico o se apilan sobre el costado al plegar; patas finas de cuatro dedos que pisan sin patinar; ojos con párpado.
 * Origen en el suelo entre las patas (posada); frente +z; su izquierda +x. Requiere fauna.js (VMFauna); solo V.
 *
 * const a = VMBiblioteca.crear("ave", {en: V, especie: "aguila"}).api;
 * a.volar({puntos: [[0, 0, 0], [6, 8, 20], [30, 14, 10], [40, 0, -5]], velocidad: 12, t0: 0.5});  // despega, vuela con
 *   alabeo en las curvas, planea al bajar y se posa al final (puntos [x, y, z]; el último en el suelo = aterriza)
 * a.recorrer({puntos: [[0, 0], [1, 2]]}); a.picotear({t0: 3}); VM.tl.to(a, {alas: 1, duration: 0.4}, 2);
 * const b = VMBiblioteca.crear("ave", {en: V, especie: "paloma", bandada: 40, centro: [0, 12, 0]}).api; // bandada
 * Parámetros: especie (paloma | gorrion | aguila | buho | loro | pinguino | flamenco | gaviota | gallina | gallo |
 *   pato) · color (plumaje principal) · bandada (n > 0: en vez de un ave, n aves horneadas e instanciadas que vuelan
 *   en grupo, ≈ 8 draw calls) · centro, radio (m), altura (m) y velocidad (m/s) de la bandada · detalle · semilla.
 * api (común de VMFauna) — ANIMABLES: alas (0 plegadas … 1 abiertas), aleteo (0…1), boca (pico), cola, ojos ·
 *   acciones: recorrer({puntos, andar: caminar | saltar (gorrión)}) · volar({puntos, velocidad, t0, aleteo,
 *   planeo}) → {t1, tAterriza} · posarse (fin de volar sobre el suelo) · capas: picotear({t0, veces}) ·
 *   cantar({t0, dur}) · abrirAlas({t0, dur}) · mirar · posar(nombre: pie | caminar | vuelo | planeo | picado) ·
 *   colocar · suelo · puestos {lomo, cabeza, pico} · medidas {alto, largo, envergadura, peso}. Bandada: api.aves
 *   (lista de {pos(t)}), api.drawCalls.
 */
VMBiblioteca.definir("ave", /*META*/{
  "id": "ave",
  "nombre": "Ave",
  "categoria": "animales",
  "etiquetas": ["ave", "pajaro", "paloma", "gorrion", "aguila", "buho", "lechuza", "loro", "guacamayo", "pinguino", "flamenco", "gaviota", "gallina", "gallo", "pato", "bandada", "vuelo", "plumas", "granja", "animal"],
  "descripcion": "Aves articuladas de malla continua (el ala nace del hombro sin huecos) con plumas de vuelo reales que se abren en abanico o se apilan al plegar, cola de rectrices y patas que pisan sin patinar: paloma, gorrión, águila, búho, loro, pingüino, flamenco, gaviota, gallina, gallo y pato; vuelan siguiendo una ruta 3D con alabeo, planean, se posan; bandadas instanciadas baratas.",
  "dimensiones": {"alto": 0.32, "largo": 0.34, "ancho": 0.66, "nota": "paloma 32 cm · gorrión 15 · águila 85 (2,1 m de envergadura) · búho 60 · loro 85 · pingüino 1,0 m alto · flamenco 1,35 · gaviota 60 · gallina 45 · gallo 60 · pato 58 cm"},
  "apoyo": "suelo entre las patas; frente +z",
  "requiere": ["fauna"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "especie": {"defecto": "paloma", "tipo": "texto", "opciones": ["paloma", "gorrion", "aguila", "buho", "loro", "pinguino", "flamenco", "gaviota", "gallina", "gallo", "pato"]},
    "color": {"defecto": null, "tipo": "color"},
    "bandada": {"defecto": 0, "tipo": "numero"},
    "centro": {"defecto": [0, 12, 0], "tipo": "lista"},
    "radio": {"defecto": 10, "tipo": "numero"},
    "altura": {"defecto": 3, "tipo": "numero"},
    "velocidad": {"defecto": null, "tipo": "numero"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "semilla": {"defecto": 17, "tipo": "numero"}
  },
  "variantes": ["paloma", "gorrion", "aguila", "buho", "loro", "pinguino", "flamenco", "gaviota", "gallina", "gallo", "pato"],
  "presets": {"paloma": {"especie": "paloma"}, "gorrion": {"especie": "gorrion"}, "aguila": {"especie": "aguila"}, "buho": {"especie": "buho"}, "loro": {"especie": "loro"},
    "pinguino": {"especie": "pinguino"}, "flamenco": {"especie": "flamenco"}, "gaviota": {"especie": "gaviota"}, "gallina": {"especie": "gallina"}, "gallo": {"especie": "gallo"}, "pato": {"especie": "pato"},
    "bandada_palomas": {"especie": "paloma", "bandada": 40}, "bandada_gaviotas": {"especie": "gaviota", "bandada": 25, "altura": 6}},
  "animaciones": ["volar (ruta 3D con alabeo, aleteo, planeo, posarse)", "recorrer (caminar, saltar)", "picotear", "cantar", "abrirAlas", "mirar", "parpadeo", "bandada"],
  "muestras": [
    {"titulo": "paloma", "opciones": {"especie": "paloma"}, "vista": {"az": 60, "el": 10}},
    {"titulo": "águila · vuelo", "opciones": {"especie": "aguila"}, "llamar": ["posar", "vuelo", 0.05], "vista": {"az": 35, "el": 22}},
    {"titulo": "búho", "opciones": {"especie": "buho"}, "vista": {"az": 30, "el": 8}},
    {"titulo": "loro", "opciones": {"especie": "loro"}, "vista": {"az": 75, "el": 8}},
    {"titulo": "pingüino", "opciones": {"especie": "pinguino"}, "vista": {"az": 35, "el": 8}},
    {"titulo": "flamenco", "opciones": {"especie": "flamenco"}, "vista": {"az": 70, "el": 6}},
    {"titulo": "gaviota · planeo", "opciones": {"especie": "gaviota"}, "llamar": ["posar", "planeo"], "vista": {"az": 25, "el": 32}},
    {"titulo": "gallo", "opciones": {"especie": "gallo"}, "vista": {"az": 65, "el": 8}}
  ]
}/*FIN_META*/, function (K, op) {
  const F = window.VMFauna, T3 = window.THREE, G = Math.PI / 180;
  const sp = op.especie || "paloma";
  // Medidas (m) tomadas de fotos de perfil posado y en vuelo:
  // L largo pico-cola · c cuerpo [semiancho, semialto, semilargo] · inc inclinación del cuerpo posado (° nariz arriba) ·
  // cu cuello [largo, ángulo] · cab radio del cráneo · pico {l largo, d alto/largo en la base, w ancho/largo, curva
  // (° que baja la punta), gancho, tipo} · cola {l, a (semiancho del abanico cerrado), n, abre (°), forma} · pt patas
  // [tibia, tarso, dedo] · env envergadura · ala {h, u, m: brazo, antebrazo y mano en fracción de la semienvergadura;
  // s: largo de las secundarias / semienvergadura; nP, nS: primarias y secundarias; forma punta | redonda | dedos |
  // aleta} · col colores (plumaje) · vuelo {frec aleteos/s, v m/s}
  const E = {
    paloma: { L: 0.32, c: [0.042, 0.052, 0.095], inc: 16, cu: [0.04, 58], cab: 0.019, pico: { l: 0.017, d: 0.3, w: 0.32, curva: 8, gancho: 0.1 }, cola: { l: 0.11, a: 0.03, n: 12, abre: 34 },
      pt: [0.04, 0.03, 0.028], peso: 0.35, env: 0.66, ala: { h: 0.18, u: 0.22, m: 0.15, s: 0.27, nP: 10, nS: 11, forma: "punta" },
      col: { base: "#8a92a2", ala: "#a2a9b6", prim: "#6c7280", punta: "#2e3038", pecho: "#9a8ea0", cabeza: "#6e7688", cuello: "#4f8270", pico: "#3a3434", cera: "#e8e4dc", patas: "#c4545a", ojo: "#d9702a", barras: "#24262c", cola: "#7c8494", colaPunta: "#2a2c33" }, vuelo: { frec: 7, v: 14 } },
    gorrion: { L: 0.15, c: [0.025, 0.027, 0.042], inc: 22, cu: [0.01, 70], cab: 0.0125, pico: { l: 0.011, d: 0.6, w: 0.55, curva: 10, gancho: 0 }, cola: { l: 0.055, a: 0.012, n: 12, abre: 26 },
      pt: [0.02, 0.019, 0.015], peso: 0.03, env: 0.23, ala: { h: 0.2, u: 0.24, m: 0.15, s: 0.34, nP: 9, nS: 9, forma: "redonda" },
      col: { base: "#8a6444", ala: "#8a6040", prim: "#5a3e28", punta: "#3a2a1e", pecho: "#bfb2a0", cabeza: "#7e7f80", cuello: "#c9b8a0", pico: "#2e2826", patas: "#b08a6a", ojo: "#1a1414", barras: "#efe6d6", cola: "#5e4630", colaPunta: "#3a2a1e" }, vuelo: { frec: 14, v: 9 }, salta: true },
    aguila: { L: 0.85, c: [0.12, 0.13, 0.21], inc: 52, cu: [0.085, 68], cab: 0.05, pico: { l: 0.06, d: 0.55, w: 0.42, curva: 28, gancho: 0.4 }, cola: { l: 0.3, a: 0.07, n: 12, abre: 22 },
      pt: [0.12, 0.1, 0.065], peso: 4.5, env: 2.1, ala: { h: 0.18, u: 0.22, m: 0.15, s: 0.3, nP: 10, nS: 14, forma: "dedos" },
      col: { base: "#3e2818", ala: "#4a3020", prim: "#2a1e16", punta: "#16100c", pecho: "#3a2416", cabeza: "#a07a38", cuello: "#8a6030", pico: "#2a2420", cera: "#e8c04a", patas: "#e8c04a", ojo: "#a8702a", barras: "#5a3e28", cola: "#3a2818", colaPunta: "#1c140e" }, vuelo: { frec: 2.6, v: 14 }, garras: true, calzas: true },
    buho: { L: 0.6, c: [0.13, 0.13, 0.17], inc: 72, cu: [0.03, 85], cab: 0.075, pico: { l: 0.034, d: 0.75, w: 0.5, curva: 45, gancho: 0.4 }, cola: { l: 0.22, a: 0.06, n: 12, abre: 18 },
      pt: [0.07, 0.06, 0.05], peso: 2.5, env: 1.65, ala: { h: 0.2, u: 0.24, m: 0.15, s: 0.33, nP: 10, nS: 14, forma: "redonda" },
      col: { base: "#7a5a3a", ala: "#7a5a3c", prim: "#6a4e34", punta: "#3a2a1c", pecho: "#c4a070", cabeza: "#8a6a48", cuello: "#8a6a48", pico: "#2a2420", patas: "#c4a070", ojo: "#e87a1a", barras: "#2e2014", cola: "#6a4e34", colaPunta: "#3a2a1c" }, vuelo: { frec: 3, v: 8 }, buho: true, garras: true, calzas: true },
    loro: { L: 0.85, c: [0.065, 0.072, 0.11], inc: 58, cu: [0.035, 75], cab: 0.042, pico: { l: 0.055, d: 1.0, w: 0.55, curva: 95, gancho: 0.5, tipo: "loro" }, cola: { l: 0.45, a: 0.035, n: 12, abre: 10, forma: "cuna" },
      pt: [0.045, 0.03, 0.035], peso: 1.1, env: 1.0, ala: { h: 0.18, u: 0.22, m: 0.15, s: 0.22, nP: 10, nS: 10, forma: "punta" },
      col: { base: "#c8242a", ala: "#e8c030", prim: "#1e4aa8", punta: "#16307a", pecho: "#c8242a", cabeza: "#d02a2e", cuello: "#c8242a", pico: "#ece4d4", picoInf: "#2a2420", patas: "#4a4040", ojo: "#e8e0c8", barras: "#3a8a4a", cola: "#c8242a", colaPunta: "#3a6ac8" }, vuelo: { frec: 5, v: 12 } },
    pinguino: { L: 0.95, c: [0.15, 0.15, 0.3], inc: 84, cu: [0.07, 85], cab: 0.068, pico: { l: 0.12, d: 0.2, w: 0.18, curva: 14, gancho: 0 }, cola: { l: 0.06, a: 0.04, n: 8, abre: 30 },
      pt: [0.04, 0.025, 0.06], peso: 15, env: 0.72, ala: { h: 0.18, u: 0.32, m: 0.42, s: 0.1, nP: 0, nS: 0, forma: "aleta" },
      col: { base: "#15171c", ala: "#15171c", prim: "#15171c", punta: "#15171c", pecho: "#f1eee6", cabeza: "#101216", cuello: "#f0a030", pico: "#1e1e22", picoInf: "#e0702a", patas: "#2a2626", ojo: "#2a1a10", barras: "#15171c", cola: "#15171c", colaPunta: "#15171c" }, vuelo: null, pinguino: true },
    flamenco: { L: 1.3, c: [0.1, 0.12, 0.22], inc: 8, cu: [0.55, 70], cab: 0.032, pico: { l: 0.11, d: 0.42, w: 0.32, curva: 55, gancho: 0, tipo: "flamenco" }, cola: { l: 0.1, a: 0.04, n: 12, abre: 20 },
      pt: [0.32, 0.3, 0.07], peso: 3, env: 1.5, ala: { h: 0.18, u: 0.22, m: 0.15, s: 0.22, nP: 10, nS: 14, forma: "punta" },
      col: { base: "#f2a6a8", ala: "#e8606e", prim: "#16141a", punta: "#101014", pecho: "#f4b4b6", cabeza: "#f4b0b4", cuello: "#f4a8ae", pico: "#f0dcd4", punta_pico: "#16141a", patas: "#e4707e", ojo: "#e8d84a", barras: "#e05468", cola: "#f0a0a4", colaPunta: "#e8909a" }, vuelo: { frec: 3, v: 13 }, cuelloS: true },
    gaviota: { L: 0.6, c: [0.075, 0.08, 0.15], inc: 10, cu: [0.06, 58], cab: 0.034, pico: { l: 0.055, d: 0.32, w: 0.26, curva: 10, gancho: 0.18, tipo: "gaviota" }, cola: { l: 0.15, a: 0.05, n: 12, abre: 26 },
      pt: [0.075, 0.065, 0.05], peso: 1.0, env: 1.4, ala: { h: 0.18, u: 0.22, m: 0.15, s: 0.17, nP: 10, nS: 18, forma: "punta" },
      col: { base: "#f6f6f4", ala: "#a3aab4", prim: "#a3aab4", punta: "#141619", pecho: "#fafafa", cabeza: "#fafafa", cuello: "#fafafa", pico: "#e8c03a", patas: "#e8b0a0", ojo: "#e8d070", barras: "#a3aab4", cola: "#fafafa", colaPunta: "#f0f0f0" }, vuelo: { frec: 3.2, v: 11 } },
    gallina: { L: 0.45, c: [0.095, 0.11, 0.18], inc: 14, cu: [0.07, 72], cab: 0.034, pico: { l: 0.022, d: 0.55, w: 0.5, curva: 22, gancho: 0.1 }, cola: { l: 0.14, a: 0.04, n: 14, abre: 30, forma: "gallina" },
      pt: [0.085, 0.075, 0.06], peso: 2.2, env: 0.7, ala: { h: 0.2, u: 0.24, m: 0.15, s: 0.38, nP: 10, nS: 12, forma: "redonda" },
      col: { base: "#a85a24", ala: "#9a4e1e", prim: "#7a3e18", punta: "#4a2610", pecho: "#b4642a", cabeza: "#b06a30", cuello: "#c0782e", pico: "#e2b45a", patas: "#e2b45a", ojo: "#d9902a", barras: "#6a3a1a", cola: "#3a2418", colaPunta: "#1e1610" }, vuelo: { frec: 9, v: 5 }, cresta: 0.6 },
    gallo: { L: 0.62, c: [0.1, 0.12, 0.19], inc: 26, cu: [0.1, 72], cab: 0.037, pico: { l: 0.026, d: 0.55, w: 0.5, curva: 22, gancho: 0.1 }, cola: { l: 0.3, a: 0.05, n: 14, abre: 30, forma: "gallo" },
      pt: [0.1, 0.09, 0.07], peso: 3.5, env: 0.85, ala: { h: 0.2, u: 0.24, m: 0.15, s: 0.36, nP: 10, nS: 12, forma: "redonda" },
      col: { base: "#7a2a18", ala: "#8a3018", prim: "#3a1e14", punta: "#1a1210", pecho: "#1c1e22", cabeza: "#c8642a", cuello: "#e09a3a", pico: "#e2b45a", patas: "#e2b45a", ojo: "#d9902a", barras: "#1e3a3a", cola: "#14302a", colaPunta: "#0e1c1a" }, vuelo: { frec: 8, v: 5 }, cresta: 1 },
    pato: { L: 0.58, c: [0.1, 0.085, 0.19], inc: 6, cu: [0.075, 62], cab: 0.034, pico: { l: 0.055, d: 0.26, w: 0.5, curva: 0, gancho: 0, tipo: "pato" }, cola: { l: 0.09, a: 0.045, n: 14, abre: 28 },
      pt: [0.05, 0.04, 0.055], peso: 1.2, env: 0.9, ala: { h: 0.18, u: 0.22, m: 0.15, s: 0.2, nP: 10, nS: 12, forma: "punta" },
      col: { base: "#a8a6a0", ala: "#8a8478", prim: "#6e665a", punta: "#4a443c", pecho: "#6a3a28", cabeza: "#1d5a3a", cuello: "#1d5a3a", pico: "#d8c040", patas: "#f0902a", ojo: "#2a1a10", barras: "#2a4aa8", cola: "#3a3632", colaPunta: "#f0eee8" }, vuelo: { frec: 6, v: 15 }, pato: true },
  };
  const e0 = E[sp] || E.paloma;
  const col = Object.assign({}, e0.col); if (op.color) col.base = op.color;
  const T = (c) => F.tono(K, c);
  const V3 = (x, y, z) => new T3.Vector3(x, y, z);
  // ---------------------------------------------------------------- articulaciones en reposo
  const [cx, cy, cz] = e0.c, inc = e0.inc * G;
  const ejeC = V3(0, Math.sin(inc), Math.cos(inc));         // eje del cuerpo (hacia la cabeza)
  const upC = V3(0, Math.cos(inc), -Math.sin(inc));
  const Lp = e0.pt;                                                    // tibia, tarso, dedo
  const femur = Math.max(cy * 0.55, Lp[0] * 0.45);
  const fr = [femur, Lp[0], Lp[1], Lp[2]], ang = [38, -42, 6, 86];
  const altoPata = fr.reduce((s, f, i) => s + f * Math.cos(ang[i] * G), 0);
  const yH = altoPata + Lp[2] * 0.06;                                   // cadera
  const C0 = V3(0, yH + cy * 0.2, 0).addScaledVector(ejeC, cz * 0.25);
  const xH = cx * 0.45;
  const patasJ = {};
  for (const [n, l] of [["TI", 1], ["TD", -1]]) {
    const J = [V3(l * xH, yH, -cz * 0.05 * Math.cos(inc))];
    for (let i = 0; i < 4; i++) { const a = ang[i] * G; J.push(J[i].clone().add(V3(0, -Math.cos(a), Math.sin(a)).multiplyScalar(fr[i]))); }
    const dz = -J[4].z + Lp[2] * 0.4; J.forEach((j) => { j.z += dz; });
    patasJ[n] = J;
  }
  const C = C0.clone().setZ(C0.z + patasJ.TI[0].z - (-cz * 0.05 * Math.cos(inc)));
  const pelvisP = C.clone().addScaledVector(ejeC, -cz * 0.35);
  const toraxP = C.clone().addScaledVector(ejeC, cz * 0.35);
  // cuello: desde el frente superior del cuerpo (en S el del flamenco)
  const N0 = C.clone().addScaledVector(ejeC, cz * 0.7).addScaledVector(upC, cy * 0.45);
  const nc = e0.cuelloS ? 6 : 3, cuelloJ = [N0];
  for (let i = 0; i < nc; i++) {
    let a = e0.cu[1] * G;
    if (e0.cuelloS) a = [45, 78, 100, 100, 75, 35][i] * G;
    cuelloJ.push(cuelloJ[i].clone().add(V3(0, Math.sin(a), Math.cos(a)).multiplyScalar(e0.cu[0] / nc)));
  }
  const Hj = cuelloJ[nc].clone();
  const cab = e0.cab;
  const HC = Hj.clone().add(V3(0, cab * 0.5, cab * (e0.pinguino ? 0.3 : 0.45)));      // centro de la cabeza
  const ez = V3(0, -0.1, 1).normalize(), ey = V3(0, 1, 0.1).normalize();
  const enCab = (x, y, z) => HC.clone().add(V3(x, y, z).multiplyScalar(cab));
  const colaP = C.clone().addScaledVector(ejeC, -cz * 0.95).addScaledVector(upC, cy * 0.15);
  // ---------------------------------------------------------------- huesos
  const huesos = {}, lista = [];
  const hueso = (n, pos, padre) => { const b = new T3.Bone(); b.name = n; b.userData.rest = pos.clone(); if (padre) { b.position.copy(pos).sub(huesos[padre].userData.rest); huesos[padre].add(b); } else b.position.copy(pos); huesos[n] = b; lista.push(b); return b; };
  hueso("pelvis", pelvisP, null); hueso("torax", toraxP, "pelvis");
  for (let i = 0; i < nc; i++) hueso("cuello" + i, cuelloJ[i], i ? "cuello" + (i - 1) : "torax");
  hueso("cabeza", Hj, "cuello" + (nc - 1));
  const pb = enCab(0, -0.12, 0.86);                      // base del pico (comisura)
  hueso("mandibula", pb, "cabeza");
  hueso("cola0", colaP, "pelvis");
  const NP = ["femur", "tibia", "tarso", "dedos"];
  for (const n of ["TI", "TD"]) patasJ[n].slice(0, 4).forEach((j, i) => hueso(NP[i] + n, j, i ? NP[i - 1] + n : "pelvis"));
  // ala en reposo = ABIERTA en el plano del cuerpo (envergadura en x, cuerda hacia −ejeC, normal upC)
  const al = e0.ala, env = e0.env, xS = cx * (e0.pinguino ? 0.85 : 0.78), S = env / 2 - xS;
  const Lh = S * al.h, Lu = S * al.u, Lm = S * al.m, Sec = S * al.s;
  const hombroP = {}, codoP = {}, munecaP = {}, puntaP = {};
  for (const [n, l] of [["I", 1], ["D", -1]]) {
    const x = V3(l, 0, 0);
    hombroP[n] = C.clone().addScaledVector(ejeC, cz * 0.42).addScaledVector(upC, cy * 0.5).addScaledVector(x, xS);
    codoP[n] = hombroP[n].clone().addScaledVector(x, Lh).addScaledVector(ejeC, -Lh * 0.12);
    munecaP[n] = codoP[n].clone().addScaledVector(x, Lu).addScaledVector(ejeC, Lu * 0.06);
    puntaP[n] = munecaP[n].clone().addScaledVector(x, Lm).addScaledVector(ejeC, -Lm * 0.05);
    hueso("hombro" + n, hombroP[n], "torax"); hueso("codo" + n, codoP[n], "hombro" + n); hueso("muneca" + n, munecaP[n], "codo" + n);
  }
  // ---------------------------------------------------------------- volúmenes
  const P = [], add = (p) => { P.push(p); return p; };
  const det = (op.detalle === "bajo" ? 1.8 : 1) / Math.max(0.5, K.tema.detalle || 1);
  const h = Math.max(e0.L / 150, 0.0011) * det;
  // lámina con grosor (coberteras, aleta del pingüino, cresta): línea media [{p, c, t}], n = dirección delgada
  const lamina = (pts, n, o) => {
    const nn = n.clone().normalize();
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], ax = b.p.clone().sub(a.p);
      if (ax.lengthSq() < 1e-12) continue;
      const ch = ax.clone().cross(nn).normalize();
      const c1 = Math.max(a.c, h), c2 = Math.max(b.c, h), tt = Math.max((a.t + b.t) / 2, h * 0.9);
      const ms = F.clamp(tt / ((c1 + c2) / 2), 0.05, 1), kMax = ms * Math.min(c1, c2) * 0.7;
      add(F.cono(a.p.toArray(), b.p.toArray(), c1, c2, { k: Math.min(i === 0 ? o.k0 : (o.k || h * 0.6), kMax), esc: [ms, 1], arriba: ch.toArray(), zona: o.zona, hueso: typeof o.hueso === "function" ? o.hueso(i) : o.hueso }));
    }
  };
  const cl0 = e0.cola;
  const kC = cy * 0.45, oE = (o) => Object.assign({ eje: ejeC.toArray(), arriba: upC.toArray() }, o);
  // cuerpo: tórax (pecho alto y lleno), abdomen y rabadilla
  const fx = e0.pinguino ? 1 : 0.86;
  add(F.elipsoide(C, [cx * fx, cy, cz], oE({ k: kC, zona: "cuerpo", hueso: [["pelvis", 0.5], ["torax", 0.5]] })));
  const fp = e0.pinguino ? 0.72 : 1;
  add(F.elipsoide(C.clone().addScaledVector(ejeC, cz * 0.38).addScaledVector(upC, -cy * 0.12), [cx * 0.95 * fx * fp, cy * 0.9, cz * 0.6], oE({ k: kC, zona: "pecho", hueso: "torax" })));
  add(F.elipsoide(C.clone().addScaledVector(ejeC, -cz * 0.5).addScaledVector(upC, -cy * 0.05), [cx * 0.75 * fx, cy * 0.72, cz * 0.55], oE({ k: kC, zona: "vientre", hueso: "pelvis" })));
  // coberteras de la cola: cuña aplanada de la rabadilla a la base de las rectrices (las tapa)
  add(F.cono(C.clone().addScaledVector(ejeC, -cz * 0.55).addScaledVector(upC, cy * 0.25).toArray(), colaP.clone().addScaledVector(ejeC, -e0.cola.l * 0.22).toArray(), cy * 0.5, Math.max(e0.cola.a * 0.9, h * 2),
    { k: kC * 0.6, esc: [1.4, 0.42], arriba: upC.toArray(), zona: "rabadilla", hueso: [["cola0", 0.6], ["pelvis", 0.4]] }));
  // cuello y cabeza
  const rN0 = e0.pinguino ? cx * 0.55 : e0.cuelloS ? cab * 0.75 : Math.max(cab * 0.78, cx * 0.5), rN1 = cab * (e0.cuelloS ? 0.42 : e0.pinguino ? 0.85 : 0.68);
  for (let i = 0; i < nc; i++) add(F.cono(cuelloJ[i].toArray(), cuelloJ[i + 1].toArray(), F.mix(rN0, rN1, Math.pow(i / nc, 0.6)), F.mix(rN0, rN1, Math.pow((i + 1) / nc, 0.6)), { k: i === 0 ? kC : cab * 0.25, zona: "cuello", hueso: "cuello" + i }));
  const rc = e0.buho ? [1.12, 0.95, 0.85] : e0.pinguino ? [0.8, 0.85, 1.15] : sp === "loro" ? [0.92, 1.0, 1.08] : [0.88, 0.92, 1.08];
  add(F.elipsoide(HC, [cab * rc[0], cab * rc[1], cab * rc[2]], { k: cab * 0.4, zona: "cabeza", hueso: "cabeza" }));
  if (!e0.buho && !e0.pinguino) add(F.elipsoide(enCab(0, -0.25, 0.45), [cab * 0.62, cab * 0.55, cab * 0.6], { k: cab * 0.35, zona: "cabeza", hueso: "cabeza" }));
  if (e0.buho) {      // disco facial y penachos
    add(F.elipsoide(enCab(0, -0.08, 0.62), [cab * 1.0, cab * 0.88, cab * 0.32], { k: cab * 0.3, zona: "disco", hueso: "cabeza" }));
    for (const l of [1, -1]) add(F.cono(enCab(l * 0.5, 0.62, 0.25).toArray(), enCab(l * 0.78, 1.35, 0.05).toArray(), cab * 0.22, cab * 0.05, { k: cab * 0.15, zona: "penacho", hueso: "cabeza", esc: [0.45, 1], arriba: [0, 0, 1] }));
  }
  // pico: mandíbula superior (culmen con curva y gancho) e inferior (hueso mandibula, abre)
  const pk = e0.pico, pl = pk.l, pd = pk.d * pl, pw = pk.w * pl;
  const dirP = V3(0, -Math.sin(10 * G), Math.cos(10 * G));
  const curvaP = (s, curva, gancho) => {     // centro del pico a la fracción s (0 base … 1 punta)
    if (pk.tipo === "flamenco") { const a = (s < 0.45 ? 0 : (s - 0.45) / 0.55) * curva * G; const b = Math.min(s, 0.45), r = Math.max(0, s - 0.45); return pb.clone().addScaledVector(dirP, b * pl).add(V3(0, -Math.sin(a / 2) * r * pl, Math.cos(a / 2) * r * pl)); }
    const a = curva * G * s * s, x = pl * s;
    return pb.clone().addScaledVector(dirP, x * Math.cos(a * 0.6)).add(V3(0, -x * Math.sin(a * 0.6) - gancho * pl * Math.pow(s, 4) * 0.6, 0));
  };
  const NPi = 7;
  for (let j = 0; j < NPi; j++) {          // superior
    const s0 = j / NPi, s1 = (j + 1) / NPi;
    const r = (s) => pd * 0.5 * (pk.tipo === "pato" ? 0.75 - 0.25 * s : pk.tipo === "loro" ? Math.pow(1 - s, 0.6) : Math.pow(1 - s * 0.92, 1.1));
    const wr = (s) => (pk.tipo === "pato" ? pw / pd * (1 + 0.3 * s) : pw / pd);
    const a = curvaP(s0, pk.curva, pk.gancho).add(V3(0, pd * 0.18, 0)), b = curvaP(s1, pk.curva, pk.gancho).add(V3(0, pd * 0.18 * (1 - s1 * 0.6), 0));
    add(F.cono(a.toArray(), b.toArray(), Math.max(r(s0), h * 0.9), Math.max(r(s1), h * 0.7), { k: j === 0 ? cab * 0.3 : h * 0.6, esc: [F.clamp((wr(s0) + wr(s1)) / 2, 0.4, 2.2), 1], zona: s1 > 0.8 && pk.tipo === "flamenco" ? "puntaPico" : "pico", hueso: "cabeza" }));
  }
  const curvaInf = pk.tipo === "loro" ? 0 : pk.tipo === "flamenco" ? pk.curva : pk.curva * 0.7, lInf = pk.tipo === "loro" ? 0.55 : 0.94;
  for (let j = 0; j < 5; j++) {            // inferior
    const s0 = j / 5 * lInf, s1 = (j + 1) / 5 * lInf;
    const r = (s) => pd * (pk.tipo === "loro" ? 0.42 : 0.3) * (pk.tipo === "pato" ? 0.7 : Math.pow(1 - s * 0.9, 1));
    const a = curvaP(s0, curvaInf, 0).add(V3(0, -pd * 0.16, -pd * 0.05)), b = curvaP(s1, curvaInf, 0).add(V3(0, -pd * 0.16 * (1 - s1 * 0.5), 0));
    add(F.cono(a.toArray(), b.toArray(), Math.max(r(s0), h * 0.8), Math.max(r(s1), h * 0.6), { k: j === 0 ? cab * 0.25 : h * 0.6, esc: [F.clamp(pw / pd * (pk.tipo === "pato" ? 1.2 : 1), 0.4, 2.2), 1], zona: s1 > 0.8 && pk.tipo === "flamenco" ? "puntaPico" : "picoInf", hueso: "mandibula" }));
  }
  if (e0.cresta) {         // cresta aserrada y barbillas
    const nCr = 5, pts = [];
    for (let j = 0; j < nCr; j++) {
      const u = j / (nCr - 1), base = enCab(0, 0.72 - 0.1 * Math.abs(u - 0.4), 0.75 - u * 1.25), alto = cab * e0.cresta * (0.55 + 0.35 * Math.sin(Math.PI * (0.15 + u * 0.75)));
      add(F.cono(base.toArray(), base.clone().add(V3(0, alto, -cab * 0.08)).toArray(), cab * 0.2 * e0.cresta + h, cab * 0.07 * e0.cresta + h * 0.5, { k: cab * 0.12, esc: [0.38, 1], arriba: [0, 0, 1], zona: "cresta", hueso: "cabeza" }));
      pts.push(base);
    }
    for (const l of [1, -1]) add(F.elipsoide(enCab(l * 0.14, -0.95, 0.7), [cab * 0.1, cab * 0.32 * e0.cresta + h, cab * 0.18], { k: cab * 0.12, zona: "cresta", hueso: "cabeza" }));
    for (const l of [1, -1]) add(F.elipsoide(enCab(l * 0.6, -0.35, 0.2), [cab * 0.08, cab * 0.16, cab * 0.12], { k: cab * 0.1, zona: "oreja", hueso: "cabeza" }));
  }
  if (sp === "pato") add(F.elipsoide(enCab(0, -0.2, 0.2), [cab * 0.75, cab * 0.7, cab * 0.85], { k: cab * 0.3, zona: "cabeza", hueso: "cabeza" }));
  // muslos emplumados (calzas en rapaces)
  for (const n of ["TI", "TD"]) { const J = patasJ[n]; add(F.cono(J[0].toArray(), J[1].clone().lerp(J[2], e0.calzas ? 0.75 : 0.3).toArray(), cx * 0.4, cx * (e0.calzas ? 0.22 : 0.17), { k: cx * 0.3, zona: e0.buho ? "pecho" : "muslo", hueso: [["femur" + n, 0.5], ["pelvis", 0.5]] })); }
  if (e0.calzas) for (const n of ["TI", "TD"]) { const J = patasJ[n]; add(F.cono(J[1].clone().lerp(J[2], 0.4).toArray(), J[2].clone().lerp(J[3], e0.buho ? 0.85 : 0.35).toArray(), cx * 0.2, cx * 0.11, { k: cx * 0.08, zona: e0.buho ? "pecho" : "muslo", hueso: "tibia" + n })); }
  // ala: coberteras (brazo, antebrazo y mano) como lámina con grosor que nace del hombro; el pingüino: aleta rígida
  const nAla = upC.clone();
  for (const [n, l] of [["I", 1], ["D", -1]]) {
    const atras = ejeC.clone().negate();
    const cwH = e0.pinguino ? S * 0.32 : Sec * 0.72, cwU = e0.pinguino ? S * 0.3 : Sec * 0.58, cwM = e0.pinguino ? S * 0.22 : Sec * 0.42;
    const tR = e0.pinguino ? 0.18 : 0.26;
    const borde = (p, cw, f) => p.clone().addScaledVector(atras, cw * 0.5 * f);
    const pts = [
      { p: borde(hombroP[n].clone().addScaledVector(V3(l, 0, 0), -xS * 0.55), cwH * 0.9, 0.8), c: cwH * 0.45, t: cwH * tR * 0.5 },
      { p: borde(hombroP[n], cwH, 0.85), c: cwH * 0.5, t: cwH * tR * 0.45 },
      { p: borde(codoP[n], cwU, 0.85), c: cwU * 0.5, t: cwU * tR * 0.4 },
      { p: borde(munecaP[n], cwM, 0.85), c: cwM * 0.5, t: cwM * tR * 0.38 },
      { p: borde(puntaP[n], cwM * 0.5, 0.8), c: cwM * (e0.pinguino ? 0.22 : 0.26), t: cwM * tR * 0.3 },
    ];
    const hs = ["hombro" + n, "hombro" + n, "codo" + n, "muneca" + n];
    lamina(pts, nAla, { k0: cy * 0.35, k: h * 0.8, zona: "ala", hueso: (i) => (i === 0 ? [["torax", 1]] : [[hs[i], 1]]) });
    // filete del hombro: funde la raíz del ala con el pecho y el lomo
    add(F.elipsoide(hombroP[n].clone().addScaledVector(atras, cwH * 0.3).addScaledVector(V3(l, 0, 0), -xS * 0.2), [cx * 0.32, cy * 0.26, cwH * 0.42], oE({ k: cy * 0.3, zona: "ala", hueso: [["hombro" + n, 0.15], ["torax", 0.85]] })));
  }
  // ala plegada: escudo liso sobre el costado (del hombro a la rabadilla) que forma el ala cerrada; al plegar, las
  // coberteras del esqueleto del ala quedan dentro de él y solo asoman las primarias sobre la cola, como en el ave real
  if (!e0.pinguino) for (const l of [1, -1]) {
    const X = V3(l, 0, 0), c0 = C.clone().addScaledVector(upC, cy * 0.22).addScaledVector(X, cx * fx * 0.6).addScaledVector(ejeC, cz * 0.05);
    add(F.elipsoide(c0, [cx * 0.47, cy * 0.68, cz * 0.98], oE({ k: cy * 0.35, zona: "alaP", hueso: [["torax", 0.6], ["pelvis", 0.4]] })));
    const t0 = C.clone().addScaledVector(upC, cy * 0.35).addScaledVector(X, cx * fx * 0.5).addScaledVector(ejeC, -cz * 0.6);
    const t1 = colaP.clone().addScaledVector(upC, cy * 0.12).addScaledVector(X, Math.max(cl0.a * 0.9, cx * 0.25)).addScaledVector(ejeC, -cz * 0.25);
    add(F.cono(t0.toArray(), t1.toArray(), cy * 0.38, cy * 0.14, { k: cy * 0.25, esc: [0.55, 1], arriba: upC.toArray(), zona: "alaP", hueso: [["pelvis", 0.7], ["cola0", 0.3]] }));
  }
  // ---------------------------------------------------------------- malla del cuerpo
  const nomH = new Map(lista.map((b, i) => [b.name, i]));
  const c = {}; for (const kk in col) c[kk] = T(col[kk]);
  const pint = (i) => {
    let o = c.base.clone();
    const n = V3(i.nx, i.ny, i.nz), abajo = n.dot(upC);
    const z = i.zona;
    if (z === "pecho" || z === "vientre" || z === "cuerpo") o.lerp(c.pecho, F.suave(0.05, -0.55, abajo) * 0.95 + (z === "pecho" ? 0.25 : 0));
    if (z === "muslo") o.copy(c.pecho).lerp(c.base, 0.4);
    if (z === "cuello") o.copy(c.cuello);
    if (z === "cabeza" || z === "disco" || z === "penacho") o.copy(c.cabeza);
    if (z === "disco") o.lerp(c.pecho, 0.55);
    if (z === "pico") o.copy(c.pico);
    if (z === "picoInf") o.copy(c.picoInf || c.pico);
    if (z === "puntaPico") o.copy(c.punta_pico || c.pico);
    if (z === "cresta") o.copy(T("#d4261e"));
    if (z === "oreja") o.copy(T(sp === "gallina" ? "#e8d8c0" : "#d4261e"));
    if (z === "ala") o.copy(c.ala).lerp(c.base, F.suave(0.9, 0.2, abajo) * 0.2);
    if (z === "rabadilla") o.copy(c.cola).lerp(c.base, 0.35);
    if (z === "alaP") {      // ala cerrada: coberteras con filas de bordes de pluma y punta más oscura hacia atrás
      const d = (C.clone().addScaledVector(ejeC, cz * 0.6).sub(V3(i.x, i.y, i.z))).dot(ejeC) / (cz * 2.2);
      o.copy(c.ala).lerp(c.prim, F.suave(0.45, 0.95, d) * 0.7);
      const fila = Math.abs(F.fract(d * 7 + 0.15 * Math.sin(i.y / cy * 6)) - 0.5);
      o.multiplyScalar(1 - 0.12 * F.suave(0.38, 0.5, fila));
      if (sp === "paloma") { const b1 = Math.max(F.suave(0.045, 0.025, Math.abs(d - 0.44)), F.suave(0.045, 0.025, Math.abs(d - 0.58))) * F.suave(0.7, 0.3, abajo); o.lerp(c.barras, b1); }
      if (sp === "loro") o.lerp(c.barras, F.suave(0.35, 0.55, d) * 0.85);
      if (sp === "pato") o.lerp(c.barras, F.suave(0.05, 0.03, Math.abs(d - 0.66)) * F.suave(0.2, -0.2, abajo));
      if (sp === "gaviota" && d > 0.82) o.lerp(c.punta, F.suave(0.82, 0.95, d));
      if (abajo < -0.4) o.lerp(c.pecho, F.suave(-0.4, -0.8, abajo));
    }
    // detalles por especie
    if (sp === "paloma") {
      if (z === "cuello") o.lerp(T("#7a5a8a"), 0.4 * (0.5 + 0.5 * F.ruido3(i.x * 120, i.y * 120, i.z * 120, 2)));
      if (z === "ala") { const lp = i.y - hombroP.I.y; void lp; }
      if (z === "pico" && i.y > pb.y + pd * 0.15 && Math.abs(i.z - pb.z) < pl * 0.35) o.copy(c.cera);
    }
    if (sp === "loro") {
      if (z === "cabeza" && Math.abs(i.x) > cab * 0.35 && i.nz > -0.1 && i.y < HC.y + cab * 0.35) o.lerp(T("#f2ece2"), 0.92);
      if (z === "ala") o.lerp(c.barras, F.suave(0.0, 0.5, (Math.abs(i.x) - S * 0.35) / S) * 0.8);
    }
    if (sp === "gorrion") { if (z === "cuello" && i.nz > 0.2) o.lerp(T("#1a1614"), 0.85); if (z === "cabeza" && Math.abs(i.x) > cab * 0.55) o.lerp(T("#7a4a28"), 0.7); if (z === "ala") o.lerp(T("#3a2616"), F.suave(0.4, 0.8, F.ruido3(i.x * 300, i.y * 300, i.z * 300, 3)) * 0.6); }
    if (sp === "aguila") { if (z === "cabeza" || z === "cuello") o.lerp(T("#c89a48"), F.suave(0.0, 0.7, i.ny) * 0.7); if (z === "pico" && i.z < pb.z + pl * 0.3) o.copy(c.cera); }
    if (e0.buho) {
      const r = F.ruido3(i.x * 160, i.y * 160, i.z * 160, 3);
      if (z === "pecho" || z === "cuerpo" || z === "vientre") o.lerp(c.barras, F.suave(0.2, 0.45, r) * 0.7);
      if (z === "disco") { const rr = Math.hypot(i.x, i.y - HC.y); o.lerp(T("#2a1c10"), F.suave(cab * 0.85, cab * 1.0, rr) * 0.8); }
      if (z === "ala" || z === "cabeza") o.lerp(c.barras, F.suave(0.25, 0.5, r) * 0.6);
    }
    if (e0.pinguino && z !== "pico" && z !== "picoInf") {
      o.copy(c.base); const fr2 = F.suave(0.05, 0.4, i.nz) * (1 - F.suave(0.3, 0.85, i.ny));
      if (z !== "cabeza" && z !== "ala") o.lerp(c.pecho, fr2);
      if (z === "ala" && abajo < -0.2) o.lerp(c.pecho, 0.85);
      if (z === "cuello" || z === "pecho") o.lerp(c.cuello, F.suave(0.2, 0.6, i.nz) * F.suave(C.y + cy * 0.2, C.y + cy * 0.9, i.y) * 0.7);
      if (z === "cabeza") { const q = Math.hypot((i.z - (HC.z - cab * 0.45)) / (cab * 0.38), (i.y - (HC.y - cab * 0.15)) / (cab * 0.3)); o.lerp(c.cuello, F.suave(1.0, 0.75, q) * F.suave(cab * 0.4, cab * 0.6, Math.abs(i.x))); }
    }
    if (sp === "gaviota" && z === "ala") o.copy(c.ala);
    if (sp === "pato") { if (z === "cuello" && i.y < cuelloJ[1].y && i.y > cuelloJ[1].y - cab * 0.35) o.copy(T("#f4f2ec")); if (z === "pecho" && abajo > -0.3) o.copy(c.pecho); if (z === "ala") o.copy(T("#8a8072")); }
    if (sp === "gallo") { if (z === "cuello" || (z === "cuerpo" && abajo > 0.4)) o.lerp(T("#e0902a"), z === "cuello" ? 0.6 : 0.4); }
    if (sp === "flamenco" && z === "ala") o.copy(c.ala);
    const r = 1 + 0.05 * F.ruido3(i.x * 300 / e0.L, i.y * 300 / e0.L, i.z * 300 / e0.L, 4);
    return { c: [o.r * r, o.g * r, o.b * r], m: 0 };
  };
  const claveG = "ave2|" + sp + "|" + (op.color || "") + "|" + h + "|" + (K.tema.nombre || "");
  let geo = F._cacheGeo.get(claveG);
  if (!geo) { geo = F.mallar(P, h, { huesos: nomH, pintar: pint }); F._cacheGeo.set(claveG, geo); }
  const mat = F.material(K, { rol: "pelo", sheen: 0.45 });
  const malla = new T3.SkinnedMesh(geo, mat); malla.castShadow = true; malla.receiveShadow = true; malla.frustumCulled = false;
  const arm = new T3.Group(); arm.add(huesos.pelvis); arm.add(malla); arm.updateMatrixWorld(true);
  const esq = new T3.Skeleton(lista); malla.bind(esq);
  // ---------------------------------------------------------------- plumas: lámina arqueada de largo 1 en +x, ancho 1 en z
  const matPl = K.mat("pelo", "#ffffff", Object.assign({ vertexColors: true, side: T3.DoubleSide }, K.tema.plano ? {} : { sheen: 0.35, sheenRoughness: 0.5, sheenColor: "#8a8a8a", roughness: 0.6 }));
  const plumaGeo = (cBase, cPunta, o) => {
    o = o || {};
    const nu = 10, nv = 4, pos = [], cl = [], idx = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv - 0.5;
      let w = (0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, u * 1.6 + 0.2))) * (u > 0.72 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.72) / 0.28, 2))) : 1);
      if (o.estrecha) w *= 1 - o.estrecha * F.suave(0.55, 0.8, u);
      const x = u, zz = v * w + (o.asim || 0) * v * w * 0.3;
      const y = 0.07 * (1 - 4 * v * v) * w + (o.arco ? o.arco * Math.sin(Math.PI * u * 0.85) : 0) - (o.caida || 0) * u * u;
      pos.push(x, y, zz);
      const k = F.suave(o.desde === undefined ? 0.45 : o.desde, 1, u);
      const cc = cBase.clone().lerp(cPunta, k).multiplyScalar(Math.abs(v) < 0.06 ? 1.12 : 1);
      cl.push(cc.r, cc.g, cc.b);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T3.Float32BufferAttribute(cl, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  // grupos de plumas: cada pluma tiene base (en el hueso), ángulo abierto y plegado (en el plano del ala, desde «atrás»
  // hacia «afuera»), largo, ancho y capa; se colocan por cuadro con instancias (3 llamadas por ala)
  const grupos = [];
  const mI = new T3.Matrix4(), qI = new T3.Quaternion(), vS = new T3.Vector3(), vP = new T3.Vector3();
  const grupoPlumas = (huesoN, geoP, plumas, marco) => {
    const im = new T3.InstancedMesh(geoP, matPl, plumas.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    huesos[huesoN].add(im); const g = { im, plumas, marco, hueso: huesoN }; grupos.push(g); return g;
  };
  // pose de un grupo: u = apertura (0 plegado … 1 abierto), ext = abanico extra (cola)
  const colocar = (g, u, ext) => {
    const { a, b, nrm } = g.marco;        // a «afuera», b «atrás», nrm normal (en el marco del hueso)
    g.plumas.forEach((p, k) => {
      const th = F.mix(p.th0, p.th1, u) + (ext || 0) * (p.thE || 0);
      const d = b.clone().multiplyScalar(Math.cos(th * G)).addScaledVector(a, Math.sin(th * G)).normalize();
      const dd = d.clone().addScaledVector(nrm, -Math.sin((p.caida || 0) * G)).normalize();
      const lado = dd.clone().cross(nrm).normalize(), nn = lado.clone().cross(dd).normalize();
      mI.makeBasis(dd, nn, lado);
      qI.setFromRotationMatrix(mI);
      vP.copy(p.base).addScaledVector(nrm, p.capa * F.mix(p.capaP || 1, 1, u));
      vS.set(p.largo, p.ancho, p.ancho);
      mI.compose(vP, qI, vS);
      g.im.setMatrixAt(k, mI);
    });
    g.im.instanceMatrix.needsUpdate = true;
  };
  const plumasAla = {};
  if (!e0.pinguino) for (const [n, l] of [["I", 1], ["D", -1]]) {
    const a = V3(l, 0, 0), b = ejeC.clone().negate(), nrm = upC.clone(), marco = { a, b, nrm };
    const rel = (p, hN) => p.clone().sub(huesos[hN].userData.rest);
    const capa = Math.max(h * 0.25, Sec * 0.012);
    const gC = plumaGeo(c.ala.clone().lerp(c.prim, 0.5), c.prim.clone().lerp(c.punta, 0.35), { desde: 0.4 });
    const gP = plumaGeo(c.prim, c.punta, { desde: sp === "gaviota" ? 0.55 : 0.35, estrecha: al.forma === "dedos" ? 0.45 : 0, asim: 0.6 });
    const gT = plumaGeo(c.ala, c.ala.clone().lerp(c.barras, sp === "paloma" ? 0.0 : 0.3), { desde: 0.5 });
    // secundarias: a lo largo del antebrazo, apuntan atrás; plegadas, hacia el codo
    const sec = [];
    for (let k = 0; k < al.nS; k++) {
      const s = (k + 0.5) / al.nS, base = codoP[n].clone().lerp(munecaP[n], s).addScaledVector(b, Sec * 0.12).addScaledVector(nrm, -Sec * 0.04);
      sec.push({ base: rel(base, "codo" + n), th0: -86 + s * 5, th1: 4 + 6 * s, largo: Sec * (0.95 + 0.08 * Math.sin(Math.PI * s)) * (sp === "paloma" ? 1 : 1), ancho: Sec * 0.3, capa: -capa * (al.nS - k) * 0.6, capaP: 1.6 });
    }
    // terciarias: sobre el brazo, más cortas
    const ter = [];
    for (let k = 0; k < 4; k++) {
      const s = 0.25 + 0.6 * k / 3, base = hombroP[n].clone().lerp(codoP[n], s).addScaledVector(b, Sec * 0.15).addScaledVector(nrm, -Sec * 0.03);
      ter.push({ base: rel(base, "hombro" + n), th0: 76 - 4 * k, th1: -2 - 4 * k, largo: Sec * (0.85 - 0.08 * (3 - k)), ancho: Sec * 0.32, capa: capa * (4 - k) * 0.5 });
    }
    // primarias: en la mano, en abanico de atrás a afuera; plegadas, a lo largo de la mano
    const pri = [];
    const Pmax = (S - (Lh + Lu + Lm)) / Math.cos(10 * G) + Lm * 0.2;
    for (let k = 0; k < al.nP; k++) {
      const s = k / (al.nP - 1);
      const base = munecaP[n].clone().lerp(puntaP[n], 0.15 + 0.85 * s).addScaledVector(b, Sec * 0.08).addScaledVector(nrm, -Sec * 0.03);
      let largo, th1;
      if (al.forma === "redonda") { largo = F.mix(Sec * 1.05, Pmax, Math.sin(Math.PI * 0.5 * Math.min(1, s * 1.35))) * (1 - 0.12 * F.suave(0.75, 1, s)); th1 = F.mix(14, 80, Math.pow(s, 0.9)); }
      else if (al.forma === "dedos") { largo = F.mix(Sec * 1.0, Pmax, Math.min(1, s * 1.5)) * (1 - 0.18 * F.suave(0.7, 1, s)); th1 = F.mix(16, 88, Math.pow(s, 0.8)); }
      else { largo = F.mix(Sec * 1.05, Pmax, Math.pow(s, 0.7)) * (1 - 0.04 * F.suave(0.85, 1, s)); th1 = F.mix(14, 82, Math.pow(s, 1.3)); }
      pri.push({ base: rel(base, "muneca" + n), th0: 84 + s * 4, th1, largo, ancho: largo * (al.forma === "dedos" ? 0.2 : al.forma === "redonda" ? 0.24 : 0.19), capa: -capa * k * 0.7, thE: 0 });
    }
    plumasAla[n] = [grupoPlumas("codo" + n, gC, sec, marco), grupoPlumas("hombro" + n, gT, ter, marco), grupoPlumas("muneca" + n, gP, pri, marco)];
  }
  // cola: rectrices en abanico desde la base, bajo las coberteras
  const cl = e0.cola, colaGrupos = [];
  {
    const tilt = -(e0.inc * 0.55 + (cl.forma === "gallina" ? -62 : cl.forma === "gallo" ? -50 : 0)) * G;
    const b = ejeC.clone().negate().applyAxisAngle(V3(1, 0, 0), tilt), nrm = upC.clone().applyAxisAngle(V3(1, 0, 0), tilt), a = V3(1, 0, 0);
    const vertical = cl.forma === "gallina" || cl.forma === "gallo";
    const marco = vertical ? { a: nrm.clone(), b, nrm: V3(1, 0, 0) } : { a, b, nrm };
    const gR = plumaGeo(c.cola, c.colaPunta, { desde: sp === "pato" ? 0.8 : 0.5 });
    const rect = [];
    for (let k = 0; k < cl.n; k++) {
      const s = k / (cl.n - 1) - 0.5, ax = Math.abs(s) * 2;
      const largo = cl.l * (cl.forma === "cuna" ? 1 - 0.55 * ax : cl.forma === "gallina" ? 1 - 0.25 * ax : 1 - 0.08 * ax * ax);
      rect.push({ base: colaP.clone().addScaledVector(vertical ? nrm : a, s * cl.a * 1.6).addScaledVector(b, -cl.l * 0.08).sub(colaP), th0: s * cl.abre * 0.45, th1: s * cl.abre * 0.45, thE: s * cl.abre * 1.2, largo, ancho: cl.l * (cl.forma === "cuna" ? 0.12 : 0.2) * (e0.pinguino ? 1.3 : 1), capa: -Math.abs(s) * cl.l * 0.03 + (k % 2) * cl.l * 0.004, caida: cl.forma === "gallo" ? 0 : 0 });
    }
    colaGrupos.push(grupoPlumas("cola0", gR, rect, marco));
    if (cl.forma === "gallo") {      // hoces: plumas largas arqueadas, verde negruzco irisado
      const gH = plumaGeo(T("#183a30"), T("#0c1a18"), { arco: 0.35, caida: 0.55, desde: 0.3 });
      const hoz = [];
      for (let k = 0; k < 6; k++) { const s = k / 5 - 0.5; hoz.push({ base: colaP.clone().addScaledVector(a, s * cl.a * 0.6).addScaledVector(nrm, cl.l * (0.12 - 0.04 * k)).sub(colaP), th0: s * 10, th1: s * 10, thE: s * 8, largo: cl.l * (1.5 - 0.25 * Math.abs(s) * 2), ancho: cl.l * 0.11, capa: cl.l * (0.02 + 0.01 * k), caida: -8 }); }
      colaGrupos.push(grupoPlumas("cola0", gH, hoz, { a: V3(1, 0, 0), b, nrm: nrm.clone() }));
    }
  }
  // patas: segmentos finos rígidos por hueso, escamas en el tarso, cuatro dedos con uñas (membrana en el pato)
  const matPata = K.mat("piel", T(col.patas), { roughness: 0.62 });
  const rP = Math.max(0.0012, Lp[1] * (e0.pinguino ? 0.16 : 0.07));
  for (const n of ["TI", "TD"]) {
    const J = patasJ[n];
    for (const [s, r0, r1] of [[1, rP * 1.45, rP * 1.15], [2, rP * 1.1, rP * 0.95]]) {
      const L2 = J[s + 1].distanceTo(J[s]), g = new T3.CylinderGeometry(r1, r0, L2, 10); g.translate(0, L2 / 2, 0);
      const m = new T3.Mesh(g, matPata); m.quaternion.setFromUnitVectors(V3(0, 1, 0), J[s + 1].clone().sub(J[s]).normalize());
      huesos[NP[s] + n].add(m); m.castShadow = true;
      const bola = new T3.Mesh(new T3.SphereGeometry(r0 * 1.12, 10, 8), matPata); huesos[NP[s] + n].add(bola);
    }
    const dedos = new T3.Group(); huesos["dedos" + n].add(dedos);
    const Ld = Lp[2];
    const disp = e0.pato || e0.pinguino ? [[-34, 1], [0, 1.1], [34, 1], [180, 0.3]] : e0.buho || sp === "loro" ? [[-30, 1], [0, 1.05], [150, 0.8], [180, 0.75]] : [[-28, 0.92], [0, 1.1], [28, 0.92], [180, 0.5]];
    for (const [a, Lx] of disp) {
      const g = new T3.CylinderGeometry(rP * 0.42, rP * 0.75, Ld * Lx, 8); g.translate(0, Ld * Lx / 2, 0);
      const m = new T3.Mesh(g, matPata); m.rotation.set(Math.PI / 2 - (a > 90 ? -0.15 : 0.04), 0, 0); const pv = new T3.Group(); pv.rotation.y = a * G; pv.add(m); dedos.add(pv);
      const nud = new T3.Mesh(new T3.SphereGeometry(rP * 0.8, 8, 6), matPata); pv.add(nud);
      const ug = new T3.ConeGeometry(rP * (e0.garras ? 0.5 : 0.32), Ld * (e0.garras ? 0.32 : 0.14), 6); ug.translate(0, Ld * (e0.garras ? 0.14 : 0.06), 0);
      const una = new T3.Mesh(ug, K.mat("cuerno", "#1e1a16")); una.position.y = Ld * Lx; una.rotation.x = e0.garras ? -1.0 : -0.5; m.add(una);
    }
    if (e0.pato || e0.pinguino) { const sh = new T3.Shape(); sh.moveTo(0, 0); sh.lineTo(-Ld * 0.62, Ld * 0.92); sh.quadraticCurveTo(0, Ld * 0.82, Ld * 0.62, Ld * 0.92); sh.closePath(); const mb = new T3.Mesh(new T3.ShapeGeometry(sh), K.mat("piel", T(col.patas), { side: T3.DoubleSide })); mb.rotation.x = Math.PI / 2; mb.position.y = rP * 0.3; dedos.add(mb); }
  }
  // ojos
  const ojos = [];
  for (const l of [1, -1]) {
    const lado = e0.buho ? 14 : e0.pinguino ? 60 : sp === "gallina" || sp === "gallo" || sp === "paloma" ? 64 : sp === "aguila" ? 40 : sp === "pato" ? 72 : 58;
    const dir = V3(l * Math.sin(lado * G), e0.buho ? 0.02 : 0.12, Math.cos(lado * G)).normalize();
    const r = cab * (e0.buho ? 0.3 : sp === "aguila" ? 0.24 : sp === "gorrion" ? 0.24 : sp === "pinguino" ? 0.14 : 0.2);
    const desde = e0.buho ? enCab(l * 0.38, 0.12, 0.3) : enCab(l * 0.2, 0.18, sp === "pato" ? 0.05 : 0.22);
    const sup = F.superficie(P.filter((p) => p.zona === "cabeza" || p.zona === "disco"), desde, dir, cab * 3);
    const o = F.ojo(K, { r, iris: col.ojo, pupila: "redonda", tamIris: e0.buho || sp === "aguila" || sp === "gaviota" || sp === "paloma" || sp === "loro" ? 0.38 : 0.22, tamPupila: e0.buho ? 0.24 : 0.13, esclera: "#1a1414", parpado: sp === "loro" ? "#f2ece2" : e0.buho ? "#2a1c10" : col.cabeza, borde: sp === "aguila" ? "#3a2a1a" : "#2a2420", abre: 56, baja: 34, bajo: op.detalle === "bajo" });
    o.grupo.position.copy(sup.addScaledVector(dir, -r * 0.5)).sub(Hj); o.grupo.quaternion.setFromUnitVectors(V3(0, 0, 1), dir);
    if (sp === "aguila") { const ceja = new T3.Mesh(new T3.SphereGeometry(r * 1.15, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.32), K.mat("pelo", T(col.cabeza))); ceja.rotation.x = -0.35; ceja.position.y = r * 0.15; o.grupo.add(ceja); }
    huesos.cabeza.add(o.grupo); ojos.push(o);
  }
  const grupo = new T3.Group(); grupo.name = sp; grupo.add(arm);
  // ---------------------------------------------------------------- pose de alas (estado extra.alas = [abiertas, aleteo, fase, planeo])
  // plegada: brazo atrás y abajo, antebrazo adelante, mano atrás, en un plano casi vertical pegado al costado
  // (borde de ataque arriba); el reposo del esqueleto es el ala abierta
  const Qp = {};
  for (const [n, l] of [["I", 1], ["D", -1]]) {
    const rot = (v) => v.clone().applyAxisAngle(V3(1, 0, 0), -inc);
    const X = V3(l, 0, 0);
    let dH, dU, dM, arriba;
    if (e0.pinguino) { dH = V3(l * 0.22, -1, 0.04).normalize(); dU = dH.clone(); dM = dH.clone(); arriba = V3(0, 0.15, 1).normalize(); }
    else {
      dH = rot(V3(0, -0.1, -1).normalize()); dU = rot(V3(0, 0.08, 1).normalize()); dM = rot(V3(-l * 0.03, -0.14, -1).normalize());
      arriba = rot(V3(l * 0.3, 1, 0.05)).normalize();
    }
    const qH = F.alinear(X, ejeC, dH, arriba), qU = F.alinear(X, ejeC, dU, arriba), qM = F.alinear(X, ejeC, dM, arriba);
    Qp[n] = { h: qH, u: qH.clone().invert().multiply(qU), m: qU.clone().invert().multiply(qM) };
  }
  const QI = new T3.Quaternion(), qa = new T3.Quaternion(), qb = new T3.Quaternion();
  const fl = (ang, eje) => new T3.Quaternion().setFromAxisAngle(eje, ang * G);
  let colaAbre = 0;
  const aplicarExtra = (e, t) => {
    const alS = (e.extra && e.extra.alas) || [0, 0, 0, 0];
    const u = F.clamp(alS[0], 0, 1), amp = alS[1], fase = alS[2], pl = alS[3] || 0;
    const w = fase * 2 * Math.PI, s = Math.sin(w);
    const us = F.suave(0, 1, u);
    for (const [n, l] of [["I", 1], ["D", -1]]) {
      const ab = (base) => base.clone().slerp(QI, us);
      // aleteo: bajada con el ala extendida, subida con la mano recogida (giro del codo y la muñeca)
      qa.copy(fl(l * u * (amp * 42 * s + pl * 4 + (e0.pinguino ? 0 : 3)), ejeC)).multiply(fl(l * u * amp * 9 * Math.cos(w), upC));
      huesos["hombro" + n].quaternion.copy(qa.multiply(ab(Qp[n].h)));
      huesos["codo" + n].quaternion.copy(fl(l * u * amp * 12 * Math.sin(w - 0.9), ejeC).multiply(fl(-l * u * amp * 14 * Math.max(0, -s), upC)).multiply(ab(Qp[n].u)));
      qb.copy(fl(l * u * amp * 20 * Math.sin(w - 1.5), ejeC)).multiply(fl(-l * u * amp * 26 * Math.max(0, -s), upC));
      huesos["muneca" + n].quaternion.copy(qb.multiply(ab(Qp[n].m)));
      if (plumasAla[n]) {
        const uP = F.clamp(us * (1 - 0.35 * amp * Math.max(0, -s)), 0, 1);
        colocar(plumasAla[n][0], us); colocar(plumasAla[n][1], us); colocar(plumasAla[n][2], uP);
      }
    }
    colaAbre = F.clamp(u * (pl * 0.9 + amp * 0.3) + (e.cola && e.cola.length > 2 ? 0 : 0), 0, 1.2);
    for (const g of colaGrupos) colocar(g, 1, colaAbre);
  };
  // ---------------------------------------------------------------- rig para el motor común
  const R = {
    tipo: "ave", S: { nombre: sp, cabeza: { pitch: 0 }, bocaMax: 18, meneo: 6, pesoMov: 0.8, andares: {
      caminar: { duty: 0.6, fases: [0, 0.5], zancada: 1.1, Fr: 0.25, bote: 0.02, cabeceo: 2, alzar: 0.18, flex: 0 },
      saltar: { duty: 0.35, fases: [0, 0], zancada: 2.2, Fr: 0.9, bote: 0.12, cabeceo: 4, alzar: 0.4, flex: 0 } } },
    A: yH + cy, grupo, arm, huesos, malla, esqueleto: esq, ojos, orejas: [], prims: P, ctx: { colaJ: [colaP] },
    columna: ["pelvis", "torax"], cuello: cuelloJ.slice(0, nc).map((_, i) => "cuello" + i), cola: ["cola0"],
    patas: ["TI", "TD"].map((n, i) => ({ nom: n, del: false, huesos: NP.map((x) => x + n), J: patasJ[n], largos: fr.slice(), rPie: rP, flex: 1, ang })),
    altoCadera: yH, altoHombro: yH, Hj, ez, ey, enCab: (x, y, z) => enCab(x, y, z), HL: cab * 2,
    aplicarExtra, extraReposo: () => ({ alas: [0, 0, 0, 0] }), pivote: C.clone(),
  };
  // estado inicial (plegada) antes de medir
  aplicarExtra({ extra: { alas: [0, 0, 0, 0] } }, 0);
  const bb = new T3.Box3().setFromBufferAttribute(geo.attributes.position);
  R.medidas = { alto: +(HC.y + cab * (e0.buho ? 1.6 : 1)).toFixed(3), largo: +e0.L.toFixed(3), envergadura: env, peso: e0.peso, ojos: +HC.y.toFixed(3) };
  void bb;
  // ---------------------------------------------------------------- vuelo (ruta 3D; antes que el motor común en cada cuadro)
  const vuelos = [];
  const estadoVuelo = (t) => { let v = null; for (const x of vuelos) if (t >= x.t0 - 0.6) v = x; return v; };
  K.alCuadro((t) => {
    const v = estadoVuelo(t); if (!v) return;
    const g = v.pose(t); grupo.position.set(g.x, g.y, g.z); grupo.rotation.set(0, 0, 0); grupo.rotation.order = "YXZ";
    grupo.rotation.y = g.yaw; grupo.rotation.x = -g.pitch; grupo.rotation.z = g.roll;
  });
  const api = F.animal(K, R, op);
  api.nombre = { paloma: "paloma", gorrion: "gorrión", aguila: "águila", buho: "búho", loro: "loro", pinguino: "pingüino", flamenco: "flamenco", gaviota: "gaviota", gallina: "gallina", gallo: "gallo", pato: "pato" }[sp];
  api.partes.alas = plumasAla; api.partes.cola = colaGrupos;
  api.puestos = { lomo: huesos.torax, cabeza: huesos.cabeza, pico: huesos.cabeza };
  // poses propias
  const reposo = () => api.poses.pie(0);
  const pataRecogida = (e) => { R.patas.forEach((p) => { const j = p.J[4]; e.patas.push(null); e.patas[R.patas.indexOf(p)] = e0.cuelloS ? [j.x * 0.5, p.J[0].y - fr[0] * 0.3, p.J[0].z - (fr[1] + fr[2]) * 0.95, -80, 10] : [j.x * 0.6, p.J[0].y - fr[0] * 0.2, p.J[0].z - fr[1] * 1.1, -60, 10]; }); e.patas.length = R.patas.length; };
  const cuelloVuelo = (e) => { if (e0.cuelloS) { e.cue[0] = 62; e.cab[0] = -40; } };
  api.poses.vuelo = (fase) => { const e = reposo(); e.extra.alas = [1, 1, fase || 0, 0]; pataRecogida(e); e.cola[0] = 0; e.cp = e0.inc * 0.9; e.cue[0] = -10; e.cab[0] = 14; cuelloVuelo(e); return e; };
  api.poses.planeo = () => { const e = reposo(); e.extra.alas = [1, 0, 0.25, 1]; pataRecogida(e); e.cp = e0.inc * 0.9; e.cue[0] = -8; e.cab[0] = 12; cuelloVuelo(e); return e; };
  api.poses.picado = () => { const e = api.poses.planeo(); e.extra.alas = [0.35, 0, 0.25, 0]; return e; };
  api.alas = null; api.aleteo = null;
  api.capa((e, t) => {
    e.extra = e.extra || {}; e.extra.alas = (e.extra.alas || [0, 0, 0, 0]).slice();
    if (api.alas !== null && api.alas !== undefined) e.extra.alas[0] = api.alas;
    if (api.aleteo !== null && api.aleteo !== undefined) { e.extra.alas[1] = api.aleteo; e.extra.alas[2] = t * (e0.vuelo ? e0.vuelo.frec : 3); }
  });
  api.picotear = (o) => { o = Object.assign({ t0: 0, veces: 3, dur: 0.35 }, o || {}); api.capa((e, t) => { const lt = t - o.t0, n = Math.floor(lt / o.dur); if (lt < 0 || n >= o.veces) return; const u = Math.sin(Math.PI * (lt - n * o.dur) / o.dur); e.cue[0] += 70 * u; e.cab[0] += 25 * u; }); return { t1: o.t0 + o.veces * o.dur }; };
  api.cantar = (o) => api.vocal(o, { dur: 0.25, pausa: 0.12, veces: 6, abre: 0.7, alzaCabeza: 10 });
  api.abrirAlas = (o) => { o = Object.assign({ t0: 0, dur: 1.5 }, o || {}); api.capa((e, t) => { const w = t < o.t0 || t > o.t0 + o.dur ? 0 : Math.min(1, (t - o.t0) / 0.3, (o.t0 + o.dur - t) / 0.3); if (w) { e.extra.alas[0] = Math.max(e.extra.alas[0], w); e.extra.alas[1] = Math.max(e.extra.alas[1], 0.25 * w); e.extra.alas[2] = t * 2; } }); return { t1: o.t0 + o.dur }; };
  // volar: puntos 3D; despegue con anticipación si el primero está en el suelo; aterrizaje si el último lo está
  api.volar = function (o) {
    o = Object.assign({ velocidad: e0.vuelo ? e0.vuelo.v : 8, aleteo: 1, planeo: true }, o || {});
    if (!e0.vuelo) { console.warn("[ave] " + sp + " no vuela"); return { t1: o.t0 || 0 }; }
    const pts = o.puntos.map((p) => V3(p[0], p[1], p[2]));
    const curva = pts.length === 2 ? new T3.LineCurve3(pts[0], pts[1]) : new T3.CatmullRomCurve3(pts, false, "centripetal");
    const N = 400, tab = [0], Pp = [curva.getPoint(0)];
    for (let i = 1; i <= N; i++) { const q = curva.getPoint(i / N); tab.push(tab[i - 1] + q.distanceTo(Pp[i - 1])); Pp.push(q); }
    const Lr = tab[N], v = o.velocidad, ta = Math.min(1.2, Lr / v * 0.3);
    const t0 = o.t0 === undefined ? 0 : o.t0, T = Lr / v + ta;
    const sDe = (lt) => { if (lt <= 0) return 0; if (lt >= T) return Lr; if (lt < ta) return v / 2 * (lt - ta / Math.PI * Math.sin(Math.PI * lt / ta)); if (lt > T - ta) { const r = T - lt; return Lr - v / 2 * (r - ta / Math.PI * Math.sin(Math.PI * r / ta)); } return v * (lt - ta / 2); };
    const enS = (s) => { s = F.clamp(s, 0, Lr); let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tab[m] <= s) lo = m; else hi = m; } const u = (s - tab[lo]) / Math.max(1e-9, tab[hi] - tab[lo]); return Pp[lo].clone().lerp(Pp[hi], u); };
    const sueloF = pts[pts.length - 1].y < 0.05, suelo0 = pts[0].y < 0.05;
    const yawDe = (s) => { const a = enS(s - 0.3), b = enS(s + 0.3); return Math.atan2(b.x - a.x, b.z - a.z); };
    const pose = (t) => {
      const lt = t - t0, s = sDe(lt), p = enS(s);
      const a = enS(s - 0.4), b = enS(s + 0.4), d = b.clone().sub(a);
      const yaw = Math.atan2(d.x, d.z), pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
      const curv = F.envolver(yawDe(s + v * 0.3) - yawDe(s));
      const roll = F.clamp(-curv * 2.2, -0.9, 0.9) * F.suave(0, 0.6, Math.min(lt, T - lt));
      return { x: p.x, y: p.y, z: p.z, yaw, pitch: F.clamp(pitch, -0.9, 0.9) * F.suave(0, 0.3, Math.min(lt, T - lt) + 0.01), roll };
    };
    vuelos.push({ t0, pose });
    const fr0 = e0.vuelo.frec;
    api.pose("vuelo", { t0: t0 - 0.35, dur: 0.35 });
    const lst = api.acciones[api.acciones.length - 1];
    lst.t1 = t0 + T + 0.6;
    lst.eval = (tt) => {
      const lt = tt - t0, e = api.poses.vuelo(0);
      if (lt < 0) { const b = Math.sin(Math.PI * F.clamp((lt + 0.35) / 0.35, 0, 1)); const r = reposo(); r.cy -= 0.25 * yH * b; r.cp += 8 * b; r.extra.alas = [0.4 * b, 0, 0, 0]; return r; }
      const s = sDe(lt), p0 = enS(s), p1 = enS(s + 0.5), baja = (p0.y - p1.y) / 0.5;
      let pl = o.planeo ? F.suave(0.12, 0.35, baja) : 0;
      if (lt < ta * 1.2) pl = 0;
      const fin = sueloF ? F.suave(T - 0.7, T, lt) : 0;
      e.extra.alas = [1, o.aleteo * (1 - pl) + 0.6 * fin, lt * fr0 * (1 + 0.4 * (1 - pl)), pl];
      if (fin > 0) {
        const r = reposo(); r.extra.alas = [1 - F.suave(T, T + 0.5, lt), 0.7 * (1 - F.suave(T, T + 0.5, lt)), lt * fr0 * 1.3, 0];
        return F.mezclar(e, r, fin);
      }
      if (suelo0 && lt < 0.35) { const r = reposo(); r.extra.alas = [1, 1, lt * fr0 * 1.4, 0]; return F.mezclar(r, e, F.suave(0, 0.35, lt)); }
      return e;
    };
    return { t1: t0 + T + 0.6, tAterriza: t0 + T, largo: Lr };
  };
  api.posarse = (o) => api.levantarse(o);
  // ---------------------------------------------------------------- bandada: aves horneadas por fase de aleteo
  if (op.bandada > 0) {
    const nF = 8, geos = [];
    for (let f = 0; f < nF; f++) {
      const e = api.poses.vuelo(f / nF);
      api._aplicar(e, 0);
      grupo.updateMatrixWorld(true); malla.skeleton.update();
      const partes = [];
      const g0 = geo, n = g0.attributes.position.count, pos = new Float32Array(n * 3), vv = new T3.Vector3();
      const inv = grupo.matrixWorld.clone().invert();
      for (let i = 0; i < n; i++) { vv.fromBufferAttribute(g0.attributes.position, i); malla.applyBoneTransform(i, vv); vv.applyMatrix4(malla.matrixWorld).applyMatrix4(inv); pos[i * 3] = vv.x; pos[i * 3 + 1] = vv.y; pos[i * 3 + 2] = vv.z; }
      const gb = new T3.BufferGeometry(); gb.setAttribute("position", new T3.BufferAttribute(pos, 3)); gb.setAttribute("color", g0.attributes.color); gb.setIndex(g0.index); gb.computeVertexNormals();
      partes.push(gb);
      const mm = new T3.Matrix4();
      for (const g of grupos) { g.im.updateMatrixWorld(true); for (let k = 0; k < g.im.count; k++) { g.im.getMatrixAt(k, mm); partes.push({ geo: g.im.geometry, m: inv.clone().multiply(g.im.matrixWorld).multiply(mm) }); } }
      geos.push(K.fusionar(partes));
    }
    const n = op.bandada, centro = new T3.Vector3().fromArray(op.centro || [0, 12, 0]), rad = op.radio || 10, alt = op.altura || 3;
    const vB = op.velocidad || (e0.vuelo ? e0.vuelo.v * 0.8 : 8), matB = K.mat("pelo", "#ffffff", { vertexColors: true, side: T3.DoubleSide });
    const inst = geos.map((g) => { const m = new T3.InstancedMesh(g, matB, n); m.castShadow = true; m.frustumCulled = false; m.count = 0; return m; });
    grupo.remove(arm);
    const bandada = new T3.Group(); inst.forEach((m) => bandada.add(m)); grupo.add(bandada);
    const aves = [];
    for (let i = 0; i < n; i++) {
      const hs = (k2) => F.hash3(i, k2, 7, op.semilla);
      const r = rad * (0.35 + 0.65 * Math.sqrt(hs(1))), a0 = hs(2) * Math.PI * 2, h0 = (hs(3) - 0.5) * alt, w = vB / rad * (0.85 + 0.3 * hs(4)), fa = hs(5);
      aves.push({ pos: (t) => { const a = a0 + w * t; return V3(centro.x + Math.cos(a) * r + Math.sin(t * 0.7 + i) * rad * 0.08, centro.y + h0 + Math.sin(t * 0.9 + a0) * alt * 0.2, centro.z + Math.sin(a) * r); }, w, fa, frec: (e0.vuelo ? e0.vuelo.frec : 4) * (0.9 + 0.2 * hs(6)) });
    }
    const M = new T3.Matrix4(), Q = new T3.Quaternion(), Sc = V3(1, 1, 1), Eu = new T3.Euler();
    K.alCuadro((t) => {
      inst.forEach((m) => { m.count = 0; });
      for (const b of aves) {
        const p = b.pos(t), d = b.pos(t + 0.05).sub(p);
        const fase = (t * b.frec + b.fa) % 1, k2 = Math.floor(fase * nF) % nF;
        Eu.set(-Math.atan2(d.y, Math.hypot(d.x, d.z)), Math.atan2(d.x, d.z), -0.35 * Math.sign(b.w), "YXZ"); Q.setFromEuler(Eu);
        M.compose(p, Q, Sc); const m = inst[k2]; m.setMatrixAt(m.count++, M);
      }
      inst.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    });
    api.aves = aves; api.drawCalls = nF;
  }
  return api;
});
