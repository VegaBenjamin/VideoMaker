# Contratos técnicos de VideoMaker

Referencia única de formatos de archivo, comandos y convenciones. Las skills y los subagentes
se apoyan en este documento; si un script cambia un formato, se actualiza aquí.

## 1. Convenciones generales

- Todo se ejecuta desde la raíz del proyecto con `.\vm.cmd <comando> [args]` (PowerShell) o
  `./vm.cmd <comando> [args]` (Git Bash). `.\vm.cmd ayuda` lista los comandos.
- Cada comando es `scripts/comandos/<comando>.py` (guiones → guiones bajos), expone
  `AYUDA = "una línea"` y `main(argv: list[str]) -> int | None`, usa `argparse` y las utilidades
  de `scripts/vmlib/__init__.py` (`RAIZ`, `HOME`, `TMP`, `CACHE`, `config()`, `ruta_video()`,
  `leer_json`, `escribir_json`, `ffmpeg()`, `duracion()`, `args_codec_video()`, `info`, `aviso`).
- Donde un comando pide `<video>` acepta la ruta de la carpeta o su nombre dentro de `videos/`.
- Dependencias pesadas, modelos y temporales viven en `VIDEOMAKER_HOME` (`~/.videomaker`,
  fuera de OneDrive). Dentro del proyecto no se escriben fotogramas sueltos de render.
- Idioma: nombres de archivo, claves JSON, mensajes y documentación en español.
- Video: 1080×1920, 30 fps, H.264 + AAC 48 kHz. GPU: NVENC para codificar y CUDA para Whisper;
  si no hay GPU se cae a CPU sin fallar.
- Las claves van en `.env` (no versionado); `.env.example` documenta cada variable.

## 2. Carpeta de un video

`videos/AAAA-MM-DD_tema-en-slug/`

| Ruta | Contenido | Etapa |
|---|---|---|
| `guion.md` | Guion aprobado, los 3 ganchos alternativos (con el elegido marcado), síntesis de los cinco agentes de público e instructivos aplicados | 1 |
| `instrucciones.json` | Instrucciones de generación (sección 3) | 2 |
| `storyboard/escena_NN.html` + `.png`, `storyboard/hoja.png` | Imagen fija por escena y hoja de contacto | 2 |
| `audio/escena_NN.wav`, `audio/voz.wav` | Voz por escena y voz completa | 3 |
| `tiempos.json`, `tiempos.js` | Marcas de tiempo por escena y por palabra (sección 4) | 3 |
| `escenas/escena_NN.html` | Animación de cada escena o plano (sección 5) | 4 |
| `escenas/mundo.js` | Mundo 3D compartido por todos los planos del video (solo historias y explicaciones con mundo; sección 5) | 4 |
| `escenas/escena_NN.mp4` | Render mudo de cada escena | 4–5 |
| `audio/musica.wav`, `audio/mezcla_final.wav` | Música y mezcla final | 5 |
| `subtitulos.ass`, `subtitulos.srt` | Subtítulos palabra por palabra (quemados) y archivo aparte | 5 |
| `video_final.mp4` | Video vertical final | 5 |
| `portada.png` | Imagen de portada | 5 |
| `revision/chequeos.json`, `revision/zonas_dom.json` | Chequeos automáticos previos a la entrega | 5 |
| `publicacion.md` | Título, descripción y etiquetas propuestos | 6 |
| `costos.json`, `costos.md` | Tokens por etapa y modelo, y costo en USD (se recalcula tras cada ciclo) | 6 |
| `revision/feedback_usuario.md` | Feedback literal del usuario por ronda y qué se hizo con cada punto | 7 (solo si pide mejoras) |
| `fuente_web/` | Material de la web del producto (`vm web`): capturas, `logo.png`, `marca.json`, `textos.md`. Las escenas lo cargan con `../fuente_web/…` | 1–4 |
| `revision/hojas/` | Hojas de contacto de escenas (`vm hoja`) para el autocontrol del animador | 4 |
| `registro/` | Salida completa de cada etapa de `vm produccion` (`<etapa>.log`) | 3–5 |
| `revision/` (resto) | Material para revisores, `informe_<revisor>_c<ciclo>.md` e `informe_revision.md` | 7 (revisores solo a pedido explícito) |
| `estado.json` | Marcas de inicio/fin de cada etapa y costos externos | todas |

La primera versión se entrega sin revisores. La etapa 7 (revisión y mejora) solo se abre cuando el
usuario ve el video y pide mejoras, y los agentes revisores solo se lanzan si el usuario lo pide
explícitamente; su feedback se guarda además como reglas generales en
`retroalimentacion/instructivos.md` (ver `CLAUDE.md`).

`NN` es el número de escena con dos dígitos (`escena_01`, `escena_02`, …).

## 3. `instrucciones.json`

Esquema formal: `config/instrucciones.schema.json`. Validación: `.\vm.cmd validar <video>`.

