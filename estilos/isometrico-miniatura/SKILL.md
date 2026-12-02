---
name: estilo-isometrico-miniatura
description: Estilo de mundo isométrico en miniatura que se construye bloque a bloque - técnica de diorama 3D en proyección casi ortogonal sobre suelo claro, bloques con sombreado por cara (arriba claro, izquierda medio, derecha oscuro), detalles diminutos (ventanas, cajas, árboles, farolas, marcas viales), una luz principal fija con sombras de contacto, un único acento para el objeto que viaja y su recorrido, y etiquetas de una o dos palabras. Úsalo para «cómo funciona» un servicio, un proceso o una app, recorridos paso a paso y explicaciones donde cada paso tiene su lugar en el mapa.
tipo: base
alias: [isometrico-3d, isometric-animation, miniatura, diorama-3d, mundo-miniatura, como-funciona]
---

# Estilo Isométrico en miniatura

Un pequeño mundo que se arma solo, visto desde arriba en diagonal: cada paso del proceso ocupa un
lugar del mapa y un objeto de color de acento recorre el camino entre ellos. Para explicaciones de
procesos (un pedido que llega a casa, cómo viaja un mensaje, cómo funciona una app). Colores y
fuentes los decide cada proyecto.

Técnica de referencia: `docs/skills-externas/isometric-animation/` (léela entera, con
`references/isometric-recipes.md`, y aplica la tabla de traducción de `docs/skills-externas/README.md`).
Se distingue del estilo `isometrico` (2D SVG, barras, piezas que encajan): aquí es 3D real, claro y
lleno de detalle diminuto.

## Técnica gráfica

- 3D real con `motor/vm-3d.js`. Para la proyección casi isométrica: `fov: 8–12` y cámara lejos
  (`dist` grande, `el` ≈ 30–35°, `az` ≈ 45°). Si hace falta isométrico exacto, crear una
  `THREE.OrthographicCamera` propia según la skill externa (sección «Three.js OrthographicCamera»).
- Todo con primitivas: `V.caja` con radio pequeño para casas, bodegas y baldosas; `V.cilindro`
  para farolas, árboles (copa esfera o cono), ruedas; `V.extruir` para techos y flechas.
- Materiales `mate` o `plastico` con roughness 0.7–0.9; el sombreado por cara lo da la luz
  (`V.luces("estudio")` con la clave arriba-izquierda), reforzado con color por cara si se ve plano.
- Detalle diminuto en todas partes: ventanas, cajas, conos, marcas viales, bancas, macetas. Un
  bloque vacío se ve barato.
- Paredes recortadas (cut-away) para mostrar el interior cuando el paso ocurre dentro.
- Recorrido del objeto: línea punteada en arco (curva de Bézier, se dibuja por delante del objeto).

**Tratamiento del color (sin valores)**:
- Suelo y baldosas en tonos neutros suaves, con juntas apenas más oscuras; fondo claro con degradado radial leve hacia los bordes.
- Bloques en tonos pastel de baja saturación (3–4 familias por video), cada uno en tres tonos por cara.
- Regla de cara: arriba ~20 % más claro que la base, izquierda = base, derecha ~25 % más oscura, misma tonalidad.
- Acento único y saturado, reservado solo para el objeto que viaja, su trazo punteado y el check final; nada más lleva ese color. Todo lo demás se mantiene pastel para que el acento guíe la mirada.
- Etiquetas: tinta oscura sobre cápsula clara.

## Luz y sombra

- Una luz principal fija durante todo el video: dirección arriba-izquierda-adelante (`az` de la luz ≈ −45° respecto de la cámara) y altura ≈ 45–55°. Esa luz define el sombreado por cara (arriba claro, izquierda medio, derecha oscuro) y la dirección de todas las sombras; no se cambia de escena en escena.
- Luz de relleno suave y frontal (≈ 25 % de la intensidad de la principal) solo para que la cara en sombra no quede negra; sin luces de color que contradigan la principal.
- Sombras proyectadas: caen hacia atrás-derecha, con borde suave (penumbra pequeña), longitud proporcional a la altura del objeto (≈ 0,6 de su alto); edificios, árboles, farolas y vehículos proyectan todos hacia el mismo lado.
- Sombra de contacto bajo cada objeto (`V.sombraContacto`), siempre: oscura y corta justo bajo la base, tanto en lo fijo como en lo que se mueve; aparece junto con el objeto al apoyarse, nunca antes.
- Los rellenos de las ventanas y detalles no emiten luz ni crean reflejos que contradigan la luz principal.

## Tipografía

- Familia: sans geométrica y redondeada, legible a tamaños pequeños; una para titulares (peso 700) y otra para etiquetas (peso 600). Se eligen por proyecto entre las de `assets/fonts/fuentes.css`.
- Etiquetas (máximo cuatro por video, 1–2 palabras): 34–40 px, cápsula clara con sombra suave y punto de estado a la izquierda.
- Título opcional arriba: peso 700, 72–88 px, ≤ 2 líneas.
- Nada por debajo de 34 px. El texto va plano (DOM), nunca inclinado a 30°, junto a su lugar del mapa.

