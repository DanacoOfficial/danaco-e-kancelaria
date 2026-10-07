#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Danaco LEX — weryfikator integralności i stanu pakietu bazy
===========================================================

Pakiet bazy prawnej dostarczany jest gotowy. Ten skrypt pilnuje jego integralności:
porównuje sumy kontrolne SHA-256 i rozmiary wszystkich plików pakietu z `MANIFEST.json`,
sprawdza obecność bazy `lex.db`, a na żądanie wypisuje stan zawartości (liczby rekordów
liczone wprost z SQLite — bez zależności od warstwy pojęciowej).

Tryby:
    python3 verify_lex.py                # weryfikacja integralności (domyślny)
    python3 verify_lex.py --stan         # liczby rekordów bazy (sanity)
    python3 verify_lex.py --aktualizuj   # przelicza i zapisuje MANIFEST.json

Kod wyjścia: 0 = integralność OK / brak driftu; 1 = wykryto drift lub brak pliku.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sqlite3
import sys
from datetime import date
from pathlib import Path

# Wymuszenie UTF-8 na wyjsciu — raport zawiera znaki spoza cp1250 (→, §, znaki PL).
# Bez tego skrypt wywala sie UnicodeEncodeError na konsoli Windows (cp1250) i zwraca RC=1.
for _strumien in (sys.stdout, sys.stderr):
    try:
        _strumien.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
    except (AttributeError, ValueError):
        pass

_TU = Path(__file__).resolve().parent
MANIFEST = _TU / "MANIFEST.json"
DB = _TU / "lex.db"

# Pliki nieśledzone: manifest oraz SAM WERYFIKATOR (pułapka samo-odniesienia —
# każda edycja verify_lex.py unieważniałaby jego własny wpis; weryfikator nie hashuje siebie).
# lex.db.xz — skompresowany DUPLIKAT bazy (wariant paczki .plugin; generowany, poza gitem);
# integralność gwarantuje hash lex.db PO rozpakowaniu, więc archiwum nie wchodzi do manifestu.
_POMIN = {"MANIFEST.json", "verify_lex.py", "lex.db.xz"}
_POMIN_WZORCE = ("__pycache__", ".pyc", ".tmp")

# Tabele bazy istotne dla sanity (nazwa → opis krótki).
_TABELE_STANU = [
    ("akty", "akty (kodeksy i ustawy)"),
    ("artykuly", "jednostki redakcyjne (art./§)"),
    ("orzeczenia", "orzeczenia"),
    ("orzeczenie_przepisy", "powiązania orzeczenie→przepis"),
    ("komentarze", "komentarze doktrynalne"),
    ("linie", "linie orzecznicze"),
    ("semantyka_wektory", "wektory pojęciowe"),
]


def _sledzone() -> list[Path]:
    """Wszystkie pliki pakietu poza manifestem i artefaktami roboczymi."""
    out = []
    for p in sorted(_TU.iterdir()):
        if not p.is_file():
            continue
        if p.name in _POMIN or any(w in p.name for w in _POMIN_WZORCE):
            continue
        out.append(p)
    return out


def _klasa(nazwa: str) -> str:
    """Klasa pliku pakietu: 'kod' (.py) · 'dane' (lex.db) · 'doki' (.md) · 'inne'."""
    if nazwa.endswith(".py"):
        return "kod"
    if nazwa == "lex.db":
        return "dane"
    if nazwa.endswith(".md"):
        return "doki"
    return "inne"


def _w_zakresie(nazwa: str, zakres: str) -> bool:
    """
    Zakres weryfikacji integralności:
      • kod_dane — pliki niezmienne produktu (kod + lex.db + inne); POMIJA dokumentację.
        To jest właściwy zakres BRAMKI TESTOWEJ: edycja prozy .md nie może czerwienić suite.
      • doki     — wyłącznie dokumentacja (.md) — raport pomocniczy, nie bramka.
      • wszystko — pełny pakiet (zakres wydaniowy/dystrybucyjny).
    """
    if zakres == "wszystko":
        return True
    if zakres == "doki":
        return _klasa(nazwa) == "doki"
    return _klasa(nazwa) != "doki"   # kod_dane


