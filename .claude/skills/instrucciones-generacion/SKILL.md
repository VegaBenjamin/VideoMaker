---
name: instrucciones-generacion
description: Convierte un guion aprobado en el archivo instrucciones.json (escenas, narración exacta, tipo de visual, cámara, transición, texto en pantalla, estilo, voz, música y sfx), resuelve el estilo desde la carpeta estilos/, valida el archivo y arma el storyboard de cuadros clave para aprobación. Para historias y explicaciones cinematográficas aplica una gramática de planos (tipo de plano, ángulo, movimiento de cámara, luz, decorados y personajes compartidos, música e intensidad, efectos de relato). Úsala cuando el guion está aprobado y toca definir escenas, planos o instrucciones de generación, cuando el usuario entrega indicaciones de estilo o escenas, o cuando hay que validar o regenerar el storyboard.
---

# Instrucciones de generación y storyboard

Etapa 2. Entrada: `guion.md` aprobado (y las indicaciones del usuario que traiga). Salida: `instrucciones.json` válido y `storyboard/` aprobado. El esquema completo del JSON está en `docs/contratos.md` §3 y en `config/instrucciones.schema.json`; el contrato de escena HTML en §5. Esta skill explica las decisiones, no repite los campos.

Marca el inicio: `.\vm.cmd costos marcar <video> instrucciones inicio`. Lee la sección «Referencias seguidas» de `guion.md`, si la hay (ver sección 3). Ten presentes los instructivos de `retroalimentacion/instructivos.md` (feedback del usuario en videos anteriores): mandan sobre esta skill y sobre el estilo. Si el usuario comenta el storyboard, procesa su mensaje con la skill `retroalimentacion` antes de corregir.

## Elegir el modo según el formato del guion

Lee la sección «Formato» de `guion.md`.

- **Historia** o **explicación con objeto protagonista**: cada escena es un **plano**. Sigue las secciones 1 a 6 con los ajustes de la sección 7 (gramática de planos) y el detalle de [referencia.md](referencia.md), apartado «Gramática de planos».
- **Divulgativo corto**: secciones 1 a 6 tal cual.

Los instructivos de `retroalimentacion/instructivos.md` mandan en ambos: por ejemplo, pueden fijar qué estilo usar cuando el usuario no indica ninguno. En cualquier caso la animación es cinematográfica (planos, profundidad, luz, ángulos).

## 1. Dividir en escenas

- **Una idea por escena**. Si una escena necesita "y además", son dos.
- **2–5 s por escena** (≈ 5–14 palabras). Escenas más largas solo si algo se transforma continuamente en pantalla. Un video de 30 s suele tener 8–12 escenas.
- **Cambio visual frecuente**: dentro de la escena debe pasar algo cada 1–2 s (ver `principios-animacion`). Si la narración de una escena es larga, pártela o planifica varios "beats" visuales sincronizados con palabras.
- `proposito` por escena: `gancho` (solo las 1–2 primeras), `desarrollo`, `giro`, `dato`, `cierre`, `llamado`. En videos de 20 s o más debe haber un giro y un cierre; en videos más cortos (10–15 s, 3–4 escenas) basta gancho, desarrollo y cierre, y el cierre puede ser la última frase del desarrollo: no agregues escenas sin voz solo para cumplir la estructura.
- `narracion` es el texto **exacto** que dirá la voz: es lo que se sintetiza y lo que se alinea. Escríbelo ya pensando en el TTS (skill `voz`). Una escena sin voz lleva `narracion: ""` y `duracion_min_s` > 0.
- Mantén el gancho en la primera escena y que ya traiga visual intrigante en `t = 0`.

## 2. Elegir cada elemento de la escena

**`visual.tipo`**: elige el que mejor comunica la idea, no el más vistoso. `visual.descripcion` debe bastar para que el animador dibuje sin adivinar: qué elementos hay, dónde, cómo evolucionan, qué palabra de la narración dispara cada cambio (p. ej. "al decir «azul» el cielo se tiñe"). Referencia de tipos y ejemplos: [referencia.md](referencia.md).

**`camara`**: movimiento simulado dentro de la escena (zoom, paneo, "empujón" en un golpe). Varía entre escenas contiguas; ninguna escena de cámara totalmente fija si dura más de 2 s. Se implementa con un contenedor (ver `principios-animacion`).

**`transicion_entrada`**: se dibuja dentro de la propia escena; entre escenas el corte es seco. La primera escena usa `"corte"`. No uses la misma transición más de dos veces seguidas.

