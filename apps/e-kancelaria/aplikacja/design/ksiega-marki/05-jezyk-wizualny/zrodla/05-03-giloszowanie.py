# -*- coding: utf-8 -*-
"""Giloszowanie — krzywe rysowane z równań, nie z ręki.

Gilosz to rodzina krzywych powstających z dwóch obrotów o różnych promieniach
i prędkościach. Wzór nie jest ozdobnikiem dobranym na oko: ma trzy parametry,
z których każdy zmienia rysunek w sposób przewidywalny, więc da się go odtworzyć
po latach bez pliku źródłowego — wystarczą trzy liczby.

Ostrzeżenie zapisane też w rozdziale: to jest tekstura marki i znak wodny
własnych dokumentów, a nie zabezpieczenie. Wzór nie potwierdza autentyczności
i nie może sugerować urzędowego poświadczenia.
"""
import math


def rozeta(R, r, d, obrotow=1, krokow=1200, srodek=(0, 0), promien=1.0):
    """Hipotrochoida: punkt w odległości d od środka koła o promieniu r,
    toczącego się wewnątrz koła o promieniu R.

    Liczba płatków wynika z R i r: dla R/r = p/q krzywa zamyka się po q obrotach
    i ma p − q ramion. Dlatego dobieramy R i r jako liczby całkowite."""
    okresy = obrotow * r // math.gcd(int(R), int(r))
    punkty = []
    for i in range(krokow + 1):
        t = 2 * math.pi * okresy * i / krokow
        x = (R - r) * math.cos(t) + d * math.cos((R - r) / r * t)
        y = (R - r) * math.sin(t) - d * math.sin((R - r) / r * t)
        punkty.append((srodek[0] + x * promien, srodek[1] + y * promien))
    return punkty


def wstega(dlugosc, wysokosc, okresow, faz, krokow=1600, przesun=0.0):
    """Wstęga giloszowa: suma dwóch sinusoid o różnych okresach.
    Faza przesuwa całą wstęgę, więc kilka nałożonych daje splot."""
    punkty = []
    for i in range(krokow + 1):
        u = i / krokow
        x = u * dlugosc
        y = (math.sin(2 * math.pi * okresow * u + faz) * 0.62
             + math.sin(2 * math.pi * okresow * 1.618 * u + faz * 1.7) * 0.38)
        punkty.append((x, wysokosc / 2 + y * wysokosc / 2 + przesun))
    return punkty


def sciezka(punkty, dokladnosc=1):
    """Ścieżka SVG. Zaokrąglenie do jednego miejsca po przecinku zmniejsza plik
    o połowę i jest niewidoczne: przy polu 240 jednostek jedna dziesiąta to
    setna część milimetra na wydruku."""
    f = f"%.{dokladnosc}f"
    czesci = [f"M {f % punkty[0][0]} {f % punkty[0][1]}"]
    czesci += [f"L {f % x} {f % y}" for x, y in punkty[1:]]
    return " ".join(czesci)


def ramion(R, r):
    """Liczba ramion rozety. Wynika z arytmetyki, nie z policzenia na rysunku."""
    return R // math.gcd(int(R), int(r))


def rozeta_svg(bok=240, warstw=5, R=13, r=5, d=7, barwa="#8C6F2D",
               grubosc=0.35, krycie=0.55):
    """Rozeta: kilka hipotrochoid o rosnącym promieniu, jedna w drugiej."""
    s, sc = bok / 2, bok / 2
    linie = []
    # największy promień krzywej to (R − r) + d; skalujemy tak, żeby zmieścić się w polu
    zasieg = (R - r) + d
    for i in range(warstw):
        udzial = 0.52 + 0.09 * i          # kolejne warstwy coraz bliżej krawędzi
        skala = sc * min(udzial, 0.97) / zasieg
        k = krycie * (1 - i * 0.07)
        linie.append(
            f'<path d="{sciezka(rozeta(R, r, d, srodek=(s, s), promien=skala))}" '
            f'fill="none" stroke="{barwa}" stroke-width="{grubosc:.2f}" '
            f'opacity="{k:.2f}" stroke-linejoin="round"/>')
    return (f'<svg viewBox="0 0 {bok} {bok}" xmlns="http://www.w3.org/2000/svg" '
            f'aria-hidden="true">{"".join(linie)}</svg>')


def wstega_svg(dlugosc=560, wysokosc=48, warstw=6, okresow=7, barwa="#8C6F2D",
               grubosc=0.4, krycie=0.5):
    linie = []
    for i in range(warstw):
        faz = i * math.pi / warstw
        p = wstega(dlugosc, wysokosc, okresow, faz, przesun=(i - warstw / 2) * 0.9)
        linie.append(
            f'<path d="{sciezka(p)}" fill="none" stroke="{barwa}" '
            f'stroke-width="{grubosc:.2f}" opacity="{krycie * (1 - i * 0.06):.2f}"/>')
    return (f'<svg viewBox="0 0 {dlugosc} {wysokosc}" xmlns="http://www.w3.org/2000/svg" '
            f'preserveAspectRatio="none" aria-hidden="true">{"".join(linie)}</svg>')


PARAMETRY = [
    {"nazwa": "Rozeta dokumentu", "R": 13, "r": 5, "d": 7, "warstw": 5,
     "gdzie": "Znak wodny wyniku analizy i wzorca pisma, w kremie na bieli.",
     "opis": "Trzynaście ramion — liczba ramion to R podzielone przez największy wspólny dzielnik R i r."},
    {"nazwa": "Rozeta gęsta", "R": 17, "r": 6, "d": 8, "warstw": 6,
     "gdzie": "Okładka teczki na dokumenty, tłoczenie bezbarwne.",
     "opis": "Siedemnaście ramion. Gęstsza, bo tłoczenie gubi pojedyncze cienkie linie."},
    {"nazwa": "Rozeta rzadka", "R": 9, "r": 4, "d": 6, "warstw": 4,
     "gdzie": "Pieczęć elektroniczna w stopce dokumentu, wielkość 24 mm.",
     "opis": "Dziewięć ramion. Przy tej wielkości gęstszego wzoru nie da się odczytać."},
]

if __name__ == "__main__":
    import pathlib
    K = pathlib.Path(__file__).parent
    (K / "pliki").mkdir(exist_ok=True)
    for p in PARAMETRY:
        nazwa = p["nazwa"].lower().replace(" ", "-").replace("ę", "e").replace("ó", "o")
        plik = K / "pliki" / f"gilosz-{nazwa}.svg"
        plik.write_text(rozeta_svg(warstw=p["warstw"], R=p["R"], r=p["r"], d=p["d"]),
                        encoding="utf-8")
    (K / "pliki" / "gilosz-wstega.svg").write_text(wstega_svg(), encoding="utf-8")
    print(f"wytworzono {len(PARAMETRY) + 1} plików giloszu")
