/* BIBLIOTECA · avion_comercial — avión de pasajeros genérico sin marcas, a escala real: regional turbohélice,
 * regional a reacción, pasillo único bimotor, fuselaje ancho bimotor, cuatrimotor de dos pisos, carguero y jet
 * privado. Librea inventada (colores y franjas por parámetro o del tema), sin logotipos ni texto.
 * Origen: en el suelo, bajo el tren principal (centro entre sus ruedas) con el tren abajo; frente (morro) +z;
 * su izquierda (ala con luz roja, puertas de pasajeros) = +x. Centro de masa en api.medidas.cg (coordenadas
 * de la pieza): las ayudas de vuelo giran el avión sobre él. Solo usa V (vm-3d.js).
 * Este archivo define también window.VMAviacion (kit de vuelo, superficies, tren, luces y estelas) que usa
 * avion_combate (carga avion_comercial.js antes que avion_combate.js).
 *
 * const a = VMBiblioteca.crear("avion_comercial", {en: V, preset: "pasillo_unico", colorCola: "#c8322a"}).api;
 * Parámetros: variante (regional | regional_jet | pasillo_unico | fuselaje_ancho | jumbo | carguero | privado) ·
 *   estiloLibrea (franja | vientre | cola | lisa) · colorBase ("claro") · colorFranja ("primario") · colorCola
 *   ("primario") · colorVientre (null = base) · colorAla (null = gris claro) · colorMotor (null = según librea) ·
 *   colorAcento ("acento", emblema de la cola) · tren (1 abajo, 0 arriba) · luces (1: navegación, estrobo,
 *   anticolisión) · aterrizaje (0: luces de aterrizaje) · ventanas (0: cabina encendida, 0…1) · motores (1:
 *   giro del fan/hélices) · estela (0: estela de condensación, 0…1) · vortices (0: estelas de punta de ala) ·
 *   largoEstela (s de estela, 8) · velocidad (m/s para la estela si el avión se mueve a mano, 230) · focos
 *   (false: SpotLights reales en las luces de aterrizaje) · detalle ("alto" | "bajo": varios a distancia) ·
 *   sombra (0.5: sombra de contacto en tierra) · semilla.
 * api (ANIMABLE con GSAP: VM.tl.to(a, {tren: 0, duration: 8}, t); se aplica en cada cuadro):
 *   tren (0…1; abre compuertas, baja patas, cierra compuertas) · flaps, slats (0…1) · alerones (°, + = alabea a
 *   su derecha) · elevadores (°, + = morro arriba) · timon (°, + = morro a su izquierda) · spoilers (0…1) ·
 *   reversas (0…1) · motores (giro, 0…1) · giro (vueltas del fan; si lo animas tú, manda sobre motores) ·
 *   luces, aterrizaje, ventanas (0…1) · estela, vortices (0…1) · cabeceo, alabeo (° sobre el centro de masa,
 *   solo cuando NO hay ruta de vuelo: posas el grupo a mano).
 *   Ayudas de vuelo (todas funciones puras de t; se encadenan en el tiempo, cada una parte de donde quedó la
 *   anterior si pasas continuar: true; fuera de su intervalo el avión sigue en línea recta, nunca se congela):
 *   recorrer({puntos: [[x,y,z], …] (centro de masa, m), t0 = 0, velocidad (m/s), continuar, anticipo = 0.7 (s
 *     que el alabeo se adelanta al giro), alabeoMax}) → {t1, largo}: cabeceo y alabeo salen de la trayectoria
 *     (giro coordinado tan φ = v·ω/g: nunca gira plano) y las superficies de mando se mueven solas.
 *   recorrer({…, suelo: true, arranque = 4}) rueda por tierra (rodaje: puntos [x, _, z] del centro de masa, acelera, frena y se detiene; reversa: true = empuje hacia atrás).
 *   volar(ruta, u, {velocidad}) — llámalo en VM.onFrame: coloca el centro de masa en ruta(u) (THREE.Curve o
 *     lista de puntos) con la actitud de la trayectoria.
 *   despegar({desde: [x,z] | pista (api de la pieza pista), rumbo (°, 0 = +z), t0, aceleracion (m/s²),
 *     vRotacion (m/s), cabeceo (°), ascenso (°), duracion}) → {t1, tRotacion, tDespegue}: carrera con las ruedas
 *     rodando, rotación sobre el tren principal, despegue, tren arriba con el ascenso positivo, flaps arriba.
 *   aterrizar({en: [x,z] | pista, rumbo, tToque, velocidad, senda (3°), antes (s de aproximación, 25)}) →
 *     {t0, tToque, t1}: senda, enderezada, toque del tren principal, bajada del morro, spoilers, reversas, frenado.
 *   marco(t) → {pos [x,y,z] del centro de masa, rumbo (°), velocidad} · aMundo([x,y,z]) → punto de la pieza en el
 *     mundo · pose({tren, flaps, …}) asigna varios valores (para muestras).
 *   seguir(otroApi, [dx,dy,dz]) — vuela pegado a otro avión con ese desplazamiento en el marco de él.
 *   medidas {largo, envergadura, alto, diametro, cg, batalla, trocha} · puntos {morro, cola, puertas: [{pos,
 *     umbral (altura del piso), lado}], tren: {delantero, principal: […]}, motores: […], puntas: {I, D}} en
 *     coordenadas de la pieza (súmales la posición con aMundo) · partes {fuselaje, alas, motores, tren}.
 */
