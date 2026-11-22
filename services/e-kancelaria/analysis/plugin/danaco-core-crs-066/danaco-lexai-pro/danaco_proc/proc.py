#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoProc — walidator procedury procesowej (S4-B / Danaco LexAI Pro 8.3.5).

Moduł odpowiedzialny za WARSTWĘ 1 diagnostyki sprawy (z instrukcji DanacoRatio):
- Dopuszczalność środka procesowego
- Właściwość rzeczowa sądu (SR/SO/SA, WSA/NSA)
- Właściwość miejscowa sądu (ogólna, przemienna, wyłączna)
- Legitymacja czynna/bierna
- Forma pisma (ePUAP, e-Doręczenia, papier)

Aktywuje się PO DanacoBrief, jako warstwa preflight przed Compas/Ratio. Może
zablokować sprawę zanim model zacznie analizę merytoryczną — bezsensowne jest
analizowanie zarzutów, gdy pismo idzie do złego sądu.

API:
    from danaco_proc.proc import (
        ustal_wlasciwosc_rzeczowa,
        ustal_wlasciwosc_miejscowa,
        waliduj_dopuszczalnosc_srodka,
        wczytaj_mape_forum,
    )

Mapy forum w plikach JSON:
- mapa_forum_sa.json  — 11 sądów apelacyjnych + ich kognicja
- mapa_forum_so_wsa.json — 46 SO + 16 WSA + NSA
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Optional

PROC_ROOT = Path(__file__).parent
ENGINE_ROOT = PROC_ROOT.parent
sys.path.insert(0, str(ENGINE_ROOT))


class ProcError(RuntimeError):
    """Błąd walidacji procedury (właściwość, dopuszczalność, legitymacja)."""
    pass


# ─── Wczytywanie map forum ───────────────────────────────────────────────────

def wczytaj_mape_forum() -> dict:
    """
    Wczytuje pełną mapę struktury sądowej Polski.

    Returns:
        dict z kluczami: sady_apelacyjne, sady_okregowe, wsa, nsa, ns_pin
    """
    mapa = {}
    sa_path = PROC_ROOT / 'mapa_forum_sa.json'
    so_path = PROC_ROOT / 'mapa_forum_so_wsa.json'

    if sa_path.exists():
        sa_dane = json.loads(sa_path.read_text(encoding='utf-8'))
        mapa['sady_apelacyjne'] = sa_dane.get('sady_apelacyjne', {})
        mapa['ns_pin'] = sa_dane.get('ns_pin', {})

    if so_path.exists():
        so_dane = json.loads(so_path.read_text(encoding='utf-8'))
        mapa['sady_okregowe'] = so_dane.get('sady_okregowe', {})
        mapa['wsa'] = so_dane.get('wsa', {})
        mapa['nsa'] = so_dane.get('nsa', {})

    return mapa


# ─── Właściwość rzeczowa ─────────────────────────────────────────────────────

# Wartość przedmiotu sporu: SR ↔ SO (KPC art. 17)
# Stan na 2026: SR do 100 000 zł, SO powyżej. (W sprawach gospodarczych — analogicznie.)
PROG_SR_SO_KPC = 100_000  # zł


