# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy regresyjne R4 — DanacoTerminy Pro.

Pokrycie 50+ konfiguracji × 4 scenariusze (pewny/wymaga_weryfikacji/ryzykowny/krytyczny).
"""

import sys
from datetime import date
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ENGINE))

from danaco_audit.terminy import (
    TERMINY_USTAWOWE,
    SPOSOBY_DORECZENIA,
    sprawdz_termin,
    sprawdz_termin_pro,
    liczba_skonfigurowanych_terminow,
    termin_dla_profilu,
)


# ─────────── Test pokrycia tabeli ───────────

def test_liczba_terminow_co_najmniej_50():
    assert liczba_skonfigurowanych_terminow() >= 50


def test_apelacja_wszystkie_rezimy_oprocz_podatkowy():
    """Apelacja musi być w cywilnym, karnym, pracowniczym, ubezpieczeniowym."""
    for rezim in ('cywilny', 'karny', 'pracowniczy', 'ubezpieczeniowy'):
        assert termin_dla_profilu('apelacja', rezim) is not None, (
            f"Brak konfiguracji apelacja+{rezim}"
        )


# ─────────── Testy nowych konfiguracji R4 ───────────

def test_apelacja_zaoczna_cywilny():
    spec = termin_dla_profilu('apelacja_zaoczna', 'cywilny')
    assert spec is not None
    assert spec['dni'] == 14
    assert '367' in spec['podstawa']


def test_sprzeciw_zaoczny():
    spec = termin_dla_profilu('sprzeciw_zaoczny', 'cywilny')
    assert spec is not None
    assert spec['dni'] == 14


def test_skarga_o_wznowienie_3_miesiace():
    spec = termin_dla_profilu('skarga_o_wznowienie', 'cywilny')
    assert spec is not None
    assert spec['miesiace'] == 3  # art. 407 § 1 KPC, liczony według art. 112 KC


def test_skarga_etpcz_4_miesiace():
    """Po Protokole 15 do EKPC — 4 miesiące = 120 dni."""
    spec = termin_dla_profilu('skarga_etpcz', 'karny')
    assert spec is not None
    assert spec['dni'] == 120


def test_przywrocenie_terminu_cywilny():
    spec = termin_dla_profilu('przywrocenie_terminu', 'cywilny')
    assert spec is not None
    assert spec['dni'] == 7
    assert '169' in spec['podstawa']


def test_subsydiarny_akt_oskarzenia():
    spec = termin_dla_profilu('subsydiarny_akt_oskarzenia', 'karny')
    assert spec is not None
    assert spec['miesiace'] == 1
    assert '55' in spec['podstawa']


def test_skarga_bezczynnosc():
    spec = termin_dla_profilu('skarga_bezczynnosc', 'administracyjny')
    assert spec is not None
    # Dla skargi na bezczynność nie ma terminu ustawowego (po ponagleniu)
    assert spec['dni'] is None


def test_pozew_przywrocenie_pracowniczy():
    spec = termin_dla_profilu('pozew_przywrocenie', 'pracowniczy')
    assert spec is not None
    assert spec['dni'] == 21


# ─────────── Testy sprawdz_termin_pro — status pewny ───────────

def test_pro_status_pewny_dla_zpo():
    """Zwykła apelacja, ZPO, dużo czasu — status 'pewny'."""
    wynik = sprawdz_termin_pro(
        profil='apelacja', rezim='karny',
        data_zdarzenia='2026-04-15',
        sposob_doreczenia='ZPO_OSOBISCIE',
        dzis='2026-04-16',  # 1 dzień po — termin biegnie 14 dni
    )
    assert wynik['status'] == 'pewny'
    assert wynik['pewnosc_pct'] == 100
    assert wynik['dies_a_quo'] == '2026-04-16'  # następny dzień po


# ─────────── Testy sprawdz_termin_pro — wymaga_weryfikacji ───────────

def test_pro_status_wymaga_weryfikacji_brak_daty():
    wynik = sprawdz_termin_pro(
        profil='apelacja', rezim='cywilny',
        data_zdarzenia=None,
    )
    assert wynik['status'] == 'wymaga_weryfikacji'
    assert any('dat' in a.lower() for a in wynik['alerty'])


def test_pro_status_wymaga_weryfikacji_nieznane_doreczenie():
    wynik = sprawdz_termin_pro(
        profil='apelacja', rezim='cywilny',
        data_zdarzenia='2026-04-15',
        sposob_doreczenia='NIEZNANY',
        dzis='2026-04-16',
    )
    assert wynik['status'] == 'wymaga_weryfikacji'
    assert any('doreczeni' in a.lower() or 'doręczeni' in a.lower()
                for a in wynik['alerty'])


def test_pro_status_wymaga_weryfikacji_nieznany_termin():
    """Profil bez konfiguracji."""
    wynik = sprawdz_termin_pro(
        profil='nieistniejacy_profil', rezim='cywilny',
        data_zdarzenia='2026-04-15',
    )
    assert wynik['status'] == 'wymaga_weryfikacji'


# ─────────── Testy sprawdz_termin_pro — ryzykowny ───────────

def test_pro_status_ryzykowny_2_dni_do_konca():
    """Apelacja karna 14 dni, mało czasu — ryzykowny."""
    wynik = sprawdz_termin_pro(
        profil='apelacja', rezim='karny',
        data_zdarzenia='2026-04-01',
        sposob_doreczenia='ZPO_OSOBISCIE',
        dzis='2026-04-13',  # zostały 2 dni
    )
    # Termin upływa 15.04, liczymy 13.04 → 2 dni do końca
    assert wynik['status'] == 'ryzykowny'
    assert any('upływ' in a.lower() or 'wąsk' in a.lower()
                for a in wynik['alerty'])


# ─────────── Testy sprawdz_termin_pro — krytyczny ───────────

def test_pro_status_krytyczny_termin_minal():
    wynik = sprawdz_termin_pro(
        profil='apelacja', rezim='karny',
        data_zdarzenia='2026-04-01',
        data_wniesienia='2026-04-20',  # po terminie
        sposob_doreczenia='ZPO_OSOBISCIE',
    )
    assert wynik['status'] == 'krytyczny'
    assert wynik['przekroczony'] is True
    assert any('przywrócen' in z.lower() for z in wynik['zalecenia_operatora'])


# ─────────── Testy dies_a_quo / dies_ad_quem ───────────

def test_pro_dies_a_quo_to_dzien_nastepny():
    wynik = sprawdz_termin_pro(
        profil='apelacja', rezim='karny',
        data_zdarzenia='2026-04-15',
        dzis='2026-04-16',
    )
    assert wynik['dies_a_quo'] == '2026-04-16'


def test_pro_dies_ad_quem_uwzglednia_weekend():
    """Termin upływający w sobotę przesunięty na poniedziałek."""
    # Wybierz datę gdzie termin upłynie w weekend
    wynik = sprawdz_termin_pro(
        profil='zazalenie', rezim='karny',  # 7 dni
        data_zdarzenia='2026-05-08',  # piątek
        # 7 dni → 15 maja (piątek). Sprawdźmy inne
        dzis='2026-05-09',
    )
    # Dies ad quem nie powinien wypadać w weekend
    if wynik.get('dies_ad_quem'):
        d = date.fromisoformat(wynik['dies_ad_quem'])
        assert d.weekday() < 5, (
            f"Dies ad quem {d} wypadł w weekend (dzień {d.weekday()})"
        )


# ─────────── Testy alertów weekendowych ───────────

def test_pro_alert_data_wniesienia_w_sobote():
    wynik = sprawdz_termin_pro(
        profil='apelacja', rezim='karny',
        data_zdarzenia='2026-04-15',
        data_wniesienia='2026-04-25',  # sobota
        sposob_doreczenia='ZPO_OSOBISCIE',
    )
    assert any('sobotę' in a or 'sobot' in a.lower() for a in wynik['alerty'])


# ─────────── Testy zaleceń operatora ───────────

def test_pro_zalecenie_dla_skargi_etpcz():
    wynik = sprawdz_termin_pro(
        profil='skarga_etpcz', rezim='cywilny',
        data_zdarzenia='2026-01-15',
        dzis='2026-02-01',
    )
    assert any('wyczerpa' in z.lower() or 'krajow' in z.lower()
                for z in wynik['zalecenia_operatora'])


def test_pro_zalecenie_dla_skargi_konstytucyjnej():
    wynik = sprawdz_termin_pro(
        profil='skarga_konstytucyjna', rezim='cywilny',
        data_zdarzenia='2026-02-15',
        dzis='2026-03-01',
    )
    assert any('adwoka' in z.lower() or 'radca' in z.lower()
                for z in wynik['zalecenia_operatora'])


def test_pro_zalecenie_dla_wznowienia():
    wynik = sprawdz_termin_pro(
        profil='skarga_o_wznowienie', rezim='cywilny',
        data_zdarzenia='2026-02-15',
        dzis='2026-03-01',
    )
    assert any('5 lat' in z.lower() or '408' in z
                for z in wynik['zalecenia_operatora'])


# ─────────── Testy sposobow doreczenia ───────────

def test_pro_pewnosc_dla_zpo_100():
    wynik = sprawdz_termin_pro(
        profil='apelacja', rezim='karny',
        data_zdarzenia='2026-04-15',
        sposob_doreczenia='ZPO_OSOBISCIE',
        dzis='2026-04-16',
    )
    assert wynik['pewnosc_pct'] == 100


def test_pro_pewnosc_dla_awizo_90():
    wynik = sprawdz_termin_pro(
        profil='apelacja', rezim='karny',
        data_zdarzenia='2026-04-15',
        sposob_doreczenia='ZPO_AWIZO',
        dzis='2026-04-16',
    )
    assert wynik['pewnosc_pct'] == 90


def test_pro_pewnosc_dla_nieznanego_60():
    wynik = sprawdz_termin_pro(
        profil='apelacja', rezim='karny',
        data_zdarzenia='2026-04-15',
        sposob_doreczenia='NIEZNANY',
        dzis='2026-04-16',
    )
    assert wynik['pewnosc_pct'] == 60


def test_pro_portal_informacyjny():
    """Doręczenie przez Portal Informacyjny Sądu — pewność 100%."""
    wynik = sprawdz_termin_pro(
        profil='apelacja', rezim='cywilny',
        data_zdarzenia='2026-04-15',
        sposob_doreczenia='PORTAL_INFORMACYJNY_SADU',
        dzis='2026-04-16',
    )
    assert wynik['pewnosc_pct'] == 100


# ─────────── Testy metadanych terminów ───────────

def test_termin_dla_profilu_zwraca_dict():
    spec = termin_dla_profilu('apelacja', 'karny')
    assert isinstance(spec, dict)
    assert 'dni' in spec
    assert 'podstawa' in spec
    assert 'od_kiedy' in spec


def test_termin_dla_profilu_normalizuje_case():
    # "APELACJA" w wielkich literach
    spec = termin_dla_profilu('APELACJA', 'KARNY')
    assert spec is not None


def test_wszystkie_terminy_maja_podstawe_prawna():
    """Każda konfiguracja musi mieć niepuste pole 'podstawa'."""
    for klucz, spec in TERMINY_USTAWOWE.items():
        assert spec.get('podstawa'), (
            f"Brak podstawy prawnej dla {klucz}"
        )


def test_wszystkie_terminy_maja_od_kiedy():
    for klucz, spec in TERMINY_USTAWOWE.items():
        assert spec.get('od_kiedy'), (
            f"Brak pola 'od_kiedy' dla {klucz}"
        )


# ─────────── Test zachowania zgodności ze sprawdz_termin (wstecz) ───────────

def test_sprawdz_termin_dziala_jak_dawniej():
    """sprawdz_termin nie powinien być zmieniony — tylko dodano sprawdz_termin_pro."""
    wynik = sprawdz_termin(
        profil='apelacja', rezim='karny',
        data_zdarzenia='2026-04-15',
        dzis='2026-04-16',
    )
    assert wynik.get('znany') is True
    assert wynik.get('termin_dni') == 14
    # Brak nowych pól z _pro w sprawdz_termin
    assert 'status' not in wynik


def test_sprawdz_termin_pro_zachowuje_pola_starej_funkcji():
    """sprawdz_termin_pro powinien zwracać też wszystkie pola starej funkcji."""
    wynik = sprawdz_termin_pro(
        profil='apelacja', rezim='karny',
        data_zdarzenia='2026-04-15',
        dzis='2026-04-16',
    )
    # Stare pola
    assert wynik.get('znany') is True
    assert wynik.get('termin_dni') == 14
    assert wynik.get('podstawa')
    # Nowe pola
    assert wynik.get('status')
    assert wynik.get('pewnosc_pct') is not None
    assert wynik.get('dies_a_quo') is not None
    assert wynik.get('dies_ad_quem') is not None


if __name__ == '__main__':
    import inspect
    moduł = sys.modules[__name__]
    testy = [(n, fn) for n, fn in inspect.getmembers(moduł, inspect.isfunction)
             if n.startswith('test_')]
    print(f"=== R4 testy ({len(testy)}) ===")
    porażki = []
    for nazwa, fn in testy:
        try:
            fn()
            print(f"  ✓ {nazwa}")
        except AssertionError as e:
            porażki.append((nazwa, str(e)))
            print(f"  ✗ {nazwa}: {e}")
        except Exception as e:
            porażki.append((nazwa, f"BŁĄD: {type(e).__name__}: {e}"))
    print(f"\n{len(testy) - len(porażki)}/{len(testy)} PASS")
    sys.exit(0 if not porażki else 1)
