/* VideoMaker: biblioteca de piezas 3D reutilizables entre videos (window.VMBiblioteca).
 *
 * Una pieza (persona, auto, árbol, casa…) vive en biblioteca/piezas/<id>.js, se escribe UNA vez por código y
 * sirve en cualquier video y en cualquier estilo: los colores y materiales no van fijos en la pieza, salen
 * de un TEMA (estudio PBR por defecto; «nocturno» low-poly; o uno armado desde `estilo.paleta` del video).
 * Convenciones (biblioteca/LEEME.md): 1 u = 1 m; origen en el punto de apoyo sobre el suelo (y = 0); frente
 * hacia +z (izquierda del objeto = +x, como U.figura); determinista (K.aleatorio / K.hash, nunca Math.random).
 *
 * Carga (escena en videos/<video>/escenas/): tras three, vm-runtime, vm-3d (y vm-utileria si la pieza usa U):
 *   <script src="../../../motor/vm-biblioteca.js"></script>
 *   <script src="../../../biblioteca/piezas/persona.js"></script>      ← una línea por pieza usada
 *
 * API
 *   VMBiblioteca.crear(id, {en: V|U|M, tema, preset, variante, agregar=true, …parámetros}) → THREE.Group
 *       en: contexto donde se construye (V de VM3D.crear, U de VMUtileria, o M de VMMundo); si se omite, el
 *           fijado con VMBiblioteca.contexto(). tema: "estudio" | "nocturno" | objeto tema | paleta ["#hex", …].
 *       preset: nombre de un preset de la pieza (se aplica antes que los parámetros dados).
 *       Devuelve el Group (origen en el apoyo, frente +z; ya añadido a la escena salvo agregar:false) con
 *       `grupo.api` = controles de la pieza (cada pieza los documenta; `api.grupo` = el mismo Group).
 *   VMBiblioteca.mundo(idPieza, idBiblioteca, opciones)  → registra en VMMundo una pieza del mundo del video
 *       (una línea en escenas/mundo/<pieza>.js); M.<idPieza> = api de la pieza (con .grupo).
 *   VMBiblioteca.contexto(V|U|M, {tema}) → fija contexto y tema por defecto para crear().
 *   VMBiblioteca.tema(x, {base}) → tema resuelto (x: nombre, objeto parcial o paleta de instrucciones.json).
 *   VMBiblioteca.escenario(V, tema, {suelo=true, luces=true}) → plató neutro del tema (fondo, luces, suelo).
 *   VMBiblioteca.definir(id, meta, fabrica)  (lo usan los archivos de pieza) · .meta(id) · .lista()
 *
 * Kit K que recibe fabrica(K, op): K.THREE, K.V, K.U (VMUtileria sobre el mismo V, se crea al pedirlo),
 *   K.tema, K.color(x, lista?) → THREE.Color (x: "#hex" | 0xhex | nombre de paleta | índice en paleta[lista]),
 *   K.mat(rol, color?, extra?) → material del tema para ese rol (pintura, plastico, goma, metal, cromo, vidrio,
 *   luna (vidrio de faro), tela, piel, pelo, cuero, mate, ojo, madera, ceramica, emisivo); extra: propiedades
 *   de THREE más {unico:true} (no compartir: si animas el material) y {brillo} para emisivos.
 *   K.malla(geo, mat, sombra=true) · K.alCuadro(fn(t)) (cada cuadro, tras GSAP/onFrame/VMAcciones, antes del
 *   render) · K.hash(n, semilla) · K.aleatorio(semilla) · K.G (grados→rad) · K.op (opciones resueltas).
 *   Helpers: K.clamp(x,a,b) · K.mezcla(a,b,u) (color entre dos del tema) · K.tono(x[, lista]) (color propio atenuado en el tema nocturno) · K.fusionar(partes[, m]) (une geometrías
 *   o {geo, m}; position/normal/uv/color) · K.soldar(geo[, prec]) (normales suaves) · K.pintar(geo, f) (color por vértice).
 * escenario(...) devuelve además escalar(m) y ajustar([x,z], tam, dist) para plató a la escala del objeto (hoja).
 */
