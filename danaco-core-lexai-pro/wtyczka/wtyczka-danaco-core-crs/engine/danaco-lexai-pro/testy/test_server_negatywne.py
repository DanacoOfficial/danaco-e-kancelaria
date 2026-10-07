# -*- coding: utf-8 -*-
"""
Testy negatywne WARSTWY MCP (call_tool) — przybijają kontrakt błędów widziany
przez klienta: złe argumenty narzędzia dają strukturalny słownik błędu ALBO
czytelny wyjątek narzędziowy — nigdy surowy traceback w treści odpowiedzi.
(Dotąd negatywy żyły tylko na poziomie modułów; luka z audytu 2026-06-10.)
"""
import importlib.util
from pathlib import Path

import pytest

SRV = Path(__file__).resolve().parents[1] / "server.py"
pytestmark = pytest.mark.skipif(importlib.util.find_spec("mcp") is None,
                                reason="brak mcp SDK")


def _mcp():
    spec = importlib.util.spec_from_file_location("danaco_server_neg", SRV)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m._zbuduj_serwer()


def _call(narzedzie: str, argumenty: dict):
    """Zwraca (wynik, blad_tekst). FastMCP może zwrócić wynik strukturalny albo
    podnieść wyjątek — oba kształty są dopuszczalne, byle bez tracebacku."""
    import asyncio
    try:
        wynik = asyncio.run(_MCP.call_tool(narzedzie, argumenty))
        return wynik, None
    except Exception as e:  # noqa: BLE001 — kształt błędu jest przedmiotem testu
        return None, f"{type(e).__name__}: {e}"


# Guard na poziomie modułu: bez SDK `mcp` budowa serwera rzucałaby przy IMPORCIE
# (collection error zamiast czystego skipa z pytestmark — recenzja 2026-06-10).
_MCP = _mcp() if importlib.util.find_spec("mcp") else None


def test_hub_inbox_potwierdz_zly_status_strukturalnie(tmp_path):
    wynik, blad = _call("hub_inbox_potwierdz",
                        {"katalog_inbox": str(tmp_path), "job_id": "x", "status": "DONE"})
    assert blad is None, f"narzędzie nie powinno rzucać: {blad}"
    tekst = str(wynik)
    assert "NIEZNANY_STATUS" in tekst and "Traceback" not in tekst


def test_etap_waliduj_nieznany_etap_strukturalnie(tmp_path):
    from rejestr import DanacoRejestr
    DanacoRejestr(str(tmp_path), "I C 1/26").init(metryka={"rezim": "cywilny"})
    wynik, blad = _call("etap_waliduj", {"katalog_sprawy": str(tmp_path),
                                         "sygnatura": "I C 1/26",
                                         "etap": "DanacoNieIstnieje"})
    assert blad is None
    tekst = str(wynik)
    assert "nieznany etap" in tekst and "Traceback" not in tekst


def test_gate_audyt_nieznane_bramki_strukturalnie(tmp_path):
    from rejestr import DanacoRejestr
    DanacoRejestr(str(tmp_path), "I C 2/26").init(metryka={"rezim": "cywilny"})
    wynik, blad = _call("gate_audyt", {"katalog_sprawy": str(tmp_path),
                                       "sygnatura": "I C 2/26", "ktore": [99]})
    assert blad is None
    tekst = str(wynik)
    assert "NIEZNANE_BRAMKI" in tekst and "Traceback" not in tekst


def test_tools_pdf_tekst_brak_pliku_bez_tracebacku(tmp_path):
    wynik, blad = _call("tools_pdf_tekst", {"sciezka": str(tmp_path / "nie_ma.pdf")})
    # moduł rzuca ToolsError — FastMCP zamienia go na błąd narzędzia; dopuszczalne
    # są oba kształty, byle treść była czytelna i bez surowego tracebacku
    tekst = (str(wynik) if blad is None else blad)
    assert "Traceback" not in tekst
    assert "nie_ma.pdf" in tekst or "ToolsError" in tekst or "isError" in tekst.lower() \
        or "rror" in tekst
