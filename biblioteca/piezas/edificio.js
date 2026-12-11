/* BIBLIOTECA · edificio — edificio urbano genérico: oficina (torre de vidrio), residencial, comercio con vitrina,
 * industrial (nave con persianas). Origen en el suelo, en el centro de la planta; frente (puerta) hacia +z;
 * izquierda = +x. Solo usa V (vm-3d.js).
 *
 * const e = VMBiblioteca.crear("edificio", {en: V, variante: "residencial", pisos: 5, encendidas: 0.4}).api;
 * Parámetros: variante (oficina|residencial|comercio|industrial) · pisos, alturaPiso, plantaBaja, ancho, fondo (m;
 *   null = el de la variante) · color (índice de la lista de fachadas que se deriva del tema, nombre de paleta o
 *   "#hex"; null = por semilla) · techo (plano|azotea|dos_aguas|diente; null = el de la variante) · modulo (m de
 *   cada vano de ventana) · columnas (vanos en frente y fondo; null = según modulo) · ventanas (false = muros
 *   ciegos) · encendidas (0…1) · orden ("azar"|"abajo": en qué orden se encienden) · semilla · letrero (texto o
 *   null) · colorLetrero · letreroLuz (0…1) · vitrina (0…1, luz del local en comercio) · persiana (0…1, abiertas en
 *   industrial) · balcones (residencial) · colorToldo · detalle ("alto" = marcos, molduras, balcones, equipos de
 *   azotea, para primer plano; "bajo" = cuerpo, vidrios y luces, para decenas de fondo).
 * Ventanas instanciadas (InstancedMesh): un edificio "bajo" cuesta ~5 llamadas de dibujo, uno "alto" ~12.
 * api (ANIMABLE con GSAP: VM.tl.to(e, {encendidas: 1, duration: 2}, t); se aplica en cada cuadro):
 *   encendidas (0…1, proporción de ventanas con luz; se encienden en orden fijo por semilla) · luz (0…2,
 *   intensidad de las ventanas encendidas) · letreroLuz · vitrina · persiana
 *   medidas {ancho, fondo, alto (con techo), altoCuerpo, pisos, alturaPiso, plantaBaja, puerta: [x, z] (dónde se
 *     para quien entra, en el suelo, coordenadas del edificio)} · ventanas [{pos: [x,y,z], piso, cara}] en el orden
 *     en que se encienden (la i-ésima está encendida si i < encendidas · ventanas.length)
 *   partes {cuerpo, vidrios, luces, marcos, techo, letrero}.
 */
