/* BIBLIOTECA · farola — farola urbana: moderna (brazo curvo y luminaria plana), doble (dos brazos opuestos) o
 * clásica (fuste con basa y farol de cuatro caras). Origen en la base del poste (sobre la acera); el brazo
 * vuela hacia +z (hacia la calzada); izquierda = +x. Solo usa V (vm-3d.js).
 *
 * const f = VMBiblioteca.crear("farola", {en: V, tipo: "moderna", nivel: 1, luz: true, desnivel: 0.15}).api;
 * Parámetros: tipo (moderna|doble|clasica) · altura (m del poste; null = 7 moderna/doble, 4 clásica) · brazo (m de
 *   vuelo; null = 1,8) · nivel (0…1 al empezar) · luz (false; true añade una SpotLight real por luminaria: cara,
 *   úsala solo en las farolas cercanas a cámara) · potencia (candelas de esa luz, 140) · sombra (la luz real
 *   proyecta sombra; false) · halo (resplandor alrededor de la luminaria) · charco (mancha de luz en el suelo) ·
 *   desnivel (m que el suelo bajo la luminaria está por debajo de la base: 0,15 si la farola está en la acera y
 *   la luz cae sobre la calzada) · colorPoste, colorLuz (color; null = del tema) · detalle ("alto" | "bajo").
 * api (ANIMABLE con GSAP: VM.tl.to(f, {nivel: 1, duration: .4}, t)):
 *   nivel (0…1+, intensidad de lente, halo, charco y luz real) · parpadeo (0…1: cuánto falla, determinista en t)
 *   punto(i = 0) → [x,y,z] de la luminaria i en coordenadas de la farola · medidas {alto, vuelo, luminarias}
 *   partes {poste, brazos[], lentes[], halos[], charcos[], luces[]}.
 */
