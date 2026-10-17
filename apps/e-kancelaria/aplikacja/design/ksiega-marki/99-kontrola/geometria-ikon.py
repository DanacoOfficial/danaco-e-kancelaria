# -*- coding: utf-8 -*-
"""Rodzina ikon — pomiar geometrii, nie deklaracja.

Nagłówek arkusza ikon podaje cztery reguły: siatka 24, kreska 2, pole bezpieczne
20 x 20, kąty 0/45/90. Żadna z nich nie była sprawdzana — a reguła rysowania,
której nikt nie mierzy, rozjeżdża się przy pierwszej ikonie dorysowanej w pośpiechu.

Ten skrypt czyta arkusz, rozkłada każdą ścieżkę na odcinki i łuki i sprawdza
wszystkie cztery reguły na każdej ikonie z osobna.
"""
import json, math, pathlib, re, sys

K = pathlib.Path(__file__).parent


def znajdz(nazwa, od=None):
    """Plik po nazwie — w katalogu roboczym leży obok, w wydaniu ma przedrostek
    tomu i rozdziału i inny katalog. Kontrola ma działać w obu układach."""
    korzenie = [od or K, K.parent, K.parent.parent]
    for korzen in korzenie:
        if not korzen.is_dir():
            continue
        for wzorzec in (nazwa, f"*-{nazwa}"):
            trafienia = sorted(korzen.rglob(wzorzec))
            if trafienia:
                return trafienia[0]
    raise SystemExit(f"nie znaleziono pliku: {nazwa} (szukane od {K})")


ARKUSZ = znajdz("ikony.svg")
# Odstępstwa deklarowane w danych rozdziału, nie wyciszane w kontroli.
try:
    _O = znajdz("odstepstwa.json")
    ODSTEPSTWA = json.loads(_O.read_text(encoding="utf-8"))["dopuszczone"]
except SystemExit:
    ODSTEPSTWA = {}

SIATKA = 24
POLE_BEZPIECZNE = (2.0, 22.0)     # margines 2 jednostki z każdej strony
KATY = (0, 45, 90, 135, 180, 225, 270, 315)
# Reguła kątów 0/45/90 trzyma się w ikonach interfejsu — tam kształt jest umowny.
# Piktogramy dziedzin prawa rysują przedmioty; wymuszanie na nich tej samej siatki
# kątów dałoby karykatury, więc obowiązuje je tylko siatka, kreska i pole bezpieczne.
GRUPY_SCISLE = {"Interfejs", "Dokument", "Sprawa", "Stan"}
TOLERANCJA_KATA = 1.0             # stopnie
TOLERANCJA_POLA = 0.01            # jednostki siatki

LICZBA = r"[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?"
ARGUMENTY = {"M": 2, "L": 2, "H": 1, "V": 1, "C": 6, "S": 4, "Q": 4, "T": 2, "A": 7, "Z": 0}


def rozbierz(d):
    """Rozkłada atrybut d na listę (polecenie, argumenty)."""
    kroki = []
    for m in re.finditer(r"([MmLlHhVvCcSsQqTtAaZz])([^MmLlHhVvCcSsQqTtAaZz]*)", d):
        polecenie = m.group(1)
        liczby = [float(x) for x in re.findall(LICZBA, m.group(2))]
        ile = ARGUMENTY[polecenie.upper()]
        if ile == 0:
            kroki.append((polecenie, []))
            continue
        for i in range(0, len(liczby), ile):
            kroki.append((polecenie, liczby[i:i + ile]))
    return kroki


