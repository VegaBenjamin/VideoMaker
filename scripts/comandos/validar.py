"""validar <video>: valida instrucciones.json contra el esquema y las reglas semánticas."""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

from vmlib import ASSETS_DIR, CONFIG_DIR, RAIZ, leer_json, ruta_video
from vmlib.tts.palabras import normalizar, tokenizar

AYUDA = "Valida instrucciones.json (esquema + reglas) y avisa de posibles problemas"

PALABRAS_POR_SEGUNDO = 2.6
TOLERANCIA_DURACION = 0.25  # aviso si la estimación difiere más de 25 % del objetivo
EXT_SFX = (".wav", ".mp3", ".ogg", ".flac")


def _ruta(path) -> str:
    """Ruta JSON legible: escenas[1].visual.tipo"""
    txt = ""
    for p in path:
        txt += f"[{p}]" if isinstance(p, int) else (f".{p}" if txt else str(p))
    return txt or "(raíz)"


def _mensaje(e) -> str:
    v, ref = e.validator, e.validator_value
    if v == "required":
        faltan = [c for c in ref if c not in e.instance]
        return "falta el campo obligatorio " + ", ".join(f"'{c}'" for c in faltan)
    if v == "enum":
        return f"valor no permitido ({json.dumps(e.instance, ensure_ascii=False)}); usa uno de: " + ", ".join(map(str, ref))
    if v == "const":
        return f"debe valer {json.dumps(ref)}"
    if v == "type":
        return f"tipo incorrecto: se esperaba {ref} y hay {json.dumps(e.instance, ensure_ascii=False)[:40]}"
    if v == "pattern":
        d = e.schema.get("description")
        return f"formato inválido ({json.dumps(e.instance, ensure_ascii=False)})" + (f"; {d}" if d else "")
    if v in ("minItems", "minLength"):
        return "no puede estar vacío"
    if v in ("minimum", "exclusiveMinimum", "maximum", "exclusiveMaximum"):
        return f"valor fuera de rango ({e.instance}); límite {ref}" + (" (excluido)" if v.startswith("exclusive") else "")
    if v == "uniqueItems":
        return "tiene elementos repetidos"
    if v == "anyOf":
        return "valor no válido" + (f"; {e.schema['description']}" if e.schema.get("description") else "")
    return e.message


