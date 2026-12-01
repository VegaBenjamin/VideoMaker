---
name: motion-graphics
description: Técnica general de motion graphics para incorporar en cualquier video (historias, explicaciones, datos, productos) cuando una escena lo pide: física de resortes con sobrepaso y asentamiento (motor/vm-resorte.js), rig de cámara virtual que nunca se detiene (dolly desde macro, latigazos, zambullidas en Z, deriva con paralaje), continuidad de dirección entre planos y un repertorio de mecánicas (punto que se vuelve esfera y rebota, texto que sale de detrás de un objeto, órbitas, cinta vertical con lista enlazada, rodillo tipo selector, estallido radial y vórtice, túnel en Z, odómetro, morfismo de contenedor, iris, cierre en espejo) con tiempos y recorridos concretos. Úsala al diseñar o animar escenas con tipografía cinética, interfaz, listas, cifras, tarjetas o transiciones gráficas, y al revisar si un movimiento se siente fluido; complementa a principios-animacion, animacion-cinematografica y al estilo elegido.
---

# Motion graphics: cómo se mueven las cosas

Reparto: reglas técnicas del render, legibilidad y retención → principios-animacion; dirección de plano, cámara, luz y continuidad → animacion-cinematografica; resortes, cámara virtual y mecánicas gráficas → motion-graphics. Al animar se usan juntas.

Esta skill no es un estilo ni una plantilla de video: es **técnica de movimiento**. Lo que hace que un
motion graphic se sienta profesional no está en un cuadro, sino entre cuadros: cómo arranca un
elemento, cuánto se pasa, cómo se asienta, hacia dónde se va la cámara y cómo lo que sale empuja a lo que
entra. Se aplica dentro de cualquier estilo (la paleta, la tipografía y la estética las pone el estilo
del video y, en productos, la marca); aquí está la dinámica.

Cuándo usarla: siempre que una escena tenga texto que entra y sale, cifras, listas, pasos, tarjetas,
interfaz o una transición gráfica. En una historia cinematográfica puede aparecer de forma puntual (un
dato que cuenta, una zambullida como transición, un iris); en una explicación o un video de producto
puede ser el lenguaje principal. Si el instructivo del usuario o el estilo dicen otra cosa, mandan ellos.

Referencias privadas (no versionadas, si existen en este equipo): `referencias/` contiene la skill
externa de origen y una implementación en Remotion (`LaunchFilm.tsx`) de varias mecánicas; sirve para
ver la coreografía exacta, nunca para copiar sus textos ni marcas. No se lee salvo que el usuario lo pida.

## 1. Física: resortes, no curvas genéricas

Casi todo lo que entra lo hace con un **resorte**: acelera, se pasa un poco y se asienta. Eso da peso y
vida; un `power2.out` genérico en todo se ve plano. `motor/vm-resorte.js` reproduce la física de un
resorte amortiguado (la misma de `spring()` de Remotion) y la entrega como curva de GSAP con su
duración propia:

```html
<script src="../../../motor/vm-resorte.js"></script>   <!-- después de GSAP -->
```
```js
const r = R("titular");                         // o resorte({rigidez, amortiguacion, masa})
VM.tl.fromTo(el, {y: 60, opacity: 0}, {y: 0, opacity: 1, duration: r.duracion, ease: r.ease}, t);
const fin = tras(r, t);                          // instante en que ya se asentó, para encadenar
// varias propiedades atadas a un mismo resorte (radio, escala y opacidad) van en el mismo tween
```

