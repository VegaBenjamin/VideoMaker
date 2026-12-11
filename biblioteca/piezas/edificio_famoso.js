/* BIBLIOTECA · edificio_famoso — cinco edificios reales A ESCALA REAL para comparar tamaños: Burj Khalifa, Empire State,
 * Torre Eiffel, Torres Petronas y Gran Torre Costanera. Silueta reconocible y medidas reales (1 u = 1 m), detalle
 * bajo-medio: volúmenes, retranqueos y remates; ventanas como rejilla procedural en el sombreador (se encienden sin
 * texturas) y la celosía de la Eiffel (y el remate de la Costanera) recortada en el sombreador, sin barras sueltas.
 * Origen en el centro de la base a nivel del suelo (y = 0); frente +z; izquierda +x. Solo usa V (vm-3d.js).
 * Barato: cada edificio son 3 llamadas de dibujo (fachada o celosía, remate o estructura maciza, balizas).
 *
 * const b = VMBiblioteca.crear("edificio_famoso", {en: V, variante: "burj_khalifa"}).api;
 * const f = VMBiblioteca.crear("edificio_famoso", {en: V, fila: true, orden: "altura", rotulos: true, regla: true}).api;
 * Parámetros: variante (burj_khalifa | empire_state | torre_eiffel | torres_petronas | costanera; = presets) ·
 *   color (cuerpo: piedra, acero, panel; null = el fiel de cada edificio: piedra clara del Empire, acero pardo de la
 *   Eiffel, acero inoxidable de las Petronas, vidrio azulado de la Costanera…; acepta "#hex" o nombre de paleta) ·
 *   colorVidrio (ventanas) · colorRemate (agujas, mástil, pináculos) · encendidas (0…1; null = 0,08 de día, 0,35 en
 *   el tema nocturno) · luz (intensidad de ventanas) · realce (0…1, iluminación de fachada nocturna; null = 0 de
 *   día, 0,3 de noche, 0,9 la Eiffel dorada) · colorRealce · balizas (true: luces rojas de baliza en las puntas) ·
 *   baliza (0…1 intensidad) · tamBaliza (m, 3) · rotulo (false: rótulo DOM «nombre / altura» anclado a la punta) ·
 *   tamanoRotulo (px, 34) · rotulosDesde / rotulosHasta (s de la escena en que aparecen y se van) · semilla.
 *   AYUDA DE COMPARACIÓN: fila (null | true = los cinco | [ids]) → coloca varios en línea a escala sobre el eje x,
 *   centrados en el origen · orden ("altura" de menor a mayor hacia +x | "-altura" | "dado") · separacion (m libres
 *   entre bases, 45) · rotulos (rótulo de cada uno, escalonados en altura) · regla (false | true | {paso = 50, alto, x}: regla vertical de
 *   alturas a la izquierda de la fila, franjas de 50 m y marcas cada 100 m).
 * api (ANIMABLES con GSAP: VM.tl.to(b, {encendidas: 1, realce: .8, duration: 2}, t)): encendidas · luz · realce ·
 *   baliza (en una fila se reparten a todos los miembros)
 *   datos {id, nombre, ciudad, pais, anio, altura (punta), alturaAzotea, ancho, fondo, nota, aprox: [campos
 *     aproximados]} · medidas {alto, ancho, fondo} (caja real de la malla) · punta() → [x,y,z] del mundo ·
 *   aMundo([x,y,z]) · colocar([x,y,z], rumbo°) · partes {fachada, celosia, maciza, remate, balizas}
 *   En fila: miembros [{id, api, x}] (x = centro de su base en la fila) · regla {x, alto, paso} · rotulos [ítems de V.rotulo].
 * Con `ciudad`: VMBiblioteca.crear("ciudad", {…, hueco: [160, 160]}); b.colocar(c.puntoCentro()) (o un punto con
 *   c.alturaEn(x, z) === 0). Escena enorme: crea V con `cerca` 2–10 m y monta todo sobre `entorno` con alcance alto.
 * Medidas (fuentes: CTBUH Skyscraper Center, sitios oficiales): ver api.datos; plantas y retranqueos intermedios
 *   son aproximados (lo marcan en datos.aprox).
 */
