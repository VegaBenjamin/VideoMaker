/* BIBLIOTECA · auto — automóvil genérico sin marca, con proporciones tomadas de fotos de perfil reales de cada clase:
 *   sedan, hatchback, suv, furgoneta (de reparto, puertas correderas), camioneta (pickup doble cabina), deportivo
 *   (coupé de 2 puertas), bus (minibús de techo alto) y camion (camión ligero de cabina adelantada y caja).
 * Origen en el suelo, en el centro de la huella; frente hacia +z; lado "I" (izquierda del auto, el del conductor) = +x.
 * Solo usa V (vm-3d.js). Carrocería por secciones (capó, techo con caída, hombros, pasos de rueda, paragolpes
 *   integrados), vidrios oscuros que dejan ver el interior (asientos, tablero, volante, piso), puertas que giran sobre su
 *   bisagra y dejan ver el vano, ruedas con llanta de rayos, neumático con banda y freno.
 *
 * const g = VMBiblioteca.crear("auto", {en: V, variante: "suv", color: 1, faros: 1});   const a = g.api;
 * Parámetros: variante · color (índice de paleta.carroceria, nombre de paleta o "#hex") · llantas ("metal" | "oscuro" |
 *   color) · faros, traseras, freno (0…1 al empezar) · puertas (true: puertas, capó y maletero que abren; false: fijas)
 *   · detalle ("alto" | "bajo": autos de fondo o estacionados, sin interior ni partes móviles, ~10 llamadas) · focos
 *   (false; true añade SpotLights reales a los faros: caro, de noche) · sombra (sombra de contacto, 0.5).
 * api (todo ANIMABLE con GSAP: VM.tl.to(a, {puertaI: 65, duration: .8}, t); se aplica en cada cuadro):
 *   distancia (m recorridos: las ruedas giran d / radio) · direccion (° de las ruedas delanteras; + = izquierda; el
 *   volante gira 14 veces eso) · faros, traseras (posición), freno (0…1)
 *   puertaI, puertaD (delanteras, ° 0…70) · puertaTI, puertaTD (traseras, ° 0…70; en furgoneta y bus son correderas:
 *   0…70 = cerrada…abierta del todo) · capo (° 0…55) · maletero (° 0…: tapa del sedán y deportivo 65, portón del
 *   hatchback y suv 85, puertas traseras de furgoneta y bus 100, compuerta de la camioneta 90)
 *   abrir(lado | [lados], grados) con lado "I" | "D" | "TI" | "TD" | "capo" | "maletero" · girar(grados)
 *   recorrer({puntos: [[x,z], …], t0 = 0, velocidad = 8 (m/s), arranque = 1 (s), curva = true, frenar = true}) → {t1,
 *     largo}: el auto sigue el camino en función de t (posición, giro, ruedas y dirección).
 *   medidas {largo, ancho, alto, batalla, radioRueda, cabeEnGaraje (garaje de 3,4 × 6,2 m y portón de 2,7 × 2,25 m),
 *     puerta: {I, D, TI, TD} ([x,z] en el suelo donde se para quien abre esa puerta, fuera de su barrido), capo, maletero}
 *   puestos (coordenadas del auto; para persona.alVolante y la pose de conducir):
 *     conductor {cadera [x,y,z] (punto H, sobre el cojín), giro 0 (mira a +z), volante {en: grupo, pos, normal (hacia
 *       quien conduce), radio, grosor, giro: f(t) → ° del volante}, manos {I, D} (sobre el aro a las 10 y 10), pies {I
 *       (reposapiés), D (acelerador)}, pedales {acelerador, freno}} · copiloto {cadera} · traseros [{cadera}, …]
 *   aMundo([x,z]) → [x,z] del mundo · aMundo3([x,y,z]) → [x,y,z] del mundo (posición y giro actuales del grupo)
 *   partes {carroceria, cabina, ruedas[] ({piv, giro, delantera}), puertas {I, D, TI, TD, capo, maletero} ({piv, s}),
 *     faros[], traseras[], volante, techo}.
 */
