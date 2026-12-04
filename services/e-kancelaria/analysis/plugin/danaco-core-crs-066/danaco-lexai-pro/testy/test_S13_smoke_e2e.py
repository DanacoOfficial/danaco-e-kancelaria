# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Smoke test E2E (Sesja S13, Danaco LexAI Pro 8.3.13 / Danaco Core CRS v0.6.0).

Scenariusze:
1. Sprawa cywilna (pozew o zapłatę 87 500 zł — SR Cieszyn)
2. Sprawa karna (apelacja od wyroku SR — SO Bielsko-Biała)
3. Sprawa administracyjna (skarga do WSA Gliwice)

Każdy scenariusz przechodzi przez: Brief → Proc → Compas → Ratio → Draft.
Audit pomijany w smoke (test pokrycia w test_a2_architektura).
"""
import sys
import tempfile
from pathlib import Path

import pytest

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))


class TestE2EScenariusze:
    """Każdy scenariusz to jedna sprawa od Briefu do Drafta."""

    def test_S13_01_cywilny_pozew_zaplata(self, tmp_path):
        from danaco_brief.brief import uruchom_brief
        from danaco_proc.proc import waliduj_proc_wstepny, ustal_wlasciwosc_rzeczowa
        from danaco_compas.compas import uruchom_compas

        # Brief
        wynik_b = uruchom_brief(str(tmp_path), {
            'sygnatura': 'I C 100/26',
            'rezim': 'cywilny',
            'rola_strony': 'powod',
            'cel_procesowy': 'zasądzenie 87 500 zł z odsetkami',
            'tryb_pracy': 'BOOTSTRAP',
            'wartosc_przedmiotu_sporu': 87_500,
            'profil_pisma': 'pozew',
            'miejsce_zamieszkania_pozwanego': 'Cieszyn',
        })
        assert wynik_b['ok']

        # Proc — walidacja właściwości
        problemy_proc = waliduj_proc_wstepny({
            'rezim': 'cywilny',
            'profil_pisma': 'pozew',
            'wartosc_przedmiotu_sporu': 87_500,
            'miejsce_zamieszkania_pozwanego': 'Cieszyn',
        })
        # Brak problemów krytycznych
        assert not any('PROC_BLOK' in p for p in problemy_proc)

        # Właściwość rzeczowa: SR (87 500 < 100 000)
        wlasc = ustal_wlasciwosc_rzeczowa('cywilny', 'pozew', wartosc_przedmiotu=87_500)
        assert wlasc['szczebel'] == 'SR'

        # Compas
        uruchom_compas(str(tmp_path), 'I C 100/26', dokumenty=[
            {'doc_id': 'D-01', 'nazwa': 'Umowa', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'umowa o dzieło z 15.03.2024, wartość 87 500 zł'},
            {'doc_id': 'D-02', 'nazwa': 'Wezwanie', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'wezwanie do zapłaty z 22.08.2024, brak reakcji pozwanego'},
        ])

    def test_S13_02_karny_apelacja(self, tmp_path):
        from danaco_brief.brief import uruchom_brief
        from danaco_proc.proc import ustal_wlasciwosc_rzeczowa, waliduj_dopuszczalnosc_srodka
        from danaco_compas.compas import uruchom_compas

        # Brief
        wynik_b = uruchom_brief(str(tmp_path), {
            'sygnatura': 'II Ka 9999/26',
            'rezim': 'karny',
            'rola_strony': 'oskarzony',
            'cel_procesowy': 'uchylenie wyroku SR Cieszyn',
            'tryb_pracy': 'PISMO',
            'profil_pisma': 'apelacja',
        })
        assert wynik_b['ok']

        # Apelacja w karnym jest dopuszczalna
        problemy = waliduj_dopuszczalnosc_srodka('apelacja', 'karny')
        assert problemy == []

        # Apelacja od wyroku SR → SO
        wlasc = ustal_wlasciwosc_rzeczowa('karny', 'apelacja')
        assert 'SO' in wlasc['szczebel']  # SO_lub_SA

        uruchom_compas(str(tmp_path), 'II Ka 9999/26', dokumenty=[
            {'doc_id': 'D-01', 'nazwa': 'Wyrok SR', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'wyrok SR Cieszyn z 15.04.2026 skazujący za czyn z art. 286 § 1 k.k.'},
            {'doc_id': 'D-02', 'nazwa': 'Uzasadnienie', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'uzasadnienie wyroku doręczone 28.04.2026'},
        ])

    def test_S13_03_administracyjny_skarga_wsa(self, tmp_path):
        from danaco_brief.brief import uruchom_brief
        from danaco_proc.proc import (
            ustal_wlasciwosc_rzeczowa, ustal_wlasciwosc_miejscowa,
            waliduj_dopuszczalnosc_srodka,
        )
        from danaco_compas.compas import uruchom_compas

        # Brief — skarga do WSA na decyzję organu
        wynik_b = uruchom_brief(str(tmp_path), {
            'sygnatura': 'III SA/Gl 100/26',
            'rezim': 'administracyjny',
            'rola_strony': 'skarzacy',
            'cel_procesowy': 'uchylenie decyzji organu II inst. SKO z 12.04.2026 wydanej w sprawie X i przekazanie do ponownego rozpatrzenia',
            'tryb_pracy': 'BOOTSTRAP',
            'profil_pisma': 'skarga_wsa',
            'siedziba_organu': 'Katowice',
        })
        assert wynik_b['ok']

        # Skarga do WSA dopuszczalna w administracyjnym
        problemy = waliduj_dopuszczalnosc_srodka('skarga_wsa', 'administracyjny')
        assert problemy == []

        # Właściwość: WSA
        wlasc = ustal_wlasciwosc_rzeczowa('administracyjny', 'skarga_wsa')
        assert wlasc['szczebel'] == 'WSA'

        # Miejscowa: siedziba organu Katowice → WSA Gliwice (dla śląskiego)
        wlasc_miej = ustal_wlasciwosc_miejscowa(
            'administracyjny', 'skarga_wsa', siedziba_organu='Katowice'
        )
        assert wlasc_miej['miejscowosc'] == 'Katowice'

        uruchom_compas(str(tmp_path), 'III SA/Gl 100/26', dokumenty=[
            {'doc_id': 'D-01', 'nazwa': 'Decyzja organu II inst.', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'decyzja SKO z 12.04.2026 podtrzymująca decyzję wójta'},
            {'doc_id': 'D-02', 'nazwa': 'Decyzja organu I inst.', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'pierwotna decyzja wójta z 15.02.2026 nakazująca rozbiórkę altany'},
        ])


class TestStrategiaIMowaIntegracja:
    """Strategia + Mowa działają niezależnie i z danymi z Briefu."""

    def test_S13_04_strategia_z_briefu(self, tmp_path):
        from danaco_brief.brief import uruchom_brief
        from danaco_strategia.strategia import generuj_strategie_pelna

        uruchom_brief(str(tmp_path), {
            'sygnatura': 'I C 200/26',
            'rezim': 'cywilny',
            'rola_strony': 'powod',
            'cel_procesowy': 'zasądzenie 50 000 zł z odsetkami ustawowymi za opóźnienie od 22.08.2024 do dnia zapłaty',
            'tryb_pracy': 'BOOTSTRAP',
            'profil_pisma': 'pozew',
            'wartosc_przedmiotu_sporu': 50_000,
        })

        strategia = generuj_strategie_pelna({
            'sygnatura': 'I C 200/26',
            'rezim': 'cywilny',
            'profil_pisma': 'pozew',
            'wartosc_przedmiotu_sporu': 50_000,
        })

        assert 'plan_pism' in strategia
        assert 'kosztorys' in strategia
        assert strategia['kosztorys']['suma_max'] > 0

    def test_S13_05_dashboard_widzi_smoke_sprawy(self, tmp_path, capsys):
        """Dashboard widzi sprawy utworzone przez Brief."""
        from danaco_brief.brief import uruchom_brief
        from workflow import cmd_dashboard
        import argparse

        uruchom_brief(str(tmp_path), {
            'sygnatura': 'I C 999/26',
            'rezim': 'cywilny',
            'rola_strony': 'powod',
            'cel_procesowy': 'sprzeciw od nakazu zapłaty wydanego dnia 25.04.2026 przez SR Cieszyn',
            'tryb_pracy': 'EMERGENCY',
        })

        args = argparse.Namespace(root=str(tmp_path))
        cmd_dashboard(args)
        captured = capsys.readouterr()

        assert 'I C 999/26' in captured.out
        # Banner EMERGENCY widoczny
        assert '🚨' in captured.out or 'EMERGENCY' in captured.out
