# Historias narradas (60–120 s)

Guía para escribir un relato que se narra con voz y se anima plano a plano. Es el formato por defecto del entorno. De las historias de referencia se aprenden **estructuras y recursos**; no se copian tramas, criaturas, escenarios ni frases. Cómo se anima y se ilumina: skill `animacion-cinematografica` y el estilo de historias que haya en `estilos/`, si existe. Cómo se pasa a planos: skill `instrucciones-generacion`.

## 1. Premisa en tres golpes

El espectador decide en 3 s y la historia tiene que quedar planteada en 6–12 s. Tres frases cortas, una por golpe:

1. **Lugar cotidiano** con hora o situación concreta: una lavandería a las dos de la mañana, una escalera de edificio, el último tren, una videollamada. Lo conocido hace que el espectador se ponga ahí.
2. **Anomalía**: un detalle que no debería ocurrir y se puede ver (una máquina que gira sola, un contador que cuenta hacia atrás). Visible, no abstracta.
3. **Prohibición o regla**: algo que no hay que hacer, o un plazo. Es la promesa del video: el espectador espera que se rompa.

Si no se puede decir en tres frases de ≤ 9 palabras cada una, la premisa está enredada: simplifica. La premisa es lo que se prueba con `publico-objetivo` y con los 3 ganchos.

## 2. Persona, tono y registro

- **Segunda persona del presente por defecto** («Bajas», «Abres»). El espectador es el protagonista: no tiene nombre, cara ni voz; en pantalla se ven sus manos y lo que tiene delante (punto de vista). Así se evita animar un protagonista y se gana inmersión.
- **Primera persona** (pasado o presente) cuando la historia es un testimonio o un «lo que me pasó»: da intimidad y permite una voz temerosa, pero obliga a un narrador sobreviviente (resta peligro). Úsala en relatos de recuerdo o confesión.
- **Tercera persona** solo para leyenda, crónica o historias con personajes que el espectador debe ver desde fuera (el narrador sabe más que ellos). Pide personajes animados con cara y gesto: más costo.
- **Dialecto: el de la voz elegida.** El tuteo neutro («coges» solo suena natural con una voz es-ES) sirve para es-CL y es-MX; evita el voseo y el «vosotros» salvo que el usuario lo pida.
- **Tono**: sobrio, concreto, casi de informe. El miedo sale de los hechos, no de adjetivos («un escalofrío recorrió…», «algo terrible» sobran). Sin exclamaciones ni bromas. Una sola emoción por tramo.
- **Frases**: media de 6–8 palabras, máximo 14–18; alterna con frases de 1–3 palabras («No miras.»). Sustantivos concretos y cifras concretas (120 km/h, tres golpes, piso 9) en vez de «muy rápido» o «varios».

## 3. Estructura, tiempos y palabras

Las cifras de palabras suponen habla continua a 2,7–3,0 palabras/s. Cada pausa dramática de 0,5–0,7 s cuesta ≈ 2 palabras: escribe hacia el extremo bajo del rango. La duración real la fija `.\vm.cmd voz`.

| Tramo | 60 s | 90 s | 120 s | Función |
|---|---|---|---|---|
| Gancho: premisa en tres golpes | 0–9 s · 24–27 pal. | 0–10 s · 27–30 | 0–12 s · 32–36 | Lugar, anomalía, regla. Primera palabra en el segundo 0 |
| Planteamiento | 9–17 s · 22–24 | 10–24 s · 38–42 | 12–30 s · 49–54 | Hora, contexto, quién eres, cómo se activa la regla |
| Escalada I | 17–30 s · 35–39 | 24–44 s · 54–60 | 30–60 s · 81–90 | Primera señal; la regla se pone a prueba; regla de tres |
| Escalada II | 30–42 s · 32–36 | 44–62 s · 49–54 | 60–86 s · 70–78 | Más cerca; mensaje tranquilizador que se invalida |
| Giro | 42–50 s · 22–24 | 62–74 s · 32–36 | 86–100 s · 38–42 | Lo que creías era falso; prueba material |
| Clímax o cliffhanger | 50–54 s · 11–12 | 74–81 s · 19–21 | 100–107 s · 19–21 | El peor momento, en el plano más cerrado |
| Cierre o decisión | 54–60 s · 16–18 | 81–90 s · 24–27 | 107–120 s · 25–30 | Desenlace, final abierto o «¿Qué haces?» (§6) |
| **Total** | **163–180 pal.** | **244–270** | **314–351** | |

