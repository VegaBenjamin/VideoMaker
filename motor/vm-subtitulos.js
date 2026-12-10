/* VideoMaker: subtítulos dibujados DENTRO de la escena (DOM), a partir de VM.escena.palabras.
 *
 * Para estilos cuyo subtítulo no puede quemarse con el sistema estándar (scripts/vmlib/subtitulos.py), por
 * ejemplo uno de explicación: arriba, palabras ya dichas en gris, palabra activa en blanco y más
 * gruesa, y opcionalmente las palabras clave en otro color. NUNCA se encierran palabras en cajas de
 * selección (recuadros con asas): es una regla general del usuario y el módulo ya no las dibuja.
 *
 * Carga (después de vm-runtime.js):  <script src="../../../motor/vm-subtitulos.js"></script>
 *
 *   const sub = VMSubtitulos.crear({
 *     y: 300,                 // borde superior del bloque, px (debe quedar ≥ VM.zona.y_min)
 *     ancho: 700,             // ancho máximo, centrado en x = 540 (nunca más de 700)
 *     fuente: "Figtree", tamano: 70, interlineado: 1.18, peso: 500, pesoActivo: 760,
 *     color: "#ffffff", colorPrevio: "rgba(190,186,214,0.62)", mayusculas: false, sombra: true,
 *     maxPalabras: 6, maxLineas: 2, pausa: 0.35,      // cortes de bloque: puntuación, pausas, ancho
 *     velo: true,             // halo oscuro suave detrás del bloque (legible sobre 3D con textura)
 *     clave: "auto" | ["palabra", 12, …] | (texto, i) => bool,   // palabras clave (texto o índice)
 *     colorClave: "#ffc43d" | null,  // color de las palabras clave; null (por defecto) = sin marcar
 *     entrada: {desenfoque: 8, dur: 0.18},           // opcional: la palabra nueva entra desenfocada
 *     (preajuste para historias: U.subtitulos() en motor/vm-utileria.js)
 *     textoDemo: "Texto de ejemplo…", ppsDemo: 3.1,   // si la escena no tiene tiempos (componentes)
 *   });
 *   sub.alto  → px que ocupa el bloque (para dejar libre la franja y ≈ y … y + sub.alto)
 *
 * Reglas: todo depende de t (se actualiza en VM.trasCuadro); el bloque se centra en x = 540, mide ≤ 700 px
 * y lleva data-importante (el chequeo de zonas lo mide). Si una escena usa este módulo, el video se unifica
 * SIN subtítulos quemados: en instrucciones.json pon "subtitulos": {"activo": false, …} (o usa
 * `.\vm.cmd unificar <video> --sin-subtitulos`). subtitulos.srt se sigue escribiendo para publicar.
 */