| `R(nombre)` | Rigidez / amortiguación / masa | Asienta en | Sobrepaso | Para |
|---|---|---|---|---|
| `titular` | 260 / 22 / 0,9 | 0,54 s | 4 % | Titulares y palabras |
| `tarjeta` | 220 / 19 / 0,85 | ~0,6 s | ~6 % | Tarjetas, paneles, interfaz |
| `interruptor` | 340 / 20 / 0,7 | 0,45 s | 7 % | Interruptores, botones, chasquidos |
| `latigazo` | 310 / 26 / 0,85 | ~0,4 s | ~1 % | Saltos de cámara |
| `dolly` | 180 / 24 / 1 | 0,58 s | 0 % | Acercamientos y alejamientos de cámara |
| `extrusion` | 250 / 23 / 1 | ~0,6 s | ~2 % | Texto que sale de detrás de algo |
| `caida` / `rebote` | 260 / 14 / 0,9 · 280 / 16 | 0,8 s | 18–20 % | Objetos que caen y rebotan |
| `cinta` / `punto` / `rodillo` | 260–280 / 24 | ~0,5 s | ~2 % | Cintas, indicadores, selectores |
| `estallido` | 220 / 18 / 1 | 0,72 s | 9 % | Elementos que salen disparados |
| `morfismo` / `cierre` | 240 / 22 · 230 / 22 | ~0,6 s | ~4 % | Cambios de forma, cierres |

Reglas de uso:
- Más amortiguación = menos rebote (cámara, cintas); menos amortiguación = más juguetón (caídas,
  objetos pequeños). La rigidez fija la rapidez. No estires la duración de un resorte para «encajar»
  un tiempo: mueve su inicio.
- `ZAMBULLIDA` (Bézier 0,7, 0, 0,84, 0) acelera hasta el final: para zambullirse en un objeto y cortar
  en el pico de velocidad. `power3.out` para desplazamientos de cámara sin rebote. `none` solo en
  derivas continuas, escritura y ciclos.
- Lo que depende del tiempo de forma continua (flotación, ondas, órbitas, túneles) se calcula en
  `VM.onFrame` a partir del tiempo, nunca con relojes ni azar sin semilla.

## 2. Cámara virtual

Todo el contenido vive en un «mundo» (`#mundo`) y la cámara es su transformación inversa:
`translate(-camX, -camY) scale(camZoom)` con origen en el centro del lienzo (540, 960). Animar la
cámara, no cada objeto, da coherencia: todo se mueve junto, con paralaje si cada capa multiplica el
desplazamiento (×0,85 fondo, ×1 medio, ×1,15 frente).

- **Dolly desde macro:** abrir a escala 3,2–3,6 sobre un detalle (las primeras letras que se
  escriben, un botón, un número) y alejarse a escala 1 con `dolly`; la escena se revela al abrirse.
- **Latigazo:** saltar de un elemento a otro en ~0,3 s con `latigazo` y desenfoque 0 → 6 → 0 px
  durante el salto (el render suma además desenfoque de movimiento).
- **Zambullida en Z:** escalar el objeto central 1 → 14 en 0,26 s con `ZAMBULLIDA` y cortar en el
  pico de velocidad, ya con el color del plano siguiente.
- **Deriva:** en todo sostén, la cámara sigue moviéndose: diagonal lenta (~180 px/s en x, ~65 px/s en
  y en un lienzo amplio; en un plano cerrado, escala 1 → 1,04) o rotación orbital.

## 3. Continuidad y ritmo

- **Impulso direccional:** lo que sale hacia arriba hace entrar lo siguiente desde abajo por el mismo
  eje; si la cámara salta a la derecha, lo nuevo viene de la derecha. El ojo sigue la inercia.
- **Nada quieto más de 1,5 s:** en los sostenes hay deriva, órbita, desplazamiento interno o un ciclo
  (onda, flotación).
- **Un protagonista por beat**; el resto acompaña con menos opacidad o escala.
- Un cambio fuerte cada 2,5–3,5 s y micro-movimiento constante entre medio; los golpes (impacto,
  interruptor, cifra que llega) caen en la palabra con `VM.cue`.
- Transiciones gráficas en vez de fundidos: zambullida, corte en pico de velocidad, vórtice que apila
  y corta, morfismo de la forma actual a la siguiente, iris.

