---
name: estilo-tipografia-cinetica
description: Estilo base de tipografía cinética para VideoMaker. El texto gigante es el único protagonista, con palabras que golpean, se apilan, giran o se tapan con barras de color sobre fondos planos de alto contraste. Úsalo para ganchos, frases de impacto, listas rápidas, datos con cifra grande y cierres; funciona con cualquier tema que se pueda decir en pocas palabras.
tipo: base
alias: [tipografia-animada, kinetic-typography, texto-cinetico, tipografia, kinetic]
---

# Estilo Tipografía cinética

El mensaje se ve como letras enormes en movimiento: cada palabra clave aparece con un golpe, ocupa casi todo el ancho y se acompaña solo de fondos planos, barras de color y contornos. Sin ilustraciones: la jerarquía, el tamaño y el ritmo hacen el trabajo. Ideal para frases cortas, cifras y listas de 2 a 4 ideas.

## Paleta de colores

Elige UNA paleta por video y úsala en todas las escenas (máximo 3 colores activos por escena).

| Variante | Fondo | Texto | Acento 1 | Acento 2 | Tinta |
|---|---|---|---|---|---|
| Impacto (por defecto) | `#0A0A0A` | `#F5F5F0` | `#FFE600` | `#FF3D5A` | `#0A0A0A` |
| Pop | `#FFE600` | `#0A0A0A` | `#FF3D5A` | `#FFF7B0` | `#0A0A0A` |
| Frío | `#0B1020` (centro `#16224A`) | `#F5F7FF` | `#00E5FF` | `#7A5CFF` | `#0B1020` |

- Roles: fondo plano (en Frío, degradado radial suave del centro al borde); texto principal casi blanco o negro; acento 1 para la palabra clave y las barras de énfasis; acento 2 para etiquetas pequeñas y el golpe de color de 0,12 s; tinta para el texto sobre una barra de acento 1.
- Contraste: texto sobre fondo ≥ 12:1 en las tres variantes; texto sobre barra de acento ≥ 8:1 (usa siempre la tinta, nunca blanco sobre amarillo).
- Texto de fondo (palabras gigantes contorneadas): trazo de 3 px al 13 % de opacidad, nunca relleno.
- Sin degradados de colores distintos ni sombras blandas; solo el radial del Frío y la viñeta oscura de 65 % en el borde.

## Tipografía

- Fuente titulares: `Anton`
- Fuente texto: `Poppins`
- Fuente apoyo: `Bebas Neue`

- Titulares y palabras clave: Anton 400, MAYÚSCULAS, interlineado 0,95–1,0. Tamaño 170–270 px para 1–2 palabras por línea; 150 px mínimo para lo que se lee como frase. Cifras: 500–600 px. Una línea de Anton de 262 px mide unos 570 px para 5 letras: calcula 0,45 × tamaño × nº de letras y que no pase de 700 px.
- Etiquetas y entradillas: Poppins 700–800, MAYÚSCULAS, 54–76 px, `letter-spacing` 6–10 px, en acento 2 o tinta.
- Texto de apoyo (píldoras, aclaraciones): Poppins 700, ≥ 54 px. Bebas Neue 110–140 px como alternativa condensada para listas largas.
- Nada por debajo de 54 px. Máximo 5 palabras visibles a la vez por bloque.
- Para énfasis sin cambiar de familia: invertir (texto en tinta sobre barra de color), contorno hueco (`-webkit-text-stroke`, relleno `transparent`) o `scale` de 1,1.

## Técnica gráfica

- Todo es DOM con CSS: un `div`/`span` por línea o palabra, `white-space: nowrap`, `transform-origin` fijado (centro o izquierda según el golpe). Sin SVG ni canvas salvo adornos (anillo punteado con `stroke-dasharray`).
- Barras de énfasis: elemento `i` absoluto detrás del texto (`z-index: -1`) animado con `scaleX` desde `transform-origin: 0 50%`. El texto va encima en tinta.
- Máscaras de revelado: contenedor de altura fija con `overflow: hidden`; el texto interior sube con `yPercent` de 160 a 0 (160, no 100: los fondos de `b` inline sobresalen de la caja de línea).
- Capas del fondo (de atrás adelante): color plano, filas de texto contorneado que derivan (`x` lineal, sentidos alternos), viñeta o anillo, texto principal. Un fondo sin movimiento no se admite.
- Rueda de palabras («slot»): cinta vertical de `div` de altura fija dentro de una ventana con `overflow: hidden`; se desplaza en saltos de `-altura × n`. Repite la primera palabra al final.
- Contadores: `tl.to(objeto, {v: valor, onUpdate})` con el texto inicial del HTML igual a `0`; centrar en una caja fija porque Anton no es tabular.
- Cuando se anima texto con `scale` grande, el cuadro 0 debe seguir siendo legible: la primera línea parte de `scale` 1,1 y `opacity` 1; las demás pueden entrar desde `opacity: 0`.

