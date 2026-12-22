---
name: motion-graphics
description: Dirige, anima y revisa motion graphics, lanzamientos de apps o productos, demos de interfaz, launch films y tipografía cinética en VideoMaker. Úsala desde el guion hasta el montaje y en cambios de continuidad. Para movimiento puntual en historias consulta solo los recursos de curvas y tiempos.
---

# Motion graphics y lanzamientos

Diseña una transformación que se pueda contar con el sonido apagado. Alguien que ve la pieza una vez debe poder describir qué cambió, qué lo provocó y por qué importa. En un lanzamiento debe recordar además quién lo hace.

## Antes del guion · orquestador

1. Distingue un lanzamiento explícito, una historia con publicidad integrada y una pieza gráfica sin producto. En la historia rige el relato. En la pieza gráfica omite toda exigencia de marca, interfaz o llamada comercial. En un lanzamiento lee [producto.md](producto.md) y comprueba qué se puede demostrar con las fuentes disponibles.
2. Define el estado inicial y el final, qué gesto los conecta y dónde debe mirar el espectador al terminar. Comprueba el formato de destino. Elige una mecánica por lo que necesitas explicar (seleccionar, conectar, separar, ordenar, revelar, comparar). Usa [direccion.md](direccion.md) para decidir qué permanece en pantalla y qué cambia.
3. Trabaja con estos principios y las fuentes del proyecto. Solo estudia un video externo si el usuario lo indica como referencia o pide comparar. En ese caso analiza el fragmento relevante una vez con `.\vm.cmd motion "<ruta.mp4>" --t 2.3,4.1` ajustando los instantes. Extrae una decisión transferible y compártela en el plan. No releas la carpeta de referencias por rutina ni reutilices cuadros ajenos.
4. Escribe un arco breve. **Fricción visible → gesto → prueba → consecuencia memorable**. Si la imagen ya explica el gesto, retira el rótulo redundante. Los textos escritos por el usuario se conservan. Con voz respeta la narración. Sin voz escribe `Pantalla:` y `Se ve:` en `guion.md` sin líneas de locución inventadas. Presupuesta lectura, acción y descanso por separado.

## Plan y reparto · orquestador

- Lee [direccion.md](direccion.md) para elegir la secuencia y el enlace entre archivos. En `instrucciones.json` añade `direccion.motion` (frase de dirección, máximo recomendado 280 caracteres) y `direccion.enlaces` (una frase por unión, máximo recomendado 170). `ficha` lleva a cada animador los dos lados que le corresponden. Conserva `direccion.ancla` y `firma`. Elige como ancla el cambio más difícil de demostrar.
- Un HTML puede contener varios planos. Agrupa los que comparten una transformación. Un mismo animador resuelve el arco continuo de hasta seis escenas, empezando por el ancla y su enlace más difícil. Si hace falta dividir, asigna bloques en límites de acto y comparte antes el código de los enlaces. Evita que dos personas reconstruyan por separado el mismo gesto.
- Sin voz usa `"narracion": ""`, `duracion_min_s > 0` y `"subtitulos": {"activo": false}`. Para duración exacta descuenta del último tramo el `voz.silencio_final_s` de `config/videomaker.json`. Con 0,35 s de cola, un cierre de 3 s requiere `duracion_min_s: 2.65`. Ejecuta igualmente `produccion <video> --hasta voz` y comprueba duración y cuadros antes de animar.
- Usa `musica <video>` antes de animar solo si necesitas el pulso. Con voz manda `VM.cue`. Sitúa los acentos libres sobre los pulsos reales. Elige pocos sonidos con ataque reconocible. Ajusta los `sfx` al contacto que efectivamente se animó.

## Animación · animador

**Distingue puntos de paso y destinos.** Si un objeto pasa por B para ir de A a C, conserva su velocidad y dirección al atravesar B. Si se detiene para leer o pulsar, frena antes del contacto. Distingue la suavidad de la lentitud. Mantén los acentos del guion y ajusta la trayectoria y el espaciado entre cuadros primero.

- Aplica [fluidez y diagnóstico](recursos.md#1-fluidez-y-diagnóstico) al movimiento principal. En recorridos con varias claves de paso usa `{continua:true}` en `M.pista` o `E.camara`. Para un solo gesto desde reposo usa `curva:"suave"` o `"impulso"`. Evita encadenar frenadas completas o aplicar la misma curva a todas las capas.

- Consulta `estilos/motion/SKILL.md` y solo los apartados necesarios de [recursos.md](recursos.md) sobre curvas (§2–5), cámara (§6), causalidad (§7–8), uniones (§9), texto (§10) y sonido (§11). Motor y contrato en `motor/API.md` §9 y `docs/contratos.md` §5. Los componentes del estilo son consultas opcionales si necesitas ver una técnica.
- Al diseñar, anticipa el cuadro inicial, la transformación a mitad de recorrido, el resultado y el enlace. Si a escala de teléfono solo cambia el titular sobre el mismo panel, **rediseña el plano**. Aísla la pieza que actúa, quita el titular durante la prueba y deja que el resultado ocupe el espacio. Conserva un punto reconocible durante el viaje.
- Implementa en `escenas/mundo/` las piezas y funciones compartidas. Un elemento conserva identidad, estado y posición al cruzar archivos. En el comentario `FÍSICA:` anota causa, contacto, respuesta y estado heredado.
- Preserva el tiempo de lectura nítida. Para ligar el sonido al gesto, declara `VM.eventos`
  con los mismos tiempos locales de la acción y usa `evento:nombre` en el plan.

## Montaje

El usuario decide la calidad visual. Solo si pide analizar el montaje usa `.\vm.cmd motion <video>`
y [la prueba de montaje](direccion.md#prueba-de-montaje). El índice mide actividad, no fluidez.
