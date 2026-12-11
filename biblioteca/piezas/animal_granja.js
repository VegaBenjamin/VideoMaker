/* BIBLIOTECA · animal_granja — animales de granja articulados a escala real: caballo (paso, trote y galope; montura
 * opcional y puesto para montar una persona), vaca, cerdo, oveja y cabra. Malla continua con esqueleto; cascos que
 * pisan sin patinar; crin y cola de pelo con volumen; ubre, cuernos, lana y barba según la especie.
 * Origen en el suelo bajo el centro del cuerpo; frente +z; su izquierda +x. Requiere fauna.js (VMFauna); solo V.
 * (Gallina, gallo y pato están en la pieza `ave`.)
 *
 * const c = VMBiblioteca.crear("animal_granja", {en: V, variante: "caballo", montura: true}).api;
 * c.montar(persona);                                         // la persona se sienta en la montura con las riendas
 * c.recorrer({puntos: [[0, -20], [0, 20]], andar: "trotar"});    // caminar | trotar | correr (galope)
 * const v = VMBiblioteca.crear("animal_granja", {en: V, variante: "vaca"}).api; v.mugir({t0: 2});
 * Parámetros: variante (caballo | vaca | cerdo | oveja | cabra) · pelaje (caballo: bayo | alazan | negro | tordo |
 *   pinto; vaca: holstein | parda | negra; oveja: blanca | negra) · color · montura (caballo: true | color) ·
 *   cuernos (vaca, cabra: true/false) · detalle ("alto" | "bajo") · semilla.
 * api (común de VMFauna) — ANIMABLES: cola, boca, orejas, ojos · recorrer({puntos, andar}) · echarse ·
 *   levantarse · capas: relinchar · mugir · gruñir · balar · olfatear (pastar: baja la cabeza al suelo) · pastar({t0,
 *   dur}) · menearCola · mirar · posar · colocar · suelo · montar(persona, {riendas}) · manada({n, andar, velocidad, rumbo, ancho, fondo}) (copias instanciadas baratas) · puestos {montura (asiento),
 *   lomo, cabeza, collar, hocico} · medidas.
 */