def ustal_wlasciwosc_rzeczowa(
    rezim: str,
    profil: str,
    wartosc_przedmiotu: Optional[float] = None,
    typ_czynu: Optional[str] = None,
    typ_sprawy: Optional[str] = None,
) -> dict:
    """
    Ustala szczebel sądu właściwego rzeczowo.

    Args:
        rezim: 'cywilny' | 'karny' | 'administracyjny' | 'pracowniczy' | ...
        profil: profil pisma (pozew, apelacja, skarga_wsa, ...)
        wartosc_przedmiotu: w PLN — istotne dla cywilnego (KPC art. 17)
        typ_czynu: dla spraw karnych — kwalifikacja prawnokarna
                   (decyduje o właściwości SR vs SO — KPK art. 25)
        typ_sprawy: opisowo dla spraw szczególnych (rozwód, ubezwłasnowolnienie, ...)

    Returns:
        dict: {
            'szczebel': 'SR' | 'SO' | 'SA' | 'SN' | 'WSA' | 'NSA',
            'podstawa_prawna': 'art. X KPC',
            'uzasadnienie': str,
            'pewnosc': 'WYSOKA' | 'ŚREDNIA' | 'NISKA' (np. brak danych),
        }
    """
    rezim = (rezim or '').lower().strip()
    profil = (profil or '').lower().strip()

    # Reżim ADMINISTRACYJNY
    if rezim == 'administracyjny':
        if profil in ('skarga_wsa', 'skarga'):
            return {
                'szczebel': 'WSA',
                'podstawa_prawna': 'art. 13 § 2 PPSA',
                'uzasadnienie': 'Skarga na decyzję organu kieruje się do WSA właściwego dla siedziby organu.',
                'pewnosc': 'WYSOKA',
            }
        if profil in ('skarga_kasacyjna',):
            return {
                'szczebel': 'NSA',
                'podstawa_prawna': 'art. 173 PPSA',
                'uzasadnienie': 'Skarga kasacyjna od orzeczenia WSA — NSA.',
                'pewnosc': 'WYSOKA',
            }
        if profil == 'odwolanie':
            return {
                'szczebel': 'ORGAN_II_INSTANCJI',
                'podstawa_prawna': 'art. 127 KPA',
                'uzasadnienie': 'Odwołanie składa się do organu II instancji za pośrednictwem organu I instancji.',
                'pewnosc': 'WYSOKA',
            }

    # Reżim KARNY
    if rezim == 'karny':
        if profil in ('apelacja',):
            # Apelacja od wyroku SR → SO; od wyroku SO → SA
            return {
                'szczebel': 'SO_lub_SA',
                'podstawa_prawna': 'art. 437 § 1 KPK',
                'uzasadnienie': ('Apelacja w sprawie karnej: od wyroku SR → SO; '
                                  'od wyroku SO → SA. Wymagane wskazanie sądu pierwszej instancji.'),
                'pewnosc': 'ŚREDNIA',
            }
        if profil in ('skarga_kasacyjna',):
            return {
                'szczebel': 'SN',
                'podstawa_prawna': 'art. 519 KPK',
                'uzasadnienie': 'Kasacja w sprawie karnej — Sąd Najwyższy.',
                'pewnosc': 'WYSOKA',
            }
        # Pierwsza instancja karna — KPK art. 24-25
        # SO orzeka m.in.: zbrodnie KK, niektóre występki (umyślne ze skutkiem śmierci, art. 148, 156, 197 § 3-4 itd.)
        if typ_czynu and any(art in typ_czynu for art in ['art. 148', 'art. 156', 'art. 197 § 3', 'art. 197 § 4']):
            return {
                'szczebel': 'SO',
                'podstawa_prawna': 'art. 25 § 1 pkt 2 KPK',
                'uzasadnienie': f'Sąd okręgowy rzeczowo właściwy dla czynu: {typ_czynu}',
                'pewnosc': 'WYSOKA',
            }
        # Domyślnie sprawy karne 1. instancji → SR
        return {
            'szczebel': 'SR',
            'podstawa_prawna': 'art. 24 § 1 KPK',
            'uzasadnienie': 'Sąd rejonowy orzeka w pierwszej instancji w sprawach o przestępstwa, '
                             'z wyjątkiem zastrzeżonych ustawą do właściwości innego sądu.',
            'pewnosc': 'ŚREDNIA' if not typ_czynu else 'WYSOKA',
        }

    # Reżim CYWILNY
    if rezim in ('cywilny', 'pracowniczy', 'ubezpieczeniowy'):
        if profil == 'apelacja':
            return {
                'szczebel': 'SO_lub_SA',
                'podstawa_prawna': 'art. 367 KPC',
                'uzasadnienie': ('Apelacja cywilna: od wyroku SR → SO; od wyroku SO → SA. '
                                  'Wymagane wskazanie sądu pierwszej instancji.'),
                'pewnosc': 'ŚREDNIA',
            }
        if profil == 'skarga_kasacyjna':
            return {
                'szczebel': 'SN',
                'podstawa_prawna': 'art. 398¹ KPC',
                'uzasadnienie': 'Skarga kasacyjna cywilna — Sąd Najwyższy. Sprawdź dopuszczalność (wartość, charakter sprawy).',
                'pewnosc': 'WYSOKA',
            }
        if profil in ('pozew', 'odpowiedz_na_pozew', 'sprzeciw'):
            # KPC art. 17 — sprawy do 100 000 zł → SR; powyżej → SO
            # Dodatkowo SO zawsze: rozwód, separacja, prawo rodzinne, prawa autorskie, gosp. > 100 tys.
            if typ_sprawy and any(s in typ_sprawy.lower() for s in
                                  ['rozwód', 'separacja', 'ubezwłasnowolnienie',
                                   'prawa autorskie', 'unieważnienie małżeństwa',
                                   'pochodzenie dziecka']):
                return {
                    'szczebel': 'SO',
                    'podstawa_prawna': 'art. 17 pkt 1, 2, 4 KPC',
                    'uzasadnienie': f'SO właściwy z mocy ustawy dla sprawy: {typ_sprawy}',
                    'pewnosc': 'WYSOKA',
                }
            if wartosc_przedmiotu is not None:
                if wartosc_przedmiotu > PROG_SR_SO_KPC:
                    return {
                        'szczebel': 'SO',
                        'podstawa_prawna': 'art. 17 pkt 4 KPC',
                        'uzasadnienie': (f'Wartość przedmiotu sporu {wartosc_przedmiotu:.2f} zł > '
                                          f'{PROG_SR_SO_KPC} zł — właściwość SO.'),
                        'pewnosc': 'WYSOKA',
                    }
                return {
                    'szczebel': 'SR',
                    'podstawa_prawna': 'art. 16 KPC',
                    'uzasadnienie': (f'Wartość przedmiotu sporu {wartosc_przedmiotu:.2f} zł ≤ '
                                      f'{PROG_SR_SO_KPC} zł — właściwość SR.'),
                    'pewnosc': 'WYSOKA',
                }
            # Brak wartości → niska pewność
            return {
                'szczebel': 'NIEUSTALONY',
                'podstawa_prawna': 'art. 16-17 KPC',
                'uzasadnienie': ('Brak wartości przedmiotu sporu — nie można ustalić właściwości '
                                  'rzeczowej. Wymagane uzupełnienie pola w DanacoBrief.'),
                'pewnosc': 'NISKA',
            }

    # Default
    return {
        'szczebel': 'NIEUSTALONY',
        'podstawa_prawna': '',
        'uzasadnienie': f'Reżim "{rezim}" + profil "{profil}" — brak reguły w bazie. Operator musi ustalić ręcznie.',
        'pewnosc': 'NISKA',
    }


