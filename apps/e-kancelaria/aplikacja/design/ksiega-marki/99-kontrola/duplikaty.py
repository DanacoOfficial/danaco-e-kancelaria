# -*- coding: utf-8 -*-
"""Kontrola: żaden plik pakietu nie leży pod dwiema nazwami.

Powód jest z doświadczenia, nie z teorii. Dwie kopie tego samego pliku nie
rozjeżdżają się w dniu, w którym powstają — rozjeżdżają się miesiąc później,
gdy ktoś poprawi jedną. Tak zniknęła poprawka w tokenach makiety odniesienia
i tak zostały dwa obrazy podpisu pod dwiema nazwami po zmianie konwencji.

Kontrola liczy sumę treści każdego pliku i przerywa scalenie, gdy ta sama suma
pojawia się pod różnymi ścieżkami. Wyjątki nie są uciszane w skrypcie — leżą
w duplikaty-dopuszczone.json razem z powodem, dla którego kopia jest konieczna.
"""
import hashlib, json, pathlib, sys
from collections import defaultdict

K = pathlib.Path(__file__).resolve().parent
KORZEN = K if (K / "00-czytaj-to-najpierw").is_dir() else (
    K.parent if (K.parent / "00-czytaj-to-najpierw").is_dir() else K)
ODSTEPSTWA = K / "duplikaty-dopuszczone.json"

POMIN_KATALOGI = {"__pycache__", ".git", "node_modules", "vendor"}
# puste pliki i drobne stałe (np. plik znacznikowy) mają prawo się powtarzać
PROG_BAJTOW = 64


def wczytaj_odstepstwa():
    if not ODSTEPSTWA.exists():
        return {}
    dane = json.loads(ODSTEPSTWA.read_text(encoding="utf-8"))
    return {frozenset(w["pliki"]): w["powod"] for w in dane.get("odstepstwa", [])}


def zbierz():
    wg_sumy = defaultdict(list)
    for plik in sorted(KORZEN.rglob("*")):
        if not plik.is_file() or POMIN_KATALOGI & set(plik.parts):
            continue
        if plik.name == ODSTEPSTWA.name:
            continue
        dane = plik.read_bytes()
        if len(dane) < PROG_BAJTOW:
            continue
        wg_sumy[hashlib.sha256(dane).hexdigest()].append(
            str(plik.relative_to(KORZEN)).replace("\\", "/"))
    return wg_sumy


if __name__ == "__main__":
    odstepstwa = wczytaj_odstepstwa()
    grupy = [sorted(p) for p in zbierz().values() if len(p) > 1]
    zadeklarowane, uwagi = [], []
    for g in grupy:
        (zadeklarowane if frozenset(g) in odstepstwa else uwagi).append(g)

    print(f"duplikaty treści · {KORZEN}")
    for g in zadeklarowane:
        print(f"  · {' = '.join(g)}")
        print(f"      odstępstwo: {odstepstwa[frozenset(g)]}")
    for g in uwagi:
        print(f"  ✗ ta sama treść pod {len(g)} nazwami:")
        for p in g:
            print(f"      {p}")
    print(f"PODSUMOWANIE: {len(zadeklarowane)} odstępstw zadeklarowanych, "
          f"{len(uwagi)} niezadeklarowanych duplikatów")
    sys.exit(1 if uwagi else 0)
