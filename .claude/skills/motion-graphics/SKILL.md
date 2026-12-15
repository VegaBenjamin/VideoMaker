---
name: motion-graphics
description: Principios de motion design para que todo movimiento se vea fluido, con peso y con causa, no robótico - curvas por uso (expo.out en entradas, power4.in en salidas, nunca bounce ni elastic), duraciones y tiempos (entradas < 0,8 s, escalonado total < 0,5 s, salida 40–50 % más corta que la entrada, pausa entre acción y resultado), solape, estela direccional, cámara virtual viva, causalidad (nada de bucles ociosos), sensación de cada movimiento, costuras espejadas entre escenas, texto en movimiento con la voz y sonido en el mismo cuadro. Úsala siempre que animes algo en cualquier estilo (texto, cifras, listas, interfaz, objetos, cámara, transiciones) y al revisar si un movimiento se siente fluido; para el formato «motion» (lanzamientos, motion design de interfaz y tipografía) remite a estilos/motion y al kit motor/vm-motion.js.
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
3. Entrar rápido y frenar largo; salir 40–50 % más corto que la entrada y acelerando; una salida es un solo movimiento (nunca «desliza, para, sale»).
4. Un protagonista por momento; el resto acompaña con menos amplitud.
5. Cada movimiento es **consecuencia** de otro o explica algo (guía la mirada, muestra un cambio, da respuesta).
   Sin bucles ociosos (flotar, respirar, girar por girar): solo el mundo, la cámara y el fondo derivan solos;
   el texto héroe ya aterrizado queda quieto (sin escala lenta ni empuje tardío): el movimiento pasa al siguiente elemento.
6. Un solo momento orquestado por escena; lo demás acompaña. Nada nace desde `scale(0)` (0,9–0,95 + opacidad);
   lo que entra por un lado sale por ese lado.
7. Anima `transform` y `opacity` (y `filter` de desenfoque); nunca width/height/top/left en tiempo real.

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
| Salida de texto o pieza pequeña | `salidaSuave` (kit) | acelera sin latigazo; `power4.in` queda para latigazos y costuras |
| Picado, inclinación, caída de cámara | `colchon` (kit) | 82 % del recorrido en el 55 % del tiempo y frena largo |
| Pieza que se posa | `asentar` (kit) / `cola(3.4)` | sin rebasar; la cola dura más que el viaje |

La cola importa más que el arranque: un aterrizaje pierde 10–16 % de velocidad por cuadro (más brusco se ve angular);
semivida de 3–4 cuadros en piezas chicas, 4–7 en tarjeta o palabra, 8–14 en cámara.

Resortes por razón de amortiguación: 1,0 no rebota; 0,7–0,85 premium; 0,4–0,6 juguetón; < 0,3 caricatura. Posición y
tamaño pueden rebotar; opacidad y color nunca. Escala: interpola en log (`s0·(s1/s0)^p`), la lineal se ve lenta al crecer.

Prohibidos `bounce` y `elastic` (se ven baratos); en objetos físicos de historias, un resorte real con
amortiguación ≥ 14. El rebote nunca va en bloques grandes ni en texto.

## 3. Duraciones y tiempos

| Elemento | Duración |
|---|---|
| Micro-respuesta (toque, interruptor) | 120–200 ms |
| Pieza pequeña (chip, ícono) | 200–350 ms |
| Tarjeta, panel, titular | 360–600 ms (entradas siempre < 800 ms) |
| Salida | 40–50 % más corta que su entrada (200–300 ms) |
| Latigazo | 300–450 ms |
| Empuje o retroceso de cámara | 600–800 ms |
| Pausa entre acción y resultado | 0,3–0,75 s (el clic, luego lo que cambia) |

- Escalonado entre unidades: letras 1 cuadro, palabras 60–120 ms, ítems de lista 40–80 ms; **total del grupo < 500 ms**.
  Desigual, no de metrónomo: el primero un poco más largo (3, 2, 2, 2… cuadros) o comprimiendo hacia el final
  (9, 9, 7, 5, 4, 3); cada pieza dura ≈ 2× su intervalo para que las colas se solapen. Una lista a intervalo fijo se lee «cargando».
- Pulso de música: cuadros por pulso = fps·60/BPM; cada pulso se calcula desde su índice y se redondea (nunca sumar
  el pulso ya redondeado: a 128 BPM y 30 fps deriva 2 cuadros en 32). Corta al pulso, cambia el layout al compás.
  Con música: `.\vm.cmd musica <video>` tras la voz escribe `pulsos.js`; la escena lo carga y usa `VM.pulsos` /
  `VM.alPulso(t, 0.12)` para llevar cortes, golpes y `punetazo` al pulso real (`motor/API.md` §1). Con voz manda la palabra
  (`VM.cue`); al pulso van los cortes y golpes que no dependen de una palabra.
- Más distancia ≈ +30 % de tiempo por cada doble de recorrido, no proporcional.
- En vertical todo va ≈ 20 % más rápido que en web (salvo la cámara lenta de las historias).
- Ritmo variable: beats de 1,2–1,6 s alternados con 2,5–3,5 s; nunca un evento cada 1–1,5 s fijo.

