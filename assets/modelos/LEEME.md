# Modelos glTF

Archivos `.glb` autocontenidos: `assets/modelos/<nombre>.glb` con las texturas embebidas (mapas 1K–2K).
Uso: `V.cargarModelo("assets/modelos/<nombre>.glb", {escala: 1, apoyo: "suelo"})` y `.animar("clip")`
(`motor/API.md` §2.4b).

- Sin compresión Draco ni Meshopt (no hay decodificadores locales); exporta/descomprime antes.
- Un solo `.glb`: no `.gltf` con `.bin` e imágenes sueltas (file:// no permite leerlos con el cargador).
- Unidades en metros, +Y arriba, escala real; pocos miles de triángulos por pieza.
- Licencia: **solo CC0**. Un `<nombre>.txt` junto al archivo con URL de origen, autor y licencia.
