# -*- coding: utf-8 -*-
"""Kontrola spójności liczb między rozdziałami.

Powód: kilkanaście rozdziałów cytuje te same pomiary. Gdy pomiar się zmieni —
a zmienił się już raz, przy minimum offsetowym — stary wynik zostaje w rozdziałach,
które go przepisały. Ta kontrola szuka takich śladów.

Metoda: dla każdego uzgodnionego faktu podajemy wartość obowiązującą i wartości
wycofane. Jeśli wycofana pojawia się w dokumencie, zgłaszamy miejsce.

Dwie zasady, wyciągnięte z pierwszego przebiegu (61 uwag, 58 fałszywych):

1. Liczba bez jednostki nic nie znaczy. „83” trafia w numer strony, w rok, w piksele
   i w sygnaturę. Dlatego każdy wzorzec ma postać z jednostką albo z kształtem
   („4,19 mm”, „3,23 : 1”) — nigdy samą cyfrę.
2. Rozdział, który świadomie przytacza wartość wycofaną (bo opisuje właśnie tę
   poprawkę), deklaruje to w swoim nagłówku:
       <meta name="wycofane" content="4,19 mm">
   Deklaracja jest w dokumencie, nie w kontroli — kontrola nigdy nie milknie sama
   z siebie i nie ma listy wyjątków po swojej stronie.
"""
import json, pathlib, re, sys

K = pathlib.Path(__file__).parent
# Katalog nadrzędny w wydaniu, własny w katalogu roboczym.
POMIJANE = {"zrodla", "out", "podglad", "__pycache__", "node_modules", "99-kontrola"}
KORZEN = K.parent if (K.parent / "00-czytaj-to-najpierw").is_dir() else K


def dane(nazwa):
    """Plik danych po nazwie — układ roboczy i układ wydania mają inne ścieżki,
    a kontrola ma działać w obu bez przepisywania stałych."""
    # w wydaniu plik ma przedrostek tomu i rozdziału (01-01-wymiary.json),
    # w katalogu roboczym nie ma żadnego — dopuszczamy oba zapisy
    trafienia = sorted(KORZEN.rglob(nazwa)) or sorted(KORZEN.rglob(f"*-{nazwa}"))
    if not trafienia:
        raise SystemExit(f"nie znaleziono pliku danych: {nazwa} (szukane od {KORZEN})")
    return json.loads(trafienia[0].read_text(encoding="utf-8"))


WYM = dane("wymiary.json")


def z_minimow(nazwa):
    return next(m for m in WYM["minima"] if m["zastosowanie"].startswith(nazwa))


def liczba(x):
    """Liczba w obu zapisach — przecinek dziesiętny i kropka."""
    s = f"{x:g}"
    return [s.replace(".", ","), s]


def wzor_z_jednostka(wartosci, jednostka):
    """Wzorzec dopuszcza spację twardą i zwykłą przed jednostką, nic więcej."""
    alt = "|".join(re.escape(v) for v in wartosci)
    return re.compile(rf"(?<![\d,.]) ?({alt})[  ]?{re.escape(jednostka)}\b")


def wzor_kontrastu(wartosci):
    """Kontrast rozpoznajemy wyłącznie po kształcie „X : 1” — nigdy po samej liczbie."""
    alt = "|".join(re.escape(v) for v in wartosci)
    return re.compile(rf"(?<![\d,.])({alt})[  ]?:[  ]?1(?![\d,.])")


FAKTY = [
    {"nazwa": "minimum offsetowe znaku",
     "wzor": wzor_z_jednostka(["4,19", "4.19"], "mm"),
     "zrodlo": "konstrukcja/wymiary.json → minima → Druk offsetowy — minimum",
     "wartosc": f'{z_minimow("Druk offsetowy — minimum")["wielkosc"]:g} mm'.replace(".", ",")},
    {"nazwa": "minimum ekranowe znaku",
     "wzor": wzor_z_jednostka(["22", "20", "16"], "px minimum"),
     "zrodlo": "księga znaku, tab. 7.1 — pomiar 22,82 px, przyjęte 24 px",
     "wartosc": "24 px"},
]