(function () {
  if (window.VMAviacion) return;
  const THREE = window.THREE;
  const A = (window.VMAviacion = {});
  const G = Math.PI / 180, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const suave = (a, b, x) => { const u = clamp((x - a) / (b - a || 1e-9), 0, 1); return u * u * (3 - 2 * u); };
  const lerp = (a, b, u) => a + (b - a) * u;
  A.util = { clamp, suave, lerp, G };

  // ------------------------------------------------------------------ geometría
  // Tubo de secciones superelípticas: perfil(z) → {rx, ry, yc, e (2 = elipse; más = cuadrado), xc}; zs = cortes.
  A.tubo = function (perfil, zs, op) {
    op = op || {};
    const n = op.lados || 32, fase = op.fase || 0, R = n + 1;
    const pos = [], uv = [], idx = [];
    const z0 = Math.min.apply(null, zs), z1 = Math.max.apply(null, zs);
    for (let i = 0; i < zs.length; i++) {
      const z = zs[i], P = perfil(z), ex = 2 / (P.e || 2);
      for (let j = 0; j <= n; j++) {
        const th = fase + (2 * Math.PI * j) / n, s = Math.sin(th), c = Math.cos(th);
        pos.push((P.xc || 0) + P.rx * Math.sign(s) * Math.pow(Math.abs(s), ex), P.yc + P.ry * Math.sign(c) * Math.pow(Math.abs(c), ex), z);
        uv.push((z - z0) / (z1 - z0), j / n);
      }
    }
    for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < n; j++) {
      const a = i * R + j, b = a + 1, c = a + R, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    // orientación: la normal del techo a media longitud debe apuntar hacia +y
    const im = Math.floor(zs.length / 2) * R + (fase ? 0 : 0), nrm = geo.attributes.normal;
    const pj = Math.round(((-fase / (2 * Math.PI)) % 1 + 1) % 1 * n);
    if (nrm.getY(im + pj) < 0) { const I = geo.index.array; for (let k = 0; k < I.length; k += 3) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; } geo.computeVertexNormals(); }
    // costura: promedia normales de la primera y la última columna
    for (let i = 0; i < zs.length; i++) {
      const a = i * R, b = a + n, v = new THREE.Vector3(nrm.getX(a) + nrm.getX(b), nrm.getY(a) + nrm.getY(b), nrm.getZ(a) + nrm.getZ(b)).normalize();
      nrm.setXYZ(a, v.x, v.y, v.z); nrm.setXYZ(b, v.x, v.y, v.z);
    }
    return geo;
  };

  // Superficie sustentadora (ala, estabilizador, deriva, winglet, pilón, pala): estaciones [{p: [x,y,z] borde de ataque,
  // c (cuerda, hacia -z), t (espesor relativo), phi (° del eje de espesor: 0 = horizontal, 90 = vertical), tw (torsión °)}].
  // c0…c1 = tramo de cuerda (0 borde de ataque, 1 de salida) para cortar slats, flaps y alerones.
  A.perfilY = (x, t) => 5 * t * (0.2969 * Math.sqrt(Math.max(0, x)) - 0.126 * x - 0.3516 * x * x + 0.2843 * x * x * x - 0.1036 * x * x * x * x);
  A.marcoEstacion = function (e) {
    const phi = (e.phi || 0) * G, s = new THREE.Vector3(Math.cos(phi), Math.sin(phi), 0);
    const n = new THREE.Vector3(-Math.sin(phi), Math.cos(phi), 0), d = new THREE.Vector3(0, 0, -1);
    if (e.tw) { n.applyAxisAngle(s, e.tw * G); d.applyAxisAngle(s, e.tw * G); }
    return { s, n, d };
  };
  A.puntoPerfil = function (e, xc, lado, comba) {
    const f = A.marcoEstacion(e), cb = (comba || 0) * 4 * xc * (1 - xc);
    return new THREE.Vector3().fromArray(e.p).addScaledVector(f.d, xc * e.c).addScaledVector(f.n, (cb + lado * A.perfilY(xc, e.t)) * e.c);
  };
  A.superficie = function (est, op) {
    op = Object.assign({ c0: 0, c1: 1, n: 14, tapas: true, comba: 0, uv: "xz" }, op || {});
    const m = op.n, xs = [];
    for (let k = 0; k <= m; k++) xs.push(op.c0 + (op.c1 - op.c0) * (1 - Math.cos((k / m) * Math.PI)) / 2);
    const anillo = [];
    for (let k = m; k >= 0; k--) anillo.push([xs[k], 1]);
    if (op.c0 > 0.001) anillo.push([xs[0], 1], [xs[0], -1]);
    for (let k = op.c0 > 0.001 ? 0 : 1; k <= m; k++) anillo.push([xs[k], -1]);
    if (op.c1 < 0.999) anillo.push([xs[m], -1], [xs[m], 1]);
    const Rn = anillo.length, pos = [], idx = [], P = new THREE.Vector3();
    for (const e of est) {
      const f = A.marcoEstacion(e);
      for (const [xc, lado] of anillo) {
        const cb = op.comba * 4 * xc * (1 - xc);
        P.fromArray(e.p).addScaledVector(f.d, xc * e.c).addScaledVector(f.n, (cb + lado * A.perfilY(xc, e.t)) * e.c);
        pos.push(P.x, P.y, P.z);
      }
    }
    for (let i = 0; i < est.length - 1; i++) for (let j = 0; j < Rn; j++) {
      const a = i * Rn + j, b = i * Rn + ((j + 1) % Rn), c = a + Rn, d = b + Rn;
      idx.push(a, c, b, b, c, d);
    }
    const tapa = (i, signo) => {
      const base = pos.length / 3, cen = new THREE.Vector3();
      for (let j = 0; j < Rn; j++) cen.add(new THREE.Vector3(pos[(i * Rn + j) * 3], pos[(i * Rn + j) * 3 + 1], pos[(i * Rn + j) * 3 + 2]));
      cen.divideScalar(Rn); pos.push(cen.x, cen.y, cen.z);
      for (let j = 0; j < Rn; j++) { const k = (i * Rn + j) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2]); }
      const tri = [];
      for (let j = 0; j < Rn; j++) tri.push(base, base + 1 + j, base + 1 + ((j + 1) % Rn));
      // orientación: hacia fuera del tramo (signo · eje de envergadura)
      const f = A.marcoEstacion(est[i]);
      let sx = 0;
      for (let k = 0; k < tri.length; k += 3) {
        const a = new THREE.Vector3().fromArray(pos, tri[k] * 3), b = new THREE.Vector3().fromArray(pos, tri[k + 1] * 3), c = new THREE.Vector3().fromArray(pos, tri[k + 2] * 3);
        sx += b.sub(a).cross(c.sub(a)).dot(f.s);
      }
      if (sx * signo < 0) for (let k = 0; k < tri.length; k += 3) { const t = tri[k + 1]; tri[k + 1] = tri[k + 2]; tri[k + 2] = t; }
      idx.push(...tri);
    };
    const geo = new THREE.BufferGeometry();
    // orientación de la piel: normal del extradós a media cuerda hacia +n
    const nIdx = idx.length;
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx.slice()); geo.computeVertexNormals();
    const iM = Math.floor(est.length / 2) * Rn + Math.floor(m / 2), nrm = geo.attributes.normal;
    const fM = A.marcoEstacion(est[Math.floor(est.length / 2)]);
    const giro = new THREE.Vector3(nrm.getX(iM), nrm.getY(iM), nrm.getZ(iM)).dot(fM.n) < 0;
    if (giro) for (let k = 0; k < nIdx; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
    if (op.tapas) { tapa(0, -1); tapa(est.length - 1, 1); }
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const uv = [], B = new THREE.Box3().setFromArray(pos), sz = B.getSize(new THREE.Vector3());
    for (let k = 0; k < pos.length; k += 3) {
      const x = pos[k], y = pos[k + 1], z = pos[k + 2];
      if (op.uv === "zy") uv.push(op.uvNorm ? (z - B.min.z) / sz.z : z, op.uvNorm ? (y - B.min.y) / sz.y : y);
      else uv.push(op.uvNorm ? (x - B.min.x) / sz.x : x, op.uvNorm ? (z - B.min.z) / sz.z : z);
    }
    g2.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g2.setIndex(idx); g2.computeVertexNormals();
    geo.dispose();
    return g2;
  };
  // estación interpolada a la envergadura x (lista ordenada por p[0])
  A.estacionEn = function (est, x, eje) {
    eje = eje === undefined ? 0 : eje;
    let i = 0;
    while (i < est.length - 2 && est[i + 1].p[eje] < x) i++;
    const a = est[i], b = est[i + 1], u = (x - a.p[eje]) / (b.p[eje] - a.p[eje] || 1e-9);
    return { p: [lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u), lerp(a.p[2], b.p[2], u)], c: lerp(a.c, b.c, u), t: lerp(a.t, b.t, u),
      phi: lerp(a.phi || 0, b.phi || 0, u), tw: lerp(a.tw || 0, b.tw || 0, u) };
  };
  A.tramoEst = function (est, xa, xb, eje) {
    eje = eje === undefined ? 0 : eje;
    const r = [A.estacionEn(est, xa, eje)];
    for (const e of est) if (e.p[eje] > xa + 1e-3 && e.p[eje] < xb - 1e-3) r.push(e);
    r.push(A.estacionEn(est, xb, eje));
    return r;
  };
  // Bisagra: Group con eje x local a lo largo de a→b, y local ≈ arriba; los hijos se construyen en coordenadas de
  // la pieza y se pasan a locales con enLocal(geo). rotation.x = giro (+ = borde de salida arriba).
  A.bisagra = function (a, b, arriba) {
    const x = new THREE.Vector3().subVectors(b, a).normalize();
    const z = new THREE.Vector3().crossVectors(x, arriba || new THREE.Vector3(0, 1, 0)).normalize();
    const y = new THREE.Vector3().crossVectors(z, x).normalize();
    const piv = new THREE.Group(), base = new THREE.Group();
    base.matrixAutoUpdate = true;
    const M = new THREE.Matrix4().makeBasis(x, y, z).setPosition(a);
    base.position.copy(a); base.quaternion.setFromRotationMatrix(M); base.add(piv);
    const inv = M.clone().invert();
    return { base, piv, enLocal: (geo) => geo.applyMatrix4(inv), largo: a.distanceTo(b) };
  };

  // ------------------------------------------------------------------ texturas y luces
  let HALO = null;
  A.texHalo = function () {
    if (HALO) return HALO;
    const cv = document.createElement("canvas"); cv.width = cv.height = 128;
    const c = cv.getContext("2d"), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.12, "rgba(255,255,255,0.85)"); gr.addColorStop(0.35, "rgba(255,255,255,0.22)");
    gr.addColorStop(0.7, "rgba(255,255,255,0.05)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    HALO = new THREE.CanvasTexture(cv); HALO.colorSpace = THREE.SRGBColorSpace;
    return HALO;
  };
  // Luz puntual visible: núcleo + halo aditivo. set(i) 0…1+.
  A.luz = function (color, tam, op) {
    op = op || {};
    const g = new THREE.Group(), col = new THREE.Color(color);
    const mN = new THREE.MeshBasicMaterial({ color: col.clone(), toneMapped: true });
    const nucleo = new THREE.Mesh(new THREE.SphereGeometry(tam * 0.09, 10, 8), mN); g.add(nucleo);
    const mH = new THREE.SpriteMaterial({ map: A.texHalo(), color: col.clone(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
    const halo = new THREE.Sprite(mH); halo.scale.setScalar(tam); g.add(halo);
    const apagado = col.clone().multiplyScalar(op.apagado === undefined ? 0.15 : op.apagado);
    g.userData.set = (i) => {
      i = Math.max(0, i);
      mN.color.copy(apagado).lerp(col, Math.min(1, i)).multiplyScalar(1 + 2.2 * i);
      mH.opacity = Math.min(1, i) * (op.halo === undefined ? 0.9 : op.halo); halo.scale.setScalar(tam * (0.55 + 0.45 * Math.min(1.5, i)));
      halo.visible = i > 0.01;
    };
    g.userData.set(0);
    return g;
  };
  // destello estroboscópico doble (determinista): 0…1
  A.estrobo = (t, periodo, fase) => {
    const x = (((t + (fase || 0)) % periodo) + periodo) % periodo;
    const p = (c, w) => Math.exp(-Math.pow((x - c) / w, 2));
    return Math.max(p(0.03, 0.025), p(0.17, 0.025));
  };
  A.baliza = (t, periodo, fase) => {
    const x = (((t + (fase || 0)) % periodo) + periodo) % periodo / periodo;
    return Math.pow(Math.max(0, Math.cos(x * 2 * Math.PI)), 6);
  };

  // ------------------------------------------------------------------ estela (tubo suave con niebla)
  A.matEstela = function (color) {
    return new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { color: { value: new THREE.Color(color || 0xffffff) }, opacidad: { value: 1 } }]),
      vertexShader: `attribute float alfa; varying float vA; varying vec3 vN; varying vec3 vV;
        #include <fog_pars_vertex>
        void main(){ vec4 mvPosition = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mvPosition.xyz); vA = alfa;
          gl_Position = projectionMatrix*mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform vec3 color; uniform float opacidad; varying float vA; varying vec3 vN; varying vec3 vV;
        #include <fog_pars_fragment>
        void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float a = vA*opacidad*pow(f, 1.6);
          gl_FragColor = vec4(color, a);
          #include <fog_fragment>
        }`,
      transparent: true, depthWrite: false, fog: true,
    });
  };
  A.estela = function (n, lados, mat) {
    lados = lados || 7;
    const R = lados + 1, N = n * R;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), al = new Float32Array(N), idx = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < lados; j++) { const a = i * R + j, b = a + 1, c = a + R, d = c + 1; idx.push(a, b, c, b, d, c); }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    geo.setAttribute("alfa", new THREE.BufferAttribute(al, 1)); geo.setIndex(idx);
    const malla = new THREE.Mesh(geo, mat); malla.frustumCulled = false; malla.renderOrder = 5;
    const d = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), r0 = new THREE.Vector3(0, 1, 0), q = new THREE.Vector3();
    malla.userData.actualizar = function (pts, radios, alfas) {
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        d.subVectors(a, b); if (d.lengthSq() < 1e-8) d.set(0, 0, 1); d.normalize();
        u.crossVectors(d, Math.abs(d.y) > 0.9 ? q.set(1, 0, 0) : r0).normalize(); w.crossVectors(d, u);
        for (let j = 0; j <= lados; j++) {
          const th = (j / lados) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), k = (i * R + j) * 3;
          const nx = u.x * c + w.x * s, ny = u.y * c + w.y * s, nz = u.z * c + w.z * s;
          pos[k] = pts[i].x + nx * radios[i]; pos[k + 1] = pts[i].y + ny * radios[i]; pos[k + 2] = pts[i].z + nz * radios[i];
          nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz; al[i * R + j] = alfas[i];
        }
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; geo.attributes.alfa.needsUpdate = true;
    };
    return malla;
  };

  // ------------------------------------------------------------------ tren de aterrizaje
  // Pata: Group con el pivote arriba del amortiguador; ruedas 1 | 2 | 4 | 6 (boggie). giros[] rotan con rotation.x.
  A.pata = function (K, o) {
    const { r, largo } = o, seg = K.segmentos, mMet = o.mMetal, mCro = o.mCromo, mGoma = o.mGoma, mLl = o.mLlanta;
    const g = new THREE.Group(), giros = [];
    const rs = Math.max(0.045, r * 0.16);
    const caja = K.malla(new THREE.CylinderGeometry(rs * 1.25, rs * 1.15, largo * 0.55, seg(12)), mMet); caja.position.y = -largo * 0.27; g.add(caja);
    const vas = K.malla(new THREE.CylinderGeometry(rs * 0.82, rs * 0.82, largo * 0.5, seg(12)), mCro); vas.position.y = -largo * 0.72; g.add(vas);
    const ruedas = o.ruedas || 2, ancho = r * 0.62;
    const tire = new THREE.LatheGeometry([[0.58, -0.5], [0.86, -0.5], [0.97, -0.38], [1, -0.2], [1, 0.2], [0.97, 0.38], [0.86, 0.5], [0.58, 0.5]].map((p) => new THREE.Vector2(p[0] * r, p[1] * ancho)), seg(28));
    tire.rotateZ(Math.PI / 2);
    const hub = new THREE.CylinderGeometry(r * 0.6, r * 0.6, ancho * 0.92, seg(20)); hub.rotateZ(Math.PI / 2);
    const tapa = new THREE.CylinderGeometry(r * 0.22, r * 0.3, ancho * 1.02, seg(14)); tapa.rotateZ(Math.PI / 2);
    const rueda = (x, y, z) => {
      const gi = new THREE.Group(); gi.position.set(x, y, z); g.add(gi);
      gi.add(K.malla(tire, mGoma)); gi.add(K.malla(hub, mLl)); gi.add(K.malla(tapa, mMet));
      if (o.detalle !== "bajo") for (let k = 0; k < 6; k++) { const b = K.malla(new THREE.BoxGeometry(ancho * 1.03, r * 0.06, r * 0.06), mMet, false); b.position.set(0, Math.cos(k * 1.047) * r * 0.42, Math.sin(k * 1.047) * r * 0.42); gi.add(b); }
      giros.push(gi);
    };
    const yE = -largo, pares = ruedas <= 2 ? [0] : ruedas === 4 ? [-r * 1.12, r * 1.12] : [-r * 2.25, 0, r * 2.25];
    if (ruedas > 2) {
      const viga = K.malla(V3caja(rs * 1.1, rs * 1.1, Math.abs(pares[0]) * 2 + r * 0.4), mMet); viga.position.y = yE; g.add(viga);
    }
    for (const z of pares) {
      if (ruedas === 1) rueda(0, yE, z);
      else {
        const ej = K.malla(new THREE.CylinderGeometry(rs * 0.45, rs * 0.45, ancho * 2 + 0.06 + rs * 2, seg(8)), mMet); ej.rotation.z = Math.PI / 2; ej.position.set(0, yE, z); g.add(ej);
        for (const s of [1, -1]) rueda(s * (ancho / 2 + rs + 0.03), yE, z);
      }
    }
    if (o.tirante) { const t = K.malla(new THREE.CylinderGeometry(rs * 0.45, rs * 0.45, largo * 0.75, seg(8)), mMet); t.position.set(0, -largo * 0.35, o.tirante * largo * 0.25); t.rotation.x = -o.tirante * 0.55; g.add(t); }
    return { g, giros, r };
  };
  function V3caja(x, y, z) { return new THREE.BoxGeometry(x, y, z); }

  // ------------------------------------------------------------------ vuelo
  // Fila de estado: {x,y,z, ref ("cg" | "apoyo"), psi (rumbo rad), gam (ángulo de trayectoria), cab (cabeceo del eje del
  // fuselaje sin incidencia), phi (alabeo, + = ala derecha abajo), alfa (incidencia), v, rod (m rodados), vuela, a {…}}
  const CAMPOS = ["x", "y", "z", "psi", "gam", "cab", "phi", "alfa", "v", "rod", "n"];
  function mezclaFila(a, b, u) {
    const r = { ref: a.ref, vuela: u < 0.5 ? a.vuela : b.vuela, a: {} };
    for (const k of CAMPOS) r[k] = lerp(a[k] || 0, b[k] || 0, u);
    for (const k in a.a) r.a[k] = b.a[k] === undefined ? a.a[k] : lerp(a.a[k], b.a[k], u);
    return r;
  }
  function dirTray(f) { return new THREE.Vector3(Math.sin(f.psi) * Math.cos(f.gam), Math.sin(f.gam), Math.cos(f.psi) * Math.cos(f.gam)); }
  A.tramoTabla = function (t0, dt, filas) {
    const t1 = t0 + dt * (filas.length - 1);
    const f = (t) => {
      const tau = (t - t0) / dt;
      if (tau <= 0 || tau >= filas.length - 1) {
        const e = tau <= 0 ? filas[0] : filas[filas.length - 1], dtau = tau <= 0 ? tau * dt : (tau - (filas.length - 1)) * dt;
        const r = Object.assign({}, e, { a: Object.assign({}, e.a) });
        if (e.vuela && e.v > 0) { const d = dirTray(e); r.x += d.x * e.v * dtau; r.y += d.y * e.v * dtau; r.z += d.z * e.v * dtau; r.rod = e.rod; }
        else if (!e.vuela && tau >= filas.length - 1 && e.v > 0) { const d = dirTray(e); r.x += d.x * e.v * dtau; r.z += d.z * e.v * dtau; r.rod = e.rod + e.v * dtau; }
        return r;
      }
      const i = Math.floor(tau);
      return mezclaFila(filas[i], filas[i + 1], tau - i);
    };
    return { t0, t1, f, filas };
  };

  // Controlador de vuelo de un avión. cfg: {K, g, actitud, CG (Vector3 local), cabSuelo (rad), aoa (°), alabeoMax (°),
  // vCrucero, combate}
  A.vuelo = function (cfg) {
    const K = cfg.K, g = cfg.g, CG = cfg.CG, tramos = [];
    let volarEst = null, guia = null, tAhora = 0;
    if (window.VM && VM.onFrame) VM.onFrame((t) => { tAhora = t; });
    const ctl = { tramos };
    const Q = new THREE.Quaternion(), qA = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, "YXZ"), X = new THREE.Vector3(1, 0, 0);
    ctl.quat = (f, out) => {
      E.set(-(f.cab - cfg.cabSuelo), f.psi, f.phi, "YXZ");
      return (out || new THREE.Quaternion()).setFromEuler(E).multiply(qA.setFromAxisAngle(X, -(f.alfa || 0)));
    };
    ctl.activo = () => tramos.length > 0 || !!volarEst || !!guia;
    ctl.agregar = (tr) => { tramos.push(tr); tramos.sort((a, b) => a.t0 - b.t0); return tr; };
    ctl.fila = (t) => {
      if (guia) return guia.lider.__vuelo.fila(t);
      if (volarEst) return volarEst.filaEn(volarEst.u - (volarEst.v * (tAhora - t)) / volarEst.L);
      if (!tramos.length) return null;
      let tr = tramos[0];
      for (const x of tramos) if (x.t0 <= t) tr = x;
      return tr.f(t);
    };
    // marco(t) → {W (centro de masa en el mundo), Q, f}
    ctl.marco = (t, out) => {
      out = out || { W: new THREE.Vector3(), Q: new THREE.Quaternion() };
      if (guia) {
        const m = guia.lider.__vuelo.marco(t);
        out.Q.copy(m.Q); out.W.copy(guia.off).applyQuaternion(m.Q).add(m.W);
        const s = guia.semilla, k = 0.35;
        out.W.x += k * Math.sin(t * 0.71 + s) * Math.sin(t * 0.23 + s * 2); out.W.y += k * Math.sin(t * 0.53 + s * 3);
        out.f = m.f; return out;
      }
      const f = ctl.fila(t);
      if (!f) {   // estático: actitud actual, hacia atrás en línea recta
        g.updateMatrixWorld(true);
        const piv = cfg.actitud;
        piv.getWorldQuaternion(out.Q); out.W.copy(CG).applyMatrix4(g.matrixWorld);
        const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(out.Q);
        out.W.addScaledVector(fw, -(tAhora - t) * cfg.api.velocidad * (cfg.api.estela > 0 || cfg.api.vortices > 0 ? 1 : 0));
        out.f = null; return out;
      }
      ctl.quat(f, out.Q);
      if (f.ref === "apoyo") out.W.copy(CG).applyQuaternion(out.Q).add(new THREE.Vector3(f.x, f.y, f.z));
      else out.W.set(f.x, f.y, f.z);
      out.f = f; return out;
    };
    ctl.aplicar = (t) => {
      if (!ctl.activo()) { cfg.actitud.position.copy(CG); return null; }
      const m = ctl.marco(t);
      g.quaternion.copy(m.Q);
      g.position.copy(CG).applyQuaternion(m.Q).negate().add(m.W);
      cfg.actitud.rotation.set(0, 0, 0); cfg.actitud.position.copy(CG);
      return m;
    };
    // estado inicial para encadenar: centro de masa, rumbo, trayectoria, velocidad
    ctl.inicio = (t0) => {
      const f = ctl.fila(t0);
      if (f) { const m = ctl.marco(t0); return { P: m.W.clone(), psi: f.psi, gam: f.vuela ? f.gam : 0, v: f.v || cfg.vCrucero, phi: f.phi, vuela: f.vuela }; }
      g.updateMatrixWorld(true);
      return { P: CG.clone().applyMatrix4(g.matrixWorld), psi: g.rotation.y, gam: 0, v: cfg.vCrucero, phi: 0, vuela: g.position.y > 1 };
    };
    ctl.volar = (curva, u, o) => {
      o = o || {};
      if (Array.isArray(curva)) {
        if (!curva.__curva) Object.defineProperty(curva, "__curva", { value: new THREE.CatmullRomCurve3(curva.map((p) => new THREE.Vector3().fromArray(p)), false, "centripetal") });
        curva = curva.__curva;
      }
      const L = curva.getLength(), v = o.velocidad || cfg.vCrucero, h = Math.min(0.02, 8 / L);
      const filaEn = (uu) => {
        const ux = clamp(uu, 0, 1), p = curva.getPointAt(ux), tg = curva.getTangentAt(ux);
        const psi = Math.atan2(tg.x, tg.z), gam = Math.asin(clamp(tg.y, -1, 1));
        const ps = (w) => { const q = curva.getTangentAt(clamp(w, 0, 1)); return Math.atan2(q.x, q.z); };
        const lead = ((o.anticipo === undefined ? 0.6 : o.anticipo) * v) / L;
        let dpsi = ps(ux + lead + h) - ps(ux + lead - h); dpsi = Math.atan2(Math.sin(dpsi), Math.cos(dpsi));
        const w = (dpsi / (2 * h * L)) * v;
        const am = (o.alabeoMax || cfg.alabeoMax) * G, phi = clamp(-Math.atan((v * w) / 9.81), -am, am);
        const extra = uu - ux;
        if (extra) p.addScaledVector(tg, extra * L);
        return { x: p.x, y: p.y, z: p.z, ref: "cg", psi, gam, cab: gam, phi, alfa: (cfg.aoa * G) / Math.max(0.3, Math.cos(phi)), v, rod: 0, vuela: true, n: 1 / Math.cos(phi), a: {} };
      };
      volarEst = { filaEn, u, v, L };
      ctl.aplicar(tAhora);
    };
    ctl.seguir = (lider, off, semilla) => { guia = { lider, off: new THREE.Vector3().fromArray(off), semilla: semilla || 1 }; };
    return ctl;
  };

  // Tabla de recorrer: puntos del centro de masa a velocidad constante con alabeo coordinado adelantado.
  A.tablaRecorrer = function (ctl, cfg, o) {
    const v = o.velocidad || cfg.vCrucero, dt = 1 / 30;
    let pts = o.puntos.map((p) => new THREE.Vector3().fromArray(p));
    if (o.continuar) {
      const s = ctl.inicio(o.t0 || 0), d = new THREE.Vector3(Math.sin(s.psi) * Math.cos(s.gam), Math.sin(s.gam), Math.cos(s.psi) * Math.cos(s.gam));
      if (pts[0].distanceTo(s.P) > 1) pts = [s.P.clone(), s.P.clone().addScaledVector(d, Math.min(v * 1.5, pts[0].distanceTo(s.P) * 0.4))].concat(pts);
    }
    const c = pts.length > 2 && o.curva !== false ? new THREE.CatmullRomCurve3(pts, false, "centripetal") : new THREE.CurvePath();
    if (!(pts.length > 2 && o.curva !== false)) for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
    const L = c.getLength(); c.arcLengthDivisions = Math.max(200, Math.round(L / 3));
    if (o.suelo) {        // rodaje: acelera, rueda y frena hasta detenerse; ruedas giran, sin alabeo
      const ar = Math.min(o.arranque === undefined ? 4 : o.arranque, L / v), dur = L / v + ar, vm = L / Math.max(dur - ar, 1e-6), filas = [];
      let prev = null;
      for (let tau = 0; tau <= dur + dt; tau += dt) {
        const tt = Math.min(tau, dur);
        let s = tt < ar ? 0.5 * vm * tt * tt / ar : tt < dur - ar ? 0.5 * vm * ar + vm * (tt - ar) : L - 0.5 * vm * (dur - tt) * (dur - tt) / ar;
        s = clamp(s, 0, L);
        const vv = tt < ar ? vm * tt / ar : tt < dur - ar ? vm : vm * (dur - tt) / ar;
        const u = s / L, p = c.getPointAt(u), tg = c.getTangentAt(u);
        let ps = Math.atan2(tg.x, tg.z) + (o.reversa ? Math.PI : 0); if (prev !== null) { while (ps - prev > Math.PI) ps -= 2 * Math.PI; while (ps - prev < -Math.PI) ps += 2 * Math.PI; } prev = ps;
        filas.push({ x: p.x, y: cfg.CG.y, z: p.z, ref: "cg", psi: ps, gam: 0, cab: cfg.cabSuelo, phi: 0, alfa: 0, v: tau > dur ? 0 : vv, rod: o.reversa ? -s : s, vuela: false, n: 1, a: { tren: 1 } });
      }
      return { tabla: A.tramoTabla(o.t0 || 0, dt, filas), largo: L };
    }
    const N = Math.max(2, Math.ceil(L / v / dt) + 1), filas = [], psi = [];
    let prev = null;
    for (let i = 0; i < N; i++) {
      const u = Math.min(1, (i * dt * v) / L), p = c.getPointAt(u), tg = c.getTangentAt(u);
      let ps = Math.atan2(tg.x, tg.z);
      if (prev !== null) { while (ps - prev > Math.PI) ps -= 2 * Math.PI; while (ps - prev < -Math.PI) ps += 2 * Math.PI; }
      prev = ps; psi.push(ps);
      filas.push({ x: p.x, y: p.y, z: p.z, ref: "cg", psi: ps, gam: Math.asin(clamp(tg.y, -1, 1)), v, rod: 0, vuela: true, a: {} });
    }
    const w = (i) => (psi[Math.min(N - 1, i + 1)] - psi[Math.max(0, i - 1)]) / ((Math.min(N - 1, i + 1) - Math.max(0, i - 1)) * dt || 1);
    const lead = Math.round((o.anticipo === undefined ? 0.7 : o.anticipo) / dt), ven = Math.round(0.45 / dt), am = (o.alabeoMax || cfg.alabeoMax) * G;
    for (let i = 0; i < N; i++) {
      let s = 0, k = 0;
      for (let j = -ven; j <= ven; j++) { const q = clamp(i + lead + j, 0, N - 1); s += w(q); k++; }
      const phi = clamp(-Math.atan((v * s) / k / 9.81), -am, am), f = filas[i];
      f.phi = phi; f.cab = f.gam; f.n = 1 / Math.cos(phi); f.alfa = (cfg.aoa * G) * f.n;
    }
    return { tabla: A.tramoTabla(o.t0 || 0, dt, filas), largo: L };
  };

  // Despegue sobre una recta: carrera, rotación sobre el tren principal, despegue y ascenso.
  A.tablaDespegue = function (cfg, o) {
    const dt = 1 / 30, a = o.aceleracion || cfg.despegue.a, vR = o.vRotacion || cfg.despegue.vR;
    const th = (o.cabeceo === undefined ? cfg.despegue.cab : o.cabeceo) * G, gc = (o.ascenso === undefined ? cfg.despegue.asc : o.ascenso) * G;
    const dRot = o.rotacion || cfg.despegue.rot, tR = vR / a, tL = tR + dRot * 0.85, dur = tL + (o.duracion || 40);
    const psi = (o.rumbo || 0) * G, d = new THREE.Vector3(Math.sin(psi), 0, Math.cos(psi)), P0 = new THREE.Vector3(o.desde[0], 0, o.desde[1]);
    const vMax = vR * 1.45, filas = [], tS = o.subirTren === undefined ? cfg.despegue.tren : o.subirTren;
    let s = 0, h = 0, v = 0, rod = 0, gam = 0, sL = 0, vL = 0;
    const cs = cfg.cabSuelo;
    for (let tau = 0; tau <= dur + 1e-6; tau += dt) {
      v = Math.min(vMax, a * tau);
      let cab;
      if (tau < tR) cab = cs * (1 - suave(tR * 0.35, tR * 0.85, tau));
      else cab = th * suave(tR, tR + dRot, tau);
      if (tau >= tL) { gam = gc * suave(tL, tL + 5, tau); h += v * Math.sin(gam) * dt; }
      s += v * Math.cos(gam) * dt;
      if (tau < tL) { rod = s; sL = s; vL = v; } else rod = sL + vL * 1.6 * (1 - Math.exp(-(tau - tL) / 1.6));
      const cabF = tau < tL ? cab : lerp(cab, gam + 4 * G, suave(tL + 1, tL + 9, tau));
      const p = P0.clone().addScaledVector(d, s);
      const tren = 1 - suave(tL + tS, tL + tS + cfg.despegue.dTren, tau);
      const flaps = (o.flaps === undefined ? cfg.despegue.flaps : o.flaps) * (1 - suave(tL + 18, tL + 30, tau));
      filas.push({ x: p.x, y: h, z: p.z, ref: "apoyo", psi, gam, cab: Math.max(cabF, tau < tR ? cab : gam), phi: 0, alfa: 0, v, rod, vuela: tau >= tL, n: 1,
        a: { tren, flaps, slats: flaps > 0 ? 1 : 0, spoilers: 0, reversas: 0, aterrizaje: 1 - suave(tL + 20, tL + 22, tau), pc: cfg.despegue.pc ? 1 - suave(tL + 12, tL + 16, tau) : 0, motores: 1 } });
    }
    return { tabla: A.tramoTabla(o.t0 || 0, dt, filas), tRotacion: (o.t0 || 0) + tR, tDespegue: (o.t0 || 0) + tL, t1: (o.t0 || 0) + tL + tS + cfg.despegue.dTren };
  };

  // Aterrizaje: senda, enderezada, toque en `en` a tToque, bajada del morro, spoilers, reversas y frenado.
  A.tablaAterrizaje = function (cfg, o) {
    const dt = 1 / 30, v0 = o.velocidad || cfg.aterrizaje.v, sen = (o.senda || 3) * G, antes = o.antes || 25, tf = cfg.aterrizaje.tf;
    const fr = o.frenado || cfg.aterrizaje.fr, vRod = o.rodaje === undefined ? 10 : o.rodaje, tTd = o.tToque;
    const psi = (o.rumbo || 0) * G, d = new THREE.Vector3(Math.sin(psi), 0, Math.cos(psi)), P = new THREE.Vector3(o.en[0], 0, o.en[1]);
    const gamA = (tau) => -(lerp(0.4 * G, sen, suave(0, tf, -tau)));
    // antes del toque: integrar hacia atrás
    const pre = [];
    let s = 0, h = 0;
    for (let tau = 0; tau >= -antes - 1e-6; tau -= dt) {
      const gm = gamA(tau), v = v0 * (1 - 0.05 * (1 - suave(0, tf, -tau)));
      pre.push({ tau, s, h, gm, v });
      s -= v * Math.cos(gm) * dt; h -= v * Math.sin(gm) * dt;
    }
    pre.reverse();
    const cabT = cfg.aterrizaje.cab * G, aoa = cfg.aoa * G, tB = cfg.aterrizaje.tren;
    const filas = [];
    const auto = (tau, v) => ({ tren: suave(-tB - 7, -tB, tau), flaps: 1, slats: 1, spoilers: suave(0.35, 0.9, tau), reversas: v > 30 ? suave(1.0, 2.2, tau) : suave(22, 30, v) * suave(1, 2.2, tau),
      aterrizaje: 1, pc: 0, motores: 1 });
    for (const q of pre) {
      const p = P.clone().addScaledVector(d, q.s);
      const cab = lerp(q.gm + aoa, cabT, suave(-tf, 0, q.tau)) ;
      filas.push({ x: p.x, y: q.h, z: p.z, ref: "apoyo", psi, gam: q.gm, cab: cfg.cabSuelo > 0 ? lerp(cab, cfg.cabSuelo, suave(-tf, 0, q.tau)) : cab, phi: 0, alfa: 0, v: q.v, rod: 0, vuela: true, n: 1, a: auto(q.tau, q.v) });
    }
    // después del toque
    let v = pre[pre.length - 1].v, sp = 0, quieto = 0;
    const cab0 = filas[filas.length - 1].cab;
    for (let tau = dt; ; tau += dt) {
      if (tau > 1.0) v = Math.max(vRod, v - fr * dt);
      sp += v * dt;
      const p = P.clone().addScaledVector(d, sp);
      const cab = cfg.cabSuelo > 0 ? cfg.cabSuelo : cab0 * (1 - suave(0.6, 3.6, tau));
      filas.push({ x: p.x, y: 0, z: p.z, ref: "apoyo", psi, gam: 0, cab, phi: 0, alfa: 0, v, rod: sp, vuela: false, n: 1, a: auto(tau, v) });
      if (v <= vRod) quieto += dt;
      if (quieto > (o.despues || 3) || tau > 120) break;
    }
    const t0 = tTd + pre[0].tau;
    return { tabla: A.tramoTabla(t0, dt, filas), t0, tToque: tTd, t1: t0 + dt * (filas.length - 1) };
  };

  // Mandos automáticos desde las derivadas de la actitud
  A.mandos = function (ctl, t) {
    const h = 1 / 30, f0 = ctl.fila(t - h), f1 = ctl.fila(t + h), f = ctl.fila(t);
    if (!f || !f0 || !f1) return null;
    const p = (f1.phi - f0.phi) / (2 * h), q = (f1.gam - f0.gam) / (2 * h);
    const f00 = ctl.fila(t - 2 * h), f11 = ctl.fila(t + 2 * h), pd = ((f11.phi - f1.phi) - (f0.phi - f00.phi)) / (2 * h * h * 2);
    return { alerones: clamp((p + pd * 0.12) / G * 0.22, -22, 22), elevadores: clamp(q / G * 0.9 + ((f.n || 1) - 1) * 1.5, -18, 22), f, n: f.n || 1 };
  };
})();

