/* BIBLIOTECA · barco_pasajeros — buques de pasaje a escala real y sin marcas: crucero (330 m, 17 cubiertas con
 * balcones, piscinas, tobogán, chimenea y botes salvavidas), ferry (180 m, de carga rodada con rampa de popa) y
 * transatlantico clásico (270 m, casco negro con ojos de buey, 2–4 chimeneas inclinadas y dos mástiles).
 * Origen = punto del casco a nivel del agua en el centro de la eslora (flotación en y = 0); proa +z; babor (+x)
 * lleva la luz roja y estribor (−x) la verde. Requiere flota.js (base común VMNaval). Solo usa V (vm-3d.js).
 *
 * const c = VMBiblioteca.crear("barco_pasajeros", {en: V, variante: "crucero", agua: entorno}).api;
 * c.recorrer({puntos: [[0, -400], [60, 0], [0, 400]], velocidad: 10});   // gira con inercia y escora hacia fuera
 * VM.tl.to(c, {ventanas: 1, luces: 1, duration: 2}, 3);                     // de noche
 * Parámetros: variante · detalle ("alto" | "bajo": flotas lejanas, ~4 draw calls) · colorCasco, colorObra (obra
 *   viva), colorSuper (superestructura), colorFranja (librea; null = sin franja), colorChimenea, colorCubierta,
 *   colorBotes (nombre de paleta, índice o "#hex") · chimeneas (transatlántico: 2–4) · nombre (texto inventado
 *   pintado en la popa; "" = ninguno) · luces, ventanas, focos (0…1 al empezar; null = 1 con tema nocturno) ·
 *   agua (api de entorno, terreno o bioma, o número = nivel; null = mar propio en y = 0) · mar (amplitud del
 *   oleaje propio, 1) · direccionOlas (°) · parche (true: disco de agua bajo el barco, para estudio y hojas) ·
 *   apoyo ("flotacion" | "quilla": sin agua, quilla en y = 0) · estela (true) · humo (false) · viento (m/s) ·
 *   semilla.
 * api (ANIMABLES con GSAP): velocidad (m/s si no usas recorrer: estela y bigote) · giro (°/s) · escora, trimado
 *   (° extra) · luces (navegación) · ventanas · focos (cubierta) · humo · mar · flotar (0 = quieto) · estela
 *   (factor) · radar (factor de giro) · recorrer({puntos: [[x,z]…], t0, velocidad, arranque (s; def. 18 crucero),
 *   curva}) → {t1, largo} · medidas {eslora, manga, calado, francobordo, puntal, alturaMax, toneladas} ·
 *   puestos {puente, proa, popa, cubierta} ({pos, rumbo}) · montar(objeto, puesto) (lo hace hijo del barco:
 *   cabecea y balancea con él) · aMundo([x,y,z]) → Vector3 · nivel (y del agua) · estado {v, omega, heave,
 *   cabeceo, balance} · partes {mov, casco, mallas, halos, estela, bigote, fachadas}.
 */
