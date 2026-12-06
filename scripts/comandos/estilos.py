"""Consulta y validación de la carpeta estilos/ (skills de estilo, contratos §5 y §8).

Códigos de salida: 0 ok · 1 errores de validación · 2 uso incorrecto ·
3 estilo inexistente (buscar) · 4 varias coincidencias (buscar).
"""
from __future__ import annotations

import argparse
import difflib
import json
import re
import sys
import unicodedata
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from vmlib import ESTILOS_DIR, FUENTES_DIR, RAIZ, aviso, info  # noqa: E402

AYUDA = "Lista, busca y valida las skills de estilo de estilos/"

# Un estilo son lineamientos (objetivo visual), no una receta: los ejemplos viven en componentes/ y ejemplos/.
# El color y la tipografía se deciden por proyecto. «Paleta de colores» es opcional (va entre «Objetivo visual»
# y «Lo que lo define») y solo cuando el color es parte del estilo (p. ej. neón). «Ajustes del usuario» y
# «Evidencia» (capturados) son opcionales y van al final.
SECCIONES = ["Objetivo visual", "Lo que lo define", "Libertades", "Evitar", "Ejemplos", "Herramientas"]
OPCIONALES = ["Paleta de colores", "Ajustes del usuario", "Evidencia"]
ORDEN = ["Objetivo visual", "Paleta de colores", "Lo que lo define", "Libertades", "Evitar", "Ejemplos",
         "Herramientas", "Ajustes del usuario", "Evidencia"]
MAX_LINEAS = 80  # el formato pide ~70; más allá, el estilo vuelve a ser un instructivo
TIPOS = ("base", "capturado")
EXT_AJENAS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".tif", ".tiff", ".heic",
              ".mp4", ".mov", ".webm", ".mkv", ".avi", ".mp3", ".wav", ".m4a"}
GENERICAS = {"serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "inherit",
             "initial", "unset", "ui-monospace", "ui-sans-serif", "ui-serif"}
# Patrones prohibidos por el contrato §5 (regla 2), comprobables de forma estática.
PROHIBIDOS = [
    (r"\bsetTimeout\b", "usa setTimeout"),
    (r"\bsetInterval\b", "usa setInterval"),
    (r"\brequestAnimationFrame\b", "usa requestAnimationFrame"),
    (r"\bDate\.now\b", "usa Date.now"),
    (r"\bperformance\.now\b", "usa performance.now"),
    (r"\btransition(-[a-z]+)?\s*:", "usa transiciones CSS (transition:)"),
    (r"<\s*video\b", "usa <video>"),
    (r"<\s*audio\b", "usa <audio>"),
    (r"\bfetch\s*\(", "usa fetch()"),
]


# ----------------------------------------------------------------------------- utilidades
def norm(texto: str) -> str:
    """Minúsculas, sin tildes y con espacios/guiones bajos unificados a guion."""
    plano = unicodedata.normalize("NFKD", str(texto)).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[\s_]+", "-", plano.strip().lower())


def rel(ruta: Path) -> str:
    try:
        return ruta.resolve().relative_to(RAIZ).as_posix()
    except ValueError:
        return str(ruta)


def _valor(txt: str) -> Any:
    txt = txt.strip()
    if txt.startswith("[") and txt.endswith("]"):
        return [_valor(x) for x in txt[1:-1].split(",") if x.strip()]
    if len(txt) >= 2 and txt[0] == txt[-1] and txt[0] in "\"'":
        return txt[1:-1]
    return txt


def _frontmatter_simple(bloque: str) -> dict[str, Any]:
    """Respaldo sin PyYAML: `clave: valor`, listas `[a, b]` y listas con guiones."""
    datos: dict[str, Any] = {}
    clave = None
    for linea in bloque.splitlines():
        if not linea.strip() or linea.lstrip().startswith("#"):
            continue
        m = re.match(r"^\s+-\s+(.*)$", linea)
        if m and clave:
            if not isinstance(datos.get(clave), list):
                datos[clave] = []
            datos[clave].append(_valor(m.group(1)))
            continue
        m = re.match(r"^([A-Za-z_][\w-]*)\s*:\s*(.*)$", linea)
        if m:
            clave = m.group(1)
            datos[clave] = _valor(m.group(2)) if m.group(2).strip() else ""
    return datos


