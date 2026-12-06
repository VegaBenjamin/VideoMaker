# Motion de un producto real (app, web o producto del usuario)

Un lanzamiento es un **tipo de pedido**, no un estilo: se anima con el estilo `estilos/motion/` y el kit
`motor/vm-motion.js` (o con otro estilo si el usuario lo pide). Lo que cambia respecto de los componentes de
ejemplo es que la marca, el logo y la interfaz son **los reales**.

## La marca manda

- Fuente: `.\vm.cmd web <url> <video>` deja en `fuente_web/` capturas, `logo.png`/`icono.png`, textos y
  `marca.json` (paleta y fuentes de la web).
- **Paleta**: la de la marca reducida a 3–5 tonos con `VMMotion.tokens({fondo, tinta, acento, acento2})`
  (neutro de la web + su texto + 1–2 colores de marca). Va también a `instrucciones.json` → `estilo.paleta`.
  No se inventan colores «de tecnología».
- **Tipografía**: la de la web si está en `assets/fonts/fuentes.css`; si no, la más parecida disponible (misma
  clase y peso) en `tokens({fuente})`, y se avisa al usuario de cuál es la real.
- **Logo tal como es, con su fondo real** (el ícono oficial): en el cierre se usa el archivo, no un dibujo ni una
  versión sobre un fondo que la marca no usa.
- **Fondo**: si un instructivo pide fondo limpio sin manchas de gradiente, `fondo({tipo: "luz"})` o `"formas"`
  con la paleta de la marca (siguen vivos: deriva, luz, paralaje, cambio de tono por acto).

## El producto en macro

- Cada función se muestra con su **interfaz real en el estado que dice la voz** (se modifica el HTML de la página
  antes de capturar, o se calcan sus elementos encima de la captura); nunca íconos genéricos ni aparatos de relleno.
- Nunca la captura entera pequeña: el teléfono o la tarjeta ocupan 55–80 % del ancho y la cámara hace macro
  2,2–3,2x al botón, cifra o fila que se nombra (`E.camara({a, fx, fy, zoom})`), con pausa y retroceso.
- Dispositivo: `VMMockup.dispositivo({..., padre: E.mundo})` dentro del mundo, entrada inclinada desde abajo
  (`pista` con `rx` 20–26° → 0, `expo.out` 0,7 s); toque o cursor en el instante de la palabra. Ejemplo:
  `estilos/motion/componentes/captura.html`.
- Cuando la interfaz real es ilegible a tamaño de celular, se rehace simplificada y grande con `VMMotion.ui`
  (tarjeta, interruptor, campo, gráfico, notificación) con los textos y colores reales.

## Voz y texto

Si hay voz, el titular de la escena dice la frase clave (no la frase entera) y los subtítulos quemados se apagan
(`"subtitulos": {"activo": false}`); el `.srt` queda para los subtítulos de la plataforma.

## Primera aparición y cierre

- La primera aparición del producto dura ≥ 2 s en un mismo plano y se llega a ella con un empuje continuo.
- Cierre de 2,7–3,5 s: logo real, una línea y el dominio en monoespaciada tenue; un solo movimiento lento.
