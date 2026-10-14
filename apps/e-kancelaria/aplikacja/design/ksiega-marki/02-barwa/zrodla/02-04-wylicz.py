# -*- coding: utf-8 -*-
"""Rozdział II · 2.4 — barwa w druku. Liczby, które wolno podać, i te, których nie wolno.

Rzecz, od której zaczyna się ten rozdział: **pojedyncza wartość CMYK bez podanego
profilu nie znaczy nic**. Ta sama czwórka liczb daje inną barwę na papierze powlekanym
i niepowlekanym, przy innym naświetlaniu i innym rastrze. Księgi marki, które podają
„zieleń: C80 M30 Y70 K60” i nic więcej, przenoszą na drukarnię decyzję, którą powinny
podjąć same.

Co więc podajemy zamiast tego:

1. **Lab (D50, obserwator 2°)** — opis barwy niezależny od urządzenia. To jest wartość
   wzorcowa: drukarnia dopasowuje do niej farbę, czym chce i jak chce.
2. **Tolerancję ΔE₀₀** — o ile odbitka może się różnić od wzorca. Bez tolerancji
   wzorzec jest życzeniem, nie wymaganiem.
3. **Rozróżnialność par** — policzone ΔE₀₀ między barwami marki. Para poniżej progu
   nie zadziała w druku jako para: czytelnik zobaczy jedną barwę.

Czego świadomie NIE podajemy: gotowych rozkładów CMYK ani numerów Pantone. Rozkład
CMYK bez profilu wyjściowego byłby zgadywaniem, a numer Pantone bez wachlarza
w ręku i pomiaru spektrofotometrem — przepisywaniem cudzej tabeli. Rozdział podaje
zamiast tego procedurę doboru i kryterium odbioru.

Cała transformacja liczona tu od zera (sRGB → XYZ D65 → Bradford → XYZ D50 → Lab),
bez biblioteki, żeby każdy krok dało się sprawdzić.
"""
import json, math, pathlib

K = pathlib.Path(__file__).parent
TOK = json.loads((K.parent / "tokeny" / "tokeny.json").read_text(encoding="utf-8"))
P = TOK["prymityw"]

# Barwy, które w ogóle trafiają na papier. Reszta palety żyje wyłącznie na ekranie.
DO_DRUKU = {
    "zieleń 700 — znak i nagłówki": P["zielen"]["700"],
    "zieleń 600 — marka": P["zielen"]["600"],
    "złoto 500 — akcent graficzny": P["zloto"]["500"],
    "złoto 700 — akcent tekstowy": P["zloto"]["700"],
    "atrament 900 — pismo": P["neutral"]["900"],
    "krem 100 — podłoże": P["neutral"]["100"],
    "czerwień sygnału": P["sygnal"]["blad"],
}

# Tolerancje odbioru. Znak jest jedyną rzeczą, którą czytelnik rozpoznaje z odległości,
# więc ma tolerancję ostrzejszą niż reszta; ΔE₀₀ 2,0 to granica, poniżej której różnicy
# nie widać przy porównaniu bok w bok na papierze.
TOLERANCJE = {
    "znak i pola marki": 2.0,
    "pozostałe elementy": 3.0,
    "fotografia i tła": 5.0,
}
PROG_ROZROZNIALNOSCI = 5.0     # poniżej tego dwie barwy przestają być parą w druku


# ── sRGB → Lab(D50) ───────────────────────────────────────────────────────────
def _lin(c):
    c /= 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


BIEL_D65 = (0.95047, 1.00000, 1.08883)
BIEL_D50 = (0.96422, 1.00000, 0.82521)

M_SRGB = ((0.4124564, 0.3575761, 0.1804375),
          (0.2126729, 0.7151522, 0.0721750),
          (0.0193339, 0.1191920, 0.9503041))

# Bradford D65 → D50 (macierz wyliczona z macierzy stożkowej Bradforda i obu bieli)
M_BRADFORD = ((1.0478112, 0.0228866, -0.0501270),
              (0.0295424, 0.9904844, -0.0170491),
              (-0.0092345, 0.0150436, 0.7521316))


def _mnoz(M, w):
    return tuple(sum(M[i][j] * w[j] for j in range(3)) for i in range(3))


