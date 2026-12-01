"""Construye motor/vendor/three.global.js (script clásico que expone window.THREE).

Three.js se distribuye solo como módulos ES (three.core.js + three.module.js), y las páginas
abiertas con file:// no pueden cargar módulos. Este script une los dos módulos en un único
archivo sin `import`/`export`.

Uso (una vez, o al actualizar la versión):
    npm pack three            # en una carpeta temporal; descomprime el .tgz
    python motor/vendor/construir_three.py <carpeta>/package/build
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent


def _lista(texto: str, para_importar: bool) -> str:
    """'A, B as C' -> objeto literal ('A, C: B') o patrón de desestructuración ('A, B: C')."""
    partes = []
    for item in texto.split(","):
        item = item.strip()
        if not item:
            continue
        if " as " in item:
            a, b = (x.strip() for x in item.split(" as "))
            partes.append(f"{a}: {b}" if para_importar else f"{b}: {a}")
        else:
            partes.append(item)
    return ", ".join(partes)


def construir(build: Path) -> Path:
    core = (build / "three.core.js").read_text(encoding="utf-8")
    mod = (build / "three.module.js").read_text(encoding="utf-8")

    m = re.search(r"^export \{([^}]*)\};?\s*$", core, re.M)
    if not m or len(re.findall(r"^\s*(?:export|import)\b", core, re.M)) != 1:
        raise SystemExit("three.core.js cambió de estructura: revisa este script.")
    core_cuerpo = core[: m.start()] + f"return {{ {_lista(m.group(1), False)} }};\n"

    imp = re.search(r"^import \{([^}]*)\} from '\./three\.core\.js';\s*$", mod, re.M)
    reexp = re.search(r"^export \{([^}]*)\} from '\./three\.core\.js';\s*$", mod, re.M)
    exp = re.search(r"^export \{([^}]*)\};?\s*$", mod, re.M)
    if not (imp and exp) or len(re.findall(r"^\s*(?:export|import)\b", mod, re.M)) != (3 if reexp else 2):
        raise SystemExit("three.module.js cambió de estructura: revisa este script.")
    cuerpo = mod
    for trozo in sorted([x for x in (imp, reexp, exp) if x], key=lambda x: -x.start()):
        reemplazo = ""
        if trozo is imp:
            reemplazo = f"const {{ {_lista(imp.group(1), True)} }} = __core;\n"
        elif trozo is exp:
            reemplazo = f"return {{ {_lista(exp.group(1), False)} }};\n"
        cuerpo = cuerpo[: trozo.start()] + reemplazo + cuerpo[trozo.end():]
    reexportado = f"{{ {_lista(reexp.group(1), False).replace(': ', ': __core.')} }}" if reexp else "{}"
    # Los nombres reexportados sin alias ya están en __core; los que llevan alias se resuelven aquí.
    alias = ", ".join(f"{b.strip()}: __core.{a.strip()}"
                      for a, b in (i.split(" as ") for i in (reexp.group(1) if reexp else "").split(",")
                                   if " as " in i))
    version = re.search(r"REVISION = '(\d+)'", core)
    salida = (
        f"/* three.js r{version.group(1) if version else '?'} — licencia MIT (ver THREE-LICENSE).\n"
        "   Archivo generado por motor/vendor/construir_three.py a partir de three.core.js y\n"
        "   three.module.js: mismos contenidos, sin import/export, expuestos como window.THREE. */\n"
        "(function () {\n"
        "const __core = (function () {\n" + core_cuerpo + "})();\n"
        "const __mod = (function () {\n" + cuerpo + "})();\n"
        f"window.THREE = Object.assign({{}}, __core, {{ {alias} }}, __mod);\n"
        "})();\n"
    )
    del reexportado
    destino = AQUI / "three.global.js"
    destino.write_text(salida, encoding="utf-8")
    licencia = build.parent / "LICENSE"
    if licencia.exists():
        (AQUI / "THREE-LICENSE").write_text(licencia.read_text(encoding="utf-8"), encoding="utf-8")
    return destino


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    d = construir(Path(sys.argv[1]))
    print(f"Listo: {d} ({d.stat().st_size / 1e6:.2f} MB)")