Reglas del reparto:

- La historia propiamente dicha es ≈ 85–90 % del tiempo; el bloque de decisión ocupa los últimos 6–10 s.
- El giro cae en el 60–70 % del video, no en el 40–50 % del divulgativo: la tensión necesita recorrido.
- Cada 8–15 s tiene que cambiar algo (una señal nueva, un objeto, un dato): es el equivalente del micro-gancho de la skill `guion`.
- 60 s: una sola regla y un solo lugar. 90 s: añade un segundo lugar o un aliado. 120 s: admite dos escaladas completas, un aliado ambiguo y un giro doble. Mejor una historia de 60 s apretada que una de 120 s estirada.

## 4. Recursos de tensión

Ejemplos originales; adáptalos, no los copies.

| Recurso | Cómo funciona | Ejemplo |
|---|---|---|
| Prohibición que se transgrede | Se enuncia en el gancho, se recuerda a mitad y se cumple (o se rompe) en el clímax | Un cartel en la entrada del museo: «No cuentes los cuadros». Al final, ya llevas treinta y siete. |
| Cuenta atrás visible | Un reloj, un contador o una batería da fecha límite sin explicarla | El marcador de la báscula del mercado baja de 60 a 0 mientras sigues de pie sobre ella. |
| Regla de tres | Tres repeticiones con variación; la tercera rompe el patrón | Un timbrazo, dos timbrazos… la tercera vez el timbre suena desde dentro de tu casa. |
| Dato que invalida un mensaje tranquilizador | Alguien te calma; un detalle verificable demuestra que no puede ser verdad | «Tranquila, la cuatro la dejó prendida el técnico.» Pero la cuatro no tiene enchufe: el cable cuelga cortado. |
| Prueba material del giro | El giro se ve, no se cuenta: un objeto, una foto, una grabación | En la cámara del pasillo, tu puerta se abre sola a las 3:12. Son las 3:12. |
| Lo que no se muestra | La criatura queda fuera de cuadro; se ve su sombra, su reflejo o su efecto | Solo se ve el vaho de una respiración en el vidrio, desde el lado donde no hay nadie. |
| Aliado ambiguo | Quien te ayuda da órdenes sin explicar; no sabes si confiar | El guardia te susurra «sigue caminando» sin mirarte. |
| Dilema sin salida buena | Las dos opciones tienen un costo | Abrir la puerta o quedarte a oscuras con lo que respira detrás. |

**Pausa antes de la palabra clave.** Pon un punto (no coma) antes de la palabra que importa y deja que ocupe una frase corta: «Abres la puerta. Y está vacío. Todo.» Una pausa de 0,5–0,7 s antes de la palabra clave tensa más que cualquier adjetivo. Máximo 2 o 3 por video: si todo se pausa, nada pesa.

**Largo de frases por tensión**: en calma, 8–14 palabras; al subir la tensión, 3–6; en el clímax, 1–3 palabras sueltas.

## 5. Escribir para la cámara

Cada frase tiene que poder verse en un plano de 3–5 s. Antes de dejar una frase, hazte tres preguntas:

