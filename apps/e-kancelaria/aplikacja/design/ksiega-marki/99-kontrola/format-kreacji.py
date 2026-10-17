# -*- coding: utf-8 -*-
"""Kontrola formatu kreacji reklamowych.

Kreacja to jedyny materiał w tym pakiecie, który odbiera automat, a nie człowiek.
Sieć displayowa nie patrzy na intencję, tylko na piksele i na wagę pliku — plik
nazwany „300x250”, który ma 600 x 500 px, zostaje odrzucony bez komentarza.

Tak właśnie było: eksport robił zrzuty w podwójnej gęstości i nazywał je formatem
sieci. Wyglądało dobrze na ekranie i nie nadawało się do wysyłki.

Kontrola sprawdza trzy rzeczy na każdym pliku:
  · czy wymiar w pikselach zgadza się z nazwą (sufiks @2x oznacza podwojenie),
  · czy plik w formacie sieci mieści się w limicie wagi,
  · czy dla każdego formatu istnieje wersja do wysyłki, a nie tylko podgląd.
"""
import json, pathlib, re, struct, sys

K = pathlib.Path(__file__).parent
LIMIT = 150 * 1024
# Nazwa w wydaniu ma przedrostek tomu i rozdziału, a sufiks gęstości jest bez
# znaku @ — ten znak nie przechodzi przez normalizację nazw przy składaniu.
NAZWA = re.compile(r"(?P<kampania>[a-z0-9-]+?)-(?P<szer>\d+)x(?P<wys>\d+)(?P<dwa>-2x)?\.png$")


def katalog():
    for kandydat in (K / "out", K, K.parent / "07-komunikacja" / "pliki" / "out"):
        if kandydat.is_dir() and any(kandydat.glob("*.png")):
            return kandydat
    # w wydaniu pliki leżą pod przedrostkiem tomu
    for korzen in (K, K.parent, K.parent.parent):
        if not korzen.is_dir():
            continue
        trafienia = [p for p in korzen.rglob("*x*.png") if NAZWA.search(p.name)]
        if trafienia:
            return trafienia[0].parent
    return None


def wymiary(p):
    with open(p, "rb") as f:
        naglowek = f.read(33)
    if naglowek[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    return struct.unpack(">II", naglowek[16:24])


def sprawdz(kat):
    uwagi, formaty = [], {}
    for f in sorted(kat.glob("*.png")):
        m = NAZWA.search(f.name)
        if not m:
            continue                      # arkusz zbiorczy i inne pliki poglądowe
        szer, wys = int(m.group("szer")), int(m.group("wys"))
        podwojny = bool(m.group("dwa"))
        oczekiwane = (szer * 2, wys * 2) if podwojny else (szer, wys)
        w = wymiary(f)
        if w != oczekiwane:
            uwagi.append((f.name, f"wymiar {w[0]}x{w[1]} px, nazwa mówi "
                                  f"{oczekiwane[0]}x{oczekiwane[1]} px"))
        waga = f.stat().st_size
        if not podwojny and waga > LIMIT:
            uwagi.append((f.name, f"{waga // 1024} kB przy limicie {LIMIT // 1024} kB"))
        klucz = (m.group("kampania"), szer, wys)
        formaty.setdefault(klucz, set()).add("2x" if podwojny else "1x")
    for (kampania, szer, wys), gestosci in sorted(formaty.items()):
        if "1x" not in gestosci:
            uwagi.append((f"{kampania}-{szer}x{wys}",
                          "istnieje tylko podgląd 2x, brak pliku do wysyłki"))
    return uwagi, formaty



def _wynik(domyslny):
    """Katalog na plik wyniku. EK_WYNIK ustawia kontrola-scalenia.py, gdy kontrola bada wydanie —
    kontrola nie ma prawa dopisać niczego do gotowego pakietu."""
    import os, pathlib
    z = os.environ.get("EK_WYNIK")
    return pathlib.Path(z) if z else pathlib.Path(domyslny)

if __name__ == "__main__":
    kat = katalog()
    if kat is None:
        print("PODSUMOWANIE: nie znaleziono kreacji do sprawdzenia")
        sys.exit(0)
    uwagi, formaty = sprawdz(kat)
    plikow = len([f for f in kat.glob("*.png") if NAZWA.search(f.name)])
    print(f"format kreacji: {plikow} plików w {len(formaty)} formatach · {kat}")
    for nazwa, opis in uwagi:
        print(f"  ✗ {nazwa} — {opis}")
    (_wynik(K) / "format.json").write_text(json.dumps({
        "limit_bajtow": LIMIT, "plikow": plikow, "formatow": len(formaty),
        "uwagi": [{"plik": n, "opis": o} for n, o in uwagi],
    }, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"PODSUMOWANIE: {plikow} plików, {len(formaty)} formatów, {len(uwagi)} uwag")
    sys.exit(1 if uwagi else 0)
