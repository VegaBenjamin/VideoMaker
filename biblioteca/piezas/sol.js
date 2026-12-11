/* BIBLIOTECA · sol — el Sol (o cualquier estrella por temperatura y tamaño): fotosfera con granulación viva por
 * ruido determinista en shader, manchas solares en las franjas de actividad, fáculas, limbo oscurecido, corona y
 * resplandor que trabajan con el bloom del motor sin quemar el cuadro, protuberancias en bucle y llamaradas con
 * eyección de plasma animables. Es una luz real: los astros de la biblioteca (tierra, luna, marte) se iluminan
 * desde él solos, y una PointLight ilumina al resto de la escena. Requiere astros_escala.js. Solo usa V.
 * Origen: apoyo "suelo" (defecto) o "centro". Norte +y. Longitud 0 mira a +z; la longitud 90 queda en el limbo +x.
 *
 * const S = VMBiblioteca.crear("sol", {en: V, apoyo: "centro", radio: 3}).api;
 * const f = S.llamarada({lat: 15, lon: 70, t0: 2, fuerza: 1});      // f.destello(t) 0…1 para subir la exposición
 * Parámetros: radio (1) · escala ("presentacion" | "real": radioSolar × 695 700 km / kmPorUnidad) · kmPorUnidad (6371) ·
 *   apoyo · tipo / preset ("sol" | "enana_roja" | "gigante_roja" | "gigante_azul") · temperatura (K; 5778: fija el
 *   color) · radioSolar (radio en radios solares, para escala real; 1) · color (null | "#hex": fuerza el color) ·
 *   brillo (1) · corona (1) · actividad (manchas y protuberancias 0…1; 0,5) · protuberancias (n; 7) · granulos (tamaño
 *   relativo de la granulación; 1) · luz (intensidad de la PointLight; 2,5; 0 = sin luz) · velocidad (°/s) · semilla (5) ·
 *   suelo (null | y de mundo de un piso opaco, si el Sol flota con apoyo "centro" sobre un plató): con piso la corona se
 *   apaga suave bajo él y deja un charco de luz encima, en vez de cortarse en una recta; sin piso la tapan los astros de delante.
 * api (ANIMABLE): brillo · corona · actividad · giro · velocidad · luz ·
 *   llamarada({lat=12, lon=70, t0=1, fuerza=1, dur=4}) → {t0, t1, apice (Vector3 de mundo), destello(t) 0…1}: el bucle
 *     se tuerce y sube 1,2 s antes de t0, se rompe en t0 (destello + cintas brillantes en la superficie), el plasma
 *     sale despedido hacia fuera y parte vuelve a caer; después el bucle se rehace más bajo y al rojo blanco.
 *   aSuperficie(lat, lon, alto) · color (THREE.Color de la estrella) · medidas · datos · partes {fotosfera, corona,
 *   luz, centro, giro}.
 * Escala real con kmPorUnidad 6371: radio 109,2 (la Tierra 1). Encuadre del disco entero (fov 30): dist ≈ 7,5 × radio.
 */
