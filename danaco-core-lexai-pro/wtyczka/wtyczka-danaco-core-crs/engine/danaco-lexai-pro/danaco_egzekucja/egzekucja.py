#!/usr/bin/env python3
"""
DanacoEgzekucja — wnioski egzekucyjne, klauzule, zażalenia komornicze
(Sesja S11 / Danaco LexAI Pro 9.0).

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

import sys as _sys
from pathlib import Path as _Path
from typing import Optional

# Stawki opłat komorniczych — jedno źródło prawdy (danaco_wspolne/progi.py).
_sys.path.insert(0, str(_Path(__file__).resolve().parents[1]))
from danaco_wspolne.progi import (  # noqa: E402
    KOMORNIK_OPLATA_ULAMEK, KOMORNIK_OPLATA_MIN_PLN, KOMORNIK_OPLATA_MAX_PLN)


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
        'oplata': '6 zł (art. 71 pkt 7 UKSC)',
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
        'wnioski': [
            f'Wszczęcie egzekucji w celu wyegzekwowania kwoty głównej {kwota_glowna:.2f} zł',
            (f'Egzekucja odsetek ustawowych za opóźnienie liczonych od {odsetki_od} '
             'do dnia zapłaty') if odsetki_od else None,
            'Egzekucja kosztów postępowania zasądzonych w tytule wykonawczym',
            'Egzekucja kosztów egzekucyjnych zgodnie z ustawą o komornikach',
        ],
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
        'oplata': '50 zł (art. 25 ust. 1 pkt 1 UKSC w zw. z art. 767 § 4 KPC)',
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
    stawka_ulamkowa: Optional[float] = None,
) -> dict:
    """
    Szacuje opłatę STOSUNKOWĄ komorniczą od egzekucji świadczeń pieniężnych
    (art. 27 ust. 1 ustawy z 28.02.2018 o kosztach komorniczych): domyślnie 10%
    wartości, min 200 zł, max 50 000 zł.

    Args:
        kwota_egzekwowana: wartość świadczenia.
        egzekucja_z_nieruchomosci: zachowany dla zgodności wstecznej — art. 27
            ust. 1 ustala JEDNĄ stawkę stosunkową niezależnie od sposobu egzekucji
            (poprzednio obie gałęzie liczyły identycznie), więc NIE zmienia wyniku.
        stawka_ulamkowa: stawka obniżona przewidziana ustawą (np. przy dobrowolnej
            zapłacie po wszczęciu egzekucji — art. 27a/29/30 u.k.k.). Domyślnie
            stawka podstawowa 10%. Przesłanki stawek obniżonych weryfikuje operator.

    Returns:
        dict: {oplata_szacowana, kwota_egzekwowana, stawka_ulamkowa, podstawa_prawna, pokrywa, uwaga}
    """
    if kwota_egzekwowana < 0:
        raise EgzekucjaError(f"Kwota egzekwowana nie może być ujemna: {kwota_egzekwowana}")
    ulamek = KOMORNIK_OPLATA_ULAMEK if stawka_ulamkowa is None else float(stawka_ulamkowa)
    oplata = max(KOMORNIK_OPLATA_MIN_PLN,
                 min(KOMORNIK_OPLATA_MAX_PLN, kwota_egzekwowana * ulamek))
    return {
        'oplata_szacowana': round(oplata, 2),
        'kwota_egzekwowana': kwota_egzekwowana,
        'stawka_ulamkowa': ulamek,
        'podstawa_prawna': (
            f'art. 27 ust. 1 u.k.k. — opłata stosunkowa {ulamek * 100:.0f}% wartości, '
            f'min {KOMORNIK_OPLATA_MIN_PLN} zł, max {KOMORNIK_OPLATA_MAX_PLN:,} zł'
            .replace(',', ' ')),
        'pokrywa': (
            'Opłatę co do zasady ponosi dłużnik (art. 770 KPC); komornik ściąga ją '
            'wraz z należnością. Na pokrycie WYDATKÓW gotówkowych komornik może żądać '
            'od wierzyciela zaliczki (art. 41 u.k.k.).'
        ),
        'uwaga': (
            'Stawki obniżone (np. dobrowolna zapłata po wszczęciu egzekucji) i ich '
            'przesłanki — zweryfikuj wg stanu faktycznego (art. 27a/29/30 u.k.k.).'
        ),
    }


# ─── CLI ─────────────────────────────────────────────────────────────────────

def cli():
    """CLI: generuj wniosek o klauzulę / wniosek egzekucyjny dla sprawy."""
    import argparse
    import json as _json
    import sys
    from pathlib import Path as _Path

    SILNIK_ROOT = _Path(__file__).resolve().parents[1]
    if str(SILNIK_ROOT) not in sys.path:
        sys.path.insert(0, str(SILNIK_ROOT))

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
    args = ap.parse_args()

    from danaco_index.index import DanacoIndex
    idx = DanacoIndex(args.root, args.sygnatura)
    naglowek = idx.load('naglowek_sprawy')
    if not naglowek:
        print("✗ Brak nagłówka sprawy. Najpierw DanacoBrief.", file=sys.stderr)
        sys.exit(2)

    sad_oryginalny = naglowek.get('sad_organ', 'Sąd')
    wierzyciel = args.wierzyciel or naglowek.get('rola_strony', 'Wierzyciel')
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
        )
    elif args.tryb == 'skarga_767':
        wynik = generuj_zazalenie_komornicze(
            sygnatura_komornicza='Km (do uzupełnienia)',
            komornik='[komornik do uzupełnienia]',
            sad_rejonowy=sad_oryginalny,
            czynnosc_zaskarzona='[czynność do uzupełnienia]',
            naruszenia=[],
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
