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
- `VM.onFrame(fn(t, dt))` — por cuadro (dt = 1/fps en render); idempotente: fija estado en función de t, nunca acumula.
- `VM.trasCuadro(fn(t, dt))` — igual pero al final del cuadro (tras GSAP/onFrame/CSS). Lo usan VM3D y VMSubtitulos; tú normalmente usas `onFrame`.
- `VM.aleatorio(semilla)` → `() => número ∈ [0,1)` reproducible.
- `VM.zona` → `{x_min, x_max, y_min, y_max}` (respaldo 60/890/290/1440; real desde `VM_ZONA`). CSS: `--zona-x-min/-x-max/-y-min/-y-max`. Texto centrado en x=540, ancho ≤700 (x 190…890), y 290…1440. Marca con `data-importante` lo que no pueda taparse.
- `VM.listo()` — marca la escena construida (espera `document.fonts.ready`, aplica t=0).

## 2. VM3D (`motor/vm-3d.js`, `window.VM3D`)

`VM3D.crear(op) → V`. Requiere `three.global.js` y `vm-runtime.js` antes. Crea `<canvas>` 1080×1920 como primer hijo de `#lienzo`
(o `op.canvas`: selector/elemento). Render WebGL en `VM.trasCuadro`; el texto nunca va en WebGL (usa rótulos/DOM).

### 2.1 `VM3D.crear({...})`
- `fondo` `{centro="#2a2621", borde="#07080a", x=.5, y=.5, radio=.65}` o `"#hex"` — degradado radial de fondo.
- `entorno` `{intensidad=1, tono="neutro"|"calido"|"frio"}` — reflejos de estudio procedurales (PMREM).
- `exposicion=1`, `tonos="neutral"|"aces"|"agx"|"ninguno"` (def. neutral), `sombras=true`, `fov=32`, `cerca=0.1`, `lejos=120`.
- `post` objeto `{apertura=0, maxDesenfoque=14, movimiento=0.5, bloom=0.35, umbral=0.9, vineta=0.35, grano=0.03, resolucion=1, muestras=4}` o `false` (render directo con MSAA, sin DOF/bloom/movimiento).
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
`VMUtileria.crear(op) → U` crea `V` con ajustes de noche (fondo casi negro azulado, `entorno {intensidad .04, tono frio}`, `tonos aces`, `fov 38`, `lejos 420`, `post {bloom .55, umbral .72, vineta .55, grano .022, maxDesenfoque 12}`); `op` se mezcla encima (también `inicio`).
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

## 5. VMSubtitulos (`motor/vm-subtitulos.js`): subtítulos dentro de la escena

`VMSubtitulos.crear(op) → sub` (`sub.el`, `sub.alto`, `sub.bloques`, `sub.actualizar(t)`); se actualiza solo vía `VM.trasCuadro`. Usa `VM.escena.palabras` (o `textoDemo`/`ppsDemo=3.1` si no hay tiempos). El bloque se centra en x=540 con ancho ≤700 y lleva `data-importante`.
Opciones y defaults: `y=300` (se fuerza ≥ `VM.zona.y_min`+4), `ancho=700` (máx. 700), `fuente="Figtree"`, `tamano=70`, `interlineado=1.18`, `peso=500`, `pesoActivo=760`, `color="#ffffff"` (palabra activa), `colorPrevio="rgba(190,186,214,0.62)"` (dichas), `mayusculas=false`, `sombra=true`, `maxPalabras=6`, `maxLineas=2`, `pausa=0.35` (corte de bloque), `velo=true`, `clave="auto"|[textos o índices]|(texto,i)=>bool`, `colorClave` (def. sin definir = no se marca nada), `entrada:{desenfoque=8, dur=0.18}` (opcional).
- La opción `caja` está DESHABILITADA (se ignora y avisa): nunca hay cajas de selección ni asas. Las palabras clave solo se resaltan con `colorClave`.
- Los subtítulos van como texto con contorno, nunca dentro de cajas, recuadros ni pastillas (para destacar, color o peso).

## 5b. VMMockup (`motor/vm-mockup.js`): dispositivos con capturas reales (lanzamientos de apps y webs)

Carga después de `gsap.min.js` y `vm-runtime.js`. Capturas de `vm web` en `../fuente_web/` (escritorio 1440×900, móvil 390×844, `*_completa.jpg` para desplazarse, `seccion_NN.jpg`, `logo.png`, colores y textos en `marca.json`).
- `VMMockup.dispositivo({tipo:"telefono"|"navegador"|"notebook", imagen, dibujar:(ctx,w,h)=>{}, altoDibujo=1, ancho=500|940|960, x=540, y=960, url, tema:"oscuro"|"claro", brillo=true, sombra=true, importante=false, padre})` → `{el, img, pantalla:{ancho,alto}, scroll (animable), scrollMax, punto(fx,fy)→{x,y}}`. Anima `el` con GSAP (`x, y, scale, rotationX/Y` + `transformPerspective:1600`) y `scroll` con `VM.tl.to(m, {scroll: px, duration}, t)`.
- `VMMockup.cursor({x, y, escala=1.4, color, contorno})` → `{el, clic(t)}`; mueve `el` con `VM.tl.to(el, {x, y}, t)`.
- `VMMockup.toque({x, y})` → `{el, en(t)}` (dedo para móvil).
- `VMMockup.listo()` → Promise: **termina la escena con `VMMockup.listo().then(() => VM.listo())`** (las imágenes deben estar decodificadas).
- Estado inicial con `VM.tl.set(el, {...}, 0)`, nunca `gsap.set` (el runtime lo revierte al buscar t = 0). `punto()` mide el DOM: llámalo dentro de `listo().then`.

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
