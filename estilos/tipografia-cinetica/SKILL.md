---
name: estilo-tipografia-cinetica
description: Estilo base de tipografía cinética para VideoMaker; técnica de animación de texto en la que las palabras son el protagonista y golpean, se apilan, se revelan con máscara o se subrayan con barras, con fondos que no compiten con el texto. Úsalo para ganchos, frases de impacto, listas rápidas, datos con cifra grande y cierres; funciona con cualquier tema que se pueda decir en pocas palabras.
tipo: base
alias: [tipografia-animada, kinetic-typography, texto-cinetico, tipografia, kinetic]
---

# Estilo Tipografía cinética

El mensaje se ve como letras enormes en movimiento: cada palabra clave aparece con un golpe, ocupa casi todo el ancho y se acompaña solo de barras de énfasis, contornos y un fondo discreto. Sin ilustraciones: la jerarquía, el tamaño y el ritmo hacen el trabajo. Lo que define el estilo es la animación del texto; fondos, colores y fuentes los decide cada proyecto. Ideal para frases cortas, cifras y listas de 2 a 4 ideas.

## Técnica gráfica

- Todo es DOM con CSS: un `div`/`span` por línea o palabra, `white-space: nowrap`, `transform-origin` fijado (centro o izquierda según el golpe). Sin SVG ni canvas salvo adornos (anillo punteado con `stroke-dasharray`).
- **Centrado por caja medida:** cada palabra o línea se centra por su ancho real, nunca por un desplazamiento fijo calculado a ojo. Dos formas válidas: (a) un contenedor de ancho fijo centrado en x = 540 (`left: 190px; width: 700px`) con `text-align: center`; (b) medir con `getBoundingClientRect()` o `offsetWidth` tras cargar la fuente y fijar `left = 540 − ancho/2`. Para elementos que escalan, `transform-origin: 50% 50%` y el centro de la caja en x = 540. Comprueba con `fotograma` que el centro visual de cada línea cae en x = 540.
- Barras de énfasis: elemento `i` absoluto detrás del texto (`z-index: -1`) animado con `scaleX` desde `transform-origin: 0 50%`, dimensionado con el ancho medido de la palabra que subrayan. El texto va encima con contraste alto respecto de la barra.
- Máscaras de revelado: contenedor de altura fija con `overflow: hidden`; el texto interior sube con `yPercent` de 160 a 0 (160, no 100: los fondos de `b` inline sobresalen de la caja de línea).
- Fondos: sin receta; los define el proyecto. Solo se exige que no compitan con el texto: bajo contraste, sin detalle en la zona del titular, y siempre con algún movimiento lento (filas de texto contorneado que derivan con `x` lineal en sentidos alternos, anillo, viñeta). Un fondo sin movimiento no se admite.
- Texto de fondo (palabras gigantes contorneadas): trazo de 3 px al 13 % de opacidad, nunca relleno.
- Rueda de palabras («slot»): cinta vertical de `div` de altura fija dentro de una ventana con `overflow: hidden`; se desplaza en saltos de `-altura × n`. Repite la primera palabra al final.
- Contadores: `tl.to(objeto, {v: valor, onUpdate})` con el texto inicial del HTML igual a `0`; centrar en una caja fija (medida con la cifra más ancha) porque las fuentes pesadas no suelen ser tabulares.
- Cuando se anima texto con `scale` grande, el cuadro 0 debe seguir siendo legible: la primera línea parte de `scale` 1,1 y `opacity` 1; las demás pueden entrar desde `opacity: 0`.
- Tratamiento del color (sin valores): máximo 3 colores activos por escena (fondo, texto, un acento); el acento se reserva para la palabra clave y las barras; texto sobre fondo con contraste muy alto (≥ 12:1) y texto sobre barra ≥ 8:1; sin degradados de colores distintos ni sombras blandas.

## Luz y sombra

- Estilo plano: sin iluminación simulada. La profundidad se da con tamaño, desplazamiento y superposición de capas (texto de fondo contorneado detrás, texto principal delante).
- Sombras solo duras y gráficas: desplazamiento fijo de 6–10 px hacia abajo a la derecha, sin desenfoque, en tono oscuro del proyecto; todas las sombras del plano caen hacia el mismo lado.
- Sin brillos, resplandores ni degradados de volumen. El «golpe» se siente por movimiento (escala, temblor), no por luz.
- Una viñeta oscura suave del 65 % en el borde puede enfocar la atención al centro; es lo único con difuminado.

## Tipografía

Tratamiento (las familias y el color los elige el proyecto entre las de `assets/fonts/fuentes.css`):