VMBiblioteca.definir("farola", /*META*/{
  "id": "farola",
  "nombre": "Farola",
  "categoria": "ciudad",
  "etiquetas": ["farola", "poste de luz", "alumbrado", "luminaria", "farol", "calle", "acera", "noche", "ciudad", "parque"],
  "descripcion": "Farola urbana moderna, doble o clásica con lente emisiva, halo, charco de luz en el suelo y luz real opcional; encendido y parpadeo animables.",
  "dimensiones": {"alto": 7.2, "ancho": 0.5, "fondo": 2.1, "nota": "moderna; clásica 0,6 × 0,6 × 4,6"},
  "apoyo": "base del poste en el suelo (acera); el brazo vuela hacia +z",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "tipo": {"defecto": "moderna", "tipo": "texto", "opciones": ["moderna", "doble", "clasica"]},
    "altura": {"defecto": null, "tipo": "numero|null"},
    "brazo": {"defecto": null, "tipo": "numero|null"},
    "nivel": {"defecto": 0, "tipo": "numero 0-1"},
    "luz": {"defecto": false, "tipo": "booleano"},
    "potencia": {"defecto": 140, "tipo": "numero"},
    "sombra": {"defecto": false, "tipo": "booleano"},
    "halo": {"defecto": true, "tipo": "booleano"},
    "charco": {"defecto": true, "tipo": "booleano"},
    "desnivel": {"defecto": 0, "tipo": "numero"},
    "semilla": {"defecto": 1, "tipo": "numero"},
    "colorPoste": {"defecto": null, "tipo": "color|null"},
    "colorLuz": {"defecto": null, "tipo": "color|null"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]}
  },
  "variantes": ["moderna", "doble", "clasica"],
  "presets": {
    "avenida": {"tipo": "doble", "altura": 9, "brazo": 2.2},
    "parque": {"tipo": "clasica", "altura": 3.6},
    "noche": {"nivel": 1, "luz": true}
  },
  "animaciones": ["nivel", "parpadeo"],
  "muestras": [
    {"titulo": "moderna · apagada", "opciones": {"tipo": "moderna"}, "vista": {"az": 60, "el": 8, "dist": 17}},
    {"titulo": "moderna · encendida", "opciones": {"tipo": "moderna", "nivel": 1}, "vista": {"az": 60, "el": 8, "dist": 17}},
    {"titulo": "doble · luz real", "opciones": {"tipo": "doble", "nivel": 1, "luz": true}, "vista": {"az": 75, "el": 10, "dist": 19}},
    {"titulo": "clasica · encendida", "opciones": {"tipo": "clasica", "nivel": 1}, "vista": {"az": 30, "el": 8, "dist": 11}},
    {"titulo": "clasica · apagada", "opciones": {"preset": "parque"}, "vista": {"az": 30, "el": 8, "dist": 10}},
    {"titulo": "luminaria · cerca", "opciones": {"tipo": "moderna", "nivel": 0.8, "charco": false}, "vista": {"az": 120, "el": 2, "cerca": true, "dist": 4.5}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const tipo = ["moderna", "doble", "clasica"].includes(op.tipo) ? op.tipo : "moderna";
  const alto = op.detalle !== "bajo", seg = K.segmentos;
  const H = op.altura || (tipo === "clasica" ? 4 : 7), B = op.brazo || 1.8;
  const mezcla = (a, b, u) => K.color(a).lerp(K.color(b), u);
  const cPoste = op.colorPoste ? K.color(op.colorPoste) : mezcla("oscuro", "neutro", 0.28);
  const cLuz = op.colorLuz ? K.color(op.colorLuz) : K.color("faro");
  const mPoste = K.mat("pintura", cPoste, { roughness: 0.45, clearcoat: 0.3 });
  const mMetal = K.mat("metal", mezcla("metal", "oscuro", 0.35), { roughness: 0.4 });
  const mLente = K.mat("plastico", cLuz.clone().lerp(K.color("claro"), 0.5), { emissive: cLuz, emissiveIntensity: 0, unico: true, roughness: 0.25 });

  const g = new THREE.Group(); g.name = "farola-" + tipo;
  const partes = { brazos: [], lentes: [], halos: [], charcos: [], luces: [] };
  const add = (geo, m, x, y, z, sombra, padre) => { const o = K.malla(geo, m, sombra !== false); o.position.set(x || 0, y || 0, z || 0); (padre || g).add(o); return o; };
  const puntos = [];

  // ---------------------------------------------------------------- poste
  if (tipo === "clasica") {
    const perfil = [[0, 0], [0.24, 0], [0.24, 0.08], [0.2, 0.14], [0.2, 0.5], [0.15, 0.62], [0.12, 0.66], [0.12, 0.9], [0.09, 1.0], [0.075, 1.08], [0.075, H - 0.32], [0.1, H - 0.26], [0.1, H - 0.2], [0.06, H - 0.16], [0, H - 0.16]];
    const torno = new THREE.LatheGeometry(perfil.map((p) => new THREE.Vector2(p[0], p[1])), seg(alto ? 28 : 12));
    partes.poste = add(torno, mPoste);
    if (alto) for (let k = 0; k < 6; k++) {                           // estrías del fuste
      const a = k / 6 * Math.PI * 2, e = add(new THREE.BoxGeometry(0.02, H - 1.5, 0.02), mPoste, Math.cos(a) * 0.072, 1.08 + (H - 1.5) / 2, Math.sin(a) * 0.072, false);
      e.rotation.y = -a;
    }
    // farol de cuatro caras: base, vidrio emisivo troncopiramidal, montantes y sombrerete
    const y0 = H - 0.16;
    add(new THREE.CylinderGeometry(0.12, 0.16, 0.1, 4, 1).rotateY(Math.PI / 4), mPoste, 0, y0 + 0.05, 0);
    const vid = add(new THREE.CylinderGeometry(0.24, 0.16, 0.5, 4, 1).rotateY(Math.PI / 4), mLente, 0, y0 + 0.35, 0, false);
    partes.lentes.push(vid);
    if (alto) for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2, m = add(new THREE.BoxGeometry(0.03, 0.54, 0.03), mPoste, 0, y0 + 0.35, 0, false);
      m.position.x = Math.cos(a) * 0.2; m.position.z = Math.sin(a) * 0.2; m.rotation.set(Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16);
    }
    add(new THREE.CylinderGeometry(0.06, 0.33, 0.26, 4, 1).rotateY(Math.PI / 4), mPoste, 0, y0 + 0.73, 0);
    add(new THREE.SphereGeometry(0.05, seg(12), seg(8)), mPoste, 0, y0 + 0.88, 0);
    puntos.push([0, y0 + 0.35, 0]);
  } else {
    // basa con pernos, fuste cónico
    add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, seg(24)), mMetal, 0, 0.02, 0);
    add(new THREE.CylinderGeometry(0.11, 0.15, 0.6, seg(24)), mPoste, 0, 0.34, 0);
    if (alto) for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; add(new THREE.CylinderGeometry(0.018, 0.018, 0.05, 8), mMetal, Math.cos(a) * 0.16, 0.06, Math.sin(a) * 0.16, false); }
    partes.poste = add(new THREE.CylinderGeometry(0.06, 0.09, H - 0.6, seg(20)), mPoste, 0, 0.6 + (H - 0.6) / 2, 0);
    add(new THREE.SphereGeometry(0.062, seg(14), seg(8), 0, Math.PI * 2, 0, Math.PI / 2), mPoste, 0, H, 0);
    const lados = tipo === "doble" ? [1, -1] : [1];
    for (const s of lados) {
      // brazo curvo: sale del poste 0,9 m por debajo de la punta y llega horizontal al vuelo B
      const c = new THREE.CubicBezierCurve3(new THREE.Vector3(0, H - 0.9, 0), new THREE.Vector3(0, H - 0.1, 0.05 * s),
        new THREE.Vector3(0, H + 0.05, 0.35 * B * s), new THREE.Vector3(0, H + 0.05, (B - 0.3) * s));
      const brazo = add(new THREE.TubeGeometry(c, alto ? 24 : 10, 0.042, seg(10), false), mPoste);
      partes.brazos.push(brazo);
      // luminaria: cuerpo plano redondeado, lente emisiva por debajo
      const cab = new THREE.Group(); cab.position.set(0, H + 0.05, B * s); cab.rotation.x = s * 0.06; g.add(cab);
      add(V.caja(0.3, 0.1, 0.72, { radio: 0.045, segmentos: alto ? 3 : 1, material: mPoste }).geometry, mPoste, 0, 0.02, 0, true, cab);
      add(new THREE.BoxGeometry(0.22, 0.02, 0.56), mLente, 0, -0.035, 0, false, cab);
      partes.lentes.push(cab.children[1]);
      if (alto) add(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10).rotateX(Math.PI / 2), mPoste, 0, 0.02, -0.38 * s, false, cab);
      puntos.push([0, H - 0.02, B * s]);
    }
  }

  // ---------------------------------------------------------------- resplandor, charco y luz real
  const cache = T.__cache;
  const txCharco = cache.get("farola:charco") || cache.set("farola:charco", V.textura(256, 256, (c, w, h) => {
    const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.55)"); gr.addColorStop(0.7, "rgba(255,255,255,0.15)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
  })).get("farola:charco");
  const mCharco = new THREE.MeshBasicMaterial({ map: txCharco, color: cLuz, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  for (const p of puntos) {
    if (op.halo !== false) {
      const s = V.halo({ pos: p, color: cLuz, tam: tipo === "clasica" ? 1.8 : 2.4, intensidad: 1 });
      if (s.parent) s.parent.remove(s);
      s.position.set(p[0], p[1] - (tipo === "clasica" ? 0 : 0.08), p[2]); s.material = s.material.clone(); g.add(s); partes.halos.push(s);
    }
    if (op.charco !== false) {
      const R = Math.min(9, (p[1] + (op.desnivel || 0)) * 0.9);
      const ch = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2).rotateX(-Math.PI / 2), mCharco);
      ch.position.set(p[0], -(op.desnivel || 0) + 0.012, p[2] + (p[2] ? Math.sign(p[2]) * 0.3 : 0)); ch.renderOrder = 2; g.add(ch); partes.charcos.push(ch);
    }
    if (op.luz) {
      const L = new THREE.SpotLight(cLuz, 0, 26, 58 * K.G, 0.7, 1.4);
      L.position.set(p[0], p[1] - 0.06, p[2]);
      const obj = new THREE.Object3D(); obj.position.set(p[0], -(op.desnivel || 0), p[2] + (p[2] ? Math.sign(p[2]) * 0.6 : 0)); g.add(obj); L.target = obj;
      if (op.sombra) { L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -0.0004; L.shadow.camera.near = 0.3; }
      g.add(L); partes.luces.push(L);
    }
  }

  // ---------------------------------------------------------------- api
  const api = { nivel: op.nivel || 0, parpadeo: 0 };
  const semP = Math.round((op.semilla || 0) * 131 + H * 17);
  K.alCuadro((t) => {
    let n = Math.max(0, api.nivel);
    if (api.parpadeo > 0) {                           // fallo de tubo: cortes breves y zumbido, determinista en t
      const k = Math.floor(t * 15), h = K.hash(k, semP), h2 = K.hash(Math.floor(t * 4), semP + 9);
      const corte = h2 < 0.35 * api.parpadeo ? (h < 0.6 ? 0.08 : 0.5) : 1;
      n *= 1 - api.parpadeo * 0.12 * K.hash(k, semP + 3) - (1 - corte) * clamp(api.parpadeo * 1.5, 0, 1);
      n = Math.max(0, n);
    }
    mLente.emissiveIntensity = n * T.brillo * 1.6;
    for (const s of partes.halos) { s.material.color.copy(cLuz).multiplyScalar(clamp(n, 0, 2) * 0.55); s.visible = n > 0.002; }
    mCharco.color.copy(cLuz).multiplyScalar(clamp(n, 0, 2) * 0.16 * T.brillo / 2.2); mCharco.visible = n > 0.002;
    for (const L of partes.luces) L.intensity = n * op.potencia;
  });
  api.punto = (i) => (puntos[i || 0] || puntos[0]).slice();
  api.medidas = { alto: tipo === "clasica" ? H + 0.93 : H + 0.12, vuelo: tipo === "clasica" ? 0 : B, luminarias: puntos.length };
  K.soldarCosturas(g);
  api.partes = partes;
  api.grupo = g;
  return api;
});
