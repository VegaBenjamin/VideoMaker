/* BIBLIOTECA · animal_salvaje — animales salvajes articulados a escala real: jirafa (cuello de 7 segmentos, parches
 * procedurales, osiconos), cebra (rayas), rinoceronte (dos cuernos), hipopótamo, oso pardo, oso polar, panda, lobo,
 * zorro y ciervo (cornamenta ramificada). Malla continua con esqueleto; pisadas fijas; cada especie con su andar.
 * Origen en el suelo bajo el centro del cuerpo; frente +z; su izquierda +x. Requiere fauna.js (VMFauna); solo V.
 *
 * const j = VMBiblioteca.crear("animal_salvaje", {en: V, variante: "jirafa"}).api;
 * j.recorrer({puntos: [[0, -15], [3, 15]]}); j.comer({t0: 5});          // cuello abajo/arriba según la especie
 * const o = VMBiblioteca.crear("animal_salvaje", {en: V, variante: "oso_pardo"}).api; o.erguirse({t0: 2}); o.rugir({t0: 3});
 * Parámetros: variante (jirafa | cebra | rinoceronte | hipopotamo | oso_pardo | oso_polar | panda | lobo | zorro |
 *   ciervo) · color · detalle ("alto" | "bajo") · semilla.
 * api (común de VMFauna) — ANIMABLES: cola, boca, orejas, ojos, ladeo · recorrer({puntos, andar: caminar | trotar |
 *   correr | acechar}) · sentarse · echarse · levantarse · capas: rugir · aullar (lobo) · comer({t0, dur}) (jirafa
 *   alza el cuello; el resto pasta) · erguirse({t0, dur}) (osos: de pie en dos patas) · olfatear · mirar · posar ·
 *   colocar · suelo · manada({n, andar, velocidad, rumbo, ancho, fondo}) (copias instanciadas baratas) · puestos · medidas.
 */