def na_xyz_d50(hx):
    hx = hx.lstrip("#")
    rgb = tuple(_lin(int(hx[i:i + 2], 16)) for i in (0, 2, 4))
    return _mnoz(M_BRADFORD, _mnoz(M_SRGB, rgb))


def na_lab(hx):
    X, Y, Z = na_xyz_d50(hx)
    xr, yr, zr = X / BIEL_D50[0], Y / BIEL_D50[1], Z / BIEL_D50[2]
    eps, kap = 216 / 24389, 24389 / 27

    def f(t):
        return t ** (1 / 3) if t > eps else (kap * t + 16) / 116

    fx, fy, fz = f(xr), f(yr), f(zr)
    return (116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz))


def lch(lab):
    L, a, b = lab
    return (L, math.hypot(a, b), math.degrees(math.atan2(b, a)) % 360)


# ── ΔE₀₀ (CIEDE2000) ──────────────────────────────────────────────────────────
def delta_e00(lab1, lab2, kL=1.0, kC=1.0, kH=1.0):
    L1, a1, b1 = lab1
    L2, a2, b2 = lab2
    C1, C2 = math.hypot(a1, b1), math.hypot(a2, b2)
    Cs = (C1 + C2) / 2
    G = 0.5 * (1 - math.sqrt(Cs ** 7 / (Cs ** 7 + 25 ** 7))) if Cs > 0 else 0.5
    a1p, a2p = (1 + G) * a1, (1 + G) * a2
    C1p, C2p = math.hypot(a1p, b1), math.hypot(a2p, b2)
    h1p = math.degrees(math.atan2(b1, a1p)) % 360 if (a1p or b1) else 0.0
    h2p = math.degrees(math.atan2(b2, a2p)) % 360 if (a2p or b2) else 0.0

    dLp = L2 - L1
    dCp = C2p - C1p
    if C1p * C2p == 0:
        dhp = 0.0
    elif abs(h2p - h1p) <= 180:
        dhp = h2p - h1p
    else:
        dhp = h2p - h1p - 360 if h2p > h1p else h2p - h1p + 360
    dHp = 2 * math.sqrt(C1p * C2p) * math.sin(math.radians(dhp) / 2)

    Lps = (L1 + L2) / 2
    Cps = (C1p + C2p) / 2
    if C1p * C2p == 0:
        hps = h1p + h2p
    elif abs(h1p - h2p) <= 180:
        hps = (h1p + h2p) / 2
    elif h1p + h2p < 360:
        hps = (h1p + h2p + 360) / 2
    else:
        hps = (h1p + h2p - 360) / 2

    T = (1 - 0.17 * math.cos(math.radians(hps - 30))
         + 0.24 * math.cos(math.radians(2 * hps))
         + 0.32 * math.cos(math.radians(3 * hps + 6))
         - 0.20 * math.cos(math.radians(4 * hps - 63)))
    dTheta = 30 * math.exp(-(((hps - 275) / 25) ** 2))
    Rc = 2 * math.sqrt(Cps ** 7 / (Cps ** 7 + 25 ** 7)) if Cps > 0 else 0.0
    Sl = 1 + (0.015 * (Lps - 50) ** 2) / math.sqrt(20 + (Lps - 50) ** 2)
    Sc = 1 + 0.045 * Cps
    Sh = 1 + 0.015 * Cps * T
    Rt = -math.sin(math.radians(2 * dTheta)) * Rc

    return math.sqrt((dLp / (kL * Sl)) ** 2 + (dCp / (kC * Sc)) ** 2 + (dHp / (kH * Sh)) ** 2
                     + Rt * (dCp / (kC * Sc)) * (dHp / (kH * Sh)))


# ── zasięg farby: co papier utrzyma ───────────────────────────────────────────
# Kryterium jawne, nie ukryte: barwa o chromie powyżej tej granicy nie wychodzi
# z czterech farb procesowych na papierze powlekanym i wymaga farby dodatkowej
# albo świadomej zgody na przygaszenie. Granica przyjęta z typowego zasięgu
# offsetu arkuszowego na papierze powlekanym — do potwierdzenia próbą.
GRANICA_CHROMY = {"powlekany": 74.0, "niepowlekany": 52.0}
TAC = {"powlekany": 300, "niepowlekany": 260}   # maksymalne łączne krycie farb, w procentach


