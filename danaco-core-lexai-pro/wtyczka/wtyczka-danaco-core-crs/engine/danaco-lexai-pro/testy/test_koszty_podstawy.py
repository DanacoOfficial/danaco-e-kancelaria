# -*- coding: utf-8 -*-
"""Testy jednostkowe DanacoKoszty — kalkulatory opłat i ocena zwolnienia."""
import pytest

from danaco_koszty.koszty import (
    KosztyError, oblicz_dla_sprawy, oblicz_oplate_administracyjna,
    oblicz_oplate_cywilna, oblicz_oplate_karna, ocen_zwolnienie,
)


# ── oblicz_oplate_cywilna ─────────────────────────────────────────────────────

@pytest.mark.parametrize("wartosc,rodzaj,oczekiwana", [
    (100_000, "pozew", 5_000.0),        # 5% wartości przedmiotu sporu
    (100, "pozew", 30),                  # minimum ustawowe 30 zł
    (10_000_000, "pozew", 200_000),      # maksimum ustawowe 200 000 zł
    (100_000, "apelacja", 5_000.0),      # apelacja = 5% wartości zaskarżenia
    (100_000, "zazalenie", 1_000.0),     # zażalenie = 1/5 wpisu od pozwu
    (10_000_000, "zazalenie", 40_000),   # zażalenie: max 40 000 zł
    (100_000, "sprzeciw", 0),            # sprzeciw zwolniony ustawowo
])
def test_oplata_cywilna(wartosc, rodzaj, oczekiwana):
    wynik = oblicz_oplate_cywilna(wartosc, rodzaj)
    assert wynik["oplata_pln"] == oczekiwana
    assert wynik["regulacja"], "wynik musi nieść podstawę prawną"


def test_oplata_cywilna_ujemna_wartosc_blad():
    with pytest.raises(KosztyError):
        oblicz_oplate_cywilna(-1, "pozew")


# ── oblicz_oplate_karna ───────────────────────────────────────────────────────

def test_grzywna_stawki_dzienne():
    wynik = oblicz_oplate_karna(100, 20.0)
    assert wynik["grzywna_pln"] == 2_000.0
    assert wynik["regulacja"] == "art. 33 § 1-3 KK"


@pytest.mark.parametrize("stawki,kwota", [
    (5, 15.0),      # liczba stawek < 10
    (600, 15.0),    # liczba stawek > 540
    (100, 5.0),     # kwota stawki < 10 zł
    (100, 3_000.0), # kwota stawki > 2000 zł
])
def test_grzywna_poza_zakresem_ustawowym(stawki, kwota):
    with pytest.raises(KosztyError):
        oblicz_oplate_karna(stawki, kwota)


# ── oblicz_oplate_administracyjna ─────────────────────────────────────────────

def test_wpis_staly_ppsa():
    wynik = oblicz_oplate_administracyjna("skarga_wsa_decyzja")
    assert wynik["oplata_pln"] == 200


def test_wpis_staly_nieznany_typ_blad():
    with pytest.raises(KosztyError, match="Nieznany typ"):
        oblicz_oplate_administracyjna("skarga_kosmiczna")


# ── ocen_zwolnienie ───────────────────────────────────────────────────────────

def test_zwolnienie_obie_przeslanki_wnioskowac():
    wynik = ocen_zwolnienie(2_000, 3, 5_000)
    assert wynik["rekomendacja"] == "WNIOSKOWAĆ"
    assert wynik["przeslanki_spelnione"] == 2


def test_zwolnienie_jedna_przeslanka_rozwazyc():
    # dochód per capita wysoki, ale koszty > 50% dochodu
    wynik = ocen_zwolnienie(6_000, 1, 4_000)
    assert wynik["rekomendacja"] == "ROZWAŻYĆ"
    assert wynik["przeslanki_spelnione"] == 1


def test_zwolnienie_brak_przeslanek_nie_wnioskowac():
    wynik = ocen_zwolnienie(20_000, 1, 500)
    assert wynik["rekomendacja"] == "NIE WNIOSKOWAĆ"
    assert wynik["przeslanki_spelnione"] == 0


def test_zwolnienie_zero_osob_traktowane_jako_jedna():
    wynik = ocen_zwolnienie(1_000, 0, 100)
    assert wynik["dochod_per_capita_pln"] == 1_000.0


# ── oblicz_dla_sprawy (integracja z vault, na tmp_path) ──────────────────────

def _przygotuj_sprawe(tmp_path, rezim: str, profil: str) -> str:
    from danaco_index.index import DanacoIndex
    idx = DanacoIndex(str(tmp_path), "I C 100/26")
    idx.save("naglowek_sprawy", {"sygnatura": "I C 100/26", "rezim": rezim})
    idx.save("draft_pisma", {"profil_pisma": profil})
    return "I C 100/26"


def test_dla_sprawy_pozew_cywilny(tmp_path):
    syg = _przygotuj_sprawe(tmp_path, "cywilny", "pozew")
    wynik = oblicz_dla_sprawy(str(tmp_path), syg, wartosc_zaskarzenia_pln=100_000)
    assert wynik["ok"] is True
    assert wynik["oplata_pln"] == 5_000.0
    assert wynik["zapisano_w_vault"] == "kalkulacja_kosztow"


def test_dla_sprawy_pozew_bez_wartosci_blad(tmp_path):
    syg = _przygotuj_sprawe(tmp_path, "cywilny", "pozew")
    with pytest.raises(KosztyError, match="wartosc_zaskarzenia_pln"):
        oblicz_dla_sprawy(str(tmp_path), syg)


def test_dla_sprawy_apelacja_karna_bez_oplaty(tmp_path):
    syg = _przygotuj_sprawe(tmp_path, "karny", "apelacja")
    wynik = oblicz_dla_sprawy(str(tmp_path), syg)
    assert wynik["oplata_pln"] == 0


def test_dla_sprawy_skarga_wsa_wpis_staly(tmp_path):
    syg = _przygotuj_sprawe(tmp_path, "administracyjny", "skarga_wsa")
    wynik = oblicz_dla_sprawy(str(tmp_path), syg)
    assert wynik["oplata_pln"] == 200


def test_dla_sprawy_zapisuje_kalkulacje_w_vault(tmp_path):
    from danaco_index.index import DanacoIndex
    syg = _przygotuj_sprawe(tmp_path, "cywilny", "pozew")
    oblicz_dla_sprawy(str(tmp_path), syg, wartosc_zaskarzenia_pln=10_000)
    kalkulacja = DanacoIndex(str(tmp_path), syg).load("kalkulacja_kosztow")
    assert kalkulacja and kalkulacja["wynik"]["oplata_pln"] == 500.0
