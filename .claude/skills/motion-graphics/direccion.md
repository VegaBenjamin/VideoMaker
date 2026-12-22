# Dirección de una secuencia

## Escoger una mecánica

Decide primero qué relación debe comprenderse. Elige qué objeto lleva la atención y en qué instante la cede. La fluidez se diseña también en el plan. Si dos acciones pertenecen al mismo gesto, mantenlas en un solo recorrido y reserva el reposo para el resultado.

| Intención | Qué se conserva | Cómo se mueve |
|---|---|---|
| Elegir entre opciones | El índice activo | Mueve la lista bajo una máscara. Una misma variable dirige la selección y el contenido. Frena sobre la opción útil. |
| Revelar un conjunto | Un detalle reconocible | Abre el encuadre siguiendo su centro. Las piezas cercanas salen antes y las lejanas adquieren protagonismo. |
| Demostrar una consecuencia | El control y su estado | Termina el acercamiento, pulsa, da respuesta al contacto y sigue el resultado a su nuevo lugar. |
| Reordenar | La identidad de cada pieza | Mueve primero la pieza que inicia la acción. Las vecinas abren espacio según la distancia. Curva el recorrido si hay que salvar un obstáculo. |
| Transformar una palabra | Línea base, letra o rasgo común | Fija el rasgo compartido y redistribuye el espacio desde ahí. Deja que el texto se lea antes del siguiente gesto. |

En vertical coloca opciones y resultado en el eje de lectura, en horizontal pueden convivir a los lados. Para otro tema inventa la mecánica a partir de su verbo. Si el cambio se entiende sin cámara, deja el encuadre fijo.

## Escribir un plan que llegue al animador

Ejemplo para tres escenas de un editor ficticio. Es un fragmento de `direccion`. La clave de un enlace es el **id de la escena saliente**. Escribe una sola vez lo que debe coincidir. En un corte deliberado indica qué cambia y a qué golpe responde. En una escena única basta `motion`.

```json
{
  "motion": "Una pausa separa dos ondas. El ancho del hueco manda en el encuadre. Selección, corte audible, reproducción y cinco barras que forman la marca.",
  "ancla": "escena_02",
  "firma": "escena_03, la onda se convierte en la firma sonora",
  "enlaces": {
    "escena_01": "Las dos ondas se separan hacia los bordes. Sigue abierto el mismo hueco en el centro. Compartir onda.js y fase del selector.",
    "escena_02": "La aguja cruza el centro hacia la derecha. Mantener el tramo ya reproducido en naranja y la pista sin hueco."
  }
}
```

En `visual.descripcion` describe de dónde parte la atención, qué cambia y dónde termina. En `fisica` especifica el orden. Una descripción útil sería «Se distingue la pausa entre las dos frases. Al quitarla, los extremos se juntan y la aguja atraviesa el empalme sin detenerse». «Una onda dinámica y una transición premium» no determina qué dibujar.

Para un producto de planificación, prueba este cambio de encuadre. Arranca en el calendario completo para situar la tarea. Sigue una reserva hasta que su hora ocupe el plano, deja que la edición de la hora desplace la siguiente fila y aleja la cámara para ver el hueco resuelto. Usa estados comprobados del producto. Si nunca desplaza filas, cambia la prueba por la consecuencia real.

## Construir una unión compartida

Caso de continuidad exacta. En `escenas/mundo/` exporta una función que construya el mismo elemento con el mismo padre en A y B. Llámala en ambas con idénticas coordenadas de pantalla. El comienzo de B es el instante cero del gesto, no su primer estado de reposo. Ejemplo para un elemento con posición absoluta y origen centrado sobre el lienzo, fuera de cualquier cámara que derive.

```js
// En A: cruzar(pieza, "sale"). En B: cruzar(pieza, "entra").
function cruzar(pieza, lado) {
  const corte = lado === "sale" ? VM.escena.cuadros / VM.fps : 0;
  VM.onFrame(t => {
    const u = VMMotion.avance(t - corte, -0.28, 0.56, "power2.inOut");
    pieza.style.transform = `translateX(${(u - 0.5) * 360}px) scale(${1 + u * 0.5})`;
  });
}
```

En escenas de producción usa los cuadros de `tiempos.js`. Si el objeto también se transforma por dentro, dale la misma fase. Con cámara usa el mismo estado y `deriva:false` alrededor del empalme. Para un barrido entre espacios distintos pasa idénticos `dir`, `dist` y `dur` explícitos a `E.salida` y `E.entrada`. Comprueba que entre A y B haya algo a la vista. El último cuadro de A está un cuadro antes del cero de B.

## Prueba de montaje

1. Abre `ritmo.jpg`. Sin leer el guion, identifica el problema, la acción y el resultado. Si la silueta permanece igual durante varias frases, revisa el segmento a mayor frecuencia. Puede sobrar una frase o faltar un cambio de escala, una reacción o el estado final de la interfaz.
2. Abre `uniones.jpg` si el comando la enumera. Cada fila muestra −6, −3, −1, 0, +2 y +5 cuadros de una unión o instante pedido. Compara las dos columnas centrales y luego las pendientes. ¿Salta el cursor, se deshace la selección, se vacía el cuadro o se frena dos veces? Corrige el enlace común. Para un clic comprueba también la punta del puntero y el primer cuadro de respuesta.
3. `ritmo.json` mide cambio absoluto medio de luminancia por cuadro, a 30 Hz y lado mayor de 320 px. La mediana describe el cambio habitual y p90 las ráfagas. `poco_cambio_s` localiza al menos un segundo seguido por debajo de 0,65 sobre 255. Son señales para mirar. Ruido, flashes y cambios de fondo pueden inflar el índice. Un cierre legible puede reducirlo. Compara solo mediciones hechas con el mismo comando. Las ráfagas por índice presuponen fps constantes.
4. Verifica el MP4 con sonido a velocidad normal si hay reproductor disponible. Comprueba el golpe principal, el tiempo para leer el resultado y la última línea completa. Si solo viste cuadros, dilo. Tras un arreglo repite el render afectado, la unión y la comprobación, sin abrir otra ronda de guion ni pedir aprobación.
