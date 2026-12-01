---
name: estilo-isometrico
description: Estilo base isométrico para VideoMaker. Objetos y gráficos en proyección isométrica de 30° construidos con cubos y prismas de tres caras (clara arriba, media a la izquierda, oscura a la derecha), plataformas de baldosas, barras 3D y piezas que caen o encajan con rebote. Úsalo para explicar sistemas, capas, procesos, construcción, tecnología, finanzas o datos con un aspecto de diorama limpio y moderno.
tipo: base
alias: [isometrica, isometric, iso, 3d-isometrico, diorama, cubos]
---

# Estilo Isométrico

Todo se ve como un pequeño diorama visto desde arriba en diagonal: cubos, losas y barras con tres tonos de un mismo color (cara superior clara, izquierda media, derecha oscura), sobre plataformas de baldosas y fondos planos. No hay perspectiva ni degradados dentro de los objetos; la profundidad sale solo de la proyección y de los tres tonos. Ideal para procesos, capas, gráficos de barras, bloques que se ensamblan y metáforas de «construir».

## Paleta de colores

Una paleta por video; cada objeto usa un color en tres tonos {arriba, izquierda, derecha}.

| Variante | Fondo | Texto | Plataforma (arriba / izq. / der.) | Objetos (arriba, izquierda, derecha) |
|---|---|---|---|---|
| Tecnológico (por defecto) | `#0E1633` | blanco `#FFFFFF`, cian `#5CF0FF` | `#1B2658`, `#121B42`, `#0B1230` (baldosas `#1F2B63` / `#18224F`, líneas `#2D3A7C`) | cian `#5CF0FF`, `#2BB8D6`, `#1B8BA8`; violeta `#B79CFF`, `#8466E6`, `#5B43B5`; coral `#FF9A8A`, `#F0645A`, `#BB4545`; amarillo `#FFE27A`, `#F2B93B`, `#C48A1E` |
| Pastel | `#F6EFE3` | tinta `#2F2A4A`, gris `#8A83A8` | `#EFE6D3`, `#D9CCB4`, `#C4B596` | melocotón `#FFC9B0`, `#F4A58A`, `#D9856B`; menta `#BDEBD8`, `#8DD3B7`, `#66B195`; lavanda `#D9CCFF`, `#B5A2F0`, `#9482D1`; amarillo `#FFE08A`, `#F5BE4F`, `#D79A2B` |
| Atardecer | `#2A1B3D` (centro `#3E2760`) | blanco, oro `#FFC857` | `#46306F`, `#2F1F4D`, `#22153B` | naranja `#FFB36B`, `#F58A3D`, `#C9622A`; rosa `#FF8FB1`, `#E85D8A`, `#B03F68`; lila `#C8B6FF`, `#9C84F0`, `#6F58C4`; oro `#FFE08A`, `#FFC857`, `#D99A2B` |

- Regla de tonos: para un objeto nuevo, la cara superior es ~20 % más clara que el color base, la izquierda es el color base y la derecha ~25 % más oscura (misma tonalidad). Nunca cambiar de matiz entre caras.
- Roles: fondo plano (o radial suave del centro al borde solo en Atardecer); plataforma en tonos del fondo ligeramente más claros; un color principal por objeto protagonista y 1–2 de apoyo; el color de énfasis (oro o amarillo) para la pieza clave.
- Máximo 4 colores de objeto por escena. Sin degradados dentro de caras, sin sombras difusas ni transparencias salvo en ondas y destellos.
- Contraste texto/fondo ≥ 7:1 (blanco sobre fondo oscuro; tinta `#2F2A4A` sobre crema).

## Tipografía

- Fuente titulares: `Righteous`
- Fuente texto: `Poppins`
- Fuente apoyo: `Space Mono`

