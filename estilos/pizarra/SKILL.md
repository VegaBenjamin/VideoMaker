---
name: estilo-pizarra
description: Estilo de pizarra para videos verticales; trazos de tiza o marcador sobre una pizarra verde oscuro o blanca que se escriben y dibujan en directo (texto con barrido a saltos, flechas, círculos, subrayados y garabatos con trazo SVG). Úsalo para explicar procesos, definiciones, pasos, esquemas y cualquier tema didáctico o de "te lo explico en una pizarra".
tipo: base
alias: [pizarron, pizarra-tiza, whiteboard, tiza, marcador]
---

# Estilo Pizarra

Una pizarra en la que alguien escribe y dibuja mientras habla: nada aparece de golpe, todo se traza (texto con barrido a saltos, líneas con trazo SVG y una punta de tiza que sigue el trazo). Funciona mejor con explicaciones paso a paso, listas, diagramas simples y datos curiosos; el espectador siente que el concepto se construye ante él.

## Paleta de colores

Variante A, pizarra verde (por defecto):
- Fondo: `#22302B` (degradado radial `#34453F` centro → `#22302B` → `#151E1B` bordes; manchas de borrador blancas al 16 %)
- Tiza blanca (texto principal): `#F4F1E8`
- Tiza amarilla (énfasis, el dato): `#F7D774`
- Tiza rosa (segundo acento, subrayados): `#F28B9C`
- Tiza azul (texto de apoyo, notas): `#8FD3F4`
- Marco de madera: `#6B4A2F` con filo `#8A6540`

Variante B, pizarra blanca (marcador): fondo `#F7F6F2`, tinta negra `#1B1F23`, azul `#1E6FD9`, rojo `#E5383B`, verde `#2FA84F`, marco gris `#B9BDC4`. En el CSS basta cambiar las variables `--fondo-*`, `--tiza*` y `--marco*`; quita las manchas oscuras (usa `#000` al 6 %) y el filtro de tiza se reemplaza por uno más fino (`scale="2.5"`, sin grano).

Variante C, pizarra azul noche: fondo `#1C2733` → `#121A23`, tiza `#EDEFF2`, acentos `#FFC857`, `#FF8A5B`, `#7BD3EA`.

Reglas: contraste ≥ 7:1 para el texto principal (tiza sobre fondo oscuro cumple); un solo acento por idea (amarillo = lo que hay que recordar); máximo 4 colores de tiza por escena. Sin degradados salvo el del fondo.

## Tipografía

- Fuente titulares: `Permanent Marker`
- Fuente texto: `Patrick Hand`
- Fuente acento: `Caveat Brush`

Tamaños (sobre 1080 px): titular 128–190 px (Permanent Marker, `letter-spacing: 2px`, mayúsculas), subtítulo o etiqueta de paso 90–100 px (Patrick Hand), nota 58–64 px, números en círculo 78–86 px. Nunca menos de 56 px. Líneas de 1 a 3 palabras; si una línea no cabe en 700 px de ancho, baja el tamaño o parte la frase (Permanent Marker es ancha: ≈ 0,62 em por letra en mayúsculas). Interlineado 1,0; texto centrado en x = 540 (el barrido de escritura sigue yendo de izquierda a derecha).

## Técnica gráfica

Todo se construye con HTML + un SVG de trazos; sin imágenes. Cuatro piezas:

1. **Fondo de pizarra**: `radial-gradient` + un `<svg>` estático con un `rect` blanco filtrado por `feTurbulence` (`baseFrequency="0.006 0.016"`, 3 octavas) y `feColorMatrix` de alfa (`0 0 0 -3.1 1.55`) al 16 %: da las manchas de borrador. Marco de madera con `border: 30px solid` e `inset box-shadow`; bandeja inferior (y ≥ 1800, fuera de zona) con una o dos tizas.
2. **Filtro de tiza** (`<filter id="tiza">`): `feTurbulence` (0.05, 2 octavas) → `feDisplacementMap scale=5` para el borde tembloroso, más una segunda turbulencia de alta frecuencia (0.85) convertida en alfa con `feColorMatrix` (`3 0 0 0 -0.75`) y `feComposite operator="in"` para el grano. Se aplica con `filter: url(#tiza)` a cada texto y a cada `<g>` de trazos. Para que la tiza "hierva" cambia el atributo `seed` de la turbulencia en `VM.onFrame` a ≈ 7 fps (`1 + floor(t*7) % 4`), función pura de `t`.
3. **Texto escrito**: se revela con `clip-path: inset(-12% X% -12% -2%)` animado de X = 100 a −2 con `ease: "steps(n)"` (n ≈ duración × 18) para que avance a saltos como una mano. Para que el primer cuadro no quede vacío, el primer texto arranca con X = 55–70 (ya asoma). Duración: 0,3–0,5 s por línea corta.
4. **Trazos dibujados**: `<path pathLength="1" stroke-dasharray="1 2">` y se anima el desplazamiento. **Importante: anima el atributo, no el estilo**: `tl.fromTo(el, {attr: {"stroke-dashoffset": 1}}, {attr: {"stroke-dashoffset": 0}, ...})`. Con `strokeDashoffset` (estilo CSS) los valores fraccionarios no escalan con `pathLength` y el trazo sale entero. La punta de tiza (un punto blanco con `box-shadow`) se coloca en `VM.onFrame` con `path.getPointAtLength(ease(p) * longitud)` para el trazo activo, de modo que sigue al dibujo.

