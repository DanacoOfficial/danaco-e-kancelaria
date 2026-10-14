# -*- coding: utf-8 -*-
"""Rozdział II · 2.5 — warstwa ciemna wyprowadzona z pomiaru, nie z odwrócenia.

Metoda w trzech krokach:

1. Sprawdzamy, co daje odwrócenie skali (900↔0, 800↔50, 700↔100 …) — najczęstszy
   sposób robienia trybu ciemnego. Liczymy, ile par tekst–podłoże przechodzi próg.
2. Pokazujemy, dlaczego zawodzi: paleta jasna nie ma stopni w zakresie ciemnym.
   Między atramentem #0C1F14 a zielenią 800 #133A22 nie ma nic, a powierzchnia
   wtórna w trybie ciemnym musi być *jaśniejsza* od strony, nie ciemniejsza.
3. Dokładamy brakujące stopnie: bierzemy atrament, przechodzimy do OKLCh,
   trzymamy odcień i chromę, podnosimy jasność skokami i mierzymy, co z tego wyszło.
   Każdy nowy stopień ma uzasadnienie liczbowe, nie „tak wygląda lepiej”.

OKLab, nie HSL: w HSL równy skok jasności daje nierówny skok postrzegany i dwie
powierzchnie oddalone o tyle samo w zapisie wyglądają na różnie oddalone.
"""
import json, math, pathlib

K = pathlib.Path(__file__).parent
TOK = json.loads((K.parent / "tokeny" / "tokeny.json").read_text(encoding="utf-8"))
P = TOK["prymityw"]

PROG_TEKST, PROG_DUZY, PROG_NIETEKST = 4.5, 3.0, 3.0


# ── barwa: sRGB ↔ liniowy ↔ OKLab ─────────────────────────────────────────────
def na_rgb(hx):
    hx = hx.lstrip("#")
    return tuple(int(hx[i:i + 2], 16) / 255 for i in (0, 2, 4))


def na_hex(rgb):
    return "#" + "".join(f"{max(0, min(255, round(c * 255))):02X}" for c in rgb)


