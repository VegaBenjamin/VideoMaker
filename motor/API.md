# API del motor (referencia compacta para el animador)

Verificado contra el código de `motor/*.js`; no los abras enteros: Grep para un detalle. Contrato: `docs/contratos.md` §5; dirección: skill `animacion-cinematografica`.
Convenciones: ángulos en GRADOS; metros; lienzo 1080×1920; todo es función de `t` (azar con `VM.aleatorio(semilla)`/`U.hash`).
Notación: `{a=1, b}` = opciones con default; `→` retorno; `[x,y,z]` vector (suele aceptar Vector3/Object3D).

## 1. VM (`motor/vm-runtime.js`, `window.VM`)

Ciclo de vida: la escena define `<html data-escena="escena_NN">`; el runtime busca ese id en `VM_TIEMPOS` (`../tiempos.js`).
Sin tiempos: duración `?dur=` o 3 s y `VM.cue()` = 0. Debes llamar `VM.listo()` al final
(si no, el render falla a los 30 s). Orden por cuadro: GSAP (`VM.tl`) → `onFrame` → CSS/WAAPI → `trasCuadro`. Cualquier excepción o `console.error` rompe el render.

- `VM.escena` → `{id, duracion, palabras:[{texto, rel_inicio, rel_fin}], texto, inicio?}`; `inicio` = segundo de la escena en el video (de tiempos.js).
- `VM.duracion`, `VM.fps` (30 por defecto) — duración de la escena (s) y cuadros por segundo.
- `VM.tl` — línea de tiempo GSAP maestra (en pausa, sin ticker). Todo tween lleva posición explícita (s, `VM.cue()`, `"<"`, `">"`). `null` si no hay GSAP. `gsap.globalTimeline` también queda posicionado en t.
- `VM.cue(texto, n=1)` → s relativo a la escena en que EMPIEZA la n-ésima aparición de la palabra o frase (sin mayúsculas/tildes/puntuación). No existe → 0 + aviso.
- `VM.fin(texto, n=1)` → s en que TERMINA la palabra/frase (para frases, la última palabra).
- `VM.palabra(i)` → palabra i (base 0) o `null`.
- Pulso de la música (opcional: carga `<script src="../pulsos.js"></script>` tras `tiempos.js`; lo escribe `.\vm.cmd musica <video>`): `VM.pulsos` → `[{t, fuerza, n}]` pulsos que caen en esta escena (t en s de la escena, ya redondeado al cuadro; fuerza 0–1); `VM.bpm`; `VM.alPulso(t, tolerancia?)` → el pulso más cercano a t (o t si ninguno queda a `tolerancia` s). Sin `pulsos.js` o con música sin pulso claro: lista vacía y `alPulso(t) = t`.
- `VM.onFrame(fn(t, dt))` — por cuadro (dt = 1/fps en render); idempotente: fija estado en función de t, nunca acumula.
- `VM.trasCuadro(fn(t, dt))` — igual pero al final del cuadro (tras GSAP/onFrame/CSS). Lo usan VM3D y VMSubtitulos; tú normalmente usas `onFrame`.
- `VM.aleatorio(semilla)` → `() => número ∈ [0,1)` reproducible.
- `VM.zona` → `{x_min, x_max, y_min, y_max}` (respaldo 60/890/290/1440; real desde `VM_ZONA`). CSS: `--zona-x-min/-x-max/-y-min/-y-max`. Texto centrado en x=540, ancho ≤700 (x 190…890), y 290…1440. Marca con `data-importante` lo que no pueda taparse. Compón el resto sobre todo el lienzo (centro vertical en y=960). `data-decorativo` excluye texto de fondo.
- Antes de `VM.listo()` puedes declarar `VM.eventos = {clic: [0.4, 1.2]}` para `sfx.en="evento:clic"` y `VM.reposos = [[2, 3]]` si todo queda inmóvil en ese intervalo. Tiempos locales en segundos.
- `VM.listo()` — marca la escena construida (espera `document.fonts.ready`, aplica t=0).

## 2. VM3D (`motor/vm-3d.js`, `window.VM3D`)

`VM3D.crear(op) → V`. Requiere `three.global.js` y `vm-runtime.js` antes. Crea `<canvas>` 1080×1920 como primer hijo de `#lienzo`
(o `op.canvas`: selector/elemento). Render WebGL en `VM.trasCuadro`; el texto nunca va en WebGL (usa rótulos/DOM).

### 2.1 `VM3D.crear({...})`
- `fondo` `{centro="#2a2621", borde="#07080a", x=.5, y=.5, radio=.65}` o `"#hex"` — degradado radial de fondo.
- `entorno` `{intensidad=1, tono="neutro"|"calido"|"frio"}` — reflejos de estudio procedurales (PMREM).
- `exposicion=1`, `tonos="neutral"|"aces"|"agx"|"ninguno"` (def. neutral), `sombras=true`, `fov=32`, `cerca=0.1`, `lejos=120`.
- `post` objeto `{apertura=0, maxDesenfoque=14, movimiento=0.5, bloom=0.35, umbral=0.9, vineta=0.35, grano=0.03, resolucion=1, muestras=4}` o `false` (render directo con MSAA, sin DOF/bloom/movimiento). Con post, el render promedia en la GPU las submuestras del desenfoque de movimiento (`__vm.seekMuestras`, una captura por cuadro); con `post: false` usa una captura por submuestra. Nada que hacer en la escena.
- V expone: `THREE, renderer, escena, camara, cam, post`.

### 2.2 Cámara
- `V.plano([clave,…], {deriva:{az,el,dist,fov} (por segundo), temblor:{amp=0.25 (grados), frec=0.8, semilla=3}})` — claves ordenadas por `t`; cada una hereda lo que no indique la anterior (la primera hereda de los defectos).
  Clave: `{t, mira:[x,y,z], az (órbita), el (elevación, +picado, se limita a ±89), dist, fov, rol (giro óptico), encuadre:[dx,dy] (px, lente descentrada), foco (distancia enfocada; def. = dist), apertura (desenfoque de fondo 0…1+), pos:[x,y,z] (alternativa a az/el/dist), curva}`.
  Corte seco dentro de una escena: una clave con `curva: "corte"` (la cámara se queda en la clave anterior y salta a esta en su `t`, llevado a la mitad entre dos cuadros; sin mezcla de planos ni arrastre del desenfoque). Para varios planos en una escena: `[{t:0,…}, {t:0.9,…}, {t:0.95, …, curva:"corte"}, {t:1.8,…}]`.
  `curva` (de LLEGADA a esa clave): ease de GSAP (`"power3.inOut"`, `"expo.inOut"`, `"back.out(2)"`…) o `"continua"` (Catmull-Rom) o `"lineal"`; def. `"power2.inOut"`. Defectos: `mira [0,0,0], az 0, el 12, dist 8`.
  El desenfoque por movimiento (`post.movimiento`) solo existe con `V.plano`.
- `V.cam` — estado `{mx,my,mz,az,el,dist,fov,rol,ex,ey,foco,apertura}` usado si NO hay `V.plano`: anímalo con `VM.tl.to(V.cam, {...}, t)`.
- `V.encajar(ancho, ocupa=0.75, fov=camara.fov)` → distancia para que `ancho` unidades ocupen esa fracción del ANCHO del cuadro 9:16 (fov 30: 3 u → dist≈14).
- `V.evaluarCamara(t)` → estado de cámara en t. `V.aPantalla(punto|Object3D, [dx,dy,dz]?)` → `{x, y, visible}` en px del lienzo.

