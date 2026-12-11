/* BIBLIOTECA · celular — teléfono inteligente genérico sin marca, nivel producto (aguanta un primerísimo plano),
 * con pantalla viva dibujada por código. También construye la tablet (pieza «tablet», formato "tablet").
 * Coordenadas del CUERPO: centro del teléfono, pantalla hacia +z, arriba +y, derecha (vista de frente) +x.
 * Origen de la pieza según `postura` (ver abajo); frente +z. Solo usa V (vm-3d.js); K.U solo para `pov`.
 *
 * const c = VMBiblioteca.crear("celular", {en: V, preset: "sobre_mesa"}).api;
 * Parámetros:
 *   generacion "moderno" (sin marcos, perforación) | "clasico" (marcos arriba/abajo y botón de inicio) | "plegable"
 *     (tipo concha; anima `pliegue`) · color (cuerpo/trasera: nombre de paleta, índice de paleta.carroceria o "#hex";
 *     def. "oscuro") · marco (color del canto metálico; def. metal teñido del cuerpo) · acabado "mate" | "brillante" |
 *     "metalico" · camaraFrontal "perforacion" | "isla" (moderno) · funda (false | true | color) · soporte (en
 *     postura "soporte") · postura: "de_pie" (canto inferior en el origen; no se sostiene sola: úsala para sostenerlo o
 *     colocarlo a mano) | "centro" (origen en el centro; manos y POV) | "boca_arriba" (dorso sobre y = 0; arriba hacia
 *     −z; sin funda queda apenas inclinado sobre el módulo de cámaras, como uno real) | "boca_abajo" | "soporte" (en un
 *     atril, inclinado 16°; el origen es la base del atril) · sombra (sombra de contacto, 0.45) · resolucion (px de
 *     ancho del lienzo de pantalla: 1170 teléfono / 1640 tablet; baja a 540 para celulares lejanos) · luz (luz que la
 *     pantalla echa a lo cercano, 1) · reflejo (reflejo del vidrio de la pantalla, 0.55) · semilla.
 *   pantalla {modo, tema "oscuro"|"claro", acento "#hex" (def. primario del tema), hora "10:24" | t=>texto, fecha,
 *     bateria (%), operador, fondo "aurora"|"atardecer"|"noche"|"#hex", notificaciones [{t, app, titulo, texto, color,
 *     glifo, dura=4.5, vibrar=true, despertar=true}], toques [{t, en:[u,v]}]}. Modos: bloqueo · inicio · chat · llamada ·
 *     feed · mapa · musica · video · grafico · bateria · notas · imagen · personal · apagado.
 *   Opciones por modo (objeto con el nombre del modo; los t son segundos de la escena):
 *     chat {contacto, estado ("en línea"), mensajes:[{t, de:"otro"|"yo", texto, hora, escribiendo (s de «escribiendo…»
 *       antes de t, para "otro"), tecleo (s tecleando en el campo antes de enviar, para "yo")}]}
 *     llamada {contacto, contestar (t o null), colgar (t o null), vibrar=true} · feed {semilla} (desliza con
 *     api.deslizar) · mapa {destino, minutos=12, km=3.4, t0=0, duracion=20 (o api.progreso)} · musica / video {titulo,
 *     artista, duracion (s), t0, transcurrido} · grafico {nombre, valor, tendencia "sube"|"baja", t0, duracion=2.5}
 *     · bateria {nivel=5} · notas {titulo, t0, duracion=6} · imagen {ruta, ajuste "cubrir"|"contener"} · personal
 *     {dibujar(ctx, w, h, t, info)}.
 * api (ANIMABLE con GSAP: VM.tl.to(c, {brillo: .6, duration: .4}, t)):
 *   encendido 0…1 (multiplica el brillo de la pantalla y su luz) · brillo (1) · orientacion 0 vertical … 1 horizontal
 *   (gira el contenido de la pantalla con la animación del sistema) · desplazamiento (pt de scroll del contenido) ·
 *   progreso (null | 0…1: ruta, gráfico, notas, reproducción) · vibracion 0…1 (vibración continua) · pliegue 0 abierto
 *   … 1 cerrado (plegable) · bateria (%).
 * Métodos (registran eventos en función de t; se pueden llamar antes de VM.listo):
 *   cambiar(t, modo, {transicion: "deslizar"|"fundido"|"corte", dur: .35, …opciones del modo}) · encender(t, dur=.25)
 *   · apagar(t, dur=.3) · notificar(t, {app, titulo, texto, color, glifo, dura, vibrar, despertar}) · vibrar(t,
 *   {dur=.9, patron:[on, off]}) · tocar(t, [u, v]) (onda en el punto; u,v 0…1 desde arriba-izquierda de la pantalla en
 *   vertical) · deslizar(t, {dur=.45, distancia (pt; feed: una pantalla), desde:[u,v], hasta:[u,v]}) · dibujar(fn,
 *   {t}) (contenido propio: fn(ctx, w, h, t, info) en unidades lógicas, w = 390 de ancho en el teléfono, 820 en la
 *   tablet; info = {paleta, escala, horizontal}) · imagen(ruta, {t, ajuste}) · sostener(persona, {lado: "D"|"I",
 *   modo: "mirar"|"hablar"|"mostrar", desde, hasta}) (lo pone en la mano de una pieza persona cada cuadro) ·
 *   poseSostener(modo, lado, t) → pose parcial para persona.pose (brazo y cabeza) · pov(U, opcionesManosPOV) → res de
 *   U.manosPOV con este teléfono (plano subjetivo con manos) · aMundo([x,y,z]) punto del cuerpo → mundo.
 *   agarre {mano: {pos, arriba}, oreja, pulgar, pantalla: {ancho, alto, centro}} (coordenadas del cuerpo) · medidas
 *   {ancho, alto, grosor, pantalla: [ancho, alto], conFunda: [ancho, alto, grosor]} · partes {cuerpo, pantalla,
 *   camaras, botones, funda, soporte, luz} · textura (CanvasTexture de la pantalla).
 * Física: la vibración desplaza de verdad el cuerpo (temblor de alta frecuencia; sobre una superficie además
 * avanza y gira un poco mientras vibra; en la mano solo tiembla). Determinista: todo es función de t.
 */
