---
name: matematica-manim
description: Escenas de fórmulas y animación matemática con Manim Community (ecuaciones que se escriben y se transforman, gráficas, áreas, planos y transformaciones lineales, superficies 3D), al estilo 3Blue1Brown, integradas como escenas del video (escenas/escena_NN.py, visual.tipo "manim") con la voz sincronizada por palabra. Úsala solo cuando el usuario pida explícitamente fórmulas o animación matemática; para todo lo demás, las escenas HTML.
---

# Matemática con Manim

Solo con pedido explícito de fórmulas o animación matemática. El resto del flujo no cambia: guion, plan, voz,
`produccion`. Entorno: `.\vm.cmd manim doctor` (venv `~/.videomaker/venv-manim`, LaTeX, ffmpeg). Una escena
Manim cuesta más que una HTML (≈ 1–3 s de render por segundo de escena, el primer uso de un paquete LaTeX
tarda más): úsala en las escenas con matemática y deja el resto en HTML; pueden mezclarse en un mismo video.

## Principios (3Blue1Brown)

1. **Una idea por plano.** Una fórmula, una gráfica o una figura; si hay dos ideas, son dos escenas.
2. **Color con significado constante.** Cada magnitud tiene su color (`self.paleta.a/b/c/d`) en toda la escena
   y en todo el video: si `a` es azul en la fórmula, lo es en la figura.
3. **Mostrar antes de nombrar.** Primero se ve la forma moverse; la voz le pone nombre después (`cue`).
4. **Transformar, no reemplazar.** Lo que se conserva viaja a su nuevo lugar (`TransformMatchingTex`,
   `ReplacementTransform`); solo lo nuevo aparece.
5. **Pausa tras cada paso** (0,4–0,8 s con `self.wait`): quien mira necesita leer. Un movimiento a la vez.
6. **Causa antes que efecto:** se mueve el control (`ValueTracker`) y lo que depende de él se redibuja.
7. Vertical: formulas grandes y cortas (parte las largas en dos líneas), fondo oscuro, nada de relleno.

## Contrato de una escena

- Plan: `escenas[i].visual.tipo = "manim"` y archivo `escenas/escena_NN.py` (esqueleto: `.\vm.cmd manim escena <video> N`).
- Una clase que hereda de `EscenaVM` (2D), `EscenaVMCamara` (cámara móvil) o `EscenaVM3D` de `vm_manim`
  (`from vm_manim import EscenaVM`; la base está en `motor/manim/vm_manim.py`, cuya cabecera documenta la API).
- Lienzo en unidades de Manim: 4,5 × 8 (vertical) o 14,22 × 8 (16:9). Todo lo importante dentro de
  `self.zona.libre_*` (ancho útil ≈ 2,9 en vertical): `self.ajustar(mob)` lo encoge si no cabe.
- La escena termina con `self.cerrar()` (espera hasta `self.dur`). El render congela el último cuadro si
  Manim produce menos de lo que dura la escena y recorta si produce más: nada de ajustar a mano.
- Colores y fondo: de `instrucciones.json` → `estilo.paleta` (fondo, luego acentos; sin paleta, los de 3b1b).
  No uses un fondo casi negro (`chequeos` lo marcaría como cuadros negros).
- Texto normal con `self.texto("...")` (fuente del proyecto); las fórmulas con `MathTex` (LaTeX).
- Sin subtítulos dibujados por la escena (se queman aparte); deja libre la franja de `self.zona.franja_subtitulos`.

## Sincronía con la voz

```python
self.play(Write(formula))
self.esperar_hasta(self.cue("cuadrado"))      # la voz empieza «cuadrado» (sin tildes ni mayúsculas)
self.play(Indicate(cuadrado))
```
`self.cue("frase", n)` y `self.fin(...)` dan segundos desde el inicio de la escena (0 y aviso si la palabra no
está). Ordena las animaciones según el guion y calcula pausas con `esperar_hasta`; si una animación ya pasó
su momento, no espera. Con voz distinta, `cue` cambia solo y la caché rehace la escena.

## Límites conocidos

- `MathTex` dentro de `always_redraw` invoca LaTeX en cada cuadro (muy lento): usa `DecimalNumber` + updater.
- Render ≈ 10–30 cuadros/s; el 3D, más lento. Prueba con `.\vm.cmd manim render <video> --escena N` y mira
  `.\vm.cmd hoja <video> N` (cuadros del mp4, con zonas superpuestas).
- `zonas` y los chequeos de DOM omiten las escenas Manim: revisa a ojo en la hoja que nada quede cortado ni
  fuera de la zona segura.
- El texto en escenas con cámara móvil escala con ella; `Text` con fuentes del proyecto depende de Pango.
- Licencia: los ejemplos son propios, escritos desde la documentación de Manim CE; no copies código de
  los videos de 3b1b (CC BY-NC-SA).

## Ejemplos (`ejemplos/`, todos probados en vertical; clase `Ejemplo`)

| Archivo | Patrón |
|---|---|
| `01_escribir_formula.py` | `Write` de una fórmula con términos coloreados y `Indicate` |
| `02_transformar_ecuacion.py` | `TransformMatchingTex` paso a paso, color por término |
| `03_valuetracker.py` | `ValueTracker` + `always_redraw` + `DecimalNumber` |
| `04_ejes_riemann.py` | `Axes`, gráfica, rectángulos de Riemann que se afinan, área |
| `05_plano_transformacion_lineal.py` | `NumberPlane` + `ApplyMatrix`, vectores base |
| `06_zoom_camara.py` | `EscenaVMCamara`: zoom a un punto y vuelta |
| `07_enfasis.py` | `Indicate`, `Circumscribe`, `Flash` |
| `08_superficie_3d.py` | `EscenaVM3D`: `Surface`, texto fijo en pantalla, cámara que gira |

Para probar uno suelto: copia el `.py` a `escenas/` de un video, declara la escena y usa `manim render`.