def leer_skill(ruta: Path) -> tuple[dict[str, Any], str, str | None]:
    """Devuelve (frontmatter, cuerpo, error)."""
    texto = ruta.read_text(encoding="utf-8-sig")
    m = re.match(r"^---\s*\r?\n(.*?)\r?\n---\s*\r?\n?(.*)$", texto, re.S)
    if not m:
        return {}, texto, "falta el frontmatter YAML (bloque entre líneas '---' al inicio)"
    bloque, cuerpo = m.group(1), m.group(2)
    try:
        import yaml  # dependencia transitiva; si falta se usa el parser propio
        datos = yaml.safe_load(bloque)
        if not isinstance(datos, dict):
            return {}, cuerpo, "el frontmatter no es un mapa clave: valor"
        return datos, cuerpo, None
    except ImportError:
        return _frontmatter_simple(bloque), cuerpo, None
    except Exception as exc:  # YAML mal formado
        return {}, cuerpo, f"frontmatter YAML inválido: {str(exc).splitlines()[0]}"


def lista_alias(fm: dict[str, Any]) -> list[str]:
    a = fm.get("alias") or []
    if isinstance(a, str):
        a = [x.strip() for x in a.split(",") if x.strip()]
    return [str(x) for x in a]


def carpetas_estilo() -> list[Path]:
    if not ESTILOS_DIR.is_dir():
        return []
    return sorted(p for p in ESTILOS_DIR.iterdir() if p.is_dir() and not p.name.startswith("_"))


def ficha(carpeta: Path) -> dict[str, Any]:
    ruta = carpeta / "SKILL.md"
    fm: dict[str, Any] = {}
    if ruta.exists():
        fm, _, _ = leer_skill(ruta)
    return {
        "carpeta": carpeta.name,
        "nombre": str(fm.get("name") or f"estilo-{carpeta.name}"),
        "tipo": str(fm.get("tipo") or "?"),
        "descripcion": " ".join(str(fm.get("description") or "").split()),
        "alias": lista_alias(fm),
        "skill": rel(ruta),
        "valido_basico": ruta.exists(),
    }


# ----------------------------------------------------------------------------- listar
def cmd_listar(a: argparse.Namespace) -> int:
    fichas = [ficha(c) for c in carpetas_estilo()]
    if a.json:
        print(json.dumps(fichas, ensure_ascii=False, indent=2))
        return 0
    if not fichas:
        print("No hay estilos en estilos/ (solo existe la plantilla `_plantilla`).\n"
              "Para crear uno: copia estilos/_plantilla a estilos/<nombre>/ y rellénala; luego valídalo con `.\\vm.cmd estilos validar <nombre>`.")
        return 0
    for f in fichas:
        al = f" (alias: {', '.join(f['alias'])})" if f["alias"] else ""
        print(f"{f['carpeta']:<24} [{f['tipo']}]{al}")
        if f["descripcion"]:
            d = f["descripcion"]
            print(f"    {d[:160] + '…' if len(d) > 160 else d}")
        if not f["valido_basico"]:
            print("    (sin SKILL.md)")
    return 0


