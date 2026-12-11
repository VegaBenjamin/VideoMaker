/* BIBLIOTECA · embarcacion_menor — embarcaciones pequeñas a escala real y sin marcas: lancha rápida (9 m, casco en V
 * profunda, consola central, dos fuera de borda; planea con la proa levantada, rocío y estela), velero (12 m, mayor y
 * foque que se hinchan con el viento aparente y escoran a sotavento; flamean proa al viento), yate de motor (30 m,
 * flybridge), bote_remos (4 m, de madera, con remos que bogan), bote_pesquero (14 m, caseta a proa, pórtico y
 * tambor de red), moto_agua (3,3 m) y bote_salvavidas (8,5 m, cerrado).
 * Origen = punto del casco a nivel del agua en el centro de la eslora (flotación en y = 0); proa +z; babor (+x)
 * lleva la luz roja y estribor (−x) la verde. Requiere flota.js (base común VMNaval). Solo usa V (vm-3d.js).
 *
 * const l = VMBiblioteca.crear("embarcacion_menor", {en: V, variante: "lancha", agua: entorno}).api;
 * const p = VMBiblioteca.crear("persona", {en: V, preset: "casual"}).api;
 * l.montar(p.grupo, "timon");                                  // de pie tras la consola; cabecea con la lancha
 * l.recorrer({puntos: [[0, -200], [40, -60], [0, 80]], velocidad: 16});   // planea, vira escorando hacia dentro
 * const v = VMBiblioteca.crear("embarcacion_menor", {en: V, variante: "velero", viento: 7, direccionViento: 90}).api;
 * Parámetros: variante · detalle ("alto" | "bajo") · colorCasco, colorObra, colorCubierta, colorSuper, colorFranja,
 *   colorVelas · nombre ("" = ninguno) · velas (velero: 0…1 izadas) · remar (bote_remos: 0…1) · luces, ventanas,
 *   focos (null = 1 de noche) · agua · mar · direccionOlas · parche · apoyo ("flotacion" | "quilla") · estela ·
 *   viento (m/s) · direccionViento (° hacia donde sopla; 0 = +z) · semilla.
 * api (ANIMABLES): velocidad · giro · escora · trimado · luces · ventanas · focos · mar · flotar · estela · viento ·
 *   direccionViento · velas (velero) · remar, ritmo (bote_remos, Hz) · recorrer({puntos, t0, velocidad, arranque,
 *   curva}) → {t1, largo} · medidas · puestos {timon (todas; {pos, rumbo, postura: "de_pie" | "sentado" |
 *   "a_horcajadas"}), y según la variante: proa, popa, asiento, banco, remero} · montar(obj, puesto) · aMundo ·
 *   nivel · estado {v, omega, planeo, heave, cabeceo, balance; velero: aparente (m/s), anguloViento (°), llenado} ·
 *   partes {…, velas {mayor, foque}, remos}.
 */
