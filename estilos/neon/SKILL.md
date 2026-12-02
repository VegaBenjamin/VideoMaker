---
name: estilo-neon
description: Estilo neón para videos verticales; técnica de tubos y letras luminosos con resplandor en capas sobre una pared oscura de ladrillo, que nacen apagados y se encienden con parpadeo y luego zumban. Úsalo para temas nocturnos, urbanos, tecnológicos, de ocio, música, misterio, listas "top" y ganchos de impacto.
tipo: base
alias: [neon-sign, letrero-neon, tubos-neon, cyberpunk, synthwave, luces-neon]
---

# Estilo Neón

Un letrero de neón sobre una pared de ladrillo casi negra: los tubos están apagados y se encienden uno a uno con un parpadeo eléctrico, con núcleo casi blanco, cuerpo de color y un halo que tiñe la pared. Funciona mejor con ganchos de una frase corta, listas de pasos o ranking, datos misteriosos y cierres con llamado a la acción.

## Paleta de colores

Aquí el color ES la técnica: un tubo de neón es luz de color, y cada color lleva su núcleo claro.

Variante A, neón clásico (por defecto):
- Pared: `#07050E` (centro `#1A0F2E`); ladrillos: líneas blancas al 5 %
- Tubo apagado: `#2B2340`
- Magenta: `#FF2E93` (núcleo `#FFD3EA`), protagonista
- Cian: `#19F2FF` (núcleo `#D2FDFF`), script y apoyo
- Violeta: `#9B5CFF` (núcleo `#E7DAFF`), marcos y líneas
- Ámbar: `#FFB020` (núcleo `#FFF0CC`), llamados y datos

Variante B, synthwave: pared `#0B0420`, magenta `#FF3CAC`, azul eléctrico `#2B86FF`, naranja `#FF8A3D`, violeta `#B517FF`.
Variante C, neón verde (hacker/terminal): pared `#04100B`, verde `#39FF88` (núcleo `#DDFFEA`), cian `#19F2FF`, ámbar `#FFD23F`.

Reglas: solo 2–3 colores encendidos por escena; la pared nunca más clara que `#1A0F2E`; el texto de apoyo (no neón) va en `#EEE8FF` con un halo violeta suave; no usar blanco puro como color de tubo (el blanco es solo el núcleo).

## Técnica gráfica

Todo apagado y encendido se hace en dos capas superpuestas:

1. **Texto neón**: dos elementos iguales. El "apagado" (color de tubo apagado de la paleta, sin sombra) siempre visible; el "encendido" con `color` = núcleo claro y `text-shadow: 0 0 4px blanco, 0 0 12px C, 0 0 30px C, 0 0 62px C` (C = color del tubo). Un solo `text-shadow` de hasta 62 px de radio por elemento; máximo 6 textos neón por escena.
2. **Tubos SVG** (marcos, anillos, corazón, rayo, subrayado): función `tubo(d, color, ancho)` crea, para el mismo trazado, (a) una copia apagada en el color de tubo apagado, (b) un halo ancho (`ancho × 3,2`, opacidad 0,55) dentro de un `<g filter>` con `feGaussianBlur stdDeviation=26`, (c) un halo medio (`ancho × 1,7`, 0,9) en un `<g filter>` con `stdDeviation=9`, (d) el cuerpo de color y (e) un núcleo de `ancho × 0,36` en el color claro. Los dos filtros se declaran con `filterUnits="userSpaceOnUse"` y una región que solo cubre el letrero (≈ 900×900), no el lienzo entero. Todo `pathLength="1"` + `stroke-dasharray="1 2"`.
3. **Encendido**: la luz recorre el tubo animando `attr: {"stroke-dashoffset"}` de 1 a 0 (0,3–0,55 s, `power1.in`; **usa `attr`, no el estilo `strokeDashoffset`**) y parpadea con una función pura del tiempo desde el encendido (`brillo(s)`: 0,2 → 1 → 0,25 → 0,9 → 0,45 → 1 a 50/50/40/50/40 ms), aplicada en `VM.onFrame` a la opacidad del elemento. No encadenes `tl.to` de opacidad para el parpadeo: el estado inicial se corrompe.
4. **Zumbido**: en `VM.onFrame`, la opacidad del contenedor encendido varía 0,93–1,0 y la del grupo de luz 0,95–1,0 a 20 Hz con un hash de `floor(t*20)`.
5. **Resplandor sobre la pared**: `div` redondos con `filter: blur(60–70px)` del color del tubo y opacidad 0,3–0,45 que suben en escalón (`steps(3–4)`) al encenderse la parte y respiran (`sine.inOut`, 0,7 s). Máximo 3 auras por escena.
6. **Pared**: `radial-gradient` y un patrón SVG de ladrillos (180×84 px) con líneas blancas al 5 %.

