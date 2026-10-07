# -*- coding: utf-8 -*-
"""
Testy F4 — prognoza ilosciowa (wartosc oczekiwana sporu).
Kompetencja agenta Prognosta (DanacoPrognoza). Sklada trzy sygnaly systemu
(graf + historia + kosztorys) w deterministyczny rachunek — bez nowej wiedzy prawnej.
"""
import sys
from pathlib import Path

import pytest

_LEXAI = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_LEXAI))
sys.path.insert(0, str(_LEXAI / "danaco_rejestr"))

from danaco_strategia import prognoza as P       # noqa: E402
from danaco_strategia import wyniki as WY        # noqa: E402
from rejestr import DanacoRejestr                # noqa: E402


# ── waga historii (Bayes-shrinkage) ──────────────────────────────────────────
@pytest.mark.parametrize("n,oczek", [
    (0, 0.0), (5, 0.5), (15, 0.75),
])
def test_waga_historii(n, oczek):
    assert P.waga_historii(n) == pytest.approx(oczek)


def test_waga_historii_rosnie_monotonicznie():
    wagi = [P.waga_historii(n) for n in range(0, 50, 5)]
    assert wagi == sorted(wagi) and wagi[0] == 0.0 and wagi[-1] < 1.0


# ── rozklad grafowy ──────────────────────────────────────────────────────────
def test_rozklad_grafowy_sumuje_sie_do_jeden():
    r = P.rozklad_grafowy(0.7, 0.6)
    assert r == {"pelna": 0.42, "czesciowa": 0.28, "oddalenie": 0.3}
    assert round(sum(r.values()), 6) == 1.0


def test_rozklad_grafowy_clamp_powyzej_jeden():
    r = P.rozklad_grafowy(1.5, 0.6)
    assert r["oddalenie"] == 0.0 and round(sum(r.values()), 6) == 1.0


# ── rozklad historyczny ──────────────────────────────────────────────────────
def test_rozklad_historyczny_czestosci_i_odzysk():
    h = P.rozklad_historyczny([
        {"wynik": "uwzglednione"}, {"wynik": "uwzglednione"},
        {"wynik": "czesciowo", "zakres_procent": 40},
        {"wynik": "oddalone"},
        {"wynik": "umorzone"},  # proceduralne — poza rozkładem merytorycznym
    ])
    assert h["n"] == 4
    assert h["rozklad"] == {"pelna": 0.5, "czesciowa": 0.25, "oddalenie": 0.25}
    assert h["sredni_odzysk_czesciowej"] == 0.4


def test_rozklad_historyczny_pusty():
    assert P.rozklad_historyczny([]) is None
    assert P.rozklad_historyczny([{"wynik": "umorzone"}]) is None


# ── laczenie rozkladow ───────────────────────────────────────────────────────
def test_polacz_rozklady_mieszanina_wypukla():
    graf = {"pelna": 0.42, "czesciowa": 0.28, "oddalenie": 0.30}
    hist = {"pelna": 0.3333, "czesciowa": 0.3333, "oddalenie": 0.3333}
    mix = P.polacz_rozklady(graf, hist, waga=0.375)
    assert mix["pelna"] == pytest.approx(0.3875, abs=1e-3)
    assert round(sum(mix.values()), 6) == 1.0


def test_polacz_waga_skrajna_zwraca_skladnik():
    graf = {"pelna": 1.0, "czesciowa": 0.0, "oddalenie": 0.0}
    hist = {"pelna": 0.0, "czesciowa": 0.0, "oddalenie": 1.0}
    assert P.polacz_rozklady(graf, hist, 1.0)["oddalenie"] == 1.0
    assert P.polacz_rozklady(graf, hist, 0.0)["pelna"] == 1.0


# ── wartosc oczekiwana ───────────────────────────────────────────────────────
def test_wartosc_oczekiwana_znana():
    rozklad = {"pelna": 0.5, "czesciowa": 0.0, "oddalenie": 0.5}
    ev = P.wartosc_oczekiwana(rozklad, 100000, koszt_wlasny=10000,
                              koszt_przeciwnika=0, odzysk_czesciowy=0.5)
    # 0.5*(100000-10000) + 0 + 0.5*(-10000) = 45000 - 5000 = 40000
    assert ev["ev"] == 40000.0
    assert len(ev["scenariusze"]) == 3


def test_wartosc_oczekiwana_ryzyko_kosztow_przeciwnika():
    rozklad = {"pelna": 0.0, "czesciowa": 0.0, "oddalenie": 1.0}
    ev = P.wartosc_oczekiwana(rozklad, 100000, koszt_wlasny=8000, koszt_przeciwnika=5400)
    assert ev["ev"] == -13400.0  # pewna przegrana: -koszt_wlasny - koszt_przeciwnika


