---
name: estilo-grafico-3d
description: Técnica de gráfico de datos en 3D de estudio - barras sólidas de vidrio esmerilado o metal cepillado que crecen sobre un suelo oscuro reflectante con rejilla tenue, cada una con su cifra que cuenta hacia arriba y su fecha, una línea que une las cimas, un brillo interior en las barras destacadas y una cámara baja que sube y sigue a la barra que crece. Úsalo para cifras reales que crecen o se comparan en el tiempo - informes, crecimiento de usuarios, rankings, antes y después - cuando cada valor debe verse exacto.
tipo: base
alias: [grafico-3d, chart-3d, chart-animation, barras-3d, datos-3d, crecimiento]
---

# Estilo Gráfico 3D

Una película de datos: las barras crecen como objetos sólidos de estudio mientras sus cifras
cuentan, una línea se traza sobre las cimas y la cámara se mueve alrededor para que se lean como
volumen. Cada valor queda exactamente como se entregó. Los colores y la letra los decide cada
proyecto (tema, marca, ánimo); el estilo define cómo se construyen, iluminan y mueven las barras.

Técnica de referencia: `docs/skills-externas/chart-animation/` (regla central: todo valor depende
del reloj del cuadro; mapeo dato → píxel; contadores; ranking) y
`docs/skills-externas/threejs-scene/` (luz, materiales, cámara), con la tabla de traducción de
`docs/skills-externas/README.md`. Se distingue del estilo `infografia-datos` (2D plano): aquí es 3D
de estudio con reflejos.

## Técnica gráfica

- 3D con `motor/vm-3d.js`: barras `V.caja` con radio de bisel (1–2 % del ancho), material
  `V.material("esmerilado")` o `"aluminio"` con `V.texturas.cepillado()`; las 1–2 barras destacadas
  llevan `emissive` interior.
- Suelo `V.suelo({soloSombra: false})` oscuro con reflejo: material de baja rugosidad o una copia
  espejada de las barras con opacidad 0.25 bajo el suelo; rejilla con `V.texturas.rejilla()` a
  opacidad 0.25, apenas visible.
- Datos: un arreglo `DATOS` al inicio del archivo (`[{fecha, valor, etiqueta}]`) del que sale todo.
  Altura = `valor / máximo × altura_max`; nunca valores inventados ni redondeados distinto de lo
  entregado.
- Cifras y fechas en el DOM (`V.rotulo` o elementos anclados con `V.aPantalla`), nunca en WebGL.
- Tratamiento del color (sin valores): fondo y suelo casi negros con un degradado radial muy suave;
  barras en un tono neutro de baja saturación; un único acento saturado reservado para lo destacado
  (brillo interior, línea de cimas, valor final), de modo que solo lo importante tenga color. El
  proyecto elige el acento.
- Máximo 8 barras por escena; sin ejes ni leyendas.

## Luz y sombra

- Luz de estudio con `V.luces("producto")`: clave suave desde arriba-izquierda (elevación ~50°),
  relleno tenue del lado opuesto al 25 % de la clave y un contraluz frío rasante que dibuja el bisel
  de cada barra.
- `V.sombraContacto` bajo cada barra: elipse suave que crece con la altura de la barra; las sombras
  proyectadas caen todas hacia el lado contrario a la clave.
- Los reflejos del suelo siguen la misma lógica: el espejo es una copia fiel, con opacidad 0.25 y
  desvanecido hacia atrás.
- Las barras destacadas emiten luz propia (`emissive`) y su brillo sube la exposición local con
  `bloom` moderado; el resto de la escena no cambia de exposición.

## Tipografía

- Titular arriba: sans geométrica de peso 700, 64–76 px, con subtítulo de rango en una fuente
  monoespaciada de 30 px y un trazo corto de 60 px debajo.
- Cifras sobre cada barra: sans de peso 700, ≥ 40 px (la final 96–120 px), con
  `font-variant-numeric: tabular-nums`; la unidad a 60 % del tamaño («100M»).
