#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoMowa — plan przesłuchań i mowa końcowa (Sesja S8 / Danaco LexAI Pro 8.3.9).

Moduł aktywowany na etapie postępowania dowodowego i końcowego:
- Plan przesłuchań świadków/stron (cele, pytania, wnioski o uznanie za niewiarygodne)
- Mowa końcowa (struktura: ramy + dowody + zarzuty + petitum)
- Anti-cross — przygotowanie własnego świadka na pytania krzyżowe przeciwnika

API:
    from danaco_mowa.mowa import (
        generuj_plan_przesluchan,
        generuj_mowe_koncowa,
        generuj_anti_cross,
        oblicz_punkty_kluczowe_swiadka,
    )
"""
from __future__ import annotations

from datetime import datetime
from pathlib import Path
from typing import Optional

MOWA_ROOT = Path(__file__).parent


class MowaError(RuntimeError):
    pass


# ─── Plan przesłuchań ────────────────────────────────────────────────────────

CELE_PRZESLUCHANIA = {
    'POTWIERDZENIE_FAKTU': 'Świadek potwierdza fakt sporny lub kluczowy',
    'PODWAZENIE_WIARYGODNOSCI': 'Świadek przeciwnika — pytania mające ujawnić niespójność',
    'WPROWADZENIE_DOWODU': 'Świadek wprowadza dokument lub okoliczność',
    'WYJASNIENIE_KONTEKSTU': 'Świadek tłumaczy kontekst zdarzenia (rzadko decydujący)',
    'CHARAKTER_STRONY': 'Świadek charakteryzuje stronę (lojalność, dobre obyczaje)',
}


def generuj_plan_przesluchan(
    swiadkowie: list,
    rola_strony: str = 'powod',
) -> list[dict]:
    """
    Generuje plan przesłuchań na podstawie listy świadków.

    Args:
        swiadkowie: lista dict z polami:
            - imie_nazwisko: str
            - powolany_przez: 'powod' | 'pozwany' | 'sad'
            - cel: jeden z CELE_PRZESLUCHANIA
            - fakty_kluczowe: list[str] — co świadek wie
            - punkty_atakujace: list[str] — co podważyć (gdy obcy świadek)
        rola_strony: rola operatora ('powod' | 'pozwany' | 'oskarzyciel' | 'oskarzony')

    Returns:
        Lista dict z planem dla każdego świadka.
    """
    plan = []

    for sw in swiadkowie:
        imie = sw.get('imie_nazwisko', 'NN')
        powolany = sw.get('powolany_przez', '').lower()
        cel = sw.get('cel', 'POTWIERDZENIE_FAKTU')
        fakty = sw.get('fakty_kluczowe', [])
        ataki = sw.get('punkty_atakujace', [])

        wlasny_swiadek = powolany == rola_strony.lower()

        if wlasny_swiadek:
            # Pytania prowadzące własnego świadka — chronologiczne, otwarte
            pytania = [
                f"Proszę powiedzieć, co Pan/Pani wie o {f}?" for f in fakty[:5]
            ]
            wnioski = ['Zeznania spójne z wersją strony — wzmocnić w mowie końcowej']
        else:
            # Świadek przeciwnika — pytania kontrolne, krzyżowe
            pytania = [
                f"Czy potwierdza Pan/Pani że {a}?" for a in ataki[:3]
            ]
            pytania += [
                f"Skąd Pan/Pani wie o {f}? Czy widział(a) Pan/Pani to bezpośrednio?"
                for f in fakty[:2]
            ]
            wnioski = [
                'Po przesłuchaniu — wniosek o uznanie zeznań za niewiarygodne, '
                'jeśli wystąpią sprzeczności (do wykorzystania w mowie końcowej).'
            ]

        plan.append({
            'swiadek': imie,
            'powolany_przez': powolany,
            'wlasny': wlasny_swiadek,
            'cel': cel,
            'cel_opis': CELE_PRZESLUCHANIA.get(cel, '?'),
            'pytania_planowane': pytania,
            'wnioski_proceduralne': wnioski,
            'kluczowe_kotwice': fakty,
            'punkty_atakujace': ataki if not wlasny_swiadek else [],
        })

    return plan


# ─── Mowa końcowa ────────────────────────────────────────────────────────────

def generuj_mowe_koncowa(
    rezim: str,
    rola_strony: str,
    teza_glowna: str,
    zarzuty_glowne: list,
    dowody_kluczowe: list,
    petitum: list,
    sila_zarzutow: Optional[dict] = None,
) -> dict:
    """
    Generuje strukturę mowy końcowej.

    Mowa końcowa ma standardową strukturę:
    1. RAMA — krótkie wprowadzenie (1-2 minuty)
    2. STAN FAKTYCZNY — kluczowe ustalenia z postępowania dowodowego
    3. SUBSUMPCJA — zastosowanie norm do faktów
    4. ROZPRAWA Z PRZECIWNIKIEM — odpowiedź na argumenty drugiej strony
    5. KONKLUZJA — petitum + ostatni akord

    Args:
        rezim: cywilny/karny/administracyjny
        rola_strony: powod/pozwany/oskarzyciel/oskarzony
        teza_glowna: jednodaniowe streszczenie pozycji procesowej
        zarzuty_glowne: lista zarzutów z DanacoRatio
        dowody_kluczowe: lista dowodów (z doc_id)
        petitum: żądania końcowe
        sila_zarzutow: opcjonalnie dict z oblicz_sile_zarzutu — do priorytetyzacji

    Returns:
        dict ze strukturą mowy.
    """
    rezim = rezim.lower()
    rola = rola_strony.lower()

    # Rama wprowadzająca
    rama = {
        'sekcja': 'I. Rama wprowadzająca',
        'czas_szacowany': '1-2 minuty',
        'tresc': (
            f'Wysoki Sądzie. {teza_glowna} Materiał dowodowy zgromadzony w sprawie '
            f'jednoznacznie wskazuje na zasadność stanowiska {rola}.'
        ),
    }

    # Stan faktyczny
    stan_fakt = {
        'sekcja': 'II. Stan faktyczny — kluczowe ustalenia',
        'czas_szacowany': '5-10 minut',
        'tresc': 'Zgromadzony materiał dowodowy pozwala na ustalenie następujących faktów:',
        'punkty': [
            f'Z dokumentu {d.get("doc_id", "?")} wynika, że {d.get("fakt", "?")}'
            for d in (dowody_kluczowe or [])
            if isinstance(d, dict)
        ],
    }

    # Subsumpcja — priorytetyzuj zarzuty według siły
    if sila_zarzutow and isinstance(sila_zarzutow, dict):
        # sila_zarzutow: {indeks_zarzutu: {sila, ...}}
        zarzuty_posortowane = sorted(
            enumerate(zarzuty_glowne or []),
            key=lambda iz: -sila_zarzutow.get(iz[0], {}).get('sila', 0),
        )
    else:
        zarzuty_posortowane = list(enumerate(zarzuty_glowne or []))

    subsumpcja = {
        'sekcja': 'III. Subsumpcja prawna',
        'czas_szacowany': '8-15 minut',
        'tresc': 'Ustalony stan faktyczny pozwala na pełną subsumpcję pod normy prawne:',
        'zarzuty_w_kolejnosci': [
            {
                'kolejnosc': i + 1,
                'norma': z.get('norma_prawna', '?') if isinstance(z, dict) else str(z),
                'argumentacja': z.get('argumentacja', '?') if isinstance(z, dict) else '',
            }
            for i, (_, z) in enumerate(zarzuty_posortowane)
        ],
    }

    # Rozprawa z przeciwnikiem
    rozprawa = {
        'sekcja': 'IV. Rozprawa z argumentami przeciwnika',
        'czas_szacowany': '5-10 minut',
        'tresc': (
            'Argumenty strony przeciwnej nie znajdują oparcia w materiale dowodowym '
            'ani w obowiązujących przepisach. Wskazać należy w szczególności:'
        ),
        'punkty': [
            'Punkty rozprawy z przeciwnikiem — operator dopisuje na podstawie '
            'odpowiedzi pozwanego/zarzutów obrony.',
        ],
    }

    # Konkluzja
    if rezim == 'karny' and rola == 'oskarzony':
        konkluzja_tresc = (
            'Mając na uwadze powyższe, wnoszę o uniewinnienie / umorzenie / zmianę kwalifikacji.'
        )
    elif rezim == 'cywilny' and rola == 'powod':
        konkluzja_tresc = 'Wnoszę o zasądzenie powództwa w całości oraz kosztów postępowania.'
    elif rezim == 'cywilny' and rola == 'pozwany':
        konkluzja_tresc = 'Wnoszę o oddalenie powództwa w całości oraz zasądzenie kosztów.'
    else:
        konkluzja_tresc = 'Wnoszę zgodnie z petitum pisma procesowego.'

    konkluzja = {
        'sekcja': 'V. Konkluzja',
        'czas_szacowany': '2-3 minuty',
        'tresc': konkluzja_tresc,
        'petitum': petitum or [],
    }

    return {
        'rezim': rezim,
        'rola_strony': rola,
        'teza_glowna': teza_glowna,
        'sekcje': [rama, stan_fakt, subsumpcja, rozprawa, konkluzja],
        'czas_calkowity_minuty': '20-40 minut',
        'data_wygenerowania': datetime.now().isoformat(timespec='seconds'),
        'uwagi': (
            'Mowa końcowa to materiał roboczy — wymaga zaadresowania konkretnych '
            'wypowiedzi z protokołu (np. zeznań świadków cytowanych z imienia i daty). '
            'Operator uzupełnia punkty rozprawy z przeciwnikiem na podstawie '
            'rzeczywistego przebiegu postępowania.'
        ),
    }


# ─── Anti-cross (przygotowanie własnego świadka) ─────────────────────────────

def generuj_anti_cross(
    swiadek_imie: str,
    fakty_swiadek_zna: list,
    luki_swiadka: list,
    przewidywane_pytania_przeciwnika: Optional[list] = None,
) -> dict:
    """
    Przygotowuje świadka strony do pytań krzyżowych przeciwnika.

    Args:
        swiadek_imie: imię i nazwisko
        fakty_swiadek_zna: list[str] — co świadek wie z bezpośredniej wiedzy
        luki_swiadka: list[str] — czego NIE wie / co niepamięta / co tylko z relacji
        przewidywane_pytania_przeciwnika: opcjonalna lista

    Returns:
        dict z briefingiem anti-cross.
    """
    briefing = {
        'swiadek': swiadek_imie,
        'data_briefingu': datetime.now().isoformat(timespec='seconds'),
        'zasady_ogolne': [
            'Mów PRAWDĘ. Niezgodność z prawdą = krzywoprzysięstwo (art. 233 KK).',
            'Jeśli nie pamiętasz — powiedz "nie pamiętam". Nie zgaduj.',
            'Jeśli wiesz tylko z relacji — powiedz "słyszałem od X" / "nie widziałem osobiście".',
            'Odpowiadaj krótko: TAK / NIE / nie pamiętam. Nie improwizuj długich wypowiedzi.',
            'Po pytaniu prawnika strony przeciwnej — zatrzymaj się 2 sekundy. Sąd może odrzucić pytanie.',
            'Nie patrz na strony procesu — patrz na sąd.',
        ],
        'twoje_kotwice_faktyczne': fakty_swiadek_zna,
        'twoje_luki': [
            f'NIE WIEM/NIE PAMIĘTAM: {l} (odpowiadaj zgodnie z prawdą — to NIE osłabia naszego stanowiska)'
            for l in (luki_swiadka or [])
        ],
        'pytania_przewidywane': [],
    }

    przewidywane = przewidywane_pytania_przeciwnika or [
        ('Skąd zna Pan/Pani strony procesu?', 'Krótko opisać relację — fakty.'),
        ('Czy stronie przedstawionej tu zależy na korzystnym wyroku dla Pana/Pani?',
         'Odpowiedź: "Nie, mówię prawdę niezależnie od stron"'),
        ('Czy uzgadniał(a) Pan/Pani treść zeznań z pełnomocnikiem?',
         'NIE. Pełnomocnik tłumaczył mi tylko zasady formalne, nie treść.'),
        ('Czy miał(a) Pan/Pani jakikolwiek interes w sprawie?',
         'Odpowiadać zgodnie z prawdą — jeśli nie ma, mówić jednoznacznie "nie".'),
    ]

    briefing['pytania_przewidywane'] = [
        {'pytanie': p, 'rekomendowana_odpowiedz': r}
        for p, r in przewidywane
    ]

    return briefing


# ─── Punkty kluczowe świadka ─────────────────────────────────────────────────

def oblicz_punkty_kluczowe_swiadka(
    fakty_swiadek_zna: list,
    fakty_sporne: list,
) -> dict:
    """
    Oblicza punkty kluczowe — fakty świadka pokrywające się z faktami spornymi.

    Args:
        fakty_swiadek_zna: list[str]
        fakty_sporne: list[str]

    Returns:
        dict: {pokrycie_faktow_spornych: list, sila_swiadka: 1-5}
    """
    if not fakty_swiadek_zna or not fakty_sporne:
        return {
            'pokrycie_faktow_spornych': [],
            'sila_swiadka': 0,
            'rekomendacja': 'Świadek nie pokrywa faktów spornych — rozważ rezygnację z powołania.',
        }

    pokrycie = []
    for fs in fakty_sporne:
        # Heurystyka: czy słowa kluczowe z faktu spornego pojawiają się w tym co świadek wie
        fs_slowa = set(fs.lower().split())
        for fz in fakty_swiadek_zna:
            fz_slowa = set(fz.lower().split())
            wspolne = fs_slowa & fz_slowa
            wspolne_sensowne = {s for s in wspolne if len(s) >= 4}
            if len(wspolne_sensowne) >= 2:
                pokrycie.append({
                    'fakt_sporny': fs,
                    'wiedza_swiadka': fz,
                    'slowa_kluczowe_wspolne': sorted(wspolne_sensowne),
                })
                break

    sila = min(5, len(pokrycie))

    if sila == 0:
        rekomendacja = 'Brak pokrycia faktów spornych — świadek peryferyjny.'
    elif sila <= 2:
        rekomendacja = 'Pokrycie ograniczone — świadek może pomóc, ale nie kluczowy.'
    elif sila <= 4:
        rekomendacja = 'Świadek istotny — przygotuj go starannie (anti-cross).'
    else:
        rekomendacja = 'Świadek kluczowy — najwyższy priorytet anti-cross + symulacja przesłuchania.'

    return {
        'pokrycie_faktow_spornych': pokrycie,
        'sila_swiadka': sila,
        'rekomendacja': rekomendacja,
    }


# ─── CLI ─────────────────────────────────────────────────────────────────────

def _lista_vault(wartosc) -> list:
    if isinstance(wartosc, dict):
        wartosc = wartosc.get('lista')
    return wartosc if isinstance(wartosc, list) else []


def _fakt_dokumentu(dok: dict) -> str:
    fakty = dok.get('kluczowe_fakty') or dok.get('fakt') or dok.get('nazwa') or '?'
    if isinstance(fakty, list):
        fakty = fakty[0] if fakty else '?'
    return str(fakty)


def dane_mowy_z_vault(idx, rezim: str, rola: str, cel: str) -> dict:
    """Argumenty generuj_mowe_koncowa z komponentów vault (Ratio, Compas, Draft, Brief)."""
    zarzuty = [
        {'norma_prawna': s.get('norma_prawna', '?'),
         'argumentacja': s.get('wynik') or s.get('argumentacja') or s.get('przedmiot') or ''}
        for s in _lista_vault(idx.load('subsumpcje')) if isinstance(s, dict)
    ]
    dowody = [
        {'doc_id': d.get('doc_id', '?'), 'fakt': _fakt_dokumentu(d)}
        for d in _lista_vault(idx.load('dokumenty')) if isinstance(d, dict)
    ]
    draft = idx.load('draft_pisma') or {}
    petitum = draft.get('petitum') if isinstance(draft, dict) else None
    if isinstance(petitum, str):
        petitum = [petitum]
    rekomendacja = idx.load('rekomendacja_strategiczna') or {}
    teza = (rekomendacja.get('teza_glowna') if isinstance(rekomendacja, dict) else None) or cel
    return {
        'rezim': rezim, 'rola_strony': rola, 'teza_glowna': str(teza or ''),
        'zarzuty_glowne': zarzuty, 'dowody_kluczowe': dowody, 'petitum': petitum or [],
    }


def cli():
    """CLI: generuj plan przesłuchań / mowę końcową dla bieżącej sprawy."""
    import argparse
    import json as _json
    import sys
    from pathlib import Path as _Path

    ENGINE_ROOT = _Path(__file__).resolve().parents[1]
    if str(ENGINE_ROOT) not in sys.path:
        sys.path.insert(0, str(ENGINE_ROOT))

    ap = argparse.ArgumentParser(
        description='DanacoMowa — plan przesłuchań i mowa końcowa'
    )
    ap.add_argument('--root', required=True, help='Katalog vault')
    ap.add_argument('--sygnatura', required=True, help='Sygnatura sprawy')
    ap.add_argument('--tryb', choices=['plan_przesluchan', 'mowa_koncowa', 'pelne'],
                    default='pelne', help='Co generować (domyślnie wszystko)')
    ap.add_argument('--swiadkowie-json',
                    help='Plik JSON z listą świadków (dla plan_przesluchan)')
    args = ap.parse_args()

    from danaco_index.index import DanacoIndex
    idx = DanacoIndex(args.root, args.sygnatura)
    naglowek = idx.load('naglowek_sprawy')
    if not naglowek:
        print("✗ Brak nagłówka sprawy. Najpierw DanacoBrief.", file=sys.stderr)
        sys.exit(2)

    rezim = naglowek.get('rezim', 'cywilny')
    rola = naglowek.get('rola_strony', 'powod')
    cel = naglowek.get('cel_procesowy', '')

    wynik = {'sygnatura': args.sygnatura, 'rezim': rezim, 'rola': rola}

    if args.tryb in ('plan_przesluchan', 'pelne'):
        swiadkowie = []
        if args.swiadkowie_json:
            swiadkowie = _json.loads(_Path(args.swiadkowie_json).read_text(encoding='utf-8'))
        if swiadkowie:
            wynik['plan_przesluchan'] = generuj_plan_przesluchan(
                swiadkowie, rola_strony=rola
            )
        else:
            wynik['plan_przesluchan'] = {
                'uwaga': 'Brak listy świadków — przekaż --swiadkowie-json',
            }

    if args.tryb in ('mowa_koncowa', 'pelne'):
        wynik['mowa_koncowa'] = generuj_mowe_koncowa(**dane_mowy_z_vault(idx, rezim, rola, cel))

    idx.save('mowa_pakiet', wynik)
    print(_json.dumps(wynik, ensure_ascii=False, indent=2, default=str))
    sys.exit(0)


if __name__ == '__main__':
    cli()
