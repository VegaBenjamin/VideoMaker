# Entornos HDRI

Archivos `.hdr` (Radiance RGBE, equirectangulares) como `assets/hdri/<nombre>_<1k|2k>.hdr`.
Uso: `V.entornoHDR("assets/hdri/<nombre>_1k.hdr", {fondo: 0.2, intensidad: 1, rotacion: 0})`
(`motor/API.md` §2.4b). No se admite `.exr`.

- Resolución: 1K (1024×512) para reflejos e iluminación; 2K si el HDRI se ve de fondo nítido.
- Licencia: **solo CC0** (p. ej. Poly Haven). Un `<nombre>.txt` junto al archivo con URL de origen, autor y licencia.
