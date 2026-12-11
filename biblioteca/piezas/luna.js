/* BIBLIOTECA · luna — la Luna: mares y tierras altas de la cara visible en su lugar (Procellarum, Imbrium,
 * Serenitatis, Tranquillitatis, Crisium, Fecunditatis, Nectaris, Nubium, Humorum, Frigoris…), cráteres con relieve
 * (Tycho y Copérnico con sus rayos, Clavius, Platón, Ptolomeo, Grimaldi… y miles de cráteres menores), sombreado de
 * superficie sin aire (terminador nítido, sin oscurecimiento del limbo en luna llena), fases por iluminación real y
 * rotación sincrónica opcional respecto de una `tierra`. Requiere astros_escala.js. Solo usa V.
 * Origen: apoyo "suelo" (defecto) o "centro". Norte +y. La cara visible (longitud 0) mira a +z.
 * Luz: un `sol` de la biblioteca en la escena > op.sol [x,y,z] > api.solAz/solEl > api.fase (si no es null).
 *
 * const L = VMBiblioteca.crear("luna", {en: V, apoyo: "centro", escala: "real", tierra: T}).api;
 * Parámetros: radio (1) · escala ("presentacion" | "real": 1737,4 km / kmPorUnidad) · kmPorUnidad (6371) · apoyo ·
 *   detalle ("alto" | "medio" | "bajo") · frente (longitud que mira a +z; 0 = cara visible) · inclinacion (1,54) ·
 *   velocidad (°/s) · tierra (api de una `tierra`: la cara visible la mira siempre; rotación sincrónica) ·
 *   fase (null | 0…1: 0 nueva, 0,25 cuarto creciente, 0,5 llena, 0,75 menguante; ilumina respecto de la cámara) ·
 *   relieve (1: fuerza del relieve de los cráteres) · ambiente (luz cenicienta del lado oscuro; 0,012) · sol, solAz, solEl ·
 *   mapa (null | ruta de textura equirectangular de color: reemplaza el albedo; el relieve procedural sigue).
 * api (ANIMABLE): giro · velocidad · fase (VM.tl.to(L, {fase: .5}) recorre las fases) · relieve · luz · ambiente ·
 *   solAz, solEl · aSuperficie(lat, lon, alto) · medidas · datos (radio, distancia a la Tierra 384 400 km) ·
 *   partes {superficie, centro, giro}.
 * Escala real con kmPorUnidad 6371: radio 0,2727 (la Tierra 1) a 60,3 u de la Tierra.
 */
