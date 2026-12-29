# VideoMaker

**English** · [Español](README.es.md)

**Type an idea in the chat and get back an animated vertical video, with voice, music and captions.**

VideoMaker is a [Claude Code](https://claude.com/claude-code) environment that produces Reels, TikToks
and YouTube Shorts end to end: Claude writes the script, plans the video, generates the voice, animates
the scenes in HTML (GSAP and Three.js), renders them frame by frame, mixes music, sound effects and
captions, and delivers the MP4. No approval stops, unless you ask for them.

<p align="center"><a href="docs/demo/una-linea-un-universo.mp4"><img src="docs/demo/una-linea-un-universo.webp" width="100%" alt="Someone types one line; it explodes into a galaxy, and the camera falls through a star, Earth and a city to the laptop where it was typed"></a></p>

<p align="center"><sub>Everything on screen is code: 900,000 GPU particles and shaders written by Claude, with no stock footage and no AI-generated images or video.
<a href="docs/demo/una-linea-un-universo.mp4"><b>Watch it with sound</b></a> (MP4, 1280×720, 29 s). Horizontal format is requested with <code>"formato": "16:9"</code>.</sub></p>

## Any language

**Videos can be made in any language.** Write your request in your own language and the script, the
on-screen text, the voice and the captions come out in that language. The only limit is the audio:
the language has to be one your voice provider can speak.

## How it works

<p align="center"><img src="docs/demo/flujo.png" alt="Flow: idea, script, plan, voice, animation, render and mix, video; with an optional loop of agent review and targeted changes" width="100%"></p>

1. **Script**: `guion.md` with the idea and the text. If you provide your own script, it is used word for word.
2. **Voice**: the script is split into scenes and each one is voiced, cached. Its real length sets how long each scene lasts.
3. **Plan**: `instrucciones.json` sets the shared decisions once (look, characters, light, camera, pacing) and, for each scene, the idea and what must be understood without sound.
4. **Animation**: one animator builds the shared world, composes one still per scene to check that it is understood, and animates an anchor scene; then several animate the rest in parallel.
5. **Render and mix**: frame-by-frame render (only what changed), sound effects, music, captions, cover image and automatic checks.
6. **Delivery**: `video_final.mp4`, its path, length, cost and whatever the checks flagged.

Optional, only if you ask: **script review** before producing (you read it, or independent Haiku
agents play the target audience and weigh in on several hook options) and **agent review** of the
finished video (three independent reviewers: safe zones, sync, and pacing and hook). Their findings,
like any change you request in the chat, go through **targeted changes**: an agent touches only the
affected scene and only that scene is rendered again. The loop repeats as many times as you want.

## Style gallery

Three of the styles it works with; each image is a frame rendered by the system itself.

<table>
  <tr>
    <td align="center"><img src="docs/demo/estilo-ciencia-3d.jpg" width="260" alt="3D science: a black hole next to a planet"><br><sub>3D science (the one in the demo below)</sub></td>
    <td align="center"><img src="docs/demo/estilo-terror.jpg" width="260" alt="Cinematic horror: a creature lit by a flashlight"><br><sub>cinematic horror</sub></td>
    <td align="center"><img src="docs/demo/estilo-pixel-art.jpg" width="260" alt="Pixel art: a sequoia in the forest"><br><sub>pixel art</sub></td>
  </tr>
</table>

A style is a visual guideline with examples, not a recipe: the palette and the typography are chosen
for each video. The repository ships few styles on purpose: one is added only when it gives a good
enough result. You can create your own by copying `estilos/_plantilla/` (see
[estilos/README.md](estilos/README.md), in Spanish).

## Demo

This video came out of **a single message**, written exactly like this (in Spanish):

> «Genera un video para instagram sobre por qué las llamaradas solares pueden afectar los aparatos electrónicos»
>
> ("Make a video for Instagram about why solar flares can affect electronic devices")

<p align="center"><a href="docs/demo/llamaradas-solares.mp4"><img src="docs/demo/llamaradas-solares.gif" width="270" alt="Animated preview of the solar flares video"></a></p>

<p align="center"><a href="docs/demo/llamaradas-solares.mp4"><b>Watch the full video with sound</b></a> (MP4, 720×1280, 11 MB)</p>

<p align="center"><img src="docs/demo/llamaradas-solares-cuadros.jpg" alt="Strip of 10 frames from the solar flares video"></p>

| Item | Value |
| --- | --- |
| Length | 56 s |
| Scenes | 12 |
| Resolution | 1080×1920 (the demo MP4 is scaled down to 720×1280) |
| Production | ~51 minutes, with no human intervention |
| Cost | ≈ US$ 15 in Claude tokens (Opus for animation) |
| Voice | ElevenLabs |
| Music | procedural |

The animation is what came out of that single pass, with no manual touch-ups. Two changes were then
requested in the chat, also made by agents: fixing a flash in one scene and changing the typeface of
the text across the whole video. It is not studio quality: it is what the system produces on its own.

### Another one: arrival at a black hole

<p align="center"><a href="docs/demo/llegada-agujero-negro.mp4"><img src="docs/demo/llegada-agujero-negro.webp" width="100%" alt="A ship arrives at a planet orbiting a black hole"></a></p>

<p align="center"><sub>The black hole is traced per pixel in a shader; the planet and the ship are Three.js.
<a href="docs/demo/llegada-agujero-negro.mp4">Watch the MP4</a> (1280×720, 16 s, no sound).</sub></p>

## Cost and time

The numbers depend on the length of the video and on the model. In the demo (56 s, 12 scenes) it took
~51 minutes and ≈ US$ 15 in tokens, with Opus for animation. A shorter video, or one animated with
cheaper models, costs less; a longer one, more. Each video records its cost per stage and model in
`costos.md`, using the prices in `config/precios.json` (adjust them if they change). Subagents use the
cheapest model that works for each role. The fallback voice (edge-tts) is free; ElevenLabs needs your
key.

---

## Requirements

- Windows 10 or 11 (the launchers are `.cmd` and PowerShell).
- [Claude Code](https://claude.com/claude-code) (CLI, desktop app or IDE extension).
- Python 3.12 or later.
- [FFmpeg](https://ffmpeg.org/download.html) with `libass`, and `ffprobe`, on the `PATH`.
- Google Chrome or Microsoft Edge (the render captures the scenes frame by frame).
- Optional: an NVIDIA GPU. It speeds up Whisper (CUDA) and encoding (NVENC); without it everything runs on CPU.
- Default voice: ElevenLabs (key and voice in `.env`; see `.env.example` and `.\vm.cmd elevenlabs --help`),
  with settings for an energetic narration in `config/videomaker.json`. If the key is missing or the
  quota runs out, it falls back to edge-tts, which is free and needs an internet connection. Local
  Qwen3-TTS is an optional alternative (setup in [docs/contratos.md](docs/contratos.md) §6).
- Optional: formula and math-animation scenes with [Manim Community](https://www.manim.community/)
  (separate environment `~/.videomaker/venv-manim` and LaTeX, e.g. MiKTeX; check with `.\vm.cmd manim doctor`).
- Optional: Stable Audio 3 for realistic local sound effects (license accepted on Hugging Face,
  ~10 GB, GPU; setup in [docs/contratos.md](docs/contratos.md) §6).

## Installation

1. Clone the repository into a local folder:

   ```powershell
   git clone https://github.com/VegaBenjamin/VideoMaker.git
   cd VideoMaker
   ```
2. Create the virtual environment **outside** synced folders such as OneDrive or Dropbox (the Whisper
   models and the render's temporary files live there too). The default is `~/.videomaker`; to use
   another path, set the `VIDEOMAKER_HOME` variable.

   ```powershell
   python -m venv "$env:USERPROFILE\.videomaker\venv"
   & "$env:USERPROFILE\.videomaker\venv\Scripts\python.exe" -m pip install -r requirements.txt
   ```

   `requirements.lock.txt` pins the versions the environment was tested with, in case a new release
   of a dependency breaks something.
3. Check your machine. It shows each tool, the GPU, the fonts and the keys with ✔ or ✘:

   ```powershell
   .\vm.cmd entorno
   ```
4. Optional: copy `.env.example` to `.env` if you will use paid services (for example, ElevenLabs for
   the voice) or want to set your default language with `VM_IDIOMA`. `.env` is not versioned.

The first time you work in the folder, Claude creates your personal files from their templates:
`PENDIENTES.md` (what is left to set up on your machine) and `retroalimentacion/instructivos/` (the
rules, by area, that grow out of your feedback).

## Usage

Open Claude Code in the project folder and ask for a video in plain language:

- "Make a video about the legend of the train that never reached the station."
- "Create a video for Instagram comparing the size of Earth with Jupiter."
- "Make a 30-second video about why the sky is blue, pixel art style."
- "How much did the last video cost?"

If you do not state the format, length, style or audience, Claude decides.

<details>
<summary>Choosing the language of your videos</summary>

The language is chosen, from most to least specific:

1. Per video: `"voz": {"idioma": "en"}` in `instrucciones.json` (Claude sets it from your request).
2. Your personal default: `VM_IDIOMA=en` in `.env`.
3. Project default: Spanish.

| Piece | Language support |
| --- | --- |
| Script and on-screen text | Written by Claude in the language of your request |
| Voice | Whatever your provider speaks: ElevenLabs (multilingual voices), edge-tts (free; a voice is picked automatically for the language) or Qwen3-TTS |
| Word timing and captions | Whisper alignment; words are matched in any alphabet |
| Animation synced to words | `VM.cue("word")` works with any script, not only Latin letters |

For scripts outside the Latin alphabet, the caption font has to cover that script: set one that does
in `subtitulos.fuente`. The project was built and tested mostly with Spanish videos.

</details>

The flow:

| # | Stage | What happens | Your part |
| -- | --- | --- | --- |
| 1 | Script | `guion.md` with the idea and the text (your own script is used word for word) | — |
| 2 | Voice | Split into scenes, audio and timings for each one (cached) | — |
| 3 | Plan | `instrucciones.json`: the video's shared decisions (`direccion`), the pieces of the world, the idea of each scene and what must be understood | — |
| 4 | Animation | One animator builds the world, one pose per scene and an anchor scene; several animate the rest in parallel | — |
| 5 | Assembly | Render (only what changed), sound effects, mix, captions, cover image and automatic checks | — |
| 6 | Delivery | `video_final.mp4`, cover image, texts for publishing and cost | You watch it and ask for changes if you want |
| — | Changes | A new version with only what you asked for (voice and render caches); you can go back to any earlier one | When you ask |
| — | Agent review | Three independent reviewer agents | Only if you ask explicitly |
| — | Publishing | Upload through a connector, or ready to upload by hand | Only with your explicit "yes" |

If one of your comments reveals a general rule, it becomes an improvement to the skill or style that
fell short, or a short rule in `retroalimentacion/instructivos/` that applies to the next videos. No
feedback history is kept.

Each video lives in `videos/YYYY-MM-DD_topic/` (script, plan, scenes, audio, final video, checks and
costs). That folder is not versioned.

Each video keeps the engine version it was made with (`motor.lock`), so updating the project does not change your
earlier videos. Your own preferences (voice, typography, speed) go in `config/local.json`, with the same shape as
`config/videomaker.json` and outside the repository.

## Formats and styles

- **Narrated story** (default, 60–120 s): a tale told with film shots, a moving camera, light and
  depth.
- **Explanation with a hero object** (30–70 s): compare, show or explain something with a 3D object
  at the center.
- **Short explainer** (10–45 s): only if you ask for it.
- **Product launch** (20–45 s): you give the URL of your app or website; `vm web` captures its
  interface, logo and palette, and the video is animated as motion graphics with your brand's palette
  and typography.

<details>
<summary>Included styles</summary>

`estilos/` ships `pixel-art` and `motion` (launch videos and interface motion design), plus
`_plantilla/` to create your own; more will be added as they give a good enough result. Each style is
a technique (drawing, light, movement); the palette and the typography are chosen for each video.
Without a style folder, stories and explanations are animated with the `animacion-cinematografica`
and `motion-graphics` skills. The styles you create stay on your machine only.

</details>

## Commands

Everything runs from the project root with `.\vm.cmd <command>`; `.\vm.cmd ayuda` lists the commands
and `.\vm.cmd <command> --help` gives the details. The project's internals are in Spanish: command names,
file keys (`escenas`, `narracion`), the skills and the console messages. You do not need to read them
to make videos, because Claude runs them for you and answers in your language.

<details>
<summary>Main commands</summary>

| Command | What it is for |
| --- | --- |
| `nuevo` (new) | Creates `videos/YYYY-MM-DD_slug/` with its subfolders and state |
| `guion` (script) | Prints the narration (`texto`) or locks it (`fijar`) |
| `validar` (validate) | Validates `instrucciones.json` (schema and rules) |
| `voz` (voice) | Voice per scene, `audio/voz.wav` and timings |
| `produccion` (production) | Chains voice, render, sound effects, assembly, checks and costs (`--desde`, `--hasta`, `--escena`) |
| `render` | Renders the HTML scenes to silent MP4, frame by frame |
| `unificar` (assemble) | Captions, music, mix, `video_final.mp4` and cover image |
| `musica`, `sfx`, `sfx-ia` | Procedural or file music (and its beat grid); procedural or Stable Audio 3 sound effects |
| `web` | Captures a product's website into `fuente_web/` |
| `estado`, `ficha`, `piezas` | State of a video, fact sheet of a scene, pieces of the world and the scenes that use them |
| `fotograma`, `hoja`, `zonas` | Look at a scene, contact sheet, safe zones |
| `chequeos`, `material-revision` | Technical checks of the final video; material for the reviewers |
| `costos` (costs) | Cost log and calculation of tokens and USD per stage and model |
| `estilos`, `estilo-medir`, `estilo-comparar` | List, search and validate styles; measure and compare videos |
| `simular`, `version`, `motor` | What a change will cost; go back to an earlier version; the engine pinned to each video |
| `metricas`, `limpiar`, `pruebas` | Cost and repeats per video; recoverable space; code tests |
| `elevenlabs`, `entorno` | ElevenLabs quota and voices; machine check |

</details>

<details>
<summary>Glossary of the Spanish terms you will see</summary>

| Spanish | English |
| --- | --- |
| guion | script |
| instrucciones | plan (the per-video `instrucciones.json`) |
| escena | scene |
| narración | narration |
| voz | voice |
| idioma | language |
| tiempos | timings |
| mundo | world (shared characters, sets and light) |
| estilo | style |
| subtítulos | captions |
| portada | cover image |
| chequeos | checks |
| costos | costs |
| pendientes | pending setup items |

</details>

## Structure

```
CLAUDE.md, PENDIENTES.md, README.md, README.es.md, vm.cmd
.claude/skills/     skills for each stage (script, plan, voice, animation, assembly, changes, publishing...)
.claude/agents/     animator, retoucher, reviewers, target audience
docs/contratos.md   file formats, scene contract, commands
config/             videomaker.json, precios.json, zonas_seguras.json, JSON schemas
scripts/            vm.py, comandos/, vmlib/
motor/              scene runtime (GSAP, Three.js), props, world, motion, captions; API in motor/API.md
assets/             fonts/, sfx/, musica/
estilos/            one guideline per style, with ejemplos/ and componentes/ (+ _plantilla/)
docs/demo/          demo video and previews
videos/             one folder per video (not versioned)
```

## Documentation

The documents below are in Spanish.

- [CLAUDE.md](CLAUDE.md): the orchestrator's manual (flow principles, stages, changes, subagents, rules).
- [docs/contratos.md](docs/contratos.md): file formats, scene contract and commands.
- [docs/skills-externas/README.md](docs/skills-externas/README.md): external MIT skills and their licenses.
- [estilos/README.md](estilos/README.md): how to create a style.
- `.claude/skills/` and `.claude/agents/`: skills and subagents for each stage.
