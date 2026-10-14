# -*- coding: utf-8 -*-
"""Kontrola pochodzenia liczb.

Cały pakiet stoi na pomiarach, ale pomiar bez daty jest twierdzeniem, nie pomiarem.
Za rok nikt nie odróżni „94 elementy z przejściem” sprzed przebudowy serwisu od
stanu po niej — a to jest różnica między księgą, którą da się sprawdzić, a księgą,
w którą trzeba wierzyć.

Kontrola sprawdza trzy rzeczy w każdym rozdziale, który ma plik pomiaru:
  · czy plik pomiaru podaje metodę i datę,
  · czy dokument pokazuje je czytelnikowi (metryczka pochodzenia),
  · czy data z pliku faktycznie stoi w dokumencie — a nie inna, przepisana ręcznie.

Trzecia jest tą, która wychwyci przyszły błąd: dokument zbudowany raz i poprawiany
ręcznie ma datę sprzed poprawki pomiaru.
"""
import json, pathlib, re, sys

K = pathlib.Path(__file__).parent
# „zrodla” pomijać nie wolno: w gotowym wydaniu wszystkie pliki pomiaru leżą
# właśnie tam. Kontrola, która w wydaniu widzi zero pomiarów, milczy tak samo
# jak ta, która wszystko przepuściła.
POMIJANE = {"node_modules", "__pycache__", "out"}
NAZWY_POMIARU = ("ustalenia.json", "pomiar.json", "wynik-kontrastu.json",
                 "geometria.json", "rytm.json", "inwentarz.json")
DATA = re.compile(r"\d{4}-\d{2}-\d{2}|\d{1,2}\s+\p{L}+\s+\d{4}"
                  .replace(r"\p{L}", "[a-ząćęłńóśźż]"), re.IGNORECASE)


def korzen():
    for kandydat in (K, K.parent, K.parent.parent):
        if kandydat.is_dir() and (kandydat / "00-czytaj-to-najpierw").is_dir():
            return kandydat
    return K


ROB = korzen()


def pliki_pomiaru():
    for f in sorted(ROB.rglob("*.json")):
        if POMIJANE & set(f.parts):
            continue
        if f.name in NAZWY_POMIARU or any(f.name.endswith("-" + n) for n in NAZWY_POMIARU):
            yield f


PRZEDROSTEK = re.compile(r"^(\d{2}-\d{2})-")


def dokument_obok(f):
    """Dokument tego rozdziału — nie pierwszy lepszy z tomu.

    W katalogu roboczym pomiar leży obok dokumentu. W wydaniu leży w zrodla/,
    a dokumentów w tomie jest kilkanaście — dlatego parujemy po przedrostku tomu
    i rozdziału. Bez tego kontrola przypisywała pomiar mediów społecznościowych
    do materiałów prasowych i zgłaszała dziesięć uwag, z których żadna nie była
    prawdziwa."""
    kandydaci = list(f.parent.glob("*.html"))
    if kandydaci:
        return kandydaci[0]
    if f.parent.name != "zrodla":
        return None
    dokumentacja = f.parent.parent / "dokumentacja"
    if not dokumentacja.is_dir():
        return None
    m = PRZEDROSTEK.match(f.name)
    if m:
        pasujace = sorted(dokumentacja.glob(f"{m.group(1)}-*.html"))
        if pasujace:
            return pasujace[0]
        return None                      # rozdział bez dokumentu — to inna usterka
    pozostale = sorted(dokumentacja.glob("*.html"))
    return pozostale[0] if pozostale else None


def sprawdz():
    uwagi, sprawdzonych = [], 0
    for f in pliki_pomiaru():
        try:
            d = json.loads(f.read_text(encoding="utf-8"))
        except Exception:
            continue
        if not isinstance(d, dict):
            continue
        metoda = str(d.get("metoda") or d.get("zrodlo") or d.get("pomiar") or "")
        if not metoda:
            continue                      # plik wyliczeniowy, nie pomiar zewnętrzny
        sprawdzonych += 1
        nazwa = str(f.relative_to(ROB))
        data = DATA.search(metoda)
        if not data:
            uwagi.append((nazwa, "pomiar bez daty w polu metoda"))
            continue
        dok = dokument_obok(f)
        if dok is None:
            uwagi.append((nazwa, "brak dokumentu, który by ten pomiar pokazywał"))
            continue
        t = dok.read_text(encoding="utf-8", errors="ignore")
        if 'class="metryczka"' not in t:
            uwagi.append((nazwa, f"{dok.name}: brak metryczki pochodzenia"))
        elif data.group(0) not in t:
            uwagi.append((nazwa, f"{dok.name}: data w dokumencie nie zgadza się z pomiarem"))
    return uwagi, sprawdzonych


if __name__ == "__main__":
    uwagi, ile = sprawdz()
    print(f"pochodzenie liczb: {ile} pomiarów zewnętrznych, {len(uwagi)} uwag")
    for plik, opis in uwagi:
        print(f"  ✗ {plik} — {opis}")
    print(f"PODSUMOWANIE: {ile} pomiarów, {len(uwagi)} bez widocznego pochodzenia")
    sys.exit(1 if uwagi else 0)
