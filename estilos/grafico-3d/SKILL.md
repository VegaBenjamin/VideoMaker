---
name: estilo-grafico-3d
description: "Gráfico de datos en 3D de estudio: barras sólidas de vidrio o metal sobre un suelo oscuro reflectante, con cifras que cuentan y una cámara que sigue a la barra que crece. Sirve para cifras reales que crecen o se comparan (informes, usuarios, rankings, antes y después) y deben verse exactas."
tipo: base
alias: [grafico-3d, chart-3d, chart-animation, barras-3d, datos-3d, crecimiento]
---

# Estilo Gráfico 3D

## Objetivo visual

Una película de datos: las barras crecen como objetos sólidos de estudio, sus cifras cuentan hacia arriba, una línea se traza sobre las cimas y la cámara se mueve para que se lean como volumen. Debe sentirse premium y sobrio, con un solo acento de color para lo destacado. Cada valor queda exactamente como se entregó. Se distingue de `infografia-datos` (2D plano): aquí hay 3D de estudio con reflejos. Referencias de técnica: `docs/skills-externas/chart-animation/` y `docs/skills-externas/threejs-scene/`.

## Lo que lo define

- **Barras sólidas con bisel** (1–2 % del ancho) en vidrio esmerilado o metal cepillado, de tono neutro y baja saturación; las 1–2 destacadas llevan brillo interior.
- **Suelo oscuro reflectante** con rejilla apenas visible (~25 % de opacidad) y fondo casi negro con degradado radial suave.
- **Un único acento saturado** para lo destacado (brillo, línea de cimas, valor final); nada más tiene color.
- **Luz de estudio:** clave suave arriba-izquierda, relleno tenue, contraluz frío rasante que dibuja el bisel; sombra de contacto bajo cada barra.
- **Datos exactos:** todo sale de un arreglo `DATOS` (altura = valor/máximo); nunca valores inventados ni redondeados distinto; máximo 8 barras, sin ejes ni leyendas; la fuente de los datos siempre visible al pie.
- **Movimiento:** cada barra crece desde cero con salida suave (0,7–0,9 s), de izquierda a derecha, con su cifra contando en paralelo hasta el valor exacto; la línea de cimas se traza barra a barra; el destacado final crece con un barrido de luz.
- **Cámara que acompaña:** baja y abierta al inicio, sube y rodea despacio, siempre mirando la barra que crece, y el conjunto queda centrado en x=540 sin cortarse por los bordes.
- **Ritmo:** gráfico completo en 6–10 s, 1 barra cada 0,6–1 s (en la palabra de su fecha si hay voz), y ≥ 1,5 s de sostén en la cifra final.
- **Tipografía:** sans geométrica en peso fuerte para titular y cifras (tabulares, ≥ 40 px, la final 96–120 px), monoespaciada pequeña en mayúsculas para fechas y fuente; el texto va sobre el suelo, nunca dentro del volumen.
- **Subtítulos:**

```json
{"subtitulos": {"activo": true, "fuente": "Outfit", "tamano": 64, "color": "#FFFFFF", "color_resaltado": "#FFFFFF", "contorno": "#000000", "grosor_contorno": 4, "posicion_y": 1260, "mayusculas": false, "max_palabras": 4}}
```

Cifras y títulos centrados en x=540 dentro de x 190–890, y 290–1440; el grupo de barras ocupa aprox. y 700–1350.

## Libertades

Acento y tonos de la paleta, fuente, tipo de dato (crecimiento, ranking, antes y después), número de barras, materiales entre vidrio y metal, trayectoria de cámara, música y efectos.

## Evitar

- Ejes y rejillas recargados, leyendas, más de 8 barras por escena.
- Cifras que se detienen en un valor intermedio o con decimales espurios.
- Datos sin fuente o inventados.
- Cámara que no sigue a las barras o que deja el conjunto descentrado o cortado.
- Barras de color plano sin reflejo ni sombra de contacto: deben leerse como objetos físicos.
- Metal muy reflectante sobre fondo negro (sale casi negro): usa materiales mates o esmerilados claros y entorno neutro con exposición ≥ 1,2.

## Ejemplos

Mira las imágenes antes de animar: son el nivel de acabado que se espera (tema de ciencia cotidiana, sin voz; no se copian).

| Imagen | Componente | Qué demuestra | Defectos conocidos |
|---|---|---|---|
| `ejemplos/barras.jpg` | `componentes/barras.html` | Barras con bisel y sombras a un lado, suelo con rejilla, última barra de vidrio con brillo interior, línea de cimas trazada barra a barra, cifras ancladas con V.aPantalla, cámara que sube y rodea | El suelo no refleja las barras de forma legible; en t = 0 apenas se ven las barras; solo un componente (datos de ejemplo) |

## Herramientas

El motor 3D (`V.caja`, `V.material`, `V.suelo`, `V.luces("producto")`, `V.sombraContacto`) con cifras y fechas en el DOM ancladas con `V.aPantalla`, y la cámara con `V.plano` en modo continuo. Parte del esqueleto 3D de `motor/API.md` §6.