### 2.3 Escena, luces, atmósfera
- `V.agregar(...objs)` → primer obj. `V.cuadro(fn(t))` — corre antes de colocar la cámara y renderizar. `V.previo(fn(t, estadoCam))` — con el cuadro ya posicionado, justo antes del render principal (renders auxiliares).
- `V.luces(preset, {objetivo:[0,0,0], alcance=5, intensidad=1, color})` → `{grupo, ambiente (Hemisphere), clave, relleno, contra, foco?}` (anima `.intensity/.position/.color`). Presets: `"estudio"|"producto"|"dramatica"|"contraluz"|"foco"` (por defecto estudio). `clave` proyecta sombra; `"foco"` añade SpotLight `res.foco` con sombra y la clave no sombrea. `color` solo tiñe la clave (y el foco).
- `V.niebla(color, cerca, lejos)` → Fog. `V.fondo({...})` — cambia el degradado.
- `V.halo({pos=[0,0,-3], color=0xffb070, tam=8, intensidad=1})` → Sprite aditivo (resplandor).
- `V.sombraContacto({ancho=3, fondo=2, opacidad=0.7, pos})` → sombra blanda bajo un objeto.
- `V.suelo({tam=60, color=0x15171c, soloSombra=true, opacidad=0.45, y=0, material})` → plano que recibe sombras (con `soloSombra:false` es un suelo mate visible).
- `V.polvo({n=160, caja=[9,14,8], centro, color=0xffe2b8, tam=5, opacidad=0.7, deriva=0.25, semilla=11})` → Points; motas que flotan y parpadean.

### 2.4 Materiales y piezas
- `V.material(tipo, extra)` → MeshPhysicalMaterial. Tipos: `acero, aluminio, cromo, oro, cobre, grafito, plastico (def.), mate, goma, vidrio, esmerilado, pcb, silicio, emisivo, ceramica`. `extra`: cualquier propiedad (`color, roughness, metalness, emissive, emissiveIntensity, map, transmission, side…`).
- `V.mezclarMaterial(destino, a, b, u)` — interpola color/metalness/roughness/transmisión/emisión/etc. (u 0…1); devuelve `destino`.
- `V.caja(ancho, alto, fondo, {radio=min*0.12, segmentos=4, material | materiales:[+x,-x,+y,-y,+z,-z], sombras})` → malla de caja redondeada.
- `V.placa(ancho, fondo, grosor, {radio, material})` → caja delgada horizontal.
- `V.cilindro(radio, alto, {bisel, segmentos=72, material})` → cilindro con canto redondeado (eje y).
- `V.disco(radio, grosor, {bisel, segmentos, material, materialCara})` → Group (moneda/oblea); `.userData.cuerpo`, `.userData.cara` (círculo texturable sobre la cara superior).
- `V.extruir(forma, {profundidad=0.2, bisel=0.04, material})` → malla extruida y centrada. `V.formaRedondeada(ancho, alto, radio)` → THREE.Shape.
- `V.textura(ancho, alto, (ctx,w,h)=>{…}, {repetir:[u,v], datos})` → CanvasTexture (sRGB salvo `datos:true`); se repinta al cargar las fuentes.
- `V.texturaViva(ancho, alto, (ctx,w,h,t)=>{…})` → CanvasTexture que se redibuja en cada cuadro (pantallas, medidores).
- `V.texturas.pcb() · .rejilla() · .oblea() · .madera() · .cepillado()` (opciones `{color, semilla, repetir…}`).
- `V.curva(nombre|fn)` → ease(u). `V.ruido(semilla)` → `t => [-1,1]`.

### 2.4b Texturas de imagen, HDRI y modelos glTF (locales; la carga la espera `VM.listo()`)
Rutas: `assets/…` se resuelve desde la raíz del proyecto; otras, relativas a la escena. Nunca red. Un fallo de carga da `console.error` con la ruta (y el render lo marca como error). Convenciones y licencias: `assets/texturas|hdri|modelos/LEEME.md`.
- `V.cargarTextura(ruta, {color=true, repetir:[x,y]|n, anisotropia=8})` → Texture (sRGB si `color`; `color:false` para normal, rugosidad, metal, AO…).
- `V.material(tipo, {mapa, mapaNormal, mapaRugosidad, mapaMetal, mapaAO, mapaRelieve (bump), mapaDesplazamiento, mapaEmision, mapaOpacidad, repetir, escalaNormal, relieve, intensidadAO})`: cada mapa acepta una ruta o una Texture. Con mapa de rugosidad/metal pon `roughness`/`metalness` en 1 (o usa `tipo: "pbr"`, que ya lo hace).
- `V.materialPBR("assets/texturas/ladrillo/", {mapas:["color","normal","rugosidad"], ext:"jpg"|{normal:"png"}, escala: 2|[x,y], …extra})` → lee `<carpeta>/<mapa>.<ext>` (o `<prefijo>_<mapa>.<ext>`). Mapas: `color, normal, rugosidad, metal, ao, relieve, emision, opacidad`; solo se piden los listados (no se sondea).
- `V.uvCaja(objeto, unidad=1)` → UV por caja (eje dominante de cada triángulo; `unidad` = unidades de mundo por repetición) para cajas, placas y suelos sin estirar la textura. Esfera/cilindro: usa `escala`.
- `V.entornoHDR("assets/hdri/x.hdr", {fondo: false|true|0…1 (desenfoque), intensidad=1, rotacion=0})` → `h`; `h.rotacion` (grados) es animable con `VM.tl.to(h, {rotacion: 90, …})`. PMREM una sola vez. `V.entornoEstudio()` vuelve al entorno procedural.
- `V.cargarModelo("assets/modelos/x.glb", {escala=1, apoyo:"suelo"|"centro"|null, centrar=true, sombras=true})` → Group usable de inmediato (se rellena al cargar). `.animar(nombre|índice|"todas", {t0, vel, bucle})` reproduce clips glTF como función de t. `.userData.animaciones` (nombres), `.userData.tamano`, `.listo`. Solo `.glb` (o `.gltf` con todo embebido), sin compresión Draco/Meshopt; requiere `THREE.GLTFLoader` en el bundle.
```js
const cielo = V.entornoHDR("assets/hdri/estudio_1k.hdr", { fondo: 0.2, intensidad: 1.1 });
const muro = V.agregar(V.caja(3, 4, 0.4, { material: V.materialPBR("assets/texturas/ladrillo/", { escala: 2 }) }));
V.uvCaja(muro, 1.5);                                         // baldosas de 1,5 unidades, sin estirar
const robot = V.agregar(V.cargarModelo("assets/modelos/robot.glb", { escala: 1.2 }));
robot.position.set(1, 0, 0.5);
robot.animar("caminar", { vel: 1 });                          // clip glTF → función de t
VM.tl.to(cielo, { rotacion: 45, duration: VM.duracion, ease: "none" }, 0);
VM.listo();                                                   // espera imágenes, HDRI y modelo antes del cuadro 0
```
Demo: `motor/pruebas/demo_texturas.html` (recursos sintéticos de `motor/pruebas/generar_recursos_prueba.py`).

### 2.5 Efectos (función cerrada de t)
- `V.particulas({n=60, origen, t0=0, forma="esquirla"|"cubo"|"esfera", material=oro, velocidad:[2,5], direccion:[0,1,0], cono=1 (0…1), gravedad:[0,-4,0], giro=6, tam:[0.04,0.12], vida=3, retraso=0, arrastre=0.8, semilla=13})` → InstancedMesh.
- `V.estallido({forma:"rect"|"disco", ancho=2, alto=2, radio=1, grosor=0.05, mapa (textura de la cara), material, materialBorde, colorBorde, t0=1, impacto:[0,0], fuerza=1.6, empuje=0.9, gravedad:[0,-5,0], giro=4, arrastre=0.9, retraso=0.05, patron:"radial"(def.)|"rejilla", anillos=5, sectores, celdas=10, semilla=5})` → malla fracturada (las piezas encajan exacto antes de t0; luego vuelan).
- `V.destello({t=0, pos, color=0xfff0d8, tam=6, dur=0.6, intensidad=3, luz=true (false = sin PointLight), luzIntensidad=60})` → función `intensidad(t)` (úsala p. ej. para subir `post.exposicion`).

