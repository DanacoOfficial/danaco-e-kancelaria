#!/usr/bin/env python3
"""
DanacoKoszty — kalkulator opłat sądowych i ocena zwolnienia od kosztów.

Realizuje obietnicę z SKILL.md ekosystemu: "kalkulacja kosztów postępowania".

Funkcje główne:
    oblicz_oplate_cywilna(wartosc_pln, rodzaj='pozew')
        # 5% wartości przedmiotu sporu (min 30, max 200 000 zł)
        # Apelacja/zażalenie cywilne też = 5% wartości zaskarżenia
    
    oblicz_oplate_karna(stawki_dzienne, kwota_stawki)
        # Grzywna = stawki × kwota
    
    oblicz_oplate_administracyjna(typ='skarga_wsa')
        # Wpisy stałe: skarga 200 zł, kasacja 100 zł, zażalenie 100 zł
    
    oblicz_dla_sprawy(vault) — główne API integracji z silnikiem
        # Wczytuje stan_sprawy.json, wybiera kalkulator wg reżimu i profilu pisma
    
    ocen_zwolnienie(dochod_miesieczny, na_utrzymaniu, koszty_sprawy)
        # Heurystyka: dochód < 2x minimum socjalne lub utrzymanie > 50% dochodu

Podstawa prawna:
    - Ustawa o kosztach sądowych w sprawach cywilnych (Dz.U. z 2024 r. poz. 959 t.j.)
    - Ustawa Kodeks karny (art. 33 § 1-3 - stawki dzienne)
    - Ustawa o postępowaniu przed sądami administracyjnymi (PPSA, Rozdział 4)
    - Rozporządzenie Rady Ministrów w sprawie wpisów stałych w PPSA

UWAGA: Tabele wpisów wg stanu na 2026 r. — operator zobowiązany do weryfikacji
aktualności (zob. § 4 LICENCJA.md - należyta staranność).
"""

import sys
from pathlib import Path
from typing import Optional

SILNIK_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(SILNIK_ROOT))

# Stawki ułamkowe i widełki kwotowe opłat — jedno źródło prawdy (Faza 2):
# definicje wraz z podstawą prawną w danaco_wspolne/progi.py.
from danaco_wspolne.progi import (  # noqa: E402
    OPLATA_STOSUNKOWA_ULAMEK,
    OPLATA_ZAZALENIE_ULAMEK,
    OPLATA_STOSUNKOWA_MIN_PLN,
    OPLATA_STOSUNKOWA_MAX_PLN,
    OPLATA_ZAZALENIE_MAX_PLN,
    ZWOLNIENIE_PROG_PROCENT_DOCHODU,
    MINIMUM_SOCJALNE_PLN_OSOBA,
)


class KosztyError(Exception):
    """Błąd kalkulacji kosztów."""


# ═══════════════════════════════════════════════════════════════════════
# CYWILNE — Ustawa o kosztach sądowych w sprawach cywilnych
# ═══════════════════════════════════════════════════════════════════════

# Wpisy stałe wg stanu na 2026 r. (kwoty w PLN)
WPISY_STALE_CYWILNE = {
    'rozwod': 600,
    'separacja': 600,
    'alimenty_powod': 0,             # Powód zwolniony ustawowo (art. 96 ust. 1 pkt 2 KSC)
    'alimenty_pozwany_zaskarzenie': 'stosunkowy_5pct',
    'eksmisja': 200,
    'naruszenie_posiadania': 200,
    'rozwiazanie_spolki': 2000,
    'wpis_w_ksiedze_wieczystej': 200,
    'pozew_o_ochrone_dobr_osobistych': 600,
    'sprzeciw_od_nakazu_zaplaty': 0,  # Zwolniony ustawowo
}


