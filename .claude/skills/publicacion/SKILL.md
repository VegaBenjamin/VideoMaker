---
name: publicacion
description: Redacta publicacion.md (título, descripción y etiquetas por plataforma) y, solo con aprobación explícita del usuario que nombre las redes, publica el video por el conector vidIQ o deja la entrega lista para subida manual. Úsala al entregar un video (los textos son parte de la entrega), cuando el usuario pide textos para publicar, pide publicar en Instagram, TikTok o YouTube Shorts, o pregunta cómo subir el video.
---

# Publicación

Textos (parte de la entrega, etapa 6) y publicación (opcional, siempre con «sí» explícito). Archivos: `docs/contratos.md` §2 (`publicacion.md`, `video_final.mp4`, `portada.png`, `subtitulos.srt`).

## 1. Redactar `publicacion.md`

Parte de `guion.md` (`## Idea` y la primera línea de `## Texto`, que es el gancho) y de `instrucciones.json` (público, plataformas). Si hay conector vidIQ, puedes apoyarte en sus herramientas de títulos o palabras clave solo si el usuario lo acepta, porque consumen créditos (≈ 140 al mes); con criterio propio basta para la mayoría de los casos.

Un bloque por plataforma, adaptado a su formato:

```markdown
# Textos de publicación — <título interno>

## TikTok
- Título/primera línea: <gancho en ≤ 80 caracteres>
- Descripción: <1–3 líneas; pregunta o llamado a comentar>
- Etiquetas: #tema #subtema … (3–5)

## Instagram Reels
- Texto: <primera línea = gancho; el resto contexto y llamado>
- Etiquetas: … (3–5, mezcla de amplias y de nicho)

## YouTube Shorts
- Título (≤ 70 caracteres): …
- Descripción: <1–2 líneas + etiquetas con #Shorts si corresponde>
- Etiquetas/palabras clave: …

## Notas
- Portada: portada.png · Subtítulos aparte: subtitulos.srt
- Hora sugerida: <opcional, con motivo>
```

Criterios:

- La primera línea es otro gancho: se lee antes de decidir ver el video y se corta en la vista previa. Ponla en 60–80 caracteres, sin spoilers del giro.
- Título y gancho del video se refuerzan, no se repiten literalmente.
- Etiquetas pocas y pertinentes (3–5), no listas de 20 genéricas. Mezcla una amplia, una o dos de tema y una de nicho. Sin etiquetas engañosas.
- Sin promesas que el video no cumpla; sin afirmaciones médicas, financieras o legales no sustentadas.
- Español claro, coherente con el tono de la cuenta; los emojis solo si el estilo de la cuenta los usa.

La redacción de `publicacion.md` forma parte de la entrega (etapa `entrega`). La etapa `publicacion` se marca solo cuando de verdad se publica: `.\vm.cmd costos marcar <video> publicacion inicio` (y `fin`).

## 2. Verificación previa

Antes de ofrecer publicar, comprueba y reporta:

- `video_final.mp4` existe, es 1080×1920 y su duración coincide con el chequeo (`revision/chequeos.json` sin errores pendientes); si hubo revisión con agentes, `revision/informe_revision.md` sin hallazgos críticos pendientes.
- `portada.png` y `subtitulos.srt` existen.
- Los textos de `publicacion.md` están revisados: sin errores, sin datos dudosos, hashtags pertinentes.
- Para cada red: duración dentro del límite de la plataforma.
- Las cuentas a publicar están conectadas (ver vías).

## 3. Aprobación explícita

La publicación es opcional y **solo se hace con la aprobación explícita del usuario que nombre las redes** ("publícalo en TikTok e Instagram"). "Se ve bien" o "listo" no es aprobación. No publiques en redes que no se nombraron, ni vuelvas a publicar sin nueva instrucción. Antes de ejecutar, resume en un mensaje: qué video, en qué redes, con qué texto y qué fecha/hora (inmediata o programada), y espera la confirmación del usuario si hay cualquier diferencia con lo que pidió.

## 4. Vías de publicación

1. **Conector vidIQ** (ya conectado en el entorno): si el usuario tiene cuentas sociales conectadas en vidIQ, es la vía. Primero lista las cuentas (herramientas de cuentas sociales de vidIQ) y confirma que están las redes nombradas; crea un borrador de publicación con el video, el texto y la portada; muestra el borrador al usuario cuando sea posible; publica o programa solo tras la aprobación. Revisa el estado después y verifica que quedó publicado. Esto puede consumir créditos: dilo antes y regístralos con `.\vm.cmd costos externo <video> …`. Las herramientas exactas dependen del conector; usa las de borrador/publicación social que ofrezca y no inventes nombres.
2. **Sin cuentas conectadas, o la red no está soportada**: no insistas. Deja la entrega lista para **subida manual** (carpeta del video con `video_final.mp4`, `portada.png`, `subtitulos.srt`, `publicacion.md`), explica al usuario qué subir en cada red y **anota el pendiente** en `PENDIENTES.md`: qué falta (cuenta social conectada en vidIQ, token de la API, etc.) y cómo implementarlo.
3. No uses credenciales del usuario, ni automatices la interfaz web de una red por tu cuenta, ni instales nada para publicar: pide autorización.

## 5. Registro de lo publicado

Añade al final de `publicacion.md`:

```markdown
## Registro
| Fecha y hora | Red | Estado | Enlace/ID | Vía | Nota |
|---|---|---|---|---|---|
| 2026-11-29 18:30 | TikTok | publicado | https://… | vidIQ | — |
| — | Instagram | pendiente (subida manual) | — | manual | Falta conectar la cuenta; ver PENDIENTES.md |
```

Y avisa al usuario: qué quedó publicado, qué quedó pendiente y por qué.
