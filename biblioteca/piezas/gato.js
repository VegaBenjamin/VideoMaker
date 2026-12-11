/* BIBLIOTECA · gato — gato doméstico articulado a escala real: pelo corto, pelo largo, atigrado, negro y gatito.
 * Cuerpo de malla continua (volúmenes soldados) con esqueleto de columna flexible, cola larga por segmentos, cabeza
 * redonda con almohadillas de bigotes, ojos de pupila vertical que parpadean y orejas triangulares móviles.
 * Origen en el suelo bajo el centro del cuerpo; frente +z; su izquierda +x. Requiere fauna.js (VMFauna); solo V.
 *
 * const g = VMBiblioteca.crear("gato", {en: V, variante: "atigrado"}).api;
 * g.recorrer({puntos: [[0, -2], [0.5, 0], [0, 2]], andar: "acechar"});   // caminar sigiloso, pisadas fijas
 * g.sentarse({t0: 3}); g.lamerse({t0: 4.5}); g.menearCola({desde: 3}); g.saltar({t0: 7, altura: 0.6});
 * Parámetros: variante (corto | largo | atigrado | negro | gatito) · color (pelaje; null = el de la variante) ·
 *   color2 (rayas o babero) · ojos (color del iris) · detalle ("alto" | "bajo") · semilla.
 * api (común de VMFauna) — ANIMABLES: cola (0…1), boca, orejas (-1 atrás … 1 alerta), ojos, ladeo · acciones
 *   encadenadas: recorrer({puntos, andar: caminar | acechar | trotar | correr}) · sentarse · echarse · ovillarse
 *   (dormido en rosca) · estirarse · arquear (lomo erizado) · lamerse · levantarse · saltar({altura, distancia}) ·
 *   capas: maullar({t0, veces}) · bufar({t0}) · olfatear · ladear · menearCola · mirar · posar(nombre, …) ·
 *   colocar · suelo · manada({n, andar, velocidad, rumbo, ancho, fondo}) (copias instanciadas baratas) · puestos {collar, cabeza, lomo, hocico} · medidas.
 */
