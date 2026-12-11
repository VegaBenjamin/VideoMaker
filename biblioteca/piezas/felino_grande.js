/* BIBLIOTECA · felino_grande — grandes felinos articulados a escala real: león (macho con melena), leona, tigre
 * (rayas), leopardo y jaguar (rosetas), guepardo (manchas sólidas y lágrimas) y puma. Malla continua con
 * esqueleto (columna que se flexiona al galopar), cabeza felina con colmillos que asoman al rugir y cola con penacho.
 * Origen en el suelo bajo el centro del cuerpo; frente +z; su izquierda +x. Requiere fauna.js (VMFauna); solo V.
 *
 * const l = VMBiblioteca.crear("felino_grande", {en: V, variante: "leona"}).api;
 * l.recorrer({puntos: [[0, -20], [0, 0]], andar: "acechar"});          // agachada, lenta, pisadas fijas
 * l.recorrer({puntos: [[0, 0], [4, 30]], andar: "correr"});             // galope con flexión de columna
 * l.rugir({t0: 6}); l.echarse({t0: 9});
 * Parámetros: variante (leon | leona | tigre | leopardo | jaguar | guepardo | puma) · color · color2 (rayas,
 *   manchas o melena) · detalle ("alto" | "bajo") · semilla.
 * api (común de VMFauna) — ANIMABLES: cola, boca, orejas, ojos, ladeo · recorrer({puntos, andar: caminar |
 *   acechar | trotar | correr}) · sentarse · echarse · levantarse · estirarse · saltar · capas: rugir({t0, veces})
 *   · gruñir · olfatear · menearCola · mirar · posar · colocar · suelo · manada({n, andar, velocidad, rumbo, ancho, fondo}) (copias instanciadas baratas) · puestos · medidas.
 */
