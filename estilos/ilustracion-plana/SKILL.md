---
name: estilo-ilustracion-plana
description: Estilo base de ilustración plana vectorial para VideoMaker. Formas geométricas de color sólido sin contornos ni degradados (círculos, rectángulos redondeados, triángulos), sombras planas desplazadas, iconos simples y movimiento con rebote amable. Úsalo para explicar procesos, ideas, listas de pasos, productos o temas cotidianos con tono cercano y colorido.
tipo: base
alias: [flat, flat-design, flat-illustration, vectorial, ilustracion-vectorial, diseno-plano]
---

# Estilo Ilustración plana

Dibujos hechos con formas de color sólido, sin degradados, sin texturas y casi sin contornos. Cada objeto se reduce a 3–6 formas; la sombra es un bloque plano de un tono más oscuro desplazado. El tono es amable, claro y colorido. Funciona para explicar ideas, pasos, procesos y temas generales con tarjetas, iconos y escenas sencillas (cohete, sol, nubes, colinas).

## Paleta de colores

Una paleta por video; cada escena usa fondo + tinta + 3 colores de acento como máximo.

| Variante | Fondo | Tinta (texto/contornos) | Acentos | Sombra / apoyo |
|---|---|---|---|---|
| Cálida (por defecto) | `#FFF1DC` | `#1F2041` | coral `#FF5D5D`, turquesa `#1FB5A8`, sol `#FFC23C`, lila `#9B8CE6` | sombra `#F0D9B5`, lila claro `#E7DFFB`, blanco `#FFFFFF` |
| Menta | `#E4F6EF` | `#1D2B3A` | verde `#2BB38A`, coral `#FF6F59`, sol `#FFC83D`, azul `#4D8DF7` | sombra `#BFE3D6`, gris texto `#4C5E70`, blanco `#FFFFFF` |
| Noche | `#1B1B3A` (disco `#2A2A5C`) | `#FFFFFF` | menta `#5CE1B9`, rosa `#FF7BAC`, sol `#FFD25C`, lila `#8E7DFF` | colinas `#2F2F6B`, `#3B3B80`, `#4A4A99` |

- Roles: fondo plano; un disco o forma grande de color más claro/oscuro detrás del protagonista (sol, luna, círculo de fondo); protagonista en 2–3 acentos; detalles (ventanas, brillos) en blanco o tinta.
- Sombra: la misma forma en un tono más oscuro (sin desenfoque), desplazada `14px 14px 0` o como media cara más oscura; nunca `blur`.
- Contraste: texto tinta sobre fondo claro o blanco sobre `#1B1B3A` ≥ 12:1; texto sobre acento solo en blanco o tinta (≥ 4,5:1; no blanco sobre sol o amarillo).
- Prohibido: degradados, texturas de ruido, sombras difusas, más de 5 colores a la vez, contornos delgados (si hay línea, 8–14 px, redondeada, solo para detalles como un check o una lupa).

## Tipografía

- Fuente titulares: `Lilita One`
- Fuente texto: `Poppins`
- Fuente apoyo: `Righteous`

- Titulares: Lilita One 400, MAYÚSCULAS en escenas de gancho y cierre (170–240 px), mayúsculas/minúsculas en títulos de tarjeta (80–100 px). Interlineado 0,95–1,0. Colorea la palabra clave en coral (o rosa en Noche).
- Texto: Poppins 600–700, 50–62 px (nunca menos de 48 px), en el color de tinta o gris azulado `#4C5E70`. Una línea por tarjeta.
- Cifras o números de paso: Lilita One 54 px dentro de un círculo de color de 84 px, o 150–220 px si son el dato principal.
- Righteous solo para etiquetas cortas (un par de palabras) cuando se necesite un tono más técnico.
- Una frase de título ≤ 4 palabras por línea, ≤ 2 líneas. Subrayado ondulado (trazo de 12 px, extremos redondeados) como único adorno de texto.

## Técnica gráfica