# ----------------------------------------------------------------------------- buscar
def cmd_buscar(a: argparse.Namespace) -> int:
    consulta = norm(a.texto)
    fichas = [ficha(c) for c in carpetas_estilo()]
    claves: list[tuple[str, dict[str, Any]]] = []
    for f in fichas:
        nombres = {f["carpeta"], f["nombre"], re.sub(r"^estilo-", "", f["nombre"]), *f["alias"]}
        for n in nombres:
            claves.append((norm(n), f))

    def unicos(pares):
        vistos, res = set(), []
        for _, f in pares:
            if f["carpeta"] not in vistos:
                vistos.add(f["carpeta"])
                res.append(f)
        return res

    tipo, hallados = "exacta", unicos([p for p in claves if p[0] == consulta])
    if not hallados and len(consulta) >= 3:
        # La consulta debe coincidir con palabras completas del nombre o alias (no con un trozo de palabra:
        # «mar» no es «marcador»), o el nombre completo debe estar dentro de la consulta.
        def _palabras(ref: str, texto: str) -> bool:
            return re.search(rf"(?<![a-z0-9]){re.escape(ref)}(?![a-z0-9])", texto) is not None
        tipo, hallados = "parcial", unicos([p for p in claves if _palabras(consulta, p[0]) or _palabras(p[0], consulta)])
    if not hallados:
        tipo = "aproximada"
        cercanas = difflib.get_close_matches(consulta, [k for k, _ in claves], n=5, cutoff=0.6)
        hallados = unicos([p for p in claves if p[0] in cercanas])
    sugerencias: list[str] = []
    if not hallados:
        cercanas = difflib.get_close_matches(consulta, [k for k, _ in claves], n=3, cutoff=0.35)
        sugerencias = [f["carpeta"] for f in unicos([p for p in claves if p[0] in cercanas])]

    if len(hallados) == 1:
        estado, codigo = "unico", 0
    elif hallados:
        estado, codigo = "varias", 4
    else:
        estado, codigo = "ninguno", 3

    if a.json:
        print(json.dumps({"consulta": a.texto, "estado": estado, "coincidencia": tipo if hallados else None,
                          "resultados": hallados, "sugerencias": sugerencias},
                         ensure_ascii=False, indent=2))
        return codigo
    if estado == "unico":
        f = hallados[0]
        if tipo != "exacta":
            aviso(f"coincidencia {tipo}: «{a.texto}» → {f['carpeta']}")
        print(f["skill"])
    elif estado == "varias":
        print(f"Hay varias coincidencias para «{a.texto}»; elige una:")
        for f in hallados:
            print(f"  {f['carpeta']:<24} {f['skill']}")
    else:
        print(f"No existe un estilo llamado «{a.texto}» en estilos/.")
        if sugerencias:
            print("Los más cercanos: " + ", ".join(sugerencias))
        print("Se puede crear desde estilos/_plantilla, o pedir un estilo base.")
    return codigo


# ----------------------------------------------------------------------------- validar
def secciones_de(cuerpo: str) -> list[tuple[str, int, str]]:
    """Encabezados `## ` con (título, posición, texto de la sección)."""
    marcas = [(m.group(1).strip(), m.start(), m.end()) for m in re.finditer(r"^##\s+(.+?)\s*$", cuerpo, re.M)]
    res = []
    for i, (t, ini, fin) in enumerate(marcas):
        sig = marcas[i + 1][1] if i + 1 < len(marcas) else len(cuerpo)
        res.append((t, ini, cuerpo[fin:sig]))
    return res


def fuentes_disponibles() -> set[str]:
    css = FUENTES_DIR / "fuentes.css"
    if not css.exists():
        return set()
    return set(re.findall(r'font-family\s*:\s*"([^"]+)"', css.read_text(encoding="utf-8")))


def familia_de(texto: str, disponibles: set[str]) -> str | None:
    """Familia más larga cuyo nombre abre el texto (p. ej. «Poppins ExtraBold» → Poppins)."""
    t = norm(texto)
    for fam in sorted(disponibles, key=len, reverse=True):
        nf = norm(fam)
        if t == nf or t.startswith(nf + "-"):
            return fam
    return None


def sin_comentarios(src: str) -> str:
    src = re.sub(r"<!--.*?-->", "", src, flags=re.S)
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    return re.sub(r"(?m)^\s*//.*$", "", src)


