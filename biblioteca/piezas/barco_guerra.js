/* BIBLIOTECA · barco_guerra — buques de guerra genéricos a escala real, sin insignias ni banderas: portaaviones
 * (333 m, cubierta corrida con pista angulada, isla a estribor, 4 ascensores, 4 catapultas, cables de frenado,
 * marcas pintadas y puestos de estacionamiento para aviones), destructor (155 m, superestructura facetada con
 * paneles de radar, cañón, celdas de lanzamiento, dos chimeneas y cubierta de helicóptero), fragata (135 m, mástil
 * integrado) y submarino (110 m, en superficie o sumergido, con inmersión ANIMABLE).
 * Origen = punto del casco a nivel del agua en el centro de la eslora (flotación en y = 0); proa +z; babor (+x)
 * lleva la luz roja y estribor (−x) la verde. Numerales inventados y parametrizables. Requiere flota.js.
 *
 * const pa = VMBiblioteca.crear("barco_guerra", {en: V, variante: "portaaviones", aviones: 14, agua: entorno}).api;
 *   aviones: si la pieza `avion_combate` está cargada se usan sus aviones (detalle `detalleAviones`, def. "muy_bajo": 2 llamadas de dibujo cada uno; "bajo" = el antiguo); si no, siluetas propias.
 *   pa.puestos.aviones → [{pos: [x, y, z], rumbo}] (y = cubierta de vuelo) para colocar los tuyos con montar().
 * const s = VMBiblioteca.crear("barco_guerra", {en: V, variante: "submarino"}).api;
 *   VM.tl.to(s, {inmersion: 1, duration: 8, ease: "power1.inOut"}, 2);   // se sumerge (vela incluida)
 * Parámetros: variante · detalle ("alto" | "bajo") · numero (numeral pintado; "" = ninguno) · aviones (portaaviones:
 *   cuántos puestos ocupar, 0…18; elegidos por semilla) · colorCasco, colorObra, colorCubierta · inmersion
 *   (submarino 0…1) · luces, ventanas, focos (null = 1 de noche) · agua · mar · direccionOlas · parche · apoyo
 *   ("flotacion" | "quilla") · estela · humo · viento · semilla.
 * api (ANIMABLES): velocidad · giro · escora · trimado · luces · ventanas · focos · humo · mar · flotar · estela ·
 *   radar · inmersion y periscopio (submarino, 0…1) · recorrer({puntos, t0, velocidad, arranque, curva}) →
 *   {t1, largo} · medidas · puestos {puente, cubierta, proa, popa; portaaviones: aviones [ {pos, rumbo} ],
 *   helicoptero (destructor, fragata)} · montar(obj, puesto) · aMundo · nivel · estado · partes {…, aviones}.
 */
