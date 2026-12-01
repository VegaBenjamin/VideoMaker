/* vm-boceto.js — bocetos 2D baratos para el storyboard (storyboard/escena_NN.html).
 *
 * El storyboard es un boceto de cómo quedará el plano, no el cuadro final: muestra dónde están las
 * figuras y los objetos, qué encuadre y movimiento tiene la cámara, de dónde viene la luz y hacia
 * dónde caen las sombras, y qué texto va en pantalla. Sin Three.js, sin mundo.js, sin subtítulos.
 *
 *   const B = VMBoceto.crear({ plano: "01", tipo: "plano general", angulo: "picado", camara: "dolly in lento" });
 *   B.horizonte(1150);
 *   B.luz({ x: 820, y: 420, nombre: "farola", hacia: [620, 1300] });   // declara la luz antes que las figuras
 *   B.objeto({ x: 640, y: 1300, w: 260, h: 300, nombre: "parada" });
 *   B.figura({ x: 560, y: 1300, alto: 300, nombre: "tú", pose: "pie", mira: "izq" });
 *   B.encuadreInicial({ x: 140, y: 380, w: 800, h: 1420 });             // dónde empieza la cámara si se mueve
 *   B.flecha([560, 1000], [380, 1000], "se gira");
 *   B.texto("Esperas el último autobús", { y: 1480 });                   // texto en pantalla (zona segura)
 *   B.nota("Luz de sodio cálida; el resto en penumbra. Corte seco al bus.");
 *   VM.listo();
 *
 * Coordenadas en px del lienzo 1080×1920; `y` de figuras y objetos es el suelo (sus pies).
 */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const TINTA = "#2b2b2b", CAM = "#d23c3c", LUZ = "#e0a020", PAPEL = "#f4f1ea";
  const el = (tag, at, padre) => {
    const n = document.createElementNS(NS, tag);
    for (const k in at) n.setAttribute(k, at[k]);
    if (padre) padre.appendChild(n);
    return n;
  };
  const rotulo = (g, x, y, txt, op = {}) => {
    const t = el("text", { x, y, "text-anchor": op.ancla || "middle", fill: op.color || TINTA,
      "font-family": "Patrick Hand, sans-serif", "font-size": op.tam || 34 }, g);
    t.textContent = txt;
    return t;
  };

  function crear(op = {}) {
    const lienzo = document.getElementById("lienzo");
    lienzo.style.background = op.fondo || PAPEL;
    const svg = el("svg", { width: 1080, height: 1920, viewBox: "0 0 1080 1920",
      style: "position:absolute;inset:0" });
    lienzo.appendChild(svg);
    const defs = el("defs", {}, svg);
    for (const [id, c] of [["fc", CAM], ["ft", TINTA], ["fl", LUZ]]) {
      const m = el("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 7, markerHeight: 7,
        orient: "auto-start-reverse" }, defs);
      el("path", { d: "M0,0 L10,5 L0,10 z", fill: c }, m);
    }
    const capas = { fondo: el("g", {}, svg), sombras: el("g", { opacity: 0.25 }, svg), cosas: el("g", {}, svg),
      encima: el("g", {}, svg) };
    const luces = [];
    const trazo = { stroke: TINTA, "stroke-width": 6, "stroke-linecap": "round", "stroke-linejoin": "round",
      fill: "none" };

    // cabecera: plano, escala, ángulo y cámara
    const cab = [op.plano && `Plano ${op.plano}`, op.tipo, op.angulo].filter(Boolean).join(" · ");
    if (cab) rotulo(capas.encima, 540, 150, cab, { tam: 44 });
    if (op.camara) rotulo(capas.encima, 540, 205, `cámara: ${op.camara}`, { color: CAM, tam: 38 });

    // sombra proyectada lejos de la luz más cercana (la luz se declara antes que las figuras)
    function sombra(x, y, ancho) {
      if (!luces.length) { el("ellipse", { cx: x, cy: y, rx: ancho * 0.6, ry: 12, fill: TINTA }, capas.sombras); return; }
      const l = luces.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a));
      const dx = x - l.x, largo = Math.min(260, Math.max(60, Math.abs(dx) * 0.6 + 60));
      const dir = dx === 0 ? 0 : Math.sign(dx);
      el("ellipse", { cx: x + dir * largo / 2, cy: y + 4, rx: ancho * 0.45 + largo / 2, ry: 14, fill: TINTA },
        capas.sombras);
    }

    const B = {
      svg, capas,
      horizonte(y, op2 = {}) {
        el("line", { x1: 40, y1: y, x2: 1040, y2: y, ...trazo, "stroke-width": 3,
          "stroke-dasharray": op2.punteado ? "14 12" : "none" }, capas.fondo);
        if (op2.nombre) rotulo(capas.fondo, 60, y - 14, op2.nombre, { ancla: "start", tam: 28 });
        return B;
      },
      /** Fuente de luz: icono, rayos y, con `hacia`, un cono hasta ese punto. */
      luz({ x, y, nombre = "luz", hacia, color = LUZ }) {
        luces.push({ x, y });
        const g = el("g", {}, capas.fondo);
        if (hacia) {
          const [hx, hy] = hacia, a = Math.atan2(hy - y, hx - x), d = Math.hypot(hx - x, hy - y), s = 0.32;
          el("path", { d: `M${x},${y} L${x + Math.cos(a - s) * d},${y + Math.sin(a - s) * d} ` +
            `L${x + Math.cos(a + s) * d},${y + Math.sin(a + s) * d} z`, fill: color, opacity: 0.18 }, g);
        }
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          el("line", { x1: x + Math.cos(a) * 34, y1: y + Math.sin(a) * 34, x2: x + Math.cos(a) * 58,
            y2: y + Math.sin(a) * 58, stroke: color, "stroke-width": 6, "stroke-linecap": "round" }, g);
        }
        el("circle", { cx: x, cy: y, r: 24, fill: color }, g);
        rotulo(g, x, y - 76, nombre, { color: "#9a6a00", tam: 30 });
        return B;
      },
      /** Figura humana con extremidades unidas al tronco. pose: pie | camina | sentado | agachado | brazos_arriba. */
      figura({ x, y, alto = 300, nombre, pose = "pie", mira = "der", color = TINTA }) {
        const s = alto / 300, m = mira === "izq" ? -1 : 1, g = el("g", {}, capas.cosas);
        const t = { ...trazo, stroke: color, "stroke-width": 7 * Math.max(s, 0.6) };
        const P = (px, py) => `${x + px * s * m},${y - py * s}`;
        const cadera = pose === "sentado" ? [0, 110] : pose === "agachado" ? [0, 120] : [0, 160];
        const hombro = [cadera[0] + (pose === "agachado" ? 25 : 0), cadera[1] + 105];
        const piernas = {
          pie: [[[-18, 80], [-22, 0]], [[18, 80], [22, 0]]],
          camina: [[[-30, 80], [-60, 0]], [[30, 80], [55, 10]]],
          sentado: [[[60, 110], [70, 0]], [[55, 100], [80, 0]]],
          agachado: [[[45, 70], [10, 0]], [[-20, 60], [-40, 0]]],
          brazos_arriba: [[[-18, 80], [-22, 0]], [[18, 80], [22, 0]]],
        }[pose] || [[[-18, 80], [-22, 0]], [[18, 80], [22, 0]]];
        const brazos = pose === "brazos_arriba"
          ? [[[-45, hombro[1] + 50], [-55, hombro[1] + 110]], [[45, hombro[1] + 50], [55, hombro[1] + 110]]]
          : pose === "camina"
            ? [[[-30, hombro[1] - 55], [-45, hombro[1] - 105]], [[35, hombro[1] - 50], [60, hombro[1] - 90]]]
            : [[[-28, hombro[1] - 60], [-30, hombro[1] - 115]], [[28, hombro[1] - 60], [35, hombro[1] - 112]]];
        for (const [rod, pie] of piernas) el("path", { d: `M${P(...cadera)} L${P(...rod)} L${P(...pie)}`, ...t }, g);
        el("path", { d: `M${P(...cadera)} L${P(...hombro)}`, ...t }, g);
        for (const [codo, mano] of brazos) el("path", { d: `M${P(...hombro)} L${P(...codo)} L${P(...mano)}`, ...t }, g);
        const [cx, cy] = P(hombro[0], hombro[1] + 42).split(",").map(Number);
        el("circle", { cx, cy, r: 34 * s, ...t, fill: PAPEL }, g);
        el("line", { x1: cx, y1: cy, x2: cx + 26 * s * m, y2: cy, ...t, "stroke-width": 4 }, g); // hacia dónde mira
        sombra(x, y, 60 * s);
        if (nombre) rotulo(g, x, y + 50, nombre, { tam: 32 });
        return B;
      },
      /** Objeto o decorado: caja, circulo o una silueta libre (`d` en coordenadas absolutas). */
      objeto({ x, y, w = 200, h = 200, nombre, forma = "caja", d, relleno = "none", color = TINTA }) {
        const g = el("g", {}, capas.cosas), t = { ...trazo, stroke: color, fill: relleno };
        if (d) el("path", { d, ...t }, g);
        else if (forma === "circulo") el("ellipse", { cx: x, cy: y - h / 2, rx: w / 2, ry: h / 2, ...t }, g);
        else el("rect", { x: x - w / 2, y: y - h, width: w, height: h, rx: 10, ...t }, g);
        if (y > 0 && forma !== "flotante") sombra(x, y, w / 2);
        if (nombre) rotulo(g, x, y - h / 2 + 12, nombre, { tam: 30 });
        return B;
      },
      /** Encuadre donde empieza la cámara (punteado) si el plano termina en el lienzo completo, o al revés. */
      encuadreInicial({ x, y, w, h }, etiqueta = "inicio") {
        el("rect", { x, y, width: w, height: h, fill: "none", stroke: CAM, "stroke-width": 5,
          "stroke-dasharray": "22 14" }, capas.encima);
        rotulo(capas.encima, x + 12, y + 40, etiqueta, { ancla: "start", color: CAM, tam: 30 });
        return B;
      },
      /** Flecha de movimiento (acción en tinta, cámara en rojo con `camara: true`). */
      flecha(de, a, etiqueta, op2 = {}) {
        const c = op2.camara ? CAM : TINTA, g = el("g", {}, capas.encima);
        el("line", { x1: de[0], y1: de[1], x2: a[0], y2: a[1], stroke: c, "stroke-width": 6,
          "stroke-linecap": "round", "marker-end": `url(#${op2.camara ? "fc" : "ft"})` }, g);
        if (etiqueta) rotulo(g, (de[0] + a[0]) / 2, (de[1] + a[1]) / 2 - 18, etiqueta, { color: c, tam: 30 });
        return B;
      },
      /** Texto en pantalla del video final, como caja punteada en su posición. */
      texto(txt, { x = 540, y = 1450, tam = 56 } = {}) {
        const g = el("g", {}, capas.encima);
        const r = rotulo(g, x, y, txt, { tam, color: "#1a1a1a" });
        r.setAttribute("font-family", "Poppins, sans-serif"); r.setAttribute("font-weight", "700");
        const bb = r.getBBox();
        el("rect", { x: bb.x - 18, y: bb.y - 10, width: bb.width + 36, height: bb.height + 20, fill: "none",
          stroke: TINTA, "stroke-width": 3, "stroke-dasharray": "10 8" }, g);
        g.setAttribute("data-importante", "");
        return B;
      },
      /** Nota de dirección al pie (luz, ritmo, sonido). No forma parte del video. */
      nota(txt) {
        const lineas = String(txt).match(/.{1,46}(\s|$)/g) || [txt];
        lineas.forEach((l, i) => rotulo(capas.encima, 540, 1690 + i * 40, l.trim(), { tam: 32, color: "#555" }));
        return B;
      },
    };
    return B;
  }

  window.VMBoceto = { crear };
})();
