---
name: voz
description: Genera la voz narrada de un video y obtiene los tiempos por escena y por palabra (tiempos.json y tiempos.js), con ElevenLabs por defecto (voz de ELEVENLABS_VOICE_ID en .env) y edge-tts como respaldo gratuito (es-CL-CatalinaNeural; es-CL-LorenzoNeural si se pide voz masculina), además de Qwen3-TTS local, Kokoro y Chatterbox. Úsala al llegar a la etapa de audio y tiempos, para cambiar de proveedor o de voz, para redactar texto que un TTS lea bien (cifras, siglas, pausas, velocidad), para narrar historias de terror o misterio (voz, pausas, horas, planos largos o cortos), para entender o regenerar tiempos y alineación con Whisper, o cuando una escena dura distinto de lo previsto.
---

# Voz, audio y tiempos

Va **antes** del plan visual. Entrada: `instrucciones.json` con la narración por escena (`validar --voz`). Salida: `audio/escena_NN.wav`, `audio/voz.wav`, `tiempos.json` y `tiempos.js`. Formatos exactos: `docs/contratos.md` §4. Sin paradas con el usuario; la revisión de duraciones (abajo) se hace antes de animar.

## Comando

```
.\vm.cmd produccion <video> --hasta voz        # voz con caché + marcas de costos de la etapa audio
.\vm.cmd voz <video> [--proveedor edge-tts|qwen3-tts|elevenlabs|kokoro|chatterbox] [--voz V] [--forzar] [--tempo F] [--verificar]
```

`--verificar` transcribe cada escena con Whisper (sin el guion como pista) y avisa cuando lo que se oye se parece menos de un 80 % al texto: palabra comida, inventada o mal leída. Úsalo con las voces locales (qwen3-tts, kokoro, chatterbox), que a veces alucinan; con ElevenLabs y edge-tts no hace falta. La transcripción se guarda en la caché de voz. Un aviso se resuelve escuchando la escena: si está bien, se deja; si no, `--forzar` o reescribir la frase para el TTS (nunca si el guion es del usuario: ahí se comenta en la entrega).

La voz se guarda en caché por escena: repetir el comando solo resintetiza las escenas cuyo texto u opciones cambiaron (`--forzar` lo evita). Con varios personajes (`voz.personajes` y `personaje` por escena, `docs/contratos.md` §3) cada escena de diálogo usa la voz de su personaje. `voz.tempo` (o `--tempo`) acelera o frena el habla sin cambiar el tono.

Antes de gastar, el comando cuenta los caracteres nuevos y consulta la cuota de ElevenLabs: si no alcanza para el guion completo, usa el respaldo desde la primera escena para no mezclar dos voces.

Sin `--proveedor` usa `voz.proveedor` de `instrucciones.json` y, si falta, el de `config/videomaker.json`. Si el proveedor por defecto no está instalado, el comando avisa y usa el de respaldo (`voz.respaldo`, edge-tts). Si el proveedor lo eligió el usuario o `--proveedor` y no está disponible, avisa y no cambies en silencio: propón el cambio, porque cambia la calidad y, en ElevenLabs, el costo.

## Proveedores

| Proveedor | Estado | Costo | Notas |
|---|---|---|---|
| `qwen3-tts` | Alternativa, solo si el usuario la pide (le pareció poco natural). Local en GPU (`Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice`) | 0 | Voces: `Serena` (femenina, por defecto) y `Ryan` (masculina); también se aceptan `femenina` y `masculina`. El tono se dirige con una instrucción escrita (`voz.instruccion`, y `voz_instruccion` por escena). Sin marcas por palabra: los tiempos salen de Whisper. Tarda unas 3 veces la duración del audio |
| `edge-tts` | Respaldo gratuito (se usa si ElevenLabs no está disponible o se acaba la cuota). En línea | 0 | Voces es-CL: `es-CL-CatalinaNeural` (por defecto), `es-CL-LorenzoNeural`. Otras: es-MX (`DaliaNeural`, `JorgeNeural`), es-ES (`ElviraNeural`, `AlvaroNeural`). Entrega marcas de palabra |
| `elevenlabs` | **Por defecto**. Plan gratuito: 10.000 caracteres al mes y solo voces predeterminadas o propias (las de la biblioteca dan error 402) | ~1 crédito por carácter (~750 por video de 45 s); en dinero, 0 con el plan gratuito | Requiere `ELEVENLABS_API_KEY` y `ELEVENLABS_VOICE_ID` en `.env`. Mayor naturalidad y tiempos por carácter. Registra el gasto con `.\vm.cmd costos externo …` |
| `kokoro` | Pendiente de instalación local (ver `PENDIENTES.md`) | 0 | Local; calidad en español por verificar |
| `chatterbox` | Pendiente de instalación local (ver `PENDIENTES.md`) | 0 | Local, multilingüe, clonación de voz |
| VoiceStudio | Evaluado, no integrado como proveedor | 0 | Local con clonación y CLI; habría que verificar su calidad en español antes de integrarlo |

