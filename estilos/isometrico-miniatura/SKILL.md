---
name: estilo-isometrico-miniatura
description: Estilo de mundo isométrico en miniatura que se construye bloque a bloque - diorama 3D en proyección casi ortogonal sobre suelo blanco roto, bloques pastel con sombreado por cara (arriba claro, izquierda medio, derecha oscuro), detalles diminutos (ventanas, cajas, árboles, farolas, marcas viales), un único acento naranja #ff563c para el objeto que viaja y su recorrido, y etiquetas de una o dos palabras. Úsalo para «cómo funciona» un servicio, un proceso o una app, recorridos paso a paso y explicaciones donde cada paso tiene su lugar en el mapa.
tipo: base
alias: [isometrico-3d, isometric-animation, miniatura, diorama-3d, mundo-miniatura, como-funciona]
---

# Estilo Isométrico en miniatura

Un pequeño mundo que se arma solo, visto desde arriba en diagonal: cada paso del proceso ocupa un
lugar del mapa y un objeto naranja recorre el camino entre ellos. Para explicaciones de procesos
(un pedido que llega a casa, cómo viaja un mensaje, cómo funciona una app).

Técnica de referencia: `docs/skills-externas/isometric-animation/` (léela entera, con
`references/isometric-recipes.md`, y aplica la tabla de traducción de `docs/skills-externas/README.md`).
Se distingue del estilo `isometrico` (2D SVG, paletas oscuras, barras): aquí es 3D real, claro y
lleno de detalle diminuto.

## Paleta de colores

- Fondo: `#F3EFE6` (blanco roto cálido; degradado radial hasta `#E7E1D4` en los bordes).
- Suelo/baldosas: `#EDE6D6` arriba, `#D9CFBA` izquierda, `#C4B89E` derecha; juntas `#D2C8B3`.
- Bloques pastel (arriba / izquierda / derecha): salvia `#CFE3D0` `#A9C9AC` `#86AC8A`; cielo
  `#CFE0EE` `#A7C4DD` `#84A6C4`; arena `#F1E2C4` `#DCC79F` `#C1A97E`; gris claro `#EEEEEE` `#D6D6D6` `#BDBDBD`.
- Acento único: naranja `#ff563c` (objeto que viaja, su trazo punteado, el check final). Nada más
  es naranja.
- Texto: tinta `#2B2B33` sobre etiquetas blancas `#FFFFFF`; punto de estado naranja.
- Regla de cara: arriba ~20 % más claro que la base, izquierda = base, derecha ~25 % más oscura.

## Tipografía

- Fuente titulares: `Outfit`
- Fuente etiquetas: `Figtree`

- Etiquetas (máximo cuatro por video, 1–2 palabras: «Pedido», «Bodega», «En camino», «Entregado»):
  Figtree 600, 34–40 px, cápsula blanca con sombra suave y punto naranja a la izquierda.
- Título opcional arriba: Outfit 700, 72–88 px, tinta, ≤ 2 líneas.
- Nada por debajo de 34 px. El texto va plano (DOM), nunca inclinado a 30°.

## Técnica gráfica

- 3D real con `motor/vm-3d.js`. Para la proyección casi isométrica: `fov: 8–12` y cámara lejos
  (`dist` grande, `el` ≈ 30–35°, `az` ≈ 45°). Si hace falta isométrico exacto, crear una
  `THREE.OrthographicCamera` propia según la skill externa (sección «Three.js OrthographicCamera»).
- Todo con primitivas: `V.caja` con radio pequeño para casas, bodegas y baldosas; `V.cilindro`
  para farolas, árboles (copa esfera o cono), ruedas; `V.extruir` para techos y flechas.
- Materiales `mate` o `plastico` con roughness 0.7–0.9; per-face shading lo da la luz
  (`V.luces("estudio")` con la clave arriba-izquierda), reforzado con color por cara si se ve plano.
- Detalle diminuto en todas partes: ventanas, cajas, conos, marcas viales, bancas, macetas. Un
  bloque vacío se ve barato.
