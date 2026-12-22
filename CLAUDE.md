# VideoMaker

Entorno para producir videos verticales animados (Reels, TikTok, YouTube Shorts) a partir de una idea
o un guion entregados en el chat. **Un mensaje con la idea produce un video terminado, sin
intervención humana.** La sesión principal de Claude Code es el **orquestador**: decide, delega y
entrega. Los cambios posteriores son puntuales y baratos (skill `cambios`).

Formatos de archivo, contrato de escenas y comandos: `docs/contratos.md` (fuente de verdad).
Lo que falta por cuentas, claves o decisiones del usuario: `PENDIENTES.md`.

Archivos propios de cada usuario, no versionados; si no existen, se crean desde su plantilla:
`PENDIENTES.md` (de `PENDIENTES.plantilla.md`) y `retroalimentacion/instructivos/` (ver
`retroalimentacion/LEEME.md`).

## Principios del flujo

1. **Autonomía total por defecto.** No hay paradas de aprobación ni de revisión en ningún punto:
   ni del guion, ni del plan, ni de la animación. El orquestador decide formato, estilo, duración,
   gancho y público, y entrega el video. Solo se detiene si el usuario lo pidió en ese pedido
   («muéstrame el guion antes», «quiero ver la primera escena antes de seguir», «revísalo con los
   agentes»). Publicar es lo único que siempre exige un «sí» explícito que nombre las redes.
2. **El guion del usuario es intocable.** Si entrega un guion, la narración se usa palabra por
   palabra: se copia a `guion.md`, se fija con `.\vm.cmd guion fijar <video>` y `validar` rechaza
   cualquier diferencia. Si algo no funciona (una frase que el TTS leerá mal, una duración fuera de
   rango), se produce igual y se comenta en la entrega; nunca se reescribe por iniciativa propia.
3. **El guion dice qué; el animador decide cómo.** `guion.md` contiene solo la idea del video y el
   texto (voz y texto en pantalla). El plan (`instrucciones.json`) fija una vez las decisiones
   comunes (bloque `direccion`: look, personajes, lugares, luz, cámara, ritmo) y, por escena, la idea
   de lo que se ve en una o dos frases. Nada de coreografías al milímetro ni instrucciones literales:
   el animador resuelve.
4. **La coherencia visual viene del código compartido, no de bocetos.** No hay storyboard. Un
   animador construye primero el mundo (`escenas/mundo/`: personajes, decorados y luz, un archivo por
   pieza) y la **escena ancla** terminada; el resto de escenas se anima en paralelo montando esas
   mismas piezas.
5. **Cambiar un detalle cuesta un detalle.** Voz y render tienen caché por escena: solo se regenera
   lo que cambió. Un retoque lo hace un agente Sonnet (`retocador`) con una ficha mínima
   (`.\vm.cmd ficha`), no un animador que relee todo.
6. **Lo que se ve obedece a la física** (`.claude/skills/principios-animacion/fisica.md`): apoyo y
   gravedad, orden de construcción, anticipación antes de cada acción, contacto real, anatomía, causa
   antes que efecto, continuidad entre planos.
7. **El feedback mejora el sistema, no se archiva.** Un pedido sobre un video se aplica y ya. Lo que
   revele un criterio general se convierte en un cambio de la skill o del estilo que corresponde, o
   en un instructivo breve (skill `retroalimentacion`). No se llevan historiales de feedback.

## Qué puede pedir el usuario

| Pedido en el chat | Qué hacer |
|---|---|
| «Haz un video sobre X» (idea o guion; opcionalmente estilo, duración, público) | Flujo de producción completo, sin paradas |
| «Haz un video de mi app / web / producto» (con su URL) | Igual, con `.\vm.cmd web <url> <video>` antes del guion; formato lanzamiento (motion) salvo que pida una historia |
| «Con fórmulas» / «animación matemática» / «explica X con ecuaciones o gráficas» | Skill `matematica-manim`: escenas Manim (`visual.tipo: "manim"`, `escenas/escena_NN.py`) para esos planos; el resto, HTML |
| «En horizontal» / «16:9» / «para YouTube o la web» | Igual, con `"formato": "16:9"` en `instrucciones.json` (1920×1080; sin zonas seguras de redes verticales; `docs/contratos.md` §3) |
| «En inglés» / pedido escrito en otro idioma | Igual, con `"voz": {"idioma": "en"}` en `instrucciones.json` (guion y texto en pantalla en ese idioma; `docs/contratos.md` §3). Por defecto, el idioma del pedido; `VM_IDIOMA` en `.env` fija la preferencia de quien usa el proyecto |
| «Con estilo X» / «estilo motion» | `.\vm.cmd estilos buscar X`; si no existe, el estilo base más cercano o animar sin estilo de carpeta |
| «Cambia…», «no me gusta…», «más lento», «que el personaje sea…» sobre un video | Skill `cambios` (ruta mínima) y, si deja una lección general, skill `retroalimentacion` |
| «Revísalo con los agentes» | Skill `revision`: los tres revisores, **solo** con un pedido explícito así |
| «Publica el video en …» | Skill `publicacion`, solo con aprobación explícita que nombre las redes |
| «¿Cuánto costó?» / «¿Qué falta configurar?» | `.\vm.cmd costos calcular <video>` / `PENDIENTES.md` y `.\vm.cmd entorno` |

