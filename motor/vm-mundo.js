/* VideoMaker: mundo compartido por todos los planos de un video (historias de 20–30 planos).
 *
 * Idea: el mundo (decorados, personajes, utilería, luces, hora) se escribe UNA vez en
 * videos/<video>/escenas/mundo.js; cada escena_NN.html lo monta y solo dirige cámara, luz y acción.
 * Así varios animadores se reparten los planos en paralelo y la continuidad sale sola:
 *   · mismas posiciones y aspecto: el mismo código construye el mismo mundo en cada plano;
 *   · tiempo de historia continuo: M.tv(t) = inicio del plano en el video (tiempos.js) + t; lo que en el
 *     mundo «corre solo» (cuenta atrás, parpadeos, un coche que pasa) se escribe en función de tv y
 *     queda coherente a través de los cortes;
 *   · estado acumulado: `cambios` declara lo que cada plano deja cambiado (una farola apagada, una puerta
 *     abierta); M.estado es el estado al EMPEZAR el plano actual y M.estadoFinal, al terminarlo.
 *
 * Carga (después de vm-utileria.js):
 *   <script src="../../../motor/vm-mundo.js"></script>
 *   <script src="mundo.js"></script>
 *
 * ─────────────────────────────────────────── mundo.js
 * VMMundo.definir({
 *   nombre: "parada",
 *   crear: {post: {...}, ...},                // opciones de VMUtileria.crear comunes a todos los planos
 *   orden: ["escena_01", "escena_02", …],     // opcional: orden de planos (por defecto, orden alfabético)
 *   inicios: {escena_01: 0, …},               // opcional: inicio de cada plano si no hay tiempos.js (componentes)
 *   inicial: {farolas: 6, hora: "03:12"},     // estado del mundo al empezar el video
 *   cambios: {escena_04: {farolas: 5}},       // lo que cada plano deja cambiado (se acumula hacia adelante)
 *   piezas: {                                 // ids = los del bloque `mundo` de instrucciones.json
 *     ambiente: (U, M) => { U.cielo(); U.niebla(0x0b1018, 0.03); … },   // sin valor de retorno: vale igual
 *     calle:    (U, M) => U.calle({...}),
 *     tu:       (U, M) => U.figura({...}),
 *     panel:    (U, M) => { M.usar("calle"); return U.panelLED({...}); },  // dependencias con M.usar
 *   },
 *   animar(M, tv, t) { … },                   // comportamiento continuo del mundo en tiempo de historia
 * });
 *
 * ─────────────────────────────────────────── escena_NN.html
 * const M = VMMundo.montar({ piezas: ["ambiente", "calle", "tu"], crear: {post: {apertura: 0.6}} });
 *   // sin `piezas` monta todas. M.U, M.V, M.THREE, M.<id> (cada pieza), M.estado, M.estadoFinal,
 *   // M.tv(t), M.inicio, M.plano (id de la escena), M.usar(id)
 * M.V.plano([...]);  VM.onFrame(t => M.tu.pose(...));  VM.listo();
 *
 * ─────────────────────────────────────────── mundo modular (escenas/mundo/…)
 * En vez de un mundo.js monolítico, el mundo puede repartirse en archivos y cada escena carga solo los de
 * las piezas que monta:
 *   mundo/base.js     VMMundo.definir({nombre, crear, orden, inicial, cambios, animar, …luces comunes})
 *   mundo/<pieza>.js  VMMundo.pieza("tu", (U, M) => U.figura({...}));
 *                     VMMundo.ampliar({piezas: {…}, cambios: {…}, inicial: {…}, animar(M, tv, t) {…}})
 * pieza/ampliar fusionan con lo definido (cambios e inicial en profundidad, varios `animar` se encadenan en
 * orden de carga) y valen antes o después de definir, en cualquier orden de carga. Si una escena pide una
 * pieza cuyo archivo no cargó, montar() lanza un error que nombra la pieza. Un mundo.js único sigue valiendo.
 *
 * Reglas: las piezas no dependen del plano (lo que cambia por plano va en `cambios` o en la escena); todo lo
 * que avance con el tiempo dentro del mundo usa tv, no t; nada de Math.random (U.hash o VM.aleatorio).
 */
