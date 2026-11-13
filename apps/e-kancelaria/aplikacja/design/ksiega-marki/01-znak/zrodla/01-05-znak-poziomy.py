# -*- coding: utf-8 -*-
"""Znak poziomy: sygnet bez kafla plus sygnatura słowna.

Odstęp między sygnetem a sygnaturą nie jest dobrany na oko — wynosi dwa razy
margines wewnętrzny znaku (2 × 10,10 = 20,20 jednostki). Ta sama liczba, z której
wynika pole ochronne w tablicy „Konstrukcja znaku i wielkości minimalne”, wyznacza więc także złożenie poziome.

Barwy sygnatury dobrane pomiarem, osobno dla podłoży jasnych i ciemnych.
Wersja produkcyjna używa jednego pliku na obu — z zielenią 400 dającą 2,57 : 1
na kremie i złotem 500 dającym 2,86 : 1.
"""
import json, pathlib

K = pathlib.Path(__file__).parent
S = json.loads((K / "sygnatura.json").read_text(encoding="utf-8"))
import sys
sys.path.insert(0, str(K.parent))
from znak import RAMA, LITERA_E, LITERA_K   # noqa: E402

MARGINES_WEWN = 10.10          # z pomiaru w tablicy „Konstrukcja znaku i wielkości minimalne”
ODSTEP = round(MARGINES_WEWN * 2, 2)
ZNAK_LEWA = 6.9                # zewnętrzna krawędź obrysu sygnetu
ZNAK_PRAWA = 57.1
SYGNATURA_SZER = 208.84 + 0.0  # z pomiaru
KONCOWKA_PRAWA = 359.47        # z pomiaru w układzie produkcyjnym
PRZESUN = 78.0                 # translate grupy w pliku produkcyjnym

BARWY = {
    "jasne": {"akcent": "#8C6F2D", "litera": "#1A4D2E",
              "sygnatura": "#1A4D2E", "koncowka": "#8C6F2D"},   # 8,67 i 4,20 : 1 na kremie
    "ciemne": {"akcent": "#AE8A38", "litera": "#F3F1EB",
               "sygnatura": "#F3F1EB", "koncowka": "#AE8A38"},  # 15,22 i 5,31 : 1
    "mono-czarny": {"akcent": "#000000", "litera": "#000000",
                    "sygnatura": "#000000", "koncowka": "#000000"},
    "mono-bialy": {"akcent": "#FFFFFF", "litera": "#FFFFFF",
                   "sygnatura": "#FFFFFF", "koncowka": "#FFFFFF"},
}

# nowe położenie sygnatury: prawa krawędź sygnetu plus odstęp
NOWY_PRZESUN = round(ZNAK_PRAWA + ODSTEP, 2)
DELTA = NOWY_PRZESUN - PRZESUN
SZEROKOSC = round(KONCOWKA_PRAWA + DELTA + ZNAK_LEWA, 2)


def poziomy(wysokosc=64, tlo="jasne", styl=""):
    """Znak poziomy bez kafla. Pole rysunku obejmuje sygnet i sygnaturę,
    bez marginesu — pole ochronne dokłada się na zewnątrz."""
    b = BARWY[tlo]
    skala = wysokosc / 64
    szer = round(SZEROKOSC * skala)
    st = f' style="{styl}"' if styl else ""
    return (f'<svg viewBox="{ZNAK_LEWA} 0 {SZEROKOSC - ZNAK_LEWA} 64" '
            f'width="{szer}" height="{wysokosc}"{st} role="img" '
            f'aria-label="e-kancelaria.app">'
            f'<path d="{RAMA}" fill="none" stroke="{b["akcent"]}" stroke-width="2.2" '
            f'stroke-linejoin="round"/>'
            f'<path transform="translate(17.00,44.58)" d="{LITERA_E}" fill="{b["akcent"]}"/>'
            f'<path transform="translate(29.36,44.58)" d="{LITERA_K}" fill="{b["litera"]}"/>'
            f'<g transform="translate({NOWY_PRZESUN},44.00)">'
            f'<path d="{S["sygnatura"]["d"]}" fill="{b["sygnatura"]}"/>'
            f'<path d="{S["koncowka"]["d"]}" fill="{b["koncowka"]}"/></g></svg>')


if __name__ == "__main__":
    (K / "pliki").mkdir(exist_ok=True)
    for t in BARWY:
        (K / "pliki" / f"ek-znak-poziomy-{t}.svg").write_text(
            poziomy(64, t).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ', 1),
            encoding="utf-8")
    print(f"odstęp {ODSTEP} · szerokość pola {SZEROKOSC} · warianty: {', '.join(BARWY)}")
