# Referencia: tipos de visual, cámara y transición

`visual.tipo` es texto libre validado solo como no vacío (§3); estos valores son convenciones del proyecto para que el animador y los estilos hablen el mismo idioma. Si usas otro, descríbelo bien en `visual.descripcion`.

## Tipos de visual

| `visual.tipo` | Cuándo | Qué debe decir la descripción |
|---|---|---|
| `tipografia_cinetica` | Frases potentes, ganchos, cifras | Qué palabras entran, en qué orden, cuál es el foco, qué palabra dispara el énfasis |
| `ilustracion` | Explicar un objeto o situación | Elementos, posiciones, qué se anima y cuándo |
| `diagrama` | Procesos, relaciones, causa-efecto | Nodos, conexiones, orden en que se revelan |
| `grafico_datos` | Comparar o mostrar cambio de cifras | Tipo de gráfico, valores exactos, qué se destaca |
| `contador` | Una cifra que crece o decae | Valor inicial/final, unidad, cuándo llega |
| `personaje` | Narración con figura (dibujada por código) | Pose, expresión, acción; no copiar mascotas ajenas |
| `escena_isometrica` / `mapa` / `linea_de_tiempo` | Espacios, geografía, secuencias históricas | Elementos y recorrido de la cámara |
| `transformacion` | Una forma se convierte en otra | Forma inicial, final y metáfora |
| `particulas` | Atmósfera o énfasis (lluvia, chispas, polvo) | Densidad, dirección, semilla fija |
| `plano_general`, `plano_medio`, `primer_plano`, `plano_detalle`, `punto_de_vista` | Historias y explicaciones cinematográficas: la escena es un plano de cámara (sección «Gramática de planos» más abajo) | Encuadre, acción por beats, luz y objetos; el ángulo y los ids de decorado van en la cabecera |
| `interfaz` | Tarjetas A/B, pantalla de móvil, cámara de seguridad, panel que ocupa todo el cuadro | Qué texto o cifra muestra y cómo cambia |

Escribe siempre en `descripcion` los **beats**: "0,0 s: …; al decir «azul»: …; 2,5 s: …". Sin beats, el animador distribuye mal el movimiento.

## Cámara

| Valor | Uso |
|---|---|
| `zoom in lento hacia <elemento>` | Atención creciente; ideal en gancho y dato |
| `zoom out para revelar` | Revelar contexto o magnitud |
| `paneo vertical/horizontal` | Recorrer listas, líneas de tiempo |
| `empujón` (zoom corto + vuelta) | Golpe de énfasis sincronizado con una palabra |
| `deriva suave` | Movimiento mínimo para que un cuadro "respire" |
| `fija` | Solo si hay mucho movimiento interno; escenas ≤ 2 s |

## Transiciones de entrada

`corte` (siempre en la escena 1), `barrido` (wipe), `deslizar`, `zoom a través`, `destello`, `tinta/manchón`, `glitch` (neón/tecnológico), `giro de página` (papel). La transición vive dentro de la escena, en sus primeros 0,2–0,4 s, y el primer cuadro ya muestra algo coherente. Las transiciones largas (> 0,5 s) restan ritmo.

## Texto en pantalla: ejemplos

| Narración | Mal (repite) | Bien (complementa) |
|---|---|---|
| "El cielo parece azul, pero no lo es." | "EL CIELO PARECE AZUL" | "¿SEGURO?" |
| "Casi un setenta por ciento del planeta es agua." | "70 % AGUA" mientras el narrador dice lo mismo, sin imagen | "71 %" grande con un globo que se llena |
| "Primero, calienta el aceite." | "PRIMERO: CALIENTA EL ACEITE" | "1" y un ícono de sartén |

---

# Gramática de planos (historias y explicaciones cinematográficas)

En estos formatos cada escena de `instrucciones.json` es **un plano**: una posición de cámara con un decorado, una luz y una acción. El animador construye mundos con profundidad, luz y cámara (skill `animacion-cinematografica` y el estilo que se haya elegido); lo que decides aquí es qué plano es cada uno. Todo cabe en los campos existentes.

## Dónde va cada cosa

