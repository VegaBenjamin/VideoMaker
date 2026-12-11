/* BIBLIOTECA · persona — figura humana. Despachador de estilos de arte: crea la pieza del estilo pedido y devuelve
 * exactamente su Group y su api (la misma api en todos los estilos: las demás piezas no distinguen el estilo).
 * Carga: persona.js y el archivo de cada estilo que uses (biblioteca/piezas/persona_<estilo>.js; hoy
 * persona_realista.js), en cualquier orden, tras vm-3d y vm-utileria (y vm-acciones si la mueves con VMAcciones).
 *
 * const p = VMBiblioteca.crear("persona", {en: V, preset: "oficinista", estilo: "realista"}).api;   // estilo por defecto
 * Parámetros: estilo ("realista") + los del estilo (los de realista: `.\vm.cmd biblioteca info persona_realista`:
 *   edad, altura, complexion, piel, pelo, canas, barba, ojos, rostro, ropa, accesorios, cara, expresion, parpadeo,
 *   detalle, semilla, nombre). Presets comunes a todos los estilos: oficinista, estudiante, mayor, nina, casual.
 * Estilos: VMPersona.estilos {estilo: idPieza} · VMPersona.registrar("caricatura", "persona_caricatura") registra uno
 *   nuevo (en su propio archivo, después de cargar persona.js).
 *
 * CONTRATO DE API que cumple todo estilo (intercambiable sin tocar VMAcciones, silla, puesto, celular, perro,
 * animal_granja, embarcacion_menor, fauna, pueblo…):
 *   Origen entre los pies en y = 0, mira a +z, su izquierda +x (lado "I"), derecha −x ("D"); escala real (m).
 *   Esqueleto de U.figura (lo maneja VMAcciones): raiz (= grupo), cuerpo, cadera, torso, cuello, cabeza,
 *   brazos.I/D {hombro, codo, muneca, dedos}, piernas.I/D {pierna, rodilla, tobillo}, hipY, escala, altura; las
 *   longitudes de los miembros salen de las posiciones de codo, muñeca, rodilla y tobillo; la mano agarra hacia
 *   (0, −0.085…−0.105, +z) de la muñeca (unidades naturales), palma hacia +z local, dedos hacia −y.
 *   pose(p) con las claves de U.poses (y, cadera, torso, cuello, cabeza, hombroX, codoX, munecaX, dedosX, piernaX,
 *   rodillaX, tobilloX; X = I|D) más manoX ("puno" | {nombre: peso}), giroX (pronación °), palmaX (dirección) ·
 *   posar(nombre, …args) · poses (U.poses + gestos explicar, saludar, senalar, pensar, brazosCruzados, celebrar,
 *   sentado, teclear, al_volante, remar, montado, cargar, pasear_perro, acariciar, telefono_oreja, mirar_celular;
 *   mezclar) · caminar(t, {puntos,…}) · colocar([x,y,z], giro°).
 *   Cara: hablar({desde, hasta, palabras, intensidad}) · boca, ojos (null | 0…1) · mirada {x, y} · cejas ·
 *   cara {neutral, sonrisa, sorpresa, enojo, tristeza, miedo, duda, concentrado} · expresar(nombre | {…}, {t0, dur, hasta, peso}).
 *   Manos: manos.poses · mano(lado, nombre | null) · agarrar(objeto | forma | null, {lado, tipo, ir, sinGiro}) ·
 *   marcoAgarre(lado, {ancho, alto, grosor}) → {pos, q, normal, arriba}.
 *   IK: manoA(lado, punto | null, {palma, peso, efector}) · pieA(lado, punto | null) · modo(fn | null).
 *   Interacciones: teclear(computadora | null) · alVolante({centro | en + pos, normal, radio} | null) · remar(bote) ·
 *   montado(asiento, {riendas, estribos}) · cargar(objeto, {altura, distancia}) · acariciar(objetivo, {lado}) ·
 *   pasearPerro(lado).
 *   medidas {altura, ojos, hombros, cadera, espalda} · partes {cabeza, ojos, boca, pelo, accesorios, manos}.
 */
