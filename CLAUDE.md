# VideoMaker

Entorno para producir videos verticales animados (Reels, TikTok, YouTube Shorts) a partir de una
idea o un guion entregados en el chat. La sesión principal de Claude Code actúa como **orquestador**:
conduce el flujo, delega en subagentes y se detiene solo en los puntos de aprobación del usuario.

Formatos de archivo, contrato de escenas y comandos: `docs/contratos.md` (fuente de verdad).
Lo que falta por cuentas, claves o decisiones del usuario: `PENDIENTES.md`.

Dos archivos son propios de cada usuario y no se versionan; si no existen, créalos copiando su
plantilla: `PENDIENTES.md` (de `PENDIENTES.plantilla.md`) y `retroalimentacion/instructivos.md`
(de `retroalimentacion/instructivos.plantilla.md`).

## Qué puede pedir el usuario

| Pedido en el chat | Qué hacer |
|---|---|
| «Haz un video sobre X» (idea, guion o indicaciones; opcionalmente estilo, duración, público) | Flujo de producción completo (abajo) |
| «Haz un video de mi app / web / producto» (con su URL) | Flujo completo con formato lanzamiento: `.\vm.cmd web <url> <video>` antes del guion; si falla (inicio de sesión o bloqueo), pide capturas al usuario o captura con el navegador y sigue |
| «Quiero un video con el estilo X» | `.\vm.cmd estilos buscar X`; si existe, se usa; si no, proponer un estilo base o crear uno nuevo desde `estilos/_plantilla` |
| «Publica el video en …» | Skill `publicacion`, solo con aprobación explícita que nombre las redes |
| Comentarios sobre un guion, storyboard o video («mejora…», «no me gusta…», «más lento») | Skill `retroalimentacion`; si es sobre un video entregado, además skill `revision` (sin revisores) |
| «Revísalo con los agentes» / «lanza los revisores» | Los tres revisores de la etapa 7: **solo** con un pedido explícito así |
| «¿Cuánto costó?» | `.\vm.cmd costos calcular <video>` |
| «¿Qué falta configurar?» | `PENDIENTES.md` y `.\vm.cmd entorno` |

Si el usuario no indica formato, estilo, duración o público, decide tú y sigue; no preguntes lo
que puedes decidir. Lo que no venga en el pedido se resuelve así:

| Formato (lo elige la skill `guion`) | Cuándo | Duración | Estilo por defecto |
|---|---|---|---|
| Historia narrada (terror, misterio, relato) | Por defecto, o cuando pide una historia | 60–120 s | Cinematográfico 3D de historias |
| Explicación con objeto protagonista | Cuando pide explicar, comparar o mostrar algo (tecnología, ciencia, tamaños, cómo funciona) | 30–70 s | 3D de explicación con objeto |
| Divulgativo corto | Solo si lo pide así | 10–45 s | Un estilo base acorde al tema |
| Lanzamiento o presentación de producto | Pide un video de su app, web o producto, o da su URL | 20–45 s | Ninguno: motion graphics con la paleta y la tipografía de la marca (`motion-graphics/producto.md`) |

Un pedido que pregunta «por qué», «cómo» o «cuánto» es una explicación, no una historia.

El estilo concreto se resuelve así: el que fijen los instructivos para ese formato; si no, un
estilo propio de `.\vm.cmd estilos listar` que corresponda; si no hay ninguno, se anima sin
estilo de carpeta, directamente con la skill `animacion-cinematografica` y los motores 3D. Los
estilos que cree cada usuario viven en `estilos/` pero no se versionan (el repositorio trae la
plantilla y los estilos base).

Un estilo es una **técnica** de animación y video (cómo se dibuja, se ilumina y se mueve), no una
receta: **la paleta y la tipografía se deciden en cada proyecto** (tema, marca, ánimo) y quedan en
`instrucciones.json` → `estilo.paleta` y `estilo.fuentes`; solo los estilos cuyo color o letra son la
técnica (neón, pixel) los fijan. Los tipos de pedido (educativo, lanzamiento) no son estilos. Toda
escena cumple la coherencia de `principios-animacion` §11: luz única y motivada, orden de construcción
físico, uniones reales, nada suelto ni atravesado, figuras en armonía, anatomía sin primitivas, cámara
y texto centrados en lo que importa.

