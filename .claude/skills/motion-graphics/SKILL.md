---
name: motion-graphics
description: Principios de motion design para que las animaciones se vean fluidas y profesionales, no robóticas - curvas de easing por uso (expo.out en entradas, salidas más cortas), duraciones, keyframes superpuestos, desenfoque de movimiento, escalonado, cámara virtual viva, una sensación elegida para cada movimiento (ágil, pesado, calma, juguetón, premium, urgente), squash & stretch, transiciones entre escenas, texto en movimiento sincronizado con la voz y sonido en el mismo cuadro. Úsala siempre que animes algo en una escena (texto que entra y sale, cifras, listas, interfaz, objetos, cámara, transiciones) y al revisar si un movimiento se siente fluido; complementa a principios-animacion, animacion-cinematografica y al estilo elegido.
---

# Motion: principios de motion design

Basada en «MOTION.md · La biblia de motion para Claude», de Daniel García (@danig.ia), adaptada al
contrato de escenas de VideoMaker (`docs/contratos.md` §5).

Reparto: reglas técnicas del render, legibilidad y retención → principios-animacion; dirección de
plano, cámara, luz y continuidad → animacion-cinematografica; cómo se mueve cada cosa (curvas,
tiempos, peso, sensación) → motion-graphics. Al animar se usan juntas; el estilo elegido fija la
paleta, la técnica gráfica y su propio vocabulario de movimiento, que manda sobre los valores por
defecto de esta skill.

Las animaciones de IA se ven robóticas por tres motivos: todo se mueve a velocidad constante, todo
arranca a la vez y nada tiene peso. Esta skill corrige los tres. Antes de escribir una sola línea de
animación, decide qué sensación quieres transmitir (sección 8) y luego aplica el resto.

## En VideoMaker

- Todo se anima sobre `VM.tl` (GSAP) con posición explícita, o en `VM.onFrame((t) => …)`; nunca con
  reloj propio. Los nombres de curva de abajo son de GSAP y valen tal cual en `VM.tl`.
- Los resortes salen de `motor/vm-resorte.js`: `resorte({rigidez, amortiguacion, masa})` devuelve
  `{ease, duracion}` para usar en un tween (`VM.tl.to(el, {y: 0, duration: r.duracion, ease: r.ease}, t)`);
  `R(nombre)` trae preajustes (`motor/API.md` §7).
- El render ya aplica desenfoque de movimiento real por subcuadros (obturador 180°, 4 muestras,
  `config/videomaker.json`), y en 3D `V.post.movimiento`. El blur falso de la sección 5 se reserva
  para lo que el render no ve como movimiento: el «focus pull» del texto y los barridos.
- El tiempo de la voz manda: las entradas clave caen en `VM.cue("palabra")`.
- Los sonidos de la sección 12 se piden como `sfx` en `instrucciones.json` (con `prompt` en inglés
  para Stable Audio y `duracion`), en el instante del movimiento.

## 1. Reglas de oro (no negociables)

1. Nunca `linear` (`"none"` en GSAP) salvo en rotaciones infinitas, barras de progreso reales o
   marquesinas. Todo lo demás lleva curva.
2. Nada arranca a la vez. Si hay más de un elemento, hay desfase (stagger) u overlap.
3. Entrar rápido, salir más rápido. Las salidas duran ~70 % de las entradas.
4. Una sola cosa protagonista por momento. El resto acompaña con menos amplitud o se queda quieto.
5. Todo movimiento tiene un porqué: guiar la mirada, explicar un cambio o dar feedback. Si no cumple
   ninguno, sobra.
6. Anima propiedades baratas: `transform` (x, y, scale, rotate) y `opacity`. Evita animar width,
   height, top, left o box-shadow: además de caros, saltan de píxel en píxel en el render.

## 2. Curvas de easing (el 80 % del resultado)

| Uso | Curva | cubic-bezier | GSAP |
|---|---|---|---|
| Entradas de elementos (lo más usado) | outExpo | 0.16, 1, 0.3, 1 | `expo.out` |
| Entradas suaves, texto | outQuart | 0.25, 1, 0.5, 1 | `power3.out` |
| Salidas | inQuart | 0.5, 0, 0.75, 0 | `power3.in` |
| Movimiento de A a B en pantalla | inOutCubic | 0.65, 0, 0.35, 1 | `power2.inOut` |
| Cámara, transiciones grandes | inOutQuint | 0.83, 0, 0.17, 1 | `power4.inOut` |
| Botones, pops, confirmaciones | outBack | 0.34, 1.56, 0.64, 1 | `back.out(1.7)` |
| Objetos físicos (bolas, tarjetas que caen) | spring | — | `elastic.out(1, 0.5)` o resorte real |

