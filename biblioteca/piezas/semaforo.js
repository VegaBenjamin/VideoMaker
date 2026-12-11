/* BIBLIOTECA · semaforo — semáforo vehicular de tres luces (rojo, ámbar, verde) en poste o con brazo sobre la
 * calzada, con semáforo peatonal opcional. Origen en la base del poste (sobre la acera); las luces miran a +z
 * (hacia el tráfico que llega); el brazo vuela hacia +x (izquierda). Solo usa V (vm-3d.js).
 *
 * const s = VMBiblioteca.crear("semaforo", {en: V, tipo: "brazo", brazo: 4}).api;   s.ciclo({t0: 0});
 * Parámetros: tipo (poste|brazo) · alto (m del poste; null = 3,4 poste / 5,8 brazo) · brazo (m de vuelo, 4,2) ·
 *   peatonal (true: cabezal peatonal mirando a -x a 2,4 m) · estado ("rojo"|"ambar"|"verde"|"apagado" al
 *   empezar) · halo · verde (color de la luz verde; las otras salen del tema: freno, intermitente) · colorPoste ·
 *   detalle ("alto" con viseras y placa de contraste | "bajo").
 * api (ANIMABLE con GSAP: VM.tl.to(s, {verde: 0, ambar: 1, duration: .05}, t)):
 *   rojo, ambar, verde (0…1, encendido de cada lente) · peatonRojo, peatonVerde (0…1)
 *   estado(nombre) → fija las tres de golpe · ciclo({t0 = 0, verde = 6, ambar = 2, rojo = 7, inicio = "verde",
 *     peatonal = true (verde peatonal mientras el vehicular está en rojo), hasta = ∞}) → las luces pasan a ser
 *     función de t (determinista) desde t0 · medidas {alto, vuelo, luces: {rojo, ambar, verde: [x,y,z]}}
 *   partes {poste, cabezales[], lentes {rojo[], ambar[], verde[]}}.
 */
