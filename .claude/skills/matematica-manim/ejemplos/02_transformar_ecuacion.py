"""Patrón: transformar una ecuación paso a paso con TransformMatchingTex, términos con color fijo.

Transformar en vez de reemplazar: lo que se conserva viaja a su nuevo lugar; solo lo nuevo aparece.
Se parte el TeX en trozos con comas para que cada término sea un objeto que se pueda emparejar.
"""
from manim import *
from vm_manim import EscenaVM


class Ejemplo(EscenaVM):
    def construct(self):
        colores = {"x": self.paleta.a, "5": self.paleta.b, "3": self.paleta.c}

        def ecuacion(*partes):
            eq = MathTex(*partes, font_size=130)
            for k, v in colores.items():
                eq.set_color_by_tex(k, v)
            return self.ajustar(eq).move_to(self.zona.centro_libre)

        e1 = ecuacion("2", "x", "+", "5", "=", "11")
        e2 = ecuacion("2", "x", "=", "11", "-", "5")
        e3 = ecuacion("2", "x", "=", "6")
        e4 = ecuacion("x", "=", "3")

        self.play(Write(e1), run_time=1.3)
        self.wait(0.6)
        self.play(TransformMatchingTex(e1, e2, path_arc=PI / 3), run_time=1.4)
        self.wait(0.6)
        self.play(TransformMatchingTex(e2, e3), run_time=1.0)
        self.wait(0.6)
        self.play(TransformMatchingTex(e3, e4), run_time=1.0)
        self.play(Circumscribe(e4, color=self.paleta.b), run_time=1.0)
        self.cerrar()
