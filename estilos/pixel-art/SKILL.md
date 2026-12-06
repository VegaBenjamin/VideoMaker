---
name: estilo-pixel-art
description: "Estilo base de pixel art de videojuego retro: píxeles grandes y nítidos, pocos tonos, sprites, interfaz de menú y movimiento a saltos. Sirve para videojuegos, tecnología retro, progreso, logros y listas con estadísticas."
tipo: base
alias: [pixelart, pixel, 8-bit, 8bit, retro, arcade, videojuego, 8-bits]
---

# Estilo Pixel art

## Objetivo visual

Todo el dibujo sale de una cuadrícula pequeña de píxeles visibles, como un juego de 8 bits: bordes duros, pocos colores, sprites con carácter, paneles de menú, barras que se llenan y movimiento por pasos. Debe sentirse arcade y juguetón, y convertir datos o progreso en «nivel», «puntos» y «logros». Es distinto de `ciencia-8bit`, que es ilustración de escena con cámara de cine.

## Paleta de colores

El color es parte de la técnica: pocos tonos en total por video y 3–4 por objeto (brillo, base, sombra, contorno); sin degradados, solo bandas con borde punteado. El fondo en tonos cercanos entre sí y los sprites con más contraste. La paleta concreta (neón de noche, verde de consola, atardecer) se elige por proyecto.

## Lo que lo define

- **Cuadrícula única:** canvas de 180×320 ampliado ×6 (1 píxel = 6 px de pantalla), sin suavizado; no se mezclan tamaños de píxel ni escalas fraccionarias.
- **Sprites de pocos tonos:** contorno de 1 píxel en el tono más oscuro, rasgos de 1 píxel, personaje de ~12×12 píxeles; se dibujan desde cero (nada de personajes de juegos reales).
- **Luz fija:** una sola dirección (arriba a la izquierda): brillo en el borde superior-izquierdo, sombra en el inferior-derecho, cortes duros de 1 píxel; sombras planas, sin halos suaves.
- **Mundo en capas:** cielo en bandas, montañas, ciudades o suelo de ladrillos con parallax por saltos enteros; los planos lejanos con menos detalle y contraste.
- **Interfaz de juego:** paneles de borde grueso con sombra dura, barras de bloques, marcadores, estrellas y texto parpadeante tipo «presiona start».
- **Movimiento por pasos:** sprites a 8–12 cuadros por segundo, texto que cae o se escribe con `steps`, contadores en saltos de decenas; sin curvas suaves, rebotes ni elásticos; un solo foco grande a la vez.
- **Ritmo:** escena de 3–5 s, algo cambia cada 0,25–0,5 s, una información nueva por idea hablada con una pausa de 0,3 s antes del remate; el fondo se mueve hasta el último cuadro. Entre escenas, corte duro (o persiana de bloques).
- **Tipografía:** fuente de píxel (es la técnica: `Press Start 2P`, `Silkscreen` o `VT323`) en tamaños múltiplos de 8, mayúsculas casi siempre, sombra dura sin blur, nunca menos de 36 px; ojo con tildes sobre la «I» en Press Start 2P.
- **Subtítulos:**

```json
{"subtitulos": {"activo": true, "fuente": "Silkscreen", "tamano": 76, "color": "#FFFFFF", "color_resaltado": "#FFD93D", "contorno": "#0B0B24", "grosor_contorno": 8, "posicion_y": 1320, "mayusculas": true, "max_palabras": 3}}
```

Texto centrado en x=540 dentro de x 190–890, y 290–1440; el arte (suelo, ciudad, sol) puede ocupar todo el lienzo.

## Libertades

Paleta y época (monocromo verde, neón, atardecer), personaje o mascota, tema del mundo, tipo de interfaz (barras, inventario, nivel, ranking), esquemas de composición para gancho, datos y cierre, música y efectos arcade.

## Evitar

- Degradados, blur, sombras suaves, anti-aliasing o esquinas redondeadas en los elementos del mundo.
- Rotaciones de sprites en ángulos que no sean múltiplos de 90°.
- Curvas suaves o elásticas en los elementos del juego; parpadeos de más de 3 Hz.
- Texto largo en Press Start 2P (más de 10 letras a más de 80 px).
- Copiar sprites, personajes o músicas de juegos existentes.

## Ejemplos

Mira las imágenes antes de animar: son el repertorio de lo que se espera. No se copian; se toma su nivel.

| Imagen | Componente | Qué demuestra | Defectos conocidos |
|---|---|---|---|
| `ejemplos/gancho.jpg` | `componentes/gancho.html` | Título que cae, texto parpadeante, noche con luna, montañas en parallax, suelo de ladrillos, monedas y robot a saltos | Luna arriba a la derecha, suelo de un quinto de alto y robot grande; cielo en bandas muy contrastadas |
| `ejemplos/desarrollo.jpg` | `componentes/desarrollo.html` | Panel de estadísticas monocromo con tres barras de 10 bloques que se llenan y marcador de puntos | Panel arriba y escena inferior (montañas, suelo y héroe que corre) que llena el cuadro; la franja de subtítulos queda libre |
| `ejemplos/cierre.jpg` | `componentes/cierre.html` | «Nivel completado» con tres estrellas que se encienden, +XP, sol rayado y ciudad con ventanas | las bandas del cielo compiten un poco con el texto |
| `ejemplos/portada_secuoya.jpg` | `componentes/portada_secuoya.html` | Paisaje con profundidad: secuoya gigante, bosque en tres planos que se azulan, rayos tramados, persona diminuta para la escala, subtítulo y titular en el cielo | el follaje es estilizado (racimos redondos) y la copa sale del cuadro |

## Herramientas

Un canvas de baja resolución con `image-rendering: pixelated` y sprites definidos como filas de texto recoloreables por paleta; interfaz en DOM con `steps()` en GSAP y tiempo cuantizado en `VM.onFrame`. Ancla inicios con `VM.cue`. Si dudas de nombres, `motor/API.md`.