(function () {
  const W = window;
  W.VMPersona = W.VMPersona || { estilos: {}, registrar(estilo, id) { this.estilos[estilo] = id; return this; } };
  W.VMPersona.registrar("realista", "persona_realista");
})();
VMBiblioteca.definir("persona", /*META*/{
  "id": "persona",
  "nombre": "Persona",
  "categoria": "personas",
  "etiquetas": ["persona", "personaje", "humano", "gente", "hombre", "mujer", "nino", "nina", "mayor", "oficinista", "estudiante", "protagonista", "figura", "cara", "expresion", "manos", "estilo"],
  "descripcion": "Figura humana (despachador de estilos de arte; hoy «realista»): misma api en todos los estilos — esqueleto de U.figura, poses y gestos, cara expresiva con visemas, manos con dedos que agarran, IK e interacciones (teclear, volante, remar, montar, pasear perro).",
  "dimensiones": {"alto": 1.72, "ancho": 0.5, "fondo": 0.3},
  "apoyo": "entre los pies, en el suelo; frente +z",
  "requiere": ["persona_realista"],
  "motor": ["vm-utileria.js", "vm-acciones.js (opcional)"],
  "parametros": {
    "estilo": {"defecto": "realista", "tipo": "texto", "opciones": ["realista"], "doc": "estilo de arte; el resto de parámetros son los del estilo (info persona_realista)"}
  },
  "variantes": ["realista"],
  "presets": {"oficinista": {}, "estudiante": {}, "mayor": {}, "nina": {}, "casual": {}},
  "animaciones": ["pose", "posar", "caminar", "hablar (visemas)", "parpadeo", "expresar", "mano", "agarrar", "manoA", "pieA", "teclear", "alVolante", "remar", "montado", "cargar", "acariciar", "VMAcciones"],
  "muestras": [
    {"titulo": "oficinista", "opciones": {"preset": "oficinista"}, "llamar": ["posar", "explicar", 0.6]},
    {"titulo": "estudiante", "opciones": {"preset": "estudiante"}, "vista": {"az": 150}},
    {"titulo": "mayor", "opciones": {"preset": "mayor", "expresion": "sonrisa"}},
    {"titulo": "nina", "opciones": {"preset": "nina", "expresion": "sorpresa"}, "llamar": ["posar", "saludar", 0.3]},
    {"titulo": "casual · camina", "opciones": {"preset": "casual"}, "llamar": ["posar", "caminar", 0.25], "vista": {"az": 60}},
    {"titulo": "bob · sentado", "opciones": {"ropa": {"tipo": "camisa", "superior": 1, "inferior": 0}, "pelo": {"estilo": "bob", "color": 2}, "piel": 1}, "llamar": ["posar", "sentado"], "vista": {"az": 70}},
    {"titulo": "gorra · senala", "opciones": {"ropa": {"tipo": "camiseta", "superior": 3, "inferior": 2}, "accesorios": {"gorra": "primario"}, "piel": 5, "complexion": "robusta", "barba": {"estilo": "completa"}}, "llamar": ["posar", "senalar", "D", 0]},
    {"titulo": "maletin · cara", "opciones": {"preset": "oficinista", "accesorios": {"maletin": "#5a3a24", "gafas": true}, "expresion": {"sonrisa": 0.6}}, "vista": {"az": 20, "el": 6, "cerca": true}},
    {"titulo": "perfil · cabeza", "opciones": {"preset": "estudiante", "pelo": {"estilo": "coleta", "color": 0}}, "vista": {"az": 90, "el": 2, "cerca": true}}
  ]
}/*FIN_META*/, function (K, op) {
  const est = op.estilo || "realista", id = window.VMPersona.estilos[est];
  if (!id) throw new Error(`[persona] estilo «${est}» desconocido. Estilos: ${Object.keys(window.VMPersona.estilos).join(", ")}`);
  if (!VMBiblioteca.meta(id)) throw new Error(`[persona] carga biblioteca/piezas/${id}.js (estilo «${est}»)`);
  const o = Object.assign({}, op); delete o.estilo;
  // las opciones del usuario pasan tal cual (preset incluido); el Group lo añade a la escena el crear de fuera
  return VMBiblioteca.crear(id, Object.assign(o, { en: K.U, tema: K.tema, agregar: false }));
});