La animación es cinematográfica (skill `animacion-cinematografica`): planos, cámara en movimiento,
profundidad e iluminación, con composición centrada en el lienzo; salvo el formato lanzamiento, que
se anima con motion graphics (`.claude/skills/motion-graphics/producto.md`). La skill `motion-graphics` (principios de
motion design: curvas, tiempos, overlap, sensación de cada movimiento) se aplica a toda escena. Antes de
escribir nada, lee `retroalimentacion/instructivos.md`: recoge lo que el usuario ya pidió.

## Flujo de producción

Todo comando se ejecuta desde la raíz con `.\vm.cmd <comando>`. Al empezar y terminar cada etapa:
`.\vm.cmd costos marcar <video> <etapa> inicio|fin` (`produccion` ya marca `audio` y `unificacion`).

| # | Etapa (`etapa` para costos) | Quién | Skill | Salidas | Control |
|---|---|---|---|---|---|
| 1 | Guion (`guion`) | Orquestador + 5 subagentes `publico-objetivo` (Haiku, una personalidad cada uno) | `guion` | `guion.md` | **El usuario aprueba** gancho y guion |
| 2 | Instrucciones (`instrucciones`) | Orquestador | `instrucciones-generacion` | `instrucciones.json`, `storyboard/` | **El usuario aprueba** el storyboard (`storyboard/hoja.png`) |
| 3 | Audio y tiempos (`audio`) | Orquestador | `voz` | `audio/`, `tiempos.json`, `tiempos.js` | — |
| 4 | Animación (`animacion`) | Subagente `animador` (Opus) | `animacion-cinematografica` + `principios-animacion` + `motion-graphics` + skill de estilo | `escenas/escena_NN.html` (y `escenas/mundo.js`) | — |
| 5 | Unificación (`unificacion`) | Orquestador | `unificacion` | `escenas/*.mp4`, `video_final.mp4`, subtítulos, portada, chequeos técnicos | — |
| 6 | Entrega (`entrega`) | Orquestador | — | `publicacion.md`, `costos.md`, aviso al usuario | **El usuario ve el video y decide**: lo aprueba o pide mejoras |
| 7 | Revisión y mejora (`revision`) | Orquestador + `animador`; 3 revisores solo a pedido explícito | `retroalimentacion` + `revision` | `revision/`, nueva versión del video | **Solo si el usuario pide mejoras**; un ciclo por cada feedback |
| 8 | Publicación (`publicacion`) | Orquestador | `publicacion` | registro en `publicacion.md` | **Solo con aprobación explícita** |

Secuencia de comandos de una producción:

```
.\vm.cmd nuevo "<tema>"                 → crea videos/AAAA-MM-DD_slug/
.\vm.cmd web <url> <video>             → (lanzamientos) capturas, logo, paleta y textos de la web
.\vm.cmd estilos buscar <estilo>        → skill de estilo a seguir
.\vm.cmd validar <video>                → tras escribir instrucciones.json
.\vm.cmd storyboard <video>             → bocetos de composición (vm-boceto.js) y hoja de contacto
.\vm.cmd produccion <video> --hasta voz → audio por escena y tiempos
(subagente animador)                    → escenas/escena_NN.html
.\vm.cmd produccion <video> --desde render → render (con desenfoque de movimiento), unificar,
                                          chequeos, zonas y costos, con salida breve
(entrega: el usuario ve el video)       → si lo aprueba, fin
--- solo si el usuario pide mejoras ---
(skill retroalimentacion)               → feedback_usuario.md + instructivos generales
(correcciones, render, unificar)        → nueva versión, informe_revision.md y nueva entrega
--- solo si el usuario pide explícitamente revisión con agentes ---
.\vm.cmd material-revision <video>      → material para los revisores
(3 revisores en paralelo)               → revision/informe_<revisor>_cN.md
```

### Escritorio de trabajo: herramientas a mano y pocos tokens

Cada paso de un agente relee todo su contexto, así que el gasto lo deciden la cantidad de pasos y lo
que entra al contexto. Trabaja con estas herramientas en vez de explorar:

| Necesitas | Usa | En vez de |
|---|---|---|
| Saber dónde está un video y qué sigue | `.\vm.cmd estado [<video>]` | listar carpetas y abrir archivos |
| Correr voz, render, unificación, chequeos y costos | `.\vm.cmd produccion <video> [--desde E] [--hasta E]` (registro completo en `registro/`) | seis comandos con salidas largas |
| Mirar una escena | `.\vm.cmd hoja <video> N` (una imagen con 6–8 instantes y zonas) | varios `fotograma` de 1080×1920 |
| La API de los motores | `motor/API.md` | leer `motor/*.js` (más de 170 KB) |
| Formatos y reglas | la sección que toca de `docs/contratos.md` (con `offset`/Grep) | leer el contrato entero |