```json
{
  "version": 1,
  "titulo": "Por qué el cielo es azul",
  "tema": "dispersión de Rayleigh",
  "plataformas": ["reels", "tiktok", "shorts"],
  "publico": "curiosos de 16 a 30 años, sin formación científica",
  "duracion_objetivo_s": 30,
  "estilo": {
    "nombre": "ilustracion-plana",
    "ruta": "estilos/ilustracion-plana",
    "paleta": ["#0B132B", "#3A86FF", "#FFBE0B", "#FFFFFF"],
    "fuentes": {"titulos": "Anton", "texto": "Poppins"},
    "notas": "indicaciones adicionales de estilo"
  },
  "voz": {
    "proveedor": "elevenlabs",
    "pausa_entre_escenas_s": 0.12
  },
  "musica": {"tipo": "procedural", "animo": "energica", "bpm": 120, "archivo": null, "volumen_db": -20},
  "subtitulos": {
    "activo": true, "fuente": "Poppins ExtraBold", "tamano": 84,
    "color": "#FFFFFF", "color_resaltado": "#FFE600", "contorno": "#000000",
    "grosor_contorno": 6, "posicion_y": 1300, "mayusculas": true, "max_palabras": 3
  },
  "escenas": [
    {
      "id": "escena_01",
      "proposito": "gancho",
      "narracion": "Texto narrado exacto de la escena.",
      "duracion_min_s": 0,
      "visual": {"tipo": "tipografia_cinetica", "descripcion": "qué se ve y cómo evoluciona"},
      "camara": "zoom in lento hacia el centro",
      "transicion_entrada": "corte",
      "texto_pantalla": ["EL CIELO", "NO ES AZUL"],
      "sfx": [{"nombre": "whoosh", "en": "inicio", "volumen_db": -8}],
      "notas": ""
    }
  ],
  "portada": {"escena": "escena_01", "t": 1.2}
}
```

Reglas:

- Obligatorios: `version`, `titulo`, `plataformas`, `publico`, `estilo.nombre`, `voz`, `escenas`
  (≥ 1) y, por escena, `id`, `proposito`, `narracion`, `visual.tipo`, `visual.descripcion`.
- `id` sigue el patrón `escena_NN`, consecutivo desde `escena_01`.
- `proposito`: `gancho`, `desarrollo`, `giro`, `dato`, `cierre` o `llamado`.
- `narracion` puede ser `""` (escena sin voz); entonces `duracion_min_s` debe ser > 0.
- `voz.proveedor`: `elevenlabs` (por defecto; voz de `ELEVENLABS_VOICE_ID` en `.env` salvo que se indique
  `voz`; acepta `modelo`, `velocidad`, `estabilidad`, `similitud` y `estilo`), `edge-tts` (respaldo gratuito;
  usa `velocidad` y `tono`), `qwen3-tts` (solo si se pide; voces `Serena` y `Ryan`, tono en `voz.instruccion`
  y por escena en `voz_instruccion`), `kokoro` o `chatterbox`. Lo que falte en
  `voz`, `musica` o `subtitulos` se completa con `config/videomaker.json`.
- `voz.tono_semitonos` (cualquier proveedor, −12 a 12): sube o baja el tono sin cambiar la duración, con el
  filtro `rubberband` de ffmpeg aplicado después de la caché; cambiarlo no vuelve a sintetizar ni gasta
  créditos, y las marcas por palabra siguen valiendo. También `.\vm.cmd voz <video> --tono-semitonos N`.
  Deja una textura algo metálica en la voz: para una voz aguda y rápida, mejor `acelerar`.
- `voz.acelerar` (cualquier proveedor, factor 0,5–2,5): efecto ardilla limpio. Reproduce la voz más rápido
  (remuestreo con `asetrate` de ffmpeg, sin procesar la onda): la duración se divide por el factor, el
  tono sube 12·log2(factor) semitonos y las marcas por palabra se dividen por el mismo factor. Se aplica
  después de la caché (no gasta créditos). También `.\vm.cmd voz <video> --acelerar 1.6`.
- `voz.tempo` (cualquier proveedor, factor 0,5–2): habla más rápida o más lenta **sin cambiar el tono**
  (filtro `atempo` de ffmpeg, tras la caché; no gasta créditos). Divide la duración y las marcas por el
  factor. Sirve para ajustar el largo total de un video; por encima de ≈ 1,2 se empieza a notar. También
  `.\vm.cmd voz <video> --tempo 1.1`.
- **Varias voces** (narrador y personajes): `voz.personajes` = `{"<nombre>": {voz, velocidad, estabilidad,
  similitud, estilo, modelo, acelerar, tono_semitonos, tempo}}` (mismo proveedor; lo que falte se hereda
  del narrador) y, en la escena, `"personaje": "<nombre>"`: esa escena se sintetiza entera con la voz del
  personaje (una línea de diálogo = una escena). `tiempos.json` copia `personaje` en cada escena (o
  `null`) para que la escena pueda, por ejemplo, colorear distinto sus subtítulos.
