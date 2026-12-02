# Pendientes

Lo que requiere una cuenta, una clave, un pago o una acción del usuario. El orquestador anota aquí
cada muro que encuentra (qué falta y cómo implementarlo) y sigue con el resto. Cuando un pendiente
se resuelve, se borra de la lista.

Esta es la plantilla: cópiala como `PENDIENTES.md` (no se versiona) y ajústala a tu equipo con
`.\vm.cmd entorno`.

## Entorno

| Pendiente | Qué falta | Cómo implementarlo |
|---|---|---|
| Dependencias | Entorno virtual de Python fuera de carpetas sincronizadas | `python -m venv "$env:USERPROFILE\.videomaker\venv"` y `pip install -r requirements.txt`; luego `.\vm.cmd entorno` |
| Codificación por GPU (NVENC) | FFmpeg reciente exige un driver NVIDIA reciente; sin él se codifica por CPU automáticamente | Actualizar el driver; `.\vm.cmd entorno` debe mostrar NVENC con ✔ |
| Permisos de Claude Code | Cada comando `.\vm.cmd …` puede pedir confirmación | Agregar una regla de permiso para `vm.cmd` en `.claude/settings.json` (lo hace el usuario) |

## Voz

| Pendiente | Qué falta | Cómo implementarlo |
|---|---|---|
| ElevenLabs | Cuenta y clave de API | `ELEVENLABS_API_KEY` en `.env`; elige voz con `.\vm.cmd elevenlabs voces`, `biblioteca` y `muestra <voice_id>`; fija `ELEVENLABS_VOICE_ID` en `.env`; `"voz": {"proveedor": "elevenlabs"}` |
| Motores locales (Kokoro, Chatterbox) | No instalados | Autorizar la instalación; los proveedores están declarados en `scripts/vmlib/tts/` |
| Música propia | La música por defecto es sintetizada por código | Pistas con licencia en `assets/musica/` y `"musica": {"tipo": "archivo"}` |

## Publicación

| Pendiente | Qué falta | Cómo implementarlo |
|---|---|---|
| Publicar desde el chat | Cuentas sociales conectadas a un conector de publicación | Conectarlas; la skill `publicacion` exige aprobación explícita antes de publicar |