# ── Kontrasty cytowane w zdaniach ──────────────────────────────────────────────
# Pierwsza wersja tej kontroli porównywała cytowaną liczbę z sąsiednimi setnymi
# („3,23” obok „3,24”). To było zgadywanie: 3,24 : 1 jest poprawną wartością dla
# innej pary barw i kontrola zgłosiła zdrowe zdanie. Liczba kontrastu bez pary,
# której dotyczy, nie znaczy nic — więc kontrola czyta parę ze zdania i przelicza
# kontrast sama, zamiast porównywać cyfry z listą.
PALETA = {p_: {s: v for s, v in g.items()} for p_, g in
          dane("tokeny.json")["prymityw"].items()
          if p_ in {"zielen", "zloto", "neutral", "sygnal"}}

PODLOZA = {
    "bieli": "#FFFFFF",
    "kremie": PALETA["neutral"]["100"],
    "powierzchni wtórnej": PALETA["neutral"]["50"],
    "atramencie": PALETA["neutral"]["900"],
}
# Odmiana, nie doklejanie końcówek do rdzenia: „złoto/złota/złotem/złocie”,
# „zieleń/zieleni/zielenią”. Pierwsza wersja składała f"złot{k}" i produkowała
# „złotie”, przez co trzy zdania z poprawnym cytatem zostały nierozpoznane.
FORMY_ZLOTA = ("złoto", "złota", "złotem", "złocie")
FORMY_ZIELENI = ("zieleń", "zieleni", "zielenią")
NAZWY_BARW = {
    "biel": "#FFFFFF", "bieli": "#FFFFFF", "bielą": "#FFFFFF",
    **{f"{k} {s}": v for s, v in PALETA["zloto"].items() for k in FORMY_ZLOTA},
    **{f"{k} {s}": v for s, v in PALETA["zielen"].items() for k in FORMY_ZIELENI},
}
# Podłożem bywa barwa marki, nie tylko papier: „biel na złocie 500”.
PODLOZA.update({n: v for n, v in NAZWY_BARW.items()
                if n.startswith(("złocie", "zieleni")) or n == "bieli"})

NAZWA_BARWY = "|".join(sorted((re.escape(n) for n in NAZWY_BARW), key=len, reverse=True))
BARWA = rf"(?:#[0-9A-Fa-f]{{6}}|{NAZWA_BARWY})"
PODLOZE = "|".join(re.escape(g) for g in PODLOZA)
STOSUNEK = r"\d+[,.]\d+"
# Progi normy nie są cytatem pomiaru pary — to wymaganie, nie wynik.
PROGI = {"3,0", "3.0", "4,5", "4.5", "7,0", "7.0", "3,00", "4,50"}
# między nazwą barwy a przyimkiem bywa domknięcie znacznika: „<span…>#D9D6CC</span> na bieli”
PRZERWA = r"(?:\s|</?[a-z][^>]*>)*"
# wtrącenie między barwą a przyimkiem: „złoto 500 jako barwa tekstu na kremie”
WTRACENIE = r"(?:[a-ząćęłńóśźż,  ]{0,26})?"

# Trzy postacie cytatu, które faktycznie występują w tece. Kontrola rozpoznaje
# tylko te — cytatu, w którym nie potrafi wskazać obu barw, nie zgłasza i nie
# zgaduje; liczy go osobno jako nierozpoznany, żeby to było widać.
FORMY = [
    # 1. barwa tuż przy podłożu:  „Złoto 500 na bieli daje 3,23 : 1”
    re.compile(rf"({BARWA}){PRZERWA}{WTRACENIE}(?:—\s*)?(?:na|pod)\s+({PODLOZE})\s*(?:daje|dawał[ao])?\s*(?:[,—-]\s*)?({STOSUNEK})\s*:\s*1",
               re.IGNORECASE),
    # 2. odwrotna kolejność:  „w zieleni 400 — 2,57 : 1 na kremie”
    re.compile(rf"({BARWA}){PRZERWA}(?:—|-|,)?\s*({STOSUNEK})\s*:\s*1\s+na\s+({PODLOZE})",
               re.IGNORECASE),
]
# 3. komentarz przy deklaracji tokenu: „#8F897C; /* na bieli 3,48 : 1 · na kremie 3,08 : 1 */”
KOMENTARZ = re.compile(rf"(#[0-9A-Fa-f]{{6}})\s*;?\s*/\*(.*?)\*/", re.S)
POZYCJA_KOMENTARZA = re.compile(rf"na\s+({PODLOZE})\s+({STOSUNEK})\s*:\s*1")
# ciąg dalszy formy 2: „… 2,57 : 1 na kremie i 2,90 : 1 na bieli”
CIAG = re.compile(rf"\bi\s+({STOSUNEK})\s*:\s*1\s+na\s+({PODLOZE})", re.IGNORECASE)