VMBiblioteca.definir("barco_pasajeros", /*META*/{
  "id": "barco_pasajeros",
  "nombre": "Barco de pasajeros",
  "categoria": "vehiculos",
  "etiquetas": ["barco", "buque", "crucero", "ferry", "transbordador", "transatlantico", "pasajeros", "mar", "puerto", "naval", "vacaciones", "escala"],
  "descripcion": "Crucero de 330 m con 17 cubiertas de balcones, piscinas y botes; ferry de 180 m; transatlántico clásico de 270 m con chimeneas inclinadas. Flota en su línea de agua, sigue rutas con inercia y escora, deja estela y enciende luces y ventanas.",
  "dimensiones": {"largo": 330, "ancho": 42, "alto": 84, "nota": "crucero: eslora 330, manga 38 (42 con alerones), calado 8,8, altura sobre el agua 75; ferry 180 × 28 × 6,5 (36 sobre el agua); transatlántico 270 × 28 × 10,5 (52 sobre el agua)"},
  "apoyo": "flotación en y = 0 (origen en el centro de la eslora, al nivel del agua); proa +z; babor +x",
  "requiere": ["flota"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "crucero", "tipo": "texto", "opciones": ["crucero", "ferry", "transatlantico"]},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "colorCasco": {"defecto": null, "tipo": "color"},
    "colorObra": {"defecto": null, "tipo": "color"},
    "colorSuper": {"defecto": null, "tipo": "color"},
    "colorFranja": {"defecto": null, "tipo": "color"},
    "colorChimenea": {"defecto": null, "tipo": "color"},
    "colorCubierta": {"defecto": null, "tipo": "color"},
    "colorBotes": {"defecto": "secundario", "tipo": "color"},
    "chimeneas": {"defecto": 3, "tipo": "numero"},
    "nombre": {"defecto": "", "tipo": "texto"},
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
  "variantes": ["crucero", "ferry", "transatlantico"],
  "presets": {
    "crucero_noche": {"variante": "crucero", "ventanas": 1, "luces": 1, "focos": 1},
    "crucero_azul": {"variante": "crucero", "colorCasco": "primario", "colorFranja": null},
    "ferry_rojo": {"variante": "ferry", "colorFranja": "secundario", "colorChimenea": "secundario"},
    "transatlantico_cuatro": {"variante": "transatlantico", "chimeneas": 4}
  },
  "animaciones": ["recorrer", "velocidad (estela y bigote)", "giro", "escora", "trimado", "luces", "ventanas", "focos", "humo", "mar", "radar"],
  "muestras": [
    {"titulo": "crucero", "opciones": {"variante": "crucero", "parche": true}, "vista": {"az": 35, "el": 16}},
    {"titulo": "crucero · popa y piscinas", "opciones": {"variante": "crucero", "parche": true}, "vista": {"az": 200, "el": 30}},
    {"titulo": "crucero · noche", "opciones": {"variante": "crucero", "parche": true, "ventanas": 1, "luces": 1, "focos": 1}, "vista": {"az": 60, "el": 10}},
    {"titulo": "ferry", "opciones": {"variante": "ferry", "parche": true, "colorFranja": "secundario"}, "vista": {"az": -40, "el": 14}},
    {"titulo": "transatlántico", "opciones": {"variante": "transatlantico", "parche": true}, "vista": {"az": 70, "el": 10}},
    {"titulo": "crucero · casco (quilla)", "opciones": {"variante": "crucero", "apoyo": "quilla"}, "vista": {"az": 90, "el": 3}}
  ]
}/*FIN_META*/, function (K, op) {
  const N = window.VMNaval, { THREE } = K, G = N.G;
  if (!N) throw new Error("[barco_pasajeros] carga biblioteca/piezas/flota.js antes");
  const v = op.variante;
  const c = (x, d) => (x === undefined || x === null ? d : x);
  const obraDef = K.mezcla("freno", "oscuro", 0.5);
  let def;

  // ------------------------------------------------------------------ CRUCERO
  if (v === "crucero" || !["ferry", "transatlantico"].includes(v)) {
    if (v !== "crucero") console.warn(`[barco_pasajeros] variante «${v}» desconocida; se usa crucero`);
    const L = 330, B = 38, T = 8.8, F = 14, cSup = c(op.colorSuper, "claro"), cCasco = c(op.colorCasco, "claro");
    def = {
      nombre: "crucero", L, B, T, F, alturaMax: 75, vRef: 11, arranque: 18, inercia: 4, cb: 0.68,
      escora: { k: 7, max: 4 }, yFachada: 14,
      casco: { arrufo: [3.5, 0.6], borda: 0.3, bordaProa: 1.6, proa: { largo: 0.2, kAgua: 1.6, kCub: 2.6, lanz: 7, pie: 0.7 }, bulbo: { largo: 7, radio: 2.9 },
        popa: { largo: 0.12, espejoAgua: 0.62, espejoCub: 0.9, fondo: -1.4, run: 0.28 }, pantoque: { p: 5, pProa: 1.7, alto: 0.3 }, bota: 0.6,
        franja: op.colorFranja === null ? null : [9.4, 11.2], colores: { obra: c(op.colorObra, obraDef), bota: "oscuro", casco: cCasco, franja: c(op.colorFranja, "primario"), cubierta: c(op.colorCubierta, K.mezcla("neutro", "claro", 0.35)), interior: cSup } },
      construir(t, x) {
        const fa = "fachada:balcon", fv = "fachada:ventana", fp = "fachada:puente";
        const ca = x.casco;
        // cubierta de botes (retranqueada) y bloque principal escalonado a popa
        t.planta(fv, N.huella(15.2, -150, 126, { curva: 0.75 }), 14, 20.2, { color: cSup });
        t.planta(fa, N.huella(19.6, -152, 122, { curva: 0.6, rp: 4 }), 20.2, 32, { color: cSup });
        t.planta(fa, N.huella(19.6, -140, 118, { curva: 0.62, rp: 5 }), 32, 43.8, { color: cSup });
        t.planta(fa, N.huella(19.2, -124, 110, { curva: 0.66, rp: 6 }), 43.8, 52.6, { color: cSup });
        t.planta(fv, N.huella(17.6, -100, 98, { curva: 0.7, rp: 6 }), 52.6, 58.6, { color: cSup });
        // puente con alerones
        t.planta(fp, N.huella(21.2, 104, 116, { curva: 0.12, rp: 1 }), 43.8, 47.6, { color: cSup });
        // terrazas de popa: cubiertas de madera en cada escalón
        const madera = K.mezcla("madera" in K.tema.paleta ? K.tema.paleta.madera[1] : "#b4875a", "claro", 0.2);
        for (const [y, zA, zB, a] of [[20.25, -150, -142, 18], [32.05, -139, -128, 18.6], [43.85, -123, -104, 18.2], [52.65, -99, -90, 16]]) t.caja("mate", [-a, a], [y, y + 0.12], [zA, zB], { color: madera, r: 0 });
        // cubierta superior: solario, piscinas y tobogán
        t.caja("mate", [-16.5, 16.5], [58.6, 58.75], [-94, 94], { color: madera, r: 0 });
        const agua = K.mezcla("#3fb3d6", "primario", 0.15);
        for (const [z0, z1, a] of [[-18, 4, 6.5], [16, 30, 5]]) {
          t.caja("pintura", [-a - 1.2, a + 1.2], [58.75, 59.3], [z0 - 1.2, z1 + 1.2], { color: "claro", r: 0.2 });
          t.caja("vidrio", [-a, a], [59.31, 59.36], [z0, z1], { color: agua, r: 0 });
        }
        if (!t.bajo) {
          const hel = []; for (let k = 0; k <= 40; k++) { const u = k / 40, a = u * Math.PI * 5; hel.push(new THREE.Vector3(9 + 3.5 * Math.cos(a), 72 - u * 12.5, -48 + 3.5 * Math.sin(a))); }
          hel.push(new THREE.Vector3(5, 59.4, -40));
          t.add("pintura", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hel), 90, 0.65, 8, false), { color: c(op.colorFranja, "acento") });
          t.cil("metal", 0.35, 13, [9, 65.5, -48], { color: "neutro" });
          for (const z of [-60, -30, 0, 30, 60]) for (const s of [1, -1]) t.caja("pintura", [s * 15.5 - 0.6, s * 15.5 + 0.6], [58.7, 59.3], [z - 1.4, z + 1.4], { color: "claro" });
        }
        // barandas de vidrio del solario
        t.caja("vidrio", [16.6, 16.75], [58.6, 59.8], [-94, 94], { r: 0 }); t.caja("vidrio", [-16.75, -16.6], [58.6, 59.8], [-94, 94], { r: 0 });
        // chimenea: perfil inclinado hacia popa, con remate en el color de la librea
        const cCh = c(op.colorChimenea, cSup);
        t.perfil("pintura", [[-96, 58.6], [-66, 58.6], [-70, 72], [-90, 75], [-100, 74]], 11, { color: cCh, bisel: 0.6 });
        t.perfil("pintura", [[-71.4, 70.5], [-70, 72], [-90, 75], [-100, 74], [-99.2, 72.6], [-89.5, 73.6]], 11.2, { color: c(op.colorFranja, "primario"), bisel: 0.3 });
        t.cil("mate", 1.1, 2, [2.2, 75, -88], { color: "oscuro" }); t.cil("mate", 1.1, 2, [-2.2, 75, -88], { color: "oscuro" });
        // mástil de radares sobre el puente
        t.perfil("pintura", [[86, 58.6], [96, 58.6], [93, 66], [89, 66]], 3, { color: cSup, bisel: 0.2 });
        t.cil("metal", 0.25, 6, [0, 69, 91], { color: "claro" });
        // botes salvavidas colgados bajo el voladizo
        const cb = c(op.colorBotes, "secundario");
        for (let k = 0; k < 9; k++) {
          const z = -112 + k * 25;
          if (z > 100) continue;
          for (const s of [1, -1]) {
            N.bote(t, 12, [s * 17, 15.2, z], { color: cb });
            t.barra("metal", [s * 15.2, 19.8, z - 4], [s * 17.3, 19.4, z - 4], 0.35, { color: "neutro" });
            t.barra("metal", [s * 15.2, 19.8, z + 4], [s * 17.3, 19.4, z + 4], 0.35, { color: "neutro" });
          }
        }
        // proa: castillo con molinetes, bitas y escobenes (anclas)
        for (const s of [1, -1]) {
          t.cil("metal", 0.9, 1.6, [s * 3.5, F + 3.4 + 0.8, 140], { rot: [0, 0, 90], color: "oscuro" });
          for (const z of [128, 150]) t.cil("metal", 0.35, 1, [s * 6, F + 3 + 0.5, z], { color: "oscuro" });
          const za = 148, ya = F - 3.5, xa = ca.hw(za, ya);
          t.caja("mate", [s * xa - 0.6, s * xa + 0.6], [ya - 1.4, ya + 1.4], [za - 2.2, za + 2.2], { color: "oscuro", r: 0.5 });
        }
        t.baranda([[ca.hw(124, F + 3) - 0.3, F + 3.3, 124], [ca.hw(150, F + 3.5) - 0.3, F + 3.6, 150], [0.3, F + 3.8, 162]], { alto: 1.1, paso: 2.5 });
        t.baranda([[-(ca.hw(124, F + 3) - 0.3), F + 3.3, 124], [-(ca.hw(150, F + 3.5) - 0.3), F + 3.6, 150], [-0.3, F + 3.8, 162]], { alto: 1.1, paso: 2.5 });
        // luces de navegación y de cubierta
        t.farol([21.6, 46.6, 110], "#ff2a1a", { r: 0.5 }); t.farol([-21.6, 46.6, 110], "#2aff6a", { r: 0.5 });
        t.farol([0, 72.4, 91], "#fff6e0", { r: 0.5 }); t.farol([0, 15.8, -165.2], "#fff6e0", { r: 0.45 });
        for (let z = -88; z <= 88; z += 16) for (const s of [1, -1]) t.farol([s * 16.4, 60.6, z], "#ffcf8a", { grupo: "cub", r: 0.3 });
        for (let z = -140; z <= 110; z += 20) for (const s of [1, -1]) t.farol([s * 15.4, 19.6, z], "#ffd9a0", { grupo: "cub", r: 0.25 });
        // radar giratorio
        const radar = new THREE.Group(); radar.position.set(0, 72, 91); radar.userData.rpm = 22;
        const barra = K.malla(new THREE.BoxGeometry(7, 0.45, 0.6), K.mat("plastico", "claro")); radar.add(barra);
        x.mov.add(radar);
        if (op.nombre) N.rotulo(K, x.mov, op.nombre, [0, 11, -165.3], 180, 2.4, c(op.colorFranja, "oscuro"));
        return {
          radares: [radar], chimeneas: [[2.2, 76, -88, 1.6], [-2.2, 76, -88, 1.6]],
          puestos: { puente: { pos: [0, 43.8, 108], rumbo: 0 }, proa: { pos: [0, F + 3.6, 150], rumbo: 0 }, popa: { pos: [0, 20.4, -146], rumbo: 180 }, cubierta: { pos: [0, 58.8, 40], rumbo: 0 } },
        };
      },
    };
  }

  // ------------------------------------------------------------------ FERRY
  else if (v === "ferry") {
    const L = 180, B = 28, T = 6.5, F = 10, cSup = c(op.colorSuper, "claro");
    def = {
      nombre: "ferry", L, B, T, F, alturaMax: 36, vRef: 10, arranque: 12, inercia: 2.5, cb: 0.6, escora: { k: 7, max: 5 }, yFachada: 10,
      casco: { arrufo: [3, 0.5], borda: 0.3, bordaProa: 1.4, proa: { largo: 0.22, kAgua: 1.6, kCub: 2.4, lanz: 6, pie: 0.7 }, bulbo: { largo: 3.6, radio: 1.8 },
        popa: { largo: 0.1, espejoAgua: 0.75, espejoCub: 0.92, fondo: -0.8, run: 0.25 }, pantoque: { p: 5, pProa: 1.7, alto: 0.32 }, bota: 0.5,
        franja: op.colorFranja === null ? null : [5.2, 7.4], colores: { obra: c(op.colorObra, obraDef), bota: "oscuro", casco: c(op.colorCasco, "claro"), franja: c(op.colorFranja, "primario"), cubierta: c(op.colorCubierta, K.mezcla("neutro", "claro", 0.3)), interior: cSup } },
      construir(t, x) {
        const ca = x.casco;
        t.planta("fachada:corrida", N.huella(13.4, -74, 56, { curva: 0.4, rp: 2 }), 10, 15.6, { color: cSup });
        t.planta("fachada:ventana", N.huella(10.9, -66, 50, { curva: 0.45, rp: 3 }), 15.6, 24, { color: cSup });
        t.planta("fachada:puente", N.huella(14.6, 40, 50, { curva: 0.18, rp: 1 }), 24, 27.4, { color: cSup });
        t.caja("mate", [-12.6, 12.6], [24.02, 24.15], [-62, 38], { color: K.mezcla("neutro", "claro", 0.4), r: 0 });
        // chimeneas gemelas
        const cCh = c(op.colorChimenea, c(op.colorFranja, "primario"));
        for (const s of [1, -1]) {
          t.perfil("pintura", [[-60, 24], [-48, 24], [-50, 32.5], [-58, 33]], 4.2, { color: cCh, bisel: 0.4, pos: [s * 6, 0, 0] });
          t.cil("mate", 0.7, 1.2, [s * 6, 33.2, -55], { color: "oscuro" });
        }
        // mástil, radar, rampa de popa y visera de proa
        t.cil("metal", 0.25, 7, [0, 30.9, 46], { color: "claro" });
        t.caja("mate", [-7, 7], [1.2, 8.8], [-90.15, -89.95], { color: K.mezcla("oscuro", "neutro", 0.3), r: 0 });
        for (const s of [1, -1]) t.barra("mate", [s * ca.hw(78, 6) + s * 0.02, 1.5, 78], [s * ca.hw(80, F + 2) + s * 0.02, F + 2, 80], 0.15, { color: "oscuro" });
        const cb = c(op.colorBotes, "secundario");
        for (const z of [-40, -20, 0, 20]) for (const s of [1, -1]) {      // botes sobre el techo del bloque bajo, en pescantes
          N.bote(t, 9, [s * 12.5, 15.75, z], { color: cb });
          for (const dz of [-3, 3]) t.barra("metal", [s * 11.0, 15.6, z + dz], [s * 12.9, 19.4, z + dz], 0.25, { color: "neutro" });
        }
        N.ojos(t, ca, 8.4, -60, 60, 4, 0.28);
        t.farol([14.9, 26.2, 46], "#ff2a1a", { r: 0.4 }); t.farol([-14.9, 26.2, 46], "#2aff6a", { r: 0.4 });
        t.farol([0, 34.6, 46], "#fff6e0", { r: 0.4 }); t.farol([0, 11, -90.2], "#fff6e0", { r: 0.35 });
        for (let z = -60; z <= 36; z += 12) for (const s of [1, -1]) t.farol([s * 13.6, 25, z], "#ffcf8a", { grupo: "cub", r: 0.25 });
        const radar = new THREE.Group(); radar.position.set(0, 33.6, 46); radar.userData.rpm = 24;
        radar.add(K.malla(new THREE.BoxGeometry(4.5, 0.35, 0.45), K.mat("plastico", "claro"))); x.mov.add(radar);
        if (op.nombre) N.rotulo(K, x.mov, op.nombre, [0, 9.4, -90.3], 180, 1.6, "oscuro");
        return { radares: [radar], chimeneas: [[6, 34, -55, 1.1], [-6, 34, -55, 1.1]],
          puestos: { puente: { pos: [0, 24, 46], rumbo: 0 }, proa: { pos: [0, F + 2.6, 80], rumbo: 0 }, popa: { pos: [0, 15.7, -70], rumbo: 180 }, cubierta: { pos: [0, 24.2, -20], rumbo: 0 } } };
      },
    };
  }

  // ------------------------------------------------------------------ TRANSATLÁNTICO
  else {
    const L = 270, B = 28, T = 10.5, F = 18, cSup = c(op.colorSuper, "claro"), nCh = K.clamp(Math.round(op.chimeneas || 3), 1, 4);
    def = {
      nombre: "transatlantico", L, B, T, F, alturaMax: 52, vRef: 11.5, arranque: 20, inercia: 3.5, cb: 0.66, escora: { k: 7, max: 4.5 }, yFachada: 18,
      casco: { arrufo: [4.2, 2.2], borda: 0.4, bordaProa: 1.2, proa: { largo: 0.2, kAgua: 1.9, kCub: 2.4, lanz: 0.6, pie: 0.25, m: 0.85 },
        popa: { largo: 0.12, espejoAgua: 0.12, espejoCub: 0.42, fondo: -1.6, run: 0.24 }, pantoque: { p: 4, pProa: 2, alto: 0.3 }, bota: 0.45,
        franja: [17.0, 17.5], colores: { obra: c(op.colorObra, obraDef), bota: "claro", casco: c(op.colorCasco, "oscuro"), franja: c(op.colorFranja, "acento"), cubierta: c(op.colorCubierta, K.tema.paleta.madera ? K.tema.paleta.madera[1] : "#b4875a"), interior: c(op.colorCasco, "oscuro") } },
      construir(t, x) {
        const ca = x.casco;
        for (const y of [6.2, 9.8, 13.4]) N.ojos(t, ca, y, -105, 105, 3.4, 0.26);
        t.planta("fachada:ventana", N.huella(13.0, -98, 78, { curva: 0.25, rp: 4 }), 18, 22.6, { color: cSup });
        t.planta("fachada:corrida", N.huella(12.4, -88, 70, { curva: 0.3, rp: 3 }), 22.6, 27.2, { color: cSup });
        t.planta("fachada:ventana", N.huella(9, -74, 60, { curva: 0.2, rp: 2 }), 27.2, 30, { color: cSup });
        t.planta("fachada:puente", N.huella(6.5, 50, 60, { curva: 0.25, rp: 1 }), 30, 33, { color: cSup });
        t.caja("pintura", [-13.5, 13.5], [31.2, 31.6], [55, 59], { color: cSup });
        const madera = K.tema.paleta.madera ? K.tema.paleta.madera[1] : "#b4875a";
        t.caja("mate", [-12.3, 12.3], [27.22, 27.32], [-87, 69], { color: madera, r: 0 });
        // chimeneas inclinadas: cuerpo del color de la librea con remate negro
        const cCh = c(op.colorChimenea, K.mezcla("acento", "claro", 0.35));
        const paso = 140 / Math.max(nCh, 1), z0 = 40 - (nCh - 1) * paso * 0.5 - 8;
        for (let k = 0; k < nCh; k++) {
          const z = z0 + k * paso * 0.9, alto = 22;
          const geo = new THREE.CylinderGeometry(1, 1, alto, t.bajo ? 10 : 24); geo.scale(3.4, 1, 5.2);
          t.add("pintura", geo, { pos: [0, 30 + alto / 2 - 0.5, z], rot: [-8, 0, 0], color: cCh });
          const tapa = new THREE.CylinderGeometry(1, 1, 3.6, t.bajo ? 10 : 24); tapa.scale(3.48, 1, 5.3);
          t.add("pintura", tapa, { pos: [0, 30 + alto - 1.6, z - Math.tan(8 * G) * (alto - 2)], rot: [-8, 0, 0], color: "oscuro" });
        }
        // mástiles y estays
        const mF = [0, 62, 104], mP = [0, 57, -108];
        t.barra("metal", [0, F + 4, 100], mF, 0.6, { color: K.mezcla("madera" in K.tema.paleta ? K.tema.paleta.madera[0] : "#9a6a44", "oscuro", 0.2) });
        t.barra("metal", [0, F + 2, -104], mP, 0.55, { color: K.mezcla("madera" in K.tema.paleta ? K.tema.paleta.madera[0] : "#9a6a44", "oscuro", 0.2) });
        if (!t.bajo) {
          t.barra("metal", mF, [0, F + 4.6, 134.5], 0.08, { color: "oscuro" });
          t.barra("metal", mF, mP, 0.06, { color: "oscuro" });
          t.barra("metal", mP, [0, F + 2.4, -133], 0.08, { color: "oscuro" });
          for (const s of [1, -1]) { t.barra("metal", mF, [s * 13.6, F + 0.5, 96], 0.06, { color: "oscuro" }); t.barra("metal", mP, [s * 13.6, F + 0.5, -100], 0.06, { color: "oscuro" }); }
          // ventiladores de cubierta
          for (const z of [-40, -10, 25]) for (const s of [1, -1]) { t.cil("pintura", 0.7, 3.2, [s * 7.8, 31.6, z], { color: cCh }); t.esfera("pintura", 0.95, [s * 7.8, 33.4, z + 0.3], { color: cCh }); }
        }
        // botes abiertos en la cubierta de botes
        for (let k = 0; k < 8; k++) for (const s of [1, -1]) {
          const z = -64 + k * 16;
          N.bote(t, 9, [s * 11.6, 30.4, z], { color: "claro", colorCasco: "claro" });
          t.barra("metal", [s * 10.4, 30, z - 3], [s * 11.8, 33.4, z - 3], 0.25, { color: "oscuro" });
          t.barra("metal", [s * 10.4, 30, z + 3], [s * 11.8, 33.4, z + 3], 0.25, { color: "oscuro" });
        }
        for (const s of [1, -1]) { const za = 120, ya = F - 3, xa = ca.hw(za, ya); t.caja("mate", [s * xa - 0.5, s * xa + 0.5], [ya - 1.2, ya + 1.2], [za - 1.8, za + 1.8], { color: "oscuro", r: 0.4 }); }
        t.farol([13.8, 32.2, 57], "#ff2a1a", { r: 0.4 }); t.farol([-13.8, 32.2, 57], "#2aff6a", { r: 0.4 });
        t.farol(mF, "#fff6e0", { r: 0.4 }); t.farol([0, F + 3, -134.5], "#fff6e0", { r: 0.35 });
        for (let z = -84; z <= 66; z += 12) for (const s of [1, -1]) t.farol([s * 12.6, 27.9, z], "#ffcf8a", { grupo: "cub", r: 0.22 });
        if (op.nombre) N.rotulo(K, x.mov, op.nombre, [0, 16, -134.9], 180, 1.4, "acento");
        const tops = [];
        for (let k = 0; k < nCh; k++) { const z = z0 + k * paso * 0.9; tops.push([0, 52.5, z - Math.tan(8 * G) * 22, 3.2]); }
        return { chimeneas: tops,
          puestos: { puente: { pos: [0, 30, 56], rumbo: 0 }, proa: { pos: [0, F + 4.4, 118], rumbo: 0 }, popa: { pos: [0, F + 2.4, -120], rumbo: 180 }, cubierta: { pos: [0, 27.3, 0], rumbo: 0 } } };
      },
    };
  }
  const api = N.barco(K, op, def);
  return api;
});
