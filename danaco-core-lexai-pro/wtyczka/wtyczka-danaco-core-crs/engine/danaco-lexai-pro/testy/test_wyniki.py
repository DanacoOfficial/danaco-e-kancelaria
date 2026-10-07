# -*- coding: utf-8 -*-
"""
Testy F4 — petla wynikow (rejestr rozstrzygniec; kalibracja Prognosty).
Kompetencja agenta Prognosta (DanacoPrognoza / DanacoStrategia). Brak nowej bramki —
pomiar historyczny na zamknietych sprawach Danaco, nie kontrola jakosci pisma.
"""
import sys
from pathlib import Path

import pytest

_LEXAI = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_LEXAI))
sys.path.insert(0, str(_LEXAI / "danaco_rejestr"))

from danaco_strategia import wyniki as W       # noqa: E402
from rejestr import DanacoRejestr               # noqa: E402


# ── normalizacja wyniku ──────────────────────────────────────────────────────
@pytest.mark.parametrize("wejscie,oczek", [
    ("uwzglednione", "uwzglednione"), ("uwzględnione", "uwzglednione"),
    ("WYGRANE", "uwzglednione"), ("Częściowo", "czesciowo"),
    ("oddalona", "oddalone"), ("przegrane", "oddalone"),
    ("umorzona", "umorzone"), ("zwrocone", "odrzucone"),
])
def test_normalizuj_wynik_kanon(wejscie, oczek):
    assert W.normalizuj_wynik(wejscie) == oczek


def test_normalizuj_wynik_nieznany():
    assert W.normalizuj_wynik("cokolwiek") is None
    assert W.normalizuj_wynik("") is None
    assert W.normalizuj_wynik(None) is None


# ── walidacja rozstrzygniecia ────────────────────────────────────────────────
def test_waliduj_ok():
    o = W.waliduj_rozstrzygniecie({"wynik": "uwzglednione",
                                   "linia_decydujaca": "art. 286 KK"})
    assert o["ok"] and o["braki"] == [] and o["wynik_kanon"] == "uwzglednione"


def test_waliduj_brak_linii_decydujacej():
    o = W.waliduj_rozstrzygniecie({"wynik": "oddalone"})
    assert not o["ok"]
    assert any(b["pole"] == "linia_decydujaca" for b in o["braki"])


def test_waliduj_nieznany_wynik():
    o = W.waliduj_rozstrzygniecie({"wynik": "xyz", "linia_decydujaca": "L"})
    assert not o["ok"]
    assert any(b["pole"] == "wynik" for b in o["braki"])


def test_waliduj_czesciowo_zakres_poza_skala():
    o = W.waliduj_rozstrzygniecie({"wynik": "czesciowo", "linia_decydujaca": "L",
                                   "zakres_procent": 150})
    assert not o["ok"]
    assert any(b["pole"] == "zakres_procent" for b in o["braki"])


# ── wartosc wygranej ─────────────────────────────────────────────────────────
@pytest.mark.parametrize("r,oczek", [
    ({"wynik": "uwzglednione"}, 1.0),
    ({"wynik": "oddalone"}, 0.0),
    ({"wynik": "czesciowo"}, 0.5),
    ({"wynik": "czesciowo", "zakres_procent": 70}, 0.7),
    ({"wynik": "umorzone"}, None),
    ({"wynik": "odrzucone"}, None),
])
def test_wartosc_wygranej(r, oczek):
    assert W.wartosc_wygranej(r) == oczek


# ── zapis / odczyt ───────────────────────────────────────────────────────────
def test_zapisz_i_odczytaj_roundtrip(tmp_path):
    kat = str(tmp_path / "sprawa")
    res = W.zapisz_rozstrzygniecie(kat, "I C 10/25",
                                   {"wynik": "czesciowo", "zakres_procent": 60,
                                    "linia_decydujaca": "art. 471 KC", "profil": "pozew",
                                    "rezim": "cywilny", "instancja": "I"})
    assert res["zapisano"] and res["liczba_w_sprawie"] == 1
    lista = W.odczytaj_rozstrzygniecia(kat, "I C 10/25")
    assert len(lista) == 1
    assert lista[0]["wynik"] == "czesciowo"
    assert lista[0]["wartosc_wygranej"] == 0.6


