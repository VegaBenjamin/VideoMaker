/* BIBLIOTECA · pueblo — pueblo completo y recorrible a pie de calle, determinista por semilla: plaza central con
 * iglesia y municipalidad, calle principal que pasa por la plaza, 1–6 calles secundarias con curvas suaves (no
 * es una cuadrícula), casas de fachada continua y almacenes en el centro, parcelas con jardín hacia afuera y, en
 * las afueras, casas dispersas, huertos, cercos, alamedas y caminos de tierra que se pierden en el campo: el
 * contorno es irregular y el pueblo se funde con el paisaje. Se monta SOBRE un `entorno` (lo crea si no se le da)
 * y, si se le pasa, sobre un `terreno` con relieve (aplana el centro y sigue la altura afuera).
 * Origen en el centro de la plaza, en el suelo (la calzada del anillo de la plaza; aceras a +0,15).
 * Requiere casa, parcela, arbol, vegetacion, farola, plaza, iglesia, edificio_pueblo, entorno, persona y auto
 * (terreno es opcional). Persona necesita vm-utileria.js.
 *
 * const p = VMBiblioteca.crear("pueblo", {en: V, tamano: "pueblo", semilla: 4, sobre: "campo", hora: 18.5}).api;
 * const auto = VMBiblioteca.crear("auto", {en: V}).api;  auto.recorrer({puntos: p.ruta("principal"), velocidad: 9});
 * const yo = VMBiblioteca.crear("persona", {en: V}).api;  V.cuadro((t) => yo.caminar(t, {puntos: p.ruta(0, {acera: 1}), y: p.medidas.acera}));
 * Parámetros: tamano ("caserio" 10–20 casas | "pueblo" 40–80 | "villa" 120–200) · casas (número exacto; null = del
 *   tamaño) · semilla · caracter ("tradicional": adoquín, casas antiguas encaladas, faroles clásicos, caminos de
 *   tierra | "moderno": asfalto con línea, casas adosadas, farolas altas) · sobre (api de un `entorno` existente o
 *   lugar/preset para crear uno: "campo" | "costa" | "desierto" | "nieve" | "bosque" | "montana"; def. "campo") ·
 *   terreno (api de un `terreno`, o su tipo para crearlo: "lomas", "valle"…; aplana el centro) · alturaEn
 *   (función (x, z) → y del suelo, inyectable; manda sobre terreno y entorno) · hora (al crear el entorno) ·
 *   centro ("fuente" | "quiosco" | "monumento", el de la plaza) · iglesia ("colonial" | "piedra" | "madera" |
 *   false) · civicos (true: municipalidad en la plaza y escuela; estacion: true añade la estación) · arboles (0…1,
 *   densidad de árboles de campo y patios, 0,6) · autos, habitantes (cuántos; null = del tamaño) · estacion
 *   (primavera|verano|otono|invierno; null = invierno en nieve) · foco ([x,z]: punto de interés, def. la plaza) ·
 *   radioFoco (m: dentro, piezas con detalle alto; 45) · vivas (número de casas más cercanas al foco que quedan
 *   vivas con su api completa, o lista de índices; 6) · luces ("auto": ventanas y farolas se encienden solas con la
 *   hora del entorno | "manual") · ventanas, farolas (0…1 al empezar) · viento (0,3).
 * Rendimiento: lo que no está vivo se funde por material (decenas de llamadas de dibujo para todo el pueblo); las
 *   ventanas encendidas de las casas fundidas son UNA malla ordenada por casa; farolas y árboles de calle y campo
 *   son instancias; personas y autos lejanos quedan fundidos en su pose. El detalle depende de la distancia al foco
 *   (no de la cámara): pon el foco donde ocurre la acción.
 * api: ANIMABLES ventanas (0…1: fracción de casas con luz), farolas (0…1), campana (° de vaivén de la campana de
 *   la iglesia), agua (fuente), viento, hora (la del entorno), luzIglesia (0…1) · ruta(nombre | índice, {carril:
 *   "derecho" | "izquierdo", acera: 1 | -1 (vereda a ese lado, para caminar), invertir, desde, hasta (m)}) →
 *   [[x,z], …] del mundo ("principal" cruza el pueblo por la plaza; índices = api.calles) · puntoAcera(i) →
 *   [x, y, z] · lugar("plaza" | "iglesia" | "municipalidad" | "escuela" | "almacen" | "almacen_n" | "casa_n" |
 *   "afueras" | "huerto") → {pos: [x,y,z] (donde se para alguien), giro (° hacia donde mira la fachada),
 *   frente: [x,y,z] (punto de la fachada)} · casas [{indice, api (de la casa si está viva, si no null), parcela,
 *   pos, giro, variante, zona (0 centro, 1 medio, 2 afueras), puerta: [x,y,z], viva}] · autos [{api | null, pos,
 *   giro}] · habitantes [{api | null, tipo, pos}] · calles [{nombre, clase, largo, ancho, puntos}] · altura(x, z)
 *   → y del suelo · bordeVisible(cam) (del entorno y del terreno) · medidas {radio, radioCentro, nivel, acera
 *   (y de las aceras), casas, calles} · plaza, iglesia, edificios {municipalidad, escuela, estacion}, entorno,
 *   terreno (apis) · partes {estatico[], calles, luces, farolas, arboles}.
 */
