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
- Video: 1080×1920 (o 1920×1080 con `"formato": "16:9"`, §3), 30 fps, H.264 + AAC 48 kHz. GPU: NVENC para codificar y CUDA para Whisper;
  si no hay GPU se cae a CPU sin fallar.
- Las claves van en `.env` (no versionado); `.env.example` documenta cada variable.

## 2. Carpeta de un video

`videos/AAAA-MM-DD_tema-en-slug/`

| Ruta | Contenido | Etapa |
|---|---|---|
| `guion.md` | Guion mínimo: `## Idea` y `## Texto` (narración en citas `>`, `Pantalla:` y, si hace falta, `Se ve:`); formato en la skill `guion` | 1 |
| `guion.lock` | Huella de la narración cuando el guion es del usuario (`vm guion fijar`); `validar` rechaza cualquier diferencia | 1 |
| `instrucciones.json` | Plan del video: `direccion`, `mundo` y escenas (sección 3) | 2 |
| `audio/escena_NN.wav`, `audio/voz.wav` | Voz por escena y voz completa | 3 |
| `tiempos.json`, `tiempos.js` | Marcas de tiempo por escena y por palabra (sección 4) | 3 |
| `escenas/mundo/base.js`, `escenas/mundo/<pieza>.js` | Mundo compartido modular: un archivo por personaje, decorado u objeto recurrente (sección 5). En videos antiguos puede haber un único `escenas/mundo.js` | 4 |
| `escenas/escena_NN.html` | Animación de cada escena o plano (sección 5) | 4 |
| `escenas/escena_NN.mp4` | Render mudo de cada escena | 5 |
| `escenas/.render_cache.json` | Caché de render: clave por escena (HTML, piezas del mundo que carga, tiempos, motor, opciones); `render` salta las escenas cuya clave no cambió | 5 |
| `audio/sfx/<nombre>.wav` | Efectos generados con Stable Audio (`sfx-ia`) | 5 |
| `audio/musica.wav`, `audio/mezcla_final.wav` | Música y mezcla final | 5 |
| `subtitulos.ass`, `subtitulos.srt` | Subtítulos palabra por palabra (quemados) y archivo aparte | 5 |
| `video_final.mp4` | Video final (`video_final_vN.mp4` si el habitual estaba abierto, y en videos anteriores a `versiones/`) | 5 |
| `motor.lock` | Versión de `motor/`, `biblioteca/` y `assets/` que usa el video: `{archivos: {ruta: sha1}}`; el contenido está en `videos/.motor/<sha1>` | 5 |
| `versiones/vN.json`, `versiones/objetos/` | Entregas recuperables (`vm version`): índice por versión y contenido sin repetir | 5 |
| `portada.png` | Imagen de portada | 5 |
| `revision/chequeos.json`, `revision/zonas_dom.json` | Chequeos automáticos previos a la entrega | 5 |
| `revision/hojas/` | Hojas de contacto (`vm hoja`): poses del video, una por bloque animado y vistazo de un cambio | 4–6 |
| `publicacion.md` | Título, descripción y etiquetas propuestos | 6 |
| `costos.json`, `costos.md` | Tokens por etapa y modelo, y costo en USD | 6 |
| `fuente_web/` | Material de la web del producto (`vm web`): capturas, `logo.png`, `marca.json`, `textos.md`. Las escenas lo cargan con `../fuente_web/…` | 1–4 |
| `registro/` | Salida de cada etapa de `vm produccion` (`<etapa>.log`), `ejecuciones.jsonl`, `renders.jsonl` y el progreso en curso que muestra `estado` | 3–5 |
| `estado.json` | Marcas de inicio/fin de cada etapa y costos externos | todas |
| `storyboard/` | **Opcional**: bocetos de composición (`vm storyboard`, `motor/vm-boceto.js`) y `hoja.png`. Solo si el usuario pide ver bocetos; no es entrada de nada | — |
| `revision/` (material e informes de revisores) | Material para revisores e `informe_<revisor>.md`; solo existen si el usuario pidió una revisión con agentes (skill `revision`) | opcional |

