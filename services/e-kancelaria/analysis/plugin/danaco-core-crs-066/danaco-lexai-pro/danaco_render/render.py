#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DanacoRender — adaptacja raportu audytowego dla różnych odbiorców (R6).

Trzy widoki:
- `render_dla_kancelarii(raport)` — pełny widok dla pełnomocnika/zespołu kancelarii
  (wszystkie pola, terminologia procesowa, kontrargumenty, PVP)
- `render_dla_klienta(raport)` — uproszczony widok dla klienta:
  - filtr terminologii: PVP/strategia/hedge/kontrargument → nieuwidocznione
  - tylko ocena ogólna, najważniejsze argumenty, terminy do działania
  - tonalność wyjaśniająca (bez profesjonalnego żargonu)
- `render_dla_sadu(raport)` — wersja tylko-faktyczna do akt:
  - bez ocen procentowych, kontrargumentów, ryzyk
  - tylko gates (pass/fail), lista kontrolna, podpis pełnomocnika

API:
    from danaco_render.render import render_dla_klienta, render_dla_kancelarii, render_dla_sadu

Każda funkcja zwraca dict zgodny ze strukturą `audit_report` z R5, ale po
filtracji. Renderery MD/HTML z R5 mogą działać na nim bez zmian.

Uwaga (R6 — niska decyzja produktowa):
- Moduł zwraca strukturę i dwa rendery (md + html). Pliki PDF e-kancelaria.app
  (raport i pismo) tworzy wyłącznie generator PDF (services/e-kancelaria/pdf-generator).
