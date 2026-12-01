---
name: estilo-pixel-art
description: Estilo base de pixel art para VideoMaker. Gráficos de baja resolución ampliados con píxeles nítidos, paletas limitadas de 8 a 16 colores, sprites en cuadrícula, fuentes de 8 bits y movimiento a saltos discretos (pocos cuadros por segundo). Úsalo para videojuegos, tecnología retro, progreso y logros, listas con estadísticas, o cualquier tema que gane con un aire arcade.
tipo: base
alias: [pixelart, pixel, 8-bit, 8bit, retro, arcade, videojuego, 8-bits]
---

# Estilo Pixel art

Todo el dibujo sale de una cuadrícula pequeña de píxeles visibles: un canvas de 180×320 ampliado ×6 (cada píxel mide 6×6 px en el cuadro final), paleta corta, bordes duros sin suavizado y movimiento por pasos, como un juego de 8 bits. Los textos usan fuentes de píxel con tamaños múltiplos de 8. Funciona para gamificar progreso, estadísticas, logros, tecnología retro y ganchos con «NIVEL 1».

## Paleta de colores

Una paleta por video, de 8–16 colores. Nunca degradados continuos: los cielos se hacen con bandas de color con borde punteado (1 fila alterna).

| Variante | Fondos | Texto y UI | Acentos | Siluetas y contornos |
|---|---|---|---|---|
| Noche arcade (por defecto) | `#0B0B24`, `#14143A`, `#22225A`, `#35357F`, `#4B4B9C` | blanco `#FFFFFF`, cian `#3DE0FF` | amarillo `#FFD93D`, magenta `#FF4FA3`, verde `#4DFF88`, naranja `#FF9A3D` | tinta `#0B0B24`, montañas `#2A2A70` y `#1A1A4E`, suelo `#7A4A2B` / `#5A3418` |
| Verde monocromo | `#8BAC0F` | tinta `#0F380F` | claro `#9BBC0F`, oscuro `#306230` | `#0F380F` |
| Atardecer 8 bits | `#2B0F54`, `#5A1470`, `#AB1F65`, `#FF4F69`, `#FF8142`, `#FFB347` | blanco `#FFFFFF`, cian `#49E7EC` | amarillo `#FFDA45`, `#FFF08A` | edificios `#1A0A33`, `#26104A` |

- Roles: fondo en bandas; objetos del mundo (sprites) con 3–4 tonos cada uno (luz, color base, sombra, contorno); texto principal en amarillo o blanco con sombra dura (`text-shadow: 6px 6px 0` en color de contorno); un acento (magenta, cian) por escena.
- En Verde monocromo solo existen 4 tonos: todo el contraste se obtiene con el tono más oscuro sobre el más claro.
- Contraste: texto sobre fondo ≥ 7:1. Sin transparencias parciales en el dibujo (los píxeles son opacos); solo se atenúa el texto parpadeante.
- Prohibido: degradados, `blur`, sombras suaves, anti-aliasing en sprites, más de 16 colores en total.

## Tipografía

- Fuente titulares: `Press Start 2P`
- Fuente texto: `Silkscreen`
- Fuente apoyo: `VT323`

- Press Start 2P (cada letra mide 8×8 en su cuadrícula): usa tamaños múltiplos de 8 (48, 64, 72, 80, 96, 120) para bordes nítidos. Ancho de línea ≈ nº de letras × tamaño: 7 letras a 96 px = 672 px; para no pasar de 700 px, calcula antes de elegir tamaño (8 letras → 80 px como máximo; 10 letras → 64 px). Titular 96–120 px, subtítulos 54–72 px, etiquetas y valores 48 px, texto de parpadeo 36–54 px. Nunca menos de 36 px.
- Silkscreen 400/700: frases cortas en minúscula o MAYÚSCULA a 64–80 px cuando se necesita más legibilidad que en Press Start 2P (permite frases de 3–5 palabras).
- VT323 (monoespaciada tipo terminal): 96–140 px para consolas, código y cifras; legible incluso a tamaño grande.
- Mayúsculas casi siempre; evita acentos sobre la «I» en Press Start 2P (la tilde se confunde con un punto: ENERGÍA se lee «ENERGiA»); elige palabras sin tilde en I o usa Silkscreen.
- Sombra de texto: dura, sin desenfoque, desplazada 6 px y, si se quiere profundidad, una segunda de 12 px en tinta. Máximo 2 colores por texto.

