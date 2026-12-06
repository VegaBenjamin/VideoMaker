# Skills externas (MIT)

Cinco skills de terceros, copiadas sin cambios (cada carpeta conserva su `LICENSE`). Son material de
**consulta técnica** para los estilos que las usan; no se instalan en `.claude/skills/` porque, usadas
solas, producen un `index.html` con CDN y `requestAnimationFrame`, que el contrato de escenas
prohíbe. Se llega a ellas desde la skill de estilo correspondiente.

| Skill | Autor | Repositorio | Commit copiado | La usa el estilo |
|---|---|---|---|---|
| `isometric-animation` | iart.ai | github.com/iart-ai/explainer-video-skills | `3c13a1b` | (estilo retirado; consulta) |
| `papercraft` | Shikhar (xikhar) | github.com/xikhar/papercraft | `30e9aaf` | (estilo retirado; consulta) |
| `chart-animation` | iart.ai | github.com/iart-ai/data-animation-skills | `6570c0c` | (estilo retirado; consulta) |
| `threejs-scene` | exploraX | github.com/moh4696/open-3d-skills | `abb53d2` | despiece de la animación 3D |
| `exploded-view` | exploraX | github.com/moh4696/open-3d-skills | `abb53d2` | despiece de la animación 3D (`animacion-cinematografica` §7) |

Selección de origen: PDF «4 Claude Video Styles» (fadaeixlii), con un prompt por estilo; los prompts,
traducidos a guiones de plano, están en cada skill de estilo. De `papercraft` no se copió
`assets/gallery/` (fotos de muestra). Revisión de seguridad al copiarlas (2026-12-02): sin llamadas
de red salvo el CDN de three.js/GSAP en sus plantillas y un servidor local en
`papercraft/scripts/capture.py`; los únicos procesos externos son `ffmpeg`. Ningún script se
ejecuta en el flujo de VideoMaker.

## Traducción obligatoria al contrato de escenas (`docs/contratos.md` §5)

Lo que estas skills dicen de **estética, geometría, luz, materiales y coreografía** se sigue. Lo que
dicen de **infraestructura** se reemplaza así:

| La skill externa dice | En VideoMaker |
|---|---|
| `index.html`, un archivo por animación | `escenas/escena_NN.html`, uno por escena, duración `VM.duracion` |
| `requestAnimationFrame`, `performance.now()`, reloj propio, `frame / fps` | `VM.tl` (GSAP) o `VM.onFrame((t) => …)`; todo es función de `t` |
| `import … from "https://cdn.jsdelivr.net/…three…"`, addons de `examples/jsm` | `motor/vendor/three.global.js` (global `THREE`, r187) y `motor/vm-3d.js` (renderer, PMREM, sombras, post: DOF, bloom, desenfoque) |
| GSAP desde CDN | `motor/vendor/gsap.min.js` |
| `Math.random()` | `VM.aleatorio(semilla)` |
| Sliders, scroll, hover, clic, OrbitControls | Nada interactivo: la cámara se dirige con `V.plano([...])` o `VM.tl.to(V.cam, …)` |
| Rótulos o texto dibujados en WebGL/canvas | DOM: `V.rotulo({...})` o elementos con `data-importante` dentro de `VM.zona` |
| Grabar con Playwright, `capture.py`, `npx remotion render`, ffmpeg propio | `.\vm.cmd produccion <video> --desde render` (ya aplica desenfoque de movimiento por subcuadros) |
| Capturas de control cada segundo | `.\vm.cmd hoja <video> N` y `.\vm.cmd zonas <video>` |
| Remotion (`chart-animation`) | Se toma solo la lógica: interpolación de valores, contadores con `tabular-nums`, transiciones de ranking; se escribe con GSAP sobre `VM.tl` |
| Modelos GLB, imágenes externas, texturas descargadas | Todo procedural (`V.textura`, `V.texturas.*`, SVG en línea) |
| Música y sonido sintetizados en el navegador (`paper-music.js`, `paper-sound.js`) | `musica` e `instrucciones.json` → `sfx` con `prompt` para Stable Audio |

Reglas de la página 6 del PDF que sí se mantienen: sujeto principal en el centro, arriba y abajo
tranquilos para título y subtítulos; revisar el propio trabajo al menos dos veces y corregir lo que
se vea barato, plano, vacío, dentado o demasiado rápido («los primeros borradores casi siempre van
demasiado rápido»); listón: que parezca hecho por un motion designer profesional, rico en detalle,
no una demo técnica.
