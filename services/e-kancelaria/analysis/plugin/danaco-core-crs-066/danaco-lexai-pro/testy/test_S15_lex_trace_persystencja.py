# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Test regresyjny S15 — LEX_TRACE persystencja per sygnatura (K2, v8.3.15).

Zamyka lukę K2 z audytu v0.6.0: walidator `waliduj_lex_trace` istniał, ale
nie był wywoływany w Audit Gate 3, a nawigator tworzony jako fresh instancja
miał trace=[] przy każdym audycie. Po v8.3.15:

- DanacoIndex ma API append_lex_trace / load_lex_trace / reset_lex_trace
- Plik persystencji: vault/<sygnatura>/_lex_trace.json (append-only, deduplikacja)
- Ratio.uruchom_ratio po auto_wzmocnij_z_lex flushuje nav.get_trace() do vault
- Audit.gate3_prawo wczytuje historyczny trace i wstrzykuje do nav.trace
  przed walidacją waliduj_lex_trace
"""
import unittest
import tempfile
import shutil
import json
from pathlib import Path


class TestLexTracePersystencja(unittest.TestCase):
    """API persystencji LEX_TRACE w DanacoIndex."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()
        from danaco_brief.brief import uruchom_brief
        uruchom_brief(self.tmpdir, {
            'sygnatura': 'I C 700/26', 'rezim': 'cywilny',
            'rola_strony': 'powod', 'cel_procesowy': 'zasądzenie 50 000 zł',
            'tryb_pracy': 'BOOTSTRAP',
        })
        from danaco_index.index import DanacoIndex
        self.idx = DanacoIndex(self.tmpdir, 'I C 700/26', regeneruj_artefakty=False)

    def tearDown(self):
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_append_i_load_lex_trace(self):
        """Append + load — trace persystowany do _lex_trace.json."""
        wpisy = [
            {'timestamp': '2026-05-03T10:00:00', 'metoda': 'pokaz_artykul',
             'args': "art. 720 § 1 k.c.", 'wynik_summary': 'OK',
             'wynik_hash': 'abc123'},
            {'timestamp': '2026-05-03T10:00:05', 'metoda': 'znajdz_orzeczenia',
             'args': "art. 720 § 1 k.c.", 'wynik_summary': '3 hits',
             'wynik_hash': 'def456'},
        ]
        self.idx.append_lex_trace(wpisy)
        wczytane = self.idx.load_lex_trace()
        self.assertEqual(len(wczytane), 2)
        self.assertEqual(wczytane[0]['metoda'], 'pokaz_artykul')

    def test_deduplikacja_append(self):
        """Drugi append tych samych wpisów — bez duplikacji."""
        w = [{'timestamp': '2026-05-03T10:00:00', 'metoda': 'X', 'args': 'Y',
              'wynik_summary': 'Z', 'wynik_hash': 'h1'}]
        self.idx.append_lex_trace(w)
        self.idx.append_lex_trace(w)  # duplikat
        self.assertEqual(len(self.idx.load_lex_trace()), 1)

    def test_reset_lex_trace(self):
        """Reset czyści plik."""
        self.idx.append_lex_trace([
            {'timestamp': 't1', 'metoda': 'm', 'args': 'a',
             'wynik_summary': 's', 'wynik_hash': 'h'}
        ])
        self.idx.reset_lex_trace()
        self.assertEqual(self.idx.load_lex_trace(), [])

    def test_lex_trace_path_w_vault(self):
        """Plik leży w katalogu sprawy, nie w głównym vault."""
        self.idx.append_lex_trace([
            {'timestamp': 't', 'metoda': 'm', 'args': 'a',
             'wynik_summary': 's', 'wynik_hash': 'h'}
        ])
        self.assertTrue(self.idx.lex_trace_path.exists())
        self.assertEqual(self.idx.lex_trace_path.name, '_lex_trace.json')


if __name__ == '__main__':
    unittest.main()
