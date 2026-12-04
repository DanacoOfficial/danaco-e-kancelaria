# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
"""
Test regresyjny S14 — Gate 6 DanacoStyl wpięty w pipeline audytu (v8.3.14).

Zamyka lukę K1: przed v8.3.14 DanacoStyl był martwym kodem, mimo że SKILL.md
deklarował go jako moduł produkcyjny ("39 zwrotów zakazanych", "skala siły
zarzutu 1-5", "lista kontrolna 8 pkt"). Po v8.3.14 Gate 6 jest aktywny w
audicie i raportuje pełen raport jakości pisma.

Trzy poziomy rygoru:
  - liberalny (domyślny) — informacyjny, nie blokuje
  - rygor — blokady WYSOKA przy pass_8<4 lub siła<2.0
  - sciezka_sn — blokady WYSOKA przy pass_8<6 lub siła<3.0
"""
import unittest
import tempfile
import shutil


class TestGate6Liberalny(unittest.TestCase):
    """Gate 6 w trybie liberalnym (domyślny) — generuje raport, nie blokuje."""

    def setUp(self):
        self.tmpdir = tempfile.mkdtemp()
        from danaco_brief.brief import uruchom_brief
        from danaco_compas.compas import uruchom_compas
        from danaco_ratio.ratio import uruchom_ratio
        from danaco_draft.draft import uruchom_draft
        uruchom_brief(self.tmpdir, {
            'sygnatura': 'I C 100/26', 'rezim': 'cywilny',
            'rola_strony': 'powod', 'cel_procesowy': 'zasądzenie kwoty 50 000 zł',
            'tryb_pracy': 'BOOTSTRAP',
        })
        uruchom_compas(self.tmpdir, 'I C 100/26', dokumenty=[
            {'doc_id': 'D-01', 'nazwa': 'Umowa', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'umowa pożyczki na 50 000 zł z dnia 12.03.2024'},
            {'doc_id': 'D-02', 'nazwa': 'Wezwanie', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'wezwanie do zapłaty z dnia 15.10.2024'},
        ])
        uruchom_ratio(
            root=self.tmpdir, sygnatura='I C 100/26',
            subsumpcje=[{'przedmiot': 'Roszczenie', 'norma_prawna': 'art. 720 § 1 k.c.',
                          'fakty': 'Pożyczka udzielona pisemnie', 'wynik': 'Zwrot',
                          'zrodla_dokumenty': ['D-01']}],
            rejestr_argumentow=[
                {'kategoria': 'ATUT_WLASNY', 'tresc': 'Pisemna umowa'},
                {'kategoria': 'ATUT_PRZECIWNIKA', 'tresc': 'Może podnieść zarzut potrącenia'},
                {'kategoria': 'KONTRARGUMENT', 'tresc': 'Brak dokumentów po stronie pozwanego'},
            ],
            macierz_ryzyka=[
                {'kategoria': 'PROCESOWE', 'profil': 'NISKI', 'opis': 'X', 'mitigacja': 'Y'},
                {'kategoria': 'DOWODOWE', 'profil': 'ŚREDNI', 'opis': 'X', 'mitigacja': 'Y'},
                {'kategoria': 'KOSZTOWE', 'profil': 'NISKI', 'opis': 'X', 'mitigacja': 'Y'},
            ],
            pvp={'warianty': {
                'A': {'teoria_sprawy': 'A', 'srodki': ['x'],
                      'ocena_ryzyka': 'NISKIE', 'szanse_powodzenia': '60%'},
                'B': {'teoria_sprawy': 'B', 'srodki': ['x'],
                      'ocena_ryzyka': 'NISKIE', 'szanse_powodzenia': '70%'},
                'C': {'teoria_sprawy': 'C', 'srodki': ['x'],
                      'ocena_ryzyka': 'WYSOKIE', 'szanse_powodzenia': '40%'},
            }},
            rekomendacja={'wybrany_wariant': 'B', 'uzasadnienie': 'Najwyższe szanse najniższe ryzyko strategii'},
        )
        uruchom_draft(
            root=self.tmpdir, sygnatura='I C 100/26',
            profil_pisma='pozew',
            komparycja={'oznaczenie_sadu': 'SR Cieszyn', 'sygnatura': 'I C 100/26',
                         'strony': 'Powód: A; Pozwany: B', 'oznaczenie_pisma': 'POZEW'},
            petitum=[{'tresc': 'zasądzenie kwoty 50 000 zł'}],
            uzasadnienie=[
                {'tytul': 'I.', 'tresc': 'Stan faktyczny pełen narracji procesowej z konkretami. ' * 5},
                {'tytul': 'II.', 'tresc': ('Na podstawie art. 720 § 1 k.c. — pożyczkobiorca jest zobowiązany do zwrotu, por. wyrok SN z 12.09.2018 r., V CSK 234/18. Wnoszę o zasądzenie. ') * 3},
                {'tytul': 'III.', 'tresc': 'Wnioski końcowe powtarzające petitum w narracji. ' * 5},
            ],
        )

    def tearDown(self):
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_gate6_jest_w_wynikach_audytu(self):
        """Gate 6 pojawia się w wyniku audytu (nie tylko Gate 0-5)."""
        from danaco_audit.audit import uruchom_audit
        wynik = uruchom_audit(self.tmpdir, 'I C 100/26')
        self.assertIn('gate6', wynik['gates'])

    def test_gate6_liberalny_nie_blokuje_minimalnego_pisma(self):
        """W trybie liberalnym Gate 6 nie blokuje — raportuje informacyjnie."""
        from danaco_audit.audit import uruchom_audit
        wynik = uruchom_audit(self.tmpdir, 'I C 100/26')
        # Gate 6 w trybie liberalnym powinien być OK nawet dla minimalnych pism
        self.assertTrue(wynik['gates']['gate6'])

    def test_gate6_zawiera_raport_8pkt(self):
        """Gate 6 zwraca raport_8pkt z DanacoStyl."""
        from danaco_audit.audit import uruchom_audit
        wynik = uruchom_audit(self.tmpdir, 'I C 100/26')
        # raport_8pkt jest w audit_wynik.gate6
        # (sprawdzimy przez vault — uruchom_audit zapisuje audit_wynik)
        from danaco_index.index import DanacoIndex
        idx = DanacoIndex(self.tmpdir, 'I C 100/26')
        audit_wynik = idx.load('audit_wynik')
        self.assertIn('gate6', audit_wynik)
        self.assertIn('raport_8pkt', audit_wynik['gate6'])
        self.assertIn('pass_count', audit_wynik['gate6']['raport_8pkt'])


