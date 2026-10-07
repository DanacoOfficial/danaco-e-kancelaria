# -*- coding: utf-8 -*-
"""DanacoGate — bramki jakości 0–9 (gate_*)."""
from __future__ import annotations

from ..core.envelope import narzedzie


def register(mcp, ctx) -> None:
    def narz(**kw):
        return narzedzie(mcp, ctx, **kw)

    @narz(tryb="RW")
    def gate_audyt(katalog_sprawy: str, sygnatura: str, ktore: list | None = None) -> dict:
        """Uruchamia bramki DanacoGate 0-9 nad .danaco-index. Gate 8 (wiernosc cytatu)
        liczona z warstwy LSA. Zwraca werdykt (DOPUSZCZONE/DO_POPRAWY/ZABLOKOWANE) + scoring + bramki.
        ktore: lista numerow bramek (None = wszystkie). Zapisuje raport do sprawy."""
        from danaco_audit import gate
        return gate.uruchom(katalog_sprawy, sygnatura, ktore,
                            wiernosc_fn=lambda teza, syg: ctx.nav().wiernosc_cytatu(teza, syg))
