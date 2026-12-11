/* BIBLIOTECA · astros_escala — base común de los astros (tierra, luna, marte, sol, cielo_estrellas) y comparación a
 * escala real: una fila con los astros cargados, cada uno con su radio real en la misma escala.
 * Cargar ANTES de tierra.js, luna.js, marte.js y sol.js (lo declaran en "requiere"). Solo usa V (vm-3d.js).
 *
 * Escala común (todas las piezas de astros): escala "presentacion" (defecto: radio = parámetro `radio`, en m) o
 *   "real" (radio = radio real en km ÷ kmPorUnidad; con kmPorUnidad = 6371, la Tierra mide 1, la Luna 0,273,
 *   Marte 0,532 y el Sol 109,2). Las distancias reales en la misma escala: VMAstros.distancia("tierra", "luna").
 * Apoyo: "suelo" (defecto, como toda la biblioteca: el astro descansa en y = 0) o "centro" (origen en el centro;
 *   úsalo en el espacio).
 *
 * const fila = VMBiblioteca.crear("astros_escala", {en: V, cuerpos: ["sol", "tierra", "marte", "luna"]}).api;
 * Parámetros: cuerpos (ids en orden; los no cargados salen como esfera lisa de su color) · kmPorUnidad (6371) ·
 *   separacion (hueco entre astros, en radios terrestres: 0,6) · apoyo ("suelo": todos en y = 0 | "centro": centros
 *   alineados en y = 0) · opciones ({tierra: {...}, sol: {...}}: parámetros extra para cada pieza).
 * api: cuerpos {id: api de la pieza} · posicion(id) → Vector3 del centro · medidas {ancho, radios {id: u}}.
 *
 * window.VMAstros (lo usan las piezas; útil también en escenas):
 *   DATOS {sol, tierra, luna, marte}: radioKm, periodoRotH, inclinacion (°), distanciaSolKm, distanciaTierraKm (luna)
 *   radio(id, op) · distancia(a, b, kmPorUnidad=6371) (distancia media real en unidades; sol-x, tierra-luna)
 *   latLon(lat, lon, r) → Vector3 local (lon 0 en +x, 90°E en −z, norte +y; misma convención que las texturas)
 *   GLSL (snoise, fbm, worley, bump) · soles(V) (soles registrados: los planetas toman de ahí la dirección de la luz)
 */
(function () {
  if (window.VMAstros) return;
  const THREE = window.THREE;
  const A = (window.VMAstros = {});
  A.DATOS = {
    sol: { radioKm: 695700, periodoRotH: 609.12, inclinacion: 7.25, distanciaSolKm: 0, color: "#ffb347" },
    tierra: { radioKm: 6371.0, periodoRotH: 23.934, inclinacion: 23.44, distanciaSolKm: 149.598e6, color: "#3a6fb7" },
    luna: { radioKm: 1737.4, periodoRotH: 655.72, inclinacion: 6.68, distanciaSolKm: 149.598e6, distanciaTierraKm: 384400, color: "#a7a39c" },
    marte: { radioKm: 3389.5, periodoRotH: 24.623, inclinacion: 25.19, distanciaSolKm: 227.94e6, color: "#c1603a" },
  };
  A.KM = 6371;
  A.radio = (id, op) => (op && op.escala === "real" ? (op.radioKm || A.DATOS[id].radioKm) / (op.kmPorUnidad || A.KM) : op && op.radio ? op.radio : 1);
  A.distancia = function (a, b, km) {
    km = km || A.KM;
    const D = A.DATOS;
    if ((a === "tierra" && b === "luna") || (a === "luna" && b === "tierra")) return D.luna.distanciaTierraKm / km;
    if (a === "sol") return D[b].distanciaSolKm / km;
    if (b === "sol") return D[a].distanciaSolKm / km;
    return Math.abs(D[a].distanciaSolKm - D[b].distanciaSolKm) / km;   // separación mínima (oposición)
  };
  A.latLon = function (lat, lon, r, out) {
    const ph = ((lon + 180) * Math.PI) / 180, th = ((90 - lat) * Math.PI) / 180;
    return (out || new THREE.Vector3()).set(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)).multiplyScalar(r === undefined ? 1 : r);
  };

  // ------------------------------------------------------------------ GLSL compartido
  A.GLSL = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*snoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
float fbm3(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<3;i++){ s+=a*snoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return s; }
vec3 hash33(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453123); }
vec2 worley(vec3 p){ vec3 i=floor(p), f=fract(p); float d1=8.0, d2=8.0;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){
    vec3 g=vec3(float(x),float(y),float(z)); vec3 r=g+hash33(i+g)-f; float d=dot(r,r);
    if(d<d1){ d2=d1; d1=d; } else if(d<d2) d2=d; }
  return sqrt(vec2(d1,d2)); }