def oblicz_oplate_cywilna(
    wartosc_pln: float,
    rodzaj: str = 'pozew',
    oplata_stala_podstawowa: Optional[float] = None,
) -> dict:
    """
    Kalkulator opłaty stosunkowej w sprawach cywilnych.
    
    Reguła ogólna (art. 13 KSC): 5% wartości przedmiotu sporu, min 30 zł, max 200 000 zł.
    Apelacja i kasacja: też 5% wartości zaskarżenia (art. 18 KSC).
    Zażalenie: 1/5 wpisu od pozwu (art. 19 KSC).
    
    Args:
        wartosc_pln: Wartość przedmiotu sporu (PLN)
        rodzaj: 'pozew' | 'apelacja' | 'kasacja' | 'zazalenie' | 'sprzeciw'
    
    Returns:
        {oplata_pln, podstawa, uwagi, regulacja}
    """
    if wartosc_pln < 0:
        raise KosztyError(f"Wartość przedmiotu sporu nie może być ujemna: {wartosc_pln}")
    
    if rodzaj == 'sprzeciw':
        # Sprzeciw od nakazu zapłaty - zwolniony ustawowo
        return {
            'oplata_pln': 0,
            'podstawa': 'zwolniony ustawowo',
            'uwagi': 'Sprzeciw od nakazu zapłaty wniesiony w terminie nie podlega opłacie',
            'regulacja': 'art. 19 ust. 4 KSC',
        }
    
    if rodzaj == 'zazalenie':
        # art. 19 ust. 3 KSC: opłata od zażalenia = 1/5 opłaty od ZASKARŻONEGO pisma.
        if oplata_stala_podstawowa is not None:
            # Zaskarżone pismo miało opłatę STAŁĄ → 1/5 tej opłaty (nie 1% WPS).
            oplata = max(OPLATA_STOSUNKOWA_MIN_PLN,
                         round(float(oplata_stala_podstawowa) / 5, 2))
            return {
                'oplata_pln': oplata,
                'podstawa': '1/5 opłaty stałej od zaskarżonego pisma',
                'uwagi': (f'1/5 × {float(oplata_stala_podstawowa):,.2f} zł = '
                          f'{oplata:,.2f} zł (min 30 zł)').replace(',', ' '),
                'regulacja': 'art. 19 ust. 3 KSC',
            }
        # Zaskarżone pismo miało opłatę STOSUNKOWĄ → 1/5 × 5% = 1% WPS.
        oplata = max(OPLATA_STOSUNKOWA_MIN_PLN,
                     min(OPLATA_ZAZALENIE_MAX_PLN,
                         round(wartosc_pln * OPLATA_ZAZALENIE_ULAMEK, 2)))
        return {
            'oplata_pln': oplata,
            'podstawa': '1% wartości (1/5 wpisu stosunkowego od pozwu)',
            'uwagi': ('Zażalenie od pisma o opłacie STOSUNKOWEJ: min 30 zł, max 40 000 zł. '
                      'Jeśli zaskarżone pismo miało opłatę STAŁĄ — podaj '
                      'oplata_stala_podstawowa (należne 1/5 tej opłaty, nie 1% WPS).'),
            'regulacja': 'art. 19 ust. 3 KSC',
        }
    
    # Pozew, apelacja, kasacja - opłata stosunkowa 5%
    nazwa = {
        'pozew': 'pozew',
        'apelacja': 'apelacja',
        'kasacja': 'skarga kasacyjna',
    }.get(rodzaj, rodzaj)
    
    oplata_brutto = round(wartosc_pln * OPLATA_STOSUNKOWA_ULAMEK, 2)
    oplata = max(OPLATA_STOSUNKOWA_MIN_PLN, min(OPLATA_STOSUNKOWA_MAX_PLN, oplata_brutto))

    uwagi = f'5% × {wartosc_pln:,.2f} zł = {oplata_brutto:,.2f} zł'.replace(',', ' ')
    if oplata_brutto < OPLATA_STOSUNKOWA_MIN_PLN:
        uwagi += ' → zaokrąglone do minimum 30 zł'
    if oplata_brutto > OPLATA_STOSUNKOWA_MAX_PLN:
        uwagi += ' → ograniczone do maksimum 200 000 zł'
    
    return {
        'oplata_pln': oplata,
        'podstawa': f'5% wartości przedmiotu sporu ({nazwa})',
        'uwagi': uwagi,
        'regulacja': 'art. 13 KSC (pozew) / art. 18 KSC (apelacja/kasacja)',
    }


