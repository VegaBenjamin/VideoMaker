/* BIBLIOTECA · cielo_estrellas — fondo de cielo estrellado determinista para escenas del espacio: estrellas con
 * distribución de brillos realista (pocas muy brillantes con halo y color por temperatura, muchas medianas y un polvo
 * de estrellas tenues), Vía Láctea como banda con nubes de estrellas, núcleo y franjas oscuras de polvo, nebulosas
 * tenues opcionales y titileo opcional. Es una esfera de fondo que sigue a la cámara (siempre detrás de todo, sin
 * niebla, sin costura ni borde: las estrellas son puntos 3D dibujados en píxeles con un perfil gaussiano de tamaño
 * mínimo fijo, así no se pierden al reducir ni parpadean al mover la cámara; la Vía Láctea es ruido 3D por dirección).
 * No depende de otras piezas. Solo usa V.
 *
 * const C = VMBiblioteca.crear("cielo_estrellas", {en: V, preset: "profundo"}).api;
 * Parámetros: densidad (1 ≈ 45 000 estrellas en la esfera, ~600 visibles en un plano de fov 30) · n (fija el número
 *   exacto; anula densidad) · brillo (1) · tam (escala del tamaño en px; 1) · viaLactea (0…1; 0,45) · nebulosas
 *   (0…1; 0,25) · inclinacionVia (° de la banda respecto del horizonte; 62) · titileo (0…1; 0: quietas, como en el
 *   espacio; > 0 para un cielo visto desde la Tierra) · color (true: tonos por temperatura) · semilla (3) ·
 *   fondo (null | "#hex": esfera opaca de ese color; sin él se suma al fondo de la escena).
 * Presets: "sutil" (fondo discreto para explicaciones con objeto) · "profundo" (planos del espacio) · "via_lactea"
 *   (la Vía Láctea es protagonista, cruzando el cuadro con su núcleo).
 * La banda cruza la vista por defecto de la cámara (mirando a −z); el núcleo galáctico queda `nucleo` grados más allá a
 * lo largo de la banda (50; 0 = delante, como en el preset via_lactea). Muévelo todo con `giro` e `inclinacion`.
 * api (ANIMABLE): brillo · viaLactea · nebulosas · titileo · giro · inclinacion · partes {estrellas (Points), via (Mesh)}.
 * En un plató claro (objeto de explicación) no lo montes: el fondo lo pone el tema.
 */
