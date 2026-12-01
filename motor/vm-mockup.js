/* VideoMaker: mockups de dispositivo con capturas reales (videos de lanzamiento y presentación de apps/webs).
 *
 * Carga (después de vm-runtime.js y gsap):  <script src="../../../motor/vm-mockup.js"></script>
 * Las capturas salen de `.\vm.cmd web <url> <video>` → videos/<video>/fuente_web/*.jpg (desde una escena:
 * "../fuente_web/movil_completa.jpg").
 *
 *   const tel = VMMockup.dispositivo({
 *     tipo: "telefono" | "navegador" | "notebook",
 *     imagen: "../fuente_web/movil_completa.jpg",   // captura (puede ser más alta que la pantalla: se desplaza)
 *     dibujar: (ctx, w, h) => {…},  // alternativa a imagen: pinta una interfaz genérica en un canvas w×h
 *     altoDibujo: 2.2,              // con dibujar: alto del canvas en pantallas (para poder desplazarse)
 *     ancho: 500,              // ancho del dispositivo en px del lienzo (por defecto 500 / 940 / 960)
 *     x: 540, y: 960,          // centro en el lienzo
 *     url: "producto.com",     // texto de la barra de direcciones (navegador y notebook)
 *     tema: "oscuro" | "claro",// color del marco
 *     brillo: true,            // reflejo diagonal sobre la pantalla
 *     sombra: true,
 *     importante: false,       // true: el chequeo de zonas lo mide como elemento importante
 *     padre: document.getElementById("lienzo"),
 *   });
 *   tel.el            → contenedor (anímalo con GSAP: x, y, scale, rotationX/Y/Z con transformPerspective)
 *   tel.scroll        → px desplazados dentro de la pantalla (anímalo: VM.tl.to(tel, {scroll: 1400, duration: 3}, t))
 *   tel.scrollMax     → máximo desplazamiento posible (alto de la imagen − alto de la pantalla)
 *   tel.pantalla      → {ancho, alto} de la pantalla en px del lienzo
 *   tel.punto(fx, fy) → coordenadas del lienzo de un punto de la pantalla (fracciones 0..1 de lo visible),
 *                       para apuntar el cursor o un zoom a un botón de la captura
 *
 *   const cur = VMMockup.cursor({x: 700, y: 1300, escala: 1.4});      // flecha de ratón
 *   VM.tl.to(cur.el, {x: 600, y: 1100, duration: .7, ease: "power2.inOut"}, 2.0);
 *   cur.clic(2.7);   // pulso y onda en ese segundo
 *
 *   const toque = VMMockup.toque({x, y});  toque.en(3.1);   // dedo (círculo) para móvil
 *
 *   VMMockup.listo().then(() => VM.listo());   // OBLIGATORIO: espera a que las imágenes estén decodificadas
 *
 * Reglas: todo depende de t (las propiedades se aplican en cada cuadro); nada de scroll real del navegador.
 * Las capturas son del producto del usuario: no se usan capturas de terceros.
 */