# ═══════════════════════════════════════════════════════════════════════
# KARNE — Kodeks karny art. 33 § 1-3 (stawki dzienne grzywny)
# ═══════════════════════════════════════════════════════════════════════

# Limity stawki dziennej (art. 33 § 3 KK, stan na 2026)
KARNE_STAWKA_MIN = 10        # PLN — minimum ustawowe
KARNE_STAWKA_MAX = 2000      # PLN — maksimum ustawowe
KARNE_LICZBA_STAWEK_MIN = 10
KARNE_LICZBA_STAWEK_MAX = 540


def oblicz_oplate_karna(
    liczba_stawek: int,
    kwota_stawki_pln: float = 15.0,
) -> dict:
    """
    Kalkulator grzywny w sprawach karnych — system stawek dziennych.
    
    Args:
        liczba_stawek: Liczba stawek dziennych (10-540)
        kwota_stawki_pln: Wysokość jednej stawki dziennej (10-2000 PLN)
    
    Returns:
        {grzywna_pln, liczba_stawek, kwota_stawki, uwagi, regulacja}
    """
    if not (KARNE_LICZBA_STAWEK_MIN <= liczba_stawek <= KARNE_LICZBA_STAWEK_MAX):
        raise KosztyError(
            f"Liczba stawek poza zakresem ustawowym: {liczba_stawek} "
            f"(zakres: {KARNE_LICZBA_STAWEK_MIN}-{KARNE_LICZBA_STAWEK_MAX})"
        )
    if not (KARNE_STAWKA_MIN <= kwota_stawki_pln <= KARNE_STAWKA_MAX):
        raise KosztyError(
            f"Kwota stawki poza zakresem ustawowym: {kwota_stawki_pln} PLN "
            f"(zakres: {KARNE_STAWKA_MIN}-{KARNE_STAWKA_MAX} PLN)"
        )
    
    grzywna = round(liczba_stawek * kwota_stawki_pln, 2)
    
    return {
        'grzywna_pln': grzywna,
        'liczba_stawek': liczba_stawek,
        'kwota_stawki_pln': kwota_stawki_pln,
        'uwagi': f'{liczba_stawek} stawek × {kwota_stawki_pln:.2f} PLN = {grzywna:,.2f} PLN'.replace(',', ' '),
        'regulacja': 'art. 33 § 1-3 KK',
    }


# ═══════════════════════════════════════════════════════════════════════
# ADMINISTRACYJNE — PPSA + rozporządzenie o wpisach stałych
# ═══════════════════════════════════════════════════════════════════════

# Wpisy stałe w PPSA (rozporządzenie RM, stan na 2026)
WPISY_PPSA = {
    'skarga_wsa_decyzja': 200,
    'skarga_wsa_postanowienie': 100,
    'skarga_kasacyjna_nsa': 100,
    'zazalenie_administracyjne': 100,
    'sprzeciw_decyzja_referendarza': 100,
    'wniosek_o_wykladnie': 100,
    'skarga_na_bezczynnosc': 100,
}


def oblicz_oplate_administracyjna(typ: str = 'skarga_wsa_decyzja') -> dict:
    """
    Kalkulator wpisów stałych w postępowaniu sądowoadministracyjnym.
    
    Args:
        typ: Klucz z WPISY_PPSA
    
    Returns:
        {oplata_pln, typ_pisma, regulacja}
    """
    if typ not in WPISY_PPSA:
        dostepne = ', '.join(sorted(WPISY_PPSA.keys()))
        raise KosztyError(f"Nieznany typ pisma '{typ}'. Dostępne: {dostepne}")
    
    return {
        'oplata_pln': WPISY_PPSA[typ],
        'typ_pisma': typ,
        'uwagi': 'Wpis stały (niezależny od wartości przedmiotu sporu)',
        'regulacja': 'rozporządzenie RM ws. wysokości wpisu w PPSA',
    }


