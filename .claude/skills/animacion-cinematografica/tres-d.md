# 3D real en escenas: cuándo usarlo y cómo dirigirlo con `motor/vm-3d.js`

Guía autónoma para el animador. Complementa el contrato de escenas (`docs/contratos.md` §5) y
`principios-animacion`. API completa y compacta: `motor/API.md` (no leas `motor/vm-3d.js` entero). Referencia mínima:
`motor/pruebas/demo_three.html`. Escenas completas y probadas: los `componentes/` del estilo 3D de
explicación que haya en `estilos/` (gancho, desarrollo, estallido, cifra, cierre), si está instalado.

## 1. Cuándo usar 3D real (y cuándo no)

Usa 3D (Three.js) cuando la escena necesita algo que el 2D o el 2,5D por capas no dan de forma creíble:

- un **objeto con volumen** que la cámara rodea, se acerca o mira desde arriba (chip, dispositivo, pieza,
  máquina, edificio, planeta);
- **materiales** que reflejan o dejan pasar la luz (metal, vidrio, silicio) o que **cambian** en el mismo
  objeto (acero → vidrio → rojo);
- **despieces** (capas que se separan), **estallidos** en fragmentos, **muchas instancias** (campos de piezas,
  paredes de tarjetas) en perspectiva;
- **luz que cambia** sobre el objeto (encendido, barrido de brillo, contraluz que aparece).

No lo uses para: personajes ilustrados, escenas de relato con decorados pintados, texto protagonista o
infografía plana: ahí el 2D con capas y GSAP (skill `principios-animacion`) son más rápidos y se ven mejor. Una
escena puede mezclar: canvas 3D al fondo y capas DOM/SVG encima (texto, rótulos, cifras, tarjetas).

## 2. Esqueleto de una escena 3D

```html
<div id="lienzo"></div>
<script src="../tiempos.js"></script>
<script src="../../../motor/vendor/gsap.min.js"></script>
<script src="../../../motor/vendor/three.global.js"></script>
<script src="../../../motor/vm-runtime.js"></script>
<script src="../../../motor/vm-3d.js"></script>
<script src="../../../motor/vm-subtitulos.js"></script>   <!-- solo si el estilo dibuja subtítulos en escena -->
<script>
  const T = VM.duracion;
  const hayVoz = VM.escena.palabras.length > 0;
  const cue = (p, def) => (hayVoz ? VM.cue(p) : def);        // en componentes sueltos (sin tiempos) usa un segundo fijo
  const BEAT = { golpe: cue("estalla", 1.2) };

  const V = VM3D.crear({ fondo: { centro: "#2b241d", borde: "#060709" }, fov: 30,
                         post: { bloom: 0.5, vineta: 0.45, apertura: 0.3 } });
  const { THREE } = V;
  V.luces("producto", { alcance: 3.5 });                      // clave + relleno + contra + entorno de estudio
  V.halo({ pos: [0, 0.5, -4], color: 0xffa25a, tam: 12, intensidad: 0.15 });
  V.polvo({ n: 140 });

  const pieza = V.agregar(V.caja(2.4, 0.3, 2.4, { radio: 0.08, material: V.material("acero") }));
  V.sombraContacto({ ancho: 4, fondo: 4 });

  V.plano([
    { t: 0, mira: [0, 0.2, 0], az: 30, el: 35, dist: V.encajar(2.4, 0.7), encuadre: [0, 90] },
    { t: T, az: -10, el: 30, curva: "continua" },
  ], { temblor: { amp: 0.18, frec: 0.7 } });

  VM.tl.to(pieza.position, { y: 0.8, duration: 0.5, ease: "back.out(2)" }, BEAT.golpe);
  VM.listo();
</script>
```

Reglas que no cambian respecto al contrato: todo depende de `t`; GSAP en `VM.tl` con posición explícita;
cálculo propio en `VM.onFrame` (idempotente, nunca acumula); sin `Math.random` (usa `VM.aleatorio(semilla)`);
sin recursos remotos. `vm-3d.js` renderiza al final de cada cuadro (`VM.trasCuadro`), así que lo que hagas en
`VM.tl` y `VM.onFrame` ya está aplicado cuando se dibuja.

