/* VideoMaker: runtime de escenas (contrato §5 de docs/contratos.md).
 *
 * El tiempo es una entrada, no algo que corre: cada cuadro se calcula con aplicar(t).
 *  - GSAP: VM.tl es una línea de tiempo maestra sin padre ni ticker; el runtime la posiciona con tl.time(t).
 *    gsap.globalTimeline también queda en pausa y se posiciona en t (los tweens sueltos funcionan,
 *    pero se recomienda agregarlo todo a VM.tl).
 *  - CSS/WAAPI: document.getAnimations() se pausa y se fija currentTime = t (base.css las crea en pausa).
 *  - VM.onFrame(fn): fn(t, dt) en cada cuadro.
 * Modo render: existe window.__VM_RENDER__ (lo inyecta el render). Sin bucle, sin escalado, sin superposiciones.
 * Vista previa: bucle en tiempo real, lienzo escalado a la ventana; teclas z, espacio, flechas, ?t=, ?dur=.
 */
(function () {
  "use strict";
  const W = window;
  const RENDER = !!W.__VM_RENDER__;
  const ZONA_RESPALDO = { x_min: 60, x_max: 890, y_min: 290, y_max: 1440 };
  // Lienzo: 1080×1920 por defecto; en 16:9 el render inyecta VM_LIENZO (la vista previa lee data-ancho/data-alto).
  const LZ = W.VM_LIENZO || {};
  const ANCHO = LZ.ancho || parseInt(document.documentElement.getAttribute("data-ancho"), 10) || 1080;
  const ALTO = LZ.alto || parseInt(document.documentElement.getAttribute("data-alto"), 10) || 1920;
  const params = new URLSearchParams(location.search);
  const html = document.documentElement;
  const gsap = W.gsap || null;

  // ------------------------------------------------------------------ datos de la escena
  const id = html.getAttribute("data-escena") || "escena";
  const T = W.VM_TIEMPOS || null;
  const fps = (T && T.fps) || 30;
  let datos = null;
  if (T && Array.isArray(T.escenas)) {
    datos = T.escenas.find((e) => e.id === id) || null;
    if (!datos) console.warn(`[VM] La escena "${id}" no está en VM_TIEMPOS; se usa duración por defecto.`);
  }
  const durParam = parseFloat(params.get("dur"));
  const duracion = (datos && datos.duracion > 0) ? datos.duracion : (durParam > 0 ? durParam : 3);
  const palabras = (datos && datos.palabras) || [];
  const escena = Object.assign({ id: id, duracion: duracion, palabras: palabras, texto: "" }, datos || {});
  escena.id = id; escena.duracion = duracion; escena.palabras = palabras;

  const zona = Object.assign({}, ZONA_RESPALDO, W.VM_ZONA || {});
  const raiz = document.documentElement.style;
  raiz.setProperty("--zona-x-min", zona.x_min + "px");
  raiz.setProperty("--zona-x-max", zona.x_max + "px");
  raiz.setProperty("--zona-y-min", zona.y_min + "px");
  raiz.setProperty("--zona-y-max", zona.y_max + "px");

  // ------------------------------------------------------------------ cue / fin / palabra
  function norm(s) {
    return String(s).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
      .replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();   // letras y cifras de cualquier alfabeto
  }
  const normPalabras = palabras.map((p) => norm(p.texto).replace(/\s+/g, ""));

  // Índice de la n-ésima aparición de la palabra (o frase de varias palabras) buscada; -1 si no existe.
  function buscar(texto, n) {
    const objetivo = norm(texto).split(" ").filter(Boolean);
    if (!objetivo.length || !normPalabras.length) return -1;
    let hallazgos = 0;
    for (let i = 0; i + objetivo.length <= normPalabras.length; i++) {
      let ok = true;
      for (let k = 0; k < objetivo.length; k++) {
        if (normPalabras[i + k] !== objetivo[k]) { ok = false; break; }
      }
      if (ok && ++hallazgos === (n || 1)) return i;
    }
    return -1;
  }
  function cue(texto, n) {
    if (!palabras.length) return 0;            // sin tiempos (storyboard, componentes): 0
    const i = buscar(texto, n);
    if (i < 0) { console.warn(`[VM] cue("${texto}", ${n || 1}): palabra no encontrada; se usa 0.`); return 0; }
    return palabras[i].rel_inicio;
  }
  function fin(texto, n) {
    if (!palabras.length) return 0;
    const objetivo = norm(texto).split(" ").filter(Boolean).length;
    const i = buscar(texto, n);
    if (i < 0) { console.warn(`[VM] fin("${texto}", ${n || 1}): palabra no encontrada; se usa 0.`); return 0; }
    return palabras[i + objetivo - 1].rel_fin;
  }

  // ------------------------------------------------------------------ pulso de la música (../pulsos.js, opcional)
  // Pulsos de la música en segundos de ESTA escena (los que caen dentro de ella). Vacío sin pulsos.js,
  // sin `inicio` en tiempos.js o si la pista no tiene pulso claro.
  const P = W.VM_PULSOS || null;
  const ini = (datos && typeof datos.inicio === "number") ? datos.inicio : null;
  const pulsos = [];
  if (P && Array.isArray(P.pulsos) && ini !== null) {
    P.pulsos.forEach((p, i) => {
      const r = p - ini;
      if (r >= -1e-6 && r <= duracion + 1e-6) {
        pulsos.push({ t: Math.round(r * fps) / fps, fuerza: (P.fuerza && P.fuerza[i]) || 1, n: i });
      }
    });
  }
  // Pulso más cercano a t (s de la escena) si queda a `tolerancia` s o menos; si no, t tal cual.
  function alPulso(t, tolerancia) {
    let mejor = t, d = (tolerancia === undefined ? Infinity : tolerancia);
    for (const p of pulsos) { const x = Math.abs(p.t - t); if (x <= d) { d = x; mejor = p.t; } }
    return mejor;
  }

  // ------------------------------------------------------------------ GSAP
  let tl = null;
  if (gsap) {
    gsap.ticker.lagSmoothing(0);
    gsap.defaults({ lazy: false });             // sin renderizado diferido hasta el próximo tick
    const g = gsap.globalTimeline;
    g.pause();                                  // el reloj de GSAP no avanza solo
    g.autoRemoveChildren = false;               // los tweens sueltos terminados siguen disponibles al volver atrás
    g.time(0, true);
    tl = gsap.timeline({ paused: true });
    g.remove(tl);                               // VM.tl se posiciona sola; no depende del reloj global
  }

  // ------------------------------------------------------------------ cuadro
  const callbacks = [];
  const posteriores = [];                       // VM.trasCuadro: corren después de onFrame (render 3D, anclajes)
  const animaciones = new Set();
  let ultimoT = 0;

  function sincronizarAnimaciones(ms) {
    for (const a of document.getAnimations()) {
      if (!animaciones.has(a)) { animaciones.add(a); try { a.pause(); } catch (e) {} }
    }
    for (const a of animaciones) {
      if (a.playState === "idle") { animaciones.delete(a); continue; }
      try { a.currentTime = ms; } catch (e) {}
    }
  }

  let primerCuadro = true;
  function aplicar(t, dt) {
    if (!(t >= 0)) t = 0;
    if (gsap) {
      if (primerCuadro) {
        // GSAP no renderiza si el tiempo pedido es igual al actual (0 al cargar): los tl.set(..., 0) y
        // el estado inicial no se aplicarían en el primer cuadro. Se avanza un instante y se vuelve.
        primerCuadro = false;
        gsap.globalTimeline.time(1e-4, true);
        if (tl) tl.time(1e-4, true);
      }
      gsap.globalTimeline.time(t, false);
      if (tl) tl.time(t, false);
    }
    for (const fn of callbacks) fn(t, dt);
    sincronizarAnimaciones(t * 1000);
    for (const fn of posteriores) fn(t, dt);
    ultimoT = t;
  }

  // ------------------------------------------------------------------ desenfoque de movimiento en la página (render)
  // El render pide las n submuestras de un cuadro en una sola llamada (__vm.seekMuestras). Los acumuladores
  // (motor/vm-3d.js, uno por vista con post) promedian en la GPU el 3D de cada submuestra; luego se aplica el
  // instante central para el DOM y cada acumulador vuelca el promedio al lienzo. Así basta una captura por cuadro.
  const acumuladores = [];
  let fase = null;                              // null | "sumar" | "volcar"
  function seekMuestras(ts, tc) {
    const n = ts.length;
    try {
      fase = "sumar";
      for (const a of acumuladores) a.iniciar(n);
      for (const t of ts) aplicar(t, 1 / fps);
      fase = "volcar";
      aplicar(tc, 1 / fps);
    } finally { fase = null; }
    return true;
  }

  // Generador pseudoaleatorio con semilla (para escenas con azar reproducible).
  function aleatorio(semilla) {
    let a = (semilla >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ------------------------------------------------------------------ listo
  let listoResolver;
  const promesaListo = new Promise((r) => { listoResolver = r; });
  let marcadoListo = false;
  function listo() {
    if (marcadoListo) return;
    marcadoListo = true;
    const fuentes = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    fuentes.then(() => {
      aplicar(0, 1 / fps);
      listoResolver(true);
      if (!RENDER) iniciarVistaPrevia();
    });
  }

  // ------------------------------------------------------------------ vista previa (navegador normal)
  let pausado = false;
  let tPausa = 0;
  let reloj0 = 0;
  let relojPrevio = 0;
  let capaZonas = null;

  function escalar() {
    const lienzo = document.getElementById("lienzo");
    if (!lienzo) return;
    const s = Math.min(W.innerWidth / ANCHO, W.innerHeight / ALTO);
    const x = (W.innerWidth - ANCHO * s) / 2, y = (W.innerHeight - ALTO * s) / 2;
    lienzo.style.position = "absolute";
    lienzo.style.left = "0"; lienzo.style.top = "0";
    lienzo.style.transformOrigin = "0 0";
    lienzo.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  }

  function crearZonas() {
    const lienzo = document.getElementById("lienzo");
    capaZonas = document.createElement("div");
    capaZonas.setAttribute("data-vm-overlay", "");
    capaZonas.style.cssText = "position:absolute;z-index:2147483647;pointer-events:none;display:none;" +
      `left:${zona.x_min}px;top:${zona.y_min}px;width:${zona.x_max - zona.x_min}px;height:${zona.y_max - zona.y_min}px;` +
      "outline:4px solid #00ff78;box-shadow:0 0 0 4000px rgba(255,0,60,.28);";
    lienzo.appendChild(capaZonas);
  }

  function iniciarVistaPrevia() {
    document.body.style.cssText += ";width:100vw;height:100vh;overflow:hidden;";
    escalar();
    W.addEventListener("resize", escalar);
    crearZonas();
    const tParam = parseFloat(params.get("t"));
    if (tParam >= 0) { pausado = true; tPausa = tParam; aplicar(tPausa, 0); }
    reloj0 = performance.now() - tPausa * 1000;
    relojPrevio = performance.now();
    W.addEventListener("keydown", (e) => {
      const paso = 1 / fps;
      if (e.key === "z" || e.key === "Z") capaZonas.style.display = capaZonas.style.display === "none" ? "block" : "none";
      else if (e.key === " ") {
        e.preventDefault();
        if (pausado) { pausado = false; reloj0 = performance.now() - tPausa * 1000; }
        else { pausado = true; tPausa = ultimoT; }
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        pausado = true;
        tPausa = Math.min(Math.max(ultimoT + (e.key === "ArrowRight" ? paso : -paso), 0), duracion);
        aplicar(tPausa, paso);
      }
    });
    function bucle(ahora) {
      if (!pausado) {
        const t = ((ahora - reloj0) / 1000) % duracion;
        aplicar(t, Math.max(0, (ahora - relojPrevio) / 1000));
      }
      relojPrevio = ahora;
      requestAnimationFrame(bucle);
    }
    requestAnimationFrame(bucle);
  }

  // ------------------------------------------------------------------ API pública
  W.VM = {
    escena: escena,
    duracion: duracion,
    fps: fps,
    tl: tl,
    zona: zona,
    cue: cue,
    fin: fin,
    pulsos: pulsos,
    bpm: (P && P.bpm) || null,
    alPulso: alPulso,
    palabra: (i) => palabras[i] || null,
    onFrame: (fn) => { callbacks.push(fn); },
    // Como onFrame, pero corre al final del cuadro (tras GSAP, onFrame y CSS). Lo usan motor/vm-3d.js
    // (render WebGL y rótulos anclados) y motor/vm-subtitulos.js; las escenas normales usan onFrame.
    trasCuadro: (fn) => { posteriores.push(fn); },
    listo: listo,
    aleatorio: aleatorio,
    // Interno (motor/vm-3d.js): registra un acumulador {iniciar(n), disponible()} y consulta la fase del cuadro
    // ("sumar" una submuestra, "volcar" el promedio en el instante central, o null en un cuadro normal).
    _acumulador: (a) => { acumuladores.push(a); },
    _faseMuestras: () => fase,
  };
  // Interfaz para el render (Playwright).
  W.__vm = {
    listo: promesaListo,
    duracion: duracion,
    fps: fps,
    id: id,
    seek: (t) => { aplicar(t, 1 / fps); return true; },
    // Desenfoque de movimiento en la página: true si todo lo que se mueve por submuestra lo acumula la GPU
    // (hay al menos una vista VM3D con post y todas pueden acumular). Si no, el render usa varias capturas.
    acumulacion: () => acumuladores.length > 0 && acumuladores.every((a) => a.disponible()),
    // ts: instantes de las submuestras; tc: instante central (DOM y grano). Requiere acumulacion() === true.
    seekMuestras: seekMuestras,
  };
})();
