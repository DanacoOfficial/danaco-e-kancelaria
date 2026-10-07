"""
danaco_wspolne/typy.py — wspólne typy struktur konfiguracyjnych (Faza 2)
========================================================================

TypedDict dla struktur `progi`/`wynik` krążących między orkiestratorem
(danaco_orchestrator.orchestrator.samoocena) a walidatorami etapów
(danaco_audit.walidatory_etapow.waliduj_etap). Wyłącznie anotacje —
żadnej logiki; struktury w runtime pozostają zwykłymi dict-ami.
"""
from __future__ import annotations

from typing import TypedDict


class BrakProgu(TypedDict):
    """Pojedynczy niespełniony próg w samoocenie orkiestratora."""
    maja: float   # wartość faktyczna z wyniku etapu
    prog: float   # wartość wymagana (minimum) z kontraktu


class WynikSamooceny(TypedDict):
    """Wynik orchestrator.samoocena() — routing po jakości."""
    spelnione: bool
    braki: dict[str, BrakProgu]
    decyzja: str  # 'DALEJ' | 'ZAWROC'


class BrakProguEtapu(TypedDict, total=False):
    """Niespełniony próg kontraktu etapu (walidatory_etapow)."""
    prog: str        # nazwa progu (np. 'min_faktow', 'LEX.pokaz_artykul')
    wymagane: float
    faktyczne: float
    kierunek: str    # 'max' przy progach górnych (tylko gdy dotyczy)
    rygor: str       # tylko przy progach per rygor


class RaportWalidacjiEtapu(TypedDict, total=False):
    """Raport waliduj_etap() — strukturalny wynik PASS/FAIL/POMINIETY."""
    etap: str
    status: str               # 'PASS' | 'FAIL' | 'POMINIETY'
    braki: list[BrakProguEtapu]
    brak_sekcji: list[str]
    uwagi: list[str]
    wymagane_sekcje: list[str]
