---
name: principios-animacion
description: Técnica de animación atractiva y reglas de retención para videos verticales de redes, aplicadas al contrato de escenas HTML con GSAP (docs/contratos.md §5). Cubre tiempo y espaciado, curvas, anticipación, rebote, escalonado, jerarquía, primer cuadro, cambio visual frecuente, sincronía con la voz (VM.cue), texto legible en móvil, zonas seguras y errores del render cuadro a cuadro. Úsala al diseñar, escribir, corregir o revisar cualquier escena animada, o al autocontrolar con fotograma y zonas.
---

# Principios de animación para video vertical corto

Reparto: reglas técnicas del render, legibilidad y retención → principios-animacion; dirección de plano, cámara, luz y continuidad → animacion-cinematografica; cómo se mueve cada cosa (curvas, tiempos, peso, sensación) → motion-graphics. Al animar se usan juntas.

Se aplican a las escenas `escenas/escena_NN.html` (contrato: `docs/contratos.md` §5). Aquí está el criterio; el código listo para copiar está en [recetas.md](recetas.md). Si el estilo elegido (`estilos/<nombre>/SKILL.md`) contradice algo de esta guía, gana el estilo, salvo en legibilidad y zonas seguras.

La meta no es que se vea "bonito": es que el espectador **no deslice**. Cada decisión se justifica por retención (hay algo que mirar ahora) y por legibilidad (se entiende en una mirada, en un teléfono, con el sonido a veces apagado).

## 1. Retención: reglas de oro

1. **El primer cuadro (`t = 0`) ya es atractivo.** Nunca vacío, nunca fondo liso esperando que entre algo. El espectador ve el cuadro 0 como miniatura mientras decide. Diseña el estado inicial como un buen cuadro y anima desde ahí (p. ej. el título ya parcialmente visible, o un elemento a mitad de entrada), no desde la nada. Usa `gsap.from` con cuidado: los elementos con `opacity: 0` en `t = 0` dejan el cuadro vacío; prefiere partir de `opacity` ≥ 0,4 o de un elemento de fondo vivo (ver receta de fondo vivo).
2. **Cambio visual cada 1–2 s; nunca más de ~1,5 s completamente estático.** "Cambio" es algo que el ojo registre: un elemento que entra, cambia de color, escala, un golpe de cámara, un nuevo texto. Un fondo que deriva suavemente no cuenta como cambio, pero sí como vida. Planifica una tabla de beats por escena (ver §7).
3. **Un solo foco.** En cada instante hay un elemento que domina (tamaño, contraste, movimiento). Los demás se atenúan o esperan. Si dos cosas se mueven fuerte a la vez, el ojo no sabe dónde ir.
4. **Sincronía con la voz.** Lo que se dice y lo que aparece van juntos: el visual aparece **un poco antes o justo cuando** se dice la palabra (0–120 ms antes), nunca después. Usa `VM.cue("palabra")`; no cuentes segundos a mano, porque los tiempos cambian si se regenera la voz.
5. **Sostén movimiento hasta el último cuadro.** La escena dura exactamente `VM.duracion`; no termines la animación a los 2 s en una escena de 4. Deriva de cámara o respiración sutil llenan los huecos.
6. **Menos, pero con intención.** 3–5 elementos con buena animación superan a 15 estáticos. Elimina lo que no ayuda a entender.

## 2. Tiempo y espaciado (timing & spacing)

- La **duración** comunica peso y energía: 0,15–0,25 s para golpes y apariciones nerviosas; 0,3–0,5 s para entradas normales; 0,6–1,0 s para movimientos amplios o elegantes. Más de 1 s en una entrada de texto suele sentirse lento en redes.
- El **espaciado** (cómo se reparte el movimiento en el tiempo) lo da la curva de aceleración. Linear se ve mecánico; úsalo solo para rotaciones continuas, parallax y derivas.
- Con 30 fps, 0,1 s son 3 cuadros: cambios más rápidos que ~0,1 s se perciben como parpadeo, salvo un destello deliberado.
- Redondea los puntos de la línea de tiempo a múltiplos de 1/30 s cuando algo deba caer exacto en un cuadro (un golpe sincronizado con un sfx).

## 3. Curvas de aceleración (easing)

| Situación | Curva GSAP | Por qué |
|---|---|---|
| Entrada de elemento (llega y se frena) | `power3.out`, `expo.out` | Rápido al principio, se asienta: se siente natural y ágil |
| Salida de elemento (se va) | `power2.in` | Acelera al irse |
| Entrada con carácter, rebote | `back.out(1.7–2.5)` | Pasa de largo y vuelve: energía |
| Rebote físico (cae y rebota) | `bounce.out` | Gravedad |
| Elasticidad (resorte, gelatina) | `elastic.out(1, 0.4)` | Oscila y se asienta; usar en un elemento clave, no en todos |
| Cambio de posición entre dos estados | `power2.inOut` | Suave en ambos extremos |
| Deriva, parallax, rotación continua | `none` | Velocidad constante |

