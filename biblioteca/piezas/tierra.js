/* BIBLIOTECA · tierra — el planeta Tierra: continentes reconocibles (contornos propios simplificados en lat/long,
 * rasterizados por canvas), océano con brillo especular, desiertos, selvas, montañas y hielo, nubes en capa
 * aparte que giran a su ritmo, atmósfera con dispersión en el limbo, luces de ciudades en la noche, terminador
 * suave, eje inclinado 23,44° y rotación animable. Requiere astros_escala.js (cárgalo antes). Solo usa V.
 * Origen: apoyo "suelo" (defecto: la esfera descansa en y = 0) o "centro". Norte = +y local (antes de inclinar).
 * La luz: si hay un `sol` de la biblioteca en la escena, la Tierra se ilumina desde él; si no, desde
 * api.solAz/solEl (° de acimut desde +z hacia +x y de elevación) o desde op.sol = [x, y, z] (dirección fija).
 *
 * const T = VMBiblioteca.crear("tierra", {en: V, apoyo: "centro", radio: 2, frente: -60, velocidad: 6}).api;
 * Parámetros: radio (m, escala "presentacion"; 1) · escala ("presentacion" | "real": radio = 6371 km / kmPorUnidad)
 *   · kmPorUnidad (6371) · apoyo ("suelo" | "centro") · detalle ("alto" 4096 px | "medio" | "bajo") · frente (longitud
 *   que mira a +z al empezar: −75 Américas, 20 África-Europa, 80 Asia, 135 Oceanía, −160 Pacífico; o su nombre) ·
 *   inclinacion (23,44; 0 = eje vertical) · ejeAz (° hacia donde se inclina el norte; 0 = hacia +x) · velocidad
 *   (°/s de rotación propia; 0) · nubes (true) · cobertura (0…1 de nubes; 0,55) · luces (luces nocturnas 0…1; 1) ·
 *   atmosfera (0…2; 1) · ambiente (luz mínima del lado nocturno; 0,015: súbelo en un plató claro) · sol ([x,y,z]
 *   fijo | "fijo" = ignora el sol de la escena) · solAz, solEl (−55, 12) · semilla (nubes; 7) · mapa (null | ruta de una
 *   textura equirectangular de color, p. ej. una foto de dominio público: reemplaza el color; nubes, luces y mar siguen).
 * api (ANIMABLE con GSAP: VM.tl.to(T, {giro: 90, duration: 2}, t)):
 *   giro (° extra de rotación) · velocidad (°/s) · nubesGiro (° de las nubes respecto del suelo) · cobertura ·
 *   luces · atmosfera · luz (intensidad del Sol, 1) · solAz, solEl · ambiente
 *   marcar(lat, lon, {color "#ffd23f", radio 350 (km), anillo true, pulso 1.4 (s; 0 = quieto), relleno .35}) →
 *     marca {ancla (Object3D sobre el punto: úsalo en V.rotulo/V.anillo), p: {visible 0…1, escala 1}} (ANIMABLE)
 *   region([[lat, lon], …], {color, ancho 60 (km), relleno .25}) → igual, contorno y relleno de una región
 *   aSuperficie(lat, lon, alto=0 (fracción del radio)) → Vector3 de mundo AHORA (se mueve con el giro)
 *   ponerSolSobre(lat, lon) → orienta la luz para que el Sol quede en el cenit de ese punto (mediodía allí)
 *   medidas {radio, radioKm, diametro, centro} · datos (radio real, periodo, inclinación, distancia al Sol)
 *   partes {superficie, nubes, atmosfera, centro, giro}
 * Escala real: con kmPorUnidad = 6371 la Tierra mide radio 1, la Luna 0,2727 a 60,3 u, el Sol 109,2 a 23 481 u.
 * Encuadre (fov 30): la Tierra llena el ancho de 1080 a dist ≈ 2,1 × diámetro / 0,56 ≈ 7,5 × radio.
 */
