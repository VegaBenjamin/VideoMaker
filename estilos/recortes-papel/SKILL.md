---
name: estilo-recortes-papel
description: "Collage de recortes de papel (papercraft / stop-motion): piezas con bordes irregulares, grano, cinta adhesiva y sombras en capas que se mueven a saltos con leve temblor. Sirve para temas cálidos, creativos, infantiles, listas, consejos y relatos amables."
tipo: base
alias: [papel, papercraft, paper-cut, stop-motion, collage, recortes, cut-out]
---

# Estilo Recortes de papel

## Objetivo visual

Un collage de papel sobre una mesa: tiras con bordes rasgados, círculos y estrellas recortados, cinta adhesiva y sombras que separan las capas. Todo se mueve a saltos con un leve temblor y giros pequeños, como stop-motion hecho a mano. Debe sentirse cálido, artesanal y amable, con las piezas físicamente creíbles. La paleta y la tipografía las decide cada proyecto.

## Lo que lo define

- **Piezas de papel con borde recortado:** contornos irregulares con semilla fija (tijera ±3–4 px, rasgado 10+ px); nada perfecto ni distinto en cada cuadro.
- **Materiales:** 4–5 colores de papel mate y plano por escena sobre una mesa de tono medio y desaturado, grano de papel en cada pieza y fibras sutiles unificando la escena.
- **Uniones físicas y visibles:** la cinta cruza el borde del papel que sujeta (mitad sobre él, mitad fuera) y viaja con su pieza; chinchetas, clips o hilos tocan siempre las dos superficies que unen.
- **Luz de escritorio fija** arriba-izquierda: dos sombras por pieza (una dura de contacto y una suave de profundidad), tintadas de marrón cálido, nunca negras; las piezas más altas proyectan sombras más largas.
- **Profundidad por capas:** mesa → colinas → tiras y tarjetas → confeti, con parallax por saltos; piezas rotadas ±2–3°, nunca alineadas con perfección.
- **Movimiento a saltos:** todo avanza por pasos (`steps`), sin curvas suaves ni elásticos; temblor continuo de ~8 poses/s en las piezas vivas (no en fondo y mesa); entrada con «tap» de escala.
- **Ritmo:** escena de 3–5 s, una pieza nueva cada 0,6–0,9 s anclada a la palabra que la nombra, un evento cada ~1,5 s; los cierres frenan con piezas grandes y poco movimiento.
- **Tipografía:** sans gruesa y redondeada en mayúsculas para titulares y humanista para apoyo; el texto siempre va sobre papel (tira o tarjeta), 2–3 palabras por tira, contraste alto, nunca menos de 48 px.
- **Subtítulos:**

```json
{"subtitulos": {"activo": true, "fuente": "Lilita One", "tamano": 92, "color": "#FFF3DC", "color_resaltado": "#F4B942", "contorno": "#23395B", "grosor_contorno": 10, "posicion_y": 1310, "mayusculas": true, "max_palabras": 3}}
```

Texto centrado en x=540 dentro de x 190–890, y 290–1440; la decoración y las colinas pueden ocupar todo el lienzo.

## Libertades

Paleta y colores de papel, fuentes, forma y número de las piezas (tiras, tarjetas, círculos, estrellas, colinas, sol, nubes), qué cuenta cada pieza, esquemas de composición, tipo de transición (tira que cruza, piezas que salen arrastradas), música y efectos artesanales.

## Evitar

- Cintas o chinchetas sueltas, separadas del papel o que no se mueven con él.
- Curvas suaves o `elastic` en piezas de papel, sombras difusas enormes o muchas capas translúcidas.
- Bordes demasiado perfectos, o contornos aleatorios distintos en cada cuadro.
- Texto suelto sin papel debajo; composiciones perfectamente simétricas.
- Sombras que cambian de dirección entre piezas.
- Imitar personajes, logotipos o piezas de series de papel o stop-motion existentes.

## Ejemplos

Mira las imágenes antes de animar: son el repertorio de lo que se espera. No se copian; se toma su nivel.

| Imagen | Componente | Qué demuestra | Defectos conocidos |
|---|---|---|---|
| `ejemplos/gancho-titulo.jpg` | `componentes/gancho-titulo.html` | Titular en tres tiras de papel con cinta, sol de capas, colinas y estrellas; entrada a saltos de cada tira | mucho espacio vacío arriba y abajo; el bloque queda pequeño sobre la mesa y el tercio inferior es una masa lisa |
| `ejemplos/desarrollo-tarjetas.jpg` | `componentes/desarrollo-tarjetas.html` | Lista de tres tarjetas rasgadas con cinta y número en círculo que cae, cabecera de tira | los dos círculos grandes de abajo parecen vacíos y sin función; el texto de apoyo se ve pequeño; el «3» entra translúcido |
| `ejemplos/cierre-guardalo.jpg` | `componentes/cierre-guardalo.html` | Colinas con parallax, sol que sube, nubes, banner de cierre y marcador que se balancea | nubes y marcador se solapan con el banner; el centro del sol queda blanco y plano; el tercio inferior azul está vacío |

## Herramientas

Cada pieza como capas HTML anidadas (movimiento, temblor, pieza, papel) con `clip-path` poligonal por semilla (`VM.aleatorio`), `drop-shadow` en el padre y grano por SVG en línea; unas 15 piezas con sombra por escena como máximo. Los componentes traen un arreglo `PIEZAS` fácil de adaptar. Si dudas de nombres, `motor/API.md`.
