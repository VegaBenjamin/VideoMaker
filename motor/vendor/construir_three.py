"""Construye motor/vendor/three.global.js (script clásico que expone window.THREE).

Three.js se distribuye solo como módulos ES (three.core.js + three.module.js), y las páginas
abiertas con file:// no pueden cargar módulos. Este script une los dos módulos en un único
archivo sin `import`/`export`.

Uso (una vez, o al actualizar la versión):
    npm pack three            # en una carpeta temporal; descomprime el .tgz
    python motor/vendor/construir_three.py <carpeta>/package/build [<carpeta>/package/examples/jsm]

Con el segundo argumento se agregan al final del bundle (como THREE.GLTFLoader) el GLTFLoader y la
BufferGeometryUtils que necesita, tomados de examples/jsm. Sin él, el bundle queda sin cargador de modelos
(vm-3d.js: V.cargarModelo). Hay que pasar siempre los dos argumentos al regenerar: el archivo se escribe entero.
Draco y Meshopt no se incluyen (necesitan decodificadores wasm); los GLB deben venir sin esa compresión.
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


def _modulo(texto: str, nombre: str, locales: dict[str, str]) -> str:
    """Convierte un módulo de examples/jsm en `const __m_<nombre> = (function(){...})();` sin import/export.
    `locales` mapea el nombre de archivo de otros módulos ya convertidos (p. ej. BufferGeometryUtils.js)."""
    def imp(m: re.Match) -> str:
        origen = m.group(2)
        if origen == "three":
            return f"const {{ {_lista(m.group(1), True)} }} = THREE;"
        base = origen.rsplit("/", 1)[-1]
        if base in locales:
            return f"const {{ {_lista(m.group(1), True)} }} = {locales[base]};"
        raise SystemExit(f"{nombre}: importa '{origen}', que este script no sabe incluir.")
    texto = re.sub(r"import\s*\{([^}]*)\}\s*from\s*['\"]([^'\"]+)['\"];?", imp, texto)
    salidas: list[str] = []

    def exp_lista(m: re.Match) -> str:
        salidas.extend(x.strip().split(" as ")[-1] if " as " not in x else
                       f"{x.split(' as ')[1].strip()}: {x.split(' as ')[0].strip()}" for x in m.group(1).split(",") if x.strip())
        return ""
    texto = re.sub(r"^export\s*\{([^}]*)\};?[ \t]*$", exp_lista, texto, flags=re.M)

    def exp_decl(m: re.Match) -> str:
        salidas.append(m.group(2))
        return m.group(1) + " " + m.group(2)
    texto = re.sub(r"^export\s+((?:async\s+)?(?:function\*?|class|const|let))\s+(\w+)", exp_decl, texto, flags=re.M)
    if re.search(r"^\s*(?:export|import)\b", texto, re.M):
        raise SystemExit(f"{nombre}: quedan import/export sin convertir; revisa este script.")
    return f"const __m_{nombre} = (function () {{\n{texto}\nreturn {{ {', '.join(salidas)} }};\n}})();\n"


def agregar_cargadores(destino: Path, jsm: Path) -> None:
    """Agrega THREE.GLTFLoader (y BufferGeometryUtils) al bundle ya escrito."""
    utils = (jsm / "utils" / "BufferGeometryUtils.js").read_text(encoding="utf-8")
    gltf = (jsm / "loaders" / "GLTFLoader.js").read_text(encoding="utf-8")
    cuerpo = _modulo(utils, "BufferGeometryUtils", {}) + _modulo(gltf, "GLTFLoader", {"BufferGeometryUtils.js": "__m_BufferGeometryUtils"})
    bloque = ("\n/* --- cargadores de examples/jsm (MIT, three.js): GLTFLoader y BufferGeometryUtils --- */\n"
              "(function () {\nconst THREE = window.THREE;\n" + cuerpo +
              "THREE.GLTFLoader = __m_GLTFLoader.GLTFLoader;\nTHREE.BufferGeometryUtils = __m_BufferGeometryUtils;\n})();\n")
    destino.write_text(destino.read_text(encoding="utf-8") + bloque, encoding="utf-8")


def construir(build: Path, jsm: Path | None = None) -> Path:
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
    if jsm is not None:
        agregar_cargadores(destino, jsm)
    return destino


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        raise SystemExit(__doc__)
    d = construir(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) == 3 else None)
    print(f"Listo: {d} ({d.stat().st_size / 1e6:.2f} MB)")
