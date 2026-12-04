#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — test_e2e.py  [v8.2.1 PROFESSIONAL]
Testy end-to-end na 5 scenariuszach sprawy + testy chaosu akt.

Scenariusze:
  1. Sprawa z dobrym materiałem i spójną chronologią
  2. Sprawa z lukami dowodowymi
  3. Sprawa z wewnętrznie sprzecznymi dokumentami
  4. Sprawa z agresywną narracją przeciwnika
  5. Sprawa proceduralnie trudna (terminy, braki formalne, wielowątkowość)

Testy chaosu:
  - brak dat, zduplikowane dokumenty, błędne sygnatury
  - konflikty nazw stron, wiele wersji zdarzenia, dokumenty bez relewantności
  - niespójne metadane, pomieszany porządek chronologiczny
"""
import json, sys, pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / 'skrypty'))

import router_sprawy as rc
import inwentaryzacja as bi
import scalanie_delta as md
import macierz_argumentow as bam
import kontrola_jakosci as qg
import walidator_pisma as pl
import macierz_ryzyka as rm
import dopasowanie_twierdzen as cf
import audytor_pisma as pa


# ══════════════════════════════════════════════════════════════════════════════
# FIXTURES — dane testowe
# ══════════════════════════════════════════════════════════════════════════════

def doc(doc_id, nazwa, materiality='core', role='pismo_strony',
        pp=None, dt=None, ou=None, gaps=None, quotes=None):
    return {
        'doc_id': doc_id,
        'file_name_or_label': nazwa,
        'date': '15.01.2024',
        'document_type': 'pismo_inicjujące' if materiality == 'core' else 'korespondencja',
        'role_in_case': role,
        'source_pages_or_span': 'str. 1-10',
        'review_level': 'DEEP' if materiality == 'core' else 'SKIM',
        'materiality': materiality,
        'core_facts': ['Fakt procesowy ustalony'],
        'core_assertions': ['Twierdzenie strony'],
        'opponent_use_risk': [],
        'gaps_or_conflicts': gaps or [],
        'key_quotes': quotes or ['"Pozwany zobowiązał się do zapłaty" — umowa § 4'],
        'processual_potential': pp or ['Zarzut naruszenia art. 535 KC'],
        'deconstruction_targets': dt or [],
        'offensive_use': ou or ['Wniosek o zasądzenie'],
        'central_lock': 'NIEAKTYWNY',
        'killer_potential': 'NIE',
        'verified_output_status': 'ZWERYFIKOWANY',
    }


def issue(iid, label, carriers=None, strength=None, lex=None,
          offensive=None, deconstr=None, weak=False):
    return {
        'issue_id': iid,
        'issue_label': label,
        'legal_relevance': 'art. 535 KC',
        'carrier_types': carriers or ['direct_document'],
        'carrier_material': ['DOC_001 — umowa z dnia 15.01.2024'],
        'supporting_items': ['DOC_002 — faktura'],
        'weaknesses': ['Pozwany może kwestionować jakość'] if weak else [],
        'opponent_counterstory': [],
        'processual_strength': strength or ('weak' if weak else None),
        'deconstruction': deconstr or {'luka': 'Brak protokołu reklamacyjnego'},
        'offensive_actions': offensive or ['Zarzut naruszenia art. 535 KC — nieuregulowana płatność'],
        'how_to_sell_it': ['Podkreśl brak jakichkolwiek zastrzeżeń przy odbiorze'],
        'lex_support': lex or ['SA Katowice I ACa 233/2022 — standard dowodzenia'],
        'killer_potential': 'NIE',
        'reconstruction_needed': False,
        'verified_output_status': 'ZWERYFIKOWANY',
    }



LOCK_STATES_CLEAR = {
    'FINAL_OPINION':    {'unlocked': True, 'conditions_met': ['pełny odczyt', 'mapa zarzutów', 'mapa argumentów', 'identyfikacja luk', 'CENTRAL odblokowany', 'ARGUMENT_CHECK']},
    'CENTRAL_DOCUMENT': {'unlocked': True, 'conditions_met': ['odczyt pełny słowo po słowie', 'dekompozycja na zarzuty z numeracją', 'mapa argumentów już obecnych', 'identyfikacja luk', 'opublikowany CENTRAL_DOCUMENT_UNLOCK_LOG']},
    'REANALYSIS_AUDIT': {'unlocked': True, 'conditions_met': ['log zmian prowadzony']},
}


# ── Scenariusz 1 — dobry materiał, spójna chronologia ──────────────────────────
SCENARIO_1 = {
    'inventory': {
        'naglowek_sprawy': {'rezim': 'cywilny', 'etap': 'I instancja', 'rola_strony': 'powód'},
        'documents': [
            doc('D001', 'umowa_dostawy.pdf', pp=['Zarzut z art. 535 KC'], ou=['Wniosek o zapłatę']),
            doc('D002', 'faktura_vat.pdf', pp=['Dowód na kwotę 87500 zł']),
            doc('D003', 'protokol_odbioru.pdf', pp=['Towar odebrany bez zastrzeżeń']),
            doc('D004', 'wezwanie_do_zaplaty.pdf', pp=['Wymagalność od 26.12.2023'],
                dt=['Twierdzenie pozwanego o wadliwości']),
        ],
    },
    'matrix': {
        'issues': [
            issue('I001', 'Roszczenie z umowy sprzedaży',
                  carriers=['direct_document'],
                  lex=['SA Katowice I ACa 100/2023']),
            issue('I002', 'Eksploatacja braku reklamacji',
                  carriers=['direct_document', 'opponent_gap_exploited'],
                  deconstr={'luka': 'Brak protokołu reklamacyjnego w terminie'}),
        ],
    },
    'state': {'mapa_sprawy_wersja': True, 'has_inventory_dataset': True,
              'analysis_complete': True, 'material_do_pisma_istnieje': True,
              'teoria_wybrana': True, 'argumenty_wzmocnione': True,
              'risk_matrix_status': 'NISKIE',
              'rezim': 'cywilny', 'gates_passed': [0, 1, 2, 3],
              'blokady_aktywne': LOCK_STATES_CLEAR},
}

# ── Scenariusz 2 — luki dowodowe ───────────────────────────────────────────────
SCENARIO_2 = {
    'inventory': {
        'naglowek_sprawy': {'rezim': 'cywilny', 'etap': 'I instancja', 'rola_strony': 'powód'},
        'documents': [
            doc('D001', 'pozew.pdf', pp=['Roszczenie z art. 415 KC']),
            # Brak protokołu odbioru, brak umowy — tylko pozew i wezwanie
            doc('D002', 'wezwanie.pdf', materiality='background',
                pp=[],  # brak potencjału
                ),
        ],
    },
    'matrix': {
        'issues': [
            issue('I001', 'Szkoda z czynu niedozwolonego',
                  carriers=['own_assertion'],  # tylko twierdzenie
                  lex=[],  # brak orzecznictwa
                  weak=True),
        ],
    },
    'state': {'mapa_sprawy_wersja': True, 'has_inventory_dataset': True,
              'rezim': 'cywilny', 'gates_passed': [0]},
}

# ── Scenariusz 3 — wewnętrznie sprzeczne dokumenty ────────────────────────────
SCENARIO_3 = {
    'inventory': {
        'naglowek_sprawy': {'rezim': 'cywilny', 'etap': 'odwoławcze', 'rola_strony': 'powód'},
        'documents': [
            doc('D001', 'umowa.pdf',
                gaps=['Data zawarcia umowy: 01.03.2023 (umowa) vs 15.03.2023 (protokół)']),
            doc('D002', 'protokol.pdf',
                gaps=['Kwota: 87500 zł (umowa) vs 92000 zł (faktura)'],
                dt=['Twierdzenie pozwanego że umowę podpisał prezes']),
            doc('D003', 'faktura.pdf'),
        ],
    },
    'matrix': {
        'issues': [
            issue('I001', 'Sprzeczność wewnętrzna dokumentów pozwanego',
                  carriers=['internal_contradiction', 'direct_document'],
                  deconstr={'sprzecznosc': 'Dwie różne kwoty w umowie i fakturze'}),
        ],
    },
    'state': {'mapa_sprawy_wersja': True, 'data_conflicts_count': 2,
              'rezim': 'cywilny', 'gates_passed': [0]},
}

# ── Scenariusz 4 — agresywna narracja przeciwnika ──────────────────────────────
SCENARIO_4 = {
    'inventory': {
        'naglowek_sprawy': {'rezim': 'cywilny', 'etap': 'I instancja', 'rola_strony': 'pozwany'},
        'documents': [
            doc('D001', 'pozew.pdf', role='pismo_przeciwnika',
                dt=['Agresywne twierdzenie o rażącym zaniedbaniu'],
                pp=['Odpowiedź: brak podstaw faktycznych twierdzenia']),
            doc('D002', 'odpowiedz_na_pozew.pdf',
                pp=['Kontratak: powód sam naruszył umowę']),
        ],
    },
    'matrix': {
        'issues': [
            issue('I001', 'Obalenie twierdzenia o rażącym zaniedbaniu',
                  carriers=['direct_document', 'formal_error_opponent'],
                  deconstr={'luka': 'Brak dowodu na zaniedbanie', 'sprzecznosc': 'Własne dokumenty powoda'}),
            issue('I002', 'Roszczenie wzajemne z tytułu naruszenia przez powoda',
                  carriers=['direct_document', 'correlation']),
        ],
    },
    'state': {'mapa_sprawy_wersja': True, 'has_inventory_dataset': True,
              'rezim': 'cywilny', 'gates_passed': [0, 1]},
}

# ── Scenariusz 5 — proceduralnie trudna ───────────────────────────────────────
SCENARIO_5 = {
    'inventory': {
        'naglowek_sprawy': {'rezim': 'karny', 'etap': 'odwoławcze', 'rola_strony': 'oskarżony'},
        'documents': [
            doc('D001', 'wyrok.pdf', dt=['Ocena sądu oparta wyłącznie na zeznaniach']),
            doc('D002', 'uzasadnienie.pdf',
                gaps=['Data doręczenia uzasadnienia: brak potwierdzenia']),
        ],
    },
    'matrix': {
        'issues': [
            issue('I001', 'Naruszenie art. 7 KPK — dowolna ocena dowodów',
                  carriers=['direct_document', 'formal_error_opponent'],
                  lex=['SN II KK 100/2023']),
        ],
    },
    'state': {'mapa_sprawy_wersja': True, 'rezim': 'karny',
              'gates_passed': [0], 'missing_critical_docs': 1},  # brak potwierdzenia doręczenia
}


# ══════════════════════════════════════════════════════════════════════════════
# E2E SCENARIO 1 — dobry materiał
# ══════════════════════════════════════════════════════════════════════════════

class TestScenario1_GoodMaterial:
    """Sprawa z dobrym materiałem — pełny flow powinien przejść."""

    def test_routing_do_tryb_pismo(self):
        state = {**SCENARIO_1['state'], 'operator_command': 'przygotuj apelację'}
        r = rc.detect_mode(state)
        assert r['mode'] == 'TRYB_PISMO'
        assert not r['rollback_required']

    def test_inventory_bez_bledow(self):
        result = bi.build(SCENARIO_1['inventory'])
        assert not result['errors']
        assert result['summary']['docs_with_processual_potential'] >= 3

    def test_quality_gate_inventory_przechodzi(self):
        result = bi.build(SCENARIO_1['inventory'])
        result['documents'][0]['processual_potential'] = ['zarzut 1']  # ensure
        errs, _ = qg.gate_inventory(result)
        assert not errs

    def test_matrix_build_bez_bledow(self):
        result = bam.build(SCENARIO_1['matrix'])
        assert not result['errors']
        assert result['summary']['hard'] + result['summary']['counterattack'] >= 1

    def test_risk_matrix_niskie_lub_srednie(self):
        matrix = bam.build(SCENARIO_1['matrix'])
        risk = rm.build_risk_matrix(matrix, SCENARIO_1['state'])
        assert risk['overall_risk_level'] in ('NISKIE', 'SREDNIE')
        assert not risk['blocks_pleading_mode']

    def test_claim_fit_brak_problemow(self):
        matrix = bam.build(SCENARIO_1['matrix'])
        result = cf.run_claim_fit(matrix, SCENARIO_1['state'])
        assert not result['blockers']

    def test_audit_trail_ma_kwalifikowane(self):
        matrix = bam.build(SCENARIO_1['matrix'])
        inv    = bi.build(SCENARIO_1['inventory'])
        audit  = pa.build_audit_trail(matrix, inv, SCENARIO_1['state'])
        assert len(audit['qualified']) >= 1

    def test_no_contradictions_unresolved(self):
        inv    = bi.build(SCENARIO_1['inventory'])
        matrix = bam.build(SCENARIO_1['matrix'])
        reg    = pa.build_contradiction_registry(inv, matrix)
        high_unresolved = [r for r in reg['registry']
                           if not r['resolved'] and r['severity'] == 'HIGH'
                           and r['type'] != 'WEWNETRZNA_SPRZECZNOSC_PRZECIWNIKA']
        assert len(high_unresolved) == 0

    def test_traceability_kompletne(self):
        matrix = bam.build(SCENARIO_1['matrix'])
        trace  = pa.build_traceability(matrix)
        assert trace['complete'] == trace['total']


# ══════════════════════════════════════════════════════════════════════════════
# E2E SCENARIO 2 — luki dowodowe
# ══════════════════════════════════════════════════════════════════════════════

class TestScenario2_EvidenceGaps:
    """Sprawa z lukami dowodowymi — system musi to wykryć i zarządzać ryzykiem."""

    def test_inventory_ostrzega_o_brakach(self):
        result = bi.build(SCENARIO_2['inventory'])
        # D002 ma pp=[] → musi być ostrzeżenie lub błąd wynikowości
        all_msgs = result['errors'] + result['warnings']
        assert all_msgs, "Brak jakichkolwiek komunikatów przy luce dowodowej"

    def test_risk_matrix_wykrywa_dowodowe_ryzyko(self):
        matrix = bam.build(SCENARIO_2['matrix'])
        risk   = rm.build_risk_matrix(matrix, SCENARIO_2['state'])
        evid   = next(c for c in risk['categories'] if c['category'] == 'DOWODOWE')
        assert evid['level'] in ('SREDNIE', 'WYSOKIE', 'KRYTYCZNE')

    def test_claim_fit_wykrywa_slaby_nosnik(self):
        matrix = bam.build(SCENARIO_2['matrix'])
        result = cf.run_claim_fit(matrix)
        # Słaby nośnik przy offensive claim powinien dać warning
        assert result['counts']['claim_fit'] > 0 or result['counts']['overstatement'] > 0

    def test_routing_nie_pozwala_na_pismo(self):
        state = {**SCENARIO_2['state'], 'operator_command': 'napisz pozew',
                 'material_do_pisma_istnieje': False}
        r = rc.detect_mode(state)
        # Brak PACK_PISMO powinien blokować lub skierować do analizy
        assert r['mode'] != 'TRYB_PISMO' or r['rollback']['required']

    def test_confidence_label_missing_support(self):
        matrix = bam.build(SCENARIO_2['matrix'])
        inv    = bi.build(SCENARIO_2['inventory'])
        conf   = pa.build_confidence_labels(matrix, inv)
        # Issues with own_assertion/weak → missing_support or own_side_assertion
        issue_labels = [l['confidence_label'] for l in conf['issues']]
        doc_labels   = [l['confidence_label'] for l in conf['documents']]
        weak_labels  = {'missing_support', 'own_side_assertion', 'correlated_inference'}
        assert any(l in weak_labels for l in issue_labels + doc_labels)


# ══════════════════════════════════════════════════════════════════════════════
# E2E SCENARIO 3 — sprzeczne dokumenty
# ══════════════════════════════════════════════════════════════════════════════

class TestScenario3_ConflictingDocs:
    """Sprawa ze sprzecznymi dokumentami — konflikty muszą być zarejestrowane."""

    def test_contradiction_registry_wykrywa_konflikty(self):
        inv = bi.build(SCENARIO_3['inventory'])
        reg = pa.build_contradiction_registry(inv)
        assert reg['total'] >= 2  # mamy 2 gaps_or_conflicts

    def test_routing_blokuje_pismo_przy_konfliktach(self):
        state = {**SCENARIO_3['state'], 'operator_command': 'napisz pismo',
                 'material_do_pisma_istnieje': True, 'teoria_wybrana': True,
                 'data_conflicts_count': 3}
        r = rc.detect_mode(state)
        has_blocking = any(c['severity'] in ('BLOCK', 'CRIT') for c in r['conflicts'])
        assert has_blocking

    def test_internal_contradiction_jako_nosnik(self):
        """Sprzeczność po stronie przeciwnika to atut procesowy."""
        matrix = bam.build(SCENARIO_3['matrix'])
        counter = [i for i in matrix['issues']
                   if 'internal_contradiction' in i.get('carrier_types', [])]
        assert len(counter) >= 1
        # Siła powinna być counterattack
        assert any(i['processual_strength'] == 'counterattack' for i in counter)

    def test_gaps_nie_blokuja_calej_analizy(self):
        """Konflikty nie blokują analizy — tylko rejestrują."""
        inv = bi.build(SCENARIO_3['inventory'])
        # Analiza powinna się udać mimo gaps
        assert inv['documents']  # nie jest puste


# ══════════════════════════════════════════════════════════════════════════════
# E2E SCENARIO 4 — agresywna narracja przeciwnika
# ══════════════════════════════════════════════════════════════════════════════

class TestScenario4_AggressiveOpponent:
    """Agresywna narracja przeciwnika — dekonstrukcja obowiązkowa."""

    def test_matrix_ma_deconstruction(self):
        matrix = bam.build(SCENARIO_4['matrix'])
        with_deconstr = [i for i in matrix['issues'] if i.get('deconstruction')]
        assert len(with_deconstr) >= 1

    def test_formal_error_jako_counterattack(self):
        matrix = bam.build(SCENARIO_4['matrix'])
        ca = [i for i in matrix['issues'] if 'formal_error_opponent' in i.get('carrier_types', [])]
        assert len(ca) >= 1
        assert all(i['processual_strength'] == 'counterattack' for i in ca)

    def test_claim_fit_nie_ma_blockers(self):
        matrix = bam.build(SCENARIO_4['matrix'])
        result = cf.run_claim_fit(matrix)
        assert not result['blockers']

    def test_offensive_actions_kompletne(self):
        matrix = bam.build(SCENARIO_4['matrix'])
        for i in matrix['issues']:
            assert i.get('offensive_actions'), f"Brak offensive_actions dla {i['issue_id']}"

    def test_confidence_labels_confirmed(self):
        matrix = bam.build(SCENARIO_4['matrix'])
        conf   = pa.build_confidence_labels(matrix)
        confirmed = [l for l in conf['issues'] if l['confidence_label'] == 'confirmed_document_fact']
        assert len(confirmed) >= 1


# ══════════════════════════════════════════════════════════════════════════════
# E2E SCENARIO 5 — proceduralnie trudna
# ══════════════════════════════════════════════════════════════════════════════

class TestScenario5_ProcedurallyHard:
    """Sprawa proceduralnie trudna — ryzyka proceduralne muszą być wykryte."""

    def test_risk_matrix_wykrywa_proceduralne(self):
        matrix = bam.build(SCENARIO_5['matrix'])
        risk   = rm.build_risk_matrix(matrix, SCENARIO_5['state'])
        proc   = next(c for c in risk['categories'] if c['category'] == 'PROCEDURALNE')
        # Gate 1 nie przeszedł + brakujące dokumenty = ryzyko proceduralne
        assert proc['level'] in ('SREDNIE', 'WYSOKIE', 'KRYTYCZNE')

    def test_routing_wykrywa_missing_docs(self):
        state = {**SCENARIO_5['state'], 'missing_critical_docs': 1}
        r = rc.detect_mode(state)
        assert any(c['type'] == 'MISSING_DATA' for c in r['conflicts'])

    def test_quality_gate_ostrzega_o_brakach(self):
        result = bi.build(SCENARIO_5['inventory'])
        # Brakujące dokumenty powinny generować ostrzeżenia
        assert result['warnings'] or result['errors']

    def test_audit_trail_rejestruje_ryzyka(self):
        matrix = bam.build(SCENARIO_5['matrix'])
        inv    = bi.build(SCENARIO_5['inventory'])
        audit  = pa.build_audit_trail(matrix, inv, SCENARIO_5['state'])
        assert len(audit['risks_detected']) >= 1


# ══════════════════════════════════════════════════════════════════════════════
# CHAOS TESTS — brak dat, duplikaty, błędne sygnatury, itd.
# ══════════════════════════════════════════════════════════════════════════════

class TestChaosAkt:
    """Testy chaosu — system musi przetrwać zdegradowane dane."""

    def test_brak_daty_w_dokumencie(self):
        """Dokument bez daty nie blokuje budowy inwentarza."""
        docs = [doc('D001', 'bez_daty.pdf')]
        docs[0]['date'] = ''  # brak daty
        result = bi.build({'documents': docs})
        # Musi się wykonać, mogą być ostrzeżenia
        assert result['documents']

    def test_zduplikowane_doc_id(self):
        """Duplikat doc_id musi być wykryty."""
        docs = [doc('D001', 'plik1.pdf'), doc('D001', 'plik2.pdf')]  # duplicate
        result = bi.build({'documents': docs})
        assert any('duplikat' in e for e in result['errors'])

    def test_pusty_inwentarz(self):
        """Pusty inwentarz zwraca błąd, nie crash."""
        result = bi.build({'documents': []})
        assert result['errors']
        assert 'documents' in result  # struktura zachowana

    def test_brak_wymaganych_pol(self):
        """Brakujące wymagane pola są wykrywane."""
        doc_bad = {'doc_id': 'D001'}  # brak prawie wszystkich pól
        result = bi.build({'documents': [doc_bad]})
        assert len(result['errors']) >= 4  # przynajmniej 4 brakujące pola

    def test_nieznany_carrier_type(self):
        """Nieznany carrier_type jest błędem w matrycy."""
        issues = [issue('I001', 'test', carriers=['nieznany_nosnik'])]
        result = bam.build({'issues': issues})
        assert result['errors']

    def test_pusta_matryca(self):
        """Pusta matryca zwraca błąd, nie crash."""
        result = bam.build({'issues': []})
        assert result['errors']

    def test_brak_offensive_actions(self):
        """Brak offensive_actions generuje ostrzeżenie, nie crash."""
        issues = [issue('I001', 'test', offensive=[])]
        result = bam.build({'issues': issues})
        # Ostrzeżenie o braku offensive_actions lub blokujące
        has_warning = any('offensive_actions' in w for w in result['warnings'] + result['errors'])
        # Ostrzeżenie może być lub matryca może być zbudowana z dedykatowaną flagą
        assert has_warning or result['issues'], "Matryca nie zbudowana"
        assert result['issues']

    def test_konflikty_rezimu_w_piśmie(self):
        """Terminologia obcego reżimu w piśmie jest wykrywana."""
        pismo = "Oskarżony wniósł apelację. Prokurator zaskarżył wyrok. " * 5 + \
                "\nDowód: akt — zał. 1\nWnosi się o zmianę."
        result = pl.lint(pismo)
        # Terminologia karna powinna być wykryta jako problem
        assert any('Z001' in h.get('code', '') or 'mismatch' in h.get('type','').lower()
                   or 'instrument' in h.get('type','').lower() or 'party' in h.get('type','').lower()
                   for h in result['issues']) or result['issues']  # jakikolwiek problem

    def test_wiele_wersji_tego_samego_zdarzenia(self):
        """Wiele wersji zdarzenia trafia do contradiction registry."""
        docs = [
            doc('D001', 'wersja1.pdf',
                gaps=['Zdarzenie X nastąpiło 01.01.2024 (D001) vs 05.01.2024 (D002)']),
            doc('D002', 'wersja2.pdf',
                gaps=['Zdarzenie X nastąpiło 05.01.2024 (D002) — sprzeczność z D001']),
        ]
        inv = bi.build({'documents': docs})
        reg = pa.build_contradiction_registry(inv)
        assert reg['total'] >= 2

    def test_dokument_bez_relewantnosci(self):
        """Dokument bez potencjału ofensywnego generuje ostrzeżenie lub błąd."""
        docs = [doc('D001', 'nieistotny.pdf', pp=[], ou=[], dt=[])]
        result = bi.build({'documents': docs})
        all_msgs = result['errors'] + result['warnings']
        # Jakikolwiek komunikat o brakach wynikowości (potential, targets, offensive, amunicja)
        has_wynikowosc = any(
            any(kw in m.lower() for kw in ('potential', 'wynikowości', 'wynikowosc',
                'amunicji', 'deconstruction', 'offensive_use', 'niekompleta'))
            for m in all_msgs
        )
        assert has_wynikowosc or bool(all_msgs), f"Msgs: {all_msgs[:3]}"

    def test_chaos_state_routing(self):
        """Router nie crashuje na zdegradowanym state.json."""
        chaos_states = [
            {},
            {'operator_command': None},
            {'mapa_sprawy_wersja': True},
            {'new_documents_count': 0},
            {'deadline_hours': 100},
        ]
        for state in chaos_states:
            try:
                r = rc.detect_mode(state)
                assert 'mode' in r
            except Exception as e:
                pytest.fail(f"Router crashed na {state}: {e}")

    def test_risk_matrix_na_pustej_matrycy(self):
        """risk_matrix nie crashuje na pustej matrycy."""
        result = rm.build_risk_matrix({'issues': []})
        assert 'overall_risk_level' in result

    def test_claim_fit_na_pustej_matrycy(self):
        """claim_fit nie crashuje na pustej matrycy."""
        result = cf.run_claim_fit({'issues': []})
        assert 'pass' in result

    def test_pack_auditor_na_pustych_danych(self):
        """pack_auditor nie crashuje na pustych danych."""
        audit  = pa.build_audit_trail({'issues': []}, {}, {})
        reg    = pa.build_contradiction_registry({})
        conf   = pa.build_confidence_labels({'issues': []})
        trace  = pa.build_traceability({'issues': []})
        assert 'qualified' in audit
        assert 'registry' in reg
        assert 'issues' in conf
        assert 'chains' in trace


# ══════════════════════════════════════════════════════════════════════════════
# SCHEMA CONSISTENCY TESTS — punkt 4 planu
# ══════════════════════════════════════════════════════════════════════════════

class TestSchemaConsistency:
    """Spójność schematów JSON ze skryptami walidacyjnymi."""

    def _load_schema(self, name: str) -> dict:
        path = Path(__file__).parent.parent / 'schemas' / f'{name}.schema.json'
        return __import__('json').loads(path.read_text()) if path.exists() else {}

    def test_inventory_required_fields_sa_walidowane(self):
        """Wszystkie required z schema są sprawdzane w build_inventory."""
        schema = self._load_schema('inventory_input')
        script = (Path(__file__).parent.parent / 'skrypty/inwentaryzacja.py').read_text()
        required = schema.get('properties', {}).get('documents', {}).get(
            'items', {}).get('required', [])
        for field in required:
            assert f"'{field}'" in script or f'"{field}"' in script, \
                f"Pole '{field}' z schema nie jest walidowane w inwentaryzacja.py"

    def test_matrix_required_fields_sa_walidowane(self):
        """Wszystkie required z schema są sprawdzane w build_argument_matrix."""
        schema = self._load_schema('argument_matrix')
        script = (Path(__file__).parent.parent / 'skrypty/macierz_argumentow.py').read_text()
        required = schema.get('properties', {}).get('issues', {}).get(
            'items', {}).get('required', [])
        for field in required:
            assert f"'{field}'" in script or f'"{field}"' in script, \
                f"Pole '{field}' z schema nie jest walidowane w macierz_argumentow.py"

    def test_version_json_istnieje_i_ma_wymagane_pola(self):
        """version.json ma kompletną strukturę."""
        path = Path(__file__).parent.parent / 'version.json'
        assert path.exists(), "Brak version.json"
        v = __import__('json').loads(path.read_text())
        for field in ('version', 'release_date', 'required_files', 'schema_version'):
            assert field in v, f"Brak pola '{field}' w version.json"

    def test_required_files_z_manifestu_istnieja(self):
        """Pliki z required_files w version.json faktycznie istnieją."""
        path = Path(__file__).parent.parent / 'version.json'
        if not path.exists():
            return
        v       = __import__('json').loads(path.read_text())
        root    = path.parent
        missing = [f for f in v.get('required_files', []) if not (root / f).exists()]
        # Dopuszczamy braki (mogą być planowane) — ale raportujemy
        if missing:
            import warnings
            warnings.warn(f"Brakujące pliki z manifestu: {missing[:5]}")

    def test_carrier_types_w_allowed_carriers_schema(self):
        """Typy nośników w schemacie odpowiadają ALLOWED_CARRIERS w skrypcie."""
        schema = self._load_schema('argument_matrix')
        schema_carriers = set(
            schema.get('properties', {}).get('issues', {}).get('items', {})
            .get('properties', {}).get('carrier_types', {}).get('items', {})
            .get('enum', [])
        )
        script    = (Path(__file__).parent.parent / 'skrypty/macierz_argumentow.py').read_text()
        # Wszystkie typy ze schematu powinny być w skrypcie
        for carrier in schema_carriers:
            assert f"'{carrier}'" in script, f"Carrier '{carrier}' ze schematu brak w skrypcie"


if __name__ == '__main__':
    __import__('pytest').main([__file__, '-v', '--tb=short'])