- `musica.tipo`: `procedural` (se sintetiza según `animo` y `bpm`), `archivo` (ruta en
  `assets/musica/`) o `ninguna`. Ánimos procedurales: `energica`, `calma`, `misteriosa`, `epica`,
  `lofi`, y para relatos `tension` (inquietud sostenida) y `terror` (amenaza con latido y
  golpes); estos dos ignoran `bpm` y evolucionan a lo largo del video en vez de repetirse.
- `musica.intensidad` (opcional): curva que acompaña el arco del relato. Lista de puntos
  `[{"t": 0, "v": 0.2}, {"t": 0.75, "v": 1.0}]` (`t` = fracción de la duración, creciente;
  `v` = intensidad de 0 a 1) o un preajuste: `"creciente"` (por defecto), `"plana"`,
  `"pico_medio"`. El clímax musical cae en el máximo de la curva: ponlo donde ocurre el giro.
- `sfx[].en`: `"inicio"`, `"fin"` (el efecto arranca en el corte hacia la escena siguiente),
  `"palabra:<texto>"` (instante en que se dice esa palabra; `"palabra:sol#2"` elige la segunda
  aparición) o un número de segundos relativo al inicio de la escena. `nombre` identifica el
  archivo generado (único por sonido: `silla_arrastre`, `enchufe_tiron`).
- **Todos los efectos se generan con Stable Audio 3** (instructivo del usuario): cada sfx lleva
  `"prompt"` (en inglés, concreto: qué suena, material, acción, cerca o lejos, terminado en
  `no music`) y `"duracion"`; se genera con `vm sfx-ia <video>` (lo hace `produccion`) en
  `videos/<video>/audio/sfx/<nombre>.wav`; `"semilla"` lo hace repetible. Un sonido por objeto y
  acción: no reutilices un mismo archivo para dos cosas distintas. `validar` avisa de los sfx sin
  `prompt`. Solo por compatibilidad con videos antiguos, un sfx sin `prompt` se busca en
  `audio/sfx/` del video, `assets/sfx/ia/` y el set procedural de `assets/sfx/` (que ya no se usa
  en videos nuevos; sus nombres, como `golpe_grave` o `retumbo_cosmico`, sirven solo como guía del
  tipo de sonido que se describe en el `prompt`).
  Ejemplo: `{"nombre": "puerta_vieja", "prompt": "old wooden door creaking open on rusty hinges, metal latch click, close-up, no music", "duracion": 2.5, "en": "palabra:abrió", "volumen_db": -10}`.
- `subtitulos.tamano` es el tamaño de letra en píxeles (como en CSS). Los bloques cortan en
  puntuación, en pausas largas y en los límites de escena.
- En historias y explicaciones cinematográficas **cada escena es un plano** de 3–5 s.
  `visual.tipo` es la escala (`plano_general`, `plano_medio`, `primer_plano`, `plano_detalle`,
  `punto_de_vista`, `interfaz`); la primera línea de `visual.descripcion` es la cabecera
  `[ángulo: … · decorado: <id> · luz: … · personajes: <ids> · utilería: <ids>]`, y `camara`
  lleva `<movimiento> <de A a B>, <duración>, <curva>`. Detalle en
  `.claude/skills/instrucciones-generacion/referencia.md`.
- Bloque `mundo` (opcional, raíz del archivo): declara una sola vez lo que se repite entre planos
  o episodios, para que el animador lo construya una vez.
  `{"decorados": {"<id>": {"descripcion", "luz", "reutiliza"}}, "personajes": {"<id>": {…}},
  "utileria": {"<id>": {"descripcion", "texto", "estados"}}, "luces": {"<id>": "…"},
  "reglas": ["…"]}`. Ids en minúsculas con guion bajo; `reutiliza` apunta a la escena de un
  episodio anterior donde ya está construido, o `null`.
- `transicion_entrada` se dibuja dentro de la propia escena; la unión entre escenas es por corte.
- `subtitulos.posicion_y` es el centro vertical del bloque de subtítulos (px desde arriba) y debe
  quedar dentro de la zona segura.

## 4. `tiempos.json` y `tiempos.js`

Los genera `.\vm.cmd voz <video>`. Todos los tiempos están en segundos del video final.

```json
{
  "version": 1,
  "fps": 30,
  "duracion_total": 31.4,
  "proveedor": "elevenlabs",
  "voz": null,
  "origen_palabras": "proveedor",
  "escenas": [
    {
      "id": "escena_01",
      "inicio": 0.0, "fin": 3.2, "duracion": 3.2,
      "cuadro_inicio": 0, "cuadros": 96,
      "voz_inicio": 0.0, "voz_fin": 3.08,
      "audio": "audio/escena_01.wav",
      "texto": "Texto narrado exacto de la escena.",
      "palabras": [
        {"texto": "Texto", "inicio": 0.05, "fin": 0.41, "rel_inicio": 0.05, "rel_fin": 0.41}
      ]
    }
  ]
}
```