- Titulares y palabras clave: familia sans condensada y de peso máximo, MAYÚSCULAS, interlineado 0,95–1,0. Tamaño 170–270 px para 1–2 palabras por línea; 150 px mínimo para lo que se lee como frase. Cifras: 500–600 px. Mide el ancho real antes de elegir tamaño (una fuente condensada ocupa ≈ 0,45 × tamaño × nº de letras) y que no pase de 700 px.
- Etiquetas y entradillas: sans geométrica de peso 700–800, MAYÚSCULAS, 54–76 px, `letter-spacing` 6–10 px.
- Texto de apoyo (píldoras, aclaraciones): peso 700, ≥ 54 px; una condensada de 110–140 px sirve para listas largas.
- Nada por debajo de 54 px. Máximo 5 palabras visibles a la vez por bloque. Máximo dos familias por escena.
- Para énfasis sin cambiar de familia: invertir (texto oscuro sobre barra de acento), contorno hueco (`-webkit-text-stroke`, relleno `transparent`) o `scale` de 1,1.

## Vocabulario de movimiento

Este es el núcleo del estilo.

| Movimiento | Valores |
|---|---|
| Golpe (slam) | `scale 1.5 → 1`, `y -30 → 0`, `opacity 0 → 1`, 0,3 s, `power4.out`; temblor de pila `y 0 → 10` en 0,05 s y vuelta `elastic.out(1,0.4)` 0,25 s |
| Entrada lateral | `x ±140 → 0`, 0,45 s, `power4.out` |
| Barra de énfasis | `scaleX 0 → 1`, 0,3 s, `power3.out`, 0,08 s antes de la palabra |
| Revelado enmascarado | `yPercent 160 → 0`, 0,45 s, `power4.out` |
| Rebote de énfasis | `scale 1.1` en 0,1 s `power2.out` y vuelta `elastic.out(1,0.35)` 0,4 s |
| Rueda de palabras | cambio de 0,18 s `power3.inOut`, pausa de 0,55 s, rebote de la ventana `scaleY 1.06 → 1` `back.out(3)` |
| Contador | 1,2 s, `power2.out`; termina antes de que acabe de decirse la cifra |
| Vida continua | fondo y anillos a velocidad constante (`ease: "none"`), zoom lento del bloque `scale 1 → 1.06` durante `VM.duracion`; pulso de píldora `sine.inOut` 0,45 s |

- Lo que aparece lo hace con golpe (`out`); lo que sale, con `power2.in` en 0,2 s hacia el lado o hacia arriba.
- Solo se mueve un foco fuerte a la vez; el resto respira lento. `elastic` y `back` en uno o dos elementos por escena.
- Cada línea entra 0,18–0,4 s después de la anterior: ola de lectura, no todo junto.
- El cambio de color de una barra dura 0,12 s, sin curva (`none`).
- Las animaciones de escala y rotación parten del centro medido de cada palabra (`transform-origin` coherente con el centrado), de modo que la palabra crezca desde su propio centro y no se desplace de x = 540.

## Transiciones

- Entrada de escena: la primera línea ya está colocada en `t = 0` (con `scale` 1,1 y `opacity` 1); el resto golpea en los primeros 0,8 s. No hay fundido a negro.
- Entre escenas se corta. Para suavizar el corte, termina con un empujón: `scale 1 → 1.08` en 0,12 s del bloque o un destello claro `opacity 0.22 → 0` en 0,25 s.
- Salida opcional (últimos 0,25 s): el bloque sale hacia arriba, `y -120`, `power2.in`; no obligatoria si la siguiente escena arranca ya compuesta.
- Cambio de palabra dentro de la escena: rueda de palabras o barra que barre (`scaleX` 1 → 0 con `transform-origin: 100% 50%`) y la nueva entra desde la izquierda.

## Ritmo

- Escena típica: 2,5–5 s. Cambio visual perceptible cada 0,4–0,8 s; nunca más de 1,0 s sin que algo golpee, gire o cambie de color.
- Una línea nueva por cada idea o palabra clave dicha: ancla con `VM.cue("palabra")` restando 0,05 s para que el golpe caiga con la voz.
- Los golpes más fuertes (cifra, palabra final) van en el último tercio de la frase hablada; la primera línea va ya en `t = 0`.
- En listas, intervalos de 0,35 s entre ítems; antes de la palabra final se frena (0,5 s de pausa) para que se note.
- Tras el último golpe quedan 0,4–1,2 s de deriva y respiración, sin congelar el cuadro.

## Composición en formato vertical

