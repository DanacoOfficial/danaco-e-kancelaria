# -*- coding: utf-8 -*-
"""
Testy F5 — moduł ugody (Negocjator / DanacoUgoda).
Widełki ugodowe i analiza spór vs ugoda na bazie prognozy ilościowej (F4).
Deterministyczny rachunek: BATNA = wartość oczekiwana sporu.
"""
import sys
from pathlib import Path

import pytest

_LEXAI = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_LEXAI))
sys.path.insert(0, str(_LEXAI / "danaco_rejestr"))

from danaco_strategia import ugoda as U          # noqa: E402
from danaco_agenci import rejestr_agentow as RA   # noqa: E402
from rejestr import DanacoRejestr                 # noqa: E402


# ── rejestracja agenta (struktura agentowa) ──────────────────────────────────
def test_agent_negocjator_w_rejestrze():
    a = RA.agent("DanacoUgoda")
    assert not a.get("_brak")
    assert a["lacina"] == "Negotiator" and a["skill"] == "danaco-ugoda"
    assert "DanacoUgoda" in RA.wszystkie_komponenty()


# ── widełki ugodowe ──────────────────────────────────────────────────────────
def test_widelki_wokol_ev():
    w = U.widelki_ugodowe(50000, 100000, p_wygranej=0.6, dyskonto_czasu=0.10)
    assert w["rekomendowana"] == 50000.0
    assert w["dolna"] == 45000.0                  # 50000 * (1-0.10)
    assert w["gorna"] == 60000.0                  # 0.6 * 100000
    assert w["dolna"] <= w["rekomendowana"] <= w["gorna"]


def test_widelki_ujemne_ev_nie_schodza_ponizej_zera():
    w = U.widelki_ugodowe(-8000, 50000)
    assert w["dolna"] == 0.0 and w["rekomendowana"] == 0.0
    assert w["gorna"] >= 0.0


def test_widelki_gorna_co_najmniej_rekomendowana():
    # p_wygranej·WPS < EV → górna podciągnięta do rekomendowanej
    w = U.widelki_ugodowe(90000, 100000, p_wygranej=0.3)
    assert w["gorna"] >= w["rekomendowana"]


# ── spór vs ugoda: powód ─────────────────────────────────────────────────────
@pytest.mark.parametrize("oferta,oczek", [
    (60000, "PRZYJMIJ"),   # >= EV
    (45000, "NEGOCJUJ"),   # w [0.8·EV; EV)
    (20000, "ODRZUC"),     # < 0.8·EV
])
def test_spor_vs_ugoda_powod(oferta, oczek):
    r = U.analiza_spor_vs_ugoda(50000, oferta, perspektywa="powod")
    assert r["rekomendacja"] == oczek
    assert r["roznica"] == round(oferta - 50000, 2)


def test_spor_vs_ugoda_pozwany_lustrzanie():
    # pozwany przyjmuje, gdy kwota do zapłaty nie przekracza ekspozycji (EV)
    assert U.analiza_spor_vs_ugoda(50000, 40000, perspektywa="pozwany")["rekomendacja"] == "PRZYJMIJ"
    assert U.analiza_spor_vs_ugoda(50000, 80000, perspektywa="pozwany")["rekomendacja"] == "ODRZUC"


def test_spor_vs_ugoda_dyskonto_czasu_obniza_ev():
    bez = U.analiza_spor_vs_ugoda(100000, 90000, horyzont_miesiace=None)
    zd = U.analiza_spor_vs_ugoda(100000, 90000, horyzont_miesiace=24, stopa_roczna=0.10)
    assert zd["ev_zdyskontowane"] < bez["ev_zdyskontowane"]
    # 100000 / (1 + 0.10*2) = 83333.33 → oferta 90000 ją przebija
    assert zd["rekomendacja"] == "PRZYJMIJ"


def test_pozwany_ekspozycja_nie_jest_ujemna():
    # Ujemne EV powoda (np. koszty > odzysk) NIE może dawać ujemnej ekspozycji pozwanego:
    # baza floored do 0 — każda dodatnia oferta zapłaty jest gorsza niż spór.
    r = U.analiza_spor_vs_ugoda(-2000, 5000, perspektywa="pozwany")
    assert r["baza_porownawcza"] == 0.0 and r["rekomendacja"] == "ODRZUC"


def test_pozwany_ekspozycja_z_jawnego_parametru():
    # przy podanej ekspozycji baza = ekspozycja, nie EV
    r = U.analiza_spor_vs_ugoda(10000, 40000, perspektywa="pozwany", ekspozycja=56750)
    assert r["baza_porownawcza"] == 56750.0 and r["rekomendacja"] == "PRZYJMIJ"


