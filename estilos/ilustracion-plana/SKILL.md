---
name: estilo-ilustracion-plana
description: Estilo base de ilustración plana vectorial para VideoMaker. Técnica de formas geométricas de relleno sólido sin degradados (círculos, rectángulos redondeados, triángulos), un sistema único de trazo, tonos y redondeos para todas las figuras, sombreado de 2 tonos desde una luz fija, sombras proyectadas planas e iconos simples con movimiento de rebote amable. Úsalo para explicar procesos, ideas, listas de pasos, productos o temas cotidianos con tono cercano.
tipo: base
alias: [flat, flat-design, flat-illustration, vectorial, ilustracion-vectorial, diseno-plano]
---

# Estilo Ilustración plana

Dibujos hechos con formas de relleno sólido, sin degradados, sin texturas y casi sin contornos. Cada objeto se reduce a 3–6 formas y todas las figuras de una escena comparten el mismo sistema de dibujo, de modo que se lean como una sola familia. El tono es amable y claro. Funciona para explicar ideas, pasos, procesos y temas generales con tarjetas, iconos y escenas sencillas (cohete, sol, nubes, colinas). Los colores y las fuentes se eligen en cada proyecto.

## Técnica gráfica

**Sistema único de figuras** (se fija una vez por video y se aplica a todo lo que se dibuje; una figura nueva que rompa alguna regla se redibuja):
- Trazo: ninguno por defecto. Si el video usa contorno, es el mismo grosor en todas las figuras (8–14 px, extremos redondeados) y solo en detalles como un check o una lupa; nunca mezclar figuras con contorno y figuras sin él.
- Tonos: cada objeto tiene el mismo número de tonos de relleno: base y sombra propia (2 tonos), más un detalle claro u oscuro si hace falta. No hay objetos con 1 tono junto a otros con 4.
- Nivel de detalle: 3–6 formas por objeto, mismo tamaño mínimo de detalle (nada más fino que 14 px) y mismo grado de simplificación; una casa no puede tener ventanas con marco mientras el árbol es un círculo.
- Esquinas: un solo radio de redondeo por video para rectángulos (`rx` proporcional a la altura, p. ej. 25 %) y esquinas siempre redondeadas o siempre vivas, no ambas.
- Perspectiva: frontal plana para todo (sin vistas isométricas ni escorzos); los objetos se ven de frente o de perfil, y el tamaño relativo entre figuras es coherente (un cohete mayor que la casa solo si es la metáfora).

**Construcción y herramienta**
- Todo se dibuja con SVG en línea (`<svg width="1080" height="1920" viewBox="0 0 1080 1920">` a pantalla completa para escenas; SVG de 168×168 para iconos de tarjeta). Los colores se referencian con variables (`var(--acento)` en `fill`), de modo que cambiar `:root` repinta todo.
- Construcción de un objeto: forma base + media cara de sombra (recortada con una `path` que cubre solo la mitad del lado opuesto a la luz) + 1–3 detalles (ventana, banda, brillo de arco). Ejemplo: cohete = cuerpo de `path` curva, cono, aletas triangulares, ventana de dos círculos concéntricos, tobera rectangular, llama con dos `path`.
- Tarjetas: `div` con `border-radius: 40px`, fondo claro y sombra proyectada plana (ver Luz y sombra). Icono SVG a la izquierda (círculo de color + glifo de trazo 12–16 px), título y subtítulo a la derecha, insignia numerada en la esquina.
- Fondos: relleno plano + un disco enorme (r 360–440) de un tono distinto detrás del protagonista, más formas decorativas pequeñas (círculos, cuadrados con `rx`, triángulos, cruces de trazo 10 px) repartidas fuera del texto, con el mismo sistema de tonos y esquinas.
- Nubes: rectángulo redondeado (`rx` = mitad de la altura) + 2 círculos encima. Colinas: `path` con curvas `C`/`S` que bajan a `V1960 H0Z` (más abajo del lienzo, para poder moverlas).
- Dibujo de trazos: `pathLength="1"`, `stroke-dasharray="1"` y animar `strokeDashoffset` de 1 a 0 (el check, subrayados, conectores).
- Origen de transformaciones en SVG: usa `svgOrigin: "cx cy"` en GSAP (no el atributo `transform-origin`, que descoloca grupos al escalar o girar).
- Confeti o partículas: elementos SVG creados por script con `VM.aleatorio(semilla)`; su posición se calcula en `VM.onFrame(t)` como función de `t` (`(y0 + v·t) % alto`), nunca acumulando.

