# VideoMaker

[English](README.md) · **Español**

**Escribe una idea en el chat y recibe un video vertical animado, con voz, música y subtítulos.**

VideoMaker es un entorno de [Claude Code](https://claude.com/claude-code) que produce Reels, TikToks y
YouTube Shorts de punta a punta: Claude escribe el guion, planifica, genera la voz, anima las escenas
en HTML (GSAP y Three.js), las renderiza cuadro a cuadro, mezcla música, efectos y subtítulos, y
entrega el MP4. Sin paradas de aprobación, salvo que las pidas.

**Funciona en cualquier idioma.** Escribe tu pedido en el idioma que quieras y el guion, el texto en
pantalla, la voz y los subtítulos salen en ese idioma; el único límite es que el proveedor de voz lo
hable (`voz.idioma` por video o `VM_IDIOMA` en `.env`).

<p align="center"><a href="docs/demo/llegada-agujero-negro.mp4"><img src="docs/demo/llegada-agujero-negro.webp" width="100%" alt="Una nave llega a un planeta en órbita de un agujero negro"></a></p>

<p align="center"><sub>Todo lo que se ve es código: el agujero negro se traza por píxel en un shader, el planeta y la nave son Three.js.
Sin imágenes ni video generados por IA. <a href="docs/demo/llegada-agujero-negro.mp4">Ver en MP4</a> (1280×720, 16 s, sin sonido).
El formato horizontal se pide con <code>"formato": "16:9"</code>.</sub></p>

## Cómo funciona

<p align="center"><img src="docs/demo/flujo.png" alt="Flujo: idea, guion, plan, voz, animación, render y mezcla, video; con un bucle opcional de revisión con agentes y de cambios puntuales" width="100%"></p>

1. **Guion**: `guion.md` con la idea y el texto. Si entregas tu guion, se usa palabra por palabra.
2. **Plan**: `instrucciones.json` fija una vez las decisiones comunes (look, personajes, luz, cámara, ritmo) y la idea de cada escena.
3. **Voz**: audio por escena, con caché. Su duración real fija cuánto dura cada escena: la animación se hace sobre esos tiempos.
4. **Animación**: un animador construye el mundo compartido y una escena ancla; luego varios animan el resto en paralelo.
5. **Render y mezcla**: render cuadro a cuadro (solo lo que cambió), efectos, música, subtítulos, portada y chequeos automáticos.
6. **Entrega**: `video_final.mp4`, ruta, duración, costo y lo que marcaron los chequeos.

Opcional, solo si lo pides: **revisión del guion** antes de producir (lo lees tú, o agentes Haiku
independientes hacen de público objetivo y opinan entre varias opciones de gancho) y **revisión con agentes**
del video terminado (tres revisores independientes: zonas seguras,
sincronía, y ritmo y gancho). Sus hallazgos, igual que los cambios que pidas por chat, pasan por
**cambios puntuales**: un agente retoca solo la escena afectada y se vuelve a renderizar solo esa. El
bucle se repite las veces que quieras.

## Qué puedes pedir

| Pedido en el chat                                                                  | Qué hace                                                                       |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| «Haz un video sobre X» (idea o guion; opcionalmente estilo, duración, público) | Flujo completo, sin paradas                                                     |
| «Haz un video de mi app / web / producto» (con su URL)                           | Captura la web con `vm web` y anima un lanzamiento con la marca del producto  |
| «Con estilo X», «estilo motion»                                                | Busca el estilo con `.\vm.cmd estilos buscar X` y lo aplica                   |
| «Cambia…», «más lento», «que el personaje sea…»                           | Cambio puntual: solo se regenera lo que cambia                                  |
| «¿Cuánto costó?» / «¿Qué falta configurar?»                               | `.\vm.cmd costos calcular <video>` / `PENDIENTES.md` y `.\vm.cmd entorno` |
| «Revísalo con los agentes»                                                      | Tres revisores independientes, solo si lo pides                                 |
| «Publica el video en …»                                                         | Solo con tu «sí» explícito que nombre las redes                             |

## Galería de estilos

Tres de los estilos con los que trabaja; cada imagen es un cuadro renderizado por el propio sistema.

<table>
  <tr>
    <td align="center"><img src="docs/demo/estilo-ciencia-3d.jpg" width="260" alt="Ciencia en 3D: un agujero negro junto a un planeta"><br><sub>ciencia en 3D (el de la demostración de abajo)</sub></td>
    <td align="center"><img src="docs/demo/estilo-terror.jpg" width="260" alt="Terror cinematográfico: una criatura iluminada por una linterna"><br><sub>terror cinematográfico</sub></td>
    <td align="center"><img src="docs/demo/estilo-pixel-art.jpg" width="260" alt="Pixel art: una secuoya en el bosque"><br><sub>pixel art</sub></td>
  </tr>
</table>

Un estilo es un lineamiento visual con ejemplos, no una receta: la paleta y la tipografía se eligen en
cada video. El repositorio incluye pocos estilos a propósito: solo se agregan cuando dan un resultado
suficientemente bueno. Puedes crear el tuyo copiando `estilos/_plantilla/` (ver
[estilos/README.md](estilos/README.md)).

## Demostración

Este video salió de **un solo mensaje**, escrito tal cual:

> «Genera un video para instagram sobre por qué las llamaradas solares pueden afectar los aparatos electrónicos»

<p align="center"><a href="docs/demo/llamaradas-solares.mp4"><img src="docs/demo/llamaradas-solares.gif" width="270" alt="Vista previa animada del video de llamaradas solares"></a></p>

<p align="center"><a href="docs/demo/llamaradas-solares.mp4"><b>Ver el video completo con sonido</b></a> (MP4, 720×1280, 11 MB)</p>

<p align="center"><img src="docs/demo/llamaradas-solares-cuadros.jpg" alt="Tira de 10 cuadros del video de llamaradas solares"></p>

| Dato        | Valor                                                     |
| ----------- | --------------------------------------------------------- |
| Duración   | 56 s                                                      |
| Escenas     | 12                                                        |
| Resolución | 1080×1920 (el MP4 de la demo está reducido a 720×1280) |
| Producción | ~51 minutos, sin intervención humana                     |
| Costo       | ≈ US$ 15 en tokens de Claude (Opus para animar)          |
| Voz         | ElevenLabs                                                |
| Música     | procedural                                                |

La animación es la que salió de esa única pasada, sin retoques manuales. Después se pidieron por chat
dos cambios, hechos también por agentes: corregir un destello en una escena y cambiar la tipografía de
los textos de todo el video. No es calidad de estudio: es lo que produce el sistema por sí solo.

## Costos y tiempos

Los números dependen del largo del video y del modelo. En la demo (56 s, 12 escenas) fueron ~51
minutos y ≈ US$ 15 en tokens, con Opus para animar. Un video más corto o animado con modelos más
baratos cuesta menos; uno más largo, más. Cada video registra su costo por etapa y modelo en
`costos.md`, con los precios de `config/precios.json` (ajústalos si cambian). Los subagentes usan el
modelo más barato que sirve para cada rol. La voz de respaldo (edge-tts) es gratuita; ElevenLabs
requiere tu clave.

---

## Requisitos

- Windows 10 u 11 (los lanzadores son `.cmd` y PowerShell).
- [Claude Code](https://claude.com/claude-code) (CLI, app de escritorio o extensión de IDE).
- Python 3.12 o superior.
- [FFmpeg](https://ffmpeg.org/download.html) con `libass`, y `ffprobe`, en el `PATH`.
- Google Chrome o Microsoft Edge (el render captura las escenas cuadro a cuadro).
- Opcional: GPU NVIDIA. Acelera Whisper (CUDA) y la codificación (NVENC); sin ella todo corre por CPU.
- Voz por defecto: ElevenLabs (clave y voz en `.env`; ver `.env.example` y `.\vm.cmd elevenlabs --help`),
  con ajustes de narración entusiasta en `config/videomaker.json`. Si falta la clave o se acaba la cuota,
  respaldo gratuito con edge-tts (necesita internet). Qwen3-TTS local es una alternativa
  opcional (instalación en [docs/contratos.md](docs/contratos.md) §6, «Proveedores de voz»).
- Opcional: escenas de fórmulas y animación matemática con [Manim Community](https://www.manim.community/) (entorno aparte `~/.videomaker/venv-manim` y LaTeX, p. ej. MiKTeX; comprobación con `.m.cmd manim doctor`).
- Opcional: Stable Audio 3 para efectos de sonido realistas locales (licencia que se acepta en Hugging Face,
  ~10 GB, GPU; instalación en [docs/contratos.md](docs/contratos.md) §6).

## Instalación

1. Clona el repositorio en una carpeta local:

   ```powershell
   git clone https://github.com/VegaBenjamin/VideoMaker.git
   cd VideoMaker
   ```
2. Crea el entorno virtual **fuera** de carpetas sincronizadas como OneDrive o Dropbox (allí también
   quedan los modelos de Whisper y los temporales del render). Por defecto es `~/.videomaker`; para
   usar otra ruta, define la variable `VIDEOMAKER_HOME`.

   ```powershell
   python -m venv "$env:USERPROFILE\.videomaker\venv"
   & "$env:USERPROFILE\.videomaker\venv\Scripts\python.exe" -m pip install -r requirements.txt
   ```

   `requirements.lock.txt` fija las versiones con las que se probó el entorno, por si una versión
   nueva de alguna dependencia rompe algo.
3. Comprueba el equipo. Muestra con ✔ o ✘ cada herramienta, la GPU, las fuentes y las claves:

   ```powershell
   .\vm.cmd entorno
   ```
4. Opcional: copia `.env.example` como `.env` solo si vas a usar servicios de pago (por ejemplo,
   ElevenLabs para la voz). `.env` no se versiona.

La primera vez que trabajes en la carpeta, Claude crea tus archivos personales a partir de sus
plantillas: `PENDIENTES.md` (lo que falta configurar en tu equipo) y
`retroalimentacion/instructivos/` (las reglas, por ámbito, que nacen de tus comentarios).

## Uso

Abre Claude Code en la carpeta del proyecto y pide un video en lenguaje natural:

- «Haz un video sobre la leyenda del tren que nunca llegó a la estación».
- «Crea un video para Instagram que compare el tamaño de la Tierra con Júpiter».
- «Haz un video de 30 segundos sobre por qué el cielo es azul, estilo pixel art».
- «¿Cuánto costó el último video?».

Si no indicas formato, duración, estilo o público, Claude los decide. El flujo:

| #  | Etapa                 | Qué pasa                                                                                                       | Tu parte                          |
| -- | --------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| 1  | Guion                 | `guion.md` con la idea y el texto (si das tu guion, se usa palabra por palabra)                               | —                                |
| 2  | Plan                  | `instrucciones.json`: decisiones comunes del video (`direccion`), piezas del mundo y la idea de cada escena | —                                |
| 3  | Voz                   | Audio y tiempos por escena (con caché)                                                                         | —                                |
| 4  | Animación            | Un animador construye el mundo (`escenas/mundo/`) y una escena ancla; varios animan el resto en paralelo      | —                                |
| 5  | Unificación          | Render (solo lo que cambió), efectos, mezcla, subtítulos, portada y chequeos automáticos                     | —                                |
| 6  | Entrega               | `video_final.mp4`, portada, textos para publicar y costo                                                      | Lo ves y pides cambios si quieres |
| — | Cambios               | Una nueva versión con solo lo que pediste (agente `retocador`, caché de voz y de render)                    | Cuando los pidas                  |
| — | Revisión con agentes | Tres agentes revisores independientes                                                                           | Solo si los pides explícitamente |
| — | Publicación          | Subida por un conector o lista para subir a mano                                                                | Solo con tu «sí» explícito    |

Si un comentario tuyo revela un criterio general, se convierte en una mejora de la skill o del estilo
que falló, o en una regla breve en `retroalimentacion/instructivos/` que se aplica a los videos
siguientes. No se guardan historiales de feedback.

Cada video queda en `videos/AAAA-MM-DD_tema/` (guion, plan, escenas, audio, video final,
chequeos y costos). Esa carpeta no se versiona.

## Formatos y estilos

- **Historia narrada** (por defecto, 60–120 s): relato con planos de cine, cámara en movimiento,
  luz y profundidad.
- **Explicación con objeto protagonista** (30–70 s): comparar, mostrar o explicar algo con un
  objeto 3D en el centro.
- **Divulgativo corto** (10–45 s): solo si lo pides.
- **Lanzamiento de producto** (20–45 s): pasas la URL de tu app o web; `vm web` captura su interfaz, logo y
  paleta y el video se anima con motion graphics con la paleta y la tipografía de tu marca.

<details>
<summary>Estilos incluidos</summary>

En `estilos/` vienen `pixel-art` y `motion` (lanzamientos y motion design de interfaz), más
`_plantilla/` para crear los tuyos; se irán sumando otros a medida que den un resultado suficientemente
bueno. Cada estilo es una técnica (dibujo, luz, movimiento); la paleta y la tipografía se eligen en
cada video. Sin estilo de carpeta, las historias y las explicaciones se animan con las skills
`animacion-cinematografica` y `motion-graphics`. Los estilos que crees quedan solo en tu equipo.

</details>

## Comandos

Todo se ejecuta desde la raíz con `.\vm.cmd <comando>`; `.\vm.cmd ayuda` lista los comandos y
`.\vm.cmd <comando> --help` da el detalle.

<details>
<summary>Comandos principales</summary>

| Comando                                            | Para qué                                                                                               |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `nuevo`                                          | Crea `videos/AAAA-MM-DD_slug/` con subcarpetas y estado                                               |
| `guion`                                          | Imprime la narración (`texto`) o la bloquea (`fijar`)                                              |
| `validar`                                        | Valida `instrucciones.json` (esquema y reglas)                                                        |
| `voz`                                            | Voz por escena, `audio/voz.wav` y tiempos                                                             |
| `produccion`                                     | Encadena voz, render, efectos, unificación, chequeos y costos (`--desde`, `--hasta`, `--escena`) |
| `render`                                         | Renderiza las escenas HTML a MP4 mudo, cuadro a cuadro                                                  |
| `unificar`                                       | Subtítulos, música, mezcla, `video_final.mp4` y portada                                             |
| `musica`, `sfx`, `sfx-ia`                    | Música procedural o de archivo; efectos procedurales o con Stable Audio 3                              |
| `web`                                            | Captura la web de un producto en `fuente_web/`                                                        |
| `estado`, `ficha`, `piezas`                  | Estado de un video, ficha de una escena, piezas del mundo y sus escenas                                 |
| `fotograma`, `hoja`, `zonas`                 | Mirar una escena, hoja de contacto, zonas seguras                                                       |
| `chequeos`, `material-revision`                | Chequeos técnicos del video final; material para los revisores                                         |
| `costos`                                         | Registro de costos y cálculo de tokens y USD por etapa y modelo                                        |
| `estilos`, `estilo-medir`, `estilo-comparar` | Listar, buscar y validar estilos; medir y comparar videos                                               |
| `elevenlabs`, `entorno`                        | Cuota y voces de ElevenLabs; verificación del equipo                                                   |

</details>

## Estructura

```
CLAUDE.md, PENDIENTES.md, README.md (inglés), README.es.md, vm.cmd
.claude/skills/     skills de cada etapa (guion, plan, voz, animación, unificación, cambios, publicación...)
.claude/agents/     animador, retocador, revisores, publico-objetivo
docs/contratos.md   formatos, contrato de escenas, comandos
config/             videomaker.json, precios.json, zonas_seguras.json, esquemas JSON
scripts/            vm.py, comandos/, vmlib/
motor/              runtime de escenas (GSAP, Three.js), utilería, mundo, motion, subtítulos; API en motor/API.md
assets/             fonts/, sfx/, musica/
estilos/            un lineamiento por estilo, con ejemplos/ y componentes/ (+ _plantilla/)
docs/demo/          video y vistas previas de la demostración
videos/             una carpeta por video (no se versiona)
```

## Documentación

- [CLAUDE.md](CLAUDE.md): manual del orquestador (principios del flujo, etapas, cambios, subagentes, reglas).
- [docs/contratos.md](docs/contratos.md): formatos de archivo, contrato de escenas y comandos.
- [docs/skills-externas/README.md](docs/skills-externas/README.md): skills externas MIT y sus licencias.
- [estilos/README.md](estilos/README.md): cómo crear un estilo.
- `.claude/skills/` y `.claude/agents/`: skills y subagentes de cada etapa.