1. **¿Qué se ve mientras se dice?** Si la respuesta es «una persona sintiendo miedo», no sirve. Cámbiala por un objeto y una luz.
2. **¿Qué objeto cuenta esto?** Un reloj que se detiene, un teléfono que vibra, un panel que cambia de número, una luz que se apaga, un cable cortado, una huella húmeda. Los objetos con texto o con cifra (cartel, pantalla, contador) cuentan la historia sin gastar voz y permiten el recurso «dato que invalida».
3. **¿Cuánta información cabe?** Una idea por plano. Si la frase tiene un «y además», son dos planos.

En vez de explicar emociones, muestra la acción que las produce:

| Explica (evitar) | Muestra (preferir) |
|---|---|
| «Sientes mucho miedo.» | «Tus dedos buscan el interruptor. No hay interruptor.» |
| «Algo no está bien.» | «El segundero de tu reloj va al revés.» |
| «Estás completamente solo.» | «Dices hola. Responde tu propia voz, medio segundo tarde.» |

Escribe además el **objeto y la luz** de cada tramo en el guion (columna «Idea visual» de `guion.md`): `instrucciones-generacion` los convertirá en planos. Prefiere decorados con pocos objetos muy reconocibles y **una luz motivada** (fluorescente, farola, pantalla de teléfono, linterna): una sola fuente que se apaga o parpadea da más susto que diez objetos.

Reglas de sincronía que facilitan la animación:

- Cada **frase se corta en un punto o una coma**, nunca a mitad: la voz se sintetiza por escena (por plano) y una frase partida suena como dos frases.
- La **palabra clave** va al final de un plano (el corte cae justo después) o al inicio del siguiente (la imagen cambia y la palabra aparece con ella).
- Los hechos que disparan un efecto (un golpe, un apagón) se dicen con una palabra única y repetible («Golpe.», «Apagón.») para anclar sfx y cambio de luz con `palabra:` y `VM.cue()`.

## 6. Cierres

| Cierre | Cuándo | Cómo |
|---|---|---|
| **Desenlace cerrado** | Relato autónomo, historia de 60–90 s | La regla se cumple o se rompe y se ve la consecuencia. Última frase corta que reencuadra (la «moraleja» es un hecho, no una lección). Si encaja, la imagen final enlaza con la primera (bucle) |
| **Final abierto** | Misterio o historia de «¿y si…?» | Se resuelve la acción pero no la causa; el último plano muestra algo que no encaja. Cierra con una pregunta concreta para comentarios («¿Qué había en la cuarta?») |
| **Episodio interactivo** | Serie; mayor participación (los comentarios suben en las continuaciones) | Termina en una decisión con dos opciones malas y distintas, y se retoma en el episodio siguiente |

### Episodio interactivo

- **Bloque de decisión (6–10 s)**: pregunta («¿Qué haces?»), opción A, opción B, llamado a seguir. Cada opción es una acción de 5–8 palabras y concreta, que se pueda dibujar como tarjeta con un objeto («La A: miras el vidrio. La B: subes a oscuras»). Las dos deben tener un riesgo creíble; si una es obviamente buena, no hay dilema.
- **Tarjetas**: texto en pantalla (`texto_pantalla`) con letra A y B más el título corto de cada opción; resalta cada una al nombrarla (el animador lo sincroniza con `VM.cue`). Si el estilo no define las tarjetas, descríbelas en `visual.descripcion`.
- **Abrir el episodio siguiente**: primera frase = resultado de la elección («Ganó la A.») y acción inmediata; sin recapitular. Un recordatorio mínimo (un objeto del episodio previo en el primer plano) basta para quien llega nuevo. Si el usuario no ha dicho qué opción ganó, pregúntalo antes de escribirlo; no la inventes. Para no dejar callejones, esboza al menos la rama A y la B del siguiente episodio en la biblia.
- **Una sola subtrama por episodio**: la serie avanza una regla o un lugar por episodio. El cliffhanger de cada uno debe ser un problema nuevo, no una repetición del anterior.

### La biblia de la serie (en `guion.md`)

Para historias en serie, mantén en `guion.md` una sección «Biblia de la serie» que se copia al siguiente episodio (y que `instrucciones-generacion` vuelca al bloque `mundo` de `instrucciones.json`):

