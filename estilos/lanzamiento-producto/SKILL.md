---
name: estilo-lanzamiento-producto
description: Estilo base para videos de lanzamiento y presentación de apps, webs y productos digitales. Muestra el producto real (capturas de su web en mockups de teléfono, navegador o notebook con motor/vm-mockup.js), con la paleta y la tipografía de la marca, titulares cinéticos cortos, cursor o toque que guía la vista, zoom a detalles y cierre con logo y llamado a la acción. Úsalo cuando el usuario pide un video de su app, web, SaaS o producto, o entrega la URL del producto.
tipo: base
alias: [lanzamiento, launch, presentacion-app, presentacion-web, producto, saas, promo-app, demo-producto]
---

# Estilo Lanzamiento de producto

El protagonista es el producto real, tal como se ve en su web: nada de interfaces inventadas cuando hay
capturas. La fuente es `.\vm.cmd web <url> <video>`, que deja en `videos/<video>/fuente_web/` las capturas
(escritorio y móvil, hero y página completa, una por sección), el logo, la paleta, las fuentes de la web y
los textos (`textos.md`, `marca.json`). Este estilo pone la dirección; la marca pone el color.

## Paleta de colores

La de la marca, de `fuente_web/marca.json` → `paleta`: el color de fondo dominante de la web como fondo
del video (o su versión más oscura si la web es clara y el video necesita contraste), el color de los
botones como acento único, y blanco o casi negro para el texto según el fondo. Sin marca, este juego:

- Fondo `#0b0c10`, fondo elevado `#16181f`, halo `#1f2330`.
- Texto `#f5f6f8`, texto secundario `#9aa0ad`.
- Acento `#5b8cff` (llamados, cursor activo, subrayados), acento 2 `#38e0b0` (confirmaciones).

Un solo acento por escena. Fondo limpio de color sólido de la paleta de marca, sin degradados ni manchas.

## Tipografía

- Fuente titulares: `Figtree` 800 (o `Outfit` 800 si la marca es más geométrica).
- Fuente texto: `Figtree` 500.
- Si `fuentes_web` de la marca nombra una fuente que está en `assets/fonts/fuentes.css`, úsala; si no,
  la más parecida de las disponibles (sans geométrica → Outfit; humanista → Figtree).

Titulares de 3 a 6 palabras, 96–130 px, interlineado 1,02, tracking −1 %. Nada de párrafos en pantalla:
una idea por plano.

## Técnica gráfica

Motion graphics limpios en DOM y CSS 3D: mockups con `motor/vm-mockup.js` (`telefono`, `navegador`,
`notebook`) inclinados en perspectiva (rotationY ±8–18°, rotationX 4–8°), sombras suaves y un reflejo
diagonal; recortes de secciones de la web como tarjetas con radio de 24–32 px; cursor (`VMMockup.cursor`)
o toque (`VMMockup.toque`) que guía la vista hacia lo que dice la voz. Para un plano de producto con más
profundidad, el mismo teléfono puede ir en 3D con `motor/vm-3d.js` (pantalla como textura).

El movimiento se hace con la skill `motion-graphics` (resortes de `motor/vm-resorte.js` donde hay peso físico). Cada función se
muestra con su interfaz real en el estado que dice la voz (puedes modificar el HTML/CSS de la página antes
de capturar, o calcar sus elementos encima), nunca con íconos genéricos. Si `vm web` falla (inicio de
sesión o bloqueo), usa capturas que dé el usuario o las del navegador.

## Vocabulario de movimiento

- Entrada de dispositivo: sube 120–200 px y gira de 25° a su inclinación final en 0,7 s `power3.out`.
- Scroll dentro de la pantalla (`VM.tl.to(tel, {scroll: …})`): 1,5–3 s `power2.inOut`, con una pausa
  donde la voz nombra algo.
- Zoom a un detalle: escala del contenedor 1 → 1,6–2,2 en 0,6 s `power2.inOut` hacia el punto que da
  `tel.punto(fx, fy)`, y vuelta.
- Titulares: palabra a palabra con `y: 40 → 0` y opacidad en 0,35 s `power3.out`, escalonado 0,06 s.
- Cursor: trayectorias curvas (dos tramos) en 0,6–0,9 s `power2.inOut`; `clic` justo en la palabra.
- Deriva continua de la cámara (escala 1 → 1,04 en todo el plano) para que nada quede quieto.

## Transiciones

Corte a ritmo de la voz, o empuje: el dispositivo sale por un lado mientras el siguiente entra por el
otro (0,45 s `power3.inOut`). Un único destello de acento en el corte hacia el cierre. Sin fundidos largos.

## Ritmo

Cambio visual cada 1–1,5 s. Gancho visual en el cuadro 0 (producto ya en pantalla o titular grande).
Videos de 20–45 s: 5–8 planos. El cierre (logo + llamado) dura 2,5–3,5 s, con el dominio legible.

## Composición en formato vertical

- Titular arriba, centrado en x = 540, bloque de 700 px (x 190–890), y 300–560.
- Dispositivo centrado en x = 540: teléfono de 460–560 px de ancho entre y 600–1420; navegador o notebook
  de 900–980 px de ancho, centrado en y 860–1000 (puede rebasar los bordes laterales si se inclina).
- Franja de subtítulos libre: y 1190–1410 (`posicion_y` 1300); si el dispositivo baja hasta ahí, súbelo o
  desactiva los subtítulos quemados y deja el texto como titular.
- Cierre: logo centrado en y ≈ 820, nombre o dominio debajo, botón del llamado en y ≈ 1150.

## Estilo de subtítulos

Discretos, del color de texto de la marca con la palabra activa en el acento; sin cajas ni recuadros
alrededor de palabras.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Figtree",
    "tamano": 64,
    "color": "#F5F6F8",
    "color_resaltado": "#5B8CFF",
    "contorno": "#0B0C10",
    "grosor_contorno": 4,
    "posicion_y": 1300,
    "mayusculas": false,
    "max_palabras": 4
  }
}
```

## Uso del sonido

Música `energica` (110–124 bpm) con intensidad `creciente`, o una pista con licencia de la marca en
`assets/musica/`. Efectos con intención y pocos, todos generados con Stable Audio 3 (`prompt` en cada sfx): un barrido
en la entrada de cada dispositivo, un clic en el clic del cursor, un roce rápido en los titulares, un
impacto suave o un acorde de éxito en el cierre (p. ej. «soft modern UI click, clean, close-up, no music»).

## Qué hacer y qué evitar

Hacer:
- Mostrar el producto real en los primeros 2 segundos.
- Una promesa por plano, dicha por la voz y resumida en el titular.
- Guiar la vista con cursor, toque o zoom al elemento del que se habla.
- Cerrar con logo, dominio y un llamado concreto («Pruébalo gratis en …»).

Evitar:
- Capturas con avisos de cookies, ventanas emergentes o datos personales (revisa `fuente_web/`).
- Más de un acento de color, texto largo en pantalla, o leer la web literalmente.
- Inventar funciones, precios o cifras que no estén en `textos.md` o en lo que dio el usuario.
- Interfaces dibujadas cuando hay capturas reales.

## Componentes de escena

- `componentes/producto.html`: teléfono que entra inclinado y desplaza su pantalla, titular cinético,
  toque sobre un botón y tarjeta flotante; la interfaz está dibujada con `dibujar` solo para que el
  componente funcione sin capturas. En un video real se reemplaza por `imagen: "../fuente_web/movil_completa.jpg"`.
