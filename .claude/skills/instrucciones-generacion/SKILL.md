---
name: instrucciones-generacion
description: Convierte el guion en el plan del video (instrucciones.json) - fija una sola vez las decisiones comunes en el bloque direccion (look, personajes, lugares, luz, cámara, ritmo), declara el mundo compartido y parte la narración exacta en escenas con la idea de lo que se ve, la lógica física de la acción, voz, música y efectos. No hay storyboard. Úsala cuando el guion está escrito y toca planificar las escenas, o al validar el plan.
---

# Plan del video (`instrucciones.json`)

El plan existe para que quien anime **sepa qué animar con las decisiones grandes ya tomadas**, y
para que veinte escenas hechas por varios agentes parezcan un solo video. Lo consigue con tres cosas
breves, no con bocetos:

1. **`direccion`**: las decisiones comunes, escritas una vez.
2. **`mundo`**: la lista de piezas que se construyen una vez y se reutilizan (personajes, decorados,
   utilería, luces).
3. **`escenas`**: la narración exacta y, por escena, la **idea** de lo que se ve.

No hay storyboard ni parada de aprobación: el primer animador construye el mundo y una escena ancla
terminada, después de comprobar la pose de cada escena, y esa es la referencia visual del resto (ver `.claude/agents/animador.md`).

Formato completo: `docs/contratos.md` §3. Gramática de planos, por si hace falta vocabulario:
[referencia.md](referencia.md) (consulta, no plantilla).

## 1. Antes de la voz: dividir en escenas

1. `.\vm.cmd costos marcar <video> instrucciones inicio`. Escribe `titulo`, `publico`, `plataformas`, `tipo_video` y las
   escenas con `id`, `proposito` y `narracion` **exacta** (cada línea `>` del guion es una escena, o varias contiguas de
   una misma imagen). Una línea de otro personaje (`[NOMBRE]`) es su propia escena con `"personaje"`.
2. Voz, música y subtítulos: solo lo que se aparte de los ajustes del formato (`tipo_video` ya los trae).
3. `.\vm.cmd validar <video> --voz`, `costos marcar <video> instrucciones fin` y `produccion <video> --hasta voz`.

## 2. Con los tiempos reales: plan visual

1. `costos marcar <video> instrucciones inicio`. Mira cuánto dura cada escena en `tiempos.json`: una de más de 6 s
   necesita que pase algo en el medio; una de menos de 1,5 s, una imagen que se lea de golpe. Lee los instructivos de
   `retroalimentacion/instructivos/` que toquen.
2. **Estilo**: el pedido o el del formato (`CLAUDE.md`, `CLAUDE.local.md`). Lee su `SKILL.md`. La paleta y las fuentes
   de este video salen del tema, del ánimo o de la marca.
3. **`direccion`** (abajo) y **`mundo`**: una frase por personaje, decorado, utilería o luz que salga en más de una
   escena. Si la pieza existe en la biblioteca (`.\vm.cmd biblioteca buscar <texto>`), nómbrala.
4. **`se_entiende`** y la idea de cada escena, el texto en pantalla y los efectos (con `prompt` en inglés y `duracion`).
5. `.\vm.cmd validar <video>` y `costos marcar <video> instrucciones fin` (abre sola la etapa de animación).

### `se_entiende`

Una frase con lo que alguien sin sonido debe comprender al ver la escena. Se escribe **antes** que la descripción
visual y sirve para juzgar la pose. Nombra la causa, no el adorno. Bien: «El gas nace dentro y empuja la bolsa hacia
afuera». Mal: «Se ve la batería con burbujas y luz dramática». Si no puedes escribirla, la escena no tiene idea.
En una explicación, las frases leídas seguidas deben contar la cadena completa: qué parte es, qué hace, qué falla y qué
se nota por eso.

## En motion y lanzamientos

Usa el plan de `../motion-graphics/direccion.md`. Añade a `direccion` el resumen `motion` y
los `enlaces` entre escenas. Distingue dónde la mirada sigue de paso y dónde se detiene para leer o actuar. Describe el estado que cambia en cada plano y su consecuencia.
Agrupa la acción y su respuesta en el mismo HTML cuando sea posible. El ancla es la prueba
del producto o transformación gráfica más exigente. Declara los componentes compartidos del
diseño y las funciones de enlace en el mundo. En 2D pueden ser módulos DOM/SVG.

Sin voz, la acción puede nacer de lo que se ve o se lee. Usa `narracion: ""`, `duracion_min_s`
positiva por escena y `subtitulos.activo: false`. Con música, ejecuta `musica <video>` tras
la voz y pasa la ruta de `pulsos.js` al animador. Pide el segundo local de los contactos para
ajustar los efectos antes de unificar.