Comprueba qué está realmente disponible con `.\vm.cmd entorno` (lista claves y herramientas faltantes). No prometas un proveedor sin verificar.

### Cambiar de proveedor o de voz

- Para un video: edita el bloque `voz` de `instrucciones.json` (`proveedor`, `voz`, `instruccion`, `velocidad`, `tono`, `pausa_entre_escenas_s`) o pasa `--proveedor`. Con `qwen3-tts`, `velocidad` y `tono` no se usan: el ritmo y el carácter van en `instruccion`.
- **Voz masculina**: edge-tts con `es-CL-LorenzoNeural` (con `qwen3-tts`, `"voz": "Ryan"`).
- Como valor por defecto del proyecto: edita `config/videomaker.json` → `voz`. Solo si el usuario lo pide.
- Cambiar voz o velocidad altera todas las duraciones: vuelve a ejecutar `.\vm.cmd voz` y revisa de nuevo. Si ya hay escenas animadas, habrá que reajustar sus tiempos.
- Una prueba rápida de una voz nueva: genera con una sola escena corta en un video de prueba antes de comprometerse.
- **ElevenLabs**: antes de usarla en un video, elige la voz con `.\vm.cmd elevenlabs` (`cuota`, `modelos`, `voces`, `biblioteca --buscar narrator --acento "latin american"`, `muestra <voice_id> --estabilidad 0.4`; solo `muestra` gasta caracteres). En `instrucciones.json`, el bloque `voz` acepta además `modelo`, `estabilidad`, `similitud` y `estilo` (0–1). Sin `voz`, usa `ELEVENLABS_VOICE_ID` de `.env`. Los ajustes por defecto están en `config/videomaker.json` (`voz` y `formatos.<tipo_video>`) y las preferencias de este equipo en `config/local.json`; `instrucciones.json` puede cambiarlos por video (en terror, sube la estabilidad y baja el estilo).
- **Tono en semitonos** (cualquier proveedor): `"tono_semitonos": 8` en el bloque `voz` (o `--tono-semitonos 8`) sube el tono sin cambiar la duración (filtro `rubberband` de ffmpeg, después de la caché: no vuelve a sintetizar ni gasta créditos, y los tiempos por palabra siguen valiendo). Para probarlo en una muestra: `.\vm.cmd elevenlabs muestra <voice_id> --tono-semitonos 8`. Deja una textura algo metálica: para una voz aguda y rápida usa `acelerar`.
- **Voz de ardilla limpia** (cualquier proveedor): `"acelerar": 1.6` en el bloque `voz` (o `--acelerar 1.6`) reproduce la voz más rápido, como un disco a más velocidad: sube velocidad y tono a la vez (×1,6 ≈ +8 semitonos y 1,6 veces más rápido), sin procesar la onda, así suena limpio. Las marcas por palabra se dividen por el factor y la duración del video baja en la misma proporción: escribe la narración pensando en ese ritmo. Va después de la caché (no gasta créditos). Muestra: `.\vm.cmd elevenlabs muestra <voice_id> --acelerar 1.6`.

## Qué producen `tiempos.json` y `tiempos.js`

- Por escena: `inicio`, `fin`, `duracion`, `cuadro_inicio`, `cuadros`, `voz_inicio`, `voz_fin` y `palabras[]` con `inicio`/`fin` absolutos y `rel_inicio`/`rel_fin` relativos a la escena.
- `duracion` de la escena = max(voz + pausa entre escenas, `duracion_min_s`); la última suma el silencio final. Las escenas se encadenan sin huecos.
- `tiempos.js` es el mismo JSON como `window.VM_TIEMPOS`; es lo que cargan las escenas, y de ahí sale `VM.cue("palabra")`. Si cambia `tiempos.json`, `tiempos.js` se regenera con el mismo comando; no los edites a mano.
- `origen_palabras`: `proveedor` (marcas entregadas por el TTS) o `alineacion`. Con `alineacion` se usa faster-whisper (`large-v3-turbo` en GPU CUDA; si no hay GPU, respaldo `small` en CPU), que transcribe el audio y lo alinea contra el texto del guion. Las palabras conservan el texto original (mayúsculas, tildes, puntuación), no el que "oyó" Whisper. Si una marca de palabra se ve desplazada en los subtítulos, reintenta con alineación y compara.

