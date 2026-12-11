/* BIBLIOTECA · avion_combate — avión militar genérico sin insignias reales, a escala real: caza ligero monomotor,
 * caza bimotor de superioridad aérea, caza furtivo facetado, ala en delta con canards, avión de ataque a tierra de
 * ala recta, bombardero de ala volante y caza de hélice de época. Escarapela inventada (anillo + estrella de cuatro
 * puntas, colores por parámetro), pintura gris de baja visibilidad o camuflaje generado por semilla.
 * Origen: en el suelo bajo el tren principal con el tren abajo (en el de época, apoyado en tres puntos con el morro
 * arriba); frente +z; su izquierda +x. Centro de masa en api.medidas.cg. Requiere avion_comercial.js (kit de vuelo
 * window.VMAviacion): carga avion_comercial.js antes. Solo usa V (vm-3d.js).
 *
 * const c = VMBiblioteca.crear("avion_combate", {en: V, preset: "superioridad", cargas: "aire"}).api;
 * Parámetros: variante (caza_ligero | superioridad | furtivo | delta | ataque | ala_volante | epoca) · pintura (gris |
 *   camuflaje | desierto | naval | oliva | metal) · colores (lista ["#hex", …] que reemplaza la de la pintura:
 *   [arriba, abajo, tercero]) · insignia ("baja" gris | "color" | "ninguna") · coloresInsignia (["#a", "#b", "#c"]) ·
 *   cargas ("ninguna" | "aire" | "tierra" | "deposito" | lista por pilón: "misil" | "bomba" | "deposito" |
 *   "contenedor" | null) · piloto (true) · gancho (false: gancho de apontaje) · geometriaVariable (false; solo
 *   superioridad: alas de flecha variable) · tren (1) · luces (1) · estela (0) · vapor (0) · detalle (alto | bajo | muy_bajo: silueta fusionada en 2 llamadas de dibujo, sin piezas móviles, luces ni llamas; los aviones de cubierta de un portaaviones) ·
 *   sombra (0.5) · semilla.
 * api (ANIMABLE): tren · alerones (°) · elevadores (°) · timon (°) · flaps (0…1) · aerofreno (0…1) · postcombustion
 *   (0…1: llama con diamantes de choque; abre la tobera) · tobera (0…1, apertura manual) · motores (giro de hélice o
 *   fan) · cabina (0…1 apertura de la cúpula) · gancho (0…1) · flecha (° de las alas, 20…68, si geometriaVariable) ·
 *   vapor (0…1: cono transónico; también sale solo con carga alta o velocidad transónica) · estela (estelas de
 *   punta de ala) · luces · cabeceo, alabeo (° a mano, sin ruta).
 *   Ayudas de vuelo: recorrer, volar, despegar, aterrizar, marco, aMundo, seguir (como avion_comercial) y maniobras
 *   con nombre, deterministas, que parten del estado del avión en t0 (encadénalas):
 *     tonel({t0, duracion = 2.4, vueltas = 1, lado: "der" | "izq"}) · viraje_cerrado({t0, angulo = 180, lado = "izq",
 *     g = 7, entrada = 0.7}) (alabea primero y después gira; cono de vapor con g alta) · ascenso_vertical({t0, g = 6,
 *     duracion = 6}) (tira a vertical con postcombustión) · pasada_baja({t0, altura = 30, distancia = 1500,
 *     velocidad = 300, salida = "ascenso" | "recto"}) — cada una → {t1}.
 *   formacion(n = 3, tipo = "v" | "escalon" | "linea" | "fila" | "diamante", {separacion}) → [este api, …n-1 aviones
 *     nuevos que lo siguen con sus mismas maniobras, en su marco, con un leve balanceo propio].
 *   bengalas({t0, n = 8, intervalo = 0.12}) — señuelos que salen del vientre, caen y dejan humo.
 *   medidas {largo, envergadura, alto, cg} · puntos {morro, cabina, toberas[], pilones[], puntas {I, D}} · partes.
 */