## Técnica gráfica

- Canvas de baja resolución: `<canvas id="px" width="180" height="320">` con CSS `width: 1080px; height: 1920px; image-rendering: pixelated;` y `g.imageSmoothingEnabled = false`. Un píxel de canvas = 6 px de pantalla. Todo se dibuja con `fillRect(Math.round(x), Math.round(y), w, h)` con coordenadas enteras.
- Sprites como cuadrículas de texto: filas de caracteres con una letra por color (`k` contorno, `b` base, `d` sombra, `w` brillo, `y` detalle, `.` transparente) y una función `sprite(filas, x, y, escala)`. Tamaño de personaje 12×12 a escala 4 (= 288 px de pantalla); iconos de 5×5 a 9×9 a escala 2–3.
- Animación de sprites con 2–4 fotogramas alternados con `Math.floor(t * 8) % n` (tiempo discreto de 8 pasos por segundo). Monedas: 4 fotogramas (ancho completo, estrecho, línea, estrecho).
- Fondo: cielo en bandas (rect por franja + fila punteada en el borde), estrellas con `VM.aleatorio(semilla)` fijadas al inicio y titileo `((f >> 1) + i) % 4 !== 0`, montañas con una función de altura entera por columna (`floor(base + a·sin(x·0.06 + k) + b·sin(x·0.17 + 2k))`), ciudades con edificios de semilla y ventanas encendidas por `(wx·7 + wy·3 + f >> 2) % 5 < 2`, suelo de ladrillos (filas de 12×8 con corte desfasado).
- Desplazamiento (parallax): offsets enteros `Math.floor(t * velocidad_en_px_por_s)`: montañas lejanas 10, cercanas 22, suelo 36.
- Sol/luna: disco por ecuación `x² + y² ≤ r²` y franjas retro que lo recortan; cráteres como discos más pequeños.
- Interfaz de juego en DOM: paneles con `border: 12px solid` en color oscuro y `box-shadow: 12px 12px 0` (sombra dura), barras de 10 bloques (`flex` con bloques de color lleno/vacío), textos escritos por letra con `slice`.
- Todo en `VM.onFrame(t)` es función pura de `t`; cambios de DOM solo si cambió el valor (conmutar clases, no reconstruir).

## Vocabulario de movimiento

El movimiento NO es continuo: avanza a saltos. Con GSAP usa `steps(n)`; en `onFrame` cuantiza `t`.

| Movimiento | Valores |
|---|---|
| Caída de título | `y -180 → 0`, 0,4–0,5 s, `steps(5–6)` |
| Entrada lateral | `x ±700 → 0`, 0,45–0,5 s, `steps(8)` |
| Parpadeo de «PRESIONA START» | `opacity` 1 ↔ 0,15, conmutado con `Math.floor(t * 2.5) % 2` |
| Pulso de título | `scale 1 → 1.06`, 0,5 s, `steps(1)` con `yoyo` (salta, no se desliza) |
| Caminar | 2 fotogramas alternados cada 0,125 s y rebote de 1 px; avance horizontal en saltos de 3 px: `Math.floor(t · 55 / 3) · 3` |
| Barra que se llena | un bloque por 0,11 s (9 bloques/s), tras 0,25 s de espera; el último bloque parpadea 2 veces por segundo |
| Texto «máquina de escribir» | `slice(0, floor(dt · 22) + 1)` |
| Contador | pasos de 10–50 unidades (`floor(...) · 50`), nunca todos los enteros |
| Estrella o ítem que se enciende | destello blanco 2 pasos (0,25 s) a escala +1 y luego color final |
| Sol que sube | 1 píxel de canvas por paso (24 px/s) hasta 24 px y luego «respira» 1 px cada 0,5 s |
| Parallax | desplazamiento entero por segundo (10, 22, 36 px) |
| Confeti | caída con posición entera `floor(y0 + v·t) % 340`, v 14–36 px/s |

