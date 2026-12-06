---
name: estilo-ilustracion-plana
description: Ilustración plana vectorial de formas geométricas de relleno sólido, sin degradados, con un solo sistema de figuras para toda la escena y movimiento de rebote amable. Úsalo para explicar procesos, ideas, listas de pasos, productos o temas cotidianos con tono cercano.
tipo: base
alias: [flat, flat-design, flat-illustration, vectorial, ilustracion-vectorial, diseno-plano]
---

# Estilo Ilustración plana

## Objetivo visual

Quien ve debe sentir claridad y cercanía: dibujos hechos con pocas formas de color liso, amables y legibles de una mirada, que se arman con un rebote simpático. La imagen que queda es un protagonista simple (un cohete, una casa, un icono) sobre un gran disco de color, con tarjetas y formas pequeñas alrededor, todo de la misma familia. Sirve para explicar ideas, pasos y procesos con tono cotidiano.

## Lo que lo define

- **Un solo sistema de figuras por video:** mismo número de tonos por objeto (base + sombra propia, más un detalle), mismo radio de esquinas, mismo tamaño mínimo de detalle (nada más fino que ~14 px); una figura que rompa el sistema se redibuja.
- **Formas:** 3–6 por objeto (círculos, rectángulos redondeados, triángulos), relleno sólido sin degradados ni texturas; casi sin contorno (si lo hay, un grosor único de 8–14 px con puntas redondeadas, en todas las figuras).
- **Perspectiva frontal plana:** de frente o de perfil, sin isometría ni escorzos, con tamaños relativos coherentes.
- **Luz fija y plana:** una sola fuente arriba a la izquierda; sombra propia de borde nítido en el lado opuesto, sombra proyectada plana con el mismo desplazamiento en todo (abajo-derecha) y sombra de contacto bajo lo que se apoya; lo de atrás más claro y menos contrastado.
- **Color:** por escena un fondo, una tinta y hasta 3 acentos (nunca más de 5 colores), cada acento con su tono de sombra de la misma tonalidad.
- **Movimiento:** rebote amable (`back.out`, `bounce.out`), squash and stretch en lo que cae o salta, deriva suave de fondos y flotación; lo importante se mueve 0,3–0,6 s; algo cambia al menos cada 1 s y nada queda estático más de 1,5 s.
- **Tipografía:** sans redondeada y gruesa para titulares, coherente con las esquinas de las formas; un titular con una palabra destacada y texto breve sobre placa o fondo plano, nunca mezclado con el dibujo.
- **Subtítulos:** letra gruesa redondeada con contorno oscuro y palabra activa con el acento.

```json
{"subtitulos": {"activo": true, "fuente": "Poppins ExtraBold", "tamano": 82, "color": "#FFFFFF", "color_resaltado": "#FFC23C", "contorno": "#1F2041", "grosor_contorno": 8, "posicion_y": 1320, "mayusculas": false, "max_palabras": 3}}
```

## Libertades

Paleta y fuentes, el protagonista y su metáfora, si el video lleva contorno o no (pero igual en todo), composición (disco grande, tarjetas, listas de hasta 3–4 elementos), qué decoran las formas sueltas, transiciones dentro de la escena y música. Las colinas, nubes y confeti pueden salir de la zona segura y ocupar todo el ancho.

## Evitar

- Figuras que no combinan: una con contorno y otra sin él, distinto número de tonos, de detalle o de luz.
- Degradados, sombras difusas, brillos múltiples, texturas y contornos finos (parece pegatina o realismo).
- Personas o personajes detallados; si hace falta una figura, formas básicas sin rasgos de marcas ni personajes existentes.
- Más de 5 colores o más de 6 elementos detallados; texto largo dentro de tarjetas.
- Rebote exagerado en todo a la vez o movimientos lineales y mecánicos en objetos amables.

## Ejemplos

Mira las imágenes antes de animar: son el nivel de acabado que se espera (tema de ciencia cotidiana, sin voz; no se copian).

| Imagen | Componente | Qué demuestra | Defectos conocidos |
|---|---|---|---|
| `ejemplos/gancho.jpg` | `componentes/gancho.html` | Protagonista sobre gran disco, sombra propia a la derecha y proyectada abajo-derecha, salto con anticipación, squash y sombra que se encoge; colinas, nubes y destellos llenan el cuadro | Copas de los árboles de las colinas poco logradas; al saltar el termo roza el titular |
| `ejemplos/desarrollo.jpg` | `componentes/desarrollo.html` | Corte transversal armado de afuera hacia adentro, líquido que sube con ola, partículas que rebotan sin atravesar la pared, etiquetas con línea guía | Diagrama algo pequeño dentro del disco; la ola es el único elemento con degradado de forma, no de color |

## Herramientas

SVG en línea a pantalla completa (colores como variables CSS para repintar con `:root`), GSAP para los rebotes, trazos con `pathLength` y `strokeDashoffset`, y `svgOrigin` (no `transform-origin`) al escalar o girar grupos SVG. Parte del esqueleto de `docs/contratos.md` §5.
