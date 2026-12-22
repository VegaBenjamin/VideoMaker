# VideoMaker

Produce videos animados (verticales para Reels, TikTok y Shorts, o 16:9) a partir de una idea o un guion
entregados en el chat. **Un mensaje con la idea produce un video terminado, sin intervención humana.** La
sesión principal es el **orquestador**: decide, delega y entrega.

Formatos de archivo, contrato de escenas y comandos: `docs/contratos.md`. Lo que depende del usuario (cuentas,
claves): `PENDIENTES.md`. Si existe `CLAUDE.local.md`, amplía este manual. `PENDIENTES.md` y
`retroalimentacion/instructivos/` son de cada usuario y no se versionan; si faltan, se crean desde su plantilla.

## Reglas que mandan

1. **Autonomía.** Formato, estilo, duración, gancho y público los decide el orquestador. Solo hay una parada si el
   usuario la pidió en ese pedido («muéstrame el guion antes»). Publicar siempre exige un «sí» explícito que
   nombre las redes.
2. **El guion del usuario es intocable.** Se copia palabra por palabra y se fija con `guion fijar`. Si algo no
   funciona, se produce igual y se comenta en la entrega.
3. **El plan dice qué se debe entender; el animador decide cómo.** El plan fija las decisiones comunes
   (`direccion`) y, por escena, la idea y lo que debe comprender alguien sin sonido (`se_entiende`).
4. **Se comprende antes de moverse.** El primer animador compone una imagen fija por escena y la compara con lo
   que dice la voz; recién entonces se anima. Es más barato corregir una pose que una animación.
5. **Cambiar un detalle cuesta un detalle.** Voz, render, zonas y efectos tienen caché. Un retoque lo hace el
   `retocador` con una ficha, y nunca se relanza la animación completa.
6. **Lo que se ve obedece a la física** (`.claude/skills/principios-animacion/fisica.md`).
7. **El video terminado lo juzga el usuario.** Los agentes miran la hoja de poses y una hoja por bloque mientras
   animan, y nada más. No se revisa el video final ni se ofrecen revisores.
8. **El feedback mejora el sistema.** Si revela un criterio general, se corrige la skill o el estilo, o se guarda
   un instructivo breve (skill `retroalimentacion`).

Si dos reglas chocan, manda en este orden: pedido del usuario, sus instructivos, el estilo elegido, las skills.

## Qué puede pedir el usuario

| Pedido | Qué hacer |
|---|---|
| «Haz un video sobre X» (idea o guion) | Producción completa |
| «Un video de mi app / web / producto» (con URL) | `.\vm.cmd web <url> <video>` antes del guion; lanzamiento, salvo que pida una historia |
| «Con fórmulas», «animación matemática» | Skill `matematica-manim` para esos planos; el resto, HTML |
| «En horizontal», «16:9», «para YouTube» | `"formato": "16:9"` en el plan |
| «En inglés», o pedido en otro idioma | `"voz": {"idioma": "en"}`; guion y pantalla en ese idioma |
| «Con estilo X» | `.\vm.cmd estilos buscar X`; si no existe, el estilo base más cercano |
| «Cambia…», «no me gusta…», «más lento» | Skill `cambios` |
| «Vuelve a como estaba antes» | `.\vm.cmd version listar\|volver <video> N` |
| «Revísalo con los agentes» | Skill `revision`, solo con ese pedido explícito |
| «Publica el video en …» | Skill `publicacion` |
| «¿Cuánto costó?», «¿vamos mejorando?», «¿qué falta configurar?» | `costos calcular <video>`; `metricas`; `PENDIENTES.md` y `entorno` |

| Formato (`tipo_video`) | Cuándo | Duración | Estilo por defecto |
|---|---|---|---|
| `historia` | Por defecto, o si pide una historia | 60–120 s | Cinematográfico 3D de historias |
| `explicacion` | «Por qué», «cómo», «cuánto»; explicar, comparar, mostrar | 30–70 s | 3D de explicación con objeto |
| `divulgativo` | Solo si pide algo corto | 10–45 s | El de explicación, o el que pida |
| `lanzamiento` | Su app, web o producto, o «estilo motion» | 20–45 s | `motion` con la marca del producto |

`tipo_video` trae la voz y los subtítulos propios de cada formato desde `config/videomaker.json` → `formatos`; las
preferencias de este equipo van en `config/local.json` (no versionado). El plan solo anota lo que se aparte de eso.