# ═══════════════════════════════════════════════════════════════════════
# OCENA ZWOLNIENIA OD KOSZTÓW SĄDOWYCH
# ═══════════════════════════════════════════════════════════════════════

def ocen_zwolnienie(
    dochod_miesieczny_pln: float,
    osoby_na_utrzymaniu: int,
    koszty_sprawy_pln: float,
) -> dict:
    """
    Heurystyka oceny szans na zwolnienie od kosztów sądowych
    (art. 102 ust. 1 KSC — sprawy cywilne).
    
    Wskaźniki:
        1. Dochód per capita < minimum socjalne (1500 PLN/osoba/m-c)
        2. Koszty sprawy > 50% dochodu miesięcznego
    
    Args:
        dochod_miesieczny_pln: Łączny dochód gospodarstwa domowego
        osoby_na_utrzymaniu: Wszystkie osoby (włącznie z wnioskodawcą)
        koszty_sprawy_pln: Suma opłat sądowych (z poprzednich kalkulatorów)
    
    Returns:
        {rekomendacja, uzasadnienie, podstawa_prawna}
    """
    if osoby_na_utrzymaniu < 1:
        osoby_na_utrzymaniu = 1
    
    dochod_per_capita = dochod_miesieczny_pln / osoby_na_utrzymaniu
    # Brak dochodu obsługiwany JAWNIE (nie sztuczną wartością 999) — to najsilniejsza
    # przesłanka zwolnienia, a nie wyliczony procent.
    brak_dochodu = dochod_miesieczny_pln <= 0
    procent_dochodu = (None if brak_dochodu
                       else koszty_sprawy_pln / dochod_miesieczny_pln * 100)

    przeslanki = []
    if dochod_per_capita < MINIMUM_SOCJALNE_PLN_OSOBA:
        przeslanki.append(
            f"dochód per capita {dochod_per_capita:.0f} PLN/m-c < minimum socjalne "
            f"({MINIMUM_SOCJALNE_PLN_OSOBA} PLN)"
        )
    if brak_dochodu:
        przeslanki.append("brak dochodu miesięcznego — koszty sprawy nie do pokrycia")
    elif procent_dochodu > ZWOLNIENIE_PROG_PROCENT_DOCHODU:
        przeslanki.append(
            f"koszty sprawy stanowią {procent_dochodu:.1f}% dochodu miesięcznego "
            f"(>{ZWOLNIENIE_PROG_PROCENT_DOCHODU}%)"
        )
    
    if len(przeslanki) >= 2:
        rekomendacja = 'WNIOSKOWAĆ'
        szanse = 'WYSOKIE'
    elif len(przeslanki) == 1:
        rekomendacja = 'ROZWAŻYĆ'
        szanse = 'ŚREDNIE'
    else:
        rekomendacja = 'NIE WNIOSKOWAĆ'
        szanse = 'NISKIE'
    
    uzasadnienie = (f"Szanse zwolnienia: {szanse}. "
                     f"Spełnione przesłanki: {'; '.join(przeslanki) if przeslanki else 'brak'}.")
    
    return {
        'rekomendacja': rekomendacja,
        'szanse': szanse,
        'przeslanki_spelnione': len(przeslanki),
        'uzasadnienie': uzasadnienie,
        'dochod_per_capita_pln': round(dochod_per_capita, 2),
        'procent_dochodu': (round(procent_dochodu, 2) if procent_dochodu is not None else None),
        'podstawa_prawna': 'art. 102 ust. 1 KSC (cywilne) / art. 246 PPSA (admin.)',
        'wskazowka': 'Zob. linia orzecznicza ws. zwolnień od kosztów w bazie linie_orzecznicze/',
    }


# ═══════════════════════════════════════════════════════════════════════
# INTEGRACJA Z VAULT — główne API
# ═══════════════════════════════════════════════════════════════════════

