"""Ejecutar desde la raíz con Python del proyecto, Chrome y FFmpeg. No usa servicios externos."""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import av
import soundfile as sf


def probar_tramos_y_motor(d, vm, pistas):
    """Una escena en tramos sale igual que entera, y el video usa la copia fijada del motor."""
    sys.path.insert(0, "scripts")
    import vmlib
    from comandos import render
    from vmlib import motor_fijo
    def cuadros():
        with av.open(str(d/"escenas/escena_01.mp4")) as cont:
            return [f.to_ndarray(width=270, height=480, format="gray").astype(int) for f in cont.decode(video=0)]
    html = d/"escenas/escena_01.html"
    html.write_text(html.read_text().replace("VM.reposos=[[0,1]];", "").replace("VM.listo()", "VM.onFrame(t=>document.querySelector('[data-importante]').style.marginLeft=t*600+'px');VM.listo()"))
    vm("render", "--escena", "1", "--procesos", "1")
    entera = cuadros()
    vmlib.config()["render"]["cuadros_por_tramo"] = 5
    assert render.main([str(d), "--escena", "1", "--forzar", "--procesos", "2"]) == 0
    partida = cuadros()
    assert len(entera) == len(partida) == 15
    for i, b in enumerate(partida):   # ni un cuadro corrido en las uniones; solo cambia la compresión
        medias = [abs(b - a).mean() for a in entera]
        assert medias.index(min(medias)) == i and medias[i] < 0.5, (i, medias)
    lock = json.loads((d/"motor.lock").read_text(encoding="utf-8"))
    rel = "motor/vm-runtime.js"
    original = motor_fijo.objeto(lock["archivos"][rel]).read_bytes()
    otra = original + b"\n;addEventListener('DOMContentLoaded',()=>document.body.style.background='lime');"
    clave = motor_fijo.sha1(otra)
    (motor_fijo.almacen()/clave).write_bytes(otra)
    lock["archivos"][rel] = clave
    (d/"motor.lock").write_text(json.dumps(lock), encoding="utf-8")
    vm("render", "--escena", "1")
    with av.open(str(d/"escenas/escena_01.mp4")) as cont:
        r, g, b = next(cont.decode(video=0)).to_ndarray(width=90, height=160, format="rgb24")[80, 45]
    assert g > 200 and r < 80, (r, g, b)


def preparar(d):
    for p in ["escenas", "capas", "audio", "revision"]:
        (d/p).mkdir()
    def vm(*args):
        subprocess.run([sys.executable, "-B", "scripts/vm.py", args[0], str(d), *args[1:]],
                       env={**os.environ, "VIDEOMAKER_HOME": str(d / "home"), "VM_SIN_CONFIG_LOCAL": "1"}, check=True)
    def jsonleer(n):return json.loads((d/n).read_text(encoding="utf-8"))
    def guardar():
        (d/"instrucciones.json").write_text(json.dumps(ins),encoding="utf-8")
    def pistas():
        with av.open(str(d/"video_final.mp4")) as cont:
            return [list(map(int, f.to_ndarray(width=90, height=160,format="rgb24")[80,45])) for f in cont.decode(video=0)]
    escenas=[]
    for i in (1,2):
        ide=f"escena_{i:02d}"
        escenas.append(dict(id=ide,proposito="gancho",narracion="",duracion_min_s=0.5 if i==1 else 0.15,visual={"tipo":"interfaz","descripcion":"Prueba"}))
        html=f"""<!doctype html><html data-escena="{ide}"><meta charset="utf-8">
        <style>body{{background:#204590;margin:0}}#lienzo{{width:1080px;height:1920px}}div{{font:60px Arial}}</style>
        <div id="lienzo"><div data-decorativo>decoracion</div><div data-importante>texto</div></div>
        <script src="../tiempos.js"></script>
        <script src="../../../motor/vm-runtime.js"></script>
        <script>VM.reposos=[[0,1]];VM.eventos={{clic:[0.13,0.34]}};VM.listo()</script></html>"""
        (d/f"escenas/{ide}.html").write_text(html)
    ins=dict(version=1,titulo="Prueba",plataformas=["reels"],publico="test",estilo={"nombre":"motion"},voz={"proveedor":"edge-tts"},musica={"tipo":"ninguna"},subtitulos={"activo":False},escenas=escenas,render={"desenfoque_movimiento":{"muestras":2}})
    guardar()
    return vm, jsonleer, guardar, pistas, ins, html


