# -*- coding: utf-8 -*-
"""
Koperta odpowiedzi narzędzi serwera (faza 3 to-be §5.2).

Kontrakt zwrotki KAŻDEGO narzędzia: {"ok": true, "dane": ..., "wersja": "..."}
albo {"ok": false, "blad": {"kod", "opis", "szczegoly"}, "wersja": "..."}.
DanacoError → kod własny; wyjątek nieoczekiwany → BLAD_WEWNETRZNY z typem;
znaczniki `_ostrzezenie` w danych wędrują do koperty jako `ostrzezenia`.
"""
import importlib.util
import sys
from pathlib import Path

import pytest

_SRV = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_SRV))

from danaco_server.core.envelope import (  # noqa: E402
    KOD_BLAD_WEWNETRZNY, DanacoError, _wyjmij_ostrzezenia, narzedzie)
from danaco_server.core.registry import RejestrNarzedzi  # noqa: E402


class _FalszywyMcp:
    """Atrapa FastMCP: rejestruje funkcje jak mcp.tool, bez SDK."""

    def __init__(self):
        self.narzedzia = {}
        self.adnotacje = {}

    def tool(self, annotations=None):
        def dekorator(fn):
            self.narzedzia[fn.__name__] = fn
            self.adnotacje[fn.__name__] = annotations
            return fn
        return dekorator


class _Ctx:
    def __init__(self):
        self.rejestr_narzedzi = RejestrNarzedzi()


@pytest.fixture
def srodowisko():
    return _FalszywyMcp(), _Ctx()


def test_sukces_w_kopercie(srodowisko):
    mcp, ctx = srodowisko

    @narzedzie(mcp, ctx, wersja="1.0", tryb="RO")
    def lex_stan() -> dict:
        """Stan bazy (atrapa testowa kontraktu koperty)."""
        return {"akty": 56}

    w = mcp.narzedzia["lex_stan"]()
    assert w == {"ok": True, "dane": {"akty": 56}, "wersja": "1.0"}


def test_danaco_error_mapowany_na_kod_wlasny(srodowisko):
    mcp, ctx = srodowisko

    @narzedzie(mcp, ctx, tryb="RO")
    def tools_hash(sciezka: str) -> dict:
        """SHA-256 pliku (atrapa: zawsze brak pliku)."""
        raise DanacoError("BRAK_PLIKU", "Brak pliku: x.pdf", {"sciezka": sciezka})

    w = mcp.narzedzia["tools_hash"]("x.pdf")
    assert w["ok"] is False and w["wersja"] == "1.0"
    assert w["blad"]["kod"] == "BRAK_PLIKU"
    assert w["blad"]["opis"] == "Brak pliku: x.pdf"
    assert w["blad"]["szczegoly"] == {"sciezka": "x.pdf"}


def test_wyjatek_nieoczekiwany_to_blad_wewnetrzny_bez_tracebacku(srodowisko):
    mcp, ctx = srodowisko

    @narzedzie(mcp, ctx, tryb="RW")
    def gate_audyt(katalog_sprawy: str) -> dict:
        """Audyt (atrapa: wybucha KeyError)."""
        raise KeyError("sekcja")

    w = mcp.narzedzia["gate_audyt"]("/tmp/x")
    assert w["ok"] is False
    assert w["blad"]["kod"] == KOD_BLAD_WEWNETRZNY
    # W8: typ wyjątku identyfikowalny WYŁĄCZNIE przez szczegoly.typ; opis jest
    # generyczny, a komunikat wyjątku (tu arg "sekcja") NIE wycieka do klienta
    # (mógłby nieść ścieżki/SQL) — reszta śladu w logu serwera.
    assert w["blad"]["szczegoly"]["typ"] == "KeyError"
    assert "sekcja" not in str(w["blad"]["opis"])
    assert "Traceback" not in str(w)