(function () {
  "use strict";
  const W = window, VM = W.VM;
  if (!VM) { console.error("[VMMockup] Falta motor/vm-runtime.js antes de motor/vm-mockup.js"); return; }
  const cargas = [];

  function css() {
    if (document.getElementById("vmm-css")) return;
    const s = document.createElement("style");
    s.id = "vmm-css";
    s.textContent = `
      .vmm { position: absolute; left: 0; top: 0; transform-style: preserve-3d; will-change: transform; }
      .vmm-cuerpo { position: relative; box-sizing: border-box; }
      .vmm-pantalla { position: absolute; overflow: hidden; background: #000; }
      .vmm-pantalla img { position: absolute; left: 0; top: 0; width: 100%; display: block; will-change: transform; }
      .vmm-brillo { position: absolute; inset: 0; pointer-events: none;
        background: linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,255,255,.10) 42%, rgba(255,255,255,0) 55%); }
      .vmm-barra { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; box-sizing: border-box; }
      .vmm-punto { border-radius: 50%; }
      .vmm-url { flex: 1; margin: 0 14% 0 6%; border-radius: 999px; text-align: center; font-family: Inter, Poppins, system-ui, sans-serif;
        overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      .vmm-cursor { position: absolute; left: 0; top: 0; width: 34px; height: 50px; transform-origin: 0 0; z-index: 50; }
      .vmm-onda { position: absolute; left: -30px; top: -30px; width: 60px; height: 60px; border-radius: 50%;
        border: 3px solid rgba(255,255,255,.9); opacity: 0; }
      .vmm-toque { position: absolute; left: 0; top: 0; width: 70px; height: 70px; margin: -35px 0 0 -35px; border-radius: 50%;
        background: rgba(255,255,255,.35); border: 2px solid rgba(255,255,255,.8); opacity: 0; z-index: 50; }
    `;
    document.head.appendChild(s);
  }

  const MEDIDAS = {
    // proporciones de pantalla según las capturas de `vm web` (móvil 390×844, escritorio 1440×900)
    telefono: { ancho: 500, aspecto: 844 / 390 },
    navegador: { ancho: 940, aspecto: 900 / 1440 },
    notebook: { ancho: 960, aspecto: 900 / 1440 },
  };

  function dispositivo(op) {
    css();
    op = Object.assign({ tipo: "telefono", x: 540, y: 960, tema: "oscuro", brillo: true, sombra: true, url: "" }, op || {});
    const m = MEDIDAS[op.tipo] || MEDIDAS.telefono;
    const ancho = op.ancho || m.ancho;
    const oscuro = op.tema !== "claro";
    const marco = oscuro ? "#0d0e12" : "#e9eaee";
    const borde = oscuro ? "#2a2c33" : "#c9ccd3";
    const padre = op.padre || document.getElementById("lienzo") || document.body;

    const el = document.createElement("div");
    el.className = "vmm";
    if (op.importante) el.setAttribute("data-importante", "");  // el dispositivo es arte: puede rebasar la zona segura
    const cuerpo = document.createElement("div");
    cuerpo.className = "vmm-cuerpo";
    const pant = document.createElement("div");
    pant.className = "vmm-pantalla";
    const img = document.createElement("img");
    img.decoding = "sync";
    let pw, ph, cw, chh;

    if (op.tipo === "telefono") {
      const bisel = Math.round(ancho * 0.035);
      pw = ancho - 2 * bisel; ph = Math.round(pw * m.aspecto);
      cw = ancho; chh = ph + 2 * bisel;
      const r = Math.round(ancho * 0.14);
      Object.assign(cuerpo.style, { width: cw + "px", height: chh + "px", borderRadius: r + "px", background: marco,
        boxShadow: `inset 0 0 0 ${Math.max(2, ancho * 0.006)}px ${borde}` + (op.sombra ? `, 0 ${ancho * 0.08}px ${ancho * 0.18}px rgba(0,0,0,.55)` : "") });
      Object.assign(pant.style, { left: bisel + "px", top: bisel + "px", width: pw + "px", height: ph + "px",
        borderRadius: (r - bisel) + "px" });
      const isla = document.createElement("div");
      Object.assign(isla.style, { position: "absolute", left: "50%", top: bisel + pw * 0.03 + "px", width: pw * 0.28 + "px",
        height: pw * 0.075 + "px", marginLeft: -pw * 0.14 + "px", borderRadius: "999px", background: "#000", zIndex: 3 });
      cuerpo.appendChild(pant); cuerpo.appendChild(isla);
      for (const [lado, top, alto] of [["izq", .2, .07], ["izq", .3, .11], ["der", .26, .14]]) {
        const b = document.createElement("div");
        Object.assign(b.style, { position: "absolute", top: chh * top + "px", height: chh * alto + "px", width: ancho * 0.012 + "px",
          background: borde, borderRadius: "3px", [lado === "izq" ? "left" : "right"]: -ancho * 0.01 + "px" });
        cuerpo.appendChild(b);
      }
    } else {
      const barra = Math.round(ancho * 0.045);
      pw = op.tipo === "notebook" ? Math.round(ancho * 0.86) : ancho;
      ph = Math.round(pw * m.aspecto);
      const ventana = document.createElement("div");
      Object.assign(ventana.style, { position: "relative", width: pw + "px", height: ph + barra + "px",
        borderRadius: Math.round(ancho * 0.018) + "px", overflow: "hidden", background: marco,
        boxShadow: `inset 0 0 0 1px ${borde}` });
      const bar = document.createElement("div");
      bar.className = "vmm-barra";
      Object.assign(bar.style, { height: barra + "px", padding: `0 ${barra * 0.45}px`, gap: barra * 0.22 + "px",
        background: oscuro ? "#17181d" : "#f3f4f6", borderBottom: `1px solid ${borde}` });
      for (const c of ["#ff5f57", "#febc2e", "#28c840"]) {
        const p = document.createElement("div"); p.className = "vmm-punto";
        Object.assign(p.style, { width: barra * 0.26 + "px", height: barra * 0.26 + "px", background: c }); bar.appendChild(p);
      }
      const u = document.createElement("div"); u.className = "vmm-url"; u.textContent = op.url || "";
      Object.assign(u.style, { height: barra * 0.58 + "px", lineHeight: barra * 0.58 + "px", fontSize: barra * 0.34 + "px",
        background: oscuro ? "#24262d" : "#ffffff", color: oscuro ? "#a8acb8" : "#5b5f6b" });
      bar.appendChild(u);
      Object.assign(pant.style, { left: 0, top: barra + "px", width: pw + "px", height: ph + "px" });
      ventana.appendChild(bar); ventana.appendChild(pant);
      if (op.tipo === "notebook") {
        const marcoTapa = Math.round(ancho * 0.025);
        cw = pw + 2 * marcoTapa; chh = ph + barra + 2 * marcoTapa + Math.round(ancho * 0.045);
        const tapa = document.createElement("div");
        Object.assign(tapa.style, { position: "absolute", left: (ancho - cw) / 2 + "px", top: 0, width: cw + "px",
          height: ph + barra + 2 * marcoTapa + "px", borderRadius: Math.round(ancho * 0.03) + "px", background: marco,
          boxShadow: `inset 0 0 0 2px ${borde}` });
        ventana.style.position = "absolute"; ventana.style.left = marcoTapa + "px"; ventana.style.top = marcoTapa + "px";
        tapa.appendChild(ventana);
        const base = document.createElement("div");
        Object.assign(base.style, { position: "absolute", left: 0, top: ph + barra + 2 * marcoTapa + "px", width: ancho + "px",
          height: Math.round(ancho * 0.045) + "px", borderRadius: `0 0 ${ancho * 0.03}px ${ancho * 0.03}px`,
          background: oscuro ? "linear-gradient(#2c2e35,#111216)" : "linear-gradient(#f4f5f7,#c4c7ce)" });
        cuerpo.appendChild(tapa); cuerpo.appendChild(base);
        cw = ancho;
      } else {
        cw = pw; chh = ph + barra; cuerpo.appendChild(ventana);
      }
      Object.assign(cuerpo.style, { width: cw + "px", height: chh + "px",
        filter: op.sombra ? `drop-shadow(0 ${ancho * 0.04}px ${ancho * 0.06}px rgba(0,0,0,.5))` : "none" });
    }
    if (op.dibujar) {  // se dibuja cuando las fuentes ya cargaron (el canvas no espera por su cuenta)
      cargas.push(document.fonts.ready.then(() => {
        const esc = 2, cv = document.createElement("canvas");
        cv.width = Math.round(pw * esc); cv.height = Math.round(ph * esc * (op.altoDibujo || 1));
        const ctx = cv.getContext("2d"); ctx.scale(esc, esc);
        op.dibujar(ctx, pw, ph * (op.altoDibujo || 1));
        img.src = cv.toDataURL("image/png");
        return img.decode().then(() => { obj.scrollMax = Math.max(0, img.getBoundingClientRect().height - ph); });
      }));
    } else {
      img.src = op.imagen || "";
    }
    pant.appendChild(img);
    if (op.brillo) { const b = document.createElement("div"); b.className = "vmm-brillo"; pant.appendChild(b); }
    el.appendChild(cuerpo);
    padre.appendChild(el);

    const obj = { el, img, pantalla: { ancho: pw, alto: ph }, scrollMax: 0, _scroll: 0, x: op.x, y: op.y };
    Object.defineProperty(obj, "scroll", {
      get() { return this._scroll; },
      set(v) { this._scroll = Math.max(0, Math.min(v, this.scrollMax)); img.style.transform = `translate3d(0, ${-this._scroll}px, 0)`; },
    });
    // centrar: el contenedor se ubica por su esquina; GSAP maneja x/y/rotaciones encima de esto
    el.style.width = cw + "px"; el.style.height = chh + "px";
    el.style.left = op.x - cw / 2 + "px"; el.style.top = op.y - chh / 2 + "px";
    el.style.transformOrigin = "50% 50%";
    obj.punto = (fx, fy) => {
      const r = pant.getBoundingClientRect();
      return { x: r.left + r.width * fx, y: r.top + r.height * fy };
    };
    if (!op.dibujar) cargas.push((img.decode ? img.decode() : Promise.resolve()).catch(() => {
      console.error(`[VMMockup] no se pudo cargar la imagen: ${op.imagen}`);
    }).then(() => {
      obj.scrollMax = Math.max(0, img.getBoundingClientRect().height - ph);
      obj.scroll = obj._scroll;
    }));
    return obj;
  }

  function cursor(op) {
    css();
    op = Object.assign({ x: 540, y: 960, escala: 1.4, color: "#ffffff", contorno: "#111111" }, op || {});
    const padre = op.padre || document.getElementById("lienzo") || document.body;
    const el = document.createElement("div");
    el.className = "vmm-cursor";
    el.innerHTML = `<svg viewBox="0 0 34 50" width="34" height="50"><path d="M2 2 L2 40 L12 31 L19 47 L26 44 L19 28 L32 28 Z"
      fill="${op.color}" stroke="${op.contorno}" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
    const onda = document.createElement("div"); onda.className = "vmm-onda"; el.appendChild(onda);
    padre.appendChild(el);
    VM.tl.set(el, { x: op.x, y: op.y, scale: op.escala }, 0);
    return {
      el,
      clic(t) {
        VM.tl.to(el, { scale: op.escala * 0.85, duration: 0.08, ease: "power2.out" }, t)
          .to(el, { scale: op.escala, duration: 0.18, ease: "back.out(3)" }, t + 0.08);
        VM.tl.fromTo(onda, { scale: 0.3, opacity: 0.9 }, { scale: 1.8, opacity: 0, duration: 0.5, ease: "power2.out", immediateRender: false }, t);
      },
    };
  }

  function toque(op) {
    css();
    op = Object.assign({ x: 540, y: 960 }, op || {});
    const padre = op.padre || document.getElementById("lienzo") || document.body;
    const el = document.createElement("div"); el.className = "vmm-toque"; padre.appendChild(el);
    VM.tl.set(el, { x: op.x, y: op.y }, 0);
    return {
      el,
      en(t) {
        VM.tl.fromTo(el, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.12, immediateRender: false }, t)
          .to(el, { scale: 1.4, opacity: 0, duration: 0.35, ease: "power2.out" }, t + 0.18);
      },
    };
  }

  W.VMMockup = { dispositivo, cursor, toque, listo: () => Promise.all(cargas) };
})();