- Paredes recortadas (cut-away) para mostrar el interior cuando el paso ocurre dentro.
- Sombras de contacto suaves (`V.sombraContacto`) bajo cada objeto que se mueve.
- Recorrido del objeto: línea punteada naranja en arco (curva de Bézier, se dibuja por delante del
  objeto).

## Vocabulario de movimiento

- Construcción: baldosas y bloques caen o suben a su lugar con escalonado por distancia desde el
  centro (`stagger 40–60 ms`), `y: +0.6 → 0`, 0,45 s, `back.out(1.4)`; total ≤ 2 s.
- Toque en el teléfono: onda circular que se expande (0,4 s, `expo.out`) y se desvanece.
- Objeto que viaja (paquete, mensaje): despega con `expo.out`, recorre el arco con `power2.inOut`
  (0,8–1,2 s), aterriza con squash leve (0.85/1.15, 80 ms) y resorte.
- Vehículos: ruedas que giran según la distancia recorrida, giro de rumbo suave, sombra de contacto.
- Puertas, brazos, cintas: bisagras con `power3.out`; el check final entra con `back.out(2)`.
- Etiquetas: aparecen en su paso (`VM.cue`), `y: 12 → 0`, blur 8 → 0, 0,35 s `expo.out`.
- Cámara: deriva lenta y constante toda la escena (`az` ±6°, `dist` −5 %); jamás quieta.

## Transiciones

- Dentro de un mismo mundo, sin cortes: la cámara se desplaza (0,8 s, `power4.inOut`) al siguiente
  lugar del mapa.
- Entre escenas: match cut sobre el objeto naranja (sale por un borde y entra por el opuesto en la
  escena siguiente, misma altura).
- Cierre: el mundo completo en plano general con el check naranja.

## Ritmo

- Escenas de 3–6 s; un paso del proceso por frase de la voz.
- Cada 1–1,5 s algo nuevo ocurre (bloque, objeto, etiqueta, movimiento de cámara).
- Construcción inicial ≤ 2 s; el objeto naranja se mueve siempre en la palabra que lo nombra.
- Los primeros borradores van demasiado rápido: deja 0,3–0,5 s de asentamiento tras cada llegada.

## Composición en formato vertical

- El diorama, centrado en x = 540, ocupa ~900 px de ancho entre y = 560 y 1380.
- Arriba (y 290–500): título opcional. Abajo: franja de subtítulos libre (±110 px de `posicion_y`).
- Etiquetas junto a su lugar, dentro de la zona segura (x 190–890), con `data-importante`.

## Estilo de subtítulos

Subtítulos estándar quemados en la unificación, discretos, tinta sobre el fondo claro.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Figtree",
    "tamano": 66,
    "color": "#2B2B33",
    "color_resaltado": "#ff563c",
    "contorno": "#FFFFFF",
    "grosor_contorno": 4,
    "posicion_y": 1420,
    "mayusculas": false,
    "max_palabras": 4
  }
}
```

## Uso del sonido

- Música `calma` o `lofi`, 90–105 bpm, volumen bajo.
- Efectos (Stable Audio, `prompt` en inglés): bloques que encajan → «soft wooden block click,
  tiny, satisfying»; despegue del objeto → «light airy whoosh, short»; aterrizaje → «soft pop,
  cardboard»; vehículo → «toy van rolling, gentle, short»; check final → «bright positive UI chime».
  Varía los prompts para no repetir el mismo sonido.

## Qué hacer y qué evitar

Hacer:
- Un solo acento naranja que guía la mirada por el recorrido.
- Detalle diminuto y sombras de contacto en todo.
- Cámara siempre en deriva lenta.

Evitar:
- Perspectiva marcada (fov alto) que rompe el aspecto isométrico.
- Más de cuatro etiquetas o etiquetas de más de dos palabras.
- Colores saturados fuera del naranja; bloques lisos sin detalle.

## Componentes de escena

- `componentes/mundo-que-se-construye.html`: suelo de baldosas que se arma por escalonado, dos
  edificios (casa y bodega), un paquete naranja que viaja en arco entre ellos y una etiqueta.
