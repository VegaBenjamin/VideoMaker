---
name: animacion-cinematografica
description: "Dirección cinematográfica de escenas para cualquier estilo: convierte la idea de cada escena de instrucciones.json (y el bloque direccion) en cámara, luz y acción (gramática de planos y movimientos con sus claves en V.plano), diseña la luz motivada, la profundidad y el foco, mantiene la continuidad con un mundo compartido modular por video (escenas/mundo/base.js y una pieza por archivo, con motor/vm-mundo.js y motor/vm-utileria.js), corta al ritmo de la voz (VM.cue), decide entre 3D y 2D, compone centrado con texto en zona segura, respeta el presupuesto de render y se autocontrola con hojas, zonas y ráfagas del MP4. Úsala siempre que animes, corrijas o revises escenas de historias o explicaciones; complementa a principios-animacion, a motion-graphics (principios de motion design: curvas, tiempos, overlap, sensación de cada movimiento) y al estilo elegido."
---

# Animación cinematográfica

Reparto: reglas técnicas del render, legibilidad y retención → principios-animacion; dirección de plano, cámara, luz y continuidad → animacion-cinematografica; cómo se mueve cada cosa (curvas, tiempos, peso, sensación) → motion-graphics. Al animar se usan juntas.

Se busca cine, no «dibujos moviéndose en 2D»: planos, profundidad, tomas, luz y ángulos que cambian
con fluidez. Esta skill orienta **cómo dirigir** cada escena; es criterio, no un guion de pasos: lo que
es cuestión de gusto (valores de cámara, cuántos cortes, cuánta niebla) se decide en cada video y
los números de las tablas son los que se probaron, no un mínimo. Obligatorio es solo lo técnico del
render (contrato §5) y lo que fija el plan (`direccion`, la idea de cada escena). La API (3D, utilería,
mundo compartido) está en `motor/API.md` (§2–4); `tres-d.md` (misma carpeta) solo trae recetas de
dirección 3D; no abras los `motor/*.js`. El estilo (`estilos/<nombre>/SKILL.md`) da el lineamiento
visual; `retroalimentacion/instructivos/visual.md` (y el del tema) manda sobre todo lo anterior. La
lógica física de lo que se ve está en `principios-animacion/fisica.md`.

Referencia de nivel: si en `estilos/` hay un estilo 3D capturado, sus `ejemplos/` y `componentes/`
(planos completos y, si es de historias, un mundo) son el listón; míralos antes de empezar. Si no hay
ninguno, trabaja directamente con esta skill y los motores: traen atmósfera, luces, utilería y
subtítulos por defecto. La escena ancla del propio video es la referencia visual del resto.

## 1. De la idea de la escena a cámara, luz y acción

El plan no trae coreografía: trae la **idea** de lo que se ve (`visual.descripcion`, 1–3 frases), la
`fisica` de la acción y las decisiones comunes del video (`direccion`: look, luz, cámara, ritmo,
continuidad). Tú conviertes eso en un plano. Una escena suele ser un plano; si la voz de la escena
pide más, la partes en varios dentro de la misma escena (§6). `vm ficha <video> N` te da todo junto.

| Del plan | Lo conviertes en |
|---|---|
| `visual.tipo` (escala, si viene) | Distancia y objetivo de la cámara (tabla §2); si no viene, eliges la que sirve a la idea |
| `direccion.luz` y `mundo` | Las luces que mandan y las piezas del mundo que montas |
| La idea y lo que la voz nombra | Beats anclados con `VM.cue("palabra")` (nunca segundos copiados) |
| `camara` (si viene, una intención) | Claves de `V.plano` con `curva` |
| `fisica` | El comentario `FÍSICA:` al inicio del script y la acción en el orden causal |
| `direccion.continuidad` | `cambios` del mundo y estado de luces/utilería al empezar |

Procedimiento por plano (orientativo):
1. **Monta el mundo**: `const M = VMMundo.montar({piezas: [...]})` solo con lo que se ve (rinde más), cargando
   solo los archivos de esas piezas.
2. **Encuadra el cuadro clave** (el más representativo) con `pos`/`mira`/`fov`; mira un fotograma. Luego el
   cuadro 0 y el final; el movimiento es el camino entre ellos.
