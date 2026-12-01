# Recetas de código para escenas (GSAP + runtime VM)

Compatibles con el contrato de `docs/contratos.md` §5: línea de tiempo `VM.tl` (GSAP núcleo, sin plugins), `VM.cue()`, `VM.onFrame()`, `VM.zona`. Todas son deterministas: dependen solo del tiempo. Si existe `motor/pruebas/`, compara con esos ejemplos; en caso de diferencia manda el contrato.

Convenciones de estas recetas:

- El estado inicial se deja en CSS o con `tl.set(..., 0)`, no con `from()` que oculte todo en `t = 0`.
- `T = VM.duracion` es la duración de la escena.
- Anclas de voz con `VM.cue("palabra")`. Si la palabra aparece varias veces, `VM.cue("palabra", 2)`. Verifica en `VM.escena.palabras` el texto real; `cue` ignora mayúsculas, tildes y puntuación, y devuelve 0 (y avisa) si no la encuentra: revisa la consola.
- Pon `data-importante` en lo que no pueda quedar tapado.
- **Posición explícita en cada tween.** En `VM.tl`, un `.to()` sin posición se agrega al final de
  toda la línea de tiempo, no después del tween anterior. Como el fondo vivo suele durar toda la
  escena, un encadenado sin posición caería al final. En secuencias encadenadas usa posiciones
  relativas al tween anterior (`">"` justo después, `">0.1"` con 0,1 s de espera, `"<"` a la vez)
  o segundos absolutos; en las recetas de abajo, donde veas `.to(...)` encadenado sin posición,
  agrégale `">"`.
- **`tl.from()` que empieza después de `t = 0`:** su estado «desde» se aplica desde el primer
  cuadro, así que el elemento se ve desplazado antes de su entrada. Incluye `opacity: 0` en el
  `from` si no debe verse antes, y comprueba el cuadro `t = 0` con `fotograma`.
- **Parpadeos y encendidos** (neón, cursores): calcúlalos como función de `t` en `VM.onFrame`
  o con `@keyframes`; las cadenas de `tl.set` + `tl.to` de opacidad pueden dejar el elemento
  encendido antes de tiempo.
- **Textos que escalan:** dales `width: fit-content` (o un contenedor del ancho del texto). El
  chequeo de zonas mide la caja del elemento: un bloque de ancho completo con un golpe de escala
  aparece como «fuera de zona» aunque el texto no lo esté.
- **Cifras que cuentan:** las fuentes del proyecto no tienen números tabulares, así que el ancho
  cambia con cada dígito. Reserva el ancho del valor final (contenedor de ancho fijo y texto
  alineado a la derecha, o un `span` por dígito de ancho fijo) para que el número no baile.
- **Contadores anclados a la voz:** el número queda quieto hasta `VM.cue()` de la cifra; una
  deriva previa «para dar vida» se lee como desincronía.
- **Transformaciones dentro de SVG:** usa `svgOrigin: "x y"` de GSAP (coordenadas del viewBox)
  en vez del atributo o la propiedad `transform-origin`; si no, el elemento rota o escala
  alrededor del punto equivocado y puede salir del cuadro.

## 1. Esqueleto de escena con fondo vivo

```html
<style>
  html, body { margin: 0; background: #0B132B; }
  #lienzo { position: relative; width: 1080px; height: 1920px; overflow: hidden; background: #0B132B; }
  .orbe { position: absolute; border-radius: 50%; filter: blur(60px); opacity: .55; }
  #o1 { width: 700px; height: 700px; left: -150px; top: 200px; background: #3A86FF; }
  #o2 { width: 600px; height: 600px; right: -200px; top: 1000px; background: #FFBE0B; opacity: .35; }
  #titulo { position: absolute; left: 190px; width: 700px; top: 520px; text-align: center;
            font: 160px/1 "Anton"; color: #fff; }
</style>
<div id="lienzo">
  <div class="orbe" id="o1"></div><div class="orbe" id="o2"></div>
  <div id="titulo" data-importante>EL CIELO<br>NO ES AZUL</div>
</div>
<script>
  const T = VM.duracion, tl = VM.tl;
  // Fondo vivo: deriva lineal durante toda la escena (da movimiento en t = 0 y hasta el final)
  tl.fromTo("#o1", {x: -30, y: 0},  {x: 60,  y: -40, duration: T, ease: "none"}, 0);
  tl.fromTo("#o2", {x: 20,  y: 20}, {x: -50, y: 30,  duration: T, ease: "none"}, 0);
  VM.listo();
</script>
```

El `filter: blur` grande es costoso en el render; con 2–3 orbes está bien. El fondo cubre 1080×1920 aunque el contenido importante respete la zona segura.

## 2. Entrada con carácter (rebote + anticipación)

Parte de un cuadro ya visible (`opacity` inicial ≥ 0,4 o elemento ya a medio camino) para que `t = 0` no quede vacío.