VMBiblioteca.definir("auto", /*META*/{
  "id": "auto",
  "nombre": "Automóvil",
  "categoria": "vehiculos",
  "etiquetas": ["auto", "coche", "carro", "vehiculo", "sedan", "hatchback", "suv", "furgoneta", "van", "camioneta", "pickup", "deportivo", "coupe", "bus", "minibus", "camion", "trafico", "calle", "estacionamiento", "conducir"],
  "descripcion": "Auto genérico de proporciones reales (8 clases) con carrocería por secciones, vidrios que dejan ver el interior, puertas, capó y maletero que abren sobre su bisagra, ruedas con llanta y freno que giran según la distancia, dirección y luces.",
  "dimensiones": {"largo": 4.75, "ancho": 1.83, "alto": 1.45, "nota": "sedan; hatchback 4,2 × 1,79 × 1,47; suv 4,6 × 1,85 × 1,68; furgoneta 4,97 × 1,99 × 1,96; camioneta 5,33 × 1,86 × 1,8; deportivo 4,45 × 1,85 × 1,29; bus 6,95 × 2,02 × 2,7 y camion 6,7 × 2,2 × 3,2 (estos dos no caben en el garaje)"},
  "apoyo": "suelo, centro de la huella; frente +z",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "sedan", "tipo": "texto", "opciones": ["sedan", "hatchback", "suv", "furgoneta", "camioneta", "deportivo", "bus", "camion"]},
    "color": {"defecto": 0, "tipo": "indice|color", "doc": "paleta.carroceria"},
    "llantas": {"defecto": "metal", "tipo": "texto|color"},
    "faros": {"defecto": 0, "tipo": "numero 0-1"},
    "traseras": {"defecto": 0, "tipo": "numero 0-1"},
    "freno": {"defecto": 0, "tipo": "numero 0-1"},
    "puertas": {"defecto": true, "tipo": "booleano"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "focos": {"defecto": false, "tipo": "booleano"},
    "sombra": {"defecto": 0.5, "tipo": "numero"}
  },
  "variantes": ["sedan", "hatchback", "suv", "furgoneta", "camioneta", "deportivo", "bus", "camion"],
  "presets": {
    "taxi": {"variante": "sedan", "color": "#e8b62e"},
    "familiar": {"variante": "suv", "color": 1},
    "urbano": {"variante": "hatchback", "color": 0},
    "reparto": {"variante": "furgoneta", "color": 2},
    "obra": {"variante": "camioneta", "color": 4},
    "carrera": {"variante": "deportivo", "color": 0},
    "transporte": {"variante": "bus", "color": 2},
    "mudanza": {"variante": "camion", "color": 1},
    "fondo": {"detalle": "bajo"}
  },
  "animaciones": ["distancia (ruedas)", "direccion", "faros", "traseras", "freno", "puertaI", "puertaD", "puertaTI", "puertaTD", "capo", "maletero", "recorrer"],
  "muestras": [
    {"titulo": "sedan · faros", "opciones": {"variante": "sedan", "color": 0, "faros": 1}, "vista": {"az": 35, "el": 12}},
    {"titulo": "hatchback · traseras", "opciones": {"variante": "hatchback", "color": 1, "traseras": 1, "freno": 1}, "vista": {"az": 215, "el": 12}},
    {"titulo": "suv · puertas abiertas", "opciones": {"variante": "suv", "color": 2}, "llamar": ["abrir", ["I", "TI"], 62], "vista": {"az": 60, "el": 14}},
    {"titulo": "furgoneta · corredera", "opciones": {"variante": "furgoneta", "color": 4}, "llamar": ["abrir", ["TI", "maletero"], 70], "vista": {"az": 140, "el": 12}},
    {"titulo": "camioneta", "opciones": {"variante": "camioneta", "color": 3}, "vista": {"az": -40, "el": 12}},
    {"titulo": "deportivo · perfil", "opciones": {"variante": "deportivo", "color": 0, "llantas": "oscuro"}, "llamar": ["girar", 20], "vista": {"az": 90, "el": 4}},
    {"titulo": "bus", "opciones": {"variante": "bus", "color": 2}, "vista": {"az": -35, "el": 10}},
    {"titulo": "camion", "opciones": {"variante": "camion", "color": 1}, "vista": {"az": 35, "el": 10}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G, clamp = K.clamp;
  const lerp = (a, b, u) => a + (b - a) * u;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const seg = K.segmentos;

  // ================================================================ medidas por variante
  // Sacadas de fotos de perfil (rejilla en píxeles, escala por la batalla real de la clase) y de cotas típicas de cada
  // clase. z = largo (frente +z), y = alto. techo: silueta superior [z, y, radio de esquina] de adelante hacia atrás;
  // hombro: línea de cintura (borde del capó, base de las ventanillas, borde del maletero); bajo: borde inferior
  // (paragolpes y estribo); ancho: factor del semiancho; recogido: cuánto se mete el techo respecto del hombro
  // (caída de la cabina); bombeo: comba del techo, capó y parabrisas. cotas: estaciones de capó, base del parabrisas
  // (cowl), techo, luneta y cola. puertas: canto delantero (df), divisoria del espejo (vela), pilar B (B ± Bw), puerta
  // trasera (z1 arriba, z2 abajo ante el paso de rueda, codo = banda del escalón, incl = inclinación del pilar C).
  const VAR = {
    sedan: { L: 4.75, W: 1.83, r: 0.335, tw: 0.225, ejes: [1.445, -1.335], ra: 0.39,
      techo: [[2.375, 0.70], [2.29, 0.79, 0.1], [1.6, 0.90, 0.6], [1.04, 0.99, 0.06], [0.22, 1.43, 0.4], [-0.3, 1.45, 0.7], [-0.92, 1.38, 0.4], [-1.62, 1.06, 0.1], [-2.25, 1.03, 0.12], [-2.375, 0.95]],
      hombro: [[2.375, 0.67], [2.1, 0.76], [1.4, 0.86], [1.04, 0.95], [0, 0.98], [-1.2, 1.02], [-1.7, 1.0], [-2.375, 0.92]],
      bajo: [[2.375, 0.27], [1.9, 0.23], [1.0, 0.19], [-1.0, 0.19], [-1.9, 0.27], [-2.375, 0.36]],
      ancho: [[2.375, 0.965], [1.5, 0.99], [0, 1], [-1.6, 0.99], [-2.375, 0.97]],
      recogido: [[2.375, 0.07], [1.15, 0.08], [0.95, 0.12], [0.2, 0.2], [-0.9, 0.21], [-1.65, 0.14], [-2.375, 0.08]],
      bombeo: [[2.375, 0.04], [1.5, 0.06], [1.04, 0.06], [0.6, 0.09], [0.2, 0.06], [-0.9, 0.06], [-1.3, 0.08], [-1.7, 0.05], [-2.375, 0.04]],
      Rf: 0.42, Rr: 0.34, inclF: [0.48, 0.9], inclR: [0.55, 0.5], panza: 0.08, gf: [0.06, 0.88, 0.95], bulto: [0.05, 0.03],
      cotas: { capoF: 2.22, cowl: 1.04, techoF: 0.22, techoR: -0.92, luneta: -1.62, cola: -2.25 },
      puertas: { df: 0.98, vela: 0.80, B: -0.22, Bw: 0.04, tras: { z1: -1.07, z2: -0.90, codo: 5, incl: 0.24, marco: 0.03 } },
      atras: "maletero", faro: { q: [4, 5, 6], f: 0.6, z: 0.36 }, piloto: { q: [4, 5, 6], f: 0.55, z: 0.30 }, parrilla: [2, 3], parrillaF: 0.62,
      asiento: { cadera: [0.37, 0.50, -0.17], trasera: [-1.05, 0.52], volante: [0.55, 0.36, 24], piso: 0.30 }, aleta: true },
    hatchback: { L: 4.2, W: 1.79, r: 0.315, tw: 0.205, ejes: [1.22, -1.40], ra: 0.385,
      techo: [[2.10, 0.69], [2.02, 0.78, 0.1], [1.5, 0.86, 0.5], [1.03, 0.96, 0.05], [0.24, 1.44, 0.4], [-0.6, 1.47, 0.8], [-1.51, 1.42, 0.22], [-1.86, 1.05, 0.06], [-2.04, 1.0, 0.06], [-2.10, 0.95]],
      hombro: [[2.10, 0.66], [1.85, 0.75], [1.03, 0.92], [0, 0.96], [-1.3, 1.0], [-1.8, 0.99], [-2.10, 0.92]],
      bajo: [[2.10, 0.30], [1.6, 0.23], [0.9, 0.19], [-0.9, 0.19], [-1.75, 0.26], [-2.10, 0.34]],
      ancho: [[2.10, 0.965], [1.3, 1], [-1.5, 1], [-2.10, 0.975]],
      recogido: [[2.1, 0.07], [1.12, 0.07], [0.95, 0.1], [0.2, 0.16], [-1.4, 0.16], [-1.8, 0.12], [-2.1, 0.08]],
      bombeo: [[2.1, 0.04], [1.5, 0.06], [1.03, 0.06], [0.6, 0.09], [0.24, 0.06], [-1.4, 0.06], [-1.7, 0.06], [-2.1, 0.04]],
      Rf: 0.40, Rr: 0.30, inclF: [0.47, 0.9], inclR: [0.6, 0.3], panza: 0.05, gf: [0.06, 0.88, 0.95], bulto: [0.05, 0.03],
      cotas: { capoF: 1.98, cowl: 1.03, techoF: 0.24, techoR: -1.51, luneta: -1.86, cola: -2.10 },
      puertas: { df: 0.80, vela: 0.63, B: -0.30, Bw: 0.04, tras: { z1: -1.28, z2: -0.99, codo: 5, incl: 0, marco: 0.03 } }, cuarto: [-1.32, -1.62],
      atras: "porton", faro: { q: [4, 5, 6], f: 0.58, z: 0.32 }, piloto: { q: [5, 6, 7], f: 0.5, z: 0.28 }, parrilla: [2, 3], parrillaF: 0.45,
      asiento: { cadera: [0.36, 0.53, -0.25], trasera: [-1.05, 0.56], volante: [0.52, 0.36, 24], piso: 0.30 }, aleta: true },
    suv: { L: 4.6, W: 1.85, r: 0.36, tw: 0.225, ejes: [1.38, -1.30], ra: 0.43,
      techo: [[2.30, 0.86], [2.2, 0.98, 0.12], [1.7, 1.06, 0.6], [0.93, 1.15, 0.06], [0.13, 1.62, 0.35], [-0.7, 1.68, 0.9], [-1.61, 1.65, 0.22], [-2.08, 1.18, 0.06], [-2.24, 1.12, 0.05], [-2.30, 1.06]],
      hombro: [[2.30, 0.84], [2.0, 0.96], [0.93, 1.10], [0, 1.12], [-1.5, 1.17], [-2.05, 1.13], [-2.30, 1.04]],
      bajo: [[2.30, 0.40], [1.8, 0.32], [0.9, 0.26], [-0.9, 0.26], [-1.8, 0.35], [-2.30, 0.45]],
      ancho: [[2.30, 0.96], [1.4, 1], [-1.4, 1], [-2.30, 0.975]],
      recogido: [[2.3, 0.07], [1.0, 0.07], [0.85, 0.1], [0.1, 0.16], [-1.6, 0.16], [-2.0, 0.12], [-2.3, 0.08]],
      bombeo: [[2.3, 0.045], [1.5, 0.06], [0.93, 0.06], [0.5, 0.10], [0.13, 0.06], [-1.6, 0.06], [-1.9, 0.07], [-2.3, 0.04]],
      Rf: 0.42, Rr: 0.32, inclF: [0.62, 0.7], inclR: [0.75, 0.25], panza: 0.05, gf: [0.06, 0.88, 0.95], bulto: [0.05, 0.03],
      cotas: { capoF: 2.15, cowl: 0.93, techoF: 0.13, techoR: -1.61, luneta: -2.08, cola: -2.30 },
      puertas: { df: 0.90, vela: 0.72, B: -0.21, Bw: 0.045, tras: { z1: -1.25, z2: -0.84, codo: 5, incl: 0, marco: 0.03 } }, cuarto: [-1.29, -1.78],
      atras: "porton", faro: { q: [4, 5, 6], f: 0.55, z: 0.34 }, piloto: { q: [5, 6, 7], f: 0.5, z: 0.30 }, parrilla: [2, 3, 4], parrillaF: 0.5, revest: true,
      asiento: { cadera: [0.38, 0.70, -0.16], trasera: [-0.98, 0.74], volante: [0.50, 0.36, 26], piso: 0.45 }, aleta: true, barras: true },
    furgoneta: { L: 4.97, W: 1.99, r: 0.345, tw: 0.215, ejes: [1.535, -1.395], ra: 0.42,
      techo: [[2.485, 0.80], [2.40, 0.92, 0.1], [1.9, 1.05, 0.4], [1.42, 1.18, 0.05], [0.70, 1.88, 0.25], [0.2, 1.96, 0.5], [-2.28, 1.96, 0.25], [-2.485, 1.88]],
      hombro: [[2.485, 0.75], [2.2, 0.92], [1.42, 1.12], [0.5, 1.15], [-2.485, 1.13]],
      bajo: [[2.485, 0.38], [1.9, 0.30], [1.0, 0.27], [-1.0, 0.27], [-2.0, 0.32], [-2.485, 0.40]],
      ancho: [[2.485, 0.95], [1.6, 1], [-2.485, 1]],
      recogido: [[2.485, 0.08], [1.5, 0.08], [1.3, 0.12], [0.7, 0.12], [0.4, 0.10], [-2.485, 0.10]],
      bombeo: [[2.485, 0.04], [1.42, 0.06], [0.9, 0.12], [0.6, 0.07], [-2.485, 0.07]],
      Rf: 0.40, Rr: 0.12, inclF: [0.6, 0.6], inclR: [1.0, 0.0], panza: 0.04, gf: [0.06, 0.86, 0.93], bulto: [0.04, 0.0],
      cotas: { capoF: 2.36, cowl: 1.42, techoF: 0.70, techoR: -2.40, luneta: -2.485, cola: -2.485 },
      puertas: { df: 1.06, vela: 0.92, B: 0.37, Bw: 0.045, tras: { tipo: "corredera", z1: -0.95, z2: -0.95, codo: 0, vidrio: false } },
      atras: "puertas", faro: { q: [5, 6], f: 0.55, z: 0.36 }, piloto: { q: [2, 3, 4, 5, 6], f: 0.86, vertical: true }, parrilla: [3, 4], parrillaF: 0.5, revest: true,
      asiento: { cadera: [0.40, 0.90, 0.57], volante: [0.45, 0.30, 35], piso: 0.50, mampara: 0.12, banco: true }, antena: "mastil" },
    camioneta: { L: 5.33, W: 1.86, r: 0.38, tw: 0.255, ejes: [1.735, -1.35], ra: 0.46,
      techo: [[2.665, 1.02], [2.6, 1.10, 0.06], [1.9, 1.19, 0.6], [1.27, 1.30, 0.05], [0.62, 1.74, 0.3], [0.0, 1.80, 0.6], [-0.72, 1.78, 0.12], [-0.80, 1.24, 0.03], [-2.62, 1.22, 0.03], [-2.665, 1.18]],
      hombro: [[2.665, 0.99], [2.3, 1.07], [1.27, 1.20], [0, 1.20], [-0.8, 1.18], [-2.665, 1.16]],
      bajo: [[2.665, 0.48], [2.1, 0.42], [1.2, 0.40], [-0.9, 0.42], [-1.9, 0.47], [-2.665, 0.55]],
      ancho: [[2.665, 0.96], [1.6, 1], [-2.665, 1]],
      recogido: [[2.665, 0.07], [1.4, 0.07], [1.2, 0.11], [0.6, 0.16], [-0.7, 0.15], [-0.82, 0.06], [-2.665, 0.05]],
      bombeo: [[2.665, 0.04], [1.27, 0.06], [0.9, 0.10], [0.62, 0.06], [-0.7, 0.06], [-0.85, 0.03], [-2.665, 0.02]],
      Rf: 0.28, Rr: 0.12, inclF: [0.75, 0.35], inclR: [0.9, 0.0], panza: 0.05, gf: [0.06, 0.88, 0.95], bulto: [0.04, 0.0], lunetaY: [1.36, 1.70],
      cotas: { capoF: 2.50, cowl: 1.27, techoF: 0.62, techoR: -0.72, luneta: -0.80, cola: -2.665, caja: -0.84 },
      puertas: { df: 1.22, vela: 1.05, B: 0.15, Bw: 0.045, tras: { z1: -0.74, z2: -0.74, codo: 0, incl: 0, marco: 0.03 } },
      atras: "compuerta", faro: { q: [5, 6], f: 0.58, z: 0.36 }, piloto: { q: [3, 4, 5, 6], f: 0.86, vertical: true }, parrilla: [3, 4], parrillaF: 0.55, revest: true,
      asiento: { cadera: [0.38, 0.88, 0.27], trasera: [-0.52, 0.90], volante: [0.48, 0.34, 28], piso: 0.60 }, antena: "mastil" },
    deportivo: { L: 4.45, W: 1.85, r: 0.345, tw: 0.255, ejes: [1.355, -1.095], ra: 0.385, llantaF: 0.7,
      techo: [[2.225, 0.62], [2.14, 0.71, 0.08], [1.4, 0.80, 0.6], [0.80, 0.91, 0.05], [0.20, 1.22, 0.35], [-0.3, 1.29, 0.6], [-1.30, 0.95, 0.6], [-2.05, 0.80, 0.2], [-2.225, 0.74]],
      hombro: [[2.225, 0.58], [1.9, 0.68], [1.25, 0.74], [0.8, 0.86], [-0.6, 0.90], [-1.2, 0.88], [-1.6, 0.82], [-2.225, 0.70]],
      bajo: [[2.225, 0.20], [1.7, 0.14], [0.9, 0.12], [-0.8, 0.12], [-1.7, 0.16], [-2.225, 0.24]],
      ancho: [[2.225, 0.94], [1.3, 0.97], [0, 0.95], [-1.1, 1], [-2.225, 0.97]],
      recogido: [[2.225, 0.06], [1.0, 0.06], [0.8, 0.1], [0.2, 0.2], [-0.6, 0.22], [-1.3, 0.14], [-2.225, 0.06]],
      bombeo: [[2.225, 0.04], [1.0, 0.05], [0.5, 0.08], [0.2, 0.06], [-1.3, 0.05], [-2.225, 0.03]],
      Rf: 0.36, Rr: 0.38, inclF: [0.40, 0.8], inclR: [0.48, 0.6], panza: 0.06, gf: [0.07, 0.88, 0.95], bulto: [0.05, 0.03],
      cotas: { capoF: 2.12, cowl: 0.80, techoF: 0.20, techoR: -0.45, luneta: -1.45, cola: -2.10 },
      puertas: { df: 0.76, vela: 0.58, B: -0.52, Bw: 0.02 }, cuarto: [-0.55, -1.0],
      atras: "maletero", faro: { q: [5, 6], f: 0.55, z: 0.40 }, piloto: { q: [5, 6], f: 0.3, z: 0.30 }, parrilla: [1, 2, 3], parrillaF: 0.6,
      asiento: { cadera: [0.38, 0.33, -0.40], volante: [0.50, 0.33, 22], piso: 0.18 }, rayos: 5, pinza: "acento", aleta: true },
    bus: { L: 6.95, W: 2.02, r: 0.36, tw: 0.235, ejes: [2.475, -1.855], ra: 0.44,
      techo: [[3.475, 1.02], [3.42, 1.13, 0.06], [2.85, 1.36, 0.4], [2.40, 1.50, 0.05], [1.75, 2.35, 0.25], [1.40, 2.62, 0.3], [0.9, 2.70, 0.5], [-3.28, 2.70, 0.25], [-3.475, 2.62]],
      hombro: [[3.475, 0.98], [3.0, 1.2], [2.40, 1.40], [2.0, 1.47], [-3.475, 1.45]],
      bajo: [[3.475, 0.45], [2.9, 0.38], [2.0, 0.33], [-1.2, 0.33], [-2.6, 0.40], [-3.475, 0.50]],
      ancho: [[3.475, 0.95], [2.4, 1], [-3.475, 1]],
      recogido: [[3.475, 0.08], [2.5, 0.08], [2.3, 0.12], [1.7, 0.12], [1.3, 0.10], [-3.475, 0.10]],
      bombeo: [[3.475, 0.04], [2.40, 0.06], [2.0, 0.12], [1.6, 0.08], [-3.475, 0.07]],
      Rf: 0.32, Rr: 0.12, inclF: [0.65, 0.35], inclR: [1.2, 0.0], panza: 0.04, gf: [0.05, 0.72, 0.78], bulto: [0.04, 0.0],
      cotas: { capoF: 3.36, cowl: 2.40, techoF: 1.75, techoR: -3.40, luneta: -3.475, cola: -3.475 },
      puertas: { df: 2.0, vela: 1.88, B: 1.08, Bw: 0.05, tras: { tipo: "corredera", z1: -0.58, z2: -0.58, codo: 0, marco: 0.06, lados: [-1] } },
      fijas: { "1": [[1.03, 0.10], [0.02, -0.95], [-1.03, -1.95], [-2.03, -2.95]], "-1": [[-0.66, -1.75], [-1.83, -2.95]] },
      atras: "puertas", ventanaTrasera: true, faro: { q: [5, 6], f: 0.58, z: 0.40 }, piloto: { q: [2, 3, 4, 5, 6], f: 0.86, vertical: true }, parrilla: [3, 4], parrillaF: 0.5, revest: true,
      asiento: { cadera: [0.42, 1.00, 1.43], filas: [0.30, -0.55, -1.40, -2.25, -3.05], volante: [0.42, 0.25, 40], piso: 0.55 }, antena: "mastil" },
    camion: { L: 6.7, W: 2.0, r: 0.39, tw: 0.215, ejes: [2.40, -1.10], ra: 0.47, zf: 3.35, zr: 1.30,
      techo: [[3.35, 1.30], [3.33, 1.42, 0.05], [3.22, 2.18, 0.15], [3.05, 2.36, 0.2], [1.45, 2.36, 0.15], [1.30, 2.28]],
      hombro: [[3.35, 1.26], [3.2, 1.36], [1.30, 1.38]],
      bajo: [[3.35, 0.55], [2.9, 0.52], [1.30, 0.62]],
      ancho: [[3.35, 0.97], [2.8, 1], [1.30, 1]],
      recogido: [[3.35, 0.06], [3.15, 0.09], [1.30, 0.08]],
      bombeo: [[3.35, 0.03], [3.2, 0.08], [3.0, 0.06], [1.30, 0.06]],
      Rf: 0.25, Rr: 0.10, inclF: [0.9, 0.05], inclR: [1.2, 0.0], panza: 0.03, gf: [0.06, 0.88, 0.95], bulto: [0.02, 0.0],
      cotas: { capoF: 3.35, cowl: 3.33, techoF: 3.12, techoR: 1.30, luneta: 1.30, cola: 1.30 },
      puertas: { df: 3.12, vela: 2.98, B: 2.05, Bw: 0.04 },
      atras: null, faro: { q: [2, 3], f: 0.62, z: 0.05 }, piloto: { q: [], f: 1, z: 0 }, parrilla: [4, 5, 6], parrillaF: 0.8, revest: true,
      asiento: { cadera: [0.45, 1.45, 2.50], volante: [0.42, 0.28, 50], piso: 1.05, banco: true },
      caja: { z0: 1.22, z1: -3.35, y0: 1.05, y1: 3.2, W: 2.2 }, dobleTrasera: true },
  };
  let nv = op.variante;
  if (!VAR[nv]) { if (nv) console.warn(`[auto] variante «${nv}» desconocida; se usa sedan`); nv = "sedan"; }
  const P = VAR[nv];
  const BAJO = op.detalle === "bajo", ABREN = !BAJO && op.puertas !== false, INTERIOR = !BAJO;
  const zF0 = P.zf !== undefined ? P.zf : P.L / 2, zR0 = P.zr !== undefined ? P.zr : -P.L / 2;
  const W = P.W, r = P.r, tw = P.tw, ra = P.ra, [ejeF, ejeR] = P.ejes;
  const PU = P.puertas, C = P.cotas, TR = PU.tras || null;

  // ================================================================ curvas
  function curva(keys) {          // spline cúbica monótona por claves [z, valor]
    const k = keys.slice().sort((a, b) => a[0] - b[0]), n = k.length;
    if (n === 1) return () => k[0][1];
    const d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d.push((k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return (z) => {
      if (z <= k[0][0]) return k[0][1];
      if (z >= k[n - 1][0]) return k[n - 1][1];
      let i = 0; while (i < n - 2 && z > k[i + 1][0]) i++;
      const h = k[i + 1][0] - k[i][0], t = (z - k[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * k[i + 1][1] + (t3 - t2) * h * m[i + 1];
    };
  }
  function silueta(pts) {         // polilínea con esquinas redondeadas → y(z) y longitud de arco
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], rr = p[2] || 0;
      if (i === 0 || i === pts.length - 1 || !rr) { out.push([p[0], p[1]]); continue; }
      const a = pts[i - 1], b = pts[i + 1], da = [a[0] - p[0], a[1] - p[1]], db = [b[0] - p[0], b[1] - p[1]];
      const la = Math.hypot(da[0], da[1]), lb = Math.hypot(db[0], db[1]), q = Math.min(rr, la * 0.45, lb * 0.45);
      const p1 = [p[0] + da[0] / la * q, p[1] + da[1] / la * q], p2 = [p[0] + db[0] / lb * q, p[1] + db[1] / lb * q];
      for (let k = 0; k <= 10; k++) { const t = k / 10, u = 1 - t; out.push([u * u * p1[0] + 2 * u * t * p[0] + t * t * p2[0], u * u * p1[1] + 2 * u * t * p[1] + t * t * p2[1]]); }
    }
    const L = [out[0]];
    for (const q of out.slice(1)) if (q[0] < L[L.length - 1][0] - 1e-5) L.push(q);
    const s = [0];
    for (let i = 1; i < L.length; i++) s.push(s[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    const y = (z) => {
      if (z >= L[0][0]) return L[0][1];
      if (z <= L[L.length - 1][0]) return L[L.length - 1][1];
      let lo = 0, hi = L.length - 1;
      while (hi - lo > 1) { const mi = (lo + hi) >> 1; if (L[mi][0] >= z) lo = mi; else hi = mi; }
      return lerp(L[lo][1], L[hi][1], (z - L[lo][0]) / (L[hi][0] - L[lo][0]));
    };
    const zEnS = (S) => {
      if (S <= 0) return L[0][0];
      for (let i = 1; i < L.length; i++) if (s[i] >= S) return lerp(L[i - 1][0], L[i][0], (S - s[i - 1]) / (s[i] - s[i - 1]));
      return L[L.length - 1][0];
    };
    return { y, total: s[s.length - 1], zEnS };
  }
  const sil = silueta(P.techo), topY = sil.y;
  const shY = curva(P.hombro), lowY = curva(P.bajo), anchoF = curva(P.ancho), insF = curva(P.recogido), crF = curva(P.bombeo);
  const ejesCasco = P.ejes.filter((e) => e < zF0 - 0.1 && e > zR0 + 0.1);
  const Rf = P.Rf, Rr = P.Rr;
  function planF(z, w) {          // esquinas redondeadas en planta
    let d = 0;
    if (z > zF0 - Rf) d = Rf - Math.sqrt(Math.max(0, Rf * Rf - (z - (zF0 - Rf)) ** 2));
    else if (z < zR0 + Rr) d = Rr - Math.sqrt(Math.max(0, Rr * Rr - (zR0 + Rr - z) ** 2));
    return Math.max(0.2, (w - d) / w);
  }
  function lean(y, z) {           // el frente y la cola se recogen arriba y abajo (paragolpes adelantado)
    if (z > zF0 - Rf) { const u = (z - (zF0 - Rf)) / Rf; return P.inclF[1] * (y - P.inclF[0]) ** 2 * u * u; }
    if (z < zR0 + Rr) { const u = (zR0 + Rr - z) / Rr; return -P.inclR[1] * (y - P.inclR[0]) ** 2 * u * u; }
    return 0;
  }

  // ================================================================ sección transversal (20 puntos por lado)
  // filas h: 0…7 costado bajo (estribo → hombro) · 8 moldura de cintura · 9 base del vidrio · 10 · 11 borde superior
  // del vidrio · 12 borde del marco · 13 esquina del techo (pilar A / riel) · 14…19 techo, capó o parabrisas hasta el centro
  const TL = [0, 0.06, 0.2, 0.4, 0.6, 0.78, 0.9, 1];
  const GF = [0, P.gf[0], (P.gf[0] + P.gf[1]) / 2, P.gf[1], P.gf[2], 1];
  const TH = [12, 26, 42, 58, 75, 90].map((a) => a * G);
  const NS = 2.6, cacheSec = new Map();
  function seccion(z) {
    const k = Math.round(z * 1e5);
    if (cacheSec.has(k)) return cacheSec.get(k);
    const yT = topY(z), ySh = Math.min(shY(z), yT - 0.025);
    let yL = lowY(z);
    for (const e of ejesCasco) { const dz = z - e; if (Math.abs(dz) <= ra + 1e-6) yL = Math.max(yL, r + Math.sqrt(Math.max(0, ra * ra - dz * dz))); }
    yL = Math.min(yL, ySh - 0.06);
    const wS = (W / 2) * anchoF(z), wC = wS - insF(z), yC = Math.max(yT - crF(z), ySh + 0.03);
    const pts = [];
    for (const t of TL) pts.push([wS - P.panza * (1 - t) * (1 - t) + (t === 0.78 ? 0.008 : t === 0.2 ? -0.006 : 0), lerp(yL, ySh, t)]);
    const A = [wS - 0.018, ySh + 0.014];
    for (const f of GF) pts.push([lerp(A[0], wC, f) + 0.012 * Math.sin(Math.PI * f), lerp(A[1], yC, f)]);
    for (const th of TH) pts.push([wC * Math.pow(Math.max(0, Math.cos(th)), 2 / NS), yC + (yT - yC) * Math.pow(Math.sin(th), 2 / NS)]);
    pts[19][0] = 0;
    const res = { pts, yT, ySh, yL, wS, wC, yC, f: planF(z, wS) };
    cacheSec.set(k, res);
    return res;
  }
  function vert(z, h, s) {
    const S = seccion(z), p = S.pts[h];
    return V3(s * p[0] * S.f, p[1], z - lean(p[1], z));
  }
  // punto de la piel lateral a la altura y (hasta la esquina del techo) y su normal
  function piel(z, y, s) {
    const S = seccion(z), p = S.pts;
    let h = 0; while (h < 12 && p[h + 1][1] < y) h++;
    const a = p[h], b = p[h + 1], u = clamp((y - a[1]) / Math.max(1e-6, b[1] - a[1]), 0, 1);
    const w = lerp(a[0], b[0], u), dw = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dw, dy) || 1;
    return { p: V3(s * w * S.f, y, z - lean(y, z)), n: V3(s * dy / l, -dw / l, 0).normalize() };
  }

  // ================================================================ estaciones (columnas) a lo largo del auto
  const Bf = PU.B + PU.Bw, Bt = PU.B - PU.Bw;
  const obl = [zF0, zR0, C.capoF, C.cowl, C.techoF, C.techoR, C.luneta, C.cola, PU.df, PU.vela, PU.B, Bf, Bt, zF0 - P.faro.z, zR0 + (P.piloto.z || 0), zR0 + 0.06];
  if (TR) obl.push(TR.z1, TR.z2, TR.z1 + (TR.marco || 0));
  if (P.cuarto) obl.push(P.cuarto[0], P.cuarto[1]);
  if (P.fijas) for (const k in P.fijas) for (const v of P.fijas[k]) obl.push(v[0], v[1]);
  if (C.caja !== undefined) obl.push(C.caja);
  for (const e of ejesCasco) for (const d of [ra, ra + 0.004]) obl.push(e + d, e - d);
  const libres = [], paso = BAJO ? 0.15 : 0.065;
  for (let S = 0; S <= sil.total; S += paso) libres.push(sil.zEnS(S));
  const nE = BAJO ? 3 : 7;
  for (let i = 1; i <= nE; i++) { const u = 1 - Math.cos((i / (nE + 1)) * Math.PI / 2); libres.push(zF0 - Rf * u, zR0 + Rr * u); }
  const nA = BAJO ? 7 : 15;
  for (const e of ejesCasco) for (let i = 1; i < nA; i++) libres.push(e + ra * Math.cos(Math.PI * i / nA));
  const dentro = (z) => z <= zF0 + 1e-6 && z >= zR0 - 1e-6;
  let cols = [...new Set(obl.filter(dentro).map((z) => Math.round(z * 1e4) / 1e4))].sort((a, b) => b - a);
  const fijas = cols.slice();
  for (const z of libres.filter(dentro).sort((a, b) => b - a)) {
    if (fijas.some((q) => Math.abs(q - z) < 0.012)) continue;
    if (cols.some((q) => Math.abs(q - z) < 0.014)) continue;
    cols.push(z);
  }
  cols = cols.sort((a, b) => b - a);
  const nC = cols.length;

  // pilar C inclinado: las columnas cercanas al corte trasero se corren hacia adelante en las filas altas
  // y los bordes traseros de faros y pilotos se inclinan (la óptica sube hacia atrás siguiendo el hombro)
  const filaC = (h) => (h < 8 ? 0 : h <= 13 ? GF[h - 8] : h === 14 ? 0.6 : h === 15 ? 0.2 : 0);
  const cortes = TR && TR.incl ? [{ zc: TR.z1, d: TR.incl, za: Bt, zb: TR.z1 - 0.55, g: filaC }] : [];
  const optica = (L, zc, sgn) => {
    if (!L.q.length || L.vertical) return;
    const q0 = L.q[0], q1 = L.q[L.q.length - 1] + 1;
    cortes.push({ zc, d: sgn * L.z * 0.4, za: zc + sgn * Math.min(L.z * 0.85, 0.3), zb: zc - sgn * 0.16, g: (h) => clamp((q1 - h) / Math.max(1, q1 - q0), 0, 1) });
  };
  optica(P.faro, zF0 - P.faro.z, 1);
  optica(P.piloto, zR0 + (P.piloto.z || 0), -1);
  function cizalla(z0, h) {
    let dz = 0;
    for (const c of cortes) {
      const hi = Math.max(c.za, c.zb), lo = Math.min(c.za, c.zb);
      if (z0 >= hi || z0 <= lo) continue;
      const w = (z0 - c.za) * (c.zc - c.za) >= 0 && Math.abs(z0 - c.za) <= Math.abs(c.zc - c.za) ? Math.abs(z0 - c.za) / Math.abs(c.zc - c.za) : Math.abs(z0 - c.zb) / Math.abs(c.zc - c.zb);
      dz += c.d * w * c.g(h);
    }
    return dz;
  }
  const NJ = 39, half = (j) => (j <= 19 ? j : 38 - j), ladoJ = (j) => (j < 19 ? 1 : j > 19 ? -1 : 1);
  const Pg = cols.map((z0) => { const f = []; for (let j = 0; j < NJ; j++) { const h = half(j); f.push(vert(z0 + cizalla(z0, h), h, ladoJ(j))); } return f; });
  const VP = new Map(), VN = new Map();
  const gk = (c, j) => (j === 19 ? `g${c}_19` : `g${c}_${j}`);
  for (let c = 0; c < nC; c++) for (let j = 0; j < NJ; j++) {
    const p = Pg[c][j]; VP.set(gk(c, j), p);
    let n = null;
    for (const dd of [1, 2, 3]) {
      const a = Pg[Math.min(nC - 1, c + 1)][j].clone().sub(Pg[Math.max(0, c - 1)][j]);
      const b = Pg[c][Math.min(NJ - 1, j + dd)].clone().sub(Pg[c][Math.max(0, j - dd)]);
      n = a.cross(b); if (n.lengthSq() > 1e-10) break;
    }
    if (n.lengthSq() < 1e-10) n.set(ladoJ(j), 0, 0);
    VN.set(gk(c, j), n.normalize());
  }

  // ================================================================ qué es cada cuadrilátero (dueño y material)
  const ventanas = [[PU.vela, Bf, "F", null, Bf]];
  if (TR && TR.vidrio !== false) ventanas.push([Bt, TR.z1 + (TR.marco || 0), "T", TR.lados || null, TR.z1]);
  if (P.cuarto) ventanas.push([P.cuarto[0], P.cuarto[1], "casco", null, P.cuarto[1]]);
  if (P.fijas) for (const k in P.fijas) for (const v of P.fijas[k]) ventanas.push([v[0], v[1], "casco", [Number(k)], v[1]]);
  const dloR = (s) => Math.min(...ventanas.filter((v) => !v[3] || v[3].includes(s)).map((v) => v[4]));
  const enV = (z, v, s) => z < v[0] && z > v[1] && (!v[3] || v[3].includes(s));
  function dueno(zm, q, s) {
    if (!ABREN || q < 1 || q > 11) return "casco";
    if (zm < PU.df && zm > (q >= 8 ? Bf : PU.B)) return "F";
    if (TR && (!TR.lados || TR.lados.includes(s))) {
      const fin = q >= 8 || q >= (TR.codo || 0) ? TR.z1 : TR.z2;
      if (zm < (q >= 8 ? Bt : PU.B) && zm > fin) return "T";
    }
    return "casco";
  }
  const capoActivo = C.capoF - C.cowl > 0.2;
  function cls(zm, q, s) {
    if (C.caja !== undefined && zm < C.caja && q >= 8) return null;          // caja abierta de la camioneta
    let o = dueno(zm, q, s), m = "pintura";
    if (q >= 13) {
      o = "casco";
      if (zm > C.capoF) m = "pintura";
      else if (zm > C.cowl) { if (ABREN && capoActivo && q >= 14) o = "capo"; }
      else if (zm > C.techoF) m = q >= 14 ? "vidrio" : "pintura";
      else if (zm > C.techoR) m = "pintura";
      else if (zm > C.luneta) {
        const y = topY(zm);
        m = q >= 14 && (!P.lunetaY || (y > P.lunetaY[0] && y < P.lunetaY[1])) ? "vidrio" : "pintura";
        if (ABREN && P.atras === "porton" && q >= 14) o = "tapa";
      } else if (zm > C.cola) { if (ABREN && (P.atras === "maletero" || P.atras === "porton") && q >= 14) o = "tapa"; }
      return { o, m };
    }
    if (q >= 8) {
      if (!(zm < PU.df && zm > dloR(s))) return { o, m: "pintura" };
      if (q === 8 || q === 11) return { o, m: "negro" };
      if (q === 12) return { o, m: "pintura" };
      return { o, m: ventanas.some((v) => enV(zm, v, s)) ? "vidrio" : "negro" };
    }
    const enArco = ejesCasco.some((e) => Math.abs(zm - e) < ra + 0.07);
    if (q === 0 && (P.revest || zm > ejeF + ra || zm < ejeR - ra)) m = "negro";
    if (P.revest && enArco && q <= 1) m = "negro";
    if (P.faro.q.includes(q) && zm > zF0 - P.faro.z) m = "faro";
    if (P.piloto.q.includes(q) && zm < zR0 + (P.piloto.vertical ? 0.06 : P.piloto.z)) m = "tras";
    return { o, m };
  }
  // tapas delantera y trasera: bandas q (como las filas) × fracciones del ancho f (−1 derecha … 1 izquierda)
  const FR = [...new Set([0, 0.25, 0.86, 1, P.faro.f, P.piloto.f, P.parrillaF, 0.5, 0.62].filter((x) => x > 0 && x <= 1).map((x) => Math.round(x * 1000) / 1000))].sort((a, b) => a - b);
  const FF = [...FR.slice().reverse().map((x) => -x), 0, ...FR].filter((x, i, a) => i === 0 || x !== a[i - 1]);
  function clsTapa(frente, q, fc) {
    const af = Math.abs(fc);
    if (frente) {
      if (q >= 7) return { o: "casco", m: "pintura" };
      if (P.faro.q.includes(q)) return { o: "casco", m: af > P.faro.f ? "faro" : "negro" };
      if (P.parrilla.includes(q) && af < P.parrillaF) return { o: "casco", m: "hueco" };
      if (q <= 1 && af < 0.86) return { o: "casco", m: "negro" };
      return { o: "casco", m: q === 0 && P.revest ? "negro" : "pintura" };
    }
    let o = "casco", m = "pintura";
    if (ABREN) {
      if (P.atras === "porton" && (q >= 13 || (q >= 5 && af < 0.5) || (q >= 3 && q < 5 && af < 0.62))) o = "tapa";
      else if (P.atras === "puertas" && q >= 2 && q <= 12 && af < 0.86) o = fc > 0 ? "RI" : "RD";
      else if (P.atras === "compuerta" && q >= 3 && af < 0.86) o = "tapa";
    }
    if (P.piloto.q.includes(q) && af > P.piloto.f) m = "tras";
    else if (q <= 1 && af < 0.86) m = "negro";
    else if (q === 0) m = "negro";
    else if (P.ventanaTrasera && (q === 9 || q === 10) && af > 0.1 && af < 0.8) m = "vidrio";
    if (nv === "camion") { o = "casco"; m = q <= 1 ? "negro" : "pintura"; }
    return { o, m };
  }

  // ================================================================ lista de cuadriláteros
  const quads = [], idxG = [];
  for (let c = 0; c < nC - 1; c++) {
    idxG.push([]);
    for (let j = 0; j < NJ - 1; j++) {
      const zm = (cols[c] + cols[c + 1]) / 2, q = j < 19 ? j : 37 - j, s = j < 19 ? 1 : -1;
      const k = cls(zm, q, s);
      idxG[c].push(quads.length);
      quads.push({ keys: [gk(c, j), gk(c + 1, j), gk(c + 1, j + 1), gk(c, j + 1)], o: k ? k.o : null, m: k ? k.m : null, s, zm, q, nb: null, tipo: "g", c, j });
    }
  }
  const nG = quads.length, Q = FF.length;
  const tapas = {};
  for (const frente of [true, false]) {
    const cE = frente ? 0 : nC - 1, pre = frente ? "cF" : "cR", dir = frente ? 1 : -1, bul = frente ? P.bulto[0] : P.bulto[1];
    const key = (h, i) => (h >= 19 ? gk(cE, 19) : i === 0 ? gk(cE, 38 - h) : i === Q - 1 ? gk(cE, h) : `${pre}${h}_${i}`);
    for (let h = 0; h < 19; h++) for (let i = 1; i < Q - 1; i++) {
      const L = VP.get(gk(cE, h)), R = VP.get(gk(cE, 38 - h)), f = FF[i];
      const p = R.clone().lerp(L, (f + 1) / 2); p.z += dir * bul * (1 - f * f);
      VP.set(key(h, i), p); VN.set(key(h, i), V3(0, 0, dir));
    }
    const ids = [];
    for (let h = 0; h < 19; h++) {
      ids.push([]);
      for (let i = 0; i < Q - 1; i++) {
        const fc = (FF[i] + FF[i + 1]) / 2, k = clsTapa(frente, h, fc);
        ids[h].push(quads.length);
        const ks = frente ? [key(h, i), key(h, i + 1), key(h + 1, i + 1), key(h + 1, i)] : [key(h, i), key(h + 1, i), key(h + 1, i + 1), key(h, i + 1)];
        quads.push({ keys: ks, o: k.o, m: k.m, s: Math.sign(fc), zm: frente ? zF0 : zR0, q: h, nb: null, tipo: pre, h, i });
      }
    }
    tapas[pre] = ids;
  }
  // vecinos por arista (arista e entre keys[e] y keys[e+1])
  for (let c = 0; c < nC - 1; c++) for (let j = 0; j < NJ - 1; j++) {
    const g = (cc, jj) => (cc >= 0 && cc < nC - 1 && jj >= 0 && jj < NJ - 1 ? idxG[cc][jj] : -1);
    quads[idxG[c][j]].nb = [g(c, j - 1), g(c + 1, j), g(c, j + 1), g(c - 1, j)];
  }
  for (const pre of ["cF", "cR"]) {
    const ids = tapas[pre], t = (h, i) => (h >= 0 && h < 19 && i >= 0 && i < Q - 1 ? ids[h][i] : -1);
    for (let h = 0; h < 19; h++) for (let i = 0; i < Q - 1; i++) {
      quads[ids[h][i]].nb = pre === "cF" ? [t(h - 1, i), t(h, i + 1), t(h + 1, i), t(h, i - 1)] : [t(h, i - 1), t(h + 1, i), t(h, i + 1), t(h - 1, i)];
    }
  }
  const llave = (qd) => (qd.o === "F" || qd.o === "T" ? qd.o + (qd.s > 0 ? "I" : "D") : qd.o);
  for (const qd of quads) qd.k = qd.o ? llave(qd) : null;

  // ================================================================ objetos (mallas con grupos por material)
  const OBJ = {};
  function obj(k) {
    return OBJ[k] || (OBJ[k] = { k, pos: [], nrm: [], calc: [], keys: new Map(), tri: {} });
  }
  function vtx(o, key, p, n) {
    let i = key ? o.keys.get(key) : undefined;
    if (i !== undefined) return i;
    i = o.pos.length / 3; o.pos.push(p.x, p.y, p.z);
    if (n) { o.nrm.push(n.x, n.y, n.z); o.calc.push(false); } else { o.nrm.push(0, 0, 0); o.calc.push(true); }
    if (key) o.keys.set(key, i);
    return i;
  }
  function tri(o, m, a, b, c) { if (a === b || b === c || a === c) return; (o.tri[m] || (o.tri[m] = [])).push(a, b, c); }
  function cuad(o, m, a, b, c, d) { tri(o, m, a, b, c); tri(o, m, a, c, d); }
  const _nm = new THREE.Matrix3();
  function agregar(o, m, geo, mx) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (mx) g.applyMatrix4(mx);
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, b = o.pos.length / 3;
    for (let i = 0; i < p.count; i++) { o.pos.push(p.getX(i), p.getY(i), p.getZ(i)); o.nrm.push(n.getX(i), n.getY(i), n.getZ(i)); o.calc.push(false); }
    for (let i = 0; i < p.count; i += 3) tri(o, m, b + i, b + i + 1, b + i + 2);
    g.dispose(); void _nm;
  }
  const M4 = (x, y, z, rx, ry, rz, sx, sy, sz) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, "YXZ")), V3(sx || 1, sy || 1, sz || 1));
  function invertir(geo) {        // normales hacia dentro (forros vistos desde el hueco)
    const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    const ix = geo.index; if (ix) for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, a); }
    return geo;
  }
  const caja = (w, h, d, rad) => (rad ? V.caja(w, h, d, { radio: rad, segmentos: BAJO ? 1 : 3 }).geometry : new THREE.BoxGeometry(w, h, d));

  // insets de las partes móviles (la ranura entre puerta y carrocería)
  const movil = (k) => k && k !== "casco";
  const inset = new Map();
  for (const qd of quads) {
    if (!movil(qd.k) || !qd.nb) continue;
    const cen = qd.keys.reduce((a, k) => a.add(VP.get(k)), V3(0, 0, 0)).multiplyScalar(0.25);
    for (let e = 0; e < 4; e++) {
      const nb = qd.nb[e];
      if (nb < 0 || quads[nb].k === qd.k) continue;
      const a = qd.keys[e], b = qd.keys[(e + 1) % 4], mid = VP.get(a).clone().add(VP.get(b)).multiplyScalar(0.5), d = cen.clone().sub(mid).normalize();
      for (const k of [a, b]) { const id = qd.k + "|" + k; inset.set(id, (inset.get(id) || V3(0, 0, 0)).add(d)); }
    }
  }
  const posDe = (k, key) => { const p = VP.get(key).clone(), d = inset.get(k + "|" + key); if (d && d.lengthSq() > 0) p.addScaledVector(d.normalize(), 0.0035); return p; };
  const cabina = (zm) => zm < C.cowl + 0.02 && zm > (P.atras === "maletero" ? C.luneta : C.caja !== undefined ? C.caja : zR0) - 0.02;
  const PROF = { FI: 0.06, FD: 0.06, TI: 0.06, TD: 0.06, capo: 0.03, tapa: 0.04, RI: 0.05, RD: 0.05, casco: 0.025 };
  function franja(o, m, a, b, na, nb, d) {
    const a2 = a.clone().addScaledVector(na, -d), b2 = b.clone().addScaledVector(nb, -d);
    for (const inv of [false, true]) {
      const i = [a, b, b2, a2].map((p) => vtx(o, null, p));
      if (inv) cuad(o, m, i[0], i[3], i[2], i[1]); else cuad(o, m, i[0], i[1], i[2], i[3]);
    }
  }
  for (const qd of quads) {
    if (!qd.k) continue;
    const O = obj(qd.k), ps = qd.keys.map((k) => posDe(qd.k, k));
    const ids = qd.keys.map((k, e) => vtx(O, k, ps[e]));
    cuad(O, qd.m, ids[0], ids[1], ids[2], ids[3]);
    if (!INTERIOR) continue;
    const d = PROF[qd.k] || 0.03;
    const interior = qd.m !== "vidrio" && (qd.k !== "casco" || (qd.tipo === "g" && cabina(qd.zm) && qd.q >= 1));
    if (interior) {
      const mi = qd.k === "casco" ? (qd.q >= 12 ? "techoInt" : "interior") : qd.k === "capo" ? "hueco" : "interior";
      const ii = qd.keys.map((k, e) => vtx(O, "i" + k, ps[e].clone().addScaledVector(VN.get(k), -d)));
      cuad(O, mi, ii[0], ii[3], ii[2], ii[1]);
    }
    if (!ABREN || !qd.nb) continue;
    for (let e = 0; e < 4; e++) {
      const nb = qd.nb[e];
      if (nb < 0 || !quads[nb].k || quads[nb].k === qd.k) continue;
      if (qd.k === "casco" && !movil(quads[nb].k)) continue;
      const ka = qd.keys[e], kb = qd.keys[(e + 1) % 4];
      if (qd.k === "casco") franja(O, "sello", ps[e], ps[(e + 1) % 4], VN.get(ka), VN.get(kb), 0.07);
      else franja(O, qd.m === "pintura" ? "pintura" : "negro", ps[e], ps[(e + 1) % 4], VN.get(ka), VN.get(kb), d);
    }
  }
  const casco = obj("casco");

  // ================================================================ materiales
  const cPint = K.color(op.color === undefined ? 0 : op.color, "carroceria");
  const oscuro = K.color("oscuro");
  const MAT = {
    pintura: K.mat("pintura", cPint),
    vidrio: BAJO ? K.mat("vidrio", "vidrio") : K.mat("vidrio", "vidrio", { transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }),
    negro: K.mat("plastico", oscuro.clone().multiplyScalar(0.55), { roughness: 0.35 }),
    hueco: K.mat("mate", oscuro.clone().multiplyScalar(0.35)),
    sello: K.mat("goma", oscuro.clone().multiplyScalar(0.5)),
    faro: K.mat("plastico", K.mezcla("vidrio", "claro", 0.45), { metalness: 0.6, emissive: K.color("faro"), emissiveIntensity: 0, unico: true, clearcoat: 1, roughness: 0.12 }),
    tras: K.mat("plastico", "#6e0f0c", { emissive: K.color("freno"), emissiveIntensity: 0, unico: true, clearcoat: 1, roughness: 0.18 }),
    interior: K.mat("plastico", K.mezcla("oscuro", "neutro", 0.25)),
    techoInt: K.mat("tela", K.mezcla("neutro", "claro", 0.35)),
    tela: K.mat("tela", K.mezcla("oscuro", "neutro", 0.12)),
    alfombra: K.mat("mate", K.mezcla("oscuro", "neutro", 0.12)),
    claro: K.mat("plastico", "claro"),
    cromo: K.mat("cromo"),
    metal: K.mat("metal", K.mezcla("metal", "oscuro", 0.35)),
    motor: K.mat("metal", K.mezcla("oscuro", "metal", 0.3)),
    pantalla: K.mat("vidrio", oscuro.clone().multiplyScalar(0.3)),
    caja: K.mat("pintura", "claro"),
  };
  if (nv === "camion" && !op.color && op.color !== 0) MAT.pintura = K.mat("pintura", "claro");
  const mGoma = K.mat("goma", "#17181b");
  const mLlanta = op.llantas === "oscuro" ? K.mat("metal", "#2b2e33", { roughness: 0.35, side: THREE.DoubleSide })
    : op.llantas === "metal" || !op.llantas ? K.mat("metal", "metal", { side: THREE.DoubleSide }) : K.mat("pintura", op.llantas, { side: THREE.DoubleSide });
  const mDisco = K.mat("metal", K.mezcla("metal", "oscuro", 0.45), { roughness: 0.45 });
  const mPinza = K.mat("pintura", P.pinza ? P.pinza : K.mezcla("oscuro", "neutro", 0.35));
  const mFaro = MAT.faro, mTras = MAT.tras;

  // ================================================================ detalles fijos de la carrocería
  const yAt = (z, t) => { const S = seccion(z); return lerp(S.yL, S.ySh, t); };
  const wAt = (z) => seccion(z).wS * seccion(z).f;
  const zTapa = (frente, y, x) => { const z = frente ? zF0 : zR0, w = wAt(z), f = clamp(x / w, -1, 1); return z - lean(y, z) + (frente ? 1 : -1) * (frente ? P.bulto[0] : P.bulto[1]) * (1 - f * f); };
  // pasos de rueda (forro oscuro) y bajos
  for (const e of P.ejes) {
    if (!ejesCasco.includes(e)) continue;
    const w0 = (W / 2) * anchoF(e) - 0.03, ancho = tw + 0.14;
    for (const s of [1, -1]) {
      const g = invertir(new THREE.CylinderGeometry(ra - 0.004, ra - 0.004, ancho, seg(BAJO ? 12 : 28), 1, true, 0, Math.PI));
      g.rotateZ(Math.PI / 2);                                  // medio cilindro de eje x, sobre la rueda, visto por dentro
      agregar(casco, "hueco", g, M4(s * (w0 - ancho / 2), r, e));
      const t = new THREE.CircleGeometry(ra - 0.004, seg(BAJO ? 12 : 28), 0, Math.PI); t.rotateY(s * Math.PI / 2);
      agregar(casco, "hueco", t, M4(s * (w0 - ancho), r, e));
    }
  }
  {
    const yb = Math.min(...cols.map((z) => seccion(z).yL)) + 0.01, wi = Math.min(...P.ejes.map((e) => (W / 2) * anchoF(e))) - tw - 0.09;
    const zu0 = Math.min(zF0 - 0.2, ejeF + ra), zu1 = Math.max(zR0 + 0.2, ejeR - ra);
    agregar(casco, "hueco", new THREE.BoxGeometry(2 * wi, 0.02, zu0 - zu1), M4(0, yb, (zu0 + zu1) / 2));
    const tramos = [[zF0 - 0.12, ejeF + ra + 0.02], [ejeF - ra - 0.02, ejeR + ra + 0.02], [ejeR - ra - 0.02, zR0 + 0.12]].filter((t) => t[0] - t[1] > 0.1 && t[1] >= zR0 && t[0] <= zF0);
    for (const t of tramos) { const wz = Math.min(wAt(t[0]), wAt(t[1])) - 0.07; agregar(casco, "hueco", new THREE.BoxGeometry(2 * wz, 0.02, t[0] - t[1]), M4(0, Math.max(seccion(t[0]).yL, seccion(t[1]).yL) + 0.03, (t[0] + t[1]) / 2)); }
  }
  // matrículas, rejilla, limpiaparabrisas, antena, escape
  function matricula(frente, y) {
    const z = zTapa(frente, y, 0) + (frente ? 1 : -1) * 0.006, ry = frente ? 0 : Math.PI;
    agregar(casco, "negro", caja(0.54, 0.145, 0.01, 0.006), M4(0, y, z, 0, ry));
    agregar(casco, "claro", caja(0.52, 0.125, 0.012, 0.005), M4(0, y, z + (frente ? 1 : -1) * 0.003, 0, ry));
  }
  {
    const yF = yAt(zF0, 0.3), yR = yAt(zR0, nv === "sedan" || nv === "deportivo" ? 0.5 : 0.45);
    if (nv !== "camion") matricula(true, yF);
    if (P.atras) matricula(false, yR);
    if (!BAJO) {
      const q0 = Math.min(...P.parrilla), q1 = Math.max(...P.parrilla), ya = yAt(zF0, TL[q0]), yb = yAt(zF0, TL[q1 + 1]);
      const wg = P.parrillaF * wAt(zF0) * 0.96, n = Math.max(2, Math.round((yb - ya) / 0.045));
      for (let i = 1; i < n; i++) { const y = lerp(ya, yb, i / n); if (nv !== "camion" && Math.abs(y - yF) < 0.08) continue; agregar(casco, "negro", caja(2 * wg, 0.014, 0.022, 0.004), M4(0, y, zTapa(true, y, 0) - 0.006)); }
      // limpiaparabrisas apoyados en la base del parabrisas
      const zc = C.cowl - 0.07, yc = topY(zc) + 0.012, incl = Math.atan2(topY(C.cowl - 0.25) - topY(C.cowl), 0.25);
      const wC = seccion(zc).wC;
      for (const [x0, lar] of [[wC * 0.05, wC * 0.8], [-wC * 0.85, wC * 0.75]]) {
        agregar(casco, "negro", caja(lar, 0.012, 0.022, 0.004), M4(x0 + lar / 2, yc, zc, incl));
        agregar(casco, "negro", caja(0.03, 0.02, 0.06, 0.006), M4(x0 + 0.03, yc - 0.01, C.cowl + 0.01));
      }
      if (P.antena === "mastil") agregar(casco, "negro", new THREE.CylinderGeometry(0.004, 0.006, 0.38, 6), M4(-0.2, topY(C.techoF - 0.15) + 0.19, C.techoF - 0.15, -0.25));
      else if (nv !== "camion") {
        const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-0.17, 0); s.quadraticCurveTo(-0.05, 0.02, -0.02, 0.065); s.quadraticCurveTo(0.01, 0.04, 0, 0);
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2, curveSegments: 6 });
        g.translate(0, 0, -0.02); g.rotateY(-Math.PI / 2);
        const za = C.techoR + 0.17; agregar(casco, "negro", g, M4(0, topY(za) - 0.006, za));
      }
      if (nv !== "camion") {
        const ze = zR0 + 0.03, ye = seccion(zR0 + 0.2).yL - 0.035;
        const g = new THREE.CylinderGeometry(0.036, 0.036, 0.14, seg(14), 1, true); g.rotateX(Math.PI / 2);
        agregar(casco, "cromo", g, M4(-0.42, ye, ze - 0.02));
        agregar(casco, "hueco", new THREE.CircleGeometry(0.03, seg(12)), M4(-0.42, ye, ze - 0.085, 0, Math.PI));
      }
      if (P.barras) for (const s of [1, -1]) {
        const x = s * (seccion(C.techoF - 0.6).wC * 0.72);
        agregar(casco, "negro", caja(0.035, 0.03, C.techoF - C.techoR - 0.3, 0.01), M4(x, topY((C.techoF + C.techoR) / 2) + 0.01, (C.techoF + C.techoR) / 2));
      }
    }
  }
  // focos (marcadores de posición de los faros) y pilotos de la cola
  const faros = [], traseras = [];
  for (const s of [1, -1]) {
    const yh = yAt(zF0, (TL[P.faro.q[0]] + TL[P.faro.q[P.faro.q.length - 1] + 1]) / 2);
    const o = new THREE.Object3D(); o.position.set(s * wAt(zF0) * 0.8, yh, zTapa(true, yh, s * wAt(zF0) * 0.8)); faros.push(o);
  }

  // ================================================================ caja abierta (camioneta) y camión
  if (C.caja !== undefined) {
    const z0 = C.caja - 0.02, z1 = zR0 + 0.04, zc = (z0 + z1) / 2, lar = z0 - z1;
    const yP = shY(-1.5) + 0.016, w = wAt(-1.5), yFl = 0.84;
    agregar(casco, "interior", new THREE.BoxGeometry(2 * (w - 0.06), 0.03, lar), M4(0, yFl, zc));
    for (const s of [1, -1]) {
      agregar(casco, "interior", new THREE.BoxGeometry(0.06, yP - yFl, lar), M4(s * (w - 0.055), (yP + yFl) / 2, zc));
      agregar(casco, "pintura", caja(0.1, 0.028, lar + 0.02, 0.01), M4(s * (w - 0.045), yP, zc));
      agregar(casco, "interior", caja(0.24, r + ra + 0.06 - yFl, 2 * ra, 0.05), M4(s * (w - 0.17), (r + ra + 0.06 + yFl) / 2, ejeR));
    }
    agregar(casco, "interior", new THREE.BoxGeometry(2 * w - 0.06, yP - yFl, 0.05), M4(0, (yP + yFl) / 2, z0));
  }
  if (P.caja) {
    const B = P.caja, zc = (B.z0 + B.z1) / 2, lar = B.z0 - B.z1, h = B.y1 - B.y0;
    agregar(casco, "caja", caja(B.W, h, lar, 0.05), M4(0, B.y0 + h / 2, zc));
    for (const s of [1, -1]) {
      agregar(casco, "metal", caja(0.03, 0.08, lar, 0.01), M4(s * (B.W / 2 + 0.005), B.y0 + 0.05, zc));
      agregar(casco, "metal", caja(0.03, 0.06, lar, 0.01), M4(s * (B.W / 2 + 0.005), B.y1 - 0.04, zc));
      agregar(casco, "metal", caja(0.12, 0.2, 5.6, 0), M4(s * 0.46, 0.78, -0.3));                       // largueros
      agregar(casco, "negro", caja(0.02, 0.06, 1.9, 0), M4(s * (B.W / 2 - 0.08), 0.62, 0.65));         // defensa lateral
      agregar(casco, "hueco", caja(0.02, 0.38, 0.4, 0), M4(s * (B.W / 2 - 0.18), 0.42, ejeR - ra - 0.08));  // faldón
    }
    if (!BAJO) for (let i = 1; i < 7; i++) agregar(casco, "metal", caja(0.02, h - 0.1, 0.02, 0), M4(0, B.y0 + h / 2, B.z1 - 0.005).multiply(M4(-B.W / 2 + i * B.W / 7, 0, 0)));
    agregar(casco, "metal", caja(B.W - 0.1, 0.04, 0.03, 0), M4(0, B.y0 + 0.3, B.z1 - 0.012));
    agregar(casco, "motor", new THREE.CylinderGeometry(0.22, 0.22, 0.9, seg(18)).rotateZ(Math.PI / 2), M4(0.72, 0.62, 0.65).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));
    agregar(casco, "negro", caja(B.W - 0.2, 0.12, 0.1, 0.02), M4(0, 0.55, B.z1 + 0.1));              // barra antiempotramiento
    for (const s of [1, -1]) {
      const m = new THREE.Mesh(caja(0.22, 0.09, 0.04, 0.01), mTras); m.position.set(s * (B.W / 2 - 0.25), 0.72, B.z1 + 0.03); traseras.push(m);
      agregar(casco, "negro", caja(0.3, 0.14, 0.06, 0.01), M4(s * (B.W / 2 - 0.25), 0.72, B.z1 + 0.07));
    }
  }

  // ================================================================ interior
  const A = P.asiento, hip = A.cadera;
  const yS = (z) => seccion(z).ySh;
  const volC = V3(hip[0], hip[1] + A.volante[1], hip[2] + A.volante[0]), inclV = A.volante[2] * G;
  const volN = V3(0, Math.sin(inclV), -Math.cos(inclV));
  const puestos = { conductor: { cadera: hip.slice(), giro: 0 }, copiloto: { cadera: [-hip[0], hip[1], hip[2]] }, traseros: [] };
  if (A.trasera) for (const x of [0.38, 0, -0.38]) puestos.traseros.push({ cadera: [x, A.trasera[1], A.trasera[0]] });
  if (A.filas) for (const z of A.filas) for (const x of [0.62, 0.18, -0.55]) puestos.traseros.push({ cadera: [x, hip[1] - 0.02, z] });
  let volante = null;
  if (INTERIOR) {
    const wIn = (z) => wAt(z) - 0.11, yF = A.piso, zA = C.cowl, zB2 = P.atras === "maletero" ? C.luneta : C.caja !== undefined ? C.caja : zR0 + 0.15;
    agregar(casco, "alfombra", new THREE.BoxGeometry(2 * wIn((zA + zB2) / 2), 0.04, zA - zB2), M4(0, yF - 0.02, (zA + zB2) / 2));
    // tablero: perfil extruido a lo ancho, detrás del parabrisas y delante del volante
    const s = new THREE.Shape(), yCw = topY(zA);
    const bz = volC.z + 0.17, by = Math.min(volC.y + 0.1, topY(bz) - 0.06);
    s.moveTo(zA - 0.03, Math.min(yCw - 0.04, topY(zA - 0.03) - 0.03)); s.lineTo(bz, by); s.quadraticCurveTo(volC.z + 0.08, by - 0.02, volC.z + 0.12, volC.y - 0.06);
    s.lineTo(Math.min(volC.z + 0.2, zA - 0.08), volC.y - 0.22); s.lineTo(Math.min(volC.z + 0.46, zA - 0.06), yF + 0.04); s.lineTo(zA - 0.03, yF + 0.04); s.closePath();
    const wd = wIn(volC.z + 0.2) - 0.01;
    const gd = new THREE.ExtrudeGeometry(s, { depth: 2 * wd, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 6 });
    gd.translate(0, 0, -wd);
    agregar(casco, "interior", gd, new THREE.Matrix4().makeBasis(V3(0, 0, 1), V3(0, 1, 0), V3(-1, 0, 0)));
    agregar(casco, "negro", caja(0.36, 0.08, 0.16, 0.03), M4(hip[0], by + 0.03, volC.z + 0.2, -0.2));                 // visera del cuadro
    agregar(casco, "pantalla", caja(0.26, 0.16, 0.02, 0.008), M4(0, by - 0.02, volC.z + 0.2, -0.35));                 // pantalla central
    agregar(casco, "interior", caja(0.24, 0.22, Math.max(0.2, volC.z - hip[2] + 0.1), 0.04), M4(0, yF + 0.11, (volC.z + 0.3 + hip[2] - 0.2) / 2));   // consola
    agregar(casco, "negro", new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), M4(0, yF + 0.27, hip[2] + 0.32, -0.3));
    // vano del motor bajo el capó y fondo del maletero
    if (capoActivo) {
      const z0 = C.cowl - 0.02, z1 = C.capoF - 0.04, wi = Math.min(wAt(z0), wAt(z1)) - tw - 0.12;
      let yt = 9; for (let k = 0; k <= 8; k++) yt = Math.min(yt, seccion(lerp(z0, z1, k / 8)).ySh);
      yt -= 0.07; const yb = Math.max(r - 0.05, yt - 0.45), zc = (z0 + z1) / 2, lz = z0 - z1;
      agregar(casco, "hueco", new THREE.BoxGeometry(2 * wi, yt - yb, lz), M4(0, (yt + yb) / 2, zc));
      agregar(casco, "motor", caja(Math.min(0.62, wi * 1.1), 0.2, Math.min(0.5, lz * 0.55), 0.03), M4(0.05, yt + 0.08, zc - 0.03));
      agregar(casco, "negro", caja(0.24, 0.1, 0.34, 0.04), M4(-wi * 0.6, yt + 0.05, zc + 0.05));
      agregar(casco, "negro", caja(0.2, 0.16, 0.16, 0.02), M4(wi * 0.68, yt + 0.08, z0 - 0.15));
      agregar(casco, "claro", new THREE.CylinderGeometry(0.06, 0.06, 0.12, 12), M4(-wi * 0.7, yt + 0.06, z0 - 0.14));
      agregar(casco, "negro", caja(2 * wi, 0.04, 0.06, 0.01), M4(0, yt + 0.02, z0 - 0.03));
    }
    if (P.atras === "maletero") {
      const z0 = C.luneta - 0.02, z1 = zR0 + 0.12, wi = wAt(z0) - 0.12, yf = seccion(zR0 + 0.2).yL + 0.2;
      agregar(casco, "alfombra", new THREE.BoxGeometry(2 * wi, 0.03, z0 - z1), M4(0, yf, (z0 + z1) / 2));
      agregar(casco, "interior", new THREE.BoxGeometry(2 * wi, shY(z0) - yf, 0.03), M4(0, (shY(z0) + yf) / 2, z0));
    }
    // asientos
    const asiento = (x, y, z, ancho, conRespaldo) => {
      agregar(casco, "tela", caja(ancho, 0.12, 0.5, 0.05), M4(x, y - 0.09, z + 0.12, -0.08));
      agregar(casco, "interior", caja(ancho * 0.7, Math.max(0.05, y - 0.15 - yF), 0.38, 0.02), M4(x, (y - 0.15 + yF) / 2, z + 0.12));
      if (conRespaldo !== false) {
        agregar(casco, "tela", caja(ancho * 0.96, 0.64, 0.12, 0.05), M4(x, y + 0.25, z - 0.14, -0.3));
        agregar(casco, "tela", caja(Math.min(0.26, ancho * 0.5), 0.17, 0.1, 0.04), M4(x, y + 0.64, z - 0.25, -0.2));
      }
    };
    asiento(hip[0], hip[1], hip[2], 0.5);
    asiento(-hip[0], hip[1], hip[2], A.banco ? 0.8 : 0.5);
    if (A.banco) puestos.copiloto.cadera[0] = -hip[0] + 0.1;
    if (A.trasera) asiento(0, A.trasera[1], A.trasera[0], 2 * wIn(A.trasera[0]) - 0.12);
    if (A.filas) for (const z of A.filas) { asiento(0.4, hip[1] - 0.02, z, 0.9); asiento(-0.55, hip[1] - 0.02, z, 0.48); }
    if (A.mampara !== undefined) { const zm = PU.B - A.mampara, ym = topY(zm); agregar(casco, "interior", new THREE.BoxGeometry(2 * wIn(zm), ym - yF - 0.06, 0.03), M4(0, (ym + yF) / 2 - 0.03, zm)); }
    // pedales
    puestos.conductor.pedales = { acelerador: [hip[0] - 0.13, yF + 0.1, hip[2] + A.volante[0] + 0.42], freno: [hip[0] + 0.02, yF + 0.11, hip[2] + A.volante[0] + 0.40] };
    for (const p of [puestos.conductor.pedales.acelerador, puestos.conductor.pedales.freno]) agregar(casco, "negro", caja(0.07, 0.11, 0.02, 0.005), M4(p[0], p[1], p[2], -0.5));
    // volante: aro, buje y tres rayos; gira alrededor de su columna
    const gv = [new THREE.TorusGeometry(0.185, 0.017, seg(8), seg(36)), new THREE.CylinderGeometry(0.05, 0.055, 0.05, seg(16)).rotateX(Math.PI / 2)];
    for (const a of [0, 180, 270]) { const b = new THREE.BoxGeometry(0.15, 0.03, 0.014); b.translate(0.09, 0, 0); b.rotateZ(a * G); gv.push(b); }
    const vol = new THREE.Group(); vol.position.copy(volC);
    const zL = volN.clone(), yL = V3(0, Math.cos(inclV), Math.sin(inclV)), xL = yL.clone().cross(zL);
    vol.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xL, yL, zL));
    const volGiro = K.malla(K.fusionar(gv), MAT.negro); vol.add(volGiro);
    const colG = new THREE.CylinderGeometry(0.028, 0.035, 0.32, 8); colG.rotateX(Math.PI / 2); colG.translate(0, 0, -0.18);
    vol.add(K.malla(colG, MAT.negro));
    volante = { grupo: vol, giro: volGiro };
  }
  const radioVol = 0.185;
  const der = V3(-1, 0, 0), arriba = V3(0, Math.cos(inclV), Math.sin(inclV));
  const enAro = (a) => volC.clone().addScaledVector(der, Math.cos(a * G) * radioVol).addScaledVector(arriba, Math.sin(a * G) * radioVol).toArray();
  puestos.conductor.manos = { I: enAro(150), D: enAro(30) };
  if (!puestos.conductor.pedales) puestos.conductor.pedales = { acelerador: [hip[0] - 0.13, A.piso + 0.1, hip[2] + A.volante[0] + 0.42], freno: [hip[0] + 0.02, A.piso + 0.11, hip[2] + A.volante[0] + 0.40] };
  puestos.conductor.pies = { D: puestos.conductor.pedales.acelerador.slice(), I: [hip[0] + 0.17, A.piso + 0.08, hip[2] + A.volante[0] + 0.36] };

  // ================================================================ espejos y manillas (en sus puertas)
  const conManilla = [];
  const pivotes = {};
  function xPiel(z, y, s) { return piel(z, y, s); }
  for (const s of [1, -1]) {
    const F = s > 0 ? "FI" : "FD", T = s > 0 ? "TI" : "TD";
    const ob = ABREN ? obj(F) : casco;
    // espejo: en la vela, al pie del pilar A
    const ze = (PU.vela + PU.df) / 2 + 0.01, ye = yS(ze) + 0.05, b = xPiel(ze, ye, s);
    const cxe = b.p.x + s * 0.165, cye = ye + 0.055, cze = b.p.z - 0.03;
    const mE = nv === "bus" || nv === "camion" ? 1.6 : 1;
    if (!BAJO || true) {
      const hs = new THREE.SphereGeometry(1, seg(BAJO ? 8 : 16), seg(BAJO ? 6 : 12)); if (mE > 1) hs.scale(0.07, 0.2, 0.05); else hs.scale(0.12, 0.068, 0.05);
      agregar(ob, P.revest ? "negro" : "pintura", hs, M4(cxe, cye, cze));
      agregar(ob, "negro", caja(0.16, 0.04, 0.06, 0.012), M4(b.p.x + s * 0.08, ye + 0.02, cze + 0.005));
      if (!BAJO) { const ge = new THREE.CircleGeometry(1, seg(16)); if (mE > 1) ge.scale(0.055, 0.18, 1); else ge.scale(0.1, 0.054, 1); agregar(ob, "cromo", ge, M4(cxe, cye, cze - (mE > 1 ? 0.051 : 0.046), 0, Math.PI)); }
    }
    // manillas: cerca del canto trasero de cada puerta, bajo la cintura
    const manilla = (o, z) => { const y = yS(z) - 0.12, p = xPiel(z, y, s); agregar(o, P.revest ? "negro" : "pintura", caja(0.03, 0.03, 0.17, 0.012), M4(p.p.x + s * 0.014, y, p.p.z)); agregar(o, "hueco", caja(0.012, 0.04, 0.12, 0.005), M4(p.p.x + s * 0.001, y - 0.004, p.p.z)); };
    if (!BAJO) {
      manilla(ob, (nv === "camion" ? PU.B + 0.12 : PU.B + 0.14));
      if (TR && (!TR.lados || TR.lados.includes(s))) manilla(ABREN ? obj(T) : casco, TR.tipo === "corredera" ? PU.B - 0.14 : TR.z1 + 0.14);
    }
    void conManilla;
  }
  if (nv === "camion" && !BAJO) for (const s of [1, -1]) { const p = xPiel(2.4, 0.66, s); agregar(casco, "interior", caja(0.22, 0.03, 0.42, 0.01), M4(p.p.x - s * 0.02, 0.5, PU.B + 0.4)); }

  // ================================================================ ruedas
  const geoR = {};
  function geosRueda(R, T) {
    const clave = R + ":" + T;
    if (geoR[clave]) return geoR[clave];
    const rr = R * (P.llantaF || 0.64), a0 = -T / 2, a1 = T / 2, V2 = THREE.Vector2;
    if (BAJO) {
      const pr = [[rr, a0], [R * 0.95, a0 - 0.004], [R, a0 + 0.03], [R, a1 - 0.03], [R * 0.95, a1 + 0.004], [rr, a1]].map((p) => new V2(p[0], p[1]));
      const gt = new THREE.LatheGeometry(pr, seg(16)); gt.rotateZ(-Math.PI / 2);
      const gr = new THREE.CircleGeometry(rr, seg(12)); gr.rotateY(Math.PI / 2); gr.translate(a1 - 0.03, 0, 0);
      K.pintar(gt, K.color("#17181b")); K.pintar(gr, K.color("metal"));
      return (geoR[clave] = { una: K.fusionar([gt, gr]) });
    }
    const pr = [];
    const add = (ro, a) => pr.push(new V2(ro, a));
    add(rr + 0.012, a0 + 0.014); add(R * 0.8, a0 - 0.002); add(R * 0.92, a0 - 0.006); add(R * 0.975, a0 + 0.006); add(R * 0.995, a0 + 0.02); add(R, a0 + 0.032);
    for (const f of [-0.24, 0, 0.24]) { const a = f * T; add(R, a - 0.008); add(R - 0.008, a - 0.005); add(R - 0.008, a + 0.005); add(R, a + 0.008); }
    add(R, a1 - 0.032); add(R * 0.995, a1 - 0.02); add(R * 0.975, a1 - 0.006); add(R * 0.92, a1 + 0.006); add(R * 0.8, a1 + 0.002); add(rr + 0.012, a1 - 0.014);
    const neum = new THREE.LatheGeometry(pr, seg(56)); neum.rotateZ(-Math.PI / 2);
    const fa = a1 - 0.028, rh = rr * 0.26, partes = [];
    const torno = (pts, n) => { const g = new THREE.LatheGeometry(pts.map((p) => new V2(p[0], p[1])), seg(n || 48)); g.rotateZ(-Math.PI / 2); return g; };
    partes.push(torno([[rr - 0.022, fa - 0.04], [rr - 0.012, fa - 0.004], [rr + 0.006, fa + 0.003], [rr + 0.017, fa - 0.008], [rr + 0.014, fa - 0.026]]));
    partes.push(torno([[rr - 0.02, fa - 0.04], [rr - 0.02, a0 + 0.02], [rr + 0.012, a0 + 0.016]]));
    partes.push(torno([[0.001, fa + 0.006], [rh * 0.55, fa + 0.005], [rh * 0.85, fa - 0.002], [rh, fa - 0.012], [rh, fa - 0.06]], 32));
    const nR = P.rayos || (nv === "suv" || nv === "camioneta" ? 6 : 5), dob = false;
    for (let k = 0; k < nR * (dob ? 2 : 1); k++) {
      const ang = dob ? (Math.floor(k / 2) * 360 / nR + (k % 2 ? 9 : -9)) * G : k * 360 / nR * G;
      const wh = dob ? 0.022 : 0.034, wt = dob ? 0.017 : 0.026, sh = new THREE.Shape();
      sh.moveTo(rh * 0.8, -wh); sh.lineTo(rr - 0.012, -wt); sh.lineTo(rr - 0.012, wt); sh.lineTo(rh * 0.8, wh); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 2 });
      const c = Math.cos(ang), s2 = Math.sin(ang);
      g.applyMatrix4(new THREE.Matrix4().makeBasis(V3(0, c, s2), V3(0, -s2, c), V3(1, 0, 0)).setPosition(fa - 0.034, 0, 0));
      partes.push(g);
    }
    for (let k = 0; k < 5; k++) { const a = k * 72 * G, g = new THREE.CylinderGeometry(0.011, 0.011, 0.018, 6); g.rotateZ(Math.PI / 2); g.translate(fa + 0.012, Math.cos(a) * rh * 0.6, Math.sin(a) * rh * 0.6); partes.push(g); }
    const llanta = K.fusionar(partes);
    const disco = K.fusionar([new THREE.CylinderGeometry(rr * 0.8, rr * 0.8, 0.026, seg(36)).rotateZ(Math.PI / 2).translate(fa - 0.085, 0, 0), new THREE.CylinderGeometry(rr * 0.42, rr * 0.42, 0.06, seg(20)).rotateZ(Math.PI / 2).translate(fa - 0.06, 0, 0)]);
    const sp = new THREE.Shape(), a1p = 112 * G, a2p = 158 * G, ri = rr * 0.56, ro = rr * 0.86;
    sp.absarc(0, 0, ro, a1p, a2p, false); sp.lineTo(ri * Math.cos(a2p), ri * Math.sin(a2p)); sp.absarc(0, 0, ri, a2p, a1p, true); sp.closePath();
    const gp = new THREE.ExtrudeGeometry(sp, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 6 });
    gp.applyMatrix4(new THREE.Matrix4().makeBasis(V3(0, 0, 1), V3(0, 1, 0), V3(-1, 0, 0)).setPosition(fa - 0.05, 0, 0));
    return (geoR[clave] = { neum, llanta, disco, pinza: gp });
  }
  const ruedas = [];
  const posR = [];
  for (const e of P.ejes) {
    const wE = P.caja && e < P.caja.z0 ? P.caja.W / 2 : (W / 2) * anchoF(clamp(e, zR0, zF0));
    if (P.dobleTrasera && e === ejeR) posR.push([e, wE - tw / 2 - 0.04, false], [e, wE - tw * 1.5 - 0.06, false]);
    else posR.push([e, wE - tw / 2 - 0.03, e === ejeF]);
  }
  for (const [e, xw, del] of posR) for (const s of [1, -1]) {
    const gs = geosRueda(r, tw);
    const piv = new THREE.Group(); piv.position.set(s * xw, r, e);
    const mont = new THREE.Group(); mont.scale.x = s; piv.add(mont);
    const giro = new THREE.Group(); mont.add(giro);
    if (gs.una) giro.add(K.malla(gs.una, K.mat("plastico", "#ffffff", { vertexColors: true, roughness: 0.7 })));
    else {
      giro.add(K.malla(gs.neum, mGoma)); giro.add(K.malla(gs.llanta, mLlanta)); giro.add(K.malla(gs.disco, mDisco, false));
      mont.add(K.malla(gs.pinza, mPinza, false));
    }
    ruedas.push({ piv, giro, delantera: del });
  }

  // ================================================================ montaje
  const g = new THREE.Group(); g.name = "auto";
  const pivoteDe = (k) => {
    const s = k.endsWith("I") ? 1 : -1;
    if (k === "FI" || k === "FD") return V3(s * (piel(PU.df, yS(PU.df) - 0.1, s).p.x - s * 0.005), 0, PU.df + 0.006);
    if (k === "TI" || k === "TD") return TR.tipo === "corredera" ? V3(0, 0, 0) : V3(s * (piel(PU.B, yS(PU.B) - 0.1, s).p.x - s * 0.005), 0, PU.B + 0.004);
    if (k === "capo") return V3(0, topY(C.cowl) - 0.004, C.cowl + 0.004);
    if (k === "tapa") {
      if (P.atras === "maletero") return V3(0, topY(C.luneta), C.luneta);
      if (P.atras === "porton") return V3(0, topY(C.techoR) + 0.005, C.techoR + 0.01);
      return V3(0, yAt(zR0, TL[3]), zR0 - 0.01);
    }
    if (k === "RI" || k === "RD") return V3(s * wAt(zR0) * 0.86, 0, zR0 - 0.01);
    return V3(0, 0, 0);
  };
  function hacer(o, piv) {
    const nVert = o.pos.length / 3; if (!nVert) return null;
    const pos = new Float32Array(o.pos), nrm = new Float32Array(o.nrm);
    const pA = V3(), pB = V3(), pC = V3(), ab = V3(), ac = V3();
    for (const m in o.tri) {
      const t = o.tri[m];
      for (let i = 0; i < t.length; i += 3) {
        const a = t[i], b = t[i + 1], c = t[i + 2];
        if (!o.calc[a] && !o.calc[b] && !o.calc[c]) continue;
        pA.fromArray(pos, a * 3); pB.fromArray(pos, b * 3); pC.fromArray(pos, c * 3);
        const n = ab.subVectors(pB, pA).cross(ac.subVectors(pC, pA));
        for (const v of [a, b, c]) if (o.calc[v]) { nrm[v * 3] += n.x; nrm[v * 3 + 1] += n.y; nrm[v * 3 + 2] += n.z; }
      }
    }
    for (let v = 0; v < nVert; v++) {
      if (o.calc[v]) { const x = nrm[v * 3], y = nrm[v * 3 + 1], z = nrm[v * 3 + 2], l = Math.hypot(x, y, z) || 1; nrm[v * 3] = x / l; nrm[v * 3 + 1] = y / l; nrm[v * 3 + 2] = z / l; }
      if (piv) { pos[v * 3] -= piv.x; pos[v * 3 + 1] -= piv.y; pos[v * 3 + 2] -= piv.z; }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
    const idx = [], mats = [];
    for (const m in o.tri) { const t = o.tri[m]; if (!t.length) continue; geo.addGroup(idx.length, t.length, mats.length); mats.push(MAT[m] || MAT.pintura); for (let i = 0; i < t.length; i++) idx.push(t[i]); }
    geo.setIndex(idx); geo.computeBoundingSphere();
    const malla = new THREE.Mesh(geo, mats); malla.castShadow = true; malla.receiveShadow = true;
    return malla;
  }
  const carroceria = hacer(casco); g.add(carroceria);
  const puertas = {};
  const NOMBRE = { FI: "I", FD: "D", TI: "TI", TD: "TD", capo: "capo", tapa: "maletero", RI: "maleteroI", RD: "maleteroD" };
  for (const k in OBJ) {
    if (k === "casco") continue;
    const pv = pivoteDe(k), m = hacer(OBJ[k], pv); if (!m) continue;
    const piv = new THREE.Group(); piv.position.copy(pv); piv.add(m); g.add(piv);
    puertas[NOMBRE[k]] = { piv, s: k.endsWith("D") ? -1 : 1, k };
    pivotes[k] = piv;
  }
  for (const w of ruedas) g.add(w.piv);
  for (const f of faros) g.add(f);
  for (const t of traseras) g.add(t);
  if (volante) g.add(volante.grupo);

  // luces reales opcionales
  const focos = [];
  if (op.focos) for (const f of faros) {
    const L = new THREE.SpotLight(K.color("faro"), 0, 40, 26 * G, 0.6, 1.6); L.position.copy(f.position); L.castShadow = f.position.x > 0;
    const t = new THREE.Object3D(); t.position.set(f.position.x * 1.2, 0, f.position.z + 10); g.add(t); L.target = t; g.add(L); focos.push(L);
  }
  if (op.sombra === undefined || op.sombra) {
    const largo = zF0 - Math.min(zR0, P.caja ? P.caja.z1 : zR0), cz = (zF0 + (P.caja ? P.caja.z1 : zR0)) / 2;
    const sc = V.sombraContacto({ ancho: largo * 1.1, fondo: W * 1.25, opacidad: op.sombra === undefined ? 0.5 : op.sombra });
    sc.parent.remove(sc); sc.position.set(0, 0.004, cz); sc.rotation.set(-Math.PI / 2, 0, Math.PI / 2); g.add(sc);
  }

  // ================================================================ api
  const api = { distancia: 0, direccion: 0, faros: op.faros || 0, traseras: op.traseras || 0, freno: op.freno || 0, puertaI: 0, puertaD: 0, puertaTI: 0, puertaTD: 0, capo: 0, maletero: 0 };
  let ruta = null;
  api.recorrer = function (o) {
    o = Object.assign({ t0: 0, velocidad: 8, arranque: 1, curva: true, frenar: true }, o || {});
    const pts = o.puntos.map((p) => new THREE.Vector3(p[0], 0, p[1]));
    const c = o.curva && pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5) : new THREE.CurvePath();
    if (!(o.curva && pts.length > 2)) for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
    const largo = c.getLength(), a = Math.min(o.arranque, largo / o.velocidad);
    const dur = largo / o.velocidad + a;
    ruta = { c, largo, o, a, dur, vmax: largo / Math.max(dur - a, 1e-6) };
    return { t1: o.t0 + dur, largo };
  };
  const rumbo = (u) => { const t = ruta.c.getTangentAt(clamp(u, 0, 1)); return Math.atan2(t.x, t.z); };
  const envolver = (x) => { x = (x + Math.PI) % (2 * Math.PI); if (x < 0) x += 2 * Math.PI; return x - Math.PI; };
  const giroVolante = () => clamp(api.direccion * 14, -540, 540);
  const MAX = { I: 70, D: 70, TI: 70, TD: 70, capo: 55, maletero: P.atras === "maletero" ? 65 : P.atras === "porton" ? 85 : P.atras === "puertas" ? 100 : 90 };
  K.alCuadro((t) => {
    if (ruta) {
      const { a, dur, vmax, largo } = ruta, tau = clamp(t - ruta.o.t0, 0, dur);
      let d;
      if (tau < a) d = 0.5 * vmax * tau * tau / a;
      else if (tau < dur - a) d = 0.5 * vmax * a + vmax * (tau - a);
      else { const q = dur - tau; d = largo - 0.5 * vmax * q * q / Math.max(a, 1e-6); }
      d = clamp(d, 0, largo);
      const u = d / largo, p = ruta.c.getPointAt(clamp(u, 0, 1)), h = rumbo(u);
      g.position.set(p.x, g.position.y, p.z); g.rotation.y = h;
      api.distancia = d;
      api.direccion = clamp(envolver(rumbo(u + (ejeF - ejeR) / largo) - h) / G * 1.6, -32, 32);
      const tr = t - ruta.o.t0;
      if (ruta.o.frenar) api.freno = tr > dur - a && tr < dur + 0.6 ? 1 : 0;
    }
    for (const w of ruedas) {
      w.giro.rotation.x = api.distancia / r;
      w.piv.rotation.y = w.delantera ? api.direccion * G : 0;
    }
    if (volante) volante.giro.rotation.z = giroVolante() * G;
    mFaro.emissiveIntensity = clamp(api.faros, 0, 2) * K.tema.brillo * 1.4;
    mTras.emissiveIntensity = (clamp(api.traseras, 0, 1) * 0.45 + clamp(api.freno, 0, 1) * 0.9) * K.tema.brillo;
    for (const L of focos) L.intensity = clamp(api.faros, 0, 2) * 60;
    for (const nombre in puertas) {
      const p = puertas[nombre], k = p.k;
      if (k === "FI" || k === "FD") p.piv.rotation.y = -p.s * clamp(api[k === "FI" ? "puertaI" : "puertaD"], 0, MAX.I) * G;
      else if (k === "TI" || k === "TD") {
        const v = clamp(api["puerta" + k], 0, MAX.TI);
        if (TR.tipo === "corredera") { const u = v / 70, sale = clamp(u / 0.15, 0, 1) * 0.075, va = clamp((u - 0.1) / 0.9, 0, 1) * (PU.B - TR.z1 + 0.05); p.piv.position.set(p.s * sale, 0, -va); }
        else p.piv.rotation.y = -p.s * v * G;
      } else if (k === "capo") p.piv.rotation.x = -clamp(api.capo, 0, MAX.capo) * G;
      else if (k === "tapa") p.piv.rotation.x = (P.atras === "compuerta" ? -1 : 1) * clamp(api.maletero, 0, MAX.maletero) * G;
      else if (k === "RI" || k === "RD") p.piv.rotation.y = -p.s * clamp(api.maletero, 0, MAX.maletero) * G;
    }
  });
  const LADO = { I: "puertaI", izq: "puertaI", D: "puertaD", der: "puertaD", TI: "puertaTI", TD: "puertaTD", capo: "capo", maletero: "maletero" };
  api.abrir = (lado, grados) => {
    for (const l of [].concat(lado === undefined ? "I" : lado)) { const k = LADO[l] || "puertaI"; api[k] = grados === undefined ? (k === "maletero" ? MAX.maletero * 0.9 : k === "capo" ? 50 : 65) : grados; }
    return api;
  };
  api.girar = (grados) => { api.direccion = grados; return api; };
  const altoMax = Math.max(...cols.map((z) => topY(z)), P.caja ? P.caja.y1 : 0);
  const largoT = zF0 - (P.caja ? Math.min(zR0, P.caja.z1) : zR0);
  const anchoT = Math.max(W, P.caja ? P.caja.W : 0);
  const fuera = W / 2 + 0.5;
  api.medidas = {
    largo: largoT, ancho: anchoT, alto: altoMax, batalla: ejeF - ejeR, radioRueda: r,
    cabeEnGaraje: largoT <= 6.0 && anchoT + 0.5 <= 2.7 && altoMax <= 2.2,
    puerta: { I: [fuera, PU.B - 0.3], D: [-fuera, PU.B - 0.3] },
    capo: [0, zF0 + 0.7], maletero: [0, (P.caja ? P.caja.z1 : zR0) - 0.8],
  };
  if (TR) { const zt = TR.tipo === "corredera" ? TR.z1 - (PU.B - TR.z1) - 0.4 : TR.z1 - 0.3; for (const [k, s] of [["TI", 1], ["TD", -1]]) if (!TR.lados || TR.lados.includes(s)) api.medidas.puerta[k] = [s * fuera, zt]; }
  puestos.conductor.volante = { en: g, pos: volC.toArray(), normal: volN.toArray(), radio: radioVol, grosor: 0.017, giro: () => giroVolante() };
  api.puestos = puestos;
  api.aMundo = (p) => { const v = new THREE.Vector3(p[0], 0, p[1]).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y).add(g.position); return [v.x, v.z]; };
  api.aMundo3 = (p) => { g.updateMatrixWorld(true); return V3(p[0], p[1], p[2]).applyMatrix4(g.matrixWorld).toArray(); };
  api.partes = { carroceria, cabina: carroceria, ruedas, puertas, faros, traseras, volante: volante ? volante.grupo : null, techo: carroceria };
  api.variante = nv;
  api.grupo = g;
  return api;
});
