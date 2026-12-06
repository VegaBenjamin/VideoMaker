---
name: estilo-papel-popup
description: Libro pop-up de papel filmado en macro, con cartulina impresa en capas que se levanta sobre bisagras, sombras suaves y lente tilt-shift. Sirve para historias y cuentos con personaje (infantiles, de marca, fábulas) de tono cálido o misterio suave, no terror crudo.
tipo: base
alias: [pop-up, popup, libro-popup, cuento-papel, diorama-papel, papel-3d]
---

# Estilo Papel pop-up

## Objetivo visual

Una página de libro pop-up vista en macro: árboles, casas y caminos de cartulina se levantan al pliegue, un personaje de papel en capas recorre el decorado y la luz cálida cae de la tarde a la noche. Debe sentirse táctil, artesanal y tranquilo, con volumen real de papel y no de plástico.

## Lo que lo define

- **Papel creíble:** cartulina mate con tramas impresas, grano y un filo claro de 2–3 px en cada corte; pocos tonos planos por pieza (2–3).
- **Bisagras:** las piezas giran desde su base (de tendidas a de pie) con un pequeño sobrepaso; las cosas se levantan, no aparecen.
- **Capas sin interferencias:** separación mínima de 0,02 unidades entre capas; ninguna pieza atraviesa a otra ni parpadea al plegarse.
- **Personaje:** marioneta de 3–5 capas de cartulina articuladas.
- **Luz:** una clave cálida y baja de dirección fija, con sombras suaves tintadas del color del papel (nunca negras) y sombra de contacto en cada bisagra.
- **Lente:** tilt-shift con foco en el sujeto, desenfoque fuerte arriba y abajo, leve viñeta y grano.
- **Movimiento y ritmo:** cámara macro con deriva muy lenta; escenas largas de 4–8 s con un cambio cada 1,5–2 s (algo se pliega, el personaje llega a un hito, cambia la luz).
- **Tipografía:** por defecto sin texto; si hace falta, serif de contraste alto o manuscrita legible, sobre la cartulina desenfocada de arriba o abajo, nunca sobre el sujeto.
- **Subtítulos:** claros con contorno oscuro suave, en minúsculas.

```json
{"subtitulos": {"activo": true, "fuente": "Patrick Hand", "tamano": 74, "color": "#F7F1E6", "color_resaltado": "#FFC56B", "contorno": "#2A2118", "grosor_contorno": 5, "posicion_y": 1380, "mayusculas": false, "max_palabras": 4}}
```

## Libertades

Paleta (sale del tema de la historia), personaje y decorado, si la escena pasa de tarde a noche (ventanas que se encienden, luciérnagas), qué zonas del diorama se recorren, transiciones (página que se aplana y otra que se levanta, paneo) y duración de cada plano.

## Evitar

- Materiales plásticos o brillantes, piezas sin grosor, sombras negras duras.
- Piezas que se cruzan o parpadean al plegarse; luz sin dirección fija.
- Texto innecesario flotando sobre el sujeto.
- Las señales de «papel falso» que lista `docs/skills-externas/papercraft/SKILL.md` §6.
- Confundirlo con `recortes-papel` (collage plano): aquí hay volumen, bisagras y lente macro.

## Ejemplos

Mira las imágenes antes de animar: son el repertorio de lo que se espera. No se copian; se toma su nivel.

| Imagen | Componente | Qué demuestra | Defectos conocidos |
|---|---|---|---|
| `ejemplos/gancho.jpg` | `componentes/gancho.html` | Libro en macro: cordilleras de cartulina, pinos en capas, casa y arbustos que se levantan de su pliegue con sobrepaso, sendero tendido y marioneta que camina; luz cálida, grano y desenfoque | La marioneta es tosca (cuerpo rectangular); el pliegue empieza ya inclinado, no plano |
| `ejemplos/cierre.jpg` | `componentes/cierre.html` | Libro desplegado que pasa de tarde a noche: baja y se enfría la luz, ventanas con brillo propio, luciérnagas, titular que cambia de tinta | El sol queda pálido de noche; la marioneta es tosca |


## Herramientas

3D con `motor/vm-3d.js` (placas delgadas con ilustración en textura, bisagras como grupos, luz dramática, tilt-shift, sombra de contacto). Técnica de referencia: `docs/skills-externas/papercraft/` (`SKILL.md` y, según lo que se construya, `references/`), con la tabla de traducción de `docs/skills-externas/README.md`; sus librerías son guía de recetas, no se cargan tal cual. Consulta `motor/API.md` si dudas de nombres.
