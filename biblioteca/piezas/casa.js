/* BIBLIOTECA · casa — vivienda de maqueta: unifamiliar de un piso, de dos pisos, cabaña y casa adosada.
 * Origen en el suelo, en el centro de la planta del cuerpo principal (sin garaje ni porche); fachada con la
 * puerta hacia +z; su izquierda (+x) es el lado "I". Solo usa V (vm-3d.js).
 * Medidas reales: zócalo 0,3 m (cabaña 0,5), pisos de 2,8 m (2,7 libres), puerta 0,95 × 2,1, ventanas con
 * alféizar a 0,9 m, garaje de 3,4 × 6,2 con portón de 2,7 × 2,25 (cabe cualquier variante de `auto`).
 *
 * const c = VMBiblioteca.crear("casa", {en: V, variante: "unifamiliar", garaje: "I", semilla: 3}).api;
 * Variantes de pueblo: antigua (fachada continua de dos pisos, ventanas altas con postigos, balcones de herrería,
 *   cornisa) y almacen (tienda de esquina: escaparates, puerta vidriada, toldo a franjas y banda de letrero sin
 *   texto; vivienda arriba). Las dos y la adosada tienen medianeras (sin aleros laterales): se alinean pegadas.
 * Parámetros: variante (unifamiliar|dos_pisos|cabana|adosada|antigua|almacen) · ancho, fondo (m del cuerpo; null = típicos
 *   10 × 8, 9 × 8, 6,5 × 5,5, 6 × 9) · pisos (null = 1, 2, 1, 2) · muros (color: índice de la lista `muro`,
 *   nombre de paleta o "#hex") · acabado (liso|ladrillo|madera; null = madera en la cabaña, liso el resto) ·
 *   techo (dos_aguas|cuatro_aguas|plano) · colorTecho (índice de la lista `techo` o color) · cumbrera ("x" =
 *   paralela a la fachada, "z" = hastial al frente; null según variante) · pendiente (°) · chimenea · porche ·
 *   garaje (false | "I" | "D" | true = "I") · puerta (color de la hoja) · marcos (color de marcos y molduras) ·
 *   luces (0…1 al empezar) · ocupacion (0…1: qué fracción de ventanas se enciende con luces) · ladoPuerta (−1…1:
 *   posición de la puerta en la fachada; null = según variante y garaje) · texturas (true: teja, ladrillo y
 *   madera procedurales, con relieve) · canaletas (true: canaletas y bajadas) · esquina (almacén: "I"|"D"|false) ·
 *   toldo, letrero (colores del almacén) · balcones, postigos (antigua) · semilla · sombra (0.45).
 * Colores: listas `muro`, `techo` y `madera` de la paleta del tema si existen; si no, unas por defecto.
 * api (ANIMABLE con GSAP, función de t: VM.tl.to(c, {luces: 1, duration: .4}, t)):
 *   luces (0…1: ventanas ocupadas, interior y farol de la puerta) · puerta (° de apertura hacia adentro, 0…100)
 *   · porton (0…1: portón seccional del garaje; los paneles suben y se recogen bajo el techo)
 *   medidas {ancho, fondo, alto (cumbrera), pisos, alturaPiso, nivel (y del piso interior), muros (y de la
 *     cornisa), puerta: {x, ancho, alto, suelo: [x,z] (al pie de los escalones, donde llega quien camina),
 *     umbral: [x,y,z] (en el rellano, frente a la hoja)}, frente (z de la fachada = fondo/2), acceso {punto:
 *     [x,z] (donde se entra desde la calle), ancho (m), fachadaContinua (true: sin retiro, la fachada va en la
 *     línea de la acera)}, voladizo (m que sobresale de la fachada: porche, escalones, toldo o balcones),
 *     garaje: null | {lado, centro: [x,z] (donde queda el
 *     centro del auto estacionado), rumbo (° del auto que entra de frente: 180), entrada: [x,z] (frente al
 *     portón, a 6 m), ancho, alto (libre del portón), fondo, frente (z del portón), interior {x0,x1,z0,z1}}, huella {xMin, xMax, zMin, zMax}} ·
 *   aMundo([x,z]) → [x,z] del mundo · partes {muros, techo, ventanas: {marcos, encendidas, apagadas}, puerta,
 *   porton, interior, porche}.
 */
