---
name: estilo-papel-popup
description: Técnica de libro pop-up de papel - piezas de cartulina impresa (árboles, casas, caminos, personajes recortados en capas) que se levantan sobre bisagras con un pequeño sobrepaso, sombras suaves con mapa de sombras, grano y borde blanco de corte, lente tilt-shift macro con desenfoque arriba y abajo, y luz cálida baja que puede pasar de tarde a noche con ventanas que se encienden. Úsalo para historias y cuentos (infantiles, de marca, fábulas, relatos con un personaje) cuando el tono es cálido o de misterio suave, no de terror crudo.
tipo: base
alias: [pop-up, popup, libro-popup, cuento-papel, diorama-papel, papel-3d]
---

# Estilo Papel pop-up

Una página de libro pop-up filmada en macro: la cartulina impresa se pliega hacia arriba, un
personaje de papel en capas camina por un camino de piedras y la luz cae de la tarde a la noche.
Para historias con personaje y atmósfera. La paleta y la tipografía las decide cada proyecto.

Técnica de referencia: `docs/skills-externas/papercraft/` — es la más completa de las cinco: lee
`SKILL.md` y, según lo que se construya, `references/look.md` (material), `references/mechanisms.md`
(bisagras y pliegues), `references/motion.md`, `references/palettes.md` y `references/three-js.md`.
Sus librerías `assets/lib/paperkit-3d.js` y `paper-motion.js` sirven de guía de recetas, no se
cargan tal cual (usan módulos y reloj propio): aplica la tabla de traducción de
`docs/skills-externas/README.md`. Se distingue del estilo `recortes-papel` (collage plano tipo
stop-motion): aquí hay volumen, bisagras y lente macro.

## Técnica gráfica

- 3D con `motor/vm-3d.js`: cada pieza es una placa delgada (`V.placa` o `THREE.PlaneGeometry`
  con grosor 0.01–0.02) con su ilustración pintada en `V.textura` (canvas: siluetas planas, tramas
  impresas de puntos o rayas, grano de cartulina).
- Borde de corte: todo corte de papel lleva un filo claro de 2–3 px (el núcleo blanco de la
  cartulina); es lo que lo hace leer como papel y no como plástico.
- Las piezas cuelgan de bisagras: un `Group` en la línea de pliegue y la placa desplazada para que
  gire desde su base (rotación x de −90° tendida a 0° de pie).
- Capas sin interferencias: separación mínima de 0,02 unidades entre capas de papel (0,02–0,05 en el
  personaje); `renderOrder` explícito y `polygonOffset` en los materiales para evitar parpadeo
  (z-fighting) entre piezas casi coplanares; ninguna pieza atraviesa a otra al plegarse. Planifica
  las bisagras y los radios de giro antes de animar: si dos piezas se cruzan en algún ángulo del
  pliegue, cambia el orden de plegado, la altura de la bisagra o el desfase en profundidad.
- Personaje: 3–5 capas de cartulina (cuerpo, cola, patas, cabeza) articuladas como marioneta de
  papel, siempre con la separación mínima entre capas.
- Lente: tilt-shift con `post.apertura` 0.5–0.9, foco en el sujeto, desenfoque fuerte arriba y
  abajo; leve viñeta y grano.
- Tratamiento del color (sin valores): cartulina mate con tramas impresas, pocos tonos planos por
  pieza (2–3) y un tono más oscuro del mismo matiz en las sombras propias; fondos más desaturados
  que el primer plano; el color de cada historia sale de su tema (ver `references/palettes.md` de
  papercraft).

## Luz y sombra

- Una luz clave baja y cálida (elevación 15–25°, `V.luces("dramatica")`) con dirección fija durante
  toda la escena; relleno ambiente tenue del lado opuesto. No se mueve la clave entre planos del
  mismo decorado.
- Sombras suaves con mapa de sombras de resolución suficiente (2048 o más, radio de suavizado 4–8) y
  tintadas del color del papel donde caen (no negras).
- Sombra de contacto (`V.sombraContacto`) en la base de cada bisagra y bajo cada pieza que toca la
  página, para que se lea que está pegada.
- Las sombras proyectadas de una pieza sobre otra caen todas hacia el mismo lado; revisa que
  ninguna pieza esté iluminada desde una fuente que no existe.
- Paso a la noche (si el relato lo pide): bajar la clave, subir un relleno frío, encender ventanas
  (material emisivo) y halos (`V.halo`) y unas pocas luciérnagas (`V.polvo` escaso y cálido), con la
  misma dirección de luz.

## Tipografía