## 4. Repertorio de mecánicas

Cada mecánica es una trayectoria en el tiempo. Los valores son los de la referencia, ya pasados a
1080×1920; escala los recorridos si tu composición es más pequeña, no los resortes.

**Punto → esfera con rebote (y cierre en espejo).** Zoom al punto final de una frase: escala 1 → 16 en
0,62 s con `ZAMBULLIDA` y `transformOrigin` exactamente en el punto; el resto del texto se desvanece en
0,35 s. Corte: el punto ya es una esfera (círculo de 56 px que crece y gana brillo especular en 0,25 s
hasta ~240 px) que cae `y −240 → 0` con `caida` dejando una estela curva que se desvanece; al tocar
suelo, aplastamiento `scaleX 1,18 / scaleY 0,82` un instante, rebote con `rebote` y 16 partículas
radiales. Al final de un video, el último contenedor se encoge con `morfismo` hasta esa esfera y la
esfera hasta el punto: termina donde empezó. Sirve como gancho, separador de capítulos o remate.

**Extrusión: texto que sale de detrás de un objeto.** El objeto (esfera, ícono, foto) se corre
~340 px en 0,5 s `power3.out`; 0,17 s después, el texto, dentro de un contenedor `overflow: hidden`
cuyo borde coincide con el borde del objeto, se desliza de −105 % a 0 % con `extrusion`. Sale igual,
hacia atrás, en ~0,4 s. Variante: un ícono o miniatura animada insertada entre dos palabras.

**Escritura con cursor y envío.** Letras a ritmo constante (~15 por segundo, `none`), cursor que
parpadea cada 0,4 s; al «enviar», el contenedor se comprime 1 → 0,92 → 1,04 en 0,17 s + 0,22 s. Combina
con el dolly desde macro.

**Constelación con latigazos.** 3–4 tarjetas en coordenadas del mundo alrededor de un ancla (en
vertical, en zigzag); la cámara salta de una a otra con `latigazo`; junto a la activa encaja una cifra
grande y dentro de ella corre su micro-animación. Para recorrer partes, ejemplos o argumentos.

**Órbita con profundidad.** Insignias en elipse alrededor de un objeto que rota: escala ×1,25 delante,
×0,65 y opacidad baja detrás, cambiando el orden de capa al cruzar el horizonte. Íconos en varios
planos alrededor de un objeto que sube; el plano más cercano con blur leve.

**Cinta vertical con lista enlazada.** Una lista (inactivos en gris, el activo en tinta y corrido
+12 px) con un punto indicador de 22–24 px que baja de fila en fila con `punto`; al lado o debajo, una
tarjeta por ítem: la nueva entra desde `+100 %` mientras la anterior sale a `−100 %`, a la vez, con
`cinta`. ~1,75 s por ítem, y dentro de cada tarjeta movimiento secundario (contenido que se desplaza
−18 px, una barra de onda de 18 barras `|sin((t·60 + i·6)/10)|` que se va llenando, ítems escalonados).
Para pasos, capítulos, opciones o funciones.

**Rodillo tipo selector.** Columna de 6+ ítems (filas de 76–82 px) junto a un punto fijo; cada
0,42–0,46 s un impulso de `rodillo` sube una fila. El centrado va en tinta y escala 1; los demás pierden
opacidad (1 − 0,36·|d|, mínimo 0,1), escala (1 − 0,05·|d|) e inclinan `rotateX` según la distancia.
Para enumeraciones rápidas («hace esto, esto y esto»).

