/* BIBLIOTECA · puesto — «el escritorio de alguien»: mesa + silla + computadora + lámpara + libros + taza, armado y
 * ordenado solo, determinista por semilla.
 * Origen en el suelo, centro de la mesa; frente +z = lado de quien trabaja (la silla queda en +z mirando a −z).
 * Requiere las piezas mesa, silla, computadora, lampara y libro (cárgalas antes). Solo usa V.
 *
 * const p = VMBiblioteca.crear("puesto", {en: V, preset: "estudiante", semilla: 4}).api;
 * p.sentar(persona);                          // sentada tecleando (VMBiblioteca persona o U.figura)
 * VM.tl.to(p.computadora, {tecleo: 1, duration: 0.2}, 1); VM.tl.to(p.lampara, {encendido: 0}, 3);
 * Parámetros: preset/estilo (oficina | estudiante | casa) · semilla (lado de la lámpara, libros, taza, pequeños
 *   desplazamientos) · mesa, silla, computadora, lampara ({…} parámetros que se pasan a cada pieza y mandan sobre el
 *   estilo) · libros (cuántos en la pila; 0 = ninguno) · taza (true) · lamparaEncendida (true) · alejarSilla (m extra).
 * Presets: oficina, estudiante, casa.
 * api: mesa, silla, computadora, lampara, libros [] (apis de cada pieza: todo lo animable de cada una) · taza (Group)
 *   · asiento (= silla.asiento) · superficie (= mesa.superficie) · sentar(persona, {brazos = "teclear", …}) → persona
 *   · medidas {ancho, fondo, alto}
 */