| Campo | Contenido en un plano |
|---|---|
| `visual.tipo` | La **escala**: `plano_general`, `plano_medio`, `primer_plano`, `plano_detalle`, `punto_de_vista` o `interfaz` |
| `visual.descripcion` | 1) **Cabecera** en una línea entre corchetes; 2) encuadre; 3) acción por beats; 4) luz |
| `camara` | El movimiento: tipo, de dónde a dónde, duración y curva |
| `transicion_entrada` | Casi siempre `corte` (el corte es el lenguaje de la historia); otras solo si están motivadas (sección «Cortes») |
| `texto_pantalla` | Solo texto **añadido** sobre la imagen: tarjetas A/B, rótulo de fuente, una cifra. El texto del mundo (cartel, pantalla de móvil, contador) se describe en `visual.descripcion` |
| `sfx`, `notas` | Ver «Música y efectos»; `notas` para continuidad con el plano anterior («misma luz que escena_03, la cámara cruza el eje») |

**Cabecera de `visual.descripcion`**, siempre la primera línea:

```
[ángulo: <nivel|picado|cenital|contrapicado|holandés> · decorado: <id> · luz: <id o descripción> · personajes: <ids o ninguno> · utilería: <ids>]
```

Los ids salen del bloque `mundo` (más abajo). Así el animador sabe qué construir una sola vez y qué reutiliza.

## Tipos de plano

| `visual.tipo` | Qué muestra | Para qué sirve | Ejemplo de uso |
|---|---|---|---|
| `plano_general` | El decorado entero, la figura pequeña | Situar, dar soledad o amenaza; primer plano de un lugar nuevo | Sótano visto desde arriba con una sola secadora encendida |
| `plano_medio` | La figura de la cintura hacia arriba, o el objeto con su entorno | Acción, diálogo, aliado | Tú de espaldas frente a la escalera |
| `primer_plano` | Rostro, mano, objeto que llena el cuadro | Emoción, tensión, prueba | La palma húmeda en el vidrio |
| `plano_detalle` | Un objeto pequeño, casi abstracto (contador, cable, cerradura) | «Reloj» narrativo, dato que cuenta la historia | El cable cortado; la cifra de un contador |
| `punto_de_vista` | Lo que ve el espectador, con **sus manos y piernas** en el cuadro | Inmersión en segunda persona | Tus manos cargando la secadora |
| `interfaz` | Pantalla o tarjeta a cuadro completo | Mensajes, cámaras de seguridad, decisión A/B | Mensaje de la administración en el móvil |

Ángulos (campo `ángulo` de la cabecera, combinables con cualquier escala): **nivel** (neutro), **picado** (desde arriba: vulnerabilidad), **cenital** (desde 90°: mapa, soledad, 2–4 por video), **contrapicado** (desde abajo: amenaza, grandeza, 1–3 por video), **holandés** (cámara inclinada: desorientación, solo en el clímax).

## Movimientos de cámara

Escribe en `camara`: `<movimiento> <de A a B>, <duración>, <curva>`. Todos arrancan y terminan suave (`power2.inOut` o `sine.inOut`); la cámara casi nunca está quieta (deriva de 1–2 %/s en planos hablados).

| Movimiento | Qué hace | Cuándo | Ejemplo en `camara` |
|---|---|---|---|
| Dolly in / out | Avanza o retrocede por el eje | Acercar a lo importante (in); revelar contexto (out) | «dolly in del general al detalle de la ventanilla, 3 s, inOut» |
| Travelling lateral | Se desplaza en paralelo al sujeto | Seguir un recorrido; pasar por objetos en primer término | «travelling lateral de izquierda a derecha, 4 s, lineal suave» |
| Paneo | Gira sobre su eje horizontal | Descubrir algo fuera de cuadro; giro de cabeza del punto de vista (0,6–1 s) | «paneo rápido hacia la ventanilla, 0,8 s, out» |
| Inclinación (tilt) | Gira en vertical | Revelar altura; mirar hacia arriba o abajo | «tilt hacia arriba del suelo al techo, 2 s» |
| Grúa | Sube o baja la cámara | Entrar a un decorado o dejarlo | «grúa descendente desde picado al nivel de los ojos, 3 s» |
| Órbita | Rodea al sujeto | Mostrar un objeto desde varios lados; momento clave | «órbita de 40° alrededor de la secadora, 3,5 s» |
| Cámara en mano | Micromovimiento irregular y suave | Urgencia; punto de vista que camina | «en mano leve, amplitud 3 px, semilla fija» |
| Deriva | Movimiento mínimo constante | Planos de acción lenta o hablados | «deriva lenta hacia la derecha, 1 %/s» |
| Empujón | Zoom corto con retorno | Golpe de palabra clave | «empujón al decir «golpe», 0,3 s» |