def test_ostrzezenie_przenoszone_do_koperty(srodowisko):
    mcp, ctx = srodowisko

    @narzedzie(mcp, ctx, tryb="RO")
    def lex_artykul() -> dict:
        """Artykuł (atrapa: ślad nigdzie nie zapisany)."""
        return {"oznaczenie": "art. 286 KK", "_ostrzezenie": "TRACE_NIEZAPISANY"}

    @narzedzie(mcp, ctx, tryb="RO")
    def lex_wzmocnij() -> list:
        """Orzeczenia (atrapa listowa ze znacznikiem na końcu)."""
        return [{"sygnatura": "I X 1/26"}, {"_ostrzezenie": "TRACE_NIEZAPISANY"}]

    w = mcp.narzedzia["lex_artykul"]()
    assert w["ostrzezenia"] == ["TRACE_NIEZAPISANY"]
    assert "_ostrzezenie" not in w["dane"], "dane mają być czyste po ekstrakcji"

    lw = mcp.narzedzia["lex_wzmocnij"]()
    assert lw["ostrzezenia"] == ["TRACE_NIEZAPISANY"]
    assert lw["dane"] == [{"sygnatura": "I X 1/26"}]


def test_wyjmij_ostrzezenia_nie_tyka_zwyklych_danych():
    assert _wyjmij_ostrzezenia({"a": 1}) == []
    assert _wyjmij_ostrzezenia([{"a": 1}]) == []
    assert _wyjmij_ostrzezenia("tekst") == []


def test_dekorator_zachowuje_sygnature_wejscia_i_opis(srodowisko):
    import inspect
    mcp, ctx = srodowisko

    @narzedzie(mcp, ctx, tryb="RO")
    def sprawa_diff(katalog_sprawy: str, sygnatura: str, od: str) -> dict:
        """Delta zdarzeń od znacznika (atrapa)."""
        return {}

    fn = mcp.narzedzia["sprawa_diff"]
    sig = inspect.signature(fn)
    assert list(sig.parameters) == ["katalog_sprawy", "sygnatura", "od"]
    assert sig.return_annotation is dict, "koperta zmienia typ zwrotki na dict"
    assert "Delta zdarzeń" in fn.__doc__


def test_rejestracja_w_rejestrze_i_adnotacje(srodowisko):
    mcp, ctx = srodowisko

    @narzedzie(mcp, ctx, wersja="1.0", tryb="RW")
    def hub_sync_vault() -> dict:
        """Sync vault (atrapa rejestracyjna kontraktu)."""
        return {}

    wpis = ctx.rejestr_narzedzi.wpis("hub_sync_vault")
    assert wpis == {"nazwa": "hub_sync_vault", "wersja": "1.0", "tryb": "RW",
                    "rodzina": "hub", "opis": "Sync vault (atrapa rejestracyjna kontraktu)."}
    assert mcp.adnotacje["hub_sync_vault"] == {"readOnlyHint": False, "openWorldHint": False}


def test_serwer_caly_w_kopercie():
    """Każde z narzędzi zbudowanego serwera odpowiada kopertą (kryterium fazy 3) —
    weryfikacja na capabilities + narzędziu z błędem wejścia, przez call_tool."""
    if importlib.util.find_spec("mcp") is None:
        pytest.skip("brak mcp SDK")
    import asyncio
    import json
    spec = importlib.util.spec_from_file_location("danaco_server_koperta", _SRV / "server.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    mcp = m._zbuduj_serwer()

    def call(n, a):
        r = asyncio.run(mcp.call_tool(n, a))
        tresc = r[0] if isinstance(r, tuple) else r
        return json.loads(tresc[0].text)

    cap = call("capabilities", {})
    assert cap["ok"] is True and cap["wersja"] == "1.0" and "dane" in cap

    blad = call("tools_pdf_tekst", {"sciezka": "/nie/ma/takiego.pdf"})
    assert blad["ok"] is False and blad["blad"]["kod"] == "BRAK_PLIKU"