Formas a mano: círculos con spline Catmull-Rom sobre 11 puntos con radio 0,96–1,04 y cierre que se pasa 5 px (función `circuloIrregular` de `desarrollo-pasos.html`); subrayados con una curva cúbica de 2 tramos; flechas con cabeza en 2 trazos cortos; recuadros con esquinas que no cierran del todo. Polvo de tiza: 40–50 motas en un `<canvas>` con posición función de `t` y semilla de `VM.aleatorio`.

Costos: el filtro de tiza recalcula turbulencia por cuadro; úsalo en ≤ 10 nodos de texto y 2–3 grupos de trazos, nunca en un contenedor de pantalla completa. El fondo de manchas es estático (un solo filtro).

## Vocabulario de movimiento

- Escribir una línea: barrido a saltos, 0,3–0,5 s, `steps(n)`; líneas sucesivas con 0,25 s de desfase.
- Trazar un círculo o recuadro: 0,4–0,7 s, `power1.inOut`; flecha: 0,25 s, `power2.out`; subrayado: 0,4 s.
- Check o marca final: trazo 0,35 s `power2.out` + `back.out(3)` de escala 0,8 → 1.
- Énfasis: el elemento clave se hincha un 10–12 % en 0,12 s y vuelve (`back.out(3)`), o se subraya/encierra en el instante de `VM.cue`.
- Vida continua: titulares con balanceo de ±1° (`sine.inOut`, toda la escena), hervor de la tiza (7 fps), polvo cayendo, círculos que pulsan su opacidad (1 → 0,55, 0,5 s).
- Se borra con un barrido hacia la derecha (`clip-path` de vuelta, 0,25 s) solo cuando el contenido ya se leyó; la pizarra nunca se queda vacía.
- Prohibido: rebotes elásticos largos, rotaciones grandes, deslizamientos de bloques: la tiza no se mueve, se escribe.

## Transiciones

- Entrada de escena: el primer texto ya está parcialmente escrito en `t = 0` (clip al 55–70 %) y se completa en 0,4 s; los demás trazos siguen.
- Entre ideas dentro de una escena: se "borra" con un `clip-path` de derecha a izquierda 0,25 s y se escribe lo nuevo en la misma zona.
- Salida: no hay animación de salida; el corte llega con la pizarra llena. Para un cambio de tema, un barrido de borrador (rectángulo del color de fondo con `clip-path`, 0,3 s) en el último medio segundo.
- Cortes entre escenas con el mismo marco y bandeja: la pizarra es continua (el espectador "no cambia de pizarra").

## Ritmo

Escena de 3–5 s con 3–5 trazos o líneas nuevas. Un elemento nuevo cada 0,6–1,0 s mientras el narrador enumera; ningún tramo estático > 1,5 s (usa hervor, polvo, balanceo y pulsos). Ancla cada trazo importante a la palabra con `VM.cue("palabra")` (entra 0,1 s antes de que se diga). El texto se escribe en 0,3–0,5 s: no más lento que la voz. Se acelera (0,25 s por línea) en listas largas y se frena (0,6 s) en el trazo final que cierra una idea.

## Composición en formato vertical

