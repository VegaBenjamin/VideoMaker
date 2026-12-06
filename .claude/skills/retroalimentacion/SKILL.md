---
name: retroalimentacion
description: Convierte lo que el usuario comenta sobre un video en una mejora del sistema para los videos siguientes - corrige la skill o el estilo que falló, o guarda un instructivo breve en el archivo de su ámbito. No lleva historial de feedback por video. Úsala cuando un comentario del usuario revele un criterio que aplicaría a otros videos, o cuando exprese una preferencia estable.
---

# Retroalimentación: el feedback mejora el sistema

El feedback tiene dos efectos distintos y no se mezclan:

1. **En el video en curso**: se aplica (skill `cambios`). No se registra en ninguna parte: el guion y
   las escenas ya quedan como él pidió.
2. **En el sistema**: si el comentario revela un criterio que valdría para otro video, se corrige
   *la causa* para que el próximo salga bien a la primera.

No existen `feedback_usuario.md`, informes de ronda ni secciones de feedback en el guion.

## ¿Deja una lección general?

- **No** (un dato, una errata, «ese color no», un gusto de este video): se aplica y nada más.
- **Sí** si, sin esa indicación, el próximo video del mismo tipo repetiría el problema: «la
  iluminación no da miedo», «va muy lento», «el cierre es fome», «los personajes parecen maniquí».

Ante la duda, no guardes: una regla que sobra pesa en todos los videos siguientes.

## Dónde se guarda (elige uno, el más específico)

| La lección es sobre… | Se corrige en… |
|---|---|
| Cómo debe verse o moverse un **estilo** | `estilos/<estilo>/SKILL.md` (su lineamiento) y, si hace falta, su ejemplo |
| Un **tema** (terror, publicidad de producto, astronomía…) | `retroalimentacion/instructivos/<tema>.md` |
| El **guion** (gancho, cierre, tono, largo) | `retroalimentacion/instructivos/guion.md` |
| Lo **visual** en general (luz, personajes, composición, texto en pantalla, ritmo) | `retroalimentacion/instructivos/visual.md` |
| **Voz, música, efectos, subtítulos** | `retroalimentacion/instructivos/sonido-voz.md` |
| El **proceso** (qué se pregunta, qué se entrega, cuánto se revisa) | `retroalimentacion/instructivos/general.md` |
| Un **fallo del entorno** (una herramienta que hace mal algo, una skill que induce al error) | La skill, el agente o el script: se arregla la causa |

Los instructivos son del usuario (no se versionan); las skills y los estilos base sí. Lo que sea
gusto personal va a instructivos; lo que sea un defecto objetivo del sistema va a la skill.

## Cómo se escribe un instructivo

Una regla accionable de una a tres líneas, para quien produzca el próximo video. Sin cita literal,
sin anécdota del video, sin historial:

```
- **En terror, la luminancia media de cada escena queda en 35–50**: oscuro y sombrío, con las
  siluetas recortadas por contraluz y nada importante en negro puro. (2026-12-05)
```

- Antes de agregar, busca una regla sobre lo mismo en ese archivo: **reemplázala o ajústala**, no
  apiles refuerzos. Si la nueva contradice a la anterior, la anterior se borra.
- Cada archivo se mantiene corto (orientativo: ≤ 40 líneas). Si crece, se fusionan reglas.
- Una regla que una skill o un estilo ya cumple se borra de instructivos.

Avisa al usuario en una línea qué quedó guardado y dónde, para que pueda corregir una mala
generalización.

## Quién lee qué

Nadie lee todos los instructivos. Cada rol lee `general.md` más lo suyo:

| Rol | Lee |
|---|---|
| Guion | `guion.md` + el del tema |
| Plan | `visual.md`, `sonido-voz.md` + el del tema |
| Animador | `visual.md` + el del tema (el estilo ya trae lo suyo) |
| Retocador | Nada, salvo que el encargo lo indique |

Un instructivo manda sobre una skill o un estilo; si choca con una regla técnica del contrato de
escenas, se cumple el contrato y se avisa.