def _lin(c):
    c /= 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _lum(hx):
    hx = hx.lstrip("#")
    return sum(w * _lin(int(hx[i:i + 2], 16))
               for w, i in ((0.2126, 0), (0.7152, 2), (0.0722, 4)))


def kontrast(a, b):
    la, lb = _lum(a), _lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


def hex_barwy(nazwa):
    n = nazwa.strip().lower()
    return n.upper() if n.startswith("#") else NAZWY_BARW[n]


def _cytaty(t):
    """(cytowana, przeliczona, fragment, przód, tło) dla każdego rozpoznanego cytatu.

    Zwraca też liczbę cytatów, których nie dało się przypisać do pary barw —
    kontrola woli przyznać się do nierozpoznanego zdania niż zgadnąć parę."""
    wyniki, zajete = [], []

    def dodaj(przod, tyl, cytat, frag, span):
        wyniki.append((float(cytat.replace(",", ".")),
                       round(kontrast(przod, tyl), 2),
                       re.sub(r"\s+", " ", frag).strip(), przod, tyl, span))
        zajete.append(span)

    for m in KOMENTARZ.finditer(t):
        przod = m.group(1).upper()
        for poz in POZYCJA_KOMENTARZA.finditer(m.group(2)):
            dodaj(przod, PODLOZA[poz.group(1)], poz.group(2),
                  f"{przod} — {poz.group(0)}", (m.start(), m.end()))

    def wolne(span):
        return not any(a <= span[0] < b for a, b in zajete)

    for m in FORMY[0].finditer(t):
        if wolne(m.span()):
            dodaj(hex_barwy(m.group(1)), PODLOZA[m.group(2).lower()], m.group(3), m.group(0), m.span())
    for m in FORMY[1].finditer(t):
        if wolne(m.span()):
            przod = hex_barwy(m.group(1))
            dodaj(przod, PODLOZA[m.group(3).lower()], m.group(2), m.group(0), m.span())
            dalej = CIAG.match(t, m.end() + 1) or CIAG.search(t, m.end(), m.end() + 40)
            if dalej:
                dodaj(przod, PODLOZA[dalej.group(2).lower()], dalej.group(1),
                      f"{m.group(1)} {dalej.group(0)}", dalej.span())
    return wyniki


def kontrasty_w_dokumencie(t):
    return [w[:5] for w in _cytaty(t)]


def nierozpoznane(t):
    """Cytaty stosunku przy nazwie podłoża, których żadna forma nie objęła.

    Zwraca fragmenty, nie liczbę: nierozpoznany cytat to miejsce do poprawienia
    w tekście (barwa bez stopnia, zaimek „na nim”), a nie luka do przemilczenia."""
    objete = [span for _, _, _, _, _, span in _cytaty(t)]
    poza = []
    for m in re.finditer(rf"(?:{STOSUNEK})\s*:\s*1", t):
        if m.group(0).split(":")[0].strip() in PROGI:
            continue
        przed, po = t[max(0, m.start() - 46):m.start()], t[m.end():m.end() + 34]
        if not re.search(rf"na\s+(?:{PODLOZE})|na nim|pod (?:nim|bielą)", przed + " ⌁ " + po):
            continue
        if any(a <= m.start() < b for a, b in objete):
            continue
        poza.append(re.sub(r"\s+", " ", przed[-46:] + m.group(0) + po).strip())
    return poza


# Liczebniki, które muszą zgadzać się co do słowa.
SLOWNE = [
    ("pozycji paska górnego", ["13 pozycji", "trzynaście pozycji", "Trzynaście pozycji"]),
]


