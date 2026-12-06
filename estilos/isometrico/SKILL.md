---
name: estilo-isometrico
description: Diorama isométrico 2D limpio y moderno hecho de cubos, losas y barras de tres tonos sobre una plataforma de baldosas. Sirve para explicar sistemas, capas, procesos, construcción, tecnología, finanzas o datos con piezas que caen y encajan.
tipo: base
alias: [isometrica, isometric, iso, 3d-isometrico, diorama, cubos]
---

# Estilo Isométrico

## Objetivo visual

Un pequeño diorama visto desde arriba en diagonal, plano y limpio: piezas que caen, encajan o crecen sobre una plataforma de baldosas, con volumen que sale solo de tres tonos por objeto y de sombras nítidas. Transmite orden, construcción y claridad; ideal para procesos, capas, gráficos de barras y metáforas de «armar» algo.

## Lo que lo define

- **Proyección:** isométrica de 30°, un solo ángulo y una misma escala para todo lo que está sobre la plataforma; sin perspectiva real.
- **Tres tonos por objeto:** cara superior clara, izquierda media, derecha oscura, siempre de la misma tonalidad; sin degradados, brillos ni reflejos dentro de las caras.
- **Color:** plano; máximo 4 colores de objeto por escena y un color de énfasis para la pieza clave.
- **Luz y sombras:** luz única arriba-izquierda; todas las sombras caen al mismo lado (atrás-derecha) con borde nítido, y cada pieza apoyada lleva su sombra de contacto.
- **Todo apoyado o conectado:** nada flota suelto; lo decorativo lleva sombra y soporte.
- **Movimiento:** vertical o a lo largo de los ejes isométricos; las piezas caen con resorte corto, encajan con `back.out`, las barras crecen. Un solo evento principal a la vez.
- **Ritmo:** algo nuevo cada 0,3–0,5 s al construir y cada ~1 s después; la pieza clave llega la última, con una breve pausa antes.
- **Tipografía:** sans geométrica gruesa en mayúsculas para titulares, plana (nunca inclinada a 30°), delante de los objetos y sobre placa o plataforma.
- **Subtítulos:** letra gruesa con contorno oscuro y palabra activa en el color de énfasis.

```json
{"subtitulos": {"activo": true, "fuente": "Righteous", "tamano": 80, "color": "#FFFFFF", "color_resaltado": "#FFC857", "contorno": "#0E1633", "grosor_contorno": 8, "posicion_y": 1320, "mayusculas": true, "max_palabras": 3}}
```

Texto centrado en x = 540 dentro de x 190–890, y 290–1440; la franja de subtítulos queda libre de lo importante.

## Libertades

Paleta y fuentes, qué objeto se construye (barras, capas, cubo que se ensambla, ciudad), tamaño del diorama (60–85 % del ancho), duración de planos, adornos de cierre y cómo se ancla cada pieza a la voz.

## Evitar

- Ondas, anillos o destellos alrededor de un bloque que aterriza.
- Elementos sueltos sin apoyo, soporte o sombra.
- Perspectiva real, degradados en las caras, sombras difusas o reflejos.
- Rotar objetos libremente o mezclar vistas (frontal e isométrica).
- Texto inclinado o sobre las caras de los objetos.
- Piezas pintadas en orden equivocado, costuras entre polígonos, más de 4 colores de objeto.
- Construir al revés: lo que sostiene aparece antes que lo sostenido.

## Ejemplos

Mira las imágenes antes de animar: son el repertorio de lo que se espera. No se copian; se toma su nivel.

| Imagen | Componente | Qué demuestra | Defectos conocidos |
|---|---|---|---|

Sin ejemplos todavía.

## Herramientas

SVG creado por script a pantalla completa, con una función de proyección isométrica y pintado de atrás hacia delante; GSAP sobre un estado que se redibuja por cuadro. Consulta `motor/API.md` para los nombres de las piezas del motor.
