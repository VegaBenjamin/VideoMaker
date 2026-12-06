---
name: estilo-tipografia-cinetica
description: Tipografía cinética donde las palabras son el protagonista, con letras enormes que golpean, se apilan, se revelan con máscara o se subrayan con barras, sobre fondos discretos en movimiento. Sirve para ganchos, frases de impacto, listas rápidas, cifras grandes y cierres.
tipo: base
alias: [tipografia-animada, kinetic-typography, texto-cinetico, tipografia, kinetic]
---

# Estilo Tipografía cinética

## Objetivo visual

El mensaje se ve como letras gigantes en movimiento: cada palabra clave entra con un golpe, ocupa casi todo el ancho y se acompaña solo de barras de énfasis, contornos y un fondo que respira. Sin ilustraciones: la jerarquía, el tamaño y el ritmo hacen el trabajo. Funciona con cualquier tema que se diga en pocas palabras (2–4 ideas).

## Lo que lo define

- **Tamaño:** titulares de 170–270 px (1–2 palabras por línea), cifras de 500–600 px; nada por debajo de 54 px y máximo 5 palabras visibles a la vez.
- **Centrado medido:** cada línea se centra en x = 540 por su ancho real, nunca a ojo; las palabras crecen desde su propio centro.
- **Color:** máximo 3 por escena (fondo, texto, un acento reservado a la palabra clave y las barras), con contraste muy alto; sin degradados multicolor.
- **Plano y gráfico:** sin iluminación simulada; sombras solo duras (6–10 px, sin desenfoque, todas al mismo lado); la profundidad sale de tamaño y capas, incluido texto de fondo contorneado muy tenue.
- **Movimiento:** golpe con escala y temblor, entradas laterales, barras que se rellenan, revelado enmascarado, contadores; un solo foco fuerte a la vez y `elastic` en uno o dos elementos por escena.
- **Fondo vivo:** siempre con movimiento lento (filas contorneadas, anillo, viñeta), sin detalle en la zona del titular.
- **Ritmo:** algo golpea, gira o cambia cada 0,4–0,8 s, nunca más de 1 s quieto; los golpes más fuertes caen sobre la palabra dicha y el primer cuadro ya es legible.
- **Tipografía (tratamiento):** sans condensada de peso máximo en mayúsculas para lo importante, geométrica 700–800 espaciada para etiquetas; máximo dos familias por escena.
- **Subtítulos:** letra gruesa clara con contorno oscuro y palabra activa en el acento.

```json
{"subtitulos": {"activo": true, "fuente": "Poppins ExtraBold", "tamano": 84, "color": "#FFFFFF", "color_resaltado": "#FFE600", "contorno": "#000000", "grosor_contorno": 7, "posicion_y": 1320, "mayusculas": true, "max_palabras": 3}}
```

Texto centrado en x = 540 dentro de x 190–890, y 290–1440; la franja de subtítulos queda libre.

## Libertades

Paleta y familias tipográficas, fondo, qué palabras se golpean y cuáles se subrayan, tipo de recurso (lista, rueda de palabras, contador, revelado), tamaños concretos según el largo de cada frase y duración de las escenas.

## Evitar

- Palabras descentradas por desplazamientos fijos en vez de caja medida.
- Párrafos, más de 5 palabras visibles o texto pequeño.
- Fondos con detalle o contraste que compitan con el texto, o fondos estáticos.
- Más de tres colores o dos familias grandes; sombras blandas, brillos, estética de «presentación de oficina».
- Todo rebotando a la vez: si todo es elástico, nada destaca.
- Primer cuadro con el texto aún invisible: lo que no ha golpeado se ve como contorno tenue, no como vacío.
- Primer cuadro con todo transparente; texto o barras en la franja de subtítulos.

## Ejemplos

Mira las imágenes antes de animar: son el nivel de acabado que se espera (tema de ciencia cotidiana, sin voz; no se copian).

| Imagen | Componente | Qué demuestra | Defectos conocidos |
|---|---|---|---|
| `ejemplos/gancho.jpg` | `componentes/gancho.html` | Tres líneas gigantes que golpean sobre filas contorneadas a contraflujo; lo que falta ya está dibujado como contorno en el primer cuadro; la última cae sobre bloque de acento; cinta inferior | Ancho limitado a 700 px: el titular queda más pequeño que en las referencias; cinta y filas en canvas, sin texto DOM |
| `ejemplos/desarrollo.jpg` | `componentes/desarrollo.html` | Cifra de 440 px con dígitos de ancho fijo y sombra dura, frase en bloque de acento, ondas de calor y barras comparativas; fondo claro | Apilado arriba por la franja de subtítulos: el tercio inferior queda solo con trama |

## Herramientas

DOM con CSS y GSAP (esqueleto de `docs/contratos.md` §5): un elemento por línea o palabra, barras de énfasis como elementos detrás del texto, máscaras con `overflow: hidden`, fuentes de `assets/fonts/fuentes.css`. Sincroniza los golpes con la voz mediante `VM.cue`.