- Nada se suaviza: no usar `power*`, `back` ni `elastic` salvo en sombras de texto estáticas. Las curvas son `steps(n)` o lineales con cuantización.
- Frecuencia de actualización percibida de 8–12 cuadros por segundo para sprites y 24–30 para desplazamientos.
- Un solo foco con movimiento grande a la vez; fondo y monedas siempre animados.

## Transiciones

- Entrada: el fondo, el suelo y los sprites ya están en `t = 0`; los textos caen o entran por pasos durante los primeros 0,5 s. Primer cuadro: título visible, el resto entrando.
- Entre escenas: corte duro. Opcional «persiana» de píxeles: bloques de 12 px del color de acento que cubren la pantalla fila a fila en 0,4 s con `steps(8)`, sobre los últimos 0,4 s.
- Cambio de contenido dentro de la escena: parpadeo de 2 pasos (blanco 0,125 s y luego el nuevo estado) o recorte horizontal con `clip-path: inset(0 100% 0 0)` a `inset(0)` en `steps(8)`.
- Salida: el elemento desaparece por pasos (`opacity` en `steps(3)` o desplazamiento `steps(5)` fuera de pantalla), nunca con fundido suave.

## Ritmo

- Escena de 3–5 s. Cambio visual cada 0,25–0,5 s (la cadencia de 8 pasos/s lo garantiza): sprites, estrellas, ventanas, monedas.
- Una información nueva por cada 0,4–0,7 s hablados: una barra, un ítem o una estrella por idea; usa `VM.cue("palabra")` para fijar el inicio de cada barra o ítem (restando 0,05 s) en vez de tiempos fijos.
- Escalonar las apariciones 0,35–0,45 s entre ítems (barras: 0,35 s, 0,75 s, 1,15 s; estrellas: 0,3 s, 0,75 s, 1,2 s).
- Pausa de 0,3 s antes del remate (la tercera estrella, el contador final) y destello en el instante exacto.
- Mantén algo en movimiento hasta el último cuadro: parpadeo de «START», ventanas, monedas o parallax.

## Composición en formato vertical

- Todo centrado en el lienzo (x = 540, canvas x = 90 de 180): el héroe, el sol, las estrellas y el panel se centran en 540 y el arte puede usar todo el ancho; el texto va en cajas `left: 190px; width: 700px; text-align: center` (x 190–890, dentro de la zona segura x 60–890, y 290–1440).
- Esquema A (gancho): título en y 346–450, subtítulo en y 540, parpadeo en y 668; héroe de 288 px apoyado en el suelo (y 1160); suelo y montañas decorativas hasta el borde inferior.
- Esquema B (datos): encabezado y 322, panel de 700 px de ancho (x 190–890) con borde de 12 px entre y 430 y 1056 (tres filas de etiqueta + barra de 140 px, separación 200 px), marcador en y 1096.
- Esquema C (cierre): título y 322–470, estrellas en y 722–860 (3 estrellas de 81 px a 117 px de separación), contador y 930, parpadeo y 1040, sol y ciudad en la mitad inferior (decorativo).
- El contenido importante termina en y ≈ 1190; la franja de subtítulos (`posicion_y` 1320 ± 110) queda libre de texto; sí admite suelo, ciudad, sol y confeti.
- Alinea todo a la cuadrícula de 6 px (posiciones y tamaños múltiplos de 6 cuando sea posible).
- `data-importante` en titulares, paneles, marcadores y textos parpadeantes.

## Estilo de subtítulos

