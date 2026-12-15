# Lógica física: lo que se ve tiene que poder ocurrir

Vale para todo estilo (3D, 2D, papel, pixel, motion). Un espectador no sabe decir qué está mal, pero
lo nota: una casa que nace por el techo, un salto sin impulso, un vaso que flota. Se resuelve
**pensando antes de animar**, no revisando después.

## 1. Antes de escribir código: la cadena causal

Para cada acción de la escena, escribe (en un comentario al inicio del `<script>`, bajo `FÍSICA:`)
la secuencia tal como ocurriría en el mundo:

```
FÍSICA:
- salto: flexiona rodillas y baja el centro (0,25 s) → extiende y despega → sube frenando → cae
  acelerando → aterriza flexionando → se recupera
- apoyo: pies en el suelo en todo momento salvo en el aire; sombra de contacto se separa al despegar
```

Si el plan trae `fisica` para la escena, se parte de ahí. Si no puedes escribir la cadena, no
entiendes aún la acción: resuélvela antes de dibujar.

## 2. Las siete preguntas

1. **¿Qué lo sostiene?** Todo está apoyado, colgado, sujeto o cayendo. Lo que sostiene existe antes
   que lo sostenido: suelo → cimientos → muros → techo → lo que va encima. Lo que se arma, se arma en
   el orden en que se podría construir; lo que se desarma, al revés.
2. **¿De dónde sale la energía?** Nada arranca ni se detiene de golpe. **Anticipación** antes de la
   acción (agacharse antes de saltar, llevar el brazo atrás antes de lanzar, inclinarse antes de
   correr), **acción**, **continuación** (el cuerpo, el pelo, la ropa y lo que cuelga llegan después y
   se pasan un poco) y **asentamiento**. La anticipación va en sentido contrario al movimiento y dura
   más cuanto más pesada o fuerte es la acción.
3. **¿Pesa?** La gravedad acelera al caer y frena al subir (curvas `power2.in` al caer, `power2.out`
   al subir, nunca lineal); lo pesado tarda en arrancar y en frenar, lo liviano responde rápido y
   rebota. Las trayectorias libres son arcos, no rectas. Un objeto apoyado no vibra ni flota.
4. **¿Hay contacto de verdad?** Los pies pisan (no patinan: un pie apoyado queda fijo en el suelo
   mientras el cuerpo pasa por encima), la mano cierra los dedos alrededor de lo que toma y el objeto
   se mueve **con** la mano desde ese cuadro, lo que empuja toca lo empujado, lo sentado descansa en
   el asiento con los pies en el suelo. Cada contacto tiene su sombra de contacto.
5. **¿El cuerpo puede hacerlo?** Codos y rodillas doblan hacia un solo lado; hombros, cuello y
   muñecas tienen tope; el gesto va en la dirección de la intención (para alcanzar algo delante, el
   brazo va hacia delante); el peso queda sobre los apoyos (si levanta un pie, la cadera se desplaza
   sobre el otro). La mirada va antes que la cabeza, la cabeza antes que el cuerpo. Las extremidades
   siguen unidas al tronco en todas las poses.
6. **¿La causa va antes que el efecto?** El interruptor se pulsa y después se enciende la luz; el
   golpe ocurre y después vuela el polvo; algo cruza delante de la luz y después aparece su sombra.
   Lo que la voz anuncia ocurre cuando lo dice o justo después, no antes. Nada aparece ni desaparece
   sin motivo: entra en cuadro, sale de detrás de algo, se enciende, se construye.
7. **¿Sigue siendo el mismo mundo?** Entre planos se conservan el tamaño relativo de las cosas, el
   lado de la luz y de las sombras, el estado en que quedó cada objeto (la puerta abierta sigue
   abierta), la ropa y lo que cada personaje lleva puesto, la dirección en que se mueve y hacia dónde
   mira, la hora y el clima.

## 3. Uniones y materiales

- Lo que une, une de verdad: la cinta cruza el borde del papel, la bisagra está en el eje de giro, el
  cable entra al enchufe, la correa pasa sobre el hombro. La unión se mueve con lo que sujeta.
- Nada atraviesa nada: ni brazos el torso, ni objetos la mesa, ni la cámara una pared.
- Cada material se comporta como es: la tela cuelga y pliega, el metal no se dobla, el agua toma la
  forma de lo que la contiene y cae, el humo sube y se disipa, la luz no dobla esquinas.

## 4. Acciones resueltas

Antes de animar una acción a mano, mira si el motor ya la trae con su física
(`motor/API.md` → «Acciones con física»: saltar, caminar, sentarse, tomar, lanzar, caer, construir
por orden). Usarlas es más corto y más correcto que reinventarlas.

## 5. Excepciones

La física se puede romper **a propósito** cuando es el recurso (un fantasma que flota, magia, humor
absurdo, motion graphics donde las formas no son objetos). Entonces la regla rota es una sola, se
nota que es intencional y todo lo demás sigue obedeciendo. En motion graphics, «física» significa
inercia y causalidad: cada movimiento es consecuencia del anterior y todo tiene peso.

## 6. Solo si el usuario pide un diagnóstico visual

Elige los instantes de la hoja en los momentos de riesgo (inicio de la acción, punto más alto,
contacto, final) y contesta: ¿algo flota?, ¿algo apareció antes que su apoyo?, ¿hubo impulso antes de
la acción?, ¿algún pie patina o alguna mano no agarra?, ¿alguna articulación dobla al revés?, ¿la
sombra y la luz están del mismo lado que en el plano anterior?