### 2.6 Rótulos DOM anclados a 3D (clase `.vm3d-rotulo`, llevan `data-importante`; se limitan a `VM.zona`)
- `V.rotulo({texto, ancla (punto|Object3D), desplazamientoAncla:[dx,dy,dz], en:[x,y] (px destino) | desplazamiento:[160,-120] (px desde el ancla), lado:"auto"|"der"|"izq"|"arriba"|"abajo", desde=0, hasta=∞, clase ("pildora" = cápsula), color="#fff", grosor=3})` — etiqueta con línea guía y punto; aparece en `desde` y sale 0,25 s antes de `hasta`.
- `V.anillo({ancla, desplazamientoAncla, radio=90, color="#f2c25e", grosor=5, desde=0, hasta=∞})` — círculo de realce que se traza alrededor del ancla.

### 2.7 Post (`V.post`, animable con GSAP: `VM.tl.to(V.post, {bloom: 1, duration: .3}, t)`)
`apertura, foco (null = automático), maxDesenfoque (px), movimiento (obturador 0…1; 0 lo apaga), bloom, umbral, vineta, grano, exposicion`.

## 3. VMUtileria (`motor/vm-utileria.js`, `window.VMUtileria`): mundo low-poly nocturno para historias

Requiere vm-3d.js (y vm-subtitulos.js para `U.subtitulos`). El personaje mira a +z; su izquierda es +x.
`VMUtileria.crear(op) → U` crea `V` con ajustes de noche (fondo casi negro azulado, `entorno {intensidad .04, tono frio}`, `tonos aces`, `fov 38`, `lejos 420`, `post {bloom .55, umbral .72, vineta .55, grano .022, maxDesenfoque 12}`); `op` se mezcla encima (también `inicio`); con `op.V` envuelve un V ya creado (sin otro lienzo).
Base: `U.V, U.THREE, U.escena, U.camara` `U.inicio`, `U.tiempoHistoria(t)` = inicio + t.
- `U.alCuadro(fn(t), antes=false)` — hook por cuadro (`antes:true` lo pone primero). `U.hash(n, semilla)` → [0,1). `U.envolver(ctx, texto, anchoPx)` → líneas.
- `U.mat(color, {rugosidad=0.88, metal=0, emisivo, brillo=1, suave=false (false = flat shading), mapa, mapaEmision, doble, opacidad, reflejo=0.6, compartir=true})` → MeshStandardMaterial (con caché salvo mapas/`compartir:false`; `compartir:false` si animas su emisión). `U.malla(geo, mat, sombra=true)`. `U.cajaUV(w,h,d, metrosPorTile)` → geometría con UV a escala.
- `U.parpadeo({semilla=1, tasa=0.5, minimo=0.04, zumbido=0.05, paso=1/15})` → `f(t) ∈ [minimo,1]` (fluorescentes que fallan).

**Atmósfera**
- `U.cielo({arriba, horizonte, brillo, intensidadBrillo=.55, dirBrillo:[0,0,-1], estrellas=.6, luna:{dir,tam=14,color}|null, radio=380})` → cúpula que sigue a la cámara.
- `U.niebla(color, densidad=0.03)` → FogExp2. `U.ambiente({cielo, suelo, intensidad=.35})` → Hemisphere.
- `U.luna({dir:[-.5,.8,-.4], color, intensidad=.35, sombra=true, alcance=25, centro})` → DirectionalLight.
- `U.cono({alto=5, radioArriba=.12, radio=2.5, color, intensidad=.15})` → haz visible hacia -y. `U.charco({radio=3, color, intensidad=.25, pos})` → charco de luz en el suelo.

**Luminarias** (todas devuelven `{grupo, luz, nivel, parpadeo, …}`; `.nivel` = número o `f(t)` 0…4 (animable con GSAP sobre el objeto) y `.parpadeo` = `f(t)` o null multiplican luz, emisivos, halos, conos y charcos):
- `U.farola({pos, dir=0 (giro y°), altura=5.6, brazo=1.4, color=0xff9a4a, intensidad=55, alcance=24, angulo=52, penumbra=.65, sombra=true, cono=.11, halo=1, charco=0, nivel=1, parpadeo})` (+ `.punto()`).
- `U.fluorescente({pos=[0,3,0], dir, largo=1.3, color=0xd6ecff, intensidad=9, alcance=12, sombra=false, halo=.8, nivel, parpadeo})`.
- `U.foco({pos=[0,2,0], mira=[0,0,-5], color=0xfff1dc, intensidad=40, angulo=22, penumbra=.5, alcance=30, sombra=true, cono=.08, halo=.6, padre, nivel, parpadeo})` — linterna/faro (SpotLight).
- `U.bombilla({pos, color=0xffc27a, intensidad=4, alcance=8, halo=.6, sombra=false, visible=true, nivel, parpadeo})`.
- `U.pulsoPaso({periodo=1.1, color, intensidad=30, desde, hasta, mira, padre, angulo=40, fase=0})` → `{luz, nivel}`; foco que barre un interior.
- `U.luzPantalla(malla, {color, intensidad=1.2, alcance=2.5, distancia=.25})` → PointLight hijo de la malla.

**Personas**
- `U.figura({altura=1.75, ancho=1, piel=0xb08466, ropa:{torso,piernas,zapatos,mangas,detalle:{color,altura,brillo},cuello=true}, pelo:{estilo:"corto"|"largo"|"calvo"|"capucha", color}, cara:"simple"|"ojos"|"ninguna", prop:{piernas,brazos,cuello,torso,cabeza,hombros,manos,cadera (escalas)}, brillo=0, sombra=true, suave=true, contacto=.55 (sombra bajo los pies), nombre, lados=12})` → `f`: `f.raiz` (Group en el suelo; mueve/gira esto), `f.cuerpo/cadera/torso/cuello/cabeza` (Groups, rotables), `f.brazos.I|D {hombro,codo,muneca,dedos}`, `f.piernas.I|D {pierna,rodilla,tobillo}`, `f.altura`, `f.escala`.
  - `f.pose(pose)` → f. Pose = objeto con claves (grados; todas opcionales): `y` (m, baja la cadera), `cadera,torso,cuello,cabeza:[x,y,z]`, `hombroI/D:[x,y,z]`, `codoI/D` (n), `munecaI/D:[x,y,z]`, `dedosI/D` (n), `piernaI/D:[x,y,z]`, `rodillaI/D`, `tobilloI/D` (n).
  - `f.colocar([x,y,z], giroY°)`. `f.caminar(t, {puntos:[[x,z],…], t0=0, velocidad=1.25, zancada=1.35, y=0, arranque=.35, extra})` → `{d, total, llegado}`; posiciona y orienta a `raiz` y aplica pose de marcha (arranque/frenado suaves); llámalo cada cuadro.