## El bloque `direccion`

Texto breve (en total, media página). Cada campo dice una decisión y su porqué en una o dos frases;
quien anima tiene libertad dentro de eso.

```json
"direccion": {
  "look": "Qué se busca visualmente y qué debe sentir el espectador. Técnica (3D low-poly nocturno, motion de interfaz…), nivel de detalle, acabado.",
  "luz": "La lógica de luz del video: fuente principal y dirección, contraste, qué emite luz, cómo cambia a lo largo del arco.",
  "camara": "Lenguaje de cámara: qué tipos de plano dominan, cuánto se mueve, cómo se corta.",
  "ritmo": "Cuándo se corta y cuándo se sostiene el plano para entender; dónde se frena y dónde se acelera.",
  "personajes": "Qué hace reconocible a cada uno (silueta, proporción, color, actitud) y cómo se mueve.",
  "texto": "Tratamiento del texto en pantalla y de los subtítulos.",
  "continuidad": "Lo que debe mantenerse entre planos: estado de objetos, dirección de miradas y de movimiento, hora, clima.",
  "firma": "escena_NN: el plano que se recuerda, el que solo este estilo puede hacer (una revelación de escala, un plano continuo, una transición hecha con la materia del estilo). Va en el pico emocional.",
  "ancla": "escena_NN: la escena más representativa (personaje u objeto principal en su lugar, con la luz del video). Se anima primero.",
  "evitar": "Lo que este video no debe hacer."
}
```

## La idea de cada escena

`visual.descripcion` responde, en **una a tres frases**: qué se ve, qué pasa y qué debe quedar claro.
`visual.tipo` es la escala del plano si importa; `camara` es opcional (una intención: «nos acercamos
a la pantalla», no una coreografía).

- Escribe la **intención**, no la ejecución. Bien: «Tú, iluminado solo por el notebook, levantas la
  vista al darte cuenta de que nadie más tiene el enlace; detrás, la puerta al pasillo oscuro.»
  Mal: «giro de cabeza de 45° en 0,8 s al decir "nadie"; deriva lateral de 4 s».
- Di lo que **no puede faltar** (lo que la voz nombra, el texto que debe leerse, el estado en que
  queda un objeto para la escena siguiente).
- Lo común a todas las escenas ya está en `direccion`: no lo repitas.
- **Paisajes de cantidad** (ciudades, mapas, multitudes, «millones de explosiones»): son la imagen que
  más fácil queda plana o cortada en el horizonte. Pide la idea con un sujeto cercano y con volumen
  («una explosión en primer término y, al alejarnos, el campo se pierde en la bruma»), o prefiere una
  metáfora de escala con el objeto protagonista. Cómo resolverlos: `animacion-cinematografica` §4.1.
- **`fisica`** (obligatorio cuando hay acción, construcción o cambio de estado): la secuencia causal
  en una línea, en el orden en que ocurre en el mundo real. «Se agacha → impulso → salta → cae
  flexionando.» «Cimientos → muros → techo.» «La taza cae → golpea el suelo → se rompe → el café se
  derrama.» Reglas completas: `.claude/skills/principios-animacion/fisica.md`.

Ritmo: una escena por imagen. En explicaciones y relatos rápidos, cada escena puede partirse en
varios planos al animar (eso lo decide el animador con la voz); en el plan basta la idea.

## Dirección breve compartida

Usa los campos existentes. Describe en `visual.descripcion` la acción y qué cambia para el espectador.
Si dos planos se necesitan, `direccion.enlaces.escena_NN` conserva el elemento común, su movimiento
y el estado que hereda el siguiente. También sirve fuera de motion. Deja al animador elegir la
puesta en escena. Para un gesto sincronizado usa `"en":"evento:clic"` en el sonido y deja que
la escena defina el momento exacto. No añadas campos si basta la voz o el corte.

## Reglas

- El plan no reescribe el guion. Si una frase no se puede ilustrar, es un problema del plan.
- Nada de fuentes en pantalla (van en `publicacion.md`). Ningún texto encima de otro elemento
  importante.
- Con narración, lo que se ve tiene que estar dicho o sembrado por la voz; un objeto que la voz no nombra no se
  agrega como relleno.
- Lanzamientos: todo lo de la marca (logo real, capturas, paleta, fuente) sale de las fuentes del usuario o de
  `.\vm.cmd web <url> <video>`. El estilo por defecto es `motion`.
