# -*- coding: utf-8 -*-
"""Testy jednostkowe DanacoZarzuty — walidacja zarzutów zaskarżenia."""
import pytest

from danaco_zarzuty.zarzuty import (
    PROFILE_ZASKARZENIOWE, TYPY_ZARZUTOW, ZarzutyError, uruchom_zarzuty,
    waliduj_liste_zarzutow, waliduj_zarzut,
)


def _zarzut(**zmiany) -> dict:
    z = {
        "typ": "OBRAZA_PRAWA_PROCESOWEGO",
        "przepis": "art. 410 KPK",
        "fragment_wyroku": "Sąd pominął zeznania świadka A.B. złożone na rozprawie "
                            "w dniu 12 stycznia 2026 r., mimo że dotyczyły alibi.",
        "wplyw_na_wynik": "Pominięcie zeznań świadka alibi doprowadziło do błędnego "
                           "ustalenia obecności oskarżonego na miejscu zdarzenia, "
                           "co bezpośrednio przesądziło o przypisaniu sprawstwa.",
        "dowod_lub_argument": "protokół rozprawy z 12.01.2026, k. 44-45 akt",
    }
    z.update(zmiany)
    return z


# ── waliduj_zarzut ────────────────────────────────────────────────────────────

def test_poprawny_zarzut_karny_bez_problemow():
    assert waliduj_zarzut(_zarzut(), "karny") == []


def test_typ_normalizowany_do_kanonu():
    # spacje i małe litery → forma kanoniczna
    assert waliduj_zarzut(_zarzut(typ="obraza prawa procesowego"), "karny") == []


def test_brak_typu_zarzutu():
    problemy = waliduj_zarzut(_zarzut(typ=""), "karny", 2)
    assert problemy == ["Zarzut #2: brak typu zarzutu"]


def test_rezim_nieobslugiwany():
    problemy = waliduj_zarzut(_zarzut(), "kosmiczny")
    assert any("nieobsługiwany" in p for p in problemy)


def test_typ_niedopuszczalny_w_rezimie():
    # typ z katalogu KPK nie istnieje w katalogu cywilnym
    problemy = waliduj_zarzut(_zarzut(typ="RAZACA_NIEWSPOLMIERNOSC"), "cywilny")
    assert any("niedopuszczalny w reżimie 'cywilny'" in p for p in problemy)


@pytest.mark.parametrize("przepis", ["", "286 KK", "paragraf 6 kodeksu"])
def test_przepis_pusty_lub_zly_format(przepis):
    problemy = waliduj_zarzut(_zarzut(przepis=przepis), "karny")
    assert any("przepis" in p for p in problemy)


@pytest.mark.parametrize("przepis", [
    "art. 286 § 1 KK", "art. 438 pkt 2 KPK", "art. 174 pkt 1 PPSA",
    "art. 233 § 1 KPC", "art. 6 ust. 1 EKPC",
])
def test_przepis_poprawne_formaty(przepis):
    assert waliduj_zarzut(_zarzut(przepis=przepis), "karny") == []


def test_fragment_wyroku_za_krotki():
    problemy = waliduj_zarzut(_zarzut(fragment_wyroku="za krótki cytat"), "karny")
    assert any("fragment_wyroku za krótki" in p for p in problemy)


def test_wplyw_na_wynik_wymagany_dla_procesowych():
    problemy = waliduj_zarzut(_zarzut(wplyw_na_wynik="krótko"), "karny")
    assert any("wplyw_na_wynik za krótki" in p for p in problemy)


def test_wplyw_na_wynik_niewymagany_dla_materialnych():
    z = _zarzut(typ="OBRAZA_PRAWA_MATERIALNEGO", przepis="art. 286 § 1 KK",
                wplyw_na_wynik="")
    assert waliduj_zarzut(z, "karny") == []


# ── waliduj_liste_zarzutow ────────────────────────────────────────────────────

def test_pusta_lista_zarzutow():
    problemy = waliduj_liste_zarzutow([], "karny")
    assert problemy == ["Brak zarzutów — przy zaskarżeniu wymagany jest ≥1 zarzut."]


def test_duplikaty_zarzutow_wykrywane():
    problemy = waliduj_liste_zarzutow([_zarzut(), _zarzut()], "karny")
    assert any("niemal identyczne" in p for p in problemy)


def test_rozne_typy_nie_sa_duplikatami():
    z2 = _zarzut(typ="OBRAZA_PRAWA_MATERIALNEGO", przepis="art. 286 § 1 KK")
    assert waliduj_liste_zarzutow([_zarzut(), z2], "karny") == []


# ── katalogi ──────────────────────────────────────────────────────────────────

def test_katalog_typow_karnych_kompletny():
    assert len(TYPY_ZARZUTOW["karny"]) == 5  # art. 438 pkt 1-5 KPK
    assert "apelacja" in PROFILE_ZASKARZENIOWE


# ── uruchom_zarzuty (integracja z vault, na tmp_path) ────────────────────────

def _przygotuj_sprawe(tmp_path, profil="apelacja") -> str:
    from danaco_index.index import DanacoIndex
    idx = DanacoIndex(str(tmp_path), "II K 9999/26")
    idx.save("naglowek_sprawy", {"sygnatura": "II K 9999/26", "rezim": "karny"})
    idx.save("draft_pisma", {"profil_pisma": profil})
    return "II K 9999/26"


def test_uruchom_zarzuty_sciezka_szczesliwa(tmp_path):
    syg = _przygotuj_sprawe(tmp_path)
    wynik = uruchom_zarzuty(str(tmp_path), syg, zarzuty=[_zarzut()])
    assert wynik["ok"] is True and wynik["aktywny"] is True
    assert wynik["liczba_zarzutow"] == 1
    assert wynik["liczba_procesowych"] == 1


def test_uruchom_zarzuty_profil_niezaskarzeniowy_nieaktywny(tmp_path):
    syg = _przygotuj_sprawe(tmp_path, profil="pozew")
    wynik = uruchom_zarzuty(str(tmp_path), syg, zarzuty=[_zarzut()])
    assert wynik["ok"] is True and wynik["aktywny"] is False


def test_uruchom_zarzuty_bez_naglowka_blad(tmp_path):
    with pytest.raises(ZarzutyError, match="brak nagłówka"):
        uruchom_zarzuty(str(tmp_path), "II K 1/26", zarzuty=[_zarzut()])


def test_uruchom_zarzuty_wadliwe_bez_force_blad(tmp_path):
    syg = _przygotuj_sprawe(tmp_path)
    with pytest.raises(ZarzutyError, match="błędów walidacji"):
        uruchom_zarzuty(str(tmp_path), syg, zarzuty=[_zarzut(przepis="")])


def test_uruchom_zarzuty_force_przepuszcza_z_problemami(tmp_path):
    syg = _przygotuj_sprawe(tmp_path)
    wynik = uruchom_zarzuty(str(tmp_path), syg,
                            zarzuty=[_zarzut(przepis="")], force=True)
    assert wynik["ok"] is True and wynik["force_uzyty"] is True
    assert wynik["problemy"], "problemy muszą zostać zaraportowane mimo force"