def probar_tramos(d):
    vm, _, _, pistas, _, _ = preparar(d)
    vm("voz")
    probar_tramos_y_motor(d, vm, pistas)
    print("OK: tramos y motor fijado")


def probar(d):
    vm, jsonleer, guardar, pistas, ins, html = preparar(d)
    vm("produccion","--hasta","chequeos")
    assert len(pistas())==30
    assert abs(sf.read(d/"audio/mezcla_final.wav")[0]).max() == 0
    def bases():return [f.stat().st_mtime_ns for f in sorted((d/"escenas").glob("*.mp4"))]
    original = bases()
    assert jsonleer("escenas/escena_01.eventos.json")["clic"] == [0.13,0.34]
    assert jsonleer("revision/chequeos.json")["resumen"]["error"]==0
    assert jsonleer("revision/zonas_dom.json")["resumen"]["invaden_subtitulos"]==0
    assert all(h["texto"]=="texto" for h in jsonleer("revision/zonas_dom.json")["hallazgos"])
    assert jsonleer("revision/zonas_dom.json")["resumen"]["hallazgos"]>0
    vm("produccion","--desde","render","--borrador","--escena","1")
    assert (d/"borradores/escena_01.mp4").is_file() and bases()==original
    capa=d/"capas/escena_02.3-8.html"
    capa.write_text(html.replace("#204590","transparent").replace("VM.reposos", "document.body.innerHTML='<div style=position:absolute;left:400px;top:800px;background:red;width:300px;height:300px></div>';VM.reposos"))
    vm("produccion","--desde","render","--hasta","chequeos")
    assert bases()==original
    assert jsonleer("revision/zonas_dom.json")["resumen"]["reutilizadas"] == 2
    colores=pistas()

    assert [i for i,(r,g,b) in enumerate(colores) if r>150] == list(range(18,23))
    capa.write_text(capa.read_text().replace("background:red","background:lime"))
    vm("unificar")
    assert bases()==original
    assert [i for i,(r,g,b) in enumerate(pistas()) if g>170] == list(range(18,23))
    vm("zonas","--escena","2","--rapido")
    assert jsonleer("revision/zonas_dom.json")["resumen"]["escenas_revisadas"] == 2
    assert jsonleer("revision/zonas/escena_02.json")["resumen"]["escenas_revisadas"] == 1
    vm("render", "--escena", "1", "--desenfoque", "1")
    ins["musica"] = {"tipo":"procedural", "animo":"calma", "bpm":76}
    guardar()
    vm("unificar")
    assert abs(sf.read(d/"audio/mezcla_final.wav")[0]).max() > 0
    assert len(pistas()) == 30
    vm("hoja", "--poses")
    assert (d/"revision/hojas/poses.jpg").is_file()
    subprocess.run([sys.executable, "-B", "scripts/vm.py", "version", "volver", str(d), "1"], check=True)
    assert len(pistas()) == 30 and jsonleer("estado.json")["versiones"][0]["n"] == 1
    print("OK: montaje, borradores, zonas, intervalos, caché, eventos, música y desenfoque manual")


PARTES = {"montaje": probar, "tramos": probar_tramos}

if __name__ == "__main__":
    if len(sys.argv) < 2:   # las partes no comparten nada: a la vez
        procesos = [subprocess.Popen([sys.executable, "-B", __file__, p]) for p in PARTES]
        sys.exit(max(p.wait() for p in procesos))
    Path("tmp").mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="vm_prueba_", dir=Path("tmp").resolve()) as carpeta:
        os.environ["VM_ALMACEN_MOTOR"] = str(Path(carpeta) / "almacen")
        os.environ["VIDEOMAKER_HOME"] = str(Path(carpeta) / "home")
        PARTES[sys.argv[1]](Path(carpeta))