- `U.poses.base() · de_pie(t) · caminar(fase, amp=1) · sentado() · encogido() · alzarBrazo(lado "I"|"D"|"der", u) · acecho(t) · mezclar(a,b,u) · sumar(a,b)` → poses (para `f.pose`).
- `U.presencia({altura=2.7, color=0xcdd0cf, brillo=.14, ojos=0xfff0d0, intensidadOjos=3, delgadez=.55, prop, contacto=.4})` → figura de proporciones imposibles (mismo API que figura) + `f.ojos` (`{nivel, parpadeo}`).
- `U.mano({lado:"der"|"izq", piel, manga, escala=1, manga_largo=.32, sombras=true})` → `M {grupo, dedos, palma, pose(p), cerrar(u), agarre(u), soltarUnoAUno(k)}`; muñeca en el origen, dedos +y, palma +z. `M.pose({pulgar|indice|medio|anular|menique: número 0…1 o [a,b,c] grados, abre, pulgarBase:[a,b,c]})`.
- `U.manosPOV({telefono (resultado de U.telefono), piel, manga, rodillas (color|null), distancia=.36, bajada=.055, inclinacion=18, respiracion=1})` → `{grupo, soporte, der, izq, telefono?, sostener(mano, u)}`; manos pegadas a la cámara.

**Utilería con texto legible (texturas vivas)** — devuelven grupos; tú los colocas y añades (`U.escena.add(x.grupo)`):
- `U.pantalla(ancho, alto, (ctx,w,h,t)=>{…}, {res=900, brillo=1.25, luz})` → `{malla, textura, material}`.
- `U.telefono({ancho=.074, alto=.155, grosor=.009, color, modo:"bloqueo"|"chat"|"llamada", fecha, hora (texto o t=>texto), notificacion:{t,app,titulo,texto,colorIcono}, mensajes:[{t,de:"yo"|otro,texto}], contacto, estado, dibujar:(ctx,w,h,t)=>{}, brillo=1.3, luz})` → `{grupo, pantalla, ancho, alto, opciones}`.
- `U.contador({valor: t=>segundos (def. 180-t), formato:"mm:ss"|"hh:mm"|"ss", texto: t=>string, color="#ff3b26", ancho=.42, alto=.16, brillo, luz})` → `{grupo, pantalla, opciones}` (7 segmentos). Helpers: `U.sieteSegmentos`, `U.formatear(seg, formato)`.
- `U.panelLED({lineas: [..] | t=>[..], color (texto|fn), ancho=1, alto=.34, columnas=104, filas=36, fuente="Silkscreen", tam=16, brillo, luz})` → `{grupo, pantalla, opciones}`; `opciones.lineas/color` se pueden cambiar por plano.
- `U.cartel({texto, fuente="Permanent Marker", tam=120, fondo:"carton"|"papel"|"metal"|"rojo", ancho=.6, alto=.42, color="#1b1712", cinta=true, inclinacion=0})` → `{malla, grupo}`.
- `U.monitor({camara:{pos,mira,fov}, etiqueta="CAM 02", hora: t=>texto, ancho=.64, alto=.48, res:[640,480], tinte, brillo, marco=true, exposicion=2.4})` → `{grupo, camara, ponerCamara(c), pantalla}`; cámara de seguridad real.

**Decorados** (devuelven `{grupo, …}` y ya se añaden a la escena; eje de avance = -z desde `inicio`)
- `U.calle({largo=70, ancho=7.5, acera=2.6, inicio=12, farolas:{cada=13, lados:[1], desfase=0, sombras=3, opciones, parpadeo:i=>f(t)}|null, edificios=true, alturaEdificios=16, ventanas=.05, semilla=3, colorAcera, mojado=.35})` → `{grupo, farolas[], edificios[]}`.
- `U.carretera({largo=160, ancho=9, inicio=20, guardarrail=true, postes=true, arboles=true, farolas:{cada=25, opciones}|null, semilla=9})` → `{grupo, farolas[], bosque?}`.
- `U.bosque({centro, radio=30, n=140, claro=4, semilla=12, color, tronco, alargado=false, largo=60, alto:[5,11]})` → `{grupo}`. `U.agua({tam=60, color, y=0, centro, olas=.06})` → `{malla}`.
- `U.marquesina({pos, dir, ancho=3.4, fondo=1.4, alto=2.5, panel (opciones de panelLED), intensidadTubo, parpadeoTubo, color})` → `{grupo, tubo, banco, panel?}`.
- `U.coche({pos, dir, color, faros=true, traseras=true, intensidadFaros=60, sombraFaros=true})` → `{grupo, faros[]}`.
- `U.interiorCoche({pos, dir, color, pantallaTablero=true, conductor:false|opcionesFigura, faros})` → `{grupo, tablero, volante, espejo, pantalla?, instrumentos, faros?, luzTablero, conductor?}`; origen = centro del habitáculo a la altura del suelo.
- `U.habitacion({pos, ancho=4.2, fondo=4.6, alto=2.6, colorPared, ventana:{pared:"der"|"izq", ancho, alto, y, z}|null, puerta:{pared:"fondo", x, abierta (grados)}|null, cama=true, mesa=true, lampara=true})` → `{grupo, puerta (bisagra), cama?, mesa?, lampara?}`.
- `U.pasillo({pos, largo=18, ancho=2.2, alto=2.7, puertas=5, tubos=4, colorPared, numeros=301, salida=true, parpadeo: i=>f(t)})` → `{grupo, tubos[], puertas[], salida?}`.
- Piezas sueltas: `U.suelo(ancho, largo, {color, y, tile=4, material})` → malla; `U.edificio(w,h,d, semilla, encendidas, color)` → malla; `U.texturas.asfalto|carriles|ventanas|baldosas|madera|pared`.

**Interfaz DOM**
- `U.decisionAB({a:{texto, camara:{pos,mira,fov}, miniatura:(ctx,w,h,t)=>{}}, b:{…}, t0=0, tA=.6, tB=1.6, tFin=∞, y=560, alto=300, sep=40, colorA, colorB, oscurecer=.62, ganadora:"A"|"B"|null})` → `{tarjetas, velo}`; tarjetas de 700 px centradas.
- `U.subtitulos(opVMSubtitulos)` → `VMSubtitulos.crear` con preajuste de historias (`y 318, ancho 700, fuente Poppins, tamano 62, interlineado 1.36, peso 600, pesoActivo 700, colorPrevio gris, velo, entrada {desenfoque 9, dur .18}`). Si una escena lo usa, el video va con `"subtitulos": {"activo": false}`.

## 4. VMMundo (`motor/vm-mundo.js`): mundo compartido entre planos

Cargar tras vm-utileria.js, luego `mundo.js` del video. Reglas: las piezas no dependen del plano; lo que avanza solo en el mundo usa `tv`, no `t`.
- `VMMundo.definir({nombre, crear:{…opciones de VMUtileria.crear}, orden:["escena_01",…] (def. alfabético), inicios:{escena_01: 0} (si no hay tiempos.js), inicial:{…estado}, cambios:{escena_04:{…}} (lo que ese plano deja cambiado, se acumula), piezas:{id:(U, M)=>objeto}, animar(M, tv, t)})`. `animar` corre cada cuadro antes del resto (`U.alCuadro(..., true)`). Llamarlo dos veces avisa y vale el último.
- `VMMundo.montar({piezas:[ids] (def. todas), crear:{…}, inicio}) → M` (lanza si falta `mundo.js` o vm-utileria). `crear` se fusiona en profundidad sobre el del mundo.
  - `M.U, M.V, M.THREE, M.plano` (id de escena), `M.inicio`, `M.nombre`, `M.tv(t)` = inicio + t (tiempo de historia).
  - `M.estado` — estado al EMPEZAR el plano (`inicial` + cambios de planos anteriores); `M.estadoFinal` — incluye los `cambios` del plano actual.
  - `M.<id>` — valor devuelto por cada pieza (`true` si no devuelve nada). `M.usar(id)` → construye (una vez) la pieza y la devuelve; úsalo para dependencias (error si es circular o no existe).