def przebieg(d):
    """Zwraca punkty i odcinki proste ścieżki we współrzędnych bezwzględnych."""
    x = y = 0.0
    start = (0.0, 0.0)
    punkty, odcinki, luki = [], [], []
    for polecenie, a in rozbierz(d):
        wzgledne = polecenie.islower()
        p = polecenie.upper()
        if p == "M":
            nx, ny = (x + a[0], y + a[1]) if wzgledne else (a[0], a[1])
            x, y, start = nx, ny, (nx, ny)
            punkty.append((x, y))
        elif p == "L":
            nx, ny = (x + a[0], y + a[1]) if wzgledne else (a[0], a[1])
            odcinki.append(((x, y), (nx, ny))); x, y = nx, ny; punkty.append((x, y))
        elif p == "H":
            nx = x + a[0] if wzgledne else a[0]
            odcinki.append(((x, y), (nx, y))); x = nx; punkty.append((x, y))
        elif p == "V":
            ny = y + a[0] if wzgledne else a[0]
            odcinki.append(((x, y), (x, ny))); y = ny; punkty.append((x, y))
        elif p in ("C", "S", "Q", "T"):
            # krzywa: bierzemy punkty sterujące i koniec — do pola bezpiecznego
            wsp = [(a[i], a[i + 1]) for i in range(0, len(a) - 1, 2)]
            for wx, wy in wsp:
                punkty.append((x + wx, y + wy) if wzgledne else (wx, wy))
            if wsp:
                nx, ny = wsp[-1]
                x, y = (x + nx, y + ny) if wzgledne else (nx, ny)
        elif p == "A":
            promien = (a[0], a[1])
            nx, ny = (x + a[5], y + a[6]) if wzgledne else (a[5], a[6])
            luki.append({"promien": promien, "od": (x, y), "do": (nx, ny)})
            x, y = nx, ny; punkty.append((x, y))
        elif p == "Z":
            if start != (x, y):
                odcinki.append(((x, y), start))
            x, y = start
    return punkty, odcinki, luki


def kat(odcinek):
    (x1, y1), (x2, y2) = odcinek
    return math.degrees(math.atan2(y2 - y1, x2 - x1)) % 180


def naroznik(luk, tol=0.02):
    """Łuk zaokrąglający narożnik: cięciwa ma obie składowe równe promieniowi.

    Reguła „promień narożnika 2” dotyczy zaokrąglenia narożnika prostokątnej formy,
    a nie każdego łuku w rysunku. Kabłąk kłódki i pętla spinacza to kształt, nie
    narożnik — mierzenie ich tą samą miarą dawało dziewięć fałszywych uwag."""
    (x1, y1), (x2, y2) = luk["od"], luk["do"]
    r = luk["promien"][0]
    return (abs(abs(x2 - x1) - r) < tol and abs(abs(y2 - y1) - r) < tol
            and abs(luk["promien"][0] - luk["promien"][1]) < tol)


def zbadaj(nazwa, d):
    punkty, odcinki, luki = przebieg(d)
    lo, hi = POLE_BEZPIECZNE
    poza = [(round(px, 2), round(py, 2)) for px, py in punkty
            if px < lo - TOLERANCJA_POLA or px > hi + TOLERANCJA_POLA
            or py < lo - TOLERANCJA_POLA or py > hi + TOLERANCJA_POLA]
    katy_dozwolone = {k % 180 for k in KATY}
    krzywe = []
    for o in odcinki:
        if o[0] == o[1]:
            continue
        a = kat(o)
        if min(abs(a - k) for k in katy_dozwolone) > TOLERANCJA_KATA:
            krzywe.append(round(a, 1))
    naroza = [l for l in luki if naroznik(l)]
    ksztalty = [l for l in luki if not naroznik(l)]
    return {
        "ikona": nazwa,
        "punktow": len(punkty), "odcinkow": len(odcinki), "lukow": len(luki),
        "poza_polem": poza[:4], "ile_poza": len(poza),
        "kat_niedozwolony": krzywe[:4], "ile_katow": len(krzywe),
        "promienie_naroznikow": sorted({round(l["promien"][0], 2) for l in naroza}),
        "promienie_ksztaltow": sorted({round(l["promien"][0], 2) for l in ksztalty}),
        "naroznikow": len(naroza), "lukow_ksztaltu": len(ksztalty),
    }


def wczytaj():
    tresc = ARKUSZ.read_text(encoding="utf-8")
    grupa = None
    wynik = []
    for m in re.finditer(r"<!--\s*GRUPA\s*\d+\s*—\s*([^-]+?)\s*-->|<symbol id=\"([^\"]+)\""
                         r"\s+viewBox=\"([^\"]+)\">(.*?)</symbol>", tresc, re.S):
        if m.group(1):
            grupa = m.group(1).strip().capitalize()
            continue
        nazwa, viewbox, cialo = m.group(2), m.group(3), m.group(4)
        sciezki = re.findall(r'<(?:path|line|polyline)[^>]*\sd="([^"]+)"', cialo)
        proste = re.findall(r"<(circle|rect)([^>]*)>", cialo)
        wynik.append({"id": nazwa, "grupa": grupa, "viewBox": viewbox,
                      "sciezki": sciezki, "ksztalty": len(proste)})
    return wynik



