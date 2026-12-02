---
name: estilo-isometrico
description: Estilo base isométrico para VideoMaker. Técnica de objetos y gráficos en proyección isométrica de 30° construidos con cubos y prismas de tres caras (clara arriba, media a la izquierda, oscura a la derecha), plataformas de baldosas, barras 3D y piezas que caen o encajan con rebote y sombra de contacto. Úsalo para explicar sistemas, capas, procesos, construcción, tecnología, finanzas o datos con aspecto de diorama limpio y moderno.
tipo: base
alias: [isometrica, isometric, iso, 3d-isometrico, diorama, cubos]
---

# Estilo Isométrico

Todo se ve como un pequeño diorama visto desde arriba en diagonal: cubos, losas y barras con tres tonos de un mismo color (cara superior clara, izquierda media, derecha oscura), sobre plataformas de baldosas y fondos planos. No hay perspectiva ni degradados dentro de los objetos; la profundidad sale solo de la proyección y de los tres tonos. Ideal para procesos, capas, gráficos de barras, bloques que se ensamblan y metáforas de «construir». Colores y fuentes los decide cada proyecto.

## Técnica gráfica

- Todo en SVG creado por script (`document.createElementNS`), a pantalla completa `<svg width="1080" height="1920" viewBox="0 0 1080 1920">`, con grupos para capas: fondo, plataforma, sombras, piezas, flotantes, destellos.
- Proyección: `iso(x, y, z) = [OX + (x − y)·0.866·U, OY + (x + y)·0.5·U − z·U]`. x avanza hacia abajo-derecha, y hacia abajo-izquierda, z hacia arriba. U (píxeles por unidad) 90–130. Define `OX`, `OY` para colocar el objeto: `OX = 540` si el objeto es simétrico (para barras u objetos asimétricos, calcula OX para que el rango horizontal real quede centrado en 540); calcula el rango horizontal con las esquinas extremas.
- Cubo/prisma `cubo(x, y, z, w, d, h, color)`: tres polígonos: arriba (`(x,y,z+h) (x+w,y,z+h) (x+w,y+d,z+h) (x,y+d,z+h)`), izquierda (`(x,y+d,z) (x+w,y+d,z) (x+w,y+d,z+h) (x,y+d,z+h)`) y derecha (`(x+w,y,z) (x+w,y+d,z) (x+w,y+d,z+h) (x+w,y,z+h)`). `stroke` del mismo color que el relleno y 1,5 px para evitar costuras; en objetos de colores iguales adyacentes (cubo 2×2×2) usa un contorno del color del fondo al 45 % de opacidad y 2 px para que se lean las piezas.
- Orden de pintado (algoritmo del pintor): ordena por `x + y + z` ascendente (atrás a adelante) y, a igualdad, por z.
- Plataforma: prisma bajo z = 0 (`z −0.3…0`, tres tonos) y baldosas (polígonos planos en z = 0) alternando dos tonos con línea de 2 px en un tono algo más claro.
- Gráfico de barras: cada barra es un `cubo` con `w = d = 0.9`, separadas 1,6 unidades en x; las cifras y el marcador se recolocan cada cuadro con `iso(x + w/2, y + w/2, h)`.
- Dibujos dinámicos: el estado (alturas, separación) lo anima GSAP sobre un objeto JS (`tl.to(obj, {h: …})`) y `VM.onFrame` reescribe `points` o `transform` de los polígonos en cada cuadro; solo funciones de `t`.
- Traslaciones de piezas: `translate(dx dy)` en pantalla con `dx = (ex − ey)·0.866·U`, `dy = (ex + ey)·0.5·U − ez·U` para desplazar un cubo `(ex, ey, ez)` unidades. Con GSAP sobre `<g>` usa `x`/`y` (traslación) y `svgOrigin` para escalas.
- Destellos: chispas de cuatro puntas con una `path` de curvas `Q`, escaladas y rotadas en `onFrame`; solo como adorno de cierre, nunca alrededor de un bloque que aterriza.
- Cubos flotantes pequeños (decoración): el mismo `cubo` con `U` de 30–44 y centro de pantalla propio; cada uno proyecta su sombra o se apoya en algo (ver la regla de no dejar elementos sueltos).

