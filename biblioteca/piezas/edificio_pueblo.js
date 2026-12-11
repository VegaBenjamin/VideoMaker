/* BIBLIOTECA · edificio_pueblo — edificio cívico pequeño de pueblo con letrero de texto: escuela (un piso largo,
 * techo a cuatro aguas, pórtico de entrada y asta con bandera lisa), municipalidad (dos pisos simétricos, cuerpo
 * central con frontón y reloj, balcón y azotea con pretil) y estación de tren (andén con marquesina, vía con
 * durmientes y letreros en el andén).
 * Origen en el suelo, en el centro de la planta del cuerpo principal; la fachada con la puerta mira a +z (en la
 * estación, el andén y la vía quedan detrás, hacia −z); su izquierda es +x. Solo usa V (vm-3d.js); si
 * `vegetacion` está cargada, la estación pone bancos en el andén.
 *
 * const e = VMBiblioteca.crear("edificio_pueblo", {en: V, variante: "escuela", texto: "ESCUELA RURAL"}).api;
 * Parámetros: variante (escuela|municipalidad|estacion) · texto (letrero; null = "ESCUELA", "MUNICIPALIDAD",
 *   "ESTACIÓN") · nombre (estación: texto de los letreros del andén; null = el texto) · ancho, fondo, pisos (null =
 *   de la variante: 26 × 10 × 1 · 18 × 12 × 2 · 20 × 8 × 1) · muros, techo, molduras, letreroFondo, letreroTexto
 *   (colores) · bandera (true en escuela y municipalidad) · reloj (true en municipalidad) · hora (que marca el
 *   reloj, 10.17) · largoVia (m, 60) · luces, puerta (valores al empezar) · semilla.
 * El texto del letrero se dibuja en una textura (letras claras sobre tabla oscura); no pongas nombres reales.
 * api (ANIMABLE con GSAP, función de t): luces (0…1: ventanas ocupadas, interior, faroles y letrero) · puerta (° de
 *   las dos hojas, hacia adentro) · viento (0…1: flamear de la bandera) · letrero(texto) (cambia el texto) ·
 *   medidas {ancho, fondo, alto, frente (z del borde delantero), puerta: {x, ancho, alto, suelo: [x,z], umbral:
 *   [x,y,z]}, acceso {punto: [x,z], ancho}, huella {xMin, xMax, zMin, zMax}, anden (estación): {y, z0, z1, x0, x1},
 *   via (estación): {z, y, x0, x1, carriles: [z1, z2]}} · aMundo([x,z]) · partes {muros, techo, letreros, bandera}.
 */