VMBiblioteca.definir("felino_grande", /*META*/{
  "id": "felino_grande",
  "nombre": "Felino grande",
  "categoria": "animales",
  "etiquetas": ["leon", "leona", "tigre", "leopardo", "jaguar", "guepardo", "chita", "puma", "felino", "felino grande", "sabana", "selva", "depredador", "animal", "salvaje"],
  "descripcion": "Grandes felinos articulados de malla continua: león con melena, leona, tigre con rayas, leopardo y jaguar con rosetas, guepardo con manchas y puma; caminan, acechan agachados, trotan y galopan con la columna flexionándose, rugen mostrando los colmillos y se echan.",
  "dimensiones": {"alto": 1.2, "largo": 2.9, "ancho": 0.5, "nota": "alzada: león 1,2 · leona 1,07 · tigre 1,0 · leopardo 0,65 · jaguar 0,7 · guepardo 0,8 · puma 0,7 m"},
  "apoyo": "suelo bajo el centro del cuerpo; frente +z",
  "requiere": ["fauna"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "leon", "tipo": "texto", "opciones": ["leon", "leona", "tigre", "leopardo", "jaguar", "guepardo", "puma"]},
    "color": {"defecto": null, "tipo": "color"},
    "color2": {"defecto": null, "tipo": "color"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "semilla": {"defecto": 11, "tipo": "numero"}
  },
  "variantes": ["leon", "leona", "tigre", "leopardo", "jaguar", "guepardo", "puma"],
  "presets": {"leon": {"variante": "leon"}, "leona": {"variante": "leona"}, "tigre": {"variante": "tigre"}, "leopardo": {"variante": "leopardo"},
    "jaguar": {"variante": "jaguar"}, "guepardo": {"variante": "guepardo"}, "puma": {"variante": "puma"},
    "pantera_negra": {"variante": "jaguar", "color": "#1c1918", "color2": "#100e0d"}, "tigre_blanco": {"variante": "tigre", "color": "#efe9df", "color2": "#2a2622"}},
  "animaciones": ["recorrer (caminar, acechar, trotar, correr)", "sentarse", "echarse", "levantarse", "estirarse", "saltar", "rugir", "grunir", "olfatear", "menearCola", "mirar", "parpadeo"],
  "muestras": [
    {"titulo": "león", "opciones": {"variante": "leon"}, "vista": {"az": 35, "el": 8}},
    {"titulo": "leona · acecha", "opciones": {"variante": "leona"}, "llamar": ["posar", "acechar", 0.3], "vista": {"az": 90, "el": 4}},
    {"titulo": "tigre", "opciones": {"variante": "tigre"}, "vista": {"az": 40, "el": 10}},
    {"titulo": "leopardo · echado", "opciones": {"variante": "leopardo"}, "llamar": ["posar", "echado"], "vista": {"az": 30, "el": 14}},
    {"titulo": "jaguar", "opciones": {"variante": "jaguar"}, "vista": {"az": 140, "el": 10}},
    {"titulo": "guepardo · corre", "opciones": {"variante": "guepardo"}, "llamar": ["posar", "correr", 0.55], "vista": {"az": 90, "el": 3}},
    {"titulo": "puma · sentado", "opciones": {"variante": "puma"}, "llamar": ["posar", "sentado"], "vista": {"az": 40, "el": 8}},
    {"titulo": "león · ruge", "opciones": {"variante": "leon"}, "llamar": ["posar", "boca_abierta"], "vista": {"az": 30, "el": 6}}
  ]
}/*FIN_META*/, function (K, op) {
  const F = window.VMFauna, T3 = window.THREE;
  // A alzada, L hombro-nalga, HL cabeza, cola, peso, grosor de patas, colores
  const VAR = {
    leon: { A: 1.2, L: 1.62, HL: 0.46, cola: 0.92, peso: 190, gr: 1.35, color: "#c49a5c", color2: "#5a3a1e", ojos: "#b88a2a", melena: true, penacho: true },
    leona: { A: 1.07, L: 1.45, HL: 0.38, cola: 0.85, peso: 126, gr: 1.28, color: "#c8a066", color2: "#3a2a1c", ojos: "#b88a2a", penacho: true },
    tigre: { A: 1.0, L: 1.55, HL: 0.4, cola: 0.92, peso: 220, gr: 1.42, color: "#d27a2a", color2: "#16110e", ojos: "#c9a43a", rayas: true },
    leopardo: { A: 0.66, L: 1.02, HL: 0.24, cola: 0.82, peso: 60, gr: 1.25, color: "#d2a45a", color2: "#1d1610", ojos: "#b9a64a", rosetas: true },
    jaguar: { A: 0.7, L: 1.1, HL: 0.27, cola: 0.62, peso: 95, gr: 1.45, color: "#cf9a4c", color2: "#1a130e", ojos: "#c3a03a", rosetas: true, punto: true },
    guepardo: { A: 0.8, L: 1.08, HL: 0.22, cola: 0.72, peso: 50, gr: 0.82, color: "#d8b16a", color2: "#1a1410", ojos: "#b68a32", manchas: true, flaco: true },
    puma: { A: 0.7, L: 1.08, HL: 0.24, cola: 0.78, peso: 62, gr: 1.22, color: "#b48c62", color2: "#3a2a20", ojos: "#b9a04a", punta: true },
  };
  const v = Object.assign({}, VAR[op.variante] || VAR.leon);
  const color = op.color || v.color, color2 = op.color2 || v.color2;
  const A = v.A, L = v.L, HL = v.HL, fl = v.flaco ? 0.82 : 1;
  const cab = F.cabezaFelina(HL, { ojo: v.flaco ? 0.07 : 0.058, iris: v.ojos, pupila: "redonda", color, grande: true, ancho: v.flaco ? 0.92 : op.variante === "jaguar" ? 1.1 : 1 });
  if (v.melena) cab.mejillas.r = [0.15, 0.15, 0.2];
  const S = {
    nombre: op.variante || "leon", alzada: A, largo: L, peso: v.peso, pata: "digitigrado", grosor: v.gr, grupa: v.flaco ? 0.98 : 0.95, escapula: 0.3, triceps: true,
    del: { fr: [0.36, 0.38, 0.15, 0.11], ang: [-34, 4, 18, 74] }, tras: { fr: [0.36, 0.36, 0.2, 0.08], ang: [38, -48, 8, 72] },
    torso: { pecho: { prof: A * 0.46 * (v.flaco ? 1.05 : 1), ancho: A * 0.36 * fl, largo: L * 0.5 }, vientre: { prof: A * (v.flaco ? 0.22 : 0.33), ancho: A * 0.3 * fl, baja: A * 0.02 },
      cadera: { prof: A * 0.36, ancho: A * 0.32 * fl, largo: L * 0.28 }, lomo: 0, lomoR: A * 0.1, mezcla: 0.09 },
    cuello: { largo: A * 0.3, ang: v.melena ? 34 : 30, r0: A * 0.17 * fl, r1: A * 0.13 * fl, segs: 3, base: 0.62 },
    cabeza: cab,
    cola: { largo: v.cola, r0: A * 0.045, r1: A * (op.variante === "jaguar" ? 0.03 : 0.026), ang: -62, curva: 7, segs: 8 },
    orejas: { forma: "redonda", largo: HL * (v.melena ? 0.3 : 0.26), ancho: HL * (v.melena ? 0.34 : 0.3), grosor: HL * 0.03, pos: [0.25, 0.3, 0.3], rot: [-10, 18, 22], color: op.variante === "tigre" ? "#16110e" : color, interior: "#e3cdb4", copa: 0.4, alerta: 10, atras: 45, hundir: 0.35 },
    lengua: "#cf7a80", dientes: { r: 0.026, largo: 0.12, color: "#efe3c8" }, bocaMax: 42, meneo: 10, colorLabio: "#2a1c18", labioOscuro: false,
    pieLargo: 1.05, colorParpado: color, celda: A / 75, flexColumna: v.flaco ? 1.3 : 1.1, triceps2: true,
    andares: { caminar: { Fr: 0.18 }, acechar: { Fr: 0.05, agachar: 0.26 }, correr: { Fr: v.flaco ? 30 : 7, flex: v.flaco ? 12 : 10, zancada: v.flaco ? 4.0 : 3.4 } },
  };
  const H = (u) => cab.largo * u;
  // ---------------------------------------------------------------- melena y penacho (volúmenes del cuerpo)
  S.extras = (ctx) => {
    const { add, cuelloJ, enCab, colaJ } = ctx;
    if (v.melena) {
      const n = cuelloJ.length - 1, rM = A * 0.25;
      for (let i = 0; i <= n; i++) {
        const p = cuelloJ[i].clone(), u = i / n;
        add(F.elipsoide([p.x, p.y + rM * 0.12, p.z - rM * 0.1], [rM * (0.9 + 0.25 * u), rM * (0.95 + 0.2 * u), rM * 0.85], { k: A * 0.06, zona: "melena", hueso: [["cuello" + Math.min(n - 1, i), 0.7], [i === 0 ? "cruz" : "cuello" + Math.min(n - 1, i - 1), 0.3]], ruido: [A * 0.022, 14 / A, 5] }));
      }
      add(F.elipsoide(enCab(0, 0.04, -0.06), [H(0.62), H(0.62), H(0.34)], { k: A * 0.05, zona: "melena", hueso: [["cabeza", 0.6], ["cuello" + (n - 1), 0.4]], ruido: [A * 0.024, 13 / A, 6] }));
      add(F.elipsoide(cuelloJ[0].clone().add(new T3.Vector3(0, -rM * 0.7, rM * 0.3)), [rM * 0.7, rM * 0.9, rM * 0.6], { k: A * 0.06, zona: "melena", hueso: "cruz", ruido: [A * 0.02, 15 / A, 7] }));
    }
    if (v.penacho) {
      const c = colaJ[colaJ.length - 1];
      add(F.elipsoide(c, [A * 0.045, A * 0.07, A * 0.045], { k: A * 0.025, zona: "penacho", hueso: "cola" + (colaJ.length - 2), ruido: [A * 0.008, 40 / A, 9] }));
    }
  };
  // ---------------------------------------------------------------- pelaje
  S.pintar = (ctx, K2) => {
    const def = { base: color, ruido: 0.05, vientreFuerza: 0.85 };
    const claro = (k) => "#" + new T3.Color(color).lerp(new T3.Color("#f2ebde"), k).getHexString();
    def.vientre = op.variante === "tigre" ? "#f1e9dc" : claro(0.45);
    if (v.punta) def.puntaCola = "#2a1e16";
    if (op.variante === "tigre") def.extra = (i, c) => { if (["hocico", "labio", "mandibula", "mejilla"].includes(i.zona)) c.lerp(new T3.Color("#f1e9dc"), 0.85); };
    if (op.variante === "puma" || op.variante === "leon" || op.variante === "leona") def.extra = (i, c) => { if (["labio", "mandibula"].includes(i.zona)) c.lerp(new T3.Color("#efe6d8"), 0.7); };
    if (op.variante === "guepardo") def.extra = (i, c) => { if (["labio", "mandibula"].includes(i.zona)) c.lerp(new T3.Color("#efe6d8"), 0.6); };
    const cM = F.tono(K2, color2), cP = F.tono(K2, "#2a1a10");
    const base = F.pelaje(ctx, K2, def);
    const sinPatron = new Set(["nariz", "boca", "labio", "mandibula", "melena", "penacho"]);
    return (i) => {
      const o = base(i);
      if (i.zona === "melena") { const n = 0.5 + 0.5 * F.ruido3(i.x * 9 / A, i.y * 9 / A, i.z * 9 / A, 3); const cerca = F.suave(ctx.Hj.z - 0.25 * A, ctx.Hj.z + 0.1 * A, i.z); const c = cM.clone().lerp(F.tono(K2, "#c99a52"), 0.05 + 0.3 * n + 0.35 * cerca); o.c = [c.r, c.g, c.b]; }
      if (i.zona === "penacho") o.c = [cP.r, cP.g, cP.b];
      if (v.rayas || v.rosetas || v.manchas) {
        const vientre = F.suave(-0.15, -0.75, i.ny) * F.suave(ctx.yS * 1.0, ctx.yS * 0.6, i.y);
        o.m = sinPatron.has(i.zona) ? 0 : (1 - vientre * (v.rayas ? 0.25 : 0.7));
        const w = F.suave(ctx.yS * 0.85, ctx.yS * 0.55, i.y);
        o.s = (["craneo", "frente"].includes(i.zona)) ? i.x * 2.5 : F.mix(i.z, i.y * 1.2, w);
      }
      if (op.variante === "guepardo" && i.zona === "hocico") {     // lágrimas negras del ojo a la boca
        const v2 = new T3.Vector3(i.x, i.y, i.z).sub(ctx.Hj), yh = v2.dot(ctx.ey) / HL, xh = Math.abs(i.x) / HL;
        const d = Math.abs(xh - (0.17 - 0.12 * F.clamp((0.15 - yh) / 0.25, 0, 1)));
        if (yh < 0.16 && yh > -0.1 && d < 0.025) o.c = [0.06, 0.05, 0.04];
      }
      return o;
    };
  };
  if (v.rayas) S.patron = { tipo: "rayas", color: color2, escala: 5.6 / A, par: [2.2 / A, 1.4, 0.24, 0.2], semilla: op.semilla };
  if (v.rosetas) S.patron = { tipo: "rosetas", color: color2, color2: "#" + new T3.Color(color).multiplyScalar(0.78).getHexString(), escala: (v.punto ? 15 : 19) / A * 0.66, par: [0.2, 0.32, 0.55, v.punto ? 0.08 : 0], semilla: op.semilla };
  if (v.manchas) S.patron = { tipo: "manchas", color: color2, escala: 22 / A * 0.8, par: [0.2, 0.25, 0.5, 0], semilla: op.semilla };
  const api = F.cuadrupedo(K, S, Object.assign({}, op, { claveGeo: "felino|" + JSON.stringify([op.variante, color, color2, op.semilla, op.detalle]) }));
  api.nombre = { leon: "león", leona: "leona", tigre: "tigre", leopardo: "leopardo", jaguar: "jaguar", guepardo: "guepardo", puma: "puma" }[op.variante] || "felino";
  api.rugir = (o) => api.vocal(o, { dur: 1.1, pausa: 0.5, abre: 1, alzaCabeza: 6, empuje: 14, orejas: -0.6 });
  api.grunir = (o) => api.vocal(o, { dur: 0.7, pausa: 0.3, abre: 0.35, alzaCabeza: -4, orejas: -1 });
  return api;
});
