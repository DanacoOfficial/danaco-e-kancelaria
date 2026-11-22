# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy walidatorów anti-halucynacja v8.3.0 (luki L1, L2, L3, L4).

Pokrywa:
  L1: walidacja istnienia sygnatur orzeczeń w bazie LEX
  L2: deep-lint pisma (markery hipotez, wewnętrzne ID)
  L3: walidacja istnienia przepisów w kodeksach
  L4: walidacja zgodności tezy z bazą (TEZA_NIESPOJNA)
"""
import json
import sys
from pathlib import Path
from unittest.mock import MagicMock

import pytest

# Setup path
ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / 'skrypty'))

from danaco_audit.walidatory_lex import (
    waliduj_orzecznictwo,
    waliduj_przepisy,
    waliduj_pismo_deep,
    walidatory_pelne,
    _parsuj_norme,
    _normalize_sygnatura,
)


# ─── Fakery ───────────────────────────────────────────────────────────────────

class FakeNavigator:
    """Stub LexNavigator do testów."""

    def __init__(self, sygnatury_baza=None, przepisy_baza=None, kodeksy=None,
                 lex_root=None, tryb='pelny'):
        self._sygnatury = sygnatury_baza or {}
        self._przepisy = przepisy_baza or {}
        self._kodeksy = kodeksy or ['KK', 'KPK', 'KC', 'KPC', 'KPA']
        self.lex_root = lex_root or Path('/tmp/fake_lex_root')
        self._tryb = tryb

    def status_baz(self):
        return {'tryb': self._tryb, 'komunikat': 'fake'}

    def lista_kodeksow(self):
        return self._kodeksy

    def pokaz_artykul(self, kodeks, numer):
        return self._przepisy.get((kodeks, numer), '')

    def _wczytaj_indeks(self, nazwa):
        if nazwa == 'orzecznictwo_sygnatury':
            return self._sygnatury
        return {}


class FakeIdx:
    """Stub DanacoIndex do testów."""
    def __init__(self, dane=None):
        self._dane = dane or {}
    def load(self, klucz):
        return self._dane.get(klucz)


# ─── Helpery ──────────────────────────────────────────────────────────────────

def _parser_normy_test(norma, oczekiwany_skrot, oczekiwany_art):
    parsed = _parsuj_norme(norma)
    assert parsed is not None, f"Norma '{norma}' powinna być sparsowana"
    skrot, art = parsed
    assert skrot == oczekiwany_skrot, f"Oczekiwano skrót {oczekiwany_skrot}, got {skrot}"
    assert art == oczekiwany_art, f"Oczekiwano art {oczekiwany_art}, got {art}"


# ═════════════════════════════════════════════════════════════════════════════
# Parser normy
# ═════════════════════════════════════════════════════════════════════════════

class TestParserNormy:

    def test_parsuje_prosty_artykul(self):
        _parser_normy_test('art. 286 k.k.', 'KK', '286')

    def test_parsuje_artykul_z_paragrafem(self):
        _parser_normy_test('art. 286 § 1 k.k.', 'KK', '286 § 1')

    def test_parsuje_kpc(self):
        _parser_normy_test('art. 333 § 1 k.p.c.', 'KPC', '333 § 1')

    def test_parsuje_kpk(self):
        _parser_normy_test('art. 438 pkt 2 k.p.k.', 'KPK', '438 pkt 2')

    def test_zwraca_none_dla_nieparsowalnej(self):
        assert _parsuj_norme('to nie jest przepis') is None
        assert _parsuj_norme('') is None

    def test_normalizuje_sygnature(self):
        assert _normalize_sygnatura('  I  csk  100/2023  ') == 'I CSK 100/2023'
        assert _normalize_sygnatura('II AKa 180/22') == 'II AKA 180/22'


# ═════════════════════════════════════════════════════════════════════════════
# L1 — walidacja istnienia sygnatur
# ═════════════════════════════════════════════════════════════════════════════

class TestWalidacjaOrzecznictwa_L1:

    def test_sygnatura_istnieje_w_bazie_zero_problemow(self):
        nav = FakeNavigator(sygnatury_baza={'II AKa 180/22': ['fake.md']})
        idx = FakeIdx({
            'wzmocnienia': {'lista': [
                {'typ': 'orzeczenie', 'sygnatura': 'II AKa 180/22'}
            ]}
        })
        problemy = waliduj_orzecznictwo(idx, nav)
        # Może być 1 ostrzeżenie o teza_niespojna jeśli teza była, ale tutaj nie ma tezy
        blokady = [p for p in problemy if p['severity'] == 'BLOK']
        assert len(blokady) == 0

    def test_sygnatura_nieistniejaca_zwraca_ostrzezenie_bez_blokady(self):
        nav = FakeNavigator(sygnatury_baza={'II AKa 180/22': ['fake.md']})
        idx = FakeIdx({
            'wzmocnienia': {'lista': [
                {'typ': 'orzeczenie', 'sygnatura': 'I CSK 99999/2050'}
            ]}
        })
        problemy = waliduj_orzecznictwo(idx, nav)
        # Sygnatura spoza bazy nigdy nie blokuje (decyzja właściciela 08.10.2026).
        assert [p for p in problemy if p['severity'] == 'BLOK'] == []
        assert len(problemy) == 1
        assert problemy[0]['severity'] == 'OSTRZ'
        assert problemy[0]['kod'] == 'NOT_FOUND'
        assert 'I CSK 99999/2050' in problemy[0]['sygnatura']
        assert 'weryfikacji' in problemy[0]['opis'].lower()

    def test_sygnatura_w_subsumpcji_walidowana(self):
        nav = FakeNavigator(sygnatury_baza={'II AKa 180/22': ['fake.md']})
        idx = FakeIdx({
            'subsumpcje': {'lista': [
                {'norma_prawna': 'art. 286 k.k.',
                 'cytowane_orzeczenia': [
                     {'sygnatura': 'I CSK 99999/2050'}
                 ]}
            ]}
        })
        problemy = waliduj_orzecznictwo(idx, nav)
        not_found = [p for p in problemy if p['kod'] == 'NOT_FOUND']
        assert len(not_found) == 1
        assert 'subsumpcja' in not_found[0]['kontekst']

    def test_sygnatura_w_rejestrze_argumentow_walidowana(self):
        nav = FakeNavigator(sygnatury_baza={})
        idx = FakeIdx({
            'rejestr_argumentow': {'lista': [
                {'lex_support': [{'sygnatura': 'WYMYŚLONA SYG 1/99'}]}
            ]}
        })
        problemy = waliduj_orzecznictwo(idx, nav)
        not_found = [p for p in problemy if p['kod'] == 'NOT_FOUND']
        assert len(not_found) == 1

    def test_pusty_index_subsumpcji_zwraca_pusto(self):
        nav = FakeNavigator(sygnatury_baza={'II AKa 180/22': ['fake.md']})
        idx = FakeIdx({})
        problemy = waliduj_orzecznictwo(idx, nav)
        assert problemy == []

    def test_brak_baz_blokuje_bez_zapasu(self):
        nav = FakeNavigator(tryb='brak_baz')
        idx = FakeIdx({'wzmocnienia': {'lista': [
            {'typ': 'orzeczenie', 'sygnatura': 'I CSK 1/23'}
        ]}})
        problemy = waliduj_orzecznictwo(idx, nav)
        assert len(problemy) == 1
        assert problemy[0]['severity'] == 'BLOK'
        assert problemy[0]['kod'] == 'LEX_NIEDOSTEPNA'

    def test_dwie_sygnatury_zle_dwa_ostrzezenia(self):
        nav = FakeNavigator(sygnatury_baza={'OK SYG 1/22': ['ok.md']})
        idx = FakeIdx({
            'wzmocnienia': {'lista': [
                {'typ': 'orzeczenie', 'sygnatura': 'OK SYG 1/22'},
                {'typ': 'orzeczenie', 'sygnatura': 'BAD SYG 1/22'},
                {'typ': 'orzeczenie', 'sygnatura': 'BAD SYG 2/22'},
            ]}
        })
        problemy = waliduj_orzecznictwo(idx, nav)
        not_found = [p for p in problemy if p['kod'] == 'NOT_FOUND']
        assert len(not_found) == 2
        assert all(p['severity'] == 'OSTRZ' for p in not_found)


# ═════════════════════════════════════════════════════════════════════════════
# L4 — walidacja zgodności tezy
# ═════════════════════════════════════════════════════════════════════════════

class TestWalidacjaTezy_L4:

    def test_teza_pasuje_do_pliku_md_zero_ostrzezen(self, tmp_path):
        # Stwórz fake plik MD z fragmentem tezy
        bazy_dir = tmp_path / 'orzecznictwo'
        bazy_dir.mkdir(parents=True)
        fake_file = bazy_dir / 'fake.md'
        fake_file.write_text(
            '---\nsygnatura: II AKa 180/22\n---\n\n# II AKa 180/22\n\n'
            'Sąd Apelacyjny stwierdził, że kwalifikacja kradzieży za pomocą karty zbliżeniowej '
            'wymaga ustalenia rzeczywistego dostępu sprawcy do mienia.',
            encoding='utf-8'
        )

        nav = FakeNavigator(
            sygnatury_baza={'II AKa 180/22': ['fake.md']},
            lex_root=tmp_path
        )
        idx = FakeIdx({
            'wzmocnienia': {'lista': [
                {'typ': 'orzeczenie', 'sygnatura': 'II AKa 180/22',
                 'teza': 'kwalifikacja kradzieży za pomocą karty zbliżeniowej wymaga'}
            ]}
        })
        problemy = waliduj_orzecznictwo(idx, nav)
        teza_problems = [p for p in problemy if p['kod'] == 'TEZA_NIESPOJNA']
        assert len(teza_problems) == 0

    def test_teza_NIE_pasuje_do_pliku_md_zwraca_ostrzezenie(self, tmp_path):
        bazy_dir = tmp_path / 'orzecznictwo'
        bazy_dir.mkdir(parents=True)
        fake_file = bazy_dir / 'fake.md'
        fake_file.write_text(
            '---\nsygnatura: II AKa 180/22\n---\n\n# Tytuł\n\nTu jest jakiś tekst orzeczenia.',
            encoding='utf-8'
        )

        nav = FakeNavigator(
            sygnatury_baza={'II AKa 180/22': ['fake.md']},
            lex_root=tmp_path
        )
        idx = FakeIdx({
            'wzmocnienia': {'lista': [
                {'typ': 'orzeczenie', 'sygnatura': 'II AKa 180/22',
                 'teza': 'całkowicie inny i wymyślony fragment tezy który nie istnieje w bazie'}
            ]}
        })
        problemy = waliduj_orzecznictwo(idx, nav)
        teza_problems = [p for p in problemy if p['kod'] == 'TEZA_NIESPOJNA']
        assert len(teza_problems) == 1
        assert teza_problems[0]['severity'] == 'OSTRZ'

    def test_krotka_teza_nie_walidowana(self, tmp_path):
        # Tezy krótsze niż 30 znaków pomijane (mogą być slogany / skróty)
        nav = FakeNavigator(
            sygnatury_baza={'II AKa 180/22': ['fake.md']},
            lex_root=tmp_path
        )
        idx = FakeIdx({
            'wzmocnienia': {'lista': [
                {'typ': 'orzeczenie', 'sygnatura': 'II AKa 180/22',
                 'teza': 'kradzież z karty'}  # 16 znaków
            ]}
        })
        problemy = waliduj_orzecznictwo(idx, nav)
        teza_problems = [p for p in problemy if p['kod'] == 'TEZA_NIESPOJNA']
        assert len(teza_problems) == 0


# ═════════════════════════════════════════════════════════════════════════════
# L3 — walidacja istnienia przepisów
# ═════════════════════════════════════════════════════════════════════════════

class TestWalidacjaPrzepisow_L3:

    def test_przepis_istnieje_zero_problemow(self):
        nav = FakeNavigator(
            kodeksy=['KK'],
            przepisy_baza={('KK', '286 § 1'): 'Kto, w celu osiągnięcia korzyści majątkowej...'}
        )
        idx = FakeIdx({
            'subsumpcje': {'lista': [
                {'norma_prawna': 'art. 286 § 1 k.k.'}
            ]}
        })
        problemy = waliduj_przepisy(idx, nav)
        blokady = [p for p in problemy if p['severity'] == 'BLOK']
        assert len(blokady) == 0

    def test_przepis_nieistniejacy_zwraca_blokade(self):
        nav = FakeNavigator(
            kodeksy=['KPC'],
            przepisy_baza={}  # żadnego artykułu w bazie
        )
        idx = FakeIdx({
            'subsumpcje': {'lista': [
                {'norma_prawna': 'art. 999 k.p.c.'}
            ]}
        })
        problemy = waliduj_przepisy(idx, nav)
        blokady = [p for p in problemy if p['severity'] == 'BLOK']
        assert len(blokady) == 1
        assert blokady[0]['kod'] == 'NORMA_NOT_FOUND'
        assert 'art. 999' in blokady[0]['norma'].lower() or '999' in blokady[0]['opis']

    def test_kodeks_nieznany_zwraca_ostrzezenie(self):
        nav = FakeNavigator(kodeksy=['KK', 'KPC'])
        idx = FakeIdx({
            'subsumpcje': {'lista': [
                {'norma_prawna': 'art. 1 k.k.s.'}  # KKS nie ma w bazie
            ]}
        })
        problemy = waliduj_przepisy(idx, nav)
        kn = [p for p in problemy if p['kod'] == 'KODEKS_NIEZNANY']
        assert len(kn) == 1

    def test_norma_nieparsowalna_zwraca_ostrzezenie(self):
        nav = FakeNavigator(kodeksy=['KK'])
        idx = FakeIdx({
            'subsumpcje': {'lista': [
                {'norma_prawna': 'jakiś dziwny tekst bez art.'}
            ]}
        })
        problemy = waliduj_przepisy(idx, nav)
        np = [p for p in problemy if p['kod'] == 'NIEPARSOWALNA']
        assert len(np) == 1


# ═════════════════════════════════════════════════════════════════════════════
# L2 — deep-lint pisma
# ═════════════════════════════════════════════════════════════════════════════

class TestDeepLintPisma_L2:

    def test_marker_hipotezy_w_pismie_blokuje(self):
        idx = FakeIdx({
            'draft_pisma': {
                'uzasadnienie': [{'tytul': 'A',
                                  'tresc': 'Tu jest treść z markerem HIPOTEZA_ORZECZNICZA do weryfikacji.'}]
            }
        })
        problemy = waliduj_pismo_deep(idx)
        blokady = [p for p in problemy if p['severity'] == 'BLOK']
        assert len(blokady) >= 1
        assert any('HIPOTEZA' in p['kod'] or 'hipoteza' in p['opis'].lower() for p in blokady)

    def test_marker_wewnetrzny_D001_blokuje(self):
        idx = FakeIdx({
            'draft_pisma': {
                'uzasadnienie': [{'tytul': 'A',
                                  'tresc': 'Strona przedstawiła D001 jako dowód.'}]
            }
        })
        problemy = waliduj_pismo_deep(idx)
        blokady = [p for p in problemy if p['severity'] == 'BLOK']
        assert any('DOC_ID' in p['kod'].upper() or 'D001' in p['opis'] for p in blokady)

    def test_pismo_czyste_bez_markerow_zero_blokad(self):
        idx = FakeIdx({
            'draft_pisma': {
                'komparycja': {'oznaczenie_sadu': 'Sąd Okręgowy w Cieszynie',
                               'sygnatura': 'I C 1/26'},
                'petitum': ['1. Zmienić wyrok'],
                'uzasadnienie': [{'tytul': 'Stan faktyczny',
                                  'tresc': 'W dniu 1 stycznia 2026 roku doszło do zdarzenia. '
                                           'Sąd ustalił następujące fakty...'}]
            }
        })
        problemy = waliduj_pismo_deep(idx)
        blokady = [p for p in problemy if p['severity'] == 'BLOK']
        assert len(blokady) == 0

    def test_brak_drafta_zwraca_ostrzezenie(self):
        idx = FakeIdx({})
        problemy = waliduj_pismo_deep(idx)
        assert len(problemy) == 1
        assert problemy[0]['severity'] == 'OSTRZ'
        assert problemy[0]['kod'] == 'NO_DRAFT'


# ═════════════════════════════════════════════════════════════════════════════
# Integracja - wrapper walidatory_pelne
# ═════════════════════════════════════════════════════════════════════════════

class TestWrapperWalidatoryPelne:

    def test_wrapper_zwraca_strukture(self):
        nav = FakeNavigator(sygnatury_baza={})
        idx = FakeIdx({})
        wynik = walidatory_pelne(idx, nav)
        assert 'orzecznictwo' in wynik
        assert 'przepisy' in wynik
        assert 'pismo' in wynik
        assert 'blokady' in wynik
        assert 'ostrzezenia' in wynik

    def test_wrapper_zlicza_blokady(self):
        nav = FakeNavigator(sygnatury_baza={'OK 1/22': ['ok.md']}, kodeksy=['KK'])
        idx = FakeIdx({
            'wzmocnienia': {'lista': [
                {'typ': 'orzeczenie', 'sygnatura': 'BAD 999/99'}  # → ostrzeżenie, nie blokada
            ]},
            'subsumpcje': {'lista': [
                {'norma_prawna': 'art. 999 k.k.'}  # → 1 blokada (norma nie istnieje)
            ]},
            'draft_pisma': {
                'uzasadnienie': [{'tytul': 'A',
                                  'tresc': 'HIPOTEZA_ORZECZNICZA do weryfikacji'}]  # → 1 blokada
            }
        })
        wynik = walidatory_pelne(idx, nav)
        assert wynik['blokady'] >= 2
        assert [p['severity'] for p in wynik['orzecznictwo'] if p['kod'] == 'NOT_FOUND'] == ['OSTRZ']
        assert wynik['ostrzezenia'] >= 1