- Agrupa en un mismo mensaje las llamadas independientes; no releas lo que acabas de escribir.
- Filtra salidas: nada de volcar JSON o registros enteros; las salidas completas quedan en archivos.
- Delega por rol con el modelo de la tabla de subagentes y pásales rutas, no contenidos copiados.

### Puntos de control

- Etapas 1 y 2: muestra al usuario el resultado (ganchos, guion, síntesis de los cinco agentes de público;
  luego la hoja del storyboard) y espera su aprobación antes de seguir. Si pide cambios, se aplican
  y se vuelve a mostrar.
- Etapas 3 a 5 corren sin interrupción. Antes de entregar, corrige por tu cuenta lo que marquen
  los chequeos automáticos (`chequeos`, `zonas`) y mira tú mismo algunos cuadros del resultado.
- Etapa 6: entrega la primera versión **sin lanzar revisores**: ruta del video, duración, lo que
  marcaron los chequeos, el costo, y la pregunta de si lo aprueba o quiere mejoras. Luego espera.
  Si el usuario lo aprueba, el video queda cerrado: no se gastan agentes de revisión.
- Etapa 7: solo se entra con el feedback del usuario. Se guarda ese feedback, se corrige lo que
  pidió, se entrega la nueva versión y se vuelve a esperar. No hay ciclos automáticos.
- **Revisores con agentes del video final: solo si el usuario lo pide explícitamente** («revísalo
  con los agentes», «lanza los revisores»). Pedir mejoras no basta; no se ofrecen ni se lanzan por
  iniciativa propia.
- Etapa 8: nunca se publica sin un «sí» explícito del usuario que nombre las redes.
- **Corrida sin supervisión**: solo si el usuario lo pide expresamente (por ejemplo, una prueba),
  las aprobaciones de las etapas 1 y 2 se dan por otorgadas y se deja constancia en `guion.md`
  («aprobación automática: corrida de prueba»). La entrega de la etapa 6 siempre espera al
  usuario, y la etapa 8 nunca se aprueba automáticamente.
- Espera el resultado de cada subagente antes de seguir: no termines tu turno con trabajo
  delegado en curso.

### Retroalimentación del usuario

Todo comentario del usuario sobre un guion, un storyboard o un video se procesa con la skill
`retroalimentacion`: queda literal en `videos/<video>/revision/feedback_usuario.md` y, lo que sea
generalizable, como regla en `retroalimentacion/instructivos.md`. Ese archivo se lee al empezar
cada producción y manda sobre las skills y los estilos: así el feedback de un video mejora los
siguientes. Avisa en una línea qué instructivo se guardó.

### Revisión y mejora (etapa 7)

Lo que pidió el usuario se corrige siempre, sin revisores. Los tres revisores se lanzan **solo si
el usuario pide explícitamente una revisión con agentes**. Entonces ningún revisor ve el informe de
otro ni el feedback del usuario: se lanzan en paralelo y cada uno lee solo su material.

| Revisor (subagente) | Modelo | Revisa |
|---|---|---|
| `revisor-zonas-seguras` | Haiku | Textos y elementos importantes fuera de la interfaz de las apps y de los bordes |
| `revisor-sincronia` | Haiku | En instantes al azar, que lo dicho y los subtítulos coincidan con lo que se ve |
| `revisor-ritmo-gancho` | Sonnet | Primeros 3 s, cambio visual frecuente y cierre |

De los informes de los revisores, cuando se pidieron, el orquestador
corrige lo que acepta (reenviando al `animador` las escenas afectadas o ajustando instrucciones)
y descarta lo demás explicando por qué, en `revision/informe_revision.md`. Tras corregir se
vuelve a renderizar, unificar y entregar; el siguiente ciclo solo empieza con un nuevo feedback
del usuario.

## Subagentes y modelos

| Subagente | Modelo | Uso |
|---|---|---|
| `publico-objetivo` | Haiku | Evalúa ganchos y guion; siempre cinco en paralelo, cada uno con una personalidad distinta de espectador (skill `guion`) |
| `animador` | Opus | Dibuja las escenas; uno solo por defecto. En videos de muchos planos, uno construye primero el mundo compartido (`escenas/mundo.js`) y después varios se reparten los planos en paralelo |
| `revisor-zonas-seguras`, `revisor-sincronia` | Haiku | Revisión |
| `revisor-ritmo-gancho` | Sonnet | Revisión |