VMBiblioteca.definir("luna", /*META*/{
  "id": "luna",
  "nombre": "Luna",
  "categoria": "espacio",
  "etiquetas": ["luna", "satelite", "crateres", "fases", "mares lunares", "espacio", "astro", "noche", "eclipse", "marea"],
  "descripcion": "La Luna con sus mares y cráteres reconocibles (Tycho y Copérnico con rayos), relieve, fases por iluminación real y rotación sincrónica opcional con la Tierra.",
  "dimensiones": {"alto": 2, "ancho": 2, "fondo": 2, "nota": "radio de presentación 1 m; escala real: 1737,4 km / kmPorUnidad"},
  "apoyo": "suelo: la esfera descansa en y = 0 (apoyo 'centro': origen en el centro); cara visible hacia +z",
  "plato": "espacio",
  "requiere": ["astros_escala"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "radio": {"defecto": 1, "tipo": "numero"},
    "escala": {"defecto": "presentacion", "tipo": "texto", "opciones": ["presentacion", "real"]},
    "kmPorUnidad": {"defecto": 6371, "tipo": "numero"},
    "apoyo": {"defecto": "suelo", "tipo": "texto", "opciones": ["suelo", "centro"]},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "medio", "bajo"]},
    "frente": {"defecto": 0, "tipo": "numero"},
    "inclinacion": {"defecto": 1.54, "tipo": "numero"},
    "velocidad": {"defecto": 0, "tipo": "numero"},
    "tierra": {"defecto": null, "tipo": "api de tierra"},
    "fase": {"defecto": null, "tipo": "numero 0-1"},
    "relieve": {"defecto": 1, "tipo": "numero"},
    "ambiente": {"defecto": 0.012, "tipo": "numero"},
    "sol": {"defecto": null, "tipo": "[x,y,z]|texto"},
    "solAz": {"defecto": -55, "tipo": "numero"},
    "mapa": {"defecto": null, "tipo": "ruta", "doc": "textura equirectangular de color (p. ej. assets/texturas/…jpg): reemplaza el color procedural; relieve, luz y capas siguen"},
    "solEl": {"defecto": 12, "tipo": "numero"}
  },
  "variantes": [],
  "presets": {
    "llena": {"fase": 0.5},
    "creciente": {"fase": 0.18},
    "cuarto": {"fase": 0.25},
    "gibosa": {"fase": 0.38},
    "cara_oculta": {"frente": 180},
    "escala_real": {"escala": "real", "apoyo": "centro"}
  },
  "animaciones": ["fase", "giro", "velocidad", "relieve", "luz", "ambiente", "solAz", "solEl"],
  "muestras": [
    {"titulo": "llena", "opciones": {"preset": "llena"}, "vista": {"az": 0, "el": 6}},
    {"titulo": "cuarto creciente", "opciones": {"preset": "cuarto"}, "vista": {"az": 0, "el": 6}},
    {"titulo": "creciente", "opciones": {"preset": "creciente"}, "vista": {"az": 0, "el": 6}},
    {"titulo": "luz rasante", "opciones": {"solAz": -80, "solEl": 5}, "vista": {"az": 0, "el": 6}},
    {"titulo": "cara oculta", "opciones": {"preset": "cara_oculta", "solAz": -30, "solEl": 20}, "vista": {"az": 0, "el": 6}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, A = window.VMAstros, G = K.G;
  if (op.inclinacion === undefined || op.inclinacion === null) op.inclinacion = 1.54;
  const AR = A.armazon(K, op, "luna"), { g, giro, R, api } = AR;

  // ------------------------------------------------------------------ geografía lunar [lat, lon, radio°, intensidad, achatado]
  const MARES = [
    [20,-58,16,1],[8,-55,14,1],[-3,-48,12,1],[30,-52,12,1],[12,-45,11,1],[-8,-40,9,1],[38,-46,8,0.95],[25,-64,9,0.9],[45,-55,7,0.85],[0,-60,8,0.9],  // Procellarum
    [33,-16,17,1],[38,-24,11,1],[27,-26,9,1],[45,-31,6,1],[22,-12,8,1],                        // Imbrium, Sinus Iridum
    [27,17.5,11,1],[20,22,7,1],[8.5,31,12,1],[14,26,8,1],[3,38,7,1],[17,59,8,1,0.8],           // Serenitatis, Tranquillitatis, Crisium
    [-6,51,9,1],[-2,55,6,0.9],[-14,36,6,1],[-8,43,5,0.9],                                      // Fecunditatis, Nectaris
    [-20,-16,11,1],[-14,-10,7,0.95],[-24,-39,6.5,1],[-17,-30,6,0.85],                         // Nubium, Humorum
    [13,4,6,0.95],[3,1,4.5,0.85],[17,9,5,0.95],[7,-31,9,0.95],[-9,-23,7,0.95],[11,-9,6,0.9],  // Vaporum, Medii, Insularum, Cognitum, Aestuum
    [13,86,4,0.8],[-1,87,4,0.8],[-46,91,6,0.6],[-19,-93,4.5,0.7],[-5.2,-68.6,2.8,0.9],[51.6,-9.4,1.6,0.9],
    [27,148,4,0.9],[-34,163,3,0.6],[-20,129,1.4,0.9],[-53,-169,30,0.22],
  ];
  for (let lo = -48; lo <= 44; lo += 9) MARES.push([57 - 0.02 * lo, lo, 4.2, 0.55, 0.65]);      // Frigoris: banda continua

  // cráteres con nombre [lat, lon, radio°, rayos (0 = sin rayos)]
  const CRATERES = [
    [-43.3,-11.4,0.75,34],[9.6,-20.1,0.8,22],[8.1,-38,0.28,12],[23.7,-47.4,0.33,10],[16.1,46.8,0.23,8],
    [-58.4,-14.4,2.4,0],[-9.3,-1.9,2.5,0],[-8.9,61,2.2,0],[-11.4,26.4,1.6,0],[-25.3,60.4,2.9,0],[-13.9,-3,1.4,0],
    [-50,-35,1.5,0],[-31,-56,1.6,0],[-62,-22,1.8,0],[-26,-10,1.4,0],[-16,-2,1.1,0],[42,-2,1.0,0],[-20,23.5,1.4,0],
    [10,38,0.6,0],[-2,-7,0.9,0],[-36,-1,1.4,0],[-30,14,1.6,0],[64,-28,1.5,0],[38,33,1.2,0],[-48,25,1.8,0],
  ];
  const enMar = (lat, lon) => MARES.some((m) => m[3] > 0.5 && m[2] < 20 && Math.hypot((lon - m[1]) * Math.cos(lat * G), lat - m[0]) < m[2] * 0.85);

  const W = A.resolucion(op.detalle), H = W / 2, clave = "luna" + W;
  const tex = A.cache[clave] || (A.cache[clave] = (() => {
    const rnd = K.aleatorio(4011);
    // rayos: arcos de círculo máximo desde el cráter, que se afinan y se apagan
    const rayos = (cc, X, Y, Wd, Hd, M) => {
      const c = new THREE.Vector3(), t = new THREE.Vector3(), e = new THREE.Vector3(), p = new THREE.Vector3(), nor = new THREE.Vector3(0, 1, 0);
      for (const [lat, lon, r, n] of CRATERES) {
        if (!n) continue;
        A.latLon(lat, lon, 1, c);
        e.crossVectors(nor, c).normalize(); const nn = new THREE.Vector3().crossVectors(c, e);
        for (let k = 0; k < n; k++) {
          const az = (k / n) * Math.PI * 2 + (rnd() - 0.5) * 0.5, largo = (r * (8 + rnd() * 30)) * G * (n > 20 ? 1.6 : 1);
          t.copy(e).multiplyScalar(Math.cos(az)).addScaledVector(nn, Math.sin(az));
          const pasos = 28, pts = [];
          let lonPrev = null;
          for (let i = 0; i <= pasos; i++) {
            const s = (r * 1.1 * G) + largo * (i / pasos);
            p.copy(c).multiplyScalar(Math.cos(s)).addScaledVector(t, Math.sin(s));
            const la = Math.asin(p.y) / G; let lo = Math.atan2(p.z, -p.x) / G - 180;
            lo = ((lo + 540) % 360) - 180;
            if (lonPrev !== null) { while (lo - lonPrev > 180) lo -= 360; while (lo - lonPrev < -180) lo += 360; }
            lonPrev = lo; pts.push([lo, la]);
          }
          const ancho0 = r * (0.9 + rnd() * 1.1);
          for (const dx of [-Wd, 0, Wd]) for (let i = 0; i < pasos; i++) {
            const u = i / pasos, sx = 1 / Math.max(0.2, Math.cos(pts[i][1] * G));
            cc.strokeStyle = `rgba(255,255,255,${(0.6 * (1 - u) * (1 - u)).toFixed(3)})`;
            cc.lineWidth = Math.max(1, (ancho0 * (1 - 0.7 * u) * sx / 360) * Wd); cc.lineCap = "round";
            cc.beginPath(); cc.moveTo(X(pts[i][0]) + dx, Y(pts[i][1])); cc.lineTo(X(pts[i + 1][0]) + dx, Y(pts[i + 1][1])); cc.stroke();
          }
        }
      }
    };
    const halos = CRATERES.filter((c) => c[3]).map((c) => [c[0], c[1], c[2] * 3.2, 0.9]);
    const a = A.mapa(W, H, [
      { color: "#ff0000", rgb: [255, 0, 0], manchas: MARES.map((m) => [m[0], m[1], m[2], m[3] * 0.85, m[4]]), dura: 0.3, blur: 22 },
      { rgb: [0, 255, 0], manchas: halos, dura: 0.15, dibujar: rayos, blur: 12 },
      { rgb: [0, 0, 255], manchas: CRATERES.map((c) => [c[0], c[1], c[2] * 0.95, c[3] ? 0.15 : 0.6]), dura: 0.8, blur: 3 },   // suelo oscuro de cráteres grandes (B)
    ]);
    // relieve: gris medio; cada cráter = cuenco hundido + borde elevado + manto de eyecta
    const h = A.lienzo(W, H), ch = h.getContext("2d");
    ch.fillStyle = "rgb(128,128,128)"; ch.fillRect(0, 0, W, H);
    const X = (lon) => ((lon + 180) / 360) * W, Y = (lat) => ((90 - lat) / 180) * H;
    function crater(lat, lon, r, k) {
      const sx = Math.min(10, 1 / Math.max(0.08, Math.cos(lat * G))), rp = (r / 360) * W;
      if (rp < 0.9) return;
      for (const dx of [-W, 0, W]) {
        const x = X(lon) + dx; if (x < -rp * sx * 2 || x > W + rp * sx * 2) continue;
        ch.save(); ch.translate(x, Y(lat)); ch.scale(sx, 1);
        const gr = ch.createRadialGradient(0, 0, 0, 0, 0, rp * 1.6);
        const b = 0.62 * k;   // cuenco parabólico (0…0,6), borde que cae suave hacia la eyecta (0,6…1)
        for (const x of [0, 0.15, 0.3, 0.42, 0.52, 0.58]) gr.addColorStop(x, `rgba(0,0,0,${(b * (1 - (x / 0.6) ** 2)).toFixed(3)})`);
        gr.addColorStop(0.62, `rgba(255,255,255,${0.3 * k})`); gr.addColorStop(0.7, `rgba(255,255,255,${0.17 * k})`);
        gr.addColorStop(0.82, `rgba(255,255,255,${0.06 * k})`); gr.addColorStop(1, "rgba(255,255,255,0)");
        ch.fillStyle = gr; ch.beginPath(); ch.arc(0, 0, rp * 1.6, 0, Math.PI * 2); ch.fill();
        if (r > 0.7) {   // pico central
          const gp = ch.createRadialGradient(0, 0, 0, 0, 0, rp * 0.16);
          gp.addColorStop(0, `rgba(255,255,255,${0.5 * k})`); gp.addColorStop(1, "rgba(255,255,255,0)");
          ch.fillStyle = gp; ch.beginPath(); ch.arc(0, 0, rp * 0.16, 0, Math.PI * 2); ch.fill();
        }
        ch.restore();
      }
    }
    const rr = K.aleatorio(77);
    const N = W >= 4096 ? 9000 : W >= 2048 ? 5000 : 2500;
    const lista = [];
    for (let i = 0; i < N; i++) {
      const u = rr() * 2 - 1, lat = Math.asin(u) / G, lon = rr() * 360 - 180;
      const r = Math.min(2.5, 0.2 * Math.pow(rr() + 1e-4, -1 / 1.6));
      if (enMar(lat, lon) && rr() < 0.85) continue;
      lista.push([lat, lon, r, 0.5 + 0.5 * rr()]);
    }
    lista.sort((x, y) => y[2] - x[2]);   // grandes primero: los pequeños quedan encima (más jóvenes)
    for (const c of lista) crater(c[0], c[1], c[2], c[3]);
    for (const c of CRATERES) crater(c[0], c[1], c[2], 1);
    const hs = A.lienzo(W, H), cs = hs.getContext("2d"); cs.filter = `blur(${Math.max(0.6, W / 4096)}px)`; cs.drawImage(h, 0, 0);
    return { a: A.textura(a), h: A.textura(hs) };
  })());

  const seg = Math.max(48, K.segmentos(192));
  const uS = { tA: { value: tex.a }, tH: { value: tex.h }, uSol: { value: AR.solW }, uLuz: { value: 1 }, uAmb: { value: op.ambiente },
    uRel: { value: op.relieve }, uR: { value: R }, uTexel: { value: new THREE.Vector2(1 / W, 1 / H) }, uNM: { value: new THREE.Matrix3() },
    tMapa: { value: op.mapa ? V.cargarTextura(op.mapa, { color: true }) : tex.a }, uMapa: { value: op.mapa ? 1 : 0 } };
  const superficie = new THREE.Mesh(new THREE.SphereGeometry(R, seg, seg / 2), new THREE.ShaderMaterial({
    uniforms: uS, vertexShader: A.VERT,
    fragmentShader: A.GLSL + `uniform sampler2D tMapa; uniform float uMapa; uniform sampler2D tA,tH; uniform vec3 uSol; uniform float uLuz,uAmb,uRel,uR; uniform vec2 uTexel; uniform mat3 uNM;
      varying vec3 vP; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      void main(){
        vec3 p=normalize(vP); vec3 N=normalize(vN); vec3 Vd=normalize(cameraPosition-vW); vec3 L=normalize(uSol);
        vec4 a=texture2D(tA,vUv); float h=texture2D(tH,vUv).r-0.5;
        float n1=fbm(p*7.0), n2=snoise(p*30.0), n3=snoise(p*110.0);
        float mar=smoothstep(0.06,0.62,a.r+0.26*n1+0.1*n2);
        vec3 alta=vec3(0.31,0.3,0.285)*(0.86+0.18*n1+0.08*n2);
        vec3 tmar=mix(vec3(0.1,0.098,0.095),vec3(0.125,0.118,0.108),0.5+0.5*snoise(p*3.0));
        tmar=mix(tmar,vec3(0.095,0.1,0.108),smoothstep(0.2,0.7,snoise(p*2.0+4.0))*0.6);
        vec3 alb=mix(alta,tmar*(0.8+0.4*(0.5+0.5*fbm(p*4.0+9.0)))*(0.92+0.12*n2),mar);
        alb*=1.0-0.35*a.b;
        alb+=vec3(0.26,0.26,0.25)*a.g*(1.0-0.3*mar);
        alb=mix(alb,texture2D(tMapa,vUv).rgb*0.85,uMapa);
        // relieve: cráteres de la textura + rugosidad fina (ruido)
        vec3 Nt=normalize(uNM*relieveTex(tH,vUv,uTexel,p,0.009*uRel));
        float hh=(0.012*n2+0.006*n3)*(1.0-0.6*mar);
        vec3 Nb=bumpN(vW,Nt,hh*uR*0.009*uRel);
        float mu0=max(dot(Nb,L),0.0), mu=max(dot(Nb,Vd),0.05);
        float ls=2.0*mu0/(mu0+mu);
        float refl=mix(mu0,ls,0.75)*smoothstep(-0.02,0.06,dot(N,L));
        vec3 col=alb*(uAmb*vec3(0.75,0.85,1.0)+uLuz*2.0*refl);
        gl_FragColor=vec4(col,1.0);
      }`,
  }));
  superficie.name = "superficie";
  giro.add(superficie);

  // ------------------------------------------------------------------ fases y rotación sincrónica
  Object.assign(api, { fase: op.fase === undefined ? null : op.fase, relieve: op.relieve, ambiente: op.ambiente });
  const cW = new THREE.Vector3(), tW = new THREE.Vector3(), q = new THREE.Quaternion(), d = new THREE.Vector3(), cam = new THREE.Vector3();
  V.previo(() => {
    if (api.fase === null || api.fase === undefined) return;
    // fase: ángulo Sol-Luna-cámara = π (nueva) … 0 (llena); el Sol gira a la derecha de la cámara al crecer
    AR.centro.getWorldPosition(cW); V.camara.getWorldPosition(cam);
    const aCam = cam.clone().sub(cW).normalize();
    const ang = 2 * Math.PI * Math.abs(((api.fase % 1) + 1) % 1 - 0.5);
    const creciente = (((api.fase % 1) + 1) % 1) < 0.5 ? 1 : -1;
    const der = new THREE.Vector3(1, 0, 0).applyQuaternion(V.camara.quaternion);
    const eje = new THREE.Vector3().crossVectors(aCam, der).normalize();
    AR.solW.copy(aCam).applyAxisAngle(eje, creciente * ang);
  });
  K.alCuadro((t) => {
    AR.girar(t);
    if (op.tierra && op.tierra.centro) {
      // rotación sincrónica: la longitud 0 (cara visible) apunta a la Tierra
      AR.centro.getWorldPosition(cW); op.tierra.centro.getWorldPosition(tW);
      AR.ejeT.getWorldQuaternion(q).invert();
      d.copy(tW).sub(cW).applyQuaternion(q);
      const p0 = A.latLon(0, 0, 1);
      giro.rotation.y = Math.atan2(d.x, d.z) - Math.atan2(p0.x, p0.z) + api.giro * G;
    }
    if (api.fase === null || api.fase === undefined) AR.dirSol();
    uS.uLuz.value = api.luz; uS.uAmb.value = api.ambiente; uS.uRel.value = api.relieve;
    uS.uR.value = R * AR.centro.getWorldScale(cW).x;
    superficie.updateWorldMatrix(true, false); uS.uNM.value.setFromMatrix4(superficie.matrixWorld);
  });
  api.partes = { superficie, centro: AR.centro, giro };
  api.grupo = g;
  return api;
});