Regla práctica: lo que llega, `out`; lo que se va, `in`; lo que se mueve entre dos puntos, `inOut`. `back` y `elastic` se reservan para 1–2 elementos por escena; si todo rebota, nada destaca.

## 4. Principios clásicos aplicados

- **Anticipación**: un pequeño movimiento contrario antes de la acción (el objeto se agacha 8–12 px antes de saltar; un título retrocede 4 % antes de un zoom). 0,08–0,15 s bastan. Da fuerza al golpe sin alargar nada.
- **Rebote y asentamiento (overshoot/settle)**: pasarse del destino 5–15 % y volver. `back.out` lo hace solo; para algo más fino, dos tweens (pasa y asienta).
- **Escalonado (stagger)**: varios elementos que entran con 0,05–0,12 s de diferencia leen como una ola y guían el ojo en orden de lectura. Mayor de 0,15 s se siente lento. Las listas entran de arriba abajo o en el orden en que la voz las nombra (mejor: cada ítem en el `VM.cue` de su palabra).
- **Acción secundaria**: algo menor que acompaña a la principal (chispas al golpe, sombra que cambia, un destello, un segundo elemento que se inclina). Apoya sin competir: más pequeña, más tenue, un poco más tarde.
- **Seguimiento y superposición (follow-through)**: las partes blandas o colgantes llegan después de la parte principal (la cola, la sombra, el subtítulo del título).
- **Compresión y estiramiento (squash & stretch)** moderado en objetos "vivos": `scaleY 0.85 / scaleX 1.12` al aterrizar. Conserva el volumen aproximado.
- **Arcos**: movimientos curvos se sienten naturales; al animar de un punto a otro, añade un pequeño desvío (`x` e `y` con curvas distintas) en vez de línea recta.

## 5. Jerarquía visual y texto legible en móvil

El teléfono se ve a 30–40 cm y con el pulgar tapando parte de la imagen. Diseña para eso.

| Elemento | Mínimo recomendado (sobre 1080 px de ancho) |
|---|---|
| Texto principal / título | ≥ 110 px; ideal 130–200 px |
| Texto secundario | ≥ 64 px |
| Cifras y datos clave | ≥ 220 px |
| Texto "pequeño" cualquiera | nunca < 48 px |
| Palabras por pantalla | 1–5 (máx. 7 si es una frase continua de lectura rápida) |
| Líneas por bloque | ≤ 3 |

- **Contraste**: razón ≥ 4,5:1 entre texto y fondo (≥ 7:1 para el texto principal). Sobre imágenes o fondos con variación: contorno (`-webkit-text-stroke` o `text-shadow` múltiple) o una placa de color detrás.
- Fuentes: solo las de `assets/fonts/fuentes.css`. Los titulares aguantan bien fuentes gruesas condensadas (Anton, Bebas Neue, Archivo Black, Poppins ExtraBold/Black); evita fuentes finas o muy decorativas para textos de más de dos palabras.
- Evita bloques largos de texto en varias líneas con lectura dispersa; respeta el orden de lectura y parte las frases en líneas cortas y equilibradas.
- Un color de acento para lo importante; no más de 3–4 colores activos en una escena (los de la paleta del estilo).

## 6. Composición vertical y zonas seguras

Lienzo 1080×1920. La zona segura **de las tres plataformas a la vez** está en `config/zonas_seguras.json` (`union`: `x` 60–890, `y` 290–1440; margen mínimo a los bordes: 40 px) y en el runtime como `VM.zona`. La interfaz de TikTok, Reels y Shorts tapa arriba (nombre, pestañas), abajo (descripción, música, botones) y a la derecha (like, comentarios, compartir).

Regla de centrado (contratos §5.4): **todo se centra en el lienzo, x = 540**; la zona segura solo limita el texto y lo imprescindible.

