# Música propia

Por defecto la música se sintetiza (`musica.tipo = "procedural"`, ánimos `energica`, `calma`,
`misteriosa`, `epica`, `lofi`, y para relatos `tension` y `terror`; ver `scripts/comandos/musica.py`).

## Ánimos para relatos: `tension` y `terror`

Pensados para historias de misterio y terror de 60 a 120 s, como fondo bajo la voz: sin agudos (pasa-bajos
en ~1 kHz, casi sin energía entre 1 y 4 kHz), sin compás fijo (`bpm` se ignora) y con un arreglo que
**evoluciona** siguiendo una curva de intensidad en vez de repetir un bucle.

- `tension`: inquietud sostenida. Dron grave que cambia de nota en cada sección, pulso lento y espaciado,
  notas sueltas de piano oscuro y campana lejana, disonancia suave que crece con la intensidad, mucho aire
  y reverberación; al llegar al clímax suenan dos campanas en tritono y un golpe suave.
- `terror`: amenaza. Subgrave, dron con disonancia, racimos de semitonos que respiran, latido que se acelera
  (de ~42 a ~112 latidos por minuto según la intensidad), crecidas de ruido y campanas invertidas, golpes
  aislados y un barrido descendente tras el clímax. Antes de cada golpe el fondo se retira (un "hueco"
  de silencio relativo) para que pegue más fuerte.

Curva de intensidad, campo opcional `musica.intensidad`:

```json
"musica": {"tipo": "procedural", "animo": "terror", "volumen_db": -20,
           "intensidad": [{"t": 0, "v": 0.2}, {"t": 0.5, "v": 0.45}, {"t": 0.8, "v": 1.0}, {"t": 1, "v": 0.3}]}
```

- `t`: instante como **fracción de la duración total** (0 = inicio, 1 = final), en orden creciente.
- `v`: intensidad de 0 (casi solo dron y aire) a 1 (todas las capas, golpes, latido rápido).
- Se interpola entre puntos y se suaviza. Sin el campo se usa el preajuste `creciente`
  (0,15 → 0,30 a 25 % → 0,70 a 70 % → 1,0 a 88 % → 0,55 al final). También se acepta el nombre de un
  preajuste en vez de la lista: `"creciente"`, `"plana"` o `"pico_medio"`.
- Las secciones salen de la curva: calma inicial hasta que sube un 30 %, crecimiento, clímax en el máximo
  de la curva (ahí caen el golpe principal y la crecida) y cola. Para que el clímax coincida con el giro de
  la historia, pon el máximo de `v` en la fracción de tiempo donde ocurre (por ejemplo `t` = 0,75).
- En los demás ánimos la curva solo modula el volumen de forma moderada (de -3 dB a 0 dB); sin el campo
  suenan exactamente como antes.

Para usar una pista tuya:

1. Copia aquí el archivo (WAV, MP3, FLAC, OGG o M4A; cualquier frecuencia, mono o estéreo).
   **Usa solo pistas con licencia que permita su uso comercial y en redes sociales** (propias, licencia
   Creative Commons que lo permita, biblioteca de audio de la plataforma, o compradas). Anota la fuente y
   la licencia junto al archivo (por ejemplo `mi_pista.licencia.txt`); aquí no se versiona ninguna pista
   de terceros.
2. Referénciala en `instrucciones.json`:

```json
"musica": {"tipo": "archivo", "archivo": "mi_pista.mp3", "volumen_db": -20}
```

`archivo` puede ser el nombre dentro de esta carpeta, una ruta relativa a la raíz del proyecto o una ruta
absoluta.

3. `.\vm.cmd musica <video>` (o `unificar`, que la genera si falta) crea `audio/musica.wav` en 48 kHz
   estéreo con la duración exacta del video:
   - si la pista es más larga, se recorta;
   - si es más corta, se repite en bucle con fundido cruzado;
   - se aplican fundidos de entrada y salida y se lleva al nivel de referencia (-13 dBFS RMS), de modo que
     `volumen_db` se comporta igual que con la música procedural.

`"tipo": "ninguna"` omite la música por completo.