VMBiblioteca.definir("pueblo", /*META*/{
  "id": "pueblo",
  "nombre": "Pueblo",
  "categoria": "lugares",
  "etiquetas": ["pueblo", "aldea", "villa", "caserio", "pueblito", "rural", "campo", "plaza", "iglesia", "calle", "casas", "almacen", "huerto", "camino de tierra", "afueras", "comunidad"],
  "descripcion": "Pueblo recorrible a pie de calle sobre un entorno: plaza con iglesia, calle principal y secundarias con curvas, fachada continua y almacenes en el centro, parcelas con jardín y afueras dispersas con huertos, cercos y caminos de tierra que se pierden en el campo; autos, personas, farolas y ventanas que se encienden con la hora.",
  "dimensiones": {"ancho": 300, "fondo": 300, "alto": 20, "nota": "pueblo: ~150 m de radio construido (caserío ~95, villa ~220) dentro de un entorno de 750–1050 m de alcance; plaza de 32 m"},
  "apoyo": "centro de la plaza, en el suelo; aceras a +0,15",
  "requiere": ["casa", "parcela", "arbol", "vegetacion", "farola", "plaza", "iglesia", "edificio_pueblo", "entorno", "persona", "auto"],
  "motor": ["vm-3d.js", "vm-utileria.js"],
  "parametros": {
    "tamano": {"defecto": "pueblo", "tipo": "texto", "opciones": ["caserio", "pueblo", "villa"]},
    "casas": {"defecto": null, "tipo": "numero|null"},
    "semilla": {"defecto": 1, "tipo": "numero"},
    "caracter": {"defecto": "tradicional", "tipo": "texto", "opciones": ["tradicional", "moderno"]},
    "sobre": {"defecto": "campo", "tipo": "api de entorno|texto", "opciones": ["campo", "costa", "desierto", "nieve", "bosque", "montana"]},
    "terreno": {"defecto": null, "tipo": "api de terreno|texto|null"},
    "alturaEn": {"defecto": null, "tipo": "funcion (x, z) → y|null"},
    "hora": {"defecto": null, "tipo": "texto|numero|null"},
    "centro": {"defecto": null, "tipo": "texto|null", "opciones": ["fuente", "quiosco", "monumento"]},
    "iglesia": {"defecto": null, "tipo": "texto|false|null", "opciones": ["colonial", "piedra", "madera"]},
    "civicos": {"defecto": true, "tipo": "booleano"},
    "estacion_tren": {"defecto": false, "tipo": "booleano"},
    "arboles": {"defecto": 0.6, "tipo": "numero 0-1"},
    "autos": {"defecto": null, "tipo": "numero|null"},
    "habitantes": {"defecto": null, "tipo": "numero|null"},
    "estacion": {"defecto": null, "tipo": "texto|null", "opciones": ["primavera", "verano", "otono", "invierno"]},
    "foco": {"defecto": null, "tipo": "[x, z]|null"},
    "radioFoco": {"defecto": 45, "tipo": "numero"},
    "vivas": {"defecto": 6, "tipo": "numero|lista"},
    "luces": {"defecto": "auto", "tipo": "texto", "opciones": ["auto", "manual"]},
    "ventanas": {"defecto": 0, "tipo": "numero 0-1"},
    "farolas": {"defecto": 0, "tipo": "numero 0-1"},
    "viento": {"defecto": 0.3, "tipo": "numero"}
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
    {"titulo": "caserío · aérea", "opciones": {"preset": "caserio", "semilla": 3}, "vista": {"az": 35, "el": 30, "dist": 260}},
    {"titulo": "pueblo · aérea", "opciones": {"semilla": 4}, "vista": {"az": 30, "el": 32, "dist": 380}},
    {"titulo": "pueblo · noche", "opciones": {"semilla": 4, "hora": "noche"}, "vista": {"az": 30, "el": 28, "dist": 300}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema, G = K.G, B = VMBiblioteca;
  const clamp = K.clamp, mz = K.mezcla, sem = op.semilla | 0;
  const h = (n, s) => K.hash(n, sem * 7919 + (s || 0));
  const rr = K.aleatorio(sem * 101 + 7);
  const g = new THREE.Group(); g.name = "pueblo";
  const ctx = { en: V, tema: T, agregar: false };
  const trad = op.caracter !== "moderno";
  const AA = 0.15, YC = 0.012;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const TAMS = {
    caserio: { obj: 15, plaza: 22, R1: 30, R2: 58, R3: 95, sec: 1, ramas: 0, hab: 6, autos: 3 },
    pueblo: { obj: 60, plaza: 32, R1: 56, R2: 100, R3: 150, sec: 4, ramas: 0, hab: 12, autos: 8 },
    villa: { obj: 160, plaza: 40, R1: 95, R2: 165, R3: 230, sec: 7, ramas: 6, hab: 22, autos: 16 },
  };
  const tamano = TAMS[op.tamano] ? op.tamano : "pueblo";
  const TM = Object.assign({}, TAMS[tamano]);
  const vientoIni = op.viento === undefined || op.viento === null ? 0.3 : op.viento;

  // ================================================================ lugar: entorno, terreno y altura del suelo
  let ent = op.sobre && typeof op.sobre === "object" && op.sobre.radioSeguro ? op.sobre : null;
  const lugar = typeof op.sobre === "string" ? op.sobre : "campo";
  const Rnec = TM.R3 + 35;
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
  const estacion = op.estacion || (/nieve|montana/.test(lugar) ? "invierno" : "verano");
  const calido = /costa|desierto/.test(lugar), frio = /nieve|montana|bosque/.test(lugar);
  let ter = op.terreno && typeof op.terreno === "object" && op.terreno.alturaEn ? op.terreno : null;
  if (!ter && typeof op.terreno === "string" && B.meta("terreno")) {
    ter = B.crear("terreno", Object.assign({}, ctx, { entorno: ent, tipo: op.terreno, semilla: sem })).api; g.add(ter.grupo);
  }
  if (ter && ter.aplanar) ter.aplanar({ centro: [0, 0], radio: TM.R2 + 10, nivel: null, borde: Math.max(35, TM.R3 * 0.3) });
  const H = typeof op.alturaEn === "function" ? op.alturaEn : ter ? (x, z) => ter.alturaEn(x, z) : (x, z) => ent.alturaSuelo(x, z);
  const nivel = H(0, 0);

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

  // ================================================================ plaza (origen) e iglesia
  const acP = trad ? 1.9 : 2.2;
  const bocasPlaza = tamano === "caserio" ? ["+x", "-x"] : ["+x", "-x", "+z"];
  const plazaG = B.crear("plaza", Object.assign({}, ctx, { ancho: TM.plaza, centro: op.centro || (trad ? "fuente" : "monumento"), bocas: bocasPlaza,
    carriles: 2, anchoCarril: 3, acera: acP, calzada: trad ? "adoquin" : "asfalto", pavimento: "losas", especie: calido ? "palmera" : "frondoso",
    estacion, semilla: sem, viento: vientoIni, nivel: op.farolas || 0 }));
  plazaG.position.y = nivel; g.add(plazaG);
  const plaza = plazaG.api, Ex = plaza.medidas.exterior[0] / 2, Ez = plaza.medidas.exterior[1] / 2;
  const obst = [];                                          // rectángulos ocupados (OBB)
  const obb = (cx, cz, ux, uz, hw, hd) => ({ cx, cz, ux, uz, hw, hd });
  obst.push(obb(0, 0, 1, 0, Ex + 0.2, Ez + 0.2));
  let iglesia = null;
  const tipoIg = op.iglesia === false ? null : op.iglesia || (tamano === "caserio" ? "madera" : frio ? "madera" : trad ? "colonial" : "piedra");
  if (tipoIg) {
    const ig = B.crear("iglesia", Object.assign({}, ctx, tamano === "caserio" ? { preset: "capilla" } : { variante: tipoIg }, { semilla: sem }));
    const md = ig.api.medidas, hu = md.huella;
    ig.position.set(-(hu.xMin + hu.xMax) / 2, nivel, -Ez - md.frente); g.add(ig); iglesia = ig.api;
    obst.push(obb(ig.position.x + (hu.xMin + hu.xMax) / 2, ig.position.z + (hu.zMin + hu.zMax) / 2, 1, 0, (hu.xMax - hu.xMin) / 2 + 0.4, (hu.zMax - hu.zMin) / 2 + 0.2));
  }
  const edificios = {};
  function civico(variante, pos, f, extra) {
    const e = B.crear("edificio_pueblo", Object.assign({}, ctx, { variante, semilla: sem + variante.length }, extra || {}));
    const md = e.api.medidas, gir = giroDe(f);
    e.position.set(pos[0] - f[0] * md.frente, H(pos[0], pos[1]), pos[1] - f[1] * md.frente); e.rotation.y = gir; g.add(e);
    const hu = md.huella, cxl = (hu.xMin + hu.xMax) / 2, czl = (hu.zMin + hu.zMax) / 2;
    const c = Math.cos(gir), s = Math.sin(gir);
    obst.push(obb(e.position.x + cxl * c + czl * s, e.position.z - cxl * s + czl * c, c, -s, (hu.xMax - hu.xMin) / 2 + 0.3, (hu.zMax - hu.zMin) / 2 + 0.3));
    edificios[variante] = e.api; return e.api;
  }
  if (op.civicos !== false && tamano !== "caserio") civico("municipalidad", [Ex, -(Ez + 3.1 + acP) / 2 - 0.4], [-1, 0], { texto: op.textoMunicipalidad || null });

  // ================================================================ red de calles
  const CL = { principal: { w: 3.0, ac: acP }, secundaria: { w: 2.7, ac: trad ? 1.5 : 1.8 } };
  const calles = [], rejilla = new Map(), CEL = 10;
  const clave = (i, j) => i * 73856093 ^ j * 19349663;
  function indexar(c) { c.pts.forEach((p, k) => { const kk = clave(Math.floor(p[0] / CEL), Math.floor(p[1] / CEL)); (rejilla.get(kk) || rejilla.set(kk, []).get(kk)).push(c.id, k); }); }
  function* cerca(x, z, rad) {
    const i0 = Math.floor((x - rad) / CEL), i1 = Math.floor((x + rad) / CEL), j0 = Math.floor((z - rad) / CEL), j1 = Math.floor((z + rad) / CEL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const L = rejilla.get(clave(i, j)); if (L) for (let q = 0; q < L.length; q += 2) yield [L[q], L[q + 1]]; }
  }
  function margenEn(c, k) { const s = c.s[k]; return s < c.sU ? c.ac : s < c.sP ? 1.1 : 1.0; }
  function libre(x, z, extra) {               // ¿el punto (x, z) queda fuera de calzadas, aceras y bermas (+extra)?
    for (const [id, k] of cerca(x, z, 9)) { const c = calles[id], p = c.pts[k]; if (Math.hypot(x - p[0], z - p[1]) < c.w + margenEn(c, k) + extra) return false; }
    return true;
  }
  function lejos(x, z, d, excl) { for (const [id, k] of cerca(x, z, d)) { if (id === excl) continue; const p = calles[id].pts[k]; if (Math.hypot(x - p[0], z - p[1]) < d) return false; } return true; }
  function trazar(p0, d0, largo, k, recto) {
    const r = K.aleatorio(sem * 977 + k * 31);
    let th = Math.atan2(d0[1], d0[0]), x = p0[0], z = p0[1], dth = 0;
    const ctrl = [[x, z]];
    for (let L = 0; L < largo - 0.01; L += 10) {
      const paso = Math.min(10, largo - L);
      if (L >= recto) {
        const u = clamp((Math.hypot(x, z) - TM.R1 * 0.7) / (TM.R3 - TM.R1 * 0.7), 0, 1);
        dth = dth * 0.55 + (r() - 0.5) * 2 * (1.2 + 8 * u) * G;
        const thr = Math.atan2(z, x), dif = Math.atan2(Math.sin(thr - th), Math.cos(thr - th));
        th += dth + clamp(dif, -0.7, 0.7) * 0.07;
      }
      x += Math.cos(th) * paso; z += Math.sin(th) * paso; ctrl.push([x, z]);
    }
    const curva = new THREE.CatmullRomCurve3(ctrl.map((p) => V3(p[0], 0, p[1])), false, "centripetal");
    return curva.getSpacedPoints(Math.max(2, Math.round(largo / 1.5))).map((v) => [v.x, v.z]);
  }
  const recortar = (pts, R) => { const i = pts.findIndex((p) => Math.hypot(p[0], p[1]) > R); return i < 0 ? pts : pts.slice(0, Math.max(2, i)); };
  function sDonde(c, r) { for (let k = 0; k < c.pts.length; k++) if (Math.hypot(c.pts[k][0], c.pts[k][1]) > r) return c.s[k]; return c.largo; }
  function nuevaCalle(pts, clase, info) {
    const n = pts.length, s = [0], Tg = [], Nn = [];
    for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      Tg.push([(b[0] - a[0]) / L, (b[1] - a[1]) / L]); Nn.push([-(b[1] - a[1]) / L, (b[0] - a[0]) / L]);
    }
    const c = Object.assign({ id: calles.length, clase, pts, s, Tg, Nn, largo: s[n - 1], w: CL[clase].w, ac: CL[clase].ac, hijos: [],
      inicioAcera: { 1: 0, "-1": 0 }, inicioLotes: { 1: 0.4, "-1": 0.4 }, gaps: { 1: [], "-1": [] }, esquinas: [] }, info);
    c.sU = sDonde(c, clase === "principal" ? TM.R2 : (TM.R1 + TM.R2) / 2);
    c.sP = trad ? c.sU : Math.max(c.sU, sDonde(c, TM.R3 - 10));
    calles.push(c); indexar(c); return c;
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
  const Rcamino = Rlim - 4;
  nuevaCalle(recortar(trazar([-Ex, 0], [-1, 0], Rcamino - Ex + 2, 1, 32), Rcamino), "principal", { nombre: "principal_oeste", plaza: "-x" });
  nuevaCalle(recortar(trazar([Ex, 0], [1, 0], Rcamino - Ex + 2, 2, 32), Rcamino), "principal", { nombre: "principal_este", plaza: "+x" });
  if (bocasPlaza.includes("+z")) nuevaCalle(recortar(trazar([0, Ez], [0, 1], Math.min(Rcamino, TM.R3 * 1.15) - Ez, 3, 26), Rcamino), "principal", { nombre: "calle_sur", plaza: "+z" });
  function ramificar(padres, cuantas, sMin, rMax, k0) {
    let hechas = 0;
    for (let intento = 0; intento < 90 && hechas < cuantas; intento++) {
      const P = padres[Math.floor(rr() * padres.length)];
      const sMax = Math.min(P.largo * 0.65, P.s[P.pts.findIndex((p) => Math.hypot(p[0], p[1]) > rMax)] || P.largo * 0.65);
      if (sMax < sMin + 5) continue;
      const s0 = sMin + rr() * (sMax - sMin);
      if (P.hijos.some((j) => Math.abs(j.s0 - s0) < 44)) continue;
      const lado = rr() < 0.5 ? 1 : -1, m = muestra(P, s0), ang = lado * (90 + (rr() - 0.5) * 36) * G;
      const dc = [m.t[0] * Math.cos(ang) - m.t[1] * Math.sin(ang), m.t[0] * Math.sin(ang) + m.t[1] * Math.cos(ang)];
      const largo = Math.min(Rcamino, TM.R3 * (0.95 + rr() * 0.3)) - Math.hypot(m.p[0], m.p[1]) * 0.25;
      let pts = recortar(trazar(m.p, dc, largo, 10 + k0 + intento, 22), Rcamino), corte = pts.length;
      for (let i = 0; i < pts.length; i++) {
        if (i * 1.5 < 20) continue;
        const p = pts[i];
        if ((Math.abs(p[0]) < Ex + 24 && Math.abs(p[1]) < Ez + 24) || !lejos(p[0], p[1], 32, i * 1.5 < 42 ? P.id : -1)) { corte = i - 14; break; }
      }
      if (corte * 1.5 < 48) continue;
      pts = pts.slice(0, corte);
      const c = nuevaCalle(pts, "secundaria", { nombre: "calle_" + calles.length, padre: P.id, s0, lado });
      P.hijos.push({ s0, lado, hijo: c.id }); hechas++;
    }
  }
  const nPrincipales = calles.length;
  ramificar(calles.slice(), TM.sec - (bocasPlaza.includes("+z") ? 1 : 0), 28, TM.R2 * 0.95, 0);
  if (TM.ramas) ramificar(calles.slice(nPrincipales), TM.ramas, 24, TM.R2 * 1.1, 500);

  // ---------------------------------------------------------------- esquinas: curvas de bordillo en los cruces
  function filete(c, di, wi, aci, dj, wj, acj) {
    const ni = [-di[1], di[0]], nj = [-dj[1], dj[0]], rc = Math.max(aci, acj) + 1.2;
    const sol = (rad) => {
      const rx = -(wj + rad) * nj[0] - (wi + rad) * ni[0], rz = -(wj + rad) * nj[1] - (wi + rad) * ni[1];
      const det = di[0] * -dj[1] + dj[0] * di[1];
      return [(rx * -dj[1] + dj[0] * rz) / det, (di[0] * rz - di[1] * rx) / det];
    };
    if (Math.abs(di[0] * -dj[1] + dj[0] * di[1]) < 0.25) return null;
    const [a, b] = sol(rc), [a0, b0] = sol(0);
    if (a < 0 || b < 0) return null;
    const C = [c[0] + a * di[0] + (wi + rc) * ni[0], c[1] + a * di[1] + (wi + rc) * ni[1]];
    const Ti = [c[0] + a * di[0] + wi * ni[0], c[1] + a * di[1] + wi * ni[1]], Tj = [c[0] + b * dj[0] - wj * nj[0], c[1] + b * dj[1] - wj * nj[1]];
    const X = [c[0] + a0 * di[0] + wi * ni[0], c[1] + a0 * di[1] + wi * ni[1]];
    const t0 = Math.atan2(Ti[1] - C[1], Ti[0] - C[0]); let da = Math.atan2(Tj[1] - C[1], Tj[0] - C[0]) - t0;
    while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const n = Math.max(3, Math.ceil(Math.abs(da) / (9 * G))), curva = [], interior = [];
    for (let k = 0; k <= n; k++) { const t = t0 + da * k / n, ri = rc - (aci + (acj - aci) * k / n); curva.push([C[0] + rc * Math.cos(t), C[1] + rc * Math.sin(t)]); interior.push([C[0] + ri * Math.cos(t), C[1] + ri * Math.sin(t)]); }
    return { a, b, curva, interior, X };
  }
  for (const P of calles) for (const j of P.hijos) {
    const C = calles[j.hijo], m = muestra(P, j.s0);
    const conAcera = j.s0 < P.sU - 4;
    const brazos = [{ d: m.t, w: P.w, ac: P.ac, q: "ade" }, { d: [-m.t[0], -m.t[1]], w: P.w, ac: P.ac, q: "atr" }, { d: C.Tg[0], w: C.w, ac: C.ac, q: "hijo" }];
    brazos.forEach((b) => { b.ang = Math.atan2(b.d[1], b.d[0]); });
    brazos.sort((a, b) => a.ang - b.ang);
    const kh = brazos.findIndex((b) => b.q === "hijo");
    const sig = brazos[(kh + 1) % 3], ant = brazos[(kh + 2) % 3];
    if (!conAcera) { C.inicioAcera[1] = C.inicioAcera[-1] = P.w + 1.5; C.inicioLotes[1] = C.inicioLotes[-1] = P.w + 2.5;
      P.gaps[j.lado].push([j.s0 - C.w - 2.5, j.s0 + C.w + 2.5]); continue; }
    const f1 = filete(m.p, C.Tg[0], C.w, C.ac, sig.d, sig.w, sig.ac);     // izquierda del hijo (+n) con el brazo siguiente
    const f2 = filete(m.p, ant.d, ant.w, ant.ac, C.Tg[0], C.w, C.ac);     // brazo anterior con la derecha del hijo (−n)
    let dAde = C.w + 2, dAtr = C.w + 2;
    if (f1) { C.inicioAcera[1] = f1.a; C.inicioLotes[1] = f1.a + 0.4; if (sig.q === "ade") dAde = f1.b; else dAtr = f1.b; C.esquinas.push(f1); }
    else { C.inicioAcera[1] = P.w + P.ac; C.inicioLotes[1] = P.w + P.ac + 0.4; }
    if (f2) { C.inicioAcera[-1] = f2.b; C.inicioLotes[-1] = f2.b + 0.4; if (ant.q === "ade") dAde = f2.a; else dAtr = f2.a; C.esquinas.push(f2); }
    else { C.inicioAcera[-1] = P.w + P.ac; C.inicioLotes[-1] = P.w + P.ac + 0.4; }
    P.gaps[j.lado].push([j.s0 - dAtr, j.s0 + dAde]);
    j.gap = [j.s0 - dAtr, j.s0 + dAde];
  }

  // ---------------------------------------------------------------- geometría de calles
  function muestrasEntre(c, a, b) { const r = [a]; for (const s of c.s) if (s > a + 0.05 && s < b - 0.05) r.push(s); r.push(b); return r; }
  const Y = (x, z, dy) => H(x, z) + dy;
  function cinta(Q, c, a, b, o0, o1, dy) {
    const ss = muestrasEntre(c, a, b), up = V3(0, 1, 0);
    for (let i = 0; i < ss.length - 1; i++) {
      const m0 = muestra(c, ss[i]), m1 = muestra(c, ss[i + 1]);
      const P = (m, o) => { const x = m.p[0] + m.n[0] * o, z = m.p[1] + m.n[1] * o; return V3(x, Y(x, z, dy), z); };
      Q.quad(P(m0, o0), P(m0, o1), P(m1, o1), P(m1, o0), up);
    }
  }
  function restar(iv, gaps) {
    let r = [iv];
    for (const gp of gaps) { const n = []; for (const [a, b] of r) { if (gp[1] <= a || gp[0] >= b) n.push([a, b]); else { if (gp[0] > a) n.push([a, gp[0]]); if (gp[1] < b) n.push([gp[1], b]); } } r = n; }
    return r.filter(([a, b]) => b - a > 0.3);
  }
  function vereda(c, lado, a, b) {
    const top = capa("acera", 2), bor = capa("bord", 1), ss = muestrasEntre(c, a, b), up = V3(0, 1, 0);
    const P = (m, o, dy) => { const x = m.p[0] + lado * m.n[0] * o, z = m.p[1] + lado * m.n[1] * o; return V3(x, Y(x, z, dy), z); };
    for (let i = 0; i < ss.length - 1; i++) {
      const m0 = muestra(c, ss[i]), m1 = muestra(c, ss[i + 1]), nAf = V3(lado * m0.n[0], 0, lado * m0.n[1]);
      top.quad(P(m0, c.w, AA), P(m0, c.w + c.ac, AA), P(m1, c.w + c.ac, AA), P(m1, c.w, AA), up);
      bor.quad(P(m0, c.w, YC - 0.01), P(m1, c.w, YC - 0.01), P(m1, c.w, AA), P(m0, c.w, AA), nAf.clone().negate());
      bor.quad(P(m0, c.w + c.ac, -0.02), P(m1, c.w + c.ac, -0.02), P(m1, c.w + c.ac, AA), P(m0, c.w + c.ac, AA), nAf);
    }
    for (const [s, sg] of [[a, -1], [b, 1]]) { const m = muestra(c, s); bor.quad(P(m, c.w, YC - 0.01), P(m, c.w + c.ac, -0.02), P(m, c.w + c.ac, AA), P(m, c.w, AA), V3(sg * m.t[0], 0, sg * m.t[1])); }
  }
  const camino = { P: [], N: [], UV: [], C: [], I: [] };
  function tierra(c, a, b, ancho) {
    const ss = []; for (let s = a; s < b; s += 2.5) ss.push(s); ss.push(b);
    const base = camino.P.length / 3, fin = Math.min(40, (b - a) * 0.4);
    ss.forEach((s, i) => {
      const m = muestra(c, s), w2 = ancho * (1 + 0.1 * Math.sin(s * 0.11 + c.id)), al = clamp((s - a) / 8, 0, 1) * clamp((b - s) / fin, 0, 1);
      for (const sg of [-1, 1]) { const x = m.p[0] + sg * m.n[0] * w2, z = m.p[1] + sg * m.n[1] * w2; camino.P.push(x, Y(x, z, 0.03), z); camino.N.push(0, 1, 0); camino.UV.push(sg < 0 ? 0 : 1, s / 6); camino.C.push(1, 1, 1, al); }
      if (i > 0) { const q = base + 2 * i; camino.I.push(q - 2, q, q - 1, q - 1, q, q + 1); }
    });
  }
  for (const c of calles) {
    const qc = capa("calz", trad ? 1.6 : 8);
    cinta(qc, c, 0, c.sP, -c.w, c.w, YC);
    for (const lado of [1, -1]) for (const [a, b] of restar([c.inicioAcera[lado], c.sU], c.gaps[lado])) vereda(c, lado, a, b);
    for (const f of c.esquinas) {
      const yf = (x, z) => Y(x, z, YC);
      tapa(qc, [].concat(f.curva, [f.X]), yf);
      const pol = f.curva.concat(f.interior.slice().reverse()), top = capa("acera", 2), bor = capa("bord", 1);
      tapa(top, pol, (x, z) => Y(x, z, AA));
      for (let k = 0; k < f.curva.length - 1; k++) {
        const p = f.curva[k], q = f.curva[k + 1], pi = f.interior[k], qi = f.interior[k + 1];
        const nd = V3(p[0] - pi[0], 0, p[1] - pi[1]);
        bor.quad(V3(p[0], Y(p[0], p[1], YC - 0.01), p[1]), V3(q[0], Y(q[0], q[1], YC - 0.01), q[1]), V3(q[0], Y(q[0], q[1], AA), q[1]), V3(p[0], Y(p[0], p[1], AA), p[1]), nd);
        bor.quad(V3(pi[0], Y(pi[0], pi[1], -0.02), pi[1]), V3(qi[0], Y(qi[0], qi[1], -0.02), qi[1]), V3(qi[0], Y(qi[0], qi[1], AA), qi[1]), V3(pi[0], Y(pi[0], pi[1], AA), pi[1]), nd.clone().negate());
      }
    }
    if (c.padre !== undefined && c.esquinas.length) {
      const s0 = Math.max(c.inicioAcera[1], c.inicioAcera[-1]) + 0.5, li = capa("linea", 1);
      for (let o = -c.w + 0.45; o < c.w - 0.3; o += 0.9) cinta(li, c, s0, s0 + 2.6, o, o + 0.45, YC + 0.004);
    }
    if (!trad && c.clase === "principal") { const li = capa("linea", 1); for (let s = 4; s < c.sP - 4; s += 9) cinta(li, c, s, s + 4, -0.07, 0.07, YC + 0.004); }
    const anchoT = c.clase === "principal" ? 2.6 : 2.1;
    tierra(c, Math.max(0, c.sP - 6), c.largo, anchoT);
  }

  // ================================================================ lotes: candidatos, orden y aceptación
  const R1 = TM.R1, R2 = TM.R2, R3 = TM.R3;
  const zonaDe = (r) => (r < R1 ? 0 : r < R2 ? 1 : r < R3 ? 2 : 3);
  const cands = [];
  const muroN = (T.paleta.muro || [1, 2, 3, 4, 5, 6, 7]).length, techoN = (T.paleta.techo || [1, 2, 3, 4, 5]).length;
  function lote(F, f, ancho, fondo, extra) {
    const u = [-f[1], f[0]], d = [-f[0], -f[1]];
    return Object.assign({ F, f, u, ancho, fondo, cx: F[0] + d[0] * fondo / 2, cz: F[1] + d[1] * fondo / 2 }, extra);
  }
  // fachadas de la plaza
  for (const fr of plaza.medidas.frentes) {
    const L = Math.hypot(fr.b[0] - fr.a[0], fr.b[1] - fr.a[1]), dir = [(fr.b[0] - fr.a[0]) / L, (fr.b[1] - fr.a[1]) / L];
    let s = 0, k = 0;
    while (s < L - 4.5) {
      let w = 6.5 + h(k * 7 + fr.a[0] * 3 + fr.a[1], 11) * 2.5; if (L - s - w < 5) w = L - s;
      const sm = s + w / 2, F = [fr.a[0] + dir[0] * sm, fr.a[1] + dir[1] * sm];
      cands.push(lote(F, fr.mira, w, 10.5, { zona: 0, r: Math.hypot(F[0], F[1]) * 0.5, tipo: "fachada", plaza: true, k: cands.length, borde: s < 0.1 || s + w > L - 0.1, sA: s, sB: s + w, dir }));
      s += w; k++;
    }
  }
  // a lo largo de las calles
  for (const c of calles) for (const lado of [1, -1]) {
    const tramos = restar([c.inicioLotes[lado], c.largo - 4], c.gaps[lado].map((gp) => [gp[0] - 0.3, gp[1] + 0.3]));
    for (const [a, b] of tramos) {
      let s = a, k = 0;
      while (s < b - 4) {
        const m0 = muestra(c, s + 3), r0 = Math.hypot(m0.p[0], m0.p[1]), zona = zonaDe(r0);
        if (zona === 3) break;
        const hh = h(c.id * 1000 + k * 2 + (lado > 0 ? 0 : 1), 21);
        let tipo, ancho, fondo, hueco;
        if (zona === 0) { tipo = "fachada"; ancho = 6.5 + hh * 2.5; fondo = 10.5; hueco = 0; }
        else if (zona === 1) { tipo = "parcela"; ancho = 13 + hh * 4; fondo = 24 + h(k, 22) * 7; hueco = h(k + c.id * 31, 23) < 0.12 + 0.3 * (r0 - R1) / (R2 - R1) ? 5 + h(k, 24) * 10 : 0.6; }
        else { tipo = h(k + c.id * 17, 25) < 0.3 ? "huerto" : "parcela"; ancho = tipo === "huerto" ? 14 + hh * 14 : 16 + hh * 8; fondo = tipo === "huerto" ? 18 + h(k, 26) * 14 : 28 + h(k, 27) * 8; hueco = 5 + h(k, 28) * 18; }
        if (s + ancho > b) { if (zona === 0 && b - s > 5.2) ancho = b - s; else break; }
        const m = muestra(c, s + ancho / 2), conAcera = s + ancho / 2 < c.sU;
        const off = conAcera ? c.w + c.ac : c.w + (zona === 2 ? 2.8 : 1.8);
        if (zona === 0 && !conAcera) { tipo = "parcela"; }
        const F = [m.p[0] + lado * m.n[0] * off, m.p[1] + lado * m.n[1] * off], f = [-lado * m.n[0], -lado * m.n[1]];
        cands.push(lote(F, f, ancho, fondo, { zona: zonaDe(Math.hypot(F[0], F[1])), r: Math.hypot(F[0], F[1]), tipo, conAcera, calle: c.id, lado, sA: s, sB: s + ancho, k: cands.length,
          tA: k === 0 && (c.inicioLotes[lado] > a - 0.01 || c.gaps[lado].some((gp) => Math.abs(gp[1] + 0.3 - a) < 0.05)), tB: false }));
        s += ancho + hueco; k++;
      }
      // el último lote del tramo, si el tramo termina en un cruce, queda en esquina
      const ult = cands[cands.length - 1];
      if (ult && ult.calle === c.id && ult.lado === lado && c.gaps[lado].some((gp) => Math.abs(gp[0] - 0.3 - b) < 0.05) && b - ult.sB < 2) ult.tB = true;
    }
  }
  // escuela: primer hueco del centro-medio a lo largo de la calle sur o de la primera secundaria
  const reservas = [];
  if (op.civicos !== false && tamano !== "caserio") {
    const c = calles.find((x) => x.nombre === "calle_sur") || calles[nPrincipales] || calles[0];
    const s = Math.max(c.inicioLotes[1], sDonde(c, R1 * 0.85)), m = muestra(c, s + 15), off = c.w + (s + 15 < c.sU ? c.ac : 2);
    reservas.push({ tipo: "escuela", F: [m.p[0] + m.n[0] * (off + 2.5), m.p[1] + m.n[1] * (off + 2.5)], f: [-m.n[0], -m.n[1]], ancho: 30, fondo: 22 });
  }
  if (op.estacion_tren && tamano !== "caserio") {
    const c = calles[1], s = sDonde(c, R2 + 8), m = muestra(c, s);
    reservas.push({ tipo: "estacion", F: [m.p[0] - m.n[0] * (c.w + 3), m.p[1] - m.n[1] * (c.w + 3)], f: [m.n[0], m.n[1]], ancho: 64, fondo: 22 });
  }
  // aceptación
  function choca(a, b) {
    const ejes = [[a.ux, a.uz], [-a.uz, a.ux], [b.ux, b.uz], [-b.uz, b.ux]], dx = b.cx - a.cx, dz = b.cz - a.cz;
    for (const e of ejes) {
      const ra = a.hw * Math.abs(e[0] * a.ux + e[1] * a.uz) + a.hd * Math.abs(-e[0] * a.uz + e[1] * a.ux);
      const rb = b.hw * Math.abs(e[0] * b.ux + e[1] * b.uz) + b.hd * Math.abs(-e[0] * b.uz + e[1] * b.ux);
      if (Math.abs(dx * e[0] + dz * e[1]) > ra + rb) return false;
    }
    return true;
  }
  const obbDe = (L, enc) => obb(L.cx, L.cz, L.u[0], L.u[1], L.ancho / 2 - (enc || 0), L.fondo / 2 - (enc || 0));
  function cabe(L, enc) {
    const d = [-L.f[0], -L.f[1]];
    for (const su of [-0.5, 0, 0.5]) for (const sd of [0.04, 0.5, 0.97]) {
      const x = L.F[0] + L.u[0] * su * (L.ancho - 0.8) + d[0] * sd * L.fondo, z = L.F[1] + L.u[1] * su * (L.ancho - 0.8) + d[1] * sd * L.fondo;
      if (Math.hypot(x, z) > Rlim - 8) return false;
      if (!libre(x, z, sd < 0.1 ? -0.1 : 0.2)) return false;
    }
    const o = obbDe(L, enc === undefined ? 0.15 : enc);
    for (const q of obst) if (choca(o, q)) return false;
    return true;
  }
  for (const R of reservas) {
    const L = lote(R.F, R.f, R.ancho, R.fondo, {});
    if (cabe(L, 0)) { const e = civico(R.tipo, R.F, R.f, R.tipo === "estacion" ? { largoVia: 70 } : {}); void e; }
  }
  const objetivo = Math.round(op.casas || TM.obj * (0.92 + 0.16 * h(1, 1)));
  const cupo = [Math.round(objetivo * 0.5), Math.round(objetivo * 0.33), 0]; cupo[2] = objetivo - cupo[0] - cupo[1];
  cands.sort((a, b) => a.zona - b.zona || a.r - b.r);
  const lotes = [];
  let resto = 0;
  for (let z = 0; z <= 2; z++) {
    let n = cupo[z] + resto;
    for (const L of cands) {
      if (L.zona !== z) continue;
      const esCasa = L.tipo !== "huerto";
      if (esCasa && n <= 0) { if (z === 2 && h(L.k, 40) < 0.45) L.tipo = "huerto"; else continue; }
      if (!cabe(L, L.tipo === "fachada" ? 0.3 : 0.15)) continue;
      obst.push(L.tipo === "fachada" ? obb(L.F[0] - L.f[0] * 3.5, L.F[1] - L.f[1] * 3.5, L.u[0], L.u[1], L.ancho / 2 - 0.05, 3.5) : obbDe(L, 0));
      if (L.tipo === "fachada") obst.push(obb(L.cx, L.cz, L.u[0], L.u[1], L.ancho / 2 - 0.6, L.fondo / 2 - 0.4));
      lotes.push(L); if (L.tipo !== "huerto") n--;
    }
    resto = Math.max(0, n);
  }

  // ================================================================ casas: crear, vivas o para fundir
  const foco = op.foco || [0, Ez * 0.4], rFoco = op.radioFoco || 45;
  const lotesCasa = lotes.filter((L) => L.tipo !== "huerto");
  lotesCasa.sort((a, b) => a.r - b.r);
  const porFoco = lotesCasa.map((L, i) => [i, Math.hypot(L.F[0] - foco[0], L.F[1] - foco[1])]).sort((a, b) => a[1] - b[1]);
  const vivas = new Set(Array.isArray(op.vivas) ? op.vivas : porFoco.slice(0, op.vivas === undefined || op.vivas === null ? 6 : op.vivas).map((x) => x[0]));
  const casas = [], porFundir = [], ventanasF = [];
  const minH = (L) => { let y = Infinity; const d = [-L.f[0], -L.f[1]]; for (const su of [-0.5, 0.5]) for (const sd of [0, 1]) { const x = L.F[0] + L.u[0] * su * L.ancho + d[0] * sd * L.fondo, z = L.F[1] + L.u[1] * su * L.ancho + d[1] * sd * L.fondo; y = Math.min(y, H(x, z)); } return y; };
  const variantesMedio = trad ? ["unifamiliar", "unifamiliar", "cabana", "dos_pisos"] : ["unifamiliar", "dos_pisos", "dos_pisos", "unifamiliar"];
  lotesCasa.forEach((L, i) => {
    const viva = vivas.has(i), cercaF = Math.hypot(L.F[0] - foco[0], L.F[1] - foco[1]) < rFoco, hh = h(i, 50);
    const gir = giroDe(L.f);
    let api = null, par = null, grupo, variante;
    if (L.tipo === "fachada") {
      const cercaPlaza = L.plaza || L.r < Math.max(Ex, Ez) + 22;
      const esquina = L.tA || L.tB || (L.plaza && L.borde);
      variante = trad ? (esquina && hh < 0.75 ? "almacen" : cercaPlaza && hh < 0.28 ? "almacen" : hh < 0.72 ? "antigua" : "adosada") : (esquina && hh < 0.6 ? "almacen" : hh < 0.25 ? "almacen" : "adosada");
      const o = { variante, ancho: L.ancho - 0.04, fondo: variante === "adosada" ? 9 : 10, semilla: sem * 131 + i, muros: Math.floor(h(i, 51) * muroN), colorTecho: Math.floor(h(i, 52) * techoN),
        canaletas: cercaF, detalle: viva || cercaF ? "alto" : "bajo", ocupacion: 0.55 + 0.35 * h(i, 53), balcones: h(i, 54) < 0.5, postigos: h(i, 55) < 0.6 };
      if (variante === "almacen") {
        let lado = null;
        const xL = [Math.cos(gir), -Math.sin(gir)];
        if (L.plaza && L.borde) { const haciaFin = L.sA < 0.1 ? -1 : 1; lado = (xL[0] * L.dir[0] + xL[1] * L.dir[1]) * haciaFin > 0 ? "I" : "D"; }
        else if (L.tA || L.tB) { const c = calles[L.calle], m = muestra(c, (L.sA + L.sB) / 2), sg = L.tA ? -1 : 1; lado = (xL[0] * m.t[0] + xL[1] * m.t[1]) * sg > 0 ? "I" : "D"; }
        o.esquina = lado || false;
      }
      const cg = B.crear("casa", Object.assign({}, ctx, o)); api = cg.api; grupo = cg;
      const fr = api.medidas.frente;
      cg.position.set(L.F[0] - L.f[0] * fr, minH(L), L.F[1] - L.f[1] * fr); cg.rotation.y = gir;
    } else {
      variante = L.zona === 2 ? (h(i, 56) < 0.55 ? "cabana" : "unifamiliar") : variantesMedio[Math.floor(h(i, 57) * variantesMedio.length)];
      const pg = B.crear("parcela", Object.assign({}, ctx, { ancho: L.ancho, fondo: L.fondo, retiro: 4 + h(i, 58) * 4, semilla: sem * 173 + i, estacion,
        casa: { variante, garaje: false, muros: Math.floor(h(i, 59) * muroN), colorTecho: Math.floor(h(i, 60) * techoN), canaletas: cercaF, detalle: viva || cercaF ? "alto" : "bajo" },
        cerca: L.zona === 2 ? (h(i, 61) < 0.6 ? "madera" : "baja") : trad ? (h(i, 62) < 0.5 ? "madera" : "seto") : (h(i, 63) < 0.5 ? "baja" : "seto"),
        cercaLados: L.zona < 2, arboles: Math.round(clamp((op.arboles === undefined ? 0.6 : op.arboles) * 3 * h(i, 64) + 0.3, 0, 3)),
        detalle: viva || cercaF ? "alto" : "bajo", viento: viva ? vientoIni : 0, nivel: L.conAcera ? AA : 0, buzon: L.zona < 2 }));
      par = pg.api; api = par.casa; grupo = pg;
      pg.position.set(L.F[0], minH(L) + (L.conAcera ? AA : 0), L.F[1]); pg.rotation.y = gir;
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

  // ================================================================ huertos y cercos de campo (geometría propia)
  const plantas = [];                    // [x, y, z, escala, giro, tipo]
  function huerto(L, k) {
    const d = [-L.f[0], -L.f[1]], u = L.u, m = 1.2, sur = capa("surco", 3), mad = capa("madera", 1);
    const P = (su, sd, dy) => { const x = L.F[0] + u[0] * su + d[0] * sd, z = L.F[1] + u[1] * su + d[1] * sd; return V3(x, Y(x, z, dy), z); };
    const W2 = L.ancho / 2 - m, D0 = m, D1 = L.fondo - m, alto = h(k, 80) < 0.35;
    const nS = 8, up = V3(0, 1, 0);
    for (let i = 0; i < nS; i++) for (let j = 0; j < 10; j++) {
      const s0 = -W2 + 2 * W2 * j / 10, s1 = -W2 + 2 * W2 * (j + 1) / 10, d0 = D0 + (D1 - D0) * i / nS, d1 = D0 + (D1 - D0) * (i + 1) / nS;
      sur.quad(P(s0, d0, 0.035), P(s1, d0, 0.035), P(s1, d1, 0.035), P(s0, d1, 0.035), up);
    }
    const filas = Math.floor((L.ancho - 2 * m) / 0.9);
    for (let f = 0; f < filas; f++) for (let q = D0 + 0.5; q < D1 - 0.4; q += alto ? 0.5 : 0.6) {
      const su = -W2 + 0.45 + f * 0.9, p = P(su, q, 0.04);
      if (h(k * 997 + f * 61 + Math.round(q * 10), 81) < 0.12) continue;
      plantas.push([p.x, p.y, p.z, (alto ? 1 : 0.55) * (0.8 + 0.4 * h(f, q * 10 + k)), h(f + k, Math.round(q * 7)) * 6.28, alto ? 1 : 0]);
    }
    // cerco de postes y dos travesaños
    const esquinas = [[-L.ancho / 2 + 0.3, 0.3], [L.ancho / 2 - 0.3, 0.3], [L.ancho / 2 - 0.3, L.fondo - 0.3], [-L.ancho / 2 + 0.3, L.fondo - 0.3]];
    for (let e = 0; e < 4; e++) cercoRecto(mad, P(...esquinas[e], 0), P(...esquinas[(e + 1) % 4], 0), e === 0 ? [0.42, 0.58] : null);
  }
  function cercoRecto(Q, A, Bp, hueco) {
    const L = Math.hypot(Bp.x - A.x, Bp.z - A.z), n = Math.max(1, Math.round(L / 2.4)), ux = (Bp.x - A.x) / L, uz = (Bp.z - A.z) / L;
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
  lotes.forEach((L, k) => { if (L.tipo === "huerto") huerto(L, k); });
  // cercos a lo largo de los caminos rurales (con cortes y donde no hay lotes)
  for (const c of calles) for (const lado of [1, -1]) {
    if (h(c.id * 3 + (lado > 0 ? 1 : 0), 90) < 0.35) continue;
    const off = c.w + 3.2, a0 = Math.max(c.sU + 6, 10), mad = capa("madera", 1);
    let s = a0;
    while (s < c.largo - 30) {
      const largo = 20 + h(Math.round(s), c.id + 91) * 50;
      const pts = [];
      for (let q = s; q <= Math.min(s + largo, c.largo - 30); q += 2.4) {
        const m = muestra(c, q), x = m.p[0] + lado * m.n[0] * off, z = m.p[1] + lado * m.n[1] * off;
        const dentro = obst.some((o) => Math.abs((x - o.cx) * o.ux + (z - o.cz) * o.uz) < o.hw + 0.5 && Math.abs(-(x - o.cx) * o.uz + (z - o.cz) * o.ux) < o.hd + 0.5);
        if (dentro || !libre(x, z, 0.3)) break;
        pts.push(V3(x, H(x, z), z));
      }
      for (let i = 0; i < pts.length - 1; i++) cercoRecto(mad, pts[i], pts[i + 1]);
      s += largo + 12 + h(Math.round(s), c.id + 92) * 40;
    }
  }

  // ================================================================ árboles (instancias): calles, patios, campo, alamedas
  const dens = op.arboles === undefined || op.arboles === null ? 0.6 : op.arboles;
  const arbolesPos = { frondoso: [], conifera: [], joven: [], palmera: [], arbusto: [] };
  const libreDeLotes = (x, z, m) => !obst.some((o) => Math.abs((x - o.cx) * o.ux + (z - o.cz) * o.uz) < o.hw + m && Math.abs(-(x - o.cx) * o.uz + (z - o.cz) * o.ux) < o.hd + m);
  const especieCampo = (k) => (calido ? (h(k, 100) < 0.5 ? "palmera" : "frondoso") : frio ? (h(k, 101) < 0.75 ? "conifera" : "frondoso") : (h(k, 102) < 0.2 ? "conifera" : "frondoso"));
  // patios del centro: un árbol tras algunas casas de fachada
  lotesCasa.forEach((L, i) => {
    if (L.tipo !== "fachada" || h(i, 110) > dens * 0.7) return;
    const d = [-L.f[0], -L.f[1]], x = L.F[0] + d[0] * (L.fondo + 3) + L.u[0] * (h(i, 111) - 0.5) * L.ancho, z = L.F[1] + d[1] * (L.fondo + 3) + L.u[1] * (h(i, 111) - 0.5) * L.ancho;
    if (libre(x, z, 2.5) && libreDeLotes(x, z, 1.2)) arbolesPos[calido && h(i, 112) < 0.4 ? "palmera" : "frondoso"].push([x, H(x, z), z, 0.75 + 0.35 * h(i, 113), h(i, 114) * 6.28]);
  });
  // calles del medio (moderno): arbolitos en la vereda
  if (!trad) for (const c of calles) for (const lado of [1, -1]) for (let s = c.inicioAcera[lado] + 6; s < c.sU - 4; s += 13) {
    const m = muestra(c, s), r = Math.hypot(m.p[0], m.p[1]); if (r < R1 * 0.8 || c.gaps[lado].some((gp) => s > gp[0] - 3 && s < gp[1] + 3)) continue;
    const x = m.p[0] + lado * m.n[0] * (c.w + 0.8), z = m.p[1] + lado * m.n[1] * (c.w + 0.8);
    arbolesPos.joven.push([x, H(x, z) + AA, z, 0.9 + 0.3 * h(Math.round(s), c.id), h(Math.round(s) + 1, c.id) * 6.28]);
  }
  // alamedas a lo largo de algunos caminos de tierra
  for (const c of calles) for (const lado of [1, -1]) {
    if (h(c.id * 7 + (lado > 0 ? 3 : 4), 120) > 0.45) continue;
    const esp = frio ? "conifera" : calido ? "palmera" : (h(c.id, 121) < 0.5 ? "conifera" : "frondoso");
    for (let s = Math.max(c.sU, c.sP) + 10; s < c.largo - 25; s += 8 + h(Math.round(s), c.id + 122) * 3) {
      if (h(Math.round(s), c.id + 123) < 0.12) continue;
      const m = muestra(c, s), off = c.w + 5.2, x = m.p[0] + lado * m.n[0] * off, z = m.p[1] + lado * m.n[1] * off;
      if (!libre(x, z, 2.5) || !libreDeLotes(x, z, 2)) continue;
      arbolesPos[esp].push([x, H(x, z), z, 0.9 + 0.35 * h(Math.round(s), c.id + 124), h(Math.round(s), c.id + 125) * 6.28]);
    }
  }
  // árboles sueltos y bosquecillos en el campo
  const nCampo = Math.round(dens * (tamano === "villa" ? 260 : tamano === "pueblo" ? 170 : 90));
  const rc = K.aleatorio(sem * 313 + 5);
  for (let i = 0, puestos = 0; i < nCampo * 4 && puestos < nCampo; i++) {
    let x, z;
    if (rc() < 0.55) { const a = rc() * 6.283, r = R2 * 0.9 + rc() * (Rlim - 10 - R2 * 0.9); x = Math.cos(a) * r; z = Math.sin(a) * r; }
    else { const a = Math.floor(rc() * 9) * 0.7 + sem, r = R3 * 0.9 + (h(Math.floor(a * 10), 130) * 0.6) * (Rlim - R3); const cx = Math.cos(a) * r, cz = Math.sin(a) * r; x = cx + (rc() - 0.5) * 30; z = cz + (rc() - 0.5) * 30; }
    if (Math.hypot(x, z) > Rlim - 6 || Math.hypot(x, z) < R1) continue;
    if (!libre(x, z, 4) || !libreDeLotes(x, z, 2.5)) continue;
    const esp = rc() < 0.1 ? "arbusto" : especieCampo(i);
    arbolesPos[esp].push([x, H(x, z), z, 0.8 + 0.5 * rc(), rc() * 6.28]); puestos++;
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
      const dir = lado > 0 ? m.t : [-m.t[0], -m.t[1]], k = autos.length;
      const a = B.crear("auto", Object.assign({}, ctx, { variante: vars[Math.floor(h(k, 141) * vars.length)], color: Math.floor(h(k, 142) * 8), sombra: 0.45 }));
      a.position.set(x, H(x, z) + YC, z); a.rotation.y = giroDe(dir); g.add(a);
      const viva = Math.hypot(x - foco[0], z - foco[1]) < rFoco * 0.7 && autos.filter((q) => q.viva).length < 2;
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
  if (camino.P.length) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(camino.P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(camino.N, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(camino.UV, 2)); geo.setAttribute("color", new THREE.Float32BufferAttribute(camino.C, 4)); geo.setIndex(camino.I); geo.computeBoundingSphere();
    const ms = K.malla(geo, mCamino, false); ms.renderOrder = 1; g.add(ms); partes.caminos = ms;
  }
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
  const aM = (q) => { g.updateMatrixWorld(true); const v = V3(q[0], 0, q[1]).applyMatrix4(g.matrixWorld); return [v.x, v.z]; };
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
      const cO = calles[0], cE = calles[1], W2 = plaza.medidas.ancho / 2 + plaza.medidas.calzada / 2, D2 = plaza.medidas.fondo / 2 + plaza.medidas.calzada / 2;
      const ida = tramo(cO, 0, cO.largo - 6, 3).reverse().concat([[-W2, 0], [-W2, D2 * 0.7], [-W2 + 1.5, D2], [0, D2], [W2 - 1.5, D2], [W2, D2 * 0.7], [W2, 0]], tramo(cE, 0, cE.largo - 6, 3));
      pts = q === "principal_inversa" ? null : ida;
      if (!pts) { const vuelta = tramo(cE, 0, cE.largo - 6, 3).reverse().concat([[W2, 0], [W2, -D2 * 0.7], [W2 - 1.5, -D2], [0, -D2], [-W2 + 1.5, -D2], [-W2, -D2 * 0.7], [-W2, 0]], tramo(cO, 0, cO.largo - 6, 3)); pts = vuelta; }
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
    if (nombre === "huerto") { const L = lotes.find((x) => x.tipo === "huerto"); if (!L) throw new Error("[pueblo] no hay huertos"); const w = aM(L.F); return { pos: [w[0], H(L.F[0], L.F[1]), w[1]], giro: giroDe(L.f) / G, frente: [L.cx, H(L.cx, L.cz) + 0.5, L.cz] }; }
    throw new Error(`[pueblo] lugar «${nombre}» desconocido: plaza, iglesia, ${Object.keys(edificios).join(", ")}, almacen[_n], casa_n, afueras, huerto`);
  };
  api.casas = casas.map((r) => ({ indice: r.indice, api: r.api, parcela: r.parcela, pos: r.pos, giro: r.giro, variante: r.variante, zona: r.zona, puerta: r.puerta, viva: r.viva }));
  api.autos = autos; api.habitantes = habitantes;
  api.calles = calles.map((c) => ({ nombre: c.nombre, clase: c.clase, largo: c.largo, ancho: 2 * c.w, acera: c.ac, urbano: c.sU, puntos: c.pts.map(aM) }));
  api.bordeVisible = (cam) => { const a = ent.bordeVisible(cam), b = ter && ter.bordeVisible ? ter.bordeVisible(cam) : { visible: false, puntos: 0 }; return { visible: a.visible || b.visible, puntos: a.puntos + b.puntos, nieblaMin: a.nieblaMin, entorno: a, terreno: b }; };
  api.medidas = { radio: R3, radioCentro: R1, radioMedio: R2, nivel, acera: nivel + AA, calzada: nivel + YC, casas: casas.length, huertos: lotes.length - lotesCasa.length, calles: calles.length,
    vivas: casas.filter((r) => r.viva).length, radioSeguro: ent.radioSeguro };
  api.plaza = plaza; api.iglesia = iglesia; api.edificios = edificios; api.entorno = ent; api.terreno = ter;
  api.plantillas = plantillas;
  api.partes = partes;
  api.grupo = g;
  return api;
});
