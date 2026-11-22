#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoEgzekucja — wnioski egzekucyjne, klauzule, zażalenia komornicze
(Sesja S11 / Danaco LexAI Pro 8.3.11).

Moduł aktywowany po prawomocności orzeczenia — strona wygrana wszczyna
egzekucję, strona przegrana broni się przed nią.

API:
    from danaco_egzekucja.egzekucja import (
        generuj_wniosek_o_klauzule,
        generuj_wniosek_egzekucyjny,
        generuj_zazalenie_komornicze,
        oblicz_oplate_komornicza,
    )
"""
from __future__ import annotations

from typing import Optional


class EgzekucjaError(RuntimeError):
    pass


# ─── Klauzula wykonalności ───────────────────────────────────────────────────

def generuj_wniosek_o_klauzule(
    sygnatura_oryginalna: str,
    sad_oryginalny: str,
    wierzyciel: str,
    dluznik: str,
    tytul_egzekucyjny_typ: str = 'wyrok',
) -> dict:
    """
    Generuje strukturę wniosku o nadanie klauzuli wykonalności.
    Podstawa: art. 776-795 KPC.
    """
    return {
        'tytul_dokumentu': 'WNIOSEK O NADANIE KLAUZULI WYKONALNOŚCI',
        'podstawa_prawna': 'art. 776 i nast. KPC',
        'do_sadu': sad_oryginalny,
        'sygnatura_pierwotna': sygnatura_oryginalna,
        'wnioskodawca': wierzyciel,
        'pelnomocnik': '[do uzupełnienia]',
        'wniosek': (
            f'Wnoszę o nadanie klauzuli wykonalności {tytul_egzekucyjny_typ}owi '
            f'tutejszego sądu z dnia [DATA], sygn. {sygnatura_oryginalna}, '
            f'celem wszczęcia postępowania egzekucyjnego przeciwko dłużnikowi {dluznik}.'
        ),
        'uzasadnienie_szkic': (
            f'{tytul_egzekucyjny_typ} sądu z dnia [DATA] uprawomocnił się dnia [DATA]. '
            f'Dłużnik {dluznik} dotąd nie wykonał obowiązków z niego wynikających. '
            f'Na podstawie art. 776 § 1 KPC wnioskodawca uprawniony jest do uzyskania '
            f'klauzuli wykonalności, która pozwoli wszcząć egzekucję przed komornikiem.'
        ),
        'oplata': ('brak opłaty stałej od wniosku, gdy tytułem jest orzeczenie sądu, ugoda sądowa '
                   'albo nakaz zapłaty; 50 zł od wniosku dotyczącego innego tytułu (art. 71 pkt 1 UKSC)'),
        'zalaczniki': [
            f'Odpis {tytul_egzekucyjny_typ}u z klauzulą prawomocności',
            'Pełnomocnictwo (jeśli wniosek przez pełnomocnika)',
            'Dowód uiszczenia opłaty',
        ],
    }


# ─── Wniosek egzekucyjny do komornika ────────────────────────────────────────

# Sposoby egzekucji
SPOSOBY_EGZEKUCJI = {
    'WYNAGRODZENIE': 'Egzekucja z wynagrodzenia za pracę (art. 880-888 KPC)',
    'RACHUNEK_BANKOWY': 'Egzekucja z wierzytelności z rachunku bankowego (art. 889-893³ KPC)',
    'NIERUCHOMOSC': 'Egzekucja z nieruchomości (art. 921-1003 KPC)',
    'RUCHOMOSCI': 'Egzekucja z ruchomości (art. 845-879 KPC)',
    'INNE_WIERZYTELNOSCI': 'Egzekucja z innych wierzytelności (art. 895-908 KPC)',
    'PRZEDSIEBIORSTWO': 'Egzekucja z przedsiębiorstwa lub gospodarstwa (art. 1064¹-1064¹⁴ KPC)',
}


def generuj_wniosek_egzekucyjny(
    sygnatura_klauzuli: str,
    wierzyciel: str,
    dluznik: str,
    kwota_glowna: float,
    odsetki_od: Optional[str] = None,
    sposoby_egzekucji: Optional[list] = None,
    komornik: str = 'wybrany przez wierzyciela',
) -> dict:
    """
    Generuje wniosek egzekucyjny do komornika.
    Podstawa: art. 796-797 KPC + ustawa o komornikach sądowych.
    """
    if not sposoby_egzekucji:
        sposoby_egzekucji = ['WYNAGRODZENIE', 'RACHUNEK_BANKOWY']

    sposoby_opisane = [
        SPOSOBY_EGZEKUCJI.get(s, s) for s in sposoby_egzekucji
    ]

    return {
        'tytul_dokumentu': 'WNIOSEK O WSZCZĘCIE EGZEKUCJI',
        'podstawa_prawna': 'art. 796 i nast. KPC',
        'do_komornika': komornik,
        'wierzyciel': wierzyciel,
        'dluznik': dluznik,
        'tytul_wykonawczy': f'tytuł wykonawczy z klauzulą sygn. {sygnatura_klauzuli}',
        'wnioski': [w for w in (
            f'Wszczęcie egzekucji w celu wyegzekwowania kwoty głównej {kwota_glowna:.2f} zł',
            (f'Egzekucja odsetek ustawowych za opóźnienie liczonych od {odsetki_od} '
             'do dnia zapłaty') if odsetki_od else None,
            'Egzekucja kosztów postępowania zasądzonych w tytule wykonawczym',
            'Egzekucja kosztów egzekucyjnych zgodnie z ustawą o komornikach',
        ) if w],
        'sposoby_egzekucji': sposoby_opisane,
        'wniosek_dodatkowy': (
            'Wnioskodawca wnosi nadto o przeprowadzenie czynności wyjaśniających w celu '
            'ustalenia majątku dłużnika (art. 801 KPC), w tym uzyskanie informacji '
            'z OGNIVO, KRS, ZUS oraz urzędów skarbowych.'
        ),
        'zalaczniki': [
            'Tytuł wykonawczy w oryginale',
            'Pełnomocnictwo (gdy wniosek przez pełnomocnika)',
        ],
    }


# ─── Zażalenie na czynności komornika ────────────────────────────────────────

def generuj_zazalenie_komornicze(
    sygnatura_komornicza: str,
    komornik: str,
    sad_rejonowy: str,
    czynnosc_zaskarzona: str,
    naruszenia: list,
) -> dict:
    """
    Generuje skargę na czynności komornika (art. 767 KPC).
    Termin: 7 dni od dokonania czynności / dowiedzenia się.
    """
    return {
        'tytul_dokumentu': 'SKARGA NA CZYNNOŚCI KOMORNIKA',
        'podstawa_prawna': 'art. 767 KPC',
        'termin_warning': '7 dni od dokonania czynności lub od dnia dowiedzenia się o niej',
        'do_sadu': sad_rejonowy,
        'sygnatura_komornicza': sygnatura_komornicza,
        'komornik': komornik,
        'czynnosc_zaskarzona': czynnosc_zaskarzona,
        'wniosek': (
            f'Wnoszę o uchylenie czynności komornika {komornik} polegającej na '
            f'{czynnosc_zaskarzona} oraz nakazanie podjęcia czynności zgodnie z prawem.'
        ),
        'zarzuty': [
            f'Naruszenie {n}' for n in naruszenia
        ] or [
            'Naruszenie art. 767 § 1 KPC (czynność niezgodna z prawem)',
        ],
        'oplata': '50 zł (art. 25 ust. 1 UKSC)',
        'zalaczniki': [
            'Odpis postanowienia/zawiadomienia o czynności komornika',
            'Pełnomocnictwo (gdy przez pełnomocnika)',
            'Dowód uiszczenia opłaty',
        ],
    }


# ─── Opłata komornicza ───────────────────────────────────────────────────────

def oblicz_oplate_komornicza(
    kwota_egzekwowana: float,
    egzekucja_z_nieruchomosci: bool = False,
) -> dict:
    """Opłata stosunkowa od dłużnika w egzekucji świadczeń pieniężnych (art. 27 ust. 1 i 2
    ustawy z 28 lutego 2018 r. o kosztach komorniczych); sposób egzekucji nie zmienia stawki."""
    if kwota_egzekwowana < 0:
        raise EgzekucjaError(f'Kwota egzekwowana nie może być ujemna: {kwota_egzekwowana}')
    return {
        'oplata_szacowana': round(kwota_egzekwowana * 0.10, 2),
        'oplata_przy_wplacie_w_miesiacu': round(kwota_egzekwowana * 0.03, 2),
        'kwota_egzekwowana': kwota_egzekwowana,
        'podstawa_prawna': (
            'art. 27 ust. 1 ustawy o kosztach komorniczych (10% wyegzekwowanego świadczenia); '
            'art. 27 ust. 2 (3%, gdy dłużnik wpłaci komornikowi w miesiącu od doręczenia '
            'zawiadomienia o wszczęciu egzekucji)'
        ),
        'pokrywa': (
            'Opłatę stosunkową komornik ściąga od dłużnika (art. 27 ust. 1 ustawy o kosztach '
            'komorniczych, art. 770 KPC). Przy umorzeniu na wniosek wierzyciela opłata może '
            'obciążyć wierzyciela (art. 29 tej ustawy).'
        ),
    }


# ─── CLI ─────────────────────────────────────────────────────────────────────

def cli():
    """CLI: generuj wniosek o klauzulę / wniosek egzekucyjny dla sprawy."""
    import argparse
    import json as _json
    import sys
    from pathlib import Path as _Path

    ENGINE_ROOT = _Path(__file__).resolve().parents[1]
    if str(ENGINE_ROOT) not in sys.path:
        sys.path.insert(0, str(ENGINE_ROOT))

    ap = argparse.ArgumentParser(
        description='DanacoEgzekucja — pisma egzekucyjne i komornicze'
    )
    ap.add_argument('--root', required=True, help='Katalog vault')
    ap.add_argument('--sygnatura', required=True, help='Sygnatura sprawy')
    ap.add_argument('--tryb', required=True,
                    choices=['klauzula', 'wniosek_komornik', 'skarga_767', 'oplata'],
                    help='Typ pisma egzekucyjnego')
    ap.add_argument('--wierzyciel', help='Imię/nazwa wierzyciela')
    ap.add_argument('--dluznik', help='Imię/nazwa dłużnika')
    ap.add_argument('--kwota', type=float,
                    help='Kwota świadczenia (dla wniosku komorniczego / opłaty)')
    ap.add_argument('--sygnatura-km', help='Sygnatura komornicza (skarga_767)')
    ap.add_argument('--komornik', help='Komornik (skarga_767, wniosek_komornik)')
    ap.add_argument('--sad-rejonowy', help='Sąd rozpoznający skargę (skarga_767)')
    ap.add_argument('--czynnosc', help='Zaskarżona czynność komornika (skarga_767)')
    ap.add_argument('--naruszenie', action='append', default=[],
                    help='Naruszony przepis (skarga_767; można powtórzyć)')
    args = ap.parse_args()

    from danaco_index.index import DanacoIndex
    idx = DanacoIndex(args.root, args.sygnatura)
    naglowek = idx.load('naglowek_sprawy')
    if not naglowek:
        print("✗ Brak nagłówka sprawy. Najpierw DanacoBrief.", file=sys.stderr)
        sys.exit(2)

    sad_oryginalny = naglowek.get('sad_organ', 'Sąd')
    wierzyciel = args.wierzyciel or naglowek.get('klient') or 'Wierzyciel (do uzupełnienia)'
    dluznik = args.dluznik or 'Dłużnik (do uzupełnienia)'

    if args.tryb == 'klauzula':
        wynik = generuj_wniosek_o_klauzule(
            sygnatura_oryginalna=args.sygnatura,
            sad_oryginalny=sad_oryginalny,
            wierzyciel=wierzyciel,
            dluznik=dluznik,
        )
    elif args.tryb == 'wniosek_komornik':
        if args.kwota is None:
            print("✗ --kwota wymagana dla wniosku do komornika", file=sys.stderr)
            sys.exit(2)
        wynik = generuj_wniosek_egzekucyjny(
            sygnatura_klauzuli=args.sygnatura,
            wierzyciel=wierzyciel, dluznik=dluznik,
            kwota_glowna=args.kwota,
            **({'komornik': args.komornik} if args.komornik else {}),
        )
    elif args.tryb == 'skarga_767':
        if not args.czynnosc:
            print("✗ --czynnosc wymagana dla skargi na czynność komornika", file=sys.stderr)
            sys.exit(2)
        wynik = generuj_zazalenie_komornicze(
            sygnatura_komornicza=args.sygnatura_km or 'Km (do uzupełnienia)',
            komornik=args.komornik or 'Komornik Sądowy (do uzupełnienia)',
            sad_rejonowy=args.sad_rejonowy or 'Sąd Rejonowy (do uzupełnienia)',
            czynnosc_zaskarzona=args.czynnosc,
            naruszenia=args.naruszenie,
        )
    elif args.tryb == 'oplata':
        if args.kwota is None:
            print("✗ --kwota wymagana dla obliczenia opłaty", file=sys.stderr)
            sys.exit(2)
        wynik = oblicz_oplate_komornicza(args.kwota)

    idx.save(f'egzekucja_{args.tryb}', wynik)
    print(_json.dumps(wynik, ensure_ascii=False, indent=2, default=str))
    sys.exit(0)


if __name__ == '__main__':
    cli()