def validar_datos(datos: dict, carpeta: Path | None = None, solo_voz: bool = False) -> tuple[list[str], list[str]]:
    """Devuelve (errores, avisos). `solo_voz`: el plan visual todavía puede faltar (se escribe con los tiempos)."""
    from jsonschema import Draft202012Validator
    errores: list[str] = []
    avisos: list[str] = []
    esquema = leer_json(CONFIG_DIR / "instrucciones.schema.json")
    for e in sorted(Draft202012Validator(esquema).iter_errors(datos), key=lambda x: list(map(str, x.path))):
        errores.append(f"{_ruta(e.absolute_path)}: {_mensaje(e)}")
    if not solo_voz and isinstance(datos.get("escenas"), list):
        for i, e in enumerate(datos["escenas"]):
            if isinstance(e, dict) and "visual" not in e:
                errores.append(f"escenas[{i}]: falta 'visual' (plan visual pendiente; para generar solo la voz: validar --voz)")
    if errores:  # sin forma válida no tiene sentido seguir con las reglas semánticas
        return errores, avisos

    escenas = datos["escenas"]
    ids = [e["id"] for e in escenas]
    if not solo_voz and datos.get("tipo_video") in ("explicacion", "divulgativo"):
        sin = [e["id"] for e in escenas if not e.get("se_entiende")]
        if sin:
            avisos.append(f"se_entiende: falta en {', '.join(sin)} (qué debe comprender alguien sin sonido)")
    direccion = datos.get("direccion", {})
    if direccion.get("motion"):
        enlaces = direccion.get("enlaces", {})
        if not isinstance(enlaces, dict):
            avisos.append("direccion.enlaces debe asociar cada id saliente a una frase de continuidad")
        else:
            for ide in ids[:-1]:
                frase = enlaces.get(ide)
                if not isinstance(frase, str) or not frase.strip():
                    avisos.append(f"direccion.enlaces.{ide}: falta indicar cómo se pasa a la siguiente escena")
            for ide in enlaces.keys() - set(ids[:-1]):
                avisos.append(f"direccion.enlaces.{ide}: no corresponde a una escena con salida")
    if carpeta:  # coherencia con guion.md (sección ## Texto) y guion bloqueado
        from vmlib import guion as g
        texto = g.leer_texto(carpeta / "guion.md")
        if texto and (texto["narracion"] or (carpeta / "guion.lock").exists()):
            pg = g.palabras([x for _, x in texto["narracion"]])
            pi = g.palabras([e["narracion"] for e in escenas])
            dif = g.primera_diferencia(pg, pi)
            if dif:
                errores.append(f"narración distinta del guion (## Texto), {dif}")
        if texto and not texto["narracion"] and (carpeta / "guion.lock").exists():
            if texto["pantalla"] != [t for e in escenas for t in e.get("texto_pantalla", [])]:
                errores.append("texto_pantalla distinto de las líneas Pantalla del guion fijado")
        bloqueo = g.comprobar_lock(carpeta)
        if bloqueo:
            errores.append(bloqueo)
    for i, e in enumerate(escenas):
        esperado = f"escena_{i + 1:02d}"
        if e["id"] != esperado:
            errores.append(f"escenas[{i}].id: es '{e['id']}' y debe ser '{esperado}' (ids consecutivos desde escena_01)")
        narracion = e["narracion"].strip()
        if not narracion and not (e.get("duracion_min_s") or 0) > 0:
            errores.append(f"escenas[{i}] ({e['id']}): sin narración exige duracion_min_s > 0")
        for k, fx in enumerate(e.get("sfx", [])):
            en = fx.get("en", "inicio")
            if isinstance(en, str) and en.startswith("palabra:"):
                # "palabra:sol#2" elige la segunda aparición de la palabra.
                texto, _, orden = en[len("palabra:"):].partition("#")
                buscada = [normalizar(t) for t in texto.split() if normalizar(t)]
                palabras = [normalizar(t) for t in tokenizar(narracion)]
                veces = sum(palabras[j:j+len(buscada)] == buscada for j in range(len(palabras)))
                if not buscada:
                    errores.append(f"escenas[{i}].sfx[{k}].en: 'palabra:' sin texto")
                elif orden and (not orden.isdigit() or int(orden) < 1):
                    errores.append(f"escenas[{i}].sfx[{k}].en: tras '#' va el número de aparición (p. ej. 'palabra:{texto}#2')")
                elif veces == 0:
                    errores.append(f"escenas[{i}].sfx[{k}].en: la palabra '{texto}' no aparece en la narración de {e['id']}")
                elif orden and int(orden) > veces:
                    errores.append(f"escenas[{i}].sfx[{k}].en: '{texto}' aparece {veces} vez/veces en {e['id']}, no {orden}")
    if len(set(ids)) != len(ids):
        errores.append("escenas: hay ids repetidos")
    portada = datos.get("portada")
    if portada and portada["escena"] not in ids:
        errores.append(f"portada.escena: '{portada['escena']}' no existe entre las escenas")
    musica = datos.get("musica", {})
    curva = musica.get("intensidad")
    if isinstance(curva, list):
        ts = [p["t"] for p in curva]
        if any(b <= a for a, b in zip(ts, ts[1:])):
            errores.append("musica.intensidad: los puntos deben estar ordenados por 't' creciente y sin repetir")
        if musica.get("tipo") in ("archivo", "ninguna"):
            avisos.append("musica.intensidad: solo afecta a la música procedural; se ignora con este 'tipo'")
    if musica.get("tipo") == "archivo":
        if not musica.get("archivo"):
            errores.append("musica.archivo: obligatorio cuando musica.tipo es 'archivo'")
        elif not (ASSETS_DIR / "musica" / musica["archivo"]).exists() and not Path(musica["archivo"]).exists():
            avisos.append(f"musica.archivo: no existe '{musica['archivo']}' en assets/musica/")

    # ---- avisos
    from vmlib.zonas import rect_seguro
    y = datos.get("subtitulos", {}).get("posicion_y")
    if y is not None:
        z = rect_seguro()
        if not z["y_min"] <= y <= z["y_max"]:
            avisos.append(f"subtitulos.posicion_y: {y} queda fuera de la zona segura (y {z['y_min']}–{z['y_max']})")
    ruta_estilo = datos["estilo"].get("ruta")
    if ruta_estilo and not (RAIZ / ruta_estilo).exists():
        avisos.append(f"estilo.ruta: '{ruta_estilo}' no existe")
    sfx_dir = ASSETS_DIR / "sfx"
    for i, e in enumerate(escenas):
        for k, fx in enumerate(e.get("sfx", [])):
            if fx.get("prompt"):
                if not fx.get("duracion"):
                    avisos.append(f"escenas[{i}].sfx[{k}]: '{fx['nombre']}' tiene 'prompt' pero no 'duracion'")
                continue  # efecto de Stable Audio: lo genera `vm sfx-ia <video>` (o `produccion`)
            avisos.append(f"escenas[{i}].sfx[{k}]: '{fx['nombre']}' sin 'prompt': todos los efectos se generan "
                          "con Stable Audio 3 (agrega 'prompt' en inglés y 'duracion'); el set procedural no se usa")
            existe = any((sfx_dir / (fx["nombre"] + ext)).exists() for ext in EXT_SFX) or                 (sfx_dir / "ia" / f"{fx['nombre']}.wav").exists() or                 bool(carpeta and (carpeta / "audio" / "sfx" / f"{fx['nombre']}.wav").exists())
            if not existe:
                avisos.append(f"escenas[{i}].sfx[{k}].nombre: '{fx['nombre']}' no existe (set procedural: `vm sfx`; "
                              "con Stable Audio agrega 'prompt')")
    objetivo = datos.get("duracion_objetivo_s")
    if objetivo:
        pausa = datos["voz"].get("pausa_entre_escenas_s", 0.12)
        est = 0.0
        for e in escenas:
            palabras = len(tokenizar(e["narracion"]))
            est += max(palabras / PALABRAS_POR_SEGUNDO + (pausa if palabras else 0), e.get("duracion_min_s", 0))
        if abs(est - objetivo) / objetivo > TOLERANCIA_DURACION:
            avisos.append(f"duración estimada ≈ {est:.1f} s ({PALABRAS_POR_SEGUNDO} palabras/s) frente al objetivo de "
                          f"{objetivo} s: ajusta la narración o el objetivo")
    return errores, avisos