def validar_componente(ruta: Path, disponibles: set[str]) -> tuple[list[str], list[str]]:
    errs, avs = [], []
    src = sin_comentarios(ruta.read_text(encoding="utf-8-sig"))
    if "vm-runtime.js" not in src:
        errs.append("no incluye motor/vm-runtime.js")
    if not re.search(r"\bVM\.listo\s*\(", src):
        errs.append("no llama VM.listo()")
    for patron, msg in PROHIBIDOS:
        if re.search(patron, src):
            errs.append(msg)
    if re.search(r"\bMath\.random\b", src):
        avs.append("usa Math.random (debe ser con semilla, p. ej. una función pseudoaleatoria propia)")
    sin_ns = re.sub(r"https?://(www\.)?w3\.org/\S*", "", src)  # espacios de nombres SVG no son red
    if re.search(r"https?://", sin_ns, re.I) or re.search(r"""(?:src|href)\s*=\s*["']\s*//""", src):
        errs.append("referencia una URL remota (http/https)")
    if "motor/base.css" not in src:
        errs.append("no enlaza motor/base.css")
    if "assets/fonts/fuentes.css" not in src:
        errs.append("no enlaza assets/fonts/fuentes.css")
    if not re.search(r"\bdata-escena\s*=", src):
        avs.append("falta el atributo data-escena en <html>")
    if not re.search(r"""id\s*=\s*["']lienzo["']""", src):
        errs.append('falta el contenedor id="lienzo"')
    # vm-subtitulos.js, los rótulos de vm-3d.js y la interfaz de vm-utileria.js (U.subtitulos, U.decisionAB)
    # crean elementos con data-importante al ejecutarse
    if "data-importante" not in src and not re.search(r"\bVMSubtitulos\.crear\b|\.rotulo\s*\(|\.subtitulos\s*\(|\.decisionAB\s*\(", src):
        avs.append("ningún elemento lleva data-importante")
    # Rutas locales: deben resolver desde la carpeta del componente (si el archivo ya existe).
    for ref in re.findall(r"""(?:src|href)\s*=\s*["']([^"'#?]+)""", src):
        if re.match(r"^(https?:|data:|//)", ref) or "tiempos.js" in ref:
            continue
        if not (ruta.parent / ref).resolve().exists():
            avs.append(f"la ruta «{ref}» no existe todavía")
    if disponibles:
        for lista in re.findall(r"font-family\s*:\s*([^;}\"]+)", src):
            for nom in re.findall(r"""["']([^"']+)["']|([A-Za-z][\w -]*)""", lista):
                nombre = (nom[0] or nom[1]).strip()
                if nombre and nombre.lower() not in GENERICAS and nombre not in disponibles:
                    avs.append(f"fuente «{nombre}» no está en fuentes.css")
    return errs, avs


