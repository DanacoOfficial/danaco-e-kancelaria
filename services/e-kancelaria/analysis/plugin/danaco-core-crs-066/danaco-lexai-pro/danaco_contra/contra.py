#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoContra — czerwony zespół subsumpcji (R2).

Aktywuje się między DanacoRatio a DanacoDraft. Dla każdej subsumpcji
generuje listę kontrargumentów z 6 wymiarów (atak na premise, atak na
inferencję, atak na konkluzję, kontr-przykład, kontr-orzecznictwo,
relewantność).

Hard wymuszenia:
- Każda subsumpcja MUSI mieć ≥ 2 kontrargumenty
- W całej sprawie ≥ 1 kontrargument oznaczony jako siła WYSOKA
- Każdy kontrargument MUSI mieć odpowiedz_taktyczna ≥ 30 znaków

API:
    from danaco_contra.contra import uruchom_contra
    wynik = uruchom_contra(root='/path/to/vault', sygnatura='II K 9999/26')

Output: vault.kontrargumenty = {lista: [...], liczba: N, data_walidacji: ...}
"""

from __future__ import annotations
import sys
from datetime import datetime
from pathlib import Path
from typing import Optional

ENGINE_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ENGINE_ROOT))

from danaco_index.index import DanacoIndex


# 6 wymiarów ataków na subsumpcję
WYMIARY_ATAKU = {
    'PREMISA': 'Atak na premisę faktyczną — kwestionowanie prawdziwości faktu',
    'INFERENCJA': 'Atak na rozumowanie — kwestionowanie wnioskowania z faktów',
    'KONKLUZJA': 'Atak na konkluzję prawną — kwestionowanie subsumpcji',
    'KONTRPRZYKLAD': 'Kontrprzykład — alternatywna interpretacja faktów',
    'KONTRORZECZ': 'Kontr-orzecznictwo — przeciwna linia orzecznicza',
    'RELEWANTNOSC': 'Atak na relewantność — argumentacja niezwiązana z prawem',
}

# Skala siły kontrargumentu
DOZWOLONE_SILY = {'NISKA', 'ŚREDNIA', 'WYSOKA', 'KRYTYCZNA'}

# Hard limity
MIN_KONTRARGUMENTOW_PER_SUBSUMPCJA = 2
MIN_DLUGOSC_ODPOWIEDZI = 30
MIN_DLUGOSC_KONTRARGUMENTU = 50


class ContraError(RuntimeError):
    """Błąd wymuszenia DanacoContra."""
    pass


# ───────────────────────────────────────────────────────────────────────────
# Walidacja pojedynczego kontrargumentu
# ───────────────────────────────────────────────────────────────────────────

def waliduj_kontrargument(k: dict, idx: int = 0) -> list[str]:
    """Zwraca listę problemów (pustą gdy OK)."""
    problemy = []
    p = f"Kontra #{idx}"

    wymiar = (k.get('wymiar') or '').strip().upper()
    if not wymiar:
        problemy.append(f"{p}: brak pola 'wymiar' (jeden z: "
                        f"{sorted(WYMIARY_ATAKU.keys())})")
    elif wymiar not in WYMIARY_ATAKU:
        problemy.append(f"{p}: wymiar '{wymiar}' niedozwolony. Dozwolone: "
                        f"{sorted(WYMIARY_ATAKU.keys())}")

    sila = (k.get('sila') or '').strip().upper()
    if not sila:
        problemy.append(f"{p}: brak pola 'sila' (NISKA/ŚREDNIA/WYSOKA/KRYTYCZNA)")
    elif sila not in DOZWOLONE_SILY:
        # spróbuj normalizacji (śiednia → ŚREDNIA, sredni → ŚREDNIA, etc.)
        sila_n = (sila.replace('Ś', 'S').replace('S', 'Ś')
                       .replace('SR', 'ŚR'))
        if sila_n not in DOZWOLONE_SILY:
            problemy.append(
                f"{p}: siła '{sila}' niedozwolona. Dozwolone: "
                f"{sorted(DOZWOLONE_SILY)}"
            )

    kontrargument = (k.get('kontrargument') or '').strip()
    if len(kontrargument) < MIN_DLUGOSC_KONTRARGUMENTU:
        problemy.append(
            f"{p}: kontrargument za krótki ({len(kontrargument)} znaków, "
            f"wymagane ≥ {MIN_DLUGOSC_KONTRARGUMENTU})"
        )

    odpowiedz = (k.get('odpowiedz_taktyczna') or '').strip()
    if len(odpowiedz) < MIN_DLUGOSC_ODPOWIEDZI:
        problemy.append(
            f"{p}: odpowiedz_taktyczna za krótka ({len(odpowiedz)} znaków, "
            f"wymagane ≥ {MIN_DLUGOSC_ODPOWIEDZI}). Bez odpowiedzi taktycznej "
            f"kontrargument jest tylko wskazaniem ryzyka, nie strategią."
        )

    return problemy


# ───────────────────────────────────────────────────────────────────────────
# Generator szkieletów kontrargumentów
# ───────────────────────────────────────────────────────────────────────────

def szkielet_kontrargumentow(subsumpcja: dict, ile: int = 2) -> list[dict]:
    """
    Generuje szkielet ≥ N kontrargumentów dla danej subsumpcji.

    To są PUSTE szablony — operator wypełnia treścią.
    """
    norma = subsumpcja.get('norma_prawna', '?')
    przedmiot = subsumpcja.get('przedmiot', '?')

    podstawowe = [
        {
            'wymiar': 'PREMISA',
            'kontrargument': f'Czy fakty stanowiące podstawę wnioskowania '
                             f'odnośnie {przedmiot} są w aktach jednoznacznie '
                             f'ustalone? (uzupełnij)',
            'sila': 'ŚREDNIA',
            'odpowiedz_taktyczna': 'Wskazać konkretne dokumenty potwierdzające '
                                     'fakty — minimum 1 RDZEŃ. (uzupełnij)',
            'subsumpcja_id': subsumpcja.get('id', 0),
        },
        {
            'wymiar': 'INFERENCJA',
            'kontrargument': f'Czy z ustalonych faktów rzeczywiście wynika '
                             f'wniosek wymagany przez {norma}? Czy nie ma '
                             f'innej rozsądnej interpretacji? (uzupełnij)',
            'sila': 'ŚREDNIA',
            'odpowiedz_taktyczna': 'Przywołać konkretną linię orzeczniczą SN/SA '
                                     'potwierdzającą zakres normy. (uzupełnij)',
            'subsumpcja_id': subsumpcja.get('id', 0),
        },
    ]

    # Dodatkowe wymiary jeśli wymagane więcej
    dodatkowe = [
        {
            'wymiar': 'KONTRPRZYKLAD',
            'kontrargument': f'Sąd I instancji mógł zinterpretować {przedmiot} '
                             f'inaczej — sprawdź alternatywne ujęcie. (uzupełnij)',
            'sila': 'NISKA',
            'odpowiedz_taktyczna': 'Wykazać, że alternatywna interpretacja jest '
                                     'sprzeczna z literalną wykładnią. (uzupełnij)',
            'subsumpcja_id': subsumpcja.get('id', 0),
        },
        {
            'wymiar': 'KONTRORZECZ',
            'kontrargument': f'Czy istnieje przeciwna linia orzecznicza co '
                             f'do {norma}? (uzupełnij — sprawdź LexNavigator)',
            'sila': 'WYSOKA',
            'odpowiedz_taktyczna': 'Wskazać, że nasza linia jest dominująca '
                                     'lub że okoliczności sprawy odbiegają. (uzupełnij)',
            'subsumpcja_id': subsumpcja.get('id', 0),
        },
    ]

    return (podstawowe + dodatkowe)[:ile]


# ───────────────────────────────────────────────────────────────────────────
# Walidacja całej macierzy
# ───────────────────────────────────────────────────────────────────────────

def identyfikatory_subsumpcji(subsumpcje: list) -> dict:
    """Zapis identyfikatora (numer od 1 albo pole 'id') → numer subsumpcji w vault."""
    mapa = {}
    for i, sub in enumerate(subsumpcje or [], 1):
        mapa[str(i)] = i
        if isinstance(sub, dict) and sub.get('id') not in (None, ''):
            mapa[str(sub['id']).strip()] = i
    return mapa


def waliduj_macierz_kontrargumentow(kontrargumenty: list,
                                       liczba_subsumpcji: int,
                                       subsumpcje: Optional[list] = None) -> list[str]:
    """Waliduje całą listę kontrargumentów i jej pokrycie subsumpcji z vault."""
    problemy = []

    if not kontrargumenty:
        problemy.append("Brak kontrargumentów. Wymagane ≥ 2 per subsumpcja.")
        return problemy

    # Walidacja pojedyncza
    for i, k in enumerate(kontrargumenty, 1):
        problemy.extend(waliduj_kontrargument(k, i))

    # Pokrycie: każdy kontrargument wskazuje istniejącą subsumpcję, każda ma ≥ MIN.
    mapa_id = identyfikatory_subsumpcji(subsumpcje) if subsumpcje is not None else {
        str(i): i for i in range(1, liczba_subsumpcji + 1)}
    pokrycie = {numer: 0 for numer in set(mapa_id.values())}
    for i, k in enumerate(kontrargumenty, 1):
        sid = str(k.get('subsumpcja_id', '')).strip()
        if sid not in mapa_id:
            problemy.append(
                f"Kontrargument #{i}: subsumpcja_id '{sid}' nie wskazuje żadnej subsumpcji "
                f"z vault (dozwolone: {', '.join(sorted(mapa_id, key=str))})."
            )
            continue
        pokrycie[mapa_id[sid]] += 1

    for numer, liczba in sorted(pokrycie.items()):
        if liczba < MIN_KONTRARGUMENTOW_PER_SUBSUMPCJA:
            problemy.append(
                f"Subsumpcja #{numer}: tylko {liczba} kontrargumentów "
                f"(wymagane ≥ {MIN_KONTRARGUMENTOW_PER_SUBSUMPCJA})."
            )

    # ≥ 1 WYSOKA / KRYTYCZNA dla całej sprawy
    silne = [k for k in kontrargumenty
             if (k.get('sila') or '').strip().upper() in ('WYSOKA', 'KRYTYCZNA')]
    if not silne:
        problemy.append(
            "Brak kontrargumentu siły WYSOKA/KRYTYCZNA — w każdej sprawie musi "
            "być ≥ 1 mocny kontrargument zidentyfikowany do strategii."
        )

    return problemy


# ───────────────────────────────────────────────────────────────────────────
# Główne API
# ───────────────────────────────────────────────────────────────────────────

def uruchom_contra(root: str, sygnatura: str,
                    kontrargumenty: Optional[list] = None,
                    autogeneruj: bool = False,
                    force: bool = False) -> dict:
    """
    Uruchamia walidację kontrargumentów dla sprawy.

    Args:
        root, sygnatura: jak w innych modułach
        kontrargumenty: opcjonalnie lista do walidacji (gdy None — z vault)
        autogeneruj: jeśli True i brak kontrargumentów w vault, generuj szkielet
                     dla każdej subsumpcji (operator musi wypełnić)
        force: pomiń ostrzeżenia
    """
    idx = DanacoIndex(root, sygnatura)
    naglowek = idx.load('naglowek_sprawy')
    if not naglowek:
        raise ContraError("DanacoContra: brak nagłówka. Najpierw DanacoBrief.")

    # Wymagamy żeby Ratio było wykonane
    subsumpcje_v = idx.load('subsumpcje')
    subsumpcje = []
    if isinstance(subsumpcje_v, dict):
        subsumpcje = subsumpcje_v.get('lista', [])
    elif isinstance(subsumpcje_v, list):
        subsumpcje = subsumpcje_v

    if not subsumpcje:
        raise ContraError(
            "DanacoContra: brak subsumpcji. Najpierw DanacoRatio."
        )

    # Wczytaj z vault gdy nie podane
    if kontrargumenty is None:
        z_vault = idx.load('kontrargumenty')
        if isinstance(z_vault, dict):
            kontrargumenty = z_vault.get('lista', [])
        elif isinstance(z_vault, list):
            kontrargumenty = z_vault
        else:
            kontrargumenty = []

    # Auto-generacja szkieletu gdy puste i flaga
    if not kontrargumenty and autogeneruj:
        kontrargumenty = []
        for i, sub in enumerate(subsumpcje, 1):
            sub_z_id = dict(sub)
            sub_z_id.setdefault('id', i)
            kontrargumenty.extend(szkielet_kontrargumentow(sub_z_id,
                                                              ile=MIN_KONTRARGUMENTOW_PER_SUBSUMPCJA))

    # Walidacja
    problemy = waliduj_macierz_kontrargumentow(kontrargumenty, len(subsumpcje), subsumpcje)
    mapa_id = identyfikatory_subsumpcji(subsumpcje)
    pokryte = {mapa_id[str(k.get('subsumpcja_id', '')).strip()] for k in kontrargumenty
               if str(k.get('subsumpcja_id', '')).strip() in mapa_id}

    # Normalizacja siły (śiednia → ŚREDNIA itd.)
    for k in kontrargumenty:
        if 'sila' in k:
            k['sila'] = (k['sila'] or '').strip().upper()
        if 'wymiar' in k:
            k['wymiar'] = (k['wymiar'] or '').strip().upper()

    if problemy and not force:
        idx.save('kontrargumenty', {
            'lista': kontrargumenty,
            'liczba': len(kontrargumenty),
            'problemy': problemy,
            'data_walidacji': datetime.now().isoformat(),
        })
        raise ContraError(
            f"DanacoContra: {len(problemy)} błędów walidacji:\n  - "
            + "\n  - ".join(problemy)
        )

    # Statystyki
    stat_per_wymiar = {w: 0 for w in WYMIARY_ATAKU}
    stat_per_sila = {s: 0 for s in DOZWOLONE_SILY}
    for k in kontrargumenty:
        w = k.get('wymiar', '')
        s = k.get('sila', '')
        if w in stat_per_wymiar:
            stat_per_wymiar[w] += 1
        if s in stat_per_sila:
            stat_per_sila[s] += 1

    idx.save('kontrargumenty', {
        'lista': kontrargumenty,
        'liczba': len(kontrargumenty),
        'liczba_subsumpcji': len(subsumpcje),
        'pokrycie_subsumpcji': f"{len(pokryte)}/{len(subsumpcje)}",
        'stat_per_wymiar': stat_per_wymiar,
        'stat_per_sila': stat_per_sila,
        'data_walidacji': datetime.now().isoformat(),
    })

    return {
        'ok': True,
        'sygnatura': sygnatura,
        'liczba_kontrargumentow': len(kontrargumenty),
        'liczba_subsumpcji': len(subsumpcje),
        'pokrycie_subsumpcji': f"{len(pokryte)}/{len(subsumpcje)}",
        'liczba_silnych': stat_per_sila.get('WYSOKA', 0) + stat_per_sila.get('KRYTYCZNA', 0),
        'stat_per_wymiar': stat_per_wymiar,
        'problemy': problemy if force else [],
        'force_uzyty': force,
        'komunikat': (
            f"DanacoContra OK — {len(kontrargumenty)} kontrargumentów "
            f"({stat_per_sila.get('WYSOKA', 0) + stat_per_sila.get('KRYTYCZNA', 0)} "
            f"silnych) dla {len(subsumpcje)} subsumpcji."
        ),
    }


def cli():
    import argparse
    import json
    ap = argparse.ArgumentParser(description='DanacoContra — czerwony zespół')
    ap.add_argument('--root', required=True)
    ap.add_argument('--sygnatura', required=True)
    ap.add_argument('--kontra-json', help='Lista kontrargumentów JSON')
    ap.add_argument('--autogeneruj', action='store_true',
                    help='Wygeneruj szkielet gdy lista pusta')
    ap.add_argument('--force', action='store_true')
    args = ap.parse_args()

    kontry = None
    if args.kontra_json:
        kontry = json.loads(Path(args.kontra_json).read_text(encoding='utf-8'))

    try:
        wynik = uruchom_contra(args.root, args.sygnatura,
                                  kontrargumenty=kontry,
                                  autogeneruj=args.autogeneruj,
                                  force=args.force)
        print(json.dumps(wynik, ensure_ascii=False, indent=2))
    except ContraError as e:
        print(f"BŁĄD: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    cli()