- El 90 % de la sensación «premium» sale de usar `expo.out` en entradas: arranca muy rápido y frena
  muy largo.
- `back.out` solo en cosas pequeñas (iconos, píldoras, botones). En bloques grandes se ve barato.
- Resortes: rigidez 200–400, amortiguación 20–30, masa 1 (`resorte({rigidez: 300, amortiguacion: 24, masa: 1})`).
  Rebote visible solo en cosas ligeras.

## 3. Duraciones

| Elemento | Duración |
|---|---|
| Micro-feedback (tap, toggle) | 120–200 ms |
| Elementos pequeños (iconos, píldoras, chips) | 200–350 ms |
| Tarjetas, paneles, textos | 400–600 ms |
| Transiciones de escena, cámara | 600–1000 ms |
| Nada en una interfaz | > 1200 ms |

- Cuanto más grande es el objeto o más lejos viaja, más dura, pero nunca proporcional: el doble de
  distancia ≈ +30 % de tiempo.
- En video vertical todo va ~20 % más rápido que en web: el espectador decide en 1–2 s. (Excepción:
  la cámara de las historias, que respira más lento; ver animacion-cinematografica.)

## 4. Keyframes superpuestos (overlapping action)

Las cosas reales no mueven todas sus propiedades a la vez.

- Posición primero, escala y rotación después: arranca x/y, y scale empieza 60–120 ms más tarde y
  termina un poco después.
- Opacidad más corta que el movimiento: el fade dura ~50–60 % del desplazamiento (el objeto ya es
  visible mientras aún frena).
- Follow-through: las partes secundarias (sombra, etiqueta, brillo) llegan 40–80 ms después que el
  cuerpo principal.
- Usa el parámetro de posición (`"<0.08"`, `"-=0.3"`) en vez de encadenar animaciones una detrás de
  otra; el primer tween del grupo lleva posición absoluta o `VM.cue()`.

```js
const t0 = VM.cue("tarjeta");
VM.tl.from(card, { y: 60, duration: 0.6, ease: "expo.out" }, t0)
  .from(card, { scale: 0.92, duration: 0.7, ease: "expo.out" }, "<0.08")
  .from(card, { opacity: 0, duration: 0.3, ease: "power2.out" }, "<")
  .from(sombra, { opacity: 0, y: 20, duration: 0.6, ease: "expo.out" }, "<0.06");
```

## 5. Motion blur realista

El ojo ve desenfoque cuando algo va rápido. Sin él, todo parece stop-motion.

- El desenfoque va solo en el pico de velocidad y en la dirección del movimiento; a velocidad 0 es 0.
- Fórmula práctica para blur falso: `blur_px ≈ velocidad_px_por_cuadro × 0.4` (máx. ~25 px).
- En el DOM: `filter: blur()` animado junto al pico de la curva + leve `scaleX` (1.05–1.2) en la
  dirección del movimiento (stretch).
- En el video: el render ya integra subcuadros (obturador 180°); no dupliques con blur falso lo que
  ya se desplaza rápido.
- Textos que entran: `blur(12px) → 0` + `opacity 0 → 1` + `y 20 → 0` = el «focus pull» que se ve caro.

## 6. Movimiento escalonado (stagger)

- Desfase entre elementos: 40–80 ms (listas, letras, barras). Más de 120 ms se siente lento.
- Escalona desde el centro o desde el elemento que origina la acción, no siempre de izquierda a
  derecha.
- Muchos elementos (rejillas): stagger por distancia (`stagger: {grid: "auto", from: "center", amount: 0.6}`),
  con duración total máxima de ~600 ms.
- Letras de un titular: 20–35 ms por letra, o por palabras si el texto es largo.

## 7. Cámara virtual

Un plano quieto se siente diapositiva. Una cámara viva se siente película.

- Deriva constante: zoom lento de 1.00 → 1.04 durante toda la escena + paneo de 10–30 px.
- Push-in hacia lo que importa (`power2.inOut`, 0,6–1 s, escala 1.0 → 1.3/1.6).
- Seguimiento: si algo se escribe o se desplaza, la cámara lo sigue con 80–150 ms de retraso.
- Whip-pan para cambiar de escena: 250–400 ms, `power4.inOut`, con blur horizontal a pantalla
  completa en el centro.
