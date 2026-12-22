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
from comandos import chequeos, costos, ficha, hoja, limpiar, musica, produccion, render, sfx_ia, unificar, validar, voz, zonas
import vmlib
from vmlib import RAIZ, cache_render, con_formato, escribir_json, fusionar, guion, leer_json, motor_fijo, versiones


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
        # Sin preferencias de este equipo ni almacén real.
        self.enterContext(patch.dict(os.environ, VM_ALMACEN_MOTOR=str(self.d / "almacen"), VM_SIN_CONFIG_LOCAL="1"))
        self.enterContext(patch.dict(vmlib._config_cache, clear=True))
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

    def test_efectos_no_detienen(self):
        for codigo, sigue in ((1, True), (2, False)):
            pasos = []
            def correr(args, log=None):
                pasos.append(args[0])
                return (codigo if args[0] == "sfx-ia" else 0), ""
            with patch.object(produccion, "_vm", correr):
                rc = produccion.main(self.args + ["--sin-marcas"])
            self.assertEqual((rc == 0, "unificar" in pasos), (sigue, sigue))
        self.assertEqual(leer_json(self.d / "registro/progreso.json")["en_curso"], {})

    def test_efecto_reintenta(self):
        self.escenas[0]["sfx"] = [dict(nombre=n, en="inicio", prompt=n, duracion=1) for n in ("falla", "clic")]
        escribir_json(self.d / "instrucciones.json", self.ins)
        intentos = []
        def generar(gen, prompt, dur, destino, semilla):
            intentos.append(prompt)
            if prompt == "falla" or intentos.count("clic") == 1 and prompt == "clic":
                raise sfx_ia.ErrorSfxIA("murió")
            return dict(dur=1, rms_db=-20, dinamica_db=20, semilla=1, dudoso=False)
        with patch.object(sfx_ia.Generador, "generar", generar), patch.object(sfx_ia.Generador, "verificar"):
            self.assertEqual(sfx_ia.main(self.args), 0)
        self.assertEqual(intentos, ["falla", "falla", "clic", "clic"])
        self.assertEqual(list(leer_json(self.d / "audio/sfx/.firmas.json")), ["clic"])
        self.escenas[1]["sfx"] = [dict(nombre="clic", en="inicio", prompt="otro", duracion=1)]
        escribir_json(self.d / "instrucciones.json", self.ins)
        self.assertEqual(sfx_ia.main(self.args), 2)

    def test_formatos(self):
        self.assertEqual(fusionar({"a": {"b": 1, "c": 2}}, {"a": {"b": 3}}), {"a": {"b": 3, "c": 2}})
        self.assertEqual(con_formato({"tipo_video": "explicacion"})["voz"]["velocidad"], "+0%")
        self.assertEqual(con_formato({"tipo_video": "explicacion", "voz": {"velocidad": "+9%"}})["voz"]["velocidad"], "+9%")
        self.assertEqual(con_formato({"titulo": "x"}), {"titulo": "x"})

    def test_plan_despues_de_la_voz(self):
        del self.escenas[1]["visual"]
        self.assertFalse(validar.validar_datos(self.ins, self.d, solo_voz=True)[0])
        self.assertTrue(any("visual" in e for e in validar.validar_datos(self.ins, self.d)[0]))
        self.escenas[1]["visual"] = {"tipo": "texto", "descripcion": "algo"}
        self.ins["tipo_video"] = "explicacion"
        errores, avisos = validar.validar_datos(self.ins, self.d)
        self.assertFalse(errores)
        self.assertTrue(any("se_entiende" in a for a in avisos))

    def test_cuota_de_voz(self):
        datos = {"escenas": [{"id": "escena_01", "narracion": "hola"}, {"id": "escena_02", "narracion": ""}]}
        with patch.object(voz, "CACHE_VOZ", self.d / "voz"):
            self.assertEqual(voz.caracteres_por_sintetizar(datos, "edge-tts", {}), 4)
            (self.d / "voz").mkdir()
            clave = voz._clave("edge-tts", voz.opciones_personaje(datos, {}, None), "hola")
            for ext in ("wav", "json"):
                (self.d / "voz" / f"{clave}.{ext}").touch()
            self.assertEqual(voz.caracteres_por_sintetizar(datos, "edge-tts", {}), 0)

    def _video_en_proyecto(self):
        """Escena que carga un archivo compartido de un proyecto simulado."""
        raiz = self.d / "proyecto"
        video = raiz / "videos/uno"
        (video / "escenas").mkdir(parents=True)
        (raiz / "motor").mkdir()
        motor = raiz / "motor/base.js"
        motor.write_text("uno")
        html = video / "escenas/escena_01.html"
        html.write_text('<script src="../../../motor/base.js"></script>')
        escribir_json(video / "instrucciones.json", self.ins)
        escribir_json(video / "tiempos.json", dict(fps=30, escenas=[dict(id="escena_01", cuadros=30)]))
        self.enterContext(patch.object(motor_fijo, "RAIZ", raiz.resolve()))
        return video.resolve(), motor.resolve(), html.resolve()

    def test_motor_fijo(self):
        video, motor, html = self._video_en_proyecto()
        clave = lambda: cache_render.clave(html, {}, 30, {})
        motor_fijo.fijar(video, [motor])
        antes = clave()
        motor.write_text("dos!")
        self.assertEqual(clave(), antes)
        self.assertEqual(motor_fijo.bytes_de(video, motor), b"uno")
        self.assertEqual(list(motor_fijo.cambiados(video)), ["motor/base.js"])
        self.assertEqual(motor_fijo.actualizar(video, "otra"), [])
        self.assertEqual(motor_fijo.actualizar(video), ["motor/base.js"])
        self.assertNotEqual(clave(), antes)
        self.assertEqual(motor_fijo.bytes_de(video, motor), b"dos!")

    def test_adoptar_videos_anteriores(self):
        video, motor, html = self._video_en_proyecto()
        mp4 = html.with_suffix(".mp4")
        mp4.touch()
        cache_render.guardar(video, {"escena_01": "clave con el motor viejo"})
        ahora = mp4.stat().st_mtime
        os.utime(html, (ahora + 60, ahora + 60))   # editada después del render: no se conserva
        self.assertEqual(cache_render.adoptar(video), [])
        self.assertEqual(cache_render.vencidas(video), ["escena_01"])
        (video / motor_fijo.ARCHIVO).unlink()
        os.utime(html, (ahora - 60, ahora - 60))
        self.assertEqual(cache_render.adoptar(video), ["escena_01"])
        self.assertEqual(cache_render.vencidas(video), [])

    def test_versiones(self):
        html, final = self.d / "escenas/escena_01.html", self.d / "video_final.mp4"
        html.write_text("uno")
        final.write_bytes(b"1")
        self.assertEqual([versiones.guardar(self.d)[0]["n"], versiones.guardar(self.d)[1]], [1, False])
        html.write_text("dos")
        final.write_bytes(b"2")
        nueva = self.d / "escenas/escena_09.html"
        nueva.write_text("nueva")
        _, resguardo = versiones.volver(self.d, 1)
        self.assertEqual((html.read_text(), final.read_bytes(), nueva.exists()), ("uno", b"1", False))
        versiones.volver(self.d, resguardo["n"])
        self.assertEqual((html.read_text(), final.read_bytes(), nueva.read_text()), ("dos", b"2", "nueva"))
        with self.assertRaises(SystemExit):
            versiones.volver(self.d, 99)

    def test_limpiar_solo_muestra(self):
        for texto in ("a", "b", "c"):
            (self.d / "guion.md").write_text(texto)
            versiones.guardar(self.d)
        with patch.object(limpiar, "VIDEOS_DIR", self.d / "nada"):
            limpiar.main(self.args + ["--conservar", "1"])
            self.assertEqual(len(versiones.listar(self.d)), 3)
            limpiar.main(self.args + ["--conservar", "1", "--aplicar"])
        self.assertEqual([v["n"] for v in versiones.listar(self.d)], [3])
        (self.d / "guion.md").write_text("d")
        versiones.volver(self.d, 3)
        self.assertEqual((self.d / "guion.md").read_text(), "c")

    def test_tramos(self):
        self.assertEqual(render.tramos(100, 0), [(0, 100)])
        self.assertEqual(render.tramos(200, 150), [(0, 200)])
        for cuadros, largo, paso in ((451, 150, 1), (451, 150, 2), (7, 2, 2)):
            t = render.tramos(cuadros, largo, paso)
            self.assertEqual([i for a, b in t for i in range(a, b)], list(range(cuadros)))
            self.assertTrue(all(a % paso == 0 for a, _ in t))

    def test_imagen(self):
        import numpy as np
        escenas = [dict(id=f"e{i}", inicio=i * 2, fin=i * 2 + 2) for i in range(4)]
        c = np.zeros((40, 96, 54, 3), np.uint8)
        c[:] = (90, 50, 15)
        self.assertEqual(chequeos.medir_imagen(c, escenas, 5), ([], []))
        c[3:7, 20:60] = 255
        c[10:20] = (15, 50, 90)
        quemados, saltos = chequeos.medir_imagen(c, escenas, 5)
        self.assertEqual([q["escena"] for q in quemados], ["e0"])
        self.assertEqual(saltos, ["e1", "e2"])

    def test_costo_incompleto(self):
        trans = self.d / "datos"
        trans.mkdir()
        costos.main(["marcar", *self.args, "guion", "inicio"])
        t = leer_json(self.d / "estado.json")["etapas"][0]["inicio"]
        (trans / "a.jsonl").write_text(json.dumps(dict(type="assistant", timestamp=t, cwd=str(self.d), message=dict(
            id="1", model="claude-nuevo-9", usage=dict(output_tokens=10), content=[{"name": "Read", "input": {
                "file_path": f"videos/{self.d.name}/guion.md"}}]))))
        costos.main(["calcular", *self.args, "--transcripciones", str(trans)])
        self.assertTrue(leer_json(self.d / "costos.json")["incompleto"])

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