## Redactar para TTS

El TTS no sabe lo que quisiste decir, solo lo que escribiste. Si el guion es tuyo, escribe ya en `guion.md` lo que el TTS lee bien (la narración del plan es la del guion, palabra por palabra). Si el guion es del usuario (`guion.lock`), no se toca: se produce igual y en la entrega se comenta lo que el TTS lea mal, salvo que él pida cambiarlo.

| Problema | Solución |
|---|---|
| Cifras: "1.250" se lee mal o ambiguo | Escribe en palabras si hay duda: "mil doscientos cincuenta"; porcentajes: "setenta por ciento" |
| Años: "2026" | "dos mil veintiséis" |
| Siglas: "NASA" (se dice como palabra), "PDF" (se deletrea) | Palabras: tal cual. Deletreadas: "p d f" o "pe de efe" |
| Anglicismos y marcas | Escribe fonéticamente solo si el motor falla, y verifica oyendo |
| Pausas | Coma = pausa breve; punto = pausa mayor; "…" con mucha moderación. Un punto después de la frase del gancho da un golpe dramático |
| Frases largas sin respiro | Parte en dos con punto; el TTS se acelera y se vuelve monótono |
| Énfasis | No hay marcas de énfasis fiables; reordena la frase para que la palabra clave quede al final o tras una pausa |
| Velocidad | La trae el formato (`tipo_video`): `+0 %` en explicaciones, más rápida en historias y lanzamientos. Evita pasar de `+20 %` (se pierde claridad) |
| Signos ¿ ¡ | Mantenlos, ayudan a la entonación |

Los números en el texto de pantalla pueden seguir como cifra ("71 %") aunque la narración diga "setenta y uno por ciento".

## Narración de historias (terror, misterio, relatos)

Una historia se escucha más que se ve: la voz sostiene la tensión. Lo que cambia respecto de un video divulgativo:

**Voz y tono con `qwen3-tts` (si se pide).** Serena para narración femenina, Ryan para masculina. El tono se escribe en `voz.instruccion` en español y en concreto: registro, ritmo y emoción («narración de terror en español latino: voz baja, pausada y tensa, como quien cuenta un secreto»; «voz enérgica y asombrada, ritmo ágil, como quien revela un dato increíble»). Para un cambio de tono en una escena (el susto, la revelación), `voz_instruccion` en esa escena. Pide siempre «español latino» para evitar acento ajeno.

**Con `elevenlabs` (por defecto).** Voz Liam (`ELEVENLABS_VOICE_ID` de `.env`) con los ajustes entusiastas de `config/videomaker.json`. Para historias de terror o misterio, en `instrucciones.json` sube `estabilidad` a 0.45–0.55, baja `estilo` a 0.1–0.2 y la `velocidad` a +0…+4 %; los signos de exclamación solo en el susto.

**Con `edge-tts` (respaldo).** Voces de `config/videomaker.json` (`voces_recomendadas`): el carácter es orientativo y hay que probarlo.

| Voz | Carácter orientativo | Cuándo |
|---|---|---|
| `es-CL-LorenzoNeural`, `es-MX-JorgeNeural`, `es-ES-AlvaroNeural` | Masculinas; las más graves para una narración sobria | Terror y misterio en segunda persona |
| `es-CL-CatalinaNeural`, `es-MX-DaliaNeural`, `es-ES-ElviraNeural` | Femeninas; más cálidas y claras | Relatos íntimos, primera persona, misterio suave |

Elige el dialecto que coincida con el texto (tuteo neutro para es-CL y es-MX; «coges» y «vosotros» solo con es-ES). Prueba la voz con la escena del gancho antes de generar todo (ver «Cambiar de proveedor o de voz»). Si el usuario quiere más expresividad, ElevenLabs la ofrece, con costo.

- **Velocidad**: `+0 %` a `+8 %` para historias; `-5 %` en relatos muy lentos. En terror conviene un tono algo más bajo: `tono` entre `-2Hz` y `-6Hz`. La velocidad es única por video: el ritmo de las escaladas se logra con frases más cortas, no con la configuración. Referencia: la cuenta analizada habla a 2,7–3,0 palabras/s de habla (≈ 2,0–2,7 con pausas); para llegar a eso con edge-tts, `+8 %` es lo máximo razonable, y la sensación de calma sale de las pausas y no de arrastrar la voz.
- **`pausa_entre_escenas_s`**: sube a `0,2`–`0,3` en historias para que el corte «respire». No más: el ritmo se arrastra.

