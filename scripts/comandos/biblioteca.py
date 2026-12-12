"""biblioteca: piezas 3D reutilizables entre videos (biblioteca/piezas/<id>.js).

  listar                     tabla id · categoría · variantes/presets · descripción
  buscar <texto>             piezas cuyo id, nombre, etiquetas o descripción coinciden
  info <id>                  cabecera de la pieza (su API), cómo cargarla y sus parámetros por defecto
  hoja [<id>] [--tema T] [--formato F] [--salida DIR]
                             hoja de contacto reducida de las muestras de la pieza en un plató neutro a la escala de
                             la pieza (15 cm o km); formato auto/vertical/cuadrado/horizontal
                             (biblioteca/hojas/<id>[_<tema>].jpg); sin id, todas
  indexar                    valida los metadatos y escribe biblioteca/catalogo.json

Convenciones para crear una pieza: biblioteca/LEEME.md. API del motor: motor/API.md §4b.
"""
from __future__ import annotations

import argparse
import io
import json
import re
import unicodedata
from pathlib import Path

from vmlib import RAIZ, TMP, aviso, info

AYUDA = "Biblioteca de piezas 3D reutilizables: listar, buscar <texto>, info <id>, hoja [<id>], indexar"

DIR = RAIZ / "biblioteca"
PIEZAS = DIR / "piezas"
HOJAS = DIR / "hojas"
CATALOGO = DIR / "catalogo.json"
_RE_META = re.compile(r"/\*META\*/(.*?)/\*FIN_META\*/", re.S)
CAMPOS = ("id", "nombre", "categoria", "etiquetas", "descripcion", "dimensiones", "apoyo", "parametros")