VMBiblioteca.definir("cielo_estrellas", /*META*/{
  "id": "cielo_estrellas",
  "nombre": "Cielo de estrellas",
  "categoria": "espacio",
  "etiquetas": ["estrellas", "cielo", "espacio", "fondo", "noche", "via lactea", "galaxia", "universo", "cosmos", "nebulosa"],
  "descripcion": "Fondo de estrellas determinista que sigue a la cámara: brillos realistas con halos y color por temperatura, Vía Láctea con núcleo y franjas de polvo, nebulosas y titileo opcionales, sin costura ni borde.",
  "dimensiones": {"alto": 2, "ancho": 2, "fondo": 2, "nota": "esfera de fondo: se dibuja a la distancia lejana de la cámara, centrada en ella"},
  "apoyo": "centro: sigue a la cámara (el origen del grupo no importa)",
  "plato": "espacio",
  "requiere": [],
  "hojaCarga": ["astros_escala", "tierra", "luna"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "densidad": {"defecto": 1, "tipo": "numero"},
    "n": {"defecto": null, "tipo": "numero"},
    "brillo": {"defecto": 1, "tipo": "numero"},
    "tam": {"defecto": 1, "tipo": "numero"},
    "viaLactea": {"defecto": 0.45, "tipo": "numero 0-1"},
    "nebulosas": {"defecto": 0.25, "tipo": "numero 0-1"},
    "inclinacionVia": {"defecto": 62, "tipo": "numero"},
    "nucleo": {"defecto": 50, "tipo": "numero", "doc": "° a lo largo de la banda donde queda el núcleo galáctico (0 = delante de la cámara por defecto)"},
    "titileo": {"defecto": 0, "tipo": "numero 0-1"},
    "color": {"defecto": true, "tipo": "booleano"},
    "semilla": {"defecto": 3, "tipo": "numero"},
    "fondo": {"defecto": null, "tipo": "color"}
  },
  "variantes": [],
  "presets": {
    "sutil": {"densidad": 0.6, "brillo": 0.75, "viaLactea": 0.18, "nebulosas": 0},
    "profundo": {"densidad": 1.2, "brillo": 1, "viaLactea": 0.55, "nebulosas": 0.35},
    "via_lactea": {"densidad": 1.6, "brillo": 1.05, "viaLactea": 1, "nebulosas": 0.7, "inclinacionVia": 40, "nucleo": 12}
  },
  "animaciones": ["brillo", "viaLactea", "nebulosas", "titileo", "giro", "inclinacion"],
  "muestras": [
    {"titulo": "por defecto", "opciones": {}, "vista": {"az": 0, "el": 0, "dist": 4}},
    {"titulo": "sutil", "opciones": {"preset": "sutil"}, "vista": {"az": 0, "el": 0, "dist": 4}},
    {"titulo": "profundo", "opciones": {"preset": "profundo"}, "vista": {"az": 6, "el": 0, "dist": 4}},
    {"titulo": "vía láctea protagonista", "opciones": {"preset": "via_lactea"}, "vista": {"az": 0, "el": 0, "dist": 4}},
    {"titulo": "lejos de la banda", "opciones": {"preset": "profundo"}, "vista": {"az": 0, "el": 80, "dist": 4}},
    {"titulo": "con la Tierra delante", "opciones": {"preset": "profundo"}, "con": [{"id": "tierra", "opciones": {"apoyo": "centro", "frente": 20, "solAz": -60}}], "vista": {"az": 10, "el": 4, "dist": 9}},
    {"titulo": "con la Luna delante", "opciones": {"preset": "via_lactea"}, "con": [{"id": "luna", "opciones": {"apoyo": "centro", "preset": "gibosa"}, "pos": [-0.4, -0.9, 0]}], "vista": {"az": 0, "el": 0, "dist": 9}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K;
  const g = new THREE.Group(); g.name = "cielo_estrellas";
  const cielo = new THREE.Group(); g.add(cielo);
  const n = Math.max(1, Math.round(op.n || 45000 * (op.densidad === undefined ? 1 : op.densidad))), sem = op.semilla || 3;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), flujo = new Float32Array(n), fase = new Float32Array(n);
  // color por temperatura (M rojizas … B azuladas), en la proporción aproximada de las estrellas visibles
  const TIPOS = [[0.18, "#ffb07a"], [0.42, "#ffd2a0"], [0.68, "#fff0dc"], [0.86, "#f2f4ff"], [1.0, "#b4c8ff"]];
  const c = new THREE.Color();
  const enBanda = 0.55 * Math.min(1, (op.viaLactea || 0) * 2);
  for (let i = 0; i < n; i++) {
    // parte de las estrellas se agolpa cerca del plano galáctico (y ≈ 0 en el marco de la banda)
    let u = K.hash(i, sem) * 2 - 1;
    if (K.hash(i, sem + 7) < enBanda) u = (K.hash(i, sem + 8) + K.hash(i, sem + 9) + K.hash(i, sem + 10) - 1.5) * 0.2;
    const a = K.hash(i, sem + 1) * Math.PI * 2, r = Math.sqrt(Math.max(0, 1 - u * u));
    pos[i * 3] = r * Math.cos(a); pos[i * 3 + 1] = u; pos[i * 3 + 2] = r * Math.sin(a);
    // flujo con ley de potencias N(>f) ∝ f^-1,25: muchísimas tenues, cientos medianas, unas pocas muy brillantes
    flujo[i] = Math.min(600, Math.pow(Math.max(1e-6, K.hash(i, sem + 2)), -1 / 1.25));
    fase[i] = K.hash(i, sem + 4) * 6.2832;
    c.set(TIPOS.find((x) => K.hash(i, sem + 3) <= x[0])[1]);
    if (op.color === false) c.set("#f4f4f4");
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("flujo", new THREE.BufferAttribute(flujo, 1));
  geo.setAttribute("fase", new THREE.BufferAttribute(fase, 1));
  const uE = { uBrillo: { value: op.brillo }, uTam: { value: op.tam || 1 }, uEsc: { value: 1 }, uT: { value: 0 }, uTit: { value: op.titileo || 0 } };
  // Perfil en píxeles: núcleo gaussiano (σ ≥ 0,8 px aunque la estrella sea débil: estable al moverse y al reducir) +
  // halo exponencial que crece con el brillo. El tamaño del punto cubre el perfil entero.
  const estrellas = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: uE, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, vertexColors: true,
    vertexShader: `attribute float flujo; attribute float fase; uniform float uTam,uEsc,uBrillo,uT,uTit;
      varying vec3 vC; varying float vPico; varying float vSig; varying float vHalo; varying float vRh; varying float vTam;
      void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv;
        float e=uEsc*uTam, lf=log(flujo);
        float sig=(0.8+0.16*lf)*e;                                     // px
        float tit=1.0+uTit*0.45*sin(uT*(2.0+3.0*fract(fase*7.3))+fase)*sin(uT*(5.1+2.0*fract(fase*3.1))+fase*2.0);
        float f=flujo*uBrillo*tit;
        vPico=min(1.8,0.045*f)*(0.85+0.3*fract(fase*13.7));
        vHalo=0.0015*f*smoothstep(25.0,120.0,flujo); vRh=(1.2+0.9*lf)*e;
        vSig=sig; vTam=ceil(2.0*max(3.0*sig,vHalo>0.0?vRh*4.0:0.0))+2.0;
        gl_PointSize=vTam; vC=mix(color,vec3(1.0),clamp(vPico-0.9,0.0,0.6)); }`,
    fragmentShader: `varying vec3 vC; varying float vPico; varying float vSig; varying float vHalo; varying float vRh; varying float vTam;
      void main(){ vec2 q=(gl_PointCoord-0.5)*vTam; float d2=dot(q,q), d=sqrt(d2);
        float k=vPico*exp(-d2/(2.0*vSig*vSig))+vHalo*exp(-d/vRh)*(1.0-smoothstep(vTam*0.42,vTam*0.5,d));
        if(k<0.002) discard;
        gl_FragColor=vec4(vC*k,1.0); }`,
  }));
  estrellas.frustumCulled = false; estrellas.renderOrder = -10;
  cielo.add(estrellas);

  // Vía Láctea (marco de la banda: plano y = 0, núcleo hacia −z): brillo difuso de nubes de estrellas, bulbo,
  // franjas oscuras de polvo alargadas en la dirección de la banda y nebulosas rojizas o azuladas opcionales.
  const RUIDO = `
    vec3 h3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453)*2.0-1.0; }
    float vr(vec3 p){ vec3 i=floor(p), f=fract(p); vec3 u=f*f*(3.0-2.0*f);
      return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
                 mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z); }
    float fb(vec3 p){ float s=0.0,a=0.5; for(int i=0;i<5;i++){ s+=a*vr(p); p=p*2.02+vec3(3.1,1.7,5.3); a*=0.5; } return s; }`;
  const uV = { uA: { value: op.viaLactea }, uNeb: { value: op.nebulosas }, uFondo: { value: new THREE.Color(op.fondo || "#000000") },
    uSolido: { value: op.fondo ? 1 : 0 }, uSem: { value: sem * 1.731 }, uNucleo: { value: (op.nucleo === undefined ? 50 : op.nucleo) * K.G } };
  const via = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 48), new THREE.ShaderMaterial({
    uniforms: uV, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, transparent: true,
    blending: op.fondo ? THREE.NormalBlending : THREE.AdditiveBlending,
    vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: RUIDO + `uniform float uA,uNeb,uSolido,uSem,uNucleo; uniform vec3 uFondo; varying vec3 vD;
      void main(){ vec3 d=normalize(vD); vec3 s=d+vec3(uSem,0.0,-uSem);
        float lon=atan(d.x,-d.z)-uNucleo, b=asin(clamp(d.y,-1.0,1.0));
        lon=mod(lon+3.14159265,6.2831853)-3.14159265;
        float bb=b+0.06*fb(s*2.0);
        float ancho=0.12+0.04*fb(s*1.5+4.0);
        float banda=exp(-bb*bb/(2.0*ancho*ancho));
        float bulbo=exp(-lon*lon/0.1-bb*bb/0.012);
        vec3 w=s+0.25*vec3(fb(s*3.0),fb(s*3.0+5.0),fb(s*3.0-4.0));
        float nubes=clamp(0.5+0.75*fb(w*vec3(4.0,6.0,4.0)),0.0,1.4);
        float grano=0.7+0.3*fb(w*vec3(15.0,18.0,15.0));
        // polvo: franjas oscuras alargadas a lo largo de la banda, más densas en el centro (la gran grieta)
        float polvo=smoothstep(0.05,0.35,fb(w*vec3(3.5,7.0,3.5)+7.0))*exp(-bb*bb/(2.0*0.075*0.075));
        polvo=max(polvo,0.75*smoothstep(0.0,0.3,fb(w*vec3(2.5,9.0,2.5)+13.0))*exp(-(bb+0.02)*(bb+0.02)/0.003));
        float L=(banda*nubes*grano*1.7+bulbo*1.3*grano)*(1.0-0.85*polvo);
        vec3 tono=mix(vec3(0.78,0.84,1.0),vec3(1.0,0.86,0.68),clamp(bulbo*1.2,0.0,0.85));
        vec3 c=tono*L*0.2*uA;
        // nebulosas: manchas rojizas (hidrógeno) y alguna azulada cerca del plano
        float nb=smoothstep(0.18,0.5,fb(s*3.2+21.0))*exp(-bb*bb/0.05);
        float az=smoothstep(0.25,0.55,fb(s*4.1-9.0))*exp(-bb*bb/0.08);
        c+=(vec3(0.85,0.18,0.25)*nb+vec3(0.25,0.45,0.95)*az*0.6)*0.06*uNeb*(1.0-0.6*polvo);
        gl_FragColor=vec4(uSolido>0.5?uFondo+c:c,1.0); }`,
  }));
  via.frustumCulled = false; via.renderOrder = -11;
  cielo.add(via);

  const api = { brillo: op.brillo, viaLactea: op.viaLactea, nebulosas: op.nebulosas, titileo: op.titileo || 0, giro: 0, inclinacion: op.inclinacionVia };
  const cp = new THREE.Vector3();
  K.alCuadro((t) => { uE.uT.value = t; });
  V.previo(() => {
    const cam = V.camara; cam.getWorldPosition(cp);
    const R = cam.far * 0.9;
    // el grupo se coloca en la cámara (deshaciendo la transformación del padre si la hay)
    if (g.parent) { g.parent.updateMatrixWorld(true); g.parent.worldToLocal(cp); }
    g.position.copy(cp); g.scale.setScalar(R);
    cielo.rotation.set(0, api.giro * K.G, api.inclinacion * K.G, "YXZ");
    uE.uBrillo.value = api.brillo; uE.uTit.value = api.titileo; uV.uA.value = api.viaLactea; uV.uNeb.value = api.nebulosas;
    uE.uEsc.value = V.renderer.domElement.height / 1920;
    g.updateMatrixWorld(true);
  });
  api.partes = { estrellas, via };
  api.grupo = g;
  return api;
});
