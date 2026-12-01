---
name: revision
description: Orquesta un ciclo de mejora de un video ya entregado, que se abre solo cuando el usuario lo vio y pidió cambios. Aplica lo que pidió el usuario, vuelve a entregar y escribe revision/informe_revision.md; los tres revisores independientes (zonas seguras, sincronía, ritmo y gancho) se lanzan únicamente si el usuario pide de forma explícita una revisión con agentes. Úsala cuando el usuario da feedback sobre un video entregado o pide revisarlo o mejorarlo; no se usa por iniciativa propia.
---

# Revisión y mejora del video

Etapa 7. Requisitos: `video_final.mp4` ya entregado al usuario, `escenas/`, `tiempos.json`. Los comandos y formatos están en `docs/contratos.md` §2 y §6.

## Cuándo se abre un ciclo

**Solo después del feedback del usuario.** La primera versión del video se entrega sin revisores (etapa 6, entrega): el usuario la mira y decide. Si la aprueba, el video queda cerrado y esta skill no se usa. Si pide mejoras, se abre un ciclo:

1. **Guarda el feedback** con la skill `retroalimentacion`: literal en `revision/feedback_usuario.md` y, lo generalizable, como instructivo en `retroalimentacion/instructivos.md`.
2. **Corrige lo que pidió el usuario**: todo, sin «evaluarlo»; reenvía al `animador` las escenas afectadas o ajusta instrucciones, audio o unificación. Repite `chequeos` y `zonas` y corrige lo que marquen.
3. **Vuelve a entregar** y espera. No encadenes otro ciclo por tu cuenta: un ciclo por cada feedback del usuario.

**Revisores con agentes: solo a pedido explícito.** Los tres revisores (abajo) se lanzan únicamente cuando el usuario lo pide de forma expresa en ese mensaje («revísalo con los agentes», «lanza los revisores», «haz una revisión completa»). Pedir mejoras, decir que algo no le gusta o pedir «mejóralo» no basta. No los ofrezcas ni los lances por iniciativa propia, ni siquiera ante un feedback amplio; si crees que un revisor encontraría algo, revísalo tú con los chequeos automáticos y unos fotogramas. Cuando el usuario sí los pide, sus hallazgos se suman a lo que él pidió y pasan por tu criterio (secciones siguientes).

## Roles

| Revisor (subagente) | Modelo | Qué revisa |
|---|---|---|
| `revisor-zonas-seguras` | Haiku | Textos y elementos importantes tapados por la interfaz de TikTok, Reels o Shorts, o cortados en los bordes |
| `revisor-sincronia` | Haiku | En instantes elegidos al azar de algunas escenas, que lo dicho (audio y subtítulos) coincida con lo que se ve |
| `revisor-ritmo-gancho` | Sonnet | Primeros 3 s, cambio visual frecuente y cierre |

**Independencia**: ningún revisor ve el informe de otro. Se lanzan **en paralelo** (una sola llamada con los tres subagentes), cada uno lee solo su material en `revision/` y devuelve su informe como mensaje final. El orquestador no les pasa el feedback del usuario, conclusiones previas, hallazgos de ciclos anteriores ni sus propias sospechas: el valor de cada revisor es que mira sin sesgo. Tampoco les expliques cómo "debería" verse; solo indica la carpeta del video y el ciclo. Espera sus tres informes antes de seguir (no termines tu turno con revisores en curso).

## Preparación

```
.\vm.cmd costos marcar <video> revision inicio
.\vm.cmd material-revision <video>   # fotogramas y datos para los tres revisores + README
```

`chequeos` y `zonas` ya se ejecutaron en la unificación (se repiten tras cada corrección). Todo lo que ocurra dentro del ciclo —correcciones, render, unificación— se cuenta en la etapa `revision`: no vuelvas a marcar `animacion` ni `unificacion`.

1. Revisa que `material-revision` haya generado `revision/README.md` (indica qué material usa cada revisor). Si falta material, no lances a los revisores: repite el comando o repórtalo.
2. Lanza los tres revisores en paralelo con un mensaje corto: carpeta del video, número de ciclo y que lean su material según el README.

## Formato obligatorio de cada hallazgo

Cada revisor entrega una tabla y un veredicto de una línea. Si no hay hallazgos lo dice explícitamente ("Sin hallazgos"). Rechaza (devuelve al revisor) informes que no cumplan el formato:

| # | Escena | Segundo | Gravedad | Evidencia | Arreglo sugerido |
|---|---|---|---|---|---|
| 1 | escena_03 | 4,2 | alta | El texto «71 %» queda a y = 1500, bajo la zona segura (1440); ver fotograma `revision/…png` | Subir el bloque a y ≤ 1300 |

