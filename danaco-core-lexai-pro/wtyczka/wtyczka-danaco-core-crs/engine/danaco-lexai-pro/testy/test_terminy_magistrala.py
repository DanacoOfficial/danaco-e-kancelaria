# -*- coding: utf-8 -*-
"""
Testy F3 — magistrala terminow (autonomiczne pilnowanie czasu, warstwa danych).
Kokpit HTML usunięty — wyniki odczytuje aplikacja DanacoHub z danych magistrali.
"""
import sys
from pathlib import Path

_LEXAI = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_LEXAI))

from danaco_terminy import magistrala as M       # noqa: E402


def test_poziomy_alertu():
    assert M.poziom_alertu(-1) == "PO_TERMINIE"
    assert M.poziom_alertu(0) == "DZIS"
    assert M.poziom_alertu(1) == "KRYTYCZNY"
    assert M.poziom_alertu(3) == "PILNY"
    assert M.poziom_alertu(7) == "WYSOKI"
    assert M.poziom_alertu(14) == "SREDNI"
    assert M.poziom_alertu(30) == "INFORMACYJNY"
    assert M.poziom_alertu(60) == "ODLEGLY"


def test_czy_alert_prog_30():
    assert M.czy_alert(30) and M.czy_alert(0) and M.czy_alert(-5)
    assert not M.czy_alert(31)


def test_wezel_z_data_zdarzenia_i_terminu():
    w = M.wezel_czasu({"nazwa": "apelacja", "data_zdarzenia": "2026-06-01",
                       "termin_dni": 14}, dzis="2026-06-05")
    assert w["data_uplywu"] == "2026-06-15"
    assert w["dni_pozostalo"] == 10
    assert w["poziom"] == "SREDNI" and w["alert"] is True


def test_wezel_z_data_uplywu_wprost():
    w = M.wezel_czasu({"nazwa": "przedawnienie", "data_uplywu": "2026-06-08"}, dzis="2026-06-05")
    assert w["dni_pozostalo"] == 3 and w["poziom"] == "PILNY"


def test_wezel_po_terminie():
    w = M.wezel_czasu({"nazwa": "zazalenie", "data_uplywu": "2026-06-01"}, dzis="2026-06-05")
    assert w["dni_pozostalo"] == -4 and w["poziom"] == "PO_TERMINIE" and w["alert"] is True


def test_wezel_nieustalony():
    w = M.wezel_czasu({"nazwa": "x"}, dzis="2026-06-05")
    assert w["poziom"] == "NIEUSTALONY" and w["alert"] is False


def test_zarejestruj_i_skanuj(tmp_path):
    kat = str(tmp_path / "sprawa")
    M.zarejestruj_termin(kat, "II K 1/26",
                         {"nazwa": "apelacja", "profil": "apelacja", "rezim": "karny",
                          "data_zdarzenia": "2026-06-01", "termin_dni": 14})
    wyn = M.skanuj_sprawe(kat, "II K 1/26", "2026-06-05")
    assert wyn["liczba_terminow"] == 1
    assert wyn["najblizszy"]["dni_pozostalo"] == 10
    assert wyn["liczba_alertow"] == 1


def test_skanuj_portfel_sortuje_wg_pilnosci(tmp_path):
    M.zarejestruj_termin(str(tmp_path / "a"), "I C 9/26",
                         {"nazwa": "apelacja", "data_uplywu": "2026-06-08"})
    M.zarejestruj_termin(str(tmp_path / "b"), "II K 1/26",
                         {"nazwa": "apelacja", "data_zdarzenia": "2026-06-01", "termin_dni": 14})
    p = M.skanuj_portfel(str(tmp_path), "2026-06-05")
    assert p["liczba_spraw"] == 2
    assert p["sprawy"][0]["sygnatura"] == "I C 9/26"   # pilniejsza pierwsza
    assert p["alerty"][0]["dni_pozostalo"] <= p["alerty"][-1]["dni_pozostalo"]


def test_skanuj_portfel_zwraca_dane_do_odczytu(tmp_path):
    """Wynik to gotowy JSON-owalny słownik dla aplikacji odczytującej (DanacoHub)."""
    M.zarejestruj_termin(str(tmp_path / "a"), "I C 9/26",
                         {"nazwa": "apelacja", "data_uplywu": "2026-06-20"})
    p = M.skanuj_portfel(str(tmp_path), "2026-06-05")
    import json
    json.dumps(p)  # serializowalny bez wyjatku
    assert {"liczba_spraw", "sprawy", "alerty", "liczba_alertow"} <= set(p)
