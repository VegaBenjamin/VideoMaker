---
name: estilo-infografia-datos
description: "Infografía de datos 2D: un dato por pantalla, cifras gigantes que cuentan, barras, anillos y columnas que se construyen sobre un fondo limpio con rejilla, relieve y luz suave. Sirve para estadísticas, comparativas, rankings, resultados, finanzas, ciencia y noticias basadas en números."
tipo: base
alias: [infografia, infografias, datos, data-viz, graficos, estadisticas, dashboard]
---

# Estilo Infografía de datos

## Objetivo visual

Un dato por pantalla, gigante y limpio: cifras que cuentan hasta su valor, barras que crecen, anillos que se llenan y columnas que se comparan, sobre un fondo con rejilla de puntos y una luz suave que le da profundidad. Debe sentirse claro, preciso y con oficio, no como una plantilla genérica: el movimiento siempre coincide con el valor mostrado y el ojo va directo al dato protagonista. Se distingue de `grafico-3d`: aquí todo es 2D con relieve sutil.

## Lo que lo define

- **Un mensaje por pantalla:** una cifra héroe de 200+ px con su unidad al ~45 %, y a lo más 6 filas o series; un solo acento (el dato protagonista), el resto en un neutro, máximo 4 colores de datos.
- **Valor = función del tiempo:** la barra, el anillo y el contador comparten el mismo progreso y terminan en el valor exacto del guion; nada inventado.
- **Fondo con profundidad:** base uniforme, resplandor radial detrás del dato, viñeta suave y rejilla de puntos que se desvanece hacia los bordes; nunca un fondo plano liso.
- **Relieve sutil:** paneles y pistas con canto superior más claro, sombra suave hacia abajo y pista hundida; barras y anillos con degradado de dos tonos de la misma tonalidad y una línea de brillo; luz única cenital, el halo del protagonista es el único resplandor.
- **Cifras tabulares:** sans de peso extra con tracking cerrado en cifras grandes y dígitos de ancho fijo para que no bailen al contar; jerarquía cifra > titular > etiqueta > nota; nada bajo 48 px; contraste ≥ 7:1.
- **Movimiento:** contadores y barras con salida suave (1,0–1,7 s), escalonados en el orden de la voz; la cifra y las etiquetas pueden rebotar al llegar, nunca las barras ni los anillos (alteran la lectura de la longitud); siempre algo vivo (brillo, rejilla a la deriva, halo que respira).
- **Ritmo:** escena de 3–5 s con un evento cada 0,5–1 s; el valor final queda quieto ≥ 0,8 s (se acorta la cuenta antes que la lectura); primer cuadro ya con estructura y parte del dato.
- **Subtítulos:** minúsculas para no competir con las cifras:

```json
{"subtitulos": {"activo": true, "fuente": "Poppins ExtraBold", "tamano": 80, "color": "#F5F8FF", "color_resaltado": "#FFB627", "contorno": "#0E1A33", "grosor_contorno": 8, "posicion_y": 1300, "mayusculas": false, "max_palabras": 3}}
```

Cifras, títulos y gráfico centrados en x=540 dentro de x 190–890, y 290–1440; el gráfico termina hacia y 1180 para dejar la franja de subtítulos libre.

## Libertades

Paleta y acento, fuentes de `assets/fonts/fuentes.css`, tipo de gráfico (anillo, barras horizontales, columnas, comparación antes/después, línea), orden de las series, frases de apoyo, transición entre datos o escenas, música y efectos.

## Evitar

- Más de 6 filas, ejes con muchas marcas, leyendas pequeñas, 3D real, sombras pesadas y degradados llamativos.
- Contadores con fuentes proporcionales o que cuentan más rápido de lo que se lee.
- Rebotes o elásticos en barras y anillos.
- Cifras sin dato de origen, o logotipos y paneles de herramientas reales.
- El aspecto genérico de plantilla: fondo plano liso, tipografía por defecto, paneles sin relieve.

## Ejemplos

Mira las imágenes antes de animar: son el repertorio de lo que se espera. No se copian; se toma su nivel.

| Imagen | Componente | Qué demuestra | Defectos conocidos |
|---|---|---|---|
| — | — | sin ejemplos todavía (los componentes anteriores se retiraron por defectos de luz, centrado y armonía) | — |

## Herramientas

HTML + SVG con cada valor calculado como función pura de `t` en `VM.onFrame` (anillos con `pathLength` y `stroke-dasharray`, barras con `width`/`height`); contadores en monoespaciada o `tabular-nums`; arranques anclados a `VM.cue`. Parte del esqueleto DOM de `docs/contratos.md` §5; nombres en `motor/API.md`.
