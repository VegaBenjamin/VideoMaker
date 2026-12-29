/* VideoMaker: ayudante 3D para escenas Three.js bajo el contrato §5 (docs/contratos.md).
 *
 * Carga (en este orden, rutas desde videos/<video>/escenas/):
 *   <script src="../tiempos.js"></script>
 *   <script src="../../../motor/vendor/gsap.min.js"></script>
 *   <script src="../../../motor/vendor/three.global.js"></script>
 *   <script src="../../../motor/vm-runtime.js"></script>
 *   <script src="../../../motor/vm-3d.js"></script>
 *
 * Todo es función de t: el render WebGL ocurre dentro del cuadro (VM.trasCuadro), después de GSAP y de
 * VM.onFrame, así que puedes animar objetos 3D con VM.tl (VM.tl.to(malla.position, {y: 2, ...}, 0.5)) o
 * en VM.onFrame. Nada guarda estado entre cuadros: el mismo t da los mismos píxeles en cualquier orden.
 *
 * ─────────────────────────────────────────────────────────── API (window.VM3D)
 * const V = VM3D.crear({                       // crea renderer del tamaño del lienzo, escena, cámara, entorno y post
 *   fondo: {centro: "#3a2c20", borde: "#08090b", x: 0.5, y: 0.52, radio: 0.62},   // degradado radial (o "#hex")
 *   entorno: {intensidad: 1, tono: "neutro" | "calido" | "frio"},  // reflejos de estudio (PMREM procedural)
 *   exposicion: 1, tonos: "neutral" | "aces" | "agx",  sombras: true, fov: 32,
 *   post: {apertura: 0, maxDesenfoque: 14, movimiento: 0.5, bloom: 0.35, umbral: 0.9, vineta: 0.35, grano: 0.03}
 *          // o post: false (render directo con MSAA, sin profundidad de campo ni bloom)
 * });
 * V.THREE, V.renderer, V.escena, V.camara                 objetos de Three.js por si necesitas algo más
 * V.agregar(...objs)                                       añade a la escena; devuelve el primero
 * V.encajar(ancho, ocupa = 0.75, fov)  distancia para que `ancho` ocupe esa fracción del ancho del cuadro.
 *   OJO: en 9:16 el campo horizontal es ~0,56 del vertical; con fov 30 un objeto de 3 u. pide dist ≈ 14.
 *
 * Cámara (dos formas; ambas son función de t)
 *   V.plano([{t, mira:[x,y,z], az, el, dist, fov, rol, encuadre:[dx,dy], foco, apertura, curva}, …],
 *           {deriva: {az, el, dist} (por segundo), temblor: {amp: 0.25 (grados), frec: 0.8, semilla}})
 *     · az = órbita horizontal (grados), el = elevación (+ picado), dist = distancia a `mira`,
 *       rol = giro sobre el eje óptico, encuadre = desplaza la imagen en px (lente descentrada),
 *       foco = distancia enfocada (por defecto = dist), apertura = desenfoque de fondo 0…1+.
 *     · En vez de az/el/dist puedes dar `pos:[x,y,z]`. Cada clave hereda lo que no indique la anterior.
 *     · `curva` (de la clave de llegada): cualquier ease de GSAP ("power3.inOut", "expo.inOut") o
 *       "continua" (Catmull-Rom sin frenar en la clave). Por defecto "power2.inOut".
 *       "corte" = corte seco dentro de la escena: la cámara salta a esta clave en su `t` (llevado a la mitad
 *       entre dos cuadros) sin mezclar los planos ni arrastrar el desenfoque de movimiento.
 *     · Dolly = dist; órbita = az; grúa = el o mira[1]; travelling = mira; inclinación = el con mira fija.
 *   V.cam  estado {mx,my,mz,az,el,dist,fov,rol,ex,ey,foco,apertura}: si no hay plano, se usa este
 *          objeto (anímalo con VM.tl.to(V.cam, {...}, t)). El desenfoque por movimiento solo existe con V.plano.
 *
 * Luz, entorno y atmósfera
 *   V.luces("estudio" | "producto" | "dramatica" | "contraluz" | "foco", {objetivo:[x,y,z], alcance, intensidad, color})
 *        → {clave, relleno, contra, ambiente, foco?}  (luces de Three; anima .intensity, .position, .color)
 *   V.niebla(color, cerca, lejos)        V.fondo({...}) cambia el degradado
 *   V.halo({pos, color, tam, intensidad})          resplandor aditivo detrás del objeto (Sprite)
 *   V.sombraContacto({ancho, fondo, opacidad, pos}) sombra blanda elíptica bajo un objeto
 *   V.suelo({tam, color, soloSombra: true, opacidad, y})  plano que recibe sombras
 *
 * Materiales y piezas
 *   V.material("acero"|"aluminio"|"cromo"|"oro"|"cobre"|"grafito"|"plastico"|"mate"|"goma"|"vidrio"|
 *              "esmerilado"|"pcb"|"silicio"|"emisivo"|"ceramica", {color, roughness, …})  → MeshPhysicalMaterial
 *   V.mezclarMaterial(destino, a, b, u)  interpola color, metalness, roughness, transmisión, emisión… (u 0…1)
 *   V.caja(ancho, alto, fondo, {radio, segmentos, material | materiales:[+x,-x,+y,-y,+z,-z]})  caja redondeada
 *   V.placa(ancho, fondo, grosor, {radio, material})                          caja delgada horizontal
 *   V.cilindro(radio, alto, {bisel, segmentos, material})                      cilindro con canto redondeado
 *   V.disco(radio, grosor, {bisel, material, materialCara})                    moneda/oblea con cara texturable
 *   V.extruir(forma, {profundidad, bisel, material})   V.formaRedondeada(ancho, alto, radio) → THREE.Shape
 *   V.textura(ancho, alto, (ctx, w, h) => {...}, {repetir:[u,v], datos})      CanvasTexture dibujada por código
 *   V.texturaViva(ancho, alto, (ctx, w, h, t) => {...})                         se redibuja en cada cuadro (pantallas)
 *   V.texturas.pcb() · .rejilla() · .oblea() · .madera() · .cepillado()        texturas procedurales listas
 *
 * Imágenes, HDRI y modelos locales (assets/… o carpeta del video; VM.listo() espera la carga; detalle: motor/API.md §2.4b)
 *   V.cargarTextura(ruta, {color: true, repetir: [x, y], anisotropia})       Texture (sRGB si color; false = datos)
 *   V.material(tipo, {mapa, mapaNormal, mapaRugosidad, mapaMetal, mapaAO, mapaRelieve, mapaEmision, …})   rutas o Texture
 *   V.materialPBR("assets/texturas/ladrillo/", {mapas: ["color","normal","rugosidad"], ext, escala})   conjunto por nombre
 *   V.uvCaja(objeto, unidad)                                                  UV por caja para primitivas
 *   V.entornoHDR("assets/hdri/x.hdr", {fondo, intensidad, rotacion}) → h (h.rotacion animable) · V.entornoEstudio()
 *   V.cargarModelo("assets/modelos/x.glb", {escala, apoyo: "suelo", sombras}) → Group · .animar(clip, {t0, vel, bucle})
 *
 * Efectos (todos función cerrada de t)
 *   V.polvo({n, caja:[x,y,z], centro, color, tam, opacidad, deriva, semilla})   motas que flotan y parpadean
 *   V.particulas({n, origen, t0, forma:"esquirla"|"cubo"|"esfera", material, velocidad:[min,max],
 *                 direccion:[x,y,z], cono (0…1), gravedad, giro, tam:[min,max], vida, retraso, semilla})
 *   V.estallido({forma:"rect"|"disco", ancho, alto, radio, grosor, mapa (textura de la cara), material,
 *                materialBorde, t0, impacto:[x,y], fuerza, empuje, gravedad, giro, anillos, sectores})
 *        → malla de fragmentos (las piezas encajan exacto antes de t0; luego vuelan, giran y caen)
 *   V.destello({t, pos, color, tam, dur, luz}) → función intensidad(t) (úsala para un golpe de exposición)
 *
 * Rótulos DOM anclados a 3D (texto nítido; el texto nunca va en WebGL)
 *   V.aPantalla(punto | objeto3D, [dx,dy,dz]) → {x, y, visible}  en px del lienzo
 *   V.rotulo({texto, ancla, en:[x,y] | desplazamiento:[dx,dy], lado:"auto"|"der"|"izq"|"arriba"|"abajo",
 *             desde, hasta, clase, color})   etiqueta con línea guía y punto; se dibuja y se borra según t
 *   V.anillo({ancla, radio, color, grosor, desde, hasta})   círculo de realce que se traza alrededor del ancla
 *   V.cuadro(fn)  fn(t) corre justo antes de posicionar la cámara y renderizar (alternativa a VM.onFrame)
 *   V.previo(fn)  fn(t, cam) corre con el cuadro ya posicionado, justo antes del render principal (renders
 *                 auxiliares: cámara de seguridad, miniaturas). V.texRadial() → textura radial compartida.
 *   Mundo nocturno low-poly (figuras, manos, utilería, decorados, luminarias): motor/vm-utileria.js.
 *
 * Post (V.post, animable con GSAP): apertura, foco (null = automático), maxDesenfoque (px), movimiento
 *   (obturador 0…1; 0 desactiva el desenfoque por movimiento), bloom, umbral, vineta, grano, exposicion.
 *
 * Reglas: sin Math.random (usa semillas), sin texto en 3D (rótulos DOM), sin recursos remotos. Rinde en la
 * GPU dedicada (scripts/vmlib/navegador.py fuerza --force_high_performance_gpu). Guía de dirección y recetas:
 * .claude/skills/animacion-cinematografica/tres-d.md.
 */
