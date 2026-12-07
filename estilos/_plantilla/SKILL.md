---
name: estilo-_plantilla
description: Plantilla de skill de estilo de VideoMaker. Se copia a estilos/<nombre>/ y se rellena; la descripción real dice, en tercera persona, qué objetivo visual persigue el estilo (cómo se ve y qué se siente) y para qué tipo de video sirve.
tipo: base
alias: []
---

<!--
Cómo usar esta plantilla (borrar este comentario al rellenar):
1. Copia la carpeta a estilos/<nombre>/ (minúsculas, guiones, sin tildes). `name: estilo-<nombre>`.
2. Un estilo son LINEAMIENTOS que explican el objetivo visual, no un instructivo para generar las
   escenas. Máximo ~70 líneas. Lo que se enseña con imágenes vive en `componentes/` (escenas de
   ejemplo) y `ejemplos/` (su hoja de contacto, que genera `.\vm.cmd estilos ejemplos <nombre>`).
3. Sin pasos, sin recetas de código, sin listas de funciones del motor, sin valores de cámara por plano.
   Un número entra solo si define el estilo (grosor de trazo, número de tonos, tamaño del píxel).
4. Paleta y fuentes se deciden en cada proyecto. Solo si el color o la letra SON la técnica (neón,
   pixel) se agrega «## Paleta de colores» entre «Objetivo visual» y «Lo que lo define».
5. Secciones y orden exigidos por `.\vm.cmd estilos validar <nombre>`. En estilos base, sin «Evidencia».
-->

# Estilo <Nombre>

## Objetivo visual

*Un párrafo: qué debe sentir quien lo ve, qué imagen queda en la memoria, para qué videos sirve.*

## Lo que lo define

*5–8 rasgos, una línea cada uno, con su número o proporción si lo tiene:*
- **Trazo / forma:** …
- **Materiales y textura:** …
- **Luz:** …
- **Profundidad y cámara:** …
- **Movimiento:** …
- **Ritmo de cortes:** …
- **Momento propio (opcional):** lo que solo este medio puede hacer en pantalla y para qué tipo de momento sirve.
- **Tipografía (tratamiento, no fuente fija):** …
- **Subtítulos:** … Bloque para `instrucciones.json` (punto de partida; el proyecto lo ajusta):

```json
{"subtitulos": {"activo": true, "fuente": "Poppins ExtraBold", "tamano": 84, "color": "#FFFFFF", "color_resaltado": "#FFFFFF", "contorno": "#000000", "grosor_contorno": 6, "posicion_y": 1300, "mayusculas": true, "max_palabras": 3}}
```

## Libertades

*Lo que decide cada proyecto: paleta, fuentes, personajes, encuadres, decorados, duración de planos…*

## Evitar

*Los errores que delatan que no es este estilo (una línea cada uno), incluidos los estilos vecinos con los que se confunde y qué lo separa de ellos.*

## Ejemplos

*Mira las imágenes antes de animar: son el repertorio de lo que se espera. No se copian; se toma su nivel.*

| Imagen | Componente | Qué demuestra | Defectos conocidos |
|---|---|---|---|
| `ejemplos/gancho.jpg` | `componentes/gancho.html` | … | ninguno visible |

## Herramientas

*Sugerencias, 2–4 líneas: qué motores o piezas del motor suelen servir (`motor/API.md`), y por qué. No son obligatorias.*