VMBiblioteca.definir("puesto", /*META*/{
  "id": "puesto",
  "nombre": "Puesto de trabajo",
  "categoria": "interior",
  "etiquetas": ["puesto", "escritorio", "oficina", "estudiante", "casa", "home office", "trabajo", "estudiar", "computadora", "lampara", "libros", "taza", "interior"],
  "descripcion": "Escritorio de alguien listo para usar: mesa, silla, computadora con pantalla viva, lámpara encendida, libros y taza dispuestos por semilla; sienta a una persona tecleando.",
  "dimensiones": {"ancho": 1.4, "fondo": 1.25, "alto": 1.0, "nota": "mesa 1,4 × 0,7 × 0,75 y la silla delante"},
  "apoyo": "suelo, centro de la mesa; frente +z (lado de quien trabaja)",
  "requiere": ["mesa", "silla", "computadora", "lampara", "libro"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "estilo": {"defecto": "oficina", "tipo": "texto", "opciones": ["oficina", "estudiante", "casa"]},
    "semilla": {"defecto": 1, "tipo": "numero"},
    "mesa": {"defecto": {}, "tipo": "objeto"},
    "silla": {"defecto": {}, "tipo": "objeto"},
    "computadora": {"defecto": {}, "tipo": "objeto"},
    "lampara": {"defecto": {}, "tipo": "objeto"},
    "libros": {"defecto": null, "tipo": "numero"},
    "taza": {"defecto": true, "tipo": "booleano"},
    "lamparaEncendida": {"defecto": true, "tipo": "booleano"},
    "alejarSilla": {"defecto": 0, "tipo": "numero"}
  },
  "variantes": ["oficina", "estudiante", "casa"],
  "presets": {
    "oficina": {"estilo": "oficina"},
    "estudiante": {"estilo": "estudiante"},
    "casa": {"estilo": "casa"}
  },
  "animaciones": ["(las de cada pieza: computadora.tecleo/encendido/modo/tapa, lampara.encendido/parpadeo, silla.giro, mesa.cajon1…)", "sentar"],
  "muestras": [
    {"titulo": "oficina", "opciones": {"preset": "oficina", "semilla": 1}, "vista": {"az": 30, "el": 22, "dist": 6.2}},
    {"titulo": "estudiante", "opciones": {"preset": "estudiante", "semilla": 2}, "vista": {"az": -30, "el": 24, "dist": 5.8}},
    {"titulo": "casa", "opciones": {"preset": "casa", "semilla": 3}, "vista": {"az": 35, "el": 20, "dist": 6.2}},
    {"titulo": "estudiante · semilla 7", "opciones": {"preset": "estudiante", "semilla": 7}, "vista": {"az": 150, "el": 30, "dist": 5.8}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G;
  const fus = VMBiblioteca._fusionar;
  const ESTILOS = {
    oficina: { mesa: { preset: "oficina" }, silla: { tipo: "oficina" }, computadora: { preset: "oficina" }, lampara: { preset: "arquitecto" }, libros: 2, carpeta: true },
    estudiante: { mesa: { tipo: "escritorio", madera: "#c49a6c", cajones: 0, ancho: 1.2, fondo: 0.65 }, silla: { tipo: "oficina", tapiz: 0 }, computadora: { variante: "portatil", modo: "codigo", color: "#3a3f47", t0: -25 }, lampara: { tipo: "escritorio", color: "primario", calidez: 0.65 }, libros: 5, cuaderno: true },
    casa: { mesa: { tipo: "escritorio", madera: "#8a5a36", estructura: "madera", cajones: 0, ancho: 1.3, fondo: 0.65 }, silla: { tipo: "comedor", cojin: true, tapiz: 3, madera: "#8a5a36" }, computadora: { variante: "portatil", modo: "navegador", color: "metal", ui: "clara" }, lampara: { preset: "velador" }, libros: 3, planta: true },
  };
  const E = ESTILOS[op.estilo] || ESTILOS.oficina;
  const R = K.aleatorio(op.semilla * 53 + 11);
  const crear = (id, o) => VMBiblioteca.crear(id, Object.assign({ en: V, tema: K.tema, agregar: false }, o)).api;

  const g = new THREE.Group(); g.name = "puesto";
  const mesa = crear("mesa", fus(E.mesa, op.mesa || {})); g.add(mesa.grupo);
  const S = mesa.superficie, W = mesa.medidas.ancho, D = mesa.medidas.fondo, Hm = mesa.medidas.alto;
  const lado = R() < 0.5 ? 1 : -1;                  // lado de la lámpara (+1 = izquierda de quien se sienta = −x)

  // computadora: el teclado cerca del borde
  const compOp = fus(E.computadora, op.computadora || {});
  const comp = crear("computadora", compOp);
  const portatil = (compOp.variante || "portatil") === "portatil";
  const zComp = portatil ? D / 2 - comp.medidas.fondo / 2 - 0.06 : D / 2 - 0.46;
  mesa.poner(comp, [(R() - 0.5) * 0.06, zComp], (R() - 0.5) * (portatil ? 8 : 3));

  // lámpara al fondo, en un costado, apuntando a la zona de trabajo
  const lamOp = fus(E.lampara, op.lampara || {});
  if (op.lamparaEncendida === false) lamOp.encendido = 0;
  const lam = crear("lampara", lamOp);
  const xl = -lado * (W / 2 - 0.16), zl = -D / 2 + 0.14;
  mesa.poner(lam, [xl, zl], 0);
  if ((lamOp.tipo || "escritorio") === "escritorio" || lamOp.preset === "arquitecto" || lamOp.preset === "banquero") {
    const tx = -lado * 0.1, tz = D / 2 - 0.25, dx = tx - xl, dz = tz - zl;
    lam.grupo.rotation.y = Math.atan2(dx, dz);
    const dist = Math.hypot(dx, dz);
    lam.posar(-12, 112); lam.apuntar([0, 0, dist * 0.85]);
  }

  // libros: pila al otro lado (y cuaderno abierto delante, o carpeta)
  const libros = [];
  const nLib = op.libros === null || op.libros === undefined ? E.libros : op.libros;
  if (nLib > 0) {
    const pila = crear("libro", { tipo: "pila", n: nLib, semilla: op.semilla + 3 });
    mesa.poner(pila, [lado * (W / 2 - 0.2 - R() * 0.06), -D / 2 + 0.2 + R() * 0.05], (R() - 0.5) * 30); libros.push(pila);
  }
  if (E.cuaderno) {
    const cu = crear("libro", { tipo: "cuaderno", abierto: 1, semilla: op.semilla });
    mesa.poner(cu, [-lado * (W / 2 - 0.27), D / 2 - 0.2], -lado * (12 + R() * 10)); libros.push(cu);
  }
  if (E.carpeta) {
    const ca = crear("libro", { tipo: "carpeta", color: "primario", semilla: op.semilla });
    mesa.poner(ca, [lado * (W / 2 - 0.24), -D / 2 + 0.24], 90 + (R() - 0.5) * 16);
    ca.grupo.position.y += nLib > 0 ? 0 : 0; if (nLib > 0) { ca.grupo.position.x = lado * (W / 2 - 0.24); ca.grupo.position.z = D / 2 - 0.22; } libros.push(ca);
  }

  // taza de cerámica (con asa) junto a la mano del ratón
  let taza = null;
  const mCer = K.mat("ceramica", K.tema.paleta.ropa ? K.color(Math.floor(R() * 8), "ropa") : K.color("claro"));
  if (op.taza !== false) {
    taza = new THREE.Group();
    const perfil = [[0, 0], [0.036, 0], [0.039, 0.004], [0.041, 0.05], [0.042, 0.092], [0.038, 0.092], [0.036, 0.012], [0, 0.012]].map((p) => new THREE.Vector2(p[0], p[1]));
    const cuerpo = K.malla(new THREE.LatheGeometry(perfil, K.segmentos(40)), mCer); taza.add(cuerpo);
    const asa = K.malla(new THREE.TorusGeometry(0.022, 0.0055, 8, K.segmentos(20), Math.PI), mCer); asa.rotation.z = -Math.PI / 2; asa.position.set(0.041, 0.048, 0); taza.add(asa);
    const cafe = K.malla(new THREE.CircleGeometry(0.037, K.segmentos(32)), K.mat("ceramica", K.color("oscuro").lerp(K.color("secundario"), 0.25), { roughness: 0.1 }), false); cafe.rotation.x = -Math.PI / 2; cafe.position.y = 0.075; taza.add(cafe);
    K.soldarCosturas(taza);
    mesa.poner(taza, [-lado * (W / 2 - 0.14 - R() * 0.05), D / 2 - 0.13 - R() * 0.06], R() * 360);
  }
  // planta en maceta (casa)
  if (E.planta) {
    const pl = new THREE.Group();
    const mac = K.malla(new THREE.LatheGeometry([[0, 0], [0.045, 0], [0.06, 0.11], [0.064, 0.11], [0.064, 0.12], [0, 0.12]].map((p) => new THREE.Vector2(p[0], p[1])), K.segmentos(28)), K.mat("ceramica", K.color("claro").lerp(K.color("secundario"), 0.3))); pl.add(mac);
    const mHoja = K.mat("tela", K.color((K.tema.paleta.ropa || [])[5] || "primario").multiplyScalar(0.75), { side: THREE.DoubleSide });
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + R(), h = 0.12 + R() * 0.1, l = K.malla(new THREE.SphereGeometry(1, 10, 6), mHoja);
      l.scale.set(0.022, 0.006, 0.07 + R() * 0.03); l.position.set(Math.sin(a) * 0.04, h, Math.cos(a) * 0.04); l.rotation.set(-0.5 - R() * 0.5, a, 0, "YXZ"); pl.add(l);
    }
    mesa.poner(pl, [lado * (W / 2 - 0.12), D / 2 - 0.15], 0);
  }

  // silla delante, mirando a la mesa
  const silla = crear("silla", fus(E.silla, op.silla || {})); g.add(silla.grupo);
  silla.grupo.position.set((R() - 0.5) * 0.06, 0, D / 2 + 0.13 + (op.alejarSilla || 0)); silla.grupo.rotation.y = Math.PI;
  if (silla.giro !== undefined && E.silla.tipo === "oficina") silla.giro = (R() - 0.5) * 6;

  const api = { mesa, silla, computadora: comp, lampara: lam, libros, taza, asiento: silla.asiento, superficie: S,
    medidas: { ancho: W, fondo: D + 0.6, alto: Math.max(Hm + (comp.medidas.alto || 0), 1.0) } };
  api.sentar = (persona, o) => { silla.sentar(persona, Object.assign({ brazos: "teclear" }, o || {}));
    if (persona.teclear && (!o || !o.brazos || o.brazos === "teclear")) persona.teclear(comp);     // manos sobre las teclas (pieza persona)
    return persona; };
  api.grupo = g;
  void G;
  return api;
});
