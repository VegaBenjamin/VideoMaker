---
name: revision
description: Revisión de un video terminado con los tres agentes revisores independientes (zonas seguras, sincronía, ritmo y gancho). Se usa únicamente cuando el usuario la pide de forma explícita («revísalo con los agentes», «lanza los revisores»); pedir cambios o mejoras no basta y no se ofrece por iniciativa propia. Prepara el material, lanza los tres en paralelo, decide qué hallazgos se aceptan, aplica los aceptados con la skill cambios y entrega un informe breve.
---

# Revisión con agentes (solo a pedido explícito)

Los cambios que pide el usuario se aplican con la skill `cambios`, sin revisores. Esta skill existe
solo para cuando él dice expresamente que quiere la revisión con agentes. Formatos y comandos:
`docs/contratos.md` §2 y §6.

| Revisor (subagente) | Modelo | Qué revisa |
|---|---|---|
| `revisor-zonas-seguras` | Haiku | Textos y elementos importantes tapados por la interfaz de las apps o cortados en los bordes |
| `revisor-sincronia` | Haiku | En instantes al azar, que lo dicho (audio y subtítulos) coincida con lo que se ve |
| `revisor-ritmo-gancho` | Sonnet | Primeros 3 s, frecuencia de cambio visual y cierre |

## Procedimiento

1. `.\vm.cmd material-revision <video>`: genera `revision/README.md` y el material de cada revisor. Si
   falta algo, repite el comando antes de lanzar nada.
2. Lanza los tres revisores **en paralelo** (una sola llamada) con un mensaje corto: carpeta del video
   y «lee tu material según `revision/README.md`». Son independientes: no les pases hallazgos de otro,
   el pedido del usuario ni tus sospechas. Espera los tres informes antes de seguir.
3. Guarda cada informe como `revision/informe_<revisor>.md` (`zonas-seguras`, `sincronia`,
   `ritmo-gancho`). Cada uno debe ser una tabla `# | Escena | Segundo | Gravedad | Evidencia | Arreglo`
   y un veredicto de una línea (o «Sin hallazgos»); si no cumple el formato o un hallazgo no trae
   evidencia, devuélvelo al revisor.
4. **Decide qué aceptas**, comprobando tú la evidencia (`.\vm.cmd hoja <video> N --t …` en ese
   instante, fotogramas de `revision/fotogramas/`, `tiempos.json`):
   - ¿La evidencia se reproduce? Si no, se descarta.
   - ¿Afecta la retención o la legibilidad? Un texto tapado, una palabra clave 1 s tarde, 3 s sin
     cambio visual en el gancho: sí. Un gusto de color o de tipografía: no.
   - ¿Cuesta poco frente al beneficio? `crítica` y `alta` siempre; `media` si es barato; `baja` solo si
     es trivial. Si dos revisores se contradicen, vuelve a mirar el material.
5. **Aplica lo aceptado con la skill `cambios`** (una lista de trabajo; cada punto sigue la ruta
   mínima, `retocador` para lo visual). Después `.\vm.cmd produccion <video> --desde render`.
6. **Informe breve** en `revision/informe_revision.md` y en el aviso al usuario: por revisor, cuántos
   hallazgos hubo; qué se corrigió; qué se descartó y por qué (una línea cada uno); qué queda
   pendiente. Sin repetir las tablas completas, que ya están en los informes de cada revisor.

No se abren ciclos automáticos: tras aplicar y entregar, se espera. Una segunda revisión solo ocurre
si el usuario la pide de nuevo. Los costos de lo hecho se pueden marcar en la etapa `revision`
(`.\vm.cmd costos marcar <video> revision inicio|fin`).
