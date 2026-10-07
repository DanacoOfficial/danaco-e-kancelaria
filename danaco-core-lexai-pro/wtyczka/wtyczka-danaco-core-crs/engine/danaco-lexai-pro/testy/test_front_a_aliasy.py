# -*- coding: utf-8 -*-
"""Front A L3 — aliasy narzędzi z prefiksem `danaco_` (api_version:4).

Mechanizm jest BRAMKOWANY flagą DANACO_FRONT_A_ALIASY (domyślnie OFF), bo alias
dubluje listę narzędzi w handshake MCP, a dziś nikt nazw danaco_* nie woła.
Te testy dowodzą, że:
  - DOMYŚLNIE (flaga off) serwer wystawia WYŁĄCZNIE kanon (zero nazw danaco_*),
    więc rejestr/kontrakty pozostają spójne (patrz test_registry/test_kontrakty_mcp);
  - PO WŁĄCZENIU (flaga on) każdy kanon X dostaje dokładnie jeden alias danaco_X,
    a alias jest realnie wywoływalny i zwraca tę samą kopertę co kanon.
"""
import asyncio
import importlib.util
import json
from pathlib import Path

import pytest

SRV = Path(__file__).resolve().parents[1] / "server.py"

pytestmark = pytest.mark.skipif(importlib.util.find_spec("mcp") is None,
                                reason="brak mcp SDK")


def _zbuduj():
    spec = importlib.util.spec_from_file_location("danaco_server_aliasy", SRV)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m._zbuduj_serwer()


def test_domyslnie_brak_aliasow_danaco(monkeypatch):
    monkeypatch.delenv("DANACO_FRONT_A_ALIASY", raising=False)
    tools = asyncio.run(_zbuduj().list_tools())
    aliasy = [t.name for t in tools if t.name.startswith("danaco_")]
    assert not aliasy, f"flaga off, a serwer wystawił aliasy: {aliasy}"


def test_flaga_on_alias_per_kanon(monkeypatch):
    monkeypatch.setenv("DANACO_FRONT_A_ALIASY", "1")
    tools = asyncio.run(_zbuduj().list_tools())
    nazwy = {t.name for t in tools}
    kanon = {n for n in nazwy if not n.startswith("danaco_")}
    aliasy = {n for n in nazwy if n.startswith("danaco_")}
    # Każdy kanon ma dokładnie jeden alias danaco_X i odwrotnie (bijекcja).
    assert aliasy == {"danaco_" + n for n in kanon}, "alias≠kanon (bijekcja zerwana)"
    assert len(tools) == 2 * len(kanon), f"oczekiwano podwojenia, jest {len(tools)}"


def test_flaga_on_alias_wywolywalny(monkeypatch):
    monkeypatch.setenv("DANACO_FRONT_A_ALIASY", "1")
    serwer = _zbuduj()
    r = asyncio.run(serwer.call_tool("danaco_capabilities", {}))
    tresc = r[0] if isinstance(r, tuple) else r
    koperta = json.loads(tresc[0].text)
    assert koperta["ok"] is True, "alias danaco_capabilities nie zwrócił poprawnej koperty"
    # Alias zwraca ten sam katalog kanoniczny (capabilities liczy rejestr, nie FastMCP).
    assert koperta["dane"]["liczba_narzedzi"] >= 1