```js
tl.fromTo("#titulo",
  {y: 90, scale: 0.88, opacity: 0.4},
  {y: 0,  scale: 1,    opacity: 1, duration: 0.45, ease: "back.out(2)"}, 0);
```

Con anticipación (se hunde un poco y salta):

```js
tl.to("#icono", {y: 14, scaleY: 0.9, duration: 0.1, ease: "power2.in"}, 0.6)
  .to("#icono", {y: -120, scaleY: 1.08, duration: 0.25, ease: "power2.out"}, ">")
  .to("#icono", {y: 0, scaleY: 1, duration: 0.3, ease: "bounce.out"}, ">");
```

## 3. Texto palabra por palabra, anclado a la voz

Divide el texto en `span` y haz que cada palabra aparezca cuando se dice (con 80 ms de adelanto). Usa las palabras reales de la escena.

```js
const cont = document.querySelector("#frase");          // <div id="frase" data-importante></div>
const palabras = VM.escena.palabras;                     // [{texto, rel_inicio, rel_fin}, ...]
palabras.forEach((p, i) => {
  const s = document.createElement("span");
  s.className = "w"; s.textContent = p.texto + " ";
  cont.appendChild(s);
  tl.fromTo(s, {y: 40, opacity: 0}, {y: 0, opacity: 1, duration: 0.25, ease: "power3.out"},
            Math.max(0, p.rel_inicio - 0.08));
});
```

Aviso: aquí las palabras arrancan en `opacity: 0`, pero el cuadro `t = 0` no queda vacío si hay fondo vivo y un elemento ancla (título, ícono) visible. No uses esta receta como único contenido del primer cuadro.

Para que solo la palabra clave destaque, cambia su color y escala en `VM.cue`:

```js
tl.to("#clave", {scale: 1.25, color: "#FFBE0B", duration: 0.18, ease: "back.out(3)"}, VM.cue("azul"))
  .to("#clave", {scale: 1, duration: 0.25, ease: "power2.out"});
```

## 4. Escalonado (stagger) de una lista

```js
tl.from(".item", {x: 120, opacity: 0, duration: 0.35, ease: "power3.out", stagger: 0.09}, 0.2);
```

Para que cada ítem entre cuando la voz lo nombra:

```js
["uno", "dos", "tres"].forEach((pal, i) =>
  tl.from(`#item${i + 1}`, {x: 120, opacity: 0, duration: 0.3, ease: "power3.out"}, VM.cue(pal) - 0.05));
```

## 5. Énfasis: empujón de cámara + destello

```js
// <div id="camara"> envuelve todo el contenido dentro de #lienzo (ver receta 7)
tl.to("#camara", {scale: 1.08, duration: 0.08, ease: "power2.out"}, VM.cue("increíble"))
  .to("#camara", {scale: 1.0,  duration: 0.35, ease: "power3.out"});
tl.fromTo("#destello", {opacity: 0.8}, {opacity: 0, duration: 0.25, ease: "power2.out"}, VM.cue("increíble"));
```

`#destello` es un `div` blanco a pantalla completa con `opacity: 0` inicial; el `fromTo` lo enciende en el golpe.

## 6. Contador numérico

El texto inicial en el HTML debe ser el valor de partida (no vacío).

```js
const o = {v: 0};
const el = document.querySelector("#cifra");   // <div id="cifra" data-importante>0</div>
tl.to(o, {v: 71, duration: 1.1, ease: "power2.out",
          onUpdate: () => { el.textContent = Math.round(o.v) + " %"; }},
      VM.cue("setenta"));
```

Con decimales: `o.v.toFixed(1).replace(".", ",")`. Termina el contador un poco antes de que la voz acabe la cifra para que el espectador lea el valor final.

## 7. Cámara simulada con un contenedor

Todo el contenido va dentro de `#camara`; la cámara es una transformación de ese contenedor. Fondo incluido: haz `#camara` más grande que el lienzo si vas a hacer paneos, para no mostrar bordes.

```html
<div id="lienzo"><div id="camara" style="position:absolute;inset:0;transform-origin:540px 900px"> … </div></div>
```
```js
tl.fromTo("#camara", {scale: 1.0}, {scale: 1.12, duration: T, ease: "none"}, 0);              // zoom lento
tl.fromTo("#camara", {x: 0}, {x: -80, duration: T, ease: "power1.inOut"}, 0);                 // paneo
tl.to("#camara", {rotation: 1.2, duration: T, ease: "sine.inOut", yoyo: true, repeat: 1}, 0);  // deriva con yoyo finito
```

El `transform-origin` apunta al foco (el foco va centrado en x = 540; si está en y ≈ 800, úsalo). Un zoom de 12 % puede sacar el texto de la zona segura: comprueba con `--zonas` en el último cuadro.

## 8. Trazo SVG (dibujar una línea)

El núcleo de GSAP no incluye `DrawSVG`; usa `pathLength="1"` y anima el desplazamiento del trazo.

