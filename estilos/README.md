# Estilos

Cada subcarpeta es una skill de estilo: el lenguaje visual (color, tipografía, movimiento, ritmo,
subtítulos, sonido) que se aplica a un video. Formato en `docs/contratos.md` §8.

```
estilos/
  _plantilla/          plantilla que se copia para crear un estilo (se ignora al listar)
  <nombre>/
    SKILL.md           lineamientos (~70 líneas): objetivo visual, rasgos, libertades, evitar, ejemplos
    componentes/*.html opcional: escenas de ejemplo de lo que se espera (contrato §5)
    ejemplos/*.jpg     hoja de 6 instantes de cada componente (`vm estilos ejemplos`)
    referencias.md     solo capturados: enlaces de los videos observados
```

## Base y capturados

- **Base** (`tipo: base`): estilos que vienen con el proyecto. Son pocos a propósito (hoy `pixel-art`
  y `motion`): un estilo solo se agrega al repositorio cuando sus ejemplos renderizados tienen la
  calidad suficiente.

Un estilo son **lineamientos** con el objetivo visual (no un instructivo para generar escenas: para eso
están los ejemplos): no fija colores ni fuentes, que se eligen en cada proyecto (`instrucciones.json` → `estilo.paleta` y
`estilo.fuentes`). Solo los estilos cuyo color o letra son la técnica (neón, pixel) los fijan. Los
tipos de pedido (un video educativo, un lanzamiento de producto) no son estilos.
- **Capturado** (`tipo: capturado`): estilo derivado de observar una cuenta, con la sección
  `Evidencia` y `referencias.md`. Captura el lenguaje visual, no la obra: sin logotipos, personajes,
  mascotas, gráficos ni imágenes de la cuenta.

## Cómo se pide un estilo para un video

1. Se busca primero aquí: `.\vm.cmd estilos buscar "<lo que pidió el usuario>"`.
   Resuelve por nombre de carpeta, `name`, `alias` o coincidencia aproximada (sin tildes ni mayúsculas).
2. Si existe (salida 0, imprime la ruta del `SKILL.md`), se usa su técnica; la paleta y las fuentes
   se eligen para el proyecto y van a `instrucciones.json` (`estilo.nombre`, `estilo.ruta`,
   `estilo.paleta`, `estilo.fuentes`, `subtitulos`). Si el estilo tiene `componentes/`, muestran cómo
   se logra una técnica difícil; no son una plantilla del video.
3. Si no existe (salida 3), se propone un estilo base o crear uno nuevo desde `_plantilla/`. Salida 4 = varias
   coincidencias; hay que elegir una.

## Un estilo que no existe: de dónde sacar el lenguaje

Cuando el usuario pide una técnica que no está aquí (acuarela, tinta china, grabado, plano técnico,
risografía, sombras chinescas, terminal CRT…), antes de improvisarla conviene leer cómo la resuelve
alguien que ya la hizo en código. [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) publica
99 estilos de película hechos solo con código, cada uno con su `styles/<nombre>/STYLE.md` y una
película de muestra ([galería](https://lemomo-ai.github.io/lemo-opuscar/)). De ahí se **aprende la
gramática** y se escribe un lineamiento propio desde `_plantilla/`, con ejemplos renderizados en
nuestro motor:

- Qué leer: qué hace que un cuadro se reconozca como ese medio y con qué se confunde, cómo se imita
  el material (capas, mezcla, ruido, borde), la lógica de color (reglas, no una paleta), cómo se
  mueve y qué nunca se mueve, qué movimientos de cámara le sientan, a qué suena su materia, sus
  momentos propios y los errores del medio.
- Qué no hacer: copiar el texto de sus `STYLE.md` a este repositorio (su documentación es
  CC BY-NC 4.0; su código, MIT), ni la historia, los planos, los personajes o la música de sus
  películas de muestra. Su motor dibuja con `render(t)` sobre canvas en 16:9; aquí rige el contrato
  de escena de `docs/contratos.md` §5 y el formato vertical.

## Comandos

```
.\vm.cmd estilos listar [--json]
.\vm.cmd estilos buscar <texto> [--json]
.\vm.cmd estilos validar <nombre> | --todos
.\vm.cmd estilos ejemplos <nombre> | --todos     genera ejemplos/<componente>.jpg
```

`validar` comprueba el frontmatter, las secciones de §8 en orden (Objetivo visual, Lo que lo define,
Libertades, Evitar, Ejemplos, Herramientas), el JSON de `subtitulos` (dentro de
la zona segura), las fuentes contra `assets/fonts/fuentes.css`, lo verificable estáticamente del
contrato de escena en cada componente y, en capturados, `Evidencia`, `referencias.md` y la ausencia
de imágenes ajenas. Sale con código 1 si hay errores.

## Crear un estilo

Copia `_plantilla/` a `estilos/<nombre>/`, rellénala y valida. Los estilos que crees quedan solo en
tu equipo (no se versionan).
