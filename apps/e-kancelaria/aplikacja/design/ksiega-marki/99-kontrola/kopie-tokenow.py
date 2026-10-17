# -*- coding: utf-8 -*-
"""Kontrola kopii tokenów.

Powód jest konkretny. Makieta odniesienia miała własną kopię palety wklejoną
w arkusz, a obok leżał drugi plik tokeny.css. Obie kopie zostały zrobione przed
poprawką tła przycisku po najechaniu — i obie ją cofnęły. Dokument, który ma być
wzorcem wdrożenia, pokazywał więc stan sprzed naprawy, a kontrola kontrastu tego
nie widziała, bo stanu najechania nie da się zmierzyć na statycznej stronie.

Kopia pliku tokenów jest gorsza niż brak tokenów: wygląda na zgodną z systemem
i cicho się od niego oddala. Ta kontrola szuka każdego miejsca, które definiuje
token palety u siebie, zamiast sięgnąć do jednego źródła.
"""
import json, pathlib, re, sys

K = pathlib.Path(__file__).parent


def _korzen():
    """Korzeń drzewa do przeszukania: katalog roboczy albo gotowe wydanie."""
    for kandydat in (K, K.parent, K.parent.parent, K.parent.parent.parent):
        if kandydat.is_dir() and (kandydat / "00-czytaj-to-najpierw").is_dir():
            return kandydat
    return K.parent


def _znajdz(nazwa):
    korzen = _korzen()
    for wzorzec in (nazwa, f"*-{nazwa}"):
        t = sorted(x for x in korzen.rglob(wzorzec) if "99-kontrola" not in x.parts)
        if t:
            return t[0]
    raise SystemExit(f"nie znaleziono kanonu tokenów: {nazwa} (szukane od {korzen})")


ROB = _korzen()
KANON = _znajdz("tokeny.css")
POMIJANE = {"node_modules", "__pycache__", "out"}
# Rozdział o tokenach z natury pokazuje ich wartości; wzorzec ładowania cytuje
# fragment kodu zastanego. Oba deklarują to nazwą pliku, nie wyjątkiem w kontroli.
WOLNO_DEFINIOWAC = {"tokeny/tokeny.css", "tokeny/tokeny.json"}

DEKLARACJA = re.compile(r"(--[a-z0-9-]+)\s*:\s*([^;}\n]+)")
# Plik wytworzony tym samym przebiegiem co kanon nie jest kopią w złym sensie —
# nie da się go rozjechać, bo powstaje na nowo przy każdej zmianie skali.
ZNACZNIK = "PLIK WYTWORZONY"
# nazwy warstwy prymitywnej — po nich poznajemy kopię palety, a nie własny token układu
PRYMITYWY = re.compile(r"^--(zielen|zloto|neutral|sygnal|przestrzen|promien|czas|krzywa|apla)-")


ARKUSZ_W_HTML = re.compile(r"<style[^>]*>(.*?)</style>", re.S | re.I)
KOMENTARZ = re.compile(r"/\*.*?\*/", re.S)
SELEKTOR = re.compile(r"([^{}]+)\{([^{}]*)\}", re.S)
KORZEN_SELEKTORY = {":root", "html", ":root, html", "html, :root"}


def deklaracje(tekst, html=False):
    """W HTML liczą się wyłącznie deklaracje z arkusza stylów.

    Token wypisany w rysunku albo w przykładzie kodu jest treścią rozdziału, a nie
    definicją — pierwsza wersja tej kontroli brała podpisy z tablicy prezentacyjnej
    za rozjechaną kopię palety."""
    if html:
        tekst = "\n".join(ARKUSZ_W_HTML.findall(tekst))
    # Liczy się wyłącznie selektor bezwarunkowy. Token zdefiniowany drugi raz
    # w @media, pod [data-motyw] albo w klasie kontekstowej to druga wartość tej
    # samej rzeczy dla innego stanu — tak działa warstwa ciemna i tak działa
    # pierścień ogniska na tle atramentowym.
    out = {}
    tekst = KOMENTARZ.sub(" ", tekst)
    for m in SELEKTOR.finditer(tekst):
        selektor = m.group(1).strip().split("{")[-1].strip()
        if selektor not in KORZEN_SELEKTORY:
            continue
        for d in DEKLARACJA.finditer(m.group(2)):
            out[d.group(1)] = d.group(2).strip()
    return out