3. **Luz**: la fuente motivada que manda, qué cambia y en qué palabra (§3).
4. **Acción**: un verbo por plano (girar la cabeza, apagarse, aparecer, llegar un mensaje), anclado a una
   palabra; micro movimiento continuo en todo lo vivo (respiración, temblor de cámara, parpadeo).
5. **Texto**: subtítulos del estilo, texto del mundo (texturas) y, si el plano lo pide, interfaz DOM.
6. **Autocontrol** (§10) antes de pasar al siguiente plano.

## 2. Gramática de planos y movimientos (claves de `V.plano`)

Medidas para una figura de 1,75 m y `fov` vertical en grados. En 9:16 el campo horizontal es ≈ 0,56 del
vertical (con `fov` 34 solo ±9,8° a cada lado): **dos sujetos solo caben juntos con ≤ 12° de separación
angular**; alinéalos en profundidad (sobre el hombro) en vez de en horizontal.

| Escala (`visual.tipo`) | Distancia al sujeto | `fov` | Altura de cámara | Notas |
|---|---|---|---|---|
| `plano_general` | 10–25 m (figura 5–15 % del alto) | 38–44 | 1,2–1,5 m (a ras) o 6–12 m (picado) | Punto de fuga claro; la figura pequeña en el tercio central |
| `plano_medio` | 1,8–2,8 m (cintura a cabeza) | 32–36 | 1,6–1,75 m | Sobre el hombro: cámara detrás, figura cortada por un borde |
| `primer_plano` | 0,6–1,0 m | 28–34 | a la altura de los ojos | `apertura` 0,8–1,2, foco en los ojos o la mano |
| `plano_detalle` | 0,3–3,5 m según el objeto (que llene 60–80 % del ancho) | 24–30 | ligeramente bajo (`el` −4…−8) | Fondo en bokeh (`apertura` 1,0, `maxDesenfoque` 16) |
| `punto_de_vista` | cámara en la cabeza (1,6 m) | 45–52 | — | Manos con `U.manosPOV`; `temblor` 0,3–0,4; `movimiento` 0,2 |
| `interfaz` | el mundo sigue vivo detrás | — | — | Tarjetas/pantallas DOM encima; fondo oscurecido al 60 % |

| Movimiento | Claves | Valores probados |
|---|---|---|
| Travelling + grúa de apertura | `pos` de `[x, 1.25, z0]` a `[x, 2.0, z0 − 2…4]`, `mira` fija lejos | toda la escena, `sine.inOut` |
| Dolly in lento | `pos` o `dist` −3…−10 % | toda la escena, `sine.inOut` |
| Empujón en la palabra | `dist` −15 % | 0,35 s, `expo.out`, en `VM.cue` |
| Cierre de objetivo (tensión) | `fov` 34 → 24 + `foco` al fondo | 0,9 s, `power2.inOut` |
| Cambio de foco | `foco` de 2–3 m a 20–40 m, `apertura` 0,8 → 0,5 | 0,5 s, `power2.inOut` |
| Paneo / giro de cabeza POV | `mira` lateral | 0,6–1,0 s, `power2.out` |
| Picado / contrapicado | `el` +25…+45 / −5…−15 (o `pos` alto/bajo) | — |
| Holandés | `rol` 4–10° | solo clímax |
| Cámara en mano | `temblor: {amp: 0.1–0.15, frec: 0.5–0.6}`; POV 0,3–0,4 | siempre |

Reglas: la cámara ya se mueve en el cuadro 0 y sigue en el último; un movimiento fuerte por plano anclado a
una palabra; las claves con `pos`/`mira` son más fáciles de razonar que `az`/`el` en decorados grandes.

## 3. Diseño de luz

La luz hace el 70 % del aspecto cinematográfico. Antes de animar un plano (historia o explicación 3D),
decide qué elementos emiten luz y cuáles solo la reciben, y deriva de ahí la dirección de las sombras, los
brillos y los reflejos: nada puede iluminar sin una fuente ni proyectar sombra hacia la luz. En cada plano:

- **Fuente motivada y visible**: farola (`U.farola`: foco con sombra + cono en el aire + halo + lámpara),
  tubo (`U.fluorescente`), pantalla (`U.luzPantalla`), linterna o faros (`U.foco`), bombilla. Si se ve una
  zona iluminada, en el cuadro (o justo fuera) está la fuente.