- El plano usa `M.V.plano([...])`, `VM.onFrame(t => M.tu.pose(...))` y `VM.listo()`.
- **Mundo modular** (opcional; el `mundo.js` único sigue valiendo): `escenas/mundo/base.js` con `VMMundo.definir({nombre, crear, orden, inicial, cambios, animar, …luces comunes})` + un archivo por personaje o decorado, `escenas/mundo/<pieza>.js`, con `VMMundo.pieza("tu", (U, M) => …)` o `VMMundo.ampliar({piezas, cambios, inicial, animar})`. `pieza`/`ampliar` se fusionan con lo definido (`cambios` e `inicial` en profundidad; varios `animar` se encadenan en orden de carga) y valen antes o después de `definir`. Cada escena carga `base.js` y solo los archivos de las piezas que monta; pedir una pieza sin cargar su archivo lanza un error que la nombra. `definir` dos veces avisa y fusiona. Ver qué escenas usa cada pieza: `.m.cmd piezas <video>`. Prueba: `node motor/pruebas/prueba_mundo.js`.

## 4b. VMBiblioteca (`motor/vm-biblioteca.js`): piezas reutilizables entre videos

Piezas hechas por código en `biblioteca/piezas/<id>.js` (persona, auto, …): antes de construir una pieza del mundo, `.\vm.cmd biblioteca buscar <texto>` y `info <id>` (API de la pieza). Convenciones (1 u = 1 m, origen en el apoyo, frente +z, determinismo, tema): `biblioteca/LEEME.md`.
- Persona: `persona.js` es un despachador de estilos de arte (`estilo: "realista"` por defecto, `persona_realista.js`); carga los dos (`requiere` lista lo que hay que cargar) y usa siempre `crear("persona", …)`: el contrato de api común está en la cabecera de `persona.js`.
- Carga, tras `vm-3d.js` (y `vm-utileria.js`/`vm-acciones.js` si la pieza los pide, p. ej. persona): `<script src="../../../motor/vm-biblioteca.js">` y una línea por pieza: `<script src="../../../biblioteca/piezas/<id>.js">`. La caché de render incluye esos archivos.
- `VMBiblioteca.crear(id, {en: V|U|M, tema, preset, agregar=true, …parámetros})` → Group (apoyo en el suelo, frente +z, ya en la escena); `grupo.api` = controles de la pieza (`api.grupo` = el Group). `en` se omite tras `VMBiblioteca.contexto(V, {tema})`.
- Tema: `"estudio"` (estudio PBR, por defecto) · `"nocturno"` (low-poly facetado, paleta apagada, emisivos fuertes) · la paleta del video (`estilo.paleta` de instrucciones.json, lista de `"#hex"`: oscuro, claro y medios → primario, acento, secundario) · objeto parcial `{base, paleta:{…}}`. `VMBiblioteca.tema(x)` lo resuelve; `VMBiblioteca.escenario(V, tema, {suelo, luces, rejilla})` arma un plató neutro (fondo, niebla, luces, suelo).
- En el mundo de un video: `escenas/mundo/<pieza>.js` = `VMBiblioteca.mundo("tu", "persona", {preset: "oficinista", tema})`; `M.tu` = api.
```js
VMBiblioteca.contexto(V, { tema: "estudio" });                  // o la paleta del video: ["#0B132B", "#3A86FF", …]
const p = VMBiblioteca.crear("persona", { preset: "estudiante", piel: 3 }).api;   // VMAcciones la acepta tal cual
// persona: cara (`cara{}`, `expresar`, visemas al hablar), manos (`mano`, `agarrar`), IK (`manoA`/`pieA`) e
// interacciones (`teclear`, `alVolante`, `montado`, `pasearPerro`…): ver `.\vm.cmd biblioteca info persona`
const a = VMBiblioteca.crear("auto", { variante: "suv", color: 1 }).api;
a.grupo.position.set(-1.5, 0, 0);
p.colocar([3, 0, 2], -60);
const c = VMAcciones.caminar(p, { hasta: a.aMundo(a.medidas.puerta.I), t0: 0.3 });
VM.tl.to(a, { puertaI: 62, faros: 1, duration: 0.8 }, c.t1 + 0.3);   // animables: distancia, direccion, faros, freno…
p.hablar({ desde: c.t1 + 1, palabras: true });                    // boca según las palabras de la voz
const otro = VMBiblioteca.crear("auto", { variante: "hatchback", faros: 1 }).api;
otro.recorrer({ puntos: [[-12, -6], [0, -6.5], [12, -4]], velocidad: 7 });   // ruedas y dirección solas
```
Demo: `motor/pruebas/demo_biblioteca.html` (`?tema=nocturno`).
- Siembra (`vegetacion`, variante `campo`; también la usan `bioma`, `parcela` y `pueblo`): `{suelo: api de terreno|bioma (las plantas nacen de su superficie, siguen su normal y respetan agua y zonas planas), especies: [ids o capas {especie, densidad, escala, parche, mascara, hileras, puntos, agua, alcance}], area: {radio|ancho,fondo|poligono, centro}, mascara(x, z) → 0…1, evitar: [huellas {centro, radio|rect, rumbo} sin plantas: casas, calles], foco: [x, z] (el detalle y la densidad completa van cerca), alcance: m (más allá se achica y toma el color del suelo)}`; con `suelo` el grupo se deja en el origen (coordenadas del mundo). Detalle de cada opción: `biblioteca/piezas/vegetacion.js` (cabecera).
- Lugar plano barato → `entorno` (suelo infinito, cielo, niebla, luz y fondo lejano, sin relieve; `suelo: false`/`mar: false` apagan su piso y su mar si otra pieza pone el suyo; `api.nivelMar`, `api.coloresSuelo`, `api.focoSombras([x, z])`). En exteriores el borde se tapa con geometría, no con niebla: suelo lejano de 2000 km y relieve lejano real dibujados antes que la escena con su propia profundidad; la atmósfera es bruma física (`bruma: "claro"|"calima"|"neblina"|"niebla"`, `visibilidad` en km; la niebla de la escena queda con `near = -altura de escala` y `far = visibilidad`, y near < 0 activa la bruma física en todos los materiales). Paisaje con relieve (colinas, dunas, costa con olas, río) → `bioma` (terreno + vegetación sobre `entorno`; `terreno` sin vegetación): `api.olaEn(x, z, t)` da el oleaje que ven los barcos de `flota`. Una pieza de lugar (ciudad, pueblo, calle…) se monta SOBRE el entorno, con su `alcance`.
- Metadato de pieza `"plato"` (en `/*META*/`): `"espacio"` = la hoja (`biblioteca hoja`) sin piso y con fondo negro (astros); `"lugar"` = la hoja se monta sobre `entorno` (día; de noche con `--tema nocturno`) con el alcance a la escala de la pieza (pista, aeropuerto). Sin `plato`: plató neutro con piso y rejilla.

## 5. VMSubtitulos (`motor/vm-subtitulos.js`): subtítulos dentro de la escena

`VMSubtitulos.crear(op) → sub` (`sub.el`, `sub.alto`, `sub.bloques`, `sub.actualizar(t)`); se actualiza solo vía `VM.trasCuadro`. Usa `VM.escena.palabras` (o `textoDemo`/`ppsDemo=3.1` si no hay tiempos). El bloque se centra en x=540 con ancho ≤700 y lleva `data-importante`.
Opciones y defaults: `y=300` (se fuerza ≥ `VM.zona.y_min`+4), `ancho=700` (máx. 700), `fuente="Figtree"`, `tamano=70`, `interlineado=1.18`, `peso=500`, `pesoActivo=760`, `color="#ffffff"` (palabra activa), `colorPrevio="rgba(190,186,214,0.62)"` (dichas), `mayusculas=false`, `sombra=true` (o una cadena `text-shadow` propia), `espaciado=0` (em), `maxPalabras=6`, `maxLineas=2`, `pausa=0.35` (corte de bloque), `velo=true`, `clave="auto"|[textos o índices]|(texto,i)=>bool`, `colorClave` (def. sin definir = no se marca nada), `entrada:{desenfoque=8, dur=0.18}` (opcional).
- Fuentes de un solo peso (p. ej. Instrument Serif): `peso` y `pesoActivo` en 400; la palabra activa se distingue por color (no hay negrita sintética). Las serif de ojo pequeño van más grandes (84–90 px).
- La opción `caja` está DESHABILITADA (se ignora y avisa): nunca hay cajas de selección ni asas. Las palabras clave solo se resaltan con `colorClave`.
- Los subtítulos van como texto con contorno, nunca dentro de cajas, recuadros ni pastillas (para destacar, color o peso).