def test_zapisz_odrzuca_niepelne_i_nie_zapisuje(tmp_path):
    kat = str(tmp_path / "sprawa")
    res = W.zapisz_rozstrzygniecie(kat, "I C 11/25", {"wynik": "oddalone"})  # brak linii
    assert res["zapisano"] is False
    assert W.odczytaj_rozstrzygniecia(kat, "I C 11/25") == []


def test_zapis_znaczy_log(tmp_path):
    kat = str(tmp_path / "sprawa")
    W.zapisz_rozstrzygniecie(kat, "II K 5/25",
                             {"wynik": "uwzglednione", "linia_decydujaca": "art. 5 KK"})
    log = DanacoRejestr(kat, "II K 5/25").odczytaj_log()
    assert any(w["zdarzenie"] == "ROZSTRZYGNIECIE_ZAPISANE" for w in log)


def test_wiele_instancji_w_sprawie(tmp_path):
    kat = str(tmp_path / "sprawa")
    W.zapisz_rozstrzygniecie(kat, "I C 1/25",
                             {"wynik": "oddalone", "linia_decydujaca": "L", "instancja": "I"})
    W.zapisz_rozstrzygniecie(kat, "I C 1/25",
                             {"wynik": "uwzglednione", "linia_decydujaca": "L", "instancja": "II"})
    assert len(W.odczytaj_rozstrzygniecia(kat, "I C 1/25")) == 2


# ── skan portfela + statystyki ───────────────────────────────────────────────
def _portfel(tmp_path):
    root = tmp_path / "portfel"
    dane = [
        ("I C 1/25", {"wynik": "uwzglednione", "linia_decydujaca": "art. 471 KC",
                      "profil": "pozew", "rezim": "cywilny"}),
        ("I C 2/25", {"wynik": "oddalone", "linia_decydujaca": "art. 471 KC",
                      "profil": "pozew", "rezim": "cywilny"}),
        ("I C 3/25", {"wynik": "czesciowo", "zakres_procent": 50, "linia_decydujaca": "art. 415 KC",
                      "profil": "pozew", "rezim": "cywilny"}),
        ("II K 9/25", {"wynik": "umorzone", "linia_decydujaca": "art. 17 KPK",
                       "profil": "apelacja", "rezim": "karny"}),
    ]
    for syg, r in dane:
        W.zapisz_rozstrzygniecie(str(root / syg.replace(" ", "_").replace("/", "_")), syg, r)
    return str(root)


def test_skanuj_rozstrzygniecia_agreguje(tmp_path):
    portfel = _portfel(tmp_path)
    sk = W.skanuj_rozstrzygniecia(portfel)
    assert sk["liczba_spraw"] == 4
    assert sk["liczba_rozstrzygniec"] == 4
    assert all("sygnatura" in r for r in sk["rozstrzygniecia"])


def test_statystyki_win_rate_per_linia(tmp_path):
    portfel = _portfel(tmp_path)
    korpus = W.skanuj_rozstrzygniecia(portfel)["rozstrzygniecia"]
    st = W.statystyki_wynikow(korpus, grupuj_wg="linia_decydujaca")
    # globalnie: merytoryczne = uwzglednione(1) + oddalone(0) + czesciowo(0.5) = 1.5 / 3 = 0.5
    assert st["globalne"]["n_merytoryczne"] == 3
    assert st["globalne"]["n_proceduralne"] == 1
    assert st["globalne"]["win_rate"] == 0.5
    grupy = st["grupy"]
    assert grupy["art. 471 KC"]["win_rate"] == 0.5   # 1.0 i 0.0
    assert grupy["art. 415 KC"]["win_rate"] == 0.5   # czesciowo 50%


# ── kalibracja Prognosty ─────────────────────────────────────────────────────
def test_kalibracja_filtr_rezim(tmp_path):
    portfel = _portfel(tmp_path)
    k = W.kalibracja_prognozy(portfel, rezim="cywilny")
    assert k["podstawa"] == 3 and k["win_rate"] == 0.5


def test_kalibracja_filtr_linia(tmp_path):
    portfel = _portfel(tmp_path)
    k = W.kalibracja_prognozy(portfel, linia="471")
    assert k["podstawa"] == 2 and k["win_rate"] == 0.5


def test_kalibracja_brak_danych_jawnie(tmp_path):
    portfel = _portfel(tmp_path)
    k = W.kalibracja_prognozy(portfel, rezim="podatkowy")
    assert k["podstawa"] == 0 and k["win_rate"] is None
    assert "graf" in k["komentarz"].lower()