Lo que no venga en el pedido lo decide el orquestador:

| Formato | Cuándo | Duración | Estilo por defecto |
|---|---|---|---|
| Historia narrada | Por defecto, o cuando pide una historia | 60–120 s | Cinematográfico 3D de historias |
| Explicación con objeto protagonista | Pregunta «por qué», «cómo», «cuánto»; explicar, comparar, mostrar | 30–70 s | 3D de explicación con objeto |
| Divulgativo corto | Solo si lo pide así | 10–45 s | El de explicación, o el estilo que pida |
| Lanzamiento de producto | Video de su app, web o producto, o «estilo motion» | 20–45 s | `motion` (`estilos/motion/`) con la marca del producto |

Un estilo es un **lineamiento visual** (qué se busca, qué lo define, qué evitar) con **ejemplos**
(`ejemplos/*.jpg` renderizados y `componentes/*.html`), no una receta: la paleta y la tipografía se
deciden en cada proyecto (`instrucciones.json` → `estilo.paleta` y `estilo.fuentes`), salvo donde el
color o la letra son la técnica (neón, pixel).

## Dirección y encuadre

- Compón sobre **todo el lienzo**. En vertical, parte del centro (540, 960).
  La zona segura protege texto, cifras y detalles que se deban leer. No subas ni reduzcas
  el mundo, personajes o interfaz completa para meterlos en esa zona.
- Para motion lee la skill de motion antes del guion. Un mismo animador resuelve el arco
  continuo de hasta seis escenas. Divide por actos cuando sea necesario. Define una sola vez
  el enlace entre escenas y usa módulos compartidos para conservar el estado.
- El usuario juzga la imagen. No generes ni examines hojas, fotogramas, ráfagas o críticas
  por rutina. Excepción de coordinación: una referencia del ancla si otros animadores
  necesitan igualarla. Los ejemplos de estilo son referencias de diseño.
  Las instrucciones de revisión visual en las guías solo aplican a petición expresa.

## Flujo de producción

Ejecuta desde la raíz con `.\vm.cmd`. Marca `guion` e `instrucciones` con `costos marcar <video> <etapa> inicio|fin`.
`produccion --hasta voz` marca audio y abre animación. `produccion --desde render` cierra animación
y registra el montaje. Evita duplicar marcas y calcular costos dos veces.

| # | Etapa | Quién | Skill | Salidas |
|---|---|---|---|---|
| 1 | Guion (`guion`) | Orquestador | `guion` | `guion.md` (idea + texto) |
| 2 | Plan (`instrucciones`) | Orquestador | `instrucciones-generacion` | `instrucciones.json` con `direccion` |
| 3 | Voz (`audio`) | `produccion --hasta voz` | `voz` | `audio/`, `tiempos.json` |
| 4 | Animación (`animacion`) | `animador` (Opus): mundo + escena ancla; luego varios en paralelo | `principios-animacion`, `animacion-cinematografica` o `motion-graphics`, estilo | `escenas/mundo/`, `escenas/escena_NN.html` |
| 5 | Unificación (`unificacion`) | `produccion --desde render` | `unificacion` | `video_final.mp4`, subtítulos, portada, chequeos |
| 6 | Entrega (`entrega`) | Orquestador | — | Aviso: ruta, duración, costo, chequeos |
| — | Cambios | Orquestador + `retocador` (Sonnet) | `cambios` | Nueva versión, solo con lo que cambió |
| — | Publicación | Orquestador | `publicacion` | Solo con «sí» explícito |