# ─── Właściwość miejscowa ────────────────────────────────────────────────────

def ustal_wlasciwosc_miejscowa(
    rezim: str,
    profil: str,
    miejsce_zamieszkania_pozwanego: Optional[str] = None,
    miejsce_zdarzenia: Optional[str] = None,
    miejsce_wykonania_umowy: Optional[str] = None,
    miejsce_polozenia_nieruchomosci: Optional[str] = None,
    siedziba_organu: Optional[str] = None,
    wlasciwosc_wylaczna: Optional[bool] = None,
    umowa_prorogacyjna: Optional[str] = None,
) -> dict:
    """
    Ustala miejsce siedziby sądu właściwego miejscowo.

    Args:
        rezim: cywilny/karny/administracyjny/pracowniczy/...
        profil: typ pisma
        miejsce_zamieszkania_pozwanego: KPC art. 27 (właściwość ogólna cywilna),
                                         KPK art. 31 § 1 (karne ogólne)
        miejsce_zdarzenia: KPC art. 35 (delikt), KPK art. 31 § 1 (popełnienie czynu)
        miejsce_wykonania_umowy: KPC art. 34 (właściwość przemienna)
        miejsce_polozenia_nieruchomosci: KPC art. 38 (właściwość wyłączna)
        siedziba_organu: dla skarg do WSA, odwołań KPA
        wlasciwosc_wylaczna: True gdy zachodzi case wyłączny (np. art. 38 KPC)
        umowa_prorogacyjna: art. 46 KPC — strony umówiły się na konkretny sąd

    Returns:
        dict: {
            'kryterium': 'ogólna' | 'przemienna' | 'wyłączna' | 'umowna',
            'miejscowosc': str,
            'podstawa_prawna': str,
            'uzasadnienie': str,
            'pewnosc': str,
            'alternatywy': list[dict] (opcjonalnie — przemienna pozwala wybór),
        }
    """
    rezim = (rezim or '').lower().strip()

    # Umowa prorogacyjna — gdy strony określiły sąd
    if umowa_prorogacyjna:
        return {
            'kryterium': 'umowna (prorogacyjna)',
            'miejscowosc': umowa_prorogacyjna,
            'podstawa_prawna': 'art. 46 KPC',
            'uzasadnienie': f'Strony zawarły umowę prorogacyjną o właściwość sądu w {umowa_prorogacyjna}.',
            'pewnosc': 'WYSOKA',
        }

    # Właściwość wyłączna (art. 38 KPC — nieruchomości; art. 39-42 inne)
    if wlasciwosc_wylaczna and miejsce_polozenia_nieruchomosci:
        return {
            'kryterium': 'wyłączna',
            'miejscowosc': miejsce_polozenia_nieruchomosci,
            'podstawa_prawna': 'art. 38 KPC',
            'uzasadnienie': ('Powództwo o własność, posiadanie lub inne prawa do nieruchomości — '
                              'sąd właściwy dla miejsca jej położenia (właściwość wyłączna, '
                              'nie można obejść umową prorogacyjną).'),
            'pewnosc': 'WYSOKA',
        }

    # Reżim ADMINISTRACYJNY — siedziba organu
    if rezim == 'administracyjny':
        if siedziba_organu:
            return {
                'kryterium': 'siedziba organu',
                'miejscowosc': siedziba_organu,
                'podstawa_prawna': 'art. 13 § 2 PPSA',
                'uzasadnienie': f'WSA właściwy dla siedziby organu wydającego decyzję ({siedziba_organu}).',
                'pewnosc': 'WYSOKA',
            }
        return {
            'kryterium': 'siedziba organu (do ustalenia)',
            'miejscowosc': 'NIEUSTALONA',
            'podstawa_prawna': 'art. 13 § 2 PPSA',
            'uzasadnienie': 'Brak siedziby organu w nagłówku — wymagane uzupełnienie.',
            'pewnosc': 'NISKA',
        }

    # Reżim KARNY — KPK art. 31
    if rezim == 'karny':
        if miejsce_zdarzenia:
            return {
                'kryterium': 'miejsce popełnienia czynu',
                'miejscowosc': miejsce_zdarzenia,
                'podstawa_prawna': 'art. 31 § 1 KPK',
                'uzasadnienie': ('Sprawę karną rozpoznaje sąd, w okręgu którego popełniono '
                                  f'przestępstwo ({miejsce_zdarzenia}).'),
                'pewnosc': 'WYSOKA',
            }
        if miejsce_zamieszkania_pozwanego:
            return {
                'kryterium': 'miejsce zamieszkania oskarżonego',
                'miejscowosc': miejsce_zamieszkania_pozwanego,
                'podstawa_prawna': 'art. 31 § 2 KPK',
                'uzasadnienie': ('Gdy nie można ustalić miejsca popełnienia — sąd według '
                                  'miejsca zamieszkania oskarżonego.'),
                'pewnosc': 'ŚREDNIA',
            }

    # Reżim CYWILNY (i pokrewne)
    if rezim in ('cywilny', 'pracowniczy', 'ubezpieczeniowy'):
        # Właściwość ogólna — miejsce zamieszkania pozwanego
        kandydaci = []
        if miejsce_zamieszkania_pozwanego:
            kandydaci.append({
                'kryterium': 'ogólna (miejsce zamieszkania pozwanego)',
                'miejscowosc': miejsce_zamieszkania_pozwanego,
                'podstawa_prawna': 'art. 27 § 1 KPC',
                'uzasadnienie': 'Powództwo wytacza się przed sąd pierwszej instancji, w okręgu którego pozwany ma miejsce zamieszkania.',
            })
        # Właściwość przemienna — miejsce wykonania umowy (art. 34)
        if miejsce_wykonania_umowy:
            kandydaci.append({
                'kryterium': 'przemienna (miejsce wykonania umowy)',
                'miejscowosc': miejsce_wykonania_umowy,
                'podstawa_prawna': 'art. 34 KPC',
                'uzasadnienie': ('Powództwo o ustalenie istnienia umowy, jej wykonanie, rozwiązanie '
                                  'lub unieważnienie, jak również o odszkodowanie z powodu niewykonania '
                                  'lub nienależytego wykonania, można wytoczyć przed sąd miejsca jej wykonania.'),
            })
        # Właściwość przemienna — miejsce zdarzenia (art. 35 — delikt)
        if miejsce_zdarzenia:
            kandydaci.append({
                'kryterium': 'przemienna (miejsce zdarzenia szkody — delikt)',
                'miejscowosc': miejsce_zdarzenia,
                'podstawa_prawna': 'art. 35 KPC',
                'uzasadnienie': 'Powództwo o roszczenie z czynu niedozwolonego można wytoczyć przed sąd, w okręgu którego nastąpiło zdarzenie wywołujące szkodę.',
            })

        if not kandydaci:
            return {
                'kryterium': 'NIEUSTALONA',
                'miejscowosc': 'NIEUSTALONA',
                'podstawa_prawna': 'art. 27 KPC',
                'uzasadnienie': ('Brak miejsca zamieszkania pozwanego, zdarzenia ani wykonania umowy. '
                                  'Wymagane uzupełnienie pól w DanacoBrief.'),
                'pewnosc': 'NISKA',
            }

        glowny = kandydaci[0]
        wynik = dict(glowny)
        wynik['pewnosc'] = 'WYSOKA'
        if len(kandydaci) > 1:
            wynik['alternatywy'] = kandydaci[1:]
            wynik['uzasadnienie'] += (f' Powód ma wybór między właściwością ogólną i przemienną '
                                       f'({len(kandydaci)} opcji).')
        return wynik

    return {
        'kryterium': 'NIEUSTALONA',
        'miejscowosc': 'NIEUSTALONA',
        'podstawa_prawna': '',
        'uzasadnienie': f'Reżim "{rezim}" — brak reguły właściwości miejscowej w bazie.',
        'pewnosc': 'NISKA',
    }


