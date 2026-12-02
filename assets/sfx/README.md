# Efectos de sonido

> **En desuso para videos nuevos**: por instrucción del usuario, todos los efectos se generan con
> Stable Audio 3 (`prompt` en cada sfx; ver `docs/contratos.md` §3). Este set procedural se conserva
> solo para reproducir videos antiguos; sus nombres sirven como guía del tipo de sonido.

Set de efectos sintetizados con numpy (propios, sin licencias externas). Se regeneran con
`.\vm.cmd sfx` (determinista: siempre salen los mismos archivos; `--solo pop whoosh` regenera
algunos y `--listar` muestra las descripciones). Código: `scripts/vmlib/sintesis.py`.

Formato: WAV 48 kHz, mono, 16 bit, pico -3 dBFS. Los de interfaz duran hasta 1,5 s; los de relato hasta
2,5 s, y los ambientales (`viento`, `estatica`, `trueno`, `campana_lejana`) hasta 3 s.

El set tiene dos familias: **interfaz** (divulgación) y **relato** (terror y misterio, más abajo).

### Interfaz

| Nombre | Dur. | Uso típico |
|---|---|---|
| `whoosh` | 0,90 s | Transición entre escenas, entrada de elementos grandes |
| `swish` | 0,32 s | Entrada rápida de texto o iconos |
| `pop` | 0,16 s | Aparece un elemento, número o ícono |
| `click` | 0,05 s | Clic de interfaz, selección |
| `tic` | 0,09 s | Cuenta regresiva, ítems de una lista |
| `ding` | 1,30 s | Acierto, dato clave |
| `campanilla` | 1,40 s | Revelación, detalle agradable |
| `exito` | 1,20 s | Logro, resolución |
| `error` | 0,55 s | Error, mito falso |
| `impacto` | 1,20 s | Frase de impacto, corte dramático |
| `riser` | 1,50 s | Tensión antes de una revelación |
| `caida` | 0,90 s | Fracaso, descenso |
| `burbuja` | 0,55 s | Agua, ideas flotando |
| `teclado` | 0,90 s | Escritura, código |
| `glitch` | 0,45 s | Fallo digital |
| `latido` | 0,75 s | Suspenso, emoción |

### Relato (terror y misterio)

Pensados para historias narradas. Mezcla de referencia: `volumen_db` entre -14 y -8 sobre la voz (los
graves y ambientales, más bajos: -16 a -12; los golpes y sustos, -8 a -6). Los efectos muy graves
(`golpe_grave`, `sub_caida`, `trueno`) llevan armónicos en la zona media para que se noten en parlantes
de teléfono, que no reproducen por debajo de ~80 Hz.

| Nombre | Dur. | Qué es | Uso sugerido en una historia |
|---|---|---|---|
| `golpe_grave` | 1,60 s | Golpe sordo y profundo con cola | Susto, revelación, portazo lejano; ponerlo justo en la palabra clave (`palabra:`) |
| `sub_caida` | 1,80 s | Subgrave que se hunde | Fin de un tramo, "el suelo se abre", pausa dramática antes del giro |
| `susurro` | 1,60 s | Ruido con formantes de vocal, sin palabras | Presencia que murmura, voz en la casa; bajo (-16 dB) en escenas de calma tensa |
| `respiracion` | 2,40 s | Inhalación y exhalación | Alguien cerca, esconderse, miedo del narrador |
| `viento` | 3,00 s | Ráfaga con silbido tenue | Exterior de noche, casa vieja, apertura de escena |
| `pasos` | 2,00 s | Tres pasos que se acercan | Alguien se aproxima, pasillo, escalera; en `inicio` de la escena |
| `puerta` | 2,20 s | Chirrido de bisagra y cierre con pestillo | Entrar, salir, quedar encerrado; el cierre cae a 1,5 s del arranque |
| `chirrido` | 1,00 s | Arrastre metálico agudo | Mueble que se mueve, rasguño; úsalo poco, es el más estridente |
| `estatica` | 2,50 s | Estática de radio o televisión con chasquidos | Señal, grabación, aparato que se enciende solo |
| `trueno` | 3,00 s | Crujido inicial y retumbo | Tormenta, golpe de realidad; el crujido cae a 0,04 s |
| `gota` | 0,90 s | Gota con eco | Sótano, cueva, silencio tenso entre frases |
| `campana_lejana` | 3,00 s | Campana grave con reverberación | Iglesia, presagio, cierre de la historia |
| `cristal` | 1,40 s | Vidrio que se rompe con esquirlas | Golpe, vaso o ventana; coincide con una palabra de impacto |
| `tension_cuerda` | 2,50 s | Crecida corta de cuerda frotada con semitono | Justo antes de un susto; ponerlo 2,5 s antes del golpe (`en` = segundos) |
| `tictac` | 1,90 s | Cuatro tic-tac de reloj | Espera, cuenta atrás, "faltaban minutos" |