def _suma(p: Path) -> tuple[str, int]:
    b = p.read_bytes()
    return hashlib.sha256(b).hexdigest(), len(b)


def _wczytaj_manifest() -> dict:
    if not MANIFEST.exists():
        return {}
    return json.loads(MANIFEST.read_text(encoding="utf-8"))


def weryfikuj(zakres: str = "wszystko") -> int:
    man = _wczytaj_manifest().get("pliki", {})
    if not man:
        print("MANIFEST.json: brak lub pusty — uruchom --aktualizuj.")
        return 1
    drift, ok = [], 0
    obecne = {p.name for p in _sledzone() if _w_zakresie(p.name, zakres)}
    for nazwa, meta in man.items():
        if nazwa in _POMIN or not _w_zakresie(nazwa, zakres):
            continue
        p = _TU / nazwa
        if not p.exists():
            drift.append(f"BRAK    {nazwa}")
            continue
        h, b = _suma(p)
        if h == meta.get("sha256") and b == meta.get("bajty"):
            ok += 1
        else:
            drift.append(f"DRIFT   {nazwa} (bajty {b} / man {meta.get('bajty')})")
    nieujete = sorted(obecne - set(man))
    for nazwa in nieujete:
        drift.append(f"NIEUJĘTY {nazwa} — w pakiecie, poza manifestem")
    if _w_zakresie("lex.db", zakres) and not DB.exists():
        drift.append("BRAK    lex.db — baza nie jest rozpakowana")
    print(f"Danaco LEX — integralność [{zakres}]: {ok} OK · {len(drift)} do uwagi")
    for d in drift:
        print("  " + d)
    if drift:
        print("→ rozbieżność. Po świadomej zmianie plików uruchom: python3 verify_lex.py --aktualizuj")
    return 0 if not drift else 1


def aktualizuj() -> int:
    stary = _wczytaj_manifest()
    pliki = {}
    for p in _sledzone():
        h, b = _suma(p)
        pliki[p.name] = {"sha256": h, "bajty": b}
    man = {
        "pakiet": stary.get("pakiet", "Danaco LEX"),
        "data": date.today().isoformat(),
        "uwaga": stary.get("uwaga", "Hashe biezacej zbudowanej bazy. lex.db uzywac z lokalnego fs."),
        "pliki": pliki,
    }
    MANIFEST.write_text(json.dumps(man, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"MANIFEST.json zaktualizowany: {len(pliki)} plików · data {man['data']}")
    return 0


def stan() -> int:
    if not DB.exists():
        print("lex.db nie istnieje — baza nierozpakowana.")
        return 1
    con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    try:
        print("Danaco LEX — stan bazy (liczby liczone z SQLite):")
        for tabela, opis in _TABELE_STANU:
            try:
                n = con.execute(f"SELECT COUNT(*) FROM {tabela}").fetchone()[0]
                print(f"  {n:>8}  {opis}")
            except sqlite3.Error:
                print(f"  {'—':>8}  {opis} (brak tabeli)")
    finally:
        con.close()
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="Weryfikator integralności i stanu pakietu Danaco LEX")
    ap.add_argument("--stan", action="store_true", help="wypisz liczby rekordów bazy")
    ap.add_argument("--aktualizuj", action="store_true", help="przelicz i zapisz MANIFEST.json")
    ap.add_argument("--zakres", choices=("kod_dane", "doki", "wszystko"), default="wszystko",
                    help="zakres weryfikacji: kod_dane (bramka testowa) · doki · wszystko (wydaniowy)")
    a = ap.parse_args()
    if a.aktualizuj:
        return aktualizuj()
    if a.stan:
        return stan()
    return weryfikuj(a.zakres)


if __name__ == "__main__":
    sys.exit(main())
