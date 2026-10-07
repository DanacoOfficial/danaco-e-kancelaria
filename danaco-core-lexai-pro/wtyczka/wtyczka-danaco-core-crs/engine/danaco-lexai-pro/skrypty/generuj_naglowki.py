#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoGenerujNaglowki — mechaniczna migracja frontmattera na żelazny nagłówek
==============================================================================

Zamienia stary schemat frontmattera (`dokument:`/`opis:`/`wersja:`/`status:`)
na żelazny nagłówek (`name:`/`description:`/`version:`/`date:`/`mark:`).

Zakres zmiany — WYŁĄCZNIE etykiety pól:
  dokument:  -> name:         (wartość bez zmian)
  opis:      -> description:  (wartość, w tym blok `>-`, bez zmian)
  wersja:/status: -> usunięte, w ich miejsce version:/date:/mark: z kanonu
                     (.claude-plugin/plugin.json)

Skrypt NIE dotyka treści `description:`/`name:` ani reszty pliku (body) —
to pozostaje ręczną, jednoplikową weryfikacją merytoryczną.

Użycie:
    python3 skrypty/generuj_naglowki.py            # zapis
    python3 skrypty/generuj_naglowki.py --sprawdz   # tryb kontroli (bez zapisu)
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

_TU = Path(__file__).resolve()
_LEXAI = _TU.parents[1]
_ENGINE = _TU.parents[2]
_PLUGIN = _TU.parents[3]
_MANIFEST = _PLUGIN / ".claude-plugin" / "plugin.json"

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass

WYKLUCZONE_WZORCE = (
    "__pycache__", "/.git/", "\\.git\\", "node_modules",
    "/CHANGELOG.md", "\\CHANGELOG.md",
)


def _kanon() -> dict:
    m = json.loads(_MANIFEST.read_text(encoding="utf-8"))
    wersja = m["version"]
    if not wersja.startswith("v"):
        wersja = "v" + wersja
    return {"version": wersja, "date": m["date"], "mark": m["mark"]}


KANON = _kanon()


def _wykluczony(sciezka: Path) -> bool:
    s = str(sciezka)
    return any(w in s for w in WYKLUCZONE_WZORCE)


def _wszystkie_md() -> list:
    return sorted(p for p in _PLUGIN.rglob("*.md") if not _wykluczony(p))


def _ma_zelazny_naglowek(fm: str) -> bool:
    return all(re.search(rf"^{pole}:", fm, re.M)
               for pole in ("name", "description", "version", "date", "mark"))


def _migruj_frontmatter(tekst: str) -> "tuple[str, bool]":
    """Zamienia stary schemat na żelazny nagłówek. Zwraca (nowy_tekst, zmieniono)."""
    m = re.match(r"^(---\n)(.*?)(\n---\n)", tekst, re.S)
    if not m:
        return tekst, False
    fm = m.group(2)
    if _ma_zelazny_naglowek(fm):
        return tekst, False
    if "dokument:" not in fm and "opis:" not in fm and "wersja:" not in fm:
        return tekst, False

    nowy_fm = fm
    zmieniono = False

    if re.search(r"^dokument:", nowy_fm, re.M) and not re.search(r"^name:", nowy_fm, re.M):
        nowy_fm = re.sub(r"^dokument:", "name:", nowy_fm, count=1, flags=re.M)
        zmieniono = True

    if re.search(r"^opis:", nowy_fm, re.M) and not re.search(r"^description:", nowy_fm, re.M):
        nowy_fm = re.sub(r"^opis:", "description:", nowy_fm, count=1, flags=re.M)
        zmieniono = True

    ma_wersja = re.search(r"^wersja:.*$", nowy_fm, re.M)
    ma_status = re.search(r"^status:.*$", nowy_fm, re.M)
    if ma_wersja or ma_status:
        blok = f"version: {KANON['version']}\ndate: {KANON['date']}\nmark: {KANON['mark']}"
        if ma_wersja:
            nowy_fm = re.sub(r"^wersja:.*$\n?", blok + "\n", nowy_fm, count=1, flags=re.M)
            nowy_fm = re.sub(r"^status:.*$\n?", "", nowy_fm, count=1, flags=re.M)
        else:
            nowy_fm = re.sub(r"^status:.*$\n?", blok + "\n", nowy_fm, count=1, flags=re.M)
        zmieniono = True

    if not zmieniono:
        return tekst, False
    nowy_fm = nowy_fm.rstrip("\n")
    return tekst[:len(m.group(1))] + nowy_fm + m.group(3) + tekst[m.end():], True


def main(sprawdz: bool = False) -> int:
    zmienione = []
    for plik in _wszystkie_md():
        tekst = plik.read_text(encoding="utf-8")
        nowy_tekst, zmieniono = _migruj_frontmatter(tekst)
        if zmieniono:
            zmienione.append(plik.relative_to(_PLUGIN))
            if not sprawdz:
                plik.write_text(nowy_tekst, encoding="utf-8", newline="\n")

    print(f"kanon: version={KANON['version']} date={KANON['date']} mark={KANON['mark']}")
    print(f"naglowek zmigrowany: {len(zmienione)}")
    if zmienione:
        for p in zmienione:
            print(" ", p)
    return 0


if __name__ == "__main__":
    sys.exit(main(sprawdz="--sprawdz" in sys.argv))