**Tratamiento del color (sin valores)**: una paleta por video; cada objeto usa un color en tres tonos {arriba, izquierda, derecha}.
- Regla de tonos: para un objeto nuevo, la cara superior es ~20 % más clara que el color base, la izquierda es el color base y la derecha ~25 % más oscura (misma tonalidad). Nunca cambiar de matiz entre caras.
- Roles: fondo plano; plataforma en tonos del fondo ligeramente más claros; un color principal por objeto protagonista y 1–2 de apoyo; un color de énfasis para la pieza clave.
- Máximo 4 colores de objeto por escena. Sin degradados dentro de caras ni transparencias salvo en sombras y destellos.
- Contraste texto/fondo ≥ 7:1.

**Elementos conectados**: todo elemento está apoyado sobre la plataforma, sobre otra pieza o unido a algo con una conexión visible (soporte, línea, pilar). Nada flota suelto: lo que parece flotar lleva una sombra de contacto/proyectada en la plataforma debajo y un soporte o conector que lo une al conjunto.

## Luz y sombra

- Luz única fija, arriba a la izquierda y por delante: define los tres tonos (arriba claro, izquierda medio, derecha oscuro) y la dirección de todas las sombras.
- Todas las sombras proyectadas caen hacia el mismo lado, atrás-derecha en pantalla, y coinciden con el sombreado de las caras: la cara derecha oscura y la sombra del suelo hablan de la misma luz.
- Sombra proyectada: el rombo/polígono de la silueta de la pieza sobre la plataforma, en un tono más oscuro de la plataforma al 35–45 % de opacidad, borde nítido; su longitud crece con la altura de la pieza (≈ 0,5 U por unidad de altura).
- Sombra de contacto: bajo cada pieza apoyada, un rombo estrecho del tamaño de su base en el tono más oscuro de la plataforma al 55 % de opacidad. Aparece en el instante del asentamiento (no antes) y se mantiene.
- Sin brillos, reflejos ni degradados dentro de las caras; el volumen sale solo de los tres tonos y de las sombras.

## Tipografía

- Familia: sans geométrica o redondeada, gruesa, para titulares (MAYÚSCULAS, 116–150 px, interlineado 0,98; ≤ 9 letras a 150 px ≈ 690 px y ≤ 11 a 116 px); segunda línea en el color de énfasis. Texto de apoyo en sans de peso 600 (54–58 px); etiquetas y cifras en monoespaciada o en la misma familia gruesa. Se eligen por proyecto entre las de `assets/fonts/fuentes.css`.
- Cifras sobre barras: 62–66 px, centradas sobre la cima de cada barra, a 44 px sobre el vértice superior.
- Etiquetas de categoría: 50 px, peso 700, situadas delante de la base del objeto y unidas a él por su posición (apoyadas en la plataforma, no sueltas).
- Nada por debajo de 48 px. El texto va siempre plano (sin inclinar a 30°), delante de los objetos y sobre una placa o la plataforma, no suelto en el vacío.

## Vocabulario de movimiento

