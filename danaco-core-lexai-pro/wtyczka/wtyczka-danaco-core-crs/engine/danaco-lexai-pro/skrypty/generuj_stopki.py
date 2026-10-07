#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DanacoGenerujStopki — jednolita stopka redakcyjna dla WSZYSTKICH plików .md
============================================================================

Jedno źródło prawdy: `.claude-plugin/plugin.json` (`version`, `mark`). Skrypt
nadpisuje stopkę KAŻDEGO pliku `.md` w repozytorium (bez wyjątków — decyzja
produktowa 2026-07-01: literalnie wszystkie pliki, w tym README.md/CHANGELOG.md
w korzeniu i pliki poza drzewem `components/`/`stages/`) na jedną, kanoniczną
treść:

    *Danaco Core LexAI Pro — legal-tech plugin engine · <mark> · <wersja>*
    *© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone —
    [LICENSE](<ścieżka względna>). Kontakt: support@danaco-core.pl*

Ścieżka do LICENSE jest liczona względnie per plik (głębokość w drzewie
repo się różni). Pliki `.json` są świadomie POMINIĘTE (brak składni komentarzy;
pliki schematu w `vault/json-schema/*.schema.json` mogłyby złamać walidację
przy dodaniu klucza) — patrz decyzja w rozmowie z 2026-07-01.

Zastępuje WSZYSTKIE dotychczasowe warianty stopki napotkane w repo (katalog
13 wariantów, w tym stary 3-liniowy z „premiera..."/„Projekt i wykonanie...",
sesyjny 1-liniowy z „arch. D. Naharnowicz", oraz bespoke warianty
`engine/danaco-lex/*.md` i part `engine/danaco-lexai-pro/danaco_*/instrukcja.md`
z własnym zdaniem „Powiązane: ...") — bez wyjątków, niezależnie od stanu
frontmattera pliku (ta sama filozofia co `generuj_metadane.py`: korekta stopki
jest czystą synchronizacją faktu, nie decyzją redakcyjną co do treści merytorycznej).

Wykrywanie istniejącej stopki: szuka OSTATNIEJ samodzielnej linii `---` w pliku.
Jeśli tekst PO niej (do końca pliku) zawiera znacznik stopki (`Danaco`, `©",
`Licencja`, `LICENSE`, `danaco-core.pl`) — ten fragment (wraz z separatorem)
jest usuwany i zastępowany nową stopką. W przeciwnym razie nowa stopka jest
DOPISYWANA na końcu pliku (z własnym separatorem `---`, chyba że plik już się
kończy samodzielną linią `---` bez nic po niej — wtedy stopka idzie od razu
po niej, bez duplikowania separatora).

Użycie:
    python skrypty/generuj_stopki.py            # zapis
    python skrypty/generuj_stopki.py --sprawdz  # kontrola dryfu (bez zapisu)
"""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

_TU = Path(__file__).resolve()
_LEXAI = _TU.parents[1]
_ENGINE = _TU.parents[2]
_PLUGIN = _TU.parents[3]              # korzeń pluginu (repo)
_MANIFEST = _PLUGIN / ".claude-plugin" / "plugin.json"
_LICENSE = _PLUGIN / "LICENSE"

for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass

# Katalogi wykluczone ze skanowania — techniczne, generowane narzędziami, nie dokumentacja.
WYKLUCZONE_WZORCE = ("__pycache__", "/.git/", "\\.git\\", "node_modules", ".pytest_cache")


def _kanon() -> dict:
    """Kanon współdzielony z generuj_etapy.py/generuj_agentow.py/generuj_metadane.py
    (wersja/data/marka) — jedno źródło prawdy dla frontmattera I stopki."""
    m = json.loads(_MANIFEST.read_text(encoding="utf-8"))
    wersja = m["version"]
    if not wersja.startswith("v"):
        wersja = "v" + wersja
    return {"version": wersja, "date": m["date"], "mark": m["mark"]}


KANON = _kanon()

_ZNACZNIKI_STOPKI = ("Danaco", "©", "Licencja", "LICENSE", "danaco-core.pl")
_LINIA_KRESEK = re.compile(r"^---[ \t]*$", re.M)


def _wykluczony(sciezka: Path) -> bool:
    s = str(sciezka)
    return any(w in s for w in WYKLUCZONE_WZORCE)


def _wszystkie_md() -> list:
    return sorted(p for p in _PLUGIN.rglob("*.md") if not _wykluczony(p))


def _stopka(plik: Path) -> str:
    """Kanoniczna stopka dla KONKRETNEGO pliku (ścieżka do LICENSE zależy od głębokości)."""
    rel = os.path.relpath(_LICENSE, start=plik.parent)
    rel = rel.replace(os.sep, "/")
    return (f"*Danaco Core LexAI Pro — legal-tech plugin engine · {KANON['mark']} · "
            f"{KANON['version']}*\n"
            f"*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — "
            f"[LICENSE]({rel}). Kontakt: support@danaco-core.pl*")


def _napraw(tekst: str, stopka: str) -> "tuple[str, bool]":
    """Zwraca (nowy_tekst, zmieniono). Nie rusza pliku, jeśli już kończy się
    dokładnie kanoniczną stopką."""
    rdzen = tekst.rstrip("\n")
    if rdzen.endswith(stopka):
        return tekst, False

    # Ostatnia samodzielna linia '---' w pliku.
    ostatnie_kreski = None
    for m in _LINIA_KRESEK.finditer(rdzen):
        ostatnie_kreski = m
    if ostatnie_kreski is not None:
        po_kreskach = rdzen[ostatnie_kreski.end():]
        if po_kreskach.strip() == "":
            # '---' bez nic po niej — stopka idzie od razu po niej.
            nowy = rdzen[:ostatnie_kreski.end()].rstrip("\n") + "\n\n" + stopka + "\n"
            return nowy, True
        if any(z in po_kreskach for z in _ZNACZNIKI_STOPKI):
            # to, co jest po ostatnich kreskach, JEST starą stopką — zastąp całość.
            przed = rdzen[:ostatnie_kreski.start()].rstrip("\n")
            nowy = przed + "\n\n---\n\n" + stopka + "\n"
            return nowy, True

    # Brak wykrytej stopki — dopisz na końcu z własnym separatorem.
    nowy = rdzen + "\n\n---\n\n" + stopka + "\n"
    return nowy, True


def main(sprawdz: bool = False) -> int:
    zmienione = []
    for plik in _wszystkie_md():
        tekst = plik.read_text(encoding="utf-8")
        stopka = _stopka(plik)
        nowy, zmieniono = _napraw(tekst, stopka)
        if zmieniono:
            zmienione.append(plik.relative_to(_PLUGIN))
            if not sprawdz:
                plik.write_text(nowy, encoding="utf-8", newline="\n")

    print(f"kanon: wersja={KANON['version']} marka={KANON['mark']}")
    print(f"plików .md sprawdzonych: {len(_wszystkie_md())} · stopka poprawiona: {len(zmienione)}")
    if sprawdz and zmienione:
        print("TRYB KONTROLI — wymagają regeneracji:")
        for p in zmienione[:30]:
            print("  ✗", p)
        if len(zmienione) > 30:
            print(f"  ... i {len(zmienione) - 30} więcej")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sprawdz="--sprawdz" in sys.argv))
