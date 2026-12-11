/* BIBLIOTECA · barco_carga — buques mercantes a escala real y sin marcas: portacontenedores (400 m, hasta ~10 000
 * contenedores de colores deterministas por semilla con nivel de carga ANIMABLE), petrolero (330 m, cubierta con
 * tuberías, pasarela y colector), granelero (225 m, 7 escotillas y 4 grúas) y remolcador (32 m, defensas de goma,
 * puente panorámico, chigre de remolque).
 * Origen = punto del casco a nivel del agua en el centro de la eslora (flotación en y = 0); proa +z; babor (+x)
 * lleva la luz roja y estribor (−x) la verde. Requiere flota.js (base común VMNaval). Solo usa V (vm-3d.js).
 *
 * const p = VMBiblioteca.crear("barco_carga", {en: V, variante: "portacontenedores", carga: 0.3, agua: entorno}).api;
 * VM.tl.to(p, {carga: 1, duration: 5, ease: "none"}, 0);       // se cargan pisos enteros, de abajo arriba
 * p.recorrer({puntos: [[0, -600], [0, 600]], velocidad: 9});   // arranca con la inercia de 200 000 t
 * Parámetros: variante · detalle ("alto" | "bajo": contenedores en pilas, sin barandas) · carga (0…1, 1) ·
 *   colorCasco, colorObra, colorSuper, colorCubierta, colorFranja (null = sin franja) · colores (lista de colores
 *   de contenedores; null = del tema) · nombre ("" = ninguno) · luces, ventanas, focos (null = 1 de noche) · agua ·
 *   mar · direccionOlas · parche · apoyo ("flotacion" | "quilla") · estela · humo · viento · semilla (colores).
 * api (ANIMABLES): carga (portacontenedores) · velocidad · giro · escora · trimado · luces · ventanas · focos ·
 *   humo · mar · flotar · estela · radar · recorrer({puntos, t0, velocidad, arranque, curva}) → {t1, largo} ·
 *   medidas {eslora, manga, calado, francobordo, puntal, alturaMax, toneladas, contenedores} · puestos {puente,
 *   proa, popa, cubierta (remolcador: timon, gancho)} · montar(obj, puesto) · aMundo · nivel · estado ·
 *   partes {…, contenedores (InstancedMesh)}.
 */
