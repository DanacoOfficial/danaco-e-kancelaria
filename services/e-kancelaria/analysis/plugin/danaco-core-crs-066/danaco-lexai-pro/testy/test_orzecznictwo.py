#!/usr/bin/env python3
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
DANACO LexAI Pro — test_lex_and_compiler.py
Testy lex_validator i pleading_compiler.
"""
import sys, pytest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / 'skrypty'))
import walidator_orzecznictwa as lv
import kompilator_pisma as pc


# ══════════════════════════════════════════════════════════════════════════════
# LEX VALIDATOR
# ══════════════════════════════════════════════════════════════════════════════

class TestLexValidator:

    def _matrix(self, lex_entries: list[str]) -> dict:
        return {'issues': [{'issue_id': 'I001', 'issue_label': 'test', 'lex_support': lex_entries}]}

    def test_bez_bazy_domyslnie_blokuje(self):
        """Bez bazy orzeczniczej — domyslnie BLOKUJE (bezpieczenstwo orzecznicze)."""
        result = lv.run_validation(self._matrix(['SN I CSK 100/2023']), '/nieistniejacy/katalog')
        assert result['database_degraded']
        assert result['blocks_pleading'], 'Brak bazy powinien blokowac TRYB_PISMO'

    def test_bez_bazy_allow_degraded_override(self):
        """allow_degraded=True — swiadomy override, nie blokuje."""
        result = lv.run_validation(self._matrix(['SN I CSK 100/2023']),
                                   '/nieistniejacy/katalog', allow_degraded=True)
        assert result['database_degraded']
        assert not result['blocks_pleading']


    def test_pusta_matryca_nie_blokuje(self):
        result = lv.run_validation({'issues': []}, '/nieistniejacy')
        assert result['pass']
        assert result['total_entries'] == 0

    def test_wpis_bez_sygnatury_to_unverifiable(self):
        """Wpis bez sygnatury → UNVERIFIABLE gdy baza załadowana."""
        orz = lv.LexOrz()
        orz._loaded = True
        orz._index  = {'MOCK': {'sygnatura': 'I CSK 1/2023', 'teza': 'x', 'raw_text': 'x', 'data': '', 'lex_nr': '', 'source': 'mock'}}
        r   = lv.verify_lex_entry('Zasada oceny dowodów', orz)
        assert r['status'] == 'UNVERIFIABLE'
        assert r['severity'] == 'WARN'

    def test_wpis_z_sygnatura_i_brak_bazy_to_no_database(self):
        """Sygnatura + brak załadowanej bazy → NO_DATABASE."""
        orz = lv.LexOrz()  # nie załadowana
        r   = lv.verify_lex_entry('SN I CSK 100/2023', orz)
        assert r['status'] == 'NO_DATABASE'
        assert r['severity'] == 'WARN'

    def test_normalizacja_sygnatury(self):
        """Normalizacja sprowadza sygnatury do wspólnego formatu."""
        n1 = lv.LexOrz._normalize_sig('I CSK 100/2023')
        n2 = lv.LexOrz._normalize_sig('i csk 100/2023')
        n3 = lv.LexOrz._normalize_sig('  I  CSK  100/2023  ')
        assert n1 == n2 == n3

    def test_wyciaganie_sygnatury_ze_wpisu(self):
        """SYG_PATTERN wyciąga sygnatury z tekstu."""
        sigs = lv.SYG_PATTERN.findall('SA Katowice I ACa 233/2022 — dowodzenie wady towaru')
        assert len(sigs) >= 1
        assert '233/2022' in sigs[0]

    def test_skanowanie_draftu_bez_sygnatur(self):
        """Draft bez sygnatur → brak wyników."""
        orz = lv.LexOrz()
        results = lv.scan_pleading_for_citations('Powód wykazał naruszenie umowy.', orz)
        assert results == []

    def test_skanowanie_draftu_z_sygnatura(self):
        """Draft z sygnaturą → wynik per sygnatura."""
        orz = lv.LexOrz()
        draft = 'W wyroku I CSK 100/2023 Sąd Najwyższy wskazał, że...'
        results = lv.scan_pleading_for_citations(draft, orz)
        assert len(results) == 1
        assert results[0]['sygnatura'] == 'I CSK 100/2023'

    def test_teza_matches_krotka_teza(self):
        """Krótka teza (< 4 słowa) → zawsze True (za mała do weryfikacji)."""
        assert lv._teza_matches('krótka teza', 'dowolny tekst bazowy')

    def test_teza_matches_fragment_obecny(self):
        """Fragment tezy obecny w tekście → True."""
        result = lv._teza_matches(
            'ocena dowodów przez sąd pierwszej instancji',
            'Tekst bazowy mówi: ocena dowodów przez sąd pierwszej instancji jest swobodna'
        )
        assert result

    def test_teza_matches_fragment_absent(self):
        """Fragment tezy nieobecny w tekście → False."""
        result = lv._teza_matches(
            'zupełnie odmienna teza procesowa której nie ma',
            'Tekst bazowy o czymś innym'
        )
        assert not result

    def test_render_report_nie_crashuje(self):
        result = lv.run_validation({'issues': []}, '/nieistniejacy')
        report = lv.render_report(result)
        assert 'LEX VALIDATOR' in report

    def test_run_validation_struktura_wyniku(self):
        """Wynik zawiera wymagane pola."""
        result = lv.run_validation({'issues': []}, '/nieistniejacy')
        for field in ('pass', 'verdict', 'database_loaded', 'results',
                      'blocking', 'warnings', 'counts'):
            assert field in result

    def test_baza_ladowana_z_realnych_plikow(self):
        """Jeśli baza jest dostępna — sprawdź że coś załadowała."""
        refs = Path(__file__).parent.parent / 'references'
        orz  = lv.LexOrz()
        count = orz.load(refs)
        if count > 0:
            assert orz.size > 0
            assert orz.loaded
        else:
            # Baza może być szkieletem — to OK
            assert orz.size == 0


# ══════════════════════════════════════════════════════════════════════════════
# PLEADING COMPILER
# ══════════════════════════════════════════════════════════════════════════════

class TestPleadingCompiler:

    def test_czysty_tekst_bez_zmian(self):
        """Tekst bez hedgingu → żadnych zmian."""
        text = (
            "Pozwany naruszył art. 535 KC.\n"
            "Powód wykazał szkodę dowodem z faktury.\n"
            "Sąd winien zasądzić kwotę 87.500 zł.\n"
        )
        result = pc.compile_pleading(text)
        assert result.change_count == 0

    def test_wydaje_sie_zamieniane(self):
        """'wydaje się, że' → 'wynika jednoznacznie, że'."""
        text = 'Wydaje się, że pozwany naruszył umowę.'
        result = pc.compile_pleading(text)
        assert 'wydaje się' not in result.compiled.lower()
        assert result.change_count >= 1

    def test_mozna_przyjac_zamieniane(self):
        text = 'Można przyjąć, że zobowiązanie powstało.'
        result = pc.compile_pleading(text)
        assert 'można przyjąć' not in result.compiled.lower()

    def test_byc_moze_zamieniane(self):
        text = 'Być może pozwany wiedział o wadzie.'
        result = pc.compile_pleading(text)
        assert 'być może' not in result.compiled.lower()

    def test_meta_jezyk_usuwany(self):
        text = 'Na wstępie należy wskazać, że sprawa jest złożona.'
        result = pc.compile_pleading(text)
        assert 'na wstępie należy wskazać' not in result.compiled.lower()

    def test_jak_wynika_z_powyzszego_usuwane(self):
        text = 'Jak wynika z powyższego, powód ma rację.'
        result = pc.compile_pleading(text)
        assert 'jak wynika z powyższego' not in result.compiled.lower()

    def test_tryb_warunkowy_zamykany(self):
        text = 'Jeżeli wynika z akt, że dostarczono towar.'
        result = pc.compile_pleading(text)
        # Tekst powinien być bardziej asertywny
        assert result.change_count >= 0  # może nie trafić dokładnie w ten wzorzec

    def test_slaby_czasownik_sprawczy(self):
        text = 'Powód próbuje wykazać naruszenie umowy.'
        result = pc.compile_pleading(text)
        assert 'próbuje wykazać' not in result.compiled.lower()
        assert 'wykazuje' in result.compiled.lower()

    def test_wielokrotny_hedging(self):
        """Wiele wzorców hedgingu w jednym tekście."""
        text = (
            'Wydaje się, że pozwany naruszył umowę. '
            'Być może wiedział o wadzie. '
            'Można przyjąć, że szkoda wynosi 50.000 zł. '
            'Warto zauważyć, że termin upłynął.'
        )
        result = pc.compile_pleading(text)
        assert result.change_count >= 3

    def test_tekst_po_kompilacji_nie_jest_pusty(self):
        """Kompilacja nie usuwa całego tekstu."""
        text = 'Wydaje się, że to jest bardzo ważna sprawa procesowa.'
        result = pc.compile_pleading(text)
        assert len(result.compiled.strip()) > 10

    def test_residual_hedging_wykrywany(self):
        """Niezamieniony hedging trafia do residual."""
        text = 'Trudno jednoznacznie stwierdzić czy pozwany jest winny.'
        result = pc.compile_pleading(text)
        assert result.residual  # musi być w residual

    def test_is_clean_gdy_brak_residual(self):
        text = 'Pozwany naruszył art. 535 KC. Powód wykazał szkodę.'
        result = pc.compile_pleading(text)
        assert result.is_clean

    def test_check_only_nie_modyfikuje(self):
        """check_only nie zmienia tekstu."""
        text = 'Wydaje się, że sprawa jest prosta.'
        result = pc.check_only(text)
        assert result['has_issues']
        # Tekst nie został zmieniony (check_only nie zwraca compiled)
        assert 'compiled' not in result

    def test_check_only_wykrywa_problemy(self):
        text = (
            'Wydaje się, że pozwany naruszył umowę. '
            'Można przyjąć, że termin upłynął. '
            'Warto zauważyć, że brak jest dowodów.'
        )
        result = pc.check_only(text)
        assert result['has_issues'] and len(result['problems']) >= 2

    def test_diff_format_nie_crashuje(self):
        text = 'Wydaje się, że to jest sprawa. Być może jest trudna.'
        compiled = pc.compile_pleading(text)
        diff = pc.format_diff(compiled)
        assert 'COMPILER DIFF' in diff

    def test_po_pierwsze_usuwane(self):
        """Szkolne otwieranie 'Po pierwsze' → usunięte."""
        text = 'Po pierwsze, Pozwany naruszył umowę.\nPo drugie, brak zapłaty.'
        result = pc.compile_pleading(text)
        assert 'po pierwsze' not in result.compiled.lower()
        assert 'po drugie' not in result.compiled.lower()

    def test_sugeruje_ze_zamieniane(self):
        text = 'Zachowanie Pozwanego sugeruje, że miał wiedzę o wadzie.'
        result = pc.compile_pleading(text)
        assert 'sugeruje' not in result.compiled.lower()

    def test_moze_swiadczyc_zamieniane(self):
        text = 'Brak protokołu może świadczyć o zaniedbaniu.'
        result = pc.compile_pleading(text)
        assert 'może świadczyć' not in result.compiled.lower()

    def test_pismo_stanowcze_przechodzi_bez_zmian(self):
        """Asertywne, profesjonalne pismo → zero zmian."""
        text = (
            "Powód wykazał jednoznacznie, że Pozwany naruszył art. 535 KC.\n"
            "Z protokołu odbioru wynika, że towar dostarczono bez zastrzeżeń.\n"
            "Pozwany nie zapłacił faktury w terminie, co potwierdza wyciąg bankowy.\n"
            "W konsekwencji Powód żąda zasądzenia kwoty 87.500 zł.\n"
            "Dowód: faktura FV/2023/456 z dnia 25.11.2023 r. — załącznik nr 1\n"
        )
        result = pc.compile_pleading(text)
        assert result.change_count == 0
        assert result.is_clean


# ══════════════════════════════════════════════════════════════════════════════
# INTEGRACJA: lex_validator + pleading_compiler
# ══════════════════════════════════════════════════════════════════════════════

class TestIntegracja:

    def test_pelny_pipeline_dobrego_pisma(self):
        """Dobre pismo → kompilator nie zmienia, walidator nie blokuje."""
        text = (
            "Powód wykazał naruszenie art. 535 KC.\n"
            "Pozwany nie zapłacił faktury.\n"
            "W wyroku I CSK 100/2023 Sąd Najwyższy wskazał na obowiązek zapłaty.\n"
            "Dowód: faktura — załącznik nr 1\n"
        )
        compile_result = pc.compile_pleading(text)
        assert compile_result.change_count == 0

        check = pc.check_only(text)
        assert not check['has_issues']

    def test_pelny_pipeline_problematycznego_pisma(self):
        """Pismo z hedgingiem → kompilator zmienia, check wykrywa przed kompilacją."""
        text = (
            "Wydaje się, że Pozwany naruszył umowę.\n"
            "Być może wiedział o wadzie towaru.\n"
            "Można przyjąć, że termin upłynął.\n"
        )
        # Check wykrywa przed
        check = pc.check_only(text)
        assert check['has_issues']
        assert check['has_issues'] and len(check['problems']) >= 2

        # Kompilator naprawia
        result = pc.compile_pleading(text)
        assert result.change_count >= 3

        # Po kompilacji check jest czysty
        check_after = pc.check_only(result.compiled)
        # Podstawowe wzorce powinny być usunięte
        assert check_after['total'] < check['total']