def _norm(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")


def archivos() -> list[Path]:
    return sorted(p for p in PIEZAS.glob("*.js") if not p.name.startswith("_"))


def leer(p: Path) -> dict:
    """Metadatos de una pieza (bloque /*META*/{…}/*FIN_META*/, JSON estricto) + cabecera y archivo."""
    txt = p.read_text(encoding="utf-8")
    m = _RE_META.search(txt)
    if not m:
        raise ValueError(f"{p.name}: falta el bloque /*META*/{{…}}/*FIN_META*/")
    try:
        meta = json.loads(m.group(1))
    except json.JSONDecodeError as exc:
        raise ValueError(f"{p.name}: metadatos no son JSON válido ({exc})") from exc
    cab = re.match(r"\s*/\*(.*?)\*/", txt, re.S)
    meta["_cabecera"] = cab.group(1).strip("\n") if cab else ""
    meta["_archivo"] = p.relative_to(RAIZ).as_posix()
    return meta


def validar(meta: dict, p: Path) -> list[str]:
    errores = [f"falta «{c}»" for c in CAMPOS if c not in meta]
    if meta.get("id") != p.stem:
        errores.append(f"id «{meta.get('id')}» distinto del nombre de archivo «{p.stem}»")
    txt = p.read_text(encoding="utf-8")
    if re.search(r"Math\.random\s*\(", txt):
        errores.append("usa Math.random (no es determinista: usa K.aleatorio o K.hash)")
    if not re.search(r"VMBiblioteca\.definir\(\s*[\"']" + re.escape(p.stem) + r"[\"']", txt):
        errores.append("no llama VMBiblioteca.definir con su id")
    if not meta.get("_cabecera"):
        errores.append("falta el comentario de cabecera con la API")
    return errores


def todas() -> list[dict]:
    salida = []
    for p in archivos():
        try:
            salida.append(leer(p))
        except ValueError as exc:
            aviso(str(exc))
    return salida


def buscar_ruta(ident: str) -> Path:
    p = PIEZAS / f"{ident}.js"
    if not p.exists():
        hay = ", ".join(x.stem for x in archivos()) or "ninguna"
        raise SystemExit(f"[vm][error] No existe la pieza «{ident}». Piezas: {hay}")
    return p


def cmd_listar(_a) -> int:
    ms = todas()
    if not ms:
        print("[vm] La biblioteca está vacía (biblioteca/piezas/*.js)")
        return 0
    w = max(len(m["id"]) for m in ms)
    wc = max(len(m.get("categoria", "")) for m in ms)
    for m in ms:
        extra = m.get("variantes") or list((m.get("presets") or {}).keys())
        print(f"{m['id']:<{w}}  {m.get('categoria', ''):<{wc}}  [{', '.join(extra)}]  {m.get('descripcion', '')[:90]}")
    return 0


def cmd_buscar(a) -> int:
    q = [_norm(x) for x in " ".join(a.texto).split() if x]
    res = []
    for m in todas():
        campos = {"id": m["id"], "nombre": m.get("nombre", ""), "etiquetas": " ".join(m.get("etiquetas", [])),
                  "categoria": m.get("categoria", ""), "descripcion": m.get("descripcion", ""),
                  "variantes": " ".join(m.get("variantes", []) + list((m.get("presets") or {}).keys()))}
        pesos = {"id": 5, "etiquetas": 4, "nombre": 3, "variantes": 3, "categoria": 2, "descripcion": 1}
        puntos = sum(pesos[k] for t in q for k, v in campos.items() if t in _norm(v))
        if puntos:
            res.append((puntos, m))
    if not res:
        print(f"[vm] Nada en la biblioteca para «{' '.join(a.texto)}»: constrúyela en el mundo del video y, si se repetirá, "
              "súmala a la biblioteca (biblioteca/LEEME.md)")
        return 0
    for _, m in sorted(res, key=lambda x: -x[0]):
        print(f"{m['id']}  ({m.get('categoria', '')})  {m.get('descripcion', '')}")
    print("Detalle: .\\vm.cmd biblioteca info <id>")
    return 0


def _compacto(v) -> str:
    if isinstance(v, dict) and "defecto" in v:
        s = json.dumps(v["defecto"], ensure_ascii=False)
        if v.get("opciones"):
            s += "  ∈ " + "|".join(map(str, v["opciones"]))
        return s
    return json.dumps(v, ensure_ascii=False)


def cmd_info(a) -> int:
    p = buscar_ruta(a.id)
    m = leer(p)
    print(m["_cabecera"])
    print(f"\nCarga (desde videos/<video>/escenas/): <script src=\"../../../{m['_archivo']}\"></script>"
          f"  · motor: {', '.join(m.get('motor', ['vm-3d.js']))}")
    if m.get("requiere"):
        print(f"Requiere además: {', '.join(m['requiere'])}")
    print(f"Medidas: {json.dumps(m.get('dimensiones', {}), ensure_ascii=False)} · apoyo: {m.get('apoyo', '')}")
    print("Parámetros (defecto):")
    for k, v in (m.get("parametros") or {}).items():
        print(f"  {k}: {_compacto(v)}")
    if m.get("presets"):
        print("Presets: " + ", ".join(m["presets"]))
    hojas = sorted(HOJAS.glob(f"{m['id']}*.jpg"))
    if hojas:
        print("Hojas: " + ", ".join(h.relative_to(RAIZ).as_posix() for h in hojas))
    return 0


def cmd_indexar(_a) -> int:
    piezas, errores = [], 0
    for p in archivos():
        try:
            m = leer(p)
        except ValueError as exc:
            print(f"[vm][error] {exc}")
            errores += 1
            continue
        for e in validar(m, p):
            print(f"[vm][error] {p.name}: {e}")
            errores += 1
        piezas.append({k: v for k, v in m.items() if not k.startswith("_") and k != "muestras"} | {"archivo": m["_archivo"]})
    CATALOGO.write_text(json.dumps({"piezas": piezas}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    info(f"Catálogo: {len(piezas)} piezas -> {CATALOGO.relative_to(RAIZ).as_posix()}" + (f" ({errores} errores)" if errores else ""))
    return 1 if errores else 0


# ----------------------------------------------------------------------------- hoja de contacto
PLANTILLA = """<!doctype html>
<html lang="es" data-escena="hoja_biblioteca">
<head><meta charset="utf-8"><link rel="stylesheet" href="{motor}/base.css">{fuentes}</head>
<body><div id="lienzo"></div>
<script src="{motor}/vendor/gsap.min.js"></script>
<script src="{motor}/vendor/three.global.js"></script>
<script src="{motor}/vm-runtime.js"></script>
<script src="{motor}/vm-3d.js"></script>
<script src="{motor}/vm-utileria.js"></script>
<script src="{motor}/vm-acciones.js"></script>
<script src="{motor}/vm-biblioteca.js"></script>
{scripts}
<script>
const ID = {id}, TEMA = {tema}, MUESTRAS = {muestras}, ASP = {aspecto}, ESPACIO = {espacio}, LUGAR = {lugar}, TAM = {tam}, DIST_MAX = {dist_max}, OPCIONES_LUGAR = {opciones_lugar};
const T = VMBiblioteca.tema(TEMA), E = T.escenario;
const V = VM3D.crear({{ fondo: E.fondo, entorno: E.entorno, tonos: E.tonos, fov: 30, cerca: LUGAR ? 1 : undefined, lejos: LUGAR ? 90000 : 200,
  post: {{ bloom: 0.25, umbral: 0.92, vineta: 0.3, grano: 0, apertura: 0, movimiento: 0 }} }});
VMBiblioteca.contexto(V, {{ tema: TEMA }});
// meta "plato": "espacio" (astros): sin piso ni rejilla, fondo casi negro
// meta "plato": "lugar" (pista, aeropuerto, pueblo…): se monta sobre `entorno` (día; de noche con --tema nocturno), con el alcance a la escala de la pieza
let ESC = null;
if (LUGAR) VMBiblioteca.crear("entorno", {{ lugar: "campo", alcance: Math.max(700, TAM * 2.4, DIST_MAX * 2.4), alcanceSombra: Math.max(14, TAM * 0.6) }});
else {{
  ESC = VMBiblioteca.escenario(V, TEMA, {{ rejilla: !ESPACIO, suelo: !ESPACIO, niebla: !ESPACIO, alcance: 4 }});
  if (ESPACIO) V.fondo({{ centro: "#0c0f16", borde: "#010102", y: 0.45, radio: 0.9 }});
}}
const caja = new THREE.Box3(), cuadros = MUESTRAS.map((m) => {{
  const g = VMBiblioteca.crear(ID, Object.assign({{}}, LUGAR ? OPCIONES_LUGAR : {{}}, m.opciones || {{}}));
  if (m.llamar) g.api[m.llamar[0]].apply(g.api, m.llamar.slice(1));
  // con: otras piezas que acompañan a la muestra (se muestran y ocultan con ella; no cuentan para el encuadre)
  const extra = (m.con || []).map((x) => {{ const h = VMBiblioteca.crear(x.id, x.opciones || {{}}); if (x.pos) h.position.fromArray(x.pos); return h; }});
  g.updateMatrixWorld(true); caja.setFromObject(g);
  const tam = caja.getSize(new THREE.Vector3()), c = caja.getCenter(new THREE.Vector3());
  g.visible = false; extra.forEach((h) => {{ h.visible = false; }});
  return {{ g, extra, tam, c, vista: Object.assign({{ az: 30, el: 12 }}, m.vista || {{}}) }};
}});
// El plató (suelo, rejilla, niebla, near/far, sombras) se escala al tamaño real de la muestra: 15 cm o varios km.
if (ESC) ESC.escalar(Math.max.apply(null, cuadros.map((q) => Math.max(q.tam.x, q.tam.y, q.tam.z))));
// El lienzo 3D es siempre 1080×1920: las hojas horizontal y cuadrada recortan la banda central (ASP = ancho/alto de la banda).
const tanV = Math.tan(15 * Math.PI / 180), tanH = tanV * 9 / 16, tanVv = tanH / ASP;
V.cuadro((t) => {{
  const k = Math.min(cuadros.length - 1, Math.max(0, Math.floor(t)));
  cuadros.forEach((q, i) => {{ q.g.visible = i === k; q.extra.forEach((h) => {{ h.visible = i === k; }}); }});
  const q = cuadros[k], v = q.vista, tmax = Math.max(q.tam.x, q.tam.y, q.tam.z);
  let mira = [q.c.x, q.c.y, q.c.z], dist;
  // --cerca: distancia proporcional al tamaño de la pieza (su alto, o su mayor medida si es chata), no fija
  if (v.cerca) {{ mira = [q.c.x, q.c.y + q.tam.y * 0.4, q.c.z]; dist = Math.max(q.tam.y * 0.2, tmax * 0.02, 1e-3) / tanV; }}      // 20 % del alto (una persona: 0,36 m de semialto, como antes)
  else dist = Math.max((q.tam.y * 0.6) / tanVv, (Math.hypot(q.tam.x, q.tam.z) * 0.5) / tanH) + Math.max(q.tam.x, q.tam.z) * 0.25;
  if (v.dist) dist = v.dist;
  if (ESC) ESC.ajustar([q.c.x, q.c.z], tmax, dist);
  else V.camara.near = Math.max(0.2, Math.min(dist / 1200, 8)), V.camara.updateProjectionMatrix();
  Object.assign(V.cam, {{ mx: mira[0], my: mira[1], mz: mira[2], az: v.az, el: v.el, dist, fov: 30, foco: dist }});
}});
VM.listo();
</script></body></html>
"""


FORMATOS_HOJA = {"vertical": "vertical", "9:16": "vertical", "horizontal": "horizontal", "16:9": "horizontal",
                 "cuadrado": "cuadrado", "1:1": "cuadrado"}


def _formato_auto(m: dict) -> str:
    """vertical / cuadrado / horizontal según la proporción (ancho en planta ÷ alto) de las medidas de la pieza."""
    d = m.get("dimensiones") or {}
    num = lambda k: float(d[k]) if isinstance(d.get(k), (int, float)) else 0.0  # noqa: E731
    alto = num("alto")
    if num("largo"):
        x, z = num("largo"), max(num("ancho"), num("fondo"))
    else:
        x, z = max(num("ancho"), num("frente")), num("fondo")
    if alto <= 0 or x <= 0:
        return "vertical"
    r = (x * x + z * z) ** 0.5 / alto
    return "vertical" if r < 0.9 else "cuadrado" if r < 1.5 else "horizontal"


def _hoja(ident: str, tema: str, solo: list[int] | None, vista: dict | None = None, formato: str = "auto",
          carpeta: Path | None = None) -> int:
    from PIL import Image

    from comandos.hoja import armar
    from vmlib.navegador import ErrorEscena, Navegador

    p = buscar_ruta(ident)
    m = leer(p)
    muestras = m.get("muestras") or [{"titulo": ident, "opciones": {}}]
    if solo:
        muestras = [muestras[i - 1] for i in solo if 0 < i <= len(muestras)]
    if vista:
        muestras = [dict(mu, vista=dict(mu.get("vista") or {}, **vista)) for mu in muestras]
    # hojaCarga: piezas que la hoja carga además de las requeridas (p. ej. un astro delante del cielo, muestra "con")
    deps = [buscar_ruta(d) for d in dict.fromkeys(m.get("requiere", []) + m.get("hojaCarga", [])) if d != ident]
    for r in list(deps):                       # requisitos de los requisitos (p. ej. pueblo → persona → persona_realista)
        for d2 in leer(r).get("requiere", []):
            r2 = buscar_ruta(d2)
            if r2 not in deps and r2 != p:
                deps.insert(deps.index(r), r2)
    lugar = m.get("plato") == "lugar"
    if lugar and "entorno" not in m.get("requiere", []) and ident != "entorno":
        deps = [buscar_ruta("entorno")] + deps
    scripts = "\n".join(f'<script src="{x.resolve().as_uri()}"></script>' for x in deps + [p])
    # fuentes del proyecto (assets/fonts/fuentes.css): piezas con texto en pantalla (rótulos, carteles) las usan
    fuentes_css = RAIZ / "assets" / "fonts" / "fuentes.css"
    fuentes = f'<link rel="stylesheet" href="{fuentes_css.resolve().as_uri()}">' if fuentes_css.exists() else ""
    d = m.get("dimensiones") or {}
    tam = max([float(v) for k, v in d.items() if k != "alto" and isinstance(v, (int, float))] + [float(d["alto"]) if isinstance(d.get("alto"), (int, float)) else 0.0] + [0.0])
    dist_max = max([float((mu.get('vista') or {}).get('dist') or 0) for mu in muestras] + [0.0])
    opc_lugar = {"terreno": False} if (m.get("parametros") or {}).get("terreno", {}).get("tipo", "").startswith("booleano") else {}
    fmt = _formato_auto(m) if formato == "auto" else FORMATOS_HOJA[formato]
    aspecto = {"vertical": 9 / 16, "cuadrado": 1, "horizontal": 16 / 9}[fmt]
    html = PLANTILLA.format(motor=(RAIZ / "motor").resolve().as_uri(), scripts=scripts, id=json.dumps(ident),
                            tema=json.dumps(tema), muestras=json.dumps(muestras, ensure_ascii=False), aspecto=aspecto,
                            espacio=json.dumps(m.get("plato") == "espacio"), lugar=json.dumps(lugar), tam=json.dumps(tam), dist_max=json.dumps(dist_max),
                            opciones_lugar=json.dumps(opc_lugar), fuentes=fuentes)
    tmp = TMP / "biblioteca" / f"hoja_{ident}_{tema}.html"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    tmp.write_text(html, encoding="utf-8")
    cuadros = []
    try:
        with Navegador() as nav:
            pag = nav.abrir(tmp, consulta=f"?dur={len(muestras)}")
            for k, mu in enumerate(muestras):
                pag.seek(k + 0.5)
                img = Image.open(io.BytesIO(pag.capturar("jpeg", 88, 0.5))).convert("RGB")
                if fmt != "vertical":      # banda central del lienzo vertical (vm-3d.js solo dibuja 1080×1920: no hay lienzo cuadrado ni horizontal real)
                    w, h = img.size
                    hb = round(w / aspecto)
                    img = img.crop((0, (h - hb) // 2, w, (h - hb) // 2 + hb))
                cuadros.append((mu.get("titulo", f"muestra {k + 1}"), img))
            pag.comprobar()
            for av in dict.fromkeys(pag.avisos):
                aviso(f"{ident}: {av}")
    except ErrorEscena as exc:
        print(f"[vm][error] {exc}")
        return 1
    HOJAS.mkdir(parents=True, exist_ok=True)
    sufijo = ("" if tema == "estudio" else "_" + tema) + ("_vista" if vista else "")
    destino = carpeta or (TMP / "biblioteca" if (solo or vista) else HOJAS)
    destino.mkdir(parents=True, exist_ok=True)
    salida = destino / f"{ident}{sufijo}.jpg"
    armar(cuadros, columnas=min(len(cuadros), 3 if fmt == "horizontal" else 4), ancho=300).save(salida, quality=84)
    info(f"Hoja de «{ident}» ({len(cuadros)} muestras, tema {tema}, {fmt}) -> {salida.relative_to(RAIZ).as_posix() if RAIZ in salida.parents else salida}")
    return 0


def cmd_hoja(a) -> int:
    ids = [a.id] if a.id else [p.stem for p in archivos()]
    solo = [int(x) for x in a.muestras.split(",")] if a.muestras else None
    vista = {}
    if a.cerca:
        vista["cerca"] = True
    if a.az is not None:
        vista["az"] = a.az
    if a.el is not None:
        vista["el"] = a.el
    if a.dist is not None:
        vista["dist"] = a.dist
    return max((_hoja(i, a.tema, solo, vista or None, a.formato, Path(a.salida) if a.salida else None) for i in ids), default=0)


def main(argv: list[str]) -> int:
    if argv and argv[0] == "muestra":     # biblioteca/herramientas/muestra.py: demo en 1920×1080 con el marco 9:16
        import importlib.util
        script = "muestra_ciudades.py" if argv[1:2] == ["ciudades"] else "muestra.py"
        if script != "muestra.py":
            argv = argv[1:]
        esp = importlib.util.spec_from_file_location("vm_muestra", DIR / "herramientas" / script)
        mod = importlib.util.module_from_spec(esp)
        esp.loader.exec_module(mod)
        return mod.main(argv[1:])
    ap = argparse.ArgumentParser(prog="vm biblioteca", description=AYUDA)
    sub = ap.add_subparsers(dest="accion", required=True)
    sub.add_parser("listar", help="todas las piezas")
    b = sub.add_parser("buscar", help="buscar por texto (id, etiquetas, descripción)")
    b.add_argument("texto", nargs="+")
    i = sub.add_parser("info", help="API compacta de una pieza")
    i.add_argument("id")
    h = sub.add_parser("hoja", help="hoja de contacto de las muestras de una pieza (o de todas)")
    h.add_argument("id", nargs="?")
    h.add_argument("--tema", default="estudio", help="estudio (defecto) | nocturno | otro registrado")
    h.add_argument("--muestras", help="solo estas muestras, p. ej. 1,3 (la hoja va a ~/.videomaker/tmp/biblioteca/)")
    h.add_argument("--formato", default="auto", choices=["auto", *FORMATOS_HOJA],
                   help="auto (defecto: vertical, cuadrado u horizontal según las medidas de la pieza) | vertical | cuadrado | horizontal")
    h.add_argument("--salida", help="carpeta donde guardar la(s) hoja(s) (en vez de biblioteca/hojas/)")
    h.add_argument("--cerca", action="store_true", help="primer plano de la parte alta (caras, detalles)")
    h.add_argument("--az", type=float, help="fuerza el acimut de la cámara (grados; 0 = de frente)")
    h.add_argument("--el", type=float, help="fuerza la elevación de la cámara (grados)")
    h.add_argument("--dist", type=float, help="fuerza la distancia de la cámara (m)")
    sub.add_parser("indexar", help="valida metadatos y escribe biblioteca/catalogo.json")
    a = ap.parse_args(argv)
    return {"listar": cmd_listar, "buscar": cmd_buscar, "info": cmd_info, "hoja": cmd_hoja, "indexar": cmd_indexar}[a.accion](a)
