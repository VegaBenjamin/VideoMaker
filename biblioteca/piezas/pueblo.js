/* BIBLIOTECA · pueblo — pueblo completo y recorrible a pie de calle, determinista por semilla, con trazado de
 * damero suave (como los pueblos de fundación hispana): plaza de armas en una manzana central, iglesia frente a la
 * plaza, municipalidad y almacenes alrededor, calle principal que pasa frente a la plaza y sale del pueblo como
 * camino de acceso, manzanas cuyas esquinas se desplazan un poco (calles con quiebres suaves, no una cuadrícula
 * perfecta) y que se reparten en LOTES que las teselan (frente a una calle, medianeras compartidas, lotes de
 * esquina, trapecios donde la manzana no es recta). Densidad que decae: fachada continua en el centro, casas con
 * antejardín en el anillo medio, manzanas de borde con berma de pasto, cabañas, huertos y sitios; afuera, lotes
 * rurales, potreros con cercos y granjas con galpón a lo largo de caminos de tierra que nacen de la red, se
 * adelgazan hasta huella y se pierden en el campo. Se monta SOBRE un `entorno` (lo crea si no se le da), sobre un
 * `terreno` con relieve o sobre un `bioma` (aplana el centro, abre un claro y siembra su pasto hasta los cercos).
 * Origen en el centro de la plaza, en el suelo (calzada; aceras y explanada a +0,15).
 * Requiere casa, parcela, arbol, vegetacion, farola, plaza, iglesia, edificio_pueblo, entorno, persona y auto
 * (terreno y bioma son opcionales). Persona necesita vm-utileria.js.
 *
 * const p = VMBiblioteca.crear("pueblo", {en: V, tamano: "pueblo", semilla: 4, sobre: "campo", hora: 18.5}).api;
 * const auto = VMBiblioteca.crear("auto", {en: V}).api;  auto.recorrer({puntos: p.ruta("principal"), velocidad: 9});
 * const yo = VMBiblioteca.crear("persona", {en: V}).api;  V.cuadro((t) => yo.caminar(t, {puntos: p.ruta(0, {acera: 1}), y: p.medidas.acera}));
 * Parámetros: tamano ("caserio" 10–20 casas | "pueblo" 40–80 | "villa" 120–200) · casas (número exacto; null = del
 *   tamaño) · semilla · caracter ("tradicional": adoquín, casas antiguas encaladas, faroles clásicos | "moderno":
 *   asfalto con línea, casas adosadas, farolas altas) · sobre (api de un `entorno` o de un `bioma` existente, o
 *   lugar/preset para crear un entorno: "campo" | "costa" | "desierto" | "nieve" | "bosque" | "montana"; def.
 *   "campo") · bioma (nombre o api de un `bioma` sobre el que se asienta: pradera, bosque, desierto…; null) ·
 *   terreno (api de un `terreno`, o su tipo para crearlo: "lomas", "valle"…; aplana el centro) · alturaEn
 *   (función (x, z) → y del suelo, inyectable; manda sobre terreno y entorno) · hora (al crear el entorno) ·
 *   centro ("fuente" | "quiosco" | "monumento", el de la plaza) · iglesia ("colonial" | "piedra" | "madera" |
 *   false) · civicos (true: municipalidad en la plaza y escuela; estacion_tren: true añade la estación) · arboles
 *   (0…1, densidad de árboles de campo y patios, 0,6) · pasto (0…1: densidad del pasto sembrado en el pueblo y su
 *   campo, 0,5; 0 = sin pasto) · autos, habitantes (cuántos; null = del tamaño) · estacion (primavera|verano|otono|
 *   invierno; null = invierno en nieve) · foco ([x,z]: punto de interés, def. la plaza) · radioFoco (m: dentro,
 *   piezas con detalle alto; 45) · vivas (número de casas más cercanas al foco que quedan vivas con su api
 *   completa, o lista de índices; 6) · luces ("auto" | "manual") · ventanas, farolas (0…1 al empezar) · viento
 *   (0,3) · prolongar (true: los caminos de acceso siguen más allá de las salidas como tierra que se desvanece;
 *   false: terminan limpios en `salidas`, para empalmar una `carretera`).
 * Rendimiento: lo que no está vivo se funde por material; ventanas encendidas de las casas fundidas en UNA malla;
 *   farolas, árboles y plantas instanciados; casas y autos lejos del foco con detalle bajo. Pon el foco donde
 *   ocurre la acción.
 * api: ANIMABLES ventanas (0…1: fracción de casas con luz), farolas (0…1), campana, agua (fuente), viento, hora,
 *   luzIglesia (0…1) · ruta(nombre | índice, {carril: "derecho" | "izquierdo", acera: 1 | -1, invertir, desde,
 *   hasta (m)}) → [[x,z], …] del mundo ("principal" cruza el pueblo frente a la plaza; índices = api.calles) ·
 *   puntoAcera(i) → [x, y, z] · lugar("plaza" | "iglesia" | "municipalidad" | "escuela" | "almacen" | "almacen_n"
 *   | "casa_n" | "afueras" | "huerto" | "granja") → {pos, giro, frente} · casas [{indice, api, parcela, pos,
 *   giro, variante, zona (0 centro, 1 medio, 2 borde/rural), puerta, viva}] · autos · habitantes · calles
 *   [{nombre, clase ("principal" | "secundaria" | "camino"), largo, ancho, acera, urbano, puntos}] · salidas
 *   [{pos: [x, z], rumbo (rad hacia fuera: dirección [sin, cos]), ancho (m de calzada), carriles, tipo
 *   ("calle" | "camino")}] (por importancia; la calzada termina limpia ahí, a nivel del suelo) · trazado {lotes:
 *   [{poligono, tipo, zona, frente}], calles: [{puntos, clase}]} (para diagnóstico) · comprobacion {ok, errores,
 *   …} (red conexa, cada lote con frente a una calle, sin solapes ni lotes sobre calzadas; avisa en consola si
 *   falla) · altura(x, z) · bordeVisible(cam) · medidas {radio, radioCentro, nivel, acera, calzada, casas, …} ·
 *   plaza, iglesia, edificios, entorno, terreno, bioma (apis) · partes {estatico[], calles, luces, farolas,
 *   arboles, caminos, prolongaciones, vegetacion}.
 */