Combinaciones que funcionan (ejemplo de susto): `tension_cuerda` en `palabra:` anterior, 2,5 s antes, y
`golpe_grave` + `sub_caida` en la palabra del susto; para entrar a un lugar: `viento` al inicio de la
escena, `pasos` y `puerta` después. No las apiles: con la música `terror` ya activa, 1 o 2 efectos por
escena bastan.

Los efectos realistas generados con Stable Audio (`.\vm.cmd sfx-ia`) se guardan aparte en `assets/sfx/ia/`.

## Uso en `instrucciones.json`

```json
"sfx": [
  {"nombre": "whoosh", "en": "inicio", "volumen_db": -8},
  {"nombre": "pop", "en": "palabra:cielo", "volumen_db": -6},
  {"nombre": "campanilla", "en": 0.5}
]
```

- `nombre`: archivo de esta carpeta sin extensión.
- `en`: `"inicio"` (arranque de la escena), `"fin"` (arranca en el corte hacia la siguiente escena; en la
  última escena se adelanta para que el efecto entre completo), `"palabra:<texto>"` (instante en que se
  dice esa palabra dentro de la escena; no distingue mayúsculas, tildes ni puntuación; `palabra:sol#2`
  elige la segunda aparición) o segundos relativos al inicio de la escena.
- `volumen_db`: ganancia respecto al archivo (por defecto -10). La voz se lleva a -16 LUFS antes de mezclar,
  así que -8 a -12 dB deja el efecto presente sin tapar la voz.

Se pueden agregar efectos propios copiando un `.wav` aquí (con licencia que permita su uso); `sfx` solo
sobrescribe los 31 nombres de este set.

### Escala (espacio, inmensidad)

Graves, lentos y con reverberación larga, para temas de tamaños enormes (astronomía, escalas,
universo) en vez de los efectos de interfaz cortos y brillantes. Llevan armónicos sobre 80 Hz para
oírse en parlantes de teléfono. `retumbo_cosmico` y `resonancia_grave` llegan a 3 s.

| Nombre | Dur. | Uso típico |
|---|---|---|
| `retumbo_cosmico` | 3,00 s | Revelación de algo gigantesco (aparece una estrella enorme) |
| `barrido_profundo` | 1,80 s | Tirón o alejamiento de cámara a gran escala (reemplaza a `whoosh`) |
| `crecida_cosmica` | 2,50 s | Tensión antes de una revelación de escala (reemplaza a `riser`) |
| `resonancia_grave` | 3,00 s | Cifra enorme que se asienta (reemplaza a `ding` y `exito`) |
| `pulso_estelar` | 1,40 s | Aparece un rótulo o una estrella pequeña (reemplaza a `pop`) |
| `brillo_estelar` | 2,50 s | Luz, destello lejano, calma inmensa (reemplaza a `campanilla` y `swish`) |