(function () {
  "use strict";
  const W = window;
  // Estado único del mundo: lo aportan definir(), pieza() y ampliar() en cualquier orden de carga.
  const S = { nombre: "mundo", crear: {}, piezas: {}, inicial: {}, cambios: {}, inicios: {}, orden: null, animar: [] };
  let definido = false;

  function fusionar(a, b) {
    const r = Object.assign({}, a);
    for (const k in b || {}) {
      const x = b[k];
      r[k] = (x && typeof x === "object" && !Array.isArray(x) && r[k] && typeof r[k] === "object") ? fusionar(r[k], x) : x;
    }
    return r;
  }

  function aportar(d) {
    d = d || {};
    if (d.nombre) S.nombre = d.nombre;
    if (d.crear) S.crear = fusionar(S.crear, d.crear);
    if (d.orden) S.orden = d.orden;
    if (d.inicios) S.inicios = Object.assign(S.inicios, d.inicios);
    if (d.inicial) S.inicial = fusionar(S.inicial, d.inicial);
    if (d.cambios) S.cambios = fusionar(S.cambios, d.cambios);
    if (d.piezas) Object.assign(S.piezas, d.piezas);
    if (typeof d.animar === "function") S.animar.push(d.animar);
  }

  function definir(d) {
    if (definido) console.warn("[VMMundo] mundo definido dos veces; se fusiona y vale lo último.");
    definido = true;
    aportar(d);
  }

  function ampliar(d) { aportar(d); }

  function pieza(id, fn) {
    if (typeof id !== "string" || typeof fn !== "function") throw new Error("[VMMundo] pieza(id, (U, M) => …) pide un id y una función");
    S.piezas[id] = fn;
  }

  function montar(op) {
    op = op || {};
    if (!definido && !Object.keys(S.piezas).length) throw new Error("[VMMundo] falta el mundo (mundo.js o mundo/base.js con VMMundo.definir) antes de montar()");
    if (!W.VMUtileria) throw new Error("[VMMundo] falta motor/vm-utileria.js");
    const VM = W.VM;
    const id = (VM.escena && VM.escena.id) || "escena";
    const inicioTiempos = (VM.escena && typeof VM.escena.inicio === "number") ? VM.escena.inicio : null;
    const inicio = inicioTiempos !== null ? inicioTiempos : (op.inicio !== undefined ? op.inicio : (S.inicios[id] || 0));
    const U = W.VMUtileria.crear(fusionar(fusionar(S.crear || {}, op.crear || {}), { inicio }));
    U.tiempoHistoria = (t) => inicio + t;
    U.inicio = inicio;

    // estado acumulado
    const orden = S.orden || Array.from(new Set(Object.keys(S.cambios).concat([id]))).sort();
    let estado = fusionar({}, S.inicial), estadoFinal = null;
    for (const p of orden) {
      if (p === id) { estadoFinal = fusionar(estado, S.cambios[p] || {}); break; }
      estado = fusionar(estado, S.cambios[p] || {});
    }
    if (!estadoFinal) estadoFinal = estado;

    const M = { U, V: U.V, THREE: U.THREE, plano: id, inicio, estado, estadoFinal, nombre: S.nombre,
      tv: (t) => inicio + t };
    const construyendo = new Set();
    M.usar = function (pid) {
      if (Object.prototype.hasOwnProperty.call(M, pid) && M[pid] !== undefined) return M[pid];
      const f = S.piezas[pid];
      if (!f) {
        const cargadas = Object.keys(S.piezas).join(", ") || "ninguna";
        throw new Error(`[VMMundo] la pieza «${pid}» no está definida: ¿falta cargar su archivo (<script src="mundo/${pid}.js">) en ${id}? Cargadas: ${cargadas}`);
      }
      if (construyendo.has(pid)) throw new Error(`[VMMundo] dependencia circular en «${pid}»`);
      construyendo.add(pid);
      const r = f(U, M);
      M[pid] = r === undefined ? true : r;
      construyendo.delete(pid);
      return M[pid];
    };
    const lista = op.piezas || Object.keys(S.piezas);
    for (const pid of lista) M.usar(pid);
    for (const fn of S.animar) U.alCuadro((t) => fn(M, inicio + t, t), true);
    return M;
  }

  W.VMMundo = { definir, ampliar, pieza, montar, get definicion() { return S; } };
})();