# Mapowanie profilu DanacoDraft → typ kalkulacji
PROFIL_NA_KALKULATOR = {
    'pozew': ('cywilna', 'pozew'),
    'apelacja': ('cywilna_lub_karna', 'apelacja'),
    'zazalenie': ('cywilna_lub_karna', 'zazalenie'),
    'skarga_kasacyjna': ('cywilna_lub_karna', 'kasacja'),
    'sprzeciw': ('cywilna', 'sprzeciw'),
    'skarga_wsa': ('administracyjna', 'skarga_wsa_decyzja'),
    'odwolanie': ('administracyjna', 'sprzeciw_decyzja_referendarza'),
    'odpowiedz_na_pozew': ('cywilna', None),  # bez opłaty
    'wniosek': ('cywilna', None),  # zazwyczaj bez opłaty
    'subsydiarny_akt_oskarzenia': ('karna', None),
    'oswiadczenie': (None, None),
}


def oblicz_dla_sprawy(
    root: str,
    sygnatura: str,
    wartosc_zaskarzenia_pln: Optional[float] = None,
    liczba_stawek: Optional[int] = None,
    kwota_stawki_pln: Optional[float] = None,
) -> dict:
    """
    Główne API integracji DanacoKoszty z silnikiem Danaco LexAI Pro.
    
    Wczytuje vault sprawy, wybiera kalkulator na podstawie reżimu (z naglowek_sprawy)
    i profilu pisma (z draft_pisma), zwraca pełną kalkulację.
    
    Args:
        root: Katalog danych
        sygnatura: Sygnatura sprawy
        wartosc_zaskarzenia_pln: Wartość przedmiotu sporu (cywilne)
        liczba_stawek: Liczba stawek dziennych (karne, gdy wnioskujemy o grzywnę)
        kwota_stawki_pln: Wysokość stawki dziennej (karne)
    
    Returns:
        {ok, sygnatura, rezim, profil_pisma, oplata, zapisano_w_vault}
    """
    from danaco_index.index import DanacoIndex
    
    idx = DanacoIndex(root, sygnatura)
    naglowek = idx.load('naglowek_sprawy') or {}
    draft = idx.load('draft_pisma') or {}
    
    rezim = naglowek.get('rezim', 'cywilny')
    profil = draft.get('profil_pisma', 'pozew')
    
    if profil not in PROFIL_NA_KALKULATOR:
        raise KosztyError(f"Nieznany profil pisma: '{profil}'")
    
    typ_kalk, rodzaj_oplaty = PROFIL_NA_KALKULATOR[profil]
    
    if typ_kalk is None or rodzaj_oplaty is None:
        wynik = {
            'oplata_pln': 0,
            'podstawa': 'pismo bez opłaty',
            'uwagi': f"Profil '{profil}' typowo nie podlega opłacie",
            'regulacja': '—',
        }
    elif typ_kalk == 'cywilna' or (typ_kalk == 'cywilna_lub_karna' and rezim != 'karny'):
        if wartosc_zaskarzenia_pln is None:
            raise KosztyError(
                f"Profil '{profil}' wymaga 'wartosc_zaskarzenia_pln' "
                f"do obliczenia opłaty stosunkowej"
            )
        wynik = oblicz_oplate_cywilna(wartosc_zaskarzenia_pln, rodzaj=rodzaj_oplaty)
    elif typ_kalk == 'administracyjna':
        wynik = oblicz_oplate_administracyjna(typ=rodzaj_oplaty)
    elif typ_kalk == 'karna':
        if liczba_stawek is None or kwota_stawki_pln is None:
            wynik = {
                'oplata_pln': 0,
                'podstawa': 'sprawa karna — opłata zależy od orzeczenia sądu',
                'uwagi': 'Grzywna obliczana po skazaniu (art. 33 KK)',
                'regulacja': 'art. 33 § 1-3 KK',
            }
        else:
            wynik = oblicz_oplate_karna(liczba_stawek, kwota_stawki_pln)
    else:
        # 'cywilna_lub_karna' przy karnym - apelacja karna nie ma opłaty stosunkowej
        wynik = {
            'oplata_pln': 0,
            'podstawa': 'apelacja/zażalenie/kasacja w sprawie karnej',
            'uwagi': 'Sprawy karne nie podlegają opłacie stosunkowej (zwolnienie ustawowe)',
            'regulacja': 'KPK — postępowanie karne',
        }
    
    # Zapisz do vault
    kalkulacja = {
        'rezim': rezim,
        'profil_pisma': profil,
        'wynik': wynik,
        'parametry_wejscia': {
            'wartosc_zaskarzenia_pln': wartosc_zaskarzenia_pln,
            'liczba_stawek': liczba_stawek,
            'kwota_stawki_pln': kwota_stawki_pln,
        },
    }
    idx.save('kalkulacja_kosztow', kalkulacja)
    
    return {
        'ok': True,
        'sygnatura': sygnatura,
        'rezim': rezim,
        'profil_pisma': profil,
        'oplata_pln': wynik.get('oplata_pln', wynik.get('grzywna_pln', 0)),
        'wynik_szczegolowy': wynik,
        'zapisano_w_vault': 'kalkulacja_kosztow',
    }


