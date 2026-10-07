#!/usr/bin/env python3
"""Strażnik CI: kanon schematu vault 2.2 MUSI być spójny między 3 plikami.

HUB żyje w osobnym drzewie (nie importuje danaco_most), więc stałe kanonu 2.2 są
SKOPIOWANE do sync_back.py / index_sprawy.py. Kanon źródłowy = danaco_most.skrzynka.
Każdy rozjazd albo brak kopii tych stałych = dryf K10 (sekcje pulpitu rozjeżdżają
się między producentem syncu/migracji a konsumentem). Ten skrypt wykrywa rozjazd
BEZ importu modułów (czysty AST — zero zależności, zero I/O na vaulcie).

KANON (która stała w których plikach):
  - VAULT_API_VERSION / VAULT_SCHEMA_WERSJA / VAULT_2_2_SEKCJE / VAULT_2_2_KLUCZE
        — kanon STRUKTURALNY, we WSZYSTKICH 3 (skrzynka, sync_back, index_sprawy).
  - POLA_SYNC_DO_SEKCJI_2_2 / POLA_SYNC
        — kanon SYNCU, w skrzynka + sync_back (index_sprawy robi migrację struktury,
          nie mapowanie pól, więc ich nie ma — i NIE powinien mieć).

Porównanie odporne na kolejność (istotny jest SKŁAD zbioru sekcji/pól/mapowań,
nie ich układ w źródle). VAULT_2_2_KLUCZE nie jest literałem
(`VAULT_2_2_SEKCJE + ("meta",)`) — porównywany po identyczności formuły (AST).

Exit 0 = spójne; exit 1 = rozjazd LUB brak wymaganej kopii; exit 2 = błąd środowiska.
Ścieżki: domyślnie wykrywane względem repo; nadpisanie 3 argumentami argv
(skrzynka.py sync_back.py index_sprawy.py).
"""
from __future__ import annotations

import ast
import sys
from pathlib import Path

# Stała -> krotka plików (po nazwie logicznej), w których MUSI wystąpić i być spójna.
KANON = {
    "VAULT_API_VERSION":       ("skrzynka", "sync_back", "index_sprawy"),
    "VAULT_SCHEMA_WERSJA":     ("skrzynka", "sync_back", "index_sprawy"),
    "VAULT_2_2_SEKCJE":        ("skrzynka", "sync_back", "index_sprawy"),
    "VAULT_2_2_KLUCZE":        ("skrzynka", "sync_back", "index_sprawy"),
    "POLA_SYNC_DO_SEKCJI_2_2": ("skrzynka", "sync_back"),
    "POLA_SYNC":               ("skrzynka", "sync_back"),
}


def _znajdz_pliki() -> dict:
    if len(sys.argv) >= 4:
        return {"skrzynka": Path(sys.argv[1]), "sync_back": Path(sys.argv[2]),
                "index_sprawy": Path(sys.argv[3])}
    root = None
    for kandydat in Path(__file__).resolve().parents:
        if (kandydat / "Danaco Core_CRS").is_dir() and (kandydat / "Danaco HUB").is_dir():
            root = kandydat
            break
    if root is None:
        # Layout pluginu (checkout samego pluginu): pelnego ukladu cross-repo
        # (siostrzany katalog "Danaco HUB" z sync_back.py / index_sprawy.py) NIE MA
        # — 2 z 3 porownywanych plikow zyja w osobnym repo HUB. Bez tego drzewa
        # kontrola dryfu jest bezprzedmiotowa: pomijamy ja czysto (exit 0), zamiast
        # zglaszac blad srodowiska (exit 2). Pelny checkout (z "Danaco HUB") lub
        # jawne 3 sciezki argv nadal wymuszaja pelna kontrole.
        print("OK - layout pluginu: kontrola cross-repo pominieta "
              "(pliki sync_back.py/index_sprawy.py poza pluginem).")
        sys.exit(0)
    return {
        "skrzynka": root / "Danaco Core_CRS" / "Danaco Core CRS - Plugin"
                    / "danaco-lexai-pro" / "danaco_most" / "skrzynka.py",
        "sync_back": root / "Danaco HUB" / "Danaco Core HUB" / "sync_back.py",
        "index_sprawy": root / "Danaco HUB" / "Danaco Core HUB" / "index_sprawy.py",
    }


def _wyciagnij_stale(sciezka: Path, nazwy) -> dict:
    """Bez importu: parsuj AST, weź module-level przypisania danych nazw.

    Wartość zapisana jako ('LIT', literal) gdy da się ast.literal_eval, inaczej
    ('EXPR', ast.dump) — dla wyrażeń (np. VAULT_2_2_KLUCZE)."""
    drzewo = ast.parse(sciezka.read_text(encoding="utf-8"), filename=str(sciezka))
    out: dict = {}
    for node in drzewo.body:
        if isinstance(node, ast.Assign):
            for cel in node.targets:
                if isinstance(cel, ast.Name) and cel.id in nazwy:
                    try:
                        out[cel.id] = ("LIT", ast.literal_eval(node.value))
                    except (ValueError, SyntaxError):
                        out[cel.id] = ("EXPR", ast.dump(node.value))
    return out


def _klucz_porownania(wartosc):
    """Kanoniczny, odporny-na-kolejność klucz do porównania składu."""
    kind, val = wartosc
    if kind == "EXPR":
        return ("EXPR", val)
    if isinstance(val, dict):
        return ("DICT", frozenset(val.items()))
    if isinstance(val, (list, tuple, set)):
        return ("SEQ", frozenset(val))
    return ("VAL", val)


def main() -> int:
    pliki = _znajdz_pliki()
    for nazwa, p in pliki.items():
        if not p.is_file():
            print(f"BLAD: brak pliku {nazwa}: {p}", file=sys.stderr)
            return 2

    odczyt = {nazwa: _wyciagnij_stale(p, set(KANON)) for nazwa, p in pliki.items()}

    braki, rozjazdy = [], []
    for stala, oczekiwane in KANON.items():
        nieobecne = [n for n in oczekiwane if stala not in odczyt[n]]
        if nieobecne:
            braki.append((stala, nieobecne))
            continue
        klucze = {n: _klucz_porownania(odczyt[n][stala]) for n in oczekiwane}
        if len({repr(k) for k in klucze.values()}) != 1:
            rozjazdy.append((stala, {n: odczyt[n][stala][1] for n in oczekiwane}))

    if braki or rozjazdy:
        print("DRYF KANONU vault 2.2 (K10):", file=sys.stderr)
        for stala, nieobecne in braki:
            print(f"  - BRAK KOPII {stala}: brakuje w {', '.join(nieobecne)}", file=sys.stderr)
        for stala, wartosci in rozjazdy:
            print(f"  - ROZJAZD {stala}:", file=sys.stderr)
            for nazwa, v in wartosci.items():
                print(f"      {nazwa}: {v!r}", file=sys.stderr)
        print("\nNapraw: wyrownaj stale do kanonu zrodlowego (danaco_most.skrzynka).", file=sys.stderr)
        return 1

    laczna = ", ".join(KANON)
    print(f"OK - kanon vault 2.2 spojny w {len(pliki)} plikach. Sprawdzono: {laczna}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
