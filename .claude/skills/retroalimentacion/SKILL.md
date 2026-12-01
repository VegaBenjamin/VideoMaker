---
name: retroalimentacion
description: Registra el feedback que el usuario da en el chat sobre un guion, un storyboard o un video y lo convierte en instructivos generales (retroalimentacion/instructivos.md) que las siguientes producciones aplican. Úsala cada vez que el usuario comenta, corrige o pide mejoras sobre algo producido, cuando dice qué le gusta o no le gusta, y al empezar un video para cargar los instructivos vigentes.
---

# Retroalimentación del usuario

El feedback del usuario es lo más valioso que recibe el sistema: se aplica al video en curso y,
generalizado, a todos los que vengan. Hay dos destinos y los dos son obligatorios.

| Destino | Qué guarda | Para qué |
|---|---|---|
| `videos/<video>/revision/feedback_usuario.md` | El feedback literal, por ronda, y qué se hizo con cada punto | Trazabilidad del video |
| `retroalimentacion/instructivos.md` | La regla general que se desprende | Que las próximas producciones no repitan el problema |

`retroalimentacion/instructivos.md` es propio de cada usuario y no se versiona. Si no existe,
créalo copiando `retroalimentacion/instructivos.plantilla.md`.

## Cuándo se usa

- El usuario opina sobre un guion, un storyboard o un video entregado (aprobaciones con comentarios
  incluidas: «está bien, pero la voz va muy rápido» trae un instructivo).
- El usuario expresa una preferencia estable fuera de un video («siempre quiero…», «no me gusta…»).
- Al empezar cualquier producción: lee `retroalimentacion/instructivos.md` completo antes de
  escribir el guion y tenlo presente en instrucciones, animación y unificación.

## Procedimiento al recibir feedback

1. **Guarda lo literal.** Agrega a `videos/<video>/revision/feedback_usuario.md` una ronda:

   ```markdown
   ## Ronda N — AAAA-MM-DD (sobre: guion | storyboard | video)
   > <mensaje del usuario, textual>

   | # | Punto | Tipo | Qué se hará |
   |---|---|---|---|
   | 1 | El contador va muy rápido | general | Corregir escenas 2 y 3; nuevo instructivo |
   | 2 | Dice «225» y debería decir «224,7» | puntual | Corregir la narración de la escena 3 |
   ```

   Separa el mensaje en puntos; no resumas ni suavices lo que dijo.

2. **Clasifica cada punto.**
   - *Puntual*: solo tiene sentido en este video (un dato, una errata, un cuadro concreto).
   - *General*: revela una preferencia o un criterio que aplicaría a otro video (ritmo, tono,
     tamaño de textos, tipo de gancho, música, largo, estilo de cierre…). Ante la duda, trátalo
     como general: es más barato borrar un instructivo que repetir un error.

3. **Escribe el instructivo** (solo los puntos generales) en la sección que corresponda de
   `retroalimentacion/instructivos.md`, con el formato del archivo:
   - Redáctalo como regla accionable para quien produzca el próximo video, no como anécdota:
     «Los contadores se quedan quietos hasta que la voz dice la cifra», no «en el video de Venus
     el contador se movía antes».
   - Incluye el porqué si el usuario lo dijo, y siempre la cita literal y el video de origen.
   - Acota el alcance con honestidad: si el comentario era sobre un video en estilo neón, decide
     si aplica a todo (`general`) o solo a ese estilo.
   - Antes de agregar, busca uno existente sobre lo mismo: si lo hay, refuérzalo o ajústalo en vez
     de duplicar. Si el nuevo contradice a uno anterior, reemplaza el anterior y anota la fecha
     del cambio.
   - Quita el marcador «_Sin instructivos todavía._» de la sección al agregar el primero.

4. **Avisa en una línea** qué instructivos se guardaron («Guardé como regla general: …»), para
   que el usuario pueda corregir una mala generalización.

5. **Aplica el feedback al video en curso**: si es sobre el guion o el storyboard, se corrige y
   se vuelve a mostrar; si es sobre el video entregado, se abre un ciclo con la skill `revision`
   (sin agentes revisores, salvo que el usuario los pida explícitamente).

## Al producir

- Los instructivos mandan sobre las skills y los estilos; si uno choca con una regla técnica del
  contrato de escenas, cumple la regla técnica y avisa al usuario del choque.
- En `guion.md`, deja una línea «Instructivos aplicados: …» con los que influyeron, para que el
  usuario vea que su feedback se está usando.
- El subagente `animador` lee el archivo por su cuenta; al `publico-objetivo` y a los revisores
  no se les pasa (deben mirar sin sesgo).
- No guardes como instructivo lo que el usuario no dijo: las conclusiones de los revisores o las
  tuyas no entran en este archivo.
