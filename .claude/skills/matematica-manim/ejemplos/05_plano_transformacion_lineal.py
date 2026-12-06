"""Patrón: plano con una transformación lineal (la rejilla se deforma, los vectores base viajan con ella).

NumberPlane + ApplyMatrix mueve todo el plano; i-hat y j-hat se transforman a la vez para que se vea
dónde cae cada base. La matriz se muestra primero, el efecto después.
"""
from manim import *
from vm_manim import EscenaVM


class Ejemplo(EscenaVM):
    def construct(self):
        z = self.zona
        plano = NumberPlane(x_range=[-3, 3, 1], y_range=[-5, 5, 1], x_length=4.4, y_length=7.2,
                            background_line_style={"stroke_color": self.paleta.a, "stroke_opacity": 0.5, "stroke_width": 2},
                            axis_config={"stroke_color": self.paleta.tenue}).move_to(z.centro_libre)
        i_hat = Arrow(plano.c2p(0, 0), plano.c2p(1, 0), buff=0, color=self.paleta.c, stroke_width=8)
        j_hat = Arrow(plano.c2p(0, 0), plano.c2p(0, 1), buff=0, color=self.paleta.d, stroke_width=8)
        matriz = Matrix([["1", "1"], ["0", "1"]], h_buff=1.0, v_buff=0.8).scale(1.1)
        matriz.set_color(self.paleta.texto)
        matriz.move_to([z.centro_libre[0], z.libre_arriba - 0.7, 0])
        fondo = BackgroundRectangle(matriz, color=self.paleta.fondo, fill_opacity=0.85, buff=0.15)

        self.play(Create(plano, lag_ratio=0.02), run_time=1.5)
        self.play(GrowArrow(i_hat), GrowArrow(j_hat), run_time=0.8)
        self.play(FadeIn(fondo), Write(matriz), run_time=0.9)
        self.wait(0.4)
        self.play(ApplyMatrix([[1, 1], [0, 1]], VGroup(plano, i_hat, j_hat)), run_time=2.2)   # corte horizontal
        self.cerrar()
