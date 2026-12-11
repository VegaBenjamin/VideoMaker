/* BIBLIOTECA · marte — el planeta Marte: tonos óxido con variación, regiones oscuras en su lugar (Syrtis Major,
 * Acidalia, Meridiani, Erythraeum, Solis Lacus "el ojo", Cimmerium, Sirenum, Tyrrhenum), cuencas claras (Hellas,
 * Argyre), relieve (Olympus Mons y los volcanes de Tharsis, el cañón de Valles Marineris con el laberinto de Noctis,
 * cráteres del sur), casquetes polares de hielo, atmósfera tenue rosada y tormenta de polvo animable.
 * Requiere astros_escala.js. Solo usa V. Origen: apoyo "suelo" (defecto) o "centro". Norte +y; `frente` mira a +z.
 * Luz: un `sol` de la biblioteca en la escena > op.sol [x,y,z] > api.solAz/solEl.
 *
 * const M = VMBiblioteca.crear("marte", {en: V, apoyo: "centro", frente: -75, velocidad: 4}).api;
 * Parámetros: radio (1) · escala ("presentacion" | "real": 3389,5 km / kmPorUnidad) · kmPorUnidad (6371) · apoyo ·
 *   detalle ("alto" | "medio" | "bajo") · frente (longitud este negativa al oeste: −75 Valles Marineris y Tharsis,
 *   −134 Olympus Mons, 70 Syrtis Major y Hellas, 0 Meridiani; o "valles", "olympus", "syrtis", "acidalia") ·
 *   inclinacion (25,19) · ejeAz (0) · velocidad (°/s) · casquetes (1) · atmosfera (1) · tormenta (0…1) ·
 *   tormentaCentro ([lat, lon] donde nace: [−30, −50]) · ambiente (0,012) · sol, solAz, solEl · mapa (null | ruta de
 *   textura equirectangular de color: reemplaza el albedo; relieve, casquetes y tormenta siguen).
 * api (ANIMABLE): giro · velocidad · tormenta (0 nada … 1 tormenta global: VM.tl.to(M, {tormenta: .8, duration: 4})) ·
 *   casquetes · atmosfera · luz · ambiente · solAz, solEl · aSuperficie(lat, lon, alto) · lugares {olympus, valles,
 *   syrtis, hellas, tharsis, polo: [lat, lon]} · medidas · datos · partes {superficie, atmosfera, centro, giro}.
 * Escala real con kmPorUnidad 6371: radio 0,532 (la Tierra 1).
 */
