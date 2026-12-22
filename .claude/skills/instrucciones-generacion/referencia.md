# Referencia: vocabulario de planos, cámara y transición

Vocabulario de consulta para escribir la idea de cada escena y para quien anima; **no es una plantilla ni se exige copiar sus fórmulas**. `visual.tipo` es texto libre validado solo como no vacío (`docs/contratos.md` §3); estos valores son convenciones del proyecto para que el plan, el animador y los estilos hablen el mismo idioma. Si usas otro, la idea de la escena lo aclara. Lo común a todas las escenas (luz, cámara, ritmo) va en `direccion`, no se repite aquí.

## Tipos de visual

| `visual.tipo` | Cuándo | Qué debe quedar claro en la idea |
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
| `plano_general`, `plano_medio`, `primer_plano`, `plano_detalle`, `punto_de_vista` | Historias y explicaciones cinematográficas: la escena es un plano de cámara (sección «Gramática de planos» más abajo) | Qué se ve y qué pasa; las piezas del mundo (decorado, personajes) se nombran por su id |
| `interfaz` | Tarjetas A/B, pantalla de móvil, cámara de seguridad, panel que ocupa todo el cuadro | Qué texto o cifra muestra y cómo cambia |

La `descripcion` es la **idea** en 1–3 frases. Si un momento debe coincidir con una palabra, nómbrala («cuando dice «azul», el cielo se enciende»); los segundos los dicta la voz, no el plan.

## Cámara

| Intención (opcional en `camara`) | Uso |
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

En estos formatos cada escena es normalmente **un plano**: una posición de cámara con un decorado, una luz y una acción. El animador construye mundos con profundidad, luz y cámara (skill `animacion-cinematografica` y el estilo elegido); el plan solo dice qué se ve en cada uno.

## Dónde va cada cosa

| Campo | Contenido en un plano |
|---|---|
| `visual.tipo` | La **escala**, si importa: `plano_general`, `plano_medio`, `primer_plano`, `plano_detalle`, `punto_de_vista` o `interfaz` |
| `visual.descripcion` | La idea en 1–3 frases: qué se ve, qué pasa, qué no puede faltar |
| `fisica` | La cadena causal de la acción, en una línea |
| `camara` | Opcional: una intención («nos acercamos a la pantalla»), no una coreografía |
| `transicion_entrada` | Casi siempre `corte` (el corte es el lenguaje de la historia); otras solo si están motivadas (sección «Cortes») |
| `texto_pantalla` | Solo texto **añadido** sobre la imagen: tarjetas A/B, rótulo de fuente, una cifra. El texto del mundo (cartel, pantalla de móvil, contador) se menciona en la idea |
| `sfx`, `notas` | Ver «Música y efectos»; `notas` para continuidad que `direccion.continuidad` no cubra |

Ángulo, decorado, luz, personajes y utilería no llevan cabecera: el decorado y los personajes se nombran por su id del bloque `mundo`; la luz general es de `direccion`.

## Tipos de plano

| `visual.tipo` | Qué muestra | Para qué sirve | Ejemplo de uso |
|---|---|---|---|
| `plano_general` | El decorado entero, la figura pequeña | Situar, dar soledad o amenaza; primer plano de un lugar nuevo | Sótano visto desde arriba con una sola secadora encendida |
| `plano_medio` | La figura de la cintura hacia arriba, o el objeto con su entorno | Acción, diálogo, aliado | Tú de espaldas frente a la escalera |
| `primer_plano` | Rostro, mano, objeto que llena el cuadro | Emoción, tensión, prueba | La palma húmeda en el vidrio |
| `plano_detalle` | Un objeto pequeño, casi abstracto (contador, cable, cerradura) | «Reloj» narrativo, dato que cuenta la historia | El cable cortado; la cifra de un contador |
| `punto_de_vista` | Lo que ve el espectador, con **sus manos y piernas** en el cuadro | Inmersión en segunda persona | Tus manos cargando la secadora |
| `interfaz` | Pantalla o tarjeta a cuadro completo | Mensajes, cámaras de seguridad, decisión A/B | Mensaje de la administración en el móvil |

Ángulos (combinables con cualquier escala; se mencionan en la idea solo si la intención lo pide): **nivel** (neutro), **picado** (desde arriba: vulnerabilidad), **cenital** (desde 90°: mapa, soledad, 2–4 por video), **contrapicado** (desde abajo: amenaza, grandeza, 1–3 por video), **holandés** (cámara inclinada: desorientación, solo en el clímax).

## Movimientos de cámara

Vocabulario para describir una intención de cámara (el animador elige los valores). Todos arrancan y terminan suave (`power2.inOut` o `sine.inOut`); la cámara casi nunca está quieta (deriva de 1–2 %/s en planos hablados).

