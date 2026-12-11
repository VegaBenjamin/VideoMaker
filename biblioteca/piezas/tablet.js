/* BIBLIOTECA · tablet — tableta genérica sin marca (17,85 × 24,75 × 0,61 cm) con la misma pantalla viva, los mismos
 * contenidos y la misma API que la pieza «celular» (la construye celular.js con formato "tablet": no se duplica nada).
 * Requiere la pieza celular (carga biblioteca/piezas/celular.js antes). Solo usa V (vm-3d.js).
 * Coordenadas del cuerpo: centro, pantalla +z; en horizontal el canto superior queda a la izquierda (vista de frente).
 *
 * const t = VMBiblioteca.crear("tablet", {en: V, preset: "horizontal", pantalla: {modo: "video"}}).api;
 * Parámetros: los de celular (color, marco, acabado, funda, postura, sombra, resolucion (1640), luz, reflejo,
 *   pantalla y opciones por modo) más: horizontal (false) · lapiz (false | true/"lado" (pegado al canto derecho) |
 *   "mesa" (apoyado delante del atril o al lado si está boca arriba)).
 *   Posturas: de_pie · centro · boca_arriba · boca_abajo · soporte (atril de aluminio, inclinada 16°).
 *   Modos de pantalla: los de celular; "notas" (escritura a mano que avanza, con lápiz) luce especialmente aquí.
 * Presets: vertical, horizontal, dibujo, sobre_mesa, en_mano.
 * api: idéntica a la de celular (encendido, brillo, orientacion, desplazamiento, progreso, vibracion; cambiar,
 *   encender, apagar, notificar, vibrar, tocar, deslizar, dibujar (w = 820 lógicos de ancho), imagen, sostener,
 *   poseSostener, pov, aMundo, agarre, medidas, partes {…, lapiz}). `VMBiblioteca.info celular` documenta el detalle.
 */
VMBiblioteca.definir("tablet", /*META*/{
  "id": "tablet",
  "nombre": "Tablet",
  "categoria": "objetos",
  "etiquetas": ["tablet", "tableta", "pantalla", "lapiz", "dibujo", "notas", "video", "lectura", "estudio", "oficina", "atril"],
  "descripcion": "Tableta genérica a escala real con canto metálico, vidrio con reflejo y cámara, lápiz y atril opcionales, vertical u horizontal, con la misma pantalla viva y contenidos animables que el celular (notas a mano, video, chat, mapa, gráfico…).",
  "dimensiones": {"ancho": 0.1785, "alto": 0.2475, "fondo": 0.0061},
  "apoyo": "según postura (como celular): soporte = base del atril; boca_arriba = dorso sobre y = 0; de_pie = canto inferior. Pantalla hacia +z",
  "requiere": ["celular"],
  "motor": ["vm-3d.js"],
  "parametros": {
    "horizontal": {"defecto": false, "tipo": "booleano"},
    "lapiz": {"defecto": false, "tipo": "booleano|texto", "opciones": ["lado", "mesa"]},
    "color": {"defecto": "neutro", "tipo": "color|indice", "doc": "paleta.carroceria"},
    "marco": {"defecto": null, "tipo": "color"},
    "acabado": {"defecto": "metalico", "tipo": "texto", "opciones": ["mate", "brillante", "metalico"]},
    "funda": {"defecto": false, "tipo": "booleano|color"},
    "postura": {"defecto": "soporte", "tipo": "texto", "opciones": ["de_pie", "centro", "boca_arriba", "boca_abajo", "soporte"]},
    "sombra": {"defecto": 0.45, "tipo": "numero"},
    "resolucion": {"defecto": null, "tipo": "numero"},
    "luz": {"defecto": 1, "tipo": "numero"},
    "reflejo": {"defecto": 0.55, "tipo": "numero"},
    "encendido": {"defecto": 1, "tipo": "numero 0-1"},
    "semilla": {"defecto": 5, "tipo": "numero"},
    "pantalla": {"defecto": {"modo": "inicio", "tema": "oscuro"}, "tipo": "objeto"}
  },
  "variantes": ["vertical", "horizontal"],
  "presets": {
    "vertical": {"postura": "soporte"},
    "horizontal": {"postura": "soporte", "horizontal": true, "pantalla": {"modo": "video"}},
    "dibujo": {"postura": "soporte", "lapiz": "mesa", "pantalla": {"modo": "notas"}},
    "sobre_mesa": {"postura": "boca_arriba", "lapiz": "mesa"},
    "en_mano": {"postura": "centro"}
  },
  "animaciones": ["encendido", "brillo", "orientacion", "desplazamiento", "progreso", "vibracion", "cambiar", "notificar", "tocar", "deslizar", "sostener"],
  "muestras": [
    {"titulo": "vertical · inicio", "opciones": {"preset": "vertical"}, "vista": {"az": 22, "el": 10}},
    {"titulo": "dibujo · notas + lápiz", "opciones": {"preset": "dibujo", "color": "claro", "notas": {"t0": -8}}, "vista": {"az": -20, "el": 16}},
    {"titulo": "horizontal · video", "opciones": {"preset": "horizontal", "color": "oscuro", "video": {"t0": -30}}, "vista": {"az": 18, "el": 9}},
    {"titulo": "trasera", "opciones": {"preset": "vertical", "color": 6}, "vista": {"az": 200, "el": 12}},
    {"titulo": "sobre la mesa · gráfico", "opciones": {"preset": "sobre_mesa", "pantalla": {"modo": "grafico", "tema": "claro"}, "grafico": {"t0": -9}}, "vista": {"az": 10, "el": 55}},
    {"titulo": "funda · chat claro", "opciones": {"preset": "vertical", "funda": "#3d5a8a", "pantalla": {"modo": "chat", "tema": "claro"}, "chat": {"contacto": "Equipo de diseño", "mensajes": [{"t": -6, "de": "otro", "texto": "Subí la versión nueva del afiche"}, {"t": -5, "de": "yo", "texto": "La veo y te comento"}, {"t": -4, "de": "otro", "texto": "Ojo con los márgenes de abajo"}]}}, "vista": {"az": 24, "el": 10}}
  ]
}/*FIN_META*/, function (K, op) {
  const o = Object.assign({}, op);
  delete o.preset; delete o.agregar;
  Object.assign(o, { formato: "tablet", en: K.V, tema: K.tema, agregar: false });
  return VMBiblioteca.crear("celular", o).api;
});
