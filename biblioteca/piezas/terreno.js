/* BIBLIOTECA · terreno — relieve de exteriores a escala real, determinista por semilla: llano, lomas, dunas,
 * montañoso, cañón, costa con playa, valle con río, volcán, pantano u océano (fondo marino). Es el SUELO del lugar:
 * se monta sobre la pieza `entorno` (cielo, niebla del color del horizonte, luz y hora salen de ella) y, con
 * cubrir (def.), oculta el suelo plano y el mar del entorno y llega hasta donde la niebla ya es total, así que su
 * borde nunca entra en cuadro (el relieve además se desvanece hacia el nivel base antes del borde).
 * Origen = centro de la zona de rodaje (malla más densa ahí: ~0,4 m de celda en el centro, ~3 m a 100 m).
 * Solo usa V (vm-3d.js); requiere la pieza entorno cargada (se monta sobre ella; sin `entorno` funciona sola).
 *
 * const e = VMBiblioteca.crear("entorno", {en: V, lugar: "desierto"}).api;
 * const t = VMBiblioteca.crear("terreno", {en: V, entorno: e, tipo: "dunas", semilla: 3}).api;
 * t.aplanar({centro: [0, 0], radio: 30, nivel: 0});   // zona plana para asentar una casa, un pueblo o una ciudad
 * t.posar(casa.grupo);                                // y = altura del relieve bajo su origen (o su huella)
 * Parámetros: tipo (llano | lomas | dunas | montanoso | canon | costa | valle | volcan | pantano | oceano) ·
 *   aspecto (colores y reglas de las capas: arena | pradera | bosque | selva | montana | tundra | costa |
 *   volcanico | pantano; null = el del tipo) · entorno (api de la pieza entorno: lee su alcance y su color de
 *   horizonte) · cubrir (true: oculta suelo y mar del entorno) · extension (m de radio del terreno; null = 1,8 ×
 *   alcance del entorno, o 900) · relieve (factor de altura, 1) · escala (factor horizontal de las formas, 1) ·
 *   direccion (° hacia donde sopla el viento dominante: orienta dunas, ondas de arena y oleaje; 0 = +z) ·
 *   orilla (costa: z de la línea de costa; el mar queda hacia -z; -40) · rio ({ancho = 14, z = 0, curvas = 1}:
 *   valle) · agua (null = según tipo; true/false; número = nivel del agua en m) · oleaje (0…1.5; olas reales con
 *   cresta y espuma en la orilla) · colorAgua ("#hex" del agua profunda) · aplanar (lista de zonas, ver api) ·
 *   colores ({base, base2, playa, roca, alto, nieve, mancha, hielo, lava}: pisan los del aspecto) · nieve (m de la
 *   línea de nieve; null = la del aspecto) · lava (0…1, volcánico: brillo de las grietas de lava) · nieblaBaja
 *   (0…1: bruma pegada al suelo, para selva y pantano) · resolucion (celdas por lado de la malla, 448) · semilla.
 * Texturas: 100 % procedurales en coordenadas de mundo (sin repetición): mezcla por pendiente y altura (roca en
 *   pendiente con estratos, nieve sobre la línea y en lo llano, arena con ondulitas de viento en relieve, pasto con
 *   vetas, playa y arena mojada junto al agua, hielo en llanos helados, grietas de lava que brillan).
 * api: ANIMABLES oleaje, viento (ondas del agua; 1), nieblaBaja · alturaEn(x, z) → y exacta de la malla (lo que
 *   se ve) · normalEn(x, z) → Vector3 · pendienteEn(x, z) → grados · posar(objeto | api, {huella: [ancho, fondo],
 *   hundir = 0, inclinar = false}) → y (con huella usa la altura mínima bajo ella: nada flota) ·
 *   aplanar({centro: [x, z], radio | rect: [ancho, fondo], rumbo (°, rect), nivel (null = altura actual en el
 *   centro), borde (m de transición, def. 0,6 × radio o 25)}) → {nivel} (deja la zona plana y la reconstruye; se
 *   llama antes de posar) · zonaPlana(x, z) → 0…1 (1 = dentro de una zona aplanada) · colorEn(x, z) → THREE.Color del suelo (albedo,
 *   para fundir con él vegetación o el suelo de otras piezas) · nivelAgua (null si no hay) ·
 *   profundidadEn(x, z) · olaEn(x, z, t) → y del agua con su oleaje (null sin agua; la usan los barcos de `flota`) · direccion (° del oleaje) ·
 *   bordeVisible(camara) → {visible, puntos} · alCambiar(fn) (tras cada aplanar) ·
 *   radio · colores (THREE.Color de las capas) · partes {suelo, agua}.
 */
