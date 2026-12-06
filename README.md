# VideoMaker

Entorno de [Claude Code](https://claude.com/claude-code) para producir videos verticales animados
(Reels, TikTok, YouTube Shorts) a partir de una idea o un guion escritos en el chat. Claude actúa
como director: escribe el guion, planifica el video, genera la voz, anima las escenas en HTML
(2D o 3D con Three.js), las renderiza, mezcla música, efectos y subtítulos, y entrega el video
final con su costo. **Un mensaje con la idea produce un video terminado, sin intervención humana**:
no hay paradas de aprobación (salvo que las pidas en tu mensaje). Los cambios posteriores son
puntuales y baratos: solo se regenera lo que cambia.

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
- «Haz un video de 30 segundos sobre por qué el cielo es azul, estilo neón».
- «¿Cuánto costó el último video?».

Si no indicas formato, duración, estilo o público, Claude los decide. El flujo:

| # | Etapa | Qué pasa | Tu parte |
|---|---|---|---|
| 1 | Guion | `guion.md` con la idea y el texto (si das tu guion, se usa palabra por palabra) | — |
| 2 | Plan | `instrucciones.json`: decisiones comunes del video (`direccion`), piezas del mundo y la idea de cada escena | — |
| 3 | Voz | Audio y tiempos por escena (con caché) | — |
| 4 | Animación | Un animador construye el mundo (`escenas/mundo/`) y una escena ancla; varios animan el resto en paralelo | — |
| 5 | Unificación | Render (solo lo que cambió), efectos, mezcla, subtítulos, portada y chequeos automáticos | — |
| 6 | Entrega | `video_final.mp4`, portada, textos para publicar y costo | Lo ves y pides cambios si quieres |
| — | Cambios | Una nueva versión con solo lo que pediste (agente `retocador`, caché de voz y de render) | Cuando los pidas |
| — | Revisión con agentes | Tres agentes revisores independientes | Solo si los pides explícitamente |
| — | Publicación | Subida por un conector o lista para subir a mano | Solo con tu «sí» explícito |

Si un comentario tuyo revela un criterio general, se convierte en una mejora de la skill o del estilo
que falló, o en una regla breve en `retroalimentacion/instructivos/` que se aplica a los videos
siguientes. No se guardan historiales de feedback.

Cada video queda en `videos/AAAA-MM-DD_tema/` (guion, plan, escenas, audio, video final,
chequeos y costos). Esa carpeta no se versiona.

## Formatos y estilos

- **Historia narrada** (por defecto, 60–120 s): relato de terror o misterio con planos de cine,
  cámara en movimiento, luz y profundidad.
- **Explicación con objeto protagonista** (30–70 s): comparar, mostrar o explicar algo con un
  objeto 3D en el centro.
- **Divulgativo corto** (10–45 s): solo si lo pides.
- **Lanzamiento de producto** (20–45 s): pasas la URL de tu app o web; `vm web` captura su interfaz, logo y
  paleta y el video se anima con motion graphics con la paleta y la tipografía de tu marca.

Estilos base incluidos en `estilos/`: tipografía cinética, ilustración plana, pixel art,
isométrico, recortes de papel, neón, infografía de datos y tres estilos 3D apoyados en skills
externas MIT (`docs/skills-externas/`): `isometrico-miniatura`, `papel-popup` y `grafico-3d`. Cada
estilo es una técnica (dibujo, luz, movimiento); la paleta y la tipografía se eligen en cada video. El
despiece de productos («qué hay dentro») es una técnica de la animación 3D. La animación
cinematográfica se complementa con la skill `motion-graphics` (principios de motion design: curvas,
tiempos, overlap y la sensación de cada movimiento) en todas las escenas. Para crear el tuyo, copia
`estilos/_plantilla/` (ver [estilos/README.md](estilos/README.md)). Los estilos que crees quedan
solo en tu equipo.

## Costos

Claude Code consume tokens de tu cuenta de Anthropic. Cada video registra su costo por etapa y
modelo en `costos.md`, con los precios de `config/precios.json` (ajústalos si cambian). Los
subagentes usan el modelo más barato que sirve para cada rol. La voz por defecto es gratuita.

## Documentación

- [CLAUDE.md](CLAUDE.md): manual del orquestador (principios del flujo, etapas, cambios, subagentes, reglas).
- [docs/contratos.md](docs/contratos.md): formatos de archivo, contrato de escenas y comandos.
- `.claude/skills/` y `.claude/agents/`: skills y subagentes de cada etapa.
- `.\vm.cmd ayuda`: lista de comandos.
