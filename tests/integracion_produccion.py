"""Ejecutar desde la raíz con Python del proyecto, Chrome y FFmpeg. No usa servicios externos."""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import av
import soundfile as sf


def probar(d):
    for p in ["escenas", "capas", "audio", "revision"]:
        (d/p).mkdir()
    def vm(*args):
        subprocess.run([sys.executable, "-B", "scripts/vm.py", args[0], str(d), *args[1:]],
                       env={**os.environ, "VIDEOMAKER_HOME": str(d / "home")}, check=True)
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
    print("OK: montaje, borradores, zonas, intervalos, caché, eventos, música y desenfoque manual")


if __name__ == "__main__":
    Path("tmp").mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="vm_prueba_", dir=Path("tmp").resolve()) as carpeta:
        probar(Path(carpeta))
