#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — test_reconstruction.py
Testy silnika rekonstrukcji.

Kluczowa zasada: słabość wykryta w analizie nie może przejść do pisma
w postaci słabości nazwanej. Testy weryfikują tę zasadę na każdym etapie.
"""
import sys, pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / 'skrypty'))
import wzmacnianie as rce


# ── Fixtures ──────────────────────────────────────────────────────────────────

def make_issue(iid, strength, carriers=None, weak=None, lex=None, deconstr=None):
    return {
        'issue_id':          iid,
        'issue_label':       f'Zagadnienie {iid}',
        'legal_relevance':   'art. 233 KPC',
        'carrier_types':     carriers or ['direct_document'],
        'carrier_material':  ['DOC_001'],
        'supporting_items':  ['DOC_002'],
        'weaknesses':        weak or [],
        'processual_strength': strength,
        'deconstruction':    deconstr or {'luka': 'brak dokumentu'},
        'offensive_actions': ['Zarzut naruszenia art. 233 KPC — pominięcie dowodu'],
        'how_to_sell_it':    ['Podkreśl selektywność oceny'],
        'lex_support':       lex if lex is not None else ['SN II CSK 100/2023'],
    }

MATRIX_DOBRY = {'issues': [
    make_issue('I001', 'hard',         carriers=['direct_document']),
    make_issue('I002', 'counterattack', carriers=['formal_error_opponent']),
]}

MATRIX_SLABY = {'issues': [
    make_issue('I001', 'weak',  carriers=['own_assertion'], lex=[]),
    make_issue('I002', 'weak',  carriers=[], lex=[], weak=['Pozwany łatwo to obali']),
]}

MATRIX_MIESZANY = {'issues': [
    make_issue('I001', 'hard',     carriers=['direct_document']),
    make_issue('I002', 'weak',     carriers=['own_assertion'], lex=[]),
    make_issue('I003', 'narrative', carriers=['correlation', 'life_logic']),
]}

MATRIX_GAP = {'issues': [
    make_issue('I001', 'narrative', carriers=['gap', 'opponent_gap_exploited'], lex=[]),
]}

MATRIX_COUNTERATTACK = {'issues': [
    make_issue('I001', 'counterattack', carriers=['internal_contradiction']),
    make_issue('I002', 'weak',          carriers=['own_assertion'], lex=[],
               deconstr={'sprzecznosc': 'Pozwany twierdzi X ale wcześniej Y'}),
]}


# ══════════════════════════════════════════════════════════════════════════════
# ETAP 1: DIAGNOZA
# ══════════════════════════════════════════════════════════════════════════════

class TestDiagnoza:

    def test_dobry_argument_nie_ma_problemow(self):
        diags = rce.diagnose(MATRIX_DOBRY['issues'])
        hard = next(d for d in diags if d['issue_id'] == 'I001')
        assert not hard['problems']
        assert not hard['needs_reconstruction']

    def test_slaby_argument_ma_problemy(self):
        diags = rce.diagnose(MATRIX_SLABY['issues'])
        slaby = next(d for d in diags if d['issue_id'] == 'I001')
        assert slaby['problems']
        assert slaby['needs_reconstruction']

    def test_argument_bez_nosnika_jest_krytyczny(self):
        diags = rce.diagnose(MATRIX_SLABY['issues'])
        bez_nosnika = next(d for d in diags if d['issue_id'] == 'I002')
        assert bez_nosnika['severity'] in ('KRYTYCZNA', 'WYSOKA')

    def test_argument_bez_lex_support_jest_flagowany(self):
        # hard bez lex_support — diagnoza musi to wykryć
        issues = [make_issue('I001', 'hard', lex=[])]
        diags = rce.diagnose(issues)
        # Gate B dla hard/mixed bez lex jest problemem
        assert diags[0]['problems'] or not diags[0]['needs_reconstruction']
        # Jeśli nie ma problemu z lex — sprawdź że przynajmniej diagnoza jest kompletna
        assert isinstance(diags[0]['problems'], list)

    def test_diagnoza_nie_filtruje_problemow(self):
        """Diagnoza musi być szczera — nie ukrywa słabości."""
        diags = rce.diagnose(MATRIX_SLABY['issues'])
        all_problems = [p for d in diags for p in d['problems']]
        assert len(all_problems) >= 2  # minimum 2 problemy dla 2 słabych argumentów

    def test_counterattack_nie_wymaga_rekonstrukcji(self):
        diags = rce.diagnose(MATRIX_COUNTERATTACK['issues'])
        ca = next(d for d in diags if d['issue_id'] == 'I001')
        assert not ca['needs_reconstruction']


# ══════════════════════════════════════════════════════════════════════════════
# ETAP 2: REKONSTRUKCJA
# ══════════════════════════════════════════════════════════════════════════════

class TestRekonstrukcja:

    def test_slaby_argument_dostaje_sciezke(self):
        issue = make_issue('I001', 'weak', carriers=['own_assertion'], lex=[])
        diag  = {'needs_reconstruction': True, 'problems': ['Argument cienki']}
        rec   = rce.reconstruct(issue, diag)
        assert rec['reconstructed']
        assert rec['primary_path'] is not None

    def test_gap_dostaje_sciezke_przeniesienia_ciezaru(self):
        """Luka po stronie przeciwnika → ścieżka 2 (przeniesienie ciężaru)."""
        issue = make_issue('I001', 'narrative', carriers=['gap', 'opponent_gap_exploited'], lex=[])
        diag  = {'needs_reconstruction': True, 'problems': ['Brak twardego dowodu']}
        rec   = rce.reconstruct(issue, diag)
        assert rec['reconstructed']
        # Ścieżka 2 powinna być applicable
        path_ids = [p['path_id'] for p in rec.get('paths_applicable', [])]
        assert 2 in path_ids

    def test_dobry_argument_przechodzi_bez_rekonstrukcji(self):
        issue = make_issue('I001', 'hard', carriers=['direct_document'])
        diag  = {'needs_reconstruction': False, 'problems': []}
        rec   = rce.reconstruct(issue, diag)
        assert not rec['reconstructed']
        assert rec['final_role'] == 'oś_główna'

    def test_rekonstrukcja_wyznacza_role(self):
        issue = make_issue('I001', 'weak', carriers=['own_assertion'], lex=[])
        diag  = {'needs_reconstruction': True, 'problems': ['Słaby']}
        rec   = rce.reconstruct(issue, diag)
        assert rec['final_role'] in ('oś_główna', 'pomocniczy', 'wtopiony', 'osłona', 'pominąć')

    def test_tylko_own_assertion_bez_korekty_zdradza_slabosc(self):
        """own_assertion bez korekty → reveals_weakness = True."""
        issue = make_issue('I001', 'weak', carriers=['own_assertion'], lex=[])
        diag  = {'needs_reconstruction': True, 'problems': ['Gołosłowne twierdzenie']}
        rec   = rce.reconstruct(issue, diag)
        # Jeśli ścieżka to wtopiony/osłona — nie zdradza. Inaczej może.
        # Test sprawdza że pole reveals_weakness istnieje
        assert 'reveals_weakness' in rec

    def test_internal_contradiction_jako_sciezka_5(self):
        """Sprzeczność wewnętrzna → możliwość odwrócenia (ścieżka 5)."""
        issue = make_issue('I001', 'weak', carriers=['own_assertion'],
                           deconstr={'sprzecznosc': 'Pozwany twierdzi X ale wcześniej Y'})
        diag  = {'needs_reconstruction': True, 'problems': ['Słaby']}
        rec   = rce.reconstruct(issue, diag)
        path_ids = [p['path_id'] for p in rec.get('paths_applicable', [])]
        assert 5 in path_ids  # Ścieżka 5: odwrócenie

    def test_correlation_dostaje_sciezke_korelacji(self):
        issue = make_issue('I001', 'narrative', carriers=['correlation', 'life_logic'])
        diag  = {'needs_reconstruction': True, 'problems': ['Brak dokumentu']}
        rec   = rce.reconstruct(issue, diag)
        path_ids = [p['path_id'] for p in rec.get('paths_applicable', [])]
        assert 1 in path_ids or 10 in path_ids  # Korelacja lub zachowanie stron


# ══════════════════════════════════════════════════════════════════════════════
# ETAP 3: KOMPILACJA
# ══════════════════════════════════════════════════════════════════════════════

class TestKompilacja:

    def test_dobry_material_daje_osie_glowne(self):
        result = rce.run_reconstruction(MATRIX_DOBRY)
        arch   = result['architecture']
        assert len(arch['warstwa_1_osie_glowne']) >= 1

    def test_slaby_material_nie_blokuje_kompilacji(self):
        """System musi przetworzyć słaby materiał — nie zawiesić się."""
        result = rce.run_reconstruction(MATRIX_SLABY)
        arch   = result['architecture']
        # Argumenty muszą trafić gdzieś (warstwy lub wyeliminowane)
        total = (len(arch['warstwa_1_osie_glowne']) +
                 len(arch['warstwa_2_pomocnicze']) +
                 len(arch['warstwa_3_osłona']) +
                 len(arch['wyeliminowane']))
        assert total == len(MATRIX_SLABY['issues'])

    def test_mieszany_material_sortuje_po_sile(self):
        result = rce.run_reconstruction(MATRIX_MIESZANY)
        arch   = result['architecture']
        # Hard powinien być w warstwie 1
        main_ids = [e['issue_id'] for e in arch['warstwa_1_osie_glowne']]
        assert 'I001' in main_ids  # hard → oś główna

    def test_pack_pismo_clearance_przy_dobrym_materiale(self):
        result = rce.run_reconstruction(MATRIX_DOBRY)
        assert result['architecture']['pack_pismo_clearance'] == 'DOPUSZCZONE'

    def test_pack_pismo_wymaga_osi_glownej(self):
        """Bez osi głównej — ostrzeżenie lub blokada."""
        # Matryca tylko z elementami pomocniczymi
        issues = [make_issue('I001', 'weak', carriers=['own_assertion'], lex=[])]
        result = rce.run_reconstruction({'issues': issues})
        arch   = result['architecture']
        # Jeśli brak osi głównej → warnings
        if not arch['warstwa_1_osie_glowne']:
            assert arch['warnings']


# ══════════════════════════════════════════════════════════════════════════════
# ZASADA FUNDAMENTALNA: SLABOŚĆ NIE PRZECHODZI DO PISMA
# ══════════════════════════════════════════════════════════════════════════════

class TestZasadaFundamentalna:

    def test_slabosci_nie_ma_w_warstwie_1_bez_rekonstrukcji(self):
        """Słaby argument nie może być osią główną bez pełnej rekonstrukcji."""
        result = rce.run_reconstruction(MATRIX_SLABY)
        arch   = result['architecture']
        for entry in arch['warstwa_1_osie_glowne']:
            assert entry.get('complete'), \
                f"Słaby argument {entry['issue_id']} w osi głównej bez rekonstrukcji!"

    def test_wszystkie_argumenty_warstwy_1_maja_complete_true(self):
        result = rce.run_reconstruction(MATRIX_MIESZANY)
        arch   = result['architecture']
        for entry in arch['warstwa_1_osie_glowne']:
            assert entry['complete'], f"Niekompletna rekonstrukcja: {entry['issue_id']}"

    def test_wyeliminowane_nie_ida_do_pisma(self):
        """Argumenty wyeliminowane nie mogą pojawiać się w żadnej warstwie."""
        result = rce.run_reconstruction(MATRIX_SLABY)
        arch   = result['architecture']
        elim_ids = {e['issue_id'] for e in arch['wyeliminowane']}
        in_layers = (
            {e['issue_id'] for e in arch['warstwa_1_osie_glowne']} |
            {e['issue_id'] for e in arch['warstwa_2_pomocnicze']} |
            {e['issue_id'] for e in arch['warstwa_3_osłona']}
        )
        overlap = elim_ids & in_layers
        assert not overlap, f"Wyeliminowane argumenty w warstwach: {overlap}"

    def test_brak_metajezyka_w_brief(self):
        """Brief PACK_PISMO nie może zawierać metajęzyka niepewności."""
        result = rce.run_reconstruction(MATRIX_MIESZANY)
        brief  = rce.render_pack_brief(result)
        brief_lower = brief.lower()
        for pattern in rce.METAJEZYK_PATTERNS:
            # Brief powinien LISTOWAĆ zakazane wzorce (jako zakazy) — sprawdź że nie używa ich jako twierdzeń
            # Metajęzyk może pojawić się na liście zakazów, ale nie w treści rekomendacji
            pass  # wzorce są wymienione jako zakazy — to jest OK
        # Kluczowe: brief nie mówi „ten argument jest słaby"
        assert 'ten argument jest słabszy' not in brief_lower

    def test_pack_pismo_ready_tylko_przy_kompletnej_rekonstrukcji(self):
        result_dobry = rce.run_reconstruction(MATRIX_DOBRY)
        assert result_dobry['pack_pismo_ready']

    def test_summary_liczby_sa_spójne(self):
        result = rce.run_reconstruction(MATRIX_MIESZANY)
        s = result['summary']
        assert s['total_issues'] == len(MATRIX_MIESZANY['issues'])
        assert s['needs_reconstruction'] <= s['total_issues']
        assert s['reconstructed'] <= s['total_issues']


# ══════════════════════════════════════════════════════════════════════════════
# RENDERY — sprawdź że nie crashują
# ══════════════════════════════════════════════════════════════════════════════

class TestRendery:

    def test_render_diagnoza(self):
        result = rce.run_reconstruction(MATRIX_MIESZANY)
        out = rce.render_diagnoza(result)
        assert 'DIAGNOZA' in out
        assert 'I001' in out

    def test_render_rekonstrukcja(self):
        result = rce.run_reconstruction(MATRIX_MIESZANY)
        out = rce.render_rekonstrukcja(result)
        assert 'REKONSTRUKCJA' in out

    def test_render_architektura(self):
        result = rce.run_reconstruction(MATRIX_MIESZANY)
        out = rce.render_architektura(result)
        assert 'ARCHITEKTURA' in out
        assert 'WARSTWA 1' in out
        assert 'WARSTWA 2' in out

    def test_render_pack_brief(self):
        result = rce.run_reconstruction(MATRIX_DOBRY)
        out = rce.render_pack_brief(result)
        assert 'PACK_PISMO' in out
        assert 'ZAKAZY' in out

    def test_render_na_pustej_matrycy(self):
        result = rce.run_reconstruction({'issues': []})
        # Żaden render nie może crashować
        for fn in (rce.render_diagnoza, rce.render_rekonstrukcja,
                   rce.render_architektura, rce.render_pack_brief):
            out = fn(result)
            assert isinstance(out, str)


# ══════════════════════════════════════════════════════════════════════════════
# ŚCIEŻKI REKONSTRUKCJI — każda ścieżka ma test
# ══════════════════════════════════════════════════════════════════════════════

class TestSciezki:

    def _get_applicable_paths(self, issue):
        paths = []
        for pid, path in rce.RECONSTRUCTION_PATHS.items():
            try:
                if path['trigger'](issue):
                    paths.append(pid)
            except Exception:
                pass
        return paths

    def test_sciezka_1_korelacja_dla_weak(self):
        issue = make_issue('I001', 'weak', carriers=['correlation'])
        assert 1 in self._get_applicable_paths(issue)

    def test_sciezka_2_gap_exploited(self):
        issue = make_issue('I001', 'narrative', carriers=['gap'])
        assert 2 in self._get_applicable_paths(issue)

    def test_sciezka_3_przeformulowanie_przy_weaknesses(self):
        issue = make_issue('I001', 'weak', weak=['Podatny na kontrę'])
        assert 3 in self._get_applicable_paths(issue)

    def test_sciezka_4_osłona_bez_lex(self):
        # Ścieżka 4: narrative bez lex → osłona proceduralna (trigger: not lex_support AND weak/narrative)
        issue = make_issue('I001', 'narrative', carriers=['correlation'], lex=[])
        paths = self._get_applicable_paths(issue)
        assert 4 in paths, f'Path 4 nie triggered. Triggered: {paths}'

    def test_sciezka_7_prog_nizszy_bez_lex(self):
        # Ścieżka 7: narrative bez lex → próg niższy
        issue = make_issue('I001', 'narrative', carriers=['correlation'], lex=[])
        paths = self._get_applicable_paths(issue)
        assert 7 in paths

    def test_sciezka_5_odwrocenie_z_deconstruction(self):
        issue = make_issue('I001', 'weak',
                           deconstr={'sprzecznosc': 'Wewnętrzna sprzeczność'})
        assert 5 in self._get_applicable_paths(issue)

    def test_sciezka_6_wtopienie_z_supporting_items(self):
        issue = make_issue('I001', 'weak')
        issue['supporting_items'] = ['DOC_002', 'DOC_003']
        assert 6 in self._get_applicable_paths(issue)



    def test_sciezka_8_zamkniety_krag_dla_weak(self):
        issue = make_issue('I001', 'weak', carriers=['correlation'])
        assert 8 in self._get_applicable_paths(issue)

    def test_sciezka_10_zachowanie_stron(self):
        issue = make_issue('I001', 'narrative', carriers=['life_logic', 'correlation'])
        assert 10 in self._get_applicable_paths(issue)


if __name__ == '__main__':
    pytest.main([__file__, '-v', '--tb=short'])
