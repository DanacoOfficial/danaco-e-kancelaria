#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoKoszty — kalkulator opłat sądowych (UKSC, PPSA), grzywny (art. 33 KK)
i heurystyczna ocena szans zwolnienia od kosztów. Gate 1 DanacoAudit porównuje
z kalkulatorem opłatę deklarowaną w nagłówku sprawy.
"""

import math
import sys
from pathlib import Path
from typing import Optional

ENGINE_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ENGINE_ROOT))


class KosztyError(Exception):
    """Błąd kalkulacji kosztów."""


# CYWILNE — Ustawa o kosztach sądowych w sprawach cywilnych

# Art. 13 ust. 1 UKSC: opłata stała według wartości do 20 000 zł (górna granica przedziału, opłata).
OPLATY_STALE_DO_20000 = (
    (500, 30),
    (1_500, 100),
    (4_000, 200),
    (7_500, 400),
    (10_000, 500),
    (15_000, 750),
    (20_000, 1_000),
)
# Art. 13 ust. 2 UKSC: górna granica opłaty stosunkowej. Baza Danaco LEX (brzmienie od 01.09.2025)
# podaje dwa warianty ust. 2 (200 000 zł i 100 000 zł); do rozstrzygnięcia przez właściciela.
OPLATA_STOSUNKOWA_MAX = 200_000


def oplata_od_wartosci(wartosc_pln: float) -> tuple[int, str]:
    """Pełna opłata od pisma w sprawie o prawa majątkowe (art. 13 ust. 1 i 2, art. 21 UKSC)."""
    for granica, oplata in OPLATY_STALE_DO_20000:
        if wartosc_pln <= granica:
            return oplata, f'opłata stała {oplata} zł (art. 13 ust. 1 UKSC)'
    stosunkowa = math.ceil(round(wartosc_pln * 0.05, 2))
    if stosunkowa > OPLATA_STOSUNKOWA_MAX:
        return OPLATA_STOSUNKOWA_MAX, f'5% wartości ograniczone do {OPLATA_STOSUNKOWA_MAX:,} zł (art. 13 ust. 2 UKSC)'.replace(',', ' ')
    return stosunkowa, '5% wartości, zaokrąglone w górę do pełnego złotego (art. 13 ust. 2, art. 21 UKSC)'


def oblicz_oplate_cywilna(
    wartosc_pln: float,
    rodzaj: str = 'pozew',
) -> dict:
    """Opłata od pisma w sprawie o prawa majątkowe; rodzaj: pozew, apelacja, kasacja (art. 18 ust. 2),
    zazalenie (art. 19 ust. 3 pkt 2), sprzeciw, sprzeciw_zaoczny (art. 19 ust. 1 UKSC)."""
    if wartosc_pln < 0:
        raise KosztyError(f"Wartość przedmiotu sporu nie może być ujemna: {wartosc_pln}")

    if rodzaj == 'sprzeciw':
        return {
            'oplata_pln': 0,
            'podstawa': 'brak opłaty od sprzeciwu od nakazu zapłaty w postępowaniu upominawczym',
            'uwagi': 'UKSC nie przewiduje opłaty od sprzeciwu od nakazu zapłaty; zarzuty od nakazu '
                     'w postępowaniu nakazowym: trzy czwarte opłaty (art. 19 ust. 4 UKSC), '
                     'sprzeciw od wyroku zaocznego: połowa opłaty (art. 19 ust. 1 UKSC)',
            'regulacja': 'art. 19 UKSC',
        }

    pelna, opis = oplata_od_wartosci(wartosc_pln)

    if rodzaj in ('zazalenie', 'sprzeciw_zaoczny'):
        dzielnik, ulamek, regulacja = ((5, 'piąta część', 'art. 19 ust. 3 pkt 2 UKSC') if rodzaj == 'zazalenie'
                                       else (2, 'połowa', 'art. 19 ust. 1 UKSC'))
        oplata = math.ceil(pelna / dzielnik)
        return {
            'oplata_pln': oplata,
            'podstawa': f'{ulamek} opłaty od wartości przedmiotu zaskarżenia',
            'uwagi': f'{ulamek} z {pelna} zł ({opis}), zaokrąglone w górę (art. 21 UKSC)',
            'regulacja': regulacja,
        }

    nazwa = {
        'pozew': 'pozew',
        'apelacja': 'apelacja',
        'kasacja': 'skarga kasacyjna',
    }.get(rodzaj, rodzaj)

    return {
        'oplata_pln': pelna,
        'podstawa': f'{opis} ({nazwa})',
        'uwagi': f'wartość {wartosc_pln:,.2f} zł: {opis}'.replace(',', ' '),
        'regulacja': 'art. 13 UKSC (pozew) / art. 18 ust. 2 UKSC (apelacja, skarga kasacyjna)',
    }


# KARNE — Kodeks karny art. 33 § 1-3 (stawki dzienne grzywny)

# Limity stawki dziennej (art. 33 § 3 KK, stan na 2026)
KARNE_STAWKA_MIN = 10        # PLN — minimum ustawowe
KARNE_STAWKA_MAX = 2000      # PLN — maksimum ustawowe
KARNE_LICZBA_STAWEK_MIN = 10
KARNE_LICZBA_STAWEK_MAX = 540


def oblicz_oplate_karna(
    liczba_stawek: int,
    kwota_stawki_pln: float = 15.0,
) -> dict:
    """Grzywna w stawkach dziennych: 10–540 stawek po 10–2000 zł (art. 33 § 1 i 3 KK)."""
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


# ADMINISTRACYJNE — PPSA + rozporządzenie o wpisach stałych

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
    """Wpis stały w postępowaniu sądowoadministracyjnym; typ to klucz WPISY_PPSA."""
    if typ not in WPISY_PPSA:
        dostepne = ', '.join(sorted(WPISY_PPSA.keys()))
        raise KosztyError(f"Nieznany typ pisma '{typ}'. Dostępne: {dostepne}")
    
    return {
        'oplata_pln': WPISY_PPSA[typ],
        'typ_pisma': typ,
        'uwagi': 'Wpis stały (niezależny od wartości przedmiotu sporu)',
        'regulacja': 'rozporządzenie RM ws. wysokości wpisu w PPSA',
    }


# OCENA ZWOLNIENIA OD KOSZTÓW SĄDOWYCH

# Próg minimum socjalne na 2026 r. (heurystyka — IPiSS, stan na 2025)
MINIMUM_SOCJALNE_PLN_OSOBA = 1500


def ocen_zwolnienie(
    dochod_miesieczny_pln: float,
    osoby_na_utrzymaniu: int,
    koszty_sprawy_pln: float,
) -> dict:
    """Heurystyka szans zwolnienia od kosztów: dochód na osobę poniżej progu i koszty ponad 50% dochodu."""
    if osoby_na_utrzymaniu < 1:
        osoby_na_utrzymaniu = 1
    
    dochod_per_capita = dochod_miesieczny_pln / osoby_na_utrzymaniu
    procent_dochodu = (koszty_sprawy_pln / dochod_miesieczny_pln * 100
                        if dochod_miesieczny_pln > 0 else 999)
    
    przeslanki = []
    if dochod_per_capita < MINIMUM_SOCJALNE_PLN_OSOBA:
        przeslanki.append(
            f"dochód per capita {dochod_per_capita:.0f} PLN/m-c < minimum socjalne "
            f"({MINIMUM_SOCJALNE_PLN_OSOBA} PLN)"
        )
    if procent_dochodu > 50:
        przeslanki.append(
            f"koszty sprawy stanowią {procent_dochodu:.1f}% dochodu miesięcznego (>50%)"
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
        'procent_dochodu': round(procent_dochodu, 2),
        'podstawa_prawna': 'art. 102 ust. 1 KSC (cywilne) / art. 246 PPSA (admin.)',
        'wskazowka': 'Zob. linia orzecznicza ws. zwolnień od kosztów w bazie linie_orzecznicze/',
    }


# INTEGRACJA Z VAULT — główne API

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
    """Kalkulacja dla sprawy z vault (reżim z nagłówka, profil z draft_pisma); zapis `kalkulacja_kosztow`."""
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