def _lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _gam(c):
    return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def luminancja(hx):
    r, g, b = (_lin(c) for c in na_rgb(hx))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def kontrast(a, b):
    la, lb = luminancja(a), luminancja(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


def na_oklab(hx):
    r, g, b = (_lin(c) for c in na_rgb(hx))
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l_, m_, s_ = (math.copysign(abs(x) ** (1 / 3), x) for x in (l, m, s))
    return (0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
            1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
            0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_)


def z_oklab(L, a, b):
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = (x ** 3 for x in (l_, m_, s_))
    r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
    g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
    bb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    return na_hex(tuple(_gam(max(0.0, min(1.0, x))) for x in (r, g, bb)))


def jasnosc(hx):
    return na_oklab(hx)[0]


def przesun_jasnosc(hx, docelowa_L):
    """Ten sam odcień i ta sama chroma, inna jasność."""
    L, a, b = na_oklab(hx)
    if L > 1e-6:
        skala = 1.0
    else:
        skala = 1.0
    return z_oklab(docelowa_L, a * skala, b * skala)


# ── krok 1: co daje samo odwrócenie skali ─────────────────────────────────────
ODWROCENIE = {"900": "0", "800": "50", "700": "100", "600": "200", "500": "300",
              "400": "400", "300": "500", "200": "600", "100": "700", "50": "800", "0": "900"}

PARY_JASNE = [
    ("tekst podstawowy na stronie", "neutral.900", "neutral.100"),
    ("tekst podstawowy na powierzchni", "neutral.900", "neutral.0"),
    ("tekst uzupełniający na powierzchni", "neutral.700", "neutral.0"),
    ("tekst etykiety na powierzchni", "neutral.600", "neutral.0"),
    ("marka na powierzchni", "zielen.700", "neutral.0"),
    ("akcent tekstowy na powierzchni", "zloto.800", "neutral.0"),
    ("obramowanie pola na powierzchni", "neutral.300", "neutral.0"),
    ("obramowanie mocne na stronie", "neutral.400", "neutral.100"),
]


def wartosc(sciezka):
    g, s = sciezka.split(".")
    return P[g][s]


def odwroc(sciezka):
    g, s = sciezka.split(".")
    if g != "neutral" or s not in ODWROCENIE:
        return None
    zamiennik = ODWROCENIE[s]
    return P[g].get(zamiennik)


def probe_odwrocenia():
    wynik = []
    for opis, przod, tyl in PARY_JASNE:
        po_p, po_t = odwroc(przod), odwroc(tyl)
        prog = PROG_NIETEKST if "obramowanie" in opis else PROG_TEKST
        wpis = {"para": opis, "prog": prog,
                "jasny": {"przod": wartosc(przod), "tlo": wartosc(tyl),
                          "kontrast": round(kontrast(wartosc(przod), wartosc(tyl)), 2)}}
        if po_p and po_t:
            wpis["odwrocony"] = {"przod": po_p, "tlo": po_t,
                                 "kontrast": round(kontrast(po_p, po_t), 2)}
            wpis["przechodzi"] = wpis["odwrocony"]["kontrast"] >= prog
        else:
            wpis["odwrocony"] = None      # barwa marki nie ma odpowiednika w odwróceniu
            wpis["przechodzi"] = False
        wynik.append(wpis)
    return wynik


# ── krok 2: brakujące stopnie ciemne ──────────────────────────────────────────
ATRAMENT = P["neutral"]["900"]          # #0C1F14 — podstawa strony w trybie ciemnym

# Skok jasności między powierzchniami: 0,035 w OKLab. Mniej i powierzchnie zlewają
# się na monitorze o niskim kontraście; więcej i wtórna powierzchnia zaczyna
# wyglądać na osobną aplę, nie na warstwę tego samego tła.
SKOK = 0.035
POZIOMY = {"tlo-strony": 0, "tlo-powierzchni": 1, "tlo-powierzchni-2": 2, "tlo-wyniesione": 3}


def stopnie_ciemne():
    L0 = jasnosc(ATRAMENT)
    out = {}
    for nazwa, i in POZIOMY.items():
        hx = ATRAMENT if i == 0 else przesun_jasnosc(ATRAMENT, L0 + SKOK * i)
        out[nazwa] = {"hex": hx, "L": round(jasnosc(hx), 4),
                      "krok": i, "wzgledem_strony": round(kontrast(hx, ATRAMENT), 2)}
    return out


def dobierz(przod_kandydaci, tlo, prog):
    """Najciemniejszy kandydat, który przechodzi próg — nie najjaśniejszy.

    Tekst jaśniejszy niż potrzeba męczy wzrok na ciemnym tle (efekt halo);
    bierzemy więc pierwszy z listy uporządkowanej od najciemniejszego."""
    for sciezka in przod_kandydaci:
        hx = wartosc(sciezka)
        k = kontrast(hx, tlo)
        if k >= prog:
            return {"token": sciezka, "hex": hx, "kontrast": round(k, 2)}
    return None


KANDYDACI_TEKST = ["neutral.400", "neutral.300", "neutral.200", "neutral.100", "neutral.50", "neutral.0"]
KANDYDACI_MARKA = ["zielen.500", "zielen.400", "zielen.300", "zielen.200", "zielen.100"]
KANDYDACI_AKCENT = ["zloto.500", "zloto.400", "zloto.200"]
KANDYDACI_BLAD = ["sygnal.blad"]


def podnies_do_progu(hx, tlo, prog, krok=0.005, granica=0.98):
    """Najmniejsze podniesienie jasności, przy którym barwa przechodzi próg.

    Sygnały mają zostać sobą — czerwień ma być czerwona, nie złota. Zamiast
    podmieniać barwę na inną z palety, podnosimy jej jasność w OKLab (odcień
    i chroma bez zmian) dokładnie tyle, ile trzeba, i zapisujemy o ile."""
    L, a, b = na_oklab(hx)
    krokow = 0
    biezacy = hx
    while kontrast(biezacy, tlo) < prog and L < granica:
        L += krok
        krokow += 1
        biezacy = z_oklab(L, a, b)
    return {"hex": biezacy, "kontrast": round(kontrast(biezacy, tlo), 2),
            "podniesienie_L": round(krokow * krok, 3), "z": hx}


SYGNALY = {"stan-blad": "sygnal.blad", "stan-powodzenie": "zielen.600",
           "stan-ostrzezenie": "zloto.500", "stan-informacja": "zielen.500"}


def warstwa_ciemna():
    pow_ = stopnie_ciemne()
    tlo_str = pow_["tlo-strony"]["hex"]
    # Barwa pisma dobierana pod powierzchnię podstawową wypada na warstwie wyniesionej:
    # ta jest jaśniejsza, więc kontrast tam jest najniższy. Próg liczymy w przypadku
    # najgorszym — na najjaśniejszym tle, na jakim ta barwa może stanąć.
    tlo_pow = pow_["tlo-wyniesione"]["hex"]
    sem = {
        "tekst-podstawowy": dobierz(["neutral.200", "neutral.100", "neutral.50", "neutral.0"], tlo_pow, PROG_TEKST),
        "tekst-uzupelniajacy": dobierz(KANDYDACI_TEKST, tlo_pow, PROG_TEKST),
        # etykieta to też tekst — próg 4,5, nie 3,0; szukamy od najcichszej szarości
        "tekst-etykiety": dobierz(["neutral.700", "neutral.600"] + KANDYDACI_TEKST, tlo_pow, PROG_TEKST),
        "marka": dobierz(KANDYDACI_MARKA, tlo_pow, PROG_TEKST),
        "marka-nietekstowa": dobierz(KANDYDACI_MARKA, tlo_pow, PROG_NIETEKST),
        "akcent-tekst": dobierz(KANDYDACI_AKCENT, tlo_pow, PROG_TEKST),
        "stan-blad-tekst": dobierz(KANDYDACI_BLAD, tlo_pow, PROG_TEKST),
    }
    # barwy sygnału: żadna nie przechodzi progu na ciemnym tle w postaci z palety
    # jasnej, więc każdą podnosimy dokładnie tyle, ile pokazuje pomiar
    sygnaly = {n: podnies_do_progu(wartosc(src), tlo_pow, PROG_TEKST)
               for n, src in SYGNALY.items()}
    for n, d in sygnaly.items():
        d["token"] = f'{SYGNALY[n]} +{d["podniesienie_L"]:g} L'
    sem.update(sygnaly)
    sem["stan-blad-tekst"] = sygnaly["stan-blad"]
    # obramowania mierzymy względem strony, bo tam są najsłabsze
    obr = {
        "obramowanie-subtelne": dobierz(["neutral.700", "neutral.600", "neutral.400"], tlo_str, 1.5),
        "obramowanie-pola": dobierz(["neutral.600", "neutral.400", "neutral.300"], tlo_str, PROG_NIETEKST),
        "obramowanie-mocne": dobierz(["neutral.400", "neutral.300", "neutral.200"], tlo_str, PROG_NIETEKST),
    }
    naj = pow_["tlo-wyniesione"]["hex"]
    for d in list(sem.values()) + list(obr.values()):
        if d:
            d["na_stronie"] = round(kontrast(d["hex"], tlo_str), 2)
            d["na_wyniesionej"] = round(kontrast(d["hex"], naj), 2)
    return pow_, sem, obr


def css(pow_, sem, obr):
    L = ["/* Warstwa ciemna — rozdział II · 2.5.",
         "   Nadpisuje wyłącznie warstwę semantyczną. Prymitywy i tokeny komponentów",
         "   zostają nietknięte: komponent nie wie, w jakim trybie stoi. */",
         "@media (prefers-color-scheme: dark){:root:not([data-motyw=\"jasny\"]){"]
    for nazwa, d in pow_.items():
        L.append(f"  --{nazwa}: {d['hex']};")
    for nazwa, d in {**sem, **obr}.items():
        if d:
            L.append(f"  --{nazwa}: {d['hex']};   /* {d['token']} · {d['kontrast']} : 1 */")
    L.append("  --cien-1: none;  /* na ciemnym tle cień nie niesie wyniesienia — niesie je jasność */")
    L.append("}}")
    L.append('/* wybór ręczny wygrywa z ustawieniem systemu w obie strony */')
    L.append(':root[data-motyw="ciemny"]{')
    for nazwa, d in pow_.items():
        L.append(f"  --{nazwa}: {d['hex']};")
    for nazwa, d in {**sem, **obr}.items():
        if d:
            L.append(f"  --{nazwa}: {d['hex']};")
    L.append("}")
    return "\n".join(L) + "\n"


def wnioski(pow_, sem):
    """Liczby, na których stoi rozdział — każda policzona, nie przyjęta."""
    tlo_pow = pow_["tlo-powierzchni"]["hex"]
    biel = P["neutral"]["0"]
    stopnie_szare = ["neutral.900", "neutral.700", "neutral.600", "neutral.400", "neutral.300"]

    def ile_przechodzi(tlo):
        return [s for s in stopnie_szare if kontrast(wartosc(s), tlo) >= PROG_TEKST]

    # cień: czerń pod kartą na tle jasnym i na tle ciemnym
    cien = "#000000"
    return {
        "stopni_tekstu_na_jasnym": {"ile": len(ile_przechodzi(biel)), "ktore": ile_przechodzi(biel)},
        "stopni_tekstu_na_ciemnym": {"ile": len(ile_przechodzi(tlo_pow)), "ktore": ile_przechodzi(tlo_pow)},
        "cien_na_jasnym": round(kontrast(cien, biel), 2),
        "cien_na_ciemnym": round(kontrast(cien, tlo_pow), 2),
        "wyniesienie_jasnoscia": round(kontrast(pow_["tlo-wyniesione"]["hex"],
                                                pow_["tlo-strony"]["hex"]), 2),
        "sygnalow_wymagajacych_podniesienia": sum(
            1 for n, d in sem.items() if isinstance(d, dict) and d.get("podniesienie_L", 0) > 0),
    }


if __name__ == "__main__":
    proba = probe_odwrocenia()
    pow_, sem, obr = warstwa_ciemna()
    przechodzi = sum(1 for x in proba if x["przechodzi"])
    dane = {
        "podstawa": ATRAMENT,
        "skok_jasnosci": SKOK,
        "odwrocenie": {"par": len(proba), "przechodzi": przechodzi, "szczegoly": proba},
        "powierzchnie": pow_,
        "semantyka": sem,
        "obramowania": obr,
        "wnioski": wnioski(pow_, sem),
    }
    (K / "ciemny.json").write_text(json.dumps(dane, ensure_ascii=False, indent=1), encoding="utf-8")
    (K / "ciemny.css").write_text(css(pow_, sem, obr), encoding="utf-8")
    w = dane["wnioski"]
    print(f"odwrócenie skali: {przechodzi} z {len(proba)} par przechodzi próg")
    print(f"stopni tekstu: {w['stopni_tekstu_na_jasnym']['ile']} na jasnym, "
          f"{w['stopni_tekstu_na_ciemnym']['ile']} na ciemnym")
    print(f"cień czarny: {w['cien_na_jasnym']} : 1 na bieli, {w['cien_na_ciemnym']} : 1 na ciemnym")
    print("powierzchnie:", ", ".join(f"{n} {d['hex']} (L={d['L']})" for n, d in pow_.items()))
    for n, d in {**sem, **obr}.items():
        print(f"  {n}: {d['hex'] if d else 'BRAK KANDYDATA'}"
              + (f" · {d['token']} · {d['kontrast']} : 1" if d else ""))