"""

from __future__ import annotations
from typing import Iterable
import re


# ───────────────────────────────────────────────────────────────────────────
# Słowa zakazane dla widoku klient — żargon procesowy
# ───────────────────────────────────────────────────────────────────────────

ZAKAZANE_TERMINY_KLIENT = {
    'pvp', 'plan przewagi', 'strategia',
    'hedge', 'hedging', 'hedgingowy',
    'kontrargument', 'kontrargumenty',
    'subsumpcja', 'subsumpcje', 'subsumptywny',
    'inferencja', 'premisa', 'konkluzja prawna',
    'ratio', 'compas', 'audit',
    'macierz ryzyka', 'profil ryzyka',
    'pewność %', 'pewnosc_pct',
}


def _filtruj_terminy(text: str, zakazane: Iterable[str]) -> str:
    """Zamienia zakazane terminy na bardziej ludzki ekwiwalent."""
    if not text:
        return ''
    mapowanie = {
        r'\bPVP\b': 'wariant strategiczny',
        r'\bsubsumpcj\w*': 'analizę prawną',
        r'\bkontrargument\w*': 'kontrargument przeciwnika',
        r'\bhedging\w*': 'osłabienie',
        r'\bratio\b': 'analiza',
        r'\bratio': 'analiza',
        r'\bcompas\b': 'mapowanie akt',
        r'\bcompas': 'mapowanie akt',
    }
    for wzorzec, zamiennik in mapowanie.items():
        text = re.sub(wzorzec, zamiennik, text, flags=re.IGNORECASE)
    return text


# ───────────────────────────────────────────────────────────────────────────
# Render dla pełnomocnika/kancelarii — pełny widok
# ───────────────────────────────────────────────────────────────────────────

def render_dla_kancelarii(raport: dict) -> dict:
    """Pełny widok — kopia raportu bez modyfikacji.

    Pole `_audience` ustawione na 'kancelaria' dla informacji.
    """
    out = dict(raport)
    out['_audience'] = 'kancelaria'
    out['_widok_opis'] = ('Widok pełny — dla pełnomocnika i zespołu kancelarii. '
                          'Zawiera wszystkie analizy, oceny, kontrargumenty.')
    return out


# ───────────────────────────────────────────────────────────────────────────
# Render dla klienta — uproszczony, bez żargonu
# ───────────────────────────────────────────────────────────────────────────

def render_dla_klienta(raport: dict) -> dict:
    """
    Uproszczony widok dla klienta indywidualnego.

    Usuwa:
    - pewność %  → zamiast tego: 'mocna sprawa' / 'sprawa wymaga uwagi' / 'trudna sprawa'
    - PVP, strategia, hedging, kontrargumenty
    - ryzyka procesowe (zostawione bez rzucania klientowi)

    Zostawia:
    - ocena ogólna (zielony/żółty/czerwony)
    - najważniejsze argumenty (uproszczone)
    - co wymaga ręcznej weryfikacji ze strony klienta (np. dokumenty, daty)
    - kluczowe terminy i daty
    """
    ocena = raport.get('ocena_ogolna', '')
    pewnosc = raport.get('pewnosc_pct', 0)

    # Mapuj pewność na komunikat
    if pewnosc >= 85:
        komunikat_pewnosci = 'Sprawa jest mocno udokumentowana.'
    elif pewnosc >= 70:
        komunikat_pewnosci = 'Sprawa wymaga jeszcze uzupełnień.'
    elif pewnosc >= 50:
        komunikat_pewnosci = 'Pojawiają się istotne ryzyka procesowe.'
    else:
        komunikat_pewnosci = 'Sprawa jest trudna — proszę o spotkanie strategiczne.'

    # Najmocniejszy argument (uproszczony)
    nm = raport.get('najmocniejszy_argument', {}) or {}
    nm_klient = {}
    if nm.get('tresc'):
        nm_klient = {
            'tresc': _filtruj_terminy(nm['tresc'], ZAKAZANE_TERMINY_KLIENT),
            'znaczenie': ('To jest najmocniejszy punkt naszego stanowiska '
                          'w sprawie.'),
        }

    out = {
        '_audience': 'klient',
        '_widok_opis': ('Widok dla klienta — uproszczony, bez żargonu '
                        'procesowego.'),
        'sygnatura': raport.get('sygnatura', ''),
        'rezim': raport.get('rezim', ''),
        'profil_pisma': _filtruj_terminy(
            raport.get('profil_pisma', ''),
            ZAKAZANE_TERMINY_KLIENT,
        ),
        'data_audytu': raport.get('data_audytu', ''),
        'ocena_ogolna': ocena,
        'komunikat_pewnosci': komunikat_pewnosci,
        # Kontrole — tylko sumarycznie
        'sprawdzenia_pomyslnie': sum(1 for g in raport.get('gates', [])
                                       if g.get('status') == 'PASS'),
        'sprawdzenia_lacznie': len(raport.get('gates', [])),
        'najwazniejszy_argument_dla_klienta': nm_klient,
        # Co klient powinien zrobić
        'co_wymaga_dzialania_klienta': raport.get(
            'co_wymaga_recznej_weryfikacji_pelnomocnika', []),
    }

    # Ostrzeżenia tylko gdy są krytyczne
    if raport.get('lista_blokad'):
        out['ostrzezenia'] = [
            'Sprawa wymaga pilnych ustaleń — proszę o jak najszybsze spotkanie.'
        ]

    return out


# ───────────────────────────────────────────────────────────────────────────
# Render dla sądu — tylko-fakty
# ───────────────────────────────────────────────────────────────────────────

def render_dla_sadu(raport: dict) -> dict:
    """
    Wersja "do akt" — bez ocen procentowych, ryzyk, kontrargumentów.

    Zawiera:
    - sygnatura
    - reżim, profil pisma
    - data audytu
    - liczba kontroli pass/fail
    - lista kontrolna (pass/N)
    - bez statusów ŻÓŁTY/CZERWONY (sąd nie chce widzieć ostrzeżeń)
    """
    gates = raport.get('gates', [])
    pass_g = sum(1 for g in gates if g.get('status') == 'PASS')

    return {
        '_audience': 'sad',
        '_widok_opis': ('Widok dla sądu — tylko fakty, bez ocen ryzyka. '
                        'Nadaje się do dołączenia do akt jako oświadczenie '
                        'o jakości pisma.'),
        'sygnatura': raport.get('sygnatura', ''),
        'rezim': raport.get('rezim', ''),
        'profil_pisma': raport.get('profil_pisma', ''),
        'data_audytu': raport.get('data_audytu', ''),
        # Brak ocena_ogolna, pewnosc_pct, kontrargumenty
        'kontrola_jakosci': {
            'kontroli_lacznie': len(gates),
            'kontroli_pass': pass_g,
            'lista_kontrolna_pass': raport.get('lista_kontrolna', {}).get('pass', 0),
            'lista_kontrolna_lacznie': raport.get('lista_kontrolna', {}).get('liczba_punktow', 0),
        },
        'oswiadczenie_pelnomocnika': (
            'Pismo zostało zaudytowane przy użyciu systemu Danaco Core CRS. '
            'Pełna dokumentacja kontroli jakości znajduje się w aktach kancelaryjnych.'
        ),
    }


# ───────────────────────────────────────────────────────────────────────────
# CLI
# ───────────────────────────────────────────────────────────────────────────

def cli():
    import argparse
    import json
    import sys
    from pathlib import Path

    ap = argparse.ArgumentParser(description='DanacoRender — adaptuj raport audytowy '
                                              'dla różnych odbiorców (R6)')
    ap.add_argument('--raport-json', required=True,
                    help='Ścieżka do audit_report.json (z R5)')
    ap.add_argument('--audience', required=True,
                    choices=['kancelaria', 'klient', 'sad'],
                    help='Odbiorca')
    ap.add_argument('--output', help='Plik docelowy (domyślnie stdout)')
    args = ap.parse_args()

    raport = json.loads(Path(args.raport_json).read_text(encoding='utf-8'))

    rendery = {
        'kancelaria': render_dla_kancelarii,
        'klient': render_dla_klienta,
        'sad': render_dla_sadu,
    }
    wynik = rendery[args.audience](raport)

    output = json.dumps(wynik, ensure_ascii=False, indent=2)
    if args.output:
        Path(args.output).write_text(output, encoding='utf-8')
    else:
        print(output)


if __name__ == '__main__':
    cli()
