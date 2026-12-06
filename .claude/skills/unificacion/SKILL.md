---
name: unificacion
description: Arma el video final vertical 1080x1920 a partir de las escenas animadas, la voz, la música, los efectos y los subtítulos palabra por palabra (render con caché, efectos, unificar), con mezcla y normalización de audio y portada. Úsala en la etapa de unificación, para ajustar subtítulos, música, volumen o portada, para regenerar solo una escena o solo el audio, o para resolver problemas del render y de la mezcla.
---

# Unificación del video final

Etapa 5. Requisitos: `instrucciones.json` válido, `tiempos.json`/`tiempos.js`, `audio/voz.wav` y `escenas/escena_NN.html` para todas las escenas. Formatos y comandos: `docs/contratos.md` §2, §3 y §6.

## Orden de comandos

Normalmente, una sola llamada que encadena todo y marca las etapas de costos:

```
.\vm.cmd produccion <video> --desde render     # render (solo lo que cambió) y efectos en paralelo, unificar, chequeos, zonas, costos
```

Los comandos sueltos, por si hace falta repetir una parte:

```
.\vm.cmd render <video> [--escena 3,7] [--forzar] [--borrador]
.\vm.cmd sfx-ia <video>             # efectos con prompt (los genera produccion)
.\vm.cmd unificar <video>           # genera la música si falta; conserva el video_final anterior como video_final_vN.mp4
.\vm.cmd chequeos <video>           # chequeos técnicos → revision/chequeos.json
.\vm.cmd zonas <video>              # zonas seguras medidas en el navegador → revision/zonas_dom.json
```

`.\vm.cmd musica <video>` solo hace falta por separado para regenerar o probar la música (`unificar --musica-nueva` hace lo mismo dentro de la unificación).

1. **`render`**: abre cada escena HTML en el navegador sin interfaz, avanza cuadro a cuadro a 30 fps durante `duracion` de esa escena (de `tiempos.json`), captura y codifica `escenas/escena_NN.mp4` mudo (NVENC si hay GPU, si no libx264). Espera `VM.listo()` y `document.fonts.ready` antes de capturar.
   - **Caché**: `escenas/.render_cache.json` guarda una clave por escena (su HTML, los archivos que carga, su entrada en `tiempos.json`, parámetros de render). Solo se renderizan las escenas cuya clave cambió; `--forzar` ignora la caché. Cambiar una pieza de `escenas/mundo/` invalida solo las escenas que cargan ese archivo (`.\vm.cmd piezas <video> --pieza X` las lista); cambiar `base.js` las invalida todas.
   - `--borrador`: baja calidad y resolución para comprobar movimiento rápido. No sirve para la entrega.
   - `--escena 3,7`: solo esas escenas.
2. **`musica`**: genera `audio/musica.wav` según `musica` de `instrucciones.json` (procedural por `animo` y `bpm`, o copia desde `assets/musica/`) con la duración total del video. Con `tipo: "ninguna"` no genera pista.
3. **`unificar`**: hace, en este orden:
   - Subtítulos palabra por palabra desde `tiempos.json`: `subtitulos.ass` (los que se queman, con la palabra activa resaltada) y `subtitulos.srt` (archivo aparte).
   - Mezcla de audio: voz + música + sfx de cada escena (según `sfx[]`), con la música atenuada bajo la voz (`atenuar_bajo_voz_db`) y normalización a `video.lufs_objetivo` (−14 LUFS) → `audio/mezcla_final.wav`.
   - Unión de las escenas por corte, quema de subtítulos y codificación H.264 + AAC 48 kHz → `video_final.mp4` (el anterior queda como `video_final_vN.mp4`; `--sin-version` lo evita).
   - Portada: el cuadro `portada.escena` en `portada.t` → `portada.png`.

## Antes de entregar

La entrega no pasa por revisores ni por aprobaciones: este es el único control antes de que el usuario vea el video.

1. Lee el resumen de `produccion` (o `revision/chequeos.json` y `revision/zonas_dom.json`). Un **error que rompe el video** (una escena no renderiza, audio ausente, duración incoherente, texto fuera de zona o cifra solapada) se corrige y se repite; los avisos se informan en la entrega sin abrir ciclos por iniciativa propia. Los arreglos visuales de una escena van al `retocador` con `.\vm.cmd ficha <video> N` (skill `cambios`); después `produccion --desde render`.
2. Mira de un vistazo el resultado: `.\vm.cmd hoja <video> --video` (una sola imagen con un cuadro por escena) o `hoja <video> N --t …` para el primer cuadro, la mitad y el cierre.
3. Sigue con la entrega (`CLAUDE.md`): `publicacion.md`, `costos calcular`, aviso al usuario. Si pide cambios, skill `cambios`; los agentes revisores solo se lanzan si el usuario lo pide explícitamente (skill `revision`).

## Parámetros ajustables en `instrucciones.json`

Lo que falte se completa con `config/videomaker.json`. Cambiarlos no exige regenerar voz ni escenas, solo repetir `unificar`.