```
.\vm.cmd nuevo "<tema>"                      → crea videos/AAAA-MM-DD_slug/
.\vm.cmd ganchos buscar --tema "<tema>"      → repertorio de ganchos que rindieron (si existe el módulo local)
(guion.md)  [.\vm.cmd guion fijar <video> si el guion es del usuario]
(instrucciones.json) → .\vm.cmd validar <video>
.\vm.cmd produccion <video> --hasta voz      → voz por escena y tiempos (los efectos se generan después, en paralelo al render)
[.\vm.cmd musica <video>                     → si el video corta al pulso de la música: pulsos.js (VM.pulsos en las escenas)]
(animador: mundo + ancla) → (animadores en paralelo: resto de escenas, ≤ 6 por agente)
.\vm.cmd produccion <video> --desde render   → render (solo lo que cambió), efectos, unificar, zonas, chequeos, costos
(entrega)
```

Reglas del flujo:

- **Etapas 1 y 2 en una pasada**, sin subagentes de público ni evaluación previa: el gancho se
  contrasta contra el repertorio de ganchos (skill `guion`), no contra agentes.
- **Etapa 4**: el primer `animador` construye el mundo y la escena ancla (la más representativa:
  personaje principal en su decorado con la luz del video). Después, el resto se reparte en
  animadores en paralelo de **hasta 6 escenas contiguas cada uno** (contexto corto = menos tokens),
  con prohibición de editar el mundo (piden lo que falte en su informe). Mientras animan, el
  orquestador puede adelantar una vez el ancla terminada con `.\vm.cmd render <video> --escena N --procesos 1`
  en segundo plano si quedan otros bloques y el mundo está estable. Espera a que termine antes
  de iniciar `produccion --desde render`. No lances dos renders simultáneos del mismo video.
- **Etapa 5**: si un chequeo marca un **error** que rompe el video (una escena no renderiza, audio
  ausente, duración incoherente), se corrige y se repite; los avisos se informan en la entrega sin
  abrir ciclos de corrección por iniciativa propia.
- **Entrega**: ruta del video, duración, costo, lo que marcaron los chequeos y, si el guion era del
  usuario, cualquier observación sobre él. No se pregunta nada más ni se ofrecen revisores.
- Espera el resultado de cada subagente antes de seguir: no termines el turno con trabajo delegado
  en curso.
- Paradas opcionales, solo si el usuario las pidió en ese pedido: ver el guion, ver la escena ancla
  (`.\vm.cmd hoja <video> N`), revisores con agentes.

### Cambios sobre un video (skill `cambios`)

| El usuario pide | Ruta | Agentes |
|---|---|---|
| Subtítulos ASS, música, volumen, un efecto de sonido | Editar `instrucciones.json` → `produccion --desde efectos` | Ninguno |
| Cambiar una frase de la narración | Editar guion e instrucciones → `produccion` (se reutiliza lo que conserve sus tiempos y dependencias) | `retocador` solo si la escena depende de palabras que ya no existen |
| Un detalle visual de una o pocas escenas | `retocador` (Sonnet) con `.\vm.cmd ficha <video> N` → `produccion --desde render` | 1 Sonnet |
| Un personaje, decorado o la luz de todo el video | `retocador` sobre el archivo de esa pieza en `escenas/mundo/` → `.\vm.cmd piezas <video> --pieza X` → render de las escenas afectadas; comprobaciones técnicas | 1 Sonnet (Opus si es un rediseño completo) |
| Rehacer una escena entera | `animador` solo para esa escena | 1 Opus |

Si el subtítulo está dentro del HTML, edita su módulo y usa la ruta de render.
Una capa HTML independiente en `capas/` se recompone con `produccion --desde unificar`.
Nunca se relanza la animación completa por un detalle, ni se releen las escenas que no cambian.

### Escritorio de trabajo: herramientas a mano y pocos tokens

Reduce las llamadas y comparte el contexto común una vez por encargo.

| Necesitas | Usa | En vez de |
|---|---|---|
| Saber dónde está un video y qué sigue | `.\vm.cmd estado [<video>]` | listar carpetas y abrir archivos |
| Contexto de animación, con dirección, enlaces y vecinos | `.\vm.cmd ficha <video> 2-6` | una llamada y dirección repetida por escena |
| Todo lo de una escena para retocarla | `.\vm.cmd ficha <video> N` | abrir instrucciones, tiempos y guion |
| Qué escenas usa una pieza del mundo | `.\vm.cmd piezas <video> [--pieza X]` | leer todas las escenas |
| Una persona, un auto u otra pieza 3D que ya existe | `.\vm.cmd biblioteca buscar <texto>` / `info <id>` (`biblioteca/`, `motor/API.md` §4b) | reconstruirla en el mundo del video |
| Correr voz, render, efectos, unificación, chequeos y costos | `.\vm.cmd produccion <video> [--desde E] [--hasta E] [--escena 3,7]` | comandos sueltos con salidas largas |
| Examinar ritmo y uniones de un MP4 | `.\vm.cmd motion <video>` o `.\vm.cmd motion "<archivo.mp4>" --t 2.4,5` | juzgar una transición mirando solo el centro de cada escena |
| Mirar una escena / todo el video de un vistazo | `.\vm.cmd hoja <video> N` / `.\vm.cmd hoja <video> --video` | varios `fotograma` de 1080×1920 |
| La API de los motores | `motor/API.md` | leer `motor/*.js` |
| Formatos y reglas | la sección que toca de `docs/contratos.md` (Grep/offset) | leer el contrato entero |