## Vocabulario de movimiento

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
- El cambio de color de una barra (acento 1 a acento 2) dura 0,12 s, sin curva (`none`).

## Transiciones

- Entrada de escena: la primera línea ya está colocada en `t = 0` (con `scale` 1,1 y `opacity` 1); el resto golpea en los primeros 0,8 s. No hay fundido a negro.
- Entre escenas se corta. Para suavizar el corte, termina con un empujón: `scale 1 → 1.08` en 0,12 s del bloque o un destello blanco `opacity 0.22 → 0` en 0,25 s.
- Salida opcional (últimos 0,25 s): el bloque sale hacia arriba, `y -120`, `power2.in`; no obligatoria si la siguiente escena arranca ya compuesta.
- Cambio de palabra dentro de la escena: rueda de palabras o barra que barre (`scaleX` 1 → 0 con `transform-origin: 100% 50%`) y la nueva entra desde la izquierda.

## Ritmo

- Escena típica: 2,5–5 s. Cambio visual perceptible cada 0,4–0,8 s; nunca más de 1,0 s sin que algo golpee, gire o cambie de color.
- Una línea nueva por cada idea o palabra clave dicha: ancla con `VM.cue("palabra")` restando 0,05 s para que el golpe caiga con la voz.
- Los golpes más fuertes (cifra, palabra final) van en el último tercio de la frase hablada; la primera línea va ya en `t = 0`.
- En listas, intervalos de 0,35 s entre ítems; antes de la palabra final se frena (0,5 s de pausa) para que se note.
- Tras el último golpe quedan 0,4–1,2 s de deriva y respiración, sin congelar el cuadro.

## Composición en formato vertical

- Todo centrado en el lienzo (x = 540): cajas de texto `left: 190px; width: 700px; text-align: center` (x 190–890, dentro de la zona segura x 60–890, y 290–1440). Fondos y adornos centrados en 540 y pueden ocupar todo el ancho.
- Bloque principal entre y 320 y 1190 (tres líneas de 262 px, o cifra de 520 px + barra + frase). La franja de subtítulos (`posicion_y` 1320 ± 110, es decir y 1210–1430) queda libre.
- Etiqueta o entradilla arriba (y 320–400), cifra o palabra gigante en el tercio superior-medio (y 400–900), frase de remate debajo (y 1040–1190).
- El texto principal ocupa 70–95 % del ancho útil (700 px). Si no llena el ancho, sube el tamaño antes de añadir adornos; 20 px mínimo entre bloques.
- Los fondos (filas contorneadas, anillos, barras diagonales) cubren el lienzo y salen de la zona segura; el texto no.
- Marca con `data-importante` cada línea, cifra y barra de progreso.

## Estilo de subtítulos

Letra gruesa blanca con contorno negro y palabra activa en el acento 1 de la paleta: `#FFE600` en Impacto, `#FF3D5A` en Pop y `#00E5FF` en Frío (cambia `color_resaltado`). Se queman en `posicion_y` 1320, bajo el bloque principal.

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
- Una sola palabra o barra en acento por escena; el resto en el color de texto.
- Mover siempre el fondo (filas, anillo, barras) para que `t = 0` y el final tengan vida.
- Anclar cada golpe a la voz con `VM.cue()`; terminar el contador antes de que acabe la cifra hablada.
- Usar fuentes pesadas en mayúsculas; reservar Poppins para etiquetas y píldoras.

Evitar:
- Párrafos, más de 5 palabras visibles, o texto por debajo de 54 px.
- Mezclar más de tres colores o dos familias grandes en la misma escena.
- Sombras blandas, brillos o degradados multicolor (efecto «presentación de oficina»).
- Todo rebotando a la vez: si cada palabra usa `elastic`, ninguna destaca.
- Primer cuadro con todo en `opacity: 0`; texto o barras en la franja de subtítulos.
- Encadenar `.to()` tras otro tween en `VM.tl` esperando que arranque a continuación: añade al final de la línea de tiempo; fija siempre la posición.

## Componentes de escena

- `componentes/gancho.html`: gancho de tres líneas que golpean sobre fondo de texto contorneado, la última sobre barra de acento (paleta Impacto). Para abrir un video con una frase de impacto.
- `componentes/dato.html`: cifra gigante con contador, barra de 100 marcas y frase enmascarada (paleta Pop). Para un porcentaje o dato clave.
- `componentes/cierre.html`: frase con rueda de palabras («Menos [ruido] más tú») y píldora de llamada a la acción (paleta Frío). Para el remate y el pedido de seguimiento.

Cambia textos en el HTML, colores en `:root` y `VALOR` o `PALABRAS` en el script; copia el archivo a `videos/<slug>/escenas/`, descomenta `tiempos.js` y ancla con `VM.cue()`.