- Titulares: Righteous 400, MAYÚSCULAS, 116–150 px, interlineado 0,98; ≤ 9 letras a 150 px (9 letras ≈ 690 px) y ≤ 11 a 116 px. Segunda línea en el color de acento.
- Cifras sobre barras: Righteous 62–66 px, color tinta/blanco, centradas sobre la cima de cada barra, a 44 px sobre el vértice superior.
- Etiquetas de categoría: Space Mono 700, 50 px (T1, T2…, ENE, FEB…), situadas delante de la base del objeto.
- Subtítulos: Poppins 600, 54–58 px, color gris suave (`#8A83A8` en Pastel).
- Nada por debajo de 48 px. El texto va siempre plano (sin inclinar a 30°), delante de los objetos.

## Técnica gráfica

- Todo en SVG creado por script (`document.createElementNS`), a pantalla completa `<svg width="1080" height="1920" viewBox="0 0 1080 1920">`, con grupos para capas: fondo, plataforma, piezas, flotantes, destellos.
- Proyección: `iso(x, y, z) = [OX + (x − y)·0.866·U, OY + (x + y)·0.5·U − z·U]`. x avanza hacia abajo-derecha, y hacia abajo-izquierda, z hacia arriba. U (píxeles por unidad) 90–130. Define `OX`, `OY` para colocar el objeto: `OX = 540` si el objeto es simétrico (para barras u objetos asimétricos, calcula OX para que el rango horizontal real quede centrado en 540); calcula el rango horizontal con las esquinas extremas.
- Cubo/prisma `cubo(x, y, z, w, d, h, color)`: tres polígonos: arriba (`(x,y,z+h) (x+w,y,z+h) (x+w,y+d,z+h) (x,y+d,z+h)`), izquierda (`(x,y+d,z) (x+w,y+d,z) (x+w,y+d,z+h) (x,y+d,z+h)`) y derecha (`(x+w,y,z) (x+w,y+d,z) (x+w,y+d,z+h) (x+w,y,z+h)`). `stroke` del mismo color que el relleno y 1,5 px para evitar costuras; en objetos de colores iguales adyacentes (cubo 2×2×2) usa contorno `rgba(fondo, .45)` de 2 px para que se lean las piezas.
- Orden de pintado (algoritmo del pintor): ordena por `x + y + z` ascendente (atrás a adelante) y, a igualdad, por z.
- Plataforma: prisma bajo z = 0 (`z −0.3…0`, tres tonos) y baldosas (polígonos planos en z = 0) alternando dos tonos con línea de 2 px en un tono más claro.
- Gráfico de barras: cada barra es un `cubo` con `w = d = 0.9`, separadas 1,6 unidades en x; las cifras y el marcador se recolocan cada cuadro con `iso(x + w/2, y + w/2, h)`.
- Dibujos dinámicos: el estado (alturas, separación) lo anima GSAP sobre un objeto JS (`tl.to(obj, {h: …})`) y `VM.onFrame` reescribe `points` o `transform` de los polígonos en cada cuadro; solo funciones de `t`.
- Traslaciones de piezas: `translate(dx dy)` en pantalla con `dx = (ex − ey)·0.866·U`, `dy = (ex + ey)·0.5·U − ez·U` para desplazar un cubo `(ex, ey, ez)` unidades. Con GSAP sobre `<g>` usa `x`/`y` (traslación) y `svgOrigin` para escalas.
- Ondas y destellos: rombos de la plataforma (cuatro esquinas proyectadas) escalados alrededor del centro `iso(cx, cy, 0)`; chispas de cuatro puntas con una `path` de curvas `Q`, escaladas y rotadas en `onFrame`.
- Cubos flotantes pequeños (decoración): el mismo `cubo` con `U` de 30–44 y centro de pantalla propio.

## Vocabulario de movimiento