## 4. Solape y escalonado

- Posición primero; escala y rotación 60–120 ms después; opacidad en el 50–60 % del recorrido.
- Lo secundario (sombra, etiqueta, color de la palabra clave) llega 2–4 cuadros después del cuerpo.
- La salida de un beat se superpone ≈ 50 % con la entrada del siguiente; cada elemento arranca al 30–50 % del anterior.
- Escalona desde el elemento que origina la acción o desde el centro, no siempre de izquierda a derecha.

## 5. Estela (desenfoque de movimiento)

- Solo en el pico de velocidad y en la dirección del movimiento; a velocidad 0, cero.
- Barridos y latigazos: estela de 1–1,5 anchos del objeto en el pico (el kit la calcula por velocidad).
- Tamaño: 6–12 px en piezas del tamaño de un texto, 15–20 px a cuadro completo, solo horizontal si el movimiento lo es; cortar en el cuadro más rápido.
- Texto que entra: `blur(10–14 px) → 0` en 3–6 cuadros con subida corta; nunca blur gaussiano uniforme como entrada de bloques grandes.
- Un salto (corte dentro del plano) no lleva estela.

## 6. Cámara viva

- Siempre hay cámara: deriva 1 → 1,05 en las pausas y 4–10 px/s de paneo.
- Macro 2,2–4x al detalle que se nombra, pausa, retroceso `expo.inOut` de 0,6–0,75 s.
- Zambullida en Z: escala hasta 3–14x con `power4.in` y corte en el pico.
- Latigazo de 0,3–0,45 s entre regiones del mundo; seguimiento con 80–150 ms de retraso.
- Profundidad: fondo al 15–50 % de la velocidad del primer plano; piezas desenfocadas delante a 1,5–2x.
- Temblor solo en impactos: 2–6 px, 150–250 ms, amortiguado.
- Mientras la persona actúa (escribe, pulsa) la cámara solo repta; viaja cuando trabaja la máquina o cambia la idea.
  Termina el acercamiento **antes** del clic, no durante.

**Planos con nombre** (`E.plano` del kit, `motor/API.md` §9): cada uno tiene una intención; 3–5 distintos por video,
ninguno más de dos veces, y los inclinados solo donde hay capas o profundidad que mostrar.

| Plano | Para qué | Cuida |
|---|---|---|
| `picado` | abrir: situar el mundo y caer sobre el protagonista | piezas lejanas alrededor para que la caída tenga escala |
| `inclinacion` | revelar una superficie que «se levanta» | una vez; el texto se lee al enderezarse, no antes |
| `orbita` | dar volumen a un objeto mientras el contenido queda en pausa | ±25–32°; nada más se mueve; vuelve antes del siguiente texto |
| `despiece` | mostrar capas o partes (arquitectura, cómo está hecho) | separar con `z` + `K.sombra.nivel`; la capa de arriba primero |
| `rasante` | recorrer una interfaz larga pegado a ella | lo lejano desenfocado; termina en algo, no en vacío |
| `empuje` / `punetazo` | el golpe de énfasis / corte de escala sobre el pulso | uno o dos por video; el `punetazo` cae en un `VM.pulsos` |
| `holandes` | tensión, algo no cuadra | −5 a −8°; se nivela al resolverse |
| `retroceso` / `nivelar` | devolver el contexto | `expo.inOut` 0,6–0,75 s |

Un plano inclinado sin profundidad se lee como una imagen torcida: necesita capas a distinta altura o distancia, sombra
que acompañe la altura y lo lejano fuera de foco (el kit lo desenfoca solo).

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

**Costuras con causa** (3–5 tipos por video, a lo sumo un tercio cortes secos, nunca mundos que se funden). Se construyen
con CSS+GSAP dentro de la escena o entre dos escenas espejadas; el kit aún no las trae como funciones:

| Costura | Cómo |
|---|---|
| Zoom a través de un botón | blur 0,6 s hacia él; crece ≈8 → 250 % en 0,35 s `power4.in`; su relleno es el cuadro siguiente |
| Objeto se vuelve el mundo | píldora/tarjeta crece más allá del cuadro en 0,65 s `inOut` con el radio encogiendo; entorno blur ≈15 px y se va en 0,3 s |
| Morph de contenedor | 110 → 880 px en 0,2 s `power3.out` con blur horizontal 12 → 0 |
| Llevar el resultado | encoge 1 → 0,6, blur 6 px a mitad, aterriza dentro de lo siguiente |
| Inundación de color | el héroe queda; el fondo entero cambia en ≈0,4 s `power2.inOut` |
| Iris desde el clic | `clip-path: circle()` desde el punto del clic en 0,15 s |
| Dip cut | el cuadro saliente oscurece ≈40 % en 3 cuadros y corta |
| Swap con blur en un escenario | sale 8 px y opacidad 0 en 0,13–0,2 s; entra blur → 0 en 0,13 s |
- Cambio de acto: el fondo entero cambia de color en el corte o en mitad de un latigazo.
- **Prueba de costura:** por cada unión, di en una frase qué la lleva (el objeto de A que es el de B en el mismo punto y
  ±10 % de tamaño, la silueta que coincide, la frase que sigue en la misma línea base). Si no hay nada que la lleve, es
  un corte seco: solo sobre un golpe de la música, con ambos lados en movimiento y nunca dos seguidos.
