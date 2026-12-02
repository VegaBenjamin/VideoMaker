---
name: guion
description: Escribe o pule el guion de un video vertical para Reels, TikTok y YouTube Shorts. Elige entre historia narrada (formato por defecto, terror y misterio, 60 a 120 s), explicación con un objeto protagonista (30 a 70 s) y divulgativo corto; cuida el gancho de los primeros 2 a 3 segundos, propone 3 ganchos alternativos, consulta las referencias de videos parecidos si el entorno las tiene, aplica técnicas de retención y valida el resultado con cinco subagentes publico-objetivo (Haiku), cada uno con una personalidad distinta de espectador. Úsala al empezar un video, cuando el usuario entrega una idea, un tema, una historia o un guion borrador, o pide mejorar el gancho, el largo, la tensión o la retención de un guion.
---

# Guion para video corto vertical

Etapa 1 del flujo. Entrada: una idea, un tema o un guion del usuario. Salida: `guion.md` aprobado en la carpeta del video. Los formatos de archivo y comandos están en `docs/contratos.md` (§2 y §6); aquí no se repiten.

## Elegir el formato

El entorno se usa sobre todo para **historias**. Elige el formato por lo que pide el usuario, y si no lo precisa, es historia (salvo que `retroalimentacion/instructivos.md` diga otra cosa). El estilo habitual de cada formato es el que fijen los instructivos; si no fijan ninguno, se busca en `estilos/` uno propio que corresponda y, si no hay, se anima sin estilo de carpeta con la skill `animacion-cinematografica`.

| Formato | Cuándo | Duración | Guía | Estilo habitual |
|---|---|---|---|---|
| **Historia** (por defecto) | Pide un video «sobre X» sin más, o terror, misterio, relato, leyenda, «qué harías tú» | 60–120 s (episodio interactivo: 95–120 s) | [historias.md](historias.md) | Cinematográfico 3D de historias |
| **Explicación con objeto protagonista** | Pide explicar cómo funciona algo, una noticia técnica o científica con un objeto reconocible (un chip, una cinta métrica, una consola) | 30–70 s | Sección de abajo | 3D de explicación con objeto |
| **Divulgativo corto** | Lo pide expresamente («un video educativo», «datos curiosos») o pide 10–45 s | 10–45 s | Resto de esta skill | Un estilo base |
| **Lanzamiento o presentación de producto** | Pide un video de su app, web, SaaS o producto, un lanzamiento, una demo, o entrega la URL del producto | 20–45 s | Sección de abajo | Ninguno: motion graphics con la marca (`motion-graphics/producto.md`) |

Anota el formato elegido en `guion.md` y, si lo elegiste tú, di en una línea por qué. Si la idea del usuario es un dato o un tema científico pero no dijo «explícalo» (las preguntas «por qué / cómo / cuánto» ya cuentan como pedir una explicación), propón la versión historia (qué le pasa a alguien que vive ese fenómeno) y deja la explicación como alternativa.

### Explicación con objeto protagonista

Una idea se descompone en 4–6 pasos causales y un **objeto 3D** grande y centrado desde el primer cuadro lo explica.

- **Gancho**: afirmación o pregunta concreta sobre algo que el espectador ya conoce («¿Por qué el gancho del metro está suelto?»), con el objeto en el cuadro 0.
- **Desarrollo**: una causa por plano; el mismo objeto cambia (de material, de ángulo, de escala) en vez de cortar a otro; cifras precisas.
- **Remate**: una frase corta que reformula el hallazgo; si hay cautela honesta, aquí («no es lo primero que pruebes»).
- **Verificable**: cita la fuente en texto en pantalla (una línea al pie, dentro de la zona segura) y no afirmes lo que no puedas respaldar.
- **Cierre**: llamado a compartir con alguien concreto («Envíaselo a ese amigo que…») o pregunta de una palabra.
- **Ritmo**: 3,0–3,3 palabras/s son habituales en la referencia; con edge-tts a +8 % calcula 2,6–2,8 (30 s ≈ 80 palabras; 60 s ≈ 160).

### Lanzamiento o presentación de producto

La fuente es la web del producto: antes de escribir, `.\vm.cmd web <url> <video>` y lee
`fuente_web/textos.md` (titular, secciones, beneficios, llamados, precios) y mira 2–3 capturas. Todo lo
que el guion afirme del producto sale de ahí o de lo que dijo el usuario: no inventes funciones, cifras,
clientes ni precios.

- **Gancho** (0–3 s): el problema que resuelve, dicho como lo siente el usuario («¿Tu equipo pierde la
  mitad del día buscando en qué va cada tarea?»), o la promesa del titular de la web reescrita en una
  frase oral; el producto ya en pantalla.
