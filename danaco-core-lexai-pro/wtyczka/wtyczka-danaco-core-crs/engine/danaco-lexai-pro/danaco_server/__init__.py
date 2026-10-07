# -*- coding: utf-8 -*-
"""
danaco_server — pakiet serwera MCP Danaco Core CRS (faza 3)
======================================================================

Dekompozycja monolitu server.py na rdzeń i rodziny narzędzi:

  core/envelope.py — koperta odpowiedzi {ok, dane|blad, wersja} + DanacoError
                     + dekorator @narzedzie (kontrakt zwrotki każdego narzędzia),
  core/registry.py — rejestr narzędzi (nazwa, wersja, tryb, rodzina, opis),
  core/context.py  — ServerContext: cały stan procesu (nawigator LEX, ślady
                     per sprawa, blokady per sprawa) — moduły narzędzi są bezstanowe,
  budowa.py        — złożenie serwera FastMCP z rejestracji modułów tools/,
  tools/*.py       — rodziny narzędzi; każdy moduł eksportuje register(mcp, ctx).

Plik server.py w korzeniu danaco-lexai-pro pozostaje cienkim punktem wejścia
(zgodność z bootstrap.py i .mcp.json — zero zmian konfiguracji).
"""
from __future__ import annotations

import sys
from pathlib import Path

# Ścieżki substratu (rejestr, studio, baza LEX, narzędzia wykonawcze) — dokładnie
# te, które dotąd ustawiał monolityczny server.py; moduły tools/ polegają na nich.
_LEXAI = Path(__file__).resolve().parents[1]
for _p in (_LEXAI, _LEXAI / "danaco_rejestr", _LEXAI / "danaco_studio",
           _LEXAI.parent / "danaco-lex", _LEXAI.parent / "danaco-tools"):
    if str(_p) not in sys.path:
        sys.path.insert(0, str(_p))