VMBiblioteca.definir("barco_guerra", /*META*/{
  "id": "barco_guerra",
  "nombre": "Buque de guerra",
  "categoria": "vehiculos",
  "etiquetas": ["barco", "buque", "guerra", "armada", "marina", "portaaviones", "destructor", "fragata", "submarino", "naval", "militar", "escala"],
  "descripcion": "Portaaviones de 333 m con cubierta de vuelo marcada, isla, ascensores, catapultas y aviones estacionados; destructor de 155 m; fragata de 135 m; submarino de 110 m que se sumerge. Flotan en su línea de agua, siguen rutas con inercia y escora y dejan estela.",
  "dimensiones": {"largo": 333, "ancho": 77, "alto": 75, "nota": "portaaviones 333 × 77 (cubierta) × 11,3 de calado, cubierta de vuelo a 19,5 m del agua, 64 m sobre el agua; destructor 155 × 20 × 6,4; fragata 135 × 16,5 × 5; submarino 110 × 10 (diámetro)"},
  "apoyo": "flotación en y = 0 (origen en el centro de la eslora, al nivel del agua); proa +z; babor +x",
  "requiere": ["flota"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "portaaviones", "tipo": "texto", "opciones": ["portaaviones", "destructor", "fragata", "submarino"]},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "numero": {"defecto": null, "tipo": "texto", "doc": "null = el de la variante (93, D 218, F 335); \"\" = ninguno"},
    "aviones": {"defecto": 12, "tipo": "numero 0-18"},
    "colorCasco": {"defecto": null, "tipo": "color"},
    "colorObra": {"defecto": null, "tipo": "color"},
    "colorCubierta": {"defecto": null, "tipo": "color"},
    "inmersion": {"defecto": 0, "tipo": "numero 0-1"},
    "luces": {"defecto": null, "tipo": "numero 0-1"},
    "ventanas": {"defecto": null, "tipo": "numero 0-1"},
    "focos": {"defecto": null, "tipo": "numero 0-1"},
    "agua": {"defecto": null, "tipo": "api|numero"},
    "mar": {"defecto": 1, "tipo": "numero"},
    "direccionOlas": {"defecto": 20, "tipo": "numero (°)"},
    "parche": {"defecto": false, "tipo": "booleano|numero"},
    "apoyo": {"defecto": "flotacion", "tipo": "texto", "opciones": ["flotacion", "quilla"]},
    "estela": {"defecto": true, "tipo": "booleano"},
    "humo": {"defecto": false, "tipo": "booleano"},
    "viento": {"defecto": 4, "tipo": "numero (m/s)"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["portaaviones", "destructor", "fragata", "submarino"],
  "presets": {
    "portaaviones_vacio": {"variante": "portaaviones", "aviones": 0},
    "portaaviones_lleno": {"variante": "portaaviones", "aviones": 18},
    "submarino_sumergido": {"variante": "submarino", "inmersion": 0.62},
    "destructor_noche": {"variante": "destructor", "luces": 1, "focos": 1}
  },
  "animaciones": ["recorrer", "velocidad (estela y bigote)", "giro", "escora", "luces", "focos", "humo", "mar", "radar", "inmersion", "periscopio"],
  "muestras": [
    {"titulo": "portaaviones", "opciones": {"variante": "portaaviones", "parche": true}, "vista": {"az": 35, "el": 22}},
    {"titulo": "portaaviones · cubierta", "opciones": {"variante": "portaaviones", "parche": true, "aviones": 16, "semilla": 3}, "vista": {"az": 170, "el": 55}},
    {"titulo": "destructor", "opciones": {"variante": "destructor", "parche": true}, "vista": {"az": 40, "el": 14}},
    {"titulo": "fragata", "opciones": {"variante": "fragata", "parche": true}, "vista": {"az": -40, "el": 14}},
    {"titulo": "submarino · superficie", "opciones": {"variante": "submarino", "parche": true}, "vista": {"az": 40, "el": 12}},
    {"titulo": "submarino · casco (quilla)", "opciones": {"variante": "submarino", "apoyo": "quilla"}, "vista": {"az": 100, "el": 6}}
  ]
}/*FIN_META*/, function (K, op) {
  const N = window.VMNaval, { THREE } = K, G = N.G;
  if (!N) throw new Error("[barco_guerra] carga biblioteca/piezas/flota.js antes");
  const v = ["portaaviones", "destructor", "fragata", "submarino"].includes(op.variante) ? op.variante : "portaaviones";
  if (v !== op.variante) console.warn(`[barco_guerra] variante «${op.variante}» desconocida; se usa portaaviones`);
  const c = (x, d) => (x === undefined || x === null ? d : x);
  const gris = c(op.colorCasco, K.mezcla("neutro", "claro", 0.12));
  const grisOsc = K.mezcla(gris, "oscuro", 0.35);
  const cubDef = c(op.colorCubierta, K.mezcla("neutro", "oscuro", 0.55));
  const obra = c(op.colorObra, K.mezcla("freno", "oscuro", 0.55));
  const numero = op.numero === null || op.numero === undefined ? { portaaviones: "93", destructor: "D 218", fragata: "F 335", submarino: "" }[v] : String(op.numero);
  let def;

  // bloque con paredes inclinadas hacia dentro (superestructuras de baja firma): planta extruida y ahusada
  function bloque(t, canal, pts, y0, y1, ahusar, op2) {
    const g = t.planta(canal, pts, y0, y1, op2);
    const p = g.attributes.position;
    let cx = 0, cz = 0; for (const q of pts) { cx += q[0]; cz += q[1]; } cx /= pts.length; cz /= pts.length;
    for (let i = 0; i < p.count; i++) { const u = K.clamp((p.getY(i) - y0) / (y1 - y0), 0, 1), f = 1 - ahusar * u; p.setX(i, cx + (p.getX(i) - cx) * f); p.setZ(i, cz + (p.getZ(i) - cz) * f); }
    g.computeVertexNormals();
    return g;
  }
  const octo = (a, b, zc, ch) => [[a - ch, zc - b], [a, zc - b + ch], [a, zc + b - ch], [a - ch, zc + b], [-a + ch, zc + b], [-a, zc + b - ch], [-a, zc - b + ch], [-a + ch, zc - b]];

  // avión genérico de caza para la cubierta (si no hay pieza avion_combate): una geometría con colores por vértice
  function geoAvion() {
    const partes = [], gC = K.mezcla(gris, "claro", 0.15), gO = K.color("vidrio");
    const pinta = (geo, col) => { const g2 = geo.index ? geo.toNonIndexed() : geo; g2.computeVertexNormals(); K.pintar(g2, col); partes.push(g2); return g2; };
    const fus = new THREE.SphereGeometry(1, 14, 8); fus.scale(1.0, 0.95, 8.2); fus.translate(0, 1.9, 0); pinta(fus, gC);
    const can = new THREE.SphereGeometry(1, 10, 6); can.scale(0.55, 0.55, 1.8); can.translate(0, 2.7, 3.6); pinta(can, gO);
    const ala = new THREE.Shape(); ala.moveTo(0, 2.6); ala.lineTo(6.2, -1.6); ala.lineTo(6.2, -3.0); ala.lineTo(0, -3.6); ala.lineTo(-6.2, -3.0); ala.lineTo(-6.2, -1.6); ala.closePath();
    const ga = new THREE.ExtrudeGeometry(ala, { depth: 0.22, bevelEnabled: false }); ga.rotateX(Math.PI / 2); ga.translate(0, 1.9, 0); pinta(ga, gC);
    const est = new THREE.Shape(); est.moveTo(0, -5.2); est.lineTo(3.2, -7.4); est.lineTo(3.2, -8.2); est.lineTo(-3.2, -8.2); est.lineTo(-3.2, -7.4); est.closePath();
    const ge = new THREE.ExtrudeGeometry(est, { depth: 0.15, bevelEnabled: false }); ge.rotateX(Math.PI / 2); ge.translate(0, 2.0, 0); pinta(ge, gC);
    for (const s of [1, -1]) {
      const d = new THREE.Shape(); d.moveTo(0, 0); d.lineTo(-2.6, 0); d.lineTo(-4.0, 2.9); d.lineTo(-3.0, 2.9); d.closePath();
      const gd = new THREE.ExtrudeGeometry(d, { depth: 0.14, bevelEnabled: false }); gd.rotateY(-Math.PI / 2); gd.rotateZ(s * 0.35); gd.translate(s * 1.1, 2.3, -4.2); pinta(gd, gC);
    }
    for (const [x, z] of [[0, 5], [1.4, -1], [-1.4, -1]]) { const r = new THREE.CylinderGeometry(0.22, 0.22, 1.5, 8); r.translate(x, 0.75, z); pinta(r, K.color("oscuro")); }
    return K.fusionar(partes);
  }

  // ------------------------------------------------------------------ PORTAAVIONES
  if (v === "portaaviones") {
    const L = 325, B = 41, T = 11.3, F = 17, YD = 19.5;
    const DECK = [[12, 166.5], [22, 140], [26, 110], [28, 80], [40, 40], [41, 10], [36, -40], [30, -100], [24, -150], [20, -166], [-18, -166], [-24, -150], [-26, -100], [-26, 100], [-22, 135], [-12, 166.5]];
    const xmin = -26, xmax = 41, zmin = -166, zmax = 166.5;
    const ang = 9 * G, ax0 = [-4, -166];             // eje de la pista angulada (de popa hacia proa-babor)
    const enEje = (s, d) => [ax0[0] + Math.sin(ang) * s + Math.cos(ang) * d, ax0[1] + Math.cos(ang) * s - Math.sin(ang) * d];   // s a lo largo, d hacia babor
    const cats = [[[6, 72], [6, 160]], [[-8, 72], [-8, 160]], [enEje(140, 2), enEje(214, 4)], [enEje(132, 11), enEje(198, 12)]];
    // ---- geometría de la cubierta para colocar cosas: dentro del contorno, borde a cada lado
    const enCubierta = (px, pz) => { let c2 = false; for (let i = 0, j = DECK.length - 1; i < DECK.length; j = i++) { const [xi, zi] = DECK[i], [xj, zj] = DECK[j]; if ((zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) c2 = !c2; } return c2; };
    const borde = (pz, lado) => { let b = lado > 0 ? -1e9 : 1e9; for (let i = 0, j = DECK.length - 1; i < DECK.length; j = i++) { const [xi, zi] = DECK[i], [xj, zj] = DECK[j]; if ((zi >= pz) !== (zj >= pz)) { const xx = xi + ((xj - xi) * (pz - zi)) / (zj - zi); b = lado > 0 ? Math.max(b, xx) : Math.min(b, xx); } } return b; };
    const dSeg = (px, pz, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1], u = Math.max(0, Math.min(1, ((px - a[0]) * vx + (pz - a[1]) * vz) / (vx * vx + vz * vz))); return Math.hypot(px - a[0] - u * vx, pz - a[1] - u * vz); };
    // ---- puestos de estacionamiento: rectángulo de 19,5 × 13,5 m por avión, dentro de la cubierta (1 m de margen),
    // fuera de la pista angulada, de las catapultas, de la isla y sin solaparse (se calculan una vez, por reglas)
    const PUESTOS = (() => {
      const LA = 19, AN = 13.2, acept = [];
      const ejes = (r) => [[Math.cos(r), -Math.sin(r)], [Math.sin(r), Math.cos(r)]];
      const puntos = (px, pz, r, m) => { const out = [[px, pz]]; for (const lx of [-1, -0.5, 0, 0.5, 1]) for (const lz of [-1, -0.5, 0, 0.5, 1]) { if (Math.abs(lx) < 1 && Math.abs(lz) < 1) continue; const a = lx * (AN / 2 + m), b = lz * (LA / 2 + m); out.push([px + a * Math.cos(r) + b * Math.sin(r), pz - a * Math.sin(r) + b * Math.cos(r)]); } return out; };
      const solapa = (A, Bq) => {
        for (const ax of ejes(A[2]).concat(ejes(Bq[2]))) {
          const ra = (q) => { const [u, w] = ejes(q[2]); return (AN / 2 + 0.6) * Math.abs(u[0] * ax[0] + u[1] * ax[1]) + (LA / 2 + 0.6) * Math.abs(w[0] * ax[0] + w[1] * ax[1]); };
          if (Math.abs((A[0] - Bq[0]) * ax[0] + (A[1] - Bq[1]) * ax[1]) > ra(A) + ra(Bq)) return false;
        }
        return true;
      };
      const valido = (px, pz, r) => {
        for (const [qx, qz] of puntos(px, pz, r, 0.6)) {
          if (!enCubierta(qx, qz)) return false;
          if (qx > -27.5 && qx < -15.5 && qz > -17 && qz < 23) return false;                 // isla
          const dx = qx - ax0[0], dz = qz - ax0[1], s = dx * Math.sin(ang) + dz * Math.cos(ang), d = dx * Math.cos(ang) - dz * Math.sin(ang);
          if (s > -6 && s < 216 && Math.abs(d) < 14.5) return false;                           // pista angulada
          for (let ci = 0; ci < cats.length; ci++) { const [a, b] = cats[ci]; if (dSeg(qx, qz, a, ci === 1 ? [a[0], 118] : b) < 2) return false; }   // catapultas (la 2 se ocupa a proa de 118 m: estacionamiento de proa habitual)
        }
        return true;
      };
      // recorre el borde de un costado; en cada z prueba rumbos (morro hacia dentro) y se aleja del borde hasta que cabe
      const probar = (lado, rumbos, z0, z1) => { for (let z = z0; z0 > z1 ? z >= z1 : z <= z1; z += z0 > z1 ? -2 : 2) {
        let hecho = false;
        for (const rumbo of rumbos) { for (let ins = 6; ins <= 22 && !hecho; ins += 1) {
          const r = rumbo * G, px = borde(z, lado) - lado * ins;
          if (valido(px, z, r) && !acept.some((q) => solapa(q, [px, z, r]))) { acept.push([px, z, r]); hecho = true; }
        } if (hecho) break; }
      } };
      probar(-1, [45, 25, 10, 0], 160, 30); probar(1, [-45, -25, -10, 0], 160, 60); probar(-1, [45, 25, 10, 0], -20, -160); probar(1, [-45, -25, 0], 60, -160);
      return acept.map((q) => [q[0], q[1], q[2] / G]);
    })();
    def = {
      nombre: "portaaviones", L, B, T, F, alturaMax: 64, vRef: 15, arranque: 40, inercia: 6, cb: 0.6, escora: { k: 6, max: 4 }, yFachada: YD, tamHalo: 1.6,
      medidas: { eslora: 333, mangaCubierta: 77, cubiertaVuelo: YD },
      casco: { arrufo: [1.5, 0.3], borda: 0, abanico: 0.16, proa: { largo: 0.24, kAgua: 1.6, kCub: 3.4, lanz: 7, pie: 0.7 }, bulbo: { largo: 7, radio: 3.4 },
        popa: { largo: 0.14, espejoAgua: 0.6, espejoCub: 0.95, fondo: -1.5, run: 0.3 }, pantoque: { p: 4.5, pProa: 1.7, alto: 0.32 }, bota: 1.0,
        colores: { obra, bota: "oscuro", casco: gris, cubierta: grisOsc } },
      construir(t, x) {
        const ca = x.casco;
        // cubierta de vuelo: losa con canto gris y textura de marcas encima
        t.planta("pintura", DECK, YD - 1.4, YD, { color: grisOsc, bisel: 0.15 });
        // costados entre casco y losa (hangar cerrado) con portalones de ascensor
        t.planta("pintura", N.huella(19.6, -158, 150, { curva: 0.5, rp: 6 }), F - 0.5, YD - 1.3, { color: gris, bisel: 0.1 });
        for (const [z0, z1] of [[70, 88], [42, 60], [-55, -37]]) t.caja("mate", [-19.9, -19.5], [F + 0.2, YD - 2], [z0, z1], { color: "oscuro", r: 0 });
        t.caja("mate", [19.5, 19.9], [F + 0.2, YD - 2], [-90, -72], { color: "oscuro", r: 0 });
        // ascensores (plataformas a ras de cubierta, por fuera del casco)
        for (const [z0, z1] of [[70, 88], [42, 60], [-55, -37]]) t.caja("pintura", [-27.5, -19], [YD - 0.9, YD - 0.05], [z0, z1], { color: grisOsc, r: 0.1 });
        // isla: bloques ahusados, puente acristalado, mástil y radares planos
        const isla = [[-17, -14], [-17, 16], [-20, 20], [-25.4, 20], [-25.4, -14]];
        bloque(t, "pintura", isla, YD, YD + 13, 0.06, { color: gris });
        bloque(t, "fachada:puente", [[-17.6, -8], [-17.6, 14], [-20, 17], [-25, 17], [-25, -8]], YD + 13, YD + 16.5, 0.05, { color: gris });
        bloque(t, "fachada:puente", [[-18.2, -4], [-18.2, 11], [-20, 13], [-24.4, 13], [-24.4, -4]], YD + 16.5, YD + 19.5, 0.08, { color: gris });
        t.caja("pintura", [-24, -18.6], [YD + 19.5, YD + 20.2], [-3.5, 12], { color: gris });
        bloque(t, "pintura", [[-19.5, -2], [-19.5, 8], [-23.5, 8], [-23.5, -2]], YD + 20.2, YD + 27, 0.35, { color: gris });
        t.barra("metal", [-21.5, YD + 27, 3], [-21.5, YD + 44, 3], 0.7, { color: gris });
        for (const h of [32, 38]) t.barra("metal", [-25.5, YD + h, 3], [-17.5, YD + h, 3], 0.35, { color: gris });
        for (const [xx, zz, ry] of [[-17.05, 6, 90], [-25.45, 6, -90]]) t.caja("pintura", [xx - 0.25, xx + 0.25], [YD + 14, YD + 18.5], [zz - 2.6, zz + 2.6], { color: grisOsc, r: 0.2 });
        t.caja("pintura", [-24, -19], [YD + 14, YD + 18.5], [16.8, 17.3], { color: grisOsc, r: 0.2 });
        // defensas de punto (domos blancos) en barbetas bajo el canto de la cubierta: plataforma + ménsula
        for (const [lado, zz] of [[-1, 146], [1, 144], [1, -128], [-1, -148]]) {
          const xe = borde(zz, lado), xm = xe + lado * 2.3, xs = [xe - lado * 3, xe + lado * 4.4].sort((a, b) => a - b), xb = [xe - lado * 3, xe + lado * 0.3].sort((a, b) => a - b);
          t.caja("pintura", xs, [YD - 3.7, YD - 3.1], [zz - 3, zz + 3], { color: grisOsc, r: 0.1 });
          t.caja("pintura", xb, [YD - 3.15, YD - 1.35], [zz - 2.4, zz + 2.4], { color: gris, r: 0.1 });
          t.cil("pintura", 1.0, 1.5, [xm, YD - 2.35, zz], { color: gris });
          t.esfera("pintura", 1.15, [xm, YD - 1.45, zz], { color: "claro" });
        }
        // ascensor de babor (a popa de la pista angulada), a ras de cubierta y volado sobre el costado
        t.caja("pintura", [24, Math.max(36, borde(-81, 1) + 3)], [YD - 0.9, YD - 0.05], [-90, -72], { color: grisOsc, r: 0.1 });
        // deflectores de chorro: paneles abatidos a ras de cubierta, levemente alzados detrás del arranque
        if (!t.bajo) for (const [a, b] of cats) {
          const ra = Math.atan2(b[0] - a[0], b[1] - a[1]) / G;
          t.caja("metal", [-4.2, 4.2], [-0.12, 0.12], [-1.6, 1.6], { color: grisOsc, r: 0.04, pos: [a[0], YD + 0.75, a[1] - 4], rot: [-24, ra, 0] });
        }
        // cables de frenado
        for (let k = 0; k < 4; k++) {
          const s0 = 58 + k * 12, a = enEje(s0, -15), b = enEje(s0, 15);
          t.barra("metal", [a[0], YD + 0.12, a[1]], [b[0], YD + 0.12, b[1]], 0.12, { color: "oscuro" });
        }
        // antenas y botes en los costados, bita de proa
        for (const s of [1, -1]) { const za = 150, ya = F - 4, xa = ca.hw(za, ya); t.caja("mate", [s * xa - 0.6, s * xa + 0.6], [ya - 1.6, ya + 1.6], [za - 2.4, za + 2.4], { color: "oscuro", r: 0.5 }); }
        // luces
        t.farol([-17, YD + 19, 14], "#ff2a1a", { r: 0.45 }); t.farol([-25.5, YD + 19, 14], "#2aff6a", { r: 0.45 });
        t.farol([-21.5, YD + 44.4, 3], "#fff6e0", { r: 0.5 }); t.farol([0, F, -162.2], "#fff6e0", { r: 0.4 });
        for (let k = 0; k <= 12; k++) for (const d of [-15.5, 15.5]) { const p = enEje(10 + k * 16, d); t.farol([p[0], YD + 0.15, p[1]], k % 3 ? "#ffd59a" : "#8affb5", { grupo: "cub", r: 0.22 }); }
        for (let k = 0; k <= 8; k++) t.farol([-4, YD + 0.15, 0 + k * 18], "#fff2d0", { grupo: "cub", r: 0.2 });

        // ---- textura de la cubierta de vuelo
        const W = 1024, H = Math.round((W * (zmax - zmin)) / (xmax - xmin)), sx = W / (xmax - xmin), sz = H / (zmax - zmin);
        const P = (xx, zz) => [(xmax - xx) * sx, (zmax - zz) * sz];
        const tex = K.V.textura(W, H, (cx) => {
          cx.fillStyle = "#3b3f45"; cx.fillRect(0, 0, W, H);
          for (let k = 0; k < 2400; k++) { const r = K.hash(k, 71), r2 = K.hash(k, 73); cx.fillStyle = `rgba(${r > 0.5 ? 255 : 0},${r > 0.5 ? 255 : 0},${r > 0.5 ? 255 : 0},${0.025 + 0.03 * K.hash(k, 79)})`; cx.fillRect(r * W, r2 * H, 6 + 30 * K.hash(k, 83), 4 + 20 * K.hash(k, 89)); }
          const linea = (a, b, w, col, dash) => { cx.strokeStyle = col; cx.lineWidth = w * sx; cx.setLineDash(dash ? dash.map((q) => q * sz) : []); cx.beginPath(); cx.moveTo(...P(...a)); cx.lineTo(...P(...b)); cx.stroke(); };
          // pista angulada: bordes, eje discontinuo, zona de aterrizaje
          linea(enEje(0, 0), enEje(212, 0), 0.6, "#e8e8e4", [8, 6]);
          for (const d of [-12, 12]) linea(enEje(0, d), enEje(205, d), 0.5, "#e8e8e4");
          linea(enEje(40, -12), enEje(40, 12), 0.5, "#e8e8e4"); linea(enEje(100, -12), enEje(100, 12), 0.5, "#e8e8e4");
          for (let k = 0; k < 10; k++) linea(enEje(205 - k * 3, -12), enEje(205 - k * 3 - 1.5, 12), 0.25, "rgba(232,232,228,0.25)");
          // línea de seguridad roja/amarilla junto a la isla
          linea([-14, -110], [-14, 120], 0.45, "#d8b23a", [5, 3]);
          // catapultas: ranura oscura y línea de rodaje
          for (const [a, b] of cats) { linea(a, b, 0.35, "#191b1e"); linea(a, b, 0.12, "#d0d0cc"); }
          for (const [a] of cats) linea([a[0] - 1.5, a[1]], [a[0] + 1.5, a[1]], 0.6, "#d8b23a");
          // ascensores
          cx.setLineDash([]); cx.strokeStyle = "#d8b23a"; cx.lineWidth = 0.35 * sx;
          for (const [x0, x1, z0, z1] of [[-26, -19, 70, 88], [-26, -19, 42, 60], [-26, -19, -55, -37], [24, 36, -90, -72]]) { const p0 = P(x1, z1), p1 = P(x0, z0); cx.strokeRect(p0[0], p0[1], p1[0] - p0[0], p1[1] - p0[1]); }
          // borde de la cubierta
          cx.strokeStyle = "#e8e8e4"; cx.lineWidth = 0.4 * sx; cx.setLineDash([]); cx.beginPath(); DECK.forEach((q, i) => { const p = P(q[0] * 0.985, q[1] * 0.993); if (i) cx.lineTo(...p); else cx.moveTo(...p); }); cx.closePath(); cx.stroke();
          // numeral en la proa, legible desde popa
          if (numero) {
            cx.save(); const p = P(2, 142); cx.translate(p[0], p[1]); cx.fillStyle = "#ecece6"; cx.font = `700 ${Math.round(14 * sz)}px Arial, sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(numero, 0, 0); cx.restore();
            cx.save(); const p2 = P(enEje(18, 0)[0], -150); cx.translate(p2[0], p2[1]); cx.rotate(-ang); cx.fillStyle = "rgba(236,236,230,0.85)"; cx.font = `700 ${Math.round(9 * sz)}px Arial, sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(numero, 0, 0); cx.restore();
          }
        });
        tex.anisotropy = 16;
        const forma = new THREE.Shape(); DECK.forEach((q, i) => (i ? forma.lineTo(q[0], -q[1]) : forma.moveTo(q[0], -q[1])));
        const gd = new THREE.ShapeGeometry(forma); gd.rotateX(-Math.PI / 2);
        const pp = gd.attributes.position, uv = gd.attributes.uv;
        for (let i = 0; i < pp.count; i++) uv.setXY(i, (xmax - pp.getX(i)) / (xmax - xmin), (pp.getZ(i) - zmin) / (zmax - zmin));
        const mCub = K.mat("mate", "#ffffff", { map: tex, roughness: 0.86, color: K.mezcla("#ffffff", cubDef, 0.15) });
        mCub.envMapIntensity = 0.3; mCub.roughness = 0.92;   // antideslizante: sin brillo de cielo a contraluz
        const cub = K.malla(gd, mCub, false); cub.position.y = YD + 0.02; cub.name = "cubierta-vuelo"; x.mov.add(cub);

        // ---- aviones
        const nAv = K.clamp(Math.round(op.aviones || 0), 0, PUESTOS.length);
        const orden = PUESTOS.map((p, i) => ({ i, r: K.hash(i, op.semilla + 17) })).sort((a, b) => a.r - b.r).slice(0, nAv).map((q) => q.i).sort((a, b) => a - b);
        const puestosAv = PUESTOS.map((p) => ({ pos: [p[0], YD + 0.03, p[1]], rumbo: p[2] }));
        const aviones = [];
        const hayPieza = (() => { try { return !!VMBiblioteca.meta("avion_combate"); } catch (e) { return false; } })();
        if (nAv && hayPieza) {
          for (const i of orden) {
            const a = VMBiblioteca.crear("avion_combate", { en: K.V, tema: K.tema, detalle: op.detalleAviones || "muy_bajo", agregar: false, semilla: op.semilla + i,
              variante: K.hash(i, op.semilla + 23) < 0.7 ? "superioridad" : "caza_ligero", pintura: "naval", insignia: "baja", gancho: true, piloto: false, luces: 0, sombra: 0 });
            const p = puestosAv[i]; a.position.set(p.pos[0], p.pos[1], p.pos[2]); a.rotation.y = p.rumbo * G; x.mov.add(a); aviones.push(a.api || a);
          }
        } else if (nAv) {
          const im = new THREE.InstancedMesh(geoAvion(), K.mat("pintura", "#ffffff", { vertexColors: true, roughness: 0.5, clearcoat: 0.1 }), nAv);
          const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
          orden.forEach((i, k) => { const p = puestosAv[i]; e.set(0, p.rumbo * G, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(...p.pos), q, one); im.setMatrixAt(k, m4); });
          im.castShadow = true; im.receiveShadow = true; im.name = "aviones"; x.mov.add(im); aviones.push(im);
        }
        // numerales en la isla (costados planos)
        if (numero) { N.rotulo(K, x.mov, numero, [-25.72, YD + 9.5, 2], -90, 5.5, "claro"); N.rotulo(K, x.mov, numero, [-16.92, YD + 9.5, 2], 90, 5.5, "claro"); }
        const radares = [N.radar(K, x.mov, [-21.5, YD + 41, 3], 6, 18), N.radar(K, x.mov, [-21.5, YD + 29.2, -0.5], 4, 30)];
        const hs = [-1, 1].flatMap((s) => [N.helice(K, x.mov, [s * 6, -T * 0.6, -150], 3.2, 5, { sentido: s }), N.helice(K, x.mov, [s * 14, -T * 0.55, -138], 3.2, 5, { sentido: s })]);
        const tims = [N.timon(K, x.mov, [-6, -T * 0.45, -156], 7, 6, obra), N.timon(K, x.mov, [6, -T * 0.45, -156], 7, 6, obra)];
        return { radares, helices: hs, timones: tims,
          puestos: { puente: { pos: [-21.5, YD + 16.5, 12], rumbo: 0 }, cubierta: { pos: [0, YD, 40], rumbo: 0 }, proa: { pos: [0, YD, 160], rumbo: 0 }, popa: { pos: [0, YD, -150], rumbo: 180 }, aviones: puestosAv },
          partes: { aviones, cubiertaVuelo: cub } };
      },
    };
  }

  // ------------------------------------------------------------------ DESTRUCTOR y FRAGATA
  else if (v === "destructor" || v === "fragata") {
    const D = v === "destructor";
    const L = D ? 155 : 135, B = D ? 20 : 16.5, T = D ? 6.4 : 5.0, F = D ? 6.2 : 5.6;
    def = {
      nombre: v, L, B, T, F, alturaMax: D ? 46 : 38, vRef: 14, arranque: 14, inercia: 2.5, cb: 0.5, escora: { k: 5, max: 7 }, yFachada: F,
      casco: { arrufo: [D ? 3.4 : 2.8, -0.5], borda: 0, bordaProa: 0.9, abanico: 0.12, proa: { largo: 0.32, kAgua: 1.55, kCub: 2.0, lanz: D ? 7 : 6, pie: 2.4, m: 0.9 },
        bulbo: { largo: D ? 9 : 6, radio: D ? 2.1 : 1.6, y: 0.95 },
        popa: { largo: 0.12, espejoAgua: 0.72, espejoCub: 0.86, fondo: -0.8, run: 0.3 }, pantoque: { p: 2.6, pProa: 1.4, alto: 0.55 }, bota: 0.5,
        colores: { obra, bota: "oscuro", casco: gris, cubierta: cubDef } },
      construir(t, x) {
        const ca = x.casco, s = L / 155;
        const base = (z0, z1) => Math.min(ca.cubierta(z0), ca.cubierta(z1), ca.cubierta((z0 + z1) / 2)) - 0.05;   // apoyo en la cubierta (con arrufo)
        const negro = K.mezcla("oscuro", "neutro", 0.25);
        // panel plano sobre una cara de un bloque ahusado: centro de la cara (x, z) a la altura u (0…1) del bloque
        const panel = (canal, cx, cz, fx, fz, y, ry, lean, dims, color, geo) => {
          if (geo) t.add(canal, geo, { pos: [cx + fx, y, cz + fz], rot: [-lean, ry, 0], color });
          else t.caja(canal, [-dims[0] / 2, dims[0] / 2], [-dims[1] / 2, dims[1] / 2], [-0.12, 0.12], { pos: [cx + fx, y, cz + fz], rot: [-lean, ry, 0], color, r: 0.05 });
        };
        // ---- puente: caseta facetada y caseta de gobierno acristalada encima
        const zP = D ? 22 : 16, aP = B * 0.36, bP = D ? 13 : 10, chP = D ? 3.4 : 2.6, hP = D ? 7.5 : 6.5;
        const yP = base(zP - bP, zP + bP), yP1 = yP + hP;
        bloque(t, "pintura", octo(aP, bP, zP, chP), yP, yP1, 0.08, { color: gris });
        const bG = D ? 5.5 : 4.5, zG0 = zP + bP - bG - 0.6;
        bloque(t, "fachada:puente", octo(aP * 0.9, bG, zG0, chP * 0.7), yP1, yP1 + 3.1, 0.1, { color: gris });
        t.caja("pintura", [-aP * 0.92, aP * 0.92], [yP1 + 3.1, yP1 + 3.45], [zG0 - bG, zG0 + bG], { color: gris, r: 0.1 });
        // alerones del puente (de banda a banda, apoyados en el techo de la caseta)
        t.caja("pintura", [-B * 0.47, B * 0.47], [yP1 - 0.3, yP1 + 0.15], [zG0 + bG - 3.2, zG0 + bG - 0.4], { color: gris, r: 0.08 });
        const lean = Math.atan2(0.08 * aP, hP);
        if (D) {
          // cuatro paneles de radar octogonales, uno en cada chaflán de la caseta (proa-babor, proa-estribor, popa…)
          const f = 1 - 0.08 * 0.55, yPan = yP + hP * 0.55;
          for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
            const oct = new THREE.CylinderGeometry(1.85, 1.85, 0.25, 8); oct.rotateX(Math.PI / 2); oct.rotateZ(Math.PI / 8);
            const fx = sx * (aP - chP / 2) * f + sx * 0.18 * Math.SQRT1_2, fz = sz * (bP - chP / 2) * f + sz * 0.18 * Math.SQRT1_2;
            panel("pintura", 0, zP, fx, fz, yPan, Math.atan2(sx, sz) / G, lean, null, grisOsc, oct);
          }
          // mástil trípode inclinado a popa sobre el techo de la caseta, con verga y radar
          const top = [0, yP1 + 19, zP - 9];
          for (const p of [[2.2, yP1, zP - 3], [-2.2, yP1, zP - 3], [0, yP1, zP - 10]]) t.barra("metal", p, top, 0.55, { color: gris });
          t.barra("metal", [-4.5, yP1 + 14, zP - 8], [4.5, yP1 + 14, zP - 8], 0.28, { color: gris });
          t.barra("metal", top, [0, yP1 + 25, zP - 9.4], 0.28, { color: gris });
          // caseta central entre chimeneas (nivel 01), chimeneas trapezoidales con remate oscuro
          const yM = base(-31, 5);
          bloque(t, "pintura", octo(B * 0.3, 18, -13, 2), yM, yM + 2.8, 0.04, { color: gris });
          for (const zc of [-3, -24]) {
            bloque(t, "pintura", octo(2.4, 3.6, zc, 1.1), yM + 2.8, yM + 11.5, 0.28, { color: gris });
            t.caja("mate", [-1.5, 1.5], [yM + 11.45, yM + 11.75], [zc - 2.3, zc + 2.3], { color: "oscuro", r: 0 });
          }
          // caseta de popa y hangar, celdas de lanzamiento de popa sobre la caseta, domo sobre el hangar
          const yA = base(-56, -31);
          bloque(t, "pintura", octo(B * 0.34, 7, -38, 2), yA, yA + 6, 0.07, { color: gris });
          t.caja("pintura", [-B * 0.38, B * 0.38], [yA, yA + 6.2], [-56, -45], { color: gris, r: 0.2 });
          t.caja("mate", [-B * 0.3, B * 0.3], [yA + 0.3, yA + 5.2], [-56.05, -55.9], { color: grisOsc, r: 0 });     // puerta del hangar
          t.caja("mate", [-2.8, 2.8], [yA + 6, yA + 6.3], [-41.5, -34.5], { color: negro, r: 0.05 });
          t.cil("pintura", 0.9, 1.3, [0, yA + 6.85, -50], { color: gris }); t.esfera("pintura", 0.95, [0, yA + 7.9, -50], { color: "claro" });
          // bote semirrígido en su pescante (estribor) y lanzadores antibuque entre chimeneas, sobre la caseta central
          N.bote(t, 7, [-(B * 0.3 - 1.4), yM + 2.85, -13.5], { color: negro, colorCasco: grisOsc });
          t.barra("metal", [-(B * 0.3 - 0.3), yM + 2.8, -16], [-(B * 0.3 - 0.3), yM + 5.6, -16], 0.25, { color: gris });
          for (const sg of [1, -1]) t.caja("metal", [-0.7, 0.7], [-0.45, 0.45], [-2.2, 2.2], { pos: [1.6 + sg * 0.9, yM + 3.6, -13.5], rot: [-12, 25, 0], color: grisOsc, r: 0.05 });
          t.caja("metal", [0.4, 2.8], [yM + 2.8, yM + 3.2], [-15.5, -11.5], { color: gris, r: 0.05 });
        } else {
          // mástil integrado: torre piramidal sobre la caseta, paneles de radar planos en sus cuatro caras
          const zM = zP - 4, aM = 3.0, bM = 3.4, hM = 14.5, ah = 0.42;
          bloque(t, "pintura", octo(aM, bM, zM, 1), yP1, yP1 + hM, ah, { color: gris });
          const u = 0.35, f = 1 - ah * u, yPan = yP1 + hM * u, leanM = Math.atan2(ah * bM, hM);
          for (const [ry, fx, fz, w] of [[0, 0, bM * f, aM * 1.1], [180, 0, -bM * f, aM * 1.1], [90, aM * f, 0, bM * 1.1], [-90, -aM * f, 0, bM * 1.1]])
            panel("pintura", 0, zM, fx + Math.sin(ry * G) * 0.14, fz + Math.cos(ry * G) * 0.14, yPan, ry, leanM, [w * f, 2.8], grisOsc);
          t.barra("metal", [0, yP1 + hM, zM], [0, yP1 + hM + 6, zM], 0.3, { color: gris });
          // chimenea única trapezoidal
          const yF = base(-12, 0);
          bloque(t, "pintura", octo(2.5, 3.8, -6, 1.2), yF, yF + 10, 0.28, { color: gris });
          t.caja("mate", [-1.6, 1.6], [yF + 9.95, yF + 10.25], [-8.4, -3.6], { color: "oscuro", r: 0 });
          // caseta de popa con hangar, domo y bote; lanzadores antibuque a proa de la caseta
          const yA = base(-38, -12);
          bloque(t, "pintura", octo(B * 0.36, 12.5, -25, 2), yA, yA + 6.5, 0.06, { color: gris });
          t.caja("mate", [-B * 0.27, B * 0.27], [yA + 0.3, yA + 5.4], [-37.55, -37.4], { color: grisOsc, r: 0 });
          t.cil("pintura", 0.85, 1.2, [0, yA + 7.1, -33], { color: gris }); t.esfera("pintura", 0.9, [0, yA + 8.1, -33], { color: "claro" });
          N.bote(t, 6.5, [-(B * 0.36 - 1.6), yA + 6.55, -20], { color: negro, colorCasco: grisOsc });
          for (const sg of [1, -1]) t.caja("metal", [-0.65, 0.65], [-0.4, 0.4], [-2, 2], { pos: [sg * 1.6, yA + 7.1, -15], rot: [-12, sg * 20, 0], color: grisOsc, r: 0.05 });
          t.caja("metal", [-2.6, 2.6], [yA + 6.5, yA + 6.75], [-17, -13], { color: gris, r: 0.05 });
          t.cil("pintura", 0.85, 1.2, [0, yP1 + 3.45 + 0.6, zG0 - 2], { color: gris }); t.esfera("pintura", 0.9, [0, yP1 + 3.45 + 1.6, zG0 - 2], { color: "claro" });
        }
        // ---- cañón de proa: torreta facetada sobre su base, tubo inclinado
        const zG = D ? 52 : 45, yg = base(zG - 2.6, zG + 2.6);
        t.cil("pintura", 2.0, 0.6, [0, yg + 0.3, zG], { color: gris });
        bloque(t, "pintura", octo(1.9, 2.6, zG, 0.9), yg + 0.6, yg + 2.6, 0.25, { color: gris });
        t.cil("metal", 0.17, 6.4, [0, yg + 2.1, zG + 5.2], { rot: [86, 0, 0], color: gris });
        // ---- celdas de lanzamiento verticales a ras de cubierta (rejilla de tapas)
        const zV = D ? 39 : 32, yv = base(zV - 4, zV + 4);
        t.caja("mate", [-3.4, 3.4], [yv, yv + 0.3], [zV - 4, zV + 4], { color: negro, r: 0.05 });
        if (!t.bajo) {
          for (let i = -3; i <= 3; i++) t.caja("mate", [i * 0.95 - 0.04, i * 0.95 + 0.04], [yv + 0.3, yv + 0.33], [zV - 3.8, zV + 3.8], { color: gris, r: 0 });
          for (let j = -3; j <= 3; j++) t.caja("mate", [-3.3, 3.3], [yv + 0.3, yv + 0.33], [zV + j * 1.1 - 0.04, zV + j * 1.1 + 0.04], { color: gris, r: 0 });
        }
        // ---- cubierta de vuelo con marcas
        const zH0 = -L / 2 + 1.5, zH1 = D ? -56.3 : -37.8, cH = (zH0 + zH1) / 2;
        const yh = (z) => ca.cubierta(z);
        if (!t.bajo) {
          const anillo = new THREE.RingGeometry(3.6, 4.0, 40); anillo.rotateX(-Math.PI / 2);
          t.add("mate", anillo, { pos: [0, yh(cH) + 0.04, cH], color: "claro" });
          t.barra("mate", [0, yh(zH0 + 2) + 0.03, zH0 + 2], [0, yh(zH1 - 1) + 0.03, zH1 - 1], 0.3, { color: "claro" });
        }
        // ---- escobenes (anclas) a proa, barandas a proa
        for (const sg of [1, -1]) { const za = L * 0.42, ya = ca.cubierta(za) - 1.6, xa = ca.hw(za, ya); t.caja("mate", [sg * xa - 0.35, sg * xa + 0.35], [ya - 0.9, ya + 0.9], [za - 1.3, za + 1.3], { color: "oscuro", r: 0.3 }); }
        const br = (sg) => [L * 0.15, L * 0.3, L * 0.42].map((z) => [sg * (ca.hw(z, ca.cubierta(z)) - 0.2), ca.cubierta(z), z]).concat([[sg * 0.2, ca.cubierta(L * 0.49), L * 0.49]]);
        t.baranda(br(1), { alto: 0.9, paso: 2 }); t.baranda(br(-1), { alto: 0.9, paso: 2 });
        // ---- luces
        t.farol([B * 0.47, yP1 + 0.4, zG0 + bG - 1.8], "#ff2a1a", { r: 0.25 }); t.farol([-B * 0.47, yP1 + 0.4, zG0 + bG - 1.8], "#2aff6a", { r: 0.25 });
        t.farol([0, D ? yP1 + 25.3 : yP1 + 20.8, D ? zP - 9.4 : zP - 4], "#fff6e0", { r: 0.3 }); t.farol([0, ca.cubierta(-L / 2) + 0.8, -L / 2 - 0.1], "#fff6e0", { r: 0.25 });
        for (let k = 0; k < 6; k++) { const z = zH0 + 3 + k * ((zH1 - zH0 - 6) / 5); t.farol([(k % 2 ? 1 : -1) * B * 0.32, yh(z) + 0.12, z], "#8affb5", { grupo: "cub", r: 0.15 }); }
        // ---- numeral en las amuras: plano tangente al costado, fuera del casco en todo su ancho
        if (numero) {
          const alto = 2.4, ancho = alto * (Math.max(64, numero.length * 70 + 40) / 128), zn = L * 0.3, yn = ca.cubierta(zn) - 2.2;
          let xm = 0; for (let k = -1; k <= 1; k += 0.25) xm = Math.max(xm, ca.hw(zn + (k * ancho) / 2, yn), ca.hw(zn + (k * ancho) / 2, yn - alto / 2), ca.hw(zn + (k * ancho) / 2, yn + alto / 2));
          const an = Math.atan2(ca.hw(zn + ancho / 2, yn) - ca.hw(zn - ancho / 2, yn), ancho);
          N.rotulo(K, x.mov, numero, [xm + 0.15, yn, zn], 90 - an / G, alto, "claro"); N.rotulo(K, x.mov, numero, [-(xm + 0.15), yn, zn], -90 + an / G, alto, "claro");
        }
        const radar = N.radar(K, x.mov, D ? [0, yP1 + 14.6, zP - 8] : [0, yP1 + hMastil(), zP - 4], D ? 3.2 : 3.4, 26);
        function hMastil() { return 14.5 + 2.2; }
        const hs = [N.helice(K, x.mov, [3.2 * s, -T * 0.6, -L / 2 + 14], 2.3, 5), N.helice(K, x.mov, [-3.2 * s, -T * 0.6, -L / 2 + 14], 2.3, 5, { sentido: -1 })];
        const tims = [N.timon(K, x.mov, [3.2 * s, -T * 0.5, -L / 2 + 9], 3.2, 3, obra), N.timon(K, x.mov, [-3.2 * s, -T * 0.5, -L / 2 + 9], 3.2, 3, obra)];
        const yC = D ? base(-31, 5) + 11.9 : base(-12, 0) + 10.4;
        return { radares: [radar], helices: hs, timones: tims, chimeneas: D ? [[0, yC, -3, 1.8], [0, yC, -24, 1.8]] : [[0, yC, -6, 1.8]],
          puestos: { puente: { pos: [0, yP1, zG0], rumbo: 0 }, proa: { pos: [0, ca.cubierta(L * 0.42), L * 0.42], rumbo: 0 }, popa: { pos: [0, yh(-L / 2 + 4), -L / 2 + 4], rumbo: 180 }, cubierta: { pos: [0, ca.cubierta(zV + 8), zV + 8], rumbo: 0 }, helicoptero: { pos: [0, yh(cH), cH], rumbo: 0 } } };
      },
    };
  }

  // ------------------------------------------------------------------ SUBMARINO
  else {
    const L = 110, R = 5, top = 1.25, yc = top - R, T = R - top + R * 0;   // calado = R + (R − top)... (desde el agua hasta el fondo del casco)
    def = {
      nombre: "submarino", L, B: 2 * R, T: 2 * R - top, F: top, alturaMax: 10.6, vRef: 9, arranque: 16, inercia: 2, cb: 0.75, sub: true,
      escora: { k: 3, max: 5 }, yFachada: 0, bigote: { z: L * 0.47, largo: L * 0.2, ancho: R * 1.4 }, casco: null, tamHalo: 0.6,
      construir(t, x) {
        const cOsc = c(op.colorCasco, K.mezcla("oscuro", "neutro", 0.12)), cVela = K.mezcla(cOsc, "neutro", 0.05);
        // casco de revolución: proa elíptica, cuerpo cilíndrico, popa cónica
        const perfil = [], n = t.bajo ? 22 : 48;
        for (let i = 0; i <= n; i++) {
          const u = i / n, z = -L / 2 + u * L;
          let r;
          if (z > L / 2 - 14) { const q = (z - (L / 2 - 14)) / 14; r = R * Math.sqrt(Math.max(0, 1 - q * q)); }
          else if (z < -L / 2 + 30) { const q = (-L / 2 + 30 - z) / 30; r = R * (1 - 0.86 * Math.pow(q, 1.6)); }
          else r = R;
          perfil.push(new THREE.Vector2(Math.max(r, 0.001), z));
        }
        const lat = new THREE.LatheGeometry(perfil, t.bajo ? 16 : 40); lat.rotateX(Math.PI / 2);   // eje del torno (y) → z
        const gl = lat.toNonIndexed(); N.normales(gl, 50);
        t.add("pintura", gl, { pos: [0, yc, 0], color: cOsc });
        // vela (aleta de perfil hidrodinámico) con timones de vela
        const vela = new THREE.Shape(); const vl = 13, vw = 1.25;
        for (let k = 0; k < 32; k++) {     // gota: frente redondo (+z), cola afilada
          const a = (k / 32) * Math.PI * 2, u = Math.cos(a), zz = u * vl / 2, xx = Math.sin(a) * vw * (u > 0 ? Math.sqrt(1 - u * u * 0.6) / Math.sqrt(1 - 0.6 * u * u) : 0.25 + 0.75 * (1 + u));
          k ? vela.lineTo(xx, -zz) : vela.moveTo(xx, -zz);
        }
        vela.closePath();
        t.add("pintura", (() => { const g2 = new THREE.ExtrudeGeometry(vela, { depth: 8.4, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.3, bevelSegments: 3, curveSegments: 12 }); g2.rotateX(-Math.PI / 2);
          // perfil lateral: borde de ataque redondeado arriba, borde de salida que cae hacia popa, filete ancho en la base
          const pv = g2.attributes.position;
          for (let i = 0; i < pv.count; i++) {
            const y = pv.getY(i), u = K.clamp(y / 8.4, 0, 1); let z = pv.getZ(i), xx = pv.getX(i);
            if (z < 0) z *= 1 - 0.22 * u;
            const fr = vl / 2 - 2; if (z > fr && u > 0.78) z -= ((u - 0.78) / 0.22) * 1.6 * ((z - fr) / 2);
            xx *= (1 - 0.15 * u) * (1 + 0.5 * Math.pow(1 - u, 8));
            pv.setXYZ(i, xx, y, z);
          }
          g2.computeVertexNormals(); return g2; })(), { pos: [0, top - 0.6, 26], color: cVela });
        for (const s of [1, -1]) t.caja("pintura", [s * 0.9, s * 4.9].sort((a, b) => a - b), [6.4, 6.75], [27.2, 30.6], { color: cVela, r: 0.15 });
        // planos de popa en cruz y timón
        for (const [rx, rz] of [[0, 0], [0, 90], [0, 180], [0, 270]]) {
          const pl = new THREE.BoxGeometry(0.35, 4.4, 4.2); pl.translate(0, 2.9, 0);
          t.add("pintura", pl, { pos: [0, yc, -L / 2 + 9], rot: [0, 0, rz], orden: "XYZ", color: cOsc });
        }
        t.cil("pintura", 1.45, 2.6, [0, yc, -L / 2 + 2.6], { rot: [90, 0, 0], color: cOsc, abierto: false, r2: 1.75 });
        // escotillas y cubierta plana
        if (!t.bajo) for (const z of [12, 40, -20, -32]) t.cil("mate", 0.7, 0.08, [0, top + 0.02, z], { color: K.mezcla(cOsc, "neutro", 0.2) });
        // mástiles / periscopio (grupo que sube)
        const mast = new THREE.Group(); mast.position.set(0, top - 0.6 + 8.6, 26.5); x.mov.add(mast);
        const mM = K.mat("metal", K.mezcla(cOsc, "neutro", 0.2));
        for (const [xx, zz, h, r] of [[0, 1.4, 5.2, 0.22], [0.4, -1.6, 4.2, 0.28], [-0.4, -0.2, 3.6, 0.18]]) { const m = K.malla(new THREE.CylinderGeometry(r, r, h, 10), mM); m.position.set(xx, -h / 2, zz); mast.add(m); }
        t.farol([0.9, 8.2, 22], "#ff2a1a", { r: 0.16 }); t.farol([-0.9, 8.2, 22], "#2aff6a", { r: 0.16 }); t.farol([0, 9.2, 26], "#fff6e0", { r: 0.18 }); t.farol([0, top + 0.6, -40], "#fff6e0", { r: 0.15 });
        const hel = N.helice(K, x.mov, [0, yc, -L / 2 + 0.4], 1.6, 7);
        const sub = { inmersion: op.inmersion || 0, periscopio: 0 };
        const prof = top + 8.6 + 2.2;
        return { helices: [hel], api: sub, partes: { mastiles: mast },
          dy: () => -K.clamp(apiRef.inmersion, 0, 1.2) * prof,
          puestos: { puente: { pos: [0, top + 8.6 - 0.6, 29], rumbo: 0 }, cubierta: { pos: [0, top, 10], rumbo: 0 }, proa: { pos: [0, top - 0.2, 40], rumbo: 0 }, popa: { pos: [0, top, -30], rumbo: 180 } },
          actualizar(tt, api) {
            const im = K.clamp(api.inmersion, 0, 1.2);
            mast.position.y = top - 0.6 + 8.6 + K.clamp(api.periscopio, 0, 1) * 4.6 - 0.2;
            api.flotar = 1 - 0.85 * K.clamp(im, 0, 1);
          } };
      },
    };
  }
  let apiRef = null;
  const api = N.barco(K, op, def);
  apiRef = api;
  return api;
});
