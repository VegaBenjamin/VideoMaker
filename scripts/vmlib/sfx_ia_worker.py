"""Proceso de Stable Audio 3: corre con el Python de su propio entorno virtual (no con el de VideoMaker).

Carga el modelo una vez y atiende pedidos por la entrada estándar, uno por línea, en JSON:
    {"prompt": "...", "duracion": 2.5, "salida": "x.wav", "semilla": 7, "negativo": "...", "pasos": 8}
Responde una línea JSON por pedido: {"ok": true, "sr": 44100} o {"ok": false, "error": "..."}.
Todo lo que no es respuesta va a la salida de errores.
"""
import json
import sys


def main() -> int:
    modelo_id = sys.argv[1]
    respuesta = sys.stdout
    sys.stdout = sys.stderr
    try:
        import torch
        import torchaudio
        from stable_audio_3 import StableAudioModel
        dispositivo = "cuda" if torch.cuda.is_available() else "cpu"
        modelo = StableAudioModel.from_pretrained(modelo_id, device=dispositivo)
        sr = modelo.model.sample_rate
    except Exception as exc:  # noqa: BLE001
        respuesta.write(json.dumps({"ok": False, "error": f"{type(exc).__name__}: {exc}"}) + "\n")
        respuesta.flush()
        return 1
    respuesta.write(json.dumps({"ok": True, "listo": True, "dispositivo": dispositivo}) + "\n")
    respuesta.flush()
    for linea in sys.stdin:
        if not linea.strip():
            continue
        try:
            p = json.loads(linea)
            kw = {"prompt": p["prompt"], "duration": float(p["duracion"]), "steps": int(p.get("pasos") or 8),
                  "seed": int(p.get("semilla", -1))}
            if p.get("negativo"):
                kw["negative_prompt"] = p["negativo"]
            audio = modelo.generate(**kw)
            if audio.dim() == 3:
                audio = audio[0]
            torchaudio.save(p["salida"], audio.float().cpu(), sr)
            r = {"ok": True, "sr": sr}
        except Exception as exc:  # noqa: BLE001
            r = {"ok": False, "error": f"{type(exc).__name__}: {exc}"}
        respuesta.write(json.dumps(r, ensure_ascii=False) + "\n")
        respuesta.flush()
    return 0


if __name__ == "__main__":
    sys.exit(main())