- Todo se dibuja con SVG en línea (`<svg width="1080" height="1920" viewBox="0 0 1080 1920">` a pantalla completa para escenas; SVG de 168×168 para iconos de tarjeta). Los colores se referencian con `var(--coral)` en `fill`, de modo que cambiar `:root` repinta todo.
- Construcción de un objeto: forma base + media cara en tono oscuro (recortada con una `path` que cubre solo la mitad) + 1–3 detalles (ventana, banda, brillo de arco blanco). Ejemplo: cohete = cuerpo de `path` curva, cono coral, aletas triangulares, ventana de dos círculos concéntricos, tobera rectangular, llama con dos `path` (coral y sol).
- Tarjetas: `div` con `border-radius: 40px`, fondo blanco y `box-shadow: 14px 14px 0 <sombra>` (sombra plana). Icono SVG a la izquierda (círculo de color + glifo blanco de trazo 12–16 px), título y subtítulo a la derecha, insignia numerada en la esquina.
- Fondos: color plano + un disco enorme (r 360–440) del color de acento o de un tono algo distinto, más formas decorativas pequeñas (círculos, cuadrados con `rx`, triángulos, cruces de trazo 10 px) repartidas fuera del texto.
- Nubes: rectángulo redondeado (`rx` = mitad de la altura) + 2 círculos encima. Colinas: `path` con curvas `C`/`S` que bajan a `V1960 H0Z` (más abajo del lienzo, para poder moverlas).
- Dibujo de trazos: `pathLength="1"`, `stroke-dasharray="1"` y animar `strokeDashoffset` de 1 a 0 (el check, subrayados, conectores).
- Origen de transformaciones en SVG: usa `svgOrigin: "cx cy"` en GSAP (no el atributo `transform-origin`, que descoloca grupos al escalar o girar).
- Confeti o partículas: elementos SVG creados por script con `VM.aleatorio(semilla)`; su posición se calcula en `VM.onFrame(t)` como función de `t` (`(y0 + v·t) % alto`), nunca acumulando.

## Vocabulario de movimiento

| Movimiento | Valores |
|---|---|
| Entrada de título | `y 40–70 → 0`, `scale 0.85–0.92 → 1`, 0,5 s, `back.out(2.2)`; segunda línea 0,3 s después |
| Entrada de tarjeta | `x 700 → 0`, `rotation 4 → 0`, 0,55 s, `back.out(1.4)`; 0,16 s entre tarjetas |
| Insignia o ícono protagonista | `scale 0.55–0.8 → 1`, 0,7 s, `elastic.out(1,0.5)` |
| Caída con squash | `y -60 → 0`, `scaleY 1.2 → 1`, `scaleX 0.9 → 1`, 0,55 s, `bounce.out` |
| Despegue o ascenso | `y 420 → 0`, 0,9 s, `back.out(1.3)` |
| Flotar | `y ±14–40` o `rotation ±4–6°`, mitad de `VM.duracion` por sentido, `sine.inOut` con `yoyo` |
| Llama o parpadeo | `scaleY 1.25 / scaleX 0.9`, 0,12 s, `none`, `yoyo` |
| Dibujo de trazo | `strokeDashoffset 1 → 0`, 0,4–0,5 s, `power2.out` |
| Resalte por turnos | tarjeta `scale 1.03`, 0,15 s `power2.out` y vuelta 0,25 s, ciclo de 0,9 s con 0,3 s de desfase entre tarjetas |
| Deriva de fondo | nubes a `x` lineal (`none`) con velocidades distintas (parallax), formas sueltas `sine.inOut` ±40 px |

- Siempre con rebote amable: `back.out` y `bounce.out` para lo que llega; `power2.in` para lo que sale. El resto, lento y suave.
- Squash and stretch en objetos que caen o saltan (volumen casi constante).
- Todo lo importante se mueve 0,3–0,6 s; los fondos, toda la escena.

## Transiciones

- Entrada: el fondo, el disco y el protagonista ya están en `t = 0` (protagonista parcialmente fuera de lugar o escalado a 0,8–0,9); los textos y tarjetas entran en los primeros 0,6 s. Sin fundidos.
- Entre escenas: corte. Para dar continuidad, repite el disco de fondo o la forma de color en la misma posición en la escena siguiente.
- Cambio de elemento dentro de la escena: el viejo sale con `scale 1 → 0`, `power2.in`, 0,2 s; el nuevo entra con `back.out(2)` 0,35 s.
- Barrido opcional de cierre: un rectángulo del color de acento cruza la pantalla en `x -1200 → 1200`, 0,45 s, `power2.inOut`, en los últimos 0,45 s.

## Ritmo

- Escena de 3–5 s: título en 0–0,5 s, protagonista o tarjetas entre 0,1 y 0,8 s, resalte o acción secundaria cada 0,6–0,9 s, deriva continua el resto.
- Un elemento nuevo por idea dicha: usa `VM.cue("palabra")` para tarjetas, números de paso o el momento del check, con 0,05 s de adelanto.
- Mínimo un cambio perceptible cada 1,0 s (resalte, parpadeo de llama, confeti, rotación de engranaje); nunca más de 1,5 s estático.
- Pausa de 0,4 s antes del elemento final (check, «¡Listo!») para que respire.
- Listas: 3 elementos por escena; más de 4 se dividen en escenas.

## Composición en formato vertical