def cli():
    import argparse
    import json
    ap = argparse.ArgumentParser(description='DanacoKoszty — kalkulator opłat sądowych')
    sub = ap.add_subparsers(dest='cmd', required=True)
    
    p1 = sub.add_parser('cywilna', help='Opłata stosunkowa w sprawach cywilnych')
    p1.add_argument('--wartosc', type=float, required=True, help='Wartość przedmiotu sporu (PLN)')
    p1.add_argument('--rodzaj', default='pozew',
                    choices=['pozew', 'apelacja', 'kasacja', 'zazalenie', 'sprzeciw'])
    
    p2 = sub.add_parser('karna', help='Grzywna — stawki dzienne')
    p2.add_argument('--liczba-stawek', type=int, required=True)
    p2.add_argument('--kwota-stawki', type=float, default=15.0)
    
    p3 = sub.add_parser('admin', help='Wpis stały w PPSA')
    p3.add_argument('--typ', default='skarga_wsa_decyzja',
                    choices=list(WPISY_PPSA.keys()))
    
    p4 = sub.add_parser('zwolnienie', help='Ocena szans na zwolnienie od kosztów')
    p4.add_argument('--dochod', type=float, required=True, help='Dochód miesięczny PLN')
    p4.add_argument('--osoby', type=int, required=True, help='Osoby na utrzymaniu')
    p4.add_argument('--koszty', type=float, required=True, help='Łączne koszty sprawy PLN')
    
    p5 = sub.add_parser('sprawa', help='Kalkulacja dla zapisanej sprawy w vault')
    p5.add_argument('--root', required=True)
    p5.add_argument('--sygnatura', required=True)
    p5.add_argument('--wartosc', type=float, default=None)
    p5.add_argument('--liczba-stawek', type=int, default=None)
    p5.add_argument('--kwota-stawki', type=float, default=None)
    
    args = ap.parse_args()
    
    try:
        if args.cmd == 'cywilna':
            wynik = oblicz_oplate_cywilna(args.wartosc, args.rodzaj)
        elif args.cmd == 'karna':
            wynik = oblicz_oplate_karna(args.liczba_stawek, args.kwota_stawki)
        elif args.cmd == 'admin':
            wynik = oblicz_oplate_administracyjna(args.typ)
        elif args.cmd == 'zwolnienie':
            wynik = ocen_zwolnienie(args.dochod, args.osoby, args.koszty)
        elif args.cmd == 'sprawa':
            wynik = oblicz_dla_sprawy(args.root, args.sygnatura,
                                       args.wartosc, args.liczba_stawek, args.kwota_stawki)
        print(json.dumps(wynik, ensure_ascii=False, indent=2))
        sys.exit(0)
    except KosztyError as e:
        print(f"\n✗ {e}", file=sys.stderr)
        sys.exit(2)


if __name__ == '__main__':
    cli()
