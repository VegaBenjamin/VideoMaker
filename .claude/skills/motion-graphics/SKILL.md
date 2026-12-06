---
name: motion-graphics
description: Principios de motion design para que todo movimiento se vea fluido, con peso y con causa, no robótico - curvas por uso (expo.out en entradas, power4.in en salidas, nunca bounce ni elastic), duraciones y tiempos (entradas < 0,8 s, escalonado total < 0,5 s, salida 50–75 % de la entrada, pausa entre acción y resultado), solape, estela direccional, cámara virtual viva, causalidad (nada de bucles ociosos), sensación de cada movimiento, costuras espejadas entre escenas, texto en movimiento con la voz y sonido en el mismo cuadro. Úsala siempre que animes algo en cualquier estilo (texto, cifras, listas, interfaz, objetos, cámara, transiciones) y al revisar si un movimiento se siente fluido; para el formato «motion» (lanzamientos, motion design de interfaz y tipografía) remite a estilos/motion y al kit motor/vm-motion.js.
---

# Motion: principios de motion design

Reparto: render, legibilidad y retención → `principios-animacion`; plano, luz y continuidad →
`animacion-cinematografica`; **cómo se mueve cada cosa** → esta skill. El estilo elegido fija su vocabulario y
manda sobre estos valores por defecto. Lo robótico tiene tres causas: velocidad constante, todo a la vez y nada
con peso ni causa. Antes de animar, elige la sensación (§8) y el motivo de cada movimiento.

## En VideoMaker

- Todo es función de t: GSAP en `VM.tl` con posición explícita, `VM.onFrame`, o el kit `VMMotion`
  (`motor/API.md` §9), que ya trae curvas, duraciones, estela y cámara con estos valores.
- Resortes: `R("titular")`, `resorte({rigidez, amortiguacion, masa})` (`motor/API.md` §7).
- El render integra subcuadros (obturador 180°); la estela direccional del kit agrega lo que el obturador no ve
  en latigazos y barridos. En 3D, `V.post.movimiento`.
- Con voz, los golpes caen en `VM.cue("palabra")`; los `sfx` de `instrucciones.json` en el mismo instante.

## 1. Reglas de oro

1. Nunca `linear` salvo progreso real, rotación continua o marquesina.
2. Nada arranca a la vez: escalonado u solape en todo grupo.
3. Entrar rápido y frenar largo; salir más rápido (50–75 % de la entrada) y acelerando.
4. Un protagonista por momento; el resto acompaña con menos amplitud.
5. Cada movimiento es **consecuencia** de otro o explica algo (guía la mirada, muestra un cambio, da respuesta).
   Sin bucles ociosos (flotar, respirar, girar por girar): solo la deriva de cámara y fondo se mueve sola.
6. Anima `transform` y `opacity` (y `filter` de desenfoque); nunca width/height/top/left en tiempo real.

## 2. Curvas por uso

| Uso | GSAP | Nota |
|---|---|---|
| Entrada de elemento | `expo.out` | 70 % del recorrido en 3–4 cuadros, frena largo |
| Texto que entra | `power3.out` / `expo.out` | con máscara y desenfoque que se resuelve |
| Salida | `power4.in` | acelera hasta irse; corta en movimiento |
| De A a B en pantalla | `power2.inOut` | cursor, piezas que cambian de sitio |
| Cámara (empuje, retroceso) | `power3.inOut` / `expo.inOut` | macro → retroceso |
| Latigazo, costura | `power4.inOut`; `power4.in` → `power4.out` | espejadas a ambos lados del corte |
| Énfasis pequeño | `back.out(1.4–1.7)` | solo chips, chequeos, interruptores |
| Deriva | `sine.inOut` | 1 → 1,05 en las pausas |

Prohibidos `bounce` y `elastic` (se ven baratos); en objetos físicos de historias, un resorte real con
amortiguación ≥ 14. El rebote nunca va en bloques grandes ni en texto.

## 3. Duraciones y tiempos

| Elemento | Duración |
|---|---|
| Micro-respuesta (toque, interruptor) | 120–200 ms |
| Pieza pequeña (chip, ícono) | 200–350 ms |
| Tarjeta, panel, titular | 360–600 ms (entradas siempre < 800 ms) |
| Salida | 50–75 % de su entrada (200–300 ms) |
| Latigazo | 300–450 ms |
| Empuje o retroceso de cámara | 600–800 ms |
| Pausa entre acción y resultado | 0,3–0,75 s (el clic, luego lo que cambia) |

- Escalonado 2–5 cuadros (67–170 ms) entre unidades; **total del grupo < 500 ms**. Letras: 1–2 cuadros.
- Más distancia ≈ +30 % de tiempo por cada doble de recorrido, no proporcional.
- En vertical todo va ≈ 20 % más rápido que en web (salvo la cámara lenta de las historias).
- Ritmo variable: beats de 1,2–1,6 s alternados con 2,5–3,5 s; nunca un evento cada 1–1,5 s fijo.

## 4. Solape y escalonado