- **Arte, personajes, objetos y animación principal**: centrados en x = 540 y pueden ocupar todo el ancho del lienzo (0–1080). No los centres en la zona segura (x ≈ 475): se verían corridos a la izquierda en el teléfono.
- **Texto**: centrado en x = 540 (`left: 190px; width: 700px; text-align: center`, o `left: 50%` con `translateX(-50%)`) y con ancho máximo de 700 px (x de 190 a 890), que es lo que cabe en `VM.zona` con esa simetría. Si una palabra no cabe, baja el tamaño de letra o parte en líneas; no ensanches el bloque.
- Todo texto y todo elemento que no pueda quedar tapado va dentro de `VM.zona` y lleva el atributo `data-importante`. El chequeo de zonas mide esos elementos y todos los nodos de texto visibles.
- Los **fondos** sí cubren los 1080×1920 completos; los elementos decorativos y el arte pueden salir de la zona segura.
- Vertical: texto e imprescindibles entre y = 290 y 1440; el centro de atención natural es el tercio superior-medio (y ≈ 600–1000). Evita poner el foco bajo y = 1100.
- **Franja de subtítulos libre**: los subtítulos se queman después, centrados en `subtitulos.posicion_y` (1300 por defecto) con ±110 px de margen (≈ y 1190–1410). No pongas ahí texto ni elementos importantes. Si una escena necesita ese espacio, cambia `posicion_y` en `instrucciones.json`, no dibujes subtítulos en la escena.
- **Subtítulos sin cajas**: los subtítulos van como texto con contorno, nunca dentro de cajas, recuadros ni pastillas (para destacar, color o peso).
- Composición en profundidad: fondo (cubre todo, vivo), medio (el elemento protagonista), primer plano (acentos, partículas). La separación por capas permite parallax y mejora la lectura.

## 7. Planificar una escena: tabla de beats

Antes de escribir código, para cada escena escribe qué pasa y cuándo, anclado a la voz:

| t (s) | Evento | Ancla |
|---|---|---|
| 0,00 | Cuadro inicial ya compuesto: fondo vivo + título parcial | `t = 0` |
| 0,00–0,35 | Entra el título (`back.out`) | inicio |
| ≈ 1,10 | Golpe de cámara + chispas | `VM.cue("azul")` |
| ≈ 2,40 | Cambia el texto de pantalla | `VM.cue("pero")` |
| hasta el final | Deriva suave de cámara | `VM.duracion` |

Comprueba: ¿hay un evento al menos cada 1–2 s? ¿Algún tramo estático > 1,5 s? ¿El último evento deja movimiento sostenido hasta el final?

## 8. Errores típicos del render cuadro a cuadro

El render avanza el tiempo de a un cuadro y captura; no corre en tiempo real. Lo que depende del reloj del navegador falla.

| Error | Síntoma | Corrección |
|---|---|---|
| `setTimeout`, `setInterval`, `requestAnimationFrame` | Nada se mueve o salta al azar | Línea de tiempo `VM.tl` o `VM.onFrame` |
| `Date.now`, `performance.now` | Valores distintos en cada captura | Usar `t` que entrega el runtime |
| `Math.random()` sin semilla | Cada captura (y cada cuadro) cambia | PRNG con semilla (receta de partículas) |
| `transition:` de CSS | Se salta o queda a medias | Animar con GSAP o `@keyframes` |
| `<video>`, `<audio>`, imágenes o fuentes remotas | Vacíos o error | Todo local o SVG en línea |
| Acumular estado en `onFrame` con `dt` (`x += v * dt`) | El resultado depende de cuántos cuadros se rindieron; salta al reposicionar | Calcular posición como función pura de `t` |
| `tl.from()` sobre un elemento con CSS inicial distinto | Parpadeo en el primer cuadro | `fromTo` explícito o fijar el estado inicial con `gsap.set` dentro de `tl` en la posición 0 |
| `repeat: -1` sin `yoyo` o con `onRepeat` que muta | Deriva entre cuadros | Repetición determinista (`repeat` finito o fórmula con módulo sobre `t`) |
| Fuentes que no cargaron | Texto con tipografía de respaldo | Esperar a `VM.listo()` solo cuando todo esté construido; usar fuentes de `fuentes.css` |
| Filtros muy pesados (`blur` grande, `drop-shadow` en cientos de elementos) | Render lento | Reducir radio, agrupar, usar sombras en el contenedor |
| `will-change`/`transform` anidados que cambian el origen | Elemento "salta" | Fijar `transform-origin` y `transform` con GSAP (`xPercent`, `transformOrigin`) |
| Elemento fuera de `VM.zona` sin intención | Hallazgo de zonas | `.\vm.cmd zonas` y mover el elemento |

## 9. Autocontrol con `hoja` y `zonas`

Antes de dar por terminada una escena:

```
.\vm.cmd hoja <video> N --t 0,<después de cada VM.cue importante>,<fin - 0.05>
.\vm.cmd zonas <video> --escena N
```

Mira la hoja (una sola imagen reducida en `revision/hojas/`, con las áreas no seguras superpuestas y el
segundo de cada cuadro). Para un detalle fino, `.\vm.cmd fotograma <html> --t S -o <scratch>/x.png --zonas`.

## 10. Lista de verificación final

