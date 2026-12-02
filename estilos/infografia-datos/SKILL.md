---
name: estilo-infografia-datos
description: Estilo de infografía de datos para videos verticales; técnica de cifras gigantes, contadores que suben, barras, anillos de progreso y comparaciones antes/después que se construyen en pantalla sobre un fondo limpio con rejilla y algo de profundidad y luz. Úsalo para estadísticas, comparativas, rankings, resultados, finanzas, ciencia y noticias basadas en números.
tipo: base
alias: [infografia, infografias, datos, data-viz, graficos, estadisticas, dashboard]
---

# Estilo Infografía de datos

Un dato por pantalla, gigante y limpio: cifras que cuentan hasta su valor, barras que crecen, anillos que se llenan y columnas que se comparan, sobre un fondo con rejilla de puntos y una luz suave que le da profundidad. Cada número y cada longitud es una función del tiempo, así que el movimiento siempre coincide con el valor mostrado. Funciona con cualquier tema que se pueda demostrar con números. Colores y fuentes los decide cada proyecto.

## Técnica gráfica

Todo es HTML + SVG y cada valor animado se calcula en `VM.onFrame(t)` con funciones puras:

```js
const E = (n) => gsap.parseEase(n), clamp = (x) => Math.min(1, Math.max(0, x));
const prog = (t, t0, d, ease = "power3.out") => E(ease)(clamp((t - t0) / d));   // 0→1 con curva
valor = DATO * prog(t, t0, dur);  texto.textContent = fmt(valor, dec);          // contador
```

- **Contador**: `textContent` = `fmt(valor * prog(...), decimales)` con coma decimal (`.replace(".", ",")`); termina 0,3 s antes de que acabe la voz de la cifra.
- **Anillo de progreso**: `<circle pathLength="100" stroke-dasharray="v 100" transform="rotate(-90 cx cy)" stroke-linecap="round">` con `stroke` en degradado `linearGradient` (`gradientUnits="userSpaceOnUse"`); sobre el anillo, un punto luminoso en `(cx + r·cos θ, cy + r·sin θ)` y 72 marcas de reloj cuyo tono depende del valor.
- **Barras**: `width = ANCHO * valor/MAXIMO * prog` sobre una pista redondeada (`border-radius: 28px`, altura 56 px); el máximo se destaca con el acento y una etiqueta «MÁXIMO». Columnas verticales con `height` y `border-radius: 24px 24px 0 0`; el valor viaja pegado a la punta (`top = base − alto − 82`).
- **Líneas y flechas**: `path pathLength="1"` con `stroke-dasharray="1 2"`; el desplazamiento se fija en `VM.onFrame` con `setAttribute("stroke-dashoffset", 1 − prog)` (si lo animas con GSAP usa `attr: {"stroke-dashoffset"}`, no el estilo CSS).
- **Rejilla**: patrón SVG de puntos (54 px, claro al 10 % de opacidad) que deriva a 54 px por escena con `ease: "none"`; guías discontinuas al 25/50/75/100 % de la pista.
- **Brillo**: un degradado de 120 px que recorre la barra o columna ya completa (`translateX` función de `t`) mantiene la vida hasta el final.

**Profundidad y luz** (para evitar el fondo plano y genérico):
- Fondo en capas: base uniforme + resplandor radial amplio detrás del dato principal (centro del lienzo, 60–80 % del ancho, opacidad 0,25–0,4) + viñeta suave en los bordes; la rejilla de puntos se desvanece hacia los bordes con una máscara radial, de modo que parezca un plano que se aleja.
- Paneles y pistas con relieve: borde interior de 2 px más claro en el canto superior (luz desde arriba), sombra exterior suave hacia abajo (`0 24px 60px`, opacidad 0,35) y una pista ligeramente hundida (sombra interior de 6 px).
- Barras, columnas y anillos con volumen: degradado de 2 tonos de la misma tonalidad (más claro arriba), línea de brillo fina de 3 px en el borde superior y reflejo sutil (franja de 20 % de alto al 15 % de opacidad). El dato protagonista emite un halo (`box-shadow` o `drop-shadow` de 40–60 px) que ilumina ligeramente la pista cercana.
- Cifras héroe con una sombra suave a 2 niveles (contacto de 4 px y difusa de 40 px) para despegarlas del fondo.

**Tratamiento del color (sin valores)**: un solo acento por pantalla (el dato protagonista); un color neutro para el resto de las series; la serie positiva y la negativa se distinguen por tono, no solo por posición; nunca más de 4 colores de datos; degradados solo dentro de barras y anillos y en el fondo. Contraste del texto ≥ 7:1.

Costos: sin filtros pesados; las sombras de brillo (40–60 px) solo en 1–2 elementos. Más de 6 filas o 80 marcas de reloj es el límite práctico por escena.