VMBiblioteca.definir("casa", /*META*/{
  "id": "casa",
  "nombre": "Casa",
  "categoria": "arquitectura",
  "etiquetas": ["casa", "vivienda", "hogar", "chalet", "cabana", "adosada", "barrio", "suburbio", "residencial", "calle", "garaje", "techo", "fachada", "exterior", "familia", "inmobiliaria"],
  "descripcion": "Casa de maqueta con zócalo, ventanas enmarcadas que se encienden, puerta que abre hacia un interior iluminado, techo de dos o cuatro aguas o plano con teja procedural, chimenea, porche y garaje con portón seccional.",
  "dimensiones": {"ancho": 10, "fondo": 8, "alto": 5.6, "frente": 10, "nota": "unifamiliar sin garaje (con garaje +3,4 de ancho; porche +1,9 y escalones al frente); dos pisos 9 × 8 × 8,4; cabaña 6,5 × 5,5 × 6; adosada 6 × 9 × 8; antigua 7 × 10 × 9,3 y almacén 8 × 10 × 7 de fachada continua (sin retiro ni escalones: la fachada va en la línea de la acera; el toldo vuela 1,6 m y los balcones 0,6 m). Fachada en z = fondo/2; api.medidas.acceso da punto y ancho de entrada desde la calle"},
  "apoyo": "suelo, centro de la planta del cuerpo principal; fachada +z",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "unifamiliar", "tipo": "texto", "opciones": ["unifamiliar", "dos_pisos", "cabana", "adosada", "antigua", "almacen"]},
    "ancho": {"defecto": null, "tipo": "numero"},
    "fondo": {"defecto": null, "tipo": "numero"},
    "pisos": {"defecto": null, "tipo": "numero"},
    "muros": {"defecto": null, "tipo": "indice|color", "doc": "lista muro"},
    "acabado": {"defecto": null, "tipo": "texto", "opciones": ["liso", "ladrillo", "madera"]},
    "techo": {"defecto": null, "tipo": "texto", "opciones": ["dos_aguas", "cuatro_aguas", "plano"]},
    "colorTecho": {"defecto": null, "tipo": "indice|color", "doc": "lista techo"},
    "cumbrera": {"defecto": null, "tipo": "texto", "opciones": ["x", "z"]},
    "pendiente": {"defecto": null, "tipo": "numero", "doc": "grados"},
    "chimenea": {"defecto": null, "tipo": "booleano"},
    "porche": {"defecto": null, "tipo": "booleano"},
    "garaje": {"defecto": false, "tipo": "texto|booleano", "opciones": ["I", "D"]},
    "puerta": {"defecto": null, "tipo": "color"},
    "marcos": {"defecto": "claro", "tipo": "color"},
    "luces": {"defecto": 0, "tipo": "numero 0-1"},
    "ocupacion": {"defecto": 0.7, "tipo": "numero 0-1"},
    "ladoPuerta": {"defecto": null, "tipo": "numero -1-1"},
    "texturas": {"defecto": true, "tipo": "booleano"},
    "semilla": {"defecto": 1, "tipo": "numero"},
    "esquina": {"defecto": null, "tipo": "texto|booleano", "opciones": ["I", "D"], "doc": "almacén: lado con escaparate y toldo además del frente (null = I)"},
    "toldo": {"defecto": null, "tipo": "color", "doc": "almacén: color de las franjas (null = secundario y claro)"},
    "letrero": {"defecto": null, "tipo": "color", "doc": "almacén: banda del letrero, sin texto"},
    "balcones": {"defecto": null, "tipo": "booleano", "doc": "antigua: balcones de herrería en los pisos altos (null = sí)"},
    "postigos": {"defecto": null, "tipo": "booleano", "doc": "contraventanas a los lados (null = sí en la antigua)"},
    "canaletas": {"defecto": true, "tipo": "booleano"},
    "sombra": {"defecto": 0.45, "tipo": "numero"}
  },
  "variantes": ["unifamiliar", "dos_pisos", "cabana", "adosada", "antigua", "almacen"],
  "presets": {
    "suburbana": {"variante": "unifamiliar", "garaje": "I", "porche": true, "techo": "cuatro_aguas"},
    "familiar": {"variante": "dos_pisos", "garaje": "I", "chimenea": true},
    "ladrillo": {"variante": "dos_pisos", "acabado": "ladrillo", "techo": "dos_aguas", "muros": "#b8604a"},
    "moderna": {"variante": "unifamiliar", "techo": "plano", "muros": 2, "porche": false, "garaje": "D"},
    "refugio": {"variante": "cabana", "chimenea": true, "porche": true},
    "hilera": {"variante": "adosada"},
    "pueblo": {"variante": "antigua", "balcones": true, "postigos": true},
    "esquina": {"variante": "almacen", "esquina": "I"}
  },
  "animaciones": ["luces", "puerta", "porton"],
  "muestras": [
    {"titulo": "unifamiliar · garaje", "opciones": {"preset": "suburbana", "semilla": 2}, "vista": {"az": 28, "el": 16, "dist": 26}},
    {"titulo": "dos pisos · luces", "opciones": {"preset": "familiar", "semilla": 3, "luces": 1}, "vista": {"az": -30, "el": 14, "dist": 25}},
    {"titulo": "cabaña · puerta abierta", "opciones": {"preset": "refugio", "semilla": 4, "luces": 1}, "llamar": ["abrir", 80], "vista": {"az": 22, "el": 12, "dist": 19}},
    {"titulo": "adosada", "opciones": {"variante": "adosada", "semilla": 5, "muros": 4}, "vista": {"az": 30, "el": 14, "dist": 20}},
    {"titulo": "moderna · portón abierto", "opciones": {"preset": "moderna", "semilla": 6}, "llamar": ["abrirPorton", 1], "vista": {"az": -35, "el": 14, "dist": 26}},
    {"titulo": "ladrillo · cuatro aguas", "opciones": {"variante": "unifamiliar", "acabado": "ladrillo", "muros": "#c77a5c", "techo": "cuatro_aguas", "chimenea": true, "semilla": 7}, "vista": {"az": 40, "el": 22, "dist": 25}},
    {"titulo": "antigua · balcones", "opciones": {"preset": "pueblo", "semilla": 8, "luces": 1}, "vista": {"az": 25, "el": 10, "dist": 24}},
    {"titulo": "almacén de esquina", "opciones": {"preset": "esquina", "semilla": 9, "luces": 1}, "vista": {"az": 40, "el": 10, "dist": 25}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G, T = K.tema;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const VARS = ["unifamiliar", "dos_pisos", "cabana", "adosada", "antigua", "almacen"];
  const vari = VARS.includes(op.variante) ? op.variante : "unifamiliar";
  if (vari !== op.variante) console.warn(`[casa] variante «${op.variante}» desconocida; se usa unifamiliar`);
  const R = K.aleatorio(((op.semilla | 0) || 1) * 4099 + VARS.indexOf(vari) * 31 + 11);
  const cab = vari === "cabana", antigua = vari === "antigua", almacen = vari === "almacen", ados = vari === "adosada" || antigua || almacen;   // ados = con medianeras
  const continua = antigua || almacen;
  const W = op.ancho || { unifamiliar: 10, dos_pisos: 9, cabana: 6.5, adosada: 6, antigua: 7, almacen: 8 }[vari];
  const D = op.fondo || { unifamiliar: 8, dos_pisos: 8, cabana: 5.5, adosada: 9, antigua: 10, almacen: 10 }[vari];
  const pisos = clamp(Math.round(op.pisos || { unifamiliar: 1, dos_pisos: 2, cabana: 1, adosada: 2, antigua: 2, almacen: 2 }[vari]), 1, 4);
  const y0 = cab ? 0.5 : continua ? 0.15 : 0.3, hp = cab ? 2.6 : continua ? 3.1 : 2.8, e = 0.2;
  const Hw = y0 + pisos * hp;
  const techo = ["dos_aguas", "cuatro_aguas", "plano"].includes(op.techo) ? op.techo : (vari === "dos_pisos" ? "cuatro_aguas" : almacen ? "plano" : "dos_aguas");
  const cumbrera = op.cumbrera === "x" || op.cumbrera === "z" ? op.cumbrera : cab ? "z" : "x";
  const pend = (op.pendiente || (cab ? 40 : techo === "cuatro_aguas" ? 26 : 30)) * G;
  const acabado = ["liso", "ladrillo", "madera"].includes(op.acabado) ? op.acabado : cab ? "madera" : "liso";
  const conTex = op.texturas !== false;
  const garaje = ados ? false : op.garaje === true ? "I" : op.garaje === "I" || op.garaje === "D" ? op.garaje : false;
  if (ados && op.garaje) console.warn("[casa] la adosada no lleva garaje lateral (se repite pegada a sus vecinas)");
  const porche = op.porche === null || op.porche === undefined ? cab || vari === "unifamiliar" : !!op.porche;
  const chimenea = op.chimenea === null || op.chimenea === undefined ? cab || (!almacen && R() < 0.45) : !!op.chimenea;
  const esquina = !almacen ? false : op.esquina === false ? false : op.esquina === "D" ? "D" : "I";
  const balcones = antigua && op.balcones !== false;
  const postigos = op.postigos === null || op.postigos === undefined ? antigua : !!op.postigos;
  const bajo = op.detalle === "bajo";      // casas lejanas: misma silueta y colores con cajas planas (sin biseles, tablillas ni barrotes)

  // ------------------------------------------------------------------ colores
  const plano = T.plano || /nocturno/.test(T.nombre || "");
  const LOCAL = {
    muro: ["#efe6d6", "#e5d2b0", "#f3f2ee", "#c8d4bf", "#c2cfdc", "#e2b8a0", "#eddb9f"],
    techo: ["#b4553e", "#4a4f58", "#5b6b80", "#7a5442", "#5f7660"],
    madera: ["#9a6a44", "#b4875a", "#7d5638"],
  };
  const oscuro = K.color("oscuro");
  const local = (hex) => { const c = new THREE.Color(hex); if (plano) { const h = {}; c.getHSL(h); c.setHSL(h.h, h.s * 0.62, h.l * 0.72); c.lerp(oscuro, 0.18); } return c; };
  const lista = (n) => (Array.isArray(T.paleta[n]) && T.paleta[n].length ? T.paleta[n].map((x) => new THREE.Color(x)) : LOCAL[n].map(local));
  const elegir = (param, l, k) => (param === null || param === undefined ? l[k % l.length].clone() : typeof param === "number" && Number.isInteger(param) ? l[param % l.length].clone() : K.color(param));
  const lMadera = lista("madera");
  const cMuro = acabado === "madera" && (op.muros === null || op.muros === undefined) ? lMadera[Math.floor(R() * lMadera.length)].clone() : elegir(op.muros, lista("muro"), Math.floor(R() * 7));
  const cTecho = elegir(op.colorTecho, lista("techo"), Math.floor(R() * 5));
  const cMarco = K.color(op.marcos || "claro");
  const cZocalo = K.color("neutro").lerp(K.color("oscuro"), 0.15);
  const cPuerta = op.puerta ? K.color(op.puerta) : [K.color("secundario"), K.color("primario"), K.color("oscuro").lerp(K.color("neutro"), 0.25), lMadera[2 % lMadera.length].clone()][Math.floor(R() * 4)];
  const cLuz = K.color("faro").lerp(K.color("acento"), 0.3);
  const cMaderaP = lMadera[1 % lMadera.length].clone();

  // ------------------------------------------------------------------ texturas procedurales (en caché del tema)
  const css = (c) => "#" + c.getHexString();
  function textura(tipo, c) {
    const clave = `casa:${tipo}:${c.getHexString()}`;
    if (T.__cache.has(clave)) return T.__cache.get(clave);
    const r = K.aleatorio(tipo.length * 97 + 3);
    const tono = (k) => { const x = c.clone(); return k >= 0 ? x.lerp(new THREE.Color(1, 1, 1), k) : x.multiplyScalar(1 + k); };
    const tx = V.textura(512, 512, (ctx, w, h) => {
      ctx.fillStyle = css(tono(0)); ctx.fillRect(0, 0, w, h);
      if (tipo === "ladrillo") {          // 12 hiladas × 4 ladrillos por metro, junta clara
        ctx.fillStyle = css(tono(0.5)); ctx.fillRect(0, 0, w, h);
        const fh = h / 12, cw = w / 4;
        for (let i = 0; i < 12; i++) for (let j = -1; j < 5; j++) {
          const x = j * cw + (i % 2 ? cw / 2 : 0);
          ctx.fillStyle = css(tono((r() - 0.5) * 0.18));
          ctx.fillRect(x + 3, i * fh + 3, cw - 6, fh - 6);
          ctx.fillStyle = "rgba(0,0,0,0.08)"; ctx.fillRect(x + 3, i * fh + fh - 7, cw - 6, 4);
        }
      } else if (tipo === "madera") {     // 5 tablas por metro, cantos en sombra y vetas
        const fh = h / 5;
        for (let i = 0; i < 5; i++) {
          const gr = ctx.createLinearGradient(0, i * fh, 0, (i + 1) * fh);
          gr.addColorStop(0, css(tono(-0.25))); gr.addColorStop(0.18, css(tono(0.06))); gr.addColorStop(0.7, css(tono(-0.02))); gr.addColorStop(1, css(tono(-0.32)));
          ctx.fillStyle = gr; ctx.fillRect(0, i * fh, w, fh);
          ctx.strokeStyle = "rgba(0,0,0,0.07)"; ctx.lineWidth = 2;
          for (let k = 0; k < 3; k++) { const y = i * fh + fh * (0.3 + 0.2 * k + 0.05 * r()); ctx.beginPath(); ctx.moveTo(0, y); for (let x = 0; x <= w; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.02 + k + i) * 2.5); ctx.stroke(); }
        }
      } else if (tipo === "teja") {        // 5 hileras × 4 tejas por metro; v hacia arriba de la pendiente
        const fh = h / 5, cw = w / 4;
        for (let i = 0; i < 5; i++) for (let j = -1; j < 5; j++) {
          const x = j * cw + (i % 2 ? cw / 2 : 0), y = i * fh;
          const gr = ctx.createLinearGradient(x, 0, x + cw, 0);
          gr.addColorStop(0, css(tono(-0.28))); gr.addColorStop(0.45, css(tono(0.1 + (r() - 0.5) * 0.08))); gr.addColorStop(1, css(tono(-0.3)));
          ctx.fillStyle = gr;
          ctx.beginPath(); ctx.moveTo(x + 2, y); ctx.lineTo(x + cw - 2, y); ctx.lineTo(x + cw - 2, y + fh * 0.82);
          ctx.quadraticCurveTo(x + cw / 2, y + fh * 1.02, x + 2, y + fh * 0.82); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(x, y, cw, 5);
        }
      } else if (tipo === "tablas") {      // tablas del porche: 8 por metro, en una dirección
        const fw = w / 8;
        for (let i = 0; i < 8; i++) { ctx.fillStyle = css(tono((r() - 0.5) * 0.14)); ctx.fillRect(i * fw + 2, 0, fw - 4, h); }
      }
    }, { repetir: [1, 1] });
    T.__cache.set(clave, tx);
    return tx;
  }
  const RELIEVE = { teja: 2.5, ladrillo: 1.6, madera: 1.2, tablas: 0.8 };
  const matTex = (rol, c, tipo, extra) => (conTex ? K.mat(rol, "#ffffff", Object.assign({ map: textura(tipo, c), bumpMap: textura(tipo, c), bumpScale: RELIEVE[tipo] || 1 }, extra || {})) : K.mat(rol, c, extra));

  // ------------------------------------------------------------------ utilidades de geometría
  const UP = new THREE.Vector3(0, 1, 0);
  function caja(x0, x1, y0_, y1, z0, z1) {        // caja en coordenadas de la casa (para que la textura siga)
    const geo = new THREE.BoxGeometry(Math.max(1e-3, x1 - x0), Math.max(1e-3, y1 - y0_), Math.max(1e-3, z1 - z0));
    geo.translate((x0 + x1) / 2, (y0_ + y1) / 2, (z0 + z1) / 2);
    return geo;
  }
  function redonda(w, h, d, r, x, y, z) {
    if (bajo) { const b = new THREE.BoxGeometry(Math.max(1e-3, w), Math.max(1e-3, h), Math.max(1e-3, d)); b.translate(x, y, z); return b; }
    const g = V.caja(w, h, d, { radio: r === undefined ? Math.min(w, h, d) * 0.2 : r }).geometry.clone(); g.translate(x, y, z); return g;
  }
  function fusionar(gs, m) {          // [BufferGeometry] → una (posición, normal, uv)
    const ls = gs.map((g) => { let x = g.index ? g.toNonIndexed() : g.clone(); if (m) x.applyMatrix4(m); return x; });
    const n = ls.reduce((s, g) => s + g.attributes.position.count, 0);
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
    let o = 0;
    for (const g of ls) {
      const c = g.attributes.position.count;
      P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2);
      o += c; g.dispose();
    }
    const r = new THREE.BufferGeometry();
    r.setAttribute("position", new THREE.BufferAttribute(P, 3));
    r.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    r.setAttribute("uv", new THREE.BufferAttribute(U, 2));
    r.computeBoundingSphere(); r.computeBoundingBox();
    return r;
  }
  const malla = (geo, mat, sombra) => K.malla(geo, mat, sombra);
  // cáscara de techo: caras superiores planas (polígonos convexos), su cara inferior a `tr` más abajo y el canto
  // vertical en el borde. UV en metros sobre cada cara: u a lo largo del alero, v hacia arriba de la pendiente.
  function cascara(caras, borde, tr) {
    const pos = [], nor = [], uv = [];
    const ctr = borde.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / borde.length);
    const tri = (a, b, c, n, ua, ub, uc) => {
      const cr = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      if (cr.lengthSq() < 1e-10) return;
      if (cr.dot(n) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
      for (const [p, u] of [[a, ua], [b, ub], [c, uc]]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(u[0], u[1]); }
    };
    for (const cara of caras) {
      const p = cara.pts, n = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0]));
      if (n.lengthSq() < 1e-10) n.subVectors(p[2], p[0]).cross(new THREE.Vector3().subVectors(p[3] || p[1], p[0]));
      n.normalize(); if (n.y < 0) n.negate();
      const ej = cara.eje.clone().normalize(), sub = new THREE.Vector3().crossVectors(n, ej).normalize();
      if (sub.y < 0) sub.negate();
      const U = (q) => [q.clone().sub(cara.base).dot(ej), q.clone().sub(cara.base).dot(sub)];
      for (let i = 1; i + 1 < p.length; i++) tri(p[0], p[i], p[i + 1], n, U(p[0]), U(p[i]), U(p[i + 1]));
      const abajo = p.map((q) => q.clone().add(new THREE.Vector3(0, -tr, 0))), nd = n.clone().negate();
      for (let i = 1; i + 1 < abajo.length; i++) tri(abajo[0], abajo[i], abajo[i + 1], nd, [0, 0], [0, 0], [0, 0]);
    }
    for (let i = 0; i < borde.length; i++) {
      const a = borde[i], b = borde[(i + 1) % borde.length], a2 = a.clone().setY(a.y - tr), b2 = b.clone().setY(b.y - tr);
      const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3(0, -1, 0)).normalize();
      const mid = a.clone().add(b).multiplyScalar(0.5);
      if (n.dot(mid.clone().sub(ctr).setY(0)) < 0) n.negate();
      tri(a, b, b2, n, [0, 0], [1, 0], [1, 0.1]); tri(a, b2, a2, n, [0, 0], [1, 0.1], [0, 0.1]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    return geo;
  }
  function barra(a, b, r, lados) {      // cilindro de a a b (cumbreras, limatesas)
    const d = b.clone().sub(a), L = d.length();
    const geo = new THREE.CylinderGeometry(r, r, L, lados || (bajo ? 5 : K.segmentos(10)), 1, false);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    geo.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    return geo;
  }

  const g = new THREE.Group(); g.name = "casa";
  const partes = {};

  // ------------------------------------------------------------------ disposición: puerta y garaje
  const xG0 = garaje === "I" ? W / 2 : garaje === "D" ? -W / 2 - 3.4 : 0;     // garaje: x ∈ [xG0, xG0 + 3.4]
  const Wg = 3.4, Dg = 6.2, Hg = 2.75, zGf = D / 2 - 0.5;
  let lado = op.ladoPuerta;
  if (lado === null || lado === undefined) lado = cab || vari === "dos_pisos" ? 0 : almacen ? (esquina === "I" ? -0.25 : 0.25) : ados ? (R() < 0.5 ? 0.62 : -0.62) : garaje === "I" ? -0.3 : garaje === "D" ? 0.3 : (R() < 0.5 ? -0.3 : 0.3);
  const xd = clamp(lado, -1, 1) * (W / 2 - 1.1);
  const dw = continua ? 1.05 : 0.95, dh = antigua ? 2.45 : almacen ? 2.3 : 2.1, ho = dw / 2 + 0.025;      // hoja, alto y medio vano (1 m de vano con marco)

  // ------------------------------------------------------------------ zócalo, muros e interior
  const zocalo = [caja(-W / 2 - 0.05, W / 2 + 0.05, 0, y0, -D / 2 - 0.05, D / 2 + 0.05)];
  const muros = [];
  const zf = D / 2, zb = -D / 2;
  muros.push(caja(-W / 2, W / 2, y0, Hw, zb, zb + e));                                   // espalda
  muros.push(caja(W / 2 - e, W / 2, y0, Hw, zb + e, zf - e));                            // izquierda (+x)
  muros.push(caja(-W / 2, -W / 2 + e, y0, Hw, zb + e, zf - e));                          // derecha (−x)
  muros.push(caja(-W / 2, xd - ho, y0, Hw, zf - e, zf));                                 // fachada, a los lados del vano
  muros.push(caja(xd + ho, W / 2, y0, Hw, zf - e, zf));
  muros.push(caja(xd - ho, xd + ho, y0 + dh + 0.04, Hw, zf - e, zf));                    // dintel
  // interior visto por la puerta: caja invertida que brilla con las luces
  const mInterior = K.mat("mate", K.color("claro").multiplyScalar(0.72), { side: THREE.BackSide, emissive: cLuz, emissiveIntensity: 0, unico: true });
  const interior = malla(caja(-W / 2 + e + 0.005, W / 2 - e - 0.005, y0 + 0.002, Math.min(Hw, y0 + hp) - 0.01, zb + e + 0.005, zf - e - 0.005), mInterior, false);
  interior.castShadow = false; g.add(interior);
  // moldura entre pisos
  const molduras = [];
  for (let p = 1; p < pisos; p++) {
    const y = y0 + p * hp;
    const wm = ados ? W : W + 0.1;
    molduras.push(redonda(wm, 0.14, 0.08, 0.025, 0, y, zf + 0.02), redonda(wm, 0.14, 0.08, 0.025, 0, y, zb - 0.02));
    if (!ados) { molduras.push(redonda(0.08, 0.14, D + 0.1, 0.025, W / 2 + 0.02, y, 0), redonda(0.08, 0.14, D + 0.1, 0.025, -W / 2 - 0.02, y, 0)); }
  }
  if (!ados) for (const sx of [1, -1]) for (const sz of [1, -1]) molduras.push(redonda(0.14, Hw - y0, 0.14, 0.03, sx * (W / 2 - 0.03), (Hw + y0) / 2, sz * (D / 2 - 0.03)));     // esquineros

  // ------------------------------------------------------------------ garaje (hueco, con portón seccional)
  let porton = null, medGaraje = null;
  if (garaje) {
    const x0 = xG0, x1 = xG0 + Wg, zg0 = zGf - Dg, xc = (x0 + x1) / 2, wo = 2.7, hdg = 2.25;
    muros.push(caja(x0, x1, 0, Hg, zg0, zg0 + e));                                       // fondo
    muros.push(caja(garaje === "I" ? x1 - e : x0, garaje === "I" ? x1 : x0 + e, 0, Hg, zg0 + e, zGf));   // lado exterior
    muros.push(caja(garaje === "I" ? x0 : x1 - e, garaje === "I" ? x0 + e : x1, 0, Hg, zg0 + e, zGf));  // lado de la casa
    muros.push(caja(x0, xc - wo / 2, 0, Hg, zGf - e, zGf), caja(xc + wo / 2, x1, 0, Hg, zGf - e, zGf), caja(xc - wo / 2, xc + wo / 2, hdg, Hg, zGf - e, zGf));
    molduras.push(redonda(Wg + 0.24, 0.24, Dg + 0.24, 0.04, xc, Hg + 0.12, zGf - Dg / 2));        // losa del techo
    const piso = new THREE.Mesh(caja(x0 + e, x1 - e, 0, 0.02, zg0 + e, zGf - e), K.mat("mate", K.color("neutro").lerp(K.color("claro"), 0.3))); piso.receiveShadow = true; g.add(piso);
    const mIntG = K.mat("mate", K.color("neutro").lerp(K.color("claro"), 0.25), { side: THREE.BackSide, emissive: cLuz, emissiveIntensity: 0, unico: true });
    const intG = malla(caja(x0 + e + 0.005, x1 - e - 0.005, 0.021, Hg - 0.005, zg0 + e + 0.005, zGf - e - 0.005), mIntG, false); g.add(intG);
    // portón: 5 paneles que siguen el riel (vertical → curva → horizontal bajo el techo)
    const n = 5, hs = hdg / n, zD = zGf - e - 0.04, rc = 0.3;
    const mPorton = K.mat("pintura", cMarco.clone().lerp(K.color("neutro"), 0.12), { clearcoat: 0.3 });
    const geoP = V.caja(wo - 0.06, hs - 0.012, 0.045, { radio: 0.014 }).geometry;
    const paneles = [];
    for (let i = 0; i < n; i++) { const m = malla(geoP, mPorton); g.add(m); paneles.push(m); }
    const ventanita = malla(V.caja(wo - 0.5, hs * 0.38, 0.05, { radio: 0.012 }).geometry, K.mat("vidrio", "vidrio")); paneles[n - 2].add(ventanita); ventanita.position.z = 0.004;
    const camino = (s) => {
      if (s <= hdg) return [s, zD, 0];
      const L = Math.PI / 2 * rc;
      if (s <= hdg + L) { const f = (s - hdg) / rc; return [hdg + rc * Math.sin(f), zD - rc * (1 - Math.cos(f)), f]; }
      return [hdg + rc, zD - rc - (s - hdg - L), Math.PI / 2];
    };
    porton = { paneles, colocar(u) {
      paneles.forEach((m, i) => { const [y, z, f] = camino((i + 0.5) * hs + clamp(u, 0, 1) * (hdg + 0.2)); m.position.set(xc, y, z); m.rotation.set(-f, 0, 0); });
      mIntG.emissiveIntensity = 0;
    }, mIntG };
    medGaraje = { lado: garaje, centro: [xc, zGf - Dg / 2 + 0.25], rumbo: 180, entrada: [xc, zGf + 6], ancho: wo, alto: hdg, fondo: Dg - 2 * e, frente: zGf,
      interior: { x0: x0 + e, x1: x1 - e, z0: zg0 + e, z1: zGf - e }, x0, x1, z0: zg0 };
  }

  // ------------------------------------------------------------------ techo
  const ov = cab ? 0.6 : 0.45, tr = 0.18;
  const techoGeo = [], remates = [];
  let Ycum = Hw + 0.3;
  const largoX = cumbrera === "x" || techo === "cuatro_aguas" && W >= D;
  const giroTecho = new THREE.Matrix4();
  if (techo !== "plano") {
    // marco local: cumbrera a lo largo de x; Wl × Dl son ancho y fondo del cuerpo en ese marco
    const enX = techo === "cuatro_aguas" ? W >= D : cumbrera === "x";
    const Wl = enX ? W : D, Dl = enX ? D : W;
    const ovx = ados ? 0 : ov, X = Wl / 2 + (ados && !enX ? ov : ovx), Z = Dl / 2 + (ados && !enX ? 0 : ov);
    const t = Math.tan(pend), Ye = Hw + tr - (Z - Dl / 2) * t, Yr = Ye + Z * t;
    Ycum = Yr;
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    let caras, borde;
    if (techo === "dos_aguas") {
      caras = [{ pts: [V3(-X, Ye, Z), V3(X, Ye, Z), V3(X, Yr, 0), V3(-X, Yr, 0)], eje: V3(1, 0, 0), base: V3(-X, Ye, Z) },
        { pts: [V3(X, Ye, -Z), V3(-X, Ye, -Z), V3(-X, Yr, 0), V3(X, Yr, 0)], eje: V3(-1, 0, 0), base: V3(X, Ye, -Z) }];
      borde = [V3(-X, Ye, Z), V3(X, Ye, Z), V3(X, Yr, 0), V3(X, Ye, -Z), V3(-X, Ye, -Z), V3(-X, Yr, 0)];
      remates.push(barra(V3(-X - 0.02, Yr + 0.01, 0), V3(X + 0.02, Yr + 0.01, 0), 0.08));
      // hastiales (triángulos de muro bajo el techo)
      const hz = Dl / 2 * t;
      for (const s of [1, -1]) {
        const sh = new THREE.Shape(); sh.moveTo(-Dl / 2, Hw); sh.lineTo(Dl / 2, Hw); sh.lineTo(0, Hw + hz); sh.closePath();
        const gh = new THREE.ExtrudeGeometry(sh, { depth: e, bevelEnabled: false }); gh.rotateY(-Math.PI / 2);
        gh.translate(s > 0 ? Wl / 2 : -Wl / 2 + e, 0, 0);
        techoGeo.push({ hastial: gh });
      }
    } else {
      const rl = Math.max(0, X - Z);
      caras = [{ pts: [V3(-X, Ye, Z), V3(X, Ye, Z), V3(rl, Yr, 0), V3(-rl, Yr, 0)], eje: V3(1, 0, 0), base: V3(-X, Ye, Z) },
        { pts: [V3(X, Ye, -Z), V3(-X, Ye, -Z), V3(-rl, Yr, 0), V3(rl, Yr, 0)], eje: V3(-1, 0, 0), base: V3(X, Ye, -Z) },
        { pts: [V3(X, Ye, Z), V3(X, Ye, -Z), V3(rl, Yr, 0)], eje: V3(0, 0, -1), base: V3(X, Ye, Z) },
        { pts: [V3(-X, Ye, -Z), V3(-X, Ye, Z), V3(-rl, Yr, 0)], eje: V3(0, 0, 1), base: V3(-X, Ye, -Z) }];
      borde = [V3(-X, Ye, Z), V3(X, Ye, Z), V3(X, Ye, -Z), V3(-X, Ye, -Z)];
      if (rl > 0.01) remates.push(barra(V3(-rl, Yr + 0.01, 0), V3(rl, Yr + 0.01, 0), 0.075));
      for (const sx of [1, -1]) for (const sz of [1, -1]) remates.push(barra(V3(sx * rl, Yr + 0.01, 0), V3(sx * X, Ye + 0.01, sz * Z), 0.06));
    }
    if (!enX) giroTecho.makeRotationY(Math.PI / 2);
    const gT = cascara(caras, borde, tr);
    gT.applyMatrix4(giroTecho);
    partes.techo = malla(gT, matTex("ceramica", cTecho, "teja", { roughness: 0.55, clearcoat: 0.25 }));
    g.add(partes.techo);
    for (const x of techoGeo) if (x.hastial) { x.hastial.applyMatrix4(giroTecho); muros.push(x.hastial); }
    // canaletas en los aleros y bajadas pegadas al muro hasta el suelo (en el marco local del techo)
    if (op.canaletas !== false) {
      const yG = Ye - tr - 0.03, can = [];
      for (const s of [1, -1]) {
        can.push(redonda(2 * X, 0.1, 0.12, 0.03, 0, yG, s * (Z + 0.06)));
        if (techo === "cuatro_aguas") can.push(redonda(0.12, 0.1, 2 * Z, 0.03, s * (X + 0.06), yG, 0));
        for (const sx of ados ? [1] : [1, -1]) {
          const x = sx * (Wl / 2 - 0.32), zw = s * (Dl / 2 + 0.06), zc = s * (Z + 0.06);
          can.push(redonda(0.08, 0.08, Math.abs(zc - zw) + 0.08, 0.02, x, yG - 0.09, (zc + zw) / 2));
          can.push(redonda(0.08, yG - 0.09, 0.08, 0.02, x, (yG - 0.09) / 2 + 0.02, zw));
          can.push(redonda(0.1, 0.08, 0.2, 0.02, x, 0.06, zw + s * 0.06));
        }
      }
      for (const x of can) x.applyMatrix4(giroTecho);
      partes.canaletas = malla(fusionar(can), K.mat("pintura", cMarco.clone().lerp(K.color("neutro"), 0.35), { roughness: 0.4, clearcoat: 0.3 }));
      g.add(partes.canaletas);
    }
    // ventana de buhardilla en el hastial del frente (cabaña / cumbrera z)
    if (techo === "dos_aguas" && !enX) techoGeo.buhardilla = { y: Hw + Dl / 2 * t * 0.38, h: Math.min(0.9, Dl / 2 * t * 0.45) };
  } else {
    molduras.push(redonda(W + 0.24, 0.36, D + 0.24, 0.04, 0, Hw + 0.18, 0));
    const tapa = malla(caja(-W / 2 + 0.12, W / 2 - 0.12, Hw + 0.36, Hw + 0.375, -D / 2 + 0.12, D / 2 - 0.12), K.mat("mate", K.color("neutro").lerp(cTecho, 0.3).multiplyScalar(0.85)), false);
    g.add(tapa); partes.techo = tapa; Ycum = Hw + 0.36;
  }
  const mRemate = K.mat("ceramica", cTecho.clone().multiplyScalar(0.78), { roughness: 0.5 });
  const geoRem = remates.map((x) => x.clone ? x.applyMatrix4(giroTecho) : x);
  // chimenea: apoyada en los muros, sobresale de la cumbrera
  if (chimenea) {
    const cx = techo === "plano" ? W * 0.3 : (cumbrera === "x" || techo === "cuatro_aguas" && W >= D) ? W * 0.27 : -W * 0.22;
    const cz = techo === "plano" ? -D * 0.25 : (cumbrera === "x" || techo === "cuatro_aguas" && W >= D) ? -D * 0.18 : -D * 0.2;
    const top = (techo === "plano" ? Ycum + 1.0 : Ycum + 0.55);
    const ch = caja(cx - 0.3, cx + 0.3, Hw - 0.4, top, cz - 0.3, cz + 0.3);
    const mCh = acabado === "ladrillo" || acabado === "madera" ? matTex("mate", acabado === "madera" ? K.color("neutro").lerp(K.color("secundario"), 0.35) : cMuro, "ladrillo", { roughness: 0.85 }) : K.mat("mate", cMuro, { roughness: 0.8 });
    const mChim = malla(ch, mCh); V.uvCaja(mChim, 1); g.add(mChim);
    geoRem.push(redonda(0.76, 0.1, 0.76, 0.03, cx, top + 0.05, cz), barra(new THREE.Vector3(cx + 0.1, top + 0.08, cz), new THREE.Vector3(cx + 0.1, top + 0.32, cz), 0.07));
  }
  if (geoRem.length) { partes.remates = malla(fusionar(geoRem), mRemate); g.add(partes.remates); }

  // ------------------------------------------------------------------ ventanas (marcos, vidrios encendidos / apagados)
  const marcos = [], vEnc = [], vApa = [];
  const ocup = clamp(op.ocupacion === null || op.ocupacion === undefined ? 0.7 : op.ocupacion, 0, 1);
  let nVent = 0;
  // ventana de w × h con centro (u, y) en un muro: frente (normal) +z, -z, +x o -x en la cara c
  const herreria = [], tablillas = [];
  function ventana(cara, u, yc, w, h, c, o) {
    o = o || {};
    const m = new THREE.Matrix4();
    const rot = { "+z": 0, "-z": Math.PI, "+x": Math.PI / 2, "-x": -Math.PI / 2 }[cara];
    m.makeRotationY(rot);
    const pos = cara === "+z" ? [u, yc, c] : cara === "-z" ? [u, yc, -c] : cara === "+x" ? [c, yc, u] : [-c, yc, u];
    m.setPosition(...pos);
    const f = 0.075, prof = 0.1, gs = [];
    gs.push(redonda(w + 2 * f, f, prof, 0.02, 0, h / 2 + f / 2, 0.03), redonda(w + 2 * f, f, prof, 0.02, 0, -h / 2 - f / 2, 0.03));
    gs.push(redonda(f, h, prof, 0.02, -w / 2 - f / 2, 0, 0.03), redonda(f, h, prof, 0.02, w / 2 + f / 2, 0, 0.03));
    if (o.cruz !== false) {
      gs.push(redonda(0.045, h, 0.06, 0.012, 0, 0, 0.025));
      if (h > 1) gs.push(redonda(w, 0.045, 0.06, 0.012, 0, h * (h > 1.6 ? 0.25 : 0.18), 0.025));
    } else if (w > 1.6) gs.push(redonda(0.06, h, 0.07, 0.015, 0, 0, 0.03));       // escaparate: un parante
    if (o.alfeizar !== false) gs.push(redonda(w + 0.3, 0.06, 0.17, 0.02, 0, -h / 2 - f - 0.02, 0.07));      // alféizar
    if (o.dintel) gs.push(redonda(w + 0.4, 0.12, 0.1, 0.03, 0, h / 2 + f + 0.08, 0.05));                   // guardapolvo
    for (const x of gs) marcos.push(x.applyMatrix4(m));
    if (o.postigos) for (const sg of [-1, 1]) {      // contraventanas abiertas contra el muro, con tablillas
      const pw = w / 2, cxp = sg * (w / 2 + f + pw / 2 + 0.02);
      tablillas.push(redonda(pw, h + 0.04, 0.035, 0.01, cxp, 0, 0.025).applyMatrix4(m));
      if (!bajo) for (let k = 0; k < Math.floor(h / 0.09); k++) tablillas.push(redonda(pw - 0.08, 0.025, 0.02, 0.006, cxp, -h / 2 + 0.07 + k * 0.09, 0.05).applyMatrix4(m));
    }
    if (o.balcon) {        // losa en voladizo con ménsulas y baranda de herrería
      const bw = w + 0.7, bd = 0.6, yb = -h / 2 - f - 0.06;
      marcos.push(redonda(bw, 0.12, bd, 0.03, 0, yb, bd / 2).applyMatrix4(m));
      for (const sg of [-1, 1]) marcos.push(redonda(0.1, 0.3, bd - 0.1, 0.03, sg * (bw / 2 - 0.15), yb - 0.2, (bd - 0.1) / 2).applyMatrix4(m));
      const yr = yb + 0.06 + 0.95;
      const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); const r = redonda(Math.abs(x1 - x0) > 0.01 ? L : 0.04, 0.04, Math.abs(z1 - z0) > 0.01 ? L : 0.04, 0.012, (x0 + x1) / 2, yr, (z0 + z1) / 2); return r; };
      const xa = -bw / 2 + 0.05, xb = bw / 2 - 0.05, zb = bd - 0.05;
      herreria.push(rail(xa, zb, xb, zb).applyMatrix4(m), rail(xa, 0.05, xa, zb).applyMatrix4(m), rail(xb, 0.05, xb, zb).applyMatrix4(m));
      const nb = bajo ? Math.max(2, Math.round((xb - xa) / 0.6)) : Math.round((xb - xa) / 0.12);
      for (let k = 0; k <= nb; k++) herreria.push(redonda(0.022, 0.95, 0.022, 0.006, xa + k * (xb - xa) / nb, yb + 0.06 + 0.475, zb).applyMatrix4(m));
      for (const xs of [xa, xb]) for (let k = 1; k < (bajo ? 2 : 5); k++) herreria.push(redonda(0.022, 0.95, 0.022, 0.006, xs, yb + 0.06 + 0.475, 0.05 + k * (zb - 0.05) / 5).applyMatrix4(m));
    }
    const vid = redonda(w, h, 0.02, 0.005, 0, 0, 0.012).applyMatrix4(m);
    const enc = K.hash(nVent++, (op.semilla | 0) * 13 + 7) < ocup;
    (enc ? vEnc : vApa).push(vid);
  }
  function fila(cara, largo, centro, y, w, h, evitar, o, paso) {
    const n = Math.max(1, Math.floor((largo - 0.6) / (paso || 2.5)));
    for (let i = 0; i < n; i++) {
      const u = centro - largo / 2 + largo * (i + 0.5) / n;
      if (evitar && evitar(u)) continue;
      ventana(cara, u, y, w, h, cara[1] === "z" ? D / 2 : W / 2, o);
    }
  }
  const zPor = porche ? 1.9 : 0;
  for (let p = 0; p < pisos && continua; p++) {      // pueblo: ventanas altas, balcones y postigos; almacén con escaparates
    const yb = y0 + p * hp;
    if (almacen && p === 0) {
      const ev = (u) => Math.abs(u - xd) < 1.25 + 0.7;
      fila("+z", W, 0, yb + 0.45 + 1.1, 2.2, 2.2, ev, { cruz: false, alfeizar: false }, 2.9);
      if (esquina) fila(esquina === "I" ? "+x" : "-x", D, 0, yb + 0.45 + 1.1, 2.2, 2.2, (u) => u < -D / 2 + 2.2, { cruz: false, alfeizar: false }, 2.9);
      continue;
    }
    const hV = antigua ? 1.85 : 1.4, wV = antigua ? 0.95 : 1.15;
    const o = { postigos, balcon: balcones && p > 0, dintel: antigua };
    fila("+z", W, 0, yb + (p === 0 ? 0.75 : 0.55) + hV / 2, wV, hV, p === 0 ? (u) => Math.abs(u - xd) < wV / 2 + 0.95 : null, o, antigua ? 2.3 : 2.5);
    fila("-z", W, 0, yb + 0.9 + 0.7, 1.0, 1.4);
    if (almacen && esquina) fila(esquina === "I" ? "+x" : "-x", D, 0, yb + 0.55 + hV / 2, wV, hV, null, o);
  }
  for (let p = 0; p < pisos && !continua; p++) {
    const yb = y0 + p * hp, yv = yb + 0.9 + 0.65, wF = cab ? 1.0 : p === 0 ? 1.4 : 1.2, hV = cab ? 1.1 : 1.3;
    fila("+z", W, 0, yv, wF, hV, p === 0 ? (u) => Math.abs(u - xd) < wF / 2 + 0.75 : (u) => false, { postigos });
    if (p > 0 && Math.abs(xd) > 0.01 && pisos > 1) {}      // arriba la fila es pareja
    fila("-z", W, 0, yv, 1.1, 1.2);
    if (!ados) {
      const tapaGaraje = (lad) => (u) => p === 0 && garaje === lad && u > zGf - Dg - 0.7 && u < zGf + 0.7;
      fila("+x", D, 0, yv, 1.1, 1.2, tapaGaraje("I"), { postigos });
      fila("-x", D, 0, yv, 1.1, 1.2, tapaGaraje("D"), { postigos });
    }
  }
  if (techoGeo.buhardilla) { const b = techoGeo.buhardilla; ventana("+z", 0, b.y + b.h / 2, b.h * 0.8, b.h, D / 2); ventana("-z", 0, b.y + b.h / 2, b.h * 0.8, b.h, D / 2); }
  const mMarco = K.mat("pintura", cMarco, { clearcoat: 0.2, roughness: 0.45 });
  const mEnc = K.mat("vidrio", "vidrio", { emissive: cLuz, emissiveIntensity: 0, unico: true, roughness: 0.14, clearcoat: 0.35, clearcoatRoughness: 0.2 });
  const mApa = K.mat("vidrio", "vidrio", { roughness: 0.14, clearcoat: 0.35, clearcoatRoughness: 0.2 });

  // ------------------------------------------------------------------ puerta, marco, escalones, porche y farol
  const pivPuerta = new THREE.Group(); pivPuerta.position.set(xd - dw / 2, y0 + 0.01, zf - e / 2 + 0.03); g.add(pivPuerta);
  const mPuerta = K.mat("pintura", cPuerta, { clearcoat: 0.5 });
  const hoja = malla(V.caja(dw - 0.01, dh - 0.02, 0.05, { radio: 0.015 }).geometry, mPuerta); hoja.position.set(dw / 2, dh / 2, 0); pivPuerta.add(hoja);
  for (const yy of [0.55, 1.45]) { const pan = malla(V.caja(dw - 0.3, 0.62, 0.03, { radio: 0.02 }).geometry, mPuerta); pan.position.set(dw / 2, yy, 0.03); pivPuerta.add(pan); }
  const pomo = malla(new THREE.SphereGeometry(0.035, 16, 12), K.mat("metal", "metal")); pomo.position.set(dw - 0.1, 1.0, 0.07); pivPuerta.add(pomo);
  marcos.push(redonda(0.09, dh + 0.1, 0.12, 0.02, xd - ho - 0.02, y0 + (dh + 0.1) / 2, zf + 0.02), redonda(0.09, dh + 0.1, 0.12, 0.02, xd + ho + 0.02, y0 + (dh + 0.1) / 2, zf + 0.02), redonda(2 * ho + 0.22, 0.1, 0.12, 0.02, xd, y0 + dh + 0.09, zf + 0.02));
  // escalones (y rellano si no hay porche)
  const piedra = [];
  const nE = Math.max(1, Math.round(y0 / 0.17)), he = y0 / nE, te = 0.3;
  const zRell = porche ? zf + zPor : zf + 1.0;
  if (!porche && !continua) piedra.push(redonda(1.6, y0, 1.0 + 0.02, 0.02, xd, y0 / 2, zf + 0.5 - 0.01));
  for (let k = 1; k < (continua ? 0 : nE); k++) {
    const yT = y0 - k * he, ww = 1.5 + 0.04 * k;
    piedra.push(redonda(ww, yT, te * k + 0.02, 0.015, xd, yT / 2, zRell + te * k / 2 - 0.01));
  }
  const sueloPuerta = continua ? [xd, zf + 0.45] : [xd, zRell + te * Math.max(0, nE - 1) + 0.45];
  if (continua) {        // pueblo: zócalo de piedra en la fachada (a los lados de la puerta) y cornisa
    const hz = antigua ? 0.85 : 0.45, xs = [[-W / 2, xd - ho - 0.08], [xd + ho + 0.08, W / 2]];
    for (const [a, b] of xs) if (b - a > 0.1) piedra.push(redonda(b - a, hz, 0.07, 0.015, (a + b) / 2, y0 + hz / 2 - 0.02, zf + 0.02));
    if (techo === "plano" || antigua) molduras.push(redonda(W, 0.26, 0.32, 0.05, 0, Hw - 0.18, zf + 0.06), redonda(W, 0.1, 0.42, 0.03, 0, Hw - 0.02, zf + 0.1));
    if (almacen && esquina) { const sx = esquina === "I" ? 1 : -1; molduras.push(redonda(0.32, 0.26, D, 0.05, sx * (W / 2 + 0.06), Hw - 0.18, 0), redonda(0.42, 0.1, D, 0.03, sx * (W / 2 + 0.1), Hw - 0.02, 0));
      piedra.push(redonda(0.07, hz, D, 0.015, sx * (W / 2 + 0.02), y0 + hz / 2 - 0.02, 0)); }
  }
  // porche: tarima, pilares y techito inclinado (apoyado en el muro y en los pilares)
  const maderaP = [];
  if (porche) {
    const pw = cab ? W : Math.min(W - 0.4, 3.4), px = cab ? 0 : clamp(xd, -W / 2 + pw / 2, W / 2 - pw / 2);
    const x0 = px - pw / 2, x1 = px + pw / 2;
    const deck = malla(caja(x0, x1, 0, y0, zf, zf + zPor), matTex("madera", cMaderaP, "tablas", { roughness: 0.7, clearcoat: 0 }));
    V.uvCaja(deck, 1); g.add(deck); partes.porche = deck;
    const yA = y0 + 2.55, inc = Math.tan(10 * G), trP = 0.14;
    const zP = zf + zPor - 0.15, yPost = yA - (zP - zf) * inc - trP;
    for (const x of [x0 + 0.15, x1 - 0.15]) maderaP.push(redonda(0.14, yPost - y0, 0.14, 0.03, x, (y0 + yPost) / 2, zP));
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z), zE = zf + zPor + 0.3, yE = yA - (zE - zf) * inc;
    const pr = cascara([{ pts: [V3(x0 - 0.2, yA, zf), V3(x1 + 0.2, yA, zf), V3(x1 + 0.2, yE, zE), V3(x0 - 0.2, yE, zE)], eje: V3(1, 0, 0), base: V3(x0, yE, zE) }],
      [V3(x0 - 0.2, yA, zf), V3(x1 + 0.2, yA, zf), V3(x1 + 0.2, yE, zE), V3(x0 - 0.2, yE, zE)], trP);
    const mPr = malla(pr, matTex("ceramica", cTecho, "teja", { roughness: 0.55, clearcoat: 0.25 })); g.add(mPr);
    if (cab) {        // baranda a los lados de la escalera
      const yR = y0 + 0.9;
      for (const [a, b] of [[x0 + 0.15, xd - 0.85], [xd + 0.85, x1 - 0.15]]) if (b - a > 0.3) {
        maderaP.push(redonda(b - a, 0.07, 0.07, 0.02, (a + b) / 2, yR, zP));
        for (let x = a; x <= b + 1e-3; x += (b - a) / Math.max(1, Math.round((b - a) / 0.5))) maderaP.push(redonda(0.06, yR - y0, 0.06, 0.015, x, (yR + y0) / 2, zP));
      }
      for (const x of [x0 + 0.15, x1 - 0.15]) maderaP.push(redonda(0.07, 0.07, zPor - 0.2, 0.02, x, yR, zf + zPor / 2 - 0.05));
    }
  } else if (antigua) {      // guardapolvo sobre la puerta y montante vidriado
    molduras.push(redonda(2 * ho + 0.5, 0.14, 0.16, 0.04, xd, y0 + dh + 0.32, zf + 0.07));
  } else if (vari === "adosada" || vari === "dos_pisos") {      // marquesina sobre la puerta con dos ménsulas
    const yM = y0 + dh + 0.35;
    molduras.push(redonda(1.6, 0.1, 0.8, 0.03, xd, yM, zf + 0.4));
    for (const s of [1, -1]) molduras.push(redonda(0.06, 0.4, 0.5, 0.02, xd + s * 0.7, yM - 0.25, zf + 0.25));
  }
  const farol = malla(V.caja(0.14, 0.24, 0.12, { radio: 0.03 }).geometry, K.mat("plastico", "#ffffff", { emissive: cLuz, emissiveIntensity: 0, unico: true }));
  farol.position.set(xd + ho + 0.3, y0 + 1.85, zf + 0.08); g.add(farol);
  const soporte = malla(V.caja(0.18, 0.05, 0.1, { radio: 0.015 }).geometry, K.mat("metal", "oscuro")); soporte.position.set(xd + ho + 0.3, y0 + 1.71, zf + 0.04); g.add(soporte);

  // almacén: toldo a franjas sobre los escaparates (brazos de herrería) y banda de letrero sin texto
  if (almacen) {
    const c1 = op.toldo ? K.color(op.toldo) : K.color("secundario"), c2 = K.color("claro");
    const clave = `casa:toldo:${c1.getHexString()}`;
    let tx = T.__cache.get(clave);
    if (!tx) {
      tx = V.textura(256, 64, (ctx, w, h) => { for (let i = 0; i < 4; i++) { ctx.fillStyle = css(i % 2 ? c2 : c1); ctx.fillRect(i * w / 4, 0, w / 4, h); } ctx.fillStyle = "rgba(0,0,0,0.12)"; for (let i = 0; i < 4; i++) ctx.fillRect(i * w / 4, 0, 3, h); }, { repetir: [1, 1] });
      T.__cache.set(clave, tx);
    }
    const mT = K.mat("tela", "#ffffff", { map: tx, side: THREE.DoubleSide });
    const mL = K.mat("pintura", op.letrero ? K.color(op.letrero) : K.color("acento").lerp(K.color("oscuro"), 0.35), { clearcoat: 0.4 });
    const yA = y0 + 2.95, vz = 1.6, yE = yA - 0.6, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const tela = [], letreros = [];
    const poner = (m, x0, x1) => {
      const pts = [V3(x0, yA, 0.02), V3(x1, yA, 0.02), V3(x1, yE, vz), V3(x0, yE, vz)];
      tela.push(cascara([{ pts, eje: V3(1, 0, 0), base: V3(0, yE, vz) }], pts, 0.03).applyMatrix4(m));
      const fl = caja(x0, x1, yE - 0.28, yE, vz - 0.012, vz + 0.012);       // faldón
      const P = fl.attributes.position, uv = fl.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, P.getX(i), (P.getY(i) - yE) * 2);
      tela.push(fl.applyMatrix4(m));
      for (const x of [x0 + 0.15, x1 - 0.15]) herreria.push(barra(V3(x, yA - 0.75, 0.03), V3(x, yE + 0.02, vz - 0.03), 0.022, 6).applyMatrix4(m));
      herreria.push(barra(V3(x0, yE, vz - 0.03), V3(x1, yE, vz - 0.03), 0.025, 6).applyMatrix4(m));
      letreros.push(redonda(x1 - x0, 0.55, 0.08, 0.03, (x0 + x1) / 2, yA + 0.38, 0.05).applyMatrix4(m));
    };
    poner(new THREE.Matrix4().makeTranslation(0, 0, zf), -W / 2 + 0.15, W / 2 - 0.15);
    if (esquina === "I") poner(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(W / 2, 0, 0), -D / 2 + 0.15, D / 2 - 2.2);
    if (esquina === "D") poner(new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(-W / 2, 0, 0), -D / 2 + 2.2, D / 2 - 0.15);
    partes.toldo = malla(fusionar(tela), mT); g.add(partes.toldo);
    partes.letrero = malla(fusionar(letreros), mL); g.add(partes.letrero);
  }

  // ------------------------------------------------------------------ mallas
  const mMuroL = acabado === "liso" ? K.mat("mate", cMuro, { roughness: 0.82 }) : matTex("mate", cMuro, acabado, { roughness: 0.85 });
  partes.muros = malla(fusionar(muros), mMuroL); if (acabado !== "liso") V.uvCaja(partes.muros, 1); g.add(partes.muros);
  const mZ = malla(fusionar(zocalo.concat(piedra)), K.mat("mate", cZocalo, { roughness: 0.8 })); g.add(mZ);
  if (molduras.length) { partes.molduras = malla(fusionar(molduras), K.mat("pintura", cMarco.clone().lerp(cMuro, 0.15), { clearcoat: 0.1, roughness: 0.6 })); g.add(partes.molduras); }
  if (maderaP.length) g.add(malla(fusionar(maderaP), K.mat("madera", cMaderaP.clone().lerp(cMarco, 0.35))));
  const ventanas = { marcos: marcos.length ? malla(fusionar(marcos), mMarco) : null, encendidas: vEnc.length ? malla(fusionar(vEnc), mEnc, false) : null, apagadas: vApa.length ? malla(fusionar(vApa), mApa, false) : null };
  for (const k in ventanas) if (ventanas[k]) g.add(ventanas[k]);
  if (herreria.length) { partes.herreria = malla(fusionar(herreria), K.mat("metal", K.color("oscuro").lerp(K.color("neutro"), 0.15), { roughness: 0.45, metalness: 0.6 })); g.add(partes.herreria); }
  if (tablillas.length) { partes.postigos = malla(fusionar(tablillas), K.mat("pintura", (op.puerta ? K.color(op.puerta) : cPuerta).clone().lerp(cMarco, 0.1), { clearcoat: 0.3 })); g.add(partes.postigos); }
  const xMin = Math.min(-W / 2, garaje === "D" ? xG0 : Infinity), xMax = Math.max(W / 2, garaje === "I" ? xG0 + Wg : -Infinity);
  if (op.sombra) {
    const sc = V.sombraContacto({ ancho: (xMax - xMin) * 1.12, fondo: D * 1.25 + zPor, opacidad: op.sombra });
    sc.parent.remove(sc); sc.position.set((xMin + xMax) / 2, 0.004, zPor / 2); g.add(sc);
  }

  // ------------------------------------------------------------------ api
  const api = { luces: op.luces || 0, puerta: 0, porton: 0 };
  K.alCuadro(() => {
    const l = clamp(api.luces, 0, 1.5), b = K.tema.brillo;
    mEnc.emissiveIntensity = l * b * 0.75;
    mInterior.emissiveIntensity = l * 0.55;
    farol.material.emissiveIntensity = l * b * 1.2;
    pivPuerta.rotation.y = clamp(api.puerta, 0, 100) * G;
    if (porton) { porton.colocar(api.porton); porton.mIntG.emissiveIntensity = l * 0.25; }
  });
  if (porton) porton.colocar(0);
  api.abrir = (grados) => { api.puerta = grados === undefined ? 75 : grados; pivPuerta.rotation.y = api.puerta * G; return api; };
  api.abrirPorton = (u) => { api.porton = u === undefined ? 1 : u; if (porton) porton.colocar(api.porton); return api; };
  api.medidas = { ancho: W, fondo: D, alto: Ycum, pisos, alturaPiso: hp, nivel: y0, muros: Hw,
    puerta: { x: xd, ancho: dw, alto: dh, suelo: sueloPuerta, umbral: [xd, y0, zf + 0.5] },
    garaje: medGaraje, frente: zf, fachadaContinua: continua,
    acceso: { punto: sueloPuerta, ancho: continua ? dw : porche ? 1.5 : 1.6, fachadaContinua: continua },
    voladizo: almacen ? 1.6 : balcones ? 0.6 : continua ? 0.1 : zPor + (porche ? 0 : 1) + te * Math.max(0, nE - 1),
    huella: { xMin, xMax, zMin: -D / 2, zMax: continua ? zf : zf + Math.max(zPor, porche ? 0 : 1) + te * Math.max(0, nE - 1) } };
  api.aMundo = (p) => { const v = new THREE.Vector3(p[0], 0, p[1]).applyAxisAngle(UP, g.rotation.y).add(g.position); return [v.x, v.z]; };
  api.partes = Object.assign(partes, { ventanas, puerta: pivPuerta, porton: porton ? porton.paneles : null, interior, farol });
  api.grupo = g;
  return api;
});
