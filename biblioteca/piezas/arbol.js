/* BIBLIOTECA · arbol — árbol de exterior: frondoso, conífera, palmera, arbolito de vereda, arbusto y acacia de sabana.
 * Origen en la base del tronco, en el suelo; frente +z (da igual salvo en la palmera, que se inclina hacia su
 * semilla). Solo usa V (vm-3d.js). Follaje de «tarjetas» con textura de hojas recortada (alphaTest, sin orden de
 * dibujo): racimos de tarjetas en las puntas de un armazón de ramas, con atlas de hojas generado por código (hoja
 * ancha, aguja en ramilla, hoja menuda, flor, ramilla desnuda, foliolo de palma, hojarasca) con mapa normal,
 * normales de copa (sombreado de volumen), oclusión falsa hacia el interior y la base de la copa y luz que atraviesa
 * el borde. Corteza procedural con relieve por especie. 2–3 mallas por ejemplar (madera, follaje y, si toca,
 * alcorque y hojarasca).
 *
 * const a = VMBiblioteca.crear("arbol", {en: V, especie: "frondoso", estacion: "otono", semilla: 4}).api;
 * Parámetros: especie (frondoso|conifera|palmera|joven|arbusto|acacia) · altura (m; null = típica de la especie:
 *   6,5 / 8 / 7,5 / 3,6 / 1,3 / 7) · copa (ancho de copa en m; null = según especie y altura) · densidad (0…1:
 *   racimos de la copa; menos = más huecos) · estacion (primavera|verano|otono|invierno: en invierno frondoso y
 *   joven quedan sin hojas, con su ramaje fino; conífera, palmera, arbusto y acacia son perennes; en otoño la copa
 *   mezcla amarillos, naranjas y rojos por racimo) · flores (null = sí en primavera) · nieve (null = sí en
 *   invierno: conífera y arbusto) · hojarasca (null = sí en otoño en frondoso y joven salvo detalle bajo: hojas
 *   caídas bajo la copa) · follaje (color: índice de la lista de la estación, nombre de paleta o "#hex") · tronco
 *   (color) · semilla (cada ejemplar distinto) · detalle ("alto" protagonista | "medio" media distancia | "bajo"
 *   fondo: menos tarjetas más grandes y sin ramas finas, misma silueta y color) · viento (0…1 al empezar; 0,3 =
 *   brisa) · direccionViento (° hacia donde sopla; 0 = +z) · tutor y alcorque (joven: estacas y cuadro de tierra;
 *   null = sí) · sombra (sombra de contacto, 0.35).
 * Colores: listas `follaje` ({primavera, verano, otono, invierno}), `conifera`, `tronco`, `flores` y `tierra`
 *   de la paleta del tema si existen; si no, unas por defecto (oscurecidas en temas planos/nocturnos).
 * api (ANIMABLE con GSAP; se aplica en cada cuadro, función de t: VM.tl.to(a, {viento: 1, duration: 2}, t)):
 *   viento (0 = quieto, 0,3 brisa, 1 ventarrón; el árbol se dobla, la copa cede y cada rama y racimo se mece con
 *   su fase; ráfagas que viajan en la dirección del viento: árboles vecinos se mueven con desfase) ·
 *   direccionViento (°) · hojas (0…1: escala del follaje; 0 = sin hojas, sirve para «crecer» o deshojar)
 *   medidas {altura, copa: {y, radio, alto}, tronco (radio en la base)} · partes {madera, follaje, copa (pivote
 *   de la copa en lo alto del tronco), inclinacion (pivote en la base), alcorque, hojarasca} · prototipo() →
 *   {partes: [{rol, geo, mat}], alto, radio, copa, viento: {ampT, ampC, frec}, shader(sh, U?)}: geometrías en
 *   reposo para instanciar cientos de ejemplares (InstancedMesh) con el viento en el shader (lo usa bioma). Los
 *   materiales llevan el atlas (map, normalMap, alphaTest): al clonarlos conservan el recorte, también en las
 *   sombras. `shader(sh, U)` (opcional, dentro del onBeforeCompile de quien instancia) añade el vaivén de ramas
 *   y racimos leyendo los uniformes uT, uViento y uDir de U.
 */