```markdown
## Biblia de la serie
- Premisa y tono: <una línea>
- Persona y voz: <segunda persona, voz es-XX-…, velocidad>
- Reglas del mundo: <reglas que no se rompen entre episodios, p. ej. «lo que gira solo no debe detenerse»>
- Personajes: <id: aspecto en una línea, rol, qué sabe>
- Decorados: <id: descripción, luz, objetos fijos, video y escena donde ya está construido>
- Utilería reutilizable: <id: qué es, dónde aparece, qué texto o cifra muestra>
- Luces: <id: color y comportamiento (fluorescente frío que parpadea, ámbar de pantalla)>
- Episodios: <n · título · decisión A/B · opción elegida · estado al final>
```

Los ids (`lavanderia`, `secadora_4`, `cartel`) se usan igual en todas las piezas: es lo que permite reutilizar el decorado ya construido.

## 7. Límites de contenido y originalidad

- **Tensión y sugerencia antes que violencia explícita.** Sin sangre ni daño gráfico a personas; el susto sale de lo que se insinúa. Es lo que sostiene la tensión y lo que las plataformas toleran: la violencia gráfica baja el alcance.
- **Nada de personas reales** (nombres, rostros, direcciones ni sucesos reales presentados como verdad). Las «historias reales» o «casos» son ficción, y si se presentan como tales se dice. Sin menores en peligro, autolesión, suicidio ni discriminación como motor del miedo.
- **Originalidad**: de una referencia se toma la mecánica (por ejemplo, prohibición + cuenta atrás + prueba material + decisión), no su contenido: ni sus escenarios, criaturas ni frases reconocibles. Si el entorno tiene biblioteca de referencias, compara la premisa con ella antes de aprobar y reescribe lo que se parezca.
- Una historia debe poder contarse sin que el espectador conozca otras: no dependas de saber la serie de otra cuenta.

## 8. Entregables en la etapa de guion

- **Tres ganchos** de tipos distintos (casi todos serán `historia`; varíalos por mecánica: la anomalía visible, la regla, la frase que invierte lo cotidiano). Para cada uno: lo dicho (las tres frases de la premisa), el texto en pantalla (una historia suele usar solo subtítulos: déjalo vacío o con un rótulo dentro del mundo, como un cartel) y la imagen inicial (la anomalía ya visible en `t = 0`). Marca el recomendado.
- **Guion por escenas = escaleta de planos**: por escena, narración exacta, objeto y luz, y el tramo narrativo (gancho, escalada, giro…). Las escenas son planos de 3–5 s (`instrucciones-generacion` los afina).
- **Biblia** (si es serie o si el usuario quiere continuar).

**Qué pedirle al subagente `publico-objetivo`** (además de lo habitual): que reporte en qué segundo se entiende la premisa y si la regla le queda clara; dónde sube y dónde baja la tensión (y dónde la historia «se estira»); si el giro lo sorprende o lo adivinó antes; si el cierre o la decisión le da ganas de comentar o de ver el siguiente episodio, y si las opciones A y B son distintas y creíbles. No le pidas opinar sobre la imagen ni la música (no las ve): evalúa guion, voz y texto en pantalla.

## 9. Ejemplo original: «Secadora 4» (60 s, episodio interactivo)

**Premisa en tres golpes**: lavandería del sótano a las 2 a. m. (lugar) · la secadora 4 gira vacía y, desde dentro, se marca una mano en el vidrio (anomalía) · un cartel: «Si se detiene, sal sin mirar» (regla).
**Giro**: la mano ya no está en el vidrio sino en el pasamanos de la escalera, húmeda: lo que la dejó acaba de subir. **Cierre**: decisión A (mirar el vidrio) o B (subir a oscuras).
**Estilo y sonido sugeridos**: cinematográfico 3D de historias; música `terror` con `intensidad` que crece hasta el 85 % y cae al final; fluorescente frío contra ámbar de la secadora.