- Fechas bajo cada barra: monoespaciada de 26–30 px, en MAYÚSCULAS.
- Fuente de los datos al pie de la zona segura: monoespaciada de 26 px («Fuente: …»). Siempre
  presente.
- El texto va sobre el suelo oscuro, nunca dentro del volumen de las barras.

## Vocabulario de movimiento

- Crecimiento: cada barra escala en y desde 0.001 con `expo.out` 0,7–0,9 s, una tras otra de
  izquierda a derecha (escalonado 0,25–0,45 s o en la palabra de cada fecha).
- Contador: la cifra sube con la misma curva que la barra (valor = interpolación en función de `t`,
  redondeada al formato final), y aterriza en el valor exacto.
- Línea de cimas: se dibuja de punto a punto a medida que cada barra aterriza (`power2.out`).
- Destacado final: la cifra crece 1 → 1.25 con `back.out(1.7)` y un barrido de luz cruza las barras
  (0,8 s, `power2.inOut`).
- Cámara: empieza baja y abierta, sube y rodea despacio (`V.plano` con `curva: "continua"`) y se
  asienta sobre la última barra. Sensación «premium» (tabla 8 de motion-graphics). La cámara sigue a
  lo que ocurre: cada clave de `V.plano` tiene `mira` puesto en la barra que está creciendo (o en el
  centro del conjunto cuando crecen varias) y se desplaza junto con ella, no en una órbita ajena a
  los datos.

## Transiciones

- Entrada: el suelo y el título ya están en el cuadro 0; las barras nacen sobre él.
- Entre escenas de datos: la cámara viaja por el mismo set (match cut por posición).
- Salida: push-in a la cifra final y corte en el golpe.

## Ritmo

- Escenas de 6–10 s para un gráfico completo; 1 barra cada 0,6–1 s.
- La barra de cada fecha crece en la palabra que la nombra si la voz las dice.
- Tras la última barra, ≥ 1,5 s de sostén en la cifra final.

## Composición en formato vertical

- Título en y 300–480. Barras entre y = 700 y 1350, ocupando ~860 px de ancho con perspectiva.
- El conjunto de barras queda centrado en x = 540 en todo el plano, no solo al final: mide con
  `V.aPantalla` los extremos de la primera y la última barra en cada clave de cámara y corrige
  `mira`/`encuadre` hasta que el punto medio sea 540 (± 10 px). Cuando la cámara se acerca a una
  barra, la barra enfocada puede ir al centro, pero el conjunto nunca queda cortado por un borde.
- Cifras sobre las barras dentro de la zona segura (x 190–890 para el texto).
- Fuente en y ≈ 1440 (borde inferior de la zona segura); subtítulos en su franja, sin tapar fechas.

## Estilo de subtítulos

Subtítulos estándar quemados en la unificación, sobrios y de contraste alto. El proyecto ajusta
fuente y colores a su paleta y tipografía.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Outfit",
    "tamano": 64,
    "color": "#FFFFFF",
    "color_resaltado": "#FFFFFF",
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
- Cámara que acompaña a la barra que crece y conjunto centrado en todo el plano.

Evitar:
- Ejes y rejillas recargados, leyendas, más de 8 barras por escena.
- Cifras que se detienen en un valor intermedio o con decimales espurios.
- Datos sin fuente o inventados.
- Movimientos de cámara que no siguen a las barras o que dejan el conjunto descentrado; el 3D se
  nota, pero hay que cuidarlo.

## Componentes de escena

Los componentes muestran la técnica: sus colores, fuentes y textos son de ejemplo. Se copian a
`videos/<slug>/escenas/` y se adaptan; las rutas relativas ya sirven allí.

- `componentes/barras-que-crecen.html`: cinco barras de vidrio que crecen con contador, línea sobre
  las cimas, cámara que sube y rodea, título y fuente. Defecto conocido: el conjunto de barras queda
  mal centrado y la cámara no sigue a las barras que crecen; no copiar su encuadre ni sus claves de
  cámara, aplicar las reglas de «Composición» y «Vocabulario de movimiento».