Combina: dolly in + leve desenfoque del fondo en primer plano; en mano en los planos de punto de vista; deriva en los de acción lenta. Evita el zoom digital plano en lugar de una cámara que se mueve en el espacio.

## Luz

La luz hace el 70 % del aspecto cinematográfico. En cada plano define:

- **Fuente motivada y visible**: de dónde viene la luz (fluorescente, farola, pantalla del móvil, linterna, ventana). Una luz sin fuente se ve plana.
- **Color**: cálido (ámbar, naranja, rojo) para lo artificial o lo que alerta; frío (azul, verde grisáceo) para el exterior, las pantallas y lo ajeno. Un solo acento saturado sobre un fondo oscuro; el objeto que importa es lo más claro del cuadro.
- **Cambios dentro del plano**: parpadeo, apagón, pulso periódico de farolas, pantalla que se enciende, rojo total. Escríbelos en beats con su disparador («al decir «Luego otro», el tubo de la izquierda se apaga»).
- **Contraluz y sombras de contacto**: siluetas ante una fuente; sombra bajo cada figura.

Define las luces que se repiten una vez en `mundo.luces` y llámalas por id.

## Decorado, utilería y acción

- **Decorado**: pocos objetos y muy reconocibles; una forma de entrar al cuadro (puerta, escalera) y una de salir. Descríbelo en `mundo.decorados` una vez y nómbralo por id en cada plano.
- **Utilería que cuenta la historia**: objetos con texto o cifra legibles (cartel, contador, pantalla, cable). Cada uno tiene un id, su texto exacto y sus estados (`mundo.utileria`). El texto del mundo debe leerse bien y quedar dentro de la zona segura (x 190–890, y 290–1440; un máximo de 700 px de ancho).
- **Acción**: un verbo por plano, en beats con tiempo o palabra que lo dispara: «0,0 s: la palma aparece; al decir «mano»: se desliza hacia abajo; 3,0 s: se detiene». Sin beats la animación se reparte mal.
- **Lo que no se muestra**: si la amenaza no aparece, di qué se ve en su lugar (sombra, reflejo, vaho, objeto que se mueve).

## Proporción, duración y ritmo de planos

| Escala | Proporción | Función |
|---|---|---|
| Generales (y cenitales) | ≈ 30 % | Situar y dar escala; abren cada decorado nuevo |
| Medios | ≈ 30 % | Acción y aliados |
| Detalles y punto de vista | ≈ 40 % | Prueba, tensión, inmersión; se intercalan cada 8–15 s como «reloj» narrativo |

- **Duración**: 3–5 s por plano (8–14 palabras). Planos de impacto de 1,5–2,5 s al subir la tensión; planos de acción lenta de 6–8 s con deriva y beats internos. Un video de 60 s tiene 14–18 planos; de 90 s, 20–26; de 120 s, 26–34.
- **Varía escala y ángulo en cada corte**: nunca dos planos seguidos con la misma escala y el mismo ángulo («salto» sin motivo). Alternancia habitual: general → detalle → medio → detalle; tras un plano largo, una racha de cortos.
- **Eje y continuidad**: si el personaje o el objeto sale por la derecha, entra por la izquierda en el siguiente plano; mantén la dirección de la luz entre planos del mismo decorado.
- **Cambio visual cada 1–2 s** dentro del plano (principios-animacion): un cambio de luz, un objeto que entra, un micromovimiento de cámara, un texto del mundo que cambia.

## Cortes y palabras clave

Cada plano es una escena, y cada escena se sintetiza y mide por separado, así que **el corte cae en el límite entre dos narraciones** (con ≈ 0,12 s de pausa):

