# Biblioteca de piezas 3D

Piezas hechas por código (nunca modelos descargados) que sirven en cualquier video: personas, autos,
árboles, casas, ciudades… Una pieza se escribe una vez, con calidad de entrega, y los videos la montan
con una línea. El aspecto lo decide un **tema** (colores y materiales), no la pieza.

| Necesitas | Usa |
|---|---|
| Saber si ya existe | `.\vm.cmd biblioteca buscar <texto>` · `listar` |
| Su API (cabecera, parámetros, presets) | `.\vm.cmd biblioteca info <id>` |
| Verla | `biblioteca/hojas/<id>.jpg` (y `<id>_nocturno.jpg`); rehacer con `.\vm.cmd biblioteca hoja <id> [--tema nocturno]` |
| Hoja de una pieza enorme (ciudad) o diminuta (celular) | `hoja <id>` ya escala niebla, cámara, sombras y suelo a su tamaño; `--formato auto\|vertical\|cuadrado\|horizontal` (auto según sus medidas), `--salida <carpeta>` |
| Revisar un detalle | `hoja <id> --muestras 2,5 --cerca` / `--az 150 --el 10 --dist 4` (va a `~/.videomaker/tmp/biblioteca/`) |
| Hoja de una pieza que es un LUGAR (pista, aeropuerto) | meta `"plato": "lugar"`: se monta sobre `entorno` (día y, con `--tema nocturno`, noche); `"plato": "espacio"`: sin piso, fondo negro |
| Catálogo legible por máquina | `biblioteca/catalogo.json` (`.\vm.cmd biblioteca indexar`, que además valida) |
| Usarla en una escena o en el mundo | `motor/API.md` §4b |

## Cómo se usa

```html
<script src="../../../motor/vm-biblioteca.js"></script>          <!-- tras vm-3d.js (y vm-utileria.js si la pieza usa U) -->
<script src="../../../biblioteca/piezas/persona_realista.js"></script>   <!-- persona: el despachador y su estilo (persona_<estilo>.js) -->
<script src="../../../biblioteca/piezas/persona.js"></script>
```
```js
const p = VMBiblioteca.crear("persona", { en: V, preset: "oficinista" }).api;   // Group en grupo.api.grupo
VMBiblioteca.mundo("tu", "persona", { preset: "nina" });   // en escenas/mundo/tu.js: M.tu = api
```

## Convenciones para crear una pieza nueva

1. **Un archivo por pieza**: `biblioteca/piezas/<id>.js`, id en minúsculas sin tildes (`arbol`, `casa`,
   `telefono`). El archivo llama `VMBiblioteca.definir("<id>", /*META*/{…}/*FIN_META*/, function (K, op) {…})`.
2. **Cabecera**: comentario `/* BIBLIOTECA · <id> — qué es … */` al principio, con lo único que lee quien la
   usa: origen y orientación, qué requiere del motor, ejemplo de `crear`, parámetros, presets y `api` (qué es
   ANIMABLE con GSAP y qué métodos tiene). Igual que las piezas de mundo: no se lee el código para usarla.
3. **Metadatos** entre `/*META*/` y `/*FIN_META*/`, en **JSON estricto** (comillas dobles, sin comas finales):

   ```json
   {"id": "arbol", "nombre": "Árbol", "categoria": "naturaleza",
    "etiquetas": ["arbol", "parque", "bosque"], "descripcion": "Una frase.",
    "dimensiones": {"alto": 6, "ancho": 4, "fondo": 4}, "apoyo": "base del tronco en el suelo; frente +z",
    "requiere": [], "motor": ["vm-3d.js"],
    "parametros": {"especie": {"defecto": "frondoso", "tipo": "texto", "opciones": ["frondoso", "pino"]},
                   "altura": {"defecto": 6, "tipo": "numero"}},
    "variantes": ["frondoso", "pino"], "presets": {"otono": {"hojas": "#c9772e"}},
    "animaciones": ["viento"],
    "muestras": [{"titulo": "frondoso", "opciones": {"especie": "frondoso"}, "vista": {"az": 30, "el": 12}},
                 {"titulo": "pino · viento", "opciones": {"especie": "pino"}, "llamar": ["viento", 0.5]}]}
   ```
   `muestras` es lo que dibuja `biblioteca hoja`: cada una crea la pieza con `opciones`, llama
   `api[llamar[0]](…resto)` si se indica y la encuadra con `vista` (`az`, `el`, `dist`, `cerca`). Pon 4–8 que
   cubran variantes, presets y estados (luces, puertas, poses).
