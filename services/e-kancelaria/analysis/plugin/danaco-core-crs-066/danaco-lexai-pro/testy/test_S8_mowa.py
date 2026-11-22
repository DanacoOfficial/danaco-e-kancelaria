# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""Testy DanacoMowa (Sesja S8, Danaco LexAI Pro 8.3.9)."""
import sys
from pathlib import Path
import pytest

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))


class TestPlanPrzesluchan:

    def test_S8_01_wlasny_swiadek_pytania_otwarte(self):
        from danaco_mowa.mowa import generuj_plan_przesluchan
        plan = generuj_plan_przesluchan([{
            'imie_nazwisko': 'Jan Kowalski',
            'powolany_przez': 'powod',
            'cel': 'POTWIERDZENIE_FAKTU',
            'fakty_kluczowe': ['umowa zawarta w marcu 2024', 'cena 50 000 zł'],
        }], rola_strony='powod')
        assert plan[0]['wlasny'] is True
        assert any('Proszę powiedzieć' in p for p in plan[0]['pytania_planowane'])

    def test_S8_02_obcy_swiadek_pytania_kontrolne(self):
        from danaco_mowa.mowa import generuj_plan_przesluchan
        plan = generuj_plan_przesluchan([{
            'imie_nazwisko': 'Anna Nowak',
            'powolany_przez': 'pozwany',
            'cel': 'PODWAZENIE_WIARYGODNOSCI',
            'fakty_kluczowe': ['rzekomy ustny kontrakt'],
            'punkty_atakujace': ['relacja rodzinna z pozwanym', 'zmiana zeznań względem postępowania przygotowawczego'],
        }], rola_strony='powod')
        assert plan[0]['wlasny'] is False
        # Pytania powinny być kontrolne (Czy potwierdza...)
        assert any('Czy potwierdza' in p for p in plan[0]['pytania_planowane'])
        # Wniosek o niewiarygodność
        assert any('niewiarygodne' in w.lower() for w in plan[0]['wnioski_proceduralne'])


class TestMowaKoncowa:

    def test_S8_03_mowa_koncowa_ma_5_sekcji(self):
        from danaco_mowa.mowa import generuj_mowe_koncowa
        mowa = generuj_mowe_koncowa(
            rezim='cywilny',
            rola_strony='powod',
            teza_glowna='Powództwo zasługuje na uwzględnienie w całości.',
            zarzuty_glowne=[],
            dowody_kluczowe=[],
            petitum=[{'tresc': 'zasądzić 50 000 zł'}],
        )
        assert len(mowa['sekcje']) == 5
        sekcje_nazwy = [s['sekcja'] for s in mowa['sekcje']]
        assert 'Rama' in sekcje_nazwy[0]
        assert 'Konkluzja' in sekcje_nazwy[-1]

    def test_S8_04_priorytetyzacja_zarzutow_po_sile(self):
        from danaco_mowa.mowa import generuj_mowe_koncowa
        zarzuty = [
            {'norma_prawna': 'art. 415 k.c.', 'argumentacja': 'X'},
            {'norma_prawna': 'art. 471 k.c.', 'argumentacja': 'Y'},
            {'norma_prawna': 'art. 5 k.c.', 'argumentacja': 'Z'},
        ]
        sila = {0: {'sila': 2}, 1: {'sila': 5}, 2: {'sila': 1}}
        mowa = generuj_mowe_koncowa(
            rezim='cywilny', rola_strony='powod', teza_glowna='X',
            zarzuty_glowne=zarzuty, dowody_kluczowe=[], petitum=[],
            sila_zarzutow=sila,
        )
        # Sekcja III (subsumpcja) — najsilniejszy zarzut (norma 471 KC z siłą 5) na pierwszym miejscu
        sekcja_sub = mowa['sekcje'][2]  # III. Subsumpcja
        pierwszy_zarzut = sekcja_sub['zarzuty_w_kolejnosci'][0]
        assert '471' in pierwszy_zarzut['norma']

    def test_S8_05_konkluzja_dostosowana_do_roli(self):
        from danaco_mowa.mowa import generuj_mowe_koncowa
        m_powod = generuj_mowe_koncowa('cywilny', 'powod', 'X', [], [], [])
        m_pozwany = generuj_mowe_koncowa('cywilny', 'pozwany', 'X', [], [], [])
        m_oskarzony = generuj_mowe_koncowa('karny', 'oskarzony', 'X', [], [], [])

        assert 'zasądzenie' in m_powod['sekcje'][-1]['tresc'].lower()
        assert 'oddalenie' in m_pozwany['sekcje'][-1]['tresc'].lower()
        assert any(s in m_oskarzony['sekcje'][-1]['tresc'].lower()
                   for s in ['uniewinnieni', 'umorzeni'])


class TestAntiCross:

    def test_S8_06_anti_cross_zawiera_zasady(self):
        from danaco_mowa.mowa import generuj_anti_cross
        ac = generuj_anti_cross(
            swiadek_imie='Jan Kowalski',
            fakty_swiadek_zna=['Widziałem zawarcie umowy'],
            luki_swiadka=['Nie znam treści umowy'],
        )
        assert 'PRAWDĘ' in ' '.join(ac['zasady_ogolne']) or 'prawdę' in ' '.join(ac['zasady_ogolne']).lower()
        assert any('233' in z for z in ac['zasady_ogolne'])  # art. 233 KK krzywoprzysięstwo

    def test_S8_07_anti_cross_obejmuje_luki(self):
        from danaco_mowa.mowa import generuj_anti_cross
        ac = generuj_anti_cross(
            swiadek_imie='X',
            fakty_swiadek_zna=['Y'],
            luki_swiadka=['Treść umowy', 'Wcześniejsze rozmowy stron'],
        )
        assert len(ac['twoje_luki']) == 2

    def test_S8_08_pytania_przewidywane_obecne(self):
        from danaco_mowa.mowa import generuj_anti_cross
        ac = generuj_anti_cross('X', [], [])
        # Domyślnie 4 pytania przewidywane
        assert len(ac['pytania_przewidywane']) >= 4
        # Każde z rekomendowaną odpowiedzią
        for p in ac['pytania_przewidywane']:
            assert 'pytanie' in p and 'rekomendowana_odpowiedz' in p


class TestPunktyKluczoweSwiadka:

    def test_S8_09_brak_pokrycia_zwraca_zero(self):
        from danaco_mowa.mowa import oblicz_punkty_kluczowe_swiadka
        wynik = oblicz_punkty_kluczowe_swiadka(
            fakty_swiadek_zna=['Lubi gołębie hodować'],
            fakty_sporne=['Zawarcie umowy 15 marca 2024'],
        )
        assert wynik['sila_swiadka'] == 0

    def test_S8_10_pokrycie_kluczowych_faktow(self):
        from danaco_mowa.mowa import oblicz_punkty_kluczowe_swiadka
        wynik = oblicz_punkty_kluczowe_swiadka(
            fakty_swiadek_zna=[
                'Widziałem zawarcie umowy między stronami marcu 2024',
                'Słyszałem rozmowę wartości 50 tysięcy złotych',
            ],
            fakty_sporne=[
                'Zawarcie umowy między stronami',
                'Wartość umowy 50 tysięcy',
            ],
        )
        # Heurystyka pokrywa co najmniej 1 fakt sporny
        assert wynik['sila_swiadka'] >= 1
        assert len(wynik['pokrycie_faktow_spornych']) >= 1
