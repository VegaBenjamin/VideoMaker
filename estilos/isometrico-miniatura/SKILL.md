---
name: estilo-isometrico-miniatura
description: Mundo isométrico 3D en miniatura que se arma bloque a bloque, claro y lleno de detalle diminuto, donde un único objeto de acento recorre los pasos de un proceso. Sirve para explicar cómo funciona un servicio, una app o un recorrido paso a paso.
tipo: base
alias: [isometrico-3d, isometric-animation, miniatura, diorama-3d, mundo-miniatura, como-funciona]
---

# Estilo Isométrico en miniatura

## Objetivo visual

Un pequeño mundo de maqueta, visto desde arriba en diagonal, que se construye solo: cada paso del proceso ocupa un lugar del mapa y un objeto de color de acento viaja entre ellos. Se siente pulido, pastel y juguetón, con detalle por todas partes. Se distingue del estilo `isometrico` (2D, barras, piezas que encajan): aquí es 3D real.

## Lo que lo define

- **Proyección:** casi ortogonal (fov bajo, cámara lejos, elevación ~30–35°, azimut ~45°).
- **Construcción:** todo con primitivas (cajas de radio pequeño, cilindros, conos); un bloque vacío se ve barato, así que hay detalle diminuto: ventanas, cajas, árboles, farolas, marcas viales.
- **Color:** suelo neutro claro y bloques pastel de baja saturación (3–4 familias); un único acento saturado reservado al objeto que viaja, su trazo punteado y el check final.
- **Luz:** una principal fija arriba-izquierda-adelante con relleno suave; sombras todas hacia atrás-derecha y sombra de contacto bajo todo.
- **Construcción en orden físico:** suelo, cimientos, muros, techo, detalles apoyados, vegetación; nada aparece antes de lo que lo sostiene.
- **Movimiento y cámara:** los bloques suben o encajan con resorte y escalonado; el objeto viaja por un arco punteado; la cámara deriva lento, nunca queda quieta.
- **Ritmo:** algo nuevo cada 1–1,5 s, un paso por frase, y 0,3–0,5 s de asentamiento tras cada llegada.
- **Tipografía:** sans redondeada legible pequeña; a lo más cuatro etiquetas de 1–2 palabras en cápsula clara, planas y junto a su lugar.
- **Subtítulos:** discretos, tinta oscura sobre fondo claro con palabra activa en el acento.

```json
{"subtitulos": {"activo": true, "fuente": "Figtree", "tamano": 66, "color": "#2B2B33", "color_resaltado": "#ff563c", "contorno": "#FFFFFF", "grosor_contorno": 4, "posicion_y": 1420, "mayusculas": false, "max_palabras": 4}}
```

Texto centrado en x = 540 dentro de x 190–890, y 290–1440.

## Libertades

Paleta pastel y acento, qué mundo se construye (barrio, oficina, red), qué pasos y cuántos, vehículos u objetos viajeros, cortes de pared para ver el interior, planos de cámara y duración de cada escena.

## Evitar

- Techos, ventanas o árboles que aparecen antes de lo que los sostiene o que caen del cielo sin apoyo.
- Sombras en direcciones distintas, objetos sin sombra de contacto, luces sin fuente.
- Perspectiva marcada que rompe el aspecto isométrico.
- Más de cuatro etiquetas, o de más de dos palabras.
- Saturación fuera del acento; bloques lisos sin detalle.
- Ondas o destellos, salvo la pulsación de un toque de interfaz.

## Ejemplos

Mira las imágenes antes de animar: son el repertorio de lo que se espera. No se copian; se toma su nivel.

| Imagen | Componente | Qué demuestra | Defectos conocidos |
|---|---|---|---|
| `ejemplos/gancho.jpg` | `componentes/gancho.html` | Barrio de maqueta que crece edificio a edificio y árboles, autos en circulación y paquete de acento que salta de techo en techo dejando trazo punteado, con rótulos en cápsula | Solo calles y autos en t = 0; el tercio inferior queda vacío; edificios con detalle modesto (ventanas, toldo) |
| `ejemplos/cierre.jpg` | `componentes/cierre.html` | Mundo ya construido, cámara que se acerca, furgón que frena, paquete en arco hasta la puerta, check y confeti de cubos | El «furgón» es un auto pequeño; el confeti cae fuera de la plataforma |


## Herramientas

3D con `motor/vm-3d.js` (proyección casi isométrica con fov bajo, o cámara ortográfica propia). Técnica de referencia: `docs/skills-externas/isometric-animation/` entera, con la tabla de traducción de `docs/skills-externas/README.md`. Consulta `motor/API.md` para primitivas, luces y sombras de contacto.