| Movimiento | Valores |
|---|---|
| Caída de pieza | `y −380 → 0`, 0,4 s, `power2.in` (cae acelerando), con `opacity 0 → 1` en 0,08 s |
| Asentamiento al aterrizar | resorte corto: `y −14` en 0,07 s `power2.out` y vuelta 0,2 s `bounce.out`; la sombra de contacto aparece en el primer cuadro del aterrizaje (`opacity 0 → 0,55`, 0,12 s) |
| Cascada | 0,075–0,09 s entre piezas, de atrás hacia delante y de abajo hacia arriba |
| Encaje de piezas | separación `e 0.7 → 0` en 0,55 s, `back.out(2.2)` |
| Pulso «respiración» | `e 0 → 0.22` en 0,25 s `sine.out` y vuelta 0,3 s `bounce.out`, cada 1,0 s |
| Crecimiento de barra | altura `0 → valor` en 0,75 s, `back.out(1.3)`, 0,3 s entre barras; cifra con la misma curva |
| Ola de capa | cada capa `y −12` en 0,3 s `sine.out` y vuelta 0,3 s `sine.in`, cada 1,2 s, con 0,25 s de retraso entre capas |
| Flotar | `y ±34` durante `VM.duracion`, solo en piezas decorativas con soporte o sombra proyectada que se ajusta a la altura |
| Destello de cierre | `scale = sin²(π · fase)` con fase de 1,4 s y 4 chispas desfasadas, giro de 90° por ciclo; solo en el remate |
| Titular | `y −40…−50 → 0`, 0,45 s, `back.out(2)`, segunda línea 0,18 s después |

- Al aterrizar un bloque no se emite onda, anillo ni destello: solo asentamiento con resorte y aparición de la sombra de contacto.
- El movimiento de los objetos es vertical o a lo largo de los ejes isométricos (x, y, z); evita rotaciones libres de los objetos en pantalla.
- Lo que cae usa `power2.in` y aterriza con resorte; lo que se ensambla usa `back.out`; todo lo continuo usa `sine.inOut` o `none`.
- Un solo evento principal a la vez (caída, crecimiento o encaje); la plataforma y los elementos decorativos siempre se mueven suave.
- Orden de construcción con sentido: lo que sostiene aparece antes que lo sostenido (plataforma, base, capas superiores).

## Transiciones

- Entrada: la plataforma y una pieza (o los objetos a medio encajar) ya están en `t = 0`; el resto de piezas cae o crece en los primeros 0,8–1,5 s. Títulos con `back.out` en 0,45 s.
- Entre escenas: corte. Mantén la plataforma en la misma posición (`OX`, `OY`) en escenas consecutivas para que parezca una sola maqueta.
- Cambio dentro de una escena: los objetos viejos bajan `y +200` con `power2.in` en 0,25 s (o se hunden bajo la plataforma recortando con `clipPath`) y los nuevos caen desde arriba con asentamiento.
- Salida opcional (últimos 0,3 s): las piezas se separan (`e → 1.2`) y el conjunto sube `y −100` con `power2.in`.

## Ritmo

- Escena de 3–5 s. Evento nuevo cada 0,3–0,5 s en la construcción (una pieza cada 0,075–0,3 s) y cada 0,6–1,0 s después (pulso, ola, flotación).
- Una pieza o barra por cada idea o cifra dicha: fija su inicio con `VM.cue("palabra")` menos 0,05 s; con listas, de 0,3 a 0,4 s entre barras.
- La pieza clave (cima, barra mayor, cubo de énfasis) aparece la última y con un marcador; pausa de 0,3 s antes.
- Ningún tramo estático de más de 1 s: tras la construcción siguen la ola, los destellos de cierre, la respiración y la flotación decorativa hasta el último cuadro.

## Composición en formato vertical

- Todo centrado en el lienzo (x = 540): el diorama (`OX = 540` si es simétrico) y los elementos decorativos se centran en 540 y pueden ocupar todo el ancho; el texto va en cajas `left: 190px; width: 700px; text-align: center` (x 190–890, dentro de la zona segura y 290–1440).
- Esquema típico: título en y 314–600 (dos líneas de 112–140 px; 700 px de ancho máximo) y diorama en y 640–1190. Alto de un diorama 3×3 con U = 92: ≈ 540 px; cubo 2×2×2 con U = 130: ≈ 520 px; barras con U = 120: ≈ 560 px.
- Gráfico de barras: título 100 px en y 312, subtítulo en y 440, diorama desde y 560 hasta ≈ 1150; la losa puede bajar hasta y 1250 (decorativa).
- Franja de subtítulos (`posicion_y` 1320 ± 110): sin texto ni objetos importantes; plataformas y sombras sí pueden entrar.
- El diorama ocupa 60–85 % del ancho del lienzo (1080 px) y puede llegar a los bordes: amplía `U` antes de añadir objetos. Los elementos decorativos van en los márgenes, apoyados o con su soporte, no sobre el texto.
- `data-importante` en los titulares; en el SVG, los textos de cifras ya cuentan como texto visible.