## Luz y sombra

- Fuente de luz única, arriba y ligeramente al centro: los cantos superiores de paneles, pistas y barras reciben el brillo; las sombras caen hacia abajo (desplazamiento vertical, sin desplazamiento lateral, ya que la luz es cenital).
- Sombras proyectadas suaves bajo paneles y columnas (blur 40–60 px, opacidad 0,3–0,4); sombra de contacto más corta y densa (blur 8 px, opacidad 0,5) donde la barra o columna toca su base.
- El dato protagonista es una luz secundaria: su halo es el único resplandor de la escena y nunca compite con otro.
- Profundidad por capas: lo lejano (rejilla, resplandor de fondo) más tenue y desenfocado; lo cercano (cifra, etiquetas) más nítido y contrastado.

## Tipografía

- Familia: titulares y cifras héroe en sans de peso extra (black/heavy) con tracking ajustado (`letter-spacing: −4…−6px` en cifras grandes); texto en sans geométrica de peso 600; datos en monoespaciada o con `font-variant-numeric: tabular-nums`. Fuentes elegidas por proyecto entre las de `assets/fonts/fuentes.css`.
- Tamaños: cifra héroe 200–220 px (unidad al 45–50 %), titular de gráfico 76–104 px, etiqueta de fila 50 px, valores de barra 58–64 px (ancho fijo para que no baile al contar), etiquetas de eje 48 px, frases de apoyo 54–56 px. Nunca menos de 48 px.
- Todo contador usa fuente monoespaciada o `tabular-nums`; la cifra héroe se centra en un contenedor de ancho fijo.
- Jerarquía: cifra > titular > etiqueta > nota. Etiquetas en mayúsculas con tracking (46 px y 5 px de separación para 18 letras).

## Vocabulario de movimiento

- Cifra héroe: entra con `from {scale: .92, opacity: .7}` 0,45 s `back.out(2)`; cuenta con `power3.out` (cifras grandes, 1,2–1,7 s) o `power2.out` (porcentajes de variación, 1,1 s); golpe al llegar al valor: `scale 1 → 1.07` 0,12 s + `elastic.out(1, .4)` 0,35 s.
- Barras: crecen 1,0 s `power3.out`, escalonadas cada 0,3 s (de arriba abajo o en el orden en que la voz las nombra); la etiqueta de la fila entra 0,1 s antes (`x: -40`, 0,35 s `power3.out`).
- Etiqueta del máximo: `back.out(3)` de `scale 0,6` y cabeceo `y ±6` (0,6 s, `sine.inOut`).
- Columnas de comparación: la primera ya asoma al 45 % en `t = 0`; la segunda crece 1,0 s desde 0,5 s; la flecha se dibuja 0,55 s después de que sube la segunda.
- Variación porcentual: cuenta 1,1 s y golpea (`scale 1,08`, `elastic`).
- Vida continua: punto orbital, destello recorriendo las marcas, brillo por las barras, rejilla a la deriva, halo de la columna ganadora que respira (`opacity` ±0,1, 1,6 s `sine.inOut`).
- Todo movimiento termina en el valor exacto; sin rebotes en barras o anillos (solo la cifra y las etiquetas).

## Transiciones

- Entrada: el título entra desde arriba 30 px (0,4 s); la estructura (pistas, rejilla, base) ya está en `t = 0`, los datos llenan desde ahí.
- Entre datos de una misma escena: las barras viejas se encogen a 0 en 0,3 s (`power2.in`) y entran las nuevas; la rejilla no se mueve.
- Salida: no hay; el último cuadro conserva el dato completo con brillo en movimiento.
- Cambio de escena: corte directo; o un barrido de panel (0,3 s `power3.inOut`) al cambiar de tipo de gráfico.

## Ritmo

Escena de 3–5 s: título (0 s) → primer dato (0,1–0,3 s) → siguientes datos cada 0,3–0,5 s → destaque del máximo/variación (1,5–2,2 s) → brillo hasta el final. Un solo mensaje por pantalla; 1 evento visible cada 0,5–1 s. Ancla el arranque de cada contador y barra a `VM.cue("palabra")` (la palabra de la cifra o de la categoría, 0,1 s antes). Los contadores no deben ir más rápido que la voz: cuenta en 1,0–1,7 s y deja leer el valor final ≥ 0,8 s. Si la escena es corta y no caben las dos cosas, manda la lectura: acorta la cuenta (hasta 0,6 s) antes que recortar el tiempo en que el valor final queda quieto.

## Composición en formato vertical