- Para que el corte coincida con la palabra clave, ponla **última** del plano que termina (el golpe de imagen llega justo después) o **primera** del plano que empieza (cambia la imagen y entra la palabra).
- Parte la narración en puntos o comas, nunca a mitad de una frase.
- Para sostener un plano tras la última palabra (silencio tenso), sube `duracion_min_s` por encima de lo que dure la voz; para un plano sin voz, `narracion: ""` y `duracion_min_s` > 0 (1–2 s antes de un susto funciona).
- Dentro del plano, ancla luces, golpes y cambios a palabras con `VM.cue()` (descríbelo en los beats: «al decir «Golpe»…») y los sfx con `en: "palabra:<texto>"`. Si la misma palabra se repite en el plano, ancla el efecto en segundos: la forma `palabra:x#2` del contrato puede no pasar `validar`, que compara el texto con la narración sin el sufijo; compruébalo con `.\vm.cmd validar` y mira el tiempo real en `tiempos.json`.
- **Transiciones**: `corte` seco en más del 85 %; un corte «disfrazado» (la cámara pasa tras un objeto en primer término y se sale en otro plano) se describe en `notas` de ambos planos; la máscara elíptica («párpado») para abrir los ojos, y el destello o el rojo total como golpe puntual. Los fundidos a negro no son parte del lenguaje de estas historias, salvo el cierre.

## Declarar decorados y personajes que se repiten: bloque `mundo`

Convención del proyecto para que el animador construya una vez lo que se repite entre planos (y entre episodios). `mundo` es una clave propia en la raíz de `instrucciones.json` (el esquema acepta claves extra y `validar` la ignora); las escenas la referencian por id en la cabecera de `visual.descripcion`.

```json
"mundo": {
  "decorados": {
    "lavanderia": {
      "descripcion": "Sótano rectangular; hilera de 6 secadoras industriales contra la pared izquierda; escalera en el fondo a la derecha; piso de baldosas grises",
      "luz": "tubos fluorescentes fríos que parpadean; ámbar solo dentro de la secadora 4",
      "reutiliza": null
    }
  },
  "personajes": {
    "tu": {"descripcion": "Punto de vista en segunda persona; se ven manos con manga gris y las piernas; sin rostro", "reutiliza": null}
  },
  "utileria": {
    "cartel": {"descripcion": "Cartulina blanca con cinta, letra manuscrita en mayúsculas", "texto": "SI SE DETIENE, SAL SIN MIRAR"},
    "secadora_4": {"descripcion": "Secadora industrial; ventanilla circular; gira sola", "estados": ["girando", "detenida", "girando de nuevo"]}
  },
  "luces": {
    "fluorescente_frio": "azul grisáceo, 3 tubos, parpadeo irregular; se apagan de a uno en el plano 11",
    "ambar_secadora": "ámbar cálido que sale del tambor y ilumina la mano"
  },
  "reglas": ["Lo que gira solo no debe detenerse."]
}
```

Reglas de la convención:

1. **Un id por elemento**, en minúsculas con guion bajo (`lavanderia`, `secadora_4`); se usa igual en todas las escenas y en la biblia de `guion.md`.
2. **Declara solo lo que aparece en 2 o más planos** (o en varios episodios). Lo que sale una vez se describe en el plano.
3. **`reutiliza`**: ruta de la escena de un episodio anterior donde ya está construido (`videos/<carpeta>/escenas/escena_NN.html`); el animador copia su código en vez de redibujarlo. `null` si es nuevo.
4. **Los estados** (`estados`, `texto`) fijan lo que debe verse y no cambiar entre planos (el mismo cartel con el mismo texto).
5. **Continuidad**: si un plano cambia algo del mundo (un tubo apagado), anótalo en `notas` para que los planos siguientes lo respeten.
6. Un resumen de una línea va también en `estilo.notas` («mundo: ver bloque `mundo`; luz dominante fluorescente frío») para que lo vea quien lea solo el estilo.

## Música y efectos para historias

- **Música**: `tipo: procedural`, `animo: terror` para sustos y amenaza; `animo: tension` para misterio y suspenso sin susto; `misteriosa` o `calma` si el relato es sereno. `bpm` lo ignoran `terror` y `tension`. Volumen por defecto (−20 dB) y la voz manda.
- **`musica.intensidad`**: curva `[{"t": fracción, "v": 0..1}, …]` o preajuste (`creciente`, `plana`, `pico_medio`). Ordena los puntos por `t` creciente. El clímax musical (golpe grande y barrido de cola) cae donde la curva alcanza su máximo; los golpes menores, antes. Escribe la curva con el giro y el clímax del guion; ajusta `t` con los tiempos reales tras `.\vm.cmd voz` (la música se genera en `unificar`).
  Ejemplo para un video de 60 s con giro al 70 % y clímax al 85 %: `[{"t":0,"v":0.15},{"t":0.3,"v":0.3},{"t":0.7,"v":0.7},{"t":0.85,"v":1.0},{"t":1.0,"v":0.4}]`.
