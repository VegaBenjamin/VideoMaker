import json, sys
from pathlib import Path
RAIZ = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(RAIZ / "scripts"))
from vmlib.navegador import Navegador
d = Path(sys.argv[1])
html = (d / "_prueba.html").read_text(encoding="utf8")
js = """() => {
  const out = [];
  window.VM3D; const esc = [];
  const g = VMBiblioteca.crear("perro", {raza: "labrador"}); const m = g.api.rig.malla, geo = m.geometry;
  const p = geo.attributes.position.array, n = geo.attributes.normal.array, I = geo.index.array;
  let malas = 0, tot = 0, deg = 0, cnt = new Map();
  for (let f = 0; f < I.length; f += 3) {
    const a = I[f]*3, b = I[f+1]*3, c = I[f+2]*3;
    const ux = p[b]-p[a], uy = p[b+1]-p[a+1], uz = p[b+2]-p[a+2], vx = p[c]-p[a], vy = p[c+1]-p[a+1], vz = p[c+2]-p[a+2];
    const x = uy*vz-uz*vy, y = uz*vx-ux*vz, z = ux*vy-uy*vx, l = Math.hypot(x,y,z); if (l < 1e-12) { deg++; continue; }
    const d = (x*(n[a]+n[b]+n[c]) + y*(n[a+1]+n[b+1]+n[c+1]) + z*(n[a+2]+n[b+2]+n[c+2]))/l/3;
    tot++; if (d < 0.3) { malas++; const k = geo.userData; }
  }
  // aristas compartidas por más de 2 caras o por 1
  const ar = new Map();
  for (let f = 0; f < I.length; f += 3) for (let e = 0; e < 3; e++) { const a = I[f+e], b = I[f+(e+1)%3]; const k = a < b ? a+"_"+b : b+"_"+a; ar.set(k, (ar.get(k)||0)+1); }
  let b1 = 0, b3 = 0; for (const v of ar.values()) { if (v === 1) b1++; if (v > 2) b3++; }
  return {tot, malas, deg, borde: b1, nomanifold: b3, verts: p.length/3};
}"""
with Navegador() as nav:
    pag = nav.abrir(d / "_prueba.html", consulta="?dur=2", limite_s=60)
    print(pag.medir(js))
