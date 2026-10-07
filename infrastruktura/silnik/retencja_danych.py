#!/usr/bin/env python3
"""Retencja danych silnika analiz (BEZ-2, RODO: ograniczenie przechowywania).

Usuwa kopie robocze spraw klientów starsze niż SILNIK_RETENCJA_DNI (domyślnie 30):
  * wyniki/*.json              pełne zadanie i odpowiedź silnika (system zapisu to D1 Workera),
  * przebiegi/*                dzienniki zdarzeń biegów CLI,
  * crs/sprawy/*               katalogi spraw wtyczki Danaco Core CRS.
Nie dotyka profili kont Claude, crs/venv ani pamięci podręcznych. Wiek liczy się od najnowszej
zmiany w pliku albo drzewie katalogu. Dowiązania symboliczne są pomijane.
Bez --wykonaj tylko wypisuje, co by usunęła. Uruchamia ekancelaria-retencja.timer (raz na dobę).
"""

import os
import shutil
import sys
import time

KORZEN = os.environ.get("SILNIK_DANE", "/var/lib/ekancelaria-silnik")
OBJETE = ("wyniki", "przebiegi", os.path.join("crs", "sprawy"))
DOMYSLNIE_DNI = 30


def najnowsza_zmiana(sciezka):
    """Najpóźniejszy mtime pliku albo całego drzewa katalogu (bez dowiązań)."""
    najnowsza = os.lstat(sciezka).st_mtime
    if os.path.isdir(sciezka) and not os.path.islink(sciezka):
        for katalog, podkatalogi, pliki in os.walk(sciezka):
            for nazwa in podkatalogi + pliki:
                try:
                    najnowsza = max(najnowsza, os.lstat(os.path.join(katalog, nazwa)).st_mtime)
                except OSError:
                    continue
    return najnowsza


def kandydaci(korzen, dni, teraz=None):
    """Ścieżki do usunięcia: wpisy pierwszego poziomu katalogów objętych retencją, starsze niż `dni`."""
    teraz = time.time() if teraz is None else teraz
    prog = teraz - dni * 86400
    wynik = []
    for podkatalog in OBJETE:
        baza = os.path.join(korzen, podkatalog)
        if not os.path.isdir(baza) or os.path.islink(baza):
            continue
        for wpis in sorted(os.listdir(baza)):
            sciezka = os.path.join(baza, wpis)
            if os.path.islink(sciezka):
                continue
            # Ochrona przed ucieczką poza katalog danych (np. nazwa z ukośnikami po wcześniejszym błędzie).
            if os.path.dirname(os.path.realpath(sciezka)) != os.path.realpath(baza):
                continue
            try:
                if najnowsza_zmiana(sciezka) < prog:
                    wynik.append(sciezka)
            except OSError:
                continue
    return wynik


def usun(sciezka):
    if os.path.isdir(sciezka) and not os.path.islink(sciezka):
        shutil.rmtree(sciezka)
    else:
        os.remove(sciezka)


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    wykonaj = "--wykonaj" in argv
    dni = int(os.environ.get("SILNIK_RETENCJA_DNI", DOMYSLNIE_DNI))
    if dni < 7:
        print(f"retencja: SILNIK_RETENCJA_DNI={dni} jest zbyt krótkie (minimum 7)", file=sys.stderr)
        return 2
    lista = kandydaci(KORZEN, dni)
    for sciezka in lista:
        if wykonaj:
            usun(sciezka)
        print(("usunięto " if wykonaj else "do usunięcia ") + sciezka)
    print(f"retencja: {len(lista)} wpisów starszych niż {dni} dni" + ("" if wykonaj else " (bez --wykonaj: nic nie usunięto)"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