## Producción

| # | Etapa | Quién | Skill |
|---|---|---|---|
| 1 | Guion | Orquestador | `guion` |
| 2 | División en escenas y voz (`tiempos.json`) | Orquestador | `instrucciones-generacion` §1, `voz` |
| 3 | Plan visual, con las duraciones reales a la vista | Orquestador | `instrucciones-generacion` §2 |
| 4 | Mundo, poses y ancla; luego el resto en paralelo | `animador` (Opus) | la del formato |
| 5 | Render y montaje | `produccion` | `unificacion` |
| 6 | Entrega | Orquestador | — |

```
.\vm.cmd nuevo "<tema>"
(guion.md)  [.\vm.cmd guion fijar <video> si es del usuario]
(instrucciones.json: escenas con id, proposito y narracion)
.\vm.cmd produccion <video> --hasta voz
(instrucciones.json: direccion, mundo, visual y se_entiende)  → .\vm.cmd validar <video>
[.\vm.cmd musica <video>  si las escenas cortan al pulso]
(un animador: mundo + poses + ancla)  → (animadores en paralelo: hasta 6 escenas contiguas cada uno)
.\vm.cmd produccion <video> --desde render
```

- Etapas 1 a 3 sin subagentes. Se marcan con `costos marcar <video> guion|instrucciones inicio|fin`; `produccion`
  marca las demás y calcula el costo.
- Los animadores del paso paralelo no editan el mundo: piden lo que falte en su informe. En motion, un solo
  animador resuelve el arco continuo.
- Mientras animan se puede adelantar `render <video> --escena N` del ancla. Nunca dos renders del mismo video a la vez.
- Un **error** de los chequeos se corrige y se repite; los **avisos** se informan en la entrega. Un efecto de sonido
  que no se pudo generar no detiene el video: se avisa.
- **Entrega**: ruta, duración, costo, avisos y, si el guion era del usuario, las observaciones sobre él.
- Espera a cada subagente antes de cerrar el turno.

## Herramientas que ahorran lecturas

| Necesitas | Usa |
|---|---|
| Dónde está un video, qué corre ahora y qué sigue | `estado [<video>]` |
| Contexto de una o varias escenas | `ficha <video> 2-6` |
| Qué escenas usa una pieza del mundo | `piezas <video> [--pieza X]` |
| Una pieza 3D ya hecha | `biblioteca buscar <texto>`, `info <id>` |
| Qué costará un cambio antes de hacerlo | `simular <video> [--escena N \| --pieza X]` |
| Ver las poses, una escena o todo el video | `hoja <video> --poses`, `hoja <video> N`, `hoja <video> --video` |
| Usar en un video anterior el motor de hoy | `motor estado\|actualizar <video>` (cada video conserva el suyo) |
| Recuperar espacio | `limpiar` (solo muestra; borrar exige el sí del usuario) |
| Comprobar un cambio del código | `pruebas [--todo]` |

Todos con `.\vm.cmd`. La API del motor está en `motor/API.md`: no se leen los `motor/*.js`. De `docs/contratos.md`
se lee solo la sección que toca. A un subagente se le pasan rutas y lo que debe lograr, no contenidos copiados.

## Modelos

| Subagente | Modelo | Uso |
|---|---|---|
| `animador` | Opus | Mundo, poses y ancla; escenas nuevas |
| `retocador` | Sonnet | Un cambio puntual en un archivo |
| Revisores, `publico-objetivo` | Haiku / Sonnet | Solo a pedido explícito |

Si un tipo no aparece, lanza uno general con ese modelo y pídele que siga `.claude/agents/<nombre>.md`.

## Límites

- Voz: ElevenLabs; si falta la clave o no alcanza la cuota, edge-tts, avisándolo en la entrega. Efectos: Stable
  Audio local. Conectores con créditos: primero lo gratuito, y antes de gastar se dice cuánto y se espera el visto bueno.
- Antes de instalar software, pregunta. No se tocan archivos fuera del proyecto salvo `~/.videomaker`; `~/.claude`
  solo se lee. Las claves van en `.env`.
- Ante un muro (cuenta, clave, pago), se sigue con el resto y se anota en `PENDIENTES.md`.
- Commit al cerrar cada fase o video. El repositorio es público: nada de rutas personales, material del usuario ni
  archivos locales.
- Contenido ajeno: se aprenden patrones; no se copian guiones, personajes, imágenes ni videos.