```html
<svg viewBox="0 0 1080 1920" width="1080" height="1920" style="position:absolute;left:0;top:0">
  <path id="curva" d="M120 900 C 300 500, 600 1300, 860 700" pathLength="1"
        fill="none" stroke="#FFBE0B" stroke-width="18" stroke-linecap="round"
        stroke-dasharray="1" stroke-dashoffset="1"/>
</svg>
```
```js
// Se anima el ATRIBUTO (attr), no el estilo CSS: como estilo, los valores fraccionarios no
// escalan con pathLength y el trazo aparece entero.
tl.fromTo("#curva", {attr: {"stroke-dashoffset": 1}},
          {attr: {"stroke-dashoffset": 0}, duration: 0.9, ease: "power2.inOut"}, VM.cue("sube"));
```

En `t = 0` el trazo está sin dibujar: asegúrate de que haya otros elementos visibles. Para que arranque ya parcialmente dibujado, parte de `attr: {"stroke-dashoffset": 0.6}`.

## 9. Parallax por capas

Capas a distinta velocidad; la lejana se mueve menos.

```js
tl.fromTo("#capa_lejos",  {x: 0}, {x: -40,  duration: T, ease: "none"}, 0);
tl.fromTo("#capa_media",  {x: 0}, {x: -120, duration: T, ease: "none"}, 0);
tl.fromTo("#capa_cerca",  {x: 0}, {x: -260, duration: T, ease: "none"}, 0);
```

Haz las capas más anchas que el lienzo (p. ej. 1400 px con `left: -160px`) para no mostrar huecos.

## 10. Partículas deterministas con semilla

Canvas de 1080×1920 dentro de `#lienzo`. La posición de cada partícula es función pura de `t` y de su índice; no se acumula estado.

```html
<canvas id="cv" width="1080" height="1920" style="position:absolute;left:0;top:0"></canvas>
```
```js
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const rnd = mulberry32(12345), N = 60, ps = [];
for (let i = 0; i < N; i++) ps.push({x: rnd() * 1080, y0: rnd() * 1920, v: 40 + rnd() * 120,
                                      r: 3 + rnd() * 7, f: rnd() * 6.28, a: 0.3 + rnd() * 0.5});
const ctx = document.getElementById("cv").getContext("2d");
VM.onFrame((t) => {
  ctx.clearRect(0, 0, 1080, 1920);
  for (const p of ps) {
    const y = ((p.y0 - p.v * t) % 1920 + 1920) % 1920;       // sube y reaparece abajo
    const x = p.x + Math.sin(p.f + t * 1.5) * 25;
    ctx.globalAlpha = p.a; ctx.fillStyle = "#FFFFFF";
    ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.2832); ctx.fill();
  }
});
```

Chispas en un golpe: la edad es `t - t0` con `t0 = VM.cue("palabra")`; si `edad < 0` no se dibuja; posición = `origen + dir * velocidad * edad` con gravedad `0.5 * g * edad²`; alfa = `1 - edad / vida`. Siempre función de `t`.

## 11. Transiciones de entrada

Barrido (cortina que descubre la escena en 0,3 s):

```js
tl.fromTo("#cortina", {xPercent: 0}, {xPercent: 100, duration: 0.3, ease: "power3.inOut"}, 0);
```

La cortina cubre el lienzo en `t = 0`: úsala solo si debajo ya se ve el primer cuadro compuesto con un color de la cortina cercano al fondo previo; si no, el primer cuadro es una pantalla vacía de color liso. Alternativa mejor: escala y desenfoque del contenido en 0,25 s (`fromTo` con `scale: 1.15, opacity: 0.5`).

## 12. Animación CSS con `@keyframes`

El runtime las pausa y las posiciona en `t`; sirven para movimientos cíclicos simples sin código.

```css
@keyframes respirar { 0% { transform: scale(1); } 50% { transform: scale(1.04); } 100% { transform: scale(1); } }
#logo { animation: respirar 2s ease-in-out infinite; }
```

Prefiere GSAP cuando el movimiento deba anclarse a `VM.cue`; los `@keyframes` no pueden usar el tiempo de las palabras.

## 13. Cierre de escena

Termina con movimiento, no con un cuadro congelado, y no hagas salir todo antes del final (el último cuadro es lo que ve el espectador antes del corte):

```js
tl.to("#titulo", {y: -10, duration: T, ease: "sine.inOut"}, 0);   // respiración lenta hasta el último cuadro
VM.listo();   // siempre al final de la construcción
```

## Atajos de depuración

- Vista previa en el navegador: abre el HTML (`?t=1.5` congela en 1,5 s; `z` muestra zonas).
- Consola: `VM.escena.palabras.map(p => p.texto)` muestra con qué texto buscar las anclas.
- Para un cuadro en un archivo: `.\vm.cmd fotograma <html> --t 1.5 -o <png> --zonas`.
