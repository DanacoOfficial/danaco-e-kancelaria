# -*- coding: utf-8 -*-
"""Walidator kontrastu barw wg WCAG 2.1. Zwraca kod 1, gdy istnieje niezgodnosc blokujaca.
   Przeznaczenie: pre-commit, CI, przeglad wydania."""
from __future__ import annotations
import json, sys, pathlib

def _lin(k: float) -> float:
    k /= 255
    return k / 12.92 if k <= 0.04045 else ((k + 0.055) / 1.055) ** 2.4

def luminancja(hex_barwy: str) -> float:
    h = hex_barwy.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * _lin(r) + 0.7152 * _lin(g) + 0.0722 * _lin(b)

def kontrast(a: str, b: str) -> float:
    la, lb = luminancja(a), luminancja(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)

# Barwy produkcyjne — zrodlo: globals.css witryny e-kancelaria.app
BARWY = {
    "zielen-50": "#F0F7F3", "zielen-100": "#D9EDDF", "zielen-200": "#B3DBBF", "zielen-300": "#7CC29A",
    "zielen-400": "#4FA87D", "zielen-500": "#3D8B66", "zielen-600": "#2D6B48", "zielen-700": "#1A4D2E",
    "zielen-800": "#133A22", "zielen-900": "#0C1F14",
    "zloto-200": "#EAD79B", "zloto-400": "#C49E4A", "zloto-500": "#AE8A38", "zloto-700": "#8C6F2D", "zloto-800": "#6E5724",
    "biel": "#FFFFFF", "krem": "#F3F1EB", "powierzchnia-2": "#F8F7F3",
    "obramowanie-subtelne": "#E8E5DD", "obramowanie-pola": "#D9D6CC", "obramowanie-mocne": "#B5B0A5",
    "tekst-2": "#4A5C52", "tekst-3": "#5F7168", "blad": "#C4392A",
    "ciemny-powierzchnia": "#14261B",
    "obramowanie-pola-proponowane": "#8F897C",
}

# rola: "tekst" prog 4,5 · "tekst-duzy" prog 3,0 · "element" prog 3,0 · "dekoracja" bez progu
PROGI = {"tekst": 4.5, "tekst-duzy": 3.0, "element": 3.0, "dekoracja": 0.0}

# (barwa, tlo, rola, waga, uwaga)
# waga: "blokujaca" — zatrzymuje scalenie; "ostrzezenie" — wpis do rejestru; "informacja" — pomiar odniesienia
PARY = [
    ("zielen-900", "krem", "tekst", "blokujaca", "tekst podstawowy na tle strony"),
    ("tekst-2", "krem", "tekst", "blokujaca", "tekst uzupełniający"),
    ("tekst-3", "krem", "tekst", "blokujaca", "etykiety i podpisy"),
    ("tekst-3", "biel", "tekst", "blokujaca", "etykiety na karcie"),
    ("zielen-600", "krem", "tekst", "blokujaca", "odnośnik na tle strony"),
    ("zielen-600", "biel", "tekst", "blokujaca", "odnośnik na karcie"),
    ("zielen-500", "biel", "element", "blokujaca", "stan hover powierzchni — nie barwa tekstu"),
    ("zloto-800", "krem", "tekst", "blokujaca", "nadtytuł sekcji po naprawie poz. 5"),
    ("zloto-700", "krem", "tekst-duzy", "ostrzezenie", "złoto ciemne jako tekst duży"),
    ("zloto-500", "krem", "element", "blokujaca", "złoto jako powierzchnia i obramowanie"),
    ("biel", "zloto-700", "tekst", "blokujaca", "etykieta przycisku głównego"),
    ("biel", "zloto-500", "element", "blokujaca", "złoto bazowe wyłącznie jako apla bez tekstu"),
    ("krem", "zielen-900", "tekst", "blokujaca", "tekst na sekcji otwierającej"),
    ("zloto-500", "zielen-900", "tekst", "blokujaca", "akcent na tle ciemnym"),
    ("zielen-400", "zielen-900", "tekst", "blokujaca", "logotyp na tle ciemnym"),
    ("blad", "biel", "tekst", "blokujaca", "komunikat błędu"),
    ("blad", "krem", "tekst", "blokujaca", "komunikat błędu na tle strony"),
    ("obramowanie-pola", "biel", "element", "blokujaca", "obramowanie pola formularza"),
    ("obramowanie-pola-proponowane", "biel", "element", "blokujaca", "propozycja naprawy: obramowanie pola na karcie"),
    ("obramowanie-pola-proponowane", "krem", "element", "blokujaca", "propozycja naprawy: obramowanie pola na tle strony"),
    ("obramowanie-subtelne", "biel", "dekoracja", "informacja", "podział dekoracyjny — nie wyróżnik pola"),
    # propozycja trybu ciemnego (tablica B · 05)
    ("krem", "ciemny-powierzchnia", "tekst", "ostrzezenie", "tryb ciemny — tekst na powierzchni"),
    ("zloto-400", "ciemny-powierzchnia", "tekst", "ostrzezenie", "tryb ciemny — akcent tekstowy"),
    ("zielen-400", "ciemny-powierzchnia", "element", "ostrzezenie", "tryb ciemny — element"),
]

def sprawdz():
    wynik = []
    for barwa, tlo, rola, waga, uwaga in PARY:
        k = kontrast(BARWY[barwa], BARWY[tlo])
        prog = PROGI[rola]
        spelnia = k >= prog
        wynik.append(dict(barwa=barwa, tlo=tlo, hex_barwy=BARWY[barwa], hex_tla=BARWY[tlo],
                          rola=rola, waga=waga, uwaga=uwaga, kontrast=round(k, 2),
                          prog=prog, spelnia=spelnia))
    return wynik

def raport(wynik, strumien=sys.stdout):
    blokujace = [w for w in wynik if not w["spelnia"] and w["waga"] == "blokujaca"]
    ostrzezenia = [w for w in wynik if not w["spelnia"] and w["waga"] == "ostrzezenie"]
    print(f'{"para":52}{"kontrast":>9}{"prog":>7}  ocena', file=strumien)
    print('-' * 84, file=strumien)
    for w in wynik:
        para = f'{w["barwa"]} na {w["tlo"]}'
        ocena = 'spełnia' if w["spelnia"] else ('BLOKUJE' if w["waga"] == "blokujaca" else 'ostrzeżenie')
        print(f'{para:52}{w["kontrast"]:9.2f}{w["prog"]:7.1f}  {ocena}', file=strumien)
    print('-' * 84, file=strumien)
    print(f'par: {len(wynik)} · blokujących: {len(blokujace)} · ostrzeżeń: {len(ostrzezenia)}', file=strumien)
    return 1 if blokujace else 0

if __name__ == "__main__":
    w = sprawdz()
    kod = raport(w)
    pathlib.Path("wynik-kontrastu.json").write_text(
        json.dumps(w, ensure_ascii=False, indent=2), encoding="utf-8")
    sys.exit(kod)