| Movimiento | Qué hace | Cuándo | Ejemplo |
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
- **Cambios dentro del plano**: parpadeo, apagón, pulso periódico de farolas, pantalla que se enciende, rojo total. Menciónalos con su disparador («al decir «Luego otro», el tubo de la izquierda se apaga»).
- **Contraluz y sombras de contacto**: siluetas ante una fuente; sombra bajo cada figura.

Las luces que se repiten se definen una vez en `direccion.luz` o `mundo.luces` y se llaman por id.

## Decorado, utilería y acción

- **Decorado**: pocos objetos y muy reconocibles; una forma de entrar al cuadro (puerta, escalera) y una de salir. Descríbelo en `mundo.decorados` una vez y nómbralo por id en cada plano.
- **Utilería que cuenta la historia**: objetos con texto o cifra legibles (cartel, contador, pantalla, cable). Cada uno tiene un id, su texto exacto y sus estados (`mundo.utileria`). El texto del mundo debe leerse bien y quedar dentro de la zona segura (x 190–890, y 290–1440; un máximo de 700 px de ancho).
- **Acción**: un verbo por plano, con la palabra que lo dispara si importa: «la palma aparece y, al decir «mano», se desliza hacia abajo hasta detenerse».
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
- **Algo que seguir** dentro del plano; en explicaciones, el propio mecanismo que avanza con la voz (principios-animacion): un cambio de luz, un objeto que entra, un micromovimiento de cámara, un texto del mundo que cambia.

## Cortes y palabras clave

Cada plano es una escena, y cada escena se sintetiza y mide por separado, así que **el corte cae en el límite entre dos narraciones** (con ≈ 0,12 s de pausa):

- Para que el corte coincida con la palabra clave, ponla **última** del plano que termina (el golpe de imagen llega justo después) o **primera** del plano que empieza (cambia la imagen y entra la palabra).
- Parte la narración en puntos o comas, nunca a mitad de una frase.
- Para sostener un plano tras la última palabra (silencio tenso), sube `duracion_min_s` por encima de lo que dure la voz; para un plano sin voz, `narracion: ""` y `duracion_min_s` > 0 (1–2 s antes de un susto funciona).
- Dentro del plano, ancla luces, golpes y cambios a palabras con `VM.cue()` (nombra la palabra en la idea: «al decir «Golpe»…») y los sfx con `en: "palabra:<texto>"`. Si la misma palabra se repite en el plano, ancla el efecto en segundos: la forma `palabra:x#2` del contrato puede no pasar `validar`, que compara el texto con la narración sin el sufijo; compruébalo con `.\vm.cmd validar` y mira el tiempo real en `tiempos.json`.
- **Transiciones**: `corte` seco en más del 85 %; un corte «disfrazado» (la cámara pasa tras un objeto en primer término y se sale en otro plano) se menciona en la idea de ambos planos; la máscara elíptica («párpado») para abrir los ojos, y el destello o el rojo total como golpe puntual. Los fundidos a negro no son parte del lenguaje de estas historias, salvo el cierre.

## Declarar lo que se repite: bloque `mundo`

El bloque `mundo` (raíz de `instrucciones.json`) lista las **piezas** que se construyen una vez y se reutilizan entre planos (y entre episodios), **una frase cada una**. Cada id se convierte en un archivo `escenas/mundo/<id>.js` (`docs/contratos.md` §5).

```json
"mundo": {
  "decorados": {
    "lavanderia": {"descripcion": "Sótano con seis secadoras industriales en la pared izquierda y la escalera al fondo a la derecha", "luz": "tubos fluorescentes fríos que parpadean; ámbar solo dentro de la secadora 4", "reutiliza": null}
  },
  "personajes": {
    "tu": {"descripcion": "Punto de vista en segunda persona; se ven manos con manga gris y las piernas; sin rostro"}
  },
  "utileria": {
    "cartel": {"descripcion": "Cartulina blanca con cinta, letra manuscrita", "texto": "SI SE DETIENE, SAL SIN MIRAR"},
    "secadora_4": {"descripcion": "Secadora industrial que gira sola", "estados": ["girando", "detenida", "girando de nuevo"]}
  },
  "luces": {"fluorescente_frio": "azul grisáceo, 3 tubos, parpadeo irregular"},
  "reglas": ["Lo que gira solo no debe detenerse."]
}
```

Reglas:

1. **Un id por elemento**, en minúsculas con guion bajo; se usa igual en todas las escenas.
2. **Declara solo lo que aparece en 2 o más planos** (o en varios episodios). Lo que sale una vez se describe en la idea del plano.
3. **`reutiliza`**: ruta de la escena de un episodio anterior donde ya está construido; el animador copia su código en vez de redibujarlo. `null` si es nuevo.
4. **`estados` y `texto`** fijan lo que debe verse y no cambiar entre planos (el mismo cartel con el mismo texto).
5. **Continuidad**: lo que un plano deja cambiado (un tubo apagado) va en `direccion.continuidad` o en la idea de ese plano; el mundo lo registra en `cambios`.