- `fin` de una escena = `inicio` de la siguiente; no hay huecos. La suma de `cuadros` de todas las
  escenas es `round(duracion_total * fps)` (los límites se redondean de forma acumulada para que
  no haya deriva entre video y audio).
- `duracion` = max(voz + pausa entre escenas, `duracion_min_s`); la última escena suma
  `silencio_final_s`.
- `palabras[].texto` conserva mayúsculas, tildes y puntuación del guion; `rel_*` es relativo al
  inicio de la escena. `voz_inicio` y `voz_fin` son absolutos. Una escena sin narración tiene
  `audio: null`, `palabras: []` y `texto: ""`.
- La voz por escena se guarda en caché (`VIDEOMAKER_HOME/cache/voz`): repetir `voz` solo
  resintetiza las escenas cuyo texto u opciones cambiaron (`--forzar` lo evita). Cambiar una
  narración obliga a regenerar tiempos, y por lo tanto a renderizar y unificar de nuevo.
- `origen_palabras`: `proveedor` (marcas entregadas por el TTS) o `alineacion` (faster-whisper).
- `audio/voz.wav` (48 kHz, mono) dura exactamente `duracion_total` y contiene la voz ya ubicada
  en sus tiempos.
- `tiempos.js` contiene `window.VM_TIEMPOS = <el mismo JSON>;` para que las escenas lo carguen con
  una etiqueta `<script>` (las páginas `file://` no pueden hacer `fetch`).

## 5. Contrato de una escena animada

Cada escena es un HTML autónomo de 1080×1920 en `escenas/escena_NN.html`.

```html
<!doctype html>
<html lang="es" data-escena="escena_01">
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="../../../motor/base.css">
  <link rel="stylesheet" href="../../../assets/fonts/fuentes.css">
  <style>/* estilos de la escena */</style>
</head>
<body>
  <div id="lienzo"><!-- contenido de 1080×1920 --></div>
  <script src="../tiempos.js"></script>
  <script src="../../../motor/vendor/gsap.min.js"></script>
  <script src="../../../motor/vm-runtime.js"></script>
  <script>
    const tl = VM.tl;                       // línea de tiempo maestra (GSAP, en pausa)
    tl.from("#titulo", {y: 80, opacity: 0, duration: 0.4, ease: "back.out(2)"}, 0);
    tl.to("#dato", {scale: 1.15, duration: 0.2}, VM.cue("azul"));   // cuando se dice "azul"
    VM.onFrame((t) => { /* dibujo procedural (canvas) en función de t */ });
    VM.listo();
  </script>
</body>
</html>
```

API del runtime (`motor/vm-runtime.js`), disponible como `window.VM`:

| Miembro | Descripción |
|---|---|
| `VM.escena` | Datos de la escena desde `tiempos.js`: `id`, `duracion`, `palabras[]` (con `rel_inicio`, `rel_fin`), `texto` |
| `VM.duracion`, `VM.fps` | Duración de la escena en segundos y cuadros por segundo |
| `VM.tl` | Línea de tiempo GSAP maestra en pausa; toda animación GSAP se agrega aquí |
| `VM.cue(texto, n = 1)` | Segundo (relativo a la escena) en que empieza la n-ésima palabra que coincide con `texto` (sin distinguir mayúsculas, tildes ni puntuación). Si no existe devuelve 0 y avisa por consola |
| `VM.fin(texto, n = 1)` | Igual que `cue`, pero el instante en que termina la palabra |
| `VM.palabra(i)` | Palabra i-ésima (base 0) de la escena |
| `VM.onFrame(fn)` | Registra `fn(t, dt)` que se ejecuta en cada cuadro, para canvas o cálculo propio |
| `VM.trasCuadro(fn)` | Registra `fn(t)` que corre al final del cuadro, después de GSAP, `onFrame` y CSS (lo usa el motor 3D para renderizar con el estado ya actualizado) |
| `VM.listo()` | Avisa que la escena terminó de construirse; el render espera esta señal y `document.fonts.ready` |
| `VM.zona` | Rectángulo seguro `{x_min, x_max, y_min, y_max}` de `config/zonas_seguras.json` (unión). También disponible en CSS: `--zona-x-min`, `--zona-x-max`, `--zona-y-min`, `--zona-y-max`, `--zona-ancho`, `--zona-alto` |
| `VM.aleatorio(semilla)` | Generador pseudoaleatorio reproducible (devuelve una función que entrega números en [0, 1)); reemplaza a `Math.random` |

Reglas obligatorias (el render es cuadro a cuadro, no en tiempo real):

1. Toda animación depende solo del tiempo `t` que entrega el runtime: GSAP dentro de `VM.tl`,
   animaciones CSS `@keyframes` (el runtime las pausa y las posiciona en `t`) o `VM.onFrame`.
