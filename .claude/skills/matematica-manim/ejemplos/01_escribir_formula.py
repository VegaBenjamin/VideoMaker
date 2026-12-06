"""Patrón: escribir una fórmula, resaltar un término y cerrar con la voz.

Una idea por plano: la fórmula sola, grande, centrada en la zona libre. Mostrar antes de nombrar: la fórmula
se escribe y recién entonces la voz dice cómo se llama (self.esperar_hasta(self.cue("..."))).
"""
from manim import *
from vm_manim import EscenaVM


class Ejemplo(EscenaVM):
    def construct(self):
        formula = MathTex(r"E", "=", r"m", r"c^2", font_size=160)
        formula[0].set_color(self.paleta.a)       # un color = una magnitud, en todo el video
        formula[2].set_color(self.paleta.b)
        formula[3].set_color(self.paleta.c)
        self.ajustar(formula).move_to(self.zona.centro_libre)

        self.play(Write(formula), run_time=1.6)
        self.wait(0.5)
        self.play(Indicate(formula[3], color=self.paleta.c, scale_factor=1.25), run_time=0.9)
        self.cerrar()