## 5b. VMMockup (`motor/vm-mockup.js`): dispositivos con capturas reales (lanzamientos de apps y webs)

Carga después de `gsap.min.js` y `vm-runtime.js`. Capturas de `vm web` en `../fuente_web/` (escritorio 1440×900, móvil 390×844, `*_completa.jpg` para desplazarse, `seccion_NN.jpg`, `logo.png`, colores y textos en `marca.json`).
- `VMMockup.dispositivo({tipo:"telefono"|"navegador"|"notebook", imagen, dibujar:(ctx,w,h)=>{}, altoDibujo=1, ancho=500|940|960, x=540, y=960, url, tema:"oscuro"|"claro", brillo=true, sombra=true, importante=false, padre})` → `{el, img, pantalla:{ancho,alto}, scroll (animable), scrollMax, punto(fx,fy)→{x,y}}`. Anima `el` con GSAP (`x, y, scale, rotationX/Y` + `transformPerspective:1600`) y `scroll` con `VM.tl.to(m, {scroll: px, duration}, t)`.
- `VMMockup.cursor({x, y, escala=1.4, color, contorno})` → `{el, clic(t)}`; mueve `el` con `VM.tl.to(el, {x, y}, t)`.
- `VMMockup.toque({x, y})` → `{el, en(t)}` (dedo para móvil).
- `VMMockup.listo()` → Promise: **termina la escena con `VMMockup.listo().then(() => VM.listo())`** (las imágenes deben estar decodificadas).
- Estado inicial con `VM.tl.set(el, {...}, 0)`, nunca `gsap.set` (el runtime lo revierte al buscar t = 0). `punto()` mide el DOM: llámalo dentro de `listo().then`.

## 5c. Acciones con física (`motor/vm-acciones.js`, `window.VMAcciones`)

Se carga tras `vm-utileria.js`. Cada acción se registra una vez (t0 en s de la escena), devuelve `{t1,…}` para encadenar y es función pura de t (saltar a cualquier instante da la misma pose). Opciones comunes: `t0`, `peso` (`"liviano"|"normal"|"pesado"` o factor): alarga anticipación y asentamiento. Las acciones de una figura se encadenan **en orden cronológico** (cada una parte donde terminó la anterior); desde la primera, VMAcciones controla esa figura (no mezcles `f.caminar`/`f.pose`). Posiciones `[x,z]` o `[x,y,z]`; los objetos van sueltos en la escena (sin padre rotado).
- `saltar(f, {t0, altura=.45 (subida del centro de masa), distancia=0, direccion=0° (relativa a hacia dónde mira), peso})` → `{t1, tDespegue, tAterrizaje}`: flexión+brazos atrás → empuje con puntera → parábola (T=2√(2h/g)) con piernas recogidas → absorbe → recupera. Pies fijos hasta el despegue y desde el aterrizaje.
- `caminar(f, {desde?, hasta | recorrido:[[x,z],…], t0, t1? | velocidad})` / `correr(...)` → `{t1}`: pisadas fijas en el suelo (paso = distancia/nº de pasos entero, sin patinar), brazos opuestos, inclinación al arrancar/frenar; `correr` con fase de vuelo. Curvas suaves; sin `desde` parte de donde está.
- `sentarse(f, {t0, asiento: Object3D | [x,y,z] (centro de la superficie)})` y `levantarse(f, {t0})`: la figura debe estar **de espaldas al asiento a ~0,35–0,45 m** (avisa si no); tronco adelante antes de bajar, pies fijos.
- `tomar(f, objeto, {t0, mano:"izq"|"der" (def.: la más cercana), peso, pesoObjeto})` → mira, extiende (IK de 2 huesos con el esqueleto real), cierra los dedos y desde ahí el objeto sigue a la mano (queda en pose de acarreo ante el pecho, también al caminar). Se agacha/inclina solo lo necesario. `dejar(f, objeto, {en:[x,y,z] (centro final), t0})` lo apoya donde se indica; `soltar(f, objeto, {t0, suelo, rebote})` abre la mano y cae.
- `lanzar(f, objeto, {hacia, t0, suelo, rebote})` (tras `tomar`): brazo atrás + giro del tronco → latigazo → suelta; sale con la velocidad de la mano, parábola hacia `hacia` (punto u objeto).
- `caer(objeto, {desde?, suelo=0 (altura de la superficie), t0, rebote: número | "goma"|"pelota"|"madera"|"metal"|"vidrio"|"piedra"|"tela", velocidad?})` → `{t1 (reposo), tImpacto}`: caída acelerada, rebotes amortiguados, queda apoyado.
- `mirar(f, punto | fn(t) | Object3D | null, {t0})`: cabeza primero (tope ±62°), el torso la sigue (±38°); `null` vuelve al frente.
- `construir(piezas, {t0, t1, orden?, modo:"caer"|"deslizar"|"crecer", caida=1.2})`: piezas 3D o elementos DOM; por defecto de abajo hacia arriba (por la base); con `orden` avisa si una pieza va antes de su apoyo.
- `anticipar(objetivo, {propiedad|[…] ("x", "position.y", "rotation.z"…), hacia, desde?, t0, peso, antici=.16})`: retroceso proporcional → empuje con sobrepaso → asentamiento (GSAP sobre `VM.tl`; DOM y 3D).
Límites: brazos con codo solo hacia delante y sin pivote del codo (la armada del lanzamiento es con el brazo atrás, no sobre la cabeza); `tomar` con la figura quieta y objetos a ≤ ~0,35 m de los pies si están en el suelo (si no, `caminar` antes; avisa); caminar/correr siguen el recorrido con pies fijos solo en tramos casi rectos; la mano es una pieza rígida (no envuelve formas); `lanzar` no gira el objeto. Prueba: `motor/pruebas/acciones.html?caso=caminar|salto|sentar|tomar|lanzar|caer|construir|mirar|anticipar&dur=N`.
```js
const f = U.figura({ altura: 1.75 }); f.colocar([-2, 0, 0], 90);   // mira a +x
const a = VMAcciones.caminar(f, { hasta: [0.5, 0], t0: 0.3 });
const b = VMAcciones.tomar(f, pelota, { t0: a.t1 + 0.2 });
const c = VMAcciones.lanzar(f, pelota, { hacia: [4, 0.5, 0], t0: b.t1 + 0.3, rebote: "goma" });
VMAcciones.saltar(f, { t0: c.t1 + 0.4, altura: 0.5, distancia: 1 });
```

## 6. Esqueleto mínimo de una escena 3D (`videos/<video>/escenas/escena_NN.html`)