**`texto_pantalla`**: lista de líneas cortas.
- Máximo 4–6 palabras por pantalla; mejor 1–3.
- **Complementa, no repite** la voz: el subtítulo ya repite lo que se dice. Usa el texto en pantalla para la cifra, el término clave o la pregunta que tensa ("¿SEGURO?", "37 %").
- No pongas texto en las zonas que tapa la interfaz ni en la franja de subtítulos (`posicion_y` ±110 px); la zona útil está en `config/zonas_seguras.json` (`union`).

**`voz`**: heredada de `config/videomaker.json` si no la indicas. Detalle en la skill `voz`.

**`musica`**: `procedural` con `animo` y `bpm` coherentes con el estilo (los estilos sugieren valores), `archivo` solo si el usuario aportó la pista en `assets/musica/`, o `ninguna`. Volumen por defecto −20 dB; la música se atenúa bajo la voz. Para historias, `animo: terror` o `tension` con la curva `intensidad`: ver la sección 7.

**`sfx`**: pocos y con intención (un barrido en transiciones fuertes, un impacto en el dato clave; en historias, los efectos de relato de la sección 7). `en`: `inicio`, `fin`, `palabra:<texto>` o segundos. Más de 2 sfx por escena casi nunca ayuda. **Todos se generan con Stable Audio 3** (instructivo del usuario; nunca el set procedural): cada sfx lleva `nombre` único, `prompt` en inglés (qué suena, material y objeto concretos, acción, cerca o lejos, carácter, terminado en `no music`) y `duracion` en segundos; `produccion` los genera. Un sonido distinto por objeto y acción (la silla de madera que se arrastra no es el enchufe que se arranca). Los nombres que sugieren los estilos (`whoosh`, `golpe_grave`, `retumbo_cosmico`…) indican el tipo de sonido que hay que describir en el `prompt`, no un archivo a reutilizar. Ejemplo: `{"nombre": "silla_arrastre", "prompt": "wooden chair dragged slowly backwards on a hardwood library floor, low creak, close-up, quiet empty room, no music", "duracion": 2.0, "en": "palabra:aparta", "volumen_db": -9}`. Ver `docs/contratos.md` §3.

**`portada`**: elige la escena y el segundo donde el cuadro es más legible y llamativo (no el `t = 0` de una animación a medio entrar).

## 3. Resolver el estilo

El estilo manda sobre las preferencias genéricas de esta skill.

1. Si el usuario nombró un estilo: `.\vm.cmd estilos buscar <nombre>` (resuelve alias).
2. **Existe**: lee `estilos/<nombre>/SKILL.md` completo y síguelo en su técnica: dibujo, luz y sombra, tratamiento tipográfico, movimiento, ritmo, subtítulos (copia su bloque JSON `subtitulos` y ajusta fuente y colores al proyecto), música sugerida. Un estilo no trae colores ni fuentes (salvo que sean su técnica, como neón o pixel): esos los decides tú en «Paleta y tipografía del proyecto». Rellena `estilo.nombre`, `estilo.ruta`, `estilo.paleta`, `estilo.fuentes`.
3. **No existe**: dilo y ofrece dos caminos: crearlo copiando `estilos/_plantilla` (ver `estilos/README.md`) o usar uno de los estilos base (`.\vm.cmd estilos listar`). Si no hay preferencia, elige el base que mejor calce con el tema y anótalo como supuesto. Para listar: `.\vm.cmd estilos listar`.
4. Si el usuario no dio estilo, propón uno justificado en una línea, en este orden: el que fijen los instructivos para ese formato; si no hay, el estilo que nombre la sección «Referencias seguidas» de `guion.md` (comprueba que exista con `estilos buscar`); si no hay, un estilo propio de `.\vm.cmd estilos listar` que corresponda (de historias, o de explicación con objeto); si tampoco hay, ninguno: `"estilo": {"nombre": "cinematografico-3d", "notas": "sin estilo de carpeta: paleta, luz y tipografía definidas en estas instrucciones"}` y el animador trabaja con la skill `animacion-cinematografica`. Los estilos base 2D, solo si los pide o para divulgativo corto. No inventes una ruta de estilo que no exista.

Si «Referencias seguidas» trae **técnicas visuales y de sonido**, aplícalas al escribir `visual.descripcion`, `camara`, `musica` y `sfx` (cómo es el cuadro 0, qué cambia dentro del plano, cómo suena el cierre). Lo que el entorno no puede hacer no se promete en las instrucciones: elige el equivalente más cercano que sí exista y anótalo en `estilo.notas`. Los instructivos del usuario y el estilo elegido mandan sobre estas técnicas si chocan; se adaptan patrones, no se copian escenas ni personajes.