- **Efectos de relato**, todos con Stable Audio 3 (`prompt` + `duracion` en cada sfx; ver SKILL.md, `sfx`). Tipos habituales (nombres de guía, no archivos): golpe grave, caída sub-grave, susurro, respiración, viento, pasos, puerta, chirrido, estática, trueno, gota, campana lejana, cristal, cuerda de tensión, tictac; descríbelos con el objeto y el lugar de la escena (pasos «on a concrete stairwell», puerta «heavy metal fire door»). Mezcla de referencia: −14 a −8 dB; graves y ambientales de −16 a −12; golpes y sustos de −8 a −6.
- **Susto**: una cuerda de tensión unos 2,5 s antes (`en` en segundos relativos al plano, o en una palabra anterior) y un golpe grave (+ caída sub-grave si cierra un tramo) en la palabra clave con `palabra:`. No apiles más de 1–2 efectos por plano.
- **No dupliques el golpe de la música**: `terror` ya trae un golpe grande, con un hueco de ≈ 1,5 s antes, en el máximo de la curva. En ese instante no pongas otro golpe grave; úsalos en los sustos menores.
- **Ambiente de apertura**: viento o gotas al inicio de un plano nuevo de lugar; tictac para cuenta atrás; estática para pantallas y señales (todos generados con su `prompt`). Mejor silencio que ruido sin motivo: una pausa sin efectos tras un susto vale más que otro golpe.

## Storyboard de un video de 20–30 planos

`.\vm.cmd storyboard` renderiza cualquier `storyboard/escena_NN.html` que exista y arma la hoja con los que tengan PNG: **no hace falta dibujar un cuadro por plano**. Para mantener el costo razonable:

1. **Cuadros clave** (≈ 10–14 de 24–30 planos): el primer plano de cada decorado nuevo, los planos de cambio de luz importante, el giro, el clímax, las tarjetas de decisión y un plano de cada tipo de cámara (un cenital, un contrapicado, un punto de vista con manos). Un cuadro por cada plano importante.
2. **Hoja de contacto** (`storyboard/hoja.png`, 5 columnas): con ≤ 15 miniaturas queda legible; con más, divídela con `--escena` o aprueba por tramos.
3. **Escribe el boceto de cada decorado una vez** (`motor/vm-boceto.js`) y deriva los demás copiando su HTML y cambiando solo encuadre, figuras y luz.
4. **El resto de los planos** va en una tabla de escaleta en el mensaje al usuario (número, escala, ángulo, duración, una línea de narración, decorado y luz) con «igual que el cuadro del plano N» donde corresponda. La aprobación cubre tabla y hoja.
5. Boceto = el momento más representativo del plano: posición de figuras y objetos, encuadre y movimiento de cámara, fuente de luz y sombras, texto en pantalla dentro de la zona segura. No es el aspecto final. Mira la hoja antes de mostrarla.
6. Si el usuario pide cambios, regenera solo los cuadros afectados (`.\vm.cmd storyboard <video> --escena N`).

## Explicación con objeto protagonista (3D)

Misma gramática con otro reparto:

- Un **objeto 3D protagonista** grande y centrado desde el cuadro 0; el decorado es un fondo oscuro con halo cálido y partículas, no un lugar.
- Menos cortes y más **transformación**: el objeto cambia de material, ángulo o escala dentro del plano (acero a vidrio a rojo mate); un plano dura 3–6 s con 1–3 cambios internos cada 1–2 s.
- Proporción orientativa: ≈ 50 % planos de objeto (general o medio, con órbita y dolly), ≈ 30 % detalles y cifras héroe, ≈ 20 % interfaz (tarjetas, fuente, cierre de compartir).
- Cada causa lleva su etiqueta con línea guía (`texto_pantalla`); la fuente va al pie, dentro de la zona segura (no en y ≈ 1590).
- Música `calma`, `misteriosa` o `energica` según el tema, con sfx de interfaz (`whoosh`, `pop`, `ding`); `terror` solo en historias.