VMBiblioteca.definir("edificio_pueblo", /*META*/{
  "id": "edificio_pueblo",
  "nombre": "Edificio cívico de pueblo",
  "categoria": "arquitectura",
  "etiquetas": ["escuela", "colegio", "municipalidad", "ayuntamiento", "alcaldia", "estacion", "tren", "anden", "via", "pueblo", "letrero", "reloj", "bandera", "civico"],
  "descripcion": "Escuela, municipalidad o estación de tren de pueblo con letrero de texto parametrizable, ventanas que se encienden, puerta de dos hojas, bandera lisa que flamea, reloj, y andén con marquesina y vía en la estación.",
  "dimensiones": {"ancho": 26, "fondo": 14, "alto": 8, "nota": "escuela 26 × 10 m (1 piso, asta de 8 m); municipalidad 18 × 12 × 11 m; estación 20 × 8 m con andén de 40 × 4 m y vía de 60 m detrás"},
  "apoyo": "suelo, centro de la planta del cuerpo principal; fachada +z",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "variante": {"defecto": "escuela", "tipo": "texto", "opciones": ["escuela", "municipalidad", "estacion"]},
    "texto": {"defecto": null, "tipo": "texto|null"},
    "nombre": {"defecto": null, "tipo": "texto|null"},
    "ancho": {"defecto": null, "tipo": "numero|null"},
    "fondo": {"defecto": null, "tipo": "numero|null"},
    "pisos": {"defecto": null, "tipo": "numero|null"},
    "muros": {"defecto": null, "tipo": "color|null"},
    "techo": {"defecto": null, "tipo": "color|null"},
    "molduras": {"defecto": null, "tipo": "color|null"},
    "letreroFondo": {"defecto": null, "tipo": "color|null"},
    "letreroTexto": {"defecto": null, "tipo": "color|null"},
    "bandera": {"defecto": null, "tipo": "booleano|null"},
    "reloj": {"defecto": null, "tipo": "booleano|null"},
    "hora": {"defecto": 10.17, "tipo": "numero"},
    "largoVia": {"defecto": 60, "tipo": "numero"},
    "luces": {"defecto": 0, "tipo": "numero 0-1"},
    "puerta": {"defecto": 0, "tipo": "numero (grados)"},
    "viento": {"defecto": 0.5, "tipo": "numero 0-1"},
    "semilla": {"defecto": 1, "tipo": "numero"}
  },
  "variantes": ["escuela", "municipalidad", "estacion"],
  "presets": {
    "escuela_rural": {"variante": "escuela", "ancho": 18, "texto": "ESCUELA RURAL"},
    "ayuntamiento": {"variante": "municipalidad", "texto": "AYUNTAMIENTO"},
    "apeadero": {"variante": "estacion", "ancho": 12, "largoVia": 50},
    "noche": {"luces": 1}
  },
  "animaciones": ["luces", "puerta", "viento", "letrero"],
  "muestras": [
    {"titulo": "escuela", "opciones": {"variante": "escuela"}, "vista": {"az": 25, "el": 9}},
    {"titulo": "municipalidad", "opciones": {"variante": "municipalidad"}, "vista": {"az": -20, "el": 8}},
    {"titulo": "estación · andén", "opciones": {"variante": "estacion", "nombre": "VALLE ALTO"}, "vista": {"az": 150, "el": 12}},
    {"titulo": "estación · calle", "opciones": {"variante": "estacion"}, "vista": {"az": 30, "el": 10}},
    {"titulo": "municipalidad · noche · puerta", "opciones": {"variante": "municipalidad", "luces": 1, "puerta": 70}, "vista": {"az": 6, "el": 4}},
    {"titulo": "escuela rural · luces", "opciones": {"preset": "escuela_rural", "luces": 0.8}, "vista": {"az": -35, "el": 10}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, T = K.tema, G = K.G;
  const clamp = K.clamp, mz = K.mezcla, sem = op.semilla | 0, h = (n, s) => K.hash(n, sem * 9173 + (s || 0));
  const g = new THREE.Group(); g.name = "edificio_pueblo";
  const VAR = op.variante || "escuela";
  const DEF = { escuela: [26, 10, 1], municipalidad: [18, 12, 2], estacion: [20, 8, 1] }[VAR] || [26, 10, 1];
  const A = op.ancho || DEF[0], F = op.fondo || DEF[1], pisos = op.pisos || DEF[2];
  const hp = VAR === "municipalidad" ? 3.6 : 3.4, y0 = 0.45, Hw = y0 + pisos * hp + (VAR === "municipalidad" ? 0.4 : 0.2);
  const texto = op.texto || { escuela: "ESCUELA", municipalidad: "MUNICIPALIDAD", estacion: "ESTACIÓN" }[VAR];

  // ---------------------------------------------------------------- kit geométrico local
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function Acum(tile) {
    const P = [], N = [], UV = [], tl = tile || 1, e1 = V3(0, 0, 0), e2 = V3(0, 0, 0), n = V3(0, 0, 0);
    const uvA = (p, q) => { const ax = Math.abs(q.x), ay = Math.abs(q.y), az = Math.abs(q.z);
      if (ay >= ax && ay >= az) return [p.x / tl, -p.z / tl];
      if (ax >= az) return [(q.x > 0 ? -p.z : p.z) / tl, p.y / tl];
      return [(q.z > 0 ? p.x : -p.x) / tl, p.y / tl]; };
    const Q = {
      tri(a, b, c, nd, uvs) {
        e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2);
        if (n.lengthSq() < 1e-14) return Q;
        let u = uvs;
        if (nd && n.dot(nd) < 0) { const t = b; b = c; c = t; n.negate(); if (u) u = [u[0], u[2], u[1]]; }
        n.normalize();
        [a, b, c].forEach((p, i) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); const q = u ? u[i] : uvA(p, n); UV.push(q[0], q[1]); });
        return Q;
      },
      quad(a, b, c, d, nd, uvs) { Q.tri(a, b, c, nd, uvs && [uvs[0], uvs[1], uvs[2]]); Q.tri(a, c, d, nd, uvs && [uvs[0], uvs[2], uvs[3]]); return Q; },
      vacio: () => !P.length,
      geo() { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); q.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); q.computeBoundingSphere(); return q; },
    };
    return Q;
  }
  function caja(Q, x0, x1, ya, yb, z0, z1, m) {
    const c = [[x0, ya, z0], [x1, ya, z0], [x1, yb, z0], [x0, yb, z0], [x0, ya, z1], [x1, ya, z1], [x1, yb, z1], [x0, yb, z1]].map((p) => { const v = V3(p[0], p[1], p[2]); return m ? v.applyMatrix4(m) : v; });
    const cen = V3((x0 + x1) / 2, (ya + yb) / 2, (z0 + z1) / 2); if (m) cen.applyMatrix4(m);
    const f = (a, b, cc, d) => { const n = V3(0, 0, 0).add(c[a]).add(c[b]).add(c[cc]).add(c[d]).multiplyScalar(0.25).sub(cen); Q.quad(c[a], c[b], c[cc], c[d], n); };
    f(0, 1, 2, 3); f(4, 5, 6, 7); f(0, 4, 7, 3); f(1, 5, 6, 2); f(3, 2, 6, 7); f(0, 1, 5, 4);
  }

  // ---------------------------------------------------------------- texturas y materiales
  const cache = T.__cache, tex = (k, f) => cache.get(k) || cache.set(k, f()).get(k);
  const txEncalado = tex("pueblo:encalado", () => V.textura(256, 256, (c, w, hh) => {
    const r = K.aleatorio(21); c.fillStyle = "rgb(236,236,236)"; c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * hh, rr = 10 + r() * 50, v = 205 + r() * 50;
      const gr = c.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${v},${v},${v},0.35)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = gr; c.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
    for (let i = 0; i < 2500; i++) { const v = 200 + r() * 55; c.fillStyle = `rgba(${v},${v},${v},0.6)`; c.fillRect(r() * w, r() * hh, 1, 1); }
  }, { repetir: [1, 1] }));
  const txTeja = tex("pueblo:teja", () => V.textura(256, 256, (c, w, hh) => {
    const r = K.aleatorio(5), n = 5, cw = w / n, filas = 3, fh = hh / filas;
    for (let j = 0; j < filas; j++) for (let i = 0; i < n; i++) {
      const x = i * cw, y = j * fh, v = 0.85 + r() * 0.3;
      const gr = c.createLinearGradient(x, 0, x + cw, 0);
      gr.addColorStop(0, `rgb(${110 * v | 0},${110 * v | 0},${110 * v | 0})`); gr.addColorStop(0.5, `rgb(${235 * v | 0},${235 * v | 0},${235 * v | 0})`); gr.addColorStop(1, `rgb(${110 * v | 0},${110 * v | 0},${110 * v | 0})`);
      c.fillStyle = gr; c.fillRect(x, y, cw, fh);
      const g2 = c.createLinearGradient(0, y, 0, y + fh); g2.addColorStop(0, "rgba(0,0,0,0.35)"); g2.addColorStop(0.25, "rgba(0,0,0,0)"); g2.addColorStop(1, "rgba(0,0,0,0.05)");
      c.fillStyle = g2; c.fillRect(x, y, cw, fh);
    }
  }, { repetir: [1, 1] }));
  const txBaldosa = tex("pueblo:baldosa", () => V.textura(512, 512, (c, w, hh) => {
    const r = K.aleatorio(777), n = 4, s = w / n;
    c.fillStyle = "rgb(178,178,178)"; c.fillRect(0, 0, w, hh);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = 218 + r() * 22; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
      for (let i = 0; i < 60; i++) { const q = v - 12 - r() * 18; c.fillStyle = `rgb(${q},${q},${q})`; c.fillRect(x * s + 4 + r() * (s - 10), y * s + 4 + r() * (s - 10), 2, 2); }
    }
  }, { repetir: [1, 1] }));
  const txGrano = tex("pueblo:maicillo", () => V.textura(512, 512, (c, w, hh) => {
    const r = K.aleatorio(919); c.fillStyle = "rgb(220,220,220)"; c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 16000; i++) { const v = 160 + r() * 95; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(r() * w, r() * hh, 1 + r() * 2, 1 + r() * 2); }
  }, { repetir: [1, 1] }));
  const muroL = T.paleta.muro || ["#efe6d6", "#e5d2b0", "#f3f2ee", "#c8d4bf"], techoL = T.paleta.techo || ["#b4553e", "#4a4f58"];
  const cMuro = op.muros ? K.color(op.muros, "muro") : K.color(muroL[{ escuela: 1, municipalidad: 0, estacion: 6 }[VAR] % muroL.length]);
  const cMold = op.molduras ? K.color(op.molduras) : mz("claro", "neutro", 0.08);
  const cTecho = op.techo ? K.color(op.techo, "techo") : K.color(techoL[{ escuela: 0, municipalidad: 1, estacion: 3 }[VAR] % techoL.length]);
  const M = {
    muro: K.mat("mate", cMuro, { map: txEncalado, roughness: 0.85 }),
    mold: K.mat("mate", cMold, { roughness: 0.7 }),
    zoc: K.mat("mate", mz("neutro", "oscuro", 0.25), { roughness: 0.85 }),
    techo: K.mat("mate", cTecho, { map: txTeja, roughness: 0.75 }),
    plano: K.mat("mate", mz("neutro", "oscuro", 0.45), { roughness: 0.9 }),
    marco: K.mat("pintura", mz("claro", "neutro", 0.12), { roughness: 0.5, clearcoat: 0.2 }),
    puerta: K.mat("madera", K.color((T.paleta.madera || ["#7d5638"])[0]).multiplyScalar(0.75)),
    hierro: K.mat("metal", mz("oscuro", "neutro", 0.15), { roughness: 0.45, metalness: 0.7 }),
    acera: K.mat("mate", mz("claro", "neutro", 0.5), { map: txBaldosa, roughness: 0.85 }),
    grava: K.mat("mate", mz("neutro", "oscuro", 0.35), { map: txGrano, roughness: 0.95 }),
    madera: K.mat("madera", K.color((T.paleta.madera || ["#9a6a44"])[1 % (T.paleta.madera || [1]).length]).multiplyScalar(0.7)),
    riel: K.mat("metal", mz("metal", "oscuro", 0.35), { roughness: 0.35, metalness: 1 }),
    borde: K.mat("pintura", mz("acento", "claro", 0.2), { roughness: 0.6 }),
  };
  const cLuz = mz("faro", "acento", 0.3);
  const mEnc = K.mat("vidrio", "vidrio", { emissive: cLuz, emissiveIntensity: 0, unico: true, roughness: 0.14 });
  const mApa = K.mat("vidrio", "vidrio", { roughness: 0.14 });
  const mInterior = K.mat("mate", mz("claro", "acento", 0.2).multiplyScalar(0.65), { side: THREE.BackSide, emissive: cLuz, emissiveIntensity: 0, unico: true });
  const mFarol = K.mat("plastico", "#ffffff", { emissive: cLuz, emissiveIntensity: 0, unico: true });
  const acs = {}, ac = (k, tile) => acs[k] || (acs[k] = Acum(tile || 3));
  const extras = [], extra = (geo, m, s) => { extras.push([geo, m, s !== false]); return geo; };

  // ---------------------------------------------------------------- letrero (textura de texto)
  const cFondoL = op.letreroFondo ? K.color(op.letreroFondo) : mz("oscuro", "primario", 0.18);
  const cTextoL = op.letreroTexto ? K.color(op.letreroTexto) : mz("claro", "acento", 0.15);
  const css = (c) => `rgb(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)})`;
  const letreros = [];
  function texturaTexto(t, prop) {
    const w = 1024, hh = Math.max(64, Math.round(1024 / prop));
    const tx = V.textura(w, hh, (c, W2, H2) => {
      c.fillStyle = css(cFondoL); c.fillRect(0, 0, W2, H2);
      c.strokeStyle = css(cTextoL); c.globalAlpha = 0.55; c.lineWidth = Math.max(3, H2 * 0.04); c.strokeRect(H2 * 0.08, H2 * 0.08, W2 - H2 * 0.16, H2 - H2 * 0.16); c.globalAlpha = 1;
      let fs = H2 * 0.56; c.font = `700 ${fs}px Figtree, "Segoe UI", Arial, sans-serif`;
      const m2 = c.measureText(t.texto); if (m2.width > W2 * 0.86) { fs *= W2 * 0.86 / m2.width; c.font = `700 ${fs}px Figtree, "Segoe UI", Arial, sans-serif`; }
      c.fillStyle = css(cTextoL); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(t.texto, W2 / 2, H2 * 0.54);
    });
    return tx;
  }
  // tabla con texto: ancho × alto, centrada en (x, y, z), girada `giro` (rad); a dos caras si `dos`
  function letrero(txt, ancho, alto, x, y, z, giro, dos) {
    const t = { texto: txt }, tx = texturaTexto(t, ancho / alto);
    const mL = K.mat("pintura", "#ffffff", { map: tx, emissive: "#ffffff", emissiveMap: tx, emissiveIntensity: 0, roughness: 0.5, unico: true });
    const gr = new THREE.Group(); gr.position.set(x, y, z); gr.rotation.y = giro || 0; g.add(gr);
    const tabla = K.malla(new THREE.BoxGeometry(ancho + 0.12, alto + 0.12, 0.08), M.marco); gr.add(tabla);
    for (const s of dos ? [1, -1] : [1]) { const p = K.malla(new THREE.PlaneGeometry(ancho, alto), mL, false); p.position.z = s * 0.042; p.rotation.y = s > 0 ? 0 : Math.PI; gr.add(p); }
    letreros.push({ t, tx, mL, gr });
    return gr;
  }

  // ---------------------------------------------------------------- cuerpo: muro frontal con puerta, resto en cajas
  const e = 0.3, dw = VAR === "municipalidad" ? 2.0 : 1.8, dh = VAR === "municipalidad" ? 3.0 : 2.5;
  const cw = 6.4, cd = VAR === "municipalidad" ? 0.6 : 0, zP = F / 2 + cd;     // cara donde está la puerta
  let api_anden = null, api_via = null;
  const mu = ac("muro", 3), zo = ac("zoc", 2), mo = ac("mold", 1), ma = ac("marco", 1);
  const s = new THREE.Shape(); s.moveTo(-A / 2, 0); s.lineTo(A / 2, 0); s.lineTo(A / 2, Hw); s.lineTo(-A / 2, Hw); s.closePath();
  s.holes.push(new THREE.Path([[-dw / 2, y0], [dw / 2, y0], [dw / 2, y0 + dh], [-dw / 2, y0 + dh]].map((p) => new THREE.Vector2(p[0], p[1]))));
  const gf = new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false }); { const uv = gf.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3); }
  gf.translate(0, 0, F / 2 - e); extra(gf, M.muro);
  caja(mu, -A / 2, A / 2, 0, Hw, -F / 2, -F / 2 + e); caja(mu, -A / 2, -A / 2 + e, 0, Hw, -F / 2 + e, F / 2 - e); caja(mu, A / 2 - e, A / 2, 0, Hw, -F / 2 + e, F / 2 - e);
  caja(mu, -A / 2 + e, A / 2 - e, Hw - 0.25, Hw, -F / 2 + e, F / 2 - e);
  const interior = K.malla(new THREE.BoxGeometry(A - 2 * e - 0.02, Math.min(hp, Hw - y0) - 0.05, F - 2 * e - 0.02).translate(0, y0 + Math.min(hp, Hw - y0) / 2, 0), mInterior, false); g.add(interior);
  // zócalo, cornisa e impostas
  caja(zo, -A / 2 - 0.05, -dw / 2 - 0.25, 0, y0 + 0.3, F / 2 - 0.02, F / 2 + 0.05); caja(zo, dw / 2 + 0.25, A / 2 + 0.05, 0, y0 + 0.3, F / 2 - 0.02, F / 2 + 0.05);
  caja(zo, -A / 2 - 0.05, A / 2 + 0.05, 0, y0 + 0.3, -F / 2 - 0.05, -F / 2 + 0.02); caja(zo, -A / 2 - 0.05, -A / 2 + 0.02, 0, y0 + 0.3, -F / 2, F / 2); caja(zo, A / 2 - 0.02, A / 2 + 0.05, 0, y0 + 0.3, -F / 2, F / 2);
  const cornisa = (y, d, hh) => { caja(mo, -A / 2 - d, A / 2 + d, y, y + hh, F / 2 - 0.02, F / 2 + d); caja(mo, -A / 2 - d, A / 2 + d, y, y + hh, -F / 2 - d, -F / 2 + 0.02); caja(mo, -A / 2 - d, -A / 2 + 0.02, y, y + hh, -F / 2, F / 2); caja(mo, A / 2 - 0.02, A / 2 + d, y, y + hh, -F / 2, F / 2); };
  cornisa(Hw - 0.3, 0.14, 0.3);
  for (let p = 1; p < pisos; p++) cornisa(y0 + p * hp - 0.1, 0.06, 0.16);
  // escalones de entrada
  const es = ac("acera", 2);
  caja(es, -dw / 2 - 0.9, dw / 2 + 0.9, 0, y0 / 3, zP, zP + 1.08); caja(es, -dw / 2 - 0.9, dw / 2 + 0.9, 0, 2 * y0 / 3, zP, zP + 0.72); caja(es, -dw / 2 - 0.9, dw / 2 + 0.9, 0, y0, zP, zP + 0.36);
  // puerta de dos hojas y marco
  caja(ma, -dw / 2 - 0.16, -dw / 2, y0 - 0.02, y0 + dh + 0.16, zP - 0.05, zP + 0.08); caja(ma, dw / 2, dw / 2 + 0.16, y0 - 0.02, y0 + dh + 0.16, zP - 0.05, zP + 0.08);
  caja(ma, -dw / 2 - 0.16, dw / 2 + 0.16, y0 + dh, y0 + dh + 0.16, zP - 0.05, zP + 0.08);
  const pivs = {};
  for (const sg of [1, -1]) {
    const piv = new THREE.Group(); piv.position.set(sg * dw / 2, y0, F / 2 - e * 0.5); g.add(piv);
    const ho = Acum(1), w2 = dw / 2;
    caja(ho, sg > 0 ? -w2 : 0, sg > 0 ? 0 : w2, 0, dh, -0.035, 0.035);
    caja(ho, sg > 0 ? -w2 + 0.1 : 0.1, sg > 0 ? -0.1 : w2 - 0.1, dh * 0.5, dh - 0.12, 0.03, 0.05);
    piv.add(K.malla(ho.geo(), M.puerta));
    const vid = K.malla(new THREE.PlaneGeometry(w2 - 0.3, dh * 0.38).translate(sg > 0 ? -w2 / 2 : w2 / 2, dh * 0.72, 0.052), mApa, false); piv.add(vid);
    pivs[sg > 0 ? "I" : "D"] = piv;
  }
  const faroles = [];
  for (const sg of [1, -1]) { const f = K.malla(new THREE.BoxGeometry(0.2, 0.32, 0.2).translate(sg * (dw / 2 + 0.6), y0 + dh + 0.1, zP + 0.2), mFarol); g.add(f); faroles.push(f); caja(ac("hierro", 1), sg * (dw / 2 + 0.6) - 0.03, sg * (dw / 2 + 0.6) + 0.03, y0 + dh - 0.1, y0 + dh - 0.05, zP, zP + 0.2); }

  // ---------------------------------------------------------------- ventanas (marcos en relieve y vidrio)
  const vEnc = [], vApa = [];
  const wv = VAR === "escuela" ? 1.5 : 1.2, hvv = VAR === "escuela" ? 1.9 : 2.0;
  function ventana(cara, u, yb, k) {
    // cara: "+z" | "-z" | "+x" | "-x"; u: posición a lo largo de la cara (x o z)
    const sg = cara[0] === "+" ? 1 : -1, ejeZ = cara[1] === "z";
    const m = new THREE.Matrix4();
    if (ejeZ) m.makeRotationY(sg > 0 ? 0 : Math.PI).setPosition(ejeZ ? u : 0, 0, sg * F / 2);
    else m.makeRotationY(sg > 0 ? Math.PI / 2 : -Math.PI / 2).setPosition(sg * A / 2, 0, u);
    const ux = ejeZ ? (sg > 0 ? 0 : 0) : 0;
    caja(ma, ux - wv / 2 - 0.1, ux + wv / 2 + 0.1, yb - 0.08, yb, -0.02, 0.12, m);              // alféizar
    caja(ma, ux - wv / 2 - 0.1, ux - wv / 2, yb, yb + hvv, -0.02, 0.07, m); caja(ma, ux + wv / 2, ux + wv / 2 + 0.1, yb, yb + hvv, -0.02, 0.07, m);
    caja(ma, ux - wv / 2 - 0.1, ux + wv / 2 + 0.1, yb + hvv, yb + hvv + 0.1, -0.02, 0.07, m);
    caja(ma, ux - 0.025, ux + 0.025, yb, yb + hvv, -0.02, 0.05, m); caja(ma, ux - wv / 2, ux + wv / 2, yb + hvv * 0.62, yb + hvv * 0.62 + 0.05, -0.02, 0.05, m);
    const gl = new THREE.PlaneGeometry(wv, hvv).translate(0, yb + hvv / 2, 0.012).applyMatrix4(m);
    (h(k, 1) < 0.65 ? vEnc : vApa).push(gl);
  }
  let kv = 0;
  for (let p = 0; p < pisos; p++) {
    const yb = y0 + p * hp + (VAR === "escuela" ? 0.85 : 1.0);
    const paso = VAR === "escuela" ? 2.6 : 2.4, n = Math.floor((A - 2) / paso);
    for (let i = 0; i < n; i++) {
      const u = -((n - 1) * paso) / 2 + i * paso;
      if (Math.abs(u) < dw / 2 + 1.0 && p === 0) continue;
      if (!(VAR === "municipalidad" && Math.abs(u) < cw / 2 + wv / 2 + 0.1)) ventana("+z", u, yb, kv++);
      if (VAR !== "estacion" || p > 0) ventana("-z", u, yb, kv++);
    }
    const nl = Math.floor((F - 2) / paso);
    for (let i = 0; i < nl; i++) { const u = -((nl - 1) * paso) / 2 + i * paso; ventana("+x", u, yb, kv++); ventana("-x", u, yb, kv++); }
  }

  // ---------------------------------------------------------------- techo y extras por variante
  let alto = Hw, zFrente = F / 2 + 1.1, xMin = -A / 2 - 0.6, xMax = A / 2 + 0.6, zMin = -F / 2 - 0.6;
  const te = Acum(1);
  function cuatroAguas(x0, x1, z0, z1, yA, pend, vuelo) {
    const ax = (x1 - x0) / 2 + vuelo, az = (z1 - z0) / 2 + vuelo, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const hR = Math.min(ax, az) * Math.tan(pend), yE = yA - vuelo * Math.tan(pend), yR = yE + hR;
    const rx = Math.max(0, ax - az), rz = Math.max(0, az - ax);
    const E = [[cx - ax, cz - az], [cx + ax, cz - az], [cx + ax, cz + az], [cx - ax, cz + az]].map((p) => V3(p[0], yE, p[1]));
    const R0 = V3(cx - rx, yR, cz - rz), R1 = V3(cx + rx, yR, cz + rz);
    const lado = (a, b, r1, r2) => { const nd = V3(0, 0, 0).add(a).add(b).multiplyScalar(0.5).sub(V3(cx, yE - 3, cz));
      if (r1.distanceTo(r2) < 1e-4) te.tri(a, b, r1, nd); else te.quad(a, b, r2, r1, nd); };
    lado(E[3], E[2], rx > 0 ? R0 : R0, rx > 0 ? R1 : R0);       // frente (+z)
    lado(E[1], E[0], rx > 0 ? R1 : R1, rx > 0 ? R0 : R1);       // fondo
    lado(E[2], E[1], R1, R1); lado(E[0], E[3], R0, R0);
    if (rz > 0) { /* cumbrera en z: los lados largos son ±x */ }
    const fa = Acum(1); for (let i = 0; i < 4; i++) { const a = E[i], b = E[(i + 1) % 4]; fa.quad(a, b, b.clone().setY(yE - 0.22), a.clone().setY(yE - 0.22), V3(0, 0, 0).add(a).add(b).multiplyScalar(0.5).sub(V3(cx, yE, cz))); }
    fa.quad(E[0].clone().setY(yE - 0.22), E[1].clone().setY(yE - 0.22), E[2].clone().setY(yE - 0.22), E[3].clone().setY(yE - 0.22), V3(0, -1, 0));
    extra(fa.geo(), M.marco);
    return yR;
  }
  function dosAguas(x0, x1, z0, z1, yA, pend, vuelo, vueloZ) {     // cumbrera en x
    const az = (z1 - z0) / 2 + vuelo, cz = (z0 + z1) / 2, yE = yA - vuelo * Math.tan(pend), yR = yE + az * Math.tan(pend);
    const xa = x0 - vueloZ, xb = x1 + vueloZ, Lf = Math.hypot(az, az * Math.tan(pend));
    for (const sg of [1, -1]) {
      const a = V3(xa, yE, cz + sg * az), b = V3(xb, yE, cz + sg * az), c = V3(xb, yR, cz), d = V3(xa, yR, cz);
      te.quad(a, b, c, d, V3(0, 1, sg), [[0, 0], [(xb - xa) / 1.2, 0], [(xb - xa) / 1.2, Lf / 1.2], [0, Lf / 1.2]]);
      const fa = Acum(1); fa.quad(a.clone().setY(yE - 0.18), b.clone().setY(yE - 0.18), c.clone().setY(yR - 0.18), d.clone().setY(yR - 0.18), V3(0, -1, 0));
      fa.quad(a, b, b.clone().setY(yE - 0.18), a.clone().setY(yE - 0.18), V3(0, 0, sg)); extra(fa.geo(), M.marco);
    }
    // hastiales
    for (const sx of [1, -1]) { const x = sx > 0 ? x1 : x0; const tri = Acum(3); tri.tri(V3(x, yA, cz - (z1 - z0) / 2), V3(x, yA, cz + (z1 - z0) / 2), V3(x, yR - 0.15, cz), V3(sx, 0, 0)); extra(tri.geo(), M.muro); }
    return yR;
  }
  const bandera = { malla: null };
  if (VAR === "escuela") {
    // pórtico de entrada con frontón
    const pw = 4.2, pd = 1.8, yP = y0 + dh + 0.7;
    for (const sg of [1, -1]) caja(mo, sg * pw / 2 - 0.2, sg * pw / 2 + 0.2, y0, yP, F / 2 + pd - 0.4, F / 2 + pd);
    caja(mo, -pw / 2 - 0.25, pw / 2 + 0.25, yP, yP + 0.35, F / 2, F / 2 + pd + 0.1);
    const fr = Acum(1), hF = 1.0;
    fr.tri(V3(-pw / 2 - 0.25, yP + 0.35, F / 2 + pd + 0.1), V3(pw / 2 + 0.25, yP + 0.35, F / 2 + pd + 0.1), V3(0, yP + 0.35 + hF, F / 2 + pd + 0.1), V3(0, 0, 1));
    for (const sg of [1, -1]) { const a = V3(sg * (pw / 2 + 0.35), yP + 0.3, F / 2 + pd + 0.2), b = V3(0, yP + 0.42 + hF, F / 2 + pd + 0.2), c = V3(0, yP + 0.42 + hF, F / 2), d = V3(sg * (pw / 2 + 0.35), yP + 0.3, F / 2);
      te.quad(a, b, c, d, V3(sg * 0.5, 1, 0), [[0, 0], [1.9, 0], [1.9, 1.5], [0, 1.5]]); }
    extra(fr.geo(), M.mold);
    letrero(texto, Math.min(pw + 1.2, 0.42 * texto.length + 0.8), 0.62, 0, yP - 0.38, F / 2 + pd + 0.12, 0);
    alto = cuatroAguas(-A / 2, A / 2, -F / 2, F / 2, Hw, 24 * G, 0.6);
    zFrente = F / 2 + pd + 0.1;
  } else if (VAR === "municipalidad") {
    // cuerpo central saliente con frontón y reloj; pretil en la azotea; balcón
    caja(mu, -cw / 2, -dw / 2 - 0.16, 0, Hw, F / 2 - 0.1, zP); caja(mu, dw / 2 + 0.16, cw / 2, 0, Hw, F / 2 - 0.1, zP); caja(mu, -dw / 2 - 0.16, dw / 2 + 0.16, y0 + dh + 0.16, Hw, F / 2 - 0.1, zP);
    for (const sg of [1, -1]) caja(mu, sg > 0 ? dw / 2 : -dw / 2 - 0.16, sg > 0 ? dw / 2 + 0.16 : -dw / 2, 0, y0 + dh + 0.16, F / 2 - 0.1, zP);
    for (const sg of [1, -1]) caja(mo, sg * cw / 2 - 0.35 * (sg > 0 ? 1 : 0), sg * cw / 2 + 0.35 * (sg > 0 ? 0 : 1), y0, Hw, F / 2 + cd - 0.05, F / 2 + cd + 0.12);
    // el cuerpo central tapa el muro: rehacer el vano de la puerta con un marco profundo (umbral hacia el interior)
    caja(mo, -A / 2 - 0.15, A / 2 + 0.15, Hw, Hw + 0.9, F / 2 - 0.15, F / 2 + 0.05); caja(mo, -A / 2 - 0.15, A / 2 + 0.15, Hw, Hw + 0.9, -F / 2 - 0.05, -F / 2 + 0.15);
    caja(mo, -A / 2 - 0.15, -A / 2 + 0.15, Hw, Hw + 0.9, -F / 2, F / 2); caja(mo, A / 2 - 0.15, A / 2 + 0.15, Hw, Hw + 0.9, -F / 2, F / 2);
    const az = Acum(2); az.quad(V3(-A / 2 + 0.15, Hw + 0.05, -F / 2 + 0.15), V3(A / 2 - 0.15, Hw + 0.05, -F / 2 + 0.15), V3(A / 2 - 0.15, Hw + 0.05, F / 2 - 0.15), V3(-A / 2 + 0.15, Hw + 0.05, F / 2 - 0.15), V3(0, 1, 0)); extra(az.geo(), M.plano);
    const fr = Acum(1), hF = 2.2, yF = Hw + 0.9;
    caja(mo, -cw / 2 - 0.2, cw / 2 + 0.2, Hw, yF, F / 2 - 0.1, F / 2 + cd + 0.15);
    fr.tri(V3(-cw / 2 - 0.2, yF, F / 2 + cd + 0.05), V3(cw / 2 + 0.2, yF, F / 2 + cd + 0.05), V3(0, yF + hF, F / 2 + cd + 0.05), V3(0, 0, 1));
    fr.tri(V3(-cw / 2 - 0.2, yF, F / 2 - 0.1), V3(cw / 2 + 0.2, yF, F / 2 - 0.1), V3(0, yF + hF, F / 2 - 0.1), V3(0, 0, -1));
    for (const sg of [1, -1]) { const L2 = Math.hypot(cw / 2 + 0.35, hF), ang = Math.atan2(hF, cw / 2 + 0.35);
      const Mm = new THREE.Matrix4().makeTranslation(sg * (cw / 4 + 0.1), yF + hF / 2, F / 2 + cd / 2).multiply(new THREE.Matrix4().makeRotationZ(-sg * ang));
      caja(mo, -L2 / 2, L2 / 2, -0.02, 0.22, -cd / 2 - 0.2, cd / 2 + 0.25, Mm);
      fr.quad(V3(sg * (cw / 2 + 0.2), yF, F / 2 - 0.1), V3(sg * (cw / 2 + 0.2), yF, F / 2 + cd + 0.05), V3(0, yF + hF, F / 2 + cd + 0.05), V3(0, yF + hF, F / 2 - 0.1), V3(sg, 0.5, 0)); }
    extra(fr.geo(), M.mold);
    if (op.reloj !== false) {
      const yR = yF + hF * 0.42, zR = F / 2 + cd + 0.08;
      extra(new THREE.CylinderGeometry(0.62, 0.62, 0.08, K.segmentos(36)).rotateX(Math.PI / 2).translate(0, yR, zR), M.hierro);
      extra(new THREE.CircleGeometry(0.55, K.segmentos(36)).translate(0, yR, zR + 0.045), K.mat("mate", "claro", { roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), false);
      const mr = Acum(1), hora = op.hora === undefined ? 10.17 : op.hora;
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, m = new THREE.Matrix4().makeRotationZ(-a).setPosition(0, yR, zR + 0.05); caja(mr, -0.02, 0.02, 0.42, 0.5, 0, 0.012, m); }
      const ah = ((hora % 12) / 12) * Math.PI * 2, am = ((hora % 1) * 60 / 60) * Math.PI * 2;
      caja(mr, -0.03, 0.03, -0.05, 0.3, 0, 0.015, new THREE.Matrix4().makeRotationZ(-ah).setPosition(0, yR, zR + 0.06));
      caja(mr, -0.02, 0.02, -0.06, 0.45, 0, 0.015, new THREE.Matrix4().makeRotationZ(-am).setPosition(0, yR, zR + 0.075));
      extra(mr.geo(), M.hierro, false);
    }
    // balcón del segundo piso sobre la puerta
    if (pisos > 1) {
      const yb = y0 + hp - 0.05, bw = 3.4, bd = 1.1, zb = F / 2 + cd;
      caja(mo, -bw / 2, bw / 2, yb - 0.18, yb, zb, zb + bd);
      const hi = ac("hierro", 1);
      caja(hi, -bw / 2, bw / 2, yb + 0.95, yb + 1.0, zb + bd - 0.06, zb + bd - 0.02); for (const sg of [1, -1]) caja(hi, sg * bw / 2 - 0.03, sg * bw / 2 + 0.03 * (sg > 0 ? 0 : 1) - (sg > 0 ? 0 : 0), yb + 0.95, yb + 1.0, zb, zb + bd);
      for (let x = -bw / 2 + 0.12; x <= bw / 2 - 0.1; x += 0.14) caja(hi, x - 0.012, x + 0.012, yb, yb + 0.96, zb + bd - 0.05, zb + bd - 0.03);
      for (let z = zb + 0.12; z < zb + bd - 0.06; z += 0.14) for (const sg of [1, -1]) caja(hi, sg * bw / 2 - 0.012, sg * bw / 2 + 0.012, yb, yb + 0.96, z - 0.012, z + 0.012);
      // ventana-puerta del balcón
      const m = new THREE.Matrix4().setPosition(0, 0, zb);
      caja(ma, -0.8, -0.7, yb, yb + 2.4, -0.02, 0.07, m); caja(ma, 0.7, 0.8, yb, yb + 2.4, -0.02, 0.07, m); caja(ma, -0.8, 0.8, yb + 2.4, yb + 2.5, -0.02, 0.07, m);
      vEnc.push(new THREE.PlaneGeometry(1.4, 2.4).translate(0, yb + 1.2, zb + 0.012));
    }
    letrero(texto, Math.min(cw - 0.6, 0.36 * texto.length + 0.6), 0.55, 0, y0 + dh + 0.5, F / 2 + cd + 0.07, 0);
    alto = yF + hF + 0.2; zFrente = F / 2 + Math.max(cd + 1.1, 1.1);
  } else if (VAR === "estacion") {
    alto = dosAguas(-A / 2, A / 2, -F / 2, F / 2, Hw, 30 * G, 0.5, 0.5);
    letrero(texto, Math.min(A * 0.5, 0.5 * texto.length + 0.8), 0.7, 0, y0 + dh + 0.6, F / 2 + 0.05, 0);
    // andén con marquesina detrás (−z) y vía
    const LA = Math.max(40, A + 16), WA = 4, yA = 0.75, z1 = -F / 2, z0 = z1 - WA;
    const an = ac("acera", 2); caja(an, -LA / 2, LA / 2, 0, yA, z0, z1);
    caja(ac("borde", 1), -LA / 2, LA / 2, yA, yA + 0.005, z0 + 0.05, z0 + 0.45);
    const nP = Math.floor(A / 4.5) + 1, xP0 = -((nP - 1) * 4.5) / 2;
    const hi = ac("hierro", 1), yM = yA + 3.4;
    for (let i = 0; i < nP; i++) { const x = xP0 + i * 4.5; extra(new THREE.CylinderGeometry(0.08, 0.1, yM - yA, 10).translate(x, (yA + yM) / 2, z0 + 1.0), M.hierro); caja(hi, x - 0.05, x + 0.05, yM - 0.6, yM - 0.5, z0 + 1.0, z1); }
    const mq = Acum(1), xa = xP0 - 1.5, xb = -xP0 + 1.5, a1 = V3(xa, yM + 0.05, z0 + 0.2), b1 = V3(xb, yM + 0.05, z0 + 0.2), b2 = V3(xb, yM + 0.6, z1), a2 = V3(xa, yM + 0.6, z1);
    te.quad(a1, b1, b2, a2, V3(0, 1, -0.2), [[0, 0], [(xb - xa) / 1.2, 0], [(xb - xa) / 1.2, 3.8 / 1.2], [0, 3.8 / 1.2]]);
    mq.quad(a1.clone().setY(a1.y - 0.12), b1.clone().setY(b1.y - 0.12), b2.clone().setY(b2.y - 0.12), a2.clone().setY(a2.y - 0.12), V3(0, -1, 0));
    mq.quad(a1, b1, b1.clone().setY(b1.y - 0.12), a1.clone().setY(a1.y - 0.12), V3(0, 0, -1)); extra(mq.geo(), M.marco);
    const nom = op.nombre || texto;
    for (const sg of [1, -1]) {
      const x = sg * (LA / 2 - 3);
      for (const dx of [-1.1, 1.1]) extra(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8).translate(x + dx, yA + 1.3, z0 + 1.6), M.hierro);
      letrero(nom, 2.4, 0.6, x, yA + 2.35, z0 + 1.6, Math.PI, true);
    }
    // vía: balasto, durmientes (instanciados) y rieles
    const LV = Math.max(op.largoVia || 60, LA + 10), zV = z0 - 2.2, tr = 1.435;
    const bal = Acum(2), bw0 = 1.9, bw1 = 1.4, hb = 0.35;
    const q0 = [V3(-LV / 2, 0, zV - bw0), V3(LV / 2, 0, zV - bw0)], q1 = [V3(-LV / 2, hb, zV - bw1), V3(LV / 2, hb, zV - bw1)], q2 = [V3(-LV / 2, hb, zV + bw1), V3(LV / 2, hb, zV + bw1)], q3 = [V3(-LV / 2, 0, zV + bw0), V3(LV / 2, 0, zV + bw0)];
    bal.quad(q0[0], q0[1], q1[1], q1[0], V3(0, 0.6, -1)); bal.quad(q1[0], q1[1], q2[1], q2[0], V3(0, 1, 0)); bal.quad(q2[0], q2[1], q3[1], q3[0], V3(0, 0.6, 1));
    extra(bal.geo(), M.grava);
    const nD = Math.floor(LV / 0.65), dur = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.16, 2.5), M.madera, nD), o3 = new THREE.Object3D();
    for (let i = 0; i < nD; i++) { o3.position.set(-LV / 2 + 0.3 + i * 0.65, hb + 0.06, zV); o3.rotation.set(0, (h(i, 7) - 0.5) * 0.03, 0); o3.updateMatrix(); dur.setMatrixAt(i, o3.matrix); }
    dur.instanceMatrix.needsUpdate = true; dur.castShadow = true; dur.receiveShadow = true; dur.computeBoundingSphere(); g.add(dur);
    const ri = Acum(1);
    for (const sg of [1, -1]) { const z = zV + sg * tr / 2; caja(ri, -LV / 2, LV / 2, hb + 0.14, hb + 0.26, z - 0.035, z + 0.035); caja(ri, -LV / 2, LV / 2, hb + 0.14, hb + 0.17, z - 0.07, z + 0.07); }
    extra(ri.geo(), M.riel);
    api_anden = { y: yA, z0, z1, x0: -LA / 2, x1: LA / 2 }; api_via = { z: zV, y: hb + 0.26, x0: -LV / 2, x1: LV / 2, carriles: [zV - tr / 2, zV + tr / 2] };
    if (VMBiblioteca.meta("vegetacion")) for (const x of [-6, 6]) { const b = VMBiblioteca.crear("vegetacion", { en: V, tema: T, agregar: false, variante: "banco", semilla: sem + x }); b.position.set(x, yA, z1 - 0.6); b.rotation.y = Math.PI; g.add(b); }
    xMin = Math.min(xMin, -LV / 2); xMax = Math.max(xMax, LV / 2); zMin = zV - bw0;
  }
  // asta con bandera lisa (dos franjas de la paleta)
  if (op.bandera === true || (op.bandera !== false && VAR !== "estacion")) {
    const xA = VAR === "escuela" ? -A / 2 + 2.5 : -A / 2 + 1.2, zA = F / 2 + (VAR === "escuela" ? 4 : 2.2), hA = VAR === "escuela" ? 8 : 7;
    extra(new THREE.CylinderGeometry(0.045, 0.07, hA, 10).translate(xA, hA / 2, zA), M.marco);
    extra(new THREE.CylinderGeometry(0.35, 0.45, 0.3, 12).translate(xA, 0.15, zA), M.zoc);
    extra(new THREE.SphereGeometry(0.09, 10, 8).translate(xA, hA + 0.05, zA), M.riel);
    const txB = tex("edificio_pueblo:bandera:" + T.nombre, () => V.textura(128, 96, (c, w, hh) => { c.fillStyle = css(K.color("primario")); c.fillRect(0, 0, w, hh / 2); c.fillStyle = css(K.color("claro")); c.fillRect(0, hh / 2, w, hh / 2); }));
    const geoB = new THREE.PlaneGeometry(1.8, 1.2, 14, 6).translate(0.9, 0, 0);
    const bm = K.malla(geoB, K.mat("tela", "#ffffff", { map: txB, side: THREE.DoubleSide, unico: true }), true);
    bm.position.set(xA + 0.05, hA - 0.7, zA); g.add(bm);
    bandera.malla = bm; bandera.base = Float32Array.from(geoB.attributes.position.array);
    zFrente = Math.max(zFrente, zA + 0.5); xMin = Math.min(xMin, xA - 0.5);
  }

  // ---------------------------------------------------------------- mallas
  extra(te.geo(), M.techo);
  if (vEnc.length) extra(K.fusionar(vEnc), mEnc, false);
  if (vApa.length) extra(K.fusionar(vApa), mApa, false);
  const mallas = {};
  for (const k in acs) if (!acs[k].vacio()) { const ms = K.malla(acs[k].geo(), M[k]); g.add(ms); mallas[k] = ms; }
  for (const [geo, m, sh] of extras) { const ms = K.malla(geo, m, sh); g.add(ms); if (m === M.techo) mallas.techo = ms; if (m === M.muro) mallas.muros = ms; }
  if (V.sombraContacto) { const sc = V.sombraContacto({ ancho: A * 1.12, fondo: F * 1.3, opacidad: 0.4 }); sc.parent.remove(sc); sc.position.set(0, 0.004, 0); g.add(sc); }

  // ---------------------------------------------------------------- api
  const api = { luces: op.luces || 0, puerta: op.puerta || 0, viento: op.viento === undefined ? 0.5 : op.viento };
  K.alCuadro((t) => {
    const l = clamp(api.luces, 0, 1.5), b = T.brillo;
    mEnc.emissiveIntensity = l * b * 0.7; mInterior.emissiveIntensity = l * 0.55; mFarol.emissiveIntensity = l * b * 1.1;
    for (const L of letreros) L.mL.emissiveIntensity = l * 0.35;
    const p = clamp(api.puerta, 0, 100) * G; pivs.I.rotation.y = -p; pivs.D.rotation.y = p;
    if (bandera.malla) {
      const P = bandera.malla.geometry.attributes.position, B0 = bandera.base, v = clamp(api.viento, 0, 1.5);
      for (let i = 0; i < P.count; i++) {
        const x = B0[3 * i], y = B0[3 * i + 1], u = x / 1.8;
        P.setXYZ(i, x * (1 - 0.06 * v * u), y - 0.25 * (1 - v) * u * u, u * (0.12 + 0.22 * v) * Math.sin(5.5 * x - 7 * t) + 0.05 * v * u * Math.sin(3.1 * y + 4 * t));
      }
      P.needsUpdate = true; bandera.malla.geometry.computeVertexNormals();
    }
  });
  api.letrero = (txt) => {
    for (const L of letreros) { const nt = texturaTexto({ texto: txt }, L.tx.image.width / L.tx.image.height); L.mL.map = nt; L.mL.emissiveMap = nt; L.mL.needsUpdate = true; L.tx = nt; }
    return api; };
  const suelo = [0, zP + 1.3];
  api.medidas = { ancho: A, fondo: F, alto, pisos, frente: zFrente, nivel: y0,
    puerta: { x: 0, ancho: dw, alto: dh, suelo, umbral: [0, y0, zP + 0.3] }, acceso: { punto: suelo, ancho: dw + 1.8 },
    huella: { xMin, xMax, zMin, zMax: zFrente }, anden: api_anden, via: api_via };
  const UP = V3(0, 1, 0);
  api.aMundo = (q) => { const v = V3(q[0], 0, q[1]).applyAxisAngle(UP, g.rotation.y).add(g.position); return [v.x, v.z]; };
  api.partes = { muros: mallas.muros, techo: mallas.techo, letreros: letreros.map((L) => L.gr), bandera: bandera.malla, puertas: pivs, interior };
  api.grupo = g;
  return api;
});
