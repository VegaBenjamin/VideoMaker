/* VideoMaker: mundo low-poly nocturno para historias, sobre motor/vm-3d.js (Three.js).
 *
 * Carga (rutas desde videos/<video>/escenas/), en este orden:
 *   <script src="../tiempos.js"></script>
 *   <script src="../../../motor/vendor/gsap.min.js"></script>
 *   <script src="../../../motor/vendor/three.global.js"></script>
 *   <script src="../../../motor/vm-runtime.js"></script>
 *   <script src="../../../motor/vm-3d.js"></script>
 *   <script src="../../../motor/vm-subtitulos.js"></script>
 *   <script src="../../../motor/vm-utileria.js"></script>
 *   <script src="../../../motor/vm-mundo.js"></script>       (mundo compartido por todos los planos)
 *   <script src="mundo.js"></script>                          (el mundo de ESTE video)
 *
 * Todo es función de t y determinista (sin Math.random: semillas). Unidades: metros. El personaje mira a +z;
 * su izquierda es +x. Ángulos de las APIs en GRADOS.
 *
 * ─────────────────────────────────────────────────────────── API (window.VMUtileria → U)
 * const U = VMUtileria.crear({post, niebla, cielo, ...})   crea V (VM3D.crear) con ajustes de noche y lo envuelve
 *   U.V, U.THREE, U.escena, U.camara        (V.plano, V.aPantalla, V.post... siguen disponibles en U.V)
 *   U.mat(color, {rugosidad, metal, emisivo, brillo, suave, mapa, doble, transparente, opacidad})  material low-poly
 *   U.parpadeo({semilla, tasa, minimo, zumbido}) → f(t) ∈ [minimo, 1]   (fluorescentes, farolas que fallan)
 *   U.tiempoHistoria(t) → segundos desde el inicio del video (continuidad entre planos; ver vm-mundo.js)
 *
 * Atmósfera:  U.cielo({arriba, horizonte, brillo, estrellas, luna})   U.niebla(color, densidad)
 *             U.ambiente({cielo, suelo, intensidad})  U.luna({dir, color, intensidad, sombra, alcance})
 * Luminarias (todas tienen .nivel (número o f(t), 0…1, animable con GSAP) y .parpadeo (f(t) o null)):
 *   U.farola({pos, dir, altura, brazo, color, intensidad, alcance, angulo, sombra, cono, halo, charco})
 *   U.fluorescente({pos, largo, color, intensidad, alcance, sombra, halo})
 *   U.foco({pos, mira, color, intensidad, angulo, alcance, sombra, cono, halo, padre})   (linterna, faro)
 *   U.bombilla({pos, color, intensidad, alcance, halo, pantalla})   U.luzPantalla(malla, {color, intensidad})
 *   U.pulsoPaso({periodo, color, intensidad, ...})   luz que barre un interior al pasar farolas
 * Personas y presencias:
 *   U.figura({altura, ancho, piel, ropa:{torso,piernas,zapatos,mangas}, pelo:{estilo,color}, prop:{…}, cara})
 *     → f.raiz (Group en el suelo), f.pose({...}), f.caminar(t, {puntos, t0, velocidad}), f.mirar(giro, abajo)
 *   U.poses.de_pie(t) / caminar(fase) / sentado() / encogido() / alzarBrazo(lado,u) / mezclar(a,b,u) / sumar(a,b)
 *   U.presencia({altura, color, brillo, ojos, …})  silueta pálida de proporciones imposibles (diseño propio)
 *   U.mano({lado, piel, manga, uñas})  mano detallada con 15 articulaciones (.pose, .cerrar, .agarre, .dedos)
 *   U.manosPOV({camara, telefono, rodillas})  manos propias pegadas a la cámara para planos de punto de vista
 * Utilería con texto legible (texturas vivas, función de t):
 *   U.telefono({modo: "bloqueo"|"chat"|"llamada", hora, fecha, notificacion, mensajes, contacto})
 *   U.contador({valor: t => segundos, formato: "mm:ss"|"hh:mm", color, ancho, alto, marco})
 *   U.panelLED({lineas: t => ["…","…"], color, ancho, alto, columnas, filas})
 *   U.cartel({texto, fuente, fondo: "carton"|"papel"|"metal", ancho, alto, color})
 *   U.monitor({camara:{pos, mira, fov}, etiqueta, hora: t => "03:12:07", ancho, alto})  cámara de seguridad real
 *   U.pantalla(ancho, alto, (ctx, w, h, t) => …, {brillo, luz})   pantalla emisiva genérica
 * Decorados modulares (devuelven {grupo, …} ya añadidos a la escena):
 *   U.calle({largo, ancho, acera, farolas: {cada, lados, …}, edificios, semilla})
 *   U.carretera({largo, ancho, guardarrail, postes, arboles, semilla})
 *   U.marquesina({pos, dir, panel})  U.coche({pos, dir, color, faros, traseras})  U.interiorCoche({…})
 *   U.habitacion({ancho, fondo, alto, ventana, puerta, cama, mesa})  U.pasillo({largo, puertas, tubos})
 *   U.bosque({centro, radio, n, claro, semilla})  U.agua({tam, color, olas, y})
 * Interfaz (DOM, medible por zonas):  U.decisionAB({a, b, t0, tA, tB, miniaturas})   U.subtitulos({...})
 *
 * Guía de dirección: .claude/skills/animacion-cinematografica/SKILL.md y tres-d.md.
 */