VMBiblioteca.definir("gato", /*META*/{
  "id": "gato",
  "nombre": "Gato",
  "categoria": "animales",
  "etiquetas": ["gato", "gatito", "felino", "mascota", "minino", "atigrado", "animal", "casa"],
  "descripcion": "Gato doméstico articulado de malla continua (pelo corto, pelo largo, atigrado con rayas procedurales, negro, gatito): camina sigiloso con pisadas fijas, se sienta, se ovilla, se estira, arquea el lomo, salta, se lame y mueve la cola; ojos de pupila vertical que parpadean.",
  "dimensiones": {"alto": 0.25, "largo": 0.75, "ancho": 0.13, "nota": "alzada 0,25 m (gatito 0,14); cuerpo 0,46 m + cola 0,28 m; 4,5 kg"},
  "apoyo": "suelo bajo el centro del cuerpo; frente +z",
  "requiere": ["fauna"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "corto", "tipo": "texto", "opciones": ["corto", "largo", "atigrado", "negro", "gatito"]},
    "color": {"defecto": null, "tipo": "color"},
    "color2": {"defecto": null, "tipo": "color"},
    "ojos": {"defecto": null, "tipo": "color"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "semilla": {"defecto": 5, "tipo": "numero"}
  },
  "variantes": ["corto", "largo", "atigrado", "negro", "gatito"],
  "presets": {"corto": {"variante": "corto"}, "largo": {"variante": "largo"}, "atigrado": {"variante": "atigrado"}, "negro": {"variante": "negro"}, "gatito": {"variante": "gatito"},
    "naranja": {"variante": "atigrado", "color": "#d98b3a", "color2": "#8f4a1a"}, "siames": {"variante": "corto", "color": "#e6dccb", "color2": "#3a2a22", "ojos": "#5b8fd0"}},
  "animaciones": ["recorrer (caminar, acechar, trotar, correr)", "sentarse", "echarse", "ovillarse", "estirarse", "arquear", "lamerse", "saltar", "maullar", "bufar", "menearCola", "mirar", "parpadeo"],
  "muestras": [
    {"titulo": "corto", "opciones": {"variante": "corto"}, "vista": {"az": 35, "el": 10}},
    {"titulo": "atigrado · acecha", "opciones": {"variante": "atigrado"}, "llamar": ["posar", "acechar", 0.2], "vista": {"az": 90, "el": 5}},
    {"titulo": "largo · sentado", "opciones": {"variante": "largo"}, "llamar": ["posar", "sentado"], "vista": {"az": 30, "el": 8}},
    {"titulo": "negro · arquea", "opciones": {"variante": "negro"}, "llamar": ["posar", "arquear"], "vista": {"az": 80, "el": 6}},
    {"titulo": "gatito", "opciones": {"variante": "gatito"}, "vista": {"az": 30, "el": 10}},
    {"titulo": "ovillado", "opciones": {"variante": "atigrado"}, "llamar": ["posar", "ovillado"], "vista": {"az": 40, "el": 35}},
    {"titulo": "estirarse", "opciones": {"variante": "corto"}, "llamar": ["posar", "estirarse"], "vista": {"az": 70, "el": 6}},
    {"titulo": "se lame", "opciones": {"variante": "atigrado"}, "llamar": ["posar", "lamerse"], "vista": {"az": 30, "el": 8}}
  ]
}/*FIN_META*/, function (K, op) {
  const F = window.VMFauna, T3 = window.THREE;
  const VAR = {
    corto: { A: 0.25, L: 0.31, color: "#8f8b86", color2: "#f1ece4", ojos: "#b9b04a", babero: true, peso: 4.5 },
    largo: { A: 0.26, L: 0.32, color: "#d8c4a2", color2: "#f6efe2", ojos: "#c98a2a", babero: true, peso: 5.5, largo: true },
    atigrado: { A: 0.25, L: 0.31, color: "#c98a46", color2: "#7a3e16", ojos: "#a7b13c", rayas: true, peso: 4.5 },
    negro: { A: 0.25, L: 0.31, color: "#1d1b1b", color2: null, ojos: "#d9b52a", peso: 4.5 },
    gatito: { A: 0.14, L: 0.16, color: "#8e8780", color2: "#4a433e", ojos: "#6f9ab8", rayas: true, peso: 0.9, gatito: true },
  };
  const v = Object.assign({}, VAR[op.variante] || VAR.corto);
  const color = op.color || v.color, color2 = op.color2 || v.color2 || "#f1ece4", iris = op.ojos || v.ojos;
  const A = v.A, L = v.L, g = !!v.gatito, lg = !!v.largo;
  const HL = g ? 0.095 : 0.145;
  const f = lg ? 1.18 : 1;
  const cab = F.cabezaFelina(HL, { ojo: g ? 0.12 : 0.1, iris, color, fluffy: lg ? 1.25 : 1, ancho: g ? 1.05 : 1 });
  if (g) cab.craneo.r[1] += 0.04;
  const orejas = { forma: "erguida", largo: HL * (g ? 0.62 : 0.56), ancho: HL * (g ? 0.58 : 0.54), grosor: HL * 0.035, pos: [0.24, 0.33, 0.34], rot: [-6, 24, 16],
    color, interior: v.rayas || op.variante === "negro" ? "#c9a39a" : "#e7c2bb", copa: 0.45, alerta: 10, atras: 50, puntaOscura: op.color2 && op.variante === "corto" ? color2 : null };
  const cola = { largo: A * (g ? 0.9 : 1.12), r0: A * (lg ? 0.11 : 0.075), r1: A * (lg ? 0.095 : 0.06), ang: -30, curva: 9, segs: 8 };
  const pintar = (ctx, K2) => {
    const def = { base: color, ruido: 0.04 };
    def.vientre = "#" + new T3.Color(color).lerp(new T3.Color("#f3ece0"), op.variante === "negro" ? 0.08 : 0.5).getHexString();
    def.vientreFuerza = op.variante === "negro" ? 0.3 : 0.75;
    if (v.babero) { def.pecho = color2; def.calcetines = color2; def.calcetinesAlto = 0.06; def.vientre = color2; }
    if (op.color2 && op.variante === "corto" && op.color2 !== "#f1ece4") { def.cara = color2; def.caraFuerza = 0.55; def.patas = color2; def.patasAlto = 0.25; def.puntaCola = color2; def.vientre = color; def.pecho = null; def.calcetines = null; }
    if (op.variante === "negro") def.nariz = "#1a1515";
    else def.nariz = "#d58c8c";
    def.boca = "#7a3a40";
    const PATA = new Set(["brazo", "antebrazo", "pata", "dedo", "pierna", "muslo"]);
    if (v.rayas) {
      const CARA = new Set(["nariz", "boca", "labio", "mandibula", "hocico", "mejilla"]), TOPE = new Set(["craneo", "frente"]);
      def.mascara = (i) => (CARA.has(i.zona) ? 0 : TOPE.has(i.zona) ? F.suave(0.25, 0.6, i.ny) : 1) * (1 - F.suave(-0.1, -0.7, i.ny) * F.suave(ctx.yS * 1.05, ctx.yS * 0.6, i.y));
      def.raya = (i) => { if (TOPE.has(i.zona)) return i.x * 2.2 + 0.25; const w = F.suave(ctx.yS * 0.85, ctx.yS * 0.55, i.y); return F.mix(i.z, i.y * 1.25, w); };
    }
    return F.pelaje(ctx, K2, def);
  };
  const S = {
    nombre: "gato", alzada: A, largo: L, peso: v.peso, pata: "digitigrado", grosor: g ? 1.55 : 1.45, grupa: 1.1, escapula: 0.3,
    del: { fr: [0.36, 0.38, 0.16, 0.1], ang: [-36, 3, 16, 74] }, tras: { fr: [0.36, 0.36, 0.2, 0.08], ang: [40, -50, 8, 72] },
    torso: { pecho: { prof: A * 0.52 * f, ancho: A * 0.42 * f, largo: L * 0.55 }, vientre: { prof: A * (g ? 0.48 : 0.45) * f, ancho: A * 0.46 * f, baja: A * 0.04 },
      cadera: { prof: A * 0.5 * f, ancho: A * 0.46 * f, largo: L * 0.34 }, lomo: -A * 0.05, lomoR: A * 0.13 * f, mezcla: 0.12 },
    cuello: { largo: A * 0.3, ang: 66, curva: 8, r0: A * 0.19 * f, r1: A * 0.16 * f, segs: 3, base: 0.72 },
    cabeza: cab, cola, orejas, pintar,
    patron: v.rayas ? { tipo: "rayas", color: color2, escala: g ? 48 : 40, par: [g ? 11 : 9, 1.2, 0.2, 0.32], semilla: op.semilla } : null,
    lengua: "#e08a94", dientes: { r: 0.018, largo: 0.09 }, bocaMax: 38, meneo: 16, colorLabio: op.variante === "negro" ? "#141010" : "#5a4a46", labioOscuro: true,
    pieLargo: 0.85, colorParpado: color, celda: A / (g ? 60 : 72), flexColumna: 2.2, cabeceoCuello: 0.5,
    andares: { caminar: { Fr: 0.2 }, acechar: { Fr: 0.06, agachar: 0.22 }, correr: { Fr: 6, flex: 11 } },
  };
  const api = F.cuadrupedo(K, S, Object.assign({}, op, { claveGeo: "gato|" + JSON.stringify([op.variante, color, color2, iris, op.semilla, op.detalle]) }));
  api.nombre = g ? "gatito" : "gato";
  api.maullar = (o) => api.vocal(o, { dur: 0.45, pausa: 0.4, abre: 0.55, alzaCabeza: 14, empuje: 4 });
  api.bufar = (o) => api.vocal(o, { dur: 0.8, pausa: 0.2, abre: 0.85, alzaCabeza: -4, empuje: -6, orejas: -1 });
  return api;
});
