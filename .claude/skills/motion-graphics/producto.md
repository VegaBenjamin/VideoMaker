# Videos de producto (lanzamiento o presentación de una app, web o producto)

Un lanzamiento es un **tipo de pedido**, no un estilo: como «hacer un video educativo». Se anima con
la técnica de esta skill (motion graphics) y, si el usuario lo pide, sobre cualquier estilo de
`estilos/`. Lo que define su aspecto es **la marca del producto**, no una plantilla.

## La marca manda: color y tipografía

- Fuente: `.\vm.cmd web <url> <video>` guarda en `fuente_web/marca.json` la paleta de la web y sus
  fuentes (`fuentes_web`: titulares y texto), además de capturas, logo y textos.
- **Paleta**: la de la marca, tal cual (fondo, texto, acento). Va a `instrucciones.json` →
  `estilo.paleta`. No se inventan colores «de tecnología» ni degradados genéricos.
- **Tipografía**: la de la web. Si esa familia está en `assets/fonts/fuentes.css`, se usa. Si no,
  la más parecida de las disponibles (misma clase: geométrica, humanista, grotesca, serif; mismo
  peso y anchura), y se avisa al usuario de cuál es la real por si quiere agregar su archivo a
  `assets/fonts/` (solo con licencia libre y con su visto bueno). Va a `estilo.fuentes`.
- Tamaños que se lean en el celular: titulares de 88–130 px, texto de apoyo ≥ 44 px; jerarquía de
  dos niveles como máximo por plano. El texto respeta el tono de la marca (si la web es sobria, el
  video también).

## Mostrar el producto real

- Mockups con `motor/vm-mockup.js` (`telefono`, `navegador`, `notebook`) inclinados en perspectiva
  (rotationY ±8–18°, rotationX 4–8°), con sombra suave y un reflejo diagonal; para un plano con más
  profundidad, el mismo dispositivo en 3D con `motor/vm-3d.js` (pantalla como textura).
- Cada función se muestra con su **interfaz real en el estado que dice la voz** (se puede modificar el
  HTML/CSS de la página antes de capturar, o calcar sus elementos encima); nunca íconos genéricos.
- Cursor (`VMMockup.cursor`) o toque (`VMMockup.toque`) guían la vista hacia lo que dice la voz.
- Si `vm web` falla (inicio de sesión o bloqueo), capturas que dé el usuario o las del navegador.

## Movimiento

- Entrada de dispositivo: sube 120–200 px y gira de 25° a su inclinación final en 0,7 s `power3.out`.
- Scroll dentro de la pantalla (`VM.tl.to(tel, {scroll: …})`): 1,5–3 s `power2.inOut`, con una pausa
  donde la voz nombra algo.
- Zoom a un detalle: escala del contenedor 1 → 1,6–2,2 en 0,6 s `power2.inOut` hacia el punto que da
  `tel.punto(fx, fy)`, y vuelta.
- Titulares palabra a palabra (`y: 40 → 0`, opacidad, 0,35 s `power3.out`, escalonado 0,06 s).
- Cursor en trayectorias curvas (dos tramos) de 0,6–0,9 s `power2.inOut`; el clic cae en la palabra.
- Cámara en deriva continua (escala 1 → 1,04 por plano).
- Transiciones: corte a ritmo de la voz o empuje (el dispositivo sale por un lado y el siguiente entra
  por el otro, 0,45 s `power3.inOut`). Sin fundidos largos.

## Ritmo y composición

- Cambio visual cada 1–1,5 s; producto o titular grande ya en el cuadro 0; 20–45 s en 5–8 planos.
- Titular arriba (y 300–560, ancho ≤ 700 px); dispositivo centrado en x = 540 (teléfono de 460–560 px
  de ancho entre y 600–1420; navegador o notebook de 900–980 px, centrado en y 860–1000).
- Si el dispositivo invade la franja de subtítulos, se sube o se desactivan los subtítulos quemados.
- Cierre de 2,5–3,5 s: logo, nombre o dominio legible y el llamado que exista en la web.
- Subtítulos discretos con el color de texto de la marca y la palabra activa en su acento.

## Sonido

Música `energica` (110–124 bpm) con intensidad `creciente`, o una pista con licencia de la marca.
Pocos efectos y con intención (barrido en la entrada de cada dispositivo, clic en el clic del cursor,
roce en los titulares, acorde de éxito en el cierre), todos con `prompt` para Stable Audio 3.