Todo centrado en el lienzo (x = 540). Zona segura: x 190–890, y 290–1440; subtítulos en y = 1300 (franja libre 1190–1410): el gráfico debe terminar en y ≈ 1180.
- Texto: cajas `left: 190px; width: 700px; text-align: center` (x 190–890).
- Título/etiqueta: y 318–540, centrado en x = 540 (barras y cifra héroe; el título de barras a 92 px).
- Cifra héroe: anillo centrado en (540, 715) con r = 240 y marcas hasta r ≈ 308; frase de apoyo debajo en y ≈ 1050–1190 (2 líneas, caja de 700 px).
- Barras horizontales: pista de 700 px de ancho (x 190–890), filas de 140 px (y 640, 780, 920, 1060), etiqueta arriba a la izquierda y valor a la derecha en la misma línea; chip de «máximo» entre ambos.
- Columnas de comparación: base en y = 1090, dos columnas de 270 px de ancho en x 200 y 610 (separación 140 px, conjunto centrado en 540), altura máx. 380; nombres bajo la base (y 1106); líneas de guía y base de x 170 a 910 (arte).
- Variación en grande: y 390–580 sobre las columnas (180 px de letra).
- Los valores y etiquetas llevan `data-importante`; el texto no pasa de x = 890 (la columna de botones de la derecha tapa desde x ≈ 890).

## Estilo de subtítulos

Sans de peso extra en minúsculas (para que no compitan con las cifras en mayúsculas), contorno oscuro y palabra activa en el acento del proyecto. El proyecto ajusta fuente y colores a su paleta y tipografía.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Poppins ExtraBold",
    "tamano": 80,
    "color": "#F5F8FF",
    "color_resaltado": "#FFB627",
    "contorno": "#0E1A33",
    "grosor_contorno": 8,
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

- Música: `energica` a 112–122 bpm para estadísticas y noticias; `calma` a 84–92 bpm para ciencia o finanzas serias; `lofi` a 88–96 bpm para tendencias; volumen −21 a −19 dB.
- Efectos: `tic` (−14 dB) por ítem de ranking o cada barra que arranca; `pop` (−10 dB) al aparecer la cifra héroe o la etiqueta del máximo; `riser` (−12 dB, 1,5 s) durante un contador largo; `ding` (−10 dB) o `exito` (−10 dB) al llegar al valor final o a la variación; `whoosh` (−10 dB) solo en el barrido de panel; `error` (−10 dB) para un dato negativo. Un efecto por evento, ≤ 1 cada 0,6 s.

## Qué hacer y qué evitar

Hacer:
- Un dato protagonista por pantalla, cifra ≥ 200 px, unidad al 45 %.
- Calcular valores, longitudes y textos como función de `t`; mismo `prog` para barra y contador.
- Ordenar de mayor a menor o en el orden de la voz; destacar el máximo con el acento.
- Dar profundidad al fondo y a los gráficos (resplandor detrás del dato, relieve en paneles, volumen en barras) sin recargar.
- Dejar el primer cuadro con estructura (pista, base, ejes, título) y parte del dato.
- Mantener el gráfico por encima de y = 1180 y los textos ≥ 48 px.

Evitar:
- Más de 6 filas, ejes con muchas marcas, leyendas pequeñas, 3D real, sombras pesadas y degradados llamativos.
- Contadores con fuentes proporcionales (los dígitos bailan) o que cuentan más rápido de lo que se lee.
- Rebotes o `elastic` en barras y anillos (alteran la lectura de la longitud).
- Inventar cifras sin dato de origen: el valor mostrado debe ser el del guion, y la fuente se cita en la narración o en el pie.
- Reproducir marcas, logotipos o paneles de herramientas reales.
- El aspecto genérico de plantilla (fondo plano liso, tipografía por defecto, paneles sin relieve): cada proyecto elige su paleta y su letra.

## Componentes de escena

Los componentes muestran la técnica; sus colores, fuentes y textos son de ejemplo y el proyecto los reemplaza por los suyos. Se copian a `videos/<slug>/escenas/` y se adaptan; las rutas relativas ya sirven allí. Edita los objetos `DATO`, `FILAS` o `ANTES`/`DESPUES` y los colores de `:root`; en escenas reales sustituye los tiempos fijos por `VM.cue`.

- `componentes/gancho-contador.html`: cifra gigante con anillo de progreso, marcas de reloj y punto orbital; frase de apoyo debajo.
- `componentes/desarrollo-barras.html`: gráfico de 4 barras horizontales con valores que cuentan, guías discontinuas y etiqueta de máximo.
- `componentes/cierre-comparacion.html`: dos columnas antes/después con flecha dibujada y la variación porcentual calculada en grande.

Defectos conocidos (no copiar): el fondo y la tipografía de los componentes son los típicos de plantilla y casi no tienen profundidad ni luz; al adaptarlos, añade las capas de «Profundidad y luz» y elige paleta y letra propias.
