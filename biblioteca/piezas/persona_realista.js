/* BIBLIOTECA · persona_realista — estilo «realista» de la pieza persona (proporciones y anatomía humanas creíbles,
 * PBR limpio). Se usa a través de persona.js (VMBiblioteca.crear("persona", {estilo: "realista"})), que define el
 * contrato común de los estilos; crear("persona_realista", …) directo también vale. Figura humana articulada y parametrizable (sobre U.figura de motor/vm-utileria.js).
 * Origen entre los pies, en el suelo; mira a +z; su izquierda es +x (lado "I"), su derecha −x (lado "D").
 * Requiere: three, vm-runtime, vm-3d, vm-utileria (y vm-acciones si la vas a mover con VMAcciones).
 *
 * const g = VMBiblioteca.crear("persona", {en: V, preset: "oficinista", piel: 3});   // o "persona_realista"   const p = g.api;
 * Parámetros (todos opcionales; los presets los fijan juntos):
 *   edad (años, 35): < 13 proporciones de niño (cabeza grande, piernas cortas); ≥ 60 espalda algo encorvada.
 *   altura (m; por defecto según edad: 1,72 adulto, 1,25 a los 8 años, 1,66 mayor) · complexion
 *   "delgada"|"media"|"robusta"|número (ancho) · piel (índice 0–5 de paleta.piel, claro→oscuro, o color)
 *   pelo {estilo: corto|largo|coleta|mono|rizado|entradas|calvo|rapado|bob|afro, color (índice 0–6 de paleta.pelo
 *     o color)} · canas (0…1; por defecto según la edad) · barba {estilo: completa|corta|bigote|perilla|candado|
 *     sombra, color} · ojos (color del iris) · rostro {mandibula, menton, nariz, boca, cejas: −1…1}
 *   ropa {tipo: camiseta|camisa|chaqueta|sudadera|vestido, superior, inferior, interior (camisa bajo la
 *     chaqueta), zapatos, medias (piernas con vestido; def. piel)} — colores: nombre de paleta, índice de
 *     paleta.ropa o "#hex"
 *   accesorios {gafas, gorra, mochila, maletin (en la mano derecha), corbata}: true o un color
 *   cara "simple"|"ninguna" · expresion (nombre o {nombre: peso}) · parpadeo (true) · nombre · semilla
 *   detalle "auto" (defecto: barata de lejos, cara y manos finas cuando la cabeza ocupa > ~90 px) | "alto" | "bajo".
 * Presets: oficinista, estudiante, mayor, nina, casual.
 * api = la figura de U.figura (VMAcciones.caminar/sentarse/tomar/… la aceptan tal cual) más:
 *   grupo (= raiz) · pose(p) · posar(nombre, …args) · poses (U.poses + gestos: explicar(t), saludar(t), senalar(lado,
 *   alto), pensar(), brazosCruzados(), celebrar(t), sentado(), teclear(t), al_volante(), remar(t), montado(),
 *   cargar(ancho), pasear_perro(lado), acariciar(t, lado), telefono_oreja(lado), mirar_celular(lado, t)) ·
 *   caminar(t, {puntos,…}) · colocar([x,y,z], giro°) · medidas {altura, ojos, hombros, cadera, espalda (m de la
 *   cadera a la espalda, para respaldos)} · partes {cabeza, ojos, boca, pelo, accesorios, manos}.
 * CARA (cada cuadro, también durante VMAcciones):
 *   cara {neutral, sonrisa, sorpresa, enojo, tristeza, miedo, duda, concentrado} pesos 0…1 ANIMABLES (se suman) ·
 *   expresar(nombre | {nombre: peso}, {t0 = 0, dur = 0.35 (transición), hasta = ∞, peso = 1}) → {t1} ·
 *   hablar({desde = 0, hasta = ∞, palabras = false (true: visemas según el texto y los tiempos de cada palabra de la
 *   voz de la escena), intensidad = 1}) · boca (null | 0…1 fijo, ANIMABLE) · ojos (null | 0…1, ANIMABLE: 0 = cerrados)
 *   · mirada {x, y} (−1…1, ANIMABLE: hacia dónde miran los ojos) · cejas (−1…1 ANIMABLE, sube/baja ambas).
 * MANOS (cinco dedos articulados; pose por nombre o por la clave "dedos" de siempre):
 *   manos.poses: relajada, abierta, puno, senalar, agarre_cilindro, agarre_plano, pinza, teclear, pulgar_arriba,
 *   correa, volante · mano(lado, nombre | {nombre: peso} | null) fija la de una mano (null = según la pose) ·
 *   en una pose: {manoI: "puno", manoD: {abierta: .5, puno: .5}, giroI: ° de pronación (opcional)} ·
 *   agarrar(objeto3D | {toro|cilindro|esfera: …} | null, {lado = "D", tipo: "cilindro"|"plano"|"pinza"}) cierra los
 *   dedos hasta tocar el objeto (lo que sostiene VMAcciones.tomar se agarra solo) · marcoAgarre(lado, {ancho, alto,
 *   grosor, mirar}) → {pos, q} dónde va un objeto plano en esa mano (lo usa celular.sostener).
 * IK: manoA(lado, punto | Object3D | fn(t) | {en, pos} | null, {palma: dirección, peso = 1, efector}) y pieA(lado,
 *   punto | … | null) colocan mano o pie en un punto (persisten hasta null; se recalculan cada cuadro).
 * INTERACCIONES (cada una deja a la persona en ese modo hasta modo(null)):
 *   teclear(computadora | {centro, ancho} | null) (lo llama puesto.sentar) · alVolante({centro, normal, radio} o
 *   {en, pos, normal, radio}) · remar(bote) · montado(asiento, {riendas, estribos}) (lo llama animal_granja.montar) ·
 *   cargar(objeto, {altura, distancia}) · acariciar(objetivo, {lado}) · pasear_perro (perro.correa lo pone solo).
 */
