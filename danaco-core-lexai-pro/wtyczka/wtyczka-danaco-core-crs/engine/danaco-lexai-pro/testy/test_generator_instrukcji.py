# -*- coding: utf-8 -*-
"""
Testy F2 — generator kontraktu zbiorczego etapu (anty-drift).

Gwarantuje, ze tresc bloku DANACO:KONTRAKT w contracts/danaco-contract-<etap>.md
jest spojna z danaco_kontrakty (etapy_runtime.kontrakt_etapu): po wygenerowaniu
kolejny przebieg w trybie kontroli nie wykrywa zmian (0 drift). PRZEPISANE
01.07.2026 razem ze skryptem — poprzednia wersja celowala w stary
engine/skills/<komponent>/SKILL.md (martwy od cutoveru 34->7); dzis generator
wstawia zagregowany kontrakt etapu do contracts/, nie per-komponentowy blok do
skilli.
"""
import sys
from pathlib import Path

_LEXAI = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_LEXAI))
sys.path.insert(0, str(_LEXAI / "skrypty"))

import generuj_instrukcje as G  # noqa: E402
from danaco_kontrakty import etapy_runtime as ER  # noqa: E402


def test_brak_driftu_po_generacji():
    """contracts/danaco-contract-<etap>.md sa zgodne z wyjsciem generatora."""
    assert G.main(sprawdz=True) == 0, "drift: uruchom skrypty/generuj_instrukcje.py"


def test_brak_driftu_agentow():
    """agents/danaco-agent-<etap>.md zgodne z generatorem (pelna tresc, nie tylko nazwy) —
    po cutoverze 34->7 (F5) warstwa agentowa to 6 agentow ETAPOWYCH z etapy_runtime
    (delta jest trybem, nie osobnym agentem), nie 34 komponentowe."""
    import generuj_agentow as GA
    assert GA.main(sprawdz=True) == 0, "drift: uruchom skrypty/generuj_agentow.py"


def test_brak_driftu_skilli_etapowych():
    """engine/skills/<etap>/SKILL.md zgodne z generatorem (MODULY_ZBIORCZE)."""
    import generuj_etapy as GE
    assert GE.main(sprawdz=True) == 0, "drift: uruchom skrypty/generuj_etapy.py"


def test_etapy_kontraktow_to_szesc_bez_delty():
    """6 kontraktow etapowych realnych (case/akta/ratio/strategia/sad/redakcja) —
    delta jest trybem wewnatrz kazdego z pozostalych, bez wlasnego pliku kontraktu."""
    assert set(G.ETAPY_KONTRAKTOW) == {"case", "akta", "ratio", "strategia", "sad", "redakcja"}
    assert "delta" not in G.ETAPY_KONTRAKTOW


def test_blok_etapu_ma_bramki_reguly_zakazy_progi():
    """Blok agregowany dla etapu 'ratio' niesie bramki, reguly, zakazy i tabele
    progow z atrybucja per komponent (DanacoLex ma progi_per_rygor)."""
    blok = G._blok_etap("ratio")
    k = ER.kontrakt_etapu("ratio")
    assert "Bramki (suma z komponentów etapu)" in blok
    assert "Reguły jakościowe" in blok and "Zakazy" in blok
    assert "Progi liczbowe" in blok
    assert "DanacoLex" in blok  # atrybucja per komponent w tabeli progow
    assert "(liberalny)" in blok or "(rygor)" in blok  # progi_per_rygor rozplaszczone
    # dokladna pierwsza regula kontraktu zagregowanego (nie parafraza)
    assert k["reguly"][0][:30] in blok


def test_blok_etapu_bez_progow_ma_komunikat_jakosciowy():
    """Etap 'case' nie ma progow liczbowych stalych (kontrakty komponentow sa
    jakosciowe) — blok musi to powiedziec wprost, nie pokazac pusta tabele."""
    blok = G._blok_etap("case")
    assert "Brak progów liczbowych" in blok


def test_idempotencja_wstawienia():
    """Drugi przebieg wstawienia na juz-wstawiony tekst nie zmienia tresci ani
    nie dubluje znacznikow — kotwica CZESC I dziala tylko przy pierwszym wstawieniu."""
    blok = G._blok_etap("case")
    tekst_zrodlowy = "X\n\n---\n\n## CZĘŚĆ I — DELEGATURA BAZOWA ETAPU\nY\n"
    raz = G._wstaw(tekst_zrodlowy, blok, "case")
    dwa = G._wstaw(raz, blok, "case")
    assert raz == dwa  # drugi przebieg nie zmienia tresci
    assert raz.count(G.START) == 1


def test_brak_kotwicy_zwraca_none():
    """Gdy plik nie ma ani znacznikow, ani kotwicy CZESC I — wstawienie jest
    pomijane (None), nie psuje pliku w nieprzewidziany sposob."""
    blok = G._blok_etap("case")
    assert G._wstaw("tekst bez zadnej kotwicy\n", blok, "case") is None