VMBiblioteca.definir("animal_salvaje", /*META*/{
  "id": "animal_salvaje",
  "nombre": "Animales salvajes",
  "categoria": "animales",
  "etiquetas": ["jirafa", "cebra", "rinoceronte", "hipopotamo", "oso", "oso pardo", "oso polar", "panda", "lobo", "zorro", "ciervo", "venado", "sabana", "bosque", "animal", "salvaje", "escala"],
  "descripcion": "Jirafa, cebra, rinoceronte, hipopótamo, oso pardo, oso polar, panda, lobo, zorro y ciervo de malla continua articulada, con medidas reales, pelajes procedurales (parches, rayas), cuernos, osiconos y cornamenta; caminan con pisadas fijas, trotan, galopan, pastan, aúllan y los osos se yerguen.",
  "dimensiones": {"alto": 5.5, "largo": 4.2, "ancho": 1.2, "nota": "jirafa 5,5 m de alto (3,3 a la cruz) · cebra 1,35 · rinoceronte 1,7 · hipopótamo 1,5 · oso pardo 1,1 · polar 1,3 · panda 0,75 · lobo 0,8 · zorro 0,4 · ciervo 1,2 m a la cruz"},
  "apoyo": "suelo bajo el centro del cuerpo; frente +z",
  "requiere": ["fauna"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "jirafa", "tipo": "texto", "opciones": ["jirafa", "cebra", "rinoceronte", "hipopotamo", "oso_pardo", "oso_polar", "panda", "lobo", "zorro", "ciervo"]},
    "color": {"defecto": null, "tipo": "color"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "semilla": {"defecto": 13, "tipo": "numero"}
  },
  "variantes": ["jirafa", "cebra", "rinoceronte", "hipopotamo", "oso_pardo", "oso_polar", "panda", "lobo", "zorro", "ciervo"],
  "presets": {"jirafa": {"variante": "jirafa"}, "cebra": {"variante": "cebra"}, "rinoceronte": {"variante": "rinoceronte"}, "hipopotamo": {"variante": "hipopotamo"},
    "oso_pardo": {"variante": "oso_pardo"}, "oso_polar": {"variante": "oso_polar"}, "panda": {"variante": "panda"}, "lobo": {"variante": "lobo"}, "zorro": {"variante": "zorro"}, "ciervo": {"variante": "ciervo"}},
  "animaciones": ["recorrer", "sentarse", "echarse", "levantarse", "comer", "erguirse", "rugir", "aullar", "olfatear", "menearCola", "mirar", "parpadeo"],
  "muestras": [
    {"titulo": "jirafa", "opciones": {"variante": "jirafa"}, "vista": {"az": 35, "el": 6}},
    {"titulo": "cebra", "opciones": {"variante": "cebra"}, "vista": {"az": 35, "el": 8}},
    {"titulo": "rinoceronte", "opciones": {"variante": "rinoceronte"}, "vista": {"az": 35, "el": 8}},
    {"titulo": "hipopótamo", "opciones": {"variante": "hipopotamo"}, "vista": {"az": 35, "el": 10}},
    {"titulo": "oso pardo", "opciones": {"variante": "oso_pardo"}, "vista": {"az": 35, "el": 8}},
    {"titulo": "oso polar · camina", "opciones": {"variante": "oso_polar"}, "llamar": ["posar", "caminar", 0.3], "vista": {"az": 90, "el": 4}},
    {"titulo": "panda · sentado", "opciones": {"variante": "panda"}, "llamar": ["posar", "sentado"], "vista": {"az": 30, "el": 8}},
    {"titulo": "lobo", "opciones": {"variante": "lobo"}, "vista": {"az": 35, "el": 8}},
    {"titulo": "zorro", "opciones": {"variante": "zorro"}, "vista": {"az": 35, "el": 10}},
    {"titulo": "ciervo", "opciones": {"variante": "ciervo"}, "vista": {"az": 35, "el": 8}}
  ]
}/*FIN_META*/, function (K, op) {
  const F = window.VMFauna, T3 = window.THREE, G = Math.PI / 180;
  const vr = op.variante || "jirafa";
  const claro = (c, k, a) => "#" + new T3.Color(c).lerp(new T3.Color(a || "#f2ece2"), k).getHexString();
  const osc = (c, k) => "#" + new T3.Color(c).multiplyScalar(k).getHexString();
  let S, nombre = vr.replace("_", " ");
  const herb = (HL, o) => F.cabezaHerbivora(HL, o);
  if (vr === "jirafa") {
    const color = op.color || "#f0e2c4", A = 3.3, L = 1.85, HL = 0.62;
    const cab = herb(HL, { craneo: 0.95, hocico: 0.85, morro: 0.95, carrillo: 0.9, ojo: 0.06, lado: 58, color, pitch: 38,
      extras: (ctx, enCab) => {
        for (const l of [1, -1]) {
          ctx.add(F.cono(enCab(l * 0.08, 0.2, 0.12), enCab(l * 0.11, 0.42, 0.08), HL * 0.04, HL * 0.035, { k: HL * 0.04, zona: "osicono", hueso: "cabeza" }));
          ctx.add(F.esfera(enCab(l * 0.11, 0.43, 0.08), HL * 0.05, { k: HL * 0.02, zona: "osicono_punta", hueso: "cabeza" }));
        }
      } });
    S = {
      nombre: "jirafa", alzada: A, largo: L, peso: 1200, pata: "ungulado", pie: "pezuna2", grosor: 0.55, grupa: 0.8, escapula: 0.26, caderaBaja: 0.18,
      del: { fr: [0.26, 0.4, 0.25, 0.09], ang: [-22, 2, 0, 40] }, tras: { fr: [0.3, 0.36, 0.28, 0.06], ang: [30, -34, -2, 44] },
      torso: { pecho: { prof: A * 0.35, ancho: A * 0.21, largo: L * 0.62, atras: 0.38 }, vientre: { prof: A * 0.28, ancho: A * 0.21 }, cadera: { prof: A * 0.26, ancho: A * 0.19, largo: L * 0.3, inclina: 0.5 },
        lomo: 0, lomoR: A * 0.05, mezcla: 0.06, cruz: A * 0.02 },
      cuello: { largo: A * 0.58, ang: 62, curva: 4, r0: A * 0.11, r1: A * 0.045, segs: 7, base: 0.82, esc: 0.62 },
      cabeza: cab,
      cola: { largo: A * 0.28, r0: A * 0.012, r1: A * 0.007, ang: -78, curva: 0, segs: 5 },
      orejas: { forma: "ancha", largo: HL * 0.3, ancho: HL * 0.14, grosor: HL * 0.02, pos: [0.15, 0.16, 0.14], rot: [10, 30, 70], color, interior: "#e7d6c0", copa: 0.4 },
      lengua: "#3a2a3a", bocaMax: 20, meneo: 10, colorParpado: "#7a4a2a", celda: A / 95, cabeceoCuello: 3, pesoMov: 1.4,
      andares: { caminar: { duty: 0.66, fases: [0, 0.08, 0.5, 0.58], Fr: 0.16, cabeceo: 1.6 }, correr: { Fr: 2.2, fases: [0, 0.1, 0.55, 0.65], flex: 3 } },
    };
    S.extras = (ctx) => {
      const { add, cuelloJ, colaJ, A: A2 } = ctx, n = cuelloJ.length - 1;
      for (let i = 0; i < n; i++) {
        const a = cuelloJ[i], b = cuelloJ[i + 1], d = b.clone().sub(a).normalize(), up = new T3.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize();
        const r0 = F.mix(S.cuello.r0, S.cuello.r1, Math.pow(i / n, 0.8)), r1 = F.mix(S.cuello.r0, S.cuello.r1, Math.pow((i + 1) / n, 0.8));
        add(F.cono(a.clone().addScaledVector(up, r0 * 0.92), b.clone().addScaledVector(up, r1 * 0.9), A2 * 0.014, A2 * 0.012, { k: A2 * 0.01, esc: [0.4, 1], arriba: up.toArray(), zona: "crin", hueso: "cuello" + i }));
      }
      add(F.elipsoide(colaJ[colaJ.length - 1], [A2 * 0.016, A2 * 0.045, A2 * 0.016], { k: A2 * 0.01, zona: "penacho", hueso: "cola" + (colaJ.length - 2), ruido: [A2 * 0.004, 60 / A2, 2] }));
    };
    S.pintar = (ctx, K2) => {
      const b = F.pelaje(ctx, K2, { base: color, ruido: 0.04, casco: "#2a2420", nariz: "#3a2a24", vientre: claro(color, 0.4), vientreFuerza: 0.6 });
      const cO = F.tono(K2, "#3a2a20"), cC = F.tono(K2, "#6a4022");
      return (i) => {
        const o = b(i);
        if (i.zona === "osicono_punta" || i.zona === "penacho") o.c = [cO.r, cO.g, cO.b];
        if (i.zona === "crin") o.c = [cC.r, cC.g, cC.b];
        o.m = (["osicono_punta", "penacho", "crin", "nariz", "casco"].includes(i.zona) ? 0 : 1) * F.suave(ctx.A * 0.12, ctx.A * 0.3, i.y);
        return o;
      };
    };
    S.patron = { tipo: "jirafa", color: "#7a4520", escala: 3.4, par: [0.1, 0.35, 0, 0], semilla: op.semilla };
  } else if (vr === "cebra") {
    const color = op.color || "#f1eee8", A = 1.35, L = 1.4, HL = 0.52;
    const cab = herb(HL, { craneo: 1.0, hocico: 0.95, morro: 0.95, carrillo: 1.1, ojo: 0.05, lado: 60, color, pitch: 50 });
    S = {
      nombre: "cebra", alzada: A, largo: L, peso: 350, pata: "ungulado", pie: "casco", grosor: 1.0, grupa: 0.98, escapula: 0.32, caderaBaja: 0.24, triceps: true,
      torso: { pecho: { prof: A * 0.44, ancho: A * 0.32, largo: L * 0.56, atras: 0.42 }, vientre: { prof: A * 0.4, ancho: A * 0.36 }, cadera: { prof: A * 0.36, ancho: A * 0.33, largo: L * 0.32 }, lomo: A * 0.02, lomoR: A * 0.08, mezcla: 0.08 },
      cuello: { largo: A * 0.42, ang: 45, curva: 8, r0: A * 0.13, r1: A * 0.08, segs: 4, base: 0.62, esc: 0.62 },
      cabeza: cab,
      cola: { largo: A * 0.42, r0: A * 0.025, r1: A * 0.015, ang: -70, curva: 0, segs: 5 },
      orejas: { forma: "erguida", largo: HL * 0.3, ancho: HL * 0.17, grosor: HL * 0.02, pos: [0.1, 0.24, 0.12], rot: [-5, 18, 10], color, interior: "#e6e0d8", copa: 0.5, puntaOscura: "#151212" },
      lengua: "#c0747a", bocaMax: 22, colorParpado: "#1a1616", celda: A / 80, cabeceoCuello: 2,
      andares: { caminar: { duty: 0.62 }, correr: { Fr: 4, fases: [0, 0.12, 0.45, 0.58] } },
    };
    S.extras = (ctx) => {
      const { add, cuelloJ, colaJ, enCab, A: A2 } = ctx, n = cuelloJ.length - 1;
      for (let i = 0; i < n; i++) {
        const a = cuelloJ[i], b = cuelloJ[i + 1], d = b.clone().sub(a).normalize(), up = new T3.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize();
        const r0 = F.mix(S.cuello.r0, S.cuello.r1, i / n), r1 = F.mix(S.cuello.r0, S.cuello.r1, (i + 1) / n);
        add(F.cono(a.clone().addScaledVector(up, r0 * 1.0), b.clone().addScaledVector(up, r1 * 1.0), A2 * 0.05, A2 * 0.045, { k: A2 * 0.02, esc: [0.3, 1], arriba: up.toArray(), zona: "crin", hueso: "cuello" + i }));
      }
      add(F.elipsoide(colaJ[colaJ.length - 1], [A2 * 0.02, A2 * 0.07, A2 * 0.02], { k: A2 * 0.015, zona: "penacho", hueso: "cola" + (colaJ.length - 2), ruido: [A2 * 0.005, 60 / A2, 2] }));
      void enCab;
    };
    S.pintar = (ctx, K2) => {
      const b = F.pelaje(ctx, K2, { base: color, ruido: 0.03, casco: "#1e1a18", nariz: "#1c1818" });
      const cN = F.tono(K2, "#151212");
      return (i) => {
        const o = b(i);
        if (i.zona === "penacho") o.c = [cN.r, cN.g, cN.b];
        o.m = ["nariz", "casco", "penacho", "ollar"].includes(i.zona) ? 0 : 1;
        const w = F.suave(ctx.yS * 0.8, ctx.yS * 0.5, i.y), fr = F.suave(0.35, 0.8, i.nz) * F.suave(ctx.zS - 0.1, ctx.zS + 0.1, i.z) * (1 - w);
        o.s = F.mix(F.mix(i.z, Math.abs(i.x) * 1.6 + ctx.zS, fr), i.y * 1.4, w);
        return o;
      };
    };
    S.patron = { tipo: "rayas", color: "#151212", escala: 8.5, par: [1.2, 0.6, 0.48, 0.0], semilla: op.semilla };
  } else if (vr === "rinoceronte" || vr === "hipopotamo") {
    const rino = vr === "rinoceronte";
    const color = op.color || (rino ? "#8a8680" : "#6f5f60"), A = rino ? 1.7 : 1.5, L = rino ? 2.4 : 2.6, HL = rino ? 0.85 : 0.85;
    const cab = herb(HL, rino ? { craneo: 1.25, hocico: 1.15, morro: 1.1, anchoMorro: 1.25, carrillo: 1.1, ojo: 0.028, lado: 70, color, pitch: 26, pupila: "redonda",
      extras: (ctx, enCab) => {
        ctx.add(F.cono(enCab(0, 0.05, 0.84), enCab(0, 0.62, 1.02), HL * 0.11, HL * 0.012, { k: HL * 0.04, zona: "cuerno", hueso: "cabeza" }));
        ctx.add(F.cono(enCab(0, 0.15, 0.64), enCab(0, 0.38, 0.62), HL * 0.08, HL * 0.012, { k: HL * 0.04, zona: "cuerno", hueso: "cabeza" }));
      } } : { craneo: 1.45, hocico: 1.75, morro: 1.6, anchoMorro: 1.55, carrillo: 1.5, ojo: 0.04, lado: 40, color, pitch: 12, pupila: "redonda",
      extras: (ctx, enCab) => { for (const l of [1, -1]) ctx.add(F.elipsoide(enCab(l * 0.2, 0.24, 0.42), [HL * 0.09, HL * 0.07, HL * 0.09], { k: HL * 0.06, zona: "frente", hueso: "cabeza" })); } });
    if (!rino) cab.ojos.c = [0.2, 0.26, 0.42];
    S = {
      nombre: vr, alzada: A, largo: L, peso: rino ? 2300 : 1500, pata: "columna", pie: "elefante", grosor: rino ? 0.95 : 0.95, grupa: rino ? 1.0 : 0.98, escapula: rino ? 0.28 : 0.36, caderaBaja: rino ? 0.26 : 0.3,
      torso: { pecho: { prof: A * (rino ? 0.58 : 0.74), ancho: A * (rino ? 0.5 : 0.66), largo: L * 0.58, atras: 0.4 }, vientre: { prof: A * (rino ? 0.6 : 0.78), ancho: A * (rino ? 0.56 : 0.7), baja: A * (rino ? 0.04 : 0.06) },
        cadera: { prof: A * (rino ? 0.46 : 0.55), ancho: A * (rino ? 0.46 : 0.6), largo: L * 0.34 }, lomo: rino ? -A * 0.02 : -A * 0.05, lomoR: A * 0.13, lomoAncho: 1.7, mezcla: 0.1, cruz: A * 0.04 },
      cuello: { largo: A * 0.16, ang: rino ? -12 : 0, r0: A * (rino ? 0.26 : 0.32), r1: A * (rino ? 0.21 : 0.28), segs: 2, base: 0.55 },
      cabeza: cab,
      cola: { largo: A * 0.32, r0: A * 0.03, r1: A * 0.012, ang: -76, curva: 0, segs: 4 },
      orejas: rino ? { forma: "erguida", largo: HL * 0.2, ancho: HL * 0.13, grosor: HL * 0.02, pos: [0.14, 0.24, 0.12], rot: [-5, 20, 15], color, interior: "#a09088", copa: 0.6 }
        : { forma: "redonda", largo: HL * 0.08, ancho: HL * 0.1, grosor: HL * 0.02, pos: [0.2, 0.3, 0.26], rot: [-10, 20, 20], color, interior: "#c08a8a", copa: 0.3 },
      lengua: "#b07078", bocaMax: rino ? 18 : 60, colorParpado: color, celda: A / 75, rol: "piel", pesoMov: 1.8,
      andares: { caminar: { duty: 0.7, Fr: 0.15, bote: 0.006 }, trotar: { Fr: 0.6, bote: 0.012 }, correr: { Fr: 1.6, bote: 0.02 } },
    };
    S.pintar = (ctx, K2) => {
      const b = F.pelaje(ctx, K2, { base: color, ruido: 0.07, casco: "#3a3430", nariz: rino ? "#5a5650" : "#8a6060", vientre: rino ? null : "#b88880", vientreFuerza: 0.6 });
      const cH = F.tono(K2, "#7a7268");
      return (i) => { const o = b(i); if (i.zona === "cuerno") o.c = [cH.r, cH.g, cH.b]; o.m = i.zona === "cuerno" ? 0 : 0.5; o.s = i.y * 0.8 + i.z * 0.6; return o; };
    };
    S.patron = { tipo: "rayas", color: osc(color, 0.72), escala: 6, par: [3, 1.3, 0.08, 0.3], semilla: op.semilla };
  } else if (vr === "oso_pardo" || vr === "oso_polar" || vr === "panda") {
    const pol = vr === "oso_polar", pan = vr === "panda";
    const color = op.color || (pol ? "#ece6d6" : pan ? "#f1eee8" : "#6b4a2e");
    const A = pol ? 1.3 : pan ? 0.75 : 1.1, L = pol ? 1.6 : pan ? 0.95 : 1.4, HL = pol ? 0.4 : pan ? 0.34 : 0.44;
    const cab = F.cabezaCanina(HL, { hoc: pol ? 0.48 : pan ? 0.34 : 0.42, an: pol ? 1.0 : pan ? 1.4 : 1.25, pr: pan ? 1.2 : 1.25, color: pan ? "#1c1818" : color, ojo: pan ? 0.045 : 0.04, iris: "#3a2414" });
    cab.craneo.r[1] = 0.26; cab.mejillas.r = [0.14 * (pan ? 1.5 : 1.25), 0.13, 0.13];
    S = {
      nombre: vr, alzada: A, largo: L, peso: pol ? 450 : pan ? 100 : 300, pata: "plantigrado", pie: "almohadilla", grosor: pan ? 1.35 : 1.3, grupa: pol ? 1.02 : 0.96, escapula: 0.3, pieLargo: 1.4,
      torso: { pecho: { prof: A * 0.56, ancho: A * 0.5, largo: L * 0.58 }, vientre: { prof: A * 0.54, ancho: A * 0.52, baja: A * 0.03 }, cadera: { prof: A * 0.48, ancho: A * 0.48, largo: L * 0.34 },
        lomo: -A * 0.02, lomoR: A * 0.12, lomoAncho: 1.6, mezcla: 0.12, cruz: pol || pan ? A * 0.02 : A * 0.06 },
      cuello: { largo: A * (pol ? 0.36 : 0.2), ang: pol ? 18 : 24, r0: A * 0.24, r1: A * (pol ? 0.15 : 0.19), segs: 3, base: 0.6 },
      cabeza: cab,
      cola: { largo: A * 0.1, r0: A * 0.035, r1: A * 0.025, ang: -40, curva: 0, segs: 2 },
      orejas: { forma: "redonda", largo: HL * (pan ? 0.28 : 0.2), ancho: HL * (pan ? 0.3 : 0.22), grosor: HL * 0.03, pos: [0.2, 0.3, 0.26], rot: [-6, 20, 20], color: pan ? "#1c1818" : color, interior: pan ? "#2a2626" : osc(color, 0.8), copa: 0.4 },
      lengua: "#b06070", dientes: { r: 0.022, largo: 0.1 }, bocaMax: 36, colorParpado: pan ? "#1c1818" : color, celda: A / 72, pesoMov: 1.5, ruido: 0.04,
      andares: { caminar: { duty: 0.68, Fr: 0.16, bote: 0.008, cabeceo: 2 }, trotar: { Fr: 0.6 }, correr: { Fr: 2.2, flex: 8 } },
    };
    if (!pol && !pan) S.extras = (ctx) => { ctx.add(F.elipsoide([0, ctx.A * 0.98, ctx.zS - ctx.A * 0.08], [ctx.A * 0.16, ctx.A * 0.1, ctx.A * 0.2], { k: ctx.A * 0.08, zona: "lomo", hueso: "cruz" })); };
    S.pintar = (ctx, K2) => {
      const b = F.pelaje(ctx, K2, { base: color, ruido: 0.07, nariz: "#1a1616", vientre: pol ? "#f4f0e6" : null, hocico: pol ? null : pan ? null : "#8a6a4a", casco: "#2a2220" });
      if (!pan) return b;
      const N = F.tono(K2, "#1c1818"), PATA = new Set(["brazo", "antebrazo", "pata", "dedo", "pierna", "muslo", "hombro"]);
      return (i) => {
        const o = b(i);
        let neg = PATA.has(i.zona) ? 1 : 0;
        const banda = F.suave(ctx.A * 0.12, ctx.A * 0.05, Math.abs(i.z - (ctx.zS - ctx.A * 0.08))) * F.suave(ctx.A * 0.55, ctx.A * 0.7, i.y);
        neg = Math.max(neg, banda);
        const v = new T3.Vector3(i.x, i.y, i.z).sub(ctx.Hj), yh = v.dot(ctx.ey) / HL, zh = v.dot(ctx.ez) / HL, xh = Math.abs(i.x) / HL;
        const parche = 1 - F.suave(0.9, 1.1, Math.hypot((xh - 0.17) / 0.11, (yh - 0.11) / 0.08, (zh - 0.6) / 0.25));
        if (["craneo", "frente", "mejilla", "hocico"].includes(i.zona)) neg = Math.max(neg, parche);
        if (i.zona === "nariz") neg = 1;
        o.c = [F.mix(o.c[0], N.r, neg), F.mix(o.c[1], N.g, neg), F.mix(o.c[2], N.b, neg)];
        return o;
      };
    };
  } else if (vr === "lobo" || vr === "zorro") {
    const zo = vr === "zorro";
    const color = op.color || (zo ? "#c4622a" : "#7e7770");
    const A = zo ? 0.4 : 0.8, L = zo ? 0.48 : 0.92, HL = zo ? 0.15 : 0.28;
    const cab = F.cabezaCanina(HL, { hoc: zo ? 0.56 : 0.52, an: zo ? 0.95 : 1.05, pr: zo ? 0.78 : 1.0, color, ojo: zo ? 0.05 : 0.045, iris: zo ? "#c08a2a" : "#c9a03a" });
    S = {
      nombre: vr, alzada: A, largo: L, peso: zo ? 6 : 45, pata: "digitigrado", grosor: zo ? 0.95 : 1.05, grupa: 0.97, escapula: 0.3,
      torso: { pecho: { prof: A * 0.47, ancho: A * 0.3, largo: L * 0.56 }, vientre: { prof: A * 0.3, ancho: A * 0.27 }, cadera: { prof: A * 0.34, ancho: A * 0.3, largo: L * 0.32 }, lomo: 0, lomoR: A * 0.08, mezcla: 0.08 },
      cuello: { largo: A * 0.3, ang: 40, r0: A * 0.15, r1: A * 0.1, segs: 3, base: 0.55 },
      cabeza: cab,
      cola: { largo: A * (zo ? 0.95 : 0.6), r0: A * (zo ? 0.08 : 0.06), r1: A * (zo ? 0.07 : 0.05), ang: -40, curva: 4, segs: 6, ruido: [A * 0.01, 60 / A, 3] },
      orejas: { forma: "erguida", largo: HL * (zo ? 0.55 : 0.42), ancho: HL * (zo ? 0.42 : 0.32), grosor: HL * 0.025, pos: [0.16, 0.27, 0.3], rot: [-8, 18, 14], color: zo ? "#2a1e18" : color, interior: "#e6d8c8", copa: 0.45 },
      lengua: "#d07080", dientes: { r: 0.022, largo: 0.1 }, bocaMax: 36, colorParpado: color, celda: A / 72,
      andares: { trotar: { Fr: 1.0 }, correr: { Fr: 5, flex: 12 } },
    };
    S.pintar = (ctx, K2) => {
      const def = zo ? { base: color, vientre: "#f2ebe0", vientreFuerza: 1, patas: "#231a16", patasAlto: 0.32, pecho: "#f2ebe0", ruido: 0.05 }
        : { base: color, vientre: "#d9d2c6", vientreFuerza: 0.9, dorso: "#4a4440", dorsoBajo: 0.82, ruido: 0.09 };
      const b = F.pelaje(ctx, K2, def);
      const cB = F.tono(K2, "#f2ebe0");
      return (i) => {
        const o = b(i);
        if (zo && i.zona === "cola") { const u = F.suave(0.8, 0.9, (ctx.colaJ[0].z - i.z) / (ctx.colaJ[0].z - ctx.colaJ[ctx.colaJ.length - 1].z)); o.c = [F.mix(o.c[0], cB.r, u), F.mix(o.c[1], cB.g, u), F.mix(o.c[2], cB.b, u)]; }
        if (["labio", "mandibula"].includes(i.zona) || (i.zona === "mejilla" && i.ny < 0.2)) o.c = [F.mix(o.c[0], cB.r, 0.75), F.mix(o.c[1], cB.g, 0.75), F.mix(o.c[2], cB.b, 0.75)];
        return o;
      };
    };
  } else {
    // ciervo
    const color = op.color || "#8a5a36", A = 1.2, L = 1.3, HL = 0.42;
    const cab = herb(HL, { craneo: 0.95, hocico: 0.8, morro: 0.85, carrillo: 0.85, ojo: 0.06, lado: 58, color, pitch: 40,
      extras: (ctx, enCab) => {
        for (const l of [1, -1]) {      // cornamenta: rama principal hacia atrás, afuera y arriba; puntas hacia adelante
          let p = enCab(l * 0.12, 0.26, 0.24), dir = new T3.Vector3(l * 0.5, 0.75, -0.45).normalize();
          // ciervo rojo adulto (referencia): asta ≈ 2,2 largos de cabeza, apertura ≈ 1,6, candil basal y de hielo hacia
          // adelante, otro a media asta y corona de 3 puntas
          const largo = HL * 2.2, n = 6;
          for (let j = 0; j < n; j++) {
            const q = p.clone().addScaledVector(dir, largo / n);
            ctx.add(F.cono(p, q, HL * F.mix(0.075, 0.035, j / n), HL * F.mix(0.075, 0.035, (j + 1) / n), { k: HL * 0.015, zona: "asta", hueso: "cabeza" }));
            if (j === 0 || j === 1 || j === 3) { const t = q.clone().addScaledVector(new T3.Vector3(l * 0.08, j === 3 ? 0.5 : 0.25, 1).normalize(), HL * (j === 3 ? 0.4 : 0.5)); ctx.add(F.cono(q, t, HL * 0.04, HL * 0.012, { k: HL * 0.015, zona: "asta", hueso: "cabeza" })); }
            if (j === n - 1) for (const [dx, dy, dz] of [[0.3, 0.8, 0.5], [-0.2, 0.9, 0.2], [0.1, 0.7, -0.5]]) ctx.add(F.cono(q, q.clone().add(new T3.Vector3(l * dx, dy, dz).normalize().multiplyScalar(HL * 0.35)), HL * 0.035, HL * 0.012, { k: HL * 0.015, zona: "asta", hueso: "cabeza" }));
            dir.add(new T3.Vector3(0, 0.12, 0.3)).normalize(); p = q;
          }
          ctx.add(F.cono(p, p.clone().add(new T3.Vector3(l * 0.12, 0.3, 0.1).multiplyScalar(HL)), HL * 0.03, HL * 0.012, { k: HL * 0.015, zona: "asta", hueso: "cabeza" }));
        }
      } });
    S = {
      nombre: "ciervo", alzada: A, largo: L, peso: 180, pata: "ungulado", pie: "pezuna2", grosor: 0.78, grupa: 1.02, escapula: 0.32,
      torso: { pecho: { prof: A * 0.42, ancho: A * 0.28, largo: L * 0.56 }, vientre: { prof: A * 0.36, ancho: A * 0.3 }, cadera: { prof: A * 0.34, ancho: A * 0.28, largo: L * 0.3 }, lomo: 0, lomoR: A * 0.07, mezcla: 0.08 },
      cuello: { largo: A * 0.45, ang: 55, r0: A * 0.11, r1: A * 0.07, segs: 4, base: 0.62, esc: 0.7 },
      cabeza: cab,
      cola: { largo: A * 0.12, r0: A * 0.03, r1: A * 0.02, ang: -50, curva: 0, segs: 2 },
      orejas: { forma: "ancha", largo: HL * 0.42, ancho: HL * 0.24, grosor: HL * 0.02, pos: [0.15, 0.18, 0.16], rot: [-10, 28, 45], color, interior: "#e6d6c6", copa: 0.45 },
      lengua: "#c07080", bocaMax: 22, colorParpado: color, celda: A / 80, cabeceoCuello: 2,
      andares: { correr: { Fr: 5, fases: [0, 0.05, 0.5, 0.55], duty: 0.25, flex: 6 } },
    };
    S.pintar = (ctx, K2) => {
      const b = F.pelaje(ctx, K2, { base: color, vientre: claro(color, 0.5), vientreFuerza: 0.8, ruido: 0.05, casco: "#2a2420", nariz: "#2a2220" });
      const cA = F.tono(K2, "#d8c8a8"), cAo = F.tono(K2, "#6a5238"), cR = F.tono(K2, "#efe6d4");
      return (i) => {
        const o = b(i);
        if (i.zona === "asta") { const u = F.suave(ctx.Hj.y + HL * 0.4, ctx.Hj.y + HL * 1.4, i.y); const c = cAo.clone().lerp(cA, u); o.c = [c.r, c.g, c.b]; }
        if (i.zona === "cadera" && i.nz < -0.4) o.c = [F.mix(o.c[0], cR.r, 0.8), F.mix(o.c[1], cR.g, 0.8), F.mix(o.c[2], cR.b, 0.8)];
        return o;
      };
    };
  }
  // ---------------------------------------------------------------- REFERENCIA (datos para la migración a la base por secciones)
  // Igual que en animal_granja: fracciones de la alzada A medidas sobre fotos de perfil (fuente) y zoometría estándar.
  // Aún NO se usan al construir el cuerpo (la base de cuadrúpedos se está rehaciendo).
  const REF = {
    jirafa: { fuente: "Giraffes (Giraffa camelopardalis) pair browsing (52723580529).jpg", A: 3.3, alto: 5.2, largo: 0.58, grupa: 0.8, prof: 0.35, luz: 0.6, cabeza: 0.2, cuello: 0.58, cuelloAng: 58, cola: 0.3,
      dorso: [[0, 0.8], [0.5, 0.9], [1, 1.0]], forma: "lomo muy inclinado de la cruz a la grupa; patas delanteras más largas; cuello largo y grueso en la base con crin corta; osiconos; cola con borla" },
    cebra: { fuente: "Plains Zebra in Rotterdam.jpg", A: 1.35, largo: 1.05, grupa: 0.98, prof: 0.48, luz: 0.52, cabeza: 0.45, cuello: 0.4, cuelloAng: 40, cola: 0.55,
      forma: "más compacta y de patas más cortas y robustas que el caballo; cabeza grande; crin ERECTA rayada; orejas grandes redondeadas; rayas verticales en el cuerpo que se vuelven horizontales en patas y grupa" },
    rinoceronte: { fuente: "Male White rhinoceros walking, Kalahari (Giles Laurent).jpg", A: 1.75, largo: 1.9, grupa: 0.92, prof: 0.62, luz: 0.38, cabeza: 0.45, cuello: 0.2, cuelloAng: -25, cola: 0.3,
      dorso: [[0, 0.9], [0.5, 0.88], [0.85, 0.98], [1, 1.0]], forma: "joroba muscular en la nuca; cabeza larga llevada baja; cuerno anterior 0,35 A, posterior 0,15 A; pliegues de piel en hombro y muslo; patas cortas columnares de tres dedos" },
    hipopotamo: { fuente: "Hippopotamus (Hippopotamus amphibius) juvenile Kruger.jpg", A: 1.5, largo: 2.3, grupa: 0.98, prof: 0.75, luz: 0.25, cabeza: 0.5, cuello: 0.12, cuelloAng: 0, cola: 0.2,
      forma: "barril enorme casi a ras del suelo (luz 0,25 A); patas muy cortas; cabeza enorme y cuadrada con morro ancho; ojos, orejas y narinas en la parte de arriba de la cabeza" },
    oso_pardo: { fuente: "Brown bear (Ursus arctos) walking at Bronx Zoo.jpg", A: 1.1, largo: 1.75, grupa: 0.9, prof: 0.55, luz: 0.45, cabeza: 0.4, cuello: 0.25, cuelloAng: 10, cola: 0.08,
      dorso: [[0, 0.88], [0.5, 0.92], [0.85, 1.05], [1, 1.0]], forma: "JOROBA en la cruz (punto más alto); frente en plato (perfil cóncavo); orejas pequeñas y redondas; patas gruesas plantígradas con garras largas; pelaje desgreñado" },
    oso_polar: { fuente: "Ursus maritimus walks over ice.jpg", A: 1.3, largo: 1.9, grupa: 1.05, prof: 0.5, luz: 0.5, cabeza: 0.35, cuello: 0.35, cuelloAng: 15, cola: 0.06,
      forma: "sin joroba, grupa igual o más alta que la cruz; cuello largo; cabeza pequeña y alargada con perfil romano; patas grandes peludas" },
    panda: { fuente: "(sin foto: zoometría estándar)", A: 0.75, largo: 1.6, grupa: 0.95, prof: 0.55, luz: 0.45, cabeza: 0.45, cuello: 0.15, cuelloAng: 10, cola: 0.1,
      forma: "cabeza grande y redonda; parches negros en ojos (lágrima inclinada), orejas, patas y banda que cruza los hombros" },
    lobo: { fuente: "Canis lupus standing in snow.jpg", A: 0.8, largo: 1.25, grupa: 0.98, prof: 0.45, luz: 0.55, cabeza: 0.33, cuello: 0.3, cuelloAng: 35, cola: 0.55,
      forma: "pecho estrecho y profundo; patas largas; hocico largo; orejas erguidas 0,12 A; collar de pelo en el cuello; cola poblada colgando hasta el corvejón" },
    zorro: { fuente: "Red Fox By Stream Central Massachusetts.jpg", A: 0.4, largo: 1.6, grupa: 1.0, prof: 0.45, luz: 0.5, cabeza: 0.4, cuello: 0.3, cuelloAng: 35, cola: 1.0,
      forma: "hocico fino y largo; orejas grandes triangulares 0,2 A con dorso negro; patas negras; cola tan larga como el cuerpo, muy poblada, punta blanca; garganta y pecho blancos" },
    ciervo: { fuente: "Red deer Bushy Park.jpg", A: 1.2, largo: 1.1, grupa: 1.0, prof: 0.45, luz: 0.55, cabeza: 0.38, cuello: 0.5, cuelloAng: 50, cola: 0.12,
      forma: "cuello grueso con melena en el macho; astas ≈ 2,2 largos de cabeza con candiles basal y de hielo hacia adelante y corona; patas largas y finas; espejo claro en la nalga" },
  };
  const api = F.cuadrupedo(K, S, Object.assign({}, op, { claveGeo: "salvaje|" + JSON.stringify([vr, op.color, op.semilla, op.detalle]) }));
  api.referencia = REF[vr] || null;   // medidas de referencia (ver REF)
  api.nombre = { jirafa: "jirafa", cebra: "cebra", rinoceronte: "rinoceronte", hipopotamo: "hipopótamo", oso_pardo: "oso pardo", oso_polar: "oso polar", panda: "panda", lobo: "lobo", zorro: "zorro", ciervo: "ciervo" }[vr] || nombre;
  api.rugir = (o) => api.vocal(o, { dur: 1.0, pausa: 0.4, abre: 1, alzaCabeza: 6, empuje: 10, orejas: -0.6 });
  api.aullar = (o) => api.vocal(o, { dur: 2.2, pausa: 0.6, abre: 0.5, alzaCabeza: 55, empuje: -30 });
  api.comer = (o) => {
    o = Object.assign({ t0: 0, dur: 4 }, o || {});
    const arriba = vr === "jirafa";
    api.capa((e, t) => { const w = t < o.t0 || t > o.t0 + o.dur ? 0 : Math.min(1, (t - o.t0) / 0.9, (o.t0 + o.dur - t) / 0.9); if (!w) return;
      if (arriba) { e.cue[0] -= 22 * w; e.cab[0] -= 26 * w; } else { e.cue[0] += 60 * w; e.cab[0] += 16 * w; }
      e.boca = Math.max(e.boca, 0.18 * w * (0.5 + 0.5 * Math.sin(t * 6))); });
    return { t1: o.t0 + o.dur };
  };
  // osos: de pie sobre las patas traseras (pose propia)
  if (/oso|panda/.test(vr)) {
    api.poses.erguido = () => {
      const R = api.rig, e = api.poses.pie(0), cad = R.huesos.femurTI.userData.rest.clone().setX(0);
      const q = new T3.Quaternion().setFromEuler(new T3.Euler(-70 * G, 0, 0));
      const p0 = R.huesos.pelvis.userData.rest.clone(), d = p0.clone().sub(cad).applyQuaternion(q).add(cad).sub(p0);
      e.cx += d.x; e.cy += d.y + R.A * 0.1; e.cz += d.z; e.cp = -70;
      const hom = api.transf(e, R.huesos.humeroDI.userData.rest);
      for (const i of [1, 3]) e.patas[i] = [R.patas[i].J[4].x * 1.1, hom.y - R.patas[i].largos[0] * 0.9, hom.z + R.patas[i].largos[1] * 0.7, 40, 70];
      e.cue[0] = 40; e.cab[0] = 20; return e;
    };
    api.erguirse = (o) => api.pose("erguido", Object.assign({ dur: 1.2 }, o));
  }
  return api;
});
