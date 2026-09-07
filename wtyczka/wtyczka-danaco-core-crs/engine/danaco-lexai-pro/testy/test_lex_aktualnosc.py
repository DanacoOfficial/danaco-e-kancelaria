# -*- coding: utf-8 -*-
"""
Testy — pipeline aktualności i prowenancji bazy LEX (blueprint §3.6).
Tylko odczyt lex.db; raport aktualności, manifest synchronizacji, diff, bramka prowenancji.
"""
import sys
from pathlib import Path

import pytest

_LEXAI = Path(__file__).resolve().parents[1]
_LEXDB = _LEXAI.parent / "danaco-lex" / "lex.db"
sys.path.insert(0, str(_LEXAI.parent / "danaco-lex"))

import lex_aktualnosc as LA       # noqa: E402

_DB = pytest.mark.skipif(not _LEXDB.exists(), reason="brak lex.db")


# ── raport aktualności (DB) ──────────────────────────────────────────────────
@_DB
def test_raport_aktualnosci_struktura():
    rap = LA.raport_aktualnosci(str(_LEXDB), dzis="2026-06-05")
    assert rap["liczba_aktow"] == 56
    assert sum(rap["wg_statusu"].values()) == 56
    a0 = rap["akty"][0]
    for k in ("skrot", "wersja_od", "wiek_dni", "status_aktualnosci"):
        assert k in a0


@_DB
def test_raport_sortowanie_od_najstarszych():
    rap = LA.raport_aktualnosci(str(_LEXDB), dzis="2026-06-05")
    wieki = [a["wiek_dni"] for a in rap["akty"] if a["wiek_dni"] is not None]
    assert wieki == sorted(wieki, reverse=True)


@_DB
def test_progi_wplywaja_na_status():
    ostry = LA.raport_aktualnosci(str(_LEXDB), dzis="2026-06-05",
                                  prog_przeglad_dni=90, prog_przestarzaly_dni=180)
    luzny = LA.raport_aktualnosci(str(_LEXDB), dzis="2026-06-05",
                                  prog_przeglad_dni=3650, prog_przestarzaly_dni=7300)
    # luźniejsze progi mogą tylko zmniejszyć liczbę przestarzałych i zwiększyć aktualne
    assert luzny["wg_statusu"].get("PRZESTARZALY", 0) <= ostry["wg_statusu"].get("PRZESTARZALY", 0)
    assert luzny["wg_statusu"].get("AKTUALNY", 0) >= ostry["wg_statusu"].get("AKTUALNY", 0)


def test_status_aktualnosci_progi():
    assert LA._status_aktualnosci(None, 180, 365) == "NIEUSTALONY"
    assert LA._status_aktualnosci(10, 180, 365) == "AKTUALNY"
    assert LA._status_aktualnosci(200, 180, 365) == "DO_PRZEGLADU"
    assert LA._status_aktualnosci(400, 180, 365) == "PRZESTARZALY"


# ── manifest (DB) ────────────────────────────────────────────────────────────
@_DB
def test_manifest_deterministyczny():
    m1 = LA.manifest_bazy(str(_LEXDB))
    m2 = LA.manifest_bazy(str(_LEXDB))
    assert m1["odcisk"] == m2["odcisk"]
    assert m1["liczby"]["akty"] == 56
    assert m1["liczby"]["artykuly"] == 18058


@_DB
def test_manifest_znacznik_nie_wplywa_na_odcisk():
    a = LA.manifest_bazy(str(_LEXDB), znacznik="2026-01-01")
    b = LA.manifest_bazy(str(_LEXDB), znacznik="2026-06-05")
    assert a["odcisk"] == b["odcisk"]   # odcisk z treści, nie ze znacznika


# ── diff manifestów (syntetyczne) ────────────────────────────────────────────
def _man(akty, liczby, odcisk):
    return {"odcisk": odcisk, "akty": akty, "liczby": liczby}


def test_diff_bez_zmian_gdy_rowny_odcisk():
    m = _man([], {"akty": 1}, "ABC")
    assert LA.diff_manifestow(m, dict(m))["bez_zmian"] is True


def test_diff_pierwsza_synchronizacja():
    d = LA.diff_manifestow(None, _man([], {}, "X"))
    assert d["bez_zmian"] is False and "pierwsza" in d["powod"]


def test_diff_dodane_usuniete_zmienione():
    stary = _man([{"skrot": "KC", "wersja_od": "2025-01-01", "n_jednostek": 100},
                  {"skrot": "KK", "wersja_od": "2025-01-01", "n_jednostek": 50}],
                 {"akty": 2, "artykuly": 150}, "STARY")
    nowy = _man([{"skrot": "KC", "wersja_od": "2026-01-01", "n_jednostek": 105},  # zmiana wersji
                 {"skrot": "KPC", "wersja_od": "2026-01-01", "n_jednostek": 70}],  # dodany; KK usunięty
                {"akty": 2, "artykuly": 175}, "NOWY")
    d = LA.diff_manifestow(stary, nowy)
    assert d["podsumowanie"] == {"dodane": 1, "usuniete": 1, "zmienione": 1}
    assert d["dodane_akty"][0]["skrot"] == "KPC"
    assert d["usuniete_akty"][0]["skrot"] == "KK"
    zm = d["zmienione_akty"][0]
    assert zm["skrot"] == "KC" and zm["delta_jednostek"] == 5
    assert d["delty_liczb"]["artykuly"] == 25


# ── bramka prowenancji ───────────────────────────────────────────────────────
def test_prowenancja_komplet_przyjete():
    r = LA.waliduj_prowenancje_orzeczenia(
        {"sygnatura": "II CSK 1/20", "sad": "SN", "data_wyroku": "2020-03-01",
         "lex_nr": "123456", "teza": "Teza orzeczenia."})
    assert r["przyjete"] and r["braki"] == []
    assert r["prowenancja"]["zrodlo"] == "123456"


def test_prowenancja_brak_zrodla_odrzucone():
    r = LA.waliduj_prowenancje_orzeczenia(
        {"sygnatura": "II CSK 1/20", "sad": "SN", "data_wyroku": "2020-03-01", "teza": "x"})
    assert not r["przyjete"] and "zrodlo" in r["braki"]


def test_prowenancja_pusty_wszystkie_braki():
    r = LA.waliduj_prowenancje_orzeczenia({})
    assert set(r["braki"]) == set(LA.POLA_PROWENANCJI)