def test_jedno_traktowanie_czasu_bez_podwojnego_dyskonta():
    prog = {"wartosc_oczekiwana": 100000, "p_wygranej": 0.7, "wps": 100000, "zrodla": ["graf"]}
    # bez horyzontu → heurystyka (dolna = EV·(1−0,12) = 88000)
    bez = U.analiza_ugodowa(prog, 100000)
    assert bez["prowenancja"]["traktowanie_czasu"].startswith("heurystyczna")
    assert bez["widelki_ugodowe"]["dolna"] == 88000.0
    # z horyzontem 24 mies. / 10% → PV factor 1/1,2; dolna = EV/1,2 = 83333,33 (ten sam co komparator)
    pv = U.analiza_ugodowa(prog, 100000, oferta=90000, horyzont_miesiace=24, stopa_roczna=0.10)
    assert pv["prowenancja"]["traktowanie_czasu"].startswith("wartość bieżąca")
    assert pv["widelki_ugodowe"]["dolna"] == 83333.33
    # próg odejścia widełek == zdyskontowana baza komparatora → jedno traktowanie czasu
    assert pv["widelki_ugodowe"]["dolna"] == pv["spor_vs_ugoda"]["ev_zdyskontowane"]


def test_analiza_ugodowa_pozwany_liczy_ekspozycje_brutto():
    # ekspozycja = P(pełna)·WPS + P(częściowa)·WPS·odzysk (kwota oczekiwana do zapłaty), NIE EV netto
    prog = {"wartosc_oczekiwana": 47062.5, "p_wygranej": 0.6875, "wps": 100000,
            "rozklad": {"pelna": 0.3875, "czesciowa": 0.3, "oddalenie": 0.3125},
            "prowenancja": {"odzysk_czesciowy": 0.6}, "zrodla": ["graf"]}
    out = U.analiza_ugodowa(prog, 100000, oferta=50000, perspektywa="pozwany")
    # 0.3875*100000 + 0.3*100000*0.6 = 38750 + 18000 = 56750
    assert out["spor_vs_ugoda"]["baza_porownawcza"] == 56750.0
    assert out["spor_vs_ugoda"]["rekomendacja"] == "PRZYJMIJ"   # 50000 <= 56750


# ── pełna analiza na bazie prognozy ──────────────────────────────────────────
def test_analiza_ugodowa_z_prognozy():
    prog = {"wartosc_oczekiwana": 47062.5, "p_wygranej": 0.6875, "wps": 100000,
            "zrodla": ["graf", "historia"]}
    out = U.analiza_ugodowa(prog, 100000, oferta=40000)
    assert out["widelki_ugodowe"]["rekomendowana"] == 47062.5
    assert out["prowenancja"]["zrodla_prognozy"] == ["graf", "historia"]
    assert out["spor_vs_ugoda"]["rekomendacja"] == "NEGOCJUJ"


def test_analiza_ugodowa_bez_ev_odmawia():
    out = U.analiza_ugodowa({"wartosc_oczekiwana": None, "p_wygranej": 0.5}, None)
    assert out.get("_brak") is True


# ── wiązanie ze stanem sprawy (warstwa serwera) ──────────────────────────────
def _sprawa_z_grafem(katalog, sygnatura, wps=100000):
    rej = DanacoRejestr(katalog, sygnatura)
    rej.init(metryka={"rezim": "cywilny", "profil": "pozew",
                      "wartosc_przedmiotu_sporu": wps})
    for wid, typ, pew in [("F1", "fakt", "wysoka"), ("N1", "norma", "wysoka"),
                          ("O1", "orzeczenie", "wysoka"), ("S1", "skutek", "wysoka")]:
        rej.dodaj_wezel(wid, typ, pewnosc=pew)
    rej.dodaj_krawedz("F1", "N1", "wynika_z")
    rej.dodaj_krawedz("N1", "O1", "wzmacnia")
    rej.dodaj_krawedz("O1", "S1", "wzmacnia")
    return rej


def test_analiza_ugodowa_sprawy_zapisuje_sekcje_i_log(tmp_path):
    kat = str(tmp_path / "sprawa")
    _sprawa_z_grafem(kat, "I C 50/25", wps=100000)
    out = U.analiza_ugodowa_sprawy(kat, "I C 50/25", oferta=30000,
                                   koszt_wlasny=8000, koszt_przeciwnika=5400)
    assert not out.get("_brak")
    assert "widelki_ugodowe" in out and "spor_vs_ugoda" in out
    rej = DanacoRejestr(kat, "I C 50/25")
    assert rej.odczytaj_sekcje("ugoda") is not None
    assert any(w["zdarzenie"] == "UGODA_ANALIZA" for w in rej.odczytaj_log())


def test_analiza_ugodowa_sprawy_bez_sygnalow(tmp_path):
    kat = str(tmp_path / "pusta")
    DanacoRejestr(kat, "I C 0/25").init(metryka={"rezim": "cywilny"})
    out = U.analiza_ugodowa_sprawy(kat, "I C 0/25")
    assert out.get("_brak") is True
