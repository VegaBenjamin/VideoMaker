---
name: estilo-recortes-papel
description: Técnica de recortes de papel (papercraft / stop-motion) para videos verticales; piezas de papel con bordes irregulares, grano, cinta adhesiva y sombras en capas que se mueven a saltos con leve temblor y rotación, como animación cuadro a cuadro. Úsalo para temas cálidos, creativos, infantiles, de manualidades, listas, consejos y relatos amables.
tipo: base
alias: [papel, papercraft, paper-cut, stop-motion, collage, recortes, cut-out]
---

# Estilo Recortes de papel

Un collage de papel sobre una mesa: tiras con bordes rasgados, círculos y estrellas recortados, cinta
adhesiva y sombras que separan las capas. Todo se mueve a saltos (8 poses por segundo), con un leve
temblor y giros pequeños, como una animación en stop-motion. Funciona mejor con listas, consejos,
conceptos amables y cierres con llamado a la acción. La paleta y la tipografía las decide cada
proyecto.

## Técnica gráfica

Cada elemento es una pieza con cuatro capas HTML (`.mov` > `.jit` > `.pieza` > `.papel`), creadas por JS a partir del arreglo `PIEZAS` (`{id, x, y, w, h, c, forma, amp, seed, rot, texto, clase, entra, t0}`) de los componentes:

1. **Borde recortado**: el `.papel` recibe `clip-path: polygon(...)` generado con `VM.aleatorio(seed)`: rectángulos con puntos cada 26 px y desviación ±`amp` (3–4 px = tijera, 10+ = rasgado), círculos de 46 puntos con radio ±`amp`, estrellas de 10 puntos, colinas con una onda `amplitud:periodo` en el borde superior (`onda: "46:420"`), marcador con muesca en V. La semilla fija el borde: misma pieza, mismo contorno en cada cuadro.
2. **Sombra**: `clip-path` recorta `box-shadow`, así que la sombra va en el padre `.pieza` con `filter: drop-shadow(3px 6px 0 rgba(60,35,10,.20)) drop-shadow(0 14px 9px rgba(60,35,10,.22))` (una dura de contacto + una suave de profundidad). Límite práctico: ≤ 15 piezas con `drop-shadow` con blur ≤ 12 px por escena; fondos enormes (colinas) usan solo la sombra dura o ninguna.
3. **Grano de papel**: `background-image` con un SVG en línea (`data:image/svg+xml`, `feTurbulence` 0.9 + `feColorMatrix` de alfa) en cada pieza y una capa `.fibras` a pantalla completa con `mix-blend-mode: multiply` a opacidad 0,55. El SVG se rasteriza una vez como mosaico: es barato.
4. **Cinta adhesiva**: `div` de ~110×42 px, semitransparente (alfa 0,75–0,8), rotado −40°…40°, con sombra de 2 px.

**Control de objetos (cada unión es física y visible)**: lo que se dibuja debe tener sentido como objeto real.
- La cinta siempre cruza el borde del papel que sujeta y se apoya en la superficie de abajo: mitad sobre el papel, mitad fuera (sobre la mesa o la pieza de debajo). Nunca flota suelta ni queda separada del papel.
- La cinta es hija de la pieza que sujeta (dentro de `.pieza`) y se mueve, tiembla y rota con ella; si el papel entra o sale, la cinta va pegada.
- Las chinchetas atraviesan el papel (cabeza arriba, sombra corta debajo, el papel se arruga alrededor) y también viajan con la pieza.
- Un clip, un pegamento o un hilo siguen la misma regla: tocan las dos superficies que unen. Antes de entregar, revisa cada unión en la hoja de la escena.

Tratamiento del color (sin valores): 4–5 colores de papel por escena, planos y mates; cada pieza lleva un degradado de luz casi invisible (blanco 16 % → negro 7 %) y el grano de papel; un fondo de mesa de tono medio y desaturado que deja destacar las piezas; contraste texto/papel ≥ 7:1 (texto oscuro sobre papel claro o texto claro sobre papel oscuro). Cielos o fondos amplios pueden ser degradados suaves; las piezas no.

Capas de profundidad (z): fondo y colinas 1–7, sol/nubes 2–4, tiras y tarjetas 10–13, confeti 14. Parallax de colinas: desplazamientos horizontales distintos por capa (−50, +70, −90 px) a pasos.

## Luz y sombra

- Una sola luz de escritorio desde arriba-izquierda: todas las sombras caen hacia abajo-derecha (la
  `drop-shadow` dura se desplaza `+3px, +6px`; nunca se invierte en otra pieza).
- Dos sombras por pieza: una dura de contacto (3 px, 6 px, sin desenfoque, opacidad 0,20) y una suave
  de profundidad (0, 14 px, blur 9 px, opacidad 0,22). Las piezas más altas en `z` proyectan sombras
  más largas y suaves.