**Tratamiento del color (sin valores)**: por escena, un fondo, una tinta y 3 acentos como máximo (nunca más de 5 colores a la vez), cada acento con su tono de sombra de la misma tonalidad pero más oscuro. El protagonista usa 2–3 acentos; los detalles, claro u oscuro de alto contraste. Sin degradados ni texturas de ruido. Texto sobre acento solo si hay contraste ≥ 4,5:1.

## Luz y sombra

- Una sola fuente de luz fija para todo el video: arriba a la izquierda, a unos 45° de altura. Todo lo iluminado lo es desde ahí.
- Sombra propia (sombreado de 2 tonos): la mitad o el tercio de cada figura del lado opuesto a la luz (derecha e inferior) va en el tono oscuro de su mismo color, con borde nítido (sin `blur`). El brillo, si existe, es un arco o rectángulo claro en el lado de la luz (máximo uno por objeto, opacidad 0,5–0,7).
- Sombra proyectada: la misma silueta del objeto en un tono oscuro del fondo, desplazada hacia abajo-derecha (`14px 14px 0`) y sin desenfoque; el desplazamiento es idéntico en todas las figuras de la escena (más corto para objetos pegados al fondo, más largo para los que flotan, siempre en la misma dirección).
- Sombra de contacto para lo que se apoya: elipse plana o rectángulo bajo la base, del tono oscuro del suelo, del ancho del objeto y ~12 % de su alto.
- Profundidad por capas: lo de atrás más claro y menos contrastado (colinas lejanas, nubes); lo de adelante con el contraste completo. Nada de iluminación radial ni brillos de neón.

## Tipografía

- Familia: sans redondeada y gruesa para titulares (consistente con las esquinas redondeadas de las formas) y sans geométrica de peso medio para texto; una tercera, solo para etiquetas técnicas cortas. Se eligen por proyecto entre las de `assets/fonts/fuentes.css`.
- Titulares: peso 400–900 de gran presencia, MAYÚSCULAS en escenas de gancho y cierre (170–240 px), mayúsculas y minúsculas en títulos de tarjeta (80–100 px). Interlineado 0,95–1,0. Una palabra clave se destaca con un acento.
- Texto: peso 600–700, 50–62 px (nunca menos de 48 px), una línea por tarjeta, ≥ 4,5:1 contra su fondo.
- Cifras o números de paso: dentro de un círculo de color de 84 px (≈ 54 px de letra), o 150–220 px si son el dato principal.
- Frases de título ≤ 4 palabras por línea, ≤ 2 líneas. Subrayado ondulado (trazo de 12 px, extremos redondeados) como único adorno de texto.
- El texto vive sobre fondo plano o placa; no se mezcla con detalles del dibujo.

## Vocabulario de movimiento

| Movimiento | Valores |
|---|---|
| Entrada de título | `y 40–70 → 0`, `scale 0.85–0.92 → 1`, 0,5 s, `back.out(2.2)`; segunda línea 0,3 s después |
| Entrada de tarjeta | `x 700 → 0`, `rotation 4 → 0`, 0,55 s, `back.out(1.4)`; 0,16 s entre tarjetas |
| Insignia o ícono protagonista | `scale 0.55–0.8 → 1`, 0,7 s, `elastic.out(1,0.5)` |
| Caída con squash | `y -60 → 0`, `scaleY 1.2 → 1`, `scaleX 0.9 → 1`, 0,55 s, `bounce.out`; la sombra proyectada aparece al aterrizar |
| Despegue o ascenso | `y 420 → 0`, 0,9 s, `back.out(1.3)` |
| Flotar | `y ±14–40` o `rotation ±4–6°`, mitad de `VM.duracion` por sentido, `sine.inOut` con `yoyo` |
| Llama o parpadeo | `scaleY 1.25 / scaleX 0.9`, 0,12 s, `none`, `yoyo` |
| Dibujo de trazo | `strokeDashoffset 1 → 0`, 0,4–0,5 s, `power2.out` |
| Resalte por turnos | tarjeta `scale 1.03`, 0,15 s `power2.out` y vuelta 0,25 s, ciclo de 0,9 s con 0,3 s de desfase entre tarjetas |
| Deriva de fondo | nubes a `x` lineal (`none`) con velocidades distintas (parallax), formas sueltas `sine.inOut` ±40 px |