- **Escena**: id (`escena_NN`). **Segundo**: del video final, con decimales (o rango).
- **Gravedad**: `crítica` (rompe el video: contenido ilegible, desfase evidente, gancho vacío), `alta` (daña retención o comprensión), `media` (molesta pero no cambia la comprensión), `baja` (pulido).
- **Evidencia**: algo verificable: ruta de fotograma, coordenadas, palabra y segundo del audio, duración de un tramo estático. Sin evidencia no es hallazgo.
- **Arreglo sugerido**: concreto y localizado.

## Criterio del orquestador para aceptar o descartar

Para cada hallazgo, comprueba tú mismo la evidencia (mira el fotograma reducido de `revision/fotogramas/`, abre `tiempos.json`, ejecuta `.\vm.cmd hoja <video> N --t …` en ese instante) y decide con tres preguntas:

1. **¿La evidencia es verificable?** Si no puedes reproducirla, descártalo o pídele al revisor la ubicación exacta.
2. **¿Afecta la retención o la legibilidad?** Un texto cortado en móvil, una palabra clave que aparece 1 s tarde o 3 s sin cambio visual en el gancho, sí. Una preferencia de color o de tipografía, no.
3. **¿Cuánto cuesta el arreglo frente al beneficio?** Reescribir una escena entera por un hallazgo `baja` no compensa; mover un elemento 80 px por un `alta` sí.

Descarta, **explicando por qué**, los gustos sin evidencia, los falsos positivos (p. ej. elemento decorativo que debe salir de la zona segura, texto de la escena anterior mal atribuido, el revisor no vio el movimiento porque solo tenía un cuadro) y los hallazgos contradictorios con el estilo aprobado por el usuario o con el storyboard aprobado. Si dos revisores se contradicen, vuelve a mirar el material en vez de elegir al azar.

Prioridad: `crítica` y `alta` aceptadas siempre; `media` si el arreglo es barato; `baja` solo si es trivial.

## Corrección y nueva entrega

1. Arma una sola lista de trabajo: primero los puntos del usuario (todos), después los hallazgos aceptados de los revisores. Si un hallazgo de un revisor contradice lo que pidió el usuario, gana el usuario y se anota.
2. Corrige. Para animaciones, delega en el subagente `animador` con la lista exacta (escena, segundo, arreglo; indicando cuáles vienen del usuario) y solo esas escenas, y espera su informe; los arreglos de guion, voz, subtítulos o música los haces tú (cambiar una narración obliga a repetir `voz` y a reanimar esa escena).
3. `.\vm.cmd render <video> [--escena N]`, `.\vm.cmd unificar <video>`, `.\vm.cmd chequeos <video>`, `.\vm.cmd zonas <video>`. Mira dos o tres cuadros del resultado para confirmar que lo pedido quedó resuelto.
4. Escribe o actualiza `revision/informe_revision.md`, `.\vm.cmd costos marcar <video> revision fin`, `.\vm.cmd costos calcular <video>`, y entrega de nuevo: qué pidió el usuario y cómo quedó, qué más encontraron los revisores y qué se hizo, costo acumulado. Luego espera.

No hay ciclos automáticos: si después de corregir queda algo sin resolver, se documenta en el informe y se le dice al usuario con una frase clara; el siguiente ciclo solo empieza con un nuevo feedback suyo.

Cada ciclo se guarda con su número en los informes (`revision/informe_<revisor>_c1.md`, `_c2.md`…, para no pisar el ciclo anterior).

## `revision/informe_revision.md`

```markdown
# Informe de revisión — <título>
Ciclos realizados: N · Fecha: AAAA-MM-DD

## Feedback del usuario
| Ronda | Punto | Qué se hizo | Instructivo general guardado |
|---|---|---|---|
| 1 | «El contador va muy rápido» | Cuenta de 1,6 s en escenas 2 y 3 | Sí: los contadores no van más rápido que la voz |

## Chequeos técnicos
<resumen de revision/chequeos.json: qué falló, qué se corrigió>

## Revisor de zonas seguras (Haiku)
### Ciclo 1
<tabla íntegra de hallazgos o "Sin hallazgos"> · Veredicto: …
### Ciclo 2 (si lo hubo)
…

## Revisor de sincronía (Haiku)
…

## Revisor de ritmo y gancho (Sonnet)
…

## Decisiones del orquestador
| Hallazgo (revisor, #, escena, segundo) | Decisión | Motivo | Acción tomada |
|---|---|---|---|
| zonas #1, escena_03, 4,2 s | Corregido | Evidencia verificada; texto fuera de zona | Subido el bloque; render de escena_03 |
| ritmo #2, escena_05, 6–8 s | Descartado | Es un tramo deliberadamente quieto para el dato clave; hay cambio de cámara a 7 s (ver fotograma) | — |

## Pendientes tras el último ciclo
<hallazgos sin resolver y su gravedad, o "Ninguno">
```

El informe debe mostrar el feedback del usuario y **los hallazgos de cada revisor tal cual**, qué se corrigió y qué se descartó con su motivo (así lo exige la entrega).
