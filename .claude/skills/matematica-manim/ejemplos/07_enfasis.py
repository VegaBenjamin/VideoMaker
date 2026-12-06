"""Patrón: énfasis. Indicate (pulso), Circumscribe (marco que se dibuja) y FocusOn/Flash.

Un solo énfasis por idea, y con color con significado. Después del énfasis, una pausa: quien mira necesita
medio segundo para leerlo.
"""
from manim import *
from vm_manim import EscenaVM


class Ejemplo(EscenaVM):
    def construct(self):
        z = self.zona
        # La expresión es larga: se parte en dos líneas (cada una cabe en la zona libre, con letra grande).
        izq = MathTex("(", "a", "+", "b", ")^2", "=", font_size=130)
        der = MathTex("a^2", "+", "2ab", "+", "b^2", font_size=130)
        formula = VGroup(izq, der).arrange(DOWN, buff=0.5)
        for m in (izq, der):
            m.set_color_by_tex("a", self.paleta.a).set_color_by_tex("b", self.paleta.b)
        self.ajustar(formula).move_to(z.centro_libre)
        self.play(Write(izq), run_time=1.2)
        self.play(Write(der), run_time=1.2)
        self.wait(0.5)
        self.play(Indicate(izq[1], color=self.paleta.a), Indicate(izq[3], color=self.paleta.b), run_time=1.0)
        self.wait(0.4)
        self.play(Circumscribe(der[2], color=self.paleta.c, buff=0.12), run_time=1.3)
        self.wait(0.4)
        self.play(Flash(der[2], color=self.paleta.c, flash_radius=0.5), run_time=0.8)
        self.cerrar()
