"""Patrón: ejes con una gráfica, rectángulos de Riemann que se afinan y el área final.

Mostrar antes de nombrar: se ve cómo los rectángulos se ajustan a la curva; la integral se nombra después.
"""
from manim import *
from vm_manim import EscenaVM


class Ejemplo(EscenaVM):
    def construct(self):
        z = self.zona
        ejes = Axes(x_range=[0, 3.2, 1], y_range=[0, 5, 1], x_length=z.ancho_libre * 0.92, y_length=3.3,
                    axis_config={"color": self.paleta.tenue, "include_numbers": True, "font_size": 36},
                    tips=False)
        ejes.move_to([z.centro_libre[0] + 0.1, z.libre_abajo + 2.5, 0])
        curva = ejes.plot(lambda x: 0.5 * x ** 2 + 0.5, x_range=[0, 3], color=self.paleta.a, stroke_width=6)
        self.play(Create(ejes), run_time=1.0)
        self.play(Create(curva), run_time=1.2)

        rect = ejes.get_riemann_rectangles(curva, x_range=[0, 3], dx=0.75, color=(self.paleta.b, self.paleta.c),
                                           fill_opacity=0.65, stroke_width=1.5)
        self.play(Create(rect), run_time=1.2)
        for dx in (0.3, 0.1):
            nuevos = ejes.get_riemann_rectangles(curva, x_range=[0, 3], dx=dx, color=(self.paleta.b, self.paleta.c),
                                                 fill_opacity=0.65, stroke_width=1.0 if dx > 0.1 else 0.3)
            self.play(Transform(rect, nuevos), run_time=1.1)
            self.wait(0.3)
        area = ejes.get_area(curva, x_range=[0, 3], color=self.paleta.b, opacity=0.6)
        self.play(FadeOut(rect), FadeIn(area), run_time=0.8)
        formula = MathTex(r"\int_0^3 \left(\tfrac{x^2}{2}+\tfrac12\right)dx", font_size=84, color=self.paleta.texto)
        self.ajustar(formula).move_to([z.centro_libre[0], z.libre_arriba - 0.6, 0])
        self.play(Write(formula), run_time=1.3)
        self.cerrar()
