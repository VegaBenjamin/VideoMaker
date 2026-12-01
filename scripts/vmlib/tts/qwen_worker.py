"""Proceso de Qwen3-TTS: corre con el Python de su propio entorno virtual (no con el de VideoMaker).

Carga el modelo una vez y atiende pedidos por la entrada estándar, uno por línea, en JSON:
    {"texto": "...", "hablante": "Serena", "instruccion": "...", "idioma": "Spanish", "salida": "x.wav"}
Responde una línea JSON por pedido: {"ok": true} o {"ok": false, "error": "..."}.
Todo lo que no es respuesta (avisos, progreso) va a la salida de errores.
"""
import json
import sys


def main() -> int:
    modelo_id = sys.argv[1]
    respuesta = sys.stdout
    sys.stdout = sys.stderr  # las bibliotecas no deben ensuciar el canal de respuestas
    try:
        import soundfile as sf
        import torch
        from qwen_tts import Qwen3TTSModel
        cuda = torch.cuda.is_available()
        modelo = Qwen3TTSModel.from_pretrained(
            modelo_id, device_map="cuda:0" if cuda else "cpu",
            dtype=torch.bfloat16 if cuda else torch.float32, attn_implementation="sdpa")
    except Exception as exc:  # noqa: BLE001
        respuesta.write(json.dumps({"ok": False, "error": f"{type(exc).__name__}: {exc}"}) + "\n")
        respuesta.flush()
        return 1
    respuesta.write(json.dumps({"ok": True, "listo": True, "dispositivo": "cuda" if cuda else "cpu"}) + "\n")
    respuesta.flush()
    for linea in sys.stdin:
        if not linea.strip():
            continue
        try:
            p = json.loads(linea)
            wavs, sr = modelo.generate_custom_voice(
                text=p["texto"], language=p.get("idioma") or "Spanish", speaker=p["hablante"],
                instruct=p.get("instruccion") or None)
            sf.write(p["salida"], wavs[0], sr)
            r = {"ok": True}
        except Exception as exc:  # noqa: BLE001
            r = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}
        respuesta.write(json.dumps(r, ensure_ascii=False) + "\n")
        respuesta.flush()
    return 0


if __name__ == "__main__":
    sys.exit(main())