// relieve desde un mapa de alturas equirectangular (diferencias centradas, sin escalones de pantalla): normal en
// coordenadas del objeto; k = altura relativa al radio por unidad de textura
vec3 relieveTex(sampler2D t, vec2 uv, vec2 tx, vec3 p, float k){
  float hx1=texture2D(t,uv+vec2(tx.x,0.0)).r, hx0=texture2D(t,uv-vec2(tx.x,0.0)).r;
  float hy1=texture2D(t,uv+vec2(0.0,tx.y)).r, hy0=texture2D(t,uv-vec2(0.0,tx.y)).r;
  vec3 e=cross(vec3(0.0,1.0,0.0),p); float cl=length(e); e=cl>1e-4?e/cl:vec3(1.0,0.0,0.0); vec3 n=cross(p,e);
  float gu=(hx1-hx0)/(2.0*tx.x*6.2831853*max(cl,0.03)); float gv=(hy1-hy0)/(2.0*tx.y*3.14159265);
  return normalize(p-k*(gu*e+gv*n));
}
// relieve por derivadas de pantalla (como bumpMap de three): h en unidades de mundo
vec3 bumpN(vec3 pos, vec3 N, float h){ vec3 dpx=dFdx(pos), dpy=dFdy(pos); float dhx=dFdx(h), dhy=dFdy(h);
  vec3 r1=cross(dpy,N), r2=cross(N,dpx); float det=dot(dpx,r1); vec3 g=sign(det)*(dhx*r1+dhy*r2);
  return normalize(abs(det)*N-g); }
