# Recursos de movimiento por intención

Valores iniciales a 30 fps. Ajusta a la distancia, al audio y al tiempo de lectura.

## 1. Fluidez y diagnóstico

Dibuja mentalmente la ruta del foco. Decide dónde atraviesa, dónde toca algo y dónde se detiene. Empieza con el movimiento principal, sin estela ni sonido. Revisa el espacio que recorre entre cuadros consecutivos. Solo después añade la respuesta de las otras capas.

| Síntoma | Qué comprobar | Corrección |
|---|---|---|
| Se frena y vuelve a arrancar en cada punto | El avance cae hasta casi cero en mitad de un viaje | Trata el punto como paso. Une los tramos contiguos con `continua:true`. |
| Sale disparado desde reposo | El primer cuadro recorre gran parte del viaje | Usa `suave` o `impulso`. Reserva `expo.out` para una entrada que ya viene lanzada fuera del cuadro o detrás de una máscara. |
| Choca contra el destino | El último paso es grande y el siguiente vale cero | Dale más espacio al frenado. Si el contacto está ligado a la voz o al ritmo, adelanta el inicio. |
| Cambia de dirección como en una esquina | Los ejes se paran a la vez o hay un vértice de 90° | Redondea la trayectoria con dos puntos de paso próximos a la curva. Si la ruta es una guía recta, respeta su eje. |
| Todo parece una sola placa | Escala, texto y sombra arrancan y paran juntos | Mantén unido lo rígido. Haz que el contenido responda al gesto y que un detalle termine uno o dos cuadros después si tiene inercia. |
| La cámara da un salto | Una clave empieza antes de que acabe la anterior, o cámara y objeto empujan en sentidos opuestos | Separa los intervalos, prueba con `deriva:false` y mide la pieza en coordenadas de pantalla. |
| Se ve a saltos solo en la previa | El borrador repite cuadros, o el navegador pierde cuadros | Comprueba una ráfaga del HTML y el MP4 final a su fps real antes de modificar curvas. |

### Cómo escribirlo

`M` es `VMMotion`. En una pista, `t` es el segundo de llegada. En cámara, `en` es el de partida y `dur` el tiempo de viaje. Ajusta los ejemplos al espacio y al audio. Para una ruta continua usa una clave inicial y destinos contiguos, sin curva individual. El motor comparte la velocidad por eje entre segmentos. En un extremo o una inversión frena ese eje sin sobrepasar el destino.

```js
// La tarjeta atraviesa un punto alto. Sigue avanzando en x mientras cambia de sentido en y.
// Son desplazamientos desde la posición de diseño, en píxeles.
M.pista(tarjeta, [
  {t: 0.20, x: -310, y: 80},
  {t: 0.54, x: -40, y: -55},
  {t: 0.96, x: 260, y: 0, parar: true},  // contacto
  {t: 1.28, x: 260, y: 0},               // sostener hasta que se entienda
  {t: 1.80, x: 0, y: 0, curva: "impulso"}
], {continua: true});

// Ejemplo independiente de cámara. La segunda región se atraviesa sin parar.
// Durante el gesto no muevas también la pieza hacia la cámara por defecto.
const E = M.escenario({deriva: false});
E.camara([
  {en: 0, a: panel, zoom: 1},
  {en: 0.20, dur: 0.35, a: fila, zoom: 1.42},
  {en: 0.55, dur: 0.45, a: control, zoom: 2.2}
], {continua: true});
```

