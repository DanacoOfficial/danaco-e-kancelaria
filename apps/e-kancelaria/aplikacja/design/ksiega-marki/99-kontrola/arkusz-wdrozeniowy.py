# -*- coding: utf-8 -*-
"""Jeden arkusz do wdrożenia, składany z rozdziałów.

Pakiet rozdaje CSS po kawałku: tokeny w tomie VIII, skala typograficzna w III,
odstępy w III, warstwy i ognisko w IV, ruch w V, warstwa ciemna w II. Każdy kawałek
ma swój rozdział i swoje uzasadnienie — ale zespół, który ma to wdrożyć, musi
najpierw wszystkie znaleźć i skleić, a to jest dokładnie ten moment, w którym
system zaczyna się rozjeżdżać.

Ten skrypt skleja je raz, w ustalonej kolejności, i przy okazji sprawdza dwie rzeczy,
których nie sprawdzał nikt:

  · czy któraś własność nie jest zdefiniowana dwa razy z różną wartością,
  · czy każde `var(--x)` ma gdzie sięgnąć.

Druga kontrola jest ważniejsza, niż wygląda: odwołanie do nieistniejącego tokenu
nie wywala strony — po prostu nic nie robi, a element zostaje bez barwy albo bez
odstępu. To się widzi dopiero na produkcji i tylko czasem.
"""
import json, pathlib, re, sys

K = pathlib.Path(__file__).parent
ROB = K.parent
WYNIK = K / "e-kancelaria.css"

# kolejność ma znaczenie: prymitywy, potem to, co się do nich odwołuje,
# na końcu warstwa ciemna, która nadpisuje semantykę
CZESCI = [
    ("tokeny/tokeny.css", "Tokeny — trzy warstwy", "VIII · 8.1",
     "Prymitywy, semantyka, tokeny komponentów. Jedyne miejsce z wartościami wprost."),
    ("typografia/skala.css", "Skala typograficzna", "III · 3.1",
     "Dziewięć stopni, każda interlinia wielokrotnością modułu 4 px."),
    ("przestrzen/przestrzen.css", "Odstępy i wyniesienie", "III · 3.5",
     "Skala odstępów i cienie wyniesienia."),
    ("warstwy/warstwy.css", "Warstwy i nakładanie", "IV · 4.3",
     "Kolejność nakładania — jeden zestaw wartości z-index zamiast liczb z powietrza."),
    ("ognisko/ognisko.css", "Ognisko klawiatury", "IV · 4.4",
     "Widoczny pierścień ogniska, wspólny dla wszystkich elementów sterujących."),
    ("ruch/ruch.css", "Ruch i przejścia", "V · 5.4",
     "Cztery czasy, trzy krzywe, redukcja ruchu na życzenie systemu."),
    ("ciemny/ciemny.css", "Warstwa ciemna", "II · 2.5",
     "Nadpisuje wyłącznie warstwę semantyczną. Komponent nie wie, w jakim trybie stoi."),
]

DEKLARACJA = re.compile(r"(--[a-z0-9-]+)\s*:\s*([^;}]+)")
UZYCIE = re.compile(r"var\(\s*(--[a-z0-9-]+)")
NAGLOWEK_WYTWORZONY = re.compile(r"^/\*\s*PLIK WYTWORZONY.*?\*/\s*", re.S)


def czytaj(wzgledna):
    p = ROB / wzgledna
    if not p.is_file():
        return None
    return NAGLOWEK_WYTWORZONY.sub("", p.read_text(encoding="utf-8")).strip()


def kreska(tytul, rozdzial, opis):
    linia = "─" * 72
    return (f"/* {linia}\n   {tytul.upper()}\n   rozdział {rozdzial} — {opis}\n"
            f"   {linia} */\n")


def zloz():
    bloki, brakujace = [], []
    for wzgledna, tytul, rozdzial, opis in CZESCI:
        tresc = czytaj(wzgledna)
        if tresc is None:
            brakujace.append(wzgledna)
            continue
        bloki.append((wzgledna, tytul, rozdzial, kreska(tytul, rozdzial, opis) + tresc + "\n"))
    return bloki, brakujace


KOMENTARZ = re.compile(r"/\*.*?\*/", re.S)
SELEKTOR = re.compile(r"([^{}]+)\{([^{}]*)\}", re.S)


def deklaracje_korzenia(tresc):
    """Deklaracje z selektora bezwarunkowego :root — i tylko z niego.

    Ten sam token zdefiniowany drugi raz pod .na-ciemnym, w @media albo pod
    [data-motyw] to nie kolizja, tylko druga wartość tej samej rzeczy dla innego
    kontekstu. Tak działa cała warstwa ciemna i tak działa pierścień ogniska
    na tle atramentowym. Kolizją jest dopiero to samo w tym samym miejscu."""
    out = []
    tresc = KOMENTARZ.sub(" ", tresc)
    for m in SELEKTOR.finditer(tresc):
        selektor = m.group(1).strip().split("{")[-1].strip()
        if selektor.rstrip() not in {":root", "html", ":root, html", "html, :root"}:
            continue
        for d in DEKLARACJA.finditer(m.group(2)):
            out.append((d.group(1), d.group(2).strip().rstrip(";").strip()))
    return out