(function () {
  "use strict";
  const W = window, THREE = W.THREE;
  if (!THREE || !W.VM3D) { console.error("[VMBiblioteca] Carga antes three.global.js, vm-runtime.js y vm-3d.js"); return; }

  const REG = {};          // id → {meta, fabrica}
  const TEMAS = {}, RESUELTOS = {};
  let CTX = null, TEMA_DEF = null;

  const esObj = (x) => x && typeof x === "object" && !Array.isArray(x) && !x.isColor;
  function fusionar(a, b) {
    const r = Object.assign({}, a);
    for (const k in b || {}) {
      const x = b[k];
      r[k] = esObj(x) && esObj(r[k]) ? fusionar(r[k], x) : x;
    }
    return r;
  }
  function hash(n, s) {
    let x = Math.imul((n | 0) ^ Math.imul((s | 0) + 0x632be5ab, 0x9e3779b1), 0x85ebca6b);
    x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  }
  function aleatorio(semilla) {
    if (W.VM && W.VM.aleatorio) return W.VM.aleatorio(semilla);
    let n = 0; return () => hash(n++, semilla | 0);
  }

  // ------------------------------------------------------------------ temas
  // Rol → receta de material. «fisico»: MeshPhysicalMaterial liso (estudio PBR); el tema nocturno usa Standard plano.
  const RECETAS_ESTUDIO = {
    pintura: { roughness: 0.4, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.1 },
    plastico: { roughness: 0.5, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.4 },
    goma: { roughness: 0.82, metalness: 0 },
    metal: { roughness: 0.28, metalness: 1 },
    cromo: { roughness: 0.07, metalness: 1 },
    vidrio: { roughness: 0.05, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.02 },
    luna: { roughness: 0.08, metalness: 0, clearcoat: 1, transmission: 0.6, thickness: 0.02, ior: 1.5 },
    tela: { roughness: 0.86, metalness: 0, sheen: 0.7, sheenRoughness: 0.6 },
    piel: { roughness: 0.55, metalness: 0, sheen: 0.3, sheenRoughness: 0.5, clearcoat: 0.06, clearcoatRoughness: 0.5 },
    pelo: { roughness: 0.46, metalness: 0, sheen: 0.6, sheenRoughness: 0.35 },
    cuero: { roughness: 0.4, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3 },
    mate: { roughness: 0.9, metalness: 0 },
    ojo: { roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02 },
    madera: { roughness: 0.62, metalness: 0, clearcoat: 0.2 },
    ceramica: { roughness: 0.22, metalness: 0, clearcoat: 0.6 },
  };
  const RECETAS_NOCTURNO = {
    pintura: { roughness: 0.45, metalness: 0.3 }, plastico: { roughness: 0.7 }, goma: { roughness: 0.92 },
    metal: { roughness: 0.4, metalness: 0.8 }, cromo: { roughness: 0.25, metalness: 0.9 },
    vidrio: { roughness: 0.15, metalness: 0.4 }, luna: { roughness: 0.2, metalness: 0.2 },
    tela: { roughness: 0.95 }, piel: { roughness: 0.75 }, pelo: { roughness: 0.9 }, cuero: { roughness: 0.6 },
    mate: { roughness: 0.95 }, ojo: { roughness: 0.4 }, madera: { roughness: 0.85 }, ceramica: { roughness: 0.5 },
  };

  TEMAS.estudio = {
    nombre: "estudio",
    plano: false,                      // true = sombreado facetado (low-poly)
    tipo: "fisico",                    // "fisico" (MeshPhysical) | "estandar" (MeshStandard)
    reflejo: 1,                        // envMapIntensity
    brillo: 2.2,                       // intensidad base de emisivos encendidos
    detalle: 1,                        // 1 = geometría fina; < 1 = menos segmentos
    paleta: {
      primario: "#3d7bff", secundario: "#ff7a45", acento: "#ffc23d", neutro: "#8b9099", claro: "#eef0f3",
      oscuro: "#1a1c21", metal: "#c9ced6", vidrio: "#0b0f15", faro: "#fff3dc", freno: "#ff2a1a", intermitente: "#ffa21a",
      piel: ["#f4d6c2", "#e9bb99", "#d29c76", "#b17b56", "#8a5a3b", "#5f3c27"],
      pelo: ["#1e1612", "#3d2719", "#6d4529", "#a9773f", "#dcbc7d", "#9d9893", "#e6e3de"],
      ropa: ["#3d5a8a", "#d8dde4", "#2d3138", "#c4553c", "#e3b04b", "#5f8f6e", "#8a6fb5", "#e9e2d6"],
      carroceria: ["#c83a2e", "#2f5fb3", "#e8e9ec", "#2a2d33", "#9aa3ad", "#2f7d5b", "#e0a43a", "#6b4c9a"],
      // Listas de entorno que leen arbol, casa, vegetacion, parcela… (mismos valores que sus reservas propias).
      // `follaje` = copa de los árboles; `cesped` = césped y macizos; `fachada` y `asfalto` se derivan de la paleta (ver derivar).
      follaje: { primavera: ["#8cc653", "#74b648", "#a3d465", "#69a944"], verano: ["#5aaa4c", "#4a9a45", "#68b655", "#3f8b40"],
        otono: ["#e2902f", "#d3642b", "#e9b93c", "#bd4a2a", "#c97a2a"], invierno: ["#4f7350", "#5a7d55"] },
      cesped: { primavera: ["#86c552", "#73b649", "#9bd060"], verano: ["#5aa84c", "#4c9a46", "#68b655"],
        otono: ["#8f9a45", "#a39342", "#7d8c43"], invierno: ["#6f8a5a", "#61795a"] },
      conifera: ["#2f6d4b", "#3a7b52", "#2a6143", "#40845a"],
      tronco: ["#6f4e35", "#5a4030", "#a08c74", "#3e3026", "#b39a74"],
      flores: ["#f7b9cf", "#f39dbd", "#fbd6e3"],
      tierra: ["#4a3628", "#5b4331"],
      muro: ["#efe6d6", "#e5d2b0", "#f3f2ee", "#c8d4bf", "#c2cfdc", "#e2b8a0", "#eddb9f"],
      techo: ["#b4553e", "#4a4f58", "#5b6b80", "#7a5442", "#5f7660"],
      madera: ["#9a6a44", "#b4875a", "#7d5638"],
      verde: "#6d9158",
    },
    recetas: RECETAS_ESTUDIO,
    escenario: { fondo: { centro: "#2c2e33", borde: "#08090b", y: 0.42, radio: 0.85 }, entorno: { intensidad: 1, tono: "neutro" },
      tonos: "neutral", luces: "estudio", suelo: "#2b2d32", niebla: ["#1b1c20", 9, 34], halo: "#ffd7a0" },
  };
  // Misma atenuación que aplicaban las piezas a sus colores de reserva en el tema plano (menos saturados, más
  // oscuros, hacia el «oscuro» del tema): se devuelve THREE.Color exacto (sin pasar por hex) para no variar el aspecto.
  const NOCT_OSCURO = new THREE.Color("#101216");
  const noct = (x) => {
    if (Array.isArray(x)) return x.map(noct);
    if (x && typeof x === "object" && !x.isColor) { const r = {}; for (const k in x) r[k] = noct(x[k]); return r; }
    const c = new THREE.Color(x), h = {}; c.getHSL(h); c.setHSL(h.h, h.s * 0.62, h.l * 0.72); return c.lerp(NOCT_OSCURO, 0.18);
  };
  const LISTAS_ENTORNO = ["follaje", "cesped", "conifera", "tronco", "flores", "tierra", "muro", "techo", "madera"];
  TEMAS.nocturno = fusionar(TEMAS.estudio, {
    nombre: "nocturno", plano: true, tipo: "estandar", reflejo: 0.6, brillo: 3, detalle: 0.6,
    paleta: Object.assign(LISTAS_ENTORNO.reduce((o, k) => { o[k] = noct(TEMAS.estudio.paleta[k]); return o; }, {}), {
      primario: "#3b5578", secundario: "#7a4a3a", acento: "#c99a4a", neutro: "#5d6168", claro: "#b9bcc0",
      oscuro: "#101216", metal: "#7d838b", vidrio: "#0a0c10",
      piel: ["#c9ab98", "#b8957a", "#a07c60", "#866248", "#6a4934", "#4a3122"],
      pelo: ["#17110e", "#2c1d14", "#4d321f", "#7a5631", "#9c8559", "#7a7672", "#b3b0ac"],
      ropa: ["#2c333d", "#5d636b", "#1c2027", "#6e3b30", "#7d6a3e", "#34493b", "#4a3f5e", "#8f897e"],
      carroceria: ["#5e2620", "#22385e", "#9a9ca0", "#1b1d21", "#4f565e", "#203d30", "#7d6331", "#3c2d52"],
    }),
    recetas: RECETAS_NOCTURNO,
    escenario: { fondo: { centro: "#0d1420", borde: "#020304", y: 0.45, radio: 0.9 }, entorno: { intensidad: 0.08, tono: "frio" },
      tonos: "aces", luces: "luna", suelo: "#151a22", niebla: ["#0a0f17", 8, 30], halo: "#4a6aa0" },
  });

  const lum = (hex) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
  // Tema desde la paleta de instrucciones.json: lo más oscuro → oscuro, lo más claro → claro, el resto en orden →
  // primario, acento, secundario; esos colores encabezan también las listas de ropa y carrocería.
  function temaDesdePaleta(lista, base) {
    const cols = lista.filter((x) => typeof x === "string" && /^#?[0-9a-f]{6}$/i.test(x)).map((x) => (x[0] === "#" ? x : "#" + x));
    if (!cols.length) return base;
    const orden = cols.slice().sort((a, b) => lum(a) - lum(b));
    const oscuro = orden[0], claro = orden[orden.length - 1];
    const medios = cols.filter((c) => c !== oscuro && c !== claro);
    const p = {};
    if (cols.length >= 3) { p.oscuro = oscuro; p.claro = claro; }
    const nombres = ["primario", "acento", "secundario"];
    medios.slice(0, 3).forEach((c, i) => { p[nombres[i]] = c; });
    p.ropa = medios.concat(base.paleta.ropa).slice(0, 10);
    p.carroceria = medios.concat(base.paleta.carroceria).slice(0, 10);
    return fusionar(base, { paleta: p, nombre: base.nombre + "+paleta" });
  }

  // Colores que salen de mezclar los de la paleta (así siguen a la paleta del video): `fachada` (8 tonos de pared de
  // edificio) y `asfalto`. Solo se rellenan si la paleta no los trae.
  function derivar(p) {
    if (!p || !p.claro || !p.oscuro) return p;
    const C = (n) => new THREE.Color(p[n]), mz = (a, b, u) => C(a).lerp(C(b), u);
    const r = Object.assign({}, p);
    if (!r.fachada) r.fachada = [mz("claro", "neutro", 0.12), mz("claro", "secundario", 0.32), mz("claro", "acento", 0.3), mz("neutro", "primario", 0.22),
      mz("claro", "oscuro", 0.42), mz("claro", "primario", 0.28), mz("secundario", "oscuro", 0.3), mz("claro", "neutro", 0.5)];
    if (!r.asfalto) r.asfalto = mz("oscuro", "neutro", 0.22);
    return r;
  }

  function tema(x, o) {
    o = o || {};
    if (x && x.__tema) return x;
    if (!x && TEMA_DEF) return TEMA_DEF;
    if (typeof x === "string" && RESUELTOS[x] && !o.base) return RESUELTOS[x];
    if (!x && RESUELTOS.estudio) return RESUELTOS.estudio;
    const baseNombre = o.base || (esObj(x) && x.base) || "estudio";
    const base = TEMAS[baseNombre] || TEMAS.estudio;
    let r;
    if (!x) r = TEMA_DEF || base;
    else if (typeof x === "string") {
      if (!TEMAS[x]) console.warn(`[VMBiblioteca] tema «${x}» desconocido; se usa estudio. Temas: ${Object.keys(TEMAS).join(", ")}`);
      r = TEMAS[x] || base;
    } else if (Array.isArray(x)) r = temaDesdePaleta(x, base);
    else if (Array.isArray(x.paleta)) {
      const resto = Object.assign({}, x); delete resto.paleta;   // la lista no debe pisar la paleta base antes de leerla
      r = temaDesdePaleta(x.paleta, fusionar(base, resto));
    }
    else r = fusionar(base, x);
    r = Object.assign({}, r);
    r.paleta = derivar(r.paleta);
    Object.defineProperty(r, "__tema", { value: true });
    Object.defineProperty(r, "__cache", { value: new Map() });
    if (!x) RESUELTOS.estudio = r;
    else if (typeof x === "string" && TEMAS[x]) RESUELTOS[x] = r;
    return r;
  }

  function registrarTema(nombre, objeto, base) {
    TEMAS[nombre] = fusionar(TEMAS[base || objeto.base || "estudio"], Object.assign({ nombre }, objeto));
    return TEMAS[nombre];
  }

  // ------------------------------------------------------------------ contexto
  function resolverEn(en) {
    if (!en) return null;
    if (en.U && en.V && en.estado !== undefined) return { V: en.V, U: en.U };   // M de VMMundo
    if (en.V && en.mat && en.figura) return { V: en.V, U: en };                 // U de VMUtileria
    if (en.escena && en.camara && en.plano) return { V: en, U: en.__vmU || null };  // V de VM3D
    throw new Error("[VMBiblioteca] `en` debe ser V (VM3D.crear), U (VMUtileria) o M (VMMundo.montar)");
  }
  function contexto(en, o) {
    if (en) CTX = resolverEn(en);
    if (o && o.tema) TEMA_DEF = tema(o.tema);
    return CTX;
  }

  // ------------------------------------------------------------------ kit
  function kit(ctx, T, op) {
    const V = ctx.V;
    const K = { THREE, V, tema: T, op, hash, aleatorio, G: Math.PI / 180 };
    Object.defineProperty(K, "U", {
      get() {
        if (ctx.U) return ctx.U;
        if (!W.VMUtileria) throw new Error("[VMBiblioteca] esta pieza usa U (figuras): carga motor/vm-utileria.js antes de la pieza");
        ctx.U = V.__vmU = W.VMUtileria.crear({ V });
        return ctx.U;
      },
    });
    K.color = function (x, lista) {
      if (x && x.isColor) return x.clone();
      if (typeof x === "number" && lista && T.paleta[lista] && Number.isInteger(x) && x >= 0 && x < 64) {
        const l = T.paleta[lista]; return new THREE.Color(l[x % l.length]);
      }
      if (typeof x === "number") return new THREE.Color(x);
      if (typeof x === "string") {
        if (x[0] === "#") return new THREE.Color(x);
        if (T.paleta[x] !== undefined && !Array.isArray(T.paleta[x])) return new THREE.Color(T.paleta[x]);
        if (/^[0-9a-f]{6}$/i.test(x)) return new THREE.Color("#" + x);
        console.warn(`[VMBiblioteca] color «${x}» no está en la paleta del tema ${T.nombre}`);
      }
      return new THREE.Color(0x888888);
    };
    K.mat = function (rol, color, extra) {
      extra = extra || {};
      const receta = T.recetas[rol] || T.recetas.mate || {};
      const c = color === undefined || color === null ? K.color(rol === "vidrio" ? "vidrio" : rol === "metal" || rol === "cromo" ? "metal" : "neutro") : K.color(color);
      const clave = extra.unico ? null : JSON.stringify([rol, c.getHex(), extra]);
      if (clave && T.__cache.has(clave)) return T.__cache.get(clave);
      const props = Object.assign({}, extra); delete props.unico; delete props.brillo;
      let m;
      if (rol === "emisivo") {
        m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: extra.brillo === undefined ? T.brillo : extra.brillo, roughness: 0.4 });
        Object.assign(m, props);
      } else {
        const fisico = T.tipo === "fisico";
        const base = Object.assign({ color: c, flatShading: !!T.plano }, receta);
        if (!fisico) for (const k of ["clearcoat", "clearcoatRoughness", "sheen", "sheenRoughness", "transmission", "thickness", "ior"]) delete base[k];
        m = fisico ? new THREE.MeshPhysicalMaterial(base) : new THREE.MeshStandardMaterial(base);
        if (fisico && receta.sheen) m.sheenColor = c.clone().lerp(new THREE.Color(0xffffff), 0.35);
        m.envMapIntensity = T.reflejo;
        for (const k in props) {
          if (k === "color" || k === "emissive" || k === "sheenColor") m[k] = K.color(props[k]);
          else m[k] = props[k];
        }
        if (extra.brillo !== undefined) m.emissiveIntensity = extra.brillo;
      }
      if (clave) T.__cache.set(clave, m);
      return m;
    };
    K.malla = function (geo, mat, sombra) {
      const x = new THREE.Mesh(geo, mat);
      x.castShadow = sombra !== false; x.receiveShadow = true;
      return x;
    };
    K.alCuadro = (fn) => V.cuadro(fn);
    // Suaviza la costura de las geometrías de torno (LatheGeometry): promedia las normales de los vértices repetidos.
    K.soldarCosturas = function (raiz) {
      raiz.traverse((o) => {
        const geo = o.isMesh && o.geometry;
        if (!geo || geo.type !== "LatheGeometry" || geo.userData.soldada || !geo.attributes.normal) return;
        const p = geo.attributes.position, n = geo.attributes.normal, mapa = new Map();
        for (let i = 0; i < p.count; i++) {
          const k = `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`;
          (mapa.get(k) || mapa.set(k, []).get(k)).push(i);
        }
        const v = new THREE.Vector3();
        for (const idx of mapa.values()) {
          if (idx.length < 2) continue;
          v.set(0, 0, 0);
          for (const i of idx) v.x += n.getX(i), v.y += n.getY(i), v.z += n.getZ(i);
          v.normalize();
          for (const i of idx) n.setXYZ(i, v.x, v.y, v.z);
        }
        n.needsUpdate = true; geo.userData.soldada = true;
      });
    };
    K.segmentos = (n) => Math.max(3, Math.round(n * (T.detalle || 1)));
    // Helpers compartidos (las piezas más antiguas conservan su copia propia).
    K.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    K.mezcla = (a, b, u) => K.color(a).lerp(K.color(b), u);            // color entre dos del tema (nombre, #hex o índice)
    // Atenuación nocturna de un color propio de la pieza (menos saturado, más oscuro, hacia el «oscuro» del tema): en el tema plano
    // (nocturno) devuelve el color atenuado como la copia que llevaban casa, vegetacion y fauna; en estudio, el color tal cual.
    K.tono = (x, lista) => {
      const c = K.color(x, lista);
      if (!T.plano) return c;
      const h = {}; c.getHSL(h); c.setHSL(h.h, h.s * 0.62, h.l * 0.72);
      return c.lerp(NOCT_OSCURO, 0.18);
    };
    // Une geometrías en una: cada elemento es BufferGeometry o {geo, m: Matrix4}; `m` global opcional. Conserva
    // position, normal, uv y color (lo que falte se rellena: color 1, uv 0). No modifica las originales.
    K.fusionar = function (partes, m) {
      const gs = partes.map((x) => {
        const geo = x && x.isBufferGeometry ? x : x.geo, mx = x && x.isBufferGeometry ? null : x.m;
        const g = geo.index ? geo.toNonIndexed() : geo.clone();
        if (mx) g.applyMatrix4(mx);
        if (m) g.applyMatrix4(m);
        return g;
      });
      const n = gs.reduce((s, g) => s + g.attributes.position.count, 0), r = new THREE.BufferGeometry();
      for (const [nombre, item, relleno] of [["position", 3, 0], ["normal", 3, 0], ["uv", 2, 0], ["color", 3, 1]]) {
        if (nombre !== "position" && nombre !== "normal" && !gs.some((g) => g.attributes[nombre])) continue;
        const A = new Float32Array(n * item); let o = 0;
        for (const g of gs) {
          const a = g.attributes[nombre], c = g.attributes.position.count;
          if (a) A.set(a.array, o * item); else if (relleno) A.fill(relleno, o * item, (o + c) * item);
          o += c;
        }
        r.setAttribute(nombre, new THREE.BufferAttribute(A, item));
      }
      gs.forEach((g) => g.dispose());
      r.computeBoundingSphere(); r.computeBoundingBox();
      return r;
    };
    // Normales suaves en los vértices repetidos (esferas, tornos, masas deformadas); `prec` = vértices por unidad
    // que cuentan como el mismo punto (1e4 = 0,1 mm).
    K.soldar = function (geo, prec) {
      prec = prec || 1e4;
      const p = geo.attributes.position, n = geo.attributes.normal, mapa = new Map();
      for (let i = 0; i < p.count; i++) {
        const k = `${Math.round(p.getX(i) * prec)},${Math.round(p.getY(i) * prec)},${Math.round(p.getZ(i) * prec)}`;
        (mapa.get(k) || mapa.set(k, []).get(k)).push(i);
      }
      const v = new THREE.Vector3();
      for (const idx of mapa.values()) {
        if (idx.length < 2) continue;
        v.set(0, 0, 0);
        for (const i of idx) v.x += n.getX(i), v.y += n.getY(i), v.z += n.getZ(i);
        v.normalize();
        for (const i of idx) n.setXYZ(i, v.x, v.y, v.z);
      }
      n.needsUpdate = true;
      return geo;
    };
    // Color por vértice: f(posición, normal) → THREE.Color, o un color fijo. Usa el material con vertexColors: true.
    K.pintar = function (geo, f) {
      const p = geo.attributes.position, n = geo.attributes.normal, c = new Float32Array(p.count * 3);
      const P = new THREE.Vector3(), N = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        const col = typeof f === "function" ? f(P.fromBufferAttribute(p, i), N.fromBufferAttribute(n, i)) : f;
        c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b;
      }
      geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
      return geo;
    };
    return K;
  }

  // ------------------------------------------------------------------ registro y creación
  function definir(id, meta, fabrica) {
    if (typeof id !== "string" || typeof fabrica !== "function") throw new Error("[VMBiblioteca] definir(id, meta, fabrica)");
    if (REG[id]) console.warn(`[VMBiblioteca] pieza «${id}» definida dos veces; vale la última`);
    REG[id] = { meta: Object.assign({ id }, meta || {}), fabrica };
  }

  function opcionesResueltas(meta, op) {
    const r = {};
    const params = meta.parametros || {};
    for (const k in params) r[k] = params[k] && esObj(params[k]) && "defecto" in params[k] ? params[k].defecto : params[k];
    let preset = {};
    if (op.preset) {
      preset = (meta.presets || {})[op.preset];
      if (!preset) console.warn(`[VMBiblioteca] ${meta.id}: preset «${op.preset}» desconocido. Presets: ${Object.keys(meta.presets || {}).join(", ")}`);
    }
    const sinCtx = Object.assign({}, op); delete sinCtx.en; delete sinCtx.tema;
    return fusionar(fusionar(r, preset || {}), sinCtx);
  }

  function crear(id, op) {
    op = op || {};
    const reg = REG[id];
    if (!reg) {
      const hay = Object.keys(REG).join(", ") || "ninguna";
      throw new Error(`[VMBiblioteca] la pieza «${id}» no está cargada: añade <script src="../../../biblioteca/piezas/${id}.js"></script> (cargadas: ${hay})`);
    }
    for (const dep of reg.meta.requiere || []) if (!REG[dep]) throw new Error(`[VMBiblioteca] «${id}» requiere la pieza «${dep}»: carga biblioteca/piezas/${dep}.js antes`);
    const ctx = op.en ? resolverEn(op.en) : CTX;
    if (!ctx) throw new Error(`[VMBiblioteca] crear("${id}") sin contexto: pasa {en: V | U | M} o llama VMBiblioteca.contexto(V)`);
    const T = tema(op.tema || (op.en && op.en.__tema) || null);
    const o = opcionesResueltas(reg.meta, op);
    const K = kit(ctx, T, o);
    const r = reg.fabrica(K, o);
    let g, api;
    if (r && r.isObject3D) { g = r; api = r.api || {}; }
    else if (r && r.grupo && r.grupo.isObject3D) { g = r.grupo; api = r; }
    else throw new Error(`[VMBiblioteca] la fábrica de «${id}» debe devolver un Object3D o {grupo, …}`);
    api.grupo = g; g.api = api;
    if (!g.name) g.name = id;
    g.userData.biblioteca = { id, preset: op.preset || null, tema: T.nombre };
    if (o.agregar !== false && !g.parent) ctx.V.escena.add(g);
    else if (o.agregar === false && g.parent) g.parent.remove(g);
    return g;
  }

  function mundo(idPieza, idBiblioteca, op) {
    if (!W.VMMundo) throw new Error("[VMBiblioteca] mundo() necesita motor/vm-mundo.js");
    W.VMMundo.pieza(idPieza, (U, M) => crear(idBiblioteca, Object.assign({ en: U, tema: M.tema }, op || {})).api);
  }

  // Plató neutro del tema: fondo, niebla que funde el suelo con el fondo, luces y suelo (rejilla de 1 m opcional).
  function escenario(V, t, o) {
    o = Object.assign({ suelo: true, luces: true, rejilla: false, tam: 160, alcance: 4 }, o || {});
    const T = tema(t), E = T.escenario || {};
    if (E.fondo) V.fondo(E.fondo);
    if (E.niebla && o.niebla !== false) V.niebla(...E.niebla);
    const res = {};
    if (o.luces) {
      if (E.luces === "luna") {
        res.luces = V.luces("estudio", { alcance: o.alcance, intensidad: 0.7, color: 0xa9bde6 });
        res.luces.ambiente.color.set(0x6a7fa8); res.luces.ambiente.groundColor.set(0x141820);
      } else res.luces = V.luces(E.luces || "estudio", { alcance: o.alcance });
    }
    if (o.suelo) {
      const mapa = o.rejilla ? V.textura(512, 512, (c, w, h) => {
        c.fillStyle = E.suelo || "#3a3d43"; c.fillRect(0, 0, w, h);
        c.strokeStyle = "rgba(255,255,255,0.10)"; c.lineWidth = 3; c.strokeRect(0, 0, w, h);
      }, { repetir: [o.tam, o.tam] }) : null;
      const m = new THREE.MeshStandardMaterial({ color: mapa ? 0xffffff : new THREE.Color(E.suelo || "#3a3d43"), roughness: 0.92, metalness: 0, map: mapa });
      res.suelo = V.suelo({ tam: o.tam, soloSombra: false, material: m });
    }
    // Escala del plató a la del objeto (piezas de 15 cm o de varios km). escalar(m) una vez: suelo y rejilla (la celda
    // pasa de 1 m a 0,1 / 5 / 20 / 100… m). ajustar(centro [x,z], tam, dist) en cada cuadro: niebla, near/far de la
    // cámara y mapa de sombras de la luz clave. Con tam entre 1 y 5 m deja todo como estaba; no pisa la niebla ni la
    // cámara si otra pieza (entorno) las gobierna.
    const fog0 = V.escena.fog ? [V.escena.fog.near, V.escena.fog.far] : null;
    const cam0 = V.camara ? [V.camara.near, V.camara.far] : null, ult = { fog: fog0 && fog0.slice(), cam: cam0 && cam0.slice() };
    const clave = res.luces && res.luces.clave, off0 = clave ? clave.position.clone().sub(clave.target.position) : null;
    const sc0 = clave && clave.shadow ? { n: clave.shadow.camera.near, f: clave.shadow.camera.far, b: clave.shadow.bias, nb: clave.shadow.normalBias } : null;
    res.escalar = function (esc) {
      if (!res.suelo || !(esc > 0)) return 1;
      const k = esc <= 0.5 ? 0.1 : esc <= 12 ? 1 : esc <= 60 ? 5 : esc <= 300 ? 20 : Math.max(100, esc / 10);
      res.suelo.scale.set(k, k, 1);
      return k;
    };
    res.ajustar = function (centro, tam, dist) {
      tam = Math.max(1e-3, tam || 1);
      const g = tam < 1 ? Math.max(0.08, tam) : Math.max(1, tam / 5), gp = Math.min(1, g);
      const fog = V.escena.fog;
      if (fog && fog0 && fog.near === ult.fog[0] && fog.far === ult.fog[1] && dist) {
        fog.near = Math.max(fog0[0], dist * 1.15); fog.far = Math.max(fog0[1], dist * 4);
        ult.fog = [fog.near, fog.far];
      }
      const cm = V.camara;
      if (cm && cam0 && dist && cm.near === ult.cam[0] && cm.far === ult.cam[1]) {
        cm.near = dist < 10 ? Math.max(0.002, dist / 100) : Math.max(cam0[0], dist / 1500); cm.far = Math.max(cam0[1], dist * 6 + tam * 2);
        ult.cam = [cm.near, cm.far]; cm.updateProjectionMatrix();
      }
      if (clave && sc0 && centro) {
        const sc = clave.shadow.camera, a = Math.max(4 * gp, tam * 0.75);
        clave.target.position.set(centro[0], 0, centro[1]);
        clave.position.copy(clave.target.position).add(off0.clone().multiplyScalar(g));
        sc.left = -a; sc.right = a; sc.top = a; sc.bottom = -a; sc.near = sc0.n * gp; sc.far = Math.max(sc0.f * gp, tam * 6);
        clave.shadow.bias = sc0.b * g; clave.shadow.normalBias = sc0.nb * g; sc.updateProjectionMatrix();
      }
    };
    return res;
  }

  W.VMBiblioteca = {
    definir, crear, mundo, contexto, tema, registrarTema, escenario,
    meta: (id) => (REG[id] ? REG[id].meta : null),
    lista: () => Object.keys(REG),
    temas: TEMAS,
    _fusionar: fusionar,
  };
})();