- **Producto** (3–8 s): qué es, en una frase, con el hero de la web en un mockup.
- **Beneficios** (2 a 4, uno por plano): cada uno ligado a una sección capturada (`seccion_NN.jpg`) y a
  un gesto (scroll, zoom, cursor, toque) sobre lo que dice la voz. Beneficio, no característica.
- **Prueba** (opcional): una cifra, un cliente o una cita que esté en la web.
- **Cierre**: logo, nombre o dominio y un llamado concreto que exista en la web («Pruébalo gratis en
  dominio.com»).
- **Tono y voz**: cercano y seguro, sin superlativos vacíos; voz enérgica y clara (con edge-tts: velocidad +4…+8 %
  y tono). Idioma: el del usuario, aunque la web esté en otro.
- **Ritmo**: 2,6–3,0 palabras/s; 30 s ≈ 80 palabras.

El público objetivo es el cliente del producto (no el seguidor de una cuenta de entretenimiento): el
los cinco agentes `publico-objetivo` lo evalúan como posibles usuarios, cada uno con su personalidad.

El resto de la skill (ganchos, retención, TTS, público) vale para todos los formatos; lo propio de la historia está en [historias.md](historias.md).

## Preparación

1. Si no existe carpeta de video: `.\vm.cmd nuevo "<tema>"` y anota la ruta devuelta.
2. `.\vm.cmd costos marcar <video> guion inicio` (y `fin` al terminar la etapa).
3. Lee `retroalimentacion/instructivos.md` completo: son las reglas que el usuario ha ido dejando con su feedback en videos anteriores y mandan sobre esta skill. Anota en `guion.md` una línea «Instructivos aplicados: …» con los que influyan en este video.
4. Si es la continuación de una serie, lee el `guion.md` y la «Biblia de la serie» del episodio anterior (ver [historias.md](historias.md)) antes de escribir.
5. Si el usuario entregó indicaciones junto con la idea (estilo, voz, escenas, plataforma, duración), guárdalas tal cual en una sección «Indicaciones del usuario» de `guion.md`; la skill `instrucciones-generacion` las usará.
6. Define el público con el usuario o dedúcelo del tema: edad, nivel de conocimiento, qué le interesa, qué lo haría deslizar. Un público vago ("todos") produce ganchos vagos. Si el usuario no lo dijo, propón uno concreto y deja constancia de que es un supuesto.

## Referencias de videos que rindieron (opcional)

Si el entorno tiene un módulo local de referencias (los comandos `referencias` y `ganchos` aparecen al ejecutar `vm.cmd ayuda`, y `CLAUDE.local.md` lo describe), consúltalo antes de elegir formato, duración, estructura y gancho, y sigue lo que indique ese archivo. Si no existe, escribe con los principios de esta skill y de [ganchos.md](ganchos.md).

Con o sin referencias:

- **Los instructivos del usuario** (`retroalimentacion/instructivos.md`) mandan sobre cualquier recomendación.
- **Se aprenden patrones, no se copian** frases, tramas, personajes ni escenarios de otros videos. Un gancho es una fórmula con huecos, no una frase: escribe el contenido propio.
- Si seguiste una referencia, deja constancia en `guion.md` (sección «Referencias seguidas»): qué se siguió, qué se tomó y con qué evidencia. Si no hubo, escribe «ninguna».

## El gancho: primeros 2 a 3 segundos

El espectador decide en ese lapso. El gancho funciona en tres capas a la vez, y las tres deben estar diseñadas:

- **Dicho**: la primera frase de la voz. Corta (≤ 9 palabras), concreta, sin saludo ni presentación.
- **Leído**: el texto en pantalla del primer cuadro (2–5 palabras que no repiten la voz sino la refuerzan o la tensan).
- **Visto**: lo que ya se ve en `t = 0` (movimiento o imagen intrigante; nunca pantalla vacía ni logo).

Criterios para elegir uno: crea una pregunta que solo se responde viendo; es específico (cifra, objeto, situación concreta) antes que abstracto; habla al público definido; es verdadero (el desarrollo debe cumplir lo que el gancho promete; si no, hay abandono y mala señal para el algoritmo). Evita "Hoy te voy a contar…", "¿Sabías que…?" sin dato detrás y cualquier introducción de marca.

**Entrega siempre 3 ganchos alternativos** con tipos distintos entre sí (p. ej. dato sorprendente, error común, pregunta). Para cada uno: frase dicha, texto en pantalla, imagen inicial y una línea de por qué funciona. Marca cuál recomiendas.