Fuente de píxeles legible, blanca con contorno grueso oscuro y palabra activa en amarillo; 3 palabras como máximo para que no desborden (la fuente es ancha). Con Verde monocromo usa `#0F380F` como contorno y `#306230` en la palabra activa.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Silkscreen",
    "tamano": 76,
    "color": "#FFFFFF",
    "color_resaltado": "#FFD93D",
    "contorno": "#0B0B24",
    "grosor_contorno": 8,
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

- Música (`musica.animo`): `energica` a 124–140 bpm para arcade, ganchos y logros (sonido de arpegio rápido); `misteriosa` a 84 bpm para tecnología o exploración; `lofi` a 76 bpm para un tono relajado de «juego de mesa». Volumen -20 dB.
- Cada paso discreto con un sonido corto: `tic` (-12 dB) en cada bloque de barra que se llena (cada 0,11 s) o letra escrita; `click` (-10 dB) en aparición de panel o fila.
- Moneda, estrella, ítem: `pop` (-6 dB) o `ding` (-8 dB) en el instante del destello; remate de nivel completado: `exito` (-8 dB) y `campanilla` (-10 dB).
- Texto que cae o entra: `swish` (-10 dB); golpe de título: `impacto` (-10 dB).
- Fallos o alertas: `error` (-8 dB); glitches de pantalla o cambios de modo: `glitch` (-10 dB); teclado/escritura: `teclado` (-10 dB).
- Un sonido por evento, siempre en el paso que lo muestra (`palabra:<texto>` o el segundo exacto del cuadro).

## Qué hacer y qué evitar

Hacer:
- Mantener una cuadrícula única de píxeles (180×320 ×6) en toda la escena; fuentes en múltiplos de 8.
- Limitar el color; usar bandas y punteado en lugar de degradados.
- Animar a pasos discretos: `steps()` en GSAP y `Math.floor(t * 8)` en el canvas.
- Dibujar sprites desde cadenas de texto para poder reutilizarlos y recolorearlos cambiando la paleta.
- Mantener parpadeos lentos (≈ 2,5 por segundo) y destellos de 2 pasos.

Evitar:
- Suavizado: `imageSmoothingEnabled = true`, `blur`, `drop-shadow`, `border-radius` redondeado en elementos del mundo, rotaciones de ángulos no múltiplos de 90° en sprites.
- Mezclar tamaños de píxel (un sprite a escala 3 con otro a escala 5 en la misma capa de fondo).
- Escalas fraccionarias en textos o sprites que «rompan» la cuadrícula.
- Texto en Press Start 2P de más de 10 letras a más de 80 px, o con tilde sobre la «I».
- Curvas suaves (`power2`, `elastic`) en el movimiento de elementos del juego.
- Usar personajes, sprites o músicas de juegos existentes: todo sprite se dibuja desde cero.
- Parpadeos más rápidos de 3 Hz (riesgo de molestia visual).

## Componentes de escena

- `componentes/gancho.html`: «NIVEL 1 / ¿LISTO? / PRESIONA START» sobre cielo nocturno con luna, montañas en parallax, suelo que corre, monedas giratorias y robot que camina a saltos (paleta Noche arcade). Para abrir un video.
- `componentes/desarrollo.html`: panel de estadísticas con tres barras de 10 bloques que se llenan una a una, etiquetas que se escriben y marcador de puntos (paleta Verde monocromo). Para datos, listas o progreso.
- `componentes/cierre.html`: «NIVEL COMPLETADO» con tres estrellas que se encienden, contador de XP, sol rayado y ciudad con ventanas parpadeantes (paleta Atardecer 8 bits). Para el remate y la llamada a la acción.

Cambia textos en el HTML, `ETIQUETAS`/`VALORES`/`INICIO` o `ESTRELLAS_T` en el script y colores en `:root` y en `P`/`BANDAS`; copia el archivo a `videos/<slug>/escenas/`, descomenta `tiempos.js` y ancla los inicios con `VM.cue()`.
