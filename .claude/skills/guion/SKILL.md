---
name: guion
description: Escribe el guion de un video vertical (Reels, TikTok, Shorts) a partir de una idea, o adopta sin cambiarlo el guion que entrega el usuario. El guion contiene solo la idea del video y el texto (voz y texto en pantalla). Elige el formato, diseña el gancho de los primeros segundos contrastándolo con el repertorio de ganchos que rindieron y aplica técnicas de retención. Úsala al empezar un video o cuando el usuario pide mejorar gancho, largo, tensión o retención.
---

# Guion

El guion responde dos cosas y nada más: **qué se dice o se lee** y **cuál es la idea del video**
(qué se muestra y con qué intención). No dirige planos, no da instrucciones a los modelos, no lleva
historial ni justificaciones: quien anima decide cómo resolverlo.

Se escribe en una pasada y **no se detiene a pedir aprobación** (salvo que el usuario pidiera ver el
guion antes de seguir).

## Motion y lanzamiento

Antes de inventar texto sigue `../motion-graphics/SKILL.md`, sección «Antes del guion». Para
estas piezas sustituye la fórmula de relato de abajo por una acción y su consecuencia visible.
Prueba el gancho tapando las palabras. Si el arranque sirve igual para cualquier producto, busca
el gesto que lo distingue. En un lanzamiento explícito cierra con la marca y el siguiente paso real.
Una historia con integración publicitaria mantiene su giro narrativo.

Con locución vale el presupuesto de palabras habladas de la tabla. Si el pedido deja libertad y
la acción se entiende sola, puedes usar solo música y textos breves. En ese caso omite las líneas
`>` y presupuesta cada lectura desde que se ve nítida. Conserva siempre la locución entregada.
`guion fijar` también admite guiones mudos. Copia cada línea `Pantalla:` en orden en `texto_pantalla`.

## Si el usuario entregó el guion

Su texto es intocable.

1. Copia su narración **palabra por palabra** a `guion.md` (formato de abajo). No corrijas, no
   acortes, no «mejores» el gancho, no reordenes. Solo repártela en líneas (una idea por línea).
2. `.\vm.cmd guion fijar <video>`: desde ahí `validar` rechaza cualquier diferencia.
3. Lo que él no haya dado (idea visual, texto en pantalla) lo completas tú.
4. Si ves un problema (duración fuera de rango, frase que el TTS leerá mal, gancho débil), el video
   se produce igual y la observación va en la entrega, en una línea. Solo se cambia si él lo pide.

## Si el usuario entregó una idea

1. `.\vm.cmd nuevo "<tema>"` y `.\vm.cmd costos marcar <video> guion inicio`.
2. Lee `retroalimentacion/instructivos/guion.md` y el del tema si existe (`terror.md`,
   `publicidad.md`, …). Mandan sobre esta skill.
3. Decide formato, público y duración (tabla de `CLAUDE.md`). Un público vago produce ganchos vagos:
   concreta edad, qué sabe y qué lo haría deslizar.
4. **Consulta el repertorio** si el entorno tiene el módulo local (`CLAUDE.local.md`):
   `.\vm.cmd referencias recomendar "<idea>"` y `.\vm.cmd ganchos buscar --tema "<tema>" --min-rendimiento 2`.
   Lee también, si existe, el resumen del nicho en `biblioteca_ganchos/analisis/nicho__*.md`. De ahí
   salen las **fórmulas** (plantillas con huecos), lo que se ve en el primer segundo y las estructuras
   de historia que rindieron. Se aprenden patrones; no se copian frases, tramas ni personajes.
5. Escribe **cinco ganchos candidatos** sobre fórmulas distintas del repertorio (o de
   [ganchos.md](ganchos.md) si no hay repertorio) y elige uno con esta prueba, sin agentes:
   - ¿Se parece a una fórmula que rindió ≥ 2× la mediana de su cuenta en videos parecidos?
   - ¿La primera frase (≤ 9 palabras) plantea ya la situación, sin saludo ni contexto?
   - ¿Hay algo intrigante **visible** en t = 0 y dicho antes del segundo 2?
   - ¿Abre una pregunta que solo se responde viendo el video, y el video la cumple?
   - ¿Es concreto (lugar, hora, cifra, objeto) y no abstracto?
   Los candidatos descartados no se guardan.
