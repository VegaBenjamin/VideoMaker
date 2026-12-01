---
name: estilo-_plantilla
description: Plantilla de skill de estilo de VideoMaker. Se copia a estilos/<nombre>/ y se rellena; la descripción real debe decir, en tercera persona, qué estilo visual define (rasgos clave) y cuándo usarlo en un video.
tipo: base
alias: []
---

<!--
Instrucciones de uso (borrar este comentario al rellenar):
1. Copia esta carpeta a estilos/<nombre>/ (nombre en minúsculas y con guiones, sin tildes).
2. Cambia `name` a `estilo-<nombre>`, escribe la `description` (qué estilo es y cuándo usarlo),
   fija `tipo: base` o `tipo: capturado` y agrega `alias` si el estilo se conoce por otros nombres
   (p. ej. alias: [pizarron, whiteboard]).
3. Reemplaza el texto en cursiva de cada sección por contenido concreto y medible
   (valores hex, px, segundos, curvas de GSAP), no por adjetivos.
4. Mantén las secciones y su orden: el validador (`.\vm.cmd estilos validar <nombre>`) lo exige.
5. En estilos base borra la sección «Evidencia» y `referencias.md`.
-->

# Estilo <Nombre>

*Una o dos frases: qué aspecto tiene este estilo y para qué temas funciona mejor.*

## Paleta de colores

*Lista de 4 a 7 colores con valor hex y rol: fondo, texto principal, acento 1, acento 2, sombra o
contorno. Indica contraste mínimo y si hay degradados.*

- Fondo: `#0B132B`
- Texto: `#FFFFFF`
- Acento: `#3A86FF`

## Tipografía

*Una línea por rol con el formato exacto de abajo, usando solo familias de
`assets/fonts/fuentes.css`. Añade pesos, mayúsculas, interlineado y tamaños en px (titular, texto,
dato). Si el estilo capturado usa una fuente de pago, nombra aquí la libre más cercana.*

- Fuente titulares: `Anton`
- Fuente texto: `Poppins`

## Técnica gráfica

*Cómo se dibuja todo: formas vectoriales SVG, canvas procedural, CSS, degradados, sombras, trazo,
texturas. Qué se usa como «material» visual y qué nivel de detalle. Todo se programa desde cero.*

## Vocabulario de movimiento

*Lista de movimientos característicos con la herramienta y los valores: p. ej. «entrada: `y: 80`,
`opacity: 0`, 0,4 s, `back.out(2)`». Duraciones típicas, curvas, qué se anima y qué queda quieto.*

## Transiciones

*Cómo entra y sale cada escena (la unión entre escenas es corte; la transición se dibuja dentro de
la escena): barrido, máscara, zoom, glitch… con duración y curva.*

## Ritmo

*Duración típica de una escena, cuántos cambios visuales por segundo, cuándo se acelera o se frena,
relación con la voz (¿se anima en la palabra clave?). Cifras, no impresiones.*

## Composición en formato vertical

*Dónde vive cada cosa en 1080×1920. Regla de centrado (contratos §5.4): el arte, los personajes y
la animación principal se centran en el lienzo (x = 540) y pueden ocupar todo el ancho; el texto
también se centra en x = 540 y debe caber en la zona segura (x 60–890, y 290–1440), o sea, ancho
máximo 700 px (x 190–890) y alto entre y = 290 y 1440. Indica titular, elemento principal, dato,
franja libre para subtítulos (±110 px alrededor de `posicion_y`), márgenes y jerarquía.*

## Estilo de subtítulos

*Descripción breve (palabra activa, mayúsculas, contorno) y el bloque listo para pegar en
`instrucciones.json`. `posicion_y` debe estar dentro de la zona segura.*

```json
{
  "subtitulos": {
    "activo": true,
    "fuente": "Poppins ExtraBold",
    "tamano": 84,
    "color": "#FFFFFF",
    "color_resaltado": "#FFE600",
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
efectos acompañan cada movimiento (barrido en entradas, golpe suave en datos…), descritos como `prompt`
de Stable Audio 3: todos los efectos se generan con Stable Audio, nunca con el set procedural.*

## Qué hacer y qué evitar

*Dos listas cortas y accionables. Hacer: reglas que dan identidad al estilo. Evitar: errores
típicos, y cualquier elemento identitario que no se debe copiar.*

## Componentes de escena

*Lista de los archivos de `componentes/` con una línea cada uno (qué escena modelan y cuándo
usarlos). Se copian a `videos/<slug>/escenas/` y se adaptan; las rutas relativas ya sirven allí.*

- `componentes/ejemplo.html`: esqueleto mínimo con titular, dato y fondo animado.

## Evidencia

*Solo en estilos capturados (bórrala en los base). Una fila por observación: video (enlace o id
guardado en `referencias.md`), segundo, qué se observó y a qué sección apoya. Mínimo 3 videos.*

| Video | Segundo | Observación | Apoya |
|---|---|---|---|
| V1 | 0:02 | Titular entra desde abajo con rebote corto | Vocabulario de movimiento |