VMBiblioteca.definir("avion_combate", /*META*/{
  "id": "avion_combate",
  "nombre": "Avión de combate",
  "categoria": "vehiculos",
  "etiquetas": ["avion", "avión", "caza", "militar", "combate", "jet", "furtivo", "bombardero", "ala volante", "delta", "ataque", "helice", "guerra", "fuerza aerea", "formacion", "postcombustion"],
  "descripcion": "Avión militar genérico a escala real (caza ligero, superioridad, furtivo, delta con canards, ataque de ala recta, ala volante, caza de hélice de época) con cúpula y piloto, toberas con postcombustión, cargas desmontables, camuflaje por semilla, maniobras deterministas y vuelo en formación.",
  "dimensiones": {"largo": 19.4, "envergadura": 13.05, "alto": 5.63, "nota": "superioridad; caza_ligero 15 × 9,45 × 4,9; furtivo 18,9 × 13,56 × 5,08; delta 15,96 × 10,95 × 5,28; ataque 16,26 × 17,53 × 4,47; ala_volante 21 × 52,4 × 5,18; epoca 9,83 × 11,28 × 4,1 (largo × envergadura × alto, m)"},
  "apoyo": "suelo bajo el tren principal con el tren abajo; frente +z; izquierda +x; centro de masa en api.medidas.cg",
  "requiere": ["avion_comercial"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "superioridad", "tipo": "texto", "opciones": ["caza_ligero", "superioridad", "furtivo", "delta", "ataque", "ala_volante", "epoca"]},
    "pintura": {"defecto": "gris", "tipo": "texto", "opciones": ["gris", "camuflaje", "desierto", "naval", "oliva", "metal"]},
    "colores": {"defecto": null, "tipo": "lista de colores"},
    "insignia": {"defecto": "baja", "tipo": "texto", "opciones": ["baja", "color", "ninguna"]},
    "coloresInsignia": {"defecto": null, "tipo": "lista de colores"},
    "cargas": {"defecto": "ninguna", "tipo": "texto|lista", "opciones": ["ninguna", "aire", "tierra", "deposito"]},
    "piloto": {"defecto": true, "tipo": "booleano"},
    "gancho": {"defecto": false, "tipo": "booleano"},
    "geometriaVariable": {"defecto": false, "tipo": "booleano"},
    "tren": {"defecto": 1, "tipo": "numero 0-1"},
    "luces": {"defecto": 1, "tipo": "numero 0-1"},
    "estela": {"defecto": 0, "tipo": "numero 0-1"},
    "vapor": {"defecto": 0, "tipo": "numero 0-1"},
    "postcombustion": {"defecto": 0, "tipo": "numero 0-1"},
    "velocidad": {"defecto": 250, "tipo": "numero"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo", "muy_bajo"]},
    "sombra": {"defecto": 0.5, "tipo": "numero"},
    "semilla": {"defecto": 3, "tipo": "numero"}
  },
  "variantes": ["caza_ligero", "superioridad", "furtivo", "delta", "ataque", "ala_volante", "epoca"],
  "presets": {
    "caza_ligero": {"variante": "caza_ligero", "pintura": "gris", "cargas": "aire"},
    "superioridad": {"variante": "superioridad", "pintura": "gris", "cargas": "aire"},
    "furtivo": {"variante": "furtivo", "pintura": "gris", "colores": ["#5d646c", "#6c737b", "#4e555d"], "insignia": "baja"},
    "delta": {"variante": "delta", "pintura": "gris", "cargas": "aire"},
    "ataque": {"variante": "ataque", "pintura": "camuflaje", "cargas": "tierra"},
    "ala_volante": {"variante": "ala_volante", "pintura": "gris", "colores": ["#3b4047", "#43484f", "#33383e"], "insignia": "ninguna"},
    "epoca": {"variante": "epoca", "pintura": "oliva", "insignia": "color"}
  },
  "animaciones": ["tren", "alerones", "elevadores", "timon", "flaps", "aerofreno", "postcombustion", "tobera", "motores", "cabina", "gancho", "flecha", "vapor", "estela", "tonel", "viraje_cerrado", "ascenso_vertical", "pasada_baja", "formacion", "bengalas", "recorrer", "despegar", "aterrizar"],
  "muestras": [
    {"titulo": "superioridad · cargas aire", "opciones": {"preset": "superioridad"}, "vista": {"az": 35, "el": 16}},
    {"titulo": "caza ligero · cúpula abierta", "opciones": {"preset": "caza_ligero"}, "llamar": ["pose", {"cabina": 1}], "vista": {"az": 60, "el": 20}},
    {"titulo": "furtivo · postcombustión", "opciones": {"preset": "furtivo"}, "llamar": ["pose", {"postcombustion": 1, "tren": 0, "aire": 3}], "vista": {"az": 150, "el": 12}},
    {"titulo": "delta con canards", "opciones": {"preset": "delta", "pintura": "camuflaje", "semilla": 5}, "vista": {"az": -40, "el": 22}},
    {"titulo": "ataque · ala recta", "opciones": {"preset": "ataque"}, "vista": {"az": 30, "el": 20}},
    {"titulo": "ala volante", "opciones": {"preset": "ala_volante"}, "vista": {"az": 20, "el": 28}},
    {"titulo": "caza de época", "opciones": {"preset": "epoca"}, "vista": {"az": 45, "el": 10}},
    {"titulo": "superioridad · ala variable", "opciones": {"variante": "superioridad", "geometriaVariable": true, "pintura": "naval", "cargas": "ninguna"}, "llamar": ["pose", {"flecha": 66, "aerofreno": 1}], "vista": {"az": 0, "el": 70}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, A = window.VMAviacion;
  if (!A) throw new Error("[avion_combate] carga biblioteca/piezas/avion_comercial.js antes (kit VMAviacion)");
  const { clamp, suave, lerp, G } = A.util;
  const muyBajo = op.detalle === "muy_bajo";
  if (muyBajo) op = Object.assign({}, op, { detalle: "bajo", piloto: false });      // se construye en bajo y al final se funde en 1–2 mallas
  const alto = op.detalle !== "bajo", seg = (n) => K.segmentos(alto ? n : Math.max(6, Math.round(n * 0.4)));

  // ---------------------------------------------------------------- variantes (marco del avión: morro +z, eje y = 0)
  // fus: [z, rx, ry, yc, e]; alas/estab/canard: [x, y, zBordeAtaque, cuerda, espesor]; derivas: [y, zBA, cuerda, espesor]
  const VAR = {
    caza_ligero: { L: 15, B: 9.45, H: 4.9, hEje: 1.7, cg: -0.9,
      fus: [[7.5, .02, .02, -.05], [7.2, .2, .2, -.05], [6.3, .36, .38, -.02], [5.2, .48, .52, .04, 2.2], [4.2, .55, .68, .12, 2.3], [3, .6, .8, .14, 2.4], [1.5, .72, .82, .08, 2.6], [0, .8, .8, .04, 2.6], [-2, .8, .74, .02, 2.6], [-4, .74, .66, 0, 2.4], [-5.8, .6, .58, 0, 2.2], [-6.9, .55, .55, 0, 2]],
      cabina: { z0: 5.35, z1: 2.4, w: .8, h: .62 }, alas: [[0.55, -0.05, 1.3, 4.9, .045], [4.75, -0.05, -1.95, 1.05, .04]], flap: [0.9, 3.0], aleron: [3.0, 4.5],
      lerx: [[0.4, 0.05, 4.8, 3.6, .03], [1.05, -0.03, 1.4, 0.35, .03]], estab: [[0.5, -0.05, -4.6, 2.3, .04], [3.1, -0.42, -6.5, 0.85, .035]],
      derivas: [{ x: 0, cant: 0, est: [[0.5, -2.75, 3.7, .06], [3.2, -5.55, 1.25, .05]] }],
      tomas: [{ x: 0, y: -0.86, z0: 2.75, z1: -0.6, w: 1.0, h: 0.6, tipo: "barbilla" }], toberas: [{ x: 0, y: 0, z: -6.9, r: .52 }],
      tren: { nariz: { z: 2.1, r: .29, ruedas: 1, retrae: "atras" }, princ: { x: 1.15, z: 0, r: .37, ruedas: 1, retrae: "dentro" } },
      pilones: [2.0, 3.3], riel: 4.8, aerofreno: { z: -1.2 } },
    superioridad: { L: 19.4, B: 13.05, H: 5.63, hEje: 1.95, cg: -1.2,
      fus: [[9.7, .02, .02, -.1], [9.3, .25, .25, -.1], [8.2, .45, .48, -.05], [6.8, .6, .66, .05, 2.2], [5.5, .66, .78, .15, 2.3], [4.2, .8, .8, .12, 2.5], [3, 1.15, .78, .02, 3], [1, 1.6, .78, 0, 3.6], [-3, 1.6, .72, 0, 3.6], [-6, 1.45, .62, 0, 3.3], [-8.2, 1.3, .52, 0, 3]],
      cabina: { z0: 6.7, z1: 3.6, w: .86, h: .72 }, alas: [[1.4, 0.05, 2.2, 6.6, .05], [6.5, -0.15, -3.0, 1.6, .04]], flap: [1.6, 3.9], aleron: [4.1, 6.2],
      estab: [[1.45, 0, -6.6, 2.9, .04], [4.3, 0, -8.6, 1.2, .035]],
      derivas: [{ x: 1.35, cant: 3, est: [[0.45, -4.5, 3.7, .06], [3.7, -7.6, 1.6, .05]] }],
      tomas: [{ x: 1.25, y: -0.12, z0: 4.6, z1: -0.5, w: 0.9, h: 1.25, tipo: "lateral" }], toberas: [{ x: 0.68, y: 0, z: -8.2, r: .55 }],
      tren: { nariz: { z: 5.4, r: .33, ruedas: 1, retrae: "adelante" }, princ: { x: 1.5, z: 0, r: .44, ruedas: 1, retrae: "dentro" } },
      pilones: [3.0, 4.6], aerofreno: { z: 1.2 }, pivote: 2.35 },
    furtivo: { L: 18.9, B: 13.56, H: 5.08, hEje: 1.85, cg: -1.1, lados: 8, fase: Math.PI / 8, facetas: true,
      fus: [[9.45, .02, .02, -.1], [9.0, .3, .2, -.1], [7.8, .62, .42, 0], [6.4, .85, .6, .1], [5.0, .95, .7, .12], [3.5, 1.5, .66, .05], [1.0, 2.1, .6, 0], [-3, 2.1, .55, 0], [-6.5, 1.75, .48, 0], [-8.4, 1.5, .42, 0]],
      cabina: { z0: 6.9, z1: 4.0, w: .9, h: .66 }, alas: [[1.8, 0, 2.5, 7.4, .045], [6.78, -0.1, -2.0, 1.3, .035]], flap: [2.0, 4.2], aleron: [4.3, 6.4],
      estab: [[1.7, 0, -6.0, 3.0, .04], [4.4, 0, -8.6, 0.6, .035]],
      derivas: [{ x: 1.65, cant: 28, est: [[0.35, -3.9, 3.9, .05], [2.6, -6.5, 1.5, .04]] }],
      tomas: [{ x: 1.45, y: -0.05, z0: 5.0, z1: 0.0, w: 0.95, h: 1.05, tipo: "caret" }], toberas: [{ x: 0.72, y: 0, z: -8.4, r: .5, tipo: "2d" }],
      tren: { nariz: { z: 5.6, r: .32, ruedas: 1, retrae: "adelante" }, princ: { x: 1.6, z: 0, r: .42, ruedas: 1, retrae: "dentro" } },
      pilones: [3.3, 4.8], aerofreno: { z: 0.6 } },
    delta: { L: 15.96, B: 10.95, H: 5.28, hEje: 1.75, cg: -1.3,
      fus: [[7.98, .02, .02, -.08], [7.6, .25, .25, -.08], [6.5, .45, .48, -.02], [5.3, .58, .66, .06, 2.2], [4, .64, .78, .14, 2.3], [2.5, .75, .8, .1, 2.5], [0, .95, .75, .03, 2.8], [-3, .95, .68, 0, 2.8], [-6.2, .85, .6, 0, 2.6], [-7.3, .8, .55, 0, 2.5]],
      cabina: { z0: 5.6, z1: 2.9, w: .8, h: .64 }, alas: [[0.8, -0.1, 1.5, 7.6, .04], [5.45, -0.25, -4.7, 1.2, .03]], flap: [0.95, 2.9], aleron: [3.0, 5.0],
      canard: [[0.6, 0.25, 5.3, 1.9, .04], [2.35, 0.35, 3.7, 0.7, .035]],
      derivas: [{ x: 0, cant: 0, est: [[0.6, -3.2, 4.1, .06], [3.5, -6.3, 1.3, .05]] }],
      tomas: [{ x: 0, y: -0.92, z0: 3.0, z1: -1.0, w: 1.4, h: 0.68, tipo: "barbilla" }], toberas: [{ x: 0.43, y: 0, z: -7.3, r: .45 }],
      tren: { nariz: { z: 4.0, r: .3, ruedas: 2, retrae: "atras" }, princ: { x: 1.35, z: 0, r: .37, ruedas: 1, retrae: "dentro" } },
      pilones: [1.9, 3.2, 4.3], aerofreno: { z: 0.2 } },
    ataque: { L: 16.26, B: 17.53, H: 4.47, hEje: 1.5, cg: 0.5,
      fus: [[8.13, .02, .02, -.1], [7.9, .25, .22, -.1], [7.0, .5, .5, -.05], [5.5, .62, .72, .05, 2.2], [4, .66, .82, .1, 2.3], [2, .7, .8, .05, 2.3], [-1, .68, .72, 0, 2.2], [-4, .52, .55, .05], [-6.5, .35, .4, .15], [-7.9, .18, .22, .25]],
      cabina: { z0: 5.5, z1: 3.4, w: .84, h: .7 }, alas: [[0.55, -0.35, 1.55, 3.1, .16], [3.0, -0.35, 1.35, 2.8, .15], [8.76, 0.35, 0.75, 1.55, .12]], flap: [0.8, 4.6], aleron: [5.0, 8.3],
      estab: [[0.2, 0.35, -5.9, 2.0, .1], [2.95, 0.35, -6.15, 1.6, .09]], recto: true,
      derivas: [{ x: 2.95, cant: 0, est: [[-0.65, -5.4, 2.2, .08], [1.75, -5.75, 1.7, .07]] }],
      tomas: [], toberas: [], pods: [{ x: 1.05, y: 1.2, z: -2.5, r: .62, len: 3.1 }],
      tren: { nariz: { z: 5.0, r: .34, ruedas: 1, retrae: "adelante" }, princ: { x: 1.95, z: 0, r: .45, ruedas: 1, retrae: "adelante", vaina: true } },
      pilones: [1.4, 2.6, 3.8, 5.1, 6.5], aerofreno: { partido: true }, canon: true },
    ala_volante: { L: 21, B: 52.4, H: 5.18, hEje: 2.9, cg: -0.5, volante: true,
      alas: [[0, 0, 10.5, 21, .13], [4.5, -0.05, 7.58, 13.1, .11], [10, -0.1, 4.0, 14.0, .075], [15.5, -0.1, 0.43, 6.2, .065], [26.2, 0.1, -6.5, 1.1, .05]],
      flap: [10.5, 15.2], aleron: [15.8, 22.5], arrastre: [22.8, 25.6],
      derivas: [], tomas: [], toberas: [],
      tren: { nariz: { z: 6.5, r: .55, ruedas: 2, retrae: "atras" }, princ: { x: 6.1, z: 0, r: .6, ruedas: 4, retrae: "adelante" } },
      pilones: [], aerofreno: { partido: true } },
    epoca: { L: 9.83, B: 11.28, H: 4.1, hEje: 1.45, cg: -0.55, epoca: true,
      fus: [[4.12, .5, .55, .12, 2.2], [3.0, .54, .62, .06], [1.5, .5, .66, .05], [0, .46, .66, .08], [-1.5, .38, .55, .08], [-3.0, .25, .42, .12], [-4.6, .06, .1, .2]],
      cabina: { z0: 1.35, z1: -0.85, w: .62, h: .56 }, alas: [[0.45, -0.45, 1.45, 2.75, .15], [4.6, -0.07, 0.95, 1.55, .12], [5.64, 0.0, 0.62, 0.9, .1]], flap: [0.6, 2.8], aleron: [3.0, 5.2],
      estab: [[0.15, 0.1, -3.6, 1.4, .1], [2.1, 0.15, -4.1, 0.75, .08]], recto: true,
      derivas: [{ x: 0, cant: 0, est: [[0.3, -3.2, 1.6, .1], [1.75, -3.95, 0.72, .08]] }],
      tomas: [], toberas: [], helice: { z: 4.15, r: 1.7, palas: 4 },
      tren: { princ: { x: 1.8, z: 0, r: .37, ruedas: 1, retrae: "dentro" }, cola: { z: -4.0, r: .14 } },
      pilones: [], aerofreno: null },
  };
  const variante = VAR[op.variante] ? op.variante : "superioridad";
  if (!VAR[op.variante]) console.warn(`[avion_combate] variante «${op.variante}» desconocida; se usa superioridad`);
  const P = VAR[variante];
  const hash = (n) => K.hash(n, op.semilla | 0);

  // ---------------------------------------------------------------- pintura
  const PINT = {
    gris: ["#7c858f", "#a3abb4", "#69727c"], camuflaje: ["#5d6b4a", "#8a8f6c", "#3d4436"], desierto: ["#b59a6c", "#d3c19c", "#8d6f4c"],
    naval: ["#56657a", "#8a97a6", "#465466"], oliva: ["#4f5a3a", "#8f9a92", "#3f4a2f"], metal: ["#b8bec6", "#c9ced4", "#9aa1aa"] };
  const cols = (Array.isArray(op.colores) && op.colores.length ? op.colores : PINT[op.pintura] || PINT.gris).map((c) => K.color(c));
  while (cols.length < 3) cols.push(cols[cols.length - 1].clone().multiplyScalar(0.85));
  const camo = op.pintura === "camuflaje" || op.pintura === "desierto";
  const texCamo = camo ? V.textura(alto ? 512 : 256, alto ? 512 : 256, (c, w, h) => {
    c.fillStyle = "#" + cols[0].getHexString(); c.fillRect(0, 0, w, h);
    const r = K.aleatorio((op.semilla | 0) * 7 + 1);
    for (const [ci, n] of [[1, 9], [2, 8]]) {
      c.fillStyle = "#" + cols[ci].getHexString();
      for (let i = 0; i < n; i++) {
        const x = r() * w, y = r() * h, rr = (0.1 + r() * 0.12) * w;
        for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
          c.beginPath();
          for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI * 2, q = rr * (0.65 + 0.5 * K.hash(k + i * 11, ci * 31 + (op.semilla | 0))); c.lineTo(x + dx + Math.cos(a) * q * 1.5, y + dy + Math.sin(a) * q); }
          c.closePath(); c.fill();
        }
      }
    }
  }, { repetir: [1, 1] }) : null;
  const plano = op.pintura === "metal" ? { roughness: 0.32, metalness: 0.75, clearcoat: 0.2 } : { roughness: 0.62, metalness: 0.08, clearcoat: 0.08, clearcoatRoughness: 0.5 };
  const mPint = K.mat("pintura", "#ffffff", Object.assign({ vertexColors: true, map: texCamo, unico: true, flatShading: !!P.facetas }, plano));
  const cArriba = cols[0], cAbajo = cols[1];
  const pintar = (geo, M) => {
    // color por vértice (contrasombra: vientre más claro) y UV plana (camuflaje sin costuras visibles)
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3);
    const v = new THREE.Vector3(), w = new THREE.Vector3(), Nm = M ? new THREE.Matrix3().getNormalMatrix(M) : null, esc = 1 / 9;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); w.fromBufferAttribute(n, i);
      if (M) { v.applyMatrix4(M); w.applyMatrix3(Nm).normalize(); }
      if (Math.abs(w.y) > 0.55) { uv[i * 2] = Math.abs(v.x) * esc + 0.13; uv[i * 2 + 1] = v.z * esc; }
      else { uv[i * 2] = v.z * esc + 0.41; uv[i * 2 + 1] = v.y * esc + Math.abs(v.x) * esc * 0.3; }
      const k = camo ? 1 : suave(-0.45, 0.35, w.y);
      const c = camo ? new THREE.Color(1, 1, 1).multiplyScalar(lerp(0.88, 1, suave(-0.5, 0.2, w.y))) : cAbajo.clone().lerp(cArriba, k);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return geo;
  };
  const mOsc = K.mat("mate", "#0b0c0e"), mMetal = K.mat("metal", "metal"), mCromo = K.mat("cromo", "metal"), mGoma = K.mat("goma", "#15161a");
  const mLlanta = K.mat("metal", "#a9afb7"), mTobera = K.mat("metal", "#4d4a48", { roughness: 0.45 }), mBlanco = K.mat("pintura", "claro");
  const mVidrio = K.mat("vidrio", "#6a7a8e", { transparent: true, opacity: 0.4, roughness: 0.02, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, depthWrite: false, unico: true });
  const mMarco = K.mat("pintura", cols[2]);

  // ---------------------------------------------------------------- grupos
  const g = new THREE.Group(); g.name = "avion_combate";
  const actitud = new THREE.Group(); g.add(actitud);
  const cuerpo = new THREE.Group(); actitud.add(cuerpo);
  const af = new THREE.Group(); cuerpo.add(af);
  const add = (geo, m, padre, sombra) => { const x = K.malla(geo, m, sombra); (padre || af).add(x); return x; };
  const pint = (geo, padre, M) => add(pintar(geo, M), mPint, padre);

  // ---------------------------------------------------------------- fuselaje
  let perfil = null, zNariz = P.L / 2, zCola = -P.L / 2;
  if (P.fus) {
    const F = P.fus;
    const cat = (i, k) => F[clamp(i, 0, F.length - 1)][k] === undefined ? (k === 4 ? 2 : 0) : F[clamp(i, 0, F.length - 1)][k];
    perfil = (z) => {
      let i = 0; while (i < F.length - 2 && F[i + 1][0] > z) i++;
      const u = clamp((F[i][0] - z) / (F[i][0] - F[i + 1][0]), 0, 1), r = {};
      ["", "rx", "ry", "yc", "e"].forEach((nm, k) => {
        if (!k) return;
        const p0 = cat(i - 1, k), p1 = cat(i, k), p2 = cat(i + 1, k), p3 = cat(i + 2, k);
        const m1 = (p2 - p0) * 0.5, m2 = (p3 - p1) * 0.5, u2 = u * u, u3 = u2 * u;
        r[nm] = (2 * u3 - 3 * u2 + 1) * p1 + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2 + (u3 - u2) * m2;
      });
      if (!P.epoca && z > F[2][0]) {     // morro ojival: sin pellizcos entre las primeras estaciones
        const f = clamp((F[0][0] - z) / (F[0][0] - F[2][0]), 0, 1), gq = Math.pow(Math.max(0, 1 - (1 - f) * (1 - f)), 0.78);
        r.rx = F[2][1] * gq; r.ry = F[2][2] * gq; r.yc = lerp(F[0][3], F[2][3], Math.pow(f, 0.8)); r.e = lerp(2, cat(2, 4), f);
      }
      r.rx = Math.max(0.005, r.rx); r.ry = Math.max(0.005, r.ry); r.e = Math.max(1.6, r.e);
      return r;
    };
    zNariz = F[0][0]; zCola = F[F.length - 1][0];
    const zs = [], n = alto ? 90 : 36;
    for (let i = 0; i <= n; i++) { const u = i / n, w = u < 0.3 ? 0.3 * Math.pow(u / 0.3, 1.5) : u; zs.push(lerp(zNariz, zCola, w)); }
    const geo = A.tubo(perfil, zs, { lados: P.lados || seg(40), fase: P.fase || 0 });
    if (P.facetas) { const gn = geo.toNonIndexed(); gn.computeVertexNormals(); pint(gn); } else pint(geo);
    if (P.epoca) {      // capó y escapes
      const esc = new THREE.BoxGeometry(0.09, 0.07, 0.16);
      for (const s of [1, -1]) for (let k = 0; k < 6; k++) { const e = add(esc, mTobera); e.position.set(s * 0.53, 0.2, 3.55 - k * 0.22); }
      const rad = add(pintar(new THREE.SphereGeometry(1, seg(28), seg(14))), mPint); rad.scale.set(0.34, 0.27, 1.25); rad.position.set(0, -0.62, -1.15);
      const boca = add(new THREE.CircleGeometry(1, 20), mOsc, null, false); boca.scale.set(0.26, 0.17, 1); boca.position.set(0, -0.7, -0.05); boca.rotation.x = -0.25;
    }
  }
  const tope = (z) => (perfil ? perfil(z).yc + perfil(z).ry : 0), fondo = (z) => (perfil ? perfil(z).yc - perfil(z).ry : -0.5);

  // ---------------------------------------------------------------- superficies
  const est = (lista) => lista.map((e, i) => {
    const a = lista[Math.max(0, i - 1)], b = lista[Math.min(lista.length - 1, i + 1)];
    const phi = Math.atan2(b[1] - a[1], (b[0] - a[0]) || 1) / G;
    return { p: [e[0], e[1], e[2]], c: e[3], t: e[4], phi: i === 0 && lista.length > 2 ? Math.atan2(lista[1][1] - e[1], lista[1][0] - e[0]) / G : phi };
  });
  const nPerf = alto ? 12 : 7;
  const sup = (e, o) => A.superficie(e, Object.assign({ n: nPerf, comba: 0.01 }, o));
  const mandos = { flaps: [], alerones: [], partidos: [], canards: [], estab: [], timones: [] };
  // ala con flaps/alerones en el borde de salida (cBS); pivote opcional (geometría variable)
  const cBS = 0.78;
  function ala(lista, ga, o) {
    const E = est(lista), x0 = E[0].p[0], x1 = E[E.length - 1].p[0];
    pint(sup(E, { c0: 0, c1: cBS }), ga);
    const tramos = [], cortes = [x0];
    const agregaT = (r, tipo) => { if (!r) return; tramos.push({ xa: Math.max(x0, r[0]), xb: Math.min(x1, r[1]), tipo }); };
    agregaT(P.flap, "flap"); agregaT(P.aleron, "aleron"); if (P.arrastre) agregaT(P.arrastre, "partido");
    tramos.sort((a, b) => a.xa - b.xa);
    let x = x0;
    for (const tr of tramos) {
      if (tr.xa > x + 0.02) pint(sup(A.tramoEst(E, x, tr.xa), { c0: cBS, c1: 1 }), ga);
      const e = A.tramoEst(E, tr.xa, tr.xb);
      if (tr.tipo === "partido") {        // freno de arrastre: dos hojas que se abren arriba y abajo
        for (const lado of [1, -1]) {
          const ha = A.puntoPerfil(e[0], cBS, 0), hb = A.puntoPerfil(e[e.length - 1], cBS, 0);
          const bi = A.bisagra(ha, hb, new THREE.Vector3(0, 1, 0)); ga.add(bi.base);
          const half = e.map((q) => Object.assign({}, q, { t: q.t * 0.5, p: [q.p[0], q.p[1] + lado * A.perfilY(0.88, q.t) * q.c * 0.5, q.p[2]] }));
          const gh = pintar(sup(half, { c0: cBS, c1: 1 })); add(bi.enLocal(gh), mPint, bi.piv);
          mandos.partidos.push({ piv: bi.piv, lado });
        }
      } else {
        const ha = A.puntoPerfil(e[0], cBS, 0), hb = A.puntoPerfil(e[e.length - 1], cBS, 0);
        const bi = A.bisagra(ha, hb, new THREE.Vector3(0, 1, 0)); ga.add(bi.base);
        const geo = sup(e, { c0: cBS, c1: 1 });
        pintar(geo); add(bi.enLocal(geo), mPint, bi.piv);
        (tr.tipo === "flap" ? mandos.flaps : mandos.alerones).push({ piv: bi.piv, s: o.s });
      }
      x = tr.xb;
    }
    if (x < x1 - 0.02) pint(sup(A.tramoEst(E, x, x1), { c0: cBS, c1: 1 }), ga);
    return E;
  }
  const alas = {}, estabs = [];
  let ESTA = null;
  const pivAla = [];
  for (const [lado, s] of [["I", 1], ["D", -1]]) {
    const ga = new THREE.Group(); ga.scale.x = s; af.add(ga); alas[lado] = ga;
    if (P.pivote && op.geometriaVariable) {
      // guante fijo + panel exterior que gira sobre el pivote
      const E = est(P.alas), xp = P.pivote, eP = A.estacionEn(E, xp);
      const piv = new THREE.Group(); piv.position.set(xp, eP.p[1], eP.p[2] - eP.c * 0.35); ga.add(piv);
      const inner = new THREE.Group(); inner.position.copy(piv.position).negate(); piv.add(inner);
      const listaExt = [[xp, eP.p[1], eP.p[2], eP.c, eP.t]].concat(P.alas.filter((q) => q[0] > xp + 0.05));
      ESTA = ala(listaExt, inner, { s });
      // guante (raíz fija) sin mandos
      pint(sup(A.tramoEst(E, P.alas[0][0], xp + 0.25), { c0: 0, c1: 1 }), ga);
      pivAla.push({ piv, s });
    } else ESTA = ala(P.alas, ga, { s });
    if (P.lerx) pint(sup(est(P.lerx), { c0: 0, c1: 1 }), ga);
    if (P.estab) {
      const E = est(P.estab), pz = E[0].p[2] - E[0].c * 0.42;
      const piv = new THREE.Group(); piv.position.set(0, E[0].p[1], pz); ga.add(piv);
      const geo = sup(E, { c0: 0, c1: 1 }); pintar(geo); geo.translate(0, -E[0].p[1], -pz);
      add(geo, mPint, piv); mandos.estab.push({ piv, s });
    }
    if (P.canard) {
      const E = est(P.canard), pz = E[0].p[2] - E[0].c * 0.45;
      const piv = new THREE.Group(); piv.position.set(0, E[0].p[1], pz); ga.add(piv);
      const geo = sup(E, { c0: 0, c1: 1 }); pintar(geo); geo.translate(0, -E[0].p[1], -pz);
      add(geo, mPint, piv); mandos.canards.push({ piv, s });
    }
  }
  const tipI = (() => { const e = ESTA[ESTA.length - 1]; return new THREE.Vector3(e.p[0] + (pivAla.length ? 0 : 0), e.p[1], e.p[2] - e.c * 0.4); })();
  // derivas (con timón)
  const cTim = 0.7;
  for (const D of P.derivas) for (const s of D.x ? [1, -1] : [1]) {
    const gd = new THREE.Group(); gd.position.set(s * D.x, 0, 0); gd.rotation.z = -s * D.cant * G; af.add(gd);
    const E = D.est.map((q) => ({ p: [0, q[0], q[1]], c: q[2], t: q[3], phi: 90 }));
    if (!D.x) E[0].p[1] = Math.min(E[0].p[1], tope(E[0].p[2] - E[0].c * 0.5) - 0.1);
    pint(sup(E, { c0: 0, c1: cTim }), gd);
    const ha = A.puntoPerfil(E[0], cTim, 0), hb = A.puntoPerfil(E[E.length - 1], cTim, 0);
    const bi = A.bisagra(ha, hb, new THREE.Vector3(-1, 0, 0)); gd.add(bi.base);
    const geo = sup(E, { c0: cTim, c1: 1 }); pintar(geo); add(bi.enLocal(geo), mPint, bi.piv);
    mandos.timones.push(bi.piv);
  }
  // ala volante: joroba de cabina y tomas en el dorso
  if (P.volante) {
    const E = est(P.alas);
    const hum = add(new THREE.SphereGeometry(1, seg(36), seg(18)), mPint); pintar(hum.geometry); hum.scale.set(2.0, 1.05, 4.6); hum.position.set(0, 0.95, 4.2);
    const top = (x, xc) => A.puntoPerfil(A.estacionEn(E, x), xc, 1).y;
    for (const s of [1, -1]) {
      for (const k of [0, 1]) {    // parabrisas apoyados en la joroba (punto y normal del elipsoide)
        const x = s * (0.36 + k * 0.62), z = 7.35 - k * 0.25, ex = x / 2.0, ez = (z - 4.2) / 4.6, r2 = Math.max(0.02, 1 - ex * ex - ez * ez), yy = Math.sqrt(r2);
        const nrm = new THREE.Vector3(ex / 2.0, yy / 1.05, ez / 4.6).normalize();
        const w = add(V.caja(0.6, 0.03, 0.46, { radio: 0.04 }).geometry, K.mat("vidrio", "#141a24")); w.position.set(x, 0.95 + 1.05 * yy + 0.01, z); w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm);
      }
      for (const x of [3.0, 5.0]) {
        const z = 1.2 + (x - 3) * -0.6, y = top(x, (A.estacionEn(E, x).p[2] - z) / A.estacionEn(E, x).c);
        const bump = add(new THREE.SphereGeometry(1, seg(20), seg(10), 0, Math.PI * 2, 0, Math.PI / 2), mPint); pintar(bump.geometry); bump.scale.set(0.85, 0.42, 1.8); bump.position.set(s * x, y - 0.06, z - 0.6);
        const boca = add(V.caja(0.9, 0.18, 0.3, { radio: 0.06 }).geometry, mOsc); boca.position.set(s * x, y + 0.12, z + 0.95); boca.rotation.x = 0.35;
        const ez = A.estacionEn(E, x), zEsc = ez.p[2] - ez.c * 0.83, yE = A.puntoPerfil(ez, 0.83, 1).y;
        const esc = add(V.caja(1.4, 0.08, 1.8, { radio: 0.04 }).geometry, mTobera); esc.position.set(s * x, yE + 0.02, zEsc + 0.4);
      }
    }
  }

  // ---------------------------------------------------------------- cabina y piloto
  let cupula = null;
  const cab = P.cabina;
  if (cab) {
    const zc = (cab.z0 + cab.z1) / 2, lc = cab.z0 - cab.z1, yb = tope(zc) - 0.14;
    const piv = new THREE.Group(); piv.position.set(0, yb, cab.z1 + 0.05); af.add(piv);
    // burbuja alargada: más alta delante del piloto y que baja hacia atrás
    const gB = new THREE.SphereGeometry(1, seg(48), seg(24), 0, Math.PI * 2, 0, Math.PI / 2);
    { const pB = gB.attributes.position; for (let i = 0; i < pB.count; i++) { const zz = pB.getZ(i); pB.setY(i, pB.getY(i) * (1 + 0.12 * zz)); } gB.computeVertexNormals(); }
    const vid = new THREE.Mesh(gB, mVidrio);
    vid.scale.set(cab.w / 2, cab.h, lc / 2); vid.position.set(0, 0, lc / 2 - 0.05); vid.renderOrder = 3; piv.add(vid);
    const mM = K.mat("pintura", cols[2].clone().multiplyScalar(0.55), { roughness: 0.5 });
    const marco = (zRel, grosor) => {
      const u = (zRel - lc / 2) / (lc / 2), rr = Math.sqrt(Math.max(0, 1 - u * u)), hy = cab.h * rr * (1 + 0.12 * u);
      const m = K.malla(new THREE.TorusGeometry(1, grosor, 6, seg(24), Math.PI), mM); m.scale.set(cab.w / 2 * rr * 1.01, hy * 1.01, 1); m.position.set(0, 0, zRel - 0.05); piv.add(m);
    };
    marco(lc * 0.78, 0.045); marco(lc * 0.42, 0.03);
    cupula = piv;
    // parabrisas fijo delante
    if (op.piloto !== false) {
      const pi = new THREE.Group(); pi.position.set(0, yb - 0.12, zc - lc * 0.05); af.add(pi);
      const casco = K.malla(new THREE.SphereGeometry(0.15, seg(16), seg(12)), K.mat("pintura", P.epoca ? "#4a3a2a" : "#d9dde2")); casco.position.set(0, 0.42, 0); pi.add(casco);
      const visor = K.malla(new THREE.SphereGeometry(0.152, seg(16), seg(10), -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.32, Math.PI * 0.3), K.mat("vidrio", "#202a3a")); visor.position.copy(casco.position); pi.add(visor);
      const hom = K.malla(V.caja(0.46, 0.24, 0.26, { radio: 0.09 }).geometry, K.mat("tela", P.epoca ? "#5a4a33" : "#5a6150")); hom.position.set(0, 0.17, -0.02); pi.add(hom);
      const resp = K.malla(V.caja(0.4, 0.65, 0.1, { radio: 0.04 }).geometry, mOsc); resp.position.set(0, 0.3, -0.24); pi.add(resp);
    }
  }

  // ---------------------------------------------------------------- tomas, toberas, motores en góndola, hélice
  const mPintDoble = K.mat("pintura", "#ffffff", Object.assign({ vertexColors: true, map: texCamo, unico: true, side: THREE.DoubleSide, flatShading: !!P.facetas }, plano));
  for (const T of P.tomas) for (const s of T.x ? [1, -1] : [1]) {
    // conducto de sección rectangular (lateral), ovalada ancha (barbilla) o trapecial (caret), pegado al fuselaje
    // y con la boca inclinada; la tapa frontal es la boca oscura, la trasera queda dentro del fuselaje
    const lz = T.z0 - T.z1, w = T.w, h = T.h, sh = new THREE.Shape();
    if (T.tipo === "caret") { sh.moveTo(-w / 2, -h / 2); sh.lineTo(w / 2, -h / 2 + h * 0.12); sh.lineTo(w / 2 - w * 0.38, h / 2); sh.lineTo(-w / 2, h / 2); sh.closePath(); }
    const forma = T.tipo === "caret" ? sh : V.formaRedondeada(w, h, T.tipo === "barbilla" ? Math.min(w, h) * 0.42 : Math.min(w, h) * 0.14);
    const geo = new THREE.ExtrudeGeometry(forma, { depth: lz, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 2, curveSegments: 10 });
    const rake = T.tipo === "barbilla" ? -0.55 : T.tipo === "caret" ? 0.6 : 0.75;
    { const pp = geo.attributes.position; for (let i = 0; i < pp.count; i++) { const z = pp.getZ(i), y = pp.getY(i); pp.setZ(i, z + T.z1 + rake * y * clamp(z / lz, 0, 1)); } geo.computeVertexNormals(); }
    pintar(geo);
    const m = new THREE.Mesh(geo, [mOsc, mPint]); m.castShadow = m.receiveShadow = true; m.position.set(s * T.x, T.y, 0); m.scale.x = s; af.add(m);
  }
  const toberas = [];
  const texLlama = V.textura(32, 256, (c, w, h) => {
    const gr = c.createLinearGradient(0, h, 0, 0);       // v = 0 en la base (tobera)
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.75)"); gr.addColorStop(0.75, "rgba(255,255,255,0.2)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  const matLlama = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), map: texLlama, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const conoLlama = (r, l) => { const c = new THREE.CylinderGeometry(r * 0.15, r, l, seg(20), 1, true); c.translate(0, l / 2, 0); c.rotateX(-Math.PI / 2); return c; };
  for (const T of P.toberas) for (const s of T.x ? [1, -1] : [1]) {
    const gt = new THREE.Group(); gt.position.set(s * T.x, T.y, T.z); af.add(gt);
    const r = T.r, lt = r * 1.5;
    const petalos = [];
    if (T.tipo === "2d") {
      const caja = K.malla(V.caja(r * 2.1, r * 1.3, lt, { radio: 0.06 }).geometry, mTobera); caja.position.z = -lt / 2; gt.add(caja);
      const tapa2 = K.malla(new THREE.PlaneGeometry(r * 1.9, r * 1.1), K.mat("mate", "#1a1512"), false); tapa2.rotation.y = Math.PI; tapa2.position.z = -lt * 0.7; gt.add(tapa2);
      for (const k of [1, -1]) { const pv = new THREE.Group(); pv.position.set(0, k * r * 0.6, -lt); gt.add(pv); const f = K.malla(V.caja(r * 2.0, 0.05, r * 0.9, { radio: 0.02 }).geometry, mTobera); f.position.z = -r * 0.45; pv.add(f); petalos.push({ pv, k, d2: true }); }
    } else {
      const lat = new THREE.LatheGeometry([[r * 1.02, 0.0], [r * 1.0, -lt * 0.6], [r * 0.96, -lt]].map((p) => new THREE.Vector2(p[0], p[1])), seg(28)); lat.rotateX(Math.PI / 2);
      lat.scale(1, 1, 1); const cs = K.malla(lat, K.mat("metal", "#5b5856", { roughness: 0.5, side: THREE.DoubleSide })); gt.add(cs);
      const np = alto ? 16 : 8;
      const geoP = new THREE.BoxGeometry((2 * Math.PI * r) / np * 1.08, 0.025, r * 0.75); geoP.translate(0, 0, -r * 0.375);
      for (let i = 0; i < np; i++) {
        const rg = new THREE.Group(); rg.rotation.z = (i / np) * Math.PI * 2; rg.position.z = -lt; gt.add(rg);
        const pv = new THREE.Group(); pv.position.y = r * 0.95; rg.add(pv);
        const pe = K.malla(geoP, mTobera); pv.add(pe); petalos.push({ pv });
      }
    }
    const fondoT = K.malla(new THREE.CircleGeometry(r * 0.9, seg(24)), K.mat("mate", "#1a1512", { emissive: "#ff6a20", emissiveIntensity: 0, unico: true }), false);
    fondoT.rotation.y = Math.PI; fondoT.position.z = -lt * 0.55; gt.add(fondoT);
    // llama: conos aditivos + diamantes de choque
    const ll = new THREE.Group(); ll.position.z = -lt - (T.tipo === "2d" ? r * 0.8 : r * 0.6); gt.add(ll);
    const lf = r * 9;
    const ext = new THREE.Mesh(conoLlama(r * 0.88, lf), matLlama("#ff7a30", 0.9)); ll.add(ext);
    const med = new THREE.Mesh(conoLlama(r * 0.62, lf * 0.7), matLlama("#ffb060", 1.0)); ll.add(med);
    const nuc = new THREE.Mesh(conoLlama(r * 0.4, lf * 0.35), matLlama("#9fb8ff", 1.1)); ll.add(nuc);
    if (T.tipo === "2d") ll.scale.set(1.25, 0.65, 1);
    const diamantes = [];
    for (let k = 0; k < 5; k++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), matLlama("#ffe0a8", 1.3)); d.material.map = null;
      d.position.z = -(0.9 + k * 1.05) * r; d.scale.set(r * 0.32 * (1 - k * 0.13), r * 0.32 * (1 - k * 0.13) * (T.tipo === "2d" ? 0.6 : 1), r * 0.5); ll.add(d); diamantes.push(d);
    }
    const halo = A.luz("#ff9a50", r * 6, { apagado: 0, halo: 0.55 }); halo.position.z = -r * 0.3; ll.add(halo);
    toberas.push({ gt, petalos, ll, ext, med, nuc, diamantes, halo, fondoT, r, s, fase: hash(toberas.length + 1) * 10 });
  }
  const rotores = [];
  for (const M of P.pods || []) for (const s of [1, -1]) {
    const gm = new THREE.Group(); gm.position.set(s * M.x, M.y, M.z); af.add(gm);
    const r = M.r, len = M.len;
    const capo = new THREE.LatheGeometry([[0.84, -0.3], [0.86, -0.1], [0.92, 0], [0.99, -0.03], [1, -0.15], [0.98, -0.7], [0.85, -0.95], [0.75, -1.0], [0.72, -0.96]].map((p) => new THREE.Vector2(p[0] * r, p[1] * len)), seg(30));
    capo.rotateX(Math.PI / 2); add(pintar(capo), mPint, gm);
    const fondoM = K.malla(new THREE.CircleGeometry(r * 0.85, seg(24)), mOsc, false); fondoM.position.z = -len * 0.3; gm.add(fondoM);
    const esc = new THREE.LatheGeometry([[0.0001, -0.96], [0.62, -0.96], [0.6, -1.02], [0.42, -1.1], [0.0001, -1.2]].map((p) => new THREE.Vector2(p[0] * r, p[1] * len)), seg(24)); esc.rotateX(Math.PI / 2);
    gm.add(K.malla(esc, mTobera));
    const rot = new THREE.Group(); rot.position.z = -len * 0.25; gm.add(rot);
    const cono = new THREE.ConeGeometry(r * 0.28, r * 0.5, seg(16)); cono.rotateX(Math.PI / 2); rot.add(K.malla(cono, mMetal));
    if (alto) for (let i = 0; i < 18; i++) { const b = K.malla(new THREE.BoxGeometry(r * 0.05, r * 0.55, r * 0.14), K.mat("metal", "#7d838b")); b.position.y = r * 0.52; const pg = new THREE.Group(); pg.rotation.z = (i / 18) * Math.PI * 2; b.rotation.y = 0.6; pg.add(b); rot.add(pg); }
    rotores.push({ rot, vel: 1.1 });
    const pil = add(V.caja(0.25, M.y - 0.4, len * 0.55, { radio: 0.08 }).geometry, mPint); pintar(pil.geometry); pil.position.set(s * M.x * 0.75, (M.y + 0.5) / 2, M.z - len * 0.3); pil.rotation.z = s * 0.35;
  }
  if (P.helice) {
    const H = P.helice, rot = new THREE.Group(); rot.position.z = H.z; af.add(rot);
    const spin = new THREE.LatheGeometry([[0.0001, 0.8], [0.18, 0.66], [0.33, 0.35], [0.4, 0.0]].map((p) => new THREE.Vector2(p[0], p[1])), seg(24)); spin.rotateX(Math.PI / 2);
    rot.add(K.malla(spin, K.mat("pintura", op.coloresInsignia ? op.coloresInsignia[0] : "secundario")));
    const gp = A.superficie([{ p: [0.25, 0, 0.1], c: 0.22, t: 0.14, tw: -50 }, { p: [H.r * 0.5, 0, 0.12], c: 0.26, t: 0.08, tw: -30 }, { p: [H.r * 0.95, 0, 0.07], c: 0.16, t: 0.06, tw: -18 }, { p: [H.r, 0, 0.05], c: 0.1, t: 0.05, tw: -16 }], { n: 8, comba: 0.04 });
    const mP = K.mat("pintura", "#1b1c1e", { roughness: 0.5 }), mPunta = K.mat("pintura", "acento");
    for (let i = 0; i < H.palas; i++) {
      const pg = new THREE.Group(); pg.rotation.z = (i / H.palas) * Math.PI * 2; pg.add(K.malla(gp, mP)); rot.add(pg);
      const pu = K.malla(new THREE.BoxGeometry(0.16, 0.12, 0.05), mPunta); pu.position.set(H.r - 0.06, 0, 0.04); pg.add(pu);
    }
    const disco = new THREE.Mesh(new THREE.CircleGeometry(H.r, seg(40)), new THREE.MeshBasicMaterial({ color: 0x2a2b2e, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); rot.add(disco);
    rotores.push({ rot, vel: 2.6, disco });
  }
  if (P.canon) { const c = add(new THREE.CylinderGeometry(0.06, 0.07, 1.1, seg(10)), mTobera); c.rotation.x = Math.PI / 2; c.position.set(0, -0.32, zNariz + 0.2); }

  // ---------------------------------------------------------------- tren
  const trenes = [];
  const yTopAla = (x) => A.puntoPerfil(A.estacionEn(est(P.alas), Math.max(P.alas[0][0] + 0.01, x)), 0.45, -1).y;
  function pata(x, z, Tr, yTop, nariz) {
    const largo = Math.max(0.3, yTop - (-P.hEje + Tr.r));
    const pt = A.pata(K, { r: Tr.r, largo, ruedas: Tr.ruedas, mMetal, mCromo, mGoma, mLlanta, detalle: op.detalle, tirante: nariz ? 0 : (P.epoca ? 0 : -1) });
    pt.g.position.set(x, yTop, z); af.add(pt.g);
    const hojas = [], lg = largo + Tr.r, w = Tr.r * (Tr.ruedas > 1 ? 2.6 : 1.6);
    const piv = new THREE.Group(), d = K.malla(V.caja(Tr.retrae === "dentro" ? lg : 0.04, Tr.retrae === "dentro" ? 0.04 : lg * 0.9, Tr.retrae === "dentro" ? w : lg, { radio: 0.015 }).geometry, mPint);
    pintar(d.geometry);
    if (Tr.retrae === "dentro") { piv.position.set(x - Math.sign(x) * lg / 2, yTop + 0.02, z - w * 0.5); d.position.z = w / 2; }
    else { piv.position.set(x + w * 0.5, yTop, z + (Tr.retrae === "adelante" ? lg / 2 : -lg / 2)); }
    piv.add(d); af.add(piv); hojas.push({ piv });
    trenes.push({ pt, retrae: Tr.retrae, s: Math.sign(x) || 1, hojas, largo, r: Tr.r });
  }
  const Tn = P.tren;
  if (Tn.nariz) pata(0, Tn.nariz.z, Tn.nariz, fondo(Tn.nariz.z) + (P.volante ? -1.0 + 1.2 : 0.2), true);
  if (P.volante) trenes[0].pt.g.position.y = A.puntoPerfil(A.estacionEn(est(P.alas), 0.01), (P.alas[0][2] - Tn.nariz.z) / P.alas[0][3], -1).y + 0.2;
  for (const s of [1, -1]) {
    const x = Tn.princ.x, yTop = P.volante || P.recto || P.epoca || x > 1.3 ? yTopAla(x) + 0.12 : fondo(Tn.princ.z) + 0.25;
    pata(s * x, Tn.princ.z, Tn.princ, Math.min(yTop, P.volante ? 0.2 : yTop), false);
    if (Tn.princ.vaina) { const v = add(V.caja(0.62, 0.62, 2.2, { radio: 0.25 }).geometry, mPint); pintar(v.geometry); v.position.set(s * x, yTopAla(x) - 0.2, 0.3); }
  }
  // patín de cola (época) y ángulo de apoyo
  let cabSuelo = 0;
  if (Tn.cola) {
    const zc = Tn.cola.z, yb = fondo(zc), D = -zc, yTw = yb - 0.32;
    const rueda = new THREE.Group(); rueda.position.set(0, yb, zc); af.add(rueda);
    const pie = K.malla(new THREE.CylinderGeometry(0.03, 0.03, 0.32 - Tn.cola.r, 8), mMetal); pie.position.y = -(0.32 - Tn.cola.r) / 2; rueda.add(pie);
    const rr = K.malla(new THREE.CylinderGeometry(Tn.cola.r, Tn.cola.r, 0.08, seg(16)), mGoma); rr.rotation.z = Math.PI / 2; rr.position.y = -0.32 + Tn.cola.r; rueda.add(rr);
    cabSuelo = Math.asin(clamp((yTw + P.hEje) / D, -0.5, 0.5));
    trenes.push({ cola: rueda });
  }
  // centro de masa y apoyo
  const zMain = Tn.princ.z;
  const Qm = new THREE.Vector3(0, -P.hEje, zMain);
  af.rotation.x = -cabSuelo;
  af.position.copy(Qm).applyAxisAngle(new THREE.Vector3(1, 0, 0), -cabSuelo).negate();
  const CG = new THREE.Vector3(0, 0, P.cg).applyAxisAngle(new THREE.Vector3(1, 0, 0), -cabSuelo).add(af.position);
  actitud.position.copy(CG); cuerpo.position.copy(CG).negate();

  // ---------------------------------------------------------------- cargas, gancho, aerofreno
  const tipoCarga = (i, n) => {
    const c = op.cargas;
    if (Array.isArray(c)) return c[i] || null;
    if (c === "aire") return i === 0 && n > 1 ? "deposito" : "misil";
    if (c === "tierra") return i === 0 ? "contenedor" : i % 2 ? "bomba" : "misil";
    if (c === "deposito") return i === 0 ? "deposito" : null;
    return null;
  };
  const geoCarga = {};
  const carga = (tipo) => {
    if (geoCarga[tipo]) return geoCarga[tipo];
    const gr = new THREE.Group();
    if (tipo === "misil") {
      const l = 3.0, r = 0.09;
      const b = new THREE.LatheGeometry([[0.0001, l / 2 + 0.25], [r * 0.6, l / 2 + 0.12], [r, l / 2 - 0.05], [r, -l / 2], [0.0001, -l / 2]].map((p) => new THREE.Vector2(p[0], p[1])), 14); b.rotateX(Math.PI / 2);
      gr.userData.partes = [[b, mBlanco]];
      const f = new THREE.BoxGeometry(0.42, 0.012, 0.28); const f2 = f.clone(); f2.rotateZ(Math.PI / 2);
      for (const [gz, s] of [[l / 2 - 0.5, 0.6], [-l / 2 + 0.2, 1]]) for (const ff of [f, f2]) { const q = ff.clone(); q.scale(s, 1, 1); q.translate(0, 0, gz); gr.userData.partes.push([q, mBlanco]); }
      gr.userData.alto = r;
    } else if (tipo === "bomba") {
      const b = new THREE.LatheGeometry([[0.0001, 1.1], [0.12, 1.0], [0.2, 0.6], [0.2, -0.4], [0.1, -0.9], [0.0001, -0.95]].map((p) => new THREE.Vector2(p[0], p[1])), 16); b.rotateX(Math.PI / 2);
      gr.userData.partes = [[b, K.mat("pintura", "#4b5240")]];
      for (let k = 0; k < 4; k++) { const f = new THREE.BoxGeometry(0.42, 0.012, 0.3); f.rotateZ(k * Math.PI / 4 * 2 + Math.PI / 4); f.translate(0, 0, -0.85); gr.userData.partes.push([f, K.mat("pintura", "#4b5240")]); }
      gr.userData.alto = 0.2;
    } else if (tipo === "deposito") {
      const b = new THREE.LatheGeometry([[0.0001, 2.0], [0.14, 1.75], [0.3, 1.0], [0.33, 0], [0.3, -1.0], [0.14, -1.75], [0.0001, -2.0]].map((p) => new THREE.Vector2(p[0], p[1])), 18); b.rotateX(Math.PI / 2);
      gr.userData.partes = [[b, null]];
      gr.userData.alto = 0.33;
    } else {
      gr.userData.partes = [[V.caja(0.36, 0.36, 2.4, { radio: 0.14 }).geometry, K.mat("pintura", "#3a3f44")]];
      gr.userData.alto = 0.18;
    }
    return (geoCarga[tipo] = gr.userData);
  };
  const pilones = [], cargasM = [];
  const EA = est(P.alas);
  if (!P.volante) (P.pilones || []).forEach((x, i, lst) => {
    const tipo = tipoCarga(i, lst.length);
    for (const s of [1, -1]) {
      const e = A.estacionEn(EA, x), zc = e.p[2] - e.c * 0.42, yb = A.puntoPerfil(e, 0.42, -1).y;
      const pz = new THREE.Vector3(s * x, yb, zc);
      pilones.push(pz.toArray());
      if (!tipo) continue;
      const pl = add(V.caja(0.08, 0.3, Math.min(2.2, e.c * 0.7), { radio: 0.03 }).geometry, mPint); pintar(pl.geometry); pl.position.set(s * x, yb - 0.12, zc);
      const d = carga(tipo), gc = new THREE.Group(); gc.position.set(s * x, yb - 0.27 - d.alto, zc - 0.2); af.add(gc);
      for (const [geo, m] of d.partes) { const mm = K.malla(geo, m || mPint); if (!m) pintar(geo); gc.add(mm); }
      cargasM.push(gc);
    }
  });
  if (P.riel && op.cargas !== "ninguna") for (const s of [1, -1]) {
    const e = A.estacionEn(EA, P.alas[P.alas.length - 1][0]), gc = new THREE.Group(); gc.position.set(s * (P.riel + 0.05), e.p[1], e.p[2] - e.c * 0.5); af.add(gc);
    for (const [geo, m] of carga("misil").partes) gc.add(K.malla(geo, m));
    cargasM.push(gc);
  }
  let gancho = null;
  if (op.gancho && perfil) { gancho = new THREE.Group(); gancho.position.set(0, fondo(zCola + 1.2) + 0.05, zCola + 1.2); af.add(gancho); const b = K.malla(new THREE.CylinderGeometry(0.035, 0.035, 1.4, 8), mTobera); b.rotation.x = Math.PI / 2; b.position.z = -0.7; gancho.add(b); const pu = K.malla(V.caja(0.2, 0.06, 0.12, { radio: 0.02 }).geometry, K.mat("pintura", "#d8c040")); pu.position.z = -1.42; gancho.add(pu); }
  let aerofreno = null;
  if (P.aerofreno && !P.aerofreno.partido && perfil) {
    const z = P.aerofreno.z, w = Math.min(1.2, perfil(z).rx * 1.1), lA = 1.6;
    aerofreno = new THREE.Group(); aerofreno.position.set(0, tope(z) - 0.02, z); af.add(aerofreno);
    const pan = K.malla(V.caja(w, 0.05, lA, { radio: 0.03 }).geometry, mPint); pintar(pan.geometry); pan.position.z = -lA / 2; aerofreno.add(pan);
  }

  // ---------------------------------------------------------------- insignias
  if (op.insignia !== "ninguna") {
    const ci = (op.coloresInsignia || (op.insignia === "color" ? ["#1f4e9a", "#e8e8e8", "#c23a2c"] : [cols[2].clone().multiplyScalar(0.75), cols[0].clone().lerp(cols[1], 0.6), cols[2].clone().multiplyScalar(0.6)])).map((c) => "#" + K.color(c).getHexString());
    const tx = V.textura(256, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = ci[0]; c.beginPath(); c.arc(w / 2, h / 2, w * 0.48, 0, 7); c.fill();
      c.fillStyle = ci[1]; c.beginPath(); c.arc(w / 2, h / 2, w * 0.36, 0, 7); c.fill();
      c.fillStyle = ci[2]; c.beginPath();
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? w * 0.1 : w * 0.3; c.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); }
      c.closePath(); c.fill();
    });
    const mIns = K.mat("pintura", "#ffffff", { map: tx, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false, roughness: 0.6 });
    const tam = clamp(P.B * 0.09, 0.7, 2.6);
    const xI = P.alas[P.alas.length - 1][0] * 0.68, eI = A.estacionEn(EA, xI);
    if (!pivAla.length) for (const lado of [1, -1]) {
      const d = new THREE.Mesh(new THREE.CircleGeometry(tam / 2, 28), mIns); d.renderOrder = 2;
      const y = A.puntoPerfil(eI, 0.45, lado).y + lado * 0.012;
      d.position.set(lado * xI, y, eI.p[2] - eI.c * 0.45); d.rotation.x = -lado * Math.PI / 2; af.add(d);
    }
    if (perfil && !P.volante) for (const s of [1, -1]) {
      const z = lerp(zCola, 0, P.epoca ? 0.45 : 0.3), pz = perfil(z), d = new THREE.Mesh(new THREE.CircleGeometry(tam * 0.32, 28), mIns);
      d.position.set(s * (pz.rx + 0.015), pz.yc, z); d.rotation.y = s * Math.PI / 2; af.add(d);
    }
  }

  // ---------------------------------------------------------------- luces, estelas, vapor
  const tamL = Math.max(0.45, P.B / 22);
  const luzR = A.luz("#ff2a1a", tamL * 1.3), luzV = A.luz("#22ff6a", tamL * 1.3);
  luzR.position.copy(tipI).add(new THREE.Vector3(0.05, 0.03, 0)); luzV.position.copy(luzR.position).setX(-luzR.position.x); af.add(luzR, luzV);
  if (pivAla.length) { const pi = pivAla.find((q) => q.s > 0).piv.children[0], pd = pivAla.find((q) => q.s < 0).piv.children[0]; pi.add(luzR); pd.add(luzV); luzV.position.copy(luzR.position); }
  const estrobo = A.luz("#ffffff", tamL * 2.2); estrobo.position.set(0, perfil ? tope(-P.L * 0.2) + 0.1 : 1.2, -P.L * 0.2); af.add(estrobo);
  const mEst = A.matEstela("#ffffff");
  const nE = 26, estelas = [tipI.clone(), tipI.clone().setX(-tipI.x)].map((p) => { const m = A.estela(nE, 5, mEst); V.escena.add(m); return { m, p }; });
  // cono de vapor: campana suave alrededor del fuselaje sobre el ala
  const zV = P.alas[0][2] - P.alas[0][3] * 0.35, rV0 = perfil ? perfil(zV + 2).rx * 1.1 : 2, rV1 = P.B * 0.42;
  const geoV = new THREE.LatheGeometry([[rV0, 2.2], [rV0 * 1.6, 1.2], [rV1 * 0.75, -0.6], [rV1, -2.2], [rV1 * 1.03, -3.2]].map((p) => new THREE.Vector2(p[0], p[1])), seg(40));
  geoV.rotateX(Math.PI / 2);
  { const p = geoV.attributes.position, al = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { const z = p.getZ(i); al[i] = suave(2.3, 1.2, z) * suave(-3.3, -1.4, z) * (0.75 + 0.25 * K.hash(i, 9)); } geoV.setAttribute("alfa", new THREE.BufferAttribute(al, 1)); }
  const mVap = A.matEstela("#f4f7fb"); mVap.side = THREE.DoubleSide;
  const vaporM = new THREE.Mesh(geoV, mVap); vaporM.position.set(0, 0.1, zV); vaporM.scale.set(1, 0.72, 1); vaporM.renderOrder = 6; af.add(vaporM);

  // bengalas: núcleo brillante + humo
  const texHumo = V.textura(64, 64, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.55, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  const bengalas = [];
  const mHumo = new THREE.SpriteMaterial({ map: texHumo, color: 0xc9ccd0, transparent: true, depthWrite: false, opacity: 0.5 });
  if (op.sombra) {
    var sc = V.sombraContacto({ ancho: Math.min(P.B * 0.6, 8), fondo: P.L * 0.85, opacidad: op.sombra * 0.7 });
    sc.parent.remove(sc); sc.position.set(0, 0.02, CG.z); sc.rotation.set(-Math.PI / 2, 0, 0); g.add(sc);
  }
  K.soldarCosturas(g);
  if (muyBajo) {        // silueta fusionada: todo lo opaco del avión en UNA malla con color por vértice + la cúpula en otra (2 llamadas; sin piezas móviles, luces ni llamas)
    g.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(cuerpo.matrixWorld).invert(), omitir = new Set();
    if (op.tren < 0.5) for (const tr of trenes) if (tr.pt && tr.pt.g) tr.pt.g.traverse((o) => omitir.add(o));
    for (const tr of trenes) for (const h of tr.hojas || []) if (h.piv) h.piv.traverse((o) => omitir.add(o));      // compuertas del tren: abiertas o ausentes, no cuelgan
    const baseCamo = cols[0].clone().lerp(cols[1], 0.3);
    const listas = { opaco: [], vidrio: [] };
    const recoger = (o) => {
      if (!o.visible || omitir.has(o)) return;
      if (o.isMesh && o.geometry && o.geometry.attributes.position) {
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        if (!m.transparent || m === mVidrio) listas[m === mVidrio ? "vidrio" : "opaco"].push(o);
      }
      for (const h of o.children) recoger(h);
    };
    recoger(af);
    const unir = (meshes) => {
      const geos = meshes.map((o) => {
        const ge = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), n = ge.attributes.position.count;
        const M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        ge.applyMatrix4(M);
        const mats = Array.isArray(o.material) ? o.material : [o.material], vcA = ge.attributes.color || null, col = new Float32Array(n * 3);
        const grupos = Array.isArray(o.material) && ge.groups.length ? ge.groups : [{ start: 0, count: n, materialIndex: 0 }];
        for (const gr of grupos) {
          const m = mats[gr.materialIndex] || mats[0], base = m === mPint && camo ? baseCamo : (m.color || new THREE.Color(1, 1, 1)), vc = vcA && m.vertexColors ? vcA : null;
          for (let i = gr.start; i < Math.min(n, gr.start + gr.count); i++) {
            col[i * 3] = base.r * (vc ? vc.getX(i) : 1); col[i * 3 + 1] = base.g * (vc ? vc.getY(i) : 1); col[i * 3 + 2] = base.b * (vc ? vc.getZ(i) : 1);
          }
        }
        if (!ge.attributes.normal) ge.computeVertexNormals();
        const Pa = ge.attributes.position.array, Na = ge.attributes.normal.array;
        if (M.determinant() < 0) {      // lado espejado (escala −1): se invierte el sentido de las caras para no verlas del revés
          for (let t = 0; t < n; t += 3) for (const arr of [Pa, Na, col]) for (let k = 0; k < 3; k++) { const i1 = (t + 1) * 3 + k, i2 = (t + 2) * 3 + k, tmp = arr[i1]; arr[i1] = arr[i2]; arr[i2] = tmp; }
        }
        const r = new THREE.BufferGeometry();
        r.setAttribute("position", ge.attributes.position); r.setAttribute("normal", ge.attributes.normal); r.setAttribute("color", new THREE.BufferAttribute(col, 3));
        return r;
      });
      const tot = geos.reduce((a, q) => a + q.attributes.position.count, 0), P3 = new Float32Array(tot * 3), N3 = new Float32Array(tot * 3), C3 = new Float32Array(tot * 3);
      let w = 0;
      for (const q of geos) { P3.set(q.attributes.position.array, w * 3); N3.set(q.attributes.normal.array, w * 3); C3.set(q.attributes.color.array, w * 3); w += q.attributes.position.count; q.dispose(); }
      const r = new THREE.BufferGeometry();
      r.setAttribute("position", new THREE.BufferAttribute(P3, 3)); r.setAttribute("normal", new THREE.BufferAttribute(N3, 3)); r.setAttribute("color", new THREE.BufferAttribute(C3, 3));
      r.computeBoundingSphere(); r.computeBoundingBox();
      return r;
    };
    const retirar = af.children.slice(); for (const h of retirar) af.remove(h);
    if (listas.opaco.length) {
      const fm = K.malla(unir(listas.opaco), K.mat("pintura", "#ffffff", Object.assign({ vertexColors: true, flatShading: !!P.facetas }, plano)), true); fm.name = "silueta"; cuerpo.add(fm);
    }
    if (listas.vidrio.length) { const fv = K.malla(unir(listas.vidrio), mVidrio, false); fv.name = "silueta_cupula"; fv.renderOrder = 3; cuerpo.add(fv); }
  }

  // ---------------------------------------------------------------- api y vuelo
  const api = { tren: op.tren, alerones: 0, elevadores: 0, timon: 0, flaps: 0, aerofreno: 0, postcombustion: op.postcombustion, tobera: 0, motores: 1, giro: null,
    cabina: 0, gancho: 0, flecha: 20, vapor: op.vapor, estela: op.estela, luces: op.luces, cabeceo: 0, alabeo: 0, velocidad: op.velocidad, vortices: 0 };
  const pesado = P.volante || variante === "ataque";
  const cfg = { K, g, actitud, CG, cabSuelo, aoa: 4, alabeoMax: P.volante ? 35 : P.epoca ? 70 : 82, vCrucero: op.velocidad, api,
    despegue: { a: P.epoca ? 3.5 : pesado ? 3.2 : 7, vR: P.epoca ? 45 : pesado ? 70 : 78, cab: P.epoca ? 9 : 12, asc: pesado ? 8 : 14, rot: 1.8, tren: 1.5, dTren: 3, flaps: 0.5, pc: !P.epoca && !pesado },
    aterrizaje: { v: P.epoca ? 45 : pesado ? 70 : 75, tf: 3.5, fr: 4, cab: 9, tren: 15 } };
  const ctl = A.vuelo(cfg);
  api.__vuelo = ctl;
  const pistaA = (o) => { if (o.pista && o.pista.cabecera) { const c = o.pista.cabecera(o.lado || 0); o.desde = o.desde || c.desde; o.en = o.en || c.toque; o.rumbo = o.rumbo === undefined ? c.rumbo : o.rumbo; } return o; };
  api.recorrer = (o) => { const r = A.tablaRecorrer(ctl, cfg, o); ctl.agregar(r.tabla); return { t1: r.tabla.t1, largo: r.largo }; };
  api.despegar = (o) => { const r = A.tablaDespegue(cfg, pistaA(Object.assign({}, o))); ctl.agregar(r.tabla); return { t1: r.t1, tRotacion: r.tRotacion, tDespegue: r.tDespegue }; };
  api.aterrizar = (o) => { const r = A.tablaAterrizaje(cfg, pistaA(Object.assign({ tToque: 0 }, o))); ctl.agregar(r.tabla); return { t0: r.t0, tToque: r.tToque, t1: r.t1 }; };
  api.volar = (ruta, u, o) => ctl.volar(ruta, u, o);
  api.seguir = (otro, off, semilla) => ctl.seguir(otro, off, semilla);
  api.marco = (t) => { const m = ctl.marco(t), f = m.f; return { pos: m.W.toArray(), rumbo: f ? f.psi / G : g.rotation.y / G, velocidad: f ? f.v : api.velocidad }; };
  api.aMundo = (p) => { g.updateMatrixWorld(true); return new THREE.Vector3().fromArray(p).applyMatrix4(g.matrixWorld).toArray(); };
  api.pose = (o) => { for (const k in o) if (k === "aire") g.position.y = o.aire; else api[k] = o[k]; return api; };

  // Maniobras: integran rumbo, trayectoria y alabeo desde el estado en t0 (filas cada 1/60 s)
  function maniobra(o, perfilM) {
    const t0 = o.t0 || 0, s = ctl.inicio(t0), dt = 1 / 60, filas = [];
    let P0 = s.P.clone(), psi = s.psi, gam = s.gam, v = o.velocidad || s.v || cfg.vCrucero, phi0 = s.phi || 0;
    const T = perfilM.duracion;
    for (let tau = 0; tau <= T + 1e-6; tau += dt) {
      const q = perfilM.en(tau, { v, psi, gam });
      psi += q.dpsi * dt; gam += q.dgam * dt; if (q.v) v = q.v;
      if (q.gam !== undefined) gam = q.gam;
      const d = new THREE.Vector3(Math.sin(psi) * Math.cos(gam), Math.sin(gam), Math.cos(psi) * Math.cos(gam));
      if (filas.length) P0.addScaledVector(d, v * dt);
      const phi = q.phi + phi0 * (1 - suave(0, 0.4, tau));
      filas.push({ x: P0.x, y: P0.y, z: P0.z, ref: "cg", psi, gam, cab: gam, phi, alfa: (q.alfa || cfg.aoa) * G, v, rod: 0, vuela: true, n: q.n || 1, a: q.a || {} });
    }
    const tb = A.tramoTabla(t0, dt, filas); ctl.agregar(tb); return { t1: tb.t1 };
  }
  const autoPC = (x) => (toberas.length ? x : 0);
  api.tonel = (o) => {
    o = Object.assign({ duracion: 2.4, vueltas: 1, lado: "der" }, o || {});
    const sg = o.lado === "izq" ? -1 : 1, T = o.duracion;
    return maniobra(o, { duracion: T, en: (tau) => {
      const u = clamp(tau / T, 0, 1), ph = sg * 2 * Math.PI * o.vueltas * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI));
      return { dpsi: 0, dgam: 0, phi: ph, alfa: 2, a: { pc: autoPC(0.6) } };
    } });
  };
  api.viraje_cerrado = (o) => {
    o = Object.assign({ angulo: 180, lado: "izq", g: 7, entrada: 0.7, salida: 0.7 }, o || {});
    const sg = o.lado === "der" ? -1 : 1, n = Math.max(1.5, o.g), phiM = Math.acos(1 / n), s0 = ctl.inicio(o.t0 || 0), v = o.velocidad || s0.v || cfg.vCrucero;
    const w = (9.81 * Math.tan(phiM)) / v, retraso = 0.28, Tp = Math.max(0, (o.angulo * G) / w - (o.entrada + o.salida) / 2), T = o.entrada + Tp + o.salida + retraso;
    const b = (tau) => suave(0, o.entrada, tau) * (1 - suave(o.entrada + Tp, o.entrada + Tp + o.salida, tau));
    return maniobra(o, { duracion: T, en: (tau) => {
      const k = b(tau - retraso), nn = 1 + (n - 1) * k;
      return { dpsi: sg * w * k, dgam: 0, phi: -sg * phiM * b(tau), alfa: 3 + 1.3 * nn, n: nn, a: { pc: autoPC(0.7 * b(tau)), vapor: suave(4.5, 7, nn) } };
    } });
  };
  api.ascenso_vertical = (o) => {
    o = Object.assign({ g: 6, duracion: 6 }, o || {});
    const s0 = ctl.inicio(o.t0 || 0), v0 = o.velocidad || s0.v || cfg.vCrucero, q = (9.81 * (o.g - 1)) / v0;
    let g0 = null;
    return maniobra(o, { duracion: o.duracion, en: (tau, st) => {
      if (g0 === null) g0 = st.gam;
      const k = suave(0.15, 0.6, tau) * (1 - suave(Math.PI / 2 - 0.25, Math.PI / 2, st.gam));
      const v = Math.max(80, v0 - 9.81 * Math.sin(st.gam) * tau * 0.35);
      return { dpsi: 0, dgam: q * k, phi: 0, alfa: 3 + (o.g - 1) * 1.1 * k, n: 1 + (o.g - 1) * k, v, a: { pc: autoPC(suave(0, 0.4, tau)), vapor: suave(4.5, 7, 1 + (o.g - 1) * k) } };
    } });
  };
  api.pasada_baja = (o) => {
    o = Object.assign({ altura: 30, distancia: 1500, velocidad: 300, salida: "ascenso" }, o || {});
    const s0 = ctl.inicio(o.t0 || 0), v = o.velocidad, T = o.distancia / v, h0 = s0.P.y, dh = o.altura - h0;
    return maniobra(o, { duracion: T, en: (tau) => {
      const u = tau / T, eps = 0.002;
      // baja a la altura en el primer 30 %, recto, y al final tira hacia arriba
      const vz = (dh * (suave(0, 0.3, u + eps) - suave(0, 0.3, u))) / (eps * T);
      const sube = o.salida === "ascenso" ? suave(0.8, 1, u) * 22 * G : 0;
      return { dpsi: 0, dgam: 0, gam: Math.asin(clamp(vz / v, -0.6, 0.6)) + sube, phi: 0, alfa: 2 + sube / G * 0.15, v, n: 1 + sube * 6, a: { vapor: suave(0.25, 0.4, u) * (1 - suave(0.75, 0.9, u)) * suave(270, 310, v), pc: autoPC(0.5) } };
    } });
  };
  api.formacion = (n, tipo, o) => {
    n = n || 3; tipo = tipo || "v"; o = o || {};
    const sep = o.separacion || Math.max(12, P.B * 1.4), lista = [api];
    for (let i = 1; i < n; i++) {
      const k = Math.ceil(i / 2), lado = i % 2 ? 1 : -1;
      let off;
      if (tipo === "linea") off = [lado * k * sep, 0, 0];
      else if (tipo === "fila") off = [0, -i * 2.5, -i * sep * 1.4];
      else if (tipo === "escalon") off = [-i * sep * 0.8, -i * 1.2, -i * sep * 0.7];
      else if (tipo === "diamante") off = [[sep * 0.7, -1, -sep * 0.7], [-sep * 0.7, -1, -sep * 0.7], [0, -2.5, -sep * 1.4]][(i - 1) % 3];
      else off = [lado * k * sep * 0.8, -k * 1.0, -k * sep * 0.75];
      const opN = Object.assign({}, K.op, o.opciones || {}, { en: K.V, tema: K.tema, semilla: (op.semilla | 0) + i * 17 });
      delete opN.preset;
      const otro = VMBiblioteca.crear("avion_combate", opN).api;
      otro.seguir(api, off, i * 3.7);
      lista.push(otro);
    }
    return lista;
  };
  const rafagas = [];
  api.bengalas = (o) => {
    o = Object.assign({ t0: 0, n: 8, intervalo: 0.12, vida: 3.2 }, o || {});
    rafagas.push({ o, lst: null });
  };
  const armarRafaga = (o) => {
    const lst = [];
    for (let i = 0; i < o.n; i++) {
      const tl = o.t0 + i * o.intervalo, m = ctl.marco(tl), m2 = ctl.marco(tl + 1 / 30);
      const vel = m2.W.clone().sub(m.W).multiplyScalar(30);
      const lado = i % 2 ? 1 : -1, ej = new THREE.Vector3(lado * 18 * (0.7 + 0.6 * hash(i + 40)), -14 - 8 * hash(i + 60), -6).applyQuaternion(m.Q);
      const p0 = new THREE.Vector3(lado * 0.4, -0.4, -P.L * 0.25).applyQuaternion(m.Q).add(m.W);
      const nucleo = A.luz("#fff2c8", 3.2, { apagado: 0 }); V.escena.add(nucleo);
      const humo = []; for (let k = 0; k < 22; k++) { const sp = new THREE.Sprite(mHumo.clone()); sp.visible = false; sp.renderOrder = 2; V.escena.add(sp); humo.push(sp); }
      lst.push({ tl, vel, ej, p0, nucleo, humo });
    }
    return lst;
  };
  const posBengala = (b, tau, out) => { const k = 1.6, f = (1 - Math.exp(-k * tau)) / k; return out.copy(b.p0).addScaledVector(b.vel, f).addScaledVector(b.ej, f).add(new THREE.Vector3(0, -0.5 * 9.81 * 0.55 * tau * tau, 0)); };
  api.medidas = { largo: P.L, envergadura: P.B, alto: P.H, cg: CG.toArray() };
  const enPieza = (v) => v.clone().applyAxisAngle(new THREE.Vector3(1, 0, 0), -cabSuelo).add(af.position);
  api.puntos = { morro: enPieza(new THREE.Vector3(0, 0, zNariz)).toArray(), cabina: cab ? enPieza(new THREE.Vector3(0, tope((cab.z0 + cab.z1) / 2), (cab.z0 + cab.z1) / 2)).toArray() : null,
    toberas: toberas.map((t) => enPieza(t.gt.position).toArray()), pilones: pilones.map((p) => enPieza(new THREE.Vector3().fromArray(p)).toArray()),
    puntas: { I: enPieza(tipI).toArray(), D: enPieza(tipI.clone().setX(-tipI.x)).toArray() } };
  api.partes = { alas, toberas: toberas.map((t) => t.gt), cupula, cargas: cargasM, tren: trenes.map((t) => t.pt && t.pt.g) };
  api.grupo = g;

  // ---------------------------------------------------------------- cada cuadro
  const mat4 = new THREE.Matrix4(), tmp = new THREE.Vector3(), pts = Array.from({ length: nE }, () => new THREE.Vector3()), rad = new Float32Array(nE), alf = new Float32Array(nE);
  const tmpQ = new THREE.Vector3(1, 1, 1);
  K.alCuadro((t) => {
    const m = ctl.aplicar(t), f = m && m.f, au = (f && f.a) || {};
    const val = (k) => (au[k] !== undefined ? Math.max(au[k], k === "pc" ? api.postcombustion : -1) : k === "pc" ? api.postcombustion : api[k]);
    if (!ctl.activo()) actitud.rotation.set(-api.cabeceo * G, 0, api.alabeo * G, "YXZ");
    const md = ctl.activo() ? A.mandos(ctl, t) : null;
    // tren (compuertas abiertas mientras está abajo)
    const tren = clamp(val("tren"), 0, 1), kx = suave(0.15, 0.9, tren), dP = suave(0, 0.15, tren);
    const rod = f ? f.rod : 0;
    for (const tr of trenes) {
      if (tr.cola) { tr.cola.visible = true; continue; }
      tr.pt.g.visible = kx > 0.02;
      const a = (1 - kx) * Math.PI / 2;
      if (tr.retrae === "dentro") tr.pt.g.rotation.set(0, 0, tr.s * a); else tr.pt.g.rotation.set(tr.retrae === "adelante" ? -a : a, 0, 0);
      for (const h of tr.hojas) { h.piv.visible = dP > 0.01; if (tr.retrae === "dentro") h.piv.rotation.set(dP * 80 * G, 0, 0); else h.piv.rotation.set(0, 0, -dP * 80 * G); }
      for (const w of tr.pt.giros) w.rotation.x = rod / tr.r;
    }
    // superficies
    const al = api.alerones + (md ? md.alerones : 0), el = api.elevadores + (md ? md.elevadores : 0), fl = clamp(val("flaps"), 0, 1);
    for (const x of mandos.alerones) x.piv.rotation.x = -clamp(al * x.s, -25, 25) * G;
    for (const x of mandos.flaps) x.piv.rotation.x = (-fl * 25 - clamp(al * x.s * (P.aleron ? 0.4 : 1), -20, 20) - (mandos.estab.length || mandos.canards.length ? 0 : el * 0.6)) * G;
    for (const x of mandos.estab) x.piv.rotation.x = clamp(-el * 0.7 + al * x.s * 0.25, -20, 20) * G;
    for (const x of mandos.canards) x.piv.rotation.x = clamp(el * 0.6, -20, 20) * G;
    for (const tm of mandos.timones) tm.rotation.x = -clamp(api.timon, -30, 30) * G;
    const af2 = clamp(val("aerofreno"), 0, 1);
    for (const x of mandos.partidos) x.piv.rotation.x = x.lado * af2 * 38 * G;
    if (aerofreno) aerofreno.rotation.x = -af2 * 48 * G;
    for (const pa of pivAla) pa.piv.rotation.y = (clamp(api.flecha, 20, 68) - 20) * G;
    if (cupula) cupula.rotation.x = -clamp(api.cabina, 0, 1) * 38 * G;
    if (gancho) gancho.rotation.x = clamp(api.gancho, 0, 1) * 40 * G;
    // motores, toberas y llama
    const mo = clamp(val("motores"), 0, 1.2);
    for (const r of rotores) { const vu = api.giro !== null && api.giro !== undefined ? api.giro : t * mo * r.vel; r.rot.rotation.z = -vu * Math.PI * 2; if (r.disco) r.disco.material.opacity = 0.1 * suave(0.3, 0.9, mo); }
    const pc = clamp(val("pc"), 0, 1), ab = Math.max(clamp(api.tobera, 0, 1), pc);
    for (const tb of toberas) {
      for (const p of tb.petalos) { if (p.d2) p.pv.rotation.x = p.k * (-8 + 16 * ab) * G; else p.pv.rotation.x = (-9 + 15 * ab) * G; }
      const vis = pc > 0.01; tb.ll.visible = vis;
      tb.fondoT.material.emissiveIntensity = (0.15 + pc * 1.6) * (K.tema.brillo / 2.2);
      if (vis) {
        const fl1 = 1 + 0.06 * Math.sin(t * 41 + tb.fase) + 0.04 * Math.sin(t * 67 + tb.fase * 2);
        tb.ll.scale.z = (0.35 + 0.65 * pc) * fl1;
        const bril = pc * (0.85 + 0.15 * Math.sin(t * 53 + tb.fase));
        tb.ext.material.opacity = 0.55 * bril; tb.med.material.opacity = 0.6 * bril; tb.nuc.material.opacity = 0.7 * bril;
        tb.diamantes.forEach((d, k) => { d.material.opacity = bril * (0.7 - k * 0.11) * (0.85 + 0.15 * Math.sin(t * 29 + k + tb.fase)); });
        tb.halo.userData.set(pc * 0.7);
      }
    }
    // luces
    const lu = clamp(api.luces, 0, 1);
    luzR.userData.set(lu * 0.8); luzV.userData.set(lu * 0.8); estrobo.userData.set(lu * A.estrobo(t, 1.3, 0.2) * 1.3);
    // vapor
    const n = md ? md.n : 1, vp = clamp(Math.max(api.vapor, au.vapor || 0), 0, 1);
    vaporM.visible = vp > 0.01;
    if (vaporM.visible) { mVap.uniforms.opacidad.value = 0.32 * vp * (0.85 + 0.15 * Math.sin(t * 23)); vaporM.scale.set(1 + 0.04 * Math.sin(t * 17), 0.72, 1 + 0.06 * Math.sin(t * 13)); }
    // sombra de contacto
    if (sc) { sc.material.opacity = op.sombra * 0.7 * (1 - suave(0.3, 5, g.position.y)); sc.visible = sc.material.opacity > 0.01; }
    // estelas de punta de ala (con g alta o a pedido)
    const es = clamp(Math.max(api.estela, suave(3.5, 6, n) * 0.9, vp * 0.6), 0, 1);
    for (const e of estelas) e.m.visible = es > 0.01;
    if (es > 0.01) {
      const largo = 1.4;
      estelas.forEach((e) => {
        const pl = enPieza(e.p);
        for (let i = 0; i < nE; i++) {
          const u = i / (nE - 1), tau = largo * u, mm = ctl.marco(t - tau);
          mat4.compose(mm.W.clone().sub(tmp.copy(CG).applyQuaternion(mm.Q)), mm.Q, tmpQ);
          pts[i].copy(pl).applyMatrix4(mat4); rad[i] = 0.06 + tau * 0.25; alf[i] = es * suave(0, 0.06, u) * (1 - u) * 0.8;
        }
        e.m.userData.actualizar(pts, rad, alf);
      });
    }
    // bengalas
    for (const r of rafagas) if (!r.lst) r.lst = armarRafaga(r.o);
    for (const r of rafagas) for (const b of r.lst) {
      const tau = t - b.tl, vivo = tau >= 0 && tau <= r.o.vida;
      b.nucleo.visible = vivo; for (const h of b.humo) h.visible = false;
      if (tau < 0 || tau > r.o.vida + 6) continue;
      if (vivo) { posBengala(b, tau, b.nucleo.position); b.nucleo.userData.set((1 - suave(r.o.vida * 0.6, r.o.vida, tau)) * (1.1 + 0.25 * Math.sin(t * 61 + b.tl * 13))); }
      b.humo.forEach((h, k) => {
        const te = k * 0.13 + 0.04;                     // cada bocanada se emite en te y queda en el aire (deriva y crece)
        if (te > tau || te > r.o.vida) return;
        const edad = tau - te;
        posBengala(b, te, h.position); h.position.y += edad * 0.8; h.position.x += edad * 0.5;
        h.visible = true; h.scale.setScalar(2.2 + edad * 5);
        h.material.opacity = 0.62 * Math.exp(-edad / 2.6) * suave(0, 0.08, edad);
      });
    }
  });
  return api;
});