- **Jerarquía de valores**: lo que importa es lo más claro (la presencia, la pantalla, el panel); el resto en
  5–20 % de luminancia; 40–50 % del cuadro casi negro. Ambiente (`U.ambiente`) 0,3–0,5 y `entorno` 0,04: si
  todo se ve, está mal iluminado.
- **Color de luz frente a sombra**: luz artificial cálida (sodio `#ff9a4a`) contra sombras y fuentes frías
  (luna, tubos, pantallas `#c9e2ff`). Un solo acento saturado (rojo de un LED) por cuadro.
- **Relleno motivado**: si una cara importante queda negra, añade una `U.bombilla({visible: false})` débil del
  color de la fuente cercana (el reflejo de una farola), nunca una luz blanca sin motivo.
- **Contraluz y siluetas**: figura entre la cámara y una fuente; sombra de contacto bajo cada figura
  (`U.figura` ya la trae).
- **Cambios dentro del plano**: `luz.nivel` (número animable con GSAP o función de `t`) y `luz.parpadeo`
  (`U.parpadeo({semilla, tasa, minimo})`). Apagón en la palabra; las cosas aparecen en la oscuridad, no a la
  vista.
- **Cuadrado inverso**: una luz a 10 cm quema lo que toca. Pantallas a ≤ 0,03 de intensidad a 0,15 m; una
  farola de 5,6 m va bien con 50–60.

## 4. Profundidad

- **Tres capas**: primer término oscuro y cortado (hombro, poste, marco, manos), sujeto, fondo con luces en
  fuga. Mueve la cámara para que haya paralaje entre ellas.
- **Niebla** exponencial (`U.niebla(color, 0.02–0.04)`) del color del horizonte: funde el fondo y da escala.
  Halos y conos de luz atraviesan la niebla (no se apagan con ella).
- **Foco**: `apertura` 0,5–1,0 con `foco` en el sujeto; en detalles el fondo en bokeh; cambia el foco cuando
  la historia cambia de sujeto.
- **Escala**: una figura pequeña al fondo de un espacio grande da miedo; un punto de fuga (calle, pasillo,
  carretera) organiza el cuadro mejor que muchos objetos.

### 4.1 Multitudes, ciudades, mapas y campos de objetos (lo que suele verse plano o cortado)

Ciudades, mapas, enjambres de explosiones, campos de puntos, océanos, bosques y «miles de X» pierden
la calidad del video cuando se resuelven como un plano con cosas encima: se ven 2D, terminan en una
línea recta contra el cielo o se cortan en los bordes del cuadro. Reglas:

- **El mundo nunca termina dentro del cuadro.** El suelo o el campo se extiende más allá de lo que la
  cámara alcanza en todo su recorrido (prueba el encuadre más abierto y los cuatro bordes), y su lejanía
  se **disuelve**: niebla del color del horizonte (`U.niebla`), cúpula de cielo (`U.cielo`) con el mismo
  color en la línea de encuentro y caída de densidad y brillo con la distancia. Nunca una línea dura
  suelo/cielo ni un borde del plano a la vista; nunca franjas vacías a los lados. **El borde del suelo o
  del decorado nunca entra en cuadro: monta el lugar sobre la pieza `entorno` de la biblioteca** (suelo
  infinito, cielo, niebla y luz coherentes con la hora, fondo lejano; `api.bordeVisible()` lo comprueba).
- **Volumen, no pegatinas.** Cada elemento es geometría con altura que recibe la luz del video y proyecta
  sombra o luz sobre el suelo (edificios extruidos con ventanas, explosiones como esferas emisivas con
  halo, onda y luz que tiñe lo cercano; relieve en los mapas). Los puntos planos repetidos en rejilla
  delatan el truco: varía tamaño, altura, fase y separación con semilla, y rompe las filas.
- **Tres distancias.** Algo grande y cercano que cruza el cuadro, el grupo medio que se lee, y la lejanía
  fundida; la cámara se mueve para que haya paralaje. Un picado alto o una cámara baja rasante funcionan
  mejor que la vista intermedia que deja el horizonte recto a media pantalla.
- **Cantidades enormes: muestra una y multiplica.** Un elemento completo y creíble en primer término, luego
  la cámara se aleja y aparecen los demás con densidad creciente hacia la lejanía (instancias,
  `V.particulas`, texturas en lo más lejano). No hace falta dibujar el millón.