4. **Escala y apoyo**: 1 unidad = 1 metro, medidas reales. El origen es el punto de apoyo en el suelo (y = 0):
   nada atraviesa el suelo ni flota (`.claude/skills/principios-animacion/fisica.md`). Frente hacia **+z**;
   su izquierda es **+x** (como `U.figura`). Si la pieza tiene un lado para personas (puerta, asiento,
   mostrador), exponlo en `api.medidas` en coordenadas de la pieza.
5. **Tema, nunca colores fijos**: los materiales salen de `K.mat(rol, color)` (`pintura, plastico, goma, metal,
   cromo, vidrio, luna, tela, piel, pelo, cuero, mate, ojo, madera, ceramica, emisivo`) y los colores de
   `K.color(x, lista)`: un nombre de la paleta (`primario, secundario, acento, neutro, claro, oscuro, metal,
   vidrio, faro, freno, intermitente`), un índice de una lista (`piel, pelo, ropa, carroceria`) o un `"#hex"`
   que pasa quien la usa. Así la misma pieza vale en el estudio PBR, en el tema nocturno low-poly y con la
   paleta del video. Si necesitas otra lista, añádela a los dos temas de `vm-biblioteca.js` (ver «Listas del tema y helpers»).
   Geometría: `K.segmentos(n)` (el tema nocturno baja el detalle), `K.malla(geo, mat)`; las de `V` (`V.caja`,
   `V.cilindro`, `V.extruir`, texturas procedurales `V.textura`, y las locales de §2.4b) valen. Las geometrías
   de torno (`LatheGeometry`): `K.soldarCosturas(grupo)` al final, o se ve la costura.
6. **Determinismo**: nada de `Math.random` (el `indexar` lo rechaza); azar con `K.aleatorio(semilla)` o
   `K.hash(n, semilla)` y una `semilla` entre los parámetros. Todo lo que se mueve es función de `t`: estado
   ANIMABLE en `api` (números que GSAP anima) aplicado en `K.alCuadro(t => …)`, nunca acumulado.
7. **Devuelve** un `Object3D` o `{grupo, …api}`; `crear` añade el grupo a la escena y deja `grupo.api`.
   Una pieza que depende de otra lo declara en `"requiere"` y la crea con `VMBiblioteca.crear(id, {en: K.V, tema: K.tema})`.
8. **Verifica mirando**: `.\vm.cmd biblioteca hoja <id>` y `--tema nocturno`; revisa la hoja reducida
   (proporciones, materiales, contacto con el suelo, sin costuras ni z-fighting) y un primer plano con
   `--cerca`. Después `.\vm.cmd biblioteca indexar` (sin errores) y deja las hojas en `biblioteca/hojas/`.
9. **Nada ajeno**: sin marcas, logotipos ni texto legible en las piezas; personas y autos genéricos.
10. **Lugares sin borde**: toda pieza compuesta de lugar (ciudad, pueblo, calle, parque) se monta sobre
    `entorno` (que da suelo infinito, cielo, niebla y luz) o funde su propio borde en una niebla del color
    del horizonte; su suelo propio no pasa de `api.radioSeguro` del entorno y el borde nunca entra en cuadro.

## Listas del tema y helpers del kit

- Listas de color del tema (en `estudio` y `nocturno`; léelas con `T.paleta[nombre]` y cae a una reserva propia si no existe):
  `follaje` (`{primavera, verano, otono, invierno}`: copa de árboles), `cesped` (igual: césped y macizos), `conifera`, `tronco`,
  `flores`, `tierra`, `muro`, `techo`, `madera` (listas de hex) y `verde` (un hex, el del parque). En `nocturno` vienen ya
  atenuadas (objetos `THREE.Color`; `new THREE.Color(x)` y `K.color(x)` los aceptan igual que un hex).
- `fachada` (8 tonos de pared) y `asfalto` se **derivan de la paleta** del tema al resolverlo (siguen a la paleta del video).
- Helpers en `K` para piezas nuevas: `K.clamp(x,a,b)`, `K.mezcla(a,b,u)` (color entre dos del tema), `K.fusionar(partes[, m])`
  (une geometrías o `{geo, m}` conservando position, normal, uv y color), `K.soldar(geo[, prec])` (normales suaves),
  `K.pintar(geo, f)` (color por vértice; material con `vertexColors: true`).