- Todo centrado en el lienzo (x = 540): el protagonista, los discos y las tarjetas se centran en 540 y pueden usar todo el ancho; el texto va en cajas `left: 190px; width: 700px; text-align: center` (dentro de la zona segura x 60–890, y 290–1440).
- Esquema A (gancho): título arriba (y 318–680, dos líneas de 176 px), protagonista centrado debajo (y 740–1230) sobre un disco grande (centro y ≈ 990).
- Esquema B (pasos): cabecera (y 306–410), tres tarjetas de 224 px de alto con 32 px de separación (y 440–1176).
- Esquema C (cierre): insignia grande arriba (centro y ≈ 600, r 215), título (y 880–1120), frase de remate (y 1128–1190).
- Los elementos importantes terminan en y ≈ 1190; la franja de subtítulos (`posicion_y` 1320 ± 110) queda libre. Colinas, confeti, nubes y formas decorativas sí pueden invadirla, salir de la zona segura y ocupar todo el ancho.
- Equilibrio: un elemento grande + 2–4 formas pequeñas repartidas; formas decorativas en los márgenes y no encima del texto.
- Marca con `data-importante` títulos, tarjetas e insignias.

## Estilo de subtítulos

Letra gruesa redondeada blanca con contorno oscuro de la paleta (tinta) y palabra activa en el amarillo sol. Sobre fondos claros funciona igual por el contorno; en Noche usa contorno `#0F0F26`.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Poppins ExtraBold",
    "tamano": 82,
    "color": "#FFFFFF",
    "color_resaltado": "#FFC23C",
    "contorno": "#1F2041",
    "grosor_contorno": 8,
    "posicion_y": 1320,
    "mayusculas": false,
    "max_palabras": 3
  }
}
```

## Uso del sonido

> Todos los efectos se generan con Stable Audio 3 (`prompt` + `duracion` en cada sfx; instructivo del
> usuario). Los nombres de efectos de esta sección describen el tipo de sonido a pedir en el `prompt`,
> no archivos del set procedural, que ya no se usa.

- Música (`musica.animo`): `calma` a 72–84 bpm para explicaciones y pasos; `energica` a 108–116 bpm para ganchos animados; `lofi` a 76 bpm para temas cotidianos. Volumen -20 dB.
- Entrada de título o protagonista: `swish` (-10 dB) al inicio; `whoosh` (-9 dB) en el despegue o en objetos que cruzan.
- Aparición de tarjeta, número o icono: `pop` (-7 dB) en `palabra:<texto>`, uno por tarjeta.
- Dibujo del check o logro: `exito` (-8 dB) o `ding` (-8 dB) en el instante en que se completa el trazo; `campanilla` (-9 dB) para el remate «¡Listo!».
- Caída con rebote: `caida` (-10 dB) al comenzar o `impacto` (-12 dB) al aterrizar; burbujas y nubes: `burbuja` (-12 dB).
- Un efecto por evento y solo en eventos clave; con la voz a -16 LUFS, entre -7 y -12 dB.

## Qué hacer y qué evitar

Hacer:
- Formas simples de color sólido y una sombra plana de un tono más oscuro.
- Mantener el mismo vocabulario geométrico en todas las escenas (círculos, rectángulos redondeados, triángulos).
- Fondo claro con un disco de color grande; protagonista centrado y legible en una mirada.
- Animar lo que ya está dibujado con rebote amable y mantener algo en movimiento hasta el final.
- Reutilizar la paleta con variables CSS (`var(--coral)`) para que un cambio en `:root` repinte todo.

Evitar:
- Degradados, sombras difusas, brillos, texturas y contornos finos (estilo «pegatina» o realista).
- Dibujar personas o personajes detallados; si hace falta una figura, usar formas básicas sin rasgos de marcas ni personajes existentes.
- Más de 5 colores o más de 6 elementos detallados por escena.
- Texto largo dentro de tarjetas (máximo 20 caracteres de subtítulo, 12 de título).
- Movimientos lineales y mecánicos en objetos amables; rebote exagerado en todos a la vez.
- Usar `transform-origin` como atributo en `<g>` de SVG con GSAP (usa `svgOrigin`).
- Encadenar `.to()` en `VM.tl` sin posición: se añaden al final de la línea de tiempo.

## Componentes de escena

- `componentes/gancho.html`: título de dos líneas con subrayado ondulado y cohete que despega sobre un sol grande con nubes en parallax (paleta Cálida). Para abrir un video.
- `componentes/desarrollo.html`: tres tarjetas de pasos con iconos vectoriales (lupa, engranaje, check) que entran en cascada y se resaltan por turnos (paleta Menta). Para listas y procesos.
- `componentes/cierre.html`: insignia con check que se dibuja, «¡Listo!», confeti plano que cae y colinas en capas (paleta Noche). Para el cierre o la llamada a la acción.

Cambia textos en el HTML y colores en `:root`; copia el archivo a `videos/<slug>/escenas/`, descomenta `tiempos.js` y ancla las entradas con `VM.cue()`.