VMBiblioteca.definir("persona_realista", /*META*/{
  "id": "persona_realista",
  "nombre": "Persona (estilo realista)",
  "categoria": "personas",
  "etiquetas": ["persona", "personaje", "humano", "gente", "hombre", "mujer", "nino", "nina", "mayor", "oficinista", "estudiante", "protagonista", "figura", "cara", "expresion", "manos"],
  "descripcion": "Figura humana articulada con esqueleto de U.figura: complexión, edad, piel, pelo, barba, ropa y accesorios; cara expresiva (ojos con párpados, cejas, boca que articula visemas) y manos de cinco dedos que agarran; posa, camina (VMAcciones), se sienta, teclea, conduce, rema, monta y habla.",
  "dimensiones": {"alto": 1.72, "ancho": 0.5, "fondo": 0.3},
  "apoyo": "entre los pies, en el suelo; frente +z",
  "requiere": [],
  "motor": ["vm-utileria.js", "vm-acciones.js (opcional)"],
  "parametros": {
    "edad": {"defecto": 35, "tipo": "numero", "doc": "años; <13 niño, >=60 mayor"},
    "altura": {"defecto": null, "tipo": "numero", "doc": "metros; null = según edad"},
    "complexion": {"defecto": "media", "tipo": "texto|numero", "opciones": ["delgada", "media", "robusta"]},
    "piel": {"defecto": 2, "tipo": "indice|color", "doc": "paleta.piel 0-5 (claro a oscuro)"},
    "pelo": {"defecto": {"estilo": "corto", "color": 1}, "tipo": "objeto", "opciones": ["corto", "largo", "coleta", "mono", "rizado", "entradas", "calvo", "rapado", "bob", "afro"]},
    "canas": {"defecto": null, "tipo": "numero", "doc": "0-1; null = según la edad"},
    "barba": {"defecto": null, "tipo": "objeto", "opciones": ["completa", "corta", "bigote", "perilla", "candado", "sombra"]},
    "ojos": {"defecto": null, "tipo": "color", "doc": "iris; null = según piel y semilla"},
    "rostro": {"defecto": {}, "tipo": "objeto", "doc": "mandibula, menton, nariz, boca, cejas: -1..1"},
    "ropa": {"defecto": {"tipo": "camisa", "superior": 1, "inferior": 2, "interior": "claro", "zapatos": "oscuro", "medias": null}, "tipo": "objeto", "opciones": ["camiseta", "camisa", "chaqueta", "sudadera", "vestido"]},
    "accesorios": {"defecto": {}, "tipo": "objeto", "opciones": ["gafas", "gorra", "mochila", "maletin", "corbata"]},
    "cara": {"defecto": "simple", "tipo": "texto", "opciones": ["simple", "ninguna"]},
    "expresion": {"defecto": null, "tipo": "texto|objeto", "opciones": ["neutral", "sonrisa", "sorpresa", "enojo", "tristeza", "miedo", "duda", "concentrado"]},
    "parpadeo": {"defecto": true, "tipo": "booleano"},
    "detalle": {"defecto": "auto", "tipo": "texto", "opciones": ["auto", "alto", "bajo"]},
    "figura": {"defecto": null, "tipo": "texto", "opciones": ["masculina", "femenina"], "doc": "null = según pelo y ropa"},
    "semilla": {"defecto": 7, "tipo": "numero"},
    "nombre": {"defecto": "persona", "tipo": "texto"}
  },
  "variantes": ["camiseta", "camisa", "chaqueta", "sudadera", "vestido"],
  "presets": {
    "oficinista": {"edad": 34, "piel": 1, "pelo": {"estilo": "corto", "color": 1}, "ropa": {"tipo": "chaqueta", "superior": "#34405a", "inferior": "#34405a", "interior": "claro", "zapatos": "#1c1a19"}, "accesorios": {"corbata": "secundario"}},
    "estudiante": {"edad": 19, "piel": 3, "pelo": {"estilo": "largo", "color": 0}, "ropa": {"tipo": "sudadera", "superior": 3, "inferior": 0, "zapatos": "claro"}, "accesorios": {"mochila": 2}},
    "mayor": {"edad": 72, "complexion": "robusta", "piel": 0, "pelo": {"estilo": "entradas", "color": 5}, "barba": {"estilo": "bigote"}, "ropa": {"tipo": "camisa", "superior": 7, "inferior": 2, "zapatos": "#4a3426"}, "accesorios": {"gafas": "#3a2f28"}},
    "nina": {"edad": 8, "piel": 2, "pelo": {"estilo": "coleta", "color": 3}, "ropa": {"tipo": "vestido", "superior": 4, "zapatos": 3, "medias": "claro"}},
    "casual": {"edad": 28, "piel": 4, "pelo": {"estilo": "rizado", "color": 0}, "barba": {"estilo": "corta"}, "ropa": {"tipo": "camiseta", "superior": 5, "inferior": 0, "zapatos": "claro"}}
  },
  "animaciones": ["pose", "posar", "caminar", "hablar (visemas)", "parpadeo", "expresar", "cara {sonrisa, sorpresa, enojo, tristeza, miedo, duda, concentrado}", "mirada", "mano", "agarrar", "manoA", "pieA", "teclear", "alVolante", "remar", "montado", "cargar", "acariciar", "gestos: explicar, saludar, senalar, pensar, brazosCruzados, celebrar, sentado, teclear, al_volante, remar, montado, cargar, pasear_perro, acariciar, telefono_oreja, mirar_celular", "VMAcciones: caminar, correr, saltar, sentarse, levantarse, tomar, dejar, soltar, lanzar, mirar"],
  "muestras": [
    {"titulo": "oficinista", "opciones": {"preset": "oficinista"}, "llamar": ["posar", "explicar", 0.6]},
    {"titulo": "estudiante", "opciones": {"preset": "estudiante"}, "vista": {"az": 150}},
    {"titulo": "mayor", "opciones": {"preset": "mayor", "expresion": "sonrisa"}},
    {"titulo": "nina", "opciones": {"preset": "nina", "expresion": "sorpresa"}, "llamar": ["posar", "saludar", 0.3]},
    {"titulo": "casual · camina", "opciones": {"preset": "casual"}, "llamar": ["posar", "caminar", 0.25], "vista": {"az": 60}},
    {"titulo": "bob · sentado", "opciones": {"ropa": {"tipo": "camisa", "superior": 1, "inferior": 0}, "pelo": {"estilo": "bob", "color": 2}, "piel": 1}, "llamar": ["posar", "sentado"], "vista": {"az": 70}},
    {"titulo": "gorra · senala", "opciones": {"ropa": {"tipo": "camiseta", "superior": 3, "inferior": 2}, "accesorios": {"gorra": "primario"}, "piel": 5, "complexion": "robusta", "barba": {"estilo": "completa"}}, "llamar": ["posar", "senalar", "D", 0]},
    {"titulo": "maletin · cara", "opciones": {"preset": "oficinista", "accesorios": {"maletin": "#5a3a24", "gafas": true}, "expresion": {"sonrisa": 0.6}}, "vista": {"az": 20, "el": 6, "cerca": true}},
    {"titulo": "perfil · cabeza", "opciones": {"preset": "estudiante", "pelo": {"estilo": "coleta", "color": 0}}, "vista": {"az": 90, "el": 2, "cerca": true}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE } = K, U = K.U, G = K.G;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mz = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const G2 = (dx, dy, sx, sy) => Math.exp(-(dx * dx) / (2 * sx * sx) - (dy * dy) / (2 * sy * sy));
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const edad = op.edad;
  const nino = clamp((13 - edad) / 8, 0, 1);          // 0 adulto … 1 niño de ~5 años
  const vejez = clamp((edad - 58) / 20, 0, 1);
  const madurez = clamp((edad - 30) / 40, 0, 1);       // arrugas y canas incipientes
  const altura = op.altura || (edad < 13 ? 0.78 + edad * 0.06 : edad < 17 ? 1.45 + (edad - 13) * 0.06 : edad >= 65 ? 1.66 : 1.72);
  const ancho = typeof op.complexion === "number" ? op.complexion : ({ delgada: 0.9, media: 1, robusta: 1.16 }[op.complexion] || 1);
  const ropa = Object.assign({ tipo: "camisa", superior: 1, inferior: 2, interior: "claro", zapatos: "oscuro", medias: null }, op.ropa || {});
  const pelo = Object.assign({ estilo: "corto", color: 1 }, op.pelo || {});
  const acc = op.accesorios || {};
  const col = (x, lista) => K.color(x, lista);
  const DET = op.detalle === "alto" || op.detalle === "bajo" ? op.detalle : "auto";
  const hv = (k, a) => (K.hash(k, (op.semilla | 0) + 911) - 0.5) * 2 * a;       // variación determinista por semilla
  const ro = Object.assign({ mandibula: 0, menton: 0, nariz: 0, boca: 0, cejas: 0 }, op.rostro || {});
  const canas = op.canas === null || op.canas === undefined ? Math.pow(clamp((edad - 42) / 34, 0, 1), 1.3) * 0.85 : clamp(op.canas, 0, 1);
  const GRIS = new THREE.Color("#c9c6c1");
  const cPiel = col(op.piel, "piel"), cPeloBase = col(pelo.color, "pelo");
  const cPelo = cPeloBase.clone().lerp(GRIS, typeof pelo.color === "number" && pelo.color >= 5 ? 0 : canas);
  const cSup = col(ropa.superior, "ropa"), cInf = col(ropa.inferior, "ropa"), cZap = col(ropa.zapatos, "ropa");
  const cInt = col(ropa.interior, "ropa");
  const vestido = ropa.tipo === "vestido";
  const cMed = ropa.medias ? col(ropa.medias, "ropa") : cPiel;
  // figura aparente: «femenina» (hombros más estrechos, caderas más anchas) o «masculina»; por defecto según pelo y ropa
  const fem = op.figura === "femenina" ? 1 : op.figura === "masculina" ? 0 : (vestido || ["largo", "coleta", "mono", "bob"].includes(pelo.estilo) ? 1 : 0);
  const adulto = 1 - nino;
  // proporciones (canon de ~7,5 cabezas): hombros a ~⅓ de cabeza bajo el mentón, ancho de hombros ~2 cabezas (≈1,7 en figura
  // femenina), caderas ~1,5 (≈1,7), muñeca a la altura de la entrepierna, codo en la cintura
  const prop = { cabeza: 1 + 0.3 * nino, piernas: 1 - 0.12 * nino, brazos: (1 - 0.1 * nino) * (1 - 0.03 * adulto), torso: (1 - 0.1 * nino) * (1 + 0.05 * adulto),
    hombros: (1 - 0.14 * nino) * (1 + adulto * (fem ? 0.0 : 0.1)), manos: 1 - 0.1 * nino, cuello: (1 - 0.3 * nino) * (1 - 0.42 * adulto),
    cadera: (vestido ? 1.04 : 1) * (1 + adulto * (fem ? 0.12 : 0.03)) };

  // Esqueleto de U.figura con colores marcadores; después cada malla recibe el material del tema según su rol.
  const MARCA = { piel: 0x0000a1, torso: 0x0000a2, mangas: 0x0000a3, piernas: 0x0000a4, zapatos: 0x0000a5 };
  const f = U.figura({ altura, ancho, piel: MARCA.piel, cara: "ninguna", pelo: { estilo: "calvo" }, prop, suave: true,
    contacto: 0.2, nombre: op.nombre, lados: K.segmentos(DET === "bajo" ? 14 : 26),
    ropa: { torso: MARCA.torso, mangas: MARCA.mangas, piernas: MARCA.piernas, zapatos: MARCA.zapatos, cuello: false } });
  const mPiel = K.mat("piel", cPiel), mSup = K.mat("tela", cSup), mInf = K.mat("tela", vestido ? cSup : cInf);
  const mZap = K.mat("cuero", cZap), mPelo = K.mat("pelo", cPelo), mMed = vestido ? K.mat(ropa.medias ? "tela" : "piel", cMed) : mInf;
  const mPielV = K.mat("piel", "#ffffff", { vertexColors: true });                 // cara y manos: color por vértice
  const ROL = new Map([[MARCA.piel, mPiel], [MARCA.torso, mSup], [MARCA.mangas, mSup], [MARCA.piernas, mInf], [MARCA.zapatos, mZap]]);
  f.raiz.traverse((o) => { if (o.isMesh && o.material && o.material.color && ROL.has(o.material.color.getHex()) && !o.material.isMeshBasicMaterial) o.material = ROL.get(o.material.color.getHex()); });
  const primeraMalla = (g) => g.children.find((c) => c.isMesh);
  for (const l of ["I", "D"]) {
    if (ropa.tipo === "camiseta" || vestido) primeraMalla(f.brazos[l].codo).material = mPiel;      // manga corta
    if (vestido) { primeraMalla(f.piernas[l].pierna).material = mMed; primeraMalla(f.piernas[l].rodilla).material = mMed; }
  }
  const torMesh = primeraMalla(f.torso), Ltor = (0.47 * prop.torso);
  const hc = prop.cabeza;
  const sup = (geo, x, y, z0, dir) => {        // punto de la superficie de geo (coordenadas locales) visto desde z0 en dir
    const rc = new THREE.Raycaster(new THREE.Vector3(x, y, z0), new THREE.Vector3(0, 0, dir));
    const tmp = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const h = rc.intersectObject(tmp)[0];
    return h ? h.point.z : 0;
  };
  const frenteTorso = (y, x) => sup(torMesh.geometry, x || 0, y, 1, -1);
  const espaldaTorso = (y, x) => sup(torMesh.geometry, x || 0, y, -1, 1);
  const seg = K.segmentos;
  const malla = (geo, m, s) => K.malla(geo, m, s !== false);
  const partes = { accesorios: {} };

  // ---------------------------------------------------------------- prendas
  const cuelloRopa = (r, h, m) => { const c = malla(new THREE.CylinderGeometry(r, r * 1.08, h, seg(20), 1, true), m); c.scale.z = 0.86; c.position.y = Ltor + 0.005; f.torso.add(c); return c; };
  const enPecho = (obj, y1, y2, x) => {      // orienta un objeto plano (alto en y) apoyado en el pecho entre y1 (arriba) y y2
    const z1 = frenteTorso(y1, x), z2 = frenteTorso(y2, x);
    obj.position.set(x || 0, (y1 + y2) / 2, (z1 + z2) / 2 + 0.004);
    obj.rotation.x = Math.atan2(z1 - z2, y1 - y2);
    f.torso.add(obj); return obj;
  };
  const tela = (c) => K.mat("tela", c);
  const oscurecer = (c, k) => c.clone().multiplyScalar(k);
  if (ropa.tipo === "camiseta" || vestido) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.066 * ancho, 0.009, 8, seg(24)), tela(oscurecer(cSup, 0.82)));
    r.rotation.x = Math.PI / 2; r.scale.y = 0.82; r.position.y = Ltor - 0.004; f.torso.add(r);
  }
  if (ropa.tipo === "camisa" || ropa.tipo === "chaqueta") {
    const cCam = ropa.tipo === "camisa" ? cSup : cInt;
    const cuello = cuelloRopa(0.07 * ancho, 0.05, tela(cCam)); cuello.position.y = Ltor + 0.012;
  }
  if (ropa.tipo === "camisa") {
    enPecho(malla(new THREE.BoxGeometry(0.022, Ltor * 0.82, 0.004), tela(oscurecer(cSup, 0.9)), false), Ltor - 0.04, 0.03);
    for (let i = 0; i < 4; i++) { const yb = Ltor - 0.08 - i * Ltor * 0.2; const b = malla(new THREE.SphereGeometry(0.0055, 8, 6), K.mat("plastico", "claro"), false); b.position.set(0, yb, frenteTorso(yb) + 0.006); f.torso.add(b); }
    const cin = malla(new THREE.CylinderGeometry(0.153 * ancho, 0.153 * ancho, 0.034, seg(28), 1, true), K.mat("cuero", "#2a1f19"));
    cin.scale.set(1.1, 1, 0.63); cin.position.y = 0.012; f.torso.add(cin);
    const hebilla = malla(new THREE.BoxGeometry(0.04, 0.03, 0.01), K.mat("metal")); hebilla.position.set(0, 0.012, frenteTorso(0.012) + 0.008); f.torso.add(hebilla);
  }
  if (ropa.tipo === "chaqueta") {
    const yA = Ltor - 0.02, yB = Ltor * 0.42;
    const v = new THREE.Shape(); v.moveTo(-0.065 * ancho, 0); v.lineTo(0.065 * ancho, 0); v.lineTo(0, -(yA - yB)); v.closePath();
    const gv = new THREE.ExtrudeGeometry(v, { depth: 0.003, bevelEnabled: false }); gv.translate(0, (yA - yB) / 2, 0);
    enPecho(malla(gv, tela(cInt), false), yA, yB);
    for (const s of [1, -1]) {          // solapas
      const sol = new THREE.Shape(); sol.moveTo(0, 0); sol.lineTo(s * 0.05, 0.004); sol.lineTo(s * 0.012, -(yA - yB) - 0.01); sol.closePath();
      const gs = new THREE.ExtrudeGeometry(sol, { depth: 0.008, bevelEnabled: false }); gs.translate(s * 0.064 * ancho, (yA - yB) / 2, 0);
      const m = enPecho(malla(gs, K.mat("tela", oscurecer(cSup, 0.86)), false), yA, yB); m.position.z += 0.002;
    }
    for (let i = 0; i < 2; i++) { const yb = yB - 0.03 - i * 0.075; const b = malla(new THREE.SphereGeometry(0.008, 8, 6), K.mat("plastico", oscurecer(cSup, 0.5)), false); b.position.set(0, yb, frenteTorso(yb) + 0.006); f.torso.add(b); }
    const fal = malla(new THREE.LatheGeometry([[0.152, 0.03], [0.158, -0.02], [0.163, -0.1], [0.158, -0.104]].map((p) => new THREE.Vector2(p[0] * ancho, p[1])), seg(28)), mSup);
    fal.scale.set(1.1 * prop.cadera, 1, 0.66); fal.material = K.mat("tela", cSup, { side: THREE.DoubleSide }); f.torso.add(fal);
  }
  if (acc.corbata && (ropa.tipo === "camisa" || ropa.tipo === "chaqueta")) {
    const cC = col(acc.corbata === true ? "secundario" : acc.corbata, "ropa");
    const yA = Ltor - 0.035, yB = Ltor * 0.36;
    const s = new THREE.Shape(); s.moveTo(-0.012, 0); s.lineTo(0.012, 0); s.lineTo(0.028, -(yA - yB) + 0.03); s.lineTo(0, -(yA - yB)); s.lineTo(-0.028, -(yA - yB) + 0.03); s.closePath();
    const gt = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }); gt.translate(0, (yA - yB) / 2, 0);
    const t = enPecho(malla(gt, K.mat("tela", cC), false), yA, yB); t.position.z += 0.004;
    const nudo = malla(new THREE.SphereGeometry(0.017, 10, 8), K.mat("tela", cC), false); nudo.scale.set(1.1, 1, 0.7);
    nudo.position.set(0, yA + 0.004, frenteTorso(yA) + 0.012); f.torso.add(nudo);
    partes.accesorios.corbata = t;
  }
  if (ropa.tipo === "sudadera") {
    const cap = malla(new THREE.TorusGeometry(0.085 * ancho, 0.042, 10, seg(24), Math.PI * 1.1), mSup);
    cap.rotation.set(Math.PI / 2 + 0.25, 0, Math.PI * 0.95); cap.scale.set(1.05, 1.05, 0.9); cap.position.set(0, Ltor - 0.01, -0.03); f.torso.add(cap);
    const bolsillo = new THREE.Mesh(K.V.caja(0.24 * ancho, 0.11, 0.02, { radio: 0.008 }).geometry, K.mat("tela", oscurecer(cSup, 0.93)));
    enPecho(bolsillo, 0.2, 0.08);
    const bajo = malla(new THREE.CylinderGeometry(0.152 * ancho, 0.152 * ancho, 0.04, seg(28), 1, true), K.mat("tela", oscurecer(cSup, 0.88), { side: THREE.DoubleSide }));
    bajo.scale.set(1.1, 1, 0.64); bajo.position.y = 0.0; f.torso.add(bajo);
    for (const s of [1, -1]) { const c = malla(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6), K.mat("tela", "claro"), false); c.position.set(s * 0.03, Ltor - 0.07, frenteTorso(Ltor - 0.07, s * 0.03) + 0.006); f.torso.add(c); }
  }
  let falda = null;
  if (vestido) {
    const Lth = 0.44 * prop.piernas;
    const perfil = [[0.142, 0.1], [0.15, 0.04], [0.17, -0.06], [0.205, -Lth * 0.55], [0.232, -Lth * 0.86], [0.226, -Lth * 0.9]];
    const gf = new THREE.LatheGeometry(perfil.map((p) => new THREE.Vector2(p[0] * ancho, p[1])), seg(32));
    falda = malla(gf, K.mat("tela", cSup, { side: THREE.DoubleSide }));
    falda.scale.set(1.08, 1, 0.8); f.cadera.add(falda);
  }

  // ---------------------------------------------------------------- remates: suela, puños y picos del cuello de camisa
  {
    const Lpie = 0.075, lum = 0.2126 * cZap.r + 0.7152 * cZap.g + 0.0722 * cZap.b;
    const mSuela = K.mat("goma", lum > 0.45 ? cZap.clone().multiplyScalar(0.85) : new THREE.Color("#191512"));
    const gS = new THREE.CylinderGeometry(1, 0.96, 1, seg(22)); gS.scale(0.051 * 1.05 * ancho, 0.013, 0.128);
    for (const l of ["I", "D"]) { const s_ = malla(gS, mSuela); s_.position.set(0, -Lpie + 0.0055, 0.055); f.piernas[l].tobillo.add(s_); }
    if (ropa.tipo !== "camiseta" && !vestido) {
      const Lan = 0.27 * prop.brazos, mP = K.mat("tela", oscurecer(cSup, 0.86));
      const gP = new THREE.TorusGeometry(0.0355 * ancho, 0.0052, 6, seg(20)); gP.rotateX(Math.PI / 2); gP.scale(1, 1, 0.92);
      for (const l of ["I", "D"]) { const pu = malla(gP, mP, false); pu.position.y = -Lan + 0.012; f.brazos[l].codo.add(pu); }
    }
    if (ropa.tipo === "camisa" || ropa.tipo === "chaqueta") {
      const cCam = ropa.tipo === "camisa" ? cSup : cInt;
      for (const s_ of [1, -1]) {
        const tr = new THREE.Shape(); tr.moveTo(0, 0); tr.lineTo(s_ * 0.034, 0.004); tr.lineTo(s_ * 0.012, -0.038); tr.closePath();
        const gt = new THREE.ExtrudeGeometry(tr, { depth: 0.003, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.001, bevelSegments: 1 });
        gt.translate(0, 0.017, 0);
        const m = enPecho(malla(gt, tela(oscurecer(cCam, 0.97)), false), Ltor + 0.012, Ltor - 0.026, s_ * 0.006); m.position.z += 0.003; m.rotation.y = s_ * 0.25;
      }
    }
  }

  // ================================================================ CABEZA
  // Todo lo de la cara vive en `cab` (hijo de f.cabeza) en unidades de una cabeza adulta; la escala da la del niño.
  f.cabeza.remove(primeraMalla(f.cabeza));                       // el cráneo liso de U.figura
  const hX = Math.pow(hc, 0.85);
  const cab = new THREE.Group(); cab.name = "cara"; cab.scale.set(hX, hc, hX); f.cabeza.add(cab);
  // Cabeza masculina adulta («NUEVA»): cráneo, cara y cuello por SECCIONES medidas sobre un busto de referencia (perfil y
  // frente): cada altura y tiene su frente y su nuca en el plano medio (TZ.f, TZ.b) y su semiancho (TZ.w); la sección es una
  // superelipse (cara plana al frente, cráneo redondo atrás, mandíbula en V hacia el mentón) cortada por el piso de la
  // mandíbula, unida al cuello y a la nariz (dorso, punta, alas, columela) con uniones suaves. Rasgos blandos encima.
  // Figura femenina y niños siguen con la cabeza anterior (superelipsoide + mandíbula).
  const NUEVA = !fem && nino === 0;
  if (!NUEVA) {   // cuello alto que entra en la cabeza: su borde inferior queda dentro del cuello de U.figura (sin escalón)
    const rU = (y) => (0.056 + 0.006 * (0.02 - y) / 0.11) * ancho;          // radio del cuello de U.figura (coords. de la cabeza)
    const perfil = [[rU(-0.03) * 0.965, -0.03], [rU(0.0) * 1.0, 0.0], [rU(0.02) * 1.012, 0.02], [0.054 * Math.sqrt(ancho), 0.055], [0.05 * Math.sqrt(ancho), 0.09]];
    const c = malla(new THREE.LatheGeometry(perfil.map((p) => new THREE.Vector2(p[0], p[1])), seg(20)), mPiel); c.position.set(0, 0, 0); f.cabeza.add(c);
  }
  const kW = (1 + (ancho - 1) * 0.45) * (1 + hv(1, 0.018));      // ancho de la cabeza según complexión y semilla
  const H = NUEVA ? { C: V3(0, 0.122, 0.01), ax: 0.075 * kW, up: 0.122, down: 0.11, fr: 0.114, bk: 0.093 } : {   // forma: superelipsoide + rasgos
    C: V3(0, 0.122, 0.006),
    ax: 0.088 * (1 + (ancho - 1) * 0.45) * (1 + hv(1, 0.018)) * (1 + 0.04 * nino),
    up: 0.122, down: 0.11 * (1 - 0.03 * nino), fr: 0.112 + 0.002 * nino, bk: 0.107 + 0.004 * nino,
    n: 2.25 - 0.2 * nino, nInf: 2.15 - 0.1 * nino,
    jt: clamp(0.6 - 0.26 * nino - (ancho - 1) * 0.8 - 0.1 * ro.mandibula + hv(2, 0.04), 0.12, 0.62),
    bajoMenton: 0.24,
  };
  // marcas (referencia medida: ojos a media altura, base de la nariz a 0,73, boca a 0,81 de la altura vértice→mentón de 0,232 m)
  const yO = NUEVA ? 0.1295 : 0.128 - 0.011 * nino, xO = NUEVA ? 0.0325 + hv(3, 0.001) : 0.0305 + 0.0012 * nino + hv(3, 0.0012), rE = NUEVA ? 0.0125 : 0.0132 * (1 + 0.22 * nino);
  const nl = NUEVA ? (1 + 0.1 * vejez) * (1 + 0.15 * ro.nariz + hv(4, 0.06)) : (1 - 0.38 * nino + 0.12 * vejez) * (1 + 0.15 * ro.nariz + hv(4, 0.07));          // tamaño de nariz
  const yN = NUEVA ? 0.0893 : yO - 0.034 * (1 - 0.18 * nino), yB = NUEVA ? 0.0568 : yO - 0.059 * (1 - 0.12 * nino);
  const w0 = (NUEVA ? 0.0245 : 0.021 * (1 - 0.16 * nino)) * (1 + 0.1 * ro.boca + hv(5, 0.05));
  const yMe = NUEVA ? 0.034 : yB - 0.031 * (1 - 0.15 * nino);                    // mentón
  // --- secciones medidas (y = 0 … 0,244 cada 4 mm; z del plano medio; frente sin nariz ni abultamiento de labios)
  const TZ = {
    f: [0.1035,0.1035,0.1035,0.1045,0.1100,0.1150,0.1177,0.1193,0.1196,0.1194,0.1187,0.1193,0.1205,0.1219,0.1232,0.1252,0.1266,0.1274,0.1278,0.1281,0.1276,0.1270,0.1265,0.1259,0.1252,0.1246,0.1240,0.1233,0.1227,0.1221,0.1217,0.1214,0.1212,0.1215,0.1226,0.1236,0.1240,0.1240,0.1237,0.1229,0.1224,0.1217,0.1211,0.1202,0.1192,0.1179,0.1165,0.1149,0.1131,0.1109,0.1084,0.1056,0.1018,0.0980,0.0931,0.0878,0.0817,0.0750,0.0664,0.0572,0.0448,0.0253],
    b: [-0.0562,-0.0562,-0.0562,-0.0562,-0.0549,-0.0535,-0.0524,-0.0514,-0.0506,-0.0501,-0.0501,-0.0501,-0.0502,-0.0509,-0.0519,-0.0529,-0.0538,-0.0551,-0.0567,-0.0584,-0.0606,-0.0627,-0.0652,-0.0677,-0.0697,-0.0719,-0.0738,-0.0753,-0.0766,-0.0778,-0.0787,-0.0798,-0.0807,-0.0811,-0.0817,-0.0823,-0.0823,-0.0824,-0.0823,-0.0823,-0.0820,-0.0816,-0.0810,-0.0800,-0.0793,-0.0779,-0.0762,-0.0748,-0.0729,-0.0704,-0.0681,-0.0650,-0.0616,-0.0580,-0.0540,-0.0496,-0.0445,-0.0391,-0.0317,-0.0229,-0.0116,0.0067],
    w: [0.0300,0.0324,0.0348,0.0376,0.0407,0.0435,0.0463,0.0482,0.0498,0.0512,0.0521,0.0532,0.0551,0.0575,0.0593,0.0614,0.0627,0.0640,0.0651,0.0658,0.0667,0.0674,0.0679,0.0682,0.0686,0.0689,0.0693,0.0696,0.0700,0.0703,0.0707,0.0710,0.0713,0.0717,0.0720,0.0724,0.0727,0.0734,0.0740,0.0745,0.0746,0.0749,0.0749,0.0748,0.0745,0.0739,0.0731,0.0724,0.0710,0.0692,0.0680,0.0655,0.0636,0.0610,0.0583,0.0549,0.0514,0.0469,0.0407,0.0322,0.0223,0.0059],
  };
  for (const k of ["f", "b", "w"]) for (let pasada = 0; pasada < (k === "f" ? 3 : 6); pasada++) {      // suaviza el escalonado de los píxeles medidos
    const a = TZ[k], c = a.slice();
    for (let i = 1; i < a.length - 1; i++) a[i] = (c[i - 1] + 2 * c[i] + c[i + 1]) / 4;
  }
  const tabla = (a, y) => {          // Catmull-Rom sobre la tabla
    const fi = clamp(y / 0.004, 0, a.length - 1.0001), i = Math.floor(fi), u = fi - i;
    const p0 = a[Math.max(0, i - 1)], p1 = a[i], p2 = a[i + 1], p3 = a[Math.min(a.length - 1, i + 2)];
    return p1 + 0.5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0)));
  };
  const tramo = (y, pts) => { if (y <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) return mz(pts[i - 1][1], pts[i][1], sstep(0, 1, (y - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]))); return pts[pts.length - 1][1]; };
  const NF = [[0.05, 2.0], [0.1, 2.45], [0.135, 2.6], [0.2, 2.25]];           // ≥ 2: sin arista en el plano medio
  const AH = [[0.012, 0.3], [0.03, 0.28], [0.05, 0.18], [0.07, 0.07], [0.09, 0]];  // la mandíbula se estrecha hacia el mentón (V redondeada)
  const NB = [[0.05, 2.05], [0.1, 2.3]];
  const smaxK = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; };
  const sminK2 = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
  const mand = 1 + 0.06 * ro.mandibula + hv(21, 0.025), ment = 1 + 0.08 * ro.menton;
  function dSeccion(x, y, z) {
    const yy = clamp(y, 0, 0.244);
    let zf = tabla(TZ.f, yy), zb = tabla(TZ.b, yy), w = tabla(TZ.w, yy) * kW;
    w *= 1 + 0.035 * sstep(0.085, 0.06, yy);                                                           // cara inferior algo más llena (ref.)
    if (yy < 0.06) { const k = sstep(0.06, 0.03, yy); w *= mz(1, mand, k); zf += (ment - 1) * 0.06 * sstep(0.05, 0.03, yy) * sstep(0.008, 0.02, yy); }
    const zw = mz(0.4 * zf + 0.6 * zb, 0.02, sstep(0.1, 0.045, yy));
    const dz = z - zw, prof = dz > 0 ? zf - zw : zw - zb, n = dz > 0 ? tramo(yy, NF) : tramo(yy, NB);
    if (dz > 0 && yy < 0.09) w *= 1 - tramo(yy, AH) * Math.pow(clamp(dz / prof, 0, 1), 1.6);
    const s = Math.pow(Math.abs(x) / w, n) + Math.pow(Math.abs(dz) / prof, n);
    let d = (Math.pow(s, 1 / n) - 1) * Math.min(w, prof) * 0.85;
    d = smaxK(d, y - 0.2448, 0.005);                                                     // vértice
    // piso de la mandíbula: borde inferior del mentón (y ≈ 0,012) que sube hacia el ángulo (y ≈ 0,042, z ≈ 0,02)
    const yb = 0.012 + 0.03 * sstep(0.1, 0.02, z), wj = mz(0.017, 0.053, sstep(0.105, 0.025, z)) * kW * mand;
    const tF = clamp((Math.abs(x) / wj - 0.35) / 0.65, 0, 1.08), yF = 0.0105 + (yb - 0.0105) * tF * tF;   // mentón de base plana, no en punta
    return smaxK(d, yF - y, 0.015);
  }
  function dCuello(x, y, z) {
    const u = sstep(0.012, 0.055, y);
    const rx = mz(0.0575 * ancho, 0.0545 * kW, u), rz = mz(0.06, 0.062, u), zc = 0.006 * u;
    const d = (Math.hypot(x / rx, (z - zc) / rz) - 1) * Math.min(rx, rz);
    return smaxK(smaxK(d, -0.04 - y, 0.003), y - 0.1, 0.02);      // el tope queda dentro del cráneo
  }
  const NP = V3(0, 0.0755, 0.121);                                // la nariz escala desde su raíz
  const dElip = (x, y, z, cx, cy, cz, rx, ry, rz) => (Math.hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz) - 1) * Math.min(rx, ry, rz);
  const dSeg = (x, y, z, ax_, ay, az, bx, by, bz, ra, rb, ex) => {     // cono redondeado de A a B (ex: ensancha en x)
    const px = (x - ax_) / ex, py = y - ay, pz = z - az, vx = bx - ax_, vy = by - ay, vz = bz - az;
    const u = clamp((px * vx + py * vy + pz * vz) / (vx * vx + vy * vy + vz * vz), 0, 1);
    return Math.hypot(px - vx * u, py - vy * u, pz - vz * u) - mz(ra, rb, u);
  };
  function dNariz(x0, y0, z0) {
    const x = x0 / Math.sqrt(nl), y = NP.y + (y0 - NP.y) / nl, z = NP.z + (z0 - NP.z) / nl;
    // dorso recto y suave (nasion → supratip), punta redondeada ancha (no aguda), alas pequeñas, base algo respingada
    let d = dSeg(x, y, z, 0, 0.1262, 0.1155, 0, 0.0975, 0.1318, 0.0056, 0.0058, 1.45);
    d = sminK2(d, dElip(x, y, z, 0, 0.0893, 0.1338, 0.0086, 0.0088, 0.0086), 0.009);            // punta (≈ 0,142 al frente)
    d = sminK2(d, dElip(Math.abs(x), y, z, 0.0118, 0.0826, 0.1248, 0.0056, 0.0053, 0.0072), 0.0045); // alas
    d = sminK2(d, dSeg(x, y, z, 0, 0.0828, 0.1345, 0, 0.0786, 0.1284, 0.0034, 0.0036, 1.35), 0.005); // columela corta
    return d * Math.min(nl, Math.sqrt(nl));
  }
  function dCabezaN(x, y, z) {
    let d = dSeccion(x, y, z);
    if (y < 0.14) d = sminK2(d, dCuello(x, y, z), 0.024);
    if (z > 0.1 && y > 0.068 && y < 0.132 && Math.abs(x) < 0.035) d = sminK2(d, dNariz(x, y, z), 0.0035);
    return d;
  }
  function radioN(dx, dy, dz) {      // último cruce del rayo desde C con la superficie (estrellada desde C)
    const cx = H.C.x, cy = H.C.y, cz = H.C.z, PASO = 0.006;
    let ult = 0.05;
    for (let t = 0.05; t <= 0.205; t += PASO) if (dCabezaN(cx + t * dx, cy + t * dy, cz + t * dz) < 0) ult = t;
    let a = ult, b = ult + PASO;
    for (let i = 0; i < 10; i++) { const m = (a + b) / 2; if (dCabezaN(cx + m * dx, cy + m * dy, cz + m * dz) < 0) a = m; else b = m; }
    return (a + b) / 2;
  }
  function rasgosN(x, y, dz, z) {
    const fw = sstep(0.05, 0.42, dz), ax = Math.abs(x);
    let d = 0;
    if (ax > 0.004 && ax < 0.066 && Math.abs(y - yO) < 0.03 && dz > 0.2) {                     // órbita: la piel se hunde tras el globo (los párpados la tapan)
      const ex = ax - xO, ey = y - yO, m = sstep(1.0, 0.8, Math.hypot(ex / 0.0175, ey / 0.0128));
      if (m > 0) { const q = (rE + 0.0004) * (rE + 0.0004) - ex * ex - ey * ey, tz = zcOjo + (q > 0 ? Math.sqrt(q) : 0) - 0.0016, exc = z - tz; if (exc > 0) d -= exc * m / dz; }
      d -= 0.0012 * G2(ex - 0.003, ey - 0.0135, 0.012, 0.004) * fw;                             // hueco bajo el arco, sobre el pliegue
    }
    d += 0.0026 * G2(ax - 0.031, y - (yO + 0.0175), 0.021, 0.0062) * fw;                       // arco superciliar
    d += 0.0042 * G2(ax - 0.052, y - (yO - 0.027), 0.016, 0.012) * fw;                         // pómulos
    d -= 0.0018 * G2(ax - 0.05, y - (yO - 0.062), 0.013, 0.014) * fw;                          // mejilla bajo el pómulo
    d -= 0.0024 * G2(ax - 0.07, y - (yO + 0.024), 0.012, 0.018);                               // sienes
    d -= 0.0004 * G2(x, y - (yB + 0.011), 0.0035, 0.005) * fw;                                 // filtrum (suave)
    d += 0.0022 * G2(x, y - (yMe - 0.002), 0.012, 0.0095) * fw;                                // almohadilla del mentón (volumen propio)
    d += 0.0025 * G2(x, y - 0.004, 0.008, 0.009) * sstep(0.045, 0.06, z);                     // nuez
    {   // surco nasogeniano
      const ax0 = 0.0195, ay0 = yN - 0.006, bx = w0 + 0.007, by = yB - 0.004;
      const vx = bx - ax0, vy = by - ay0, L2 = vx * vx + vy * vy;
      const u = clamp(((ax - ax0) * vx + (y - ay0) * vy) / L2, 0, 1), px = ax0 + vx * u, py = ay0 + vy * u;
      const dd = Math.hypot(ax - px, y - py);
      d -= (0.0011 + 0.0022 * vejez) * Math.exp(-(dd * dd) / (2 * 0.003 * 0.003)) * fw;
    }
    d += 0.003 * vejez * G2(ax - 0.05, y - (yB - 0.016), 0.014, 0.014) * fw;                  // papada lateral
    d += 0.0016 * vejez * G2(ax - xO, y - (yO - 0.0135), 0.01, 0.0035) * fw;                  // bolsas bajo los ojos
    return d;
  }
  // z de la cara SIN rasgos en (x, y): centro del globo ocular a 16,5 mm tras ella (córnea ≈ 12 mm tras la glabela, como la referencia)
  const zBaseN = (x, y) => { const q = V3(x, y, H.C.z + 0.1), d_ = V3(); let pz = 0;
    for (let i = 0; i < 6; i++) { d_.set(q.x - H.C.x, q.y - H.C.y, q.z - H.C.z).normalize(); const r = radioN(d_.x, d_.y, d_.z);
      const px = H.C.x + r * d_.x, py = H.C.y + r * d_.y; pz = H.C.z + r * d_.z; q.x += x - px; q.y += y - py; q.z = pz; } return pz; };
  const zcOjo = NUEVA ? zBaseN(xO, yO) - 0.0165 : 0;
  // rasgos como desplazamiento radial sobre la superficie base (dz = componente frontal de la dirección)
  function rasgos(x, y, dz, z) {
    if (NUEVA) return rasgosN(x, y, dz, z === undefined ? 0.1 : z);
    const fw = sstep(0.05, 0.42, dz), ax = Math.abs(x);
    let d = 0;
    d -= 0.0072 * G2(ax - xO, y - yO, 0.0125, 0.0105) * fw;                                   // cuencas
    d += 0.0035 * G2(ax - 0.03, y - (yO + 0.021), 0.024, 0.007) * fw * (1 - 0.6 * nino);       // arco de las cejas
    d += 0.005 * G2(ax - 0.051, y - (yO - 0.027), 0.016, 0.015) * fw * (1 - 0.5 * nino);       // pómulos
    // nariz: puente que crece hacia la punta, punta redondeada y aletas
    if (fw > 0 && y < yO + 0.01 && y > yN - 0.02) {
      const t = clamp((yO + 0.004 - y) / (yO + 0.004 - yN), 0, 1);
      let h = nl * (0.0025 + 0.0155 * Math.pow(t, 1.4));
      if (y < yN) h *= Math.pow(clamp(1 - (yN - y) / (0.0135 * nl), 0, 1), 1.25);
      const wx = (0.0062 + 0.0042 * t) * Math.sqrt(nl);
      d += h * Math.exp(-(x / wx) * (x / wx)) * fw;
    }
    d += 0.0034 * nl * G2(x, y - (yN + 0.001), 0.0075 * Math.sqrt(nl), 0.0068) * fw;          // punta
    d += 0.0052 * nl * G2(ax - 0.0112 * Math.sqrt(nl), y - (yN - 0.0025), 0.0052, 0.0046) * fw; // aletas
    d += 0.0058 * G2(x, y - (yB + 0.004), 0.022, 0.016) * fw;                                 // hocico
    d += (0.0056 + 0.002 * ro.menton) * (1 - 0.45 * nino) * G2(x, y - yMe, 0.013, 0.0105) * fw; // mentón
    d += 0.0065 * nino * G2(ax - 0.047, y - (yB + 0.014), 0.02, 0.02) * fw;                   // mofletes de niño
    d += 0.003 * vejez * G2(ax - 0.05, y - (yB - 0.016), 0.014, 0.014) * fw;                  // papada lateral
    d += 0.0016 * vejez * G2(ax - xO, y - (yO - 0.0135), 0.01, 0.0035) * fw;                  // bolsas bajo los ojos
    // surco nasogeniano
    {
      const ax0 = 0.0165, ay0 = yN - 0.004, bx = w0 + 0.006, by = yB - 0.005;
      const vx = bx - ax0, vy = by - ay0, L2 = vx * vx + vy * vy;
      const u = clamp(((ax - ax0) * vx + (y - ay0) * vy) / L2, 0, 1), px = ax0 + vx * u, py = ay0 + vy * u;
      const dd = Math.hypot(ax - px, y - py);
      d -= (0.0012 + 0.0022 * vejez) * Math.exp(-(dd * dd) / (2 * 0.0028 * 0.0028)) * fw * (1 - nino);
    }
    d -= 0.0028 * G2(ax - 0.084, y - (yO + 0.024), 0.014, 0.018);                             // sienes
    return d;
  }
  function radioBase(dx, dy, dz) {
    const front = Math.max(0, dz);
    let ax = H.ax;
    if (dy < 0) ax *= 1 - H.jt * Math.pow(-dy, 2.1) * (0.45 + 0.55 * front);
    const ay = dy > 0 ? H.up : H.down * mz(0.56, 1, sstep(-0.45, 0.45, dz));     // detrás de la mandíbula la cabeza termina alto (nuca)
    let az = dz > 0 ? H.fr : H.bk;
    if (dz > 0 && dy < 0) az *= 1 + 0.13 * sstep(0.12, 0.5, -dy) * (1 - sstep(0.62, 0.9, -dy));     // mentón y labio inferior al frente
    if (dz > 0 && dy < -0.62) az *= 1 - H.bajoMenton * sstep(0.62, 0.99, -dy);
    const n = mz(H.n, H.nInf, sstep(0, 0.35, -dy));
    return Math.pow(Math.pow(Math.abs(dx / ax), n) + Math.pow(Math.abs(dy / ay), n) + Math.pow(Math.abs(dz / az), n), -1 / n);
  }
  const _d = V3(0, 0, 0);
  // MANDÍBULA: sólido propio (superelipsoide en U, cuadrado en los ángulos, estrecho en el mentón) unido a la cabeza con una
  // unión suave: el mentón queda bajo la glabela, con borde inferior marcado y separado del cuello
  const J = (() => {
    const k = 1 - 0.22 * nino, fem = typeof op.figura === "string" ? op.figura === "femenina" : (ropa.tipo === "vestido" || ["largo", "coleta", "mono", "bob"].includes(pelo.estilo));
    const ancho_ = (1 + (ancho - 1) * 0.6) * (fem ? 0.93 : 1) * (1 + 0.06 * ro.mandibula) * (1 + hv(21, 0.03));
    return { c: V3(0, yB - 0.02 * k, 0.034 + 0.004 * nino), ax: 0.051 * k * ancho_, ay: 0.035 * k, az: 0.085 * (1 - 0.08 * nino) * (1 + 0.04 * ro.menton + hv(22, 0.015)),
      bk: 0.05 * k, n: 2.25 + 0.35 * (1 - nino) * (fem ? 0.6 : 1), punta: 0.7 + 0.08 * nino - 0.06 * ro.menton };
  })();

  const dentroMandibula = (x, y, z) => {
    const u = z - J.c.z, uz = u > 0 ? u / J.az : u / J.bk;
    const axe = J.ax * (u > 0 ? 1 - J.punta * Math.pow(Math.min(1, uz), 2) : 1);
    const vy = (y - J.c.y) / (y > J.c.y ? J.ay * 1.6 : J.ay);       // arriba se funde con la mejilla; abajo, borde marcado
    return Math.pow(Math.abs(x / axe), J.n) + Math.pow(Math.abs(vy), J.n) + Math.pow(Math.abs(uz), J.n);
  };
  // superficie = nivel 1 de la unión suave (mínimo suave) de dos campos: cabeza (|p−C| / radio) y mandíbula; continua y sin pliegue
  const sminK = 0.22, smin = (a, b) => { const h = Math.max(sminK - Math.abs(a - b), 0) / sminK; return Math.min(a, b) - h * h * sminK / 4; };
  function radioUnion(dx, dy, dz) {
    if (NUEVA) return radioN(dx, dy, dz);
    const r0 = radioBase(dx, dy, dz);
    if (dy > 0.25) return r0;
    const g = (t) => smin(t / r0, Math.pow(Math.max(1e-9, dentroMandibula(H.C.x + t * dx, H.C.y + t * dy, H.C.z + t * dz)), 1 / J.n));
    let ult = 0.5 * r0;
    for (let t = 0.5 * r0; t <= 1.7 * r0; t += 0.005) if (g(t) < 1) ult = t;
    let a = ult, b = ult + 0.005;
    for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (g(m) < 1) a = m; else b = m; }
    return (a + b) / 2;
  }
  function puntoCabeza(dx, dy, dz, extra, out) {        // superficie en la dirección (unitaria) desde C; extra = m hacia fuera
    const r0 = radioUnion(dx, dy, dz);
    const x = H.C.x + r0 * dx, y = H.C.y + r0 * dy;
    const r = r0 + rasgos(x, y, dz, H.C.z + r0 * dz) + (extra || 0);
    return (out || V3()).set(H.C.x + r * dx, H.C.y + r * dy, H.C.z + r * dz);
  }
  // z de la cara en (x, y) (punto frontal): punto fijo sobre la dirección
  function zCara(x, y) {
    const q = V3(x, y, H.C.z + 0.1), p = V3();
    for (let i = 0; i < 7; i++) {
      _d.set(q.x - H.C.x, q.y - H.C.y, q.z - H.C.z).normalize();
      puntoCabeza(_d.x, _d.y, _d.z, 0, p);
      q.x += x - p.x; q.y += y - p.y; q.z = p.z;
    }
    return p.z;
  }
  // mandíbula: rotación alrededor de un eje cerca de las orejas; peso por zona (labio inferior y mentón = 1)
  const PIV = NUEVA ? V3(0, 0.108, 0.016) : V3(0, 0.112, -0.012), JAW = 7 * G;
  const pesoMandibula = (x, y, dz) => sstep(yB + 0.0015, yB - 0.0045, y) * sstep(-0.25, 0.35, dz) * (1 - sstep(0.075, 0.098, Math.abs(x)) * sstep(yB, yB + 0.03, y));
  const deltaMandibula = (x, y, z, out) => {        // desplazamiento con la boca abierta del todo (sin peso)
    const dy = y - PIV.y, dz = z - PIV.z, c = Math.cos(JAW), s = Math.sin(JAW);
    return out.set(0, dy * c - dz * s - dy, dy * s + dz * c - dz);
  };

  // ---------------------------------------------------------------- colores de la piel (rubor, arrugas, sombra de barba)
  const barba = op.barba ? Object.assign({ estilo: "corta" }, typeof op.barba === "string" ? { estilo: op.barba } : op.barba) : null;
  const cBarba = barba ? (barba.color !== undefined ? col(barba.color, "pelo") : cPelo.clone().multiplyScalar(0.85)) : null;
  const ROJO = new THREE.Color("#c4544a");
  const zonaBarba = (x, y, dz, estilo) => {        // 0…1: dónde crece la barba
    const ax = Math.abs(x), fw = sstep(-0.55, -0.1, dz);
    const labios = 1 - G2(x / (w0 + 0.008), y - yB, 1 / 1.25, 0.0072) * 1.25;
    const bigote = sstep(yB + 0.003, yB + 0.0062, y + 0.004 * Math.pow(ax / (w0 + 0.01), 2)) * sstep(yN - 0.0045, yN - 0.0085, y) * sstep(w0 + 0.011, w0 + 0.002, ax);
    const perilla = sstep(yB - 0.007, yB - 0.011, y) * sstep(0.024, 0.016, ax);
    const candado = Math.max(bigote, perilla, sstep(w0 + 0.012, w0 + 0.006, ax) * sstep(yB + 0.006, yB + 0.002, y) * sstep(yMe - 0.02, yMe - 0.012, y));
    const yBorde = yN - 0.004 - 0.011 * G2(ax - 0.047, 0, 0.014, 1) + 1.5 * Math.max(0, ax - 0.062);      // patilla → mejilla → bigote
    const completa = sstep(yBorde + 0.003, yBorde - 0.004, y) * fw * clamp(labios, 0, 1) * sstep(0.096, 0.083, ax);
    let m = { completa, corta: completa, sombra: completa, bigote, perilla, candado }[estilo] || 0;
    if (NUEVA) m *= sstep(-0.004, 0.012, y);              // la malla nueva sigue en el cuello: la barba termina bajo la mandíbula
    if (estilo === "corta" || estilo === "sombra") return clamp(m, 0, 1) * (0.85 + 0.15 * sstep(yN, yB, y));
    return clamp(m, 0, 1);
  };
  function colorPiel(x, y, z, dz) {
    const c = cPiel.clone(), ax = Math.abs(x), fw = sstep(0.05, 0.4, dz);
    c.lerp(ROJO, (0.1 + 0.06 * nino) * G2(ax - 0.048, y - (yB + 0.017), 0.016, 0.014) * fw);        // mejillas
    c.lerp(ROJO, 0.08 * G2(x, y - yN, 0.009, 0.009) * fw);                                          // punta de la nariz
    c.multiplyScalar(1 - 0.07 * G2(ax - xO, y - yO, 0.016, 0.012) * fw);                           // cuencas
    c.multiplyScalar(1 + (NUEVA ? 0.08 : 0.2) * sstep(yN, yMe - 0.01, y) * sstep(-0.2, 0.5, dz));                      // la mandíbula mira abajo: compensa la penumbra
    if (NUEVA) c.multiplyScalar(1 - 0.3 * G2(ax - 0.0062 * Math.sqrt(nl), y - (0.0812 + (nl - 1) * 0.004), 0.0022, 0.0013) * sstep(0.124, 0.13, z));   // fosas nasales (apenas)
    if (vejez + madurez > 0) {
      const k = 0.1 * madurez + 0.16 * vejez;
      for (const yy of [yO + 0.032, yO + 0.042, yO + 0.052]) c.multiplyScalar(1 - k * G2(0, y - yy - 0.002 * Math.cos(x * 40), 1, 0.0014) * sstep(0.05, 0.02, ax) * fw);
      for (const a of [-0.35, 0, 0.35]) {                                                          // patas de gallo
        const cx = xO + 0.018, cy = yO + a * 0.008, ux = Math.cos(a), uy = Math.sin(a);
        const px = ax - cx, py = y - cy, along = px * ux + py * uy, perp = -px * uy + py * ux;
        c.multiplyScalar(1 - k * 0.9 * Math.exp(-perp * perp / (2 * 0.0012 * 0.0012)) * sstep(-0.001, 0.003, along) * sstep(0.014, 0.006, along));
      }
    }
    if (barba) {
      const zb = zonaBarba(x, y, dz, barba.estilo);
      c.lerp(cBarba, ({ sombra: 0.38, corta: 0.72 }[barba.estilo] || 0.3) * zb);
    }
    return c;
  }

  // ---------------------------------------------------------------- malla de la cabeza (rejilla polar con más densidad en la cara)
  function rejillaCabeza(nr, nc, conRasgos) {
    // θ (desde +y) denso entre 55° y 150°; φ (0 = frente) denso al frente (cúbica)
    const thetas = [];
    for (let i = 0; i <= nr; i++) {
      const u = i / nr;
      const a = 0.16, b = 0.84;     // tramos
      let th;
      if (u < a) th = (u / a) * 55;
      else if (u < b) th = 55 + ((u - a) / (b - a)) * 95;
      else th = 150 + ((u - b) / (1 - b)) * 30;
      thetas.push(th * G);
    }
    const phis = [];
    for (let j = 0; j <= nc; j++) { const u = (j / nc) * 2 - 1; phis.push(Math.PI * (0.32 * u + 0.68 * u * u * u) + Math.PI); }   // costura atrás
    const n = (nr + 1) * (nc + 1), pos = new Float32Array(n * 3), colr = new Float32Array(n * 3);
    const jaw = new Float32Array(n * 3), mej = new Float32Array(n * 3);
    const p = V3(), dm = V3();
    let k = 0;
    for (let i = 0; i <= nr; i++) for (let j = 0; j <= nc; j++, k++) {
      const th = thetas[i], ph = phis[j] - Math.PI;
      const dx = Math.sin(th) * Math.sin(ph), dy = Math.cos(th), dz = Math.sin(th) * Math.cos(ph);
      puntoCabeza(dx, dy, dz, conRasgos ? 0 : -rasgos(0, 0, -1), p);
      pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z;
      const c = colorPiel(p.x, p.y, p.z, dz); colr[k * 3] = c.r; colr[k * 3 + 1] = c.g; colr[k * 3 + 2] = c.b;
      const w = pesoMandibula(p.x, p.y, dz);
      if (w > 0) { deltaMandibula(p.x, p.y, p.z, dm); jaw[k * 3] = 0; jaw[k * 3 + 1] = dm.y * w; jaw[k * 3 + 2] = dm.z * w; }
      const wm = G2(Math.abs(p.x) - 0.045, p.y - (yB + 0.02), 0.017, 0.015) * sstep(0.1, 0.4, dz) + 0.6 * G2(Math.abs(p.x) - (w0 + 0.004), p.y - yB, 0.007, 0.007) * sstep(0.1, 0.4, dz);
      mej[k * 3] = Math.sign(p.x) * 0.0012 * wm; mej[k * 3 + 1] = 0.0042 * wm; mej[k * 3 + 2] = 0.0022 * wm;
    }
    const idx = [];
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
      const a = i * (nc + 1) + j, b = a + 1, c = a + nc + 1, d = c + 1;
      if (i > 0) idx.push(a, c, b);
      if (i < nr - 1) idx.push(b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(colr, 3));
    g.setIndex(idx); g.computeVertexNormals(); K.soldar(g, 2e4);
    g.morphAttributes.position = [new THREE.BufferAttribute(jaw, 3), new THREE.BufferAttribute(mej, 3)];
    g.morphTargetsRelative = true;
    return g;
  }
  // oreja: elipsoide aplanado con la concha hundida y el borde (hélix) marcado
  function geoOreja(s, segs) {
    const g = new THREE.SphereGeometry(1, segs, Math.round(segs * 0.75)), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const rho = Math.hypot(y, z);
      if (x > 0) x -= 1.05 * Math.max(0, 1 - Math.pow(rho / 0.82, 2)) * (1 - 0.35 * sstep(-0.4, 0.4, y));   // concha
      x *= 0.0068; z *= 0.0185 * (y < -0.4 ? 0.82 : 1);                                               // lóbulo más estrecho
      y *= 0.031 * (1 - 0.12 * nino) * (1 + 0.08 * vejez);
      P.setXYZ(i, s * x, y, z);
    }
    g.computeVertexNormals();
    return g;
  }

  // oreja de la cabeza NUEVA: contorno de oreja (alto 64 mm, lóbulo estrecho) con hélix enrollado, escafa, antihélix, concha
  // honda, trago y lóbulo; dorso plano que se apoya en el cráneo. Local: +x afuera, +z hacia la cara, +y arriba.
  function geoOrejaN(s, segs) {
    const g = new THREE.SphereGeometry(1, segs, Math.round(segs * 0.8)), P = g.attributes.position;
    const alto_ = 0.032 * (1 + 0.08 * vejez);
    for (let i = 0; i < P.count; i++) {
      const sx = P.getX(i), y = P.getY(i), z = P.getZ(i), rho = Math.min(1, Math.hypot(y, z));
      const borde = Math.pow(Math.max(0, 1 - rho * rho), 0.28);
      let h;
      if (sx >= 0) {
        const lob = sstep(-0.5, -0.7, y);
        h = 0.0011 + 0.0034 * Math.exp(-Math.pow((rho - 0.88) / 0.07, 2)) * (1 - 0.7 * lob) * (1 - 0.75 * sstep(0.2, 0.5, z) * sstep(0.1, -0.3, y));   // hélix (abierto abajo-delante)
        h += 0.0026 * Math.exp(-Math.pow((rho - 0.6) / 0.075, 2)) * sstep(-0.35, -0.05, y + 0.4 * z) * (1 - lob);      // antihélix
        h -= 0.0036 * G2(z - 0.12, y + 0.12, 0.27, 0.3) * (1 - lob);                                                   // concha
        h += 0.0032 * G2(z - 0.62, y + 0.18, 0.11, 0.13);                                                              // trago
        h = mz(h, 0.0026, lob) * borde;
      } else h = -0.0024 * borde;
      const ancho_ = mz(0.0172, 0.0105, sstep(-0.35, -0.85, y)) * (1 + 0.06 * Math.max(0, y));
      P.setXYZ(i, s * h, y * alto_, z * ancho_ + 0.003 * sstep(-0.4, -0.9, y));
    }
    if (s < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t_ = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t_; } }
    g.computeVertexNormals();
    return g;
  }

  // párpados de la cabeza NUEVA: dos parches (superior e inferior) por ojo, de la línea de pestañas (sobre el globo, almendrada:
  // canto interno más bajo, externo más alto, pico del superior hacia dentro) hasta un anillo que se funde con la piel; el superior
  // tiene grosor y pliegue. Se rehacen con la apertura (parpadeo y expresiones), sin girar casquetes.
  let ZO = null;
  const zPielOjo = (ax, y) => {          // z de la piel alrededor del ojo (tabla; la cara es simétrica)
    if (!ZO) {
      ZO = { x0: xO - 0.03, y0: yO - 0.025, d: 0.0015, nx: 41, ny: 35, z: null }; ZO.z = new Float32Array(ZO.nx * ZO.ny);
      for (let i = 0; i < ZO.ny; i++) for (let j = 0; j < ZO.nx; j++) ZO.z[i * ZO.nx + j] = zCara(ZO.x0 + j * ZO.d, ZO.y0 + i * ZO.d);
    }
    const fx = clamp((ax - ZO.x0) / ZO.d, 0, ZO.nx - 1.001), fy = clamp((y - ZO.y0) / ZO.d, 0, ZO.ny - 1.001);
    const j = Math.floor(fx), i = Math.floor(fy), u = fx - j, v = fy - i, Z = ZO.z, n = ZO.nx;
    return mz(mz(Z[i * n + j], Z[i * n + j + 1], u), mz(Z[(i + 1) * n + j], Z[(i + 1) * n + j + 1], u), v);
  };
  function crearParpadosN(s, nu, alto) {
    const VS = alto ? [-0.07, 0, 0.06, 0.15, 0.27, 0.4, 0.53, 0.66, 0.8, 1] : [-0.07, 0, 0.3, 0.65, 1];
    const nv = VS.length, fila = nu + 1, nP = fila * nv, n = 2 * nP;
    const pos = new Float32Array(n * 3), colr = new Float32Array(n * 3), idx = [];
    for (let l = 0; l < 2; l++) for (let r = 0; r < nv - 1; r++) for (let k = 0; k < nu; k++) {
      const a = l * nP + r * fila + k, b = a + 1, c = a + fila, d = c + 1; idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(colr, 3)); g.setIndex(idx);
    const grupo = new THREE.Group(), m = K.malla(g, mParp, false); m.frustumCulled = false; grupo.add(m);
    const E = V3(s * xO, yO, zcOjo), R = rE;
    const am = -s * 60 * G, al = s * 71 * G, bm = -2 * G, bl = 4.5 * G;
    const sph = (a, b, rr, out) => out.set(E.x + rr * Math.sin(a) * Math.cos(b), E.y + rr * Math.sin(b), E.z + rr * Math.cos(a) * Math.cos(b));
    // carúncula (lagrimal) en el canto interno
    const car = new THREE.Mesh(new THREE.SphereGeometry(0.0021, 10, 8), K.mat("piel", cPiel.clone().lerp(new THREE.Color("#c86a64"), 0.45)));
    sph(am * 0.9, bm - 1.5 * G, R + 0.0002, car.position); car.scale.set(0.75, 1, 0.8); grupo.add(car);
    const M = V3(), T = V3();
    let clave = "", conColor = false;
    function actualizar(aU, aL, roll) {
      const c_ = [aU.toFixed(2), aL.toFixed(2), roll.toFixed(3)].join();
      if (c_ === clave) return; clave = c_;
      for (let l = 0; l < 2; l++) {
        const sup = l === 0, aMid = (sup ? aU : aL) * G, pk = sup ? 0.42 : 0.56;
        for (let k = 0; k <= nu; k++) {
          const u = k / nu, a = mz(am, al, u), base = mz(bm, bl, u);
          const uw = u < pk ? 0.5 * u / pk : 0.5 + 0.5 * (u - pk) / (1 - pk);
          let b = base + (aMid - mz(bm, bl, pk)) * Math.pow(Math.sin(Math.PI * uw), sup ? 0.72 : 0.9);
          b += roll * (u - 0.5) * 1.4;
          // el anillo exterior sale de la apertura de reposo (no de la actual): al cerrar, el párpado se estira sin darse vuelta
          const bR = base + ((sup ? 20 : -29) * G - mz(bm, bl, pk)) * Math.pow(Math.sin(Math.PI * uw), sup ? 0.72 : 0.9);
          sph(a, bR, R + (sup ? 0.0013 : 0.001), M);
          const ex = M.x - E.x, ey = M.y - E.y, len = Math.hypot(ex, ey) || 1e-6;
          sph(a, b, R + (sup ? 0.0013 : 0.001), M);
          const ext = (sup ? 0.0108 : 0.0094) * (0.66 + 0.34 * Math.sin(Math.PI * u));
          const rx = E.x + ex / len * (len + ext), ry = E.y + ey / len * (len + ext);
          for (let r = 0; r < nv; r++) {
            const v = VS[r], i = l * nP + r * fila + k;
            if (v < 0) sph(a, b + (sup ? -3.5 : 3.5) * G, R + 0.0002, T);         // canto del párpado: se mete sobre el globo
            else {
              const x = mz(M.x, rx, Math.pow(v, 1.1)), y = mz(M.y, ry, Math.pow(v, 1.1)), dx = x - E.x, dy = y - E.y;
              const th = sup ? 0.0013 + 0.0011 * sstep(0, 0.35, v) : 0.001 + 0.0004 * sstep(0, 0.5, v);
              const q = (R + th) * (R + th) - dx * dx - dy * dy, zs = E.z + (q > 0 ? Math.sqrt(q) : 0);
              const zt = zPielOjo(Math.abs(x), y);
              let z = mz(zs, zt, sstep(sup ? 0.4 : 0.3, 1, v));
              if (sup) z -= 0.0007 * Math.exp(-Math.pow((v - 0.45) / 0.08, 2));                // pliegue
              else z += 0.0005 * Math.exp(-Math.pow((v - 0.55) / 0.15, 2));                    // leve bolsa
              z = v >= 1 ? zt - 0.0002 : Math.max(z, zt + 0.0011 * Math.pow(1 - v, 0.6));        // sin z-fighting con la piel
              T.set(x, y, z);
            }
            pos[i * 3] = T.x; pos[i * 3 + 1] = T.y; pos[i * 3 + 2] = T.z;
            if (!conColor) {
              const cp = colorPiel(T.x, T.y, T.z, 0.9), lin = new THREE.Color("#140d0b");
              const w = sup ? (v <= 0 ? 0.9 : v < 0.1 ? 0.45 : 0) : (v < 0 ? 0.2 : v <= 0 ? 0.35 : 0);
              if (!sup && v < 0) cp.lerp(new THREE.Color("#c98a82"), 0.4);
              cp.lerp(lin, w); colr[i * 3] = cp.r; colr[i * 3 + 1] = cp.g; colr[i * 3 + 2] = cp.b;
            }
          }
        }
      }
      if (!conColor) { conColor = true; g.attributes.color.needsUpdate = true; }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
      // hacia el anillo exterior, la normal pasa a ser la de la piel: sin costura de luz con la cara
      const N = g.attributes.normal.array, h_ = 0.0012;
      for (let l = 0; l < 2; l++) for (let r = 0; r < nv; r++) {
        const w = sstep(0.35, 1, VS[r]); if (w <= 0) continue;
        for (let k = 0; k <= nu; k++) {
          const i = l * nP + r * fila + k, x = pos[i * 3], y = pos[i * 3 + 1], ax = Math.abs(x), sx = Math.sign(x) || 1;
          const gx = (zPielOjo(ax + h_, y) - zPielOjo(ax - h_, y)) / (2 * h_) * sx, gy = (zPielOjo(ax, y + h_) - zPielOjo(ax, y - h_)) / (2 * h_);
          const il = 1 / Math.hypot(gx, gy, 1), sgn = N[i * 3 + 2] >= 0 ? 1 : -1;
          T.set(mz(N[i * 3], -gx * il * sgn, w), mz(N[i * 3 + 1], -gy * il * sgn, w), mz(N[i * 3 + 2], il * sgn, w)).normalize();
          N[i * 3] = T.x; N[i * 3 + 1] = T.y; N[i * 3 + 2] = T.z;
        }
      }
      g.attributes.normal.needsUpdate = true;
    }
    actualizar(22, -31, 0);
    return { s, malla: grupo, actualizar };
  }

  // ---------------------------------------------------------------- piezas de la cara (por nivel de detalle)
  const nivel = { alto: null, bajo: null };
  const cOjoIris = op.ojos ? col(op.ojos) : new THREE.Color(((typeof op.piel === "number" && op.piel >= 3) ? ["#2e1c12", "#3b2416", "#4a2e1a"] : ["#3b2416", "#5a3a22", "#6b5a2e", "#4b6878", "#46643f", "#3b2416"])[Math.floor(K.hash(17, op.semilla | 0) * ((typeof op.piel === "number" && op.piel >= 3) ? 3 : 6))]);
  const mOjo = K.mat("ojo", "#ffffff", { vertexColors: true });
  const mParp = K.mat("piel", "#ffffff", { vertexColors: true, side: THREE.DoubleSide });
  const cCeja = cPeloBase.clone().lerp(GRIS, canas * 0.6).multiplyScalar(pelo.estilo === "calvo" || pelo.estilo === "rapado" ? 0.8 : 0.82);
  const mCeja = K.mat("pelo", cCeja);
  const cLabio = cPiel.clone().lerp(new THREE.Color("#a8463f"), 0.42 - 0.1 * (typeof op.piel === "number" ? op.piel / 5 : 0)).multiplyScalar(0.92);
  // ojo: esfera con el polo al frente; color por ángulo (pupila, iris con anillo, esclerótica) y córnea abombada
  function geoOjo(segs) {
    const g = new THREE.SphereGeometry(rE, segs, Math.round(segs * 0.7)); g.rotateX(Math.PI / 2);
    const P = g.attributes.position, c = new Float32Array(P.count * 3);
    const BL = new THREE.Color("#f1ede6"), RO = new THREE.Color("#e8c9c0"), PU = new THREE.Color("#060607");
    const IR = cOjoIris, IRo = cOjoIris.clone().multiplyScalar(0.45), IRc = cOjoIris.clone().lerp(new THREE.Color("#ffffff"), 0.18);
    const aI = NUEVA ? 0.5 : 0.64, aP = NUEVA ? 0.165 : 0.27 * (1 + 0.1 * nino);       // iris de ~12 mm y pupila de ~4 mm en la cabeza nueva
    for (let i = 0; i < P.count; i++) {
      const v = V3(P.getX(i), P.getY(i), P.getZ(i)), a = Math.acos(clamp(v.z / rE, -1, 1));
      let k;
      if (a < aP) k = PU;
      else if (a < aI) { const u = (a - aP) / (aI - aP); k = IRc.clone().lerp(IR, sstep(0, 0.45, u)).lerp(IRo, sstep(0.72, 1, u)); }
      else k = BL.clone().lerp(RO, sstep(1.4, 2.0, a));
      if (a < aI) v.multiplyScalar(1 + 0.07 * Math.pow(1 - a / aI, 2));
      P.setXYZ(i, v.x, v.y, v.z); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
    return g;
  }
  // párpado: casquete (mitad superior o inferior) con la línea de pestañas oscura junto al borde
  function geoParpado(r, sup_, segs) {
    const g = new THREE.SphereGeometry(r, segs, Math.round(segs / 2), 0, Math.PI * 2, sup_ ? 0 : Math.PI / 2, Math.PI / 2);
    const P = g.attributes.position, c = new Float32Array(P.count * 3);
    const piel = cPiel.clone().lerp(ROJO, 0.05).multiplyScalar(0.95), lin = new THREE.Color("#120c0a");
    for (let i = 0; i < P.count; i++) {
      const a = Math.abs(Math.asin(clamp(P.getY(i) / r, -1, 1)));       // 0 en el borde
      const front = sstep(-0.3, 0.6, P.getZ(i) / r);
      const k = piel.clone().lerp(lin, (sup_ ? 0.95 : 0.5) * sstep(sup_ ? 0.3 : 0.16, sup_ ? 0.08 : 0.02, a) * front);
      c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return g;
  }
  // barrido: tubo de sección elíptica por puntos (cejas, coleta…); actualizar(pts, rad) lo rehace sin reservar memoria
  function barrido(n, lados, ref) {
    const pos = new Float32Array((n * lados + 2) * 3), idx = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < lados; j++) {
      const a = i * lados + j, b = i * lados + (j + 1) % lados, c = a + lados, d = b + lados; idx.push(a, b, c, b, d, c);
    }
    const c0 = n * lados, c1 = c0 + 1;
    for (let j = 0; j < lados; j++) { idx.push(c0, (j + 1) % lados, j); idx.push(c1, (n - 1) * lados + j, (n - 1) * lados + (j + 1) % lados); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    const T = V3(), N1 = V3(), N2 = V3(), R = ref.clone();
    g.actualizar = (pts, rad) => {
      for (let i = 0; i < n; i++) {
        T.copy(pts[Math.min(n - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
        N1.copy(R).addScaledVector(T, -R.dot(T)).normalize(); N2.crossVectors(T, N1);
        const [ra, rb] = rad[i];
        for (let j = 0; j < lados; j++) {
          const a = (j / lados) * Math.PI * 2, k = (i * lados + j) * 3;
          pos[k] = pts[i].x + N1.x * Math.cos(a) * ra + N2.x * Math.sin(a) * rb;
          pos[k + 1] = pts[i].y + N1.y * Math.cos(a) * ra + N2.y * Math.sin(a) * rb;
          pos[k + 2] = pts[i].z + N1.z * Math.cos(a) * ra + N2.z * Math.sin(a) * rb;
        }
      }
      pos.set([pts[0].x, pts[0].y, pts[0].z], c0 * 3); pos.set([pts[n - 1].x, pts[n - 1].y, pts[n - 1].z], c1 * 3);
      g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
    };
    return g;
  }

  // ---------------------------------------------------------------- boca (malla viva: labios + cavidad con dientes y lengua)
  // Tabla de z de la piel alrededor de la boca (sin el hueco): rejilla bilineal
  const ZT = { x0: -0.045, y0: yB - 0.034, dx: 0.003, dy: 0.0025, nx: 31, ny: 24, z: null };
  ZT.z = new Float32Array(ZT.nx * ZT.ny);
  for (let i = 0; i < ZT.ny; i++) for (let j = 0; j < ZT.nx; j++) ZT.z[i * ZT.nx + j] = zCara(ZT.x0 + j * ZT.dx, ZT.y0 + i * ZT.dy);
  const zPiel = (x, y) => {
    const fx = clamp((x - ZT.x0) / ZT.dx, 0, ZT.nx - 1.001), fy = clamp((y - ZT.y0) / ZT.dy, 0, ZT.ny - 1.001);
    const j = Math.floor(fx), i = Math.floor(fy), u = fx - j, v = fy - i, Z = ZT.z, n = ZT.nx;
    return mz(mz(Z[i * n + j], Z[i * n + j + 1], u), mz(Z[(i + 1) * n + j], Z[(i + 1) * n + j + 1], u), v);
  };
  function crearBoca(N, anillos) {
    const S = [1, 0.86, 0.7, 0.5, 0.26, 0].slice(6 - anillos);           // anillos de la cavidad (1 = borde)
    if (S[0] !== 1) S.unshift(1);
    const nL = 3 * N, nC = (S.length - 1) * N + 1, nV = nL + nC;
    const pos = new Float32Array(nV * 3), colr = new Float32Array(nV * 3), idx = [];
    for (let r = 0; r < 2; r++) for (let k = 0; k < N; k++) {                 // labios: interior → medio → exterior
      const a = r * N + k, b = r * N + (k + 1) % N, c = a + N, d = b + N; idx.push(a, c, b, b, c, d);
    }
    for (let r = 0; r < S.length - 2; r++) for (let k = 0; k < N; k++) {     // cavidad
      const a = nL + r * N + k, b = nL + r * N + (k + 1) % N, c = a + N, d = b + N; idx.push(a, b, c, b, d, c);
    }
    const centro = nL + (S.length - 1) * N;
    for (let k = 0; k < N; k++) { const a = nL + (S.length - 2) * N + k, b = nL + (S.length - 2) * N + (k + 1) % N; idx.push(a, b, centro); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(colr, 3)); g.setIndex(idx);
    const m = K.malla(g, mPielV, false); m.frustumCulled = false;
    const DI = new THREE.Color("#fbf8f2"), OS = new THREE.Color("#2a0e10"), LE = new THREE.Color("#9a4a4a"), LI = cLabio, LIi = cLabio.clone().multiplyScalar(0.8);
    const tmp = V3(), pre = [], fin = [];
    for (let i = 0; i < nV; i++) { pre.push(V3()); fin.push(V3()); }
    let ultima = "";
    const aplicar = (q, abre) => {                                  // q: parámetros de forma; abre: mandíbula 0…1
      const clave = [abre, q.ancho, q.comI, q.comD, q.redonda, q.dientes, q.aprieta, q.labioInf].join();
      if (clave === ultima) return; ultima = clave;
      const red = clamp(q.redonda, 0, 1), apr = clamp(q.aprieta, 0, 1), die = clamp(q.dientes, 0, 1);
      const wI = w0 * (1 + q.ancho) * (1 - 0.3 * red);
      const hu = (0.0005 + 0.0016 * abre + 0.0026 * die * (1 - apr) + 0.0012 * red * (0.4 + abre)) * (1 - 0.8 * apr);
      const hl = (0.0005 + 0.0012 * abre + 0.0012 * red + 0.0011 * q.labioInf) * (1 - 0.8 * apr);
      const kLu = NUEVA ? 1.2 : 1, kLl = NUEVA ? 1.3 : 1, kB = NUEVA ? 1.55 : 1;        // labios con volumen en la cabeza nueva (ref.: 7 y 10 mm)
      const tU = kLu * 0.0056 * (1 - 0.4 * apr) * (1 + 0.2 * red), tL = kLl * 0.0072 * (1 - 0.4 * apr) * (1 + 0.25 * red) * (1 + 0.12 * q.labioInf);
      for (let k = 0; k < N; k++) {
        const a = (k / N) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), arriba = sn >= 0;
        const com = (c > 0 ? q.comI : q.comD) * Math.pow(Math.abs(c), 1.7);
        const xi = c * wI * (1 - 0.12 * red * (1 - Math.abs(c)));
        const yi = yB + (arriba ? hu * Math.pow(sn, 0.85) : -hl * Math.pow(-sn, 0.85)) + com;
        const grosor = Math.pow(clamp(1 - Math.pow(Math.abs(c), 2.4), 0.02, 1), 0.55);
        let yo = yi + (arriba ? tU : -tL) * grosor;
        if (arriba) yo += 0.0008 * G2(Math.abs(xi) - 0.0055, 0, 0.003, 1) - 0.0006 * G2(xi, 0, 0.0022, 1);
        const xo = c * (wI + 0.0016 * (1 - Math.abs(sn)) + 0.0012 * red);
        const ym = mz(yi, yo, 0.5), xm = mz(xi, xo, 0.5);
        const bul = kB * (arriba ? 0.0032 : 0.0038) * (1 - 0.3 * apr) + 0.0032 * red;
        pre[k].set(xi, yi, zPiel(xi, yi) + 0.0011 + 0.0012 * red);
        pre[N + k].set(xm, ym, zPiel(xm, ym) + bul * grosor + 0.0004);
        pre[2 * N + k].set(xo, yo, zPiel(xo, yo) + 0.0003);
      }
      // cavidad: del borde interior hacia el centro, un poco por delante de la piel
      const cy = yB + (hu - hl) * 0.5;
      for (let r = 0; r < S.length; r++) for (let k = 0; k < (r === S.length - 1 ? 1 : N); k++) {
        const i = nL + r * N + k, e = pre[k], s = S[r];
        const x = r === S.length - 1 ? 0 : e.x * s, y = r === S.length - 1 ? cy : mz(cy, e.y, s);
        pre[i].set(x, y, zPiel(x, y) + 0.0008 - 0.0004 * (1 - s));
      }
      // mandíbula: lo de abajo gira con ella (mismo peso que la malla de la cabeza)
      for (let i = 0; i < nV; i++) {
        const p = pre[i];
        let w;
        if (i < nL) { const sn = Math.sin(((i % N) / N) * Math.PI * 2); w = sn < 0 ? Math.pow(-sn, 0.3) : 0; }
        else w = sstep(cy + 0.0004, cy - 0.0016, p.y);
        w *= abre;
        fin[i].copy(p);
        if (w > 0) { deltaMandibula(p.x, p.y, p.z, tmp); fin[i].y += tmp.y * w; fin[i].z += tmp.z * w; }
        pos[i * 3] = fin[i].x; pos[i * 3 + 1] = fin[i].y; pos[i * 3 + 2] = fin[i].z;
      }
      // colores: labios; en la cavidad dientes de arriba (fijos al cráneo), de abajo (con la mandíbula), lengua y fondo
      for (let i = 0; i < nV; i++) {
        let k;
        if (i < nL) k = i < N ? LIi : LI;
        else {
          const p = pre[i], yf = fin[i].y, ax = Math.abs(p.x);
          const ab = hu + hl + 0.012 * abre > 0.0026, yTope = yB + hu * 0.8;
          const sup_ = ab && yf > yTope - 0.0034 - 0.0012 * die && ax < 0.0165 * (wI / w0);
          const inf = ab && abre > 0.2 && p.y < yB - hl * 0.6 && p.y > yB - hl - 0.0016 && ax < 0.0135 * (wI / w0);
          k = sup_ ? DI : inf ? DI.clone().multiplyScalar(0.9) : (p.y < yB - hl - 0.0005 && abre > 0.3 ? LE : OS);
        }
        colr[i * 3] = k.r; colr[i * 3 + 1] = k.g; colr[i * 3 + 2] = k.b;
      }
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals();
    };
    return { malla: m, aplicar };
  }

  // ---------------------------------------------------------------- pelo: casquete con volumen, mechones y nacimiento por estilo
  const est = pelo.estilo;
  const ESTILOS = {   // t0 grosor base, tv volumen arriba, fl flequillo, cr mechones, raya φ (°) o null
    corto: { t0: 0.0085, tv: 0.013, fl: 0.011, cr: 0.0022, raya: 26, linea: "normal" },
    largo: { t0: 0.0085, tv: 0.009, fl: 0.004, cr: 0.0018, raya: 0, linea: "normal" },
    coleta: { t0: 0.0045, tv: 0.004, fl: 0, cr: 0.0011, raya: null, linea: "normal" },
    mono: { t0: 0.0045, tv: 0.004, fl: 0, cr: 0.0011, raya: null, linea: "normal" },
    rizado: { t0: 0.012, tv: 0.012, fl: 0.004, cr: 0.002, raya: null, linea: "normal" },
    afro: { t0: 0.034, tv: 0.028, fl: 0.006, cr: 0.003, raya: null, linea: "normal" },
    entradas: { t0: 0.0055, tv: 0.0015, fl: 0, cr: 0.0018, raya: null, linea: "entradas" },
    rapado: { t0: 0.0022, tv: 0.0008, fl: 0, cr: 0.0002, raya: null, linea: "normal" },
    bob: { t0: 0.009, tv: 0.009, fl: 0.009, cr: 0.0018, raya: -20, linea: "normal" },
  };
  const E = ESTILOS[est] || null;
  // nacimiento del pelo: θ (°) por φ (°): frente, sienes, patillas, sobre la oreja, detrás, nuca
  const lineaPelo = (phiDeg, tipo) => {
    const a = Math.abs(((phiDeg + 540) % 360) - 180);
    const T = tipo === "entradas" ? [[0, 30 + 8 * (1 - vejez)], [28, 22], [52, 46], [72, 84], [92, 84], [115, 98], [150, 118], [180, 122]]
      : [[0, 47 + 3 * nino], [28, 51], [50, 64], [66, 84], [80, 80], [100, 84], [122, 104], [150, 122], [180, 126]];
    for (let i = 1; i < T.length; i++) if (a <= T[i][0]) { const u = (a - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return mz(T[i - 1][1], T[i][1], sstep(0, 1, u)); }
    return T[T.length - 1][1];
  };
  const ruido = (a, b, sem) => {         // suave y determinista (suma de senos con fases por semilla)
    let v = 0;
    for (let k = 0; k < 3; k++) v += Math.sin(a * (1.7 + k * 1.3) + K.hash(k, sem) * 6.28 + b * (0.9 + k)) / (k + 1);
    return v / 1.8;
  };
  function geoPelo(nr, nc) {
    if (!E) return null;
    const gorra = !!acc.gorra;
    const n = (nr + 1) * (nc + 1), pos = new Float32Array(n * 3), p = V3();
    let k = 0;
    for (let i = 0; i <= nr; i++) for (let j = 0; j <= nc; j++, k++) {
      const u = i / nr, ph = (j / nc) * 360 - 180, phR = ph * G, phiDeg = ph;
      const thH = lineaPelo(phiDeg, E.linea) + (E.fl > 0 ? 3 * sstep(50, 30, Math.abs(ph)) : 0);
      const th = Math.pow(u, 0.9) * thH * G;
      const dx = Math.sin(th) * Math.sin(phR), dy = Math.cos(th), dz = Math.sin(th) * Math.cos(phR);
      let t = E.t0 + E.tv * (1 - u * u);
      t += E.cr * (0.5 + 0.5 * Math.sin(phR * (est === "rizado" || est === "afro" ? 15 : 22) + ruido(phR * 3, u * 4, op.semilla + 7) * 2.2)) * sstep(0.08, 0.3, u);
      if (E.fl > 0) t += E.fl * G2(ph - (E.raya || 0) * 0.3, u - 0.84, 40, 0.13) * sstep(78, 52, Math.abs(ph));
      if (E.raya !== null && E.raya !== undefined) t -= 0.0045 * G2(ph - E.raya, u - 0.45, 3.5, 0.4) * sstep(0.95, 0.6, u);
      if (est === "entradas") t = vejez > 0.3 ? mz(-0.004, t, sstep(0.42, 0.62, u + 0.18 * Math.max(0, -Math.cos(phR)))) : t * (0.35 + 0.65 * sstep(0.25, 0.6, u));
      if (est === "rizado" || est === "afro") t += (est === "afro" ? 0.009 : 0.006) * Math.pow(Math.abs(Math.sin(phR * 26 + 3 * Math.sin(u * 17)) * Math.sin(u * 31 + 2 * Math.sin(phR * 9))), 0.7) * sstep(0.02, 0.15, u);
      if (gorra) t *= mz(0.12, 1, sstep(0.68, 0.86, u + 0.12 * Math.max(0, Math.cos(phR))));
      t *= mz(0.08, 1, sstep(1, 0.83, u));            // el borde se afina hasta la piel
      t += 0.0009;
      puntoCabeza(dx, dy, dz, t, p);
      pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z;
    }
    const idx = [];
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
      const a = i * (nc + 1) + j, b = a + 1, c = a + nc + 1, d = c + 1;
      if (i > 0) idx.push(a, c, b);
      idx.push(b, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    g.computeVertexNormals(); K.soldar(g, 2e4);
    return g;
  }
  // melena (largo, bob): cortina desde el borde del casquete por los lados y la espalda
  function geoMelena(nr, nc, largoY, abrirFrente) {
    const n = (nr + 1) * (nc + 1), pos = new Float32Array(n * 3), p = V3();
    let k = 0;
    for (let i = 0; i <= nr; i++) for (let j = 0; j <= nc; j++, k++) {
      const u = i / nr, ph = mz(abrirFrente, 360 - abrirFrente, j / nc) - 180, phR = ph * G;
      const thH = lineaPelo(ph, "normal") * G * 0.86;
      const lado = Math.abs(Math.sin(phR)), atras = Math.max(0, -Math.cos(phR));
      const y1 = largoY + (est === "bob" ? 0.028 * lado * (1 - atras) : 0.13 * Math.pow(1 - atras, 1.6)) + (est === "bob" ? 0.006 : 0.022) * ruido(phR * 7, 0.3, op.semilla + 11);   // puntas desiguales
      // de la línea del casquete hacia abajo; el radio crece algo (cae por fuera del cuello y la espalda)
      const dx0 = Math.sin(thH) * Math.sin(phR), dy0 = Math.cos(thH), dz0 = Math.sin(thH) * Math.cos(phR);
      puntoCabeza(dx0, dy0, dz0, E.t0 + 0.004, p);
      const y = mz(p.y, y1, Math.pow(u, 0.95));
      const rr = Math.hypot(p.x, p.z - H.C.z);
      const mech = Math.pow(Math.abs(Math.sin(phR * 17 + 1.5 * ruido(phR * 3, u * 2, op.semilla + 5))), 0.6);            // mechones
      const r = rr * (1 + 0.08 * u + (est === "bob" ? 0.12 * Math.pow(u, 3) : 0)) + 0.01 * Math.sin(u * 3.1) + 0.005 * ruido(phR * 4, u * 3, op.semilla + 3) * u + (0.002 + 0.006 * u) * mech;
      const rEnd = est === "bob" ? -0.012 * Math.pow(u, 6) : -0.01 * Math.pow(u, 5);            // las puntas se curvan hacia dentro
      pos[k * 3] = Math.sin(phR) * (r + rEnd); pos[k * 3 + 1] = y; pos[k * 3 + 2] = H.C.z + Math.cos(phR) * (r + rEnd) - 0.006 * u * atras;
    }
    const idx = [];
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { const a = i * (nc + 1) + j, b = a + 1, c = a + nc + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // barba: casquete sobre la parte baja de la cara; fuera de su zona se hunde bajo la piel (borde limpio, sin z-fighting)
  function geoBarba(nr, nc) {
    if (!barba || barba.estilo === "sombra" || barba.estilo === "corta") return null;
    const grosor = { completa: 0.008, corta: 0.0017, bigote: 0.0028, perilla: 0.006, candado: 0.0032 }[barba.estilo] || 0.004;
    const n = (nr + 1) * (nc + 1), pos = new Float32Array(n * 3), jaw = new Float32Array(n * 3), p = V3(), dm = V3();
    let k = 0;
    for (let i = 0; i <= nr; i++) for (let j = 0; j <= nc; j++, k++) {
      const th = mz(62, 172, i / nr) * G, ph = mz(-118, 118, j / nc) * G;
      const dx = Math.sin(th) * Math.sin(ph), dy = Math.cos(th), dz = Math.sin(th) * Math.cos(ph);
      puntoCabeza(dx, dy, dz, 0, p);
      const zb = zonaBarba(p.x, p.y, dz, barba.estilo);
      const afina = barba.estilo === "bigote" || barba.estilo === "candado" ? (1 - 0.6 * Math.pow(clamp(Math.abs(p.x) / (w0 + 0.01), 0, 1), 2)) * (0.7 + 0.3 * Math.abs(Math.sin(p.x * 700))) : 1;
      const t = zb * (grosor * afina * (1 + 0.3 * ruido(ph * 14, th * 11, op.semilla + 5) * (barba.estilo === "completa" ? 1 : 0.3)) * sstep(0, 0.6, zb) + 0.0006) - (1 - zb) * 0.0035;
      puntoCabeza(dx, dy, dz, t, p);
      pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z;
      const w = pesoMandibula(p.x, p.y, dz);
      if (w > 0) { deltaMandibula(p.x, p.y, p.z, dm); jaw[k * 3 + 1] = dm.y * w; jaw[k * 3 + 2] = dm.z * w; }
    }
    const idx = [];
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { const a = i * (nc + 1) + j, b = a + 1, c = a + nc + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    g.computeVertexNormals();
    g.morphAttributes.position = [new THREE.BufferAttribute(jaw, 3), new THREE.BufferAttribute(new Float32Array(n * 3), 3)]; g.morphTargetsRelative = true;
    return g;
  }

  function construirNivel(alto) {
    const L = { alto, grupo: new THREE.Group(), ojos: [], parpados: [], cejas: [], pelos: [], brillos: null };
    L.grupo.name = alto ? "cara_alta" : "cara_baja";
    const cabeza = K.malla(NUEVA ? rejillaCabeza(alto ? 84 : 26, alto ? 92 : 30, true) : rejillaCabeza(alto ? 58 : 24, alto ? 70 : 28, true), mPielV, false); cabeza.name = "cabeza"; L.grupo.add(cabeza); L.cabeza = cabeza;   // sin autosombra (manchaba la barbilla)
    // orejas (una malla para las dos)
    const ors = [];
    for (const s of [1, -1]) {
      const g = NUEVA ? geoOrejaN(s, alto ? 34 : 12) : geoOreja(s, alto ? 18 : 9), m4 = new THREE.Matrix4();
      const yE = NUEVA ? 0.1175 : yO - 0.012 + 0.002 * nino;
      const dx = s, dy = (yE - H.C.y) / 0.09, dd = V3(dx, dy, NUEVA ? -0.1 : -0.15).normalize();
      const pE = puntoCabeza(dd.x, dd.y, dd.z, NUEVA ? 0.0 : 0.001);
      if (NUEVA) m4.compose(V3(pE.x + s * 0.0045, yE, pE.z - 0.004), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.24, -s * 0.36, s * -0.04)), V3(1, 1, 1));
      else m4.compose(V3(pE.x, yE, pE.z - 0.004), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, s * 0.32, s * -0.05)), V3(1, 1, 1));
      g.applyMatrix4(m4); ors.push(g);
    }
    const geoOr = K.fusionar(ors);
    { const P = geoOr.attributes.position, c = new Float32Array(P.count * 3), k0 = cPiel.clone().lerp(ROJO, 0.1); for (let i = 0; i < P.count; i++) { c[i * 3] = k0.r; c[i * 3 + 1] = k0.g; c[i * 3 + 2] = k0.b; } geoOr.setAttribute("color", new THREE.BufferAttribute(c, 3)); }
    L.orejas = K.malla(geoOr, mPielV); L.grupo.add(L.orejas);
    if (op.cara !== "ninguna") {
      // ojos con párpados
      const gO = geoOjo(alto ? 26 : 12);
      const gPs = alto ? geoParpado(rE * (NUEVA ? 1.15 : 1.09), true, 26) : null, gPi = alto ? geoParpado(rE * (NUEVA ? 1.12 : 1.07), false, 26) : null;
      const brillos = [];
      for (const s of [1, -1]) {
        const zc = NUEVA ? zcOjo : zCara(s * xO, yO) + 0.0072 * 1 - 0.0148 * (rE / 0.0124);
        const piv = new THREE.Group(); piv.position.set(s * xO, yO, zc); piv.rotation.y = NUEVA ? 0 : s * 0.06; L.grupo.add(piv);
        const ojo = K.malla(gO, mOjo, false); piv.add(ojo); L.ojos.push(ojo);
        if (NUEVA) {      // párpados como parches de malla almendrados, soldados a la piel (se rehacen al parpadear)
          const pn = crearParpadosN(s, alto ? 18 : 8, alto); L.grupo.add(pn.malla); L.parpadosN = L.parpadosN || []; L.parpadosN.push(pn);
          if (alto) { const b = new THREE.SphereGeometry(rE * 0.075, 8, 6); b.translate(-s * rE * 0.25, rE * 0.33, rE * 1.06); b.applyMatrix4(new THREE.Matrix4().makeTranslation(s * xO, yO, zc)); brillos.push(b); }
        } else if (alto) {
          const ps = K.malla(gPs, mParp, false), pi = K.malla(gPi, mParp, false);
          ps.rotation.order = pi.rotation.order = "ZXY";
          piv.add(ps, pi); L.parpados.push({ s, ps, pi });
          const b = new THREE.SphereGeometry(rE * 0.1, 8, 6); b.translate(-rE * 0.3, rE * 0.38, rE * 1.03); b.applyMatrix4(new THREE.Matrix4().makeTranslation(s * xO, yO, zc)); brillos.push(b);
        }
      }
      if (alto) { L.brillos = K.malla(K.fusionar(brillos), K.mat("emisivo", "#ffffff", { brillo: 0.55 }), false); L.grupo.add(L.brillos); }
      // cejas
      const nP = alto ? 8 : 4;
      for (const s of [1, -1]) {
        const g = barrido(nP, alto ? 6 : 4, V3(0, 0, 1)); const m = K.malla(g, mCeja, false); m.frustumCulled = false; L.grupo.add(m);
        L.cejas.push({ s, g, m, pts: Array.from({ length: nP }, () => V3()), rad: Array.from({ length: nP }, (_, i) => { const u = i / (nP - 1); return [0.0019 * (1 - 0.3 * u), (0.0042 - 0.0022 * u) * (1 + 0.15 * ro.cejas) * (1 - 0.15 * nino)]; }) });
      }
      // boca
      L.boca = crearBoca(alto ? 30 : 14, alto ? 6 : 3); L.grupo.add(L.boca.malla);
    }
    // pelo
    const gp = geoPelo(alto ? 30 : 14, alto ? 72 : 30);
    if (gp) { const m = K.malla(gp, mPelo); L.grupo.add(m); L.pelos.push(m); L.casco = m; }
    if (est === "largo" || est === "bob") {
      const gm = geoMelena(alto ? 18 : 8, alto ? 54 : 22, est === "bob" ? 0.03 : -0.13, est === "bob" ? 70 : 84);
      const m = K.malla(gm, K.mat("pelo", cPelo, { side: THREE.DoubleSide })); L.grupo.add(m); L.pelos.push(m);
    }
    if (est === "coleta") {
      const n = alto ? 14 : 7, g = barrido(n, alto ? 12 : 6, V3(0, 0, -1)), pts = [], rad = [];
      const curva = new THREE.CatmullRomCurve3([V3(0, 0.198, -0.096), V3(0, 0.182, -0.142), V3(0, 0.12, -0.168), V3(0, 0.05, -0.158), V3(0, -0.004, -0.136)]);
      for (let i = 0; i < n; i++) { const u = i / (n - 1); pts.push(curva.getPoint(u)); const r = 0.026 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.95)) * (1 - 0.65 * u) + 0.006; rad.push([r * 0.9, r]); }
      g.actualizar(pts, rad); const m = K.malla(g, mPelo); L.grupo.add(m); L.pelos.push(m);
      const goma = K.malla(new THREE.TorusGeometry(0.017, 0.0065, 6, alto ? 16 : 8), K.mat("plastico", "acento"), false);
      goma.position.copy(curva.getPoint(0.1)); goma.lookAt(curva.getPoint(0.22)); goma.position.copy(curva.getPoint(0.1)); L.grupo.add(goma);
    }
    if (est === "mono") {
      const g = new THREE.SphereGeometry(0.046, alto ? 22 : 10, alto ? 16 : 8), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) { const v = V3(P.getX(i), P.getY(i), P.getZ(i)); const a = Math.atan2(v.z, v.x); v.multiplyScalar(1 + 0.08 * Math.sin(a * 3 + v.y * 60)); P.setXYZ(i, v.x, v.y * 0.82, v.z); }
      g.computeVertexNormals(); const m = K.malla(g, mPelo); m.position.set(0, 0.228, -0.07); L.grupo.add(m); L.pelos.push(m);
    }
    if (est === "rizado" || est === "afro") {
      const nR = (est === "afro" ? 260 : 220) * (alto ? 1 : 0.3) | 0, R = K.aleatorio((op.semilla | 0) + 31);
      const geo = new THREE.SphereGeometry(est === "afro" ? 0.012 : 0.0088, alto ? 7 : 4, alto ? 5 : 3);
      const inst = new THREE.InstancedMesh(geo, mPelo, nR); inst.castShadow = true;
      const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = V3(), p = V3();
      for (let i = 0; i < nR; i++) {
        const u = Math.sqrt((i + 0.5) / nR) * 0.93, ph = ((i * 137.508 + R() * 20) % 360) - 180;
        const thH = lineaPelo(ph, "normal") * G * u, phR = ph * G;
        const t = (E.t0 + E.tv * (1 - u * u)) * 0.95 - 0.002;
        puntoCabeza(Math.sin(thH) * Math.sin(phR), Math.cos(thH), Math.sin(thH) * Math.cos(phR), t, p);
        const sc = 0.75 + R() * 0.55; e.set(sc, sc * (0.85 + 0.3 * R()), sc);
        q.setFromEuler(new THREE.Euler(R() * 6, R() * 6, 0));
        M4.compose(p, q, e); inst.setMatrixAt(i, M4);
      }
      L.grupo.add(inst); L.pelos.push(inst);
    }
    const gb = geoBarba(alto ? 30 : 14, alto ? 46 : 20);
    if (gb) { const m = K.malla(gb, K.mat("pelo", cBarba)); L.grupo.add(m); L.barba = m; }
    for (const p of L.pelos) p.castShadow = true;
    cab.add(L.grupo);
    return L;
  }
  const nivelInicial = DET === "alto" ? "alto" : "bajo";
  nivel[nivelInicial] = construirNivel(nivelInicial === "alto");
  let activo = nivel[nivelInicial];

  // ---------------------------------------------------------------- accesorios de la cabeza (en coordenadas de la cara)
  partes.pelo = activo.pelos;
  if (acc.gafas) {
    const mG = K.mat(acc.gafas === true ? "metal" : "plastico", acc.gafas === true ? "oscuro" : acc.gafas);
    const zG = zCara(xO, yO) + 0.011, g = new THREE.Group();
    for (const s of [1, -1]) {
      const aro = malla(new THREE.TorusGeometry(0.0195, 0.0026, 6, 24), mG, false); aro.scale.set(1.18, 0.95, 1); aro.position.set(s * xO, yO + 0.001, zG); g.add(aro);
      const xs = s * (xO + 0.024), zs = zG - 0.004, xe = s * (H.ax + 0.004), ze = -0.004;
      const largoP = Math.hypot(xe - xs, ze - zs);
      const pat = malla(new THREE.BoxGeometry(0.0028, 0.0035, largoP), mG, false); pat.position.set((xs + xe) / 2, yO + 0.005, (zs + ze) / 2); pat.rotation.y = Math.atan2(xe - xs, ze - zs); g.add(pat);
    }
    const puente = malla(new THREE.TorusGeometry(0.0085, 0.0022, 5, 10, Math.PI), mG, false); puente.position.set(0, yO + 0.004, zG + 0.001); g.add(puente);
    cab.add(g); partes.accesorios.gafas = g;
  }
  if (acc.gorra) {
    const mC = K.mat("tela", col(acc.gorra === true ? "primario" : acc.gorra, "ropa")), g = new THREE.Group();
    const domo = malla(new THREE.SphereGeometry(1, seg(28), 12, 0, Math.PI * 2, 0, 1.42), mC); domo.scale.set(H.ax + 0.012, H.up + 0.01, (H.fr + H.bk) / 2 + 0.012); g.add(domo);
    const v = new THREE.Shape(); v.absellipse(0, 0, 0.098, 0.082, 0, Math.PI, false);
    const gv = new THREE.ExtrudeGeometry(v, { depth: 0.008, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 16 });
    const visera = malla(gv, mC); visera.rotation.x = Math.PI / 2 - 0.16; visera.position.set(0, 0.012, H.fr - 0.012); g.add(visera);
    const boton = malla(new THREE.SphereGeometry(0.009, 8, 6), mC, false); boton.position.y = H.up + 0.009; g.add(boton);
    g.position.set(0, H.C.y + 0.006, H.C.z); g.rotation.x = -0.1; cab.add(g); partes.accesorios.gorra = g;
    for (const L of [activo]) for (const p of L.pelos) if (p !== L.casco && (est === "mono" || est === "afro" || est === "rizado")) p.visible = false;
  }
  if (acc.mochila) {
    const cM = col(acc.mochila === true ? 2 : acc.mochila, "ropa"), g = new THREE.Group();
    const yM = Ltor * 0.55, zE = espaldaTorso(yM);
    const cuerpoM = new THREE.Mesh(K.V.caja(0.27 * ancho, 0.36, 0.13, { radio: 0.04 }).geometry, K.mat("tela", cM)); cuerpoM.castShadow = true;
    cuerpoM.position.set(0, yM, zE - 0.07); g.add(cuerpoM);
    const bol = new THREE.Mesh(K.V.caja(0.2 * ancho, 0.13, 0.05, { radio: 0.02 }).geometry, K.mat("tela", oscurecer(cM, 0.85))); bol.position.set(0, yM - 0.09, zE - 0.145); g.add(bol);
    const mT = K.mat("tela", oscurecer(cM, 0.7));
    for (const s of [1, -1]) {
      const x = s * 0.075 * ancho;
      const del = malla(new THREE.BoxGeometry(0.035, Ltor * 0.5, 0.008), mT, false);
      const y1 = Ltor - 0.02, y2 = Ltor * 0.42, z1 = frenteTorso(y1, x), z2 = frenteTorso(y2, x);
      del.position.set(x, (y1 + y2) / 2, (z1 + z2) / 2 + 0.006); del.rotation.x = Math.atan2(z1 - z2, y1 - y2); g.add(del);
      const hom = malla(new THREE.TorusGeometry(0.075, 0.009, 6, 14, Math.PI), mT, false); hom.rotation.y = Math.PI / 2; hom.scale.set(1, 0.55, 1);
      hom.position.set(x, Ltor - 0.02, (z1 + espaldaTorso(y1, x)) / 2); g.add(hom);
    }
    f.torso.add(g); partes.accesorios.mochila = g;
  }

  // ================================================================ MANOS: cinco dedos con huesos (una malla con piel por mano)
  const DEDOS = [   // x base (lado del pulgar +), y base, falanges, radio, separación natural (°)
    { n: "indice", x: 0.0262, y: -0.091, L: [0.042, 0.026, 0.02], r: 0.0089, abre: 5 },
    { n: "medio", x: 0.0086, y: -0.095, L: [0.046, 0.029, 0.021], r: 0.0092, abre: 0 },
    { n: "anular", x: -0.0094, y: -0.092, L: [0.043, 0.027, 0.02], r: 0.0087, abre: -5 },
    { n: "menique", x: -0.0262, y: -0.085, L: [0.034, 0.021, 0.018], r: 0.0076, abre: -10 },
  ];
  const PULGAR = { L: [0.041, 0.033, 0.028], r: 0.0108 };
  const DIR_PULGAR = V3(0.62, -0.72, 0.22).normalize(), EJE_ABD = V3().crossVectors(DIR_PULGAR, V3(0, 0, 1)).normalize();
  const manos = {};
  const cUna = cPiel.clone().lerp(new THREE.Color("#f3d6cf"), 0.45);
  function geoMano(s, alto, reposo) {
    // genera los anillos de cada dedo en el espacio de la raíz de la mano (reposo); pesos de dos huesos cerca de cada nudillo
    const P = [], W = [], I = [], Cc = [], idx = [];
    const lados = alto ? 9 : 5;
    const piel = cPiel;
    const anillo = (M, sAlong, r, rz, bone, w2, bone2, una) => {
      const base = P.length / 3;
      for (let j = 0; j < lados; j++) {
        const a = (j / lados) * Math.PI * 2;
        const pz = Math.cos(a) * rz * (Math.cos(a) > 0 ? 1.06 : 1), px = Math.sin(a) * r;
        const v = V3(px, -sAlong, pz).applyMatrix4(M);
        P.push(v.x, v.y, v.z); I.push(bone, bone2, 0, 0); W.push(1 - w2, w2, 0, 0);
        const k = una && Math.cos(a) < -0.35 ? piel.clone().lerp(cUna, 0.85) : piel;
        Cc.push(k.r, k.g, k.b);
      }
      return base;
    };
    const unir = (a, b) => { for (let j = 0; j < lados; j++) { const j2 = (j + 1) % lados; idx.push(a + j, b + j, a + j2, a + j2, b + j, b + j2); } };
    const punta = (a, M, sAlong, bone) => { const v = V3(0, -sAlong, 0).applyMatrix4(M); const c = P.length / 3; P.push(v.x, v.y, v.z); I.push(bone, 0, 0, 0); W.push(1, 0, 0, 0); const k = piel; Cc.push(k.r, k.g, k.b); for (let j = 0; j < lados; j++) idx.push(a + j, c, a + (j + 1) % lados); };
    const tapa = (a, M, sAlong, bone) => { const v = V3(0, -sAlong, 0).applyMatrix4(M); const c = P.length / 3; P.push(v.x, v.y, v.z); I.push(bone, 0, 0, 0); W.push(1, 0, 0, 0); Cc.push(piel.r, piel.g, piel.b); for (let j = 0; j < lados; j++) idx.push(a + (j + 1) % lados, c, a + j); };
    const dedo = (b0, Ls, r0, bIdx) => {      // b0: hueso base (índice); bIdx: índices de sus 3 huesos
      const M = reposo[b0];
      const S = [0, Ls[0], Ls[0] + Ls[1]], Lt = Ls[0] + Ls[1] + Ls[2];
      const rDe = (x) => r0 * (1 - 0.18 * x / Lt) * (1 + 0.05 * Math.cos(x / Lt * Math.PI * 6));
      const pasos = [[-0.007, 0, 1, 0.62], [-0.001, 0, 1, 0.9]];
      for (let i = 0; i < 3; i++) {
        const rr = rDe(S[i]);
        if (i > 0) { pasos.push([S[i] - 0.5 * rr, i, 0.2]); pasos.push([S[i] + 0.4 * rr, i, 0.85]); }
        if (alto || i === 0) pasos.push([S[i] + Ls[i] * 0.5, i, 1]);
      }
      const rt = rDe(Lt) * 0.98;
      for (const q of (alto ? [0.62, 0.32, 0.1] : [0.4])) pasos.push([Lt - rt * q, 2, 1, Math.sqrt(1 - Math.pow(1 - q, 2))]);
      let prev = null, first = null;
      for (const ps of pasos) {
        const x = ps[0], seg_ = ps[1], wB = ps[2] === undefined ? 1 : ps[2], esc = ps[3] === undefined ? 1 : ps[3];
        const b = bIdx[seg_], bPrev = bIdx[Math.max(0, seg_ - 1)];
        const r = rDe(Math.max(0, x)) * esc;
        const a = anillo(M, x, r, r * 0.86, b, 1 - wB, bPrev, seg_ === 2 && x > S[2] + Ls[2] * 0.3);
        if (prev !== null) unir(prev, a); else first = a;
        prev = a;
      }
      punta(prev, M, Lt - 0.0005, bIdx[2]);
      tapa(first, M, -0.009, bIdx[0]);
    };
    // dedos (huesos 1..12) y pulgar (13..15)
    for (let d = 0; d < 4; d++) dedo(1 + d * 3, DEDOS[d].L, DEDOS[d].r, [1 + d * 3, 2 + d * 3, 3 + d * 3]);
    dedo(13, PULGAR.L, PULGAR.r, [13, 14, 15]);
    // palma: superelipsoide (dorso convexo, palma algo ahuecada, eminencias del pulgar y del meñique) + muñeca
    {
      const nu = alto ? 14 : 7, nv = alto ? 10 : 6, base = P.length / 3;
      for (let i = 0; i <= nv; i++) for (let j = 0; j < nu; j++) {
        const th = (i / nv) * Math.PI, ph = (j / nu) * Math.PI * 2;
        const sy = Math.cos(th), sxz = Math.sin(th), cx = Math.cos(ph) * sxz, cz = Math.sin(ph) * sxz;
        const sg = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
        const y = -0.05 + 0.052 * sg(sy, 0.6);
        const wx = mz(0.0335, 0.0275, sstep(-0.085, 0.0, y));
        let x = wx * sg(cx, 0.72), z = mz(0.0106, 0.0098, sstep(-0.06, 0, y)) * sg(cz, 0.8);
        if (z > 0) z -= 0.003 * G2(x, y + 0.052, 0.02, 0.022) - 0.0045 * G2(x - s * 0.024, y + 0.032, 0.012, 0.018) - 0.0022 * G2(x + s * 0.028, y + 0.045, 0.01, 0.025);
        if (y > -0.012) { const k = sstep(-0.012, 0.004, y); x *= 1 - 0.28 * k; z *= 1 - 0.1 * k; }
        let bd = 1, dmin = 1;
        for (let d = 0; d < 4; d++) { const dd = Math.abs(x - DEDOS[d].x); if (dd < dmin) { dmin = dd; bd = 1 + d * 3; } }
        const wf = 0.6 * sstep(-0.07, -0.097, y) * Math.exp(-Math.pow(dmin / 0.011, 2));
        P.push(x, y, z); I.push(0, bd, 0, 0); W.push(1 - wf, wf, 0, 0); Cc.push(piel.r, piel.g, piel.b);
      }
      for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) {
        const a = base + i * nu + j, b = base + i * nu + (j + 1) % nu, c = a + nu, d = b + nu;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(Cc, 3));
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(I, 4));
    g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(W, 4));
    g.setIndex(idx); g.computeVertexNormals();
    // un lado: el espejo invierte el sentido de las caras
    if (s < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
    return g;
  }
  for (const [lado, s] of [["I", 1], ["D", -1]]) {
    const br = f.brazos[lado];
    for (const c of br.muneca.children.slice()) if (c.isMesh) br.muneca.remove(c);      // fuera el mitón de U.figura
    for (const c of br.dedos.children.slice()) if (c.isMesh) br.dedos.remove(c);
    const pm = 0.6 + 0.4 * prop.manos;
    const raizM = new THREE.Bone(); raizM.name = "mano" + lado; raizM.rotation.order = "YZX"; raizM.scale.set(pm * (0.94 + 0.06 * ancho) * s, pm, pm);
    br.muneca.add(raizM);
    const huesos = [raizM];
    for (const d of DEDOS) {
      let padre = raizM;
      d.L.forEach((l, i) => {
        const b = new THREE.Bone(); b.rotation.order = "ZXY";
        if (i === 0) b.position.set(d.x, d.y, 0.0015); else b.position.set(0, -d.L[i - 1], 0);
        padre.add(b); huesos.push(b); padre = b;
      });
    }
    // pulgar: base en la eminencia tenar, apuntando abajo, afuera y algo al frente; su +z local mira a la palma
    const qT = (() => {
      const Y = DIR_PULGAR.clone().negate();                        // −dirección del pulgar (el hueso apunta a −y)
      const Z = V3(-0.62, -0.35, 0.7); Z.addScaledVector(Y, -Z.dot(Y)).normalize();      // la yema mira al índice y a la palma
      const X = V3().crossVectors(Y, Z);
      return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    })();
    {
      let padre = raizM;
      PULGAR.L.forEach((l, i) => {
        const b = new THREE.Bone(); b.rotation.order = "ZXY";
        if (i === 0) { b.position.set(0.025, -0.03, 0.0075); b.quaternion.copy(qT); b.userData.q0 = qT.clone(); } else b.position.set(0, -PULGAR.L[i - 1], 0);
        padre.add(b); huesos.push(b); padre = b;
      });
    }
    f.raiz.updateMatrixWorld(true);
    const inv = raizM.matrixWorld.clone().invert(), bind0 = raizM.matrixWorld.clone();
    const reposo = huesos.map((b) => b.matrixWorld.clone().premultiply(inv));
    const esqueleto = new THREE.Skeleton(huesos);
    const hacer = (alto) => {
      const g = geoMano(1, alto, reposo);
      const m = new THREE.SkinnedMesh(g, mPielV); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      raizM.add(m); m.bind(esqueleto, bind0);
      return m;
    };
    manos[lado] = { s, raiz: raizM, huesos, esqueleto, hacer, mallas: {}, giro: 0, desv: 0, fija: null, agarre: null, angulos: null };
    manos[lado].mallas[nivelInicial] = hacer(nivelInicial === "alto");
  }
  // la escala x negativa de la raíz de la mano derecha la refleja: mismas poses en grados para las dos manos

  // ---------------------------------------------------------------- poses de mano (grados de flexión por falange; pulgar {cmc:[flexión, abducción], mcp, ip})
  const MP = {
    abierta: { d: [[3, 4, 2], [2, 3, 2], [3, 4, 2], [4, 5, 3]], abre: 1.3, p: { cmc: [-12, 4], mcp: 2, ip: 2 } },
    relajada: { d: [[14, 22, 12], [18, 26, 14], [22, 30, 16], [26, 34, 18]], abre: 0.45, p: { cmc: [16, 18], mcp: 16, ip: 18 } },
    puno: { d: [[88, 100, 62], [90, 102, 62], [92, 102, 60], [94, 100, 58]], abre: 0, p: { cmc: [10, -15], mcp: 66, ip: 56 } },
    senalar: { d: [[2, 2, 2], [90, 102, 62], [92, 102, 60], [94, 100, 58]], abre: 0.2, p: { cmc: [10, -15], mcp: 66, ip: 56 } },
    agarre_cilindro: { d: [[50, 62, 40], [52, 64, 42], [54, 66, 42], [56, 66, 40]], abre: 0, p: { cmc: [22, 52], mcp: 16, ip: 18 } },
    agarre_plano: { d: [[34, 38, 22], [36, 40, 22], [38, 42, 24], [42, 46, 26]], abre: 0.1, p: { cmc: [4, 22], mcp: 6, ip: 10 } },
    pinza: { d: [[40, 44, 26], [44, 60, 34], [52, 68, 38], [58, 72, 40]], abre: 0.2, p: { cmc: [40, 25], mcp: 5, ip: 6 } },
    teclear: { d: [[30, 42, 22], [32, 44, 24], [34, 46, 24], [36, 46, 24]], abre: 0.35, p: { cmc: [2, 18], mcp: 6, ip: 10 } },
    pulgar_arriba: { d: [[88, 100, 62], [90, 102, 62], [92, 102, 60], [94, 100, 58]], abre: 0, p: { cmc: [-28, 10], mcp: -6, ip: -8 } },
    correa: { d: [[74, 88, 52], [78, 92, 54], [80, 92, 54], [82, 90, 52]], abre: 0, p: { cmc: [8, -10], mcp: 56, ip: 46 } },
    volante: { d: [[60, 66, 42], [62, 68, 44], [64, 70, 44], [66, 70, 42]], abre: 0, p: { cmc: [20, 46], mcp: 16, ip: 14 } },
  };
  const copiaMP = (m) => ({ d: m.d.map((x) => x.slice()), abre: m.abre, p: { cmc: m.p.cmc.slice(), mcp: m.p.mcp, ip: m.p.ip } });
  function mezclaMP(pesos) {      // {nombre: peso} → pose
    const r = { d: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], abre: 0, p: { cmc: [0, 0], mcp: 0, ip: 0 } };
    let tot = 0;
    for (const k in pesos) {
      const m = MP[k], w = pesos[k]; if (!m || !(w > 0)) continue; tot += w;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) r.d[i][j] += m.d[i][j] * w;
      r.abre += m.abre * w; r.p.cmc[0] += m.p.cmc[0] * w; r.p.cmc[1] += m.p.cmc[1] * w; r.p.mcp += m.p.mcp * w; r.p.ip += m.p.ip * w;
    }
    if (tot <= 0) return copiaMP(MP.relajada);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) r.d[i][j] /= tot;
    r.abre /= tot; r.p.cmc[0] /= tot; r.p.cmc[1] /= tot; r.p.mcp /= tot; r.p.ip /= tot;
    return r;
  }
  const poseDesdeDedos = (d) => (d <= 20 ? mezclaMP({ abierta: 1 - d / 20, relajada: d / 20 }) : mezclaMP({ relajada: 1 - clamp((d - 20) / 70, 0, 1), puno: clamp((d - 20) / 70, 0, 1) }));
  const resolverMP = (x, dedos) => {
    if (typeof x === "string" && MP[x]) return copiaMP(MP[x]);
    if (x && typeof x === "object" && x.d) return copiaMP(x);
    if (x && typeof x === "object") return mezclaMP(x);
    return poseDesdeDedos(dedos === undefined ? 20 : dedos);
  };
  const qTmp = new THREE.Quaternion(), EJE_Z = V3(0, 0, 1);
  function ponerMano(lado, mp) {
    const M = manos[lado], h = M.huesos;
    for (let i = 0; i < 4; i++) {
      const a = mp.d[i];
      h[1 + i * 3].rotation.set(-a[0] * G, 0, DEDOS[i].abre * mp.abre * G);
      h[2 + i * 3].rotation.set(-a[1] * G, 0, 0);
      h[3 + i * 3].rotation.set(-a[2] * G, 0, 0);
    }
    // CMC: flexión = giro sobre la normal de la palma (cruza hacia el meñique); abducción = se separa del plano de la palma
    h[13].quaternion.setFromAxisAngle(EJE_Z, -mp.p.cmc[0] * G).multiply(qTmp.setFromAxisAngle(EJE_ABD, mp.p.cmc[1] * G)).multiply(h[13].userData.q0);
    h[14].rotation.set(-mp.p.mcp * G, 0, 0); h[15].rotation.set(-mp.p.ip * G, 0, 0);
    M.raiz.rotation.set(0, M.giro * G, M.desv * G);
    M.angulos = mp;
  }

  // ================================================================ POSES, IK E INTERACCIONES
  const P = U.poses;
  const enc = { torso: [7 * vejez, 0, 0], cuello: [7 * vejez, 0, 0], cabeza: [-9 * vejez, 0, 0] };
  const poseBase = f.pose;
  const Lth = 0.44 * prop.piernas;
  let ultimaPose = P.de_pie(0), ultimaCruda = P.de_pie(0);
  const VMg = window.VM;
  let tUlt = 0;
  const tAhora = () => (VMg && VMg.tl && typeof VMg.tl.time === "function" ? VMg.tl.time() : tUlt);
  const objetivos = { mano: { I: null, D: null }, pie: { I: null, D: null } };
  let modo = null;
  const aMundo = (x, t) => {
    if (x === null || x === undefined) return null;
    if (typeof x === "function") return aMundo(x(t === undefined ? tAhora() : t), t);
    if (x.isVector3) return x.clone();
    if (Array.isArray(x)) return V3(x[0], x[1], x[2]);
    if (x.isObject3D) { x.updateWorldMatrix(true, false); return x.getWorldPosition(V3()); }
    if (x.en && x.pos) { x.en.updateWorldMatrix(true, false); return V3().fromArray(x.pos).applyMatrix4(x.en.matrixWorld); }
    if (x.grupo && x.grupo.isObject3D) return aMundo(x.grupo, t);
    return V3(x.x, x.y, x.z);
  };
  const dirMundo = (x, en) => {
    if (!x) return null;
    const v = typeof x === "function" ? x(tAhora()) : x;
    const d = Array.isArray(v) ? V3(v[0], v[1], v[2]) : v.clone();
    if (en) { en.updateWorldMatrix(true, false); d.transformDirection(en.matrixWorld); }
    return d.normalize();
  };
  // mínimos cuadrados amortiguados con preferencia por la pose de partida (determinista: iteraciones fijas)
  function resolver(A, b) {
    const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
    for (let i = 0; i < n; i++) {
      let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
      if (Math.abs(M[p][i]) < 1e-14) return null;
      [M[i], M[p]] = [M[p], M[i]];
      for (let k = i + 1; k < n; k++) { const q = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= q * M[i][j]; }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
    return x;
  }
  function ik(fk, x0, P_, lo, hi, mu) {
    const x = x0.slice(), n = x.length;
    for (let it = 0; it < 22; it++) {
      const p0 = fk(x), r = [p0.x - P_.x, p0.y - P_.y, p0.z - P_.z];
      if (Math.hypot(r[0], r[1], r[2]) < 0.0012) break;
      const J = [];
      for (let j = 0; j < n; j++) { const y = x.slice(); y[j] += 0.5; const p1 = fk(y); J.push([(p1.x - p0.x) / 0.5, (p1.y - p0.y) / 0.5, (p1.z - p0.z) / 0.5]); }
      const A = [], b = [];
      for (let i = 0; i < n; i++) {
        A.push([]); let s = 0;
        for (let j = 0; j < n; j++) { let v = 0; for (let k = 0; k < 3; k++) v += J[i][k] * J[j][k]; A[i].push(v + (i === j ? mu + 2e-7 : 0)); }
        for (let k = 0; k < 3; k++) s -= J[i][k] * r[k];
        b.push(s - mu * (x[i] - x0[i]));
      }
      const d = resolver(A, b); if (!d) break;
      for (let j = 0; j < n; j++) x[j] = clamp(x[j] + clamp(d[j], -20, 20), lo[j], hi[j]);
    }
    fk(x);
    return x;
  }
  const EFECTOR = V3(0, -0.085, 0.022);       // centro del agarre (natural, en la muñeca), como VMAcciones
  function ikBrazo(lado, Pw, q, o) {
    const s = lado === "I" ? 1 : -1, br = f.brazos[lado];
    const ef = o.efector ? V3().fromArray(o.efector) : EFECTOR;
    const h = q["hombro" + lado], x0 = [h[0], h[1], h[2], q["codo" + lado]];
    const fk = (x) => {
      br.hombro.rotation.set(-x[0] * G, s * x[1] * G, s * x[2] * G); br.codo.rotation.set(-x[3] * G, 0, 0);
      br.hombro.updateMatrixWorld(true);
      return br.muneca.localToWorld(ef.clone());
    };
    const x = ik(fk, x0, Pw, [-90, -70, -45, 0], [185, 95, 165, 150], 2.5e-7);
    q["hombro" + lado] = [x[0], x[1], x[2]]; q["codo" + lado] = x[3];
  }
  function ikPierna(lado, Pw, q) {
    const s = lado === "I" ? 1 : -1, L = f.piernas[lado];
    const pr = q["pierna" + lado], x0 = [pr[0], pr[1], pr[2], q["rodilla" + lado]];
    const ef = V3(0, 0, 0);
    const fk = (x) => {
      L.pierna.rotation.set(-x[0] * G, s * x[1] * G, s * x[2] * G); L.rodilla.rotation.set(x[3] * G, 0, 0);
      L.pierna.updateMatrixWorld(true);
      return L.tobillo.localToWorld(ef.clone());
    };
    const x = ik(fk, x0, Pw, [-50, -40, -25, 0], [130, 40, 70, 155], (objetivos.pie[lado] && objetivos.pie[lado].mu) || 2e-7);
    q["pierna" + lado] = [x[0], x[1], x[2]]; q["rodilla" + lado] = x[3];
  }
  // pronación por defecto: con la muñeca en 0 la palma mira al muslo; con −80 (VMAcciones) queda como estaba
  const giroDefecto = (lado, q) => { const s = lado === "I" ? 1 : -1, m1 = (q["muneca" + lado] || [0, 0, 0])[1]; return -s * 78 * (1 - clamp(Math.abs(m1) / 80, 0, 1)); };
  // giro que lleva la palma hacia una dirección del mundo (alrededor del eje del antebrazo)
  const giroHacia = (lado, dirW) => {
    const mu = f.brazos[lado].muneca; mu.updateWorldMatrix(true, false);
    const e = mu.matrixWorld.elements, X = V3(e[0], e[1], e[2]).normalize(), Z = V3(e[8], e[9], e[10]).normalize();
    return Math.atan2(dirW.dot(X), dirW.dot(Z)) / G;
  };
  function aplicarExtras(q, enPrevio) {
    const t = tAhora();
    let tocoBrazo = false;
    const obT = objetivos.mano.I && objetivos.mano.I.tecleo ? objetivos.mano.I : objetivos.mano.D && objetivos.mano.D.tecleo ? objetivos.mano.D : null;
    if (obT) {      // tecleando: el tronco se acomoda para que las teclas queden a ~25 cm por delante de los hombros
      const Pw = aMundo(obT.punto, t);
      if (Pw) {
        f.raiz.updateMatrixWorld(true);
        const h = f.brazos.I.hombro.getWorldPosition(V3()).add(f.brazos.D.hombro.getWorldPosition(V3())).multiplyScalar(0.5);
        const fw = V3(0, 0, 1).transformDirection(f.raiz.matrixWorld); fw.y = 0; fw.normalize();
        const d = Pw.clone().sub(h).dot(fw), Lt = 0.5 * f.escala;
        const dA = Math.asin(clamp((0.25 * altura / 1.72 - d) / Lt, -0.35, 0.45)) / G;
        q.torso = [q.torso[0] - dA, q.torso[1], q.torso[2]]; q.cabeza = [q.cabeza[0] + dA * 0.6, q.cabeza[1], q.cabeza[2]];
        poseBase(q);
      }
    }
    for (const lado of ["I", "D"]) {
      const ob = objetivos.mano[lado];
      if (ob) {
        const Pw = aMundo(ob.punto, t);
        if (Pw) {
          const w = typeof ob.peso === "function" ? ob.peso(t) : ob.peso;
          if (w > 0) {
            const q0 = { ["hombro" + lado]: q["hombro" + lado].slice(), ["codo" + lado]: q["codo" + lado] };
            f.raiz.updateMatrixWorld(true);
            ikBrazo(lado, Pw, q, ob);
            if (w < 1) { q["hombro" + lado] = q0["hombro" + lado].map((v, i) => mz(v, q["hombro" + lado][i], w)); q["codo" + lado] = mz(q0["codo" + lado], q["codo" + lado], w); }
            tocoBrazo = true;
          }
        }
      }
      const op_ = objetivos.pie[lado];
      if (op_) { const Pw = aMundo(op_.punto, t); if (Pw) { f.raiz.updateMatrixWorld(true); ikPierna(lado, Pw, q); tocoBrazo = true; } }
    }
    if (tocoBrazo) poseBase(q);
    for (const lado of ["I", "D"]) {
      const M = manos[lado], ob = objetivos.mano[lado];
      const mp = resolverMP(M.fija || q["mano" + lado], q["dedos" + lado]);
      if (q["mano" + lado] === "teclear" || M.fija === "teclear" || (ob && ob.tecleo)) {     // dedos que pulsan teclas
        for (let i = 0; i < 4; i++) { const ph = t * (7.3 + i * 1.7) + i * 1.9 + (lado === "I" ? 0 : 2.4); mp.d[i][0] += 14 * Math.pow(Math.max(0, Math.sin(ph)), 6); mp.d[i][1] += 8 * Math.pow(Math.max(0, Math.sin(ph)), 6); }
      }
      let giro = q["giro" + lado];
      const palma = ob && ob.palma ? dirMundo(ob.palma, ob.en) : q["palma" + lado] ? dirMundo(q["palma" + lado]) : (q["mano" + lado] === "teclear" ? V3(0, -1, 0) : null);
      if (giro === undefined || giro === null) giro = palma ? null : giroDefecto(lado, q);
      M.desv = q["desv" + lado] || 0;
      if (giro === null) { M.giro = 0; f.brazos[lado].muneca.updateWorldMatrix(true, false); M.giro = giroHacia(lado, palma); }
      else M.giro = giro;
      ponerMano(lado, mp);
      M.base = mp;
    }
    void enPrevio;
  }
  f.pose = function (p) {
    const q = vejez > 0 ? P.sumar(Object.assign(P.base(), p || {}), enc) : Object.assign(P.base(), p || {});
    ultimaPose = q; ultimaCruda = p || {};
    poseBase(q);
    aplicarExtras(q, false);
    return f;
  };

  // ---------------------------------------------------------------- agarre por contacto (los dedos se cierran hasta tocar)
  const _p = V3(), _q = V3(), _mi = new THREE.Matrix4();
  function formaDe(x) {      // → sd(pWorld): distancia con signo (m) a la forma
    if (!x) return null;
    if (x.toro) { const o = x.toro; return () => { const c = aMundo(o.centro), n = dirMundo(o.normal, o.en); return (p) => { const v = p.clone().sub(c), h = v.dot(n), rp = Math.max(1e-6, Math.sqrt(Math.max(0, v.lengthSq() - h * h))); return Math.hypot(rp - o.radio, h) - o.grosor; }; }; }
    if (x.cilindro) { const o = x.cilindro; return () => { const a = aMundo(o.a), b = aMundo(o.b); return (p) => { const ab = b.clone().sub(a), u = clamp(p.clone().sub(a).dot(ab) / ab.lengthSq(), 0, 1); return p.distanceTo(a.clone().addScaledVector(ab, u)) - o.radio; }; }; }
    if (x.esfera) { const o = x.esfera; return () => { const c = aMundo(o.centro); return (p) => p.distanceTo(c) - o.radio; }; }
    const obj = x.isObject3D ? x : x.grupo && x.grupo.isObject3D ? x.grupo : null;
    if (!obj) return null;
    let caja = null;
    return () => {
      obj.updateWorldMatrix(true, true);
      if (!caja) {      // caja en el espacio del objeto (mallas visibles)
        caja = new THREE.Box3(); const inv = obj.matrixWorld.clone().invert(), b = new THREE.Box3();
        obj.traverse((m) => { if (m.isMesh && m.visible && m.geometry && !(m.material && m.material.isMeshBasicMaterial)) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.copy(m.geometry.boundingBox).applyMatrix4(_mi.multiplyMatrices(inv, m.matrixWorld)); caja.union(b); } });
        if (caja.isEmpty()) caja.setFromCenterAndSize(V3(), V3(0.05, 0.05, 0.05));
      }
      const inv = obj.matrixWorld.clone().invert(), esc = obj.getWorldScale(V3()).x, c = caja.getCenter(V3()), hs = caja.getSize(V3()).multiplyScalar(0.5);
      return (p) => {
        _p.copy(p).applyMatrix4(inv).sub(c);
        _q.set(Math.abs(_p.x) - hs.x, Math.abs(_p.y) - hs.y, Math.abs(_p.z) - hs.z);
        const fuera = Math.hypot(Math.max(_q.x, 0), Math.max(_q.y, 0), Math.max(_q.z, 0));
        return (fuera + Math.min(Math.max(_q.x, _q.y, _q.z), 0)) * esc;
      };
    };
  }
  const centroForma = (x) => {
    if (!x) return null;
    if (x.toro) return aMundo(x.toro.centro);
    if (x.cilindro) return aMundo(x.cilindro.a).add(aMundo(x.cilindro.b)).multiplyScalar(0.5);
    if (x.esfera) return aMundo(x.esfera.centro);
    const obj = x.isObject3D ? x : x.grupo;
    obj.updateWorldMatrix(true, true);
    return new THREE.Box3().setFromObject(obj).getCenter(V3());
  };
  const PRE = { cilindro: ["abierta", "puno"], plano: ["abierta", "agarre_plano_max"], pinza: ["abierta", "pinza"], volante: ["abierta", "puno"] };
  MP.agarre_plano_max = { d: [[80, 95, 70], [82, 97, 70], [84, 98, 70], [86, 98, 68]], abre: 0, p: { cmc: [40, 40], mcp: 36, ip: 50 } };
  function cerrarDedos(lado, sd, tipo) {
    const M = manos[lado], h = M.huesos, esc = f.escala * M.raiz.scale.y;
    const [a0, a1] = PRE[tipo] || PRE.cilindro;
    const ini = copiaMP(MP[a0]), max = copiaMP(MP[a1]);
    if (tipo === "pinza") for (let i = 1; i < 4; i++) ini.d[i] = MP.pinza.d[i].slice();
    ponerMano(lado, ini); M.raiz.updateMatrixWorld(true);
    const res = copiaMP(ini);
    const probar = (b0, chain, rad) => {        // ¿toca algún punto de la cadena desde b0?
      b0.updateMatrixWorld(true);
      for (let j = 0; j < chain.length; j++) {
        const b = chain[j], L = b.userData.L;
        for (const u of [0.5, 1]) {
          const v = b.localToWorld(_p.set(0, -L * u, rad * 0.5));
          if (sd(v) < rad * esc * 1.05) return true;
        }
      }
      return false;
    };
    const dedosCadena = [];
    for (let i = 0; i < 4; i++) dedosCadena.push({ bones: [h[1 + i * 3], h[2 + i * 3], h[3 + i * 3]], L: DEDOS[i].L, r: DEDOS[i].r, i });
    dedosCadena.push({ bones: [h[13], h[14], h[15]], L: PULGAR.L, r: PULGAR.r, i: 4 });
    for (const dc of dedosCadena) {
      dc.bones.forEach((b, j) => { b.userData.L = dc.L[j]; });
      if (tipo === "pinza" && dc.i > 0 && dc.i < 4) continue;
      for (let j = 0; j < 3; j++) {
        const b = dc.bones[j];
        const cur = () => (dc.i < 4 ? res.d[dc.i][j] : j === 0 ? res.p.cmc[0] : j === 1 ? res.p.mcp : res.p.ip);
        const set = (v) => { if (dc.i < 4) res.d[dc.i][j] = v; else if (j === 0) res.p.cmc[0] = v; else if (j === 1) res.p.mcp = v; else res.p.ip = v; ponerMano(lado, res); };
        const tope = dc.i < 4 ? max.d[dc.i][j] : j === 0 ? max.p.cmc[0] : j === 1 ? max.p.mcp : max.p.ip;
        if (probar(dc.bones[0], dc.bones.slice(j), dc.r)) continue;
        let v = cur(), toco = false;
        while (v < tope) {
          v = Math.min(tope, v + 5); set(v);
          if (probar(dc.bones[0], dc.bones.slice(j), dc.r)) { toco = true; break; }
        }
        if (toco) { set(v - 5); for (let k = 0; k < 4; k++) { set(cur() + 1.25); if (probar(dc.bones[0], dc.bones.slice(j), dc.r)) { set(cur() - 1.25); break; } } }
        void b;
      }
    }
    ponerMano(lado, res); M.raiz.updateMatrixWorld(true);
    return res;
  }
  const claveRel = (lado, obj, sdCentro) => {
    const mr = manos[lado].raiz.matrixWorld.elements, c = sdCentro;
    return mr.join() + "|" + (c ? [c.x, c.y, c.z].join() : "") + "|" + (obj && obj.isObject3D ? obj.matrixWorld.elements.join() : "");
  };
  function agarrarAhora(lado) {
    const M = manos[lado];
    let A = M.agarre;
    if (!A && f._acc && f._acc.sost && f._acc.sost[lado]) {      // lo que sostiene VMAcciones
      const obj = f._acc.sost[lado].obj;
      if (!M._auto || M._auto.forma !== obj) M._auto = { forma: obj, tipo: "cilindro", sd: formaDe(obj), auto: true };
      A = M._auto;
    }
    if (!A) return;
    const c = centroForma(A.forma);
    if (A.palma !== false && !A.sinGiro) {            // la palma hacia el objeto
      const mu = f.brazos[lado].muneca; mu.updateWorldMatrix(true, false);
      const pm = V3(0, -0.06, 0).applyMatrix4(mu.matrixWorld);
      const d = c.clone().sub(pm);
      if (d.lengthSq() > 1e-8) { M.giro = giroHacia(lado, d.normalize()); M.raiz.rotation.set(0, M.giro * G, M.desv * G); }
    }
    M.raiz.updateMatrixWorld(true);
    const clave = claveRel(lado, A.forma, c) + A.tipo;
    if (A.cache && A.cache.clave === clave) { ponerMano(lado, A.cache.mp); return; }
    const sd = A.sd(), mp = cerrarDedos(lado, sd, A.tipo);
    A.cache = { clave, mp };
  }
  f.agarrar = function (objeto, o) {
    o = o || {};
    const lado = o.lado === "I" || o.lado === "izq" ? "I" : "D";
    if (!objeto) { if (manos[lado].agarre && manos[lado].agarre.ir) objetivos.mano[lado] = null; manos[lado].agarre = null; return f; }
    manos[lado].agarre = { forma: objeto, tipo: o.tipo || "cilindro", sd: formaDe(objeto), palma: o.palma, sinGiro: !!o.sinGiro, cache: null, ir: !!o.ir };
    if (o.ir && objeto.isObject3D) {        // la mano va hasta el objeto: palma contra su dorso (−z local)
      const caja = new THREE.Box3().setFromObject(objeto), gz = () => V3(0, 0, 1).transformDirection(objeto.matrixWorld);
      const medio = (caja.max.z - caja.min.z) / 2;
      objetivos.mano[lado] = { punto: () => { objeto.updateWorldMatrix(true, true); const c = new THREE.Box3().setFromObject(objeto).getCenter(V3()); return c.addScaledVector(gz(), -(Math.min(medio, 0.006) + 0.014)).addScaledVector(V3(0, 1, 0).transformDirection(objeto.matrixWorld), -0.025); },
        peso: 1, palma: () => gz(), efector: [0, -0.068, 0.012] };
    }
    return f;
  };
  f.mano = function (lado, nombre) { manos[lado === "I" || lado === "izq" ? "I" : "D"].fija = nombre || null; f.pose(ultimaCruda); return f; };
  // marco donde va un objeto plano (teléfono) sostenido en la mano: el largo cruza la palma, la pantalla hacia fuera
  f.marcoAgarre = function (lado, o) {
    o = o || {};
    lado = lado === "I" || lado === "izq" ? "I" : "D";
    const M = manos[lado], mu = f.brazos[lado].muneca;
    f.raiz.updateMatrixWorld(true);
    const ojos = f.cabeza.localToWorld(V3(0, 0.13, 0.09));
    const centroPalma = V3(0, -0.07, 0).applyMatrix4(mu.matrixWorld);
    if (o.mirar !== false) { M.desv = 0; M.raiz.rotation.set(0, M.giro * G, 0); M.giro = giroHacia(lado, ojos.clone().sub(centroPalma).normalize()); }
    const marco = () => {
      M.raiz.rotation.set(0, M.giro * G, M.desv * G); M.raiz.updateMatrixWorld(true);
      const e = M.raiz.matrixWorld.elements;
      return { X: V3(e[0], e[1], e[2]).normalize(), Y: V3(e[4], e[5], e[6]).normalize(), Z: V3(e[8], e[9], e[10]).normalize() };
    };
    const angArriba = (m) => { const up = V3(0, 1, 0).addScaledVector(m.Z, -m.Z.y).normalize(); return Math.atan2(up.dot(m.Y.clone().negate()), up.dot(m.X)); };
    // la muñeca se desvía (±35°) para que el teléfono quede derecho; lo que falta lo gira en la mano (±18°)
    let m = marco();
    const a0 = angArriba(m) / G;
    const prueba = (d) => { M.desv = d; return Math.abs(angArriba(marco())); };
    const dA = clamp(a0, -35, 35), dB = clamp(-a0, -35, 35);
    M.desv = prueba(dA) <= prueba(dB) ? dA : dB;
    m = marco();
    const ang = clamp(angArriba(m), -40 * G, 40 * G);
    const Xh = m.X, Yh = m.Y, Zh = m.Z;
    const arriba = Xh.clone().multiplyScalar(Math.cos(ang)).addScaledVector(Yh.clone().negate(), Math.sin(ang)).normalize();
    const grosor = o.grosor || 0.009, anchoT = o.ancho || 0.072;
    // el canto lejano del teléfono queda bajo las segundas falanges: las yemas lo rodean y apoyan en el borde de la pantalla
    const pos = V3(0, -0.126, 0.019).applyMatrix4(M.raiz.matrixWorld).addScaledVector(Zh, grosor / 2 + 0.002)
      .addScaledVector(Yh, anchoT / 2 + 0.009).addScaledVector(arriba, 0.016);
    const x = V3().crossVectors(arriba, Zh).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, arriba, Zh));
    return { pos, q, normal: Zh.clone(), arriba };
  };

  // ---------------------------------------------------------------- IK públicas y modos
  f.manoA = function (lado, punto, o) {
    lado = lado === "I" || lado === "izq" ? "I" : "D";
    objetivos.mano[lado] = punto === null || punto === undefined ? null : Object.assign({ punto, peso: 1 }, o || {});
    f.pose(ultimaCruda); return f;
  };
  f.pieA = function (lado, punto, o) {
    lado = lado === "I" || lado === "izq" ? "I" : "D";
    const ob = punto === null || punto === undefined ? null : Object.assign({}, o || {});
    if (ob) ob.punto = (t) => { const p = aMundo(punto, t); return p ? p.add(V3(0, 0.072 * f.escala, -0.02)) : null; };
    objetivos.pie[lado] = ob;
    f.pose(ultimaCruda); return f;
  };
  f.modo = function (fn) { modo = fn || null; return f; };

  // ---------------------------------------------------------------- gestos (poses completas)
  const gestos = {
    sentado: () => { const p = P.sentado(); p.y = -(Lth * f.escala) - 0.02; return p; },
    explicar: (t) => { t = t || 0; const p = P.de_pie(t);
      p.hombroI = [30 + 8 * Math.sin(2.1 * t), -10, 14]; p.codoI = 78 + 14 * Math.sin(2.1 * t + 1); p.munecaI = [0, 20, 0]; p.dedosI = 10;
      p.hombroD = [36 + 9 * Math.sin(1.7 * t + 2), -6, 12]; p.codoD = 70 + 16 * Math.sin(1.7 * t + 0.4); p.munecaD = [0, 20, 0]; p.dedosD = 10;
      p.torso = [2, 4 * Math.sin(0.9 * t), 0]; p.cabeza = [-2 + 3 * Math.sin(1.3 * t), 6 * Math.sin(0.7 * t), 2 * Math.sin(1.1 * t)]; return p; },
    saludar: (t) => { t = t || 0; const p = P.de_pie(t);
      p.hombroD = [40, 0, 115]; p.codoD = 85; p.munecaD = [0, 0, 18 * Math.sin(9 * t)]; p.dedosD = 0; p.cabeza = [-3, -8, 4]; p.torso = [0, -4, -3]; return p; },
    senalar: (lado, alto) => { const l = lado === "I" || lado === "izq" ? "I" : "D"; const p = P.de_pie(0);
      p["hombro" + l] = [82 + (alto || 0), 0, 8]; p["codo" + l] = 4; p["dedos" + l] = 0; p["muneca" + l] = [0, 0, 0]; p["mano" + l] = "senalar";
      p.torso = [0, l === "D" ? -10 : 10, 0]; p.cabeza = [0, l === "D" ? -14 : 14, 0]; return p; },
    pensar: () => { const p = P.de_pie(0);
      p.hombroD = [38, 0, -6]; p.codoD = 140; p.munecaD = [10, 0, 0]; p.dedosD = 50; p.hombroI = [22, 0, -12]; p.codoI = 92; p.dedosI = 40;
      p.cabeza = [6, -6, 8]; p.cuello = [4, 0, 0]; return p; },
    brazosCruzados: () => { const p = P.de_pie(0);
      p.hombroI = [36, 0, -14]; p.hombroD = [32, 0, -14]; p.codoI = 108; p.codoD = 112; p.munecaI = p.munecaD = [0, 0, 0]; p.dedosI = p.dedosD = 40; p.torso = [-2, 0, 0]; return p; },
    celebrar: (t) => { t = t || 0; const p = P.de_pie(t); const a = 6 * Math.sin(7 * t);
      p.hombroI = [165 + a, 0, 18]; p.hombroD = [165 - a, 0, 18]; p.codoI = p.codoD = 18; p.dedosI = p.dedosD = 60; p.manoI = p.manoD = "puno"; p.cabeza = [-12, 0, 0]; p.torso = [-4, 0, 0]; return p; },
    teclear: (t) => { const p = gestos.sentado(); p.hombroI = p.hombroD = [34, 0, 10]; p.codoI = p.codoD = 64; p.torso = [11, 0, 0]; p.cabeza = [-2, 0, 0]; p.manoI = p.manoD = "teclear"; void t; return p; },
    al_volante: () => { const p = P.de_pie(0); p.hombroI = [52, 0, 16]; p.hombroD = [52, 0, 16]; p.codoI = p.codoD = 52; p.manoI = p.manoD = "volante"; p.giroI = -50; p.giroD = 50; return p; },
    remar: (t) => { t = t || 0; const ph = Math.sin(t * 0.45 * 2 * Math.PI); const p = gestos.sentado(); p.torso = [8 + 16 * ph, 0, 0]; p.hombroI = p.hombroD = [60 + 22 * ph, 0, 14]; p.codoI = p.codoD = 40 - 30 * ph; p.manoI = p.manoD = "volante"; p.giroI = -90; p.giroD = 90; return p; },
    montado: () => { const p = P.base(); p.piernaI = p.piernaD = [40, -14, 48]; p.rodillaI = p.rodillaD = 74; p.tobilloI = p.tobilloD = -12; p.torso = [3, 0, 0]; p.cabeza = [-4, 0, 0];
      p.hombroI = p.hombroD = [34, 0, 6]; p.codoI = p.codoD = 70; p.manoI = p.manoD = "correa"; p.giroI = -80; p.giroD = 80; return p; },
    cargar: (ancho_) => { const a = ancho_ || 0.36; const p = P.de_pie(0); p.torso = [-4, 0, 0]; p.hombroI = p.hombroD = [40, 0, mz(4, 22, clamp((a - 0.2) / 0.4, 0, 1))]; p.codoI = p.codoD = 74; p.manoI = p.manoD = "abierta"; p.giroI = -92; p.giroD = 92; return p; },
    pasear_perro: (lado) => { const l = lado === "I" || lado === "izq" ? "I" : "D"; const p = P.de_pie(0); p["hombro" + l] = [16, 0, 12]; p["codo" + l] = 34; p["mano" + l] = "correa"; p["giro" + l] = (l === "I" ? -1 : 1) * 60; return p; },
    acariciar: (t, lado) => { t = t || 0; const l = lado === "I" || lado === "izq" ? "I" : "D"; const p = P.de_pie(0); const u = Math.sin(t * 2 * Math.PI * 0.7);
      p.torso = [34, 0, 0]; p.cabeza = [-10, 0, 0]; p.rodillaI = p.rodillaD = 22; p.piernaI = p.piernaD = [18, 0, 3]; p.tobilloI = p.tobilloD = -6; p.y = -0.05;
      p["hombro" + l] = [72 + 8 * u, 0, 10]; p["codo" + l] = 24 - 8 * u; p["muneca" + l] = [-18, 0, 0]; p["mano" + l] = "abierta"; p["palma" + l] = [0, -1, 0]; return p; },
    telefono_oreja: (lado) => { const l = lado === "I" || lado === "izq" ? "I" : "D"; const p = P.de_pie(0);
      p["hombro" + l] = [26, 0, 36]; p["codo" + l] = 146; p["muneca" + l] = [-6, 0, -16]; p["mano" + l] = "agarre_plano"; p["giro" + l] = (l === "I" ? 1 : -1) * 10; p.cabeza = [3, 0, l === "D" ? 7 : -7]; return p; },
    mirar_celular: (lado, t) => { t = t || 0; const l = lado === "I" || lado === "izq" ? "I" : "D"; const p = P.de_pie(t); const r = Math.sin(t * 1.3) * 1.2;
      p["hombro" + l] = [24 + r, 0, -26]; p["codo" + l] = 100; p["muneca" + l] = [38, 0, 6]; p["mano" + l] = "agarre_plano"; p.cabeza = [24, 0, 0]; p.cuello = [8, 0, 0]; return p; },
  };
  const mezclarP = (a, b, u) => {      // como U.poses.mezclar, sin romper las claves de mano (texto)
    const r = {};
    for (const k in a) {
      const x = a[k], y = b[k] === undefined ? x : b[k];
      if (/^mano[ID]$/.test(k) || typeof x === "string" || typeof y === "string") {
        const nx = typeof x === "string" ? { [x]: 1 } : x, ny = typeof y === "string" ? { [y]: 1 } : y, o = {};
        if (nx) for (const n in nx) o[n] = (o[n] || 0) + nx[n] * (1 - u);
        if (ny) for (const n in ny) o[n] = (o[n] || 0) + ny[n] * u;
        r[k] = o;
      } else r[k] = Array.isArray(x) ? x.map((v, i) => mz(v, y[i], u)) : (typeof x === "number" ? mz(x, y, u) : x);
    }
    for (const k in b) if (!(k in r)) r[k] = b[k];
    return r;
  };
  f.poses = Object.assign({}, P, gestos, { mezclar: mezclarP, caminar: (fase, amp) => P.caminar(fase, amp) });
  f.posar = function (nombre) {
    const fn = f.poses[nombre];
    if (!fn) throw new Error(`[persona] pose «${nombre}» desconocida: ${Object.keys(f.poses).join(", ")}`);
    return f.pose(fn.apply(null, Array.prototype.slice.call(arguments, 1)));
  };

  // ---------------------------------------------------------------- interacciones con otras piezas
  f.teclear = function (comp, o) {
    o = o || {};
    if (!comp) { objetivos.mano.I = objetivos.mano.D = null; manos.I.fija = manos.D.fija = null; return f; }
    const c = comp.api || comp;
    const fil = (lado) => (t) => {
      let cen, anchoT, enG;
      if (c.medidas && c.medidas.teclado && c.grupo) { const tk = c.medidas.teclado; enG = c.grupo; cen = tk.centro; anchoT = tk.ancho; }
      else { cen = c.centro || c; anchoT = c.ancho || 0.3; }
      const s = lado === "I" ? 1 : -1;
      // el usuario está en +z local del equipo y mira a −z: su izquierda es −x local
      const loc = V3(cen[0] - s * anchoT * 0.2, cen[1] + 0.028, cen[2] + 0.012);
      if (enG) { enG.updateWorldMatrix(true, false); return loc.applyMatrix4(enG.matrixWorld); }
      return aMundo(c.centro ? c.centro : cen, t).add(V3(-s * anchoT * 0.2, 0.028, 0));
    };
    for (const lado of ["I", "D"]) { objetivos.mano[lado] = { punto: fil(lado), peso: 1, palma: [0, -1, 0], efector: [0, -0.112, 0], tecleo: true }; manos[lado].fija = "teclear"; }
    f.pose(ultimaCruda);
    return f;
  };
  f.alVolante = function (v, o) {
    o = o || {};
    if (!v) { objetivos.mano.I = objetivos.mano.D = null; manos.I.fija = manos.D.fija = null; manos.I.agarre = manos.D.agarre = null; return f; }
    const radio = v.radio || 0.19, grosor = v.grosor || 0.025;
    const centro = () => aMundo(v.en ? { en: v.en, pos: v.pos || v.centro } : v.centro);
    const normal = () => dirMundo(v.normal || [0, 0, -1], v.en);         // hacia quien conduce
    const giroV = () => (typeof v.giro === "function" ? v.giro(tAhora()) : v.giro || 0) * G;
    for (const [lado, s] of [["I", 1], ["D", -1]]) {
      const punto = () => {
        const c = centro(), n = normal();
        let up = V3(0, 1, 0).addScaledVector(n, -n.y); if (up.lengthSq() < 1e-6) up.set(0, 0, 1); up.normalize();
        const der = V3().crossVectors(up, n).normalize();      // derecha de quien conduce
        const a = (s > 0 ? 150 : 30) * G + giroV();
        return c.addScaledVector(der, Math.cos(a) * radio).addScaledVector(up, Math.sin(a) * radio);
      };
      objetivos.mano[lado] = { punto, peso: 1, palma: () => { const pp = punto(); return centro().sub(pp).normalize().multiplyScalar(0.75).addScaledVector(normal(), -0.65).normalize(); }, efector: [0, -0.082, 0.03] };
      manos[lado].agarre = { forma: { toro: { centro: centro, normal: () => normal(), radio, grosor } }, tipo: "cilindro", sd: null, sinGiro: true, cache: null };
      manos[lado].agarre.sd = formaDe(manos[lado].agarre.forma);
    }
    f.pose(ultimaCruda);
    return f;
  };
  f.remar = function (bote) {
    if (!bote) { objetivos.mano.I = objetivos.mano.D = null; modo = null; return f; }
    const b = bote.api || bote, remos = (b.partes && b.partes.remos) || [];
    const asa = (q) => () => { q.remo.updateWorldMatrix(true, false); return V3(q.s * -0.6, 0, 0).applyMatrix4(q.remo.matrixWorld); };
    const ladoDe = (q) => (q.s > 0 ? "D" : "I");           // de espaldas a la proa: el remo de babor queda a su derecha
    for (const q of remos) objetivos.mano[ladoDe(q)] = { punto: asa(q), peso: 1, efector: [0, -0.08, 0.02] };
    for (const q of remos) { const l = ladoDe(q); manos[l].agarre = { forma: { cilindro: { a: () => V3(q.s * -0.68, 0, 0).applyMatrix4(q.remo.matrixWorld), b: () => V3(q.s * -0.5, 0, 0).applyMatrix4(q.remo.matrixWorld), radio: 0.022 } }, tipo: "cilindro", cache: null }; manos[l].agarre.sd = formaDe(manos[l].agarre.forma); }
    modo = (t) => {
      // el tronco acompaña al remo: hacia delante cuando las asas se alejan
      let d = 0; for (const q of remos) { const p = asa(q)(); d += f.raiz.worldToLocal(p).z; }
      d /= Math.max(1, remos.length);
      const p = gestos.sentado(); p.torso = [clamp(8 + (d - 0.3) * 90, -12, 34), 0, 0]; p.cabeza = [-p.torso[0] * 0.6, 0, 0];
      p.hombroI = p.hombroD = [55, 0, 14]; p.codoI = p.codoD = 40;
      void t; return p;
    };
    return f;
  };
  f.montado = function (asiento, o) {
    o = o || {};
    if (!asiento) { modo = null; objetivos.mano.I = objetivos.mano.D = objetivos.pie.I = objetivos.pie.D = null; return f; }
    const en = asiento.isObject3D ? asiento : asiento.grupo;
    const riendas = o.riendas || [0, 0.3, 0.36];
    for (const [lado, s] of [["I", 1], ["D", -1]]) {
      objetivos.mano[lado] = { punto: { en, pos: [s * 0.075 + riendas[0], riendas[1], riendas[2]] }, peso: 1, palma: [-s * 0.9, -0.3, 0.2] };
      if (o.estribos) { const e = o.estribos[s > 0 ? 0 : 1]; objetivos.pie[lado] = { punto: (t) => { const p = aMundo({ en, pos: e }, t); return p.add(V3(0, 0.072 * f.escala, -0.02)); }, mu: 3e-5 }; }
    }
    modo = () => gestos.montado();
    f.pose(gestos.montado());
    return f;
  };
  f.cargar = function (objeto, o) {
    o = o || {};
    if (!objeto) { modo = null; objetivos.mano.I = objetivos.mano.D = null; manos.I.agarre = manos.D.agarre = null; return f; }
    const g = objeto.isObject3D ? objeto : objeto.grupo;
    const caja = new THREE.Box3().setFromObject(g), tam = caja.getSize(V3());
    const alto = o.altura === undefined ? 0.98 * altura / 1.72 : o.altura, dist = o.distancia === undefined ? 0.2 + tam.z / 2 : o.distancia;
    f.raiz.add(g); g.position.set(0, alto - tam.y / 2, dist); g.rotation.set(0, 0, 0);
    // centro de la caja respecto a su origen
    g.updateMatrixWorld(true); const c0 = new THREE.Box3().setFromObject(g).getCenter(V3()); const off = f.raiz.worldToLocal(c0).sub(g.position);
    g.position.sub(V3(off.x, 0, 0));
    for (const [lado, s] of [["I", 1], ["D", -1]]) {
      objetivos.mano[lado] = { punto: () => { g.updateWorldMatrix(true, false); const c = new THREE.Box3().setFromObject(g).getCenter(V3()); const loc = f.raiz.worldToLocal(c); loc.x += s * (tam.x / 2 + 0.012); loc.y -= tam.y * 0.15; return f.raiz.localToWorld(loc); }, peso: 1, palma: () => V3(-s, 0.25, 0).transformDirection(f.raiz.matrixWorld), efector: [0, -0.07, 0.012] };
    }
    modo = () => gestos.cargar(tam.x);
    f.pose(gestos.cargar(tam.x));
    return f;
  };
  f.acariciar = function (objetivo, o) {
    o = o || {};
    const lado = o.lado === "I" || o.lado === "izq" ? "I" : "D";
    if (!objetivo) { modo = null; objetivos.mano[lado] = null; return f; }
    const cabezaObj = objetivo.puestos && objetivo.puestos.cabeza ? objetivo.puestos.cabeza : objetivo.api && objetivo.api.puestos ? objetivo.api.puestos.cabeza : objetivo;
    objetivos.mano[lado] = { punto: (t) => { const p = aMundo(cabezaObj, t); return p.add(V3(0, 0.07 + 0.01 * Math.sin(t * 4.4), 0)).add(V3(0, 0, -0.04 * Math.sin(t * 4.4)).transformDirection(f.raiz.matrixWorld).multiplyScalar(0.04)); }, peso: 1, palma: [0, -1, 0], efector: [0, -0.07, 0.02] };
    modo = (t) => {
      const pc = aMundo(cabezaObj, t), hom = f.brazos[lado].hombro.getWorldPosition(V3());
      const baja = clamp((hom.y - pc.y - 0.35) / 0.55, 0, 1.2);
      const p = P.de_pie(t); p.torso = [55 * baja, 0, 0]; p.cabeza = [-30 * baja, 0, 0];
      const rod = 40 * clamp(baja - 0.5, 0, 1); p.rodillaI = p.rodillaD = rod; p.piernaI = p.piernaD = [rod * 0.5 + 10 * baja, 0, 3]; p.tobilloI = p.tobilloD = -rod * 0.5; p.y = -0.12 * clamp(baja - 0.5, 0, 1) * altura / 1.72;
      p["mano" + lado] = "abierta";
      return p;
    };
    return f;
  };
  f.pasearPerro = function (lado) { return f.posar("pasear_perro", lado || "D"); };

  // ---------------------------------------------------------------- cara viva: expresiones, visemas, párpados, mirada
  const EXPR = {
    neutral: {},
    sonrisa: { comI: 0.0068, comD: 0.0068, ancho: 0.17, abre: 0.1, dientes: 0.7, mejillas: 1, piI: 13, piD: 13, ceI: 0.0012, ceD: 0.0012 },
    sorpresa: { ciI: 0.0065, ciD: 0.0065, ceI: 0.0055, ceD: 0.0055, arco: 0.6, psI: 16, psD: 16, piI: -6, piD: -6, abre: 0.48, redonda: 0.5 },
    enojo: { ciI: -0.0048, ciD: -0.0048, ceI: 0.0016, ceD: 0.0016, junta: 1, psI: -9, psD: -9, piI: 9, piD: 9, comI: -0.0022, comD: -0.0022, ancho: -0.06, aprieta: 0.9 },
    tristeza: { ciI: 0.0048, ciD: 0.0048, ceI: -0.0026, ceD: -0.0026, junta: 0.35, psI: -10, psD: -10, comI: -0.0042, comD: -0.0042, labioInf: 0.7, my: -0.35 },
    miedo: { ciI: 0.0062, ciD: 0.0062, ceI: 0.0022, ceD: 0.0022, junta: 0.55, psI: 15, psD: 15, piI: 3, piD: 3, abre: 0.26, ancho: 0.12, comI: -0.0022, comD: -0.0022, dientes: 0.6 },
    duda: { ciI: 0.0058, ceI: 0.0052, ciD: -0.0016, junta: 0.2, psD: -8, comI: 0.0022, comD: -0.0012, ancho: -0.05, mx: 0.35, my: 0.28 },
    concentrado: { ciI: -0.0024, ciD: -0.0024, junta: 0.8, psI: -9, psD: -9, piI: 7, piD: 7, ancho: -0.07, aprieta: 0.6, comI: -0.0012, comD: -0.0012, my: -0.22 },
  };
  const CLAVES = ["ciI", "ciD", "ceI", "ceD", "junta", "arco", "psI", "psD", "piI", "piD", "abre", "ancho", "comI", "comD", "redonda", "dientes", "aprieta", "mejillas", "labioInf", "mx", "my"];
  f.cara = { neutral: 0, sonrisa: 0, sorpresa: 0, enojo: 0, tristeza: 0, miedo: 0, duda: 0, concentrado: 0 };
  f.mirada = { x: 0, y: 0 }; f.cejas = 0;
  if (op.expresion) { if (typeof op.expresion === "string") { if (op.expresion in f.cara) f.cara[op.expresion] = 1; } else for (const k in op.expresion) if (k in f.cara) f.cara[k] = op.expresion[k]; }
  const tramosExpr = [];
  f.expresar = function (x, o) {
    o = Object.assign({ t0: 0, dur: 0.35, hasta: Infinity, peso: 1 }, o || {});
    const pesos = typeof x === "string" ? { [x]: 1 } : x || {};
    tramosExpr.push({ pesos, t0: o.t0, dur: Math.max(0.01, o.dur), hasta: o.hasta, peso: o.peso });
    return { t1: o.t0 + o.dur };
  };
  // visemas (español: la ortografía basta)
  const VIS = { A: { abre: 0.78, ancho: 0.04 }, E: { abre: 0.42, ancho: 0.16, dientes: 0.55 }, I: { abre: 0.2, ancho: 0.22, dientes: 0.85 }, O: { abre: 0.55, ancho: -0.18, redonda: 0.75 },
    U: { abre: 0.2, ancho: -0.3, redonda: 1 }, M: { abre: 0, aprieta: 0.75 }, F: { abre: 0.08, dientes: 1, labioInf: -0.6 }, C: { abre: 0.2, ancho: 0.06, dientes: 0.45 }, R: {} };
  const letraVis = (ch) => ("aá".includes(ch) ? "A" : "eé".includes(ch) ? "E" : "iíy".includes(ch) ? "I" : "oó".includes(ch) ? "O" : "uúü".includes(ch) ? "U" : "mbpv".includes(ch) ? "M" : ch === "f" ? "F" : /[a-zñ]/.test(ch) ? "C" : null);
  function clavesPalabras(h) {
    const pal = (VMg && VMg.escena && VMg.escena.palabras) || [];
    const keys = [];
    for (let w = 0; w < pal.length; w++) {
      const P_ = pal[w], t0 = Math.max(h.desde, P_.rel_inicio), t1 = Math.min(h.hasta, P_.rel_fin);
      if (t1 <= t0) continue;
      const txt = String(P_.texto || "").toLowerCase().replace(/ch/g, "c").replace(/ll/g, "y").replace(/qu/g, "k").replace(/rr/g, "r").replace(/h/g, "");
      const seq = [];
      for (const ch of txt) { const v = letraVis(ch); if (v) seq.push({ v, w: "AEIOU".includes(v) ? 2 : 1 }); }
      if (!seq.length) seq.push({ v: "C", w: 1 });
      const W = seq.reduce((s, x) => s + x.w, 0), dur = t1 - t0;
      if (!keys.length || t0 - keys[keys.length - 1].t > 0.14) keys.push({ t: t0 - 0.05, v: "R" });
      let acc_ = 0;
      for (const x of seq) { keys.push({ t: t0 + ((acc_ + x.w / 2) / W) * dur, v: x.v }); acc_ += x.w; }
      const sig = pal[w + 1];
      if (!sig || sig.rel_inicio - t1 > 0.14) keys.push({ t: t1 + 0.06, v: "R" });
    }
    return keys;
  }
  function clavesSinteticas(h) {
    const keys = [{ t: h.desde - 0.02, v: "R" }], fin = Math.min(h.hasta, h.desde + 600);
    let t = h.desde + 0.04, i = 0;
    const ciclo = ["A", "E", "O", "A", "I", "M", "E", "A", "U", "C"];
    while (t < fin) { keys.push({ t, v: ciclo[Math.floor(K.hash(i, op.semilla + 77) * ciclo.length)] }); t += 0.11 + 0.08 * K.hash(i + 999, op.semilla); i++; }
    if (isFinite(h.hasta)) keys.push({ t: h.hasta + 0.05, v: "R" });
    return keys;
  }
  const habla = [];
  f.hablar = function (o) { habla.push(Object.assign({ desde: 0, hasta: Infinity, palabras: false, intensidad: 1, _keys: null }, o || {})); return f; };
  f.boca = null; f.ojos = null;
  function visemaEn(t) {   // → {params, w}
    const out = { abre: 0, ancho: 0, redonda: 0, dientes: 0, aprieta: 0, labioInf: 0 };
    let hay = 0;
    for (const h of habla) {
      if (t < h.desde - 0.1 || t > h.hasta + 0.1) continue;
      if (!h._keys) h._keys = h.palabras ? clavesPalabras(h) : clavesSinteticas(h);
      const k = h._keys; if (!k.length) continue;
      let lo = 0, hi = k.length - 1;
      if (t <= k[0].t || t >= k[hi].t) continue;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (k[m].t <= t) lo = m; else hi = m; }
      const u = sstep(0, 1, (t - k[lo].t) / Math.max(1e-3, k[hi].t - k[lo].t));
      const a = VIS[k[lo].v], b = VIS[k[hi].v];
      for (const c in out) { const val = h.intensidad * mz(a[c] || 0, b[c] || 0, u); if (Math.abs(val) > Math.abs(out[c])) out[c] = val; }
      hay = 1;
    }
    return hay ? out : null;
  }
  const parp = (t) => {      // parpadeos cada ~2,5–5 s, de 0,15 s (1 = abierto)
    if (!op.parpadeo) return 1;
    const per = 3.6, n = Math.floor(t / per);
    for (const k of [n, n - 1]) {
      const t0 = k * per + K.hash(k, op.semilla) * (per - 0.4);
      const u = (t - t0) / 0.15;
      if (u >= 0 && u <= 1) return u < 0.4 ? 1 - sstep(0, 0.4, u) : sstep(0.4, 1, u);
    }
    return 1;
  };
  const cejaBase = (s, nP, out) => {
    for (let i = 0; i < nP; i++) {
      const u = i / (nP - 1);
      out[i].set(s * mz(xO - 0.0165, xO + 0.0235, u), yO + (NUEVA ? 0.0178 : 0.0205) +0.0038 * Math.sin(Math.PI * mz(0.15, 1, u)) - 0.0022 * u + 0.0015 * ro.cejas, 0);
    }
  };
  function evaluarCara(t) {
    const q = {}; for (const c of CLAVES) q[c] = 0;
    const pesos = Object.assign({}, f.cara);
    for (const tr of tramosExpr) {
      if (t < tr.t0) continue;
      const w = tr.peso * sstep(tr.t0, tr.t0 + tr.dur, t) * (t > tr.hasta ? 1 - sstep(tr.hasta, tr.hasta + tr.dur, t) : 1);
      for (const k in pesos) pesos[k] *= 1 - w;
      for (const k in tr.pesos) if (k in pesos) pesos[k] += tr.pesos[k] * w;
    }
    for (const k in pesos) { const w = clamp(pesos[k], 0, 1.5), e = EXPR[k]; if (!e || !w) continue; for (const c in e) q[c] += e[c] * w; }
    const v = visemaEn(t);
    if (v) {
      q.abre = Math.max(q.abre * 0.5, v.abre); q.ancho = q.ancho * 0.6 + v.ancho; q.redonda = Math.max(q.redonda * 0.5, v.redonda);
      q.dientes = Math.max(q.dientes, v.dientes); q.aprieta = Math.max(q.aprieta * 0.4, v.aprieta); q.labioInf += v.labioInf;
      q.comI *= 0.7; q.comD *= 0.7;
    }
    if (f.boca !== null && f.boca !== undefined) q.abre = clamp(f.boca, 0, 1);
    q.ciI += 0.004 * f.cejas; q.ciD += 0.004 * f.cejas; q.ceI += 0.004 * f.cejas; q.ceD += 0.004 * f.cejas;
    q.mx += f.mirada.x || 0; q.my += f.mirada.y || 0;
    return q;
  }
  function animarCara(L, t, q) {
    if (op.cara === "ninguna") return;
    const abre = clamp(q.abre, 0, 1.1);
    // malla: mandíbula y mejillas
    const infl = [clamp(abre, 0, 1.1), clamp(q.mejillas, 0, 1.2)];
    L.cabeza.morphTargetInfluences[0] = infl[0]; L.cabeza.morphTargetInfluences[1] = infl[1];
    if (L.barba) { L.barba.morphTargetInfluences[0] = infl[0]; }
    L.boca.aplicar({ ancho: q.ancho, comI: q.comI, comD: q.comD, redonda: q.redonda, dientes: q.dientes, aprieta: q.aprieta, labioInf: q.labioInf }, abre);
    // ojos: mirada; párpados: expresión + parpadeo (+ api.ojos)
    const pa = f.ojos === null || f.ojos === undefined ? parp(t) : clamp(f.ojos, 0, 1);
    const mx = clamp(q.mx, -1, 1), my = clamp(q.my, -1, 1);
    for (const o of L.ojos) o.rotation.set(-my * 16 * G, mx * 24 * G, 0);
    if (L.parpadosN) for (const pp of L.parpadosN) {
      const lado = pp.s > 0 ? "I" : "D";
      let aU = clamp(20 + q["ps" + lado] + 7 * my, -2, 60), aL = clamp(-29 + q["pi" + lado] + 5 * my, -48, -6);
      aU = mz(-16, aU, pa); aL = mz(-12, aL, Math.sqrt(pa));
      pp.actualizar(aU, aL, -pp.s * ((q["ci" + lado] - q["ce" + lado]) * 2100 + q.junta * 4) * G);
    }
    for (const pp of L.parpados) {
      const lado = pp.s > 0 ? "I" : "D";
      let aU = clamp(22 + q["ps" + lado] + 7 * my, -2, 62), aL = clamp(-33 + q["pi" + lado] + 5 * my, -50, -4);
      aU = mz(-13, aU, pa); aL = mz(-8, aL, Math.sqrt(pa));
      const roll = -pp.s * ((q["ci" + lado] - q["ce" + lado]) * 2100 + q.junta * 4) * G;
      pp.ps.rotation.set(-aU * G, 0, roll); pp.pi.rotation.set(-aL * G, 0, roll * 0.4);
    }
    if (!L.parpados.length && !L.parpadosN) for (const o of L.ojos) o.scale.y = 0.12 + 0.88 * pa;
    if (L.brillos) L.brillos.visible = pa > 0.55 && (L.parpados.length > 0 || !!L.parpadosN);
    // cejas
    for (const c of L.cejas) {
      const lado = c.s > 0 ? "I" : "D", n = c.pts.length;
      const clave = [q["ci" + lado], q["ce" + lado], q.arco, q.junta].join();
      if (c.clave === clave) continue; c.clave = clave;
      cejaBase(c.s, n, c.pts);
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), p = c.pts[i];
        p.y += mz(q["ci" + lado], q["ce" + lado], u) + q.arco * 0.0028 * Math.sin(Math.PI * u) - 0.0012 * q.junta * (1 - u);
        p.x -= c.s * q.junta * 0.0035 * (1 - u) * (1 - 0.5 * u);
        p.z = zCaraRapida(p.x, p.y) + 0.0016;
      }
      c.g.actualizar(c.pts, c.rad);
    }
  }
  // z de la frente para las cejas: tabla
  const ZC = { x0: -0.06, y0: yO + 0.005, dx: 0.003, dy: 0.0025, nx: 41, ny: 14, z: null };
  ZC.z = new Float32Array(ZC.nx * ZC.ny);
  for (let i = 0; i < ZC.ny; i++) for (let j = 0; j < ZC.nx; j++) ZC.z[i * ZC.nx + j] = zCara(ZC.x0 + j * ZC.dx, ZC.y0 + i * ZC.dy);
  const zCaraRapida = (x, y) => {
    const fx = clamp((x - ZC.x0) / ZC.dx, 0, ZC.nx - 1.001), fy = clamp((y - ZC.y0) / ZC.dy, 0, ZC.ny - 1.001);
    const j = Math.floor(fx), i = Math.floor(fy), u = fx - j, v = fy - i, Z = ZC.z, n = ZC.nx;
    return mz(mz(Z[i * n + j], Z[i * n + j + 1], u), mz(Z[(i + 1) * n + j], Z[(i + 1) * n + j + 1], u), v);
  };

  // ---------------------------------------------------------------- maletín: la mano derecha lo agarra por el asa
  if (acc.maletin) {
    const cB = col(acc.maletin === true ? "#4a3122" : acc.maletin, "ropa"), g = new THREE.Group();
    const caja = new THREE.Mesh(K.V.caja(0.085, 0.28, 0.4, { radio: 0.02 }).geometry, K.mat("cuero", cB)); caja.castShadow = true; caja.position.y = -0.2; g.add(caja);
    const asa = malla(new THREE.TorusGeometry(0.045, 0.009, 6, 14, Math.PI), K.mat("cuero", oscurecer(cB, 0.7)), false); asa.rotation.y = Math.PI / 2; asa.position.y = -0.06; g.add(asa);
    for (const z of [0.12, -0.12]) { const c = malla(new THREE.BoxGeometry(0.09, 0.025, 0.03), K.mat("metal"), false); c.position.set(0, -0.075, z); g.add(c); }
    const pmM = 0.6 + 0.4 * prop.manos;     // el asa queda dentro del puño (mano girada con la palma al muslo)
    g.position.set(0.021 * pmM, -0.074 * pmM, 0.005 * pmM); g.scale.setScalar(1 / f.escala * (altura / 1.72));
    f.brazos.D.muneca.add(g); partes.accesorios.maletin = g;
    f.brazos.D.maletin = g;
    manos.D.fija = "correa";
  }

  // ---------------------------------------------------------------- nivel de detalle: de lejos la versión barata
  function asegurarNivel(nombre) {
    if (!nivel[nombre]) {
      nivel[nombre] = construirNivel(nombre === "alto");
      if (acc.gorra) for (const p of nivel[nombre].pelos) if (p !== nivel[nombre].casco && (est === "mono" || est === "afro" || est === "rizado")) p.visible = false;
      for (const l of ["I", "D"]) { manos[l].mallas[nombre] = manos[l].hacer(nombre === "alto"); }
      K.soldarCosturas(cab);
    }
    for (const n of ["alto", "bajo"]) if (nivel[n]) {
      nivel[n].grupo.visible = n === nombre;
      for (const l of ["I", "D"]) if (manos[l].mallas[n]) manos[l].mallas[n].visible = n === nombre;
    }
    activo = nivel[nombre];
    partes.pelo = activo.pelos;
  }
  asegurarNivel(nivelInicial);
  const _cam = V3(), _cab = V3();
  const visible = () => { for (let o = f.raiz; o; o = o.parent) if (!o.visible) return false; return true; };
  K.V.previo((t) => {
    tUlt = t;
    if (!visible()) return;                                     // oculta: nada que actualizar
    if (modo) { f.pose(modo(t)); f.raiz.updateMatrixWorld(true); }
    else if (objetivos.mano.I || objetivos.mano.D || objetivos.pie.I || objetivos.pie.D) { f.pose(ultimaCruda); f.raiz.updateMatrixWorld(true); }
    for (const lado of ["I", "D"]) agarrarAhora(lado);
    if (falda) {    // la falda sigue a los muslos (media y separación) sin atravesarlos
      const aI = -f.piernas.I.pierna.rotation.x, aD = -f.piernas.D.pierna.rotation.x;
      const media = (aI + aD) / 2, sep = Math.abs(aI - aD);
      falda.rotation.x = -media * 0.78;
      falda.scale.set(1.08 + sep * 0.25, 1 - 0.22 * Math.sin(clamp(media, 0, 1.6)), 0.8 + sep * 0.7);
      falda.updateMatrixWorld(true);
    }
    const cam = K.V.camara; cam.getWorldPosition(_cam); f.cabeza.getWorldPosition(_cab);
    const dist = Math.max(0.05, _cam.distanceTo(_cab)), px = (0.24 * hc * f.escala) / (2 * dist * Math.tan((cam.fov || 30) * G / 2)) * 1920;
    if (DET === "auto") {      // más de ~90 px de cabeza: cara y manos finas
      const quiero = px > 90 ? "alto" : "bajo";
      if (nivel[quiero] !== activo) asegurarNivel(quiero);
    }
    if (activo && px > 14) { animarCara(activo, t, evaluarCara(t)); activo.grupo.updateMatrixWorld(true); }
    for (const lado of ["I", "D"]) manos[lado].raiz.updateMatrixWorld(true);
  });
  K.alCuadro((t) => { tUlt = t; });

  f.grupo = f.raiz;
  f._cabeza = { puntoCabeza, C: H.C, nueva: NUEVA, det: DET, nivel: () => (activo && activo.alto ? "alto" : "bajo"), tris: () => { let n = 0; cab.traverse((o) => { if (o.isMesh && o.visible && o.geometry.index) n += o.geometry.index.count / 3; }); return n; } };          // depuración (medir el contorno contra referencias)
  f.partes = Object.assign(partes, { cabeza: f.cabeza, manos });
  Object.defineProperty(partes, "ojos", { get: () => activo.ojos, enumerable: true });
  Object.defineProperty(partes, "boca", { get: () => (activo.boca ? activo.boca.malla : null), enumerable: true });
  f.manos = { poses: MP };
  f.medidas = { altura, ojos: null, hombros: 0.38 * ancho * prop.hombros * f.escala, cadera: (0.075 + 0.42 * prop.piernas + 0.44 * prop.piernas) * f.escala,
    espalda: +(-espaldaTorso(0.06) * f.escala).toFixed(3) };
  f.raiz.updateMatrixWorld(true);
  { const pO = V3(xO, yO, 0); cab.localToWorld(pO); f.medidas.ojos = +f.raiz.worldToLocal(pO).y.toFixed(3); }
  K.soldarCosturas(f.raiz);
  f.pose(P.de_pie(0));
  if (activo) animarCara(activo, 0, evaluarCara(0));
  return f;
});
