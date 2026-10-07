# -*- coding: utf-8 -*-
"""
Rejestr narzędzi serwera danaco-core (faza 3)
========================================================

Każda rejestracja przez dekorator @narzedzie zapisuje tu metadane kontraktu:
{nazwa, wersja, tryb (RO/RW), rodzina, opis}. Narzędzie `capabilities` zwraca
pełny katalog — registry jest JEDYNYM źródłem prawdy o liczbie narzędzi
(dokumenty produktowe odsyłają do capabilities zamiast cytować sztywną liczbę).
"""
from __future__ import annotations

# Kanon rodzin narzędzi (zgodny z testy/test_kontrakty_mcp.py i dokumentacją).
# Nowa rodzina = świadoma decyzja architektoniczna: dopisz ją tu, w testach
# kontraktowych ORAZ w dokumentacji produktowej.
RODZINY = ("tools_", "lex_", "gate_", "etap_", "kontrakt_", "studio_", "sprawa_",
           "orchestrator_", "styl_", "koszty_", "proc_", "contra_", "korelacje_", "sedzia_", "agent_",
           "terminy_", "wynik_", "prognoza_", "ugoda_", "intake_", "doreczenia_",
           "hub_", "strategia_", "egzekucja_", "profil_", "role_", "capabilities")


def rodzina_narzedzia(nazwa: str) -> str:
    """Rodzina narzędzia wyprowadzona z kanonu prefiksów (np. 'lex', 'hub')."""
    for r in RODZINY:
        if nazwa == r.rstrip("_") or nazwa.startswith(r):
            return r.rstrip("_")
    raise ValueError(f"narzędzie {nazwa!r} poza kanonem rodzin — nowa rodzina "
                     f"wymaga decyzji architektonicznej (RODZINY w core/registry.py)")


class RejestrNarzedzi:
    """Katalog kontraktów narzędzi jednego zbudowanego serwera FastMCP."""

    def __init__(self) -> None:
        self._narzedzia: dict[str, dict] = {}

    def dodaj(self, nazwa: str, wersja: str, tryb: str, opis: str) -> dict:
        """Rejestruje kontrakt narzędzia; duplikat nazwy = błąd budowy serwera."""
        if nazwa in self._narzedzia:
            raise ValueError(f"duplikat narzędzia w rejestrze: {nazwa}")
        if tryb not in ("RO", "RW"):
            raise ValueError(f"narzędzie {nazwa}: tryb {tryb!r} poza {{RO, RW}}")
        wpis = {"nazwa": nazwa, "wersja": wersja, "tryb": tryb,
                "rodzina": rodzina_narzedzia(nazwa), "opis": opis}
        self._narzedzia[nazwa] = wpis
        return wpis

    def katalog(self) -> list[dict]:
        """Pełna lista kontraktów narzędzi (kopie — rejestr pozostaje nietykalny)."""
        return [dict(w) for w in self._narzedzia.values()]

    def wpis(self, nazwa: str) -> dict:
        return dict(self._narzedzia[nazwa])

    def __len__(self) -> int:
        return len(self._narzedzia)

    def __contains__(self, nazwa: str) -> bool:
        return nazwa in self._narzedzia
