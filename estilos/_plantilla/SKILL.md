---
name: estilo-_plantilla
description: Plantilla de skill de estilo de VideoMaker. Se copia a estilos/<nombre>/ y se rellena; la descripción real debe decir, en tercera persona, qué técnica de animación define (cómo se dibuja, se ilumina y se mueve) y para qué tipo de video sirve.
tipo: base
alias: []
---

<!--
Instrucciones de uso (borrar este comentario al rellenar):
1. Copia esta carpeta a estilos/<nombre>/ (nombre en minúsculas y con guiones, sin tildes).
2. Cambia `name` a `estilo-<nombre>`, escribe la `description` (qué técnica es y cuándo usarla),
   fija `tipo: base` o `tipo: capturado` y agrega `alias` si el estilo se conoce por otros nombres.
3. Un estilo es una TÉCNICA, no una receta. Piensa en cómo enseñarías a un animador a dibujar
   «estilo anime» o «estilo libro pop-up»: trazo, grosor de línea, sombreado, fondos, materiales,
   luz, movimiento. NO fijes colores ni fuentes: se eligen en cada proyecto (tema, marca, ánimo) en
   instrucciones.json. Solo si el color o la letra SON la técnica (neón, pixel) se fijan; entonces
   agrega «## Paleta de colores» antes de «Técnica gráfica».
4. Escribe valores medibles (px, grados, segundos, curvas de GSAP, número de tonos, opacidades)
   en vez de adjetivos. «Contorno de 6 px que adelgaza a 3 px en las puntas» enseña; «trazo bonito» no.
5. Mantén las secciones y su orden: `.\vm.cmd estilos validar <nombre>` lo exige.
6. En estilos base borra la sección «Evidencia» y `referencias.md`.
-->

# Estilo <Nombre>

*Una o dos frases: qué técnica es (cómo se ve y cómo se hace) y para qué videos funciona mejor.*

## Técnica gráfica

*Cómo se construye la imagen, con valores:*
- *Trazo: si hay contorno, grosor (px), si varía con la presión o la distancia, color relativo al
  relleno (más oscuro del mismo tono, negro, ninguno).*
- *Relleno: plano, degradado, textura (papel, grano, trama), cuántos tonos por objeto.*
- *Figuras y personajes: proporciones, nivel de detalle, cómo se construyen (piezas, capas, mallas),
  qué partes nunca se simplifican (manos, caras, uniones).*
- *Fondos: cómo se tratan respecto del primer plano (menos detalle, desenfoque, silueta, perspectiva).*
- *Herramienta: SVG, canvas, CSS 3D o Three.js (`motor/vm-3d.js`), y por qué.*
- *Tratamiento del color (sin valores): contraste, saturación, cuántos tonos por escena, cómo se
  separa la figura del fondo. Los colores concretos los da el proyecto.*

## Luz y sombra

*De dónde viene la luz y cómo se dibuja: dirección y altura de la fuente principal, sombras
(proyectadas, de contacto, propias), su dureza y opacidad, brillos, cómo cambia con la profundidad.
Una sola lógica de luz por plano: todas las sombras caen hacia el mismo lado y ningún objeto queda
iluminado desde una fuente que no existe.*

## Tipografía

*Tratamiento, no fuentes: familia tipográfica que conviene (sans geométrica, serif, manuscrita,
condensada), peso, mayúsculas, interlineado, tamaños mínimos en px, jerarquía (titular, dato, nota) y
cómo se integra el texto al dibujo (sobre placa, recortado, proyectado en 3D). La fuente concreta se
elige por proyecto entre las de `assets/fonts/fuentes.css`. Solo si la letra es parte de la técnica,
fíjala con una línea `- Fuente <rol>: \`Nombre\``.*

## Vocabulario de movimiento

*Lista de movimientos característicos con la herramienta y los valores: p. ej. «entrada: `y: 80`,
`opacity: 0`, 0,4 s, `back.out(2)`». Duraciones típicas, curvas, qué se anima y qué queda quieto, y
en qué orden se construye algo (lo que sostiene aparece antes que lo sostenido).*

## Transiciones

*Cómo entra y sale cada escena (la unión entre escenas es corte; la transición se dibuja dentro de
la escena): barrido, máscara, zoom, match cut… con duración y curva.*

## Ritmo

*Duración típica de una escena, cuántos cambios visuales por segundo, cuándo se acelera o se frena,
relación con la voz (¿se anima en la palabra clave?). Cifras, no impresiones.*

## Composición en formato vertical

*Dónde vive cada cosa en 1080×1920. Regla de centrado (contratos §5.4): el arte, los personajes y
la animación principal se centran en el lienzo (x = 540) y pueden ocupar todo el ancho; el texto
también se centra en x = 540 y debe caber en la zona segura (ancho máximo 700 px, x 190–890; alto
entre y = 290 y 1440). Indica elemento principal, texto, franja libre para subtítulos (±110 px
alrededor de `posicion_y`) y jerarquía.*

## Estilo de subtítulos

*Descripción breve (palabra activa, mayúsculas, contorno) y el bloque listo para pegar en
`instrucciones.json`. Fuente y colores son un punto de partida legible: el proyecto los ajusta a su
paleta y tipografía. `posicion_y` debe estar dentro de la zona segura.*

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Poppins ExtraBold",
    "tamano": 84,
    "color": "#FFFFFF",
    "color_resaltado": "#FFFFFF",
    "contorno": "#000000",
    "grosor_contorno": 6,
    "posicion_y": 1300,
    "mayusculas": true,
    "max_palabras": 3
  }
}
```

## Uso del sonido

*Ánimo y bpm sugeridos para `musica` (energica, calma, misteriosa, epica o lofi), volumen, y qué
efectos acompañan cada movimiento, descritos como `prompt` de Stable Audio 3.*

## Qué hacer y qué evitar

*Dos listas cortas y accionables. Hacer: lo que da identidad a la técnica. Evitar: los errores
típicos de esta técnica (los de coherencia física, luz y anatomía ya están en el flujo de trabajo).*

## Componentes de escena

*Opcional. Solo si la técnica es difícil de explicar con texto (un brillo en capas, una bisagra que se pliega), 1 o 2 archivos en `componentes/` que la muestren, una línea cada uno. Deben cumplir la coherencia de `principios-animacion` §11: el animador los toma como modelo. Sus colores, fuentes y textos son de ejemplo. Si no hay, escribe «Sin componentes» y el esqueleto de partida (`motor/API.md` §6 para 3D, `docs/contratos.md` §5 para DOM).*

Sin componentes: la escena parte del esqueleto de `docs/contratos.md` §5.

## Evidencia

*Solo en estilos capturados (bórrala en los base). Una fila por observación: video (enlace o id
guardado en `referencias.md`), segundo, qué se observó y a qué sección apoya. Mínimo 3 videos.*

| Video | Segundo | Observación | Apoya |
|---|---|---|---|
| V1 | 0:02 | Titular entra desde abajo con rebote corto | Vocabulario de movimiento |