- Sombra tintada de marrón cálido, nunca negra pura ni gris frío.
- Las piezas se aclaran con el degradado interior (arriba más claro, abajo más oscuro) acorde con la
  misma luz; la capa `.fibras` unifica el grano de toda la escena.
- Las sombras no cambian entre cuadros salvo por el temblor de la pieza que las proyecta.

## Tipografía

- Titulares: sans de trazo grueso y redondeado (tipo display), en mayúsculas, `letter-spacing: 2–3px`, 118–190 px sobre tira; cabecera de lista 100 px, etiqueta de tarjeta 92 px.
- Texto de apoyo: sans humanista en peso 600, 48–54 px; números en círculo 96 px; acento: sans de peso máximo.
- Nunca menos de 48 px. Máximo 2–3 palabras por tira; cada tira mide ≈ texto + 60 px de relleno (una display redondeada ≈ 0,5 em por letra en mayúsculas).
- El texto va dentro de una pieza de papel, nunca suelto sobre el fondo, como si estuviera impreso o escrito en ella.

## Vocabulario de movimiento

Regla de oro: **nada se desliza suave; todo avanza en pasos**. Usa `ease: "steps(n)"` de GSAP (n = 4–6 para entradas de 0,4 s) y quedan 12–15 poses/s.
- Entrada de tira o tarjeta: `from {x: ±900}` (o 140–220 para que asome en `t = 0`), 0,4 s, `steps(6)`, seguido de un "tap": `scale 1 → 1.05 → 1`, 0,1 s + 0,1 s, `steps(2)`. La cinta de la pieza entra con ella.
- Caída de un número o sello: `from {y: -260, rotation: 40, opacity: 0}`, 0,35 s, `steps(5)`, tap de escala 1,18 → 1.
- Temblor continuo (stop-motion "hirviendo"): cada pieza no quieta cambia de pose a 8 poses/s en `VM.onFrame`: `translate ±1,6 px` y `rotate ±0,7°` con un hash determinista de (índice, `floor(t*8)`). Las piezas fijas de fondo (colinas, mesa) no tiemblan.
- Flotar (confeti, estrellas): `y 0 → −26`, `rotation ±8°`, `steps(4)`, `yoyo`, 0,5–0,8 s.
- Giro del sol/estrella: `rotation: 180` en toda la escena con `steps(duración × 8)`.
- Énfasis: la pieza se sacude `rotation ±2°` y `scale 1,05` en 0,12 s con `steps(2)`, dos veces (a 1,5 s y 2,2 s o en el `VM.cue` de la palabra clave).
- Nubes: derivan en x con `steps(duración × 6)`; marcador/colgante: balanceo ±7° con `steps(4)`, origen arriba.
- Prohibido: `power`/`sine` suaves en piezas de papel, `elastic`, blur de movimiento. Lo único suave permitido son los fundidos de fondo y la rotación lenta de un sol.

## Transiciones

- Entrada de escena: la primera pieza ya está visible (o asoma 140 px) en `t = 0`; el fondo y las colinas están completos desde el primer cuadro.
- Entre ideas: la pieza anterior "sale" arrastrada fuera del cuadro a pasos (`x: -900`, 0,3 s, `steps(5)`) mientras la nueva entra del lado opuesto, con 0,15 s de solapamiento.
- Cambio de escena: tira o cartulina grande que cruza a pasos 0,35 s (`steps(6)`) tapando el cuadro; la escena siguiente arranca con la misma tira saliendo.
- Corte seco entre escenas del mismo "set" (mismas colinas y mesa): funciona, la mesa es continua.

## Ritmo

Escena de 3–5 s. Una pieza nueva cada 0,6–0,9 s (ancla a `VM.cue()` de la palabra que la nombra, entrando 0,1 s antes). El stop-motion pide cambios discretos: 8 poses/s para temblor, 12–15 para entradas, 6 para nubes lentas. Ningún tramo estático > 1,5 s (el temblor y el flotar cuentan como vida, pero cada 1,5 s ocurre un evento: entrada, sacudida o giro). Los cierres frenan: piezas grandes, menos movimiento, un solo balanceo.

## Composición en formato vertical