(function () {
  "use strict";
  const W = window;
  const VM = W.VM;
  if (!VM) { console.error("[VMSubtitulos] Falta motor/vm-runtime.js antes de motor/vm-subtitulos.js"); return; }

  const VACIAS = new Set(("a al algo ante bajo cada como con contra cual cuando de del desde donde durante el ella ellas " +
    "ellos en entre era eres es esa ese eso esta este esto estos fue ha hace hacia hasta hay la las le les lo los mas " +
    "me mi mientras muy no nos o otra otro para pero por porque que quien se sea ser si sin sobre son su sus tambien " +
    "te tiene tu tus un una uno unos y ya yo").split(" "));
  const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]/gu, "");
  const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
  const ease = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);

  function inyectarCSS() {
    if (document.getElementById("vms-css")) return;
    const st = document.createElement("style");
    st.id = "vms-css";
    st.textContent = `
      .vms { position: absolute; left: 190px; width: 700px; text-align: center; pointer-events: none; z-index: 30; }
      .vms-bloque { position: relative; display: none; text-wrap: balance; }
      .vms-velo { position: absolute; left: -110px; right: -110px; top: -70px; bottom: -70px; z-index: -1;
        background: radial-gradient(closest-side, rgba(3,4,7,0.66), rgba(3,4,7,0.4) 60%, rgba(3,4,7,0)); }
      .vms-p { display: none; position: relative; z-index: 1; }
      .vms-p.dicha, .vms-p.activa { display: inline-block; }
      .vms-caja { position: absolute; z-index: 0; box-sizing: border-box; }
      .vms-asa { position: absolute; width: 16px; height: 16px; border-radius: 50%; box-sizing: border-box;
        border: 3px solid #fff; }
    `;
    document.head.appendChild(st);
  }

  function palabrasDemo(texto, pps) {
    const out = [];
    let t = 0.08;
    for (const w of String(texto).split(/\s+/).filter(Boolean)) {
      const d = Math.max(0.14, (0.17 + w.length * 0.03) * 3.1 / pps);
      out.push({ texto: w, rel_inicio: t, rel_fin: t + d * 0.9 });
      t += d + (/[.,;:?!]$/.test(w) ? 0.18 : 0);
    }
    return out;
  }

  function crear(op) {
    op = Object.assign({
      y: 300, ancho: 700, fuente: "Figtree", tamano: 70, interlineado: 1.18, peso: 500, pesoActivo: 760,
      color: "#ffffff", colorPrevio: "rgba(190,186,214,0.62)", mayusculas: false, sombra: true,
      maxPalabras: 6, maxLineas: 2, pausa: 0.35, clave: "auto", textoDemo: "", ppsDemo: 3.1, velo: true, espaciado: 0,
    }, op || {});
    // Sin cajas de selección alrededor de palabras: regla general. Una opción `caja` heredada se ignora.
    if (op.caja) console.warn("[VMSubtitulos] `caja` está deshabilitada: los subtítulos nunca llevan cajas de selección");
    const caja = null;
    // entrada: {desenfoque: px, dur: s} → la palabra activa entra desenfocada y se aclara (opcional)
    const entrada = op.entrada ? Object.assign({ desenfoque: 8, dur: 0.18 }, op.entrada) : null;
    op.ancho = Math.min(op.ancho, 700);
    inyectarCSS();

    let palabras = (VM.escena && VM.escena.palabras) || [];
    if (!palabras.length && op.textoDemo) palabras = palabrasDemo(op.textoDemo, op.ppsDemo);

    const lienzo = document.getElementById("lienzo") || document.body;
    const raiz = document.createElement("div");
    raiz.className = "vms";
    raiz.setAttribute("data-importante", "");
    raiz.setAttribute("data-vm-subtitulos", "");
    const yMin = (VM.zona && VM.zona.y_min) || 290;
    raiz.style.top = Math.max(op.y, yMin + 4) + "px";
    raiz.style.left = (540 - op.ancho / 2) + "px";
    raiz.style.width = op.ancho + "px";
    raiz.style.font = `${op.peso} ${op.tamano}px/${op.interlineado} "${op.fuente}", sans-serif`;
    raiz.style.color = op.colorPrevio;
    if (op.mayusculas) raiz.style.textTransform = "uppercase";
    if (op.sombra) raiz.style.textShadow = typeof op.sombra === "string" ? op.sombra : "0 3px 18px rgba(0,0,0,0.65), 0 1px 3px rgba(0,0,0,0.5)";
    if (op.espaciado) raiz.style.letterSpacing = op.espaciado + "em";
    raiz.style.fontSynthesis = "none";   // una fuente de un solo peso no se engrosa de forma sintética
    lienzo.appendChild(raiz);

    const esClave = (() => {
      if (typeof op.clave === "function") return op.clave;
      if (Array.isArray(op.clave)) {
        const textos = new Set(op.clave.filter((x) => typeof x === "string").map(norm));
        const indices = new Set(op.clave.filter((x) => typeof x === "number"));
        return (texto, i) => indices.has(i) || textos.has(norm(texto));
      }
      return null; // "auto": se decide por bloque
    })();

    let bloques = null;
    const medidor = document.createElement("canvas").getContext("2d");

    function construir() {
      medidor.font = `${op.pesoActivo} ${op.tamano}px "${op.fuente}"`;
      const anchoDe = (ws) => medidor.measureText(ws.map((p) => op.mayusculas ? p.texto.toUpperCase() : p.texto).join(" ")).width;
      bloques = [];
      let actual = [];
      const cerrar = () => { if (actual.length) bloques.push({ palabras: actual }); actual = []; };
      palabras.forEach((p, i) => {
        const prev = actual[actual.length - 1];
        if (prev) {
          const pausa = p.rel_inicio - prev.p.rel_fin;
          const fuerte = /[.?!…:]$/.test(prev.p.texto);
          const coma = /[,;]$/.test(prev.p.texto) && actual.length >= 3;
          const lleno = actual.length >= op.maxPalabras ||
            anchoDe(actual.map((a) => a.p).concat([p])) > op.ancho * op.maxLineas * 0.9;
          if (fuerte || coma || lleno || pausa > op.pausa) cerrar();
        }
        actual.push({ p, i });
      });
      cerrar();
      // DOM de cada bloque
      for (const b of bloques) {
        b.el = document.createElement("div");
        b.el.className = "vms-bloque";
        if (op.velo) { const v = document.createElement("div"); v.className = "vms-velo"; b.el.appendChild(v); }
        b.spans = [];
        b.claves = [];
        b.palabras.forEach((w, k) => {
          const s = document.createElement("span");
          s.className = "vms-p";
          s.textContent = w.p.texto;
          b.el.appendChild(s);
          if (k < b.palabras.length - 1) b.el.appendChild(document.createTextNode(" "));
          b.spans.push(s);
        });
        // palabras clave
        let marcadas = [];
        if (esClave) marcadas = b.palabras.map((w, k) => (esClave(w.p.texto, w.i) ? k : -1)).filter((k) => k >= 0);
        else if (b.palabras.length >= 3) {
          const conCifra = b.palabras.findIndex((w) => /\d/.test(w.p.texto));
          if (conCifra >= 0) marcadas = [conCifra];
          else {
            let mejor = -1, largo = 6;
            b.palabras.forEach((w, k) => { const n = norm(w.p.texto); if (!VACIAS.has(n) && n.length > largo) { largo = n.length; mejor = k; } });
            if (mejor >= 0) marcadas = [mejor];
          }
        }
        b.clavesColor = op.colorClave ? new Set(marcadas) : null;   // se reaplica en cada cuadro (ver actualizar)
        if (op.colorClave) for (const k of marcadas) b.spans[k].style.color = op.colorClave;
        if (caja) {
          for (const k of marcadas) {
            const c = document.createElement("div");
            c.className = "vms-caja";
            c.style.border = `2px solid ${caja.color}`;
            c.style.background = caja.fondo;
            if (caja.asas) {
              for (const pos of [["-9px", "-9px", "", ""], ["", "", "-9px", "-9px"]]) {
                const a = document.createElement("div");
                a.className = "vms-asa";
                a.style.background = caja.asaRelleno === undefined ? caja.color : caja.asaRelleno;
                if (caja.asaBorde) a.style.borderColor = caja.asaBorde;
                [a.style.left, a.style.top, a.style.right, a.style.bottom] = pos;
                c.appendChild(a);
              }
            }
            b.el.appendChild(c);
            b.claves.push({ k, el: c });
          }
        }
        raiz.appendChild(b.el);
        b.inicio = b.palabras[0].p.rel_inicio;
        // tamaño de letra del bloque: si con todas las palabras ocupa más de maxLineas, se reduce
        b.el.style.display = "block";
        b.spans.forEach((s) => s.classList.add("activa"));
        let tam = op.tamano;
        const lh = () => tam * op.interlineado;
        while (b.el.offsetHeight > lh() * op.maxLineas + 2 && tam > op.tamano * 0.7) {
          tam -= 3;
          b.el.style.fontSize = tam + "px";
        }
        b.spans.forEach((s) => s.classList.remove("activa"));
        b.el.style.display = "";
      }
      api.alto = Math.ceil(op.tamano * op.interlineado * op.maxLineas);
    }

    function actualizar(t) {
      if (!bloques) construir();
      let bi = -1;
      for (let i = 0; i < bloques.length; i++) if (t >= bloques[i].inicio - 0.02) bi = i;
      bloques.forEach((b, i) => { b.el.style.display = i === bi ? "block" : "none"; });
      if (bi < 0) return;
      const b = bloques[bi];
      let activa = 0;
      b.palabras.forEach((w, k) => { if (t >= w.p.rel_inicio - 0.02) activa = k; });
      b.spans.forEach((s, k) => {
        s.classList.toggle("activa", k === activa);
        s.classList.toggle("dicha", k < activa);
        if (k === activa) {
          s.style.color = op.color;
          s.style.fontWeight = op.pesoActivo;
          const u = ease((t - b.palabras[k].p.rel_inicio) / 0.14);
          s.style.transform = `translateY(${((1 - u) * 6).toFixed(2)}px) scale(${(1.06 - 0.06 * u).toFixed(4)})`;
          if (entrada) {
            const ue = clamp((t - b.palabras[k].p.rel_inicio) / entrada.dur, 0, 1);
            s.style.filter = ue < 1 ? `blur(${(entrada.desenfoque * (1 - ue)).toFixed(2)}px)` : "";
            s.style.opacity = (0.35 + 0.65 * ue).toFixed(3);
          }
        } else {
          s.style.color = b.clavesColor && b.clavesColor.has(k) ? op.colorClave : "";   // la clave conserva su color antes y después de decirse
          s.style.fontWeight = ""; s.style.transform = ""; s.style.filter = ""; s.style.opacity = "";
        }
      });
      for (const c of b.claves) {
        const s = b.spans[c.k];
        const visible = c.k <= activa;
        c.el.style.display = visible ? "block" : "none";
        if (!visible) continue;
        const padX = 10, padY = 4;
        c.el.style.left = (s.offsetLeft - padX) + "px";
        c.el.style.top = (s.offsetTop + s.offsetHeight * 0.06 - padY) + "px";
        c.el.style.width = (s.offsetWidth + 2 * padX) + "px";
        c.el.style.height = (s.offsetHeight * 0.92 + 2 * padY) + "px";
        const u = ease((t - b.palabras[c.k].p.rel_inicio) / 0.18);
        c.el.style.opacity = u.toFixed(3);
        c.el.style.transform = `scale(${(0.92 + 0.08 * u).toFixed(4)})`;
      }
    }

    const api = { el: raiz, alto: Math.ceil(op.tamano * op.interlineado * op.maxLineas), actualizar,
      get bloques() { if (!bloques) construir(); return bloques; } };
    (VM.trasCuadro || VM.onFrame)((t) => actualizar(t));
    return api;
  }

  W.VMSubtitulos = { crear };
})();
