/* BIBLIOTECA · libro — libro suelto (abre y hojea), pila de libros, estante/librero que se llena solo, cuaderno, carpeta.
 * Origen en el apoyo, centro de la huella. Libro, cuaderno y carpeta yacen sobre su contratapa: lomo hacia −x, cabeza
 * hacia −z (se lee mirando a −z desde +z). Estante: de pie, espalda en z = −fondo/2 (contra la pared), frente +z.
 * Solo usa V (vm-3d.js). Libros del estante instanciados (tres mallas para todo el mueble: barato para una biblioteca).
 *
 * const lib = VMBiblioteca.crear("libro", {en: V, abierto: 1}).api;     lib.hojear({t0: 1, paginas: 4, cada: 0.4});
 * const est = VMBiblioteca.crear("libro", {en: V, tipo: "estante", ancho: 1.2, semilla: 8}).api;
 * Parámetros: tipo (libro|pila|estante|cuaderno|carpeta) · color (tapa: nombre de paleta, índice de paleta.ropa o "#hex";
 *   null = uno del tema por semilla) · tamano [ancho, largo, grosor] m (libro 0,15 × 0,23 × 0,03; cuaderno 0,21 × 0,28 ×
 *   0,012; carpeta 0,27 × 0,32 × 0,06) · abierto (0…1) · n (pila: 5) · estante: ancho (0,9), alto (1,8), fondo (0,3),
 *   baldas (5), lleno (0…1, 0,85), madera ("#hex"), inclinados (0…1, 0,5: cuántos finales de fila van apoyados) ·
 *   semilla (todo el azar: tamaños, colores, huecos).
 * Presets: novela, enciclopedia, biblioteca, repisa, apuntes, archivo.
 * api: abierto (0…1 ANIMABLE) · hoja (0…1 ANIMABLE: una página pasa de derecha a izquierda) · hojear({t0, paginas = 3,
 *   cada = 0.45, sentido = 1}) → {t1} (pasa páginas en función de t) · estante: baldas [y de cada superficie] · libros (n)
 *   · poner(obj, balda, x) (apoya un objeto en una balda; hijo del estante) · superficie (pila/estante: {altura} de lo
 *   de arriba) · medidas {ancho, alto, fondo} · partes {tapa, contratapa, paginas, hojaSuelta, mallas (estante)}
 */