VMBiblioteca.definir("edificio", /*META*/{
  "id": "edificio",
  "nombre": "Edificio",
  "categoria": "ciudad",
  "etiquetas": ["edificio", "ciudad", "calle", "oficina", "torre", "rascacielos", "residencial", "departamentos", "casa", "comercio", "tienda", "local", "vitrina", "industrial", "almacen", "bodega", "fabrica", "nave", "ventanas", "barrio"],
  "descripcion": "Edificio urbano de maqueta (oficina, residencial, comercio con vitrina, industrial) con ventanas instanciadas que se encienden por semilla, letrero opcional y dos niveles de detalle.",
  "dimensiones": {"alto": 22.8, "ancho": 14, "fondo": 12, "nota": "residencial 6 pisos; oficina 12 pisos 18 × 18 × 45; comercio 3 pisos 10 × 12 × 11; industrial 26 × 20 × 9,5"},
  "apoyo": "suelo, centro de la planta; frente (puerta) +z",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "residencial", "tipo": "texto", "opciones": ["oficina", "residencial", "comercio", "industrial"]},
    "pisos": {"defecto": null, "tipo": "numero|null"},
    "alturaPiso": {"defecto": null, "tipo": "numero|null"},
    "plantaBaja": {"defecto": null, "tipo": "numero|null"},
    "ancho": {"defecto": null, "tipo": "numero|null"},
    "fondo": {"defecto": null, "tipo": "numero|null"},
    "color": {"defecto": null, "tipo": "indice|color|null", "doc": "lista de fachadas derivada del tema (claro, neutro y mezclas con primario, secundario, acento)"},
    "techo": {"defecto": null, "tipo": "texto|null", "opciones": ["plano", "azotea", "dos_aguas", "diente"]},
    "modulo": {"defecto": null, "tipo": "numero|null"},
    "columnas": {"defecto": null, "tipo": "numero|null"},
    "ventanas": {"defecto": true, "tipo": "booleano"},
    "encendidas": {"defecto": 0.3, "tipo": "numero 0-1"},
    "orden": {"defecto": "azar", "tipo": "texto", "opciones": ["azar", "abajo"]},
    "semilla": {"defecto": 1, "tipo": "numero"},
    "letrero": {"defecto": null, "tipo": "texto|null"},
    "colorLetrero": {"defecto": "primario", "tipo": "color"},
    "letreroLuz": {"defecto": 0.5, "tipo": "numero 0-1"},
    "vitrina": {"defecto": 0.5, "tipo": "numero 0-1"},
    "persiana": {"defecto": 0, "tipo": "numero 0-1"},
    "balcones": {"defecto": true, "tipo": "booleano"},
    "colorToldo": {"defecto": "acento", "tipo": "color"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]}
  },
  "variantes": ["oficina", "residencial", "comercio", "industrial"],
  "presets": {
    "torre": {"variante": "oficina", "pisos": 18, "ancho": 20, "fondo": 20},
    "bloque": {"variante": "residencial", "pisos": 8, "ancho": 20, "fondo": 14},
    "casa_ciudad": {"variante": "residencial", "pisos": 3, "ancho": 8, "fondo": 10, "techo": "dos_aguas", "balcones": false},
    "tienda": {"variante": "comercio", "pisos": 2, "ancho": 8},
    "bodega": {"variante": "industrial", "techo": "plano", "ancho": 20, "fondo": 16},
    "fondo": {"detalle": "bajo"}
  },
  "animaciones": ["encendidas", "luz", "letreroLuz", "vitrina", "persiana"],
  "muestras": [
    {"titulo": "residencial", "opciones": {"variante": "residencial", "color": 1, "semilla": 3}, "vista": {"az": 28, "el": 10}},
    {"titulo": "oficina · torre", "opciones": {"variante": "oficina", "color": 0, "encendidas": 0.45}, "vista": {"az": 35, "el": 8}},
    {"titulo": "comercio · letrero", "opciones": {"variante": "comercio", "color": 2, "letrero": "CAFE", "vitrina": 1, "letreroLuz": 1}, "vista": {"az": 22, "el": 8}},
    {"titulo": "industrial", "opciones": {"variante": "industrial", "color": 3, "persiana": 0.6}, "vista": {"az": -32, "el": 14}},
    {"titulo": "casa de ciudad", "opciones": {"preset": "casa_ciudad", "color": 6, "semilla": 5}, "vista": {"az": 30, "el": 10}},
    {"titulo": "bloque · encendidas 0,8", "opciones": {"preset": "bloque", "color": 4, "encendidas": 0.8, "orden": "abajo", "techo": "azotea"}, "vista": {"az": -28, "el": 12}},
    {"titulo": "comercio · cerca", "opciones": {"variante": "comercio", "color": 5, "letrero": "MERCADO", "semilla": 7}, "vista": {"az": 14, "el": 3, "dist": 30}},
    {"titulo": "detalle bajo (fondo)", "opciones": {"variante": "oficina", "detalle": "bajo", "pisos": 8, "color": 3, "encendidas": 0.5}, "vista": {"az": 30, "el": 14}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const VAR = {
    oficina: { pisos: 12, hp: 3.6, pb: 4.8, W: 18, D: 18, modulo: 1.8, techo: "azotea" },
    residencial: { pisos: 6, hp: 3.0, pb: 3.3, W: 14, D: 12, modulo: 3.0, techo: "plano", ww: 1.4, wh: 1.55, alf: 0.9 },
    comercio: { pisos: 3, hp: 3.0, pb: 4.4, W: 10, D: 12, modulo: 2.6, techo: "plano", ww: 1.2, wh: 1.5, alf: 0.9 },
    industrial: { pisos: 1, hp: 7.5, pb: 7.5, W: 26, D: 20, modulo: 3.2, techo: "diente" },
  };
  const tipo = VAR[op.variante] ? op.variante : "residencial";
  if (!VAR[op.variante]) console.warn(`[edificio] variante «${op.variante}» desconocida; se usa residencial`);
  const P = VAR[tipo], alto = op.detalle !== "bajo", sem = op.semilla | 0;
  const pisos = Math.max(1, Math.round(op.pisos || P.pisos));
  const hp = op.alturaPiso || P.hp, pb = op.plantaBaja || (tipo === "industrial" ? hp : P.pb);
  const W = op.ancho || P.W, D = op.fondo || P.D, modulo = op.modulo || P.modulo;
  const techo = op.techo || P.techo;
  const Hc = pb + (pisos - 1) * hp;                       // alto del cuerpo (sin techo)
  const r = K.aleatorio(sem * 7919 + 13);

  // ---------------------------------------------------------------- colores y materiales (todo del tema)
  const mezcla = (a, b, u) => K.color(a).lerp(K.color(b), u);
  const FACH = (T.paleta.fachada || []).length ? T.paleta.fachada.map((c) => K.color(c)) : [
    mezcla("claro", "neutro", 0.12), mezcla("claro", "secundario", 0.32), mezcla("claro", "acento", 0.3), mezcla("neutro", "primario", 0.22),
    mezcla("claro", "oscuro", 0.42), mezcla("claro", "primario", 0.28), mezcla("secundario", "oscuro", 0.3), mezcla("claro", "neutro", 0.5)];
  const nF = FACH.length;
  const cPared = op.color === null || op.color === undefined ? FACH[Math.floor(K.hash(3, sem) * nF)].clone()
    : typeof op.color === "number" && Number.isInteger(op.color) && op.color >= 0 && op.color < 64 ? FACH[op.color % nF].clone() : K.color(op.color);
  const mPared = K.mat("plastico", cPared, { roughness: 0.78 });
  const mZocalo = K.mat("plastico", cPared.clone().lerp(K.color("oscuro"), 0.38), { roughness: 0.8 });
  const mMoldura = K.mat("plastico", cPared.clone().lerp(K.color("claro"), 0.6), { roughness: 0.6 });
  const mMetal = K.mat("metal", mezcla("oscuro", "neutro", 0.25), { roughness: 0.42 });
  const mVidrio = K.mat("vidrio", tipo === "oficina" ? mezcla("vidrio", "primario", 0.16) : "vidrio", { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mTecho = K.mat("mate", mezcla("oscuro", "neutro", 0.38));
  const mEquipo = K.mat("metal", mezcla("metal", "neutro", 0.45), { roughness: 0.5 });
  const mPuerta = K.mat("pintura", mezcla("oscuro", "primario", 0.22));
  const mHueco = K.mat("mate", mezcla("oscuro", "vidrio", 0.5));
  const mLuz = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

  const g = new THREE.Group(); g.name = "edificio-" + tipo;
  const partes = { marcos: [] };
  function pieza(geo, m, x, y, z, sombra) {
    const o = K.malla(geo, m, sombra !== false); o.position.set(x || 0, y || 0, z || 0); g.add(o); return o;
  }
  const caja = (w, h, d, rad, m) => (alto && rad ? V.caja(w, h, d, { radio: rad, segmentos: 2, material: m }).geometry : new THREE.BoxGeometry(w, h, d));
  const cajaEn = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  function fundir(geos) {
    const ps = geos.map((x) => (x.index ? x.toNonIndexed() : x));
    const n = ps.reduce((s, x) => s + x.attributes.position.count, 0);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    for (const x of ps) {
      pos.set(x.attributes.position.array, o * 3); nor.set(x.attributes.normal.array, o * 3);
      if (x.attributes.uv) uv.set(x.attributes.uv.array, o * 2);
      o += x.attributes.position.count;
    }
    const res = new THREE.BufferGeometry();
    res.setAttribute("position", new THREE.BufferAttribute(pos, 3)); res.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    res.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return res;
  }
  function instancias(geo, m, lista, sombra) {
    if (!lista.length) return null;
    const im = new THREE.InstancedMesh(geo, m, lista.length);
    lista.forEach((x, i) => im.setMatrixAt(i, x.m || x));
    im.instanceMatrix.needsUpdate = true; im.castShadow = !!sombra; im.receiveShadow = true;
    if (im.computeBoundingSphere) im.computeBoundingSphere(); else im.frustumCulled = false;
    g.add(im); return im;
  }
  // caras: u a lo largo (izquierda→derecha vista desde fuera, con signo), v alto, w hacia fuera desde el plano de la cara
  const CARAS = [
    { id: "frente", largo: W, medio: D / 2, rot: 0 }, { id: "fondo", largo: W, medio: D / 2, rot: Math.PI },
    { id: "izq", largo: D, medio: W / 2, rot: Math.PI / 2 }, { id: "der", largo: D, medio: W / 2, rot: -Math.PI / 2 }];
  const _o = new THREE.Object3D();
  function enCara(c, u, v, w, sx, sy, sz) {
    const cs = Math.cos(c.rot), sn = Math.sin(c.rot), ww = c.medio + w;
    _o.position.set(u * cs + ww * sn, v, -u * sn + ww * cs); _o.rotation.set(0, c.rot, 0);
    _o.scale.set(sx || 1, sy || 1, sz || 1); _o.updateMatrix(); return _o.matrix.clone();
  }
  const posDe = (m) => new THREE.Vector3().setFromMatrixPosition(m);
  const vanos = (largo, mod, margen, n) => {
    n = n || Math.max(1, Math.floor((largo - 2 * margen) / mod));
    return Array.from({ length: n }, (_, k) => (k - (n - 1) / 2) * mod);
  };
  const cols = (c) => (op.columnas && (c.id === "frente" || c.id === "fondo") ? vanos(c.largo, Math.min(modulo, (c.largo - 1.2) / op.columnas), 0, op.columnas) : vanos(c.largo, modulo, tipo === "oficina" ? 0.5 : 0.75));
  const pisoY = (f) => (f === 0 ? 0 : pb + (f - 1) * hp);
  const pisoH = (f) => (f === 0 ? pb : hp);

  const vidrios = [], luces = [];
  const ventana = (c, u, y, w, ancho, altoV, piso, wOff) => {
    vidrios.push(enCara(c, u, y, wOff === undefined ? 0.02 : wOff, ancho, altoV, 1));
    luces.push({ m: enCara(c, u, y, (wOff === undefined ? 0.02 : wOff) + 0.012, ancho - 0.08, altoV - 0.08, 1), piso, cara: c.id });
  };

  // ---------------------------------------------------------------- cuerpo
  let cuerpo;
  if (tipo === "oficina") {
    const ins = 0.22;                                     // el vidrio queda metido; bandas y esquinas al ras
    cuerpo = pieza(new THREE.BoxGeometry(W - 2 * ins, Hc, D - 2 * ins), mVidrio, 0, Hc / 2, 0);
    // bandas de forjado (una por piso) y pilastras de esquina
    const enCaraY = (y, h) => { _o.position.set(0, y, 0); _o.rotation.set(0, 0, 0); _o.scale.set(W, h, D); _o.updateMatrix(); return _o.matrix.clone(); };
    const bandas = [enCaraY(0.35, 0.7)];
    for (let f = 1; f < pisos; f++) bandas.push(enCaraY(pisoY(f), 0.78));
    partes.bandas = instancias(new THREE.BoxGeometry(1, 1, 1), mPared, bandas, true);
    const esq = [];
    for (const sx of [1, -1]) for (const sz of [1, -1]) esq.push(cajaEn(0.9, Hc, 0.9, sx * (W / 2 - 0.45), Hc / 2, sz * (D / 2 - 0.45)));
    pieza(fundir(esq), mPared);
    const mull = [];
    for (const c of CARAS) {
      const us = cols(c), mod = us.length > 1 ? us[1] - us[0] : modulo;
      if (alto) for (let k = 0; k <= us.length; k++) mull.push(enCara(c, (k - us.length / 2) * mod, Hc / 2, -ins + 0.13, 0.1, Hc, 0.32));
      for (let f = 0; f < pisos; f++) for (const u of us) {
        if (f === 0 && c.id === "frente" && Math.abs(u) < 1.6) continue;       // puerta del vestíbulo
        if (f === 0) ventana(c, u, (pb - 0.4 + 0.7) / 2, 0, mod - 0.14, pb - 1.1, f, -ins + 0.01);
        else ventana(c, u, pisoY(f) + hp / 2, 0, mod - 0.14, hp - 0.78, f, -ins + 0.01);
      }
    }
    if (mull.length) partes.marcos.push(instancias(new THREE.BoxGeometry(1, 1, 1), mMetal, mull, false));
    vidrios.length = 0;                                   // el cuerpo ya es de vidrio: solo quedan las luces
  } else {
    cuerpo = pieza(caja(W, Hc, D, 0.06, mPared), mPared, 0, Hc / 2, 0);
    pieza(new THREE.BoxGeometry(W + 0.06, 0.6, D + 0.06), mZocalo, 0, 0.3, 0);
  }
  partes.cuerpo = cuerpo;

  // ---------------------------------------------------------------- ventanas punzonadas (residencial, comercio)
  const balcones = [], marcosN = [], marcosB = [];
  let puertaU = 0;
  if ((tipo === "residencial" || tipo === "comercio") && op.ventanas !== false) {
    const { ww, wh, alf } = P;
    for (const c of CARAS) {
      const us = cols(c), mod = us.length > 1 ? us[1] - us[0] : modulo;
      const conBalcon = alto && op.balcones !== false && tipo === "residencial" && c.id === "frente" && pisos > 1;
      const fase = Math.floor(K.hash(11, sem) * 2);
      for (let f = 0; f < pisos; f++) for (let k = 0; k < us.length; k++) {
        const u = us[k];
        if (f === 0 && c.id === "frente" && (tipo === "comercio" || Math.abs(u) < Math.max(0.95, mod * 0.45))) continue;
        if (f === 0 && tipo === "comercio" && c.id !== "frente" && Math.abs(u) > c.largo / 2 - 1.2) continue;
        const y0 = pisoY(f) + pisoH(f) - hp;
        if (conBalcon && f > 0 && (k + fase) % 2 === 0 && mod > ww + 1.25) {
          const hB = Math.min(2.25, hp - 0.55), yc = pisoY(f) + 0.05 + hB / 2;
          ventana(c, u, yc, 0, ww, hB, f);
          marcosB.push(enCara(c, u, yc, 0));
          balcones.push(enCara(c, u, pisoY(f), 0));
        } else {
          const yc = y0 + alf + wh / 2;
          ventana(c, u, yc, 0, ww, wh, f);
          if (alto) marcosN.push(enCara(c, u, yc, 0));
        }
      }
    }
    // marco: jambas, dintel, alféizar y parteluz
    const marco = (a, h) => fundir([cajaEn(0.08, h + 0.08, 0.09, -a / 2, 0, 0.045), cajaEn(0.08, h + 0.08, 0.09, a / 2, 0, 0.045),
      cajaEn(a, 0.08, 0.09, 0, h / 2, 0.045), cajaEn(a, 0.06, 0.09, 0, -h / 2, 0.045), cajaEn(0.05, h, 0.06, 0, 0, 0.03),
      cajaEn(a + 0.22, 0.07, 0.2, 0, -h / 2 - 0.05, 0.1)]);
    if (marcosN.length) partes.marcos.push(instancias(marco(ww, wh), mMoldura, marcosN, false));
    if (marcosB.length) partes.marcos.push(instancias(marco(ww, Math.min(2.25, hp - 0.55)), mMoldura, marcosB, false));
    if (balcones.length) {
      const a = ww + 1.1, f = 1.15;
      const geo = fundir([cajaEn(a, 0.16, f, 0, -0.08, f / 2), cajaEn(a, 0.95, 0.07, 0, 0.475, f - 0.035),
        cajaEn(0.07, 0.95, f, -a / 2 + 0.035, 0.475, f / 2), cajaEn(0.07, 0.95, f, a / 2 - 0.035, 0.475, f / 2),
        cajaEn(a + 0.04, 0.05, 0.11, 0, 0.97, f - 0.035)]);
      partes.balcones = instancias(geo, mMoldura, balcones, true);
    }
    // bandas de piso y cornisa
    if (alto) {
      const bandas = [];
      for (let f = 1; f < pisos; f++) { _o.position.set(0, pisoY(f) - 0.02, 0); _o.rotation.set(0, 0, 0); _o.scale.set(W + 0.1, 0.16, D + 0.1); _o.updateMatrix(); bandas.push(_o.matrix.clone()); }
      partes.bandas = instancias(new THREE.BoxGeometry(1, 1, 1), mMoldura, bandas, false);
    }
  }

  // ---------------------------------------------------------------- planta baja: puerta, vitrina, persianas
  const frente = CARAS[0];
  let mVitrina = null, letreroY = null, letreroAncho = Math.min(W * 0.6, 8), letreroAlto = 0.8;
  const persianas = [];
  function puerta(u, ancho, altoP, conToldo) {
    const z = D / 2;
    pieza(new THREE.BoxGeometry(ancho + 0.24, altoP + 0.12, 0.1), mMoldura, u, (altoP + 0.12) / 2, z + 0.02, false);
    pieza(new THREE.BoxGeometry(ancho, altoP, 0.06), mHueco, u, altoP / 2, z + 0.05, false);
    if (tipo === "oficina") {
      for (const s of [-1, 1]) {
        const h = pieza(new THREE.BoxGeometry(ancho / 2 - 0.06, altoP - 0.1, 0.03), mVidrio, u + s * ancho / 4, altoP / 2 - 0.02, z + 0.09, false);
        pieza(new THREE.BoxGeometry(0.03, 0.9, 0.04), mMetal, u + s * 0.12, 1.05, z + 0.12, false); h.name = "hoja";
      }
    } else {
      pieza(alto ? V.caja(ancho - 0.1, altoP - 0.08, 0.06, { radio: 0.02, segmentos: 2, material: mPuerta }).geometry : new THREE.BoxGeometry(ancho - 0.1, altoP - 0.08, 0.06), mPuerta, u, altoP / 2, z + 0.08, false);
      pieza(new THREE.BoxGeometry(ancho * 0.55, altoP * 0.32, 0.02), mVidrio, u, altoP * 0.7, z + 0.115, false);
      if (alto) pieza(new THREE.BoxGeometry(0.04, 0.32, 0.05), mMetal, u - ancho / 2 + 0.16, 1.05, z + 0.13, false);
    }
    if (conToldo) {
      const wT = ancho + 1.0;
      pieza(V.caja(wT, 0.14, 1.2, { radio: 0.04, segmentos: 2, material: mMoldura }).geometry, mMoldura, u, altoP + 0.35, z + 0.6);
    }
  }
  if (tipo === "residencial") { puerta(0, 1.15, 2.35, true); letreroY = 2.98; letreroAncho = Math.min(W * 0.4, 3); letreroAlto = 0.4; }
  if (tipo === "oficina") {
    puerta(0, 2.4, 2.8, false);
    pieza(V.caja(5.2, 0.22, 2.6, { radio: 0.06, segmentos: 2, material: mMoldura }).geometry, mMoldura, 0, 3.6, D / 2 + 1.1);
    letreroY = Hc + 0.35; letreroAncho = Math.min(W * 0.55, 9); letreroAlto = 1.0;
  }
  if (tipo === "comercio") {
    const ancho = W - 1.2, y0 = 0.6, y1 = 3.15, h = y1 - y0, z = D / 2;
    pieza(new THREE.BoxGeometry(ancho, h, 0.04), mVidrio, 0, (y0 + y1) / 2, z + 0.02, false);
    mVitrina = new THREE.MeshBasicMaterial({ color: K.color("faro"), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
    const brillo = pieza(new THREE.PlaneGeometry(ancho - 0.1, h - 0.1), mVitrina, 0, (y0 + y1) / 2, z + 0.045, false); brillo.receiveShadow = false;
    const nP = Math.max(2, Math.round(ancho / 2.2)), paso = ancho / nP, uP = -ancho / 2 + paso * (nP - 0.5);
    const barras = [cajaEn(ancho + 0.16, 0.1, 0.12, 0, y1 + 0.05, z + 0.06), cajaEn(ancho + 0.16, 0.08, 0.12, 0, y0 - 0.04, z + 0.06)];
    for (let k = 0; k <= nP; k++) barras.push(cajaEn(0.08, h, 0.12, -ancho / 2 + k * paso, (y0 + y1) / 2, z + 0.06));
    partes.marcos.push(pieza(fundir(barras), mMetal, 0, 0, 0, false));
    // puerta de vidrio en el último paño (llega al suelo)
    pieza(new THREE.BoxGeometry(paso - 0.2, y1 - 0.02, 0.05), mHueco, uP, (y1 - 0.02) / 2, z + 0.03, false);
    pieza(new THREE.BoxGeometry(paso - 0.32, y1 - 0.2, 0.04), mVidrio, uP, (y1 - 0.1) / 2, z + 0.07, false);
    pieza(new THREE.BoxGeometry(0.04, 0.6, 0.05), mMetal, uP - (paso - 0.32) / 2 + 0.12, 1.1, z + 0.11, false);
    puertaU = uP;
    // toldo inclinado con faldón
    const mToldo = K.mat("tela", op.colorToldo || "acento");
    const largoT = 1.5, ang = 0.32, wT = ancho + 0.3;
    const toldo = new THREE.Group(); toldo.position.set(0, y1 + 0.32, z); toldo.rotation.x = ang; g.add(toldo);
    const lona = K.malla(V.caja(wT, 0.05, largoT, { radio: 0.02, segmentos: 2, material: mToldo }).geometry, mToldo); lona.position.z = largoT / 2; toldo.add(lona);
    const falda = K.malla(new THREE.BoxGeometry(wT, 0.28, 0.03), mToldo); falda.position.set(0, -0.14, largoT); falda.rotation.x = -ang; toldo.add(falda);
    if (alto) for (const s of [-1, 1]) {                   // brazos del toldo (anclados al muro)
      const b = K.malla(new THREE.BoxGeometry(0.035, 0.035, largoT * 0.95), mMetal); b.position.set(s * (wT / 2 - 0.1), -0.06, largoT * 0.48); toldo.add(b);
    }
    letreroY = y1 + 0.32 + 0.62; letreroAncho = Math.min(ancho, 7); letreroAlto = 0.7;
    if (pb - letreroY < 0.45) letreroY = pb - 0.45;
  }
  if (tipo === "industrial") {
    const H = Hc, nD = Math.max(1, Math.floor(W / 11)), dw = 4.4, dh = Math.min(5, H - 2.6), z = D / 2;
    const tx = T.__cache.get("edificio:persiana") || T.__cache.set("edificio:persiana", V.textura(64, 256, (c, w, h) => {
      c.fillStyle = "#d9d9d9"; c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) { c.fillStyle = "#8c8c8c"; c.fillRect(0, y, w, 3); c.fillStyle = "#f2f2f2"; c.fillRect(0, y + 3, w, 2); }
    }, { repetir: [1, 6] })).get("edificio:persiana");
    const mPers = K.mat("metal", mezcla("neutro", "claro", 0.35), { map: tx, roughness: 0.48, unico: true });
    for (let k = 0; k < nD; k++) {
      const u = (k - (nD - 1) / 2) * (W / nD) + (nD === 1 ? -W * 0.12 : 0);
      pieza(new THREE.BoxGeometry(dw + 0.3, dh + 0.18, 0.12), mMetal, u, (dh + 0.18) / 2, z + 0.04, false);
      pieza(new THREE.BoxGeometry(dw, dh, 0.04), mHueco, u, dh / 2, z + 0.09, false);
      const piv = new THREE.Group(); piv.position.set(u, dh, z + 0.12); piv.userData.animado = true; g.add(piv);
      const pan = K.malla(new THREE.BoxGeometry(dw - 0.04, dh, 0.05), mPers, false); pan.position.y = -dh / 2; piv.add(pan);
      if (alto) pieza(new THREE.BoxGeometry(dw + 0.4, 0.45, 0.4), mMetal, u, dh + 0.32, z + 0.22);      // cajón del rollo
      persianas.push({ piv, dh });
      if (k === nD - 1) { puertaU = u + dw / 2 + 1.6; puerta(puertaU, 1.0, 2.2, alto); }
    }
    letreroY = H - 0.85; letreroAncho = Math.min(W * 0.45, 10); letreroAlto = 1.1;
    if (op.ventanas !== false) {                         // franja alta de ventanas
      for (const c of CARAS) for (const u of vanos(c.largo, modulo, 1.4)) {
        if (c.id === "frente" && Math.abs(u) < letreroAncho / 2 + 0.6 && op.letrero) continue;
        ventana(c, u, H - 2.2, 0, modulo - 0.5, 1.0, 0);
        if (alto) marcosN.push(enCara(c, u, H - 2.2, 0));
      }
      if (alto && marcosN.length) partes.marcos.push(instancias(fundir([cajaEn(modulo - 0.4, 0.08, 0.1, 0, 0.54, 0.05), cajaEn(modulo - 0.4, 0.08, 0.16, 0, -0.54, 0.08),
        cajaEn(0.08, 1.16, 0.1, -(modulo - 0.48) / 2, 0, 0.05), cajaEn(0.08, 1.16, 0.1, (modulo - 0.48) / 2, 0, 0.05)]), mMetal, marcosN, false));
    }
    if (alto) {                                           // nervios de chapa bajo la franja de ventanas
      const nerv = [];
      for (const c of CARAS) for (let u = -c.largo / 2 + 0.5; u < c.largo / 2 - 0.3; u += 0.6) {
        if (c.id === "frente" && persianas.some((p, k) => Math.abs(u - ((k - (nD - 1) / 2) * (W / nD) + (nD === 1 ? -W * 0.12 : 0))) < dw / 2 + 0.3)) continue;
        if (c.id === "frente" && Math.abs(u - puertaU) < 1.0) continue;
        nerv.push(enCara(c, u, 0.6 + (H - 3.3) / 2, 0.03, 0.09, H - 3.3, 0.06));
      }
      partes.nervios = instancias(new THREE.BoxGeometry(1, 1, 1), mPared, nerv, false);
    }
  }

  // ---------------------------------------------------------------- techo
  const gTecho = new THREE.Group(); g.add(gTecho); partes.techo = gTecho;
  let altoTotal = Hc;
  const tPieza = (geo, m, x, y, z, sombra) => { const o = K.malla(geo, m, sombra !== false); o.position.set(x, y, z); gTecho.add(o); return o; };
  function anillo(w, d, e, h, y) { return fundir([cajaEn(w, h, e, 0, y, d / 2 - e / 2), cajaEn(w, h, e, 0, y, -d / 2 + e / 2), cajaEn(e, h, d - 2 * e, w / 2 - e / 2, y, 0), cajaEn(e, h, d - 2 * e, -w / 2 + e / 2, y, 0)]); }
  if (techo === "dos_aguas") {
    const h = Math.min(D * 0.32, 4.5), alero = 0.45;
    const sh = new THREE.Shape(); sh.moveTo(-D / 2, 0); sh.lineTo(D / 2, 0); sh.lineTo(0, h); sh.closePath();
    const hast = new THREE.ExtrudeGeometry(sh, { depth: W - 0.02, bevelEnabled: false }); hast.translate(0, 0, -(W - 0.02) / 2); hast.rotateY(Math.PI / 2);
    tPieza(hast, mPared, 0, Hc, 0);
    const mTeja = K.mat("plastico", mezcla("secundario", "oscuro", 0.38), { roughness: 0.66 });
    const ang = Math.atan2(h, D / 2), run = D / 2 + alero, L = run / Math.cos(ang), e2 = 0.18;
    for (const s of [1, -1]) {             // cada falda va de la cumbrera al alero, apoyada en el borde del hastial
      const fald = tPieza(caja(W + 2 * alero, e2, L, 0.05, mTeja), mTeja, 0, 0, 0);
      fald.rotation.x = s * ang;
      fald.position.set(0, Hc + h - (run / 2) * Math.tan(ang) + (e2 / 2) / Math.cos(ang), s * run / 2);
    }
    if (alto) tPieza(new THREE.BoxGeometry(W + 2 * alero + 0.04, 0.16, 0.22), mTeja, 0, Hc + h + 0.08, 0);
    altoTotal = Hc + h + 0.2;
  } else if (techo === "diente") {
    const n = Math.max(2, Math.round(D / 5)), Dt = D / n, ht = 2.0, mTeja = K.mat("plastico", mezcla("claro", "neutro", 0.35), { roughness: 0.55 });
    tPieza(new THREE.BoxGeometry(W, 0.25, D), mTecho, 0, Hc + 0.125, 0);
    const vid = [];
    for (let k = 0; k < n; k++) {
      const z0 = -D / 2 + k * Dt;                                 // cara vertical de vidrio mirando a -z
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-Dt, 0); sh.lineTo(0, ht); sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: W - 0.3, bevelEnabled: false }); geo.translate(0, 0, -(W - 0.3) / 2); geo.rotateY(Math.PI / 2);
      tPieza(geo, mTeja, 0, Hc + 0.25, z0);
      _o.position.set(0, Hc + 0.25 + ht / 2, z0 - 0.02); _o.rotation.set(0, Math.PI, 0); _o.scale.set(W - 0.5, ht - 0.3, 1); _o.updateMatrix(); vid.push(_o.matrix.clone());
    }
    const im = instancias(new THREE.PlaneGeometry(1, 1), mVidrio, vid, false); if (im) { g.remove(im); gTecho.add(im); }
    altoTotal = Hc + 0.25 + ht;
  } else {
    // plano / azotea: cornisa o banda superior, antepecho y losa
    const e = tipo === "oficina" ? 0.4 : 0.28, hA = tipo === "oficina" ? 1.4 : tipo === "industrial" ? 0.7 : 0.95;
    if (tipo === "residencial" || tipo === "comercio") {
      tPieza(alto ? V.caja(W + 0.34, 0.32, D + 0.34, { radio: 0.06, segmentos: 2, material: mMoldura }).geometry : new THREE.BoxGeometry(W + 0.34, 0.32, D + 0.34), mMoldura, 0, Hc, 0);
      tPieza(anillo(W, D, e, hA, hA / 2), mPared, 0, Hc + 0.16, 0);
      if (alto) tPieza(anillo(W + 0.06, D + 0.06, e + 0.06, 0.08, 0), mMoldura, 0, Hc + 0.16 + hA + 0.04, 0, false);
      tPieza(new THREE.BoxGeometry(W - 2 * e, 0.06, D - 2 * e), mTecho, 0, Hc + 0.19, 0, false);
      altoTotal = Hc + 0.16 + hA + 0.08;
    } else {
      tPieza(anillo(W, D, e, hA + 0.5, (hA + 0.5) / 2), mPared, 0, Hc - 0.5, 0);
      tPieza(new THREE.BoxGeometry(W - 2 * e, 0.08, D - 2 * e), mTecho, 0, Hc + 0.04, 0, false);
      altoTotal = Hc + hA;
    }
    if (techo === "azotea" && alto) {
      const y = Hc + (tipo === "residencial" || tipo === "comercio" ? 0.22 : 0.08), libres = [];
      const cabe = (x, z, w, d) => Math.abs(x) + w / 2 < W / 2 - e - 0.4 && Math.abs(z) + d / 2 < D / 2 - e - 0.4 &&
        libres.every((q) => Math.abs(q[0] - x) > (q[2] + w) / 2 + 0.5 || Math.abs(q[1] - z) > (q[3] + d) / 2 + 0.5);
      const poner = (w, d, intentos) => { for (let i = 0; i < intentos; i++) { const x = (r() - 0.5) * (W - w - 2 * e), z = (r() - 0.5) * (D - d - 2 * e); if (cabe(x, z, w, d)) { libres.push([x, z, w, d]); return [x, z]; } } return null; };
      const sala = poner(Math.min(4.6, W * 0.35), Math.min(3.6, D * 0.3), 30);
      if (sala) {
        const ws = Math.min(4.6, W * 0.35), ds = Math.min(3.6, D * 0.3);
        tPieza(V.caja(ws, 3.0, ds, { radio: 0.06, segmentos: 2, material: mMoldura }).geometry, mMoldura, sala[0], y + 1.5, sala[1]);
        tPieza(new THREE.BoxGeometry(0.95, 2.1, 0.06), mPuerta, sala[0], y + 1.05, sala[1] + ds / 2 + 0.02, false);
        if (tipo === "oficina") { tPieza(new THREE.CylinderGeometry(0.05, 0.07, 6, 8), mMetal, sala[0] + ws * 0.3, y + 6, sala[1] - ds * 0.2); }
      }
      const nE = 2 + Math.floor(r() * 3);
      for (let i = 0; i < nE; i++) {
        const p = poner(1.8, 1.3, 20); if (!p) break;
        tPieza(V.caja(1.8, 1.15, 1.3, { radio: 0.08, segmentos: 2, material: mEquipo }).geometry, mEquipo, p[0], y + 0.6, p[1]);
        tPieza(new THREE.CylinderGeometry(0.45, 0.45, 0.06, K.segmentos(20)), mHueco, p[0], y + 1.2, p[1], false);
      }
      if (tipo !== "oficina") {
        const p = poner(2.0, 2.0, 20);
        if (p) { tPieza(new THREE.CylinderGeometry(0.9, 0.9, 1.9, K.segmentos(24)), mEquipo, p[0], y + 1.25, p[1]); tPieza(new THREE.BoxGeometry(1.6, 0.3, 1.6), mMetal, p[0], y + 0.15, p[1]); }
      }
    }
  }

  // ---------------------------------------------------------------- letrero (texto que pasa quien lo usa)
  let mLetrero = null;
  if (typeof op.letrero === "string" && op.letrero.trim()) {
    const texto = op.letrero.trim(), px = 160, wpx = Math.min(2048, Math.round(letreroAncho * px)), hpx = Math.max(32, Math.round(letreroAlto * px));
    const fondo = K.color(op.colorLetrero || "primario"), tinta = K.color("claro");
    const tx = V.textura(wpx, hpx, (c, w, h) => {
      c.fillStyle = "#" + fondo.getHexString(); c.fillRect(0, 0, w, h);
      let fs = h * 0.62; const fuente = (s) => `800 ${s}px "Poppins", "Arial Black", Arial, sans-serif`; c.font = fuente(fs);
      while (c.measureText(texto).width > w * 0.86 && fs > 8) { fs *= 0.92; c.font = fuente(fs); }
      c.fillStyle = "#" + tinta.getHexString(); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(texto, w / 2, h * 0.54);
    });
    mLetrero = new THREE.MeshStandardMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0, roughness: 0.45, metalness: 0 });
    const mats = [mMoldura, mMoldura, mMoldura, mMoldura, mLetrero, mMoldura];
    const zL = D / 2 + (tipo === "oficina" ? 0.08 : 0.07);
    const L = K.malla(new THREE.BoxGeometry(letreroAncho, letreroAlto, 0.1), mats, false); L.position.set(0, letreroY, zL); g.add(L); partes.letrero = L;
    altoTotal = Math.max(altoTotal, letreroY + letreroAlto / 2);
  }

  // ---------------------------------------------------------------- vidrios y luces instanciados
  if (op.ventanas === false) luces.length = 0;
  partes.vidrios = vidrios.length && op.ventanas !== false ? instancias(new THREE.PlaneGeometry(1, 1), mVidrio, vidrios, false) : null;
  const orden = luces.map((x, i) => ({ x, k: op.orden === "abajo" ? x.piso + K.hash(i, sem + 77) * 0.999 : K.hash(i, sem + 77) }));
  orden.sort((a, b) => a.k - b.k);
  const lista = orden.map((o) => o.x);
  const imLuz = instancias(new THREE.PlaneGeometry(1, 1), mLuz, lista, false);
  if (imLuz) {
    const base = K.color("faro"), calido = K.color("acento"), frio = K.color("claro").lerp(K.color("primario"), 0.35), c = new THREE.Color();
    lista.forEach((_, i) => {
      const h = K.hash(i, sem + 401), v = 0.62 + 0.38 * K.hash(i, sem + 409);
      c.copy(h < 0.12 ? frio : base).lerp(calido, h < 0.12 ? 0 : 0.3 + 0.4 * K.hash(i, sem + 419)).multiplyScalar(v);
      imLuz.setColorAt(i, c);
    });
    imLuz.instanceColor.needsUpdate = true;
  }
  partes.luces = imLuz;

  // ---------------------------------------------------------------- api
  const api = { encendidas: op.encendidas === undefined ? 0.3 : op.encendidas, luz: 1, letreroLuz: op.letreroLuz, vitrina: op.vitrina, persiana: op.persiana };
  K.alCuadro(() => {
    if (imLuz) imLuz.count = Math.round(clamp(api.encendidas, 0, 1) * lista.length);
    mLuz.color.setScalar(T.brillo * 0.5 * Math.max(0, api.luz));
    if (mLetrero) mLetrero.emissiveIntensity = clamp(api.letreroLuz, 0, 1.5) * T.brillo * 0.45;
    if (mVitrina) { mVitrina.color.copy(K.color("faro")).multiplyScalar(clamp(api.vitrina, 0, 1.5) * T.brillo * 0.22); mVitrina.visible = api.vitrina > 0.001; }
    for (const p of persianas) { const a = clamp(api.persiana, 0, 1) * 0.94; p.piv.scale.y = Math.max(0.02, 1 - a); }
  });
  api.medidas = { ancho: W, fondo: D, alto: altoTotal, altoCuerpo: Hc, pisos, alturaPiso: hp, plantaBaja: pb, puerta: [puertaU, D / 2 + 0.7] };
  api.ventanas = lista.map((x) => { const p = posDe(x.m); return { pos: [p.x, p.y, p.z], piso: x.piso, cara: x.cara }; });
  api.partes = partes;
  api.grupo = g;
  return api;
});
