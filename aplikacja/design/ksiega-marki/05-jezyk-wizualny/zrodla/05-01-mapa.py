# -*- coding: utf-8 -*-
"""Mapa obszarow, w ktorych tekst jasny nie osiaga progu 4,5 : 1."""
from PIL import Image
import numpy as np
from duotone import kontrast, TEKST_JASNY, PROG_TEKSTU

im = Image.open("cel-po-obrobce.png").convert("RGB")
a = np.asarray(im, dtype=float)
h, w, _ = a.shape

# kontrast liczony wektorowo
def lin(k):
    k = k / 255.0
    return np.where(k <= 0.04045, k / 12.92, ((k + 0.055) / 1.055) ** 2.4)
L = 0.2126 * lin(a[..., 0]) + 0.7152 * lin(a[..., 1]) + 0.0722 * lin(a[..., 2])
Lt = 0.2126 * lin(np.array([TEKST_JASNY[0]])) + 0.7152 * lin(np.array([TEKST_JASNY[1]])) + 0.0722 * lin(np.array([TEKST_JASNY[2]]))
hi = np.maximum(L, Lt); lo = np.minimum(L, Lt)
K = (hi + 0.05) / (lo + 0.05)

maska = K < PROG_TEKSTU
udzial = float(maska.mean())
wynik = a.copy()
wynik[maska] = wynik[maska] * 0.45 + np.array([196, 57, 42]) * 0.55   # obszary niezgodne na czerwono
Image.fromarray(wynik.astype(np.uint8), "RGB").save("mapa-kontrastu.png")
print(f"udzial obszaru ponizej progu: {udzial*100:.1f} %")

# pasek krzywej duotone
from duotone import krzywa_duotone
lut = krzywa_duotone()
pasek = np.zeros((60, 256, 3), dtype=np.uint8)
for i in range(256):
    pasek[:, i] = lut[i]
Image.fromarray(pasek, "RGB").resize((768, 60), Image.NEAREST).save("krzywa-duotone.png")
print("krzywa-duotone.png zapisana")
