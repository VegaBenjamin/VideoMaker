"""Patrón: ValueTracker + always_redraw (una cantidad que cambia y arrastra todo lo que depende de ella).

Causa antes que efecto: se mueve el control (el punto en la recta) y el resultado se redibuja solo.
Los números muestran el valor con DecimalNumber y un updater.
"""
from manim import *
from vm_manim import EscenaVM


class Ejemplo(EscenaVM):
    def construct(self):
        z = self.zona
        recta = NumberLine(x_range=[0, 4, 1], length=z.ancho_libre * 0.9, color=self.paleta.tenue,
                           include_numbers=True, font_size=40)
        recta.move_to([z.centro_libre[0], z.libre_arriba - 0.8, 0])
        t = ValueTracker(0.5)
        punto = always_redraw(lambda: Dot(recta.n2p(t.get_value()), color=self.paleta.a, radius=0.12))
        # un cuadrado cuyo lado es el valor: su área (x^2) se calcula sola
        cuadrado = always_redraw(lambda: Square(side_length=t.get_value() * 0.45, color=self.paleta.b,
                                                fill_opacity=0.4)
                                 .move_to([z.centro_libre[0], z.centro_libre[1] - 0.2, 0]))
        # Un MathTex dentro de always_redraw invoca LaTeX en cada cuadro (muy lento): para números que cambian,
        # DecimalNumber con un updater.
        etiqueta = MathTex("x^2 =", font_size=70, color=self.paleta.b)
        numero = DecimalNumber(t.get_value() ** 2, num_decimal_places=2, font_size=70, color=self.paleta.b)
        numero.add_updater(lambda m: m.set_value(t.get_value() ** 2).next_to(etiqueta, RIGHT, buff=0.2))
        etiqueta.move_to([z.centro_libre[0] - 0.9, z.libre_abajo + 0.5, 0])   # fija: solo el número cambia de ancho
        numero.next_to(etiqueta, RIGHT, buff=0.2)
        valor = VGroup(etiqueta, numero)

        self.add(recta, punto, cuadrado, valor)
        self.wait(0.5)
        self.play(t.animate.set_value(3.5), run_time=3.0, rate_func=smooth)
        self.play(t.animate.set_value(1.5), run_time=1.8, rate_func=smooth)
        self.cerrar()