def zasieg(lch_):
    L, C, h = lch_
    return {rodzaj: {"granica": g, "miesci_sie": C <= g,
                     "przekroczenie": round(max(0.0, C - g), 1)}
            for rodzaj, g in GRANICA_CHROMY.items()}


def buduj():
    barwy = {}
    for nazwa, hx in DO_DRUKU.items():
        lab = na_lab(hx)
        L, C, h = lch(lab)
        barwy[nazwa] = {
            "hex": hx,
            "lab": [round(x, 2) for x in lab],
            "lch": [round(L, 2), round(C, 2), round(h, 1)],
            "zasieg": zasieg((L, C, h)),
        }
    nazwy = list(DO_DRUKU)
    pary = []
    for i, a in enumerate(nazwy):
        for b in nazwy[i + 1:]:
            d = delta_e00(na_lab(DO_DRUKU[a]), na_lab(DO_DRUKU[b]))
            pary.append({"a": a, "b": b, "delta_e00": round(d, 2),
                         "rozroznialne": d >= PROG_ROZROZNIALNOSCI})
    pary.sort(key=lambda x: x["delta_e00"])
    return barwy, pary


def podmiany():
    """Dwa skróty, które drukarnia proponuje najczęściej — i ile kosztują.

    Oba są sensowne z jej strony (mniej farby, mniej pracy) i oba zmieniają barwę
    marki. Zamiast zakazywać ich w ciemno, podajemy cenę w ΔE₀₀ i próg, przy którym
    skrót przestaje być skrótem, a staje się inną barwą."""
    atrament, krem = DO_DRUKU["atrament 900 — pismo"], DO_DRUKU["krem 100 — podłoże"]
    return {
        "atrament zastąpiony czernią K100": {
            "z": atrament, "na": "#000000",
            "delta_e00": round(delta_e00(na_lab(atrament), na_lab("#000000")), 2),
            "uwaga": "Atrament marki jest zielonkawy (a* ujemne). Czysta czerń gubi ten odcień."},
        "krem zastąpiony bielą papieru": {
            "z": krem, "na": "#FFFFFF",
            "delta_e00": round(delta_e00(na_lab(krem), na_lab("#FFFFFF")), 2),
            "uwaga": "Krem to wybór papieru, nie zadruk. Zalanie arkusza farbą kremową "
                     "kosztuje farbę i daje inny wynik niż papier o tej barwie."},
    }


if __name__ == "__main__":
    barwy, pary = buduj()
    poza = {r: [n for n, d in barwy.items() if not d["zasieg"][r]["miesci_sie"]]
            for r in GRANICA_CHROMY}
    dane = {
        "metoda": "sRGB → XYZ D65 → Bradford → XYZ D50 → Lab, obserwator 2°",
        "tolerancje": TOLERANCJE,
        "prog_rozroznialnosci": PROG_ROZROZNIALNOSCI,
        "granica_chromy": GRANICA_CHROMY,
        "tac": TAC,
        "barwy": barwy,
        "pary": pary,
        "poza_zasiegiem": poza,
        "najblizsza_para": pary[0],
        "podmiany": podmiany(),
    }
    (K / "druk.json").write_text(json.dumps(dane, ensure_ascii=False, indent=1), encoding="utf-8")
    for n, d in barwy.items():
        L, a, b = d["lab"]
        pw = "" if d["zasieg"]["powlekany"]["miesci_sie"] else "  ← poza zasięgiem powlekanego"
        npw = "" if d["zasieg"]["niepowlekany"]["miesci_sie"] else " / niepowlekanego"
        print(f"{n:38s} L*{L:6.2f} a*{a:7.2f} b*{b:7.2f}  C*{d['lch'][1]:5.1f}{pw}{npw}")
    print(f"\nnajbliższa para: {pary[0]['a']} ↔ {pary[0]['b']} — ΔE₀₀ {pary[0]['delta_e00']}")
    print("par poniżej progu rozróżnialności:", sum(1 for p in pary if not p["rozroznialne"]))
    for n, d in dane["podmiany"].items():
        print(f"  {n}: ΔE₀₀ {d['delta_e00']}")