VMBiblioteca.definir("avion_comercial", /*META*/{
  "id": "avion_comercial",
  "nombre": "Avión comercial",
  "categoria": "vehiculos",
  "etiquetas": ["avion", "avión", "aeronave", "aerolinea", "pasajeros", "jet", "turbohelice", "carguero", "jet privado", "aeropuerto", "vuelo", "despegue", "aterrizaje", "viaje", "aviacion"],
  "descripcion": "Avión de pasajeros genérico a escala real (regional turbohélice o a reacción, pasillo único, fuselaje ancho, dos pisos, carguero, jet privado) con librea inventada, tren, superficies de mando, motores que giran, luces, estela y ayudas de vuelo (recorrer, despegar, aterrizar).",
  "dimensiones": {"largo": 37.6, "envergadura": 35.8, "alto": 11.8, "nota": "pasillo_unico; regional 27,2 × 27,1 × 7,7; regional_jet 31,7 × 26 × 9,7; fuselaje_ancho 65 × 62 × 17,4; jumbo (dos pisos con joroba) 73 × 68,4 × 19,4; carguero 63,7 × 64,8 × 18,6; privado 21 × 21 × 6,2 (largo × envergadura × alto, m)"},
  "apoyo": "suelo bajo el tren principal con el tren abajo; morro +z; izquierda del avión +x; centro de masa en api.medidas.cg",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "pasillo_unico", "tipo": "texto", "opciones": ["regional", "regional_jet", "pasillo_unico", "fuselaje_ancho", "jumbo", "carguero", "privado"]},
    "estiloLibrea": {"defecto": "franja", "tipo": "texto", "opciones": ["franja", "vientre", "cola", "lisa"]},
    "colorBase": {"defecto": "claro", "tipo": "color"},
    "colorFranja": {"defecto": "primario", "tipo": "color"},
    "colorCola": {"defecto": "primario", "tipo": "color"},
    "colorVientre": {"defecto": null, "tipo": "color"},
    "colorAla": {"defecto": null, "tipo": "color"},
    "colorMotor": {"defecto": null, "tipo": "color"},
    "colorAcento": {"defecto": "acento", "tipo": "color"},
    "tren": {"defecto": 1, "tipo": "numero 0-1"},
    "luces": {"defecto": 1, "tipo": "numero 0-1"},
    "aterrizaje": {"defecto": 0, "tipo": "numero 0-1"},
    "ventanas": {"defecto": 0, "tipo": "numero 0-1"},
    "motores": {"defecto": 1, "tipo": "numero 0-1"},
    "estela": {"defecto": 0, "tipo": "numero 0-1"},
    "vortices": {"defecto": 0, "tipo": "numero 0-1"},
    "largoEstela": {"defecto": 8, "tipo": "numero"},
    "velocidad": {"defecto": 230, "tipo": "numero"},
    "focos": {"defecto": false, "tipo": "booleano"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "sombra": {"defecto": 0.5, "tipo": "numero"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["regional", "regional_jet", "pasillo_unico", "fuselaje_ancho", "jumbo", "carguero", "privado"],
  "presets": {
    "regional": {"variante": "regional", "estiloLibrea": "cola", "colorCola": "secundario"},
    "pasillo_unico": {"variante": "pasillo_unico", "estiloLibrea": "franja"},
    "fuselaje_ancho": {"variante": "fuselaje_ancho", "estiloLibrea": "vientre", "colorFranja": "primario"},
    "jumbo": {"variante": "jumbo", "estiloLibrea": "cola", "colorCola": "#1f3a6e", "colorAcento": "#e2b44a"},
    "carguero": {"variante": "carguero", "estiloLibrea": "lisa", "colorCola": "secundario", "colorVientre": "neutro"},
    "privado": {"variante": "privado", "estiloLibrea": "franja", "colorFranja": "oscuro", "colorCola": "claro"}
  },
  "animaciones": ["tren", "flaps", "slats", "alerones", "elevadores", "timon", "spoilers", "reversas", "motores", "giro", "luces", "aterrizaje", "ventanas", "estela", "vortices", "cabeceo", "alabeo", "recorrer", "volar", "despegar", "aterrizar", "seguir"],
  "muestras": [
    {"titulo": "pasillo único", "opciones": {"preset": "pasillo_unico"}, "vista": {"az": 38, "el": 12}},
    {"titulo": "regional turbohélice", "opciones": {"preset": "regional"}, "vista": {"az": -35, "el": 14}},
    {"titulo": "regional a reacción · flaps", "opciones": {"variante": "regional_jet", "colorCola": "#2d8a62", "colorFranja": "#2d8a62"}, "llamar": ["pose", {"flaps": 1, "slats": 1, "spoilers": 1}], "vista": {"az": 150, "el": 24}},
    {"titulo": "fuselaje ancho", "opciones": {"preset": "fuselaje_ancho"}, "vista": {"az": 60, "el": 10}},
    {"titulo": "dos pisos · noche de cabina", "opciones": {"preset": "jumbo", "ventanas": 1, "aterrizaje": 1}, "vista": {"az": 25, "el": 8}},
    {"titulo": "carguero · tren arriba", "opciones": {"preset": "carguero"}, "llamar": ["pose", {"tren": 0, "cabeceo": 4, "alabeo": -18, "aire": 6}], "vista": {"az": 120, "el": 6}},
    {"titulo": "jet privado", "opciones": {"preset": "privado"}, "vista": {"az": 35, "el": 16}},
    {"titulo": "pasillo único · reversas", "opciones": {"variante": "pasillo_unico", "estiloLibrea": "vientre", "colorFranja": "secundario", "colorCola": "secundario"}, "llamar": ["pose", {"reversas": 1, "spoilers": 1, "flaps": 1}], "vista": {"az": 200, "el": 14}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, A = window.VMAviacion, { clamp, suave, lerp, G } = A.util;
  const alto = op.detalle !== "bajo", seg = (n) => K.segmentos(alto ? n : Math.max(6, Math.round(n * 0.4)));

  // ---------------------------------------------------------------- variantes (marco del fuselaje: morro en +L/2, eje y = 0)
  const base = (L, B, H, rx, ry, x) => {
    const s = B / 2;
    return Object.assign({ L, B, H, rx, ry, Ln: 2.75 * ry, Lt: 5.6 * ry, narizBaja: -0.33, colaSube: 0.5, colaPunta: 0.09, nariz: { Ln: 2.5, Lb: 1.3, Lx: 2.0, y: -0.32 }, joroba: null,
      ala: { pos: "baja", z: L / 2 - 0.37 * L, cR: 0.2 * L, xQ: 0.36 * s, cQ: 0.12 * L, cP: 0.085 * s, x1: s * 0.97, flecha: 27, diedro: 5.5, t: 0.14, tP: 0.1, punta: "sharklet", hW: 0.07 * s },
      est: { b: 0.35 * s, c: 0.096 * L, cP: 0.035 * L, flecha: 32, diedro: 6, z: -L / 2 + 0.16 * L, y: 0.17 * ry, enT: false },
      der: { c: 0.16 * L, cP: 0.053 * L, flecha: 38, z: -L / 2 + 0.22 * L },
      tren: { zN: L / 2 - 0.165 * L, track: 0.106 * B, rP: 0.57, rN: 0.38, ruedasP: 2, ruedasN: 2 },
      motores: [], vent: { paso: 0.53, filas: 1 }, ventanaAlto: 0.33, ventanaAncho: 0.23 }, x);
  };
  const VAR = {
    pasillo_unico: base(37.6, 35.8, 11.8, 1.98, 2.05, { hEje: 3.05, motores: [{ x: 5.75, r: 1.05, len: 4.4, tipo: "fan" }],
      puertas: [13.9, -15.2], salidas: [2.6, 1.85], servicio: [13.6, -15.2], cabina: [13.2, -14.6], carga: [9.5, -7.5] }),
    regional_jet: base(31.7, 26, 9.73, 1.5, 1.6, { hEje: 2.5, motores: [{ x: 4.6, r: 0.82, len: 3.5, tipo: "fan" }], ala: null, nariz: { Ln: 2.35, Lb: 1.2, Lx: 1.9, y: -0.3 },
      puertas: [11.6, -12.6], salidas: [1.4], servicio: [11.4, -12.6], cabina: [10.9, -12.2], carga: [7.5, -6] }),
    fuselaje_ancho: base(65, 62, 17.4, 2.98, 3.05, { hEje: 4.4, motores: [{ x: 9.6, r: 1.75, len: 7.4, tipo: "fan" }], ala: null,
      puertas: [26.4, 14, -2.5, -24.5], salidas: [], servicio: [26.4, 14, -2.5, -24.5], cabina: [25.6, -25.6], carga: [17, -12], tipoTren: 6, nariz: { Ln: 2.15, Lb: 1.15, Lx: 1.75, y: -0.24 }, galones: true }),
    jumbo: base(73, 68.4, 19.4, 3.25, 3.35, { hEje: 5.05, motores: [{ x: 12.2, r: 1.42, len: 6.6, tipo: "fan" }, { x: 21.2, r: 1.42, len: 6.6, tipo: "fan" }], ala: null,
      puertas: [29.6, 19, 5, -9, -27.5], salidas: [], servicio: [29.6, -27.5], cabina: [29, -28.5], carga: [21, -14], tipoTren: 6, dosPisos: true,
      nariz: { Ln: 2.9, Lb: 1.25, Lx: 2.05, y: -0.42 }, joroba: { h: 0.52, fin: 0.38, trans: 0.09 }, cab: { yb: 0.8, h: 0.34, d0: 1.05 } }),
    carguero: base(63.7, 64.8, 18.6, 2.98, 3.05, { hEje: 4.5, motores: [{ x: 9.9, r: 1.8, len: 7.4, tipo: "fan" }], ala: null,
      puertas: [26], salidas: [], servicio: [], cabina: null, carga: [16, -12], tipoTren: 6, cargaPrincipal: 15, nariz: { Ln: 2.3, Lb: 1.2, Lx: 1.85, y: -0.28 }, colaHoja: true }),
    regional: base(27.2, 27.05, 7.65, 1.38, 1.45, { hEje: 2.15, motores: [{ x: 4.1, r: 0.56, len: 6.4, tipo: "helice", rh: 1.96, palas: 6 }], ala: null, nariz: { Ln: 2.1, Lb: 1.05, Lx: 1.75, y: -0.3 }, cab: { yb: 0.06, h: 0.5, d0: 0.42 },
      puertas: [-10.3], salidas: [], servicio: [10.3], cabina: [9.2, -9.8], carga: [10.3], vent: { paso: 0.76, filas: 1 } }),
    privado: base(21, 21, 6.2, 1.2, 1.28, { hEje: 1.85, motores: [{ x: 2.15, r: 0.6, len: 3.1, tipo: "trasero", z: -5.6 }], ala: null, nariz: { Ln: 2.7, Lb: 1.45, Lx: 2.3, y: -0.26 }, cab: { yb: 0.04, h: 0.5, d0: 0.55 },
      puertas: [7.3], salidas: [], servicio: [], cabina: [6.2, -3.2], carga: [], vent: { paso: 0.98, filas: 1 }, ventanaAlto: 0.42, ventanaAncho: 0.34 }),
  };
  // ajustes de planta por variante
  const AJ = {
    regional_jet: (P) => { P.ala = Object.assign({}, VAR.pasillo_unico.ala, { z: P.L / 2 - 0.39 * P.L, cR: 0.17 * P.L, xQ: 0.3 * 13, cQ: 0.1 * P.L, cP: 1.3, x1: 12.4, flecha: 26, diedro: 5, punta: "winglet", hW: 1.6 });
      P.est = Object.assign({}, P.est, { b: 4.9, c: 2.9, cP: 1.1 }); P.tren.track = 2.6; P.tren.rP = 0.48; P.tren.rN = 0.32; },
    fuselaje_ancho: (P) => { P.ala = Object.assign({}, VAR.pasillo_unico.ala, { z: P.L / 2 - 0.36 * P.L, cR: 0.2 * P.L, xQ: 10.2, cQ: 0.11 * P.L, cP: 2.4, x1: 29.6, flecha: 33, diedro: 6, punta: "curva", hW: 1.8, t: 0.15 });
      P.est.b = 10.2; P.tren.track = 5.6; P.tren.rP = 0.66; P.tren.rN = 0.5; P.tren.ruedasP = 6; },
    carguero: (P) => { AJ.fuselaje_ancho(P); P.ala.x1 = 30.6; P.ala.punta = "rake"; P.ala.flecha = 31; P.ala.diedro = 5; },
    jumbo: (P) => { P.ala = Object.assign({}, VAR.pasillo_unico.ala, { z: P.L / 2 - 0.38 * P.L, cR: 0.2 * P.L, xQ: 10.5, cQ: 0.12 * P.L, cP: 3.0, x1: 32.5, flecha: 38, diedro: 7, punta: "curva", hW: 1.8, t: 0.14 });
      P.est = Object.assign({}, P.est, { b: 11, c: 7.8, cP: 2.6, flecha: 36, z: -P.L / 2 + 0.13 * P.L, y: 0.15 * P.ry }); P.der = Object.assign({}, P.der, { c: 11.5, cP: 4.0, flecha: 45 });
      P.tren.track = 5.5; P.tren.rP = 0.62; P.tren.rN = 0.6; P.tren.ruedasP = 4; P.Lt = 5.0 * P.ry; P.colaSube = 0.45; },
    regional: (P) => { P.ala = { pos: "alta", z: P.L / 2 - 0.4 * P.L, cR: 2.75, xQ: 5.2, cQ: 2.55, cP: 1.35, x1: 13.5, flecha: 3, diedro: 0, t: 0.18, tP: 0.13, punta: "recta", hW: 0 };
      P.est = { b: 3.9, c: 2.4, cP: 1.3, flecha: 18, diedro: 0, z: 0, y: 0, enT: true }; P.der = { c: 4.2, cP: 2.2, flecha: 38, z: -P.L / 2 + 0.23 * P.L };
      P.tren = { zN: P.L / 2 - 0.12 * P.L, track: 2.05, rP: 0.44, rN: 0.3, ruedasP: 2, ruedasN: 2, vainas: true }; P.Ln = 2.4 * P.ry; P.Lt = 5.2 * P.ry; P.colaSube = 0.6; },
    privado: (P) => { P.ala = Object.assign({}, VAR.pasillo_unico.ala, { z: P.L / 2 - 0.48 * P.L, cR: 4.0, xQ: 2.2, cQ: 3.1, cP: 1.0, x1: 9.9, flecha: 30, diedro: 3, punta: "winglet", hW: 1.3, t: 0.13 });
      P.est = { b: 3.6, c: 2.1, cP: 1.0, flecha: 33, diedro: 0, z: 0, y: 0, enT: true }; P.der = { c: 3.8, cP: 1.9, flecha: 45, z: -P.L / 2 + 0.26 * P.L };
      P.tren = { zN: P.L / 2 - 0.13 * P.L, track: 1.85, rP: 0.36, rN: 0.26, ruedasP: 2, ruedasN: 2 }; P.Ln = 2.6 * P.ry; P.Lt = 5.3 * P.ry; P.narizBaja = -0.3; },
  };
  const variante = VAR[op.variante] ? op.variante : "pasillo_unico";
  if (!VAR[op.variante]) console.warn(`[avion_comercial] variante «${op.variante}» desconocida; se usa pasillo_unico`);
  const P = JSON.parse(JSON.stringify(VAR[variante]));
  if (AJ[variante]) AJ[variante](P);
  const L = P.L, rx = P.rx, ry = P.ry, zN = L / 2, zT = -L / 2;

  // ---------------------------------------------------------------- colores y materiales
  const cBase = K.color(op.colorBase), cFranja = K.color(op.colorFranja), cCola = K.color(op.colorCola);
  const cVientre = op.colorVientre ? K.color(op.colorVientre) : cBase.clone();
  const cAla = op.colorAla ? K.color(op.colorAla) : K.mezcla("claro", "neutro", 0.42);
  const cMotor = op.colorMotor ? K.color(op.colorMotor) : op.estiloLibrea === "lisa" ? cBase.clone() : op.estiloLibrea === "cola" || op.estiloLibrea === "vientre" ? cCola.clone() : cBase.clone();
  const cAcento = K.color(op.colorAcento);
  const mAla = K.mat("pintura", cAla, { clearcoat: 0.4, roughness: 0.42 });
  const mMotor = K.mat("pintura", cMotor, { side: THREE.DoubleSide });
  const mMetal = K.mat("metal", "metal"), mCromo = K.mat("cromo", "metal"), mGoma = K.mat("goma", "#16171a");
  const mLlanta = K.mat("metal", "#b9bec6"), mOsc = K.mat("mate", "#0d0e10"), mFan = K.mat("metal", "#8a9099", { roughness: 0.35 });
  const mInterior = K.mat("pintura", K.mezcla("claro", "neutro", 0.2), { side: THREE.DoubleSide });
  const mPuerta = K.mat("pintura", cVientre);

  // ---------------------------------------------------------------- fuselaje
  // Perfil del fuselaje: morro con dos cuartos de elipse distintos (techo largo con la pendiente del parabrisas,
  // vientre corto), planta ojival, joroba opcional (dos pisos) y cono de cola con el vientre que sube.
  const NZ = P.nariz, JO = P.joroba;
  const techoBase = (d) => (JO ? ry + JO.h * ry * (1 - suave(JO.fin * L - JO.trans * L, JO.fin * L, d)) : ry);
  const perfil = (z) => {
    const d = zN - z, e = z - zT;
    let rxv = rx, top = techoBase(d), bot = -ry;
    const yT = NZ.y * ry;
    if (d < NZ.Lb * ry) { const f = d / (NZ.Lb * ry); bot = yT - (yT + ry) * Math.sqrt(Math.max(0, 1 - (1 - f) * (1 - f))); }
    const LnT = NZ.Ln * ry * (JO ? 1.15 : 1);
    if (d < LnT) { const f = d / LnT; top = yT + (techoBase(LnT) - yT) * Math.pow(Math.max(0, 1 - Math.pow(1 - f, 2.3)), 0.62); }
    if (d < NZ.Lx * ry) { const f = d / (NZ.Lx * ry); rxv = rx * Math.pow(Math.max(0, 1 - Math.pow(1 - f, 2.2)), 0.6); }
    if (e < P.Lt) {
      const f = clamp(e / P.Lt, 0, 1), sm = f * f * (3 - 2 * f), pt = P.colaPunta;
      rxv = Math.min(rxv, rx * ((P.colaHoja ? 0.05 : pt) + (1 - (P.colaHoja ? 0.05 : pt)) * Math.pow(f, 0.7)));
      const yTip = P.colaSube * ry, ph = P.colaHoja ? 0.2 : pt;
      top = Math.min(top, lerp(yTip + ph * ry, ry, Math.pow(sm, 0.5))); bot = lerp(yTip - ph * ry, -ry, Math.pow(f, 0.85));
    }
    return { rx: Math.max(1e-3, rxv), ry: Math.max(1e-3, (top - bot) / 2), yc: (top + bot) / 2, e: 2 };
  };
  const zs = [];
  const nz = alto ? 140 : 46;
  for (let i = 0; i <= nz; i++) { const u = i / nz, w = u < 0.5 ? 0.5 * Math.pow(2 * u, 1.6) : 1 - 0.5 * Math.pow(2 - 2 * u, 1.6); zs.push(zN - w * L); }
  zs[0] = zN - 0.002;
  const gFus = A.tubo(perfil, zs, { lados: seg(48) });
  const yEn = (z, y, lado) => { const p = perfil(z); return clamp((y - p.yc) / p.ry, -1, 1); };
  // dos pisos: sección ovalada más alta
  // ---------------------------------------------------------------- librea (textura del fuselaje)
  const TW = alto ? (L > 30 ? 4096 : 2048) : 1024, TH = alto ? 1024 : 256;
  const uDe = (z) => ((z - zT) / L) * TW;
  // fila del lienzo: la textura se voltea (flipY), así que v = 0 queda abajo; v = θ/2π en el costado +x (izquierda)
  const vDe = (z, y, lado) => { const th = Math.acos(yEn(z, y)); return (1 - (lado > 0 ? th / (2 * Math.PI) : 1 - th / (2 * Math.PI))) * TH; };
  const hex = (c) => "#" + c.getHexString();
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const pxM = TW / L;                         // px por metro a lo largo
  const cabZ = P.cabina, yVent = 0.12 * ry, yVent2 = (P.joroba ? 1.0 + P.joroba.h * 0.42 : 0.55) * ry;
  const ventanasZ = [];
  if (cabZ) for (let z = cabZ[0]; z > cabZ[1]; z -= P.vent.paso) {
    if (P.puertas.concat(P.servicio).some((zp) => Math.abs(z - zp) < 0.85)) continue;
    if (P.salidas.some((zp) => Math.abs(z - zp) < 0.45)) continue;
    ventanasZ.push(z);
  }
  const ventanaRect = (c, z, y, lado, w, h, r) => {
    const x0 = uDe(z) - (w * pxM) / 2, v0 = vDe(z, y + h / 2, lado), v1 = vDe(z, y - h / 2, lado);
    rr(c, x0, Math.min(v0, v1), w * pxM, Math.abs(v1 - v0), r * pxM);
  };
  const dibujar = (c, w, h, emis) => {
    c.fillStyle = emis ? "#000" : hex(cBase); c.fillRect(0, 0, w, h);
    if (!emis) {
      // vientre
      if (!cVientre.equals(cBase) || op.estiloLibrea === "vientre") {
        const col = op.estiloLibrea === "vientre" ? cFranja : cVientre;
        const vb = (yb) => vDe(0, yb, 1);
        const y0 = op.estiloLibrea === "vientre" ? -0.22 * ry : -0.38 * ry;
        c.fillStyle = hex(col);
        c.beginPath();
        for (const lado of [1, -1]) {
          c.moveTo(0, h / 2);
          // franja que sube hacia la cola (barrido)
          const pts = [];
          for (let k = 0; k <= 60; k++) {
            const z = zT + (k / 60) * L, sube = op.estiloLibrea === "vientre" ? suave(zT + 0.3 * L, zT + 0.02 * L, z) : 0;
            const y = lerp(y0, 0.9 * ry, sube);
            pts.push([uDe(z), vDe(z, y, lado)]);
          }
          c.moveTo(pts[0][0], h / 2);
          for (const p of pts) c.lineTo(p[0], p[1]);
          c.lineTo(w, h / 2); c.closePath();
        }
        c.fill();
      }
      // franja lateral
      if (op.estiloLibrea === "franja" || op.estiloLibrea === "vientre") {
        for (const lado of [1, -1]) {
          const banda = (yA, grosor, col) => {
            c.fillStyle = hex(col); c.beginPath();
            const arriba = [], abajo = [];
            for (let k = 0; k <= 80; k++) {
              const z = zT + 0.015 * L + (k / 80) * (L * 0.86);
              const sube = op.estiloLibrea === "franja" ? suave(zT + 0.24 * L, zT + 0.03 * L, z) : 0;
              const yy = lerp(yA, 0.85 * ry, sube), gg = grosor * (1 + 1.6 * sube);
              arriba.push([uDe(z), vDe(z, yy + gg / 2, lado)]); abajo.push([uDe(z), vDe(z, yy - gg / 2, lado)]);
            }
            c.moveTo(arriba[0][0], arriba[0][1]); for (const p of arriba) c.lineTo(p[0], p[1]);
            for (let k = abajo.length - 1; k >= 0; k--) c.lineTo(abajo[k][0], abajo[k][1]);
            c.closePath(); c.fill();
          };
          if (op.estiloLibrea === "franja") { banda(yVent - 0.33 * ry, 0.16 * ry, cFranja); banda(yVent - 0.5 * ry, 0.05 * ry, cCola); }
          else banda(-0.14 * ry, 0.04 * ry, cAcento);
        }
      }
    }
    // ventanas
    const vw = P.ventanaAncho, vh = P.ventanaAlto;
    const colV = emis ? "#ffe8c0" : "#1a1f27";
    for (const lado of [1, -1]) {
      for (const z of ventanasZ) {
        c.fillStyle = colV; ventanaRect(c, z, yVent, lado, vw, vh, vw * 0.45); c.fill();
        if (P.dosPisos && (!P.joroba || zN - z < P.joroba.fin * L - P.joroba.trans * L - 1)) { ventanaRect(c, z, yVent2, lado, vw, vh, vw * 0.45); c.fill(); }
      }
      if (emis) continue;
      // puertas: contorno
      c.strokeStyle = "rgba(20,22,26,0.75)"; c.lineWidth = Math.max(1.5, pxM * 0.028);
      const puerta = (z, y, wP, hP) => { ventanaRect(c, z, y, lado, wP, hP, 0.16); c.stroke(); };
      const ventP = (z, y) => { c.fillStyle = "#1a1f27"; ventanaRect(c, z, y, lado, 0.2, 0.28, 0.09); c.fill(); };
      for (const z of lado > 0 ? P.puertas : P.servicio) { puerta(z, -0.2 * ry + 0.95, 0.86, 1.9); ventP(z, yVent); if (P.dosPisos && P.joroba && zN - z < P.joroba.fin * L - 2) { puerta(z, yVent2 + 0.4, 0.86, 1.85); ventP(z, yVent2); } }
      for (const z of P.salidas) { puerta(z, yVent - 0.15, 0.52, 0.98); ventP(z, yVent); }
      if (lado < 0) for (const z of P.carga) puerta(z, -0.62 * ry, 1.7, 1.6);
      if (P.cargaPrincipal && lado > 0) { puerta(P.cargaPrincipal, 0.12 * ry, 3.6, 2.6); c.lineWidth *= 0.6; for (let k = 1; k < 4; k++) { c.beginPath(); const x = uDe(P.cargaPrincipal - 1.8 + k * 0.9); c.moveTo(x, vDe(P.cargaPrincipal, 0.12 * ry + 1.25, 1)); c.lineTo(x, vDe(P.cargaPrincipal, 0.12 * ry - 1.25, 1)); c.stroke(); } }
    }
    pintarCabina(c, w, h, emis);
  };
  // Parabrisas: se pinta texel a texel. Cada texel se lleva a su punto 3D del morro (z por columna, θ por fila) y se
  // prueba contra los paños, definidos en vista lateral (d = distancia al morro, y = altura) e iguales a ambos lados:
  // dos frontales que envuelven el morro (separados por un parante central fino) y dos laterales que se estrechan.
  const CB = Object.assign({ yb: 0.1, h: 0.46, d0: 0.5 }, P.cab || {});
  const sC = clamp(Math.pow(2.0 / ry, 0.3), 0.62, 1.04);
  const panos = (() => {
    const R = ry, d0 = CB.d0 * R, H = CB.h * R * sC, lean = 0.2 * R * sC, gap = 0.075;
    const w1 = 0.5 * R * sC, w2 = 0.4 * R * sC, w3 = 0.3 * R * sC;
    const a = d0, b = a + w1, c2 = b + gap, d2 = c2 + w2, e = d2 + gap, f = e + w3;
    return [
      { a: Math.min(a, 0.12 * R), b, hA: H, hB: H, lean },
      { a: c2, b: d2, hA: H, hB: H * 0.94, lean },
      { a: e, b: f, hA: H * 0.9, hB: H * 0.5, lean: lean * 0.9 },
    ];
  })();
  const enPano = (d, y, x) => {
    const yb = CB.yb * ry;
    if (y < yb || Math.abs(x) < 0.03) return -1;
    const hy = y - yb;
    for (let i = 0; i < panos.length; i++) {
      const p = panos[i], k = (hy / Math.max(p.hA, p.hB));
      const da = p.a + p.lean * k, db = p.b + p.lean * k;
      if (d < da || d > db) continue;
      const hMax = lerp(p.hA, p.hB, (d - da) / (db - da));
      if (hy <= hMax) return hy / hMax;
    }
    return -1;
  };
  function pintarCabina(c, w0, h0, emis) {
    const w = c.canvas.width, h = c.canvas.height;
    const sx = w / TW, zIni = zN - (panos[2].b + panos[2].lean + 0.3) * 1.05;
    const c0 = Math.max(0, Math.floor(uDe(zIni) * sx)), cols = w - c0;
    const img = c.getImageData(c0, 0, cols, h), D = img.data;
    const vidrio = emis ? [26, 34, 52] : [16, 21, 29], cielo = emis ? [26, 34, 52] : [62, 78, 98];
    // 2 × 2 submuestras por texel: bordes suaves sin dientes
    const OFF = [0.25, 0.75];
    for (let i = 0; i < cols; i++) {
      const pfs = OFF.map((o) => { const z = zT + ((c0 + i + o) / w) * L; return { z, d: zN - z, pf: perfil(z) }; });
      if (pfs[1].d < 0) continue;
      for (let j = 0; j < h; j++) {
        let cub = 0, qm = 0;
        for (const P2 of pfs) for (const o of OFF) {
          const v = 1 - (j + o) / h, th = v * 2 * Math.PI, x = P2.pf.rx * Math.sin(th), y = P2.pf.yc + P2.pf.ry * Math.cos(th);
          const q = P2.d < 0 ? -1 : enPano(P2.d, y, x);
          if (q >= 0) { cub += 0.25; qm += q * 0.25; }
        }
        if (cub <= 0) continue;
        const k = (j * cols + i) * 4, m = (qm / cub) * 0.55;
        for (let ch = 0; ch < 3; ch++) D[k + ch] = lerp(D[k + ch], lerp(vidrio[ch], cielo[ch], m), cub);
        D[k + 3] = 255;
      }
    }
    c.putImageData(img, c0, 0);
  }
  const tex = V.textura(TW, TH, (c, w, h) => dibujar(c, w, h, false));
  const texE = alto ? V.textura(TW / 2, TH / 2, (c, w, h) => { c.scale(0.5, 0.5); dibujar(c, TW, TH, true); }) : null;
  tex.anisotropy = 8;
  const mFus = K.mat("pintura", "#ffffff", { map: tex, unico: true, emissive: texE ? "#ffffff" : "#000000", emissiveMap: texE, emissiveIntensity: 0 });

  // ---------------------------------------------------------------- grupos
  const g = new THREE.Group(); g.name = "avion_comercial";
  const actitud = new THREE.Group(); g.add(actitud);
  const cuerpo = new THREE.Group(); actitud.add(cuerpo);
  const af = new THREE.Group(); cuerpo.add(af);
  const zMain = P.tren.zMain !== undefined ? P.tren.zMain : P.ala.z - 0.64 * P.ala.cR;
  af.position.set(0, P.hEje, -zMain);
  const CGaf = new THREE.Vector3(0, 0, zMain + 0.07 * (P.tren.zN - zMain));
  const CG = CGaf.clone().add(af.position);
  actitud.position.copy(CG); cuerpo.position.copy(CG).negate();
  const fus = K.malla(gFus, mFus); af.add(fus);
  const add = (geo, m, padre, sombra) => { const x = K.malla(geo, m, sombra); (padre || af).add(x); return x; };

  // ---------------------------------------------------------------- ala
  const W = P.ala, s1 = W.x1, tD = Math.tan(W.diedro * G), tF = Math.tan(W.flecha * G);
  const yRaiz = W.pos === "alta" ? 0.86 * ry : -0.56 * ry;
  const zLE = (x) => W.z - x * tF, yAla = (x) => yRaiz + Math.max(0, x - rx * 0.6) * tD;
  const cuerda = (x) => x <= W.xQ ? lerp(W.cR, W.cQ, x / W.xQ) : lerp(W.cQ, W.cP, (x - W.xQ) / (s1 - W.xQ));
  const tEn = (x) => lerp(W.t, W.tP, clamp(x / s1, 0, 1));
  const est = (x) => ({ p: [x, yAla(x), zLE(x)], c: cuerda(x), t: tEn(x), phi: x > rx * 0.6 ? W.diedro : 0 });
  const xFl0 = rx * 0.95, xFl1 = W.xQ + (s1 - W.xQ) * 0.42, xAl0 = xFl1 + 0.3, xAl1 = s1 * 0.93, xSl0 = rx * 1.4 + (P.motores[0].tipo === "fan" ? 0 : 0);
  const cortes = [0, rx * 0.6, xFl0, W.xQ, xFl1, xAl0, xAl1, s1].filter((x, i, a) => a.indexOf(x) === i).sort((a, b) => a - b);
  const ESTA = cortes.map(est);
  const cFlap = 0.74, cSlat = 0.13, conSlats = W.pos !== "alta" && variante !== "privado";
  const nPerf = alto ? 16 : 8;
  const sup = (e, o) => A.superficie(e, Object.assign({ n: nPerf, comba: 0.018 }, o));
  const tr = (xa, xb) => A.tramoEst(ESTA, xa, xb);
  const geoAla = sup(ESTA, { c0: 0, c1: cFlap, tapas: true });
  // ala principal entera hasta cFlap (los slats se superponen como piezas delante cuando bajan: el borde fijo queda debajo)
  const piezasBS = [ // borde de salida
    { xa: 0, xb: xFl0, tipo: "fijo" }, { xa: xFl0, xb: xFl1, tipo: "flap" }, { xa: xFl1, xb: xAl0, tipo: "fijo" },
    { xa: xAl0, xb: xAl1, tipo: "aleron" }, { xa: xAl1, xb: s1, tipo: "fijo" }];
  const alas = {}, mandos = { flaps: [], alerones: [], spoilers: [], slats: [] };
  const geoCache = {};
  const geoTramo = (k, f) => geoCache[k] || (geoCache[k] = f());
  for (const [lado, s] of [["I", 1], ["D", -1]]) {
    const ga = new THREE.Group(); ga.scale.x = s; af.add(ga); alas[lado] = ga;
    add(geoAla, mAla, ga);
    for (const pz of piezasBS) {
      const e = tr(pz.xa, pz.xb);
      if (pz.tipo === "fijo") { add(geoTramo("f" + pz.xa, () => sup(e, { c0: cFlap, c1: 1 })), mAla, ga); continue; }
      const ha = A.puntoPerfil(e[0], cFlap + (pz.tipo === "flap" ? 0.02 : 0), pz.tipo === "flap" ? -1.4 : 0, 0.018);
      const hb = A.puntoPerfil(e[e.length - 1], cFlap + (pz.tipo === "flap" ? 0.02 : 0), pz.tipo === "flap" ? -1.4 : 0, 0.018);
      const bi = A.bisagra(ha, hb, new THREE.Vector3(0, 1, 0)); ga.add(bi.base);
      const geo = geoTramo("m" + pz.xa, () => bi.enLocal(sup(e, { c0: cFlap, c1: 1 })));
      add(geo, mAla, bi.piv);
      (pz.tipo === "flap" ? mandos.flaps : mandos.alerones).push({ piv: bi.piv, s });
    }
    // spoilers: paneles en el extradós delante de los flaps
    const nSp = alto ? (W.x1 > 20 ? 6 : 4) : 2, xs0 = xFl0 + 0.4, xs1 = xAl0 - 0.2;
    for (let k = 0; k < nSp; k++) {
      const xa = lerp(xs0, xs1, k / nSp) + 0.05, xb = lerp(xs0, xs1, (k + 1) / nSp) - 0.05;
      const ea = A.estacionEn(ESTA, xa), eb = A.estacionEn(ESTA, xb);
      const ha = A.puntoPerfil(ea, 0.56, 1, 0.018), hb = A.puntoPerfil(eb, 0.56, 1, 0.018);
      const bi = A.bisagra(ha, hb, new THREE.Vector3(0, 1, 0)); ga.add(bi.base);
      const ch = (ea.c + eb.c) / 2 * (cFlap - 0.56);
      const pl = K.malla(new THREE.BoxGeometry(bi.largo, 0.03, ch), mAla); pl.position.set(bi.largo / 2, -0.005, -ch / 2); bi.piv.add(pl);
      pl.visible = true; mandos.spoilers.push({ piv: bi.piv, pl });
    }
    // slats
    if (conSlats) {
      const xa = rx * 1.15, xb = s1 * 0.96, n = 3;
      for (let k = 0; k < n; k++) {
        const e = tr(lerp(xa, xb, k / n) + 0.04, lerp(xa, xb, (k + 1) / n) - 0.04);
        const ha = A.puntoPerfil(e[0], 0.2, -1.3), hb = A.puntoPerfil(e[e.length - 1], 0.2, -1.3);
        const bi = A.bisagra(ha, hb, new THREE.Vector3(0, 1, 0)); ga.add(bi.base);
        add(geoTramo("s" + k, () => bi.enLocal(sup(e.map((q) => Object.assign({}, q, { t: q.t * 1.04 })), { c0: 0, c1: cSlat }))), mAla, bi.piv);
        mandos.slats.push({ piv: bi.piv });
      }
    }
    // punta: winglet / sharklet / curva / valla
    const eT = est(s1);
    if (W.punta === "sharklet" || W.punta === "winglet") {
      const n = 5, R0 = W.hW * 0.55, eW = [];
      for (let k = 0; k <= n; k++) {
        const a = (k / n) * (W.punta === "sharklet" ? 80 : 84);
        const r = W.punta === "sharklet" ? R0 : R0 * 0.45;
        const x = s1 + r * Math.sin(a * G), y = eT.p[1] + r * (1 - Math.cos(a * G));
        eW.push({ p: [x, y, eT.p[2] - (k / n) * eT.c * 0.35], c: eT.c * lerp(1, 0.85, k / n), t: eT.t, phi: W.diedro + a });
      }
      const up = W.hW - R0;
      const last = eW[eW.length - 1];
      eW.push({ p: [last.p[0] + up * 0.17, last.p[1] + up, last.p[2] - up * 0.7], c: eT.c * 0.42, t: eT.t * 0.9, phi: last.phi + 2 });
      add(geoTramo("wl", () => sup(eW, { c0: 0, c1: 1 })), mAla, ga);
    } else if (W.punta === "curva" || W.punta === "rake") {
      const eW = [eT], sube = W.punta === "curva" ? 1 : 0.15;
      for (let k = 1; k <= 4; k++) { const u = k / 4; eW.push({ p: [s1 + u * 2.6, eT.p[1] + u * u * 1.4 * sube, eT.p[2] - u * 2.4 - u * u * 1.2], c: eT.c * lerp(1, 0.32, u), t: eT.t, phi: W.diedro + u * u * 22 * sube }); }
      add(geoTramo("wl", () => sup(eW, { c0: 0, c1: 1 })), mAla, ga);
    } else if (W.punta === "valla") {
      const ev = [{ p: [s1, eT.p[1] - 1.0, eT.p[2] + 0.2], c: eT.c * 1.05, t: 0.06, phi: 90 }, { p: [s1, eT.p[1] + 1.6, eT.p[2] - 0.9], c: eT.c * 0.55, t: 0.06, phi: 90 }];
      add(geoTramo("wl", () => A.superficie(ev, { n: nPerf })), mAla, ga);
    }
  }
  // carenado ala-fuselaje
  {
    const cz = W.z - W.cR * 0.45, fa = K.malla(new THREE.SphereGeometry(1, seg(40), seg(20)), mFus.clone ? mAla : mAla);
    fa.material = K.mat("pintura", cVientre, { clearcoat: 0.6 });
    if (W.pos === "baja") { fa.scale.set(rx * 1.02, ry * 0.6, W.cR * 0.95); fa.position.set(0, -ry * 0.52, cz); }
    else { fa.scale.set(rx * 0.86, ry * 0.42, W.cR * 0.75); fa.position.set(0, ry * 0.62, cz); fa.material = mFus.map ? K.mat("pintura", cBase) : mAla; }
    af.add(fa);
    if (P.tren.vainas) for (const s of [1, -1]) { const v = K.malla(new THREE.SphereGeometry(1, seg(28), seg(14)), K.mat("pintura", cVientre)); v.scale.set(0.55, 0.55, 2.9); v.position.set(s * (rx * 0.85), -ry * 0.68, zMain + 0.4); af.add(v); }
  }

  // ---------------------------------------------------------------- empenaje
  const E = P.est, yEst = E.enT ? null : E.y, tFE = Math.tan(E.flecha * G);
  const D = P.der, yDer0 = perfil(D.z - D.c * 0.4).yc + perfil(D.z - D.c * 0.4).ry * 0.82, hDer = P.H - P.hEje - yDer0;
  const tFD = Math.tan(D.flecha * G);
  const ESTD = [{ p: [0, yDer0 - 0.4, D.z + 0.4 * tFD], c: D.c, t: 0.12, phi: 90 }, { p: [0, yDer0 + hDer, D.z - hDer * tFD], c: D.cP, t: 0.1, phi: 90 }];
  // deriva hasta 0.7 de cuerda + timón
  const cTim = 0.68;
  const texCola = V.textura(alto ? 512 : 256, alto ? 512 : 256, (c, w, h) => {
    c.fillStyle = hex(op.estiloLibrea === "lisa" && !op.colorCola ? cBase : cCola); c.fillRect(0, 0, w, h);
    // emblema genérico: círculo con dos arcos y un rombo (u = z, v = y; la cola tiene u bajo)
    const cx = w * 0.42, cy = h * 0.5, R = w * 0.17;
    c.fillStyle = hex(cAcento); c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();
    c.fillStyle = hex(op.estiloLibrea === "lisa" && !op.colorCola ? cBase : cCola); c.beginPath(); c.arc(cx + R * 0.35, cy - R * 0.2, R * 0.72, 0, Math.PI * 2); c.fill();
    c.fillStyle = hex(cBase); c.beginPath(); c.moveTo(cx - R * 0.2, cy + R * 0.05); c.lineTo(cx + R * 0.15, cy - R * 0.45); c.lineTo(cx + R * 0.5, cy + R * 0.05); c.lineTo(cx + R * 0.15, cy + R * 0.55); c.closePath(); c.fill();
  });
  const mCola = K.mat("pintura", "#ffffff", { map: texCola, unico: true });
  const gDer = A.superficie(ESTD, { n: nPerf, c0: 0, c1: cTim, uv: "zy", uvNorm: true });
  // UV de la deriva normalizado con la caja de la deriva entera
  const uvDer = (geo) => {
    const p = geo.attributes.position, uv = geo.attributes.uv, zMin = D.z - hDer * tFD - D.cP - 0.1, zMax = D.z + 0.6, y0 = yDer0 - 0.5, y1 = yDer0 + hDer;
    for (let i = 0; i < p.count; i++) uv.setXY(i, 1 - (zMax - p.getZ(i)) / (zMax - zMin), (p.getY(i) - y0) / (y1 - y0));
    uv.needsUpdate = true; return geo;
  };
  add(uvDer(gDer), mCola);
  { // aleta dorsal: une el borde de ataque de la deriva con el lomo
    const k = L / 37.6, zLEb = D.z + 0.4 * tFD, h1 = 1.0 * k;
    const ef = [{ p: [0, yDer0 - 0.45, zLEb + 3.2 * k], c: 3.2 * k + D.c * 0.25, t: 0.07, phi: 90 }, { p: [0, yDer0 + h1, zLEb - h1 * tFD + 0.05], c: D.c * 0.5, t: 0.1, phi: 90 }];
    add(uvDer(A.superficie(ef, { n: nPerf, uv: "zy" })), mCola);
  }
  const timon = (() => {
    const ha = A.puntoPerfil(ESTD[0], cTim, 0), hb = A.puntoPerfil(ESTD[1], cTim, 0);
    const bi = A.bisagra(ha, hb, new THREE.Vector3(-1, 0, 0)); af.add(bi.base);
    const geo = uvDer(A.superficie(ESTD, { n: nPerf, c0: cTim, c1: 1 }));
    add(bi.enLocal(geo), mCola, bi.piv);
    return bi.piv;
  })();
  // estabilizador horizontal
  const yE0 = E.enT ? yDer0 + hDer - 0.15 : perfil(E.z - E.c * 0.4).yc + E.y;
  const zE0 = E.enT ? D.z - hDer * tFD + 0.35 * D.cP - E.c * 0.05 : E.z;
  const ESTE = [{ p: [0, yE0, zE0], c: E.c, t: 0.11, phi: E.diedro }, { p: [E.b, yE0 + E.b * Math.tan(E.diedro * G), zE0 - E.b * tFE], c: E.cP, t: 0.09, phi: E.diedro }];
  const cElev = 0.7, elevadores = [];
  for (const s of [1, -1]) {
    const ge = new THREE.Group(); ge.scale.x = s; af.add(ge);
    add(geoTramo("est", () => A.superficie(ESTE, { n: nPerf, c0: 0, c1: cElev })), E.enT ? mCola === null ? mAla : mAla : mAla, ge);
    const e2 = A.tramoEst(ESTE, 0.35, E.b * 0.97);
    const ha = A.puntoPerfil(e2[0], cElev, 0), hb = A.puntoPerfil(e2[e2.length - 1], cElev, 0);
    const bi = A.bisagra(ha, hb, new THREE.Vector3(0, 1, 0)); ge.add(bi.base);
    add(geoTramo("elev", () => bi.enLocal(A.superficie(e2, { n: nPerf, c0: cElev, c1: 1 }))), mAla, bi.piv);
    add(geoTramo("estF", () => A.superficie(A.tramoEst(ESTE, 0, 0.35), { n: nPerf, c0: cElev, c1: 1 })), mAla, ge);
    add(geoTramo("estP", () => A.superficie(A.tramoEst(ESTE, E.b * 0.97, E.b), { n: nPerf, c0: cElev, c1: 1 })), mAla, ge);
    elevadores.push(bi.piv);
  }
  // cono de cola: escape del APU
  { const pz = perfil(zT + 0.05); const ap = add(new THREE.CylinderGeometry(pz.rx * 0.8, pz.rx * 0.8, 0.12, seg(16)), mOsc); ap.rotation.x = Math.PI / 2; ap.position.set(0, pz.yc, zT + 0.02); }

  // ---------------------------------------------------------------- motores
  const motores = [], puntosMotor = [], fanes = [], reversores = [], escapes = [];
  const geoMot = {};
  const nacelaFan = (r, len) => {
    const k = r + ":" + len;
    if (geoMot[k]) return geoMot[k];
    const lat = (pts) => { const gg = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0] * r, p[1] * len)), seg(40)); gg.rotateX(Math.PI / 2); return gg; };
    const r2 = {
      capo: lat([[0.84, -0.27], [0.86, -0.12], [0.885, -0.035], [0.93, 0.0], [0.975, -0.012], [1.0, -0.07], [1.0, -0.3], [0.99, -0.52], [0.975, -0.58]]),
      manga: lat([[0.975, -0.58], [0.95, -0.66], [0.88, -0.76], [0.8, -0.81], [0.78, -0.79], [0.8, -0.6]]),
      cascada: lat([[0.9, -0.56], [0.9, -0.74]]),
      nucleo: lat([[0.0001, -0.6], [0.52, -0.6], [0.55, -0.72], [0.5, -0.9], [0.4, -1.0], [0.37, -1.0], [0.3, -1.05], [0.17, -1.12], [0.0001, -1.17]]),
      cono: lat([[0.0001, -0.1], [0.12, -0.15], [0.24, -0.23], [0.29, -0.28]]),
      fondo: (() => { const c = new THREE.CircleGeometry(r * 0.86, seg(32)); c.translate(0, 0, -len * 0.31); return c; })(),
      palas: null,
    };
    if (alto) {
      const pal = [], nb = 22;
      for (let i = 0; i < nb; i++) {
        const b = new THREE.BoxGeometry(r * 0.055, r * 0.58, r * 0.16);
        b.translate(0, r * 0.55, 0); b.rotateY(0);
        const m = new THREE.Matrix4().makeRotationZ((i / nb) * Math.PI * 2).multiply(new THREE.Matrix4().makeRotationY(0.62));
        pal.push({ geo: b, m });
      }
      r2.palas = K.fusionar(pal); r2.palas.computeVertexNormals();
    }
    return (geoMot[k] = r2);
  };
  for (const M of P.motores) for (const s of [1, -1]) {
    const gm = new THREE.Group(); af.add(gm);
    let pos, len = M.len, r = M.r;
    if (M.tipo === "trasero") {
      pos = new THREE.Vector3(s * (rx + M.r + 0.25), 0.45 * ry, M.z);
    } else {
      const x = M.x, eA = A.estacionEn(ESTA, x), ySub = A.puntoPerfil(eA, 0.3, -1).y;
      if (M.tipo === "helice") pos = new THREE.Vector3(s * x, ySub - r * 0.35, eA.p[2] + 2.3);
      else pos = new THREE.Vector3(s * x, ySub - r * 0.78, eA.p[2] + len * 0.58);
    }
    gm.position.copy(pos);
    const info = { grupo: gm, tipo: M.tipo, r, len, pos };
    if (M.tipo === "helice") {
      const lat = new THREE.LatheGeometry([[0.0001, 0.35], [0.3, 0.3], [0.62, 0.15], [0.85, -0.02], [1.0, -0.2], [1.0, -0.62], [0.95, -0.85], [0.6, -1.0], [0.0001, -1.0]].map((p) => new THREE.Vector2(p[0] * r, p[1] * len)), seg(32));
      lat.rotateX(Math.PI / 2); gm.add(K.malla(lat, mMotor));
      const toma = K.malla(V.caja(r * 0.7, r * 0.35, len * 0.18, { radio: r * 0.12 }).geometry, mMotor); toma.position.set(0, -r * 0.9, -len * 0.15); gm.add(toma);
      const bocaT = K.malla(new THREE.PlaneGeometry(r * 0.5, r * 0.18), mOsc, false); bocaT.position.set(0, -r * 0.9, -len * 0.06 + 0.01); gm.add(bocaT);
      const rot = new THREE.Group(); rot.position.z = len * 0.36; gm.add(rot);
      const spin = new THREE.LatheGeometry([[0.0001, 0.75], [0.25, 0.62], [0.42, 0.35], [0.5, 0]].map((p) => new THREE.Vector2(p[0] * r, p[1] * r * 1.3)), seg(24)); spin.rotateX(Math.PI / 2);
      rot.add(K.malla(spin, K.mat("pintura", cMotor)));
      const nb = M.palas || 6, rh = M.rh;
      const gp = geoTramo("pala", () => A.superficie([{ p: [r * 0.35, 0, 0.18], c: 0.36, t: 0.1, phi: 0, tw: -52 }, { p: [rh * 0.55, 0, 0.16], c: 0.3, t: 0.07, phi: 0, tw: -32 }, { p: [rh, 0, 0.06], c: 0.14, t: 0.05, phi: 0, tw: -18 }], { n: 8, comba: 0.04 }));
      const mPala = K.mat("pintura", K.mezcla("oscuro", "neutro", 0.25), { roughness: 0.55 });
      for (let i = 0; i < nb; i++) { const pg = new THREE.Group(); pg.rotation.z = (i / nb) * Math.PI * 2; pg.add(K.malla(gp, mPala)); rot.add(pg); }
      const disco = new THREE.Mesh(new THREE.CircleGeometry(rh, seg(40)), new THREE.MeshBasicMaterial({ color: K.mezcla("oscuro", "neutro", 0.3), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      rot.add(disco);
      info.rotor = rot; info.disco = disco; info.helice = true;
      puntosMotor.push(new THREE.Vector3(pos.x, pos.y, pos.z - len));
    } else {
      const gg = nacelaFan(r, len);
      gm.add(K.malla(gg.capo, mMotor));
      const manga = new THREE.Group(); gm.add(manga); manga.add(K.malla(gg.manga, mMotor));
      gm.add(K.malla(gg.cascada, mOsc));
      gm.add(K.malla(gg.nucleo, mFan));
      gm.add(K.malla(gg.fondo, mOsc, false));
      const rot = new THREE.Group(); rot.position.z = -len * 0.27; gm.add(rot);
      rot.add(K.malla(gg.cono, K.mat("metal", "#5d636c", { roughness: 0.3 })));
      if (gg.palas) { const pl = K.malla(gg.palas, mFan); rot.add(pl); }
      info.rotor = rot; info.manga = manga;
      reversores.push(manga);
      puntosMotor.push(new THREE.Vector3(pos.x, pos.y, pos.z - len * 1.1));
      // pilón
      if (M.tipo === "trasero") {
        const ep = [{ p: [s * (rx * 0.85), pos.y, pos.z - 0.2 * len + 0.5], c: len * 0.62, t: 0.16, phi: 0 }, { p: [s * (rx + 0.5 + r * 0.2), pos.y, pos.z - 0.2 * len + 0.2], c: len * 0.5, t: 0.14, phi: 0 }];
        if (s < 0) ep.reverse();
        af.add(K.malla(A.superficie(ep, { n: 8 }), mAla));
      } else {
        const eA = A.estacionEn(ESTA, M.x), yTop = A.puntoPerfil(eA, 0.25, -1).y + 0.15;
        const ep = [{ p: [s * M.x, pos.y + r * 0.82, pos.z - len * 0.15], c: len * 0.75, t: 0.2, phi: 90 }, { p: [s * M.x, yTop, eA.p[2] + 0.2], c: eA.c * 0.55 + 0.5, t: 0.16, phi: 90 }];
        af.add(K.malla(A.superficie(ep, { n: 8 }), mAla));
      }
    }
    motores.push(info);
  }
  if (P.motores[0].tipo === "trasero") { /* sin más */ }

  // ---------------------------------------------------------------- tren
  const trenes = [];
  const yFondo = (z) => { const p = perfil(z); return p.yc - p.ry; };
  const hacerPata = (x, z, r, ruedas, retrae, yTop, nariz) => {
    const largo = yTop - (-P.hEje + r);
    const pt = A.pata(K, { r, largo, ruedas, mMetal, mCromo, mGoma, mLlanta, detalle: op.detalle, tirante: nariz ? 0 : -1 });
    pt.g.position.set(x, yTop, z); af.add(pt.g);
    // compuertas: dos hojas a lo largo del hueco
    const hojas = [], w = ruedas > 2 ? r * 2.6 : r * 2.4, lg = largo + r;
    for (const k of [1, -1]) {
      const piv = new THREE.Group(), d = K.malla(V.caja(retrae === "dentro" ? lg : w / 2, 0.04, retrae === "dentro" ? w / 2 : lg, { radio: 0.015 }).geometry, mPuerta);
      if (retrae === "dentro") { piv.position.set(x - Math.sign(x) * lg / 2, yTop + 0.02, z + k * w / 2); d.position.z = -k * w / 4; }
      else { piv.position.set(x + k * w / 2, yTop + 0.02, z + lg / 2 * (retrae === "adelante" ? 1 : -1)); d.position.x = -k * w / 4; }
      piv.add(d); af.add(piv); hojas.push({ piv, k });
    }
    trenes.push({ pt, retrae, s: Math.sign(x) || 1, hojas, largo, x, z, r, ruedas });
  };
  const T = P.tren;
  hacerPata(0, T.zN, T.rN, T.ruedasN, "adelante", yFondo(T.zN) + 0.25, true);
  const yMainTop = W.pos === "baja" ? A.puntoPerfil(A.estacionEn(ESTA, T.track), 0.5, -1).y + 0.1 : yFondo(zMain) + 0.3;
  for (const s of [1, -1]) hacerPata(s * T.track, zMain, T.rP, T.ruedasP, P.tren.vainas ? "adelante" : "dentro", yMainTop, false);
  if (variante === "jumbo") for (const s of [1, -1]) hacerPata(s * 1.9, zMain - 3.2, T.rP, 6, "dentro", yFondo(zMain - 3.2) + 0.3, false);

  // ---------------------------------------------------------------- luces
  const tipI = new THREE.Vector3(s1 + 0.1, yAla(s1) + 0.05, zLE(s1) - cuerda(s1) * 0.35);
  const tam = Math.max(0.9, L / 30);
  const luzRoja = A.luz("#ff2a1a", tam * 1.4), luzVerde = A.luz("#22ff6a", tam * 1.4);
  luzRoja.position.copy(tipI); luzVerde.position.copy(tipI).setX(-tipI.x); af.add(luzRoja, luzVerde);
  const estrobos = [A.luz("#ffffff", tam * 3), A.luz("#ffffff", tam * 3), A.luz("#ffffff", tam * 2.2)];
  estrobos[0].position.copy(tipI).add(new THREE.Vector3(0.05, 0, -0.5)); estrobos[1].position.copy(estrobos[0].position).setX(-estrobos[0].position.x);
  estrobos[2].position.set(0, perfil(zT + 0.1).yc, zT - 0.05); af.add(...estrobos);
  const balizas = [A.luz("#ff3020", tam * 1.2), A.luz("#ff3020", tam * 1.2)];
  balizas[0].position.set(0, ry + 0.1, W.pos === "alta" ? W.z - W.cR * 1.6 : W.z - W.cR * 0.3); balizas[1].position.set(0, (W.pos === "baja" ? -ry * 1.0 : -ry) - 0.05, W.z + W.cR * 0.2); af.add(...balizas);
  const luzAt = [];
  for (const s of [1, -1]) { const l = A.luz("#fff4dc", tam * 2.4, { apagado: 0.05 }); const e = A.estacionEn(ESTA, rx * 1.5); l.position.set(s * rx * 1.5, e.p[1] - 0.12, e.p[2] - 0.15); af.add(l); luzAt.push(l); }
  { const l = A.luz("#fff4dc", tam * 1.6, { apagado: 0.05 }); trenes[0].pt.g.add(l); l.position.set(0, -trenes[0].largo * 0.45, 0.25); luzAt.push(l); }
  const focos = [];
  if (op.focos) for (const l of luzAt.slice(0, 2)) {
    const S = new THREE.SpotLight(0xfff1d8, 0, 600, 12 * G, 0.5, 1.2); S.position.copy(l.position); const ob = new THREE.Object3D(); ob.position.copy(l.position).add(new THREE.Vector3(0, -6, 80)); af.add(S, ob); S.target = ob; focos.push(S);
  }

  // ---------------------------------------------------------------- estelas
  const largoE = Math.max(2, op.largoEstela), nE = alto ? 42 : 24;
  const mEst = A.matEstela(K.mezcla("claro", "#ffffff", 0.6)), mVor = A.matEstela("#ffffff");
  const estelas = puntosMotor.map(() => { const m = A.estela(nE, alto ? 8 : 6, mEst); V.escena.add(m); return m; });
  const vortices = [tipI.clone(), tipI.clone().setX(-tipI.x)].map((p) => { const m = A.estela(24, 5, mVor); V.escena.add(m); return { m, p }; });

  // ---------------------------------------------------------------- sombra de contacto
  let sc = null;
  if (op.sombra) {
    sc = V.sombraContacto({ ancho: rx * 4.2, fondo: L * 0.92, opacidad: op.sombra * 0.7 });
    sc.parent.remove(sc); sc.position.set(0, 0.02, CG.z); sc.rotation.set(-Math.PI / 2, 0, 0); g.add(sc);
  }
  K.soldarCosturas(g);

  // ---------------------------------------------------------------- api
  const api = { tren: op.tren, flaps: 0, slats: 0, alerones: 0, elevadores: 0, timon: 0, spoilers: 0, reversas: 0, motores: op.motores, giro: null,
    luces: op.luces, aterrizaje: op.aterrizaje, ventanas: op.ventanas, estela: op.estela, vortices: op.vortices, cabeceo: 0, alabeo: 0, velocidad: op.velocidad };
  const cfg = { K, g, actitud, CG, cabSuelo: 0, aoa: 3, alabeoMax: variante === "privado" ? 35 : 28, vCrucero: op.velocidad, api,
    despegue: { a: variante === "privado" ? 3 : variante === "regional" ? 2.2 : 2.0, vR: variante === "privado" ? 58 : variante === "regional" ? 55 : 72, cab: variante === "regional" ? 9 : 12, asc: 7, rot: 3.2, tren: 3, dTren: variante === "jumbo" || variante === "fuselaje_ancho" || variante === "carguero" ? 10 : 8, flaps: 0.4, pc: false },
    aterrizaje: { v: variante === "privado" ? 58 : variante === "regional" ? 52 : 70, tf: 5, fr: 2.4, cab: 5.5, tren: 22 } };
  const ctl = A.vuelo(cfg);
  api.__vuelo = ctl;
  api.recorrer = (o) => { const r = A.tablaRecorrer(ctl, cfg, o); ctl.agregar(r.tabla); return { t1: r.tabla.t1, largo: r.largo }; };
  const pistaA = (o) => { if (o.pista && o.pista.cabecera) { const c = o.pista.cabecera(o.lado || 0); o.desde = o.desde || c.desde; o.en = o.en || c.toque; o.rumbo = o.rumbo === undefined ? c.rumbo : o.rumbo; } return o; };
  api.despegar = (o) => { const r = A.tablaDespegue(cfg, pistaA(Object.assign({}, o))); ctl.agregar(r.tabla); return { t1: r.t1, tRotacion: r.tRotacion, tDespegue: r.tDespegue }; };
  api.aterrizar = (o) => { const r = A.tablaAterrizaje(cfg, pistaA(Object.assign({ tToque: 0 }, o))); ctl.agregar(r.tabla); return { t0: r.t0, tToque: r.tToque, t1: r.t1 }; };
  api.volar = (ruta, u, o) => ctl.volar(ruta, u, o);
  api.seguir = (otro, off, semilla) => ctl.seguir(otro, off, semilla);
  api.marco = (t) => { const m = ctl.marco(t), f = m.f; return { pos: m.W.toArray(), rumbo: f ? f.psi / G : g.rotation.y / G, velocidad: f ? f.v : api.velocidad }; };
  api.aMundo = (p) => { g.updateMatrixWorld(true); return new THREE.Vector3().fromArray(p).applyMatrix4(cuerpo.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(CG.x, CG.y, CG.z))).toArray(); };
  api.pose = (o) => { for (const k in o) if (k === "aire") g.position.y = o.aire; else api[k] = o[k]; return api; };
  api.medidas = { largo: L, envergadura: P.B, alto: P.H, diametro: 2 * rx, cg: CG.toArray(), batalla: T.zN - zMain, trocha: 2 * T.track };
  const enPieza = (v) => v.clone().add(af.position);
  api.puntos = {
    morro: enPieza(new THREE.Vector3(0, P.narizBaja * ry, zN)).toArray(), cola: enPieza(new THREE.Vector3(0, perfil(zT).yc, zT)).toArray(),
    puertas: P.puertas.map((z) => { const y = -0.2 * ry; const pz = perfil(z), xx = pz.rx * Math.sqrt(Math.max(0, 1 - Math.pow((y - pz.yc) / pz.ry, 2))); return { pos: enPieza(new THREE.Vector3(xx, y, z)).toArray(), umbral: P.hEje + y, lado: "I" }; }),
    tren: { delantero: [0, 0, T.zN - zMain], principal: [[T.track, 0, 0], [-T.track, 0, 0]] },
    motores: motores.map((m) => enPieza(m.pos).toArray()),
    puntas: { I: enPieza(tipI).toArray(), D: enPieza(tipI.clone().setX(-tipI.x)).toArray() },
  };
  api.partes = { fuselaje: fus, alas, motores, tren: trenes.map((t) => t.pt.g), timon, elevadores, estelas };
  api.grupo = g;

  // ---------------------------------------------------------------- cada cuadro
  const Mv = new THREE.Matrix4(), tmp = new THREE.Vector3();
  const ptsE = Array.from({ length: nE }, () => new THREE.Vector3()), radE = new Float32Array(nE), alfE = new Float32Array(nE);
  const ptsV = Array.from({ length: 24 }, () => new THREE.Vector3()), radV = new Float32Array(24), alfV = new Float32Array(24);
  const marcos = [];
  const matDe = (m, out) => out.compose(m.W.clone().sub(tmp.copy(CG).applyQuaternion(m.Q)), m.Q, new THREE.Vector3(1, 1, 1));
  K.alCuadro((t) => {
    const m = ctl.aplicar(t), f = m && m.f, au = (f && f.a) || {};
    const val = (k) => (au[k] !== undefined ? au[k] : api[k]);
    if (!ctl.activo()) { actitud.rotation.set(-api.cabeceo * G, 0, api.alabeo * G, "YXZ"); }
    const md = ctl.activo() && !ctl.__sinMandos ? A.mandos(ctl, t) : null;
    // tren
    const tren = clamp(val("tren"), 0, 1), kx = suave(0.12, 0.88, tren), dP = suave(0, 0.12, tren) * (1 - suave(0.88, 1, tren));
    const rod = f ? f.rod : 0;
    for (const tr of trenes) {
      tr.pt.g.visible = kx > 0.02;
      const a = (1 - kx) * Math.PI / 2;
      if (tr.retrae === "dentro") tr.pt.g.rotation.set(0, 0, tr.s * a); else tr.pt.g.rotation.set(tr.retrae === "adelante" ? -a : a, 0, 0);
      for (const h of tr.hojas) { const ang = dP * 85 * G * h.k; if (tr.retrae === "dentro") h.piv.rotation.set(ang, 0, 0); else h.piv.rotation.set(0, 0, -ang); }
      for (const w of tr.pt.giros) w.rotation.x = rod / tr.r;
    }
    // superficies
    const fl = clamp(val("flaps"), 0, 1), sl = clamp(val("slats"), 0, 1), sp = clamp(val("spoilers"), 0, 1), rv = clamp(val("reversas"), 0, 1);
    for (const x of mandos.flaps) { x.piv.rotation.x = -fl * 32 * G; x.piv.position.z = -fl * 0.35; }
    const al = api.alerones + (md ? md.alerones : 0);
    for (const x of mandos.alerones) x.piv.rotation.x = -clamp(al * x.s, -25, 25) * G;
    for (const x of mandos.spoilers) x.piv.rotation.x = sp * 48 * G;
    for (const x of mandos.slats) x.piv.rotation.x = sl * 22 * G;
    for (const e of elevadores) e.rotation.x = clamp(api.elevadores + (md ? md.elevadores : 0), -25, 25) * G;
    timon.rotation.x = -clamp(api.timon, -30, 30) * G;
    for (const mg of reversores) mg.position.z = -rv * 0.2 * motores[0].len;
    // motores
    const mo = clamp(val("motores"), 0, 1.2);
    for (const mt of motores) {
      const vueltas = api.giro !== null && api.giro !== undefined ? api.giro : t * mo * (mt.helice ? 2.6 : 1.1);
      mt.rotor.rotation.z = -vueltas * Math.PI * 2;
      if (mt.disco) mt.disco.material.opacity = 0.22 * suave(0.2, 0.8, mo);
    }
    // luces
    const lu = clamp(api.luces, 0, 1);
    luzRoja.userData.set(lu * 0.9); luzVerde.userData.set(lu * 0.9);
    estrobos[0].userData.set(lu * A.estrobo(t, 1.2, 0) * 1.6); estrobos[1].userData.set(lu * A.estrobo(t, 1.2, 0) * 1.6); estrobos[2].userData.set(lu * A.estrobo(t, 1.2, 0.6) * 1.2);
    balizas[0].userData.set(lu * A.baliza(t, 1.05, 0) * 0.8); balizas[1].userData.set(lu * A.baliza(t, 1.05, 0.5) * 0.8);
    const at = clamp(val("aterrizaje"), 0, 1);
    for (const l of luzAt) l.userData.set(at * 1.2);
    for (const S of focos) S.intensity = at * 4000;
    if (texE) mFus.emissiveIntensity = clamp(api.ventanas, 0, 1) * 1.6 * (K.tema.brillo / 2.2);
    // sombra de contacto
    if (sc) { const hA = g.position.y; sc.material.opacity = op.sombra * (1 - suave(0.5, 8, hA)); sc.visible = sc.material.opacity > 0.01; }
    // estelas: puntos del escape en tiempos pasados
    const es = clamp(api.estela, 0, 1), vo = clamp(api.vortices, 0, 1);
    for (const m of estelas) m.visible = es > 0.001;
    for (const v of vortices) v.m.visible = vo > 0.001;
    if (es > 0.001 || vo > 0.001) {
      if (marcos.length !== nE) for (let i = 0; i < nE; i++) marcos.push(new THREE.Matrix4());
      for (let i = 0; i < nE; i++) { const tau = largoE * Math.pow(i / (nE - 1), 1.35); matDe(ctl.marco(t - tau), marcos[i]); }
      if (es > 0.001) puntosMotor.forEach((pm, k) => {
        const pl = enPieza(pm);
        for (let i = 0; i < nE; i++) {
          const u = i / (nE - 1), tau = largoE * Math.pow(u, 1.35);
          ptsE[i].copy(pl).applyMatrix4(marcos[i]);
          radE[i] = 0.35 * motores[0].r + tau * (1.1 + 0.5 * Math.sin(i * 1.7 + k)) * 0.5;
          alfE[i] = es * suave(0.04, 0.7, tau) * (1 - suave(0.5, 1, u)) * 0.8;
        }
        estelas[k].userData.actualizar(ptsE, radE, alfE);
      });
      if (vo > 0.001) vortices.forEach((v, k) => {
        const pl = enPieza(v.p);
        for (let i = 0; i < 24; i++) {
          const u = i / 23, tau = Math.min(largoE, 2.5) * u, mi = Math.min(nE - 1, Math.round(Math.pow(tau / largoE, 1 / 1.35) * (nE - 1)));
          ptsV[i].copy(pl).applyMatrix4(marcos[mi]); radV[i] = 0.12 + tau * 0.12; alfV[i] = vo * suave(0, 0.08, u) * (1 - u) * 0.55;
        }
        v.m.userData.actualizar(ptsV, radV, alfV);
      });
    }
  });
  return api;
});
