# Diseño visual: criterio para que no se vea de plantilla

Se lee cuando la escena tiene texto en pantalla, interfaz o tarjetas. Valores en px del lienzo 1080×1920.
Si el estilo elegido contradice algo, gana el estilo. Para probar tipografías, colores, sombras y brillos
sobre el lienzo: `assets/fonts/explorador.html`.

## Tipografía

- La fuente se elige por el sujeto y el estilo, no por defecto. Lo que delata plantilla es no haberla
  elegido: la misma fuente, el mismo peso y el mismo tamaño en todo. (Inter es válida donde el estilo la fija.)
- Una familia por video; una segunda solo si cumple una función que la primera no puede (p. ej. monoespaciada
  para datos, código o medidas). Monoespaciada como disfraz «técnico» sobre texto corriente, no.
- Jerarquía con peso, tamaño e interlineado a la vez, no solo tamaño. Dos niveles por plano; tres como máximo.
  Pasos de peso de al menos 200 (400 → 600 o 700).
- Tracking según el tamaño, nunca uno fijo: héroe/display −0,02 a −0,03 em (suelo −0,04 em); cuerpo ≈ 0;
  texto pequeño, 0 a +0,02 em.
- Interlineado inverso al tamaño: titulares 1,0–1,1; texto corrido 1,35–1,5.
- Texto claro sobre fondo oscuro: un paso más de peso y un poco más de interlineado y tracking que su
  equivalente sobre claro.
- Mayúsculas: no en frases largas; siempre con tracking positivo (+0,06 a +0,1 em) y en rótulos cortos.
- Titulares con corte equilibrado (`text-wrap: balance`); sin palabra suelta en la última línea. Cortes
  manuales solo entre frases.
- Cifras que cambian: `font-variant-numeric: tabular-nums` para que no tiemblen.
- Comillas curvas, «…» de un solo carácter y espacio duro entre cifra y unidad («10&nbsp;MB»).
- Alineación óptica: un texto centrado por su caja se ve bajo (las minúsculas se centran en la altura x);
  comprobar en la hoja y corregir a ojo.
- Sin fuentes de sistema (Arial, Impact) como voz propia de display: usar las de `assets/fonts/`.

## Color

- Roles, no muestras: lienzo, superficie elevada, texto, texto secundario, acento, borde, éxito. Paleta nueva
  en OKLCH: bajar el croma cerca del blanco y del negro.
- Un acento por video (máx. dos), saturación por debajo del 80 %, el mismo en todo el video; domina una
  región, no se reparte en detalles. La palabra clave en el acento es un recurso deliberado (no degradado).
- Contraste: texto principal ≥ 7:1, cuerpo ≥ 4,5:1, texto grande ≥ 3:1.
- Ni `#000` ni `#fff` puros: casi negro y casi blanco. Sobre una superficie coloreada, el texto secundario
  se deriva del tono de esa superficie, no de un gris neutro.
- Fondo oscuro: diseñar la elevación (más claro = más cerca), no invertir el tema claro.
- Evitar el degradado morado/azul de IA, el neón sin motivo y crema + terracota por reflejo. La paleta sale
  del sujeto y de la luz de uso, no de la categoría.
- Gradientes grandes: paradas extra a lo largo de una curva para que no se vea el borde; añadir grano
  leve contra el banding de la compresión (criterio propio).

## Sombras, profundidad y brillos

- Una sola fuente de luz por video (p. ej. arriba a la izquierda). Todas las sombras con la misma razón de
  desplazamiento: vertical = 2 × horizontal.
- Sombra en 4–5 capas, cada una con desplazamiento y desenfoque dobles que la anterior, ya a 1080 px:
  `box-shadow: 3px 6px 6px rgba(S,.10), 6px 12px 12px rgba(S,.10), 12px 24px 24px rgba(S,.10),
  24px 48px 48px rgba(S,.10), 48px 96px 96px rgba(S,.10)`. Cuanto más alto el objeto, más capas y menos
  opacidad por capa (0,2 en chico, 0,08–0,1 en grande).