```html
<!doctype html>
<html lang="es" data-escena="escena_01">
<head><meta charset="utf-8">
  <link rel="stylesheet" href="../../../motor/base.css"><link rel="stylesheet" href="../../../assets/fonts/fuentes.css">
  <style>#lienzo{background:#07080a}</style></head>
<body><div id="lienzo"></div>
  <script src="../tiempos.js"></script>
  <script src="../../../motor/vendor/gsap.min.js"></script>
  <script src="../../../motor/vendor/three.global.js"></script>
  <script src="../../../motor/vm-runtime.js"></script>
  <script src="../../../motor/vm-3d.js"></script>
  <script src="../../../motor/vm-subtitulos.js"></script>  <!-- solo si el estilo dibuja subtítulos en escena -->
  <!-- <script src="../../../motor/vm-utileria.js"></script><script src="../../../motor/vm-acciones.js"></script>  opcional: acciones con física (§5c) -->
  <script>
    const T = VM.duracion, hayVoz = VM.escena.palabras.length > 0;
    const cue = (p, def) => (hayVoz ? VM.cue(p) : def);   // sin tiempos: segundo fijo
    const V = VM3D.crear({ fondo: { centro: "#2b241d", borde: "#060709" }, fov: 30, post: { bloom: 0.5, apertura: 0.3 } });
    V.luces("producto", { alcance: 3.5 });
    const pieza = V.agregar(V.caja(2.4, 0.3, 2.4, { radio: 0.08, material: V.material("acero") }));
    V.sombraContacto({ ancho: 4, fondo: 4 });
    V.plano([
      { t: 0, mira: [0, 0.2, 0], az: 30, el: 35, dist: V.encajar(2.4, 0.7), encuadre: [0, 90] },
      { t: T, az: -10, el: 30, curva: "continua" },
    ], { temblor: { amp: 0.18 } });
    VM.tl.to(pieza.position, { y: 0.8, duration: 0.5, ease: "back.out(2)" }, cue("palabra", 1.2));
    VM.listo();                                            // obligatorio
  </script>
</body></html>
```

Con mundo compartido: tras `vm-3d.js` carga `vm-subtitulos.js`, `vm-utileria.js`, `vm-mundo.js`, `mundo.js`; usa `const M = VMMundo.montar({piezas:[…]}); const V = M.V;` en vez de `VM3D.crear`.

## 7. Resortes (`motor/vm-resorte.js`)

Cárgalo después de GSAP. `R(nombre)` devuelve un resorte del repertorio (`titular`, `tarjeta`, `interruptor`, `latigazo`, `dolly`, `extrusion`, `caida`, `rebote`, `cinta`, `punto`, `rodillo`, `estallido`, `morfismo`, `cierre`) y `resorte({rigidez, amortiguacion, masa, tolerancia})` uno a medida: `{ease, duracion, valor(s), rigidez, amortiguacion, masa}`. Uso: `VM.tl.to(el, {x: 0, duration: r.duracion, ease: r.ease}, t)`; `tras(r, t)` da el instante de asentamiento. También `bezier(x1, y1, x2, y2)` y `ZAMBULLIDA` (acelera hasta cortar). Define los globales `R`, `resorte`, `tras`, `bezier` y `ZAMBULLIDA`: no los redeclares en una escena. Cuándo usar cada curva y cuánto debe durar: skill `motion-graphics`.


## 8. Bocetos de storyboard (`motor/vm-boceto.js`, `window.VMBoceto`)

Solo para `storyboard/escena_NN.html`: dibujo 2D a línea (SVG) de la composición, sin Three.js. Carga
`base.css`, `fuentes.css`, `gsap.min.js`, `vm-runtime.js` y `vm-boceto.js`; termina con `VM.listo()`.
Coordenadas en px del lienzo 1080×1920; la `y` de figuras y objetos es el suelo. Métodos encadenables:

- `VMBoceto.crear({plano, tipo, angulo, camara, fondo})` → `B`: cabecera con plano, escala, ángulo y cámara.
- `B.horizonte(y, {nombre, punteado})`.
- `B.luz({x, y, nombre, hacia: [x, y], color})`: fuente con cono. **Declárala antes que figuras y objetos**: sus
  sombras se proyectan lejos de la luz más cercana.
- `B.figura({x, y, alto, nombre, pose, mira, color})`: pose `pie | camina | sentado | agachado | brazos_arriba`;
  `mira` `der | izq`.
- `B.objeto({x, y, w, h, nombre, forma: "caja" | "circulo", d, relleno, color})`: `d` = silueta SVG libre.
- `B.encuadreInicial({x, y, w, h}, etiqueta)`: rectángulo rojo punteado donde empieza la cámara si se mueve.
- `B.flecha([x, y], [x, y], etiqueta, {camara})`: acción (tinta) o movimiento de cámara (rojo).
- `B.texto(txt, {x, y, tam})`: texto en pantalla del video final, en caja punteada.
- `B.nota(txt)`: nota de dirección al pie (luz, ritmo, sonido).

## 9. VMMotion (`motor/vm-motion.js`, `window.VMMotion`): kit de motion graphics

**Fluidez.** Para un movimiento que arranca y acaba en reposo, `curva:"suave"` tiene
velocidad y aceleración nulas en ambos extremos. `"impulso"` adelanta el pico de velocidad al primer tercio.
En GSAP pasa la función `ease: VMMotion.curva("impulso")`.

Para atravesar varias posiciones sin frenar en cada una, usa `M.pista(el, claves, {continua:true})`
o `E.camara(claves, {continua:true})` con `M = VMMotion`. El modo continuo interpola por canal
con Hermite cúbico y pendientes compartidas en unidades por segundo. El zoom se interpola en log.
No sobrepasa las posiciones de cada eje. Al invertir un eje solo se frena ese eje. El primer y
último punto tienen velocidad cero. Una clave con `parar:true` fuerza reposo al llegar.
Para sostenerlo repite la posición más tarde. Un salto, una curva explícita o una costura
separan las cadenas. En cámara usa `deriva:false` en el escenario para mantener pausas fijas.
El siguiente tramo debe empezar cuando termina el anterior, sin solapar los viajes.

```js
M.pista(ficha, [{t:0, x:-300}, {t:.4, x:0, y:-60}, {t:.9, x:280, y:0}], {continua:true});
E.camara([{en:0, x:540, y:960, zoom:1}, {en:.2, dur:.4, x:620, zoom:1.3},
          {en:.6, dur:.5, x:780, zoom:2}], {continua:true});
```

El cursor de `M.ui.cursor` llega en `t` y limita `dur` al tiempo desde la clave anterior.
Usa `suave` por defecto. La clave de destino admite `arco` (0,14 por defecto,
0 para una guía recta, negativo para invertir el lado).
Comparación visual reproducible en `motor/pruebas/fluidez.html`.

Carga tras `gsap.min.js` y `vm-runtime.js` (y `vm-mockup.js` si hay dispositivos). Un solo `VM.onFrame` interno evalúa todo en función de t. Ejemplos: `estilos/motion/componentes/`; uso: `estilos/motion/SKILL.md`. Curvas por nombre GSAP o del kit: `entrada` expo.out · `salida` power4.in · `enfasis` back.out(1.5) · `camara` power3.inOut · `latigo` power4.inOut · `llegada` power4.out · `partida` power4.in.
**Mide después de `document.fonts.ready`** (`ajustar`, `E.punto`) y llama `VM.listo()` dentro de ese `then`. Un elemento con pista no se anima además con GSAP (pista fija `transform`, y `opacity` si alguna clave trae `o`).