2. Prohibido `setTimeout`, `setInterval`, `requestAnimationFrame`, `Date.now`, `performance.now`,
   `Math.random` sin semilla, transiciones CSS (`transition:`), `<video>`, `<audio>` y recursos de
   red (CDN, fuentes o imágenes remotas). Todo recurso es local al proyecto.
3. La escena dura exactamente `VM.duracion`; debe verse completa y coherente en `t = 0` (sin
   pantalla vacía en el primer cuadro) y sostener movimiento hasta el final.
4. Composición centrada en el lienzo: el arte, los personajes y la animación principal se
   centran en x = 540 (no en el centro de la zona segura, que está corrida a la izquierda) y
   pueden ocupar todo el lienzo; el fondo siempre cubre los 1080×1920. El texto también se centra
   en x = 540 y debe caber en `VM.zona`: ancho máximo 700 px (x de 190 a 890), y de 290 a 1440.
   Marca con `data-importante` todo elemento que no pueda quedar tapado; el chequeo de zonas
   seguras mide esos elementos y todos los nodos de texto visibles, y reporta además los solapes
   entre textos o cifras y otros elementos importantes.
5. Por defecto los subtítulos NO se dibujan en la escena: se queman en la unificación, centrados
   en `subtitulos.posicion_y`; deja libre esa franja (±110 px). Excepción: los estilos que traen
   su propio subtítulo (por ejemplo arriba, palabra a palabra) lo dibujan en la
   escena con `motor/vm-subtitulos.js` (`VMSubtitulos.crear({...})`, a partir de las marcas por
   palabra); en ese caso `instrucciones.json` lleva `"subtitulos": {"activo": false}` para que
   no se quemen además los estándar (el `.srt` se sigue generando). Ningún subtítulo lleva cajas de
   selección (recuadros con asas) alrededor de palabras; para destacar una palabra, solo color.
6. Fuentes: solo las de `assets/fonts/fuentes.css`. Imágenes: SVG en línea o dibujadas por código.
7. Sin dependencias fuera de `motor/` y `assets/`, con una sola excepción: `escenas/mundo.js`
   del propio video (ver «Mundo compartido»). El render bloquea toda petición http(s).
8. Las animaciones CSS deben existir al cargar la página (`base.css` las deja en pausa y el
   runtime las posiciona en el `t` absoluto de la escena); usa `animation-delay` para retrasarlas.
9. Los callbacks de `tl.call()` y de `VM.onFrame` deben ser idempotentes: fijan el estado en
   función de `t`, nunca acumulan (el render puede pedir los cuadros en cualquier orden). En
   `onFrame`, `dt` vale siempre `1/fps` durante el render.
10. Cualquier excepción de JavaScript, `console.error` o recurso local inexistente hace fallar el
    render de la escena. `VM.cue()` con una palabra que no está en la narración devuelve 0 y avisa
    por consola (el render muestra el aviso y continúa): revisa esos avisos.
11. Si una escena no llama a `VM.listo()`, el render falla a los 30 s.
12. Cada tween de `VM.tl` lleva posición explícita (segundos, `VM.cue()`, o `">"`/`"<"` relativos
    al tween anterior): sin posición, GSAP lo agrega al final de toda la línea de tiempo.
13. En elementos SVG usa `svgOrigin` de GSAP en vez de `transform-origin`.

Demostraciones de referencia: `motor/pruebas/demo_gsap.html`, `demo_css.html`, `demo_canvas.html`
y `demo_three.html`.

### Escenas 3D

Para objetos con volumen, cámara en perspectiva, luces y sombras se usa Three.js con el ayudante
`motor/vm-3d.js`. La escena carga, después de `vm-runtime.js`:

```html
<script src="../../../motor/vendor/three.global.js"></script>
<script src="../../../motor/vm-3d.js"></script>
```

`VM3D.crear({...})` arma el renderer (1080×1920, GPU), el fondo y el post-proceso (profundidad de
campo, desenfoque por movimiento, bloom, viñeta, grano); `V.plano([...claves])` dirige la cámara
(órbita, dolly, grúa, travelling); hay preajustes de luces y materiales, primitivas, partículas,
estallidos y rótulos DOM anclados a puntos 3D. Los objetos 3D se animan con `VM.tl` (GSAP) o
`VM.onFrame`, igual que el DOM, y valen las mismas reglas de determinismo. La API está
documentada en la cabecera de `motor/vm-3d.js`; la guía de uso, en
`.claude/skills/animacion-cinematografica/`.

`motor/vm-utileria.js` (`VMUtileria.crear`) agrega, sobre ese motor, lo que necesita una historia:
atmósfera nocturna, luminarias con cono, halo y parpadeo, figura humana articulada, manos en
punto de vista, presencias, utilería con texto legible (teléfono, contador, panel LED, monitor),
decorados modulares (calle, carretera, interior de coche, habitación, pasillo, bosque, agua) y
tarjetas de decisión A/B.

### Mundo compartido