def validar_estilo(carpeta: Path) -> tuple[list[str], list[str]]:
    errs: list[str] = []
    avs: list[str] = []
    skill = carpeta / "SKILL.md"
    if not skill.exists():
        return ["falta SKILL.md"], avs
    fm, cuerpo, err = leer_skill(skill)
    if err:
        return [err], avs

    # frontmatter
    esperado = f"estilo-{carpeta.name}"
    if fm.get("name") != esperado:
        errs.append(f"frontmatter: name debe ser «{esperado}» (es «{fm.get('name')}»)")
    desc = " ".join(str(fm.get("description") or "").split())
    if not desc:
        errs.append("frontmatter: falta description")
    elif len(desc) > 1024:
        errs.append("frontmatter: description supera 1024 caracteres")
    elif len(desc) < 40:
        avs.append("frontmatter: description muy corta (di qué estilo es y cuándo usarlo)")
    tipo = fm.get("tipo")
    if tipo not in TIPOS:
        errs.append(f"frontmatter: tipo debe ser base o capturado (es «{tipo}»)")
    if "alias" in fm and not isinstance(fm["alias"], (list, str)):
        errs.append("frontmatter: alias debe ser una lista")

    # secciones
    secs = secciones_de(cuerpo)
    posiciones: dict[str, int] = {}
    textos: dict[str, str] = {}
    for titulo, pos, texto in secs:
        t = norm(titulo)
        for s in ORDEN:
            if t == norm(s) or t.startswith(norm(s) + "-"):
                posiciones.setdefault(s, pos)
                textos.setdefault(s, texto)
    faltan = [s for s in SECCIONES if s not in posiciones]
    for s in faltan:
        errs.append(f"falta la sección «{s}»")
    presentes = [s for s in ORDEN if s in posiciones]
    if presentes != sorted(presentes, key=lambda s: posiciones[s]):
        errs.append("las secciones no están en el orden del contrato §8: " + " · ".join(ORDEN))
    nlin = len(cuerpo.strip().splitlines())
    if nlin > MAX_LINEAS:
        avs.append(f"SKILL.md tiene {nlin} líneas (máximo ~70): quita lo prescriptivo; los procedimientos viven en componentes/")
    # El color es del proyecto: hex sueltos fuera de la paleta (si el estilo la tiene) y del bloque de subtítulos
    sueltos = sum(len(re.findall(r"#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b", re.sub(r"```.*?```", "", txt, flags=re.S)))
                  for t, _, txt in secs if norm(t) not in (norm("Paleta de colores"), norm("Ajustes del usuario")))
    if sueltos:
        avs.append(f"{sueltos} color(es) hex fuera de «Paleta de colores»: el color "
                   "se decide por proyecto; describe el tratamiento (contraste, saturación, cuántos tonos), no valores")
    vacias = [s for s in presentes if len(textos[s].strip()) < 15]
    for s in vacias:
        avs.append(f"la sección «{s}» está vacía o casi vacía")

    # subtítulos: bloque ```json con `subtitulos` (recomendado) dentro de «Lo que lo define»
    sub_txt = textos.get("Lo que lo define", "")
    bloques = [b for b in re.findall(r"```json\s*\n(.*?)```", sub_txt, re.S) if "subtitulos" in b]
    sub = None
    if "Lo que lo define" in posiciones:
        if not bloques:
            avs.append("«Lo que lo define»: falta el bloque ```json con `subtitulos` (punto de partida para instrucciones.json)")
        else:
            try:
                datos = json.loads(bloques[0])
                sub = datos.get("subtitulos", datos) if isinstance(datos, dict) else None
                if not isinstance(sub, dict):
                    errs.append("subtítulos: el JSON debe ser un objeto `subtitulos`")
                    sub = None
            except json.JSONDecodeError as exc:
                errs.append(f"subtítulos: JSON no válido ({exc.msg}, línea {exc.lineno})")
    disponibles = fuentes_disponibles()
    if not disponibles:
        avs.append("no se pudo leer assets/fonts/fuentes.css; no se comprueban las fuentes")
    if sub is not None:
        try:
            from vmlib.zonas import rect_seguro
            r = rect_seguro()
        except Exception as exc:
            r = None
            avs.append(f"no se pudo leer la zona segura ({exc}); no se comprueba posicion_y")
        y = sub.get("posicion_y")
        if not isinstance(y, (int, float)):
            errs.append("subtitulos.posicion_y falta o no es un número")
        elif r and not (r["y_min"] <= y <= r["y_max"]):
            errs.append(f"subtitulos.posicion_y={y} fuera de la zona segura ({r['y_min']}–{r['y_max']})")
        fs = sub.get("fuente")
        if fs and disponibles and not familia_de(str(fs), disponibles):
            errs.append(f"subtitulos.fuente «{fs}» no está en assets/fonts/fuentes.css")

    # fuentes fijas por el estilo: líneas «- Fuente <rol>: `Nombre`» en «Lo que lo define» o la paleta
    tip = textos.get("Lo que lo define", "") + textos.get("Paleta de colores", "")
    for c in re.findall(r"(?mi)^\s*[-*]\s*(?:\*\*)?fuente[^:\n]*:\s*`([^`]+)`", tip):
        if disponibles and c not in disponibles:
            errs.append(f"la fuente «{c}» no está en assets/fonts/fuentes.css")

    # componentes y ejemplos: cada componente aparece en «Ejemplos» y tiene su imagen
    comps = sorted((carpeta / "componentes").glob("*.html")) if (carpeta / "componentes").is_dir() else []
    for c in comps:
        e, v = validar_componente(c, disponibles)
        errs += [f"componentes/{c.name}: {x}" for x in e]
        avs += [f"componentes/{c.name}: {x}" for x in v]
        if "Ejemplos" in textos and c.name not in textos["Ejemplos"]:
            avs.append(f"«Ejemplos» no menciona componentes/{c.name}")
        img = carpeta / "ejemplos" / f"{c.stem}.jpg"
        if not img.exists():
            avs.append(f"falta ejemplos/{c.stem}.jpg (`vm estilos ejemplos {carpeta.name}`)")
        elif img.stat().st_size > 250_000:
            avs.append(f"ejemplos/{c.stem}.jpg pesa más de 250 KB")

    # capturados
    if tipo == "capturado":
        if not any(norm(t).startswith("evidencia") for t, _, _ in secs):
            errs.append("estilo capturado: falta la sección «Evidencia»")
        refs = carpeta / "referencias.md"
        if not refs.exists():
            errs.append("estilo capturado: falta referencias.md")
        elif not re.search(r"https?://\S+", refs.read_text(encoding="utf-8-sig")):
            errs.append("estilo capturado: referencias.md no contiene enlaces")
    ajenas = [p for p in carpeta.rglob("*") if p.is_file() and p.suffix.lower() in EXT_AJENAS
              and not (p.parent.name == "ejemplos" and p.suffix.lower() == ".jpg" and (carpeta / "componentes" / f"{p.stem}.html").exists())]
    for p in ajenas:
        errs.append(f"archivo de imagen/video/audio no permitido: {p.relative_to(carpeta).as_posix()} "
                    "(guarda enlaces en referencias.md, no material ajeno)")
    if any(p.is_file() and p.suffix.lower() == ".svg" for p in carpeta.rglob("*")):
        avs.append("hay archivos .svg: confirma que son dibujos propios y no gráficos de la cuenta")
    return errs, avs