Para mantener un instante de contacto, elige primero la llegada y calcula hacia atrás. En un toque a 1,40 s, por ejemplo, el cursor puede aterrizar a 1,33 s, comprimirse al contacto y el control responder a 1,40 s. Si hay espera, muestra un estado de trabajo. Un salto o un corte deliberado separa gestos. Para cruzar archivos comparte [el reloj del enlace](direccion.md#construir-una-unión-compartida).

### Verificar una corrección

Usa `.\vm.cmd hoja <video> N --rafaga 0.54 --seguir "#tarjeta"`. Emplea el tiempo **local** de la escena y el selector real. Sin selector solo genera la hoja. Observa la dirección y los pasos en píxeles entre centros. Un paso grande aislado o una parada en medio de una trayectoria merecen inspección. En un destino sí esperas pasos decrecientes. La medida del centro incluye cámara y transformaciones de padres, pero no detecta un zoom centrado, un giro en el sitio ni objetos internos de canvas. Para esos casos mira un borde u otro punto reconocible. Repite la misma ráfaga después de corregir. No hay una velocidad ideal universal.

## 2. Curvas por uso

| Uso | GSAP | Nota |
|---|---|---|
| Desde reposo hasta reposo | `suave` (kit) | velocidad y aceleración nulas en los extremos |
| Arranque ágil con frenado largo | `impulso` (kit) | máxima velocidad al primer tercio |
| Entrada ya en movimiento | `expo.out` | comienza fuera de cuadro o bajo máscara |
| Texto que entra | `power3.out` / `expo.out` | con máscara y desenfoque que se resuelve |
| Salida hacia fuera de cuadro | `power4.in` | corta en movimiento, antes de que el objeto pare |
| De A a B en pantalla | `suave` (kit) | cursor o pieza que sale y llega en reposo |
| Cámara (empuje, retroceso) | `suave` o `impulso` del kit | para una sola llegada |
| Latigazo, costura | `power4.inOut`; `power4.in` → `power4.out` | espejadas a ambos lados del corte |
| Énfasis pequeño | `back.out(1.4–1.7)` | solo chips, chequeos, interruptores |
| Deriva | `sine.inOut` | 1 → 1,05 en las pausas |
| Salida de texto o pieza pequeña | `salidaSuave` (kit) | acelera sin latigazo; `power4.in` queda para latigazos y costuras |
| Picado, inclinación, caída de cámara | `colchon` (kit) | 82 % del recorrido en el 55 % del tiempo y frena largo |
| Pieza que se posa | `asentar` (kit) / `cola(3.4)` | sin rebasar; la cola dura más que el viaje |

En GSAP usa `ease: VMMotion.curva("suave")` para las curvas propias del kit. En `pista` o `camara` usa directamente `curva: "suave"`.

Resortes por razón de amortiguación: 1,0 no rebota; 0,7–0,85 premium; 0,4–0,6 juguetón; < 0,3 caricatura. Posición y
tamaño pueden rebotar; opacidad y color nunca. Escala: interpola en log (`s0·(s1/s0)^p`), la lineal se ve lenta al crecer.

Prohibidos `bounce` y `elastic` (se ven baratos); en objetos físicos de historias, un resorte real con
amortiguación ≥ 14. El rebote nunca va en bloques grandes ni en texto.

## 3. Duraciones y tiempos

| Elemento | Duración |
|---|---|
| Micro-respuesta (toque, interruptor) | 120–200 ms |
| Pieza pequeña (chip, ícono) | 200–350 ms |
| Tarjeta, panel, titular | 360–600 ms, más si recorre mucha pantalla |
| Salida | 200–300 ms si sale de cuadro |
| Latigazo | 300–450 ms |
| Empuje o retroceso de cámara | 600–800 ms |
| Pausa entre acción y resultado | respuesta al clic inmediata, 0,3–0,75 s para entender el resultado |

- Escalonado entre unidades: letras 1 cuadro, palabras 60–120 ms, ítems de lista 40–80 ms; **total del grupo < 500 ms**.
  Desigual, no de metrónomo: el primero un poco más largo (3, 2, 2, 2… cuadros) o comprimiendo hacia el final
  (9, 9, 7, 5, 4, 3); cada pieza dura ≈ 2× su intervalo para que las colas se solapen. Una lista a intervalo fijo se lee «cargando».
- Pulso de música: cuadros por pulso = fps·60/BPM; cada pulso se calcula desde su índice y se redondea (nunca sumar
  el pulso ya redondeado: a 128 BPM y 30 fps deriva 2 cuadros en 32). Corta al pulso, cambia el layout al compás.
  Con música: `.\vm.cmd musica <video>` tras la voz escribe `pulsos.js`; la escena lo carga y usa `VM.pulsos` /
  `VM.alPulso(t, 0.12)` para llevar cortes, golpes y `punetazo` al pulso real (`motor/API.md` §1). Con voz manda la palabra
  (`VM.cue`); al pulso van los cortes y golpes que no dependen de una palabra.
- Más distancia ≈ +30 % de tiempo por cada doble de recorrido, no proporcional.
- Al cambiar de formato recalcula las distancias en pantalla y el tiempo de lectura.
- Ritmo variable: beats de 1,2–1,6 s alternados con 2,5–3,5 s; nunca un evento cada 1–1,5 s fijo.

## 4. Solape y escalonado

- Si el gesto lo justifica, deja que la escala o la rotación acompañe con retraso. Los elementos rígidamente unidos comparten transformación.
- Lo secundario (sombra, etiqueta, color de la palabra clave) llega 2–4 cuadros después del cuerpo.
- Empieza la respuesta mientras termina la causa si ya se entiende el gesto. Conserva un solo foco de atención.
- Escalona desde el elemento que origina la acción o desde el centro, no siempre de izquierda a derecha.

## 5. Estela (desenfoque de movimiento)

- Solo en el pico de velocidad y en la dirección del movimiento; a velocidad 0, cero.
- Ajusta la estela tras comprobar la trayectoria. Si esconde una parada brusca, corrige primero la velocidad.
- Tamaño: 6–12 px en piezas del tamaño de un texto, 15–20 px a cuadro completo, solo horizontal si el movimiento lo es; cortar en el cuadro más rápido.
- Texto que entra: `blur(10–14 px) → 0` en 3–6 cuadros con subida corta; nunca blur gaussiano uniforme como entrada de bloques grandes.
- Un salto (corte dentro del plano) no lleva estela.

## 6. Cámara viva

- Para sostener una pausa si ayuda a dirigir la mirada, deriva 1 → 1,05 en las pausas y 4–10 px/s de paneo.
- Macro 2,2–4x al detalle que se nombra, pausa, retroceso `suave` de 0,6–0,75 s.
- Zambullida en Z: escala hasta 3–14x con `power4.in` y corte en el pico.
- Latigazo de 0,3–0,45 s entre regiones del mundo; seguimiento con 80–150 ms de retraso.
- Profundidad: fondo al 15–50 % de la velocidad del primer plano; piezas desenfocadas delante a 1,5–2x.
- Temblor solo en impactos: 2–6 px, 150–250 ms, amortiguado.
- Mientras la persona actúa (escribe, pulsa) estabiliza la cámara; viaja cuando trabaja la máquina o cambia la idea.
  Termina el acercamiento **antes** del clic, no durante.

**Planos con nombre** (`E.plano` del kit, `motor/API.md` §9): cada uno tiene una intención; elige según lo que cambia. Inclina solo si hay capas o profundidad que mostrar.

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

Cada cambio tiene causa visible. El cursor hace clic → el interruptor comienza a encenderse → 3–5 cuadros después la fila nueva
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

Elige el carácter que ayude a entender el cambio.

## 9. Costuras entre escenas

Los archivos de escena se unen por corte; la transición se dibuja a ambos lados:

- Salida y entrada con **el mismo eje, dirección y velocidad**, curvas espejadas (`power4.in` → `power4.out`,
  misma duración y distancia) y el corte con ambos lados en movimiento.
- Un **portador** que cruza: un objeto, un color o un punto que termina A y empieza B en la misma posición y tamaño.
- Una dirección dominante por video; 2–3 tipos de costura repetidos; nunca fundido cruzado ni a negro.
- El fondo sigue continuo a través del corte (depende del segundo del video, no del de la escena).

**Costuras con causa**. Para barrido, zoom y portador usa `E.salida` y `E.entrada`. Otras variantes con CSS + GSAP o SVG según el motivo del plano.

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
- Escritura: 55–67 ms por carácter con ritmo irregular, pausa de 150–250 ms antes de la palabra importante,
  cursor que parpadea cada 530 ms (función de t).
- Salida: sube y se desenfoca en 200–300 ms, o sale de golpe con el corte; nunca desaparece quieta.
- Tamaño por cantidad de palabras (1080 de ancho): 1–2 palabras 150–240 px; 3–5 palabras 96–130 px en 2–3 líneas;
  ninguna palabra de una afirmación bajo 64 px. Una sola «palabra espectáculo» por video (≥ 280 px, nombra el beneficio).
- Los cambios de tamaño del mismo texto son cortes, no animaciones (gigante y recortado 15–20 cuadros → corte seco al
  mismo texto pequeño y entero).
- Cifras reales con su unidad y precisión de origen. Si la cifra es contexto, muéstrala entera.
- Tipeo creíble: 15–18 caracteres por segundo sin ráfagas, y solo dentro del campo de entrada del producto, nunca en titulares.

## 11. Sonido

Cada acción elegida para sonar se oye en el mismo cuadro o 1–2 antes: latigazo, aterrizaje, clic, tecleo, golpe grave. Un
`prompt` distinto por objeto y acción (nunca el mismo whoosh cinco veces).

- Efectos secos y cortos (cola < 400 ms); ≈ 1 efecto audible por segundo como máximo; el sonido más fuerte nunca es un clic.
- Solo 1–3 golpes por video elegidos a mano, no uno por corte; antes del golpe mayor la música se corta 0,2–0,5 s (un
  hueco, no un fundido) y el golpe es la música que vuelve.
- El giro de la historia lo marca el cambio de la música, no un whoosh. Desde el cierre de marca, solo música.
- Tecleo: una textura única y baja, nunca un tick por letra; en una cascada suenan 2–3 de cada 5–7 ítems.
- Evita en los `prompt`: campana, vidrio, moneda, riser, braam, impacto invertido.