- **Morfismo antes que fundido:** un contenedor que cambia de forma (botón → reproductor, tarjeta → editor) es un solo
  objeto: la carcasa se estira, lo viejo se apaga en el primer cuarto, lo nuevo entra pasada la mitad y el título viaja
  a su nuevo sitio (no se duplica). Fundir dos imágenes se ve barato.

## 10. Texto en movimiento

- Entradas variadas por video, nunca fade+subida en todas: por palabra blur 6 px → 0 y opacidad en 0,13 s a 0,07 s entre
  palabras sin traslación; gris claro → tinta por palabra; línea entera blur 8 → 0 en 0,13–0,2 s; por letra (nombres)
  a 0,1 s; tragamonedas de una palabra a ≈0,1 s por tirada. Aterrizado, el título queda quieto.
- Permanencia de lo que se lee: 0,5 s + 0,3 s por palabra; la última línea del video ≥ 2 s.
- Por palabra o línea con máscara; con voz, cada palabra clave en su `VM.cue` (±1 cuadro).
- La palabra clave cambia a un color de acento sólido 2–4 cuadros después (sin degradado multicolor).
- Escritura: 25–45 ms por carácter con ritmo irregular, pausa de 150–250 ms antes de la palabra importante,
  cursor que parpadea cada 530 ms (función de t).
- Salida: sube y se desenfoca en 200–300 ms, o sale de golpe con el corte; nunca desaparece quieta.
- Tamaño por cantidad de palabras (1080 de ancho): 1–2 palabras 150–240 px; 3–5 palabras 96–130 px en 2–3 líneas;
  ninguna palabra de una afirmación bajo 64 px. Una sola «palabra espectáculo» por video (≥ 280 px, nombra el beneficio).
- Los cambios de tamaño del mismo texto son cortes, no animaciones (gigante y recortado 15–20 cuadros → corte seco al
  mismo texto pequeño y entero).
- Cifras: el dato real no es redondo (522,14) y la afirmación sí; un número que es solo textura aparece entero, sin contar.
- Tipeo creíble: 15–18 caracteres por segundo sin ráfagas, y solo dentro del campo de entrada del producto, nunca en titulares.

## 11. Sonido

Cada acción visible suena en el mismo cuadro o 1–2 antes: latigazo, aterrizaje, clic, tecleo, golpe grave. Un
`prompt` distinto por objeto y acción (nunca el mismo whoosh cinco veces).

- Efectos secos y cortos (cola < 400 ms); ≈ 1 efecto audible por segundo como máximo; el sonido más fuerte nunca es un clic.
- Solo 1–3 golpes por video elegidos a mano, no uno por corte; antes del golpe mayor la música se corta 0,2–0,5 s (un
  hueco, no un fundido) y el golpe es la música que vuelve.
- El giro de la historia lo marca el cambio de la música, no un whoosh. Desde el cierre de marca, solo música.
- Tecleo: una textura única y baja, nunca un tick por letra; en una cascada suenan 2–3 de cada 5–7 ítems.
- Evita en los `prompt`: campana, vidrio, moneda, riser, braam, impacto invertido.

## Formato motion

Si el pedido es «estilo motion», motion graphics, un lanzamiento o una presentación de producto, se usa el
estilo `estilos/motion/` (lineamiento, componentes dorados y hojas de ejemplo) y se ensambla con el kit
`motor/vm-motion.js`: sistema de diseño (`tokens`), mundo continuo con cámara (`escenario`), costuras, texto,
cifras, piezas de interfaz y fondos vivos. Producto real (logo, capturas, marca): `producto.md`.

## Checklist

- Ninguna curva `linear`, `bounce` ni `elastic`; entradas < 800 ms; salidas 40–50 % más cortas; escalonado < 500 ms.
- El texto héroe aterrizado no se mueve; nada nace de `scale(0)`; un solo momento orquestado por escena.
- Cada movimiento tiene causa; no hay bucles ociosos; hay pausa entre acción y resultado.
- La cámara nunca está quieta y empuja hacia lo que importa; hay al menos un gran movimiento cada 3–4 s.
- Las costuras son espejadas (mismo eje, dirección y velocidad) y el corte cae en movimiento.
- La estela aparece solo en el pico de velocidad.
- Cada costura tiene algo que la lleva; los planos de cámara son 3–5 distintos y ninguno se repite más de dos veces.
- El escalonado no es de metrónomo y ningún movimiento se repite igual más de dos veces en el video.
- Para sincronizar sonido y gesto, usa en `VM.eventos` los tiempos locales de la animación.
- El usuario evalúa el resultado. Genera hojas solo si solicita un diagnóstico visual.
