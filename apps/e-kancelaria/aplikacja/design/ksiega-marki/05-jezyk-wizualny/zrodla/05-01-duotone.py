# -*- coding: utf-8 -*-
"""Obrobka fotografii marki: rozdzielenie dwubarwne zielen-zloto, ziarno, kontrola apli.
   Wejscie: dowolny obraz. Wyjscie: obraz w barwach marki + pomiar kontrastu tekstu."""
from __future__ import annotations
from PIL import Image, ImageEnhance, ImageOps
import numpy as np, json, pathlib, sys

CIEN  = (0x0C, 0x1F, 0x14)   # --zielen-900
SWIATLO = (0xEA, 0xD7, 0x9B) # --zloto-200
POLTON = (0x2D, 0x6B, 0x48)  # --zielen-600 — punkt posredni krzywej
TEKST_JASNY = (0xF3, 0xF1, 0xEB)

KONTRAST = 1.12      # +12 % wg karty obrobki
CIENIE   = 0.92      # -8 % ekspozycji cieni
ZIARNO   = 0.08      # 8 % w kanale luminancji
PROG_TEKSTU = 4.5    # WCAG 1.4.3

def _lin(k):
    k = k / 255.0
    return np.where(k <= 0.04045, k / 12.92, ((k + 0.055) / 1.055) ** 2.4)

def luminancja_rgb(rgb):
    r, g, b = _lin(np.array(rgb, dtype=float))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def kontrast(a, b):
    la, lb = luminancja_rgb(a), luminancja_rgb(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)

def krzywa_duotone(n=256):
    """Trzypunktowa krzywa cien -> polton -> swiatlo. Zwraca tablice LUT 256 x 3."""
    lut = np.zeros((n, 3), dtype=float)
    srodek = n // 2
    for i in range(n):
        if i <= srodek:
            t = i / srodek
            lut[i] = np.array(CIEN) * (1 - t) + np.array(POLTON) * t
        else:
            t = (i - srodek) / (n - 1 - srodek)
            lut[i] = np.array(POLTON) * (1 - t) + np.array(SWIATLO) * t
    return lut

def obrob(sciezka_wej, sciezka_wyj, ziarno=ZIARNO):
    im = Image.open(sciezka_wej).convert("L")
    im = ImageEnhance.Contrast(im).enhance(KONTRAST)
    a = np.asarray(im, dtype=float)
    a = np.clip(a * CIENIE + (255 - 255 * CIENIE) * (a / 255) ** 2, 0, 255)  # przyciemnienie cieni
    lut = krzywa_duotone()
    idx = a.astype(np.uint8)
    kolor = lut[idx]
    if ziarno > 0:
        szum = np.random.default_rng(7).normal(0, 255 * ziarno * 0.35, idx.shape)[..., None]
        kolor = np.clip(kolor + szum, 0, 255)
    wynik = Image.fromarray(kolor.astype(np.uint8), "RGB")
    wynik.save(sciezka_wyj)
    return wynik

def pomiar_apli(obraz):
    """Sprawdza, czy tekst jasny da sie polozyc bezposrednio na obrazie."""
    a = np.asarray(obraz, dtype=float).reshape(-1, 3)
    prob = a[:: max(1, len(a) // 20000)]
    kontrasty = [kontrast(TEKST_JASNY, p) for p in prob]
    return dict(najgorszy=round(float(min(kontrasty)), 2),
                sredni=round(float(np.mean(kontrasty)), 2),
                udzial_ponizej_progu=round(float(np.mean(np.array(kontrasty) < PROG_TEKSTU)), 3))

def cel_testowy(sciezka, w=960, h=540):
    """Cel testowy zamiast fotografii: klin szarosci, gradient i faktura.
       Pozwala ocenic krzywa bez zdjecia i bez licencji."""
    x = np.linspace(0, 1, w)[None, :]
    y = np.linspace(0, 1, h)[:, None]
    grad = (x * 0.75 + (1 - y) * 0.25)
    klin = np.repeat(np.linspace(0, 1, 11), w // 11 + 1)[:w][None, :]
    obraz = grad.copy()
    obraz[int(h * 0.72):, :] = klin
    faktura = np.random.default_rng(3).normal(0, .045, (h, w))
    obraz = np.clip(obraz + faktura, 0, 1)
    Image.fromarray((obraz * 255).astype(np.uint8), "L").save(sciezka)

if __name__ == "__main__":
    cel_testowy("cel-testowy.png")
    wynik = obrob("cel-testowy.png", "cel-po-obrobce.png")
    pomiar = pomiar_apli(wynik)
    print("Pomiar tekstu jasnego #F3F1EB bezposrednio na obrazie:")
    for k, v in pomiar.items():
        print(f"  {k}: {v}")
    print(f"\nWniosek: {'apla obowiazkowa' if pomiar['najgorszy'] < PROG_TEKSTU else 'tekst moze lezec bezposrednio'}"
          f" — najgorszy punkt {pomiar['najgorszy']} : 1 przy progu {PROG_TEKSTU} : 1")
    pathlib.Path("pomiar-apli.json").write_text(json.dumps(pomiar, ensure_ascii=False, indent=2), encoding="utf-8")