VMBiblioteca.definir("terreno", /*META*/{
  "id": "terreno",
  "nombre": "Terreno con relieve",
  "categoria": "lugares",
  "etiquetas": ["terreno", "relieve", "suelo", "paisaje", "dunas", "desierto", "montana", "montanas", "lomas", "colinas", "canon", "cañon", "meseta", "costa", "playa", "mar", "oceano", "rio", "valle", "volcan", "lava", "pantano", "nieve", "tundra", "pradera", "llano"],
  "descripcion": "Relieve a escala real por semilla (llano, lomas, dunas, montañoso, cañón, costa con playa, valle con río, volcán, pantano, océano) con texturas procedurales por pendiente y altura, agua con oleaje, zonas aplanables y altura exacta para posar cualquier pieza; se funde con el horizonte del entorno.",
  "dimensiones": {"radio": "1,8 × alcance del entorno (≈ 1 km)", "alto": "dunas 12 m, lomas 25 m, montañoso hasta 320 m, cañón 70 m", "nota": "malla de ~0,4 m en el centro y celdas crecientes hacia el borde"},
  "apoyo": "origen en el centro de la zona de rodaje; la altura del suelo en cada punto la da api.alturaEn(x, z)",
  "requiere": ["entorno"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "tipo": {"defecto": "lomas", "tipo": "texto", "opciones": ["llano", "lomas", "dunas", "montanoso", "canon", "costa", "valle", "volcan", "pantano", "oceano"]},
    "aspecto": {"defecto": null, "tipo": "texto", "opciones": ["arena", "pradera", "bosque", "selva", "montana", "tundra", "costa", "volcanico", "pantano"]},
    "entorno": {"defecto": null, "tipo": "api de entorno"},
    "cubrir": {"defecto": true, "tipo": "booleano"},
    "extension": {"defecto": null, "tipo": "numero (m)"},
    "relieve": {"defecto": 1, "tipo": "numero"},
    "escala": {"defecto": 1, "tipo": "numero"},
    "direccion": {"defecto": 30, "tipo": "numero (grados)"},
    "orilla": {"defecto": -40, "tipo": "numero (m)"},
    "rio": {"defecto": null, "tipo": "objeto"},
    "agua": {"defecto": null, "tipo": "booleano|numero"},
    "oleaje": {"defecto": 0.5, "tipo": "numero 0-1.5"},
    "colorAgua": {"defecto": null, "tipo": "color"},
    "aplanar": {"defecto": [], "tipo": "lista"},
    "colores": {"defecto": null, "tipo": "objeto"},
    "nieve": {"defecto": null, "tipo": "numero (m)"},
    "lava": {"defecto": 1, "tipo": "numero 0-1"},
    "nieblaBaja": {"defecto": 0, "tipo": "numero 0-1"},
    "resolucion": {"defecto": 448, "tipo": "numero"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["llano", "lomas", "dunas", "montanoso", "canon", "costa", "valle", "volcan", "pantano", "oceano"],
  "presets": {
    "dunas": {"tipo": "dunas"},
    "meseta": {"tipo": "canon", "aspecto": "arena"},
    "colinas": {"tipo": "lomas", "aspecto": "pradera"},
    "montana": {"tipo": "montanoso", "aspecto": "montana"},
    "playa": {"tipo": "costa", "aspecto": "costa"},
    "rio": {"tipo": "valle", "aspecto": "bosque"},
    "volcan": {"tipo": "volcan", "aspecto": "volcanico"},
    "cienaga": {"tipo": "pantano", "aspecto": "pantano", "nieblaBaja": 0.6},
    "mar_abierto": {"tipo": "oceano", "oleaje": 1}
  },
  "animaciones": ["oleaje", "viento (ondas del agua)", "nieblaBaja"],
  "muestras": [
    {"titulo": "dunas", "opciones": {"tipo": "dunas", "entorno": "desierto"}, "vista": {"az": 30, "el": 9, "dist": 60}},
    {"titulo": "lomas · pradera", "opciones": {"tipo": "lomas", "entorno": "campo"}, "vista": {"az": 20, "el": 8, "dist": 70}},
    {"titulo": "montañoso", "opciones": {"tipo": "montanoso", "entorno": "nieve"}, "vista": {"az": 200, "el": 26, "dist": 150}},
    {"titulo": "cañón", "opciones": {"tipo": "canon", "aspecto": "arena", "entorno": "desierto"}, "vista": {"az": 90, "el": 6, "dist": 60}},
    {"titulo": "costa · playa", "opciones": {"tipo": "costa", "entorno": "costa"}, "vista": {"az": 160, "el": 8, "dist": 60}},
    {"titulo": "valle con río", "opciones": {"tipo": "valle", "aspecto": "bosque", "entorno": "campo"}, "vista": {"az": 80, "el": 12, "dist": 70}},
    {"titulo": "volcán", "opciones": {"tipo": "volcan", "entorno": "desierto"}, "vista": {"az": 0, "el": 10, "dist": 80}},
    {"titulo": "pantano", "opciones": {"tipo": "pantano", "entorno": "campo", "nieblaBaja": 0.5}, "vista": {"az": 30, "el": 8, "dist": 40}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema, G = K.G;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const suave = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const nocturno = /^nocturno/.test(T.nombre || "");
  const semilla = op.semilla | 0;

  // ------------------------------------------------------------------ entorno (cielo, niebla, horizonte)
  let ent = op.entorno;
  if (typeof ent === "string") {        // atajo (muestras de la hoja): crea el entorno con ese lugar
    if (!VMBiblioteca.meta("entorno")) throw new Error("[terreno] entorno: \"" + ent + "\" necesita biblioteca/piezas/entorno.js");
    ent = VMBiblioteca.crear("entorno", { en: V, tema: T, lugar: ent, fondo: "ninguno", agregar: false }).api;
    ent.__propio = true;
  }
  const ALC = ent ? ent.alcance : 520;
  const R = op.extension || Math.max(300, ALC * 1.8);
  const tipo = op.tipo || "lomas";
  const ESC = op.escala || 1, REL = op.relieve == null ? 1 : op.relieve;
  const DIR = (op.direccion || 0) * G, dX = Math.sin(DIR), dZ = Math.cos(DIR);

  // ------------------------------------------------------------------ ruido (JS, determinista)
  function h2(ix, iz, s) {
    let x = Math.imul(ix | 0, 0x27d4eb2d) ^ Math.imul(iz | 0, 0x165667b1) ^ Math.imul((s | 0) + 0x5bd1e995, 0x9e3779b1);
    x ^= x >>> 15; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  }
  function vn(x, z, s) {                 // ruido de valor suave 0…1
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10), uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
    const a = h2(ix, iz, s), b = h2(ix + 1, iz, s), c = h2(ix, iz + 1, s), d = h2(ix + 1, iz + 1, s);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }
  function fbm(x, z, s, oct) {           // -1…1 aprox.
    oct = oct || 4;
    let a = 0.5, f = 1, sum = 0, n = 0;
    for (let i = 0; i < oct; i++) {
      const c = Math.cos(0.5 * i), si = Math.sin(0.5 * i);
      sum += a * (vn((x * c - z * si) * f + i * 17.3, (x * si + z * c) * f - i * 9.1, s + i * 31) * 2 - 1);
      n += a; a *= 0.5; f *= 2.03;
    }
    return sum / n;
  }
  function ridged(x, z, oct, s) {        // 0…1, crestas
    let a = 0.5, f = 1, sum = 0, n = 0, w = 1;
    for (let i = 0; i < oct; i++) {
      const c = Math.cos(0.7 * i), si = Math.sin(0.7 * i);
      let v = 1 - Math.abs(vn((x * c - z * si) * f + i * 7.7, (x * si + z * c) * f + i * 3.1, s + 101 + i * 13) * 2 - 1);
      v = v * v * w; w = clamp(v * 1.6, 0, 1);
      sum += a * v; n += a; a *= 0.5; f *= 2.1;
    }
    return sum / n;
  }

  // ------------------------------------------------------------------ relieve por tipo
  const ORILLA = op.orilla == null ? -40 : op.orilla;
  const RIO = Object.assign({ ancho: 14, z: 0, curvas: 1 }, op.rio || {});
  const zRio = (x) => RIO.z + RIO.curvas * (38 * Math.sin(x / 190 + semilla) + 16 * fbm(x / 260, 3.1, semilla + 7));
  const zOrilla = (x) => ORILLA + 14 * fbm(x / 140, 0.7, semilla + 5) + 6 * Math.sin(x / 63 + semilla);
  const VOLCAN = [Math.sin(semilla * 1.7) * 120, -Math.min(R * 0.42, 720)];
  let NIVEL = op.agua === false ? null : typeof op.agua === "number" ? op.agua :
    ({ costa: 0, oceano: 0, valle: -0.7, pantano: -0.12 })[tipo];
  if (NIVEL === undefined) NIVEL = op.agua === true ? 0 : null;

  // perfil: parte que llega al infinito (no se desvanece): costa y océano
  function perfil(x, z) {
    if (tipo === "oceano") return -26;
    if (tipo === "costa") {
      const d = z - zOrilla(x);                       // >0 tierra adentro
      if (d > 0) return Math.min(1.6, d * 0.045) + 0.9 * suave(0, 60, d);
      return Math.max(-12, d * 0.07 - 0.002 * d * d);   // playa sumergida → plataforma
    }
    return 0;
  }
  // relieve: parte que se desvanece hacia el borde (y en zonas aplanadas)
  function relieve(x, z) {
    const xs = x / ESC, zs = z / ESC;
    const fino = 0.25 * fbm(xs / 9, zs / 9, semilla + 3);
    switch (tipo) {
      case "llano": return 0.7 * fbm(xs / 70, zs / 70, semilla) + fino;
      case "lomas": {
        const r = Math.hypot(x, z), a = 20 * (0.55 + 0.45 * suave(40, 260, r));
        return a * (fbm(xs / 230, zs / 230, semilla) + 0.25 * fbm(xs / 60, zs / 60, semilla + 1)) + fino * 2;
      }
      case "dunas": {
        const s = (x * dX + z * dZ) / ESC, w = (x * dZ - z * dX) / ESC;      // s: a favor del viento
        const warp = 26 * fbm(xs / 150, zs / 150, semilla + 2) + 9 * fbm(xs / 45, zs / 45, semilla + 4);
        const lam = 78, f = ((s + warp) / lam + 0.18 * fbm(w / 90, s / 300, semilla + 8)) % 1, ff = f < 0 ? f + 1 : f;
        // barlovento suave (75 %) y cara de avalancha empinada (25 %), con cresta redondeada
        const p = ff < 0.74 ? Math.pow(Math.sin(ff / 0.74 * Math.PI / 2), 1.6) : Math.pow(Math.cos((ff - 0.74) / 0.26 * Math.PI / 2), 1.35);
        const cresta = 0.55 + 0.45 * fbm(w / 70, s / 160, semilla + 9);       // dunas barjanoides
        const draa = 0.5 + 0.5 * fbm(xs / 420, zs / 420, semilla + 6);
        return 13 * p * cresta * (0.45 + 0.75 * draa) + 6 * draa + 0.3 * fbm(xs / 14, zs / 14, semilla + 3);
      }
      case "montanoso": case "volcan": {
        const r = Math.hypot(x, z);
        let hgt = 0;
        if (tipo === "montanoso") {
          const amp = 12 + 290 * suave(45, 330, r);
          hgt = amp * Math.pow(ridged(xs / 340, zs / 340, 6, semilla), 1.25) + 18 * fbm(xs / 120, zs / 120, semilla + 1) * suave(20, 120, r);
          hgt += 8 * fbm(xs / 60, zs / 60, semilla + 2);
        } else {
          hgt = 10 * fbm(xs / 160, zs / 160, semilla) + 22 * suave(60, 400, r) * ridged(xs / 260, zs / 260, 5, semilla + 3);
          const dv = Math.hypot(x - VOLCAN[0], z - VOLCAN[1]);
          const cono = 260 * Math.pow(clamp(1 - dv / 620, 0, 1), 1.7), crater = 70 * suave(110, 30, dv);
          hgt += cono - crater + 6 * fbm(x / 40, z / 40, semilla + 5) * suave(600, 100, dv);
        }
        return hgt + fino;
      }
      case "canon": {
        const zcf = (xx) => 34 * Math.sin(xx / 150 + semilla) + 22 * fbm(xx / 230, 1.3, semilla + 1);
        const zc = zcf(x) - zcf(0);                                     // el cauce pasa por el origen
        const anchoC = 46 + 22 * fbm(x / 180, 4.1, semilla + 2);
        const d = Math.abs(z - zc) - anchoC * 0.5;
        let q = suave(0, anchoC * 0.9, d + 6 * fbm(xs / 40, zs / 40, semilla + 3));
        // paredes casi verticales con dos o tres cornisas irregulares (estratos duros)
        const corn = [0.34 + 0.06 * fbm(xs / 120, zs / 120, semilla + 6), 0.68 + 0.05 * fbm(xs / 140, zs / 140, semilla + 7)];
        let qq = 0, prev = 0;
        for (const c of corn.concat([1])) { const tramo = suave(prev + (c - prev) * 0.25, c, q); qq += (c - prev) * tramo; prev = c; if (q < c) break; }
        q = qq;
        // mesetas sueltas fuera del cañón
        const mes = suave(0.62, 0.68, 0.5 + 0.5 * fbm(xs / 160, zs / 160, semilla + 4)) * suave(anchoC * 1.5, anchoC * 2.5, d);
        return 72 * Math.max(q * (0.85 + 0.15 * fbm(xs / 300, zs / 300, semilla + 5)), mes * 1.25) * suave(-anchoC * 3, anchoC * 1.2, d) + fino;
      }
      case "costa": {
        const d = z - zOrilla(x);
        return suave(25, 160, d) * (14 * fbm(xs / 200, zs / 200, semilla) + 9) + fino * suave(0, 10, d);
      }
      case "valle": {
        const d = Math.abs(z - zRio(x)), w = RIO.ancho * 0.5;
        const ladera = 46 * Math.pow(suave(w + 6, 260, d), 1.25) * (0.7 + 0.3 * fbm(xs / 200, zs / 200, semilla + 1));
        const cauce = -2.2 * suave(w + 3, w * 0.35, d);
        return ladera + cauce + 0.6 * suave(w + 2, w + 12, d) + 4 * fbm(xs / 90, zs / 90, semilla + 2) * suave(w + 10, 60, d) + fino * 0.5;
      }
      case "pantano": {
        const m = fbm(xs / 26, zs / 26, semilla) * 0.55 + fbm(xs / 7, zs / 7, semilla + 1) * 0.18;
        return m + 0.15 + 2.5 * suave(150, 450, Math.hypot(x, z)) * (0.5 + 0.5 * fbm(xs / 180, zs / 180, semilla + 2));
      }
      case "oceano": return 0;
      default: return 0;
    }
  }
  const fadeBorde = (r) => 1 - suave(R * 0.6, R * 0.9, r);
  const alturaBase = (x, z) => perfil(x, z) + REL * relieve(x, z) * fadeBorde(Math.hypot(x, z));

  // ------------------------------------------------------------------ zonas aplanadas
  const zonas = [];
  function pesoZona(zn, x, z) {
    let dx = x - zn.centro[0], dz = z - zn.centro[1], fuera;
    if (zn.rect) {
      const c = Math.cos(zn.rumbo), s = Math.sin(zn.rumbo), lx = dx * c - dz * s, lz = dx * s + dz * c;
      const ox = Math.max(Math.abs(lx) - zn.rect[0] / 2, 0), oz = Math.max(Math.abs(lz) - zn.rect[1] / 2, 0);
      fuera = Math.hypot(ox, oz);
    } else fuera = Math.max(0, Math.hypot(dx, dz) - zn.radio);
    return 1 - suave(0, zn.borde, fuera);
  }
  function aplicarZonas(h, x, z) {
    for (const zn of zonas) { const w = pesoZona(zn, x, z); if (w > 0) h += (zn.nivel - h) * w; }
    return h;
  }
  const alturaAnalitica = (x, z) => aplicarZonas(alturaBase(x, z), x, z);

  // ------------------------------------------------------------------ malla (rejilla estirada: densa en el centro)
  const N = Math.max(64, Math.min(1024, op.resolucion | 0 || 448));
  const A_LIN = 0.06, P = 2.4;
  const mapa = (u) => { const a = Math.abs(u); return Math.sign(u) * R * (A_LIN * a + (1 - A_LIN) * Math.pow(a, P)); };
  const gx = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) gx[i] = mapa(-1 + 2 * i / N);
  const HB = new Float32Array((N + 1) * (N + 1)), H = new Float32Array((N + 1) * (N + 1));
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) HB[j * (N + 1) + i] = alturaBase(gx[i], gx[j]);
  const pos = new Float32Array((N + 1) * (N + 1) * 3), idx = new Uint32Array(N * N * 6);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
    idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d;     // diagonal b–c
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  function rellenar() {
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const q = j * (N + 1) + i, x = gx[i], z = gx[j];
      const h = zonas.length ? aplicarZonas(HB[q], x, z) : HB[q];
      H[q] = h; pos[q * 3] = x; pos[q * 3 + 1] = h; pos[q * 3 + 2] = z;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    geo.boundingBox = new THREE.Box3(new THREE.Vector3(-20, -1, -20), new THREE.Vector3(20, 4, 20));   // zona de rodaje (hoja)
  }
  function celda(x) {                     // índice i con gx[i] <= x < gx[i+1]
    if (x <= gx[0]) return 0; if (x >= gx[N]) return N - 1;
    let lo = 0, hi = N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (gx[m] <= x) lo = m; else hi = m; }
    return lo;
  }
  function alturaEn(x, z) {
    if (Math.abs(x) >= R * 0.999 || Math.abs(z) >= R * 0.999) return alturaAnalitica(x, z);
    const i = celda(x), j = celda(z), fx = (x - gx[i]) / (gx[i + 1] - gx[i]), fz = (z - gx[j]) / (gx[j + 1] - gx[j]);
    const a = H[j * (N + 1) + i], b = H[j * (N + 1) + i + 1], c = H[(j + 1) * (N + 1) + i], d = H[(j + 1) * (N + 1) + i + 1];
    return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }
  function normalEn(x, z) {
    const e = 0.6, n = new THREE.Vector3(alturaEn(x - e, z) - alturaEn(x + e, z), 2 * e, alturaEn(x, z - e) - alturaEn(x, z + e));
    return n.normalize();
  }

  // ------------------------------------------------------------------ aspecto (capas de color y reglas)
  const ASPECTO_TIPO = { llano: "pradera", lomas: "pradera", dunas: "arena", montanoso: "montana", canon: "arena", costa: "costa", valle: "bosque", volcan: "volcanico", pantano: "pantano", oceano: "costa" };
  const ASP = {
    //            base       base2      playa      roca       alto       nieve      mancha     hielo      lava
    arena:     { c: ["#d9b27a", "#e6c592", "#cfa877", "#b0683f", "#c98f5a", "#f2f5fa", "#c79a63", "#bcd6ea", "#ff5a1a"], roca: [0.33, 0.5], alto: [1e4, 1e4], nieve: 1e5, estratos: 1, ondas: 1, mancha: 0.35 },
    pradera:   { c: ["#6f9443", "#9aa553", "#d8c595", "#7d7a70", "#88876a", "#f2f5fa", "#7f6a4a", "#bcd6ea", "#ff5a1a"], roca: [0.42, 0.6], alto: [1e4, 1e4], nieve: 1e5, vetas: 1, mancha: 0.25 },
    bosque:    { c: ["#4e6f33", "#6a7a3a", "#b9a77e", "#6f6e68", "#7c7a62", "#f2f5fa", "#5a4531", "#bcd6ea", "#ff5a1a"], roca: [0.42, 0.62], alto: [1e4, 1e4], nieve: 1e5, vetas: 0.6, mancha: 0.55 },
    selva:     { c: ["#3e6029", "#58733a", "#a89a72", "#5c6052", "#55693a", "#f2f5fa", "#4a3a28", "#bcd6ea", "#ff5a1a"], roca: [0.45, 0.65], alto: [1e4, 1e4], nieve: 1e5, vetas: 0.5, mancha: 0.6 },
    montana:   { c: ["#6c8446", "#8d8d5a", "#b9a77e", "#7a777a", "#8f8c86", "#f1f5fa", "#6e6250", "#bcd6ea", "#ff5a1a"], roca: [0.3, 0.48], alto: [55, 120], nieve: 125, vetas: 0.4, mancha: 0.3 },
    tundra:    { c: ["#e9eff6", "#d7e1ec", "#cfd6db", "#5f6368", "#c8d0d8", "#f3f6fa", "#8a8b70", "#c6dcec", "#ff5a1a"], roca: [0.34, 0.5], alto: [1e4, 1e4], nieve: -1e4, hielo: 1, mancha: 0.3 },
    costa:     { c: ["#7a9a48", "#a1a85a", "#e4d0a2", "#8b8378", "#9a9370", "#f2f5fa", "#b9a77e", "#bcd6ea", "#ff5a1a"], roca: [0.36, 0.56], alto: [1e4, 1e4], nieve: 1e5, ondas: 0.5, playa: [1.4, 1.6], humedo: 1, mancha: 0.2 },
    volcanico: { c: ["#4a423e", "#6a5d55", "#3b3431", "#2a2524", "#4a403b", "#e8ecf0", "#8a8078", "#bcd6ea", "#ff5a1a"], roca: [0.3, 0.5], alto: [1e4, 1e4], nieve: 1e5, estratos: 0.4, mancha: 0.5, lava: 1 },
    pantano:   { c: ["#4d5b33", "#626838", "#5a5136", "#56594a", "#58603a", "#f2f5fa", "#3a3122", "#bcd6ea", "#ff5a1a"], roca: [0.4, 0.6], alto: [1e4, 1e4], nieve: 1e5, vetas: 0.5, humedo: 1, mancha: 0.6, playa: [0.25, 0.4] },
  };
  const nomAsp = ASP[op.aspecto] ? op.aspecto : ASPECTO_TIPO[tipo] || "pradera";
  const A = ASP[nomAsp];
  const NOMBRES = ["base", "base2", "playa", "roca", "alto", "nieve", "mancha", "hielo", "lava"];
  const cols = {};
  NOMBRES.forEach((n, i) => {
    const v = op.colores && op.colores[n] != null ? op.colores[n] : A.c[i];
    const c = K.color(v);
    if (nocturno && n !== "lava") { const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; c.lerp(new THREE.Color(l, l, l * 1.02), 0.3).multiplyScalar(0.8); }
    cols[n] = c;
  });
  const lineaNieve = op.nieve != null ? op.nieve : A.nieve;

  // ------------------------------------------------------------------ material del suelo (procedural, sin repetición)
  const GLSL = `
    float bh2(vec2 p){ p = fract(p * vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x * p.y); }
    float bh3(vec3 p){ p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
    float bvn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(bh2(i), bh2(i + vec2(1.0, 0.0)), f.x), mix(bh2(i + vec2(0.0, 1.0)), bh2(i + vec2(1.0, 1.0)), f.x), f.y); }
    float bvn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      float a = mix(mix(bh3(i), bh3(i + vec3(1,0,0)), f.x), mix(bh3(i + vec3(0,1,0)), bh3(i + vec3(1,1,0)), f.x), f.y);
      float b = mix(mix(bh3(i + vec3(0,0,1)), bh3(i + vec3(1,0,1)), f.x), mix(bh3(i + vec3(0,1,1)), bh3(i + vec3(1,1,1)), f.x), f.y);
      return mix(a, b, f.z); }
    float bfbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * bvn(p); p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.07 + vec2(5.1, 1.3); a *= 0.5; } return s / 0.9375; }
    float bfbm3(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++){ s += a * bvn3(p); p = p * 2.11 + vec3(5.1, 1.3, 7.7); a *= 0.5; } return s / 0.875; }`;
  const NB = `
    #ifdef USE_FOG
    { float dd = length(vMundo - cameraPosition);
      float hf = uNB.x * (1.0 - exp(-dd / uNB.y)) * exp(-max(vMundo.y - uNB.z, 0.0) / uNB.w);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, clamp(hf, 0.0, 0.92)); }
    #endif`;
  const NIEBLA_B = { uNB: { value: new THREE.Vector4(0, 60, 0, 3) } };
  const U = Object.assign({
    uBase: { value: cols.base }, uBase2: { value: cols.base2 }, uPlaya: { value: cols.playa }, uRoca: { value: cols.roca },
    uAlto: { value: cols.alto }, uNieve: { value: cols.nieve }, uMancha: { value: cols.mancha }, uHielo: { value: cols.hielo }, uLava: { value: cols.lava },
    uP1: { value: new THREE.Vector4(A.roca[0], A.roca[1], A.alto[0], A.alto[1]) },
    uP2: { value: new THREE.Vector4(lineaNieve, 14, 0.42, A.estratos || 0) },
    uP3: { value: new THREE.Vector4((A.playa || [0, 0])[0], (A.playa || [0, 1])[1], NIVEL == null ? -1e4 : NIVEL, A.humedo || 0) },
    uP4: { value: new THREE.Vector4(A.mancha || 0, 38, A.lava ? (op.lava == null ? 1 : op.lava) : 0, A.ondas || 0) },
    uP5: { value: new THREE.Vector4(A.vetas || 0, A.hielo || 0, DIR, 0) },
    uT: { value: 0 },
  }, NIEBLA_B);
  const matSuelo = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0, flatShading: !!T.plano, dithering: true });
  matSuelo.envMapIntensity = 0.35;
  matSuelo.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMundo; varying vec3 vNormW;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz; vNormW = normalize(mat3(modelMatrix) * objectNormal);");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vMundo; varying vec3 vNormW;
        uniform vec3 uBase, uBase2, uPlaya, uRoca, uAlto, uNieve, uMancha, uHielo, uLava;
        uniform vec4 uP1, uP2, uP3, uP4, uP5, uNB; uniform float uT;
        float gH = 0.0, gRug = 0.93, gLava = 0.0;
        ${GLSL}
        vec3 bPerturb(vec3 sp, vec3 sn, vec2 dh, float fd){ vec3 sx = dFdx(sp), sy = dFdy(sp); vec3 r1 = cross(sy, sn), r2 = cross(sn, sx);
          float det = dot(sx, r1) * fd; vec3 g = sign(det) * (dh.x * r1 + dh.y * r2); return normalize(abs(det) * sn - g); }`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        { vec3 p = vMundo; vec3 nW = normalize(vNormW);
          float pend = 1.0 - clamp(nW.y, 0.0, 1.0);
          float fw = length(fwidth(p.xz));
          float m1 = bfbm(p.xz / 9.0), m2 = bfbm(p.xz / 61.0 + 17.0), m3 = bfbm(p.xz / 2.3 + 41.0);
          vec3 c = mix(uBase, uBase2, smoothstep(0.32, 0.72, m2));
          c *= 0.88 + 0.24 * m1;
          c *= 1.0 + (m3 - 0.5) * 0.16 * (1.0 - smoothstep(0.08, 0.6, fw));
          // vetas de pasto (alargadas, a favor del viento)
          vec2 dv = vec2(sin(uP5.z), cos(uP5.z));
          float vet = bvn(vec2(dot(p.xz, dv) * 0.5, dot(p.xz, vec2(dv.y, -dv.x)) * 1.3));
          // sotavento (cara de avalancha de las dunas): más oscura y cálida; barlovento algo más clara
          float sota = dot(nW.xz, dv);
          c *= 1.0 + uP4.w * (0.1 * smoothstep(-0.05, -0.3, sota) - 0.16 * smoothstep(0.08, 0.4, sota)) * (1.0 - smoothstep(0.45, 0.6, pend));
          c *= 1.0 - uP4.w * 0.08 * smoothstep(0.0, 1.0, 1.0 - clamp(p.y / 14.0, 0.0, 1.0));
          c *= 1.0 + uP5.x * (vet - 0.5) * 0.12 * (1.0 - smoothstep(0.05, 0.3, fw));
          // manchas (tierra, hojarasca, ceniza, barro)
          float mn = smoothstep(0.6, 0.74, bfbm(p.xz / uP4.y + 7.0) + 0.12 * m1) * uP4.x;
          c = mix(c, uMancha * (0.85 + 0.3 * m3), mn);
          // orilla: playa y arena mojada sobre el nivel del agua
          float hb = p.y - uP3.z;
          float playa = uP3.y > 0.0 ? 1.0 - smoothstep(uP3.x, uP3.x + uP3.y, hb + (m1 - 0.5) * 0.8) : 0.0;
          c = mix(c, uPlaya * (0.92 + 0.12 * m3), playa);
          float moj = uP3.w * (1.0 - smoothstep(0.05, 0.55, hb + (m3 - 0.5) * 0.15));
          c = mix(c, c * vec3(0.62, 0.6, 0.58), moj); gRug = mix(gRug, 0.42, moj);
          // altura: pedregal / pasto alto
          c = mix(c, uAlto * (0.9 + 0.2 * m1), smoothstep(uP1.z, uP1.w, p.y + (m2 - 0.5) * 40.0));
          // roca en pendiente, con estratos
          float rn = bfbm3(p * 0.32), rn2 = bvn3(p * 1.7);
          float roca = smoothstep(uP1.x, uP1.y, pend + (rn - 0.5) * 0.22);
          vec3 cr = uRoca * (0.72 + 0.45 * rn + 0.12 * rn2);
          cr *= 1.0 + uP2.w * (0.2 * sin(p.y * 1.9 + rn * 2.5) + 0.12 * sin(p.y * 0.43 + 1.3));
          c = mix(c, cr, roca);
          // nieve sobre la línea y en lo no muy empinado
          float ny = smoothstep(uP2.x - uP2.y, uP2.x + uP2.y, p.y + (m2 - 0.5) * uP2.y * 2.5);
          float nieve = ny * (1.0 - smoothstep(uP2.z, uP2.z + 0.18, pend + (rn - 0.5) * 0.2));
          c = mix(c, uNieve * (0.94 + 0.08 * m3), nieve); gRug = mix(gRug, 0.72, nieve);
          // hielo en los llanos helados
          float hielo = uP5.y * smoothstep(0.56, 0.6, bfbm(p.xz / 38.0 + 3.0)) * (1.0 - smoothstep(0.02, 0.07, pend));
          c = mix(c, uHielo * (0.9 + 0.15 * m1), hielo); gRug = mix(gRug, 0.16, hielo);
          // lava: canales en lo bajo y grietas
          // lava: grietas finas en coladas (manchas grandes) y canales en lo más bajo y llano
          float colada = smoothstep(0.58, 0.7, bfbm(p.xz / 90.0 + 9.0));
          float grieta = 1.0 - smoothstep(0.0, 0.012 + 0.01 * m1, abs(bvn(p.xz / 4.5 + 3.0) - 0.5));
          float canal = smoothstep(0.7, 0.74, bfbm(p.xz / 45.0 + 2.0)) * (1.0 - smoothstep(0.01, 0.04, pend)) * (1.0 - smoothstep(4.0, 14.0, p.y));
          float lv = uP4.z * (grieta * colada * (1.0 - roca) * 0.9 + canal);
          gLava = clamp(lv, 0.0, 1.0);
          c = mix(c, uRoca * 0.55, colada * 0.5 * uP4.z); c = mix(c, uRoca * 0.4, gLava);
          diffuseColor.rgb *= c;
          // relieve fino (bump): grano, ondulitas de arena, roca
          float lejos = 1.0 - smoothstep(0.03, 0.35, fw);
          vec2 q = vec2(dot(p.xz, dv), dot(p.xz, vec2(dv.y, -dv.x)));
          // ondulitas de arena en dos escalas; cada una se apaga según el tamaño del píxel frente a SU longitud de onda
          // (fwidth de la fase), así se desvanecen de forma gradual con la distancia y en planos rasantes, sin línea de corte
          float fq = fwidth(q.x);
          float o1 = 1.0 - smoothstep(0.05, 0.3, fq), o2 = 1.0 - smoothstep(0.22, 1.25, fq);
          float ond = sin(q.x * 9.5 + bfbm(p.xz * 0.6) * 7.0 + sin(q.y * 0.9) * 1.2);
          float ond2 = sin(q.x * 2.35 + bfbm(p.xz * 0.13 + 3.0) * 6.0 + sin(q.y * 0.23) * 1.6);
          float arena = uP4.w * (1.0 - roca) * (1.0 - nieve) * (1.0 - playa * 0.6);
          gH = (m3 - 0.5) * 0.03 * lejos + arena * (ond * 0.012 * o1 + ond2 * 0.028 * o2);
          gH += roca * ((rn - 0.5) * 0.25 + (rn2 - 0.5) * 0.04) * lejos;
          diffuseColor.rgb *= 1.0 + arena * (0.025 * ond * o1 + 0.045 * ond2 * o2); }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = gRug;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = bPerturb(-vViewPosition, normal, vec2(dFdx(gH), dFdy(gH)), faceDirection);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += uLava * gLava * (2.2 + 0.6 * sin(uT * 1.3 + vMundo.x * 0.2));")
      .replace("#include <fog_fragment>", "#include <fog_fragment>\n" + NB);
  };
  matSuelo.customProgramCacheKey = () => "terreno-suelo";
  rellenar();
  const suelo = new THREE.Mesh(geo, matSuelo);
  suelo.receiveShadow = true; suelo.castShadow = false; suelo.name = "terreno-suelo";
  const g = new THREE.Group(); g.name = "terreno";
  g.add(suelo);

  // ------------------------------------------------------------------ agua
  let agua = null, texProf = null;
  const UA = { uT: { value: 0 }, uOleaje: { value: op.oleaje == null ? 0.5 : op.oleaje }, uViento: { value: 1 }, uDir: { value: new THREE.Vector2(dX, dZ) },
    uProf: { value: null }, uCaja: { value: new THREE.Vector4() }, uSomero: { value: new THREE.Color() }, uHondo: { value: new THREE.Color() }, uEspuma: { value: 1 },
    uLejos: { value: Math.min(R * 0.5, 650) } };
  const RP = Math.min(R * 0.55, 650), NP = 768;
  function hornearProfundidad() {
    if (NIVEL == null) return;
    const d = new Uint8Array(NP * NP * 4);
    for (let j = 0; j < NP; j++) for (let i = 0; i < NP; i++) {
      const x = -RP + (i + 0.5) / NP * 2 * RP, z = -RP + (j + 0.5) / NP * 2 * RP, o = (j * NP + i) * 4;
      const pr = clamp((NIVEL - alturaEn(x, z)) / 8, 0, 1);
      d[o] = Math.round(pr * 255); d[o + 1] = d[o]; d[o + 2] = d[o]; d[o + 3] = 255;
    }
    if (!texProf) {
      texProf = new THREE.DataTexture(d, NP, NP, THREE.RGBAFormat);
      texProf.magFilter = texProf.minFilter = THREE.LinearFilter; texProf.wrapS = texProf.wrapT = THREE.ClampToEdgeWrapping;
    } else texProf.image.data.set(d);
    texProf.needsUpdate = true;
    UA.uProf.value = texProf; UA.uCaja.value.set(-RP, -RP, 2 * RP, 0);
  }
  if (NIVEL != null) {
    hornearProfundidad();
    const turbia = nomAsp === "pantano";
    const hondo = K.color(op.colorAgua || (turbia ? "#26301c" : tipo === "oceano" ? "#0b3a57" : "#0f4a63"));
    const somero = turbia ? K.color("#4a4a2c") : hondo.clone().lerp(K.color("#36b0b0"), 0.75);
    if (nocturno) { hondo.multiplyScalar(0.7); somero.multiplyScalar(0.6); }
    UA.uHondo.value = hondo; UA.uSomero.value = somero; UA.uEspuma.value = turbia ? 0 : 1;
    if (turbia) UA.uOleaje.value = Math.min(UA.uOleaje.value, 0.05);
    // rejilla estirada propia (más fina en el centro que la del suelo)
    const NA = 320, ga = new Float32Array(NA + 1);
    for (let i = 0; i <= NA; i++) { const u = -1 + 2 * i / NA, a = Math.abs(u); ga[i] = Math.sign(u) * R * (0.04 * a + 0.96 * Math.pow(a, 2.6)); }
    const pa = new Float32Array((NA + 1) * (NA + 1) * 3), ia = new Uint32Array(NA * NA * 6);
    for (let j = 0; j <= NA; j++) for (let i = 0; i <= NA; i++) { const q = (j * (NA + 1) + i) * 3; pa[q] = ga[i]; pa[q + 1] = 0; pa[q + 2] = ga[j]; }
    for (let j = 0, k = 0; j < NA; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; ia[k++] = a; ia[k++] = c; ia[k++] = b; ia[k++] = b; ia[k++] = c; ia[k++] = d; }
    const geoA = new THREE.BufferGeometry();
    geoA.setAttribute("position", new THREE.BufferAttribute(pa, 3)); geoA.setIndex(new THREE.BufferAttribute(ia, 1));
    const nn = new Float32Array(pa.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; geoA.setAttribute("normal", new THREE.BufferAttribute(nn, 3));
    geoA.computeBoundingSphere(); geoA.boundingBox = new THREE.Box3(new THREE.Vector3(-20, -1, -20), new THREE.Vector3(20, 1, 20));
    const matA = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: turbia ? 0.22 : 0.06, metalness: 0, dithering: true });
    matA.envMapIntensity = turbia ? 0.5 : 1.0;
    matA.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, UA, NIEBLA_B);
      const OLAS = `
        vec3 gDisp = vec3(0.0); float gOla = 0.0;
        void olas(vec2 p, float t, out vec3 disp, out vec3 nrm, out float cresta){
          disp = vec3(0.0); vec3 n = vec3(0.0, 1.0, 0.0); cresta = 0.0;
          float sumA = 0.0;
          for (int i = 0; i < 5; i++){
            float fi = float(i);
            float ang = (fi - 2.0) * 0.38 + sin(fi * 2.3) * 0.2;
            vec2 d = normalize(vec2(uDir.x * cos(ang) - uDir.y * sin(ang), uDir.x * sin(ang) + uDir.y * cos(ang)));
            float lam = 34.0 / (1.0 + fi * 0.62), k = 6.2832 / lam, c = sqrt(9.8 / k);
            float a = uOleaje * 0.55 / (1.0 + fi * 0.9), Q = 0.6 / (k * a * 5.0 + 1e-4);
            Q = min(Q, 0.9);
            float f = k * (dot(d, p) - c * t) + fi * 1.7;
            float cf = cos(f), sf = sin(f);
            disp += vec3(Q * a * d.x * cf, a * sf, Q * a * d.y * cf);
            n += vec3(-d.x * k * a * cf, -Q * k * a * sf, -d.y * k * a * cf);
            cresta += a * sf; sumA += a;
          }
          nrm = normalize(n); cresta = sumA > 0.0 ? cresta / sumA : 0.0;
        }
        float profEn(vec2 p){ vec2 uv = (p - uCaja.xy) / uCaja.z; if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 1.0; return texture2D(uProf, uv).r; }`;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>
          uniform float uT, uOleaje, uViento, uLejos; uniform vec2 uDir; uniform sampler2D uProf; uniform vec4 uCaja;
          varying vec3 vMundo; varying float vOla, vProf;
          ${OLAS}`)
        .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
          { vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
            float pr = profEn(wp.xz);
            float at = smoothstep(0.0, 0.35, pr) * (1.0 - smoothstep(uLejos * 0.45, uLejos, length(wp.xz - cameraPosition.xz)));
            vec3 dsp, nr; float cr;
            olas(wp.xz, uT * uViento, dsp, nr, cr);
            gDisp = dsp * at; objectNormal = normalize(mix(vec3(0.0, 1.0, 0.0), nr, at)); vOla = cr * at; vProf = pr; }`)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed += gDisp; vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          uniform float uT, uOleaje, uViento, uEspuma; uniform vec2 uDir; uniform sampler2D uProf; uniform vec4 uCaja, uNB; uniform vec3 uSomero, uHondo;
          varying vec3 vMundo; varying float vOla, vProf; float gH = 0.0, gEsp = 0.0;
          ${GLSL}
          float profEn(vec2 p){ vec2 uv = (p - uCaja.xy) / uCaja.z; if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 1.0; return texture2D(uProf, uv).r; }
          vec3 bPerturb(vec3 sp, vec3 sn, vec2 dh, float fd){ vec3 sx = dFdx(sp), sy = dFdy(sp); vec3 r1 = cross(sy, sn), r2 = cross(sn, sx);
            float det = dot(sx, r1) * fd; vec3 g = sign(det) * (dh.x * r1 + dh.y * r2); return normalize(abs(det) * sn - g); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          { vec2 p = vMundo.xz; float t = uT * uViento;
            float pr = profEn(p);
            vec3 c = mix(uSomero, uHondo, smoothstep(0.0, 0.55, pr));
            float n1 = bfbm(p * 0.45 + uDir * t * 0.35), n2 = bfbm(p * 1.6 - uDir.yx * t * 0.5 + 9.0);
            // espuma de orilla: franjas que suben y bajan con el oleaje
            float vaiven = 0.035 + 0.03 * sin(t * 0.9 + dot(p, uDir) * 0.15) * (0.4 + uOleaje);
            float orilla = (1.0 - smoothstep(vaiven * 0.3, vaiven + 0.02, pr + (n2 - 0.5) * 0.02)) * step(0.001, pr + 0.002);
            float franja = smoothstep(0.55, 0.75, n2) * (1.0 - smoothstep(0.0, 0.16, pr)) * smoothstep(0.02, 0.07, pr) * (0.5 + 0.5 * sin(pr * 90.0 - t * 2.2));
            float cresta = smoothstep(0.55, 0.95, vOla + (n1 - 0.5) * 0.4) * smoothstep(0.1, 0.4, uOleaje);
            gEsp = uEspuma * clamp(orilla * (0.55 + 0.45 * n1) + franja * 0.5 + cresta * 0.7 * smoothstep(0.45, 0.75, n2), 0.0, 1.0);
            c = mix(c, vec3(0.93, 0.95, 0.96), gEsp);
            diffuseColor.rgb = c;
            float fw = length(fwidth(p));
            gH = ((n1 - 0.5) * 0.05 + (n2 - 0.5) * 0.02) * (1.0 - smoothstep(0.05, 0.6, fw)); }`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.85, gEsp);")
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = bPerturb(-vViewPosition, normal, vec2(dFdx(gH), dFdy(gH)), faceDirection);")
        .replace("#include <fog_fragment>", "#include <fog_fragment>\n" + NB);
    };
    matA.customProgramCacheKey = () => "terreno-agua";
    agua = new THREE.Mesh(geoA, matA);
    agua.position.y = NIVEL; agua.receiveShadow = true; agua.castShadow = false; agua.name = "terreno-agua";
    agua.renderOrder = -5;
    g.add(agua);
  }

  // ------------------------------------------------------------------ entorno: ocultar su suelo plano y su mar
  if (ent) {
    if (op.cubrir !== false) {
      if (ent.partes.suelo) ent.partes.suelo.visible = false;
      if (ent.partes.mar) ent.partes.mar.visible = false;
    } else {
      suelo.position.y = -0.04;           // parche: el borde queda bajo el suelo del entorno
    }
    if (ent.__propio) g.add(ent.grupo);
  }

  // ------------------------------------------------------------------ api
  const oyentes = [];
  const api = {
    oleaje: UA.uOleaje.value, viento: 1, nieblaBaja: op.nieblaBaja || 0,
    radio: R, tipo, aspecto: nomAsp, nivelAgua: NIVEL, entorno: ent || null,
    colores: cols, partes: { suelo, agua },
  };
  api.alturaEn = alturaEn;
  api.normalEn = normalEn;
  api.pendienteEn = (x, z) => Math.acos(clamp(normalEn(x, z).y, -1, 1)) / G;
  api.profundidadEn = (x, z) => (NIVEL == null ? 0 : Math.max(0, NIVEL - alturaEn(x, z)));
  // oleaje: misma suma de 5 ondas que el sombreador del agua (ver `olas`), para que lo que flota cabecee con lo que se ve.
  // olaEn(x, z, t) → y del agua en ese punto y tiempo (nivelAgua + ola; el nivel si no hay oleaje; null si no hay agua).
  // `direccion` (° hacia donde sopla el oleaje, 0 = +z) y su alias `direccionViento` los lee la pieza `flota`.
  api.direccion = (op.direccion || 0); api.direccionViento = api.direccion;
  {
    const ss0 = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, lejosOla = Math.min(R * 0.5, 650);
    const compOla = [0, 1, 2, 3, 4].map((i) => {
      const ang = (i - 2) * 0.38 + Math.sin(i * 2.3) * 0.2, cx = dX * Math.cos(ang) - dZ * Math.sin(ang), cz = dX * Math.sin(ang) + dZ * Math.cos(ang), l = Math.hypot(cx, cz);
      const k = 6.2832 / (34 / (1 + i * 0.62));
      return { dx: cx / l, dz: cz / l, k, c: Math.sqrt(9.8 / k), a: 0.55 / (1 + i * 0.9), f: i * 1.7 };
    });
    api.olaEn = (x, z, t) => {
      if (NIVEL == null) return null;
      const cam = K.V && K.V.camara;
      let at = ss0(0, 0.35, clamp((NIVEL - alturaEn(x, z)) / 8, 0, 1));
      if (cam) at *= 1 - ss0(lejosOla * 0.45, lejosOla, Math.hypot(x - cam.position.x, z - cam.position.z));
      const ole = Math.max(0, api.oleaje), tt = (t || 0) * (api.viento == null ? 1 : api.viento);
      let y = 0; for (const c of compOla) y += c.a * ole * Math.sin(c.k * (c.dx * x + c.dz * z - c.c * tt) + c.f);
      return NIVEL + y * at;
    };
  }
  api.zonaPlana = (x, z) => { let w = 0; for (const zn of zonas) w = Math.max(w, pesoZona(zn, x, z)); return w; };
  api.alCambiar = (fn) => { oyentes.push(fn); };
  // color del suelo en (x, z): la capa de albedo del shader (mismo ruido, sin relieve fino ni luz); THREE.Color nuevo
  const frc = (x) => x - Math.floor(x), ss = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  function bh2(x, y) { let px = frc(x * 233.34), py = frc(y * 851.73); const d = px * (px + 23.45) + py * (py + 23.45); px += d; py += d; return frc(px * py); }
  function bvn(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = bh2(ix, iy), b = bh2(ix + 1, iy), c = bh2(ix, iy + 1), d = bh2(ix + 1, iy + 1);
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
  }
  function bfbm(x, y) { let a = 0.5, s = 0; for (let i = 0; i < 4; i++) { s += a * bvn(x, y); const nx = (0.8 * x + 0.6 * y) * 2.07 + 5.1, ny = (-0.6 * x + 0.8 * y) * 2.07 + 1.3; x = nx; y = ny; a *= 0.5; } return s / 0.9375; }
  const _cs = new THREE.Color(), _cm = new THREE.Color();
  api.colorEn = function (x, z) {
    const y = alturaEn(x, z), n = normalEn(x, z), pend = 1 - clamp(n.y, 0, 1);
    const m1 = bfbm(x / 9, z / 9), m2 = bfbm(x / 61 + 17, z / 61 + 17), m3 = bfbm(x / 2.3 + 41, z / 2.3 + 41);
    const c = cols.base.clone().lerp(cols.base2, ss(0.32, 0.72, m2)).multiplyScalar(0.88 + 0.24 * m1);
    c.multiplyScalar(1 - (A.ondas || 0) * 0.08 * (1 - clamp(y / 14, 0, 1)));
    const mn = ss(0.6, 0.74, bfbm(x / 38 + 7, z / 38 + 7) + 0.12 * m1) * (A.mancha || 0);
    c.lerp(_cm.copy(cols.mancha).multiplyScalar(0.85 + 0.3 * m3), mn);
    if (NIVEL != null) {
      const hb = y - NIVEL;
      if (A.playa) c.lerp(_cm.copy(cols.playa).multiplyScalar(0.92 + 0.12 * m3), 1 - ss(A.playa[0], A.playa[0] + A.playa[1], hb + (m1 - 0.5) * 0.8));
      const moj = (A.humedo || 0) * (1 - ss(0.05, 0.55, hb + (m3 - 0.5) * 0.15));
      c.multiply(_cs.setRGB(1 - 0.38 * moj, 1 - 0.4 * moj, 1 - 0.42 * moj));
    }
    c.lerp(_cm.copy(cols.alto).multiplyScalar(0.9 + 0.2 * m1), ss(A.alto[0], A.alto[1], y + (m2 - 0.5) * 40));
    const roca = ss(A.roca[0], A.roca[1], pend);
    c.lerp(_cm.copy(cols.roca).multiplyScalar(0.95), roca);
    const nv = ss(lineaNieve - 14, lineaNieve + 14, y + (m2 - 0.5) * 35) * (1 - ss(0.42, 0.6, pend));
    c.lerp(_cm.copy(cols.nieve).multiplyScalar(0.98), nv);
    if (A.hielo) c.lerp(_cm.copy(cols.hielo), A.hielo * ss(0.56, 0.6, bfbm(x / 38 + 3, z / 38 + 3)) * (1 - ss(0.02, 0.07, pend)));
    if (A.lava) c.lerp(_cm.copy(cols.roca).multiplyScalar(0.55), ss(0.58, 0.7, bfbm(x / 90 + 9, z / 90 + 9)) * 0.5 * (op.lava == null ? 1 : op.lava));
    return c;
  };
  api.aplanar = function (o) {
    o = o || {};
    const centro = o.centro || [0, 0];
    const zn = { centro, radio: o.radio || 0, rect: o.rect || null, rumbo: (o.rumbo || 0) * G };
    if (!zn.rect && !zn.radio) zn.radio = 10;
    zn.borde = o.borde != null ? o.borde : Math.max(6, zn.rect ? Math.min(25, Math.max(zn.rect[0], zn.rect[1]) * 0.4) : Math.min(80, zn.radio * 0.6));
    zn.nivel = o.nivel != null ? o.nivel : alturaEn(centro[0], centro[1]);
    zonas.push(zn);
    rellenar(); hornearProfundidad();
    for (const f of oyentes) f(zn);
    return { nivel: zn.nivel };
  };
  api.posar = function (obj, o) {
    o = o || {};
    const g0 = obj && obj.isObject3D ? obj : obj && obj.grupo;
    if (!g0) return 0;
    const x = g0.position.x, z = g0.position.z;
    let y = alturaEn(x, z);
    if (o.huella) {
      const c = Math.cos(g0.rotation.y), s = Math.sin(g0.rotation.y), hw = o.huella[0] / 2, hd = o.huella[1] / 2;
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const lx = a * hw, lz = b * hd; y = Math.min(y, alturaEn(x + lx * c + lz * s, z - lx * s + lz * c));
      }
    }
    y -= o.hundir || 0;
    g0.position.y = y;
    if (o.inclinar) {
      const n = normalEn(x, z), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
      g0.quaternion.premultiply(q);
    }
    return y;
  };
  for (const zo of [].concat(op.aplanar || [])) api.aplanar(zo);

  const _v = new THREE.Vector3();
  api.bordeVisible = function (cam) {
    cam = cam || V.camara; cam.updateMatrixWorld();
    const fog = V.escena.fog; let vis = 0;
    for (let i = 0; i < 256; i++) {
      const a = i / 256 * Math.PI * 2, x = Math.cos(a) * R * 0.98, z = Math.sin(a) * R * 0.98;
      _v.set(x, perfil(x, z), z);
      const prof = -_v.clone().applyMatrix4(cam.matrixWorldInverse).z, nd = _v.clone().project(cam);
      if (prof <= 0 || Math.abs(nd.x) > 1 || Math.abs(nd.y) > 1) continue;
      const f = fog && fog.isFog ? suave(fog.near, fog.far, prof) : 0;
      if (f < 0.995) vis++;
    }
    return { visible: vis > 0, puntos: vis };
  };

  K.alCuadro((t) => {
    U.uT.value = t; UA.uT.value = t;
    UA.uOleaje.value = Math.max(0, api.oleaje); UA.uViento.value = api.viento;
    NIEBLA_B.uNB.value.set(clamp(api.nieblaBaja, 0, 1), 55, (NIVEL == null ? 0 : NIVEL) + 0.2, 2.6);
  });
  api.grupo = g;
  return api;
});