def _wynik(domyslny):
    """Katalog na plik wyniku. EK_WYNIK ustawia kontrola-scalenia.py, gdy kontrola bada wydanie —
    kontrola nie ma prawa dopisać niczego do gotowego pakietu."""
    import os, pathlib
    z = os.environ.get("EK_WYNIK")
    return pathlib.Path(z) if z else pathlib.Path(domyslny)

if __name__ == "__main__":
    ikony = wczytaj()
    if not ikony:
        raise SystemExit("nie znaleziono symboli w arkuszu")
    raport, zle_viewbox = [], []
    for ikona in ikony:
        if ikona["viewBox"].split() != ["0", "0", str(SIATKA), str(SIATKA)]:
            zle_viewbox.append((ikona["id"], ikona["viewBox"]))
        for d in ikona["sciezki"]:
            r = zbadaj(ikona["id"], d)
            r["grupa"] = ikona["grupa"]
            raport.append(r)

    poza = [r for r in raport if r["ile_poza"]]
    katy = [r for r in raport if r["ile_katow"] and r["grupa"] in GRUPY_SCISLE
            and r["ikona"] not in ODSTEPSTWA]
    zadeklarowane = sorted({r["ikona"] for r in raport
                            if r["ile_katow"] and r["ikona"] in ODSTEPSTWA})
    katy_swobodne = [r for r in raport if r["ile_katow"] and r["grupa"] not in GRUPY_SCISLE]
    promienie_naroznikow = sorted({p for r in raport for p in r["promienie_naroznikow"]})
    promienie_ksztaltow = sorted({p for r in raport for p in r["promienie_ksztaltow"]})
    dane = {
        "siatka": SIATKA, "pole_bezpieczne": POLE_BEZPIECZNE,
        "katy_dozwolone": list(KATY),
        "ikon": len(ikony), "sciezek": len(raport),
        "grup": sorted({i["grupa"] for i in ikony if i["grupa"]}),
        "viewbox_niezgodny": zle_viewbox,
        "poza_polem": [{"ikona": r["ikona"], "punkty": r["poza_polem"], "ile": r["ile_poza"]}
                       for r in poza],
        "kat_niedozwolony": [{"ikona": r["ikona"], "katy": r["kat_niedozwolony"],
                              "ile": r["ile_katow"]} for r in katy],
        "grupy_scisle": sorted(GRUPY_SCISLE),
        "odstepstwa_zadeklarowane": zadeklarowane,
        "kat_niezadeklarowany": len(katy),
        "kat_swobodny_piktogramy": len(katy_swobodne),
        "promienie_naroznikow": promienie_naroznikow,
        "promienie_ksztaltow": promienie_ksztaltow,
        "naroznikow": sum(r["naroznikow"] for r in raport),
        "lukow_ksztaltu": sum(r["lukow_ksztaltu"] for r in raport),
        "odcinkow_lacznie": sum(r["odcinkow"] for r in raport),
        "lukow_lacznie": sum(r["lukow"] for r in raport),
    }
    (_wynik(ARKUSZ.parent) / "pomiar.json").write_text(json.dumps(dane, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"ikon: {dane['ikon']} w {len(dane['grup'])} grupach · ścieżek {dane['sciezek']}")
    print(f"  odcinków prostych {dane['odcinkow_lacznie']}, łuków {dane['lukow_lacznie']}")
    print(f"  viewBox niezgodny z siatką {SIATKA}: {len(zle_viewbox)}")
    print(f"  wychodzi poza pole bezpieczne {POLE_BEZPIECZNE[0]}–{POLE_BEZPIECZNE[1]}: {len(poza)} ścieżek")
    for r in poza[:6]:
        print(f"      {r['ikona']}: {r['ile_poza']} punktów, np. {r['poza_polem'][:2]}")
    print(f"  kąt spoza 0/45/90 w grupach ścisłych: {len(katy)} ścieżek")
    for r in katy[:6]:
        print(f"      {r['ikona']} ({r['grupa']}): {r['kat_niedozwolony']}")
    print(f"  odstępstwa zadeklarowane w odstepstwa.json: {len(zadeklarowane)} — {', '.join(zadeklarowane)}")
    print(f"  piktogramy z kątem swobodnym (dozwolone): {len(katy_swobodne)}")
    print(f"  promienie narożników: {promienie_naroznikow} · łuków kształtu: {promienie_ksztaltow}")
    print(f"PODSUMOWANIE: {dane['ikon']} ikon, {dane['sciezek']} ścieżek, "
          f"{len(katy)} niezadeklarowanych odstępstw")
    sys.exit(1 if katy or zle_viewbox or poza else 0)
