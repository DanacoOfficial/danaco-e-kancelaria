#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoGenerujMetadane — synchronizacja version/date/mark z jednego źródła prawdy
==================================================================================

Jedno źródło prawdy: `.claude-plugin/plugin.json` (`version`, `date`, `mark`).
Skrypt naprawia dryf frontmattera w plikach `.md` całego pluginu:

  Pliki, które już mają „żelazny nagłówek" (`name:` + `description:` +
  `version:` + `date:` + `mark:`, ustalony standard tej migracji): pola
  `version:`/`date:`/`mark:` są nadpisywane wartością kanoniczną, gdy się
  różnią. Pola `name:`/`description:` (treść specyficzna per plik) NIGDY
  nie są ruszane.

CZEGO ten skrypt NIE ROBI (świadomie, poza zakresem):
  - NIE konwertuje starego schematu nagłówka (`dokument:`/`opis:`/`wersja:`/
    `status:`) na żelazny — to pozostaje ręcznym, jednoplikowym procesem tej
    migracji (patrz feedback-bez-agentow-dokumentacja w pamięci projektu).
    Pliki takie są tylko RAPORTOWANE (--sprawdz), nie modyfikowane.
  - NIE dotyka `name:`/`description:` — treść merytoryczna zawsze ręczna.
  - NIE zajmuje się stopką redakcyjną — to wyłączna odpowiedzialność
    `skrypty/generuj_stopki.py` (jedno źródło prawdy stopki dla WSZYSTKICH
    plików `.md`, niezależnie od stanu frontmattera).

Użycie:
    python3 skrypty/generuj_metadane.py            # zapis
    python3 skrypty/generuj_metadane.py --sprawdz   # tryb kontroli (bez zapisu)
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

_TU = Path(__file__).resolve()
_LEXAI = _TU.parents[1]
_ENGINE = _TU.parents[2]
_PLUGIN = _TU.parents[3]              # korzeń pluginu — tu leży .claude-plugin/
_MANIFEST = _PLUGIN / ".claude-plugin" / "plugin.json"

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass

# Katalogi/pliki wyłączone ze skanowania — historia, nie stan bieżący, albo poza
# drzewem dokumentacji pluginu.
WYKLUCZONE_WZORCE = (
    "__pycache__", "/.git/", "\\.git\\", "node_modules",
    "/CHANGELOG.md", "\\CHANGELOG.md",
)


def _kanon() -> dict:
    m = json.loads(_MANIFEST.read_text(encoding="utf-8"))
    wersja = m["version"]
    if not wersja.startswith("v"):
        wersja = "v" + wersja
    return {"version": wersja, "date": m["date"], "mark": m["mark"],
             "wersja_footer": wersja}


KANON = _kanon()


def _wykluczony(sciezka: Path) -> bool:
    s = str(sciezka)
    return any(w in s for w in WYKLUCZONE_WZORCE)


def _wszystkie_md() -> list:
    return sorted(p for p in _PLUGIN.rglob("*.md") if not _wykluczony(p))


def _ma_zelazny_naglowek(frontmatter: str) -> bool:
    return all(re.search(rf"^{pole}:", frontmatter, re.M)
               for pole in ("name", "description", "version", "date", "mark"))


def _napraw_frontmatter(tekst: str) -> "tuple[str, bool]":
    """Nadpisuje version:/date:/mark: w żelaznym frontmatterze, gdy się różnią
    od kanonu. Nie rusza name:/description:. Zwraca (nowy_tekst, zmieniono)."""
    m = re.match(r"^(---\n)(.*?)(\n---\n)", tekst, re.S)
    if not m or not _ma_zelazny_naglowek(m.group(2)):
        return tekst, False
    fm = m.group(2)
    zmieniono = False
    for pole, wartosc in (("version", KANON["version"]),
                          ("date", KANON["date"]),
                          ("mark", KANON["mark"])):
        nowy_fm, n = re.subn(rf"^{pole}:.*$", f"{pole}: {wartosc}", fm, count=1, flags=re.M)
        if n and nowy_fm != fm:
            fm = nowy_fm
            zmieniono = True
    if not zmieniono:
        return tekst, False
    return tekst[:len(m.group(1))] + fm + m.group(3) + tekst[m.end():], True


def main(sprawdz: bool = False) -> int:
    zmienione_fm, stare_schematy = [], []
    for plik in _wszystkie_md():
        tekst = plik.read_text(encoding="utf-8")
        oryginal = tekst

        m = re.match(r"^---\n(.*?)\n---\n", tekst, re.S)
        if m and not _ma_zelazny_naglowek(m.group(1)) and ("dokument:" in m.group(1) or "opis:" in m.group(1)):
            stare_schematy.append(plik.relative_to(_PLUGIN))

        tekst, zm_fm = _napraw_frontmatter(tekst)

        if zm_fm:
            zmienione_fm.append(plik.relative_to(_PLUGIN))

        if tekst != oryginal and not sprawdz:
            plik.write_text(tekst, encoding="utf-8", newline="\n")

    print(f"kanon: version={KANON['version']} date={KANON['date']} mark={KANON['mark']}")
    print(f"frontmatter poprawiony: {len(zmienione_fm)} · "
          f"stary schemat (poza zakresem, nietknięty frontmatter): {len(stare_schematy)}")
    if zmienione_fm:
        print("  frontmatter:", ", ".join(str(p) for p in zmienione_fm[:10]),
              "..." if len(zmienione_fm) > 10 else "")
    if sprawdz and zmienione_fm:
        print("TRYB KONTROLI: powyższe wymagają regeneracji (dryf).")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sprawdz="--sprawdz" in sys.argv))