Tubos de 8–14 px de grosor, esquinas redondeadas, trazo continuo sin cortes visibles. Los iconos se reducen a una sola línea de tubo (como si un soplador de vidrio los doblara). Figura y fondo se separan por brillo: lo encendido es lo único claro del plano.

Costos: el blur de las auras y los dos filtros del letrero son los gastos principales; no apliques `drop-shadow` ni `blur` a cada tubo, comparte los grupos. Evita `text-shadow` > 70 px y más de 8 elementos con sombra de texto simultáneos.

## Luz y sombra

- La luz nace en los tubos: no hay fuente externa. Cada tubo encendido es una fuente propia que tiñe la pared y los tubos vecinos con su color.
- Estructura de cada tubo: núcleo casi blanco, cuerpo de color, halo medio (≈ 9 px de desenfoque) y halo ancho (≈ 26 px); a más distancia del tubo, menos opacidad y más desenfoque.
- Resplandor sobre la pared: manchas de 60–70 px de desenfoque, opacidad 0,3–0,45, centradas detrás de cada letrero y del color del tubo.
- Sombras: no existen sombras negras proyectadas; la pared oscura es la sombra. Lo apagado se ve como vidrio gris sin brillo, sin halo.
- Una sola lógica: todo lo que esté encendido ilumina la pared; lo apagado no ilumina nada. Un tubo apagado nunca proyecta resplandor.

## Tipografía

Las letras de tubo son parte de la técnica, por eso estas fuentes quedan fijas:

- Fuente titulares: `Monoton`
- Fuente script: `Neonderthaw`
- Fuente texto: `Audiowide`
- Texto de apoyo (fuera de los tubos): una sans legible elegida por el proyecto.

Tamaños: palabra grande 150–190 px (Monoton, ancha: ≈ 0,9 em por letra; 5 letras a 168 px caben en un marco de 800 px), script 126–150 px (Neonderthaw es fina: solo frases cortas, nunca por debajo de 120 px), etiquetas y pasos en Audiowide 56–80 px con `letter-spacing: 4–6px`, texto de apoyo Poppins 500 de 48 px. Mayúsculas en Monoton y Audiowide; minúsculas en el script. Máximo 5 palabras por pantalla. El texto se trata como un tubo más: apagado, encendido, con halo y parpadeo, nunca como rótulo plano.

## Vocabulario de movimiento

- **Encendido**: recorrido de luz (0,3–0,55 s) + parpadeo (0,23 s) y, a la vez, sube el aura. Lo importante se enciende en `VM.cue` (0,1 s antes).
- **Golpe de tensión** al final de la frase clave: `scale 1 → 1.04` en 0,1 s `power2.out` y vuelta en 0,4 s `power2.inOut` (el tubo "vibra", no rebota).
- **Latido** (corazones, iconos vivos): doble pulso por segundo, `+5 %` en 0,25 s y `+3 %` entre 0,3 y 0,5 s, función pura de `t`, aplicada con `transform` SVG a los tubos y al aura.
- **Pulso de luz** que recorre una línea (columna entre pasos): punto blanco con halo, posición periódica de `t` (ciclo 1,1 s).
- **Titileo** de chispas (cruces de tubo): opacidad `0,55 + 0,45·sin(5t + fase)`.
- **Fallo eléctrico** puntual (máximo 1–2 por escena, nunca en el titular principal): un letrero baja a 0,4 durante 60 ms.
- Se evita desplazar o rotar letreros: los tubos están fijos en la pared; solo cambian su brillo.

## Transiciones

- Entrada de escena: el letrero aparece completo pero apagado más 1 elemento ya parcialmente encendido (opacidad 0,35–0,4) en `t = 0`; se encienden en cascada en 1,5 s.
- Entre ideas: el letrero anterior "se apaga" bajando su brillo a 0,2 en 0,15 s (con un parpadeo) y el nuevo se enciende; la pared queda igual.
- Cambio de escena: apagón total (todo a 0,1 en 0,1 s) y la siguiente escena arranca con la pared con auras tenues y un letrero apagado.
- Corte directo: funciona bien con una pared compartida.

## Ritmo

Escena de 3–5 s con una cascada de 3–4 encendidos separados 0,4–0,7 s (≈ 1 evento cada 0,6 s), un pico a 2/3 de la escena (golpe de tensión o chispa) y vida continua (zumbido, latidos, titileos) hasta el último cuadro. Textos de 1–5 palabras; si hay lista, cada fila se enciende en la palabra que la nombra. Nada se queda en un estado estático > 1,5 s: el zumbido y el aura respirando cuentan como vida, pero cada 1,2 s debe haber un cambio perceptible.

## Composición en formato vertical