**Pausas con puntuación.** Es la única herramienta de dirección:

| Escribes | Resultado |
|---|---|
| Coma | Pausa breve; enlaza |
| Punto | Pausa mayor; da golpe. Úsalo antes de la palabra clave: «Abres la puerta. Y está vacío.» |
| Punto y aparte (otra escena) | Pausa de escena + silencio opcional con `duracion_min_s` |
| Puntos suspensivos | Una o dos veces por video, para dudar; el resto, punto |
| Frases de 1–3 palabras («No miras.») | Suenan como golpes; úsalas en el clímax |
| Frase de más de 18 palabras | El TTS se acelera y se vuelve monótono; pártela |

Cada escena es una síntesis aparte: la entonación sube y baja dentro de ella. No partas una frase entre dos escenas; cierra cada escena con punto o con coma que se sienta final.

**Cifras y horas.** Escribe con palabras lo que se oye en la historia: «a las dos de la mañana», «las tres y doce», «cuarenta minutos», «cinco», «tres golpes». Para una cuenta atrás hablada: «Diez. Nueve. Ocho.» con puntos, no «10, 9, 8». Un reloj en cifras («02:10») va en pantalla o en el objeto, no en la narración. Si necesitas que una palabra repetida («golpe») sea ancla de efectos, déjala igual cada vez.

**Qué revisar en `tiempos.json` con una historia.** Además de la revisión obligatoria de abajo:

- **Plano demasiado largo** (> 6 s con voz): pierde tensión salvo que sea acción lenta intencional. Parte el plano en dos con otro encuadre, o recorta la frase. Sobre 8 s, sin cambio visual en el medio, se estanca.
- **Plano demasiado corto** (< 1,5 s con voz): no se alcanza a ver el objeto. Fúndelo con el vecino o súbele `duracion_min_s` si es un impacto intencional.
- **Duración total**: 60 s → 55–65; 90 → 85–95; 120 → 110–122 (sobre 120 s se puede cortar la mitad de la historia en algunas apps). Si la historia se pasa, elimina un plano de escalada antes que acelerar la voz.
- **Reparto de tiempos**: el giro debería empezar entre el 60 y el 70 % de `duracion_total`; si cae antes, la escalada es corta; si cae después del 75 %, el cierre queda apretado. Verifica también que el clímax musical (`musica.intensidad`) coincida con ese plano y ajusta el `t` de la curva.
- **Tiempos de las palabras que disparan efectos**: lee `palabras[]` de esas escenas para comprobar que la palabra existe (el `palabra:` de un sfx y el `VM.cue()` fallan en silencio o avisan si no).
- Escucha, si es posible, las escenas del giro y del clímax: es donde una mala entonación arruina el efecto.

## Qué revisar tras generar, antes del plan visual

1. Abre `tiempos.json` y compara, por escena, `duracion` con la duración objetivo prevista (palabras ÷ 2,6). Comprueba también que `duracion_total` caiga en el rango de la plataforma y cerca de `duracion_objetivo_s` (±15 %).
2. Busca escenas **demasiado largas** (> 6 s: se estancará la animación; parte la escena o recorta texto) o **demasiado cortas** (< 1,5 s: no da tiempo a ver el visual; fusiona o amplía).
3. Si algo no cuadra y el guion es tuyo, reescribe esa línea en `guion.md` y en la escena de `instrucciones.json`, `.\vm.cmd validar` y repite `voz` (la caché solo resintetiza lo cambiado; los tiempos acumulados se recalculan). Si el guion es del usuario, parte o fusiona escenas (la narración sigue idéntica) o usa `duracion_min_s`, y comenta el resto en la entrega.
4. Escucha al menos el gancho (`audio/escena_01.wav`) si hay forma de reproducirlo; si no, confía en `tiempos.json` y avisa al usuario de que la voz no se auditó de oído.
5. Si ElevenLabs: registra el costo (`.\vm.cmd costos externo <video> …`) para el registro de costos.

Cuándo corregir el plan y no ajustar la animación: cuando la duración de voz difiere mucho de lo planificado, porque el animador ajusta a los tiempos reales pero no puede inventar contenido para 3 s de silencio ni comprimir una explicación de 8 s.
