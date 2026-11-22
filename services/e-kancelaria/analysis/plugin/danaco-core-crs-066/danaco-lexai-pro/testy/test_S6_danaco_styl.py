# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Testy DanacoStyl — linguistic linter (Sesja S6, Danaco LexAI Pro 8.3.7).
"""

import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(ROOT))


# ─── waliduj_styl_sn ─────────────────────────────────────────────────────────

class TestWalidatorStyluSN:

    def test_S6_01_hedging_wykryty(self):
        from danaco_styl.styl import waliduj_styl_sn
        tekst = "Wydaje się, że pozwany prawdopodobnie naruszył art. 415 k.c."
        problemy = waliduj_styl_sn(tekst)
        kody = [p['kod'] for p in problemy]
        assert any('HEDGING' in k for k in kody)
        # Co najmniej 2 wykryte: "wydaje się" i "prawdopodobnie"
        assert len(problemy) >= 2

    def test_S6_02_introduktor_pusty_ostrzezenie(self):
        from danaco_styl.styl import waliduj_styl_sn
        tekst = "Na wstępie należy wskazać że pozwany naruszył art. 415 k.c."
        problemy = waliduj_styl_sn(tekst)
        assert any(p['severity'] == 'OSTRZ' for p in problemy)

    def test_S6_03_pusta_konkluzja_ostrzezenie(self):
        from danaco_styl.styl import waliduj_styl_sn
        tekst = "Mając na uwadze powyższe, wnoszę o uchylenie wyroku."
        problemy = waliduj_styl_sn(tekst)
        assert any('PUSTE_KONKLUZJE' in p['kod'] for p in problemy)

    def test_S6_04_czysty_tekst_OK(self):
        from danaco_styl.styl import waliduj_styl_sn
        tekst = "Sąd Rejonowy naruszył art. 233 § 1 k.p.c. poprzez dowolną ocenę dowodów. Wnoszę o uchylenie wyroku."
        problemy = waliduj_styl_sn(tekst)
        assert problemy == []

    def test_S6_05_filtr_severity(self):
        from danaco_styl.styl import waliduj_styl_sn
        tekst = "Wydaje się że na wstępie należy wskazać iż pozwany naruszył prawo."
        # Tylko BLOK
        problemy = waliduj_styl_sn(tekst, severity_filter=['BLOK'])
        for p in problemy:
            assert p['severity'] == 'BLOK'
        # Tylko OSTRZ
        problemy_ostrz = waliduj_styl_sn(tekst, severity_filter=['OSTRZ'])
        for p in problemy_ostrz:
            assert p['severity'] == 'OSTRZ'


# ─── waliduj_most_argumentacyjny ─────────────────────────────────────────────

class TestMostArgumentacyjny:

    def test_S6_06_pelny_most_OK(self):
        from danaco_styl.styl import waliduj_most_argumentacyjny
        akapit = (
            "Sąd pierwszej instancji naruszył art. 233 § 1 k.p.c. poprzez "
            "dowolną ocenę dowodów (D-03, k. 14). Sąd Najwyższy w wyroku "
            "z 12.09.2018 r., V KK 234/18 wskazał, że swobodna ocena dowodów "
            "musi uwzględniać całokształt materiału. Wobec powyższego wnoszę "
            "o uchylenie wyroku w całości i przekazanie sprawy do ponownego "
            "rozpoznania."
        )
        wynik = waliduj_most_argumentacyjny(akapit)
        assert wynik['ok'], f"Brakuje: {wynik['brakujace_elementy']}"

    def test_S6_07_brak_normy(self):
        from danaco_styl.styl import waliduj_most_argumentacyjny
        akapit = (
            "Sąd niesłusznie ocenił dowody, zob. wyrok SN V KK 234/18. "
            "Wnoszę o uchylenie wyroku w całości i przekazanie do ponownego "
            "rozpoznania, gdyż uchybienie miało istotny wpływ na treść."
        )
        wynik = waliduj_most_argumentacyjny(akapit)
        assert 'norma' in wynik['brakujace_elementy']
        assert not wynik['ok']

    def test_S6_08_brak_autorytetu(self):
        from danaco_styl.styl import waliduj_most_argumentacyjny
        akapit = (
            "Sąd naruszył art. 233 § 1 k.p.c. poprzez dowolną ocenę dowodów. "
            "Wnoszę o uchylenie wyroku w całości — naruszenie miało wpływ "
            "na treść orzeczenia w sposób oczywisty."
        )
        wynik = waliduj_most_argumentacyjny(akapit)
        assert 'autorytet' in wynik['brakujace_elementy']

    def test_S6_09_brak_skutku(self):
        from danaco_styl.styl import waliduj_most_argumentacyjny
        akapit = (
            "Sąd dopuścił się naruszenia art. 233 § 1 k.p.c. poprzez dowolną "
            "ocenę dowodów. Sąd Najwyższy w wyroku V KK 234/18 wyraźnie wskazał "
            "na ten standard. Naruszenie wpłynęło istotnie na rozstrzygnięcie."
        )
        wynik = waliduj_most_argumentacyjny(akapit)
        assert 'skutek' in wynik['brakujace_elementy']

    def test_S6_10_zbyt_krotki_akapit(self):
        from danaco_styl.styl import waliduj_most_argumentacyjny
        wynik = waliduj_most_argumentacyjny("Krótki akapit.")
        assert not wynik['ok']
        assert wynik['dlugosc'] < 100


# ─── oblicz_sile_zarzutu ─────────────────────────────────────────────────────

class TestSilaZarzutu:

    def test_S6_11_zarzut_kanon_5_pkt(self):
        from danaco_styl.styl import oblicz_sile_zarzutu
        zarzut = {
            'norma_prawna': 'art. 233 § 1 k.p.c.',
            'fakty': 'Sąd dopuścił się naruszenia (D-01, k. 12)',
            'skutek': 'wnoszę o uchylenie wyroku',
            'zrodla_dokumenty': ['D-01'],
            'akapit': (
                'Sąd naruszył art. 233 § 1 k.p.c. poprzez dowolną ocenę dowodów '
                '(D-01, k. 12). Sąd Najwyższy w wyroku V KK 234/18 wskazał '
                'na ten standard. Wnoszę o uchylenie wyroku w całości.'
            ),
        }
        wynik = oblicz_sile_zarzutu(zarzut)
        assert wynik['sila'] == 5

    def test_S6_12_zarzut_slaby_1_pkt(self):
        from danaco_styl.styl import oblicz_sile_zarzutu
        zarzut = {
            'norma_prawna': 'jakieś przepisy',  # brak normy
            'fakty': 'Coś się stało',
            'skutek': 'sąd powinien rozważyć',  # brak performatywu
        }
        wynik = oblicz_sile_zarzutu(zarzut)
        assert wynik['sila'] <= 1
        assert len(wynik['rekomendacje']) >= 3

    def test_S6_13_zarzut_sredni_3_pkt(self):
        from danaco_styl.styl import oblicz_sile_zarzutu
        zarzut = {
            'norma_prawna': 'art. 286 § 1 k.k.',
            'fakty': 'Konkretny opis czynu (D-02)',
            'skutek': 'wnoszę o uchylenie',
            # brak zrodla_dokumenty osobno, ale D-02 w fakty
            # brak akapitu (5. punkt nie zaliczony)
            # brak orzeczenia w fakty
        }
        wynik = oblicz_sile_zarzutu(zarzut)
        assert wynik['sila'] == 3  # +1 norma, +1 dowod, +1 perf


# ─── waliduj_lista_kontrolna_8pkt ────────────────────────────────────────────

class TestListaKontrolna:

    def test_S6_14_pismo_pelne_8z8(self):
        from danaco_styl.styl import waliduj_lista_kontrolna_8pkt
        pismo = {
            'petitum': [{'tresc': 'wnoszę o uchylenie wyroku w całości i przekazanie sprawy'}],
            'uzasadnienie': [
                {
                    'tytul': 'I. Zarzut naruszenia art. 233 KPC',
                    'tresc': (
                        'Sąd Rejonowy naruszył art. 233 § 1 k.p.c. poprzez dowolną '
                        'ocenę dowodów (D-01, k. 14). Sąd Najwyższy w wyroku '
                        'V KK 234/18 wskazał, że swobodna ocena dowodów musi '
                        'uwzględniać całokształt materiału. W realiach niniejszej '
                        'sprawy odmowa dania wiary zeznaniom świadka X była '
                        'nieuzasadniona. Wnoszę o uchylenie wyroku w całości.'
                    ),
                },
            ],
            'argumenty_nieoczywiste': [
                {'kategoria': 'N-2', 'opis': 'Luka dowodowa przeciwnika dotycząca twierdzenia o doręczeniu wezwania'},
            ],
        }
        raport = waliduj_lista_kontrolna_8pkt(pismo)
        assert raport['pass_count'] >= 7  # ≥7/8 (punkt 3 może być N/A)

    def test_S6_15_pismo_z_hedgingiem_traci_punkty(self):
        from danaco_styl.styl import waliduj_lista_kontrolna_8pkt
        pismo = {
            'petitum': [{'tresc': 'X'}],
            'uzasadnienie': [
                {'tytul': 'I.', 'tresc': 'Wydaje się że być może doszło do naruszenia.' * 5},
            ],
        }
        raport = waliduj_lista_kontrolna_8pkt(pismo)
        # Punkt 1 (teza_bezwzgledna) i punkt 4 (brak_zakazanych) — FAIL
        assert raport['szczegolowy_raport']['1_teza_bezwzgledna'].startswith('FAIL')
        assert raport['szczegolowy_raport']['4_brak_zakazanych'].startswith('FAIL')


# ─── Spójność katalogu ────────────────────────────────────────────────────────

class TestKatalogSpojnosc:

    def test_S6_16_katalog_wczytuje_sie(self):
        from danaco_styl.styl import wczytaj_katalog
        kat = wczytaj_katalog()
        assert 'zwroty_zakazane' in kat
        assert 'wzorce_narracyjne_sn' in kat

    def test_S6_17_katalog_ma_min_15_zwrotow_hedgingu(self):
        from danaco_styl.styl import wczytaj_katalog
        kat = wczytaj_katalog()
        hedging = kat['zwroty_zakazane']['hedging']['frazy']
        assert len(hedging) >= 15

    def test_S6_18_katalog_ma_5_wzorcow_sn(self):
        from danaco_styl.styl import wczytaj_katalog
        kat = wczytaj_katalog()
        wzorce = kat['wzorce_narracyjne_sn']
        # Pomiń _kategoria
        wzorce_real = {k: v for k, v in wzorce.items() if not k.startswith('_')}
        assert len(wzorce_real) >= 5