def main(argv: list[str]) -> int:
    p = argparse.ArgumentParser(prog="vm validar", description=AYUDA)
    p.add_argument("video", help="carpeta del video o su nombre dentro de videos/")
    p.add_argument("--voz", action="store_true", help="solo lo que necesita la voz: el plan visual puede faltar")
    a = p.parse_args(argv)
    carpeta = ruta_video(a.video)
    ruta = carpeta / "instrucciones.json"
    if not ruta.exists():
        print(f"[vm] ✖ Falta {ruta}", file=sys.stderr)
        return 1
    try:
        datos = leer_json(ruta)
    except json.JSONDecodeError as exc:
        print(f"[vm] ✖ instrucciones.json no es JSON válido: línea {exc.lineno}, columna {exc.colno}: {exc.msg}",
              file=sys.stderr)
        return 1
    if not isinstance(datos, dict):
        print("[vm] ✖ instrucciones.json debe ser un objeto JSON", file=sys.stderr)
        return 1
    errores, avisos = validar_datos(datos, carpeta, a.voz)
    for m in avisos:
        print(f"[vm] ⚠ aviso: {m}")
    if errores:
        print(f"[vm] ✖ {len(errores)} error(es) en {ruta.name}:")
        for m in errores:
            print(f"  - {m}")
        return 1
    print(f"[vm] ✔ instrucciones.json válido ({len(datos['escenas'])} escenas, {len(avisos)} aviso(s))")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