VMBiblioteca.definir("pueblo", /*META*/{
  "id": "pueblo",
  "nombre": "Pueblo",
  "categoria": "lugares",
  "etiquetas": ["pueblo", "aldea", "villa", "caserio", "pueblito", "rural", "campo", "plaza", "plaza de armas", "iglesia", "calle", "manzana", "damero", "casas", "almacen", "huerto", "potrero", "granja", "camino de tierra", "afueras", "comunidad"],
  "descripcion": "Pueblo de damero suave recorrible a pie de calle: plaza de armas con iglesia y municipalidad, calle principal que sigue como camino de acceso, manzanas teseladas en lotes (fachada continua en el centro, antejardines, borde rural), huertos, potreros y granjas en caminos de tierra que se pierden en el campo; salidas para carreteras, autos, personas, farolas y ventanas que se encienden con la hora.",
  "dimensiones": {"ancho": 300, "fondo": 300, "alto": 20, "nota": "pueblo: ~150 m de radio construido (caserío ~95, villa ~220) dentro de un entorno de 750–1050 m de alcance; manzanas de 46–78 m; plaza de 22–40 m"},
  "apoyo": "centro de la plaza, en el suelo; aceras a +0,15",
  "requiere": ["casa", "parcela", "arbol", "vegetacion", "farola", "plaza", "iglesia", "edificio_pueblo", "entorno", "persona", "auto"],
  "motor": ["vm-3d.js", "vm-utileria.js"],
  "parametros": {
    "tamano": {"defecto": "pueblo", "tipo": "texto", "opciones": ["caserio", "pueblo", "villa"]},
    "casas": {"defecto": null, "tipo": "numero|null"},
    "semilla": {"defecto": 1, "tipo": "numero"},
    "caracter": {"defecto": "tradicional", "tipo": "texto", "opciones": ["tradicional", "moderno"]},
    "sobre": {"defecto": "campo", "tipo": "api de entorno o bioma|texto", "opciones": ["campo", "costa", "desierto", "nieve", "bosque", "montana"]},
    "bioma": {"defecto": null, "tipo": "texto|api de bioma|null"},
    "terreno": {"defecto": null, "tipo": "api de terreno|texto|null"},
    "alturaEn": {"defecto": null, "tipo": "funcion (x, z) → y|null"},
    "hora": {"defecto": null, "tipo": "texto|numero|null"},
    "centro": {"defecto": null, "tipo": "texto|null", "opciones": ["fuente", "quiosco", "monumento"]},
    "iglesia": {"defecto": null, "tipo": "texto|false|null", "opciones": ["colonial", "piedra", "madera"]},
    "civicos": {"defecto": true, "tipo": "booleano"},
    "estacion_tren": {"defecto": false, "tipo": "booleano"},
    "arboles": {"defecto": 0.6, "tipo": "numero 0-1"},
    "pasto": {"defecto": 0.5, "tipo": "numero 0-1"},
    "autos": {"defecto": null, "tipo": "numero|null"},
    "habitantes": {"defecto": null, "tipo": "numero|null"},
    "estacion": {"defecto": null, "tipo": "texto|null", "opciones": ["primavera", "verano", "otono", "invierno"]},
    "foco": {"defecto": null, "tipo": "[x, z]|null"},
    "radioFoco": {"defecto": 45, "tipo": "numero"},
    "vivas": {"defecto": 6, "tipo": "numero|lista"},
    "luces": {"defecto": "auto", "tipo": "texto", "opciones": ["auto", "manual"]},
    "ventanas": {"defecto": 0, "tipo": "numero 0-1"},
    "farolas": {"defecto": 0, "tipo": "numero 0-1"},
    "viento": {"defecto": 0.3, "tipo": "numero"},
    "prolongar": {"defecto": true, "tipo": "booleano"}
  },
  "variantes": ["caserio", "pueblo", "villa"],
  "presets": {
    "caserio": {"tamano": "caserio", "iglesia": "madera", "centro": "monumento"},
    "villa": {"tamano": "villa", "iglesia": "piedra"},
    "moderno": {"caracter": "moderno", "centro": "monumento"},
    "costero": {"sobre": "costa", "iglesia": "colonial"},
    "nevado": {"sobre": "nieve", "iglesia": "madera", "estacion": "invierno"},
    "noche": {"hora": "noche"}
  },
  "animaciones": ["ventanas", "farolas", "campana", "agua", "viento", "hora", "luzIglesia"],
  "muestras": [
    {"titulo": "caserío · aérea", "opciones": {"preset": "caserio", "semilla": 3}, "vista": {"az": 35, "el": 34, "dist": 230}},
    {"titulo": "pueblo · aérea", "opciones": {"semilla": 4}, "vista": {"az": 30, "el": 36, "dist": 360}},
    {"titulo": "pueblo · noche", "opciones": {"semilla": 4, "hora": "noche"}, "vista": {"az": 30, "el": 30, "dist": 290}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema, G = K.G, B = VMBiblioteca;
  const clamp = K.clamp, mz = K.mezcla, sem = op.semilla | 0;
  const h = (n, s) => K.hash(n, sem * 7919 + (s || 0));
  const g = new THREE.Group(); g.name = "pueblo";
  const ctx = { en: V, tema: T, agregar: false };
  const trad = op.caracter !== "moderno";
  const AA = 0.15, YC = 0.012;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  // obj: casas · plaza: m de la explanada · R1/R2/R3: radios de centro, medio y afueras · B: manzana (m entre ejes)
  const TAMS = {
    caserio: { obj: 15, plaza: 22, R1: 30, R2: 58, R3: 95, B: [52, 60], caminos: 2, enManzanas: 0.7, hab: 6, autos: 3 },
    pueblo: { obj: 60, plaza: 32, R1: 56, R2: 100, R3: 150, B: [56, 68], caminos: 3, enManzanas: 0.8, hab: 12, autos: 8 },
    villa: { obj: 160, plaza: 40, R1: 95, R2: 165, R3: 230, B: [60, 74], caminos: 5, enManzanas: 0.85, hab: 22, autos: 16 },
  };
  const tamano = TAMS[op.tamano] ? op.tamano : "pueblo";
  const TM = Object.assign({}, TAMS[tamano]);
  const vientoIni = op.viento === undefined || op.viento === null ? 0.3 : op.viento;

  // ================================================================ lugar: entorno, bioma, terreno y altura del suelo
  const esBioma = (x) => x && typeof x === "object" && x.terreno && x.entorno && typeof x.claro === "function";
  let bio = esBioma(op.sobre) ? op.sobre : esBioma(op.bioma) ? op.bioma : null;
  let ent = !bio && op.sobre && typeof op.sobre === "object" && op.sobre.radioSeguro ? op.sobre : null;
  const lugar = typeof op.sobre === "string" ? op.sobre : "campo";
  const Rnec = TM.R3 + 35;
  if (!bio && typeof op.bioma === "string" && B.meta("bioma")) {
    const oB = Object.assign({}, ctx, { bioma: op.bioma, semilla: sem, alcance: Math.round(Math.max(700, Rnec * 4.6)) });
    if (op.hora !== null && op.hora !== undefined) oB.hora = op.hora;
    if (op.estacion) oB.estacion = op.estacion;
    bio = B.crear("bioma", oB).api; g.add(bio.grupo);
  }
  if (bio) ent = bio.entorno;
  if (!ent) {
    const oE = Object.assign({}, ctx, { preset: lugar, alcance: Math.round(Math.max(600, Rnec * 5.2)),
      alcanceSombra: Math.round(Math.min(TM.R2 * 0.9, 110)), semilla: sem });
    if (op.hora !== null && op.hora !== undefined) oE.hora = op.hora;
    if (lugar === "costa") oE.orilla = -Math.round(TM.R3 + 30);
    ent = B.crear("entorno", oE).api; g.add(ent.grupo);
  }
  const Rlim = ent.radioSeguro - 6;
  if (Rnec > Rlim) {
    const k = Math.max(0.35, Rlim / Rnec);
    TM.R1 *= k; TM.R2 *= k; TM.R3 *= k; TM.obj = Math.max(6, Math.round(TM.obj * k * k));
    console.warn(`[pueblo] el entorno tiene radioSeguro ${ent.radioSeguro.toFixed(0)} m: el pueblo se reduce al ${(k * 100).toFixed(0)} % (sube su alcance a ${Math.round(Rnec * 4.3)} m para el tamaño completo)`);
  }
  const lugarV = bio ? (bio.bioma || "pradera") : lugar;            // para la vegetación y el clima
  const estacion = op.estacion || (bio && bio.estacion) || (/nieve|montana|tundra/.test(lugarV) ? "invierno" : "verano");
  const calido = /costa|desierto|selva/.test(lugarV), frio = /nieve|montana|bosque|tundra/.test(lugarV);
  let ter = bio ? bio.terreno : op.terreno && typeof op.terreno === "object" && op.terreno.alturaEn ? op.terreno : null;
  if (!ter && typeof op.terreno === "string" && B.meta("terreno")) {
    ter = B.crear("terreno", Object.assign({}, ctx, { entorno: ent, tipo: op.terreno, semilla: sem })).api; g.add(ter.grupo);
  }
  const H = typeof op.alturaEn === "function" ? op.alturaEn : ter ? (x, z) => ter.alturaEn(x, z) : (x, z) => ent.alturaSuelo(x, z);
  // color del suelo del lugar en (x, z): el del terreno o bioma; si no, el del suelo del entorno
  const colorSuelo = (x, z) => {
    if (bio && bio.colorEn) return bio.colorEn(x, z);
    if (ter && ter.colorEn) return ter.colorEn(x, z);
    const cs = ent.coloresSuelo; return cs ? cs.a.clone().lerp(cs.b, 0.5 + 0.5 * Math.sin(x * 0.031 + z * 0.017)) : K.color("verde");
  };

  // ================================================================ kit geométrico local
  function Acum(tile) {
    const P = [], N = [], UV = [], tl = tile || 1, e1 = V3(0, 0, 0), e2 = V3(0, 0, 0), n = V3(0, 0, 0);
    const uvA = (p, q) => { const ax = Math.abs(q.x), ay = Math.abs(q.y), az = Math.abs(q.z);
      if (ay >= ax && ay >= az) return [p.x / tl, -p.z / tl];
      if (ax >= az) return [(q.x > 0 ? -p.z : p.z) / tl, p.y / tl];
      return [(q.z > 0 ? p.x : -p.x) / tl, p.y / tl]; };
    const Q = {
      tri(a, b, c, nd) {
        e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2);
        if (n.lengthSq() < 1e-14) return Q;
        if (nd && n.dot(nd) < 0) { const t = b; b = c; c = t; n.negate(); }
        n.normalize();
        for (const p of [a, b, c]) { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); const q = uvA(p, n); UV.push(q[0], q[1]); }
        return Q;
      },
      quad(a, b, c, d, nd) { Q.tri(a, b, c, nd); Q.tri(a, c, d, nd); return Q; },
      vacio: () => !P.length,
      geo() { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); q.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); q.computeBoundingSphere(); return q; },
    };
    return Q;
  }
  function caja(Q, x0, x1, ya, yb, z0, z1, m) {
    const c = [[x0, ya, z0], [x1, ya, z0], [x1, yb, z0], [x0, yb, z0], [x0, ya, z1], [x1, ya, z1], [x1, yb, z1], [x0, yb, z1]].map((p) => { const v = V3(p[0], p[1], p[2]); return m ? v.applyMatrix4(m) : v; });
    const cen = V3((x0 + x1) / 2, (ya + yb) / 2, (z0 + z1) / 2); if (m) cen.applyMatrix4(m);
    const f = (a, b, cc, d) => { const n = V3(0, 0, 0).add(c[a]).add(c[b]).add(c[cc]).add(c[d]).multiplyScalar(0.25).sub(cen); Q.quad(c[a], c[b], c[cc], c[d], n); };
    f(0, 1, 2, 3); f(4, 5, 6, 7); f(0, 4, 7, 3); f(1, 5, 6, 2); f(3, 2, 6, 7); f(0, 1, 5, 4);
  }
  function tapa(Q, pts, yf) {
    const c = pts.map((p) => new THREE.Vector2(p[0], p[1])), up = V3(0, 1, 0);
    for (const t of THREE.ShapeUtils.triangulateShape(c, [])) Q.tri(...t.map((i) => V3(c[i].x, yf(c[i].x, c[i].y), c[i].y)), up);
  }
  const giroDe = (f) => Math.atan2(f[0], f[1]);

  // ================================================================ texturas y materiales (compartidas con plaza)
  const cache = T.__cache, tex = (k, f) => cache.get(k) || cache.set(k, f()).get(k);
  const txAdoquin = tex("pueblo:adoquin", () => V.textura(512, 512, (c, w, hh) => {
    const r = K.aleatorio(733); c.fillStyle = "rgb(96,92,88)"; c.fillRect(0, 0, w, hh);
    const filas = 10, fh = hh / filas;
    for (let j = 0; j < filas; j++) {
      const off = (j % 2) * 0.5, n = 7;
      for (let i = -1; i <= n; i++) {
        const x = (i + off) * (w / n) + (r() - 0.5) * 5, y = j * fh + (r() - 0.5) * 3, ww = w / n - 5 - r() * 4, hh2 = fh - 5 - r() * 3, v = 160 + r() * 70;
        const gr = c.createRadialGradient(x + ww * 0.42, y + hh2 * 0.4, 2, x + ww / 2, y + hh2 / 2, ww * 0.62);
        gr.addColorStop(0, `rgb(${v + 20},${v + 18},${v + 14})`); gr.addColorStop(1, `rgb(${v - 40},${v - 42},${v - 44})`);
        c.fillStyle = gr; c.beginPath();
        if (c.roundRect) c.roundRect(x + 2.5, y + 2.5, ww, hh2, 9); else c.rect(x + 2.5, y + 2.5, ww, hh2);
        c.fill();
      }
    }
  }, { repetir: [1, 1] }));
  const txBaldosa = tex("pueblo:baldosa", () => V.textura(512, 512, (c, w, hh) => {
    const r = K.aleatorio(777), n = 4, s = w / n;
    c.fillStyle = "rgb(178,178,178)"; c.fillRect(0, 0, w, hh);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = 218 + r() * 22; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
      for (let i = 0; i < 60; i++) { const q = v - 12 - r() * 18; c.fillStyle = `rgb(${q},${q},${q})`; c.fillRect(x * s + 4 + r() * (s - 10), y * s + 4 + r() * (s - 10), 2, 2); }
    }
  }, { repetir: [1, 1] }));
  const txAsf = tex("pueblo:asfalto", () => V.textura(512, 512, (c, w, hh) => {
    const r = K.aleatorio(4242); c.fillStyle = "rgb(214,214,214)"; c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * hh, rad = 30 + r() * 90, v = 190 + r() * 50;
      const gr = c.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${v},${v},${v},0.35)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = gr; c.fillRect(x - rad, y - rad, 2 * rad, 2 * rad); }
    for (let i = 0; i < 9000; i++) { const v = 150 + r() * 105; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(r() * w, r() * hh, 1 + r() * 1.6, 1 + r() * 1.6); }
  }, { repetir: [1, 1] }));
  // camino de tierra: bordes que se desvanecen, dos huellas de ruedas y la franja del medio más clara (RGBA)
  const txTierra = tex("pueblo:camino", () => V.textura(128, 512, (c, w, hh) => {
    const r = K.aleatorio(2718), img = c.createImageData(w, hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w, dU = Math.abs(u - 0.5) * 2, ruido = r();
      let a = clamp((1 - dU) / 0.32, 0, 1); a = a * a * (3 - 2 * a) * (0.82 + 0.18 * ruido);
      if (dU > 0.6 && ruido > 0.55 + (1 - dU) * 0.5) a *= 0.35;
      const huella = Math.exp(-Math.pow((dU - 0.42) / 0.09, 2)), medio = Math.exp(-Math.pow(dU / 0.12, 2));
      const v = clamp(200 + 40 * ruido - 60 * huella + 18 * medio, 0, 255), i = (y * w + x) * 4;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = Math.round(a * 255);
    }
    c.putImageData(img, 0, 0);
  }, { repetir: [1, 1] }));
  const txSurcos = tex("pueblo:surcos", () => V.textura(256, 256, (c, w, hh) => {
    const r = K.aleatorio(66); c.fillStyle = "rgb(150,150,150)"; c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 8; i++) { const y = i * hh / 8; const gr = c.createLinearGradient(0, y, 0, y + hh / 8); gr.addColorStop(0, "rgb(120,120,120)"); gr.addColorStop(0.5, "rgb(225,225,225)"); gr.addColorStop(1, "rgb(120,120,120)"); c.fillStyle = gr; c.fillRect(0, y, w, hh / 8); }
    for (let i = 0; i < 5000; i++) { const v = 100 + r() * 140; c.fillStyle = `rgba(${v},${v},${v},0.5)`; c.fillRect(r() * w, r() * hh, 2, 2); }
  }, { repetir: [1, 1] }));
  const cAdoq = mz("neutro", "oscuro", 0.22).lerp(K.color("secundario"), 0.05);
  const tierraL = T.paleta.tierra || ["#4a3628", "#5b4331"];
  const cTierra = (calido ? mz("claro", "acento", 0.35).lerp(K.color("secundario"), 0.15).multiplyScalar(0.85) : K.color(tierraL[1 % tierraL.length]).lerp(K.color("claro"), frio ? 0.55 : 0.38));
  const M = {
    calz: trad ? K.mat("mate", cAdoq, { map: txAdoquin, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
      : K.mat("mate", mz("oscuro", "neutro", 0.22), { map: txAsf, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    acera: K.mat("mate", mz("claro", "neutro", 0.55), { map: txBaldosa, roughness: 0.85 }),
    bord: K.mat("plastico", mz("claro", "neutro", 0.2), { roughness: 0.7 }),
    linea: K.mat("mate", mz("claro", "neutro", 0.25), { roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    madera: K.mat("madera", K.color((T.paleta.madera || ["#9a6a44"])[2 % (T.paleta.madera || [1]).length]).multiplyScalar(0.8), { roughness: 0.8 }),
    surco: K.mat("mate", K.color(tierraL[0]).lerp(K.color("neutro"), 0.15), { map: txSurcos, roughness: 0.97 }),
  };
  const mCamino = K.mat("mate", cTierra, { map: txTierra, transparent: true, depthWrite: false, vertexColors: true, roughness: 0.97, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, unico: true });
  const capas = {};
  const capa = (k, tile) => capas[k] || (capas[k] = Acum(tile || 2));
  M.tapia = K.mat("mate", mz("claro", "neutro", 0.32).lerp(K.color("acento"), 0.06), { roughness: 0.92 });
  M.galpon = K.mat("madera", K.color((T.paleta.madera || ["#7a5236"])[0]).multiplyScalar(0.62), { roughness: 0.85 });
  M.zinc = K.mat("metal", mz("neutro", "claro", 0.35), { roughness: 0.55, metalness: 0.55 });
  M.grava = K.mat("mate", cTierra.clone().multiplyScalar(0.95), { roughness: 0.97, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

  // ================================================================ utilidades 2D
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
  const lon = (a) => Math.hypot(a[0], a[1]), uni = (a) => { const l = lon(a) || 1; return [a[0] / l, a[1] / l]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1], cruz = (a, b) => a[0] * b[1] - a[1] * b[0];
  const centroide = (P) => { let x = 0, z = 0; for (const p of P) { x += p[0]; z += p[1]; } return [x / P.length, z / P.length]; };
  const areaP = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
  function corte(p, d, q, e) { const den = cruz(d, e); if (Math.abs(den) < 1e-9) return null; const t = cruz(sub(q, p), e) / den; return [p[0] + d[0] * t, p[1] + d[1] * t]; }
  function encoger(C, d) {                  // C: cuadrilátero convexo; d[j]: cuánto entra el lado j (C[j] → C[j+1])
    const cen = centroide(C), L = C.map((p, j) => { const q = C[(j + 1) % 4], t = uni(sub(q, p)); let n = [-t[1], t[0]]; if (dot(n, sub(cen, p)) < 0) n = mul(n, -1); return { p: add(p, mul(n, d[j])), t }; });
    return C.map((_, i) => { const a = L[(i + 3) % 4], b = L[i]; return corte(a.p, a.t, b.p, b.t) || b.p; });
  }
  function redondear(Q, r, n) {             // esquinas en arco de radio r (bordillo)
    const out = [];
    for (let i = 0; i < Q.length; i++) {
      const c = Q[i], a = uni(sub(c, Q[(i + Q.length - 1) % Q.length])), b = uni(sub(Q[(i + 1) % Q.length], c));
      const th = Math.acos(clamp(dot(mul(a, -1), b), -1, 1)), t = r / Math.tan(th / 2);
      const T1 = sub(c, mul(a, t)), T2 = add(c, mul(b, t)), cen = add(c, mul(uni(sub(b, a)), r / Math.sin(th / 2)));
      const a1 = Math.atan2(T1[1] - cen[1], T1[0] - cen[0]); let da = Math.atan2(T2[1] - cen[1], T2[0] - cen[0]) - a1;
      while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      const arco = []; for (let k = 0; k <= n; k++) arco.push([cen[0] + r * Math.cos(a1 + da * k / n), cen[1] + r * Math.sin(a1 + da * k / n)]);
      out.push({ esquina: c, arco });
    }
    return out;
  }
  const dentroConvexo = (P, x, z, m) => {   // m > 0: tolerancia hacia afuera
    const s = areaP(P) > 0 ? 1 : -1;
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], e = sub(q, p), L = lon(e) || 1; if (s * cruz(e, [x - p[0], z - p[1]]) / L < -(m || 0)) return false; }
    return true;
  };
  function distSeg(p, a, b) { const e = sub(b, a), L2 = dot(e, e) || 1e-9, t = clamp(dot(sub(p, a), e) / L2, 0, 1); return lon(sub(p, add(a, mul(e, t)))); }
  const distPoli = (P, p) => { if (dentroConvexo(P, p[0], p[1], 0)) return 0; let d = Infinity; for (let i = 0; i < P.length; i++) d = Math.min(d, distSeg(p, P[i], P[(i + 1) % P.length])); return d; };
  function recorteConvexo(P, C) {           // P ∩ C (C convexo)
    let out = P; const s = areaP(C) > 0 ? 1 : -1;
    for (let i = 0; i < C.length && out.length; i++) {
      const a = C[i], b = C[(i + 1) % C.length], e = sub(b, a), inp = out; out = [];
      const f = (p) => s * cruz(e, sub(p, a));
      for (let j = 0; j < inp.length; j++) { const p = inp[j], q = inp[(j + 1) % inp.length], fp = f(p), fq = f(q);
        if (fp >= 0) out.push(p); if ((fp >= 0) !== (fq >= 0)) { const u = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]); } }
    }
    return out;
  }
  const esConvexo = (P) => { let sg = 0; for (let i = 0; i < P.length; i++) { const c = cruz(sub(P[(i + 1) % P.length], P[i]), sub(P[(i + 2) % P.length], P[(i + 1) % P.length])); if (Math.abs(c) < 1e-6) continue; const s = Math.sign(c); if (sg && s !== sg) return false; sg = s; } return true; };

  // ---------------------------------------------------------------- rejilla de ocupación (1 m): calles, lotes, edificios
  const OC = { libre: 0, calle: 1, acera: 2, lote: 3, edif: 4, cesped: 5, huerto: 6 };
  const RE = Math.ceil(Rlim + 30), NR = 2 * RE, ocu = new Uint8Array(NR * NR);
  const celdaO = (x, z) => { const i = Math.floor(x + RE), j = Math.floor(z + RE); return i < 0 || j < 0 || i >= NR || j >= NR ? -1 : j * NR + i; };
  const ocAt = (x, z) => { const c = celdaO(x, z); return c < 0 ? 1 : ocu[c]; };
  function marcarPoli(P, cod, solo) {        // solo: función(valor previo) → ¿se sobrescribe?
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    for (let j = Math.floor(z0 + RE); j <= Math.floor(z1 + RE); j++) for (let i = Math.floor(x0 + RE); i <= Math.floor(x1 + RE); i++) {
      if (i < 0 || j < 0 || i >= NR || j >= NR) continue;
      const x = i - RE + 0.5, z = j - RE + 0.5; if (!dentroConvexo(P, x, z, 0)) continue;
      const k = j * NR + i; if (!solo || solo(ocu[k])) ocu[k] = cod;
    }
  }
  function libreDe(P, permitidos) {          // ¿todas las celdas del polígono tienen un valor permitido?
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    for (let j = Math.floor(z0 + RE); j <= Math.floor(z1 + RE); j++) for (let i = Math.floor(x0 + RE); i <= Math.floor(x1 + RE); i++) {
      const x = i - RE + 0.5, z = j - RE + 0.5; if (!dentroConvexo(P, x, z, 0)) continue;
      if (i < 0 || j < 0 || i >= NR || j >= NR) return false;
      if (!permitidos.includes(ocu[j * NR + i])) return false;
    }
    return true;
  }
  const rectMundo = (F, u, f, x0, x1, d0, d1) => { const dn = mul(f, -1); return [add(add(F, mul(u, x0)), mul(dn, d0)), add(add(F, mul(u, x1)), mul(dn, d0)), add(add(F, mul(u, x1)), mul(dn, d1)), add(add(F, mul(u, x0)), mul(dn, d1))]; };

  // ================================================================ trazado: damero suave
  const W2 = TM.plaza / 2;
  const CLS = { principal: { w: 3.0, ac: trad ? 1.9 : 2.2 }, secundaria: { w: 2.7, ac: trad ? 1.5 : 1.8 }, camino: { w: 2.1, ac: 0 } };
  const NG = 5;
  const claseX = (k) => (k === 0 || k === 1 ? "principal" : "secundaria"), claseZ = (l) => (l === 0 || l === 1 ? "principal" : "secundaria");
  const xs = {}, zs = {};
  xs[0] = -(W2 + CLS.principal.w); xs[1] = W2 + CLS.principal.w; zs[0] = xs[0]; zs[1] = xs[1];
  const Bk = (k, s) => TM.B[0] + (TM.B[1] - TM.B[0]) * h(k + 50, s);
  for (let k = 2; k <= NG + 1; k++) { xs[k] = xs[k - 1] + Bk(k, 201); zs[k] = zs[k - 1] + Bk(k, 203); }
  for (let k = -1; k >= -NG; k--) { xs[k] = xs[k + 1] - Bk(k, 202); zs[k] = zs[k + 1] - Bk(k, 204); }
  const AMP = tamano === "caserio" ? 1.8 : 3.0, nodosM = new Map(), nk = (k, l) => (k + 100) * 1000 + l + 100;
  function N(k, l) {
    const key = nk(k, l); if (nodosM.has(key)) return nodosM.get(key);
    let dx = 0, dz = 0;
    if (!((k === 0 || k === 1) && (l === 0 || l === 1))) {
      const d = Math.max(Math.abs(k - 0.5), Math.abs(l - 0.5)) - 0.5, a = AMP * Math.min(1, d / 1.5);
      dx = (h(key, 210) - 0.5) * 2 * a * (k === 0 || k === 1 ? 0.3 : 1); dz = (h(key, 211) - 0.5) * 2 * a * (l === 0 || l === 1 ? 0.3 : 1);
    }
    const p = [xs[k] + dx, zs[l] + dz]; nodosM.set(key, p); return p;
  }
  const esquinasCelda = (k, l) => [N(k, l), N(k + 1, l), N(k + 1, l + 1), N(k, l + 1)];
  // lados de la celda (k,l): 0 = línea z l, 1 = línea x k+1, 2 = línea z l+1, 3 = línea x k
  const ladoInfo = (k, l, j) => j === 0 ? { eje: "z", i: l, clase: claseZ(l) } : j === 1 ? { eje: "x", i: k + 1, clase: claseX(k + 1) } : j === 2 ? { eje: "z", i: l + 1, clase: claseZ(l + 1) } : { eje: "x", i: k, clase: claseX(k) };
  const zonaDeR = (r) => (r < TM.R1 ? 0 : r < TM.R2 ? 1 : 2);
  const ANCHO_LOTE = [11, 16, 24], FONDO_LOTE = [20, 26, 34];

  // piezas cívicas: se crean antes para conocer su huella
  const tipoIg = op.iglesia === false ? null : op.iglesia || (tamano === "caserio" ? "madera" : frio ? "madera" : trad ? "colonial" : "piedra");
  const igG = tipoIg ? B.crear("iglesia", Object.assign({}, ctx, tamano === "caserio" ? { preset: "capilla" } : { variante: tipoIg }, { semilla: sem })) : null;
  const conCivicos = op.civicos !== false && tamano !== "caserio";
  const civG = {};
  if (conCivicos) for (const v of ["municipalidad", "escuela"]) civG[v] = B.crear("edificio_pueblo", Object.assign({}, ctx, { variante: v, semilla: sem + v.length }, v === "municipalidad" ? { texto: op.textoMunicipalidad || null } : {}));
  const huellaDe = (gq) => { const hu = gq.api.medidas.huella; return { ancho: hu.xMax - hu.xMin, fondo: hu.zMax - hu.zMin }; };

  // ---------------------------------------------------------------- manzanas activas (crecen desde la plaza)
  const ck = (k, l) => k * 100 + l;
  const activas = new Map();
  const centroCelda = (k, l) => centroide(esquinasCelda(k, l));
  const objetivo = Math.round(op.casas || TM.obj * (0.92 + 0.16 * h(1, 1)));
  const capacidad = (k, l) => {
    const C = esquinasCelda(k, l), z = zonaDeR(lon(centroCelda(k, l)));
    let per = 0; for (let j = 0; j < 4; j++) per += Math.max(0, lon(sub(C[(j + 1) % 4], C[j])) - 12);
    return per / ANCHO_LOTE[z] * (z === 2 ? 0.45 : 0.6);
  };
  const cabeCelda = (k, l) => Math.abs(k) <= NG - 1 && Math.abs(l) <= NG - 1 && esquinasCelda(k, l).every((p) => lon(p) < Math.min(Rlim - 40, TM.R3 * 0.95));
  const puntaje = (k, l) => lon(centroCelda(k, l)) / TM.B[0] + 0.9 * h(ck(k, l), 220) - (l === 0 || l === 1 ? 0.75 : 0);
  activas.set(ck(0, 0), { k: 0, l: 0, plaza: true });
  let cap = 0;
  const forzadas = [];
  if (igG) forzadas.push([0, -1]);
  if (conCivicos) forzadas.push([1, 0]);
  for (const [k, l] of forzadas) { activas.set(ck(k, l), { k, l }); cap += capacidad(k, l); }
  const metaManzanas = objetivo * TM.enManzanas;
  while (cap < metaManzanas) {
    let mejor = null;
    for (const c of activas.values()) for (const [dk, dl] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = c.k + dk, l = c.l + dl; if (activas.has(ck(k, l)) || !cabeCelda(k, l)) continue;
      const p = puntaje(k, l); if (!mejor || p < mejor.p) mejor = { k, l, p };
    }
    if (!mejor) break;
    activas.set(ck(mejor.k, mejor.l), { k: mejor.k, l: mejor.l }); cap += capacidad(mejor.k, mejor.l);
  }
  const esActiva = (k, l) => activas.has(ck(k, l));

  // ---------------------------------------------------------------- manzanas: bordillo, línea de propiedad y lotes
  const manzanas = [], lotes = [];
  const reservas = new Map();             // ck → {lado, ancho, fondo, tipo, gq}
  if (igG) { const hu = huellaDe(igG); reservas.set(ck(0, -1), { lado: 2, ancho: Math.max(hu.ancho + 6, 18), fondo: hu.fondo + 4, tipo: "iglesia", gq: igG }); }
  if (conCivicos) { const hu = huellaDe(civG.municipalidad); reservas.set(ck(1, 0), { lado: 3, ancho: hu.ancho + 4, fondo: hu.fondo + 6, tipo: "municipalidad", gq: civG.municipalidad }); }
  if (conCivicos) {                          // escuela: la primera manzana del anillo medio (o del centro) libre
    const cand = [...activas.values()].filter((c) => !c.plaza && !reservas.has(ck(c.k, c.l))).map((c) => ({ c, r: lon(centroCelda(c.k, c.l)) })).sort((a, b) => Math.abs(a.r - TM.R1 * 1.1) - Math.abs(b.r - TM.R1 * 1.1));
    if (cand.length) {
      const c = cand[0].c, C = esquinasCelda(c.k, c.l); let jm = 0, lm = 0;
      for (let j = 0; j < 4; j++) { const L = lon(sub(C[(j + 1) % 4], C[j])); const inf = ladoInfo(c.k, c.l, j); const plz = inf.clase === "principal" && Math.abs(inf.i - 0.5) < 1; if (L > lm && !plz) { lm = L; jm = j; } }
      const hu = huellaDe(civG.escuela); reservas.set(ck(c.k, c.l), { lado: jm, ancho: hu.ancho + 6, fondo: hu.fondo + 8, tipo: "escuela", gq: civG.escuela });
    }
  }
  const bil = (C, u, v) => [(1 - u) * (1 - v) * C[0][0] + u * (1 - v) * C[1][0] + u * v * C[2][0] + (1 - u) * v * C[3][0], (1 - u) * (1 - v) * C[0][1] + u * (1 - v) * C[1][1] + u * v * C[2][1] + (1 - u) * v * C[3][1]];
  function dividir(p0, p1, Lf, wT, sk, res) {        // tramos de frente [pa, pb] (param), con un tramo reservado opcional
    const out = [];
    const partir = (a, b) => {
      const Lr = Lf * (b - a); if (Lr < 0.5) return;
      const n = Math.max(1, Math.round(Lr / wT)), ws = []; let tot = 0;
      for (let i = 0; i < n; i++) { const w = 1 + 0.4 * (h(sk * 31 + i, 230) - 0.5); ws.push(w); tot += w; }
      let acc = a; ws.forEach((w, i) => { const nb = i === n - 1 ? b : acc + (b - a) * w / tot; out.push({ pa: acc, pb: nb }); acc = nb; });
    };
    if (res) {
      let wr = Math.min(1, res.ancho / Lf) * (p1 - p0), c0 = (p0 + p1) / 2 - wr / 2, c1 = c0 + wr;
      if ((c0 - p0) * Lf < 6.5) c0 = p0; if ((p1 - c1) * Lf < 6.5) c1 = p1;
      partir(p0, c0); out.push({ pa: c0, pb: c1, reserva: true }); partir(c1, p1);
      out.sort((a, b) => a.pa - b.pa);
    } else partir(p0, p1);
    return out;
  }
  for (const c of activas.values()) {
    if (c.plaza) continue;
    const { k, l } = c, C = esquinasCelda(k, l), cen = centroide(C), r = lon(cen), zona = zonaDeR(r);
    const info = [0, 1, 2, 3].map((j) => ladoInfo(k, l, j));
    const w = info.map((x) => CLS[x.clase].w), ac = info.map((x) => (zona < 2 ? CLS[x.clase].ac : 0)), berma = zona === 2 ? 1.5 : 0;
    const bord = zona < 2 ? encoger(C, w) : null;
    const P = encoger(C, w.map((x, j) => x + ac[j] + berma));
    const mzn = { k, l, C, P, zona, bord, curva: bord ? redondear(bord, zona === 0 ? 4 : 3.4, 6) : null, r, info, lotes: [] };
    manzanas.push(mzn);
    // zonas de lotes en coordenadas bilineales (u en el lado 0, v en el lado 3)
    const Ls = [0, 1, 2, 3].map((j) => lon(sub(P[(j + 1) % 4], P[j]))), Lu = (Ls[0] + Ls[2]) / 2, Lv = (Ls[1] + Ls[3]) / 2;
    const largoU = Lu >= Lv, Ll = largoU ? Lu : Lv, Lc = largoU ? Lv : Lu;
    const Pab = (a, b) => (largoU ? bil(P, a, b) : bil(P, b, a));
    const ladoDe = { b0: largoU ? 0 : 3, b1: largoU ? 2 : 1, a0: largoU ? 3 : 0, a1: largoU ? 1 : 2 };
    const res = reservas.get(ck(k, l)) || null;
    let bm = 0.5, dE = Math.max(Math.min(12, Ll * 0.3), Math.min(Lc * 0.5, Ll * 0.3, FONDO_LOTE[zona]));
    let a0 = dE / Ll, a1 = dE / Ll;
    if (res) {
      if (res.lado === ladoDe.b0) bm = clamp(Math.max(bm, res.fondo / Lc), 0.5, 0.8);
      if (res.lado === ladoDe.b1) bm = clamp(Math.min(bm, 1 - res.fondo / Lc), 0.2, 0.5);
      if (res.lado === ladoDe.a0) a0 = Math.min(0.85 - a1, Math.max(a0, res.fondo / Ll));
      if (res.lado === ladoDe.a1) a1 = Math.min(0.85 - a0, Math.max(a1, res.fondo / Ll));
    }
    const zonasL = [
      { lado: ladoDe.a0, p0: 0, p1: 1, Lf: Ls[ladoDe.a0], poli: (pa, pb) => [Pab(0, pa), Pab(0, pb), Pab(a0, pb), Pab(a0, pa)], fin: true },
      { lado: ladoDe.a1, p0: 0, p1: 1, Lf: Ls[ladoDe.a1], poli: (pa, pb) => [Pab(1, pa), Pab(1, pb), Pab(1 - a1, pb), Pab(1 - a1, pa)], fin: true },
      { lado: ladoDe.b0, p0: a0, p1: 1 - a1, Lf: Ls[ladoDe.b0], poli: (pa, pb) => [Pab(pa, 0), Pab(pb, 0), Pab(pb, bm), Pab(pa, bm)], fondo: true },
      { lado: ladoDe.b1, p0: a0, p1: 1 - a1, Lf: Ls[ladoDe.b1], poli: (pa, pb) => [Pab(pa, 1), Pab(pb, 1), Pab(pb, bm), Pab(pa, bm)], fondo: false },
    ];
    zonasL.forEach((Z, zi) => {
      const trozos = dividir(Z.p0, Z.p1, Z.Lf, ANCHO_LOTE[zona], ck(k, l) * 4 + zi, res && res.lado === Z.lado ? res : null);
      for (const t of trozos) {
        const poly = Z.poli(t.pa, t.pb);
        const [F0, F1, B1, B0] = poly, Fm = mul(add(F0, F1), 0.5), u = uni(sub(F1, F0));
        let f = [-u[1], u[0]]; if (dot(f, sub(Fm, centroide(poly))) < 0) f = mul(f, -1);
        const ancho = lon(sub(F1, F0)), fondo = Math.min(dot(sub(F0, B0), f), dot(sub(F1, B1), f));
        const esq = Z.fin ? (t.pa <= 1e-6 ? "A" : t.pb >= 1 - 1e-6 ? "B" : null) : null;
        const inf = info[Z.lado], frentePlaza = inf.clase === "principal" && (inf.i === 0 || inf.i === 1) && Math.abs(k - (inf.eje === "x" ? inf.i - 0.5 : 0)) < 1.6 && Math.abs(l - (inf.eje === "z" ? inf.i - 0.5 : 0)) < 1.6
          && (inf.eje === "x" ? (l === 0) : (k === 0));
        const L = { poligono: poly, F: Fm, f, u, ancho, fondo, cx: centroide(poly)[0], cz: centroide(poly)[1], zona, manzana: mzn, ladoManzana: Z.lado, esq, conAcera: zona < 2,
          calle: inf, frentePlaza, r: lon(Fm), dib: { A: !(Z.fin === undefined && t.pa <= Z.p0 + 1e-6), B: !(Z.fin === undefined && t.pb >= Z.p1 - 1e-6), fondo: Z.fin || Z.fondo }, k: lotes.length };
        if (!Z.fin) { L.dib.A = t.pa > Z.p0 + 1e-6; L.dib.B = t.pb < Z.p1 - 1e-6; }
        if (t.reserva) { L.tipo = res.tipo; L.reserva = res; }
        else if (zona === 0 || (tamano === "caserio" && frentePlaza)) L.tipo = "fachada";
        else if (zona === 1) L.tipo = "parcela";
        else { const q = h(L.k, 240); L.tipo = q < 0.6 ? "parcela" : q < 0.85 ? "huerto" : "sitio"; }
        if (L.tipo === "fachada" && (ancho < 5.5 || fondo < 11)) L.tipo = zona === 0 ? "sitio" : L.tipo;
        if (L.tipo === "parcela" && fondo < 18) L.tipo = "sitio";
        lotes.push(L); mzn.lotes.push(L);
      }
    });
  }
  // demasiadas casas en las manzanas de borde → huertos (desde afuera hacia adentro)
  {
    const enM = lotes.filter((L) => L.tipo === "fachada" || L.tipo === "parcela"), sobra = enM.length - Math.round(objetivo * TM.enManzanas * 1.08);
    if (sobra > 0) enM.filter((L) => L.zona === 2 || (L.zona === 1 && tamano === "caserio")).sort((a, b) => b.r - a.r).slice(0, sobra).forEach((L, i) => { L.tipo = i % 3 ? "huerto" : "sitio"; });
  }

  // ---------------------------------------------------------------- calles de la red (cadenas por línea) y caminos rurales
  const calles = [];
  const aristaActiva = (eje, i, j) => (eje === "x" ? esActiva(i - 1, j) || esActiva(i, j) : esActiva(j, i - 1) || esActiva(j, i));
  // celdas a ambos lados de una arista: eje x (línea x i, tramo j..j+1): (i-1, j) y (i, j); eje z (línea z i, tramo j): (j, i-1) y (j, i)
  const celdasArista = (eje, i, j) => (eje === "x" ? [[i - 1, j], [i, j]] : [[j, i - 1], [j, i]]);
  const tramos = [];                      // {eje, i, j0, j1}
  for (const eje of ["x", "z"]) for (let i = -NG; i <= NG + 1; i++) {
    let j0 = null;
    for (let j = -NG - 1; j <= NG + 1; j++) {
      const a = j <= NG && aristaActiva(eje, i, j);
      if (a && j0 === null) j0 = j;
      if (!a && j0 !== null) { tramos.push({ eje, i, j0, j1: j - 1 }); j0 = null; }
    }
  }
  const nodoDe = (eje, i, j) => (eje === "x" ? N(i, j) : N(j, i));
  const datosCelda = (k, l) => { const c = activas.get(ck(k, l)); if (!c) return null; if (c.plaza) return { plaza: true }; return manzanas.find((m) => m.k === k && m.l === l) || null; };
  function densificar(nodos) { const pts = [nodos[0]]; for (let i = 1; i < nodos.length; i++) { const a = nodos[i - 1], b = nodos[i], n = Math.max(1, Math.round(lon(sub(b, a)) / 1.5)); for (let q = 1; q <= n; q++) pts.push(add(a, mul(sub(b, a), q / n))); } return pts; }
  function nuevaCalle(pts, clase, info) {
    const n = pts.length, s = [0], Tg = [], Nn = [];
    for (let i = 1; i < n; i++) s.push(s[i - 1] + lon(sub(pts[i], pts[i - 1])));
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], t = uni(sub(b, a)); Tg.push(t); Nn.push([-t[1], t[0]]); }
    const c = Object.assign({ id: calles.length, clase, pts, s, Tg, Nn, largo: s[n - 1], w: CLS[clase].w, ac: CLS[clase].ac, segs: [], sGrid: s[n - 1],
      inicioAcera: { 1: s[n - 1], "-1": s[n - 1] }, gaps: { 1: [], "-1": [] }, sU: 0, sP: s[n - 1], nodosS: [] }, info);
    calles.push(c); return c;
  }
  function muestra(c, s) {
    s = clamp(s, 0, c.largo);
    let lo = 0, hi = c.s.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c.s[m] <= s) lo = m; else hi = m; }
    const u = c.s[hi] > c.s[lo] ? (s - c.s[lo]) / (c.s[hi] - c.s[lo]) : 0;
    const p = [c.pts[lo][0] + (c.pts[hi][0] - c.pts[lo][0]) * u, c.pts[lo][1] + (c.pts[hi][1] - c.pts[lo][1]) * u];
    let tx = c.Tg[lo][0] + (c.Tg[hi][0] - c.Tg[lo][0]) * u, tz = c.Tg[lo][1] + (c.Tg[hi][1] - c.Tg[lo][1]) * u; const L = Math.hypot(tx, tz) || 1; tx /= L; tz /= L;
    return { p, t: [tx, tz], n: [-tz, tx] };
  }
  const lineaPrincipal = tramos.find((t) => t.eje === "z" && t.i === 1);
  const Pm = [0, zs[1]];
  {
    const tP = lineaPrincipal;
    const oeste = [{ p: Pm, eje: "z", i: 1, j: null, jSeg: 0 }]; for (let k = 0; k >= tP.j0; k--) oeste.push({ p: N(k, 1), eje: "z", i: 1, j: k, jSeg: k - 1 });
    const este = [{ p: Pm, eje: "z", i: 1, j: null, jSeg: 0 }]; for (let k = 1; k <= tP.j1 + 1; k++) este.push({ p: N(k, 1), eje: "z", i: 1, j: k, jSeg: k });
    // tramo j del segmento: hacia el oeste el segmento entre nodos k y k-1 es la arista k-1; hacia el este, k-1→k es k-1
    oeste.forEach((x, q) => { x.jSeg = q === 0 ? 0 : x.j - 1; }); este.forEach((x, q) => { x.jSeg = q === 0 ? 0 : x.j; });
    calleDeNodosSeg(oeste, "principal", { nombre: "principal_oeste", principal: true });
    calleDeNodosSeg(este, "principal", { nombre: "principal_este", principal: true });
  }
  function calleDeNodosSeg(lista, clase, info) {   // como calleDeNodos, con la arista de cada segmento explícita (jSeg del nodo inicial)
    const pts = densificar(lista.map((x) => x.p)), c = nuevaCalle(pts, clase, info);
    let s = 0;
    for (let q = 0; q < lista.length - 1; q++) {
      const A = lista[q], Bn = lista[q + 1], L = lon(sub(Bn.p, A.p)), t = uni(sub(Bn.p, A.p)), n = [-t[1], t[0]];
      const cel = celdasArista(A.eje, A.i, A.jSeg), lados = {};
      for (const [kk, ll] of cel) { const d = datosCelda(kk, ll); if (!d) continue; const cc = d.plaza ? [0, 0] : centroide(d.C); lados[dot(sub(cc, mul(add(A.p, Bn.p), 0.5)), n) > 0 ? 1 : -1] = d; }
      const wCruz = (nd) => (nd.j === null ? 0 : CLS[A.eje === "x" ? claseZ(nd.j) : claseX(nd.j)].w);
      c.segs.push({ s0: s, s1: s + L, lados, wA: wCruz(A), wB: wCruz(Bn), nodoA: A.j !== null, nodoB: Bn.j !== null });
      if (A.j !== null) c.nodosS.push(s); if (q === lista.length - 2 && Bn.j !== null) c.nodosS.push(s + L);
      s += L;
    }
    c.sGrid = c.largo;
    return c;
  }
  for (const t of tramos) {
    if (t === lineaPrincipal) continue;
    const lista = []; for (let j = t.j0; j <= t.j1 + 1; j++) lista.push({ p: nodoDe(t.eje, t.i, j), eje: t.eje, i: t.i, j, jSeg: j });
    calleDeNodosSeg(lista, t.eje === "x" ? claseX(t.i) : claseZ(t.i), { nombre: "calle_" + calles.length, linea: t });
  }
  // aceras de cada calle de la red (para farolas, autos, peatones): tramos frente a manzanas con vereda
  for (const c of calles) {
    for (const lado of [1, -1]) {
      const iv = [];
      for (const sg of c.segs) { const d = sg.lados[lado]; if (!d || d.plaza || d.zona === 2) continue; const mA = sg.nodoA ? sg.wA + 4.2 : 0, mB = sg.nodoB ? sg.wB + 4.2 : 0; if (sg.s1 - mB > sg.s0 + mA + 1) iv.push([sg.s0 + mA, sg.s1 - mB]); }
      c.inicioAcera[lado] = iv.length ? iv[0][0] : c.largo;
      const gaps = []; let cur = 0; for (const [a, b] of iv) { if (a > cur) gaps.push([cur, a]); cur = b; } gaps.push([cur, 1e9]);
      c.gaps[lado] = gaps; c.sU = Math.max(c.sU, iv.length ? iv[iv.length - 1][1] : 0);
    }
    c.sP = c.sGrid;
  }

  // ---------------------------------------------------------------- caminos: acceso (principal) y rurales
  const Rcamino = Rlim - 4;
  function trazar(p0, d0, largo, k, recto, quieto) {
    const r = K.aleatorio(sem * 977 + k * 31);
    let th = Math.atan2(d0[1], d0[0]), x = p0[0], z = p0[1], dth = 0;
    const ctrl = [[x, z]];
    for (let L = 0; L < largo - 0.01; L += 10) {
      const paso = Math.min(10, largo - L);
      if (L >= recto) {
        const u = clamp((Math.hypot(x, z) - TM.R1) / (TM.R3 - TM.R1), 0, 1);
        dth = dth * 0.55 + (r() - 0.5) * 2 * (1 + 6 * u) * G * (quieto ? 0.5 : 1);
        const thr = Math.atan2(z, x), dif = Math.atan2(Math.sin(thr - th), Math.cos(thr - th));
        th += dth + clamp(dif, -0.7, 0.7) * 0.08;
      }
      x += Math.cos(th) * paso; z += Math.sin(th) * paso; ctrl.push([x, z]);
    }
    const curva = new THREE.CatmullRomCurve3(ctrl.map((p) => V3(p[0], 0, p[1])), false, "centripetal");
    return curva.getSpacedPoints(Math.max(2, Math.round(largo / 1.5))).map((v) => [v.x, v.z]);
  }
  const recortar = (pts, R) => { const i = pts.findIndex((p) => lon(p) > R); return i < 0 ? pts : pts.slice(0, Math.max(2, i)); };
  function extender(c, pts, desde) {          // añade puntos rurales a una calle y rehace s/Tg/Nn
    c.pts = c.pts.concat(pts.slice(1)); const n = c.pts.length; c.s = [0]; c.Tg = []; c.Nn = [];
    for (let i = 1; i < n; i++) c.s.push(c.s[i - 1] + lon(sub(c.pts[i], c.pts[i - 1])));
    for (let i = 0; i < n; i++) { const a = c.pts[Math.max(0, i - 1)], b = c.pts[Math.min(n - 1, i + 1)], t = uni(sub(b, a)); c.Tg.push(t); c.Nn.push([-t[1], t[0]]); }
    c.largo = c.s[n - 1]; void desde;
  }
  // red marcada en la ocupación: calzadas (con margen), aceras y lotes de manzana
  const marcarCinta = (c, a, b, ancho, cod) => { for (let s = a; s <= b; s += 0.7) { const m = muestra(c, s); for (let o = -ancho; o <= ancho; o += 0.7) { const k = celdaO(m.p[0] + m.n[0] * o, m.p[1] + m.n[1] * o); if (k >= 0 && ocu[k] !== OC.edif) ocu[k] = cod; } } };
  for (const m of manzanas) for (const L of m.lotes) marcarPoli(L.poligono, OC.lote);
  for (const m of manzanas) if (m.bord) marcarPoli(m.bord, OC.acera, (v) => v === OC.libre);
  marcarPoli([[-W2, -W2], [W2, -W2], [W2, W2], [-W2, W2]], OC.edif);
  for (const c of calles) marcarCinta(c, 0, c.largo, c.w + 0.4, OC.calle);
  const nPrincipales = 2;
  const salidas = [];
  for (const c of calles.slice(0, 2)) {           // la principal sigue como camino de acceso hasta el borde
    const ult = c.pts[c.pts.length - 1], pen = c.pts[c.pts.length - 4] || c.pts[0], d = uni(sub(ult, pen));
    const pts = recortar(trazar(ult, d, Rcamino - lon(ult) + 4, c.id + 1, 30, true), Rcamino);
    extender(c, pts);
    let sSal = c.largo; for (let i = 0; i < c.pts.length; i++) if (c.s[i] > c.sGrid && lon(c.pts[i]) > TM.R3 + 15) { sSal = c.s[i]; break; }
    c.sP = Math.min(sSal, c.largo); c.sSalida = c.sP;
    marcarCinta(c, c.sGrid, c.largo, c.w + 1.3, OC.calle);
  }
  // caminos rurales: nacen de extremos de calles de la red, hacia afuera
  const extremos = [];
  for (const c of calles.slice(nPrincipales)) for (const fin of [0, 1]) {
    const p = fin ? c.pts[c.pts.length - 1] : c.pts[0], q = fin ? c.pts[c.pts.length - 4] : c.pts[3];
    if (!q) continue; const d = uni(sub(p, q)); if (dot(d, uni(p)) < 0.35) continue;
    extremos.push({ p, d, ang: Math.atan2(p[1], p[0]), c });
  }
  const angPrin = calles.slice(0, 2).map((c) => Math.atan2(c.pts[c.pts.length - 1][1], c.pts[c.pts.length - 1][0]));
  const dAng = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  extremos.sort((a, b) => h(Math.round(a.ang * 100), 250) - h(Math.round(b.ang * 100), 250));
  const caminos = [];
  for (const e of extremos) {
    if (caminos.length >= TM.caminos) break;
    if (angPrin.concat(caminos.map((c) => c.ang)).some((a) => dAng(a, e.ang) < 0.75)) continue;
    const llega = h(caminos.length, 251) < 0.5;
    const largo = llega ? Rcamino - lon(e.p) : Math.min(Rcamino - lon(e.p), TM.R3 * (0.75 + 0.35 * h(caminos.length, 252)) - lon(e.p) * 0.3);
    if (largo < 50) continue;
    let pts = recortar(trazar(e.p, e.d, largo, 40 + caminos.length * 7, 18), Rcamino), corte = pts.length;
    for (let i = 14; i < pts.length; i++) { const v = ocAt(pts[i][0], pts[i][1]); if (v !== OC.libre) { corte = i - 8; break; } }
    if (corte * 1.5 < 50) continue;
    pts = pts.slice(0, corte);
    const c = nuevaCalle(pts, "camino", { nombre: "camino_" + caminos.length, nace: e.c.id, llega: llega && corte === pts.length });
    c.sGrid = 0; c.sP = 0; c.ang = e.ang;
    if (c.llega) { let sSal = c.largo; for (let i = 0; i < c.pts.length; i++) if (lon(c.pts[i]) > TM.R3 + 15) { sSal = c.s[i]; break; } c.sSalida = sSal; }
    marcarCinta(c, 3, c.largo, c.w + 1.3, OC.calle);
    caminos.push(c);
  }

  // ---------------------------------------------------------------- lotes rurales a lo largo de los caminos
  const casasManzana = lotes.filter((L) => L.tipo === "fachada" || L.tipo === "parcela").length;
  let casasRurales = Math.max(tamano === "caserio" ? 4 : 3, objetivo - casasManzana);
  const rurales = [];
  if (op.estacion_tren && tamano !== "caserio") reservas.set("estacion", { ancho: 66, fondo: 24, tipo: "estacion" });
  function lotesCamino(c, a, b, esCamino) {
    for (const lado of [1, -1]) {
      let s = a + 2 + h(c.id * 7 + (lado > 0 ? 1 : 0), 260) * 6, k = 0;
      while (s < b - 8) {
        const m0 = muestra(c, s), r = lon(m0.p), q = h(c.id * 1009 + k * 2 + (lado > 0 ? 0 : 1), 261);
        const pLote = clamp(1.5 - r / (TM.R3 * 1.1), 0.15, 0.97) * (esCamino ? 0.9 : 1);
        if (q > pLote) { s += 10 + h(k, 262) * 22; k++; continue; }
        let tipo, ancho, fondo;
        const qt = h(c.id * 31 + k, 263);
        if (reservas.has("estacion") && !esCamino && c.id === 1 && r > TM.R2 * 0.7) { tipo = "estacion"; ancho = 66; fondo = 24; }
        else if (casasRurales > 0 && qt < 0.78 - Math.max(0, r - TM.R2) / TM.R3 * 0.35) { tipo = "parcela"; ancho = 18 + h(k, 264) * 10; fondo = 30 + h(k, 265) * 12; }
        else if (qt < 0.7) { tipo = "huerto"; ancho = 16 + h(k, 266) * 14; fondo = 20 + h(k, 267) * 14; }
        else if (esCamino && r > TM.R2 && qt < 0.85) { tipo = "granja"; ancho = 34 + h(k, 268) * 14; fondo = 38 + h(k, 269) * 12; }
        else { tipo = "potrero"; ancho = 26 + h(k, 270) * 20; fondo = 34 + h(k, 271) * 22; }
        if (s + ancho > b - 4) { s += 6; k++; continue; }
        const off = c.w + (esCamino ? 1.6 : 2.0);
        const pt = (ss, d) => { const m = muestra(c, ss); return add(m.p, mul(m.n, lado * (off + d))); };
        let hecho = false;
        for (const fz of [1, 0.65]) {
          const fo = fondo * fz, poly = [pt(s, 0), pt(s + ancho, 0), pt(s + ancho, fo), pt(s, fo)];
          if (!esConvexo(poly) || lon(sub(poly[2], poly[3])) < ancho * 0.45) continue;
          if (poly.some((p) => lon(p) > Rlim - 8)) continue;
          if (!libreDe(poly, [OC.libre])) continue;
          const [F0, F1, B1, B0] = poly, Fm = mul(add(F0, F1), 0.5), u = uni(sub(F1, F0)); let f = [-u[1], u[0]]; if (dot(f, sub(Fm, centroide(poly))) < 0) f = mul(f, -1);
          const L = { poligono: poly, F: Fm, f, u, ancho: lon(sub(F1, F0)), fondo: Math.min(dot(sub(F0, B0), f), dot(sub(F1, B1), f)), cx: centroide(poly)[0], cz: centroide(poly)[1], zona: 2, rural: true,
            tipo, conAcera: false, r: lon(Fm), esq: null, calleRural: c, dib: { A: true, B: true, fondo: true }, k: lotes.length + rurales.length };
          if (tipo === "estacion") { reservas.delete("estacion"); L.reserva = { tipo: "estacion" }; }
          if (tipo === "parcela") casasRurales--;
          marcarPoli(poly, OC.lote); rurales.push(L); hecho = true; break;
        }
        s += hecho ? ancho + (h(k, 272) < 0.6 ? 0 : 8 + h(k, 273) * 25) : 8;
        k++;
      }
    }
  }
  for (const c of calles.slice(0, 2)) lotesCamino(c, c.sGrid + 6, (c.sSalida || c.largo) - 6, false);
  for (const c of caminos) lotesCamino(c, 10, c.largo - (c.llega ? 30 : 4), true);
  // un camino que no llega al borde termina en una granja (fondo de saco)
  for (const c of caminos) if (!c.llega && !rurales.some((L) => L.calleRural === c && L.tipo === "granja")) {
    const L = rurales.filter((x) => x.calleRural === c).sort((a, b) => b.r - a.r)[0];
    if (L && L.ancho > 24) L.tipo = "granja";
  }
  lotes.push(...rurales);
  // los lotes rurales que quedaron sin casa tras cumplir la cuota → huertos o potreros

  // ================================================================ comprobación del trazado (por código)
  function comprobar() {
    const err = [], CEL = 3, idx = new Map(), kk = (x, z) => Math.floor(x / CEL) + "," + Math.floor(z / CEL);
    calles.forEach((c, id) => c.pts.forEach((p, i) => { const q = kk(p[0], p[1]); (idx.get(q) || idx.set(q, []).get(q)).push(id, i); }));
    const vecinos = function* (x, z, rad) { const n = Math.ceil(rad / CEL); const i0 = Math.floor(x / CEL), j0 = Math.floor(z / CEL);
      for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) { const L = idx.get(i + "," + j); if (L) for (let q = 0; q < L.length; q += 2) yield [L[q], L[q + 1]]; } };
    // 1. red conexa: dos calles se unen si comparten un punto (nodo de la red o arranque de un camino)
    const uf = calles.map((_, i) => i), raiz = (i) => (uf[i] === i ? i : (uf[i] = raiz(uf[i])));
    calles.forEach((c, id) => { for (const p of c.pts) for (const [id2, i2] of vecinos(p[0], p[1], 1)) { if (id2 === id) continue; const q = calles[id2].pts[i2]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.6) uf[raiz(id)] = raiz(id2); } });
    const comps = new Set(calles.map((_, i) => raiz(i)));
    if (comps.size > 1) err.push(`red de calles partida en ${comps.size} trozos (${calles.filter((_, i) => raiz(i) !== raiz(0)).map((c) => c.nombre).join(", ")} sueltas)`);
    // 2. cada lote con frente a una calle (frente a ≤ 7,5 m de un eje, mirando hacia él)
    let sinFrente = 0;
    for (const L of lotes) {
      let mejor = Infinity, dirOk = false;
      for (const [id, i] of vecinos(L.F[0], L.F[1], 9)) { const p = calles[id].pts[i], d = Math.hypot(p[0] - L.F[0], p[1] - L.F[1]); if (d < mejor) { mejor = d; dirOk = dot(L.f, sub(p, L.F)) > 0; } }
      if (mejor > 7.5 || !dirOk) { sinFrente++; if (sinFrente <= 3) err.push(`lote ${L.k} (${L.tipo}) sin frente a calle (eje a ${mejor.toFixed(1)} m)`); }
    }
    // 3. sin solapes entre lotes (área común > 0,5 m²)
    const bb = lotes.map((L) => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of L.poligono) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } return [x0, x1, z0, z1]; });
    let solapes = 0, noConvexos = 0;
    for (let a = 0; a < lotes.length; a++) {
      if (!esConvexo(lotes[a].poligono)) noConvexos++;
      for (let b = a + 1; b < lotes.length; b++) {
        const A = bb[a], Bb = bb[b]; if (A[1] < Bb[0] || Bb[1] < A[0] || A[3] < Bb[2] || Bb[3] < A[2]) continue;
        const I = recorteConvexo(lotes[a].poligono, lotes[b].poligono);
        if (I.length >= 3 && Math.abs(areaP(I)) > 0.5) { solapes++; if (solapes <= 3) err.push(`lotes ${a} y ${b} se solapan ${Math.abs(areaP(I)).toFixed(1)} m²`); }
      }
    }
    if (noConvexos) err.push(`${noConvexos} lotes no convexos`);
    // 4. ningún lote invade una calzada
    let invasiones = 0;
    const idxL = new Map(); lotes.forEach((L, i) => { for (let x = Math.floor(bb[i][0] / 10); x <= Math.floor(bb[i][1] / 10); x++) for (let z = Math.floor(bb[i][2] / 10); z <= Math.floor(bb[i][3] / 10); z++) { const q = x + "," + z; (idxL.get(q) || idxL.set(q, []).get(q)).push(i); } });
    for (const c of calles) for (let i = 0; i < c.pts.length; i += 2) {
      const p = c.pts[i], cand = idxL.get(Math.floor(p[0] / 10) + "," + Math.floor(p[1] / 10)) || [];
      for (const li of cand) if (distPoli(lotes[li].poligono, p) < c.w - 0.05) { invasiones++; if (invasiones <= 3) err.push(`el lote ${li} invade la calzada de ${c.nombre}`); break; }
    }
    // 5. caminos rurales: nacen de la red
    for (const c of caminos) { const p = c.pts[0]; let ok = false; for (const [id, i] of vecinos(p[0], p[1], 1)) if (id !== c.id && Math.hypot(calles[id].pts[i][0] - p[0], calles[id].pts[i][1] - p[1]) < 0.6) ok = true; if (!ok) err.push(`${c.nombre} no nace de otra calle`); }
    const r = { ok: !err.length, errores: err.slice(0, 10), componentes: comps.size, lotes: lotes.length, calles: calles.length, sinFrente, solapes, invasiones, noConvexos, manzanas: manzanas.length };
    if (!r.ok) console.warn(`[pueblo] trazado incoherente (semilla ${sem}, ${tamano}): ${err.slice(0, 4).join("; ")}`);
    return r;
  }
  const comprobacion = comprobar();
  const aM = (q) => { g.updateMatrixWorld(true); const v = V3(q[0], 0, q[1]).applyMatrix4(g.matrixWorld); return [v.x, v.z]; };
  const tipoDiag = (L) => (L.reserva ? "civico" : L.tipo);
  const trazado = () => ({ lotes: [{ poligono: [[-W2, -W2], [W2, -W2], [W2, W2], [-W2, W2]].map(aM), tipo: "plaza", zona: 0, frente: aM([0, 0]) }].concat(lotes.map((L) => ({ poligono: L.poligono.map(aM), tipo: tipoDiag(L), zona: L.zona, frente: aM(L.F) }))),
    calles: calles.map((c) => ({ puntos: c.pts.map(aM), clase: c.clase, nombre: c.nombre })) });
  if (op._soloTrazado) return { grupo: g, comprobacion, trazado: trazado(), medidas: { radio: TM.R3, casas: lotes.filter((L) => L.tipo === "fachada" || L.tipo === "parcela").length } };

  // ================================================================ asentar en el relieve: aplanar el centro (y abrir claro en el bioma)
  let rPlano = 0; for (const m of manzanas) if (m.zona < 2) for (const p of m.C) rPlano = Math.max(rPlano, lon(p));
  rPlano = Math.max(rPlano, W2 + 20) + 8;
  const aplanarOp = { centro: [0, 0], radio: rPlano, nivel: null, borde: Math.max(30, TM.R3 * 0.25) };
  if (bio) {
    if (bio.aplanar) bio.aplanar(aplanarOp);
    let rC = 0; for (const L of lotes) rC = Math.max(rC, L.r + 25);
    if (bio.claro) bio.claro({ centro: [0, 0], radio: Math.min(rC, Rlim - 10) });
  } else if (ter && ter.aplanar) ter.aplanar(aplanarOp);
  const nivel = H(0, 0);
  const Y = (x, z, dy) => H(x, z) + dy;

  // ================================================================ plaza (origen) e iglesia
  const plazaG = B.crear("plaza", Object.assign({}, ctx, { ancho: TM.plaza, calles: false, centro: op.centro || (trad ? "fuente" : "monumento"),
    pavimento: "losas", especie: calido ? "palmera" : "frondoso", estacion, semilla: sem, viento: vientoIni, nivel: op.farolas || 0 }));
  plazaG.position.y = nivel; g.add(plazaG);
  const plaza = plazaG.api;
  let iglesia = null;
  const edificios = {};
  function colocarEdificio(gq, L) {
    const md = gq.api.medidas, hu = md.huella, gir = giroDe(L.f), xL = [Math.cos(gir), -Math.sin(gir)], cxh = (hu.xMin + hu.xMax) / 2;
    const p = sub(sub(L.F, mul(L.f, md.frente)), mul(xL, cxh));
    gq.position.set(p[0], H(L.F[0], L.F[1]), p[1]); gq.rotation.y = gir; g.add(gq);
    const czh = (hu.zMin + hu.zMax) / 2, c = add(add(p, mul(xL, cxh)), mul(L.f, czh));
    marcarPoli(rectMundo(add(c, mul(L.f, (hu.zMax - hu.zMin) / 2)), L.u, L.f, -(hu.xMax - hu.xMin) / 2, (hu.xMax - hu.xMin) / 2, 0, hu.zMax - hu.zMin), OC.edif);
    L.casaFondo = md.frente - hu.zMin + 0.3;
    return gq.api;
  }
  for (const L of lotes) if (L.reserva) {
    const t = L.reserva.tipo;
    if (t === "iglesia") iglesia = colocarEdificio(igG, L);
    else if (t === "estacion") edificios.estacion = colocarEdificio(B.crear("edificio_pueblo", Object.assign({}, ctx, { variante: "estacion", semilla: sem + 8, largoVia: 70 })), L);
    else edificios[t] = colocarEdificio(L.reserva.gq, L);
  }

  // ================================================================ geometría de calles: calzadas, cruces, esquinas, aceras
  const qc = capa("calz", trad ? 1.6 : 8), up = V3(0, 1, 0);
  const P3 = (p, dy) => V3(p[0], Y(p[0], p[1], dy), p[1]);
  function abanico(Q, c, arco, dy) { for (let i = 0; i < arco.length - 1; i++) Q.tri(P3(c, dy), P3(arco[i], dy), P3(arco[i + 1], dy), up); }
  function losa(Q, a, b, w, dy) {          // franja de a a b de semiancho w, subdividida
    const L = lon(sub(b, a)), t = uni(sub(b, a)), n = [-t[1], t[0]], k = Math.max(1, Math.ceil(L / 4));
    for (let i = 0; i < k; i++) { const p = add(a, mul(t, L * i / k)), q = add(a, mul(t, L * (i + 1) / k)); Q.quad(P3(add(p, mul(n, w)), dy), P3(add(q, mul(n, w)), dy), P3(sub(q, mul(n, w)), dy), P3(sub(p, mul(n, w)), dy), up); }
  }
  const nodosInc = new Map();
  for (const t of tramos) for (let j = t.j0; j <= t.j1; j++) {
    const a = nodoDe(t.eje, t.i, j), b = nodoDe(t.eje, t.i, j + 1), w = CLS[t.eje === "x" ? claseX(t.i) : claseZ(t.i)].w;
    losa(qc, a, b, w, YC);
    for (const [p, q] of [[a, b], [b, a]]) { const kN = p[0].toFixed(2) + "," + p[1].toFixed(2); (nodosInc.get(kN) || nodosInc.set(kN, { p, ds: [] }).get(kN)).ds.push({ d: uni(sub(q, p)), w }); }
  }
  for (const { p, ds } of nodosInc.values()) {          // cruce: envolvente convexa de los extremos de las franjas
    const pts = []; for (const { d, w } of ds) { const n = [-d[1], d[0]]; pts.push(add(p, mul(n, w)), sub(p, mul(n, w))); }
    const c = p; pts.sort((a, b) => Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0]));
    for (let i = 0; i < pts.length; i++) qc.tri(P3(c, YC), P3(pts[i], YC), P3(pts[(i + 1) % pts.length], YC), up);
  }
  const top = capa("acera", 2), bor = capa("bord", 1);
  function cara(Q, a, b, y0, y1, nd) { Q.quad(V3(a[0], Y(a[0], a[1], y0), a[1]), V3(b[0], Y(b[0], b[1], y0), b[1]), V3(b[0], Y(b[0], b[1], y1), b[1]), V3(a[0], Y(a[0], a[1], y1), a[1]), V3(nd[0], 0, nd[1])); }
  for (const m of manzanas) {
    if (!m.curva) continue;
    for (const e of m.curva) abanico(qc, e.esquina, e.arco, YC);
    const ext = [].concat(...m.curva.map((e) => e.arco)), cen = centroide(m.P);
    const c2 = ext.map((p) => new THREE.Vector2(p[0], p[1])), hh = m.P.map((p) => new THREE.Vector2(p[0], p[1])), todos = c2.concat(hh);
    for (const t of THREE.ShapeUtils.triangulateShape(c2, [hh])) top.tri(...t.map((i) => P3([todos[i].x, todos[i].y], AA)), up);
    for (let i = 0; i < ext.length; i++) { const a = ext[i], b = ext[(i + 1) % ext.length], mid = mul(add(a, b), 0.5); cara(bor, a, b, YC - 0.01, AA, uni(sub(mid, cen))); }
    for (let i = 0; i < 4; i++) { const a = m.P[i], b = m.P[(i + 1) % 4], mid = mul(add(a, b), 0.5); cara(bor, a, b, -0.03, AA, uni(sub(cen, mid))); }
  }
  {                                                       // esquinas de la plaza (su explanada tiene radio 2,2)
    const rq = 2.2;
    for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
      const cc = [sx * (W2 - rq), sz * (W2 - rq)], arco = [];
      for (let k = 0; k <= 6; k++) { const a = (a0 + 90 * k / 6) * G; arco.push([cc[0] + rq * Math.cos(a), cc[1] + rq * Math.sin(a)]); }
      abanico(qc, [sx * W2, sz * W2], arco, YC);
    }
  }
  function cinta(Q, c, a, b, o0, o1, dy) {
    const ss = [a]; for (const s of c.s) if (s > a + 0.05 && s < b - 0.05) ss.push(s); ss.push(b);
    for (let i = 0; i < ss.length - 1; i++) {
      const m0 = muestra(c, ss[i]), m1 = muestra(c, ss[i + 1]);
      const P = (m, o) => P3(add(m.p, mul(m.n, o)), dy);
      Q.quad(P(m0, o0), P(m0, o1), P(m1, o1), P(m1, o0), up);
    }
  }
  // acceso pavimentado hasta la salida; desde ahí, tierra que se desvanece (prolongación)
  const camino = { P: [], N: [], UV: [], C: [], I: [] }, prolong = { P: [], N: [], UV: [], C: [], I: [] };
  function tierra(buf, c, a, b, ancho, ancho1, desvanecer) {
    const ss = []; for (let s = a; s < b; s += 2.5) ss.push(s); ss.push(b);
    const base = buf.P.length / 3, fin = Math.min(45, (b - a) * 0.4);
    ss.forEach((s, i) => {
      const u = (s - a) / Math.max(1, b - a), m = muestra(c, s), w2 = (ancho + (ancho1 - ancho) * u) * (1 + 0.08 * Math.sin(s * 0.11 + c.id));
      const al = clamp((s - a) / 8, 0, 1) * (desvanecer ? clamp((b - s) / fin, 0, 1) : 1);
      for (const sg of [-1, 1]) { const p = add(m.p, mul(m.n, sg * w2)); buf.P.push(p[0], Y(p[0], p[1], 0.03), p[1]); buf.N.push(0, 1, 0); buf.UV.push(sg < 0 ? 0 : 1, s / 6); buf.C.push(1, 1, 1, al); }
      if (i > 0) { const q = base + 2 * i; buf.I.push(q - 2, q, q - 1, q - 1, q, q + 1); }
    });
  }
  const prolongar = op.prolongar !== false;
  for (const c of calles.slice(0, 2)) {
    cinta(qc, c, c.sGrid, c.sP, -c.w, c.w, YC);
    if (prolongar && c.sP < c.largo - 10) tierra(prolong, c, c.sP - 6, c.largo, c.w * 0.95, 1.3, true);
  }
  for (const c of caminos) {
    const fin = !prolongar && c.sSalida ? c.sSalida : c.largo;
    tierra(c.sSalida && prolongar ? camino : camino, c, c.w + 0.5, fin, 2.2, c.llega ? 1.5 : 1.7, prolongar || !c.llega);
  }
  if (!trad) { const li = capa("linea", 1); for (const c of calles.slice(0, 2)) for (let s = 4; s < c.sP - 4; s += 9) { if (c.nodosS.some((sn) => Math.abs(sn - s) < 9) && s < c.sGrid) continue; cinta(li, c, s, s + 4, -0.07, 0.07, YC + 0.004); } }

  // ================================================================ casas, parcelas y granjas
  const foco = op.foco || [0, W2 * 0.4], rFoco = op.radioFoco || 45;
  const lotesCasa = lotes.filter((L) => L.tipo === "fachada" || L.tipo === "parcela" || L.tipo === "granja").sort((a, b) => a.r - b.r);
  const porFoco = lotesCasa.map((L, i) => [i, Math.hypot(L.F[0] - foco[0], L.F[1] - foco[1])]).sort((a, b) => a[1] - b[1]);
  const vivas = new Set(Array.isArray(op.vivas) ? op.vivas : porFoco.slice(0, op.vivas === undefined || op.vivas === null ? 6 : op.vivas).map((x) => x[0]));
  const casas = [], porFundir = [];
  const muroN = (T.paleta.muro || [1, 2, 3, 4, 5, 6, 7]).length, techoN = (T.paleta.techo || [1, 2, 3, 4, 5]).length;
  const minH = (P) => Math.min(...P.map((p) => H(p[0], p[1]))), maxH = (P) => Math.max(...P.map((p) => H(p[0], p[1])));
  const local = (L, p) => { const d = sub(p, L.F); return [dot(d, L.u), dot(d, mul(L.f, -1))]; };
  function inscrito(L, Fd) {               // franja [x0, x1] (a lo largo del frente) libre hasta la profundidad Fd
    const [F0, F1, B1, B0] = L.poligono, a0 = local(L, F0), b0 = local(L, B0), a1 = local(L, F1), b1 = local(L, B1);
    const xA = (z) => a0[0] + (b0[0] - a0[0]) * clamp((z - a0[1]) / ((b0[1] - a0[1]) || 1), 0, 1), xB = (z) => a1[0] + (b1[0] - a1[0]) * clamp((z - a1[1]) / ((b1[1] - a1[1]) || 1), 0, 1);
    return [Math.max(xA(0), xA(Fd)), Math.min(xB(0), xB(Fd))];
  }
  const hexSuelo = (x, z) => { const c = colorSuelo(x, z).clone(); if (!calido && !frio) c.lerp(K.color("verde"), 0.18); return "#" + c.getHexString(); };
  const variantesMedio = trad ? ["unifamiliar", "unifamiliar", "cabana", "dos_pisos"] : ["unifamiliar", "dos_pisos", "dos_pisos", "unifamiliar"];
  lotesCasa.forEach((L, i) => {
    const viva = vivas.has(i), cercaF = Math.hypot(L.F[0] - foco[0], L.F[1] - foco[1]) < rFoco, hh = h(i, 50);
    const gir = giroDe(L.f), xL = [Math.cos(gir), -Math.sin(gir)];
    let api = null, par = null, grupo, variante;
    if (L.tipo === "fachada") {
      const cercaPlaza = L.frentePlaza || L.r < W2 + 26, esquina = !!L.esq;
      variante = trad ? (esquina && hh < 0.75 ? "almacen" : cercaPlaza && hh < 0.3 ? "almacen" : hh < 0.72 ? "antigua" : "adosada") : (esquina && hh < 0.6 ? "almacen" : hh < 0.25 ? "almacen" : "adosada");
      const fondoC = variante === "adosada" ? 9 : 10;
      // no salirse del lote en esquinas y junto a lotes que no son fachada (los lados del lote no son perpendiculares)
      let [x0, x1] = [-L.ancho / 2, L.ancho / 2];
      const [F0, F1, B1, B0] = L.poligono, eA = uni(sub(B0, F0)), eB = uni(sub(B1, F1)), dn = mul(L.f, -1);
      if (L.esq === "A" || !L.dib.A) { const lat = dot(eA, L.u) * fondoC / Math.max(0.3, dot(eA, dn)); if (lat > 0) x0 += lat + 0.05; }
      if (L.esq === "B" || !L.dib.B) { const lat = dot(eB, L.u) * fondoC / Math.max(0.3, dot(eB, dn)); if (lat < 0) x1 += lat - 0.05; }
      const o = { variante, ancho: x1 - x0 - 0.04, fondo: fondoC, semilla: sem * 131 + i, muros: Math.floor(h(i, 51) * muroN), colorTecho: Math.floor(h(i, 52) * techoN),
        canaletas: cercaF, detalle: viva || cercaF ? "alto" : "bajo", ocupacion: 0.55 + 0.35 * h(i, 53), balcones: h(i, 54) < 0.5, postigos: h(i, 55) < 0.6 };
      if (variante === "almacen") o.esquina = L.esq ? (dot(xL, L.esq === "A" ? mul(L.u, -1) : L.u) > 0 ? "I" : "D") : false;
      const cg = B.crear("casa", Object.assign({}, ctx, o)); api = cg.api; grupo = cg;
      const fr = api.medidas.frente, pc = add(L.F, mul(L.u, (x0 + x1) / 2));
      cg.position.set(pc[0] - L.f[0] * fr, H(L.F[0], L.F[1]), pc[1] - L.f[1] * fr); cg.rotation.y = gir;
      L.casaFondo = fondoC + 0.2;
      marcarPoli(rectMundo(pc, L.u, L.f, -(x1 - x0) / 2, (x1 - x0) / 2, 0, fondoC), OC.edif);
    } else if (L.tipo === "parcela") {
      const Fd = L.fondo - 0.4, [x0, x1] = inscrito(L, Fd), W = x1 - x0 - 0.3;
      variante = W < 12.5 ? "cabana" : L.zona === 2 ? (h(i, 56) < 0.55 ? "cabana" : "unifamiliar") : variantesMedio[Math.floor(h(i, 57) * variantesMedio.length)];
      const pc = add(L.F, mul(L.u, (x0 + x1) / 2)), rect = rectMundo(pc, L.u, L.f, -W / 2, W / 2, 0, Fd);
      const yMin = minH(rect), yMax = maxH(rect), yP = L.conAcera ? H(L.F[0], L.F[1]) + AA : (yMin + yMax) / 2;
      const pg = B.crear("parcela", Object.assign({}, ctx, { ancho: W, fondo: Fd, retiro: Math.max(2.5, Math.min(4 + h(i, 58) * 4, Fd - 16)), semilla: sem * 173 + i, estacion,
        casa: { variante, garaje: false, muros: Math.floor(h(i, 59) * muroN), colorTecho: Math.floor(h(i, 60) * techoN), canaletas: cercaF, detalle: viva || cercaF ? "alto" : "bajo" },
        cerca: L.zona === 2 ? (h(i, 61) < 0.6 ? "madera" : "baja") : trad ? (h(i, 62) < 0.6 ? "madera" : "seto") : (h(i, 63) < 0.5 ? "baja" : "seto"),
        cercaLados: false, arboles: Math.round(clamp((op.arboles === undefined ? 0.6 : op.arboles) * 3 * h(i, 64) + 0.3, 0, 3)), cesped: hexSuelo(L.cx, L.cz),
        detalle: viva || cercaF ? "alto" : "bajo", viento: viva ? vientoIni : 0, nivel: Math.max(0.02, yP - yMin + 0.03), buzon: L.zona < 2 }));
      par = pg.api; api = par.casa; grupo = pg;
      pg.position.set(pc[0], yP, pc[1]); pg.rotation.y = gir;
      marcarPoli(rect, OC.cesped);
      L.portillo = add(pc, mul(xL, par.medidas.acceso.peatonal.x)); L.casaFondo = 0;
    } else {                                              // granja: cabaña adelante y galpón atrás
      variante = "cabana";
      const lado = h(i, 75) < 0.5 ? -1 : 1, pc = add(L.F, mul(L.u, lado * L.ancho * 0.22));
      const cg = B.crear("casa", Object.assign({}, ctx, { variante, semilla: sem * 131 + i, muros: Math.floor(h(i, 51) * muroN), colorTecho: Math.floor(h(i, 52) * techoN), detalle: "bajo", canaletas: false }));
      api = cg.api; grupo = cg;
      const fr = api.medidas.frente, ret = 7;
      const p = sub(pc, mul(L.f, ret + fr)); cg.position.set(p[0], minH([p, pc]), p[1]); cg.rotation.y = gir;
      marcarPoli(rectMundo(sub(pc, mul(L.f, ret)), L.u, L.f, -api.medidas.ancho / 2 - 0.5, api.medidas.ancho / 2 + 0.5, 0, api.medidas.fondo + 0.5), OC.edif);
      galpon(L, add(sub(L.F, mul(L.f, L.fondo * 0.62)), mul(L.u, -lado * L.ancho * 0.18)), i);
      L.portillo = L.F; L.casaFondo = 0;
    }
    g.add(grupo);
    const reg = { indice: i, api: viva ? api : null, parcela: viva ? par : null, casa: api, pos: [grupo.position.x, grupo.position.y, grupo.position.z], giro: gir / G, variante, zona: L.zona, viva, lote: L, rango: h(i, 70) };
    casas.push(reg);
    if (!viva) { grupo.userData.lod = !cercaF; porFundir.push(grupo); }
  });
  function puertaMundo(reg) {
    const c = reg.casa; c.grupo.updateMatrixWorld(true);
    const p = c.medidas.puerta.suelo, v = V3(p[0], 0, p[1]).applyMatrix4(c.grupo.matrixWorld);
    return [v.x, H(v.x, v.z) + (reg.lote.tipo === "fachada" ? AA : 0), v.z];
  }
  casas.forEach((r) => { r.puerta = puertaMundo(r); });
  function galpon(L, c, k) {                // galpón de tablas con techo de zinc a dos aguas (10 × 16 m)
    const W = 9 + h(k, 76) * 3, D = 13 + h(k, 77) * 5, Hm = 3.6, Hc = 5.4, gir = giroDe(L.f), y = minH(rectMundo(c, L.u, L.f, -W / 2, W / 2, -D / 2, D / 2)) - 0.1;
    const m = new THREE.Matrix4().makeRotationY(gir).setPosition(c[0], y, c[1]), mur = capa("galpon", 2), zi = capa("zinc", 2);
    caja(mur, -W / 2, W / 2, 0, Hm, -D / 2, D / 2, m);
    const ang = Math.atan2(Hc - Hm, W / 2), larg = Math.hypot(W / 2, Hc - Hm) + 0.5;
    for (const s of [-1, 1]) { const mm = m.clone().multiply(new THREE.Matrix4().makeTranslation(s * W / 4, (Hm + Hc) / 2, 0)).multiply(new THREE.Matrix4().makeRotationZ(-s * ang)); caja(zi, -larg / 2, larg / 2, -0.04, 0.04, -D / 2 - 0.4, D / 2 + 0.4, mm); }
    for (const zz of [-D / 2, D / 2]) { const a = V3(-W / 2, Hm, zz).applyMatrix4(m), b = V3(W / 2, Hm, zz).applyMatrix4(m), t = V3(0, Hc, zz).applyMatrix4(m); mur.tri(a, b, t, V3(0, 0, Math.sign(zz)).transformDirection(m)); }
    // portón oscuro al frente del galpón
    caja(capa("madera", 1), -1.8, 1.8, 0, 3, D / 2, D / 2 + 0.06, m);
    marcarPoli(rectMundo(add(c, mul(L.f, D / 2)), L.u, L.f, -W / 2 - 0.3, W / 2 + 0.3, 0, D + 0.3), OC.edif);
  }

  // ================================================================ huertos, cercos, tapias y accesos
  const plantas = [];                    // [x, y, z, escala, giro, tipo]
  function huerto(L, k) {
    const Fd = L.fondo - 1.2, [x0, x1] = inscrito(L, Fd), sur = capa("surco", 3), W2h = (x1 - x0) / 2 - 1.0, xc = (x0 + x1) / 2, D0 = 1.2, D1 = Fd - 0.3;
    if (W2h < 1.5 || D1 - D0 < 3) return;
    const dn = mul(L.f, -1), P = (su, sd, dy) => { const q = add(add(L.F, mul(L.u, xc + su)), mul(dn, sd)); return V3(q[0], Y(q[0], q[1], dy), q[1]); };
    const alto = h(k, 80) < 0.35, nS = 8;
    for (let i = 0; i < nS; i++) for (let j = 0; j < 10; j++) {
      const s0 = -W2h + 2 * W2h * j / 10, s1 = -W2h + 2 * W2h * (j + 1) / 10, d0 = D0 + (D1 - D0) * i / nS, d1 = D0 + (D1 - D0) * (i + 1) / nS;
      sur.quad(P(s0, d0, 0.035), P(s1, d0, 0.035), P(s1, d1, 0.035), P(s0, d1, 0.035), up);
    }
    const filas = Math.floor(2 * W2h / 0.9);
    for (let f = 0; f < filas; f++) for (let q = D0 + 0.5; q < D1 - 0.4; q += alto ? 0.5 : 0.6) {
      const p = P(-W2h + 0.45 + f * 0.9, q, 0.04);
      if (h(k * 997 + f * 61 + Math.round(q * 10), 81) < 0.12) continue;
      plantas.push([p.x, p.y, p.z, (alto ? 1 : 0.55) * (0.8 + 0.4 * h(f, q * 10 + k)), h(f + k, Math.round(q * 7)) * 6.28, alto ? 1 : 0]);
    }
    marcarPoli(rectMundo(add(L.F, mul(L.u, xc)), L.u, L.f, -W2h, W2h, D0, D1), OC.huerto);
  }
  function cercoRecto(Q, A, Bp, hueco) {
    const L = Math.hypot(Bp.x - A.x, Bp.z - A.z); if (L < 0.3) return;
    const n = Math.max(1, Math.round(L / 2.4)), ux = (Bp.x - A.x) / L, uz = (Bp.z - A.z) / L;
    const Mr = (x, z, y) => new THREE.Matrix4().makeRotationY(Math.atan2(ux, uz)).setPosition(x, y, z);
    for (let i = 0; i <= n; i++) {
      const u = i / n; if (hueco && u > hueco[0] && u < hueco[1]) continue;
      const x = A.x + (Bp.x - A.x) * u, z = A.z + (Bp.z - A.z) * u, y = H(x, z);
      caja(Q, -0.06, 0.06, -0.1, 1.15, -0.06, 0.06, Mr(x, z, y));
      if (i < n) {
        const u1 = (i + 1) / n; if (hueco && u1 > hueco[0] && u < hueco[1]) continue;
        const x1 = A.x + (Bp.x - A.x) * u1, z1 = A.z + (Bp.z - A.z) * u1, y1 = H(x1, z1), seg = L / n;
        for (const hy of [0.45, 0.95]) {
          const m = new THREE.Matrix4().lookAt(V3(x, y + hy, z), V3(x1, y1 + hy, z1), V3(0, 1, 0)).setPosition((x + x1) / 2, (y + y1) / 2 + hy, (z + z1) / 2);
          caja(Q, -0.035, 0.035, -0.05, 0.05, -seg / 2, seg / 2, m);
        }
      }
    }
  }
  function tapia(a, b) {                     // muro encalado de 2 m, por tramos que siguen el suelo
    const L = lon(sub(b, a)); if (L < 0.4) return;
    const n = Math.max(1, Math.ceil(L / 4)), t = uni(sub(b, a)), Q = capa("tapia", 2);
    for (let i = 0; i < n; i++) {
      const p = add(a, mul(t, L * i / n)), q = add(a, mul(t, L * (i + 1) / n)), y = Math.min(H(p[0], p[1]), H(q[0], q[1])) - 0.1, mid = mul(add(p, q), 0.5);
      const m = new THREE.Matrix4().makeRotationY(Math.atan2(t[0], t[1])).setPosition(mid[0], y, mid[1]);
      caja(Q, -0.11, 0.11, 0, 2.1, -L / n / 2 - 0.11, L / n / 2 + 0.11, m);
    }
  }
  lotes.forEach((L, k) => { if (L.tipo === "huerto") huerto(L, k); });
  // aristas de los lotes: un cerco por arista (las medianeras compartidas se dibujan una vez)
  const aristas = new Map(), kA = (p) => p[0].toFixed(1) + "," + p[1].toFixed(1);
  const conMuro = (L) => L.tipo === "fachada" || !!L.reserva;
  for (const L of lotes) {
    const [F0, F1, B1, B0] = L.poligono, ini = L.casaFondo || 0;
    const add1 = (a, b, desde, muro, hueco, frente) => {
      const key = [kA(a), kA(b)].sort().join("|"), e = aristas.get(key);
      if (e) { e.desde = Math.max(e.desde, desde); e.muro = e.muro || muro; return; }
      aristas.set(key, { a, b, desde, muro, hueco, frente });
    };
    if (L.dib.A) add1(F0, B0, ini, conMuro(L));
    if (L.dib.B) add1(F1, B1, ini, conMuro(L));
    if (L.dib.fondo) add1(B0, B1, 0, conMuro(L));
    if (["huerto", "sitio", "potrero", "granja"].includes(L.tipo)) add1(F0, F1, 0, false, L.tipo === "granja" || L.tipo === "potrero" ? [0.4, 0.6] : [0.44, 0.56], true);
  }
  const mad = capa("madera", 1);
  for (const e of aristas.values()) {
    const L = lon(sub(e.b, e.a)); if (e.desde >= L - 0.3) continue;
    const a = add(e.a, mul(uni(sub(e.b, e.a)), e.desde));
    if (e.muro && trad) tapia(a, e.b); else cercoRecto(mad, P3(a, 0), P3(e.b, 0), e.hueco);
  }
  // accesos rurales: de la puerta del lote al borde del camino, a la misma cota
  for (const L of lotes) {
    if (!L.rural || !L.calleRural) continue;
    const c = L.calleRural, G0 = L.portillo || L.F, berma = Math.max(0.5, distSeg(G0, ...(() => { let best = null, bd = Infinity; for (let i = 0; i < c.pts.length - 1; i += 2) { const d = lon(sub(c.pts[i], G0)); if (d < bd) { bd = d; best = i; } } return [c.pts[Math.max(0, best - 2)], c.pts[Math.min(c.pts.length - 1, best + 2)]]; })()) - c.w + 0.4);
    const w = L.tipo === "granja" || L.tipo === "potrero" ? 1.6 : 0.7, n = [-L.f[1], L.f[0]], a = sub(G0, mul(L.f, 0.6)), b = add(G0, mul(L.f, berma));
    capa("grava", 2).quad(P3(add(a, mul(n, w)), 0.025), P3(add(b, mul(n, w)), 0.025), P3(sub(b, mul(n, w)), 0.025), P3(sub(a, mul(n, w)), 0.025), up);
  }

  // ================================================================ árboles (posiciones): patios, alamedas, potreros y campo
  const dens = op.arboles === undefined || op.arboles === null ? 0.6 : op.arboles;
  const arbolesPos = { frondoso: [], conifera: [], joven: [], palmera: [], arbusto: [] };
  const libreArbol = (x, z, m, ok) => { for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) if (!ok.includes(ocAt(x + i, z + j))) return false; return true; };
  const especieCampo = (k) => (calido ? (h(k, 100) < 0.5 ? "palmera" : "frondoso") : frio ? (h(k, 101) < 0.75 ? "conifera" : "frondoso") : (h(k, 102) < 0.2 ? "conifera" : "frondoso"));
  const plantarA = (esp, x, z, e, k) => { arbolesPos[esp].push([x, H(x, z), z, e, h(k, 114) * 6.28]); marcarPoli([[x - 1, z - 1], [x + 1, z - 1], [x + 1, z + 1], [x - 1, z + 1]], OC.edif, (v) => v === OC.libre || v === OC.lote); };
  lotes.forEach((L, i) => {                   // patios del centro y potreros
    if (!(L.tipo === "fachada" || L.tipo === "potrero" || L.tipo === "sitio") || h(i, 110) > dens * (L.tipo === "fachada" ? 0.8 : 0.6)) return;
    const d = L.tipo === "fachada" ? (L.casaFondo + L.fondo) / 2 + 1 : L.fondo * (0.4 + 0.3 * h(i, 115)), p = add(sub(L.F, mul(L.f, d)), mul(L.u, (h(i, 111) - 0.5) * L.ancho * 0.5));
    if (libreArbol(p[0], p[1], 2, [OC.lote])) plantarA(calido && h(i, 112) < 0.4 ? "palmera" : L.tipo === "potrero" ? especieCampo(i) : "frondoso", p[0], p[1], 0.75 + 0.35 * h(i, 113), i);
  });
  if (!trad) for (const c of calles) for (const lado of [1, -1]) for (let s = c.inicioAcera[lado] + 6; s < c.sU - 4; s += 13) {
    if (c.gaps[lado].some((gp) => s > gp[0] - 3 && s < gp[1] + 3)) continue;
    const m = muestra(c, s), x = m.p[0] + lado * m.n[0] * (c.w + 0.8), z = m.p[1] + lado * m.n[1] * (c.w + 0.8);
    arbolesPos.joven.push([x, H(x, z) + AA, z, 0.9 + 0.3 * h(Math.round(s), c.id), h(Math.round(s) + 1, c.id) * 6.28]);
  }
  for (const c of calles) for (const lado of [1, -1]) {        // alamedas junto a los caminos rurales
    if (c.clase !== "camino" && c.id > 1) continue;
    if (h(c.id * 7 + (lado > 0 ? 3 : 4), 120) > 0.5) continue;
    const esp = frio ? "conifera" : calido ? "palmera" : (h(c.id, 121) < 0.5 ? "conifera" : "frondoso");
    for (let s = c.sGrid + 10; s < c.largo - 30; s += 8 + h(Math.round(s), c.id + 122) * 3) {
      if (h(Math.round(s), c.id + 123) < 0.15) continue;
      const m = muestra(c, s), x = m.p[0] + lado * m.n[0] * (c.w + 3.4), z = m.p[1] + lado * m.n[1] * (c.w + 3.4);
      if (!libreArbol(x, z, 1, [OC.libre])) continue;
      plantarA(esp, x, z, 0.9 + 0.35 * h(Math.round(s), c.id + 124), Math.round(s) + c.id * 1000);
    }
  }
  const nCampo = Math.round(dens * (tamano === "villa" ? 240 : tamano === "pueblo" ? 160 : 90));
  const rc = K.aleatorio(sem * 313 + 5);
  for (let i = 0, puestos = 0; i < nCampo * 5 && puestos < nCampo; i++) {
    let x, z;
    if (rc() < 0.5) { const a = rc() * 6.283, r = TM.R2 * 0.8 + rc() * (Rlim - 10 - TM.R2 * 0.8); x = Math.cos(a) * r; z = Math.sin(a) * r; }
    else { const a = Math.floor(rc() * 9) * 0.7 + sem, r = TM.R3 * 0.8 + (h(Math.floor(a * 10), 130) * 0.6) * (Rlim - TM.R3); x = Math.cos(a) * r + (rc() - 0.5) * 30; z = Math.sin(a) * r + (rc() - 0.5) * 30; }
    if (Math.hypot(x, z) > Rlim - 6) continue;
    if (!libreArbol(x, z, 3, [OC.libre])) continue;
    plantarA(rc() < 0.1 ? "arbusto" : especieCampo(i), x, z, 0.8 + 0.5 * rc(), i + 7000); puestos++;
  }

  // ================================================================ pasto del lugar hasta los cercos (siembra oficial de vegetacion)
  const pastoD = op.pasto === undefined || op.pasto === null ? 0.5 : op.pasto;
  let campoVeg = null;
  if (pastoD > 0 && B.meta("vegetacion")) {
    const esp = /desierto/.test(lugarV) ? [{ especie: "pasto_seco", parche: [14, 0.55] }, { especie: "pasto_mata", densidad: 0.05, parche: [10, 0.5] }]
      : /nieve|montana|tundra/.test(lugarV) ? [{ especie: "pasto_tundra", parche: [12, 0.6] }]
      : /costa/.test(lugarV) ? [{ especie: "pasto_duna", parche: [12, 0.5] }]
      : /bosque|selva/.test(lugarV) ? ["pasto_medio", { especie: "helecho", densidad: 0.03, parche: [14, 0.6] }]
      : ["pasto_medio", { especie: "margarita", densidad: 0.05, parche: [10, 0.6] }];
    const suelo = ter ? { alturaEn: H, normalEn: ter.normalEn, colorEn: colorSuelo } : { alturaEn: H, colorEn: colorSuelo };
    campoVeg = B.crear("vegetacion", Object.assign({}, ctx, { variante: "campo", suelo, foco, alcance: Math.min(Rlim, TM.R3 + 40), densidad: 0.7 * pastoD, semilla: sem, estacion,
      planos: false, especies: esp, evitar: [{ centro: [0, 0], rect: [TM.plaza + 1, TM.plaza + 1] }], mascara: (x, z) => { const v = ocAt(x, z); return v === OC.libre || v === OC.lote ? 1 : 0; }, viento: vientoIni, sombras: false })).api;
    g.add(campoVeg.grupo);
  }

  // ================================================================ instanciado (farolas, árboles, plantas)
  const _o = new THREE.Object3D(), _m = new THREE.Matrix4();
  function instanciar(plant, lugares) {
    plant.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(plant.matrixWorld).invert(), res = [];
    const mats = lugares.map((l) => { _o.position.set(l[0], l[1], l[2]); _o.rotation.set(0, l[4] || 0, 0); _o.scale.setScalar(l[3] || 1); _o.updateMatrix(); return _o.matrix.clone(); });
    plant.traverse((o) => {
      if (!o.isMesh || !o.visible || !lugares.length) return;
      const rel = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
      const sub = o.isInstancedMesh ? Array.from({ length: o.count }, (_, k) => { o.getMatrixAt(k, _m); return _m.clone(); }) : [new THREE.Matrix4()];
      const im = new THREE.InstancedMesh(o.geometry, o.material, mats.length * sub.length);
      let k = 0;
      for (const m of mats) for (const s of sub) im.setMatrixAt(k++, new THREE.Matrix4().multiplyMatrices(m, rel).multiply(s));
      if (o.isInstancedMesh && o.instanceColor) { const col = new THREE.Color(); k = 0; for (let q = 0; q < mats.length; q++) for (let j = 0; j < sub.length; j++) { o.getColorAt(j, col); im.setColorAt(k++, col); } }
      im.instanceMatrix.needsUpdate = true; im.castShadow = o.castShadow; im.receiveShadow = true; im.renderOrder = o.renderOrder;
      im.computeBoundingSphere(); g.add(im); res.push(im);
    });
    return res;
  }
  const partes = { farolas: [], arboles: [] }, plantillas = {};
  // farolas en las veredas
  {
    const tipoF = trad ? "clasica" : "moderna";
    const f = B.crear("farola", Object.assign({}, ctx, { tipo: tipoF, altura: trad ? 3.8 : 6.5, detalle: "bajo", halo: false, desnivel: AA, nivel: 0 }));
    plantillas.farola = f.api;
    const lug = [], puntos = [], cada = trad ? 21 : 26;
    for (const c of calles) {
      let lado = 1;
      for (let s = 4; s < c.sU - 2; s += cada / 2) {
        lado = -lado;
        if (s < c.inicioAcera[lado] + 2 || c.gaps[lado].some((gp) => s > gp[0] - 2 && s < gp[1] + 2)) continue;
        const m = muestra(c, s), x = m.p[0] + lado * m.n[0] * (c.w + 0.42), z = m.p[1] + lado * m.n[1] * (c.w + 0.42), y = H(x, z) + AA;
        const gi = giroDe([-lado * m.n[0], -lado * m.n[1]]);
        lug.push([x, y, z, 1, gi]);
        const p = f.api.punto(0), co = Math.cos(gi), sn = Math.sin(gi);
        puntos.push(x + p[0] * co + p[2] * sn, y + p[1] - 0.08, z - p[0] * sn + p[2] * co);
      }
    }
    partes.farolas = instanciar(f, lug);
    const txC = T.__cache.get("farola:charco");
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(puntos, 3));
    const mH = new THREE.PointsMaterial({ map: txC || null, size: trad ? 2.0 : 2.6, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: K.color("faro") });
    partes.halos = new THREE.Points(geo, mH); partes.halos.frustumCulled = false; g.add(partes.halos);
    plantillas.halos = mH;
  }
  // árboles
  for (const esp in arbolesPos) {
    const L = arbolesPos[esp]; if (!L.length) continue;
    const nv = esp === "arbusto" || esp === "joven" ? 1 : 3;
    for (let v = 0; v < nv; v++) {
      const sub = L.filter((_, k) => k % nv === v); if (!sub.length) continue;
      const a = B.crear("arbol", Object.assign({}, ctx, { especie: esp, estacion, semilla: sem * 41 + v * 7 + esp.length, detalle: "bajo", viento: 0, alcorque: esp === "joven", tutor: false, sombra: 0.3 }));
      partes.arboles.push(...instanciar(a, sub));
    }
  }
  // plantas de huerto
  if (plantas.length) {
    const verdeL = (T.paleta.cesped && T.paleta.cesped[estacion]) || ["#5aa84c"];
    for (const tipo of [0, 1]) {
      const L = plantas.filter((p) => p[5] === tipo); if (!L.length) continue;
      const geo = tipo ? new THREE.CylinderGeometry(0.03, 0.12, 1.6, 5).translate(0, 0.8, 0) : new THREE.IcosahedronGeometry(0.28, 0).scale(1, 0.7, 1).translate(0, 0.16, 0);
      const im = new THREE.InstancedMesh(geo, K.mat("mate", K.color(verdeL[tipo % verdeL.length]).lerp(K.color(tipo ? "acento" : "verde"), tipo ? 0.25 : 0.1), { roughness: 0.9, flatShading: true }), L.length);
      L.forEach((p, k) => { _o.position.set(p[0], p[1], p[2]); _o.rotation.set(0, p[4], 0); _o.scale.setScalar(p[3]); _o.updateMatrix(); im.setMatrixAt(k, _o.matrix); });
      im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im);
    }
  }

  // ================================================================ autos estacionados
  const nAutos = op.autos === undefined || op.autos === null ? TM.autos : op.autos;
  const autos = [];
  if (nAutos > 0 && B.meta("auto")) {
    const sitios = [];
    for (const c of calles) for (const lado of [1, -1]) for (let s = c.inicioAcera[lado] + 6; s < c.sU - 6; s += 7.5) {
      if (c.gaps[lado].some((gp) => s > gp[0] - 6 && s < gp[1] + 6)) continue;
      sitios.push([c, lado, s, h(c.id * 997 + Math.round(s) * 3 + (lado > 0 ? 1 : 0), 140)]);
    }
    sitios.sort((a, b) => a[3] - b[3]);
    const vars = ["sedan", "hatchback", "suv", "furgoneta", "hatchback", "sedan"];
    for (const [c, lado, s] of sitios.slice(0, nAutos)) {
      const m = muestra(c, s), off = c.w - 1.05, x = m.p[0] + lado * m.n[0] * off, z = m.p[1] + lado * m.n[1] * off;
      const dir = lado > 0 ? [-m.t[0], -m.t[1]] : m.t, k = autos.length;       // tránsito por la derecha
      const viva = Math.hypot(x - foco[0], z - foco[1]) < rFoco * 0.7 && autos.filter((q) => q.viva).length < 2;
      const a = B.crear("auto", Object.assign({}, ctx, { variante: vars[Math.floor(h(k, 141) * vars.length)], color: Math.floor(h(k, 142) * 8), sombra: 0.45, detalle: viva || Math.hypot(x - foco[0], z - foco[1]) < rFoco ? "alto" : "bajo" }));
      a.position.set(x, H(x, z) + YC, z); a.rotation.y = giroDe(dir); g.add(a);
      autos.push({ api: viva ? a.api : null, pos: [x, a.position.y, z], giro: a.rotation.y / G, viva });
      if (!viva) porFundir.push(a);
    }
  }

  // ================================================================ habitantes
  const nHab = op.habitantes === undefined || op.habitantes === null ? TM.hab : op.habitantes;
  const habitantes = [], caminantes = [];
  if (nHab > 0 && B.meta("persona")) {
    const presets = ["casual", "oficinista", "mayor", "estudiante", "casual", "nina"];
    const spots = [];
    plaza.bancos.forEach((b, i) => { if (i % 3 === 0) spots.push({ tipo: "sentado", banco: b }); });
    { const l = plaza.lugar("centro"), gr = l.giro * G, lat = [Math.cos(gr), -Math.sin(gr)];
      spots.push({ tipo: "charla", pos: [l.pos[0] + lat[0] * 2.2, l.pos[2] + lat[1] * 2.2], giro: l.giro + 90 }, { tipo: "charla", pos: [l.pos[0] + lat[0] * 3.3, l.pos[2] + lat[1] * 3.3], giro: l.giro - 90, gesto: "explicar" }); }
    if (iglesia) { iglesia.grupo.updateMatrixWorld(true); const p = iglesia.medidas.puerta.suelo, v = V3(p[0], 0, p[1] + 1.2).applyMatrix4(iglesia.grupo.matrixWorld); spots.push({ tipo: "pie", pos: [v.x, v.z], giro: 160 }); }
    for (const c of calles.slice(0, 3)) for (const lado of [1, -1]) spots.push({ tipo: "camina", calle: c, lado, s0: c.inicioAcera[lado] + 3 + h(c.id, 150 + lado) * 10 });
    casas.filter((r) => r.variante === "almacen").slice(0, 3).forEach((r, i) => { const gr = r.giro * G, f = [Math.sin(gr), Math.cos(gr)]; spots.push({ tipo: "pie", pos: [r.puerta[0] + f[0] * 0.9 + f[1] * 0.8, r.puerta[2] + f[1] * 0.9 - f[0] * 0.8], giro: r.giro + 120 + i * 40, gesto: i % 2 ? "brazosCruzados" : "explicar", y: r.puerta[1] }); });
    casas.filter((r) => r.zona >= 1).slice(0, 12).forEach((r, i) => { if (i % 2) return; const gr = r.giro * G, f = [Math.sin(gr), Math.cos(gr)]; spots.push({ tipo: "pie", pos: [r.puerta[0] + f[0] * 1.6, r.puerta[2] + f[1] * 1.6], giro: r.giro + 180 * (i % 4 ? 1 : 0) + 30, y: r.puerta[1] }); });
    for (const c of calles) if (c.sP < c.largo - 30) spots.push({ tipo: "camino", calle: c, s0: c.sP + 18 + h(c.id, 160) * 25 });
    let k = 0;
    for (const sp of spots) {
      if (k >= nHab) break;
      const pr = B.crear("persona", Object.assign({}, ctx, { preset: presets[Math.floor(h(k, 170) * presets.length)], piel: Math.floor(h(k, 171) * 6), semilla: sem * 19 + k }));
      const p = pr.api; g.add(pr);
      let pos;
      if (sp.tipo === "sentado") {
        sp.banco.api.grupo.updateMatrixWorld(true); const a = new THREE.Vector3(); sp.banco.asiento.getWorldPosition(a);
        p.colocar([a.x, nivel + AA, a.z], sp.banco.giro); p.posar("sentado"); pos = [a.x, nivel + AA, a.z];
      } else if (sp.tipo === "camina" || sp.tipo === "camino") {
        const c = sp.calle, lado = sp.lado || 1, s1 = Math.min(sp.tipo === "camina" ? c.sU - 2 : c.largo - 20, sp.s0 + 60);
        const off = sp.tipo === "camina" ? c.w + c.ac * 0.5 : c.w * 0.25, yy = sp.tipo === "camina" ? AA : 0.03;
        const pts = []; for (let s = sp.s0; s <= s1; s += 3) { const m = muestra(c, s), x = m.p[0] + lado * m.n[0] * off, z = m.p[1] + lado * m.n[1] * off; pts.push([x, z]); }
        if (pts.length < 2) { g.remove(pr); continue; }
        if (lado < 0 && sp.tipo === "camina") pts.reverse();
        const y = H(pts[0][0], pts[0][1]) + yy;
        p.caminar(0.9 + h(k, 172) * 6, { puntos: pts, y, t0: 0, velocidad: 1.15 + 0.25 * h(k, 173) });
        pos = [pts[0][0], y, pts[0][1]];
        sp.ruta = { puntos: pts, y, t0: -h(k, 174) * 6, velocidad: 1.15 + 0.25 * h(k, 173) };
      } else {
        const y = sp.y !== undefined ? sp.y : H(sp.pos[0], sp.pos[1]) + AA;
        p.colocar([sp.pos[0], y, sp.pos[1]], sp.giro); p.posar(sp.gesto || "de_pie", 0.3 * k); pos = [sp.pos[0], y, sp.pos[1]];
      }
      const viva = Math.hypot(pos[0] - foco[0], pos[2] - foco[1]) < rFoco * 0.7 && habitantes.filter((x) => x.viva).length < 6;
      habitantes.push({ api: viva ? p : null, tipo: sp.tipo, pos, viva, ruta: sp.ruta || null });
      if (viva && sp.ruta) caminantes.push({ p, ruta: sp.ruta });
      if (!viva) porFundir.push(pr);
      if (viva && sp.gesto === "explicar") caminantes.push({ p, gesto: "explicar", k });
      k++;
    }
  }
  // ================================================================ fundir lo que no está vivo
  g.updateMatrixWorld(true);
  const invG = new THREE.Matrix4().copy(g.matrixWorld).invert();
  // ventanas encendidas de las casas fundidas → una malla ordenada por casa (rango de dibujo según `ventanas`)
  const mIntComun = K.mat("mate", mz("claro", "acento", 0.2).multiplyScalar(0.35), { side: THREE.BackSide });
  const litGeos = [], ordenC = casas.filter((r) => !r.viva).sort((a, b) => a.rango - b.rango);
  for (const r of ordenC) {
    const V2 = r.casa.partes.ventanas, piezas = [];
    for (const o of [V2 && V2.encendidas, r.casa.partes.farol]) if (o) { o.updateMatrixWorld(true); piezas.push({ geo: o.geometry, m: new THREE.Matrix4().multiplyMatrices(invG, o.matrixWorld) }); o.parent.remove(o); }
    if (r.casa.partes.interior) r.casa.partes.interior.material = mIntComun;
    litGeos.push(piezas.length ? K.fusionar(piezas) : null);
  }
  const prefijo = [0];
  const litList = []; for (const q of litGeos) { prefijo.push(prefijo[prefijo.length - 1] + (q ? q.attributes.position.count : 0)); if (q) litList.push(q); }
  let gLuz = null, gApa = null;
  const cLuz = mz("faro", "acento", 0.3);
  const mLuzV = K.mat("vidrio", "vidrio", { emissive: cLuz, emissiveIntensity: 0, roughness: 0.14, unico: true });
  if (litList.length) {
    const base = K.fusionar(litList);
    const g2 = new THREE.BufferGeometry(); for (const k in base.attributes) g2.setAttribute(k, base.attributes[k]); g2.boundingSphere = base.boundingSphere;
    gLuz = K.malla(base, mLuzV, false); gApa = K.malla(g2, K.mat("vidrio", "vidrio", { roughness: 0.14 }), false); g.add(gLuz, gApa);
  }
  function fundir(raices) {
    const grupos = new Map(), quitar = [], m4 = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = V3(0, 0, 0), noIdx = new Map(), col = new THREE.Color();
    const visitar = (o, lod) => {
      for (const c of o.children.slice()) {
        if (c.isMesh && c.visible && !Array.isArray(c.material) && c.geometry.attributes.normal && !c.isSkinnedMesh) {
          let mat = c.material, key;
          if (mat.transparent) {
            if (mat.isMeshBasicMaterial && mat.alphaMap) key = "sombra:" + mat.alphaMap.uuid + ":" + mat.opacity.toFixed(2);
            else { if (c.children.length) visitar(c, lod); continue; }
          } else key = mat.uuid;
          const ca = c.geometry.attributes.color, ic = c.isInstancedMesh && c.instanceColor;
          const conColor = !!(mat.vertexColors && ca) || !!ic;
          key += (c.castShadow ? "s" : "") + (conColor ? "c" : "");
          const base = noIdx.get(c.geometry) || noIdx.set(c.geometry, c.geometry.index ? c.geometry.toNonIndexed() : c.geometry).get(c.geometry);
          const rel = new THREE.Matrix4().multiplyMatrices(invG, c.matrixWorld);
          let G2 = grupos.get(key);
          if (!G2) { let m2 = mat; if (ic && !mat.vertexColors) { m2 = mat.clone(); m2.vertexColors = true; } grupos.set(key, G2 = { mat: m2, sombra: c.castShadow, color: conColor, lista: [] }); }
          const mask = lod ? mascara(base) : null;
          if (c.isInstancedMesh) for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, m4); let cc = null; if (ic) { c.getColorAt(i, col); cc = col.clone(); } G2.lista.push([base, new THREE.Matrix4().multiplyMatrices(rel, m4), cc, mask]); }
          else G2.lista.push([base, rel, null, mask]);
          quitar.push(c);
          if (c.children.length) visitar(c, lod);
        } else if (c.children.length) visitar(c, lod);
      }
    };
    for (const r of raices) { r.updateMatrixWorld(true); visitar(r, !!r.userData.lod); }
    for (const c of quitar) if (c.parent) c.parent.remove(c);
    const res = [];
    for (const G2 of grupos.values()) {
      let n = 0; for (const [b, , , mk] of G2.lista) n += mk ? mk.n * 3 : b.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), cl = G2.color ? new Float32Array(n * 3) : null;
      let o = 0;
      for (const [b, m, cc, mk] of G2.lista) {
        nm.getNormalMatrix(m);
        const Pp = b.attributes.position, N = b.attributes.normal, Uv = b.attributes.uv, Ca = b.attributes.color;
        if (mk) { escribirLod(b, m, nm, cc, mk, o, pos, nor, uv, cl, G2); o += mk.n * 3; continue; }
        for (let i = 0; i < Pp.count; i++) {
          v.fromBufferAttribute(Pp, i).applyMatrix4(m); pos[(o + i) * 3] = v.x; pos[(o + i) * 3 + 1] = v.y; pos[(o + i) * 3 + 2] = v.z;
          v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(o + i) * 3] = v.x; nor[(o + i) * 3 + 1] = v.y; nor[(o + i) * 3 + 2] = v.z;
          if (Uv) { uv[(o + i) * 2] = Uv.getX(i); uv[(o + i) * 2 + 1] = Uv.getY(i); }
          if (cl) {
            let r = 1, gg = 1, bb = 1;
            if (Ca && G2.mat.vertexColors) { r = Ca.getX(i); gg = Ca.getY(i); bb = Ca.getZ(i); }
            if (cc) { r *= cc.r; gg *= cc.g; bb *= cc.b; }
            cl[(o + i) * 3] = r; cl[(o + i) * 3 + 1] = gg; cl[(o + i) * 3 + 2] = bb;
          }
        }
        o += Pp.count;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      if (cl) geo.setAttribute("color", new THREE.BufferAttribute(cl, 3));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, G2.mat); mesh.castShadow = G2.sombra && !G2.mat.transparent; mesh.receiveShadow = !G2.mat.transparent;
      if (G2.mat.transparent) mesh.renderOrder = 1;
      g.add(mesh); res.push(mesh);
    }
    return res;
  }
  // Nivel de detalle lejano: descarta triángulos «astilla» (biseles de las cajas redondeadas, esquinas de 1–2 cm)
  // cuyo grosor 2·área/lado mayor es < 9 mm. Las caras planas se conservan; a más de ~25 m no se nota.
  function mascara(b) {
    if (b.userData.__lodMask) return b.userData.__lodMask;
    const P = b.attributes.position.array, nT = P.length / 9, keep = new Uint8Array(nT);
    let n = 0;
    for (let t = 0; t < nT; t++) {
      const i = t * 9, ax = P[i], ay = P[i + 1], az = P[i + 2], bx = P[i + 3] - ax, by = P[i + 4] - ay, bz = P[i + 5] - az, cx = P[i + 6] - ax, cy = P[i + 7] - ay, cz = P[i + 8] - az;
      const crx = by * cz - bz * cy, cry = bz * cx - bx * cz, crz = bx * cy - by * cx, A2 = Math.sqrt(crx * crx + cry * cry + crz * crz);
      const e1 = bx * bx + by * by + bz * bz, e2 = cx * cx + cy * cy + cz * cz, dx = cx - bx, dy = cy - by, dz = cz - bz, e3 = dx * dx + dy * dy + dz * dz;
      const lm = Math.sqrt(Math.max(e1, e2, e3));
      if (lm > 0 && A2 / lm >= 0.009) { keep[t] = 1; n++; }
    }
    return (b.userData.__lodMask = { keep, n });
  }
  function escribirLod(b, m, nm, cc, mk, o, pos, nor, uv, cl, G2) {
    const Pp = b.attributes.position, N = b.attributes.normal, Uv = b.attributes.uv, Ca = b.attributes.color, v = V3(0, 0, 0);
    let w = o;
    for (let t = 0; t < mk.keep.length; t++) {
      if (!mk.keep[t]) continue;
      for (let j = 0; j < 3; j++) {
        const i = t * 3 + j;
        v.fromBufferAttribute(Pp, i).applyMatrix4(m); pos[w * 3] = v.x; pos[w * 3 + 1] = v.y; pos[w * 3 + 2] = v.z;
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[w * 3] = v.x; nor[w * 3 + 1] = v.y; nor[w * 3 + 2] = v.z;
        if (Uv) { uv[w * 2] = Uv.getX(i); uv[w * 2 + 1] = Uv.getY(i); }
        if (cl) { let r = 1, gg = 1, bb = 1; if (Ca && G2.mat.vertexColors) { r = Ca.getX(i); gg = Ca.getY(i); bb = Ca.getZ(i); } if (cc) { r *= cc.r; gg *= cc.g; bb *= cc.b; } cl[w * 3] = r; cl[w * 3 + 1] = gg; cl[w * 3 + 2] = bb; }
        w++;
      }
    }
  }
  partes.estatico = fundir(porFundir);

  // ================================================================ mallas de calles
  partes.calles = [];
  for (const k in capas) if (!capas[k].vacio()) { const ms = K.malla(capas[k].geo(), M[k], k === "madera"); ms.receiveShadow = true; ms.name = "pueblo-" + k; g.add(ms); partes.calles.push(ms); }
  const mallaTierra = (buf) => {
    if (!buf.P.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(buf.P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(buf.N, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(buf.UV, 2)); geo.setAttribute("color", new THREE.Float32BufferAttribute(buf.C, 4)); geo.setIndex(buf.I); geo.computeBoundingSphere();
    const ms = K.malla(geo, mCamino, false); ms.renderOrder = 1; g.add(ms); return ms;
  };
  partes.caminos = mallaTierra(camino); partes.prolongaciones = mallaTierra(prolong); partes.vegetacion = campoVeg;
  partes.luces = gLuz;

  // ================================================================ api
  const api = { ventanas: op.ventanas || 0, farolas: op.farolas || 0, viento: vientoIni, luzIglesia: 0, luces: op.luces || "auto" };
  Object.defineProperty(api, "campana", { get: () => (iglesia ? iglesia.campana : 0), set: (x) => { if (iglesia) iglesia.campana = x; }, enumerable: true });
  Object.defineProperty(api, "agua", { get: () => plaza.agua, set: (x) => { plaza.agua = x; }, enumerable: true });
  Object.defineProperty(api, "hora", { get: () => ent.hora, set: (x) => { ent.hora = x; }, enumerable: true });
  const suave = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const noche = (hr) => { hr = ((hr % 24) + 24) % 24; return Math.max(1 - suave(5.8, 7.4, hr), suave(17.9, 19.4, hr)); };
  const vivasC = casas.filter((r) => r.viva), vivasP = casas.filter((r) => r.viva && r.parcela);
  K.alCuadro((t) => {
    const n = api.luces === "auto" ? noche(typeof ent.hora === "number" ? ent.hora : 12) : 0;
    const ve = clamp(Math.max(api.ventanas, 0.62 * n), 0, 1), fa = Math.max(api.farolas, n);
    if (gLuz) {
      const k = Math.round(ve * ordenC.length), corte = prefijo[k];
      gLuz.geometry.setDrawRange(0, corte); gApa.geometry.setDrawRange(corte, prefijo[prefijo.length - 1] - corte);
      gLuz.visible = corte > 0; mLuzV.emissiveIntensity = T.brillo * 0.75;
    }
    for (const r of vivasC) r.casa.luces = r.rango < ve ? 1 : 0;
    for (const r of vivasP) { r.parcela.viento = api.viento; }
    plaza.farolas = fa; plaza.viento = api.viento;
    if (plantillas.farola) { plantillas.farola.nivel = fa; plantillas.halos.color.copy(K.color("faro")).multiplyScalar(clamp(fa, 0, 2) * 0.45); partes.halos.visible = fa > 0.002; }
    if (iglesia) iglesia.luz = Math.max(api.luzIglesia, 0.85 * n);
    for (const k in edificios) edificios[k].luces = Math.max(ve > 0.3 ? 1 : 0, 0);
    for (const c of caminantes) {
      if (c.ruta) c.p.caminar(t, Object.assign({}, c.ruta));
      else if (c.gesto) c.p.posar(c.gesto, t + c.k);
    }
  });
  api.aMundo = aM;
  api.altura = (x, z) => H(x, z);
  function carril(pts, lado) {           // desplaza una polilínea (orden de marcha) al carril derecho (+1) o izquierdo (−1)
    return pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0] - (b[1] - a[1]) / L * 1.5 * lado, p[1] + (b[0] - a[0]) / L * 1.5 * lado];
    });
  }
  const tramo = (c, a, b, paso) => { const r = []; for (let s = a; s < b; s += paso) r.push(muestra(c, s).p); r.push(muestra(c, b).p); return r; };
  api.ruta = function (q, o) {
    o = Object.assign({ carril: "derecho", acera: 0, invertir: false, desde: 0, hasta: Infinity }, o || {});
    let pts;
    if (q === "principal" || q === "principal_inversa" || q === undefined) {
      const cO = calles[0], cE = calles[1];            // las dos mitades nacen frente al centro de la plaza
      pts = tramo(cO, 0, cO.largo - 6, 3).reverse().concat(tramo(cE, 0, cE.largo - 6, 3).slice(1));
      if (q === "principal_inversa") pts.reverse();
      if (o.desde > 0 || o.hasta < Infinity) { let acum = 0; const r = []; for (let i = 0; i < pts.length; i++) { if (i) acum += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acum >= o.desde && acum <= o.hasta) r.push(pts[i]); } pts = r; }
      if (o.invertir) pts.reverse();
      return carril(pts, o.carril === "izquierdo" ? -1 : 1).map(aM);
    }
    const c = typeof q === "number" ? calles[q] : calles.find((x) => x.nombre === q);
    if (!c) throw new Error(`[pueblo] ruta «${q}» desconocida: "principal", "principal_inversa" o 0…${calles.length - 1} (${calles.map((x) => x.nombre).join(", ")})`);
    if (o.acera) {
      const lado = o.acera > 0 ? 1 : -1, a = Math.max(o.desde, c.inicioAcera[lado] + 0.5), b = Math.min(o.hasta, c.sU - 0.5), off = c.w + c.ac * 0.55;
      pts = []; for (let s = a; s <= b; s += 2) { const m = muestra(c, s); pts.push([m.p[0] + lado * m.n[0] * off, m.p[1] + lado * m.n[1] * off]); }
      if (o.invertir) pts.reverse();
      return pts.map(aM);
    }
    pts = tramo(c, Math.max(0, o.desde), Math.min(c.largo - 4, o.hasta), 3);
    if (o.invertir) pts.reverse();
    return carril(pts, o.carril === "izquierdo" ? -1 : 1).map(aM);
  };
  api.puntoAcera = (i) => {
    const urb = calles.filter((c) => c.sU > c.inicioAcera[1] + 10);
    const c = urb[Math.abs(i | 0) % urb.length], lado = (i | 0) % 2 ? 1 : -1;
    for (let k = 0; k < 20; k++) {
      const s = c.inicioAcera[lado] + 2 + h((i | 0) * 31 + k, 180) * (c.sU - c.inicioAcera[lado] - 4);
      if (c.gaps[lado].some((gp) => s > gp[0] - 1 && s < gp[1] + 1)) continue;
      const m = muestra(c, s), x = m.p[0] + lado * m.n[0] * (c.w + c.ac * 0.55), z = m.p[1] + lado * m.n[1] * (c.w + c.ac * 0.55), w = aM([x, z]);
      return [w[0], H(x, z) + AA, w[1]];
    }
    const m = muestra(c, c.sU * 0.5), w = aM([m.p[0], m.p[1]]); return [w[0], H(m.p[0], m.p[1]) + YC, w[1]];
  };
  const almacenes = casas.filter((r) => r.variante === "almacen");
  const lugarEdif = (e) => { e.grupo.updateMatrixWorld(true); const p = e.medidas.puerta.suelo, v = V3(p[0], 0, p[1]).applyMatrix4(e.grupo.matrixWorld), fr = V3(p[0], 0, e.medidas.frente - (e.medidas.voladizo || 0)).applyMatrix4(e.grupo.matrixWorld);
    return { pos: [v.x, H(v.x, v.z) + AA, v.z], giro: e.grupo.rotation.y / G, frente: [fr.x, H(fr.x, fr.z) + 1.5, fr.z] }; };
  api.lugar = (nombre) => {
    if (nombre === "plaza") { const l = plaza.lugar("centro"); return { pos: [l.pos[0], l.pos[1] + nivel, l.pos[2]], giro: l.giro, frente: [0, nivel + 1.5, 0] }; }
    if (nombre === "iglesia") { if (!iglesia) throw new Error("[pueblo] este pueblo no tiene iglesia"); return lugarEdif(iglesia); }
    if (nombre in edificios) return lugarEdif(edificios[nombre]);
    const al = /^almacen(?:_(\d+))?$/.exec(nombre || ""), ca = /^casa_(\d+)$/.exec(nombre || "");
    const deCasa = (r) => { const gr = r.giro * G; return { pos: r.puerta, giro: r.giro, frente: [r.puerta[0] - Math.sin(gr) * 0.6, r.puerta[1] + 1.5, r.puerta[2] - Math.cos(gr) * 0.6], casa: r }; };
    if (al) { const r = almacenes[+(al[1] || 0)]; if (!r) throw new Error(`[pueblo] no hay almacen_${al[1] || 0} (hay ${almacenes.length})`); return deCasa(r); }
    if (ca) { const r = casas[+ca[1]]; if (!r) throw new Error(`[pueblo] no hay casa_${ca[1]} (hay ${casas.length})`); return deCasa(r); }
    if (nombre === "afueras") { const c = calles[0], s = Math.min(c.largo - 25, c.sP + 25), m = muestra(c, s), w = aM(m.p); return { pos: [w[0], H(m.p[0], m.p[1]) + 0.03, w[1]], giro: giroDe([-m.t[0], -m.t[1]]) / G, frente: [0, nivel + 3, 0] }; }
    if (nombre === "granja") { const L = lotes.find((x) => x.tipo === "granja"); if (!L) throw new Error("[pueblo] no hay granjas"); const w = aM(L.F); return { pos: [w[0], H(L.F[0], L.F[1]), w[1]], giro: giroDe(L.f) / G, frente: [L.cx, H(L.cx, L.cz) + 2, L.cz] }; }
    if (nombre === "huerto") { const L = lotes.find((x) => x.tipo === "huerto"); if (!L) throw new Error("[pueblo] no hay huertos"); const w = aM(L.F); return { pos: [w[0], H(L.F[0], L.F[1]), w[1]], giro: giroDe(L.f) / G, frente: [L.cx, H(L.cx, L.cz) + 0.5, L.cz] }; }
    throw new Error(`[pueblo] lugar «${nombre}» desconocido: plaza, iglesia, ${Object.keys(edificios).join(", ")}, almacen[_n], casa_n, afueras, huerto, granja`);
  };
  api.casas = casas.map((r) => ({ indice: r.indice, api: r.api, parcela: r.parcela, pos: r.pos, giro: r.giro, variante: r.variante, zona: r.zona, puerta: r.puerta, viva: r.viva }));
  api.autos = autos; api.habitantes = habitantes;
  api.calles = calles.map((c) => ({ nombre: c.nombre, clase: c.clase, largo: c.largo, ancho: 2 * c.w, acera: c.ac, urbano: c.sU, puntos: c.pts.map(aM) }));
  api.bordeVisible = (cam) => { const a = ent.bordeVisible(cam), b = ter && ter.bordeVisible ? ter.bordeVisible(cam) : { visible: false, puntos: 0 }; return { visible: a.visible || b.visible, puntos: a.puntos + b.puntos, nieblaMin: a.nieblaMin, entorno: a, terreno: b }; };
  api.medidas = { radio: TM.R3, radioCentro: TM.R1, radioMedio: TM.R2, nivel, acera: nivel + AA, calzada: nivel + YC, casas: casas.length, huertos: lotes.filter((L) => L.tipo === "huerto").length,
    potreros: lotes.filter((L) => L.tipo === "potrero").length, lotes: lotes.length, manzanas: manzanas.length, calles: calles.length, vivas: casas.filter((r) => r.viva).length, radioSeguro: ent.radioSeguro };
  // salidas para carreteras: donde la calzada del acceso (o el camino) termina limpia, a nivel del suelo
  api.salidas = calles.filter((c) => c.sSalida !== undefined && (c.clase !== "camino" || c.llega)).sort((a, b) => (a.clase === "camino") - (b.clase === "camino") || a.id - b.id).map((c) => {
    const m = muestra(c, c.sSalida), p = aM(m.p), q = aM(add(m.p, m.t)), d = uni(sub(q, p));
    return { pos: p, rumbo: Math.atan2(d[0], d[1]), ancho: 2 * c.w, carriles: c.clase === "camino" ? 1 : 2, tipo: c.clase === "camino" ? "camino" : "calle", calle: c.nombre };
  });
  api.trazado = trazado(); api.comprobacion = comprobacion;
  api.plaza = plaza; api.iglesia = iglesia; api.edificios = edificios; api.entorno = ent; api.terreno = ter; api.bioma = bio;
  api.plantillas = plantillas;
  api.partes = partes;
  api.grupo = g;
  return api;
});
