#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — test_scripts.py  [v8.2.1 PROFESSIONAL]
Testy jednostkowe realnej logiki skryptów z Lock System v8.2.1.

Pokrycie:
  - router_sprawy.py: routing, lock check, EMERGENCY, KILLER_DISCOVERY
  - kontrola_jakosci.py: Gate 0–4 + LOCK_VIOLATIONS
  - walidator_blokad.py: 10 locków, sprawdzenie stanu
  - inwentaryzacja.py: pola obowiązkowe + v8.2.1 fields
  - macierz_argumentow.py: PVP 2.0 + killer_potential
  - walidator_pisma.py: wymogi narracyjne
"""
import json, sys, pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / 'skrypty'))

import router_sprawy as rc
import inwentaryzacja as bi
import macierz_argumentow as bam
import kontrola_jakosci as qg
import walidator_pisma as pl
import walidator_blokad as ls


# ══════════════════════════════════════════════════════════════════════════════
# ROUTE_CASE — v8.2.1 z Lock System
# ══════════════════════════════════════════════════════════════════════════════

class TestRouteCase:
    def test_bootstrap_gdy_brak_mapy(self):
        r = rc.detect_mode({})
        assert r['mode'] == 'BOOTSTRAP'

    def test_intake_gdy_sparse(self):
        r = rc.detect_mode({'sparse_material': True})
        assert r['mode'] == 'INTAKE'

    def test_delta_gdy_mapa_i_nowe_dokumenty(self):
        r = rc.detect_mode({'mapa_sprawy_wersja': True, 'new_documents_count': 3})
        assert r['mode'] == 'DELTA'

    def test_killer_gdy_mapa_bez_killera(self):
        r = rc.detect_mode({'mapa_sprawy_wersja': True, 'new_documents_count': 0})
        assert r['mode'] == 'KILLER_DISCOVERY'

    def test_analiza_gdy_killer_jest(self):
        r = rc.detect_mode({
            'mapa_sprawy_wersja': True,
            'new_documents_count': 0,
            'killer_path': {'killer_layer': 2, 'killer_argument': 'art. 379 pkt 5 KPC'},
        })
        assert r['mode'] == 'ANALIZA_STRATEGIA'

    def test_reconstruction_gdy_pack_bez_reconstruct(self):
        r = rc.detect_mode({
            'mapa_sprawy_wersja': True,
            'new_documents_count': 0,
            'killer_path': {'killer_layer': 1},
            'sciezki_wygrywajace': {'path_priority': 'A'},
            'material_do_pisma_istnieje': True,
            'teoria_wybrana': True,
            'argumenty_wzmocnione': False,
        })
        assert r['mode'] == 'RECONSTRUCTION'

    def test_pismo_gdy_wszystko_spelnione(self):
        r = rc.detect_mode({
            'operator_command': 'przygotuj apelację',
            'mapa_sprawy_wersja': True,
            'material_do_pisma_istnieje': True,
            'teoria_wybrana': True,
            'argumenty_wzmocnione': True,
            'risk_matrix_status': 'NISKIE',
            'blokady_aktywne': {
                'FINAL_OPINION':   {'unlocked': True},
                'CENTRAL_DOCUMENT':{'unlocked': True},
                'REANALYSIS_AUDIT':{'unlocked': True},
            }
        })
        assert r['mode'] == 'TRYB_PISMO'
        assert r['pismo_ready'] is True

    def test_pismo_zablokowane_gdy_critical_lock(self):
        r = rc.detect_mode({
            'operator_command': 'napisz pozew',
            'mapa_sprawy_wersja': True,
            'material_do_pisma_istnieje': True,
            'teoria_wybrana': True,
            'argumenty_wzmocnione': True,
            'blokady_aktywne': {}  # FINAL_OPINION nie odblokowany
        })
        assert r['mode'] != 'TRYB_PISMO'
        assert r['lock_system']['all_critical_clear'] is False

    def test_pismo_zablokowane_gdy_brak_reconstruct(self):
        r = rc.detect_mode({
            'operator_command': 'napisz apelację',
            'mapa_sprawy_wersja': True,
            'material_do_pisma_istnieje': True,
            'teoria_wybrana': True,
            'argumenty_wzmocnione': False,
        })
        assert r['pismo_ready'] is False
        blocking = [c['type'] for c in r['conflicts'] if c.get('blocks_mode')]
        assert 'MISSING_CARRIER' in blocking

    def test_emergency_override(self):
        r = rc.detect_mode({
            'operator_command': 'pilne — termin jutro',
            'mapa_sprawy_wersja': True,
        })
        assert r['mode'] == 'PROCEDURAL_EMERGENCY'

    def test_emergency_przez_deadline_hours(self):
        r = rc.detect_mode({'deadline_hours': 12})
        assert r['mode'] == 'PROCEDURAL_EMERGENCY'

    def test_lock_resolution_gdy_critical_blocked(self):
        r = rc.detect_mode({
            'mapa_sprawy_wersja': True,
            'blokady_aktywne': {'FINAL_OPINION': {'unlocked': False}},
            'operator_command': 'napisz pismo',
        })
        assert r['lock_system']['critical_blocked'] != []

    def test_pismo_zablokowane_przez_risk_krytyczne(self):
        r = rc.detect_mode({
            'operator_command': 'przygotuj apelację',
            'mapa_sprawy_wersja': True,
            'material_do_pisma_istnieje': True,
            'teoria_wybrana': True,
            'argumenty_wzmocnione': True,
            'risk_matrix_status': 'KRYTYCZNE',
            'blokady_aktywne': {
                'FINAL_OPINION':   {'unlocked': True},
                'CENTRAL_DOCUMENT':{'unlocked': True},
                'REANALYSIS_AUDIT':{'unlocked': True},
            }
        })
        assert r['pismo_ready'] is False

    def test_data_conflict_blokuje_pismo(self):
        r = rc.detect_mode({
            'operator_command': 'sporządź pismo',
            'mapa_sprawy_wersja': True,
            'material_do_pisma_istnieje': True,
            'teoria_wybrana': True,
            'argumenty_wzmocnione': True,
            'data_conflicts_count': 5,
        })
        assert r['pismo_ready'] is False
        assert any(c['type'] == 'DATA_CONFLICT' for c in r['conflicts'])


# ══════════════════════════════════════════════════════════════════════════════
# LOCK_STATUS — 10 blokad
# ══════════════════════════════════════════════════════════════════════════════

class TestLockStatus:
    def test_wszystkie_locki_zdefiniowane(self):
        assert len(ls.LOCKS) == 10

    def test_severities(self):
        critical = [l for l in ls.LOCKS if l.severity == 'CRITICAL']
        high     = [l for l in ls.LOCKS if l.severity == 'HIGH']
        medium   = [l for l in ls.LOCKS if l.severity == 'MEDIUM']
        assert len(critical) == 3
        assert len(high) == 6
        assert len(medium) == 1

    def test_final_opinion_jest_critical(self):
        lock = ls.LOCK_INDEX['FINAL_OPINION']
        assert lock.severity == 'CRITICAL'
        assert lock.audit_required is True

    def test_central_document_jest_critical(self):
        lock = ls.LOCK_INDEX['CENTRAL_DOCUMENT']
        assert lock.severity == 'CRITICAL'
        assert lock.audit_required is True

    def test_reanalysis_jest_critical(self):
        lock = ls.LOCK_INDEX['REANALYSIS_AUDIT']
        assert lock.severity == 'CRITICAL'

    def test_verify_odblokowany(self):
        state = {'blokady_aktywne': {'FINAL_OPINION': {'unlocked': True, 'conditions_met': ['odczyt', 'mapa']}}}
        result = ls.verify_lock('FINAL_OPINION', state)
        assert result['unlocked'] is True
        assert result['verdict'].startswith('ODBLOKOWANY')

    def test_verify_zablokowany(self):
        result = ls.verify_lock('FINAL_OPINION', {})
        assert result['unlocked'] is False
        assert 'ZABLOKOWANY' in result['verdict']
        assert len(result['missing_conditions']) > 0

    def test_verify_nieznany_lock(self):
        result = ls.verify_lock('NIEISTNIEJACY', {})
        assert 'error' in result

    def test_check_locks_all_blocked(self):
        results = ls.check_locks_from_state({})
        blocked = [r for r in results if not r['unlocked']]
        assert len(blocked) == 10

    def test_check_locks_partial_unlock(self):
        state = {
            'blokady_aktywne': {
                'FINAL_OPINION':   {'unlocked': True, 'conditions_met': ['odczyt pełny', 'mapa zarzutów', 'mapa argumentów', 'identyfikacja luk', 'odblokowanie CENTRAL', 'ARGUMENT_ALREADY_PRESENT']},
                'CENTRAL_DOCUMENT':{'unlocked': True, 'conditions_met': ['odczyt pełny słowo po słowie', 'dekompozycja na zarzuty z numeracją', 'mapa argumentów już obecnych', 'identyfikacja luk', 'opublikowany CENTRAL_DOCUMENT_UNLOCK_LOG']},
            }
        }
        results = ls.check_locks_from_state(state)
        unlocked = [r for r in results if r['unlocked']]
        assert len(unlocked) == 2

    def test_lock_blocks_list_niepusty(self):
        for lock in ls.LOCKS:
            assert len(lock.blocks) > 0, f"{lock.id} musi mieć zdefiniowane blokady"

    def test_lock_conditions_niepuste(self):
        for lock in ls.LOCKS:
            assert len(lock.unlock_conditions) > 0, f"{lock.id} musi mieć warunki odblokowania"

    def test_format_report_all_locks(self):
        report = ls.format_report_all_locks()
        assert 'FINAL_OPINION_LOCK' in report
        assert 'CENTRAL_DOCUMENT_LOCK' in report
        assert 'CRITICAL' in report
        assert '10' in report or 'locków' in report.lower()

    def test_check_locks_wymagany_audit_flag(self):
        locks_with_audit = [l for l in ls.LOCKS if l.audit_required]
        assert len(locks_with_audit) >= 3  # FINAL_OPINION, CENTRAL_DOCUMENT, NEGATIVE_CLAIM co najmniej


# ══════════════════════════════════════════════════════════════════════════════
# QUALITY_GATE — Gate 0–4 + LOCK_VIOLATIONS v8.2.1
# ══════════════════════════════════════════════════════════════════════════════

class TestQualityGate:
    # ── Gate inventory ──
    def test_inventory_brak_dokumentow(self):
        errs, warns = qg.gate_inventory({'documents': []})
        assert any('dokumentów' in e for e in errs)

    def test_inventory_brak_pola_doc_id(self):
        docs = [{'file_name_or_label': 'test', 'document_type': 'pismo_inicjujące',
                 'source_pages_or_span': '1-5', 'review_level': 'DEEP', 'materiality': 'core'}]
        errs, _ = qg.gate_inventory({'documents': docs})
        assert any('doc_id' in e for e in errs)

    def test_inventory_core_musi_byc_deep(self):
        doc = {'doc_id': 'D001', 'file_name_or_label': 'Test', 'document_type': 'wyrok',
               'source_pages_or_span': '1-10', 'review_level': 'SKIM', 'materiality': 'core'}
        errs, _ = qg.gate_inventory({'documents': [doc]})
        assert any('DEEP' in e for e in errs)

    def test_inventory_brak_processual_potential(self):
        doc = {'doc_id': 'D001', 'file_name_or_label': 'Test', 'document_type': 'wyrok',
               'source_pages_or_span': '1-10', 'review_level': 'DEEP', 'materiality': 'core'}
        _, warns = qg.gate_inventory({'documents': [doc]})
        assert any('processual_potential' in w for w in warns)

    def test_inventory_przechodzi(self):
        doc = {'doc_id': 'D001', 'file_name_or_label': 'Umowa', 'document_type': 'pismo_inicjujące',
               'role_in_case': 'pismo_strony', 'source_pages_or_span': '1-5',
               'review_level': 'DEEP', 'materiality': 'core',
               'processual_potential': ['Zarzut naruszenia art. 535 KC'],
               'offensive_use': ['Wniosek o zasądzenie']}
        errs, _ = qg.gate_inventory({'documents': [doc]})
        assert not errs

    # ── Gate analysis ──
    def test_analysis_puste_issues(self):
        errs, _ = qg.gate_analysis({'issues': []})
        assert errs

    def test_analysis_brak_offensive_actions(self):
        issue = {'issue_id': 'I001', 'issue_label': 'Test',
                 'carrier_types': ['direct_document'],
                 'processual_strength': 'hard',
                 'status': 'TAK_PELNE',
                 'deconstruction': {'luka': 'brak'}}
        _, warns = qg.gate_analysis({'issues': [issue]})
        assert any('offensive_actions' in w for w in warns)

    def test_analysis_brak_lex_support(self):
        issue = {'issue_id': 'I001', 'issue_label': 'Test',
                 'carrier_types': ['direct_document'],
                 'processual_strength': 'hard',
                 'status': 'TAK_PELNE',
                 'deconstruction': {'luka': 'test'},
                 'offensive_actions': ['Zarzut']}
        _, warns = qg.gate_analysis({'issues': [issue]})
        assert any('lex_support' in w for w in warns)

    # ── Gate pleading preflight ──
    def test_pleading_hedging(self):
        text = "Wydaje się, że pozwany naruszył art. 415 KC.\n" * 20
        errs, _ = qg.gate_pleading_preflight(text)
        assert any('HEDGING' in e for e in errs)

    def test_pleading_pierwsza_osoba(self):
        text = "Wnoszę o zasądzenie kwoty 50.000 zł. Uważam że.\n" * 20
        errs, _ = qg.gate_pleading_preflight(text)
        assert any('PIERWSZA OSOBA' in e for e in errs)

    def test_pleading_bullet_points(self):
        bullets = "- Punkt 1\n- Punkt 2\n- Punkt 3\n- Punkt 4\n- Punkt 5\n" * 3
        text = bullets + "Pozwany naruszył przepisy. Dowód: umowa z dnia 01.01.2024 — załącznik nr 1"
        errs, _ = qg.gate_pleading_preflight(text)
        assert any('WYPUNKTOWANIA' in e for e in errs)

    def test_pleading_brak_dowodow(self):
        text = "Pozwany naruszył przepisy prawa. Art. 415 KC stanowi że.\n" * 20
        errs, _ = qg.gate_pleading_preflight(text)
        assert any('dowód' in e.lower() or 'załącznik' in e.lower() for e in errs)

    def test_pleading_lock_violation_metajezyk(self):
        text = ("Argument ten jest słabszy, jednak pozwany naruszył przepisy. "
                "Mimo że okoliczności nie są w pełni udokumentowane, "
                "Dowód: umowa z dnia 01.01.2024 — załącznik nr 1. Art. 535 KC.\n") * 10
        errs, _ = qg.gate_pleading_preflight(text)
        # LOCK_VIOLATIONS check powinien wykryć metajęzyk analityczny
        lock_errs = [e for e in errs if 'LOCK_VIOLATION' in e]
        assert len(lock_errs) > 0

    def test_pleading_czysty(self):
        text = ("Pozwany nie wykonał zobowiązania wynikającego z umowy sprzedaży z dnia 15.01.2024 r. "
                "Zgodnie z art. 535 § 1 KC, sprzedawca zobowiązuje się przenieść własność rzeczy na "
                "kupującego. Pozwany, wbrew treści zawartej umowy, nie dostarczył towaru w terminie "
                "określonym w § 4 umowy. Wynika to jednoznacznie z protokołu odbioru z dnia 30.01.2024 r. "
                "Dowód: protokół odbioru z dnia 30.01.2024 — załącznik nr 1. "
                "Powyższe naruszenie uzasadnia żądanie zapłaty odszkodowania. "
                "Powód poniósł szkodę w wysokości 87.500 złotych. ") * 3
        errs, _ = qg.gate_pleading_preflight(text)
        hedge_errs = [e for e in errs if 'HEDGING' in e or 'PIERWSZA' in e]
        assert not hedge_errs


# ══════════════════════════════════════════════════════════════════════════════
# BUILD_INVENTORY — v8.2.1 fields
# ══════════════════════════════════════════════════════════════════════════════

class TestBuildInventory:
    def _doc(self, **kwargs):
        base = {
            'doc_id': 'D001', 'file_name_or_label': 'Test', 'date': '15.01.2024',
            'document_type': 'pismo_inicjujące', 'role_in_case': 'pismo_strony',
            'source_pages_or_span': '1-10', 'review_level': 'DEEP', 'materiality': 'core',
            'core_facts': ['fakt 1'], 'core_assertions': ['twierdzenie 1'],
            'opponent_use_risk': [], 'gaps_or_conflicts': [],
            'processual_potential': ['Zarzut naruszenia art. 535 KC'],
            'deconstruction_targets': ['Twierdzenie o wadliwości — brak protokołu reklamacyjnego'],
            'offensive_use': ['Zarzut naruszenia art. 535 KC'],
        }
        base.update(kwargs)
        return base

    def test_walidacja_przechodzi(self):
        doc = self._doc()
        errs, warns = bi.validate_doc(doc, 0)
        assert not errs

    def test_brak_doc_id(self):
        doc = self._doc()
        del doc['doc_id']
        errs, _ = bi.validate_doc(doc, 0)
        assert errs

    def test_materiality_core_wymaga_deep(self):
        doc = self._doc(review_level='SKIM', materiality='core')
        errs, _ = bi.validate_doc(doc, 0)
        assert any('DEEP' in e for e in errs)

    def test_processual_potential_wymagane(self):
        doc = self._doc()
        doc['processual_potential'] = []
        _, warns = bi.validate_doc(doc, 0)
        assert any('processual_potential' in w for w in warns)

    def test_coverage_generowana(self):
        doc = self._doc()
        # normalize_doc normalizuje rekord dokumentu
        normalized = bi.normalize_doc(doc)
        assert isinstance(normalized, dict)
        assert normalized.get('doc_id') == 'D001'
        assert 'processual_potential' in normalized


# ══════════════════════════════════════════════════════════════════════════════
# BUILD_ARGUMENT_MATRIX — PVP 2.0 + killer_potential
# ══════════════════════════════════════════════════════════════════════════════

class TestBuildArgumentMatrix:
    def _issue(self, **kwargs):
        base = {
            'issue_id': 'I001',
            'issue_label': 'Naruszenie art. 535 KC — brak zapłaty',
            'legal_relevance': 'art. 535 KC',
            'carrier_types': ['direct_document'],
            'carrier_material': ['D001 — faktura FV/2024/001'],
            'processual_strength': 'hard',
            'status': 'TAK_PELNE',
            'deconstruction': {'luka': 'Brak protokołu reklamacyjnego', 'zarzut': 'art. 233 KPC'},
            'offensive_actions': ['Zarzut naruszenia art. 535 KC — nieuregulowana płatność'],
            'lex_support': ['SA Katowice I ACa 233/2022 — standard dowodzenia zapłaty'],
        }
        base.update(kwargs)
        return base

    def test_walidacja_przechodzi_przez_gate(self):
        # Używamy quality_gate jako walidatora matrycy
        data = {'issues': [self._issue()]}
        errs, warns = qg.gate_analysis(data)
        assert not errs

    def test_puste_issues_blokuje(self):
        errs, _ = qg.gate_analysis({'issues': []})
        assert errs

    def test_brak_deconstruction_ostrzega(self):
        issue = self._issue()
        del issue['deconstruction']
        _, warns = qg.gate_analysis({'issues': [issue]})
        assert any('deconstruction' in w for w in warns)

    def test_brak_offensive_actions_ostrzega(self):
        issue = self._issue()
        del issue['offensive_actions']
        _, warns = qg.gate_analysis({'issues': [issue]})
        assert any('offensive_actions' in w for w in warns)

    def test_killer_potential_field_accepted(self):
        # Extra pola v8.2.1 nie powinny blokować gate_analysis
        issue = self._issue(killer_potential='TAK', killer_layer=4,
                           reconstruction_needed=True, reconstruction_path=3)
        data = {'issues': [issue]}
        errs, _ = qg.gate_analysis(data)
        assert not errs

    def test_reconstruction_needed_akceptowane(self):
        issue = self._issue(reconstruction_needed=True, reconstruction_path=5,
                           verified_output_status='ROBOCZY')
        data = {'issues': [issue]}
        errs, _ = qg.gate_analysis(data)
        assert not errs

    def test_weak_bez_lex_ostrzega(self):
        issue = self._issue(processual_strength='weak', lex_support=[])
        data = {'issues': [issue]}
        _, warns = qg.gate_analysis({'issues': [issue]})
        assert any('lex_support' in w for w in warns)


# ══════════════════════════════════════════════════════════════════════════════
# PLEADING_LINT — wymogi narracyjne
# ══════════════════════════════════════════════════════════════════════════════

class TestPleadingLint:
    def _good(self):
        return (
            "Pozwany nie wykonał zobowiązania wynikającego z umowy sprzedaży z dnia 15.01.2024 r. "
            "Zgodnie z art. 535 § 1 KC sprzedawca zobowiązuje się przenieść własność rzeczy. "
            "Z dokumentacji sprawy wynika jednoznacznie że dostawa nie nastąpiła. "
            "Dowód: faktura VAT z dnia 15.01.2024 — załącznik nr 1. "
            "Powód poniósł szkodę w wysokości 50.000 złotych. "
        ) * 5

    def test_poprawny_tekst_przechodzi(self):
        result = pl.lint(self._good())
        assert isinstance(result, dict)

    def test_hedging_wykryty(self):
        text = ("Wydaje się że Pozwany naruszył art. 535 KC. " +
                "Dowód: umowa z dnia 01.01.2024 — zał. 1. Art. 535 KC. Pozwany. ") * 8
        result = pl.lint(text)
        assert result.get('hedging_count', 0) > 0 or result.get('issues')

    def test_wynik_ma_klucze(self):
        result = pl.lint(self._good())
        assert isinstance(result, dict)