- Vegetación de una pieza compuesta (parcela, pueblo, bioma): no la reinventes; siembra con `VMBiblioteca.crear("vegetacion",
  {variante: "campo", suelo: terreno, especies, evitar: [huellas de casas y calles], foco, alcance})` (pasto de 8 tipos y ~40
  especies, viento, pisadas, desvanecido sin línea de corte) y, para cientos de árboles, `arbol` → `api.prototipo()`
  (geometrías en reposo + parámetros de viento para `InstancedMesh`, como hace `bioma`).

## Piezas base que otras requieren (orden de carga de los `<script>`)

Las piezas del mismo lote comparten una pieza base que se carga ANTES (`"requiere"` en su META; `biblioteca hoja` y `info` la cargan solas). La base no se anima por sí misma: expone funciones y kits.

| Pieza base (cargar primero) | La necesitan | Qué aporta |
|---|---|---|
| `flota` | `barco_carga`, `barco_guerra`, `barco_pasajeros`, `embarcacion_menor`, `puerto` | casco, estela, olas (`N.fuenteOlas`), halos, rutas de `recorrer` |
| `fauna` | `animal_granja`, `animal_marino`, `animal_salvaje`, `ave`, `elefante`, `felino_grande`, `gato`, `perro` | cuerpos, pelaje, ojos y marcha de los animales |
| `fauna` → `fauna_cuadrupedo` | `perro` (las demás especies se migran después) | piel de cuadrúpedo por secciones transversales guiadas por perfiles de referencia (`window.VMCuadrupedo`; cómo definir una especie en su cabecera); fauna.js la carga sola si falta |
| `astros_escala` | `tierra`, `luna`, `marte`, `sol` | escalas y materiales de los astros |
| `avion_comercial` | `avion_combate`, `aeropuerto` (también `pista`) | kit de vuelo `window.VMAviacion` (trayectorias, tren, luces) |
| `vegetacion` | `bioma`, `parcela`, `plaza`, `pueblo` | siembra de pasto, plantas y arbustos |
| `entorno` → `terreno` | `bioma`, `pueblo` (y `terreno`) | suelo infinito, cielo, niebla y luz; luego el relieve |
| `casa` → `parcela` | `pueblo` | vivienda y su lote |

Orden de carga a mano: `vm-biblioteca.js`, la base, y después la pieza (`<script src="../../../biblioteca/piezas/avion_comercial.js">` antes de `avion_combate.js`; `entorno`, `terreno`, `arbol`, `vegetacion` antes de `bioma`). Una pieza de lugar (ciudad, pueblo, calle…) se monta sobre `entorno`, que se crea primero. Los halos de luz (`texHalo`) viven en `avion_comercial` (`window.VMAviacion`) y en `flota`, con degradados distintos; unificarlos cambiaría el aspecto, así que no se comparten todavía.

## Piezas

`.\vm.cmd biblioteca listar` (fuente de verdad: los archivos). Hoy: `persona`, `auto`, `entorno` (el lugar: suelo infinito, cielo, niebla, luz por hora y fondo lejano;
créalo primero y monta lo demás dentro de su `radioSeguro`).

## Piezas de cosas reales: siempre contra imágenes de referencia

Una pieza que representa algo que existe (un animal, un vehículo, una persona, un edificio) se construye y se
corrige contra referencias, no de memoria:

1. Antes de modelar, buscar 3–5 imágenes de la cosa real (perfil, frente, tres cuartos y un primer plano de lo que
   más se mira) y, si lo hay, un esquema de proporciones o un plano de tres vistas. Fuentes de dominio público o
   licencia libre; se guardan fuera del proyecto, solo para consulta (ni se copian ni se usan como textura).
2. Sacar de ellas medidas relativas concretas y escribirlas como datos de la pieza.
3. Renderizar el modelo en la misma vista que la referencia y compararlos lado a lado; una sola ronda de
   corrección y se entrega: quien encargó la pieza evalúa y pide los arreglos.
4. Revisar pieza por pieza: nada flotando, hundido, desconectado ni fuera de su sitio; ambos costados (errores de
   espejo); vidrios, puertas y aberturas donde van; y todas las poses o estados animables, no solo el reposo.