Un video de muchos planos construye su mundo una sola vez y cada plano solo dirige cámara, luz y
acción:

1. `escenas/mundo.js` llama a `VMMundo.definir({nombre, crear, orden?, inicios?, inicial, cambios,
   piezas, animar})`. `piezas` es `{id: (U, M) => objeto}` con los mismos ids que el bloque `mundo`
   de `instrucciones.json`; una pieza pide otra con `M.usar(id)`.
2. Cada `escena_NN.html` carga, en este orden: `tiempos.js`, gsap, three, `vm-runtime.js`,
   `vm-3d.js`, `vm-subtitulos.js`, `vm-utileria.js`, `vm-mundo.js` y `mundo.js`; luego monta lo que
   se ve con `const M = VMMundo.montar({piezas: [...]})` y dirige con `M.V.plano(...)`.
3. Tiempo de historia: `M.tv(t)` es el segundo del video (`inicio` de la escena + `t`); lo que
   avanza solo en el mundo (hora, cuentas atrás, luces) se escribe en función de `tv`.
4. Continuidad: `cambios: {escena_05: {...}}` declara lo que ese plano deja cambiado; `M.estado`
   es el estado al empezar el plano (inicial + cambios de los planos anteriores) y
   `M.estadoFinal` incluye el del plano actual.
5. Reparto: un animador construye y prueba `mundo.js`; después los planos pueden repartirse entre
   varios animadores en paralelo, que no lo editan.
6. `render` solo toma `escena_*.html`; `fotograma`, `storyboard` y `zonas` funcionan igual.

La API completa está en la cabecera de `motor/vm-mundo.js`. Si hay un estilo de
historias en `estilos/` con `mundo.js` en sus `componentes/`, sirve de ejemplo completo.

Vista previa: abrir el HTML en el navegador reproduce la escena en bucle en tiempo real, escalada
a la ventana. Teclas: `z` muestra u oculta las zonas seguras, `espacio` pausa, flechas avanzan un
cuadro. Con `?t=1.5` se congela en ese segundo.

El storyboard (`storyboard/escena_NN.html`) usa el mismo contrato pero sin `tiempos.js` (aún no
existe): el runtime asume una duración de 3 s y `VM.cue()` devuelve 0. Es un boceto fijo de composición
(figuras, cámara, luz, sombras y texto) hecho con `motor/vm-boceto.js`, no el aspecto final.

## 6. Comandos

| Comando | Qué hace |
|---|---|
| `entorno` | Verifica herramientas, GPU, fuentes y claves configuradas; lista lo que falta |
| `nuevo "<tema>"` | Crea `videos/AAAA-MM-DD_slug/` con `estado.json` y devuelve la ruta |
| `validar <video>` | Valida `instrucciones.json` contra el esquema y las reglas de la sección 3 |
| `storyboard <video>` | Renderiza `storyboard/escena_NN.html` → PNG y arma `storyboard/hoja.png` |
| `web <url> <video> [--secciones N]` | Toma la web de un producto: capturas de escritorio y móvil (hero y página completa), una por sección, logo, paleta, fuentes y textos → `fuente_web/` (`marca.json`, `textos.md`). Oculta avisos de cookies sin aceptarlos |
| `estado [<video>] [--json]` | Dónde está un video y el siguiente paso, en pocas líneas (sin argumento, lista los videos) |
| `produccion <video> [--desde E] [--hasta E] [--escena N] [--borrador]` | Encadena `voz`, `render`, `efectos` (`sfx-ia`), `unificar`, `chequeos`, `zonas` y `costos calcular` con una línea por etapa; salida completa en `registro/<etapa>.log`; marca las etapas de costos `audio` y `unificacion` |
| `hoja <video> N [--t 0,1.5,…] [-n 6] [--storyboard]` | Hoja de contacto reducida de una escena con zonas y segundos rotulados → `revision/hojas/escena_NN.jpg` |
| `voz <video> [--proveedor P] [--voz V]` | Genera audio por escena, `audio/voz.wav`, `tiempos.json` y `tiempos.js` |
| `elevenlabs cuota\|modelos\|voces\|biblioteca\|muestra <voice_id>` | Prueba voces de ElevenLabs sin hacer un video: cuota, modelos con español, voces de la cuenta, búsqueda en la Voice Library y un MP3 de muestra en `muestras_voz/` (solo `muestra` gasta caracteres) |
| `fotograma <html> --t S [-o png] [--zonas]` | Captura un cuadro de una escena en el segundo S; `--zonas` superpone las zonas no seguras |
| `render <video> [--escena N] [--borrador] [--desenfoque M]` | Renderiza las escenas HTML a `escenas/escena_NN.mp4` |
| `zonas <video> [--escena N]` | Mide en el navegador las cajas de textos y elementos `data-importante` de cada escena en varios instantes y las compara con la zona segura → `revision/zonas_dom.json` |
| `sfx` | Regenera el set de efectos de sonido procedurales en `assets/sfx/` |
| `sfx-ia "<prompt>" --nombre N [--duracion S] [--variantes K]` · `sfx-ia <video>` | Efectos con Stable Audio 3 local: a la biblioteca `assets/sfx/ia/`, o los sfx con `prompt` de un video |
| `musica <video>` | Genera o copia `audio/musica.wav` con la duración total |
| `unificar <video>` | Subtítulos, mezcla de audio, `video_final.mp4`, `portada.png` |
| `chequeos <video>` | Chequeos técnicos automáticos → `revision/chequeos.json` |
| `material-revision <video>` | Prepara fotogramas y datos para los tres revisores en `revision/` |
| `costos marcar\|externo\|calcular <video> …` | Registro de costos por etapa y modelo |
| `estilos listar\|buscar\|validar` | Consulta la carpeta `estilos/` |

