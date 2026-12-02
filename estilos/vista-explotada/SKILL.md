---
name: estilo-vista-explotada
description: Estilo de vista explotada de producto en estudio oscuro - un objeto construido en código con materiales realistas (aluminio anodizado, plástico en dos tonos, carcasas translúcidas, placa verde con pistas) se separa capa por capa a lo largo de un eje como una ilustración técnica, cada pieza nombrada con una etiqueta y línea guía en dos columnas, cámara que orbita despacio y piezas que vuelven a encajar con un pequeño asentamiento. Úsalo para lanzamientos de producto, «qué hay dentro», desmontajes y explicaciones de cómo está hecho un objeto o máquina.
tipo: base
alias: [exploded-view, despiece, desmontaje, que-hay-dentro, teardown, producto-3d]
---

# Estilo Vista explotada

Un producto en un set de estudio oscuro, en giro lento, que se abre en capas ordenadas como una
lámina técnica; cada capa se nombra y luego todo encaja de nuevo. Para lanzamientos, anuncios y
«qué hay dentro».

Técnica de referencia: `docs/skills-externas/exploded-view/` (estructura en piezas, cómo se mueve
cada una, etiquetas que nunca tapan el modelo, rayos X y corte) y
`docs/skills-externas/threejs-scene/` (geometría procedural, luz, materiales, cámara), con la tabla
de traducción de `docs/skills-externas/README.md`. `exploded-view/assets/explode.js` es la receta de
referencia para el despiece por etapas: su lógica se reescribe en función de `t`. Encaja con el
estilo `explicador-3d` (misma familia de estudio): este se centra en el despiece.

## Paleta de colores

- Fondo: `#1A1C1F` en el centro → `#070809` en los bordes.
- Producto: aluminio `#B8BCC2`, plástico claro `#E9E6DF`, plástico oscuro `#4A4D52`, translúcido
  `#DDE6EE` (transmisión 0.6), placa `#2E6B4F` con pistas `#C9A54A`.
- Acento único: naranja `#ff563c` (una pieza o tecla de acento, el punto de las etiquetas).
- Texto: blanco `#FFFFFF`; líneas guía blancas al 70 %.

## Tipografía

- Fuente etiquetas: `Figtree`
- Fuente titulares: `Outfit`

- Etiquetas de pieza: Figtree 600, 34–40 px, blanco, una o dos palabras («Teclas», «Placa», «Carcasa»).
- Nombre del producto (opcional): Outfit 700, 80–96 px, al inicio o al cierre.

## Técnica gráfica

- 3D con `motor/vm-3d.js`, producto construido con primitivas (`V.caja`, `V.placa`, `V.cilindro`,
  `V.extruir`, instancias para piezas repetidas) y texturas procedurales (`V.texturas.pcb()`,
  `.cepillado()`).
- Materiales PBR de `V.material`: `aluminio`, `plastico`, `esmerilado`/`vidrio` para lo translúcido,
  `pcb`, `goma`; reflejos de estudio (`entorno`) + `V.luces("producto")` con luz de contorno.
- Sombras suaves y `V.sombraContacto`; profundidad de campo leve (`post.apertura` 0.15–0.3).
- Estructura: un `Group` por capa con su posición de ensamblado y su desplazamiento de despiece a lo
  largo de un eje (normalmente +y); la base se queda.
- Etiquetas con `V.rotulo` en dos columnas (izquierda y derecha alternadas), línea guía y punto,
  nunca encima del modelo.

## Vocabulario de movimiento

- Presentación: producto ensamblado, giro de plato muy lento (`az` 6–10° por segundo).
- Despiece por etapas: de arriba hacia abajo, cada capa sube con `power3.inOut` 0,6–0,8 s,
  escalonado 0,25–0,35 s; las capas superiores viajan más (separación final uniforme y visible).
- Etiquetas: aparecen cuando su capa ya está quieta, escalonado 0,12 s, `expo.out` 0,35 s.
- Reensamblado: todas a la vez con `power3.in` 0,5 s y un asentamiento de 1–2 % al encajar
  (pequeño rebote con resorte rígido). Sensación «premium» y «ágil» al cierre (tabla 8 de motion-graphics).
- Cámara: órbita lenta continua; sube un poco al abrir para ver la pila completa.

## Transiciones

- Entrada: el producto ya está en el cuadro 0, girando.
- Entre escenas: misma pila en otro ángulo (match cut por posición) o acercamiento a una capa.
- Cierre: el producto ensamblado con el nombre o la llamada a la acción.

## Ritmo

- Escena completa de 8–10 s: 1–1,5 s presentación, 4–5 s despiece, 2 s etiquetas, 1,5 s reensamblado.
- Si la voz nombra las piezas, cada capa sube en su palabra (`VM.cue`).

## Composición en formato vertical

- La pila explotada ocupa x 140–940 y y 520–1380, centrada en x = 540; las etiquetas, en dos
  columnas dentro de la zona segura (x 190–890).
- Arriba (y 290–480): nombre opcional. Abajo: franja de subtítulos libre.

## Estilo de subtítulos

Subtítulos estándar quemados en la unificación, blancos y sobrios.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Figtree",
    "tamano": 64,
    "color": "#FFFFFF",
    "color_resaltado": "#ff563c",
    "contorno": "#000000",
    "grosor_contorno": 4,
    "posicion_y": 1420,
    "mayusculas": false,
    "max_palabras": 4
  }
}
```

## Uso del sonido

- Música `energica` minimalista o electrónica limpia, 100–118 bpm.
- Efectos (Stable Audio): capa que se separa → «mechanical part sliding out, smooth, precise,
  short»; etiqueta → «soft UI tick»; reensamblado → «satisfying mechanical click, parts snapping
  together»; giro → «subtle low hum».

## Qué hacer y qué evitar

Hacer:
- Separación uniforme y legible de las capas a lo largo de un solo eje.
- Materiales realistas y luz de contorno que separe el objeto del fondo.
- Etiquetas en columnas, con línea guía, que nunca tapan el modelo.

Evitar:
- Piezas que se separan en direcciones al azar o se solapan.
- Logotipos o marcas reales del producto si no son del usuario.
- Más de 7 etiquetas.

## Componentes de escena

- `componentes/despiece-por-capas.html`: dispositivo de cinco capas que gira, se separa en vertical
  por etapas, muestra etiquetas en dos columnas y vuelve a encajar.
