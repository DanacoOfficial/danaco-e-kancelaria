# -*- coding: utf-8 -*-
"""
Rejestr narzędzi serwera (faza 3 to-be §5.2) — capabilities jako źródło prawdy.

Kontrakty: katalog rejestru jest KOMPLETNY (liczba wpisów == liczba narzędzi
zarejestrowanych w FastMCP), każdy wpis niesie wersję, tryb i rodzinę z kanonu,
a narzędzie `capabilities` zwraca pełny katalog + liczbę narzędzi.
"""
import asyncio
import importlib.util
import json
import sys
from pathlib import Path

import pytest

_SRV = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_SRV))

from danaco_server.core.registry import (  # noqa: E402
    RODZINY, RejestrNarzedzi, rodzina_narzedzia)

pytestmark = pytest.mark.skipif(importlib.util.find_spec("mcp") is None,
                                reason="brak mcp SDK")


def _server_mod():
    spec = importlib.util.spec_from_file_location("danaco_server_registry", _SRV / "server.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


@pytest.fixture(scope="module")
def srodowisko():
    m = _server_mod()
    mcp = m._zbuduj_serwer()
    return m, mcp, asyncio.run(mcp.list_tools())


def test_katalog_kompletny_wzgledem_fastmcp(srodowisko):
    m, mcp, tools = srodowisko
    katalog = m.CTX.rejestr_narzedzi.katalog()
    assert len(katalog) == len(tools), \
        "rejestr kontraktów rozjechany z rejestracją FastMCP"
    assert {w["nazwa"] for w in katalog} == {t.name for t in tools}


def test_kazdy_wpis_ma_wersje_tryb_i_rodzine(srodowisko):
    m, _, _ = srodowisko
    for w in m.CTX.rejestr_narzedzi.katalog():
        assert w["wersja"] == "1.0", f"{w['nazwa']}: wersja kontraktu nieustalona"
        assert w["tryb"] in ("RO", "RW"), f"{w['nazwa']}: tryb poza {{RO, RW}}"
        assert w["rodzina"] == rodzina_narzedzia(w["nazwa"])
        assert len(w["opis"]) >= 15, f"{w['nazwa']}: opis kontraktu zbyt krótki"


def test_tryb_zgodny_z_adnotacja_fastmcp(srodowisko):
    m, _, tools = srodowisko
    for t in tools:
        wpis = m.CTX.rejestr_narzedzi.wpis(t.name)
        assert t.annotations.readOnlyHint is (wpis["tryb"] == "RO"), \
            f"{t.name}: adnotacja RO/RW rozjechana z rejestrem kontraktów"


def test_capabilities_zwraca_katalog(srodowisko):
    m, mcp, tools = srodowisko
    r = asyncio.run(mcp.call_tool("capabilities", {}))
    tresc = r[0] if isinstance(r, tuple) else r
    koperta = json.loads(tresc[0].text)
    assert koperta["ok"] is True
    dane = koperta["dane"]
    assert dane["liczba_narzedzi"] == len(tools)
    assert len(dane["narzedzia"]) == len(tools)
    przyklad = {w["nazwa"]: w for w in dane["narzedzia"]}["lex_pakiet"]
    assert przyklad["rodzina"] == "lex" and przyklad["tryb"] == "RO" \
        and przyklad["wersja"] == "1.0"
    # capabilities nadal raportuje środowisko (zgodność wstecz)
    assert "lex_db" in dane


def test_duplikat_nazwy_to_blad_budowy():
    r = RejestrNarzedzi()
    r.dodaj("lex_stan", "1.0", "RO", "Stan bazy LEX (kontrakt testowy).")
    with pytest.raises(ValueError):
        r.dodaj("lex_stan", "1.0", "RO", "Duplikat.")


def test_rodzina_spoza_kanonu_to_blad():
    with pytest.raises(ValueError):
        rodzina_narzedzia("rakieta_start")
    assert rodzina_narzedzia("capabilities") == "capabilities"
    assert all(rodzina_narzedzia(r + "x") == r.rstrip("_") for r in RODZINY if r.endswith("_"))