| Qué quieres | Dónde | Notas |
|---|---|---|
| Tamaño, color, contorno de subtítulos | `subtitulos.tamano`, `color`, `color_resaltado`, `contorno`, `grosor_contorno` | Mantén `tamano` ≥ 72 para legibilidad en móvil |
| Posición vertical | `subtitulos.posicion_y` (centro del bloque, px desde arriba) | Debe quedar en la zona segura (y 290–1440); el animador deja libre esa franja |
| Palabras por bloque | `subtitulos.max_palabras` (por defecto 3) | 2–3 da lectura rápida; 4+ cansa |
| Mayúsculas / fuente | `subtitulos.mayusculas`, `subtitulos.fuente` | La fuente debe existir en `assets/fonts/` |
| Desactivar subtítulos quemados | `subtitulos.activo: false` | El `.srt` aparte se sigue entregando |
| Volumen de música | `musica.volumen_db` (por defecto −20) | −24 si tapa la voz; −16 solo en escenas casi sin voz |
| Música | `musica.tipo`, `animo` (`energica`, `calma`, `misteriosa`, `epica`, `lofi`), `bpm`, `archivo` | `archivo` va en `assets/musica/` |
| Volumen o momento de un efecto | `escenas[].sfx[]` (`nombre`, `en`, `volumen_db`) | `en`: `inicio`, `fin`, `palabra:<texto>` o segundos |
| Portada | `portada.escena`, `portada.t` | Elige un cuadro con texto legible y composición completa |
| Calidad/códec | `video` en `config/videomaker.json` (`usar_gpu`, `codec_gpu`) | Solo con indicación del usuario |

Los subtítulos van como texto con contorno, nunca dentro de cajas, recuadros ni pastillas (para destacar, color o peso).

## Regenerar solo una parte

| Cambio | Qué repetir |
|---|---|
| Se corrigió una escena HTML o una pieza del mundo | `.\vm.cmd produccion <video> --desde render` (la caché rehace solo lo afectado) |
| Se cambió subtítulos, música, volumen o sfx | `.\vm.cmd musica <video>` (si cambió la música) → `.\vm.cmd unificar <video>`; sin render |
| Se cambió la portada | `.\vm.cmd unificar <video>` |
| Se cambió la narración o la voz | `.\vm.cmd produccion <video>` (la voz resintetiza solo las escenas cambiadas; el render, solo las escenas cuya entrada de `tiempos.json` cambió; sin caché `--forzar`) |
| Solo sonido (música, volumen, un efecto) | `.\vm.cmd produccion <video> --desde efectos`; sin render |
| Se cambió solo el aspecto de una escena | `retocador` → `produccion --desde render` |

Después de cualquier corrección se repiten `chequeos` y `zonas` (`produccion` ya los incluye).

## Solución de problemas frecuentes

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| Render queda en blanco o sin movimiento | La escena no llama a `VM.listo()`, o usa `setTimeout`/`requestAnimationFrame` | Revisar la consola de la escena al abrirla en el navegador; ver `principios-animacion` §8 |
| Fuente equivocada en una escena | Nombre de fuente fuera de `assets/fonts/fuentes.css` | Usar una fuente de esa hoja |
| Escena dura distinto del audio | `tiempos.js` desactualizado o escena renderizada antes de regenerar la voz | `produccion` (regenera voz y renderiza lo que la caché marque; `--forzar` si hace falta) |
| Salto o parpadeo entre escenas | Primer cuadro vacío o transición que cubre el lienzo | Revisar `t = 0` con `.\vm.cmd hoja <video> N --t 0,0.5`; ver `principios-animacion` |
| Subtítulos desfasados respecto a la voz | Marcas de palabra del proveedor imprecisas | Reintentar `voz` con alineación (`origen_palabras: "alineacion"`, ver skill `voz`) |
| Subtítulos tapan un elemento | La franja ±110 px de `posicion_y` no se respetó | Mover `posicion_y` o el elemento; `.\vm.cmd zonas` |
| Voz tapada por la música | `musica.volumen_db` alto | Bajar a −24 dB |
| Volumen general bajo o alto | Normalización fallida | Revisar `lufs_objetivo` en `config/videomaker.json` y que `mezcla_final.wav` exista; repetir `unificar` |
| NVENC falla o no existe | Sin GPU compatible o controlador | El script cae a CPU; si no lo hace, `.\vm.cmd entorno` y poner `usar_gpu: false` |
| Render muy lento | Filtros pesados (blur grande, sombras en muchos nodos), muchos procesos | Aligerar la escena; `render.procesos` en configuración solo si el usuario lo pide |
| `unificar` no encuentra `escena_NN.mp4` | Falta renderizar | `.\vm.cmd render <video>` (o `produccion --desde render`) |
| Una escena no se re-renderiza tras editarla | La clave de caché no cambió (p. ej. se editó un archivo que la escena no carga) | `render --escena N --forzar` |
| Falta `audio/musica.wav` | No se ejecutó `musica` | `.\vm.cmd musica <video>` |

Si un fallo persiste después de un intento razonable de corrección, no insistas con variaciones al azar: anota el comando, el mensaje de error y lo que probaste, y repórtalo al usuario.
