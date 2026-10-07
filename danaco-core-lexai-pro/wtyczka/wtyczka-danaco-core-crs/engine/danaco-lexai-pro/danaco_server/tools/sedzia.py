# -*- coding: utf-8 -*-
"""DanacoSedzia — próbny sąd wiodącej linii (sedzia_*).

Po wyborze armaty (DanacoTrigger) niezależny agent próbuje OBALIĆ wybraną linię
jednym rozstrzygającym ciosem i wydaje werdykt (BRONI SIĘ / UPADA / DO PRZEBUDOWY).
Bez progu ilościowego — bramką jest celność ciosu, nie liczba kontrargumentów."""
from __future__ import annotations

from ..core.envelope import DanacoError, narzedzie


def register(mcp, ctx) -> None:
    def narz(**kw):
        return narzedzie(mcp, ctx, **kw)

    @narz(tryb="RO")
    def sedzia_szkielet(katalog_sprawy: str, sygnatura: str) -> dict:
        """Materiał do JEDNEGO ciosu w wiodącą linię (nie macierz): wybrana armata
        główna, jej najsłabsze ogniwo i oręż przeciwnika przecinający linię.
        Celuj w punkt nośny — werdykt rozstrzyga celność, nie objętość."""
        from danaco_sedzia import sedzia
        return sedzia.szkielet_proby(katalog_sprawy, sygnatura)

    @narz(tryb="RW")
    def sedzia_werdykt(katalog_sprawy: str, sygnatura: str,
                       werdykt: str = "", cios: dict | None = None,
                       uzasadnienie: str = "", force: bool = False) -> dict:
        """Rejestruje werdykt próbnego sądu nad wiodącą linią:
        werdykt in {BRONI SIĘ, UPADA, DO PRZEBUDOWY}; `cios` = jeden rozstrzygający
        kontrargument {kontrteza, ognisko, podstawa{rodzaj, oznaczenie, prowenancja},
        skutek_dla_linii}. Wymusza JAKOŚĆ ciosu (prowenancja, punkt nośny,
        uzasadnienie) — NIE liczbę. Zwraca werdykt + twardy checkpoint
        (wymaga_reakcji_operatora=True: maszyna czeka na decyzję prowadzącego)."""
        from danaco_sedzia import sedzia
        try:
            return sedzia.uruchom_sedzia(katalog_sprawy, sygnatura, werdykt=werdykt,
                                         cios=cios, uzasadnienie=uzasadnienie, force=force)
        except sedzia.SedziaError as e:
            raise DanacoError("SEDZIA_WERDYKT_NIEDOPUSZCZONY", str(e))
