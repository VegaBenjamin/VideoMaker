---
name: estilo-neon
description: Tubos y letras de neón con resplandor en capas sobre una pared oscura de ladrillo, que nacen apagados y se encienden con parpadeo eléctrico y luego zumban. Úsalo para temas nocturnos, urbanos, tecnológicos, de ocio, música, misterio, listas «top» y ganchos de impacto.
tipo: base
alias: [neon-sign, letrero-neon, tubos-neon, cyberpunk, synthwave, luces-neon]
---

# Estilo Neón

## Objetivo visual

Un letrero de neón de bar sobre un muro casi negro: al principio todo está apagado y gris, y la luz recorre los tubos uno a uno con un parpadeo eléctrico hasta que el letrero queda vivo, zumbando, y tiñe la pared con su color. La imagen que queda es un núcleo casi blanco, un cuerpo de color y un halo; lo encendido es lo único claro del cuadro. Funciona con frases cortas, listas de pasos o ranking, datos misteriosos y cierres con llamado a la acción.

## Paleta de colores

Aquí el color ES la técnica: el tubo es luz de color y cada color lleva su núcleo claro.
- Clásico (por defecto): pared `#07050E`; magenta `#FF2E93` (núcleo `#FFD3EA`), cian `#19F2FF`, violeta `#9B5CFF`, ámbar `#FFB020`; tubo apagado `#2B2340`.
- Synthwave: pared `#0B0420`, magenta `#FF3CAC`, azul `#2B86FF`, naranja `#FF8A3D`. Verde terminal: pared `#04100B`, verde `#39FF88`, cian, ámbar.
- Solo 2–3 colores encendidos por escena; la pared nunca más clara que `#1A0F2E`; el blanco puro solo es núcleo, no color de tubo.

## Lo que lo define

- **Tubo:** 8–14 px de grosor, esquinas redondeadas, trazo continuo; núcleo claro + cuerpo de color + halo medio (~9 px de desenfoque) + halo ancho (~26 px). Los iconos son una sola línea doblada, como de vidrio soplado.
- **Apagado y encendido:** el letrero existe siempre apagado (vidrio gris sin brillo ni halo) y se enciende; un tubo apagado nunca ilumina nada.
- **Luz:** nace en los tubos; cada encendido tiñe la pared con una mancha desenfocada de su color (máx. 3 auras). No hay sombras negras: la pared oscura es la sombra.
- **Movimiento:** la luz recorre el tubo (0,3–0,55 s) y parpadea (~0,23 s); después zumba (variación leve a 20 Hz), late o titila. Los letreros no se desplazan ni giran: solo cambia su brillo; el golpe de tensión es una vibración de +4 %, no un rebote.
- **Ritmo:** escenas de 3–5 s con una cascada de 3–4 encendidos separados 0,4–0,7 s, pico a 2/3 de la escena y vida continua; textos de 1–5 palabras; un cambio perceptible cada 1,2 s.
- **Cortes:** apagón total entre escenas sobre una pared compartida; entre ideas, un letrero baja y el siguiente se enciende.
- **Tipografía (la letra es la técnica):** el texto se trata como un tubo más (apagado, encendido, halo, parpadeo), nunca como rótulo plano. Titulares anchos tipo `Monoton`, script fino solo en frases cortas y ≥ 120 px, etiquetas geométricas con interletraje.
- **Subtítulos:** en un tono muy claro del letrero, con contorno casi negro que sobrevive al resplandor; palabra activa en el color protagonista.

```json
{"subtitulos": {"activo": true, "fuente": "Audiowide", "tamano": 78, "color": "#D2FDFF", "color_resaltado": "#FF2E93", "contorno": "#07050E", "grosor_contorno": 8, "posicion_y": 1300, "mayusculas": true, "max_palabras": 3}}
```

## Libertades

Variante de paleta, qué dice cada letrero, qué iconos se doblan en tubo, cuántos pasos o filas, qué se enciende en qué palabra, la disposición del letrero en el lienzo (los ejemplos lo agrupan arriba; puedes centrarlo o repartirlo) y la música. Fuentes de apoyo (texto que no es neón) a elegir por proyecto.

## Evitar

- Texto largo en script o por debajo de 120 px (se pierde con el halo); más de 5 palabras por pantalla.
- Blanco puro en tubos, rojo saturado sobre magenta, colores fuera de la paleta elegida.
- Resplandores gigantes en cada elemento: el halo se comparte, no se repite por tubo.
- Desplazar o rotar letreros, o que un tubo apagado proyecte luz.
- Reproducir letreros reales, marcas o nombres comerciales.

## Ejemplos

Tres componentes en clásico; muestran el encendido en cascada. El arte queda en la mitad superior y deja el tercio inferior libre para subtítulos.

| Imagen | Componente | Qué demuestra | Defectos conocidos |
|---|---|---|---|
| `ejemplos/gancho-titulo.jpg` | `componentes/gancho-titulo.html` | Script, palabra grande en marco de tubo, icono y cápsula; trazo que recorre el marco | Rejilla de suelo en el tercio inferior; el hueco entre el letrero y el suelo es la franja de subtítulos |
| `ejemplos/desarrollo-pasos.jpg` | `componentes/desarrollo-pasos.html` | Tres anillos numerados unidos por un tubo con pulso de luz bajando | Rejilla de suelo que llena el tercio inferior |
| `ejemplos/cierre-corazon.jpg` | `componentes/cierre-corazon.html` | Doble corazón que se dibuja, frase script, cápsula de llamado, chispas que titilan | ninguno visible |

## Herramientas

SVG en línea para tubos (una copia apagada, halos con `feGaussianBlur` en grupos compartidos, cuerpo y núcleo, `pathLength` con `stroke-dashoffset` vía `attr`) y `text-shadow` en capas para las letras; el parpadeo y el zumbido como función pura de `t` en `VM.onFrame`. Los componentes traen las funciones `tubo`, `encender`, `luz` y `texto` para adaptar. Costo: comparte filtros y evita `drop-shadow` por tubo.