class TestGate6Rygor(unittest.TestCase):
    """Gate 6 w trybie rygor — blokady przy pass_8<4 lub siła<2.0."""

    def setUp(self):
        # Pismo z BARDZO słabą jakością — wiele hedgingu
        self.tmpdir = tempfile.mkdtemp()
        from danaco_brief.brief import uruchom_brief
        from danaco_compas.compas import uruchom_compas
        from danaco_ratio.ratio import uruchom_ratio
        from danaco_draft.draft import uruchom_draft
        uruchom_brief(self.tmpdir, {
            'sygnatura': 'I C 200/26', 'rezim': 'cywilny',
            'rola_strony': 'powod', 'cel_procesowy': 'zasądzenie kwoty od pozwanego',
            'tryb_pracy': 'BOOTSTRAP',
        })
        uruchom_compas(self.tmpdir, 'I C 200/26', dokumenty=[
            {'doc_id': 'D-01', 'nazwa': 'Umowa', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'umowa pożyczki na 50 000 zł z dnia 12.03.2024'},
            {'doc_id': 'D-02', 'nazwa': 'Wezwanie', 'rola': 'RDZEŃ',
             'kluczowe_fakty': 'wezwanie do zapłaty z dnia 15.10.2024'},
        ])
        uruchom_ratio(
            root=self.tmpdir, sygnatura='I C 200/26',
            subsumpcje=[{'przedmiot': 'X', 'norma_prawna': 'art. 720 § 1 k.c.',
                          'fakty': 'X', 'wynik': 'Y', 'zrodla_dokumenty': ['D-01']}],
            rejestr_argumentow=[
                {'kategoria': 'ATUT_WLASNY', 'tresc': 'X'},
                {'kategoria': 'ATUT_PRZECIWNIKA', 'tresc': 'Y'},
                {'kategoria': 'KONTRARGUMENT', 'tresc': 'Z'},
            ],
            macierz_ryzyka=[
                {'kategoria': 'PROCESOWE', 'profil': 'NISKI', 'opis': 'X', 'mitigacja': 'Y'},
                {'kategoria': 'DOWODOWE', 'profil': 'ŚREDNI', 'opis': 'X', 'mitigacja': 'Y'},
                {'kategoria': 'KOSZTOWE', 'profil': 'NISKI', 'opis': 'X', 'mitigacja': 'Y'},
            ],
            pvp={'warianty': {
                'A': {'teoria_sprawy': 'A', 'srodki': ['x'], 'ocena_ryzyka': 'NISKIE', 'szanse_powodzenia': '60%'},
                'B': {'teoria_sprawy': 'B', 'srodki': ['x'], 'ocena_ryzyka': 'NISKIE', 'szanse_powodzenia': '70%'},
                'C': {'teoria_sprawy': 'C', 'srodki': ['x'], 'ocena_ryzyka': 'WYSOKIE', 'szanse_powodzenia': '40%'},
            }},
            rekomendacja={'wybrany_wariant': 'B', 'uzasadnienie': 'Najwyższe szanse najniższe ryzyko strategii'},
        )
        uruchom_draft(
            root=self.tmpdir, sygnatura='I C 200/26',
            profil_pisma='pozew',
            komparycja={'oznaczenie_sadu': 'SR Cieszyn', 'sygnatura': 'I C 200/26',
                         'strony': 'Powód: A; Pozwany: B', 'oznaczenie_pisma': 'POZEW'},
            petitum=[{'tresc': 'zasądzenie kwoty 50 000 zł'}],
            # Pismo BEZ hedgingu (Gate 4 nie zablokuje), ale o słabej jakości
            # — wystarczy by przejść Draft, ale słabe by Gate 6 w rygorze raportował
            uzasadnienie=[
                {'tytul': 'I.', 'tresc': 'Stan faktyczny opisany krótko bez konkretów ani odniesień do dokumentów. Pozwany nie wywiązał się z umowy zawartej dnia 12.03.2024. ' * 3},
                {'tytul': 'II.', 'tresc': 'Roszczenie zasadne na podstawie art. 720 § 1 k.c. Powód jest uprawniony do żądania zwrotu kwoty pożyczki, por. wyrok SN z 12.09.2018 r., V CSK 234/18. ' * 2},
                {'tytul': 'III.', 'tresc': 'Wnoszę jak w petitum o zasądzenie kwoty 50 000 zł na podstawie art. 720 § 1 k.c. Powód wniósł wezwanie do zapłaty bez efektu. Niniejszy pozew jest zasadny. ' * 2},
            ],
        )

    def tearDown(self):
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_gate6_rygor_zawiera_pole_rygor(self):
        """W trybie rygor — Gate 6 zwraca pole 'rygor': 'rygor'."""
        from danaco_audit.audit import uruchom_audit
        wynik = uruchom_audit(self.tmpdir, 'I C 200/26', rygor_styl='rygor')
        from danaco_index.index import DanacoIndex
        idx = DanacoIndex(self.tmpdir, 'I C 200/26')
        audit_wynik = idx.load('audit_wynik')
        self.assertEqual(audit_wynik['gate6'].get('rygor'), 'rygor')


if __name__ == '__main__':
    unittest.main()
