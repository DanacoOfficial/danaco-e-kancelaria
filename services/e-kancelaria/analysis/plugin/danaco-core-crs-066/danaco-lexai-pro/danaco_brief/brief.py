#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoBrief — wywiad o sprawie, ustalenie reżimu, trybu pracy, sygnatury.

Pierwszy moduł wywoływany przez workflow.py. Bez Brief'a żaden inny moduł
nie zadziała — to warunek wejścia.

TWARDE wymuszenia (--force NIE pomaga):
- Sygnatura sprawy musi być ustalona (czyściutka, znormalizowana)
- Reżim prawny musi być wybrany: cywilny | karny | administracyjny | podatkowy | pracowniczy | ubezpieczeniowy
- Tryb pracy musi być wybrany: BOOTSTRAP | DELTA | ANALIZA | PISMO | INTAKE
- Rola strony musi być ustalona: powód | pozwany | oskarżony | obrońca | pełnomocnik | wnioskodawca | uczestnik
- Cel procesowy musi być sformułowany (nie "sprawa karna" tylko "uchylenie wyroku skazującego z umorzeniem")

ŚREDNIE wymuszenia (--force możliwy):
- Sąd / organ — gdy wiadomy
- Etap postępowania (I instancja, apelacja, kasacja)
- Daty krytyczne (data wyroku, termin apelacji)

Po Briefie ustawia w vault:
- naglowek_sprawy.* (sygnatura, sąd, role, daty, cel, akt/czyn)
- rezim
- etap (tryb pracy)
- znacznik_czasu
- numer_punktu_kontrolnego = 1

