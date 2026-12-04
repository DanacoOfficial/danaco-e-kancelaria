# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy S5: korelacje krossdok w compas.py + integracja DanacoProc z workflow.

Pokrywa:
- waliduj_korelacje_entity_tracking (Operacja A)
- waliduj_korelacje_timeline (Operacja B)
- waliduj_korelacje_cross_statement (Operacja C)
- workflow.ETAPY[BRIEF_OK] → DanacoProc
"""

import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))


# ─── Operacja A: Entity tracking ─────────────────────────────────────────────

class TestEntityTracking:
    """Operacja A — śledzenie twierdzeń podmiotów między dokumentami."""

    def test_S5_01_brak_trackingu_blokuje(self):
        from danaco_compas.compas import waliduj_korelacje_entity_tracking
        problemy = waliduj_korelacje_entity_tracking([])
        assert any('ENTITY_TRACKING_BRAK' in p for p in problemy)

    def test_S5_02_pelne_tracking_OK(self):
        from danaco_compas.compas import waliduj_korelacje_entity_tracking
        tracking = [{
            'podmiot': 'Pozwany Jan Kowalski',
            'twierdzenia': [
                {'doc_id': 'D-01', 'data': '2025-01-15',
                 'cytat': 'Nie zawarłem żadnej umowy z powodem'},
                {'doc_id': 'D-03', 'data': '2025-04-22',
                 'cytat': 'Umowa była zawarta ustnie w marcu 2024'},
            ],
            'rozbieznosc': 'Sprzeczność: zaprzeczenie i potwierdzenie umowy',
            'uzycie_procesowe': 'venire contra factum proprium',
        }]
        problemy = waliduj_korelacje_entity_tracking(tracking)
        assert problemy == []

    def test_S5_03_jedno_twierdzenie_blokuje(self):
        from danaco_compas.compas import waliduj_korelacje_entity_tracking
        tracking = [{
            'podmiot': 'X',
            'twierdzenia': [{'doc_id': 'D-01', 'cytat': 'Pojedynczy cytat dłuższy niż dwadzieścia znaków'}],
        }]
        problemy = waliduj_korelacje_entity_tracking(tracking)
        assert any('≥2 twierdzenia' in p for p in problemy)

    def test_S5_04_brak_doc_id_blokuje(self):
        from danaco_compas.compas import waliduj_korelacje_entity_tracking
        tracking = [{
            'podmiot': 'Pozwany',
            'twierdzenia': [
                {'cytat': 'Pierwszy cytat dłuższy niż dwadzieścia znaków'},  # brak doc_id
                {'doc_id': 'D-02', 'cytat': 'Drugi cytat dłuższy niż dwadzieścia znaków'},
            ],
        }]
        problemy = waliduj_korelacje_entity_tracking(tracking)
        assert any('brak doc_id' in p for p in problemy)


# ─── Operacja B: Timeline as proof ───────────────────────────────────────────

class TestTimeline:
    """Operacja B — sekwencja temporalna jako dowód."""

    def test_S5_05_brak_timeline_blokuje(self):
        from danaco_compas.compas import waliduj_korelacje_timeline
        problemy = waliduj_korelacje_timeline([])
        assert any('TIMELINE_BRAK' in p for p in problemy)

    def test_S5_06_timeline_3_zdarzenia_OK(self):
        from danaco_compas.compas import waliduj_korelacje_timeline
        timeline = [
            {'data': '2024-03-15', 'zdarzenie': 'Zawarcie umowy między stronami', 'doc_id': 'D-01'},
            {'data': '2024-08-22', 'zdarzenie': 'Pierwsze wezwanie do zapłaty z dnia 22.08.2024', 'doc_id': 'D-02'},
            {'data': '2025-01-10', 'zdarzenie': 'Wniesienie pozwu o zapłatę 87 500 zł', 'doc_id': 'D-03'},
        ]
        problemy = waliduj_korelacje_timeline(timeline)
        assert problemy == []

    def test_S5_07_zla_data_blokuje(self):
        from danaco_compas.compas import waliduj_korelacje_timeline
        timeline = [
            {'data': '2024/03/15', 'zdarzenie': 'Zdarzenie A z dłuższym opisem', 'doc_id': 'D-01'},
            {'data': '2024-04-15', 'zdarzenie': 'Zdarzenie B z dłuższym opisem', 'doc_id': 'D-02'},
            {'data': '2024-05-15', 'zdarzenie': 'Zdarzenie C z dłuższym opisem', 'doc_id': 'D-03'},
        ]
        problemy = waliduj_korelacje_timeline(timeline)
        assert any("'2024/03/15'" in p for p in problemy)

    def test_S5_08_format_PL_data_OK(self):
        from danaco_compas.compas import waliduj_korelacje_timeline
        timeline = [
            {'data': '15.03.2024', 'zdarzenie': 'Zawarcie umowy między stronami', 'doc_id': 'D-01'},
            {'data': '22.08.2024', 'zdarzenie': 'Pierwsze wezwanie do zapłaty', 'doc_id': 'D-02'},
            {'data': '10.01.2025', 'zdarzenie': 'Wniesienie pozwu o zapłatę', 'doc_id': 'D-03'},
        ]
        problemy = waliduj_korelacje_timeline(timeline)
        assert problemy == []


# ─── Operacja C: Cross-statement impeachment ─────────────────────────────────

class TestCrossStatement:
    """Operacja C — krzyżowe obciążenie twierdzeń."""

    def test_S5_09_brak_cross_blokuje(self):
        from danaco_compas.compas import waliduj_korelacje_cross_statement
        problemy = waliduj_korelacje_cross_statement([])
        assert any('CROSS_STATEMENT_BRAK' in p for p in problemy)

    def test_S5_10_pelna_sprzecznosc_OK(self):
        from danaco_compas.compas import waliduj_korelacje_cross_statement
        cs = [{
            'twierdzenie_A': {'doc_id': 'D-01', 'cytat': 'Towar dostarczono w pełnej wartości', 'data': '2024-05'},
            'twierdzenie_B': {'doc_id': 'D-04', 'cytat': 'Towar nie został dostarczony', 'data': '2024-09'},
            'sprzecznosc': 'Pozwany w D-01 potwierdza dostawę, w D-04 zaprzecza tej samej dostawie',
            'uzycie_procesowe': 'Podważenie wiarygodności + venire contra factum proprium',
        }]
        problemy = waliduj_korelacje_cross_statement(cs)
        assert problemy == []

    def test_S5_11_brak_doc_id_w_twierdzeniu_blokuje(self):
        from danaco_compas.compas import waliduj_korelacje_cross_statement
        cs = [{
            'twierdzenie_A': {'cytat': 'X'},  # brak doc_id
            'twierdzenie_B': {'doc_id': 'D-02', 'cytat': 'Y'},
            'sprzecznosc': 'Sprzeczność musi mieć opis zdecydowanie dłuższy niż 30 znaków',
        }]
        problemy = waliduj_korelacje_cross_statement(cs)
        assert any('twierdzenie_A' in p and 'doc_id' in p for p in problemy)


# ─── Workflow integracja PROC ────────────────────────────────────────────────

class TestWorkflowProcIntegration:
    """workflow.ETAPY zawiera DanacoProc po BRIEF_OK."""

    def test_S5_12_etapy_zawieraja_PROC_OK(self):
        sys.path.insert(0, str(ROOT))
        from workflow import ETAPY
        assert 'PROC_OK' in ETAPY
        assert 'BRIEF_OK' in ETAPY

    def test_S5_13_brief_ok_kieruje_do_DanacoProc(self):
        from workflow import ETAPY
        nastepny = ETAPY['BRIEF_OK']
        assert nastepny['modul'] == 'DanacoProc'
        assert 'danaco_proc' in nastepny['skrypt']

    def test_S5_14_proc_ok_kieruje_do_DanacoCompas(self):
        from workflow import ETAPY
        nastepny = ETAPY['PROC_OK']
        assert nastepny['modul'] == 'DanacoCompas'

    def test_S5_15_detect_etap_proc_ok(self):
        from workflow import detect_etap
        state = {
            'naglowek_sprawy': {'sygnatura': 'X', 'rezim': 'cywilny'},
            'proc_wynik': {'ok': True},
        }
        assert detect_etap(state) == 'PROC_OK'
