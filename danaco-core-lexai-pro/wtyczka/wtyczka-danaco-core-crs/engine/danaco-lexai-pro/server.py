#!/usr/bin/env python3
"""
Danaco Core CRS Pro — cienki punkt wejscia serwera MCP (faza 3)
==========================================================================

Implementacja mieszka w pakiecie danaco_server/: core/ (koperta odpowiedzi,
rejestr narzedzi, ServerContext) + tools/ (rodziny narzedzi). Ten plik trzyma
zgodnosc z bootstrap.py/.mcp.json oraz aliasy introspekcyjne dla testow.

Uruchomienie (przez .mcp.json): python3 bootstrap.py  (transport stdio).
Tryb zdalny (WDROZENIE_VPS.md §6): DANACO_MCP_TRANSPORT=http -> streamable HTTP.
Tryb diagnostyczny bez MCP:     python3 server.py --selftest
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
# Top-level `from rejestr import ...` (skrzynka.py, gate.py, orchestrator.py, ...) wymaga
# katalogu danaco_rejestr/ na sys.path JAKO TOP-LEVEL. Bez tego hub_folder_kanoniczny
# (i inne lazy-importy z danaco_most/skrzynka) padają ModuleNotFoundError przy zimnym
# starcie — działały tylko PRZYPADKIEM po wcześniejszym wywołaniu studio_*, które samo
# robi ten insert. Naprawiamy raz u źródła, dla całego procesu serwera.
sys.path.insert(0, str(Path(__file__).resolve().parent / "danaco_rejestr"))

from danaco_server.budowa import serwer_albo_none, selftest, zbuduj_serwer  # noqa: E402
from danaco_server.core.context import (  # noqa: E402,F401 — re-eksport dla testów
    LEX_DB, OSTRZEZENIE_TRACE, ServerContext, _zapewnij_lex_db, _zweryfikuj_lex_db)

CTX = ServerContext()

# Aliasy zgodnosci — testy i skrypty introspekcyjne wolaja je po staremu.
_capabilities = CTX.capabilities_srodowiska
_trace_sprawy = CTX.trace_sprawy
_wepnij_trace = CTX.wepnij_trace
_lex_ze_sladem = CTX.lex_ze_sladem


def _zbuduj_serwer(ctx: "ServerContext | None" = None):
    return zbuduj_serwer(ctx or CTX)


def _serwer_albo_none():
    return serwer_albo_none(CTX)


def _selftest(strict: bool = False, wymagaj_lex: bool = True) -> int:
    return selftest(mcp, CTX, strict=strict, wymagaj_lex=wymagaj_lex)


# Wariant paczki .plugin: baza dostarczona jako lex.db.xz — rozpakowanie przy
# starcie (jednorazowe; z obecna baza natychmiastowy no-op).
_zapewnij_lex_db()
mcp = serwer_albo_none(CTX)

if __name__ == "__main__":
    if "--selftest" in sys.argv:
        # --strict (alias --prod): selftest jako definition of done wdrozenia —
        # twardy FAIL przy braku pelnego zestawu zdolnosci redakcyjnych (binaria).
        # --bez-lex: bramka BUILDU kontenera (baza lex.db montowana dopiero w runtime).
        sys.exit(_selftest(strict=("--strict" in sys.argv or "--prod" in sys.argv),
                           wymagaj_lex=("--bez-lex" not in sys.argv)))
    if mcp is None:
        sys.exit(3)
    # Przełącznik transportu (WDROZENIE_VPS.md §6): brak/`stdio` = dotychczasowa
    # ścieżka bez żadnej zmiany; `http` = streamable HTTP z tokenem Bearer.
    if (os.environ.get("DANACO_MCP_TRANSPORT", "").strip().lower() or "stdio") == "http":
        from danaco_server.transport_http import uruchom_http
        sys.exit(uruchom_http(serwer=mcp))
    mcp.run()
