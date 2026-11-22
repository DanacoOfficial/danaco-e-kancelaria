# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy LEX_TRACE — obserwowalność cytowań (Sesja S3, Danaco LexAI Pro 8.3.4).

Pokrywa:
- LexNavigator.trace[] — automatyczny zapis wywołań
- get_trace, reset_trace, trace_zawiera
- waliduj_lex_trace — walidator audytowy w Gate 3
"""

import sys
from pathlib import Path
from unittest.mock import MagicMock

import pytest

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))


# ─── LexNavigator.trace ──────────────────────────────────────────────────────

class TestNavigatorTrace:
    """Trace automatycznie loguje wywołania kluczowych metod."""

    def test_S3_01_trace_pusty_po_inicjalizacji(self):
        from danaco_lex.navigator import LexNavigator
        nav = LexNavigator()
        assert nav.get_trace() == []

    def test_S3_02_pokaz_artykul_zapisuje_trace(self):
        from danaco_lex.navigator import LexNavigator
        nav = LexNavigator()
        nav.pokaz_artykul('KK', '286')
        trace = nav.get_trace()
        assert len(trace) == 1
        assert trace[0]['metoda'] == 'pokaz_artykul'
        assert trace[0]['args'] == 'KK:286'
        assert 'OK:' in trace[0]['wynik_summary']

    def test_S3_03_pokaz_artykul_nieistniejacy_zapisuje_NOT_FOUND(self):
        from danaco_lex.navigator import LexNavigator
        nav = LexNavigator()
        nav.pokaz_artykul('KK', '99999')
        trace = nav.get_trace()
        assert any('NOT_FOUND' in w['wynik_summary'] for w in trace)

    def test_S3_04_znajdz_orzeczenia_zapisuje_trace(self):
        from danaco_lex.navigator import LexNavigator
        nav = LexNavigator()
        nav.znajdz_orzeczenia_dla_przepisu('art. 286 § 1 k.k.')
        trace = nav.get_trace()
        # Powinien być wpis o znajdz_orzeczenia
        wpisy_znajdz = [w for w in trace if w['metoda'] == 'znajdz_orzeczenia_dla_przepisu']
        assert len(wpisy_znajdz) == 1
        assert 'art. 286' in wpisy_znajdz[0]['args']

    def test_S3_05_wzmocnij_zapisuje_szczegoly(self):
        from danaco_lex.navigator import LexNavigator
        nav = LexNavigator()
        wynik = nav.wzmocnij('art. 286 § 1 k.k.', max_orzeczen=3)
        trace = nav.get_trace()

        # Powinien być wpis sumaryczny + per orzeczenie
        wzmocnij_summary = [w for w in trace if w['metoda'] == 'wzmocnij']
        assert len(wzmocnij_summary) == 1

        # Per zwrócone orzeczenie — szczegółowy wpis
        if wynik:
            wzmocnij_orzeczenia = [w for w in trace if w['metoda'] == 'wzmocnij.orzeczenie']
            assert len(wzmocnij_orzeczenia) == sum(1 for r in wynik if r.get('typ') == 'orzeczenie')

    def test_S3_06_reset_trace(self):
        from danaco_lex.navigator import LexNavigator
        nav = LexNavigator()
        nav.pokaz_artykul('KK', '286')
        assert len(nav.get_trace()) == 1
        nav.reset_trace()
        assert nav.get_trace() == []

    def test_S3_07_trace_zawiera_filtr(self):
        from danaco_lex.navigator import LexNavigator
        nav = LexNavigator()
        nav.pokaz_artykul('KK', '286')
        nav.pokaz_artykul('KPC', '233')

        assert nav.trace_zawiera(metoda='pokaz_artykul')
        assert nav.trace_zawiera(args_substring='KK:286')
        assert nav.trace_zawiera(args_substring='KPC:233')
        assert not nav.trace_zawiera(metoda='pokaz_artykul', args_substring='KKW:1')


# ─── waliduj_lex_trace ───────────────────────────────────────────────────────

class TestWalidatorLexTrace:
    """Walidator audytowy sprawdzający spójność trace z cytowaniami w piśmie."""

    def _mock_idx_z_pismem(self, tresc_uzasadnienia: str):
        """Mock DanacoIndex z draft_pisma."""
        idx = MagicMock()
        idx.load.return_value = {
            'uzasadnienie': [{'tytul': 'I.', 'tresc': tresc_uzasadnienia}],
            'petitum': [],
        }
        return idx

    def test_S3_08_trace_pusty_zwraca_ostrzezenie(self):
        from danaco_audit.walidatory_lex import waliduj_lex_trace
        from danaco_lex.navigator import LexNavigator

        nav = LexNavigator()  # trace pusty
        idx = self._mock_idx_z_pismem('Sąd naruszył art. 233 k.p.c.')

        problemy = waliduj_lex_trace(idx, nav)
        assert any(p.get('kod') == 'TRACE_PUSTY' for p in problemy)

    def test_S3_09_cytowanie_z_trace_OK(self):
        from danaco_audit.walidatory_lex import waliduj_lex_trace
        from danaco_lex.navigator import LexNavigator

        nav = LexNavigator()
        # Symuluj że nawigator został wywołany dla art. 233 k.p.c.
        nav.pokaz_artykul('KPC', '233')

        idx = self._mock_idx_z_pismem(
            'Sąd naruszył art. 233 k.p.c. poprzez dowolną ocenę dowodów.'
        )

        problemy = waliduj_lex_trace(idx, nav)
        # Brak OSTRZEŻEŃ o BRAK_TRACE_PRZEPIS dla art. 233 k.p.c.
        brak_trace = [p for p in problemy if p.get('kod') == 'BRAK_TRACE_PRZEPIS']
        assert len(brak_trace) == 0, f"Niespodziewane ostrzeżenia: {brak_trace}"

    def test_S3_10_cytowanie_bez_trace_zwraca_ostrzezenie(self):
        from danaco_audit.walidatory_lex import waliduj_lex_trace
        from danaco_lex.navigator import LexNavigator

        nav = LexNavigator()
        # Wywołaj nawigator dla art. 286 k.k. — ale w piśmie jest INNY artykuł
        nav.pokaz_artykul('KK', '286')

        idx = self._mock_idx_z_pismem(
            'Sąd naruszył art. 233 k.p.c. — niezwiązany z tym co pobrano.'
        )

        problemy = waliduj_lex_trace(idx, nav)
        # Powinno być ostrzeżenie o BRAK_TRACE_PRZEPIS dla art. 233
        brak_trace = [p for p in problemy if p.get('kod') == 'BRAK_TRACE_PRZEPIS']
        assert len(brak_trace) >= 1
        assert 'art. 233' in str(brak_trace[0])

    def test_S3_11_sygnatura_z_wzmocnij_OK(self):
        from danaco_audit.walidatory_lex import waliduj_lex_trace
        from danaco_lex.navigator import LexNavigator

        nav = LexNavigator()
        # Wywołaj wzmocnij — automatycznie loguje konkretne sygnatury
        nav.wzmocnij('art. 286 § 1 k.k.', max_orzeczen=3)

        # Pobierz pierwszą wylogowaną sygnaturę z trace
        sygn_trace = [w for w in nav.get_trace() if w['metoda'] == 'wzmocnij.orzeczenie']
        if not sygn_trace:
            pytest.skip("Brak wzmocnień w bazie dla art. 286 § 1 k.k.")

        prawdziwa_sygnatura = sygn_trace[0]['args']

        idx = self._mock_idx_z_pismem(
            f'Sąd naruszył art. 286 § 1 k.k., por. {prawdziwa_sygnatura}.'
        )

        problemy = waliduj_lex_trace(idx, nav)
        # Sygnatura jest w trace — nie powinno być BRAK_TRACE_LEX dla niej
        for p in problemy:
            if p.get('kod') == 'BRAK_TRACE_LEX':
                assert prawdziwa_sygnatura not in p.get('kontekst', '')


# ─── Integracja z walidatory_pelne ───────────────────────────────────────────

class TestIntegracjaWalidatoryPelne:
    """walidatory_pelne() obejmuje również lex_trace."""

    def test_S3_12_walidatory_pelne_zawiera_lex_trace(self):
        from danaco_audit.walidatory_lex import walidatory_pelne
        from danaco_lex.navigator import LexNavigator

        idx = MagicMock()
        idx.load.return_value = None  # brak pisma

        nav = LexNavigator()
        wynik = walidatory_pelne(idx, navigator=nav)

        # Pole 'lex_trace' musi istnieć
        assert 'lex_trace' in wynik
        assert isinstance(wynik['lex_trace'], list)