def cmd_validar(a: argparse.Namespace) -> int:
    if a.todos:
        objetivos = carpetas_estilo()
        if not objetivos:
            info("No hay estilos que validar (solo existe la plantilla).")
            return 0
    elif a.estilo:
        c = ESTILOS_DIR / a.estilo
        if not c.is_dir():
            c = ESTILOS_DIR / re.sub(r"^estilo-", "", a.estilo)
        if not c.is_dir() and Path(a.estilo).is_dir():
            c = Path(a.estilo)
        if not c.is_dir():
            print(f"[vm] No existe la carpeta de estilo «{a.estilo}» (¿`estilos buscar {a.estilo}`?).")
            return 3
        objetivos = [c]
    else:
        print("[vm] Indica un estilo o usa --todos.", file=sys.stderr)
        return 2
    total_err = 0
    for c in objetivos:
        errs, avs = validar_estilo(c)
        total_err += len(errs)
        estado = "ERROR" if errs else ("ok con avisos" if avs else "ok")
        print(f"{c.name}: {estado}")
        for e in errs:
            print(f"  [error] {e}")
        for v in avs:
            print(f"  [aviso] {v}")
    return 1 if total_err else 0


# ----------------------------------------------------------------------------- ejemplos
def hoja_componente(nav: Any, html: Path, salida: Path, n: int = 6, columnas: int = 3, ancho: int = 400) -> float:
    """Hoja de contacto con n instantes de un componente (JPEG ~1200 px de ancho, ≤ 250 KB)."""
    import io
    import math
    from PIL import Image, ImageDraw
    pag = nav.abrir(html)
    dur = pag.duracion
    ts = [round(max(dur - 1 / 30, 0.0) * k / (n - 1), 2) for k in range(n)]
    alto = int(ancho * 1920 / 1080)
    filas = math.ceil(n / columnas)
    hoja = Image.new("RGB", (columnas * ancho + (columnas - 1) * 4, filas * (alto + 18)), (20, 20, 20))
    d = ImageDraw.Draw(hoja)
    for k, t in enumerate(ts):
        pag.seek(t)
        img = Image.open(io.BytesIO(pag.capturar("jpeg", 85, 0.4))).convert("RGB").resize((ancho, alto), Image.LANCZOS)
        x, y = (k % columnas) * (ancho + 4), (k // columnas) * (alto + 18)
        hoja.paste(img, (x, y + 18))
        d.text((x + 4, y + 3), f"t = {t:g} s", fill=(235, 235, 235))
    pag.page.close()
    salida.parent.mkdir(parents=True, exist_ok=True)
    for calidad in (80, 70, 60, 50, 40):
        hoja.save(salida, quality=calidad, optimize=True)
        if salida.stat().st_size <= 250_000:
            break
    return dur


def cmd_ejemplos(a: argparse.Namespace) -> int:
    """Genera estilos/<estilo>/ejemplos/<componente>.jpg para cada componentes/*.html."""
    if a.todos:
        objetivos = carpetas_estilo()
    elif a.estilo:
        c = ESTILOS_DIR / re.sub(r"^estilo-", "", a.estilo)
        if not c.is_dir():
            print(f"[vm] No existe el estilo «{a.estilo}».")
            return 3
        objetivos = [c]
    else:
        print("[vm] Indica un estilo o usa --todos.", file=sys.stderr)
        return 2
    from vmlib.navegador import ErrorEscena, Navegador
    fallos = 0
    for c in objetivos:
        comps = sorted((c / "componentes").glob("*.html")) if (c / "componentes").is_dir() else []
        if not comps:
            info(f"{c.name}: sin componentes")
            continue
        for h in comps:
            salida = c / "ejemplos" / f"{h.stem}.jpg"
            try:
                with Navegador() as nav:
                    dur = hoja_componente(nav, h, salida)
                info(f"{rel(salida)} ({dur:g} s, {salida.stat().st_size // 1024} KB)")
            except ErrorEscena as exc:
                fallos += 1
                print(f"[vm][error] {c.name}/{h.name}: {exc}")
    return 1 if fallos else 0


# ----------------------------------------------------------------------------- main
def main(argv: list[str]) -> int:
    p = argparse.ArgumentParser(prog="vm estilos", description=AYUDA)
    sub = p.add_subparsers(dest="accion", required=True)
    s = sub.add_parser("listar", help="lista los estilos disponibles")
    s.add_argument("--json", action="store_true")
    s = sub.add_parser("buscar", help="resuelve un estilo por nombre, alias o coincidencia aproximada")
    s.add_argument("texto")
    s.add_argument("--json", action="store_true")
    s = sub.add_parser("validar", help="valida la estructura de un estilo")
    s.add_argument("estilo", nargs="?", help="carpeta o nombre del estilo")
    s.add_argument("--todos", action="store_true")
    s = sub.add_parser("ejemplos", help="genera ejemplos/<componente>.jpg (hoja de 6 instantes) de cada componente")
    s.add_argument("estilo", nargs="?", help="carpeta o nombre del estilo")
    s.add_argument("--todos", action="store_true")
    a = p.parse_args(argv)
    return {"listar": cmd_listar, "buscar": cmd_buscar, "validar": cmd_validar, "ejemplos": cmd_ejemplos}[a.accion](a)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