Todo centrado en el lienzo (x = 540). Zona segura: x 60–890, y 290–1440; subtítulos centrados en y = 1300 (franja libre y ≈ 1190–1410).
- Texto: cajas `left: 190px; width: 700px; text-align: center` (x 190–890). Los titulares se miden contra esos 700 px: Permanent Marker en mayúsculas ocupa ≈ 0,62 em por letra (8 letras a 108 px, 7 letras a 130 px).
- Titular: y 330–560, centrado (no más de 2 líneas); el subrayado de tiza va centrado debajo, de unos 640 px de ancho.
- Cuerpo (pasos, diagrama, dibujo): y 560–1170, centrado en 540; en listas, el bloque «círculo de número + texto» se centra como grupo (círculo r ≈ 78 en x ≈ 309, texto alineado a la izquierda desde x ≈ 429, que termina antes de x = 890); separación de 245 px entre filas.
- Doodle o dibujo (bombilla, flecha, carita): centrado en x = 540 en su propio espacio vertical, sin pisar el texto; si falta alto, redúcelo (la bombilla del gancho va al 55 %). Marcas sueltas (chispas, estrellas, checks) en pares simétricos o junto al texto que subrayan, nunca encima.
- Nada importante bajo y = 1180. La bandeja y el marco quedan fuera de la zona (decoración).
- Márgenes: texto dentro de x 190–890 (cuenta la rotación del balanceo, ±12 px); el arte (marcos, dibujos) puede ocupar todo el ancho, pero centrado en 540.

## Estilo de subtítulos

Marcador grueso en tiza clara, resaltando la palabra activa en amarillo, con contorno verde muy oscuro para despegarlo del dibujo. Sin mayúsculas forzadas para que parezca escritura a mano.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Permanent Marker",
    "tamano": 84,
    "color": "#F4F1E8",
    "color_resaltado": "#F7D774",
    "contorno": "#151E1B",
    "grosor_contorno": 7,
    "posicion_y": 1300,
    "mayusculas": false,
    "max_palabras": 3
  }
}
```

## Uso del sonido

> Todos los efectos se generan con Stable Audio 3 (`prompt` + `duracion` en cada sfx; instructivo del
> usuario). Los nombres de efectos de esta sección describen el tipo de sonido a pedir en el `prompt`,
> no archivos del set procedural, que ya no se usa.

- Música: `calma` a 80–90 bpm (clima de clase tranquila) o `lofi` a 78–86 bpm; volumen −22 a −20 dB. Para un gancho enérgico, `energica` a 100–110 bpm solo en escenas muy cortas.
- Efectos (`assets/sfx/`): `teclado` (−14 dB) mientras se escribe un titular largo; `swish` (−12 dB) al empezar un trazo de flecha o subrayado; `pop` (−10 dB) cuando aparece un círculo o número; `ding` (−10 dB) en el check final o el dato clave; `tic` (−14 dB) en cada ítem de una lista. Evita `whoosh` (la tiza no vuela) y `glitch`.
- Un efecto por idea, no por trazo: máximo 1 cada 0,8 s.

## Qué hacer y qué evitar

Hacer:
- Escribir y trazar siempre: texto con barrido a saltos, líneas con trazo y punta de tiza.
- Dejar el primer cuadro compuesto: marco, manchas y un texto ya asomando.
- Un solo color de énfasis (amarillo) por idea; el resto en tiza blanca o azul.
- Mantener vida continua (hervor, polvo, balanceo) en toda la escena.
- Anclar los trazos a `VM.cue()` y usar `attr: {"stroke-dashoffset"}` para los trazos.

Evitar:
- Fuentes finas o pequeñas (< 56 px), párrafos de más de 3 líneas.
- Mover bloques completos con deslizamientos o rebotes (rompe la ilusión de escritura).
- Filtros de tiza sobre contenedores grandes o más de 10 textos filtrados (render lento).
- Letras con acentos recortados por el `clip-path`: deja −12 % de margen vertical.
- Copiar pizarras, logotipos o personajes de canales reales; dibujos genéricos propios.

## Componentes de escena

Se copian a `videos/<slug>/escenas/` y se adaptan; las rutas relativas ya sirven allí. Cambia los textos, las variables de `:root` y ancla con `VM.cue`.

- `componentes/gancho-titulo.html`: gancho con etiqueta enmarcada, titular de 2 líneas escrito a tiza, subrayado, texto de apoyo y bombilla dibujada con rayos.
- `componentes/desarrollo-pasos.html`: diagrama de 3 pasos (círculo numerado, flecha, etiqueta y nota) y marca final; los textos se editan en el arreglo `PASOS`.
- `componentes/cierre-recuerda.html`: cierre con frase clave enmarcada en doble recuadro, corazón con latido y carita dibujada; llamado a "guardarlo".