- Siempre con rebote amable: `back.out` y `bounce.out` para lo que llega; `power2.in` para lo que sale. El resto, lento y suave.
- Squash and stretch en objetos que caen o saltan (volumen casi constante).
- Todo lo importante se mueve 0,3–0,6 s; los fondos, toda la escena.
- Las sombras (propia y proyectada) viajan con su objeto y mantienen la dirección fija.

## Transiciones

- Entrada: el fondo, el disco y el protagonista ya están en `t = 0` (protagonista parcialmente fuera de lugar o escalado a 0,8–0,9); los textos y tarjetas entran en los primeros 0,6 s. Sin fundidos.
- Entre escenas: corte. Para dar continuidad, repite el disco de fondo o la forma grande en la misma posición en la escena siguiente.
- Cambio de elemento dentro de la escena: el viejo sale con `scale 1 → 0`, `power2.in`, 0,2 s; el nuevo entra con `back.out(2)` 0,35 s.
- Barrido opcional de cierre: un rectángulo de acento cruza la pantalla en `x -1200 → 1200`, 0,45 s, `power2.inOut`, en los últimos 0,45 s.

## Ritmo

- Escena de 3–5 s: título en 0–0,5 s, protagonista o tarjetas entre 0,1 y 0,8 s, resalte o acción secundaria cada 0,6–0,9 s, deriva continua el resto.
- Un elemento nuevo por idea dicha: usa `VM.cue("palabra")` para tarjetas, números de paso o el momento del check, con 0,05 s de adelanto.
- Mínimo un cambio perceptible cada 1,0 s (resalte, parpadeo de llama, confeti, rotación de engranaje); nunca más de 1,5 s estático.
- Pausa de 0,4 s antes del elemento final (check, remate) para que respire.
- Listas: 3 elementos por escena; más de 4 se dividen en escenas.

## Composición en formato vertical

- Todo centrado en el lienzo (x = 540): el protagonista, los discos y las tarjetas se centran en 540 y pueden usar todo el ancho; el texto va en cajas `left: 190px; width: 700px; text-align: center` (dentro de la zona segura x 190–890, y 290–1440).
- Esquema A (gancho): título arriba (y 318–680, dos líneas de 176 px), protagonista centrado debajo (y 740–1230) sobre un disco grande (centro y ≈ 990).
- Esquema B (pasos): cabecera (y 306–410), tres tarjetas de 224 px de alto con 32 px de separación (y 440–1176).
- Esquema C (cierre): insignia grande arriba (centro y ≈ 600, r 215), título (y 880–1120), frase de remate (y 1128–1190).
- Los elementos importantes terminan en y ≈ 1190; la franja de subtítulos (`posicion_y` 1320 ± 110) queda libre. Colinas, confeti, nubes y formas decorativas sí pueden invadirla, salir de la zona segura y ocupar todo el ancho.
- Equilibrio: un elemento grande + 2–4 formas pequeñas repartidas; formas decorativas en los márgenes y no encima del texto. Las figuras que se agreguen a una escena heredan el sistema único (trazo, tonos, redondeos, escala) antes de colocarse.
- Marca con `data-importante` títulos, tarjetas e insignias.

## Estilo de subtítulos