- Por defecto, sin texto en pantalla (el relato lo lleva la voz).
- Si hace falta: título de cuento en serif de contraste alto, 84–110 px, con sombra suave; notas en
  manuscrita legible de 52 px. Se leen como parte del libro (sobre la cartulina de arriba o de
  abajo, en la franja desenfocada), nunca flotando sobre el sujeto.

## Vocabulario de movimiento

- Pliegue hacia arriba: rotación de bisagra −90° → 0° en 0,6–0,8 s con resorte de sobrepaso leve
  (`resorte({rigidez: 220, amortiguacion: 18})` o `back.out(1.3)`), escalonado 0,12–0,25 s entre
  piezas, del fondo al frente o siguiendo el camino.
- Caminata del personaje: avance continuo con `power1.inOut` y un pequeño rebote vertical por
  paso (función de `t`), patas que alternan ±12°.
- Hojas de papel que caen: giro lento y vaivén (función de `t` con semilla), 4–8 a la vez.
- Paso de la tarde a la noche: 2–3 s con `sine.inOut` (luces, fondo, emisión de ventanas).
- Cámara: macro con deriva muy lenta (dolly hacia el sujeto ~5 % por escena); nada brusco. Calma
  (tabla 8 de motion-graphics).

## Transiciones

- Página que se aplana y la siguiente que se levanta (las piezas se pliegan hacia abajo al final
  de una escena y se levantan en la siguiente).
- Paneo lateral sobre el mismo libro hacia la siguiente zona del diorama.
- Corte a negro corto (≤ 200 ms) solo para un salto de tiempo.

## Ritmo

- Escenas largas y tranquilas: 4–8 s.
- Un cambio por cada 1,5–2 s (algo se pliega, el personaje llega a un hito, cambia la luz).
- Los pliegues caen sobre las palabras que nombran cada cosa (`VM.cue`).

## Composición en formato vertical

- El diorama ocupa todo el lienzo; el sujeto (personaje, casa) entre y = 700 y 1300, centrado en
  x = 540, en la banda nítida del tilt-shift.
- Arriba y abajo quedan desenfocados: ahí van el título opcional y la franja de subtítulos.

## Estilo de subtítulos

Subtítulos estándar quemados en la unificación, claros con contorno oscuro suave, en minúsculas. El
proyecto ajusta fuente y colores a su paleta y tipografía.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Patrick Hand",
    "tamano": 74,
    "color": "#F7F1E6",
    "color_resaltado": "#FFC56B",
    "contorno": "#2A2118",
    "grosor_contorno": 5,
    "posicion_y": 1380,
    "mayusculas": false,
    "max_palabras": 4
  }
}
```

## Uso del sonido

- Música `calma` o `misteriosa` suave, 70–90 bpm (caja de música, celesta, cuerdas pizzicato).
- Efectos (Stable Audio): pliegue → «paper card folding up, soft crisp paper sound, short»; pasos
  → «tiny paper footsteps on cardboard»; hojas → «soft paper leaves rustling»; ventana que se
  enciende → «warm soft glow chime, gentle»; noche → «quiet night ambience, crickets, distant».

## Qué hacer y qué evitar

Hacer:
- Filo de corte claro, grano y tramas impresas en toda pieza.
- Sombras suaves tintadas, sombra de contacto en cada bisagra, lente tilt-shift y luz cálida baja.
- Movimiento de bisagra: las cosas se levantan, no aparecen.
- Separar las capas y fijar `renderOrder`/`polygonOffset`; verificar en la hoja de la escena que
  ninguna pieza se atraviesa ni parpadea durante el pliegue.

Evitar:
- Materiales plásticos o brillantes, sombras negras duras, piezas sin grosor.
- Piezas que se traslapan o se cruzan al plegarse, y luz sin dirección fija.
- Texto innecesario (el prompt de referencia pide ninguno).
- Las «tells» de papel falso de `papercraft/SKILL.md` §6.

## Componentes de escena

Los componentes muestran la técnica: sus colores, fuentes y textos son de ejemplo. Se copian a
`videos/<slug>/escenas/` y se adaptan; las rutas relativas ya sirven allí.

- `componentes/pagina-que-se-levanta.html`: página de cartulina con tres árboles y una casa que se
  pliegan sobre bisagras, lente tilt-shift y paso de tarde a noche con la ventana encendida. Defecto
  conocido: algunas piezas se traslapan y parpadean al plegarse y la iluminación y las sombras no
  están controladas; al reutilizarlo, aplica la separación entre capas, `renderOrder`/`polygonOffset`
  y la luz clave fija de «Luz y sombra».