VMBiblioteca.definir("arbol", /*META*/{
  "id": "arbol",
  "nombre": "Árbol",
  "categoria": "naturaleza",
  "etiquetas": ["arbol", "arboles", "parque", "bosque", "jardin", "vereda", "calle", "pino", "conifera", "abeto", "palmera", "palma", "arbusto", "planta", "otono", "invierno", "primavera", "cerezo", "acacia", "sabana", "naturaleza", "exterior", "viento"],
  "descripcion": "Árbol con follaje de tarjetas de hojas texturizadas (recorte alfa) en racimos sobre un armazón de ramas y corteza con relieve: frondoso, conífera, palmera, arbolito de vereda, arbusto y acacia de sabana; estaciones con otoño mezclado, niveles de detalle y viento por rama.",
  "dimensiones": {"alto": 6.5, "ancho": 5.2, "fondo": 5.2, "nota": "frondoso; conífera 8 × 3,4; palmera 7,5 × 6; joven 3,6 × 1,8; arbusto 1,3 × 1,75; acacia 7 × 11"},
  "apoyo": "base del tronco en el suelo; frente +z",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "especie": {"defecto": "frondoso", "tipo": "texto", "opciones": ["frondoso", "conifera", "palmera", "joven", "arbusto", "acacia"]},
    "altura": {"defecto": null, "tipo": "numero", "doc": "metros; null = típica de la especie"},
    "copa": {"defecto": null, "tipo": "numero", "doc": "ancho de la copa en metros"},
    "densidad": {"defecto": 0.7, "tipo": "numero 0-1"},
    "estacion": {"defecto": "verano", "tipo": "texto", "opciones": ["primavera", "verano", "otono", "invierno"]},
    "flores": {"defecto": null, "tipo": "booleano", "doc": "null = sí en primavera"},
    "nieve": {"defecto": null, "tipo": "booleano", "doc": "null = sí en invierno (conífera y arbusto)"},
    "hojarasca": {"defecto": null, "tipo": "booleano", "doc": "null = sí en otoño (frondoso y joven, salvo detalle bajo)"},
    "follaje": {"defecto": null, "tipo": "indice|color", "doc": "índice de la lista de la estación, nombre de paleta o #hex"},
    "tronco": {"defecto": null, "tipo": "indice|color"},
    "semilla": {"defecto": 1, "tipo": "numero"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "medio", "bajo"]},
    "viento": {"defecto": 0.3, "tipo": "numero 0-1"},
    "direccionViento": {"defecto": 0, "tipo": "numero", "doc": "grados hacia donde sopla; 0 = +z"},
    "tutor": {"defecto": null, "tipo": "booleano", "doc": "joven: estacas"},
    "alcorque": {"defecto": null, "tipo": "booleano", "doc": "joven: cuadro de tierra con borde"},
    "sombra": {"defecto": 0.35, "tipo": "numero"}
  },
  "variantes": ["frondoso", "conifera", "palmera", "joven", "arbusto", "acacia"],
  "presets": {
    "parque": {"especie": "frondoso", "estacion": "verano"},
    "cerezo": {"especie": "frondoso", "estacion": "primavera", "altura": 5, "flores": true},
    "otono": {"especie": "frondoso", "estacion": "otono"},
    "pelado": {"especie": "frondoso", "estacion": "invierno"},
    "pino": {"especie": "conifera"},
    "abeto_nevado": {"especie": "conifera", "estacion": "invierno"},
    "palma": {"especie": "palmera"},
    "vereda": {"especie": "joven"},
    "arbusto": {"especie": "arbusto"},
    "sabana": {"especie": "acacia"},
    "fondo": {"especie": "frondoso", "detalle": "bajo", "sombra": 0}
  },
  "animaciones": ["viento", "direccionViento", "hojas"],
  "muestras": [
    {"titulo": "frondoso · verano", "opciones": {"especie": "frondoso", "semilla": 3}, "vista": {"az": 30, "el": 8}},
    {"titulo": "frondoso · primavera (cerezo)", "opciones": {"especie": "frondoso", "estacion": "primavera", "flores": true, "semilla": 8, "altura": 5.2}, "vista": {"az": 30, "el": 8}},
    {"titulo": "frondoso · otoño", "opciones": {"especie": "frondoso", "estacion": "otono", "semilla": 5}, "vista": {"az": 30, "el": 8}},
    {"titulo": "frondoso · invierno", "opciones": {"especie": "frondoso", "estacion": "invierno", "semilla": 3}, "vista": {"az": 30, "el": 8}},
    {"titulo": "conífera · invierno", "opciones": {"especie": "conifera", "estacion": "invierno", "semilla": 2}, "vista": {"az": 30, "el": 8}},
    {"titulo": "conífera · verano", "opciones": {"especie": "conifera", "semilla": 4}, "vista": {"az": 30, "el": 8}},
    {"titulo": "palmera · viento", "opciones": {"especie": "palmera", "semilla": 4, "viento": 1}, "vista": {"az": 30, "el": 8}},
    {"titulo": "acacia (sabana)", "opciones": {"especie": "acacia", "semilla": 3}, "vista": {"az": 30, "el": 6}},
    {"titulo": "joven (vereda)", "opciones": {"especie": "joven", "semilla": 6}, "vista": {"az": 30, "el": 12}},
    {"titulo": "arbusto · primavera", "opciones": {"especie": "arbusto", "estacion": "primavera", "semilla": 9}, "vista": {"az": 30, "el": 16}},
    {"titulo": "frondoso · detalle medio", "opciones": {"especie": "frondoso", "semilla": 3, "detalle": "medio"}, "vista": {"az": 30, "el": 8}},
    {"titulo": "frondoso · detalle bajo", "opciones": {"especie": "frondoso", "semilla": 3, "detalle": "bajo"}, "vista": {"az": 30, "el": 8}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G, T = K.tema;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const suave = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const ESP = ["frondoso", "conifera", "palmera", "joven", "arbusto", "acacia"];
  const esp = ESP.includes(op.especie) ? op.especie : "frondoso";
  if (esp !== op.especie) console.warn(`[arbol] especie «${op.especie}» desconocida; se usa frondoso`);
  const est = ["primavera", "verano", "otono", "invierno"].includes(op.estacion) ? op.estacion : "verano";
  const NIV = { alto: 0, medio: 1, bajo: 2 }[op.detalle] ?? 0;
  const bajo = NIV === 2;
  const semilla = (op.semilla | 0) || 1;
  const R = K.aleatorio(semilla * 7919 + ESP.indexOf(esp) * 131 + 17);
  const hh = (i, s) => K.hash(i, semilla * 977 + ESP.indexOf(esp) * 53 + s * 7);    // azar por índice (no depende del detalle)
  const dens = clamp(op.densidad === undefined || op.densidad === null ? 0.7 : op.densidad, 0, 1);
  const H = op.altura || { frondoso: 6.5, conifera: 8, palmera: 7.5, joven: 3.6, arbusto: 1.3, acacia: 7 }[esp] * (0.92 + 0.16 * R());
  const Wc = op.copa || { frondoso: H * 0.75, conifera: H * 0.42, palmera: H * 0.8, joven: Math.min(2.2, H * 0.5), arbusto: H * 1.35, acacia: H * 1.55 }[esp];
  const caduco = esp === "frondoso" || esp === "joven";
  const deshojado = est === "invierno" && caduco;
  const flores = op.flores === null || op.flores === undefined ? est === "primavera" && (caduco || esp === "arbusto") : !!op.flores;
  const nieve = op.nieve === null || op.nieve === undefined ? est === "invierno" && (esp === "conifera" || esp === "arbusto") : !!op.nieve;
  const hojarasca = op.hojarasca === null || op.hojarasca === undefined ? est === "otono" && caduco && !bajo : !!op.hojarasca;

  // ------------------------------------------------------------------ colores (tema → listas; si faltan, locales)
  const plano = T.plano || /nocturno/.test(T.nombre || "");
  const LOCAL = {
    follaje: { primavera: ["#8cc653", "#74b648", "#a3d465", "#69a944"], verano: ["#5aaa4c", "#4a9a45", "#68b655", "#3f8b40"],
      otono: ["#e2902f", "#d3642b", "#e9b93c", "#bd4a2a", "#c97a2a"], invierno: ["#4f7350", "#5a7d55"] },
    conifera: ["#2f6d4b", "#3a7b52", "#2a6143", "#40845a"],
    tronco: ["#6f4e35", "#5a4030", "#a08c74", "#3e3026", "#b39a74"],
    flores: ["#f7b9cf", "#f39dbd", "#fbd6e3"],
    tierra: ["#4a3628", "#5b4331"],
  };
  const oscuro = K.color("oscuro");
  function local(hex) {
    const c = new THREE.Color(hex);
    if (plano) { const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s * 0.62, hsl.l * 0.72); c.lerp(oscuro, 0.18); }
    return c;
  }
  function lista(nombre, sub) {
    let l = T.paleta[nombre];
    if (l && sub && !Array.isArray(l)) l = l[sub];
    if (Array.isArray(l) && l.length) return l.map((x) => new THREE.Color(x));
    l = sub ? LOCAL[nombre][sub] : LOCAL[nombre];
    return l.map(local);
  }
  const elegir = (param, l, def) => (param === null || param === undefined ? l[def % l.length].clone()
    : typeof param === "number" && Number.isInteger(param) ? l[param % l.length].clone() : K.color(param));
  const lFol = esp === "conifera" ? lista("conifera") : lista("follaje", esp === "arbusto" && est === "invierno" ? "invierno" : (esp === "acacia" || esp === "palmera") && (est === "otono" || est === "invierno") ? "verano" : est);   // perennes: sin otoño
  const cFol = elegir(op.follaje, lFol, Math.floor(R() * lFol.length));
  const cFol2 = lFol[(lFol.indexOf(lFol.find((c) => c.equals(cFol))) + 1 + Math.floor(R() * (lFol.length - 1))) % lFol.length] || cFol.clone().multiplyScalar(0.85);
  if (esp === "acacia" && (op.follaje === null || op.follaje === undefined)) { cFol.lerp(local("#8f9a48"), 0.35); cFol2.lerp(local("#6f8a3e"), 0.3); }  // verde oliva de sabana
  const lTr = lista("tronco");
  const cTronco = elegir(op.tronco, lTr, esp === "palmera" ? 2 : esp === "conifera" ? 1 : 0);
  if (esp === "acacia" && (op.tronco === null || op.tronco === undefined)) cTronco.lerp(lTr[2 % lTr.length], 0.3).multiplyScalar(0.85);
  if (deshojado && (op.tronco === null || op.tronco === undefined)) cTronco.lerp(lTr[2 % lTr.length], 0.25);
  const lFlor = lista("flores");
  const cFlor = lFlor[Math.floor(R() * lFlor.length)];
  const cNieve = K.color("claro");
  const lTierra = lista("tierra");
  const lVerde = lista("follaje", "verano");
  const hsl = (c) => { const o = {}; c.getHSL(o); return o; };
  const cRojo = est === "otono" ? lFol.slice().sort((a, b) => ((hsl(a).h + 0.5) % 1) - ((hsl(b).h + 0.5) % 1))[0] : cFol;   // el más rojo de la lista

  // ------------------------------------------------------------------ texturas (por código; una vez por página)
  const TX = window.__VMArbolTex || (window.__VMArbolTex = {});
  const rngFijo = (s) => { let n = 0; return () => K.hash(n++, s); };
  function atlasHojas() {
    if (TX.atlas) return TX.atlas;
    const N = 2048, C = 512;
    const mk = () => { const c = document.createElement("canvas"); c.width = c.height = N; return c; };
    const ca = mk(), cn = mk(), A = ca.getContext("2d"), B = cn.getContext("2d");
    const nrm = (nx, ny) => { const l = Math.hypot(nx, ny, 1); return `rgb(${Math.round((nx / l * 0.5 + 0.5) * 255)},${Math.round((ny / l * 0.5 + 0.5) * 255)},${Math.round((1 / l * 0.5 + 0.5) * 255)})`; };
    const gris = (g) => { const v = Math.round(clamp(g, 0, 1) * 255); return `rgb(${v},${v},${v})`; };
    // hoja: base en (x, y), apunta según ang (0 = hacia arriba), largo L, ancho W; dos mitades con pliegue
    function hoja(x, y, ang, L, W, g, tx, ty, forma) {
      const k1 = forma === "lanza" ? 0.75 : 1.05, k2 = forma === "lanza" ? 0.55 : 0.8;
      for (const s of [1, -1]) {
        for (const [ctx, col] of [[A, gris(g * (s > 0 ? 1 : 0.86))], [B, null]]) {
          ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
          ctx.beginPath(); ctx.moveTo(0, 0);
          ctx.bezierCurveTo(s * W * k1, -L * 0.18, s * W * k2, -L * 0.78, 0, -L); ctx.lineTo(0, 0); ctx.closePath();
          if (col) ctx.fillStyle = col;
          else { const c = Math.cos(ang), sn = Math.sin(ang), lx = tx + s * 0.35, ly = ty; ctx.fillStyle = nrm(lx * c - ly * sn, lx * sn + ly * c); }
          ctx.fill(); ctx.restore();
        }
      }
      A.save(); A.translate(x, y); A.rotate(ang); A.strokeStyle = gris(g * 0.7); A.lineWidth = Math.max(1, W * 0.08);
      A.beginPath(); A.moveTo(0, 0); A.lineTo(0, -L * 0.92); A.stroke(); A.restore();
    }
    function trazo(ctx, pts, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]); ctx.stroke(); }
    const plana = nrm(0, 0);
    const DIB = {
      ancha(r, v) {          // mata de hojas anchas: ramitas desde la base y hojas que irradian, de atrás (oscuras) adelante
        const hs = [], cx = C * 0.5, cy = C * 0.52, nr = 7;
        for (let k = 0; k < nr; k++) {
          const a = (k / (nr - 1) - 0.5) * 2.4 + (r() - 0.5) * 0.3, L = C * (0.16 + 0.08 * r());
          const x1 = cx + Math.sin(a) * L, y1 = C * 0.74 - Math.cos(a) * L * 1.1;      // ramitas cortas dentro de la mata (sin abanico debajo)
          trazo(A, [[cx, C * 0.76], [x1, y1]], 3, gris(0.42)); trazo(B, [[cx, C * 0.76], [x1, y1]], 3, plana);
        }
        const n = v === 3 ? 95 : 75;
        for (let i = 0; i < n; i++) {
          const a = r() * 6.2832, rr = Math.sqrt(r()), x = cx + Math.cos(a) * rr * C * 0.36, y = cy + Math.sin(a) * rr * C * 0.38;
          const ang = Math.atan2(x - cx, -(y - C * 0.8)) + (r() - 0.5) * 1.6;
          hs.push({ x, y, a: ang, L: C * (0.075 + 0.045 * r()) * (v === 2 ? 1.2 : v === 3 ? 0.85 : 1), d: r() * 0.7 + 0.3 * (1 - rr) });
        }
        hs.sort((a, b) => a.d - b.d);
        for (const h of hs) hoja(h.x, h.y, h.a, h.L, h.L * (v === 2 ? 0.52 : 0.42), 0.52 + 0.48 * h.d, (r() - 0.5) * 0.9, (r() - 0.5) * 0.9 - 0.2, "oval");
      },
      aguja(r, v) {          // ramilla de conífera: eje, ramitas alternas y agujas a ambos lados (vista en planta)
        const ramas = [[C * 0.5, C * 0.98, C * 0.5, C * 0.04, 6]];
        for (let k = 0; k < 9; k++) { const y = C * (0.88 - k * 0.09), s = k % 2 ? 1 : -1, L = C * (0.34 - k * 0.025) * (0.85 + 0.3 * r()); ramas.push([C * 0.5, y, C * 0.5 + s * L * 0.82, y - L * 0.55, 4]); }
        for (const [x0, y0, x1, y1, w] of ramas) {
          const L0 = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L0, uy = (y1 - y0) / L0, n = Math.floor(L0 / (v ? 5 : 6));
          for (let i = 2; i < n; i++) {
            const px = x0 + ux * i * (L0 / n), py = y0 + uy * i * (L0 / n), la = (16 + 8 * r()) * (1 - 0.35 * i / n);
            for (const s of [1, -1]) {
              const ang = s * (0.95 + 0.25 * r()), cx = ux * Math.cos(ang) - uy * Math.sin(ang), cy = ux * Math.sin(ang) + uy * Math.cos(ang);
              const g = 0.55 + 0.45 * r();
              trazo(A, [[px, py], [px + cx * la, py + cy * la]], 3, gris(g));
              trazo(B, [[px, py], [px + cx * la, py + cy * la]], 3, nrm(-cy * 0.7 * s, cx * 0.7 * s));
            }
          }
          trazo(A, [[x0, y0], [x1, y1]], w, gris(0.42)); trazo(B, [[x0, y0], [x1, y1]], w, plana);
        }
      },
      menuda(r, v) {         // hoja menuda (acacia): pinnas con foliolos diminutos en abanico
        for (let f = 0; f < 7; f++) {
          const a = (f - 3) * 0.42 + (r() - 0.5) * 0.25, L = C * (0.36 + 0.1 * r()), x0 = C * 0.5 + (r() - 0.5) * C * 0.2, y0 = C * 0.92;
          const x1 = x0 + Math.sin(a) * L, y1 = y0 - Math.cos(a) * L;
          trazo(A, [[x0, y0], [x1, y1]], 3, gris(0.45)); trazo(B, [[x0, y0], [x1, y1]], 3, plana);
          for (let i = 2; i < 12; i++) {
            const u = i / 12, px = x0 + (x1 - x0) * u, py = y0 + (y1 - y0) * u;
            for (const s of [1, -1]) {
              const b = a + s * 1.2, pl = C * 0.07 * (1.1 - 0.5 * u), qx = px + Math.sin(b) * pl, qy = py - Math.cos(b) * pl;
              trazo(A, [[px, py], [qx, qy]], 2, gris(0.5)); trazo(B, [[px, py], [qx, qy]], 2, plana);
              for (let j = 1; j <= 5; j++) {
                const w = j / 5.5, fx = px + (qx - px) * w, fy = py + (qy - py) * w, g = 0.6 + 0.4 * r();
                for (const s2 of [1, -1]) hoja(fx, fy, b + s2 * 1.1, 11, 4.5, g, s2 * 0.4, (r() - 0.5) * 0.6, "oval");
              }
            }
          }
        }
      },
      flor(r) {              // ramillete de flores de cinco pétalos con algunas hojitas detrás
        for (let k = 0; k < 10; k++) hoja(C * (0.2 + 0.6 * r()), C * (0.3 + 0.6 * r()), (r() - 0.5) * 3, C * 0.1, C * 0.04, 0.45 + 0.2 * r(), r() - 0.5, r() - 0.5, "oval");
        trazo(A, [[C * 0.5, C * 0.98], [C * 0.48, C * 0.2]], 5, gris(0.4));
        for (let k = 0; k < 60; k++) {
          const ang = r() * 6.283, rad = Math.sqrt(r()) * C * 0.38, x = C * 0.5 + Math.cos(ang) * rad, y = C * 0.5 + Math.sin(ang) * rad * 1.1, rp = C * (0.014 + 0.007 * r()), g = 0.82 + 0.18 * r(), a0 = r() * 6.28;
          const tx = (r() - 0.5) * 0.6, ty = (r() - 0.5) * 0.6;
          for (let p = 0; p < 5; p++) {
            const b = a0 + p * 1.2566, px = x + Math.cos(b) * rp * 0.9, py = y + Math.sin(b) * rp * 0.9;
            A.fillStyle = gris(g * (0.9 + 0.1 * (p % 2))); A.beginPath(); A.ellipse(px, py, rp, rp * 0.75, b, 0, 6.283); A.fill();
            B.fillStyle = nrm(tx + Math.cos(b) * 0.4, ty + Math.sin(b) * 0.4); B.beginPath(); B.ellipse(px, py, rp, rp * 0.75, b, 0, 6.283); B.fill();
          }
          A.fillStyle = gris(0.55); A.beginPath(); A.arc(x, y, rp * 0.35, 0, 6.283); A.fill();
        }
      },
      ramilla(r) {           // ramaje desnudo fino (invierno)
        const rama = (x, y, a, L, w, n) => {
          const x1 = x + Math.sin(a) * L, y1 = y - Math.cos(a) * L;
          trazo(A, [[x, y], [x1, y1]], w, gris(0.55 + 0.25 * r())); trazo(B, [[x, y], [x1, y1]], w, nrm(Math.cos(a) * 0.3, Math.sin(a) * 0.3));
          if (n > 0) for (let k = 0; k < 2 + (r() < 0.4 ? 1 : 0); k++) { const u = 0.45 + 0.5 * r(); rama(x + (x1 - x) * u, y + (y1 - y) * u, a + (r() - 0.5) * 1.3, L * (0.5 + 0.25 * r()), Math.max(1.5, w * 0.62), n - 1); }
        };
        rama(C * 0.5, C * 0.98, (r() - 0.5) * 0.2, C * 0.4, 9, 5);
      },
      palma(r, v) {          // foliolos de palmera: raquis al centro (u = 0,5), base abajo; se estira ~2,5× a lo largo
        trazo(A, [[C * 0.5, C], [C * 0.5, 0]], 9, gris(0.6)); trazo(B, [[C * 0.5, C], [C * 0.5, 0]], 9, plana);
        for (let y = C * 0.97; y > C * 0.02; y -= v ? 9 : 7) {
          const u = 1 - y / C;
          for (const s of [1, -1]) {
            if (v && r() < 0.3) continue;
            const L = (C * 0.47) * Math.pow(Math.sin(Math.PI * clamp(u * 1.05 + 0.04, 0, 1)), 0.45) * (0.9 + 0.1 * r());
            const a = 0.42 + 0.1 * r() + (v ? 0.25 * r() : 0), x1 = C * 0.5 + s * L, y1 = y - L * Math.tan(a) * 0.55;
            const g = 0.62 + 0.38 * r();
            A.fillStyle = gris(g); A.beginPath(); A.moveTo(C * 0.5, y - 3); A.lineTo(x1, y1); A.lineTo(C * 0.5, y + 3); A.fill();
            B.fillStyle = nrm(s * (r() * 0.4), -0.55); B.beginPath(); B.moveTo(C * 0.5, y - 3); B.lineTo(x1, y1); B.lineTo(C * 0.5, y + 3); B.fill();
          }
        }
      },
      suelo(r) {             // hojas caídas sueltas
        for (let k = 0; k < 34; k++) hoja(C * (0.1 + 0.8 * r()), C * (0.1 + 0.85 * r()), r() * 6.28, C * (0.09 + 0.05 * r()), C * 0.04, 0.5 + 0.5 * r(), r() - 0.5, r() - 0.5, "oval");
      },
    };
    const CELDAS = ["ancha", "ancha", "ancha", "ancha", "aguja", "aguja", "menuda", "menuda", "flor", "flor", "ramilla", "ramilla", "palma", "palma", "suelo", "suelo"];
    const vari = {};
    CELDAS.forEach((tipo, i) => {
      const v = (vari[tipo] = (vari[tipo] ?? -1) + 1);
      const x0 = (i % 4) * C, y0 = Math.floor(i / 4) * C;
      for (const ctx of [A, B]) { ctx.save(); ctx.beginPath(); ctx.rect(x0 + 6, y0 + 6, C - 12, C - 12); ctx.clip(); ctx.translate(x0, y0); }
      DIB[tipo](rngFijo(4099 + i * 97), v);
      A.restore(); B.restore();
    });
    // post: color de los píxeles transparentes = color medio (sin bordes negros) y cadena de mips que conserva cobertura
    const da = A.getImageData(0, 0, N, N).data, dn = B.getImageData(0, 0, N, N).data;
    let sr = 0, sg = 0, sb = 0, sn = 0;
    for (let i = 0; i < da.length; i += 4) if (da[i + 3] > 128) { sr += da[i]; sg += da[i + 1]; sb += da[i + 2]; sn++; }
    sr = Math.round(sr / sn); sg = Math.round(sg / sn); sb = Math.round(sb / sn);
    for (let i = 0; i < da.length; i += 4) {
      if (da[i + 3] < 6) { da[i] = sr; da[i + 1] = sg; da[i + 2] = sb; da[i + 3] = 0; dn[i] = 128; dn[i + 1] = 128; dn[i + 2] = 255; }
      dn[i + 3] = 255;
    }
    function mips(d0, alfa) {
      const L = [{ data: new Uint8Array(d0.buffer.slice(0)), width: N, height: N }];
      let w = N, nivel = 0;
      while (w > 1) {
        const src = L[L.length - 1].data, w2 = w >> 1, out = new Uint8Array(w2 * w2 * 4); nivel++;
        for (let y = 0; y < w2; y++) for (let x = 0; x < w2; x++) {
          let r = 0, g = 0, b = 0, a = 0, pa = 0;
          const j0 = (y * 2 * w + x * 2) * 4;
          for (let q = 0; q < 4; q++) {
            const j = j0 + (q & 1) * 4 + (q >> 1) * w * 4, aa = alfa ? src[j + 3] + 1 : 1;
            r += src[j] * aa; g += src[j + 1] * aa; b += src[j + 2] * aa; pa += aa; a += src[j + 3];
          }
          const o = (y * w2 + x) * 4;
          out[o] = r / pa; out[o + 1] = g / pa; out[o + 2] = b / pa;
          out[o + 3] = alfa ? Math.min(255, (a / 4) * (1 + 0.2 * nivel)) : 255;
        }
        L.push({ data: out, width: w2, height: w2 }); w = w2;
      }
      return L;
    }
    function tex(d, color) {
      const m = mips(d, color);
      const t = new THREE.DataTexture(m[0].data, N, N, THREE.RGBAFormat);
      t.mipmaps = m; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
      return t;
    }
    const celda = (tipo, v) => {
      const idx = CELDAS.map((x, i) => (x === tipo ? i : -1)).filter((i) => i >= 0);
      const k = idx[(Math.abs(Math.floor(v)) || 0) % idx.length];
      const x0 = (k % 4) * C, y0 = Math.floor(k / 4) * C, m = 8;
      return [(x0 + m) / N, (y0 + m) / N, (x0 + C - m) / N, (y0 + C - m) / N];      // u0, v0 (arriba del lienzo), u1, v1 (abajo)
    };
    TX.atlas = { map: tex(da, true), normal: tex(dn, false), celda };
    return TX.atlas;
  }
  // corteza: altura procedural repetible → color (gris, se tiñe por vértice) y mapa normal
  function corteza(tipo) {
    const k = "corteza_" + tipo;
    if (TX[k]) return TX[k];
    const W = 256, Hh = 512, h = new Float32Array(W * Hh);
    const rf = rngFijo(tipo.length * 733 + 11);
    const PX = 8, PY = 16, lat = Array.from({ length: PX * PY }, () => rf());
    const vn = (x, y, px, py) => {           // ruido de valor periódico (px × py celdas)
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const g = (a, b) => lat[((((b % py) + py) % py) * PX + (((a % px) + px) % px)) % lat.length];
      return (g(xi, yi) * (1 - sx) + g(xi + 1, yi) * sx) * (1 - sy) + (g(xi, yi + 1) * (1 - sx) + g(xi + 1, yi + 1) * sx) * sy;
    };
    const fbm = (u, v, o) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vn(u * f * PX, v * f * PY, PX * f, PY * f); a *= 0.5; f *= 2; } return s; };
    const pts = tipo === "escamas" ? Array.from({ length: 60 }, () => [rf(), rf()]) : null;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / Hh;
      let z;
      if (tipo === "surcos") {
        const d = fbm(u, v * 0.5, 3);
        z = Math.pow(Math.abs(Math.sin(Math.PI * (u * 6 + d * 1.8))), 0.45) * (0.75 + 0.25 * fbm(u * 2, v * 2, 2)) - 0.25 * Math.pow(fbm(u * 4, v * 0.25, 2), 3);
      } else if (tipo === "escamas") {
        let d1 = 9, d2 = 9;
        for (const [px, py] of pts) {
          let dx = Math.abs(u - px); dx = Math.min(dx, 1 - dx); let dy = Math.abs(v - py); dy = Math.min(dy, 1 - dy);
          const d = Math.hypot(dx * 1.6, dy * 0.8);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        z = suave(0, 0.035, d2 - d1) * (0.75 + 0.25 * fbm(u * 2, v * 2, 3));
      } else {        // palma: cicatrices de las hojas en rombo
        const a = (u * 3 + v * 6) % 1, b = (-u * 3 + v * 6 + 6) % 1;
        z = suave(0, 0.3, Math.min(a, 1 - a)) * 0.55 + suave(0, 0.22, Math.min(b, 1 - b)) * 0.45 + 0.15 * fbm(u * 2, v * 2, 2);
      }
      h[y * W + x] = z;
    }
    const mk = (W2, H2) => { const c = document.createElement("canvas"); c.width = W2; c.height = H2; return c; };
    const cc = mk(W, Hh), cn = mk(W, Hh), ic = cc.getContext("2d").createImageData(W, Hh), inn = cn.getContext("2d").createImageData(W, Hh);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, o = i * 4, z = h[i];
      const g = Math.round(255 * clamp(0.42 + 0.58 * z, 0, 1));
      ic.data[o] = g; ic.data[o + 1] = g; ic.data[o + 2] = g; ic.data[o + 3] = 255;
      const dx = (h[y * W + (x + 1) % W] - h[y * W + (x + W - 1) % W]) * 3, dy = (h[((y + 1) % Hh) * W + x] - h[((y + Hh - 1) % Hh) * W + x]) * 3;
      const l = Math.hypot(dx, dy, 1);
      inn.data[o] = Math.round((-dx / l * 0.5 + 0.5) * 255); inn.data[o + 1] = Math.round((dy / l * 0.5 + 0.5) * 255); inn.data[o + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); inn.data[o + 3] = 255;
    }
    cc.getContext("2d").putImageData(ic, 0, 0); cn.getContext("2d").putImageData(inn, 0, 0);
    const t = (c, color) => { const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; if (color) x.colorSpace = THREE.SRGBColorSpace; return x; };
    TX[k] = { map: t(cc, true), normal: t(cn, false) };
    return TX[k];
  }
  const AT = atlasHojas();

  // ------------------------------------------------------------------ constructor de geometría (posición, normal, uv, color, viento)
  // aViento = (fase, flex): flex 0 = rígido (tronco), 1 = punta de rama o racimo (lo que más se mueve)
  function Malla() { this.f = []; this.p = []; this.n = []; this.u = []; this.c = []; this.w = []; this.i = []; this.nv = 0; }
  Malla.prototype.v = function (p, n, u, v, c, fase, flex, nc) {
    if (nc) this.f.push(nc.x, nc.y, nc.z); else this.f.push(0, 0, 0);
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(c.r, c.g, c.b); this.w.push(fase, flex);
    return this.nv++;
  };
  Malla.prototype.t = function (a, b, c) { this.i.push(a, b, c); };
  Malla.prototype.geo = function () {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute("aViento", new THREE.Float32BufferAttribute(this.w, 2));
    if (this.conCara) g.setAttribute("aCara", new THREE.Float32BufferAttribute(this.f, 3));
    g.setIndex(this.nv > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  };
  const UP = new THREE.Vector3(0, 1, 0);
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const perpA = (d) => (Math.abs(d.y) < 0.9 ? new THREE.Vector3().crossVectors(d, UP) : new THREE.Vector3().crossVectors(d, v3(1, 0, 0))).normalize();
  // tubo por una polilínea (marcos por transporte paralelo); rad(i, θ) o lista de radios; uv: u alrededor, v en metros/1,2
  function tubo(M, pts, rads, lados, col, fase, f0, f1, lob) {
    const n = pts.length, Ts = [];
    for (let i = 0; i < n; i++) Ts.push(pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
    let N = perpA(Ts[0]), Bn = new THREE.Vector3();
    let largo = 0; const tot = pts.reduce((s, p, i) => s + (i ? p.distanceTo(pts[i - 1]) : 0), 0) || 1;
    const ku = Math.max(1, Math.round(2 * Math.PI * (Array.isArray(rads) ? rads[0] : 0.1) / 0.55));
    const base = M.nv, dir = new THREE.Vector3(), P = new THREE.Vector3(), cc = new THREE.Color();
    for (let i = 0; i < n; i++) {
      if (i) { largo += pts[i].distanceTo(pts[i - 1]); const q = new THREE.Quaternion().setFromUnitVectors(Ts[i - 1], Ts[i]); N.applyQuaternion(q); }
      Bn.crossVectors(Ts[i], N).normalize();
      const r0 = Array.isArray(rads) ? rads[i] : rads, fl = f0 + (f1 - f0) * (largo / tot);
      for (let j = 0; j <= lados; j++) {
        const th = j / lados * 6.2832;
        dir.copy(N).multiplyScalar(Math.cos(th)).addScaledVector(Bn, Math.sin(th));
        const r = r0 * (lob ? lob(i, th, pts[i]) : 1);
        P.copy(pts[i]).addScaledVector(dir, r);
        cc.copy(col).multiplyScalar(pts[i].y < 0.6 ? 0.75 + 0.25 * suave(-0.1, 0.6, pts[i].y) : 1);
        M.v(P, dir, j / lados * ku, largo / 1.2, cc, fase, fl);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < lados; j++) {
      const a = base + i * (lados + 1) + j, b = a + lados + 1;
      M.t(a, b, a + 1); M.t(a + 1, b, b + 1);
    }
  }
  // curva de a a b con un empuje lateral (comba) en el medio: n puntos
  function curva(a, b, comba, n) {
    const c = a.clone().add(b).multiplyScalar(0.5).add(comba), r = [];
    for (let i = 0; i <= n; i++) { const t = i / n; r.push(a.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(b, t * t)); }
    return r;
  }
  // tarjeta de dos caras: centro c, normal geométrica nG, «arriba» de la tarjeta upT, tamaño (ancho, alto), celda del atlas,
  // normal de iluminación nL (de copa), colores de frente y dorso, ancla: 0 = centrada, 1 = base en c; pliegue (en V)
  const _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _q = new THREE.Vector3();
  function tarjeta(M, c, nG, upT, ancho, alto, cel, nL, colF, colB, fase, flex, ancla, pliegue) {
    _t2.copy(upT).addScaledVector(nG, -upT.dot(nG)).normalize();
    _t1.crossVectors(_t2, nG).normalize();
    const y0 = ancla ? 0 : -alto / 2, [u0, v0, u1, v1] = cel, pl = pliegue || 0;
    const cols = [-1, 0, 1];
    for (const cara of [1, -1]) {
      const b = M.nv, col = cara > 0 ? colF : colB;
      for (const fila of [0, 1]) for (const x of cols) {
        _q.copy(c).addScaledVector(_t1, x * ancho / 2).addScaledVector(_t2, y0 + fila * alto).addScaledVector(nG, (x === 0 ? pl : 0) * ancho);
        M.v(_q, nL, u0 + (x + 1) / 2 * (u1 - u0), fila ? v0 : v1, col, fase, flex, nG);
      }
      for (const k of [0, 1]) {
        const a = b + k, bb = b + k + 1, cc = b + 3 + k, d = b + 4 + k;
        if (cara > 0) { M.t(a, bb, d); M.t(a, d, cc); } else { M.t(a, d, bb); M.t(a, cc, d); }
      }
    }
  }

  // ------------------------------------------------------------------ estructura
  const MW = new Malla(), MF = new Malla(), MS = new Malla(); MF.conCara = true;     // madera, follaje (coords de la copa), hojarasca
  const suelo = [];          // alcorque (piezas {geo, m})
  const g = new THREE.Group(); g.name = "arbol";
  const inclin = new THREE.Group(); g.add(inclin);
  const copa = new THREE.Group(); inclin.add(copa);
  const tmp = new THREE.Color(), tmp2 = new THREE.Color();
  let yCopa = 0, rCopa = 0, altoCopa = 0, r0 = 0.1;
  const pivote = new THREE.Vector3();
  const lados = (n) => K.segmentos([n, Math.max(5, Math.round(n * 0.6)), Math.max(4, Math.round(n * 0.4))][NIV]);
  const corteza0 = esp === "palmera" ? "palma" : esp === "conifera" ? "escamas" : "surcos";
  const fr = [0, 1, 2].map(() => ({ d: v3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), f: 7 + R() * 5, fase: R() * 6.28 }));
  const ruido = (p, esc) => fr.reduce((s, w) => s + Math.sin(w.d.dot(p) * w.f * (esc || 1) + w.fase), 0) / 3;

  // racimos → tarjetas (follaje en coordenadas de la copa: se resta el pivote)
  // cl: {c (coords del árbol), r, fase, k}; env: {c: centro de copa, rx, ry}; opciones por especie
  function follajeRacimos(cls, env, o) {
    const nT = o.tarjetas[NIV], esc = o.escala[NIV];
    for (const cl of cls) {
      const k = cl.k;
      // color del racimo: dos tonos de la lista; otoño: mezcla de la lista, más rojo afuera y arriba, algo de verde adentro
      const col = cFol.clone().lerp(cFol2, hh(k, 11) * 0.6);
      const rel = Math.min(1.2, Math.hypot((cl.c.x - env.c.x) / env.rx, (cl.c.y - env.c.y) / env.ry, (cl.c.z - env.c.z) / env.rx));
      const hN = clamp((cl.c.y - (env.c.y - env.ry)) / (2 * env.ry), 0, 1);
      if (est === "otono" && (op.follaje === null || op.follaje === undefined) && !o.perenne) {
        col.lerp(lFol[Math.floor(hh(k, 12) * lFol.length)], 0.2 + 0.4 * hh(k, 13));
        col.lerp(cRojo, 0.4 * suave(0.6, 1.0, rel) * hN * hh(k, 16));
        if (hh(k, 14) < 0.22 && rel < 0.85) col.lerp(lVerde[0], 0.4);
      }
      col.multiplyScalar(0.88 + 0.24 * hh(k, 15));
      for (let j = 0; j < nT; j++) {
        const s = k * 16 + j, rr = cl.r * (nT > 1 ? 0.75 : 0.15);
        const c = cl.c.clone().add(v3((hh(s, 21) - 0.5) * 2 * rr, (hh(s, 22) - 0.5) * 2 * rr * (o.plano ? 0.35 : 1), (hh(s, 23) - 0.5) * 2 * rr));
        const fuera = c.clone().sub(env.c); fuera.y *= env.rx / env.ry; fuera.normalize();
        const desdeRac = c.clone().sub(cl.c).normalize();
        let nG;
        if (o.plano) nG = v3((hh(s, 24) - 0.5) * 1.8, 1, (hh(s, 25) - 0.5) * 1.8).normalize();
        else nG = fuera.clone().multiplyScalar(0.6).add(v3(hh(s, 24) - 0.5, hh(s, 25) - 0.5, hh(s, 26) - 0.5).multiplyScalar(1.5)).normalize();
        const upT = o.colgante ? v3(0, -1, 0) : o.plano ? v3(hh(s, 27) - 0.5, 0, hh(s, 28) - 0.5).normalize() : v3(hh(s, 27) - 0.5, 0.6, hh(s, 28) - 0.5).add(fuera.clone().multiplyScalar(0.5)).normalize();
        const nL = fuera.clone().multiplyScalar(0.55).add(desdeRac.multiplyScalar(0.3)).add(v3(0, 0.25, 0)).normalize();
        const tam = cl.r * 1.65 * esc * (0.85 + 0.3 * hh(s, 29));
        // oclusión: interior y base de la copa más oscuros
        const ao = (0.42 + 0.58 * suave(0.25, 1.0, Math.hypot((c.x - env.c.x) / env.rx, (c.y - env.c.y) / env.ry, (c.z - env.c.z) / env.rx))) * (0.72 + 0.28 * hN);
        let cel, cF;
        if (o.desnudo) { cel = AT.celda("ramilla", s); cF = cTronco.clone().multiplyScalar(1.05); }
        else if (flores && hh(s, 30) < (op.flores === true ? 0.62 : 0.3)) { cel = AT.celda("flor", s); cF = lFlor[Math.floor(hh(s, 31) * lFlor.length)].clone(); }
        else { cel = AT.celda(o.hoja, j + k); cF = col.clone().multiplyScalar(0.92 + 0.16 * hh(s, 32)); if (est === "otono" && !o.perenne && (op.follaje === null || op.follaje === undefined)) cF.lerp(lFol[Math.floor(hh(s, 33) * lFol.length)], 0.3 * hh(s, 34)); }
        cF.multiplyScalar(ao);
        const cB = cF.clone().multiplyScalar(0.9);
        if (nieve && !o.desnudo && nG.y > 0.25 && ruido(c, 1.1) > -0.35) cF.lerp(cNieve, clamp((nG.y - 0.25) * 1.6, 0, 0.85));
        cF.multiplyScalar(1.2); cB.multiplyScalar(1.2);
        tarjeta(MF, c.sub(pivote), nG, upT, tam, tam * (o.alto || 1), cel, nL, cF, cB, cl.fase, 1, 0, NIV === 0 ? 0.12 : 0.08);
      }
    }
  }
  // armazón: primarias desde la cruz del tronco, secundarias por grupo de racimos, ramitas a cada racimo
  function armazon(cruz, cls, env, o) {
    const nP = o.primarias;
    const a0 = R() * 6.2832, prim = [];
    for (let i = 0; i < nP; i++) {
      const th = a0 + i * 6.2832 / nP + (R() - 0.5) * 0.6;
      const e = v3(Math.cos(th) * env.rx * o.alcanceP, env.c.y + env.ry * (o.subeP + (R() - 0.5) * 0.3), Math.sin(th) * env.rx * o.alcanceP);
      const ini = cruz.clone().add(v3(0, (R() - 0.3) * o.escalonP, 0));
      prim.push({ th, a: ini, b: e, cls: [] });
    }
    for (const cl of cls) {          // cada racimo a la primaria de azimut más parecido
      const az = Math.atan2(cl.c.z, cl.c.x);
      let best = prim[0], bd = 9;
      for (const p of prim) { const d = Math.abs(Math.atan2(Math.sin(az - p.th), Math.cos(az - p.th))); if (d < bd) { bd = d; best = p; } }
      best.cls.push(cl);
    }
    const rp = r0 * o.radioP;
    prim.forEach((p, pi) => {
      const fP = hh(pi, 41) * 6.28;
      const ptsP = curva(p.a, p.b, v3(0, -0.12 * p.a.distanceTo(p.b), 0).add(v3(Math.cos(p.th), 0, Math.sin(p.th)).multiplyScalar(0.1 * p.a.distanceTo(p.b))), [6, 4, 3][NIV]);
      tubo(MW, ptsP, ptsP.map((_, i) => rp * (1 - 0.55 * i / (ptsP.length - 1))), lados(8), cTronco, fP, 0.05, 0.3);
      if (bajo && !deshojado) return;
      const m = Math.max(1, Math.min(3, Math.ceil(p.cls.length / 4)));
      const orden = p.cls.slice().sort((a, b) => (a.c.y - b.c.y) || 0);
      for (let s = 0; s < m; s++) {
        const grupo = orden.slice(Math.floor(s * orden.length / m), Math.floor((s + 1) * orden.length / m));
        if (!grupo.length) continue;
        const cen = grupo.reduce((acc, q) => acc.add(q.c), v3(0, 0, 0)).multiplyScalar(1 / grupo.length);
        const ini = ptsP[Math.round((0.45 + 0.4 * hh(pi * 8 + s, 42)) * (ptsP.length - 1))].clone();
        const fin = ini.clone().lerp(cen, 0.85); if (o.plana) fin.y = Math.min(fin.y, ini.y + 0.35 * Math.hypot(fin.x - ini.x, fin.z - ini.z));
        const fS = fP + hh(pi * 8 + s, 43) * 2;
        const ptsS = curva(ini, fin, v3(0, 0.1 * ini.distanceTo(fin), 0), [4, 3, 2][NIV]);
        tubo(MW, ptsS, ptsS.map((_, i) => rp * 0.5 * (1 - 0.6 * i / (ptsS.length - 1))), lados(6), cTronco, fS, 0.3, 0.75);
        if (NIV === 2 || (NIV === 1 && !deshojado)) { grupo.forEach((q) => { q.fase = fS + hh(q.k, 44) * 0.6; }); continue; }
        for (const q of grupo) {        // ramitas hasta cada racimo (alto; medio en invierno)
          q.fase = fS + hh(q.k, 44) * 0.6;
          let mejor = ptsS[1], md = 1e9;
          for (const pt of ptsS.slice(1)) { const d = pt.distanceTo(q.c); if (d < md) { md = d; mejor = pt; } }
          const fin2 = mejor.clone().lerp(q.c, deshojado ? 1.05 : 0.9);
          const pts2 = curva(mejor, fin2, v3(0, 0.08 * md, 0), 2);
          tubo(MW, pts2, [rp * 0.2, rp * 0.13, rp * 0.06], lados(4), cTronco, q.fase, 0.75, 1);
          if (deshojado && NIV === 0) for (let t = 0; t < 2; t++) {      // ramitas finas extra del invierno
            const d = fin2.clone().sub(mejor).normalize().add(v3(hh(q.k * 4 + t, 45) - 0.5, 0.6, hh(q.k * 4 + t, 46) - 0.5)).normalize();
            const b0 = mejor.clone().lerp(fin2, 0.5 + 0.4 * hh(q.k * 4 + t, 47));
            tubo(MW, [b0, b0.clone().addScaledVector(d, q.r * 0.9)], [rp * 0.07, rp * 0.03], 3, cTronco, q.fase, 0.85, 1);
          }
        }
      }
    });
  }
  // racimos sobre una envolvente elipsoidal con lóbulos y huecos (dirección por espiral áurea, desorden por semilla)
  function racimosElipsoide(env, n, rBase, o) {
    const cls = [], ga = Math.PI * (3 - Math.sqrt(5));
    const lob = [0, 1].map((i) => ({ d: v3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), f: 2.5 + i * 2.2, a: 0.14 / (1 + i), fase: R() * 6.28 }));
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - y * y), th = i * ga + (hh(i, 1) - 0.5) * 0.5;
      const d = v3(Math.cos(th) * rr, y + (hh(i, 2) - 0.5) * 0.15, Math.sin(th) * rr).normalize();
      if (d.y < o.corteAbajo) continue;
      const hueco = 0.5 + 0.5 * Math.sin(d.x * 4.1 + d.y * 3.3 + d.z * 5.2 + semilla);
      if (hh(i, 3) < (1 - dens) * 0.55 * hueco + 0.06) continue;           // huecos por donde se ve el cielo
      let k = 1; for (const w of lob) k += w.a * Math.sin(w.d.dot(d) * w.f + w.fase);
      const prof = hh(i, 4) < 0.28 ? 0.5 + 0.2 * hh(i, 5) : 0.84 + 0.12 * hh(i, 5);
      const c = v3(d.x * env.rx * k * prof, d.y * env.ry * k * prof * (d.y < 0 ? o.aplastar : 1), d.z * env.rx * k * prof).add(env.c);
      cls.push({ c, r: rBase * (0.8 + 0.4 * hh(i, 6)), fase: hh(i, 7) * 6.28, k: i });
    }
    return cls;
  }
  // tronco de torno con raíces (lóbulos en la base) y leve inclinación
  function tronco(alto, rad, curvat, conico, raices) {
    const n = [9, 6, 4][NIV], pts = [];
    const lean = v3((R() - 0.5) * curvat, 0, (R() - 0.5) * curvat);
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(v3(lean.x * t * t * alto, -0.12 + (alto + 0.12) * t, lean.z * t * t * alto)); }
    const fl = R() * 6.28, nr = 4 + Math.floor(R() * 3);
    const rads = pts.map((p) => rad * (1 - conico * clamp(p.y / alto, 0, 1)) + rad * 0.5 * Math.exp(-Math.max(0, p.y) / (0.18 + rad * 1.5)));
    tubo(MW, pts, rads, lados(14), cTronco, 0, 0, 0, raices ? (i, th, p) => 1 + raices * Math.exp(-Math.max(0, p.y) / 0.45) * Math.pow(Math.max(0, Math.cos(nr * th / 2 + fl)), 4) : null);
    return pts[n];
  }

  if (esp === "frondoso" || esp === "joven" || esp === "acacia" || esp === "arbusto") {
    const joven = esp === "joven", acacia = esp === "acacia", arbusto = esp === "arbusto";
    const rx = Wc / 2;
    let env, cruz, cls;
    if (acacia) {
      // copa plana tipo sombrilla: capa delgada arriba; el tronco se abre bajo (≈35 % del alto) en ramas que se abren
      r0 = 0.06 + H * 0.022;
      const yTop = H, grosor = Math.max(0.8, H * 0.17);
      env = { c: v3(0, yTop - grosor * 0.55, 0), rx, ry: grosor * 0.75 };
      cruz = tronco(H * 0.36, r0, 0.35, 0.3, 0.25);
      pivote.copy(cruz);
      cls = [];
      const nPad = 6 + Math.floor(R() * 4), pads = [];
      for (let i = 0; i < nPad; i++) { const a = i * 2.39996 + R(), rr = rx * (0.2 + 0.7 * Math.sqrt((i + 0.5) / nPad)); pads.push(v3(Math.cos(a) * rr, 0, Math.sin(a) * rr)); }
      pads.push(v3(0, 0, 0));
      const nC = Math.round((40 + 40 * dens) * (rx / 5.4) * (rx / 5.4));
      for (let i = 0; i < nC; i++) {
        const p = pads[i % pads.length], a = hh(i, 1) * 6.28, rr = Math.sqrt(hh(i, 2)) * rx * 0.32;
        const x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr, dd = Math.hypot(x, z) / rx;
        if (dd > 1.02) continue;
        const y = env.c.y + grosor * (0.25 * (1 - dd * dd) + (hh(i, 3) - 0.5) * 0.5) - grosor * 0.3 * dd * dd;
        cls.push({ c: v3(x, y, z), r: Math.max(0.55, rx * 0.15) * (0.8 + 0.4 * hh(i, 6)), fase: hh(i, 7) * 6.28, k: i });
      }
      armazon(cruz, cls, env, { primarias: 3 + Math.floor(R() * 2) + (bajo ? 0 : 1), alcanceP: 0.55, subeP: -0.6, escalonP: H * 0.08, radioP: 0.55, plana: true });
      follajeRacimos(cls, env, { hoja: "menuda", tarjetas: [9, 4, 2], escala: [1.0, 1.4, 1.9], plano: true, alto: 0.85, perenne: true });
      yCopa = env.c.y; rCopa = rx; altoCopa = grosor * 1.5;
    } else if (arbusto) {
      r0 = 0.03;
      const ry = H * 0.55;
      env = { c: v3(0, H - ry, 0), rx, ry };
      cruz = v3(0, 0.05, 0);
      pivote.set(0, 0, 0);
      cls = racimosElipsoide(env, Math.round((22 + 18 * dens) * Math.max(0.6, rx / 0.9)), Math.max(0.22, rx * 0.36), { corteAbajo: -0.45, aplastar: 0.5 });
      for (let i = 0; i < [6, 4, 3][NIV]; i++) {       // tallos desde el suelo
        const th = i * 2.4 + R(), e = v3(Math.cos(th) * rx * 0.45, H * (0.45 + 0.2 * R()), Math.sin(th) * rx * 0.45);
        tubo(MW, curva(v3(0, -0.05, 0), e, v3(0, 0, 0), 2), [0.03, 0.02, 0.01], lados(5), cTronco, hh(i, 9) * 6.28, 0, 0.6);
      }
      cls.forEach((q) => { q.fase = Math.atan2(q.c.z, q.c.x) * 2; });
      follajeRacimos(cls, env, { hoja: "ancha", tarjetas: [8, 4, 2], escala: [0.62, 0.9, 1.3] });
      yCopa = H * 0.5; rCopa = rx; altoCopa = H;
    } else {
      const ry = joven ? Math.min(rx * 1.15, (H - 1.95) / 2) : (H - H * 0.32) / 2 * 0.98;
      const yc = H - ry, yBase = yc - ry;
      r0 = joven ? 0.05 + H * 0.004 : 0.05 + H * 0.024;
      const yT = joven ? yc + ry * 0.1 : yBase + ry * 0.3;
      env = { c: v3(0, yc, 0), rx, ry };
      cruz = tronco(yT, r0, 0.08, 0.4, joven ? 0 : 0.35);
      pivote.copy(cruz);
      // guía central hasta arriba
      const guia = v3(cruz.x * 0.5, yc + ry * 0.55, cruz.z * 0.5);
      const ptsG = curva(cruz, guia, v3(0, 0, 0), [4, 3, 2][NIV]);
      tubo(MW, ptsG, ptsG.map((_, i) => r0 * 0.62 * (1 - 0.7 * i / (ptsG.length - 1))), lados(8), cTronco, 0.5, 0.05, 0.4);
      const nC = Math.round((joven ? 16 + 10 * dens : 34 + 26 * dens) * Math.max(0.6, (rx * ry) / (2.6 * 2.2)));
      cls = racimosElipsoide(env, nC, joven ? Math.max(0.25, rx * 0.36) : Math.max(0.45, rx * 0.26), { corteAbajo: -0.62, aplastar: 0.7 });
      armazon(cruz, cls, env, { primarias: joven ? 3 : 4 + Math.floor(R() * 2), alcanceP: 0.55, subeP: -0.05, escalonP: joven ? 0.1 : (yc - yT) * 0.5, radioP: 0.68 });
      follajeRacimos(cls, env, { hoja: "ancha", tarjetas: [7, 3, 1], escala: [1.0, 1.4, 2.05], desnudo: deshojado });
      yCopa = yc; rCopa = rx; altoCopa = 2 * ry;
      if (joven) {
        const tutor = op.tutor === null || op.tutor === undefined ? true : !!op.tutor;
        const alcorque = op.alcorque === null || op.alcorque === undefined ? true : !!op.alcorque;
        if (tutor) {
          const cE = lTr[4 % lTr.length] || cTronco;
          for (const s of [1, -1]) {
            tubo(MW, [v3(s * 0.3, -0.05, 0), v3(s * 0.3, 1.75, 0)], [0.03, 0.025], 6, cE, 0, 0, 0);
            tubo(MW, [v3(s * 0.3, 1.25, 0), v3(s * r0, 1.25, 0)], [0.012, 0.012], 4, cE.clone().multiplyScalar(0.8), 0, 0, 0);
          }
        }
        if (alcorque) {
          const L = 1.2, b = 0.08, h = 0.07, cB = K.color("neutro").lerp(K.color("claro"), 0.15);
          for (const [x, z, w, d] of [[0, L / 2 - b / 2, L, b], [0, -L / 2 + b / 2, L, b], [L / 2 - b / 2, 0, b, L - 2 * b], [-L / 2 + b / 2, 0, b, L - 2 * b]]) {
            const geo = V.caja(w, h, d, { radio: 0.02 }).geometry.clone(); K.pintar(geo, cB);
            suelo.push({ geo, m: new THREE.Matrix4().makeTranslation(x, h / 2, z) });
          }
          const tierra = V.caja(L - 2 * b + 0.01, 0.035, L - 2 * b + 0.01, { radio: 0.012 }).geometry.clone();
          K.pintar(tierra, (p) => tmp.copy(lTierra[0]).lerp(lTierra[1 % lTierra.length], 0.5 + 0.5 * ruido(p, 2.5)));
          suelo.push({ geo: tierra, m: new THREE.Matrix4().makeTranslation(0, 0.0175, 0) });
        }
      }
    }
  } else if (esp === "conifera") {
    // tronco recto hasta la punta; pisos de ramas (verticilos) que se acortan hacia arriba; las bajas caen y alzan la punta
    const rx = Wc / 2;
    r0 = 0.05 + H * 0.017;
    const yb = H * 0.1;
    const top = tronco(H * 0.97, r0, 0.03, 0.88, 0.25);
    pivote.set(0, yb, 0);
    const paso = Math.max(0.45, H * 0.065), nw = Math.floor((H * 0.93 - yb) / paso);
    const env = { c: v3(0, (yb + H) / 2, 0), rx, ry: (H - yb) / 2 };
    let k = 0;
    for (let w = 0; w < nw; w++) {
      const y = yb + w * paso + (hh(w, 50) - 0.5) * paso * 0.3, fr0 = (y - yb) / (H - yb);
      const nb = [7, 6, 5][NIV] + (hh(w, 51) < 0.4 ? 1 : 0), az0 = w * 2.39996;
      for (let b = 0; b < nb; b++, k++) {
        const az = az0 + b * 6.2832 / nb + (hh(k, 52) - 0.5) * 0.5;
        const L = rx * Math.pow(1 - fr0, 0.92) * (0.82 + 0.3 * hh(k, 53)) + 0.25;
        const caida = (-0.42 + 0.5 * fr0) + (hh(k, 54) - 0.5) * 0.15;
        const dh = v3(Math.cos(az), 0, Math.sin(az));
        const a = v3(0, y, 0), e = a.clone().addScaledVector(dh, L).add(v3(0, Math.sin(caida) * L, 0));
        const pts = curva(a, e, v3(0, -0.12 * L * (1 - fr0), 0), [4, 3, 2][NIV]);
        e.y += 0.06 * L;           // punta algo alzada
        const fase = hh(k, 55) * 6.28;
        if (!bajo) tubo(MW, pts, pts.map((_, i) => r0 * 0.17 * (1 - fr0 * 0.6) * (1 - 0.8 * i / (pts.length - 1))), lados(5), cTronco, fase, 0.1, 0.9);
        // ramillas a lo largo de la rama, casi horizontales, de la base a la punta
        const nT = Math.max(1, Math.round(L / [0.24, 0.5, 0.85][NIV]));
        const cel0 = AT.celda("aguja", k);
        for (let j = 0; j < nT; j++) {
          const s = k * 16 + j, t = (j + 0.6) / (nT + 0.2), p = pts[0].clone().lerp(e, t);
          p.y += -0.12 * L * (1 - fr0) * 4 * t * (1 - t) + (hh(s, 56) - 0.5) * 0.12;
          const lat = v3(-dh.z, 0, dh.x).multiplyScalar((hh(s, 57) - 0.5) * L * 0.35);
          p.add(lat);
          const tam = Math.min(L * 1.0 + 0.3, [1.05, 1.6, 2.3][NIV] * (0.85 + 0.3 * hh(s, 58))) * Math.max(0.7, H / 10);
          const nG = v3((hh(s, 59) - 0.5) * 0.5, 1, (hh(s, 60) - 0.5) * 0.5).normalize();
          nG.applyAxisAngle(dh, (hh(s, 63) - 0.5) * 1.6).applyAxisAngle(v3(-dh.z, 0, dh.x), -caida * 0.6 * t).normalize();
          const fuera = v3(p.x, 0, p.z).normalize();
          const nL = fuera.clone().multiplyScalar(0.6).add(v3(0, 0.55, 0)).normalize();
          const prof = Math.hypot(p.x, p.z) / Math.max(0.3, rx * (1 - fr0) + 0.25);
          const ao = (0.45 + 0.55 * suave(0.1, 1.0, prof)) * (0.72 + 0.28 * fr0);
          const cF = cFol.clone().lerp(cFol2, hh(k, 61) * 0.6).multiplyScalar(ao * (0.9 + 0.2 * hh(s, 62)));
          cF.multiplyScalar(1.2); const cB = cF.clone().multiplyScalar(0.72);
          if (nieve && ruido(p, 1.2) > -0.45) cF.lerp(cNieve, 0.5 + 0.35 * suave(0.2, 1, prof));
          tarjeta(MF, p.clone().sub(pivote), nG, dh.clone().add(v3(0, 0.1, 0)), tam * 0.95, tam, cel0, nL, cF, cB, fase, 0.4 + 0.6 * t, 0, 0.05);
        }
      }
    }
    // punta: ramillas verticales cruzadas
    for (let j = 0; j < [3, 2, 2][NIV]; j++) {
      const a = j * 2.1, nG = v3(Math.cos(a), 0, Math.sin(a));
      const cF = cFol.clone().multiplyScalar(0.95);
      tarjeta(MF, v3(0, H * 0.9, 0).sub(pivote), nG, UP, 0.5 * Math.max(0.6, H / 10), H * 0.14, AT.celda("aguja", j), v3(0, 1, 0).add(nG).normalize(), cF, cF.clone().multiplyScalar(0.8), 0, 0.8, 0, 0);
    }
    void top;
    yCopa = (yb + H) / 2; rCopa = rx; altoCopa = H - yb;
  } else if (esp === "palmera") {
    r0 = 0.15 + H * 0.01;
    const az = R() * 6.2832, lean = H * (0.08 + 0.1 * R());
    const P0 = v3(0, -0.12, 0), P1 = v3(Math.cos(az) * lean * 0.15, H * 0.5, Math.sin(az) * lean * 0.15), P2 = v3(Math.cos(az) * lean, H * 0.94, Math.sin(az) * lean);
    const cur = new THREE.QuadraticBezierCurve3(P0, P1, P2), n = [14, 9, 6][NIV], pts = [];
    for (let i = 0; i <= n; i++) pts.push(cur.getPoint(i / n));
    tubo(MW, pts, pts.map((p, i) => r0 * (1.12 - 0.22 * i / n) + r0 * 0.45 * Math.exp(-Math.max(0, p.y) / 0.35)), lados(12), cTronco, 0, 0, 0);
    // capitel: bases de hojas viejas (más ancho y oscuro)
    const cap = [P2.clone().add(v3(0, -0.55, 0)), P2.clone().add(v3(0, -0.15, 0)), P2.clone().add(v3(0, 0.25, 0))];
    tubo(MW, cap, [r0 * 0.95, r0 * 1.35, r0 * 0.8], lados(10), cTronco.clone().multiplyScalar(0.7), 0, 0.35, 0.4);
    pivote.copy(P2);
    const cCoco = (lTr[3] || cTronco).clone();
    for (let i = 0; i < [4, 3, 0][NIV]; i++) {
      const th = i * 1.7 + R(), c = P2.clone().add(v3(Math.cos(th) * r0 * 1.3, -0.25 - R() * 0.15, Math.sin(th) * r0 * 1.3));
      tubo(MW, [c.clone().add(v3(0, -0.11, 0)), c, c.clone().add(v3(0, 0.11, 0))], [0.02, 0.12, 0.02], 8, cCoco, 0, 0.4, 0.4);
    }
    // hojas pinnadas: raquis que sube y cae, sección en V; hojas secas colgando bajo la copa
    const nh = [30, 18, 10][NIV], nSec = [7, 4, 0][NIV], cSeca = lTr[4 % lTr.length].clone().lerp(cTronco, 0.3);
    const celV = AT.celda("palma", 0), celS = AT.celda("palma", 1);
    for (let i = 0; i < nh + nSec; i++) {
      const seca = i >= nh, q = seca ? i - nh : i;
      const th = seca ? q * 6.2832 / nSec + hh(i, 70) : q * 2.39996 + (hh(i, 70) - 0.5) * 0.3;
      const piso = seca ? -1 : q % 3;          // 0 jóvenes (arriba), 1 medias, 2 bajas
      const e = seca ? -1.25 : [0.85, 0.35, -0.1][piso] + (hh(i, 71) - 0.5) * 0.25;
      const Lf = Wc / 2 * (0.95 + 0.2 * hh(i, 72)) * (piso === 0 ? 0.8 : 1) * (seca ? 0.75 : 1);
      const caida = seca ? 0.15 : 0.55 + 0.3 * hh(i, 73);
      const dh = v3(Math.cos(th), 0, Math.sin(th)), lat = v3(-dh.z, 0, dh.x);
      const N = [10, 7, 5][NIV], Wf = Lf * 0.2 * (seca ? 0.7 : 1), pliegue = seca ? 0.9 : 0.45;
      const sp = (s) => dh.clone().multiplyScalar(Lf * s * Math.cos(e) * (1 - 0.15 * s)).add(v3(0, Lf * (s * Math.sin(e) - caida * s * s) + r0 * 0.4, 0)).add(dh.clone().multiplyScalar(r0 * 0.6));
      const base = MF.nv, colH = seca ? cSeca.clone().multiplyScalar(0.85 + 0.2 * hh(i, 74)) : cFol.clone().lerp(cFol2, hh(i, 74) * 0.6).multiplyScalar((piso === 2 ? 0.8 : 1) * (0.9 + 0.15 * hh(i, 75)));
      const [u0, v0, u1, v1] = seca ? celS : celV;
      const fase = hh(i, 76) * 6.28;
      for (const cara of [1, -1]) {
        const b0 = MF.nv;
        for (let k = 0; k <= N; k++) {
          const s = k / N, p = sp(s), tg = sp(Math.min(1, s + 0.02)).sub(sp(Math.max(0, s - 0.02))).normalize();
          const arr = new THREE.Vector3().crossVectors(lat, tg).normalize();
          const w = Wf * Math.pow(Math.sin(Math.PI * clamp(s * 1.04 + 0.03, 0, 1)), 0.5);
          const nL = arr.clone().multiplyScalar(0.5).add(v3(0, 0.6, 0)).add(dh.clone().multiplyScalar(0.3)).normalize();
          const cc = colH.clone().multiplyScalar(0.7 + 0.3 * s);
          if (cara < 0) cc.multiplyScalar(0.8);
          for (const x of [-1, 0, 1]) {
            const q2 = p.clone().addScaledVector(lat, x * w * Math.cos(pliegue)).addScaledVector(arr, -Math.abs(x) * w * Math.sin(pliegue));
            MF.v(q2.add(P2).sub(pivote), nL, u0 + (x + 1) / 2 * (u1 - u0), v1 + (v0 - v1) * s, cc, fase, seca ? 0.25 : 0.25 + 0.75 * s, arr);
          }
        }
        for (let k = 0; k < N; k++) for (const c2 of [0, 1]) {
          const a = b0 + k * 3 + c2, b = a + 1, c = a + 3, d = a + 4;
          if (cara > 0) { MF.t(a, b, d); MF.t(a, d, c); } else { MF.t(a, d, b); MF.t(a, c, d); }
        }
      }
      void base;
    }
    yCopa = P2.y; rCopa = Wc / 2; altoCopa = Wc * 0.35;
  }

  // hojarasca: hojas caídas bajo la copa (otoño)
  if (hojarasca && rCopa > 0) {
    const n = [34, 16, 0][NIV], cel = [AT.celda("suelo", 0), AT.celda("suelo", 1)];
    for (let i = 0; i < n; i++) {
      const a = hh(i, 80) * 6.28, d = Math.sqrt(hh(i, 81)) * rCopa * 1.15;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (esp === "joven" && Math.abs(x) < 0.65 && Math.abs(z) < 0.65) continue;
      if (Math.hypot(x, z) < r0 * 1.6) continue;
      const cF = (lFol[Math.floor(hh(i, 82) * lFol.length)] || cFol).clone().multiplyScalar(0.7 + 0.2 * hh(i, 83));
      const tam = [0.9, 1.4][NIV] * (0.8 + 0.4 * hh(i, 84));
      tarjeta(MS, v3(x, 0.006 + i * 0.0007, z), UP, v3(Math.cos(hh(i, 85) * 6.28), 0, Math.sin(hh(i, 85) * 6.28)), tam, tam, cel[i % 2], UP, cF, cF, 0, 0, 0, 0);
    }
  }

  // ------------------------------------------------------------------ materiales y viento en el shader
  // Uniformes del viento de este ejemplar (los fija alCuadro): tiempo con desfase de ráfaga, intensidad, giro de copa, dirección
  const UW = { uArT: { value: 0 }, uArAmp: { value: 0 }, uArAngC: { value: 0 }, uArW: { value: 1 }, uArFlex: { value: 0.1 }, uArDir: { value: new THREE.Vector2(0, 1) } };
  const GLSL_DECL = "attribute vec2 aViento;\nuniform float uArT, uArAmp, uArAngC, uArW, uArFlex; uniform vec2 uArDir; uniform vec3 uArPiv;";
  // copa: giro alrededor del pivote (las ramas según su flex, el follaje entero); ramas y racimos: vaivén propio por fase
  const GLSL_MAIN = `
    { vec3 wd = vec3(uArDir.x, 0.0, uArDir.y), ax = vec3(wd.z, 0.0, -wd.x), perp = vec3(-wd.z, 0.0, wd.x);
      float fl = aViento.y, ph = aViento.x;
      #ifdef USE_INSTANCING
      ph += fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832;
      #endif
      transformed += uArAngC * min(fl * 3.0, 1.0) * cross(ax, transformed - uArPiv);
      float s1 = sin(uArW * 2.3 * uArT + ph), s2 = sin(uArW * 3.7 * uArT + ph * 1.7 + 1.3);
      float k = uArAmp * fl * fl * uArFlex;
      transformed += (wd * (0.55 + 0.45 * s1) + perp * (0.5 * s2)) * k - vec3(0.0, 0.2 * k * (0.5 + 0.5 * s2), 0.0); }`;
  const GLSL_TRANS = `
    #if NUM_DIR_LIGHTS > 0
    { float bt = pow(max(dot(-normalize(vViewPosition), directionalLights[0].direction), 0.0), 3.0);
      reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * (uArTrans * bt); }
    #endif`;
  const GLSL_CANTO_V = `
    #ifdef AR_CARA
    { vec3 cn = aCara;
      #ifdef USE_INSTANCING
      cn = mat3(instanceMatrix) * cn;
      #endif
      vCara = normalMatrix * cn; }
    #endif`;
  const GLSL_CANTO_F = `
    #ifdef AR_CARA
    if (dot(vCara, vCara) > 0.01) diffuseColor.a *= smoothstep(0.03, 0.2, abs(dot(normalize(vCara), normalize(vViewPosition))));
    #endif`;
  function conViento(m, piv, trans, depth) {
    const u = Object.assign({}, UW, { uArPiv: { value: piv.clone() }, uArTrans: { value: trans } });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + GLSL_DECL).replace("#include <begin_vertex>", "#include <begin_vertex>\n" + GLSL_MAIN);
      if (m.userData.cara) {
        sh.vertexShader = "#define AR_CARA\nattribute vec3 aCara; varying vec3 vCara;\n" + sh.vertexShader.replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>\n" + GLSL_CANTO_V);
        sh.fragmentShader = "#define AR_CARA\nvarying vec3 vCara;\n" + sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n" + GLSL_CANTO_F);
      }
      if (!depth && trans > 0) sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uArTrans;").replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + GLSL_TRANS);
    };
    m.customProgramCacheKey = () => "arbol2-" + (depth ? "d" : trans > 0 ? "t" : "o");
    return m;
  }
  const CZ = corteza(corteza0);
  const mMadera = conViento(K.mat("madera", "#ffffff", { vertexColors: true, roughness: 0.92, clearcoat: 0, unico: true }), pivote, 0);
  mMadera.map = CZ.map; mMadera.normalMap = CZ.normal; mMadera.normalScale = new THREE.Vector2(1.1, 1.1);
  const mFol = conViento(K.mat("mate", "#ffffff", { vertexColors: true, roughness: 0.72, unico: true }), v3(0, 0, 0), plano ? 0.15 : 0.45);
  mFol.userData.cara = true;
  mFol.map = AT.map; mFol.normalMap = AT.normal; mFol.normalScale = new THREE.Vector2(0.8, 0.8); mFol.alphaTest = 0.5; mFol.flatShading = false; mFol.side = THREE.FrontSide;
  if ("sheen" in mFol) mFol.sheen = 0;
  const profundidad = (piv, conMapa) => conViento(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: conMapa ? AT.map : null, alphaTest: conMapa ? 0.5 : 0 }), piv, 0, true);

  let mallaMadera = null, mallaFollaje = null, mallaSuelo = null, mallaHojarasca = null;
  if (MW.nv) { mallaMadera = K.malla(MW.geo(), mMadera); mallaMadera.customDepthMaterial = profundidad(pivote, false); inclin.add(mallaMadera); }
  copa.position.copy(pivote);
  if (MF.nv) { mallaFollaje = K.malla(MF.geo(), mFol); mallaFollaje.customDepthMaterial = profundidad(v3(0, 0, 0), true); copa.add(mallaFollaje); }
  if (suelo.length) { mallaSuelo = K.malla(K.fusionar(suelo), K.mat("mate", "#ffffff", { vertexColors: true, roughness: 0.9 }), false); g.add(mallaSuelo); }
  if (MS.nv) { mallaHojarasca = K.malla(MS.geo(), mFol, false); mallaHojarasca.receiveShadow = true; g.add(mallaHojarasca); }
  if (op.sombra) {
    const sc = V.sombraContacto({ ancho: rCopa * 2.3, fondo: rCopa * 2.3, opacidad: op.sombra });
    sc.parent.remove(sc); sc.position.set(0, 0.004, 0); g.add(sc);
  }

  // ------------------------------------------------------------------ viento (función de t, sin acumular)
  const api = { viento: op.viento === undefined || op.viento === null ? 0.3 : op.viento, direccionViento: op.direccionViento || 0, hojas: 1 };
  const f0 = { frondoso: 0.32, conifera: 0.28, palmera: 0.24, joven: 0.5, arbusto: 0.7, acacia: 0.3 }[esp] * Math.sqrt(6.5 / Math.max(1, H)) * (0.9 + 0.2 * R());
  const w = 6.2832 * f0, fa = [R() * 6.28, R() * 6.28, R() * 6.28, R() * 6.28];
  const ampT = { frondoso: 1.1, conifera: 1.3, palmera: 1.6, joven: 2.0, arbusto: 2.4, acacia: 0.9 }[esp];
  const ampC = { frondoso: 2.2, conifera: 1.2, palmera: 5.0, joven: 3.2, arbusto: 0, acacia: 1.6 }[esp];
  const flexR = { frondoso: 0.22, conifera: 0.16, palmera: 0.45, joven: 0.12, arbusto: 0.07, acacia: 0.25 }[esp] * Math.max(0.5, Math.min(2, H / 6.5));
  UW.uArW.value = w; UW.uArFlex.value = flexR;
  const eje = new THREE.Vector3();
  K.alCuadro((t) => {
    const v = clamp(api.viento, 0, 2), A = api.direccionViento * G;
    const dirX = Math.sin(A), dirZ = Math.cos(A);
    const s = g.position.x * dirX + g.position.z * dirZ;              // la ráfaga avanza a ~6 m/s viento abajo
    const tt = t - s / 6;
    const osc = 0.55 * Math.sin(w * tt + fa[0]) + 0.3 * Math.sin(2.13 * w * tt + fa[1]) + 0.15 * Math.sin(4.7 * w * tt + fa[2]);
    const osc2 = 0.6 * Math.sin(w * tt - 0.6 + fa[0]) + 0.4 * Math.sin(2.9 * w * tt + fa[3]);
    const rafaga = 0.5 + 0.5 * Math.sin(6.2832 * 0.11 * tt + fa[3]);
    const amp = v * (0.5 + 0.5 * rafaga);
    const a = A - g.rotation.y, dx = Math.sin(a), dz = Math.cos(a);
    eje.set(dz, 0, -dx);
    inclin.quaternion.setFromAxisAngle(eje, ampT * amp * (0.55 + 0.6 * osc) * G);
    UW.uArT.value = tt; UW.uArAmp.value = amp; UW.uArAngC.value = ampC * amp * (0.45 + 0.8 * osc2) * G; UW.uArDir.value.set(dx, dz);
    const h = clamp(api.hojas, 0, 1.2);
    copa.scale.setScalar(Math.max(1e-3, h));
    if (mallaFollaje) mallaFollaje.visible = h > 0.002;
  });
  api.medidas = { altura: H, copa: { y: yCopa, radio: rCopa, alto: altoCopa }, tronco: r0 };
  api.partes = { madera: mallaMadera, follaje: mallaFollaje, copa, inclinacion: inclin, alcorque: mallaSuelo, hojarasca: mallaHojarasca };
  // Forma oficial de instanciar el árbol (bosques, biomas): geometrías en coordenadas del árbol (origen en la base del
  // tronco, en reposo, sin sombra de contacto), su material y los parámetros de su viento (grados y Hz, como arriba).
  // Las geometrías traen uv (atlas/corteza) y aViento (fase, flex); shader(sh, U) añade el vaivén por rama a un
  // onBeforeCompile ajeno que ya declare uT, uViento y uDir (los de bioma).
  api.prototipo = function () {
    const q1 = inclin.quaternion.clone(), q2 = copa.quaternion.clone(), s2 = copa.scale.clone();
    inclin.quaternion.identity(); copa.quaternion.identity(); copa.scale.setScalar(1);
    g.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), partes = [];
    for (const [rol, m] of [["madera", mallaMadera], ["follaje", mallaFollaje], ["suelo", mallaSuelo], ["suelo", mallaHojarasca]]) {
      if (m) partes.push({ rol, geo: m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)), mat: m.material });
    }
    inclin.quaternion.copy(q1); copa.quaternion.copy(q2); copa.scale.copy(s2); g.updateMatrixWorld(true);
    const shader = function (sh, U) {
      const n = U && U.nombres || { t: "uT", viento: "uViento", dir: "uDir" };
      sh.uniforms.uArW = { value: w }; sh.uniforms.uArFlex = { value: flexR };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aViento; uniform float uArW, uArFlex;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
    { vec3 wd = vec3(${n.dir}.x, 0.0, ${n.dir}.y);
      #ifdef USE_INSTANCING
      wd = normalize(vec3(dot(instanceMatrix[0].xyz, wd), 0.0, dot(instanceMatrix[2].xyz, wd)) + 1e-5);
      #endif
      vec3 perp = vec3(-wd.z, 0.0, wd.x); float fl = aViento.y, ph = aViento.x;
      #ifdef USE_INSTANCING
      ph += fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832;
      #endif
      float s1 = sin(uArW * 2.3 * ${n.t} + ph), s2 = sin(uArW * 3.7 * ${n.t} + ph * 1.7 + 1.3), k = ${n.viento} * fl * fl * uArFlex;
      transformed += (wd * (0.55 + 0.45 * s1) + perp * (0.5 * s2)) * k; }`);
    };
    return { partes, alto: H, radio: r0, copa: rCopa, viento: { ampT, ampC, frec: f0 }, shader, version: 2 };
  };
  api.grupo = g;
  return api;
});