| Movimiento | Valores |
|---|---|
| Caída de pieza | `y −380 → 0`, 0,4 s, `power2.in` (cae acelerando), con `opacity 0 → 1` en 0,08 s; rebote al aterrizar: `y −14` en 0,07 s `power2.out` y vuelta 0,2 s `bounce.out` |
| Cascada | 0,075–0,09 s entre piezas, de atrás hacia delante y de abajo hacia arriba |
| Encaje de piezas | separación `e 0.7 → 0` en 0,55 s, `back.out(2.2)` |
| Pulso «respiración» | `e 0 → 0.22` en 0,25 s `sine.out` y vuelta 0,3 s `bounce.out`, cada 1,0 s |
| Crecimiento de barra | altura `0 → valor` en 0,75 s, `back.out(1.3)`, 0,3 s entre barras; cifra con la misma curva |
| Onda de plataforma | rombo `scale 0.55 → 2.05` y `opacity 0.85 → 0` en 1,5 s lineales, 3 anillos desfasados 0,5 s |
| Ola de capa | cada capa `y −12` en 0,3 s `sine.out` y vuelta 0,3 s `sine.in`, cada 1,2 s, con 0,25 s de retraso entre capas |
| Flotar | `y ±34` durante `VM.duracion`, `sine.inOut` |
| Destello | `scale = sin²(π · fase)` con fase de 1,4 s y 4 chispas desfasadas, giro de 90° por ciclo |
| Titular | `y −40…−50 → 0`, 0,45 s, `back.out(2)`, segunda línea 0,18 s después |

- El movimiento de los objetos es vertical o a lo largo de los ejes isométricos (x, y, z); evita rotaciones libres de los objetos en pantalla.
- Lo que cae usa `power2.in` y aterriza con `bounce.out`; lo que se ensambla usa `back.out`; todo lo continuo usa `sine.inOut` o `none`.
- Un solo evento principal a la vez (caída, crecimiento o encaje); la plataforma y los flotantes siempre se mueven suave.

## Transiciones

- Entrada: la plataforma y una pieza (o los objetos a medio encajar) ya están en `t = 0`; el resto de piezas cae o crece en los primeros 0,8–1,5 s. Títulos con `back.out` en 0,45 s.
- Entre escenas: corte. Mantén la plataforma en la misma posición (`OX`, `OY`) en escenas consecutivas para que parezca una sola maqueta.
- Cambio dentro de una escena: los objetos viejos bajan `y +200` con `power2.in` en 0,25 s (o se hunden bajo la plataforma recortando con `clipPath`) y los nuevos caen desde arriba con rebote.
- Salida opcional (últimos 0,3 s): las piezas se separan (`e → 1.2`) y el conjunto sube `y −100` con `power2.in`.

## Ritmo

- Escena de 3–5 s. Evento nuevo cada 0,3–0,5 s en la construcción (una pieza cada 0,075–0,3 s) y cada 0,6–1,0 s después (pulso, ola, onda).
- Una pieza o barra por cada idea o cifra dicha: fija su inicio con `VM.cue("palabra")` menos 0,05 s; con listas, de 0,3 a 0,4 s entre barras.
- La pieza clave (cima, barra mayor, cubo dorado) aparece la última y con un destello o marcador; pausa de 0,3 s antes.
- Ningún tramo estático de más de 1 s: tras la construcción siguen la onda, los destellos, la respiración y los flotantes hasta el último cuadro.

## Composición en formato vertical

- Todo centrado en el lienzo (x = 540): el diorama (`OX = 540` si es simétrico), los cubos flotantes y las chispas se centran en 540 y pueden ocupar todo el ancho; el texto va en cajas `left: 190px; width: 700px; text-align: center` (x 190–890, dentro de la zona segura x 60–890, y 290–1440).
- Esquema típico: título en y 314–600 (dos líneas de 112–140 px (700 px de ancho máximo: «CONSTRUYE» cabe a 112 px)) y diorama en y 640–1190. Alto de un diorama 3×3 con U = 92: ≈ 540 px; cubo 2×2×2 con U = 130: ≈ 520 px; barras con U = 120: ≈ 560 px.
- Gráfico de barras: título 100 px en y 312, subtítulo en y 440, diorama desde y 560 hasta ≈ 1150; la losa puede bajar hasta y 1250 (decorativa).
- Franja de subtítulos (`posicion_y` 1320 ± 110): sin texto ni objetos importantes; plataformas, ondas y sombras sí pueden entrar.
- El diorama ocupa 60–85 % del ancho del lienzo (1080 px) y puede llegar a los bordes: amplía `U` antes de añadir objetos. Cubos flotantes y rombos de fondo en los márgenes, no sobre el texto.
- `data-importante` en los titulares; en el SVG, los textos de cifras ya cuentan como texto visible.