## 3. Encuadre en 9:16: la trampa de la distancia

En vertical el campo horizontal es ~0,56 del vertical. Con `fov: 30`, un objeto de 3 unidades de ancho pide
`dist ≈ 14` para ocupar el 75 % del ancho. **Calcula, no adivines:** `dist: V.encajar(anchoObjeto, 0.75)`.

- Objeto protagonista: 55–80 % del ancho, centrado en x = 540.
- Usa `encuadre: [0, dy]` (px, lente descentrada) para bajar el objeto y dejar aire arriba a títulos o
  subtítulos sin inclinar la cámara. En un plano de horizonte (campo de piezas) `dy` de 300–470 baja el
  horizonte y deja cielo oscuro para una cifra.
- Macro: `dist` ≈ 0,3× la del plano general, `fov` 24, `apertura` 1–1,4 y `foco` igual a `dist`.

## 4. Cámara: planos y movimientos

`V.plano(claves, {deriva, temblor})`. Cada clave: `t`, `mira`, `az` (órbita, grados), `el` (elevación;
positivo = picado), `dist`, `fov`, `rol`, `encuadre`, `foco`, `apertura`, `curva` (de llegada a esa clave).
Hereda lo que no indiques. `pos: [x,y,z]` también vale en vez de az/el/dist.

| Movimiento | Cómo | Valores probados |
|---|---|---|
| Dolly (acercar/alejar) | cambia `dist` | empuje lento −5 a −15 % por escena; empuje tras golpe −30 % en 0,5 s `expo.out` |
| Tirón macro → general | `dist` ×3–4, `el` +20°, `apertura` 1,3 → 0,4 | 0,4–0,5 s, `curva: "expo.inOut"` (desenfoque por movimiento automático) |
| Órbita | cambia `az` | 20–40° por escena, `curva: "continua"` |
| Grúa | cambia `el` o `mira[1]` | 10–20° en 1–2 s |
| Travelling | mueve `mira` (y la cámara con ella) | 2–4 unidades por escena, `power1.inOut` |
| Inclinación / picado | `el` 30–45° con `mira` fija | sobre placas, mesas, mecanismos |
| Holandés | `rol` 4–10° | tensión, error, alarma |
| Cambio de foco | `foco` de una distancia a otra, `apertura` 0,6–1 | 0,4 s, `power2.inOut` |
| Cámara en mano | `temblor: {amp: 0.15–0.25, frec: 0.6–0.9}` | siempre; amp 0,4+ solo en impactos |
| Deriva continua | `deriva: {az: 2}` (grados/s) | garantiza que ningún plano quede quieto |

Reglas de dirección:
- La cámara ya se mueve en el cuadro 0 y sigue moviéndose en el último.
- Un movimiento fuerte por escena (tirón, empuje, órbita rápida) anclado a una palabra; el resto, deriva.
- `"continua"` pasa por las claves sin frenar (fluido); los eases normales frenan en cada clave (enfático).
- El desenfoque por movimiento solo existe con `V.plano` (se calcula con la cámara en `t − obturador`). Si
  animas `V.cam` con GSAP no hay desenfoque por movimiento.

## 5. Luz y atmósfera

- `V.luces(preset)`: `estudio` (equilibrada), `producto` (limpia, para objetos claros), `dramatica`
  (lateral cálida, poco relleno), `contraluz` (silueta con filo de luz), `foco` (cono desde arriba con
  sombra). Devuelve `{clave, relleno, contra, ambiente, foco?}` para animar `intensity`, `color`, `position`.
- **La luz cuenta la historia**: al «encender» algo, baja la clave al 55 % y vuelve la contra cian
  (`VM.tl.to(luces.contra.color, {r: .45, g: .85, b: 1}, t)`); en un error, contra roja; al final, un
  barrido de la contra de x −8 a 8 en 1,2 s hace correr un brillo por los bordes.