**Estallido radial y vórtice.** Un disparador (interruptor de 196×108 px cuya perilla de 84 px viaja
88 px con `interruptor`; el riel cambia de color cuando el resorte cruza 0,5) libera 12 elementos desde
detrás del centro: radio 0 → ~740 px (en vertical, elipse ≈ 520 × 880), escala y opacidad 0 → 1, todo
con el mismo `estallido`; después flotan en gravedad cero (±10 px, periodo ~2,3 s, desfasados).
Vórtice inverso antes de un corte: giran +110° alrededor del centro mientras el radio va 640 → 0 y la
escala 1 → 0,15 en 0,3 s. Variante de rejilla: una baldosa 1×1 se expande a 1×3 y luego a una grilla
de 2 filas con `morfismo`. Para «de una cosa salen muchas» y para reunir antes de concluir.

**Túnel en Z con cifra u odómetro.** 14 tarjetas translúcidas nacen en el centro a escala 0,15 y pasan
junto a la cámara a escala 2,2–2,4 (radio 40 → 980 px), cada una en un ciclo de ~1,67 s desfasado,
opacidad 0 → 0,65 → 0,65 → 0. En el centro la cifra sube en ~1,9 s con salida cúbica, o como
odómetro: cada dígito es una tira 0–9 en una ventana de 120 px que se desplaza `−dígito·120 px`, con
0,033 s de desfase por columna de derecha a izquierda. Para escala, velocidad, cantidades.

**Morfismo de contenedor.** Un mismo contenedor cambia de proporción con `morfismo` (ancho → alto →
cuadrado, o tarjeta → pantalla → círculo) mientras una barra de progreso avanza durante toda la
secuencia; las etiquetas cambian cuando el resorte cruza 0,5.

**Iris y cambio de luz.** El plano se cierra contrayéndose en un rectángulo redondeado hacia el centro.
En plano fijo, la luz pasa de día a noche mientras el texto voltea.

**Cierre con logotipo o título.** El conjunto entra a escala 1,2 → 1 con `cierre`; el título sale de
−100 % → 0 desde detrás de su ícono a los 0,47 s; la línea secundaria sube 20 px → 0 con opacidad a
los 0,92 s.

## 5. En formato vertical

La referencia de estas mecánicas es horizontal: lo que allí va lado a lado aquí se apila (lista o
titular arriba, en y 330–700; protagonista en y 760–1380), centrado en x = 540. El texto informativo
queda en x 190–890 e y 290–1440 y no baja de 64 px mientras se mueve; los elementos decorativos
(estallido, túnel, constelación) pueden ir a sangre. La franja de subtítulos queda libre.

## 6. Sonido

Cada mecánica tiene su golpe: `whoosh` en latigazos y zambullidas, clic en interruptores y escritura,
un golpe grave cuando algo cae y toca suelo, un brillo o `exito` en el cierre. El sonido marca el
instante de mayor velocidad o el impacto, no el inicio de la curva.

## 7. Revisar movimiento, no cuadros

Un cuadro aislado no dice si una animación funciona. Revisa con `.\vm.cmd hoja <video> N --t …` eligiendo
instantes dentro de cada resorte: arranque, pico de sobrepaso, asentamiento, y en los cortes el cuadro
anterior y el posterior. Comprueba que: la dirección de salida y la de entrada coinciden; nada queda
quieto más de 1,5 s; el sobrepaso se ve (si no, el resorte está mal aplicado); no hay saltos al empezar
un tween (estado inicial con `VM.tl.set(..., 0)`). Ante la duda, mira el MP4 de la escena.

## 8. Ejemplos

`ejemplos/` tiene demostraciones de las mecánicas (HTML del motor, 1080×1920) para leer y adaptar:
- `punto-esfera-extrusion.html`: punto → esfera con caída, rebote y partículas, y extrusión de texto.
- `cinta-lista.html`: lista con punto indicador y cinta vertical de tarjetas con movimiento interno.
- `estallido-rodillo.html`: interruptor que dispara el estallido radial y rodillo tipo selector.

Míralos con `.\vm.cmd fotograma .claude/skills/motion-graphics/ejemplos/<archivo> --t S` en uno o dos instantes, no en muchos PNG.