- `tokens({fondo, tinta, acento, acento2?, ok?, fuente="Inter", mono="Geist Mono"}) → K`; `K.aplicar()` publica variables CSS (`--m-fondo/-tinta/-acento/-acento2/-tenue/-superficie/-linea/-heroe/-apoyo…`) y clases `.m-heroe` (190 px, 800, −0,05 em) `.m-titulo` (132) `.m-apoyo` (54; 3,5:1) `.m-micro` (30, mono) `.m-tarjeta` `.m-pildora`; `<em>` = palabra clave en acento sólido. `K.color/tipo/reticula/radio/sombra/dur/curva` (dur: entrada .42, salida .24, latigo .34, camara .7, escalonado 3 cuadros, pausa .45, cierre 2.8). acento2 por defecto = acento girado −62°.
- `escenario({deriva={zoom:.035/s, x:4, y:−10 px/s}|false, desenfoque=1}) → E`: mundo mayor que el cuadro + cámara virtual.
  - `E.colocar(el, x, y)` centra el elemento en (x, y) del mundo (clase `.m-centro`). En reposo la cámara mira (540, 960) en 9:16 o (960, 540) en 16:9 con zoom 1. El kit adapta cámara, fondos y `K.reticula` al lienzo. Recompón las posiciones de autor. Para la vista previa horizontal añade `data-ancho="1920" data-alto="1080"` al html y fija 1920×1080 en body y #lienzo.
  - `E.camara([{en, dur, x, y, zoom, r, rx, ry, a: el|{x,y}, fx, fy, ox, oy, curva}])`: claves de viaje (la primera, `en: 0`, es el estado inicial). `a` encuadra un elemento (fracción fx, fy de su caja); entre claves la cámara deriva sola. Zoom geométrico; desenfoque direccional automático por velocidad (no afecta a `.m-portador`; un salto de > 520 px en un cuadro se toma como corte, sin estela).
  - Costuras con la escena vecina (se unen por corte): `E.salida({tipo, dir, dur, dist, hacia, factor, color, desde, radio0})` al final y `E.entrada({...})` al principio. `barrido` (dir = hacia dónde viaja el contenido; dist en anchos; power4.in → power4.out, misma dir y dur a ambos lados), `zoom` (factor 3: zambullida hacia `hacia` / llegada desde lejos), `color` (zoom suave 1,1 con cambio de fondo), `portador` (disco de `color` que nace en `desde` y cubre el cuadro / agujero que se abre en `hacia`), `corte`.
  - Claves de cámara: además de `x, y, zoom, r`, aceptan `rx`, `ry` (inclinación, grados) y `persp` (px; 2200 en reposo, 1100–1400 = lente más angular). Una clave con `dur: 0` es un corte dentro del plano (sin estela).
  - `E.plano(nombre, {en, a, ...}) → E` (encadenable; suma claves ya afinadas a las de `E.camara`): `empuje` (`factor=2.4`, 0,2 s + asentamiento) · `punetazo` (corte seco de escala ×1,32 sobre el pulso) · `retroceso` (`zoom=1`, vuelve al horizonte) · `picado` (`angulo=62`, `zoom`, `dur=1.1`; cae desde lejos y frena en colchón) · `inclinacion` (`angulo=58`; nace acostado y se endereza) · `orbita` (`angulo=-30`, `factor`, `vuelve`: segundo de regreso) · `rasante` (`desde`, `hasta`, `angulo=54`, `zoom=1.7`) · `holandes` (`angulo=-7`) · `despiece` (`rx=52`, `r=-28`; las piezas suben con la clave `z` de su pista) · `latigo` · `nivelar`. Lista: `E.planos`. Ejemplo: `estilos/motion/componentes/planos_camara.html`.
  - Profundidad de campo: con la cámara inclinada, cada pieza del mundo se desenfoca según su distancia en profundidad al punto que se mira (`escenario({foco: {apertura=1.4, tope=14, margen=110}})`; `foco: false` la apaga; `data-sin-foco` excluye una pieza). Las piezas deben ser hijas directas del mundo (`E.colocar`).
  - `E.primerPlano(el, {x, y, prof=1.7, desenfoque=22})`: pieza desenfocada delante de la cámara que se mueve `prof` veces más rápido que el mundo (profundidad en latigazos y retrocesos).
  - `E.punto(el, fx, fy)` → punto del mundo (sin transformaciones); `E.aPantalla({x,y}, t)` → píxel del cuadro; `E.estado(t)`; `E.mundo` (padre para `VMMockup.dispositivo({padre: E.mundo})`, `ui.cursor({padre: E.mundo})`).
- `fondo({tipo, camara: E, base, colores, intensidad=1, velocidad=2.2, paralaje=.16, estrias=13, grano, formas, manchas, semilla}) → F`: `luz` (limpio, luz tono sobre tono que deriva; por defecto), `formas` (piezas planas en tintes del acento con paralaje), `acanalado` (vidrio estriado sobre manchas de color), `campo` (manchas en fondo oscuro). Deriva según el segundo del video (`VM.escena.inicio + t`): sigue igual a ambos lados del corte. `F.tono([{en, dur=.35, base, colores}])` cambia de acto (dur 0 = en seco).
- `pista(el, [{t, x, y, z, s, sx, sy, r, rx, ry, o, blur, curva, salto}], {desenfoque=1})`: la primitiva (`z` = altura sobre el plano del mundo, visible con la cámara inclinada: despiece, capas); cada clave hereda lo no dicho de la anterior; `curva` es la del tramo que llega a esa clave; `salto: true` = cambio seco. Estela direccional automática por velocidad.
- `entrar(el, {en, desde: abajo|arriba|derecha|izquierda|lejos|cerca, dist, dur=.42, curva=expo.out, fundido})` · `salir(el, {en, hacia, dist, dur=.24, curva=power4.in})`.
- `texto(el, {en, por: palabra|linea|caracter, dur, escalonado (cuadros), desde: abajo|arriba|derecha|izquierda|escala, desenfoque=12, resolver=5 cuadros, mascara, claveRetraso=3}) → {fin, salida({en, dur=.24, hacia, escalonado=1.5, orden})}`: máscara por unidad; `<br>` separa líneas; el `<em>` toma el acento 3 cuadros después. `en < 0` = el primer cuadro ya está en movimiento.
- `ajustar(el, {ancho=680, max=300, min=96})` → tamaño de letra para que la línea más ancha mida `ancho`.
- `contador(el, {de, a, en, dur=1.1, separador=".", prefijo, sufijo, escalonado=2})` (odómetro; las columnas a cero no ocupan ancho) · `tambor(el, items, {en, paso=.5, dur=.34, alto=1.22, origen})` (selector 100/42/14 %) · `resaltar(span, {en, modo: barra|color, color})`.
- `ui.tarjeta({ancho, alto, html, relleno})` · `ui.interruptor({en, ancho, color})` · `ui.campo({texto, en, cps=22, enviar, placeholder})` · `ui.grafico({tipo: barras|linea, valores, en, dur})` · `ui.onda({barras, en, progreso:[t0,t1]})` · `ui.notificacion({titulo, texto, en, sale})` · `ui.cursor({claves:[{t,x,y}], clics:[t], padre})` · `ui.captura({imagen | dibujar(ctx,w,h), ancho, alto, foco})` → `{el}` (todas aceptan `padre`).
- Curvas del kit además de las de GSAP: `colchon` (parte de 0, 82 % del recorrido en el 55 % del tiempo, cola larga) · `asentar` (amortiguado crítico, no rebasa) · `salidaSuave` (potencia 2,6: salida de texto y piezas pequeñas) · `cola(k)` (exponencial; 3.4 aterrizaje suave, 6 seco).
- `K.sombra.nivel(n)` (1–8): sombra de cinco capas del tono del fondo por altura; sube el nivel al levantar la pieza.
- `fx.cromatica(el, {en, px=10, cuadros=3, angulo})` (golpe cromático sobre el objeto del golpe; el elemento no lleva pista propia) · `fx.barridoLuz(el, {en, dur=.42, angulo=18, intensidad=.5})` (una banda de luz cruza la superficie una vez). Uno o dos por video.
- Utilidades: `cue(palabra, porDefecto)` (VM.cue con respaldo sin voz), `avance(t, en, dur, curva)`, `curva(nombre)`, `color.{mezclar, rgba, girar, luminancia}`, `filtroDireccional(el)`, `cadaCuadro(fn, orden)`.