- **Mapas y planetas:** un globo o una maqueta con relieve y bordes que caen a oscuro o se curvan, no un
  rectángulo plano flotando; si el mapa es plano por diseño, que sea el plano entero del cuadro (2D
  declarado), no un plano 3D en perspectiva con bordes.
- **Si no se puede resolver con volumen dentro del presupuesto, cambia la imagen:** una metáfora de escala
  con un objeto protagonista (un contador, una pila que crece, una comparación de tamaños) rinde más que
  un paisaje plano. El plan puede pedir «muchas explosiones»; el animador decide la forma que se sostiene.
- Autocontrol: en la hoja, mira los bordes y la línea del horizonte de estos planos antes de darlos por
  buenos.

## 5. Continuidad y mundo compartido (videos de muchos planos)

Convención del proyecto: el mundo es **modular**, un archivo por pieza en `videos/<video>/escenas/mundo/`.

1. **Quién lo construye.** El primer animador crea el mundo a partir del bloque `mundo` del plan y la
   escena ancla (`direccion.ancla`), y la deja terminada. `escenas/mundo/base.js` lleva
   `VMMundo.definir({nombre, crear, inicial, cambios, animar(M, tv, t), …luces comunes})`; cada
   personaje, decorado o utilería recurrente va en `escenas/mundo/<pieza>.js` con
   `VMMundo.pieza("id", (U, M) => …)` o `VMMundo.ampliar({piezas, cambios, inicial, animar})` (API en
   `motor/API.md` §4). Cada archivo abre con una cabecera de ≤ 15 líneas (qué es, qué devuelve, cómo
   se usa): es lo único que leerán los demás. Piezas pequeñas e independientes: cambiar un personaje
   después debe ser tocar un solo archivo (y el render solo rehace las escenas que lo cargan).
   Un `escenas/mundo.js` único con todas las piezas sigue valiendo en videos antiguos.
2. **Cómo lo usa cada escena.** `escena_NN.html` carga, después de `vm-runtime.js` y `vm-3d.js`:
   `vm-subtitulos.js`, `vm-utileria.js`, `vm-mundo.js`, `mundo/base.js` y **solo** los archivos de las
   piezas que monta; hace `const M = VMMundo.montar({piezas: [...]})` y dirige cámara, luz y acción.
   Pedir una pieza sin cargar su archivo lanza un error que la nombra. **No redefine piezas** ni edita
   el mundo (salvo el animador del mundo): si necesita algo nuevo, lo crea dentro de su escena si solo
   sale ahí, o lo pide en su informe. `.\vm.cmd piezas <video>` dice qué archivo define cada pieza y
   qué escenas la usan.
3. **Tiempo de historia**: `M.tv(t)` = inicio del plano en el video (de `tiempos.js`) + `t`. Todo lo que en
   el mundo corre solo (hora del móvil, cuenta atrás, faros que se acercan, ciclos de parpadeo de fondo) se
   escribe en función de `tv` en `animar` o en la pieza: queda continuo a través de los cortes.
4. **Estado acumulado**: `cambios: {escena_05: {apagadas: 3}}` = lo que ese plano deja cambiado.
   `M.estado` es el estado al empezar el plano y `M.estadoFinal` al terminarlo; las piezas leen `M.estado`
   (la farola apagada sigue apagada después). El plano que produce el cambio lo anima entre `M.estado` y
   `M.estadoFinal` en su palabra.
5. **Reparto en paralelo**: tras el mundo y la ancla, varios animadores (hasta 6 escenas contiguas cada
   uno) montan las mismas piezas y se parecen a la ancla. Mantén entre planos del mismo decorado la
   dirección de la luz y el eje (si sale por la derecha, entra por la izquierda).
6. Funciona igual con `.\vm.cmd fotograma`, `hoja`, `render` y `zonas` (rutas locales; los archivos de
   mundo no son escenas y el render los ignora salvo como dependencia de la caché). Sin `tiempos.js`
   (componentes), `inicios` de `base.js` da el inicio de cada plano.

## 6. Ritmo y cortes respecto a la voz

- El corte cae en el límite entre narraciones: la palabra clave va **última** del plano que termina o
  **primera** del siguiente. Ancla cada cambio con `VM.cue("palabra")` (con fallback a un segundo fijo en
  componentes: `const cue = (p, d) => hayVoz ? VM.cue(p) : d`).