- `S` es el tono del fondo, menos saturado y más oscuro (fondo `hsl(220 100% 80%)` → sombra `hsl(220 60% 50%)`);
  nunca negro puro sobre fondo claro. Sin sombras duras desplazadas (neobrutalismo) salvo que el estilo sea ese.
- Sombra con desplazamiento y desenfoque; un halo de color con desplazamiento cero es decoración.
- Declarar la elevación una vez: borde o sombra, no un borde de 1 px bajo una sombra ancha. Si hay borde,
  más claro que la superficie.
- Radios de tarjeta ≈ 36–48 px (más de ~96 px es sobre-redondeado); un solo sistema de radios por video.
- Vidrio: `backdrop-filter: blur(60px) saturate(180%)`, fondo blanco al 60 % y borde superior de 3 px más claro
  (luz rozando el canto). Más grande = más grueso (más desenfoque, sombra más profunda). Nunca una superficie
  translúcida clara sobre otra. Texto sobre vidrio: más contraste, un peso más y algo de tracking, no gris plano.
  Que el vidrio llegue animando desenfoque y escala a la vez, no solo opacidad.
- Brillo de texto con motivo (una acción que ocurre, un dato que se enciende): capa ancha del tono del acento
  (blur 40–80 px, 12–25 %) más un núcleo (blur 6–12 px, 40–60 %); aparece con la acción y se apaga después.
  Sin resplandor permanente ni de color ajeno al acento.

## Composición y espaciado

- Agrupar por proximidad antes de añadir cajas; tarjetas dentro de tarjetas, nunca.
- Prueba de entrecerrar los ojos sobre la hoja: con el cuadro desenfocado se leen el protagonista, el
  secundario y los grupos, en ese orden.
- Ritmo = contraste entre intervalos cortos y generosos; un único valor repetido da el mismo peso a todo.
  Más espacio sobre un titular que bajo él. Escala de espaciado con base 8 (8, 16, 24, 32, 48, 64, 96, 128).
- Márgenes laterales ≥ 64 px; texto dentro de las zonas seguras (ver §5 de esta skill).
- Cada elemento se gana su sitio; la leyenda va junto a lo que explica. Si hace falta un rótulo para
  entender un control, el diseño está flojo.
- Rejillas de líneas finas, rayas diagonales o líneas de cruz solo si organizan contenido real; los fondos
  se texturan con algo del mundo del sujeto.

## Esto delata plantilla

1. Misma fuente, peso y tamaño en todo; seis tamaños casi iguales; rótulo en mayúsculas sobre cada titular.
2. Palabra en degradado multicolor (`background-clip: text`).
3. Sombra negra de una capa o halo de color con desplazamiento cero.
4. Tarjeta con borde de 1 px más sombra ancha; radios exagerados o mezclados.
5. `#000`/`#fff` puros; morado/azul neón; más de un acento; 8–9 colores a la vez.
6. Fondo con rejilla, rayas o ruido sin deriva ni luz.
7. Vidrio por adorno; barra de color en un solo lado de una caja redondeada.
8. Plantilla «cifra grande + etiqueta chica + estadísticas»; tres tarjetas iguales como estructura; 01/02/03
   sin secuencia real.
9. Emoji o glifos Unicode como iconos; iconos de estilos de trazo distintos.
10. Contenido chico flotando en un cuadro casi vacío; todo centrado y simétrico por reflejo.
11. Misma curva, duración y desfase para todo; el mismo fundido en cada escena.
12. Texto de relleno («soluciones innovadoras») en vez del lenguaje del producto.

Fuentes (reformuladas): pbakaus/impeccable (Apache-2.0), emilkowalski/skills (MIT), h3nryprod01/design-taste
(Apache-2.0), Josh Comeau, «Designing Beautiful Shadows», y Vercel web-interface-guidelines (solo tipografía fina).