(function () {
  "use strict";
  const W = window;
  const VM = W.VM, THREE = W.THREE;
  if (!W.VM3D || !THREE || !VM) { console.error("[VMUtileria] Carga antes three.global.js, vm-runtime.js y vm-3d.js"); return; }

  const G = Math.PI / 180;
  const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
  const mezcla = (a, b, u) => a + (b - a) * u;
  const suave = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const v3 = (v) => (v && v.isVector3 ? v.clone() : new THREE.Vector3((v && v[0]) || 0, (v && v[1]) || 0, (v && v[2]) || 0));
  const col = (c) => (c && c.isColor ? c.clone() : new THREE.Color(c === undefined || c === null ? 0xffffff : c));
  const valor = (x, t) => (typeof x === "function" ? x(t) : (x === undefined ? 1 : x));

  // Hash entero determinista → [0, 1)
  function hash(n, s) {
    let x = Math.imul((n | 0) ^ Math.imul((s | 0) + 0x632be5ab, 0x9e3779b1), 0x85ebca6b);
    x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  }

  function parpadeo(op) {
    op = Object.assign({ semilla: 1, tasa: 0.5, minimo: 0.04, zumbido: 0.05, paso: 1 / 15 }, op || {});
    return (t) => {
      const n = Math.floor(t / op.paso);
      let v = 1 - op.zumbido * (0.5 + 0.5 * Math.sin(t * 6.2832 * 9.7 + op.semilla * 1.7));
      for (let k = 0; k < 4; k++) {
        if (hash(n - k, op.semilla) < op.tasa * op.paso * 2.2) {
          const dur = 1 + Math.floor(hash(n - k, op.semilla + 7) * 4);
          if (k < dur) { v = op.minimo + hash(n, op.semilla + 13) * 0.22; break; }
        }
      }
      return v;
    };
  }

  // Textura radial propia (charcos de luz, halos planos)
  let _radial = null;
  function texRadial(V) {
    if (_radial) return _radial;
    _radial = V.textura(256, 256, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      for (let i = 0; i <= 12; i++) { const u = i / 12; g.addColorStop(u, `rgba(255,255,255,${Math.pow(1 - u, 1.8).toFixed(4)})`); }
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }, { datos: true });
    return _radial;
  }

  // Envuelve texto en líneas que caben en `ancho` (canvas 2D)
  function envolver(c, texto, ancho) {
    const palabras = String(texto).split(/\s+/), lineas = [];
    let linea = "";
    for (const p of palabras) {
      const prueba = linea ? linea + " " + p : p;
      if (c.measureText(prueba).width > ancho && linea) { lineas.push(linea); linea = p; } else linea = prueba;
    }
    if (linea) lineas.push(linea);
    return lineas;
  }
  function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

  // ================================================================== crear
  function crear(op) {
    op = op || {};
    const post = Object.assign({ bloom: 0.55, umbral: 0.72, vineta: 0.55, grano: 0.022, apertura: 0, maxDesenfoque: 12, movimiento: 0.5 }, op.post || {});
    const V = W.VM3D.crear(Object.assign({
      fondo: { centro: "#0a0d14", borde: "#020304", y: 0.45, radio: 0.9 },
      entorno: { intensidad: 0.04, tono: "frio" },
      tonos: "aces", exposicion: 1.0, fov: 38, lejos: 420, sombras: true,
    }, op, { post }));
    const escena = V.escena, camara = V.camara;
    escena.add(camara);                         // las manos POV cuelgan de la cámara
    const U = { V, THREE, escena, camara, hash, parpadeo, envolver };
    const hooks = [];                           // actualizaciones por cuadro (antes del render)
    V.cuadro((t) => { for (const h of hooks) h(t); });
    U.alCuadro = (fn, antes) => { if (antes) hooks.unshift(fn); else hooks.push(fn); };
    const inicio = (VM.escena && typeof VM.escena.inicio === "number") ? VM.escena.inicio : (op.inicio || 0);
    U.inicio = inicio;
    U.tiempoHistoria = (t) => inicio + t;

    // ---------------------------------------------------------------- materiales
    const cacheMat = new Map();
    U.mat = function (color, o) {
      o = o || {};
      const clave = o.compartir === false ? null : JSON.stringify([color, o.rugosidad, o.metal, o.emisivo, o.brillo, o.suave, o.doble, o.opacidad]);
      if (clave && !o.mapa && !o.mapaEmision && cacheMat.has(clave)) return cacheMat.get(clave);
      const m = new THREE.MeshStandardMaterial({
        color: col(color), roughness: o.rugosidad === undefined ? 0.88 : o.rugosidad, metalness: o.metal || 0,
        flatShading: !o.suave, side: o.doble ? THREE.DoubleSide : THREE.FrontSide,
      });
      if (o.emisivo !== undefined) { m.emissive = col(o.emisivo); m.emissiveIntensity = o.brillo === undefined ? 1 : o.brillo; }
      if (o.mapa) m.map = o.mapa;
      if (o.mapaEmision) { m.emissiveMap = o.mapaEmision; if (o.emisivo === undefined) m.emissive = col(0xffffff); }
      if (o.opacidad !== undefined) { m.transparent = true; m.opacity = o.opacidad; m.depthWrite = o.opacidad > 0.6; }
      m.envMapIntensity = o.reflejo === undefined ? 0.6 : o.reflejo;
      if (clave && !o.mapa && !o.mapaEmision) cacheMat.set(clave, m);
      return m;
    };
    const malla = (geo, m, sombra) => {
      const x = new THREE.Mesh(geo, m);
      x.castShadow = sombra !== false; x.receiveShadow = true;
      return x;
    };
    U.malla = malla;
    // Caja con UV escaladas por tamaño (las texturas repetidas mantienen su escala en cajas distintas)
    function cajaUV(w, h, d, metrosPorTile) {
      const g = new THREE.BoxGeometry(w, h, d);
      const uv = g.attributes.uv, k = 1 / (metrosPorTile || 1);
      const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
        const j = f * 4 + i;
        uv.setXY(j, uv.getX(j) * dims[f][0] * k, uv.getY(j) * dims[f][1] * k);
      }
      return g;
    }
    U.cajaUV = cajaUV;
    // Segmento de miembro: cilindro de pocos lados con el pivote arriba, que cuelga hacia -y
    function seg(rTop, rBot, largo, lados) {
      const g = new THREE.CylinderGeometry(rTop, rBot, largo, lados || 7, 1);
      g.translate(0, -largo / 2, 0);
      return g;
    }

    // ---------------------------------------------------------------- atmósfera
    U.niebla = function (color, densidad) {
      escena.fog = new THREE.FogExp2(col(color === undefined ? 0x0b1018 : color), densidad === undefined ? 0.03 : densidad);
      return escena.fog;
    };
    U.cielo = function (o) {
      o = Object.assign({ arriba: 0x03050a, horizonte: 0x2a2026, brillo: 0x6b4630, intensidadBrillo: 0.55, dirBrillo: [0, 0, -1],
        estrellas: 0.6, luna: null, radio: 380 }, o || {});
      const mat = new THREE.ShaderMaterial({
        uniforms: { uA: { value: col(o.arriba) }, uH: { value: col(o.horizonte) }, uB: { value: col(o.brillo) },
          uIB: { value: o.intensidadBrillo }, uDir: { value: v3(o.dirBrillo).normalize() }, uE: { value: o.estrellas } },
        vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
        fragmentShader: `uniform vec3 uA, uH, uB, uDir; uniform float uIB, uE; varying vec3 vD;
          float h(vec3 p){ p = fract(p*vec3(443.897,441.423,437.195)); p += dot(p, p.yzx+19.19); return fract((p.x+p.y)*p.z); }
          void main(){
            vec3 d = normalize(vD); float y = d.y;
            vec3 c = mix(uH, uA, pow(clamp(y, 0.0, 1.0), 0.45));
            if (y < 0.0) c = uH * 0.6;
            float g = pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uDir.x, 0.0, uDir.z))), 0.0), 3.0) * exp(-max(y,0.0) * 9.0);
            c += uB * g * uIB;
            if (y > 0.05 && uE > 0.0) {
              vec3 q = floor(d * 160.0); float s = h(q);
              float b = step(0.9965, s) * (0.25 + 0.75 * h(q + 3.1)) * smoothstep(0.05, 0.35, y);
              c += vec3(0.85, 0.9, 1.0) * b * uE * 0.55;
            }
            gl_FragColor = vec4(c, 1.0);
          }`,
        side: THREE.BackSide, depthWrite: false, fog: false,
      });
      const m = new THREE.Mesh(new THREE.SphereGeometry(o.radio, 48, 24), mat);
      m.renderOrder = -100; m.frustumCulled = false;
      escena.add(m);
      V.previo(() => { m.position.copy(camara.position); m.updateMatrixWorld(); });
      if (o.luna) {
        const L = Object.assign({ dir: [-0.4, 0.45, -1], tam: 14, color: 0xdfe6ff }, o.luna);
        const p = v3(L.dir).normalize().multiplyScalar(o.radio * 0.9);
        const disco = new THREE.Mesh(new THREE.CircleGeometry(L.tam / 2, 32), new THREE.MeshBasicMaterial({ color: col(L.color).multiplyScalar(1.6), fog: false }));
        const halo = V.halo({ pos: [0, 0, 0], color: L.color, tam: L.tam * 6, intensidad: 0.25 });
        halo.material.fog = false;
        const g = new THREE.Group(); g.add(disco); g.add(halo); escena.add(g);
        V.previo(() => { g.position.copy(camara.position).add(p); g.lookAt(camara.position); g.updateMatrixWorld(true); });
      }
      return m;
    };
    U.ambiente = function (o) {
      o = Object.assign({ cielo: 0x2a3a5a, suelo: 0x0a0806, intensidad: 0.35 }, o || {});
      const h = new THREE.HemisphereLight(col(o.cielo), col(o.suelo), o.intensidad);
      escena.add(h);
      return h;
    };
    U.luna = function (o) {
      o = Object.assign({ dir: [-0.5, 0.8, -0.4], color: 0x8fa6d8, intensidad: 0.35, sombra: true, alcance: 25, centro: [0, 0, 0] }, o || {});
      const l = new THREE.DirectionalLight(col(o.color), o.intensidad);
      const c = v3(o.centro);
      l.position.copy(c).add(v3(o.dir).normalize().multiplyScalar(40));
      l.target.position.copy(c);
      if (o.sombra) {
        l.castShadow = true; l.shadow.mapSize.set(2048, 2048);
        const s = l.shadow.camera; s.left = s.bottom = -o.alcance; s.right = s.top = o.alcance; s.near = 1; s.far = 90;
        l.shadow.bias = -0.0004; l.shadow.normalBias = 0.03;
      }
      escena.add(l, l.target);
      return l;
    };

    // ---------------------------------------------------------------- luminarias
    function materialCono(color, intensidad, alto) {
      return new THREE.ShaderMaterial({
        uniforms: { uColor: { value: col(color) }, uInt: { value: intensidad }, uAlto: { value: alto } },
        vertexShader: `varying float vH; varying vec3 vN; varying vec3 vP;
          void main(){ vH = position.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz;
            vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 uColor; uniform float uInt, uAlto; varying float vH; varying vec3 vN; varying vec3 vP;
          void main(){ float u = clamp(-vH / uAlto, 0.0, 1.0);
            float f = abs(dot(normalize(vN), normalize(-vP)));
            float a = uInt * pow(f, 2.2) * (1.0 - smoothstep(0.35, 1.0, u)) * smoothstep(0.0, 0.05, u) * (1.0 - 0.5 * u);
            gl_FragColor = vec4(uColor, clamp(a, 0.0, 1.0)); }`,
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
      });
    }
    // Cono de luz visible (haz en el aire) de `alto` metros con radio inferior `radio`; vértice en el origen, hacia -y
    U.cono = function (o) {
      o = Object.assign({ alto: 5, radioArriba: 0.12, radio: 2.5, color: 0xffb070, intensidad: 0.15 }, o || {});
      const g = new THREE.CylinderGeometry(o.radioArriba, o.radio, o.alto, 32, 1, true);
      g.translate(0, -o.alto / 2, 0);
      const m = new THREE.Mesh(g, materialCono(o.color, o.intensidad, o.alto));
      m.renderOrder = 5; m.castShadow = false; m.receiveShadow = false;
      m.userData.base = o.intensidad;
      return m;
    };
    U.charco = function (o) {
      o = Object.assign({ radio: 3, color: 0xffa060, intensidad: 0.25, pos: [0, 0.01, 0] }, o || {});
      const m = new THREE.Mesh(new THREE.CircleGeometry(o.radio, 32), new THREE.MeshBasicMaterial({ color: col(o.color).multiplyScalar(o.intensidad),
        alphaMap: texRadial(V), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.copy(v3(o.pos)); m.renderOrder = 2;
      m.userData.base = col(o.color).multiplyScalar(o.intensidad);
      return m;
    };
    function haloEn(grupo, pos, color, tam, intensidad) {
      const s = V.halo({ pos: [0, 0, 0], color, tam, intensidad });
      s.position.copy(v3(pos)); grupo.add(s);
      s.userData.base = col(color).multiplyScalar(intensidad);
      return s;
    }
    // Controlador común: aplica nivel × parpadeo a luz, emisivos, halos, conos y charcos.
    function controlar(L, partes) {
      U.alCuadro((t) => {
        const k = clamp(valor(L.nivel, t), 0, 4) * (L.parpadeo ? L.parpadeo(t) : 1);
        L.k = k;
        if (partes.luz) partes.luz.intensity = partes.base * k;
        for (const m of partes.emisivos || []) m.emissiveIntensity = m.userData.base * k;
        for (const s of partes.halos || []) { s.material.color.copy(s.userData.base).multiplyScalar(k); s.visible = k > 0.002; }
        for (const c of partes.conos || []) { c.material.uniforms.uInt.value = c.userData.base * k; c.visible = k > 0.002; }
        for (const c of partes.charcos || []) { c.material.color.copy(c.userData.base).multiplyScalar(k); c.visible = k > 0.002; }
      });
      return L;
    }
    function sombraSpot(l, alcance, res) {
      l.castShadow = true; l.shadow.mapSize.set(res || 1024, res || 1024);
      l.shadow.bias = -0.0006; l.shadow.normalBias = 0.025; l.shadow.radius = 3;
      l.shadow.camera.near = 0.3; l.shadow.camera.far = alcance;
    }

    U.farola = function (o) {
      o = Object.assign({ pos: [0, 0, 0], dir: 0, altura: 5.6, brazo: 1.4, color: 0xff9a4a, intensidad: 55, alcance: 24, angulo: 52,
        penumbra: 0.65, sombra: true, cono: 0.11, halo: 1, charco: 0.0, colorPoste: 0x1a1c20, nivel: 1, parpadeo: null }, o || {});
      const g = new THREE.Group(); g.position.copy(v3(o.pos)); g.rotation.y = o.dir * G; escena.add(g);
      const mPoste = U.mat(o.colorPoste, { rugosidad: 0.6, metal: 0.4 });
      const poste = malla(new THREE.CylinderGeometry(0.06, 0.09, o.altura, 7), mPoste); poste.position.y = o.altura / 2; g.add(poste);
      const base = malla(new THREE.CylinderGeometry(0.14, 0.17, 0.5, 7), mPoste); base.position.y = 0.25; g.add(base);
      const brazo = malla(new THREE.BoxGeometry(o.brazo, 0.07, 0.07), mPoste); brazo.position.set(o.brazo / 2, o.altura - 0.05, 0); g.add(brazo);
      const cab = malla(new THREE.BoxGeometry(0.62, 0.14, 0.3), mPoste); cab.position.set(o.brazo, o.altura - 0.05, 0); g.add(cab);
      const mLamp = U.mat(0x222222, { emisivo: o.color, brillo: 3.2, compartir: false }); mLamp.userData.base = 3.2;
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.22), mLamp); lamp.position.set(o.brazo, o.altura - 0.13, 0); g.add(lamp);
      const luz = new THREE.SpotLight(col(o.color), o.intensidad, o.alcance, o.angulo * G, o.penumbra, 2);
      luz.position.set(o.brazo, o.altura - 0.16, 0);
      luz.target.position.set(o.brazo + 0.3, 0, 0);
      g.add(luz, luz.target);
      if (o.sombra) sombraSpot(luz, o.alcance + 2);
      const partes = { luz, base: o.intensidad, emisivos: [mLamp], halos: [], conos: [], charcos: [] };
      if (o.halo) partes.halos.push(haloEn(g, [o.brazo, o.altura - 0.2, 0], o.color, 2.4 * o.halo, 0.9));
      if (o.cono) {
        const h = o.altura - 0.2;
        const c = U.cono({ alto: h, radioArriba: 0.2, radio: Math.tan(o.angulo * G * 0.62) * h, color: o.color, intensidad: o.cono });
        c.position.set(o.brazo, o.altura - 0.16, 0); g.add(c); partes.conos.push(c);
      }
      if (o.charco) { const ch = U.charco({ radio: o.altura * 0.75, color: o.color, intensidad: o.charco, pos: [o.brazo, 0.015, 0] }); g.add(ch); partes.charcos.push(ch); }
      const L = { grupo: g, luz, nivel: o.nivel, parpadeo: o.parpadeo, punto: () => lamp.getWorldPosition(new THREE.Vector3()) };
      return controlar(L, partes);
    };

    U.fluorescente = function (o) {
      o = Object.assign({ pos: [0, 3, 0], dir: 0, largo: 1.3, color: 0xd6ecff, intensidad: 9, alcance: 12, sombra: false, halo: 0.8, nivel: 1, parpadeo: null }, o || {});
      const g = new THREE.Group(); g.position.copy(v3(o.pos)); g.rotation.y = o.dir * G; escena.add(g);
      const caja = malla(new THREE.BoxGeometry(o.largo + 0.1, 0.06, 0.2), U.mat(0x2a2c30)); g.add(caja);
      const mTubo = U.mat(0x333333, { emisivo: o.color, brillo: 2.6, compartir: false }); mTubo.userData.base = 2.6;
      const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, o.largo, 8), mTubo);
      tubo.rotation.z = Math.PI / 2; tubo.position.y = -0.05; g.add(tubo);
      const luz = new THREE.PointLight(col(o.color), o.intensidad, o.alcance, 2); luz.position.y = -0.2; g.add(luz);
      if (o.sombra) { luz.castShadow = true; luz.shadow.mapSize.set(512, 512); luz.shadow.bias = -0.002; luz.shadow.normalBias = 0.03; luz.shadow.camera.far = o.alcance; }
      const partes = { luz, base: o.intensidad, emisivos: [mTubo], halos: [] };
      if (o.halo) { const s = haloEn(g, [0, -0.08, 0], o.color, 1.6 * o.halo, 0.6); s.scale.set(o.largo * 1.6 * o.halo, 0.9 * o.halo, 1); partes.halos.push(s); }
      return controlar({ grupo: g, luz, nivel: o.nivel, parpadeo: o.parpadeo }, partes);
    };

    U.foco = function (o) {
      o = Object.assign({ pos: [0, 2, 0], mira: [0, 0, -5], color: 0xfff1dc, intensidad: 40, angulo: 22, penumbra: 0.5, alcance: 30,
        sombra: true, cono: 0.08, halo: 0.6, padre: null, nivel: 1, parpadeo: null }, o || {});
      const g = new THREE.Group(); (o.padre || escena).add(g);
      const luz = new THREE.SpotLight(col(o.color), o.intensidad, o.alcance, o.angulo * G, o.penumbra, 2);
      luz.position.copy(v3(o.pos)); luz.target.position.copy(v3(o.mira)); g.add(luz, luz.target);
      if (o.sombra) sombraSpot(luz, o.alcance);
      const partes = { luz, base: o.intensidad, halos: [], conos: [] };
      if (o.halo) partes.halos.push(haloEn(g, o.pos, o.color, 1.2 * o.halo, 0.9));
      if (o.cono) {
        const largo = Math.min(o.alcance * 0.6, v3(o.mira).distanceTo(v3(o.pos)));
        const c = U.cono({ alto: largo, radioArriba: 0.08, radio: Math.tan(o.angulo * G) * largo, color: o.color, intensidad: o.cono });
        c.position.copy(v3(o.pos));
        const d = v3(o.mira).sub(v3(o.pos)).normalize();
        c.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d);
        g.add(c); partes.conos.push(c);
      }
      return controlar({ grupo: g, luz, nivel: o.nivel, parpadeo: o.parpadeo }, partes);
    };

    U.bombilla = function (o) {
      o = Object.assign({ pos: [0, 2, 0], color: 0xffc27a, intensidad: 4, alcance: 8, halo: 0.6, sombra: false, nivel: 1, parpadeo: null, visible: true }, o || {});
      const g = new THREE.Group(); g.position.copy(v3(o.pos)); escena.add(g);
      const partes = { base: o.intensidad, emisivos: [], halos: [] };
      if (o.visible) {
        const m = U.mat(0x222222, { emisivo: o.color, brillo: 3, compartir: false }); m.userData.base = 3;
        g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 1), m)); partes.emisivos.push(m);
      }
      const luz = new THREE.PointLight(col(o.color), o.intensidad, o.alcance, 2); g.add(luz); partes.luz = luz;
      if (o.sombra) { luz.castShadow = true; luz.shadow.mapSize.set(512, 512); luz.shadow.bias = -0.002; luz.shadow.normalBias = 0.03; }
      if (o.halo) partes.halos.push(haloEn(g, [0, 0, 0], o.color, 0.9 * o.halo, 0.7));
      return controlar({ grupo: g, luz, nivel: o.nivel, parpadeo: o.parpadeo }, partes);
    };

    // Luz que barre un interior (coche en marcha bajo farolas): un foco que viaja de delante hacia atrás cada `periodo`
    U.pulsoPaso = function (o) {
      o = Object.assign({ periodo: 1.1, color: 0xffa050, intensidad: 30, desde: [1.5, 3, -6], hasta: [1.5, 3, 6], mira: [0, 0.8, 0], padre: null, angulo: 40, fase: 0 }, o || {});
      const l = new THREE.SpotLight(col(o.color), 0, 14, o.angulo * G, 0.8, 2);
      const tgt = new THREE.Object3D(); tgt.position.copy(v3(o.mira));
      (o.padre || escena).add(l, tgt); l.target = tgt;
      const a = v3(o.desde), b = v3(o.hasta);
      const L = { luz: l, nivel: 1 };
      U.alCuadro((t) => {
        const u = ((U.tiempoHistoria(t) + o.fase) / o.periodo) % 1;
        l.position.copy(a).lerp(b, u);
        l.intensity = o.intensidad * Math.pow(Math.sin(Math.PI * u), 2) * valor(L.nivel, t);
      });
      return L;
    };

    U.luzPantalla = function (malla3d, o) {
      o = Object.assign({ color: 0x9cc4ff, intensidad: 1.2, alcance: 2.5, distancia: 0.25 }, o || {});
      const l = new THREE.PointLight(col(o.color), o.intensidad, o.alcance, 2);
      l.position.set(0, 0, o.distancia); malla3d.add(l);
      return l;
    };

    // ---------------------------------------------------------------- figura humana
    const POSE0 = { y: 0, cadera: [0, 0, 0], torso: [0, 0, 0], cuello: [0, 0, 0], cabeza: [0, 0, 0],
      hombroI: [0, 0, 6], hombroD: [0, 0, 6], codoI: 10, codoD: 10, munecaI: [0, 0, 0], munecaD: [0, 0, 0], dedosI: 20, dedosD: 20,
      piernaI: [0, 0, 2], piernaD: [0, 0, 2], rodillaI: 2, rodillaD: 2, tobilloI: 0, tobilloD: 0 };
    function copiarPose(p) { const r = {}; for (const k in p) r[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; return r; }
    const poses = {
      base: () => copiarPose(POSE0),
      de_pie: (t) => { const p = copiarPose(POSE0); const r = Math.sin((t || 0) * 1.7); p.torso[0] = 1 + r * 0.8; p.cabeza[0] = -1 - r * 0.6; p.hombroI[2] = p.hombroD[2] = 6 + r * 0.6; return p; },
      caminar: (fase, amp) => {
        amp = amp === undefined ? 1 : amp;
        const p = copiarPose(POSE0), w = fase * 6.2832, s = Math.sin(w), c = Math.cos(w);
        p.piernaI = [26 * s * amp, 0, 2]; p.piernaD = [-26 * s * amp, 0, 2];
        p.rodillaI = (6 + 46 * Math.pow(Math.max(0, c), 1.6)) * amp + 2; p.rodillaD = (6 + 46 * Math.pow(Math.max(0, -c), 1.6)) * amp + 2;
        p.tobilloI = 10 * c * amp; p.tobilloD = -10 * c * amp;
        p.hombroI = [-20 * s * amp, 0, 7]; p.hombroD = [20 * s * amp, 0, 7];
        p.codoI = 18 + 12 * Math.max(0, -s) * amp; p.codoD = 18 + 12 * Math.max(0, s) * amp;
        p.y = -0.025 * amp + 0.02 * Math.cos(2 * w) * amp; p.cadera = [0, 5 * s * amp, 2 * c * amp]; p.torso = [4 * amp, -7 * s * amp, 0];
        p.cabeza = [-3, 3 * s * amp, 0];
        return p;
      },
      sentado: () => { const p = copiarPose(POSE0); p.piernaI = [88, 0, 6]; p.piernaD = [88, 0, 6]; p.rodillaI = p.rodillaD = 90; p.tobilloI = p.tobilloD = 0;
        p.torso = [6, 0, 0]; p.hombroI = p.hombroD = [28, 0, 8]; p.codoI = p.codoD = 55; p.y = -0.47; return p; },
      encogido: () => { const p = copiarPose(POSE0); p.torso = [14, 0, 0]; p.cuello = [8, 0, 0]; p.cabeza = [6, 0, 0];
        p.hombroI = p.hombroD = [38, 0, 14]; p.codoI = p.codoD = 112; p.dedosI = p.dedosD = 55; p.rodillaI = p.rodillaD = 14; p.y = -0.04; return p; },
      alzarBrazo: (lado, u) => { const p = copiarPose(POSE0); const k = lado === "D" || lado === "der" ? "D" : "I";
        p["hombro" + k] = [150 * u, 0, 10]; p["codo" + k] = 10 + 10 * (1 - u); return p; },
      acecho: (t) => { const p = copiarPose(POSE0); const r = Math.sin((t || 0) * 0.9);
        p.torso = [20 + r, 0, 0]; p.cuello = [38, 0, 0]; p.cabeza = [-46, 0, 16 + r * 2]; p.hombroI = p.hombroD = [12, 0, 3];
        p.codoI = p.codoD = 10; p.dedosI = p.dedosD = 6; p.rodillaI = p.rodillaD = 14; p.piernaI = p.piernaD = [6, 0, 3]; p.y = -0.06; return p; },
      mezclar: (a, b, u) => { const r = {}; for (const k in a) {
        const x = a[k], y = b[k] === undefined ? x : b[k];
        r[k] = Array.isArray(x) ? x.map((v, i) => mezcla(v, y[i], u)) : mezcla(x, y, u); } return r; },
      sumar: (a, b) => { const r = copiarPose(a); for (const k in b) {
        if (Array.isArray(b[k])) r[k] = (r[k] || [0, 0, 0]).map((v, i) => v + (b[k][i] || 0)); else r[k] = (r[k] || 0) + b[k]; } return r; },
    };
    U.poses = poses;

    U.figura = function (o) {
      o = Object.assign({ altura: 1.75, ancho: 1, piel: 0xb08466, ropa: {}, pelo: {}, cara: "simple", prop: {}, brillo: 0, sombra: true, suave: true, contacto: 0.55, nombre: "figura", lados: 12 }, o || {});
      const ropa = Object.assign({ torso: 0x2c333d, piernas: 0x1c2027, zapatos: 0x0f0f10, mangas: null, detalle: null, cuello: true }, o.ropa);
      const pelo = Object.assign({ estilo: "corto", color: 0x17110e }, o.pelo);
      const P = Object.assign({ piernas: 1, brazos: 1, cuello: 1, torso: 1, cabeza: 1, hombros: 1, manos: 1, cadera: 1 }, o.prop);
      const k = o.ancho, LD = o.lados;
      const sv = o.suave;
      const emis = (c) => (o.brillo ? { emisivo: c, brillo: o.brillo } : {});
      const mPiel = U.mat(o.piel, Object.assign({ rugosidad: 0.7, suave: sv }, emis(o.piel)));
      const mTorso = U.mat(ropa.torso, Object.assign({ rugosidad: 0.95, suave: sv }, emis(ropa.torso)));
      const mManga = ropa.mangas === null ? mTorso : U.mat(ropa.mangas, { rugosidad: 0.95, suave: sv });
      const mPiernas = U.mat(ropa.piernas, Object.assign({ rugosidad: 0.95, suave: sv }, emis(ropa.piernas)));
      const mZap = U.mat(ropa.zapatos, { rugosidad: 0.7, suave: sv });
      const mPelo = U.mat(pelo.color, { rugosidad: 0.9, suave: sv });
      const S = o.sombra !== false;
      const Lpie = 0.075, Lsh = 0.42 * P.piernas, Lth = 0.44 * P.piernas, hipY = Lpie + Lsh + Lth;
      const Ltor = 0.47 * P.torso, Lcue = 0.05 * P.cuello, Hcab = 0.235 * P.cabeza;
      const Lbr = 0.3 * P.brazos, Lan = 0.27 * P.brazos;
      const alturaNatural = hipY + 0.1 + Ltor + Lcue + Hcab;
      // Volumen por revolución: perfil [[radio, y], …] → malla con sección elíptica (ancho × fondo)
      const torno = (perfil, ancho, fondo, lados) => {
        const g = new THREE.LatheGeometry(perfil.map((p) => new THREE.Vector2(p[0], p[1])), lados || LD);
        g.scale(ancho, 1, fondo);
        g.computeVertexNormals();
        return g;
      };
      // miembro con extremos redondeados (pivote arriba, cuelga hacia -y)
      const miembro = (r0, r1, L, abult) => {
        const a = abult || 0.12;
        return torno([[0, 0.002], [r0 * 0.75, -r0 * 0.2], [r0, -L * 0.12], [mezcla(r0, r1, 0.35) * (1 + a), -L * 0.4], [r1 * 1.02, -L * 0.88], [r1 * 0.72, -L - r1 * 0.12], [0, -L - r1 * 0.3]], 1, 0.92);
      };

      const raiz = new THREE.Group(); raiz.name = o.nombre;
      const cuerpo = new THREE.Group(); cuerpo.scale.setScalar(o.altura / alturaNatural); raiz.add(cuerpo);
      const cadera = new THREE.Group(); cadera.position.y = hipY; cuerpo.add(cadera);
      const pc = P.cadera * k;
      const pelvis = malla(torno([[0, -0.06], [0.1, -0.06], [0.138, -0.01], [0.145, 0.06], [0.14, 0.14], [0, 0.15]], pc, 0.68), mPiernas, S);
      cadera.add(pelvis);
      const torso = new THREE.Group(); torso.position.y = 0.1; cadera.add(torso);
      // torso: cintura → pecho → hombros caídos → base del cuello (chaqueta)
      const ph = P.hombros * k;
      const gTor = torno([[0, -0.03], [0.148 * k, -0.02], [0.142 * k, 0.1 * Ltor / 0.47], [0.165 * k, 0.24 * Ltor / 0.47], [0.188 * ph, 0.36 * Ltor / 0.47],
        [0.19 * ph, 0.42 * Ltor / 0.47], [0.15 * ph, Ltor - 0.01], [0.075, Ltor + 0.005], [0, Ltor + 0.01]], 1.1, 0.6);
      const torMesh = malla(gTor, mTorso, S); torso.add(torMesh);
      if (ropa.cuello) { // cuello de la chaqueta
        const cc = malla(new THREE.CylinderGeometry(0.068, 0.082, 0.07, LD, 1, true), U.mat(ropa.torso, { rugosidad: 0.95, suave: sv, doble: true }), S);
        cc.position.y = Ltor + 0.02; cc.scale.z = 0.85; torso.add(cc);
      }
      if (ropa.detalle) { // franja de vestuario (p. ej. bandas reflectantes)
        const d = ropa.detalle;
        const banda = malla(new THREE.CylinderGeometry(0.168 * k * 1.1, 0.158 * k * 1.1, 0.045, LD), U.mat(d.color || 0xcfd6d0, { emisivo: d.color || 0xcfd6d0, brillo: d.brillo || 0.15, suave: sv }), false);
        banda.scale.z = 0.62; banda.position.y = Ltor * (d.altura || 0.55); torso.add(banda);
      }
      const cuello = new THREE.Group(); cuello.position.y = Ltor; torso.add(cuello);
      const cuelloM = malla(new THREE.CylinderGeometry(0.056 * k, 0.062 * k, Lcue + 0.06, 10), mPiel, S); cuelloM.position.y = Lcue / 2 - 0.01; cuello.add(cuelloM);
      const cabeza = new THREE.Group(); cabeza.position.y = Lcue; cuello.add(cabeza);
      cabeza.rotation.order = "YXZ";
      const hc = Hcab / 0.235;
      // cráneo + cara: perfil de huevo con mandíbula más estrecha
      const craneo = malla(torno([[0, -0.005], [0.05, 0.0], [0.078, 0.035], [0.098, 0.1], [0.106, 0.15], [0.1, 0.195], [0.075, 0.225], [0.035, 0.238], [0, 0.24]].map((p) => [p[0], p[1] * hc]), 0.92, 1.0, 14), mPiel, S);
      craneo.position.set(0, 0, 0.012); cabeza.add(craneo);
      if (o.cara === "simple" || o.cara === "ojos") {
        const mOjo = U.mat(0x0b0b0c, { rugosidad: 0.4, suave: true });
        for (const s of [1, -1]) {
          const cuenca = malla(new THREE.SphereGeometry(0.02, 10, 6), U.mat(o.piel, { rugosidad: 0.8, suave: true, compartir: true }), false);
          void cuenca;
          const ojo = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 6), mOjo); ojo.scale.set(1.25, 0.85, 0.5);
          ojo.position.set(s * 0.036, 0.135 * hc, 0.1); cabeza.add(ojo);
          const ceja = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.008, 0.012), U.mat(pelo.color, { suave: true })); ceja.position.set(s * 0.037, 0.156 * hc, 0.1); ceja.rotation.z = s * 0.1; cabeza.add(ceja);
          const e = malla(new THREE.SphereGeometry(0.022, 8, 6), mPiel, false); e.scale.set(0.45, 1, 0.75); e.position.set(s * 0.094, 0.12 * hc, -0.005); cabeza.add(e);
        }
        const nariz = malla(new THREE.ConeGeometry(0.016, 0.042, 6), mPiel, false); nariz.rotation.x = Math.PI / 2 + 0.4; nariz.position.set(0, 0.11 * hc, 0.11); cabeza.add(nariz);
        const boca = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.004, 0.006), U.mat(0x5a3328, { suave: true })); boca.position.set(0, 0.07 * hc, 0.1); cabeza.add(boca);
      }
      if (pelo.estilo !== "calvo") {
        const largo = pelo.estilo === "largo";
        const casco = malla(new THREE.SphereGeometry(0.118, 14, 8, 0, Math.PI * 2, 0, largo ? 2.1 : 1.5), mPelo, S);
        casco.scale.set(0.98, hc * 0.97, 1.08); casco.position.set(0, 0.136 * hc, 0.006); casco.rotation.x = -0.3; cabeza.add(casco);
        const nuca = malla(new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, 1.4), mPelo, S); nuca.rotation.x = -1.75; nuca.scale.set(0.95, 1, 0.9); nuca.position.set(0, 0.125 * hc, -0.012); cabeza.add(nuca);
        if (largo) { const melena = malla(new THREE.CylinderGeometry(0.1, 0.125, 0.25, 12, 1, true), U.mat(pelo.color, { doble: true, suave: true }), S);
          melena.position.set(0, 0.06 * hc, -0.03); cabeza.add(melena); }
        if (pelo.estilo === "capucha") { casco.scale.multiplyScalar(1.22); nuca.scale.multiplyScalar(1.2); casco.material = mTorso; nuca.material = mTorso; }
      }
      const brazos = {}, piernas = {};
      for (const [lado, s] of [["I", 1], ["D", -1]]) {
        const hombro = new THREE.Group(); hombro.position.set(s * 0.19 * ph, Ltor - 0.075, 0); torso.add(hombro);
        const bola = malla(new THREE.SphereGeometry(0.058 * k, 12, 8), mManga, S); bola.position.x = -s * 0.012; hombro.add(bola);
        hombro.add(malla(miembro(0.062 * k, 0.047 * k, Lbr, 0.06), mManga, S));
        const codo = new THREE.Group(); codo.position.y = -Lbr; hombro.add(codo);
        codo.add(malla(miembro(0.048 * k, 0.039 * k, Lan, 0.08), mManga, S));
        const muneca = new THREE.Group(); muneca.position.y = -Lan; codo.add(muneca);
        const pm = 0.6 + 0.4 * P.manos;
        // mano: palma aplanada + bloque de dedos + pulgar (la mano detallada de los POV es U.mano)
        const palma = malla(torno([[0, 0.01], [0.026, 0.0], [0.034, -0.04 * pm], [0.033, -0.085 * pm], [0, -0.095 * pm]], 1.25 * k, 0.5, 10), mPiel, S); muneca.add(palma);
        const dedos = new THREE.Group(); dedos.position.y = -0.088 * pm; muneca.add(dedos);
        const dg = malla(torno([[0, 0.0], [0.03, -0.005], [0.028, -0.05 * P.manos], [0.018, -0.085 * P.manos], [0, -0.092 * P.manos]], 1.25 * k, 0.42, 10), mPiel, S); dedos.add(dg);
        const pulgar = malla(miembro(0.011, 0.009, 0.05 * pm), mPiel, S); pulgar.position.set(-s * 0.0, -0.02, 0.02); pulgar.rotation.x = -0.55; muneca.add(pulgar);
        brazos[lado] = { hombro, codo, muneca, dedos };
        const pierna = new THREE.Group(); pierna.position.set(s * 0.088 * k * P.cadera, 0, 0); cadera.add(pierna);
        pierna.add(malla(miembro(0.09 * k, 0.062 * k, Lth, 0.05), mPiernas, S));
        const rodilla = new THREE.Group(); rodilla.position.y = -Lth; pierna.add(rodilla);
        rodilla.add(malla(miembro(0.064 * k, 0.047 * k, Lsh, 0.1), mPiernas, S));
        const tobillo = new THREE.Group(); tobillo.position.y = -Lsh; rodilla.add(tobillo);
        const pie = malla(torno([[0, 0], [0.04, 0.0], [0.05, 0.03], [0.045, 0.06], [0, 0.07]], 1, 2.5, 10), mZap, S);
        pie.rotation.x = 0; pie.position.set(0, -Lpie, 0.055); pie.scale.set(1.05 * k, 1, 1); tobillo.add(pie);        piernas[lado] = { pierna, rodilla, tobillo };
      }
      let sombra = null;
      if (o.contacto) {
        sombra = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * k, 0.7 * k), new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: texRadial(V), transparent: true, opacity: o.contacto, depthWrite: false }));
        sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.012; sombra.renderOrder = 1; raiz.add(sombra);
      }
      escena.add(raiz);
      const f = { raiz, cuerpo, cadera, torso, cuello, cabeza, brazos, piernas, sombra, hipY, altura: o.altura, escala: o.altura / alturaNatural, materiales: { mPiel, mTorso, mPiernas } };
      f.pose = function (p) {
        p = Object.assign(copiarPose(POSE0), p || {});
        cadera.position.y = hipY + (p.y || 0) / f.escala;
        cadera.rotation.set(p.cadera[0] * G, p.cadera[1] * G, p.cadera[2] * G);
        torso.rotation.set(p.torso[0] * G, p.torso[1] * G, p.torso[2] * G);
        cuello.rotation.set(p.cuello[0] * G, p.cuello[1] * G, p.cuello[2] * G);
        cabeza.rotation.set(p.cabeza[0] * G, p.cabeza[1] * G, p.cabeza[2] * G);
        for (const [lado, s] of [["I", 1], ["D", -1]]) {
          const b = brazos[lado], h = p["hombro" + lado], m = p["muneca" + lado];
          b.hombro.rotation.set(-h[0] * G, s * h[1] * G, s * h[2] * G);
          b.codo.rotation.set(-p["codo" + lado] * G, 0, 0);
          b.muneca.rotation.set(-m[0] * G, s * m[1] * G, s * m[2] * G);
          b.dedos.rotation.set(-p["dedos" + lado] * G, 0, 0);
          const L = piernas[lado], q = p["pierna" + lado];
          L.pierna.rotation.set(-q[0] * G, s * q[1] * G, s * q[2] * G);
          L.rodilla.rotation.set(p["rodilla" + lado] * G, 0, 0);
          L.tobillo.rotation.set(-p["tobillo" + lado] * G, 0, 0);
        }
        return f;
      };
      f.colocar = function (pos, giro) { raiz.position.copy(v3(pos)); if (giro !== undefined) raiz.rotation.y = giro * G; return f; };
      // Camina por una polilínea [[x,z],…] a `velocidad` m/s desde t0; devuelve la pose de marcha (o de pie al llegar)
      f.caminar = function (t, c) {
        c = Object.assign({ t0: 0, velocidad: 1.25, zancada: 1.35, y: 0, arranque: 0.35, extra: null }, c);
        const pts = c.puntos.map((q) => new THREE.Vector2(q[0], q[1]));
        let total = 0; const largos = [];
        for (let i = 1; i < pts.length; i++) { largos.push(pts[i].distanceTo(pts[i - 1])); total += largos[i - 1]; }
        const tau = Math.max(0, t - c.t0), dur = total / c.velocidad;
        // arranque y frenado suaves: la distancia es la integral de una velocidad en trapecio
        const a = Math.min(c.arranque, dur / 2);
        const vmax = total / Math.max(dur - a, 1e-6);
        let d;
        if (tau < a) d = 0.5 * vmax * tau * tau / a;
        else if (tau < dur - a) d = 0.5 * vmax * a + vmax * (tau - a);
        else if (tau < dur) { const r = dur - tau; d = total - 0.5 * vmax * r * r / a; }
        else d = total;
        let i = 0, acum = 0;
        while (i < largos.length - 1 && acum + largos[i] < d) { acum += largos[i]; i++; }
        const u = largos[i] ? clamp((d - acum) / largos[i], 0, 1) : 1;
        const p = pts[i].clone().lerp(pts[i + 1], u);
        const dir = pts[i + 1].clone().sub(pts[i]);
        raiz.position.set(p.x, c.y, p.y);
        raiz.rotation.y = Math.atan2(dir.x, dir.y);
        const moviendo = clamp(Math.min(tau / Math.max(a, 0.01), (dur - tau) / Math.max(a, 0.01), 1), 0, 1);
        let pose = poses.mezclar(poses.de_pie(t), poses.caminar(d / c.zancada), moviendo);
        if (c.extra) pose = poses.sumar(pose, c.extra);
        f.pose(pose);
        return { d, total, llegado: tau >= dur };
      };
      f.pose(poses.de_pie(0));
      return f;
    };

    // Presencia: figura pálida de proporciones imposibles (diseño propio del proyecto). Lo más claro del cuadro.
    U.presencia = function (o) {
      o = Object.assign({ altura: 2.7, color: 0xcdd0cf, brillo: 0.14, ojos: 0xfff0d0, intensidadOjos: 3, delgadez: 0.55, prop: {}, contacto: 0.4 }, o || {});
      const f = U.figura({ altura: o.altura, ancho: o.delgadez, piel: o.color, cara: "ninguna", pelo: { estilo: "calvo" }, brillo: o.brillo, contacto: o.contacto,
        ropa: { torso: o.color, piernas: o.color, zapatos: o.color, cuello: false },
        prop: Object.assign({ piernas: 1.22, brazos: 1.8, cuello: 5.5, torso: 1.12, cabeza: 1.18, manos: 2.6, hombros: 0.86, cadera: 0.8 }, o.prop) });
      // cráneo alargado sin rasgos, dos cuencas oscuras muy juntas y una chispa en cada una
      const mHueco = U.mat(0x050506, { rugosidad: 1 });
      const ojos = [];
      for (const s of [1, -1]) {
        const hueco = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mHueco); hueco.scale.set(0.7, 1.25, 0.4);
        hueco.position.set(s * 0.026, 0.165, 0.104); f.cabeza.add(hueco);
        const mOjo = U.mat(0x000000, { emisivo: o.ojos, brillo: o.intensidadOjos, compartir: false }); mOjo.userData.base = o.intensidadOjos;
        const ojo = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 4), mOjo); ojo.position.set(s * 0.026, 0.17, 0.118); f.cabeza.add(ojo);
        ojos.push(mOjo);
      }
      const halos = [haloEn(f.cabeza, [0, 0.17, 0.13], o.ojos, 0.32, 0.7)];
      const L = { nivel: 1, parpadeo: null };
      controlar(L, { emisivos: ojos, halos });
      f.ojos = L;
      f.pose(poses.acecho(0));
      return f;
    };

    // ---------------------------------------------------------------- mano detallada (planos de punto de vista)
    // Muñeca en el origen, dedos hacia +y, palma hacia +z. Lado "der": el pulgar queda en +x.
    U.mano = function (o) {
      o = Object.assign({ lado: "der", piel: 0xd2a183, manga: 0x2b3440, puno: 0x20262f, unas: null, escala: 1, manga_largo: 0.32, sombras: true }, o || {});
      const s = o.lado === "der" ? 1 : -1;
      const mPiel = U.mat(o.piel, { rugosidad: 0.62, suave: true, compartir: false });
      const mUna = U.mat(o.unas === null ? col(o.piel).lerp(new THREE.Color(0xf0d0c4), 0.3).getHex() : o.unas, { rugosidad: 0.55, suave: true });
      const mManga = U.mat(o.manga, { rugosidad: 0.95 });
      const raiz = new THREE.Group(); raiz.scale.setScalar(o.escala);
      const palma = new THREE.Group(); raiz.add(palma);
      const pg = new THREE.CylinderGeometry(0.043, 0.037, 0.1, 12, 3);
      { const p = pg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * 0.36); pg.computeVertexNormals(); }
      const pm = malla(pg, mPiel, o.sombras); pm.position.y = 0.052; palma.add(pm);
      const talon = malla(new THREE.SphereGeometry(0.03, 12, 8), mPiel, o.sombras); talon.scale.set(1.1, 0.8, 0.55); talon.position.set(s * 0.016, 0.022, 0.006); palma.add(talon);
      const muneca = malla(new THREE.CylinderGeometry(0.031, 0.029, 0.06, 12), mPiel, o.sombras); muneca.scale.z = 0.72; muneca.position.y = -0.012; raiz.add(muneca);
      const manga = malla(new THREE.CylinderGeometry(0.052, 0.06, o.manga_largo, 12, 1), mManga, o.sombras); manga.position.y = -0.04 - o.manga_largo / 2; manga.scale.z = 0.85; raiz.add(manga);
      const puno = malla(new THREE.TorusGeometry(0.047, 0.009, 6, 16), U.mat(o.puno, { rugosidad: 0.95 }), o.sombras); puno.rotation.x = Math.PI / 2; puno.position.y = -0.04; puno.scale.y = 0.85; raiz.add(puno);
      const DEF = [ // x base, y base, largos de falanges, radio
        { x: 0.027, y: 0.1, L: [0.042, 0.026, 0.021], r: 0.0092, abre: -5 },
        { x: 0.009, y: 0.104, L: [0.046, 0.029, 0.022], r: 0.0096, abre: -1.5 },
        { x: -0.009, y: 0.101, L: [0.043, 0.027, 0.021], r: 0.009, abre: 2 },
        { x: -0.026, y: 0.093, L: [0.034, 0.022, 0.019], r: 0.008, abre: 6 },
      ];
      const dedos = [];
      function falanges(base, L, r, nombre, unaZ) {
        const juntas = [];
        let padre = base;
        L.forEach((l, i) => {
          const j = new THREE.Group(); if (i > 0) j.position.y = L[i - 1]; padre.add(j);
          const rr = r * (1 - i * 0.09);
          const g = new THREE.CapsuleGeometry(rr, Math.max(l - rr * 0.6, 0.002), 4, 10); g.translate(0, l / 2, 0);
          const m = malla(g, mPiel, o.sombras); m.scale.z = 0.86; j.add(m);
          if (i === L.length - 1) {
            const u = new THREE.Mesh(new THREE.SphereGeometry(rr * 0.92, 10, 6), mUna);
            u.scale.set(0.95, l / rr * 0.32, 0.32); u.position.set(0, l * 0.62, (unaZ || -1) * rr * 0.68); j.add(u);
          }
          juntas.push(j); padre = j;
        });
        juntas.nombre = nombre;
        return juntas;
      }
      ["indice", "medio", "anular", "menique"].forEach((n, i) => {
        const d = DEF[i];
        const base = new THREE.Group(); base.position.set(s * d.x, d.y, 0.002); palma.add(base);
        base.userData.abre = d.abre * s;
        dedos.push(falanges(base, d.L, d.r, n));
      });
      const basePulgar = new THREE.Group(); basePulgar.position.set(s * 0.034, 0.03, 0.012); palma.add(basePulgar);
      basePulgar.rotation.order = "ZYX";
      const pulgar = falanges(basePulgar, [0.04, 0.03, 0.026], 0.0118, "pulgar", o.unaPulgar || -1);
      dedos.unshift(pulgar);
      const M = { grupo: raiz, dedos, palma, lado: o.lado, material: mPiel };
      // pose: {pulgar:[a,b,c], indice:[…], …} grados de flexión por articulación; abre: separación (grados)
      M.pose = function (p) {
        p = p || {};
        const nombres = ["pulgar", "indice", "medio", "anular", "menique"];
        nombres.forEach((n, i) => {
          let q = p[n] === undefined ? (i === 0 ? [10, 10, 10] : [12, 14, 8]) : p[n];
          if (typeof q === "number") q = i === 0 ? [25 * q, 35 * q, 45 * q] : [70 * q, 95 * q, 60 * q];
          dedos[i].forEach((j, k) => { j.rotation.x = (q[k] || 0) * G; });
          if (i > 0) dedos[i][0].rotation.z = (dedos[i][0].parent.userData.abre || 0) * G * (p.abre === undefined ? 1 : p.abre);
        });
        const pb = p.pulgarBase || [35, 25, 0];       // [hacia la palma, apertura, giro]
        basePulgar.rotation.set(pb[0] * G, -s * pb[2] * G, -s * (pb[1]) * G);
        return M;
      };
      M.cerrar = (u) => M.pose({ pulgar: u, indice: u, medio: u, anular: u, menique: u, pulgarBase: [35 + 30 * u, 25 - 10 * u, 30 * u] });
      M.agarre = (u) => M.pose({ indice: [62 * u, 70 * u, 40 * u], medio: [66 * u, 74 * u, 42 * u], anular: [70 * u, 76 * u, 44 * u], menique: [74 * u, 78 * u, 46 * u],
        pulgar: [8, 18 * u, 22 * u], pulgarBase: [20 + 30 * u, 40 - 15 * u, 10] });
      // Abre los dedos uno a uno (índice→meñique) desde un agarre: k = 0…4 dedos abiertos (admite fracción)
      M.soltarUnoAUno = (k) => {
        const p = {};
        ["indice", "medio", "anular", "menique"].forEach((n, i) => { const u = 1 - clamp(k - i, 0, 1); p[n] = [70 * u + 6, 90 * u + 4, 55 * u + 2]; });
        p.pulgar = [10, 15, 15]; p.pulgarBase = [30, 35, 0];
        return M.pose(p);
      };
      M.pose({});
      return M;
    };

    // Manos propias pegadas a la cámara, sosteniendo (opcional) un teléfono; con rodillas abajo si se pide
    U.manosPOV = function (o) {
      o = Object.assign({ telefono: null, piel: 0xd09d7f, manga: 0x2d3748, rodillas: 0x2b3a52, distancia: 0.36, bajada: 0.055, inclinacion: 18, respiracion: 1 }, o || {});
      const g = new THREE.Group(); camara.add(g);
      const soporte = new THREE.Group(); soporte.position.set(0, -o.bajada, -o.distancia); soporte.rotation.x = -o.inclinacion * G; g.add(soporte);
      const res = { grupo: g, soporte };
      if (o.telefono) {
        soporte.add(o.telefono.grupo);
        o.telefono.grupo.position.set(0, 0, 0);
        res.telefono = o.telefono;
      }
      const hw = o.telefono ? o.telefono.ancho : 0.075, hh = o.telefono ? o.telefono.alto : 0.155;
      const der = U.mano({ lado: "der", piel: o.piel, manga: o.manga, sombras: false, unaPulgar: 1 });
      const izq = U.mano({ lado: "izq", piel: o.piel, manga: o.manga, sombras: false, unaPulgar: 1 });
      // Cada mano detrás del teléfono, palma hacia su dorso, dedos ocultos detrás; el pulgar rodea el canto
      // y se apoya sobre la pantalla. Los antebrazos salen hacia abajo y afuera.
      const padre = o.telefono ? o.telefono.grupo : soporte;
      der.grupo.scale.setScalar(0.92); izq.grupo.scale.setScalar(0.92);
      der.grupo.position.set(hw * 0.36, -hh * 0.9, -0.03); der.grupo.rotation.set(-0.05, 0.3, 0.1);
      izq.grupo.position.set(-hw * 0.36, -hh * 0.9, -0.03); izq.grupo.rotation.set(-0.05, -0.3, -0.1);
      padre.add(der.grupo, izq.grupo);
      // u > 0 levanta el pulgar de la pantalla (0…1)
      res.sostener = (mano, u) => { u = u || 0; return mano.pose({ indice: [-16, 40, 30], medio: [-16, 40, 30], anular: [-14, 40, 30], menique: [-12, 40, 30], abre: 0.3,
        pulgar: [-22 - 8 * u, -12 - 10 * u, 4 - 4 * u], pulgarBase: [58 + 22 * u, -18, 26] }); };
      res.sostener(der, 0); res.sostener(izq, 0);
      res.der = der; res.izq = izq;      if (o.rodillas) {
        const mR = U.mat(o.rodillas, { rugosidad: 1 });
        for (const s of [1, -1]) {
          const r = malla(new THREE.CapsuleGeometry(0.075, 0.4, 4, 10), mR, false); r.rotation.x = Math.PI / 2 - 0.25;
          r.position.set(s * 0.12, -0.34, -0.52); g.add(r);
        }
      }
      U.alCuadro((t) => {
        const r = o.respiracion;
        g.position.set(Math.sin(t * 0.9) * 0.003 * r, Math.sin(t * 1.6) * 0.004 * r, 0);
        g.rotation.z = Math.sin(t * 0.7 + 1) * 0.012 * r;
      });
      return res;
    };

    // ---------------------------------------------------------------- pantallas y texto del mundo
    U.pantalla = function (ancho, alto, dibujar, o) {
      o = Object.assign({ res: 900, brillo: 1.25, luz: null }, o || {});
      const pw = Math.round(o.res), ph = Math.round(o.res * alto / ancho);
      const tx = V.texturaViva(pw, ph, dibujar);
      const m = new THREE.MeshBasicMaterial({ map: tx, toneMapped: true });
      m.color.setScalar(o.brillo);
      const malla3d = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), m);
      if (o.luz) U.luzPantalla(malla3d, o.luz);
      return { malla: malla3d, textura: tx, material: m };
    };

    U.telefono = function (o) {
      o = Object.assign({ ancho: 0.074, alto: 0.155, grosor: 0.009, color: 0x16181d, modo: "bloqueo", fecha: "martes, 14 de marzo", hora: "03:12",
        notificacion: null, mensajes: [], contacto: "Desconocido", brillo: 1.3, luz: { color: 0x8fb6ff, intensidad: 0.03, alcance: 0.8, distancia: 0.16 } }, o || {});
      const g = new THREE.Group();
      const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(o.ancho, o.alto, o.grosor), U.mat(o.color, { rugosidad: 0.35, metal: 0.3 }));
      g.add(cuerpo);
      const RW = 720, RH = Math.round(720 * o.alto / o.ancho);
      const fuente = "Figtree";
      const hora = (t) => (typeof o.hora === "function" ? o.hora(t) : o.hora);
      const dibujar = (c, w, h, t) => {
        const fondo = c.createLinearGradient(0, 0, 0, h);
        fondo.addColorStop(0, "#1b2740"); fondo.addColorStop(1, "#0a0e18");
        c.fillStyle = fondo; c.fillRect(0, 0, w, h);
        c.textAlign = "center"; c.fillStyle = "#e9eef8";
        if (o.modo === "bloqueo") {
          c.font = `500 40px ${fuente}`; c.fillText(o.fecha, w / 2, 150);
          c.font = `300 190px ${fuente}`; c.fillText(hora(t), w / 2, 360);
          const n = o.notificacion;
          if (n && t >= (n.t || 0)) {
            const u = 1 - Math.pow(1 - clamp((t - (n.t || 0)) / 0.35, 0, 1), 3);
            const y = 440 + (1 - u) * -60;
            c.globalAlpha = u;
            c.fillStyle = "rgba(235,240,250,0.94)"; rrect(c, 40, y, w - 80, 230, 34); c.fill();
            c.fillStyle = n.colorIcono || "#47c26a"; rrect(c, 70, y + 30, 46, 46, 12); c.fill();
            c.textAlign = "left"; c.fillStyle = "#5b6170"; c.font = `600 30px ${fuente}`; c.fillText((n.app || "MENSAJES").toUpperCase() + " · ahora", 132, y + 64);
            c.fillStyle = "#111318"; c.font = `700 44px ${fuente}`; c.fillText(n.titulo || "", 70, y + 128);
            c.font = `500 40px ${fuente}`; c.fillStyle = "#23262e";
            const ls = envolver(c, n.texto || "", w - 150).slice(0, 2);
            ls.forEach((l, i) => c.fillText(l, 70, y + 178 + i * 46));
            c.globalAlpha = 1; c.textAlign = "center";
          }
          c.fillStyle = "rgba(255,255,255,0.5)"; rrect(c, w / 2 - 90, h - 40, 180, 10, 5); c.fill();
        } else if (o.modo === "chat") {
          c.fillStyle = "#0f1522"; c.fillRect(0, 0, w, 170);
          c.fillStyle = "#3a4256"; c.beginPath(); c.arc(90, 105, 42, 0, 6.2832); c.fill();
          c.textAlign = "left"; c.fillStyle = "#f1f4fa"; c.font = `700 44px ${fuente}`; c.fillText(o.contacto, 150, 100);
          c.fillStyle = "#8b93a7"; c.font = `500 30px ${fuente}`; c.fillText(o.estado || "en línea", 150, 140);
          let y = 220;
          for (const m of o.mensajes) {
            if (t < (m.t || 0)) break;
            const u = 1 - Math.pow(1 - clamp((t - (m.t || 0)) / 0.25, 0, 1), 3);
            c.font = `500 42px ${fuente}`;
            const ls = envolver(c, m.texto, w * 0.62);
            const bw = Math.max(...ls.map((l) => c.measureText(l).width)) + 56, bh = ls.length * 52 + 34;
            const yo = m.de === "yo";
            const x = yo ? w - 40 - bw : 40;
            c.globalAlpha = u;
            c.fillStyle = yo ? "#2f6b55" : "#262d3c"; rrect(c, x, y + (1 - u) * 20, bw, bh, 28); c.fill();
            c.fillStyle = "#f3f5f9"; ls.forEach((l, i) => c.fillText(l, x + 28, y + (1 - u) * 20 + 62 + i * 52));
            c.globalAlpha = 1;
            y += bh + 26;
          }
        } else if (o.modo === "llamada") {
          c.font = `600 36px ${fuente}`; c.fillStyle = "#9aa3b8"; c.fillText("Llamada entrante", w / 2, 230);
          c.font = `700 64px ${fuente}`; c.fillStyle = "#f2f4f8"; c.fillText(o.contacto, w / 2, 320);
          const p = 0.5 + 0.5 * Math.sin(t * 6);
          c.fillStyle = "#d9534f"; c.beginPath(); c.arc(w * 0.28, h - 260, 70, 0, 6.2832); c.fill();
          c.fillStyle = `rgba(70,190,110,${0.7 + 0.3 * p})`; c.beginPath(); c.arc(w * 0.72, h - 260, 70 + 6 * p, 0, 6.2832); c.fill();
        }
        if (o.dibujar) o.dibujar(c, w, h, t);
      };
      const P = U.pantalla(o.ancho * 0.93, o.alto * 0.95, dibujar, { res: RW, brillo: o.brillo, luz: o.luz });
      P.malla.position.z = o.grosor / 2 + 0.0004; g.add(P.malla);
      void RH;
      return { grupo: g, pantalla: P, ancho: o.ancho, alto: o.alto, opciones: o };
    };

    // 7 segmentos (LED): dibuja `texto` (dígitos, ':' y '-') en el contexto
    const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g", " ": "" };
    function sieteSeg(c, texto, x, y, dw, dh, on, off, glow) {
      const g = dw * 0.17, sk = dw * 0.12;
      const segs = { a: [[0, 0], [1, 0]], b: [[1, 0], [1, 0.5]], c: [[1, 0.5], [1, 1]], d: [[0, 1], [1, 1]], e: [[0, 0.5], [0, 1]], f: [[0, 0], [0, 0.5]], g: [[0, 0.5], [1, 0.5]] };
      let cx = x;
      for (const ch of String(texto)) {
        if (ch === ":" || ch === ".") {
          c.fillStyle = on; c.shadowColor = glow; c.shadowBlur = g * 2.4;
          if (ch === ":") { c.beginPath(); c.arc(cx + g, y + dh * 0.32, g * 0.62, 0, 6.2832); c.arc(cx + g - sk * 0.4, y + dh * 0.72, g * 0.62, 0, 6.2832); c.fill(); }
          else { c.beginPath(); c.arc(cx + g, y + dh - g, g * 0.6, 0, 6.2832); c.fill(); }
          c.shadowBlur = 0; cx += g * 2.6; continue;
        }
        const act = SEG[ch] === undefined ? "" : SEG[ch];
        for (const [nom, [p0, p1]] of Object.entries(segs)) {
          const encendido = act.includes(nom);
          const X = (u, v) => cx + g / 2 + u * (dw - g) + (1 - v) * sk;
          const Y = (v) => y + g / 2 + v * (dh - g);
          const x0 = X(p0[0], p0[1]), y0 = Y(p0[1]), x1 = X(p1[0], p1[1]), y1 = Y(p1[1]);
          const horiz = Math.abs(y1 - y0) < 1;
          c.beginPath();
          const e = g * 0.5, m = g * 0.62;
          if (horiz) { c.moveTo(x0 + m * 0.3, y0); c.lineTo(x0 + m, y0 - e); c.lineTo(x1 - m, y1 - e); c.lineTo(x1 - m * 0.3, y1); c.lineTo(x1 - m, y1 + e); c.lineTo(x0 + m, y0 + e); }
          else { const dx = (x1 - x0), dy = (y1 - y0), L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
            const px = -uy * e, py = ux * e;
            c.moveTo(x0 + ux * m * 0.3, y0 + uy * m * 0.3); c.lineTo(x0 + ux * m + px, y0 + uy * m + py); c.lineTo(x1 - ux * m + px, y1 - uy * m + py);
            c.lineTo(x1 - ux * m * 0.3, y1 - uy * m * 0.3); c.lineTo(x1 - ux * m - px, y1 - uy * m - py); c.lineTo(x0 + ux * m - px, y0 + uy * m - py); }
          c.closePath();
          if (encendido) { c.fillStyle = on; c.shadowColor = glow; c.shadowBlur = g * 2.2; } else { c.fillStyle = off; c.shadowBlur = 0; }
          c.fill();
        }
        c.shadowBlur = 0;
        cx += dw * 1.22;
      }
      return cx;
    }
    U.sieteSegmentos = sieteSeg;
    function formatear(seg, formato) {
      seg = Math.max(0, seg);
      if (formato === "hh:mm") { const m = Math.floor(seg / 60); return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
      if (formato === "ss") return String(Math.ceil(seg)).padStart(2, "0");
      const s = Math.ceil(seg - 1e-6);
      return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    }
    U.formatear = formatear;
    U.contador = function (o) {
      o = Object.assign({ valor: (t) => 180 - t, formato: "mm:ss", color: "#ff3b26", apagado: "rgba(255,60,40,0.07)", ancho: 0.42, alto: 0.16, marco: 0x111214,
        brillo: 1.6, luz: { color: 0xff3020, intensidad: 0.5, alcance: 2.2, distancia: 0.15 }, fondo: "#0b0605" }, o || {});
      const g = new THREE.Group();
      const marco = malla(new THREE.BoxGeometry(o.ancho + 0.04, o.alto + 0.04, 0.05), U.mat(o.marco, { rugosidad: 0.5, metal: 0.3 }));
      marco.position.z = -0.026; g.add(marco);
      const P = U.pantalla(o.ancho, o.alto, (c, w, h, t) => {
        c.fillStyle = o.fondo; c.fillRect(0, 0, w, h);
        const txt = typeof o.texto === "function" ? o.texto(t) : formatear(o.valor(t), o.formato);
        const n = txt.replace(/[:.]/g, "").length, dos = (txt.match(/[:.]/g) || []).length;
        const dh = h * 0.7, dw = dh * 0.52;
        const total = n * dw * 1.22 + dos * dw * 0.17 * 2.6;
        const x0 = (w - total) / 2 + dw * 0.1;
        sieteSeg(c, txt.replace(/\d/g, "8"), x0, (h - dh) / 2, dw, dh, o.apagado, o.apagado, "transparent");
        sieteSeg(c, txt, x0, (h - dh) / 2, dw, dh, o.color, "rgba(0,0,0,0)", o.color);
      }, { res: 900, brillo: o.brillo, luz: o.luz });
      g.add(P.malla);
      return { grupo: g, pantalla: P, opciones: o };
    };

    U.panelLED = function (o) {
      o = Object.assign({ lineas: ["LÍNEA 14", "3 MIN"], ancho: 1.0, alto: 0.34, columnas: 104, filas: 36, color: "#ffab2e", apagado: "#1c1006",
        fuente: "Silkscreen", tam: 16, brillo: 1.4, marco: 0x15171b, luz: { color: 0xff9a30, intensidad: 0.4, alcance: 2.5, distancia: 0.2 } }, o || {});
      const g = new THREE.Group();
      const caja = malla(new THREE.BoxGeometry(o.ancho + 0.08, o.alto + 0.08, 0.08), U.mat(o.marco, { rugosidad: 0.5, metal: 0.4 }));
      caja.position.z = -0.042; g.add(caja);
      const low = document.createElement("canvas"); low.width = o.columnas; low.height = o.filas;
      const lc = low.getContext("2d", { willReadFrequently: true });
      const paso = 10;
      const api = { grupo: g, opciones: o };
      const P = U.pantalla(o.ancho, o.alto, (c, w, h, t) => {
        const lineas = typeof o.lineas === "function" ? o.lineas(t) : o.lineas;
        const color = typeof o.color === "function" ? o.color(t) : o.color;
        lc.clearRect(0, 0, o.columnas, o.filas);
        lc.fillStyle = "#fff"; lc.textBaseline = "top"; lc.textAlign = "center"; lc.font = `${o.tam}px "${o.fuente}"`;
        const alturaLinea = Math.floor(o.filas / Math.max(lineas.length, 1));
        lineas.forEach((l, i) => lc.fillText(String(l), o.columnas / 2, i * alturaLinea + Math.max(0, (alturaLinea - o.tam) / 2) + 1));
        const d = lc.getImageData(0, 0, o.columnas, o.filas).data;
        c.fillStyle = "#050302"; c.fillRect(0, 0, w, h);
        const sx = w / o.columnas, sy = h / o.filas, r = Math.min(sx, sy) * 0.36;
        for (let y = 0; y < o.filas; y++) for (let x = 0; x < o.columnas; x++) {
          const on = d[(y * o.columnas + x) * 4 + 3] > 110;
          c.fillStyle = on ? color : o.apagado;
          c.beginPath(); c.arc((x + 0.5) * sx, (y + 0.5) * sy, r, 0, 6.2832); c.fill();
        }
      }, { res: o.columnas * paso, brillo: o.brillo, luz: o.luz });
      g.add(P.malla);
      api.pantalla = P;
      return api;   // api.opciones.lineas / .color se pueden cambiar por plano (array o función de t)
    };

    U.cartel = function (o) {
      o = Object.assign({ texto: "NO TE MUEVAS", fuente: "Permanent Marker", tam: 120, fondo: "carton", ancho: 0.6, alto: 0.42, color: "#1b1712", cinta: true, inclinacion: 0 }, o || {});
      const FON = { carton: ["#b8956a", "#a5835a"], papel: ["#e8e3d6", "#d7d1c2"], metal: ["#c9ccc7", "#a9aca6"], rojo: ["#8e1d18", "#76140f"] };
      const fc = FON[o.fondo] || FON.carton;
      const tx = V.textura(1024, Math.round(1024 * o.alto / o.ancho), (c, w, h) => {
        const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, fc[0]); gr.addColorStop(1, fc[1]);
        c.fillStyle = gr; c.fillRect(0, 0, w, h);
        const r = VM.aleatorio(5); c.globalAlpha = 0.06;
        for (let i = 0; i < 600; i++) { c.fillStyle = r() < 0.5 ? "#000" : "#fff"; c.fillRect(r() * w, r() * h, 2 + r() * 6, 1 + r() * 3); }
        c.globalAlpha = 1; c.fillStyle = o.color; c.textAlign = "center"; c.textBaseline = "middle";
        c.font = `${o.tam}px "${o.fuente}"`;
        const ls = String(o.texto).split("\n").flatMap((l) => envolver(c, l, w * 0.86));
        const lh = o.tam * 1.05;
        ls.forEach((l, i) => { c.save(); c.translate(w / 2, h / 2 + (i - (ls.length - 1) / 2) * lh); c.rotate((hash(i, 9) - 0.5) * 0.04); c.fillText(l, 0, 0); c.restore(); });
        if (o.cinta) { c.fillStyle = "rgba(230,225,200,0.75)"; c.save(); c.translate(w / 2, 14); c.rotate(-0.03); c.fillRect(-90, -16, 180, 40); c.restore(); }
      });
      const m = U.mat(0xffffff, { mapa: tx, rugosidad: 0.95, doble: true });
      const malla3d = malla(new THREE.PlaneGeometry(o.ancho, o.alto), m);
      malla3d.rotation.z = o.inclinacion * G;
      return { malla: malla3d, grupo: malla3d };
    };

    // Monitor de cámara de seguridad: renderiza el mundo desde otra cámara (mismo instante) con barrido y texto
    U.monitor = function (o) {
      o = Object.assign({ camara: { pos: [4, 3, 4], mira: [0, 1, 0], fov: 60 }, etiqueta: "CAM 02", hora: (t) => "03:12:" + String(Math.floor(t) % 60).padStart(2, "0"),
        ancho: 0.64, alto: 0.48, res: [640, 480], tinte: 0xb8d8c0, brillo: 1.1, marco: true, exposicion: 2.4 }, o || {});
      const [rw, rh] = o.res;
      const rt = new THREE.WebGLRenderTarget(rw, rh, { type: THREE.HalfFloatType, samples: 2 });
      const cam = new THREE.PerspectiveCamera(o.camara.fov, rw / rh, 0.05, 200);
      const ponerCam = (c) => { cam.position.copy(v3(c.pos)); cam.lookAt(v3(c.mira)); cam.fov = c.fov || cam.fov; cam.updateProjectionMatrix(); };
      ponerCam(o.camara);
      const over = V.texturaViva(rw, rh, (c, w, h, t) => {
        c.clearRect(0, 0, w, h);
        c.font = `700 30px "Space Mono"`; c.fillStyle = "rgba(235,240,235,0.92)"; c.textAlign = "left";
        c.fillText(o.etiqueta, 24, 46);
        c.textAlign = "right"; c.fillText(typeof o.hora === "function" ? o.hora(t) : o.hora, w - 24, h - 24);
        if (Math.floor(U.tiempoHistoria(t) * 1.2) % 2 === 0) { c.fillStyle = "#ff2b2b"; c.beginPath(); c.arc(w - 120, 36, 11, 0, 6.2832); c.fill(); }
        c.fillStyle = "rgba(235,240,235,0.92)"; c.fillText("REC", w - 24, 46);
      });
      const mat = new THREE.ShaderMaterial({
        uniforms: { tRT: { value: rt.texture }, tO: { value: over }, uT: { value: 0 }, uTinte: { value: col(o.tinte) }, uB: { value: o.brillo }, uE: { value: o.exposicion }, uRes: { value: new THREE.Vector2(rw, rh) } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform sampler2D tRT, tO; uniform float uT, uB, uE; uniform vec3 uTinte; uniform vec2 uRes; varying vec2 vUv;
          float h(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
          void main(){
            vec2 uv = vUv; float roll = fract(uT * 0.13);
            uv.x += (h(vec2(floor(uv.y * uRes.y * 0.5), floor(uT * 30.0))) - 0.5) * 0.0025;
            vec3 c = texture2D(tRT, uv).rgb;
            float l = dot(c, vec3(0.299, 0.587, 0.114));
            l = 1.0 - exp(-l * uE); l = pow(l, 0.85);
            float scan = 0.78 + 0.22 * sin(uv.y * uRes.y * 3.14159);
            float banda = 1.0 + 0.12 * smoothstep(0.06, 0.0, abs(uv.y - roll));
            float n = h(uv * uRes + floor(uT * 30.0) * 7.0) - 0.5;
            vec2 q = uv - 0.5; float vin = 1.0 - dot(q, q) * 1.1;
            vec3 col = uTinte * (l * scan * banda + n * 0.07) * vin;
            vec4 o = texture2D(tO, vUv); col = mix(col, o.rgb, o.a);
            gl_FragColor = vec4(col * uB, 1.0);
          }`,
      });
      const g = new THREE.Group();
      const pant = new THREE.Mesh(new THREE.PlaneGeometry(o.ancho, o.alto), mat); g.add(pant);
      if (o.marco) {
        const carcasa = malla(new THREE.BoxGeometry(o.ancho + 0.09, o.alto + 0.09, 0.3), U.mat(0x23252a, { rugosidad: 0.6 }));
        carcasa.position.z = -0.152; g.add(carcasa);
      }
      const M = { grupo: g, camara: cam, ponerCamara: ponerCam, pantalla: pant };
      V.previo((t) => {
        mat.uniforms.uT.value = U.tiempoHistoria(t);
        const vis = pant.visible; pant.visible = false;
        const r = V.renderer, prev = r.getRenderTarget();
        r.setRenderTarget(rt); r.render(escena, cam); r.setRenderTarget(prev);
        pant.visible = vis;
      });
      return M;
    };

    // ---------------------------------------------------------------- decorados
    const texturas = {};
    texturas.asfalto = (o) => V.textura(512, 512, (c, w, h) => {
      const r = VM.aleatorio((o && o.semilla) || 3);
      c.fillStyle = "#2a2a2c"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { const v = 30 + r() * 30; c.fillStyle = `rgb(${v},${v},${v + 2})`; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
      c.globalAlpha = 0.25; for (let i = 0; i < 40; i++) { c.fillStyle = r() < 0.5 ? "#1a1a1b" : "#3a3a3c"; c.beginPath(); c.ellipse(r() * w, r() * h, 10 + r() * 60, 6 + r() * 30, r() * 3, 0, 6.28); c.fill(); }
      c.globalAlpha = 0.5; c.strokeStyle = "#141414"; c.lineWidth = 2;
      for (let i = 0; i < 6; i++) { c.beginPath(); let x = r() * w, y = r() * h; c.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; c.lineTo(x, y); } c.stroke(); }
      c.globalAlpha = 1;
    }, { repetir: [1, 1] });
    texturas.carriles = (o) => V.textura(512, 1024, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = (o && o.color) || "rgba(225,215,190,0.9)";
      c.fillRect(w / 2 - 7, 0, 14, h * 0.5);
      c.fillRect(14, 0, 10, h); c.fillRect(w - 24, 0, 10, h);
    }, { repetir: [1, 1] });
    // Ventanas: 4×4 por tile (un tile = 8 m → una ventana cada 2 m); casi todas apagadas
    texturas.ventanas = (semilla, encendidas) => V.textura(256, 256, (c, w, h) => {
      const r = VM.aleatorio(semilla || 7);
      c.fillStyle = "#000"; c.fillRect(0, 0, w, h);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const on = r() < (encendidas === undefined ? 0.08 : encendidas);
        const warm = r(), v = 0.55 + r() * 0.45;
        c.fillStyle = on ? (warm < 0.93 ? `rgb(${Math.round(255 * v)},${Math.round(176 * v)},${Math.round(96 * v)})` : `rgb(${Math.round(120 * v)},${Math.round(150 * v)},${Math.round(210 * v)})`) : "rgb(9,10,13)";
        c.fillRect(x * 64 + 20, y * 64 + 18, 24, 30);
        if (on && r() < 0.6) { c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(x * 64 + 20, y * 64 + 18, 24 * (0.3 + r() * 0.5), 30); }
      }
    }, { repetir: [1, 1] });
    texturas.baldosas = (o) => V.textura(512, 512, (c, w, h) => {
      o = o || {}; c.fillStyle = o.junta || "#1a1c1e"; c.fillRect(0, 0, w, h);
      const r = VM.aleatorio(o.semilla || 4), n = o.n || 4, s = w / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = (o.base || 120) + r() * 18; c.fillStyle = `rgb(${v * 0.92},${v * 0.95},${v})`; c.fillRect(x * s + 3, y * s + 3, s - 6, s - 6); }
    }, { repetir: [1, 1] });
    texturas.madera = (o) => V.textura(512, 512, (c, w, h) => {
      o = o || {}; const r = VM.aleatorio(o.semilla || 8);
      for (let i = 0; i < 6; i++) { const v = 70 + r() * 25; c.fillStyle = `rgb(${v + 30},${v + 5},${v - 18})`; c.fillRect(0, i * h / 6, w, h / 6 - 3); }
      c.globalAlpha = 0.18; c.strokeStyle = "#2a1a10"; for (let i = 0; i < 70; i++) { const y = r() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 8, w * 0.6, y + (r() - 0.5) * 8, w, y); c.stroke(); }
      c.globalAlpha = 1;
    }, { repetir: [1, 1] });
    texturas.pared = (o) => V.textura(512, 512, (c, w, h) => {
      o = o || {}; const r = VM.aleatorio(o.semilla || 10); c.fillStyle = o.color || "#6d6a62"; c.fillRect(0, 0, w, h);
      c.globalAlpha = 0.05; for (let i = 0; i < 900; i++) { c.fillStyle = r() < 0.5 ? "#000" : "#fff"; c.fillRect(r() * w, r() * h, 2 + r() * 8, 2 + r() * 8); }
      c.globalAlpha = 0.12; const gr = c.createLinearGradient(0, h, 0, h * 0.75); gr.addColorStop(0, "#000"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.globalAlpha = 1;
    }, { repetir: [1, 1] });
    U.texturas = texturas;

    function suelo(ancho, largo, o) {
      o = o || {};
      const g = new THREE.PlaneGeometry(ancho, largo, 1, 1);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ancho / (o.tile || 4), uv.getY(i) * largo / (o.tile || 4));
      const m = malla(g, o.material || U.mat(o.color || 0x101214, { rugosidad: 0.95 }), false);
      m.rotation.x = -Math.PI / 2; m.position.y = o.y || 0;
      return m;
    }
    U.suelo = suelo;

    function edificio(w, h, d, semilla, encendidas, color) {
      const tx = texturas.ventanas(semilla, encendidas);
      const m = new THREE.MeshStandardMaterial({ color: col(color || 0x1b1d22), roughness: 0.95, flatShading: true, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.42 });
      m.envMapIntensity = 0.3;
      const b = malla(cajaUV(w, h, d, 8), m);
      // los techos no llevan ventanas: segundo material para +y/-y
      const techo = U.mat(color || 0x1b1d22, { rugosidad: 1 });
      b.material = [m, m, techo, techo, m, m];
      b.position.y = h / 2;
      return b;
    }
    U.edificio = edificio;

    U.calle = function (o) {
      o = Object.assign({ largo: 70, ancho: 7.5, acera: 2.6, inicio: 12, farolas: { cada: 13, lados: [1], desfase: 0 }, edificios: true, semilla: 3,
        colorAcera: 0x4d4f53, mojado: 0.35 }, o || {});
      const g = new THREE.Group(); escena.add(g);
      const z0 = o.inicio, L = o.largo, zc = z0 - L / 2;
      const asf = texturas.asfalto({ semilla: o.semilla });
      const mAsf = new THREE.MeshStandardMaterial({ color: 0x8a8a8e, map: asf, roughness: 1 - o.mojado * 0.6, metalness: 0.0, flatShading: true });
      mAsf.envMapIntensity = 0.2;
      asf.repeat.set(o.ancho / 4, L / 4);
      const via = suelo(o.ancho, L, { material: mAsf, tile: 1e9 }); via.position.z = zc; g.add(via);
      { const uv = via.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) > 0.5 ? 1 : 0, uv.getY(i) > 0.5 ? 1 : 0); }
      const lin = texturas.carriles(); lin.repeat.set(1, L / 6);
      const mLin = new THREE.MeshStandardMaterial({ map: lin, transparent: true, roughness: 0.8, color: 0xffffff, depthWrite: false });
      const lineas = new THREE.Mesh(new THREE.PlaneGeometry(o.ancho - 0.5, L), mLin); lineas.rotation.x = -Math.PI / 2; lineas.position.set(0, 0.006, zc); lineas.receiveShadow = true; g.add(lineas);
      const mAcera = U.mat(o.colorAcera, { rugosidad: 0.92 }), mBord = U.mat(0x55575b, { rugosidad: 0.9 });
      const res = { grupo: g, farolas: [], edificios: [], via };
      for (const s of [1, -1]) {
        const a = malla(new THREE.BoxGeometry(o.acera, 0.16, L), mAcera); a.position.set(s * (o.ancho / 2 + o.acera / 2), 0.08, zc); g.add(a);
        const b = malla(new THREE.BoxGeometry(0.18, 0.17, L), mBord); b.position.set(s * (o.ancho / 2 + 0.09), 0.085, zc); g.add(b);
        // juntas de la acera
        const fuera = suelo(30, L, { color: 0x0c0d0f }); fuera.position.set(s * (o.ancho / 2 + o.acera + 15), 0.0, zc); g.add(fuera);
      }
      const F = o.farolas;
      if (F) {
        for (const s of (F.lados || [1])) {
          for (let z = z0 - (F.desfase || 0) - 2; z > z0 - L; z -= F.cada) {
            const fa = U.farola(Object.assign({ pos: [s * (o.ancho / 2 + 0.45), 0, z], dir: s > 0 ? 180 : 0, sombra: res.farolas.length < (F.sombras === undefined ? 3 : F.sombras) },
              F.opciones || {}, { parpadeo: F.parpadeo ? F.parpadeo(res.farolas.length) : null }));
            res.farolas.push(fa);
          }
        }
      }
      if (o.edificios) {
        const r = VM.aleatorio(o.semilla + 5);
        for (const s of [1, -1]) {
          let z = z0;
          while (z > z0 - L - 20) {
            const w = 6 + r() * 7, d = 7 + r() * 6, h = 5 + r() * (o.alturaEdificios || 16);
            const e = edificio(d, h, w, Math.floor(r() * 1000), (o.ventanas === undefined ? 0.05 : o.ventanas) + r() * 0.08,[0x1a1c21, 0x201d1c, 0x191b1f][Math.floor(r() * 3)]);
            e.position.x = s * (o.ancho / 2 + o.acera + d / 2 + 0.6 + r() * 1.5); e.position.z = z - w / 2;
            g.add(e); res.edificios.push(e);
            z -= w + 0.4 + r() * 2.5;
          }
        }
      }
      return res;
    };

    U.carretera = function (o) {
      o = Object.assign({ largo: 160, ancho: 9, inicio: 20, guardarrail: true, postes: true, arboles: true, semilla: 9, farolas: null }, o || {});
      const g = new THREE.Group(); escena.add(g);
      const z0 = o.inicio, L = o.largo, zc = z0 - L / 2;
      const asf = texturas.asfalto({ semilla: o.semilla }); asf.repeat.set(o.ancho / 4, L / 4);
      const mAsf = new THREE.MeshStandardMaterial({ color: 0x7c7c80, map: asf, roughness: 0.85, flatShading: true }); mAsf.envMapIntensity = 0.2;
      const via = suelo(o.ancho, L, { material: mAsf }); via.position.z = zc; g.add(via);
      { const uv = via.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) > 0.5 ? 1 : 0, uv.getY(i) > 0.5 ? 1 : 0); }
      const lin = texturas.carriles({ color: "rgba(230,222,200,0.85)" }); lin.repeat.set(1, L / 8);
      const lineas = new THREE.Mesh(new THREE.PlaneGeometry(o.ancho - 0.4, L), new THREE.MeshStandardMaterial({ map: lin, transparent: true, depthWrite: false, roughness: 0.8 }));
      lineas.rotation.x = -Math.PI / 2; lineas.position.set(0, 0.006, zc); lineas.receiveShadow = true; g.add(lineas);
      for (const s of [1, -1]) { const b = suelo(60, L, { color: 0x0d0f0c }); b.position.set(s * (o.ancho / 2 + 30), -0.02, zc); g.add(b); }
      const res = { grupo: g, farolas: [] };
      if (o.guardarrail) {
        const mG = U.mat(0x6c7076, { rugosidad: 0.4, metal: 0.6 });
        const riel = malla(new THREE.BoxGeometry(0.06, 0.3, L), mG); riel.position.set(o.ancho / 2 + 0.6, 0.62, zc); g.add(riel);
        const geoP = new THREE.BoxGeometry(0.1, 0.75, 0.1);
        const n = Math.floor(L / 4), inst = new THREE.InstancedMesh(geoP, mG, n); const m4 = new THREE.Matrix4();
        for (let i = 0; i < n; i++) { m4.makeTranslation(o.ancho / 2 + 0.62, 0.375, z0 - i * 4); inst.setMatrixAt(i, m4); }
        inst.castShadow = true; inst.receiveShadow = true; g.add(inst);
      }
      if (o.postes) {
        const mP = U.mat(0x2a2622, { rugosidad: 1 });
        for (let z = z0 - 5; z > z0 - L; z -= 22) {
          const p = malla(new THREE.CylinderGeometry(0.1, 0.13, 8, 6), mP); p.position.set(-(o.ancho / 2 + 3), 4, z); g.add(p);
          const tr = malla(new THREE.BoxGeometry(1.6, 0.1, 0.1), mP); tr.position.set(-(o.ancho / 2 + 3), 7.5, z); g.add(tr);
        }
      }
      if (o.farolas) {
        for (let z = z0 - 3; z > z0 - L; z -= o.farolas.cada || 25) res.farolas.push(U.farola(Object.assign({ pos: [o.ancho / 2 + 1.2, 0, z], dir: 180, altura: 8, brazo: 2.2, intensidad: 120, alcance: 32, sombra: res.farolas.length < 2 }, o.farolas.opciones || {})));
      }
      if (o.arboles) res.bosque = U.bosque({ centro: [0, 0, zc], radio: L / 2, n: Math.round(L * 1.6), claro: o.ancho / 2 + 4, semilla: o.semilla, alargado: true, largo: L });
      return res;
    };

    U.bosque = function (o) {
      o = Object.assign({ centro: [0, 0, 0], radio: 30, n: 140, claro: 4, semilla: 12, color: 0x101a14, tronco: 0x1b1410, alargado: false, largo: 60, alto: [5, 11] }, o || {});
      const r = VM.aleatorio(o.semilla), c = v3(o.centro);
      const g = new THREE.Group(); escena.add(g);
      const tiers = [new THREE.ConeGeometry(1.5, 2.8, 7), new THREE.ConeGeometry(1.15, 2.3, 7), new THREE.ConeGeometry(0.75, 1.9, 7)];
      const mHoja = U.mat(o.color, { rugosidad: 1 }), mTronco = U.mat(o.tronco, { rugosidad: 1 });
      const inst = tiers.map((geo) => new THREE.InstancedMesh(geo, mHoja, o.n));
      const tronco = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 1, 5), mTronco, o.n);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
      let k = 0, intentos = 0;
      while (k < o.n && intentos < o.n * 20) {
        intentos++;
        let x, z;
        if (o.alargado) { x = (r() < 0.5 ? -1 : 1) * (o.claro + Math.pow(r(), 0.7) * 40); z = (r() - 0.5) * o.largo; }
        else { const a = r() * 6.2832, d = Math.sqrt(r()) * o.radio; x = Math.cos(a) * d; z = Math.sin(a) * d; if (Math.hypot(x, z) < o.claro) continue; }
        const H = mezcla(o.alto[0], o.alto[1], r()), e = H / 7;
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
        tiers.forEach((_, i) => { p.set(c.x + x, c.y + (1.6 + i * 1.5) * e, c.z + z); s.set(e, e, e); inst[i].setMatrixAt(k, m4.compose(p, q, s)); });
        p.set(c.x + x, c.y + 0.9 * e, c.z + z); s.set(e, 1.8 * e, e); tronco.setMatrixAt(k, m4.compose(p, q, s));
        k++;
      }
      for (const im of [...inst, tronco]) { im.count = k; im.castShadow = true; im.receiveShadow = true; g.add(im); }
      if (!o.alargado) { const sue = suelo(o.radio * 2.4, o.radio * 2.4, { color: 0x0b0e0b }); sue.position.copy(c); g.add(sue); }
      return { grupo: g };
    };

    U.agua = function (o) {
      o = Object.assign({ tam: 60, seg: 90, color: 0x0b1a22, y: 0, centro: [0, 0, 0], olas: 0.06, rugosidad: 0.18 }, o || {});
      const geo = new THREE.PlaneGeometry(o.tam, o.tam, o.seg, o.seg); geo.rotateX(-Math.PI / 2);
      const base = Float32Array.from(geo.attributes.position.array);
      const m = new THREE.MeshStandardMaterial({ color: col(o.color), roughness: o.rugosidad, metalness: 0.1, flatShading: true });
      m.envMapIntensity = 0.5;
      const agua = new THREE.Mesh(geo, m); agua.position.copy(v3(o.centro)); agua.position.y = o.y; agua.receiveShadow = true;
      escena.add(agua);
      U.alCuadro((t) => {
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = base[i * 3], z = base[i * 3 + 2];
          p.setY(i, o.olas * (Math.sin(x * 0.7 + t * 1.1) * 0.6 + Math.sin(z * 0.9 - t * 0.8 + x * 0.3) * 0.5 + Math.sin((x + z) * 1.7 + t * 1.9) * 0.25));
        }
        p.needsUpdate = true;
      });
      return { malla: agua };
    };

    U.marquesina = function (o) {
      o = Object.assign({ pos: [0, 0, 0], dir: 0, ancho: 3.4, fondo: 1.4, alto: 2.5, panel: null, color: 0x2c3036 }, o || {});
      const g = new THREE.Group(); g.position.copy(v3(o.pos)); g.rotation.y = o.dir * G; escena.add(g);
      const mM = U.mat(o.color, { rugosidad: 0.5, metal: 0.5 });
      for (const x of [-o.ancho / 2 + 0.06, o.ancho / 2 - 0.06]) for (const z of [-o.fondo / 2 + 0.06]) { const p = malla(new THREE.BoxGeometry(0.08, o.alto, 0.08), mM); p.position.set(x, o.alto / 2, z); g.add(p); }
      const techo = malla(new THREE.BoxGeometry(o.ancho + 0.2, 0.1, o.fondo + 0.25), mM); techo.position.set(0, o.alto, 0); g.add(techo);
      const vid = new THREE.Mesh(new THREE.BoxGeometry(o.ancho - 0.1, o.alto - 0.5, 0.02), new THREE.MeshStandardMaterial({ color: 0x9fb4bf, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false }));
      vid.position.set(0, (o.alto - 0.5) / 2 + 0.3, -o.fondo / 2 + 0.06); g.add(vid);
      const marco = malla(new THREE.BoxGeometry(o.ancho - 0.1, 0.05, 0.05), mM); marco.position.set(0, 0.3, -o.fondo / 2 + 0.06); g.add(marco);
      const banco = malla(new THREE.BoxGeometry(o.ancho * 0.6, 0.06, 0.38), U.mat(0x4a3b2e, { rugosidad: 0.9 })); banco.position.set(-0.25, 0.46, -o.fondo / 2 + 0.3); g.add(banco);
      for (const x of [-0.25 - o.ancho * 0.25, -0.25 + o.ancho * 0.25]) { const p = malla(new THREE.BoxGeometry(0.05, 0.44, 0.3), mM); p.position.set(x, 0.22, -o.fondo / 2 + 0.3); g.add(p); }
      // luz fría de la marquesina (tubo bajo el techo)
      const tubo = U.fluorescente({ pos: [0, o.alto - 0.08, 0], largo: o.ancho * 0.6, color: 0xc9e2ff, intensidad: o.intensidadTubo === undefined ? 5 : o.intensidadTubo, alcance: 7, halo: 0.5, parpadeo: o.parpadeoTubo || null });
      g.add(tubo.grupo); tubo.grupo.position.set(0, o.alto - 0.08, 0);
      const res = { grupo: g, tubo, banco };
      if (o.panel) {
        const px = o.panelLado === "der" ? o.ancho / 2 + 0.5 : -o.ancho / 2 - 0.5;
        const p = U.panelLED(o.panel); p.grupo.position.set(px, 2.0, 0.1); p.grupo.rotation.y = (o.panelGiro === undefined ? 90 : o.panelGiro) * G; g.add(p.grupo);
        const poste = malla(new THREE.BoxGeometry(0.08, 2.4, 0.08), mM); poste.position.set(px, 1.2, 0.1); g.add(poste);
        poste.position.x -= Math.sin((o.panelGiro === undefined ? 90 : o.panelGiro) * G) * 0.14; poste.position.z -= Math.cos((o.panelGiro === undefined ? 90 : o.panelGiro) * G) * 0.14;
        res.panel = p;
      }
      return res;
    };

    U.coche = function (o) {
      o = Object.assign({ pos: [0, 0, 0], dir: 0, color: 0x3b4450, faros: true, traseras: true, intensidadFaros: 60, sombraFaros: true }, o || {});
      const g = new THREE.Group(); g.position.copy(v3(o.pos)); g.rotation.y = o.dir * G; escena.add(g);
      const mC = U.mat(o.color, { rugosidad: 0.45, metal: 0.3 }), mV = U.mat(0x0a0c10, { rugosidad: 0.15, metal: 0.4 }), mR = U.mat(0x0d0d0e, { rugosidad: 0.9 });
      const perfil = new THREE.Shape([[-2.15, 0.35], [2.2, 0.35], [2.25, 0.78], [1.15, 0.92], [0.55, 1.42], [-1.2, 1.45], [-1.95, 0.98], [-2.2, 0.9]].map((p) => new THREE.Vector2(p[0], p[1])));
      const cuerpo = new THREE.ExtrudeGeometry(perfil, { depth: 1.8, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
      cuerpo.translate(0, 0, -0.9); cuerpo.rotateY(-Math.PI / 2);
      g.add(malla(cuerpo, mC));
      const vent = new THREE.Shape([[1.02, 0.96], [0.5, 1.36], [-1.1, 1.38], [-1.75, 0.98]].map((p) => new THREE.Vector2(p[0], p[1])));
      const vg = new THREE.ExtrudeGeometry(vent, { depth: 1.84, bevelEnabled: false }); vg.translate(0, 0, -0.92); vg.rotateY(-Math.PI / 2);
      const ventanas = malla(vg, mV, false); ventanas.scale.set(1.002, 1, 1.005); g.add(ventanas);
      for (const [x, z] of [[0.82, 1.35], [-0.82, 1.35], [0.82, -1.4], [-0.82, -1.4]]) {
        const r = malla(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10), mR); r.rotation.z = Math.PI / 2; r.position.set(x, 0.34, z); g.add(r);
      }
      const res = { grupo: g, faros: [] };
      if (o.faros) for (const x of [0.6, -0.6]) {
        const m = U.mat(0x333333, { emisivo: 0xfff2d8, brillo: 3, compartir: false });
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.04), m); f.position.set(x, 0.66, 2.24); g.add(f);
        const L = U.foco({ padre: g, pos: [x, 0.66, 2.3], mira: [x * 1.2, 0, 14], color: 0xfff0d6, intensidad: o.intensidadFaros, angulo: 24, alcance: 40, sombra: o.sombraFaros && x > 0, cono: 0.05, halo: 0.7 });
        res.faros.push(L);
      }
      if (o.traseras) for (const x of [0.66, -0.66]) {
        const m = U.mat(0x220000, { emisivo: 0xff1a12, brillo: 2.5 });
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.04), m); f.position.set(x, 0.75, -2.2); g.add(f);
        haloEn(g, [x, 0.75, -2.3], 0xff2a1a, 0.9, 0.7);
      }
      return res;
    };

    // Interior de coche visto desde el asiento trasero o el del copiloto. Origen = centro del habitáculo a la altura del suelo.
    U.interiorCoche = function (o) {
      o = Object.assign({ pos: [0, 0, 0], dir: 0, color: 0x221d1a, tablero: 0x2a221c, techo: 0x2c2a28, pantallaTablero: true, conductor: false }, o || {});
      const g = new THREE.Group(); g.position.copy(v3(o.pos)); g.rotation.y = o.dir * G; escena.add(g);
      const mI = U.mat(o.color, { rugosidad: 0.95 }), mT = U.mat(o.tablero, { rugosidad: 0.8 }), mTe = U.mat(o.techo, { rugosidad: 1 });
      const add = (geo, m, x, y, z, rx) => { const k = malla(geo, m); k.position.set(x, y, z); if (rx) k.rotation.x = rx; g.add(k); return k; };
      add(new THREE.BoxGeometry(1.7, 0.05, 3.2), mI, 0, 0.0, 0);                         // piso
      add(new THREE.BoxGeometry(1.75, 0.06, 2.4), mTe, 0, 1.46, -0.1);                   // techo
      const tab = add(new THREE.BoxGeometry(1.7, 0.3, 0.55), mT, 0, 0.66, 1.38);        // tablero
      add(new THREE.BoxGeometry(1.7, 0.05, 0.3), mT, 0, 0.82, 1.22, -0.2);
      for (const s of [1, -1]) {                                                         // puertas, pilares y asientos delanteros
        add(new THREE.BoxGeometry(0.08, 0.62, 3.0), mI, s * 0.86, 0.36, 0);
        add(new THREE.BoxGeometry(0.06, 0.08, 3.0), mI, s * 0.86, 0.68, 0);
        const pa = add(new THREE.BoxGeometry(0.07, 0.85, 0.08), mI, s * 0.82, 1.08, 1.32); pa.rotation.x = -0.65;
        add(new THREE.BoxGeometry(0.07, 0.8, 0.1), mI, s * 0.84, 1.06, 0.05);
        add(new THREE.BoxGeometry(0.07, 0.8, 0.12), mI, s * 0.82, 1.06, -1.3);
        const asiento = new THREE.Group(); asiento.position.set(s * 0.42, 0, 0.45); g.add(asiento);
        const a1 = malla(new THREE.BoxGeometry(0.52, 0.16, 0.52), mI); a1.position.set(0, 0.42, 0.05); asiento.add(a1);
        const a2 = malla(new THREE.BoxGeometry(0.5, 0.55, 0.16), mI); a2.position.set(0, 0.74, -0.24); a2.rotation.x = -0.18; asiento.add(a2);
        const a3 = malla(new THREE.BoxGeometry(0.26, 0.17, 0.11), mI); a3.position.set(0, 1.1, -0.3); asiento.add(a3);
      }
      add(new THREE.BoxGeometry(1.6, 0.5, 0.2), mI, 0, 0.62, -1.15, 0.15);               // respaldo trasero
      const volante = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 6, 14), U.mat(0x111111, { rugosidad: 0.6 }));
      volante.position.set(0.42, 0.86, 1.02); volante.rotation.x = -0.45; volante.castShadow = true; g.add(volante);
      const espejo = add(new THREE.BoxGeometry(0.26, 0.07, 0.03), U.mat(0x15161a), 0, 1.33, 1.12);
      const res = { grupo: g, tablero: tab, volante, espejo };
      if (o.pantallaTablero) {
        const P = U.pantalla(0.2, 0.11, (c, w, h, t) => { c.fillStyle = "#06101c"; c.fillRect(0, 0, w, h); c.strokeStyle = "#3f8fe0"; c.lineWidth = 8;
          c.beginPath(); c.moveTo(w * 0.2, h * 0.8); c.lineTo(w * 0.5, h * 0.25); c.lineTo(w * 0.8, h * 0.8); c.stroke(); }, { res: 300, brillo: 1.2, luz: { color: 0x4a8fe0, intensidad: 0.25, alcance: 1.5 } });
        P.malla.position.set(0, 0.86, 1.1); P.malla.rotation.set(0, Math.PI, 0); P.malla.rotateX(0.35); g.add(P.malla); res.pantalla = P;
      }
      // cuadro de instrumentos (ámbar) frente al volante
      const ci = U.pantalla(0.34, 0.12, (c, w, h, t) => { c.fillStyle = "#0b0603"; c.fillRect(0, 0, w, h); c.strokeStyle = "#ff9a3a"; c.lineWidth = 6;
        for (const x of [0.28, 0.72]) { c.beginPath(); c.arc(w * x, h * 0.62, h * 0.36, Math.PI, 2 * Math.PI); c.stroke();
          const a = Math.PI * (1.15 + 0.5 * x + 0.04 * Math.sin(t * 2 + x * 9)); c.beginPath(); c.moveTo(w * x, h * 0.62); c.lineTo(w * x + Math.cos(a) * h * 0.32, h * 0.62 + Math.sin(a) * h * 0.32); c.stroke(); } },
        { res: 340, brillo: 1.1, luz: { color: 0xff9a50, intensidad: 0.08, alcance: 1.2, distancia: 0.1 } });
      ci.malla.position.set(0.42, 0.84, 1.12); ci.malla.rotation.set(0, Math.PI, 0); ci.malla.rotateX(0.3); g.add(ci.malla); res.instrumentos = ci;
      if (o.faros !== false) {
        res.faros = [0.55, -0.55].map((x) => U.foco({ padre: g, pos: [x, 0.7, 2.2], mira: [x * 1.3, 0, 16], color: 0xfff0d6, intensidad: 45, angulo: 22, alcance: 40, sombra: x > 0, cono: 0.04, halo: 0 }));
      }
      const tablero = U.bombilla({ pos: [0, 1.06, 1.1], color: 0xff9a50, intensidad: 0.35, alcance: 2.5, halo: 0, visible: false });
      g.add(tablero.grupo); tablero.grupo.position.set(0, 1.06, 1.1);
      res.luzTablero = tablero;
      if (o.conductor) { const c = U.figura(Object.assign({ altura: 1.74 }, o.conductor)); g.add(c.raiz); c.raiz.position.set(0.42, 0.36, 0.48); c.pose(Object.assign(poses.sentado(), { hombroI: [60, 0, 10], hombroD: [60, 0, 10], codoI: 40, codoD: 40, y: 0 })); res.conductor = c; }
      return res;
    };

    U.habitacion = function (o) {
      o = Object.assign({ pos: [0, 0, 0], ancho: 4.2, fondo: 4.6, alto: 2.6, colorPared: "#5f5b55", ventana: { pared: "der", ancho: 1.1, alto: 1.2, y: 1.0, z: 0 }, puerta: { pared: "fondo", x: 1.2, abierta: 0 },
        cama: true, mesa: true, lampara: true }, o || {});
      const g = new THREE.Group(); g.position.copy(v3(o.pos)); escena.add(g);
      const W2 = o.ancho / 2, F2 = o.fondo / 2, H = o.alto, e = 0.12;
      const tP = texturas.pared({ color: o.colorPared });
      const mPared = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tP, roughness: 0.95, flatShading: true }); mPared.envMapIntensity = 0.2;
      const caja = (w, h, d, x, y, z, m) => { const b = malla(cajaUV(w, h, d, 2.5), m || mPared); b.position.set(x, y, z); g.add(b); return b; };
      const mad = texturas.madera(); const mPiso = new THREE.MeshStandardMaterial({ map: mad, roughness: 0.75, color: 0xa09080, flatShading: true }); mPiso.envMapIntensity = 0.3;
      const piso = suelo(o.ancho, o.fondo, { material: mPiso, tile: 1.6 }); g.add(piso);
      caja(o.ancho + 2 * e, e, o.fondo + 2 * e, 0, H + e / 2, 0, U.mat(0x3a3834));
      const V_ = o.ventana;
      // pared derecha (+x) con hueco de ventana
      const pared = (lado) => {
        const s = lado === "der" ? 1 : -1, x = s * (W2 + e / 2);
        if (V_ && V_.pared === lado) {
          const z0 = V_.z || 0, a = V_.ancho, y0 = V_.y, h = V_.alto;
          caja(e, H, F2 + z0 - a / 2, x, H / 2, (-F2 + z0 - a / 2) / 2);
          caja(e, H, F2 - z0 - a / 2, x, H / 2, (F2 + z0 + a / 2) / 2);
          caja(e, y0, a, x, y0 / 2, z0); caja(e, H - y0 - h, a, x, H - (H - y0 - h) / 2, z0);
          const mm = U.mat(0xd8d4cc, { rugosidad: 0.7 });
          caja(e * 1.2, 0.05, a, x, y0 + h / 2, z0, mm); caja(e * 1.2, h, 0.05, x, y0 + h / 2, z0, mm);
        } else caja(e, H, o.fondo, x, H / 2, 0);
      };
      pared("der"); pared("izq");
      const P_ = o.puerta;
      if (P_) { // pared del fondo (-z) con hueco de puerta
        const px = P_.x, pw = 0.9, ph = 2.05;
        caja(W2 + px - pw / 2, H, e, (-W2 + px - pw / 2) / 2, H / 2, -F2 - e / 2);
        caja(W2 - px - pw / 2, H, e, (W2 + px + pw / 2) / 2, H / 2, -F2 - e / 2);
        caja(pw, H - ph, e, px, H - (H - ph) / 2, -F2 - e / 2);
        const bis = new THREE.Group(); bis.position.set(px - pw / 2, 0, -F2); g.add(bis);
        const hoja = malla(new THREE.BoxGeometry(pw, ph, 0.04), U.mat(0x4a3d33, { rugosidad: 0.8 })); hoja.position.set(pw / 2, ph / 2, 0); bis.add(hoja);
        const pomo = malla(new THREE.SphereGeometry(0.03, 8, 6), U.mat(0xb9a57a, { metal: 0.8, rugosidad: 0.3 })); pomo.position.set(pw - 0.1, 1.0, 0.04); bis.add(pomo);
        bis.rotation.y = (P_.abierta || 0) * G;
        g.userData.puerta = bis;
      } else caja(o.ancho, H, e, 0, H / 2, -F2 - e / 2);
      caja(o.ancho, H, e, 0, H / 2, F2 + e / 2);
      const res = { grupo: g, puerta: g.userData.puerta };
      if (o.cama) {
        const cg = new THREE.Group(); cg.position.set(-W2 + 1.05, 0, -0.3); g.add(cg);
        const add = (w, h, d, x, y, z, c) => { const b = malla(new THREE.BoxGeometry(w, h, d), U.mat(c, { rugosidad: 0.95 })); b.position.set(x, y, z); cg.add(b); return b; };
        add(1.5, 0.3, 2.1, 0, 0.2, 0, 0x3a2c22); add(1.42, 0.2, 2.0, 0, 0.45, 0, 0xcfc8bb);
        add(1.44, 0.12, 1.4, 0, 0.58, 0.3, 0x3d4a63); add(0.6, 0.14, 0.38, -0.33, 0.62, -0.75, 0xe0dbd0); add(0.6, 0.14, 0.38, 0.33, 0.62, -0.75, 0xe0dbd0);
        add(1.5, 0.9, 0.08, 0, 0.5, -1.06, 0x34271e);
        res.cama = cg;
      }
      if (o.mesa) {
        const mg = new THREE.Group(); mg.position.set(-W2 + 0.3, 0, -1.55); g.add(mg);
        const t = malla(new THREE.BoxGeometry(0.45, 0.5, 0.4), U.mat(0x3b2e25)); t.position.y = 0.25; mg.add(t);
        res.mesa = mg;
        if (o.lampara) {
          const pie = malla(new THREE.CylinderGeometry(0.03, 0.06, 0.3, 6), U.mat(0x2a2a2a)); pie.position.y = 0.65; mg.add(pie);
          const pant = malla(new THREE.CylinderGeometry(0.1, 0.16, 0.18, 8, 1, true), U.mat(0xe8d3a8, { emisivo: 0xffb060, brillo: 0.6, doble: true })); pant.position.y = 0.84; mg.add(pant);
          const b = U.bombilla({ pos: [0, 0, 0], color: 0xffb060, intensidad: 2.5, alcance: 7, halo: 0.6, visible: false, sombra: true });
          mg.add(b.grupo); b.grupo.position.set(0, 0.82, 0); res.lampara = b;
        }
      }
      return res;
    };

    U.pasillo = function (o) {
      o = Object.assign({ pos: [0, 0, 0], largo: 18, ancho: 2.2, alto: 2.7, puertas: 5, tubos: 4, colorPared: "#7a7668", numeros: 301, salida: true, parpadeo: null }, o || {});
      const g = new THREE.Group(); g.position.copy(v3(o.pos)); escena.add(g);
      const L = o.largo, A = o.ancho, H = o.alto, zc = -L / 2;
      const tP = texturas.pared({ color: o.colorPared }); const mP = new THREE.MeshStandardMaterial({ map: tP, roughness: 0.95, flatShading: true }); mP.envMapIntensity = 0.2;
      const tB = texturas.baldosas({ base: 95 }); const mB = new THREE.MeshStandardMaterial({ map: tB, roughness: 0.4, flatShading: true, color: 0x9aa0a4 }); mB.envMapIntensity = 0.35;
      const piso = suelo(A, L, { material: mB, tile: 1.2 }); piso.position.z = zc; g.add(piso);
      const techo = malla(cajaUV(A, 0.1, L, 3), U.mat(0x3d3c38)); techo.position.set(0, H + 0.05, zc); g.add(techo);
      for (const s of [1, -1]) { const w = malla(cajaUV(0.12, H, L, 2.5), mP); w.position.set(s * (A / 2 + 0.06), H / 2, zc); g.add(w);
        const zoc = malla(new THREE.BoxGeometry(0.03, 0.12, L), U.mat(0x2b2a27)); zoc.position.set(s * (A / 2 - 0.01), 0.06, zc); g.add(zoc); }
      const fin = malla(cajaUV(A, H, 0.12, 2.5), mP); fin.position.set(0, H / 2, -L - 0.06); g.add(fin);
      const res = { grupo: g, tubos: [], puertas: [] };
      for (let i = 0; i < o.puertas; i++) {
        const s = i % 2 === 0 ? 1 : -1, z = -2.2 - i * (L - 4) / Math.max(o.puertas - 1, 1);
        const bis = new THREE.Group(); bis.position.set(s * (A / 2 - 0.005), 0, z + 0.45); bis.rotation.y = -s * Math.PI / 2; g.add(bis);
        const hoja = malla(new THREE.BoxGeometry(0.9, 2.05, 0.05), U.mat(0x3f3328, { rugosidad: 0.8 })); hoja.position.set(0.45, 1.025, 0); bis.add(hoja);
        const num = U.cartel({ texto: String(o.numeros + i), fuente: "Outfit", tam: 150, fondo: "metal", ancho: 0.2, alto: 0.12, color: "#151515", cinta: false });
        num.malla.position.set(0.45, 1.75, 0.03); bis.add(num.malla);
        res.puertas.push(bis);
      }
      for (let i = 0; i < o.tubos; i++) {
        const z = -1.5 - i * (L - 3) / Math.max(o.tubos - 1, 1);
        const f = U.fluorescente({ pos: [0, H - 0.04, z], dir: 90, largo: 1.2, intensidad: 5, alcance: 9, sombra: i < 2, parpadeo: o.parpadeo ? o.parpadeo(i) : null });
        g.add(f.grupo); f.grupo.position.set(0, H - 0.04, z); res.tubos.push(f);
      }
      if (o.salida) {
        const s = U.pantalla(0.4, 0.16, (c, w, h) => { c.fillStyle = "#0c6e3a"; c.fillRect(0, 0, w, h); c.fillStyle = "#e9fff1"; c.font = "800 70px Outfit"; c.textAlign = "center"; c.fillText("SALIDA", w / 2, h * 0.68); }, { res: 400, brillo: 1.6, luz: { color: 0x2fd27a, intensidad: 0.6, alcance: 3.5 } });
        s.malla.position.set(0, H - 0.3, -L + 0.01); g.add(s.malla); res.salida = s;
      }
      return res;
    };

    // ---------------------------------------------------------------- interfaz DOM
    // Tarjetas de decisión A/B (texto medible por zonas, centradas en x = 540, 700 px de ancho)
    U.decisionAB = function (o) {
      o = Object.assign({ a: { texto: "Opción A" }, b: { texto: "Opción B" }, t0: 0, tA: 0.6, tB: 1.6, tFin: Infinity, y: 560, alto: 300, sep: 40,
        colorA: "#5eeba0", colorB: "#f66a5e", oscurecer: 0.62, miniaturas: null, ganadora: null }, o || {});
      if (!document.getElementById("vmu-css")) {
        const st = document.createElement("style"); st.id = "vmu-css";
        st.textContent = `
          .vmu-velo { position:absolute; left:0; top:0; width:1080px; height:1920px; background:#000; z-index:20; pointer-events:none; }
          .vmu-tarjeta { position:absolute; left:190px; width:700px; box-sizing:border-box; z-index:21; border-radius:28px;
            background:rgba(9,11,14,0.94); border:4px solid rgba(255,255,255,0.16); display:flex; align-items:center; gap:28px; padding:0 30px 0 26px; }
          .vmu-mini { position:relative; flex:none; width:220px; height:220px; border-radius:22px; overflow:visible; background:#14171c; }
          .vmu-mini canvas { width:220px; height:220px; border-radius:22px; display:block; }
          .vmu-letra { position:absolute; left:-18px; top:-18px; width:86px; height:86px; border-radius:50%; background:#f3f4f6; color:#0b0d10;
            font:800 54px/86px "Poppins", sans-serif; text-align:center; }
          .vmu-texto { font:700 44px/1.18 "Poppins", sans-serif; color:#fff; flex:1; }
        `;
        document.head.appendChild(st);
      }
      const lienzo = document.getElementById("lienzo") || document.body;
      const velo = document.createElement("div"); velo.className = "vmu-velo"; lienzo.appendChild(velo);
      const tarjetas = [["A", o.a, o.colorA, o.tA], ["B", o.b, o.colorB, o.tB]].map(([L, d, color, tl], i) => {
        const el = document.createElement("div"); el.className = "vmu-tarjeta"; el.setAttribute("data-importante", "");
        el.style.top = (o.y + i * (o.alto + o.sep)) + "px"; el.style.height = o.alto + "px";
        const mini = document.createElement("div"); mini.className = "vmu-mini";
        const cv = document.createElement("canvas"); cv.width = 220; cv.height = 220; mini.appendChild(cv);
        const letra = document.createElement("div"); letra.className = "vmu-letra"; letra.textContent = L; mini.appendChild(letra);
        const tx = document.createElement("div"); tx.className = "vmu-texto"; tx.textContent = d.texto;
        el.appendChild(mini); el.appendChild(tx); lienzo.appendChild(el);
        return { el, cv, ctx: cv.getContext("2d"), letra, color, tl, d, i };
      });
      // miniaturas: render del mundo desde una cámara propia (mismo instante) o dibujo propio (ctx, w, h, t)
      const rt = new THREE.WebGLRenderTarget(220, 220, { type: THREE.UnsignedByteType });
      const buf = new Uint8Array(220 * 220 * 4);
      const camMini = new THREE.PerspectiveCamera(40, 1, 0.05, 300);
      const lut = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) lut[i] = 255 * Math.pow(1 - Math.exp(-i / 255 * 3.2), 1 / 2.2);
      const pintarMini = (T, t) => {
        const d = T.d;
        if (typeof d.miniatura === "function") { T.ctx.clearRect(0, 0, 220, 220); d.miniatura(T.ctx, 220, 220, t); return; }
        if (!d.camara) { T.ctx.fillStyle = "#1a1e25"; T.ctx.fillRect(0, 0, 220, 220); return; }
        camMini.position.copy(v3(d.camara.pos)); camMini.lookAt(v3(d.camara.mira)); camMini.fov = d.camara.fov || 40; camMini.updateProjectionMatrix();
        const r = V.renderer, prev = r.getRenderTarget(); r.setRenderTarget(rt); r.render(escena, camMini); r.readRenderTargetPixels(rt, 0, 0, 220, 220, buf); r.setRenderTarget(prev);
        const img = T.ctx.createImageData(220, 220);
        for (let y = 0; y < 220; y++) for (let x = 0; x < 220; x++) { const s = ((219 - y) * 220 + x) * 4, dd = (y * 220 + x) * 4;
          img.data[dd] = lut[buf[s]]; img.data[dd + 1] = lut[buf[s + 1]]; img.data[dd + 2] = lut[buf[s + 2]]; img.data[dd + 3] = 255; }
        T.ctx.putImageData(img, 0, 0);
      };
      V.previo((t) => {
        const tt = t - o.t0;
        const visible = tt >= 0 && t < o.tFin;
        velo.style.opacity = visible ? (o.oscurecer * suave(0, 0.35, tt)).toFixed(3) : "0";
        for (const T of tarjetas) {
          const u = suave(0, 0.4, tt - T.i * 0.12);
          T.el.style.visibility = visible && u > 0.001 ? "visible" : "hidden";
          T.el.style.opacity = u.toFixed(3);
          T.el.style.transform = `translateY(${((1 - u) * 60).toFixed(1)}px)`;
          // resaltado: la A se enciende al nombrarla; al nombrar la B, la A se apaga
          let k = 0;
          if (o.ganadora) k = o.ganadora === (T.i === 0 ? "A" : "B") ? 1 : 0.15;
          else if (T.i === 0) k = suave(o.tA, o.tA + 0.2, t) * (1 - 0.8 * suave(o.tB, o.tB + 0.2, t));
          else k = suave(o.tB, o.tB + 0.2, t);
          T.el.style.borderColor = k > 0.02 ? T.color : "rgba(255,255,255,0.16)";
          T.el.style.boxShadow = k > 0.02 ? `0 0 ${Math.round(40 * k)}px ${Math.round(6 * k)}px ${T.color}55` : "none";
          T.letra.style.background = k > 0.5 ? T.color : "#f3f4f6";
          if (visible && u > 0.001) pintarMini(T, t);
        }
      });
      return { tarjetas, velo };
    };

    // Subtítulos del estilo de historias (arriba, palabra a palabra, caja negra con asas en palabras clave)
    U.subtitulos = function (o) {
      if (!W.VMSubtitulos) { console.warn("[VMUtileria] falta motor/vm-subtitulos.js"); return null; }
      return W.VMSubtitulos.crear(Object.assign({
        y: 318, ancho: 700, fuente: "Poppins", tamano: 62, interlineado: 1.36, peso: 600, pesoActivo: 700,
        color: "#ffffff", colorPrevio: "rgba(168,171,184,0.78)", maxPalabras: 6, maxLineas: 2, velo: true,
        caja: { color: "#000000", fondo: "rgba(0,0,0,0.92)", asas: true, asaRelleno: "rgba(0,0,0,0)", asaBorde: "#ffffff" },
        entrada: { desenfoque: 9, dur: 0.18 },
      }, o || {}));
    };

    return U;
  }

  W.VMUtileria = { crear, version: "1.0" };
})();