VMBiblioteca.definir("animal_granja", /*META*/{
  "id": "animal_granja",
  "nombre": "Animales de granja",
  "categoria": "animales",
  "etiquetas": ["caballo", "yegua", "potro", "vaca", "toro", "cerdo", "chancho", "oveja", "cabra", "granja", "campo", "establo", "montura", "jinete", "animal", "ganado"],
  "descripcion": "Caballo con paso, trote y galope (montura opcional y puesto para montar una persona), vaca con ubre, cerdo, oveja con lana y cabra con barba y cuernos; malla continua articulada con cascos que pisan sin patinar.",
  "dimensiones": {"alto": 1.6, "largo": 2.5, "ancho": 0.6, "nota": "alzada: caballo 1,6 · vaca 1,4 · cerdo 0,85 · oveja 0,75 · cabra 0,7 m; 500 / 600 / 150 / 70 / 55 kg"},
  "apoyo": "suelo bajo el centro del cuerpo; frente +z",
  "requiere": ["fauna"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "caballo", "tipo": "texto", "opciones": ["caballo", "vaca", "cerdo", "oveja", "cabra"]},
    "pelaje": {"defecto": null, "tipo": "texto", "opciones": ["bayo", "alazan", "negro", "tordo", "pinto", "holstein", "parda", "negra", "blanca"]},
    "color": {"defecto": null, "tipo": "color"},
    "montura": {"defecto": false, "tipo": "booleano|color"},
    "cuernos": {"defecto": null, "tipo": "booleano"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "semilla": {"defecto": 9, "tipo": "numero"}
  },
  "variantes": ["caballo", "vaca", "cerdo", "oveja", "cabra"],
  "presets": {"caballo": {"variante": "caballo"}, "caballo_montura": {"variante": "caballo", "montura": true}, "alazan": {"variante": "caballo", "pelaje": "alazan"},
    "tordo": {"variante": "caballo", "pelaje": "tordo"}, "pinto": {"variante": "caballo", "pelaje": "pinto"}, "vaca": {"variante": "vaca"}, "vaca_parda": {"variante": "vaca", "pelaje": "parda"},
    "cerdo": {"variante": "cerdo"}, "oveja": {"variante": "oveja"}, "oveja_negra": {"variante": "oveja", "pelaje": "negra"}, "cabra": {"variante": "cabra"}},
  "animaciones": ["recorrer (caminar, trotar, correr = galope)", "echarse", "levantarse", "pastar", "relinchar", "mugir", "grunir", "balar", "menearCola", "montar", "mirar", "parpadeo"],
  "muestras": [
    {"titulo": "caballo", "opciones": {"variante": "caballo"}, "vista": {"az": 35, "el": 8}},
    {"titulo": "caballo · galope", "opciones": {"variante": "caballo", "pelaje": "alazan"}, "llamar": ["posar", "correr", 0.15], "vista": {"az": 90, "el": 3}},
    {"titulo": "caballo · montura", "opciones": {"variante": "caballo", "montura": true, "pelaje": "tordo"}, "vista": {"az": 60, "el": 10}},
    {"titulo": "vaca", "opciones": {"variante": "vaca"}, "vista": {"az": 35, "el": 8}},
    {"titulo": "cerdo", "opciones": {"variante": "cerdo"}, "vista": {"az": 35, "el": 10}},
    {"titulo": "oveja", "opciones": {"variante": "oveja"}, "vista": {"az": 35, "el": 10}},
    {"titulo": "cabra", "opciones": {"variante": "cabra"}, "vista": {"az": 35, "el": 10}},
    {"titulo": "vaca · pasta", "opciones": {"variante": "vaca", "pelaje": "parda"}, "llamar": ["pastar", {"t0": 0, "dur": 100}], "vista": {"az": 50, "el": 8}}
  ]
}/*FIN_META*/, function (K, op) {
  const F = window.VMFauna, T3 = window.THREE, G = Math.PI / 180;
  const vr = op.variante || "caballo";
  const hx = (c) => "#" + new T3.Color(c).getHexString();
  const claro = (c, k, a) => "#" + new T3.Color(c).lerp(new T3.Color(a || "#f2ece2"), k).getHexString();
  let S, colorBase, nombre = vr;
  if (vr === "caballo") {
    const PEL = { bayo: ["#6e3f20", "#15110f", true], alazan: ["#94512a", "#8a4824", false], negro: ["#1c1918", "#121010", true], tordo: ["#cfccc6", "#8e8a86", false], pinto: ["#f0ebe2", "#4a2e1c", false] };
    const pel = PEL[op.pelaje] || PEL.bayo;
    const color = op.color || pel[0], crinC = pel[1]; colorBase = color;
    const A = 1.6, L = 1.62, HL = 0.6;
    const cab = F.cabezaHerbivora(HL, { craneo: 1.05, hocico: 1.0, morro: 1.0, carrillo: 1.15, ojo: 0.045, lado: 62, color, pitch: 52 });
    S = {
      nombre: "caballo", alzada: A, largo: L, peso: 500, pata: "ungulado", pie: "casco", grosor: 1.05, grupa: 0.99, escapula: 0.33, caderaBaja: 0.24, triceps: true,
      del: { fr: [0.29, 0.37, 0.23, 0.11], ang: [-28, 2, 0, 40], r: [0.085, 0.052, 0.03, 0.034, 0.04] },
      tras: { fr: [0.33, 0.35, 0.25, 0.07], ang: [36, -40, -2, 44], r: [0.11, 0.055, 0.032, 0.034, 0.04] },
      torso: { pecho: { prof: A * 0.43, ancho: A * 0.3, largo: L * 0.56, atras: 0.42 }, vientre: { prof: A * 0.37, ancho: A * 0.33, largo: 0.4 },
        cadera: { prof: A * 0.34, ancho: A * 0.31, largo: L * 0.32, inclina: 0.3 }, lomo: A * 0.025, lomoR: A * 0.08, mezcla: 0.08, cruz: A * 0.015 },
      cuello: { largo: A * 0.5, ang: 52, curva: 10, r0: A * 0.13, r1: A * 0.07, segs: 4, base: 0.62, esc: 0.62, papada: 0 },
      cabeza: cab,
      cola: { largo: A * 0.58, r0: A * 0.035, r1: A * 0.05, ang: -58, curva: -5, segs: 6, ruido: [A * 0.008, 28 / A, 4] },
      orejas: { forma: "erguida", largo: HL * 0.27, ancho: HL * 0.14, grosor: HL * 0.02, pos: [0.1, 0.24, 0.12], rot: [-5, 16, 8], color, interior: claro(color, 0.3), copa: 0.5, alerta: 14, atras: 40 },
      lengua: "#c0747a", bocaMax: 24, meneo: 12, colorParpado: color, celda: A / 80, cabeceoCuello: 2.2, flexColumna: 0.5,
      andares: { caminar: { duty: 0.62, Fr: 0.2 }, trotar: { Fr: 0.7, bote: 0.022 }, correr: { Fr: 4, zancada: 3.2, flex: 4, fases: [0, 0.12, 0.45, 0.58], cabeceo: 7 } },
      montura: { z: 0 },
    };
    S.extras = (ctx) => {
      const { add, cuelloJ, enCab, colaJ, A: A2 } = ctx;
      const n = cuelloJ.length - 1;
      // crin: cresta de pelo sobre el borde superior del cuello y copete entre las orejas
      for (let i = 0; i < n; i++) {
        const a = cuelloJ[i].clone(), b = cuelloJ[i + 1].clone();
        const r0 = F.mix(S.cuello.r0, S.cuello.r1, i / n), r1 = F.mix(S.cuello.r0, S.cuello.r1, (i + 1) / n);
        const d = b.clone().sub(a).normalize(), up = new T3.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize();
        add(F.cono(a.clone().addScaledVector(up, r0 * 0.95), b.clone().addScaledVector(up, r1 * 0.9), A2 * 0.035, A2 * 0.03, { k: A2 * 0.02, esc: [0.42, 1], arriba: up.toArray(), zona: "crin", hueso: "cuello" + i, ruido: [A2 * 0.006, 40 / A2, 2] }));
      }
      add(F.elipsoide(enCab(0, 0.26, 0.2), [HL * 0.05, HL * 0.04, HL * 0.12], { k: HL * 0.04, zona: "crin", hueso: "cabeza", eje: ctx.ez.toArray() }));
      void colaJ;
    };
    S.pintar = (ctx, K2) => {
      const def = { base: color, ruido: 0.05, casco: "#2a221c", nariz: "#2a2422", vientre: claro(color, 0.12), vientreFuerza: 0.5 };
      if (pel[2]) { def.patas = crinC; def.patasAlto = 0.3; }
      if (op.pelaje === "pinto" || op.pelaje === "tordo") def.mascara = (i) => (["crin", "cola", "casco", "nariz", "ollar"].includes(i.zona) ? 0 : 1);
      const base = F.pelaje(ctx, K2, def);
      const cC = F.tono(K2, crinC);
      return (i) => {
        const o = base(i);
        if (i.zona === "crin" || i.zona === "cola") o.c = [cC.r, cC.g, cC.b];
        if (op.pelaje === "alazan" && i.zona === "frente") { const c = F.tono(K2, "#f0ebe2"); o.c = [c.r, c.g, c.b]; }
        return o;
      };
    };
  } else if (vr === "vaca") {
    const PEL = { holstein: ["#f2efe9", "#141212"], parda: ["#8a5a36", "#6a4228"], negra: ["#1d1a19", "#1d1a19"] };
    const pel = PEL[op.pelaje] || PEL.holstein;
    const color = op.color || pel[0]; colorBase = color;
    const A = 1.4, L = 1.75, HL = 0.5;
    const cuernos = op.cuernos === null || op.cuernos === undefined ? true : op.cuernos;
    const cab = F.cabezaHerbivora(HL, { craneo: 1.25, hocico: 1.2, morro: 1.25, anchoMorro: 1.3, carrillo: 1.0, ojo: 0.055, lado: 55, color, pitch: 40, frente: 1.25,
      extras: (ctx, enCab) => {
        if (!cuernos) return;
        for (const l of [1, -1]) {
          const p0 = enCab(l * 0.2, 0.2, 0.18), p1 = enCab(l * 0.34, 0.24, 0.22), p2 = enCab(l * 0.4, 0.34, 0.3);
          ctx.add(F.cono(p0, p1, HL * 0.04, HL * 0.028, { k: HL * 0.03, zona: "cuerno", hueso: "cabeza" }));
          ctx.add(F.cono(p1, p2, HL * 0.028, HL * 0.01, { k: HL * 0.005, zona: "cuerno", hueso: "cabeza" }));
        }
      } });
    S = {
      nombre: "vaca", alzada: A, largo: L, peso: 600, pata: "ungulado", pie: "pezuna2", grosor: 1.15, grupa: 1.0, escapula: 0.3, caderaBaja: 0.22,
      del: { fr: [0.3, 0.37, 0.21, 0.12], ang: [-26, 2, 2, 44] }, tras: { fr: [0.33, 0.34, 0.26, 0.07], ang: [32, -36, -2, 44] },
      torso: { pecho: { prof: A * 0.5, ancho: A * 0.4, largo: L * 0.55, atras: 0.4 }, vientre: { prof: A * 0.52, ancho: A * 0.48, baja: A * 0.03, largo: 0.42 },
        cadera: { prof: A * 0.4, ancho: A * 0.4, largo: L * 0.32, inclina: 0.05 }, lomo: 0, lomoR: A * 0.09, lomoAncho: 1.7, mezcla: 0.08, cruz: A * 0.01 },
      cuello: { largo: A * 0.3, ang: 22, r0: A * 0.16, r1: A * 0.11, segs: 3, base: 0.55, papada: 0.9 },
      cabeza: cab,
      cola: { largo: A * 0.62, r0: A * 0.022, r1: A * 0.014, ang: -82, curva: 0, segs: 6 },
      orejas: { forma: "ancha", largo: HL * 0.32, ancho: HL * 0.22, grosor: HL * 0.02, pos: [0.26, 0.15, 0.16], rot: [10, 18, 78], color, interior: "#e0b4ac", copa: 0.4, alerta: 10, atras: 20 },
      lengua: "#c88892", bocaMax: 20, meneo: 14, colorParpado: color, celda: A / 80, cabeceoCuello: 1.5, pesoMov: 1.3,
      andares: { caminar: { duty: 0.66, Fr: 0.16 }, trotar: { Fr: 0.6 }, correr: { Fr: 2.5 } },
    };
    S.extras = (ctx) => {
      const { add, colaJ, A: A2, zH, grupaY, T } = ctx;
      const c = colaJ[colaJ.length - 1];
      add(F.elipsoide(c, [A2 * 0.025, A2 * 0.06, A2 * 0.025], { k: A2 * 0.02, zona: "penacho", hueso: "cola" + (colaJ.length - 2), ruido: [A2 * 0.006, 50 / A2, 3] }));
      // ubre
      add(F.elipsoide([0, grupaY - T.cadera.prof - A2 * 0.26, zH + A2 * 0.12], [A2 * 0.11, A2 * 0.09, A2 * 0.12], { k: A2 * 0.06, zona: "ubre", hueso: "pelvis" }));
      for (const x of [-1, 1]) for (const z of [-1, 1]) add(F.cono([x * A2 * 0.045, grupaY - T.cadera.prof - A2 * 0.31, zH + A2 * 0.12 + z * A2 * 0.05], [x * A2 * 0.05, grupaY - T.cadera.prof - A2 * 0.37, zH + A2 * 0.12 + z * A2 * 0.055], A2 * 0.012, A2 * 0.008, { k: A2 * 0.01, zona: "ubre", hueso: "pelvis" }));
    };
    S.pintar = (ctx, K2) => {
      const def = { base: color, ruido: 0.04, casco: "#2a2420", nariz: "#d9a0a0", vientre: op.pelaje === "parda" ? claro(color, 0.3) : null };
      if (!op.pelaje || op.pelaje === "holstein") def.mascara = (i) => (["ubre", "cuerno", "nariz", "casco", "penacho"].includes(i.zona) ? 0 : 1) * F.suave(ctx.A * 0.12, ctx.A * 0.3, i.y);
      const base = F.pelaje(ctx, K2, def);
      const cU = F.tono(K2, "#e8b0aa"), cH = F.tono(K2, "#d9cdb6"), cP = F.tono(K2, pel[1] === "#f2efe9" ? "#222" : "#1a1716");
      return (i) => { const o = base(i); if (i.zona === "ubre") o.c = [cU.r, cU.g, cU.b]; if (i.zona === "cuerno") o.c = [cH.r, cH.g, cH.b]; if (i.zona === "penacho") o.c = [cP.r, cP.g, cP.b]; return o; };
    };
  } else if (vr === "cerdo") {
    const color = op.color || "#efb7a8"; colorBase = color;
    const A = 0.85, L = 1.15, HL = 0.36;
    const cab = F.cabezaHerbivora(HL, { craneo: 1.4, hocico: 1.6, morro: 1.0, anchoMorro: 1.2, carrillo: 1.7, ojo: 0.04, lado: 35, color, pitch: 14, pupila: "redonda",
      extras: (ctx, enCab) => { ctx.add(F.cono(enCab(0, -0.03, 0.84), enCab(0, -0.04, 0.96), HL * 0.13, HL * 0.15, { k: HL * 0.03, esc: [1.15, 0.9], zona: "jeta", hueso: "cabeza" })); } });
    cab.hocico.b = [0, -0.03, 0.8];
    S = {
      nombre: "cerdo", alzada: A, largo: L, peso: 150, pata: "ungulado", pie: "pezuna2", grosor: 1.7, grupa: 1.0, escapula: 0.24, caderaBaja: 0.22,
      del: { fr: [0.3, 0.36, 0.22, 0.12], ang: [-20, 2, 6, 44] }, tras: { fr: [0.32, 0.34, 0.26, 0.08], ang: [24, -30, 2, 44] },
      torso: { pecho: { prof: A * 0.62, ancho: A * 0.55, largo: L * 0.6, atras: 0.42 }, vientre: { prof: A * 0.62, ancho: A * 0.58, baja: A * 0.03, largo: 0.45 },
        cadera: { prof: A * 0.55, ancho: A * 0.52, largo: L * 0.36 }, lomo: -A * 0.04, lomoR: A * 0.14, lomoAncho: 1.6, mezcla: 0.12 },
      cuello: { largo: A * 0.16, ang: 12, r0: A * 0.25, r1: A * 0.2, segs: 2, base: 0.45 },
      cabeza: cab,
      cola: { largo: A * 0.22, r0: A * 0.018, r1: A * 0.012, ang: 20, curva: 70, segs: 5 },
      orejas: { forma: "semi", largo: HL * 0.36, ancho: HL * 0.3, grosor: HL * 0.02, pos: [0.22, 0.24, 0.2], rot: [10, 20, 30], color, interior: "#e89c94", copa: 0.3 },
      lengua: "#d87a86", bocaMax: 22, meneo: 20, colorParpado: color, celda: A / 72, rol: "piel", pesoMov: 1.2,
      andares: { caminar: { duty: 0.66, Fr: 0.18 }, trotar: { Fr: 0.6 } },
    };
    S.pintar = (ctx, K2) => { const b = F.pelaje(ctx, K2, { base: color, ruido: 0.03, casco: "#8a6a60", nariz: "#e090a0", vientre: claro(color, 0.15) }); const cJ = F.tono(K2, "#e897a2"); return (i) => { const o = b(i); if (i.zona === "jeta") o.c = [cJ.r, cJ.g, cJ.b]; return o; }; };
  } else {
    // oveja o cabra
    const oveja = vr === "oveja";
    const color = op.color || (oveja ? (op.pelaje === "negra" ? "#2a2624" : "#ece6d8") : "#c9b49a"); colorBase = color;
    const cara = oveja ? (op.pelaje === "negra" ? "#1c1918" : "#2a2422") : color;
    const A = oveja ? 0.75 : 0.7, L = oveja ? 0.9 : 0.82, HL = oveja ? 0.25 : 0.24;
    const cuernos = op.cuernos === null || op.cuernos === undefined ? !oveja : op.cuernos;
    const cab = F.cabezaHerbivora(HL, { craneo: 1.0, hocico: oveja ? 0.95 : 0.85, morro: 0.8, carrillo: 0.9, ojo: 0.06, lado: 55, color: cara, pitch: 45,
      extras: (ctx, enCab) => {
        if (!oveja) ctx.add(F.cono(enCab(0, -0.16, 0.62), enCab(0, -0.42, 0.52), HL * 0.06, HL * 0.02, { k: HL * 0.04, zona: "barba", hueso: "cabeza", ruido: [HL * 0.01, 40 / HL, 2] }));
        if (cuernos) for (const l of [1, -1]) {
          let p = enCab(l * 0.1, 0.22, 0.22);
          for (let j = 0; j < 4; j++) {
            const a = (40 + j * 35) * G, q = p.clone().add(new T3.Vector3(l * 0.03, Math.cos(a), -Math.sin(a)).multiplyScalar(HL * 0.14));
            ctx.add(F.cono(p, q, HL * F.mix(0.05, 0.015, j / 4), HL * F.mix(0.05, 0.015, (j + 1) / 4), { k: HL * 0.01, zona: "cuerno", hueso: "cabeza" })); p = q;
          }
        }
        if (oveja) ctx.add(F.elipsoide(enCab(0, 0.2, 0.18), [HL * 0.2, HL * 0.13, HL * 0.17], { k: HL * 0.05, zona: "lana", hueso: "cabeza", ruido: [HL * 0.025, 26 / HL, 4] }));
      } });
    S = {
      nombre: vr, alzada: A, largo: L, peso: oveja ? 70 : 55, pata: "ungulado", pie: "pezuna2", grosor: oveja ? 0.85 : 0.9, grupa: oveja ? 1.0 : 1.02, escapula: 0.32,
      torso: { pecho: { prof: A * 0.42, ancho: A * 0.3, largo: L * 0.55 }, vientre: { prof: A * 0.4, ancho: A * 0.34 }, cadera: { prof: A * 0.34, ancho: A * 0.3, largo: L * 0.3 }, lomo: 0, lomoR: A * 0.09, mezcla: 0.09 },
      cuello: { largo: A * 0.32, ang: 48, r0: A * 0.1, r1: A * 0.07, segs: 3, base: 0.6 },
      cabeza: cab,
      cola: oveja ? { largo: A * 0.18, r0: A * 0.04, r1: A * 0.03, ang: -70, curva: 0, segs: 3 } : { largo: A * 0.14, r0: A * 0.025, r1: A * 0.015, ang: 55, curva: 10, segs: 3 },
      orejas: oveja ? { forma: "ancha", largo: HL * 0.36, ancho: HL * 0.2, grosor: HL * 0.03, pos: [0.18, 0.12, 0.2], rot: [10, 30, 80], color: cara, interior: "#c9908a", copa: 0.3 }
        : { forma: "ancha", largo: HL * 0.42, ancho: HL * 0.2, grosor: HL * 0.03, pos: [0.18, 0.14, 0.18], rot: [6, 26, 60], color, interior: "#d4a49a", copa: 0.35 },
      lengua: "#c88892", bocaMax: 22, meneo: 26, colorParpado: cara, celda: A / 72,
      andares: { caminar: { Fr: 0.2 }, trotar: { Fr: 0.8 }, correr: { Fr: 3 } },
    };
    if (oveja) {
      S.extras = (ctx) => {        // vellón: volúmenes grumosos sobre el torso, el cuello y los muslos
        const { add, espina, A: A2, cuelloJ, zH, zS, grupaY } = ctx;
        const ru = (s) => ({ k: A2 * 0.05, zona: "lana", ruido: [A2 * 0.03, 15 / A2, s] });
        add(F.elipsoide([0, A2 * 0.8, (zS + zH) / 2], [A2 * 0.28, A2 * 0.26, (zS - zH) * 0.72], Object.assign(ru(3), { hueso: [["lomo", 0.5], ["torax", 0.3], ["pelvis", 0.2]] })));
        add(F.elipsoide([0, grupaY - A2 * 0.18, zH - A2 * 0.06], [A2 * 0.26, A2 * 0.24, A2 * 0.22], Object.assign(ru(4), { hueso: "pelvis" })));
        add(F.elipsoide(cuelloJ[1], [A2 * 0.16, A2 * 0.17, A2 * 0.16], Object.assign(ru(5), { hueso: "cuello1" })));
        void espina;
      };
    }
    S.pintar = (ctx, K2) => {
      const b = F.pelaje(ctx, K2, { base: color, ruido: oveja ? 0.08 : 0.05, casco: "#2a2420", nariz: oveja ? "#2a2020" : "#3a2a26", patas: oveja ? cara : null, patasAlto: 0.32, cabeza: oveja ? cara : null, vientre: oveja ? null : claro(color, 0.3) });
      const cH = F.tono(K2, "#8a7a64"), cL = F.tono(K2, color), cB = F.tono(K2, "#3a3026");
      return (i) => { const o = b(i); if (i.zona === "cuerno") o.c = [cH.r, cH.g, cH.b]; if (i.zona === "lana") { const n = 0.92 + 0.12 * F.ruido3(i.x * 60, i.y * 60, i.z * 60, 2); o.c = [cL.r * n, cL.g * n, cL.b * n]; } if (i.zona === "barba") o.c = [cB.r, cB.g, cB.b]; return o; };
    };
  }
  if (vr === "caballo" && op.pelaje === "pinto") S.patron = { tipo: "grandes", color: "#4a2e1c", escala: 1.6, par: [0.5, 0, 0, 0], semilla: op.semilla };
  if (vr === "caballo" && op.pelaje === "tordo") S.patron = { tipo: "manchas", color: "#f2f0ec", escala: 9, par: [0.3, 0.3, 0.6, 0], semilla: op.semilla };
  if (vr === "vaca" && (!op.pelaje || op.pelaje === "holstein")) S.patron = { tipo: "grandes", color: "#141212", escala: 2.2, par: [0.5, 0, 0, 0], semilla: op.semilla };
  // ---------------------------------------------------------------- REFERENCIA (datos para la migración a la base por secciones)
  // Medidas tomadas de fotos de perfil (Wikimedia Commons, ver `fuente`) y de zoometría estándar, en FRACCIÓN DE LA ALZADA
  // A (cruz al suelo): largo (encuentro del hombro a la nalga), grupa (alto de la grupa), prof (pecho: cruz a esternón),
  // luz (esternón al suelo), cabeza (nuca al morro), cuello (cruz a nuca) y su ángulo (° sobre la horizontal), cola,
  // dorso [u (0 nalga … 1 cruz), alto/A] línea dorsal, vientre [u, alto/A] línea ventral; forma: partes propias y rasgos
  // que la silueta debe mostrar. Aún NO se usan al construir el cuerpo (la base de cuadrúpedos se está rehaciendo).
  const REF = {
    caballo: { fuente: "Red roan Quarter Horse (cropped).jpg", A: 1.6, largo: 1.0, grupa: 1.0, prof: 0.45, luz: 0.55, cabeza: 0.38, cuello: 0.45, cuelloAng: 45, cola: 0.6,
      dorso: [[0, 0.93], [0.15, 1.0], [0.4, 0.96], [0.7, 0.95], [0.9, 0.99], [1, 1.0]], vientre: [[0.15, 0.6], [0.5, 0.5], [0.85, 0.53]],
      forma: "cruz marcada; dorso corto y recto; grupa redonda y musculosa; pecho ancho; cañas finas con corvejón y menudillo marcados; cabeza en cuña con quijada ancha; crin caída a un lado; cola de cerdas desde la base hasta el corvejón" },
    vaca: { fuente: "Holstein Cow (22815045791).jpg", A: 1.45, largo: 1.25, grupa: 1.0, prof: 0.55, luz: 0.45, cabeza: 0.36, cuello: 0.25, cuelloAng: 10, cola: 0.75,
      dorso: [[0, 0.98], [0.2, 1.0], [0.5, 0.99], [0.8, 0.99], [1, 1.0]], vientre: [[0.2, 0.42], [0.5, 0.4], [0.8, 0.48]],
      forma: "línea dorsal recta y horizontal; ganchos (huesos de la cadera) y nalgas angulosos; vientre profundo; ubre grande entre las patas traseras, base a 0,32 A del suelo, 4 pezones; papada; cola fina con borla hasta el corvejón; cabeza larga y estrecha con morro ancho húmedo" },
    cerdo: { fuente: "Cochon domestique (Sus scrofa domesticus) (2).jpg", A: 0.85, largo: 1.4, grupa: 1.02, prof: 0.62, luz: 0.35, cabeza: 0.45, cuello: 0.1, cuelloAng: 0, cola: 0.25,
      dorso: [[0, 0.95], [0.3, 1.03], [0.6, 1.02], [1, 0.98]], vientre: [[0.2, 0.36], [0.5, 0.33], [0.85, 0.38]],
      forma: "cuerpo en barril, lomo levemente arqueado; sin cuello visible; cabeza cónica que termina en jeta plana y redonda con dos fosas; orejas grandes (0,2 A) caídas hacia adelante; patas cortas (luz 0,35 A); cola fina en rizo" },
    oveja: { fuente: "Sheep at Standing Side, Lauder (geograph 2196269).jpg", A: 0.75, largo: 1.2, grupa: 1.0, prof: 0.62, luz: 0.38, cabeza: 0.33, cuello: 0.3, cuelloAng: 35, cola: 0.25,
      dorso: [[0, 0.95], [0.3, 1.02], [0.7, 1.0], [1, 0.98]], vientre: [[0.2, 0.4], [0.5, 0.37], [0.85, 0.4]],
      forma: "vellón en bloque redondeado que llega a la mitad de la caña; patas finas y negras; cara negra (raza de cara negra) sin lana, orejas horizontales; cola corta bajo la lana" },
    cabra: { fuente: "AlpineBoar female 3y right side.jpg", A: 0.75, largo: 1.15, grupa: 1.02, prof: 0.45, luz: 0.55, cabeza: 0.33, cuello: 0.4, cuelloAng: 50, cola: 0.15,
      dorso: [[0, 0.92], [0.2, 1.02], [0.6, 0.98], [1, 1.0]], vientre: [[0.2, 0.55], [0.5, 0.52], [0.85, 0.55]],
      forma: "cuerpo enjuto y anguloso, grupa caída; cuernos que salen de la frente y se curvan atrás; barba bajo la mandíbula; orejas horizontales; cola corta erguida" },
  };
  const api = F.cuadrupedo(K, S, Object.assign({}, op, { claveGeo: "granja|" + JSON.stringify([vr, op.pelaje, op.color, op.cuernos, op.semilla, op.detalle]) }));
  api.referencia = REF[vr] || null;   // medidas de referencia (ver REF)
  const R = api.rig, H = R.huesos;
  api.nombre = nombre;
  api.relinchar = (o) => api.vocal(o, { dur: 0.9, pausa: 0.3, abre: 0.6, alzaCabeza: 22, empuje: -10 });
  api.mugir = (o) => api.vocal(o, { dur: 1.3, pausa: 0.4, abre: 0.5, alzaCabeza: 14, empuje: -4 });
  api.balar = (o) => api.vocal(o, { dur: 0.6, pausa: 0.3, abre: 0.5, alzaCabeza: 10 });
  api.grunir = (o) => api.vocal(o, { dur: 0.35, pausa: 0.2, abre: 0.2, alzaCabeza: 4 });
  api.pastar = (o) => { o = Object.assign({ t0: 0, dur: 4 }, o || {}); api.capa((e, t) => { const w = t < o.t0 || t > o.t0 + o.dur ? 0 : Math.min(1, (t - o.t0) / 0.8, (o.t0 + o.dur - t) / 0.8); if (w) { e.cue[0] += 62 * w; e.cab[0] += 18 * w; e.boca = Math.max(e.boca, 0.15 * w * (0.5 + 0.5 * Math.sin(t * 7))); } }); return { t1: o.t0 + o.dur }; };
  // ---------------------------------------------------------------- montura y jinete (caballo)
  if (vr === "caballo") {
    const zc = H.torax.userData.rest.z + 0.06;
    const top = F.superficie(R.prims.filter((p) => p.op === "u" && p.huesos && !/cuello|cabeza|escapula/.test(p.huesos[0][0])), [0, 1.0, zc], [0, 1, 0], 2).y;
    const seat = new T3.Object3D(); seat.position.set(0, top + 0.1, zc).sub(H.torax.userData.rest); H.torax.add(seat);
    api.puestos.montura = seat;
    if (op.montura) {
      const cM = op.montura === true ? "#5a3420" : op.montura;
      const P = [F.elipsoide([0, top - 0.02, zc], [0.235, 0.1, 0.3], { k: 0.02, zona: "m" }),
        F.elipsoide([0, top + 0.1, zc + 0.24], [0.1, 0.07, 0.07], { k: 0.04, zona: "m" }), F.elipsoide([0, top + 0.09, zc - 0.25], [0.16, 0.06, 0.06], { k: 0.04, zona: "m" }),
        F.elipsoide([0, top + 0.11, zc], [0.15, 0.04, 0.2], { op: "s", k: 0.04 }),
        F.elipsoide([0, top - 0.17, zc], [0.29, 0.19, 0.38], { k: 0.01, zona: "manta" })];
      const cMn = F.tono(K, "#2a3a5a"), cS = F.tono(K, cM);
      const g = F.mallar(P, 0.008, { pintar: (i) => { const c = i.zona === "manta" ? cMn : cS; return { c: [c.r, c.g, c.b] }; } });
      g.deleteAttribute("aPat"); g.translate(-H.torax.userData.rest.x, -H.torax.userData.rest.y, -H.torax.userData.rest.z);
      const m = new T3.Mesh(g, K.mat("cuero", "#ffffff", { vertexColors: true })); m.castShadow = true; H.torax.add(m);
      for (const l of [1, -1]) {       // estribos con su correa
        const est = new T3.Group(); est.position.set(l * 0.27, top - 0.02, zc + 0.02).sub(H.torax.userData.rest); H.torax.add(est);
        const cor = new T3.Mesh(new T3.BoxGeometry(0.03, 0.5, 0.008), K.mat("cuero", cM)); cor.position.y = -0.25; est.add(cor);
        const aro = new T3.Mesh(new T3.TorusGeometry(0.06, 0.008, 6, 16), K.mat("metal")); aro.position.y = -0.52; est.add(aro);
        est.rotation.z = l * 0.12;
      }
      api.partes.montura = m;
    }
    api.montar = function (persona, o) {
      o = o || {};
      const p = persona.api || persona;
      seat.add(p.grupo);
      const pose = { y: 0, cadera: [0, 0, 0], torso: [4, 0, 0], cuello: [0, 0, 0], cabeza: [-6, 0, 0], hombroI: [38, 0, 10], hombroD: [38, 0, 10], codoI: 62, codoD: 62,
        munecaI: [0, 0, 0], munecaD: [0, 0, 0], dedosI: 60, dedosD: 60, piernaI: [38, 0, 34], piernaD: [38, 0, 34], rodillaI: 70, rodillaD: 70, tobilloI: -10, tobilloD: -10 };
      if (p.montado) p.montado(seat, { riendas: Array.isArray(o.riendas) ? o.riendas : [0, 0.2, 0.3], estribos: [1, -1].map((l) => [l * 0.332, -0.636, 0.02]) }); else p.pose(pose);   // persona: piernas a los estribos, manos a las riendas
      p.grupo.position.set(0, 0, 0); p.grupo.rotation.set(0, 0, 0);
      p.grupo.updateMatrixWorld(true);
      const cad = (p.cadera || p.raiz).getWorldPosition(new T3.Vector3()), s0 = seat.getWorldPosition(new T3.Vector3());
      p.grupo.position.y = -(cad.y - s0.y) + (p.montado ? 0.055 : 0.02);
      p.grupo.position.z = -(cad.z - s0.z) * 0;
      api.jinete = p;
      return api;
    };
  }
  void colorBase;
  return api;
});