6. Escribe el texto completo con la estructura de retención de abajo y cierra el archivo.
   `.\vm.cmd costos marcar <video> guion fin`.

## Gancho y retención

- El gancho actúa en tres capas a la vez: **dicho** (primera frase), **leído** (2–5 palabras en
  pantalla que tensan, no repiten) y **visto** (movimiento o imagen intrigante desde el cuadro 0).
- En una historia el gancho es la premisa en tres golpes (lugar cotidiano + anomalía + regla o
  prohibición) y puede durar 6–12 s; la anomalía debe verse. Detalle: [historias.md](historias.md).
- **Bucle abierto**: la pregunta del gancho se resuelve tarde; cada respuesta parcial abre otra menor.
- **Giro** hacia el 40–60 % («pero eso no es lo raro…»). **Micro-ganchos** cada 5–8 s.
- Frases cortas (3–6 palabras) alternadas con alguna media; una idea por frase; sin subordinadas.
- **Cierre** con una última sorpresa: giro hacia el espectador, humor, bucle con el primer cuadro o
  una pregunta inquietante. Nunca un llamado genérico.
- Sin marcas de tiempo por tramo: los tiempos los dicta la voz.
- En terror: cada cosa que se verá está sembrada en la narración; la amenaza no revela antes de
  tiempo lo que quiere.

## Explicaciones: la cadena causal

Antes de escribir, resuelve en una línea cada eslabón: **qué parte es → qué hace → qué falla → qué se nota por eso**.
La narración los recorre en ese orden y presenta cada parte antes de usarla. Si un eslabón necesita un concepto que no
se ha nombrado, falta una frase o sobra el concepto. Un dato curioso que no empuja la cadena se elimina, y cada línea
debe poder mostrarse: si no imaginas qué se vería, reescríbela.

## Largo

| Formato | Rango | Palabras aprox. (≈ 2,7 palabras/s) |
|---|---|---|
| Historia | 60–120 s | 160–320 |
| Explicación con objeto | 30–70 s | 80–190 |
| Divulgativo corto | 10–45 s | 30–120 |
| Lanzamiento | 20–45 s | 50–120 |

Más corto es mejor mientras la idea quede completa. La duración real la fija la voz.

## Escribir para un TTS

Cifras y siglas como se pronuncian («veinte mil»); la puntuación dirige las pausas; sin
trabalenguas ni anglicismos que el motor lea mal; la voz se sintetiza por línea de escena, así que
no partas una frase entre dos líneas. Más en la skill `voz`.

## Formato de `guion.md`

```markdown
# <Título>

## Idea
<Un párrafo: de qué trata, qué se muestra y cómo (tono, mundo, personajes, estilo), para quién y qué
debe sentir quien lo ve. Si es un producto: qué es y cuándo y cómo entra. Lo que el usuario pidió
expresamente (voces, estilo, duración) va aquí, en sus términos.>

## Texto
### <Tramo: Gancho>
> Primera línea de narración.
> [ENTIDAD] Línea dicha por otro personaje.
Pantalla: TEXTO QUE SE LEE (si lo hay)
Se ve: una frase con la idea de la imagen, solo donde no sea obvia.

### <Tramo siguiente>
> …
```

- Cada línea `>` es narración y se convertirá en una escena o en parte de una; `[NOMBRE]` marca otra voz.
- `Pantalla:` es texto que se lee en el video (rótulos, cifras). Los subtítulos no se anotan.
- Un guion sin narración usa solo líneas `Pantalla:`, que se copian en orden en `texto_pantalla`; `guion fijar` también lo admite.
- `Se ve:` es opcional y describe la **idea**, no la ejecución («el cursor se mueve solo», no «plano
  detalle con paneo de 0,8 s»).
- Nada más: sin ganchos alternativos, sin evaluación, sin referencias, sin instructivos aplicados,
  sin historial de versiones ni de feedback, sin estado de aprobación.

Si el usuario pide cambios al guion, se reescribe el archivo con el resultado (y `guion fijar` de
nuevo si el texto es suyo); no se anota qué cambió.