- `V.halo` detrás del objeto (intensidad 0,12–0,2; más es un foco naranja que lava el fondo).
- `V.niebla(colorFondo, cerca, lejos)` con `cerca` ≈ distancia de cámara y `lejos` ≈ +12: el suelo se funde
  con el fondo y aparece profundidad. Sin niebla, un plano de suelo grande deja un «horizonte» duro.
- `V.polvo` (120–180 motas, opacidad 0,45–0,5) da escala y profundidad; con órbitas rápidas las motas
  lejanas se estiran (es desenfoque por movimiento real).
- `V.destello({t, pos})` devuelve `intensidad(t)`: úsala para un golpe de exposición
  (`VM.onFrame(t => V.post.exposicion = 1 + 0.2 * flash(t))`). Más de 0,3 quema el cuadro.

## 6. Materiales y objetos

- Preajustes: `acero`, `aluminio`, `cromo`, `oro`, `cobre`, `grafito`, `plastico`, `ceramica`, `mate`,
  `goma`, `vidrio`, `esmerilado`, `silicio`, `pcb`, `emisivo`. Todos son `MeshPhysicalMaterial`; pasa
  cambios en el segundo argumento (`{color, roughness, map, emissiveMap, emissiveIntensity, …}`).
- Formas: `V.caja` (redondeada; `materiales: [+x,-x,+y,-y,+z,-z]` para una cara distinta, p. ej. la tapa
  grabada), `V.placa`, `V.cilindro`, `V.disco` (con `materialCara` texturable), `V.extruir(V.formaRedondeada())`.
  Muchas copias iguales: `THREE.InstancedMesh` con `V.caja(...).geometry`.
- Detalle con texturas de canvas (`V.textura`, `V.texturas.pcb()/rejilla()/oblea()/madera()/cepillado()`);
  el texto de una textura es decoración, nunca información (no lo mide el chequeo de zonas).
- Pantallas que cambian: `V.texturaViva(w, h, (ctx, w, h, t) => …)` + material con `emissiveMap`.
- Cambio de material: tres materiales (destino, A, B) y en `VM.onFrame`
  `V.mezclarMaterial(destino, A, B, ease((t - t0) / 0.6))`. Acero → vidrio deja ver lo que hay debajo.
- **Evita**: suelos con `clearcoat` alto o `envMapIntensity` > 0,3 (reflejan el entorno y lavan el cuadro);
  emisivos > 3 con bloom > 0,6 (manchas blancas); objetos sin bisel (`radio: 0` se ve de juguete).

## 7. Efectos

- **Estallido** (`V.estallido`): una malla ya fracturada que se ve entera hasta `t0` y luego vuela, gira y cae
  (función cerrada de `t` en el shader). `forma: "disco" | "rect"`, `patron: "radial"` (vidrio) o
  `"rejilla"` (oblea cortada en chips, losas), `mapa` = textura de la cara. Acompáñalo de `V.destello`,
  `V.particulas` (chispas `oro`, 50–80) y un empuje de cámara. Fuerza 1,6–2,2; empuje 0,9–1,3; giro 4–5.
- **Partículas** (`V.particulas`): `InstancedMesh` con trayectorias cerradas (velocidad, arrastre, gravedad,
  giro, vida). Para encendidos, cubitos `emisivo` hacia arriba; para golpes, esquirlas doradas.
- **Onda sobre un campo** (ver `cifra.html`): dos `InstancedMesh` (apagadas/encendidas) y en `VM.onFrame`
  cada celda va a una u otra según su distancia a un radio que crece con `t`.

## 8. Rótulos, cifras y texto

- El texto va en DOM, encima del canvas: nítido, medible por `zonas` y fácil de animar.
- `V.rotulo({texto, ancla: malla, desplazamientoAncla: [x,y,z], en: [x, y], desde, hasta})`: línea guía del
  punto 3D a la posición `en` (px), texto en mayúsculas 48 px con velo oscuro, del lado opuesto al ancla.
  Elige `en` con aire hacia ese lado (texto ≤ x 884) y en y 560–1200. Un rótulo por beat, máximo 4.
