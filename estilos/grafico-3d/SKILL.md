---
name: estilo-grafico-3d
description: Estilo de gráfico de datos en 3D de estudio - barras sólidas de vidrio esmerilado o metal cepillado que crecen sobre un suelo oscuro reflectante con rejilla tenue, cada una con su cifra que cuenta hacia arriba y su fecha, una línea naranja #ff563c que une las cimas y un brillo interior naranja en las barras destacadas, con cámara baja que sube y rodea las barras. Úsalo para cifras reales que crecen o se comparan en el tiempo - informes, crecimiento de usuarios, rankings, antes y después - cuando cada valor debe verse exacto.
tipo: base
alias: [grafico-3d, chart-3d, chart-animation, barras-3d, datos-3d, crecimiento]
---

# Estilo Gráfico 3D

Una película de datos: las barras crecen como objetos sólidos de estudio mientras sus cifras
cuentan, una línea naranja se traza sobre las cimas y la cámara se mueve alrededor para que se lean
como volumen. Cada valor queda exactamente como se entregó.

Técnica de referencia: `docs/skills-externas/chart-animation/` (regla central: todo valor depende
del reloj del cuadro; mapeo dato → píxel; contadores; ranking) y
`docs/skills-externas/threejs-scene/` (luz, materiales, cámara), con la tabla de traducción de
`docs/skills-externas/README.md`. Se distingue del estilo `infografia-datos` (2D plano, azul noche):
aquí es 3D de estudio con reflejos.

## Paleta de colores

- Fondo: `#08080A` → `#141210` en el centro (degradado radial).
- Suelo: negro `#0C0B0A` reflectante, rejilla tenue `#2A2622` (opacidad 0.25).
- Barras: vidrio esmerilado cálido `#B9AE9E` / metal cepillado `#8C8378`, biseladas.
- Acento: naranja `#ff563c` (brillo interior de las 1–2 barras destacadas, línea de cimas, valor final).
- Texto: blanco `#FFFFFF` (cifras) y crema `#E8E0D2` (fechas, fuente).

## Tipografía

- Fuente titulares: `Outfit`
- Fuente cifras: `Outfit`
- Fuente apoyo: `Space Mono`

- Título arriba: Outfit 700, 64–76 px, blanco, con subtítulo de rango en Space Mono 30 px crema y
  un trazo naranja de 60 px debajo.
- Cifras sobre cada barra: Outfit 700, ≥ 40 px (la final 96–120 px), con `font-variant-numeric:
  tabular-nums`; unidad en tamaño 60 % («100M»).
- Fechas bajo cada barra: Space Mono 26–30 px, crema, MAYÚSCULAS.
- Fuente de los datos al pie de la zona segura: Space Mono 26 px («Fuente: …»). Siempre presente.

## Técnica gráfica

- 3D con `motor/vm-3d.js`: barras `V.caja` con radio (bisel), material `V.material("esmerilado")`
  o `"aluminio"` con `V.texturas.cepillado()`; las destacadas con `emissive` naranja interior.
- Suelo `V.suelo({soloSombra: false, color: 0x0c0b0a})` con reflejo: material de baja rugosidad o
  una copia espejada de las barras con opacidad 0.25 bajo el suelo; rejilla con `V.texturas.rejilla()`.
- Luz de estudio (`V.luces("producto")`) + `V.sombraContacto` por barra; `bloom` moderado para el
  naranja.
- Datos: un arreglo `DATOS` al inicio del archivo (`[{fecha, valor, etiqueta}]`) del que sale todo.
  Altura = `valor / máximo × altura_max`; nunca valores inventados ni redondeados distinto de lo
  entregado.
- Cifras y fechas en el DOM (`V.rotulo` o elementos anclados con `V.aPantalla`), nunca en WebGL.

## Vocabulario de movimiento

- Crecimiento: cada barra escala en y desde 0.001 con `expo.out` 0,7–0,9 s, una tras otra de
  izquierda a derecha (escalonado 0,25–0,45 s o en la palabra de cada fecha).
- Contador: la cifra sube con la misma curva que la barra (valor = interpolación en función de `t`,
  redondeada al formato final), y aterriza en el valor exacto.
- Línea de cimas: se dibuja de punto a punto a medida que cada barra aterriza (`power2.out`).
- Destacado final: la cifra crece 1 → 1.25 con `back.out(1.7)` y un barrido de luz cruza las barras
  (0,8 s, `power2.inOut`).
- Cámara: empieza baja y abierta, sube y rodea despacio (`V.plano` con `curva: "continua"`), y se
  asienta sobre la última barra. Sensación «premium» (tabla 8 de motion-graphics).

## Transiciones

- Entrada: el suelo y el título ya están en el cuadro 0; las barras nacen sobre él.
- Entre escenas de datos: la cámara viaja por el mismo set (match cut por posición).
- Salida: push-in a la cifra final y corte en el golpe.

## Ritmo

- Escenas de 6–10 s para un gráfico completo; 1 barra cada 0,6–1 s.
- La barra de cada fecha crece en la palabra que la nombra si la voz las dice.
- Tras la última barra, ≥ 1,5 s de sostén en la cifra final.

## Composición en formato vertical

- Título en y 300–480. Barras entre y = 700 y 1350, centradas en x = 540, ocupando ~860 px de
  ancho (con perspectiva). Cifras sobre las barras dentro de la zona segura.
- Fuente en y ≈ 1440 (borde inferior de la zona segura); subtítulos en su franja, sin tapar fechas.

## Estilo de subtítulos

Subtítulos estándar quemados en la unificación, blancos y sobrios.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Outfit",
    "tamano": 64,
    "color": "#FFFFFF",
    "color_resaltado": "#ff563c",
    "contorno": "#000000",
    "grosor_contorno": 4,
    "posicion_y": 1260,
    "mayusculas": false,
    "max_palabras": 4
  }
}
```

## Uso del sonido

- Música `energica` o `epica` contenida, 100–120 bpm.
- Efectos (Stable Audio): barra que crece → «rising soft synth swell, short, clean»; cifra que
  aterriza → «subtle digital tick, crisp»; línea que se traza → «light airy sweep»; cifra final →
  «deep cinematic impact, short, low boom».

## Qué hacer y qué evitar

Hacer:
- Valores exactos, en el orden entregado, en un solo arreglo editable.
- Fuente de los datos siempre visible.
- Materiales de estudio con reflejos y sombras de contacto: tienen que leerse como objetos.

Evitar:
- Ejes y rejillas recargados, leyendas, más de 8 barras por escena.
- Cifras que se detienen en un valor intermedio o con decimales espurios.
- Datos sin fuente o inventados.

## Componentes de escena

- `componentes/barras-que-crecen.html`: cinco barras de vidrio que crecen con contador, línea
  naranja sobre las cimas, cámara que sube y rodea, título y fuente.
