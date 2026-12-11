# Herramientas de siluetas

Scripts de apoyo para construir una especie sobre `biblioteca/piezas/fauna_cuadrupedo.js` a partir de imágenes de
referencia (ver «Piezas de cosas reales» en `biblioteca/LEEME.md`). Las imágenes se guardan fuera del proyecto.

- `commons.py`: busca y baja una imagen de referencia de dominio público.
- `seg.py`: segmenta la silueta de una foto de perfil.
- `grid.py`: pone una rejilla sobre la referencia para leer proporciones.
- `superponer.py`: superpone la silueta del modelo a la de la referencia.
- `mosaico.py`, `prueba.py`, `diag.py`: mosaicos referencia | modelo y fotogramas de prueba.

Pendiente de migrar a esa base: gato, felinos grandes, elefante, granja y salvajes (los dos últimos traen sus
medidas y perfiles en el bloque `REF` de su pieza).