## Vocabulario de movimiento

- **Orden de construcción físico** (lo que sostiene aparece antes que lo sostenido, nunca al revés): suelo y baldosas → cimientos y bases → muros → techo → detalles apoyados (ventanas, puertas, cajas, bancas) → vegetación y mobiliario urbano. Ningún objeto aparece antes de lo que lo sostiene: un techo no se genera antes que los muros; los árboles y las farolas salen del suelo (crecen o emergen desde su base con la sombra de contacto), no caen del cielo sin apoyo.
- Construcción: baldosas y bloques suben o encajan a su lugar con escalonado por distancia desde el centro (`stagger 40–60 ms`), `y: +0.6 → 0`, 0,45 s, `back.out(1.4)`; el escalonado respeta el orden físico por capas (cada capa empieza cuando la anterior ya está asentada); total ≤ 2 s.
- Vegetación y postes: `scaleY 0 → 1` desde la base (origen en el suelo), 0,4 s, `back.out(1.6)`.
- Toque en el teléfono: onda circular que se expande (0,4 s, `expo.out`) y se desvanece; es la única onda del estilo y solo marca una pulsación de interfaz.
- Objeto que viaja (paquete, mensaje): despega con `expo.out`, recorre el arco con `power2.inOut`
  (0,8–1,2 s), aterriza con squash leve (0.85/1.15, 80 ms) y resorte; su sombra de contacto se separa al despegar y vuelve al aterrizar.
- Vehículos: ruedas que giran según la distancia recorrida, giro de rumbo suave, sombra de contacto.
- Puertas, brazos, cintas: bisagras con `power3.out`; el check final entra con `back.out(2)`.
- Etiquetas: aparecen en su paso (`VM.cue`), `y: 12 → 0`, blur 8 → 0, 0,35 s `expo.out`.
- Cámara: deriva lenta y constante toda la escena (`az` ±6°, `dist` −5 %); jamás quieta.

## Transiciones

- Dentro de un mismo mundo, sin cortes: la cámara se desplaza (0,8 s, `power4.inOut`) al siguiente
  lugar del mapa.
- Entre escenas: match cut sobre el objeto de acento (sale por un borde y entra por el opuesto en la
  escena siguiente, misma altura).
- Cierre: el mundo completo en plano general con el check de acento.

## Ritmo

- Escenas de 3–6 s; un paso del proceso por frase de la voz.
- Cada 1–1,5 s algo nuevo ocurre (bloque, objeto, etiqueta, movimiento de cámara).
- Construcción inicial ≤ 2 s; el objeto de acento se mueve siempre en la palabra que lo nombra.
- Los primeros borradores van demasiado rápido: deja 0,3–0,5 s de asentamiento tras cada llegada.

## Composición en formato vertical

- El diorama, centrado en x = 540, ocupa ~900 px de ancho entre y = 560 y 1380.
- Arriba (y 290–500): título opcional. Abajo: franja de subtítulos libre (±110 px de `posicion_y`).
- Etiquetas junto a su lugar, dentro de la zona segura (x 190–890), con `data-importante`.

## Estilo de subtítulos

Subtítulos estándar quemados en la unificación, discretos, tinta oscura sobre el fondo claro con palabra activa en el color de acento. El proyecto ajusta fuente y colores a su paleta y tipografía.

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
- Un solo acento que guía la mirada por el recorrido.
- Construir en orden físico: suelo, cimientos, muros, techo, detalles apoyados.
- Una luz principal fija, sombras todas hacia el mismo lado y sombra de contacto en todo.
- Detalle diminuto en todas partes.
- Cámara siempre en deriva lenta.

Evitar:
- Techos, ventanas o tejados que aparecen antes de los muros; árboles o farolas que caen del cielo sin apoyo.
- Sombras que apuntan a direcciones distintas, objetos sin sombra de contacto o luces que no tienen fuente.
- Perspectiva marcada (fov alto) que rompe el aspecto isométrico.
- Más de cuatro etiquetas o etiquetas de más de dos palabras.
- Colores saturados fuera del acento; bloques lisos sin detalle.

## Componentes de escena

Los componentes muestran la técnica; sus colores, fuentes y textos son de ejemplo y el proyecto los reemplaza por los suyos. Se copian a `videos/<slug>/escenas/` y se adaptan; las rutas relativas ya sirven allí.

- `componentes/mundo-que-se-construye.html`: suelo de baldosas que se arma por escalonado, dos
  edificios (casa y bodega), un paquete que viaja en arco entre ellos y una etiqueta.

Defectos conocidos (no copiar): el componente puede no respetar el orden de construcción físico (techos o detalles que aparecen antes de lo que los sostiene) ni tener una luz y sombras coherentes; al adaptarlo, reordena la construcción (suelo, cimientos, muros, techo, detalles) y fija una única luz principal con sombras de contacto.