- Temblor solo en impactos: 2–6 px, 150–250 ms, amortiguado. Nunca temblor continuo fuerte.
- Profundidad: el fondo se mueve al 30–50 % de la velocidad del primer plano (parallax).
- En DOM, la cámara es un contenedor (`#camara`) que envuelve el lienzo y se anima con scale/x/y; en
  3D, `V.plano([...])` con su `deriva` y `temblor` (`motor/API.md` §2.2).

## 8. Cada movimiento transmite una sensación

Decide la sensación antes de animar. Mismo objeto, distinta curva, distinto mensaje:

| Sensación | Cómo se mueve | Receta |
|---|---|---|
| Ágil / snappy | Llega rápido, frena en seco, un mini rebote | 250 ms, `back.out(2)` |
| Pesado / heavy | Cae acelerando, impacta sin rebote, aplasta (squash) y onda en el suelo | 450 ms `power3.in` + squash scaleY 0.8 / scaleX 1.2 80 ms + temblor 4 px |
| Calma / calm | Flota, curvas largas, sin rebote | 900–1200 ms, `sine.inOut` |
| Juguetón | Rebotes y overshoot generosos | `elastic.out(1, 0.4)` |
| Premium / lujo | Lento, poco recorrido, mucho blur en la entrada | 700 ms `expo.out`, recorrido 20–30 px |
| Urgente / alerta | Rápido, repetido, con temblor | 150 ms, 2–3 repeticiones |
| Robótico (evitar) | Velocidad constante, todo a la vez, sin peso | `linear`: justo lo que esta skill elimina |

Cuando escribas `instrucciones.json`, nombra la sensación de cada escena en `visual.descripcion`.

## 9. Squash & stretch (peso y vida)

- Objeto que acelera: se estira en la dirección del movimiento (scale 1.15 / 0.88).
- Al impactar: se aplasta (scale 0.8 / 1.2) durante 1–3 cuadros y recupera con resorte.
- Conserva el volumen: si estiras en X, comprimes en Y.
- No lo uses en textos ni en interfaz seria: solo en objetos «físicos» (bolas, iconos, mascotas).

## 10. Transiciones entre escenas

La unión entre archivos de escena es un corte; la transición se dibuja dentro de la escena (salida
al final de una, entrada al principio de la siguiente).

- Match cut: el objeto de la escena A se transforma en el de la escena B (bola → tarjeta → icono).
  Es la transición más elegante: termina A y empieza B con el objeto en la misma posición y tamaño.
- Corte duro en el golpe: cambio de fondo (oscuro ↔ claro) justo en una palabra clave o un golpe de
  sonido.
- Push / whip: la escena nueva empuja a la anterior en la dirección del movimiento.
- Nunca un fundido a negro de más de 200 ms en contenido corto.

## 11. Texto en movimiento

- Entra por palabras sincronizadas con la voz (±1 cuadro, con `VM.cue`), no por bloques.
- La palabra clave cambia de color o de tipografía (por ejemplo una serif cursiva) para destacar.
- Escritura tipo chat: 25–45 ms por carácter, pausa de 150–250 ms antes de la palabra importante,
  cursor que parpadea cada 530 ms (en función de `t`).
- Salida de texto: blur + subida ligera en 200–300 ms, nunca desaparecer de golpe sin motivo.

## 12. Sonido

- Cada acción visible lleva su sonido en el mismo cuadro: whoosh en desplazamientos, pop en
  apariciones, click en botones, tecleo al escribir, golpe grave en impactos pesados.
- Varía los sonidos: el mismo whoosh repetido 5 veces suena a ametralladora (pide `prompt` distintos).
- El sonido va 1–2 cuadros antes del impacto visual, nunca después (en `sfx`, `t` ≈ instante del
  impacto − 0,05 s).

## Checklist antes de entregar cualquier animación

- Ninguna animación usa `linear` (salvo las excepciones de la regla 1).
- Las entradas usan `expo.out` / `power3.out` y las salidas son más cortas.
- Hay stagger u overlap en todo grupo de elementos.
- El blur aparece solo en el pico de velocidad.
- La cámara respira (deriva) y empuja hacia lo importante.
- Cada movimiento tiene una sensación elegida (tabla 8).
- Solo se animan transform y opacity.
- Lo he visto a velocidad real (vista previa del HTML u hoja de la escena) y nada se siente robótico.
