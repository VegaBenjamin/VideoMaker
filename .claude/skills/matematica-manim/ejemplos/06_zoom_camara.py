"""Patrón: zoom con cámara móvil (EscenaVMCamara) sobre un detalle y vuelta al plano general.

El zoom guía la mirada a una sola cosa. La cámara se mueve con self.camera.frame.animate; al volver, se
restaura el encuadre original. Cuidado: el texto dentro del cuadro escala con la cámara.
"""
from manim import *
from vm_manim import EscenaVMCamara


class Ejemplo(EscenaVMCamara):
    def construct(self):
        z = self.zona
        ejes = Axes(x_range=[-3, 3, 1], y_range=[-1, 3, 1], x_length=z.ancho_libre, y_length=3.2,
                    axis_config={"color": self.paleta.tenue}, tips=False).move_to(z.centro_libre)
        curva = ejes.plot(lambda x: x ** 2 / 3, x_range=[-3, 3], color=self.paleta.a, stroke_width=6)
        punto = Dot(ejes.c2p(1.5, 0.75), color=self.paleta.b, radius=0.09)
        tangente = ejes.plot(lambda x: x - 0.75, x_range=[0.3, 2.7], color=self.paleta.c, stroke_width=5)
        self.play(Create(ejes), Create(curva), run_time=1.4)
        self.play(FadeIn(punto, scale=2), Create(tangente), run_time=0.9)
        self.camera.frame.save_state()
        self.play(self.camera.frame.animate.scale(0.3).move_to(punto), run_time=1.8)
        self.wait(0.8)
        self.play(Restore(self.camera.frame), run_time=1.5)
        self.cerrar()
