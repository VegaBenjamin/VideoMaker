"""Pruebas locales sin modelos, credenciales ni acceso a videos existentes."""
import io
import json
import os
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from comandos import chequeos, costos, ficha, musica, produccion, render, sfx_ia, unificar, validar, voz, zonas
from vmlib import cache_render, escribir_json, guion, leer_json


class Pruebas(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.d = Path(tmp.name)
        self.args = [str(self.d)]
        for nombre in ("escenas", "audio", "revision"):
            (self.d / nombre).mkdir()
        self.escenas = [{"id": f"escena_{n:02}", "proposito": "gancho", "narracion": "",
                         "duracion_min_s": 1, "visual": {"tipo": "texto", "descripcion": str(n)}}
                        for n in range(1, 5)]
        self.ins = dict(version=1, titulo="Test", publico="test", plataformas=["reels"], voz={},
                        direccion={"ancla":"escena_01", "enlaces":{"escena_01":"entra","escena_03":"sale"}},
                        estilo={"nombre":"motion"}, escenas=self.escenas)
        escribir_json(self.d / "instrucciones.json", self.ins)
        self.enterContext(redirect_stdout(io.StringIO()))
        self.enterContext(redirect_stderr(io.StringIO()))

    def test_orden_y_errores(self):
        for error in ("voz", "render", "chequeos", None):
            pasos = []
            def correr(args, log=None):
                pasos.append(args[0])
                return int(error == args[0]), ""
            with patch.object(produccion, "_vm", correr):
                rc = produccion.main(self.args + ["--sin-marcas"])
            self.assertEqual(rc, int(error is not None))
            self.assertEqual(pasos[0], "voz")
            if error == "voz":
                self.assertEqual(pasos, ["voz", "costos"])
            elif error == "render":
                self.assertNotIn("unificar", pasos)
            else:
                self.assertEqual(pasos[3:], ["unificar", "zonas", "chequeos", "costos"])

    def test_voz_efectiva(self):
        args = SimpleNamespace(proveedor=None, voz=None)
        firmas = []
        for nombre in ("uno", "dos"):
            with patch.dict(os.environ, ELEVENLABS_VOICE_ID=nombre, VM_IDIOMA="es"):
                prov, opciones = voz.resolver_opciones({"voz":{"proveedor":"elevenlabs"}}, args)
                firmas.append(voz._clave(prov, opciones, "hola"))
        self.assertNotEqual(*firmas)

    def test_sonidos(self):
        fx = dict(nombre="clic", en="evento:clic", prompt="click", duracion=1)
        self.assertNotEqual(sfx_ia.firma(fx), sfx_ia.firma(dict(fx, prompt="clack")))
        self.assertEqual(sfx_ia.firma(fx), sfx_ia.firma(dict(fx, volumen_db=-5)))
        esc = {"id":"escena_01","duracion":1,"sfx":[fx]}
        with self.assertRaises(SystemExit):
            list(unificar.efectos_con_eventos(self.d, esc, esc))
        escribir_json(self.d / "escenas/escena_01.eventos.json", {"clic":[0, .8]})
        self.assertEqual([f["en"] for f in unificar.efectos_con_eventos(self.d, esc, esc)], [0,.8])

    def test_paralelismo(self):
        with patch.object(render.shutil, "which", return_value="nvidia-smi"), \
             patch.object(render.subprocess, "check_output", return_value=b"850") as gpu:
            self.assertGreaterEqual(render.procesos_disponibles(4, False), 1)
            gpu.assert_not_called()
            self.assertEqual(render.procesos_disponibles(4, True), 1)

    def test_montaje_manual(self):
        html = self.d / "escenas/escena_01.html"
        html.write_text("a")
        html.with_suffix(".mp4").touch()
        entrada = dict(id=html.stem, texto="Hola")
        tiempos = dict(escenas=[entrada], fps=30)
        escribir_json(self.d / "tiempos.json", tiempos)
        with self.assertRaises(SystemExit):
            cache_render.comprobar_narracion(self.ins, tiempos)
        opciones = {"desenfoque": 7, "modo": "capturas"}
        params = cache_render.parametros_render(self.d, **opciones)
        clave = cache_render.clave(html, entrada, 30, params)
        cache_render.guardar(self.d, {html.stem: clave, "_ajustes": {html.stem: opciones}})
        self.assertFalse(cache_render.vencidas(self.d, montaje=True))
        html.write_text("nuevo")
        self.assertEqual(cache_render.vencidas(self.d, montaje=True), [html.stem])

    def test_musica_anterior(self):
        import soundfile as sf
        wav = self.d / "audio/musica.wav"
        sf.write(wav, [0.0] * 48000, 48000)
        escribir_json(self.d / "tiempos.json", dict(duracion_total=1))
        self.ins["musica"] = dict(tipo="procedural", bpm=76)
        escribir_json(self.d / "instrucciones.json", self.ins)
        with patch.object(musica, "generar") as generar:
            musica.asegurar(self.d)
            generar.assert_not_called()
            self.ins["musica"]["bpm"] = 110
            escribir_json(self.d / "instrucciones.json", self.ins)
            musica.asegurar(self.d)
            generar.assert_called_once_with(self.d)

    def test_musica(self):
        firma = lambda **cfg: musica.firma(self.d, self.ins, cfg, 7)
        self.assertEqual(firma(volumen_db=-18), firma(volumen_db=-24))
        self.assertNotEqual(firma(bpm=70), firma(bpm=80))

    def test_zonas(self):
        self.assertNotIn("invade_subtitulos", zonas.clasificar(dict(x=100,y=-40,w=20,h=55),None))
        html = self.d / "escenas/escena_01.html"
        html.write_text("a")
        archivo = self.d / "revision/zonas_dom.json"
        escribir_json(archivo, dict(firmas=cache_render.firmas_zonas(self.d), centrado={},solapes=[],
            hallazgos=[dict(escena="escena_01",texto="hola",fuera_de=["izquierda"],t=0)]))
        for antiguo in (False, True):
            if antiguo:
                html.write_text("b")
            r = chequeos.Registro(None)
            chequeos.chequear_zonas(self.d, r)
            self.assertEqual(r.items[0]["estado"], "aviso")
            self.assertEqual(r.items[0]["chequeo"], "zonas" if antiguo else "zonas_fuera_de_zona")

    def test_pulsos_y_borradores(self):
        html = self.d / "escenas/escena_01.html"
        html.write_text('<script src="../pulsos.js"></script>')
        pulsos = self.d / "pulsos.js"
        pulsos.write_text("a")
        clave = lambda t: cache_render.clave(html, {"inicio":t}, 30, {})
        anterior = clave(0)
        self.assertNotEqual(anterior, clave(1))
        fecha = pulsos.stat().st_mtime_ns
        pulsos.write_text("b")
        os.utime(pulsos, ns=(fecha, fecha))
        self.assertNotEqual(anterior, clave(0))
        cache_render.guardar(self.d, {"a":1})
        cache_render.guardar(self.d, {"a":2}, True)
        self.assertEqual(cache_render.leer(self.d), {"a":1})

    def test_ficha(self):
        with redirect_stdout(io.StringIO()) as salida:
            ficha.main(self.args+["2-3","--json"])
        bloque = json.loads(salida.getvalue())
        self.assertEqual(bloque["direccion"]["ancla"],"escena_01")
        self.assertEqual(len(bloque["escenas"]),2)
        self.assertEqual(bloque["vecinas"], {"escena_01":"1","escena_04":"4"})
        self.assertEqual(bloque["enlaces"],self.ins["direccion"]["enlaces"])

    def test_guion_mudo(self):
        (self.d/"guion.md").write_text("## Texto\nPantalla: Hola\n",encoding="utf-8")
        guion.fijar(self.d)
        self.escenas[0]["texto_pantalla"]=["Hola"]
        self.assertFalse(validar.validar_datos(self.ins, self.d)[0])
        self.escenas[0]["texto_pantalla"]=["Otro"]
        self.assertTrue(validar.validar_datos(self.ins, self.d)[0])

    def test_marcas_y_costos(self):
        for args in (["audio","inicio"],["audio","fin","--animar"],["unificacion","inicio"],["unificacion","fin"]):
            costos.main(["marcar", *self.args, *args])
        etapas = leer_json(self.d/"estado.json")["etapas"]
        self.assertEqual(etapas[1]["etapa"], "animacion")
        self.assertEqual(etapas[1]["fin"], etapas[2]["inicio"])
        self.assertTrue(all(e["fin"] for e in etapas))
        trans = self.d / "datos"
        trans.mkdir()
        msg = dict(type="assistant", timestamp=etapas[0]["inicio"], message=dict(id="1",model="opus",
            usage=dict(output_tokens=1000),content=[{"name":"Write","input":{"file_path":
            f"videos/{self.d.name}/escenas/escena_02.html"}}]))
        propio = json.dumps(msg)
        msg["message"]["id"] = "2"
        otro = json.dumps(msg).replace(self.d.name, "otro_video")
        (trans / "prueba.jsonl").write_text("\n".join([propio, propio, otro]))
        costos.main(["calcular", *self.args, "--transcripciones",str(trans)])
        c = leer_json(self.d/"costos.json")
        self.assertEqual(c["mensajes_contados"],1)
        self.assertEqual(c["desglose"][0]["escena"],"escena_02")
        self.assertGreater(c["total_usd"],0)