VMBiblioteca.definir("tierra", /*META*/{
  "id": "tierra",
  "nombre": "Tierra",
  "categoria": "espacio",
  "etiquetas": ["tierra", "planeta", "mundo", "globo", "continentes", "espacio", "astro", "sistema solar", "clima", "nubes", "dia y noche"],
  "descripcion": "La Tierra con continentes reconocibles, océanos con reflejo, desiertos, selvas, hielo, nubes que giran aparte, atmósfera en el limbo, luces de ciudades en la noche, eje inclinado y marcadores por latitud y longitud.",
  "dimensiones": {"alto": 2, "ancho": 2, "fondo": 2, "nota": "radio de presentación 1 m; escala real: radio 6371 km / kmPorUnidad"},
  "apoyo": "suelo: la esfera descansa en y = 0 (apoyo 'centro': origen en el centro); norte +y antes de inclinar; la longitud 'frente' mira a +z",
  "plato": "espacio",
  "requiere": ["astros_escala"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "radio": {"defecto": 1, "tipo": "numero"},
    "escala": {"defecto": "presentacion", "tipo": "texto", "opciones": ["presentacion", "real"]},
    "kmPorUnidad": {"defecto": 6371, "tipo": "numero"},
    "apoyo": {"defecto": "suelo", "tipo": "texto", "opciones": ["suelo", "centro"]},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "medio", "bajo"]},
    "frente": {"defecto": 20, "tipo": "numero|texto", "opciones": ["americas", "africa", "europa", "asia", "oceania", "pacifico", "atlantico"]},
    "inclinacion": {"defecto": 23.44, "tipo": "numero"},
    "ejeAz": {"defecto": 0, "tipo": "numero"},
    "velocidad": {"defecto": 0, "tipo": "numero", "doc": "°/s"},
    "nubes": {"defecto": true, "tipo": "booleano"},
    "cobertura": {"defecto": 0.55, "tipo": "numero 0-1"},
    "luces": {"defecto": 1, "tipo": "numero 0-1"},
    "atmosfera": {"defecto": 1, "tipo": "numero 0-2"},
    "ambiente": {"defecto": 0.015, "tipo": "numero"},
    "sol": {"defecto": null, "tipo": "[x,y,z]|texto"},
    "solAz": {"defecto": -55, "tipo": "numero"},
    "solEl": {"defecto": 12, "tipo": "numero"},
    "mapa": {"defecto": null, "tipo": "ruta", "doc": "textura equirectangular de color (p. ej. assets/texturas/…jpg): reemplaza el color procedural; relieve, luz y capas siguen"},
    "semilla": {"defecto": 7, "tipo": "numero"}
  },
  "variantes": [],
  "presets": {
    "americas": {"frente": -75},
    "africa": {"frente": 20},
    "asia": {"frente": 95},
    "noche": {"frente": 15, "solAz": 130, "solEl": 5},
    "sin_nubes": {"nubes": false},
    "escala_real": {"escala": "real", "apoyo": "centro"}
  },
  "animaciones": ["giro", "velocidad", "nubesGiro", "cobertura", "luces", "atmosfera", "luz", "solAz", "solEl", "marcar", "region"],
  "muestras": [
    {"titulo": "África y Europa", "opciones": {"frente": 20}, "vista": {"az": 0, "el": 8}},
    {"titulo": "Américas", "opciones": {"preset": "americas"}, "vista": {"az": 0, "el": 8}},
    {"titulo": "Asia · terminador", "opciones": {"frente": 100, "solAz": 75, "solEl": 8}, "vista": {"az": 0, "el": 8}},
    {"titulo": "noche · ciudades", "opciones": {"frente": 15, "solAz": 150, "solEl": 0}, "vista": {"az": 0, "el": 10}},
    {"titulo": "Pacífico · sin nubes", "opciones": {"frente": -160, "nubes": false}, "vista": {"az": 0, "el": 8}},
    {"titulo": "marcador · Chile", "opciones": {"frente": -70}, "llamar": ["marcar", -33.4, -70.6], "vista": {"az": 0, "el": -6}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE } = K, A = window.VMAstros, G = K.G;
  const FRENTES = { americas: -75, africa: 20, europa: 15, asia: 95, oceania: 135, pacifico: -160, atlantico: -30 };
  if (typeof op.frente === "string") op.frente = FRENTES[op.frente] === undefined ? 20 : FRENTES[op.frente];
  const AR = A.armazon(K, op, "tierra"), { g, giro, R, api } = AR;

  // ------------------------------------------------------------------ geografía (contornos propios, lon/lat)
  const TIERRA = [
    // Norteamérica (Alaska, Canadá continental, EE. UU., México, Centroamérica hasta Panamá)
    [-166,68.5,-163,70,-157,71.3,-152,70.8,-145,70.1,-140,69.6,-133,69.5,-128,70.2,-121,69.5,-115,68.9,-109,68.2,-104,68.5,-97,67.8,-94,69,-90,68.5,-87,67.2,-85,69.6,-82,68.5,-82,66.5,-86,64,-90,63.5,-92.5,62,-94.5,59,-93,57,-88,56,-85,55.3,-82.3,53,-80.5,51.3,-79,52,-78.5,54.5,-77,57,-78,58.8,-77.5,60.2,-78,62.4,-74,62.3,-70,61,-69.5,59,-66,58.5,-64.5,60.3,-61.5,56.5,-60,55,-57,52.5,-56,51.5,-59.5,50.3,-64,50.2,-66.5,49.3,-64.5,48.7,-65,47,-61,45.5,-64,44.5,-66,44.7,-67,44.5,-70,43.6,-70.5,41.8,-72,41.2,-74,40.4,-74.2,39.4,-75.5,38.8,-76.2,37,-75.6,35.3,-77,34.5,-79,33.4,-81,31.8,-81.3,30,-80.3,27.2,-80.2,25.3,-81.1,25.2,-82.2,26.9,-82.8,28.2,-83.6,29.8,-85.4,29.7,-87.6,30.3,-89.6,30.2,-89.4,29,-90.5,29.1,-93.8,29.7,-95.2,28.9,-97.2,27.6,-97.5,25.2,-97.8,22.4,-97.2,20.4,-96.2,19.2,-94.6,18.1,-92,18.6,-91,19.2,-90.4,21,-88,21.5,-86.8,21.3,-87.5,19.5,-88.2,17.5,-88.6,15.8,-85.9,15.9,-83.4,15.2,-83.6,13,-83.7,11.2,-82.4,9.4,-79.6,9.6,-77.6,8.7,-77.4,7.6,-78.2,7.5,-79.9,7.3,-80.5,8,-82.5,8.2,-84.7,9.6,-85.7,10.8,-87.5,13,-89.5,13.5,-91.7,14.2,-93.8,15.9,-96.5,15.7,-98.8,16.6,-101.5,17.6,-104.5,19.2,-105.6,20.5,-105.3,21.8,-106.8,23.6,-109,25.6,-110.6,27.8,-112.2,29,-113,31.2,-114.8,31.6,-114.2,30,-112.8,28.4,-111.4,26,-110.3,24.2,-109.4,23.1,-110.2,23.6,-112.1,24.7,-112.2,26.2,-114.1,27.6,-115.1,29.5,-116.6,31.6,-117.3,33,-118.5,34,-120.6,34.6,-121.9,36.6,-122.5,37.7,-123.7,39,-124.4,40.4,-124.1,42,-124,44.5,-124,46.3,-124.7,48.4,-123,48.2,-124,49.5,-127,50.8,-128,52.5,-130.3,54.5,-132,56.5,-135,58.5,-137.5,58.8,-140,59.8,-144,60,-147.5,60.6,-150,59.5,-151.8,59.2,-150.5,61.2,-154,59,-156.5,57.3,-160,55.8,-164,54.6,-161,58.2,-158,58.7,-162,60,-165,61,-164.5,63,-161,64.4,-166,64.6,-168,65.6,-164.5,66.5],
    // islas árticas de Canadá
    [-80,73.7,-76,72.5,-71,70.8,-68,70,-66.5,67.5,-62,66.5,-64.5,65,-65.5,63,-68,62.5,-72,64,-75,64.3,-78,64.5,-74,65.5,-73.5,67.5,-77,69.5,-81,70,-85,70.5,-89,71.5,-85,73.5],
    [-118,72.8,-111,73,-104,72.5,-101.5,70,-106,68.8,-113,68.5,-118,69.2,-117.5,71],
    [-90,77,-80,76.2,-75.5,79,-65,80.5,-62,82.3,-75,83,-90,82,-96,80,-93,78],
    [-125,72,-121,74.3,-116,73.5,-118,71.4,-124,71.5],
    [-101,73.7,-90,73.8,-90,72,-96,71.5,-101,72],
    [-95,76.4,-81,76.2,-80.5,74.5,-92,74.6],
    [-110,76.5,-104,76,-100,75.2,-106,74.8,-112,75.3,-116,76.2],
    // Groenlandia, Islandia
    [-73,78.2,-68,80.5,-60,82,-45,82.8,-30,83.5,-20,82.5,-12,81.5,-17,79.8,-19,77,-18.5,74.5,-22,72.5,-22,70.5,-26,68.5,-32,68.2,-37,65.8,-40.5,64.5,-42,62,-43.5,60,-46,60.8,-48.5,61.5,-50.5,63.8,-51.5,65.5,-53.5,67.2,-51,69.5,-54.5,70.5,-55,72,-57,74.5,-61,76,-66.5,76.3,-72,77.5],
    [-22.5,64,-24,65.5,-22,66.4,-16,66.5,-14.5,65.5,-14,64.6,-18,63.4,-21,63.8],
    // Caribe y Atlántico norte
    [-84.9,21.9,-82.6,22.7,-80.5,23.1,-77.5,21.8,-75.6,21,-74.2,20.2,-77.2,19.9,-77.7,20.7,-80.6,21.9,-82.2,22.4,-83.2,21.9],
    [-74.4,18.4,-72.8,19.9,-70,19.7,-68.4,18.6,-70,18.2,-71.5,17.6,-73.5,18.2],
    [-78.3,18.4,-76.3,18.2,-76.4,17.8,-77.8,17.9],
    [-67.2,18.5,-65.6,18.4,-65.8,18,-67.2,18],
    [-59.4,47.6,-55.4,51.6,-56.1,49.5,-53.5,49.3,-52.7,47.5,-53.7,46.6,-55.8,47.1,-56.2,47.6],
    [-123.4,48.3,-125.2,48.8,-128.4,50.8,-127.4,50.6,-124.9,49.6],
    [-155.9,19.9,-154.8,19.5,-155.7,18.9,-156,19.4],
    // Sudamérica
    [-77.3,8.6,-76,9.4,-75.5,10.6,-74.2,11.2,-72.5,11.9,-71.3,12.4,-71.6,10.8,-70,12.2,-68,10.6,-66,10.6,-64,10.7,-62.5,10.6,-61,9,-59.5,8.3,-57,6,-54,5.7,-52,4.8,-51,4,-50,1.8,-49.5,0,-48,-0.8,-45,-1.4,-42,-2.7,-39.5,-2.9,-37.2,-4.7,-35.3,-5.3,-34.8,-7.5,-35.2,-9,-36.9,-10.8,-38.5,-13,-39,-15,-39.2,-17.7,-40,-19.8,-41,-21.9,-42,-23,-44.6,-23.3,-46.5,-24,-48.5,-26,-48.7,-28.4,-50.2,-30.5,-52,-32.3,-53.5,-33.8,-55,-34.9,-56.8,-34.6,-58.4,-34.2,-57.3,-36,-57.5,-38.1,-62,-38.8,-62.3,-40.6,-64.9,-40.8,-65,-42.3,-63.7,-42.7,-65.3,-44.8,-67.5,-46.4,-65.9,-47.8,-67.8,-49.9,-69,-51.6,-68.4,-52.3,-70,-52.7,-68.6,-53.5,-67.3,-54.9,-68.6,-55.5,-71,-55,-73,-53.5,-74.6,-52.8,-75.4,-50,-75.5,-47.5,-74.6,-45.8,-73.5,-43.5,-73.8,-41.8,-73.6,-39.5,-73.5,-37.3,-72.4,-35.3,-71.6,-33,-71.5,-30,-71.3,-27.5,-70.6,-25.5,-70.2,-22.5,-70.3,-18.4,-71.4,-17.6,-74,-15.8,-76.3,-13.6,-77.2,-12,-78.5,-9.5,-79.8,-7.2,-81.2,-6,-81.2,-4.4,-80.3,-3.4,-80.9,-2.2,-80.4,-0.6,-80,0.9,-78.9,1.4,-77.6,3.2,-77.3,4.5,-77.4,6.3,-77.9,7.2],
    [-61.3,-51.3,-57.8,-51.4,-58.6,-52.2,-60.6,-52.1],
    // Eurasia (con Arabia; el Mediterráneo queda entre este contorno y el de África)
    [-5.6,36,-4.4,36.7,-2,36.7,-0.5,37.6,0.2,38.8,-0.3,39.5,0.9,41,3.2,41.9,3.1,43.1,4.8,43.4,6.6,43.1,7.7,43.8,8.8,44.4,10.2,43.9,10.5,42.9,11.6,42.3,12.4,41.7,13.7,41.2,15,40.2,15.7,40,16.2,38.9,15.7,38,16.1,37.9,17.1,38.9,17.2,40.4,18.5,40.1,18.4,40.6,17.2,40.9,16,41.9,14,42.6,13.6,43.5,12.3,44.5,12.3,45.4,13.6,45.7,13.9,44.8,15.2,44.3,16,43.5,17.5,43,18.6,42.4,19.4,41.9,19.4,40.3,20.2,39.6,21.1,38.3,21.6,37,22.5,36.4,23.2,36.4,23,37.6,23.9,38,22.8,38.9,23.5,39.8,22.6,40.4,23.9,40.7,24.4,40.9,26,40.8,26.3,40.2,26.2,39.4,26.8,38.6,27.2,37.4,28.3,36.7,29.7,36.2,30.6,36.7,32,36.4,34,36.3,35.5,36.6,36.2,36.6,35.8,35.5,35.9,34.6,35.2,33.1,34.6,31.6,33.6,31.1,32.3,31.2,32.5,30,32.6,29.9,33.5,28.2,34.3,27.8,34.9,29.5,35,28,36.5,26,37.5,24.2,38.9,22,39.2,21.3,40.5,19,41.5,17,42.7,15.4,43.3,12.7,45,12.8,48.5,14,51.2,15.2,52.2,16,55.2,17.6,57,18.9,57.8,20.5,59.8,22.5,58.6,23.6,56.4,24.8,56.4,26.2,56,24.9,54.6,24.2,52,24,51.4,24.6,51.6,25.9,50.8,24.8,50.1,26.2,49.1,27.5,48,29.4,48.6,30,50.1,30.2,51.4,28,53.5,26.8,55.6,26.6,57.3,25.8,59.5,25.4,61.6,25.2,64.5,25.3,66.6,25.4,67.4,24,68.8,23.2,70.2,22.6,68.9,22.3,70.4,20.9,72.6,21.4,72.8,19,73.4,16,74.4,14.5,74.9,12.8,75.8,11.3,76.5,9.5,77.5,8.1,78.2,8.9,79.3,10.3,79.9,11.4,80.3,13.5,80.1,15.2,81.2,16.3,82.3,16.6,84.1,18.3,86.5,20,86.9,21.5,88.2,21.7,89.4,21.9,90.6,22.5,91.8,22.3,92.4,20.7,93.7,19.3,94.3,16,94.8,16,95.4,15.7,96.5,16.6,97.4,16.5,97.7,15,98.3,13.4,98.5,11,98.7,9,98.3,7.9,100.3,6.3,100.8,4,101.3,2.8,103.4,1.3,104.2,1.4,103.5,2.7,103.4,4.9,102.1,6.2,100.4,7.7,99.9,9.3,99.2,10.4,99.9,12.6,100.6,13.6,101.4,12.7,102.6,12.2,103.1,10.9,104.4,10.4,105.1,8.7,106.7,9.4,106.9,10.4,108.8,11.3,109.3,13.4,108.8,15.3,107.4,16.8,105.9,18.6,106.5,20.2,107.6,21.5,108.5,21.7,109.9,21.4,110.4,20.3,111.4,21.4,113.2,22.1,114.2,22.3,116.5,22.9,117.6,23.6,118.9,24.8,119.5,25.8,119.7,26.9,120.8,28,121.9,29.6,121.2,30.4,121.9,31.1,120.9,32.5,120.3,34.2,119.2,35,120.6,36.1,122.5,36.9,121.1,37.7,119.8,37.2,118.9,37.4,118.5,38.4,117.6,38.9,117.9,39.4,119.2,40,121.1,40.9,122.3,40.5,121.4,39.5,122.4,40,124.3,39.9,125.3,39.5,124.8,38.1,126.1,37.7,126.5,36.6,126.4,34.6,127.4,34.5,128.6,35.1,129.4,35.8,129.5,36.8,128.4,38.6,127.5,39.8,129.7,40.9,129.8,42.3,130.7,42.5,131.9,43.2,133.2,42.8,135.5,43.9,137.7,45.6,140.3,48.4,140.5,50,141.4,52.2,141.4,53.2,139,54.1,136.8,54.6,137.7,56.2,140.6,57.8,142.2,59,145.5,59.4,148.3,59.3,151.3,58.9,152.3,59.4,155,59.1,154.3,60.6,156.7,61.5,159.2,61.7,160.2,61.2,163.6,62.5,162.8,61,160.2,60,158.3,58.1,156.6,57.5,156,55,155.6,52.8,156.7,51,158.5,52.9,160,54.3,162.1,56.2,163.3,57.8,162.3,58,163.5,59.9,166,60.3,170.4,60,172.8,61.2,177,62.5,179.3,62.3,177.6,64.7,180,65.1,181.5,65.4,184,64.5,187.5,64.4,190.3,66.1,188.3,67,185,67.6,180,68.9,178,69.6,172,69.9,170,70.1,166,69.6,161,69.6,160,70.8,156,71.1,152,70.9,150,71.5,146,72.3,140,72.4,137,71.5,133,71.4,130,70.9,128,71.6,129,72.9,126,73.5,123,73.7,118,73.6,113.5,73.7,110,73.7,109,74.8,112,75.8,113.5,76.2,107,77,104.3,77.7,100,76.4,96,76.1,92,75.6,88,75,86.8,74.2,87,73.1,80.6,73.6,80.8,72.2,78.5,72.4,75.5,72.4,72.8,72.2,69.5,73,68.3,71.5,66.8,70.6,67.2,69.4,64.6,69.3,60.5,69.9,59,68.5,55.5,68.3,53.7,68.9,48,67.7,45.5,68.5,44,66.2,41.5,66.6,39.5,64.6,37,63.9,35,64.4,34.8,66,32.5,67.1,34,66.7,36.5,66.3,40,66.3,41.2,66.9,40.5,67.8,37,68.7,33,69.4,28.5,70.9,25.5,71.1,21,70.2,18,69.6,15.5,68.6,14,67.4,12.5,65.9,10.5,64.4,8,63.2,5,62,5,60.5,5.3,59,5.7,58.4,7,58,8.5,58.3,10.5,59.2,11.2,58.9,11.9,57.5,12.7,56.2,14.2,55.4,16,56.2,16.6,57.8,18.4,59.5,17.3,61,17.6,62.5,21,64.6,22.3,65.9,25,65.6,25.4,64.8,22,63.2,21.4,61,22.9,60,26,60.5,29.5,60.2,28,59.5,24,59.3,23.4,58.6,24.3,57.6,23.6,57,21.1,57.4,21,56.1,21.2,55.2,19.6,54.4,18.6,54.7,16.5,54.5,14.2,53.9,12,54.2,10.9,54,10,54.7,10.5,55.5,10.6,57.7,8.6,57.1,8.1,55.5,8.7,54,7,53.4,5,53.2,4.3,52,3.4,51.4,1.6,50.9,1.5,50.1,0.2,49.7,-1.3,49.6,-1.9,48.7,-4.7,48.4,-4.3,47.8,-2.6,47.4,-2.2,46.6,-1.2,45.6,-1.4,44.3,-1.8,43.4,-3.8,43.4,-5.8,43.6,-7.9,43.7,-9.3,43,-8.9,42,-8.8,40.7,-9.5,38.7,-8.8,37.9,-9,37,-7.4,37.2,-6.4,36.8,-6,36.3],
    // islas de Europa y el Mediterráneo
    [-5.7,50.1,-3.5,50.3,-1,50.7,1.4,51.2,1.7,52.6,0.3,53.4,-0.2,54.2,-1.5,55.3,-2.1,56,-2.8,56.4,-1.8,57.5,-3.2,58.6,-5,58.6,-6.1,57.5,-5.6,56.3,-4.9,55.7,-5,54.8,-3.4,54.9,-3.2,54.1,-2.9,53.4,-4.6,53.3,-4.1,52.9,-4.5,52.2,-5.3,51.8,-3.2,51.4,-4.3,51.2],
    [-6,52.2,-6.2,53.4,-5.6,54.6,-7.3,55.3,-8.4,55.2,-8.6,54.3,-10,54.2,-9.6,53.1,-10.4,52,-9.6,51.5,-8,51.7],
    [12.4,37.9,15.1,38.3,15.6,38,15.1,36.7,14.3,37,12.6,37.6],
    [8.4,39,9.6,39.1,9.8,40.5,9.3,41.2,8.2,40.9,8.5,40],
    [8.6,41.4,9.4,41.4,9.5,42.7,9.3,43,8.6,42.3],
    [23.5,35.3,24.3,35.6,26.3,35.3,26.1,35,24.5,34.9],
    [32.3,35,33,35.4,34.6,35.7,34,35.1,32.5,34.7],
    [11,78.5,16,76.7,19,77.5,21,78.6,27,79.8,23,80.4,18,80.2,11,79.6],
    [52,71.5,55,70.6,57,70.6,56,72.4,60,74.5,64,75.5,69,76.9,66,77,59,76,55,74.5,53.5,72.5],
    [95,79,100,78.7,105,79,102,80.5,95,81.2,92,80.3],
    [136,74.9,142,75.4,148,75.2,146,73.8,140,73.4,137,73.8],
    [47,80,55,80.5,62,80.9,58,81.8,50,81],
    // Asia oriental e insular
    [79.8,8,80.2,9.8,81.4,8.4,81.9,7.2,81.2,6.2,80.1,6.1],
    [130.9,34,132.2,34.4,133.5,34.4,135.1,34.6,135.7,33.5,136.8,34.3,138.2,34.6,139.2,35,139.8,35.3,140.9,35.7,140.6,36.8,141,38.3,142,39.5,141.5,40.5,141.4,41.4,140.2,41.2,139.9,40,140,39.2,139.4,38,138.5,37.4,137.3,36.8,137.1,37.5,136.7,37.2,136,35.7,135,35.7,133.5,35.5,132.6,35.4,131.4,34.4],
    [140,41.5,141.2,41.8,143.3,42,145.5,43.3,144.3,44.1,141.9,45.5,141.7,44.3,141.4,43.3,140.3,43.2,139.9,42.3],
    [129.8,33.3,130.6,33.9,131.9,33.3,131.4,31.4,130.7,31,130.2,31.4,130.3,32.6],
    [132.5,33.4,133,32.8,134.6,33.8,134.6,34.2,133.3,34.3,132.7,33.9],
    [120.1,23,120.8,22,121.9,24.6,121.5,25.3,120.2,23.9],
    [108.6,19.2,109.5,18.2,110.5,18.6,111,20,110.1,20.1,108.7,19.8],
    [142,46,143.5,46.8,143.2,49.3,144.2,49,143.2,51.8,143.3,53.3,142.7,54.4,142.2,54.2,142,51.2,141.8,48.8,142,47],
    [120,16.2,120.6,18.5,122.2,18.5,122.5,17.1,121.6,15.9,121.7,14.2,124,13,123.9,12.6,122,13.8,120.6,14.2,120.1,15],
    [122,7,123.6,7.8,125,9,126.2,9.3,126.6,7.3,125.5,5.6,124.2,6.2,123.4,7.4],
    [122,11.8,123.2,10.5,123.4,9.3,124.5,10,125,11.2,125.7,12.5,124.3,12.6,123,11.5,122.1,10.8],
    [109,1.6,109.6,2,111,1.5,113,3.2,114.5,4.6,116,6,117.7,6.4,119.3,5.3,118,4.3,117.7,3,118.9,1,117.5,0,116.8,-1.5,116.2,-3.5,114.5,-3.6,111.8,-3.2,110.2,-2.9,110,-1.2,109,0.3],
    [95.2,5.6,97.5,5.2,100.3,2.1,103.8,-0.9,106,-3.1,105.8,-5.8,104.5,-5.9,102.3,-4,100.9,-2.1,99.1,0.2,98.6,1.7,96.8,3.7],
    [105.2,-6.8,106.8,-6.1,108.5,-6.5,110.4,-6.9,112.6,-6.9,114.5,-7.8,114.4,-8.7,111,-8.2,108.7,-7.7,106.4,-7.4],
    [123.6,-10.4,125.2,-9.4,127.3,-8.4,127,-8.8,124.9,-9.8,124,-10.4],
    [119.8,-8.5,122.9,-8.1,123,-8.6,120,-8.8],
    [116.9,-8.9,119,-8.4,118.5,-8.9,117,-9.1],
    [119.4,-5.6,120.4,-5.5,120.4,-2.9,121.1,-2.8,122.9,-5.4,123.2,-4.4,121.5,-1.9,123.3,-0.9,121.5,-0.8,120.4,0.5,123.3,0.9,125.2,1.5,124.4,0.4,121.2,1.2,120,0.7,119.6,-0.5,118.8,-2.7,119.6,-4],
    [131,-1.4,134,-0.9,135.5,-3.4,138,-1.6,141,-2.6,144.5,-3.8,146,-5.5,147.8,-6.3,147.5,-8,150,-10.5,148.5,-10.1,146.5,-8.8,144,-7.7,143,-9.1,141,-9.1,139,-8.1,137.6,-8.4,138.6,-6.8,137,-5,134.8,-4.1,133,-4,132.2,-2.8],
    // Oceanía
    [113.4,-22.5,113.8,-26.3,114.9,-29.2,115,-31.5,115.7,-33.4,115,-34.3,116.6,-35,118,-35,120,-34,123.5,-33.9,124.2,-32.9,126,-32.3,129,-31.7,131.2,-31.5,133.8,-32.2,135.6,-34.8,136,-34,137.5,-33,137.8,-34.1,137,-35.6,138.5,-35.6,139.6,-36.2,140.6,-38,143.4,-38.8,145,-38.4,146.4,-39.1,148,-37.8,150,-37.5,150.2,-35.7,151.3,-33.6,152.5,-32.3,153.1,-30.4,153.6,-28.5,153.1,-26,152.6,-25.4,151,-23.5,149.7,-22.3,148.6,-20.4,146.3,-19,145.3,-16.2,145.3,-14.8,143.6,-14.2,143.5,-12.5,142.5,-10.7,141.9,-12.6,141.6,-15.4,140.6,-17.6,139.3,-17.4,137.5,-16,135.5,-15,136.7,-13.3,136.8,-12,135.4,-12.1,132.5,-11.4,131,-12.2,129.5,-14.9,128.2,-15,126.9,-13.8,125.1,-15,123.6,-16.2,122.3,-17.9,121.6,-18.9,119.6,-20,117.4,-20.7,115.3,-21.4],
    [144.6,-40.7,148.3,-40.9,148,-42.6,146.9,-43.6,145.4,-42.6],
    [172.7,-34.4,174.4,-35.6,175.9,-37,178.5,-37.7,177.9,-39.2,176.9,-39.6,175.3,-41.6,174.7,-41.3,175,-39.9,173.8,-39.2,174.6,-38.1,174.3,-36.8],
    [172.7,-40.5,174.3,-41.7,173.3,-43,172.7,-43.8,171.2,-44.5,170.6,-45.9,169.3,-46.6,166.6,-46.2,166.8,-45.1,168.4,-44,170.6,-42.9,171.9,-41.5],
    // África y Madagascar
    [-5.9,35.8,-2,35.1,1,36.5,3.5,36.8,6.4,37.1,8.6,36.9,10.2,37.2,11.1,36.9,10.6,35.8,11.1,35.2,10.2,34.3,10.9,33.6,12.6,32.8,15.2,32.3,15.7,31.4,18.9,30.3,20.1,31,19.9,32,20.9,32.8,23.2,32.2,25.2,31.6,27.5,31.3,29.7,31.2,31.5,31.5,32.3,31.2,32.5,30,32.6,29.9,32.3,29.2,33.6,27.3,34.4,26,35.6,23.9,36.9,22,37.4,18.8,38.5,17.9,39.7,15.1,41.2,14.6,43.1,12.7,43.3,11.9,44.4,10.4,46.6,10.7,48.9,11.4,51.1,11.9,51,10.6,49.4,6.8,47.8,4.2,46,2,43.1,-0.3,41.6,-1.7,40.1,-2.8,39.2,-4.7,38.8,-6.5,39.4,-8,39.9,-10.1,40.5,-11.8,40.6,-14.2,39.4,-16.7,37.4,-17.6,35.9,-18.8,35,-20.9,35.5,-24.1,32.9,-25.9,32.8,-28.4,31.3,-29.4,30,-31.3,27.5,-33.2,25.7,-34,23.6,-33.9,22.6,-33.9,20,-34.8,18.4,-34.2,18.2,-32.4,17.3,-30.7,16.3,-28.6,15.2,-27.1,14.5,-22.9,13.4,-20.9,11.8,-17.3,11.6,-15.9,12.3,-13.5,13.7,-11.3,13.2,-9,12.3,-6.1,11.9,-5,10.8,-3.6,9.4,-1.6,9.3,0.4,9.6,3.1,9.6,4,8.5,4.5,6.7,4.3,5.6,5.3,4.3,6.3,2.7,6.3,1,5.9,-1.1,5,-2.9,5,-4.6,5.2,-7.5,4.4,-9,5,-11.4,6.8,-13.2,8.6,-13.7,9.5,-15,10.9,-16.6,12.2,-17.1,14.4,-16.5,16.2,-16.1,18.5,-17,21,-16,23.7,-14.5,26.1,-13.1,27.6,-11.4,28.1,-9.8,29.6,-9.6,30.9,-8.6,33.3,-6.9,34.1],
    [49.3,-12,50.4,-15.2,49.8,-17,48.6,-20.5,47.1,-24.9,45.2,-25.6,44,-24.9,43.3,-22.2,44.4,-19.9,44,-17.5,44.4,-16.2,46.3,-15.7,47.9,-14.1],
    // Antártida (cierra por debajo del polo, con margen)
    [-180,-78,-170,-78.5,-160,-79,-150,-77.5,-140,-75.5,-130,-74.5,-120,-73.8,-110,-74.2,-100,-73.5,-90,-73,-80,-73.4,-75,-72,-70,-70,-67,-67.5,-64,-65,-58,-63.3,-57,-64,-60,-66.5,-62,-69,-61,-73,-62,-75,-50,-77.8,-40,-78,-35,-77,-30,-76,-20,-73.5,-10,-71.3,0,-70,10,-70,20,-70,30,-69.7,40,-69,50,-67,60,-67.3,70,-68,75,-69.5,80,-67,90,-66.5,100,-66,110,-66,120,-66.5,130,-66.2,140,-66.7,150,-68.5,160,-70,165,-71,170,-72,167,-76,170,-78,180,-78,180,-100,-180,-100],
  ];
  const LAGOS = [
    [27.5,42.5,28,41.3,29,41.2,31.3,41.1,33.3,42,35,42,36.9,41.3,38.3,40.9,40,40.9,41.5,41.5,41.6,42.6,40,43.4,38.2,44.4,37.5,45.3,36.6,45.2,35.4,45.1,33.5,44.5,32.5,45.4,33.6,46.1,31.7,46.6,30.8,46.5,29.6,45.4,28.7,44.3,27.9,43],
    [47,44.8,47.5,43,48.6,41.8,49.5,40.2,49.2,39,48.9,38.4,49.1,37.6,50.3,37.1,51.6,36.8,53.9,36.9,53.9,38.9,53,39.6,53.2,40.9,52.7,41.7,52.4,42.9,51.2,43.2,51.3,44.5,50.3,44.6,51.3,45.2,53,45.3,53.1,46.8,51.2,47.1,49.2,46.4,48.6,45.8,47.5,45.6],
    [-92,46.7,-89.5,48,-85,48.6,-84.5,46.5,-87,46.4],
    [-87.8,41.7,-86.3,42.5,-85.5,45.8,-87,45.8,-87.9,44],
    [-84,45.9,-82.5,45.3,-81.7,43,-82.5,43.9,-83.4,45],
    [-83.4,41.7,-79,42.9,-80.5,42.4],
    [-79.8,43.3,-76.2,44.1,-77,43.3],
    [31.7,-1,34,-0.3,33.8,-2.3,32,-2.6],
  ];
  const HIELO = [TIERRA[8], TIERRA[TIERRA.length - 1]];          // Groenlandia y Antártida
  const DESIERTOS = [
    [-16,27,-10,30,0,32,10,31.5,20,30,30,30.5,33,26,36,22,38,17,30,15.5,20,15.5,10,15,0,15.5,-10,16,-16,17],
    [36,30,46,31,50,27,56,23.5,55,18,48,16,44,17,40,20,37,25],
    [52,34,60,35,62,30,66,27,72,28,73,24,68,24,58,26,52,30],
    [53,45,62,46,72,44,78,41,88,41,96,44,106,45,112,43,108,39,98,38,88,37,78,37,70,38,60,38,54,40],
    [116,-21,122,-19,130,-18,138,-20,142,-24,142,-29,137,-31,130,-29,124,-29,117,-26],
    [12,-17,17,-18,22,-20,26,-22,24,-27,19,-30,16,-29,13,-22],
    [-71,-17,-68.5,-18,-68,-25,-70,-28,-71,-25],
    [-118,37,-112,39,-108,36,-104,32,-101,27,-105,24,-110,27,-114,30,-116,33],
  ];
  const SEMIARIDO = [
    [-70,-40,-65,-39,-65,-46,-68,-50,-72,-50,-71,-44], [40,12,51,11,48,4,41,3,38,7],
    [-104,48,-98,48,-98,36,-102,31,-106,33], [130,-14,140,-17,146,-22,148,-28,144,-33,135,-33,125,-30,118,-30,115,-24,120,-20,125,-16],
    [-17,17,15,17,35,16,38,12,20,12,0,13,-16,14], [24,-14,32,-17,34,-22,28,-26,20,-27,18,-22],
  ];
  const SELVAS = [
    [-78,2,-70,4,-60,4,-52,2,-48,-2,-46,-5,-50,-10,-58,-12,-65,-13,-72,-12,-76,-8,-79,-3],
    [9,4,16,5,25,4,30,2,29,-4,24,-6,17,-5,12,-3,9,0],
    [95,22,100,20,107,18,110,10,118,8,125,5,140,-2,150,-8,140,-9,120,-8,105,-7,98,0,94,10],
    [-92,18,-87,16,-83,10,-78,8,-84,12,-90,15], [-12,8,-5,7,5,7,9,4,0,5,-8,4.5],
    [-48,-12,-39,-13,-41,-22,-48,-27,-52,-25],
  ];
  const CIUDADES = [
    [-9,38,-9,43,-4,48,-2,51,3,51,5,53,9,55,13,55,19,54.5,24,56,30,60,38,57,45,55,48,52,40,47,30,45,27,41,22,39,16,38,12,41,8,44,3,42,0,38,-5,36],
    [-5,50,1,51,0,54,-3,56,-4,54],
    [68,24,73,32,78,31,88,27,92,24,89,21.5,85,19,80,14,78,9,74,13,72,19,69,22],
    [104,30,108,35,113,40,118,41,122,40,121,31,120,26,114,22,110,21,106,23],
    [126,35,127,38,129,36,131,34,136,35,140,36,141,40,139,37,133,33.5],
    [-98,30,-97,37,-94,42,-88,44,-83,44,-80,43.5,-74,45,-70,43,-71,41.5,-76,37,-80,32,-81,27,-82,26,-85,30,-90,30,-95,29],
    [-123,38.5,-118,34,-117,32.7,-115,33,-121,39,-122.5,48,-123,47],
    [-105,20,-99,22,-97,19,-100,17.5], [-50,-29,-43,-22,-35,-8,-38,-5,-41,-13,-45,-20,-50,-24],
    [-61,-33,-57,-34,-58,-38,-61,-35], [-72,-33,-70.5,-32,-70.5,-37,-73,-37], [30,31.5,32,31,31.5,27,33,24,32.5,24,30.5,28,30,30],
    [2,6,8,5,9,10,3,11,-5,6,-2,5], [105,-6,114,-7,114,-8,106,-7], [100,13,106,21,106.5,10,101,13], [67,24,74,34,72,30,68,26],
    [27,38,44,37,51,35,48,30,35,31,33,36], [150,-34,153,-27,152,-26,145,-38,138,-35,144,-38.5],
  ];
  const MONTES = [
    { pts: [-73,11,-76,6,-77,2,-78,-2,-77,-8,-73,-14,-69,-17,-68,-23,-69,-30,-70,-35,-71,-41,-72,-47,-73,-51], ancho: 2.4 },
    { pts: [-150,62,-140,61,-130,57,-122,52,-116,47,-112,43,-108,39,-106,35,-105,30,-104,26,-100,21], ancho: 4 },
    { pts: [6,44,7,46,10,46.6,13,47,16,47.5], ancho: 1.6 }, { pts: [40,43.5,48,41], ancho: 1.6 },
    { pts: [45,36,52,30,57,27], ancho: 2.2 }, { pts: [-9,30,0,34,9,36], ancho: 1.8 }, { pts: [59,51,59,58,61,64,65,68], ancho: 1.4 },
    { pts: [70,40,80,42,88,43,96,46], ancho: 2.5 }, { pts: [6,59,9,62,14,66,19,69], ancho: 2 }, { pts: [68,35,73,37], ancho: 2.5 },
    { pts: [36,13,39,8,38,4], ancho: 4 }, { pts: [146,-37,149,-34,151,-29], ancho: 1.2 }, { pts: [-71,48,-66,40,-62,36], ancho: 1.2 },
  ];
  const TIBET = [74,36,80,35,88,36,95,35,101,33,100,28,95,28,88,27.5,82,29,77,32];

  // ------------------------------------------------------------------ texturas (una vez por página y detalle)
  const W = A.resolucion(op.detalle), H = W / 2, clave = "tierra" + W;
  const tex = A.cache[clave] || (A.cache[clave] = (() => {
    const a = A.mapa(W, H, [
      { color: "#ff0000", poligonos: TIERRA, agujeros: LAGOS, blur: 12 },
      { color: "#00ff00", poligonos: DESIERTOS, blur: 34 },
      { color: "#007f00", poligonos: SEMIARIDO, blur: 34 },
      { color: "#0000ff", poligonos: HIELO, blur: 10 },
    ]);
    const b = A.mapa(W, H, [
      { color: "#ff0000", poligonos: SELVAS, blur: 30 },
      { color: "#00ff00", poligonos: CIUDADES, blur: 16 },
      { color: "#0000ff", poligonos: [TIBET], lineas: MONTES, blur: 14 },
    ]);
    return { a: A.textura(a), b: A.textura(b) };
  })());

  // ------------------------------------------------------------------ superficie
  const seg = Math.max(48, K.segmentos(192));
  const uS = { tA: { value: tex.a }, tB: { value: tex.b }, uSol: { value: AR.solW }, uLuz: { value: 1 }, uAmb: { value: 0.015 },
    uLuces: { value: 1 }, uR: { value: R }, uHaze: { value: 1 }, tMapa: { value: op.mapa ? K.V.cargarTextura(op.mapa, { color: true }) : tex.a }, uMapa: { value: op.mapa ? 1 : 0 } };
  const superficie = new THREE.Mesh(new THREE.SphereGeometry(R, seg, seg / 2), new THREE.ShaderMaterial({
    uniforms: uS, vertexShader: A.VERT,
    fragmentShader: A.GLSL + `uniform sampler2D tMapa; uniform float uMapa; uniform sampler2D tA,tB; uniform vec3 uSol; uniform float uLuz,uAmb,uLuces,uR,uHaze;
      varying vec3 vP; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      void main(){
        vec3 p=normalize(vP); vec3 N=normalize(vN); vec3 Vd=normalize(cameraPosition-vW); vec3 L=normalize(uSol);
        vec4 a=texture2D(tA,vUv); vec4 b=texture2D(tB,vUv);
        float n1=fbm(p*6.0), n2=snoise(p*26.0), n3=snoise(p*90.0);
        float costa=a.r+0.2*n1+0.11*n2+0.05*n3;
        float w=max(fwidth(costa)*0.75,0.006);
        float tierra=smoothstep(0.5-w,0.5+w,costa);
        float latd=abs(asin(clamp(p.y,-1.0,1.0)))*57.29578;
        // tierra firme: vegetación por latitud, desiertos, selvas, montañas, hielo
        float v1=0.5+0.5*fbm(p*11.0+3.0);
        vec3 bosque=mix(vec3(0.05,0.085,0.03),vec3(0.10,0.115,0.05),v1);
        vec3 boreal=mix(vec3(0.045,0.065,0.04),vec3(0.07,0.075,0.05),v1);
        vec3 tundra=mix(vec3(0.13,0.12,0.09),vec3(0.2,0.19,0.16),v1);
        vec3 c=mix(bosque,boreal,smoothstep(48.0,58.0,latd+6.0*n2));
        c=mix(c,tundra,smoothstep(62.0,70.0,latd+5.0*n2));
        float semi=clamp(a.g*2.0,0.0,1.0);
        float des=smoothstep(0.25,0.75,a.g+0.25*n1+0.1*n2);
        vec3 arena=mix(vec3(0.55,0.42,0.25),vec3(0.50,0.27,0.13),0.5+0.5*snoise(p*4.0+7.0));
        arena=mix(arena,vec3(0.66,0.55,0.38),smoothstep(0.3,0.8,snoise(p*18.0))*0.4);
        c=mix(c,mix(vec3(0.2,0.17,0.09),vec3(0.3,0.24,0.13),v1),semi*(1.0-des)*0.8);
        c=mix(c,arena,des);
        c=mix(c,vec3(0.02,0.055,0.018)*(0.8+0.4*v1),smoothstep(0.2,0.6,b.r+0.15*n1)*(1.0-des));
        // sabana y pastizales en los trópicos secos (fuera de la selva)
        float sab=smoothstep(6.0,14.0,latd)*(1.0-smoothstep(28.0,38.0,latd))*smoothstep(-0.1,0.4,fbm(p*5.0+11.0));
        c=mix(c,mix(vec3(0.17,0.15,0.07),vec3(0.24,0.2,0.1),v1),sab*0.75*(1.0-smoothstep(0.2,0.6,b.r)));
        float mont=smoothstep(0.2,0.8,b.b+0.35*n2+0.15*n3);
        float cresta=1.0-abs(snoise(p*48.0)); cresta=cresta*cresta;
        cresta=0.6*cresta+0.4*(1.0-abs(snoise(p*130.0)));
        c=mix(c,mix(vec3(0.16,0.13,0.1),vec3(0.26,0.22,0.17),cresta),mont*0.6);
        float nieve=smoothstep(0.8,0.98,b.b*(0.45+0.6*cresta)+0.1*n3)*(0.25+0.75*smoothstep(28.0,48.0,latd));
        float hielo=smoothstep(0.45,0.7,a.b+0.12*n2+0.05*n3);
        vec3 blanco=vec3(0.82,0.86,0.9)*(0.92+0.08*n2);
        c=mix(c,blanco,max(nieve,hielo));
        // océano: profundo → somero junto a la costa; hielo marino al norte
        float somero=smoothstep(0.18,0.5,costa)*(1.0-tierra);
        vec3 mar=mix(vec3(0.004,0.022,0.07),vec3(0.008,0.05,0.12),0.5+0.5*n1);
        mar=mix(mar,vec3(0.02,0.11,0.17),somero*0.8);
        float pack=smoothstep(74.0,82.0,latd+6.0*n1+3.0*n2)*step(0.0,p.y)+smoothstep(66.0,72.0,latd+4.0*n1)*step(p.y,0.0)*0.7;
        mar=mix(mar,vec3(0.7,0.76,0.82),pack);
        float hTierra=(mont*0.6+des*0.1+0.04)*(0.6+0.4*cresta)*tierra;
        vec3 Nb=bumpN(vW,N,hTierra*uR*0.006);
        vec3 alb=mix(mix(mar,c,tierra),texture2D(tMapa,vUv).rgb,uMapa);
        // luz
        float ndl=dot(Nb,L), ndl0=dot(N,L);
        float dia=smoothstep(-0.1,0.18,ndl0);
        float dif=max(ndl,0.0);
        vec3 tinte=mix(vec3(1.0,0.5,0.25),vec3(1.0),smoothstep(0.0,0.3,ndl0));
        vec3 col=alb*(uAmb+uLuz*2.1*dif*tinte);
        // brillo especular del mar
        float agua=(1.0-tierra)*(1.0-pack);
        vec3 Hh=normalize(L+Vd); float nh=max(dot(N,Hh),0.0);
        float fres=0.04+0.96*pow(1.0-max(dot(N,Vd),0.0),5.0);
        float spec=(pow(nh,90.0)*0.9+pow(nh,900.0)*2.5)*(0.35+fres);
        col+=vec3(1.0,0.88,0.72)*spec*agua*dia*uLuz;
        // dispersión: velo azul hacia el limbo del lado de día
        float mu=max(dot(N,Vd),0.0);
        float velo=pow(1.0-mu,3.0)*0.7+0.025;
        col=mix(col,vec3(0.16,0.34,0.8)*uLuz*(0.25+dif),velo*dia*0.5*uHaze);
        // luces de ciudades en el lado nocturno
        float ci=b.g;
        float puntos=smoothstep(0.62,0.98,0.5+0.5*snoise(p*190.0))*0.8+smoothstep(0.7,1.0,0.5+0.5*snoise(p*470.0))*0.7;
        float nucleos=smoothstep(0.55,0.95,0.5+0.5*snoise(p*55.0));
        float red=smoothstep(0.2,0.7,ci+0.2*snoise(p*30.0))*(puntos+nucleos*0.35)*(0.4+0.6*nucleos)
          +smoothstep(0.75,1.0,0.5+0.5*snoise(p*300.0))*0.05*(1.0-des)*smoothstep(0.02,0.2,ci);
        float noche=1.0-smoothstep(-0.12,0.05,ndl0);
        col+=vec3(1.0,0.62,0.27)*red*tierra*(1.0-hielo)*noche*uLuces*1.1;
        gl_FragColor=vec4(col,1.0);
      }`,
  }));
  superficie.name = "superficie";
  giro.add(superficie);

  // ------------------------------------------------------------------ nubes (capa aparte, gira a su ritmo)
  const nubesGiro = new THREE.Group(); giro.add(nubesGiro);
  const uN = { uSol: uS.uSol, uLuz: uS.uLuz, uAmb: uS.uAmb, uCob: { value: op.cobertura }, uT: { value: 0 }, uSem: { value: (op.semilla || 7) * 1.37 } };
  let nubes = null;
  if (op.nubes !== false) {
    nubes = new THREE.Mesh(new THREE.SphereGeometry(R * 1.008, seg, seg / 2), new THREE.ShaderMaterial({
      uniforms: uN, vertexShader: A.VERT, transparent: true, depthWrite: false,
      fragmentShader: A.GLSL + `uniform vec3 uSol; uniform float uLuz,uAmb,uCob,uT,uSem;
        varying vec3 vP; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
        void main(){
          vec3 p=normalize(vP); vec3 N=normalize(vN); vec3 L=normalize(uSol);
          float lat=asin(clamp(p.y,-1.0,1.0))*57.29578, al=abs(lat);
          vec3 q=p+vec3(uSem,0.0,-uSem*0.7);
          // remolinos: torcer el dominio alrededor de centros en latitudes medias
          vec3 w1=vec3(fbm(q*1.6+uT*0.01),fbm(q*1.6+4.1),fbm(q*1.6-2.7));
          float tor=smoothstep(25.0,50.0,al)*(1.0-smoothstep(60.0,75.0,al));
          vec3 r=q*3.2+w1*(0.45+0.9*tor);
          float d=fbm(r)+0.3*fbm(r*3.1+1.7);
          d=d*(0.75+0.25*(0.5+0.5*fbm(r*7.0+5.0)))+0.1*snoise(r*16.0);
          // bandas: ZCIT junto al ecuador, altas presiones despejadas a 20-30°, frentes a 40-65°
          float b1=(lat-4.0)/7.0, b2=(al-25.0)/8.0, b3=(al-55.0)/12.0;
          float banda=0.22*exp(-b1*b1)-0.18*exp(-b2*b2)+0.14*exp(-b3*b3);
          float dens=d+banda+(uCob-0.55)*0.9;
          float a=smoothstep(-0.02,0.55,dens+0.06*snoise(r*28.0));
          a*=0.92;
          float ndl=dot(N,L); float dif=max(ndl,0.0);
          float dia=smoothstep(-0.12,0.2,ndl);
          vec3 tinte=mix(vec3(1.0,0.55,0.3),vec3(1.0),smoothstep(0.0,0.35,ndl));
          vec3 c=vec3(0.95,0.96,0.98)*(uAmb*0.6+uLuz*1.35*dif*tinte)*(0.72+0.28*smoothstep(0.0,0.7,dens));
          gl_FragColor=vec4(c,a*(0.35+0.65*dia)+0.0);
        }`,
    }));
    nubes.renderOrder = 1; nubes.name = "nubes";
    nubesGiro.add(nubes);
  }

  // ------------------------------------------------------------------ atmósfera
  const atm = A.atmosfera(K, R, { espesor: 0.014, color: "#4b8cff", disco: 0.03 });
  AR.centro.add(atm.malla);

  // ------------------------------------------------------------------ marcadores
  const marcas = [];
  const matMarca = (color, relleno) => new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: 1 }, uPulso: { value: 0 }, uRelleno: { value: relleno } },
    transparent: true, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uC; uniform float uA,uPulso,uRelleno; varying vec2 vUv;
      void main(){ float r=length(vUv-0.5)*2.0; if(r>1.0) discard;
        float anillo=smoothstep(0.78,0.86,r)*(1.0-smoothstep(0.94,1.0,r));
        float centro=1.0-smoothstep(0.16,0.24,r);
        float onda=uPulso>0.0 ? smoothstep(uPulso-0.12,uPulso,r)*(1.0-smoothstep(uPulso,uPulso+0.04,r))*(1.0-uPulso) : 0.0;
        float a=max(max(anillo,centro),onda*0.9)+uRelleno*(1.0-r*0.3)*step(r,0.86);
        gl_FragColor=vec4(uC*1.6,clamp(a,0.0,1.0)*uA); }`,
  });
  api.marcar = function (lat, lon, o) {
    o = Object.assign({ color: "#ffd23f", radio: 350, anillo: true, pulso: 1.4, relleno: 0.35 }, o || {});
    const n = A.latLon(lat, lon, 1), ancla = new THREE.Object3D();
    ancla.position.copy(n).multiplyScalar(R * 1.012);
    ancla.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    giro.add(ancla);
    const tam = 2 * (o.radio / 6371) * R;
    const mat = matMarca(o.color, o.relleno);
    const disco = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam), mat); disco.renderOrder = 4; ancla.add(disco);
    const m = { ancla, p: { visible: 1, escala: 1 }, o, mat, disco };
    marcas.push(m);
    return m;
  };
  api.region = function (pts, o) {
    o = Object.assign({ color: "#ffd23f", ancho: 60, relleno: 0.25 }, o || {});
    const grupo = new THREE.Object3D(); giro.add(grupo);
    const P = pts.map(([la, lo]) => A.latLon(la, lo, R * 1.011));
    const pos = [], idx = [], hw = (o.ancho / 6371) * R / 2;
    for (let i = 0; i <= P.length; i++) {
      const a = P[i % P.length], b = P[(i + 1) % P.length], d = b.clone().sub(a).normalize(), s = a.clone().normalize().cross(d).multiplyScalar(hw);
      pos.push(...a.clone().add(s).toArray(), ...a.clone().sub(s).toArray());
      if (i < P.length) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const gl = new THREE.BufferGeometry(); gl.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gl.setIndex(idx);
    const mL = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.color).multiplyScalar(1.6), transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const linea = new THREE.Mesh(gl, mL); linea.renderOrder = 4; grupo.add(linea);
    // relleno: abanico desde el centroide, subdividido para seguir la curvatura
    const c = P.reduce((s, v) => s.add(v), new THREE.Vector3()).normalize();
    const fp = [], sub = 6;
    for (let i = 0; i < P.length; i++) {
      const a = P[i].clone().normalize(), b = P[(i + 1) % P.length].clone().normalize();
      for (let k = 0; k < sub; k++) for (let j = 0; j < sub - k; j++) {
        const q = (u, v) => c.clone().multiplyScalar(1 - u - v).add(a.clone().multiplyScalar(u)).add(b.clone().multiplyScalar(v)).normalize().multiplyScalar(R * 1.0105);
        const u0 = k / sub, v0 = j / sub, e = 1 / sub;
        fp.push(...q(u0, v0).toArray(), ...q(u0 + e, v0).toArray(), ...q(u0, v0 + e).toArray());
        if (j < sub - k - 1) fp.push(...q(u0 + e, v0).toArray(), ...q(u0 + e, v0 + e).toArray(), ...q(u0, v0 + e).toArray());
      }
    }
    const gf = new THREE.BufferGeometry(); gf.setAttribute("position", new THREE.Float32BufferAttribute(fp, 3));
    const mF = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.color), transparent: true, opacity: o.relleno, depthWrite: false, side: THREE.DoubleSide });
    const fill = new THREE.Mesh(gf, mF); fill.renderOrder = 4; grupo.add(fill);
    const ancla = new THREE.Object3D(); ancla.position.copy(c).multiplyScalar(R * 1.012); grupo.add(ancla);
    const m = { ancla, p: { visible: 1, escala: 1 }, o, region: { linea: mL, relleno: mF } };
    marcas.push(m);
    return m;
  };
  api.ponerSolSobre = function (lat, lon) {
    g.updateMatrixWorld(true);
    const d = giro.localToWorld(A.latLon(lat, lon, 1)).sub(giro.getWorldPosition(new THREE.Vector3())).normalize();
    api.solEl = Math.asin(K.clamp(d.y, -1, 1)) / G; api.solAz = Math.atan2(d.x, d.z) / G;
    return api;
  };

  // ------------------------------------------------------------------ cada cuadro
  Object.assign(api, { nubesGiro: 0, cobertura: op.cobertura, luces: op.luces, atmosfera: op.atmosfera, ambiente: op.ambiente });
  const vNub = 360 / (5 * 24 * 3600) * 0;   // las nubes no se desplazan solas: anima nubesGiro
  K.alCuadro((t) => {
    AR.girar(t);
    nubesGiro.rotation.y = (api.nubesGiro + vNub * t) * G;
    AR.dirSol();
    uS.uLuz.value = api.luz; uS.uAmb.value = api.ambiente; uS.uLuces.value = api.luces;
    uN.uCob.value = api.cobertura; uN.uT.value = t;
    atm.u.uBrillo.value = api.atmosfera; uS.uHaze.value = Math.min(1.5, api.atmosfera);
    AR.centro.getWorldPosition(atm.u.uC.value); atm.u.uSol.value.copy(AR.solW);
    const s = AR.centro.getWorldScale(new THREE.Vector3()).x;
    atm.u.uR.value = R * s; atm.u.uH.value = 0.014 * R * s; uS.uR.value = R * s;
    for (const m of marcas) {
      const vis = K.clamp(m.p.visible, 0, 1);
      if (m.mat) {
        m.mat.uniforms.uA.value = vis; m.disco.visible = vis > 0.001; m.disco.scale.setScalar(Math.max(1e-3, m.p.escala));
        m.mat.uniforms.uPulso.value = m.o.pulso > 0 ? ((t % m.o.pulso) / m.o.pulso) : 0;
      } else if (m.region) { m.region.linea.opacity = vis; m.region.relleno.opacity = vis * m.o.relleno; }
    }
  });
  api.partes = { superficie, nubes, atmosfera: atm.malla, centro: AR.centro, giro };
  api.grupo = g;
  return api;
});