# ── pelna prognoza ───────────────────────────────────────────────────────────
def test_prognoza_graf_i_historia():
    hist = [{"wynik": "uwzglednione"}, {"wynik": "czesciowo", "zakres_procent": 60},
            {"wynik": "oddalone"}]
    out = P.prognoza_ilosciowa(0.7, hist, wps=100000, koszt_wlasny=8000,
                               koszt_przeciwnika=5400)
    assert out["zrodla"] == ["graf", "historia"]
    assert out["prowenancja"]["podstawa_historyczna"] == 3
    assert out["prowenancja"]["odzysk_czesciowy"] == 0.6  # ze sredniej historycznej
    assert round(sum(out["rozklad"].values()), 6) == 1.0
    assert out["wartosc_oczekiwana"] == out["batna_wartosc_sporu"]


def test_prognoza_tylko_graf():
    out = P.prognoza_ilosciowa(0.8, [], wps=50000)
    assert out["zrodla"] == ["graf"]
    assert out["prowenancja"]["podstawa_historyczna"] == 0
    assert out["prowenancja"]["odzysk_czesciowy"] == P.ODZYSK_CZESCIOWY_DOMYSLNY


def test_prognoza_tylko_historia():
    hist = [{"wynik": "uwzglednione"}, {"wynik": "oddalone"}]
    out = P.prognoza_ilosciowa(None, hist, wps=50000)
    assert out["zrodla"] == ["historia"]
    assert out["rozklad"]["pelna"] == 0.5


def test_prognoza_brak_sygnalow():
    out = P.prognoza_ilosciowa(None, [], wps=50000)
    assert out.get("_brak") is True


def test_prognoza_bez_wps_daje_rozklad_bez_ev():
    out = P.prognoza_ilosciowa(0.6, [], wps=None)
    assert out["wartosc_oczekiwana"] is None
    assert "scenariusze" not in out
    assert round(sum(out["rozklad"].values()), 6) == 1.0


def test_prognoza_jest_deterministyczna():
    hist = [{"wynik": "czesciowo", "zakres_procent": 50}]
    a = P.prognoza_ilosciowa(0.55, hist, wps=12345, koszt_wlasny=1000)
    b = P.prognoza_ilosciowa(0.55, hist, wps=12345, koszt_wlasny=1000)
    assert a == b


# ── wiązanie ze stanem sprawy (warstwa serwera) ──────────────────────────────
def _zbuduj_sprawe_z_grafem(katalog, sygnatura, wps=100000):
    rej = DanacoRejestr(katalog, sygnatura)
    rej.init(metryka={"rezim": "cywilny", "profil": "pozew",
                      "wartosc_przedmiotu_sporu": wps})
    for wid, typ, pew in [("F1", "fakt", "wysoka"), ("N1", "norma", "wysoka"),
                          ("O1", "orzeczenie", "srednia"), ("S1", "skutek", "wysoka")]:
        rej.dodaj_wezel(wid, typ, pewnosc=pew)
    rej.dodaj_krawedz("F1", "N1", "wynika_z")
    rej.dodaj_krawedz("N1", "O1", "wzmacnia")
    rej.dodaj_krawedz("O1", "S1", "wzmacnia")
    return rej


def test_prognoza_sprawy_czyta_graf_wps_i_zapisuje_sekcje(tmp_path):
    kat = str(tmp_path / "sprawa")
    _zbuduj_sprawe_z_grafem(kat, "I C 100/25", wps=100000)
    out = P.prognoza_sprawy(kat, "I C 100/25", koszt_wlasny=8000, koszt_przeciwnika=5400)
    assert "graf" in out["zrodla"]                       # p_graf wyciągnięte z grafu
    assert out["wps"] == 100000.0                        # WPS z metryki
    assert out["wartosc_oczekiwana"] is not None
    # sekcja zapisana do .danaco-index + ślad w logu
    assert DanacoRejestr(kat, "I C 100/25").odczytaj_sekcje("prognoza_ilosciowa") is not None
    log = DanacoRejestr(kat, "I C 100/25").odczytaj_log()
    assert any(w["zdarzenie"] == "PROGNOZA_ILOSCIOWA" for w in log)


def test_prognoza_sprawy_laczy_historie_portfela(tmp_path):
    portfel = tmp_path / "portfel"
    # korpus historyczny: 2 sprawy cywilne/pozew zamknięte
    for syg, wyn in [("I C 1/24", "uwzglednione"), ("I C 2/24", "oddalone")]:
        WY.zapisz_rozstrzygniecie(str(portfel / syg.replace(" ", "_").replace("/", "_")), syg,
                                  {"wynik": wyn, "linia_decydujaca": "art. 471 KC",
                                   "profil": "pozew", "rezim": "cywilny"})
    kat = str(portfel / "biezaca")
    _zbuduj_sprawe_z_grafem(kat, "I C 9/25", wps=80000)
    out = P.prognoza_sprawy(kat, "I C 9/25", katalog_portfela=str(portfel))
    assert out["zrodla"] == ["graf", "historia"]
    assert out["prowenancja"]["podstawa_historyczna"] == 2


def test_prognoza_sprawy_bez_grafu_bez_historii(tmp_path):
    kat = str(tmp_path / "pusta")
    rej = DanacoRejestr(kat, "I C 0/25")
    rej.init(metryka={"rezim": "cywilny"})
    out = P.prognoza_sprawy(kat, "I C 0/25")
    assert out.get("_brak") is True