## Estilo de subtítulos

Letra gruesa con contorno oscuro y palabra activa en el color de énfasis. El proyecto ajusta fuente y colores a su paleta y tipografía.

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
- Título que entra: `whoosh` (-9 dB) al inicio de la escena; destellos de cierre: `campanilla` (-10 dB).
- Eventos ancla en `palabra:<texto>`; un efecto por idea clave.

## Qué hacer y qué evitar

Hacer:
- Mantener un solo ángulo isométrico (30°) y la misma `U` para todos los objetos de una plataforma.
- Tres tonos por objeto, siempre con arriba claro, izquierda media, derecha oscura, y sombras coherentes con esa luz.
- Ordenar por `x + y + z` al pintar y agrupar capas en `<g>` para animarlas.
- Apoyar o conectar cada elemento a la plataforma o a otra pieza; sombra de contacto en cada apoyo.
- Anclar caídas y crecimientos a la voz con `VM.cue()`; terminar con la pieza clave en el color de énfasis.
- Mantener la plataforma como suelo común y reaprovecharla de una escena a otra.

Evitar:
- Ondas expansivas, anillos o destellos alrededor de un bloque que aterriza.
- Elementos sueltos: cubos, rombos, etiquetas o chispas sin apoyo, soporte o sombra que los ancle.
- Perspectiva real, degradados dentro de caras, sombras difusas y reflejos.
- Rotar objetos libremente o mezclar vistas (frontal + isométrica) en la misma escena.
- Texto inclinado a 30° o sobre las caras de los objetos (ilegible); más de 6 palabras por pantalla.
- Más de 14–16 cubos animados por escena y más de 4 colores de objeto.
- Costuras entre polígonos (usa `stroke` igual al relleno) y piezas pintadas en el orden equivocado.
- Dejar que objetos o textos importantes entren en la franja de subtítulos o salgan de la zona segura.
- Encadenar `.to()` en `VM.tl` sin posición: se añade al final de la línea de tiempo.

## Componentes de escena

Los componentes muestran la técnica; sus colores, fuentes y textos son de ejemplo y el proyecto los reemplaza por los suyos. Se copian a `videos/<slug>/escenas/` y se adaptan; las rutas relativas ya sirven allí.

- `componentes/gancho.html`: título de dos líneas y pirámide de 14 cubos que cae en cascada sobre una plataforma de baldosas, con cubos flotantes y ola de respiración. Para abrir un video.
- `componentes/desarrollo.html`: gráfico de barras 3D sobre una losa, con cifras que siguen la cima, rebote de crecimiento y marcador sobre la barra mayor. Para datos, comparaciones o progreso.
- `componentes/cierre.html`: ocho cubos que encajan en un cubo 2×2×2 con rebote, ondas de rombos en la plataforma y destellos. Para el remate o la conclusión.

Defectos conocidos (no copiar): el componente `cierre.html` aún genera ondas expansivas de rombos alrededor de los bloques que se agregan; reemplázalas por asentamiento con resorte y sombra de contacto. Los cubos flotantes de los componentes quedan sueltos: aplica la regla de elementos conectados. Las fuentes de los componentes son de ejemplo y se cambian por proyecto.

Cambia textos en el HTML, colores en las constantes de color y `:root`, `DATOS`/`PIEZAS`/`COLORES` en el script; copia el archivo a `videos/<slug>/escenas/`, descomenta `tiempos.js` y ancla las caídas con `VM.cue()`.