`;
  // Vértice común: posición del objeto (para ruido 3D pegado a la superficie), normal y posición de mundo, uv.
  A.VERT = `varying vec3 vP; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
    void main(){ vP=position; vUv=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz;
      gl_Position=projectionMatrix*viewMatrix*w; }`;

  // ------------------------------------------------------------------ texturas equirectangulares por canvas
  // Cada capa se dibuja sin desenfoque en un lienzo con margen (para que el desenfoque cruce el meridiano 180 y los
  // polos sin costura) y se suma desenfocada al canal que le toca. pts: [lon, lat, lon, lat, …].
  A.lienzo = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  A.mapa = function (W, H, capas, fondo) {
    const M = Math.round(W / 32), fin = A.lienzo(W, H), cf = fin.getContext("2d");
    cf.fillStyle = fondo || "#000"; cf.fillRect(0, 0, W, H);
    const capa = A.lienzo(W + 2 * M, H + 2 * M), cc = capa.getContext("2d");
    const X = (lon) => ((lon + 180) / 360) * W + M, Y = (lat) => ((90 - lat) / 180) * H + M;
    const traza = (pts, dx) => { cc.beginPath(); for (let i = 0; i < pts.length; i += 2) { const x = X(pts[i]) + dx, y = Y(pts[i + 1]); i ? cc.lineTo(x, y) : cc.moveTo(x, y); } };
    for (const c of capas) {
      cc.globalCompositeOperation = "source-over"; cc.filter = "none";
      cc.fillStyle = "#000"; cc.fillRect(0, 0, capa.width, capa.height);
      const col = c.color || "#fff";
      for (const dx of [-W, 0, W]) {
        for (const pol of c.poligonos || []) { traza(pol.pts || pol, dx); cc.closePath(); cc.fillStyle = pol.color || col; cc.fill(); }
        for (const pol of c.agujeros || []) { traza(pol, dx); cc.closePath(); cc.fillStyle = "#000"; cc.fill(); }
        for (const ln of c.lineas || []) {
          traza(ln.pts, dx); cc.lineJoin = "round"; cc.lineCap = "round";
          cc.lineWidth = (ln.ancho / 360) * W; cc.strokeStyle = ln.color || col; cc.stroke();
        }
        // manchas: [lat, lon, radio°, intensidad 0…1, achatado]; se ensanchan con 1/cos(lat) (sin pellizco en el mapa)
        for (const m of c.manchas || []) {
          const [lat, lon, r, a, ach] = m, x = X(lon) + dx, y = Y(lat), sx = Math.min(8, 1 / Math.max(0.05, Math.cos((lat * Math.PI) / 180)));
          const rp = (r / 360) * W;
          cc.save(); cc.translate(x, y); cc.scale(sx, ach || 1);
          const gr = cc.createRadialGradient(0, 0, 0, 0, 0, rp), k = c.dura === undefined ? 0.7 : c.dura;
          const base = c.rgb || [255, 255, 255];
          gr.addColorStop(0, `rgba(${base},${a})`); gr.addColorStop(k, `rgba(${base},${a})`); gr.addColorStop(1, `rgba(${base},0)`);
          cc.fillStyle = gr; cc.beginPath(); cc.arc(0, 0, rp, 0, Math.PI * 2); cc.fill(); cc.restore();
        }
      }
      if (c.dibujar) c.dibujar(cc, X, Y, W, H, M);
      cf.save(); cf.globalCompositeOperation = c.modo || "lighter"; cf.globalAlpha = c.alfa === undefined ? 1 : c.alfa;
      cf.filter = c.blur ? `blur(${(c.blur * W) / 4096}px)` : "none";
      cf.drawImage(capa, -M, -M); cf.restore();
    }
    return fin;
  };
  A.textura = function (canvas, op) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = op && op.color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  };
  A.cache = {};
  A.resolucion = (detalle) => (detalle === "bajo" ? 1024 : detalle === "medio" ? 2048 : 4096);

  // ------------------------------------------------------------------ armazón común de un astro con giro
  // g (apoyo) → centro → eje (acimut de la inclinación) → ejeT (inclinación) → giro (rotación diaria)
  A.armazon = function (K, op, id) {
    const D = A.DATOS[id], G = K.G;
    const R = A.radio(id, op);
    const g = new THREE.Group(); g.name = id;
    const centro = new THREE.Group(); centro.position.y = op.apoyo === "centro" ? 0 : R; g.add(centro);
    const eje = new THREE.Group(); eje.rotation.y = (op.ejeAz || 0) * G; centro.add(eje);
    const ejeT = new THREE.Group(); ejeT.rotation.z = -(op.inclinacion === undefined || op.inclinacion === null ? D.inclinacion : op.inclinacion) * G; eje.add(ejeT);
    const giro = new THREE.Group(); ejeT.add(giro);
    const d0 = A.latLon(0, op.frente || 0, 1), base = -Math.atan2(d0.x, d0.z) - (op.ejeAz || 0) * G;
    const api = { giro: 0, velocidad: op.velocidad || 0, luz: op.luz === undefined ? 1 : op.luz, solAz: op.solAz === undefined ? -55 : op.solAz,
      solEl: op.solEl === undefined ? 12 : op.solEl };
    const solW = new THREE.Vector3(-1, 0, 0), cW = new THREE.Vector3(), tmp = new THREE.Vector3();
    const fijo = Array.isArray(op.sol) ? new THREE.Vector3().fromArray(op.sol).normalize() : null;
    // dirección hacia el Sol (mundo): sol registrado en la escena > op.sol [x,y,z] > api.solAz/solEl
    function dirSol() {
      centro.getWorldPosition(cW);
      if (fijo) return solW.copy(fijo);
      let mejor = null;
      if (op.sol !== "fijo") {
        let dm = Infinity;
        for (const s of A.soles(K.V)) {
          let o = s.grupo, vis = true; while (o) { if (!o.visible) { vis = false; break; } o = o.parent; }
          if (!vis || s.grupo === g) continue;
          s.centro.getWorldPosition(tmp); const d = tmp.distanceToSquared(cW);
          if (d < dm && d > 1e-12) { dm = d; mejor = (mejor || new THREE.Vector3()).copy(tmp); }
        }
      }
      if (mejor) return solW.copy(mejor).sub(cW).normalize();
      const az = api.solAz * G, el = api.solEl * G;
      return solW.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    }
    function girar(t) { giro.rotation.y = base + (api.giro + api.velocidad * t) * G; }
    api.medidas = { radio: R, radioKm: D.radioKm, diametro: 2 * R, centro: [0, centro.position.y, 0] };
    api.datos = D;
    api.centro = centro;
    api.aSuperficie = function (lat, lon, alto) {
      g.updateMatrixWorld(true);
      return giro.localToWorld(A.latLon(lat, lon, R * (1 + (alto || 0))));
    };
    return { g, centro, eje, ejeT, giro, R, api, dirSol, girar, solW };
  };

  // Atmósfera: cáscara aditiva con profundidad óptica aproximada (sin borde duro: se desvanece antes del final).
  A.atmosfera = function (K, R, op) {
    op = op || {};
    const u = { uSol: { value: new THREE.Vector3(-1, 0, 0) }, uC: { value: new THREE.Vector3() }, uR: { value: R },
      uH: { value: (op.espesor || 0.012) * R }, uBrillo: { value: op.brillo === undefined ? 1 : op.brillo },
      uColor: { value: new THREE.Color(op.color || "#4d8dff") }, uOcaso: { value: new THREE.Color(op.ocaso || "#ff7a30") },
      uDisco: { value: op.disco === undefined ? 0.07 : op.disco } };
    const Rs = R * (1 + (op.espesor || 0.012) * 7);
    const m = new THREE.Mesh(new THREE.SphereGeometry(Rs, 128, 64), new THREE.ShaderMaterial({
      uniforms: u, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
      vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform vec3 uSol,uC,uColor,uOcaso; uniform float uR,uH,uBrillo,uDisco; varying vec3 vW;
        void main(){ vec3 d=normalize(vW-cameraPosition); vec3 oc=uC-cameraPosition; float tc=dot(oc,d);
          vec3 P=cameraPosition+d*tc; float h=length(P-uC); vec3 n; float D;
          if(h>uR){ n=normalize(P-uC); D=exp(-(h-uR)/uH); }
          else { float s=sqrt(max(uR*uR-h*h,0.0)); vec3 S=cameraPosition+d*(tc-s); n=normalize(S-uC);
            float mu=max(dot(n,-d),0.0); D=clamp(uDisco/max(mu,uDisco),0.0,1.0); }
          vec3 L=normalize(uSol); float ndl=dot(n,L);
          float dia=smoothstep(-0.28,0.35,ndl); float ocaso=exp(-(ndl*4.5)*(ndl*4.5));
          float contra=pow(max(dot(d,L),0.0),6.0)*smoothstep(-0.4,0.1,ndl);
          vec3 c=uColor*D*dia*1.0 + uOcaso*D*ocaso*dia*0.45 + mix(uColor,vec3(1.0),0.4)*D*contra*1.4;
          gl_FragColor=vec4(c*uBrillo,1.0); }`,
    }));
    m.renderOrder = 3;
    return { malla: m, u };
  };

  // ------------------------------------------------------------------ registro de soles por escena
  A.soles = (V) => (V && V.__astrosSoles) || [];
  A.registrarSol = (V, s) => { (V.__astrosSoles || (V.__astrosSoles = [])).push(s); };
})();