| # | Tiempo | Plano | Qué se ve | Narración |
|---|---|---|---|---|
| 1 | 0–3,2 | General, picado, grúa que baja | Sótano con tubos fluorescentes, hilera de secadoras apagadas; solo la 4 tiene luz ámbar; entras | «Bajas a lavar a las dos de la mañana.» |
| 2 | 3,2–6 | Detalle, dolly-in | Ventanilla de la 4, tambor vacío girando | «La secadora cuatro gira sola. Vacía.» |
| 3 | 6–9 | Primer plano | Cartulina con cinta, letra manuscrita; un tubo parpadea | «Un cartel: “Si se detiene, sal sin mirar.”» |
| 4 | 9–13 | Punto de vista, medio | Tus manos cargan la secadora 1; al fondo, la 4 desenfocada | «Cargas tu ropa en la uno. Fingiendo que no la ves.» |
| 5 | 13–17 | Detalle, contrapicado | En el vidrio de la 4 aparece una palma húmeda, lenta | «En su vidrio se marca una mano. Desde dentro.» |
| 6 | 17–20 | Medio, cámara fija con deriva | Tú de espaldas; el tambor de la 4 frena y para | «De pronto, la secadora cuatro se detiene.» |
| 7 | 20–24 | Primer plano, vidrio de la 4 | Tres golpes que empañan el vidrio desde dentro | «Golpe. Golpe. Golpe. Tres, desde dentro del tambor.» |
| 8 | 24–30 | General, dolly hacia atrás | Pasillo largo hacia la escalera, tú caminas con el canasto | «Tomas el canasto. Caminas hacia la escalera, sin mirar atrás, contando tus pasos en voz baja.» |
| 9 | 30–35 | Detalle, teléfono | Vibra el móvil; mensaje de la administración | «Te llega un mensaje de la administración: “Tranquila, la cuatro la dejó prendida el técnico.”» |
| 10 | 35–38,5 | Detalle, paneo lento | Un cable cortado cuelga de la pared, sin enchufe | «Pero la cuatro no tiene enchufe. El cable cuelga cortado.» |
| 11 | 38,5–42 | Medio, travelling lateral | Los fluorescentes se apagan uno tras otro | «Sobre ti, un fluorescente se apaga. Luego otro.» |
| 12 | 42–46 | Punto de vista, primer plano | Tu mano a punto de agarrar el pasamanos: una huella húmeda | «La marca ya no está en el vidrio. Está en el pasamanos.» |
| 13 | 46–50 | Contrapicado, POV | La escalera a oscuras; gotea | «Y todavía gotea. Lo que la dejó acaba de subir.» |
| 14 | 50–54 | Cenital, general | Todo apagado; solo la 4 vuelve a girar, tú en el centro | «Detrás de ti, la cuatro vuelve a girar.» |
| 15 | 54–60 | Medio con tarjetas A/B | Tu silueta entre la 4 y la escalera | «¿Qué haces? La A: miras el vidrio. O la B: subes a oscuras.» |

Por qué funciona: la premisa queda en 9 s; el cartel es la regla; la escalada usa regla de tres (golpes) y un dato que invalida el mensaje tranquilizador (cable cortado); el giro se ve (la huella en el pasamanos) y no se explica; la criatura nunca aparece; casi todos los planos son objetos, manos o luz. Palabras ≈ 150: por debajo del rango de la tabla porque hay pausas y el bloque de decisión es lento. Efectos sugeridos (todos generados con Stable Audio 3, con su `prompt`): gota bajo en el plano 1, `golpe_grave` en los tres «Golpe» del plano 7 (con `en` en segundos, porque la palabra se repite), `tension_cuerda` 2,5 s antes del plano 12 y `sub_caida` en «pasamanos» (nombres y cuándo usarlos: `assets/sfx/README.md`).