(function () {
  "use strict";
  const W = window;
  const THREE = W.THREE;
  const VM = W.VM;
  if (!THREE) { console.error("[VM3D] Falta motor/vendor/three.global.js antes de motor/vm-3d.js"); return; }
  if (!VM) { console.error("[VM3D] Falta motor/vm-runtime.js antes de motor/vm-3d.js"); return; }

  // Mismo lienzo que el runtime: 1080×1920 por defecto; en 16:9, VM_LIENZO (render) o data-ancho/data-alto (vista previa).
  const ANCHO = W.VM_LIENZO?.ancho || Number(document.documentElement.dataset.ancho) || 1080;
  const ALTO = W.VM_LIENZO?.alto || Number(document.documentElement.dataset.alto) || 1920;
  const GRAD = Math.PI / 180;

  // ------------------------------------------------------------------ utilidades
  const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
  const mezcla = (a, b, u) => a + (b - a) * u;
  const suave = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

  function curva(nombre) {
    if (typeof nombre === "function") return nombre;
    const n = nombre || "power2.inOut";
    if (n === "lineal" || n === "none" || n === "linear") return (u) => u;
    if (n === "corte") return () => 0;   // se mantiene la clave anterior y se salta de golpe en t (corte seco)
    if (W.gsap && W.gsap.parseEase) {
      const f = W.gsap.parseEase(n);
      if (typeof f === "function") return f;
    }
    return (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  }

  function v3(v, def) {
    if (v == null) return def ? def.clone() : new THREE.Vector3();
    if (v.isVector3) return v.clone();
    if (Array.isArray(v)) return new THREE.Vector3(v[0] || 0, v[1] || 0, v[2] || 0);
    if (v.isObject3D) return v.getWorldPosition(new THREE.Vector3());
    return new THREE.Vector3(v.x || 0, v.y || 0, v.z || 0);
  }
  function col(c, def) {
    if (c && c.isColor) return c.clone();
    return new THREE.Color(c === undefined || c === null ? (def === undefined ? 0xffffff : def) : c);
  }

  // Ruido suave y determinista (suma de senos con frecuencias inconmensurables), salida en [-1, 1].
  function ruido(semilla) {
    const r = VM.aleatorio(semilla || 1);
    const ondas = [0, 1, 2, 3].map((k) => ({ f: (0.6 + r() * 0.8) * Math.pow(1.97, k), fase: r() * 6.2832, a: Math.pow(0.55, k) }));
    const norma = ondas.reduce((s, o) => s + o.a, 0);
    return (t) => ondas.reduce((s, o) => s + o.a * Math.sin(t * o.f * 6.2832 + o.fase), 0) / norma;
  }

  function catmull(p0, p1, p2, p3, u) {
    const u2 = u * u, u3 = u2 * u;
    return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
  }

  // ------------------------------------------------------------------ texturas por código
  function textura(ancho, alto, dibujar, op) {
    op = op || {};
    const cv = document.createElement("canvas");
    cv.width = ancho; cv.height = alto;
    const ctx = cv.getContext("2d", { willReadFrequently: !!op.lectura });
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = op.datos ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tx.anisotropy = 8;
    if (op.repetir) {
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
      tx.repeat.set(op.repetir[0], op.repetir[1]);
    }
    const pintar = () => { ctx.clearRect(0, 0, ancho, alto); dibujar(ctx, ancho, alto); tx.needsUpdate = true; };
    pintar();
    // Si la textura lleva texto, las fuentes pueden no estar cargadas aún: se vuelve a pintar al cargarlas
    // (antes de que VM.listo() aplique el primer cuadro).
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(pintar);
    tx.userData.canvas = cv;
    return tx;
  }

  const texturas = {
    // Placa de circuito: verde, pistas doradas en ángulo recto, pads y vías.
    pcb(op) {
      op = op || {};
      const base = op.color || "#123a24", pista = op.pista || "#b8924a";
      return textura(1024, 1024, (c, w, h) => {
        const r = VM.aleatorio(op.semilla || 21);
        c.fillStyle = base; c.fillRect(0, 0, w, h);
        const g = c.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, w * 0.75);
        g.addColorStop(0, "rgba(255,255,255,0.06)"); g.addColorStop(1, "rgba(0,0,0,0.25)");
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.lineCap = "round"; c.lineJoin = "round";
        for (let i = 0; i < (op.pistas || 70); i++) {
          let x = Math.round(r() * 32) * 32, y = Math.round(r() * 32) * 32;
          c.strokeStyle = pista; c.globalAlpha = 0.35 + r() * 0.35; c.lineWidth = r() < 0.2 ? 6 : 3;
          c.beginPath(); c.moveTo(x, y);
          for (let k = 0; k < 4; k++) {
            const d = (1 + Math.floor(r() * 6)) * 32;
            const dir = Math.floor(r() * 4);
            if (dir === 0) x += d; else if (dir === 1) x -= d; else if (dir === 2) y += d; else y -= d;
            if (r() < 0.35) { x += (r() < 0.5 ? 1 : -1) * 32; y += 32; }
            c.lineTo(x, y);
          }
          c.stroke();
          c.globalAlpha = 1; c.fillStyle = pista;
          c.beginPath(); c.arc(x, y, c.lineWidth * 1.7, 0, Math.PI * 2); c.fill();
          c.fillStyle = base; c.beginPath(); c.arc(x, y, c.lineWidth * 0.7, 0, Math.PI * 2); c.fill();
        }
        c.globalAlpha = 1;
      }, { repetir: op.repetir });
    },
    // Rejilla perforada (ventilación, altavoz): agujeros oscuros sobre el color base.
    rejilla(op) {
      op = op || {};
      return textura(512, 512, (c, w, h) => {
        c.fillStyle = op.color || "#1b1d22"; c.fillRect(0, 0, w, h);
        c.fillStyle = op.agujero || "#050506";
        const paso = op.paso || 16;
        for (let y = 0, f = 0; y < h + paso; y += paso * 0.87, f++) {
          for (let x = (f % 2) * paso / 2; x < w + paso; x += paso) {
            c.beginPath(); c.arc(x, y, paso * 0.32, 0, Math.PI * 2); c.fill();
          }
        }
      }, { repetir: op.repetir || [4, 4] });
    },
    // Oblea de silicio: cuadrícula de chips con brillo iridiscente.
    oblea(op) {
      op = op || {};
      return textura(1024, 1024, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, "#5b4fd6"); g.addColorStop(0.3, "#2fb3c9"); g.addColorStop(0.55, "#8fd36a");
        g.addColorStop(0.75, "#e0a54a"); g.addColorStop(1, "#c04fb8");
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = "rgba(10,12,30,0.55)"; c.fillRect(0, 0, w, h);
        const n = op.celdas || 14, paso = w / n;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const x = i * paso, y = j * paso;
          c.fillStyle = `rgba(255,255,255,${0.05 + ((i * 7 + j * 3) % 5) * 0.025})`;
          c.fillRect(x + 3, y + 3, paso - 6, paso - 6);
          c.strokeStyle = "rgba(200,230,255,0.35)"; c.lineWidth = 1.5;
          c.strokeRect(x + paso * 0.2, y + paso * 0.2, paso * 0.6, paso * 0.6);
        }
      });
    },
    // Madera: vetas por código.
    madera(op) {
      op = op || {};
      return textura(1024, 512, (c, w, h) => {
        const r = VM.aleatorio(op.semilla || 9);
        c.fillStyle = op.color || "#9b6b3d"; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 90; i++) {
          const y = r() * h, a = 0.04 + r() * 0.12, amp = 4 + r() * 14, f = 0.004 + r() * 0.01;
          c.strokeStyle = r() < 0.5 ? `rgba(60,30,10,${a})` : `rgba(255,220,170,${a * 0.6})`;
          c.lineWidth = 1 + r() * 4;
          c.beginPath();
          for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x * f + i) * amp);
          c.stroke();
        }
      }, { repetir: op.repetir });
    },
    // Metal cepillado: rayado fino horizontal (úsalo como roughnessMap o map con color claro).
    cepillado(op) {
      op = op || {};
      return textura(512, 512, (c, w, h) => {
        const r = VM.aleatorio(op.semilla || 4);
        c.fillStyle = "#8a8a8a"; c.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
          const v = Math.floor(110 + r() * 60);
          c.strokeStyle = `rgba(${v},${v},${v},0.35)`; c.lineWidth = 1;
          const y = r() * h; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + (r() - 0.5) * 2); c.stroke();
        }
      }, { datos: true, repetir: op.repetir || [2, 2] });
    },
  };

  // Gradiente radial blanco → transparente (halos, destellos, sombras de contacto). Compartida.
  let _texRadial = null;
  function texRadial() {
    if (_texRadial) return _texRadial;
    _texRadial = textura(256, 256, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        g.addColorStop(u, `rgba(255,255,255,${Math.pow(1 - u, 2.2).toFixed(4)})`);
      }
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }, { datos: true });
    return _texRadial;
  }

  // ------------------------------------------------------------------ fondo y entorno
  function dibujarFondo(op) {
    if (typeof op === "string") op = { centro: op, borde: op };
    op = Object.assign({ centro: "#2a2621", borde: "#07080a", x: 0.5, y: 0.5, radio: 0.65 }, op || {});
    return (c, w, h) => {
      const cx = w * op.x, cy = h * op.y;
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, h * op.radio);
      g.addColorStop(0, op.centro);
      g.addColorStop(0.55, mixHex(op.centro, op.borde, 0.6));
      g.addColorStop(1, op.borde);
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      // tramado para que el degradado no haga bandas
      const img = c.getImageData(0, 0, w, h), d = img.data, r = VM.aleatorio(77);
      for (let i = 0; i < d.length; i += 4) {
        const n = (r() - 0.5) * 3;
        d[i] += n; d[i + 1] += n; d[i + 2] += n;
      }
      c.putImageData(img, 0, 0);
    };
  }
  function mixHex(a, b, u) {
    const ca = new THREE.Color(a), cb = new THREE.Color(b);
    return "#" + ca.lerp(cb, u).getHexString();
  }

  function crearEntorno(renderer, op) {
    op = op || {};
    const tonos = {
      neutro: { cielo: 0x3c414b, horizonte: 0x16181d, suelo: 0x050506, clave: 0xffffff, lado: 0xe4ecff, atras: 0xffd2a0 },
      calido: { cielo: 0x4a3f33, horizonte: 0x1d1813, suelo: 0x060504, clave: 0xfff1dc, lado: 0xffe0b8, atras: 0xffb877 },
      frio: { cielo: 0x2f3b52, horizonte: 0x111722, suelo: 0x040507, clave: 0xeef4ff, lado: 0xb9d4ff, atras: 0x9fd0ff },
    };
    const P = tonos[op.tono || "neutro"] || tonos.neutro;
    const esc = new THREE.Scene();
    const geo = new THREE.SphereGeometry(20, 48, 24);
    const pos = geo.attributes.position, cols = [];
    const cielo = col(P.cielo), hor = col(P.horizonte), suelo = col(P.suelo);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 20;
      const c = y > 0 ? hor.clone().lerp(cielo, Math.pow(y, 0.7)) : hor.clone().lerp(suelo, Math.pow(-y, 0.5));
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    esc.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const panel = (w, h, int, c, p) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(int), side: THREE.DoubleSide }));
      m.position.set(p[0], p[1], p[2]); m.lookAt(0, 0, 0);
      esc.add(m);
    };
    panel(9, 6, 7, P.clave, [-6, 10, 7]);      // caja de luz principal, arriba a la izquierda, al frente
    panel(2.2, 14, 4, P.lado, [12, 1, -1]);    // tira lateral derecha (filo de luz en aristas metálicas)
    panel(2.2, 14, 2.6, P.clave, [-12, 0, -4]); // tira lateral izquierda
    panel(12, 3, 2.4, P.atras, [0, 4, -13]);   // contraluz cálida
    panel(14, 2, 0.8, P.clave, [0, -6, 10]);   // rebote bajo, frontal
    const pm = new THREE.PMREMGenerator(renderer);
    const rt = pm.fromScene(esc, 0.03);
    pm.dispose();
    geo.dispose();
    return rt.texture;
  }

  // ------------------------------------------------------------------ materiales
  const MATERIALES = {
    acero: { color: 0xb7bec6, metalness: 1, roughness: 0.28 },
    aluminio: { color: 0xd3d7dc, metalness: 1, roughness: 0.4 },
    cromo: { color: 0xf0f2f5, metalness: 1, roughness: 0.07 },
    oro: { color: 0xf2c25e, metalness: 1, roughness: 0.22 },
    cobre: { color: 0xd78b5c, metalness: 1, roughness: 0.3 },
    grafito: { color: 0x2b2e35, metalness: 0.7, roughness: 0.42 },
    plastico: { color: 0xeeeeec, metalness: 0, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.22 },
    ceramica: { color: 0xf6f5f2, metalness: 0, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 },
    mate: { color: 0x9aa0a8, metalness: 0, roughness: 0.85 },
    goma: { color: 0x1c1e22, metalness: 0, roughness: 0.92 },
    vidrio: { color: 0xffffff, metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.6, ior: 1.5,
      specularIntensity: 1, attenuationDistance: 3, attenuationColor: 0xffffff },
    esmerilado: { color: 0xffffff, metalness: 0, roughness: 0.38, transmission: 1, thickness: 0.8, ior: 1.45 },
    pcb: { color: 0xffffff, metalness: 0.15, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.35 },
    silicio: { color: 0x3a3f5a, metalness: 0.9, roughness: 0.16, iridescence: 1, iridescenceIOR: 1.7 },
    emisivo: { color: 0x0b0c0f, metalness: 0, roughness: 0.4, emissive: 0x41c6ff, emissiveIntensity: 3 },
    // Base de los materiales con mapas PBR: los mapas mandan (rugosidad/metal se multiplican por su mapa).
    pbr: { color: 0xffffff, metalness: 0, roughness: 1 },
  };
  const COLORES = ["color", "emissive", "attenuationColor", "sheenColor", "specularColor"];

  function material(tipo, extra) {
    tipo = tipo || "plastico";
    const base = MATERIALES[tipo];
    if (!base) console.warn(`[VM3D] material("${tipo}") no existe; se usa plástico.`);
    const p = Object.assign({}, base || MATERIALES.plastico, extra || {});
    resolverMapas(p);
    for (const k of COLORES) if (p[k] !== undefined && !(p[k] && p[k].isColor)) p[k] = col(p[k]);
    const m = new THREE.MeshPhysicalMaterial();
    m.setValues(p);
    m.userData.tipo = tipo;
    return m;
  }

  const NUMERICOS = ["metalness", "roughness", "transmission", "thickness", "ior", "opacity", "emissiveIntensity",
    "clearcoat", "clearcoatRoughness", "iridescence", "envMapIntensity", "specularIntensity", "attenuationDistance"];
  function mezclarMaterial(d, a, b, u) {
    u = clamp(u, 0, 1);
    for (const k of NUMERICOS) {
      if (typeof a[k] === "number" && typeof b[k] === "number") {
        const fa = Number.isFinite(a[k]) ? a[k] : 1e4, fb = Number.isFinite(b[k]) ? b[k] : 1e4;
        let v = mezcla(fa, fb, u);
        if (u === 0) v = a[k]; else if (u === 1) v = b[k];
        if (d[k] !== v) d[k] = k === "attenuationDistance" ? Math.max(v, 0.01) : v;
      }
    }
    for (const k of ["color", "emissive", "attenuationColor"]) {
      if (a[k] && b[k] && d[k]) d[k].copy(a[k]).lerp(b[k], u);
    }
    const transp = (a.transparent || b.transparent) && (u > 0 && u < 1 ? true : (u === 0 ? a.transparent : b.transparent));
    if (d.transparent !== !!transp) { d.transparent = !!transp; d.needsUpdate = true; }
    return d;
  }

  // ------------------------------------------------------------------ recursos locales (texturas, HDRI, modelos)
  // Toda carga entra en una cola; VM.listo() (envuelto abajo) espera a que termine y a que todo esté subido a la
  // GPU, así el cuadro 0 ya tiene las imágenes. Solo archivos locales: assets/… (desde la raíz del proyecto) o
  // rutas relativas a la escena.
  const RAIZ = (() => {
    try { const s = document.currentScript && document.currentScript.src; return s ? new URL("../", s).href : null; }
    catch (e) { return null; }
  })();
  const cola = [];
  const preparadores = [];
  const erroresCarga = [];
  let huboCargas = false;

  function resolverRuta(ruta) {
    if (typeof ruta !== "string" || !ruta) throw new Error("ruta vacía");
    if (/^(data|blob|file):/i.test(ruta)) return ruta;
    if (/^(https?:)?\/\//i.test(ruta)) throw new Error("los recursos de red están prohibidos; usa un archivo local");
    if (RAIZ && /^assets\//.test(ruta)) return new URL(ruta, RAIZ).href;
    return new URL(ruta, document.baseURI).href;
  }
  function registrar(ruta, promesa) {
    huboCargas = true;
    const p = promesa.then(() => true, (e) => {
      const msg = `[VM3D] No se pudo cargar "${ruta}": ${(e && e.message) || e}`;
      erroresCarga.push(msg);
      console.error(msg);
      return false;
    });
    cola.push(p);
    return p;
  }
  function leerBinario(url) {
    return new Promise((ok, mal) => {
      const x = new XMLHttpRequest();   // fetch() no lee file://; XHR sí con --allow-file-access-from-files
      x.open("GET", url);
      x.responseType = "arraybuffer";
      x.onload = () => ((x.status === 200 || (x.status === 0 && x.response && x.response.byteLength))
        ? ok(x.response) : mal(new Error("HTTP " + x.status)));
      x.onerror = () => mal(new Error("no se pudo leer el archivo (¿existe esa ruta?)"));
      x.send();
    });
  }

  // V.cargarTextura(ruta, {color: true, repetir: [x, y] | n, anisotropia: 8}) → THREE.Texture (se rellena al cargar)
  function cargarTextura(ruta, op) {
    op = op || {};
    const esColor = op.color !== false;
    const tx = new THREE.Texture();
    tx.colorSpace = esColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tx.anisotropy = op.anisotropia || 8;
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    if (op.repetir !== undefined) {
      const r = Array.isArray(op.repetir) ? op.repetir : [op.repetir, op.repetir];
      tx.repeat.set(r[0], r[1]);
    }
    registrar(ruta, new Promise((ok, mal) => {
      const url = resolverRuta(ruta);
      new THREE.ImageLoader().load(url, (img) => { tx.image = img; tx.needsUpdate = true; ok(); }, undefined,
        () => mal(new Error("no se pudo leer la imagen (¿existe esa ruta?)")));
    }));
    return tx;
  }

  // Lector mínimo de .hdr (Radiance RGBE, RLE nuevo o plano) → DataTexture equirectangular en half float lineal.
  function leerRGBE(buf) {
    const d = new Uint8Array(buf);
    let p = 0;
    const linea = () => { let s = ""; while (p < d.length && d[p] !== 10) s += String.fromCharCode(d[p++]); p++; return s; };
    if (!/^#\?(RADIANCE|RGBE)/.test(linea())) throw new Error("no es un archivo .hdr (Radiance)");
    for (let l = linea(); l !== ""; l = linea()) if (p >= d.length) throw new Error(".hdr sin cabecera completa");
    const res = linea().match(/^([-+])Y\s+(\d+)\s+([-+])X\s+(\d+)/);
    if (!res || res[1] !== "-" || res[3] !== "+") throw new Error(".hdr con orientación no soportada");
    const h = +res[2], w = +res[4];
    const out = new Uint16Array(w * h * 4);
    const fila = new Uint8Array(w * 4);
    const un = THREE.DataUtils.toHalfFloat(1);
    for (let y = 0; y < h; y++) {
      if (w >= 8 && w < 32768 && d[p] === 2 && d[p + 1] === 2 && !(d[p + 2] & 128)) {
        if (((d[p + 2] << 8) | d[p + 3]) !== w) throw new Error(".hdr con ancho de fila inconsistente");
        p += 4;
        for (let c = 0; c < 4; c++) {
          for (let x = 0; x < w;) {
            let n = d[p++];
            if (n > 128) { n -= 128; const v = d[p++]; while (n-- > 0) fila[(x++) * 4 + c] = v; }
            else while (n-- > 0) fila[(x++) * 4 + c] = d[p++];
          }
        }
      } else { fila.set(d.subarray(p, p + w * 4)); p += w * 4; }
      const o0 = (h - 1 - y) * w * 4;   // la primera fila del archivo es la de arriba; en la textura, la de abajo
      for (let x = 0; x < w; x++) {
        const e = fila[x * 4 + 3];
        const k = e === 0 ? 0 : Math.pow(2, e - 128) / 255;
        for (let c = 0; c < 3; c++) out[o0 + x * 4 + c] = THREE.DataUtils.toHalfFloat(Math.min(fila[x * 4 + c] * k, 65000));
        out[o0 + x * 4 + 3] = un;
      }
    }
    const tx = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
    tx.mapping = THREE.EquirectangularReflectionMapping;
    tx.colorSpace = THREE.LinearSRGBColorSpace;
    tx.minFilter = tx.magFilter = THREE.LinearFilter;
    tx.generateMipmaps = false;
    tx.needsUpdate = true;
    return tx;
  }

  // Alias en español de los mapas del material (valor: ruta de imagen o THREE.Texture).
  const ALIAS_MAPAS = {
    mapa: ["map", true], mapaEmision: ["emissiveMap", true], mapaNormal: ["normalMap", false],
    mapaRugosidad: ["roughnessMap", false], mapaMetal: ["metalnessMap", false], mapaAO: ["aoMap", false],
    mapaRelieve: ["bumpMap", false], mapaDesplazamiento: ["displacementMap", false], mapaOpacidad: ["alphaMap", false],
  };
  function resolverMapas(p) {
    const rep = p.repetir;
    delete p.repetir;
    for (const k in ALIAS_MAPAS) {
      if (p[k] === undefined) continue;
      const [dest, color] = ALIAS_MAPAS[k];
      let v = p[k];
      delete p[k];
      if (typeof v === "string") v = cargarTextura(v, { color, repetir: rep });
      p[dest] = v;
    }
    const vec = (v) => (Array.isArray(v) ? new THREE.Vector2(v[0], v[1]) : new THREE.Vector2(v, v));
    if (p.escalaNormal !== undefined) { p.normalScale = vec(p.escalaNormal); delete p.escalaNormal; }
    if (p.relieve !== undefined) { p.bumpScale = p.relieve; delete p.relieve; }
    if (p.desplazamiento !== undefined) { p.displacementScale = p.desplazamiento; delete p.desplazamiento; }
    if (p.intensidadAO !== undefined) { p.aoMapIntensity = p.intensidadAO; delete p.intensidadAO; }
    if (p.rugosidad !== undefined) { p.roughness = p.rugosidad; delete p.rugosidad; }
    if (p.metalico !== undefined) { p.metalness = p.metalico; delete p.metalico; }
    if (p.alphaMap && p.transparent === undefined) p.transparent = true;
    if (p.metalnessMap && p.metalness === undefined) p.metalness = 1;
    if (p.emissiveMap && p.emissive === undefined) p.emissive = 0xffffff;
  }

  // V.materialPBR("assets/texturas/ladrillo/", {escala: 2, mapas: ["color","normal","rugosidad"], ext: "jpg" | {normal: "png"}})
  // Lee <ruta>/<mapa>.<ext> (ruta con «/» final) o <ruta>_<mapa>.<ext> (prefijo). Mapas: color, normal, rugosidad,
  // metal, ao, relieve, emision, opacidad. Solo se piden los de `mapas` (por defecto color, normal y rugosidad).
  const NOMBRE_MAPA = { color: "mapa", normal: "mapaNormal", rugosidad: "mapaRugosidad", metal: "mapaMetal",
    ao: "mapaAO", relieve: "mapaRelieve", emision: "mapaEmision", opacidad: "mapaOpacidad" };
  function materialPBR(ruta, o) {
    o = Object.assign({}, o || {});
    const lista = o.mapas || ["color", "normal", "rugosidad"];
    const extDef = typeof o.ext === "string" ? o.ext : "jpg";
    const exts = typeof o.ext === "object" && o.ext ? o.ext : null;
    const base = /[\/\\]$/.test(ruta) ? ruta : ruta + "_";
    const rep = o.escala !== undefined ? o.escala : o.repetir;
    const tipo = o.tipo || "pbr";
    for (const k of ["mapas", "ext", "escala", "tipo"]) delete o[k];
    o.repetir = rep;
    for (const n of lista) {
      if (!NOMBRE_MAPA[n]) { console.warn(`[VM3D] materialPBR: mapa "${n}" desconocido (${Object.keys(NOMBRE_MAPA).join(", ")}).`); continue; }
      o[NOMBRE_MAPA[n]] = `${base}${n}.${exts ? (exts[n] || "jpg") : extDef}`;
    }
    const m = material(tipo, o);
    m.userData.pbr = ruta;
    return m;
  }

  // V.uvCaja(objeto, unidad = 1): mapeo de caja para primitivas: cada triángulo se proyecta en el plano de su eje
  // dominante, a `unidad` unidades de mundo por repetición de la textura (densidad constante sin estirarse).
  function uvCaja(obj, unidad) {
    unidad = unidad || 1;
    obj.traverse((m) => {
      if (!m.isMesh || !m.geometry) return;
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      const P = g.attributes.position, uv = new Float32Array(P.count * 2), s = m.scale;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
      for (let i = 0; i + 2 < P.count; i += 3) {
        a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
        n.subVectors(c, b).cross(a.clone().sub(b));
        const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
        const eje = ax >= ay && ax >= az ? 0 : (ay >= az ? 1 : 2);
        for (let j = 0; j < 3; j++) {
          const q = j === 0 ? a : (j === 1 ? b : c);
          const u = eje === 0 ? q.z * s.z : q.x * s.x;
          const v = eje === 1 ? q.z * s.z : q.y * s.y;
          uv[(i + j) * 2] = u / unidad; uv[(i + j) * 2 + 1] = v / unidad;
        }
      }
      g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      m.geometry.dispose();
      m.geometry = g;
    });
    return obj;
  }

  // VM.listo() espera la cola de cargas y la subida a la GPU (compile + initTexture) antes de aplicar el cuadro 0.
  if (typeof VM.listo === "function") {
    const listoOriginal = VM.listo;
    VM.listo = function () {
      if (!huboCargas) return listoOriginal.apply(VM, arguments);
      const vaciar = () => (cola.length ? Promise.all(cola.splice(0)).then(vaciar) : Promise.resolve());
      return vaciar().then(() => { for (const f of preparadores) f(); }).then(() => listoOriginal.call(VM));
    };
  }
  function subirTexturas(renderer, escena, camara) {
    escena.updateMatrixWorld(true);
    renderer.compile(escena, camara);
    const vistas = new Set();
    escena.traverse((o) => {
      for (const m of [].concat(o.material || [])) {
        for (const k in m) { const v = m[k]; if (v && v.isTexture && !vistas.has(v)) { vistas.add(v); renderer.initTexture(v); } }
      }
    });
  }

  // ------------------------------------------------------------------ geometrías
  // Caja con aristas y esquinas redondeadas (normales suaves en el redondeo, planas en las caras).
  function geoCajaRedondeada(w, h, d, r, s) {
    s = Math.max(1, s || 4);
    r = Math.max(0, Math.min(r || 0, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
    const n = 2 * s + 1;
    const g = new THREE.BoxGeometry(1, 1, 1, n, n, n);
    const pos = g.attributes.position, nor = g.attributes.normal, uvs = g.attributes.uv;
    const half = [w / 2, h / 2, d / 2];
    const n0 = new THREE.Vector3();
    const p = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      n0.fromBufferAttribute(nor, i);
      for (let k = 0; k < 3; k++) {
        const u = p.getComponent(k), a = Math.abs(u) * n, ik = half[k] - r;
        const x = a <= 0.5 + 1e-6 ? (a / 0.5) * ik : ik + ((a - 0.5) / s) * r;
        p.setComponent(k, Math.sign(u) * x);
      }
      c.set(clamp(p.x, -half[0] + r, half[0] - r), clamp(p.y, -half[1] + r, half[1] - r), clamp(p.z, -half[2] + r, half[2] - r));
      q.subVectors(p, c);
      if (r > 0 && q.lengthSq() > 1e-12) {
        q.normalize();
        p.copy(c).addScaledVector(q, r);
        nor.setXYZ(i, q.x, q.y, q.z);
      }
      pos.setXYZ(i, p.x, p.y, p.z);
      // UV planares por cara (las de BoxGeometry quedarían estiradas tras redistribuir los vértices)
      const X = p.x / w + 0.5, Y = p.y / h + 0.5, Z = p.z / d + 0.5;
      if (n0.x > 0.5) uvs.setXY(i, 1 - Z, Y); else if (n0.x < -0.5) uvs.setXY(i, Z, Y);
      else if (n0.y > 0.5) uvs.setXY(i, X, 1 - Z); else if (n0.y < -0.5) uvs.setXY(i, X, Z);
      else if (n0.z > 0.5) uvs.setXY(i, X, Y); else uvs.setXY(i, 1 - X, Y);
    }
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }

  function geoCilindro(r, h, f, seg) {
    f = Math.max(0, Math.min(f === undefined ? Math.min(r, h) * 0.12 : f, r * 0.5, h * 0.5));
    const pts = [new THREE.Vector2(0, -h / 2)];
    if (f > 0) {
      pts.push(new THREE.Vector2(Math.max(r - f - 0.002, 0.0001), -h / 2));
      for (let i = 0; i <= 6; i++) {
        const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
        pts.push(new THREE.Vector2(r - f + Math.cos(a) * f, -h / 2 + f + Math.sin(a) * f));
      }
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * (Math.PI / 2);
        pts.push(new THREE.Vector2(r - f + Math.cos(a) * f, h / 2 - f + Math.sin(a) * f));
      }
      pts.push(new THREE.Vector2(Math.max(r - f - 0.002, 0.0001), h / 2));
    } else {
      pts.push(new THREE.Vector2(r, -h / 2), new THREE.Vector2(r, h / 2));
    }
    pts.push(new THREE.Vector2(0, h / 2));
    return new THREE.LatheGeometry(pts, seg || 72);
  }

  function malla(geo, mat, sombras) {
    const m = new THREE.Mesh(geo, mat || material("plastico"));
    m.castShadow = sombras !== false;
    m.receiveShadow = sombras !== false;
    return m;
  }

  function formaRedondeada(w, h, r) {
    const s = new THREE.Shape();
    r = Math.min(r, w / 2, h / 2);
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
    s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  }

  // ------------------------------------------------------------------ estallido (geometría fracturada)
  function recortarPoligono(poli, borde) {
    // Sutherland–Hodgman contra un polígono convexo `borde` (vértices en sentido antihorario)
    let out = poli;
    for (let e = 0; e < borde.length; e++) {
      const p = borde[e], q = borde[(e + 1) % borde.length];
      const nx = q[1] - p[1], ny = p[0] - q[0];          // normal hacia afuera del borde
      const c = nx * p[0] + ny * p[1];
      const ent = out; out = [];
      for (let i = 0; i < ent.length; i++) {
        const a = ent[i], b = ent[(i + 1) % ent.length];
        const da = c - (nx * a[0] + ny * a[1]), db = c - (nx * b[0] + ny * b[1]);
        if (da >= 0) out.push(a);
        if ((da >= 0) !== (db >= 0)) {
          const u = da / (da - db);
          out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
        }
      }
      if (out.length < 3) return [];
    }
    return out;
  }
  function areaPoligono(p) {
    let a = 0;
    for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; }
    return a / 2;
  }

  // Polígonos de la fractura: "radial" (grietas radiales y anillos desde el impacto, como vidrio) o
  // "rejilla" (cortes rectos en celdas, como una oblea cortada en chips). Recortados al contorno.
  function geoFracturada(op) {
    const disco = (op.forma || "rect") === "disco";
    const R = op.radio || 1, w = disco ? 2 * R : (op.ancho || 2), h = disco ? 2 * R : (op.alto || 2);
    const g = op.grosor || 0.05;
    const imp = op.impacto || [0, 0];
    const r = VM.aleatorio(op.semilla || 5);
    const borde = disco
      ? Array.from({ length: 96 }, (_, i) => [Math.cos(i / 96 * Math.PI * 2) * R, Math.sin(i / 96 * Math.PI * 2) * R])
      : [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    const polis = [];
    if (op.patron === "rejilla") {
      const nx = op.celdas || 10, ny = Math.max(1, Math.round(nx * h / w)), cw = w / nx, ch = h / ny;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x0 = -w / 2 + i * cw, y0 = -h / 2 + j * ch;
        polis.push([[x0, y0], [x0 + cw, y0], [x0 + cw, y0 + ch], [x0, y0 + ch]]);
      }
    } else {
      const nA = op.anillos || 5, nS = op.sectores || (disco ? 20 : 14);
      const rmax = Math.hypot(w / 2 + Math.abs(imp[0]), h / 2 + Math.abs(imp[1])) * 1.05;
      const ang0 = r() * Math.PI * 2;
      const P = [];
      for (let k = 0; k <= nA; k++) {
        const fila = [];
        const rk = rmax * Math.pow(k / nA, 1.35);
        for (let j = 0; j < nS; j++) {
          if (k === 0) { fila.push([imp[0], imp[1]]); continue; }
          const a = ang0 + (j + (r() - 0.5) * 0.32) / nS * Math.PI * 2;
          const rr = k === nA ? rk : rk * (1 + (r() - 0.5) * 0.3);
          fila.push([imp[0] + Math.cos(a) * rr, imp[1] + Math.sin(a) * rr]);
        }
        P.push(fila);
      }
      for (let k = 0; k < nA; k++) for (let j = 0; j < nS; j++) {
        const j2 = (j + 1) % nS;
        if (k === 0) { polis.push([P[0][0], P[1][j], P[1][j2]]); continue; }
        const quad = [P[k][j], P[k + 1][j], P[k + 1][j2], P[k][j2]];
        if (r() < 0.45) polis.push([quad[0], quad[1], quad[2]], [quad[0], quad[2], quad[3]]);
        else polis.push(quad);
      }
    }    const caras = { pos: [], nor: [], uv: [], cen: [], sem: [] };
    const bordes = { pos: [], nor: [], uv: [], cen: [], sem: [] };
    const push = (b, p, n, uv, cen, sem) => {
      b.pos.push(p[0], p[1], p[2]); b.nor.push(n[0], n[1], n[2]); b.uv.push(uv[0], uv[1]);
      b.cen.push(cen[0], cen[1], 0); b.sem.push(sem[0], sem[1], sem[2], sem[3]);
    };
    const uvDe = (x, y) => [x / w + 0.5, y / h + 0.5];
    for (let poli of polis) {
      let A0 = areaPoligono(poli);
      if (A0 < 0) poli = poli.slice().reverse();
      poli = recortarPoligono(poli, borde);
      if (poli.length < 3) continue;
      let A = areaPoligono(poli);
      if (Math.abs(A) < 1e-5) continue;
      if (A < 0) { poli = poli.slice().reverse(); A = -A; }
      let cx = 0, cy = 0;
      for (const p of poli) { cx += p[0]; cy += p[1]; }
      cx /= poli.length; cy /= poli.length;
      const sem = [r(), r(), r(), r()], cen = [cx, cy];
      for (let i = 1; i < poli.length - 1; i++) {
        const a = poli[0], b = poli[i], c = poli[i + 1];
        for (const p of [a, b, c]) push(caras, [p[0], p[1], g / 2], [0, 0, 1], uvDe(p[0], p[1]), cen, sem);
        for (const p of [a, c, b]) push(caras, [p[0], p[1], -g / 2], [0, 0, -1], uvDe(p[0], p[1]), cen, sem);
      }
      for (let i = 0; i < poli.length; i++) {
        const a = poli[i], b = poli[(i + 1) % poli.length];
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        const n = [dy / L, -dx / L, 0];
        const af = [a[0], a[1], g / 2], ab = [a[0], a[1], -g / 2], bf = [b[0], b[1], g / 2], bb = [b[0], b[1], -g / 2];
        for (const p of [af, bb, bf, af, ab, bb]) push(bordes, p, n, [0.5, 0.5], cen, sem);
      }
    }
    const geo = new THREE.BufferGeometry();
    const cat = (k) => caras[k].concat(bordes[k]);
    geo.setAttribute("position", new THREE.Float32BufferAttribute(cat("pos"), 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(cat("nor"), 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(cat("uv"), 2));
    geo.setAttribute("aCentro", new THREE.Float32BufferAttribute(cat("cen"), 3));
    geo.setAttribute("aSemilla", new THREE.Float32BufferAttribute(cat("sem"), 4));
    const nc = caras.pos.length / 3, nb = bordes.pos.length / 3;
    geo.addGroup(0, nc, 0);
    geo.addGroup(nc, nb, 1);
    geo.computeBoundingSphere();
    return geo;
  }

  const GLSL_FRAG = /* glsl */`
    uniform float uT, uT0, uFuerza, uEmpuje, uGiro, uArrastre, uRetraso;
    uniform vec3 uGravedad;
    uniform vec2 uImpacto;
    attribute vec3 aCentro;
    attribute vec4 aSemilla;
    mat3 vmRot(vec3 ax, float a) {
      ax = normalize(ax); float s = sin(a), c = cos(a), oc = 1.0 - c;
      return mat3(oc*ax.x*ax.x + c, oc*ax.x*ax.y + ax.z*s, oc*ax.z*ax.x - ax.y*s,
                  oc*ax.x*ax.y - ax.z*s, oc*ax.y*ax.y + c, oc*ax.y*ax.z + ax.x*s,
                  oc*ax.z*ax.x + ax.y*s, oc*ax.y*ax.z - ax.x*s, oc*ax.z*ax.z + c);
    }
    float vmTau() {
      return max(uT - uT0 - uRetraso * length(aCentro.xy - uImpacto) * (0.6 + 0.8 * aSemilla.w), 0.0);
    }
    mat3 vmGiro() {
      float giro = (aSemilla.w * 2.0 - 1.0);
      giro += sign(giro) * 0.4;
      return vmRot(aSemilla.xyz - 0.5 + vec3(0.001, 0.002, 0.003), giro * uGiro * vmTau());
    }
    vec3 vmDesp() {
      float tau = vmTau();
      vec2 rd = aCentro.xy - uImpacto; float dist = length(rd);
      vec3 dir = normalize(vec3(rd / (dist + 1e-4) * (0.7 + aSemilla.x * 0.6), uEmpuje * (0.4 + aSemilla.y)));
      float vel = uFuerza * (0.55 + aSemilla.z * 0.9) / (0.4 + dist);
      float s = (1.0 - exp(-uArrastre * tau)) / uArrastre;
      return dir * vel * s + 0.5 * uGravedad * tau * tau;
    }
  `;

  function parchearFragmentos(mat, uniformes) {
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniformes);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\n" + GLSL_FRAG)
        .replace("#include <beginnormal_vertex>", "vec3 objectNormal = vmGiro() * vec3( normal );\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3( tangent.xyz );\n#endif")
        .replace("#include <begin_vertex>", "vec3 transformed = vmGiro() * (vec3( position ) - aCentro) + aCentro + vmDesp();");
    };
    mat.customProgramCacheKey = () => "vm3d-fragmentos";
    return mat;
  }

  // ------------------------------------------------------------------ post (profundidad de campo, movimiento, bloom)
  const VERT_QUAD = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

  function crearPost(renderer, op) {
    const esc = op.resolucion || 1;
    const RW = Math.round(ANCHO * esc), RH = Math.round(ALTO * esc);
    const dt = new THREE.DepthTexture(RW, RH);
    const rtEscena = new THREE.WebGLRenderTarget(RW, RH, {
      type: THREE.HalfFloatType, samples: op.muestras === undefined ? 4 : op.muestras, depthTexture: dt,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    });
    const rtB = (div) => new THREE.WebGLRenderTarget(Math.round(ANCHO / div), Math.round(ALTO / div),
      { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const b1a = rtB(4), b1b = rtB(4), b2a = rtB(10), b2b = rtB(10);
    const camOrto = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    quad.frustumCulled = false;
    const escQuad = new THREE.Scene();
    escQuad.add(quad);

    const brillo = new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uUmbral: { value: 0.9 } },
      vertexShader: VERT_QUAD, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uUmbral; varying vec2 vUv;
        void main(){
          vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-1.0,-1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0,-1.0)).rgb
                 + texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb;
          c *= 0.25;
          if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
          float l = max(max(c.r, c.g), c.b);
          float k = smoothstep(uUmbral, uUmbral + 0.6, l);
          gl_FragColor = vec4(min(c * k, vec3(40.0)), 1.0);
        }`,
    });
    const desenfoque = new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } },
      vertexShader: VERT_QUAD, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
        void main(){
          vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270270;
          c += (texture2D(tSrc, vUv + uDir * 1.3846153846).rgb + texture2D(tSrc, vUv - uDir * 1.3846153846).rgb) * 0.3162162162;
          c += (texture2D(tSrc, vUv + uDir * 3.2307692308).rgb + texture2D(tSrc, vUv - uDir * 3.2307692308).rgb) * 0.0702702703;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const final = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: rtEscena.texture }, tDepth: { value: dt }, tBloomA: { value: b1a.texture }, tBloomB: { value: b2a.texture },
        uRes: { value: new THREE.Vector2(ANCHO, ALTO) }, uNear: { value: 0.1 }, uFar: { value: 100 },
        uFoco: { value: 8 }, uApertura: { value: 0 }, uMaxCoc: { value: 14 }, uMov: { value: 0 },
        uReproj: { value: new THREE.Matrix4() }, uBloom: { value: 0.35 }, uVineta: { value: 0.35 },
        uGrano: { value: 0.03 }, uFrame: { value: 0 },
      },
      vertexShader: VERT_QUAD, depthTest: false, depthWrite: false,
      fragmentShader: /* glsl */`
        uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tBloomA; uniform sampler2D tBloomB;
        uniform vec2 uRes; uniform float uNear, uFar, uFoco, uApertura, uMaxCoc, uMov, uBloom, uVineta, uGrano, uFrame;
        uniform mat4 uReproj;
        varying vec2 vUv;
        float zLineal(float d) { float z = d * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
        float coc(float z) { return min(uApertura * 18.0 * abs(1.0 - uFoco / z), uMaxCoc); }
        float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
        void main() {
          vec2 uv = vUv;
          vec3 c = texture2D(tColor, uv).rgb;
          float d0 = texture2D(tDepth, uv).x;
          float z0 = zLineal(d0);
          if (uApertura > 0.001) {
            float c0 = coc(z0);
            vec3 acc = c; float tot = 1.0; float r = 0.75;
            for (int i = 0; i < 220; i++) {
              if (r >= uMaxCoc) break;
              float ang = float(i) * 2.39996323;
              vec2 tc = uv + vec2(cos(ang), sin(ang)) * r / uRes;
              vec3 sc = texture2D(tColor, tc).rgb;
              float zs = zLineal(texture2D(tDepth, tc).x);
              float cs = coc(zs);
              if (zs > z0) cs = clamp(cs, 0.0, c0 * 2.0);
              float m = smoothstep(r - 0.5, r + 0.5, cs);
              acc += mix(acc / tot, sc, m); tot += 1.0;
              r += 0.9 / r;
            }
            c = acc / tot;
          }
          if (uMov > 0.001) {
            vec4 prev = uReproj * vec4(uv * 2.0 - 1.0, d0 * 2.0 - 1.0, 1.0);
            prev.xy /= prev.w;
            vec2 v = (uv - (prev.xy * 0.5 + 0.5)) * uMov;
            float lpx = length(v * uRes);
            if (lpx > 0.75) {
              v *= min(1.0, 90.0 / lpx);
              vec3 mb = vec3(0.0);
              float j = hash(gl_FragCoord.xy);
              for (int i = 0; i < 16; i++) mb += texture2D(tColor, uv + v * ((float(i) + j) / 16.0 - 0.5)).rgb;
              c = mix(c, mb / 16.0, smoothstep(0.75, 3.0, lpx));
            }
          }
          c += (texture2D(tBloomA, uv).rgb * 0.55 + texture2D(tBloomB, uv).rgb * 0.8) * uBloom;
          vec2 q = (uv - 0.5) * 2.0;
          c *= 1.0 - uVineta * smoothstep(0.35, 1.45, length(q * vec2(1.0, 0.92)));
          gl_FragColor = vec4(max(c, 0.0), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += (hash(gl_FragCoord.xy + uFrame * 17.37) - 0.5) * uGrano;
        }`,
    });

    function pasar(mat, destino) {
      quad.material = mat;
      renderer.setRenderTarget(destino);
      renderer.render(escQuad, camOrto);
    }

    // Desenfoque de movimiento en la página (render, __vm.seekMuestras): cada submuestra sale al lienzo como
    // siempre (sin grano), se copia y se suma con peso 1/n a un objetivo HalfFloat; al final se vuelca el
    // promedio con el grano del cuadro. Equivale a promediar n capturas, con una sola. Recursos perezosos.
    let ac = null;
    function recursosAcum() {
      if (ac) return ac;
      const rt = new THREE.WebGLRenderTarget(ANCHO, ALTO, { type: THREE.HalfFloatType, depthBuffer: false,
        minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      const copia = new THREE.FramebufferTexture(ANCHO, ALTO);
      copia.minFilter = copia.magFilter = THREE.NearestFilter;
      const sumar = new THREE.ShaderMaterial({
        uniforms: { tSrc: { value: copia }, uPeso: { value: 1 } },
        vertexShader: VERT_QUAD, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
        fragmentShader: `uniform sampler2D tSrc; uniform float uPeso; varying vec2 vUv;
          void main(){ gl_FragColor = vec4(texture2D(tSrc, vUv).rgb * uPeso, 1.0); }`,
      });
      const volcar = new THREE.ShaderMaterial({
        uniforms: { tSrc: { value: rt.texture }, uGrano: { value: 0 }, uFrame: { value: 0 } },
        vertexShader: VERT_QUAD, depthTest: false, depthWrite: false,
        fragmentShader: `uniform sampler2D tSrc; uniform float uGrano, uFrame; varying vec2 vUv;
          float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
          void main(){
            vec3 c = texture2D(tSrc, vUv).rgb;
            c += (hash(gl_FragCoord.xy + uFrame * 17.37) - 0.5) * uGrano;
            gl_FragColor = vec4(c, 1.0);
          }`,
      });
      ac = { rt, copia, sumar, volcar };
      return ac;
    }

    return {
      rt: rtEscena, final,
      iniciarAcum(n) {
        const a = recursosAcum();
        a.sumar.uniforms.uPeso.value = 1 / n;
        const color = new THREE.Color(), alfa = renderer.getClearAlpha();
        renderer.getClearColor(color);
        renderer.setRenderTarget(a.rt);
        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, false, false);
        renderer.setClearColor(color, alfa);
      },
      sumarAcum() {
        renderer.setRenderTarget(null);
        renderer.copyFramebufferToTexture(ac.copia);
        const auto = renderer.autoClear;
        renderer.autoClear = false;              // se suma sobre lo acumulado
        pasar(ac.sumar, ac.rt);
        renderer.autoClear = auto;
      },
      volcarAcum(frame, grano) {
        ac.volcar.uniforms.uGrano.value = grano; ac.volcar.uniforms.uFrame.value = frame;
        pasar(ac.volcar, null);
      },
      render(escena, camara, P, reproj, frame, sinGrano) {
        renderer.setRenderTarget(rtEscena);
        renderer.render(escena, camara);
        const usarBloom = P.bloom > 0.001;
        if (usarBloom) {
          brillo.uniforms.tSrc.value = rtEscena.texture;
          brillo.uniforms.uTexel.value.set(1 / RW, 1 / RH);
          brillo.uniforms.uUmbral.value = P.umbral;
          pasar(brillo, b1a);
          for (const [src, dst, dx, dy, rt] of [[b1a, b1b, 1, 0, b1a], [b1b, b1a, 0, 1, b1a]]) {
            desenfoque.uniforms.tSrc.value = src.texture;
            desenfoque.uniforms.uDir.value.set(dx / rt.width, dy / rt.height);
            pasar(desenfoque, dst);
          }
          desenfoque.uniforms.tSrc.value = b1a.texture; desenfoque.uniforms.uDir.value.set(0, 0);
          pasar(desenfoque, b2a);
          for (let k = 0; k < 2; k++) {
            for (const [src, dst, dx, dy] of [[b2a, b2b, 1, 0], [b2b, b2a, 0, 1]]) {
              desenfoque.uniforms.tSrc.value = src.texture;
              desenfoque.uniforms.uDir.value.set(dx * (1 + k) / b2a.width, dy * (1 + k) / b2a.height);
              pasar(desenfoque, dst);
            }
          }
        }
        const u = final.uniforms;
        u.uNear.value = camara.near; u.uFar.value = camara.far;
        u.uFoco.value = P._focoEfectivo; u.uApertura.value = P._aperturaEfectiva;
        u.uMaxCoc.value = P.maxDesenfoque; u.uMov.value = reproj ? 1 : 0;
        if (reproj) u.uReproj.value.copy(reproj);
        u.uBloom.value = usarBloom ? P.bloom : 0; u.uVineta.value = P.vineta; u.uGrano.value = sinGrano ? 0 : P.grano;
        u.uFrame.value = frame;
        pasar(final, null);
      },
    };
  }

  // ------------------------------------------------------------------ estilos DOM de rótulos
  function inyectarCSS() {
    if (document.getElementById("vm3d-css")) return;
    const st = document.createElement("style");
    st.id = "vm3d-css";
    st.textContent = `
      .vm3d-lienzo { position: absolute; left: 0; top: 0; width: ${ANCHO}px; height: ${ALTO}px; display: block; z-index: 0; }
      .vm3d-guias { position: absolute; left: 0; top: 0; width: ${ANCHO}px; height: ${ALTO}px; z-index: 5; pointer-events: none; overflow: visible; }
      .vm3d-rotulo { position: absolute; left: 0; top: 0; z-index: 6; white-space: nowrap; pointer-events: none;
        font: 600 48px/1 "Outfit", sans-serif; letter-spacing: 0.08em; text-transform: uppercase; color: #fff;
        text-shadow: 0 2px 14px rgba(0,0,0,0.75), 0 0 2px rgba(0,0,0,0.6); will-change: transform, opacity; }
      .vm3d-rotulo::before { content: ""; position: absolute; inset: -26px -40px; z-index: -1;
        background: radial-gradient(closest-side, rgba(4,5,8,0.72), rgba(4,5,8,0.45) 55%, rgba(4,5,8,0)); }
      .vm3d-rotulo.pildora { padding: 12px 22px; border-radius: 999px; background: rgba(16,18,24,0.72);
        border: 2px solid rgba(255,255,255,0.55); text-shadow: none; letter-spacing: 0.04em; }
    `;
    document.head.appendChild(st);
  }

  // ================================================================== crear
  function crear(op) {
    op = op || {};
    inyectarCSS();
    const lienzo = document.getElementById("lienzo") || document.body;
    let canvas = typeof op.canvas === "string" ? document.querySelector(op.canvas) : op.canvas;
    if (!canvas) {
      canvas = document.createElement("canvas");
      lienzo.insertBefore(canvas, lienzo.firstChild);
    }
    canvas.classList.add("vm3d-lienzo");
    canvas.width = ANCHO; canvas.height = ALTO;

    const P = Object.assign({ apertura: 0, foco: null, maxDesenfoque: 14, movimiento: 0.5, bloom: 0.35, umbral: 0.9,
      vineta: 0.35, grano: 0.03, exposicion: op.exposicion === undefined ? 1 : op.exposicion },
    typeof op.post === "object" ? op.post : {});
    const conPost = op.post !== false;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !conPost, alpha: false, preserveDrawingBuffer: true,
      powerPreference: "high-performance", stencil: false });
    renderer.setPixelRatio(1);
    renderer.setSize(ANCHO, ALTO, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const TONOS = { neutral: THREE.NeutralToneMapping, aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping, ninguno: THREE.NoToneMapping };
    renderer.toneMapping = TONOS[op.tonos || "neutral"] || THREE.NeutralToneMapping;
    renderer.toneMappingExposure = P.exposicion;
    renderer.shadowMap.enabled = op.sombras !== false;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const escena = new THREE.Scene();
    const entornoEstudio = crearEntorno(renderer, op.entorno);
    const intensidadEstudio = (op.entorno && op.entorno.intensidad !== undefined) ? op.entorno.intensidad : 1;
    escena.environment = entornoEstudio;
    escena.environmentIntensity = intensidadEstudio;
    let texFondo = null;
    const ponerFondo = (f) => {
      if (texFondo) texFondo.dispose();
      texFondo = textura(ANCHO, ALTO, dibujarFondo(f), { lectura: true });
      escena.background = texFondo;
    };
    ponerFondo(op.fondo);

    const camara = new THREE.PerspectiveCamera(op.fov || 32, ANCHO / ALTO, op.cerca || 0.1, op.lejos || 120);
    const camPrev = camara.clone();
    const post = conPost ? crearPost(renderer, op) : null;

    // ---------------------------------------------------------------- cámara
    const DEF = { mx: 0, my: 0, mz: 0, az: 0, el: 12, dist: 8, fov: op.fov || 32, rol: 0, ex: 0, ey: 0, foco: null, apertura: null };
    const cam = Object.assign({}, DEF);
    let claves = null, plOp = null, tembl = null;

    function normalizar(k, previa) {
      const e = Object.assign({}, previa || DEF);
      if (k.mira) { const m = v3(k.mira); e.mx = m.x; e.my = m.y; e.mz = m.z; }
      if (k.pos) {
        const d = v3(k.pos).sub(new THREE.Vector3(e.mx, e.my, e.mz));
        e.dist = Math.max(d.length(), 1e-3);
        e.el = Math.asin(clamp(d.y / e.dist, -1, 1)) / GRAD;
        let az = Math.atan2(d.x, d.z) / GRAD;
        if (previa) { while (az - previa.az > 180) az -= 360; while (az - previa.az < -180) az += 360; }
        e.az = az;
      }
      for (const c of ["az", "el", "dist", "fov", "rol", "foco", "apertura"]) if (k[c] !== undefined) e[c] = k[c];
      if (k.encuadre) { e.ex = k.encuadre[0] || 0; e.ey = k.encuadre[1] || 0; }
      e.t = k.t || 0; e.curva = k.curva;
      // Corte seco: se lleva a la mitad entre dos cuadros, donde ninguna muestra del desenfoque del render
      // (±1/120 s alrededor de cada cuadro) lo cruza; así no se mezclan los dos planos en un cuadro.
      if (k.curva === "corte" && W.VM && VM.fps) e.t = (Math.round(e.t * VM.fps - 0.5) + 0.5) / VM.fps;
      return e;
    }

    function plano(lista, opciones) {
      if (!Array.isArray(lista) || !lista.length) { claves = null; return; }
      const orden = lista.slice().sort((a, b) => (a.t || 0) - (b.t || 0));
      claves = [];
      for (const k of orden) claves.push(normalizar(k, claves[claves.length - 1]));
      plOp = opciones || {};
      tembl = null;
      if (plOp.temblor) {
        const s = plOp.temblor.semilla || 3;
        tembl = { amp: plOp.temblor.amp === undefined ? 0.25 : plOp.temblor.amp, frec: plOp.temblor.frec || 0.8,
          az: ruido(s), el: ruido(s + 17), rol: ruido(s + 31), d: ruido(s + 47) };
      }
    }

    const CAMPOS = ["mx", "my", "mz", "az", "el", "dist", "fov", "rol", "ex", "ey"];
    function evaluar(t) {
      if (!claves) return Object.assign({}, cam);
      const n = claves.length;
      let e;
      if (t <= claves[0].t || n === 1) e = Object.assign({}, claves[0]);
      else if (t >= claves[n - 1].t) e = Object.assign({}, claves[n - 1]);
      else {
        let i = 0;
        while (i < n - 2 && t >= claves[i + 1].t) i++;
        const a = claves[i], b = claves[i + 1];
        const u0 = (t - a.t) / Math.max(b.t - a.t, 1e-6);
        e = {};
        if (b.curva === "continua") {
          // la curva no mira más allá de un corte (cada plano se suaviza solo con sus claves)
          let p0 = claves[Math.max(i - 1, 0)], p3 = claves[Math.min(i + 2, n - 1)];
          if (a.curva === "corte") p0 = a;
          if (p3.curva === "corte") p3 = b;
          for (const c of CAMPOS) e[c] = catmull(p0[c], a[c], b[c], p3[c], u0);
        } else {
          const u = curva(b.curva)(u0);
          for (const c of CAMPOS) e[c] = mezcla(a[c], b[c], u);
        }
        const u = b.curva === "continua" ? u0 : curva(b.curva)(u0);
        const fa = a.foco === null ? a.dist : a.foco, fb = b.foco === null ? b.dist : b.foco;
        e.foco = (a.foco === null && b.foco === null) ? null : mezcla(fa, fb, u);
        const pa = a.apertura === null ? P.apertura : a.apertura, pb = b.apertura === null ? P.apertura : b.apertura;
        e.apertura = (a.apertura === null && b.apertura === null) ? null : mezcla(pa, pb, u);
      }
      if (plOp && plOp.deriva) {
        const d = plOp.deriva;
        e.az += (d.az || 0) * t; e.el += (d.el || 0) * t; e.dist += (d.dist || 0) * t; e.fov += (d.fov || 0) * t;
      }
      if (tembl) {
        const tt = t * tembl.frec;
        e.az += tembl.az(tt) * tembl.amp; e.el += tembl.el(tt) * tembl.amp * 0.7;
        e.rol += tembl.rol(tt) * tembl.amp * 0.5; e.dist *= 1 + tembl.d(tt) * tembl.amp * 0.004;
      }
      return e;
    }

    function colocar(c, e) {
      const el = clamp(e.el, -89, 89) * GRAD, az = e.az * GRAD, dist = Math.max(e.dist, 1e-3);
      c.position.set(e.mx + dist * Math.cos(el) * Math.sin(az), e.my + dist * Math.sin(el), e.mz + dist * Math.cos(el) * Math.cos(az));
      c.up.set(0, 1, 0);
      c.lookAt(e.mx, e.my, e.mz);
      if (e.rol) c.rotateZ(e.rol * GRAD);
      c.fov = e.fov;
      if (e.ex || e.ey) c.setViewOffset(ANCHO, ALTO, -e.ex, -e.ey, ANCHO, ALTO);
      else if (c.view) c.clearViewOffset();
      c.updateProjectionMatrix();
      c.updateMatrixWorld(true);
    }

    // ---------------------------------------------------------------- animables y DOM
    const animables = [];
    const alCuadro = [];
    let guias = null;
    function capaGuias() {
      if (guias) return guias;
      guias = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      guias.setAttribute("class", "vm3d-guias");
      guias.setAttribute("viewBox", `0 0 ${ANCHO} ${ALTO}`);
      lienzo.appendChild(guias);
      return guias;
    }

    const _v = new THREE.Vector3();
    function aPantalla(p, desp) {
      if (p && p.isObject3D) {
        _v.set(0, 0, 0);
        if (desp) _v.set(desp[0] || 0, desp[1] || 0, desp[2] || 0);
        p.updateWorldMatrix(true, false);
        _v.applyMatrix4(p.matrixWorld);
      } else {
        _v.copy(v3(p));
        if (desp) _v.add(v3(desp));
      }
      _v.project(camara);
      return { x: (_v.x + 1) / 2 * ANCHO, y: (1 - _v.y) / 2 * ALTO, visible: _v.z > -1 && _v.z < 1 };
    }

    const V = {
      THREE, renderer, escena, camara, post: P, cam,
      agregar(...objs) { for (const o of objs) escena.add(o); return objs[0]; },
      cuadro(fn) { alCuadro.push(fn); },
      plano, aPantalla,
      // Distancia de cámara para que un objeto de `ancho` unidades ocupe la fracción `ocupa` del ANCHO del
      // cuadro vertical (con fov vertical `fov`). En 9:16 el campo horizontal es ~0,56 del vertical.
      encajar(ancho, ocupa, fov) {
        const f = (fov || camara.fov) * GRAD;
        const hfov = 2 * Math.atan(Math.tan(f / 2) * ANCHO / ALTO);
        return (ancho / (ocupa || 0.75)) / (2 * Math.tan(hfov / 2));
      },
      fondo(f) { ponerFondo(f); },
      niebla(color, cerca, lejos) { escena.fog = new THREE.Fog(col(color), cerca, lejos); return escena.fog; },
      material, mezclarMaterial, textura, texturas, formaRedondeada,
      curva, ruido,

      texturaViva(ancho, alto, dibujar) {
        const tx = textura(ancho, alto, (c, w, h) => dibujar(c, w, h, 0));
        const cv = tx.userData.canvas, ctx = cv.getContext("2d");
        animables.push({ actualizar(t) { ctx.clearRect(0, 0, ancho, alto); dibujar(ctx, ancho, alto, t); tx.needsUpdate = true; } });
        return tx;
      },

      caja(w, h, d, o) {
        o = o || {};
        const geo = geoCajaRedondeada(w, h, d, o.radio === undefined ? Math.min(w, h, d) * 0.12 : o.radio, o.segmentos || 4);
        return malla(geo, o.materiales || o.material, o.sombras);
      },
      placa(w, d, grosor, o) {
        o = o || {};
        return V.caja(w, grosor, d, Object.assign({ radio: Math.min(grosor * 0.45, w * 0.1, d * 0.1) }, o));
      },
      cilindro(r, h, o) {
        o = o || {};
        return malla(geoCilindro(r, h, o.bisel, o.segmentos), o.material, o.sombras);
      },
      disco(r, grosor, o) {
        o = o || {};
        const g = new THREE.Group();
        const cuerpo = malla(geoCilindro(r, grosor, o.bisel === undefined ? grosor * 0.3 : o.bisel, o.segmentos), o.material, o.sombras);
        g.add(cuerpo);
        if (o.materialCara) {
          const cara = new THREE.Mesh(new THREE.CircleGeometry(r * 0.985, o.segmentos || 72), o.materialCara);
          cara.rotation.x = -Math.PI / 2; cara.position.y = grosor / 2 + 0.002; cara.receiveShadow = true;
          g.add(cara); g.userData.cara = cara;
        }
        g.userData.cuerpo = cuerpo;
        return g;
      },
      extruir(forma, o) {
        o = o || {};
        const b = o.bisel === undefined ? 0.04 : o.bisel;
        const geo = new THREE.ExtrudeGeometry(forma, { depth: o.profundidad || 0.2, bevelEnabled: b > 0, bevelThickness: b,
          bevelSize: b, bevelSegments: 5, curveSegments: 32 });
        geo.center();
        return malla(geo, o.material, o.sombras);
      },

      luces(preset, o) {
        o = o || {};
        const obj = v3(o.objetivo);
        const k = o.intensidad === undefined ? 1 : o.intensidad;
        const alcance = o.alcance || 5;
        const PRE = {
          estudio: { amb: [0xdfe6f2, 0x16130f, 0.35], clave: [0xfff4e6, 2.6, [-4, 7, 5]], rel: [0xcfdcff, 0.7, [5, 2, 4]], con: [0xffffff, 2.2, [2, 4, -6]] },
          producto: { amb: [0xe8eef8, 0x1a1a1a, 0.45], clave: [0xffffff, 2.2, [-3, 8, 4]], rel: [0xffffff, 1.0, [5, 3, 5]], con: [0xdfe9ff, 3.0, [-1, 5, -6]] },
          dramatica: { amb: [0x8090b0, 0x0a0806, 0.12], clave: [0xffe2bf, 3.4, [-6, 4, 2]], rel: [0x6f8cff, 0.25, [5, 1, 4]], con: [0xffb36b, 4.0, [3, 3, -6]] },
          contraluz: { amb: [0x9aa6c0, 0x0a0a0a, 0.15], clave: [0xffffff, 0.9, [-2, 5, 6]], rel: [0x9fb6ff, 0.3, [4, 1, 3]], con: [0xffd9a8, 6.0, [0, 3, -7]] },
          foco: { amb: [0xb0b8c8, 0x0a0a0a, 0.12], clave: [0xffffff, 0.6, [-3, 6, 5]], rel: [0xbfd0ff, 0.3, [4, 2, 4]], con: [0xffd2a0, 2.0, [0, 4, -6]] },
        };
        const p = PRE[preset || "estudio"] || PRE.estudio;
        const g = new THREE.Group(); g.name = "luces-" + (preset || "estudio");
        const ambiente = new THREE.HemisphereLight(col(p.amb[0]), col(p.amb[1]), p.amb[2] * k);
        const dir = (c, i, pos, sombra) => {
          const l = new THREE.DirectionalLight(col(o.color && sombra ? o.color : c), i * k);
          l.position.set(obj.x + pos[0], obj.y + pos[1], obj.z + pos[2]);
          l.target.position.copy(obj);
          g.add(l, l.target);
          if (sombra && op.sombras !== false) {
            l.castShadow = true;
            l.shadow.mapSize.set(4096, 4096);
            const sc = l.shadow.camera;
            sc.left = -alcance; sc.right = alcance; sc.top = alcance; sc.bottom = -alcance; sc.near = 0.5; sc.far = 40;
            l.shadow.bias = -0.0003; l.shadow.normalBias = 0.015; l.shadow.radius = 2.5; l.shadow.blurSamples = 16;
          }
          return l;
        };
        const res = { grupo: g, ambiente };
        g.add(ambiente);
        res.clave = dir(p.clave[0], p.clave[1], p.clave[2], preset !== "foco");
        res.relleno = dir(p.rel[0], p.rel[1], p.rel[2], false);
        res.contra = dir(p.con[0], p.con[1], p.con[2], false);
        if (preset === "foco") {
          const f = new THREE.SpotLight(col(o.color || 0xfff3e2), 90 * k, 30, 26 * GRAD, 0.65, 1.4);
          f.position.set(obj.x + 0.6, obj.y + 8, obj.z + 1.5);
          f.target.position.copy(obj);
          if (op.sombras !== false) {
            f.castShadow = true; f.shadow.mapSize.set(2048, 2048); f.shadow.bias = -0.0003; f.shadow.radius = 5;
            f.shadow.normalBias = 0.02; f.shadow.camera.near = 1; f.shadow.camera.far = 30;
          }
          g.add(f, f.target);
          res.foco = f;
        }
        escena.add(g);
        return res;
      },

      halo(o) {
        o = o || {};
        const m = new THREE.SpriteMaterial({ map: texRadial(), color: col(o.color, 0xffb070).multiplyScalar(o.intensidad === undefined ? 1 : o.intensidad),
          blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
        const s = new THREE.Sprite(m);
        const tam = o.tam || 8;
        s.scale.set(tam, tam, 1);
        s.position.copy(v3(o.pos, new THREE.Vector3(0, 0, -3)));
        s.renderOrder = -1;
        escena.add(s);
        return s;
      },

      sombraContacto(o) {
        o = o || {};
        const m = new THREE.Mesh(new THREE.PlaneGeometry(o.ancho || 3, o.fondo || 2),
          new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: texRadial(), transparent: true,
            opacity: o.opacidad === undefined ? 0.7 : o.opacidad, depthWrite: false }));
        m.rotation.x = -Math.PI / 2;
        m.position.copy(v3(o.pos));
        m.position.y += 0.003;
        m.renderOrder = 1;
        escena.add(m);
        return m;
      },

      suelo(o) {
        o = o || {};
        const tam = o.tam || 60;
        const mat = o.soloSombra === false
          ? (o.material || material("mate", { color: o.color || 0x15171c, roughness: 0.75 }))
          : new THREE.ShadowMaterial({ opacity: o.opacidad === undefined ? 0.45 : o.opacidad });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam), mat);
        m.rotation.x = -Math.PI / 2;
        m.position.y = o.y || 0;
        m.receiveShadow = true;
        escena.add(m);
        return m;
      },

      polvo(o) {
        o = o || {};
        const n = o.n || 160, r = VM.aleatorio(o.semilla || 11);
        const caja = o.caja || [9, 14, 8], c = v3(o.centro);
        const base = new Float32Array(n * 3), fase = new Float32Array(n * 4);
        for (let i = 0; i < n; i++) {
          base[i * 3] = c.x + (r() - 0.5) * caja[0];
          base[i * 3 + 1] = c.y + (r() - 0.5) * caja[1];
          base[i * 3 + 2] = c.z + (r() - 0.5) * caja[2];
          for (let k = 0; k < 4; k++) fase[i * 4 + k] = r();
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(base, 3));
        geo.setAttribute("aFase", new THREE.BufferAttribute(fase, 4));
        const mat = new THREE.ShaderMaterial({
          uniforms: { uT: { value: 0 }, uTam: { value: o.tam || 5 }, uColor: { value: col(o.color, 0xffe2b8) },
            uOpacidad: { value: o.opacidad === undefined ? 0.7 : o.opacidad }, uDeriva: { value: o.deriva === undefined ? 0.25 : o.deriva } },
          transparent: true, depthWrite: true, blending: THREE.AdditiveBlending,
          vertexShader: `uniform float uT, uTam, uDeriva; attribute vec4 aFase; varying float vA;
            void main(){
              vec3 p = position + vec3(sin(uT * (0.13 + aFase.x * 0.2) + aFase.y * 6.283),
                                       sin(uT * (0.11 + aFase.z * 0.15) + aFase.w * 6.283) + uT * 0.04 * (aFase.x - 0.3),
                                       cos(uT * (0.09 + aFase.w * 0.2) + aFase.x * 6.283)) * uDeriva;
              vec4 mv = modelViewMatrix * vec4(p, 1.0);
              gl_Position = projectionMatrix * mv;
              gl_PointSize = uTam * (0.45 + aFase.z * 1.1) * 10.0 / max(-mv.z, 0.5);
              vA = 0.3 + 0.7 * (0.5 + 0.5 * sin(uT * (0.8 + aFase.w * 2.2) + aFase.x * 6.283));
            }`,
          fragmentShader: `uniform vec3 uColor; uniform float uOpacidad; varying float vA;
            void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d);
              if (a * vA * uOpacidad < 0.04) discard;
              gl_FragColor = vec4(uColor, a * vA * uOpacidad); }`,
        });
        const pts = new THREE.Points(geo, mat);
        pts.frustumCulled = false;
        escena.add(pts);
        animables.push({ actualizar(t) { mat.uniforms.uT.value = t; } });
        return pts;
      },

      particulas(o) {
        o = o || {};
        const n = o.n || 60, r = VM.aleatorio(o.semilla || 13);
        const formas = {
          esquirla: () => { const g = new THREE.TetrahedronGeometry(0.5); g.scale(1, 0.18, 0.7); return g; },
          cubo: () => new THREE.BoxGeometry(0.6, 0.6, 0.6),
          esfera: () => new THREE.IcosahedronGeometry(0.4, 1),
        };
        const geo = (formas[o.forma || "esquirla"] || formas.esquirla)();
        const mesh = new THREE.InstancedMesh(geo, o.material || material("oro"), n);
        mesh.frustumCulled = false;
        mesh.castShadow = false;
        const origen = v3(o.origen), dir0 = v3(o.direccion, new THREE.Vector3(0, 1, 0)).normalize();
        const cono = o.cono === undefined ? 1 : o.cono;
        const vel = o.velocidad || [2, 5], tam = o.tam || [0.04, 0.12];
        const grav = v3(o.gravedad, new THREE.Vector3(0, -4, 0));
        const giro = o.giro === undefined ? 6 : o.giro, vida = o.vida || 3, t0 = o.t0 || 0, ret = o.retraso || 0;
        const arrastre = o.arrastre === undefined ? 0.8 : o.arrastre;
        const datos = [];
        for (let i = 0; i < n; i++) {
          const rnd = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize();
          const d = dir0.clone().lerp(rnd, cono).normalize();
          datos.push({ d, v: mezcla(vel[0], vel[1], r()), eje: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(),
            w: (r() - 0.5) * 2 * giro, s: mezcla(tam[0], tam[1], r()), dt: r() * ret, rot0: r() * 6.28 });
        }
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
        const act = (t) => {
          for (let i = 0; i < n; i++) {
            const D = datos[i], tau = t - t0 - D.dt;
            if (tau < 0) { m4.makeScale(0, 0, 0); mesh.setMatrixAt(i, m4); continue; }
            const k = arrastre > 0 ? (1 - Math.exp(-arrastre * tau)) / arrastre : tau;
            p.copy(origen).addScaledVector(D.d, D.v * k).addScaledVector(grav, 0.5 * tau * tau);
            q.setFromAxisAngle(D.eje, D.rot0 + D.w * tau);
            const f = D.s * (1 - suave(vida * 0.65, vida, tau)) * suave(0, 0.06, tau);
            s.set(f, f, f);
            mesh.setMatrixAt(i, m4.compose(p, q, s));
          }
          mesh.instanceMatrix.needsUpdate = true;
        };
        act(0);
        animables.push({ actualizar: act });
        escena.add(mesh);
        return mesh;
      },

      estallido(o) {
        o = o || {};
        const geo = geoFracturada(o);
        const uni = {
          uT: { value: 0 }, uT0: { value: o.t0 === undefined ? 1 : o.t0 }, uFuerza: { value: o.fuerza === undefined ? 1.6 : o.fuerza },
          uEmpuje: { value: o.empuje === undefined ? 0.9 : o.empuje }, uGiro: { value: o.giro === undefined ? 4 : o.giro },
          uArrastre: { value: o.arrastre === undefined ? 0.9 : o.arrastre }, uRetraso: { value: o.retraso === undefined ? 0.05 : o.retraso },
          uGravedad: { value: new THREE.Vector3() }, uImpacto: { value: new THREE.Vector2(...(o.impacto || [0, 0])) },
        };
        const cara = o.material || material("plastico", { map: o.mapa || null, side: THREE.FrontSide });
        if (o.mapa && !o.material) cara.map = o.mapa;
        const borde = o.materialBorde || material("mate", { color: o.colorBorde || 0xdedede, roughness: 0.5 });
        parchearFragmentos(cara, uni); parchearFragmentos(borde, uni);
        const m = new THREE.Mesh(geo, [cara, borde]);
        m.frustumCulled = false;
        m.castShadow = false; m.receiveShadow = false;
        const gMundo = v3(o.gravedad, new THREE.Vector3(0, -5, 0));
        const qi = new THREE.Quaternion(), sw = new THREE.Vector3();
        animables.push({ actualizar(t) {
          uni.uT.value = t;
          m.updateWorldMatrix(true, false);
          m.getWorldQuaternion(qi).invert();
          m.getWorldScale(sw);
          uni.uGravedad.value.copy(gMundo).applyQuaternion(qi).divide(sw);
        } });
        m.userData.uniformes = uni;
        return m;
      },

      destello(o) {
        o = o || {};
        const t0 = o.t || 0, dur = o.dur || 0.6, tam = o.tam || 6;
        const s = V.halo({ pos: o.pos, color: o.color || 0xfff0d8, tam, intensidad: 0 });
        s.renderOrder = 10;
        const luz = o.luz === false ? null : new THREE.PointLight(col(o.color || 0xfff0d8), 0, 20, 2);
        if (luz) { luz.position.copy(s.position); escena.add(luz); }
        const base = col(o.color || 0xfff0d8);
        const intensidad = (t) => {
          const u = t - t0;
          if (u < -0.04 || u > dur * 2) return 0;
          return u < 0 ? (u + 0.04) / 0.04 : Math.exp(-u / (dur * 0.35));
        };
        animables.push({ actualizar(t) {
          const k = intensidad(t);
          s.material.color.copy(base).multiplyScalar(k * (o.intensidad || 3));
          const e = tam * (0.6 + 0.8 * clamp((t - t0) / dur + 0.3, 0, 1.5));
          s.scale.set(e, e, 1);
          s.visible = k > 0.001;
          if (luz) luz.intensity = k * (o.luzIntensidad || 60);
        } });
        return intensidad;
      },

      rotulo(o) {
        o = o || {};
        const svg = capaGuias();
        const ns = "http://www.w3.org/2000/svg";
        const linea = document.createElementNS(ns, "line");
        const punto = document.createElementNS(ns, "circle");
        const color = o.color || "#ffffff";
        linea.setAttribute("stroke", color); linea.setAttribute("stroke-width", o.grosor || 3);
        linea.setAttribute("stroke-linecap", "round"); linea.setAttribute("opacity", "0.85");
        punto.setAttribute("r", "8"); punto.setAttribute("fill", color);
        punto.setAttribute("stroke", "rgba(0,0,0,0.35)"); punto.setAttribute("stroke-width", "3");
        svg.appendChild(linea); svg.appendChild(punto);
        const el = document.createElement("div");
        el.className = "vm3d-rotulo" + (o.clase ? " " + o.clase : "");
        el.setAttribute("data-importante", "");
        el.textContent = o.texto || "";
        if (o.color) el.style.color = o.color;
        lienzo.appendChild(el);
        const desde = o.desde || 0, hasta = o.hasta === undefined ? Infinity : o.hasta;
        const sep = 18;
        const z = VM.zona, xMin = Math.max(z.x_min, 60) + 6, xMax = z.x_max - 6;
        const item = { el, linea, punto, actualizar(t) {
          const a = aPantalla(o.ancla, o.desplazamientoAncla);
          const fin = o.en ? { x: o.en[0], y: o.en[1] } : { x: a.x + ((o.desplazamiento || [160, -120])[0]), y: a.y + ((o.desplazamiento || [160, -120])[1]) };
          const u = curva("power3.out")(clamp((t - desde) / 0.45, 0, 1));
          const salida = hasta === Infinity ? 1 : 1 - suave(hasta - 0.25, hasta, t);
          const vis = a.visible && t >= desde && salida > 0.001;
          const lx = a.x + (fin.x - a.x) * u, ly = a.y + (fin.y - a.y) * u;
          linea.setAttribute("x1", a.x.toFixed(1)); linea.setAttribute("y1", a.y.toFixed(1));
          linea.setAttribute("x2", lx.toFixed(1)); linea.setAttribute("y2", ly.toFixed(1));
          linea.style.opacity = vis ? 0.85 * salida : 0;
          const pu = curva("back.out(3)")(clamp((t - desde) / 0.25, 0, 1));
          punto.setAttribute("cx", a.x.toFixed(1)); punto.setAttribute("cy", a.y.toFixed(1));
          punto.setAttribute("r", (8 * pu).toFixed(2));
          punto.style.opacity = vis ? salida : 0;
          const ow = el.offsetWidth, oh = el.offsetHeight;
          // el texto va del lado opuesto al ancla, para que la línea no pase por debajo de las letras
          let lado = o.lado || "auto";
          if (lado === "auto") {
            const dx = fin.x - a.x, dy = fin.y - a.y;
            lado = Math.abs(dy) > Math.abs(dx) * 1.6 ? (dy < 0 ? "arriba" : "abajo") : (dx >= 0 ? "der" : "izq");
          }
          let x, y;
          if (lado === "izq") { x = fin.x - sep - ow; y = fin.y - oh / 2; }
          else if (lado === "arriba") { x = fin.x - ow / 2; y = fin.y - sep - oh; }
          else if (lado === "abajo") { x = fin.x - ow / 2; y = fin.y + sep; }
          else { x = fin.x + sep; y = fin.y - oh / 2; }
          x = clamp(x, xMin, Math.max(xMin, xMax - ow));
          y = clamp(y, z.y_min + 4, Math.max(z.y_min + 4, z.y_max - oh - 4));
          const ut = curva("power3.out")(clamp((t - desde - 0.22) / 0.35, 0, 1));
          const dx = (lado === "izq" ? 1 : lado === "der" ? -1 : 0) * (1 - ut) * 24;
          el.style.transform = `translate(${(x + dx).toFixed(1)}px, ${y.toFixed(1)}px)`;
          el.style.opacity = vis ? (ut * salida).toFixed(3) : "0";
          el.style.visibility = vis && ut > 0.001 ? "visible" : "hidden";
        } };
        rotulos.push(item);
        return item;
      },

      anillo(o) {
        o = o || {};
        const svg = capaGuias();
        const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        const R = o.radio || 90;
        c.setAttribute("r", R); c.setAttribute("fill", "none");
        c.setAttribute("stroke", o.color || "#f2c25e"); c.setAttribute("stroke-width", o.grosor || 5);
        const L = 2 * Math.PI * R;
        c.setAttribute("stroke-dasharray", L.toFixed(1));
        svg.appendChild(c);
        const desde = o.desde || 0, hasta = o.hasta === undefined ? Infinity : o.hasta;
        const item = { el: c, actualizar(t) {
          const a = aPantalla(o.ancla, o.desplazamientoAncla);
          const u = curva("power2.inOut")(clamp((t - desde) / 0.5, 0, 1));
          const salida = hasta === Infinity ? 1 : 1 - suave(hasta - 0.25, hasta, t);
          c.setAttribute("cx", a.x.toFixed(1)); c.setAttribute("cy", a.y.toFixed(1));
          c.setAttribute("stroke-dashoffset", (L * (1 - u)).toFixed(1));
          c.setAttribute("transform", `rotate(-90 ${a.x.toFixed(1)} ${a.y.toFixed(1)})`);
          c.style.opacity = t >= desde && a.visible ? salida : 0;
        } };
        rotulos.push(item);
        return item;
      },
    };
    const rotulos = [];
    // V.previo(fn): fn(t, estadoCamara) corre con todo el cuadro ya posicionado (cámara, animables, matrices),
    // justo antes del render principal. Para renders auxiliares (cámaras de seguridad, miniaturas) que deben
    // ver exactamente el mismo instante. Lo usa motor/vm-utileria.js.
    const previos = [];
    V.previo = (fn) => { previos.push(fn); };
    V.texRadial = texRadial;

    // ---------------------------------------------------------------- recursos locales
    V.cargarTextura = cargarTextura;
    V.materialPBR = materialPBR;
    V.uvCaja = uvCaja;
    V.erroresCarga = erroresCarga;
    preparadores.push(() => subirTexturas(renderer, escena, camara));

    // V.entornoHDR("assets/hdri/x.hdr", {fondo: false | true | 0…1 (desenfoque), intensidad: 1, rotacion: 0 (grados)})
    // → {rotacion, listo}. El PMREM se genera una sola vez al cargar; `rotacion` es animable (VM.tl.to(h, {rotacion})).
    // V.entornoEstudio() vuelve al entorno procedural y al degradado de fondo.
    let hdrActual = null, rtHDR = null, eqHDR = null;
    const hdrAnimable = { actualizar() {
      if (!hdrActual) return;
      const r = hdrActual.rotacion * GRAD;
      escena.environmentRotation.set(0, r, 0);
      escena.backgroundRotation.set(0, r, 0);
    } };
    animables.push(hdrAnimable);
    const soltarHDR = () => { if (rtHDR) rtHDR.dispose(); if (eqHDR) eqHDR.dispose(); rtHDR = eqHDR = null; };
    V.entornoEstudio = () => {
      hdrActual = null; soltarHDR();
      escena.environment = entornoEstudio; escena.environmentIntensity = intensidadEstudio;
      escena.background = texFondo; escena.backgroundBlurriness = 0; escena.backgroundIntensity = 1;
      escena.environmentRotation.set(0, 0, 0); escena.backgroundRotation.set(0, 0, 0);
    };
    V.entornoHDR = (ruta, o) => {
      o = o || {};
      const h = { rotacion: o.rotacion || 0, ruta };
      h.listo = registrar(ruta, leerBinario(resolverRuta(ruta)).then((buf) => {
        const eq = leerRGBE(buf);
        const pm = new THREE.PMREMGenerator(renderer);
        const rt = pm.fromEquirectangular(eq);
        pm.dispose();
        soltarHDR();
        rtHDR = rt; eqHDR = eq; hdrActual = h;
        const inten = o.intensidad === undefined ? 1 : o.intensidad;
        escena.environment = rt.texture;
        escena.environmentIntensity = inten;
        if (o.fondo) {
          escena.background = eq;
          escena.backgroundBlurriness = typeof o.fondo === "number" ? o.fondo : 0;
          escena.backgroundIntensity = o.intensidadFondo === undefined ? inten : o.intensidadFondo;
        }
      }));
      return h;
    };

    // V.cargarModelo("assets/modelos/x.glb", {escala: 1, apoyo: "suelo" | "centro" | null, centrar: true, sombras: true})
    // → THREE.Group (se rellena al cargar; ya se puede posicionar y animar). .animar(nombre|indice|"todas", {t0, vel,
    // bucle}) reproduce un clip glTF como función del tiempo de la escena (mixer.setTime, sin reloj real).
    // .userData.animaciones = nombres de los clips; .listo = promesa.
    V.cargarModelo = (ruta, o) => {
      o = o || {};
      const grupo = new THREE.Group();
      grupo.name = ruta;
      grupo.userData.animaciones = [];
      const est = { mixer: null, clips: [], pedido: null, aplicado: false };
      grupo.animar = (cual, op) => { est.pedido = Object.assign({ cual: cual === undefined ? "todas" : cual }, op || {}); est.aplicado = false; return grupo; };
      const aplicar = () => {
        const p = est.pedido;
        est.mixer.stopAllAction();
        let sel = est.clips;
        if (p.cual !== "todas") {
          sel = [typeof p.cual === "number" ? est.clips[p.cual] : est.clips.find((c) => c.name === p.cual)].filter(Boolean);
          if (!sel.length) console.error(`[VM3D] ${ruta}: no existe la animación "${p.cual}". Hay: ${est.clips.map((c) => c.name).join(", ") || "(ninguna)"}`);
        }
        for (const c of sel) {
          const a = est.mixer.clipAction(c);
          a.setLoop(p.bucle === false ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
          a.clampWhenFinished = true;
          a.play();
        }
        est.aplicado = true;
      };
      animables.push({ actualizar(t) {
        if (!est.mixer || !est.pedido) return;
        if (!est.aplicado) aplicar();
        est.mixer.setTime(Math.max(0, (t - (est.pedido.t0 || 0)) * (est.pedido.vel === undefined ? 1 : est.pedido.vel)));
      } });
      grupo.listo = registrar(ruta, (async () => {
        const url = resolverRuta(ruta);
        if (!THREE.GLTFLoader) throw new Error("este three.global.js no incluye GLTFLoader (ver motor/API.md, «Modelos»)");
        const buf = await leerBinario(url);
        const gltf = await new Promise((ok, mal) => new THREE.GLTFLoader().parse(buf, url.slice(0, url.lastIndexOf("/") + 1), ok, mal));
        const cont = gltf.scene;
        const sombras = o.sombras !== false;
        cont.traverse((m) => {
          if (!m.isMesh) return;
          m.castShadow = sombras; m.receiveShadow = sombras;
          if (m.isSkinnedMesh) m.frustumCulled = false;
          for (const mat of [].concat(m.material)) if (mat && mat.map) mat.map.anisotropy = Math.max(mat.map.anisotropy, 8);
        });
        cont.scale.multiplyScalar(o.escala || 1);
        cont.updateMatrixWorld(true);
        const caja = new THREE.Box3().setFromObject(cont), c = caja.getCenter(new THREE.Vector3());
        const apoyo = o.apoyo === undefined ? "suelo" : o.apoyo;
        if (apoyo === "centro") cont.position.sub(c);
        else if (apoyo === "suelo") cont.position.set(cont.position.x - (o.centrar === false ? 0 : c.x), cont.position.y - caja.min.y, cont.position.z - (o.centrar === false ? 0 : c.z));
        grupo.add(cont);
        grupo.userData.animaciones = gltf.animations.map((a) => a.name);
        grupo.userData.tamano = caja.getSize(new THREE.Vector3());
        if (gltf.animations.length) { est.clips = gltf.animations; est.mixer = new THREE.AnimationMixer(cont); }
      })());
      return grupo;
    };

    // ---------------------------------------------------------------- cuadro
    const _vp = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _reproj = new THREE.Matrix4();
    function cuadro(t) {
      for (const f of alCuadro) f(t);
      const e = evaluar(t);
      colocar(camara, e);
      for (const a of animables) a.actualizar(t);
      escena.updateMatrixWorld();
      for (const r of rotulos) r.actualizar(t);
      for (const f of previos) f(t, e);
      renderer.toneMappingExposure = P.exposicion;
      if (!post) { renderer.setRenderTarget(null); renderer.render(escena, camara); return; }
      const fase = VM._faseMuestras ? VM._faseMuestras() : null;   // render con __vm.seekMuestras
      if (fase === "volcar") { post.volcarAcum(Math.round(t * VM.fps), P.grano); return; }
      P._focoEfectivo = P.foco !== null && P.foco !== undefined ? P.foco : (e.foco !== null && e.foco !== undefined ? e.foco : e.dist);
      P._aperturaEfectiva = e.apertura !== null && e.apertura !== undefined ? e.apertura : P.apertura;
      let reproj = null;
      if (claves && P.movimiento > 0.001) {
        let tPrev = t - P.movimiento / VM.fps;   // tras un corte, no se arrastra la cámara del plano anterior
        for (const k of claves) if (k.curva === "corte" && tPrev < k.t && k.t <= t) tPrev = k.t;
        colocar(camPrev, evaluar(tPrev));
        _vp.multiplyMatrices(camPrev.projectionMatrix, camPrev.matrixWorldInverse);
        _inv.multiplyMatrices(camara.projectionMatrix, camara.matrixWorldInverse).invert();
        reproj = _reproj.multiplyMatrices(_vp, _inv);
      }
      post.render(escena, camara, P, reproj, Math.round(t * VM.fps), fase === "sumar");
      if (fase === "sumar") post.sumarAcum();
    }
    if (typeof VM.trasCuadro === "function") VM.trasCuadro((t) => cuadro(t));
    // Desenfoque de movimiento en la página (vm-runtime.js, __vm.seekMuestras): solo con post.
    if (typeof VM._acumulador === "function") VM._acumulador({ disponible: () => !!post, iniciar: (n) => post && post.iniciarAcum(n) });
    else { console.warn("[VM3D] vm-runtime.js sin VM.trasCuadro: se usa VM.onFrame (registra tus onFrame antes de crear)."); VM.onFrame((t) => cuadro(t)); }
    V.evaluarCamara = evaluar;
    return V;
  }

  W.VM3D = { crear, version: "1.1", erroresCarga };
})();