VMBiblioteca.definir("embarcacion_menor", /*META*/{
  "id": "embarcacion_menor",
  "nombre": "Embarcación menor",
  "categoria": "vehiculos",
  "etiquetas": ["barco", "bote", "lancha", "velero", "vela", "yate", "remos", "pesquero", "moto de agua", "salvavidas", "mar", "lago", "puerto", "playa", "naval", "escala"],
  "descripcion": "Lancha que planea, velero con velas que se hinchan y escora, yate de motor, bote de remos que boga, bote pesquero, moto de agua y bote salvavidas; flotan en su línea de agua, siguen rutas con inercia y tienen puesto para una persona al timón.",
  "dimensiones": {"largo": 12, "ancho": 3.9, "alto": 18, "nota": "velero 12 × 3,9 (mástil 17 m sobre cubierta, calado 2,1); lancha 9 × 2,7; yate 30 × 7; bote_remos 4 × 1,45; bote_pesquero 14 × 4,6; moto_agua 3,3 × 1,2; bote_salvavidas 8,5 × 3"},
  "apoyo": "flotación en y = 0 (origen en el centro de la eslora, al nivel del agua); proa +z; babor +x",
  "requiere": ["flota"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "lancha", "tipo": "texto", "opciones": ["lancha", "velero", "yate", "bote_remos", "bote_pesquero", "moto_agua", "bote_salvavidas"]},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]},
    "colorCasco": {"defecto": null, "tipo": "color"},
    "colorObra": {"defecto": null, "tipo": "color"},
    "colorCubierta": {"defecto": null, "tipo": "color"},
    "colorSuper": {"defecto": null, "tipo": "color"},
    "colorFranja": {"defecto": null, "tipo": "color"},
    "colorVelas": {"defecto": "claro", "tipo": "color"},
    "nombre": {"defecto": "", "tipo": "texto"},
    "velas": {"defecto": 1, "tipo": "numero 0-1"},
    "remar": {"defecto": 0, "tipo": "numero 0-1"},
    "luces": {"defecto": null, "tipo": "numero 0-1"},
    "ventanas": {"defecto": null, "tipo": "numero 0-1"},
    "focos": {"defecto": null, "tipo": "numero 0-1"},
    "agua": {"defecto": null, "tipo": "api|numero"},
    "mar": {"defecto": 1, "tipo": "numero"},
    "direccionOlas": {"defecto": 20, "tipo": "numero (°)"},
    "parche": {"defecto": false, "tipo": "booleano|numero"},
    "apoyo": {"defecto": "flotacion", "tipo": "texto", "opciones": ["flotacion", "quilla"]},
    "estela": {"defecto": true, "tipo": "booleano"},
    "viento": {"defecto": 6, "tipo": "numero (m/s)"},
    "direccionViento": {"defecto": 90, "tipo": "numero (°)"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["lancha", "velero", "yate", "bote_remos", "bote_pesquero", "moto_agua", "bote_salvavidas"],
  "presets": {
    "lancha_roja": {"variante": "lancha", "colorFranja": "secundario", "colorObra": "secundario"},
    "velero_regata": {"variante": "velero", "viento": 9, "colorVelas": "claro"},
    "velero_arriado": {"variante": "velero", "velas": 0},
    "bote_remando": {"variante": "bote_remos", "remar": 1}
  },
  "animaciones": ["recorrer", "velocidad (planeo, estela, rocío)", "giro", "escora", "trimado", "luces", "viento", "direccionViento", "velas", "remar"],
  "muestras": [
    {"titulo": "lancha", "opciones": {"variante": "lancha", "parche": true}, "vista": {"az": 35, "el": 18}},
    {"titulo": "velero · viento de través", "opciones": {"variante": "velero", "parche": true, "viento": 7, "direccionViento": 90}, "vista": {"az": -50, "el": 10}},
    {"titulo": "yate", "opciones": {"variante": "yate", "parche": true}, "vista": {"az": 40, "el": 14}},
    {"titulo": "bote de remos (quilla)", "opciones": {"variante": "bote_remos", "apoyo": "quilla", "remar": 1}, "vista": {"az": 50, "el": 26}},
    {"titulo": "bote pesquero", "opciones": {"variante": "bote_pesquero", "parche": true}, "vista": {"az": -40, "el": 16}},
    {"titulo": "moto de agua", "opciones": {"variante": "moto_agua", "parche": true}, "vista": {"az": 40, "el": 20}},
    {"titulo": "bote salvavidas", "opciones": {"variante": "bote_salvavidas", "parche": true}, "vista": {"az": 30, "el": 16}},
    {"titulo": "lancha · casco (quilla)", "opciones": {"variante": "lancha", "apoyo": "quilla"}, "vista": {"az": 120, "el": 4}}
  ]
}/*FIN_META*/, function (K, op) {
  const N = window.VMNaval, { THREE } = K, G = N.G;
  if (!N) throw new Error("[embarcacion_menor] carga biblioteca/piezas/flota.js antes");
  const VARS = ["lancha", "velero", "yate", "bote_remos", "bote_pesquero", "moto_agua", "bote_salvavidas"];
  const v = VARS.includes(op.variante) ? op.variante : "lancha";
  if (v !== op.variante) console.warn(`[embarcacion_menor] variante «${op.variante}» desconocida; se usa lancha`);
  const c = (x, d) => (x === undefined || x === null ? d : x);
  const madera = (i) => (K.tema.paleta.madera ? K.tema.paleta.madera[i % K.tema.paleta.madera.length] : ["#9a6a44", "#b4875a", "#7d5638"][i % 3]);
  const acolchado = c(op.colorFranja, K.mezcla("claro", "acento", 0.18));

  // tapa de proa curva (cubierta de proa sobre la borda), de z0 a la roda; cierra con un mamparo en z0
  function tapaProa(t, ca, z0, borda, color, n) {
    n = n || 16;
    const pos = [], zs = [];
    const zt = ca.punta(ca.cubierta(ca.L / 2) + borda);
    for (let i = 0; i <= n; i++) zs.push(z0 + (zt - z0) * (i / n));
    const fila = (z) => { const y = ca.cubierta(z) + borda + 0.015, w = Math.max(0, ca.hw(z, ca.cubierta(z)) - 0.005); return [-1, -0.5, 0, 0.5, 1].map((u) => [u * w, y + 0.06 * (1 - u * u) * Math.min(1, w), z]); };
    const filas = zs.map(fila);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
      const a = filas[i][j], b = filas[i][j + 1], cc = filas[i + 1][j + 1], d = filas[i + 1][j];
      pos.push(...a, ...b, ...cc, ...a, ...cc, ...d);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    t.add("pintura", geo, { color });
    const w0 = ca.hw(z0, ca.cubierta(z0)), y0 = ca.cubierta(z0);
    t.caja("pintura", [-w0 + 0.02, w0 - 0.02], [y0, y0 + borda + 0.05], [z0 - 0.04, z0 + 0.02], { color, r: 0.01 });
  }
  const regala = (t, ca, borda, z0, z1, color, g) => {     // listón de goma/teca en la regala
    for (const s of [1, -1]) { let prev = null; for (let z = z0; z <= z1 + 1e-6; z += (z1 - z0) / 18) { const p = [s * (ca.hw(z, ca.cubierta(z)) + 0.01), ca.cubierta(z) + borda + 0.01, z]; if (prev) t.barra("mate", prev, p, g || 0.06, { color }); prev = p; } }
  };
  let def;

  if (v === "lancha") {
    const L = 9, B = 2.7, T = 0.55, F = 0.55, borda = 0.52;
    def = {
      nombre: "lancha", L, B, T, F, alturaMax: 2.8, vRef: 16, arranque: 3.5, inercia: 0.35, cb: 0.42, squat: 0.5, tamHalo: 0.25,
      escora: { k: 1.3, max: 18, haciaDentro: true }, planeo: { vHump: 5.5, joroba: 7, trim: 3.4, sube: 0.18 }, rocio: { z: 0.9 },
      bigote: { z: L * 0.18, largo: L * 0.45, ancho: B * 0.9 }, estela: { ancho: B, altura: 0.03 },
      casco: { arrufo: [0.32, 0], borda, bordaProa: borda + 0.06, abanico: 0.06, proa: { largo: 0.42, kAgua: 1.35, kCub: 1.9, lanz: 0.9, pie: 3.6, m: 0.9 },
        popa: { largo: 0.06, espejoAgua: 0.86, espejoCub: 0.92, fondo: -0.48, run: 0.04 }, pantoque: { p: 1.14, pProa: 1.04, alto: 1.0 }, bota: 0.06,
        franja: [0.62, 0.8], estaciones: 48, filas: 6, angulo: 34,
        colores: { obra: c(op.colorObra, K.mezcla("primario", "oscuro", 0.35)), bota: c(op.colorObra, K.mezcla("primario", "oscuro", 0.35)), casco: c(op.colorCasco, "claro"), franja: c(op.colorFranja, "primario"), cubierta: c(op.colorCubierta, K.mezcla("claro", "neutro", 0.25)), interior: K.mezcla("claro", "neutro", 0.12) } },
      construir(t, x) {
        const ca = x.casco, cS = c(op.colorSuper, "claro");
        tapaProa(t, ca, 1.7, borda, cS);
        regala(t, ca, borda, -4.45, 4.0, "oscuro", 0.07);
        // consola central con parabrisas, volante y asiento de apoyo
        t.caja("pintura", [-0.55, 0.55], [F, F + 0.98], [-0.25, 0.55], { color: cS, r: 0.08 });
        t.caja("mate", [-0.5, 0.5], [F + 0.98, F + 1.0], [-0.22, 0.52], { color: "oscuro", r: 0 });
        t.caja("vidrio", [-0.58, 0.58], [F + 0.95, F + 1.38], [0.3, 0.36], { r: 0.02, rot: [-28, 0, 0] });
        const vol = new THREE.TorusGeometry(0.19, 0.025, 8, 24); t.add("mate", vol, { pos: [0, F + 1.05, -0.33], rot: [-35, 0, 0], color: "oscuro" });
        t.caja("pintura", [-0.45, 0.45], [F, F + 0.62], [-1.25, -0.82], { color: cS, r: 0.06 });
        t.caja("mate", [-0.48, 0.48], [F + 0.62, F + 0.82], [-1.28, -0.79], { color: acolchado, r: 0.08 });
        // banco de popa y solárium
        t.caja("pintura", [-1.05, 1.05], [F, F + 0.42], [-4.05, -3.35], { color: cS, r: 0.06 });
        t.caja("mate", [-1.05, 1.05], [F + 0.42, F + 0.56], [-4.05, -3.35], { color: acolchado, r: 0.07 });
        t.caja("mate", [-0.9, 0.9], [F + borda + 0.05, F + borda + 0.16], [2.2, 3.4], { color: acolchado, r: 0.06 });
        // dos fuera de borda
        const motores = [];
        for (const s of [1, -1]) {
          t.caja("pintura", [s * 0.45 - 0.3, s * 0.45 + 0.3], [F + 0.25, F + 1.05], [-4.95, -4.38], { color: "oscuro", r: 0.18 });
          t.caja("pintura", [s * 0.45 - 0.08, s * 0.45 + 0.08], [-0.5, F + 0.3], [-4.86, -4.62], { color: "oscuro", r: 0.04 });
          motores.push(N.helice(K, x.mov, [s * 0.45, -0.42, -4.98], 0.19, 3, { paso: 0.45, sentido: s }));
        }
        // baranda de proa en acero
        const bp = []; for (const z of [1.8, 3.0, 4.0]) bp.push([ca.hw(z, ca.cubierta(z)) - 0.06, ca.cubierta(z) + borda, z]);
        t.baranda(bp.concat([[0.05, ca.cubierta(4.35) + borda, 4.35]]), { alto: 0.35, paso: 0.8, g: 0.025, color: "metal" });
        t.baranda(bp.map((p) => [-p[0], p[1], p[2]]).concat([[-0.05, ca.cubierta(4.35) + borda, 4.35]]), { alto: 0.35, paso: 0.8, g: 0.025, color: "metal" });
        // luces: bicolor a proa, todo horizonte a popa
        const yb = ca.cubierta(4.2) + borda + 0.08;
        t.farol([0.08, yb, 4.25], "#ff2a1a", { r: 0.035 }); t.farol([-0.08, yb, 4.25], "#2aff6a", { r: 0.035 });
        t.barra("metal", [0, F + borda, -4.25], [0, F + borda + 1.0, -4.25], 0.03, { color: "metal" });
        t.farol([0, F + borda + 1.03, -4.25], "#fff6e0", { r: 0.045 });
        if (op.nombre) N.rotulo(K, x.mov, op.nombre, [0, 0.35, -4.51], 180, 0.18, "oscuro");
        return { helices: motores,
          puestos: { timon: { pos: [0, F, -0.62], rumbo: 0, postura: "de_pie", volante: { pos: [0, F + 1.05, -0.33], normal: [0, -0.574, -0.819], radio: 0.19, grosor: 0.025 } }, asiento: { pos: [0, F + 0.56, -3.7], rumbo: 0, postura: "sentado" }, proa: { pos: [0, F + borda + 0.16, 2.8], rumbo: 0, postura: "sentado" } } };
      },
    };
  }

  else if (v === "velero") {
    const L = 12, B = 3.9, T = 0.62, F = 1.1;
    let velasRef = null;
    def = {
      nombre: "velero", L, B, T, F, alturaMax: 18.3, vRef: 3.6, arranque: 6, inercia: 0.8, cb: 0.38, tamHalo: 0.3, escora: { k: 2.5, max: 6 },
      medidas: { calado: 2.1, mastil: 16.6 }, bigote: { largo: L * 0.3, ancho: B * 0.55 },
      casco: { arrufo: [0.3, 0.12], borda: 0.07, bordaProa: 0.08, proa: { largo: 0.45, kAgua: 1.5, kCub: 1.85, lanz: 0.25, pie: 1.4, m: 0.85 },
        popa: { largo: 0.22, espejoAgua: 0.4, espejoCub: 0.78, fondo: -0.1, run: 0.38 }, pantoque: { p: 2.0, pProa: 1.4, alto: 1.0 }, bota: 0.07,
        franja: [0.75, 0.95], estaciones: 48, filas: 6,
        colores: { obra: c(op.colorObra, K.mezcla("primario", "oscuro", 0.6)), bota: "oscuro", casco: c(op.colorCasco, "claro"), franja: c(op.colorFranja, "primario"), cubierta: c(op.colorCubierta, K.mezcla(madera(1), "claro", 0.35)), interior: "claro" } },
      construir(t, x) {
        const ca = x.casco, cS = c(op.colorSuper, "claro");
        // quilla de aleta con bulbo y timón compensado
        const aleta = new THREE.BoxGeometry(0.16, 1.3, 1.3); aleta.translate(0, -1.25, 0);
        const pa = aleta.attributes.position; for (let i = 0; i < pa.count; i++) if (pa.getY(i) < -1.5) pa.setZ(i, pa.getZ(i) * 0.65 - 0.2);
        aleta.computeVertexNormals();
        t.add("pintura", aleta, { pos: [0, 0, 0.2], color: K.mezcla("oscuro", "neutro", 0.2) });
        const bulbo = new THREE.SphereGeometry(1, 16, 10); bulbo.scale(0.32, 0.24, 1.1); t.add("metal", bulbo, { pos: [0, -1.95, 0.0], color: K.mezcla("oscuro", "neutro", 0.25) });
        const tim = N.timon(K, x.mov, [0, -0.35, -4.1], 1.2, 0.55, K.mezcla("oscuro", "neutro", 0.2));
        // camarote, ventanas corridas, bañera y rueda
        t.planta("fachada:corrida", N.huella(1.15, -1.1, 2.9, { curva: 0.7, rp: 0.3, estrecha: 1.0 }), ca.cubierta(1), ca.cubierta(1) + 0.48, { color: cS, bisel: 0.05 });
        t.caja("mate", [-1.25, 1.25], [F + 0.005, F + 0.02], [-4.6, -1.15], { color: madera(1), r: 0 });
        for (const s of [1, -1]) t.caja("pintura", [s * 1.28 - 0.05, s * 1.28 + 0.05], [F, F + 0.38], [-4.3, -1.1], { color: cS, r: 0.03 });
        t.caja("pintura", [-0.12, 0.12], [F, F + 0.75], [-4.45, -4.25], { color: "metal" });
        const rueda = new THREE.TorusGeometry(0.55, 0.025, 8, 32); t.add("metal", rueda, { pos: [0, F + 0.78, -4.35], color: "metal" });
        // jarcia: mástil, botavara, estays y obenques con crucetas
        const zm = 1.75, yT = F + 1.55, yH = F + 16.6, bl = 5.3;
        t.cil("metal", 0.09, yH - F, [0, (yH + F) / 2, zm], { color: "metal", r2: 0.06, seg: 10 });
        const proa = [0, ca.cubierta(L / 2 - 0.3) + 0.1, L / 2 - 0.3], popa = [0, ca.cubierta(-L / 2 + 0.2) + 0.1, -L / 2 + 0.2];
        t.barra("metal", [0, yH * 0.93, zm], proa, 0.015, { color: "oscuro" }); t.barra("metal", [0, yH, zm], popa, 0.015, { color: "oscuro" });
        for (const s of [1, -1]) {
          t.barra("metal", [0, F + 9, zm], [s * 1.0, F + 9, zm - 0.1], 0.04, { color: "metal" });
          t.barra("metal", [0, yH * 0.95, zm], [s * 1.0, F + 9, zm - 0.1], 0.012, { color: "oscuro" });
          t.barra("metal", [s * 1.0, F + 9, zm - 0.1], [s * (ca.hw(zm - 0.3, F) - 0.05), F + 0.05, zm - 0.3], 0.012, { color: "oscuro" });
        }
        t.baranda([[ca.hw(-4.5, ca.cubierta(-4.5)) - 0.08, ca.cubierta(-4.5), -4.5], [ca.hw(3.5, ca.cubierta(3.5)) - 0.08, ca.cubierta(3.5), 3.5], [0.05, ca.cubierta(5.6), 5.6]], { alto: 0.6, paso: 2.1, g: 0.02, color: "metal" });
        t.baranda([[-(ca.hw(-4.5, ca.cubierta(-4.5)) - 0.08), ca.cubierta(-4.5), -4.5], [-(ca.hw(3.5, ca.cubierta(3.5)) - 0.08), ca.cubierta(3.5), 3.5], [-0.05, ca.cubierta(5.6), 5.6]], { alto: 0.6, paso: 2.1, g: 0.02, color: "metal" });
        const yb = ca.cubierta(5.6) + 0.1;
        t.farol([0.12, yb, 5.6], "#ff2a1a", { r: 0.04 }); t.farol([-0.12, yb, 5.6], "#2aff6a", { r: 0.04 });
        t.farol([0, yH + 0.05, zm], "#fff6e0", { r: 0.05 }); t.farol([0, ca.cubierta(-L / 2) + 0.3, -L / 2 + 0.05], "#fff6e0", { r: 0.04 });
        // botavara (grupo que gira con la escota) y velas (mallas que se deforman cada cuadro)
        const bot = new THREE.Group(); bot.position.set(0, yT, zm); x.mov.add(bot);
        const mBot = K.malla(new THREE.CylinderGeometry(0.06, 0.07, bl, 10), K.mat("metal", "metal")); mBot.rotation.x = Math.PI / 2; mBot.position.z = -bl / 2; bot.add(mBot);
        const mTela = K.mat("tela", c(op.colorVelas, "claro"), { side: THREE.DoubleSide, roughness: 0.75 });
        const malla = (nu, nw) => {
          const g2 = new THREE.BufferGeometry(), idx = [];
          g2.setAttribute("position", new THREE.BufferAttribute(new Float32Array((nu + 1) * (nw + 1) * 3), 3));
          for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) { const a = i * (nw + 1) + j, b = a + 1, cc = a + nw + 1, d = cc + 1; idx.push(a, cc, b, b, cc, d); }
          g2.setIndex(idx); const m = K.malla(g2, mTela); m.frustumCulled = false; x.mov.add(m); return m;
        };
        const mayor = malla(12, 6), foque = malla(10, 5);
        const tack = [0, proa[1] + 0.05, proa[2] - 0.05], headJ = [0, yH * 0.9, zm + (L / 2 - 0.3 - zm) * 0.07];
        const sails = { inmersion: 0 };
        velasRef = { mayor, foque, bot };
        const P = new THREE.Vector3(), A = new THREE.Vector3(), Bv = new THREE.Vector3(), Dd = new THREE.Vector3(), Nn = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
        function vela(m, nu, nw, luffA, luffB, leechA, leechB, lado, prof, flamear, tt, izado) {
          const p = m.geometry.attributes.position;
          for (let i = 0; i <= nu; i++) {
            const u = (i / nu) * izado;
            A.set(...luffA).lerp(Bv.set(...luffB), u);
            const L2 = new THREE.Vector3(...leechA).lerp(new THREE.Vector3(...leechB), u);
            Dd.copy(L2).sub(A); const ch = Dd.length();
            Nn.copy(Dd).cross(UP).normalize();
            for (let j = 0; j <= nw; j++) {
              const w = j / nw, k = i * (nw + 1) + j;
              P.copy(A).addScaledVector(Dd, w);
              const panza = prof * ch * 4 * w * (1 - w) * (1 - 0.35 * w) * (1 - 0.3 * u);
              const fl = flamear * 0.06 * ch * Math.sin(tt * 13 + w * 9 + u * 6) * Math.sin(Math.PI * w);
              P.addScaledVector(Nn, lado * panza + fl);
              p.setXYZ(k, P.x, P.y, P.z);
            }
          }
          p.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
        }
        let est = { bal: 0 };
        return {
          timones: [tim],
          api: { velas: op.velas === undefined ? 1 : op.velas },
          partes: { velas: velasRef },
          puestos: { timon: { pos: [0, F + 0.02, -4.85], rumbo: 0, postura: "de_pie" }, banco: { pos: [0.95, F + 0.38, -2.8], rumbo: -90, postura: "sentado" }, proa: { pos: [0, ca.cubierta(4.5), 4.5], rumbo: 0, postura: "de_pie" } },
          inclinar: () => ({ cab: 0, bal: est.bal }),
          actualizar(tt, api, s) {
            // viento aparente en ejes del barco
            const h = x.g.rotation.y, d = api.direccionViento * G - h, vw = Math.max(0, api.viento);
            const ax = Math.sin(d) * vw, az = Math.cos(d) * vw - s.v, app = Math.hypot(ax, az);
            const desde = Math.abs(Math.atan2(-ax, -az)) / G;            // 0 = viento de proa, 180 = de popa
            const lado = Math.abs(ax) < 0.05 ? 1 : Math.sign(ax);        // sotavento
            const izado = K.clamp(api.velas, 0, 1);
            const llenado = N.suave(24, 46, desde) * N.suave(0.8, 4, app) * izado;
            const beta = K.clamp(desde * 0.48, 6, 82) * (0.25 + 0.75 * N.suave(0.5, 3, app));
            bot.rotation.y = lado * beta * G;
            const clew = new THREE.Vector3(0, 0.05, -bl + 0.1).applyAxisAngle(UP, bot.rotation.y).add(bot.position);
            vela(mayor, 12, 6, [0, yT + 0.05, zm - 0.05], [0, yH - 0.2, zm - 0.06], [clew.x, clew.y, clew.z], [0, yH - 0.25, zm - 0.35], lado, 0.11 * llenado, (1 - llenado) * izado * N.suave(0.5, 2, app), tt, izado);
            const sj = lado * (0.45 + 0.9 * K.clamp(beta / 80, 0, 1));
            vela(foque, 10, 5, tack, headJ, [sj, F + 0.65, zm - 1.6], [0, headJ[1] - 0.2, headJ[2] - 0.25], lado, 0.1 * llenado, (1 - llenado) * izado * N.suave(0.5, 2, app), tt, izado);
            mayor.visible = foque.visible = izado > 0.01;
            est.bal = -lado * Math.min(26, 0.42 * app * app * Math.sin(K.clamp(desde, 0, 120) * G) * llenado);
            api.estado.aparente = app; api.estado.anguloViento = desde; api.estado.llenado = llenado;
          },
        };
      },
    };
  }

  else if (v === "yate") {
    const L = 30, B = 7, T = 1.9, F = 2.3;
    def = {
      nombre: "yate", L, B, T, F, alturaMax: 9.5, vRef: 12, arranque: 6, inercia: 0.9, cb: 0.45, tamHalo: 0.4,
      escora: { k: 0.9, max: 6, haciaDentro: true }, planeo: { vHump: 7, joroba: 3.2, trim: 1.6, sube: 0.12 }, rocio: { z: 4, n: 160 },
      bigote: { largo: L * 0.32, ancho: B * 0.8 },
      casco: { arrufo: [0.9, 0.05], borda: 0, bordaProa: 0.2, abanico: 0.05, proa: { largo: 0.42, kAgua: 1.45, kCub: 2.1, lanz: 2.4, pie: 2.6, m: 0.88 },
        popa: { largo: 0.07, espejoAgua: 0.82, espejoCub: 0.9, fondo: -0.6, run: 0.08 }, pantoque: { p: 1.35, pProa: 1.12, alto: 0.95 }, bota: 0.12,
        franja: [1.1, 1.45], estaciones: 56, filas: 7,
        colores: { obra: c(op.colorObra, K.mezcla("primario", "oscuro", 0.6)), bota: "oscuro", casco: c(op.colorCasco, "claro"), franja: c(op.colorFranja, K.mezcla("oscuro", "primario", 0.25)), cubierta: c(op.colorCubierta, madera(1)) } },
      construir(t, x) {
        const ca = x.casco, cS = c(op.colorSuper, "claro");
        N.ojos(t, ca, 1.25, -4, 8, 1.6, 0.14);
        t.perfil("fachada:corrida", [[-10.5, F], [7.4, F], [9.6, F + 1.1], [7.6, F + 2.5], [-9, F + 2.5], [-10.5, F + 2.2]], 6.0, { color: cS, bisel: 0.12 });
        t.perfil("fachada:corrida", [[-6, F + 2.5], [4.4, F + 2.5], [5.4, F + 3.2], [3.2, F + 4.4], [-5.2, F + 4.4]], 5.2, { color: cS, bisel: 0.1 });
        t.caja("pintura", [-2.8, 2.8], [F + 6.2, F + 6.4], [-5.6, 1.2], { color: cS, r: 0.08 });
        for (const s of [1, -1]) t.barra("pintura", [s * 2.3, F + 4.4, -4.8], [s * 2.5, F + 6.2, -3.8], 0.18, { color: cS });
        t.perfil("pintura", [[-4.6, F + 4.4], [-3.6, F + 4.4], [-2.4, F + 6.2], [-3.4, F + 6.2]], 4.8, { color: cS, bisel: 0.08 });
        // plataforma de baño, solárium de proa, consola del flybridge
        t.caja("mate", [-3.1, 3.1], [0.3, 0.45], [-15.7, -14.85], { color: madera(1), r: 0.02 });
        t.caja("mate", [-1.6, 1.6], [ca.cubierta(10) + 0.02, ca.cubierta(10) + 0.22], [9.0, 11.6], { color: acolchado, r: 0.08 });
        t.caja("pintura", [-0.9, 0.9], [F + 4.4, F + 5.3], [1.4, 2.4], { color: cS, r: 0.1 });
        const rail = (s) => [[s * (ca.hw(-13, F) - 0.12), F, -13], [s * (ca.hw(8, F) - 0.12), ca.cubierta(8), 8], [s * 0.1, ca.cubierta(14.4), 14.4]];
        t.baranda(rail(1), { alto: 0.9, paso: 1.4, g: 0.03, color: "metal" }); t.baranda(rail(-1), { alto: 0.9, paso: 1.4, g: 0.03, color: "metal" });
        const radar = N.radar(K, x.mov, [0, F + 6.7, -3.6], 1.4, 30);
        t.farol([3.05, F + 2.1, 7.6], "#ff2a1a", { r: 0.06 }); t.farol([-3.05, F + 2.1, 7.6], "#2aff6a", { r: 0.06 });
        t.farol([0, F + 7.2, -3.6], "#fff6e0", { r: 0.07 }); t.farol([0, F + 0.4, -15.0], "#fff6e0", { r: 0.06 });
        for (let z = -8; z <= 6; z += 3.5) for (const s of [1, -1]) t.farol([s * 2.95, F + 2.45, z], "#ffcf8a", { grupo: "cub", r: 0.05 });
        const hs = [N.helice(K, x.mov, [1.2, -1.2, -11.5], 0.55, 5, { paso: 1.2 }), N.helice(K, x.mov, [-1.2, -1.2, -11.5], 0.55, 5, { paso: 1.2, sentido: -1 })];
        if (op.nombre) N.rotulo(K, x.mov, op.nombre, [0, 1.4, -15.05], 180, 0.45, "oscuro");
        return { radares: [radar], helices: hs,
          puestos: { timon: { pos: [0, F + 4.4, 0.6], rumbo: 0, postura: "de_pie" }, cubierta: { pos: [0, F, -12], rumbo: 180, postura: "de_pie" }, proa: { pos: [0, ca.cubierta(10) + 0.22, 10.3], rumbo: 0, postura: "sentado" } } };
      },
    };
  }

  else if (v === "bote_remos") {
    const L = 4, B = 1.45, T = 0.2, F = 0.12, borda = 0.34;
    const remos = [];
    def = {
      nombre: "bote_remos", L, B, T, F, alturaMax: 0.6, vRef: 1.6, arranque: 2, inercia: 0.4, cb: 0.45, tamHalo: 0.15, escora: { k: 2, max: 6 },
      estela: { altura: 0.02 }, bigote: { largo: 1.4, ancho: 0.8 },
      casco: { arrufo: [0.16, 0.08], borda, bordaProa: borda + 0.04, proa: { largo: 0.45, kAgua: 1.6, kCub: 1.9, lanz: 0.3, pie: 1.2 },
        popa: { largo: 0.25, espejoAgua: 0.32, espejoCub: 0.62, fondo: -0.08, run: 0.42 }, pantoque: { p: 1.6, pProa: 1.3, alto: 1.0 }, bota: 0.02, estaciones: 36, filas: 5,
        colores: { obra: c(op.colorObra, K.mezcla(madera(2), "oscuro", 0.3)), bota: c(op.colorObra, K.mezcla(madera(2), "oscuro", 0.3)), casco: c(op.colorCasco, madera(0)), cubierta: madera(1), interior: c(op.colorCubierta, madera(1)) } },
      construir(t, x) {
        const ca = x.casco;
        regala(t, ca, borda, -1.95, 1.85, K.mezcla(madera(2), "oscuro", 0.2), 0.05);
        for (const [z, a] of [[1.0, 0.5], [0.05, 0.64], [-1.2, 0.56]]) t.caja("mate", [-a, a], [0.3, 0.34], [z - 0.14, z + 0.14], { color: madera(1), r: 0.01 });
        // escálamos y remos (grupos que giran)
        for (const s of [1, -1]) {
          const piv = new THREE.Group(); piv.position.set(s * (ca.hw(-0.25, F) + 0.02), F + borda + 0.04, -0.25); x.mov.add(piv);
          const remo = new THREE.Group(); piv.add(remo);
          const mR = K.mat("madera", madera(0));
          const cana = K.malla(new THREE.CylinderGeometry(0.022, 0.022, 2.5, 8), mR); cana.rotation.z = Math.PI / 2; cana.position.x = s * 0.55; remo.add(cana);
          const pala = K.malla(new THREE.BoxGeometry(0.5, 0.012, 0.14), mR); pala.position.x = s * 1.6; remo.add(pala);
          remos.push({ piv, remo, s });
        }
        t.farol([0, F + borda + 0.12, -1.9], "#fff6e0", { r: 0.03 });
        return {
          api: { remar: op.remar || 0, ritmo: 0.45 }, partes: { remos },
          puestos: { timon: { pos: [0, 0.34, 0.08], rumbo: 180, postura: "sentado" }, remero: { pos: [0, 0.34, 0.08], rumbo: 180, postura: "sentado" }, popa: { pos: [0, 0.34, -1.2], rumbo: 0, postura: "sentado" } },
          actualizar(tt, api) {
            const r = K.clamp(api.remar, 0, 1), ph = tt * api.ritmo * 2 * Math.PI;
            const pal = Math.sin(ph), dentro = N.suave(-0.25, 0.25, Math.cos(ph));
            for (const q of remos) {
              q.piv.rotation.set(0, 0, 0);
              q.remo.rotation.set(0, q.s * (-pal * 30 * r) * G, q.s * (-(5 + 13 * dentro * r) - (1 - r) * 4) * G, "YZX");
            }
          },
        };
      },
    };
  }

  else if (v === "bote_pesquero") {
    const L = 14, B = 4.6, T = 1.6, F = 1.25, borda = 0.85;
    def = {
      nombre: "bote_pesquero", L, B, T, F, alturaMax: 8.6, vRef: 4.5, arranque: 5, inercia: 1, cb: 0.52, tamHalo: 0.35, escora: { k: 3, max: 8 },
      casco: { arrufo: [0.9, 0.2], borda, bordaProa: borda + 0.3, abanico: 0.05, proa: { largo: 0.38, kAgua: 1.5, kCub: 2.0, lanz: 0.9, pie: 1.6 },
        popa: { largo: 0.2, espejoAgua: 0.58, espejoCub: 0.8, fondo: -0.7, run: 0.35 }, pantoque: { p: 2.2, pProa: 1.5, alto: 0.75 }, bota: 0.12,
        franja: [F + 0.45, F + 0.75], estaciones: 48, filas: 6,
        colores: { obra: c(op.colorObra, K.mezcla("freno", "oscuro", 0.45)), bota: "oscuro", casco: c(op.colorCasco, K.mezcla("primario", "#2f8f7a", 0.45)), franja: c(op.colorFranja, "claro"), cubierta: c(op.colorCubierta, K.mezcla("neutro", "oscuro", 0.25)), interior: K.mezcla("claro", "neutro", 0.2) } },
      construir(t, x) {
        const ca = x.casco, cS = c(op.colorSuper, "claro");
        t.planta("fachada:ventana", N.huella(1.6, 1.4, 4.6, { curva: 0.3, rp: 0.2 }), F, F + 2.3, { color: cS });
        t.caja("pintura", [-1.75, 1.75], [F + 2.3, F + 2.42], [1.2, 4.8], { color: cS, r: 0.05 });
        t.caja("fachada:puente", [-1.5, 1.5], [F + 1.0, F + 2.25], [4.45, 4.62], { color: cS, r: 0.02, rot: [-12, 0, 0] });
        // mástil con tangones y luces de pesca
        const zm = 5.2, top = [0, F + 7.3, zm];
        t.barra("metal", [0, ca.cubierta(zm), zm], top, 0.12, { color: cS });
        for (const s of [1, -1]) t.barra("metal", [0, F + 4.6, zm], [s * 4.6, F + 5.6, zm - 1.5], 0.07, { color: cS });
        // pórtico de popa, tambor de red, escotilla de bodega
        for (const s of [1, -1]) t.barra("metal", [s * 1.8, F, -6.4], [s * 1.6, F + 4.2, -6.7], 0.18, { color: "acento" });
        t.barra("metal", [-1.7, F + 4.2, -6.7], [1.7, F + 4.2, -6.7], 0.2, { color: "acento" });
        t.cil("pintura", 0.6, 2.4, [0, F + 0.8, -4.3], { rot: [0, 0, 90], color: K.mezcla("acento", "secundario", 0.5) });
        for (const s of [1, -1]) t.cil("pintura", 0.75, 0.08, [s * 1.24, F + 0.8, -4.3], { rot: [0, 0, 90], color: "oscuro" });
        t.caja("pintura", [-0.9, 0.9], [F, F + 0.4], [-1.8, -0.4], { color: cS, r: 0.05 });
        N.bote(t, 2.6, [0, F + 2.42, 2.8], { color: "secundario" });
        t.farol([1.78, F + 2.1, 4.3], "#ff2a1a", { r: 0.06 }); t.farol([-1.78, F + 2.1, 4.3], "#2aff6a", { r: 0.06 });
        t.farol(top, "#fff6e0", { r: 0.07 }); t.farol([0, F + 6.6, zm], "#2aff6a", { r: 0.07 }); t.farol([0, F + 5.9, zm], "#fff6e0", { r: 0.07 });
        t.farol([0, F + 4.4, -6.7], "#ffd59a", { grupo: "cub", r: 0.1 }); t.farol([0, F + 2.6, 1.3], "#ffd59a", { grupo: "cub", r: 0.08 });
        const radar = N.radar(K, x.mov, [0, F + 2.75, 3.2], 1.2, 28);
        const hel = N.helice(K, x.mov, [0, -1.0, -6.4], 0.6, 4, { paso: 1.2 });
        const tim = N.timon(K, x.mov, [0, -0.85, -6.95], 1.1, 0.7, K.mezcla("freno", "oscuro", 0.45));
        if (op.nombre) N.rotulo(K, x.mov, op.nombre, [0, F + 0.5, -7.02], 180, 0.42, "claro");
        return { radares: [radar], helices: [hel], timones: [tim], chimeneas: [[1.2, F + 2.9, 1.6, 0.18]],
          puestos: { timon: { pos: [0, F, 3.4], rumbo: 0, postura: "de_pie" }, cubierta: { pos: [0.8, F, -3], rumbo: 180, postura: "de_pie" }, proa: { pos: [0, ca.cubierta(5.8), 5.8], rumbo: 0, postura: "de_pie" } } };
      },
    };
  }

  else if (v === "moto_agua") {
    const L = 3.3, B = 1.2, T = 0.28, F = 0.42;
    def = {
      nombre: "moto_agua", L, B, T, F, alturaMax: 1.2, vRef: 17, arranque: 2.2, inercia: 0.25, cb: 0.45, squat: 0.6, tamHalo: 0.1,
      escora: { k: 2.4, max: 30, haciaDentro: true }, planeo: { vHump: 4, joroba: 6, trim: 3, sube: 0.08 }, rocio: { z: 0.4, n: 160 },
      bigote: { z: L * 0.15, largo: L * 0.5, ancho: B * 0.9 }, estela: { altura: 0.02 },
      casco: { arrufo: [0.12, 0], borda: 0, proa: { largo: 0.45, kAgua: 1.35, kCub: 1.8, lanz: 0.35, pie: 1.6, m: 0.9 },
        popa: { largo: 0.05, espejoAgua: 0.8, espejoCub: 0.85, fondo: -0.24, run: 0.08 }, pantoque: { p: 1.2, pProa: 1.05, alto: 1.0 }, bota: 0.04,
        franja: [0.22, 0.32], estaciones: 36, filas: 5,
        colores: { obra: c(op.colorObra, "oscuro"), bota: "oscuro", casco: c(op.colorCasco, "claro"), franja: c(op.colorFranja, "acento"), cubierta: c(op.colorCubierta, K.mezcla("oscuro", "neutro", 0.2)) } },
      construir(t, x) {
        const ca = x.casco, cA = c(op.colorFranja, "acento");
        const capo = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); capo.scale(0.5, 0.32, 0.95);
        t.add("pintura", capo, { pos: [0, F, 0.75], color: c(op.colorCasco, "claro") });
        t.caja("mate", [-0.24, 0.24], [F, F + 0.3], [-1.35, 0.1], { color: K.mezcla("oscuro", cA, 0.15), r: 0.12 });
        t.barra("pintura", [0, F + 0.22, 0.35], [0, F + 0.55, 0.22], 0.08, { color: "oscuro" });
        t.barra("mate", [-0.38, F + 0.58, 0.2], [0.38, F + 0.58, 0.2], 0.04, { color: "oscuro" });
        t.caja("vidrio", [-0.22, 0.22], [F + 0.3, F + 0.5], [0.42, 0.48], { r: 0.02, rot: [-35, 0, 0] });
        t.caja("pintura", [-0.12, 0.12], [-0.16, 0.0], [-1.7, -1.45], { color: "oscuro", r: 0.03 });
        return { puestos: { timon: { pos: [0, F + 0.3, -0.45], rumbo: 0, postura: "a_horcajadas" }, asiento: { pos: [0, F + 0.3, -1.0], rumbo: 0, postura: "a_horcajadas" } } };
      },
    };
  }

  else {
    // BOTE SALVAVIDAS (cerrado)
    const L = 8.5, B = 3, T = 0.8, F = 0.8;
    def = {
      nombre: "bote_salvavidas", L, B, T, F, alturaMax: 3.1, vRef: 3, arranque: 3, inercia: 0.8, cb: 0.55, tamHalo: 0.2, escora: { k: 2.5, max: 8 },
      casco: { arrufo: [0.35, 0.3], borda: 0, proa: { largo: 0.42, kAgua: 1.6, kCub: 1.8, lanz: 0.35, pie: 1.0 },
        popa: { largo: 0.36, espejoAgua: 0.12, espejoCub: 0.2, fondo: -0.3, run: 0.4 }, pantoque: { p: 2.2, pProa: 1.6, alto: 0.8 }, bota: 0.08, estaciones: 40, filas: 5,
        colores: { obra: c(op.colorObra, "oscuro"), bota: "oscuro", casco: c(op.colorCasco, "claro"), cubierta: c(op.colorCubierta, "claro") } },
      construir(t, x) {
        const ca = x.casco, cN = c(op.colorSuper, "secundario");
        const techo = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); techo.scale(B * 0.46, 1.5, L * 0.45);
        t.add("pintura", techo, { pos: [0, F - 0.02, -0.1], color: cN });
        t.cil("pintura", 0.42, 0.6, [0, F + 1.55, -2.3], { color: cN }); t.cil("mate", 0.44, 0.06, [0, F + 1.86, -2.3], { color: "oscuro" });
        for (const s of [1, -1]) for (let z = -2.6; z <= 2.6; z += 1.3) {
          const yy = F + 0.55, xx = B * 0.46 * Math.sqrt(Math.max(0, 1 - Math.pow((z + 0.1) / (L * 0.45), 2))) * Math.cos(Math.asin(Math.min(1, (yy - F) / 1.5))) + 0.01;
          t.caja("ojos", [s * xx - 0.03, s * xx + 0.03], [yy - 0.12, yy + 0.12], [z - 0.25, z + 0.25], { r: 0.02 });
        }
        regala(t, ca, 0, -L / 2 + 0.2, L / 2 - 0.3, "oscuro", 0.12);
        t.farol([0, F + 2.0, -2.3], "#fff6e0", { r: 0.06 });
        const hel = N.helice(K, x.mov, [0, -0.45, -L / 2 + 0.1], 0.32, 3, { paso: 0.8 });
        return { helices: [hel], puestos: { timon: { pos: [0, F + 0.7, -2.3], rumbo: 0, postura: "de_pie" }, cubierta: { pos: [0, F + 1.4, 1], rumbo: 0, postura: "sentado" } } };
      },
    };
  }
  const api = N.barco(K, op, def), montar0 = api.montar;
  api.montar = (obj, puesto, o) => {      // una persona de la biblioteca pone las manos en el volante o en los remos
    montar0(obj, puesto, o); const per = obj && (obj.api || obj), P = typeof puesto === "string" ? api.puestos[puesto] : puesto;
    if (per && P && P.volante && per.alVolante) per.alVolante(Object.assign({ en: api.partes.mov }, P.volante));
    if (per && per.remar && puesto === "remero") per.remar(api);
    return api; };
  return api;
});