**Planos dentro de una escena**: si el estilo corta más rápido que las escenas (p. ej. `mundo-bloques`, un plano por segundo), no partas la narración para cortar: describe en `visual.descripcion` la lista de planos de la escena con la palabra que abre cada uno y su escala y ángulo («planos: 1) general aéreo; 2) en «goat», primerísimo de su cara de frente; 3) en «nadie», medio de perfil…»). El animador los corta con `curva: "corte"` en `V.plano`.

**Motion graphics**: cuando una escena tenga cifras, listas, pasos, tarjetas, interfaz o una transición gráfica, nombra en `visual.descripcion` la sensación del movimiento (tabla 8 de la skill `motion-graphics`: ágil, pesado, calma, juguetón, premium, urgente) y, si hay cambio de escena gráfico, la transición (match cut, corte en el golpe, push/whip), en cualquier formato.

**Paleta y tipografía del proyecto** (todo video): los estilos son técnicas; el color y la letra se eligen
aquí para este video y van a `estilo.paleta` (3–5 colores con su rol: fondo, figura, texto, acento; contraste
de texto ≥ 4,5:1) y `estilo.fuentes` (titulares y texto, solo de `assets/fonts/fuentes.css`). Se deciden por:
la marca (lanzamientos: `fuente_web/marca.json`), lo que pidió el usuario, el tema y el ánimo (los
instructivos mandan; p. ej. escala y astronomía piden alto contraste). Evita los valores por costumbre
(siempre la misma sans ni el mismo azul noche con acento turquesa): justifica la elección en `estilo.notas`
en una línea. Si el estilo fija color o letra porque son su técnica (neón, pixel), se respetan.

**Lanzamiento o presentación de producto**: es un tipo de pedido, no un estilo. Sin estilo de carpeta salvo
que el usuario pida uno (`"estilo": {"nombre": "motion-graphics", "notas": "lanzamiento: técnica de
motion-graphics/producto.md con la marca"}`); el animador sigue `.claude/skills/motion-graphics/producto.md`.
Paleta y fuentes de `fuente_web/marca.json` (acento = color de los botones de la web; si la fuente de la web
no está en `fuentes.css`, la más parecida, y avisa al usuario). En `visual.descripcion` nombra la
captura de cada plano (`fuente_web/movil_completa.jpg`, `seccion_03.jpg`…), el dispositivo (teléfono,
navegador o notebook) y el gesto (scroll hasta…, zoom a…, cursor a… con clic en la palabra «…»). El
cierre lleva `logo.png` y el dominio. Revisa las capturas antes: si alguna trae avisos o datos personales,
no la uses.

## 4. Indicaciones del usuario

Si el usuario entregó indicaciones junto con la idea (escenas, imágenes que quiere, estilo, voz, música), **mandan sobre tus decisiones**: respétalas aunque rompan una regla de buenas prácticas, y solo señala el riesgo concreto una vez ("esta escena dura 7 s sin cambio visual; propongo partirla, ¿ok?"). Lo que no especificó, lo decides tú.

## 5. Validar

```
.\vm.cmd validar <video>
```

Corrige hasta que pase sin errores. Además de lo que valida el script, revisa a mano: suma de palabras ÷ 2,6 ≈ duración objetivo (±15 %; en historias con pausas, ÷ 2,4–2,7); ningún `id` repetido o saltado; textos de pantalla cortos; primera escena con gancho; última con cierre o llamado.

## 6. Storyboard

Un **boceto** por escena para que el usuario decida si se hace, sin esperar animación ni pagar el cuadro final. Debe dejar claro dónde están las figuras y los objetos, el encuadre y el movimiento de la cámara, de dónde viene la luz y hacia dónde caen las sombras, y qué texto va en pantalla; la animación sigue después ese boceto.

1. Escribe `storyboard/escena_NN.html` por cada escena con `motor/vm-boceto.js` (API en `motor/API.md` §8): dibujo 2D a línea, sin Three.js, sin `mundo.js` ni subtítulos, unas 10–15 líneas por escena. Mismo contrato que las escenas (§5) pero sin `tiempos.js`. No busques la calidad final: nada de materiales, texturas ni postproceso. Excepción: si la escena es interfaz o tipografía (lanzamientos, cifras), un boceto con las cajas y los textos reales basta; solo si el usuario pide ver el aspecto final, dibuja ese cuadro con el estilo.
2. `.\vm.cmd storyboard <video>` → `storyboard/escena_NN.png` y `storyboard/hoja.png`.
3. Mira `storyboard/hoja.png` (y los PNG sueltos que dudes). Corrige lo que se vea confuso, cortado o ilegible antes de mostrarlo; al mostrarlo, aclara que es un boceto de composición, no el aspecto final.
4. Si el storyboard muestra problemas de zonas: `.\vm.cmd fotograma storyboard/escena_NN.html --t 0 --zonas` ayuda a verlos.
5. En un video de 20–30 planos no dibujes un cuadro por plano: ver «Storyboard de un video de 20–30 planos» en [referencia.md](referencia.md).