VMBiblioteca.definir("libro", /*META*/{
  "id": "libro",
  "nombre": "Libro",
  "categoria": "interior",
  "etiquetas": ["libro", "libros", "pila", "estante", "librero", "biblioteca", "repisa", "cuaderno", "carpeta", "lectura", "estudio", "oficina", "interior"],
  "descripcion": "Libro con tapas, lomo y bloque de páginas que abre y hojea; pila de libros; estante que se llena por semilla con lomos variados e inclinados (instanciado); cuaderno de espiral y carpeta.",
  "dimensiones": {"ancho": 0.15, "largo": 0.23, "grosor": 0.03, "nota": "libro; estante 0,9 × 1,8 × 0,3"},
  "apoyo": "libro: sobre la contratapa; estante: suelo, espalda en z = −fondo/2; frente +z",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "tipo": {"defecto": "libro", "tipo": "texto", "opciones": ["libro", "pila", "estante", "cuaderno", "carpeta"]},
    "color": {"defecto": null, "tipo": "indice|color"},
    "tamano": {"defecto": null, "tipo": "lista [ancho, largo, grosor]"},
    "abierto": {"defecto": 0, "tipo": "numero 0-1"},
    "n": {"defecto": 5, "tipo": "numero"},
    "ancho": {"defecto": 0.9, "tipo": "numero"},
    "alto": {"defecto": 1.8, "tipo": "numero"},
    "fondo": {"defecto": 0.3, "tipo": "numero"},
    "baldas": {"defecto": 5, "tipo": "numero"},
    "lleno": {"defecto": 0.85, "tipo": "numero 0-1"},
    "inclinados": {"defecto": 0.5, "tipo": "numero 0-1"},
    "madera": {"defecto": "#8b5e3c", "tipo": "color"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["libro", "pila", "estante", "cuaderno", "carpeta"],
  "presets": {
    "novela": {"tipo": "libro", "tamano": [0.13, 0.2, 0.025]},
    "enciclopedia": {"tipo": "libro", "tamano": [0.21, 0.28, 0.05], "color": "#5a1f1c"},
    "biblioteca": {"tipo": "estante", "ancho": 1.2, "alto": 2.2, "baldas": 6, "lleno": 0.95, "madera": "#5e3b24"},
    "repisa": {"tipo": "estante", "ancho": 0.8, "alto": 0.9, "baldas": 2, "lleno": 0.6, "madera": "#c49a6c"},
    "apuntes": {"tipo": "cuaderno", "abierto": 1},
    "archivo": {"tipo": "carpeta"}
  },
  "animaciones": ["abierto", "hoja", "hojear"],
  "muestras": [
    {"titulo": "libro cerrado", "opciones": {"tipo": "libro", "semilla": 3}, "vista": {"az": 30, "el": 30}},
    {"titulo": "abierto · hoja pasando", "opciones": {"tipo": "libro", "abierto": 1, "semilla": 5}, "llamar": ["pasar", 0.45], "vista": {"az": 10, "el": 45}},
    {"titulo": "pila", "opciones": {"tipo": "pila", "n": 6, "semilla": 2}, "vista": {"az": 30, "el": 18}},
    {"titulo": "estante", "opciones": {"tipo": "estante", "semilla": 4}, "vista": {"az": 20, "el": 6}},
    {"titulo": "biblioteca (2,2 m)", "opciones": {"preset": "biblioteca", "semilla": 9}, "vista": {"az": -25, "el": 6}},
    {"titulo": "estante · detalle", "opciones": {"tipo": "estante", "semilla": 4}, "vista": {"az": 15, "el": 4, "cerca": true}},
    {"titulo": "cuaderno abierto", "opciones": {"preset": "apuntes"}, "vista": {"az": 15, "el": 45}},
    {"titulo": "carpeta", "opciones": {"preset": "archivo", "color": "primario"}, "vista": {"az": 35, "el": 28}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const tipo = ["libro", "pila", "estante", "cuaderno", "carpeta"].includes(op.tipo) ? op.tipo : "libro";
  if (tipo !== op.tipo) console.warn(`[libro] tipo «${op.tipo}» desconocido; se usa libro`);
  const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const fTema = clamp(lum(K.color("claro")) / lum(new THREE.Color(VMBiblioteca.temas.estudio.paleta.claro)), 0.4, 1.15);
  const tono = (x, lista) => { const c = K.color(x, lista); if (typeof x === "string" && x[0] === "#" && fTema < 0.97) { const g = lum(c); c.lerp(new THREE.Color(g, g, g), 0.3 * (1 - fTema)).multiplyScalar(fTema); } return c; };
  // colores de tapa: listas del tema (ropa + carrocería), apagados hacia tonos de encuadernación
  const listaTodas = [].concat(K.tema.paleta.ropa || [], K.tema.paleta.carroceria || []);
  const listaTapas = listaTodas.filter((x) => lum(new THREE.Color(x)) < 0.5);   // sin los casi blancos (se ven de plástico)
  if (!listaTapas.length) listaTapas.push(...listaTodas);
  const oscuro = K.color("oscuro"), acento = K.color("acento");
  const colorTapa = (h1, h2) => {
    const c = new THREE.Color(listaTapas[Math.floor(h1 * listaTapas.length) % listaTapas.length] || "#666666");
    return c.lerp(oscuro, 0.15 + 0.4 * h2);
  };
  const papel = K.color("claro").lerp(acento, 0.08).multiplyScalar(0.8);
  const cache = V.__vmLibro || (V.__vmLibro = {});
  const texLineas = cache.lineas || (cache.lineas = V.textura(256, 256, (c, w, h) => {   // texto simulado (ilegible)
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h);
    const r = K.aleatorio(77);
    for (let y = 26; y < h - 20; y += 9) {
      let x = 22; if (r() < 0.12) { y += 6; continue; }
      while (x < w - 22) { const L = 6 + r() * 26; if (x + L > w - 22) break; c.fillStyle = `rgba(70,70,75,${0.35 + r() * 0.2})`; c.fillRect(x, y, L, 3); x += L + 3; }
    }
  }));
  const texCanto = cache.canto || (cache.canto = V.textura(64, 256, (c, w, h) => {      // canto de las páginas
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h);
    const r = K.aleatorio(78);
    for (let y = 0; y < h; y += 2) { c.fillStyle = `rgba(120,110,95,${0.05 + r() * 0.12})`; c.fillRect(0, y, w, 1); }
  }));
  const texCuad = cache.cuad || (cache.cuad = V.textura(256, 256, (c, w, h) => {        // hoja rayada de cuaderno
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(90,130,200,0.45)"; c.lineWidth = 1.2;
    for (let y = 22; y < h; y += 10) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.strokeStyle = "rgba(210,80,80,0.5)"; c.beginPath(); c.moveTo(30, 0); c.lineTo(30, h); c.stroke();
    const r = K.aleatorio(79);
    for (let y = 32; y < h * 0.6; y += 10) { let x = 36; const fin = 60 + r() * (w - 100); while (x < fin) { const L = 4 + r() * 18; c.fillStyle = "rgba(40,50,90,0.55)"; c.fillRect(x, y - 4, L, 2.5); x += L + 4; } }
  }));
  const mPapel = K.mat("mate", papel, { unico: true, roughness: 0.85 }); mPapel.map = texLineas;
  const mCanto = K.mat("mate", papel, { unico: true, roughness: 0.9 }); mCanto.map = texCanto;
  const mPapelLiso = K.mat("mate", papel, { roughness: 0.85 });
  const mCuad = K.mat("mate", papel, { unico: true, roughness: 0.85 }); mCuad.map = texCuad;
  const mMetal = K.mat("metal", "metal", { roughness: 0.25 });

  const g = new THREE.Group(); g.name = "libro";
  const api = { abierto: op.abierto || 0, hoja: 0 };
  const caja = (w, h, d, m, r, padre) => { const x = K.malla(V.caja(w, h, d, { radio: r === undefined ? Math.min(w, h, d) * 0.2 : r }).geometry, m); (padre || g).add(x); return x; };

  // ================================================================ libro suelto (también cuaderno y carpeta)
  function libroSuelto(padre, o) {
    const [w, L, gr] = o.tamano, c = o.tapa || 0.0028, esp = o.espiral, carp = o.carpeta;
    const gp = (gr - 2 * c) / 2;                    // grosor de cada mitad del bloque de páginas
    const vu = esp ? 0 : 0.004;                     // vuelo de la tapa sobre las páginas
    const mTapa = K.mat(carp ? "plastico" : "cuero", o.color, { roughness: carp ? 0.4 : 0.55 });
    const raiz = new THREE.Group(); padre.add(raiz);
    const mitad = (sup) => {                        // tapa + medio bloque; sup = la de arriba (gira sobre el lomo al abrir)
      const m = new THREE.Group(), lin = o.lineas || mPapel;
      const tapa = caja(w + vu, c, L + 2 * vu, mTapa, Math.min(0.0012, c * 0.45), m); tapa.position.set((w + vu) / 2, sup ? gp + c / 2 : c / 2, 0);
      const geo = new THREE.BoxGeometry(w - 0.002, gp, L, 12, 1, 1);
      const pos = geo.attributes.position, curva = [], sg = sup ? -1 : 1;   // forma abierta: la cara de lectura se abomba junto al lomo
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + (w - 0.002) / 2, y = pos.getY(i) * sg; curva.push(0, y > 0 ? sg * (gp * 0.9 * Math.exp(-x / (w * 0.22)) - gp * 0.25 * (x / w)) : 0, 0); }
      geo.morphAttributes.position = [new THREE.Float32BufferAttribute(curva, 3)]; geo.morphTargetsRelative = true;
      const mats = sup ? [mCanto, mCanto, mPapelLiso, lin, mCanto, mCanto] : [mCanto, mCanto, lin, mPapelLiso, mCanto, mCanto];
      const pg = new THREE.Mesh(geo, mats); pg.castShadow = pg.receiveShadow = true;
      pg.position.set((w - 0.002) / 2 + 0.0005, sup ? gp / 2 : c + gp / 2, 0); pg.updateMorphTargets(); m.add(pg);
      return { m, tapa, pg };
    };
    const abajo = mitad(false); raiz.add(abajo.m);
    const piv = new THREE.Group(); piv.position.set(0, c + gp, 0); raiz.add(piv);
    const arriba = mitad(true); piv.add(arriba.m);
    let lomo = null;
    if (!esp) {
      const geoL = new THREE.CylinderGeometry(gr / 2, gr / 2, L + 2 * vu, K.segmentos(16), 1, false, Math.PI, Math.PI);
      lomo = new THREE.Mesh(geoL, mTapa); lomo.rotation.x = Math.PI / 2; lomo.scale.set(carp ? 0.5 : 0.35, 1, 1); lomo.castShadow = true;
      lomo.position.set(0, gr / 2, 0); raiz.add(lomo);
      if (!carp) for (const z of [-L * 0.36, L * 0.36]) { const b = caja(0.004, gr * 0.9, 0.006, K.mat("metal", acento, { roughness: 0.35 }), 0.001, raiz); b.position.set(-gr * 0.17, gr / 2, z); }
      if (carp) { const et = caja(0.003, gr * 0.6, L * 0.35, K.mat("mate", "claro"), 0.001, raiz); et.position.set(-gr * 0.25 - 0.001, gr / 2, 0); }
    } else {
      const n = Math.floor(L / 0.012), espiral = [];
      for (let i = 0; i < n; i++) {
        const t = K.malla(new THREE.TorusGeometry(gr * 0.62, 0.0011, 5, K.segmentos(14)), mMetal, false);
        t.position.set(0.002, gr / 2, -L / 2 + 0.008 + i * (L - 0.016) / (n - 1)); raiz.add(t); espiral.push(t);
      }
    }
    // hoja que se pasa (plano segmentado que se curva al girar sobre el lomo)
    const NS = 12, geoH = new THREE.PlaneGeometry(w - 0.004, L - 0.004, NS, 1); geoH.rotateX(-Math.PI / 2);
    const hojaM = new THREE.Mesh(geoH, (o.lineas || mPapel).clone()); hojaM.material.side = THREE.DoubleSide;
    hojaM.castShadow = true; hojaM.visible = false; raiz.add(hojaM);
    const base0 = []; { const p = geoH.attributes.position; for (let i = 0; i < p.count; i++) base0.push(p.getX(i) + (w - 0.004) / 2, p.getZ(i)); }
    const estado = (ab, hoja) => {
      ab = clamp(ab, 0, 1);
      const th = ab * Math.PI;
      piv.rotation.z = th;
      raiz.position.x = -(w / 2) * (1 - ab);
      abajo.pg.morphTargetInfluences[0] = ab; arriba.pg.morphTargetInfluences[0] = ab;
      if (lomo) { lomo.scale.x = (carp ? 0.5 : 0.35) * (1 - ab) + 0.02; lomo.position.y = gr / 2 * (1 - ab) + c * ab; }
      // hoja suelta
      const vis = ab > 0.9 && hoja > 0.001 && hoja < 0.999;
      hojaM.visible = vis;
      if (vis) {
        const p = geoH.attributes.position, a0 = hoja * Math.PI, bend = Math.sin(Math.PI * hoja) * 1.1;
        const y0 = c + gp + 0.0015;
        for (let i = 0; i < p.count; i++) {
          const s = base0[2 * i], z = base0[2 * i + 1];
          // integra el ángulo a lo largo de la hoja: más curvada en la punta mientras gira
          const k = 10, ds = s / k; let x = 0, y = 0;
          for (let j = 0; j < k; j++) { const u = (j + 0.5) * ds / (w - 0.004); const a = clamp(a0 - bend * u * u, 0, Math.PI); x += Math.cos(a) * ds; y += Math.sin(a) * ds; }
          p.setXYZ(i, x, y0 + y, z);
        }
        p.needsUpdate = true; geoH.computeVertexNormals();
      }
    };
    estado(o.abierto || 0, 0);
    return { raiz, estado, tapa: arriba.tapa, contratapa: abajo.tapa, paginas: [abajo.pg, arriba.pg], hoja: hojaM, w, L, gr };
  }

  let libro = null, hojeo = null, superficieY = 0, medidas = {};
  const elegirColor = (s) => op.color !== null && op.color !== undefined ? tono(op.color, "ropa") : colorTapa(K.hash(1, s), K.hash(2, s));

  if (tipo === "libro" || tipo === "cuaderno" || tipo === "carpeta") {
    const tam = op.tamano || (tipo === "cuaderno" ? [0.21, 0.28, 0.012] : tipo === "carpeta" ? [0.27, 0.32, 0.06] : [0.15, 0.23, 0.03]);
    libro = libroSuelto(g, { tamano: tam, color: elegirColor(op.semilla), espiral: tipo === "cuaderno", carpeta: tipo === "carpeta", tapa: tipo === "carpeta" ? 0.004 : tipo === "cuaderno" ? 0.0012 : 0.0028, abierto: api.abierto, lineas: tipo === "cuaderno" ? mCuad : null });
    libro.raiz.position.x = 0;
    superficieY = tam[2]; medidas = { ancho: tam[0], largo: tam[1], grosor: tam[2] };
    let ultimo = [-1, -1];
    K.alCuadro((t) => {
      let h = api.hoja;
      if (hojeo) { const u = (t - hojeo.t0) / hojeo.cada; if (u > 0 && u < hojeo.paginas) { const f = u - Math.floor(u); h = hojeo.sentido > 0 ? f : 1 - f; } }
      if (ultimo[0] === api.abierto && ultimo[1] === h) return;
      ultimo = [api.abierto, h];
      libro.estado(api.abierto, h);
    });
    // centrado: cerrado ocupa x ∈ [0, w] → se corre −w/2; abierto ocupa [−w, w] → centrado en 0
    api.hojear = (o) => { o = Object.assign({ t0: 0, paginas: 3, cada: 0.45, sentido: 1 }, o || {}); hojeo = o; return { t1: o.t0 + o.paginas * o.cada }; };
    api.pasar = (u) => { api.hoja = u; return api; };
  } else if (tipo === "pila") {
    const n = clamp(Math.round(op.n || 5), 1, 14);
    let y = 0; const r = K.aleatorio(op.semilla * 13 + 5);
    for (let i = 0; i < n; i++) {
      const big = 1 - i / (n * 1.6);
      const w = 0.13 + (0.06 * r() + 0.03) * big, L = w * (1.35 + r() * 0.2), gr = 0.015 + r() * 0.035;
      const b = libroSuelto(g, { tamano: [w, L, gr], color: colorTapa(r(), r()), abierto: 0 });
      b.raiz.position.set(-w / 2 + (r() - 0.5) * 0.02, y, (r() - 0.5) * 0.02);
      const piv = new THREE.Group(); g.add(piv); piv.add(b.raiz); piv.rotation.y = (r() - 0.5) * 0.5;
      y += gr + 0.0008;
    }
    superficieY = y; medidas = { ancho: 0.22, largo: 0.3, alto: y };
  } else if (tipo === "estante") {
    const W = op.ancho, H = op.alto, D = op.fondo, nb = Math.max(1, Math.round(op.baldas)), e = 0.019, zocalo = 0.07;
    const mMad = (() => {
      const c = tono(op.madera), cc = V.__vmTexMadera || (V.__vmTexMadera = new Map()), clave = c.getHexString() + ":" + (op.semilla + 31);
      let tx = cc.get(clave);
      if (!tx) {
        tx = V.textura(1024, 512, (x, w, h) => {
          const r = K.aleatorio((op.semilla + 31) * 7 + 1); x.fillStyle = "#" + c.getHexString(); x.fillRect(0, 0, w, h);
          for (let i = 0; i < 140; i++) { const y = r() * h, a = 0.05 + r() * 0.14, amp = 2 + r() * 9, f = 0.003 + r() * 0.008, ph = r() * 6;
            x.strokeStyle = r() < 0.62 ? `rgba(55,28,10,${a})` : `rgba(255,228,190,${a * 0.55})`; x.lineWidth = 0.6 + r() * 2.2;
            x.beginPath(); for (let k = 0; k <= w; k += 8) x.lineTo(k, y + Math.sin(k * f + ph) * amp); x.stroke(); }
        });
        tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8; tx.needsUpdate = true; cc.set(clave, tx);
      }
      const m = K.mat("madera", "#ffffff", { unico: true }); m.map = tx; return m;
    })();
    const tablero = (w, h, d, x, y, z) => { const p = caja(w, h, d, mMad, 0.003); p.position.set(x, y, z); V.uvCaja(p, 0.8); return p; };
    for (const s of [-1, 1]) tablero(e, H, D, s * (W / 2 - e / 2), H / 2, 0);
    tablero(W, e, D, 0, H - e / 2, 0);
    tablero(W - 2 * e, zocalo, e, 0, zocalo / 2, D / 2 - e * 1.5);
    const fondoP = caja(W - 2 * e + 0.004, H - e, 0.006, K.mat("madera", tono(op.madera).multiplyScalar(0.7)), 0.001); fondoP.position.set(0, (H - e) / 2, -D / 2 + 0.003);
    const baldas = [], luz = (H - zocalo - e) / nb;
    for (let i = 0; i < nb; i++) { const y = zocalo + i * luz; tablero(W - 2 * e, e, D - 0.01, 0, y + e / 2, 0.003); baldas.push(y + e); }
    // libros instanciados
    const cap = Math.ceil(nb * (W / 0.016)) + 8;
    const geoU = new THREE.BoxGeometry(1, 1, 1);
    const mCuerpo = K.mat("cuero", "#ffffff", { unico: true, roughness: 0.6 });
    const iCuerpo = new THREE.InstancedMesh(geoU, mCuerpo, cap), iPag = new THREE.InstancedMesh(geoU, mPapelLiso, cap), iBanda = new THREE.InstancedMesh(geoU, K.mat("metal", "#ffffff", { unico: true, roughness: 0.4, metalness: 0.6 }), cap * 2);
    for (const im of [iCuerpo, iPag, iBanda]) { im.castShadow = true; im.receiveShadow = true; g.add(im); }
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Pz = new THREE.Vector3(), S = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), C = new THREE.Color();
    let nC = 0, nP = 0, nB = 0;
    const poner = (im, idx, x, y, z, rz, sx, sy, sz, col) => { Q.setFromAxisAngle(Z, rz); Pz.set(x, y, z); S.set(sx, sy, sz); M4.compose(Pz, Q, S); im.setMatrixAt(idx, M4); if (col) im.setColorAt(idx, col); };
    const r = K.aleatorio(op.semilla * 101 + 7);
    const zFr = D / 2 - 0.012;
    const agregar = (x0, y0, w, h, d, rz, col, banda) => {     // libro de pie: x0,y0 = centro de la base sin girar; rz inclinación
      if (nC >= cap) return;
      const c = Math.cos(rz), s = Math.sin(rz);
      const cx = x0 - s * h / 2, cy = y0 + c * h / 2, z = zFr - d / 2 - r() * 0.012;
      poner(iCuerpo, nC++, cx, cy, z, rz, w, h, d, col);
      poner(iPag, nP++, cx - s * 0.0006, cy + c * 0.0006, z - 0.002, rz, w - 0.003, h, d - 0.005, null);
      if (banda && nB < cap * 2 - 1) {
        C.copy(col).lerp(acento, 0.75);
        for (const f of [0.14, 0.82]) { const bx = x0 - s * h * f, by = y0 + c * h * f; poner(iBanda, nB++, bx, by, z + d / 2 + 0.0006, rz, w + 0.0006, 0.008, 0.0016, C); }
      }
    };
    let total = 0;
    baldas.forEach((yb, bi) => {
      const hc = (bi < nb - 1 ? baldas[bi + 1] - e : H - e) - yb - 0.015;
      let x = -W / 2 + e + 0.006; const xMax = W / 2 - e - 0.004;
      while (x < xMax - 0.02) {
        const q = r();
        if (q < (1 - op.lleno) * 0.35) { x += 0.04 + r() * 0.12; continue; }           // hueco
        if (q > 0.93 && hc > 0.12) {                                                      // pila acostada
          const k = 2 + Math.floor(r() * 3), Lb = Math.min(0.17 + r() * 0.08, hc * 2), dd = 0.15 + r() * 0.06;
          if (x + Lb > xMax) break;
          let y = yb;
          for (let j = 0; j < k; j++) { const gr = 0.02 + r() * 0.025; if (y + gr > yb + hc) break; const col = colorTapa(r(), r());
            if (nC < cap) { poner(iCuerpo, nC++, x + Lb / 2 + (r() - 0.5) * 0.01, y + gr / 2, zFr - dd / 2, 0, Lb, gr, dd, col); total++; } y += gr; }
          x += Lb + 0.01; continue;
        }
        const nRun = 3 + Math.floor(r() * 10); const hBase = Math.min(hc, 0.18 + r() * 0.12);
        for (let j = 0; j < nRun && x < xMax - 0.02; j++) {
          const w = 0.016 + Math.pow(r(), 1.6) * 0.045, h = clamp(hBase * (0.82 + r() * 0.22), 0.12, hc), d = Math.min(D - 0.04, 0.13 + r() * 0.09);
          if (x + w > xMax) break;
          agregar(x + w / 2, yb, w, h, d, 0, colorTapa(r(), r()), r() < 0.55); total++; x += w + 0.0008;
        }
        if (r() < op.inclinados && x < xMax - 0.06) {                                     // libro apoyado al final de la fila
          const w = 0.02 + r() * 0.03, h = clamp(hBase * (0.85 + r() * 0.2), 0.12, hc / Math.cos(0.3)), th = (10 + r() * 14) * G;
          // esquina superior izquierda toca la fila (x); la inferior derecha apoya en la balda
          const c = Math.cos(th), s = Math.sin(th);
          const xLeft = x + 0.001, xBase = xLeft + h * s + w * c / 2;       // centro de la base del libro inclinado
          if (xBase + w * c / 2 > xMax || h * c > hc) { x += 0.01; continue; }
          agregar(xBase - w * c / 2 + w * c / 2, yb + w * s / 2, w, h, Math.min(D - 0.04, 0.14 + r() * 0.08), th, colorTapa(r(), r()), r() < 0.5); total++;
          x = xBase + w * c / 2 + 0.03 + r() * 0.08;
        }
      }
    });
    iCuerpo.count = nC; iPag.count = nP; iBanda.count = nB;
    for (const im of [iCuerpo, iPag, iBanda]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); }
    api.baldas = baldas; api.libros = total;
    api.poner = (obj, balda, x) => { const o = obj && obj.isObject3D ? obj : obj && obj.grupo; if (o.parent) o.parent.remove(o); g.add(o); o.position.set(x || 0, baldas[clamp(balda | 0, 0, nb - 1)], 0.02); return obj; };
    api.partes = { mallas: [iCuerpo, iPag, iBanda] };
    superficieY = H; medidas = { ancho: W, alto: H, fondo: D };
    const sc = V.sombraContacto({ ancho: W * 1.15, fondo: D * 1.6, opacidad: 0.45 }); sc.parent.remove(sc); sc.position.set(0, 0.003, 0.02); g.add(sc);
  }

  api.superficie = { altura: superficieY };
  api.medidas = medidas;
  if (libro) api.partes = { tapa: libro.tapa, contratapa: libro.contratapa, paginas: libro.paginas, hojaSuelta: libro.hoja };
  api.grupo = g;
  return api;
});