VMBiblioteca.definir("marte", /*META*/{
  "id": "marte",
  "nombre": "Marte",
  "categoria": "espacio",
  "etiquetas": ["marte", "planeta rojo", "planeta", "espacio", "astro", "sistema solar", "olympus mons", "valles marineris", "tormenta de polvo", "exploracion"],
  "descripcion": "Marte con regiones oscuras y claras reconocibles, Olympus Mons, Tharsis, Valles Marineris, cráteres, casquetes polares, atmósfera tenue y tormenta de polvo animable.",
  "dimensiones": {"alto": 2, "ancho": 2, "fondo": 2, "nota": "radio de presentación 1 m; escala real: 3389,5 km / kmPorUnidad"},
  "apoyo": "suelo: la esfera descansa en y = 0 (apoyo 'centro': origen en el centro); la longitud 'frente' mira a +z",
  "plato": "espacio",
  "requiere": ["astros_escala"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "radio": {"defecto": 1, "tipo": "numero"},
    "escala": {"defecto": "presentacion", "tipo": "texto", "opciones": ["presentacion", "real"]},
    "kmPorUnidad": {"defecto": 6371, "tipo": "numero"},
    "apoyo": {"defecto": "suelo", "tipo": "texto", "opciones": ["suelo", "centro"]},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "medio", "bajo"]},
    "frente": {"defecto": -75, "tipo": "numero|texto", "opciones": ["valles", "olympus", "syrtis", "acidalia", "meridiani"]},
    "inclinacion": {"defecto": 25.19, "tipo": "numero"},
    "ejeAz": {"defecto": 0, "tipo": "numero"},
    "velocidad": {"defecto": 0, "tipo": "numero"},
    "casquetes": {"defecto": 1, "tipo": "numero 0-1"},
    "atmosfera": {"defecto": 1, "tipo": "numero"},
    "tormenta": {"defecto": 0, "tipo": "numero 0-1"},
    "tormentaCentro": {"defecto": [-30, -50], "tipo": "[lat, lon]"},
    "ambiente": {"defecto": 0.012, "tipo": "numero"},
    "sol": {"defecto": null, "tipo": "[x,y,z]|texto"},
    "solAz": {"defecto": -55, "tipo": "numero"},
    "mapa": {"defecto": null, "tipo": "ruta", "doc": "textura equirectangular de color (p. ej. assets/texturas/…jpg): reemplaza el color procedural; relieve, luz y capas siguen"},
    "solEl": {"defecto": 12, "tipo": "numero"}
  },
  "variantes": [],
  "presets": {
    "valles": {"frente": -70},
    "olympus": {"frente": -125},
    "syrtis": {"frente": 70},
    "tormenta": {"frente": -60, "tormenta": 0.75},
    "escala_real": {"escala": "real", "apoyo": "centro"}
  },
  "animaciones": ["giro", "velocidad", "tormenta", "casquetes", "atmosfera", "luz", "ambiente", "solAz", "solEl"],
  "muestras": [
    {"titulo": "Valles Marineris", "opciones": {"preset": "valles"}, "vista": {"az": 0, "el": 8}},
    {"titulo": "Olympus Mons · Tharsis", "opciones": {"preset": "olympus", "solAz": -75, "solEl": 10}, "vista": {"az": 0, "el": 8}},
    {"titulo": "Syrtis Major · Hellas", "opciones": {"preset": "syrtis"}, "vista": {"az": 0, "el": 8}},
    {"titulo": "tormenta de polvo", "opciones": {"preset": "tormenta"}, "vista": {"az": 0, "el": 8}},
    {"titulo": "polo norte", "opciones": {"frente": -30, "inclinacion": 0, "solAz": -20, "solEl": 40}, "vista": {"az": 0, "el": 55}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE } = K, A = window.VMAstros, G = K.G;
  const FRENTES = { valles: -70, olympus: -125, syrtis: 70, acidalia: -25, meridiani: 0 };
  if (typeof op.frente === "string") op.frente = FRENTES[op.frente] === undefined ? -75 : FRENTES[op.frente];
  const AR = A.armazon(K, op, "marte"), { g, giro, R, api } = AR;

  // ------------------------------------------------------------------ geografía [lat, lon, radio°, intensidad, achatado]
  const OSCURAS = [
    [16,67,7,1,1.4],[8,69,8,1,1.3],[0,72,7,1],[-6,76,6,0.9],                                   // Syrtis Major
    [-8,10,9,0.9],[-8,22,9,0.95],[-10,34,9,0.9],[-7,46,8,0.8],[-2,0,8,0.95],[-4,-10,7,0.9],[-12,58,7,0.8],     // Sabaeus, Meridiani
    [-25,-40,12,0.85],[-20,-25,9,0.85],[-30,-55,8,0.8],[-15,-50,7,0.8],[-10,-30,6,0.8],        // Erythraeum, Margaritifer
    [-26,-86,5,1],[-24,-80,3,0.7],                                                              // Solis Lacus
    [-30,-155,8,0.85],[-35,-140,7,0.8],[-28,-170,6,0.8],[-22,140,9,0.9],[-25,160,8,0.85],[-20,120,7,0.85],
    [-15,105,8,0.85],[-12,90,6,0.8],[-30,15,7,0.75],[-25,30,7,0.75],
    [46,-22,9,0.95],[50,-32,8,0.9],[40,-15,6,0.85],[30,-30,5,0.8],[45,110,10,0.55],[40,175,6,0.5],
    [-48,-5,9,0.5],[-52,40,8,0.45],[-55,140,10,0.45],[-60,-110,10,0.45],
  ];
  for (let lo = -180; lo < 180; lo += 24) OSCURAS.push([72, lo, 6, 0.5, 0.6]);     // collar oscuro del casquete norte
  const CLARAS = [[-42, 70, 17, 1], [-50, -43, 8, 0.8], [0, -110, 22, 0.5], [25, 147, 9, 0.5], [10, -160, 15, 0.45], [22, 20, 18, 0.35]];
  const CASQUETES = [[86, 30, 5, 1], [84, -150, 4, 0.9], [-86.5, -45, 4.5, 1]];
  const capa = (lat0, amp, signo) => { const r = []; for (let lo = -180; lo <= 180; lo += 6) r.push(lo, lat0 + amp * Math.sin(lo * 3 * G) + amp * 0.6 * Math.sin(lo * 7 * G + 1)); r.push(180, 96 * signo, -180, 96 * signo); return r; };
  const CAPAS = [capa(81, 1.6, 1), capa(-85, 1, -1)];
  const VALLES = [-102,-7,-96,-6.5,-90,-6.8,-84,-8,-77,-9.5,-71,-10.5,-65,-12,-58,-13,-52,-12,-47,-9,-43,-6];
  const NOCTIS = [[-104,-4,-101,-7.5],[-106,-8,-103,-5.5],[-102,-10,-99,-7],[-108,-6,-105,-9],[-101,-4,-99,-6],[-105,-11,-103,-8.5],[-100,-8.5,-97,-7]];
  const VOLCANES = [[18.65,-133.8,5.6,1],[-8.3,-121.1,2.8,0.75],[1.5,-113,2.4,0.7],[11.8,-104.5,2.6,0.75],[40,-110,7,0.35],[25,147,2.6,0.5]];
  const lugares = { olympus: [18.65, -133.8], valles: [-10, -70], syrtis: [8, 69], hellas: [-42, 70], tharsis: [0, -110], polo: [90, 0] };

  const W = A.resolucion(op.detalle), H = W / 2, clave = "marte" + W;
  const tex = A.cache[clave] || (A.cache[clave] = (() => {
    const lin = (pts) => { const r = []; for (let i = 0; i < pts.length; i += 2) r.push(pts[i], pts[i + 1]); return r; };
    const a = A.mapa(W, H, [
      { rgb: [255, 0, 0], manchas: OSCURAS, dura: 0.3, blur: 24 },
      { rgb: [0, 255, 0], manchas: CLARAS, dura: 0.45, blur: 20 },
      { rgb: [255, 0, 0], manchas: VOLCANES.map(([la, lo, r, k]) => [la, lo, r * 0.2, 0.75 * k]), dura: 0.5, blur: 3 },     // calderas
      { color: "rgba(255,0,0,0.5)", dibujar: (cc, X, Y, Wd) => {          // escarpe de Olympus Mons (anillo de sombra)
        const [la, lo, r] = VOLCANES[0], sx = 1 / Math.cos(la * G);
        for (const dx of [-Wd, 0, Wd]) { cc.save(); cc.translate(X(lo) + dx, Y(la)); cc.scale(sx, 1); cc.beginPath(); cc.arc(0, 0, (r * 0.9 / 360) * Wd, 0, Math.PI * 2);
          cc.lineWidth = (0.5 / 360) * Wd; cc.strokeStyle = "rgba(255,0,0,0.55)"; cc.stroke(); cc.restore(); } }, blur: 3 },
      { color: "#0000ff", rgb: [0, 0, 255], poligonos: CAPAS, manchas: CASQUETES, dura: 0.55, blur: 10 },
      { color: "#ff0000", lineas: [{ pts: lin(VALLES), ancho: 2.6, color: "rgba(255,0,0,0.45)" }, { pts: VALLES, ancho: 1.0, color: "rgba(255,0,0,0.6)" }, { pts: VALLES.slice(6, 18), ancho: 1.8, color: "rgba(255,0,0,0.35)" }].concat(NOCTIS.map((p) => ({ pts: p, ancho: 0.4, color: "rgba(255,0,0,0.3)" }))), blur: 8, alfa: 0.55 },
    ]);
    // relieve (gris medio): Tharsis, volcanes con caldera, cañones, cuencas y cráteres
    const h = A.lienzo(W, H), ch = h.getContext("2d");
    ch.fillStyle = "rgb(128,128,128)"; ch.fillRect(0, 0, W, H);
    const X = (lon) => ((lon + 180) / 360) * W, Y = (lat) => ((90 - lat) / 180) * H;
    function radial(lat, lon, r, paradas) {
      const sx = Math.min(10, 1 / Math.max(0.08, Math.cos(lat * G))), rp = (r / 360) * W;
      if (rp < 0.8) return;
      for (const dx of [-W, 0, W]) {
        const x = X(lon) + dx; if (x < -rp * sx || x > W + rp * sx) continue;
        ch.save(); ch.translate(x, Y(lat)); ch.scale(sx, 1);
        const gr = ch.createRadialGradient(0, 0, 0, 0, 0, rp);
        for (const [s, c] of paradas) gr.addColorStop(s, c);
        ch.fillStyle = gr; ch.beginPath(); ch.arc(0, 0, rp, 0, Math.PI * 2); ch.fill(); ch.restore();
      }
    }
    radial(0, -110, 28, [[0, "rgba(255,255,255,0.35)"], [1, "rgba(255,255,255,0)"]]);
    radial(-42, 70, 19, [[0, "rgba(0,0,0,0.55)"], [0.75, "rgba(0,0,0,0.3)"], [0.9, "rgba(255,255,255,0.25)"], [1, "rgba(255,255,255,0)"]]);
    radial(-50, -43, 9, [[0, "rgba(0,0,0,0.45)"], [0.8, "rgba(0,0,0,0.2)"], [0.9, "rgba(255,255,255,0.25)"], [1, "rgba(255,255,255,0)"]]);
    for (const [la, lo, r, k] of VOLCANES) {
      radial(la, lo, r, [[0, `rgba(255,255,255,${0.95 * k})`], [0.5, `rgba(255,255,255,${0.75 * k})`], [0.84, `rgba(255,255,255,${0.5 * k})`], [0.92, `rgba(255,255,255,${0.12 * k})`], [1, "rgba(255,255,255,0)"]]);
      radial(la, lo, r * 0.16, [[0, `rgba(0,0,0,${0.7 * k})`], [0.7, `rgba(0,0,0,${0.6 * k})`], [1, "rgba(0,0,0,0)"]]);
    }
    const rr = K.aleatorio(913), N = W >= 4096 ? 3500 : 2000;
    const lista = [];
    for (let i = 0; i < N; i++) {
      const u = rr() * 2 - 1, lat = Math.asin(u) / G, lon = rr() * 360 - 180;
      const sur = lat < 5 + 15 * Math.sin(lon * G) && !(lon > -150 && lon < -80 && lat > -25);
      if (!sur && rr() < 0.75) continue;
      lista.push([lat, lon, Math.min(4, 0.2 * Math.pow(rr() + 1e-4, -1 / 1.7)), 0.5 + 0.5 * rr()]);
    }
    lista.sort((x, y) => y[2] - x[2]);
    for (const [la, lo, r, k] of lista) radial(la, lo, r * 1.5, [0, 0.15, 0.3, 0.42, 0.52, 0.58].map((x) => [x, `rgba(0,0,0,${(0.4 * k * (1 - (x / 0.6) ** 2)).toFixed(3)})`])
      .concat([[0.62, `rgba(255,255,255,${0.22 * k})`], [0.72, `rgba(255,255,255,${0.1 * k})`], [0.85, `rgba(255,255,255,${0.03 * k})`], [1, "rgba(255,255,255,0)"]]));
    // cañones: trazos oscuros sobre todo lo anterior
    const traza = (pts, ancho, alfa) => {
      for (const dx of [-W, 0, W]) {
        ch.beginPath(); for (let i = 0; i < pts.length; i += 2) { const x = X(pts[i]) + dx, y = Y(pts[i + 1]); i ? ch.lineTo(x, y) : ch.moveTo(x, y); }
        ch.lineWidth = (ancho / 360) * W; ch.lineCap = "round"; ch.lineJoin = "round"; ch.strokeStyle = `rgba(0,0,0,${alfa})`; ch.stroke();
      }
    };
    ch.filter = `blur(${(5 * W) / 4096}px)`;
    traza(VALLES, 1.6, 0.45); traza(VALLES.slice(6, 18), 1.2, 0.5); traza(VALLES, 0.7, 0.6);
    for (const p of NOCTIS) traza(p, 0.35, 0.45);
    ch.filter = "none";
    const hs = A.lienzo(W, H), cs = hs.getContext("2d"); cs.filter = `blur(${Math.max(0.6, W / 4096)}px)`; cs.drawImage(h, 0, 0);
    return { a: A.textura(a), h: A.textura(hs) };
  })());

  const seg = Math.max(48, K.segmentos(192));
  const tc = op.tormentaCentro || [-30, -50];
  const uS = { tA: { value: tex.a }, tH: { value: tex.h }, uSol: { value: AR.solW }, uLuz: { value: 1 }, uAmb: { value: op.ambiente },
    uR: { value: R }, uCas: { value: op.casquetes }, uTor: { value: op.tormenta }, uT: { value: 0 },
    uTorC: { value: A.latLon(tc[0], tc[1], 1) }, uAtm: { value: op.atmosfera }, uTexel: { value: new THREE.Vector2(1 / W, 1 / H) }, uNM: { value: new THREE.Matrix3() },
    tMapa: { value: op.mapa ? K.V.cargarTextura(op.mapa, { color: true }) : tex.a }, uMapa: { value: op.mapa ? 1 : 0 } };
  const superficie = new THREE.Mesh(new THREE.SphereGeometry(R, seg, seg / 2), new THREE.ShaderMaterial({
    uniforms: uS, vertexShader: A.VERT,
    fragmentShader: A.GLSL + `uniform sampler2D tMapa; uniform float uMapa; uniform sampler2D tA,tH; uniform vec3 uSol,uTorC; uniform float uLuz,uAmb,uR,uCas,uTor,uT,uAtm; uniform vec2 uTexel; uniform mat3 uNM;
      varying vec3 vP; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
      void main(){
        vec3 p=normalize(vP); vec3 N=normalize(vN); vec3 Vd=normalize(cameraPosition-vW); vec3 L=normalize(uSol);
        vec4 a=texture2D(tA,vUv); float h=texture2D(tH,vUv).r-0.5;
        float n1=fbm(p*5.0), n2=snoise(p*22.0), n3=snoise(p*80.0);
        float osc=smoothstep(0.12,0.75,a.r+0.25*n1+0.1*n2);
        vec3 claro=mix(vec3(0.44,0.13,0.04),vec3(0.52,0.2,0.07),0.5+0.5*n1);
        claro=mix(claro,vec3(0.36,0.095,0.03),smoothstep(0.1,0.7,snoise(p*3.0+2.0))*0.5);
        vec3 oscuro=mix(vec3(0.1,0.04,0.02),vec3(0.16,0.06,0.03),0.5+0.5*n2);
        vec3 alb=mix(claro,oscuro,osc*0.92);
        alb=mix(alb,vec3(0.6,0.27,0.1),a.g*0.5*(1.0-osc*0.5));
        alb*=0.92+0.1*n3;
        alb=mix(alb,texture2D(tMapa,vUv).rgb,uMapa);
        // casquetes polares: hielo con surcos en espiral
        float lat=asin(clamp(p.y,-1.0,1.0));
        float esp=sin(atan(p.z,p.x)*3.0+lat*40.0+n1*3.0);
        float cas=smoothstep(0.35,0.7,a.b+0.25*n1+0.08*n2)*uCas;
        vec3 hielo=vec3(0.7,0.68,0.66)*(0.9+0.1*n2)*mix(1.0,0.78,smoothstep(0.6,0.95,esp)*step(0.0,p.y));
        alb=mix(alb,hielo,cas);
        float hh=0.015*n2+0.008*n3;
        // tormenta de polvo: nace en uTorC y cubre hasta el ángulo uTor·π; remolinos que avanzan con el tiempo
        float dang=acos(clamp(dot(p,normalize(uTorC)),-1.0,1.0))/3.14159;
        vec3 q=p*3.0+vec3(uT*0.05,0.0,-uT*0.03);
        float rem=fbm(q+vec3(fbm(q*1.3+uT*0.04)));
        float tor=smoothstep(uTor*1.15,uTor*1.15-0.25,dang+0.18*rem)*smoothstep(0.0,0.05,uTor);
        float velo=clamp(tor*(0.75+0.35*rem),0.0,1.0)*min(1.0,uTor*1.8);
        alb=mix(alb,vec3(0.55,0.25,0.1)*(0.9+0.2*rem),velo*0.92);
        hh*=1.0-velo*0.9;
        vec3 Nt=normalize(uNM*relieveTex(tH,vUv,uTexel,p,0.024*(1.0-velo*0.9)));
        vec3 Nb=bumpN(vW,Nt,hh*uR*0.014);
        float ndl=dot(Nb,L), ndl0=dot(N,L);
        float dif=max(ndl,0.0)*smoothstep(-0.05,0.12,ndl0);
        vec3 col=alb*(uAmb+uLuz*1.65*dif);
        // velo atmosférico tenue hacia el limbo (más fuerte con polvo)
        float mu=max(dot(N,Vd),0.0);
        float bruma=(pow(1.0-mu,3.0)*0.45+0.02)*(1.0+2.5*uTor)*uAtm;
        col=mix(col,vec3(0.7,0.3,0.14)*uLuz*(0.2+max(ndl0,0.0)),bruma*smoothstep(-0.15,0.25,ndl0)*0.6);
        gl_FragColor=vec4(col,1.0);
      }`,
  }));
  superficie.name = "superficie";
  giro.add(superficie);

  const atm = A.atmosfera(K, R, { espesor: 0.02, color: "#e09a6e", ocaso: "#6f8fd0", disco: 0.02, brillo: 0.5 });
  AR.centro.add(atm.malla);

  Object.assign(api, { tormenta: op.tormenta, casquetes: op.casquetes, atmosfera: op.atmosfera, ambiente: op.ambiente, lugares });
  const s = new THREE.Vector3();
  K.alCuadro((t) => {
    AR.girar(t); AR.dirSol();
    uS.uLuz.value = api.luz; uS.uAmb.value = api.ambiente; uS.uCas.value = api.casquetes; uS.uTor.value = K.clamp(api.tormenta, 0, 1);
    uS.uT.value = t; uS.uAtm.value = api.atmosfera;
    const e = AR.centro.getWorldScale(s).x;
    uS.uR.value = R * e;
    superficie.updateWorldMatrix(true, false); uS.uNM.value.setFromMatrix4(superficie.matrixWorld);
    AR.centro.getWorldPosition(atm.u.uC.value); atm.u.uSol.value.copy(AR.solW); atm.u.uR.value = R * e;
    atm.u.uH.value = (0.008 + 0.012 * api.tormenta) * R * e; atm.u.uBrillo.value = (0.5 + 0.6 * api.tormenta) * api.atmosfera;
  });
  api.partes = { superficie, atmosfera: atm.malla, centro: AR.centro, giro };
  api.grupo = g;
  return api;
});