- [ ] `t = 0` muestra un cuadro compuesto, no vacío.
- [ ] Hay un cambio visual al menos cada 1–2 s; ningún tramo estático > 1,5 s.
- [ ] Un solo foco en cada momento; jerarquía clara.
- [ ] Los eventos clave están anclados con `VM.cue()`/`VM.fin()`, no con segundos fijos.
- [ ] Hay movimiento hasta el último cuadro (`VM.duracion`).
- [ ] Texto ≥ 64 px (principal ≥ 110 px), contraste ≥ 4,5:1, ≤ 5 palabras por pantalla.
- [ ] Arte y animación principal centrados en x = 540; texto centrado en 540, ≤ 700 px de ancho, dentro de `VM.zona` y marcado con `data-importante`; franja de subtítulos (±110 px de `posicion_y`) libre; fondo cubre 1080×1920.
- [ ] Sin `setTimeout`, `setInterval`, `requestAnimationFrame`, `Date.now`, `performance.now`, `Math.random` sin semilla, `transition:`, `<video>`, `<audio>`, recursos remotos.
- [ ] Fuentes solo de `assets/fonts/fuentes.css`.
- [ ] `VM.listo()` llamado al final de la construcción.
- [ ] Revisados los PNG de `t = 0`, mitad y final con `--zonas`; `.\vm.cmd zonas` sin hallazgos.
- [ ] Coherencia de §11: una sola lógica de luz, orden de construcción físico, uniones reales, nada
      suelto ni atravesado, figuras en armonía, anatomía sin primitivas, cámara y texto centrados en lo que
      importa.

## 11. Coherencia de lo que se dibuja (todo estilo y formato)

Lo que se ve tiene que poder existir. Estas reglas valen para cualquier estilo (2D, 3D, papel, pixel,
motion graphics) y las revisa quien anima antes de entregar, mirando la hoja de cada escena.

1. **Control de luz.** Cada plano tiene una lógica de luz decidida antes de animar: de dónde viene la
   luz principal (dirección y altura), si hay relleno o contraluz, y qué emite luz. Todas las sombras
   (propias, proyectadas, de contacto) caen hacia el mismo lado y coinciden con el sombreado de las
   caras; ningún objeto aparece iluminado desde una fuente que no existe; cada objeto apoyado lleva su
   sombra de contacto. En 2D también: el lado claro y el oscuro de todas las figuras es el mismo.
2. **Orden de construcción físico.** Lo que sostiene aparece antes que lo sostenido: suelo → cimientos →
   muros → techo → objetos apoyados. Nada se materializa en el aire antes que su apoyo, y lo que cae
   cae sobre algo.
3. **Uniones reales.** Lo que une dos cosas las une de verdad: la cinta adhesiva cruza el borde del
   papel y se apoya en la superficie (mitad y mitad), la chincheta atraviesa el papel, la bisagra está
   en la línea de pliegue, el cable entra en el enchufe. La unión se mueve con lo que sujeta.
4. **Nada suelto ni atravesado.** Todo elemento está apoyado, colgado o conectado a algo con sentido.
   Las piezas no se atraviesan entre sí: en 3D, separación mínima entre capas, `renderOrder` o
   `polygonOffset` contra el parpadeo (z-fighting), y radios de giro planificados para que nada cruce a
   otra pieza al moverse.
5. **Armonía.** Todas las figuras de un video comparten el mismo sistema de dibujo: grosor de trazo (o
   ninguno), número de tonos de sombreado, nivel de detalle, redondeo de esquinas, perspectiva y escala
   relativa. Una figura con otro sistema se rehace, no se deja.
6. **Anatomía y objetos reconocibles.** Las partes del cuerpo (manos, dedos, caras, articulaciones) nunca
   se representan con primitivas sueltas: un cilindro cortado no es un dedo. Se modelan con forma
   reconocible o no se muestran de cerca. Lo mismo con objetos que el espectador conoce bien.
7. **Encuadre que sigue la acción.** El sujeto queda centrado en x = 540 durante todo el plano (mídelo
   en la hoja, no lo supongas); si algo crece, se desplaza o se construye, la cámara lo sigue y termina
   mirándolo. El texto se centra por su caja medida (ancho real del texto o un contenedor de ancho fijo
   centrado con `text-align: center`), nunca por un desplazamiento calculado a ojo.
8. **Ningún efecto de relleno.** Ondas, anillos, destellos o partículas solo si comunican algo (un
   impacto, una señal, una explosión real). Un bloque que se asienta se asienta: resorte y sombra de
   contacto, no ondas expansivas.
9. **Color y tipografía del proyecto.** Los colores y fuentes salen de `instrucciones.json`
   (`estilo.paleta`, `estilo.fuentes`), no de los componentes del estilo, que son ejemplos.