Detalles de comportamiento:

- `estilos buscar` termina con código 0 (coincidencia única; imprime la ruta del `SKILL.md`),
  3 (no existe: crear uno o usar uno base) o 4 (varias coincidencias).
- Proveedores de voz: `qwen3-tts` corre en su propio entorno virtual (ruta en
  `config/videomaker.json` → `voz.proveedores.qwen3-tts.python`, relativa a `VIDEOMAKER_HOME`). Instalación:
  `py -3.12 -m venv "$env:USERPROFILE\.videomaker\audio\qwen\venv"`, luego en ese Python
  `pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu128` y
  `pip install qwen-tts soundfile`. El modelo (~4 GB) se descarga solo en `VIDEOMAKER_HOME/hf` la primera vez.
  Es opcional: la voz por defecto es ElevenLabs y el respaldo gratuito, edge-tts.
- Efectos con Stable Audio 3: entorno propio (`config/videomaker.json` → `sfx_ia.python`). Instalación:
  `git clone https://github.com/Stability-AI/stable-audio-3` en `VIDEOMAKER_HOME/audio/stableaudio/repo` y
  `uv sync` con `UV_PROJECT_ENVIRONMENT=VIDEOMAKER_HOME/audio/stableaudio/venv`. Los modelos son de acceso
  restringido: el usuario acepta la licencia en Hugging Face (`stabilityai/stable-audio-3-medium`, de aprobación
  automática, y `google/t5gemma-b-b-ul2`) e inicia sesión con `hf auth login` usando `HF_HOME=VIDEOMAKER_HOME/hf`.
  Modelo por defecto `medium` (1,4B, ~10 GB de descarga, GPU con ~6 GB de VRAM). `small-sfx` (433M, GPU o CPU)
  es la alternativa liviana, pero con sonidos de interfaz o digitales («UI click», «clean digital») tiende a
  devolver ruido. Cada efecto se pide al modelo con al menos 1,5 s y se recorta; si sale como ruido constante
  (dinámica < 12 dB) se repite con otra semilla, y `sfx-ia` marca [DUDOSO] el que no mejora. Uso comercial: licencia comunitaria de
  Stability AI (gratis bajo US$1 millón de ingresos anuales).
- `render` aplica desenfoque de movimiento: cada cuadro promedia `muestras` capturas dentro de la apertura
  del `obturador` (grados; 180 = cine), centradas en el instante del cuadro. Valores: `render.desenfoque_movimiento`
  de `instrucciones.json`, si no los de `config/videomaker.json` (4 muestras, 180°); `--desenfoque 1` lo apaga.
  Multiplica el tiempo de render por las muestras; `--borrador` no lo aplica.
- `render` admite `--procesos N`; `--borrador` captura a media resolución y un cuadro de cada dos.
  Sin NVENC disponible codifica con libx264 (CPU) automáticamente.
- `unificar` genera la música si falta (`--musica-nueva` la regenera), escribe siempre
  `subtitulos.ass` y `.srt`, y admite `--sin-subtitulos` y `--sin-musica`.
- `fotograma` admite `--video <video> --escena N` y `--storyboard`; sin `-o` guarda en
  `VIDEOMAKER_HOME/tmp` e imprime la ruta.
- `zonas` reporta en `revision/zonas_dom.json`, además de lo que sale de la zona segura o invade
  la franja de subtítulos: `solapes` (tipo `cajas`: dos textos, o un texto y un elemento
  importante, que se pisan; tipo `fondo_recargado`: un texto con trazos, bordes u otro dibujo
  detrás; cada uno con `severidad` y `cifra: true` si afecta a un número), `centrado` por escena
  (desviación del contenido respecto de x = 540), `bloques_anchos` (texto de más de 700 px) y
  `avisos_centrado`. `--diagnostico` imprime las métricas por texto. `chequeos` lo resume: son
  error los textos fuera de zona y las cifras solapadas; el resto, aviso.
- Los subtítulos quemados nunca superan 700 px de ancho (parten en dos líneas o reducen tamaño).
- `material-revision` escribe `revision/README.md` (qué material lee cada revisor),
  `revision/sincronia.json`, `revision/ritmo.json`, `revision/hoja_ritmo.jpg` y
  `revision/fotogramas/{zonas,sincronia,ritmo}/`.
