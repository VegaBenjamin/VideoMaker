---
name: cambios
description: Aplica cambios a un video ya producido (o en producción) por la ruta más corta - solo se regenera lo que cambia. Clasifica el pedido (sonido, texto, narración, detalle visual de una escena, personaje o decorado de todo el video, escena entera), usa la caché de voz y de render, y delega los retoques en el subagente retocador (Sonnet) con una ficha mínima. Úsala siempre que el usuario pida cambiar, corregir o mejorar algo de un video; no relanza la animación completa ni abre ciclos de revisión.
---

# Cambios sobre un video

Regla de oro: **el costo de un cambio es proporcional al cambio.** Pedir que un personaje sea
distinto no puede costar lo que costó el video. Se consigue con tres cosas: tocar solo el archivo
que contiene lo que cambia, dejar que la caché rehaga solo lo afectado y no meter en el contexto de
nadie lo que no cambia.

No hay ciclos, informes ni historial: se aplica, se entrega la nueva versión y, si el pedido deja
una lección general, se guarda con la skill `retroalimentacion`.

## 1. Clasifica el pedido

Un mensaje del usuario puede traer varios puntos; cada uno sigue su ruta y se agrupan los que
comparten ruta.

| Qué cambia | Dónde vive | Ruta | Quién |
|---|---|---|---|
| Música, volumen, un efecto de sonido, estilo de subtítulos ASS | `instrucciones.json` | editar → `produccion <video> --desde efectos` | Orquestador |
| Subtítulos dentro del HTML | módulo compartido o escena | `produccion <video> --desde render` | `retocador` |
| Rótulo animado independiente | HTML existente en `capas/` | `produccion <video> --desde unificar` | `retocador` |
| Texto de la narración | `guion.md` + `instrucciones.json` (escena) | editar ambos → `validar` → `produccion <video>` (voz y render rehacen las escenas cuyos tiempos o dependencias cambien) | Orquestador; `retocador` solo si la escena anclaba algo a palabras que ya no existen |
| Voz (otra voz, velocidad, tono) | `instrucciones.json` → `voz` | editar → `produccion <video>` (cambian los tiempos: se re-renderiza lo que la caché marque) | Orquestador |
| Detalle visual de 1–3 escenas (un objeto, un color, un texto en pantalla, un movimiento, un encuadre) | `escenas/escena_NN.html` | `retocador` con la ficha → `produccion <video> --desde render` | 1 `retocador` (Sonnet) |
| Un personaje, un decorado, la luz o un objeto que sale en muchas escenas | `escenas/mundo/<pieza>.js` | `retocador` sobre ese archivo → `produccion <video> --desde render` | 1 `retocador` (Sonnet; Opus solo si es un rediseño completo del personaje) |
| El look de todo el video (paleta, tipografía, exposición) | `escenas/mundo/base.js`, tokens o variables comunes | igual que el anterior | 1 `retocador` |
| Una escena no sirve y hay que rehacerla | `escenas/escena_NN.html` | `animador` solo para esa escena | 1 `animador` |
| Otra idea, otra estructura, otro guion | — | es un video nuevo: flujo de producción | — |

Si el guion era del usuario (`guion.lock`), un cambio de narración solo se hace porque él lo pidió;
después, `.\vm.cmd guion fijar <video>` de nuevo.

## 2. Ubica lo que cambia sin leer el video

- `.\vm.cmd estado <video>`: dónde está.
- El usuario suele hablar por segundo («en el 54») o por contenido («cuando sale el fantasma»):
  `.\vm.cmd ficha <video> --t 54` o Grep de la palabra en `instrucciones.json` da la escena.
- `.\vm.cmd simular <video> --escena 7` (o `--pieza X`): qué se rehará y cuánto tarda, antes de tocar nada.
- `.\vm.cmd piezas <video>`: qué archivo contiene cada personaje o decorado y qué escenas lo usan.

No abras escenas, hojas ni el mundo «para entender»: eso lo hace el retocador, y solo con lo suyo.

## 3. Delega con un encargo mínimo

Un `retocador` por archivo que cambia (en paralelo si son varios archivos distintos). El encargo
lleva solo:

```
Video: videos/<carpeta>
Archivo: escenas/escena_07.html        (o escenas/mundo/entidad.js)
Cambio: <lo que pidió el usuario, con sus palabras, y lo que debe quedar>
No cambia: <lo que debe seguir igual, si hay riesgo>
```

No le pases el guion, los instructivos completos, otras escenas ni la historia del video. Si el
cambio es de una pieza del mundo y afecta a planos concretos de forma distinta (por ejemplo «en la
escena 20 se le ve la cara»), dilo en el encargo.

## 4. Regenera solo lo necesario

- `.\vm.cmd produccion <video> --desde render`: el render salta las escenas cuya clave de caché no
  cambió; una pieza del mundo solo invalida las escenas que cargan su archivo.
- Solo sonido: `--desde efectos`. Si hay sincronía musical, se actualizan las escenas que dependan de pulsos modificados.
- `unificar` guarda cada entrega completa (escenas, audio, plan y video). «Vuelve a como estaba» es
  `.\vm.cmd version listar <video>` y `version volver <video> N`; no se copian escenas ni carpetas a mano.
- El video conserva el motor con el que se hizo. `.\vm.cmd motor actualizar <video> [--pieza X]` adopta el de hoy y
  vence las escenas que lo usan: solo si el cambio pedido lo necesita.

## 5. Entrega

Usa el resumen técnico de producción. El usuario comprueba la imagen. Entrega qué cambió,
ruta, limitaciones y costo. Marca la edición con `costos marcar <video> cambios inicio|fin`
en las mismas llamadas que abren y cierran el trabajo. Distingue costo acumulado y del cambio.

## Qué no se hace

- Rehacer desde cero un video rechazado sin preguntarse antes qué no se entendió: corrige `se_entiende` y las poses,
  y reutiliza el mundo, la voz y las escenas que sirven.
- Relanzar todos los animadores, releer todas las escenas o regenerar el plan por un detalle.
- Revisar con agentes (solo si el usuario lo pide: skill `revision`).
- Aprovechar el cambio para «mejorar» otras cosas que el usuario no pidió.
- Guardar historiales de feedback o informes de ciclo.