def kanon():
    return deklaracje(KANON.read_text(encoding="utf-8"))


def pliki():
    for f in sorted(ROB.rglob("*")):
        if not f.is_file() or f.suffix not in {".css", ".html"}:
            continue
        if POMIJANE & set(f.parts):
            continue
        wzgledna = str(f.relative_to(ROB)).replace("\\", "/")
        if wzgledna in WOLNO_DEFINIOWAC or f.resolve() == KANON.resolve():
            continue
        yield f, wzgledna


def sprawdz():
    K_ = kanon()
    kopie, wytworzone, fragmenty = [], [], []
    for f, nazwa in pliki():
        t = f.read_text(encoding="utf-8", errors="ignore")
        wytworzony = ZNACZNIK in t[:400]
        d = deklaracje(t, html=f.suffix == ".html")
        prymitywy = {n: v for n, v in d.items() if PRYMITYWY.match(n)}
        if len(prymitywy) < 5:            # kilka własnych zmiennych to nie kopia palety
            continue
        wspolne = set(K_) & set(d)
        def norm(v):
            # białe znaki w zapisie krzywej to nie rozbieżność wartości
            return v.rstrip(";").strip().upper().replace(" ", "")

        rozne = sorted(n for n in wspolne if norm(K_[n]) != norm(d[n]))
        # Rozdział, który publikuje własny wycinek skali (odstępy, ruch), nie jest
        # kopią palety, dopóki żadna wartość się nie różni. Rozróżniamy trzy stany,
        # bo tylko trzeci jest usterką: wytworzone, wycinek zgodny, kopia rozbieżna.
        wycinek = len(prymitywy) <= 12
        gdzie = (wytworzone if wytworzony and not rozne
                 else fragmenty if wycinek and not rozne else kopie)
        gdzie.append({
            "plik": nazwa, "wytworzony": wytworzony, "deklaracji": len(d), "prymitywow": len(prymitywy),
            "wspolnych_z_kanonem": len(wspolne),
            "rozbieznych": rozne,
            "brakujacych": sorted(set(K_) - set(d)),
        })
    return kopie, wytworzone, fragmenty



def _wynik(domyslny):
    """Katalog na plik wyniku. EK_WYNIK ustawia kontrola-scalenia.py, gdy kontrola bada wydanie —
    kontrola nie ma prawa dopisać niczego do gotowego pakietu."""
    import os, pathlib
    z = os.environ.get("EK_WYNIK")
    return pathlib.Path(z) if z else pathlib.Path(domyslny)

if __name__ == "__main__":
    kopie, wytworzone, fragmenty = sprawdz()
    print(f"pliki z tokenami: {len(kopie) + len(wytworzone) + len(fragmenty)} — "
          f"wytworzonych {len(wytworzone)}, wycinków zgodnych {len(fragmenty)}, "
          f"kopii rozbieżnych {len(kopie)}")
    for w in wytworzone:
        print(f"  ✓ {w['plik']} — wytworzony, zgodny z kanonem")
    for w in fragmenty:
        print(f"  · {w['plik']} — wycinek skali ({w['prymitywow']} tokenów), zgodny")
    for k in kopie:
        print(f"  ✗ {k['plik']} — {k['prymitywow']} tokenów prymitywnych, "
              f"{len(k['rozbieznych'])} rozbieżnych, {len(k['brakujacych'])} brakujących")
        for n in k["rozbieznych"][:6]:
            print(f"      {n}")
    (_wynik(K) / "kopie.json").write_text(
        json.dumps({"kopie": kopie, "wytworzone": wytworzone, "fragmenty": fragmenty},
                   ensure_ascii=False, indent=1),
        encoding="utf-8")
    print(f"PODSUMOWANIE: {len(wytworzone)} wytworzonych, {len(fragmenty)} wycinków, "
          f"{len(kopie)} kopii rozbieżnych")
    sys.exit(1 if kopie else 0)