Todo centrado en el lienzo (x = 540). Zona segura: x 60–890, y 290–1440; subtítulos en y = 1300 (franja libre 1190–1410).
- Texto neón: centrado en x = 540 y dentro de 700 px de ancho (x 190–890); Monoton ocupa ≈ 0,85 em por letra (5 letras a 144 px caben con holgura en el marco).
- Letrero principal centrado en x = 540, entre y 300 y 1080: icono arriba (centrado, ≈ 150 px de alto), línea script centrada debajo (≈ 120 px), marco de tubo de 688 px (x 196–884) con la palabra grande centrada dentro, cápsula o subrayado centrado bajo el marco.
- Pasos/lista: el grupo «anillo + texto» se centra en 540: anillos (r ≈ 74) separados 240 px; etiqueta Audiowide 70 px; nota Poppins debajo (nota ≤ 18 letras para no pasar de x = 890).
- Cierre: icono grande centrado en x = 540, frase script debajo, cápsula de llamado (440×90, x 320–760) bajo la frase.
- Chispas y auras en pares simétricos respecto de x = 540; el arte puede salir de la zona segura, el texto no.
- Deja el tercio inferior (1180–1440) casi vacío para subtítulos; las auras pueden llegar hasta allí.
- Todo texto neón lleva `data-importante` y queda ≥ 20 px dentro de x 190–890 (el halo no cuenta).

## Estilo de subtítulos

Audiowide en un tono muy claro del color del letrero, con contorno casi negro que sobrevive al resplandor; palabra activa en el color protagonista. El proyecto ajusta fuente y colores a su paleta y tipografía.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Audiowide",
    "tamano": 78,
    "color": "#D2FDFF",
    "color_resaltado": "#FF2E93",
    "contorno": "#07050E",
    "grosor_contorno": 8,
    "posicion_y": 1300,
    "mayusculas": true,
    "max_palabras": 3
  }
}
```

## Uso del sonido

> Todos los efectos se generan con Stable Audio 3 (`prompt` + `duracion` en cada sfx; instructivo del
> usuario). Los nombres de efectos de esta sección describen el tipo de sonido a pedir en el `prompt`,
> no archivos del set procedural, que ya no se usa.

- Música: `misteriosa` a 96–108 bpm (noche, tensión) o `energica` a 118–126 bpm (synthwave, listas rápidas); volumen −20 a −18 dB. Para cierres cálidos, `lofi` a 84–92 bpm.
- Efectos: `glitch` (−12 dB) en el parpadeo de encendido del titular; `click` (−12 dB) cuando se enciende cada tubo; `riser` (−12 dB, 1,5 s) antes de la palabra clave; `impacto` (−9 dB) en el golpe de tensión; `ding` (−10 dB) en el dato o cápsula final; `latido` (−10 dB) con el corazón; `swish` solo si algo cruza la pared (el pulso de luz). Evita `pop`/`burbuja` (suenan a otro mundo).

## Qué hacer y qué evitar

Hacer:
- Mostrar siempre el letrero apagado y encenderlo con recorrido + parpadeo; mantener el zumbido.
- Núcleo claro + cuerpo de color + halo; un resplandor tiñendo la pared del mismo color.
- Pocos colores, pocas palabras, tubos de 8–14 px de grosor y esquinas redondeadas.
- Compartir filtros y grupos entre tubos; limitar auras (≤ 3) y textos neón (≤ 6).
- Parpadeos como función pura de `t` (`brillo(s)`), y trazos con `attr: {"stroke-dashoffset"}`.

Evitar:
- Textos largos en script o fuentes finas bajo 120 px (se pierden con el halo).
- Blur gigantes en cada elemento, `drop-shadow` en cientos de nodos o filtros de pantalla completa.
- Encadenar muchos `tl.to` de opacidad para el parpadeo (usa la función de tiempo).
- Blanco puro en tubos, rojos saturados sobre magenta (pierden contraste), colores fuera de la paleta.
- Reproducir letreros reales, marcas, logotipos o nombres comerciales.

## Componentes de escena

Los componentes muestran la técnica: sus colores, fuentes y textos son de ejemplo. Se copian a `videos/<slug>/escenas/` y se adaptan; las rutas relativas ya sirven allí. Las funciones `tubo`, `encender`, `luz` y `texto` están repetidas en cada archivo; cambia textos, colores y tiempos.

- `componentes/gancho-titulo.html`: letrero con script, palabra grande en marco de tubo, icono y cápsula; encendido en cascada.
- `componentes/desarrollo-pasos.html`: tres anillos numerados unidos por tubos con un pulso de luz que baja; etiqueta y nota por paso (arreglo `PASOS`).
- `componentes/cierre-corazon.html`: icono de doble tubo que late, frase en script, cápsula de llamado y chispas que titilan.