VMBiblioteca.definir("edificio_famoso", /*META*/{
  "id": "edificio_famoso",
  "nombre": "Edificio famoso",
  "categoria": "ciudad",
  "etiquetas": ["edificio", "famoso", "rascacielos", "monumento", "torre", "escala", "comparar", "tamano", "altura", "burj khalifa", "dubai", "empire state", "nueva york", "torre eiffel", "paris", "petronas", "kuala lumpur", "costanera", "santiago", "chile", "record"],
  "descripcion": "Cinco edificios reales a escala real (Burj Khalifa, Empire State, Torre Eiffel, Torres Petronas, Gran Torre Costanera) con silueta reconocible, ventanas procedurales que se encienden, celosía calada, balizas, y una fila de comparación con rótulos y regla de alturas.",
  "dimensiones": {"alto": 828, "ancho": 113, "fondo": 98, "nota": "Burj Khalifa por defecto; Empire 443 (azotea 381) 57 × 129; Eiffel 330 · 125 × 125; Petronas 452 · ~145 × 46; Costanera 300 (azotea 261) ~46 × 46"},
  "apoyo": "suelo, centro de la base; frente +z (en una fila, el centro de la fila)",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "burj_khalifa", "tipo": "texto", "opciones": ["burj_khalifa", "empire_state", "torre_eiffel", "torres_petronas", "costanera"]},
    "color": {"defecto": null, "tipo": "color|null"},
    "colorVidrio": {"defecto": null, "tipo": "color|null"},
    "colorRemate": {"defecto": null, "tipo": "color|null"},
    "encendidas": {"defecto": null, "tipo": "numero 0-1|null"},
    "luz": {"defecto": 1, "tipo": "numero"},
    "realce": {"defecto": null, "tipo": "numero 0-1|null"},
    "colorRealce": {"defecto": null, "tipo": "color|null"},
    "balizas": {"defecto": true, "tipo": "booleano"},
    "baliza": {"defecto": 1, "tipo": "numero 0-1"},
    "tamBaliza": {"defecto": 3, "tipo": "numero"},
    "rotulo": {"defecto": false, "tipo": "booleano"},
    "tamanoRotulo": {"defecto": 34, "tipo": "numero"},
    "fila": {"defecto": null, "tipo": "null|true|lista de ids"},
    "orden": {"defecto": "altura", "tipo": "texto", "opciones": ["altura", "-altura", "dado"]},
    "separacion": {"defecto": 45, "tipo": "numero"},
    "rotulos": {"defecto": false, "tipo": "booleano"},
    "rotulosDesde": {"defecto": 0, "tipo": "numero"},
    "rotulosHasta": {"defecto": null, "tipo": "numero|null"},
    "regla": {"defecto": false, "tipo": "booleano|objeto"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["burj_khalifa", "empire_state", "torre_eiffel", "torres_petronas", "costanera"],
  "presets": {
    "burj_khalifa": {"variante": "burj_khalifa"},
    "empire_state": {"variante": "empire_state"},
    "torre_eiffel": {"variante": "torre_eiffel"},
    "torres_petronas": {"variante": "torres_petronas"},
    "costanera": {"variante": "costanera"},
    "fila": {"fila": true, "orden": "altura", "regla": true}
  },
  "animaciones": ["encendidas", "luz", "realce", "baliza"],
  "muestras": [
    {"titulo": "Burj Khalifa · 828 m", "opciones": {"variante": "burj_khalifa"}, "vista": {"az": 28, "el": 6}},
    {"titulo": "Empire State · 443 m", "opciones": {"variante": "empire_state"}, "vista": {"az": 34, "el": 6}},
    {"titulo": "Torre Eiffel · 330 m", "opciones": {"variante": "torre_eiffel"}, "vista": {"az": 28, "el": 5}},
    {"titulo": "Torres Petronas · 452 m", "opciones": {"variante": "torres_petronas"}, "vista": {"az": 14, "el": 5}},
    {"titulo": "Costanera · 300 m", "opciones": {"variante": "costanera"}, "vista": {"az": 30, "el": 6}},
    {"titulo": "fila por altura + regla", "opciones": {"preset": "fila"}, "vista": {"az": 0, "el": 4}},
    {"titulo": "fila · luces", "opciones": {"preset": "fila", "encendidas": 0.7, "realce": 0.6}, "vista": {"az": 24, "el": 6}},
    {"titulo": "Eiffel · base", "opciones": {"variante": "torre_eiffel"}, "vista": {"az": 40, "el": 14, "dist": 420}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema;
  const clamp = K.clamp, G = Math.PI / 180;
  const noche = String(T.nombre || "").indexOf("nocturno") === 0;

  // ---------------------------------------------------------------- datos reales
  const DATOS = {
    burj_khalifa: { nombre: "Burj Khalifa", ciudad: "Dubái", pais: "Emiratos Árabes Unidos", anio: 2010, altura: 828, alturaAzotea: 585,
      ancho: 113, fondo: 98, nota: "828 m arquitectónicos (aguja de ~243 m); 585 m sin la aguja (último piso ocupado)", aprox: ["ancho", "fondo", "retranqueos"] },
    empire_state: { nombre: "Empire State", ciudad: "Nueva York", pais: "Estados Unidos", anio: 1931, altura: 443, alturaAzotea: 381,
      ancho: 57, fondo: 129, nota: "381 m a la azotea (piso 102), 443 m con la antena; lote de 57 × 129 m (frente +z = Quinta Avenida)", aprox: ["retranqueos"] },
    torre_eiffel: { nombre: "Torre Eiffel", ciudad: "París", pais: "Francia", anio: 1889, altura: 330, alturaAzotea: 300,
      ancho: 125, fondo: 125, nota: "330 m con antenas (300 m la estructura original); plataformas a 57, 116 y 276 m; base de 125 m de lado", aprox: ["curva de las patas"] },
    torres_petronas: { nombre: "Torres Petronas", ciudad: "Kuala Lumpur", pais: "Malasia", anio: 1998, altura: 452, alturaAzotea: 375,
      ancho: 145, fondo: 46, puente: 170, nota: "451,9 m con pináculo; puente de dos pisos a 170 m (pisos 41–42) de 58,4 m de largo", aprox: ["ancho", "fondo", "retranqueos", "azotea"] },
    costanera: { nombre: "Gran Torre Costanera", ciudad: "Santiago", pais: "Chile", anio: 2014, altura: 300, alturaAzotea: 261,
      ancho: 46, fondo: 46, nota: "300 m con el remate calado; último piso a 261 m; 62 pisos", corto: "Costanera", aprox: ["ancho", "fondo", "estrechamiento"] },
  };
  const IDS = Object.keys(DATOS);

  // los tintes fieles por edificio (se atenúan en el tema nocturno como las listas del tema)
  const TINTE = {
    burj_khalifa: { color: "#c3cad1", vidrio: "#506b84", remate: "#d6dbe0", realce: "#e4ecff", piso: 3.9, col: 1.55, fx: 0.78, fy: 0.72 },
    empire_state: { color: "#d9cfbb", vidrio: "#2e3843", remate: "#cdc5b4", realce: "#fff1d8", piso: 3.8, col: 1.9, fx: 0.46, fy: 0.62 },
    torre_eiffel: { color: "#7c6450", vidrio: "#3a3a3a", remate: "#7c6450", realce: "#ffb340" },
    torres_petronas: { color: "#c2c6ca", vidrio: "#3c5268", remate: "#cfd3d7", realce: "#e9f0ff", piso: 4.0, col: 2.0, fx: 0.9, fy: 0.48 },
    costanera: { color: "#9db4c8", vidrio: "#45657f", remate: "#b9c6d2", realce: "#e2eeff", piso: 4.15, col: 1.5, fx: 0.93, fy: 0.84 },
  };
  const NOCT = new THREE.Color("#101216");
  function tinte(x, defecto) {
    if (x !== null && x !== undefined) return K.color(x);
    const c = new THREE.Color(defecto);
    if (!noche) return c;
    const h = {}; c.getHSL(h); c.setHSL(h.h, h.s * 0.62, h.l * 0.72); return c.lerp(NOCT, 0.18);
  }

  const def = (x, d) => (x === null || x === undefined ? d : x);

  // ---------------------------------------------------------------- acumuladores de geometría (caras planas)
  const nuevo = () => ({ p: [], n: [], t: [] });
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), _u = new THREE.Vector3();
  function tri(A, a, b, c, d, ta, tb, tc) {
    _a.fromArray(a); _b.fromArray(b); _c.fromArray(c);
    _n.subVectors(_b, _a).cross(_u.subVectors(_c, _a));
    if (_n.x * d[0] + _n.y * d[1] + _n.z * d[2] < 0) { let s = b; b = c; c = s; s = tb; tb = tc; tc = s; _n.negate(); }
    _n.normalize();
    A.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    for (let k = 0; k < 3; k++) A.n.push(_n.x, _n.y, _n.z);
    const z = [0, 0]; ta = ta || z; tb = tb || z; tc = tc || z;
    A.t.push(ta[0], ta[1], tb[0], tb[1], tc[0], tc[1]);
  }
  const centro = (pts) => { let x = 0, z = 0; for (const q of pts) { x += q[0]; z += q[1]; } return [x / pts.length, z / pts.length]; };
  // caras laterales entre el polígono pa (a altura ya) y pb (yb), mismo número de vértices
  function lados(A, pa, ya, pb, yb, c) {
    c = c || centro(pa.concat(pb));
    const n = pa.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a0 = [pa[i][0], ya, pa[i][1]], a1 = [pa[j][0], ya, pa[j][1]], b0 = [pb[i][0], yb, pb[i][1]], b1 = [pb[j][0], yb, pb[j][1]];
      const d = [(pa[i][0] + pa[j][0] + pb[i][0] + pb[j][0]) / 4 - c[0], 0, (pa[i][1] + pa[j][1] + pb[i][1] + pb[j][1]) / 4 - c[1]];
      tri(A, a0, a1, b1, d); tri(A, a0, b1, b0, d);
    }
  }
  function tapa(A, pts, y, arriba) {
    const c = centro(pts), n = pts.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A, [c[0], y, c[1]], [pts[i][0], y, pts[i][1]], [pts[j][0], y, pts[j][1]], [0, arriba === false ? -1 : 1, 0]); }
  }
  // tramo: prisma (o tronco) entre dos plantas, con tapa arriba (y abajo si se pide)
  function tramo(A, pa, ya, pb, yb, abajo) { lados(A, pa, ya, pb, yb); tapa(A, pb, yb, true); if (abajo) tapa(A, pa, ya, false); }
  const circ = (r, n, cx, cz, rot) => Array.from({ length: n }, (_, k) => { const a = (rot || 0) + k * 2 * Math.PI / n; return [(cx || 0) + r * Math.cos(a), (cz || 0) + r * Math.sin(a)]; });
  const rect = (w, d, cx, cz) => [[(cx || 0) + w / 2, (cz || 0) + d / 2], [(cx || 0) - w / 2, (cz || 0) + d / 2], [(cx || 0) - w / 2, (cz || 0) - d / 2], [(cx || 0) + w / 2, (cz || 0) - d / 2]];
  const caja = (A, w, d, y0, y1, cx, cz, abajo) => tramo(A, rect(w, d, cx, cz), y0, rect(w, d, cx, cz), y1, abajo);
  // columna de tramos de un polígono circular: [[y, r], …]
  function torno(A, perfil, n, cx, cz, rot) {
    for (let i = 0; i + 1 < perfil.length; i++) {
      const [y0, r0] = perfil[i], [y1, r1] = perfil[i + 1];
      if (y1 <= y0) continue;
      tramo(A, circ(Math.max(0.05, r0), n, cx, cz, rot), y0, circ(Math.max(0.05, r1), n, cx, cz, rot), y1);
    }
  }
  // tubo calado: niveles [{y, pts}] con el mismo número de vértices; uv por cara (u: celdas a lo ancho; v: a lo alto)
  function tuboCelosia(A, niveles, o) {
    const n = niveles[0].pts.length, v = new Array(n).fill(0);
    for (let i = 0; i + 1 < niveles.length; i++) {
      const L0 = niveles[i], L1 = niveles[i + 1], c = centro(L0.pts.concat(L1.pts));
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        const w0 = Math.hypot(L0.pts[j][0] - L0.pts[k][0], L0.pts[j][1] - L0.pts[k][1]);
        const w1 = Math.hypot(L1.pts[j][0] - L1.pts[k][0], L1.pts[j][1] - L1.pts[k][1]);
        const nU = o.nU || Math.max(1, Math.round(((w0 + w1) / 2) / o.celdaU));
        const celdaV = o.celdaV || ((w0 + w1) / 2) / nU;
        const dy = Math.hypot(L1.y - L0.y, (w1 - w0) / 2), v0 = v[k], v1 = v0 + dy / celdaV;
        v[k] = v1;
        const a0 = [L0.pts[k][0], L0.y, L0.pts[k][1]], a1 = [L0.pts[j][0], L0.y, L0.pts[j][1]];
        const b0 = [L1.pts[k][0], L1.y, L1.pts[k][1]], b1 = [L1.pts[j][0], L1.y, L1.pts[j][1]];
        const d = [(a0[0] + a1[0] + b0[0] + b1[0]) / 4 - c[0], 0, (a0[2] + a1[2] + b0[2] + b1[2]) / 4 - c[1]];
        tri(A, a0, a1, b1, d, [0, v0], [nU, v0], [nU, v1]); tri(A, a0, b1, b0, d, [0, v0], [nU, v1], [0, v1]);
      }
    }
  }
  function geo(A, conUv) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(A.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(A.n, 3));
    if (conUv) g.setAttribute("vmUv", new THREE.Float32BufferAttribute(A.t, 2));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }

  if (op.fila) return fila();

  const id = DATOS[op.variante] ? op.variante : "burj_khalifa";
  if (!DATOS[op.variante]) console.warn(`[edificio_famoso] variante «${op.variante}» desconocida; se usa burj_khalifa. Variantes: ${IDS.join(", ")}`);
  const D = DATOS[id], TI = TINTE[id];
  const sem = op.semilla | 0;

  // ---------------------------------------------------------------- materiales (rol del tema + sombreador propio)
  const cCuerpo = tinte(op.color, TI.color), cVidrio = tinte(op.colorVidrio, TI.vidrio), cRemate = tinte(op.colorRemate, TI.remate);
  const U = {
    uEnc: { value: 0 }, uLuz: { value: 1 }, uRealce: { value: 0 }, uColRealce: { value: K.color(op.colorRealce || TI.realce) },
    uPiso: { value: TI.piso || 4 }, uCol: { value: TI.col || 1.6 }, uFx: { value: TI.fx || 0.8 }, uFy: { value: TI.fy || 0.7 },
    uVidrio: { value: cVidrio }, uCalido: { value: K.color("faro").lerp(K.color("acento"), 0.35) },
    uFrio: { value: K.color("claro").lerp(K.color("primario"), 0.35) }, uSem: { value: (sem * 13.37) % 97 },
    uBarra: { value: 0.055 }, uDiag: { value: 1 },
  };
  const HASH = "float vmHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }\n";
  function sombreador(m, modo) {
    m.customProgramCacheKey = () => "vm-famoso-" + modo + "-1";
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = "varying vec3 vmPos;\nvarying vec3 vmNor;\n" + (modo === "celosia" ? "attribute vec2 vmUv;\nvarying vec2 vmUvV;\n" : "") +
        s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vmPos = transformed; vmNor = normal;" + (modo === "celosia" ? " vmUvV = vmUv;" : ""));
      let f = "varying vec3 vmPos;\nvarying vec3 vmNor;\n" + (modo === "celosia" ? "varying vec2 vmUvV;\n" : "") +
        "uniform float uEnc, uLuz, uRealce, uPiso, uCol, uFx, uFy, uSem, uBarra, uDiag;\nuniform vec3 uColRealce, uVidrio, uCalido, uFrio;\n" + HASH + s.fragmentShader;
      if (modo === "celosia") {
        // barras del marco de cada celda y sus dos diagonales; el ancho nunca baja de medio píxel (de lejos se densifica)
        f = f.replace("#include <alphatest_fragment>", `#include <alphatest_fragment>
          {
            vec2 f = fract(vmUvV), fw = fwidth(vmUvV);
            float bx = max(uBarra, fw.x * 0.55), by = max(uBarra, fw.y * 0.55);
            float marco = max(max(step(f.x, bx), step(1.0 - bx, f.x)), max(step(f.y, by), step(1.0 - by, f.y)));
            float bd = max(uBarra * 0.8, max(fw.x, fw.y) * 0.5);
            float diag = uDiag * max(step(abs(f.x - f.y), bd), step(abs(f.x + f.y - 1.0), bd));
            if (max(marco, diag) < 0.5) discard;
          }`);
      }
      f = f.replace("#include <color_fragment>", `#include <color_fragment>
        vec3 vmEmis = vec3(0.0); float vmVid = 0.0;
        ${modo === "ventanas" ? `{
          vec3 an = normalize(vmNor);
          if (abs(an.y) < 0.5) {
            vec2 tg = normalize(vec2(-an.z, an.x));
            vec2 cel = vec2(dot(vmPos.xz, tg) / uCol, vmPos.y / uPiso);
            vec2 fw = fwidth(cel), fr = fract(cel), idc = floor(cel);
            float hx = (1.0 - uFx) * 0.5, hy = (1.0 - uFy) * 0.5;
            float win = step(hx, fr.x) * step(fr.x, 1.0 - hx) * step(hy, fr.y) * step(fr.y, 1.0 - hy);
            float hh = vmHash(idc + floor(an.xz * 3.0 + 3.5) * 17.0 + vec2(uSem, uSem * 0.7));
            float lit = win * step(hh, uEnc);
            float aa = clamp(max(fw.x, fw.y) * 1.6 - 0.4, 0.0, 1.0), dens = uFx * uFy;
            win = mix(win, dens, aa); lit = mix(lit, dens * uEnc, aa);
            diffuseColor.rgb = mix(diffuseColor.rgb, uVidrio, win * 0.85);
            vmVid = win;
            vec3 cw = mix(uCalido, uFrio, step(0.82, fract(hh * 7.31)));
            vmEmis = cw * lit * uLuz * (0.55 + 0.45 * fract(hh * 13.7));
          }
        }` : ""}
        vmEmis += (diffuseColor.rgb * 0.45 + 0.2) * uColRealce * uRealce;`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.12, vmVid * 0.85);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += vmEmis;");
      s.fragmentShader = f;
    };
    return m;
  }
  const esPiedra = id === "empire_state";
  const mFachada = sombreador(K.mat(esPiedra ? "plastico" : "metal", cCuerpo, esPiedra ? { unico: true, roughness: 0.8, clearcoat: 0 }
    : { unico: true, roughness: 0.34, metalness: id === "costanera" ? 0.35 : 0.65 }), "ventanas");
  const mRemate = sombreador(K.mat("metal", cRemate, { unico: true, roughness: 0.3, metalness: 0.85 }), "liso");
  const mCelosia = sombreador(K.mat(id === "torre_eiffel" ? "pintura" : "metal", id === "torre_eiffel" ? cCuerpo : cRemate,
    { unico: true, roughness: 0.62, metalness: 0.35, clearcoat: 0, side: THREE.DoubleSide }), "celosia");
  const mMaciza = sombreador(K.mat("pintura", cCuerpo, { unico: true, roughness: 0.62, metalness: 0.35, clearcoat: 0 }), "liso");

  const g = new THREE.Group(); g.name = "edificio_famoso-" + id;
  const F = nuevo(), R = nuevo(), C = nuevo(), M = nuevo();
  const puntas = [];      // posiciones de las balizas

  // ---------------------------------------------------------------- Burj Khalifa: planta en Y, retranqueos en espiral
  if (id === "burj_khalifa") {
    const R0 = 62, nucleo = 15, N = 24, y1 = 75, yN = 560, paso = (yN - y1) / N;
    const angs = [90, 210, 330].map((a) => a * G);
    const ala = (j, L, w) => {
      const th = angs[j], cs = Math.cos(th), sn = Math.sin(th), pts = [], r = w / 2, e = Math.max(0, L - r);
      const P = (a, s) => [a * cs - s * sn, a * sn + s * cs];
      pts.push(P(0, -r));
      for (let k = 0; k <= 6; k++) { const a = -Math.PI / 2 + k * Math.PI / 6; pts.push(P(e + r * Math.cos(a), r * Math.sin(a))); }
      pts.push(P(0, r));
      return pts;
    };
    const largo = (m) => nucleo + (R0 - nucleo) * Math.pow(Math.max(0, 1 - m / 8.4), 0.82);
    const ancho = (y) => 35 - 15 * (y / yN);
    const m = [0, 0, 0];
    const niveles = [0, y1];
    for (let s = 1; s <= N; s++) niveles.push(y1 + s * paso);
    for (let s = 0; s + 1 < niveles.length; s++) {
      if (s >= 2) m[(s - 2) % 3]++;                                  // en cada nivel retrocede un ala: espiral
      const ya = niveles[s], yb = niveles[s + 1], w = ancho(ya);
      for (let j = 0; j < 3; j++) {
        const L = largo(m[j]);
        if (L - nucleo < 2.5) continue;
        const pts = ala(j, L, w);
        tramo(F, pts, ya, pts, yb);
      }
    }
    // núcleo hexagonal que sigue hasta el tramo acristalado final, y la aguja
    torno(F, [[0, 17], [yN, 17], [yN, 15], [585, 14], [585, 12.5], [612, 11.5], [612, 10], [640, 8.2]], 6, 0, 0, 90 * G);
    torno(R, [[640, 7.4], [672, 5.8], [672, 5.2], [710, 4.2], [710, 3.7], [752, 2.7], [790, 1.5], [828, 0.35]], 8, 0, 0, 0);
    puntas.push([0, 828, 0]);
  }

  // ---------------------------------------------------------------- Empire State: retranqueos art déco, mástil y antena
  if (id === "empire_state") {
    // [ancho x (frente Quinta Avenida), fondo z, y0, y1]
    const tiers = [[57, 129, 0, 25], [48, 100, 25, 85], [44, 90, 85, 100], [42, 78, 100, 121]];
    for (const [w, d, a, b] of tiers) caja(F, w, d, a, b);
    // fuste con el cuerpo central adelantado (planta en cruz) hasta el piso 72, y retranqueos de coronación
    caja(F, 40, 60, 121, 270); caja(F, 48, 38, 121, 270); caja(F, 30, 68, 121, 262);
    caja(F, 34, 50, 270, 304); caja(F, 40, 28, 270, 304);
    caja(F, 28, 40, 304, 312); caja(F, 24, 30, 312, 320);
    // mástil de amarre (octogonal, con estrías) y antena
    torno(F, [[320, 12.5], [331, 12.5], [331, 10.2], [348, 9.6], [348, 8.8], [362, 8.0], [362, 7.0], [373, 6.4]], 8, 0, 0, 22.5 * G);
    torno(R, [[373, 6.0], [377, 5.0], [381, 3.0], [381, 2.2], [392, 1.8], [392, 2.6], [395, 2.6], [395, 1.4], [420, 0.9], [443, 0.25]], 8, 0, 0, 22.5 * G);
    puntas.push([0, 443, 0]);
  }

  // ---------------------------------------------------------------- Torre Eiffel: cuatro patas curvas caladas, 3 plataformas
  if (id === "torre_eiffel") {
    const interp = (tab) => (y) => {
      if (y <= tab[0][0]) return tab[0][1];
      for (let i = 0; i + 1 < tab.length; i++) if (y <= tab[i + 1][0]) { const u = (y - tab[i][0]) / (tab[i + 1][0] - tab[i][0]); return tab[i][1] + (tab[i + 1][1] - tab[i][1]) * u; }
      return tab[tab.length - 1][1];
    };
    // semiancho exterior real: 62,5 m en la base, 35,3 a 57 m (1.ª), 20,5 a 116 m (2.ª), 9,3 a 276 m (3.ª)
    const hw = interp([[0, 62.5], [14, 55], [30, 47.5], [57, 36.5], [85, 27.6], [116, 20.8], [150, 16.0], [180, 13.0], [230, 10.6], [276, 9.0], [300, 5.6]]);
    const sl = interp([[0, 12.5], [57, 10.0], [116, 7.8], [180, 6.5]]);
    const ysP = []; for (let y = 0; y < 180; y += 7.5) ysP.push(y); ysP.push(180);
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      tuboCelosia(C, ysP.map((y) => { const s = sl(y), c = hw(y) - s; return { y, pts: rect(2 * s, 2 * s, sx * c, sz * c) }; }), { nU: 3 });
    }
    const ysF = []; for (let y = 180; y < 300; y += 10) ysF.push(y); ysF.push(300);
    tuboCelosia(C, ysF.map((y) => ({ y, pts: rect(2 * hw(y), 2 * hw(y)) })), { nU: 4 });
    // 1.ª plataforma (anillo con friso) a 57 m, 2.ª a 116 m, 3.ª (cabina) a 276 m
    const anillo = (A, ext, int, y0, y1) => {
      const e = (ext - int) / 2;
      caja(A, 2 * ext, e, y0, y1, 0, ext - e / 2, true); caja(A, 2 * ext, e, y0, y1, 0, -ext + e / 2, true);
      caja(A, e, 2 * int, y0, y1, ext - e / 2, 0, true); caja(A, e, 2 * int, y0, y1, -ext + e / 2, 0, true);
    };
    anillo(M, 37.8, 24, 50.5, 58.5);
    caja(M, 2 * 37.8 + 1.2, 1.0, 58.5, 59.6, 0, 37.8 + 0.2, true); caja(M, 2 * 37.8 + 1.2, 1.0, 58.5, 59.6, 0, -37.8 - 0.2, true);
    caja(M, 1.0, 2 * 37.8, 58.5, 59.6, 37.8 + 0.2, 0, true); caja(M, 1.0, 2 * 37.8, 58.5, 59.6, -37.8 - 0.2, 0, true);
    caja(M, 2 * 22.3, 2 * 22.3, 112, 117, 0, 0, true);
    caja(M, 2 * 10, 2 * 10, 271.5, 279, 0, 0, true);
    // arcos decorativos entre las patas, bajo la 1.ª plataforma
    const arco = (rot) => {
      const n = 20, r0 = 34.5, r1 = 37.2, yc = 9, dz = 37.5, P = [];
      for (let k = 0; k <= n; k++) { const a = Math.PI * 0.12 + (Math.PI * 0.76) * k / n; P.push([Math.cos(a), Math.sin(a)]); }
      for (let k = 0; k < n; k++) {
        const q = (p, r, z) => { const x = p[0] * r, y = yc + p[1] * r, cs = Math.cos(rot), sn = Math.sin(rot); return [x * cs + z * sn, y, -x * sn + z * cs]; };
        for (const z of [dz - 0.7, dz + 0.7]) {
          const a = q(P[k], r0, z), b = q(P[k + 1], r0, z), c = q(P[k + 1], r1, z), d = q(P[k], r1, z);
          const dir = [Math.sin(rot) * (z - dz), 0, Math.cos(rot) * (z - dz)];
          tri(M, a, b, c, dir); tri(M, a, c, d, dir);
        }
        const cx0 = dz * Math.sin(rot), cz0 = dz * Math.cos(rot);
        for (const [r, sg] of [[r1, 1], [r0, -1]]) {
          const a0 = q(P[k], r, dz - 0.7), a1 = q(P[k + 1], r, dz - 0.7), b0 = q(P[k], r, dz + 0.7), b1 = q(P[k + 1], r, dz + 0.7);
          const dir = [sg * (a0[0] - cx0), sg * (a0[1] - yc), sg * (a0[2] - cz0)];
          tri(M, a0, a1, b1, dir); tri(M, a0, b1, b0, dir);
        }
      }
    };
    for (let k = 0; k < 4; k++) arco(k * Math.PI / 2);
    // linterna, cúpula y antenas
    torno(M, [[300, 4.6], [306, 4.2], [306, 3.4], [311, 1.6]], 12, 0, 0, 0);
    torno(R, [[311, 1.0], [318, 0.8], [318, 1.2], [320, 1.2], [320, 0.55], [330, 0.3]], 8, 0, 0, 0);
    puntas.push([0, 330, 0]);
  }

  // ---------------------------------------------------------------- Torres Petronas: dos torres de planta estrellada y puente
  if (id === "torres_petronas") {
    const estrella = (Rr, cx) => {
      const pts = [], rot = 22.5 * G;
      const P = (r, a) => [cx + r * Math.cos(a + rot), r * Math.sin(a + rot)];
      for (let k = 0; k < 8; k++) {
        const a0 = k * 45 * G, ai = a0 + 22.5 * G, a1 = a0 + 45 * G;
        const tip = P(Rr, a0), inn = P(Rr * 0.765, ai), nxt = P(Rr, a1), apex = P(Rr * 0.9, ai);
        const L = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
        const e1 = L(tip, inn, 0.62), e2 = L(nxt, inn, 0.62);
        const ctl = [2 * apex[0] - (e1[0] + e2[0]) / 2, 2 * apex[1] - (e1[1] + e2[1]) / 2];
        pts.push(tip, e1);
        for (let s = 1; s < 4; s++) { const u = s / 4, v = 1 - u; pts.push([v * v * e1[0] + 2 * u * v * ctl[0] + u * u * e2[0], v * v * e1[1] + 2 * u * v * ctl[1] + u * u * e2[1]]); }
        pts.push(e2);
      }
      return pts;
    };
    const cx = 49.5;               // lóbulo a ~20 m del eje: 58,4 m de puente libre entre fachadas
    const tiers = [[0, 241, 23.1], [241, 290, 21.0], [290, 328, 18.6], [328, 344, 16.0], [344, 358, 13.6], [358, 368, 11.2], [368, 375, 9.0]];
    for (const s of [1, -1]) {
      for (const [a, b, r] of tiers) tramo(F, estrella(r, s * cx), a, estrella(r, s * cx), b);
      torno(R, [[375, 6.6], [384, 6.0], [384, 5.2], [393, 4.6], [393, 4.0], [400, 3.4], [400, 4.2], [404, 4.4], [408, 3.2], [408, 1.9], [420, 1.6], [420, 2.3], [422, 2.3], [422, 1.2], [440, 0.8], [452, 0.25]], 12, s * cx, 0, 0);
      puntas.push([s * cx, 452, 0]);
    }
    // puente de dos pisos (piso 41–42) y patas en V que bajan a la fachada del piso 29
    const yP = 167.5, hP = 8.5, xF = cx - 19.6;
    caja(F, 2 * xF + 3, 6, yP, yP + hP, 0, 0, true);
    caja(R, 2 * xF + 4, 7, yP + hP, yP + hP + 0.8, 0, 0, true);
    for (const s of [1, -1]) for (const z of [-2.2, 2.2]) {
      lados(R, rect(1.6, 1.4, s * xF, z), 121, rect(1.6, 1.4, s * 3.2, z), yP);
    }
    caja(R, 7.5, 7.5, yP - 3.5, yP, 0, 0, true);
  }

  // ---------------------------------------------------------------- Gran Torre Costanera: prisma que se afina, remate calado
  if (id === "costanera") {
    const oct = (h) => { const c = h * 0.2; return [[h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c], [-h + c, -h], [h - c, -h], [h, -h + c]]; };
    const hw = (y) => 23 - 7.2 * Math.pow(y / 261, 1.45);
    const ys = []; for (let k = 0; k <= 12; k++) ys.push(261 * k / 12);
    for (let k = 0; k + 1 < ys.length; k++) { lados(F, oct(hw(ys[k])), ys[k], oct(hw(ys[k + 1])), ys[k + 1]); }
    tapa(F, oct(hw(261) - 0.3), 261, true);
    caja(F, 2 * hw(0) + 4, 2 * hw(0) + 4, 0, 6);          // basamento acristalado
    // remate calado: los paños de vidrio siguen subiendo como una piel abierta
    const yc = [261, 274, 287, 300], hc = (y) => hw(261) - 2.6 * ((y - 261) / 39);
    tuboCelosia(C, yc.map((y) => ({ y, pts: oct(hc(y)) })), { celdaU: 2.6, celdaV: 6.5 });
    caja(R, 2 * hw(261) - 4, 2 * hw(261) - 4, 261, 266);    // sala de máquinas bajo la piel
    puntas.push([0, 300, 0]);
  }

  // ---------------------------------------------------------------- mallas
  const partes = {};
  const poner = (A, m, nombre, sombra, conUv) => {
    if (!A.p.length) return null;
    const o = K.malla(geo(A, conUv), m, sombra); g.add(o); partes[nombre] = o; return o;
  };
  poner(F, mFachada, "fachada", true);
  poner(R, mRemate, "remate", true);
  poner(M, mMaciza, "maciza", true);
  if (id === "costanera") U.uDiag.value = 0, U.uBarra.value = 0.08;
  poner(C, mCelosia, "celosia", false, true);           // la sombra del recorte no se calcula: no proyecta

  // balizas rojas en las puntas (parpadeo función de t)
  const mBal = new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false });
  let imBal = null;
  if (op.balizas !== false && puntas.length) {
    imBal = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mBal, puntas.length);
    const o = new THREE.Object3D();
    puntas.forEach((p, i) => { o.position.set(p[0], p[1] + (op.tamBaliza || 3) * 0.3, p[2]); o.scale.setScalar(op.tamBaliza || 3); o.updateMatrix(); imBal.setMatrixAt(i, o.matrix); });
    imBal.instanceMatrix.needsUpdate = true; imBal.castShadow = false; imBal.computeBoundingSphere(); g.add(imBal); partes.balizas = imBal;
  }

  // ---------------------------------------------------------------- api
  const api = {
    encendidas: def(op.encendidas, noche ? 0.35 : 0.08), luz: def(op.luz, 1),
    realce: def(op.realce, noche ? (id === "torre_eiffel" ? 0.9 : 0.3) : 0), baliza: def(op.baliza, 1),
  };
  K.alCuadro((t) => {
    U.uEnc.value = clamp(api.encendidas, 0, 1); U.uLuz.value = Math.max(0, api.luz) * T.brillo * 0.4;
    U.uRealce.value = clamp(api.realce, 0, 2) * (noche ? 0.5 : 0.35);
    if (imBal) {
      const on = ((((t || 0) + sem * 0.37) % 1.6) + 1.6) % 1.6 < 0.55 ? 1 : 0.12;
      mBal.color.setRGB(1, 0.16, 0.1).multiplyScalar(clamp(api.baliza, 0, 2) * on * (noche ? 3 : 1.6));
      imBal.visible = api.baliza > 0.002;
    }
  });
  const caj = new THREE.Box3().setFromObject(g), tam = caj.getSize(new THREE.Vector3());
  api.datos = Object.assign({ id }, D);
  api.medidas = { alto: +tam.y.toFixed(2), ancho: +tam.x.toFixed(2), fondo: +tam.z.toFixed(2) };
  api.aMundo = (p) => { g.updateMatrixWorld(true); const v = new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(g.matrixWorld); return [v.x, v.y, v.z]; };
  api.punta = () => api.aMundo([puntas.length > 1 ? 0 : puntas[0][0], D.altura, puntas.length > 1 ? 0 : puntas[0][2]]);
  api.puntas = puntas.map((p) => p.slice());
  api.colocar = (pos, rumbo) => { if (pos) g.position.set(pos[0], pos[1] || 0, pos[2]); if (rumbo !== undefined) g.rotation.y = rumbo * G; return api; };
  api.partes = partes;
  api.grupo = g;
  if (op.rotulo) api.rotulos = [rotular(api, g)];
  return api;

  // ---------------------------------------------------------------- rótulo DOM «nombre / altura» anclado a la punta
  function rotular(a, padre, extra, alto) {
    if (!V.rotulo) return null;
    const ancla = new THREE.Object3D(); padre.add(ancla);
    const p = a.puntas.length > 1 ? [0, a.datos.altura, 0] : a.puntas[0];
    ancla.position.set(p[0] + (extra ? extra[0] : 0), a.datos.altura, p[2]);
    const r = V.rotulo({ texto: `${a.datos.corto || a.datos.nombre}\n${Math.round(a.datos.altura)} m`, ancla, desplazamiento: [0, -46 - (alto || 0)], lado: "arriba", desde: op.rotulosDesde || 0, hasta: op.rotulosHasta === undefined || op.rotulosHasta === null ? Infinity : op.rotulosHasta });
    if (r && r.el) Object.assign(r.el.style, { whiteSpace: "pre", textAlign: "center", fontSize: (op.tamanoRotulo || 34) + "px", lineHeight: "1.15", letterSpacing: "0.04em" });
    return r;
  }

  // ---------------------------------------------------------------- fila de comparación a escala
  function fila() {
    const lista = (Array.isArray(op.fila) ? op.fila : IDS).filter((x) => { if (!DATOS[x]) console.warn(`[edificio_famoso] «${x}» no es un edificio de la pieza`); return !!DATOS[x]; });
    if (op.orden === "altura") lista.sort((a, b) => DATOS[a].altura - DATOS[b].altura);
    else if (op.orden === "-altura") lista.sort((a, b) => DATOS[b].altura - DATOS[a].altura);
    const comunes = {};
    for (const k of ["encendidas", "luz", "realce", "colorRealce", "balizas", "baliza", "tamBaliza", "semilla"]) if (op[k] !== undefined) comunes[k] = op[k];
    const gF = new THREE.Group(); gF.name = "edificio_famoso-fila";
    const sep = op.separacion === undefined ? 45 : op.separacion;
    const miembros = [];
    let x = 0;
    lista.forEach((idm, i) => {
      const m = VMBiblioteca.crear("edificio_famoso", Object.assign({}, comunes, { en: V, tema: T, variante: idm, fila: null, rotulo: false, agregar: false, semilla: (op.semilla | 0) + i }));
      const b = new THREE.Box3().setFromObject(m), w = b.max.x - b.min.x;
      const cx = x - b.min.x; m.position.x = cx; x += w + sep;
      gF.add(m); miembros.push({ id: idm, api: m.api, x: cx });
    });
    const total = x - sep;
    for (const q of miembros) { q.x -= total / 2; q.api.grupo.position.x = q.x; }
    const api = { encendidas: def(op.encendidas, noche ? 0.35 : 0.08), luz: def(op.luz, 1), baliza: def(op.baliza, 1), realce: op.realce };
    let regla = null;
    if (op.regla) {
      const o = Object.assign({ paso: 50 }, op.regla === true ? {} : op.regla);
      const hMax = Math.max.apply(null, lista.map((k) => DATOS[k].altura));
      const alto = o.alto || Math.ceil(hMax / 100) * 100, a = Math.max(4, alto / 110);
      const rx = o.x === undefined ? -total / 2 - sep * 0.6 - a : o.x;
      const A = nuevo(), B = nuevo();
      for (let y = 0, k = 0; y < alto - 1e-6; y += o.paso, k++) caja(k % 2 ? B : A, a, a, y, Math.min(alto, y + o.paso), rx, 0, true);
      for (let y = 100; y <= alto + 1e-6; y += 100) caja(B, a * 3, a * 0.6, y - a * 0.2, y + a * 0.2, rx - a * 1.2, 0, true);
      const mA = K.mat("plastico", "acento", { roughness: 0.5 }), mB = K.mat("plastico", "claro", { roughness: 0.5 });
      for (const [Q, m] of [[A, mA], [B, mB]]) { const o2 = K.malla(geo(Q), m, true); gF.add(o2); }
      regla = { x: rx, alto, paso: o.paso };
    }
    const rotulos = [];
    if (op.rotulos) {
      miembros.forEach((q, i) => rotulos.push(rotular(q.api, q.api.grupo, null, (i % 2) * 95)));
      if (regla && V.rotulo) {
        const an = new THREE.Object3D(); an.position.set(regla.x, regla.alto, 0); gF.add(an);
        const r = V.rotulo({ texto: `${regla.alto} m`, ancla: an, desplazamiento: [0, -40], lado: "arriba", desde: op.rotulosDesde || 0, hasta: op.rotulosHasta === undefined || op.rotulosHasta === null ? Infinity : op.rotulosHasta });
        if (r && r.el) r.el.style.fontSize = (op.tamanoRotulo || 34) + "px";
        rotulos.push(r);
      }
    }
    K.alCuadro(() => {
      for (const q of miembros) {
        q.api.encendidas = api.encendidas; q.api.luz = api.luz; q.api.baliza = api.baliza;
        if (api.realce !== null && api.realce !== undefined) q.api.realce = api.realce;
      }
    });
    api.miembros = miembros; api.regla = regla; api.rotulos = rotulos; api.grupo = gF;
    api.datos = miembros.map((q) => q.api.datos);
    api.medidas = { ancho: total, alto: Math.max.apply(null, miembros.map((q) => q.api.datos.altura)) };
    api.aMundo = (p) => { gF.updateMatrixWorld(true); const v = new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(gF.matrixWorld); return [v.x, v.y, v.z]; };
    api.colocar = (pos, rumbo) => { if (pos) gF.position.set(pos[0], pos[1] || 0, pos[2]); if (rumbo !== undefined) gF.rotation.y = rumbo * G; return api; };
    return api;
  }
});