- Si el golpe visual ocurre en la última palabra, **sostén el plano** 0,6–1,2 s más (`duracion_min_s` en
  `instrucciones.json`, lo pide el orquestador): sin eso, el cambio dura un parpadeo antes del corte.
- Cambio visual cada 1–2 s; planos de 3–5 s; racha de planos cortos al subir la tensión (el estilo puede
  pedir más: `mundo-bloques` corta cada ~1 s).
- **Varios planos dentro de una escena**: una escena de `instrucciones.json` es un tramo de narración, no
  un plano. Para cortar sin partir la frase (la voz se sintetiza por escena), usa en `V.plano` una clave
  con `curva: "corte"` en `VM.cue("palabra")`: salto seco de cámara, limpio en el render. Cada plano
  nuevo cambia escala y ángulo respecto del anterior (ver §2).
- **Un respiro y un cambio de velocidad**: un video a ritmo parejo cansa. Alterna tramos rápidos y lentos y
  deja al menos un plano sostenido (o una pausa) antes del giro; lo primero que suena o se mueve después
  de esa pausa es lo que más pesa del video.
- **Un plano firma por video**: el momento que solo este estilo puede hacer (una revelación de escala, un
  plano continuo, una transición hecha con la materia del estilo), puesto en el pico emocional. El plan lo
  señala en `direccion.firma`; si no, elígelo tú en la escena que más lo aguante.
- **Transiciones dentro del medio**: una sola gramática para todo el video, hecha con lo que el estilo ya
  tiene (la luz que barre, el objeto que tapa el cuadro, la tinta que se extiende), antes que el fundido
  o el corte seco por defecto.
- Ningún tween sin posición; nada que acumule estado entre cuadros (contrato §5).
- `duracion_min_s` lo fija el plan; si una escena necesita sostenerse más, pídelo en tu informe.

## 7. Cuándo 3D y cuándo 2D

- **3D** (Three.js con `vm-3d.js` + `vm-utileria.js`): lugares (calles, interiores, bosques), personajes y
  presencias, objetos que la cámara rodea, luz que cambia, cualquier plano con paralaje o foco. Es el modo
  por defecto de las historias.
- **2D/DOM encima del 3D**: subtítulos, tarjetas A/B, rótulos, cifras y todo texto que el chequeo de zonas
  deba medir.
- **Texto dentro del mundo** (móvil, panel, contador, cartel, monitor): textura viva; es parte de la imagen,
  no lo mide `zonas`, así que compruébalo tú (legible y dentro de x 190–890, y 290–1440 en el cuadro clave).
- **2D puro**: solo estilos 2D (recortes, pixel-art, ilustración plana) o una interfaz a pantalla completa.
- **Despiece («qué hay dentro», vista explotada)**: es una técnica de la animación 3D, no un estilo. Se
  sigue `docs/skills-externas/exploded-view/` (estructura en capas, cómo se mueve cada pieza, etiquetas que
  no tapan el modelo) y `docs/skills-externas/threejs-scene/` (geometría procedural, materiales, luz), con
  la tabla de traducción de `docs/skills-externas/README.md`. Reglas: un `Group` por capa con su posición
  de ensamblado; separación uniforme a lo largo de un solo eje, de arriba abajo, escalonada 0,25–0,35 s
  (`power3.inOut`, 0,6–0,8 s); la base se queda; etiquetas con `V.rotulo` en dos columnas cuando la capa
  ya está quieta; reensamblado con `power3.in` y un asentamiento de 1–2 %; cámara en órbita lenta que
  sube un poco al abrir.

## 8. Composición centrada y texto en zona segura

- Sujeto, presencia y utilería centrados en x = 540 (el lienzo, no el centro de la zona segura); el fondo
  cubre los 1080×1920.
- Texto centrado en x = 540, ≤ 700 px de ancho (x 190–890) y entre y 290 y 1440; con subtítulos de escena
  arriba (y 318–480), deja libre esa franja y la reservada (y 1220–1440).
- Cifras y textos nunca solapados entre sí ni sobre algo importante (instructivo del usuario): cada uno con
  su espacio; `.\vm.cmd zonas` lo mide.

## 9. Presupuesto de rendimiento

- Medido en el equipo del proyecto (RTX 4090 portátil, 4 procesos): escenas de «La parada» a 6–13 cuadros/s
  por proceso, ≈ 15 cuadros/s en total (24 s de video en ≈ 50 s). Carga de una escena 3–5 s.