- Agrupa en un mismo mensaje las llamadas independientes; no releas lo que acabas de escribir.
- A los subagentes se les pasan rutas y lo que deben lograr, no contenidos copiados ni listas de
  lectura completas: cada uno lee solo lo de su rol.
- Los archivos del mundo no se leen enteros para usarlos: cada pieza documenta su API en el
  comentario de cabecera.

## Subagentes y modelos

| Subagente | Modelo | Uso |
|---|---|---|
| `animador` | Opus | Mundo + escena ancla; escenas nuevas (≤ 6 por instancia, en paralelo) |
| `retocador` | Sonnet | Cambios puntuales en una escena o en una pieza del mundo |
| `revisor-zonas-seguras`, `revisor-sincronia` (Haiku), `revisor-ritmo-gancho` (Sonnet) | — | Solo con pedido explícito de revisión con agentes |
| `publico-objetivo` | Haiku | Solo si el usuario pide evaluar un guion con espectadores simulados |

Si un tipo de subagente no aparece disponible, lanza uno de propósito general con el modelo indicado
y pídele que siga `.claude/agents/<nombre>.md`. No subas de modelo «por si acaso»; las subtareas
mecánicas van a Haiku o Sonnet.

## Reglas de costo y servicios

- Voz: ElevenLabs por defecto (`ELEVENLABS_VOICE_ID` de `.env`); si falta la clave o la cuota,
  edge-tts (es-CL-CatalinaNeural / LorenzoNeural) avisando el cambio en la entrega.
- Efectos de sonido: todos con Stable Audio local (cada sfx lleva `prompt` en inglés y `duracion`).
- Conectores con créditos (vidIQ, Apify, Virlo): primero las fuentes gratuitas; antes de gastar
  créditos se avisa cuántos y se espera el visto bueno.
- Para mirar imágenes, hojas reducidas; no decenas de PNG de 1080×1920.

## Reglas de trabajo

- Si hay un muro (cuenta, clave, pago o acción del usuario), continúa con el resto y anótalo en
  `PENDIENTES.md`.
- Antes de instalar cualquier software, pregunta al usuario.
- Commit en git al cerrar cada fase de trabajo o cada video entregado.
- No toques archivos fuera del proyecto, salvo `~/.videomaker` (entorno virtual, modelos y
  temporales). `~/.claude` solo se lee, para el registro de costos.
- Las claves van en `.env` (no versionado).
- Contenido ajeno: se aprenden patrones; no se copian ni republican guiones, personajes, imágenes ni
  videos de otros.
- Si existe `CLAUDE.local.md` (no versionado), léelo: amplía este manual.

## Estructura de carpetas

```
CLAUDE.md, PENDIENTES.md, README.md (inglés), README.es.md, vm.cmd
.claude/skills/     guion, instrucciones-generacion, voz, principios-animacion (+ fisica.md),
                    animacion-cinematografica, motion-graphics, matematica-manim, unificacion, cambios,
                    retroalimentacion, revision, publicacion
.claude/agents/     animador, retocador, revisores, publico-objetivo
retroalimentacion/  instructivos/ (reglas breves por ámbito, propias del usuario)
docs/contratos.md   formatos, contrato de escenas, comandos
config/             videomaker.json, precios.json, zonas_seguras.json, esquemas JSON
scripts/            vm.py, comandos/<comando>.py, vmlib/
motor/              vm-runtime.js, vm-3d.js, vm-utileria.js, vm-acciones.js, vm-mundo.js, vm-biblioteca.js, vm-motion.js, vm-subtitulos.js,
                    vm-mockup.js, vm-resorte.js, base.css, API.md, vendor/, pruebas/
assets/             fonts/, sfx/, musica/
biblioteca/         piezas 3D reutilizables entre videos (piezas/<id>.js, hojas/, catalogo.json, LEEME.md)
estilos/            un lineamiento por estilo, con ejemplos/ y componentes/ (+ _plantilla/)
videos/             una carpeta por video: AAAA-MM-DD_tema/ (docs/contratos.md §2)
```