- `V.anillo({ancla, radio})` traza un círculo de realce alrededor de una pieza.
- `V.aPantalla(objeto | [x,y,z])` → `{x, y, visible}` para anclar cualquier elemento DOM propio.
- Cifra héroe: `<span>` inline-block dentro de un bloque de 700 px centrado (así la caja medida es la de la
  cifra y un pulso de escala no la saca de la zona), 200–220 px, `tabular-nums`, contador en `VM.onFrame`.

## 9. Subtítulos dentro de la escena (cuando el estilo lo pide)

`VMSubtitulos.crear({clave: ["palabra"]})` dibuja los subtítulos arriba (palabra activa blanca, previas en
gris; nunca cajas de selección ni recuadros con asas alrededor de palabras, a lo sumo la palabra clave
en otro color con `colorClave`). Entonces el video se unifica **sin** quemar
subtítulos: `"subtitulos": {"activo": false, …}` en `instrucciones.json` (o `unificar --sin-subtitulos`).
Deja libre su franja (y 300–480) de rótulos y objetos.

## 10. Rendimiento y verificación

- Render en GPU dedicada (el navegador se lanza con `--force_high_performance_gpu`). Medido en el equipo del
  proyecto (RTX 4090 portátil): 3–10 ms de WebGL por cuadro; la captura de pantalla (~45 ms) domina. Render
  real: 5–9 cuadros/s por proceso, ~12 cuadros/s en total con 4 procesos.
- Coste extra: vidrio (transmisión = un pase más), profundidad de campo con `apertura` alta (hasta 220
  muestras por píxel), más de ~5.000 instancias. Sin GPU (rasterizador por software) todo sigue funcionando,
  mucho más lento: usa `post: false` o `apertura: 0` para borradores.
- Verifica como cualquier escena: `.\vm.cmd fotograma <html> --t S` en el cuadro 0, justo después de cada
  beat y al final; mira los PNG. Revisa: objeto centrado y grande, nada quemado por bloom, rótulos legibles y
  sin cruzar el objeto, horizonte fundido, cámara en movimiento entre fotogramas cercanos.
- `.\vm.cmd zonas <video>`: sobre 3D con texturas puede quedar algún aviso leve de «fondo recargado» bajo
  rótulos y subtítulos (ya llevan velo oscuro); si la severidad pasa de 0,05, mueve el texto a una zona oscura.
- Determinismo: el mismo `t` da el mismo cuadro en cualquier orden (diferencias ≤ 1/255 en unas decenas de
  píxeles por redondeo del compositor). Si ves saltos, busca estado acumulado en `VM.onFrame`.

## 11. Recetas probadas

Los archivos de la tabla son los componentes del estilo 3D de explicación, cuando está en `estilos/`;
las claves valen igual sin él.

| Receta | Archivo | Claves |
|---|---|---|
| Gancho macro → tirón → encendido antes de 1,5 s | `gancho.html` | claves de cámara 0 / 0,85 / 1,3 s; tapa `back.out(2.2)`; destello + partículas emisivas |
| Cambio de material + despiece con rótulos | `desarrollo.html` | `mezclarMaterial` acero→vidrio en 0,6 s; capas `power3.inOut` escalonadas 0,05–0,1 s |
| Estallido en cuadrícula con empuje | `estallido.html` | `V.estallido({patron: "rejilla"})`; empuje `expo.out` 0,5 s; chip final `back.out(2)` |
| Cifra héroe sobre campo instanciado | `cifra.html` | `encuadre` 470 para bajar horizonte; contador `power3.out` hasta la palabra; niebla 8–18 |
| Teléfono con pantalla viva y dedo | `cierre.html` | `texturaViva` para la interfaz; dedo como cápsula con trayectoria función de `t` |