- Informes de revisión: el orquestador guarda el informe de cada revisor en
  `revision/informe_<revisor>_c<ciclo>.md` (`zonas-seguras`, `sincronia`, `ritmo-gancho`) y el
  consolidado en `revision/informe_revision.md`.

## 7. Registro de costos

- `estado.json` guarda `etapas: [{"etapa": "guion", "inicio": ISO, "fin": ISO}]` y
  `externos: [{"servicio", "usd", "detalle", "etapa"}]`.
- `.\vm.cmd costos marcar <video> <etapa> inicio|fin` registra la marca de tiempo.
  Etapas: `guion`, `instrucciones`, `audio`, `animacion`, `unificacion`, `revision`, `entrega`,
  `publicacion`.
- `.\vm.cmd costos calcular <video>` lee las transcripciones de Claude Code del proyecto
  (`~/.claude/projects/<proyecto>/**/*.jsonl`, solo lectura), toma cada mensaje `assistant` con
  `message.usage` cuyo `timestamp` cae dentro de la ventana de una etapa, deduplica por
  `message.id`, agrupa por etapa y modelo, y valoriza con `config/precios.json`. Incluye los
  subagentes (mensajes con `isSidechain` o archivos de subagente). Suma los costos externos.
  Escribe `costos.json` y `costos.md`.
- Solo se cuentan las sesiones cuyas transcripciones nombran la carpeta del video (otras sesiones
  abiertas a la vez en el proyecto no contaminan el costo); `--todas-las-sesiones` lo desactiva.
- Las correcciones, renders y unificaciones hechas dentro de un ciclo de revisión se cuentan en la
  etapa `revision`: no se vuelven a marcar `animacion` ni `unificacion`.

## 8. Skills de estilo

Un estilo es una **técnica de animación y de video** (cómo se dibuja, cómo se ilumina, cómo se mueve,
cómo se corta), no una receta para producir siempre el mismo video. **El color y la tipografía se
deciden en cada proyecto** (tema, marca, ánimo) en `instrucciones.json` → `estilo.paleta` y
`estilo.fuentes`; el estilo solo describe su tratamiento. Excepción: los estilos en los que el color o
la letra son parte de la técnica (neón) pueden fijarlos.

`estilos/<nombre>/SKILL.md` sigue el estándar Agent Skills (frontmatter `name: estilo-<nombre>` y
`description`). Secciones obligatorias, en este orden: Técnica gráfica (trazo y grosor de línea,
relleno, sombreado, texturas, tratamiento de fondos, nivel de detalle, cómo se construyen figuras y
personajes) · Luz y sombra (de dónde viene la luz, cómo se dibujan sombras y brillos, cómo se mantiene
coherente en cada plano) · Tipografía (tratamiento: peso, mayúsculas, jerarquía, cómo se integra el
texto al dibujo; fuentes fijas solo si son parte del estilo) · Vocabulario de movimiento · Transiciones
· Ritmo · Composición en formato vertical · Estilo de subtítulos (con el bloque JSON `subtitulos` listo
para `instrucciones.json`) · Uso del sonido (ánimo y bpm sugeridos, efectos) · Qué hacer y qué evitar ·
Componentes de escena. Opcional, antes de Técnica gráfica: Paleta de colores (solo si el color es parte
del estilo). `estilos validar` avisa de colores hex fuera de esa sección y del bloque de subtítulos.

- `estilos/<nombre>/componentes/*.html` (opcional): escenas de ejemplo escritas desde cero que cumplen
  el contrato de la sección 5 (se prueban con `.\vm.cmd fotograma`). Solo para técnicas difíciles de
  explicar con texto, y deben cumplir la coherencia de `principios-animacion` §11; un componente con
  defectos se corrige o se borra, porque el animador lo toma como modelo. Sus colores, fuentes y textos
  son de ejemplo y no se copian a un video. Sin componentes, la escena parte del esqueleto de
  `motor/API.md` §6 (3D) o de la sección 5 (DOM). «Componentes de escena» dice cuáles hay o que no hay.
- Frontmatter adicional: `tipo: base|capturado` (`capturado` = derivado de observar otros videos) y `alias` (lista opcional). Si un estilo fija
  fuentes, se citan como `- Fuente <rol>: \`Nombre\`` (el validador comprueba que existan en
  `assets/fonts/fuentes.css`).
- Estilos capturados desde una cuenta agregan al final `Evidencia` (qué se observó y en qué video) y
  `referencias.md` con enlaces; no incluyen imágenes, logotipos, personajes ni gráficos ajenos.
- `estilos/_plantilla/` es la plantilla para crear un estilo nuevo.
- `.\vm.cmd estilos buscar <nombre>` resuelve un estilo por nombre o alias (campo `alias` del
  frontmatter).