Letra gruesa redondeada con contorno oscuro y palabra activa resaltada con el acento del proyecto. El proyecto ajusta fuente y colores a su paleta y tipografía.

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Poppins ExtraBold",
    "tamano": 82,
    "color": "#FFFFFF",
    "color_resaltado": "#FFC23C",
    "contorno": "#1F2041",
    "grosor_contorno": 8,
    "posicion_y": 1320,
    "mayusculas": false,
    "max_palabras": 3
  }
}
```

## Uso del sonido

> Todos los efectos se generan con Stable Audio 3 (`prompt` + `duracion` en cada sfx; instructivo del
> usuario). Los nombres de efectos de esta sección describen el tipo de sonido a pedir en el `prompt`,
> no archivos del set procedural, que ya no se usa.

- Música (`musica.animo`): `calma` a 72–84 bpm para explicaciones y pasos; `energica` a 108–116 bpm para ganchos animados; `lofi` a 76 bpm para temas cotidianos. Volumen -20 dB.
- Entrada de título o protagonista: `swish` (-10 dB) al inicio; `whoosh` (-9 dB) en el despegue o en objetos que cruzan.
- Aparición de tarjeta, número o icono: `pop` (-7 dB) en `palabra:<texto>`, uno por tarjeta.
- Dibujo del check o logro: `exito` (-8 dB) o `ding` (-8 dB) en el instante en que se completa el trazo; `campanilla` (-9 dB) para el remate.
- Caída con rebote: `caida` (-10 dB) al comenzar o `impacto` (-12 dB) al aterrizar; burbujas y nubes: `burbuja` (-12 dB).
- Un efecto por evento y solo en eventos clave; con la voz a -16 LUFS, entre -7 y -12 dB.

## Qué hacer y qué evitar

Hacer:
- Formas simples de relleno sólido, sombreado de 2 tonos y una sombra proyectada plana siempre hacia el mismo lado.
- Mantener el mismo vocabulario geométrico y el mismo sistema (trazo, tonos, detalle, redondeos, perspectiva) en todas las figuras y todas las escenas.
- Fondo con un disco grande; protagonista centrado y legible en una mirada.
- Animar lo que ya está dibujado con rebote amable y mantener algo en movimiento hasta el final.
- Reutilizar la paleta del proyecto con variables CSS para que un cambio en `:root` repinte todo.

Evitar:
- Figuras que no combinan entre sí: una con contorno y otra sin él, distinto número de tonos, distinto nivel de detalle o distinta luz.
- Degradados, sombras difusas, brillos múltiples, texturas y contornos finos (estilo «pegatina» o realista).
- Dibujar personas o personajes detallados; si hace falta una figura, usar formas básicas sin rasgos de marcas ni personajes existentes.
- Más de 5 colores o más de 6 elementos detallados por escena.
- Texto largo dentro de tarjetas (máximo 20 caracteres de subtítulo, 12 de título).
- Movimientos lineales y mecánicos en objetos amables; rebote exagerado en todos a la vez.
- Usar `transform-origin` como atributo en `<g>` de SVG con GSAP (usa `svgOrigin`).
- Encadenar `.to()` en `VM.tl` sin posición: se añaden al final de la línea de tiempo.

## Componentes de escena

Los componentes muestran la técnica; sus colores, fuentes y textos son de ejemplo y el proyecto los reemplaza por los suyos. Se copian a `videos/<slug>/escenas/` y se adaptan; las rutas relativas ya sirven allí.

- `componentes/gancho.html`: título de dos líneas con subrayado ondulado y cohete que despega sobre un disco grande con nubes en parallax. Para abrir un video.
- `componentes/desarrollo.html`: tres tarjetas de pasos con iconos vectoriales (lupa, engranaje, check) que entran en cascada y se resaltan por turnos. Para listas y procesos.
- `componentes/cierre.html`: insignia con check que se dibuja, remate, confeti plano que cae y colinas en capas. Para el cierre o la llamada a la acción.

Defectos conocidos (no copiar): las figuras de los tres componentes no tienen armonía entre sí (distinto detalle, tonos y redondeos) y su iluminación es básica (sombras sin una luz común). Al adaptarlos, aplica el sistema único de «Técnica gráfica» y la luz fija de «Luz y sombra». Los movimientos sí son buenos y se conservan.

Cambia textos en el HTML y colores en `:root`; copia el archivo a `videos/<slug>/escenas/`, descomenta `tiempos.js` y ancla las entradas con `VM.cue()`.