- Posición primero; escala y rotación 60–120 ms después; opacidad en el 50–60 % del recorrido.
- Lo secundario (sombra, etiqueta, color de la palabra clave) llega 2–4 cuadros después del cuerpo.
- La salida de un beat se superpone ≈ 50 % con la entrada del siguiente.
- Escalona desde el elemento que origina la acción o desde el centro, no siempre de izquierda a derecha.

## 5. Estela (desenfoque de movimiento)

- Solo en el pico de velocidad y en la dirección del movimiento; a velocidad 0, cero.
- Barridos y latigazos: estela de 1–1,5 anchos del objeto en el pico (el kit la calcula por velocidad).
- Texto que entra: `blur(10–14 px) → 0` en 3–6 cuadros con subida corta; nunca blur gaussiano uniforme como entrada de bloques grandes.
- Un salto (corte dentro del plano) no lleva estela.

## 6. Cámara viva

- Siempre hay cámara: deriva 1 → 1,05 en las pausas y 4–10 px/s de paneo.
- Macro 2,2–4x al detalle que se nombra, pausa, retroceso `expo.inOut` de 0,6–0,75 s.
- Zambullida en Z: escala hasta 3–14x con `power4.in` y corte en el pico.
- Latigazo de 0,3–0,45 s entre regiones del mundo; seguimiento con 80–150 ms de retraso.
- Profundidad: fondo al 15–50 % de la velocidad del primer plano; piezas desenfocadas delante a 1,5–2x.
- Temblor solo en impactos: 2–6 px, 150–250 ms, amortiguado.

## 7. Causalidad

Cada cambio tiene causa visible: el cursor hace clic → 3–5 cuadros → el interruptor se enciende → la fila nueva
entra → las de abajo se desplazan 3 cuadros después. Una pieza que entra empuja, la que sale deja sitio. Si
un movimiento no responde a nada ni anuncia nada, sobra.

## 8. Sensación

| Sensación | Receta |
|---|---|
| Ágil | 250 ms, `back.out(1.6)` en lo pequeño, `expo.out` en lo grande |
| Pesado | 450 ms `power3.in`, aplastamiento 80 ms (0,85/1,15), temblor 4 px |
| Calma | 900–1200 ms `sine.inOut`, sin estela |
| Premium | 600–700 ms `expo.out`, recorrido corto (20–40 px), desenfoque que se resuelve |
| Urgente | 150 ms, cortes secos, temblor |

Nómbrala en `visual.descripcion` de cada escena.

## 9. Costuras entre escenas

Los archivos de escena se unen por corte; la transición se dibuja a ambos lados:

- Salida y entrada con **el mismo eje, dirección y velocidad**, curvas espejadas (`power4.in` → `power4.out`,
  misma duración y distancia) y el corte con ambos lados en movimiento.
- Un **portador** que cruza: un objeto, un color o un punto que termina A y empieza B en la misma posición y tamaño.
- Una dirección dominante por video; 2–3 tipos de costura repetidos; nunca fundido cruzado ni a negro.
- El fondo sigue continuo a través del corte (depende del segundo del video, no del de la escena).
- Cambio de acto: el fondo entero cambia de color en el corte o en mitad de un latigazo.

## 10. Texto en movimiento

- Por palabra o línea con máscara; con voz, cada palabra clave en su `VM.cue` (±1 cuadro).
- La palabra clave cambia a un color de acento sólido 2–4 cuadros después (sin degradado multicolor).
- Escritura: 25–45 ms por carácter con ritmo irregular, pausa de 150–250 ms antes de la palabra importante,
  cursor que parpadea cada 530 ms (función de t).
- Salida: sube y se desenfoca en 200–300 ms, o sale de golpe con el corte; nunca desaparece quieta.

## 11. Sonido

Cada acción visible suena en el mismo cuadro o 1–2 antes: latigazo, aterrizaje, clic, tecleo, golpe grave. Un
`prompt` distinto por objeto y acción (nunca el mismo whoosh cinco veces).

## Formato motion

Si el pedido es «estilo motion», motion graphics, un lanzamiento o una presentación de producto, se usa el
estilo `estilos/motion/` (lineamiento, componentes dorados y hojas de ejemplo) y se ensambla con el kit
`motor/vm-motion.js`: sistema de diseño (`tokens`), mundo continuo con cámara (`escenario`), costuras, texto,
cifras, piezas de interfaz y fondos vivos. Producto real (logo, capturas, marca): `producto.md`.

## Checklist

- Ninguna curva `linear`, `bounce` ni `elastic`; entradas < 800 ms; salidas más cortas; escalonado < 500 ms.
- Cada movimiento tiene causa; no hay bucles ociosos; hay pausa entre acción y resultado.
- La cámara nunca está quieta y empuja hacia lo que importa; hay al menos un gran movimiento cada 3–4 s.
- Las costuras son espejadas (mismo eje, dirección y velocidad) y el corte cae en movimiento.
- La estela aparece solo en el pico de velocidad.
- Lo vi en la hoja (`.\vm.cmd hoja`) o a velocidad real y nada se siente robótico.
