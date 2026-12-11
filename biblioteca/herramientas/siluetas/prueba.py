"""Renderiza vistas de piezas de la biblioteca (o de especies de prueba) en el navegador del proyecto.
uso: prueba.py config.json carpeta_salida
config: {"piezas": ["fauna", "fauna_cuadrupedo", "perro"], "extra_js": [rutas], "silueta": false, "tema": "estudio",
         "vistas": [{"nombre", "pieza", "opciones", "llamar": [...], "az", "el", "dist", "fov", "mira": [x,y,z]}]}
Imprime costo (window.PRUEBA) y avisos de consola; con "hash": true imprime el sha1 de cada captura.
"""
import hashlib
import io
import json
import sys
import time
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(RAIZ / "scripts"))
from PIL import Image  # noqa: E402
from vmlib.navegador import Navegador  # noqa: E402

cfg = json.loads(Path(sys.argv[1]).read_text(encoding="utf8"))
sal = Path(sys.argv[2]); sal.mkdir(parents=True, exist_ok=True)
motor = (RAIZ / "motor").resolve().as_uri()
scripts = "\n".join(f'<script src="{(RAIZ / "biblioteca" / "piezas" / (p + ".js")).resolve().as_uri()}"></script>' for p in cfg["piezas"])
scripts += "\n".join(f'<script src="{Path(p).resolve().as_uri()}"></script>' for p in cfg.get("extra_js", []))
sil = bool(cfg.get("silueta"))
html = f"""<!doctype html><html lang="es" data-escena="prueba"><head><meta charset="utf-8"><link rel="stylesheet" href="{motor}/base.css"></head>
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
const VISTAS = {json.dumps(cfg["vistas"], ensure_ascii=False)}, SIL = {json.dumps(sil)}, TEMA = {json.dumps(cfg.get("tema", "estudio"))};
const T = VMBiblioteca.tema(TEMA), E = T.escenario;
const V = VM3D.crear({{ fondo: SIL ? "#ffffff" : E.fondo, entorno: E.entorno, tonos: SIL ? "lineal" : E.tonos, fov: 30, lejos: 400,
  post: {{ bloom: SIL ? 0 : 0.2, umbral: 0.92, vineta: SIL ? 0 : 0.25, grano: 0, apertura: 0, movimiento: 0 }} }});
VMBiblioteca.contexto(V, {{ tema: TEMA }});
let ESC = null;
if (!SIL) ESC = VMBiblioteca.escenario(V, TEMA, {{ rejilla: true, suelo: true, niebla: true, alcance: 4 }});
else {{ V.escena.background = new THREE.Color("#ffffff"); V.escena.overrideMaterial = new THREE.MeshBasicMaterial({{ color: 0x000000 }}); }}
window.PRUEBA = [];
const cuadros = VISTAS.map((m) => {{
  const t0 = performance.now();
  const g = VMBiblioteca.crear(m.pieza, Object.assign({{}}, m.opciones || {{}}));
  const ms = performance.now() - t0;
  if (m.llamar) g.api[m.llamar[0]].apply(g.api, m.llamar.slice(1));
  if (m.llamar2) g.api[m.llamar2[0]].apply(g.api, m.llamar2.slice(1));
  if (m.giro) g.rotation.y = m.giro * Math.PI / 180;
  g.visible = false;
  window.PRUEBA.push({{ nombre: m.nombre, ms: +ms.toFixed(1), costo: g.api.costo || null, medidas: g.api.medidas || null }});
  return {{ g, m }};
}});
if (ESC) ESC.escalar(Math.max.apply(null, cuadros.map((q) => {{ const b = new THREE.Box3().setFromObject(q.g); const s = b.getSize(new THREE.Vector3()); return Math.max(s.x, s.y, s.z); }})));
V.cuadro((t) => {{
  const k = Math.min(cuadros.length - 1, Math.max(0, Math.floor(t)));
  cuadros.forEach((q, i) => {{ q.g.visible = i === k; }});
  const v = cuadros[k].m;
  if (ESC) ESC.ajustar([0, 0], 3, v.dist);
  Object.assign(V.cam, {{ mx: v.mira[0], my: v.mira[1], mz: v.mira[2], az: v.az, el: v.el, dist: v.dist, fov: v.fov || 30, foco: v.dist }});
  if (v.tl !== undefined) {{}}
}});
VM.listo();
</script></body></html>"""
tmp = sal / "_prueba.html"
tmp.write_text(html, encoding="utf8")
n = len(cfg["vistas"])
with Navegador() as nav:
    pag = nav.abrir(tmp, consulta=f"?dur={n + 1}", limite_s=60)
    info = pag.medir("() => window.PRUEBA")
    for it in info or []:
        print(json.dumps(it, ensure_ascii=False))
    for k, v in enumerate(cfg["vistas"]):
        tt = k + 0.5 + float(v.get("t", 0))
        pag.seek(tt)
        png = pag.capturar("png", 95, cfg.get("escala", 0.5))
        Image.open(io.BytesIO(png)).convert("RGB").save(sal / f"{v['nombre']}.png")
        if cfg.get("hash"):
            print(v["nombre"], hashlib.sha1(png).hexdigest()[:12])
    if cfg.get("ms"):
        a = time.time()
        for k in range(12):
            pag.seek(0.5 + (k % 4) * 0.033 + 0.001 * k)
        print(f"ms/cuadro (seek): {(time.time() - a) / 12 * 1000:.0f}")
    pag.comprobar()
    for av in dict.fromkeys(pag.avisos):
        print("aviso:", av)