VMBiblioteca.definir("celular", /*META*/{
  "id": "celular",
  "nombre": "Celular",
  "categoria": "objetos",
  "etiquetas": ["celular", "telefono", "movil", "smartphone", "pantalla", "chat", "mensaje", "notificacion", "llamada", "redes", "mapa", "musica", "bolsa", "bateria", "vibrar", "plegable", "pov"],
  "descripcion": "Teléfono inteligente genérico a escala real con canto metálico, vidrio con reflejo, cámaras, botones y puertos, y pantalla viva con contenidos animables (bloqueo, notificación, chat, llamada, feed, mapa, música, gráfico, batería), vibración física, toque y deslizar; se sostiene en la mano de una persona o en plano POV.",
  "dimensiones": {"ancho": 0.0716, "alto": 0.1496, "fondo": 0.0079, "nota": "moderno; clasico 7,06 × 14,05 × 0,88 cm; plegable abierto 7,18 × 16,6 × 0,69 cm"},
  "apoyo": "según postura: de_pie = centro del canto inferior; boca_arriba/boca_abajo = centro del dorso/cara sobre y = 0; soporte = base del atril; centro = centro del cuerpo. Pantalla hacia +z",
  "requiere": [],
  "motor": ["vm-3d.js"],
  "parametros": {
    "generacion": {"defecto": "moderno", "tipo": "texto", "opciones": ["moderno", "clasico", "plegable"]},
    "color": {"defecto": "oscuro", "tipo": "color|indice", "doc": "paleta.carroceria"},
    "marco": {"defecto": null, "tipo": "color"},
    "acabado": {"defecto": "mate", "tipo": "texto", "opciones": ["mate", "brillante", "metalico"]},
    "camaraFrontal": {"defecto": "perforacion", "tipo": "texto", "opciones": ["perforacion", "isla"]},
    "funda": {"defecto": false, "tipo": "booleano|color"},
    "postura": {"defecto": "de_pie", "tipo": "texto", "opciones": ["de_pie", "centro", "boca_arriba", "boca_abajo", "soporte"]},
    "sombra": {"defecto": 0.45, "tipo": "numero"},
    "pliegue": {"defecto": 0, "tipo": "numero 0-1"},
    "resolucion": {"defecto": null, "tipo": "numero"},
    "luz": {"defecto": 1, "tipo": "numero"},
    "reflejo": {"defecto": 0.55, "tipo": "numero"},
    "encendido": {"defecto": 1, "tipo": "numero 0-1"},
    "semilla": {"defecto": 3, "tipo": "numero"},
    "formato": {"defecto": "telefono", "tipo": "texto", "opciones": ["telefono", "tablet"], "doc": "lo usa la pieza tablet"},
    "lapiz": {"defecto": false, "tipo": "booleano|texto", "doc": "solo tablet: true | \"lado\" | \"mesa\""},
    "horizontal": {"defecto": false, "tipo": "booleano", "doc": "aparato girado 90° (contenido en horizontal)"},
    "pantalla": {"defecto": {"modo": "bloqueo", "tema": "oscuro"}, "tipo": "objeto"},
    "chat": {"defecto": {}, "tipo": "objeto"},
    "llamada": {"defecto": {}, "tipo": "objeto"},
    "feed": {"defecto": {}, "tipo": "objeto"},
    "mapa": {"defecto": {}, "tipo": "objeto"},
    "musica": {"defecto": {}, "tipo": "objeto"},
    "video": {"defecto": {}, "tipo": "objeto"},
    "grafico": {"defecto": {}, "tipo": "objeto"},
    "bateria": {"defecto": {}, "tipo": "objeto"},
    "notas": {"defecto": {}, "tipo": "objeto"},
    "imagen": {"defecto": {}, "tipo": "objeto"}
  },
  "variantes": ["moderno", "clasico", "plegable"],
  "presets": {
    "moderno": {"generacion": "moderno", "acabado": "mate", "postura": "soporte"},
    "clasico": {"generacion": "clasico", "color": "claro", "acabado": "brillante", "postura": "soporte", "pantalla": {"tema": "claro"}},
    "en_mano": {"postura": "centro", "funda": false},
    "sobre_mesa": {"postura": "boca_arriba", "pantalla": {"modo": "bloqueo"}},
    "pov": {"postura": "centro", "pantalla": {"modo": "chat"}}
  },
  "animaciones": ["encendido", "brillo", "orientacion", "desplazamiento", "progreso", "vibracion", "pliegue", "cambiar", "notificar", "vibrar", "tocar", "deslizar", "sostener"],
  "muestras": [
    {"titulo": "moderno · bloqueo + notificación", "opciones": {"preset": "moderno", "pantalla": {"notificaciones": [{"t": -1, "app": "Mensajes", "titulo": "Sofía", "texto": "¿Llegas a las ocho? Ya estamos todos acá."}]}}, "vista": {"az": 22, "el": 9}},
    {"titulo": "chat (oscuro)", "opciones": {"preset": "moderno", "color": 1, "acabado": "brillante", "pantalla": {"modo": "chat"}, "chat": {"mensajes": [{"t": -9, "de": "otro", "texto": "¿Viste lo que pasó hoy?"}, {"t": -8, "de": "yo", "texto": "No, ¿qué cosa?"}, {"t": -7, "de": "otro", "texto": "Se cortó la luz en todo el barrio"}, {"t": -6, "de": "otro", "texto": "Y nadie sabe por qué 😶"}, {"t": -5, "de": "yo", "texto": "Voy saliendo, te aviso"}, {"t": 2, "de": "otro", "texto": "ok", "escribiendo": 3}]}}, "vista": {"az": -18, "el": 8}},
    {"titulo": "trasera · cámaras", "opciones": {"preset": "moderno", "color": 4, "acabado": "mate"}, "vista": {"az": 200, "el": 14}},
    {"titulo": "clásico · llamada entrante", "opciones": {"preset": "clasico", "pantalla": {"modo": "llamada", "tema": "claro"}, "llamada": {"contacto": "Mamá"}}, "vista": {"az": 28, "el": 10}},
    {"titulo": "sobre la mesa · notificación", "opciones": {"preset": "sobre_mesa", "color": 2, "pantalla": {"notificaciones": [{"t": -2, "app": "Banco", "titulo": "Transferencia recibida", "texto": "Recibiste $45.000 de Martín R.", "color": "#2fb36b", "glifo": "dinero"}]}}, "vista": {"az": 10, "el": 58}},
    {"titulo": "funda · mapa", "opciones": {"preset": "moderno", "funda": "#c4553c", "pantalla": {"modo": "mapa", "tema": "claro"}, "mapa": {"destino": "Plaza Central", "t0": -8, "duracion": 20}}, "vista": {"az": 24, "el": 10}},
    {"titulo": "feed · música", "opciones": {"preset": "moderno", "color": 6, "acabado": "metalico", "pantalla": {"modo": "musica"}, "musica": {"titulo": "Luces de la ciudad", "artista": "Los Faros", "t0": -40}}, "vista": {"az": -26, "el": 10}},
    {"titulo": "plegable · entreabierto", "opciones": {"generacion": "plegable", "color": 7, "acabado": "brillante", "postura": "boca_arriba", "pliegue": 0.42, "pantalla": {"modo": "grafico"}, "grafico": {"t0": -9}}, "vista": {"az": 35, "el": 26}}
  ]
}/*FIN_META*/, function (K, op) {
  const { THREE, V } = K, G = K.G, T = K.tema, PI = Math.PI;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sat = (x) => clamp(x, 0, 1), lerp = (a, b, u) => a + (b - a) * u;
  const suave = (u) => { u = sat(u); return u * u * (3 - 2 * u); };
  const sal3 = (u) => 1 - Math.pow(1 - sat(u), 3);
  const salExpo = (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * sat(u)));
  const pop = (u) => { u = sat(u); return u >= 1 ? 1 : 1 - Math.exp(-7 * u) * Math.cos(8.5 * u); };
  const fisico = T.tipo === "fisico";
  const tablet = op.formato === "tablet";
  const semilla = op.semilla | 0;
  const H_ = (n, s) => K.hash(n, semilla * 131 + (s | 0));

  // ------------------------------------------------------------------ fuente de pantalla (local, sin red)
  const FUENTE = '"Inter", "Figtree", "Segoe UI", system-ui, sans-serif';
  try {
    let hay = false;
    document.fonts.forEach((f) => { if (f.family.replace(/"/g, "") === "Inter") hay = true; });
    if (!hay && VMBiblioteca.__raizCelular && window.FontFace) {
      const ff = new FontFace("Inter", `url("${VMBiblioteca.__raizCelular}assets/fonts/Inter-Variable.ttf")`, { weight: "100 900" });
      document.fonts.add(ff); ff.load().catch(() => {});
    }
  } catch (e) { /* sin FontFace: queda la fuente del sistema */ }
  const F = (peso, tam) => `${peso} ${tam}px ${FUENTE}`;

  // ------------------------------------------------------------------ medidas por generación
  const GEN = {
    moderno: { W: 0.0716, H: 0.1496, D: 0.0079, R: 0.0118, bv: 0.0011, bis: [0.0017, 0.0017, 0.0017, 0.0017], Rd: 0.0098, frontal: op.camaraFrontal === "isla" ? "isla" : "perforacion", trasera: "triple" },
    clasico: { W: 0.0706, H: 0.1405, D: 0.0088, R: 0.0104, bv: 0.0026, bis: [0.0036, 0.0036, 0.0122, 0.0138], Rd: 0.0012, frontal: "marco", trasera: "doble", inicio: true },
    plegable: { W: 0.0718, H: 0.166, D: 0.0069, R: 0.0098, bv: 0.0009, bis: [0.0016, 0.0016, 0.0016, 0.0016], Rd: 0.0082, frontal: "perforacion", trasera: "doble", plegable: true },
    tablet: { W: 0.1785, H: 0.2475, D: 0.0061, R: 0.0185, bv: 0.001, bis: [0.0085, 0.0085, 0.0085, 0.0085], Rd: 0.0125, frontal: "marco", trasera: "simple" },
  };
  const gen = tablet ? "tablet" : GEN[op.generacion] ? op.generacion : "moderno";
  if (!tablet && !GEN[op.generacion]) console.warn(`[celular] generación «${op.generacion}» desconocida; se usa moderno`);
  const M = GEN[gen];
  const W = M.W, Hh = M.H, D = M.D, R = M.R;
  const [bisL, bisR, bisT, bisB] = M.bis;          // izquierda, derecha, arriba, abajo (vidrio → pantalla)
  const GI = 0.00035, GB = 0.00045, GT = 0.0005;    // inserción del vidrio, bisel y espesor
  const zF = D / 2 + 0.00015;                       // cara del vidrio frontal
  const zD = zF + 0.00006;                          // pantalla
  const Wd = W - 2 * GI - bisL - bisR, Hd = Hh - 2 * GI - bisT - bisB;
  const cyD = (bisB - bisT) / 2;                    // centro vertical de la pantalla
  const plegable = !!M.plegable;

  // ------------------------------------------------------------------ materiales (del tema)
  const cCuerpo = K.color(op.color === undefined || op.color === null ? "oscuro" : op.color, "carroceria");
  const blanco = new THREE.Color(1, 1, 1);
  const cMarco = op.marco ? K.color(op.marco, "carroceria") : K.color("metal").lerp(cCuerpo, op.acabado === "metalico" ? 0.7 : 0.42);
  const acabado = ["mate", "brillante", "metalico"].includes(op.acabado) ? op.acabado : "mate";
  const mMarco = K.mat("metal", cMarco, { roughness: acabado === "brillante" ? 0.13 : acabado === "metalico" ? 0.36 : 0.26 });
  const mTrasera = acabado === "brillante" ? K.mat("pintura", cCuerpo, { roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.03 })
    : acabado === "metalico" ? K.mat("metal", cCuerpo.clone().lerp(blanco, 0.08), { roughness: 0.4, metalness: 0.92 })
    : K.mat("plastico", cCuerpo, { roughness: 0.46, clearcoat: 0.55, clearcoatRoughness: 0.5 });
  const mModulo = acabado === "mate" ? K.mat("pintura", cCuerpo, { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }) : K.mat("plastico", cCuerpo.clone().multiplyScalar(0.9), { roughness: 0.42, clearcoat: 0.5 });
  const mVidrio = K.mat("vidrio", "#040506", { roughness: 0.04, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 });
  const mNegroBrillo = K.mat("vidrio", "#010101", { roughness: 0.08, metalness: 0 });
  const mHueco = K.mat("mate", "#050506");
  const mHuecoGris = K.mat("mate", "#17181b");
  const mAntena = K.mat("plastico", cMarco.clone().multiplyScalar(0.3), { roughness: 0.7, clearcoat: 0 });
  const mAnillo = K.mat("metal", cMarco.clone().lerp(new THREE.Color(0x222222), 0.25), { roughness: 0.22 });

  // ------------------------------------------------------------------ formas
  // Rectángulo de esquinas continuas (superelipse: la curvatura nace en cero, como los teléfonos reales).
  // esq: [inf-izq, inf-der, sup-der, sup-izq] (true = redondeada)
  function forma(w, h, r, esq, agujero) {
    const s = agujero ? new THREE.Path() : new THREE.Shape();
    esq = esq || [1, 1, 1, 1];
    r = Math.max(0.00005, Math.min(r, w / 2, h / 2));
    const n = K.segmentos(14), k = 2.75, x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
    const pts = [];
    const esquina = (cx, cy, a0, px, py, si) => {
      if (!si) { pts.push([px, py]); return; }
      for (let i = 0; i <= n; i++) {
        const a = a0 + (PI / 2) * (i / n), ca = Math.cos(a), sa = Math.sin(a);
        pts.push([cx + r * Math.sign(ca) * Math.pow(Math.abs(ca), 2 / k), cy + r * Math.sign(sa) * Math.pow(Math.abs(sa), 2 / k)]);
      }
    };
    esquina(x0 + r, y0 + r, PI, x0, y0, esq[0]);
    esquina(x1 - r, y0 + r, 1.5 * PI, x1, y0, esq[1]);
    esquina(x1 - r, y1 - r, 0, x1, y1, esq[2]);
    esquina(x0 + r, y1 - r, PI / 2, x0, y1, esq[3]);
    if (agujero) pts.reverse();
    pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
    if (!agujero) s.closePath();
    return s;
  }
  const capsula = (w, h) => forma(w, h, Math.min(w, h) / 2 * 1.08);
  function placaPlana(shape, mat, sombra) {          // ShapeGeometry con UV 0…1
    const geo = new THREE.ShapeGeometry(shape, 1);
    geo.computeBoundingBox();
    const b = geo.boundingBox, p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y));
    return K.malla(geo, mat, !!sombra);
  }
  function extruir(shape, prof, bisel, mat, sombra) {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: prof, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelSegments: K.segmentos(4), curveSegments: 2 });
    return K.malla(geo, mat, sombra !== false);
  }
  // losa de teléfono (canto + vidrio + trasera) centrada; esq como en forma()
  function losa(padre, w, h, d, r, esq, conPantalla) {
    const bv = Math.min(M.bv, d * 0.32);
    const marco = extruir(forma(w - 2 * bv, h - 2 * bv, Math.max(r - bv, 0.0003), esq), d - 2 * bv, bv, mMarco);
    marco.geometry.translate(0, 0, -(d - 2 * bv) / 2); padre.add(marco);
    const sh = (ins) => forma(w - 2 * ins, h - 2 * ins, Math.max(r - ins, 0.0003), esq);
    if (conPantalla) {
      const vid = extruir(sh(GI + GB), GT, GB, mVidrio, false);
      vid.geometry.translate(0, 0, d / 2 + 0.00015 - GT - GB); padre.add(vid);
    }
    const tr = extruir(sh(GI + GB), GT, GB, mTrasera, false);
    tr.geometry.translate(0, 0, -d / 2 - 0.0001 + GB); padre.add(tr);
    if (!conPantalla) {  // cara frontal sin pantalla (plegable cerrado: no hay)
      const vid = extruir(sh(GI + GB), GT, GB, mTrasera, false); vid.geometry.translate(0, 0, d / 2 + 0.0001 - GT - GB); padre.add(vid);
    }
    return marco;
  }

  // ------------------------------------------------------------------ jerarquía
  const raiz = new THREE.Group(); raiz.name = tablet ? "tablet" : "celular";
  const postura = new THREE.Group(); raiz.add(postura);
  const vibra = new THREE.Group(); postura.add(vibra);
  const giro = new THREE.Group(); vibra.add(giro);
  const cuerpo = new THREE.Group(); cuerpo.name = "cuerpo"; giro.add(cuerpo);
  const horizontal = !!op.horizontal;
  if (horizontal) giro.rotation.z = PI / 2;          // de frente: el canto superior queda a la izquierda
  const partes = { cuerpo, camaras: [], botones: [], funda: null, soporte: null };

  // ------------------------------------------------------------------ pantalla viva (lienzo)
  const LW = tablet ? 820 : 390;
  const LH = Math.round(LW * Hd / Wd);
  const RW = Math.round(clamp(op.resolucion || (tablet ? 1640 : 1170), 256, 2400));
  const RH = Math.round(RW * Hd / Wd), ESC = RW / LW;
  let construido = false;          // el lienzo se pinta en la creación, antes de que exista el estado
  const tex = V.texturaViva(RW, RH, (c, w, h, t) => (construido ? dibujarPantalla(c, w, h, t) : (c.fillStyle = "#000", c.fillRect(0, 0, w, h))));
  tex.anisotropy = Math.max(8, V.renderer && V.renderer.capabilities ? V.renderer.capabilities.getMaxAnisotropy() : 8);
  tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  const matPantalla = fisico
    ? new THREE.MeshPhysicalMaterial({ color: 0x010204, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.035, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1 })
    : new THREE.MeshStandardMaterial({ color: 0x010204, roughness: 0.18, metalness: 0.1, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1 });
  matPantalla.envMapIntensity = op.reflejo === undefined ? 0.55 : op.reflejo;

  // ------------------------------------------------------------------ cuerpo
  let mitadSup = null, bisagra = null, pivSup = null, lomo = null, pantallaExt = null;
  const pantallas = [];
  if (!plegable) {
    losa(cuerpo, W, Hh, D, R, null, true);
    const pd = placaPlana(forma(Wd, Hd, M.Rd), matPantalla); pd.position.set((bisL - bisR) / 2, cyD, zD); cuerpo.add(pd); pantallas.push(pd);
  } else {
    // concha: dos mitades; la superior gira sobre la línea frontal del pliegue (pantallas hacia adentro)
    const hm = Hh / 2 - 0.0002;
    const inf = new THREE.Group(); inf.position.y = -Hh / 4; cuerpo.add(inf);
    losa(inf, W, hm, D, R, [1, 1, 0, 0], true);
    pivSup = new THREE.Group(); pivSup.position.set(0, 0, D / 2 + 0.0006); cuerpo.add(pivSup);
    mitadSup = new THREE.Group(); mitadSup.position.set(0, Hh / 4, -(D / 2 + 0.0006)); pivSup.add(mitadSup);
    losa(mitadSup, W, hm, D, R, [0, 0, 1, 1], true);
    const hd2 = Hd / 2 - 0.0002;
    const p1 = placaPlana(forma(Wd, hd2, M.Rd, [1, 1, 0, 0]), matPantalla); p1.position.set(0, -hd2 / 2 + 0.0002 - Hh / 4 + Hh / 4, zD);
    // UV: mitad inferior del lienzo
    const ajustarUV = (m, v0, v1) => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, v0 + uv.getY(i) * (v1 - v0)); };
    ajustarUV(p1, 0, 0.5 - 0.0002 / Hd); p1.position.set(0, -hd2 / 2 - 0.0002, zD); cuerpo.add(p1);
    const p2 = placaPlana(forma(Wd, hd2, M.Rd, [0, 0, 1, 1]), matPantalla); ajustarUV(p2, 0.5 + 0.0002 / Hd, 1);
    p2.position.set(0, hd2 / 2 + 0.0002 - Hh / 4, zD); mitadSup.add(p2);
    pantallas.push(p1, p2);
    // pliegue apenas visible
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(Wd, 0.0005), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
    pl.position.set(0, 0, zD + 0.00003); cuerpo.add(pl);
    // lomo de la bisagra (se rehace por tramos de ángulo)
    lomo = new THREE.Group(); cuerpo.add(lomo); lomo.position.set(0, 0, D / 2 + 0.0006);
    // pantalla exterior en el dorso de la mitad superior
    const texExt = V.texturaViva(420, 420, (c, w, h, t) => (construido ? dibujarExterior(c, w, h, t) : c.clearRect(0, 0, w, h)));
    const mExt = new THREE.MeshPhysicalMaterial({ color: 0x010204, roughness: 0.06, clearcoat: 1, emissive: 0xffffff, emissiveMap: texExt, emissiveIntensity: 1 });
    pantallaExt = placaPlana(forma(0.03, 0.03, 0.0065), mExt); pantallaExt.rotation.y = PI;
    pantallaExt.position.set(-0.009, Hh / 4 - 0.022, -D / 2 - 0.0002); mitadSup.add(pantallaExt);
    pantallaExt.material.envMapIntensity = 0.5;
  }
  partes.pantalla = pantallas[0];

  // detalles frontales
  const yTopVidrio = Hh / 2 - GI;
  const frente = plegable ? mitadSup : cuerpo;
  const offFrente = plegable ? -Hh / 4 : 0;   // y de la mitad superior respecto del cuerpo
  if (M.frontal === "perforacion" || M.frontal === "isla") {
    const yc = cyD + Hd / 2 - (tablet ? 0.006 : 0.0052) + offFrente;
    if (M.frontal === "isla") {
      const isla = placaPlana(capsula(0.0118, 0.0035), mNegroBrillo); isla.position.set(0, yc + 0.0002, zD + 0.00004); frente.add(isla);
      const lente = placaPlana(forma(0.0016, 0.0016, 0.0008), K.mat("vidrio", "#0b1020", { roughness: 0.02 })); lente.position.set(0.0034, yc + 0.0002, zD + 0.00006); frente.add(lente);
    } else {
      const ag = placaPlana(forma(0.0034, 0.0034, 0.0017), mNegroBrillo); ag.position.set(0, yc, zD + 0.00004); frente.add(ag);
      const lente = placaPlana(forma(0.0016, 0.0016, 0.0008), K.mat("vidrio", "#0b1428", { roughness: 0.02 })); lente.position.set(0, yc, zD + 0.00006); frente.add(lente);
    }
    // auricular: ranura en el borde superior del vidrio
    const aur = placaPlana(capsula(tablet ? 0.0001 : 0.0108, 0.00055), mHuecoGris); aur.position.set(0, yTopVidrio - 0.0008 + offFrente, zF + 0.00003); frente.add(aur);
  } else {
    // marco: cámara y auricular en el bisel superior
    const yb = Hh / 2 - GI - bisT / 2 + offFrente;
    if (!tablet) {
      const aur = placaPlana(capsula(0.0112, 0.0016), mHuecoGris); aur.position.set(0, yb + 0.0006, zF + 0.00003); frente.add(aur);
      const rej = V.textura(128, 32, (c, w, h) => { c.fillStyle = "#1b1c1f"; c.fillRect(0, 0, w, h); c.fillStyle = "#060607"; for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(4 + i * 4.8 + (j % 2) * 2.4, 5 + j * 7.5, 1.5, 0, 7); c.fill(); } });
      aur.material = K.mat("mate", "#ffffff", { map: rej }); aur.position.z += 0.00001;
      const cam = placaPlana(forma(0.0032, 0.0032, 0.0016), mNegroBrillo); cam.position.set(-0.0115, yb + 0.0006, zF + 0.00004); frente.add(cam);
      const sen = placaPlana(forma(0.0018, 0.0018, 0.0009), mHueco); sen.position.set(0.012, yb + 0.0006, zF + 0.00004); frente.add(sen);
    } else {
      const cam = placaPlana(forma(0.0032, 0.0032, 0.0016), mNegroBrillo); cam.position.set(0, yb, zF + 0.00004); frente.add(cam);
    }
    if (M.inicio) {
      const yi = -Hh / 2 + GI + bisB / 2;
      const aro = new THREE.Mesh(new THREE.RingGeometry(0.0049, 0.0055, K.segmentos(48)), mAnillo); aro.position.set(0, yi, zF + 0.00003); cuerpo.add(aro);
      const boton = placaPlana(forma(0.0098, 0.0098, 0.0049), K.mat("vidrio", "#0a0b0d", { roughness: 0.1 })); boton.position.set(0, yi, zF + 0.00002); cuerpo.add(boton);
    }
  }

  // ------------------------------------------------------------------ módulo trasero de cámaras
  const texLente = V.textura(256, 256, (c, w, h) => {
    const cx = w / 2;
    c.fillStyle = "#020203"; c.fillRect(0, 0, w, h);
    let g = c.createRadialGradient(cx, cx, 0, cx, cx, w / 2);
    g.addColorStop(0, "#05060a"); g.addColorStop(0.42, "#0b0f1c"); g.addColorStop(0.55, "#1d1f3e"); g.addColorStop(0.62, "#0a0b12");
    g.addColorStop(0.8, "#121318"); g.addColorStop(0.86, "#2c2e33"); g.addColorStop(0.9, "#0b0b0d"); g.addColorStop(1, "#020203");
    c.fillStyle = g; c.beginPath(); c.arc(cx, cx, w / 2, 0, 7); c.fill();
    g = c.createRadialGradient(cx * 0.82, cx * 0.78, 0, cx, cx, w * 0.3);
    g.addColorStop(0, "rgba(120,90,220,0.55)"); g.addColorStop(0.5, "rgba(40,90,160,0.25)"); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(160,170,190,0.18)"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cx, w * 0.33, 0, 7); c.stroke();
    c.fillStyle = "rgba(255,255,255,0.5)"; c.beginPath(); c.ellipse(cx * 0.72, cx * 0.66, w * 0.05, w * 0.03, -0.6, 0, 7); c.fill();
  });
  const texFlash = V.textura(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "#fff6d8"); g.addColorStop(0.55, "#efe0b0"); g.addColorStop(0.8, "#c9b98a"); g.addColorStop(1, "#8b8370");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(120,100,60,0.5)"; c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.arc(w / 2, h / 2, i * w * 0.12, 0, 7); c.stroke(); }
  });
  const mLente = fisico ? new THREE.MeshPhysicalMaterial({ map: texLente, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.01 }) : new THREE.MeshStandardMaterial({ map: texLente, roughness: 0.15 });
  const mFlash = fisico ? new THREE.MeshPhysicalMaterial({ map: texFlash, roughness: 0.15, clearcoat: 1, emissive: 0xfff2d0, emissiveIntensity: 0 }) : new THREE.MeshStandardMaterial({ map: texFlash, roughness: 0.3, emissive: 0xfff2d0, emissiveIntensity: 0 });
  const trasero = plegable ? mitadSup : cuerpo;
  const zB = -D / 2 - 0.0001;                       // cara trasera
  function lente(padre, x, y, z0, r, alto) {
    const g = new THREE.Group(); g.position.set(x, y, z0); padre.add(g);
    const aro = K.malla(new THREE.CylinderGeometry(r, r * 1.02, alto, K.segmentos(48)), mAnillo); aro.rotation.x = PI / 2; aro.position.z = -alto / 2; g.add(aro);
    const bis = K.malla(new THREE.TorusGeometry(r * 0.93, r * 0.07, 8, K.segmentos(48)), mAnillo, false); bis.position.z = -alto; g.add(bis);
    const vid = placaPlana(forma(r * 1.72, r * 1.72, r * 0.86), mLente); vid.rotation.y = PI; vid.position.z = -alto - 0.00004; g.add(vid);
    partes.camaras.push(g);
    return g;
  }
  if (M.trasera === "triple") {
    const m = 0.0335, cx = W / 2 - 0.0031 - m / 2, cy = Hh / 2 - 0.0031 - m / 2, hp = 0.0011;
    const base = extruir(forma(m - 0.0008, m - 0.0008, 0.0076), hp, 0.0004, mModulo);
    base.geometry.translate(0, 0, -hp - 0.0004); base.position.set(cx, cy, zB + 0.0003); cuerpo.add(base);
    const zp = zB - hp - 0.0004, s = 0.0085, rl = 0.0066;
    lente(cuerpo, cx + s * 0.92, cy + s, zp, rl, 0.0013);
    lente(cuerpo, cx + s * 0.92, cy - s, zp, rl, 0.0013);
    lente(cuerpo, cx - s * 0.85, cy, zp, rl, 0.0013);
    const fl = placaPlana(forma(0.0042, 0.0042, 0.0021), mFlash); fl.rotation.y = PI; fl.position.set(cx - s * 0.95, cy + s * 1.08, zp - 0.00003); cuerpo.add(fl);
    const mic = placaPlana(forma(0.0011, 0.0011, 0.00055), mHueco); mic.rotation.y = PI; mic.position.set(cx - s * 0.95, cy - s * 1.1, zp - 0.00003); cuerpo.add(mic);
    const lid = placaPlana(forma(0.0034, 0.0034, 0.0017), mNegroBrillo); lid.rotation.y = PI; lid.position.set(cx - s * 0.2, cy - s * 1.15, zp - 0.00003); cuerpo.add(lid);
    partes.flash = fl;
  } else if (M.trasera === "doble") {
    const ox = plegable ? 0.0175 : W / 2 - 0.0105, oy = plegable ? Hh / 4 - 0.011 : Hh / 2 - 0.0105, rl = plegable ? 0.0048 : 0.0042;
    const isla = extruir(capsula(rl * 2 + 0.0034, rl * 4 + 0.0062), 0.0006, 0.0003, mModulo);
    isla.geometry.translate(0, 0, -0.0009); isla.position.set(ox, oy - rl - 0.0012, zB + 0.0002); trasero.add(isla);
    lente(trasero, ox, oy, zB - 0.0007, rl, 0.0007);
    lente(trasero, ox, oy - 2 * rl - 0.0022, zB - 0.0007, rl, 0.0007);
    const fl = placaPlana(forma(0.0036, 0.0036, 0.0018), mFlash); fl.rotation.y = PI; fl.position.set(ox - rl - 0.0042, oy - 0.0004, zB - 0.00003); trasero.add(fl);
    partes.flash = fl;
  } else {
    const ox = W / 2 - 0.013, oy = Hh / 2 - 0.013, b = 0.0145;
    const base = extruir(forma(b, b, 0.004), 0.0006, 0.0003, mModulo); base.geometry.translate(0, 0, -0.0009); base.position.set(ox, oy, zB + 0.0002); cuerpo.add(base);
    lente(cuerpo, ox + 0.0022, oy + 0.0022, zB - 0.0007, 0.0034, 0.0008);
    const fl = placaPlana(forma(0.0026, 0.0026, 0.0013), mFlash); fl.rotation.y = PI; fl.position.set(ox - 0.0035, oy - 0.0035, zB - 0.0004); cuerpo.add(fl);
    partes.flash = fl;
  }

  // ------------------------------------------------------------------ botones, puertos, rejillas, antenas
  const zC = 0;           // centro del canto
  function boton(lado, y, largo, padre) {
    const b = K.malla(V.caja(0.0014, largo, tablet ? 0.0026 : 0.0028, { radio: 0.0006 }).geometry, mMarco);
    b.position.set(lado * (W / 2 + 0.00005), y, zC); (padre || cuerpo).add(b); partes.botones.push(b); return b;
  }
  function botonArriba(x, largo) {
    const b = K.malla(V.caja(largo, 0.0014, 0.0026, { radio: 0.0006 }).geometry, mMarco);
    b.position.set(x, Hh / 2 + 0.00005, zC); cuerpo.add(b); partes.botones.push(b); return b;
  }
  const yb0 = plegable ? -Hh / 4 : 0;
  if (gen === "moderno") { boton(1, 0.026, 0.017); boton(-1, 0.047, 0.0065); boton(-1, 0.0305, 0.011); boton(-1, 0.0165, 0.011); }
  else if (gen === "clasico") { boton(1, 0.036, 0.011); boton(-1, 0.038, 0.009); boton(-1, 0.025, 0.009); }
  else if (plegable) { boton(1, yb0 + 0.018, 0.016); boton(1, yb0 + 0.04, 0.012 * 1.6); }
  else { botonArriba(W / 2 - 0.028, 0.02); boton(1, Hh / 2 - 0.03, 0.011); boton(1, Hh / 2 - 0.045, 0.011); }
  // cara inferior: puerto, rejillas y micrófono (decales sobre y = -H/2)
  function decalInferior(shape, x, mat, y, z) {
    const m = placaPlana(shape, mat); m.rotation.x = PI / 2; m.position.set(x, (y === undefined ? -Hh / 2 : y) - 0.00004, z || 0); cuerpo.add(m); return m;
  }
  function decalSuperior(shape, x, mat) {
    const m = placaPlana(shape, mat); m.rotation.x = -PI / 2; m.position.set(x, Hh / 2 + 0.00004, 0); cuerpo.add(m); return m;
  }
  const yInf = -Hh / 2;
  decalInferior(capsula(0.0086, 0.0026), 0, mHuecoGris);
  decalInferior(capsula(0.0072, 0.0013), 0, mHueco).position.y -= 0.00002;
  decalInferior(capsula(0.0058, 0.0005), 0, K.mat("plastico", "#2b2c30")).position.y -= 0.00004;
  const nAg = tablet ? 0 : 6;
  for (let i = 0; i < nAg; i++) {
    for (const s of [1, -1]) decalInferior(forma(0.00095, 0.00095, 0.00048), s * (0.0085 + i * 0.0018), mHueco);
  }
  if (gen === "clasico") decalInferior(forma(0.0036, 0.0036, 0.0018), -0.0215, mHuecoGris);
  if (tablet) for (const s of [1, -1]) for (let i = 0; i < 5; i++) {
    const m = placaPlana(forma(0.0009, 0.0009, 0.00045), mHueco); m.rotation.y = s * PI / 2; m.position.set(s * (W / 2 + 0.00004), -Hh / 2 + 0.018 + i * 0.0019, 0); cuerpo.add(m);
  }
  if (!plegable) decalSuperior(forma(0.0009, 0.0009, 0.00045), 0.012, mHueco);
  // antenas: franjas finas que cruzan el canto
  const fondoCanto = D - 2 * Math.min(M.bv, D * 0.32) - 0.0002;
  function antenaLado(s, y) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(fondoCanto, 0.0011), mAntena); m.rotation.y = s * PI / 2; m.position.set(s * (W / 2 + 0.00003), y, 0); cuerpo.add(m);
  }
  function antenaTope(s, x) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.0011, fondoCanto), mAntena); m.rotation.x = -s * PI / 2; m.position.set(x, s * (Hh / 2 + 0.00003), 0); cuerpo.add(m);
  }
  if (!plegable) {
    const ya = Hh / 2 - (tablet ? 0.02 : 0.012);
    for (const s of [1, -1]) { antenaLado(s, ya); antenaLado(s, -ya); antenaTope(1, s * (W / 2 - (tablet ? 0.03 : 0.0135))); antenaTope(-1, s * (W / 2 - (tablet ? 0.03 : 0.0135))); }
  }

  // ------------------------------------------------------------------ funda
  const conFunda = !!op.funda && !plegable;
  const CF = tablet ? 0.0016 : 0.0012;                 // espesor de la funda
  if (conFunda) {
    const cFunda = K.color(op.funda === true ? "neutro" : op.funda, "ropa");
    const mF = K.mat("plastico", cFunda, { roughness: 0.78, clearcoat: 0.08, clearcoatRoughness: 0.8 });
    const gF = new THREE.Group(); cuerpo.add(gF); partes.funda = gF;
    const b = 0.00045;
    // anillo lateral
    const anillo = forma(W + 2 * CF - 2 * b, Hh + 2 * CF - 2 * b, R + CF - b);
    anillo.holes.push(forma(W + 2 * b + 0.0001, Hh + 2 * b + 0.0001, R + b, null, true));
    const mA = extruir(anillo, D + 0.0002 - 2 * b, b, mF); mA.geometry.translate(0, 0, -(D + 0.0002 - 2 * b) / 2); gF.add(mA);
    // labio frontal que cubre el borde del vidrio
    const labio = forma(W + 2 * CF - 2 * b, Hh + 2 * CF - 2 * b, R + CF - b);
    labio.holes.push(forma(W - 0.0012 + 2 * b, Hh - 0.0012 + 2 * b, R - 0.0006 + b, null, true));
    const mL = extruir(labio, 0.0003, b, mF, false); mL.geometry.translate(0, 0, D / 2 + b - 0.0001); gF.add(mL);
    // dorso con hueco para las cámaras
    const dorso = forma(W + 2 * CF - 2 * b, Hh + 2 * CF - 2 * b, R + CF - b);
    if (M.trasera === "triple") {
      const m = 0.0335, cx = W / 2 - 0.0031 - m / 2, cy = Hh / 2 - 0.0031 - m / 2, hm = m + 0.0016;
      const pts = forma(hm, hm, 0.0084, null, true).getPoints().map((p) => new THREE.Vector2(p.x + cx, p.y + cy));
      dorso.holes.push(new THREE.Path(pts));
      const aro = forma(hm + 0.0022, hm + 0.0022, 0.0095); aro.holes.push(forma(hm + 0.0001, hm + 0.0001, 0.0084, null, true));
      const mR = extruir(aro, 0.0009, 0.0003, mF); mR.position.set(cx, cy, zB - CF - 0.0011); gF.add(mR);
    } else if (M.trasera === "doble") {
      const ox = W / 2 - 0.0105, oy = Hh / 2 - 0.0105, rl = 0.0042;
      const pts = capsula(rl * 2 + 0.0055 + 0.009, rl * 4 + 0.0085).getPoints().reverse().map((p) => new THREE.Vector2(p.x + ox - 0.004, p.y + oy - rl - 0.0012));
      dorso.holes.push(new THREE.Path(pts));
    } else {
      const ox = W / 2 - 0.013, oy = Hh / 2 - 0.013, b2 = 0.017;
      dorso.holes.push(new THREE.Path(forma(b2, b2, 0.005, null, true).getPoints().map((p) => new THREE.Vector2(p.x + ox, p.y + oy))));
    }
    const mD = extruir(dorso, CF - 2 * b, b, mF); mD.geometry.translate(0, 0, zB - CF + b + 0.00002); gF.add(mD);
    // relieves de los botones
    for (const bt of partes.botones) {
      const horiz = Math.abs(bt.position.y - Hh / 2) < 0.001;
      const bb = new THREE.Box3().setFromObject(bt), sz = bb.getSize(new THREE.Vector3());
      const r = K.malla(V.caja(horiz ? sz.x + 0.002 : 0.0012, horiz ? 0.0012 : sz.y + 0.002, 0.0034, { radio: 0.0005 }).geometry, mF);
      if (horiz) r.position.set(bt.position.x, Hh / 2 + CF + 0.0001, 0); else r.position.set(Math.sign(bt.position.x) * (W / 2 + CF + 0.0001), bt.position.y, 0);
      gF.add(r);
    }
    // hueco inferior para el puerto (oscuro)
    const hp = placaPlana(capsula(0.0125, 0.0045), mHuecoGris); hp.rotation.x = PI / 2; hp.position.set(0, -Hh / 2 - CF - 0.00006, 0); gF.add(hp);
  }
  const Wt = W + (conFunda ? 2 * CF : 0), Ht = Hh + (conFunda ? 2 * CF : 0);
  const dorsoZ = conFunda ? zB - CF - 0.0011 + 0.0011 : M.trasera === "triple" ? zB - 0.0011 - 0.0004 - 0.0013 : zB - 0.0014;   // punto más trasero
  const frenteZ = zF + (conFunda ? 0.00045 : 0);
  const dorsoPlano = conFunda ? zB - CF : zB;          // cara trasera plana (sin el módulo de cámaras)
  const Hv = horizontal ? Wt : Ht;                     // alto del aparato tal como está colocado

  // ------------------------------------------------------------------ lápiz (tablet)
  if (tablet && op.lapiz) {
    const rP = 0.0044, LP = 0.166, v2 = (l) => l.map((q) => new THREE.Vector2(q[0], q[1]));
    const lap = new THREE.Group(); lap.name = "lapiz"; partes.lapiz = lap;
    const mL = K.mat("plastico", "claro", { roughness: 0.36, clearcoat: 0.35 });
    lap.add(K.malla(new THREE.LatheGeometry(v2([[0.0011, 0.003], [0.0026, 0.008], [0.0044, 0.0155], [0.0044, LP - 0.0035], [0.0039, LP - 0.0008], [0.0022, LP - 0.0001], [0, LP]]), K.segmentos(36)), mL));
    lap.add(K.malla(new THREE.LatheGeometry(v2([[0, 0], [0.0005, 0.0002], [0.0009, 0.0012], [0.00112, 0.003]]), K.segmentos(24)), K.mat("plastico", "#7f848c", { roughness: 0.5 })));
    lap.children.forEach((m) => m.geometry.translate(0, -LP / 2, 0));
    K.soldarCosturas(lap);
    const ladoP = op.lapiz === "mesa" && (op.postura === "soporte" || op.postura === "boca_arriba") ? "mesa" : "lado";
    if (ladoP === "lado") { lap.position.set(W / 2 + (conFunda ? CF : 0) + rP + 0.0002, -0.01, 0); cuerpo.add(lap); }
    else if (op.postura === "soporte") { lap.rotation.set(0, 8 * G, PI / 2); lap.position.set(0.01, rP, 0.07 * 1.9 / 2 + 0.035); raiz.add(lap); }
    else { lap.rotation.set(PI / 2, 0, 0); lap.rotation.z = -6 * G; lap.position.set((horizontal ? Ht : Wt) / 2 + 0.03, rP, 0.01); raiz.add(lap); }
  }

  // ------------------------------------------------------------------ plegable: lomo de bisagra
  let ultimoLomo = -1;
  function rehacerLomo(ang) {
    const k = Math.round(ang / (2 * G));
    if (k === ultimoLomo) return; ultimoLomo = k;
    while (lomo.children.length) { const c = lomo.children.pop(); c.geometry.dispose(); }
    const a = k * 2 * G; if (a < 0.02) return;
    const rad = D + 0.0006, geo = new THREE.CylinderGeometry(rad, rad, W - 2 * M.bv, Math.max(4, Math.round(K.segmentos(24) * a / PI)), 1, true, PI, a);
    const m = K.malla(geo, mMarco); m.rotation.z = -PI / 2; lomo.add(m);   // eje x; arco de −z hacia +y
  }

  // ------------------------------------------------------------------ soporte (atril)
  const ALFA = 16 * G;
  let enSoporte = op.postura === "soporte";
  if (enSoporte) {
    const sc = tablet ? 1.9 : 1;
    const mS = K.mat("metal", K.color("metal").multiplyScalar(0.42), { roughness: 0.55 });   // aluminio anodizado oscuro
    const mGoma = K.mat("goma", "#1d1e21");
    const gS = new THREE.Group(); raiz.add(gS); partes.soporte = gS;
    const bw = (tablet ? 0.15 : 0.066), bd = 0.07 * sc, bh = 0.005;
    const base = K.malla(V.caja(bw, bh, bd, { radio: 0.0022 }).geometry, mS); base.position.set(0, bh / 2, 0); gS.add(base);
    const pie = K.malla(V.caja(bw * 0.96, 0.0008, bd * 0.96, { radio: 0.0003 }).geometry, mGoma); pie.position.y = 0.0004; gS.add(pie);
    const zl = bd / 2 - 0.006 * sc;
    const labio = K.malla(V.caja(bw, 0.009, 0.0035, { radio: 0.0015 }).geometry, mS); labio.position.set(0, bh + 0.0045, zl + 0.00175); gS.add(labio);
    const almohada = K.malla(V.caja(bw * 0.98, 0.0012, 0.0045, { radio: 0.0005 }).geometry, mGoma); almohada.position.set(0, bh + 0.0006, zl - 0.0024); gS.add(almohada);
    // teléfono: canto inferior-frontal apoyado tras el labio, inclinado ALFA hacia atrás
    const yb = bh + 0.0012, zFrente = zl - 0.0002;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -ALFA);
    const esq = new THREE.Vector3(0, -Hv / 2, frenteZ).applyQuaternion(q);
    postura.quaternion.copy(q); postura.position.set(-esq.x, yb - esq.y, zFrente - esq.z);
    // respaldo paralelo al dorso, desde la base
    const largoR = 0.09 * sc;
    const pR = new THREE.Vector3(0, -Hv / 2 + largoR / 2, dorsoPlano - 0.0021).applyQuaternion(q).add(postura.position);
    const resp = K.malla(V.caja(bw * 0.8, largoR, 0.004, { radio: 0.0016 }).geometry, mS); resp.quaternion.copy(q); resp.position.copy(pR); gS.add(resp);
    const gomaR = K.malla(V.caja(bw * 0.5, 0.012, 0.0008, { radio: 0.0003 }).geometry, mGoma);
    gomaR.quaternion.copy(q); gomaR.position.copy(new THREE.Vector3(0, -Hv / 2 + largoR - 0.012, dorsoPlano - 0.0004).applyQuaternion(q).add(postura.position)); gS.add(gomaR);
    // puntal trasero
    const A = new THREE.Vector3(0, -Hv / 2 + largoR * 0.82, dorsoPlano - 0.004).applyQuaternion(q).add(postura.position);
    const B = new THREE.Vector3(0, bh, -bd / 2 + 0.006);
    const d = B.clone().sub(A), pu = K.malla(V.caja(0.012 * sc, d.length(), 0.004, { radio: 0.0018 }).geometry, mS);
    pu.position.copy(A).add(B).multiplyScalar(0.5); pu.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); gS.add(pu);
  }

  // ------------------------------------------------------------------ sombra de contacto
  let sombraC = null;
  if (op.sombra && ["boca_arriba", "boca_abajo", "soporte"].includes(op.postura)) {
    sombraC = V.sombraContacto({ ancho: enSoporte ? (tablet ? 0.22 : 0.1) : (horizontal ? Ht : Wt) * 1.18, fondo: enSoporte ? (tablet ? 0.2 : 0.11) : Hv * 1.07, opacidad: op.sombra * 0.8 });
    if (sombraC.parent) sombraC.parent.remove(sombraC);
    sombraC.position.set(0, 0.0006, 0); raiz.add(sombraC);
  }

  // ------------------------------------------------------------------ posturas
  const plegCerrado = () => plegable && sat(api.pliegue) > 0.98;
  let tiltBA = 0;
  function aplicarPostura() {
    const p = op.postura;
    if (enSoporte) return;
    postura.rotation.set(0, 0, 0); postura.position.set(0, 0, 0);
    if (p === "de_pie") postura.position.set(0, Hv / 2, 0);
    else if (p === "boca_arriba") {
      // dorso sobre la mesa; sin funda descansa en el canto inferior y en el módulo de cámaras
      const bump = conFunda ? 0 : (-dorsoZ - D / 2);
      const ymod = M.trasera === "triple" ? Hh / 2 - 0.0031 - 0.0335 : Hh / 2 - 0.03;
      tiltBA = plegable || horizontal ? 0 : Math.atan2(bump, ymod + Hv / 2);
      postura.rotation.x = -PI / 2 + tiltBA;
      const esq = new THREE.Vector3(0, -Hv / 2, -(conFunda ? D / 2 + CF : D / 2 + 0.0001)).applyEuler(postura.rotation);
      postura.position.set(0, -esq.y, 0);
    } else if (p === "boca_abajo") {
      postura.rotation.x = PI / 2;
      postura.position.set(0, frenteZ, 0);
    }
  }

  // ------------------------------------------------------------------ luz de la pantalla
  // Foco justo detrás de la superficie de la pantalla, hacia +z: ilumina lo que está delante (cara, mesa, manos)
  // sin reflejarse en su propio vidrio ni atravesar el cuerpo hacia atrás.
  const luz = new THREE.SpotLight(0xbfd4ff, 0, tablet ? 2.4 : 1.6, 1.38, 1, 2);
  luz.position.set((bisL - bisR) / 2, cyD, zD - 0.0012); cuerpo.add(luz); partes.luz = luz;
  const blancoLuz = new THREE.Object3D(); blancoLuz.position.set((bisL - bisR) / 2, cyD, zD + 1); cuerpo.add(blancoLuz); luz.target = blancoLuz;

  // ================================================================== ESTADO Y EVENTOS
  const P0 = Object.assign({ modo: "bloqueo", tema: "oscuro", hora: "10:24", fecha: "miércoles, 3 de junio", bateria: 78, operador: "", fondo: "aurora", notificaciones: [], toques: [] }, op.pantalla || {});
  const acentoBase = P0.acento || "#" + K.color("primario").getHexString();
  const api = {
    encendido: 1, brillo: 1, orientacion: horizontal ? 1 : 0, desplazamiento: 0, progreso: null, vibracion: 0,
    pliegue: clamp(op.pliegue || 0, 0, 1), bateria: P0.bateria,
  };
  const encBase = op.encendido === undefined ? (P0.modo === "apagado" ? 0 : 1) : op.encendido;
  const modos = [{ t: -1e9, modo: P0.modo === "apagado" ? "bloqueo" : P0.modo, op: {}, trans: "corte", dur: 0 }];
  const pasosEnc = [];
  const notifs = [], toques = [], deslices = [], vibras = [];
  const optsModo = (m) => Object.assign({}, op[m] || {});

  api.cambiar = function (t, modo, o) {
    o = o || {};
    if (modo === "apagado") { api.apagar(t, o.dur); return api; }
    modos.push({ t, modo, op: o, trans: o.transicion || "fundido", dur: o.dur === undefined ? 0.35 : o.dur });
    modos.sort((a, b) => a.t - b.t);
    if (modo === "llamada") programarLlamada(Object.assign(optsModo("llamada"), o), t);
    return api;
  };
  api.encender = (t, dur) => { pasosEnc.push({ t, a: 1, dur: dur || 0.25 }); pasosEnc.sort((a, b) => a.t - b.t); return api; };
  api.apagar = (t, dur) => { pasosEnc.push({ t, a: 0, dur: dur || 0.3 }); pasosEnc.sort((a, b) => a.t - b.t); return api; };
  api.vibrar = function (t, o) {
    o = Object.assign({ dur: 0.9, patron: [0.32, 0.16] }, o || {});
    vibras.push({ t0: t, dur: o.dur, on: o.patron[0], off: o.patron[1], dir: H_(vibras.length, 77) * 2 * PI, giro: H_(vibras.length, 78) < 0.5 ? -1 : 1 });
    return api;
  };
  api.notificar = function (t, n) {
    n = Object.assign({ app: "Mensajes", titulo: "", texto: "", color: null, glifo: null, dura: 4.5, vibrar: true, despertar: true }, n || {});
    n.t = t; notifs.push(n); notifs.sort((a, b) => a.t - b.t);
    if (n.vibrar) api.vibrar(t, { dur: 0.42, patron: [0.17, 0.08] });
    if (n.despertar && t > -50) api.encender(t - 0.02, 0.18);
    if (n.apagar) api.apagar(t + n.apagar);
    return api;
  };
  api.tocar = (t, en, o) => { toques.push(Object.assign({ t, en: en || [0.5, 0.5] }, o || {})); return api; };
  api.deslizar = function (t, o) {
    o = Object.assign({ dur: 0.45, distancia: null, desde: [0.5, 0.76], hasta: [0.5, 0.3] }, o || {});
    deslices.push({ t0: t, dur: o.dur, dist: o.distancia, desde: o.desde, hasta: o.hasta });
    return api;
  };
  api.dibujar = function (fn, o) { return api.cambiar(o && o.t !== undefined ? o.t : -1e8, "personal", Object.assign({ dibujar: fn, transicion: "corte" }, o || {})); };
  api.imagen = function (ruta, o) {
    o = o || {};
    const tx = V.cargarTextura ? V.cargarTextura(ruta, { color: true }) : null;
    return api.cambiar(o.t !== undefined ? o.t : -1e8, "imagen", Object.assign({ textura: tx, transicion: o.t !== undefined ? "fundido" : "corte" }, o));
  };
  function programarLlamada(o, t0) {
    if (o.vibrar === false) return;
    const fin = o.contestar !== undefined && o.contestar !== null ? o.contestar : o.colgar !== undefined && o.colgar !== null ? o.colgar : t0 + 30;
    const ini = Math.max(t0, -20);
    if (fin > ini) api.vibrar(ini, { dur: fin - ini, patron: [0.9, 0.7] });
  }
  for (const n of P0.notificaciones || []) api.notificar(n.t, n);
  for (const q of P0.toques || []) api.tocar(q.t, q.en);
  if (P0.modo === "llamada") programarLlamada(optsModo("llamada"), -1e9);

  function encendidoEn(t) {
    let v = encBase;
    for (const p of pasosEnc) { if (t < p.t) break; const k = sat((t - p.t) / p.dur); v = lerp(v, p.a, p.a > 0.5 ? sal3(k) : suave(k)); }
    return sat(v) * sat(api.encendido);
  }
  function modoEn(t) {
    let i = 0;
    for (let k = 0; k < modos.length; k++) if (modos[k].t <= t) i = k;
    const m = modos[i], prev = i > 0 ? modos[i - 1] : null;
    const u = prev && m.dur > 0 ? sat((t - m.t) / m.dur) : 1;
    return { m, prev, u };
  }
  function scrollEn(t, porDefecto) {
    let s = api.desplazamiento;
    for (const d of deslices) {
      if (t <= d.t0) continue;
      const k = sat((t - d.t0) / d.dur);
      s += (d.dist === null ? porDefecto : d.dist) * (1 - Math.pow(1 - k, 3.2));
    }
    return s;
  }
  // vibración: amplitud 0…1 en t; tiempo activo acumulado hasta t (para el avance sobre la mesa)
  function vibEn(t) {
    let a = clamp(api.vibracion, 0, 1), act = 0, dx = 0, dz = 0, giro = 0;
    for (const v of vibras) {
      const tau = t - v.t0; if (tau <= 0) continue;
      const per = v.on + v.off, tt = Math.min(tau, v.dur);
      const ciclos = Math.floor(tt / per), r = tt - ciclos * per;
      const activo = ciclos * v.on + Math.min(r, v.on);
      act += activo;
      dx += Math.cos(v.dir) * activo; dz += Math.sin(v.dir) * activo; giro += v.giro * activo;
      if (tau < v.dur && r < v.on) {
        const env = sat(r / 0.025) * sat((v.on - r) / 0.03) * sat((v.dur - tau) / 0.03);
        a = Math.max(a, env);
      }
    }
    return { a, act, dx, dz, giro };
  }

  // ================================================================== DIBUJO DE LA PANTALLA
  const colorHex = (x) => "#" + new THREE.Color(x).getHexString();
  function tono(hex, dh, ds, dl) { const c = new THREE.Color(hex), h = {}; c.getHSL(h); c.setHSL((h.h + (dh || 0) + 1) % 1, sat(h.s + (ds || 0)), sat(h.l + (dl || 0))); return "#" + c.getHexString(); }
  function rgba(hex, a) { const c = new THREE.Color(hex); c.convertLinearToSRGB(); return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`; }
  function paleta(tema, acento) {
    const a = colorHex(acento);
    return tema === "claro"
      ? { osc: false, fondo: "#f2f3f6", sup: "#ffffff", sup2: "#e7e9ee", texto: "#111318", sub: "#6b7180", linea: "rgba(0,0,0,0.08)", barra: "#f8f9fb", acento: a, otro: "#ffffff", notif: "rgba(250,250,252,0.96)", notifTexto: "#111318", sombra: "rgba(0,0,0,0.12)" }
      : { osc: true, fondo: "#0b0d12", sup: "#1b1e26", sup2: "#262a33", texto: "#f3f5f9", sub: "#8d94a5", linea: "rgba(255,255,255,0.08)", barra: "#11141a", acento: a, otro: "#22262f", notif: "rgba(36,39,48,0.95)", notifTexto: "#f3f5f9", sombra: "rgba(0,0,0,0.4)" };
  }
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 2 * PI); };
  const cacheLineas = new Map();
  function envolver(c, texto, ancho) {
    const k = c.font + "|" + ancho + "|" + texto;
    if (cacheLineas.has(k)) return cacheLineas.get(k);
    const out = [];
    for (const par of String(texto).split("\n")) {
      let l = "";
      for (const p of par.split(" ")) {
        const prueba = l ? l + " " + p : p;
        if (c.measureText(prueba).width > ancho && l) { out.push(l); l = p; } else l = prueba;
      }
      out.push(l);
    }
    cacheLineas.set(k, out);
    return out;
  }
  const horaTexto = (t) => (typeof P0.hora === "function" ? P0.hora(t) : String(P0.hora));
  const iniciales = (s) => String(s || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("");
  const colorDe = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return ["#e0794f", "#4f8be0", "#58b07a", "#b066d6", "#e0b24f", "#4fc1c9", "#e05a7a", "#7a8ae0"][Math.abs(h) % 8]; };

  // ---------------------------------------------------------- iconos vectoriales (genéricos)
  function icono(c, n, x, y, s, col, gr) {
    c.save(); c.translate(x, y); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = (gr || 0.09) * s; c.lineCap = "round"; c.lineJoin = "round";
    const L = (pts, cerrar) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0] * s, p[1] * s) : c.moveTo(p[0] * s, p[1] * s))); if (cerrar) c.closePath(); };
    switch (n) {
      case "atras": L([[0.18, -0.36], [-0.18, 0], [0.18, 0.36]]); c.stroke(); break;
      case "telefono": {
        c.rotate(-0.15); c.lineWidth = 0.2 * s; c.beginPath(); c.arc(0, 0.22 * s, 0.4 * s, PI * 1.18, PI * 1.82); c.stroke();
        for (const a of [PI * 1.18, PI * 1.82]) { c.save(); c.translate(Math.cos(a) * 0.4 * s, 0.22 * s + Math.sin(a) * 0.4 * s); c.rotate(a + PI / 2); rr(c, -0.15 * s, -0.08 * s, 0.3 * s, 0.2 * s, 0.07 * s); c.fill(); c.restore(); }
        break;
      }
      case "video": rr(c, -0.42 * s, -0.25 * s, 0.56 * s, 0.5 * s, 0.1 * s); c.stroke(); L([[0.2, -0.08], [0.42, -0.22], [0.42, 0.22], [0.2, 0.08]], true); c.stroke(); break;
      case "mic": rr(c, -0.12 * s, -0.4 * s, 0.24 * s, 0.48 * s, 0.12 * s); c.stroke(); c.beginPath(); c.arc(0, 0, 0.26 * s, 0.1, PI - 0.1); c.stroke(); L([[0, 0.27], [0, 0.42]]); c.stroke(); break;
      case "enviar": L([[0, 0.34], [0, -0.3]]); c.stroke(); L([[-0.26, -0.06], [0, -0.32], [0.26, -0.06]]); c.stroke(); break;
      case "mas": L([[-0.3, 0], [0.3, 0]]); c.stroke(); L([[0, -0.3], [0, 0.3]]); c.stroke(); break;
      case "corazon": c.beginPath(); c.moveTo(0, 0.36 * s); c.bezierCurveTo(-0.6 * s, -0.04 * s, -0.28 * s, -0.56 * s, 0, -0.2 * s); c.bezierCurveTo(0.28 * s, -0.56 * s, 0.6 * s, -0.04 * s, 0, 0.36 * s); c.fill(); break;
      case "comentario": c.beginPath(); c.ellipse(0, -0.04 * s, 0.42 * s, 0.34 * s, 0, 0, 2 * PI); c.fill(); L([[-0.22, 0.2], [-0.34, 0.42], [0.02, 0.26]], true); c.fill(); break;
      case "compartir": L([[-0.34, 0.3], [-0.34, 0.06], [0.1, 0.06], [0.1, 0.32], [0.44, -0.04], [0.1, -0.4], [0.1, -0.16], [-0.1, -0.16]], true); c.fill(); break;
      case "candado": rr(c, -0.3 * s, -0.04 * s, 0.6 * s, 0.46 * s, 0.08 * s); c.fill(); c.beginPath(); c.arc(0, -0.08 * s, 0.2 * s, PI, 0); c.stroke(); L([[-0.2, -0.08], [-0.2, 0]]); c.stroke(); L([[0.2, -0.08], [0.2, 0]]); c.stroke(); break;
      case "linterna": L([[-0.18, -0.42], [0.18, -0.42], [0.18, -0.2], [0.1, -0.06], [0.1, 0.42], [-0.1, 0.42], [-0.1, -0.06], [-0.18, -0.2]], true); c.stroke(); circ(c, 0, 0.08 * s, 0.05 * s); c.fill(); break;
      case "camara": rr(c, -0.42 * s, -0.24 * s, 0.84 * s, 0.6 * s, 0.12 * s); c.stroke(); L([[-0.16, -0.24], [-0.1, -0.38], [0.1, -0.38], [0.16, -0.24]]); c.stroke(); circ(c, 0, 0.06 * s, 0.16 * s); c.stroke(); break;
      case "play": L([[-0.26, -0.36], [0.36, 0], [-0.26, 0.36]], true); c.fill(); break;
      case "pausa": rr(c, -0.28 * s, -0.36 * s, 0.18 * s, 0.72 * s, 0.05 * s); c.fill(); rr(c, 0.1 * s, -0.36 * s, 0.18 * s, 0.72 * s, 0.05 * s); c.fill(); break;
      case "siguiente": L([[-0.36, -0.3], [0.1, 0], [-0.36, 0.3]], true); c.fill(); rr(c, 0.16 * s, -0.3 * s, 0.12 * s, 0.6 * s, 0.03 * s); c.fill(); break;
      case "anterior": c.scale(-1, 1); L([[-0.36, -0.3], [0.1, 0], [-0.36, 0.3]], true); c.fill(); rr(c, 0.16 * s, -0.3 * s, 0.12 * s, 0.6 * s, 0.03 * s); c.fill(); break;
      case "pin": c.beginPath(); c.arc(0, -0.12 * s, 0.3 * s, PI * 0.82, PI * 2.18); c.lineTo(0, 0.46 * s); c.closePath(); c.fill(); break;
      case "giro": L([[-0.2, 0.42], [-0.2, -0.04], [0.26, -0.04]]); c.stroke(); L([[0.08, -0.24], [0.3, -0.04], [0.08, 0.16]]); c.stroke(); break;
      case "check": L([[-0.34, 0.02], [-0.1, 0.26], [0.36, -0.24]]); c.stroke(); break;
      case "teclado": for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { circ(c, (i - 1) * 0.3 * s, (j - 1) * 0.3 * s, 0.07 * s); c.fill(); } break;
      case "altavoz": L([[-0.4, -0.14], [-0.18, -0.14], [0.06, -0.36], [0.06, 0.36], [-0.18, 0.14], [-0.4, 0.14]], true); c.fill(); c.beginPath(); c.arc(0.06 * s, 0, 0.22 * s, -0.8, 0.8); c.stroke(); c.beginPath(); c.arc(0.06 * s, 0, 0.38 * s, -0.8, 0.8); c.stroke(); break;
      case "silencio": rr(c, -0.12 * s, -0.4 * s, 0.24 * s, 0.48 * s, 0.12 * s); c.stroke(); L([[-0.38, -0.38], [0.38, 0.38]]); c.stroke(); break;
      case "persona": circ(c, 0, -0.18 * s, 0.17 * s); c.fill(); c.beginPath(); c.arc(0, 0.42 * s, 0.34 * s, PI, 0); c.fill(); break;
      case "mensaje": c.beginPath(); c.ellipse(0, -0.04 * s, 0.42 * s, 0.34 * s, 0, 0, 2 * PI); c.fill(); L([[-0.26, 0.18], [-0.38, 0.4], [0, 0.26]], true); c.fill(); break;
      case "dinero": circ(c, 0, 0, 0.4 * s); c.stroke(); c.font = F(700, 0.5 * s); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", 0, 0.03 * s); break;
      case "correo": rr(c, -0.42 * s, -0.3 * s, 0.84 * s, 0.6 * s, 0.08 * s); c.stroke(); L([[-0.4, -0.26], [0, 0.06], [0.4, -0.26]]); c.stroke(); break;
      case "calendario": rr(c, -0.38 * s, -0.32 * s, 0.76 * s, 0.7 * s, 0.1 * s); c.stroke(); L([[-0.38, -0.1], [0.38, -0.1]]); c.stroke(); break;
      case "nube": c.beginPath(); c.arc(-0.14 * s, 0.04 * s, 0.22 * s, PI * 0.5, PI * 1.5); c.arc(0.06 * s, -0.12 * s, 0.26 * s, PI, 0); c.arc(0.24 * s, 0.06 * s, 0.18 * s, -PI / 2, PI / 2); c.closePath(); c.fill(); break;
      case "sol": circ(c, 0, 0, 0.18 * s); c.fill(); for (let i = 0; i < 8; i++) { const a = i * PI / 4; L([[Math.cos(a) * 0.28, Math.sin(a) * 0.28], [Math.cos(a) * 0.42, Math.sin(a) * 0.42]]); c.stroke(); } break;
      case "nota": circ(c, -0.12 * s, 0.26 * s, 0.13 * s); c.fill(); L([[0, 0.26], [0, -0.38], [0.3, -0.28]]); c.stroke(); break;
      case "foto": rr(c, -0.4 * s, -0.32 * s, 0.8 * s, 0.64 * s, 0.1 * s); c.stroke(); L([[-0.32, 0.24], [-0.08, -0.04], [0.08, 0.12], [0.18, 0.02], [0.34, 0.24]]); c.stroke(); circ(c, 0.18 * s, -0.14 * s, 0.06 * s); c.fill(); break;
      case "ajustes": circ(c, 0, 0, 0.2 * s); c.stroke(); for (let i = 0; i < 6; i++) { const a = i * PI / 3; L([[Math.cos(a) * 0.26, Math.sin(a) * 0.26], [Math.cos(a) * 0.4, Math.sin(a) * 0.4]]); c.stroke(); } break;
      case "reloj": circ(c, 0, 0, 0.38 * s); c.stroke(); L([[0, -0.22], [0, 0], [0.16, 0.1]]); c.stroke(); break;
      case "grafico": L([[-0.38, 0.28], [-0.12, -0.02], [0.06, 0.12], [0.38, -0.3]]); c.stroke(); break;
      case "notas": for (let i = 0; i < 3; i++) { L([[-0.3, -0.2 + i * 0.2], [0.3 - (i === 2 ? 0.2 : 0), -0.2 + i * 0.2]]); c.stroke(); } break;
      case "mapa": L([[-0.4, -0.3], [-0.12, -0.4], [0.12, -0.3], [0.4, -0.4], [0.4, 0.3], [0.12, 0.4], [-0.12, 0.3], [-0.4, 0.4]], true); c.stroke(); L([[-0.12, -0.4], [-0.12, 0.3]]); c.stroke(); L([[0.12, -0.3], [0.12, 0.4]]); c.stroke(); break;
      case "lupa": circ(c, -0.06 * s, -0.06 * s, 0.26 * s); c.stroke(); L([[0.14, 0.14], [0.36, 0.36]]); c.stroke(); break;
      default: circ(c, 0, 0, 0.3 * s); c.fill();
    }
    c.restore();
  }
  function iconoApp(c, x, y, s, color, glifo) {
    const g = c.createLinearGradient(x, y - s / 2, x, y + s / 2);
    g.addColorStop(0, tono(color, 0, 0, 0.08)); g.addColorStop(1, tono(color, 0.01, 0, -0.06));
    c.fillStyle = g; rr(c, x - s / 2, y - s / 2, s, s, s * 0.235); c.fill();
    icono(c, glifo || "mensaje", x, y, s * 0.56, "#ffffff", 0.1);
  }

  // ---------------------------------------------------------- piezas comunes
  function barraEstado(c, w, P, t, claroSobreOscuro) {
    const col = claroSobreOscuro === undefined ? P.texto : claroSobreOscuro ? "#ffffff" : "#111318";
    const top = tablet ? 18 : 22;
    c.fillStyle = col; c.textBaseline = "middle"; c.textAlign = "left"; c.font = F(600, tablet ? 14 : 16);
    c.fillText(horaTexto(t), tablet ? 22 : 34, top);
    const xr = w - (tablet ? 22 : 30);
    // batería
    const nivel = clamp(api.bateria, 0, 100);
    c.globalAlpha = 0.4; c.lineWidth = 1.1; c.strokeStyle = col; rr(c, xr - 25, top - 6, 24, 12, 3.4); c.stroke();
    c.globalAlpha = 0.4; rr(c, xr, top - 2, 1.6, 4, 1); c.fill(); c.globalAlpha = 1;
    c.fillStyle = nivel <= 20 ? "#ff3b30" : col; rr(c, xr - 23.5, top - 4.5, Math.max(1.8, 21 * nivel / 100), 9, 2); c.fill();
    // wifi
    c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 2;
    const wx = xr - 41, wy = top + 4.5;
    c.beginPath(); c.moveTo(wx, wy); c.arc(wx, wy, 3, -PI * 0.75, -PI * 0.25); c.closePath(); c.fill();
    for (const r of [6.5, 10]) { c.beginPath(); c.arc(wx, wy, r, -PI * 0.75, -PI * 0.25); c.stroke(); }
    // señal
    for (let i = 0; i < 4; i++) { rr(c, xr - 70 + i * 4.6, top + 5 - (3.5 + i * 2.4), 3, 3.5 + i * 2.4, 0.9); c.fill(); }
    if (P0.operador) { c.textAlign = "right"; c.font = F(500, 13); c.fillText(P0.operador, xr - 76, top); }
  }
  function barraInicio(c, w, h, col) { c.fillStyle = col || "rgba(255,255,255,0.85)"; rr(c, w / 2 - (tablet ? 160 : 67), h - 9, tablet ? 320 : 134, 5, 2.5); c.fill(); }
  function fondoPantalla(c, w, h, P, t, estilo) {
    const tipo = estilo || P0.fondo;
    if (typeof tipo === "string" && tipo[0] === "#") { c.fillStyle = tipo; c.fillRect(0, 0, w, h); return; }
    const a = P.acento;
    const base = tipo === "atardecer" ? ["#2a1030", "#ff7a45", "#ffc23d", "#c83a5e"] : tipo === "noche" ? ["#04060c", tono(a, 0, -0.2, -0.25), "#1b2a52", "#0d1530"] : ["#070a14", a, tono(a, 0.12, 0, 0.05), tono(a, -0.14, 0.05, -0.08)];
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, base[0]); g.addColorStop(1, tono(base[0], 0, 0, 0.04)); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const bl = [[0.18, 0.28, 0.75, base[1], 0.75], [0.92, 0.55, 0.7, base[2], 0.6], [0.35, 0.95, 0.8, base[3], 0.7]];
    bl.forEach(([x, y, r, col, al], i) => {
      const px = (x + 0.05 * Math.sin(t * 0.09 + i * 2)) * w, py = (y + 0.03 * Math.cos(t * 0.07 + i)) * h, rad = r * w * 1.2;
      const gr = c.createRadialGradient(px, py, 0, px, py, rad);
      gr.addColorStop(0, rgba(col, al)); gr.addColorStop(1, rgba(col, 0));
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    });
    const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, "rgba(0,0,0,0.25)"); v.addColorStop(0.4, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.35)");
    c.fillStyle = v; c.fillRect(0, 0, w, h);
  }
  function tarjetaNotif(c, x, y, w, n, P, t, enBloqueo) {
    const h = 74;
    c.save();
    c.shadowColor = "rgba(0,0,0,0.28)"; c.shadowBlur = 16; c.shadowOffsetY = 4;
    c.fillStyle = enBloqueo ? (P.osc ? "rgba(40,42,52,0.72)" : "rgba(245,245,248,0.82)") : P.notif;
    rr(c, x, y, w, h, 20); c.fill();
    c.restore();
    iconoApp(c, x + 30, y + 37, 36, n.color || P.acento, n.glifo || "mensaje");
    c.textBaseline = "alphabetic"; c.textAlign = "left";
    const tc = enBloqueo ? (P.osc ? "#ffffff" : "#111318") : P.notifTexto;
    c.fillStyle = tc; c.font = F(600, 15);
    c.fillText(recorte(c, n.titulo || n.app, w - 120), x + 58, y + 31);
    c.globalAlpha = 0.6; c.font = F(400, 12.5); c.textAlign = "right"; c.fillText(n.cuando || "ahora", x + w - 14, y + 30); c.globalAlpha = 1;
    c.textAlign = "left"; c.font = F(400, 14.5); c.fillStyle = tc; c.globalAlpha = 0.88;
    const ls = envolver(c, n.texto || "", w - 74);
    c.fillText(ls.length > 1 ? recorte(c, ls[0] + " " + ls.slice(1).join(" "), w - 74) : ls[0] || "", x + 58, y + 52);
    c.globalAlpha = 1;
    return h;
  }
  function recorte(c, s, ancho) {
    s = String(s); if (c.measureText(s).width <= ancho) return s;
    while (s.length > 1 && c.measureText(s + "…").width > ancho) s = s.slice(0, -1);
    return s + "…";
  }

  // ---------------------------------------------------------- modos
  const DIBUJO = {};
  DIBUJO.bloqueo = (c, w, h, t, o, P) => {
    fondoPantalla(c, w, h, P, t, o.fondo);
    barraEstado(c, w, P, t, true);
    c.textAlign = "center"; c.fillStyle = "#ffffff";
    icono(c, "candado", w / 2, tablet ? 52 : 62, 16, "rgba(255,255,255,0.92)", 0.13);
    c.textBaseline = "alphabetic"; c.font = F(500, tablet ? 20 : 18); c.globalAlpha = 0.9; c.fillText(o.fecha || P0.fecha, w / 2, tablet ? 120 : 108); c.globalAlpha = 1;
    c.font = F(600, tablet ? 110 : 88); c.letterSpacing = "-2px"; c.fillText(horaTexto(t), w / 2, tablet ? 228 : 192); c.letterSpacing = "0px";
    // notificaciones apiladas (la última arriba)
    let y = tablet ? 270 : 232; const nw = tablet ? Math.min(460, w - 60) : w - 24, nx = (w - nw) / 2;
    const visibles = notifs.filter((n) => n.t <= t).reverse();
    let off = 0;
    visibles.forEach((n, i) => {
      const k = (t - n.t) / 0.5, a = sat(k * 3), e = pop(k);
      c.save(); c.globalAlpha = a;
      const yy = y + off - (1 - sal3(k)) * 26;
      c.translate(w / 2, yy + 37); c.scale(0.92 + 0.08 * e, 0.92 + 0.08 * e); c.translate(-w / 2, -(yy + 37));
      tarjetaNotif(c, nx, yy, nw, n, P, t, true);
      c.restore();
      off += 82 * sal3(k * 1.4);
      void i;
    });
    // linterna y cámara
    const yb = h - (tablet ? 60 : 72);
    for (const [x, g] of [[tablet ? 60 : 56, "linterna"], [w - (tablet ? 60 : 56), "camara"]]) {
      c.fillStyle = "rgba(0,0,0,0.28)"; circ(c, x, yb, 25); c.fill(); icono(c, g, x, yb, 22, "#ffffff", 0.08);
    }
    barraInicio(c, w, h);
  };
  DIBUJO.inicio = (c, w, h, t, o, P) => {
    fondoPantalla(c, w, h, P, t, o.fondo);
    barraEstado(c, w, P, t, true);
    const apps = o.apps || [["Mensajes", "#34c26a", "mensaje"], ["Fotos", "#f2a93b", "foto"], ["Cámara", "#5d6470", "camara"], ["Mapa", "#3f9be8", "mapa"], ["Música", "#ef4d64", "nota"], ["Clima", "#3c8ef0", "sol"], ["Reloj", "#22252c", "reloj"], ["Calendario", "#f06a4a", "calendario"], ["Notas", "#e9c23c", "notas"], ["Bolsa", "#1f2530", "grafico"], ["Correo", "#2f7bf0", "correo"], ["Ajustes", "#7d8490", "ajustes"], ["Videos", "#8857e0", "play"], ["Banco", "#2fb36b", "dinero"], ["Nube", "#55a8f0", "nube"], ["Contactos", "#9aa0ab", "persona"]];
    const cols = tablet ? 6 : 4, s = tablet ? 72 : 60, gx = (w - (tablet ? 120 : 48)) / cols, x0 = (tablet ? 60 : 24) + gx / 2;
    apps.forEach(([nom, col, gl], i) => {
      const cx = x0 + (i % cols) * gx, cy = (tablet ? 110 : 108) + Math.floor(i / cols) * (s + 38);
      iconoApp(c, cx, cy, s, col, gl);
      c.fillStyle = "#ffffff"; c.font = F(500, 11.5); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillText(nom, cx, cy + s / 2 + 15);
    });
    const dh = 92, dy = h - dh - 18;
    c.fillStyle = "rgba(255,255,255,0.18)"; rr(c, 12, dy, w - 24, dh, 32); c.fill();
    [["#34c26a", "telefono"], ["#2f7bf0", "lupa"], ["#34c26a", "mensaje"], ["#ef4d64", "nota"]].forEach(([col, gl], i) => iconoApp(c, w / 2 + (i - 1.5) * (tablet ? 110 : 84), dy + dh / 2, s, col, gl));
    barraInicio(c, w, h);
  };
  // chat ---------------------------------------------------------
  DIBUJO.chat = (c, w, h, t, o, P) => {
    const contacto = o.contacto || "Valentina";
    c.fillStyle = P.fondo; c.fillRect(0, 0, w, h);
    // textura sutil del fondo del chat
    c.fillStyle = P.osc ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.03)";
    for (let i = 0; i < 70; i++) { const x = H_(i, 11) * w, y = H_(i, 12) * h, r = 2 + H_(i, 13) * 5; circ(c, x, y, r); c.fill(); }
    const top = tablet ? 36 : 47, nav = 58, inputH = tablet ? 60 : 82;
    const area0 = top + nav, area1 = h - inputH;
    const maxW = Math.min(w * 0.74, 520);
    const msgs = (o.mensajes || []).map((m, i) => Object.assign({ de: "otro", i }, m)).sort((a, b) => a.t - b.t);
    // escribiendo… (del otro) y tecleo (mío) activos
    let escribe = null, teclea = null;
    for (const m of msgs) {
      if (m.de !== "yo" && m.escribiendo && t >= m.t - m.escribiendo && t < m.t) escribe = m;
      if (m.de === "yo" && m.tecleo && t >= m.t - m.tecleo && t < m.t) teclea = m;
    }
    // medición de burbujas
    c.font = F(400, 16.5);
    const items = [];
    let prevDe = null;
    for (const m of msgs) {
      if (t < m.t) continue;
      const ls = envolver(c, m.texto, maxW - 28);
      const lastW = c.measureText(ls[ls.length - 1]).width;
      const anchoTexto = Math.max(...ls.map((l) => c.measureText(l).width));
      const extra = lastW + 52 > maxW - 28 ? 15 : 0;
      const bw = Math.min(maxW, Math.max(anchoTexto, lastW + 50) + 28), bh = ls.length * 21.5 + 17 + extra;
      const gap = prevDe === null ? 0 : prevDe === m.de ? 3 : 11;
      prevDe = m.de;
      items.push({ m, ls, bw, bh, gap, k: (t - m.t) / 0.34 });
    }
    // indicador de «escribiendo…» al final
    if (escribe) items.push({ escribiendo: true, bw: 64, bh: 38, gap: prevDe === "otro" ? 3 : 11, k: Math.min((t - (escribe.t - escribe.escribiendo)) / 0.3, (escribe.t - t) / 0.12) });
    let alto = 34;
    for (const it of items) alto += (it.bh + it.gap) * sal3(it.k * 1.25);
    const disp = area1 - area0 - 12;
    const scrollUsuario = scrollEn(t, 260);
    const off = clamp(Math.max(0, alto - disp) - scrollUsuario, 0, Math.max(0, alto - disp));
    c.save(); c.beginPath(); c.rect(0, area0, w, area1 - area0); c.clip();
    let y = area0 + 10 - off;
    // separador de día
    c.font = F(600, 12); c.textAlign = "center"; c.textBaseline = "middle";
    const hw = c.measureText("Hoy").width + 22;
    c.fillStyle = P.osc ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"; rr(c, w / 2 - hw / 2, y, hw, 20, 10); c.fill();
    c.fillStyle = P.sub; c.fillText("Hoy", w / 2, y + 10.5);
    y += 34;
    for (const it of items) {
      const e = sal3(it.k * 1.25);
      y += it.gap * e;
      const yo = it.m && it.m.de === "yo";
      const x = yo ? w - 12 - it.bw : 12;
      const s = 0.55 + 0.45 * pop(it.k), a = sat(it.k * 4);
      const ax = yo ? x + it.bw : x, ay = y + it.bh;
      c.save(); c.globalAlpha = a; c.translate(ax, ay); c.scale(s, s); c.translate(-ax, -ay);
      if (it.escribiendo) {
        c.fillStyle = P.otro; c.beginPath(); c.roundRect(x, y, it.bw, it.bh, [19, 19, 19, 5]); c.fill();
        for (let i = 0; i < 3; i++) {
          const f = 0.5 + 0.5 * Math.sin(t * 9 - i * 0.9);
          c.fillStyle = P.sub; c.globalAlpha = a * (0.45 + 0.55 * f); circ(c, x + 19 + i * 13, y + it.bh / 2 - 2.5 * f, 4); c.fill();
        }
      } else {
        c.fillStyle = yo ? P.acento : P.otro;
        if (!P.osc && !yo) { c.shadowColor = "rgba(0,0,0,0.08)"; c.shadowBlur = 3; c.shadowOffsetY = 1; }
        c.beginPath(); c.roundRect(x, y, it.bw, it.bh, yo ? [19, 19, 5, 19] : [19, 19, 19, 5]); c.fill();
        c.shadowColor = "transparent";
        c.fillStyle = yo ? "#ffffff" : P.texto; c.font = F(400, 16.5); c.textAlign = "left"; c.textBaseline = "alphabetic";
        it.ls.forEach((l, i) => c.fillText(l, x + 14, y + 25 + i * 21.5));
        c.font = F(400, 11); c.globalAlpha = a * 0.72; c.textAlign = "right";
        const hm = it.m.hora || horaTexto(it.m.t);
        c.fillText(hm, x + it.bw - (yo ? 30 : 12), y + it.bh - 8);
        if (yo) { const visto = t > it.m.t + 1.2; icono(c, "check", x + it.bw - 20, y + it.bh - 12, 9, visto ? "#bfe3ff" : "rgba(255,255,255,0.8)", 0.16); icono(c, "check", x + it.bw - 15, y + it.bh - 12, 9, visto ? "#bfe3ff" : "rgba(255,255,255,0.8)", 0.16); }
      }
      c.restore();
      y += it.bh * e;
    }
    c.restore();
    // cabecera
    c.fillStyle = P.barra; c.fillRect(0, 0, w, area0);
    c.fillStyle = P.linea; c.fillRect(0, area0 - 0.6, w, 0.6);
    barraEstado(c, w, P, t);
    const yc = top + nav / 2;
    icono(c, "atras", 20, yc, 20, P.acento, 0.12);
    const ac = colorDe(contacto);
    const ga = c.createLinearGradient(0, yc - 19, 0, yc + 19); ga.addColorStop(0, tono(ac, 0, 0, 0.08)); ga.addColorStop(1, tono(ac, 0, 0, -0.08));
    c.fillStyle = ga; circ(c, 56, yc, 19); c.fill();
    c.fillStyle = "#ffffff"; c.font = F(600, 14); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(iniciales(contacto), 56, yc + 0.5);
    c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = P.texto; c.font = F(600, 16.5); c.fillText(contacto, 84, yc - 2);
    c.font = F(400, 12.5); c.fillStyle = escribe ? P.acento : P.sub; c.fillText(escribe ? "escribiendo…" : (o.estado || "en línea"), 84, yc + 15);
    icono(c, "video", w - 62, yc, 22, P.acento, 0.09); icono(c, "telefono", w - 24, yc, 19, P.acento);
    // barra de escritura
    c.fillStyle = P.barra; c.fillRect(0, area1, w, h - area1); c.fillStyle = P.linea; c.fillRect(0, area1, w, 0.6);
    const fy = area1 + 10, fh = 36;
    icono(c, "mas", 22, fy + fh / 2, 20, P.acento, 0.1);
    c.fillStyle = P.osc ? "#1c1f27" : "#ffffff"; c.strokeStyle = P.linea; c.lineWidth = 1; rr(c, 42, fy, w - 96, fh, 18); c.fill(); c.stroke();
    c.font = F(400, 16); c.textBaseline = "middle"; c.textAlign = "left";
    let enviarOn = false;
    if (teclea) {
      const k = sat((t - (teclea.t - teclea.tecleo)) / teclea.tecleo), n = Math.floor(teclea.texto.length * k);
      const txt = recorte(c, teclea.texto.slice(0, n), w - 130);
      c.fillStyle = P.texto; c.fillText(txt, 56, fy + fh / 2 + 1);
      if (Math.floor(t * 2.2) % 2 === 0 || k < 1) { c.fillStyle = P.acento; c.fillRect(57 + c.measureText(txt).width, fy + 9, 1.6, fh - 18); }
      enviarOn = n > 0;
    } else { c.fillStyle = P.sub; c.fillText("Mensaje", 56, fy + fh / 2 + 1); }
    if (enviarOn) { c.fillStyle = P.acento; circ(c, w - 30, fy + fh / 2, 16); c.fill(); icono(c, "enviar", w - 30, fy + fh / 2, 18, "#ffffff", 0.12); }
    else icono(c, "mic", w - 30, fy + fh / 2, 20, P.acento, 0.09);
    barraInicio(c, w, h, P.osc ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.75)");
  };
  // llamada -------------------------------------------------------
  DIBUJO.llamada = (c, w, h, t, o, P) => {
    const contacto = o.contacto || "Desconocido", ac = colorDe(contacto);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, tono(ac, 0, -0.25, -0.32)); g.addColorStop(1, "#06070a");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const gr = c.createRadialGradient(w / 2, h * 0.28, 0, w / 2, h * 0.28, w); gr.addColorStop(0, rgba(ac, 0.35)); gr.addColorStop(1, rgba(ac, 0)); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    barraEstado(c, w, P, t, true);
    const tc = o.contestar !== undefined && o.contestar !== null ? o.contestar : null, tf = o.colgar !== undefined && o.colgar !== null ? o.colgar : null;
    const enCurso = tc !== null && t >= tc && (tf === null || t < tf);
    const terminada = tf !== null && t >= tf;
    const ya = h * 0.27;
    if (!enCurso && !terminada) for (let i = 0; i < 3; i++) {
      const f = ((t * 0.7 + i / 3) % 1);
      c.strokeStyle = `rgba(255,255,255,${0.28 * (1 - f)})`; c.lineWidth = 1.5; circ(c, w / 2, ya, 56 + f * 70); c.stroke();
    }
    const ga = c.createLinearGradient(0, ya - 56, 0, ya + 56); ga.addColorStop(0, tono(ac, 0, 0, 0.1)); ga.addColorStop(1, tono(ac, 0, 0, -0.1));
    c.fillStyle = ga; circ(c, w / 2, ya, 54); c.fill();
    c.fillStyle = "#ffffff"; c.font = F(600, 40); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(iniciales(contacto), w / 2, ya + 2);
    c.textBaseline = "alphabetic"; c.font = F(600, 32); c.fillText(contacto, w / 2, ya + 112);
    c.font = F(400, 17); c.fillStyle = "rgba(255,255,255,0.75)";
    let estado = o.subtitulo || "llamada entrante…";
    if (enCurso) { const s = Math.floor(t - tc); estado = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }
    if (terminada) estado = "Llamada finalizada";
    c.fillText(estado, w / 2, ya + 142);
    const yb = h - (tablet ? 140 : 128);
    if (!enCurso && !terminada) {
      const wig = Math.sin(t * 18) * Math.max(0, Math.sin(t * 2.4)) * 0.18;
      [[w * 0.26, "#ff3b30", "Rechazar", PI * 0.75], [w * 0.74, "#30d158", "Aceptar", wig]].forEach(([x, col, lab, rot]) => {
        c.fillStyle = col; circ(c, x, yb, 36); c.fill();
        c.save(); c.translate(x, yb); c.rotate(rot); icono(c, "telefono", 0, 0, 34, "#ffffff"); c.restore();
        c.fillStyle = "#ffffff"; c.font = F(500, 14); c.textAlign = "center"; c.fillText(lab, x, yb + 60);
      });
    } else if (enCurso) {
      const bot = [["silencio", "silenciar"], ["teclado", "teclado"], ["altavoz", "altavoz"], ["mas", "añadir"], ["video", "video"], ["persona", "contactos"]];
      bot.forEach(([gl, lab], i) => {
        const x = w / 2 + ((i % 3) - 1) * (tablet ? 130 : 104), y = h * 0.56 + Math.floor(i / 3) * 104;
        c.fillStyle = "rgba(255,255,255,0.16)"; circ(c, x, y, 34); c.fill(); icono(c, gl, x, y, 28, "#ffffff", 0.08);
        c.fillStyle = "rgba(255,255,255,0.85)"; c.font = F(500, 12.5); c.textAlign = "center"; c.fillText(lab, x, y + 54);
      });
      c.fillStyle = "#ff3b30"; circ(c, w / 2, yb + 8, 36); c.fill();
      c.save(); c.translate(w / 2, yb + 8); c.rotate(PI * 0.75); icono(c, "telefono", 0, 0, 34, "#ffffff"); c.restore();
    }
    barraInicio(c, w, h);
  };
  // feed vertical -------------------------------------------------
  const NOMBRES = ["@viajes.lucia", "@cocina_de_tomas", "@ritmo.urbano", "@datos.curiosos", "@mar.y.tabla", "@estudio.norte"];
  const TEXTOS = ["Atardecer en la costa, sin filtro 🌅", "La receta que nadie te contó (paso 3 👀)", "Así suena la ciudad a las 2 a. m.", "¿Sabías esto del universo?", "Primera ola del día", "Proceso completo en 30 segundos"];
  function escenaFeed(c, w, h, t, idx) {
    const tipo = ((idx % 4) + 4) % 4, sd = idx * 7 + semilla;
    if (tipo === 0) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#2b1a4a"); g.addColorStop(0.5, "#ff7a59"); g.addColorStop(0.62, "#ffc46b"); g.addColorStop(1, "#1a2440"); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = "#fff1c9"; circ(c, w * 0.5, h * 0.55 - Math.sin(t * 0.2) * 8, w * 0.13); c.fill();
      for (let k = 0; k < 3; k++) { c.fillStyle = ["#3a2a55", "#2a2346", "#1b1a33"][k]; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 10) c.lineTo(x, h * (0.6 + k * 0.08) + Math.sin(x * 0.012 + k * 2 + t * 0.1 * (k + 1)) * 20); c.lineTo(w, h); c.fill(); }
    } else if (tipo === 1) {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#0f3a5f"); g.addColorStop(1, "#3fd0c9"); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) { const r = 30 + H_(sd + i, 3) * 70, x = (H_(sd + i, 4) * w + t * 40 * (H_(sd + i, 5) - 0.5)) % w, y = (H_(sd + i, 6) * h + t * 30) % h; c.fillStyle = `rgba(255,255,255,${0.08 + H_(sd + i, 7) * 0.15})`; circ(c, x, y, r); c.fill(); }
    } else if (tipo === 2) {
      c.fillStyle = "#0a0d1c"; c.fillRect(0, 0, w, h);
      const g = c.createLinearGradient(0, 0, 0, h * 0.7); g.addColorStop(0, "#151a3a"); g.addColorStop(1, "#3a2348"); c.fillStyle = g; c.fillRect(0, 0, w, h * 0.7);
      for (let i = 0; i < 12; i++) { const bw = 30 + H_(sd + i, 8) * 40, bh = 180 + H_(sd + i, 9) * 320, x = i * (w / 11) - 10; c.fillStyle = "#0d1022"; c.fillRect(x, h * 0.78 - bh, bw, bh + h); for (let j = 0; j < 30; j++) if (H_(sd + i * 40 + j, 10) > 0.55) { c.fillStyle = H_(sd + i * 40 + j, 11) > 0.5 ? "#ffd27a" : "#9fd4ff"; c.fillRect(x + 5 + (j % 3) * (bw / 3.2), h * 0.78 - bh + 12 + Math.floor(j / 3) * 26, 5, 8); } }
    } else {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#8ed0ff"); g.addColorStop(0.45, "#d7f0ff"); g.addColorStop(0.46, "#1f6f9e"); g.addColorStop(1, "#0b3350"); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 8; k++) { c.strokeStyle = `rgba(255,255,255,${0.12 + k * 0.03})`; c.lineWidth = 2 + k; c.beginPath(); for (let x = 0; x <= w; x += 8) { const y = h * (0.5 + k * 0.06) + Math.sin(x * 0.02 + t * (1 + k * 0.2) + k) * (4 + k * 2); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    }
  }
  DIBUJO.feed = (c, w, h, t, o, P) => {
    const s = scrollEn(t, h) / h, i0 = Math.floor(s), f = s - i0;
    for (const k of [0, 1]) {
      const idx = i0 + k, y = (k - f) * h;
      if (y > h || y < -h) continue;
      c.save(); c.translate(0, y); c.beginPath(); c.rect(0, 0, w, h); c.clip();
      escenaFeed(c, w, h, t, idx + (o.semilla | 0));
      const v = c.createLinearGradient(0, h * 0.55, 0, h); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.6)"); c.fillStyle = v; c.fillRect(0, h * 0.5, w, h * 0.5);
      const n = ((idx % 6) + 6) % 6;
      c.fillStyle = "#ffffff"; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.font = F(700, 16); c.fillText(NOMBRES[n], 16, h - 112);
      c.font = F(400, 15); envolver(c, TEXTOS[n], w - 110).slice(0, 2).forEach((l, j) => c.fillText(l, 16, h - 88 + j * 20));
      c.font = F(500, 13); c.globalAlpha = 0.85; c.fillText("♪ sonido original", 16, h - 42); c.globalAlpha = 1;
      const cx = w - 34;
      const cuentas = [(12 + n * 7.3).toFixed(1).replace(".", ",") + " mil", String(180 + n * 41), String(900 + n * 113)];
      c.fillStyle = "#ffffff"; circ(c, cx, h * 0.42, 22); c.fill(); c.fillStyle = colorDe(NOMBRES[n]); circ(c, cx, h * 0.42, 20); c.fill();
      ["corazon", "comentario", "compartir"].forEach((gl, j) => {
        const yy = h * 0.52 + j * 68;
        c.save(); c.shadowColor = "rgba(0,0,0,0.35)"; c.shadowBlur = 6; icono(c, gl, cx, yy, 34, "#ffffff"); c.restore();
        c.fillStyle = "#ffffff"; c.font = F(600, 12.5); c.textAlign = "center"; c.fillText(cuentas[j], cx, yy + 34);
      });
      c.fillStyle = "rgba(255,255,255,0.25)"; c.fillRect(0, h - 3, w, 3); c.fillStyle = "#ffffff"; c.fillRect(0, h - 3, w * (((t * 0.08) + n * 0.13) % 1), 3);
      c.restore();
    }
    c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.font = F(600, 16);
    c.globalAlpha = 0.65; c.fillText("Siguiendo", w / 2 - 52, tablet ? 52 : 70); c.globalAlpha = 1; c.fillText("Para ti", w / 2 + 44, tablet ? 52 : 70);
    c.fillRect(w / 2 + 30, tablet ? 58 : 76, 28, 2.5);
    barraEstado(c, w, P, t, true);
    barraInicio(c, w, h);
  };
  // mapa ----------------------------------------------------------
  DIBUJO.mapa = (c, w, h, t, o, P) => {
    const osc = P.osc;
    c.fillStyle = osc ? "#1a1e26" : "#ebe8e1"; c.fillRect(0, 0, w, h);
    c.save(); c.translate(w / 2, h / 2); c.rotate(-0.21); c.translate(-w / 2, -h / 2);
    c.fillStyle = osc ? "#15324b" : "#a9d4f2"; c.beginPath(); c.moveTo(-200, h * 0.82); c.bezierCurveTo(w * 0.2, h * 0.74, w * 0.35, h * 0.95, w * 0.6, h * 1.3); c.lineTo(-200, h * 1.4); c.fill();
    c.fillStyle = osc ? "#1d3527" : "#cde8c4";
    [[0.75, 0.2, 70, 50], [0.18, 0.4, 55, 80], [0.62, 0.66, 60, 40]].forEach(([x, y, a, b]) => { c.beginPath(); c.ellipse(x * w, y * h, a, b, 0.3, 0, 2 * PI); c.fill(); });
    c.fillStyle = osc ? "#22262f" : "#e2ded5";
    for (let i = -3; i < 12; i++) for (let j = -3; j < 22; j++) if (H_(i * 50 + j, 21) > 0.3) { c.fillRect(i * 52 + 8, j * 52 + 8, 36, 36); }
    c.strokeStyle = osc ? "#2d333e" : "#ffffff"; c.lineWidth = 7;
    for (let i = -3; i < 12; i++) { c.beginPath(); c.moveTo(i * 52, -200); c.lineTo(i * 52, h + 200); c.stroke(); }
    for (let j = -3; j < 22; j++) { c.beginPath(); c.moveTo(-200, j * 52); c.lineTo(w + 200, j * 52); c.stroke(); }
    c.strokeStyle = osc ? "#4b4632" : "#ffd98a"; c.lineWidth = 12;
    c.beginPath(); c.moveTo(-200, 7 * 52); c.lineTo(w + 200, 7 * 52); c.stroke(); c.beginPath(); c.moveTo(4 * 52, -200); c.lineTo(4 * 52, h + 200); c.stroke();
    // ruta sobre la cuadrícula
    const ruta = [[2, 14], [2, 11], [4, 11], [4, 7], [6, 7], [6, 4], [5, 4], [5, 2.6]].map(([x, y]) => [x * 52, y * 52]);
    const largos = [0]; for (let i = 1; i < ruta.length; i++) largos.push(largos[i - 1] + Math.hypot(ruta[i][0] - ruta[i - 1][0], ruta[i][1] - ruta[i - 1][1]));
    const total = largos[largos.length - 1];
    const p = api.progreso !== null && api.progreso !== undefined ? sat(api.progreso) : sat((t - (o.t0 || 0)) / (o.duracion || 20));
    const enRuta = (d) => { for (let i = 1; i < ruta.length; i++) if (d <= largos[i]) { const u = (d - largos[i - 1]) / (largos[i] - largos[i - 1]); return [lerp(ruta[i - 1][0], ruta[i][0], u), lerp(ruta[i - 1][1], ruta[i][1], u), Math.atan2(ruta[i][1] - ruta[i - 1][1], ruta[i][0] - ruta[i - 1][0])]; } return [...ruta[ruta.length - 1], 0]; };
    const dAct = p * total, pos = enRuta(dAct);
    c.lineCap = "round"; c.lineJoin = "round";
    const trazo = (desde, hasta, col, ancho) => { c.strokeStyle = col; c.lineWidth = ancho; c.beginPath(); let first = true; for (let d = desde; d <= hasta + 0.01; d += 6) { const q = enRuta(Math.min(d, hasta)); first ? c.moveTo(q[0], q[1]) : c.lineTo(q[0], q[1]); first = false; } c.stroke(); };
    trazo(0, dAct, osc ? "#4a5060" : "#a5adbb", 9);
    trazo(dAct, total, tono(P.acento, 0, 0, -0.15), 13); trazo(dAct, total, P.acento, 8);
    const fin = ruta[ruta.length - 1];
    c.save(); c.translate(fin[0], fin[1] - 16); c.rotate(0.21); icono(c, "pin", 0, 0, 40, "#ea4335"); c.fillStyle = "#ffffff"; circ(c, 0, -5, 5); c.fill(); c.restore();
    c.fillStyle = rgba(P.acento, 0.18); circ(c, pos[0], pos[1], 26); c.fill();
    c.fillStyle = "#ffffff"; circ(c, pos[0], pos[1], 11); c.fill(); c.fillStyle = P.acento; circ(c, pos[0], pos[1], 8); c.fill();
    c.restore();
    // tarjetas
    barraEstado(c, w, P, t);
    const ty = tablet ? 40 : 54;
    c.fillStyle = "#1f7a4f"; rr(c, 10, ty, w - 20, 78, 18); c.fill();
    icono(c, "giro", 46, ty + 39, 34, "#ffffff", 0.12);
    c.fillStyle = "#ffffff"; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.font = F(700, 24);
    const metros = Math.max(10, Math.round((1 - ((p * 7) % 1)) * 300 / 10) * 10);
    c.fillText(metros + " m", 80, ty + 36); c.font = F(500, 15); c.globalAlpha = 0.9; c.fillText("Gira a la derecha", 80, ty + 60); c.globalAlpha = 1;
    const sh = 128, sy = h - sh;
    c.fillStyle = P.sup; c.shadowColor = "rgba(0,0,0,0.2)"; c.shadowBlur = 18; rr(c, 0, sy, w, sh + 30, 24); c.fill(); c.shadowColor = "transparent";
    c.fillStyle = P.sub; rr(c, w / 2 - 18, sy + 7, 36, 4, 2); c.fill();
    const min = Math.max(1, Math.ceil((o.minutos || 12) * (1 - p))), km = ((o.km || 3.4) * (1 - p)).toFixed(1).replace(".", ",");
    c.textAlign = "left"; c.fillStyle = "#1f9d5a"; c.font = F(700, 26); c.fillText(min + " min", 22, sy + 48);
    c.fillStyle = P.sub; c.font = F(400, 15); c.fillText(km + " km · " + (o.destino || "Destino"), 22, sy + 74);
    c.fillStyle = "#e5483e"; rr(c, w - 100, sy + 26, 80, 44, 22); c.fill(); c.fillStyle = "#ffffff"; c.font = F(600, 16); c.textAlign = "center"; c.fillText("Salir", w - 60, sy + 54);
    barraInicio(c, w, h, P.osc ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.75)");
  };
  // reproductor ---------------------------------------------------
  function arte(c, x, y, s, t, sd, col) {
    const g = c.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, tono(col, 0, 0, 0.1)); g.addColorStop(1, tono(col, 0.15, 0, -0.2));
    c.fillStyle = g; rr(c, x, y, s, s, 14); c.fill();
    c.save(); rr(c, x, y, s, s, 14); c.clip();
    for (let i = 0; i < 7; i++) { c.strokeStyle = `rgba(255,255,255,${0.1 + 0.05 * i})`; c.lineWidth = 3; circ(c, x + s * (0.3 + 0.4 * H_(sd + i, 31)), y + s * (0.3 + 0.4 * H_(sd + i, 32)), s * (0.1 + 0.12 * i)); c.stroke(); }
    c.restore();
  }
  function controles(c, w, y, play, P, col) {
    icono(c, "anterior", w / 2 - 92, y, 30, col);
    c.fillStyle = col; circ(c, w / 2, y, 34); c.fill(); icono(c, play ? "pausa" : "play", w / 2 + (play ? 0 : 3), y, 30, P.osc ? "#0b0d12" : "#ffffff");
    icono(c, "siguiente", w / 2 + 92, y, 30, col);
  }
  const mmss = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  DIBUJO.musica = (c, w, h, t, o, P) => {
    const col = o.color || P.acento, dur = o.duracion || 214;
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, tono(col, 0, -0.1, -0.18)); g.addColorStop(1, P.osc ? "#08090c" : "#f2f3f6"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    barraEstado(c, w, P, t, true);
    const s = Math.min(w - 64, 520), ax = (w - s) / 2, ay = tablet ? 90 : 96;
    c.save(); c.shadowColor = "rgba(0,0,0,0.4)"; c.shadowBlur = 30; c.shadowOffsetY = 14; arte(c, ax, ay, s, t, 5, col); c.restore();
    const transc = api.progreso !== null && api.progreso !== undefined ? api.progreso * dur : ((o.transcurrido || 0) + Math.max(0, t - (o.t0 || 0))) % dur;
    const yt = ay + s + 52;
    c.fillStyle = P.texto; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.font = F(700, 22); c.fillText(o.titulo || "Canción sin título", ax, yt);
    c.fillStyle = P.sub; c.font = F(400, 17); c.fillText(o.artista || "Artista", ax, yt + 26);
    icono(c, "corazon", ax + s - 12, yt - 8, 22, P.acento);
    const by = yt + 58;
    c.fillStyle = P.osc ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.12)"; rr(c, ax, by, s, 5, 2.5); c.fill();
    c.fillStyle = P.texto; rr(c, ax, by, s * transc / dur, 5, 2.5); c.fill(); circ(c, ax + s * transc / dur, by + 2.5, 7); c.fill();
    c.fillStyle = P.sub; c.font = F(500, 12.5); c.fillText(mmss(transc), ax, by + 26); c.textAlign = "right"; c.fillText("-" + mmss(dur - transc), ax + s, by + 26);
    controles(c, w, by + 82, o.pausado ? false : true, P, P.texto);
    // ecualizador sutil
    for (let i = 0; i < 24; i++) { const a = 0.5 + 0.5 * Math.sin(t * (5 + H_(i, 40) * 6) + i); c.fillStyle = rgba(col, 0.35); rr(c, ax + i * (s / 24) + 2, h - 56 - a * 26, s / 24 - 4, a * 26 + 2, 2); c.fill(); }
    barraInicio(c, w, h, P.osc ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.75)");
  };
  DIBUJO.video = (c, w, h, t, o, P, horiz) => {
    const dur = o.duracion || 95;
    const transc = api.progreso !== null && api.progreso !== undefined ? api.progreso * dur : ((o.transcurrido || 0) + Math.max(0, t - (o.t0 || 0))) % dur;
    c.fillStyle = "#000000"; c.fillRect(0, 0, w, h);
    const vw = w, vh = horiz ? h : w * 9 / 16, vy = horiz ? 0 : (tablet ? 70 : 92);
    c.save(); c.translate(0, vy); c.beginPath(); c.rect(0, 0, vw, vh); c.clip(); escenaFeed(c, vw, vh, t, (o.semilla | 0) + 3); c.restore();
    const by = vy + vh - 14;
    c.fillStyle = "rgba(255,255,255,0.3)"; c.fillRect(12, by, vw - 24, 3); c.fillStyle = "#ff3b30"; c.fillRect(12, by, (vw - 24) * transc / dur, 3); circ(c, 12 + (vw - 24) * transc / dur, by + 1.5, 6); c.fill();
    c.fillStyle = "#ffffff"; c.font = F(500, 12); c.textAlign = "left"; c.fillText(mmss(transc) + " / " + mmss(dur), 14, by - 8);
    if (!horiz) {
      barraEstado(c, w, P, t, true);
      c.fillStyle = "#f2f3f6"; c.font = F(700, 19); c.textAlign = "left"; envolver(c, o.titulo || "Cómo se hace: en 5 minutos", w - 32).slice(0, 2).forEach((l, i) => c.fillText(l, 16, vy + vh + 36 + i * 24));
      c.fillStyle = "#9aa0ab"; c.font = F(400, 14); c.fillText((o.artista || "Canal Taller") + " · 128 mil vistas", 16, vy + vh + 88);
      for (let i = 0; i < 3; i++) { const y = vy + vh + 120 + i * 112; c.save(); rr(c, 16, y, 150, 86, 10); c.clip(); escenaFeed(c, 150, 86, t * 0.3, i + 7); c.restore(); c.fillStyle = "#e6e8ec"; c.font = F(600, 14); c.fillText(["Lo que nadie te dice", "Versión completa", "Detrás de cámara"][i], 178, y + 24); c.fillStyle = "#8d94a5"; c.font = F(400, 12.5); c.fillText("hace " + (2 + i * 3) + " días", 178, y + 44); }
      barraInicio(c, w, h);
    }
  };
  // gráfico / bolsa -----------------------------------------------
  DIBUJO.grafico = (c, w, h, t, o, P) => {
    c.fillStyle = P.fondo; c.fillRect(0, 0, w, h);
    barraEstado(c, w, P, t);
    const baja = o.tendencia === "baja", col = baja ? "#ff453a" : "#30d158";
    const n = 90, sd = 900 + (o.semilla || 0);
    const vals = []; let v = 0;
    for (let i = 0; i < n; i++) { v += (H_(i, sd) - 0.5) * 2 + (baja ? -0.32 : 0.32); vals.push(v); }
    const mn = Math.min(...vals), mx = Math.max(...vals);
    const p = api.progreso !== null && api.progreso !== undefined ? sat(api.progreso) : sal3(sat((t - (o.t0 || 0)) / (o.duracion || 2.5)));
    const base = o.valor || 4812.36, cambio = (baja ? -1 : 1) * (1.24 + 0.0 * p);
    const valor = base * (1 + cambio / 100 * p);
    c.fillStyle = P.sub; c.font = F(500, 15); c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillText(o.simbolo || "IGL · Índice", 20, 82);
    c.fillStyle = P.texto; c.font = F(700, 22); c.fillText(o.nombre || "Índice Global", 20, 110);
    c.font = F(700, 42); c.letterSpacing = "-1px"; c.fillText(valor.toLocaleString("es-CL", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 20, 164); c.letterSpacing = "0px";
    c.fillStyle = col; c.font = F(600, 17); c.fillText((cambio * p >= 0 ? "+" : "") + (cambio * p).toFixed(2).replace(".", ",") + " %  hoy", 20, 192);
    const gx = 0, gy = 230, gw = w, gh = Math.min(330, h * 0.4);
    const X = (i) => gx + 8 + (gw - 16) * i / (n - 1), Y = (val) => gy + gh - 10 - (gh - 30) * (val - mn) / (mx - mn || 1);
    c.strokeStyle = P.linea; c.lineWidth = 1; c.setLineDash([3, 5]); c.beginPath(); c.moveTo(0, Y(vals[0])); c.lineTo(w, Y(vals[0])); c.stroke(); c.setLineDash([]);
    const m = Math.max(2, Math.floor(p * (n - 1)) + 1), fr = p * (n - 1) - (m - 2);
    const pts = []; for (let i = 0; i < m; i++) pts.push([X(i), Y(vals[i])]);
    if (m < n) { const a = vals[m - 1], b = vals[m]; pts[pts.length - 1] = [X(m - 2 + Math.min(1, fr)), Y(lerp(vals[m - 2], a, Math.min(1, fr)))]; void b; }
    const ga = c.createLinearGradient(0, gy, 0, gy + gh); ga.addColorStop(0, rgba(col, 0.32)); ga.addColorStop(1, rgba(col, 0));
    c.fillStyle = ga; c.beginPath(); c.moveTo(pts[0][0], gy + gh); pts.forEach((q) => c.lineTo(q[0], q[1])); c.lineTo(pts[pts.length - 1][0], gy + gh); c.fill();
    c.strokeStyle = col; c.lineWidth = 2.6; c.lineJoin = "round"; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke();
    const ult = pts[pts.length - 1];
    c.fillStyle = rgba(col, 0.25 + 0.15 * Math.sin(t * 5)); circ(c, ult[0], ult[1], 11); c.fill(); c.fillStyle = col; circ(c, ult[0], ult[1], 5); c.fill();
    const tabs = ["1D", "1S", "1M", "3M", "1A", "5A"], ty = gy + gh + 30;
    tabs.forEach((s, i) => { const x = 20 + i * ((w - 40) / 6) + (w - 40) / 12; if (i === 0) { c.fillStyle = P.sup2; rr(c, x - 22, ty - 18, 44, 28, 8); c.fill(); } c.fillStyle = i === 0 ? P.texto : P.sub; c.font = F(600, 14); c.textAlign = "center"; c.fillText(s, x, ty + 1); });
    const filas = [["Apertura", (base * 0.997).toFixed(2)], ["Máximo", (base * 1.016).toFixed(2)], ["Mínimo", (base * 0.991).toFixed(2)], ["Volumen", "2,4 M"]];
    filas.forEach(([a, b], i) => { const y = ty + 50 + i * 38; c.fillStyle = P.sub; c.textAlign = "left"; c.font = F(400, 15); c.fillText(a, 20, y); c.fillStyle = P.texto; c.textAlign = "right"; c.font = F(600, 15); c.fillText(String(b).replace(".", ","), w - 20, y); c.fillStyle = P.linea; c.fillRect(20, y + 13, w - 40, 1); });
    barraInicio(c, w, h, P.osc ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.75)");
  };
  // batería baja --------------------------------------------------
  DIBUJO.bateria = (c, w, h, t, o, P, horiz, ev) => {
    const nivel = o.nivel === undefined ? 5 : o.nivel;
    api.bateria = nivel;
    DIBUJO.bloqueo(c, w, h, t, {}, P);
    c.fillStyle = "rgba(0,0,0,0.45)"; c.fillRect(0, 0, w, h);
    const k = (t - (ev ? ev.t : -10)) / 0.45, e = pop(k), a = sat(k * 3);
    const mw = Math.min(300, w - 70), mh = 236, mx = (w - mw) / 2, my = h * 0.38;
    c.save(); c.globalAlpha = a; c.translate(w / 2, my + mh / 2); c.scale(0.85 + 0.15 * e, 0.85 + 0.15 * e); c.translate(-w / 2, -(my + mh / 2));
    c.fillStyle = P.osc ? "rgba(38,40,48,0.97)" : "rgba(248,248,250,0.97)"; rr(c, mx, my, mw, mh, 18); c.fill();
    const bx = w / 2 - 34, by = my + 28;
    c.strokeStyle = P.texto; c.lineWidth = 2.5; rr(c, bx, by, 64, 30, 7); c.stroke(); c.fillStyle = P.texto; rr(c, bx + 66, by + 9, 4, 12, 2); c.fill();
    c.fillStyle = "#ff3b30"; rr(c, bx + 4, by + 4, Math.max(4, 56 * nivel / 100) * (0.75 + 0.25 * Math.abs(Math.sin(t * 3))), 22, 4); c.fill();
    c.fillStyle = P.texto; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.font = F(700, 19); c.fillText("Batería baja", w / 2, my + 100);
    c.font = F(400, 14.5); c.fillStyle = P.sub; c.fillText(`Queda un ${nivel} % de batería.`, w / 2, my + 126);
    c.fillStyle = P.linea; c.fillRect(mx, my + mh - 92, mw, 1); c.fillRect(mx, my + mh - 46, mw, 1);
    c.fillStyle = P.acento; c.font = F(600, 16); c.fillText("Modo de ahorro", w / 2, my + mh - 63); c.font = F(400, 16); c.fillText("Cerrar", w / 2, my + mh - 17);
    c.restore();
  };
  // notas (tablet: escritura a mano que avanza) -------------------
  DIBUJO.notas = (c, w, h, t, o, P) => {
    c.fillStyle = "#fbf8f1"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(60,90,160,0.14)"; c.lineWidth = 1; for (let y = 150; y < h; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    barraEstado(c, w, paleta("claro", P.acento), t, false);
    c.fillStyle = "#111318"; c.font = F(700, tablet ? 34 : 26); c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillText(o.titulo || "Ideas", 32, tablet ? 100 : 96);
    const p = api.progreso !== null && api.progreso !== undefined ? sat(api.progreso) : sat((t - (o.t0 || 0)) / (o.duracion || 6));
    const lineas = 6, xm = w - 64;
    const totalL = lineas * (xm - 40) + 600;
    let resto = p * totalL;
    c.strokeStyle = "#20304f"; c.lineWidth = 2.6; c.lineCap = "round"; c.lineJoin = "round";
    for (let li = 0; li < lineas && resto > 0; li++) {
      const y0 = 150 + 34 * (li + 1) - 9, largo = (xm - 40) * (li === lineas - 1 ? 0.55 : 0.8 + 0.2 * H_(li, 60));
      const dib = Math.min(resto, largo); resto -= largo;
      c.beginPath();
      for (let x = 0; x <= dib; x += 1.5) {
        const wv = Math.sin(x * 0.42 + li) * 5 * (0.6 + 0.4 * Math.sin(x * 0.05 + li * 3)) + Math.sin(x * 0.11) * 2;
        const gap = Math.sin(x * 0.045 + li * 1.7) > 0.93;
        const X = 40 + x, Y = y0 + wv - 4;
        if (x === 0 || gap) c.moveTo(X, Y); else c.lineTo(X, Y);
      }
      c.stroke();
    }
    if (resto > 0) {   // círculo con flecha
      const q = Math.min(1, resto / 600), cx = w * 0.62, cy = 150 + 34 * 8.5;
      c.strokeStyle = "#e5483e"; c.lineWidth = 3.4; c.beginPath(); c.ellipse(cx, cy, 90, 46, -0.08, -PI * 0.6, -PI * 0.6 + 2 * PI * Math.min(1, q * 1.4)); c.stroke();
      if (q > 0.7) { const u = (q - 0.7) / 0.3; c.beginPath(); c.moveTo(cx - 100, cy + 40); c.lineTo(cx - 100 - 90 * u, cy + 40 + 60 * u); c.stroke(); }
    }
    barraInicio(c, w, h, "rgba(0,0,0,0.7)");
  };
  DIBUJO.imagen = (c, w, h, t, o, P) => {
    c.fillStyle = "#000"; c.fillRect(0, 0, w, h);
    const img = o.textura && o.textura.image;
    if (img && (img.width || img.naturalWidth)) {
      const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
      const k = o.ajuste === "contener" ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
      const dw = iw * k, dh = ih * k, sc = clamp(scrollEn(t, 300), 0, Math.max(0, dh - h));
      c.drawImage(img, (w - dw) / 2, o.ajuste === "contener" ? (h - dh) / 2 : -sc, dw, dh);
    }
    if (o.barra !== false) barraEstado(c, w, P, t, true);
  };
  DIBUJO.personal = (c, w, h, t, o, P, horiz) => {
    c.fillStyle = P.fondo; c.fillRect(0, 0, w, h);
    if (o.dibujar) { c.save(); o.dibujar(c, w, h, t, { paleta: P, escala: ESC, horizontal: horiz, icono: (n, x, y, s, col) => icono(c, n, x, y, s, col), fuente: F }); c.restore(); }
  };

  // ---------------------------------------------------------- superposiciones
  function bannerNotif(c, w, h, t, P) {
    for (const n of notifs) {
      const tau = t - n.t; if (tau < 0 || tau > n.dura + 0.6) continue;
      const ent = pop(tau / 0.55), sal = suave((tau - n.dura) / 0.4);
      const nw = tablet ? 420 : w - 16, x = (w - nw) / 2, y = lerp(-90, tablet ? 14 : 10, ent) - sal * 100;
      tarjetaNotif(c, x, y, nw, n, P, t, false);
    }
  }
  function capaToques(c, w, h, t, horiz) {
    const ondas = toques.map((q) => ({ t: q.t, x: q.en[0], y: q.en[1] }));
    for (const d of deslices) {
      const k = (t - d.t0) / d.dur; if (k < -0.1 || k > 1.3) continue;
      const u = sal3(k), x = lerp(d.desde[0], d.hasta[0], u), y = lerp(d.desde[1], d.hasta[1], u);
      c.fillStyle = `rgba(255,255,255,${0.32 * sat(1 - Math.abs(k - 0.4) * 1.6)})`; circ(c, x * w, y * h, 20); c.fill();
    }
    for (const q of ondas) {
      const k = (t - q.t) / 0.55; if (k < 0 || k > 1) continue;
      const X = (horiz ? q.y : q.x) * w, Y = (horiz ? 1 - q.x : q.y) * h;
      c.fillStyle = `rgba(255,255,255,${0.35 * (1 - k)})`; circ(c, X, Y, 14 + 30 * sal3(k)); c.fill();
      c.strokeStyle = `rgba(255,255,255,${0.55 * (1 - k)})`; c.lineWidth = 2; circ(c, X, Y, 18 + 44 * sal3(k)); c.stroke();
    }
  }
  function contenido(c, w, h, t, horiz) {
    const { m, prev, u } = modoEn(t);
    const P = paleta(m.op.tema || P0.tema, m.op.acento || acentoBase);
    const pinta = (ev, alpha, dx) => {
      const o = Object.assign(optsModo(ev.modo), ev.op);
      const Pm = paleta(o.tema || P0.tema, o.acento || acentoBase);
      const f = DIBUJO[ev.modo] || DIBUJO.bloqueo;
      c.save(); c.globalAlpha = alpha; c.translate(dx, 0);
      f(c, w, h, t, o, Pm, horiz, ev);
      c.restore();
    };
    if (u < 1 && prev) {
      if (m.trans === "deslizar") { const e = sal3(u); pinta(prev, 1, -e * w * 0.3); c.fillStyle = `rgba(0,0,0,${0.3 * e})`; c.fillRect(0, 0, w, h); pinta(m, 1, (1 - e) * w); }
      else if (m.trans === "corte") pinta(m, 1, 0);
      else { pinta(prev, 1, 0); pinta(m, suave(u), 0); }
    } else pinta(m, 1, 0);
    if (m.modo !== "bloqueo" && m.modo !== "bateria") bannerNotif(c, w, h, t, P);
    capaToques(c, w, h, t, horiz);
    return P;
  }
  let ultimaP = paleta(P0.tema, acentoBase);
  function dibujarPantalla(c, pw, ph, t) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    const enc = encendidoEn(t);
    if (enc <= 0.002) { c.fillStyle = "#000"; c.fillRect(0, 0, pw, ph); return; }
    c.setTransform(ESC, 0, 0, ESC, 0, 0);
    const u = sat(api.orientacion);
    if (u < 0.001) ultimaP = contenido(c, LW, LH, t, false);
    else if (u > 0.999) { c.translate(LW, 0); c.rotate(PI / 2); ultimaP = contenido(c, LH, LW, t, true); }
    else {
      c.fillStyle = "#000"; c.fillRect(0, 0, LW, LH);
      const a = u * PI / 2, e = suave(u);
      c.save(); c.translate(LW / 2, LH / 2); c.rotate(a); const s1 = lerp(1, LW / LH, e); c.scale(s1, s1); c.globalAlpha = 1 - suave((u - 0.35) / 0.3); c.translate(-LW / 2, -LH / 2); contenido(c, LW, LH, t, false); c.restore();
      c.save(); c.translate(LW / 2, LH / 2); c.rotate(a); const s2 = lerp(LW / LH, 1, e); c.scale(s2, s2); c.globalAlpha = suave((u - 0.35) / 0.3); c.translate(-LH / 2, -LW / 2); ultimaP = contenido(c, LH, LW, t, true); c.restore();
    }
  }
  // pantalla exterior del plegable
  function dibujarExterior(c, w, h, t) {
    const enc = encendidoEn(t) * (plegable ? suave((api.pliegue - 0.85) / 0.15) : 0);
    c.fillStyle = "#000"; c.fillRect(0, 0, w, h);
    if (enc <= 0.01) return;
    c.save(); c.globalAlpha = enc;
    const P = paleta("oscuro", acentoBase);
    const g = c.createRadialGradient(w * 0.3, h * 0.2, 0, w * 0.3, h * 0.2, w); g.addColorStop(0, rgba(P.acento, 0.55)); g.addColorStop(1, rgba(P.acento, 0)); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.font = F(600, 110); c.fillText(horaTexto(t), w / 2, h * 0.5);
    c.font = F(500, 30); c.globalAlpha = enc * 0.85; c.fillText(P0.fecha.split(",")[0], w / 2, h * 0.64);
    const n = notifs.filter((x) => x.t <= t).pop();
    if (n) { c.globalAlpha = enc; iconoApp(c, w / 2, h * 0.8, 60, n.color || P.acento, n.glifo || "mensaje"); }
    c.restore();
  }

  // ================================================================== POR CUADRO
  const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
  let mano = null;
  aplicarPostura();
  K.alCuadro((t) => {
    // pantalla y luz
    const enc = encendidoEn(t), b = Math.max(0, api.brillo);
    const ei = enc * b * (fisico ? 1 : 1.15);
    matPantalla.emissiveIntensity = ei;
    const Pm = ultimaP, lum = Pm.osc ? 0.45 : 1;
    luz.color.set(Pm.osc ? Pm.acento : "#f4f7ff").lerp(new THREE.Color(0xdfe8ff), 0.55);
    luz.intensity = ei * (op.luz === undefined ? 1 : op.luz) * lum * (tablet ? 0.35 : 0.12);
    // flash trasero apagado (se puede animar: partes.flash.material.emissiveIntensity)
    // plegable
    if (plegable) {
      const ang = sat(api.pliegue) * PI;
      pivSup.rotation.x = ang;
      rehacerLomo(ang);
    }
    // vibración: temblor + avance sobre superficie
    const vb = vibEn(t);
    const libre = !!mano || op.postura === "centro" || op.postura === "de_pie";
    const amp = vb.a * (libre ? 0.00032 : 0.00055) * (tablet ? 0.5 : 1);
    const n = Math.floor(t * 240);
    const jx = (H_(n, 91) - 0.5) * 2, jy = (H_(n, 92) - 0.5) * 2, jr = (H_(n, 93) - 0.5) * 2;
    if (!libre && !enSoporte) {
      // sobre la mesa: en el plano de apoyo (x, z del mundo) — el cuerpo está girado por la postura
      const avance = 0.0045, girar = 3.2 * G;
      _v.set(vb.dx * avance + jx * amp, 0, vb.dz * avance + jy * amp);
      vibra.position.copy(_v.applyQuaternion(_q.copy(postura.quaternion).invert()));
      vibra.quaternion.setFromAxisAngle(_v2.set(0, 1, 0).applyQuaternion(_q), vb.giro * girar + jr * amp * 9);
    } else {
      vibra.position.set(jx * amp, jy * amp * 0.6, 0);
      vibra.rotation.set(0, 0, jr * amp * 6);
    }
    // en la mano de una persona
    if (mano) colocarEnMano(t);
  });

  // ================================================================== MANOS Y PERSONAS
  // Agarre (coordenadas del cuerpo): la palma va contra el dorso, algo bajo el centro; el pulgar alcanza la pantalla
  const agarre = {
    mano: { pos: [0, -Hh * 0.12, -D / 2 - 0.004], arriba: [0, 1, 0], normal: [0, 0, -1] },
    oreja: { pos: [0, Hh / 2 - 0.009, D / 2] },
    pulgar: { pos: [Wd * 0.22, cyD - Hd * 0.12, zD] },
    pantalla: { ancho: Wd, alto: Hd, centro: [(bisL - bisR) / 2, cyD, zD] },
  };
  function colocarEnMano(t) {
    const p = mano.persona, f = p.raiz ? p : p.api || p;
    if (t < mano.desde || t > mano.hasta) return;
    const raizP = f.raiz || f.grupo; raizP.updateMatrixWorld(true);
    const br = f.brazos[mano.lado], s = mano.lado === "I" ? 1 : -1;
    const W0 = br.muneca.matrixWorld;
    const palma = new THREE.Vector3(0, -0.055 * (f.escala ? 1 : 1), 0.006).applyMatrix4(W0);
    const dedos = new THREE.Vector3(0, -1, 0).transformDirection(W0);
    const cab = f.cabeza; cab.updateMatrixWorld(true);
    const ojos = new THREE.Vector3(0, 0.13, 0.09).applyMatrix4(cab.matrixWorld);
    const g = raiz;
    let n, up, centro;
    if (mano.modo === "hablar") {
      const oreja = new THREE.Vector3(-s * 0.0, 0.12, 0).applyMatrix4(cab.matrixWorld);
      const fuera = new THREE.Vector3(s, 0, 0).transformDirection(cab.matrixWorld);
      const lado = new THREE.Vector3(s * 0.108, 0.125, 0.0).applyMatrix4(cab.matrixWorld);
      const boca = new THREE.Vector3(s * 0.05, 0.035, 0.085).applyMatrix4(cab.matrixWorld);
      void oreja;
      n = fuera.clone().negate();
      up = lado.clone().sub(boca).normalize(); up.sub(n.clone().multiplyScalar(up.dot(n))).normalize();
      centro = lado.clone().add(fuera.clone().multiplyScalar(D / 2 + 0.006)).add(up.clone().multiplyScalar(-(Hh / 2 - 0.012)));
    } else {
      n = ojos.clone().sub(palma).normalize();
      if (mano.modo === "mostrar") { const frente = new THREE.Vector3(0, 0, 1).transformDirection(raizP.matrixWorld); n = frente.clone().lerp(new THREE.Vector3(0, 0.15, 0), 0.1).normalize(); }
      up = dedos.clone().sub(n.clone().multiplyScalar(dedos.dot(n))).normalize();
      if (up.lengthSq() < 0.01) up.set(0, 1, 0);
      centro = palma.clone().add(n.clone().multiplyScalar(D / 2 + 0.0135)).add(up.clone().multiplyScalar(Hh * 0.12));
      if (f.marcoAgarre) { const mg = f.marcoAgarre(mano.lado, { ancho: W, alto: Hh, grosor: D }); centro = mg.pos; n = mg.normal; up = mg.arriba.clone(); }   // persona con manos de dedos
    }
    const x = new THREE.Vector3().crossVectors(up, n).normalize();
    up.crossVectors(n, x).normalize();
    _m.makeBasis(x, up, n);
    const par = g.parent;
    const qW = new THREE.Quaternion().setFromRotationMatrix(_m);
    if (par && par !== V.escena) {
      par.updateMatrixWorld(true);
      const inv = par.matrixWorld.clone().invert();
      centro.applyMatrix4(inv); qW.premultiply(new THREE.Quaternion().setFromRotationMatrix(par.matrixWorld).invert());
    }
    g.position.copy(centro); g.quaternion.copy(qW);
  }
  api.sostener = function (persona, o) {
    o = Object.assign({ lado: "D", modo: "mirar", desde: -1e9, hasta: 1e9 }, o || {});
    if (sombraC) sombraC.visible = false;
    postura.position.set(0, 0, 0); postura.rotation.set(0, 0, 0);
    if (partes.soporte) partes.soporte.visible = false;
    enSoporte = false;
    mano = { persona: persona.raiz ? persona : persona.api || persona, lado: o.lado === "I" || o.lado === "izq" ? "I" : "D", modo: o.modo, desde: o.desde, hasta: o.hasta };
    if (mano.persona.agarrar) mano.persona.agarrar(raiz, { lado: mano.lado, tipo: "plano", sinGiro: o.modo !== "hablar", ir: o.modo === "hablar" });
    return api;
  };
  api.soltar = function () { mano = null; return api; };
  // Poses sugeridas para la pieza persona (grados; solo brazo del lado y cabeza): mézclalas con la del resto.
  api.poseSostener = function (modo, lado, t) {
    lado = lado === "I" || lado === "izq" ? "I" : "D"; t = t || 0;
    const r = Math.sin(t * 1.3) * 1.2, p = {};
    if (modo === "hablar") {
      p["hombro" + lado] = [28, 0, 38]; p["codo" + lado] = 142; p["muneca" + lado] = [0, 0, -20]; p["dedos" + lado] = 30;
      p.cabeza = [4, 0, lado === "D" ? 6 : -6];
    } else if (modo === "mostrar") {
      p["hombro" + lado] = [72 + r, 0, 4]; p["codo" + lado] = 24; p["muneca" + lado] = [10, 0, 0]; p["dedos" + lado] = 30;
    } else {
      p["hombro" + lado] = [22 + r, 0, -44]; p["codo" + lado] = 96; p["muneca" + lado] = [-8, 0, 4]; p["dedos" + lado] = 35;
      p.cabeza = [20, 0, 0]; p.cuello = [6, 0, 0];
    }
    return p;
  };
  // Plano subjetivo: manos propias pegadas a la cámara sosteniendo este teléfono (U.manosPOV)
  api.pov = function (U, o) {
    U = U || K.U;
    if (sombraC) sombraC.visible = false;
    if (partes.soporte) partes.soporte.visible = false;
    enSoporte = false; op.postura = "centro"; postura.position.set(0, 0, 0); postura.rotation.set(0, 0, 0);
    if (raiz.parent) raiz.parent.remove(raiz);
    raiz.position.set(0, 0, 0); raiz.rotation.set(0, 0, 0);
    return U.manosPOV(Object.assign({ telefono: { grupo: raiz, ancho: Wt, alto: Ht } }, o || {}));
  };
  api.aMundo = (p) => { raiz.updateMatrixWorld(true); return new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(cuerpo.matrixWorld); };
  api.agarre = agarre;
  api.medidas = { ancho: W, alto: Hh, grosor: D, pantalla: [Wd, Hd], conFunda: [Wt, Ht, frenteZ - dorsoZ], logico: [LW, LH] };
  api.partes = partes;
  api.textura = tex;
  api.grupo = raiz;
  construido = true;
  return api;
});
// raíz del proyecto (para cargar la fuente de la pantalla aunque la escena no cargue fuentes.css)
(function () {
  try {
    const s = document.currentScript && document.currentScript.src;
    if (s) VMBiblioteca.__raizCelular = s.replace(/biblioteca\/piezas\/celular\.js.*$/, "");
  } catch (e) { /* nada */ }
})();