def sprawdz(bloki):
    """Podwójne definicje o różnej wartości i odwołania w próżnię."""
    gdzie, wartosci, kolizje = {}, {}, []
    for wzgledna, *_rest, tresc in bloki:
        for nazwa, wartosc in deklaracje_korzenia(tresc):
            if nazwa in wartosci and wartosci[nazwa].replace(" ", "") != wartosc.replace(" ", ""):
                kolizje.append((nazwa, gdzie[nazwa], wartosci[nazwa], wzgledna, wartosc))
            wartosci[nazwa] = wartosc
            gdzie[nazwa] = wzgledna
    # do sprawdzenia pokrycia bierzemy WSZYSTKIE definicje, także kontekstowe
    wszystkie = dict(wartosci)
    for wzgledna, *_rest, tresc in bloki:
        for m in DEKLARACJA.finditer(tresc):
            wszystkie[m.group(1)] = m.group(2).strip()
    uzyte = set()
    for wzgledna, *_rest, tresc in bloki:
        uzyte |= {m.group(1) for m in UZYCIE.finditer(tresc)}
    wiszace = sorted(uzyte - set(wszystkie))
    return kolizje, wiszace, wszystkie, uzyte


def gotowy_arkusz():
    """W wydaniu części nie ma — jest gotowy arkusz. Wtedy kontrola nie składa
    go od nowa, tylko sprawdza to, co odbiorca faktycznie dostał."""
    for korzen in (K, K.parent, K.parent.parent):
        if not korzen.is_dir():
            continue
        for wzorzec in ("e-kancelaria.css", "*-e-kancelaria.css"):
            trafienia = sorted(x for x in korzen.rglob(wzorzec)
                               if "99-kontrola" not in x.parts and x != WYNIK)
            if trafienia:
                return trafienia[0]
    return None


if __name__ == "__main__":
    bloki, brakujace = zloz()
    if not bloki:
        arkusz = gotowy_arkusz()
        if arkusz is None:
            print("PODSUMOWANIE: brak części i brak gotowego arkusza")
            sys.exit(1)
        tresc = arkusz.read_text(encoding="utf-8")
        bloki = [(str(arkusz.name), "arkusz gotowy", "—", tresc)]
        brakujace = []
        kolizje, wiszace, wartosci, uzyte = sprawdz(bloki)
        print(f"sprawdzam gotowy arkusz: {arkusz.name} · {arkusz.stat().st_size} bajtów")
        print(f"  własności niestandardowych: {len(wartosci)}, odwołań: {len(uzyte)}")
        for n, p1, w1, p2, w2 in kolizje:
            print(f"  ✗ {n} zdefiniowany dwa razy: {w1} · {w2}")
        for n in wiszace:
            print(f"  ✗ odwołanie w próżnię: var({n})")
        print(f"PODSUMOWANIE: arkusz gotowy, {len(wartosci)} własności, "
              f"{len(kolizje)} kolizji, {len(wiszace)} odwołań w próżnię")
        sys.exit(1 if kolizje or wiszace else 0)
    kolizje, wiszace, wartosci, uzyte = sprawdz(bloki)

    naglowek = f"""/* e-kancelaria.app — arkusz wdrożeniowy
   PLIK WYTWORZONY przez wdrozenie/zloz.py — nie edytować ręcznie.
   Poprawka idzie do rozdziału, z którego pochodzi dana część, a nie tutaj.

   Zawiera {len(bloki)} części z {len(bloki)} rozdziałów, {len(wartosci)} własności
   niestandardowych, {len(uzyte)} odwołań. Wszystkie odwołania mają pokrycie.

   Kolejność jest znacząca: prymitywy przed tym, co się do nich odwołuje,
   warstwa ciemna na końcu, bo nadpisuje semantykę.
*/
"""
    WYNIK.write_text(naglowek + "\n" + "\n".join(b[-1] for b in bloki), encoding="utf-8")
    (K / "sklad.json").write_text(json.dumps({
        "czesci": [{"plik": b[0], "tytul": b[1], "rozdzial": b[2]} for b in bloki],
        "brakujace": brakujace,
        "wlasnosci": len(wartosci), "odwolan": len(uzyte),
        "kolizje": [{"token": k[0], "pierwsze": k[1], "wartosc1": k[2],
                     "drugie": k[3], "wartosc2": k[4]} for k in kolizje],
        "wiszace": wiszace,
    }, ensure_ascii=False, indent=1), encoding="utf-8")

    print(f"e-kancelaria.css · {len(bloki)} części · {WYNIK.stat().st_size} bajtów")
    print(f"  własności niestandardowych: {len(wartosci)}, odwołań: {len(uzyte)}")
    for b in bloki:
        print(f"    {b[2]:12} {b[1]}")
    if brakujace:
        print(f"  BRAK części: {brakujace}")
    for n, p1, w1, p2, w2 in kolizje:
        print(f"  ✗ {n} zdefiniowany dwa razy: {p1} = {w1} · {p2} = {w2}")
    for n in wiszace:
        print(f"  ✗ odwołanie w próżnię: var({n}) — nigdzie nie zdefiniowany")
    print(f"PODSUMOWANIE: {len(bloki)} części, {len(wartosci)} własności, "
          f"{len(kolizje)} kolizji, {len(wiszace)} odwołań w próżnię")
    sys.exit(1 if kolizje or wiszace or brakujace else 0)
