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
 *   (0…1: bruma pegada al suelo, para selva y pantano) · resolucion (celdas por lado de la malla, 512) · focos
 *   ([[x, z], …]: la malla también se densifica ahí; bioma pasa su foco) · semilla.
 * Malla: rejilla rectilínea cuya celda crece con la distancia al origen y a cada foco (≈0,3 m en ellos), normales
 *   suaves. Montañas: crestas con dominio deformado, detalle concentrado en las aristas y surcos de erosión que bajan
 *   por la pendiente (drenaje ramificado); volcán con cárcavas radiales; lomas con ruido de gradiente (sin bloques).
 * Texturas: 100 % procedurales en coordenadas de mundo (sin repetición), por capas y escalas: macro (humedad por
 *   drenaje y concavidad, orientación al sol, suelo desnudo frente a vegetación, derivas de flores, cursos secos,
 *   senderos, afloramientos), medio (matas y piedras puntuales, copas pintadas) y micro (grano, ondulitas de arena);
 *   roca estratificada en paredes, canchal al pie, nieve con línea irregular que se mete en las canaletas, playa y
 *   arena mojada, hielo, lava. El pasto «ondula» con el viento (bandas que viajan). Con `cobertura` (la usa bioma)
 *   pinta además arbolado y matorral lejanos con su color y distribución, y levanta un dosel (masa arbolada en
 *   relieve) donde ya no llegan los árboles 3D.
 * api: ANIMABLES oleaje, viento (ondas del agua; 1), nieblaBaja · alturaEn(x, z) → y exacta de la malla (lo que
 *   se ve) · normalEn(x, z) → Vector3 · pendienteEn(x, z) → grados · posar(objeto | api, {huella: [ancho, fondo],
 *   hundir = 0, inclinar = false}) → y (con huella usa la altura mínima bajo ella: nada flota) ·
 *   aplanar({centro: [x, z], radio | rect: [ancho, fondo], rumbo (°, rect), nivel (null = altura actual en el
 *   centro), borde (m de transición, def. 0,6 × radio o 25)}) → {nivel} (deja la zona plana y la reconstruye; se
 *   llama antes de posar) · zonaPlana(x, z) → 0…1 (1 = dentro de una zona aplanada) · colorEn(x, z) → THREE.Color del suelo (albedo,
 *   para fundir con él vegetación o el suelo de otras piezas) · nivelAgua (null si no hay) ·
 *   profundidadEn(x, z) · olaEn(x, z, t) → y del agua con su oleaje (null sin agua; la usan los barcos de `flota`) · direccion (° del oleaje) ·
 *   bordeVisible(camara) → {visible, puntos} · alCambiar(fn) (tras cada aplanar) ·
 *   radio · colores (THREE.Color de las capas) · partes {suelo, agua, dosel} ·
 *   cobertura({fn(x, z) → [arbolado 0…1, matorral 0…1], colores: {copa, copa2, mata}, celda: [m entre árboles,
 *   radio de copa], celdaMata: [m, radio], desde: [x, z], pintar: [r0, r1] (m desde «desde» donde empiezan a
 *   pintarse copas y matas: antes están los 3D), dosel: alto en m (0 = sin dosel), flores ("#hex", deriva de
 *   flores), ondas (0…1: pasto que ondula)}) — la usa bioma; recalcula al aplanar ·
 *   PARA EL ENTORNO (niebla, horizonte, fondo): colorLejano() → THREE.Color medio del suelo a 0,5–0,9 × radio ·
 *   alturaMax (m, máximo del relieve) · alturaMaxEn(r0, r1) → m (máximo en ese anillo) · extension (= radio).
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
    "resolucion": {"defecto": 512, "tipo": "numero"},
    "focos": {"defecto": null, "tipo": "lista [[x, z]]", "doc": "puntos extra donde la malla se densifica (además del origen): donde va la cámara"},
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
  // ruido de gradiente con derivadas analíticas (sin el aspecto de bloques del ruido de valor): GN = [v, dv/dx, dv/dz]
  const GN = [0, 0, 0];
  function gn(x, z, s) {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10), uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
    const dux = 30 * fx * fx * (fx * (fx - 2) + 1), duz = 30 * fz * fz * (fz * (fz - 2) + 1);
    const a0 = h2(ix, iz, s) * 6.2832, a1 = h2(ix + 1, iz, s) * 6.2832, a2 = h2(ix, iz + 1, s) * 6.2832, a3 = h2(ix + 1, iz + 1, s) * 6.2832;
    const gax = Math.cos(a0), gaz = Math.sin(a0), gbx = Math.cos(a1), gbz = Math.sin(a1), gcx = Math.cos(a2), gcz = Math.sin(a2), gdx = Math.cos(a3), gdz = Math.sin(a3);
    const va = gax * fx + gaz * fz, vb = gbx * (fx - 1) + gbz * fz, vc = gcx * fx + gcz * (fz - 1), vd = gdx * (fx - 1) + gdz * (fz - 1);
    const k = va - vb - vc + vd;
    GN[0] = va + ux * (vb - va) + uz * (vc - va) + ux * uz * k;
    GN[1] = gax + ux * (gbx - gax) + uz * (gcx - gax) + ux * uz * (gax - gbx - gcx + gdx) + dux * (vb - va + uz * k);
    GN[2] = gaz + ux * (gbz - gaz) + uz * (gcz - gaz) + ux * uz * (gaz - gbz - gcz + gdz) + duz * (vc - va + ux * k);
    return GN;
  }
  // fbm de gradiente suave (lomas): -1…1 aprox.
  function gfbm(x, z, s, oct) {
    let a = 0.5, f = 1, sum = 0, n = 0;
    for (let i = 0; i < oct; i++) {
      const c = Math.cos(0.6 * i + 0.3), si = Math.sin(0.6 * i + 0.3);
      sum += a * gn((x * c - z * si) * f + i * 3.7, (x * si + z * c) * f - i * 5.3, s + 11 * i)[0] * 1.6;
      n += a; a *= 0.5; f *= 2.02;
    }
    return sum / n;
  }
  // macizo montañoso: crestas (multifractal con caballones) sobre dominio deformado, detalle concentrado en las aristas;
  // devuelve 0…~1 y deja en MG el gradiente aproximado (por metro, en unidades de la salida) para orientar la erosión
  const MG = [0, 0], RIDK = 1.0, RIDW = 0.7, RIDG = 0.3;
  function macizo(x, z, esc, s) {
    let px = x / esc, pz = z / esc;
    px += 0.3 * fbm(px * 0.55 + 3.1, pz * 0.55 - 1.7, s + 41, 3); pz += 0.3 * fbm(px * 0.55 - 4.3, pz * 0.55 + 2.2, s + 43, 3);
    let a = 1, f = 1, sum = 0, n = 0, w = 1, gx = 0, gz = 0;
    for (let i = 0; i < 6; i++) {
      const c = Math.cos(0.9 * i), si = Math.sin(0.9 * i);
      const qx = (px * c - pz * si) * f + i * 1.31, qz = (px * si + pz * c) * f - i * 2.17;
      gn(qx, qz, s + 200 + i * 17);
      const an = Math.sqrt(GN[0] * GN[0] + 0.004), r = Math.max(0, 1 - an * RIDK), v = r * r;      // arista apenas redondeada
      const kk = -2 * r * RIDK * (GN[0] / an) * f * a * w;      // derivada de la cresta respecto de q
      const dqx = GN[1] * c + GN[2] * si, dqz = -GN[1] * si + GN[2] * c;
      if (i < 3) { gx += kk * dqx; gz += kk * dqz; }        // dirección de la ladera: solo las formas grandes
      sum += a * v * w; n += a;
      w = clamp(v * RIDW, 0.1, 1);                                   // el detalle fino vive en las crestas
      a *= i < 2 ? 0.5 : RIDG; f *= 2.07;
    }
    MG[0] = gx / n / esc; MG[1] = gz / n / esc;
    return sum / n;
  }
  // surcos de erosión: ondas cuya fase corre a lo largo de la pendiente (canales que bajan, ramificados por octavas);
  // gx, gz = gradiente de la base; sep = separación de los surcos mayores (m). Devuelve −1…1 (−1 = fondo del surco)
  function surcos(x, z, gx, gz, sep, s) {
    const sl = Math.hypot(gx, gz);
    if (sl < 1e-6) return 0;
    let dx = -gz / sl, dz = gx / sl;                     // perpendicular al gradiente
    let sum = 0, tot = 0, a = 1, f = 1 / sep;
    for (let o = 0; o < 2; o++) {
      const px = x * f, pz = z * f, ix = Math.floor(px), iz = Math.floor(pz), fx = px - ix, fz = pz - iz;
      let va = 0, vd = 0, wt = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const cx = i + 0.5 + (h2(ix + i, iz + j, s + o * 7) - 0.5) * 0.9, cz = j + 0.5 + (h2(ix + i, iz + j, s + o * 7 + 3) - 0.5) * 0.9;
        const qx = fx - cx, qz = fz - cz, u = Math.max(0, 1 - (qx * qx + qz * qz) * 0.6), w = u * u * u + 1e-6;
        const m = (qx * dx + qz * dz) * 6.2832;
        va += Math.cos(m) * w; vd += Math.sin(m) * w; wt += w;
      }
      sum += a * va / wt; tot += a;
      // ramificación: la octava siguiente gira un poco según la fase de esta
      const giro = 0.35 * vd / wt, cg = Math.cos(giro), sg = Math.sin(giro);
      const ndx = dx * cg - dz * sg; dz = dx * sg + dz * cg; dx = ndx;
      a *= 0.45; f *= 2.3;
    }
    return sum / tot;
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
        return a * (gfbm(xs / 230, zs / 230, semilla, 4) + 0.22 * gfbm(xs / 60, zs / 60, semilla + 1, 3)) + fino * 2;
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
          // macizo con crestas y aristas + surcos de erosión en las laderas + pie de monte ondulado
          const amp = 12 + 290 * suave(45, 330, r);
          const m = clamp((macizo(xs, zs, 900, semilla) - 0.2) / 0.55, 0, 1.4), gxm = MG[0] / 0.55, gzm = MG[1] / 0.55;
          hgt = amp * Math.pow(m, 1.3);
          const pend = amp * 1.3 * Math.pow(Math.max(m, 1e-3), 0.3) * Math.hypot(gxm, gzm) / ESC;
          const fe = suave(0.15, 0.7, pend);
          if (fe > 0) hgt += amp * 0.05 * surcos(x, z, gxm, gzm, 60 * ESC, semilla + 77) * fe * (0.35 + 0.65 * Math.min(1, m));
          hgt += (16 * gfbm(xs / 150, zs / 150, semilla + 1, 4) + 4 * gfbm(xs / 40, zs / 40, semilla + 2, 3)) * suave(20, 120, r);
          hgt += 2.5 * gfbm(xs / 40, zs / 40, semilla + 2, 3);
        } else {
          hgt = 10 * gfbm(xs / 160, zs / 160, semilla, 4) + 22 * suave(60, 400, r) * ridged(xs / 260, zs / 260, 5, semilla + 3);
          const dv = Math.hypot(x - VOLCAN[0], z - VOLCAN[1]);
          const cono = 260 * Math.pow(clamp(1 - dv / 620, 0, 1), 1.7), crater = 70 * suave(110, 30, dv);
          // cárcavas radiales en el cono (la pendiente es radial: los surcos bajan del cráter)
          const carc = dv > 1 ? surcos(x, z, (x - VOLCAN[0]) / dv, (z - VOLCAN[1]) / dv, 34, semilla + 9) * 7 * suave(70, 200, dv) * suave(640, 380, dv) : 0;
          hgt += cono - crater + carc + 6 * gfbm(x / 40, z / 40, semilla + 5, 3) * suave(600, 100, dv);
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
  function api_zonaPlana(x, z) { let w = 0; for (const zn of zonas) w = Math.max(w, pesoZona(zn, x, z)); return w; }

  // ------------------------------------------------------------------ malla: rejilla rectilínea densa en el origen y en los focos
  // celda(x) = min(a0 + k·|x − c|) sobre los centros c de cada eje, con tope; k se ajusta para que quepan N celdas
  const N = Math.max(64, Math.min(1024, op.resolucion | 0 || 512));
  const FOCOS = [[0, 0]].concat((op.focos || []).filter((f) => f && Math.hypot(f[0], f[1]) > 40 && Math.abs(f[0]) < R * 0.9 && Math.abs(f[1]) < R * 0.9));
  function eje(centros) {
    const A0 = 0.3, SMAX = 2 * R / N * 1.8, M = 8000, dxs = 2 * R / M;
    const tam = (x, k) => { let d = 1e9; for (const c of centros) d = Math.min(d, Math.abs(x - c)); return Math.min(SMAX, A0 + k * d); };
    const cuenta = (k) => { let s = 0; for (let m = 0; m < M; m++) s += dxs / tam(-R + (m + 0.5) * dxs, k); return s; };
    let lo = 1e-5, hi = 2;
    for (let it = 0; it < 40; it++) { const k = Math.sqrt(lo * hi); if (cuenta(k) > N) lo = k; else hi = k; }
    const k = hi, F = new Float64Array(M + 1);
    for (let m = 0; m < M; m++) F[m + 1] = F[m] + dxs / tam(-R + (m + 0.5) * dxs, k);
    const e = new Float64Array(N + 1), tot = F[M];
    for (let i = 0, m = 0; i <= N; i++) {
      const objetivo = i / N * tot;
      while (m < M - 1 && F[m + 1] < objetivo) m++;
      e[i] = -R + (m + (objetivo - F[m]) / Math.max(1e-12, F[m + 1] - F[m])) * dxs;
    }
    e[0] = -R; e[N] = R;
    return e;
  }
  const gx = eje([...new Set(FOCOS.map((f) => f[0]))]), gz = eje([...new Set(FOCOS.map((f) => f[1]))]);
  const NV1 = N + 1, NT = NV1 * NV1;
  const HB = new Float32Array(NT), H = new Float32Array(NT);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) HB[j * NV1 + i] = alturaBase(gx[i], gz[j]);
  const pos = new Float32Array(NT * 3), idx = new Uint32Array(N * N * 6);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * NV1 + i, b = a + 1, c = a + NV1, d = c + 1;
    idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d;     // diagonal b–c
  }
  // atributo por vértice: drenaje (0…1, cursos de agua y vaguadas), concavidad (−1 loma … 1 hondonada), arbolado, matorral
  const aSuelo = new Float32Array(NT * 4), acc = new Float32Array(NT), orden = new Uint32Array(NT);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSuelo", new THREE.BufferAttribute(aSuelo, 4));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const COB = { fn: null, dosel: 0, desde: [0, 0], pintar: [1e9, 1e9] };
  let geoDosel = null, posDosel = null;
  const espX = (i) => (gx[Math.min(N, i + 1)] - gx[Math.max(0, i - 1)]) / (i > 0 && i < N ? 2 : 1);
  const espZ = (j) => (gz[Math.min(N, j + 1)] - gz[Math.max(0, j - 1)]) / (j > 0 && j < N ? 2 : 1);
  function drenaje() {
    // flujo acumulado D8: cada vértice pasa su área (y la recibida) al vecino más empinado cuesta abajo
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const q = j * NV1 + i; acc[q] = espX(i) * espZ(j); orden[q] = q; }
    orden.sort((a, b) => H[b] - H[a]);
    for (let n = 0; n < NT; n++) {
      const q = orden[n], i = q % NV1, j = (q - i) / NV1;
      let mejor = -1, pm = 0.004;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii > N || jj > N) continue;
        const r = jj * NV1 + ii, dd = Math.hypot(gx[ii] - gx[i], gz[jj] - gz[j]), p = (H[q] - H[r]) / dd;
        if (p > pm) { pm = p; mejor = r; }
      }
      if (mejor >= 0) acc[mejor] += acc[q];
    }
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const q = j * NV1 + i, ar = espX(i) * espZ(j);
      const l = Math.log10(Math.max(1, acc[q]));
      let f = suave(3.3, 5.0, l) * suave(0.5, 1.2, Math.log10(acc[q] / ar));
      if (zonas.length) f *= 1 - api_zonaPlana(gx[i], gz[j]);
      // concavidad: media de los 4 vecinos menos el punto, en m por m de separación
      const il = Math.max(0, i - 1), ir = Math.min(N, i + 1), jl = Math.max(0, j - 1), jr = Math.min(N, j + 1);
      const med = 0.25 * (H[j * NV1 + il] + H[j * NV1 + ir] + H[jl * NV1 + i] + H[jr * NV1 + i]);
      const c = clamp((med - H[q]) / Math.max(0.5, 0.5 * (espX(i) + espZ(j))) * 4, -1, 1);
      aSuelo[q * 4] = f; aSuelo[q * 4 + 1] = c;
    }
  }
  function cubrir() {
    // cobertura (arbolado, matorral) por vértice: la decide quien siembra la vegetación (bioma)
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const q = j * NV1 + i;
      let a = 0, b = 0;
      if (COB.fn) {
        const dx = (H[j * NV1 + Math.min(N, i + 1)] - H[j * NV1 + Math.max(0, i - 1)]) / (gx[Math.min(N, i + 1)] - gx[Math.max(0, i - 1)]);
        const dz = (H[Math.min(N, j + 1) * NV1 + i] - H[Math.max(0, j - 1) * NV1 + i]) / (gz[Math.min(N, j + 1)] - gz[Math.max(0, j - 1)]);
        const h = H[q], r = COB.fn(gx[i], gz[j], { h, pend: Math.atan(Math.hypot(dx, dz)) / G, prof: NIVEL == null ? 0 : Math.max(0, NIVEL - h), flujo: aSuelo[q * 4] });
        if (r) { a = clamp(r[0] || 0, 0, 1); b = clamp(r[1] || 0, 0, 1); }
      }
      aSuelo[q * 4 + 2] = a; aSuelo[q * 4 + 3] = b;
    }
    geo.attributes.aSuelo.needsUpdate = true;
    if (geoDosel) rellenarDosel();
  }
  function rellenar() {
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const q = j * NV1 + i, x = gx[i], z = gz[j];
      const h = zonas.length ? aplicarZonas(HB[q], x, z) : HB[q];
      H[q] = h; pos[q * 3] = x; pos[q * 3 + 1] = h; pos[q * 3 + 2] = z;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    geo.boundingBox = new THREE.Box3(new THREE.Vector3(-20, -1, -20), new THREE.Vector3(20, 4, 20));   // zona de rodaje (hoja)
    drenaje();
    cubrir();
  }
  // dosel: la masa arbolada lejana en relieve (malla gemela del suelo levantada donde hay arbolado y ya no hay árboles 3D)
  function rellenarDosel() {
    const [fx0, fz0] = COB.desde, [r0, r1] = COB.pintar;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const q = j * NV1 + i, x = gx[i], z = gz[j], a = aSuelo[q * 4 + 2];
      const fd = suave(r0, r1, Math.hypot(x - fx0, z - fz0)) * (1 - suave(R * 0.78, R * 0.9, Math.max(Math.abs(x), Math.abs(z))));   // sin dosel junto al borde
      const n = 0.5 + 0.5 * fbm(x / 70, z / 70, semilla + 501, 3);
      const alto = COB.dosel * suave(0.3, 0.75, a) * fd * (0.75 + 0.5 * n);
      posDosel[q * 3] = x; posDosel[q * 3 + 1] = H[q] + alto; posDosel[q * 3 + 2] = z;
      geoDosel.attributes.aAlto.array[q] = alto;
    }
    geoDosel.attributes.position.needsUpdate = true; geoDosel.attributes.aAlto.needsUpdate = true;
    geoDosel.computeVertexNormals(); geoDosel.computeBoundingSphere();
    geoDosel.boundingBox = new THREE.Box3(new THREE.Vector3(-20, -1, -20), new THREE.Vector3(20, 4, 20));
  }
  function celdaE(e, x) {                 // índice i con e[i] <= x < e[i+1]
    if (x <= e[0]) return 0; if (x >= e[N]) return N - 1;
    let lo = 0, hi = N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (e[m] <= x) lo = m; else hi = m; }
    return lo;
  }
  function alturaEn(x, z) {
    if (Math.abs(x) >= R * 0.999 || Math.abs(z) >= R * 0.999) return alturaAnalitica(x, z);
    const i = celdaE(gx, x), j = celdaE(gz, z), fx = (x - gx[i]) / (gx[i + 1] - gx[i]), fz = (z - gz[j]) / (gz[j + 1] - gz[j]);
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
  // capas nuevas por aspecto: tierra (suelo desnudo), seco (vegetación agostada); cubre (fracción vegetal media),
  // afl (afloramientos), senda (senderos de animales), canchal, cauce (+ cursos secos claros, − vaguadas verdes), grano
  const ASP2 = {
    arena:     { tierra: "#c89a62", seco: "#d6b682", cubre: 0.15, afl: 0.08, senda: 0.0, canchal: 0.4, cauce: 0.5, flor: "#d9c38a" },
    pradera:   { tierra: "#7a6446", seco: "#b6a65e", cubre: 0.94, afl: 0.06, senda: 0.55, canchal: 0.3, cauce: -0.45, flor: "#e7c94a" },
    bosque:    { tierra: "#5b4632", seco: "#8c7c48", cubre: 0.85, afl: 0.1, senda: 0.35, canchal: 0.4, cauce: -0.4, flor: "#d8d07a" },
    selva:     { tierra: "#4d3b28", seco: "#6f7038", cubre: 0.95, afl: 0.05, senda: 0.2, canchal: 0.3, cauce: -0.4, flor: "#c86a8a" },
    montana:   { tierra: "#6c5e4c", seco: "#a49a62", cubre: 0.8, afl: 0.35, senda: 0.3, canchal: 1, cauce: -0.35, flor: "#c98fd0" },
    tundra:    { tierra: "#8a8b70", seco: "#b8b39a", cubre: 0.35, afl: 0.3, senda: 0.1, canchal: 0.6, cauce: 0.2, flor: "#d8d0e8" },
    costa:     { tierra: "#bfa97c", seco: "#b9ae6c", cubre: 0.8, afl: 0.15, senda: 0.4, canchal: 0.3, cauce: -0.35, flor: "#f0e08a" },
    volcanico: { tierra: "#3a3330", seco: "#6a6350", cubre: 0.06, afl: 0.5, senda: 0.0, canchal: 0.8, cauce: 0.3, flor: "#8a8a6a" },
    pantano:   { tierra: "#3d3424", seco: "#6e6b3c", cubre: 0.88, afl: 0.02, senda: 0.15, canchal: 0.2, cauce: -0.5, flor: "#e0d8a0" },
  }[nomAsp];
  for (const n of ["tierra", "seco", "flor"]) {
    const c = K.color(op.colores && op.colores[n] != null ? op.colores[n] : ASP2[n]);
    if (nocturno) { const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; c.lerp(new THREE.Color(l, l, l * 1.02), 0.3).multiplyScalar(0.8); }
    cols[n] = c;
  }
  // tierra y seco siguen al color base que pase quien usa la pieza (estaciones de bioma): conservan su relación
  if (op.colores && op.colores.base != null && !(op.colores.seco != null)) cols.seco.lerp(cols.base2.clone().lerp(cols.base, 0.3), 0.55);
  cols.copa = cols.base.clone().multiplyScalar(0.62); cols.copa2 = cols.base2.clone().multiplyScalar(0.7); cols.mata = cols.base.clone().multiplyScalar(0.7);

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
      float hf = uNB.x * (1.0 - exp(-dd / uNB.y)) * exp(-max(vMundo.y - uNB.z, 0.0) / uNB.w) * (1.0 - smoothstep(250.0, 700.0, dd)) * exp(-max(cameraPosition.y - uNB.z - 4.0, 0.0) / 45.0);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, clamp(hf, 0.0, 0.92)); }
    #endif`;
  const NIEBLA_B = { uNB: { value: new THREE.Vector4(0, 60, 0, 3) } };
  const U = Object.assign({
    uBase: { value: cols.base }, uBase2: { value: cols.base2 }, uPlaya: { value: cols.playa }, uRoca: { value: cols.roca },
    uAlto: { value: cols.alto }, uNieve: { value: cols.nieve }, uMancha: { value: cols.mancha }, uHielo: { value: cols.hielo }, uLava: { value: cols.lava },
    uTierra: { value: cols.tierra }, uSeco: { value: cols.seco }, uFlor: { value: cols.flor }, uCopa: { value: cols.copa }, uCopa2: { value: cols.copa2 }, uMata: { value: cols.mata },
    uP1: { value: new THREE.Vector4(A.roca[0], A.roca[1], A.alto[0], A.alto[1]) },
    uP2: { value: new THREE.Vector4(lineaNieve, 14, 0.42, A.estratos || (nomAsp === "montana" ? 0.7 : 0.3)) },
    uP3: { value: new THREE.Vector4((A.playa || [0, 0])[0], (A.playa || [0, 1])[1], NIVEL == null ? -1e4 : NIVEL, A.humedo || 0) },
    uP4: { value: new THREE.Vector4(A.mancha || 0, 38, A.lava ? (op.lava == null ? 1 : op.lava) : 0, A.ondas || 0) },
    uP5: { value: new THREE.Vector4(A.vetas || 0, A.hielo || 0, DIR, 0) },
    uP6: { value: new THREE.Vector4(ASP2.cubre, ASP2.afl, ASP2.senda, ASP2.canchal) },
    uP7: { value: new THREE.Vector4(8, 3.5, 1e9, 1e9) },        // celda entre árboles, radio de copa, pintar desde r0 → r1
    uP8: { value: new THREE.Vector4(5, 0.9, 0, 0) },            // celda entre matas, radio de mata, ondas del pasto, flores
    uP9: { value: new THREE.Vector4(0, 0, 0.6, 0.8) },          // centro de «pintar» (x, z), dirección horizontal hacia el sol
    uP10: { value: new THREE.Vector4(ASP2.cauce, 0.35, 0, 0) }, // cauces (+ secos claros, − verdes), viento
    uT: { value: 0 },
  }, NIEBLA_B);
  const GLSL_COPAS = `
    // copas (o matas) pintadas en el suelo: celdas de lado cs con una copa de radio ~rc si el azar < dens; devuelve
    // (máscara de copa, luz del lado del sol, sombra arrojada sobre el suelo, tono)
    vec4 bCopas(vec2 q, float cs, float rc, float dens, vec2 sd, float sem){
      vec2 g = q / cs, ip = floor(g), fp = g - ip;
      float mk = 0.0, lit = 0.5, sh = 0.0, tono = 0.5;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 o = vec2(float(i), float(j)), cel = ip + o;
        float h1 = bh2(cel + sem), h2 = bh2(cel * 1.37 + sem + 3.1), h3 = bh2(cel * 2.11 + sem + 7.7);
        if (h1 > dens) continue;
        vec2 d = (fp - o - 0.2 - 0.6 * vec2(h2, h3)) * cs;
        float r = rc * (0.75 + 0.5 * h3);
        float borde = (bvn(q / rc * 1.7 + h2 * 9.0) - 0.5) * r * 0.45;
        float m = 1.0 - smoothstep(r * 0.8, r, length(d) + borde);
        sh = max(sh, 1.0 - smoothstep(r * 0.55, r * 1.1, length(d + sd * r * 0.95) + borde));
        if (m > mk) { mk = m; lit = clamp(0.5 + 0.5 * dot(d / r, sd), 0.0, 1.0); tono = h2; }
      }
      return vec4(mk, lit, sh, tono);
    }`;
  const matSuelo = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.93, metalness: 0, flatShading: !!T.plano, dithering: true });
  matSuelo.envMapIntensity = 0.35;
  matSuelo.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMundo; varying vec3 vNormW; attribute vec4 aSuelo; varying vec4 vSuelo;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz; vNormW = normalize(mat3(modelMatrix) * objectNormal); vSuelo = aSuelo;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vMundo; varying vec3 vNormW; varying vec4 vSuelo;
        uniform vec3 uBase, uBase2, uPlaya, uRoca, uAlto, uNieve, uMancha, uHielo, uLava, uTierra, uSeco, uFlor, uCopa, uCopa2, uMata;
        uniform vec4 uP1, uP2, uP3, uP4, uP5, uP6, uP7, uP8, uP9, uP10, uNB; uniform float uT;
        float gH = 0.0, gRug = 0.93, gLava = 0.0;
        ${GLSL}
        ${GLSL_COPAS}
        vec3 bPerturb(vec3 sp, vec3 sn, vec2 dh, float fd){ vec3 sx = dFdx(sp), sy = dFdy(sp); vec3 r1 = cross(sy, sn), r2 = cross(sn, sx);
          float det = dot(sx, r1) * fd; vec3 g = sign(det) * (dh.x * r1 + dh.y * r2); return normalize(abs(det) * sn - g); }`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        { vec3 p = vMundo; vec3 nW = normalize(vNormW);
          float pend = 1.0 - clamp(nW.y, 0.0, 1.0);
          float fw = length(fwidth(p.xz));
          float flujo = vSuelo.x, conc = vSuelo.y, arb = vSuelo.z, mat = vSuelo.w;
          float m1 = bfbm(p.xz / 9.0), m2 = bfbm(p.xz / 61.0 + 17.0), m3 = bfbm(p.xz / 2.3 + 41.0), m4 = bfbm(p.xz / 233.0 + 5.0);
          vec2 sd = uP9.zw, dv = vec2(sin(uP5.z), cos(uP5.z));
          // MACRO: humedad (drenaje, hondonadas, ruido grande; laderas al sol más secas) → vegetación verde o agostada
          float hum = clamp(0.58 + (m4 - 0.5) * 1.1 + (m2 - 0.5) * 0.5 + flujo * 0.55 + conc * 0.25 - pend * 0.5 - dot(nW.xz, sd) * 0.35, 0.0, 1.0);
          vec3 veg = mix(uSeco, mix(uBase, uBase2, smoothstep(0.3, 0.75, m2)), smoothstep(0.08, 0.62, hum)) * (0.86 + 0.28 * m1);
          // cobertura vegetal frente a suelo desnudo (árido, empinado)
          float cv = clamp(uP6.x + (hum - 0.5) * 0.5 - smoothstep(0.35, 0.7, pend) * 0.6 + (m1 - 0.5) * 0.35, 0.0, 1.0);
          vec3 c = mix(uTierra * (0.86 + 0.26 * m1), veg, cv);
          // derivas de flores, cauces (secos y claros o vaguadas verdes), hojarasca bajo el arbolado
          float fl = uP8.w * smoothstep(0.56, 0.7, bfbm(p.xz / 45.0 + vec2(m4 * 4.0, m2 * 3.0))) * cv * (1.0 - arb);
          c = mix(c, uFlor * (0.9 + 0.2 * m3), fl * 0.3);
          c = mix(c, uP10.x > 0.0 ? mix(uTierra, uPlaya, 0.5) * 1.12 : uBase * 0.72, flujo * abs(uP10.x));
          c = mix(c, uMancha * (0.8 + 0.3 * m1), arb * 0.45 * uP4.x);
          // MICRO: grano
          c *= 1.0 + (m3 - 0.5) * 0.16 * (1.0 - smoothstep(0.08, 0.6, fw));
          // vetas de pasto (alargadas, a favor del viento)
          float vet = bvn(vec2(dot(p.xz, dv) * 0.5, dot(p.xz, vec2(dv.y, -dv.x)) * 1.3));
          c *= 1.0 + uP5.x * (vet - 0.5) * 0.12 * (1.0 - smoothstep(0.05, 0.3, fw));
          // sotavento (cara de avalancha de las dunas): más oscura y cálida; barlovento algo más clara
          float sota = dot(nW.xz, dv);
          c *= 1.0 + uP4.w * (0.1 * smoothstep(-0.05, -0.3, sota) - 0.16 * smoothstep(0.08, 0.4, sota)) * (1.0 - smoothstep(0.45, 0.6, pend));
          c *= 1.0 - uP4.w * 0.08 * smoothstep(0.0, 1.0, 1.0 - clamp(p.y / 14.0, 0.0, 1.0));
          // senderos de animales: isolíneas finas de ruido deformado, solo en lo llano y abierto
          float sq = bfbm(p.xz / 38.0 + vec2(m4 * 5.0, m2 * 2.0) + 71.0);
          float sen = (1.0 - smoothstep(0.005, 0.012, abs(sq - 0.5))) * uP6.z * (1.0 - smoothstep(0.12, 0.3, pend)) * (1.0 - arb) * (1.0 - smoothstep(0.8, 3.0, fw));
          c = mix(c, uTierra * (1.02 + 0.15 * m3), sen * 0.7);
          // MEDIO: matas y piedras sueltas (puntos con sombra) donde el suelo es abierto
          if (fw < 0.5) {
            vec4 t = bCopas(p.xz, 3.3, 0.32, 0.12 + 0.1 * cv, sd, 13.0);
            vec3 tc = mix(mix(c, uRoca, 0.35) * 0.85, veg * 0.75, step(0.45, cv));
            float kt = 1.0 - smoothstep(0.12, 0.5, fw);
            c = mix(c * (1.0 - 0.18 * t.z * kt), tc * (0.8 + 0.3 * t.y), t.x * 0.4 * kt * (1.0 - arb));
          }
          // ondas del viento sobre el pasto (bandas claras y oscuras que viajan)
          float on = uP8.z * cv * (1.0 - arb) * (1.0 - smoothstep(0.3, 0.6, pend));
          if (on > 0.0) { float s = bfbm(vec2(dot(p.xz, dv) * 0.022 - uT * 0.3 * (0.4 + uP10.y), dot(p.xz, vec2(dv.y, -dv.x)) * 0.007)); c *= 1.0 + on * (s - 0.5) * 0.55; }
          // ARBOLADO y MATORRAL lejanos: copas pintadas con su sombra (donde ya no hay vegetación 3D); de lejos, su media
          float dPint = length(p.xz - uP9.xy);
          float fpA = smoothstep(uP7.z, uP7.w, dPint);
          if (arb > 0.01 && fpA > 0.0) {
            float kd = 1.0 - smoothstep(0.2, 0.6, fw / uP7.x);
            float pA = clamp(arb * uP7.x * uP7.x / (3.1416 * uP7.y * uP7.y), 0.0, 1.0);
            vec4 cp = kd > 0.0 ? bCopas(p.xz, uP7.x, uP7.y, pA, sd, 3.0) : vec4(0.0);
            vec3 cc = mix(uCopa, uCopa2, cp.w) * (0.6 + 0.6 * cp.y) * (0.9 + 0.2 * m1);
            vec3 det = mix(c * (1.0 - 0.5 * cp.z), cc, cp.x);
            vec3 agg = mix(c * (1.0 - 0.35 * min(1.0, arb * 1.4)), mix(uCopa, uCopa2, smoothstep(0.3, 0.8, m2)) * 0.85, min(1.0, arb));
            c = mix(c, mix(agg, det, kd), fpA);
            gH += cp.x * uP7.y * 0.3 * kd * fpA;
          }
          float fpM = smoothstep(uP7.z * 0.6, uP7.w * 0.6, dPint);
          if (mat > 0.01 && fpM > 0.0) {
            float kd = 1.0 - smoothstep(0.2, 0.6, fw / uP8.x);
            float pM = clamp(mat * uP8.x * uP8.x / (3.1416 * uP8.y * uP8.y), 0.0, 1.0);
            vec4 cp = kd > 0.0 ? bCopas(p.xz, uP8.x, uP8.y, pM, sd, 5.0) : vec4(0.0);
            vec3 det = mix(c * (1.0 - 0.45 * cp.z), uMata * (0.6 + 0.6 * cp.y) * (0.85 + 0.3 * cp.w), cp.x);
            vec3 agg = mix(c, uMata * 0.85, min(1.0, mat) * 0.85);
            c = mix(c, mix(agg, det, kd), fpM);
          }
          // orilla: playa y arena mojada sobre el nivel del agua
          float hb = p.y - uP3.z;
          float playa = uP3.y > 0.0 ? 1.0 - smoothstep(uP3.x, uP3.x + uP3.y, hb + (m1 - 0.5) * 0.8) : 0.0;
          c = mix(c, uPlaya * (0.92 + 0.12 * m3), playa);
          float moj = uP3.w * (1.0 - smoothstep(0.05, 0.55, hb + (m3 - 0.5) * 0.15));
          c = mix(c, c * vec3(0.62, 0.6, 0.58), moj); gRug = mix(gRug, 0.42, moj);
          // altura: pedregal / pasto alpino
          c = mix(c, uAlto * (0.9 + 0.2 * m1), smoothstep(uP1.z, uP1.w, p.y + (m2 - 0.5) * 40.0));
          // ROCA en pendiente: estratos inclinados y deformados, capas ocres, chorreones oscuros; canchal al pie
          float rn = bfbm3(p * 0.32), rn2 = bvn3(p * 1.7), rg = bfbm3(p * 0.045 + 3.0);
          float roca = smoothstep(uP1.x, uP1.y, pend + (rn - 0.5) * 0.22 + (rg - 0.5) * 0.25 - conc * 0.1);
          float est = p.y * 0.55 + (rg - 0.5) * 9.0 + dot(p.xz, vec2(0.04, 0.025));
          float banda = sin(est * 3.1) * 0.5 + 0.5, banda2 = sin(est * 0.73 + 1.3) * 0.5 + 0.5;
          vec3 cr = uRoca * (0.7 + 0.42 * rn + 0.12 * rn2);
          cr *= 1.0 + uP2.w * (0.22 * (banda - 0.5) + 0.2 * (banda2 - 0.5));
          cr = mix(cr, cr * vec3(1.1, 0.97, 0.86), uP2.w * smoothstep(0.62, 0.92, banda2));
          cr *= 1.0 - 0.28 * smoothstep(0.55, 0.85, bvn(vec2((p.x + p.z) * 0.45, p.y * 0.05)));
          float canch = uP6.w * smoothstep(0.18, 0.3, pend) * (1.0 - roca) * smoothstep(-0.1, 0.3, conc + (m1 - 0.5) * 0.5) * (1.0 - cv * 0.5);
          c = mix(c, mix(uRoca * 1.1, uTierra, 0.25) * (0.72 + 0.55 * m3), canch * 0.8);
          c = mix(c, cr, roca);
          float af = smoothstep(0.7, 0.8, bfbm(p.xz / 24.0 + 31.0) - conc * 0.25 + (m1 - 0.5) * 0.2) * uP6.y * (1.0 - arb) * (1.0 - roca);
          c = mix(c, mix(cr, c, 0.35) * (0.9 + 0.2 * m3), af * 0.8);
          // NIEVE sobre una línea irregular; se mete más abajo por canaletas y hondonadas; no cuaja en lo muy empinado
          float ny = smoothstep(uP2.x - uP2.y, uP2.x + uP2.y, p.y + (m2 - 0.5) * uP2.y * 2.5 + conc * 14.0 + flujo * 18.0);
          float nieve = ny * (1.0 - smoothstep(uP2.z, uP2.z + 0.18, pend - conc * 0.12 + (rn - 0.5) * 0.2));
          c = mix(c, uNieve * (0.94 + 0.08 * m3), nieve); gRug = mix(gRug, 0.72, nieve);
          // hielo en los llanos helados
          float hielo = uP5.y * smoothstep(0.56, 0.6, bfbm(p.xz / 38.0 + 3.0)) * (1.0 - smoothstep(0.02, 0.07, pend));
          c = mix(c, uHielo * (0.9 + 0.15 * m1), hielo); gRug = mix(gRug, 0.16, hielo);
          // lava: grietas finas en coladas (manchas grandes) y canales en lo más bajo y llano
          float colada = smoothstep(0.58, 0.7, bfbm(p.xz / 90.0 + 9.0));
          float grieta = 1.0 - smoothstep(0.0, 0.012 + 0.01 * m1, abs(bvn(p.xz / 4.5 + 3.0) - 0.5));
          float canal = smoothstep(0.7, 0.74, bfbm(p.xz / 45.0 + 2.0)) * (1.0 - smoothstep(0.01, 0.04, pend)) * (1.0 - smoothstep(4.0, 14.0, p.y));
          float lv = uP4.z * (grieta * colada * (1.0 - roca) * 0.9 + canal);
          gLava = clamp(lv, 0.0, 1.0);
          c = mix(c, uRoca * 0.55, colada * 0.5 * uP4.z); c = mix(c, uRoca * 0.4, gLava);
          diffuseColor.rgb *= c;
          // relieve fino (bump): grano, ondulitas de arena, roca (estratos y formas de 20 m que rompen las facetas)
          float lejos = 1.0 - smoothstep(0.03, 0.35, fw);
          vec2 q = vec2(dot(p.xz, dv), dot(p.xz, vec2(dv.y, -dv.x)));
          float fq = fwidth(q.x);
          float o1 = 1.0 - smoothstep(0.05, 0.3, fq), o2 = 1.0 - smoothstep(0.22, 1.25, fq);
          float ond = sin(q.x * 9.5 + bfbm(p.xz * 0.6) * 7.0 + sin(q.y * 0.9) * 1.2);
          float ond2 = sin(q.x * 2.35 + bfbm(p.xz * 0.13 + 3.0) * 6.0 + sin(q.y * 0.23) * 1.6);
          float arena = uP4.w * (1.0 - roca) * (1.0 - nieve) * (1.0 - playa * 0.6);
          gH += (m3 - 0.5) * 0.03 * lejos + arena * (ond * 0.012 * o1 + ond2 * 0.028 * o2);
          gH += roca * ((rn - 0.5) * 0.25 + (rn2 - 0.5) * 0.04) * lejos;
          gH += (roca + af * 0.6) * ((rg - 0.5) * 3.5 * (1.0 - smoothstep(10.0, 40.0, fw)) + (banda - 0.5) * 0.3 * uP2.w * (1.0 - smoothstep(0.3, 1.5, fw)));
          gH += canch * (m3 - 0.5) * 0.12 * lejos;
          diffuseColor.rgb *= 1.0 + arena * (0.025 * ond * o1 + 0.045 * ond2 * o2); }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = gRug;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = bPerturb(-vViewPosition, normal, vec2(dFdx(gH), dFdy(gH)), faceDirection);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += uLava * gLava * (2.2 + 0.6 * sin(uT * 1.3 + vMundo.x * 0.2));")
      .replace("#include <fog_fragment>", "#include <fog_fragment>\n" + NB);
  };
  matSuelo.customProgramCacheKey = () => "terreno-suelo2";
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
    colores: cols, partes: { suelo, agua, dosel: null },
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
  const _cs = new THREE.Color(), _cm = new THREE.Color(), _ct = new THREE.Color();
  // atributo del suelo (0 drenaje, 1 concavidad, 2 arbolado, 3 matorral) interpolado en (x, z)
  function atribEn(x, z, k) {
    if (Math.abs(x) >= R * 0.999 || Math.abs(z) >= R * 0.999) return 0;
    const i = celdaE(gx, x), j = celdaE(gz, z), fx = (x - gx[i]) / (gx[i + 1] - gx[i]), fz = (z - gz[j]) / (gz[j + 1] - gz[j]);
    const q = j * NV1 + i;
    const a = aSuelo[q * 4 + k], b = aSuelo[(q + 1) * 4 + k], c = aSuelo[(q + NV1) * 4 + k], d = aSuelo[(q + NV1 + 1) * 4 + k];
    return (a + (b - a) * fx) * (1 - fz) + (c + (d - c) * fx) * fz;
  }
  api.atributoEn = atribEn;
  // color del suelo en (x, z): la capa de albedo del shader a escala macro (mismo ruido y mismas capas; sin grano, matas
  // sueltas, senderos ni relieve fino, y las copas lejanas por su media). THREE.Color nuevo. La vegetación 3D se funde con él.
  api.colorEn = function (x, z) {
    const y = alturaEn(x, z), n = normalEn(x, z), pend = 1 - clamp(n.y, 0, 1);
    const flujo = atribEn(x, z, 0), conc = atribEn(x, z, 1), arb = atribEn(x, z, 2), mat = atribEn(x, z, 3);
    const m1 = bfbm(x / 9, z / 9), m2 = bfbm(x / 61 + 17, z / 61 + 17), m3 = bfbm(x / 2.3 + 41, z / 2.3 + 41), m4 = bfbm(x / 233 + 5, z / 233 + 5);
    const P7 = U.uP7.value, P8 = U.uP8.value, P9 = U.uP9.value, P10 = U.uP10.value;
    const hum = clamp(0.58 + (m4 - 0.5) * 1.1 + (m2 - 0.5) * 0.5 + flujo * 0.55 + conc * 0.25 - pend * 0.5 - (n.x * P9.z + n.z * P9.w) * 0.35, 0, 1);
    const veg = cols.seco.clone().lerp(_cm.copy(cols.base).lerp(cols.base2, ss(0.3, 0.75, m2)), ss(0.08, 0.62, hum)).multiplyScalar(0.86 + 0.28 * m1);
    const cv = clamp(ASP2.cubre + (hum - 0.5) * 0.5 - ss(0.35, 0.7, pend) * 0.6 + (m1 - 0.5) * 0.35, 0, 1);
    const c = cols.tierra.clone().multiplyScalar(0.86 + 0.26 * m1).lerp(veg, cv);
    const fl = P8.w * ss(0.56, 0.7, bfbm(x / 45 + m4 * 4, z / 45 + m2 * 3)) * cv * (1 - arb);
    c.lerp(_cm.copy(cols.flor).multiplyScalar(0.9 + 0.2 * m3), fl * 0.3);
    if (P10.x) c.lerp(P10.x > 0 ? _cm.copy(cols.tierra).lerp(cols.playa, 0.5).multiplyScalar(1.12) : _cm.copy(cols.base).multiplyScalar(0.72), flujo * Math.abs(P10.x));
    c.lerp(_cm.copy(cols.mancha).multiplyScalar(0.8 + 0.3 * m1), arb * 0.45 * (A.mancha || 0));
    c.multiplyScalar(1 - (A.ondas || 0) * 0.08 * (1 - clamp(y / 14, 0, 1)));
    const dP = Math.hypot(x - P9.x, z - P9.y), fpA = ss(P7.z, P7.w, dP), fpM = ss(P7.z * 0.6, P7.w * 0.6, dP);
    if (arb > 0.01 && fpA > 0) {
      _ct.copy(c).multiplyScalar(1 - 0.35 * Math.min(1, arb * 1.4)).lerp(_cs.copy(cols.copa).lerp(cols.copa2, ss(0.3, 0.8, m2)).multiplyScalar(0.85), Math.min(1, arb));
      c.lerp(_ct, fpA);
    }
    if (mat > 0.01 && fpM > 0) { _ct.copy(c).lerp(_cs.copy(cols.mata).multiplyScalar(0.85), Math.min(1, mat) * 0.85); c.lerp(_ct, fpM); }
    if (NIVEL != null) {
      const hb = y - NIVEL;
      if (A.playa) c.lerp(_cm.copy(cols.playa).multiplyScalar(0.92 + 0.12 * m3), 1 - ss(A.playa[0], A.playa[0] + A.playa[1], hb + (m1 - 0.5) * 0.8));
      const moj = (A.humedo || 0) * (1 - ss(0.05, 0.55, hb + (m3 - 0.5) * 0.15));
      c.multiply(_cs.setRGB(1 - 0.38 * moj, 1 - 0.4 * moj, 1 - 0.42 * moj));
    }
    c.lerp(_cm.copy(cols.alto).multiplyScalar(0.9 + 0.2 * m1), ss(A.alto[0], A.alto[1], y + (m2 - 0.5) * 40));
    const roca = ss(A.roca[0], A.roca[1], pend - conc * 0.1);
    const canch = ASP2.canchal * ss(0.18, 0.3, pend) * (1 - roca) * ss(-0.1, 0.3, conc + (m1 - 0.5) * 0.5) * (1 - cv * 0.5);
    c.lerp(_cm.copy(cols.roca).multiplyScalar(1.1).lerp(cols.tierra, 0.25).multiplyScalar(0.97), canch * 0.8);
    c.lerp(_cm.copy(cols.roca).multiplyScalar(0.95), roca);
    const nv = ss(lineaNieve - 14, lineaNieve + 14, y + (m2 - 0.5) * 35 + conc * 14 + flujo * 18) * (1 - ss(0.42, 0.6, pend - conc * 0.12));
    c.lerp(_cm.copy(cols.nieve).multiplyScalar(0.98), nv);
    if (A.hielo) c.lerp(_cm.copy(cols.hielo), A.hielo * ss(0.56, 0.6, bfbm(x / 38 + 3, z / 38 + 3)) * (1 - ss(0.02, 0.07, pend)));
    if (A.lava) c.lerp(_cm.copy(cols.roca).multiplyScalar(0.55), ss(0.58, 0.7, bfbm(x / 90 + 9, z / 90 + 9)) * 0.5 * (op.lava == null ? 1 : op.lava));
    return c;
  };
  // ---- cobertura (bioma): arbolado y matorral por vértice → copas pintadas lejos y dosel en relieve
  let dosel = null;
  function crearDosel() {
    posDosel = new Float32Array(NT * 3);
    geoDosel = new THREE.BufferGeometry();
    geoDosel.setAttribute("position", new THREE.BufferAttribute(posDosel, 3));
    geoDosel.setAttribute("aAlto", new THREE.BufferAttribute(new Float32Array(NT), 1));
    geoDosel.setIndex(geo.index);
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, dithering: true });
    m.envMapIntensity = 0.3;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aAlto; varying float vAlto; varying vec3 vMundo;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAlto = aAlto; vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying float vAlto; varying vec3 vMundo; uniform vec3 uCopa, uCopa2; uniform vec4 uP7, uP9, uNB; float gH = 0.0;
          ${GLSL}
          ${GLSL_COPAS}
          vec3 bPerturb(vec3 sp, vec3 sn, vec2 dh, float fd){ vec3 sx = dFdx(sp), sy = dFdy(sp); vec3 r1 = cross(sy, sn), r2 = cross(sn, sx);
            float det = dot(sx, r1) * fd; vec3 g = sign(det) * (dh.x * r1 + dh.y * r2); return normalize(abs(det) * sn - g); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          { if (vAlto < 1.2) discard;
            vec2 q = vMundo.xz; float fw = length(fwidth(q));
            vec4 cp = bCopas(q, uP7.x * 0.8, uP7.x * 0.6, 1.0, uP9.zw, 9.0);
            float m2 = bfbm(q / 61.0 + 17.0), m1 = bfbm(q / 9.0), m5 = bfbm(q / 23.0 + 3.0);
            vec3 base = mix(uCopa, uCopa2, smoothstep(0.3, 0.8, m2) * 0.7 + 0.3 * m5);
            vec3 cc = mix(uCopa, uCopa2, cp.w * 0.6 + m5 * 0.4) * (0.55 + 0.6 * cp.y) * (0.88 + 0.24 * m1);
            float kd = 1.0 - smoothstep(0.25, 0.7, fw / uP7.x);
            diffuseColor.rgb *= mix(base * (0.8 + 0.2 * m1), mix(base * 0.5, cc, cp.x), kd);
            gH = cp.x * uP7.x * 0.45 * kd + (m5 - 0.5) * 3.0; }`)
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = bPerturb(-vViewPosition, normal, vec2(dFdx(gH), dFdy(gH)), faceDirection);")
        .replace("#include <fog_fragment>", "#include <fog_fragment>\n" + NB);
    };
    m.customProgramCacheKey = () => "terreno-dosel";
    dosel = new THREE.Mesh(geoDosel, m);
    dosel.name = "terreno-dosel"; dosel.castShadow = false; dosel.receiveShadow = true;
    g.add(dosel); api.partes.dosel = dosel;
  }
  const noct = (c) => { if (nocturno) { const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; c.lerp(new THREE.Color(l, l, l * 1.02), 0.3).multiplyScalar(0.8); } return c; };
  api.cobertura = function (o) {
    o = o || {};
    COB.fn = o.fn || null;
    if (o.desde) COB.desde = o.desde.slice();
    if (o.pintar) COB.pintar = o.pintar.slice();
    if (o.colores) for (const k of ["copa", "copa2", "mata"]) if (o.colores[k] != null) cols[k].copy(noct(K.color(o.colores[k])));
    if (o.flores && typeof o.flores !== "number") cols.flor.copy(noct(K.color(o.flores)));
    U.uP7.value.set(o.celda ? o.celda[0] : 8, o.celda ? o.celda[1] : 3.5, COB.pintar[0], COB.pintar[1]);
    U.uP8.value.set(o.celdaMata ? o.celdaMata[0] : 5, o.celdaMata ? o.celdaMata[1] : 0.9, o.ondas || 0, o.flores ? (typeof o.flores === "number" ? o.flores : 1) : 0);
    U.uP9.value.x = COB.desde[0]; U.uP9.value.y = COB.desde[1];
    COB.dosel = o.dosel || 0;
    if (COB.dosel > 0 && !geoDosel) crearDosel();
    cubrir();
    if (dosel) dosel.visible = COB.dosel > 0;
    return api;
  };
  // ---- para el entorno (niebla, horizonte y fondo): color medio del suelo lejano y alturas del relieve
  api.colorLejano = function () {
    const c = new THREE.Color(0, 0, 0);
    let n = 0;
    for (let k = 0; k < 48; k++) for (const f of [0.5, 0.7, 0.88]) {
      const a = k / 48 * Math.PI * 2 + f * 3.1;
      c.add(api.colorEn(Math.cos(a) * R * f, Math.sin(a) * R * f)); n++;
    }
    return c.multiplyScalar(1 / n);
  };
  api.alturaMaxEn = function (r0, r1) {
    let m = -1e9;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const r = Math.hypot(gx[i], gz[j]); if (r >= r0 && r <= r1) m = Math.max(m, H[j * NV1 + i]); }
    return m < -1e8 ? 0 : m;
  };
  Object.defineProperty(api, "alturaMax", { get: () => { let m = -1e9; for (let q = 0; q < NT; q++) m = Math.max(m, H[q]); return m; }, enumerable: true });
  api.extension = R;
  api.vientoPasto = 0.35;
  function dirSol() {
    const s = ent && ent.luces && ent.luces.sol;
    if (!s) return;
    const dx = s.position.x - (s.target ? s.target.position.x : 0), dz = s.position.z - (s.target ? s.target.position.z : 0), l = Math.hypot(dx, dz);
    if (l > 1e-4) { U.uP9.value.z = dx / l; U.uP9.value.w = dz / l; }
  }
  dirSol();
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
  // borde del terreno: con un entorno que continúa el suelo hasta el horizonte (suelo lejano que toma el color y la
  // altura del borde de este terreno: colorEn, alturaEn, nivelAgua), la prueba es la del entorno; sin él, la de la niebla
  api.bordeVisible = function (cam) {
    if (ent && typeof ent.bordeVisible === "function") return ent.bordeVisible(cam);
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
    U.uT.value = t; UA.uT.value = t; U.uP10.value.y = api.vientoPasto; dirSol();
    UA.uOleaje.value = Math.max(0, api.oleaje); UA.uViento.value = api.viento;
    NIEBLA_B.uNB.value.set(clamp(api.nieblaBaja, 0, 1), 55, (NIVEL == null ? 0 : NIVEL) + 0.2, 2.6);
  });
  api.grupo = g;
  return api;
});
