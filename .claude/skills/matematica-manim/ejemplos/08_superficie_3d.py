"""Patrón: superficie 3D con cámara que gira (EscenaVM3D).

Los textos de una escena 3D se fijan a la pantalla con add_fixed_in_frame_mobjects para que no giren con la
cámara. Lienzo vertical: la superficie se hace estrecha (≈ 3 unidades) y la cámara se ve desde arriba.
"""
from manim import *
from vm_manim import EscenaVM3D


class Ejemplo(EscenaVM3D):
    def construct(self):
        z = self.zona
        self.set_camera_orientation(phi=65 * DEGREES, theta=-45 * DEGREES, zoom=0.9)
        ejes = ThreeDAxes(x_range=[-2, 2, 1], y_range=[-2, 2, 1], z_range=[-1, 2, 1], x_length=3.2, y_length=3.2,
                          z_length=2.4, axis_config={"color": self.paleta.tenue})
        sup = Surface(lambda u, v: ejes.c2p(u, v, 0.35 * (u * u - v * v) + 0.5),
                      u_range=[-1.5, 1.5], v_range=[-1.5, 1.5], resolution=(18, 18),
                      fill_opacity=0.8, checkerboard_colors=[self.paleta.a, self.paleta.b])
        titulo = MathTex("z = x^2 - y^2", font_size=84, color=self.paleta.texto)
        self.ajustar(titulo)
        titulo.move_to([z.centro_libre[0], z.libre_arriba - 0.5, 0])
        self.add_fixed_in_frame_mobjects(titulo)
        self.play(Write(titulo), Create(ejes), run_time=1.2)
        self.play(Create(sup), run_time=2.0)
        self.begin_ambient_camera_rotation(rate=0.35)
        self.wait(2.5)
        self.stop_ambient_camera_rotation()
        self.cerrar()