VMBiblioteca.definir("semaforo", /*META*/{
  "id": "semaforo",
  "nombre": "Semáforo",
  "categoria": "ciudad",
  "etiquetas": ["semaforo", "senal", "trafico", "cruce", "esquina", "calle", "luz roja", "luz verde", "peatonal", "ciudad"],
  "descripcion": "Semáforo de tres luces en poste o con brazo sobre la calzada, peatonal opcional, con lentes emisivas, halos y ciclo de cambio en función de t.",
  "dimensiones": {"alto": 4.4, "ancho": 0.4, "fondo": 0.45, "nota": "poste; con brazo 5,8 m de alto y 4,2 m de vuelo"},
  "apoyo": "base del poste en el suelo (acera); luces hacia +z; el brazo vuela hacia +x",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "tipo": {"defecto": "poste", "tipo": "texto", "opciones": ["poste", "brazo"]},
    "alto": {"defecto": null, "tipo": "numero|null"},
    "brazo": {"defecto": 4.2, "tipo": "numero"},
    "peatonal": {"defecto": false, "tipo": "booleano"},
    "estado": {"defecto": "rojo", "tipo": "texto", "opciones": ["rojo", "ambar", "verde", "apagado"]},
    "halo": {"defecto": true, "tipo": "booleano"},
    "verde": {"defecto": "#2fd47a", "tipo": "color"},
    "colorPoste": {"defecto": null, "tipo": "color|null"},
    "detalle": {"defecto": "alto", "tipo": "texto", "opciones": ["alto", "bajo"]}
  },
  "variantes": ["poste", "brazo"],
  "presets": {
    "esquina": {"tipo": "poste", "peatonal": true},
    "avenida": {"tipo": "brazo", "brazo": 6, "alto": 6.2}
  },
  "animaciones": ["rojo", "ambar", "verde", "peatonRojo", "peatonVerde", "ciclo"],
  "muestras": [
    {"titulo": "poste · rojo", "opciones": {"tipo": "poste", "estado": "rojo"}, "vista": {"az": 25, "el": 6}},
    {"titulo": "poste · verde + peatonal", "opciones": {"preset": "esquina", "estado": "verde"}, "vista": {"az": -40, "el": 6}},
    {"titulo": "brazo · ambar", "opciones": {"tipo": "brazo", "estado": "ambar"}, "vista": {"az": 20, "el": 8}},
    {"titulo": "cabezal · cerca", "opciones": {"tipo": "poste", "estado": "verde"}, "vista": {"az": 30, "el": 4, "cerca": true, "dist": 3.4}},
    {"titulo": "apagado", "opciones": {"tipo": "poste", "estado": "apagado"}, "vista": {"az": 150, "el": 8}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const tipo = op.tipo === "brazo" ? "brazo" : "poste", alto = op.detalle !== "bajo", seg = K.segmentos;
  const H = op.alto || (tipo === "brazo" ? 5.8 : 3.4), B = op.brazo || 4.2;
  const mezcla = (a, b, u) => K.color(a).lerp(K.color(b), u);
  const cPoste = op.colorPoste ? K.color(op.colorPoste) : mezcla("oscuro", "neutro", 0.3);
  const mPoste = K.mat("pintura", cPoste, { roughness: 0.45 });
  const mCaja = K.mat("plastico", mezcla("oscuro", "neutro", 0.08), { roughness: 0.55 });
  const mPlaca = K.mat("mate", K.color("oscuro").multiplyScalar(0.6));
  const COL = { rojo: K.color("freno"), ambar: K.color("intermitente"), verde: K.color(op.verde || "#2fd47a") };
  const mVisera = K.mat("plastico", mezcla("oscuro", "neutro", 0.08), { roughness: 0.55, side: THREE.DoubleSide });
  const lente = (c) => K.mat("plastico", c.clone().lerp(K.color("oscuro"), 0.86), { emissive: c, emissiveIntensity: 0, unico: true, roughness: 0.18, clearcoat: 1 });
  const mL = { rojo: lente(COL.rojo), ambar: lente(COL.ambar), verde: lente(COL.verde), pRojo: lente(COL.rojo), pVerde: lente(COL.verde) };

  const g = new THREE.Group(); g.name = "semaforo-" + tipo;
  const partes = { cabezales: [], lentes: { rojo: [], ambar: [], verde: [] }, halos: [] };
  const add = (geo, m, x, y, z, padre, sombra) => { const o = K.malla(geo, m, sombra !== false); o.position.set(x || 0, y || 0, z || 0); (padre || g).add(o); return o; };
  const haloEn = (padre, pos, c, clave) => {
    if (op.halo === false) return;
    const s = V.halo({ pos, color: c, tam: 0.75 }); if (s.parent) s.parent.remove(s);
    s.material = s.material.clone(); s.position.set(...pos); padre.add(s); partes.halos.push({ s, c, clave });
  };

  // ---------------------------------------------------------------- poste (y brazo)
  add(new THREE.CylinderGeometry(0.16, 0.18, 0.08, seg(20)), mPoste, 0, 0.04, 0);
  partes.poste = add(new THREE.CylinderGeometry(0.065, 0.075, H, seg(18)), mPoste, 0, H / 2, 0);
  add(new THREE.SphereGeometry(0.068, seg(14), seg(8), 0, Math.PI * 2, 0, Math.PI / 2), mPoste, 0, H, 0);
  // cabezal de tres luces, centrado en su lente ámbar; mira a +z
  function cabezal(x, y, z) {
    const c = new THREE.Group(); c.position.set(x, y, z); g.add(c); partes.cabezales.push(c);
    add(V.caja(0.3, 0.9, 0.24, { radio: 0.05, segmentos: alto ? 3 : 1, material: mCaja }).geometry, mCaja, 0, 0, 0, c);
    if (alto) add(V.caja(0.46, 1.06, 0.03, { radio: 0.04, segmentos: 2, material: mPlaca }).geometry, mPlaca, 0, 0, -0.1, c, false);
    [["rojo", 0.28], ["ambar", 0], ["verde", -0.28]].forEach(([k, dy]) => {
      const l = add(new THREE.CylinderGeometry(0.095, 0.095, 0.04, seg(24)).rotateX(Math.PI / 2), mL[k], 0, dy, 0.12, c, false);
      partes.lentes[k].push(l);
      if (alto) {                                             // visera: tejadillo curvo sobre la lente
        const v = add(new THREE.CylinderGeometry(0.125, 0.125, 0.17, seg(16), 1, true, -Math.PI * 0.42, Math.PI * 0.84), mVisera, 0, dy - 0.01, 0.215, c, false);
        v.rotation.x = -Math.PI / 2;
      }
      haloEn(c, [0, dy, 0.2], COL[k], k);
    });
    return c;
  }
  const luces = {};
  if (tipo === "brazo") {
    const yb = H - 0.85;
    const brazo = add(new THREE.CylinderGeometry(0.05, 0.06, B, seg(14)).rotateZ(Math.PI / 2), mPoste, B / 2, yb, 0);
    partes.brazo = brazo;
    if (alto) {                                             // tirante
      const dx = B * 0.5, dy = H - 0.12 - yb, L = Math.hypot(dx, dy);
      const t = add(new THREE.CylinderGeometry(0.018, 0.018, L, 8), mPoste, dx / 2, yb + dy / 2, 0);
      t.rotation.z = Math.atan2(dx, dy);       // del poste (arriba) al brazo (a media luz)
    }
    add(new THREE.BoxGeometry(0.06, 0.2, 0.06), mPoste, B - 0.3, yb - 0.12, 0);
    cabezal(B - 0.3, yb - 0.67, 0.06);
    cabezal(0, 2.9, 0.22);                                  // repetidor en el poste
    luces.rojo = [B - 0.3, yb - 0.39, 0.25]; luces.ambar = [B - 0.3, yb - 0.67, 0.25]; luces.verde = [B - 0.3, yb - 0.95, 0.25];
  } else {
    add(new THREE.BoxGeometry(0.08, 0.5, 0.12), mPoste, 0, H - 0.6, 0.1);
    cabezal(0, H - 0.6, 0.27);
    luces.rojo = [0, H - 0.32, 0.46]; luces.ambar = [0, H - 0.6, 0.46]; luces.verde = [0, H - 0.88, 0.46];
  }
  if (op.peatonal) {                                        // cabezal peatonal (dos luces) mirando a -x
    const c = new THREE.Group(); c.position.set(-0.2, 2.4, 0); c.rotation.y = -Math.PI / 2; g.add(c);
    add(V.caja(0.26, 0.56, 0.2, { radio: 0.04, segmentos: alto ? 2 : 1, material: mCaja }).geometry, mCaja, 0, 0, 0, c);
    for (const [k, dy] of [["pRojo", 0.13], ["pVerde", -0.13]]) {
      add(V.caja(0.19, 0.2, 0.03, { radio: 0.02, segmentos: 1, material: mL[k] }).geometry, mL[k], 0, dy, 0.1, c, false);
      haloEn(c, [0, dy, 0.16], k === "pRojo" ? COL.rojo : COL.verde, k);
    }
    add(new THREE.BoxGeometry(0.06, 0.12, 0.08), mPoste, 0, 0, -0.12, c);
  }

  // ---------------------------------------------------------------- api
  const api = { rojo: 0, ambar: 0, verde: 0, peatonRojo: 0, peatonVerde: 0 };
  api.estado = function (e) {
    api.rojo = e === "rojo" ? 1 : 0; api.ambar = e === "ambar" ? 1 : 0; api.verde = e === "verde" ? 1 : 0;
    api.peatonVerde = e === "rojo" ? 1 : 0; api.peatonRojo = e === "rojo" || e === "apagado" ? 0 : 1;
    if (e === "apagado") api.peatonVerde = 0;
    return api;
  };
  api.estado(op.estado || "rojo");
  let ciclo = null;
  api.ciclo = function (o) {
    ciclo = Object.assign({ t0: 0, verde: 6, ambar: 2, rojo: 7, inicio: "verde", peatonal: true, hasta: Infinity }, o || {});
    return api;
  };
  const ORDEN = ["verde", "ambar", "rojo"];
  K.alCuadro((t) => {
    if (ciclo && t >= ciclo.t0 && t < ciclo.hasta) {
      const dur = ciclo.verde + ciclo.ambar + ciclo.rojo, i0 = ORDEN.indexOf(ciclo.inicio) < 0 ? 0 : ORDEN.indexOf(ciclo.inicio);
      const off = ORDEN.slice(0, i0).reduce((s, k) => s + ciclo[k], 0);
      let u = ((t - ciclo.t0 + off) % dur + dur) % dur, e = "verde";
      if (u >= ciclo.verde) e = u < ciclo.verde + ciclo.ambar ? "ambar" : "rojo";
      api.estado(e);
      if (!ciclo.peatonal) { api.peatonRojo = 0; api.peatonVerde = 0; }
    }
    const k = T.brillo * 1.5;
    mL.rojo.emissiveIntensity = clamp(api.rojo, 0, 1.5) * k; mL.ambar.emissiveIntensity = clamp(api.ambar, 0, 1.5) * k;
    mL.verde.emissiveIntensity = clamp(api.verde, 0, 1.5) * k;
    mL.pRojo.emissiveIntensity = clamp(api.peatonRojo, 0, 1.5) * k; mL.pVerde.emissiveIntensity = clamp(api.peatonVerde, 0, 1.5) * k;
    const nivel = { rojo: api.rojo, ambar: api.ambar, verde: api.verde, pRojo: api.peatonRojo, pVerde: api.peatonVerde };
    for (const h of partes.halos) { const n = clamp(nivel[h.clave], 0, 1.5); h.s.material.color.copy(h.c).multiplyScalar(n * 0.42); h.s.visible = n > 0.002; }
  });
  api.medidas = { alto: H + 0.07, vuelo: tipo === "brazo" ? B : 0, luces };
  api.partes = partes;
  api.grupo = g;
  return api;
});
