---
name: estilo-motion
description: Dirección de arte para motion graphics, tipografía cinética y lanzamientos de producto en 9:16 o 16:9. Enlaza planos con un motivo reconocible y muestra la consecuencia real de cada gesto.
tipo: base
alias: [motion, motion-graphics, motion-design, lanzamiento, producto, launch, motion-ui]
---

# Estilo Motion

## Objetivo visual

Que se entienda el cambio con el sonido apagado. La mirada sigue un elemento reconocible a través
de escalas y funciones distintas. Al final se recuerda una imagen que pertenece a esa idea o marca.

## Lo que lo define

- **Composición por acción.** Prueba las siluetas del inicio, gesto y resultado a 180 px de ancho. Alterna contexto, detalle y consecuencia. Si tres momentos seguidos muestran el mismo rectángulo bajo un titular, entra en el control, elimina lo redundante y da espacio al cambio.
- **Un motivo propio.** Una letra, un tirador, una foto o una fila puede ordenar el espacio y luego cambiar de función. Haz que el cambio nazca de su posición, forma o color. Mantén el estado real de la interfaz. Elige materiales, ilustración, fotografía o volumen solo si sirven a la idea.
- **Recomposición.** En 9:16 texto esencial centrado en x=540, ancho ≤700 y dentro de y=290–1440. El contexto puede salir por los bordes. Un índice horizontal se puede apilar sobre la prueba. En 16:9 (1920×1080) aprovecha el ancho para causa y efecto en paralelo, o una sola frase amplia. Reserva espacio para leer. El kit adapta el lienzo, las coordenadas del contenido las diseñas tú.
- **Escala.** Como punto de partida, deja que la pieza principal abarque el 55–80 % del ancho. Acércate hasta distinguir el estado, conservando una pista de dónde estás. Retira el titular si tapa o repite algo que ya se ve. Mide el texto cargado y deja la última línea legible unos 2 s.
- **Tiempo.** Alterna ráfagas de 1–1,6 s con demostraciones de 2–3,5 s según la lectura. Usa un gesto amplio cuando cambie la idea y quietud donde ayude a entenderla. El cierre puede respirar sin deriva. La primera vista del producto debe permitir reconocerlo antes de entrar al detalle.
- **Profundidad.** En una superficie plana importa la nitidez. Si la inclinas, separa capas de verdad, con sombra de contacto y foco. En un fondo limpio trabaja con ritmo de masas, oclusión, recortes y cambios de campo de color. Respeta la restricción local de fondos sin manchas para lanzamientos.
- **Tipo y color.** Marca real primero. Como alternativa, Inter 760–800 con tracking −0,04 em para el titular y 500–600 para el apoyo. Figtree da un tono más redondo. Usa Geist Mono para tiempos o valores. Dos niveles claros, una tinta, un neutro y uno o dos acentos. Conserva los colores funcionales del producto. Si el sistema de texto narra, apaga los subtítulos quemados, salvo pedido explícito. Con voz más extensa, reserva un espacio propio sin duplicar el titular.
- **Prueba de producto.** Representa la acción sobre la interfaz real o una reconstrucción fiel con estados verificados. Marca las vistas faltantes como tales. Conserva logo, texto y destino reales. Una pieza sin producto puede cerrar resolviendo el motivo de la apertura.

```json
{"subtitulos":{"activo":false,"fuente":"Inter","tamano":72,"posicion_y":1330,"max_palabras":4}}
```

## Libertades

Elige escala, técnica y densidad según el mensaje. Una pantalla llena puede expresar abundancia. El espacio vacío permite aislar un gesto. Cada producto necesita su propia solución.

## Evitar

- El mismo titular sobre una pantalla completa en miniatura durante varias frases.
- Una escena que se vacía al salir y la siguiente que tarda en llenarse. Barridos sin un destino claro o efectos nuevos en cada corte.
- Rejillas, contadores de escena, etiquetas o barras de progreso ajenas a la historia. Bucles o temblores de relleno.
- Texto pequeño, contraste débil, degradados multicolor en palabras clave o subtítulos encima del titular.
- Un cursor que se teletransporta, un anillo de clic sin respuesta real, un estado que se pierde entre planos.
- Beneficios sin prueba, capturas o cifras inventadas y funciones presentadas como un catálogo de tarjetas.

## Ejemplos

Como ejemplo opcional de continuidad consulta **`componentes/ritmo.html`** y `ejemplos/ritmo.jpg`. Para verlo horizontal usa
`.\vm.cmd fotograma estilos/motion/componentes/ritmo.html --formato 16:9 --t 2.7`.
En esta prueba de 10 s de una marca ficticia, una pausa se convierte en selección, el corte cierra la onda y cinco barras forman el símbolo.
Al adaptar los ejemplos usa el id real, carga `../tiempos.js` antes del runtime y recalibra los tiempos.
Los demás componentes demuestran técnicas aisladas. Evita reproducir sus defectos conocidos.

| Imagen | Componente | Qué demuestra | Defectos conocidos |
|---|---|---|---|
| `ejemplos/apertura.jpg` | `componentes/apertura.html` | titular con máscara; el punto se vuelve esfera; latigazo con la esfera como portador; la marca sale de detrás | el lema queda pequeño frente al héroe |
| `ejemplos/macro_interfaz.jpg` | `componentes/macro_interfaz.html` | macro al interruptor que se enciende, pausa y retroceso; tarjeta que trabaja (barras, chequeos, cursor); notificación | la notificación roza la salida del titular |
| `ejemplos/cifras_lista.jpg` | `componentes/cifras_lista.html` | tambor a 0,4 s por ítem; corte de acto con fondo de acento; cifra en odómetro y línea que crece | el primer acto deja aire bajo la lista |
| `ejemplos/costura_a.jpg` | `componentes/costura_a.html` | rodillo de hora; empuje a la tarjeta; latigazo de salida | ninguno visible |
| `ejemplos/costura_b.jpg` | `componentes/costura_b.html` | entrada espejada del latigazo; fila que entra y empuja; portador que cubre el cuadro | ninguno visible |
| `ejemplos/cierre.jpg` | `componentes/cierre.html` | el portador se abre; símbolo, marca desde detrás, lema, dominio; respiro de 2,8 s | sobrio a propósito: casi sin movimiento |
| `ejemplos/planos_camara.jpg` | `componentes/planos_camara.html` | picado que frena en colchón; órbita con el contenido en pausa; despiece de tres capas con `z` y sombra por altura; empuje con golpe cromático; profundidad de campo | el título queda tapado durante el despiece y cortado arriba en el empuje final |
| `ejemplos/captura.jpg` | `componentes/captura.html` | teléfono que entra inclinado; macro 2,4x al botón; toque; retroceso (marcador o captura real con `?captura=`) | el marcador es una interfaz genérica |

## Herramientas

`motor/vm-motion.js` (API en `motor/API.md` §9) trae el sistema de diseño, el mundo con cámara, las costuras, el
texto, las cifras, las piezas de interfaz y los fondos con estos valores: combínalos con piezas propias del proyecto.
`motor/vm-mockup.js` para dispositivos con capturas reales; `motor/vm-3d.js` solo si hay un objeto físico.
Principios de movimiento de todo estilo: skill `motion-graphics`; producto real: su `producto.md`. Reglas comunes de tipografía, color, sombras y composición: `.claude/skills/principios-animacion/diseno-visual.md`; para probar tipografías, `assets/fonts/explorador.html`.
