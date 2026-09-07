# -*- coding: utf-8 -*-
"""Testy jednostkowe DanacoProc — właściwość sądu i dopuszczalność środka."""
import pytest

from danaco_proc.proc import (
    ustal_wlasciwosc_miejscowa, ustal_wlasciwosc_rzeczowa,
    waliduj_dopuszczalnosc_srodka, waliduj_proc_wstepny, wczytaj_mape_forum,
)


# ── wczytaj_mape_forum ────────────────────────────────────────────────────────

def test_mapa_forum_ma_strukture_sadowa():
    mapa = wczytaj_mape_forum()
    assert "sady_apelacyjne" in mapa and mapa["sady_apelacyjne"]
    assert "sady_okregowe" in mapa and mapa["sady_okregowe"]
    assert "wsa" in mapa and mapa["wsa"]


# ── ustal_wlasciwosc_rzeczowa ─────────────────────────────────────────────────

@pytest.mark.parametrize("rezim,profil,kwargs,szczebel", [
    ("cywilny", "pozew", {"wartosc_przedmiotu": 50_000}, "SR"),
    ("cywilny", "pozew", {"wartosc_przedmiotu": 150_000}, "SO"),
    ("cywilny", "pozew", {"typ_sprawy": "rozwód"}, "SO"),
    ("cywilny", "skarga_kasacyjna", {}, "SN"),
    ("cywilny", "apelacja", {}, "SO_lub_SA"),
    ("karny", "pozew", {}, "SR"),  # domyślnie sprawy karne 1. instancji → SR
    ("karny", "pozew", {"typ_czynu": "art. 148 § 1 KK"}, "SO"),
    ("karny", "skarga_kasacyjna", {}, "SN"),
    ("administracyjny", "skarga_wsa", {}, "WSA"),
    ("administracyjny", "skarga_kasacyjna", {}, "NSA"),
    ("administracyjny", "odwolanie", {}, "ORGAN_II_INSTANCJI"),
])
def test_wlasciwosc_rzeczowa(rezim, profil, kwargs, szczebel):
    wynik = ustal_wlasciwosc_rzeczowa(rezim, profil, **kwargs)
    assert wynik["szczebel"] == szczebel
    assert wynik["podstawa_prawna"], "wynik musi nieść podstawę prawną"


def test_wlasciwosc_rzeczowa_pozew_bez_wps_nieustalona():
    wynik = ustal_wlasciwosc_rzeczowa("cywilny", "pozew")
    assert wynik["szczebel"] == "NIEUSTALONY"
    assert wynik["pewnosc"] == "NISKA"


def test_wlasciwosc_rzeczowa_nieznany_rezim():
    wynik = ustal_wlasciwosc_rzeczowa("kosmiczny", "pozew")
    assert wynik["szczebel"] == "NIEUSTALONY"


# ── ustal_wlasciwosc_miejscowa ────────────────────────────────────────────────

def test_miejscowa_umowa_prorogacyjna_ma_pierwszenstwo():
    wynik = ustal_wlasciwosc_miejscowa(
        "cywilny", "pozew",
        miejsce_zamieszkania_pozwanego="Kraków",
        umowa_prorogacyjna="Warszawa",
    )
    assert wynik["kryterium"] == "umowna (prorogacyjna)"
    assert wynik["miejscowosc"] == "Warszawa"


def test_miejscowa_wylaczna_nieruchomosc():
    wynik = ustal_wlasciwosc_miejscowa(
        "cywilny", "pozew",
        wlasciwosc_wylaczna=True,
        miejsce_polozenia_nieruchomosci="Gdańsk",
    )
    assert wynik["kryterium"] == "wyłączna"
    assert wynik["podstawa_prawna"] == "art. 38 KPC"


def test_miejscowa_cywilna_ogolna_z_alternatywami():
    wynik = ustal_wlasciwosc_miejscowa(
        "cywilny", "pozew",
        miejsce_zamieszkania_pozwanego="Poznań",
        miejsce_wykonania_umowy="Wrocław",
    )
    assert wynik["miejscowosc"] == "Poznań"  # właściwość ogólna jako główna
    assert len(wynik["alternatywy"]) == 1
    assert wynik["alternatywy"][0]["miejscowosc"] == "Wrocław"


def test_miejscowa_karna_miejsce_czynu():
    wynik = ustal_wlasciwosc_miejscowa("karny", "apelacja", miejsce_zdarzenia="Łódź")
    assert wynik["kryterium"] == "miejsce popełnienia czynu"
    assert wynik["podstawa_prawna"] == "art. 31 § 1 KPK"


def test_miejscowa_administracyjna_siedziba_organu():
    wynik = ustal_wlasciwosc_miejscowa("administracyjny", "skarga_wsa",
                                       siedziba_organu="Olsztyn")
    assert wynik["miejscowosc"] == "Olsztyn"


def test_miejscowa_cywilna_bez_danych_nieustalona():
    wynik = ustal_wlasciwosc_miejscowa("cywilny", "pozew")
    assert wynik["miejscowosc"] == "NIEUSTALONA"
    assert wynik["pewnosc"] == "NISKA"


# ── waliduj_dopuszczalnosc_srodka ─────────────────────────────────────────────

def test_dopuszczalnosc_pozew_cywilny_ok():
    assert waliduj_dopuszczalnosc_srodka("pozew", "cywilny") == []


def test_dopuszczalnosc_pozew_w_karnym_blok():
    problemy = waliduj_dopuszczalnosc_srodka("pozew", "karny")
    assert len(problemy) == 1
    assert problemy[0]["kod"] == "PROFIL_NIEDOPUSZCZALNY"
    assert problemy[0]["severity"] == "BLOK"


def test_dopuszczalnosc_nieznany_profil_blok():
    problemy = waliduj_dopuszczalnosc_srodka("manifest", "cywilny")
    assert problemy[0]["kod"] == "PROFIL_NIEZNANY"


# ── waliduj_proc_wstepny ──────────────────────────────────────────────────────

def test_proc_wstepny_kompletny_naglowek_bez_problemow():
    naglowek = {
        "rezim": "cywilny", "profil_pisma": "pozew",
        "miejsce_zamieszkania_pozwanego": "Kraków",
        "wartosc_przedmiotu_sporu": 50_000,
    }
    assert waliduj_proc_wstepny(naglowek) == []


def test_proc_wstepny_pozew_bez_danych_ostrzega():
    problemy = waliduj_proc_wstepny({"rezim": "cywilny", "profil_pisma": "pozew"})
    assert any("BRAK_KRYTERIOW_WLASCIWOSCI" in p for p in problemy)
    assert any("BRAK_WPS" in p for p in problemy)


def test_proc_wstepny_skarga_wsa_bez_organu_ostrzega():
    problemy = waliduj_proc_wstepny(
        {"rezim": "administracyjny", "profil_pisma": "skarga_wsa"})
    assert any("BRAK_SIEDZIBY_ORGANU" in p for p in problemy)


def test_proc_wstepny_niedopuszczalny_profil_blokuje():
    problemy = waliduj_proc_wstepny({"rezim": "karny", "profil_pisma": "pozew"})
    assert any(p.startswith("PROC_BLOK") for p in problemy)