VMBiblioteca.definir("barco_carga", /*META*/{
  "id": "barco_carga",
  "nombre": "Barco de carga",
  "categoria": "vehiculos",
  "etiquetas": ["barco", "buque", "carguero", "portacontenedores", "contenedores", "petrolero", "tanquero", "granelero", "remolcador", "puerto", "comercio", "mar", "naval", "escala"],
  "descripcion": "Portacontenedores de 400 m con contenedores de colores y nivel de carga animable, petrolero de 330 m, granelero de 225 m con grúas y remolcador de 32 m; flotan en su línea de agua, siguen rutas con inercia y dejan estela.",
  "dimensiones": {"largo": 400, "ancho": 59, "alto": 72, "nota": "portacontenedores 400 × 59 × 16 de calado (56 m sobre el agua con carga); petrolero 330 × 60 × 21; granelero 225 × 32 × 14; remolcador 32 × 12 × 4,5"},
  "apoyo": "flotación en y = 0 (origen en el centro de la eslora, al nivel del agua); proa +z; babor +x",
  "requiere": ["flota"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "portacontenedores", "tipo": "texto", "opciones": ["portacontenedores", "petrolero", "granelero", "remolcador"]},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "carga": {"defecto": 1, "tipo": "numero 0-1"},
    "colorCasco": {"defecto": null, "tipo": "color"},
    "colorObra": {"defecto": null, "tipo": "color"},
    "colorSuper": {"defecto": null, "tipo": "color"},
    "colorCubierta": {"defecto": null, "tipo": "color"},
    "colorFranja": {"defecto": null, "tipo": "color"},
    "colores": {"defecto": null, "tipo": "lista de colores"},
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
  "variantes": ["portacontenedores", "petrolero", "granelero", "remolcador"],
  "presets": {
    "portacontenedores_vacio": {"variante": "portacontenedores", "carga": 0},
    "portacontenedores_rojo": {"variante": "portacontenedores", "colorCasco": "secundario"},
    "petrolero_noche": {"variante": "petrolero", "luces": 1, "ventanas": 1, "focos": 1},
    "remolcador_rojo": {"variante": "remolcador", "colorCasco": "secundario"}
  },
  "animaciones": ["carga", "recorrer", "velocidad (estela y bigote)", "giro", "escora", "luces", "ventanas", "focos", "humo", "mar", "radar"],
  "muestras": [
    {"titulo": "portacontenedores", "opciones": {"variante": "portacontenedores", "parche": true}, "vista": {"az": 35, "el": 16}},
    {"titulo": "portacontenedores · carga 40 %", "opciones": {"variante": "portacontenedores", "parche": true, "carga": 0.4, "semilla": 4}, "vista": {"az": 150, "el": 24}},
    {"titulo": "petrolero", "opciones": {"variante": "petrolero", "parche": true}, "vista": {"az": -35, "el": 18}},
    {"titulo": "granelero", "opciones": {"variante": "granelero", "parche": true}, "vista": {"az": 40, "el": 18}},
    {"titulo": "remolcador", "opciones": {"variante": "remolcador", "parche": true}, "vista": {"az": 35, "el": 14}},
    {"titulo": "portacontenedores · noche", "opciones": {"variante": "portacontenedores", "parche": true, "luces": 1, "ventanas": 1, "focos": 1}, "vista": {"az": 70, "el": 8}}
  ]
}/*FIN_META*/, function (K, op) {
  const N = window.VMNaval, { THREE } = K, G = N.G;
  if (!N) throw new Error("[barco_carga] carga biblioteca/piezas/flota.js antes");
  const v = op.variante;
  const c = (x, d) => (x === undefined || x === null ? d : x);
  const obraDef = K.mezcla("freno", "oscuro", 0.5);
  const superDef = c(op.colorSuper, "claro");
  let def;

  // textura de contenedor (corrugado), compartida
  N.__texCont = N.__texCont || K.V.textura(128, 128, (cx, w, h) => {
    cx.fillStyle = "#f2f2f2"; cx.fillRect(0, 0, w, h);
    for (let i = 0; i < 32; i++) { cx.fillStyle = i % 2 ? "#d4d4d4" : "#ffffff"; cx.fillRect(i * 4, 0, 2, h); }
    cx.fillStyle = "#9a9a9a"; cx.fillRect(0, 0, w, 3); cx.fillRect(0, h - 3, w, 3); cx.fillRect(0, 0, 3, h); cx.fillRect(w - 3, 0, 3, h);
  });

  if (v === "portacontenedores" || !["petrolero", "granelero", "remolcador"].includes(v)) {
    if (v !== "portacontenedores") console.warn(`[barco_carga] variante «${v}» desconocida; se usa portacontenedores`);
    const L = 400, B = 59, T = 16, F = 14.5;
    def = {
      nombre: "portacontenedores", L, B, T, F, alturaMax: 72, vRef: 9.5, arranque: 30, inercia: 5, cb: 0.66, escora: { k: 8, max: 4 }, yFachada: F,
      casco: { arrufo: [3.2, 0.6], borda: 0.4, bordaProa: 2.6, proa: { largo: 0.2, kAgua: 1.55, kCub: 3.2, lanz: 9, pie: 0.6 }, bulbo: { largo: 8, radio: 4.2 },
        popa: { largo: 0.15, espejoAgua: 0.5, espejoCub: 0.93, fondo: -2.2, run: 0.3 }, pantoque: { p: 6, pProa: 1.8, alto: 0.22 }, bota: 1.2,
        franja: op.colorFranja ? [F - 2.2, F - 0.9] : null,
        colores: { obra: c(op.colorObra, obraDef), bota: "oscuro", casco: c(op.colorCasco, K.mezcla("primario", "oscuro", 0.55)), franja: c(op.colorFranja, "claro"), cubierta: c(op.colorCubierta, K.mezcla("neutro", "oscuro", 0.25)) } },
      construir(t, x) {
        const ca = x.casco;
        const hab = N.habilitacion(t, { z: 92, largo: 16, a: 14, y0: F, pisos: 11, alto: 2.85, alerones: 29.4, color: superDef, mastil: 7 });
        // chimenea a popa (cámara de máquinas) y casetas
        t.planta("pintura", N.huella(7, -156, -136, { curva: 0.3, rp: 2 }), F, F + 34, { color: superDef });
        t.planta("pintura", N.huella(7.06, -156.2, -135.8, { curva: 0.3, rp: 2 }), F + 30, F + 34.2, { color: c(op.colorFranja, "oscuro") });
        t.caja("pintura", [-12, 12], [F, F + 8], [-172, -158], { color: superDef });
        // brazolas de escotilla (bajo los contenedores)
        const bahias = [];
        for (let z = 182; z > -172; z -= 12.9) {
          if ((z < 104 && z > 78) || (z < -128 && z > -160)) continue;
          bahias.push(z);
        }
        for (const z of bahias) { const a = Math.min(ca.hw(z, F), ca.hw(z - 12, F)) - 1.2; if (a > 3) t.caja("pintura", [-a, a], [F, F + 1.6], [z - 12.3, z], { color: K.mezcla("neutro", "oscuro", 0.15), r: 0.1 }); }
        // trincas: puentes de amarre entre bahías
        if (!t.bajo) for (const z of bahias) { const a = ca.hw(z, F) - 1; if (a > 4) for (const s of [1, -1]) t.caja("metal", [s * a - 0.5, s * a + 0.5], [F, F + 7], [z + 0.15, z + 0.55], { color: "claro", r: 0 }); }
        // contenedores (instanciados): 40' en cubierta
        const lista = [], cw = 2.44, ch = 2.59, cl = 12.19, cols = op.colores || [].concat(K.tema.paleta.carroceria || [], ["primario", "secundario", "acento", "neutro", "claro"]);
        bahias.forEach((z, bi) => {
          const a = Math.min(ca.hw(z, F), ca.hw(z - 12.3, F)) - 1.6, nf = Math.max(0, Math.floor((2 * a) / 2.52));
          const zc = z - 6.15, haciaProa = zc > 0 ? zc / (L / 2) : 0, haciaPopa = zc < 0 ? -zc / (L / 2) : 0;
          const tierMax = Math.max(1, Math.round(9 - 6 * Math.pow(haciaProa, 2.2) - 2 * Math.pow(haciaPopa, 3) - (zc > 104 && zc < 140 ? 0 : 0)));
          for (let f = 0; f < nf; f++) {
            const xf = -((nf - 1) * 2.52) / 2 + f * 2.52;
            const h0 = K.hash(bi * 61 + f, op.semilla + 3);
            const pila = Math.max(1, Math.min(tierMax, Math.round(tierMax - (h0 < 0.12 ? 1 + Math.floor(h0 * 20) : 0))));
            for (let k = 0; k < pila; k++) {
              const bloque = Math.floor(f / 5) + bi * 7 + Math.floor(k / 3) * 3;
              const r = K.hash(bloque, op.semilla), r2 = K.hash(bi * 997 + f * 31 + k, op.semilla + 11);
              const ci = r2 < 0.55 ? Math.floor(r * cols.length) : Math.floor(r2 * 9973) % cols.length;
              lista.push({ x: xf, y: F + 1.6 + k * ch + ch / 2, z: zc, k, bi, color: K.mezcla(cols[ci], "claro", 0.08 + 0.12 * K.hash(k * 5 + f, bi)) });
            }
          }
        });
        lista.sort((a, b) => a.k - b.k || a.bi - b.bi);
        const geo = new THREE.BoxGeometry(cw, ch, cl);
        const mat = K.mat("pintura", "#ffffff", { map: N.__texCont, roughness: 0.55, clearcoat: 0.05 });
        const im = new THREE.InstancedMesh(geo, mat, lista.length);
        const m4 = new THREE.Matrix4();
        lista.forEach((q, i) => { m4.makeTranslation(q.x, q.y, q.z); im.setMatrixAt(i, m4); im.setColorAt(i, q.color); });
        im.castShadow = true; im.receiveShadow = true; im.name = "contenedores";
        x.mov.add(im);
        // detalles de proa, escobenes
        for (const s of [1, -1]) {
          t.cil("metal", 1.2, 2.4, [s * 4.5, F + 3.2 + 1.2, 176], { rot: [0, 0, 90], color: "oscuro" });
          const za = 182, ya = F - 4, xa = ca.hw(za, ya);
          t.caja("mate", [s * xa - 0.7, s * xa + 0.7], [ya - 1.7, ya + 1.7], [za - 2.6, za + 2.6], { color: "oscuro", r: 0.6 });
        }
        t.baranda([[ca.hw(170, F + 2.5) - 0.4, F + 2.8, 170], [0.3, F + 3.4, 196]]); t.baranda([[-(ca.hw(170, F + 2.5) - 0.4), F + 2.8, 170], [-0.3, F + 3.4, 196]]);
        // luces
        t.farol(hab.babor, "#ff2a1a", { r: 0.5 }); t.farol(hab.estribor, "#2aff6a", { r: 0.5 });
        t.farol(hab.tope, "#fff6e0", { r: 0.5 }); t.farol([0, F + 8.5, -172.3], "#fff6e0", { r: 0.45 }); t.farol([0, F + 12, 190], "#fff6e0", { r: 0.45 });
        for (const z of bahias) if (z % 2 < 1) for (const s of [1, -1]) t.farol([s * (ca.hw(z, F) - 0.8), F + 7.4, z + 0.3], "#ffd59a", { grupo: "cub", r: 0.28 });
        const radar = N.radar(K, x.mov, [0, hab.yp + 5.7, hab.zF - 4], 5, 24);
        const hel = N.helice(K, x.mov, [0, -T * 0.55, -L / 2 + 9], 5, 6);
        const tim = N.timon(K, x.mov, [0, -T * 0.45, -L / 2 + 4.5], 11, 8, c(op.colorObra, obraDef));
        if (op.nombre) N.rotulo(K, x.mov, op.nombre, [0, F - 2.5, -L / 2 - 0.1], 180, 2.4, "claro");
        const total = lista.length;
        let ultimo = -1;
        return {
          radares: [radar], helices: [hel], timones: [tim], chimeneas: [[0, F + 34.5, -146, 2.6]],
          puestos: { puente: { pos: [0, hab.y1, hab.zF - 3], rumbo: 0 }, proa: { pos: [0, F + 3.4, 180], rumbo: 0 }, popa: { pos: [0, F + 8, -165], rumbo: 180 }, cubierta: { pos: [27, F + 0.05, 60], rumbo: 0 } },
          medidas: { contenedores: total, teu: total * 2 },
          partes: { contenedores: im },
          api: { carga: op.carga === undefined ? 1 : op.carga },
          actualizar(tt, api) {
            const n = Math.round(K.clamp(api.carga, 0, 1) * total);
            if (n !== ultimo) { im.count = n; ultimo = n; im.visible = n > 0; }
          },
        };
      },
    };
  }

  else if (v === "petrolero") {
    const L = 330, B = 60, T = 21, F = 7.5;
    const cub = c(op.colorCubierta, K.mezcla("#4f7a5a", "neutro", 0.25));
    def = {
      nombre: "petrolero", L, B, T, F, alturaMax: 52, vRef: 7.5, arranque: 35, inercia: 6, cb: 0.83, escora: { k: 8, max: 3 }, yFachada: F,
      casco: { arrufo: [2.2, 0.4], borda: 0.3, bordaProa: 2.2, proa: { largo: 0.16, kAgua: 1.5, kCub: 2.3, lanz: 4, pie: 0.5 }, bulbo: { largo: 6, radio: 5 },
        popa: { largo: 0.12, espejoAgua: 0.6, espejoCub: 0.88, fondo: -3, run: 0.25 }, pantoque: { p: 7, pProa: 2, alto: 0.14 }, bota: 1.4,
        franja: op.colorFranja ? [F - 1.6, F - 0.7] : null,
        colores: { obra: c(op.colorObra, obraDef), bota: "oscuro", casco: c(op.colorCasco, K.mezcla("oscuro", "freno", 0.18)), franja: c(op.colorFranja, "claro"), cubierta: cub } },
      construir(t, x) {
        const ca = x.casco;
        const hab = N.habilitacion(t, { z: -136, largo: 20, a: 17, y0: F, pisos: 7, alto: 2.9, alerones: 30, color: superDef, mastil: 8 });
        t.planta("pintura", N.huella(6.5, -158, -146, { curva: 0.3, rp: 2 }), F, F + 33, { color: superDef });
        t.planta("pintura", N.huella(6.56, -158.2, -145.8, { curva: 0.3, rp: 2 }), F + 29, F + 33.2, { color: c(op.colorFranja, "oscuro") });
        // pasarela central elevada y tuberías a lo largo
        t.caja("metal", [-1, 1], [F + 3.2, F + 3.5], [-124, 150], { color: "neutro", r: 0 });
        for (let z = -120; z <= 150; z += 12) t.barra("metal", [0, F, z], [0, F + 3.2, z], 0.25, { color: "neutro" });
        for (const xx of [-4.5, -3.2, -1.9, 1.9, 3.2, 4.5]) t.cil("metal", 0.32, 276, [xx, F + 0.9, 13], { rot: [90, 0, 0], color: K.mezcla("claro", "neutro", 0.4), seg: 8 });
        for (const s of [1, -1]) t.cil("metal", 0.4, 36, [s * 10, F + 1.4, 0], { rot: [0, 0, 90], color: K.mezcla("secundario", "neutro", 0.5), seg: 8 });
        // colector central con grúas de mangueras
        for (const s of [1, -1]) { t.cil("pintura", 0.6, 9, [s * 16, F + 4.5, 8], { color: "acento" }); t.barra("pintura", [s * 16, F + 9, 8], [s * 25, F + 12, 8], 0.5, { color: "acento" }); }
        // escotillas de tanques (tapas pequeñas en filas)
        if (!t.bajo) for (let z = -110; z <= 140; z += 21) for (const xx of [-16, 16]) t.cil("metal", 0.9, 0.8, [xx, F + 0.4, z], { color: "neutro" });
        // castillo de proa
        t.caja("pintura", [-ca.hw(145, F) + 1, ca.hw(145, F) - 1], [F, F + 2.4], [140, 156], { color: cub });
        for (const s of [1, -1]) {
          t.cil("metal", 1.1, 2, [s * 4.5, F + 3.5, 150], { rot: [0, 0, 90], color: "oscuro" });
          const za = 150, ya = F - 3, xa = ca.hw(za, ya); t.caja("mate", [s * xa - 0.6, s * xa + 0.6], [ya - 1.6, ya + 1.6], [za - 2.4, za + 2.4], { color: "oscuro", r: 0.5 });
        }
        t.baranda([[ca.hw(-120, F) - 0.4, F, -120], [ca.hw(140, F) - 0.4, F, 140], [0.3, F + 2.4, 163]], { paso: 3 });
        t.baranda([[-(ca.hw(-120, F) - 0.4), F, -120], [-(ca.hw(140, F) - 0.4), F, 140], [-0.3, F + 2.4, 163]], { paso: 3 });
        // bote de caída libre en rampa a popa
        N.bote(t, 9, [0, F + 7, -159], { rot: [-25, 0, 0], color: c(op.colorBotes, "secundario") });
        t.caja("metal", [-1.8, 1.8], [-0.2, 0.2], [-5.5, 5.5], { pos: [0, F + 6.6, -159], rot: [-25, 0, 0], color: "neutro", r: 0.05 });    // rampa del bote de caída libre
        for (const sg of [1, -1]) t.barra("metal", [sg * 1.7, F, -155], [sg * 1.7, F + 8.8, -155], 0.35, { color: "neutro" });
        t.farol(hab.babor, "#ff2a1a", { r: 0.5 }); t.farol(hab.estribor, "#2aff6a", { r: 0.5 });
        t.farol(hab.tope, "#fff6e0", { r: 0.5 }); t.farol([0, F + 4, -165.2], "#fff6e0", { r: 0.4 });
        for (let z = -110; z <= 140; z += 25) for (const s of [1, -1]) t.farol([s * 6, F + 4.6, z], "#ffd59a", { grupo: "cub", r: 0.3 });
        const radar = N.radar(K, x.mov, [0, hab.yp + 6.2, hab.zF - 4], 5, 24);
        const hel = N.helice(K, x.mov, [0, -T * 0.62, -L / 2 + 8], 5, 4);
        const tim = N.timon(K, x.mov, [0, -T * 0.5, -L / 2 + 3.5], 12, 9, c(op.colorObra, obraDef));
        if (op.nombre) N.rotulo(K, x.mov, op.nombre, [0, F - 2, -L / 2 - 0.1], 180, 2.2, "claro");
        return { radares: [radar], helices: [hel], timones: [tim], chimeneas: [[0, F + 33.5, -152, 2.4]],
          puestos: { puente: { pos: [0, hab.y1, hab.zF - 3], rumbo: 0 }, proa: { pos: [0, F + 2.4, 150], rumbo: 0 }, popa: { pos: [0, F, -150], rumbo: 180 }, cubierta: { pos: [0, F + 3.5, 30], rumbo: 0 } } };
      },
    };
  }

  else if (v === "granelero") {
    const L = 225, B = 32, T = 14, F = 7.2;
    def = {
      nombre: "granelero", L, B, T, F, alturaMax: 44, vRef: 7, arranque: 25, inercia: 4.5, cb: 0.84, escora: { k: 8, max: 3.5 }, yFachada: F,
      casco: { arrufo: [2.4, 0.4], borda: 0.3, bordaProa: 2.2, proa: { largo: 0.15, kAgua: 1.6, kCub: 2.4, lanz: 3, pie: 0.5 }, bulbo: { largo: 4, radio: 3 },
        popa: { largo: 0.12, espejoAgua: 0.55, espejoCub: 0.86, fondo: -2, run: 0.24 }, pantoque: { p: 7, pProa: 2, alto: 0.14 }, bota: 1.1,
        franja: op.colorFranja ? [F - 1.4, F - 0.6] : null,
        colores: { obra: c(op.colorObra, obraDef), bota: "oscuro", casco: c(op.colorCasco, K.mezcla("primario", "oscuro", 0.3)), franja: c(op.colorFranja, "claro"), cubierta: c(op.colorCubierta, K.mezcla("secundario", "oscuro", 0.45)) } },
      construir(t, x) {
        const ca = x.casco;
        const hab = N.habilitacion(t, { z: -92, largo: 15, a: 11, y0: F, pisos: 6, alto: 2.85, alerones: 16, color: superDef, mastil: 6 });
        t.planta("pintura", N.huella(4.6, -108, -100, { curva: 0.3, rp: 1.5 }), F, F + 26, { color: superDef });
        t.planta("pintura", N.huella(4.66, -108.2, -99.8, { curva: 0.3, rp: 1.5 }), F + 23, F + 26.2, { color: "oscuro" });
        const cEsc = K.mezcla(c(op.colorCubierta, "secundario"), "neutro", 0.3);
        const escot = []; for (let k = 0; k < 7; k++) escot.push(-66 + k * 24);
        for (const z of escot) {
          const a = Math.min(ca.hw(z - 7, F), ca.hw(z + 7, F)) * 0.68;
          t.caja("pintura", [-a, a], [F, F + 2.1], [z - 7.5, z + 7.5], { color: cEsc, r: 0.3 });
          const tapa = new THREE.CylinderGeometry(1, 1, 15, t.bajo ? 8 : 20, 1, false, -Math.PI / 2, Math.PI);
          tapa.rotateX(Math.PI / 2); tapa.scale(a, 0.9, 1);
          t.add("pintura", tapa, { pos: [0, F + 2.1, z], color: cEsc });
        }
        // grúas entre escotillas: pedestal, cabina y pluma inclinada a proa
        for (let k = 0; k < 4; k++) {
          const z = -54 + k * 24 + 12, s = k % 2 ? 1 : -1;
          t.cil("pintura", 1.4, 9, [0, F + 4.5, z], { color: "acento" });
          t.caja("pintura", [-2.2, 2.2], [F + 9, F + 12.5], [z - 2.5, z + 2.5], { color: "acento", r: 0.3 });
          t.barra("pintura", [s * 1, F + 11, z + 1.5], [s * 4, F + 26, z + 14], 0.9, { color: "acento" });
          if (!t.bajo) t.barra("metal", [s * 4, F + 26, z + 14], [s * 4, F + 10, z + 14], 0.06, { color: "oscuro" });
        }
        t.caja("pintura", [-ca.hw(100, F) + 1, ca.hw(100, F) - 1], [F, F + 2.4], [98, 108], { color: c(op.colorCubierta, K.mezcla("secundario", "oscuro", 0.45)) });
        for (const s of [1, -1]) { const za = 104, ya = F - 2.8, xa = ca.hw(za, ya); t.caja("mate", [s * xa - 0.5, s * xa + 0.5], [ya - 1.3, ya + 1.3], [za - 2, za + 2], { color: "oscuro", r: 0.4 }); }
        t.baranda([[ca.hw(-80, F) - 0.4, F, -80], [ca.hw(96, F) - 0.4, F, 96], [0.3, F + 2.4, 110]], { paso: 3 });
        t.baranda([[-(ca.hw(-80, F) - 0.4), F, -80], [-(ca.hw(96, F) - 0.4), F, 96], [-0.3, F + 2.4, 110]], { paso: 3 });
        N.bote(t, 8, [0, F + 6, -109], { rot: [-25, 0, 0], color: c(op.colorBotes, "secundario") });
        t.caja("metal", [-1.6, 1.6], [-0.2, 0.2], [-5, 5], { pos: [0, F + 5.65, -109], rot: [-25, 0, 0], color: "neutro", r: 0.05 });
        for (const sg of [1, -1]) t.barra("metal", [sg * 1.5, F, -105.5], [sg * 1.5, F + 7.6, -105.5], 0.3, { color: "neutro" });
        t.farol(hab.babor, "#ff2a1a", { r: 0.45 }); t.farol(hab.estribor, "#2aff6a", { r: 0.45 });
        t.farol(hab.tope, "#fff6e0", { r: 0.45 }); t.farol([0, F + 3, -112.6], "#fff6e0", { r: 0.35 });
        for (const z of escot) for (const s of [1, -1]) t.farol([s * 12, F + 3, z], "#ffd59a", { grupo: "cub", r: 0.25 });
        const radar = N.radar(K, x.mov, [0, hab.yp + 4.4, hab.zF - 4], 4, 24);
        const hel = N.helice(K, x.mov, [0, -T * 0.6, -L / 2 + 6], 3.4, 4);
        const tim = N.timon(K, x.mov, [0, -T * 0.5, -L / 2 + 2.5], 8, 6, c(op.colorObra, obraDef));
        if (op.nombre) N.rotulo(K, x.mov, op.nombre, [0, F - 1.8, -L / 2 - 0.1], 180, 1.8, "claro");
        return { radares: [radar], helices: [hel], timones: [tim], chimeneas: [[0, F + 26.5, -104, 2]],
          puestos: { puente: { pos: [0, hab.y1, hab.zF - 3], rumbo: 0 }, proa: { pos: [0, F + 2.4, 104], rumbo: 0 }, popa: { pos: [0, F, -100], rumbo: 180 }, cubierta: { pos: [12, F, 0], rumbo: 0 } } };
      },
    };
  }

  else {
    // REMOLCADOR
    const L = 32, B = 12, T = 4.5, F = 2.4;
    const cSup = c(op.colorSuper, "claro"), cCasco = c(op.colorCasco, K.mezcla("secundario", "freno", 0.4));
    def = {
      nombre: "remolcador", L, B, T, F, alturaMax: 15, vRef: 6, arranque: 4, inercia: 1.2, cb: 0.5, escora: { k: 3.5, max: 9 }, yFachada: F,
      casco: { arrufo: [1.9, 0.25], borda: 0.9, bordaProa: 1.2, abanico: 0.04, proa: { largo: 0.36, kAgua: 1.7, kCub: 2.2, lanz: 1.4, pie: 1.8 },
        popa: { largo: 0.25, espejoAgua: 0.55, espejoCub: 0.82, fondo: -1.6, run: 0.35 }, pantoque: { p: 2.4, pProa: 1.5, alto: 0.55 }, bota: 0.25,
        colores: { obra: c(op.colorObra, "oscuro"), bota: "oscuro", casco: cCasco, cubierta: c(op.colorCubierta, K.mezcla("neutro", "oscuro", 0.3)), interior: cSup } },
      construir(t, x) {
        const ca = x.casco;
        // defensas: banda de goma bajo la regala y defensa gruesa en la proa
        const goma = "#1d1e20";
        for (const s of [1, -1]) {
          const pts = [];
          for (let z = -14.5; z <= 14.6; z += 1.1) pts.push([s * (ca.hw(z, F - 0.4) + 0.18), F - 0.35 + ca.cubierta(z) - F, z]);
          for (let i = 0; i + 1 < pts.length; i++) t.barra("mate", pts[i], pts[i + 1], 0.45, { color: goma });
        }
        const arco = []; for (let k = 0; k <= 12; k++) { const a = -Math.PI / 2 + (k / 12) * Math.PI, zz = 13.6 + 2.2 * Math.cos(a) * 0.9; arco.push(new THREE.Vector3(Math.sin(a) * 3.2, F + 0.9, zz)); }
        t.add("mate", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arco), 24, 0.9, 10), { color: goma });
        // superestructura: caseta, puente panorámico elevado, mástil
        t.planta("fachada:ventana", N.huella(4.2, -3, 8, { curva: 0.35, rp: 0.8 }), F, F + 2.9, { color: cSup });
        t.planta("fachada:puente", N.huella(4.7, -0.5, 6.6, { curva: 0.28, rp: 0.6 }), F + 2.9, F + 5.7, { color: cSup });
        t.caja("pintura", [-5, 5], [F + 5.7, F + 6.1], [-0.8, 6.9], { color: cSup, r: 0.1 });
        t.barra("metal", [0, F + 6.1, 2.6], [0, F + 11.5, 2.2], 0.25, { color: cSup });
        t.barra("metal", [-1.4, F + 9.8, 2.3], [1.4, F + 9.8, 2.3], 0.16, { color: cSup });
        for (const s of [1, -1]) { t.cil("pintura", 0.42, 4.5, [s * 2.6, F + 5.2, -3.2], { color: cSup }); t.cil("mate", 0.43, 0.6, [s * 2.6, F + 7.5, -3.2], { color: "oscuro" }); }
        // chigre de remolque, bita en H y gancho
        t.cil("pintura", 1.2, 4, [0, F + 1.4, -6.4], { rot: [0, 0, 90], color: "acento" });
        t.caja("metal", [-2.6, 2.6], [F, F + 1.6], [-9.2, -8.6], { color: "oscuro", r: 0.1 });
        for (const s of [1, -1]) t.cil("metal", 0.35, 1.6, [s * 2.6, F + 0.8, -8.9], { color: "oscuro" });
        t.cil("metal", 0.3, 1.2, [0, F + 1.1, 10.5], { color: "oscuro" });
        t.baranda([[ca.hw(-13, F) - 0.2, ca.cubierta(-13) + 0.9, -13], [-(ca.hw(-13, F) - 0.2), ca.cubierta(-13) + 0.9, -13]], { alto: 0.4 });
        t.farol([4.9, F + 5.4, 6.2], "#ff2a1a", { r: 0.14 }); t.farol([-4.9, F + 5.4, 6.2], "#2aff6a", { r: 0.14 });
        t.farol([0, F + 11.6, 2.2], "#fff6e0", { r: 0.16 }); t.farol([0, F + 10.6, 2.2], "#fff6e0", { r: 0.14 }); t.farol([0, F + 1.6, -15.6], "#fff6e0", { r: 0.14 });
        t.farol([0, F + 6.3, -0.6], "#ffd59a", { grupo: "cub", r: 0.16 }); t.farol([3.4, F + 3, -2.9], "#ffd59a", { grupo: "cub", r: 0.12 }); t.farol([-3.4, F + 3, -2.9], "#ffd59a", { grupo: "cub", r: 0.12 });
        const radar = N.radar(K, x.mov, [0, F + 6.6, 4.6], 2, 26);
        const hs = [N.helice(K, x.mov, [2.4, -T * 0.6, -12.5], 1.15, 4), N.helice(K, x.mov, [-2.4, -T * 0.6, -12.5], 1.15, 4, { sentido: -1 })];
        if (op.nombre) N.rotulo(K, x.mov, op.nombre, [0, F - 0.3, -16.05], 180, 0.55, "claro");
        return { radares: [radar], helices: hs, chimeneas: [[2.6, F + 7.8, -3.2, 0.45], [-2.6, F + 7.8, -3.2, 0.45]],
          puestos: { timon: { pos: [0, F + 2.9, 4.8], rumbo: 0 }, puente: { pos: [0, F + 2.9, 4.8], rumbo: 0 }, proa: { pos: [0, ca.cubierta(11), 11], rumbo: 0 }, gancho: { pos: [0, F, -10.5], rumbo: 180 }, popa: { pos: [0, F, -12], rumbo: 180 } } };
      },
    };
  }
  return N.barco(K, op, def);
});
