# Texturas PBR

Una carpeta por material: `assets/texturas/<material>/` con los mapas por nombre fijo:
`color`, `normal` (OpenGL, +Y), `rugosidad`, `metal`, `ao`, `relieve`, `emision`, `opacidad`
(extensión `.jpg` para color y rugosidad, `.png` si hace falta precisión, p. ej. normal).
Uso: `V.materialPBR("assets/texturas/<material>/", {mapas: ["color","normal","rugosidad"], escala: 2})`
(`motor/API.md` §2.4b). Solo se piden los mapas que existen.

- Resolución: 1K–2K por lado (potencias de 2, tileables). Más pesa sin que se note en 1080×1920.
- Licencia: **solo CC0** (p. ej. ambientCG, Poly Haven). Nada con atribución obligatoria ni de pago.
- Cada material lleva un `FUENTE.txt` con la URL de origen, el autor y la licencia (CC0).