- Todo centrado en el lienzo (x = 540): cajas de texto de 700 px de ancho centradas en 540 (`left: 190px; width: 700px; text-align: center`; x 190–890, dentro de la zona segura x 60–890, y 290–1440), o cajas medidas según la regla de centrado de Técnica gráfica. Fondos y adornos centrados en 540 pueden ocupar todo el ancho.
- Bloque principal entre y 320 y 1190 (tres líneas de 262 px, o cifra de 520 px + barra + frase). La franja de subtítulos (`posicion_y` 1320 ± 110, es decir y 1210–1430) queda libre.
- Etiqueta o entradilla arriba (y 320–400), cifra o palabra gigante en el tercio superior-medio (y 400–900), frase de remate debajo (y 1040–1190).
- El texto principal ocupa 70–95 % del ancho útil (700 px). Si no llena el ancho, sube el tamaño antes de añadir adornos; 20 px mínimo entre bloques.
- Los fondos (filas contorneadas, anillos, barras diagonales) cubren el lienzo y salen de la zona segura; el texto no.
- Marca con `data-importante` cada línea, cifra y barra de progreso.

## Estilo de subtítulos

Letra gruesa clara con contorno oscuro y palabra activa en el color de acento del proyecto. Se queman en `posicion_y` 1320, bajo el bloque principal. El proyecto ajusta fuente y colores a su paleta y tipografía.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Poppins ExtraBold",
    "tamano": 84,
    "color": "#FFFFFF",
    "color_resaltado": "#FFE600",
    "contorno": "#000000",
    "grosor_contorno": 7,
    "posicion_y": 1320,
    "mayusculas": true,
    "max_palabras": 3
  }
}
```

## Uso del sonido

> Todos los efectos se generan con Stable Audio 3 (`prompt` + `duracion` en cada sfx; instructivo del
> usuario). Los nombres de efectos de esta sección describen el tipo de sonido a pedir en el `prompt`,
> no archivos del set procedural, que ya no se usa.

- Música (`musica.animo`): `energica` a 124–132 bpm para ganchos y listas rápidas; `epica` a 96 bpm para frases de impacto; `lofi` a 76 bpm solo si el tema es reflexivo. Volumen -20 dB.
- Golpe de palabra: `pop` (-6 dB) en palabras sueltas, `impacto` (-8 dB) en la palabra o cifra final del gancho.
- Entrada de bloque o barra que barre: `swish` (-10 dB); `whoosh` (-9 dB) en `inicio` de la escena que viene de un corte.
- Contador: `tic` (-14 dB) cada 0,12 s mientras sube y `ding` (-8 dB) al llegar al valor final.
- Rueda de palabras: `click` (-10 dB) en cada cambio. Revelación de la última palabra: `campanilla` (-9 dB).
- Coloca cada efecto en `palabra:<texto>` y no en segundos fijos.

## Qué hacer y qué evitar

Hacer:
- Una idea por línea, 1–3 palabras por línea, tan grande como quepa en 700 px.
- Centrar cada palabra o línea por su caja medida (ancho real del texto) en x = 540.
- Una sola palabra o barra en acento por escena; el resto en el color de texto.
- Mover siempre el fondo (filas, anillo, barras) para que `t = 0` y el final tengan vida.
- Anclar cada golpe a la voz con `VM.cue()`; terminar el contador antes de que acabe la cifra hablada.
- Usar fuentes pesadas en mayúsculas; reservar el peso ligero para etiquetas y píldoras.

Evitar:
- Palabras descentradas: el componente actual de ejemplo tiene palabras que no quedan centradas en x = 540 y no debe copiarse en eso; no centres con desplazamientos fijos (`left`/`x` a ojo), mide la caja.
- Párrafos, más de 5 palabras visibles, o texto por debajo de 54 px.
- Fondos con detalle o contraste que compitan con el texto.
- Mezclar más de tres colores o dos familias grandes en la misma escena.
- Sombras blandas, brillos o degradados multicolor (efecto «presentación de oficina»).
- Todo rebotando a la vez: si cada palabra usa `elastic`, ninguna destaca.
- Primer cuadro con todo en `opacity: 0`; texto o barras en la franja de subtítulos.
- Encadenar `.to()` tras otro tween en `VM.tl` esperando que arranque a continuación: añade al final de la línea de tiempo; fija siempre la posición.

## Componentes de escena

Los componentes muestran la técnica de animación del texto: sus colores, fuentes, fondos y textos son de ejemplo, y su centrado de palabras debe corregirse con la regla de caja medida antes de reutilizarlos.

- `componentes/gancho.html`: gancho de tres líneas que golpean sobre fondo de texto contorneado, la última sobre barra de énfasis. Para abrir un video con una frase de impacto.
- `componentes/dato.html`: cifra gigante con contador, barra de 100 marcas y frase enmascarada. Para un porcentaje o dato clave.
- `componentes/cierre.html`: frase con rueda de palabras y píldora de llamada a la acción. Para el remate y el pedido de seguimiento.

Cambia textos en el HTML, colores en `:root` y `VALOR` o `PALABRAS` en el script; copia el archivo a `videos/<slug>/escenas/`, descomenta `tiempos.js` y ancla con `VM.cue()`.