VMBiblioteca.definir("sol", /*META*/{
  "id": "sol",
  "nombre": "Sol",
  "categoria": "espacio",
  "etiquetas": ["sol", "estrella", "espacio", "astro", "llamarada", "tormenta solar", "corona", "enana roja", "gigante azul", "gigante roja", "luz", "sistema solar"],
  "descripcion": "El Sol o una estrella por temperatura: granulación viva, manchas, limbo oscurecido, corona, protuberancias y llamaradas con eyección de plasma animables; ilumina a los demás astros.",
  "dimensiones": {"alto": 2, "ancho": 2, "fondo": 2, "nota": "radio de presentación 1 m; escala real: radioSolar × 695 700 km / kmPorUnidad; la corona sobresale ~1 radio"},
  "apoyo": "suelo: la esfera descansa en y = 0 (apoyo 'centro': origen en el centro); norte +y",
  "plato": "espacio",
  "requiere": ["astros_escala"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "radio": {"defecto": 1, "tipo": "numero"},
    "escala": {"defecto": "presentacion", "tipo": "texto", "opciones": ["presentacion", "real"]},
    "kmPorUnidad": {"defecto": 6371, "tipo": "numero"},
    "apoyo": {"defecto": "suelo", "tipo": "texto", "opciones": ["suelo", "centro"]},
    "tipo": {"defecto": "sol", "tipo": "texto", "opciones": ["sol", "enana_roja", "gigante_roja", "gigante_azul"]},
    "temperatura": {"defecto": 5778, "tipo": "numero"},
    "radioSolar": {"defecto": 1, "tipo": "numero"},
    "color": {"defecto": null, "tipo": "color"},
    "brillo": {"defecto": 1, "tipo": "numero"},
    "corona": {"defecto": 1, "tipo": "numero"},
    "actividad": {"defecto": 0.5, "tipo": "numero 0-1"},
    "protuberancias": {"defecto": 7, "tipo": "numero"},
    "granulos": {"defecto": 1, "tipo": "numero"},
    "luz": {"defecto": 2.5, "tipo": "numero"},
    "velocidad": {"defecto": 0, "tipo": "numero"},
    "inclinacion": {"defecto": 7.25, "tipo": "numero"},
    "semilla": {"defecto": 5, "tipo": "numero"},
    "suelo": {"defecto": null, "tipo": "numero", "doc": "y de mundo de un piso opaco bajo el Sol (con apoyo \"centro\"); con apoyo \"suelo\" es la base; se usa si hay una malla a esa altura (op.piso true/false lo fuerza)"}
  },
  "variantes": ["sol", "enana_roja", "gigante_roja", "gigante_azul"],
  "presets": {
    "sol": {"tipo": "sol", "temperatura": 5778, "radioSolar": 1},
    "enana_roja": {"tipo": "enana_roja", "temperatura": 3100, "radioSolar": 0.15, "actividad": 0.8, "granulos": 0.8, "protuberancias": 4},
    "gigante_roja": {"tipo": "gigante_roja", "temperatura": 3600, "radioSolar": 45, "granulos": 3.5, "actividad": 0.2, "protuberancias": 3},
    "gigante_azul": {"tipo": "gigante_azul", "temperatura": 22000, "radioSolar": 7, "granulos": 1.6, "actividad": 0.1, "protuberancias": 4, "corona": 1.3},
    "escala_real": {"escala": "real", "apoyo": "centro"}
  },
  "animaciones": ["brillo", "corona", "actividad", "giro", "velocidad", "luz", "llamarada"],
  "muestras": [
    {"titulo": "sol", "opciones": {"preset": "sol"}, "vista": {"az": 0, "el": 6, "dist": 9}},
    {"titulo": "llamarada", "opciones": {"preset": "sol"}, "llamar": ["llamarada", {"lat": 14, "lon": 80, "t0": 1.2, "fuerza": 1.2}], "vista": {"az": 0, "el": 6, "dist": 9}},
    {"titulo": "enana roja", "opciones": {"preset": "enana_roja"}, "vista": {"az": 0, "el": 6, "dist": 9}},
    {"titulo": "gigante roja", "opciones": {"preset": "gigante_roja"}, "vista": {"az": 0, "el": 6, "dist": 9}},
    {"titulo": "gigante azul", "opciones": {"preset": "gigante_azul"}, "vista": {"az": 0, "el": 6, "dist": 9}},
    {"titulo": "limbo · bucle activo", "opciones": {"preset": "sol", "actividad": 1, "protuberancias": 14}, "llamar": ["llamarada", {"lat": 72, "lon": 0, "t0": 6.2, "fuerza": 1.4}], "vista": {"az": 0, "el": 0, "cerca": true, "dist": 2.4}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, A = window.VMAstros, G = K.G;
  if (op.escala === "real") op.radioKm = (op.radioSolar || 1) * A.DATOS.sol.radioKm;
  const AR = A.armazon(K, op, "sol"), { g, giro, R, api } = AR;
  const rnd = K.aleatorio((op.semilla || 5) * 101 + 7);

  // ------------------------------------------------------------------ color por temperatura (paleta de divulgación)
  const TABLA = [[2500, [1.0, 0.25, 0.05]], [3500, [1.0, 0.36, 0.08]], [5000, [1.0, 0.5, 0.14]], [5800, [1.0, 0.6, 0.2]],
    [7500, [1.0, 0.84, 0.62]], [10000, [0.8, 0.87, 1.0]], [20000, [0.58, 0.72, 1.0]], [40000, [0.48, 0.62, 1.0]]];
  function colorT(T) {
    const l = Math.log(K.clamp(T, 2500, 40000));
    for (let i = 1; i < TABLA.length; i++) if (l <= Math.log(TABLA[i][0])) {
      const u = (l - Math.log(TABLA[i - 1][0])) / (Math.log(TABLA[i][0]) - Math.log(TABLA[i - 1][0]));
      const c = TABLA[i - 1][1].map((x, k) => x + (TABLA[i][1][k] - x) * u);
      return new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
    }
    const c = TABLA[TABLA.length - 1][1];
    return new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
  }
  const base = op.color ? K.color(op.color) : colorT(op.temperatura || 5778);
  const caliente = base.clone().lerp(new THREE.Color(1, 1, 1), 0.35);
  const frio = new THREE.Color(Math.pow(base.r, 1.6) * 0.36, Math.pow(base.g, 1.6) * 0.16, Math.pow(base.b, 1.6) * 0.12);
  api.color = base.clone();

  // ------------------------------------------------------------------ fotosfera
  const NF = 4;     // llamaradas simultáneas que iluminan la superficie
  const uF = { uT: { value: 0 }, uBrillo: { value: op.brillo }, uAct: { value: op.actividad }, uGran: { value: 150 / (op.granulos || 1) },
    uBase: { value: base }, uCal: { value: caliente }, uFrio: { value: frio }, uSem: { value: (op.semilla || 5) * 3.17 },
    uFl: { value: Array.from({ length: NF }, () => new THREE.Vector4(0, 1, 0, 0)) } };
  const seg = Math.max(48, K.segmentos(160));
  const fotosfera = new THREE.Mesh(new THREE.SphereGeometry(R, seg, seg * 0.75 | 0), new THREE.ShaderMaterial({
    uniforms: uF, vertexShader: A.VERT,
    fragmentShader: A.GLSL + `uniform float uT,uBrillo,uAct,uGran,uSem; uniform vec3 uBase,uCal,uFrio; uniform vec4 uFl[${NF}];
      varying vec3 vP; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      void main(){
        vec3 p=normalize(vP); vec3 Vd=normalize(cameraPosition-vW); float mu=clamp(dot(normalize(vN),Vd),0.0,1.0);
        // granulación: celdas de Worley que hierven (dominio torcido y desplazado con el tiempo)
        vec3 q=p*uGran;
        vec3 war=vec3(snoise(p*9.0+uT*0.05+uSem),snoise(p*9.0+7.3),snoise(p*9.0-3.1+uT*0.04))*0.9;
        vec3 qq=q+war+vec3(0.0,uT*0.16,uSem); qq+=0.28*vec3(snoise(qq*0.8),snoise(qq*0.8+5.2),snoise(qq*0.8-3.7));
        vec2 w=worley(qq);
        float aa=clamp(1.0-fwidth(q.x+q.y)*0.55,0.0,1.0);
        float carriles=mix(0.85,smoothstep(0.0,0.24,w.y-w.x)*(0.88+0.12*snoise(qq*3.0)),aa);
        float meso=fbm3(p*5.0+vec3(0.0,0.0,uT*0.015)+uSem);
        float I=mix(0.74,1.0,carriles)*(0.84+0.24*meso);
        // manchas en las franjas de actividad (±8…35°), umbra y penumbra
        float lat=abs(p.y);
        float franja=smoothstep(0.1,0.2,lat)*(1.0-smoothstep(0.5,0.62,lat));
        float sp=fbm(p*2.7+vec3(5.1,1.3,-2.0)+uSem)*mix(0.4,1.0,franja)+0.3*(uAct-0.5);
        float pen=smoothstep(0.42,0.48,sp)*step(0.01,uAct), umb=smoothstep(0.515,0.56,sp)*step(0.01,uAct);
        I*=mix(1.0,0.55,pen)*mix(1.0,0.2,umb);
        // fáculas: claras cerca del limbo, alrededor de las regiones activas
        float fac=smoothstep(0.32,0.42,sp)*(1.0-pen)*pow(1.0-mu,1.5)*0.55*uAct;
        // limbo oscurecido (más rojo y oscuro hacia el borde)
        float ld=0.28+0.72*pow(mu,0.55);
        float e=(I+fac)*ld;
        // llamaradas: cintas brillantes en la superficie alrededor del pie
        float fl=0.0;
        for(int i=0;i<${NF};i++){ float d=dot(p,normalize(uFl[i].xyz)); float cinta=smoothstep(0.55,0.95,0.5+0.5*snoise(p*vec3(90.0,260.0,90.0)+float(i)*7.0));
          fl+=uFl[i].w*smoothstep(0.9955,0.9993,d)*(0.35+0.65*cinta)+uFl[i].w*0.25*smoothstep(0.985,0.998,d); }
        vec3 c=mix(uFrio,uBase,smoothstep(0.12,0.72,e));
        c=mix(c,uCal,smoothstep(0.86,1.2,e)*0.55+0.3*mu*mu);
        c+=uCal*fl*1.8;
        gl_FragColor=vec4(c*uBrillo*(0.22+1.05*e),1.0);
      }`,
  }));
  fotosfera.name = "fotosfera";
  giro.add(fotosfera);

  // ------------------------------------------------------------------ corona (plano en el círculo tangente, mira a la cámara)
  const uC = { uT: { value: 0 }, uBrillo: { value: op.corona }, uSZ: { value: 6 }, uC: { value: new THREE.Vector3() },
    uCol: { value: base.clone() }, uCal: { value: caliente }, uSem: { value: (op.semilla || 5) * 1.9 },
    uSuelo: { value: -1e9 }, uRwC: { value: R } };
  // Con piso (apoyo "suelo" o op.suelo = y de mundo del piso) la corona no se prueba contra la profundidad: el plano
  // de la corona corta el piso en una recta y el piso la taparía de golpe. En su lugar se apaga suave por debajo del
  // piso y un charco de luz aditivo sobre el piso continúa el resplandor. Sin piso (espacio) sí hay prueba de
  // profundidad: los astros que pasan por delante tapan la corona.
  // Candidato a piso: op.suelo (y de mundo) o la base con apoyo "suelo"; solo cuenta si en el primer cuadro hay de
  // verdad una malla a esa altura bajo el Sol (en el espacio, apoyo "suelo" sin piso no pinta charco). op.piso fuerza.
  const candidato = typeof op.suelo === "number" || op.apoyo !== "centro";
  let conSuelo = null;
  const corona = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: uC, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: A.GLSL + `uniform float uT,uBrillo,uSZ,uSem,uSuelo,uRwC; uniform vec3 uC,uCol,uCal; varying vec2 vUv; varying vec3 vW;
      void main(){ float r=length(vUv*2.0-1.0)*uSZ; if(r<0.985) discard; float x=max(r-1.0,0.0);
        vec3 qd=normalize(vW-uC);
        float rayos=0.6+0.6*max(0.0,fbm(qd*2.4+vec3(uSem)+vec3(uT*0.01))+0.25);
        float fino=1.0+0.5*max(0.0,snoise(qd*18.0+vec3(0.0,uT*0.25,uSem)));
        float borde=exp(-x*30.0/fino)*0.9;
        float interior=exp(-x*5.5)*0.28*(0.8+0.2*snoise(qd*9.0-vec3(uT*0.2*x)));
        float exterior=exp(-x*1.6)*0.07*rayos+exp(-x*0.6)*0.006;
        vec3 c=uCal*borde+mix(uCol,uCal,0.5)*interior+uCol*exterior;
        float fin=1.0-smoothstep(uSZ*0.78,uSZ,r);
        float piso=smoothstep(-0.35,0.02,(vW.y-uSuelo)/uRwC);
        gl_FragColor=vec4(c*uBrillo*fin*piso,1.0); }`,
  }));
  corona.frustumCulled = false; corona.renderOrder = 2; corona.name = "corona";
  corona.material.depthTest = true;
  g.add(corona);
  // charco de luz sobre el piso (solo con piso): continúa el resplandor donde el piso tapa la corona
  const uP0 = { uCol: { value: base.clone().lerp(caliente, 0.3) }, uBrillo: { value: 0 } };
  const charco = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.ShaderMaterial({
    uniforms: uP0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uCol; uniform float uBrillo; varying vec2 vUv;
      void main(){ float r=length(vUv*2.0-1.0); float k=exp(-r*r*5.0)*0.55+exp(-r*2.6)*0.45; k*=1.0-smoothstep(0.85,1.0,r);
        gl_FragColor=vec4(uCol*k*uBrillo,1.0); }`,
  }));
  charco.rotation.x = -Math.PI / 2; charco.frustumCulled = false; charco.renderOrder = 1; charco.name = "charco";
  charco.visible = false; g.add(charco);

  // ------------------------------------------------------------------ tubos de plasma (bucles y protuberancias)
  function tubo(n, lados, material) {
    const pos = new Float32Array(n * lados * 3), uvs = new Float32Array(n * lados * 2), idx = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < lados; j++) {
      uvs[(i * lados + j) * 2] = i / (n - 1); uvs[(i * lados + j) * 2 + 1] = j / lados;
      if (i < n - 1) { const a = i * lados + j, b = i * lados + ((j + 1) % lados), c = a + lados, d = b + lados; idx.push(a, c, b, b, c, d); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, material); m.frustumCulled = false;
    const T = new THREE.Vector3(), Nn = new THREE.Vector3(), B = new THREE.Vector3(), rad = new THREE.Vector3();
    m.poner = function (pts, radio) {
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        T.subVectors(b, a).normalize(); rad.copy(pts[i]).normalize();
        Nn.crossVectors(T, rad).normalize(); if (Nn.lengthSq() < 1e-6) Nn.set(1, 0, 0); B.crossVectors(T, Nn);
        const r = radio(i / (n - 1));
        for (let j = 0; j < lados; j++) {
          const ang = (j / lados) * Math.PI * 2, k = (i * lados + j) * 3;
          pos[k] = pts[i].x + (Nn.x * Math.cos(ang) + B.x * Math.sin(ang)) * r;
          pos[k + 1] = pts[i].y + (Nn.y * Math.cos(ang) + B.y * Math.sin(ang)) * r;
          pos[k + 2] = pts[i].z + (Nn.z * Math.cos(ang) + B.z * Math.sin(ang)) * r;
        }
      }
      geo.attributes.position.needsUpdate = true; geo.computeBoundingSphere();
    };
    return m;
  }
  const uCentro = { value: new THREE.Vector3() }, uRw = { value: R };
  const matPlasma = (brillo, fase, disco) => new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uBrillo: { value: brillo }, uCal: { value: 0 }, uFase: { value: fase }, uBase: { value: base }, uHot: { value: caliente }, uCorte: { value: 0 },
      uDisco: { value: disco === undefined ? 0.12 : disco }, uC: uCentro, uRw: uRw },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uT,uBrillo,uCal,uFase,uCorte,uDisco,uRw; uniform vec3 uBase,uHot,uC; varying vec2 vUv; varying vec3 vW;
      void main(){ float s=vUv.x;
        vec3 d=normalize(vW-cameraPosition); vec3 oc=uC-cameraPosition; float tc=dot(oc,d);
        float h=length(cameraPosition+d*tc-uC); float sobreDisco=1.0-smoothstep(uRw*0.985,uRw*1.01,h);
        if(uCorte>0.0 && abs(s-0.5)<uCorte) discard;
        float flujo=0.65+0.35*sin(s*38.0-uT*3.0+uFase)*sin(s*13.0+uT*1.3+uFase*2.0);
        float pies=smoothstep(0.0,0.08,s)*smoothstep(1.0,0.92,s);
        vec3 c=mix(uBase*vec3(1.0,0.55,0.4),uHot,clamp(uCal,0.0,1.0));
        gl_FragColor=vec4(c*uBrillo*flujo*(0.35+0.65*pies)*0.55*mix(1.0,uDisco,sobreDisco),1.0); }`,
  });
  const dirLL = (lat, lon) => A.latLon(lat, lon, 1);
  // arco entre dos pies sobre la esfera: altura h (fracción de R), torsión tor (vueltas de hélice), hebra k
  const tA = new THREE.Vector3(), tB = new THREE.Vector3(), cu = new THREE.Vector3(), nn = new THREE.Vector3(), rr0 = new THREE.Vector3();
  function arco(A0, B0, h, tor, fase, hel, n, out) {
    cu.subVectors(B0, A0);
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      rr0.copy(A0).lerp(B0, s).normalize();
      const lift = h * R * Math.pow(Math.sin(Math.PI * s), 0.8), env = Math.pow(Math.sin(Math.PI * s), 0.7);
      nn.crossVectors(cu, rr0).normalize();
      const ang = Math.PI * 2 * (1.2 + 2.2 * tor) * s + fase;
      const o = out[i] || (out[i] = new THREE.Vector3());
      o.copy(rr0).multiplyScalar(R + lift).addScaledVector(nn, env * hel * R * Math.cos(ang)).addScaledVector(rr0, env * hel * R * Math.sin(ang) * 0.8);
    }
    return out;
  }
  // pies a ambos lados de un sitio, separados `sep` grados en la dirección `az` (grados desde el este)
  function pies(sitio, sep, az) {
    const e = new THREE.Vector3(0, 1, 0).cross(sitio).normalize(); if (e.lengthSq() < 1e-6) e.set(1, 0, 0);
    const nN = new THREE.Vector3().crossVectors(sitio, e), d = e.clone().multiplyScalar(Math.cos(az * G)).addScaledVector(nN, Math.sin(az * G));
    const a = sitio.clone().applyAxisAngle(d.clone().cross(sitio).normalize(), (sep / 2) * G);
    const b = sitio.clone().applyAxisAngle(d.clone().cross(sitio).normalize(), -(sep / 2) * G);
    return [a, b];
  }
  const quietos = [];
  const nProt = Math.round(op.protuberancias === undefined ? 7 : op.protuberancias);
  for (let i = 0; i < nProt; i++) {
    const lat = (rnd() - 0.5) * 70, lon = rnd() * 360 - 180, sitio = dirLL(lat, lon);
    const [a, b] = pies(sitio, 3 + rnd() * 7, rnd() * 360);
    const h = 0.06 + rnd() * 0.16, mat = matPlasma(0.6 + rnd() * 0.6, rnd() * 10);
    const m = tubo(48, 8, mat);
    const r0 = R * (0.006 + 0.006 * rnd());
    m.poner(arco(a, b, h, 0.1 * rnd(), rnd() * 6, 0.006, 48, []), (u) => r0 * (0.7 + 0.5 * Math.sin(Math.PI * u)));
    giro.add(m); quietos.push({ mat, base: mat.uniforms.uBrillo.value });
  }

  // ------------------------------------------------------------------ llamaradas
  const llamaradas = [];
  const sstep = (a, b, x) => { const u = K.clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  api.llamarada = function (o) {
    o = Object.assign({ lat: 12, lon: 70, t0: 1, fuerza: 1, dur: 4, orientacion: 80 }, o || {});
    const f = o.fuerza, sitio = dirLL(o.lat, o.lon), [pa, pb] = pies(sitio, 7 * Math.sqrt(f), o.orientacion);
    const hebras = [0, 1, 2].map((k) => {
      const mat = matPlasma(1.2, k * 2.1, 0.45); const m = tubo(64, 8, mat); giro.add(m);
      return { m, mat, pts: [] };
    });
    // eyección: puntos con su propia física cerrada en t (sin estado)
    const N = Math.round(1400 * Math.min(2, f));
    const sem = new Float32Array(N * 4);
    for (let i = 0; i < N * 4; i++) sem[i] = rnd();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute("sem", new THREE.BufferAttribute(sem, 4));
    const apiceL = sitio.clone().multiplyScalar(R * (1 + 0.1 * f));
    const eT = new THREE.Vector3(0, 1, 0).cross(sitio).normalize(), eN = new THREE.Vector3().crossVectors(sitio, eT);
    const uP = { uT: { value: -1 }, uO: { value: apiceL }, uDir: { value: sitio.clone() }, uE1: { value: eT }, uE2: { value: eN }, uR: { value: R },
      uF: { value: f }, uPx: { value: 1000 }, uBase: { value: base }, uHot: { value: caliente } };
    const puntos = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: uP, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute vec4 sem; uniform float uT,uR,uF,uPx; uniform vec3 uO,uDir,uE1,uE2; varying float vA; varying float vC;
        void main(){ float tau=uT-sem.w*0.25;
          float lluvia=step(sem.z,0.28);
          float ang=6.2831*sem.x, cono=mix(0.75,0.25,lluvia)*sqrt(sem.y);
          vec3 d=normalize(uDir+(uE1*cos(ang)+uE2*sin(ang))*cono);
          float v=uR*uF*mix(0.35,1.1,sem.z)*mix(1.0,0.35,lluvia);
          float k=0.6; float s=v*(1.0-exp(-k*max(tau,0.0)))/k;
          vec3 pos=uO+d*s-uDir*lluvia*0.18*uR*max(tau,0.0)*max(tau,0.0);
          float rr=length(pos); if(rr<uR*1.002) pos*=uR*1.002/rr;
          vA=(tau<0.0?0.0:1.0)*exp(-max(tau,0.0)/mix(2.6,1.6,lluvia))*smoothstep(0.0,0.08,tau);
          vC=exp(-max(tau,0.0)*1.2);
          vec4 mv=modelViewMatrix*vec4(pos,1.0); gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(uPx*uR*0.008*(0.6+0.8*sem.y)/max(-mv.z,1e-4),1.5,28.0); }`,
      fragmentShader: `uniform vec3 uBase,uHot; varying float vA; varying float vC;
        void main(){ vec2 q=gl_PointCoord*2.0-1.0; float r2=dot(q,q); if(r2>1.0||vA<=0.001) discard;
          gl_FragColor=vec4(mix(uBase,uHot,vC)*exp(-r2*3.0)*vA*1.8,1.0); }`,
    }));
    puntos.frustumCulled = false; giro.add(puntos);
    const destelloS = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: caliente, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    destelloS.position.copy(sitio).multiplyScalar(R * 1.06); giro.add(destelloS);
    const nube = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: base.clone().lerp(caliente, 0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    giro.add(nube);
    const fl = { o, sitio, pa, pb, hebras, uP, destelloS, nube, slot: llamaradas.length % NF };
    fl.destello = (t) => { const u = t - o.t0; return u < -0.06 ? 0 : u < 0 ? (u + 0.06) / 0.06 : Math.exp(-u / 0.45); };
    llamaradas.push(fl);
    g.updateMatrixWorld(true);
    return { t0: o.t0, t1: o.t0 + o.dur, destello: fl.destello, apice: giro.localToWorld(apiceL.clone()) };
  };
  function halo() {
    if (A.cache.haloSol) return A.cache.haloSol;
    const c = A.lienzo(128, 128), x = c.getContext("2d"), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.2, "rgba(255,255,255,0.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return (A.cache.haloSol = new THREE.CanvasTexture(c));
  }

  // ------------------------------------------------------------------ luz real y registro
  const luz = new THREE.PointLight(base.clone().lerp(new THREE.Color(1, 1, 1), 0.6), op.luz, 0, 0);
  if (op.luz > 0) AR.centro.add(luz);
  A.registrarSol(V, { grupo: g, centro: AR.centro, api });

  // ------------------------------------------------------------------ cada cuadro
  Object.assign(api, { brillo: op.brillo, corona: op.corona, actividad: op.actividad, luz: op.luz });
  const cW = new THREE.Vector3(), dV = new THREE.Vector3(), q = new THREE.Quaternion(), qC = new THREE.Quaternion(), eZ = new THREE.Vector3(0, 0, 1), sW = new THREE.Vector3();
  V.previo(() => {
    // corona: plano sobre el círculo tangente visto desde la cámara, en coordenadas del grupo
    AR.centro.getWorldPosition(cW);
    const esc = AR.centro.getWorldScale(sW).x, Rw = R * esc;
    dV.subVectors(V.camara.position, cW);
    const d = Math.max(dV.length(), Rw * 1.0005); dV.normalize();
    const rs = Rw * Math.sqrt(Math.max(1e-4, 1 - (Rw * Rw) / (d * d)));
    const pW = cW.clone().addScaledVector(dV, (Rw * Rw) / d);
    g.updateMatrixWorld(true);
    corona.position.copy(g.worldToLocal(pW));
    g.getWorldQuaternion(q).invert(); corona.quaternion.copy(q).multiply(qC.setFromUnitVectors(eZ, dV));
    uCentro.value.copy(cW); uRw.value = Rw;
    // piso: y de mundo (op.suelo) o la base del grupo con apoyo "suelo"
    const gW = g.getWorldPosition(new THREE.Vector3());
    const yP = typeof op.suelo === "number" ? op.suelo : op.apoyo !== "centro" ? gW.y : -1e9;
    if (conSuelo === null) {
      conSuelo = op.piso !== undefined ? !!op.piso : candidato && hayPiso(new THREE.Vector3(cW.x, yP, cW.z), Rw);
      corona.material.depthTest = !conSuelo; corona.material.needsUpdate = true; charco.visible = conSuelo;
    }
    uC.uSuelo.value = conSuelo ? yP : -1e9; uC.uRwC.value = Rw;
    if (conSuelo) {
      const pW = new THREE.Vector3(cW.x, yP + Rw * 0.002, cW.z), es = g.getWorldScale(sW).x;
      charco.position.copy(g.worldToLocal(pW)); charco.scale.setScalar((Rw * 2.4) / es);
      const alto = K.clamp(1 - (cW.y - yP - Rw) / (Rw * 1.5), 0, 1);       // más tenue si el Sol flota alto sobre el piso
      uP0.uBrillo.value = 0.16 * api.corona * api.brillo * alto;
    }
    const SZ = 6; corona.scale.setScalar((rs * SZ) / g.getWorldScale(sW).x); uC.uSZ.value = SZ; uC.uC.value.copy(cW);
    const px = V.renderer.domElement.height / (2 * Math.tan((V.camara.fov * G) / 2));
    for (const fl of llamaradas) fl.uP.uPx.value = px * esc;
  });
  // ¿hay una malla (piso) a la altura p, bajo el Sol? (un rayo vertical corto; se ignora el propio Sol)
  function hayPiso(p, Rw) {
    const rc = new THREE.Raycaster(p.clone().add(new THREE.Vector3(0, Rw * 0.05, 0)), new THREE.Vector3(0, -1, 0), 0, Rw * 0.1);
    rc.camera = V.camara;
    const hits = rc.intersectObjects(V.escena.children.filter((o) => o.visible), true);
    return hits.some((h) => { if (!h.object.isMesh) return false; let o = h.object; while (o) { if (o === g || !o.visible) return false; o = o.parent; } return true; });
  }
  const pre = [];
  K.alCuadro((t) => {
    AR.girar(t);
    uF.uT.value = t; uF.uBrillo.value = api.brillo; uF.uAct.value = api.actividad;
    uC.uT.value = t; uC.uBrillo.value = api.corona;
    luz.intensity = api.luz;
    for (const qp of quietos) { qp.mat.uniforms.uT.value = t; qp.mat.uniforms.uBrillo.value = qp.base * (0.4 + 1.2 * api.actividad); }
    for (let i = 0; i < NF; i++) uF.uFl.value[i].w = 0;
    for (const fl of llamaradas) {
      const { o } = fl, u = t - o.t0;
      let tor, h, hel, br, corte = 0, cal = 0;
      if (u < 0) { tor = 0.2 + 0.8 * sstep(-1.2, 0, u); h = 0.1 * Math.sqrt(o.fuerza) * (1 + 0.45 * tor); hel = 0.003 + 0.007 * tor; br = 0.7 + 0.7 * tor; }
      else {
        const k = sstep(0.04, 0.45, u);
        tor = 0.8 * (1 - k); h = 0.1 * Math.sqrt(o.fuerza) * (1.45 * (1 - k) + 0.55 * k); hel = 0.01 * (1 - k) + 0.002 * k;
        corte = u < 0.05 ? 0.14 * (u / 0.05) : 0.14 * (1 - sstep(0.05, 0.25, u));
        br = 1 + 2 * Math.exp(-u / 0.8); cal = Math.exp(-u / 1.6);
      }
      const fin = 1 - sstep(o.dur - 0.8, o.dur + 0.6, u);
      fl.hebras.forEach((hb, k) => {
        arco(fl.pa, fl.pb, h, tor, k * 2.094 + t * 0.6, hel, 64, hb.pts);
        hb.m.poner(hb.pts, (s) => R * 0.008 * Math.sqrt(o.fuerza) * (0.7 + 0.5 * Math.sin(Math.PI * s)));
        Object.assign(hb.mat.uniforms.uT, { value: t });
        hb.mat.uniforms.uBrillo.value = br * (0.55 + 0.45 * fin); hb.mat.uniforms.uCal.value = cal; hb.mat.uniforms.uCorte.value = corte;
      });
      fl.uP.uT.value = u;
      // nube de la eyección: sale despedida y se expande mientras se apaga
      const un = Math.max(0, u), dn = R * (1.12 + 2.6 * o.fuerza * (1 - Math.exp(-0.75 * un)));
      fl.nube.position.copy(fl.sitio).multiplyScalar(dn); const en = R * (0.25 + 1.4 * (1 - Math.exp(-0.8 * un))) * o.fuerza; fl.nube.scale.set(en, en, 1);
      fl.nube.material.opacity = u > 0 ? 0.55 * Math.exp(-un / 2.2) * Math.min(1, un / 0.15) : 0;
      const de = fl.destello(t);
      fl.destelloS.material.opacity = Math.min(1, de) * 0.8;
      const s = R * (0.18 + 0.45 * Math.min(1, de)) * o.fuerza; fl.destelloS.scale.set(s, s, 1);
      const slot = uF.uFl.value[fl.slot];
      slot.set(fl.sitio.x, fl.sitio.y, fl.sitio.z, Math.max(slot.w, u > -0.06 ? Math.max(de, 0.5 * Math.exp(-Math.max(u, 0) / 2.5)) * o.fuerza : 0));
    }
  });
  api.partes = { fotosfera, corona, charco, luz, centro: AR.centro, giro };
  api.grupo = g;
  return api;
});