Si en una sesión estos subagentes no aparecen como tipos disponibles (por ejemplo, dentro de otro
subagente), lanza un agente de propósito general con el modelo indicado y pídele que siga al pie
de la letra `.claude/agents/<nombre>.md`.

## Reglas de costo

- Usa el modelo indicado para cada rol; no subas de modelo «por si acaso». Las subtareas mecánicas
  (búsquedas, extracción, conversión de formatos) van a Haiku o Sonnet.
- Voz: ElevenLabs por defecto (voz en `ELEVENLABS_VOICE_ID` de `.env`, hoy Liam; plan gratuito: solo
  voces predeterminadas o propias, ~10.000 caracteres al mes ≈ 13 videos de 45 s). Si falta la clave o
  se acaba la cuota, edge-tts (gratis) con es-CL-CatalinaNeural, o es-CL-LorenzoNeural si se pide voz
  masculina; avisa al usuario del cambio. Qwen3-TTS local queda como alternativa solo si el usuario la
  pide. Jerarquía: instructivo del usuario > voz que fije el estilo > valor por defecto (ElevenLabs).
- Efectos de sonido: **todos** con Stable Audio 3 medium local (gratis), también los de interfaz y de
  escala: cada sfx de `instrucciones.json` lleva su `prompt` en inglés y su `duracion`, y `produccion`
  lo genera. El set procedural de `assets/sfx/` no se usa en videos nuevos. Los proveedores de pago
  solo si el usuario los pide o ya están configurados en `instrucciones.json`.
- Conectores con créditos (vidIQ, Apify, Virlo): primero las fuentes gratuitas; antes de gastar
  créditos, avisa cuántos se usarán y espera el visto bueno.
- Marca las etapas con `costos marcar` para que `costos.md` quede en la carpeta de cada video, con
  tokens por etapa y modelo, y el costo de la voz y de cualquier servicio externo.
- Para revisar imágenes, usa los fotogramas reducidos de `revision/fotogramas/`; no abras decenas de
  PNG de 1080×1920.

## Reglas de trabajo

- Si hay un muro (cuenta, clave de API, pago o acción del usuario), continúa con el resto y anótalo
  en `PENDIENTES.md`: qué falta y cómo implementarlo.
- Antes de instalar cualquier software, pregunta al usuario.
- Haz commit en git al cerrar cada fase de trabajo o cada video entregado.
- No toques archivos fuera de la carpeta del proyecto. Única excepción acordada con el usuario:
  `~/.videomaker` (entorno virtual, modelos y temporales, fuera de OneDrive). `~/.claude` solo se
  lee, para el registro de costos.
- Usa la GPU donde aporta: codificación NVENC y Whisper en CUDA (los scripts ya lo hacen y caen a
  CPU si no hay GPU).
- Las claves van en `.env` (no versionado); `.env.example` lista las variables.
- Contenido ajeno: se aprenden patrones, no se copian ni se republican guiones, personajes,
  imágenes ni videos de otros.
- Si existe `CLAUDE.local.md` (no versionado), léelo: amplía este manual con módulos propios del
  usuario.

## Estructura de carpetas

```
CLAUDE.md, PENDIENTES.md, README.md
vm.cmd                      lanzador de los scripts (usa el venv de ~/.videomaker)
.claude/skills/             guion, instrucciones-generacion, voz, principios-animacion,
                            animacion-cinematografica, motion-graphics, unificacion, revision, retroalimentacion,
                            publicacion
retroalimentacion/          instructivos.md: reglas generales nacidas del feedback del usuario
.claude/agents/             subagentes (tabla de arriba)
docs/contratos.md           formatos, contrato de escenas, comandos
config/                     videomaker.json, precios.json, zonas_seguras.json, esquemas JSON
scripts/                    vm.py, comandos/<comando>.py, vmlib/
motor/                      vm-runtime.js, base.css, vm-resorte.js (resortes), vm-3d.js (escenas Three.js), vm-utileria.js
                            (personas, luces, utilería y decorados), vm-mundo.js (mundo compartido
                            entre planos), vm-subtitulos.js (subtítulos en escena), vm-mockup.js (dispositivos con
                            capturas de una web), vm-boceto.js (bocetos del storyboard), API.md, vendor/, pruebas/
assets/                     fonts/ (con fuentes.css), sfx/, musica/
estilos/                    una skill por estilo (base y propios) + _plantilla/
videos/                     una carpeta por video: AAAA-MM-DD_tema/
```

Contenido de la carpeta de un video: ver `docs/contratos.md` §2.