Todo centrado en el lienzo (x = 540). Zona segura: x 60–890, y 290–1440; subtítulos en y ≈ 1310 (franja libre 1200–1420), así que conviene que las colinas o piezas de abajo sean oscuras para dar contraste al texto claro.
- Texto: cada tira o tarjeta con texto se centra en x = 540 y su texto cabe en 700 px (x 190–890). Las piezas de papel pueden ser más estrechas (600–700 px) pero no más anchas que la zona.
- Titular en tiras apiladas: x 200–890, y 450–1180; tiras de 220 px de alto, de 600 a 700 px de ancho, todas centradas en 540 y rotadas ±2–3° (el efecto «escalera» viene de los anchos distintos y de la rotación, no de desplazar las tiras). Fuente de 170 px para la palabra principal.
- Listas: tarjetas de 700 × 200 px en x 190, y 540, 780, 1020 (paso 240), círculo de número de 150 px (x 150) sobresaliendo 40 px a la izquierda; texto de tarjeta con 170 px de margen izquierdo.
- Banner de cierre: 700 px de ancho centrado (x 190–890), y 440–650; banner secundario de 560 px (x 260–820) en y ≈ 690.
- Decoración (sol, estrellas, círculos, colinas) centrada o repartida en pares simétricos respecto de x = 540, fuera del camino del texto y pudiendo ocupar todo el ancho; las colinas y la mesa llenan los 1080×1920. El sol puede asomar por detrás de la primera tira.
- Las piezas con texto llevan `data-importante`; la rotación suma ±15 px al ancho: deja 20 px libres a la derecha (texto hasta x ≤ 870).

## Estilo de subtítulos

Letras grandes, redondeadas y gruesas, en mayúsculas, con contorno oscuro grueso que se leen sobre colinas, tiras y mesa; palabra activa con un segundo tono. El proyecto ajusta fuente y colores a su paleta y tipografía.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Lilita One",
    "tamano": 92,
    "color": "#FFF3DC",
    "color_resaltado": "#F4B942",
    "contorno": "#23395B",
    "grosor_contorno": 10,
    "posicion_y": 1310,
    "mayusculas": true,
    "max_palabras": 3
  }
}
```

## Uso del sonido

> Todos los efectos se generan con Stable Audio 3 (`prompt` + `duracion` en cada sfx; instructivo del
> usuario). Los nombres de efectos de esta sección describen el tipo de sonido a pedir en el `prompt`,
> no archivos del set procedural, que ya no se usa.

- Música: `lofi` a 96–104 bpm (artesanal, cálida) o `energica` a 108–116 bpm para consejos rápidos; volumen −21 a −19 dB. Para relatos tiernos `calma` a 84–92 bpm.
- Efectos: pop (−9 dB) cuando una tarjeta o número aterriza (en el "tap"); swish (−12 dB) en la entrada de una tira; click corto (−12 dB) en cada pose de un sacudón o un ítem; campanilla (−10 dB) para el banner de cierre; whoosh (−10 dB) solo en la tira que cambia de escena; cinta que se pega → «short sticky tape press, soft». Sincronízalos con el paso final del movimiento (el "tap"), no con el inicio.

## Qué hacer y qué evitar

Hacer:
- Mover todo a pasos (`steps(n)`) y mantener el temblor de 8 poses/s en las piezas vivas.
- Bordes irregulares con semilla fija, cinta que sujeta de verdad, grano en cada pieza y sombra en el padre.
- Apilar piezas con profundidad (mesa → colinas → tiras → confeti) y rotarlas ±2–3°.
- Texto siempre sobre papel (tira o tarjeta), contraste alto, 2–3 palabras por tira.
- Reducir el número de piezas con `drop-shadow` a ≤ 15 y usar `onda`/`circulo` para formas grandes.

Evitar:
- Cintas o chinchetas sueltas, separadas del papel que sujetan o que no se mueven con él.
- Curvas suaves o `elastic` en piezas de papel, sombras difusas enormes, blur grandes (> 12 px) o muchas capas translúcidas.
- Bordes demasiado perfectos (`amp` < 2) o aleatorios distintos en cada cuadro (usa `VM.aleatorio` con semilla; `Math.random` está prohibido).
- Texto suelto sin papel debajo o centrado simétrico perfecto: rompe el aire artesanal.
- Imitar personajes, logotipos o piezas de series de papel/stop-motion existentes.

## Componentes de escena

Los componentes muestran la técnica: sus colores, fuentes y textos son de ejemplo. Se copian a `videos/<slug>/escenas/` y se adaptan; las rutas relativas ya sirven allí. Edita el arreglo `PIEZAS` (textos, colores, posiciones) y los tiempos `t0`.

- `componentes/gancho-titulo.html`: titular en tres tiras de papel con cinta, sol de capas, colinas y confeti; la última tira se sacude.
- `componentes/desarrollo-tarjetas.html`: lista de 3 tarjetas rasgadas con cinta y número en círculo que cae; cabecera de tira.
- `componentes/cierre-guardalo.html`: paisaje de colinas con parallax a saltos, sol que sube, nubes, banner de cierre y marcador que se balancea.

Al adaptarlos, revisa la regla de «Control de objetos»: si algún componente trae cinta suelta (separada del papel o sin moverse con él), corrígela para que cruce el borde y viaje con su pieza.