No hay paradas de aprobación: el video se entrega terminado. Los cambios posteriores siguen la skill
`cambios`; no dejan archivos de feedback ni informes de ciclo en la carpeta del video (las lecciones
generales van a `retroalimentacion/instructivos/`, skill `retroalimentacion`).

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
  "tipo_video": "explicacion",
  "duracion_objetivo_s": 30,
  "estilo": {
    "nombre": "pixel-art",
    "ruta": "estilos/pixel-art",
    "paleta": ["#0B132B", "#3A86FF", "#FFBE0B", "#FFFFFF"],
    "fuentes": {"titulos": "Anton", "texto": "Poppins"},
    "notas": "indicaciones adicionales de estilo"
  },
  "direccion": {
    "look": "ilustración plana con luz cenital suave; sensación calmada",
    "luz": "una sola fuente, arriba a la izquierda; sombras cortas",
    "camara": "planos medios, movimiento lento",
    "ritmo": "plano continuo mientras se explica; corte al cambiar de idea",
    "personajes": "silueta redonda, color propio por personaje",
    "continuidad": "la taza queda rota desde la escena 4",
    "ancla": "escena_03",
    "evitar": "texto sobre el personaje"
  },
  "mundo": {
    "personajes": {"ana": {"descripcion": "una frase"}},
    "decorados": {"cocina": {"descripcion": "una frase", "luz": "ventana a la izquierda"}}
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
      "visual": {"tipo": "tipografia_cinetica", "descripcion": "La idea de lo que se ve, en 1–3 frases."},
      "fisica": "La taza cae → golpea el suelo → se rompe → el café se derrama.",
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
  `direccion` y `mundo` son opcionales para el esquema pero el flujo normal los escribe.
- `tipo_video` (opcional): `historia`, `explicacion`, `divulgativo` o `lanzamiento`. Aplica los ajustes de
  `config/videomaker.json` → `formatos` a lo que el plan no indique (voz, subtítulos, música).
- El plan se escribe en dos pasadas. Antes de la voz bastan `id`, `proposito` y `narracion` por escena
  (`validar --voz`); `visual` se completa después, con los tiempos a la vista.
- `se_entiende` (por escena): una frase con lo que alguien sin sonido debe comprender. La muestran `ficha` y la hoja
  de poses. `pose_t` (opcional): segundo local de la imagen que representa a la escena; si falta, el 60 %.
- `narracion` de cada escena es la del guion, palabra por palabra (`## Texto` de `guion.md`; cada
  línea `>` es una escena o parte de una). `validar` la compara contra `guion.md` y, si existe
  `guion.lock`, rechaza cualquier diferencia con la narración fijada.
- `direccion` (objeto libre, media página): las decisiones comunes del video, escritas una vez.
  Campos habituales: `look`, `luz`, `camara`, `ritmo`, `personajes`, `texto`, `continuidad`,
  `ancla` (la escena más representativa, que se anima primero) y `evitar`. `vm ficha` la muestra
  recortada a quien anima. Detalle en `.claude/skills/instrucciones-generacion/SKILL.md`.
- En motion, `direccion.motion` resume el arco visual. `direccion.enlaces` es un mapa opcional
  de id saliente → frase de continuidad compartida con la escena siguiente. `ficha` prioriza
  esas indicaciones. Ejemplo en `.claude/skills/motion-graphics/direccion.md`.
- `visual.descripcion` es **la idea** de lo que se ve, en 1–3 frases (intención, no ejecución: sin
  cabeceras `[ángulo: …]`, segundos ni coreografías). `camara` es opcional y también una intención
  breve. Lo común a todas las escenas va en `direccion`, no se repite.
- `fisica` (por escena, opcional; obligatorio en la práctica cuando hay acción, construcción o
  cambio de estado): la cadena causal en una línea, en el orden en que ocurre en el mundo real.
  Reglas: `.claude/skills/principios-animacion/fisica.md`.
- `id` sigue el patrón `escena_NN`, consecutivo desde `escena_01`.
- `proposito`: `gancho`, `desarrollo`, `giro`, `dato`, `cierre` o `llamado`.
- `narracion` puede ser `""` (escena sin voz); entonces `duracion_min_s` debe ser > 0.
- `formato` (opcional): `"9:16"` (por defecto, sin el campo: lienzo 1080×1920) o `"16:9"` (lienzo
  1920×1080, para web, README o YouTube horizontal; `plataformas` admite además `youtube` y `web`).
  Lo respetan `render`, `fotograma`, `hoja`, `unificar` (video y portada) y `chequeos`. En 16:9 no
  hay zonas seguras de apps verticales (`zonas` no mide, `hoja`/`fotograma` no las superponen y el
  chequeo de zonas pasa) ni subtítulos quemados (se escriben `.srt`/`.ass`, no se queman). La escena
  fija su propio tamaño: `<html … data-ancho="1920" data-alto="1080">` (vista previa) y en su CSS
  `body, #lienzo { width: 1920px; height: 1080px; }`; el render inyecta `window.VM_LIENZO =
  {ancho, alto}`. `motor/vm-motion.js` adapta cámara, fondos y retícula al formato.
  Recompón las piezas para el ancho real. `motor/vm-3d.js` y la biblioteca 3D también toman
  el tamaño del lienzo; el `fov` es vertical, así que en 16:9 el mismo valor abarca más ancho.
- `voz.proveedor`: `elevenlabs` (por defecto; voz de `ELEVENLABS_VOICE_ID` en `.env` salvo que se indique
  `voz`; acepta `modelo`, `velocidad`, `estabilidad`, `similitud` y `estilo`), `edge-tts` (respaldo gratuito;
  usa `velocidad` y `tono`), `qwen3-tts` (solo si se pide; voces `Serena` y `Ryan`, tono en `voz.instruccion`
  y por escena en `voz_instruccion`), `kokoro` o `chatterbox`. Lo que falte en
  `voz`, `musica` o `subtitulos` se completa con `config/videomaker.json`.
- `voz.idioma` (ISO 639-1, cualquier idioma): idioma de la narración de ese video. Si falta, vale `VM_IDIOMA`
  de `.env` (la preferencia de quien usa el proyecto) y, si tampoco, `voz.idioma` de `config/videomaker.json`
  (`es`). Llega a ElevenLabs (`language_code`), a Qwen y a Whisper (alineación y `--verificar`); con edge-tts,
  salvo que se indique `voz.voz`, se usa la voz de `voces_por_idioma` de la configuración o la primera voz de
  Edge de ese idioma. `VM.cue`, los subtítulos y el mapeo de palabras comparan letras y cifras de cualquier
  alfabeto. El guion y el texto en pantalla se escriben en ese idioma; las claves del plan y los comandos no
  cambian. Queda anotado en `tiempos.json` (`idioma`).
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
- En historias y explicaciones cada escena es una imagen o un plano de 3–5 s; si la voz de una
  escena pide varios, el animador la parte en planos dentro de la misma escena (`V.plano`). `visual.tipo`
  es la escala (`plano_general`, `plano_medio`, `primer_plano`, `plano_detalle`, `punto_de_vista`,
  `interfaz`). Vocabulario de planos y movimientos (consulta, no plantilla):
  `.claude/skills/instrucciones-generacion/referencia.md`.
- Bloque `mundo` (opcional, raíz del archivo): lista las **piezas** que se construyen una vez y se
  reutilizan entre escenas, **una frase cada una**.
  `{"decorados": {"<id>": {"descripcion", "luz", "reutiliza"}}, "personajes": {"<id>": {…}},
  "utileria": {"<id>": {"descripcion", "texto", "estados"}}, "luces": {"<id>": "…"},
  "reglas": ["…"]}`. Ids en minúsculas con guion bajo; `reutiliza` apunta a la escena de un
  episodio anterior donde ya está construido, o `null`. Cada id será un archivo en
  `escenas/mundo/<id>.js` (sección 5).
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

Cada escena es un HTML autónomo de 1080×1920 en `escenas/escena_NN.html` (1920×1080 si el video
declara `"formato": "16:9"`, §3).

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

Al inicio del `<script>` de una escena con acción, un comentario `FÍSICA:` con la cadena causal de
cada acción (`.claude/skills/principios-animacion/fisica.md` §1); el plan trae `fisica` por escena
como punto de partida. No es una regla del render, sino la forma de pensar la acción antes de
codificarla.

Reglas obligatorias (el render es cuadro a cuadro, no en tiempo real):

1. Toda animación depende solo del tiempo `t` que entrega el runtime: GSAP dentro de `VM.tl`,
   animaciones CSS `@keyframes` (el runtime las pausa y las posiciona en `t`) o `VM.onFrame`.
2. Prohibido `setTimeout`, `setInterval`, `requestAnimationFrame`, `Date.now`, `performance.now`,
   `Math.random` sin semilla, transiciones CSS (`transition:`), `<video>`, `<audio>` y recursos de
   red (CDN, fuentes o imágenes remotas). Todo recurso es local al proyecto (`motor/`, `assets/` o la
   carpeta del video); las cargas 3D de imagen, HDRI y modelo las espera `VM.listo()`.
3. La escena dura exactamente `VM.duracion`; debe verse completa y coherente en `t = 0` (sin
   pantalla vacía en el primer cuadro) y sostener movimiento hasta el final.
4. En vertical compón alrededor de (540, 960) usando los 1080×1920. El centro de la zona
   segura no es el del encuadre. El sujeto, el decorado y la interfaz pueden ocupar todo el plano.
   Protege con `VM.zona` solo los detalles a distinguir y el texto (centrado en x = 540,
   ancho ≤ 700 px, y 290–1440). Marca esos detalles con `data-importante`. Usa `data-decorativo`
   o `data-sin-lectura` para fondo o texto de ambientación. Prevalece la marca más cercana.
5. Por defecto los subtítulos NO se dibujan en la escena: se queman en la unificación, centrados
   en `subtitulos.posicion_y`; deja libre esa franja (±110 px). Excepción: los estilos que traen
   su propio subtítulo (por ejemplo arriba, palabra a palabra) lo dibujan en la
   escena con `motor/vm-subtitulos.js` (`VMSubtitulos.crear({...})`, a partir de las marcas por
   palabra); en ese caso `instrucciones.json` lleva `"subtitulos": {"activo": false}` para que
   no se quemen además los estándar (el `.srt` se sigue generando). Ningún subtítulo lleva cajas de
   selección (recuadros con asas) alrededor de palabras; para destacar una palabra, solo color.
6. Fuentes: solo las de `assets/fonts/fuentes.css`. Imágenes: SVG en línea, dibujadas por código, o archivos locales (PNG/JPG/WebP,
   HDRI `.hdr`, modelos `.glb`) bajo `assets/texturas|hdri|modelos/` (licencia CC0, ver el LEEME de cada
   carpeta) o en la carpeta del video; en 3D se cargan con `V.cargarTextura`, `V.materialPBR`,
   `V.entornoHDR` y `V.cargarModelo` (`motor/API.md` §2.4b). Siguen prohibidos los recursos de red.
7. Sin dependencias fuera de `motor/` y `assets/`, con dos excepciones: los archivos de mundo del
   propio video (`escenas/mundo/*.js`, o `escenas/mundo.js` en videos antiguos; ver «Mundo
   compartido») y las piezas de `biblioteca/piezas/<id>.js` (`<script src="../../../biblioteca/piezas/<id>.js">`
   tras `motor/vm-biblioteca.js`, más las de su `requiere`, p. ej. `persona_realista.js` con `persona.js`; `motor/API.md` §4b). El render bloquea toda petición http(s).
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
documentada en la cabecera de `motor/vm-3d.js` (texturas de imagen PBR, HDRI y modelos glTF locales:
`motor/API.md` §2.4b); la guía de uso, en
`.claude/skills/animacion-cinematografica/`.

`motor/vm-utileria.js` (`VMUtileria.crear`) agrega, sobre ese motor, lo que necesita una historia:
atmósfera nocturna, luminarias con cono, halo y parpadeo, figura humana articulada, manos en
punto de vista, presencias, utilería con texto legible (teléfono, contador, panel LED, monitor),
decorados modulares (calle, carretera, interior de coche, habitación, pasillo, bosque, agua) y
tarjetas de decisión A/B.

### Escenas Manim

Para fórmulas y animación matemática (skill `matematica-manim`) una escena puede ser un script de
[Manim Community](https://www.manim.community/) en vez de un HTML:

- En el plan: `escenas[i].visual.tipo = "manim"`; la escena es Manim si además existe `escenas/escena_NN.py`
  (sin el `.py`, `render` espera un HTML). Mezclar escenas HTML y Manim en un video es normal.
- El `.py` define una clase que hereda de `EscenaVM`, `EscenaVMCamara` o `EscenaVM3D`
  (`from vm_manim import EscenaVM`, en `motor/manim/vm_manim.py`; su cabecera documenta la API:
  `dur`, `cue(palabra)`, `fin`, `esperar_hasta(t)`, `cerrar()`, `zona`, `ajustar`, `paleta`, `fuente`).
  `render` pasa por variables de entorno `VM_VIDEO` y `VM_ESCENA` la escena y el video.
- Manim corre en su propio entorno (`~/.videomaker/venv-manim`; requiere LaTeX/MiKTeX). `render` lo ejecuta
  con el lienzo y los fps del video (marco de 8 unidades de alto: 4,5 × 8 en 9:16, 14,22 × 8 en 16:9) y
  normaliza con ffmpeg al mismo códec, pixel format y número exacto de cuadros de `tiempos.json` (congela el
  último cuadro o recorta). La escena deja `escenas/escena_NN.mp4` como cualquier otra; `unificar` no las distingue.
- Caché (`escenas/.render_cache.json`): hash del `.py`, de `motor/manim/vm_manim.py`, de la escena en
  `tiempos.json` (duración, cuadros, palabras), fps, lienzo y `estilo.paleta`.
- `hoja` extrae los cuadros del mp4; `zonas` y los chequeos que usan el DOM omiten estas escenas;
  `chequeos` acepta el `.py` en lugar del `.html` como entregable.

### Mundo compartido

Un video de muchos planos construye su mundo una sola vez y cada plano solo dirige cámara, luz y
acción. El mundo es **modular**: un archivo por pieza, para que cambiar un personaje sea tocar un
archivo y para que el render solo rehaga las escenas que lo cargan.

1. `escenas/mundo/base.js` llama a `VMMundo.definir({nombre, crear, orden?, inicios?, inicial,
   cambios, animar, …luces comunes})`. Cada pieza del bloque `mundo` de `instrucciones.json` (personaje,
   decorado, utilería) vive en `escenas/mundo/<pieza>.js` y se registra con
   `VMMundo.pieza("id", (U, M) => objeto)` o, si aporta varias cosas, `VMMundo.ampliar({piezas,
   cambios, inicial, animar})`. Una pieza pide otra con `M.usar(id)`. Cada archivo abre con un
   comentario de cabecera (qué es, qué devuelve, cómo se usa): es lo único que leen los demás.
2. Cada `escena_NN.html` carga, en este orden: `tiempos.js`, gsap, three, `vm-runtime.js`,
   `vm-3d.js`, `vm-subtitulos.js`, `vm-utileria.js`, `vm-mundo.js`, `mundo/base.js` y **solo** los
   archivos de las piezas que monta; luego `const M = VMMundo.montar({piezas: [...]})` y dirige con
   `M.V.plano(...)`. Pedir una pieza sin cargar su archivo lanza un error que la nombra.
3. Tiempo de historia: `M.tv(t)` es el segundo del video (`inicio` de la escena + `t`); lo que
   avanza solo en el mundo (hora, cuentas atrás, luces) se escribe en función de `tv`.
4. Continuidad: `cambios: {escena_05: {...}}` declara lo que ese plano deja cambiado; `M.estado`
   es el estado al empezar el plano (inicial + cambios de los planos anteriores) y
   `M.estadoFinal` incluye el del plano actual.
5. Reparto: un animador construye el mundo y la **escena ancla** (`direccion.ancla`); después el resto
   de las escenas se reparte entre varios animadores en paralelo (hasta 6 contiguas cada uno), que no
   editan el mundo. Los cambios posteriores a una pieza los hace un `retocador`; `vm piezas <video>`
   dice qué archivo define cada pieza y qué escenas la usan, y la caché de render invalida solo esas.
6. Un `escenas/mundo.js` único con `VMMundo.definir({…piezas})` sigue valiendo (videos antiguos).
   Antes de escribir una pieza se busca en la biblioteca (`vm biblioteca buscar <texto>`); si existe, su
   archivo de mundo es una línea: `VMBiblioteca.mundo("id", "<pieza>", {…parámetros, tema})`.
7. `render` solo toma `escena_*.html`; `fotograma` y `zonas` funcionan igual.

La API completa está en la cabecera de `motor/vm-mundo.js` y en `motor/API.md` §4. Si hay un estilo
de historias en `estilos/` con un mundo en sus `componentes/`, sirve de ejemplo.

Vista previa: abrir el HTML en el navegador reproduce la escena en bucle en tiempo real, escalada
a la ventana. Teclas: `z` muestra u oculta las zonas seguras, `espacio` pausa, flechas avanzan un
cuadro. Con `?t=1.5` se congela en ese segundo.

Los bocetos opcionales (`storyboard/escena_NN.html`, hechos con `motor/vm-boceto.js`) usan el mismo
contrato sin `tiempos.js`; solo se generan si el usuario pide ver bocetos (`vm storyboard`) y
ninguna etapa los toma como entrada.

## 6. Comandos

| Comando | Qué hace |
|---|---|
| `entorno` | Verifica herramientas, GPU, fuentes y claves configuradas; lista lo que falta |
| `nuevo "<tema>" [--fecha F]` | Crea `videos/AAAA-MM-DD_slug/` con `estado.json` y devuelve la ruta |
| `guion texto\|fijar <video>` | `texto`: imprime la narración de `## Texto` (una línea por cita, `[PERSONAJE]` si lo hay). `fijar`: escribe `guion.lock` (huella de la narración); desde entonces `validar` rechaza cualquier diferencia |
| `validar <video> [--voz]` | Valida `instrucciones.json` contra el esquema y las reglas de la sección 3, y su narración contra `guion.md` (y `guion.lock` si existe) |
| `web <url> <video> [--secciones N]` | Toma la web de un producto: capturas de escritorio y móvil (hero y página completa), una por sección, logo, paleta, fuentes y textos → `fuente_web/` (`marca.json`, `textos.md`). Oculta avisos de cookies sin aceptarlos |
| `estado [<video>] [--json]` | Dónde está un video (etapas, escenas, caché de render, chequeos, costo) y el siguiente paso, en pocas líneas; sin argumento, lista los videos |
| `motion <video o archivo.mp4 o carpeta de MP4>` [`--t 1.3,5`] | Hoja de ritmo y métricas en `revision/motion/` para un montaje o `tmp/motion/<nombre>/` para referencias. Ráfagas de seis cuadros por unión e instante indicado. Con estilo motion se ejecuta al chequear el MP4. |
| `ficha <video> 2-5,8` (dirección y vecinas una vez) · `ficha <video> N` · `ficha <video> --t S` [`--json`] | Ficha de una escena en ≤ 40 líneas: narración, tiempos por palabra, idea, física, texto en pantalla, sfx, piezas del mundo, `direccion` recortada y estado de la caché. Con `--t`, la escena que cae en ese segundo del video final |
| `piezas <video> [--pieza X]` | Piezas del mundo y de la biblioteca: archivo que define cada una y escenas que la usan. Con `--pieza X` (id o nombre de archivo, p. ej. `base`), solo sus escenas, listas para `render --escena` |
| `biblioteca listar` · `buscar <texto>` · `info <id>` · `hoja [<id>] [--tema T]` · `indexar` | Piezas 3D reutilizables (`biblioteca/`): buscar antes de construir, API de una pieza, hoja de contacto de sus muestras (`biblioteca/hojas/`), validar y escribir `biblioteca/catalogo.json`. Convenciones: `biblioteca/LEEME.md` |
| `produccion <video> [--desde E] [--hasta E] [--escena 3,7] [--forzar] [--borrador] [--procesos N] [--sin-marcas]` | Encadena `voz`, `render`, `efectos` (`sfx-ia`), `unificar`, `zonas`, `chequeos` y `costos` (E ∈ voz, render, efectos, unificar, zonas, chequeos, costos) con una línea por etapa; `render` y `efectos` corren en paralelo; `--forzar` hace que el render ignore su caché; `--escena` aplica al render. Salida completa en `registro/<etapa>.log`; marca las etapas de costos `audio` y `unificacion` |
| `hoja <video> N [--t 0,1.5,…] [-n 6] [--sin-zonas]` | Hoja de contacto reducida de una escena con zonas y segundos rotulados → `revision/hojas/escena_NN.jpg` |
| `hoja <video> N --rafaga 1.2 [--seguir "#pieza"]` | Hasta nueve cuadros consecutivos alrededor de un segundo local del HTML → `revision/hojas/escena_NN_rafaga.jpg`. Con selector CSS imprime centro y desplazamiento en pantalla por cuadro. |
| `hoja <video> --video [--escenas 3,7]` | Una sola hoja con un cuadro a mitad de cada escena (o de las indicadas) → `revision/hojas/video.jpg` |
| `voz <video> [--proveedor P] [--voz V] [--alinear] [--verificar] [--forzar] [--tono-semitonos N] [--acelerar F] [--tempo F]` | Genera audio por escena (con caché), `audio/voz.wav`, `tiempos.json` y `tiempos.js`; `--verificar` transcribe cada escena y avisa si lo que se oye se parece poco al guion |
| `elevenlabs cuota\|modelos\|voces\|biblioteca\|muestra <voice_id>` | Prueba voces de ElevenLabs sin hacer un video: cuota, modelos con español, voces de la cuenta, búsqueda en la Voice Library y un MP3 de muestra en `muestras_voz/` (solo `muestra` gasta caracteres) |
| `fotograma <html> --t S [-o png] [--zonas] [--consulta "a=1;b=2"]` · `fotograma --video <video> --escena N …` | Captura un cuadro de una escena en el segundo S; `--zonas` superpone las zonas no seguras; `--consulta` (o `ruta.html?a=1;b=2`) pasa parámetros a la página: sepáralos con **`;`** (cmd interpreta el `&` antes de que llegue a `vm.cmd`; el `&` solo vale si llega intacto) |
| `render <video> [--escena 3,7] [--forzar] [--borrador] [--procesos N] [--desenfoque M] [--desenfoque-modo pagina\|capturas]` | Renderiza las escenas HTML a `escenas/escena_NN.mp4`; solo las que cambiaron según `escenas/.render_cache.json` (`--forzar` ignora la caché) |
| `manim doctor` · `manim escena <video> N` · `manim render <video> [--escena N] [--forzar]` | Escenas de Manim Community (§5, «Escenas Manim»): `doctor` comprueba el entorno `~/.videomaker/venv-manim`, LaTeX y ffmpeg y renderiza una fórmula; `escena` crea el esqueleto `escenas/escena_NN.py`; `render` renderiza solo las escenas Manim (con caché) |
| `hoja <video> --poses [--escenas 4,5]` | Una hoja con la imagen que representa a cada escena (`pose_t`, o el 60 %), su frase y `se_entiende` debajo → `revision/hojas/poses.jpg` |
| `simular <video> [--escena 3,7 \| --pieza X]` | Qué voz, escenas y efectos rehará la próxima producción y cuánto tarda; no ejecuta nada |
| `motor estado\|fijar\|actualizar <video> [--pieza X]` · `motor fijar --todos` | Versión del motor con la que se hizo el video: ver diferencias, fijarla o adoptar la vigente |
| `version listar\|guardar\|volver <video> [N]` | Versiones de un video; `volver` guarda antes el estado actual |
| `limpiar [<video>] [--conservar 3] [--entregas] [--aplicar]` | Espacio recuperable (versiones antiguas, borradores, copias del motor sin uso). Solo muestra; `--aplicar` borra |
| `metricas [<video>] [--json]` | Costo, versiones, minutos de cómputo y escenas repetidas por video |
| `pruebas [--todo]` | Pruebas unitarias; `--todo` añade un montaje sintético completo |
| `zonas <video> [--escena N] [--rapido] [--diagnostico] [--sin-lectura]` | Mide en el navegador las cajas de textos y elementos `data-importante` de cada escena en varios instantes y las compara con la zona segura; recorre además cada escena para medir el tiempo de lectura de sus textos → `revision/zonas_dom.json` |
| `sfx` | Regenera el set de efectos de sonido procedurales en `assets/sfx/` (no se usa en videos nuevos) |
| `sfx-ia "<prompt>" --nombre N [--duracion S] [--variantes K] [--semilla N]` · `sfx-ia <video> [--forzar]` | Efectos con Stable Audio 3 local: a la biblioteca `assets/sfx/ia/`, o los sfx con `prompt` de un video |
| `musica <video> [--animo A] [--bpm N]` | Genera o copia `audio/musica.wav` con la duración total y escribe el pulso de la música: `audio/pulsos.json` y `pulsos.js` (`window.VM_PULSOS = {bpm, pulsos: [s…], fuerza, confianza, origen}`). En música procedural la rejilla es exacta; en una pista de `assets/musica/` se detecta (tempo y fase; `musica.bpm` fuerza el tempo) y, si la pista no tiene pulso claro, la lista queda vacía. Para cortar al pulso se ejecuta tras la voz y antes de animar; la escena carga `../pulsos.js` y usa `VM.pulsos` / `VM.alPulso` (`motor/API.md` §1) |
| `unificar <video> [--sin-subtitulos] [--sin-musica] [--sin-version] [--musica-nueva]` | Subtítulos, mezcla de audio, `video_final.mp4`, `portada.png`; guarda la entrega en `versiones/` (`--sin-version` lo evita) |
| `chequeos <video> [--visual]` | Chequeos técnicos automáticos → `revision/chequeos.json` |
| `costos marcar\|externo\|calcular <video> …` | Registro de costos por etapa y modelo |
| `estilos listar\|buscar\|validar\|ejemplos` | Consulta la carpeta `estilos/`; `ejemplos` genera `ejemplos/<componente>.jpg` (hoja de 6 instantes) de cada componente |
| `storyboard <video> [--escena N]` | **Opcional**, solo si el usuario pide ver bocetos: renderiza `storyboard/escena_NN.html` → PNG y arma `storyboard/hoja.png` |
| `material-revision <video> [--semilla N]` | **Solo en una revisión con agentes pedida por el usuario**: prepara fotogramas y datos para los tres revisores en `revision/` |

Detalles de comportamiento:

- `config/local.json` (no versionado) se aplica encima de `config/videomaker.json`. Orden de los ajustes: plan del video,
  `formatos.<tipo_video>`, configuración general.
- `motor.lock` se crea en el primer render final. Desde entonces la caché, `render`, `hoja`, `fotograma` y `zonas` usan
  esas copias aunque el proyecto cambie. Un video anterior sin `motor.lock` se adopta solo: conserva los MP4 si ningún
  archivo propio es más nuevo que ellos, y lo avisa.
- `render` reparte las escenas largas en tramos de unos `render.cuadros_por_tramo` cuadros y los une sin recodificar.
- `chequeos` avisa también de zonas quemadas (más del 15 % del cuadro casi blanco sin ser el fondo de la escena) y, en
  explicaciones, de un fondo que pasa de cálido a frío entre escenas más de dos veces.
- `sfx-ia` repite una vez cada efecto que falla; si vuelve a fallar, avisa y la producción sigue.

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
  `--borrador` no lo aplica. Con `render.desenfoque_modo: "pagina"` (por defecto; `--desenfoque-modo`), si la
  escena tiene una vista VM3D con post, la GPU promedia las muestras del 3D y basta una captura por cuadro
  (`__vm.seekMuestras`); el DOM queda en el instante del cuadro, sin desenfoque. Sin VM3D, o con
  `"capturas"`, se captura cada muestra y ffmpeg las promedia (el tiempo se multiplica por las muestras).
  Las escenas no cambian: `seek(t)` sigue siendo el contrato. Cada proceso del render reutiliza su Chrome entre
  escenas (un contexto nuevo por escena; se recicla cada `render.reciclar_navegador` escenas) y reparte primero
  las escenas más largas.
- `render` admite `--procesos N`; `--borrador` escribe solo en `borradores/` con caché propia. En producción termina en render.
  Sin ajuste manual, el paralelismo respeta el límite configurado, CPU, RAM libre en Windows
  y memoria gráfica disponible en lotes 3D con `nvidia-smi`. Sin NVENC se usa libx264.
- Caché de render: la clave de cada escena (sha1) cubre su HTML, los archivos locales que referencia
  (entre ellos los archivos de mundo que carga), su entrada en `tiempos.json`, su `inicio` absoluto
  si carga el mundo o `pulsos.js` y los parámetros de render. Cambiar una pieza del mundo invalida solo las
  escenas que cargan su archivo; cambiar `base.js` invalida todas. `--forzar` ignora la caché y
  `--escena 3,7` limita el render. `estado` informa cuántas escenas están al día.
- `unificar` genera la música si cambian la fuente, el tempo, la duración o los parámetros de síntesis.
  El primer montaje conserva la música antigua sin firma de duración compatible y los efectos sin firma.
  Si ya cambiaste sus instrucciones, usa `musica` o `sfx-ia --forzar` antes de montar.
  El montaje acepta el desenfoque manual del render anterior y escribe siempre
  `subtitulos.ass` y `.srt`, y admite `--sin-subtitulos` y `--sin-musica`.
- `fotograma` admite `--video <video> --escena N` (y `--storyboard` para bocetos opcionales); sin
  `-o` guarda en `VIDEOMAKER_HOME/tmp` e imprime la ruta.
- `zonas` reporta en `revision/zonas_dom.json`, además de lo que sale de la zona segura o invade
  la franja de subtítulos: `solapes` (tipo `cajas`: dos textos, o un texto y un elemento
  importante, que se pisan; tipo `fondo_recargado`: un texto con trazos, bordes u otro dibujo
  detrás; cada uno con `severidad` y `cifra: true` si afecta a un número), `centrado` por escena
  (desviación del contenido respecto de x = 540), `bloques_anchos` (texto de más de 700 px) y
  `avisos_centrado`. `--diagnostico` imprime las métricas por texto. `chequeos` resume estos indicios como avisos.
  En producción `zonas --rapido` mide geometría de textos (≥48 px), sus solapes, subtítulos y detalles marcados.
  `--escena N` escribe `revision/zonas/escena_NN.json` sin sustituir el informe del conjunto.
  El análisis de movimiento y las hojas de montaje se solicitan con `chequeos --visual`.
- `zonas` mide también el **tiempo de lectura** (`lectura` en `zonas_dom.json`; aviso `lectura` en
  `chequeos`): recorre cada escena cada 0,2 s y lista los textos de 64 px o más (o `data-importante`)
  cuyo tramo continuo más largo a la vista es menor que 0,3 s + 0,3 s por palabra (mínimo 0,6 s). No se
  mide lo que la voz dice en esa escena (se oye además de leerse) ni lo marcado con `data-sin-lectura`
  (texto que no se pretende leer entero). Un contador se sigue por su elemento aunque la cifra cambie.
  Una escena que tarda más de 20 s en recorrerse se deja sin medir, con aviso. `--sin-lectura` lo omite.
- Los subtítulos quemados nunca superan 700 px de ancho (parten en dos líneas o reducen tamaño).
- `material-revision` (solo con revisión con agentes pedida) escribe `revision/README.md` (qué material
  lee cada revisor), `revision/sincronia.json`, `revision/ritmo.json`, `revision/hoja_ritmo.jpg` y
  `revision/fotogramas/{zonas,sincronia,ritmo}/`. El orquestador guarda el informe de cada revisor
  en `revision/informe_<revisor>.md` (`zonas-seguras`, `sincronia`, `ritmo-gancho`); ver la skill
  `revision`.

## 7. Registro de costos

- `estado.json` guarda `etapas: [{"etapa": "guion", "inicio": ISO, "fin": ISO}]` y
  `externos: [{"servicio", "usd", "detalle", "etapa"}]`.
- `.\vm.cmd costos marcar <video> <etapa> inicio|fin` registra la marca de tiempo.
  Etapas: `guion`, `instrucciones`, `audio`, `animacion`, `unificacion`, `cambios`, `revision`,
  `entrega`, `publicacion`.
- `.\vm.cmd costos calcular <video>` lee las transcripciones de Claude Code del proyecto
  (`~/.claude/projects/<proyecto>/**/*.jsonl`, solo lectura), toma cada mensaje `assistant` con
  `message.usage` cuyo `timestamp` cae dentro de la ventana de una etapa, deduplica por
  `message.id`, agrupa por etapa y modelo, y valoriza con `config/precios.json`. Incluye los
  subagentes (mensajes con `isSidechain` o archivos de subagente). Suma los costos externos.
  Escribe `costos.json` y `costos.md`.
- Solo se cuentan las sesiones cuyas transcripciones nombran la carpeta del video (otras sesiones
  abiertas a la vez en el proyecto no contaminan el costo); `--todas-las-sesiones` lo desactiva.
- `produccion --hasta voz` abre automáticamente `animacion` hasta la siguiente etapa.
  Tras la primera entrega, lo que se gaste se anota en la etapa `cambios`; `costos` desglosa por versión y
  avisa (`incompleto`) si faltan etapas o precios de algún modelo. El desglose por agente anonimizado solo atribuye a una
  escena los mensajes que editan un único archivo de escena. Los demás son compartidos.
  Las ventanas de tiempo y la mención del video son aproximaciones. Si se mezclan proyectos
  en una sesión puede haber atribuciones ambiguas. `costos calcular` con `--desde` o `--hasta` escribe
  `costos_intervalo.json/md` y excluye gastos históricos sin fecha. Los tiempos efectivos y
  códigos de salida de los procesos se guardan en `registro/ejecuciones.jsonl`.

### 7.1. Tiempo compartido y capas opcionales

- En el HTML, antes de `VM.listo()`, asigna `VM.eventos = {clic: [t1,t2], impacto: t3}` con los
  mismos segundos locales que animan el contacto. El render guarda `escenas/escena_NN.eventos.json`.
  Un solo efecto con `"en":"evento:clic"` se reproduce en cada marca. Un evento ausente o fuera
  de tiempo es un error de datos. Los tiempos pueden venir de `VM.cue` o `VM.alPulso`.
- `VM.reposos = [[1.2, 2.1]]` reutiliza una captura durante un intervalo **completamente**
  inmóvil. Incluye cámara, partículas y subtítulos. Los bordes conservan el muestreo del obturador.
- Para un rótulo o efecto independiente crea `capas/escena_02.30-60.html` junto a `escenas/`
  dentro del video. Usa el contrato HTML de escena con `data-escena="escena_02"`, fondo
  `html,body,#lienzo{background:transparent}` y el mismo tiempo local. El intervalo incluye el
  cuadro 30 y excluye el 60. En `unificar` se capturan solo esos cuadros con alfa, se conservan
  en la caché temporal y se componen en orden de nombre antes del ASS. Cambiar esa capa
  no invalida el MP4 3D. Las capas no se incluyen en la portada base ni en las mediciones DOM
  de la escena. Usa esta opción cuando compense separar el contenido, sin duplicar subtítulos.
- El montaje sin capas ni ASS copia el video H.264 ya codificado. El archivo entregado se
  identifica en `registro/salida.json` incluso si el nombre habitual quedó bloqueado.

## 8. Skills de estilo

Un estilo son **lineamientos**: explica el objetivo visual (cómo se ve y qué se siente) y deja libre cómo
resolver cada escena. No es un instructivo para generar escenas: lo que se enseña con imágenes vive en
los ejemplos. **El color y la tipografía se deciden en cada proyecto** (`instrucciones.json` →
`estilo.paleta` y `estilo.fuentes`); excepción: los estilos donde el color o la letra son la técnica
(neón, pixel) pueden fijarlos.

`estilos/<nombre>/SKILL.md` sigue el estándar Agent Skills (frontmatter `name: estilo-<nombre>`,
`description`, `tipo: base|capturado`, `alias` opcional) y ocupa como máximo ~70 líneas. Secciones, en
este orden: **Objetivo visual** (un párrafo: qué siente quien lo ve y qué imagen queda) · *Paleta de
colores* (opcional, solo si el color es la técnica) · **Lo que lo define** (5–8 rasgos de una línea, con
su número o proporción si lo tienen; incluye tipografía como tratamiento y subtítulos con el bloque
```json `subtitulos` en una línea) · **Libertades** (qué decide cada proyecto) · **Evitar** (los errores
que delatan que no es el estilo) · **Ejemplos** (tabla: imagen, componente, qué demuestra, defectos
conocidos) · **Herramientas** (sugerencia de motores o piezas del motor, 2–4 líneas) · *Ajustes del
usuario* (opcional) · *Evidencia* (solo capturados). Sin pasos, recetas de código, listas exhaustivas de
funciones del motor ni valores de cámara por plano.

- `estilos/<nombre>/componentes/*.html` (opcional): escenas de ejemplo escritas desde cero que cumplen
  el contrato de la sección 5 (se prueban con `.\vm.cmd fotograma`) y la coherencia de
  `principios-animacion` §11. Son el repertorio de lo que se espera; sus colores, fuentes y textos son de
  ejemplo y no se copian a un video. Un componente con defectos se corrige o se anota en «Defectos
  conocidos» de la tabla de Ejemplos.
- `estilos/<nombre>/ejemplos/<componente>.jpg`: hoja de contacto de 6 instantes (≤ 250 KB, ~1200 px)
  de cada componente; se genera con `.\vm.cmd estilos ejemplos <estilo>|--todos`. El animador los mira
  antes de animar. Sin componentes, la tabla dice «sin ejemplos todavía».
- Si un estilo fija fuentes, se citan como `- Fuente <rol>: \`Nombre\`` (el validador comprueba que
  existan en `assets/fonts/fuentes.css`). `estilos validar` avisa de colores hex fuera de «Paleta de
  colores», de componentes sin imagen o sin mención en «Ejemplos» y de SKILL.md de más de ~80 líneas.
- Estilos capturados desde una cuenta agregan al final `Evidencia` (qué se observó y en qué video) y
  `referencias.md` con enlaces; no incluyen imágenes, logotipos, personajes ni gráficos ajenos.
- `estilos/_plantilla/` es la plantilla para crear un estilo nuevo.
- `.\vm.cmd estilos buscar <nombre>` resuelve un estilo por nombre o alias (campo `alias` del
  frontmatter).