# ─── Dopuszczalność środka procesowego ────────────────────────────────────────

# Mapa profil → reżimy w których jest dopuszczalny
DOPUSZCZALNOSC_SRODKA = {
    'pozew': {'cywilny', 'pracowniczy', 'ubezpieczeniowy'},
    'apelacja': {'cywilny', 'karny', 'administracyjny', 'pracowniczy', 'ubezpieczeniowy', 'podatkowy'},
    'zazalenie': {'cywilny', 'karny', 'administracyjny', 'pracowniczy'},
    'skarga_kasacyjna': {'cywilny', 'karny', 'administracyjny', 'podatkowy'},
    'skarga_wsa': {'administracyjny', 'podatkowy'},
    'odpowiedz_na_pozew': {'cywilny', 'pracowniczy', 'ubezpieczeniowy'},
    'sprzeciw': {'cywilny', 'karny', 'pracowniczy'},
    'wniosek': {'cywilny', 'karny', 'administracyjny', 'podatkowy', 'pracowniczy', 'ubezpieczeniowy'},
    'odwolanie': {'administracyjny', 'podatkowy', 'ubezpieczeniowy'},
    'subsydiarny_akt_oskarzenia': {'karny'},
    'oswiadczenie': {'cywilny', 'karny', 'administracyjny', 'podatkowy', 'pracowniczy', 'ubezpieczeniowy'},
}