## 7. Gramática de planos (historias y explicaciones cinematográficas)

Un plano es una escena: una cámara en un decorado con una luz y una acción. Se escribe con los campos de siempre; el porqué es que el animador no puede adivinar encuadre, luz ni continuidad, y la sensación cinematográfica sale de ellos. Resumen (tablas y ejemplos en [referencia.md](referencia.md)):

- **Una escena = un plano de 3–5 s** (8–14 palabras). Impacto: 1,5–2,5 s; acción lenta: 6–8 s con micromovimiento. 60 s ≈ 14–18 planos; 90 s ≈ 20–26; 120 s ≈ 26–34. Cada plano se escribe a partir de una frase del guion que se pueda ver.
- **`visual.tipo`** = escala: `plano_general`, `plano_medio`, `primer_plano`, `plano_detalle`, `punto_de_vista` o `interfaz`. **`visual.descripcion`** empieza con la cabecera `[ángulo: … · decorado: … · luz: … · personajes: … · utilería: …]` y sigue con encuadre (primer término, sujeto, fondo), acción por beats («al decir «golpe»: …») y la luz con sus cambios. El ángulo es nivel, picado, cenital, contrapicado u holandés.
- **`camara`**: movimiento (dolly, travelling, paneo, tilt, grúa, órbita, cámara en mano, deriva, empujón), de dónde a dónde, duración y curva. Casi ningún plano con cámara fija.
- **Proporción** de planos: ≈ 30 % generales, ≈ 30 % medios, ≈ 40 % detalles y punto de vista. **Varía escala y ángulo en cada corte**; alterna general, detalle, medio, detalle.
- **Cortes**: `corte` seco casi siempre. El corte cae al final de la narración del plano; pon la palabra clave al final de un plano o al inicio del siguiente, y no partas una frase entre dos planos. Silencios: `duracion_min_s`.
- **Luz**: una fuente motivada y visible por plano, un solo acento saturado, el objeto que importa como valor más claro; los cambios de luz van como beats.
- **Decorados, personajes y utilería que se repiten**: decláralos una vez en el bloque raíz `mundo` y refiérelos por id en la cabecera (convención en [referencia.md](referencia.md)). Si es una serie, copia `mundo` del episodio anterior y usa `reutiliza` para apuntar a las escenas ya construidas. La biblia del guion (`guion.md`) es su fuente.
- **Texto**: `texto_pantalla` solo para lo añadido (tarjetas A/B, fuente, cifra); el texto del mundo (cartel, móvil, contador) va en la descripción, con su texto exacto, y se mantiene dentro de la zona segura. En historias la voz y los subtítulos cargan el relato: no repitas la narración en pantalla.
- **Propósitos**: `gancho` (los planos de la premisa), `desarrollo` (planteamiento y escaladas), `giro`, `cierre` (clímax o desenlace) y `llamado` (decisión A/B y «Sígueme»). En una historia, `dato` casi no se usa.
- **Música**: `animo: terror` (susto y amenaza) o `tension` (misterio); `intensidad` con una curva que sube hasta el clímax (`t` en fracción de la duración total, ajustable tras `.\vm.cmd voz`). **Efectos de relato** con `volumen_db` entre −14 y −8 (graves −16 a −12; golpes −8 a −6): `tension_cuerda` antes, `golpe_grave` en la palabra clave. La música `terror` ya trae un golpe grande en el máximo de la curva: no lo dupliques.

## Punto de control

Muestra al usuario `storyboard/hoja.png` junto con un resumen de las instrucciones (número de escenas, estilo, voz, música, duración estimada); en historias, además la escaleta de planos con los que no tienen cuadro clave. **No sigas a voz y animación hasta que apruebe el storyboard.** Si pide cambios: edita `instrucciones.json`, revalida, regenera solo las escenas afectadas y vuelve a mostrar la hoja. Al aprobar, `.\vm.cmd costos marcar <video> instrucciones fin`.

Cambiar la narración después de generar la voz obliga a repetir `.\vm.cmd voz`, y cambiar las escenas ya animadas, a re-renderizar; por eso la aprobación se pide aquí.