# Kontrola, która w wydaniu nie znajduje nic, milczy tak samo jak kontrola,
# która wszystko przepuściła — dlatego szuka dokumentów w obu układach.
def dokumenty():
    # z argumentami sprawdzamy wskazane pliki — także spoza pakietu, np. tekę
    # prezentacyjną, która cytuje te same pomiary, a leży poza drzewem rozdziałów
    wskazane = [pathlib.Path(a) for a in sys.argv[1:] if a.endswith(".html")]
    if wskazane:
        yield from (f for f in wskazane if f.is_file())
        return
    # w wydaniu teka leży już w tomie zerowym — dokładamy ją tylko w katalogu roboczym
    teka = KORZEN.parent / "teka-projektowa-ekancelaria.html"
    if KORZEN == K and teka.is_file():
        yield teka
    for f in sorted(KORZEN.rglob("*.html")):
        wzgledna = f.relative_to(KORZEN)
        if len(wzgledna.parts) < 2 or POMIJANE & set(wzgledna.parts):
            continue
        yield f


def deklaracje(tekst):
    """Wartości, które dokument świadomie przytacza mimo wycofania."""
    return {m.strip() for m in re.findall(
        r'<meta\s+name="wycofane"\s+content="([^"]*)"', tekst)}


def sprawdz():
    uwagi = []
    for f in dokumenty():
        t = f.read_text(encoding="utf-8", errors="ignore")
        zadeklarowane = deklaracje(t)
        try:
            nazwa = str(f.relative_to(KORZEN))
        except ValueError:
            nazwa = str(f)

        for fakt in FAKTY:
            for trafienie in fakt["wzor"].finditer(t):
                znalezione = trafienie.group(0).strip()
                if any(d in znalezione or znalezione in d for d in zadeklarowane):
                    continue
                uwagi.append({"plik": nazwa, "fakt": fakt["nazwa"],
                              "znaleziono": znalezione, "obowiazuje": fakt["wartosc"],
                              "zrodlo": fakt["zrodlo"]})

        for cytat, policzony, fragment, przod, tyl in kontrasty_w_dokumencie(t):
            if abs(cytat - policzony) <= 0.011:
                continue
            if any(d in fragment for d in zadeklarowane):
                continue
            uwagi.append({"plik": nazwa, "fakt": f"kontrast {przod} na {tyl}",
                          "znaleziono": fragment, "obowiazuje": f"{policzony:.2f} : 1".replace(".", ","),
                          "zrodlo": "przeliczenie z palety (tokeny/tokeny.json)"})

        for frag in nierozpoznane(t):
            uwagi.append({"plik": nazwa, "fakt": "stosunek bez wskazanej pary barw",
                          "znaleziono": frag, "obowiazuje": "nazwij obie barwy przy liczbie",
                          "zrodlo": "zasada: stosunek kontrastu bez pary nie jest pomiarem"})
    return uwagi


def pokrycie():
    """Ile dokumentów w ogóle cytuje któryś ze wspólnych liczebników."""
    ile = 0
    for f in dokumenty():
        t = f.read_text(encoding="utf-8", errors="ignore")
        if any(w in t for _, warianty in SLOWNE for w in warianty) or ": 1" in t:
            ile += 1
    return ile


if __name__ == "__main__":
    u = sprawdz()
    ile = len(list(dokumenty()))
    cytatow = sum(len(kontrasty_w_dokumencie(f.read_text(encoding="utf-8", errors="ignore")))
                  for f in dokumenty())
    print(f"spójność liczb: {ile} dokumentów, {pokrycie()} cytuje wspólne pomiary")
    print(f"  cytatów kontrastu przeliczonych z palety: {cytatow}")
    print(f"  uwag: {len(u)}")
    print(f"PODSUMOWANIE: {ile} dokumentów, {cytatow} cytatów kontrastu, {len(u)} uwag")
    for x in u:
        print(f"  ✗ {x['plik']}")
        print(f"      {x['fakt']}: znaleziono „{x['znaleziono']}”, obowiązuje „{x['obowiazuje']}”")
        print(f"      źródło: {x['zrodlo']}")
    sys.exit(1 if u else 0)