## Música y efectos para historias

- **Música**: `tipo: procedural`, `animo: terror` para sustos y amenaza; `animo: tension` para misterio y suspenso sin susto; `misteriosa` o `calma` si el relato es sereno. `bpm` lo ignoran `terror` y `tension`. Volumen por defecto (−20 dB) y la voz manda.
- **`musica.intensidad`**: curva `[{"t": fracción, "v": 0..1}, …]` o preajuste (`creciente`, `plana`, `pico_medio`). Ordena los puntos por `t` creciente. El clímax musical (golpe grande y barrido de cola) cae donde la curva alcanza su máximo; los golpes menores, antes. Escribe la curva con el giro y el clímax del guion; ajusta `t` con los tiempos reales tras `.\vm.cmd voz` (la música se genera en `unificar`).
  Ejemplo para un video de 60 s con giro al 70 % y clímax al 85 %: `[{"t":0,"v":0.15},{"t":0.3,"v":0.3},{"t":0.7,"v":0.7},{"t":0.85,"v":1.0},{"t":1.0,"v":0.4}]`.
- **Efectos de relato**, todos con Stable Audio 3 (`prompt` + `duracion` en cada sfx; ver SKILL.md, `sfx`). Tipos habituales (nombres de guía, no archivos): golpe grave, caída sub-grave, susurro, respiración, viento, pasos, puerta, chirrido, estática, trueno, gota, campana lejana, cristal, cuerda de tensión, tictac; descríbelos con el objeto y el lugar de la escena (pasos «on a concrete stairwell», puerta «heavy metal fire door»). Mezcla de referencia: −14 a −8 dB; graves y ambientales de −16 a −12; golpes y sustos de −8 a −6.
- **Susto**: una cuerda de tensión unos 2,5 s antes (`en` en segundos relativos al plano, o en una palabra anterior) y un golpe grave (+ caída sub-grave si cierra un tramo) en la palabra clave con `palabra:`. No apiles más de 1–2 efectos por plano.
- **No dupliques el golpe de la música**: `terror` ya trae un golpe grande, con un hueco de ≈ 1,5 s antes, en el máximo de la curva. En ese instante no pongas otro golpe grave; úsalos en los sustos menores.
- **Sonido como costura**: al menos una vez por video, el ambiente del lugar siguiente entra 0,3–0,6 s antes del corte (`en` negativo respecto del plano nuevo o anclado a la última palabra del anterior), o el del plano que termina se prolonga sobre el siguiente. Une dos planos mejor que un barrido.
- **El material suena a lo que es**: papel, madera, metal, vidrio y agua no comparten efecto; el `prompt` nombra el material del objeto que se ve.
- **Ambiente de apertura**: viento o gotas al inicio de un plano nuevo de lugar; tictac para cuenta atrás; estática para pantallas y señales (todos generados con su `prompt`). Mejor silencio que ruido sin motivo: una pausa sin efectos tras un susto vale más que otro golpe.

## Bocetos (opcional)

No hay storyboard en el flujo normal: la referencia visual real es la escena ancla. Si el usuario pide ver bocetos de composición, `.\vm.cmd storyboard <video>` renderiza los `storyboard/escena_NN.html` que se escriban con `motor/vm-boceto.js` y arma `storyboard/hoja.png`; con ≤ 15 miniaturas queda legible. Un boceto es el momento más representativo del plano (figuras, encuadre, luz, texto dentro de la zona segura), no el aspecto final, y ninguna etapa lo toma como entrada.

## Explicación con objeto protagonista (3D)

Misma gramática con otro reparto:

- Un **objeto 3D protagonista** grande y centrado desde el cuadro 0; el decorado es un fondo oscuro con halo cálido y partículas, no un lugar.
- Menos cortes y más **transformación**: el objeto cambia de material, ángulo o escala dentro del plano (acero a vidrio a rojo mate); un plano dura 3–6 s con 1–3 cambios internos cada 1–2 s.
- Proporción orientativa: ≈ 50 % planos de objeto (general o medio, con órbita y dolly), ≈ 30 % detalles y cifras héroe, ≈ 20 % interfaz (tarjetas, fuente, cierre de compartir).
- Cada causa lleva su etiqueta con línea guía (`texto_pantalla`); la fuente va al pie, dentro de la zona segura (no en y ≈ 1590).
- Música `calma`, `misteriosa` o `energica` según el tema, con sfx de interfaz (`whoosh`, `pop`, `ding`); `terror` solo en historias.