def waliduj_dopuszczalnosc_srodka(profil: str, rezim: str) -> list[dict]:
    """
    Sprawdza czy profil pisma jest dopuszczalny w reżimie.

    Args:
        profil: profil pisma
        rezim: reżim sprawy

    Returns:
        Lista problemów. Pusta = OK.
    """
    profil = (profil or '').lower().strip()
    rezim = (rezim or '').lower().strip()

    if profil not in DOPUSZCZALNOSC_SRODKA:
        return [{
            'severity': 'BLOK',
            'kod': 'PROFIL_NIEZNANY',
            'opis': f'Profil pisma "{profil}" nie istnieje w katalogu DanacoProc.',
        }]

    dozwolone_rezimy = DOPUSZCZALNOSC_SRODKA[profil]
    if rezim not in dozwolone_rezimy:
        return [{
            'severity': 'BLOK',
            'kod': 'PROFIL_NIEDOPUSZCZALNY',
            'opis': (f'Profil "{profil}" nie jest dopuszczalny w reżimie "{rezim}". '
                     f'Dozwolone reżimy: {sorted(dozwolone_rezimy)}.'),
        }]

    return []


# ─── Walidator wstępny PROC dla Brief → Compas ───────────────────────────────

def waliduj_proc_wstepny(naglowek: dict) -> list[str]:
    """
    Walidacja wstępna procedury wykonywana po DanacoBrief, przed DanacoCompas.

    Sprawdza:
    1. Czy profil pisma jest dopuszczalny w reżimie (KRYTYCZNE)
    2. Czy mamy minimalne dane do ustalenia właściwości (OSTRZEŻENIA)

    Returns:
        Lista problemów (str) — pusta = OK.
    """
    problemy = []

    rezim = naglowek.get('rezim', '')
    profil = naglowek.get('profil_pisma') or naglowek.get('profil', '')

    if profil:
        for p in waliduj_dopuszczalnosc_srodka(profil, rezim):
            if p['severity'] == 'BLOK':
                problemy.append(f"PROC_BLOK [{p['kod']}]: {p['opis']}")
            else:
                problemy.append(f"PROC_OSTRZ [{p['kod']}]: {p['opis']}")

    # Sygnalizuj brak danych do właściwości
    if rezim == 'cywilny' and profil == 'pozew':
        if not (naglowek.get('miejsce_zamieszkania_pozwanego') or
                naglowek.get('miejsce_zdarzenia') or
                naglowek.get('miejsce_wykonania_umowy')):
            problemy.append(
                "PROC_OSTRZ [BRAK_KRYTERIOW_WLASCIWOSCI]: pozew cywilny bez "
                "miejsca zamieszkania pozwanego / zdarzenia / wykonania umowy. "
                "Niemożna ustalić właściwości miejscowej."
            )
        if naglowek.get('wartosc_przedmiotu_sporu') is None:
            problemy.append(
                "PROC_OSTRZ [BRAK_WPS]: pozew cywilny bez wartości przedmiotu sporu. "
                "Niemożna ustalić właściwości rzeczowej (SR ↔ SO)."
            )

    if rezim == 'administracyjny' and profil == 'skarga_wsa':
        if not naglowek.get('siedziba_organu'):
            problemy.append(
                "PROC_OSTRZ [BRAK_SIEDZIBY_ORGANU]: skarga do WSA bez siedziby "
                "organu. Niemożna ustalić właściwego WSA."
            )

    return problemy