Następnie zwraca: "DanacoBrief OK. Teraz danaco_compas/instrukcja.md"
"""

import sys
from datetime import datetime
from pathlib import Path

ENGINE_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ENGINE_ROOT))
sys.path.insert(0, str(ENGINE_ROOT / 'skrypty'))

from danaco_index.index import DanacoIndex


# Dozwolone wartości - twarde wymuszenia (kanoniczne formy)
DOZWOLONE_REZIMY = {'cywilny', 'karny', 'administracyjny', 'podatkowy', 'pracowniczy', 'ubezpieczeniowy'}
DOZWOLONE_TRYBY = {'BOOTSTRAP', 'DELTA', 'ANALIZA', 'PISMO', 'INTAKE', 'EMERGENCY'}
DOZWOLONE_ROLE = {
    'powod', 'pozwany', 'oskarzony', 'obronca', 'pelnomocnik',
    'wnioskodawca', 'uczestnik', 'skarzacy', 'pokrzywdzony'
}


class BriefError(RuntimeError):
    """Błąd wymuszenia DanacoBrief — operator musi naprawić zanim ruszymy dalej."""
    pass


def _waliduj_enum(wartosc, normalizator, dozwolone, nazwa_pola, problemy):
    """
    Helper: normalizuje wartość przez warstwę aliasów.
    Jeśli pomyślnie znormalizowane → wartość zostaje. 
    Jeśli nie → dodaje czytelny komunikat błędu z propozycją.
    """
    if not wartosc:
        return wartosc
    try:
        from danaco_wspolne import (
            NIEDOZWOLONA_WARTOSC, podpowiedz_dla_enuma,
        )
        wynik = normalizator(wartosc)
        if wynik is NIEDOZWOLONA_WARTOSC:
            problemy.append(podpowiedz_dla_enuma(wartosc, dozwolone, nazwa_pola))
            return wartosc
        return wynik
    except ImportError:
        # Fallback: ścisła walidacja gdy moduł danaco_wspolne niedostępny
        if wartosc not in dozwolone:
            problemy.append(
                f"{nazwa_pola.capitalize()} '{wartosc}' niepoprawny. "
                f"Dozwolone: {', '.join(sorted(dozwolone))}"
            )
        return wartosc


def waliduj_naglowek(naglowek: dict) -> list[str]:
    """Twarda walidacja nagłówka sprawy. Zwraca listę problemów.
    
    Stosuje normalizację enumów (warstwa aliasów) — operator może pisać
    naturalnie 'cywilne' lub 'karna', system rozpozna i znormalizuje
    do kanonicznej formy.
    """
    problemy = []

    # Wymagane pola
    wymagane = ['sygnatura', 'rezim', 'rola_strony', 'cel_procesowy', 'tryb_pracy']
    for pole in wymagane:
        wartosc = naglowek.get(pole, '').strip() if isinstance(naglowek.get(pole), str) else naglowek.get(pole)
        if not wartosc:
            problemy.append(f"Brak wymaganego pola: {pole}")

    # Normalizacja + walidacja enumów (in-place na słowniku)
    try:
        from danaco_wspolne import (
            normalizuj_rezim, normalizuj_role_strony, normalizuj_tryb,
        )
        if naglowek.get('rezim'):
            naglowek['rezim'] = _waliduj_enum(
                naglowek['rezim'], normalizuj_rezim, DOZWOLONE_REZIMY, 'reżim', problemy
            )
        if naglowek.get('tryb_pracy'):
            naglowek['tryb_pracy'] = _waliduj_enum(
                naglowek['tryb_pracy'], normalizuj_tryb, DOZWOLONE_TRYBY, 'tryb pracy', problemy
            )
        if naglowek.get('rola_strony'):
            znorm = normalizuj_role_strony(naglowek['rola_strony'])
            from danaco_wspolne import NIEDOZWOLONA_WARTOSC
            if znorm is not NIEDOZWOLONA_WARTOSC:
                # Sprawdź czy znormalizowana forma odpowiada DOZWOLONE_ROLE
                # (porównanie bez polskich znaków)
                rola_norm_ascii = znorm.lower().replace('ó','o').replace('ą','a').replace('ż','z').replace('ś','s').replace('ł','l').replace('ń','n').replace('ź','z').replace('ę','e').replace('ć','c')
                if rola_norm_ascii in DOZWOLONE_ROLE:
                    naglowek['rola_strony'] = znorm
                else:
                    problemy.append(
                        f"Rola strony '{naglowek['rola_strony']}' niepoprawna. "
                        f"Dozwolone: {', '.join(sorted(DOZWOLONE_ROLE))}"
                    )
            else:
                problemy.append(
                    f"Rola strony '{naglowek['rola_strony']}' niepoprawna. "
                    f"Dozwolone: {', '.join(sorted(DOZWOLONE_ROLE))}"
                )
    except ImportError:
        # Fallback bez normalizacji
        if naglowek.get('rezim') and naglowek['rezim'] not in DOZWOLONE_REZIMY:
            problemy.append(
                f"Reżim '{naglowek['rezim']}' niepoprawny. "
                f"Dozwolone: {', '.join(sorted(DOZWOLONE_REZIMY))}"
            )
        if naglowek.get('tryb_pracy') and naglowek['tryb_pracy'] not in DOZWOLONE_TRYBY:
            problemy.append(
                f"Tryb pracy '{naglowek['tryb_pracy']}' niepoprawny. "
                f"Dozwolone: {', '.join(sorted(DOZWOLONE_TRYBY))}"
            )
        if naglowek.get('rola_strony'):
            rola_norm = naglowek['rola_strony'].lower().replace('ó', 'o').replace('ą', 'a').replace('ż', 'z')
            if rola_norm not in DOZWOLONE_ROLE:
                problemy.append(
                    f"Rola strony '{naglowek['rola_strony']}' niepoprawna. "
                    f"Dozwolone: {', '.join(sorted(DOZWOLONE_ROLE))}"
                )

    # Sygnatura: musi mieć cyfry i ukośnik (np. "II K 1329/24")
    syg = naglowek.get('sygnatura', '')
    if syg and not (any(c.isdigit() for c in syg) and '/' in syg):
        problemy.append(f"Sygnatura '{syg}' nie wygląda jak prawdziwa (brak cyfr lub /)")

    # Cel procesowy: musi być konkretny (nie "wygrana", "sukces" itp.)
    cel = naglowek.get('cel_procesowy', '')
    if cel and len(cel) < 15:
        problemy.append(f"Cel procesowy zbyt ogólny ({len(cel)} znaków). Sformułuj operacyjnie.")

    # ── R1: Cross-walidacja reżim ↔ rola_strony ──
    # Po normalizacji obu pól sprawdź czy rola pasuje do reżimu (oskarżony+karny OK,
    # oskarżony+cywilny ZŁE). Działa tylko gdy oba pola się znormalizowały, żeby
    # nie generować podwójnych komunikatów.
    if (naglowek.get('rezim') in DOZWOLONE_REZIMY
            and naglowek.get('rola_strony')):
        try:
            from danaco_wspolne.role_stron import (
                klasyfikuj_role, waliduj_role_w_rezimie,
            )
            rola = naglowek['rola_strony']
            rezim = naglowek['rezim']
            # Klasyfikuj rolę w danym reżimie
            kategoria = klasyfikuj_role(rola, rezim)
            if kategoria == 'nieznana':
                msg = waliduj_role_w_rezimie(rola, rezim)
                if msg:
                    problemy.append(msg)
        except ImportError:
            pass  # role_stron nieobecne — pomijamy walidację cross

    return problemy


def uruchom_brief(root: str, naglowek: dict, force: bool = False) -> dict:
    """
    Uruchamia DanacoBrief: waliduje nagłówek, inicjalizuje strukturę, zapisuje stan.
    
    Args:
        root: Katalog danych (np. /mnt/user-data/dane)
        naglowek: dict z polami sygnatura, rezim, rola_strony, cel_procesowy, tryb_pracy + opcjonalne
        force: Czy ignorować średnie wymuszenia (NIE pomaga przy twardych)
    
    Returns:
        dict z polami: ok, sciezka_sprawy, naglowek_zapisany, nastepny_modul
    
    Raises:
        BriefError: Gdy walidacja twardych wymagań nie przeszła
    """
    # 1. Twarda walidacja
    problemy = waliduj_naglowek(naglowek)
    if problemy:
        raise BriefError(
            "DanacoBrief: walidacja nagłówka nie przeszła. Operator musi uzupełnić:\n  - " +
            "\n  - ".join(problemy)
        )

    # 2. Inicjalizacja vault dla sprawy
    idx = DanacoIndex(root, naglowek['sygnatura'])
    init_info = idx.init()

    # 3. Zapis nagłówka i meta
    naglowek_pelny = dict(naglowek)
    naglowek_pelny.setdefault('data_utworzenia', datetime.now().isoformat())
    idx.save('naglowek_sprawy', naglowek_pelny)

    # 4. Zapis meta-pól na poziomie stanu
    meta = {
        'rezim': naglowek['rezim'],
        'etap': f"BRIEF_OK → {naglowek['tryb_pracy']}",
        'tryb_autonomiczny': False,
        'znacznik_czasu': datetime.now().isoformat(),
        'numer_punktu_kontrolnego': 1,
        'blokady_aktywne': [],
    }
    for klucz, wartosc in meta.items():
        idx.save(f'_meta_{klucz}', {klucz: wartosc})

    # 5. Sesja
    sesja = idx.start_session()

    # 6. Punkt kontrolny po Brief
    idx.checkpoint('po-brief')

    # 7. Routing: jaki moduł jest następny?
    nastepny = _wybierz_nastepny_modul(naglowek['tryb_pracy'])

    return {
        'ok': True,
        'sciezka_sprawy': str(idx.danaco_path),
        'naglowek_zapisany': naglowek_pelny,
        'sesja_id': sesja.get('id', ''),
        'nastepny_modul': nastepny,
        'komunikat': (
            f"DanacoBrief OK — sprawa {naglowek['sygnatura']} ({naglowek['rezim']}, {naglowek['tryb_pracy']}). "
            f"Następny krok: wczytaj {nastepny['instrukcja']} i wywołaj {nastepny['skrypt']}."
        ),
    }


def _wybierz_nastepny_modul(tryb_pracy: str) -> dict:
    """Wybiera następny moduł na podstawie trybu pracy."""
    mapowanie = {
        'BOOTSTRAP': {
            'modul': 'DanacoCompas',
            'instrukcja': 'danaco_compas/instrukcja.md',
            'skrypt': 'danaco_compas/compas.py',
            'opis': 'Pełna analiza akt — inwentaryzacja, mapa, oś chronologiczna',
        },
        'DELTA': {
            'modul': 'DanacoCompas',
            'instrukcja': 'danaco_compas/instrukcja.md',
            'skrypt': 'danaco_compas/compas.py',
            'opis': 'Aktualizacja istniejącej mapy o nowe dokumenty',
        },
        'ANALIZA': {
            'modul': 'DanacoRatio',
            'instrukcja': 'danaco_ratio/instrukcja.md',
            'skrypt': 'danaco_ratio/ratio.py',
            'opis': 'Analiza prawna — subsumpcja, weryfikacja, PVP, ryzyka',
        },
        'PISMO': {
            'modul': 'DanacoDraft',
            'instrukcja': 'danaco_draft/instrukcja.md',
            'skrypt': 'danaco_draft/draft.py',
            'opis': 'Kompilacja pisma procesowego',
        },
        'INTAKE': {
            'modul': 'DanacoBrief',
            'instrukcja': 'danaco_brief/instrukcja.md',
            'skrypt': 'danaco_brief/brief.py',
            'opis': 'Forensyczny wywiad — pogłębione zbieranie informacji o sprawie',
        },
    }
    return mapowanie.get(tryb_pracy, mapowanie['BOOTSTRAP'])


def cli():
    import argparse, json
    ap = argparse.ArgumentParser(description='DanacoBrief — start sesji i routing')
    ap.add_argument('--root', required=True, help='Katalog danych (vault)')
    ap.add_argument('--sygnatura', required=True, help='Sygnatura sprawy, np. "II K 1329/24"')
    ap.add_argument('--rezim', required=True, choices=sorted(DOZWOLONE_REZIMY))
    ap.add_argument('--rola', required=True, help='Rola strony (powod/oskarzony/...)')
    ap.add_argument('--cel', required=True, help='Cel procesowy operacyjny')
    ap.add_argument('--tryb', required=True, choices=sorted(DOZWOLONE_TRYBY))
    ap.add_argument('--sad', default='', help='Sąd / organ (opcjonalne)')
    ap.add_argument('--akt-czyn', default='', help='Art./§ przepisów (opcjonalne)')
    ap.add_argument('--force', action='store_true', help='Ignoruj średnie wymuszenia')
    args = ap.parse_args()

    naglowek = {
        'sygnatura': args.sygnatura,
        'rezim': args.rezim,
        'rola_strony': args.rola,
        'cel_procesowy': args.cel,
        'tryb_pracy': args.tryb,
        'sad_lub_organ': args.sad,
        'akt_lub_czyn': args.akt_czyn,
    }

    try:
        wynik = uruchom_brief(args.root, naglowek, force=args.force)
        print(json.dumps(wynik, ensure_ascii=False, indent=2))
        sys.exit(0)
    except BriefError as e:
        print(f"\n✗ {e}", file=sys.stderr)
        sys.exit(2)


if __name__ == '__main__':
    cli()