## Estilo de subtítulos

Letra gruesa blanca con contorno oscuro de la paleta (azul noche en Tecnológico, `#2F2A4A` en Pastel) y palabra activa en el amarillo/oro del estilo.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Righteous",
    "tamano": 80,
    "color": "#FFFFFF",
    "color_resaltado": "#FFC857",
    "contorno": "#0E1633",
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

- Música (`musica.animo`): `calma` a 76–84 bpm para explicaciones y capas; `energica` a 112–124 bpm para ganchos de «construir»; `epica` a 96 bpm para cierres con logro; `lofi` a 76 bpm para temas de productividad. Volumen -20 dB.
- Caída de cada pieza: `pop` (-8 dB) en el aterrizaje, solo en las piezas más visibles (no en cada cubo de una cascada); la pieza final con `impacto` (-10 dB).
- Encaje del cubo o cierre de ensamblaje: `click` (-8 dB) en el golpe de encaje y `exito` (-8 dB) en el pulso final.
- Crecimiento de barras: `swish` (-12 dB) al iniciar cada barra y `ding` (-8 dB) cuando llega la barra mayor.
- Título que entra: `whoosh` (-9 dB) al inicio de la escena; ondas de plataforma: `burbuja` (-14 dB) opcional; destellos: `campanilla` (-10 dB).
- Eventos ancla en `palabra:<texto>`; un efecto por idea clave.

## Qué hacer y qué evitar

Hacer:
- Mantener un solo ángulo isométrico (30°) y la misma `U` para todos los objetos de una plataforma.
- Tres tonos por objeto, siempre con arriba claro, izquierda media, derecha oscura.
- Ordenar por `x + y + z` al pintar y agrupar capas en `<g>` para animarlas.
- Anclar caídas y crecimientos a la voz con `VM.cue()`; terminar con la pieza clave en oro/amarillo.
- Mantener la plataforma como suelo común y reaprovecharla de una escena a otra.

Evitar:
- Perspectiva real, degradados dentro de caras, sombras difusas y reflejos.
- Rotar objetos libremente o mezclar vistas (frontal + isométrica) en la misma escena.
- Texto inclinado a 30° o sobre las caras de los objetos (ilegible); más de 6 palabras por pantalla.
- Más de 14–16 cubos animados por escena y más de 4 colores de objeto.
- Costuras entre polígonos (usa `stroke` igual al relleno) y piezas pintadas en el orden equivocado.
- Dejar que objetos o textos importantes entren en la franja de subtítulos o salgan de la zona segura.
- Encadenar `.to()` en `VM.tl` sin posición: se añade al final de la línea de tiempo.

## Componentes de escena

- `componentes/gancho.html`: título «CONSTRUYE / TU BASE» y pirámide de 14 cubos que cae en cascada sobre una plataforma de baldosas, con cubos flotantes y ola de respiración (paleta Tecnológico). Para abrir un video.
- `componentes/desarrollo.html`: gráfico de barras 3D sobre una losa, con cifras que siguen la cima, rebote de crecimiento y marcador sobre la barra mayor (paleta Pastel). Para datos, comparaciones o progreso.
- `componentes/cierre.html`: ocho cubos que encajan en un cubo 2×2×2 con rebote, ondas de rombos en la plataforma y destellos (paleta Atardecer). Para el remate o la conclusión.

Cambia textos en el HTML, colores en las constantes de color y `:root`, `DATOS`/`PIEZAS`/`COLORES` en el script; copia el archivo a `videos/<slug>/escenas/`, descomenta `tiempos.js` y ancla las caídas con `VM.cue()`.