En una **historia** el gancho es la premisa en tres golpes (lugar cotidiano, anomalía, prohibición o regla) y dura 6–12 s en vez de 2–3: la primera frase igual debe plantear ya la situación, y la anomalía debe verse. Cómo escribirla y cómo variar los tres ganchos: [historias.md](historias.md), §1 y §8.

## Estructura y retención

- **Bucle abierto**: plantea una pregunta o promesa en el gancho y resuélvela tarde, no al segundo 8. Cada respuesta parcial abre otra pregunta menor.
- **Giro**: un cambio de expectativa hacia el 40–60 % del video ("pero eso no es lo raro…"). Evita que el video se perciba como lista plana.
- **Ritmo de frases**: alterna frases cortas (3–6 palabras) con alguna media (10–14). Una idea por frase. Sin subordinadas largas: se dicen mal y se leen peor en subtítulos.
- **Micro-ganchos internos** cada 5–8 s: un número, una contradicción, un "mira esto".
- **Cierre**: o bien invita a repetir (el final conecta con el inicio y el video funciona en bucle) o bien invita a comentar con una pregunta concreta que se responda en una palabra. Evita "dale like y suscríbete" genérico.
- No gastes segundos en contexto que el público no necesita para entender el giro.

## Largo por formato y plataforma

| Formato | Rango útil | Recomendado |
|---|---|---|
| Historia | 60–120 s (TikTok y Shorts la aceptan; en Reels, 60–90 s) | 90–120 s si es episodio interactivo; 60–90 s si es autónoma |
| Explicación con objeto | 30–70 s | 45–60 s |
| Divulgativo corto, TikTok | 15–60 s | 25–40 s |
| Divulgativo corto, Reels | 15–60 s (el alcance suele premiar < 45 s) | 25–40 s |
| Divulgativo corto, Shorts | hasta 60 s (3 min permitido, pero retiene peor) | 25–45 s |

En divulgativo, si el video va a las tres plataformas apunta a 30–40 s. Más corto es mejor mientras la idea quede completa: un video de 25 s visto hasta el final rinde más que uno de 55 s abandonado a la mitad. En historia, lo que retiene es la tensión, no la brevedad: 90–120 s se sostienen si algo cambia cada 8–15 s; si la historia no da para ello, acórtala.

**Conversión palabras ↔ segundos**: con la voz por defecto (ElevenLabs, Liam, `eleven_v4`, velocidad +12 %) se estiman ≈ 2,8 palabras por segundo contando pausas y cambios de escena (medido a velocidad normal: 2,5 palabras/s, 101 palabras = 40,7 s; +12 % lo acorta en proporción; verifícalo con `voz`). Guía: 30 s ≈ 80 palabras; 40 s ≈ 110; 20 s ≈ 55. Con edge-tts (es-CL, +8 %), ≈ 2,5–2,8: 30 s ≈ 75–85. Las historias se narran a 2,7–3,0 palabras/s de habla (tablas por tramo en [historias.md](historias.md)); con pausas dramáticas el total baja a ≈ 2,4–2,7. La duración real la fija `.\vm.cmd voz`; si cambia la velocidad o la voz, recalcula. Descuenta ≈ 0,12 s por cambio de escena.

## Escribir para ser dicho por un TTS

El guion se leerá con voz sintética, así que escribe cómo se pronuncia, no cómo se lee. El detalle está en la skill `voz`; lo esencial al redactar:

- Cifras y siglas que se lean bien: "veinte mil" mejor que "20.000" si el motor duda; siglas con letras separadas por espacio solo si hay que deletrearlas.
- Puntuación como directora de pausas: coma = pausa corta, punto = pausa mayor, puntos suspensivos con moderación.
- Frases sin trabalenguas ni palabras en inglés que el motor leería mal; si son imprescindibles, anótalas para revisarlas en la prueba de voz.
- Lee cada frase en voz alta mentalmente; si hay que respirar a mitad, divídela.
- La voz se sintetiza **por escena**: no partas una frase entre dos escenas (se entonaría como dos). En historias, además, hay recomendaciones de voz y pausas en la skill `voz` (sección de narración de historias).

## Evaluación del público objetivo

Con el borrador y los 3 ganchos listos, lanza **cinco** subagentes `publico-objetivo` (**haiku**, nunca otro modelo) en paralelo, en un mismo mensaje, cada uno con una personalidad distinta de quien está deslizando el feed. Todos comparten el público del video (edad, intereses); lo que cambia es cómo ven:

| # | Personalidad | Cómo ve y qué lo hace deslizar |
|---|---|---|
| 1 | **Pulgar rápido** | Poca paciencia, ve muchos videos seguidos, a veces sin sonido; desliza ante cualquier arranque lento, contexto o frase larga. Juzga sobre todo los 3 primeros segundos y el texto en pantalla. |
| 2 | **Curioso del tema** | Le interesa el tema y sabe lo básico; desliza si le cuentan lo obvio, si el dato es impreciso o si la promesa no se cumple. |
| 3 | **Escéptico** | Desconfía del clickbait y de las cifras exageradas; desliza si huele a mentira, a exageración o a publicidad. |
| 4 | **Busca entretención** | No quiere aprender sino sentir (sorpresa, humor, tensión, asombro); desliza si suena a clase o a lista plana. |
| 5 | **Compartidor** | Ve relajado de noche y piensa a quién se lo mandaría; juzga si el video da algo que comentar o reenviar, y la fuerza del cierre. |

Si el público del video lo pide (por ejemplo un lanzamiento, donde el espectador es un posible cliente), adapta las cinco personalidades a ese público manteniéndolas distintas entre sí. A cada uno pásale solo:

- el perfil del público (edad, intereses, nivel de conocimiento, contexto en que ve videos, qué lo hace deslizar) y **su** personalidad (nombre y descripción de la tabla),
- la plataforma,
- los 3 ganchos (dicho, texto en pantalla, imagen inicial),
- el guion por escenas.

Si es una historia, pídele además lo que indica [historias.md](historias.md) §8 (claridad de la premisa, curva de tensión, si adivina el giro, fuerza del cierre o de la decisión A/B). No le pases la biblia ni el plan de planos.

No les cuentes qué gancho prefieres, las intenciones del autor ni lo que dijeron los demás: su valor es ser espectadores independientes. Guarda en `guion.md` (sección «Evaluación del agente de público») una síntesis: tabla de votos (gancho elegido y segundo en que deslizaría cada personalidad), coincidencias (lo que marcan 3 o más), discrepancias relevantes y un resumen de cada informe. Pesa más lo que se repite entre personalidades que lo que dice una sola. Si marcan que un tramo hace deslizar o prefieren otro gancho, decide con criterio: cambia lo que tenga una razón concreta y verificable, y anota qué cambiaste y qué no. Máximo una iteración adicional de guion + evaluación; no entres en bucle.

## Formato de `guion.md`

```markdown
# <Título de trabajo>

## Idea original
<texto del usuario, sin editar>

## Indicaciones del usuario
<estilo, voz, escenas, etc., si las dio; si no, "ninguna">

## Formato
<historia | explicación con objeto | divulgativo | lanzamiento> · Persona: <segunda/primera/tercera> · Cierre: <cerrado | abierto | episodio interactivo> · Estilo propuesto: <nombre>

## Referencias seguidas
<referencia seguida (si el entorno tiene módulo de referencias): qué se tomó, con qué evidencia; o «ninguna»>

## Público
<perfil; marcar supuestos>  · Plataformas: <…> · Duración objetivo: <N s> (~<N> palabras)

## Gancho elegido
- Dicho: …
- Texto en pantalla: …
- Visual inicial: …
- Por qué: …

## Ganchos alternativos
1. <tipo> — dicho / pantalla / visual / por qué
2. …
3. …

## Guion por escenas
### escena_01 — gancho (≈3 s)
Narración: "…"
Idea visual: …
### escena_02 — desarrollo
…

## Biblia de la serie
<solo en historias en serie; plantilla en historias.md §6; si no aplica, omitir>

## Evaluación del agente de público
<informe íntegro + decisiones tomadas a partir de él>

## Estado de aprobación
- [ ] Aprobado por el usuario (fecha, gancho final, cambios pedidos)
```

Las escenas del guion son borrador; `instrucciones-generacion` las afina. Cada escena: una idea, 2–5 s, narración exacta. En una historia cada escena es un **plano** (3–5 s, objeto y luz anotados en «Idea visual»).

## Punto de control

Presenta al usuario los 3 ganchos (indicando cuál recomiendas), el guion y un resumen de la evaluación del público (no solo el enlace). **No avances a instrucciones hasta que el usuario apruebe**. Registra la aprobación en `guion.md` con el gancho final y los cambios que pidió, luego `.\vm.cmd costos marcar <video> guion fin`. Si el usuario comenta o pide cambios, procesa su mensaje con la skill `retroalimentacion` antes de corregir.

Referencia de tipos de gancho con ejemplos: [ganchos.md](ganchos.md).