- Sombras: ≤ 4 focos con sombra por plano (`farolas.sombras` en `U.calle`); `U.luna` con sombra solo si se
  ve. Monta solo las piezas visibles. Renders auxiliares (`U.monitor`, miniaturas de `U.decisionAB`) cuestan
  un render extra cada uno.
- `apertura` alta y `maxDesenfoque` > 16 encarecen el post; para borradores, `post: {apertura: 0}`.

## 10. Autocontrol y lista «¿se ve cinematográfico?»

1. Una hoja por plano con sus instantes clave (cuadro 0, justo después de cada `VM.cue`, final):
   `.\vm.cmd hoja <video> N --t 0,<cues>,<fin>` (una imagen reducida con zonas), y **mírala**. `fotograma`
   solo para un detalle fino.
2. Compara con la escena ancla y con los ejemplos del estilo (no hay storyboard).
3. `.\vm.cmd zonas <video>` sin hallazgos; `.\vm.cmd chequeos <video>` sin errores.
4. Movimiento: `.\vm.cmd render <video> --borrador` de una secuencia y ráfagas del MP4
   (`ffmpeg -ss S -t 1.5 -i escena_NN.mp4 -vf fps=6,scale=270:-1,tile=9x1 …`): la cámara se mueve con
   intención, nada salta, nada queda quieto, el cambio de luz se lee.
5. Determinismo: el mismo `t` da los mismos píxeles en cualquier orden (sin estado acumulado).

Lista de verificación de cada plano:
- [ ] ¿Hay una fuente de luz motivada a la vista y el 40–50 % del cuadro está en sombra?
- [ ] ¿Lo más claro del cuadro es lo que importa?
- [ ] ¿Se distinguen tres capas de profundidad (primer término, sujeto, fondo) con niebla o foco?
- [ ] ¿La cámara se mueve en el cuadro 0 y en el último, y hay un movimiento con intención anclado a la voz?
- [ ] ¿La escala y el ángulo son distintos del plano anterior?
- [ ] ¿En los momentos clave el sujeto ocupa al menos un tercio del alto del cuadro, con silueta legible?
- [ ] ¿El video usa al menos cuatro movimientos de cámara distintos, cada uno con un motivo?
- [ ] ¿Las siluetas (figura, manos, presencia) se leen en penumbra?
- [ ] ¿Brazos, piernas, manos y cabeza están unidos al cuerpo en todos los instantes y poses (hombro, codo,
      cadera y rodilla sin huecos ni piezas sueltas, también en los giros y de cerca)? En terror, da una pasada
      extra de calidad a los personajes: une las extremidades al tronco antes de entregar.
- [ ] ¿El texto del mundo es legible a tamaño real y cambia en la palabra?
- [ ] ¿Está centrado en x = 540 y el texto dentro de la zona segura, sin solapes?
- [ ] ¿Si lo miras sin sonido, entiendes qué pasa?
- [ ] ¿Parece una película y no una maqueta iluminada plana?
- [ ] ¿Cumple la coherencia de `principios-animacion` §11 y `fisica.md` (luz única, orden físico,
      anticipación, contactos reales, anatomía, causa antes que efecto)?

## 11. Errores conocidos

- Campo de objetos, ciudad o mapa como plano 2D en perspectiva, con horizonte recto o cortado en los
  bordes: aplica §4.1.
- Luz de pantalla demasiado cerca: manos blancas quemadas por el bloom (§3).
- Un objeto que debería verse queda detrás de un poste o un techo desde la cámara: revisa el cuadro clave.
- Dos sujetos separados en horizontal no caben en 9:16 (§2).
- Una pieza que lee el plano (`VM.escena.id`) en vez de `M.estado`: rompe la continuidad.
- Cambios por cuadro hechos en `U.alCuadro` que dependen de la cámara: usa `V.previo` (la cámara ya está
  colocada). Lo que fija estado del mundo (`animar`) corre antes que las luces (`U.alCuadro(fn, true)`).
- Manos POV pegadas a la cámara: con desenfoque de movimiento alto se emborronan al girar; usa
  `movimiento: 0.2` en esos planos.
- Texto en LED con letras ambiguas (N/M, 4/9) en la matriz de puntos: cambia la palabra.