VMBiblioteca.definir("astros_escala", /*META*/{
  "id": "astros_escala",
  "nombre": "Astros a escala real",
  "categoria": "espacio",
  "etiquetas": ["astros", "escala", "comparacion", "tamano", "planetas", "sistema solar", "espacio", "sol", "tierra", "luna", "marte"],
  "descripcion": "Base común de las piezas de astros (datos reales, ruido GLSL, texturas por canvas, registro del Sol) y fila de comparación con cada astro cargado a su radio real en la misma escala.",
  "dimensiones": {"ancho": 224, "alto": 218.4, "fondo": 218.4, "nota": "con sol, tierra, marte y luna y kmPorUnidad 6371 (Tierra = 1 u)"},
  "apoyo": "suelo: todos los astros apoyados en y = 0, en fila a lo largo de +x; apoyo 'centro' alinea los centros en y = 0",
  "plato": "espacio",
  "requiere": [],
  "hojaCarga": ["tierra", "luna", "marte", "cielo_estrellas"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "cuerpos": {"defecto": ["sol", "tierra", "marte", "luna"], "tipo": "lista", "opciones": ["sol", "tierra", "luna", "marte"]},
    "kmPorUnidad": {"defecto": 6371, "tipo": "numero", "doc": "km reales por unidad de escena (6371: Tierra de radio 1)"},
    "separacion": {"defecto": 0.6, "tipo": "numero", "doc": "hueco entre astros, en radios terrestres"},
    "apoyo": {"defecto": "suelo", "tipo": "texto", "opciones": ["suelo", "centro"]},
    "opciones": {"defecto": {}, "tipo": "objeto", "doc": "parámetros extra por astro: {tierra: {nubes: false}}"}
  },
  "variantes": [],
  "presets": {
    "planetas": {"cuerpos": ["tierra", "marte", "luna"]},
    "tierra_luna": {"cuerpos": ["tierra", "luna"]}
  },
  "animaciones": [],
  "muestras": [
    {"titulo": "tierra · marte · luna (escala real)", "opciones": {"preset": "planetas", "apoyo": "centro"}, "con": [{"id": "cielo_estrellas", "opciones": {"preset": "sutil"}}], "vista": {"az": 0, "el": 3}},
    {"titulo": "tierra · luna", "opciones": {"preset": "tierra_luna", "apoyo": "centro"}, "con": [{"id": "cielo_estrellas", "opciones": {"preset": "sutil"}}], "vista": {"az": 0, "el": 3}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE } = K, A = window.VMAstros;
  const km = op.kmPorUnidad || A.KM, sep = (op.separacion === undefined ? 0.6 : op.separacion) * (6371 / km);
  const g = new THREE.Group(); g.name = "astros_escala";
  const cuerpos = {}, radios = {}, centros = {};
  let x = 0;
  for (const id of op.cuerpos || []) {
    if (!A.DATOS[id]) { console.warn(`[astros_escala] astro «${id}» desconocido`); continue; }
    const r = A.DATOS[id].radioKm / km;
    let obj, api;
    if (VMBiblioteca.meta(id)) {
      obj = VMBiblioteca.crear(id, Object.assign({ en: K.V, tema: K.tema, agregar: false }, (op.opciones || {})[id] || {},
        { escala: "real", kmPorUnidad: km, apoyo: "centro" }, id === "sol" && op.apoyo !== "centro" ? { suelo: 0 } : {}));
      api = obj.api;
    } else {
      obj = K.malla(new THREE.SphereGeometry(r, 96, 48), K.mat("mate", A.DATOS[id].color), false);
      api = { grupo: obj };
    }
    obj.position.set(x + r, op.apoyo === "centro" ? 0 : r, 0);
    g.add(obj);
    cuerpos[id] = api; radios[id] = r; centros[id] = obj.position.clone();
    x += 2 * r + sep;
  }
  const ancho = Math.max(0, x - sep);
  for (const id in centros) { centros[id].x -= ancho / 2; cuerpos[id].grupo.position.x -= ancho / 2; }
  const api = { cuerpos, medidas: { ancho, radios },
    posicion: (id) => (cuerpos[id] ? cuerpos[id].grupo.localToWorld(new THREE.Vector3()) : null) };
  api.grupo = g;
  return api;
});
